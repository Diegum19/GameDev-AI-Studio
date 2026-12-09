import {randomBytes,randomUUID,scrypt as derive,createCipheriv,createDecipheriv,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {gzipSync,gunzipSync} from 'node:zlib';
import {mkdir,readFile,writeFile,lstat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {AppError,required} from './errors.mjs';
import {TeamDatabase} from './team/database.mjs';
import {TeamStudio} from './team/studio.mjs';

const scrypt=promisify(derive),MAGIC=Buffer.from('GDASPK01');
export const MAX_PORTABLE=256*1024*1024;
const digest=b=>createHash('sha256').update(b).digest('hex');
const quote=n=>'"'+n.replaceAll('"','""')+'"';
function password(value){if(typeof value!=='string'||value.length<12||value.length>1024)throw new AppError('Use uma senha de recuperação com pelo menos 12 caracteres.');return value;}
const backupPath=p=>/^attachments\/[0-9a-f-]{36}\.blob$/.test(p)||/^place-backups\/(originals|restored)\/[0-9a-f-]{36}\.(rbxl|rbxlx)$/.test(p);
const scalar=v=>v===null||typeof v==='string'||typeof v==='number'&&Number.isSafeInteger(v);

export async function encodePortable(snapshot,passphrase){
  const plain=Buffer.from(JSON.stringify(snapshot));if(plain.length>MAX_PORTABLE)throw new AppError('O pacote portátil excede 256 MiB.',413);
  const salt=randomBytes(16),iv=randomBytes(12),key=await scrypt(password(passphrase),salt,32,{N:32768,r:8,p:1,maxmem:64*1024*1024});
  try{const cipher=createCipheriv('aes-256-gcm',key,iv),header=Buffer.concat([MAGIC,salt,iv]);cipher.setAAD(header);const result=Buffer.concat([header,cipher.update(gzipSync(plain)),cipher.final(),cipher.getAuthTag()]);if(result.length>MAX_PORTABLE)throw new AppError('O pacote portátil excede 256 MiB.',413);return result;}finally{key.fill(0);plain.fill(0);}
}
export async function decodePortable(bytes,passphrase){
  if(!Buffer.isBuffer(bytes)||bytes.length<53||bytes.length>MAX_PORTABLE||!bytes.subarray(0,8).equals(MAGIC))throw new AppError('Pacote portátil inválido.',400);
  const key=await scrypt(password(passphrase),bytes.subarray(8,24),32,{N:32768,r:8,p:1,maxmem:64*1024*1024});let plain;
  try{const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(24,36));decipher.setAAD(bytes.subarray(0,36));decipher.setAuthTag(bytes.subarray(-16));const compressed=Buffer.concat([decipher.update(bytes.subarray(36,-16)),decipher.final()]);plain=gunzipSync(compressed,{maxOutputLength:MAX_PORTABLE});return JSON.parse(plain);}catch{throw new AppError('Senha incorreta ou pacote alterado. Nenhum jogo foi substituído.',409);}finally{key.fill(0);plain?.fill(0);}
}

// Export data only. Portable archives never carry executable SQL, native sessions or login files.
export function snapshotDatabase(db){
  const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid").all().map(({name})=>{
    const columns=db.prepare('PRAGMA table_info('+quote(name)+')').all().map(c=>c.name);
    const rows=db.prepare('SELECT rowid AS __portable_rowid__,* FROM '+quote(name)).all().map(r=>[r.__portable_rowid__,...columns.map(c=>r[c])]);
    return{name,columns,rows};
  });
  const sequences=db.prepare("SELECT name FROM sqlite_master WHERE name='sqlite_sequence'").get()?db.prepare('SELECT name,seq FROM sqlite_sequence').all():[];
  return{tables,sequences};
}
export function restoreDatabase(owner,snapshot){
  const db=owner.db;
  if(!snapshot||!Array.isArray(snapshot.tables)||snapshot.tables.length>100||!Array.isArray(snapshot.sequences))throw new AppError('Banco portátil inválido.');
  const schema=new Map(db.prepare("SELECT name,sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(t=>[t.name,t]));
  const seen=new Set();let cells=0;
  for(const table of snapshot.tables){
    if(!table||typeof table.name!=='string'||!schema.has(table.name)||seen.has(table.name))throw new AppError('Tabela portátil não reconhecida.');seen.add(table.name);
    const columns=db.prepare('PRAGMA table_info('+quote(table.name)+')').all().map(c=>c.name);
    if(JSON.stringify(columns)!==JSON.stringify(table.columns)||!Array.isArray(table.rows))throw new AppError('Schema portátil incompatível.');
    for(const row of table.rows)if(!Array.isArray(row)||row.length!==columns.length+1||!Number.isSafeInteger(row[0])||row[0]<1||row.some(v=>!scalar(v))||(cells+=row.length)>5000000)throw new AppError('Dados portáteis inválidos.');
  }
  for(const s of snapshot.sequences)if(!s||!schema.get(s.name)?.sql.includes('AUTOINCREMENT')||!Number.isSafeInteger(s.seq)||s.seq<0)throw new AppError('Sequência portátil inválida.');
  db.exec('PRAGMA foreign_keys=OFF');
  try{owner.transaction(()=>{
    for(const t of [...schema.keys()].reverse())db.prepare('DELETE FROM '+quote(t)).run();
    for(const table of snapshot.tables){const columns=['rowid',...table.columns],insert=db.prepare('INSERT INTO '+quote(table.name)+' ('+columns.map(quote).join(',')+') VALUES ('+columns.map(()=>'?').join(',')+')');for(const row of table.rows)insert.run(...row);}
    if(snapshot.sequences.length){db.prepare('DELETE FROM sqlite_sequence').run();for(const s of snapshot.sequences)db.prepare('INSERT INTO sqlite_sequence(name,seq) VALUES (?,?)').run(s.name,s.seq);}
    if(db.prepare('PRAGMA foreign_key_check').all().length)throw new AppError('Referências inválidas no pacote portátil.');
  });}finally{db.exec('PRAGMA foreign_keys=ON');}
}

export async function capturePortable(service,project){
  if(!service.security.databaseEncrypted)throw new AppError('Exporte pelo aplicativo Windows com proteção de dados ativa.',409);
  const snapshot={version:1,project:{name:project.name},created:Date.now(),local:snapshotDatabase(service.store.db),team:service.team.hub?snapshotDatabase(service.team.hub.database.db):null,host:service.team.config?.mode==='host'?{id:service.team.config.credentials.memberId,name:service.team.config.name}:null,files:[],coverage:{nativeLogin:false,remoteCredentials:false,remoteHistory:service.team.config?.mode==='developer'?'Mantido na central; não incluído neste computador.':'Incluído quando presente na central.',playerData:'Somente exports anexados pelo humano; não consulta DataStores automaticamente.'}};
  const links=snapshot.local.tables.find(t=>t.name==='external_sources');if(links){const path=links.columns.indexOf('path')+1,enabled=links.columns.indexOf('enabled')+1;for(const row of links.rows){row[path]='';row[enabled]=0;}}
  const drafts=snapshot.local.tables.find(t=>t.name==='editor_drafts');
  if(drafts){const resource=drafts.columns.indexOf('resource')+1,source=drafts.columns.indexOf('source')+1;for(const row of drafts.rows)row[source]=service.editor.decode(row[resource],row[source]);}
  const ready={backups:service.store.db.prepare('SELECT * FROM place_backups').all(),copies:service.store.db.prepare('SELECT * FROM place_copies').all()};
  for(const row of ready.backups.filter(r=>r.status==='ready')){const bytes=await service.backups.verified(row);snapshot.files.push({path:`place-backups/originals/${row.id}.${row.format}`,hash:digest(bytes),data:bytes.toString('base64')});}
  for(const copy of ready.copies.filter(r=>r.status==='ready')){const row=service.store.db.prepare('SELECT * FROM place_backups WHERE id=?').get(copy.backup);const bytes=await service.backups.verified(row,copy.id);snapshot.files.push({path:`place-backups/restored/${copy.id}.${row.format}`,hash:digest(bytes),data:bytes.toString('base64')});}
  for(const row of service.store.db.prepare("SELECT * FROM attachments WHERE status='ready'").all()){const bytes=await service.attachments.verified(row);snapshot.files.push({path:'attachments/'+row.id+'.blob',hash:digest(bytes),data:bytes.toString('base64')});}
  return snapshot;
}
export async function restorePortable(service,snapshot,{dataDir,secureFiles}){
  if(snapshot?.version!==1||typeof snapshot.project?.name!=='string'||!Array.isArray(snapshot.files)||snapshot.files.length>5000)throw new AppError('Pacote portátil incompatível.');
  required(snapshot.project.name,'Nome do jogo',80);let total=0;const names=new Set(),files=[];
  for(const file of snapshot.files){if(!file||!backupPath(file.path)||names.has(file.path)||typeof file.data!=='string'||!/^[A-Za-z0-9+/]*={0,2}$/.test(file.data))throw new AppError('Arquivo portátil não permitido.');names.add(file.path);const bytes=Buffer.from(file.data,'base64');total+=bytes.length;if(total>MAX_PORTABLE||digest(bytes)!==file.hash)throw new AppError('Integridade do pacote portátil inválida.');files.push({...file,bytes});}
  const backups=snapshot.local?.tables?.find(t=>t.name==='place_backups'),copies=snapshot.local?.tables?.find(t=>t.name==='place_copies');
  const rows=t=>t?.rows.map(r=>Object.fromEntries(t.columns.map((c,i)=>[c,r[i+1]])))??[];
  for(const row of rows(backups).filter(r=>r.status==='ready'))if(!names.has(`place-backups/originals/${row.id}.${row.format}`))throw new AppError('Pacote sem arquivo integral de backup.');
  for(const copy of rows(copies).filter(r=>r.status==='ready')){const row=rows(backups).find(b=>b.id===copy.backup);if(!row||!names.has(`place-backups/restored/${copy.id}.${row.format}`))throw new AppError('Pacote sem cópia restaurada.');}
  for(const row of rows(snapshot.local?.tables?.find(t=>t.name==='attachments')).filter(r=>r.status==='ready')){const file=files.find(f=>f.path==='attachments/'+row.id+'.blob');if(!file||file.hash!==row.hash||file.bytes.length!==row.size)throw new AppError('Pacote sem anexo externo completo e íntegro.');}
  restoreDatabase(service.store,snapshot.local);
  service.store.db.exec("UPDATE external_sources SET path='',enabled=0");
  service.store.db.exec("UPDATE construction_settings SET enabled=0,revision=revision+1");
  const drafts=service.store.db.prepare('SELECT * FROM editor_drafts').all();for(const row of drafts)service.store.db.prepare('UPDATE editor_drafts SET source=? WHERE resource=?').run(service.editor.encode(row.resource,row.source),row.resource);
  service.store.db.exec("DELETE FROM sessions;UPDATE jobs SET status='interrupted',error='Recuperação portátil: tarefa antiga não será repetida.' WHERE status='running';UPDATE write_operations SET status='uncertain',error='Recuperado durante envio; reconciliação obrigatória.' WHERE status='applying'");
  for(const f of files){const path=resolve(dataDir,...f.path.split('/'));await mkdir(resolve(path,'..'),{recursive:true});try{await lstat(path);throw new AppError('O destino já contém um arquivo.',409);}catch(e){if(e.code!=='ENOENT')throw e;}await secureFiles.write(path,f.bytes);}
  if(snapshot.team){
    await mkdir(resolve(dataDir,'team','central'),{recursive:true});const database=new TeamDatabase(resolve(dataDir,'team','central','team.sqlite'),{secureFiles});new TeamStudio(database,service.roblox);database.db.exec('CREATE TABLE IF NOT EXISTS hub_identity(id TEXT PRIMARY KEY)');
    try{restoreDatabase(database,snapshot.team);database.db.exec("DELETE FROM sessions;UPDATE invites SET consumed=1;UPDATE members SET revoked=1,seen=0,boot=NULL;UPDATE tasks SET status='interrupted',error='Recuperação portátil: sessão anterior encerrada.' WHERE status IN ('queued','running','waiting-resource');UPDATE exchanges SET status='failed',error='Sessão anterior encerrada.' WHERE status='running';UPDATE work_queue SET status='canceled' WHERE status!='blocked'");
      if(snapshot.host){const host=database.db.prepare('SELECT * FROM members WHERE id=?').get(snapshot.host.id);if(!host)throw new AppError('Identidade da central ausente.');const humanToken=randomBytes(32).toString('hex'),workerToken=randomBytes(32).toString('hex');database.db.prepare('UPDATE members SET revoked=0,human_hash=?,worker_hash=? WHERE id=?').run(digest(humanToken),digest(workerToken),host.id);const credentials={memberId:host.id,name:host.name,humanToken,workerToken};await secureFiles.write(resolve(dataDir,'team','connection.json'),JSON.stringify({mode:'host',name:host.name,port:0,origin:'http://127.0.0.1:0',credentials}));}
    }finally{database.close();}
  }
  await service.backups.initialize();
  service.store.event('initial','project.portable-import',{created:snapshot.created,nativeLoginCopied:false,teamCredentialsRotated:true});
  return{name:snapshot.project.name,files:files.length,coverage:snapshot.coverage};
}
