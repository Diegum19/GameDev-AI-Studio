import {mkdir,open,readFile,lstat} from 'node:fs/promises';
import {join,basename} from 'node:path';import {createHash} from 'node:crypto';import {TextDecoder} from 'node:util';import {AppError} from './errors.mjs';
export const MAX_PLACE_BYTES=128*1024*1024;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const validId=id=>typeof id==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id);
const requireId=id=>{if(!validId(id))throw new AppError('Identificador de backup inválido.');return id;};
export function validatePlace(bytes,name){
 if(!Buffer.isBuffer(bytes)||bytes.length<20||bytes.length>MAX_PLACE_BYTES)throw new AppError('Arquivo fora do limite de 128 MiB.');
 if(typeof name!=='string'||name.length>240||/[\x00-\x1f\x7f]/.test(name))throw new AppError('Nome de arquivo inválido.');
 name=basename(name.replaceAll('\\','/'));const format=name.toLowerCase().endsWith('.rbxlx')?'rbxlx':name.toLowerCase().endsWith('.rbxl')?'rbxl':null;
 if(!format)throw new AppError('Escolha um arquivo de lugar .rbxl ou .rbxlx.');
 if(format==='rbxl'){if(bytes.length<32||!bytes.subarray(0,14).equals(Buffer.from('3c726f626c6f782189ff0d0a1a0a','hex')))throw new AppError('Cabeçalho binário Roblox não reconhecido.');}
 else{let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{throw new AppError('XML não está em UTF-8 válido.');}const markup=text.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g,'');if(/<!DOCTYPE|<!ENTITY/i.test(markup)||!/^\s*(?:<\?xml[^?]*\?>\s*)?<roblox\b[^>]*>[\s\S]*<\/roblox>\s*$/.test(text))throw new AppError('Arquivo XML de lugar não reconhecido.');}
 return{name,format,hash:hash(bytes),size:bytes.length};
}

// Guarda o arquivo inteiro, sem interpretar ou executar seu conteúdo. Nada é publicado.
export class PlaceBackups{
 constructor(store,dataDir,secureFiles){this.store=store;this.root=join(dataDir,'place-backups');this.secureFiles=secureFiles;this.pending=new Map();this.closing=false;
  store.db.exec(`CREATE TABLE IF NOT EXISTS place_backups(id TEXT PRIMARY KEY,name TEXT NOT NULL,format TEXT NOT NULL,hash TEXT NOT NULL,size INTEGER NOT NULL,created INTEGER NOT NULL,status TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS place_copies(id TEXT PRIMARY KEY,backup TEXT NOT NULL REFERENCES place_backups(id),created INTEGER NOT NULL,status TEXT NOT NULL);`);
 }
 async initialize(){await mkdir(join(this.root,'originals'),{recursive:true});await mkdir(join(this.root,'restored'),{recursive:true});for(const dir of [this.root,join(this.root,'originals'),join(this.root,'restored')])if((await lstat(dir)).isSymbolicLink())throw new AppError('Pasta de backup não pode ser um link.',409);if(this.secureFiles){const rows=this.store.db.prepare("SELECT * FROM place_backups WHERE status='ready'").all();for(const row of rows){const check=b=>{if(b.length!==row.size||hash(b)!==row.hash)throw new AppError('Integridade da migração de backup falhou.',409);};await this.secureFiles.upgrade(this.file(row.id,row.format),check);for(const copy of this.store.db.prepare("SELECT id FROM place_copies WHERE backup=? AND status='ready'").all(row.id))await this.secureFiles.upgrade(this.file(copy.id,row.format,true),check);}}this.store.db.exec("UPDATE place_backups SET status='incomplete' WHERE status='writing';UPDATE place_copies SET status='incomplete' WHERE status='writing'");}
 file(id,format,copy=false){requireId(id);if(!['rbxl','rbxlx'].includes(format))throw new AppError('Formato de backup inválido.',409);return join(this.root,copy?'restored':'originals',id+'.'+format);}
 list(){return{backups:this.store.db.prepare('SELECT rowid AS version,* FROM place_backups ORDER BY created DESC,rowid DESC LIMIT 100').all(),copies:this.store.db.prepare('SELECT c.*,b.rowid AS version,b.name,b.format,b.hash,b.size FROM place_copies c JOIN place_backups b ON b.id=c.backup ORDER BY c.created DESC,c.rowid DESC LIMIT 30').all(),coverage:'Arquivo salvo do lugar; não inclui dados de jogadores, outros lugares ou arquivos externos referenciados.',maxBytes:MAX_PLACE_BYTES};}
 async run(key,signature,fn){if(this.closing)throw new AppError('Backups encerrando.',503);const pending=this.pending.get(key);if(pending){if(pending.signature!==signature)throw new AppError('Identificador já usado para outro arquivo.',409);return pending.promise;}const promise=fn();this.pending.set(key,{signature,promise});try{return await promise;}finally{this.pending.delete(key);}}
 async verified(row,copyId){if(row.status!=='ready')throw new AppError('Arquivo incompleto; não pode ser restaurado.',409);const file=this.file(copyId??row.id,row.format,!!copyId),stat=await lstat(file).catch(()=>null);if(!stat?.isFile()||stat.isSymbolicLink()||stat.size!==row.size+(this.secureFiles?36:0)||stat.size>MAX_PLACE_BYTES+36)throw new AppError('Arquivo de backup ausente ou alterado.',409);const bytes=this.secureFiles?await this.secureFiles.read(file):await readFile(file);if(bytes.length!==row.size||hash(bytes)!==row.hash)throw new AppError('Integridade do backup falhou. Nenhuma restauração foi feita.',409);return bytes;}
 async writeFresh(file,bytes){const expected=hash(bytes),length=bytes.length,encoded=this.secureFiles?this.secureFiles.encode(file,bytes):bytes,handle=await open(file,'wx',0o600);try{await handle.writeFile(encoded);await handle.sync();}finally{await handle.close();}const stored=this.secureFiles?await this.secureFiles.read(file):await readFile(file);if(stored.length!==length||hash(stored)!==expected)throw new AppError('A cópia não foi confirmada; arquivo permanece bloqueado.',409);}
 async import({id,name,bytes}){requireId(id);const meta=validatePlace(bytes,name);return this.run('import:'+id,JSON.stringify(meta),async()=>{
   const old=this.store.db.prepare('SELECT * FROM place_backups WHERE id=?').get(id);if(old){if(old.name!==meta.name||old.hash!==meta.hash||old.format!==meta.format||old.size!==meta.size)throw new AppError('Identificador já usado para outro arquivo.',409);if(old.status!=='ready')throw new AppError('Solicitação incompleta. Selecione novamente o arquivo para guardar uma nova versão.',409);await this.verified(old);return old;}
   const row={id,...meta,created:this.store.clock(),status:'writing'};this.store.db.prepare('INSERT INTO place_backups VALUES (?,?,?,?,?,?,?)').run(id,row.name,row.format,row.hash,row.size,row.created,row.status);
   try{await this.writeFresh(this.file(id,row.format),bytes);this.store.transaction(()=>{this.store.db.prepare("UPDATE place_backups SET status='ready' WHERE id=?").run(id);this.store.event('initial','backup.created',{id,hash:row.hash,size:row.size});});return{...row,status:'ready'};}
   catch(e){this.store.db.prepare("UPDATE place_backups SET status='incomplete' WHERE id=?").run(id);throw new AppError(e.status?e.message:'Não foi possível guardar o backup. Nenhum arquivo existente foi substituído.',e.status??500);}
 });}
 async restoreCopy({id,requestId}){requireId(id);requireId(requestId);return this.run('copy:'+requestId,id,async()=>{
   const row=this.store.db.prepare('SELECT * FROM place_backups WHERE id=?').get(id);if(!row)throw new AppError('Backup não encontrado.',404);const bytes=await this.verified(row),old=this.store.db.prepare('SELECT * FROM place_copies WHERE id=?').get(requestId);
   if(old){if(old.backup!==id)throw new AppError('Identificador da cópia já utilizado.',409);if(old.status!=='ready')throw new AppError('Cópia incompleta; escolha uma nova solicitação.',409);await this.verified(row,requestId);return{...old,name:row.name,format:row.format,hash:row.hash,size:row.size};}
   const created=this.store.clock();this.store.db.prepare('INSERT INTO place_copies VALUES (?,?,?,?)').run(requestId,id,created,'writing');
   try{await this.writeFresh(this.file(requestId,row.format,true),bytes);this.store.transaction(()=>{this.store.db.prepare("UPDATE place_copies SET status='ready' WHERE id=?").run(requestId);this.store.event('initial','backup.restored-copy',{backup:id,copy:requestId,hash:row.hash});});return{id:requestId,backup:id,created,status:'ready',name:row.name,format:row.format,hash:row.hash,size:row.size};}
   catch(e){this.store.db.prepare("UPDATE place_copies SET status='incomplete' WHERE id=?").run(requestId);throw new AppError(e.status?e.message:'Não foi possível gerar a cópia. O original foi preservado.',e.status??500);}
 });}
 async download(id){requireId(id);const row=this.store.db.prepare('SELECT b.*,c.status AS copyStatus FROM place_copies c JOIN place_backups b ON b.id=c.backup WHERE c.id=?').get(id);if(!row)throw new AppError('Cópia não encontrada.',404);if(row.copyStatus!=='ready')throw new AppError('Cópia incompleta.',409);return{bytes:await this.verified(row,id),format:row.format};}
 async close(){this.closing=true;await Promise.allSettled([...this.pending.values()].map(p=>p.promise));}
}
