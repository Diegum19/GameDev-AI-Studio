import {resolve} from 'node:path';
import {unlink} from 'node:fs/promises';
import {AppError} from '../errors.mjs';
export class ProviderCredentials {
 constructor({dataDir,secureFiles}){this.file=resolve(dataDir,'provider-credentials.json');this.secureFiles=secureFiles;}
 async key(){if(!this.secureFiles)return null;try{const v=JSON.parse(await this.secureFiles.read(this.file));return typeof v.gemini==='string'?v.gemini:null;}catch(e){if(e.code==='ENOENT')return null;throw new AppError('A credencial Gemini protegida está indisponível.',409);}}
 async save(key){if(!this.secureFiles)throw new AppError('Guarde a chave pelo aplicativo Windows com proteção de dados ativa.',409);if(typeof key!=='string'||!/^[A-Za-z0-9_-]{20,256}$/.test(key))throw new AppError('Chave Gemini inválida.');await this.secureFiles.write(this.file,JSON.stringify({gemini:key}));}
 async clear(){await unlink(this.file).catch(e=>{if(e.code!=='ENOENT')throw e;});}
 async state(){return{geminiConfigured:!!await this.key(),protected:!!this.secureFiles};}
}
