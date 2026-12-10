import {randomUUID} from 'node:crypto';
import {mkdir,writeFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {secret,digest} from './database.mjs';
import {TeamClient} from './client.mjs';
import {TeamDeveloperRuntime} from './runtime.mjs';
import {required,AppError} from '../errors.mjs';
import {startGuardMcp} from '../guard-mcp.mjs';
import {teamStudioTools} from './studio.mjs';
const q={type:'string',maxLength:6000};
export const TEAM_TOOLS=[
  {name:'team_consult',description:'Converse automaticamente com a coordenadora sobre a tarefa atual. Envie só contexto técnico necessário.',inputSchema:{type:'object',properties:{question:q},required:['question'],additionalProperties:false}},
  {name:'team_ask_peer',description:'Peça ajuda a outra IA desenvolvedora. Ela consulta a coordenadora e a ajuda retorna sem encaminhamento humano. Use memberId="auto" para priorizar colega ociosa. Se available=false, continue com a coordenadora e registre a pendência; não invente resposta nem espere todas as colegas.',inputSchema:{type:'object',properties:{question:q,memberId:{type:'string',maxLength:100}},required:['question','memberId'],additionalProperties:false}},
  {name:'team_status',description:'Consulte disponibilidade e atividade das colegas (ociosa, trabalhando, ajudando ou offline) e decisões compartilhadas, sem conteúdo dos chats privados.',inputSchema:{type:'object',properties:{},additionalProperties:false}}
].map(t=>({...t,annotations:{readOnlyHint:t.name==='team_status',destructiveHint:false,openWorldHint:t.name!=='team_status',idempotentHint:true}}));

export async function startTeamWorker({credentials,origin,name,dataDir,runtimeFactory,secureFiles,modelPreferences,onStatus=()=>{}}={}){
  await mkdir(dataDir,{recursive:true});const boot=randomUUID();const abort=new AbortController();const client=new TeamClient({origin,...credentials,boot,signal:abort.signal});const localToken=secret(),helperToken=secret();let runtime,mainTask=null,helpTask=null,closing=false,status='connecting',loopPromise;
  const tasks=new Set();let delay=500,lastError=null;
  const setStatus=value=>{status=value;onStatus(value);};
  const tools={
    async consult(question){const task=mainTask;if(!task)throw new AppError('Nenhuma tarefa principal ativa.',409);required(question,'Consulta',6000);const result=await client.request('/worker/consult',{worker:true,body:{taskId:task.id,requestId:digest(task.id+':consult:'+question),question}});if(result.reservation?.waiting)task.waiting=true;return result;},
    async askPeer(question,memberId='auto'){const task=mainTask;if(!task)throw new AppError('Nenhuma tarefa principal ativa.',409);required(question,'Pedido de ajuda',6000);return client.request('/worker/peer',{worker:true,body:{taskId:task.id,requestId:digest(task.id+':peer:'+memberId+':'+question),question,memberId}});},
    state(){return client.request('/worker/state',{worker:true});},
    async studio(name,args,helper=false){const task=helper?helpTask:mainTask;if(!task)throw new AppError('Nenhuma tarefa ativa para consultar o Studio.',409);const result=await client.request('/worker/studio',{worker:true,timeout:1200000,body:{taskId:task.id,name,args}});if(result.waiting)task.waiting=true;return result;}
  };
  if(secureFiles){const directory=resolve(dataDir,'results');await mkdir(directory,{recursive:true});for(const entry of await readdir(directory)){if(!/^[0-9a-f]{64}\.json$/.test(entry))continue;await secureFiles.upgrade(resolve(directory,entry),b=>JSON.parse(b));}}
  const mainTools=[...TEAM_TOOLS,...teamStudioTools('developer')],helperTools=teamStudioTools('helper');
  const server=await startGuardMcp([
    {token:localToken,tools:mainTools,call:(name,args)=>name==='team_consult'?tools.consult(args.question):name==='team_ask_peer'?tools.askPeer(args.question,args.memberId):name==='team_status'?tools.state():tools.studio(name,args)},
    {token:helperToken,tools:helperTools,call:(name,args)=>tools.studio(name,args,true)}
  ]);
  const factory=runtimeFactory??(options=>new TeamDeveloperRuntime(options));
  try{runtime=factory({name,dataDir,secureFiles,modelPreferences,gateway:{origin:server.origin,token:localToken,tools:mainTools.map(t=>t.name)},helperGateway:{origin:server.origin,token:helperToken,tools:helperTools.map(t=>t.name)},tools});await runtime.initialize?.();}
  catch(e){await runtime?.close();await server.close();throw e;}
  async function finish(task,result){
    await mkdir(resolve(dataDir,'results'),{recursive:true});
    const file=resolve(dataDir,'results',digest(task.id)+'.json'),data=JSON.stringify({taskId:task.id,...result});if(secureFiles)await secureFiles.write(file,data);else await writeFile(file,data,{mode:0o600});
    // Só o envio convencional do resultado é repetido; nunca o turno da IA.
    for(let attempt=0;attempt<3;attempt++)try{return await client.request('/worker/complete',{worker:true,body:{taskId:task.id,...result}});}catch(e){if(e.status||attempt===2)throw e;await new Promise(r=>setTimeout(r,500*(attempt+1)));}
  }
  async function handle(task){
    try{
      let question;
      if(task.kind==='main')question=(await runtime.question(task)).slice(0,6000);
      else question=`Recebi este pedido de ajuda de outra desenvolvedora. Antes de responder, qual orientação você recomenda?\n${task.question}`.slice(0,6000);
      const consultation=await client.request('/worker/consult',{worker:true,body:{taskId:task.id,requestId:digest(task.id+':initial'),question}});
      if(consultation.reservation?.waiting){await client.request('/worker/park',{worker:true,body:{taskId:task.id}});return;}
      const answer=task.kind==='main'?await runtime.finish(task,consultation.answer):await runtime.help(task,consultation.answer);
      if(task.waiting){await client.request('/worker/park',{worker:true,body:{taskId:task.id}});return;}
      await finish(task,{answer:required(answer,'Resposta',40000)});
    }catch(e){try{if(task.waiting)await client.request('/worker/park',{worker:true,body:{taskId:task.id}});else await finish(task,{error:e.message});}catch{onStatus('result-pending');}}
    finally{if(task.kind==='main')mainTask=null;else helpTask=null;onStatus(status);}
  }
  async function loop(){
    while(!closing){
      try{
        if(mainTask&&helpTask){await new Promise(r=>setTimeout(r,100));continue;}
        const {task}=await client.request('/worker/claim',{worker:true,body:{mainAllowed:!mainTask},signal:abort.signal,timeout:35000});
        if(closing)break;setStatus('online');delay=500;
        if(task){if(task.kind==='main')mainTask=task;else helpTask=task;const promise=handle(task);tasks.add(promise);void promise.then(()=>tasks.delete(promise),()=>tasks.delete(promise));}
      }catch(e){
        if(closing)break;
        lastError=e.message;
        if([401,409].includes(e.status)){setStatus(e.status===401?'revoked':'session-replaced');break;}
        setStatus('reconnecting');await new Promise(r=>setTimeout(r,delay));delay=Math.min(delay*2,8000);
      }
    }
  }
  try{await client.request('/worker/hello',{worker:true,body:{boot,capabilities:{chatImages:1}}});}catch(e){await runtime.close();await server.close();throw e;}
  setStatus('online');loopPromise=loop();
  const heartbeat=setInterval(()=>{if(!closing)client.request('/worker/heartbeat',{worker:true,body:{},timeout:10000}).catch(e=>{if(e.status===401)setStatus('revoked');});},15000);heartbeat.unref();
  return{client,runtime,boot,tools,get status(){return status;},get lastError(){return lastError;},get active(){return Number(!!mainTask)+Number(!!helpTask);},async close(){if(closing)return;closing=true;clearInterval(heartbeat);try{await client.request('/worker/disconnect',{worker:true,body:{},timeout:2000});}catch{}abort.abort();await runtime.close();await Promise.allSettled([...tasks,loopPromise]);await server.close();setStatus('offline');}};
}
