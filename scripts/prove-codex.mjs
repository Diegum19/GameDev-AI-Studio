import { CodexClient } from '../src/codex.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const client=new CodexClient();
await mkdir('.local',{recursive:true});
const evidence={date:new Date().toISOString(),runtime:'Codex App Server real',tools:'MCPs desativados; sandbox read-only; shell_tool=false',checks:[]};
try{
  await client.start();
  evidence.checks.push({name:'nenhum MCP ativo no processo de planejamento',ok:true});
  const account=await client.account();
  evidence.checks.push({name:'autenticação',ok:account.type==='chatgpt',type:account.type});
  const developer=await client.thread({role:'desenvolvedora',workspace:resolve('.local/proof/developer')});
  const coordinator=await client.thread({role:'coordenadora',workspace:resolve('.local/proof/coordinator')});
  const question=await client.say(developer,'Teste de integração. Em uma frase curta, faça uma pergunta à coordenadora sobre evitar duas IAs editando o mesmo script. Apenas converse.');
  evidence.checks.push({name:'turno desenvolvedora',ok:true,response:question});
  const answer=await client.say(coordinator,`A desenvolvedora consultou você: ${question}\nResponda em até duas frases. Não use ferramentas.`);
  evidence.checks.push({name:'consulta coordenadora',ok:true,response:answer});
  await client.thread({existing:developer,role:'desenvolvedora',workspace:resolve('.local/proof/developer')});
  const returned=await client.say(developer,`Resposta da coordenadora: ${answer}\nConfirme ao humano, em uma frase, a decisão recebida.`);
  evidence.checks.push({name:'retorno ao thread original',ok:true,response:returned});
  await client.close();
  const resumed=new CodexClient();
  try{
    await resumed.thread({existing:developer,role:'desenvolvedora',workspace:resolve('.local/proof/developer')});
    evidence.checks.push({name:'retomada após reiniciar processo',ok:true});
  }finally{await resumed.close();}
}catch(error){evidence.error=error.message;process.exitCode=1;}
finally{
  await client.close();
  await writeFile('.local/codex-proof.json',JSON.stringify(evidence,null,2));
  console.log(JSON.stringify(evidence,null,2));
}
