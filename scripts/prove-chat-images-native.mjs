import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,copyFile,writeFile} from 'node:fs/promises';
import {randomBytes,randomUUID} from 'node:crypto';
import {startServer} from '../src/server.mjs';
import {SecureFiles} from '../src/security.mjs';
import {prepareAntigravity} from '../src/providers/antigravity.mjs';
import {chatImage} from '../test/fixtures/chat-image.mjs';
const root=resolve('.local','chat-images-native-'+Date.now());await mkdir(resolve(root,'ai-runtime/antigravity'),{recursive:true});await copyFile(await prepareAntigravity(resolve('.local/antigravity-runtime')),resolve(root,'ai-runtime/antigravity/agy.exe'));
const report={mode:'Modelos Codex e Gemini pelo Antigravity reais, hub e worker reais no mesmo PC. Sem Roblox, sem API Gemini por chave e sem colaboradores independentes.',checks:[],root};let service;
const check=(name,ok)=>{report.checks.push({name,ok:!!ok});assert.ok(ok,name);console.log(name);};
async function waitJob(id){const until=Date.now()+240000;let row;do{row=service.team.hub.database.db.prepare('SELECT status,error FROM tasks WHERE id=?').get(id);if(row&&!['queued','running'].includes(row.status))break;await new Promise(r=>setTimeout(r,200));}while(Date.now()<until);assert.equal(row?.status,'completed',row?.error??'Tarefa não terminou');}
try{
 service=await startServer({dataDir:root,secureFiles:new SecureFiles(root,randomBytes(32))});
 const codex=await service.modelPreferences.catalog({provider:'codex'}),google=await service.modelPreferences.catalog({provider:'antigravity'}),c=codex.find(m=>m.isDefault)??codex[0],g=google.find(m=>m.model==='gemini-4-hydrogen')??google.find(m=>m.isDefault)??google[0];
 for(const role of ['developer','coordinator'])await service.modelPreferences.save({role,provider:'codex',model:c.model,effort:c.efforts.includes('low')?'low':c.defaultEffort,revision:0});
 await service.team.host({name:'Prova de imagem',port:0});
 const id=randomUUID();await service.team.chat({conversation:'private',requestId:id,images:[chatImage({width:400,height:160})],text:'Teste visual sem Roblox. Identifique a cor da metade esquerda e a cor da metade direita da imagem. Após receber a orientação inicial, faça mais UMA consulta à coordenadora usando team_consult: pergunte se é adequado usar essa referência visual no jogo. Não use nenhuma ferramenta de Studio, repositório, arquivo ou terminal. Ao concluir, informe apenas as duas cores e se conseguiu fazer essa consulta adicional.'});await waitJob(id);
 const db=service.team.hub.database,messages=await service.team.messages('private'),answer=messages.at(-1).text;report.codexAnswer=answer;
 check('Codex identificou os pixels da imagem',/vermelh/i.test(answer)&&/azul/i.test(answer));check('consulta inicial e consulta adicional reais pelo host incluído',db.db.prepare("SELECT count(*) n FROM exchanges WHERE task=? AND status='completed'").get(id).n>=2);
 const shared=await service.team.messages('general');check('anexo particular não foi encaminhado ao coletivo',shared.every(m=>!m.images.length)&&!JSON.stringify(shared).includes(chatImage({width:400,height:160}).data));
 await service.modelPreferences.save({role:'developer',provider:'antigravity',model:g.model,effort:g.efforts.includes('low')?'low':g.defaultEffort,revision:1});
 const second=randomUUID();await service.team.chat({conversation:'private',requestId:second,text:'Ainda sobre a imagem anterior, sem novo anexo: qual era a cor de cada metade? Responda esquerda e direita. Não consulte o Studio nem outras fontes.',images:[]});await waitJob(second);report.geminiAnswer=(await service.team.messages('private')).at(-1).text;
 check('Gemini recebeu a referência visual ao trocar de provedor na mesma conversa',/vermelh/i.test(report.geminiAnswer)&&/azul/i.test(report.geminiAnswer));check('consulta obrigatória mantida após trocar de provedor',db.db.prepare("SELECT count(*) n FROM exchanges WHERE task=? AND status='completed'").get(second).n>=1);
 const third=randomUUID();await service.team.chat({conversation:'private',requestId:third,text:'Analise esta nova imagem anexada e informe as cores da metade esquerda e da metade direita, sem outras ferramentas ou fontes.',images:[chatImage({width:500,height:200})]});await waitJob(third);report.geminiNewImage=(await service.team.messages('private')).at(-1).text;check('Gemini analisou novo anexo pela interface nativa ACP',/vermelh/i.test(report.geminiNewImage)&&/azul/i.test(report.geminiNewImage));
 report.models={codex:c.model,gemini:g.model};
}catch(e){report.error=e.stack;process.exitCode=1;}finally{await service?.close();await writeFile('.local/018-chat-images-native.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
