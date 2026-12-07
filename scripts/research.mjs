import { mkdir, writeFile, readdir, readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const exec = promisify(execFile);
const repos = ['pingdotgg/t3code','sandbox-quantum/switch','get-concord-ai/concord-mcp','Dimillian/CodexMonitor','rainyflash/agent-room','openagents-org/openagents','prakrititz/relayBrain','zetbrush/multiagents','theflock-labs/flock-code','LevDomasnih/coordinaut','open-mercato/cezar','vincentkoc/multicodex','openai/codex'];
await mkdir('.research', { recursive: true });
const results = [];
for (let start=0; start<repos.length; start+=3) {
  await Promise.all(repos.slice(start,start+3).map(async repo => {
    const directory = `.research/${repo.replace('/','--')}`;
    try {
      await exec('git', ['clone','--depth','1','--filter=blob:none',`https://github.com/${repo}.git`,directory], {timeout:180000,maxBuffer:1024*1024,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}});
      const {stdout:commit} = await exec('git',['rev-parse','HEAD'],{cwd:directory});
      const files=await readdir(directory);
      const evidence={repo,commit:commit.trim(),directory,root:files,licenses:{}};
      for(const f of files.filter(f=>/^(license|copying|notice)/i.test(f))) {
        try{evidence.licenses[f]=(await readFile(`${directory}/${f}`,'utf8')).slice(0,18000);}catch{}
      }
      results.push(evidence); process.stdout.write(`${repo}: ${evidence.commit}\n`);
    } catch(error) {results.push({repo,error:error.message});process.stdout.write(`${repo}: unavailable\n`);}
    await writeFile('.research/inventory.json',JSON.stringify(results,null,2));
  }));
}
