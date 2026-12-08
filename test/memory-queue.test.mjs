import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Store} from '../src/store.mjs';
import {TeamDatabase} from '../src/team/database.mjs';
import {startTeamHub} from '../src/team/hub.mjs';
import {startTeamWorker} from '../src/team/worker.mjs';
import {TeamClient} from '../src/team/client.mjs';
import {RobloxGateway} from '../src/roblox/gateway.mjs';
import {FakeStudio} from './fixtures/studio.mjs';
import {coordinatorMemory} from '../src/memory.mjs';
import {SecureFiles} from '../src/security.mjs';
import {TeamStudio} from '../src/team/studio.mjs';
const until=async fn=>{for(let i=0;i<400;i++){if(await fn())return;await new Promise(r=>setTimeout(r,15));}throw new Error('Estado esperado não chegou.');};

test('memória e fila criptografadas persistem; reinício não retoma etapa com sessão antiga',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-memory-work-secure-')),secure=new SecureFiles(dir,Buffer.alloc(32,9)),path=join(dir,'team.sqlite');
  let database=new TeamDatabase(path,{secureFiles:secure});const store=new Store(':memory:');store.bootstrap();const gateway=new RobloxGateway(store,{bridge:new FakeStudio()});let studio=new TeamStudio(database,gateway);
  t.after(()=>{database.close();store.close();rmSync(dir,{recursive:true,force:true});});await studio.select('studio-test',{testWrites:true});
  const credentials=database.addMember('Pessoa de teste'),member=database.authenticate(credentials.workerToken,'worker');database.hello(member,'boot');
  database.submit(member,{conversation:'private',text:'PRIVADO_FILA_CRIPTO',requestId:'main'});const task=database.claim(member,'boot');
  studio.work.request({member,boot:'boot',task},studio.share.id,'SISTEMA_CRIPTO',[{id:'module1',path:'ServerScriptService.module1'}],'reservation');
  database.memory.write({text:'DECISAO_CRIPTO'});database.close();
  assert.ok(!readFileSync(path+'.secure').includes(Buffer.from('DECISAO_CRIPTO')));assert.ok(!readFileSync(path+'.secure').includes(Buffer.from('SISTEMA_CRIPTO')));
  database=new TeamDatabase(path,{secureFiles:secure});studio=new TeamStudio(database,gateway);assert.equal(database.memory.list()[0].text,'DECISAO_CRIPTO');
  studio.work.reconcile();assert.equal(studio.work.state().length,0);assert.equal(database.db.prepare('SELECT status FROM tasks WHERE id=?').get(task.id).status,'interrupted');assert.equal(database.messages(member,'private')[0].correlation,'main');
});

for(const team of [false,true])test(`memória ${team?'compartilhada':'local'}: migração, revisão, idempotência e reinício`,t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-memory-'));let db=team?new TeamDatabase(join(dir,'db')):new Store(join(dir,'db'));if(!team)db.bootstrap();
  t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true});});
  if(team)db.db.prepare('INSERT INTO decisions VALUES (?,?,?)').run('legacy','Contrato antigo',1);
  else db.db.prepare('INSERT INTO decisions VALUES (?,?,?,?)').run('legacy','initial','Contrato antigo',1);
  const memory=db.memory,context={author:'Coordenadora da equipe',correlation:'task-1'};
  assert.equal(memory.list()[0].revision,1);
  const input={id:'legacy',text:'Contrato revisado',expectedRevision:'1',requestId:'revision'};
  const saved=memory.write(input,context);assert.equal(saved.revision,2);assert.deepEqual(memory.write(input,context),saved);
  assert.throws(()=>memory.write({...input,text:'Outro contrato'},context),/Identificador/);
  assert.throws(()=>memory.write({...input,requestId:'stale'},context),/atualizada/);
  assert.equal(memory.history('legacy').length,2);assert.equal(memory.history('legacy')[1].text,'Contrato antigo');
  assert.throws(()=>coordinatorMemory(memory,'memory_write',{id:'new',text:'Segredo privado',expectedRevision:'0',requestId:'private'},{shared:false}),/coletiva/);
  assert.throws(()=>memory.write({text:'Encerrada'},{assert(){throw new Error('Revogada');}}),/Revogada/);assert.equal(memory.list().length,1);
  db.close();db=team?new TeamDatabase(join(dir,'db')):new Store(join(dir,'db'));assert.equal(db.memory.history('legacy')[0].text,'Contrato revisado');assert.equal(db.memory.list()[0].author,'Coordenadora da equipe');
});

test('coordenadora única atualiza memória comum; privado e consulta revogada não publicam',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-central-memory-'));let stale;
  const coordinator={async reply({key,tools}){if(key.startsWith('private:')){assert.throws(()=>tools('memory_write',{id:'new',text:'SEGREDO',expectedRevision:'0',requestId:'private'}),/coletiva/);return 'Resposta privada';}stale=tools;tools('memory_write',{id:'new',text:'Validar itens no servidor',expectedRevision:'0',requestId:'common'});return 'Decisão registrada';},async close(){}};
  const hub=await startTeamHub({dataDir:dir,coordinator,pollMs:10});t.after(async()=>{await hub.close();rmSync(dir,{recursive:true,force:true});});
  const members=['Diego','Lia','Rafa'].map(name=>{const credentials=hub.database.addMember(name);return{credentials,client:new TeamClient({origin:hub.origin,...credentials})};});
  await members[0].client.chat('general','Revisar contrato','common-task');await until(async()=> (await members[0].client.state()).jobs[0]?.status==='completed');
  for(const member of members){assert.equal((await member.client.state()).decisions[0].text,'Validar itens no servidor');assert.equal((await member.client.state()).decisions[0].author,'Coordenadora da equipe');}
  assert.throws(()=>stale('memory_write',{id:'new',text:'Resposta tardia',expectedRevision:'0',requestId:'late'}),/encerrada/);
  await members[1].client.chat('coordinator-private','SEGREDO','private-task');await until(async()=> (await members[1].client.state()).jobs[0]?.status==='completed');
  assert.equal((await members[2].client.state()).decisions.length,1);assert.equal((await members[2].client.messages('coordinator-private')).length,0);
});

test('fila automática: três executores, consulta por etapa, releitura, correlação e nenhuma escrita por IA',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-workqueue-')),store=new Store(join(dir,'store'));store.bootstrap();const bridge=new FakeStudio(),gateway=new RobloxGateway(store,{bridge}),workers=[],finished=[];let turns=0;
  const coordinator={async reply({tools}){turns++;const catalog=await tools('studio_catalog',{});await tools('studio_read',{id:'module1',shareId:catalog.shareId});await tools('work_reserve',{shareId:catalog.shareId,ids:'module1',label:'Inventário',requestId:'stage-'+turns});return 'Preserve o código e respeite sua vez.';},async close(){}};
  const hub=await startTeamHub({dataDir:join(dir,'hub'),coordinator,studioGateway:gateway,pollMs:10,maintenanceMs:20});
  t.after(async()=>{await Promise.all(workers.map(w=>w.close()));await hub.close();store.close();rmSync(dir,{recursive:true,force:true});});await hub.studio.select('studio-test',{testWrites:true});
  const clients=[];
  for(const name of ['Diego','Lia','Rafa']){const credentials=hub.database.addMember(name),client=new TeamClient({origin:hub.origin,...credentials});clients.push(client);workers.push(await startTeamWorker({origin:hub.origin,credentials,name,dataDir:join(dir,name),runtimeFactory:({tools})=>({async question(task){return 'Plano técnico de '+task.root;},async finish(task){const catalog=await tools.studio('studio_catalog',{}),read=await tools.studio('studio_read',{shareId:catalog.shareId,id:'module1'});const op=await tools.studio('studio_propose',{id:'module1',shareId:read.shareId,expectedHash:read.hash,source:read.source+'-- '+name+'\n',task:'Revisão incremental',requestId:task.id});assert.ok(op.id);finished.push({task,op,name});return 'Proposta de '+name;},async close(){}})}));}
  for(let i=0;i<3;i++)await clients[i].chat('private','TAREFA PRIVADA '+i,'root-'+i);
  await until(()=>hub.studio.work.state().filter(r=>r.waiting).length===2&&finished.length===1);
  assert.equal(bridge.calls,0);assert.equal(turns,3);assert.equal(finished.length,1);
  const waiting=hub.database.db.prepare("SELECT * FROM tasks WHERE status='waiting-resource' ORDER BY created").all();assert.equal(waiting.length,2);
  const expectedOrder=hub.studio.work.rows().filter(r=>r.status==='waiting').map(r=>r.member);
  const oldTask=waiting[0],owner=hub.database.db.prepare('SELECT * FROM members WHERE id=?').get(oldTask.owner);
  for(let n=1;n<=3;n++){await until(()=>finished.length===n);await until(()=>hub.database.db.prepare('SELECT status FROM tasks WHERE id=?').get(finished[n-1].task.id).status==='completed');assert.equal(bridge.calls,n-1);await hub.studio.apply(finished[n-1].op.id);}
  await until(()=>!hub.studio.work.state().length);assert.equal(bridge.calls,3);assert.equal(turns,5);assert.deepEqual(finished.slice(1).map(f=>f.task.owner),expectedOrder);
  for(const name of ['Diego','Lia','Rafa'])assert.ok(bridge.sources.get('module1').includes('-- '+name));
  assert.throws(()=>hub.studio.coordinated(owner,owner.boot,oldTask.id),/inativa/);
  for(let i=0;i<3;i++){const messages=await clients[i].messages('private');assert.equal(messages.length,2);assert.equal(messages[1].correlation,'root-'+i);assert.equal((await clients[i].state()).jobs.length,1);for(let other=0;other<3;other++)if(other!==i)assert.ok(!(await clients[i].state()).jobs.some(j=>j.question==='TAREFA PRIVADA '+other));}
});
