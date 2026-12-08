import {randomUUID} from 'node:crypto';
import {Store} from '../store.mjs';
import {RobloxGateway} from './gateway.mjs';
import {evaluateCollaboration,compareCollaboration} from './collaboration.mjs';
const labId='11111111-1111-4111-8111-111111111111',guid='22222222-2222-4222-8222-222222222222',parentGuid='33333333-3333-4333-8333-333333333333';
const clone=v=>JSON.parse(JSON.stringify(v));
export function simulatedObservation(actor='a',source='return 1\n'){
  const item={id:'session-'+actor,name:'Fixture',path:'ServerScriptService.Lab.Fixture',className:'ModuleScript',labId,resourceGuid:guid,parentGuid};
  return{dataModel:'dm-'+actor,placeId:4242,universeId:2424,placeVersion:1,edit:true,truncated:false,drafts:{available:true,value:0},items:[item],selected:{...item,editor:{available:true,value:source},stored:{available:true,value:source},draftPresent:{available:true,value:false},draftStatus:{available:true,value:'Sem rascunho no modelo simulado'},editors:{available:true,value:1},engineIdentity:{available:false}}};
}
export async function runTeamCreateSimulation(){
  const scenarios=[],add=(id,label,ok,detail)=>scenarios.push({id,label,passed:!!ok,detail});
  const a=simulatedObservation(),b=simulatedObservation('b');const report=r=>evaluateCollaboration(r,{studio:'SIMULADO',mode:'simulation'});
  // Modelo adversarial: réplicas locais atrasadas e commit sem CAS no servidor.
  const world={server:'return 1\n',a:'return 1\n',b:'return 1\n'};world.server='return "mudança da colega"\n';world.b=world.server;
  const localComparisonAccepted=world.a==='return 1\n';if(localComparisonAccepted)world.server='return "proposta baseada na réplica antiga"\n';
  add('delayed-replica','Comparação só da réplica local é insuficiente',localComparisonAccepted&&world.server!==world.b,'Contraexemplo em modelo adversarial, não afirmação de comportamento medido no Roblox. Uma reserva local não prova CAS compartilhado.');
  const draft=clone(a);draft.selected.editor.value='return "rascunho privado"\n';draft.selected.draftPresent.value=true;draft.drafts.value=1;const draftReport=report(draft);
  add('draft-layers','Rascunho diverge de Source',draftReport.sources.equal===false&&draftReport.sources.draftPresent===true,'Fonte do editor não é automaticamente versão compartilhada.');
  const unavailable=clone(a);unavailable.drafts={available:false};unavailable.selected.draftPresent={available:false};unavailable.selected.draftStatus={available:false};
  add('unknown-drafts','API inacessível não significa ausência de rascunho',report(unavailable).checks.find(c=>c.id==='draft-api').status==='unknown'&&report(unavailable).sources.draftPresent===null,'Incerteza preservada, sem inventar estado limpo.');
  const renamed=clone(b);renamed.items[0].path='ServerScriptService.Lab.Renamed';renamed.items[0].name='Renamed';
  add('rename','Renomeação usa identidade da fixture',compareCollaboration(report(a),report(renamed)).changes[0]?.status==='renamed','Não usa caminho/nome como identidade.');
  const reparented=clone(b);reparented.items[0].parentGuid='44444444-4444-4444-8444-444444444444';
  add('reparent','Mudança de pai exige reavaliação',compareCollaboration(report(a),report(reparented)).changes[0]?.status==='parent-changed','Mesmo GUID de script, contexto estrutural diferente.');
  const missing=clone(b);missing.items=[];
  add('deleted-parent','Catálogo vazio após excluir o pai impede reconciliação',!compareCollaboration(report(a),report(missing)).comparable,'Ausência de identidades não autoriza recriação automática.');
  const duplicate=clone(b);duplicate.items.push({...duplicate.items[0],id:'clone',path:'ServerScriptService.Lab.Fixture2'});
  add('duplicate-guid','Clone com GUID duplicado impede reconciliação',!compareCollaboration(report(a),report(duplicate)).comparable&&report(duplicate).duplicates.length===1,'Atributo copiado não garante unicidade.');
  const replaced=clone(b);replaced.items[0].resourceGuid='55555555-5555-4555-8555-555555555555';const replacement=compareCollaboration(report(a),report(replaced));
  add('same-name-replaced','Mesmo nome com outra identidade não vira o alvo antigo',replacement.changes.some(c=>c.status==='missing')&&replacement.changes.some(c=>c.status==='added'),'Substituição exige nova leitura/proposta.');
  const other=clone(b);other.placeId++;
  add('other-place','Outro lugar não é reconciliado',!compareCollaboration(report(a),report(other)).comparable,'Identidade inclui experiência e lugar.');
  const partial=clone(b);partial.truncated=true;
  add('partial-catalog','Catálogo truncado não prova exclusão',!compareCollaboration(report(a),report(partial)).comparable,'Não inferir ausência com leitura incompleta.');
  const local=clone(b);local.placeId=0;local.universeId=0;
  add('local-is-not-tc','Sessões locais não validam Team Create',!compareCollaboration(report(a),report(local)).comparable&&report(local).platformValidated===false,'Processos locais continuam explicitamente simulados.');
  const store=new Store(':memory:');store.bootstrap();let calls=0;
  const bridge={async list(){return[{id:'SIMULADO',name:'Team Create SIMULADO',mode:'Edit',persistedToCloud:true}];},async catalog(){return{dataModel:'dm',placeId:4242,universeId:2424,items:[]};},async read(){return{id:'fixture',dataModel:'dm',source:'return 1\n',className:'ModuleScript',path:'Lab.Fixture'};},async compareAndSwap(){calls++;throw new Error('Não deve despachar');},close(){}};
  try{const gate=new RobloxGateway(store,{bridge});let refused=0;try{await gate.select('SIMULADO',{testWrites:true});}catch{refused++;}await gate.select('SIMULADO',{testWrites:false});for(let i=0;i<3;i++){const current=await gate.read('fixture'),op=await gate.propose({id:'fixture',expectedHash:current.hash,source:`return ${i+2}\n`,task:'Simulação de conflito',requestId:'sim-'+i});try{await gate.apply(op.id);}catch{refused++;}}
    gate.selection.testWrites=true;try{await gate.apply('sim-0');}catch{refused++;}
    add('production-gateway','Gateway de produção recusa escrita cloud, inclusive flag de UI adulterada',refused===5&&calls===0,'Três propostas ficam sem execução; nenhuma ferramenta bruta é liberada.');
  }finally{store.close();}
  return{id:randomUUID(),kind:'simulation',created:Date.now(),studio:null,platformValidated:false,distributedWrites:false,teamCreate:'simulated',policy:'Simulação não autoriza escrita em Team Create.',scenarios,passed:scenarios.every(s=>s.passed),checks:scenarios.map(s=>({id:s.id,label:s.label,status:s.passed?'simulated-pass':'simulated-fail',detail:s.detail}))};
}
