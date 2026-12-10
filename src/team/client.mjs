import {AppError} from '../errors.mjs';
export function teamOrigin(value){
  let url;try{url=new URL(value);}catch{throw new AppError('Endereço da central inválido.');}
  if(url.username||url.password||url.search||url.hash||!['','/'].includes(url.pathname))throw new AppError('Informe somente a origem da central, sem senha, caminho ou parâmetros.');
  const loopback=['127.0.0.1','localhost','[::1]'].includes(url.hostname);
  if(url.protocol!=='https:'&&!(url.protocol==='http:'&&loopback))throw new AppError('Conexões entre computadores exigem HTTPS. HTTP só é permitido em loopback para testes locais.');
  return url.origin;
}
export class TeamClient{
  constructor({origin,humanToken,workerToken,boot,signal}={}){this.origin=teamOrigin(origin);this.humanToken=humanToken;this.workerToken=workerToken;this.boot=boot;this.signal=signal;}
  async request(path,{body,worker=false,token,signal,timeout=180000}={}){
    const signals=[signal,this.signal,AbortSignal.timeout(timeout)].filter(Boolean);
    const response=await fetch(this.origin+'/team/v1'+path,{method:body===undefined?'GET':'POST',headers:{...(token||this[worker?'workerToken':'humanToken']?{Authorization:`Bearer ${token??this[worker?'workerToken':'humanToken']}`}:{}) ,...(worker&&this.boot?{'X-GameDev-Boot':this.boot}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.any(signals),redirect:'error'});
    const data=await response.json();if(!response.ok)throw new AppError(data.error??`Central respondeu ${response.status}.`,response.status);return data;
  }
  async join(invite,name){return this.request('/join',{body:{invite,name}});}
  async chat(conversation,text,requestId,images=[]){if(images.length){const health=await this.request('/health');if(health.capabilities?.chatImages!==1)throw new AppError('Atualize o aplicativo da central para a versão 0.18 ou mais recente antes de enviar imagens. Seus anexos não foram descartados.',409);}return this.request('/chat',{body:{conversation,text,requestId,images}});}
  state(){return this.request('/state');}
  messages(conversation){return this.request('/messages?conversation='+encodeURIComponent(conversation));}
}
