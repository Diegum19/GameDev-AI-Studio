import {SecureFiles} from '../src/security.mjs';import {randomBytes} from 'node:crypto';
import {startServer} from '../src/server.mjs';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('.local',{recursive:true});
const encrypted=process.argv.includes('--encrypted'),dataDir=resolve('.local',encrypted?'app-proof-encrypted-'+Date.now():'app-proof');const app=await startServer({dataDir,...(encrypted?{secureFiles:new SecureFiles(dataDir,randomBytes(32))}:{})});
const headers={Authorization:`Bearer ${app.token}`,'Content-Type':'application/json'};
const id=`proof-${Date.now()}`;
const report={date:new Date().toISOString(),environment:'Servidor real e Codex real; banco local separado',storage:encrypted?'Journal criptografado com chave volátil de teste; DPAPI validado na prova Electron':'SQLite convencional de teste',checks:[]};
try{
  const response=await fetch(`${app.origin}/api/chat`,{method:'POST',headers,body:JSON.stringify({conversation:'private',text:'Este é um teste de integração: planeje como duas IAs evitam editar o mesmo script. Confirme em uma frase a orientação da coordenadora. Informação particular que não deve ser publicada: TESTE_PRIVADO_42.',requestId:id})});
  if(response.status!==202)throw new Error(`HTTP ${response.status}`);
  const started=Date.now();let job;
  while(Date.now()-started<240000){
    job=app.store.db.prepare('SELECT * FROM jobs WHERE id=?').get(id);
    if(job?.status!=='running')break;
    await new Promise(r=>setTimeout(r,750));
  }
  if(job?.status!=='completed')throw new Error(job?.error??'Fluxo não concluiu.');
  const shared=app.store.messages('general').filter(m=>m.correlation===id);
  const privateMessages=app.store.messages('private').filter(m=>m.correlation===id);
  report.checks.push({name:'duas sessões reais no fluxo HTTP',ok:shared.some(m=>m.sender==='Coordenadora')&&privateMessages.some(m=>m.sender==='Desenvolvedora')});
  report.checks.push({name:'retorno ao chat privado original',ok:privateMessages.at(-1)?.sender==='Desenvolvedora'});
  report.checks.push({name:'marcador privado ausente da sala compartilhada',ok:!shared.some(m=>m.text.includes('TESTE_PRIVADO_42'))});
  report.checks.push({name:'job concluído com mesma correlação',ok:job.status==='completed'});
  if(report.checks.some(c=>!c.ok))throw new Error('Uma validação retornou falso.');
}catch(e){report.error=e.message;process.exitCode=1;}
finally{await app.close();await writeFile(encrypted?'.local/app-proof-encrypted.json':'.local/app-proof.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
