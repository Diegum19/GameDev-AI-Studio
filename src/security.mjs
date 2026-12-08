import {createCipheriv,createDecipheriv,randomBytes,randomUUID} from 'node:crypto';
import {readFile,writeFile,rename,mkdir,lstat,open,unlink} from 'node:fs/promises';
import {relative,resolve,sep,isAbsolute} from 'node:path';
import {AppError} from './errors.mjs';
const magic=Buffer.from('GDASENC1');
// A chave de cada jogo é protegida pelo armazenamento seguro do sistema operacional.
export class SecureFiles {
 constructor(root,key){if(!Buffer.isBuffer(key)||key.length!==32)throw new Error('Chave inválida.');this.root=resolve(root);this.key=key;}
 context(file){const name=relative(this.root,resolve(file));if(!name||isAbsolute(name)||name.startsWith('..'+sep)||name==='..'||resolve(file)===this.root)throw new AppError('Arquivo fora do espaço do jogo.',403);return Buffer.from(name.replaceAll('\\','/'));}
 encode(file,bytes){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',this.key,iv);cipher.setAAD(this.context(file));return Buffer.concat([magic,iv,cipher.update(bytes),cipher.final(),cipher.getAuthTag()]);}
 decode(file,bytes){if(!bytes.subarray(0,8).equals(magic)||bytes.length<36)throw new AppError('Arquivo protegido inválido. Preserve o perfil para recuperação.',409);try{const cipher=createDecipheriv('aes-256-gcm',this.key,bytes.subarray(8,20));cipher.setAAD(this.context(file));cipher.setAuthTag(bytes.subarray(-16));return Buffer.concat([cipher.update(bytes.subarray(20,-16)),cipher.final()]);}catch{throw new AppError('Não foi possível autenticar o arquivo protegido.',409);}}
 async read(file){return this.decode(file,await readFile(file));}
 async write(file,bytes){this.context(file);const temp=file+'.'+randomUUID()+'.tmp',handle=await open(temp,'wx',0o600);try{await handle.writeFile(this.encode(file,Buffer.from(bytes)));await handle.sync();}finally{await handle.close();}try{await rename(temp,file);}finally{await unlink(temp).catch(e=>{if(e.code!=='ENOENT')throw e;});}}
 async upgrade(file,validate=()=>{}){const stat=await lstat(file);if(!stat.isFile()||stat.isSymbolicLink())throw new AppError('Arquivo protegido não pode ser link.',409);const bytes=await readFile(file);if(bytes.subarray(0,8).equals(magic)){validate(this.decode(file,bytes));return;}validate(bytes);await this.write(file,bytes);}
 static async open(root,protector){
  await mkdir(root,{recursive:true});
  if(!protector||!(await (protector.isAsyncEncryptionAvailable?.()??protector.isEncryptionAvailable())))throw new AppError('Proteção de dados do Windows indisponível. Nenhum perfil foi aberto.',503);
  const file=resolve(root,'profile-key.bin');let key;
  try{
   if((await lstat(file)).isSymbolicLink())throw new Error('Link de chave não permitido.');
   const encoded=await readFile(file),decoded=await (protector.decryptStringAsync?.(encoded)??protector.decryptString(encoded));
   const plain=typeof decoded==='string'?decoded:decoded.result;
   if(typeof plain!=='string'||!/^[A-Za-z0-9+/]{43}=$/.test(plain))throw new Error('Chave inválida.');key=Buffer.from(plain,'base64');
   if(decoded.shouldReEncrypt){const next=await protector.encryptStringAsync(plain);const temp=file+'.'+randomUUID()+'.tmp';await writeFile(temp,next,{flag:'wx',mode:0o600});await rename(temp,file);}
  }catch(e){
   if(e.code!=='ENOENT')throw new AppError('Este perfil pertence a outro usuário do Windows ou sua chave está indisponível. Preserve os arquivos.',409);
   key=randomBytes(32);const encoded=await (protector.encryptStringAsync?.(key.toString('base64'))??protector.encryptString(key.toString('base64'))),handle=await open(file,'wx',0o600);
   try{await handle.writeFile(encoded);await handle.sync();}finally{await handle.close();}
  }
  return new SecureFiles(root,key);
 }
}
