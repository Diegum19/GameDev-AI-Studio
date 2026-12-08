import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
export async function readState(file,secureFiles){try{return JSON.parse(secureFiles?await secureFiles.read(file):await readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
export async function writeState(file,value,secureFiles){await mkdir(dirname(file),{recursive:true});const data=JSON.stringify(value);if(secureFiles)return secureFiles.write(file,data);await writeFile(file+'.tmp',data,{mode:0o600});await rename(file+'.tmp',file);}
