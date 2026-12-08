import {fork} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {Store} from '../src/store.mjs';
import {RobloxGateway} from '../src/roblox/gateway.mjs';
import {startTeamHub} from '../src/team/hub.mjs';
import {TeamClient} from '../src/team/client.mjs';
import {FakeStudio} from '../test/fixtures/studio.mjs';

const real=process.argv.includes('--real'),cloud=process.argv.includes('--readonly-cloud'),studioId=process.argv.find(a=>a.startsWith('--studio='))?.slice(9);
if(cloud&&!real)throw new Error('--readonly-cloud exige --real e o laboratório isolado.');
if(real&&!studioId)throw new Error('Informe --studio=ID do Studio de teste e prepare a fixture GameDevTeamGatewayTest.');
const root=resolve('.local','team-roblox-'+(real?'real-':'sim-')+Date.now());await mkdir(root,{recursive:true});
const store=new Store(resolve(root,'studio.sqlite'));store.bootstrap();const gateway=new RobloxGateway(store,real?{}:{bridge:new FakeStudio()});
const report={date:new Date().toISOString(),mode:real?'Codex e Studio reais; três PCs representados por processos no mesmo computador e login ChatGPT local':'IA e Studio simulados explicitamente; HTTP e três processos reais',humanReview:cloud?'Nenhuma escrita autorizada ou despachada; teste da recusa pelo gateway humano':'Aprovação representada pelo harness local de teste; agentes não possuem ferramenta de aplicar',...(cloud?{platformValidated:false,distributedWrites:false,teamCreate:'one-local-account-only'}:{}),checks:[]};
let hub,original,fixture,knownWritten;const workers=[],clients=[];let writes=0;const cas=gateway.bridge.compareAndSwap.bind(gateway.bridge);gateway.bridge.compareAndSwap=async(...args)=>{writes++;return cas(...args);};
const check=(name,ok)=>{report.checks.push({name,ok:!!ok});if(!ok)throw new Error(name);};
async function start(member){const child=fork(new URL('./team-worker-process.mjs',import.meta.url),[],{stdio:['ignore','ignore','ignore','ipc'],windowsHide:true});workers.push(child);await new Promise((ready,reject)=>{const timer=setTimeout(()=>reject(new Error('Executor não iniciou.')),20000);child.on('message',m=>{if(m.type==='ready'){clearTimeout(timer);ready();}if(m.type==='failed'){clearTimeout(timer);reject(new Error(m.error));}});child.once('error',reject);child.send({type:'start',real,studio:true,options:{origin:hub.origin,credentials:member.credentials,name:member.name,dataDir:resolve(root,member.name.replaceAll(' ','_'))}});});}
async function stop(){await Promise.all(workers.map(child=>new Promise(resolve=>{if(!child.connected)return resolve();const timer=setTimeout(()=>{child.kill();resolve();},10000);child.once('exit',()=>{clearTimeout(timer);resolve();});child.send({type:'stop'});})))}
try{
  const coordinator=real?undefined:{async reply(){const c=await hub.studio.call('studio_catalog',{});const r=await hub.studio.call('studio_read',{id:c.items[0].id,shareId:c.shareId});return 'Fonte conferida: '+r.hash+'. Preserve o comportamento do módulo.';},async close(){}};
  hub=await startTeamHub({dataDir:resolve(root,'central'),studioGateway:gateway,coordinator,pollMs:500});await hub.studio.select(studioId??'studio-test',{testWrites:!cloud});const catalog=await hub.studio.catalog();
  if(cloud&&!(catalog.placeId>0&&catalog.universeId>0))throw new Error('Modo cloud exige laboratório salvo na nuvem.');
  fixture=catalog.items.find(s=>cloud?s.name==='InventoryFixture'&&s.path==='ServerScriptService.GameDevTeamCreateLab.InventoryFixture':real?s.name==='GameDevTeamGatewayTest'&&s.path==='ServerScriptService.GameDevTeamGatewayTest':s.id==='module1');if(!fixture)throw new Error('Fixture isolada ausente.');original=(await gateway.read(fixture.id)).source;
  if(real&&!original.startsWith(cloud?'-- GameDev AI Studio: laboratorio descartavel Team Create\n':'-- GameDev AI Studio: fixture descartável de integração\n'))throw new Error('A fixture não tem o marcador de teste esperado.');
  for(const name of ['Diego','Amigo 1','Amigo 2']){const credentials=hub.database.addMember(name),client=new TeamClient({origin:hub.origin,...credentials});const member={name,credentials,client};clients.push(member);await start(member);}
  check('três executores em processos separados',new Set(workers.map(w=>w.pid)).size===3);
  for(const [i,m] of clients.entries()){
    const text=real?`Prova isolada no ModuleScript ${cloud?'ServerScriptService.GameDevTeamCreateLab.InventoryFixture':'GameDevTeamGatewayTest'}. Na consulta inicial peça à coordenadora para conferir a fonte real por studio_catalog e studio_read antes de orientar. Depois você também deve listar o catálogo e ler a fonte usando shareId atual. ${i===0?`Antes de propor, peça ajuda técnica às duas colegas por team_ask_peer, nas identidades ${clients[1].credentials.memberId} e ${clients[2].credentials.memberId}; peça a ambas que confiram o módulo pelo gateway.`:''} Registre UMA proposta com studio_propose, preservando toda a fonte e acrescentando somente o comentário -- proposta isolada ${i+1} em uma linha final nova. Use o hash lido e requestId único. Não aplique, execute nem edite arquivos. ${cloud?'Este laboratório cloud permanece somente leitura; nenhuma proposta será aplicada.':''} Responda em uma frase, dizendo que aguarda revisão.`:`${i===0?'PEER_HELP ':''}STUDIO_PROPOSE ${i+1}`;
    await m.client.chat('private',text,'proof-'+i);
  }
  const deadline=Date.now()+(real?600000:25000);let states;
  while(Date.now()<deadline){states=await Promise.all(clients.map(m=>m.client.state()));const prepared=hub.studio.state().operations.filter(o=>o.status==='prepared');for(const op of prepared){const task=hub.database.db.prepare('SELECT status FROM tasks WHERE id=?').get(op.taskId);if(task?.status!=='completed')continue;if(!writes)check('nenhuma escrita antes da revisão representada pelo teste',writes===0);if(cloud)hub.studio.dismiss(op.id);else{await hub.studio.apply(op.id);knownWritten=hub.studio.detail(op.id).after_source;}}if(states.every(s=>['completed','failed','interrupted'].includes(s.jobs[0]?.status))&&hub.studio.state().operations.length===3)break;await new Promise(r=>setTimeout(r,real?1000:50));}
  if(states.some(s=>s.jobs[0]?.status!=='completed'))throw new Error(states.find(s=>s.jobs[0]?.status!=='completed')?.jobs[0]?.error??'Tarefas não concluíram no prazo.');
  const operations=hub.studio.state().operations;check('três desenvolvedoras propuseram em etapas exclusivas',operations.length===3&&new Set(operations.map(o=>o.owner)).size===3);
  check('as novas etapas releram a fonte após a liberação',cloud||new Set(operations.map(o=>hub.studio.detail(o.id).before_hash)).size===3);
  check('somente o harness humano aplicou propostas',cloud?writes===0:writes===3);
  const reads=hub.database.db.prepare("SELECT actor,count(*) AS n FROM studio_events WHERE tool='studio_read' GROUP BY actor").all();check('coordenadora e três desenvolvedoras leram o Studio pelo gateway',reads.some(r=>r.actor==='coordinator')&&clients.every(m=>reads.some(r=>r.actor===m.credentials.memberId)));
  check('ajuda automática retornou às desenvolvedoras',hub.database.db.prepare("SELECT count(*) AS n FROM tasks WHERE kind='help' AND status='completed'").get().n>=2);
  check('conclusões voltaram aos chats privados de origem',(await Promise.all(clients.map(m=>m.client.messages('private')))).every(msgs=>msgs.length===2));
  if(real){const inventories=[];for(const child of workers){inventories.push(await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Inventário não retornou.')),5000);const handler=m=>{if(m.type==='inspection'){clearTimeout(timer);child.off('message',handler);resolve(m);}};child.on('message',handler);child.send({type:'inspect'});}));}
    const exposed=items=>(items??[]).filter(i=>i.toolCount>0);check('inventários reais: desenvolvedora 8, coordenadora 6 e apoio 3; nenhuma IA aplica',inventories.every(i=>exposed(i.main).length===1&&exposed(i.main)[0].toolCount===8)&&exposed(hub.coordinator.client.inventorySummary)[0]?.toolCount===6&&inventories.filter(i=>i.helper).every(i=>exposed(i.helper)[0]?.toolCount===3));}
  if(cloud){report.cloudRefusals=[];for(const [operation,run] of [['team-apply',()=>hub.studio.apply(operations[0].id)],['gateway-apply',()=>gateway.apply(operations[0].id)],['enable-cloud-write',()=>hub.studio.select(studioId,{testWrites:true})]]){try{await run();}catch(e){report.cloudRefusals.push({operation,status:e.status,reason:e.message});}}const enable=report.cloudRefusals.find(r=>r.operation==='enable-cloud-write');report.cloudSelectionPolicyObserved=enable?.status===403;check('aplicação recusada; pedido de habilitar cloud não libera escrita, inclusive seleção indisponível',report.cloudRefusals.filter(r=>r.operation==='gateway-apply'&&r.status===403||r.operation==='team-apply'&&[403,409].includes(r.status)).length===2&&[403,409].includes(enable?.status)&&!gateway.selection?.testWrites&&writes===0&&(await gateway.read(fixture.id)).source===original);}
  else{check('três alterações incrementais revisadas preservaram a fonte',writes===3&&(await gateway.read(fixture.id)).source===knownWritten);for(const op of operations)await hub.studio.apply(op.id);check('repetição das aprovações não executa novas escritas',writes===3);}

}catch(e){report.error=e.message;process.exitCode=1;}
finally{
  try{if(knownWritten){const current=await gateway.read(fixture.id);if(current.source!==knownWritten)throw new Error('Fonte externa encontrada; restauração automática recusada.');const op=await gateway.propose({id:fixture.id,expectedHash:current.hash,source:original,task:'Restaurar somente a fixture descartável após a prova',requestId:randomUUID()});await gateway.apply(op.id);check('fixture restaurada por nova operação auditada',(await gateway.read(fixture.id)).source===original);}}
  catch(e){report.cleanupError=e.message;process.exitCode=1;}
  await stop();await hub?.close();gateway.close();store.close();await writeFile(resolve(root,'report.json'),JSON.stringify(report,null,2));await writeFile(resolve('.local',cloud?'teamcreate-four-ai-proof.json':real?'team-roblox-real-proof-010.json':'team-roblox-simulation-proof-010.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}
