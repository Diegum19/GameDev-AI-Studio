import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes} from 'node:crypto';
import {EventEmitter} from 'node:events';
import {validateImages,chatInput,MAX_IMAGE_BYTES} from '../src/chat-images.mjs';
import {chatImage} from './fixtures/chat-image.mjs';
import {Store} from '../src/store.mjs';
import {SecureFiles} from '../src/security.mjs';
import {startServer} from '../src/server.mjs';
import {startTeamHub} from '../src/team/hub.mjs';
import {TeamClient} from '../src/team/client.mjs';
import {CodexClient} from '../src/codex.mjs';
import {GeminiClient} from '../src/providers/gemini.mjs';
import {AntigravityClient} from '../src/providers/antigravity.mjs';
import {ProviderClient} from '../src/providers/client.mjs';
import {snapshotDatabase,restoreDatabase} from '../src/portable.mjs';

async function directory(t){const dir=await mkdtemp(join(tmpdir(),'gdas-images-'));t.cleanups=[];t.after(async()=>{for(const close of t.cleanups.reverse())await close();await rm(dir,{recursive:true,force:true});});return dir;}
async function until(fn){for(let i=0;i<500;i++){if(await fn())return;await new Promise(r=>setTimeout(r,10));}throw Error('Condição não alcançada.');}
class Client extends EventEmitter{constructor(){super();this.seen=[];}async account(){return{type:'chatgpt'};}async thread(p){return p.workspace;}async say(id,text,options){this.seen.push({id,text,options});return text.includes('prepare uma consulta')?'Como preservar o sistema ao usar uma referência visual?':'Imagem analisada.';}async close(){}}

test('imagens: conteúdo real, dimensões, CRC, limites e remoção de metadados',()=>{
 const input=chatImage({secret:'GPS-PRIVADO'}),[image]=validateImages([input]);assert.equal(image.width,24);assert.equal(Buffer.from(image.data,'base64').includes(Buffer.from('GPS-PRIVADO')),false);assert.notEqual(image.data,input.data);
 assert.equal(chatInput({images:[input]}).text.includes('Analise'),true);
 assert.throws(()=>validateImages([{mime:'image/svg+xml',data:'PHN2Zy8+'}]),/inválido/);
 const bad=Buffer.from(image.data,'base64');bad[bad.length-2]^=1;assert.throws(()=>validateImages([{...image,data:bad.toString('base64')}]),/integridade/);
 assert.throws(()=>validateImages(Array(5).fill(input)),/até 4/);
 assert.throws(()=>validateImages([{...image,data:Buffer.alloc(MAX_IMAGE_BYTES+1).toString('base64')}]),/grande/);
 assert.throws(()=>validateImages([{...image,data:'https://example.com/foto.png'}]),/inválido/);
 assert.throws(()=>chatInput({text:'',images:[]}),/mensagem/);
});

test('imagens privadas persistem cifradas, pertencem à mensagem e protegem o replay',async t=>{
 const dir=await directory(t),secureFiles=new SecureFiles(dir,randomBytes(32)),file=join(dir,'studio.sqlite');let store=new Store(file,{secureFiles});store.bootstrap();const image=chatImage({secret:'EXIF-LOCAL'});
 assert.equal(store.startJob('job','private','Referência',[image]),true);assert.equal(store.startJob('job','private','Referência',[image]),false);
 assert.throws(()=>store.startJob('job','private','Outro texto',[image]),/já utilizado/);assert.throws(()=>store.startJob('job','private','Referência',[{...image,name:'outra.png'}]),/já utilizado/);
 const m=store.messages('private')[0],id=m.images[0].id;store.addMessage('general','Coordenadora','Orientação técnica','job');assert.equal(store.messages('general')[0].images.length,0);assert.throws(()=>store.images.read(id,'general'),/indisponível/);
 const expected=store.images.read(id,'private');store.close();assert.equal((await readFile(file+'.secure')).includes(Buffer.from(expected.data)),false);
 store=new Store(file,{secureFiles});t.cleanups.push(()=>store.close());assert.deepEqual(store.images.read(id,'private'),expected);assert.equal(store.messages('private')[0].images[0].id,id);
 const copy=new Store(':memory:');t.cleanups.push(()=>copy.close());copy.bootstrap();restoreDatabase(copy,snapshotDatabase(store.db));assert.deepEqual(copy.images.read(id,'private'),expected);
});

test('HTTP local aceita print grande, mantém consulta automática e não anexa imagem ao coletivo',async t=>{
 const dir=await directory(t),client=new Client(),service=await startServer({dataDir:dir,client});t.cleanups.push(()=>service.close());
 const image=chatImage({width:512,height:512,noise:true}),headers={Authorization:'Bearer '+service.token,'Content-Type':'application/json'};
 const r=await fetch(service.origin+'/api/chat',{method:'POST',headers,body:JSON.stringify({conversation:'private',requestId:'visual',text:'Compare esta imagem',images:[image]})});assert.equal(r.status,202);await until(()=>service.store.db.prepare('SELECT status FROM jobs WHERE id=?').get('visual').status!=='running');
 const m=service.store.messages('private')[0],id=m.images[0].id;assert.ok(m.images[0].size>600000);assert.equal(client.seen[0].options.images.length,1);assert.equal(client.seen.find(s=>s.id.endsWith('general')).options.images.length,0);assert.ok(service.store.db.prepare('SELECT 1 FROM consultations WHERE job=?').get('visual'));assert.equal(JSON.stringify(service.store.messages('general')).includes(id),false);
 const url=service.origin+'/api/chat-image?'+new URLSearchParams({conversation:'private',id});assert.equal((await fetch(url)).status,401);assert.equal((await fetch(url,{headers})).status,200);assert.equal((await fetch(url.replace('private','general'),{headers})).status,404);
 assert.equal((await fetch(service.origin+'/api/chat',{method:'POST',headers,body:JSON.stringify({conversation:'private',requestId:'visual',text:'Compare esta imagem',images:[]})})).status,409);
});

test('equipe: imagens particulares não cruzam integrantes, salas, executores ou consultas',async t=>{
 const dir=await directory(t),calls=[],hub=await startTeamHub({dataDir:dir,pollMs:2,coordinator:{async reply(input){calls.push(input);return 'Orientação';},async close(){}}});t.cleanups.push(()=>hub.close());
 const a=hub.database.addMember('A'),b=hub.database.addMember('B'),ca=new TeamClient({origin:hub.origin,...a}),cb=new TeamClient({origin:hub.origin,...b}),image=chatImage();
 await ca.chat('private','Meu print','private-image',[image]);const m=(await ca.messages('private'))[0],id=m.images[0].id;
 assert.equal((await cb.messages('private')).length,0);assert.equal((await cb.state()).messages.some(m=>m.images.length),false);
 await assert.rejects(cb.request('/image?'+new URLSearchParams({id,conversation:'private'})),/indisponível/);await assert.rejects(ca.request('/image?'+new URLSearchParams({id,conversation:'general'})),/indisponível/);
 const workerA=new TeamClient({origin:hub.origin,...a,boot:'A1'}),workerB=new TeamClient({origin:hub.origin,...b,boot:'B1'});await workerA.request('/worker/hello',{worker:true,body:{boot:'A1',capabilities:{chatImages:1}}});await workerB.request('/worker/hello',{worker:true,body:{boot:'B1'}});
 const claimed=await workerA.request('/worker/claim',{worker:true,body:{}});assert.equal(claimed.task.images.length,1);assert.equal((await workerB.request('/worker/claim',{worker:true,body:{}})).task,null);
 hub.database.submit(hub.database.authenticate(b.humanToken,'human'),{conversation:'private',text:'Print aguardando atualização','requestId':'old-worker-image',images:[image]});assert.equal((await workerB.request('/worker/claim',{worker:true,body:{}})).task,null);await cb.chat('private','Somente texto','old-worker-text');assert.equal((await workerB.request('/worker/claim',{worker:true,body:{}})).task.id,'old-worker-text');
 await workerA.request('/worker/consult',{worker:true,body:{taskId:claimed.task.id,requestId:'consult',question:'Como preservar o contrato?'}});assert.equal(calls[0].images,undefined);assert.equal((await cb.messages('general')).some(m=>m.images.length),false);
 await ca.chat('coordinator-private','Imagem particular para coordenadora','coord-image',[image]);await until(()=>hub.database.db.prepare('SELECT status FROM tasks WHERE id=?').get('coord-image').status==='completed');assert.equal(calls.at(-1).images.length,1);await assert.rejects(cb.request('/image?'+new URLSearchParams({id:(await ca.messages('coordinator-private'))[0].images[0].id,conversation:'coordinator-private'})),/indisponível/);
 await ca.chat('general','Referência compartilhada','public-image',[image]);await until(()=>hub.database.db.prepare('SELECT status FROM tasks WHERE id=?').get('public-image').status==='completed');const publicId=(await cb.messages('general')).find(m=>m.correlation==='public-image'&&m.images.length).images[0].id;assert.equal((await cb.request('/image?'+new URLSearchParams({id:publicId,conversation:'general'}))).mime,'image/png');
 await assert.rejects(ca.chat('private','Meu print','private-image',[]),/já usado/);hub.database.revoke(b.memberId);await assert.rejects(cb.request('/image?'+new URLSearchParams({id:publicId,conversation:'general'})),/revogada/);
});

test('central antiga recusa envio visual antes de despachar pixels',async t=>{
 const {createServer}=await import('node:http');let posts=0;const server=createServer((req,res)=>{if(req.method==='POST')posts++;res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({service:'GameDev Team Hub',version:'0.17.0'}));});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const client=new TeamClient({origin:'http://127.0.0.1:'+server.address().port,humanToken:'test-only'});await assert.rejects(client.chat('private','Referência','legacy',[chatImage()]),/Atualize o aplicativo da central/);assert.equal(posts,0);
});

test('adaptadores enviam pixels como imagem nativa, sem caminhos ou URLs externas',async t=>{
 const dir=await directory(t),[image]=validateImages([chatImage()]);
 const codex=new CodexClient();let turn;codex.request=async(method,args)=>{turn=args;codex.earlyCompleted.set('t',{status:'completed',items:[{type:'agentMessage',text:'Vi a imagem'}]});return{turn:{id:'t'}};};assert.equal(await codex.say('thread','Analise',{images:[image]}),'Vi a imagem');assert.equal(turn.input[1].type,'image');assert.ok(turn.input[1].url.startsWith('data:image/png;base64,'));
 let body;const gemini=new GeminiClient({credentials:{async key(){return 'TEST-ONLY';}},fetcher:async(url,args)=>{body=JSON.parse(args.body);return new Response(JSON.stringify({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:'Vi a imagem'}]}]}));}});const thread=await gemini.thread({workspace:dir,role:'teste'});await gemini.say(thread,'Analise',{model:'gemini-4-hydrogen',images:[image]});assert.deepEqual(body.input[0].content[1],{type:'image',mime_type:'image/png',data:image.data});assert.equal(body.store,false);
 const agy=new AntigravityClient();agy.sessions.set('session',{instructions:'Teste'});agy.promptImages=true;agy.request=async(method,args)=>{body=args;agy.answer=['Vi a imagem'];return{stopReason:'end_turn'};};await agy.say('session','Analise',{images:[image]});assert.deepEqual(body.prompt[1],{type:'image',mimeType:'image/png',data:image.data});agy.promptImages=false;await assert.rejects(agy.say('session','Analise',{images:[image]}),/não oferece análise/);
});

test('troca de provedor leva referências visuais só da mesma conversa e sobrevive ao reinício',async t=>{
 const dir=await directory(t),secureFiles=new SecureFiles(dir,randomBytes(32)),seen=[];
 const make=provider=>Object.assign(new Client(),{async thread(p){return provider+':'+p.workspace;},async say(id,text,options){seen.push({provider,id,text,options});return 'Entendi';}});
 let client=new ProviderClient({dataDir:dir,secureFiles,clients:{codex:make('codex'),gemini:make('gemini')}});const params={workspace:join(dir,'private'),role:'desenvolvedora'};let id=await client.thread(params);await client.say(id,'Referência',{images:[chatImage()]});await client.close();
 client=new ProviderClient({dataDir:dir,secureFiles,clients:{codex:make('codex'),gemini:make('gemini')}});t.cleanups.push(()=>client.close());id=await client.thread({...params,provider:'gemini',existing:id});await client.say(id,'Continue',{provider:'gemini'});assert.equal(seen.at(-1).options.images.length,1);assert.equal(seen.at(-1).text.includes(chatImage().data),false);
 const other=await client.thread({workspace:join(dir,'general'),role:'coordenadora',provider:'gemini'});await client.say(other,'Olá',{provider:'gemini'});assert.equal(seen.at(-1).options.images.length,0);assert.equal(seen.at(-1).text.includes('Referência'),false);
});
