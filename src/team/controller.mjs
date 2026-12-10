import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {startTeamHub} from './hub.mjs';
import {TeamClient,teamOrigin} from './client.mjs';
import {startTeamWorker} from './worker.mjs';
import {required,AppError} from '../errors.mjs';
export class TeamController{
  constructor({dataDir,publish=()=>{},runtimeFactory,coordinator,studioGateway,modelPreferences}={}){this.modelPreferences=modelPreferences;this.dataDir=resolve(dataDir,'team');this.file=resolve(this.dataDir,'connection.json');this.publish=publish;this.runtimeFactory=runtimeFactory;this.coordinator=coordinator;this.studioGateway=studioGateway;this.config=null;this.status='disabled';this.hub=null;this.worker=null;this.client=null;this.stopping=false;}
  get enabled(){return !!this.config;}
  async persist(){await mkdir(this.dataDir,{recursive:true});if(this.secureFiles)return this.secureFiles.write(this.file,JSON.stringify(this.config));await writeFile(this.file+'.tmp',JSON.stringify(this.config),{mode:0o600});await rename(this.file+'.tmp',this.file);}
  async restore(){try{if(this.secureFiles)await this.secureFiles.upgrade(this.file,b=>JSON.parse(b));this.config=JSON.parse(this.secureFiles?await this.secureFiles.read(this.file):await readFile(this.file,'utf8'));await this.open();}catch(e){if(e.code==='ENOENT'&&!this.config)return;this.config??={mode:'recovery'};this.status='offline';this.lastError=e.message;this.publish('state',{});}}
  async host({name='Diego',port=18790,advertisedOrigin}={}){
    if(this.enabled)throw new AppError('Este aplicativo já tem uma equipe configurada.',409);
    if(!Number.isSafeInteger(port)||port<0||port>65535)throw new AppError('Porta inválida.');
    if(advertisedOrigin){advertisedOrigin=teamOrigin(advertisedOrigin);if(!advertisedOrigin.startsWith('https:'))throw new AppError('O endereço para outros computadores precisa ser HTTPS.');}
    this.hub=await startTeamHub({dataDir:resolve(this.dataDir,'central'),port,advertisedOrigin,coordinator:this.coordinator,studioGateway:this.studioGateway,secureFiles:this.secureFiles,modelPreferences:this.modelPreferences});
    try{
      if(this.hub.database.roster().length)throw new AppError('Já existe uma central neste perfil, mas a conexão não foi recuperada. Preserve os dados para recuperar o acesso.',409);
      const credentials=this.hub.database.transaction(()=>this.hub.database.addMember(required(name,'Seu nome',80)));
      this.config={mode:'host',name,port:Number(new URL(this.hub.origin).port),origin:this.hub.origin,advertisedOrigin,credentials};await this.persist();await this.openWorker();return this.summary();
    }catch(e){await this.hub.close();this.hub=null;this.status='offline';this.lastError=e.message;throw e;}
  }
  async join({origin,invite,name}){
    if(this.enabled)throw new AppError('Este aplicativo já tem uma equipe configurada.',409);
    origin=teamOrigin(origin);const credentials=await new TeamClient({origin}).join(invite,required(name,'Seu nome',80));
    this.config={mode:'developer',origin,name,credentials};await this.persist();await this.openWorker();return this.summary();
  }
  async open(){
    if(!['host','developer'].includes(this.config?.mode))throw new AppError('Conexão de equipe não recuperada. Preserve os dados deste perfil.',409);
    if(this.config.mode==='host'&&!this.hub)this.hub=await startTeamHub({dataDir:resolve(this.dataDir,'central'),port:this.config.port,advertisedOrigin:this.config.advertisedOrigin,coordinator:this.coordinator,studioGateway:this.studioGateway,secureFiles:this.secureFiles,modelPreferences:this.modelPreferences});
    if(this.config.mode==='host'){this.config.origin=this.hub.origin;this.config.port=Number(new URL(this.hub.origin).port);await this.persist();}
    await this.openWorker();
  }
  async openWorker(){
    if(this.worker?.status==='online')return;
    this.eventsAbort?.abort();await this.worker?.close();await this.eventsPromise;
    this.client=new TeamClient({origin:this.config.origin,...this.config.credentials});
    this.worker=await startTeamWorker({origin:this.config.origin,credentials:this.config.credentials,name:this.config.name,dataDir:resolve(this.dataDir,'executor'),runtimeFactory:this.runtimeFactory,secureFiles:this.secureFiles,modelPreferences:this.modelPreferences,onStatus:status=>{this.status=status;this.publish('state',{});}});
    this.eventsAbort=new AbortController();this.eventsPromise=this.watch();this.status='online';this.lastError=null;this.publish('state',{});
  }
  async watch(){
    let cursor=0,delay=500;
    while(!this.stopping&&!this.eventsAbort.signal.aborted){
      try{const r=await this.client.request('/events?after='+cursor,{signal:this.eventsAbort.signal,timeout:35000});cursor=r.cursor;delay=500;this.lastError=null;this.publish('state',{});}
      catch(e){if(this.stopping||this.eventsAbort.signal.aborted)break;if(e.status===401){this.status='revoked';this.publish('state',{});break;}this.lastError='Conexão com a central interrompida.';await new Promise(r=>setTimeout(r,delay));delay=Math.min(delay*2,8000);}
    }
  }
  summary(){return{mode:this.config?.mode??'local',status:this.status,name:this.config?.name??null,origin:this.config?.advertisedOrigin??this.config?.origin??null,remoteReady:!!this.config?.advertisedOrigin||this.config?.origin?.startsWith('https:')||false,lastError:this.lastError??null,scope:'central-reference'};}
  async teamState(){if(!this.client)throw new AppError('Central indisponível. Reconecte a equipe.',503);const state=await this.client.state();return {...state,...this.summary(),memberId:this.config.credentials.memberId,coordinator:{name:'Coordenadora central',...state.coordinator}};}
  async viewState(){
    let s;try{s=await this.teamState();}catch(e){s={...this.summary(),members:[],jobs:[],decisions:[],lastError:e.message,status:'offline'};}
    const account=this.worker?.runtime.accountInfo??this.account??null;
    if(this.config.mode==='host'&&s.roblox?.selection)s.roblox.operations.push(...this.studioGateway.restorationOperations(s.roblox.selection.shareId));
    return{conversations:[{id:'private',name:'Minha desenvolvedora',kind:'private'},{id:'coordinator-private',name:'Coordenadora da equipe',kind:'private'},{id:'general',name:'Sala da equipe',kind:'shared'}],jobs:s.jobs,decisions:s.decisions,team:s,roblox:s.roblox??{selection:null,operations:[],leases:[]},runtime:{status:['chatgpt','gemini','antigravity'].includes(account?.type)&&this.worker?.status==='online'?'connected':'disconnected',active:this.worker?.active??0,phase:this.worker?.active?'As IAs estão colaborando pela central…':null,account},capabilities:{studioWrite:this.config.mode==='host'&&!!(s.roblox?.selection?.testWrites||s.roblox?.selection?.cloudWrites),remote:true,distributedWrites:false,phase:'Equipe · análise e propostas no Studio da central'}};
  }
  async messages(conversation){if(!this.client)throw new AppError('Central indisponível.',503);return this.client.messages(conversation);}
  async chat(input){if(!this.client)throw new AppError('Central indisponível.',503);return this.client.chat(input.conversation,input.text,input.requestId,input.images);}
  async image(id,conversation){if(!this.client)throw new AppError('Central indisponível.',503);return this.client.request('/image?'+new URLSearchParams({id,conversation}));}
  async connect(){await this.open();const account=await this.worker.runtime.account?.();this.account=['chatgpt','gemini','antigravity'].includes(account?.type)?account:null;this.publish('state',{});return {status:this.account?'connected':'login-required',account:account??null};}
  async invite(){if(!this.hub)throw new AppError('Somente o servidor central cria convites.',403);return this.hub.database.invite();}
  async address(origin){if(!this.hub)throw new AppError('Somente a central define seu endereço.',403);origin=teamOrigin(origin);if(!origin.startsWith('https:'))throw new AppError('Endereço remoto precisa ser HTTPS.');this.hub.setAdvertisedOrigin(origin);this.config.advertisedOrigin=origin;await this.persist();this.publish('state',{});return this.summary();}
  async revoke(memberId){if(!this.hub)throw new AppError('Somente o servidor central revoga acessos.',403);if(memberId===this.config.credentials.memberId)throw new AppError('Não revogue o computador servidor por esta ação.');this.hub.database.revoke(required(memberId,'Integrante'));this.hub.notify();this.publish('state',{});return {revoked:true};}
  async decision(input){return this.client.request('/decisions',{body:typeof input==='string'?{text:input}:input});}
  async memoryHistory(id){return this.client.request('/memory/history?id='+encodeURIComponent(id));}
  hostStudio(){if(this.config?.mode!=='host'||!this.hub)throw new AppError('Somente o humano da central controla o Studio de referência e aplica alterações.',403);return this.hub.studio;}
  selectStudio(studio,options){return this.hostStudio().select(studio,options);}
  applyStudio(id,approval){return this.hostStudio().apply(id,approval);}
  inspectStudio(id){return this.hostStudio().inspect(id);}
  studioQuery(action,params={}){if(!this.client)throw new AppError('Central indisponível.',503);return this.client.request('/studio/'+action+(Object.keys(params).length?'?'+new URLSearchParams(params):''));}
  async close(){this.stopping=true;this.eventsAbort?.abort();await this.worker?.close();await this.eventsPromise;await this.hub?.close();}
}
