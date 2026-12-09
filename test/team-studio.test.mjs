import{TerrainStudio,terrainPlan,region}from'./fixtures/terrain.mjs';
import{DraftStudio}from'./fixtures/drafts.mjs';
import{DraftMonitor}from'../src/roblox/drafts.mjs';
import {Objects} from './fixtures/objects.mjs';
import{FakeGitHub}from'./fixtures/github.mjs';
import{GitHubAPI}from'../src/github/api.mjs';
import{GameRepository}from'../src/github/repository.mjs';
import{SecureFiles}from'../src/security.mjs';
import{randomBytes}from'node:crypto';
import {Construction} from '../src/roblox/construction.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Store} from '../src/store.mjs';
import {RobloxGateway,sourceHash} from '../src/roblox/gateway.mjs';
import {startTeamHub} from '../src/team/hub.mjs';
import {startTeamWorker} from '../src/team/worker.mjs';
import {TeamClient} from '../src/team/client.mjs';
import {startServer} from '../src/server.mjs';
import {fakeCoordinator,fakeRuntime} from './fixtures/team-runtime.mjs';
import {FakeStudio} from './fixtures/studio.mjs';

async function fixture(t,{objectMode=false,automatic=false,terrainMode=false,draftMode=false}={}){
  const dir=mkdtempSync(join(tmpdir(),'gamedev-team-studio-')),store=new Store(join(dir,'studio.sqlite'));store.bootstrap();const bridge=terrainMode?new TerrainStudio():draftMode?new DraftStudio():objectMode?new Objects():new FakeStudio(),gateway=new RobloxGateway(store,{bridge});
  if(automatic)gateway.construction=new Construction(store,gateway);
  let f;const coordinator=automatic?{async reply(input){if(input.question.startsWith('REVISÃO AUTOMÁTICA')){await f.onReview?.();const packet=JSON.parse(input.question.slice(input.question.indexOf('\n')+1));return JSON.stringify({decision:'approve',digest:packet.digest,reason:'Revisão simulada de teste.'});}return fakeCoordinator.reply(input);},async close(){}}:fakeCoordinator;
  f={dir,store,bridge,gateway,hub:await startTeamHub({dataDir:join(dir,'central'),studioGateway:gateway,coordinator,pollMs:20}),members:[],workers:[]};
  t.after(async()=>{await Promise.all(f.workers.map(w=>w.close()));await f.hub.close();store.close();rmSync(dir,{recursive:true,force:true});});
  for(const [i,name] of ['Diego','Amigo 1','Amigo 2'].entries()){const credentials=f.hub.database.addMember(name),boot='boot-'+i,client=new TeamClient({origin:f.hub.origin,...credentials,boot});await client.request('/worker/hello',{worker:true,body:{boot}});f.members.push({credentials,client,boot,name});}
  await f.hub.studio.select('studio-test',{testWrites:true});if(automatic)gateway.construction.configure({enabled:true,revision:0});return f;
}
async function task(f,i=0,{consult=true,id='task-'+i}={}){const m=f.members[i];await m.client.chat('private','Tarefa privada '+i,id);const t=(await m.client.request('/worker/claim',{worker:true,body:{}})).task;assert.equal(t.id,id);if(consult)await m.client.request('/worker/consult',{worker:true,body:{taskId:id,requestId:'consult-'+id,question:'Contexto técnico mínimo'}});m.task=t;return t;}
const call=(f,i,name,args)=>f.members[i].client.request('/worker/studio',{worker:true,body:{taskId:f.members[i].task.id,name,args}});

test('Terrain da equipe exige leitura própria e consulta; usa reserva estrutural e revisão central',async t=>{const f=await fixture(t,{automatic:true,terrainMode:true});await task(f,0);await task(f,1);const shareId=f.hub.studio.share.id,read=await call(f,0,'studio_objects',{action:'terrain',id:JSON.stringify(region),shareId}),args={shareId,plan:JSON.stringify(terrainPlan),expectedHash:read.hash,task:'Criar relevo de teste',requestId:'terrain-team'};await assert.rejects(call(f,1,'studio_object_propose',args),/Leia/);const op=await call(f,0,'studio_object_propose',args);assert.equal(op.status,'committed');assert.equal(op.execution.reviewedBy,'coordinator');assert.equal(f.bridge.terrainCalls,1);const current=await call(f,1,'studio_objects',{action:'terrain',id:JSON.stringify(region),shareId}),waiting=await call(f,1,'studio_object_propose',{...args,requestId:'terrain-team-second',expectedHash:current.hash,plan:JSON.stringify({...terrainPlan,brushes:[{...terrainPlan.brushes[0],mode:'paint',material:'Rock'}]})});assert.equal(waiting.waiting,true);assert.equal(f.bridge.terrainCalls,1);assert.ok(f.hub.database.db.prepare("SELECT text FROM messages WHERE room='general'").all().every(m=>!m.text.includes('Tarefa privada')));});

test('Draft da equipe retoma uma única vez com nova consulta, inclusive commit antes de estacionar',async t=>{for(const early of [false,true]){const f=await fixture(t,{automatic:true,draftMode:true});await task(f,0);const op=await propose(f,0);assert.equal(op.waitReason,'draft-commit');const monitor=new DraftMonitor(f.gateway,{interval:60000,resolved:async()=>{f.hub.studio.work.reconcile();f.hub.notify();}});t.after(()=>monitor.close());if(early){f.bridge.commit();await monitor.poll();}await f.members[0].client.request('/worker/park',{worker:true,body:{taskId:f.members[0].task.id}});if(!early){f.bridge.commit();await monitor.poll();}f.hub.studio.work.reconcile();const next=(await f.members[0].client.request('/worker/claim',{worker:true,body:{}})).task;assert.ok(next&&next.id!==f.members[0].task.id);assert.equal(next.resumeOf,f.members[0].task.id);f.members[0].task=next;await assert.rejects(call(f,0,'studio_read',{id:'module1',shareId:f.hub.studio.share.id}),/consulte|coordenadora|consulta/i);await f.members[0].client.request('/worker/consult',{worker:true,body:{taskId:next.id,requestId:'resume-consult',question:'Confirmar o que já foi concluído e continuar somente o restante'}});const read=await call(f,0,'studio_read',{id:'module1',shareId:f.hub.studio.share.id});assert.equal(read.source,op.after_source);f.hub.studio.work.reconcile();assert.equal(f.hub.database.db.prepare("SELECT count(*) n FROM tasks WHERE status='queued'").get().n,0);assert.equal(f.bridge.calls,1);await monitor.close();}});

test('construção da equipe aplica após consulta e revisão central; não depende de três PCs ativos',async t=>{const f=await fixture(t,{automatic:true});await task(f,0);const result=await propose(f,0);assert.equal(result.status,'committed');assert.equal(result.execution.reviewedBy,'coordinator');assert.equal(f.bridge.calls,1);assert.equal(f.gateway.construction.state().recent[0].status,'completed');const rows=f.hub.database.db.prepare("SELECT * FROM messages WHERE room='general'").all();assert.ok(rows.some(m=>m.sender==='Coordenadora → Revisão'));assert.ok(rows.every(m=>!m.text.includes('Tarefa privada')));});
test('revogação durante revisão automática da equipe cancela escrita',async t=>{const f=await fixture(t,{automatic:true});await task(f,0);f.onReview=()=>f.hub.database.revoke(f.members[0].credentials.memberId);await assert.rejects(propose(f,0),/revog|válido|Reserva|Tarefa/);assert.equal(f.bridge.calls,0);assert.equal(f.gateway.construction.state().recent[0].status,'stopped');});
test('reserva estrutural autorizada permite etapa de código sem abrir concorrência a outra IA',async t=>{const f=await fixture(t,{automatic:true,objectMode:true});await task(f,0);const share=f.hub.studio.share.id,r=await call(f,0,'studio_objects',{action:'read',id:'parent',shareId:share});const op=await call(f,0,'studio_object_propose',{shareId:share,plan:JSON.stringify({kind:'create',parentId:'parent',node:{className:'Folder',properties:{Name:'SistemaNovo'}}}),expectedHash:r.hash,task:'Criar sistema incremental',requestId:'auto-structure'});assert.equal(op.status,'committed');const currentTask=f.hub.database.db.prepare('SELECT * FROM tasks WHERE id=?').get(f.members[0].task.id),member=f.hub.database.db.prepare('SELECT * FROM members WHERE id=?').get(f.members[0].credentials.memberId);const narrowed=f.hub.studio.work.request({task:currentTask,member,boot:f.members[0].boot},share,'Etapa de fonte',[{id:'module1',path:'ServerScriptService.module1'}],'source-inside-structure');assert.equal(narrowed.status,'granted');await task(f,1);assert.equal((await propose(f,1,{requestId:'waiting-structure'})).waiting,true);const source=await propose(f,0);assert.equal(source.status,'committed');assert.equal(f.bridge.calls,1);assert.equal(f.bridge.objectCalls,1);});
test('objetos da equipe exigem consulta e leitura próprias; reserva estrutural exclui etapa de código',async t=>{const f=await fixture(t,{objectMode:true});await task(f,0,{consult:false});const share=f.hub.studio.share.id;await assert.rejects(call(f,0,'studio_objects',{action:'read',id:'parent',shareId:share}),/consulta automática/);await f.members[0].client.request('/worker/consult',{worker:true,body:{taskId:f.members[0].task.id,requestId:'consult-object',question:'Etapa estrutural'}});const coor=await f.hub.studio.call('studio_objects',{action:'read',id:'parent',shareId:share}),args={shareId:share,plan:JSON.stringify({kind:'create',parentId:'parent',node:{className:'Folder',properties:{Name:'Nova'}}}),expectedHash:coor.hash,task:'Criar pasta revisável',requestId:'object-main'};await assert.rejects(call(f,0,'studio_object_propose',args),/Leia o objeto/);await call(f,0,'studio_objects',{action:'read',id:'parent',shareId:share});const op=await call(f,0,'studio_object_propose',args);assert.equal(op.status,'prepared');await task(f,1);assert.equal((await propose(f,1,{requestId:'source-waits'})).waiting,true);assert.equal(f.bridge.calls,0);assert.equal(f.bridge.objectCalls,0);});
test('coordenadora e apoio só consultam objetos; revogar autora invalida aprovação estrutural',async t=>{const f=await fixture(t,{objectMode:true});await task(f);const share=f.hub.studio.share.id,r=await call(f,0,'studio_objects',{action:'read',id:'parent',shareId:share}),args={shareId:share,plan:JSON.stringify({kind:'create',parentId:'parent',node:{className:'Folder',properties:{Name:'Revisada'}}}),expectedHash:r.hash,task:'Revisar',requestId:'revoke-object'};await assert.rejects(f.hub.studio.call('studio_object_propose',args),/permitid/);const op=await call(f,0,'studio_object_propose',args);f.hub.database.revoke(f.members[0].credentials.memberId);await assert.rejects(f.hub.studio.apply(op.id),/deixou de ser válido|revog|Reserva/);assert.equal(f.bridge.objectCalls,0);assert.equal(f.gateway.detail(op.id).status,'prepared');});
async function read(f,i=0,id='module1'){const catalog=await call(f,i,'studio_catalog',{});return call(f,i,'studio_read',{id,shareId:catalog.shareId});}
async function propose(f,i=0,{id='module1',requestId='proposal',source='return {changed = true}\n',reading}={}){const r=reading??await read(f,i,id);return call(f,i,'studio_propose',{id,shareId:r.shareId,expectedHash:r.hash,source,task:'Alteração técnica mínima',requestId});}

test('Roblox equipe: três autoras leem; uma reserva e duas aguardam sem escrever',async t=>{
  const f=await fixture(t);await Promise.all(f.members.map((_,i)=>task(f,i)));const ops=await Promise.all(f.members.map((_,i)=>propose(f,i,{source:`return ${i+1}\n`})));
  assert.equal(ops.filter(o=>o.id).length,1);assert.equal(ops.filter(o=>o.waiting).length,2);assert.equal(f.bridge.calls,0);assert.equal(f.hub.studio.state().operations.length,1);assert.equal(f.hub.studio.state().reservations.length,3);
  const cat=await f.hub.studio.call('studio_catalog',{}),source=await f.hub.studio.call('studio_read',{id:'module1',shareId:cat.shareId});assert.equal(source.hash,ops.find(o=>o.id).before_hash);
  await assert.rejects(f.hub.studio.call('studio_propose',{id:'module1'}),/permitid/);assert.equal(f.hub.database.db.prepare("SELECT count(*) AS n FROM studio_events WHERE actor='coordinator' AND tool='studio_read'").get().n,1);
});
test('Roblox equipe: uma proposta ativa e duas na fila, aprovação idempotente',async t=>{
  const f=await fixture(t);for(let i=0;i<3;i++)await task(f,i);const ops=await Promise.all(f.members.map((_,i)=>propose(f,i,{source:`return ${i+2}\n`})));
  assert.equal(ops.filter(o=>o.waiting).length,2);const prepared=ops.find(o=>o.id);
  await f.hub.studio.apply(prepared.id);assert.equal(f.bridge.calls,1);assert.equal(f.store.db.prepare('SELECT count(*) AS n FROM versions').get().n,2);
  await f.hub.studio.apply(prepared.id);assert.equal(f.bridge.calls,1);
});

test('fila: descartar proposta libera a próxima etapa sem conceder escrita à IA',async t=>{
  const f=await fixture(t);await task(f,0);await task(f,1);const op=await propose(f,0),pending=await propose(f,1);
  assert.equal(pending.waiting,true);await f.members[1].client.request('/worker/park',{worker:true,body:{taskId:f.members[1].task.id}});
  await f.members[0].client.request('/worker/complete',{worker:true,body:{taskId:f.members[0].task.id,answer:'Proposta para revisão'}});
  assert.equal(f.hub.studio.work.state().find(r=>r.id===op.metadata.team.workId).status,'review');
  f.hub.studio.dismiss(op.id);assert.equal(f.gateway.detail(op.id).status,'rejected');assert.equal(f.bridge.calls,0);
  const resumed=(await f.members[1].client.request('/worker/claim',{worker:true,body:{}})).task;
  assert.notEqual(resumed.id,f.members[1].task.id);assert.equal(resumed.root,f.members[1].task.id);
  f.members[1].task=resumed;await assert.rejects(read(f,1),/coordenadora/);
});

test('fila: resultado incerto nunca passa a vez, inclusive após expiração e reinício',async t=>{
  const f=await fixture(t);await task(f,0);await task(f,1);const op=await propose(f,0);await propose(f,1);await f.members[1].client.request('/worker/park',{worker:true,body:{taskId:f.members[1].task.id}});
  f.bridge.timeout=true;await assert.rejects(f.hub.studio.apply(op.id),/Timeout/);assert.throws(()=>f.hub.studio.dismiss(op.id),/não enviada/);
  const now=f.hub.database.clock()+1000000;f.hub.database.clock=()=>now;f.hub.studio.work.reconcile();
  assert.equal(f.hub.studio.work.state().find(r=>r.id===op.metadata.team.workId).status,'blocked');assert.match(f.hub.studio.work.state().find(r=>r.id===op.metadata.team.workId).instruction,/incerto/);assert.equal(f.bridge.calls,1);
  await f.hub.close();f.hub=await startTeamHub({dataDir:join(f.dir,'central'),studioGateway:f.gateway,coordinator:fakeCoordinator,pollMs:20});
  f.hub.studio.work.reconcile();assert.equal(f.hub.studio.work.state().filter(r=>r.status==='blocked').length,1);assert.equal(f.hub.studio.work.state().filter(r=>r.status==='granted').length,0);assert.equal(f.gateway.detail(op.id).status,'uncertain');
});

test('fila: expiração impede aprovar código antigo e retoma uma etapa com identidade nova',async t=>{
  const f=await fixture(t);await task(f,0);await task(f,1);const op=await propose(f,0);await propose(f,1);await f.members[1].client.request('/worker/park',{worker:true,body:{taskId:f.members[1].task.id}});
  const now=f.hub.database.clock()+900001;f.hub.database.clock=()=>now;f.hub.database.db.prepare('UPDATE members SET seen=?').run(now);f.hub.studio.work.reconcile();
  await assert.rejects(f.hub.studio.apply(op.id),/Reserva/);const resumed=(await f.members[1].client.request('/worker/claim',{worker:true,body:{}})).task;assert.notEqual(resumed.id,f.members[1].task.id);assert.equal(f.bridge.calls,0);
});
test('Roblox equipe: scripts diferentes permitem escrita independente',async t=>{
  const f=await fixture(t);await task(f,0);await task(f,1);const [a,b]=await Promise.all([propose(f,0),propose(f,1,{id:'module2',source:'return {valid = false}\n'})]);await Promise.all([f.hub.studio.apply(a.id),f.hub.studio.apply(b.id)]);assert.equal(f.bridge.calls,2);
});
test('Roblox equipe: encerramento aguarda aplicação local antes de fechar o banco da central',async t=>{
  const f=await fixture(t);await task(f);const op=await propose(f);let release,dispatched;const sent=new Promise(r=>dispatched=r),barrier=new Promise(r=>release=r);f.bridge.beforeSwap=async()=>{dispatched();await barrier;};const applying=f.hub.studio.apply(op.id);await sent;let closed=false;const closing=f.hub.close().then(()=>closed=true);await new Promise(r=>setImmediate(r));assert.equal(closed,false);release();await applying;await closing;assert.equal(f.gateway.detail(op.id).status,'committed');assert.equal(f.bridge.calls,1);
});
test('Roblox equipe: consulta obrigatória, leitura por tarefa e limites da sessão de apoio',async t=>{
  const f=await fixture(t);await task(f,0,{consult:false});await assert.rejects(read(f),/coordenadora/);
  const m=f.members[0];await m.client.request('/worker/consult',{worker:true,body:{taskId:m.task.id,requestId:'first',question:'Plano'}});const shareId=f.hub.studio.state().selection.shareId;
  await assert.rejects(propose(f,0,{reading:{shareId,hash:sourceHash(f.bridge.sources.get('module1'))}}),/Leia esta versão/);await read(f);
  f.hub.database.db.prepare("UPDATE tasks SET kind='help' WHERE id=?").run(m.task.id);await assert.rejects(propose(f),/sem permissão/);assert.equal(f.gateway.operations().length,0);
});
test('Roblox equipe: leitura de colega não autoriza proposta, mesmo conhecendo o hash',async t=>{
  const f=await fixture(t);await task(f,0);await task(f,1);const r=await read(f,0);await assert.rejects(propose(f,1,{reading:r}),/Leia esta versão/);assert.equal(f.bridge.calls,0);
});
test('Roblox equipe: seleção nova invalida leituras e propostas da sessão anterior',async t=>{
  const f=await fixture(t);await task(f);const r=await read(f),op=await propose(f,0,{reading:r});await f.hub.studio.select('studio-test',{testWrites:true});
  await assert.rejects(propose(f,0,{reading:r,requestId:'new'}),/compartilhado mudou/);await assert.rejects(f.hub.studio.apply(op.id),/compartilhado mudou/);assert.equal(f.bridge.calls,0);
});
test('Roblox equipe: edição externa posterior e corrida no callback preservam a fonte externa',async t=>{
  const f=await fixture(t);await task(f);const op=await propose(f);f.bridge.sources.set('module1','return "manual"\n');await assert.rejects(f.hub.studio.apply(op.id),/obsoleta/);assert.equal(f.bridge.calls,0);
  const race=await propose(f,0,{requestId:'race'});f.bridge.beforeSwap=()=>{assert.equal(f.gateway.detail(race.id).status,'applying');assert.equal(f.gateway.detail(race.id).before_source,'return "manual"\n');f.bridge.sources.set('module1','return "manual durante envio"\n');};await assert.rejects(f.hub.studio.apply(race.id),/alterado/);assert.equal(f.bridge.sources.get('module1'),'return "manual durante envio"\n');
});
test('Roblox equipe: revogação entre leitura de aplicação e envio cancela antes da escrita',async t=>{
  const f=await fixture(t);await task(f);const op=await propose(f);f.bridge.beforeRead=()=>f.hub.database.revoke(f.members[0].credentials.memberId);await assert.rejects(f.hub.studio.apply(op.id),/Autor ou tarefa/);assert.equal(f.bridge.calls,0);assert.equal(f.gateway.detail(op.id).status,'prepared');
});
test('Roblox equipe: resposta de leitura em atraso não sobrevive à revogação',async t=>{
  const f=await fixture(t);await task(f);f.bridge.beforeRead=()=>f.hub.database.revoke(f.members[0].credentials.memberId);await assert.rejects(read(f),/revogado/);assert.equal(f.hub.database.db.prepare('SELECT count(*) AS n FROM studio_reads').get().n,0);
});
test('Roblox equipe: resultado incerto bloqueia recurso após prazo e nova seleção',async t=>{
  const f=await fixture(t);await task(f);const op=await propose(f);f.bridge.timeout=true;await assert.rejects(f.hub.studio.apply(op.id),/Timeout/);assert.equal(f.gateway.detail(op.id).status,'uncertain');let now=Date.now()+400000;f.store.clock=()=>now;
  await f.hub.studio.select('studio-test',{testWrites:true});await assert.rejects(propose(f,0,{requestId:'next'}),/incerto/);assert.equal(f.bridge.calls,1);assert.throws(()=>f.store.reserve({project:'initial',resource:op.resource,owner:'outro',task:'retomar'}),/incerto/);
});
test('Roblox equipe: reinício preserva journal e histórico, mas exige selecionar e propor novamente',async t=>{
  const f=await fixture(t);await task(f);const op=await propose(f);f.store.db.prepare("UPDATE write_operations SET status='applying' WHERE id=?").run(op.id);await f.hub.close();f.hub=await startTeamHub({dataDir:join(f.dir,'central'),studioGateway:f.gateway,coordinator:fakeCoordinator,pollMs:20});assert.equal(f.hub.studio.state().selection,null);assert.equal(f.hub.studio.state().operations[0].status,'applying');await assert.rejects(f.hub.studio.apply(op.id),/selecionar/);assert.throws(()=>f.store.reserve({project:'initial',resource:op.resource,owner:'outro',task:'retomar'}),/incerto/);assert.equal(f.bridge.calls,0);
});
test('Roblox equipe: proposta não pode ser reutilizada por outra tarefa com mesmo requestId',async t=>{
  const f=await fixture(t);await task(f);const op=await propose(f);assert.equal((await propose(f)).id,op.id);await f.members[0].client.request('/worker/complete',{worker:true,body:{taskId:f.members[0].task.id,answer:'Proposta pronta'}});await task(f,0,{id:'new-task'});await assert.rejects(propose(f),/Identificador já usado/);assert.equal(f.gateway.operations().length,1);
});
test('Roblox equipe: publicado permite análise, aplicação segue recusada',async t=>{
  const f=await fixture(t);f.bridge.published=true;await assert.rejects(f.hub.studio.select('studio-test',{testWrites:true}),/não publicado/);await f.hub.studio.select('studio-test',{testWrites:false});await task(f);const op=await propose(f);await assert.rejects(f.hub.studio.apply(op.id),/habilitada/);assert.equal(f.bridge.calls,0);
});
test('Roblox equipe: tokens de IAs não aplicam e inventário de apoio só contém leitura',async t=>{
  const f=await fixture(t);const c=f.members[0].client;for(const name of ['studio_apply','execute_luau','multi_edit','open_cloud_invoke','studio_select'])await assert.rejects(c.request('/worker/studio',{worker:true,body:{name,args:{},taskId:'x'}}),/não permitida/);
  await assert.rejects(c.request('/studio/apply',{body:{id:'x'}}),/indisponível/);await assert.rejects(c.request('/worker/studio',{worker:true,body:{name:'studio_catalog',args:{code:'arbitrário'},taskId:'x'}}),/argumentos/);
  await c.request('/worker/disconnect',{worker:true,body:{}});let gateways;
  f.workers.push(await startTeamWorker({origin:f.hub.origin,credentials:f.members[0].credentials,name:'Teste',dataDir:join(f.dir,'worker'),runtimeFactory:options=>{gateways=options;return fakeRuntime(options);}}));
  async function inventory(gateway){const res=await fetch(gateway.origin+'/mcp',{method:'POST',headers:{Authorization:'Bearer '+gateway.token,'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})});return(await res.json()).result.tools.map(t=>t.name);}
  assert.equal((await inventory(gateways.gateway)).length,11);assert.deepEqual(await inventory(gateways.helperGateway),['studio_objects','studio_catalog','studio_read','repository_catalog','repository_read']);
});

test('GitHub equipe funciona sem Studio, exige consulta e revisão e preserva correlação',async t=>{const f=await fixture(t,{automatic:true}),remote=new FakeGitHub(),api=new GitHubAPI({dataDir:f.dir,secureFiles:new SecureFiles(f.dir,randomBytes(32)),fetcher:remote.fetch}),repository=new GameRepository(f.store,{api});f.gateway.repository=repository;await api.connect('github_pat_'+('T'.repeat(50)));await repository.select({repository:'Fixture/Game',branch:'codex/test'});repository.configure({enabled:true,revision:repository.revision});f.gateway.selection=null;f.hub.studio.share=null;await task(f,0,{consult:false});await assert.rejects(call(f,0,'repository_catalog',{}),/consulta automática/);await f.members[0].client.request('/worker/consult',{worker:true,body:{taskId:f.members[0].task.id,requestId:'repo-consult',question:'Alterar somente o valor do jogo web'}});const catalog=await call(f,0,'repository_catalog',{}),read=await call(f,0,'repository_read',{path:'game.js',shareId:catalog.shareId}),input={files:JSON.stringify([{path:'game.js',source:'export const value=7;',expectedHash:read.hash}]),expectedHead:read.head,task:'Alteração web revisada',requestId:'repo-main',shareId:catalog.shareId};const op=await call(f,0,'repository_propose',input);assert.equal(op.status,'committed');assert.equal(op.execution.verified,true);assert.equal(remote.calls.filter(c=>c.method==='PATCH').length,1);assert.equal((await call(f,0,'repository_propose',input)).status,'committed');const shared=f.hub.database.db.prepare("SELECT * FROM messages WHERE room='general'").all();assert.ok(shared.some(m=>m.sender==='Coordenadora → Revisão'));assert.ok(shared.filter(m=>m.text.includes('REVISÃO')||m.sender.includes('Revisão')).every(m=>m.correlation===f.members[0].task.id));assert.ok(!shared.some(m=>m.text.includes('Tarefa privada')));await repository.close();});

test('GitHub equipe recusa leitura de outro membro, sessão antiga e revogação durante revisão',async t=>{const f=await fixture(t,{automatic:true}),remote=new FakeGitHub(),api=new GitHubAPI({dataDir:f.dir,secureFiles:new SecureFiles(f.dir,randomBytes(32)),fetcher:remote.fetch}),repository=new GameRepository(f.store,{api});f.gateway.repository=repository;await api.connect('github_pat_'+('T'.repeat(50)));await repository.select({repository:'Fixture/Game',branch:'codex/test'});repository.configure({enabled:true,revision:repository.revision});f.gateway.selection=null;f.hub.studio.share=null;await task(f,0);await task(f,1);const catalog=await call(f,0,'repository_catalog',{}),read=await call(f,0,'repository_read',{path:'game.js',shareId:catalog.shareId}),input={files:JSON.stringify([{path:'game.js',source:'export const value=8;',expectedHash:read.hash}]),expectedHead:read.head,task:'Alteração revogada',requestId:'repo-revoked',shareId:catalog.shareId};await assert.rejects(call(f,1,'repository_propose',input),/Leia cada/);f.onReview=()=>f.hub.database.revoke(f.members[0].credentials.memberId);await assert.rejects(call(f,0,'repository_propose',input),/revog|Tarefa/);assert.equal(remote.calls.filter(c=>c.method==='PATCH').length,0);await repository.select({repository:'Fixture/Game',branch:'codex/test'});await assert.rejects(call(f,1,'repository_read',{path:'game.js',shareId:catalog.shareId}),/sessão/);await repository.close();});
test('Roblox equipe: histórico local anterior não é compartilhado',async t=>{
  const f=await fixture(t);const r=await f.gateway.read('module1'),op=await f.gateway.propose({id:r.id,expectedHash:r.hash,source:'return 99',task:'Motivo privado anterior',requestId:'local-private'});assert.equal(f.hub.studio.state().operations.length,0);assert.throws(()=>f.hub.studio.detail(op.id),/não encontrada/);
});
test('Roblox equipe: integrante lê a referência central, mas não seleciona nem aplica pelo seu desktop',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-two-desktops-')),centralBridge=new FakeStudio(),friendBridge=new FakeStudio();friendBridge.sources.set('module1','return "outro Studio"');
  const central=await startServer({dataDir:join(dir,'host'),robloxBridge:centralBridge,teamRuntimeFactory:fakeRuntime,teamCoordinator:fakeCoordinator}),friend=await startServer({dataDir:join(dir,'friend'),robloxBridge:friendBridge,teamRuntimeFactory:fakeRuntime,teamCoordinator:fakeCoordinator});t.after(async()=>{await friend.close();await central.close();rmSync(dir,{recursive:true,force:true});});
  await central.team.host({name:'Diego',port:0});const {invite}=await central.team.invite();await friend.team.join({name:'Amigo',origin:central.team.hub.origin,invite});await central.team.selectStudio('studio-test',{testWrites:true});
  const headers={Authorization:'Bearer '+friend.token,'Content-Type':'application/json'};const catalog=await(await fetch(friend.origin+'/api/roblox/catalog',{headers})).json();const reading=await(await fetch(friend.origin+`/api/roblox/read?id=module1&shareId=${catalog.shareId}`,{headers})).json();assert.equal(reading.source,centralBridge.sources.get('module1'));assert.notEqual(reading.source,friendBridge.sources.get('module1'));
  for(const route of ['select','apply','inspect-uncertain'])assert.equal((await fetch(friend.origin+'/api/roblox/'+route,{method:'POST',headers,body:JSON.stringify({studio:'studio-test',testWrites:true,id:'any'})})).status,403);assert.equal((await friend.team.viewState()).capabilities.studioWrite,false);
});
