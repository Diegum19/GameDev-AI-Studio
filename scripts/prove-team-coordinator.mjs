import {startTeamHub} from '../src/team/hub.mjs';
import {startTeamWorker} from '../src/team/worker.mjs';
import {TeamClient} from '../src/team/client.mjs';
import {Store} from '../src/store.mjs';
import {RobloxGateway} from '../src/roblox/gateway.mjs';
import {FakeStudio} from '../test/fixtures/studio.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const root=resolve('.local','team-coordinator-real-'+Date.now());await mkdir(root,{recursive:true});
const store=new Store(resolve(root,'studio.sqlite'));store.bootstrap();const bridge=new FakeStudio(),gateway=new RobloxGateway(store,{bridge});let hub,worker;
const report={mode:'Coordenadora Codex oficial real. Desenvolvedora e Studio simulados; HTTP local real. Sem escrita no jogo.',checks:[]},id=randomUUID();
try{
 hub=await startTeamHub({dataDir:resolve(root,'hub'),studioGateway:gateway,pollMs:50});await hub.studio.select('studio-test',{testWrites:false});
 const credentials=hub.database.addMember('Prova isolada'),client=new TeamClient({origin:hub.origin,...credentials});
 worker=await startTeamWorker({origin:hub.origin,credentials,name:'Prova isolada',dataDir:resolve(root,'worker'),runtimeFactory:()=>({async question(){return 'Prova isolada do guard: consulte studio_catalog e studio_read no módulo module1. Reserve esse módulo por work_reserve, label Inventário, shareId real e requestId único. Registre a decisão técnica "PROVA_COORDENADORA_CENTRAL: preservar contratos do inventário" usando memory_write com id=new e expectedRevision=0. Confirme por memory_read. Só metadados de teste: não aplique código nem altere arquivos.';},async finish(){return 'Consulta recebida no chat de origem.';},async close(){}})});
 await client.chat('private','Prova de memória e reserva pela coordenadora',id);
 for(let i=0;i<1200;i++){const task=hub.database.db.prepare('SELECT * FROM tasks WHERE id=?').get(id);if(['completed','failed'].includes(task.status))break;await new Promise(r=>setTimeout(r,200));}
 const task=hub.database.db.prepare('SELECT * FROM tasks WHERE id=?').get(id),work=hub.database.db.prepare('SELECT * FROM work_queue WHERE root=?').all(id);
 report.checks.push({name:'consulta automática nativa voltou ao chat privado',ok:task.status==='completed'&&(await client.messages('private')).at(-1)?.correlation===id});
 report.checks.push({name:'coordenadora nativa reservou recurso real do catálogo simulado',ok:work.length===1&&work[0].label==='Inventário'});
 report.checks.push({name:'coordenadora nativa manteve memória comum',ok:hub.database.memory.list().some(d=>d.text.includes('PROVA_COORDENADORA_CENTRAL'))});
 report.checks.push({name:'nenhuma escrita no Studio',ok:bridge.calls===0});report.tools=hub.coordinator.client.gateway.tools;report.error=task.error??null;
 if(report.checks.some(c=>!c.ok))throw new Error(report.error??'Prova da coordenadora de equipe não passou.');
}catch(e){report.error=e.message;process.exitCode=1;}
finally{await worker?.close();await hub?.close();store.close();await writeFile('.local/team-coordinator-real-proof-010.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
