import {MEMORY_TOOLS,coordinatorMemory} from '../memory.mjs';
import {MAX_CHAT_BODY} from '../chat-images.mjs';
import {WORK_TOOLS} from './work-queue.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {EventEmitter} from 'node:events';
import {randomUUID} from 'node:crypto';
import {TeamDatabase,digest,secret} from './database.mjs';
import {AppError,required} from '../errors.mjs';
import {TeamCoordinatorRuntime} from './runtime.mjs';
import {teamOrigin} from './client.mjs';
import {TeamStudio,teamStudioTools} from './studio.mjs';
import {startGuardMcp} from '../guard-mcp.mjs';

export async function startTeamHub({dataDir,port=0,advertisedOrigin,coordinator,studioGateway,secureFiles,modelPreferences,clock=Date.now,pollMs=15000,maintenanceMs=5000,peerTimeoutMs=150000}={}){
  if(advertisedOrigin){advertisedOrigin=teamOrigin(advertisedOrigin);if(!advertisedOrigin.startsWith('https:'))throw new AppError('Endereço remoto precisa ser HTTPS.');}
  await mkdir(dataDir,{recursive:true});const database=new TeamDatabase(resolve(dataDir,'team.sqlite'),{clock,secureFiles});
  database.db.exec('CREATE TABLE IF NOT EXISTS hub_identity(id TEXT PRIMARY KEY)');if(!database.db.prepare('SELECT id FROM hub_identity').get())database.db.prepare('INSERT INTO hub_identity VALUES (?)').run(randomUUID());const instance=database.db.prepare('SELECT id FROM hub_identity').get().id;
  const adminFile=resolve(dataDir,'admin.secret');let adminToken;try{if(secureFiles)await secureFiles.upgrade(adminFile,b=>{if(!/^[0-9a-f]{64}$/.test(b.toString().trim()))throw new Error('Credencial administrativa inválida.');});adminToken=(secureFiles?await secureFiles.read(adminFile):await readFile(adminFile)).toString().trim();}catch(e){if(e.code!=='ENOENT')throw e;adminToken=secret();if(secureFiles)await secureFiles.write(adminFile,adminToken);else await writeFile(adminFile,adminToken,{mode:0o600});}
  const events=new EventEmitter();events.setMaxListeners(30);let stopping=false,origin,queue=Promise.resolve();const pending=new Map();
  const signal=()=>events.emit('change');
  const reconcile=()=>{const changed=database.reconcilePresence()+studio.work.reconcile();if(changed)signal();};
  const coordinatorState=()=>({available:true,activity:database.db.prepare("SELECT (SELECT count(*) FROM exchanges WHERE status='running')+(SELECT count(*) FROM tasks WHERE status='running' AND kind IN ('general','private-coordinator')) AS n").get().n?'responding':'idle'});
  const studio=new TeamStudio(database,studioGateway,signal),coordinatorToken=secret(),readTools=[...teamStudioTools('coordinator'),...MEMORY_TOOLS,...WORK_TOOLS];
  let coordinatorContext=null;
  const coordinatorCall=(name,args,context=coordinatorContext)=>{if(name.startsWith('memory_'))return coordinatorMemory(database.memory,name,args,context);if(name==='work_reserve')return studio.reserve(args,context);return studio.call(name,args);};
  database.memory.changed=()=>{database.event('all','decision');signal();};
  const coordinatorMcp=await startGuardMcp([{token:coordinatorToken,tools:readTools,call:coordinatorCall}]);
  studio.reviewConstruction=(question,context)=>enqueue(async()=>{const task=database.ownedTask(context.member,context.taskId,context.boot);database.message('general',context.member.name+' → Revisão','Solicitou revisão automática de uma alteração.',task.id);const assert=()=>{studio.coordinated(context.member,context.boot,context.taskId,{proposal:true});};assert();const answer=await coordinatorReply({question,key:'general',sender:'Desenvolvedora de '+context.member.name,decisions:database.state(context.member).decisions},{shared:true,member:context.member,boot:context.boot,task,correlation:task.id,assert});database.message('general','Coordenadora → Revisão',answer,task.id);signal();return answer;});
  const runtime=coordinator??new TeamCoordinatorRuntime(database,resolve(dataDir,'coordinator'),{origin:coordinatorMcp.origin,token:coordinatorToken,tools:readTools.map(t=>t.name)},modelPreferences);
  const wait=(ms)=>new Promise(resolve=>{const done=()=>{clearTimeout(timer);events.off('change',done);resolve();};const timer=setTimeout(done,ms);events.once('change',done);});
  function enqueue(fn){const next=queue.catch(()=>{}).then(fn);queue=next;return next;}
  async function coordinatorReply(input,context){coordinatorContext=context;try{return await runtime.reply({...input,tools:(name,args)=>coordinatorCall(name,args,context)});}finally{coordinatorContext=null;}}
  function centralTask(id){
    return enqueue(async()=>{
      const task=database.db.prepare('SELECT * FROM tasks WHERE id=?').get(id);if(!task||task.status!=='queued'||stopping)return;
      const member=database.db.prepare('SELECT * FROM members WHERE id=? AND revoked=0').get(task.owner);if(!member)return;
      database.db.prepare("UPDATE tasks SET status='running' WHERE id=?").run(id);signal();
      try{const answer=await coordinatorReply({question:task.question,key:task.kind==='general'?'general':`private:${member.id}`,sender:member.name,decisions:database.state(member).decisions,images:database.images.inputs(task.id,task.kind==='general'?'general':`coordinator:${member.id}`)},{shared:task.kind==='general',correlation:id,assert:()=>{if(database.db.prepare('SELECT status FROM tasks WHERE id=?').get(id)?.status!=='running'||database.db.prepare('SELECT revoked FROM members WHERE id=?').get(member.id)?.revoked)throw new AppError('Consulta encerrada.',409);}});database.db.prepare("UPDATE tasks SET status='completed',answer=?,updated=? WHERE id=? AND status='running'").run(answer,clock(),id);if(!database.db.prepare('SELECT revoked FROM members WHERE id=?').get(member.id).revoked)database.message(task.kind==='general'?'general':`coordinator:${member.id}`,'Coordenadora',answer,id);}
      catch(e){database.db.prepare("UPDATE tasks SET status='failed',error=? WHERE id=? AND status='running'").run(e.message,id);}
      finally{database.event(member.id,'task');signal();}
    });
  }
  async function consult(member,boot,{taskId,requestId,question}){
    required(question,'Pergunta técnica',6000);required(requestId,'Identificador',100);
    const task=database.ownedTask(member,taskId,boot);if(task.status!=='running')throw new AppError('Tarefa inativa.',409);
    const payload=digest(JSON.stringify({taskId,question}));
    const old=database.db.prepare('SELECT * FROM exchanges WHERE id=?').get(requestId);
    if(old){if(old.actor!==member.id||old.payload_hash!==payload)throw new AppError('Identificador de consulta já usado.',409);if(old.status==='completed')return{answer:old.answer,reservation:studio.work.public(studio.work.forTask(taskId))};if(pending.has(requestId))return pending.get(requestId);throw new AppError(old.error??'Consulta interrompida; confira a discussão antes de tentar outra.',409);}
    database.transaction(()=>{
      const count=database.db.prepare('SELECT count(*) AS n FROM exchanges WHERE task=?').get(task.id).n;
      if(count>=(task.kind==='help'?1:4))throw new AppError('Limite de consultas por tarefa atingido.',429);
      database.db.prepare('INSERT INTO exchanges VALUES (?,?,?,?,?,?,?)').run(requestId,task.id,member.id,payload,'running',null,null);
      database.message('general',`IA de ${member.name} → Coordenadora`,question,task.root);
    });signal();
    const promise=enqueue(async()=>{
      try{
        if(stopping)throw new AppError('Central encerrando; consulta não iniciada.',503);
        if(database.ownedTask(member,taskId,boot).status!=='running')throw new AppError('Tarefa encerrada antes da consulta.',409);
        const answer=await coordinatorReply({question,key:'general',sender:`IA de ${member.name}`,decisions:database.state(member).decisions},{shared:true,member,boot,task,correlation:task.root,assert:()=>{if(database.ownedTask(member,taskId,boot).status!=='running')throw new AppError('Tarefa encerrada durante a consulta.',409);}});
        if(database.ownedTask(member,taskId,boot).status!=='running')throw new AppError('Tarefa encerrada durante a consulta.',409);
        database.db.prepare("UPDATE exchanges SET status='completed',answer=? WHERE id=?").run(answer,requestId);
        database.message('general','Coordenadora',answer,task.root);signal();return{answer,reservation:studio.work.public(studio.work.forTask(taskId))};
      }catch(e){database.db.prepare("UPDATE exchanges SET status='failed',error=? WHERE id=?").run(e.message,requestId);signal();throw e;}
      finally{pending.delete(requestId);}
    });pending.set(requestId,promise);return promise;
  }
  async function askPeer(member,boot,{taskId,requestId,question,memberId='auto'}){
    required(question,'Pedido de ajuda',6000);required(requestId,'Identificador',100);const task=database.ownedTask(member,taskId,boot);
    if(task.kind!=='main'||task.status!=='running')throw new AppError('Pedidos de ajuda só podem partir da tarefa principal.',403);
    if(!database.db.prepare("SELECT 1 FROM exchanges WHERE task=? AND status='completed'").get(taskId))throw new AppError('Consulte a coordenadora primeiro.',409);
    const payload=digest(JSON.stringify({taskId,question,memberId})),cached=database.db.prepare('SELECT * FROM peer_results WHERE id=?').get(requestId);
    if(cached){if(cached.actor!==member.id||cached.payload_hash!==payload)throw new AppError('Identificador de ajuda já utilizado.',409);return JSON.parse(cached.result);}
    const result=value=>{database.db.prepare('INSERT OR IGNORE INTO peer_results VALUES (?,?,?,?,?)').run(requestId,taskId,member.id,payload,JSON.stringify(value));return JSON.parse(database.db.prepare('SELECT result FROM peer_results WHERE id=?').get(requestId).result);};
    let help=database.db.prepare('SELECT * FROM tasks WHERE id=?').get(requestId);
    if(help){if(help.requester!==member.id||help.question!==question||help.root!==task.root||(memberId!=='auto'&&help.owner!==memberId))throw new AppError('Identificador já utilizado.',409);}
    else{
      const peers=database.roster().filter(m=>m.id!==member.id&&m.online).sort((a,b)=>(a.helpActive+a.helpQueued)-(b.helpActive+b.helpQueued)||a.mainActive-b.mainActive||a.queued-b.queued);
      const peer=memberId==='auto'?peers[0]:peers.find(m=>m.id===memberId);
      if(!peer)return result({available:false,reason:'peer-unavailable',answer:'Nenhuma colega está disponível agora. Continue com a orientação da coordenadora; não espere que as três desenvolvedoras estejam conectadas.'});
      if(database.db.prepare("SELECT count(*) AS n FROM tasks WHERE root=? AND kind='help'").get(task.root).n>=2)throw new AppError('Limite de dois pedidos de ajuda por tarefa atingido.',429);
      database.db.prepare('INSERT INTO tasks(id,owner,kind,question,status,root,requester,created,updated) VALUES (?,?,?,?,?,?,?,?,?)').run(requestId,peer.id,'help',question,'queued',task.root,member.id,clock(),clock());
      database.message('general',`IA de ${member.name} → IA de ${peer.name}`,question,task.root);database.event(peer.id,'help');signal();help=database.db.prepare('SELECT * FROM tasks WHERE id=?').get(requestId);
    }
    const deadline=Date.now()+peerTimeoutMs;
    while(!stopping&&Date.now()<deadline){
      reconcile();if(database.ownedTask(member,taskId,boot).status!=='running')throw new AppError('Tarefa de origem encerrada.',409);
      help=database.db.prepare('SELECT * FROM tasks WHERE id=?').get(requestId);
      if(help.status==='completed')return result({available:true,answer:help.answer,memberId:help.owner});
      if(['failed','interrupted'].includes(help.status))return result({available:false,reason:'peer-interrupted',answer:'A colega não pôde concluir a ajuda. Continue com a coordenadora e registre a pendência. Nenhuma resposta foi inventada nem houve reenvio automático.'});
      await wait(Math.min(pollMs,deadline-Date.now()));
    }
    if(stopping)throw new AppError('Central encerrando.',503);
    database.db.prepare("UPDATE tasks SET status='interrupted',error='Prazo da ajuda encerrado; não houve reenvio automático.',updated=? WHERE id=? AND status IN ('queued','running')").run(clock(),requestId);database.event(help.owner,'task');signal();
    return result({available:false,reason:'peer-timeout',answer:'A ajuda não chegou no prazo. Continue com a orientação da coordenadora e registre a pendência, sem assumir uma resposta da colega.'});
  }
  const rate=new Map(),workerFeatures=new Map();
  async function body(req,limit=600000){let value='';for await(const chunk of req){value+=chunk;if(Buffer.byteLength(value)>limit)throw new AppError('Requisição grande demais.',413);}try{return JSON.parse(value);}catch{throw new AppError('JSON inválido.');}}
  const send=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
  const server=createServer(async(req,res)=>{
    try{
      if(stopping)throw new AppError('Central encerrando.',503);
      const allowed=new Set([new URL(origin).host,...(advertisedOrigin?[new URL(advertisedOrigin).host]:[])]);
      if(!allowed.has(req.headers.host))throw new AppError('Host não permitido.',403);
      if(req.headers.origin && ![origin,advertisedOrigin].includes(req.headers.origin))throw new AppError('Origem não permitida.',403);
      const url=new URL(req.url,origin);const token=(req.headers.authorization??'').replace(/^Bearer /,'');
      if(req.method==='GET'&&url.pathname==='/team/v1/health')return send(res,200,{service:'GameDev Team Hub',version:'0.18.0',capabilities:{chatImages:1},scope:'central-reference',instance});
      if(req.method==='POST'&&url.pathname==='/team/v1/join'){
        const key=req.socket.remoteAddress;const bucket=rate.get(key)??{start:clock(),n:0};if(clock()-bucket.start>60000){bucket.n=0;bucket.start=clock();}bucket.n++;rate.set(key,bucket);if(bucket.n>20)throw new AppError('Muitas tentativas. Aguarde um minuto.',429);
        const input=await body(req);const joined=database.join(input.invite,input.name);signal();return send(res,201,joined);
      }
      if(url.pathname.startsWith('/team/v1/admin/')){
        if(digest(token)!==digest(adminToken))throw new AppError('Administrador não autorizado.',401);
        if(req.method==='POST'&&url.pathname.endsWith('/invite'))return send(res,201,database.invite());
        if(req.method==='POST'&&url.pathname.endsWith('/member')){const input=await body(req);const m=database.transaction(()=>database.addMember(input.name));signal();return send(res,201,m);}
        if(req.method==='POST'&&url.pathname.endsWith('/revoke')){const input=await body(req);database.revoke(required(input.memberId,'Integrante'));signal();return send(res,200,{revoked:true});}
        throw new AppError('Ação administrativa indisponível.',404);
      }
      const worker=url.pathname.startsWith('/team/v1/worker/');
      const member=database.authenticate(token,worker?'worker':'human');
      if(worker){
        const boot=req.headers['x-gamedev-boot'];
        if(req.method==='POST'&&url.pathname.endsWith('/hello')){const input=await body(req),result=database.hello(member,input.boot);workerFeatures.set(member.id,{boot:input.boot,images:input.capabilities?.chatImages===1});database.event('all','online');signal();return send(res,200,result);}
        database.live(member,boot);
        if(req.method==='POST'&&url.pathname.endsWith('/claim')){
          const input=await body(req),imagesAllowed=workerFeatures.get(member.id)?.boot===boot&&workerFeatures.get(member.id)?.images===true;let task=database.claim(member,boot,input.mainAllowed!==false,imagesAllowed);
          if(!task){await wait(pollMs);if(stopping)throw new AppError('Central encerrando.',503);database.authenticate(token,'worker');task=database.claim(member,boot,input.mainAllowed!==false,imagesAllowed);}
          if(task?.kind==='main')task={...task,images:database.images.inputs(task.root,`private:${member.id}`)};
          return send(res,200,{task});
        }
        if(req.method==='POST'&&url.pathname.endsWith('/heartbeat'))return send(res,200,{alive:true});
        if(req.method==='POST'&&url.pathname.endsWith('/disconnect')){database.db.prepare('UPDATE members SET seen=0,boot=NULL WHERE id=?').run(member.id);database.db.prepare("UPDATE tasks SET status='interrupted',error='Executor desconectado durante a tarefa.' WHERE owner=? AND status='running'").run(member.id);reconcile();database.event('all','offline');signal();return send(res,200,{disconnected:true});}
        if(req.method==='POST'&&url.pathname.endsWith('/park')){const result=studio.work.park(member,boot,(await body(req)).taskId);reconcile();signal();return send(res,200,result);}
        if(req.method==='POST'&&url.pathname.endsWith('/complete')){const input=await body(req);const result=database.complete(member,boot,input.taskId,input);reconcile();signal();return send(res,200,{status:result.status});}
        if(req.method==='POST'&&url.pathname.endsWith('/consult'))return send(res,200,await consult(member,boot,await body(req)));
        if(req.method==='POST'&&url.pathname.endsWith('/peer'))return send(res,200,await askPeer(member,boot,await body(req)));
        if(req.method==='POST'&&url.pathname==='/team/v1/worker/studio'){const input=await body(req);return send(res,200,await studio.call(input.name,input.args,{member,boot,taskId:input.taskId}));}
        if(req.method==='GET'&&url.pathname.endsWith('/state'))return send(res,200,{members:database.roster(),decisions:database.state(member).decisions,roblox:studio.state()});
        throw new AppError('Ação de executor não permitida.',404);
      }
      if(req.method==='GET'&&url.pathname==='/team/v1/state')return send(res,200,{...database.state(member),coordinator:coordinatorState(),roblox:studio.state()});
      if(req.method==='GET'&&url.pathname==='/team/v1/studio/catalog')return send(res,200,await studio.catalog());
      if(req.method==='GET'&&url.pathname==='/team/v1/studio/read')return send(res,200,await studio.read({id:url.searchParams.get('id'),shareId:url.searchParams.get('shareId')}));
      if(req.method==='GET'&&url.pathname==='/team/v1/studio/operation')return send(res,200,studio.detail(url.searchParams.get('id')));
      if(req.method==='GET'&&url.pathname==='/team/v1/messages')return send(res,200,database.messages(member,url.searchParams.get('conversation')));
      if(req.method==='GET'&&url.pathname==='/team/v1/image')return send(res,200,database.images.read(url.searchParams.get('id'),database.room(member,url.searchParams.get('conversation'))));
      if(req.method==='GET'&&url.pathname==='/team/v1/events'){
        const after=Number(url.searchParams.get('after')??0);if(!Number.isSafeInteger(after)||after<0)throw new AppError('Cursor inválido.');
        let rows=database.db.prepare("SELECT id,type FROM events WHERE id>? AND audience IN ('all',?) ORDER BY id LIMIT 100").all(after,member.id);
        if(!rows.length){await wait(pollMs);if(stopping)throw new AppError('Central encerrando.',503);database.authenticate(token,'human');rows=database.db.prepare("SELECT id,type FROM events WHERE id>? AND audience IN ('all',?) ORDER BY id LIMIT 100").all(after,member.id);}
        return send(res,200,{events:rows,cursor:rows.length?rows.at(-1).id:database.db.prepare('SELECT coalesce(max(id),0) AS n FROM events').get().n});
      }
      if(req.method==='POST'&&url.pathname==='/team/v1/chat'){const input=await body(req,MAX_CHAT_BODY);const task=database.submit(member,input);signal();if(['general','private-coordinator'].includes(task.kind)&&task.status==='queued')void centralTask(task.id);return send(res,202,{requestId:task.id});}
      if(req.method==='GET'&&url.pathname==='/team/v1/memory/history')return send(res,200,database.memory.history(url.searchParams.get('id')));
      if(req.method==='POST'&&url.pathname==='/team/v1/decisions')return send(res,201,database.memory.write(await body(req),{author:member.name,correlation:'human:'+member.id}));
      throw new AppError('Recurso de equipe indisponível.',404);
    }catch(e){if(!res.headersSent)send(res,e.status??500,{error:e.message});else res.end();}
  });
  server.on('clientError',(_,socket)=>socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'));
  try{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});}catch(e){await runtime.close();await coordinatorMcp.close();database.close();throw e;}origin=`http://127.0.0.1:${server.address().port}`;
  for(const task of database.db.prepare("SELECT id FROM tasks WHERE status='queued' AND kind IN ('general','private-coordinator')").all())void centralTask(task.id);
  const maintenance=setInterval(reconcile,maintenanceMs);maintenance.unref();
  let closing;
  return{origin,instance,adminToken,database,studio,coordinator:runtime,notify:signal,pause(){stopping=true;signal();},resume(){stopping=false;},setAdvertisedOrigin(value){value=teamOrigin(value);if(!value.startsWith('https:'))throw new AppError('Endereço remoto precisa ser HTTPS.');advertisedOrigin=value;},close(){return closing??= (async()=>{stopping=true;clearInterval(maintenance);const closed=new Promise(resolve=>server.close(resolve));signal();await runtime.close();await coordinatorMcp.close();await queue.catch(()=>{});await studio.stop();await closed;database.close();})();}};
}
