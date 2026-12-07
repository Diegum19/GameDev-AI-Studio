import {startServer} from '../src/server.mjs';
import {resolve} from 'node:path';
import {writeFile} from 'node:fs/promises';
const studio=process.argv[2];if(!studio)throw new Error('Informe o Studio de teste confirmado.');
const app=await startServer({dataDir:resolve('.local',`roblox-agent-${Date.now()}`)});
const report={date:new Date().toISOString(),checks:[]};
try{
  await app.roblox.select(studio,{testWrites:false});
  const fixture=(await app.roblox.catalog()).items.find(s=>s.name==='GameDevGatewayTest');if(!fixture)throw new Error('Fixture não encontrada.');
  const before=await app.roblox.read(fixture.id);
  const requestId=crypto.randomUUID();
  app.store.startJob(requestId,'private','Prova de proposta pelo gateway.');
  await app.orchestrator.run({conversation:'private',requestId,text:'Depois da consulta inicial automática, use team_consult para pedir um contraponto à coordenadora sobre como manter esta mudança mínima. Depois use o gateway para listar o catálogo, ler GameDevGatewayTest e propor acrescentar somente a linha de comentário -- proposta da IA pelo gateway ao final. Use studio_propose com hash real e requestId único. Não tente aplicar nem executar código. Responda em uma frase.'});
  const job=app.store.db.prepare('SELECT * FROM jobs WHERE id=?').get(requestId);if(job.status!=='completed')throw new Error(job.error);
  const operations=app.roblox.operations();
  report.checks.push({name:'IA real criou proposta pelo MCP restrito',ok:operations.some(o=>o.status==='prepared')});
  report.checks.push({name:'nenhuma alteração antes da revisão humana',ok:(await app.roblox.read(fixture.id)).source===before.source});
  const exposed=app.orchestrator.client.inventorySummary.filter(s=>s.toolCount>0);
  report.checks.push({name:'somente gateway exposto ao runtime',ok:exposed.length===1&&exposed[0].name==='gamedev_guard'&&exposed[0].toolCount===4});
  report.checks.push({name:'consulta automática registrada antes da proposta',ok:app.store.db.prepare('SELECT COUNT(*) AS n FROM consultations WHERE job=?').get(requestId).n>=1});
  report.checks.push({name:'discussão adicional pelo team_consult real',ok:app.store.db.prepare('SELECT COUNT(*) AS n FROM consultations WHERE job=?').get(requestId).n>=2});
  if(report.checks.some(c=>!c.ok))throw new Error('Validação incompleta.');
}catch(e){report.error=e.message;process.exitCode=1;}
finally{await app.close();await writeFile('.local/roblox-agent-proof.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
