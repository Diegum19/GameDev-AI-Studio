// Usa somente o helper oficial do Git. Nunca imprime ou grava a credencial.
import { spawnSync } from 'node:child_process';
const found = spawnSync('git',['credential','fill'],{input:'protocol=https\nhost=github.com\n\n',encoding:'utf8',env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'},timeout:15000,windowsHide:true});
if(found.status!==0){console.log('GitHub: conector conectado; Git local sem credencial disponível. Repositório remoto pendente.');process.exit(0);}
const fields=Object.fromEntries(found.stdout.trim().split('\n').map(l=>{const n=l.indexOf('=');return[l.slice(0,n),l.slice(n+1)];}));
if(!fields.password)throw new Error('Helper não retornou autenticação.');
const headers={Authorization:`Bearer ${fields.password}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'GameDevAIStudio-Setup'};
const user=await fetch('https://api.github.com/user',{headers});
if(!user.ok){console.log(`GitHub: autenticação Git não disponível (${user.status}).`);process.exit(0);}
const profile=await user.json();
if(profile.login!=='Diegum19')throw new Error('A conta do Git local difere da conta autorizada no conector.');
const url='https://api.github.com/repos/Diegum19/gamedev-ai-studio';
let response=await fetch(url,{headers});
if(response.status===404)response=await fetch('https://api.github.com/user/repos',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({name:'gamedev-ai-studio',private:true,description:'Desenvolvimento colaborativo de jogos com Codex, memória e controle de alterações.'})});
if(!response.ok){console.log(`GitHub: criação/verificação indisponível (${response.status}).`);process.exit(0);}
const repo=await response.json();
if(!repo.private)throw new Error('O repositório existente não é privado. Nenhum envio realizado.');
console.log(`Repositório privado verificado: ${repo.html_url}`);
const remote=spawnSync('git',['remote','get-url','origin'],{encoding:'utf8'});
if(remote.status!==0)spawnSync('git',['remote','add','origin',repo.clone_url],{stdio:'inherit',windowsHide:true});
