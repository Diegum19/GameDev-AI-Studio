import {startServer} from '../src/server.mjs';
import {SecureFiles} from '../src/security.mjs';
import {randomBytes,randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const dataDir=resolve('.local','coordinator-real-'+Date.now());await mkdir(dataDir,{recursive:true});
const app=await startServer({dataDir,secureFiles:new SecureFiles(dataDir,randomBytes(32))});
const marker='PROVA_MEMORIA_'+randomUUID(),id=randomUUID(),report={mode:'Codex oficial real e banco criptografado; chave volátil de teste. Sem Studio e sem rede entre PCs.',checks:[]};
const toolCalls=[];app.orchestrator.coordinator.on('notification',m=>{if(m.method==='item/completed'&&m.params.item?.type==='mcpToolCall')toolCalls.push(m.params.item);});
try{
 app.store.startJob(id,'general',`Prova isolada da coordenadora: registre uma decisão técnica na memória compartilhada usando memory_write. Texto exato: "${marker}: validar itens no servidor". Use id=new, expectedRevision=0 e requestId único. Depois confirme por memory_read. Não use Studio nem altere arquivos. Responda em uma frase.`);
 await app.orchestrator.run({conversation:'general',text:app.store.messages('general')[0].text,requestId:id});
 const job=app.store.db.prepare('SELECT * FROM jobs WHERE id=?').get(id),decision=app.store.memory.list().find(d=>d.text.includes(marker));
 report.checks.push({name:'turno real da coordenadora concluiu',ok:job.status==='completed'});
 report.checks.push({name:'memory_write real persistiu decisão com autoria e revisão',ok:decision?.author==='Coordenadora da equipe'&&decision.revision===1});
 report.checks.push({name:'coordenadora usa só catálogo, leitura e memória guardados',ok:app.orchestrator.coordinator.gateway.tools.length===5&&app.orchestrator.coordinator.gateway.tools.includes('memory_write')});
 report.answer=app.store.messages('general').at(-1)?.text;report.toolCalls=toolCalls;
 report.inventory=app.orchestrator.coordinator.client?.inventorySummary??app.orchestrator.coordinator.inventorySummary;
 if(report.checks.some(c=>!c.ok))throw new Error(job.error??'Prova real de memória não passou.');
}catch(e){report.error=e.message;process.exitCode=1;}
finally{await app.close();await writeFile('.local/coordinator-real-proof-010.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
