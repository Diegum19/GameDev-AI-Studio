import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {TeamDatabase} from '../src/team/database.mjs';
import {startTeamHub} from '../src/team/hub.mjs';
import {TeamClient,teamOrigin} from '../src/team/client.mjs';
import {startTeamWorker} from '../src/team/worker.mjs';
import {fakeCoordinator,fakeRuntime} from './fixtures/team-runtime.mjs';
import {TeamController} from '../src/team/controller.mjs';
import {startServer} from '../src/server.mjs';
import {TeamCoordinatorRuntime,TeamDeveloperRuntime} from '../src/team/runtime.mjs';
import {FakeStudio} from './fixtures/studio.mjs';
async function fixture(t){const dir=mkdtempSync(join(tmpdir(),'gamedev-team-'));const hub=await startTeamHub({dataDir:dir,coordinator:fakeCoordinator,pollMs:30});const clients=[];for(const name of ['Diego','Amigo 1','Amigo 2']){const credentials=hub.database.transaction(()=>hub.database.addMember(name));clients.push({name,credentials,client:new TeamClient({origin:hub.origin,...credentials})});}const workers=[];t.after(async()=>{await Promise.all(workers.map(w=>w.close()));await hub.close();rmSync(dir,{recursive:true,force:true});});return{dir,hub,clients,workers};}
async function until(check){const deadline=Date.now()+8000;while(Date.now()<deadline){const r=await check();if(r)return r;await new Promise(r=>setTimeout(r,20));}throw new Error('Condição de teste não atingida.');}
test('endereços: TLS obrigatório fora de loopback e credenciais proibidas na URL',()=>{assert.equal(teamOrigin('http://127.0.0.1:1234'),'http://127.0.0.1:1234');assert.throws(()=>teamOrigin('http://100.64.0.1:1234'),/HTTPS/);assert.throws(()=>teamOrigin('https://user:pass@host.ts.net'),/sem senha/);assert.throws(()=>teamOrigin('https://host.ts.net/api'),/sem senha/);});
test('equipe exige login ChatGPT antes de iniciar modelos, sem fallback para API paga',async()=>{
  const refused={async account(){return{type:'apiKey'};},async thread(){assert.fail('Não deve iniciar um turno sem login ChatGPT.');}};
  const dev=new TeamDeveloperRuntime({name:'Teste',dataDir:'.local/unused',gateway:{}});dev.client=refused;dev.helper=refused;const coordinator=new TeamCoordinatorRuntime({},'.local/unused');coordinator.client=refused;
  await assert.rejects(dev.question({question:'Tarefa'}),/conta ChatGPT/);await assert.rejects(dev.help({question:'Ajuda'},'Orientação'),/conta ChatGPT/);await assert.rejects(coordinator.reply({question:'Plano'}),/conta ChatGPT/);
});
test('convite é atômico, expira e só permite três integrantes',()=>{let now=10000;const db=new TeamDatabase(':memory:',{clock:()=>now});try{const invite=db.invite();const a=db.join(invite.invite,'a');assert.ok(a.workerToken);assert.throws(()=>db.join(invite.invite,'b'),/utilizado/);const expired=db.invite();now+=600001;assert.throws(()=>db.join(expired.invite,'b'),/vencido/);db.addMember('b');db.addMember('c');assert.throws(()=>db.addMember('d'),/três/);}finally{db.close();}});
test('rede real local: três desenvolvedoras, consulta obrigatória e ajuda retornando à origem',async t=>{
  const {dir,hub,clients,workers}=await fixture(t);for(const c of clients)workers.push(await startTeamWorker({origin:hub.origin,credentials:c.credentials,name:c.name,dataDir:join(dir,c.credentials.memberId),runtimeFactory:fakeRuntime}));
  await clients[0].client.chat('private','PEER_HELP segredo particular do Diego','task-help');
  await until(async()=>{const state=await clients[0].client.state();return state.jobs[0]?.status==='completed';});
  const privateMessages=await clients[0].client.messages('private');assert.match(privateMessages.at(-1).text,/recebeu Ajuda técnica/);
  const shared=await clients[1].client.messages('general');assert.ok(shared.some(m=>m.sender.includes('→ Coordenadora')));assert.ok(shared.some(m=>m.sender.includes('→ IA de')));assert.equal(shared.some(m=>m.text.includes('segredo particular')),false);
  assert.equal((await clients[1].client.messages('private')).length,0);assert.equal(hub.database.db.prepare("SELECT count(*) AS n FROM exchanges WHERE status='completed'").get().n,2);
  assert.equal((await clients[0].client.state()).members.filter(m=>m.online).length,3);
});
test('escopos, replay, consulta obrigatória e substituição de sessão',async t=>{
  const {hub,clients}=await fixture(t);const c=clients[0];const worker=new TeamClient({origin:hub.origin,workerToken:c.credentials.workerToken,boot:'boot-1'});await worker.request('/worker/hello',{worker:true,body:{boot:'boot-1'}});
  await c.client.chat('private','Uma tarefa','same');await c.client.chat('private','Uma tarefa','same');assert.equal(hub.database.db.prepare('SELECT count(*) AS n FROM tasks').get().n,1);
  await assert.rejects(c.client.chat('private','Outra tarefa','same'),/já usado/);
  const task=(await worker.request('/worker/claim',{worker:true,body:{}})).task;
  await assert.rejects(worker.request('/worker/complete',{worker:true,body:{taskId:task.id,answer:'sem consulta'}}),/obrigatória/);
  await assert.rejects(new TeamClient({origin:hub.origin,humanToken:c.credentials.workerToken}).state(),/inválida/);
  await assert.rejects(new TeamClient({origin:hub.origin,workerToken:c.credentials.humanToken,boot:'x'}).request('/worker/state',{worker:true}),/inválida/);
  await assert.rejects(worker.request('/worker/hello',{worker:true,body:{boot:'boot-2'}}),/já tem/);
  await assert.rejects(clients[1].client.messages('private:'+c.credentials.memberId),/indisponível/);
  hub.database.revoke(c.credentials.memberId);await assert.rejects(c.client.state(),/revogada/);await assert.rejects(worker.request('/worker/heartbeat',{worker:true,body:{}}),/revogada/);
});
test('chat privado da coordenadora permanece separado do coletivo',async t=>{
  const {clients}=await fixture(t);await clients[0].client.chat('coordinator-private','Pergunta particular','coord-private');await until(async()=>{const s=await clients[0].client.state();return s.jobs[0]?.status==='completed';});assert.equal((await clients[1].client.messages('general')).length,0);assert.equal((await clients[1].client.messages('coordinator-private')).length,0);assert.equal((await clients[0].client.messages('coordinator-private')).length,2);
});
test('reinício interrompe execução antiga, preserva fila e recusa conclusão de sessão anterior',()=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-restart-')),file=join(dir,'hub.sqlite');let now=10000,db=new TeamDatabase(file,{clock:()=>now});
  try{const creds=db.addMember('Diego'),member=db.authenticate(creds.workerToken,'worker');db.hello(member,'old');db.submit(member,{conversation:'private',text:'Em execução',requestId:'running'});db.submit(member,{conversation:'private',text:'Na fila',requestId:'queued'});const first=db.claim(member,'old');assert.equal(first.id,'running');
    db.close();db=new TeamDatabase(file,{clock:()=>now});assert.equal(db.roster()[0].online,false);db.hello(member,'new');assert.throws(()=>db.complete(member,'old',first.id,{answer:'atrasada'}),/substituída/);assert.equal(db.state(member).jobs.find(j=>j.id==='running').status,'interrupted');assert.equal(db.claim(member,'new').id,'queued');
  }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});
test('consultas duplicadas concorrentes acionam a coordenadora uma única vez',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-idempotency-'));let calls=0;const hub=await startTeamHub({dataDir:dir,coordinator:{async reply(){calls++;await new Promise(r=>setTimeout(r,40));return 'Orientação';},async close(){}}});t.after(async()=>{await hub.close();rmSync(dir,{recursive:true,force:true});});
  const creds=hub.database.addMember('Diego'),human=new TeamClient({origin:hub.origin,...creds}),worker=new TeamClient({origin:hub.origin,...creds,boot:'a'});await worker.request('/worker/hello',{worker:true,body:{boot:'a'}});await human.chat('private','Tarefa','t');await assert.rejects(human.chat('general','Tarefa','t'),/já usado/);await worker.request('/worker/claim',{worker:true,body:{}});
  const body={taskId:'t',requestId:'consult-1',question:'Dúvida técnica'};const [a,b]=await Promise.all([worker.request('/worker/consult',{worker:true,body}),worker.request('/worker/consult',{worker:true,body})]);assert.equal(a.answer,b.answer);assert.equal(calls,1);await worker.request('/worker/consult',{worker:true,body});assert.equal(calls,1);await assert.rejects(worker.request('/worker/consult',{worker:true,body:{...body,question:'diferente'}}),/já usado/);
});
test('duas desenvolvedoras ocupadas podem pedir ajuda uma à outra sem ciclo de espera',async t=>{
  const {dir,hub,clients,workers}=await fixture(t);for(const c of clients.slice(0,2))workers.push(await startTeamWorker({origin:hub.origin,credentials:c.credentials,name:c.name,dataDir:join(dir,c.credentials.memberId),runtimeFactory:fakeRuntime}));
  await Promise.all(clients.slice(0,2).map((c,i)=>c.client.chat('private','PEER_HELP tarefa simultânea','cycle-'+i)));await until(async()=>{const states=await Promise.all(clients.slice(0,2).map(c=>c.client.state()));return states.every(s=>s.jobs[0].status==='completed');});assert.equal(hub.database.db.prepare("SELECT count(*) AS n FROM tasks WHERE kind='help' AND status='completed'").get().n,2);
});
test('revogação invalida uma chamada de espera já autenticada',async t=>{
  const {hub,clients}=await fixture(t);const c=clients[0],worker=new TeamClient({origin:hub.origin,...c.credentials,boot:'waiting'});await worker.request('/worker/hello',{worker:true,body:{boot:'waiting'}});
  const waiting=worker.request('/worker/claim',{worker:true,body:{}});const rejected=assert.rejects(waiting,/revogada/);await new Promise(r=>setTimeout(r,10));hub.database.revoke(c.credentials.memberId);hub.notify();await rejected;
});
test('controller restaura central, identidade, memória e conversas sem duplicar integrantes',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-controller-'));let controller=new TeamController({dataDir:dir,runtimeFactory:fakeRuntime,coordinator:fakeCoordinator});
  try{await controller.host({name:'Diego',port:0});const first=await controller.teamState();await controller.decision('Contratos antes das alterações.');await controller.chat({conversation:'coordinator-private',text:'Plano reservado',requestId:'saved-private'});await until(async()=> (await controller.teamState()).jobs[0].status==='completed');await controller.close();controller=new TeamController({dataDir:dir,runtimeFactory:fakeRuntime,coordinator:fakeCoordinator});await controller.restore();const second=await controller.teamState();assert.equal(second.memberId,first.memberId);assert.equal(second.members.length,1);assert.equal(second.decisions.length,1);assert.equal((await controller.messages('coordinator-private')).length,2);assert.equal((await controller.viewState()).capabilities.studioWrite,false);}
  finally{await controller.close();rmSync(dir,{recursive:true,force:true});}
});
test('API desktop da equipe bloqueia escrita, isola credenciais e serve a tela de conexão',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-team-api-'));const app=await startServer({dataDir:dir,robloxBridge:new FakeStudio(),teamRuntimeFactory:fakeRuntime,teamCoordinator:fakeCoordinator});t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});
  const request=async(path,body)=>fetch(app.origin+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+app.token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  assert.equal((await request('/api/team/host',{name:'Diego',port:0})).status,201);const state=await (await request('/api/state')).json();assert.equal(state.team.members.length,1);assert.equal(state.capabilities.studioWrite,false);assert.doesNotMatch(JSON.stringify(state),/humanToken|workerToken|adminToken|human_hash/);
  assert.equal((await request('/api/roblox/propose',{id:'x'})).status,403);assert.equal((await request('/api/roblox/apply',{id:'x'})).status,404);assert.equal((await request('/mcp',{})).status,403);
  assert.equal((await request('/api/roblox/select',{studio:'studio-test',testWrites:false})).status,200);
  assert.equal((await fetch(app.origin+'/team.js')).status,200);const invite=await (await request('/api/team/invite',{})).json();assert.ok(invite.invite);assert.equal((await fetch(app.origin+'/api/team/invite',{method:'POST',body:'{}'})).status,401);
});
