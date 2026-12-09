export function createCollaborationUI({api,element,notice,scriptId}){
  const $=s=>document.querySelector(s);let allowed=true,selection=false,reports=[],version=0;
  const labels={observed:'Observado',missing:'Ausente',unknown:'Desconhecido',conflict:'Conflito',pending:'Pendente','simulated-pass':'Passou na simulação','simulated-fail':'Falhou na simulação'};
  function render(){const target=$('#collaboration-reports');target.replaceChildren();
    if(!reports.length)target.append(element('p','description','Nenhum diagnóstico salvo neste computador.'));
    for(const report of reports){const item=element('details','collaboration-report'),simulation=report.kind==='simulation';
      item.append(element('summary','',`${simulation?'SIMULAÇÃO':'LEITURA DO STUDIO'} · ${new Date(report.created).toLocaleString('pt-BR')}`));
      item.append(element('p','description',simulation?'Modelo de conflitos com dados fictícios. Não valida a integração Roblox.':`Lugar ${report.placeId??0} · versão ${report.placeVersion??'?'} · sessão ${report.studio}. Não comprova replicação entre colaboradores.`));
      item.append(element('p','collaboration-policy','Este diagnóstico não autoriza escrita. Construção é configurada em Conexão; validação entre colaboradores reais continua pendente.'));
      for(const check of report.checks){const row=element('article','collaboration-check');row.dataset.status=check.status;row.append(element('strong','',`${labels[check.status]??check.status} · ${check.label}`),element('p','',check.detail));item.append(row);}
      target.append(item);
    }
    if(target.firstElementChild?.tagName==='DETAILS')target.firstElementChild.open=true;
  }
  async function load(){const request=++version;try{const result=await api('roblox/collaboration');if(request===version&&allowed){reports=result;render();}}catch(e){if(request===version&&allowed)notice(e.message);}}
  async function run(button,path,body){button.disabled=true;try{await api(path,body);await load();notice(path.includes('simulate')?'Simulação concluída; não comprova replicação entre contas e não muda autorizações.':'Leitura concluída. Nenhum script foi alterado.');}catch(e){notice(e.message);}finally{button.disabled=!allowed||(button.id==='inspect-collaboration'&&!selection);}}
  $('#inspect-collaboration').onclick=()=>run($('#inspect-collaboration'),'roblox/collaboration',scriptId()?{id:scriptId()}:{});
  $('#simulate-teamcreate').onclick=()=>run($('#simulate-teamcreate'),'roblox/simulate-teamcreate',{});
  $('#refresh-collaboration').onclick=load;
  return{load,render(state){allowed=['local','host'].includes(state.team?.mode??'local');selection=!!state.roblox?.selection;$('#collaboration-lab').hidden=!allowed;$('#inspect-collaboration').disabled=!selection;}};
}
