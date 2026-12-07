// Importa somente objetos recebidos do conector e verificados pelo SHA original.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const commits=JSON.parse(readFileSync('.local/git-commits.json','utf8'));
const git=(args,input)=>execFileSync('git',args,{input,encoding:'utf8'}).trim();
const initialBlob=git(['hash-object','-w','--stdin'],'# GameDev-AI-Studio');
const initialTree=Buffer.concat([Buffer.from('100644 README.md\0'),Buffer.from(initialBlob,'hex')]);
if(git(['hash-object','-t','tree','-w','--stdin'],initialTree)!==commits[0].tree.sha)throw new Error('Árvore inicial divergente.');
for(const commit of commits){
  const candidates=[];
  if(commit.verification.payload && commit.verification.signature){
    const pos=commit.verification.payload.indexOf('\n\n');
    const head=commit.verification.payload.slice(0,pos),body=commit.verification.payload.slice(pos+2);
    for(const sig of [commit.verification.signature.trimEnd(),commit.verification.signature])
      for(const end of ['','\n'])candidates.push(head+'\ngpgsig '+sig.replaceAll('\n','\n ')+'\n\n'+body+end);
  }else{
    for(const zone of ['+0000','-0300'])for(const end of ['','\n']){
      const person=p=>`${p.name} <${p.email}> ${Math.floor(new Date(p.date).getTime()/1000)} ${zone}`;
      candidates.push(`tree ${commit.tree.sha}\n${commit.parents.map(p=>`parent ${p.sha}\n`).join('')}author ${person(commit.author)}\ncommitter ${person(commit.committer)}\n\n${commit.message}${end}`);
    }
  }
  const raw=candidates.find(c=>git(['hash-object','-t','commit','--stdin'],c)===commit.sha);
  if(!raw)throw new Error(`Não foi possível reproduzir o objeto ${commit.sha}; nenhuma referência alterada.`);
  git(['hash-object','-t','commit','-w','--stdin'],raw);
}
const latest=commits.at(-1),old=git(['rev-parse','HEAD']);
if(git(['rev-parse','HEAD^{tree}'])!==latest.tree.sha)throw new Error('Árvore local mudou; nenhuma referência alterada.');
git(['branch','local-foundation',old]);
git(['update-ref','refs/heads/main',latest.sha,old]);
git(['update-ref','refs/remotes/origin/main',latest.sha]);
git(['branch','--set-upstream-to','origin/main','main']);
console.log('Histórico local alinhado ao GitHub. Snapshot anterior preservado em local-foundation.');
