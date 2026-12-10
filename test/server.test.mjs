import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {EventEmitter} from 'node:events';
import {startServer} from '../src/server.mjs';
class FakeCodex extends EventEmitter{
  calls=[];async account(){return{type:'chatgpt'};}async thread(p){return p.existing??p.role;}async say(thread,text){this.calls.push({thread,text});return `Resposta de ${thread}`;}async close(){}
}

test('encerrar com EventSource aberto não publica após end nem emite exceção',async t=>{const dir=mkdtempSync(join(tmpdir(),'gamedev-sse-close-')),app=await startServer({dataDir:dir,client:new FakeCodex()});t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});const stream=await fetch(app.origin+'/api/events',{headers:{Authorization:'Bearer '+app.token}}),reader=stream.body.getReader();await reader.read();app.repository.disarm();await reader.read();await app.close();while(!(await reader.read()).done){}await new Promise(r=>setImmediate(r));app.repository.disarm();await new Promise(r=>setImmediate(r));});

test('encerramento aguarda trabalho nativo e fecha a prévia criada antes de terminar',async t=>{const dir=mkdtempSync(join(tmpdir(),'gamedev-native-close-')),app=await startServer({dataDir:dir,client:new FakeCodex()});t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});let release,entered,finished=false,closed=false;const gate=new Promise(r=>release=r),ready=new Promise(r=>entered=r),job=app.runNative(async()=>{entered();await gate;await app.webPreview.open({files:[{path:'index.html',bytes:Buffer.from('<h1>Fixture</h1>')}],report:{platformValidated:false}});finished=true;});await ready;const closing=app.close().then(()=>closed=true);await new Promise(r=>setImmediate(r));assert.equal(closed,false);await assert.rejects(app.runNative(async()=>{}),/encerrado/);release();await job;await closing;assert.equal(finished,true);assert.equal(app.webPreview.current,null);});

test('recuperação de jogadores e pastas externas exige superfície humana autenticada',async t=>{const dir=mkdtempSync(join(tmpdir(),'gamedev-recovery-http-')),client=new FakeCodex();let agents=[];let gateway;Object.defineProperty(client,'gateway',{get:()=>gateway,set:v=>{gateway=v;agents.push(v.token);}});const app=await startServer({dataDir:dir,client});t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});assert.equal(agents.length,2);assert.equal((await fetch(app.origin+'/data-recovery.js')).status,200);for(const path of ['/api/data-recovery/plans','/api/attachments/folders','/api/github/state']){assert.equal((await fetch(app.origin+path)).status,401);for(const token of agents)assert.equal((await fetch(app.origin+path,{headers:{Authorization:'Bearer '+token}})).status,401);assert.equal((await fetch(app.origin+path,{headers:{Authorization:'Bearer '+app.token}})).status,200);}assert.equal((await fetch(app.origin+'/api/objects/schema',{headers:{Authorization:'Bearer '+app.token}})).status,200);assert.equal((await fetch(app.origin+'/api/objects/schema',{headers:{Authorization:'Bearer '+app.token}})).headers.get('Cache-Control'),'no-store');});
test('HTTP: autenticação, origem, decisão persistente e roteamento com privacidade',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-http-'));const client=new FakeCodex();const app=await startServer({dataDir:dir,client});
  t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});
  const headers={Authorization:`Bearer ${app.token}`,'Content-Type':'application/json'};
  assert.equal((await fetch(`${app.origin}/api/state`)).status,401);
  assert.equal((await fetch(`${app.origin}/api/state`,{headers:{...headers,Origin:'https://evil.example'}})).status,403);
  assert.equal((await fetch(`${app.origin}/../PRODUCT_SPEC.md`)).status,404);
  const page=await fetch(app.origin);assert.match(page.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
  const message={conversation:'private',text:'Informação privada e minha tarefa',consult:false,requestId:'stable-id'};
  const send=()=>fetch(`${app.origin}/api/chat`,{method:'POST',headers,body:JSON.stringify(message)});
  assert.equal((await send()).status,202);await send();
  // Aguarda o fluxo assíncrono do teste, sem sleeps fixos.
  for(let i=0;i<40 && app.store.state().jobs[0]?.status==='running';i++)await new Promise(r=>setImmediate(r));
  assert.equal(client.calls.length,3);assert.match(client.calls[0].text,/prepare uma consulta técnica/);assert.doesNotMatch(client.calls[1].text,/Informação privada/);
  assert.match(client.calls[2].text,/Informação privada/);assert.equal(app.store.messages('private').filter(m=>m.sender==='Desenvolvedora').length,1);
  assert.equal(app.store.db.prepare('SELECT COUNT(*) AS n FROM consultations').get().n,1);
  assert.equal(app.store.messages('general').some(m=>m.text.includes('Informação privada')),false);
  const state=await(await fetch(`${app.origin}/api/state`,{headers})).json();assert.equal(state.capabilities.studioWrite,false);assert.equal(state.jobs[0].status,'completed');
  const saved=await fetch(`${app.origin}/api/decisions`,{method:'POST',headers,body:JSON.stringify({text:'Sem divisão permanente de sistemas.'})});assert.equal(saved.status,201);assert.equal(app.store.state().decisions.length,1);
});
test('coordenação obrigatória: falha da coordenadora impede prosseguir e propor',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-coordination-'));const client=new FakeCodex();
  client.say=async function(thread,text){this.calls.push({thread,text});if(thread==='Coordenadora')throw new Error('Coordenadora indisponível');return 'Como organizar esta mudança?';};
  const app=await startServer({dataDir:dir,client});t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});
  app.store.startJob('coord-fail','private','Tarefa');await app.orchestrator.run({conversation:'private',text:'Tarefa',requestId:'coord-fail'});
  assert.equal(app.store.state().jobs[0].status,'failed');assert.equal(client.calls.length,2);assert.throws(()=>app.orchestrator.assertCoordinated(),/consultar/);
  assert.equal(app.store.messages('private').some(m=>m.sender==='Desenvolvedora'),false);
});
test('chat privado da coordenadora usa sessão separada e não publica na sala coletiva',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-coordinator-chat-'));const client=new FakeCodex();const app=await startServer({dataDir:dir,client});t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});
  app.store.startJob('private-coord','coordinator-private','Assunto particular');await app.orchestrator.run({conversation:'coordinator-private',text:'Assunto particular',requestId:'private-coord'});
  assert.equal(client.calls.length,1);assert.equal(app.store.messages('general').length,0);assert.equal(app.store.messages('coordinator-private').at(-1).sender,'Coordenadora');
  assert.equal(app.store.db.prepare('SELECT COUNT(*) AS n FROM consultations').get().n,0);
});
test('conversa automática permite contrapontos e limita ciclos de mensagens',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-team-chat-'));const client=new FakeCodex();const app=await startServer({dataDir:dir,client});t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});
  app.store.startJob('dialogue','private','Planejamento');app.orchestrator.activeDeveloperJob={id:'dialogue',exchanges:0};
  for(let n=0;n<4;n++)assert.ok((await app.orchestrator.consult(`Pergunta técnica ${n}`)).answer);
  await assert.rejects(app.orchestrator.consult('Novo ciclo'),/Limite/);assert.equal(app.store.db.prepare('SELECT count(*) AS n FROM consultations').get().n,4);assert.equal(app.orchestrator.assertCoordinated(),'dialogue');
});
