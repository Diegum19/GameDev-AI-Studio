import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { Store } from '../src/store.mjs';
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'gamedev-store-'));const path=join(dir,'test.sqlite');const store=new Store(path);store.bootstrap();t.after(()=>{store.close();rmSync(dir,{recursive:true,force:true});});return{store,path};}
const leaseInput={project:'initial',resource:'folder/script',owner:'a',task:'task-a'};
test('concorrência entre processos de execução concede exatamente uma reserva',async t=>{
  const {store,path}=fixture(t);const gate=new SharedArrayBuffer(4);
  const attempt=owner=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./worker-reserve.mjs',import.meta.url),{workerData:{path,owner,gate}});
    worker.once('message',resolve);worker.once('error',reject);
  });
  const a=attempt('a'),b=attempt('b');Atomics.store(new Int32Array(gate),0,1);Atomics.notify(new Int32Array(gate),0,2);
  const result=await Promise.all([a,b]);assert.equal(result.filter(r=>r.granted).length,1);assert.equal(store.state().leases.length,1);
});
test('exclusão pai/filho, scripts diferentes e isolamento por projeto',t=>{
  const {store}=fixture(t);store.reserve(leaseInput);
  assert.throws(()=>store.reserve({...leaseInput,resource:'folder',owner:'b'}),/reservado/);
  assert.throws(()=>store.reserve({...leaseInput,resource:'folder/script/child',owner:'b'}),/reservado/);
  store.reserve({...leaseInput,resource:'folder/other',owner:'b'});
  store.db.prepare('INSERT INTO projects VALUES (?,?)').run('other','Outro jogo');
  store.reserve({...leaseInput,project:'other',owner:'b'});assert.equal(store.state().leases.length,3);
});
test('expiração e nova geração impedem escrita de titular antigo',t=>{
  const {store}=fixture(t);let now=10000;store.clock=()=>now;
  const first=store.reserve({...leaseInput,ttl:1000});now+=1001;
  const second=store.reserve({...leaseInput,owner:'b',task:'b'});
  assert.ok(second.generation>first.generation);assert.throws(()=>store.saveSnapshot(first,'old'),/Reserva inválida/);
});
test('persistência, snapshots, base obsoleta e auditoria',t=>{
  const {store,path}=fixture(t);const lease=store.reserve(leaseInput);const before=store.saveSnapshot(lease,'first');
  assert.throws(()=>store.saveSnapshot(lease,'overwrite',null),/desatualizada/);
  const after=store.saveSnapshot(lease,'second',before.hash);assert.notEqual(after.hash,before.hash);
  const other=new Store(path);assert.equal(other.latest('initial','folder/script').source,'second');other.close();
  assert.equal(store.db.prepare('SELECT COUNT(*) AS n FROM versions').get().n,2);
  assert.equal(store.state().events.filter(e=>e.type==='snapshot.saved').length,2);
  store.release(lease);assert.throws(()=>store.release(lease),/Reserva inválida/);
});
test('reserva repetida é idempotente e conversa privada exige titular',t=>{
  const {store}=fixture(t);assert.deepEqual(store.reserve(leaseInput),store.reserve(leaseInput));
  store.addMessage('private','Você','segredo','secret-id');assert.throws(()=>store.messages('private','another'),/indisponível/);
  assert.equal(store.state('another').conversations.some(c=>c.id==='private'),false);
  assert.equal(store.startJob('job','private','hello'),true);assert.equal(store.startJob('job','private','hello'),false);
  assert.equal(store.messages('private').filter(m=>m.correlation==='job').length,1);
  store.bootstrap();assert.equal(store.state().jobs[0].status,'interrupted');
});
