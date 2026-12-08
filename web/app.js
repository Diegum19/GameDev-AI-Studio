import {createModelsUI} from './models.js';
import {createWorkspaceUI,describeObjectOperation} from './workspace.js';
import {createAttachmentsUI} from './attachments.js';
import {createSetupUI} from './setup.js';
import {createEditorUI} from './editor.js';
import {createTeamUI} from './team.js';
import {createCollaborationUI} from './collaboration.js';
import {createDashboard} from './dashboard.js';
import {createRecoveryUI} from './recovery.js';
const $=selector=>document.querySelector(selector);
let token=location.hash.slice(1)||sessionStorage.getItem('gamedev-session');
if(token)sessionStorage.setItem('gamedev-session',token);
history.replaceState(null,'',location.pathname);
let state,conversation='private',view='overview',noticeTimer,refreshVersion=0;
let selectedScript=null,reviewedOperation=null,memoryEditing=null,catalogLoading=false;
function resetMemoryEditor(){memoryEditing=null;$('#decision').value='';$('#decision-form label').textContent='Nova decisão da equipe';$('#decision-form button').textContent='Registrar decisão';$('#cancel-memory-edit').hidden=true;}
const cancelMemory=element('button','button subtle','Cancelar edição');cancelMemory.id='cancel-memory-edit';cancelMemory.type='button';cancelMemory.hidden=true;cancelMemory.onclick=resetMemoryEditor;$('#decision-form').append(cancelMemory);$('#close-memory-history').onclick=()=>$('#memory-dialog').close();
if(localStorage.getItem('gamedev-theme')==='light')document.body.classList.add('light');
function notice(text){$('#notice').textContent=text;$('#notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').hidden=true,7000);}
async function api(path,body){const response=await fetch(`/api/${path}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});const value=await response.json();if(!response.ok)throw new Error(value.error);return value;}
function showView(name){window.scrollTo(0,0);view=name;document.querySelectorAll('.view').forEach(el=>el.classList.toggle('active-view',el.id===`${name}-view`));document.querySelectorAll('[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===name));$('#breadcrumb').textContent={overview:'Painel do projeto',chat:'Conversas',memory:'Memória do projeto',resources:'Roblox e alterações',team:'Equipe e conexão',recovery:'Backups e versões',setup:'Começar e conectar',projects:'Seus jogos'}[name];if(name==='resources'){if(state?.roblox?.selection)loadCatalog().catch(e=>notice(e.message));if(['local','host'].includes(state?.team?.mode??'local'))collaborationUI.load();}if(name==='recovery'){recoveryUI.load();attachmentsUI.load();}if(name==='setup'){setupUI.load();modelsUI.load();}if(name==='projects')setupUI.projects().catch(e=>notice(e.message));}
document.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>showView(button.dataset.view));
document.querySelectorAll('[data-conversation]').forEach(button=>button.onclick=()=>{conversation=button.dataset.conversation;showView('chat');renderConversation().catch(e=>notice(e.message));});
$('#open-memory').onclick=()=>showView('memory');
$('#theme').onclick=()=>{document.body.classList.toggle('light');localStorage.setItem('gamedev-theme',document.body.classList.contains('light')?'light':'dark');};
$('#connect').onclick=async()=>{$('#connect').disabled=true;try{const r=await api('connect',{});await refresh();notice(r.status==='connected'?'Codex conectado. Você já pode conversar.':'Entre no Codex com sua conta ChatGPT neste computador.');}catch(e){notice(e.message);}finally{$('#connect').disabled=false;}};
function element(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;}
async function renderConversation(){
  const selected=conversation;const messages=await api(`messages?conversation=${selected}`);if(selected!==conversation)return;
  const general=conversation==='general';
  const coordinatorPrivate=conversation==='coordinator-private';
  $('#chat-title').textContent=general?'Sala da equipe':coordinatorPrivate?'Coordenadora da equipe':'Minha desenvolvedora';$('#agent-title').textContent=general||coordinatorPrivate?'Coordenadora':'Desenvolvedora';
  $('#chat-subtitle').textContent=general?'Um lugar para discutir caminhos e decidir juntos.':coordinatorPrivate?'Chat privado com a mesma coordenadora que atende toda a equipe.':'Sua desenvolvedora consulta a coordenadora e continua a tarefa com você.';
  $('#privacy').textContent=general?'✳ Compartilhada':'♧ Particular';
  document.querySelectorAll('[data-conversation]').forEach(el=>el.classList.toggle('selected',el.dataset.conversation===conversation));
  $('.composer-options').hidden=general||coordinatorPrivate;
  const container=$('#messages');const nearBottom=container.scrollHeight-container.scrollTop-container.clientHeight<100;container.replaceChildren();
  if(!messages.length){
    const welcome=element('div','welcome');welcome.append(element('div','welcome-symbol','✳'),element('h2','',general?'Boas ideias crescem em equipe.':coordinatorPrivate?'Converse com a coordenadora da equipe.':'Seu próximo jogo começa aqui.'),element('p','',general?'Acompanhe a conversa entre as IAs, participe e discuta os próximos passos.':coordinatorPrivate?'Você conversa em particular com a coordenadora central. O conteúdo daqui não é publicado na memória ou na sala da equipe.':'Conte sua ideia. A própria desenvolvedora consulta a coordenadora, discute a solução e retorna aqui para continuar com você.'));
    const button=element('button','suggestion',general?'Como organizar o trabalho no mesmo sistema? ↗':'Vamos planejar a primeira mecânica do jogo ↗');button.type='button';button.onclick=()=>{$('#prompt').value=button.textContent.replace(' ↗','');$('#prompt').focus();};welcome.append(button);container.append(welcome);
  }
  for(const message of messages){const item=element('article','message');const head=element('div','message-head');head.append(element('span',`mini-avatar ${message.sender==='Você'?'human':message.sender==='Coordenadora'?'coordinator':'developer'}`,message.sender[0]),element('span','',message.sender),element('time','',new Date(message.created).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})));item.append(head,element('div','message-text',message.text));container.append(item);}
  if(nearBottom||messages.length<3)container.scrollTop=container.scrollHeight;
  const running=state?.jobs.some(j=>j.conversation===conversation && ['queued','running'].includes(j.status));$('#busy').hidden=!running;$('#send').disabled=!!running;
  $('#busy').textContent=state?.runtime.phase??'A equipe está preparando a resposta…';
  const latest=state?.jobs.find(j=>j.conversation===conversation);
  if(latest&&['failed','interrupted'].includes(latest.status)){const warning=element('p','message-text',latest.error);container.append(warning);}
}
async function refresh(){
  const version=++refreshVersion,next=await api('state');if(version!==refreshVersion)return;state=next;
  const connected=state.runtime.status==='connected';$('#connection').textContent=connected?'Codex conectado':state.runtime.status==='connecting'?'Conectando…':'Codex desconectado';$('#connect').textContent=connected?'Verificar conexão':'Conectar Codex';$('#agent-status').textContent=state.runtime.active?'Trabalhando na conversa':connected?'Sessão disponível':'Pronta para conectar';
  teamUI.render(state);
  collaborationUI.render(state);
  dashboard.render(state);
  recoveryUI.render(state);attachmentsUI.render(state);
  $('#memory-preview').textContent=state.decisions[0]?.text??'A coordenadora e a equipe podem registrar decisões compartilhadas.';
  const decisions=$('#decisions');decisions.replaceChildren();for(const decision of state.decisions){const item=element('article','decision');item.append(element('p','',decision.text),element('small','',`${decision.author??'Humano'} · revisão ${decision.revision??1} · ${new Date(decision.updated??decision.created).toLocaleString('pt-BR')}`));const actions=element('div','setup-actions');const edit=element('button','button subtle','Editar decisão'),history=element('button','button subtle','Histórico');edit.type=history.type='button';edit.onclick=()=>{memoryEditing=decision;$('#decision').value=decision.text;$('#decision-form label').textContent='Editar decisão · revisão '+(decision.revision??1);$('#decision-form button').textContent='Salvar nova revisão';$('#cancel-memory-edit').hidden=false;$('#decision').focus();};history.onclick=async()=>{try{const rows=await api('memory/history?id='+encodeURIComponent(decision.id)),target=$('#memory-history');target.replaceChildren();for(const row of rows){const article=element('article','decision');article.append(element('small','',`Revisão ${row.revision} · ${row.author} · ${new Date(row.updated).toLocaleString('pt-BR')}`),element('p','',row.text));target.append(article);}$('#memory-dialog').showModal();}catch(e){notice(e.message);}};actions.append(edit,history);item.append(actions);decisions.append(item);}if(!state.decisions.length)decisions.append(element('p','description','Nenhuma decisão registrada. As novas decisões da coordenadora aparecem aqui para todos os integrantes.'));
  renderRobloxState();
  await renderConversation();
}
$('#composer').onsubmit=async event=>{event.preventDefault();const text=$('#prompt').value.trim();if(!text)return;$('#send').disabled=true;try{await api('chat',{conversation,text,requestId:crypto.randomUUID()});$('#prompt').value='';await refresh();}catch(e){notice(e.message);$('#send').disabled=false;}};
$('#prompt').onkeydown=event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();if(!$('#send').disabled)$('#composer').requestSubmit();}};
$('#decision-form').onsubmit=async event=>{event.preventDefault();try{await api('decisions',{id:memoryEditing?.id??'new',expectedRevision:String(memoryEditing?.revision??0),requestId:crypto.randomUUID(),text:$('#decision').value});resetMemoryEditor();await refresh();notice('Decisão registrada na memória.');}catch(e){notice(e.message);}};
async function events(){
  try{
    const response=await fetch('/api/events',{headers:{Authorization:`Bearer ${token}`}});if(!response.ok)throw new Error('Conexão de eventos indisponível.');
    const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();let pending='';
    while(true){const {done,value}=await reader.read();if(done)break;pending+=value;const frames=pending.split('\n\n');pending=frames.pop();for(const frame of frames){if(frame.startsWith('event: state'))await refresh();}}
  }catch(e){notice('Conexão local interrompida. Tentando reconectar…');}
  setTimeout(events,4000);
}
const workspaceUI=createWorkspaceUI();
const teamUI=createTeamUI({api,refresh,notice,element});
const collaborationUI=createCollaborationUI({api,element,notice,scriptId:()=>selectedScript?.id});
const dashboard=createDashboard({element,go:(action,id)=>{if(action==='conversation'){conversation=id;showView('chat');renderConversation().catch(e=>notice(e.message));}else if(action==='operation'){showView('resources');openOperation(id).catch(e=>notice(e.message));}}});
const setupUI=createSetupUI({element,notice,showView});
const modelsUI=createModelsUI({api,element,notice,showView});
const editorUI=createEditorUI({api,element,notice,selectedScript:()=>selectedScript});
const attachmentsUI=createAttachmentsUI({api,element,notice,token});
const recoveryUI=createRecoveryUI({api,element,notice,openOperation,selectedScript:()=>selectedScript,upload:async(file,id)=>{const response=await fetch('/api/backups/import?'+new URLSearchParams({id,name:file.name}),{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/octet-stream'},body:file});const data=await response.json();if(!response.ok)throw new Error(data.error);return data;},download:async(id,format)=>{const response=await fetch('/api/backups/download?id='+encodeURIComponent(id),{headers:{Authorization:`Bearer ${token}`}});if(!response.ok)throw new Error((await response.json()).error);const url=URL.createObjectURL(await response.blob()),link=document.createElement('a');link.href=url;link.download=`GameDev-restored-${id}-${Date.now()}.${format}`;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}});
refresh().then(events).catch(e=>notice(e.message));

const operationStatus={resolved:'Pendência encerrada após revisão do estado',prepared:'Aguardando revisão',applying:'Aplicando e verificando',committed:'Aplicada e verificada',rejected:'Recusada pelo Studio',uncertain:'Resultado incerto · recurso bloqueado'};
function renderRobloxState(){
  const selection=state.roblox?.selection;
  const team=state.team?.mode!=='local',host=state.team?.mode==='host';
  $('#studio-status').textContent=selection?`${selection.name} · ${team?'Referência da equipe · ':''}${selection.testWrites?'Revisão de teste na central':'Somente leitura'}`:'Nenhum Studio selecionado';
  $('#list-studios').hidden=team&&!host;$('#test-writes').disabled=team&&!host;$('#test-writes').checked=!!selection?.testWrites;$('#test-writes').closest('label').hidden=team&&!host;
  $('#team-studio-info').hidden=!team;$('#team-studio-info').textContent=host?'Ao selecionar, você compartilha os scripts deste Studio com a equipe. As IAs só leem e propõem; você revisa e aplica neste computador. Escrita permitida apenas em lugar local de teste.':'Você acompanha o Studio de referência compartilhado pela central. A seleção e a aplicação são feitas pelo humano naquele computador.';
  if(reviewedOperation){const latest=state.roblox?.operations?.find(o=>o.id===reviewedOperation.id);if(latest)reviewedOperation.status=latest.status;const valid=!team||(reviewedOperation.metadata.team?.shareId??reviewedOperation.metadata.restore?.shareId)===selection?.shareId;$('#approve-review').disabled=!valid||reviewedOperation.status!=='prepared'||!state.capabilities.studioWrite;updateApplyEligibility();}
  $('#studio-workspace').hidden=!selection;
  const reservations=$('#work-reservations');reservations.replaceChildren();for(const r of state.roblox?.reservations??[]){const row=element('article','reservation-row');row.dataset.status=r.status;row.append(element('span','avatar developer','D'),element('strong','',r.label),element('span','',`IA de ${r.author}`),element('span','reservation-status',r.waiting?'Aguardando · posição '+r.position:r.status==='review'?'Aguardando revisão humana':r.status==='blocked'?'Resultado incerto · bloqueado':'Em uso'));reservations.append(row);}if(!reservations.children.length)reservations.append(element('p','description','Nenhum recurso reservado agora. Ao iniciar uma etapa, a coordenadora organiza a vez de cada desenvolvedora.'));
  const leases=$('#studio-leases');leases.replaceChildren();for(const lease of state.roblox?.leases??[]){const op=state.roblox.operations.find(o=>o.resource===lease.resource),row=element('p','description',`${op?.author??'Equipe'} · reserva temporária de ${op?.path??lease.resource} até ${new Date(lease.expires).toLocaleTimeString('pt-BR')}`);leases.append(row);}
  const container=$('#operations');container.replaceChildren();
  if(!state.roblox?.operations.length)container.append(element('p','description','Nenhuma proposta registrada. Leia um script ou peça uma proposta à sua desenvolvedora.'));
  for(const op of state.roblox?.operations??[]){const button=element('button','operation-row');button.type='button';button.append(element('strong','',operationStatus[op.status]??op.status),element('small','',`${op.human?'Humano da central · ':op.author?'IA de '+op.author+' · ':''}${op.path??''} · ${new Date(op.created).toLocaleString('pt-BR')}`));button.onclick=()=>openOperation(op.id).catch(e=>notice(e.message));container.append(button);}
}
async function loadCatalog(){
  if(catalogLoading)return;const selection=state.roblox?.selection;catalogLoading=true;let result;try{result=await api('roblox/catalog');}finally{catalogLoading=false;}if(selection!==state.roblox?.selection&&JSON.stringify(selection)!==JSON.stringify(state.roblox?.selection)){if(view==='resources'&&state.roblox?.selection)queueMicrotask(()=>loadCatalog().catch(e=>notice(e.message)));return;}$('#catalog-updated').textContent='Atualizado '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});const target=$('#catalog');target.replaceChildren();
  if(!result.items.length)target.append(element('p','description','Este lugar ainda não contém scripts. Na aba Objetos você pode preparar um script novo.'));
  for(const item of result.items){const button=element('button','script-row');button.type='button';button.append(element('strong','',item.name),element('small','',`${item.className} · ${item.path}`));button.onclick=async()=>{try{selectedScript=await api(`roblox/read?id=${encodeURIComponent(item.id)}&shareId=${encodeURIComponent(result.shareId??'')}`);$('#script-form').hidden=false;$('#script-name').textContent=selectedScript.path;$('#script-hash').textContent=`Versão lida: ${selectedScript.hash}`;$('#script-source').value=selectedScript.source;$('#script-reason').value='';await recoveryUI.history(selectedScript);if(state.team?.mode!=='developer')await editorUI.load();const teamMode=state.team?.mode!=='local';$('#script-source').readOnly=teamMode;$('#script-reason').disabled=teamMode;$('#script-form button[type=submit]').hidden=teamMode;$('#save-draft').disabled=teamMode;$('#reset-source').disabled=teamMode;$('#script-form button[type=submit]').disabled=teamMode||!['ModuleScript','Script','LocalScript'].includes(selectedScript.className);}catch(e){notice(e.message);}};target.append(button);}
  if(result.truncated)target.append(element('p','description','Catálogo limitado a 200 scripts nesta prévia.'));
}
$('#list-studios').onclick=async()=>{
  const button=$('#list-studios');button.disabled=true;
  try{const studios=await api('roblox/studios');const target=$('#studios');target.replaceChildren();if(!studios.length)target.append(element('p','description','Abra um lugar no Studio e habilite o MCP oficial.'));
    for(const studio of studios){const row=element('button','script-row');row.type='button';row.append(element('strong','',studio.name),element('small','',`${studio.mode} · ${studio.persistedToCloud?'Publicado':'Local'} · selecionar`));row.onclick=async()=>{try{await api('roblox/select',{studio:studio.id,testWrites:$('#test-writes').checked});selectedScript=null;$('#script-form').hidden=true;$('#script-history').hidden=true;await refresh();await loadCatalog();}catch(e){notice(e.message);}};target.append(row);}
  }catch(e){notice(e.message);}finally{button.disabled=false;}
};
$('#test-writes').onchange=async()=>{if(!state.roblox?.selection)return;try{await api('roblox/select',{studio:state.roblox.selection.studio,testWrites:$('#test-writes').checked});await refresh();}catch(e){$('#test-writes').checked=false;notice(e.message);}};
$('#refresh-catalog').onclick=()=>loadCatalog().catch(e=>notice(e.message));
$('#script-form').onsubmit=async event=>{event.preventDefault();if(!selectedScript)return;const button=$('#script-form button[type=submit]');button.disabled=true;try{const op=await api('roblox/propose',{id:selectedScript.id,expectedHash:selectedScript.hash,source:$('#script-source').value,task:$('#script-reason').value,requestId:crypto.randomUUID()});await refresh();await openOperation(op.id);}catch(e){notice(e.message);}finally{button.disabled=false;}};
async function openOperation(id){
  const op=await api(`roblox/operation?id=${encodeURIComponent(id)}`);workspaceUI.show(op.metadata.kind==='object'?'objects':'reviews');if(op.metadata.kind==='object'){reviewedOperation=null;$('#operation-review').hidden=true;objectOperation=op;$('#object-review').hidden=false;renderObjectReview(op);$('#approve-object').checked=false;$('#apply-object').disabled=true;$('#object-review').scrollIntoView({block:'nearest'});return;}reviewedOperation=op;$('#operation-review').hidden=false;
  $('#review-name').textContent=op.metadata.path;$('#review-reason').textContent=op.metadata.task;
  $('#review-status').textContent=`${operationStatus[op.status]??op.status}${op.error?' · '+op.error:''}`;
  $('#review-author').textContent=op.metadata.restore?`Restauração solicitada pelo humano · versão ${op.metadata.restore.versionId}. Uma nova alteração auditada será criada.`:op.metadata.team?`Proposta da IA de ${op.metadata.team.name}. Aplicação somente pelo humano da central.`:'Proposta local para revisão humana.';
  $('#review-counts').textContent=op.diff.available?`+${op.diff.added}  −${op.diff.removed}`:'Comparação completa abaixo';
  $('#review-before').textContent=op.before_source;$('#review-after').textContent=op.after_source;
  const diff=$('#review-diff');diff.replaceChildren();
  if(!op.diff.available)diff.append(element('p','description',op.diff.reason));
  let shown=0;for(const part of op.diff.parts){for(const line of part.text.match(/[^\n]*\n|[^\n]+$/g)??[]){if(++shown>1500)break;diff.append(element('div',`diff-line ${part.type}`,`${part.type==='added'?'+':part.type==='removed'?'−':' '} ${line.replace(/\n$/,'')}`));}}
  if(shown>1500)diff.append(element('p','description','Prévia limitada a 1500 linhas. As versões completas estão abaixo.'));
  $('#protection-review').hidden=!op.protection?.protected;$('#approve-protection').checked=false;$('#protection-review-text').textContent=op.protection?.protected?`Recurso protegido. ${op.protection.rules.map(r=>r.reason).join(' · ')}${op.protection.missing.length?' · Símbolos ausentes na proposta: '+op.protection.missing.join(', '):''}. ${op.protection.note}`:'';
  $('#dismiss-operation').hidden=state.team?.mode!=='host'||op.status!=='prepared'||!op.metadata.team;
  $('#approve-review').checked=false;$('#apply-operation').disabled=true;
  $('#approve-review').disabled=op.status!=='prepared'||!state.capabilities.studioWrite||(state.team?.mode!=='local'&&(op.metadata.team?.shareId??op.metadata.restore?.shareId)!==state.roblox?.selection?.shareId);
  $('#settle-operation').hidden=!['applying','uncertain'].includes(op.status)||!op.metadata.epoch||!['local','host'].includes(state.team?.mode);
  $('#reconcile-operation').hidden=!['applying','uncertain'].includes(op.status)||(state.team?.mode!=='local'&&state.team.mode!=='host');
  $('#inspect-operation').hidden=!['applying','uncertain'].includes(op.status)||(state.team?.mode!=='local'&&state.team.mode!=='host');$('#operation-review').scrollIntoView({block:'start'});
}
function updateApplyEligibility(){$('#apply-operation').disabled=$('#approve-review').disabled||!$('#approve-review').checked||!!reviewedOperation?.protection?.protected&&!$('#approve-protection').checked;}
$('#approve-review').onchange=updateApplyEligibility;
$('#approve-protection').onchange=()=>$('#approve-review').onchange();
$('#apply-operation').onclick=async()=>{
  if(!reviewedOperation||!$('#approve-review').checked)return;const id=reviewedOperation.id;$('#apply-operation').disabled=true;
  try{await api('roblox/apply',{id,...(reviewedOperation.protection?.protected&&$('#approve-protection').checked?{approval:{protectionToken:reviewedOperation.protection.token}}:{})});notice('Alteração aplicada e relida no Studio. Snapshots guardados.');selectedScript=null;$('#script-form').hidden=true;$('#script-history').hidden=true;}
  catch(e){notice(e.message);}finally{await refresh();await openOperation(id);}
};
$('#inspect-operation').onclick=async()=>{try{const r=await api('roblox/inspect-uncertain',{id:reviewedOperation.id});notice(`${r.observation==='after'?'Fonte proposta encontrada':r.observation==='before'?'Fonte anterior encontrada':'Fonte divergente'}. ${r.note}`);}catch(e){notice(e.message);}};

$('#dismiss-operation').onclick=async()=>{if(!reviewedOperation)return;const id=reviewedOperation.id;try{await api('roblox/dismiss',{id});await refresh();await openOperation(id);notice('Proposta descartada. A fila será atualizada automaticamente.');}catch(e){notice(e.message);}};
setInterval(()=>{if(view==='resources'&&state?.roblox?.selection&&!document.hidden)loadCatalog().catch(()=>{$('#catalog-updated').textContent='Conexão indisponível · catálogo anterior';});},20000);

$('#reconcile-operation').onclick=async()=>{if(!reviewedOperation)return;try{await api('roblox/reconcile',{id:reviewedOperation.id});notice('Comprovante nativo confirmou o término. Nenhum código foi reenviado.');await refresh();await openOperation(reviewedOperation.id);}catch(e){notice(e.message);}};
let selectedObject,objectOperation;
$('#load-objects').onclick=async()=>{try{const catalog=await api('objects/catalog'),target=$('#object-catalog');target.replaceChildren();const destinations=$('#object-destination');destinations.replaceChildren();for(const item of catalog.items){if(['Folder','Model','Workspace','ServerStorage','ReplicatedStorage','ServerScriptService','StarterGui','Frame','Part','ScreenGui'].includes(item.className)){const option=document.createElement('option');option.value=item.id;option.textContent=item.path;destinations.append(option);}const b=element('button','script-row');b.type='button';b.append(element('strong','',item.path),element('small','',item.className));b.onclick=async()=>{try{selectedObject=await api('objects/read?id='+encodeURIComponent(item.id));$('#object-form').hidden=false;$('#object-title').textContent=selectedObject.path;const versions=await api('objects/versions?id='+encodeURIComponent(item.id)),selector=$('#object-version');selector.replaceChildren();for(const version of versions){const option=document.createElement('option');option.value=version.id;option.textContent='#'+version.id+' · '+new Date(version.created).toLocaleString('pt-BR')+' · '+version.path;selector.append(option);}$('#object-restore-properties').disabled=!versions.length;$('#object-plan').value=JSON.stringify({kind:'create',parentId:item.id,node:{className:'Model',properties:{Name:'NovoModelo'},children:[{className:'Part',properties:{Name:'Base',Anchored:true,Size:[4,1,4],Position:[0,3,0]}}]}},null,2);}catch(e){notice(e.message);}};target.append(b);}if(catalog.truncated)target.append(element('p','setup-note','Catálogo limitado a 500 objetos.'));}catch(e){notice(e.message);}};
async function prepareObject(plan){workspaceUI.show('objects');objectOperation=await api('objects/propose',{plan,expectedHash:selectedObject.hash,task:$('#object-reason').value||'Cadastrar identidade persistente após revisão humana',requestId:crypto.randomUUID()});$('#object-review').hidden=false;renderObjectReview(objectOperation);$('#approve-object').checked=false;$('#apply-object').disabled=true;}
$('#object-form').onsubmit=async e=>{e.preventDefault();try{let plan;if($('#object-advanced').checked)plan=JSON.parse($('#object-plan').value);else{const kind=$('#object-mode').value,name=$('#object-new-name').value;if(kind==='move')plan={kind:'move',id:selectedObject.id,parentId:$('#object-destination').value};else if(kind==='rename')plan={kind:'update',id:selectedObject.id,className:selectedObject.className,properties:{Name:name}};else{const node={className:kind,properties:{Name:name},...(['Script','LocalScript','ModuleScript'].includes(kind)?{source:$('#object-new-source').value}:{})};if(kind==='Part')Object.assign(node.properties,{Anchored:true,Size:[4,1,4],Position:[0,3,0]});if(kind==='Model')node.children=[{className:'Part',properties:{Name:'Base',Anchored:true,Size:[4,1,4],Position:[0,3,0]}}];plan={kind:'create',parentId:selectedObject.id,node};}}await prepareObject(plan);}catch(e){notice(e.message);}};
$('#enroll-identity').onclick=()=>prepareObject({kind:'identity',id:selectedObject.id}).catch(e=>notice(e.message));
$('#approve-object').onchange=()=>{$('#apply-object').disabled=!$('#approve-object').checked||!state.capabilities.studioWrite||objectOperation?.status!=='prepared';};
$('#apply-object').onclick=async()=>{if(!objectOperation||!$('#approve-object').checked)return;$('#apply-object').disabled=true;try{await api('objects/apply',{id:objectOperation.id});notice('Operação aplicada e verificada no Studio.');if(objectOperation.plan.kind==='identity'&&['Script','LocalScript','ModuleScript'].includes(objectOperation.before.className)){const script=await api('roblox/read?id='+encodeURIComponent(objectOperation.before.id));await api('identity/bind',{id:script.id,expectedHash:script.hash});}$('#object-review').hidden=true;$('#object-form').hidden=true;await refresh();}catch(e){notice(e.message);}};

$('#bind-identity').onclick=async()=>{if(!selectedObject)return;try{const script=await api('roblox/read?id='+encodeURIComponent(selectedObject.id));const r=await api('identity/bind',{id:script.id,expectedHash:script.hash});notice('Identidade confirmada por você. Histórico associado: '+r.historyResources+' sessão(ões).');}catch(e){notice(e.message);}};

function renderObjectReview(op){$('#object-summary').textContent=describeObjectOperation(op);$('#object-review-status').textContent=(operationStatus[op.status]??op.status)+(op.error?' · '+op.error:'');$('#object-diff').textContent=JSON.stringify({antes:op.before,plano:op.plan},null,2);$('#approve-object').disabled=op.status!=='prepared'||!state.capabilities.studioWrite;$('#settle-object').hidden=!['applying','uncertain'].includes(op.status)||!op.metadata.epoch;$('#reconcile-object').hidden=!['applying','uncertain'].includes(op.status);}
$('#reconcile-object').onclick=async()=>{if(!objectOperation)return;try{await api('roblox/reconcile',{id:objectOperation.id});notice('Término confirmado sem reenviar a alteração.');await refresh();await openOperation(objectOperation.id);}catch(e){notice(e.message);}};

async function reviewSettlement(id){
 try{const r=await api('roblox/settlement-preview',{id}),dialog=element('dialog','settlement-dialog'),title=element('h2','','Revisar o estado encontrado'),note=element('p','description',r.note),state=element('pre','settlement-state',typeof r.state==='string'?r.state:JSON.stringify(r.state,null,2)),label=element('label'),check=document.createElement('input'),reason=document.createElement('input'),save=element('button','button primary','Encerrar pendência preservando este estado'),cancel=element('button','button subtle','Manter bloqueio');check.type='checkbox';label.append(check,document.createTextNode('Conferi o estado acima e autorizo encerrar a pendência sem reenviar a alteração.'));reason.placeholder='Motivo da recuperação';reason.maxLength=2000;save.disabled=true;const eligible=()=>{save.disabled=!check.checked||!reason.value.trim();};check.onchange=eligible;reason.oninput=eligible;cancel.onclick=()=>{dialog.close();dialog.remove();};save.onclick=async()=>{save.disabled=true;try{await api('roblox/settlement-confirm',{id,challenge:r.challenge,expectedHash:r.hash,reason:reason.value});dialog.close();dialog.remove();await refresh();await openOperation(id);notice('Pendência encerrada com snapshot do estado observado. A operação não foi reenviada.');}catch(e){notice(e.message);save.disabled=false;}};dialog.append(title,note,state,label,reason,save,cancel);document.body.append(dialog);dialog.showModal();dialog.addEventListener('close',()=>dialog.remove(),{once:true});}catch(e){notice(e.message);}
}
$('#settle-operation').onclick=()=>reviewedOperation&&reviewSettlement(reviewedOperation.id);
$('#settle-object').onclick=()=>objectOperation&&reviewSettlement(objectOperation.id);

$('#object-restore-properties').onclick=async()=>{if(!selectedObject||!$('#object-version').value)return;try{objectOperation=await api('objects/restore-properties',{id:selectedObject.id,versionId:Number($('#object-version').value),expectedHash:selectedObject.hash,requestId:crypto.randomUUID(),reason:$('#object-reason').value||'Restaurar propriedades da versão selecionada após revisão humana'});$('#object-review').hidden=false;renderObjectReview(objectOperation);$('#approve-object').checked=false;$('#apply-object').disabled=true;}catch(e){notice(e.message);}};
