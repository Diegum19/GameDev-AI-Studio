// Exportação explícita somente dos arquivos já revisados no índice Git.
import {execFileSync} from 'node:child_process';
const paths=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const files=paths.map(path=>({path,mode:'100644',type:'blob',content:execFileSync('git',['show',`:${path}`],{encoding:'utf8',maxBuffer:2*1024*1024})}));
if(files.some(f=>/^(\.local|\.research|node_modules|dist)\//.test(f.path)))throw new Error('Arquivo privado ou artefato no índice.');
process.stdout.write(JSON.stringify(files));
