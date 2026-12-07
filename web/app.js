const $=selector=>document.querySelector(selector);
let token=location.hash.slice(1)||sessionStorage.getItem('gamedev-session');
if(token)sessionStorage.setItem('gamedev-session',token);
history.replaceState(null,'',location.pathname);
let state,conversation='private',view='chat',noticeTimer;
if(localStorage.getItem('gamedev-theme')==='light')document.body.classList.add('light');
function notice(text){$('#notice').textContent=text;$('#notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').hidden=true,7000);}
async function api(path,body){const response=await fetch(`/api/${path}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});const value=await response.json();if(!response.ok)throw new Error(value.error);return value;}
function showView(name){view=name;document.querySelectorAll('.view').forEach(el=>el.classList.toggle('active-view',el.id===`${name}-view`));document.querySelectorAll('[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===name));$('#breadcrumb').textContent={chat:'Conversas',memory:'Memória do projeto',resources:'Recursos e reservas',progress:'Desenvolvimento'}[name];}
document.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>showView(button.dataset.view));
document.querySelectorAll('[data-conversation]').forEach(button=>button.onclick=()=>{conversation=button.dataset.conversation;showView('chat');renderConversation().catch(e=>notice(e.message));});
$('#open-memory').onclick=()=>showView('memory');
$('#theme').onclick=()=>{document.body.classList.toggle('light');localStorage.setItem('gamedev-theme',document.body.classList.contains('light')?'light':'dark');};
$('#consult').onchange=()=>{$('#share-area').hidden=!$('#consult').checked;$('#shared-brief').required=$('#consult').checked;};
$('#connect').onclick=async()=>{$('#connect').disabled=true;try{await api('connect',{});await refresh();notice('Codex conectado. Você já pode conversar.');}catch(e){notice(e.message);}finally{$('#connect').disabled=false;}};
function element(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;}
async function renderConversation(){
  const selected=conversation;const messages=await api(`messages?conversation=${selected}`);if(selected!==conversation)return;
  const general=conversation==='general';
  $('#chat-title').textContent=general?'Sala da equipe':'Minha desenvolvedora';$('#agent-title').textContent=general?'Coordenadora':'Desenvolvedora';
  $('#chat-subtitle').textContent=general?'Um lugar para discutir caminhos e decidir juntos.':'Um espaço para transformar suas ideias em um plano de jogo.';
  $('#privacy').textContent=general?'✳ Compartilhada':'♧ Particular';
  document.querySelectorAll('[data-conversation]').forEach(el=>el.classList.toggle('selected',el.dataset.conversation===conversation));
  $('.composer-options').hidden=general;$('#share-area').hidden=general||!$('#consult').checked;
  const container=$('#messages');const nearBottom=container.scrollHeight-container.scrollTop-container.clientHeight<100;container.replaceChildren();
  if(!messages.length){
    const welcome=element('div','welcome');welcome.append(element('div','welcome-symbol','✳'),element('h2','',general?'Boas ideias crescem em equipe.':'Seu próximo jogo começa aqui.'),element('p','',general?'Converse com a coordenadora, discuta soluções e registre o que a equipe decidir.':'Compartilhe uma ideia com sua desenvolvedora. Quando precisar de outra perspectiva, consulte a coordenadora com um resumo escolhido por você.'));
    const button=element('button','suggestion',general?'Como organizar o trabalho no mesmo sistema? ↗':'Vamos planejar a primeira mecânica do jogo ↗');button.type='button';button.onclick=()=>{$('#prompt').value=button.textContent.replace(' ↗','');$('#prompt').focus();};welcome.append(button);container.append(welcome);
  }
  for(const message of messages){const item=element('article','message');const head=element('div','message-head');head.append(element('span',`mini-avatar ${message.sender==='Você'?'human':message.sender==='Coordenadora'?'coordinator':'developer'}`,message.sender[0]),element('span','',message.sender),element('time','',new Date(message.created).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})));item.append(head,element('div','message-text',message.text));container.append(item);}
  if(nearBottom||messages.length<3)container.scrollTop=container.scrollHeight;
  const running=state?.jobs.some(j=>j.conversation===conversation && j.status==='running');$('#busy').hidden=!running;$('#send').disabled=!!running;
  const failed=state?.jobs.find(j=>j.conversation===conversation && ['failed','interrupted'].includes(j.status));
  if(failed && !messages.some(m=>m.correlation===failed.id && m.sender!=='Você')){const warning=element('p','message-text',failed.error);container.append(warning);}
}
async function refresh(){
  state=await api('state');
  const connected=state.runtime.status==='connected';$('#connection').textContent=connected?'Codex conectado':state.runtime.status==='connecting'?'Conectando…':'Codex desconectado';$('#connect').textContent=connected?'Verificar conexão':'Conectar Codex';$('#agent-status').textContent=state.runtime.active?'Trabalhando na conversa':connected?'Sessão disponível':'Pronta para conectar';
  $('#dev-pill').textContent=connected?'Disponível':'Desconectada';$('#coord-pill').textContent=connected?'Disponível':'Desconectada';
  $('#memory-preview').textContent=state.decisions[0]?.text??'As decisões que você registrar aparecerão aqui.';
  const decisions=$('#decisions');decisions.replaceChildren();for(const decision of state.decisions){const item=element('article','decision');item.append(element('p','',decision.text),element('small','',new Date(decision.created).toLocaleString('pt-BR')));decisions.append(item);}
  await renderConversation();
}
$('#composer').onsubmit=async event=>{event.preventDefault();const text=$('#prompt').value.trim();if(!text)return;$('#send').disabled=true;try{await api('chat',{conversation,text,consult:$('#consult').checked,sharedBrief:$('#shared-brief').value.trim(),requestId:crypto.randomUUID()});$('#prompt').value='';$('#shared-brief').value='';await refresh();}catch(e){notice(e.message);$('#send').disabled=false;}};
$('#prompt').onkeydown=event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();if(!$('#send').disabled)$('#composer').requestSubmit();}};
$('#decision-form').onsubmit=async event=>{event.preventDefault();try{await api('decisions',{text:$('#decision').value});$('#decision').value='';await refresh();notice('Decisão registrada na memória.');}catch(e){notice(e.message);}};
async function events(){
  try{
    const response=await fetch('/api/events',{headers:{Authorization:`Bearer ${token}`}});if(!response.ok)throw new Error('Conexão de eventos indisponível.');
    const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();let pending='';
    while(true){const {done,value}=await reader.read();if(done)break;pending+=value;const frames=pending.split('\n\n');pending=frames.pop();for(const frame of frames){if(frame.startsWith('event: state'))await refresh();}}
  }catch(e){notice('Conexão local interrompida. Tentando reconectar…');}
  setTimeout(events,4000);
}
refresh().then(events).catch(e=>notice(e.message));
