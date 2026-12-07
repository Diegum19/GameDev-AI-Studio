import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual, randomUUID } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Store } from './store.mjs';
import { Orchestrator } from './orchestrator.mjs';
import { AppError, required } from './errors.mjs';
import {RobloxGateway} from './roblox/gateway.mjs';
import {serveMcp} from './roblox/agent-tools.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');

export async function startServer({dataDir=resolve(root,'.local'),port=0,client,robloxBridge}={}) {
  await mkdir(dataDir,{recursive:true});
  const store=new Store(resolve(dataDir,'studio.sqlite'));store.bootstrap();
  const token=randomBytes(32).toString('hex');
  const streams=new Set();
  const publish=(event,data)=>{
    for(const stream of streams)stream.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  const orchestrator=new Orchestrator(store,dataDir,publish,client);
  const roblox=new RobloxGateway(store,{bridge:robloxBridge,publish});
  const agentTokens=new Map([[randomBytes(32).toString('hex'),'developer-local'],[randomBytes(32).toString('hex'),'coordinator-local']]);
  let origin;
  const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  async function body(req) {
    let value='';for await(const chunk of req){value+=chunk;if(Buffer.byteLength(value)>600000)throw new AppError('Mensagem muito grande.',413);}
    try{return JSON.parse(value);}catch{throw new AppError('JSON inválido.');}
  }
  const server=createServer(async(req,res)=>{
    try{
      if(req.headers.host!==new URL(origin).host)throw new AppError('Host inválido.',403);
      if(req.headers.origin && req.headers.origin!==origin)throw new AppError('Origem inválida.',403);
      const url=new URL(req.url,origin);
      if(url.pathname==='/mcp'){
        const provided=(req.headers.authorization??'').replace(/^Bearer /,'');
        const role=agentTokens.get(provided);
        if(!role)throw new AppError('Agente não autorizado.',401);
        if(req.method!=='POST')throw new AppError('Método indisponível.',405);
        const response=await serveMcp(await body(req),roblox,role,{consult:question=>orchestrator.consult(question),assertCoordinated:()=>orchestrator.assertCoordinated()});
        if(response===null){res.writeHead(202);res.end();return;}
        return json(res,200,response);
      }
      if(url.pathname.startsWith('/api/')) {
        const provided=Buffer.from((req.headers.authorization??'').replace(/^Bearer /,''));
        const expected=Buffer.from(token);
        if(provided.length!==expected.length || !timingSafeEqual(provided,expected))throw new AppError('Acesso não autorizado.',401);
        if(req.method==='GET' && url.pathname==='/api/state')return json(res,200,{...store.state(),roblox:{selection:roblox.publicSelection(),operations:roblox.operations()},runtime:{status:orchestrator.status,active:orchestrator.active,phase:orchestrator.phase??null,account:orchestrator.account??null},capabilities:{studioWrite:!!roblox.selection?.testWrites,remote:false,phase:'Roblox · revisão de alterações em ambiente de teste'}});
        if(req.method==='GET' && url.pathname==='/api/roblox/studios')return json(res,200,await roblox.list());
        if(req.method==='GET' && url.pathname==='/api/roblox/catalog')return json(res,200,await roblox.catalog());
        if(req.method==='GET' && url.pathname==='/api/roblox/read')return json(res,200,await roblox.read(url.searchParams.get('id')));
        if(req.method==='GET' && url.pathname==='/api/roblox/operation')return json(res,200,roblox.detail(url.searchParams.get('id')));
        if(req.method==='POST' && url.pathname==='/api/roblox/select'){
          const input=await body(req);return json(res,200,await roblox.select(input.studio,{testWrites:input.testWrites===true}));
        }
        if(req.method==='POST' && url.pathname==='/api/roblox/propose')return json(res,201,await roblox.propose(await body(req)));
        if(req.method==='POST' && url.pathname==='/api/roblox/apply'){const input=await body(req);return json(res,200,await roblox.apply(required(input.id,'Proposta')));}
        if(req.method==='POST' && url.pathname==='/api/roblox/inspect-uncertain'){const input=await body(req);return json(res,200,await roblox.inspectUncertain(required(input.id,'Proposta')));}
        if(req.method==='GET' && url.pathname==='/api/messages')return json(res,200,store.messages(url.searchParams.get('conversation')));
        if(req.method==='GET' && url.pathname==='/api/events'){
          res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'});res.write(': connected\n\n');streams.add(res);req.on('close',()=>streams.delete(res));return;
        }
        if(req.method==='POST' && url.pathname==='/api/connect')return json(res,200,await orchestrator.connect());
        if(req.method==='POST' && url.pathname==='/api/chat'){
          const input=await body(req);
          const conversation=required(input.conversation,'Conversa');store.conversation(conversation);
          const text=required(input.text,'Mensagem',20000);
          const requestId=required(input.requestId,'Identificador da mensagem',100);
          if(store.startJob(requestId,conversation,text)){void orchestrator.run({conversation,text,requestId});publish('state',{});}
          return json(res,202,{requestId});
        }
        if(req.method==='POST' && url.pathname==='/api/decisions'){
          const input=await body(req);const text=required(input.text,'Decisão',4000);
          store.db.prepare('INSERT INTO decisions VALUES (?,?,?,?)').run(randomUUID(),'initial',text,Date.now());publish('state',{});return json(res,201,{saved:true});
        }
        throw new AppError('Recurso indisponível.',404);
      }
      const allowed=new Map([['/','index.html'],['/app.js','app.js'],['/style.css','style.css'],['/roblox.css','roblox.css']]);
      if(req.method!=='GET' || !allowed.has(url.pathname))throw new AppError('Página não encontrada.',404);
      const file=allowed.get(url.pathname);
      res.writeHead(200,{'Content-Type':file.endsWith('.css')?'text/css':file.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
      res.end(await readFile(resolve(root,'web',file)));
    }catch(e){if(!res.headersSent)json(res,e.status??500,{error:e.message});else res.end();}
  });
  server.on('clientError',(_,socket)=>socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'));
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
  origin=`http://127.0.0.1:${server.address().port}`;
  orchestrator.configureGateway?.(origin,agentTokens);
  return {server,store,orchestrator,roblox,url:`${origin}/#${token}`,origin,token,async close(){await orchestrator.close();roblox.close();for(const s of streams)s.end();await new Promise(r=>server.close(r));store.close();}};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const service=await startServer({port:process.env.PORT?Number(process.env.PORT):0});
  console.log(`GameDev AI Studio (acesso somente local): ${service.url}`);
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>service.close().then(()=>process.exit(0)));
}
