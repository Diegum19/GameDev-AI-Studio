import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {Store} from '../src/store.mjs';
import {RobloxGateway} from '../src/roblox/gateway.mjs';
const studio=process.argv[2];if(!studio)throw new Error('Informe a identidade confirmada do Studio de teste.');
await mkdir('.local/roblox-proof',{recursive:true});
const store=new Store(resolve('.local/roblox-proof',`proof-${Date.now()}.sqlite`));store.bootstrap();
const gate=new RobloxGateway(store);const report={date:new Date().toISOString(),checks:[]};
let original,id;
const propose=async(source)=>{const current=await gate.read(id);return gate.propose({id,source,expectedHash:current.hash,task:'Validação isolada GameDevGatewayTest',requestId:crypto.randomUUID()});};
try{
  const selection=await gate.select(studio,{testWrites:true});
  const fixture=selection.catalog.items.filter(i=>i.name==='GameDevGatewayTest'&&i.className==='ModuleScript');
  if(fixture.length!==1)throw new Error('Fixture específica de teste ausente ou ambígua.');
  id=fixture[0].id;original=(await gate.read(id)).source;
  const op=await propose(original+'-- escrita validada pelo gateway\n');
  await gate.apply(op.id);report.checks.push({name:'escrita real com CAS e snapshots',ok:gate.detail(op.id).status==='committed'});
  const stale=await propose(original+'-- proposta agora obsoleta\n');
  const external=await propose(original+'-- edição externa representada no teste\n');await gate.apply(external.id);
  let refused=false;try{await gate.apply(stale.id);}catch(e){refused=e.message.includes('obsoleta');}
  report.checks.push({name:'proposta obsoleta rejeitada sem sobrescrever',ok:refused&&(await gate.read(id)).source===external.after_source});
  const race=await propose(original+'-- não deve ser aplicado\n');
  const actualCas=gate.bridge.compareAndSwap.bind(gate.bridge);
  gate.bridge.compareAndSwap=async(studio,args)=>{
    await actualCas(studio,{...args,after:original+'-- mudança entre preflight e callback\n'});
    return actualCas(studio,args);
  };
  let raceRefused=false;try{await gate.apply(race.id);}catch{raceRefused=true;}
  gate.bridge.compareAndSwap=actualCas;
  report.checks.push({name:'corrida antes do callback do Studio rejeitada',ok:raceRefused&&gate.detail(race.id).status==='rejected'&&(await gate.read(id)).source.endsWith('-- mudança entre preflight e callback\n')});
  const restore=await propose(original);await gate.apply(restore.id);report.checks.push({name:'fixture restaurada por nova operação auditada',ok:(await gate.read(id)).source===original});
  report.versions=store.db.prepare('SELECT COUNT(*) AS n FROM versions').get().n;
  if(report.checks.some(c=>!c.ok))throw new Error('Falha em validação.');
}catch(e){report.error=e.message;process.exitCode=1;}
finally{gate.close();store.close();await writeFile('.local/roblox-proof/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
