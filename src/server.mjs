import{DraftMonitor}from'./roblox/drafts.mjs';
import {chatInput,MAX_CHAT_BODY} from './chat-images.mjs';
import{DraftContinuations}from'./roblox/draft-continuations.mjs';
import{prepareWebStarter}from'./github/starter.mjs';
import{GameRepository}from'./github/repository.mjs';
import{webBuild,zipFiles,WebPreview}from'./github/web-build.mjs';
import{ExternalFolders}from'./external-folders.mjs';
import{DataRestore}from'./roblox/data-restore.mjs';
import {Construction} from './roblox/construction.mjs';
import {canWrite} from './roblox/write-scope.mjs';
import {ModelPreferences} from './model-preferences.mjs';
import {captureDataStores} from './roblox/datastores.mjs';
import {inventoryAssets,captureAssets} from './roblox/assets.mjs';
import {Attachments,MAX_ATTACHMENT,exportDataStore} from './attachments.mjs';
import {ObjectEditor,objectHash} from './roblox/objects.mjs';
import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual, randomUUID } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {AdvancedEditor} from './editor.mjs';
import { Store } from './store.mjs';
import { Orchestrator } from './orchestrator.mjs';
import { AppError, required } from './errors.mjs';
import {RobloxGateway} from './roblox/gateway.mjs';
import {serveMcp} from './roblox/agent-tools.mjs';
import {TeamController} from './team/controller.mjs';
import {CollaborationLab} from './roblox/collaboration.mjs';
import {runTeamCreateSimulation} from './roblox/teamcreate-simulation.mjs';
import {PlaceBackups,MAX_PLACE_BYTES} from './backups.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');

export async function startServer({dataDir=resolve(root,'.local'),port=0,client,modelClient,providerClients,robloxBridge,teamRuntimeFactory,teamCoordinator,secureFiles,projectName,githubAPI,managed=false}={}) {
  await mkdir(dataDir,{recursive:true});
  const store=new Store(resolve(dataDir,'studio.sqlite'),{secureFiles});store.bootstrap();if(projectName)store.db.prepare('UPDATE projects SET name=? WHERE id=?').run(projectName,'initial');
  const token=randomBytes(32).toString('hex');
  let closingRequest=false;const streams=new Set(),recoveryJobs=new Set();const recovery=async fn=>{if(closingRequest)throw new AppError('Este jogo está sendo encerrado.',503);const job=Promise.resolve().then(fn);recoveryJobs.add(job);try{return await job;}finally{recoveryJobs.delete(job);}};
  const publish=(event,data)=>{
    if(closingRequest)return;for(const stream of streams){if(stream.destroyed||stream.writableEnded||stream.writableFinished){streams.delete(stream);continue;}try{stream.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);}catch{streams.delete(stream);stream.destroy();}}
  };
  const modelPreferences=new ModelPreferences(store,{client:modelClient,dataDir,secureFiles,providerClients});
  const orchestrator=new Orchestrator(store,dataDir,publish,client,modelPreferences);orchestrator.models=modelPreferences;
  const roblox=new RobloxGateway(store,{bridge:robloxBridge,publish});
  const repository=new GameRepository(store,{dataDir,secureFiles,api:githubAPI,publish}),webPreview=new WebPreview();roblox.repository=repository;
  const objects=new ObjectEditor(store,roblox);
  const construction=new Construction(store,roblox,{publish});roblox.construction=construction;
  const draftContinuations=new DraftContinuations(store,roblox,orchestrator);orchestrator.draftContinuations=draftContinuations;
  roblox.constructLocal=async(op,context)=>{const result=await construction.afterProposal(op,{job:context.job,assert:()=>{context.assert();if(store.db.prepare('SELECT status FROM jobs WHERE id=?').get(context.job)?.status!=='running')throw new AppError('Tarefa encerrada.',409);},review:question=>orchestrator.reviewConstruction(question,context.job),apply:(id,validate)=>roblox.apply(id,validate)});if(result.waitReason==='draft-commit')draftContinuations.wait(result.id,context.job);return result;};
  roblox.constructRepository=(op,context)=>repository.afterProposal(op,{job:context.job,assert:()=>{context.assert();if(store.db.prepare('SELECT status FROM jobs WHERE id=?').get(context.job)?.status!=='running')throw new AppError('Tarefa encerrada.',409);},review:q=>orchestrator.reviewConstruction(q,context.job)});
  const collaboration=new CollaborationLab(store,roblox);const editor=new AdvancedEditor(store,roblox,{secureFiles,dataDir});
  const backups=new PlaceBackups(store,dataDir,secureFiles);try{await backups.initialize();}catch(e){await backups.close();await orchestrator.close();roblox.close();store.close();throw e;}
  const attachments=new Attachments(store,dataDir,secureFiles);await attachments.initialize();const dataRestore=new DataRestore(store,roblox,attachments);const externalFolders=new ExternalFolders(store,attachments,publish);await externalFolders.initialize();
  const team=new TeamController({dataDir,publish,runtimeFactory:teamRuntimeFactory,coordinator:teamCoordinator,studioGateway:roblox,modelPreferences});team.secureFiles=secureFiles;
  const drafts=new DraftMonitor(roblox,{publish,tick:()=>{if(closingRequest)return;team.hub?.studio?.work.reconcile();if(!team.enabled)draftContinuations.resume();},resolved:async()=>{team.hub?.studio?.work.reconcile();if(!team.enabled)draftContinuations.resume();}});
  roblox.draftMonitor=drafts;
  const agentTokens=new Map([[randomBytes(32).toString('hex'),'developer-local'],[randomBytes(32).toString('hex'),'coordinator-local']]);
  let origin,inFlight=0;
  const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  async function body(req,limit=600000) {
    let value='';for await(const chunk of req){value+=chunk;if(Buffer.byteLength(value)>limit)throw new AppError('Mensagem muito grande.',413);}
    try{return JSON.parse(value);}catch{throw new AppError('JSON inválido.');}
  }
  const strict=(value,keys)=>{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))throw new AppError('Argumentos inválidos.');return value;};
  const server=createServer(async(req,res)=>{
    try{
      if(closingRequest)throw new AppError('Este jogo foi encerrado. Abra o jogo ativo no aplicativo.',503);
      inFlight++;let counted=true;const uncount=()=>{if(counted){counted=false;inFlight--;}};res.once('close',uncount);res.once('finish',uncount);if(req.url?.startsWith('/api/events'))uncount();
      if(req.headers.host!==new URL(origin).host)throw new AppError('Host inválido.',403);
      if(req.headers.origin && req.headers.origin!==origin)throw new AppError('Origem inválida.',403);
      const url=new URL(req.url,origin);
      if(url.pathname==='/mcp'){
        if(team.enabled)throw new AppError('Modo equipe usa somente o gateway de conversação do executor.',403);
        const provided=(req.headers.authorization??'').replace(/^Bearer /,'');
        const role=agentTokens.get(provided);
        if(!role)throw new AppError('Agente não autorizado.',401);
        if(req.method!=='POST')throw new AppError('Método indisponível.',405);
        const response=await serveMcp(await body(req),roblox,role,{memory:(name,args)=>orchestrator.memory(name,args),consult:question=>orchestrator.consult(question),assertCoordinated:()=>orchestrator.assertCoordinated()});
        if(response===null){res.writeHead(202);res.end();return;}
        return json(res,200,response);
      }
      if(url.pathname.startsWith('/api/')) {
        const provided=Buffer.from((req.headers.authorization??'').replace(/^Bearer /,''));
        const expected=Buffer.from(token);
        if(provided.length!==expected.length || !timingSafeEqual(provided,expected))throw new AppError('Acesso não autorizado.',401);
        if(url.pathname.startsWith('/api/github/')){if(team.enabled&&team.config?.mode!=='host')throw new AppError('Somente o humano da central conecta e autoriza GitHub.',403);const action=url.pathname.slice('/api/github/'.length);if(req.method==='GET'&&action==='state')return json(res,200,{...repository.state(),connection:await repository.api.state()});if(req.method==='GET'&&action==='repositories')return json(res,200,await recovery(()=>repository.api.repositories()));if(req.method==='GET'&&action==='catalog')return json(res,200,await recovery(()=>repository.catalog()));if(req.method==='GET'&&action==='read')return json(res,200,await recovery(()=>repository.read(url.searchParams.get('path'))));if(req.method==='GET'&&action==='operation')return json(res,200,repository.detail(url.searchParams.get('id')));if(req.method==='POST'){const input=await body(req);if(action==='connect'){strict(input,['token']);repository.disarm();return json(res,200,await recovery(()=>repository.api.connect(input.token)));}if(action==='disconnect'){strict(input,[]);repository.disarm();repository.selection=null;return json(res,200,await recovery(async()=>{await repository.api.disconnect();return{disconnected:true};}));}if(action==='select'||action==='branch'){strict(input,['repository','branch']);return json(res,200,await recovery(()=>action==='branch'?repository.createBranch(input):repository.select(input)));}if(action==='configure')return json(res,200,repository.configure(strict(input,['enabled','revision'])));if(action==='starter'){strict(input,[]);return json(res,201,await recovery(()=>prepareWebStarter(repository)));}if(action==='propose')return json(res,201,await recovery(()=>repository.propose(strict(input,['files','expectedHead','task','requestId']))));if(action==='apply'||action==='reconcile'){strict(input,['id']);return json(res,200,await recovery(async()=>{const op=repository.detail(input.id),assert=()=>{if(op.metadata.team)team.hostStudio().repository.assertReview(op);};assert();return action==='apply'?repository.apply(input.id,assert):repository.reconcile(input.id);}));}if(action==='build'||action==='preview'||action==='download'){strict(input,['prefix']);return recovery(async()=>{const build=await webBuild(repository,input.prefix??'');if(action==='build')return json(res,200,build.report);if(action==='preview')return json(res,200,await webPreview.open(build));const bytes=zipFiles(build.files);res.writeHead(200,{'Content-Type':'application/zip','Cache-Control':'no-store','Content-Disposition':'attachment; filename="CrazyGames-web-build.zip"'});res.end(bytes);});}}throw new AppError('Ação GitHub indisponível.',404);}
        if(url.pathname.startsWith('/api/construction/')){if(team.enabled&&team.config?.mode!=='host')throw new AppError('Somente o humano da central autoriza a construção.',403);if(req.method==='GET'&&url.pathname==='/api/construction/state')return json(res,200,construction.state());if(req.method==='POST'&&url.pathname==='/api/construction/configure'){const input=strict(await body(req),['enabled','revision']);return json(res,200,(input.enabled&&team.enabled&&team.hostStudio().ready(),construction.configure(input)));}throw new AppError('Ação de construção indisponível.',404);}
        if(url.pathname.startsWith('/api/models/')){const canEditCoordinator=!team.enabled||team.config?.mode==='host';if(req.method==='POST'&&url.pathname==='/api/models/antigravity-login'){strict(await body(req),[]);return json(res,200,await recovery(()=>modelPreferences.clients.antigravity.login()));}if(req.method==='GET'&&url.pathname==='/api/models/connections')return json(res,200,await modelPreferences.credentials.state());if(req.method==='POST'&&url.pathname==='/api/models/gemini-key'){const input=strict(await body(req),['key']);return json(res,200,await recovery(()=>modelPreferences.saveGeminiKey(input.key)));}if(req.method==='POST'&&url.pathname==='/api/models/gemini-disconnect'){strict(await body(req),[]);return json(res,200,await recovery(()=>modelPreferences.clearGeminiKey()));}if(req.method==='GET'&&url.pathname==='/api/models/state')return json(res,200,{developer:modelPreferences.get('developer'),coordinator:canEditCoordinator?modelPreferences.get('coordinator'):null,canEditCoordinator,note:'Seleções por jogo e computador. A ajuda aos colegas usa a seleção da sua desenvolvedora. Mudanças valem para novas tarefas; o histórico é preservado.'});if(req.method==='GET'&&url.pathname==='/api/models/catalog')return json(res,200,await recovery(()=>modelPreferences.catalog({refresh:true,provider:url.searchParams.get('provider')??'codex'})));if(req.method==='POST'&&url.pathname==='/api/models/preferences'){const input=strict(await body(req),['role','provider','model','effort','revision']),assert=()=>{if(input.role==='coordinator'&&team.enabled&&team.config?.mode!=='host')throw new AppError('Somente o humano da central configura a coordenadora compartilhada.',403);};const result=await recovery(()=>modelPreferences.save(input,{assert}));publish('state',{});return json(res,200,result);}throw new AppError('Ação de modelo indisponível.',404);}
        if(url.pathname.startsWith('/api/team/')){
          if(req.method==='POST'&&['/api/team/host','/api/team/join'].includes(url.pathname)&&orchestrator.active)throw new AppError('Aguarde a tarefa local terminar antes de conectar a equipe.',409);
          if(req.method==='GET'&&url.pathname==='/api/team/state')return json(res,200,team.enabled?await team.teamState():team.summary());
          if(req.method==='POST'&&url.pathname==='/api/team/host'){const result=await team.host((input=>({...input,port:input.port??(managed?0:18790)}))(await body(req)));if(roblox.selection){roblox.selection.testWrites=false;roblox.selection.cloudWrites=false;}repository.disarm();publish('state',{});return json(res,201,result);}
          if(req.method==='POST'&&url.pathname==='/api/team/join'){const result=await team.join(await body(req));if(roblox.selection){roblox.selection.testWrites=false;roblox.selection.cloudWrites=false;}repository.disarm();publish('state',{});return json(res,201,result);}
          if(req.method==='POST'&&url.pathname==='/api/team/invite')return json(res,201,await team.invite());
          if(req.method==='POST'&&url.pathname==='/api/team/revoke')return json(res,200,await team.revoke((await body(req)).memberId));
          if(req.method==='POST'&&url.pathname==='/api/team/address')return json(res,200,await team.address((await body(req)).origin));
          throw new AppError('Ação de equipe indisponível.',404);
        }
        if(team.enabled&&url.pathname==='/api/roblox/propose')throw new AppError('No modo equipe, a desenvolvedora propõe após consultar a coordenadora e ler o script. Revise a proposta no histórico.',403);
        if(url.pathname.startsWith('/api/data-recovery/')){if(team.enabled)team.hostStudio();const strictBody=req.method==='POST'?strict(await body(req),url.pathname.endsWith('/prepare')?['attachmentId','keys']:url.pathname.endsWith('/apply')?['id','challenge','confirmUniverseId']:['id']):null;if(req.method==='GET'&&url.pathname==='/api/data-recovery/inspect')return json(res,200,await dataRestore.inspect(url.searchParams.get('id')));if(req.method==='GET'&&url.pathname==='/api/data-recovery/plans')return json(res,200,dataRestore.list());if(req.method==='GET'&&url.pathname==='/api/data-recovery/plan')return json(res,200,dataRestore.state(url.searchParams.get('id')));if(req.method==='POST'&&url.pathname==='/api/data-recovery/prepare')return json(res,201,await recovery(()=>dataRestore.prepare(strictBody)));if(req.method==='POST'&&url.pathname==='/api/data-recovery/apply')return json(res,200,await recovery(()=>dataRestore.apply(strictBody)));if(req.method==='POST'&&url.pathname==='/api/data-recovery/reconcile')return json(res,200,await recovery(()=>dataRestore.reconcile(strictBody.id)));throw new AppError('Ação de recuperação indisponível.',404);}
        if(url.pathname.startsWith('/api/attachments/')){const strictFolder=req.method==='POST'&&['/api/attachments/folder-capture','/api/attachments/folder-unlink'].includes(url.pathname)?strict(await body(req),['id']):null;
 if(team.enabled&&team.config?.mode!=='host')throw new AppError('Somente o humano da central acessa anexos.',403);
 if(req.method==='POST'&&url.pathname==='/api/attachments/datastores-studio'){if(team.enabled)team.hostStudio().ready();return json(res,201,await recovery(async()=>captureDataStores(roblox,attachments,strict(await body(req),['apiAccessConfirmed','ordered']))));}
 if(req.method==='POST'&&url.pathname==='/api/attachments/assets-inventory'){if(team.enabled)team.hostStudio().ready();strict(await body(req),[]);return json(res,200,await inventoryAssets(roblox));}
 if(req.method==='POST'&&url.pathname==='/api/attachments/assets-capture'){if(team.enabled)team.hostStudio().ready();return json(res,201,await recovery(async()=>{const result=await captureAssets(roblox,attachments,strict(await body(req),['apiKey','authMode']));for(const item of result.items.filter(v=>v.savedPlace&&v.status==='saved')){const file=await attachments.download(item.id);try{const backup=await backups.import({id:item.id,name:file.name,bytes:file.bytes});item.placeBackupId=backup.id;}catch{item.placeBackupNote='Cópia do asset preservada; confira o formato antes de abrir como lugar.';}}return result;}));}
 if(req.method==='GET'&&url.pathname==='/api/attachments/folders')return json(res,200,externalFolders.list());if(req.method==='POST'&&url.pathname==='/api/attachments/folder-capture')return json(res,200,await recovery(()=>externalFolders.capture(strictFolder.id)));if(req.method==='POST'&&url.pathname==='/api/attachments/folder-unlink')return json(res,200,await externalFolders.unlink(strictFolder.id));if(req.method==='GET'&&url.pathname==='/api/attachments/list')return json(res,200,attachments.list());
 if(req.method==='POST'&&url.pathname==='/api/attachments/import'){if(req.headers['content-type']!=='application/octet-stream')throw new AppError('Envie um arquivo.',415);const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>MAX_ATTACHMENT)throw new AppError('Anexo excede 64 MiB.',413);chunks.push(chunk);}return json(res,201,await attachments.import({id:url.searchParams.get('id'),name:url.searchParams.get('name'),kind:url.searchParams.get('kind'),bytes:Buffer.concat(chunks)}));}
 if(req.method==='POST'&&url.pathname==='/api/attachments/datastore'){const input=strict(await body(req),['universeId','dataStore','scope','apiKey']);const exported=await exportDataStore(input);return json(res,201,await attachments.import({name:'DataStore-'+Date.now()+'.json',kind:'player-export',...exported}));}
 if(req.method==='GET'&&url.pathname==='/api/attachments/download'){const file=await attachments.download(url.searchParams.get('id'));res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(file.bytes);return;}
 throw new AppError('Ação de anexo indisponível.',404);
}
if(url.pathname.startsWith('/api/backups/')){
          if(team.enabled&&team.config?.mode!=='host')throw new AppError('Somente o humano da central acessa este cofre de backups.',403);
          if(req.method==='GET'&&url.pathname==='/api/backups/list')return json(res,200,backups.list());
          if(req.method==='POST'&&url.pathname==='/api/backups/import'){if(req.headers['content-type']!=='application/octet-stream')throw new AppError('Envie um arquivo de lugar.',415);const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>MAX_PLACE_BYTES)throw new AppError('Arquivo excede 128 MiB.',413);chunks.push(chunk);}const result=await backups.import({id:url.searchParams.get('id'),name:url.searchParams.get('name'),bytes:Buffer.concat(chunks)});return json(res,201,result);}
          if(req.method==='POST'&&url.pathname==='/api/backups/verify'){const input=strict(await body(req),['id']);return json(res,200,await backups.check(input.id));}
          if(req.method==='POST'&&url.pathname==='/api/backups/restore-copy'){const input=strict(await body(req),['id','requestId']);return json(res,201,await backups.restoreCopy(input));}
          if(req.method==='GET'&&url.pathname==='/api/backups/download'){const id=url.searchParams.get('id'),file=await backups.download(id);res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Disposition':`attachment; filename="GameDev-restored-${id}.${file.format}"`});res.end(file.bytes);return;}
          throw new AppError('Ação de backup indisponível.',404);
        }
        if(url.pathname.startsWith('/api/terrain/')){if(team.enabled)team.hostStudio().ready();if(req.method==='GET'&&url.pathname==='/api/terrain/versions')return json(res,200,roblox.terrain.history());if(req.method==='POST'){const input=strict(await body(req),url.pathname.endsWith('/read')?['min','max']:url.pathname.endsWith('/propose')?['plan','expectedHash','task','requestId']:['id']);if(url.pathname.endsWith('/read'))return json(res,200,await recovery(()=>roblox.terrain.read(input)));if(url.pathname.endsWith('/propose')){if(team.enabled){if(!input.plan?.restoreVersion)throw new AppError('Na equipe, peça a mudança à sua desenvolvedora.',403);const share=team.hostStudio().ready();return json(res,201,await recovery(()=>roblox.terrain.propose(input,'human-central',{restore:true,shareId:share.id,assert:()=>team.hostStudio().ready(share.id)})));}return json(res,201,await recovery(()=>roblox.terrain.propose(input)));}if(url.pathname.endsWith('/reconcile'))return json(res,200,await recovery(()=>roblox.reconcile(input.id)));if(url.pathname.endsWith('/apply'))return json(res,200,await recovery(()=>team.enabled&&roblox.detail(input.id).metadata.team?team.hostStudio().apply(input.id):roblox.apply(input.id)));}throw new AppError('Ação de Terrain indisponível.',404);}
        if(url.pathname.startsWith('/api/objects/')){if(team.enabled)team.hostStudio().ready();const id=url.searchParams.get('id');if(req.method==='GET'&&url.pathname==='/api/objects/versions')return json(res,200,objects.history(id));if(req.method==='POST'&&url.pathname==='/api/objects/restore-properties')return json(res,201,await objects.prepareRestore(strict(await body(req),['id','versionId','expectedHash','requestId','reason'])));if(req.method==='GET'&&url.pathname==='/api/objects/schema')return json(res,200,objects.schema(url.searchParams.get('className')));if(req.method==='GET'&&url.pathname==='/api/objects/catalog')return json(res,200,await objects.catalog());if(req.method==='GET'&&url.pathname==='/api/objects/read'){const result=await objects.read(id);return json(res,200,{...result,hash:objectHash(result)});}if(req.method==='POST'&&url.pathname==='/api/objects/propose')return json(res,201,await objects.propose(strict(await body(req),['plan','expectedHash','task','requestId'])));if(req.method==='GET'&&url.pathname==='/api/objects/operation')return json(res,200,objects.detail(id));if(req.method==='POST'&&url.pathname==='/api/objects/apply'){const input=strict(await body(req),['id']);return json(res,200,await (team.enabled&&objects.detail(input.id).metadata.team?team.hostStudio().apply(required(input.id,'Proposta')):objects.apply(required(input.id,'Proposta'))));}throw new AppError('Ação de objeto indisponível.',404);}
        if(req.method==='POST'&&url.pathname==='/api/identity/bind'){if(team.enabled)team.hostStudio().ready();const input=strict(await body(req),['id','expectedHash']);return json(res,200,await roblox.identities.bind(input.id,input.expectedHash));}
        if(url.pathname.startsWith('/api/editor/')){if(team.enabled)team.hostStudio().ready();const id=url.searchParams.get('id');if(req.method==='GET'&&url.pathname==='/api/editor/draft')return json(res,200,await editor.draft(id));if(req.method==='POST'&&url.pathname==='/api/editor/draft')return json(res,200,await editor.saveDraft(strict(await body(req),['id','source','baseHash','revision'])));if(req.method==='POST'&&url.pathname==='/api/editor/merge')return json(res,200,await editor.mergeDraft(strict(await body(req),['id']).id));if(req.method==='POST'&&url.pathname==='/api/editor/protection')return json(res,200,await editor.protect(strict(await body(req),['id','protected','reason','symbols'])));if(req.method==='GET'&&url.pathname==='/api/editor/analyze')return json(res,200,await editor.analyze(id));throw new AppError('Ação de edição indisponível.',404);}
        if(req.method==='GET'&&url.pathname==='/api/roblox/versions'){if(team.enabled)team.hostStudio().ready();return json(res,200,roblox.history(url.searchParams.get('id')));}
        if(req.method==='POST'&&url.pathname==='/api/roblox/restore-version'){const input=strict(await body(req),['id','versionId','expectedHash','requestId','reason']);const operation=team.enabled?await team.hostStudio().prepareRestore(input):await roblox.prepareRestore(input);publish('state',{});return json(res,201,operation);}
        if(url.pathname==='/api/roblox/collaboration'){
          if(team.enabled)team.hostStudio();
          if(req.method==='GET')return json(res,200,collaboration.list());
          if(req.method==='POST'){const input=await body(req);if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>k!=='id')||input.id!==undefined&&typeof input.id!=='string')throw new AppError('Argumentos do diagnóstico inválidos.');return json(res,200,await collaboration.inspect(input.id));}
        }
        if(req.method==='POST'&&url.pathname==='/api/roblox/simulate-teamcreate'){if(team.enabled)team.hostStudio();const input=await body(req);if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length)throw new AppError('A simulação não recebe comandos nem permissões.');return json(res,200,collaboration.save(await runTeamCreateSimulation()));}
        if(req.method==='GET' && url.pathname==='/api/state')return json(res,200,{...store.state(),roblox:{selection:roblox.publicSelection(),operations:roblox.operations(),drafts:drafts.state()},runtime:{status:orchestrator.status,active:orchestrator.active,phase:orchestrator.phase??null,account:orchestrator.account??null},capabilities:{studioWrite:canWrite(roblox.selection),remote:false,phase:construction.state().enabled?'Construção automática com revisão da coordenadora':'Roblox · alterações revisadas'},...(team.enabled?await team.viewState():{team:team.summary()})});
        if(req.method==='GET' && url.pathname==='/api/roblox/studios'){if(team.enabled)team.hostStudio();return json(res,200,await roblox.list());}
        if(req.method==='GET' && url.pathname==='/api/roblox/catalog')return json(res,200,team.enabled?await team.studioQuery('catalog'):await roblox.catalog());
        if(req.method==='GET' && url.pathname==='/api/roblox/read')return json(res,200,team.enabled?await team.studioQuery('read',{id:url.searchParams.get('id'),shareId:url.searchParams.get('shareId')??''}):await roblox.read(url.searchParams.get('id')));
        if(req.method==='GET' && url.pathname==='/api/roblox/operation'){const id=url.searchParams.get('id');if(team.enabled&&team.config.mode==='host'){const op=roblox.detail(id);if(op.owner==='human-central'&&op.metadata.restore?.actor==='human')return json(res,200,op);}return json(res,200,team.enabled?await team.studioQuery('operation',{id}):roblox.detail(id));}
        if(req.method==='POST' && url.pathname==='/api/roblox/select'){
          if(team.enabled)team.hostStudio();
          const input=strict(await body(req),['studio','testWrites','cloudWrites']),options={testWrites:input.testWrites??false,cloudWrites:input.cloudWrites??false};return json(res,200,team.enabled?await team.selectStudio(input.studio,options):await roblox.select(input.studio,options));
        }
        if(req.method==='POST' && url.pathname==='/api/roblox/propose')return json(res,201,await roblox.propose(await body(req)));
        if(req.method==='POST'&&url.pathname==='/api/roblox/dismiss'){const input=await body(req);if(!team.enabled)throw new AppError('Descarte da fila exige a central da equipe.',409);return json(res,200,team.hostStudio().dismiss(required(input.id,'Proposta')));}
        if(req.method==='POST' && url.pathname==='/api/roblox/apply'){const input=await body(req);return json(res,200,team.enabled?await team.applyStudio(required(input.id,'Proposta'),input.approval):await roblox.apply(required(input.id,'Proposta'),undefined,input.approval));}
        if(req.method==='POST'&&['/api/roblox/settlement-preview','/api/roblox/settlement-confirm'].includes(url.pathname)){if(team.enabled)team.hostStudio().ready();const confirm=url.pathname.endsWith('confirm'),input=strict(await body(req),confirm?['id','challenge','expectedHash','reason']:['id']);const result=await(confirm?roblox.settlement.confirm(input):roblox.settlement.preview(input.id));if(team.enabled){team.hostStudio().work.reconcile();}return json(res,200,result);}
        if(req.method==='POST'&&url.pathname==='/api/roblox/reconcile'){const input=strict(await body(req),['id']);return json(res,200,team.enabled?await team.hostStudio().reconcile(input.id):await roblox.reconcile(input.id));}
        if(req.method==='POST' && url.pathname==='/api/roblox/inspect-uncertain'){const input=await body(req);if(team.enabled){team.hostStudio();const op=roblox.detail(required(input.id,'Proposta'));if(op.owner==='human-central'&&op.metadata.restore?.actor==='human')return json(res,200,await roblox.inspectUncertain(input.id));}return json(res,200,team.enabled?await team.inspectStudio(required(input.id,'Proposta')):await roblox.inspectUncertain(required(input.id,'Proposta')));}
        if(req.method==='GET' && url.pathname==='/api/messages')return json(res,200,team.enabled?await team.messages(url.searchParams.get('conversation')):store.messages(url.searchParams.get('conversation')));
        if(req.method==='GET' && url.pathname==='/api/chat-image'){const conversation=url.searchParams.get('conversation');store.conversation(conversation);return json(res,200,team.enabled?await team.image(url.searchParams.get('id'),conversation):store.images.read(url.searchParams.get('id'),conversation));}
        if(req.method==='GET' && url.pathname==='/api/events'){
          res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'});res.write(': connected\n\n');streams.add(res);const detach=()=>streams.delete(res);res.once('close',detach);res.on('error',()=>{detach();res.destroy();});req.once('close',detach);return;
        }
        if(req.method==='POST' && url.pathname==='/api/connect')return json(res,200,team.enabled?await team.connect():await orchestrator.connect());
        if(req.method==='POST' && url.pathname==='/api/chat'){
          const input=chatInput(await body(req,MAX_CHAT_BODY));
          const conversation=required(input.conversation,'Conversa');store.conversation(conversation);
          const text=required(input.text,'Mensagem',20000);
          const requestId=required(input.requestId,'Identificador da mensagem',100);
          if(team.enabled)return json(res,202,await team.chat({conversation,text,requestId,images:input.images}));
          if(store.startJob(requestId,conversation,text,input.images)){void orchestrator.run({conversation,text,requestId,images:input.images});publish('state',{});}
          return json(res,202,{requestId});
        }
        if(req.method==='GET'&&url.pathname==='/api/memory/history')return json(res,200,team.enabled?await team.memoryHistory(url.searchParams.get('id')):store.memory.history(url.searchParams.get('id')));
        if(req.method==='POST' && url.pathname==='/api/decisions'){
          const input=strict(await body(req),['id','text','expectedRevision','requestId']);
          const result=team.enabled?await team.decision(input):store.memory.write(input);publish('state',{});return json(res,201,result);
        }
        throw new AppError('Recurso indisponível.',404);
      }
      const allowed=new Map([['/','index.html'],['/app.js','app.js'],['/terrain.js','terrain.js'],['/terrain.css','terrain.css'],['/style.css','style.css'],['/roblox.css','roblox.css'],['/team.js','team.js'],['/team.css','team.css'],['/collaboration.js','collaboration.js'],['/dashboard.js','dashboard.js'],['/dashboard.css','dashboard.css'],['/recovery.js','recovery.js'],['/recovery.css','recovery.css'],['/setup.js','setup.js'],['/setup.css','setup.css'],['/desktop.css','desktop.css'],['/editor.js','editor.js'],['/attachments.js','attachments.js'],['/data-recovery.js','data-recovery.js'],['/github.js','github.js'],['/workspace.js','workspace.js'],['/modern.css','modern.css'],['/models.js','models.js']]);
      allowed.set('/chat-images.js','chat-images.js');allowed.set('/chat-images.css','chat-images.css');
      if(req.method!=='GET' || !allowed.has(url.pathname))throw new AppError('Página não encontrada.',404);
      const file=allowed.get(url.pathname);
      res.writeHead(200,{'Content-Type':file.endsWith('.css')?'text/css':file.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
      res.end(await readFile(resolve(root,'web',file)));
    }catch(e){if(!res.headersSent)json(res,e.status??500,{error:e.message});else res.end();}
  });
  server.on('clientError',(_,socket)=>socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'));
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
  origin=`http://127.0.0.1:${server.address().port}`;
  orchestrator.configureGateway?.(origin,agentTokens);
  await team.restore();
  let closing;
  return {security:{filesEncrypted:!!secureFiles,databaseEncrypted:!!secureFiles,managed},assertIdle(){if(drafts.pending||inFlight||recoveryJobs.size||repository.active||repository.pending.size||externalFolders.active||construction.active||roblox.settlement.busy||orchestrator.active||orchestrator.queues.size||team.worker?.active||backups.pending.size||attachments.pending.size||store.db.prepare("SELECT 1 FROM write_operations WHERE status='applying'").get()||team.hub?.database.db.prepare("SELECT 1 FROM tasks WHERE status IN ('queued','running','waiting-resource')").get())throw new AppError('Aguarde as tarefas, requisições e aplicações terminarem antes de trocar de jogo.',409);},suspend(){this.assertIdle();externalFolders.pause();drafts.paused=true;closingRequest=true;team.hub?.pause();},resume(){if(!closing){externalFolders.resume();drafts.paused=false;closingRequest=false;team.hub?.resume();}},server,store,orchestrator,roblox,team,drafts,collaboration,backups,editor,objects,attachments,modelPreferences,construction,dataRestore,externalFolders,repository,webPreview,runNative:recovery,url:`${origin}/#${token}`,origin,token,close(){return closing??= (async()=>{closingRequest=true;for(const s of streams)if(!s.destroyed&&!s.writableEnded)s.end();streams.clear();const closed=new Promise(r=>server.close(r));await drafts.close();await team.close();await orchestrator.close();await construction.close();await repository.close();await externalFolders.close();await Promise.allSettled([...recoveryJobs]);await webPreview.close();roblox.close();await closed;await backups.close();await attachments.close();await modelPreferences.close();store.close();})();}};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const service=await startServer({port:process.env.PORT?Number(process.env.PORT):0});
  console.log(`GameDev AI Studio (acesso somente local): ${service.url}`);
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>service.close().then(()=>process.exit(0)));
}
