import {activityLabel,activityDescription} from './dashboard.js';
export function createTeamUI({api,refresh,notice,element}){
  const $=s=>document.querySelector(s);let state,inviteExpires=0;
  async function action(button,fn){button.disabled=true;try{await fn();await refresh();}catch(e){notice(e.message);}finally{button.disabled=false;}}
  $('#team-host').onsubmit=e=>{e.preventDefault();void action(e.submitter??$('#team-host button'),async()=>{await api('team/host',{name:$('#host-name').value});notice('Central criada. Sua IA já pode consultar a coordenadora automaticamente.');});};
  $('#team-join').onsubmit=e=>{e.preventDefault();void action(e.submitter??$('#team-join button'),async()=>{await api('team/join',{name:$('#join-name').value,origin:$('#join-origin').value,invite:$('#join-invite').value});$('#join-invite').value='';notice('Equipe conectada. Verifique o login da IA escolhida neste computador.');});};
  $('#team-reconnect').onclick=e=>void action(e.currentTarget,async()=>{const r=await api('connect',{});if(r.status!=='connected')notice('Conecte sua conta em Configuração → Modelos e esforço.');});
  $('#team-address').onsubmit=e=>{e.preventDefault();void action(e.submitter??$('#team-address button'),()=>api('team/address',{origin:$('#team-origin').value}));};
  $('#team-invite').onclick=e=>void action(e.currentTarget,async()=>{const r=await api('team/invite',{});inviteExpires=r.expires;$('#team-invite-code').value=r.invite;$('#team-invite-expiry').textContent=`Válido até ${new Date(r.expires).toLocaleTimeString('pt-BR')}. Pode ser usado uma única vez.`;$('#team-invite-result').hidden=false;});
  function card(name,type,status,description){const c=element('div','agent-card'),line=element('div','agent-line');line.append(element('span',`avatar ${type}`,type==='coordinator'?'C':'D'),element('span','status-pill',status));c.append(line,element('h3','',name),element('p','',description));return c;}
  function render(s){
    state=s;const team=s.team,enabled=team&&team.mode!=='local';$('#team-setup').hidden=!!enabled;$('#team-connected').hidden=!enabled;
    const agents=$('#team-agents');agents.replaceChildren();
    if(!enabled){const connected=s.runtime.status==='connected';$('#team-agent-count').textContent='02';agents.append(card('Desenvolvedora','developer',connected?'Conectada':'Desconectada','Sua conversa particular e a consulta automática à coordenadora.'),card('Coordenadora da equipe','coordinator',connected?'Conectada':'Desconectada','Uma coordenadora para toda a equipe. Chat privado separado com a mesma IA.'));return;}
    $('#team-agent-count').textContent=`${(team.members?.length??0)+1} / 4`;
    agents.append(card('Coordenadora da equipe','coordinator',team.coordinator?.available?team.coordinator.activity==='responding'?'Em consulta':'Central acessível':'Sem conexão','Consulta automática para quem estiver trabalhando.'));
    for(const m of team.members??[])agents.append(card(`IA de ${m.name}`,'developer',activityLabel(m.activity??(m.online?'idle':'offline')),activityDescription(m.activity??(m.online?'idle':'offline'))));
    $('#team-connection-title').textContent=team.mode==='host'?'Você mantém a central':'Você está na equipe';
    $('#team-connection-state').textContent=`${team.name??''} · ${team.status==='online'?'Executor conectado':team.status==='revoked'?'Acesso revogado':'Executor sem conexão'} · ${s.runtime.account?'Login da IA verificado':'Login da IA ainda não verificado nesta sessão'}`;
    $('#team-error').hidden=!team.lastError;$('#team-error').textContent=team.lastError??'';
    const roster=$('#team-roster');roster.replaceChildren();
    for(const m of team.members??[]){const row=element('div','team-member'),who=element('div');who.append(element('strong','',m.name),element('small','',m.id===team.memberId?'Este computador':'Desenvolvedora com conta própria'));row.append(element('span','avatar developer',m.name[0]),who,element('span','status-pill',activityLabel(m.activity??(m.online?'idle':'offline'))));
      if(team.mode==='host'&&m.id!==team.memberId){const b=element('button','button subtle','Revogar acesso');b.type='button';b.onclick=()=>void action(b,()=>api('team/revoke',{memberId:m.id}));row.append(b);}roster.append(row);}
    for(let i=(team.members?.length??0);i<3;i++){const row=element('div','team-member team-vacancy');row.append(element('span','avatar team','+'),element('span','','Vaga para integrante · aguardando convite'));roster.append(row);}
    $('#team-admin').hidden=team.mode!=='host';$('#team-address-status').textContent=team.remoteReady?`Endereço informado: ${team.origin}. A conexão dos amigos ainda precisa ser validada.`:'Sua central está disponível somente neste computador. Configure a rede privada quando os amigos puderem participar.';
    if(document.activeElement!==$('#team-origin'))$('#team-origin').value=team.remoteReady?team.origin:'';
    if(inviteExpires&&Date.now()>=inviteExpires){$('#team-invite-code').value='';$('#team-invite-result').hidden=true;inviteExpires=0;}
    $('#script-form button[type=submit]').disabled=true;
  }
  return{render};
}
