import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {secret,digest} from './database.mjs';
import {TeamClient} from './client.mjs';
import {TeamDeveloperRuntime} from './runtime.mjs';
import {required,AppError} from '../errors.mjs';
const q={type:'string',maxLength:6000};
export const TEAM_TOOLS=[
  {name:'team_consult',description:'Converse automaticamente com a coordenadora sobre a tarefa atual. Envie só contexto técnico necessário.',inputSchema:{type:'object',properties:{question:q},required:['question'],additionalProperties:false}},
  {name:'team_ask_peer',description:'Peça ajuda a outra IA desenvolvedora. Ela consulta a coordenadora, responde e a ajuda retorna a você, sem encaminhamento humano. Use memberId="auto" para escolher uma colega conectada.',inputSchema:{type:'object',properties:{question:q,memberId:{type:'string',maxLength:100}},required:['question','memberId'],additionalProperties:false}},
  {name:'team_status',description:'Consulte integrantes conectados e decisões compartilhadas do projeto.',inputSchema:{type:'object',properties:{},additionalProperties:false}}
].map(t=>({...t,annotations:{readOnlyHint:t.name==='team_status',destructiveHint:false,openWorldHint:t.name!=='team_status',idempotentHint:true}}));

export async function startTeamWorker({credentials,origin,name,dataDir,runtimeFactory,onStatus=()=>{}}={}){
  await mkdir(dataDir,{recursive:true});const boot=randomUUID();const abort=new AbortController();const client=new TeamClient({origin,...credentials,boot,signal:abort.signal});const localToken=secret();let localOrigin,runtime,mainTask=null,helpTask=null,closing=false,status='connecting',loopPromise;
  const tasks=new Set();let delay=500;
  const setStatus=value=>{status=value;onStatus(value);};
  const tools={
    async consult(question){const task=mainTask;if(!task)throw new AppError('Nenhuma tarefa principal ativa.',409);required(question,'Consulta',6000);return client.request('/worker/consult',{worker:true,body:{taskId:task.id,requestId:digest(task.id+':consult:'+question),question}});},
    async askPeer(question,memberId='auto'){const task=mainTask;if(!task)throw new AppError('Nenhuma tarefa principal ativa.',409);required(question,'Pedido de ajuda',6000);return client.request('/worker/peer',{worker:true,body:{taskId:task.id,requestId:digest(task.id+':peer:'+memberId+':'+question),question,memberId}});},
    state(){return client.request('/worker/state',{worker:true});}
  };
  const server=createServer(async(req,res)=>{
    const send=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
    try{
      if(req.headers.host!==new URL(localOrigin).host || req.headers.origin&&req.headers.origin!==localOrigin)throw new AppError('Origem inválida.',403);
      if(req.method!=='POST'||req.url!=='/mcp'||req.headers.authorization!==`Bearer ${localToken}`)throw new AppError('Acesso ao gateway negado.',401);
      let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>30000)throw new AppError('Mensagem grande demais.',413);}
      let msg;try{msg=JSON.parse(raw);}catch{throw new AppError('JSON inválido.');}
      if(msg.method==='notifications/initialized'){res.writeHead(202);res.end();return;}
      const reply=result=>send(200,{jsonrpc:'2.0',id:msg.id,result});
      if(msg.method==='initialize')return reply({protocolVersion:'2024-11-05',capabilities:{tools:{}},serverInfo:{name:'GameDev Team Gateway',version:'0.3.0'}});
      if(msg.method==='ping')return reply({});
      if(msg.method==='tools/list')return reply({tools:TEAM_TOOLS});
      const tool=TEAM_TOOLS.find(t=>t.name===msg.params?.name);const args=msg.params?.arguments??{};
      if(msg.method!=='tools/call'||!tool||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(tool.inputSchema.properties,k))||(tool.inputSchema.required??[]).some(k=>typeof args[k]!=='string'||args[k].length>tool.inputSchema.properties[k].maxLength))return send(200,{jsonrpc:'2.0',id:msg.id,error:{code:-32602,message:'Ferramenta ou argumentos não permitidos.'}});
      try{const result=tool.name==='team_consult'?await tools.consult(args.question):tool.name==='team_ask_peer'?await tools.askPeer(args.question,args.memberId):await tools.state();return reply({content:[{type:'text',text:JSON.stringify(result)}]});}
      catch(e){return reply({isError:true,content:[{type:'text',text:e.message}]});}
    }catch(e){send(e.status??500,{error:e.message});}
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});localOrigin=`http://127.0.0.1:${server.address().port}`;
  const factory=runtimeFactory??(options=>new TeamDeveloperRuntime(options));
  try{runtime=factory({name,dataDir,gateway:{origin:localOrigin,token:localToken,tools:TEAM_TOOLS.map(t=>t.name)},tools});await runtime.initialize?.();}
  catch(e){await runtime?.close();await new Promise(r=>server.close(r));throw e;}
  async function finish(task,result){
    await mkdir(resolve(dataDir,'results'),{recursive:true});
    await writeFile(resolve(dataDir,'results',digest(task.id)+'.json'),JSON.stringify({taskId:task.id,...result}),{mode:0o600});
    // Só o envio convencional do resultado é repetido; nunca o turno da IA.
    for(let attempt=0;attempt<3;attempt++)try{return await client.request('/worker/complete',{worker:true,body:{taskId:task.id,...result}});}catch(e){if(e.status||attempt===2)throw e;await new Promise(r=>setTimeout(r,500*(attempt+1)));}
  }
  async function handle(task){
    try{
      let question;
      if(task.kind==='main')question=(await runtime.question(task)).slice(0,6000);
      else question=`Recebi este pedido de ajuda de outra desenvolvedora. Antes de responder, qual orientação você recomenda?\n${task.question}`.slice(0,6000);
      const consultation=await client.request('/worker/consult',{worker:true,body:{taskId:task.id,requestId:digest(task.id+':initial'),question}});
      const answer=task.kind==='main'?await runtime.finish(task,consultation.answer):await runtime.help(task,consultation.answer);
      await finish(task,{answer:required(answer,'Resposta',40000)});
    }catch(e){try{await finish(task,{error:e.message});}catch{onStatus('result-pending');}}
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
        if([401,409].includes(e.status)){setStatus(e.status===401?'revoked':'session-replaced');break;}
        setStatus('reconnecting');await new Promise(r=>setTimeout(r,delay));delay=Math.min(delay*2,8000);
      }
    }
  }
  try{await client.request('/worker/hello',{worker:true,body:{boot}});}catch(e){await runtime.close();await new Promise(r=>server.close(r));throw e;}
  setStatus('online');loopPromise=loop();
  const heartbeat=setInterval(()=>{if(!closing)client.request('/worker/heartbeat',{worker:true,body:{},timeout:10000}).catch(e=>{if(e.status===401)setStatus('revoked');});},15000);heartbeat.unref();
  return{client,runtime,boot,tools,get status(){return status;},get active(){return Number(!!mainTask)+Number(!!helpTask);},async close(){if(closing)return;closing=true;clearInterval(heartbeat);try{await client.request('/worker/disconnect',{worker:true,body:{},timeout:2000});}catch{}abort.abort();await runtime.close();await Promise.allSettled([...tasks,loopPromise]);await new Promise(r=>server.close(r));setStatus('offline');}};
}
