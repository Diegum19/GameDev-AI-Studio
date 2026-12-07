// Exportação explícita somente dos arquivos já revisados no índice Git.
import {execFileSync} from 'node:child_process';
const paths=execFileSync('git',process.argv.includes('--changed')?['diff','--cached','--name-only','--diff-filter=ACMR','-z']:['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const selected=paths.slice(Number(process.argv[2]??0),Number(process.argv[3]??paths.length));
const files=selected.map(path=>({path,mode:'100644',type:'blob',content:execFileSync('git',['show',`:${path}`],{encoding:'utf8',maxBuffer:2*1024*1024})}));
if(files.some(f=>/^(\.local|\.research|node_modules|dist)\//.test(f.path)))throw new Error('Arquivo privado ou artefato no índice.');
// ASCII no transporte evita cortar caracteres UTF-8 entre chunks de saída do shell.
process.stdout.write(JSON.stringify(files).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')));
