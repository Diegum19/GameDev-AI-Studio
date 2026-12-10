import {AppError} from '../errors.mjs';
import {validToolArgs} from '../guard-mcp.mjs';

// The provider receives tool schemas/results, never the gateway's bearer token.
export class GuardClient {
 constructor(gateway,{fetcher=fetch}={}){this.gateway=gateway;this.fetcher=fetcher;this.nextId=0;}
 async rpc(method,params,signal){
  if(!this.gateway)throw new AppError('Gateway guardado indisponível.',409);
  const origin=new URL(this.gateway.origin);if(origin.protocol!=='http:'||origin.hostname!=='127.0.0.1'||origin.username||origin.password||origin.pathname!=='/')throw new AppError('Gateway precisa ser local.',403);
  const id=++this.nextId;
  const r=await this.fetcher(origin.origin+'/mcp',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+this.gateway.token,'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id,method,params}),signal:signal??AbortSignal.timeout(180000)});
  if(!r.ok)throw new AppError('O gateway guardado recusou esta sessão.',409);
  const m=await r.json();if(m.id!==id||m.error||!m.result)throw new AppError('Resposta inválida do gateway guardado.',502);return m.result;
 }
 async inventory(){if(!this.gateway)return[];const r=await this.rpc('tools/list',{});const names=r.tools?.map(t=>t.name);if(!Array.isArray(names)||new Set(names).size!==names.length||names.length!==this.gateway.tools.length||names.some(n=>!this.gateway.tools.includes(n))||r.nextCursor)throw new AppError('Inventário guardado incompatível.',502);this.tools=r.tools;return r.tools;}
 async call(name,args,signal){const tool=this.tools?.find(t=>t.name===name);if(!validToolArgs(tool,args))throw new AppError('Ferramenta ou argumentos não permitidos para esta IA.',403);return this.rpc('tools/call',{name,arguments:args},signal);}
}
