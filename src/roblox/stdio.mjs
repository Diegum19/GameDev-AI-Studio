import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {existsSync} from 'node:fs';
import {join} from 'node:path';

export class McpClient {
  constructor({command,args=[],env=process.env,timeout=30000}={}){this.launch={command,args,env};this.timeout=timeout;this.id=0;this.pending=new Map();}
  async start(){
    if(this.starting)return this.starting;
    this.starting=(async()=>{
      this.child=spawn(this.launch.command,this.launch.args,{env:this.launch.env,stdio:['pipe','pipe','pipe'],windowsHide:true});
      this.child.stderr.on('data',()=>{});
      this.child.once('error',e=>this.fail(new Error(`MCP indisponível: ${e.message}`)));
      this.child.once('exit',()=>{this.fail(new Error('Conexão MCP encerrada.'));this.starting=null;});
      createInterface({input:this.child.stdout}).on('line',line=>{
        let msg;try{msg=JSON.parse(line);}catch{return;}
        const p=this.pending.get(msg.id);if(!p)return;
        this.pending.delete(msg.id);clearTimeout(p.timer);
        if(msg.error)p.reject(new Error(msg.error.message));else p.resolve(msg.result);
      });
      const result=await this.request('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'GameDev-AI-Studio-Gateway',version:'0.11.0'}});
      if(!result?.protocolVersion)throw new Error('Handshake MCP inválido.');
      this.child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
      return result;
    })().catch(e=>{this.close();throw e;});
    return this.starting;
  }
  request(method,params){
    return new Promise((resolve,reject)=>{
      const id=++this.id;
      const timer=setTimeout(()=>{this.pending.delete(id);reject(new Error(`Timeout MCP em ${method}; resultado remoto pode ser incerto.`));},this.timeout);
      this.pending.set(id,{resolve,reject,timer});
      this.child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n',e=>{if(e){clearTimeout(timer);this.pending.delete(id);reject(e);}});
    });
  }
  async call(name,args){await this.start();const result=await this.request('tools/call',{name,arguments:args});if(result?.isError)throw new Error(result.content?.filter(c=>c.type==='text').map(c=>c.text).join('\n')||'Falha na ferramenta Roblox.');return result;}
  fail(error){for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(error);}this.pending.clear();}
  close(){this.child?.stdin.end();this.child?.kill();this.fail(new Error('MCP encerrado.'));this.starting=null;}
}
export function officialRobloxClient(){
  if(process.platform!=='win32')throw new Error('Esta integração Roblox está preparada para Windows.');
  const launcher=join(process.env.LOCALAPPDATA??'','Roblox','mcp.bat');
  if(!existsSync(launcher))throw new Error('MCP oficial não encontrado. Habilite o servidor MCP no Roblox Studio.');
  // Caminho oficial fixo; nenhum comando vindo do agente ou da interface é executado.
  return new McpClient({command:process.env.ComSpec||'cmd.exe',args:['/d','/c',launcher]});
}
export function mcpJson(result){
  if(result?.structuredContent)return result.structuredContent;
  for(const c of result?.content??[]){if(c.type!=='text')continue;try{return JSON.parse(c.text);}catch{}}
  throw new Error('Resposta JSON do Studio não reconhecida.');
}
