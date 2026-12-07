import { DatabaseSync } from 'node:sqlite';
import { randomUUID, createHash } from 'node:crypto';
import { AppError, required } from './errors.mjs';

export class Store {
  constructor(path, { clock = Date.now } = {}) {
    this.clock = clock;
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, name TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS conversations(id TEXT PRIMARY KEY, project TEXT NOT NULL REFERENCES projects(id), name TEXT NOT NULL, kind TEXT NOT NULL, owner TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY, conversation TEXT NOT NULL REFERENCES conversations(id), sender TEXT NOT NULL, text TEXT NOT NULL, correlation TEXT NOT NULL, created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(conversation TEXT PRIMARY KEY REFERENCES conversations(id), thread TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, conversation TEXT NOT NULL REFERENCES conversations(id), status TEXT NOT NULL, error TEXT);
      CREATE TABLE IF NOT EXISTS generations(project TEXT NOT NULL, resource TEXT NOT NULL, generation INTEGER NOT NULL, PRIMARY KEY(project,resource));
      CREATE TABLE IF NOT EXISTS leases(project TEXT NOT NULL REFERENCES projects(id), resource TEXT NOT NULL, owner TEXT NOT NULL, task TEXT NOT NULL, generation INTEGER NOT NULL, expires INTEGER NOT NULL, PRIMARY KEY(project,resource));
      CREATE TABLE IF NOT EXISTS versions(id INTEGER PRIMARY KEY AUTOINCREMENT, project TEXT NOT NULL REFERENCES projects(id), resource TEXT NOT NULL, source TEXT NOT NULL, hash TEXT NOT NULL, owner TEXT NOT NULL, task TEXT NOT NULL, created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT, project TEXT NOT NULL REFERENCES projects(id), type TEXT NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS decisions(id TEXT PRIMARY KEY, project TEXT NOT NULL REFERENCES projects(id), text TEXT NOT NULL, created INTEGER NOT NULL);
    `);
  }
  transaction(fn) {
    this.db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); this.db.exec('COMMIT'); return result; }
    catch (e) { this.db.exec('ROLLBACK'); throw e; }
  }
  bootstrap() {
    this.db.prepare('INSERT OR IGNORE INTO projects VALUES (?,?)').run('initial','Meu primeiro jogo');
    for (const [id,name,kind] of [['private','Minha desenvolvedora','private'],['general','Sala da equipe','shared']])
      this.db.prepare('INSERT OR IGNORE INTO conversations VALUES (?,?,?,?,?)').run(id,'initial',name,kind,'local');
    this.db.prepare("UPDATE jobs SET status='interrupted',error='Aplicativo reiniciado durante a tarefa. Confira o histórico antes de tentar novamente.' WHERE status='running'").run();
  }
  event(project, type, data) {
    this.db.prepare('INSERT INTO events(project,type,data,created) VALUES (?,?,?,?)').run(project,type,JSON.stringify(data),this.clock());
  }
  conversation(id, user = 'local') {
    const row = this.db.prepare('SELECT * FROM conversations WHERE id=?').get(id);
    if (!row || (row.kind === 'private' && row.owner !== user)) throw new AppError('Conversa indisponível.',404);
    return row;
  }
  addMessage(conversation, sender, text, correlation) {
    const id = randomUUID();
    this.db.prepare('INSERT INTO messages VALUES (?,?,?,?,?,?)').run(id,conversation,sender,text,correlation,this.clock());
    return id;
  }
  messages(conversation, user = 'local') {
    this.conversation(conversation,user);
    return this.db.prepare('SELECT * FROM (SELECT rowid AS sequence,* FROM messages WHERE conversation=? ORDER BY rowid DESC LIMIT 200) ORDER BY sequence').all(conversation);
  }
  startJob(id, conversation, text) {
    this.conversation(conversation);
    return this.transaction(() => {
      const existing = this.db.prepare('SELECT * FROM jobs WHERE id=?').get(id);
      if (existing) {
        if (existing.conversation !== conversation) throw new AppError('Identificador de tarefa já utilizado.',409);
        return false;
      }
      if (this.db.prepare("SELECT 1 FROM jobs WHERE conversation=? AND status='running'").get(conversation)) throw new AppError('Aguarde a resposta em andamento.',409);
      this.db.prepare('INSERT INTO jobs VALUES (?,?,?,NULL)').run(id,conversation,'running');
      this.addMessage(conversation,'Você',text,id);
      return true;
    });
  }
  finishJob(id, error) { this.db.prepare('UPDATE jobs SET status=?,error=? WHERE id=?').run(error?'failed':'completed',error ?? null,id); }
  getSession(conversation) { return this.db.prepare('SELECT thread FROM sessions WHERE conversation=?').get(conversation)?.thread; }
  setSession(conversation, thread) { this.db.prepare('INSERT OR REPLACE INTO sessions VALUES (?,?)').run(conversation,thread); }
  canonical(resource) {
    required(resource,'Recurso',500);
    if (resource !== resource.trim() || resource.includes('\\') || resource.split('/').some(p => !p || p==='.' || p==='..')) throw new AppError('Use uma identidade de recurso canônica.');
    return resource;
  }
  reserve({ project, resource, owner, task, ttl = 60000 }) {
    this.canonical(resource); required(owner,'Agente'); required(task,'Tarefa');
    if (!Number.isSafeInteger(ttl) || ttl < 1000 || ttl > 300000) throw new AppError('Duração de reserva inválida.');
    return this.transaction(() => {
      const now = this.clock();
      this.db.prepare('DELETE FROM leases WHERE expires<=?').run(now);
      const leases = this.db.prepare('SELECT * FROM leases WHERE project=?').all(project);
      const collision = leases.find(l => l.resource===resource || l.resource.startsWith(`${resource}/`) || resource.startsWith(`${l.resource}/`));
      if (collision) {
        if (collision.resource===resource && collision.owner===owner && collision.task===task) return {...collision};
        throw new AppError(`Recurso reservado por ${collision.owner}.`,409);
      }
      this.db.prepare('INSERT INTO generations VALUES (?,?,1) ON CONFLICT(project,resource) DO UPDATE SET generation=generation+1').run(project,resource);
      const {generation} = this.db.prepare('SELECT generation FROM generations WHERE project=? AND resource=?').get(project,resource);
      const lease={project,resource,owner,task,generation,expires:now+ttl};
      this.db.prepare('INSERT INTO leases VALUES (?,?,?,?,?,?)').run(project,resource,owner,task,generation,lease.expires);
      this.event(project,'lease.granted',lease);
      return lease;
    });
  }
  validateLease({project,resource,owner,generation}) {
    const row=this.db.prepare('SELECT * FROM leases WHERE project=? AND resource=?').get(project,resource);
    if (!row || row.owner!==owner || row.generation!==generation || row.expires<=this.clock()) throw new AppError('Reserva inválida ou vencida.',409);
    return row;
  }
  release(lease) {
    return this.transaction(() => {
      this.validateLease(lease);
      this.db.prepare('DELETE FROM leases WHERE project=? AND resource=?').run(lease.project,lease.resource);
      this.event(lease.project,'lease.released',{resource:lease.resource,owner:lease.owner});
    });
  }
  latest(project, resource) { return this.db.prepare('SELECT * FROM versions WHERE project=? AND resource=? ORDER BY id DESC LIMIT 1').get(project,resource) ?? null; }
  // Apenas armazenamento interno. Não executa escrita no Studio.
  saveSnapshot(lease, source, expectedHash = null) {
    if(typeof source!=='string' || source.length>1_000_000)throw new AppError('Snapshot inválido.');
    return this.transaction(() => {
      const currentLease=this.validateLease(lease);
      const before=this.latest(lease.project,lease.resource);
      if ((before?.hash ?? null)!==expectedHash)throw new AppError('Versão base desatualizada.',409);
      const hash=createHash('sha256').update(source).digest('hex');
      const result=this.db.prepare('INSERT INTO versions(project,resource,source,hash,owner,task,created) VALUES (?,?,?,?,?,?,?)').run(lease.project,lease.resource,source,hash,lease.owner,currentLease.task,this.clock());
      this.event(lease.project,'snapshot.saved',{resource:lease.resource,hash,version:Number(result.lastInsertRowid)});
      return this.latest(lease.project,lease.resource);
    });
  }
  state(user='local') {
    return {
      projects:this.db.prepare('SELECT * FROM projects').all(),
      conversations:this.db.prepare("SELECT * FROM conversations WHERE kind='shared' OR owner=?").all(user),
      leases:this.db.prepare('SELECT * FROM leases WHERE expires>?').all(this.clock()),
      jobs:this.db.prepare('SELECT jobs.* FROM jobs JOIN conversations ON conversations.id=jobs.conversation WHERE conversations.kind=\'shared\' OR conversations.owner=? ORDER BY jobs.rowid DESC LIMIT 20').all(user),
      decisions:this.db.prepare('SELECT * FROM decisions ORDER BY created DESC LIMIT 50').all(),
      events:this.db.prepare('SELECT * FROM events ORDER BY id DESC LIMIT 50').all()
    };
  }
  close(){this.db.close();}
}
