import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {EventEmitter} from 'node:events';
import {startServer} from '../src/server.mjs';
class FakeCodex extends EventEmitter{
  calls=[];async account(){return{type:'chatgpt'};}async thread(p){return p.existing??p.role;}async say(thread,text){this.calls.push({thread,text});return `Resposta de ${thread}`;}async close(){}
}
test('HTTP: autenticação, origem, decisão persistente e roteamento com privacidade',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gamedev-http-'));const client=new FakeCodex();const app=await startServer({dataDir:dir,client});
  t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});
  const headers={Authorization:`Bearer ${app.token}`,'Content-Type':'application/json'};
  assert.equal((await fetch(`${app.origin}/api/state`)).status,401);
  assert.equal((await fetch(`${app.origin}/api/state`,{headers:{...headers,Origin:'https://evil.example'}})).status,403);
  assert.equal((await fetch(`${app.origin}/../PRODUCT_SPEC.md`)).status,404);
  const page=await fetch(app.origin);assert.match(page.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
  const message={conversation:'private',text:'Informação privada e minha tarefa',consult:true,sharedBrief:'Resumo autorizado',requestId:'stable-id'};
  const send=()=>fetch(`${app.origin}/api/chat`,{method:'POST',headers,body:JSON.stringify(message)});
  assert.equal((await send()).status,202);await send();
  // Aguarda o fluxo assíncrono do teste, sem sleeps fixos.
  for(let i=0;i<40 && app.store.state().jobs[0]?.status==='running';i++)await new Promise(r=>setImmediate(r));
  assert.equal(client.calls.length,2);assert.match(client.calls[0].text,/Resumo autorizado/);assert.doesNotMatch(client.calls[0].text,/Informação privada/);
  assert.match(client.calls[1].text,/Informação privada/);assert.equal(app.store.messages('private').filter(m=>m.sender==='Desenvolvedora').length,1);
  assert.equal(app.store.messages('general').some(m=>m.text.includes('Informação privada')),false);
  const state=await(await fetch(`${app.origin}/api/state`,{headers})).json();assert.equal(state.capabilities.studioWrite,false);assert.equal(state.jobs[0].status,'completed');
  const bad=await fetch(`${app.origin}/api/chat`,{method:'POST',headers,body:JSON.stringify({...message,requestId:'different',sharedBrief:''})});assert.equal(bad.status,400);
  const saved=await fetch(`${app.origin}/api/decisions`,{method:'POST',headers,body:JSON.stringify({text:'Sem divisão permanente de sistemas.'})});assert.equal(saved.status,201);assert.equal(app.store.state().decisions.length,1);
});
