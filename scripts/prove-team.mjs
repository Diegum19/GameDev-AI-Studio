import {fork} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {startTeamHub} from '../src/team/hub.mjs';
import {TeamClient} from '../src/team/client.mjs';
import {fakeCoordinator} from '../test/fixtures/team-runtime.mjs';
const real=process.argv.includes('--real'),count=Number(process.argv.find(a=>a.startsWith('--workers='))?.slice(10)??3);if(![1,2,3].includes(count))throw new Error('--workers deve ser 1, 2 ou 3.');const root=resolve('.local',`team-proof-${real?'real':'sim'}-${Date.now()}`);await mkdir(root,{recursive:true});
const hub=await startTeamHub({dataDir:resolve(root,'central'),coordinator:real?undefined:fakeCoordinator,pollMs:1000});
const report={date:new Date().toISOString(),transport:`HTTP real por loopback; ${count} executor(es) em processos separados`,machines:'Um computador físico; contas/PCs dos amigos não validados',models:real?`Codex real: ${count} desenvolvedora(s) e uma coordenadora, usando somente o login local autorizado`:'Respostas de IA simuladas explicitamente; sem consumo de modelos',checks:[]};const workers=[];const members=[];
async function startWorker(member){
  const child=fork(new URL('./team-worker-process.mjs',import.meta.url),[],{stdio:['ignore','ignore','ignore','ipc'],windowsHide:true});workers.push(child);
  const ready=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('Executor não iniciou.')),20000);child.once('error',reject);child.on('message',m=>{if(m.type==='ready'){clearTimeout(timeout);resolve();}if(m.type==='failed'){clearTimeout(timeout);reject(new Error(m.error));}});});
  child.send({type:'start',real,options:{origin:hub.origin,credentials:member.credentials,name:member.name,dataDir:resolve(root,member.name.replaceAll(' ','_'))}});await ready;
}
try{
  for(const name of ['Diego','Amigo 1','Amigo 2']){const invite=hub.database.invite();const credentials=await new TeamClient({origin:hub.origin}).join(invite.invite,name);const member={name,credentials,client:new TeamClient({origin:hub.origin,...credentials})};members.push(member);if(members.length<=count)await startWorker(member);}
  report.checks.push({name:'quantidade solicitada de executores online; demais offline',ok:hub.database.roster().filter(m=>m.online).length===count&&new Set(workers.map(w=>w.pid)).size===count});
  const peers=count===3?`primeiro à integrante ${members[1].credentials.memberId}, depois à integrante ${members[2].credentials.memberId}`:'uma vez com memberId="auto"';
  const question=real?`Planeje em uma frase como coordenar o inventário sem sobrescrever scripts. Depois da consulta inicial obrigatória, peça ajuda usando team_ask_peer: ${peers}. Pergunte sobre validação de itens. Se available=false, continue com a coordenadora e explique que nenhuma colega estava disponível, sem inventar resposta. Integre o resultado em até duas frases. Não altere nenhum arquivo ou jogo.`:'PEER_HELP: plano de inventário. Informação privada que não deve ser compartilhada: SEGREDO_DIEGO_99.';
  await members[0].client.chat('private',question,'proof-main');
  const deadline=Date.now()+(real?600000:20000);let state;
  while(Date.now()<deadline){state=await members[0].client.state();if(['completed','failed','interrupted'].includes(state.jobs[0]?.status))break;await new Promise(r=>setTimeout(r,real?1500:50));}
  if(state?.jobs[0]?.status!=='completed')throw new Error(state?.jobs[0]?.error??'A tarefa não concluiu.');
  const shared=await members[1].client.messages('general');const own=await members[0].client.messages('private');
  report.checks.push({name:'consulta automática à coordenadora e retorno ao chat de origem',ok:hub.database.db.prepare("SELECT count(*) AS n FROM exchanges WHERE status='completed'").get().n>=(count===1?1:2)&&own.length===2});
  report.checks.push({name:count===1?'sem colegas, continua sem agendar outra IA':'ajuda entre desenvolvedoras devolvida automaticamente',ok:count===1?hub.database.db.prepare("SELECT count(*) AS n FROM tasks WHERE kind='help'").get().n===0&&hub.database.db.prepare('SELECT count(*) AS n FROM peer_results').get().n===1:hub.database.db.prepare("SELECT count(*) AS n FROM tasks WHERE kind='help' AND status='completed'").get().n>=(real&&count===3?2:1)});
  report.checks.push({name:'chat privado ausente do acesso das colegas',ok:(await members[1].client.messages('private')).length===0&&(await members[2].client.messages('private')).length===0});
  report.checks.push({name:'discussão técnica disponível na sala coletiva',ok:(count===1||shared.some(m=>m.sender.includes('→ IA de')))&&shared.some(m=>m.sender==='Coordenadora')});
  if(!real)report.checks.push({name:'marcador privado não repassado pelo runtime simulado',ok:!shared.some(m=>m.text.includes('SEGREDO_DIEGO_99'))});
  report.tasks=hub.database.db.prepare('SELECT kind,status,count(*) AS n FROM tasks GROUP BY kind,status').all();
  if(report.checks.some(c=>!c.ok))throw new Error('Uma verificação falhou.');
}catch(e){report.error=e.message;process.exitCode=1;}
finally{
  await Promise.all(workers.map(child=>new Promise(resolve=>{if(!child.connected){resolve();return;}const timer=setTimeout(()=>{child.kill();resolve();},10000);child.once('exit',()=>{clearTimeout(timer);resolve();});child.send({type:'stop'});})));await hub.close();await writeFile(resolve(root,'report.json'),JSON.stringify(report,null,2));await writeFile(resolve('.local',`team-${real?'real':'simulation'}-${count}-proof.json`),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}
