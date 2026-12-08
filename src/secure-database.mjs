import {DatabaseSync} from 'node:sqlite';
import {existsSync,readFileSync,openSync,writeSync,fsyncSync,closeSync,renameSync,truncateSync,lstatSync} from 'node:fs';
import {serialize,deserialize} from 'node:v8';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {createHash,randomUUID} from 'node:crypto';
import {AppError} from './errors.mjs';
const magic=Buffer.from('GDASDB01'),MAX_FRAME=256*1024*1024;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const quote=name=>'"'+name.replaceAll('"','""')+'"';

// SQLite em memória. Somente lotes autenticados e confirmados por fsync chegam ao disco.
// O journal de despacho do gateway é confirmado aqui antes de qualquer escrita remota.
export class SecureDatabase {
 #db;#lock;#secure;#file;#seq=0;#previous='';#transaction=null;#poisoned=false;#closed=false;
 constructor(path,secureFiles){
  this.#file=path+'.secure';this.#secure=secureFiles;this.#db=new DatabaseSync(':memory:');
  try{
   // O SQLite mantém o lock de processo no SO; uma queda o libera sem apagar arquivos.
   this.#lock=new DatabaseSync(path+'.lock.sqlite');this.#lock.exec('PRAGMA busy_timeout=1000;CREATE TABLE IF NOT EXISTS process_lock(id INTEGER PRIMARY KEY);BEGIN EXCLUSIVE');
   if(existsSync(this.#file))this.#replay();
   else{
    let commands=[];
    if(existsSync(path)){
     if(lstatSync(path).isSymbolicLink())throw new Error('Banco não pode ser link.');
     if(!readFileSync(path).subarray(0,16).equals(Buffer.from('SQLite format 3\0')))throw new Error('Banco legado protegido sem journal. Preserve o perfil.');
     const original=new DatabaseSync(path,{readOnly:true});try{commands=this.#dump(original);}finally{original.close();}
    }
    this.#execute(commands);const record=this.#frame(commands),temp=this.#file+'.'+randomUUID()+'.tmp';
    this.#writeFresh(temp,Buffer.concat([magic,record]));renameSync(temp,this.#file);
   }
   // As cópias de migração também ficam criptografadas. Nunca removemos o único exemplar.
   for(const file of [path,path+'-wal',path+'-shm'])if(existsSync(file)){
    if(lstatSync(file).isSymbolicLink())throw new Error('Banco não pode ser link.');
    const bytes=readFileSync(file);if(bytes.subarray(0,8).equals(Buffer.from('GDASENC1'))){this.#secure.decode(file,bytes);continue;}
    const temp=file+'.'+randomUUID()+'.tmp';this.#writeFresh(temp,this.#secure.encode(file,bytes));renameSync(temp,file);
   }
  }catch(e){this.#db.close();this.#lock?.close();throw new AppError('Não foi possível abrir o banco protegido. '+e.message,409);}
 }
 #writeFresh(file,bytes){const fd=openSync(file,'wx',0o600);try{let at=0;while(at<bytes.length)at+=writeSync(fd,bytes,at,bytes.length-at);fsyncSync(fd);}finally{closeSync(fd);}}
 #dump(db){
  const objects=db.prepare("SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY rowid").all();
  const commands=[{sql:'PRAGMA foreign_keys=OFF',exec:true}];
  for(const table of objects.filter(o=>o.type==='table')){
   commands.push({sql:table.sql,exec:true});
   const columns=db.prepare('PRAGMA table_info('+quote(table.name)+')').all().map(c=>c.name),rowid=!/WITHOUT\s+ROWID/i.test(table.sql);
   const selected=rowid?['rowid',...columns]:columns;
   const rows=db.prepare('SELECT '+(rowid?'rowid AS __gdas_migration_rowid__,':'')+columns.map(quote).join(',')+' FROM '+quote(table.name)).all();
   for(const row of rows)commands.push({sql:'INSERT INTO '+quote(table.name)+' ('+selected.map(quote).join(',')+') VALUES ('+selected.map(()=>'?').join(',')+')',args:selected.map((c,i)=>rowid&&i===0?row.__gdas_migration_rowid__:row[c])});
  }
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='sqlite_sequence'").get()){commands.push({sql:'DELETE FROM sqlite_sequence',args:[]});for(const row of db.prepare('SELECT * FROM sqlite_sequence').all())commands.push({sql:'INSERT INTO sqlite_sequence(name,seq) VALUES (?,?)',args:[row.name,row.seq]});}
  for(const o of objects.filter(o=>o.type!=='table'))commands.push({sql:o.sql,exec:true});commands.push({sql:'PRAGMA foreign_keys=ON',exec:true});return commands;
 }
 #execute(commands){for(const c of commands){if(c.exec)this.#db.exec(c.sql);else this.#db.prepare(c.sql).run(...c.args);}if(this.#db.prepare('PRAGMA foreign_key_check').all().length)throw new Error('Integridade referencial inválida.');}
 #frame(commands){const seq=this.#seq+1,payload=deflateRawSync(serialize({seq,previous:this.#previous,commands})),encrypted=this.#secure.encode(this.#file+'.'+seq,payload);if(encrypted.length>MAX_FRAME)throw new Error('Lote protegido excede o limite.');const length=Buffer.alloc(4);length.writeUInt32BE(encrypted.length);this.#seq=seq;this.#previous=hash(encrypted);return Buffer.concat([length,encrypted]);}
 #replay(){
  if(lstatSync(this.#file).isSymbolicLink())throw new Error('Journal não pode ser link.');
  const bytes=readFileSync(this.#file);if(!bytes.subarray(0,8).equals(magic))throw new Error('Cabeçalho do journal inválido.');let at=8,valid=8;
  while(at<bytes.length){if(bytes.length-at<4)break;const length=bytes.readUInt32BE(at);if(length<36||length>MAX_FRAME)throw new Error('Tamanho de lote inválido.');if(bytes.length-at-4<length)break;const encrypted=bytes.subarray(at+4,at+4+length),plain=this.#secure.decode(this.#file+'.'+(this.#seq+1),encrypted),record=deserialize(inflateRawSync(plain,{maxOutputLength:512*1024*1024}));if(record.seq!==this.#seq+1||record.previous!==this.#previous||!Array.isArray(record.commands))throw new Error('Sequência do journal inválida.');this.#execute(record.commands);this.#seq=record.seq;this.#previous=hash(encrypted);at+=4+length;valid=at;}
  if(!this.#seq)throw new Error('Journal inicial incompleto.');
  // Uma cauda incompleta nunca foi confirmada. Lotes completos corrompidos bloqueiam a abertura.
  if(valid!==bytes.length){truncateSync(this.#file,valid);const fd=openSync(this.#file,'r+');try{fsyncSync(fd);}finally{closeSync(fd);}}
 }
 #assert(){if(this.#closed||this.#poisoned)throw new AppError('Banco protegido indisponível. Feche e reabra o aplicativo; nenhuma escrita deve ser reenviada.',503);}
 #persist(commands){try{const record=this.#frame(commands),fd=openSync(this.#file,'a');try{let at=0;while(at<record.length)at+=writeSync(fd,record,at,record.length-at);fsyncSync(fd);}finally{closeSync(fd);}if(this.#seq%1000===0||lstatSync(this.#file).size>64*1024*1024)this.#checkpoint();}catch(e){this.#poisoned=true;throw new AppError('Não foi possível confirmar a persistência do banco protegido. Reabra o aplicativo.',503);}}
 #checkpoint(){const commands=this.#dump(this.#db),temp=this.#file+'.'+randomUUID()+'.tmp';this.#seq=0;this.#previous='';const frame=this.#frame(commands);this.#writeFresh(temp,Buffer.concat([magic,frame]));renameSync(temp,this.#file);}
 exec(sql){
  this.#assert();const command=sql.trim().replace(/;$/,'').toUpperCase();
  if(/^BEGIN(?: IMMEDIATE| DEFERRED| EXCLUSIVE)?$/.test(command)){this.#db.exec(sql);this.#transaction=[];return;}
  if(command==='ROLLBACK'){this.#db.exec(sql);this.#transaction=null;return;}
  if(command==='COMMIT'){this.#db.exec(sql);const commands=this.#transaction;this.#transaction=null;this.#persist(commands);return;}
  this.#db.exec(sql);const c={sql,exec:true};if(this.#transaction)this.#transaction.push(c);else this.#persist([c]);
 }
 prepare(sql){this.#assert();const stmt=this.#db.prepare(sql),self=this;return{
  run(...args){self.#assert();const result=stmt.run(...args),c={sql,args:structuredClone(args)};if(self.#transaction)self.#transaction.push(c);else self.#persist([c]);return result;},
  get(...args){self.#assert();if(!/^\s*(SELECT|PRAGMA)\b/i.test(sql))throw new Error('Leitura SQL não permitida.');return stmt.get(...args);},
  all(...args){self.#assert();if(!/^\s*(SELECT|PRAGMA)\b/i.test(sql))throw new Error('Leitura SQL não permitida.');return stmt.all(...args);}
 };}
 close(){if(!this.#closed){this.#closed=true;this.#db.close();this.#lock.close();}}
}
