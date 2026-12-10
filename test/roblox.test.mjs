import test from 'node:test';
import assert from 'node:assert/strict';
import {Store} from '../src/store.mjs';
import {RobloxGateway} from '../src/roblox/gateway.mjs';
import {serveMcp} from '../src/roblox/agent-tools.mjs';
import {luaString,casCode} from '../src/roblox/templates.mjs';
import {sourceDiff} from '../src/roblox/diff.mjs';
import {startServer} from '../src/server.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
class FakeBridge{
  constructor(){this.source='return 1\n';this.calls=0;this.published=false;this.id='abc123';this.dataModel='dm1';this.now=Date.now;}
  async list(){return[{id:'studio-test',name:'Teste',mode:'Edit',persistedToCloud:this.published}];}
  async catalog(){return{dataModel:this.dataModel,placeId:this.published?12:0,universeId:0,items:[{id:this.id}]};}
  async read(){return{id:this.id,dataModel:this.dataModel,source:this.source,path:'ServerScriptService.Test',className:'ModuleScript'};}
  async compareAndSwap(studio,args){this.calls++;await this.beforeSwap?.();if(this.throwTimeout)throw new Error('Timeout simulado após envio.');if(this.source!==args.before||this.now()>=args.expires)return{status:'rejected',reason:'Versão ou prazo alterado.'};this.source=args.after;return{status:'applied',id:this.id,dataModel:this.dataModel,source:this.source};}
  close(){}
}
async function setup(t){const store=new Store(':memory:');store.bootstrap();const bridge=new FakeBridge();const gate=new RobloxGateway(store,{bridge});await gate.select('studio-test',{testWrites:true});t.after(()=>store.close());return{store,bridge,gate};}
async function propose(gate,requestId='op',source='return 2\n'){const r=await gate.read('abc123');return gate.propose({id:r.id,expectedHash:r.hash,source,task:'Teste',requestId});}
test('gateway: snapshot durável antes da rede, verificação posterior e repetição sem segunda escrita',async t=>{
  const {store,bridge,gate}=await setup(t);const op=await propose(gate);
  bridge.beforeSwap=()=>{const saved=store.db.prepare('SELECT * FROM write_operations WHERE id=?').get(op.id);assert.equal(saved.status,'applying');assert.equal(saved.before_source,'return 1\n');};
  const result=await gate.apply(op.id);assert.equal(result.status,'committed');assert.equal(bridge.source,'return 2\n');assert.equal(store.db.prepare('SELECT COUNT(*) AS n FROM versions').get().n,2);
  await gate.apply(op.id);assert.equal(bridge.calls,1);assert.equal(store.state().leases.length,0);
});
test('gateway: conflito real no callback simulado preserva edição externa',async t=>{
  const {bridge,gate}=await setup(t);const op=await propose(gate);bridge.beforeSwap=()=>{bridge.source='-- manual\nreturn 9\n';};
  await assert.rejects(gate.apply(op.id),/Versão/);assert.equal(bridge.source,'-- manual\nreturn 9\n');assert.equal(gate.detail(op.id).status,'rejected');
});
test('gateway: proposta obsoleta é recusada antes do envio',async t=>{
  const {bridge,gate}=await setup(t);const op=await propose(gate);bridge.source='return 3';await assert.rejects(gate.apply(op.id),/obsoleta/);assert.equal(bridge.calls,0);
});
test('gateway: duas propostas simultâneas não escrevem duas vezes',async t=>{
  const {bridge,gate}=await setup(t);await propose(gate,'a','return 2');await propose(gate,'b','return 3');
  const results=await Promise.allSettled([gate.apply('a'),gate.apply('b')]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(bridge.calls,1);
});
test('gateway: timeout mantém bloqueio mesmo após expirar e após inspeção',async t=>{
  const {store,bridge,gate}=await setup(t);let now=Date.now();store.clock=()=>now;const op=await propose(gate);bridge.throwTimeout=true;
  await assert.rejects(gate.apply(op.id),/Timeout/);assert.equal(gate.detail(op.id).status,'uncertain');now+=400000;
  assert.throws(()=>store.reserve({project:'initial',resource:op.resource,owner:'other',task:'retry'}),/incerto/);
  assert.equal((await gate.inspectUncertain(op.id)).blocked,true);await assert.rejects(gate.apply(op.id),/reconciliação/);assert.equal(bridge.calls,1);
});
test('gateway: journal applying sobrevivente continua bloqueado em nova instância',async t=>{
  const {store,gate,bridge}=await setup(t);const op=await propose(gate);store.db.prepare("UPDATE write_operations SET status='applying' WHERE id=?").run(op.id);
  const next=new RobloxGateway(store,{bridge});await next.select('studio-test',{testWrites:true});await assert.rejects(next.apply(op.id),/reconciliação/);
  assert.throws(()=>store.reserve({project:'initial',resource:op.resource,owner:'other',task:'retry'}),/incerto/);
});
test('gateway: identidade divergente, permissão desabilitada e lugar publicado são negados',async t=>{
  const {bridge,gate}=await setup(t);const op=await propose(gate);await gate.select('studio-test');await assert.rejects(gate.apply(op.id),/habilitada/);
  bridge.published=true;await assert.rejects(gate.select('studio-test',{testWrites:true}),/não publicado/);
  bridge.dataModel='outro';await assert.rejects(gate.read('abc123'),/Identidade/);
});
test('MCP: coordenadora não propõe; agente não aplica nem executa Luau ou Open Cloud',async t=>{
  const {gate}=await setup(t);
  for(const name of ['execute_luau','multi_edit','studio_apply','open_cloud_invoke','__proto__']){
    const r=await serveMcp({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:{}}},gate,'developer-local');assert.equal(r.error.code,-32601);
  }
  const denied=await serveMcp({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'studio_propose',arguments:{}}},gate,'coordinator-local');assert.equal(denied.error.code,-32601);
  const extra=await serveMcp({jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'studio_catalog',arguments:{code:'malicious'}}},gate,'developer-local');assert.equal(extra.error.code,-32602);
});
test('template: código proposto vira bytes em literal, sem interpolação executável',()=>{
  const malicious='"; game:Destroy(); --\n\0á';const literal=luaString(malicious);assert.doesNotMatch(literal,/game|Destroy|\n/);assert.match(literal,/^"(?:\\\d{3})+"$/);
  const code=casCode({id:'abc',dataModel:'dm',before:'old',after:malicious,expires:123456});assert.doesNotMatch(code,/game:Destroy/);assert.match(code,/current~=expected/);assert.match(code,/UnixTimestampMillis<123456/);
});
test('reservas: transferência invalida geração anterior e operação pendente impede liberar/renovar',t=>{
  const store=new Store(':memory:');store.bootstrap();t.after(()=>store.close());const lease=store.reserve({project:'initial',resource:'r',owner:'a',task:'a'});const moved=store.transfer(lease,'b','b');assert.throws(()=>store.validateLease(lease),/inválida/);assert.ok(moved.generation>lease.generation);assert.ok(store.renew(moved).expires>=moved.expires);
  store.db.prepare('INSERT INTO write_operations VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run('op','initial','r','b',moved.generation,'uncertain','','','a','b','{}',null,Date.now());assert.throws(()=>store.release(moved),/pendente/);assert.throws(()=>store.renew(moved),/pendente/);
});
test('diff: contagens e conteúdo anterior/posterior são calculados dos snapshots',()=>{
  const d=sourceDiff('alpha\nbeta\n','alpha\ngamma\ndelta\n');assert.equal(d.added,2);assert.equal(d.removed,1);
  assert.equal(d.parts.filter(p=>p.type!=='added').map(p=>p.text).join(''),'alpha\nbeta\n');assert.equal(d.parts.filter(p=>p.type!=='removed').map(p=>p.text).join(''),'alpha\ngamma\ndelta\n');
});
test('gateway: reserva vence antes do callback sem permitir escrita',async t=>{
  const {store,bridge,gate}=await setup(t);let now=Date.now();store.clock=()=>now;bridge.now=()=>now;
  await propose(gate);bridge.beforeSwap=()=>{now+=70000;};await assert.rejects(gate.apply('op'),/prazo/);assert.equal(bridge.source,'return 1\n');assert.equal(gate.detail('op').status,'rejected');
});
test('HTTP MCP: capacidades dos agentes não autorizam API humana nem aprovação de escrita',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-guard-'));const app=await startServer({dataDir:dir,robloxBridge:new FakeBridge()});
  t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});
  const developerToken=app.orchestrator.client.gateway.token,coordinatorToken=app.orchestrator.coordinator.gateway.token;
  const mcp=async(token,method,params)=>{const r=await fetch(`${app.origin}/mcp`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});return {status:r.status,value:await r.json()};};
  assert.equal((await fetch(`${app.origin}/api/roblox/apply`,{method:'POST',headers:{Authorization:`Bearer ${developerToken}`,'Content-Type':'application/json'},body:'{"id":"any"}'})).status,401);
  assert.deepEqual((await mcp(coordinatorToken,'tools/list',{})).value.result.tools.map(t=>t.name).sort(),['memory_read','memory_write','repository_catalog','repository_read','studio_catalog','studio_objects','studio_read']);
  assert.equal((await mcp(developerToken,'tools/call',{name:'memory_write',arguments:{}})).value.error.code,-32601);
  assert.equal((await mcp(coordinatorToken,'tools/call',{name:'memory_write',arguments:{id:'new',text:'Fora de consulta',expectedRevision:'0',requestId:'idle'}})).value.result.isError,true);
  assert.equal((await mcp(developerToken,'tools/list',{})).value.result.tools.length,9);
  const denied=await mcp(developerToken,'tools/call',{name:'studio_apply',arguments:{id:'any'}});assert.equal(denied.value.error.code,-32601);
  assert.equal((await mcp(app.token,'tools/list',{})).status,401);
});
test('proposta da IA é recusada se a tarefa mudar durante a leitura do Studio',async t=>{
  const {gate}=await setup(t);const current=await gate.read('abc123');
  await assert.rejects(gate.propose({id:'abc123',source:'return 4',expectedHash:current.hash,task:'t',requestId:'late'},'developer-local',{job:'old',assert(){throw new Error('Tarefa encerrada.');}}),/encerrada/);
  assert.equal(gate.operations().length,0);
});
