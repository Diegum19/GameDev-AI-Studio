import {randomUUID} from 'node:crypto';
import {canWrite} from './write-scope.mjs';

// Persist only the linkage. Original private text stays in its private conversation.
export class DraftContinuations {
 constructor(store,gateway,orchestrator){Object.assign(this,{store,gateway,orchestrator});store.db.exec('CREATE TABLE IF NOT EXISTS draft_continuations(job TEXT PRIMARY KEY,nonce TEXT NOT NULL,revision INTEGER NOT NULL,next_job TEXT)');}
 wait(operation,job){const op=this.gateway.detail(operation);if(!op.waiting&&op.metadata.phase!=='draft-awaiting-commit')return;const s=this.gateway.requireSelection();this.store.db.prepare('INSERT OR IGNORE INTO draft_continuations VALUES (?,?,?,NULL)').run(job,s.nonce,this.gateway.construction.state().revision);}
 park(job){const row=this.store.db.prepare('SELECT * FROM draft_continuations WHERE job=?').get(job);if(!row||row.next_job)return false;this.store.db.prepare("UPDATE jobs SET status='waiting-draft',error=NULL WHERE id=? AND status='running'").run(job);return true;}
 resume(){
  const {store,gateway:g,orchestrator:o}=this,s=g.selection,c=g.construction.state();
  const rows=store.db.prepare("SELECT d.* FROM draft_continuations d JOIN jobs j ON j.id=d.job WHERE d.next_job IS NULL AND j.status='waiting-draft' ORDER BY d.rowid").all();
  for(const row of rows)if(s&&row.nonce!==s.nonce||row.revision!==c.revision){store.db.prepare("UPDATE draft_continuations SET next_job='authorization-ended' WHERE job=?").run(row.job);store.db.prepare("UPDATE jobs SET status='interrupted',error='A autorização ou sessão mudou. Confira o Draft no Studio e envie uma nova tarefa para continuar; nenhuma escrita foi repetida.' WHERE id=?").run(row.job);}
  if(o.active||o.queues.size||!s||!canWrite(s)||!c.enabled||c.blocked)return;
  for(const row of rows){
   if(row.nonce!==s.nonce||row.revision!==c.revision)continue;
   const ops=store.db.prepare("SELECT status FROM write_operations WHERE json_extract(metadata,'$.coordinationJob')=?").all(row.job);if(!ops.length||ops.some(v=>v.status!=='committed'))continue;
   const original=store.db.prepare("SELECT rowid,text FROM messages WHERE conversation='private' AND correlation=? AND sender='Você' ORDER BY rowid LIMIT 1").get(row.job);if(!original)continue;
   if(store.db.prepare("SELECT 1 FROM messages WHERE conversation='private' AND sender='Você' AND rowid>? LIMIT 1").get(original.rowid)){store.db.prepare("UPDATE draft_continuations SET next_job='superseded' WHERE job=?").run(row.job);store.db.prepare("UPDATE jobs SET status='interrupted',error='Uma nova mensagem substituiu a retomada automática desta etapa.' WHERE id=?").run(row.job);continue;}
   const id=randomUUID(),text='Retomada automática após o Studio confirmar os Drafts da etapa anterior. Consulte a coordenadora novamente, releia o estado atual e continue somente o que falta. Não repita escritas, propostas ou objetos já concluídos. Se o pedido já estiver atendido, apenas informe o resultado.\nPedido original do humano:\n'+original.text;
   store.transaction(()=>{const r=store.db.prepare('UPDATE draft_continuations SET next_job=? WHERE job=? AND next_job IS NULL').run(id,row.job);if(!r.changes)return;store.db.prepare("UPDATE jobs SET status='resumed' WHERE id=? AND status='waiting-draft'").run(row.job);store.db.prepare("INSERT INTO jobs VALUES (?,'private','running',NULL)").run(id);store.addMessage('private','Sistema','Draft confirmado no Studio. A desenvolvedora retomará com nova consulta à coordenadora.',id);store.event('initial','draft.resumed',{job:row.job,next:id,resent:false});});
   void o.run({conversation:'private',text,requestId:id,images:store.images.inputs(row.job,'private')}).catch(()=>{});break;
  }
 }
}
