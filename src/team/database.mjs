import {ProjectMemory} from '../memory.mjs';
import {ChatImages,chatInput,imageFingerprint} from '../chat-images.mjs';
import {SecureDatabase} from '../secure-database.mjs';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {AppError,required} from '../errors.mjs';
export const digest=value=>createHash('sha256').update(value).digest('hex');
export const secret=()=>randomBytes(32).toString('hex');
export class TeamDatabase{
  constructor(path,{clock=Date.now,secureFiles}={}){
    this.clock=clock;this.db=secureFiles?new SecureDatabase(path,secureFiles):new DatabaseSync(path);
    this.db.exec(`PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS members(id TEXT PRIMARY KEY,name TEXT NOT NULL,human_hash TEXT NOT NULL UNIQUE,worker_hash TEXT NOT NULL UNIQUE,revoked INTEGER NOT NULL DEFAULT 0,boot TEXT,generation INTEGER NOT NULL DEFAULT 0,seen INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS invites(hash TEXT PRIMARY KEY,expires INTEGER NOT NULL,consumed INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES members(id),kind TEXT NOT NULL,question TEXT NOT NULL,status TEXT NOT NULL,boot TEXT,generation INTEGER,root TEXT NOT NULL,requester TEXT,answer TEXT,error TEXT,created INTEGER NOT NULL,updated INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT,room TEXT NOT NULL,sender TEXT NOT NULL,text TEXT NOT NULL,correlation TEXT NOT NULL,created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS exchanges(id TEXT PRIMARY KEY,task TEXT NOT NULL REFERENCES tasks(id),actor TEXT NOT NULL,payload_hash TEXT NOT NULL,status TEXT NOT NULL,answer TEXT,error TEXT);
      CREATE TABLE IF NOT EXISTS peer_results(id TEXT PRIMARY KEY,task TEXT NOT NULL REFERENCES tasks(id),actor TEXT NOT NULL,payload_hash TEXT NOT NULL,result TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,audience TEXT NOT NULL,type TEXT NOT NULL,created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS decisions(id TEXT PRIMARY KEY,text TEXT NOT NULL,created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS task_phases(task TEXT PRIMARY KEY,resume_of TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,thread TEXT NOT NULL);
    `);
    this.images=new ChatImages(this);this.memory=new ProjectMemory(this);
    this.db.prepare("UPDATE tasks SET status='interrupted',error='Central reiniciada durante a tarefa; confira o histórico antes de reenviar.' WHERE status IN ('running','waiting-resource')").run();
    this.db.prepare("UPDATE exchanges SET status='failed',error='Central reiniciada durante a consulta.' WHERE status='running'").run();
    this.db.prepare('UPDATE members SET seen=0,boot=NULL').run();
  }
  transaction(fn){this.db.exec('BEGIN IMMEDIATE');try{const result=fn();this.db.exec('COMMIT');return result;}catch(e){this.db.exec('ROLLBACK');throw e;}}
  event(audience,type){this.db.prepare('INSERT INTO events(audience,type,created) VALUES (?,?,?)').run(audience,type,this.clock());}
  message(room,sender,text,correlation){const result=this.db.prepare('INSERT INTO messages(room,sender,text,correlation,created) VALUES (?,?,?,?,?)').run(room,sender,text,correlation,this.clock());this.event(room==='general'?'all':room.split(':')[1],'message');return String(result.lastInsertRowid);}
  invite(){const token=secret();this.db.prepare('INSERT INTO invites VALUES (?,?,0)').run(digest(token),this.clock()+600000);return{invite:token,expires:this.clock()+600000};}
  addMember(name){required(name,'Nome',80);if(this.db.prepare('SELECT count(*) AS n FROM members WHERE revoked=0').get().n>=3)throw new AppError('Esta equipe já tem três integrantes.',409);const id=randomUUID(),humanToken=secret(),workerToken=secret();this.db.prepare('INSERT INTO members(id,name,human_hash,worker_hash) VALUES (?,?,?,?)').run(id,name,digest(humanToken),digest(workerToken));this.event('all','member');return{memberId:id,name,humanToken,workerToken};}
  join(invite,name){return this.transaction(()=>{const row=this.db.prepare('SELECT * FROM invites WHERE hash=?').get(digest(required(invite,'Convite',100)));if(!row||row.consumed||row.expires<=this.clock())throw new AppError('Convite inválido, vencido ou já utilizado.',403);const member=this.addMember(name);this.db.prepare('UPDATE invites SET consumed=1 WHERE hash=?').run(row.hash);return member;});}
  authenticate(token,scope){if(!['human','worker'].includes(scope))throw new AppError('Escopo inválido.',403);const member=this.db.prepare(`SELECT * FROM members WHERE ${scope}_hash=? AND revoked=0`).get(digest(token??''));if(!member)throw new AppError('Credencial de equipe inválida ou revogada.',401);return member;}
  roster(){return this.db.prepare(`SELECT m.id,m.name,m.seen,
    (SELECT count(*) FROM tasks t WHERE t.owner=m.id AND t.kind='main' AND t.status='running') AS mainActive,
    (SELECT count(*) FROM tasks t WHERE t.owner=m.id AND t.kind='help' AND t.status='running') AS helpActive,
    (SELECT count(*) FROM tasks t WHERE t.owner=m.id AND t.kind='main' AND t.status='queued') AS queued,
    (SELECT count(*) FROM tasks t WHERE t.owner=m.id AND t.kind='main' AND t.status='waiting-resource') AS waiting,
    (SELECT count(*) FROM tasks t WHERE t.owner=m.id AND t.kind='help' AND t.status='queued') AS helpQueued
    FROM members m WHERE m.revoked=0 ORDER BY m.rowid`).all().map(m=>{const online=m.seen>0&&this.clock()-m.seen<45000;return{...m,online,activity:!online?'offline':m.mainActive&&m.helpActive?'working-helping':m.mainActive?'working':m.helpActive?'helping':m.queued?'queued':m.waiting?'waiting':'idle'};});}
  reconcilePresence(){return this.transaction(()=>{
    const expired=this.db.prepare("SELECT t.id,t.owner FROM tasks t JOIN members m ON m.id=t.owner WHERE t.status='running' AND t.kind IN ('main','help') AND (m.revoked=1 OR m.boot IS NULL OR m.seen=0 OR m.seen<=?)").all(this.clock()-45000);
    for(const task of expired){this.db.prepare("UPDATE tasks SET status='interrupted',error='Executor ficou indisponível; a tarefa não será repetida automaticamente.',updated=? WHERE id=?").run(this.clock(),task.id);this.event(task.owner,'task');}
    const orphaned=this.db.prepare("SELECT h.id,h.owner FROM tasks h JOIN members m ON m.id=h.owner LEFT JOIN tasks r ON r.id=h.root WHERE h.kind='help' AND h.status IN ('queued','running') AND (r.id IS NULL OR NOT EXISTS (SELECT 1 FROM tasks current WHERE current.root=h.root AND current.kind='main' AND current.status='running') OR m.revoked=1 OR m.boot IS NULL OR m.seen=0 OR m.seen<=?)").all(this.clock()-45000);
    for(const task of orphaned){this.db.prepare("UPDATE tasks SET status='interrupted',error='Ajuda encerrada: colega ou tarefa de origem indisponível.',updated=? WHERE id=?").run(this.clock(),task.id);this.event(task.owner,'task');}
    const exchanges=this.db.prepare("UPDATE exchanges SET status='failed',error='Tarefa encerrada durante a consulta.' WHERE status='running' AND task IN (SELECT id FROM tasks WHERE status!='running')").run().changes;
    if(expired.length||orphaned.length)this.event('all','availability');
    return expired.length+orphaned.length+exchanges;
  });}
  hello(member,boot){required(boot,'Identidade do processo',100);return this.transaction(()=>{const current=this.db.prepare('SELECT * FROM members WHERE id=? AND revoked=0').get(member.id);if(!current)throw new AppError('Acesso revogado.',401);if(current.boot!==boot && current.seen>0 && this.clock()-current.seen<45000)throw new AppError('Este integrante já tem um computador conectado.',409);if(current.boot!==boot){this.db.prepare("UPDATE tasks SET status='interrupted',error='Executor reiniciou durante a tarefa.' WHERE owner=? AND status='running'").run(member.id);this.db.prepare('UPDATE members SET boot=?,generation=generation+1,seen=? WHERE id=?').run(boot,this.clock(),member.id);}else this.db.prepare('UPDATE members SET seen=? WHERE id=?').run(this.clock(),member.id);return this.db.prepare('SELECT generation FROM members WHERE id=?').get(member.id);});}
  live(member,boot,touch=true){const current=this.db.prepare('SELECT * FROM members WHERE id=? AND revoked=0').get(member.id);if(!current)throw new AppError('Acesso revogado.',401);if(!boot || current.boot!==boot)throw new AppError('Sessão do executor substituída.',409);if(touch)this.db.prepare('UPDATE members SET seen=? WHERE id=?').run(this.clock(),member.id);return current;}
  room(member,conversation){if(conversation==='general')return'general';if(conversation==='private')return`private:${member.id}`;if(conversation==='coordinator-private')return`coordinator:${member.id}`;throw new AppError('Conversa indisponível.',404);}
  messages(member,conversation){const room=this.room(member,conversation);return this.db.prepare('SELECT * FROM (SELECT id,sender,text,correlation,created FROM messages WHERE room=? ORDER BY id DESC LIMIT 200) ORDER BY id').all(room).map(m=>({...m,images:this.images.metadata(m.id,room)}));}
  submit(member,input){
    const {conversation,text,requestId,images}=chatInput(input);
    required(text,'Mensagem',20000);required(requestId,'Identificador',100);const room=this.room(member,conversation);
    const kind=conversation==='private'?'main':conversation==='general'?'general':'private-coordinator';
    return this.transaction(()=>{const old=this.db.prepare('SELECT * FROM tasks WHERE id=?').get(requestId);if(old){if(old.owner!==member.id||old.question!==text||old.kind!==kind||imageFingerprint(this.images.inputs(requestId,room))!==imageFingerprint(images))throw new AppError('Identificador já usado.',409);return old;}
      if(this.db.prepare("SELECT count(*) AS n FROM tasks WHERE owner=? AND status IN ('queued','running','waiting-resource') AND kind!='help'").get(member.id).n>=5)throw new AppError('Aguarde as tarefas pendentes.',429);
      this.db.prepare('INSERT INTO tasks(id,owner,kind,question,status,root,created,updated) VALUES (?,?,?,?,?,?,?,?)').run(requestId,member.id,kind,text,'queued',requestId,this.clock(),this.clock());const message=this.message(room,member.name,text,requestId);this.images.put({message,room,owner:member.id,task:requestId},images);this.event(member.id,'task');return this.db.prepare('SELECT * FROM tasks WHERE id=?').get(requestId);
    });
  }
  claim(member,boot,mainAllowed=true,imagesAllowed=true){this.reconcilePresence();return this.transaction(()=>{const live=this.live(member,boot);const busy=this.db.prepare("SELECT 1 FROM tasks WHERE owner=? AND kind='main' AND status='running'").get(member.id);const helpBusy=this.db.prepare("SELECT 1 FROM tasks WHERE owner=? AND kind='help' AND status='running'").get(member.id);const task=this.db.prepare("SELECT * FROM tasks WHERE owner=? AND status='queued' AND ((kind='main' AND ?=1 AND (?=1 OR NOT EXISTS(SELECT 1 FROM chat_images i WHERE i.task=tasks.root AND i.room='private:'||tasks.owner))) OR (kind='help' AND ?=1)) ORDER BY CASE kind WHEN 'help' THEN 0 ELSE 1 END,created LIMIT 1").get(member.id,mainAllowed&&!busy?1:0,imagesAllowed?1:0,helpBusy?0:1);if(!task)return null;this.db.prepare("UPDATE tasks SET status='running',boot=?,generation=?,updated=? WHERE id=? AND status='queued'").run(boot,live.generation,this.clock(),task.id);this.event(member.id,'task');return {...task,status:'running',boot,generation:live.generation,resumeOf:this.db.prepare('SELECT resume_of FROM task_phases WHERE task=?').get(task.id)?.resume_of??null};});}
  ownedTask(member,id,boot){const live=this.live(member,boot,false);const task=this.db.prepare('SELECT * FROM tasks WHERE id=? AND owner=?').get(id,member.id);if(!task||task.boot!==boot||task.generation!==live.generation)throw new AppError('Tarefa não pertence à sessão atual.',409);return task;}
  complete(member,boot,id,{answer,error}){return this.transaction(()=>{const task=this.ownedTask(member,id,boot);if(task.status==='completed'||task.status==='failed')return task;if(task.status!=='running')throw new AppError('Tarefa não está em execução.',409);if(!error&&['main','help'].includes(task.kind)&&!this.db.prepare("SELECT 1 FROM exchanges WHERE task=? AND status='completed'").get(id))throw new AppError('Consulta à coordenadora é obrigatória.',409);if(!error)required(answer,'Resposta',40000);this.db.prepare('UPDATE tasks SET status=?,answer=?,error=?,updated=? WHERE id=?').run(error?'failed':'completed',answer??null,error??null,this.clock(),id);if(!error)this.message(task.kind==='main'?`private:${member.id}`:'general',`IA de ${member.name}`,answer,task.root);this.event(member.id,'task');return this.db.prepare('SELECT * FROM tasks WHERE id=?').get(id);});}
  state(member){return{members:this.roster(),messages:this.messages(member,'general').slice(-20),decisions:this.memory.list(),jobs:this.db.prepare("SELECT id,kind,status,error,created,question FROM tasks WHERE owner=? AND kind!='help' AND status!='resumed' ORDER BY created DESC LIMIT 30").all(member.id).map(t=>({...t,conversation:t.kind==='main'?'private':t.kind==='general'?'general':'coordinator-private'})),cursor:this.db.prepare('SELECT coalesce(max(id),0) AS n FROM events').get().n};}
  revoke(id){this.db.prepare('UPDATE members SET revoked=1,seen=0 WHERE id=?').run(id);this.db.prepare("UPDATE tasks SET status='interrupted',error='Acesso do integrante revogado.' WHERE owner=? AND status IN ('queued','running','waiting-resource')").run(id);this.event('all','revoked');}
  close(){this.db.close();}
}
