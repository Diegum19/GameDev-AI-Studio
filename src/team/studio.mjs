import{terrainGuide}from'../roblox/terrain.mjs';
import{regionKey,terrainObservation}from'../roblox/terrain-model.mjs';
import{repositoryTools,TeamRepository}from'../github/tools.mjs';
import {ObjectEditor,objectHash} from '../roblox/objects.mjs';
import {WorkQueue} from './work-queue.mjs';
import {randomUUID} from 'node:crypto';
import {AppError,required} from '../errors.mjs';
import {ROBLOX_TOOLS} from '../roblox/agent-tools.mjs';
import {digest} from './database.mjs';
import {validToolArgs} from '../guard-mcp.mjs';

export function teamStudioTools(role='developer'){
  const tools=ROBLOX_TOOLS.filter(t=>t.name.startsWith('studio_')&&(role==='developer'||!['studio_propose','studio_object_propose'].includes(t.name))).map(t=>{
    const properties={...t.inputSchema.properties};if(t.name!=='studio_catalog')properties.shareId={type:'string',description:'Sessão compartilhada retornada por studio_catalog',maxLength:100};
    return {...t,description:t.description+' Usa somente o Studio de referência compartilhado pela central.',inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},annotations:{readOnlyHint:!['studio_propose','studio_object_propose'].includes(t.name),destructiveHint:false,openWorldHint:false,idempotentHint:true}};
  });
  return [...tools,...repositoryTools(role).map(t=>{if(t.name==='repository_catalog')return t;const properties={...t.inputSchema.properties,shareId:{type:'string',maxLength:100,description:'Sessão do repository_catalog'}};return{...t,inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false}};})];
}

export class TeamStudio{
  constructor(database,gateway,notify=()=>{}){
    this.database=database;this.gateway=gateway;this.notify=notify;this.share=null;this.selecting=false;this.applying=0;this.pendingApplies=new Set();this.stopping=false;
    this.repository=new TeamRepository(this);this.objects=gateway?(gateway.objectEditor??new ObjectEditor(gateway.store,gateway)):null;this.work=new WorkQueue(this);
    database.db.exec('CREATE TABLE IF NOT EXISTS studio_reads(member TEXT NOT NULL,task TEXT NOT NULL,boot TEXT NOT NULL,generation INTEGER NOT NULL,share TEXT NOT NULL,script TEXT NOT NULL,hash TEXT NOT NULL,PRIMARY KEY(member,task,share,script))');
    database.db.exec('CREATE TABLE IF NOT EXISTS studio_events(id INTEGER PRIMARY KEY AUTOINCREMENT,actor TEXT NOT NULL,task TEXT,share TEXT NOT NULL,tool TEXT NOT NULL,script TEXT,hash TEXT,operation TEXT,created INTEGER NOT NULL)');
  }
  async reserve(args,context){
    if(!context?.shared||!context.task||context.task.kind!=='main')throw new AppError('Reservas automáticas exigem uma consulta ativa da desenvolvedora.',403);
    context.assert();this.ready(args.shareId);if(args.ids==='@structure')return this.work.request(context,args.shareId,'Estrutura do lugar',[{id:'@structure',path:'*'}],args.requestId);const catalog=await this.catalog();context.assert();
    const ids=[...new Set(args.ids.split(',').map(x=>x.trim()).filter(Boolean))];if(!ids.length||ids.length>20)throw new AppError('Escolha de 1 a 20 scripts reais.');
    const items=ids.map(id=>catalog.items.find(i=>i.id===id));if(items.some(i=>!i))throw new AppError('Recurso não encontrado no catálogo atual.',409);
    return this.work.request(context,args.shareId,args.label,items,args.requestId);
  }
  async select(studio,options){
    if(this.stopping)throw new AppError('Central encerrando.',503);
    if(!this.gateway)throw new AppError('Gateway Roblox ausente na central.',503);
    if(this.selecting||this.applying)throw new AppError('Aguarde a seleção/aplicação em andamento.',409);
    this.selecting=true;this.share=null;this.changed();
    try{const result=await this.gateway.select(studio,options);this.share={id:randomUUID(),selection:this.gateway.requireSelection()};this.changed();return {...result,shareId:this.share.id};}
    finally{this.selecting=false;this.work.reconcile();}
  }
  changed(){this.database.event('all','studio');this.notify();}
  ready(shareId){
    if(!this.share||!this.gateway)throw new AppError('O humano da central precisa selecionar um Studio de referência.',409);
    if(shareId&&shareId!==this.share.id)throw new AppError('O Studio compartilhado mudou. Consulte o catálogo e leia novamente.',409);
    const selected=this.gateway.requireSelection(),s=this.share.selection;
    if(selected.studio!==s.studio||selected.dataModel!==s.dataModel||selected.nonce!==s.nonce||selected.testWrites!==s.testWrites||selected.cloudWrites!==s.cloudWrites)throw new AppError('Seleção do Studio mudou. Compartilhe novamente.',409);
    return this.share;
  }
  coordinated(member,boot,taskId,{proposal=false}={}){
    const task=this.database.ownedTask(member,required(taskId,'Tarefa'),boot);
    if(task.status!=='running'||!['main','help'].includes(task.kind)||proposal&&task.kind!=='main')throw new AppError('Tarefa inativa ou sem permissão para propor.',409);
    if(!this.database.db.prepare("SELECT 1 FROM exchanges WHERE task=? AND status='completed'").get(task.id))throw new AppError('A consulta automática à coordenadora precisa concluir primeiro.',409);
    return task;
  }
  async catalog(){const share=this.ready();const result=await this.gateway.catalog();this.ready(share.id);return {...result,shareId:share.id,name:share.selection.name,scope:'central-reference'};}
  async read({id,shareId},context){
    required(shareId,'Sessão compartilhada',100);const share=this.ready(shareId);if(context)this.coordinated(context.member,context.boot,context.taskId);
    const result=await this.gateway.read(id);this.ready(share.id);
    if(context){const task=this.coordinated(context.member,context.boot,context.taskId);this.database.db.prepare('INSERT OR REPLACE INTO studio_reads VALUES (?,?,?,?,?,?,?)').run(context.member.id,task.id,context.boot,task.generation,share.id,id,result.hash);}
    return {...result,shareId:share.id};
  }
  async call(name,args,context){
    if(name.startsWith('repository_')){if(!validToolArgs(teamStudioTools(context?'developer':'coordinator').find(t=>t.name===name),args))throw new AppError('Ferramenta ou argumentos GitHub não permitidos.',403);return this.repository.call(name,args,context);}
    if(!['studio_catalog','studio_read','studio_propose','studio_objects','studio_object_propose'].includes(name))throw new AppError('Ferramenta Roblox não permitida.',403);
    if(!validToolArgs(teamStudioTools(context?'developer':'coordinator').find(t=>t.name===name),args))throw new AppError('Ferramenta ou argumentos não permitidos.',403);
    if(context)this.coordinated(context.member,context.boot,context.taskId,{proposal:['studio_propose','studio_object_propose'].includes(name)});
    if(context&&['studio_propose','studio_object_propose'].includes(name)){const wait=this.gateway.store.db.prepare("SELECT id FROM write_operations WHERE status='uncertain' AND json_extract(metadata,'$.team.taskId')=? AND json_extract(metadata,'$.phase')='draft-awaiting-commit' LIMIT 1").get(context.taskId);if(wait)return{...this.detail(wait.id),waiting:true,waitReason:'draft-commit',instruction:'Aguarde o commit no Studio. O programa retomará a etapa com nova consulta e leitura.'};}
    if(name==='studio_objects'){
      this.ready(args.shareId);let result;if(args.action==='terrain-guide')result=terrainGuide;else if(args.action==='terrain-versions')result={versions:this.gateway.terrain.history()};else if(args.action==='terrain'){result=await this.gateway.terrain.read(JSON.parse(args.id));if(context){const task=this.coordinated(context.member,context.boot,context.taskId);this.database.db.prepare('INSERT OR REPLACE INTO studio_reads VALUES (?,?,?,?,?,?,?)').run(context.member.id,task.id,context.boot,task.generation,args.shareId,'terrain:'+regionKey(result.region),result.hash);}result=terrainObservation(result);}else if(args.action==='catalog')result=await this.objects.catalog();else if(args.action==='dependencies')result=await this.gateway.editor.analyze(args.id);else if(args.action==='schema')result=this.objects.schema(args.id);else if(args.action==='archives')result=this.objects.archives();else if(['read','tree'].includes(args.action)){result=await (args.action==='tree'?this.objects.readTree(args.id):this.objects.read(args.id));if(context){const task=this.coordinated(context.member,context.boot,context.taskId);this.database.db.prepare('INSERT OR REPLACE INTO studio_reads VALUES (?,?,?,?,?,?,?)').run(context.member.id,task.id,context.boot,task.generation,args.shareId,'object:'+args.id,objectHash(result));}result={...result,hash:objectHash(result)};}else throw new AppError('Consulta de objeto inválida.');this.ready(args.shareId);if(context)this.coordinated(context.member,context.boot,context.taskId);return{...result,shareId:args.shareId};
    }
    if(name==='studio_object_propose'){
      if(!context)throw new AppError('Coordenadora não propõe.',403);this.ready(args.shareId);const {member,boot,taskId}=context,task=this.coordinated(member,boot,taskId,{proposal:true}),plan=JSON.parse(args.plan),target=plan.kind==='terrain'?'terrain:'+regionKey(plan.region):plan.kind==='create'?plan.parentId:plan.id,receipt=this.database.db.prepare('SELECT * FROM studio_reads WHERE member=? AND task=? AND share=? AND script=?').get(member.id,task.id,args.shareId,plan.kind==='terrain'?target:'object:'+target);if(!receipt||receipt.boot!==boot||receipt.generation!==task.generation||receipt.hash!==args.expectedHash)throw new AppError('Leia o objeto nesta tarefa antes de propor.',409);
      const reservation=this.work.request({member,boot,task},args.shareId,'Estrutura do lugar',[{id:'@structure',path:'*'}],'object:'+args.requestId);if(reservation.waiting)return{waiting:true,reservation};const assert=()=>{this.ready(args.shareId);this.coordinated(member,boot,taskId,{proposal:true});this.work.assert(reservation.id,taskId,args.shareId,'@structure');};assert();const binding={workId:reservation.id,structure:true,memberId:member.id,name:member.name,boot,generation:task.generation,taskId,shareId:args.shareId};const op=await (plan.kind==='terrain'?this.gateway.terrain:this.objects).propose({...args,plan,requestId:'team-'+digest(member.id+':'+args.requestId)},'team-developer:'+member.id,{team:binding,assert});this.changed();return this.construct(op,context);
    }
    if(name==='studio_catalog'){const result=await this.catalog();if(context)this.coordinated(context.member,context.boot,context.taskId);this.audit(name,result,context);return result;}
    if(name==='studio_read'){const result=await this.read(args,context);this.audit(name,result,context);return result;}
    if(!context)throw new AppError('Coordenadora e humanos não propõem por esta rota.',403);
    const share=this.ready(required(args.shareId,'Sessão compartilhada',100)),{member,boot,taskId}=context;
    const task=this.coordinated(member,boot,taskId,{proposal:true});
    const receipt=this.database.db.prepare('SELECT * FROM studio_reads WHERE member=? AND task=? AND share=? AND script=?').get(member.id,task.id,share.id,args.id);
    if(!receipt||receipt.boot!==boot||receipt.generation!==task.generation||receipt.hash!==args.expectedHash)throw new AppError('Leia esta versão do script nesta tarefa antes de propor.',409);
    let reservation=this.work.forTask(task.id);
    if(!reservation){const catalog=await this.catalog();this.coordinated(member,boot,taskId,{proposal:true});const item=catalog.items.find(i=>i.id===args.id);if(!item)throw new AppError('Script ausente no catálogo.',409);this.work.request({member,boot,task},share.id,item.path??args.id,[item],'auto:'+args.requestId);reservation=this.work.forTask(task.id);}
    if(reservation?.status==='waiting')return{waiting:true,reservation:this.work.public(reservation)};
    this.work.assert(reservation?.id,task.id,share.id,args.id);
    const binding={workId:reservation.id,memberId:member.id,name:member.name,boot,generation:task.generation,taskId,shareId:share.id};
    const assert=()=>{this.ready(share.id);this.coordinated(member,boot,taskId,{proposal:true});this.work.assert(reservation.id,task.id,share.id,args.id);};
    const operation=await this.gateway.propose({...args,requestId:`team-${digest(member.id+':'+args.requestId)}`},`team-developer:${member.id}`,{job:taskId,team:binding,assert});
    this.audit(name,{shareId:share.id,id:args.id,hash:args.expectedHash,operation:operation.id},context);this.changed();return this.construct(operation,context);
  }
  async construct(op,context){if(!this.gateway.construction||!context)return op;return this.gateway.construction.afterProposal(op,{job:context.taskId,assert:()=>{this.coordinated(context.member,context.boot,context.taskId,{proposal:true});this.assertReview(this.detail(op.id));},review:question=>{if(!this.reviewConstruction)throw new AppError('Coordenadora indisponível para revisar.',409);return this.reviewConstruction(question,context);},apply:(id,validate)=>this.apply(id,undefined,validate)});}
  audit(tool,result,context){this.database.db.prepare('INSERT INTO studio_events(actor,task,share,tool,script,hash,operation,created) VALUES (?,?,?,?,?,?,?,?)').run(context?.member.id??'coordinator',context?.taskId??null,result.shareId,tool,result.id??null,result.hash??null,result.operation??null,this.database.clock());}
  detail(id){const op=this.gateway?.detail(id);if(!op?.metadata.team)throw new AppError('Proposta de equipe não encontrada.',404);return op;}
  state(){
    const operations=this.gateway?this.gateway.store.db.prepare('SELECT id,status,resource,owner,error,created,metadata FROM write_operations ORDER BY created DESC LIMIT 100').all().filter(op=>JSON.parse(op.metadata).team).map(({metadata,...op})=>{const meta=JSON.parse(metadata);return {...op,taskId:meta.team.taskId,author:meta.team.name,path:meta.path};}):[];
    let selection=null;if(this.share){try{this.ready();selection={...this.gateway.publicSelection(),shareId:this.share.id,scope:'central-reference'};}catch{}}
    const resources=new Set(operations.map(o=>o.resource));const leases=this.gateway?this.gateway.store.state().leases.filter(l=>resources.has(l.resource)):[];
    return{selection,operations,leases,reservations:this.work.state(),scope:'central-reference',distributedWrites:false,construction:this.gateway?.construction?.state()??null,drafts:this.gateway?.draftMonitor?.state({shareId:this.share?.id??null})??null};
  }
  assertReview(op){
    if(op.metadata.kind==='repository')return this.repository.assertReview(op);const b=op.metadata.team;this.ready(b.shareId);
    if(b.workId)this.work.assert(b.workId,b.taskId,b.shareId,b.structure?'@structure':op.metadata.id);
    const member=this.database.db.prepare('SELECT * FROM members WHERE id=? AND revoked=0').get(b.memberId),task=this.database.db.prepare('SELECT * FROM tasks WHERE id=?').get(b.taskId);
    if(!member||member.boot!==b.boot||member.generation!==b.generation||member.seen<=0||this.database.clock()-member.seen>=45000||!task||task.owner!==member.id||task.boot!==b.boot||task.generation!==b.generation||!['running','completed'].includes(task.status))throw new AppError('Autor ou tarefa deixou de ser válido. Solicite nova proposta.',409);
  }
  apply(id,approval,external=()=>{}){
    if(this.stopping)return Promise.reject(new AppError('Central encerrando.',503));
    const promise=this.performApply(id,approval,external);this.pendingApplies.add(promise);void promise.then(()=>this.pendingApplies.delete(promise),()=>this.pendingApplies.delete(promise));return promise;
  }
  async performApply(id,approval,external=()=>{}){
    const raw=this.gateway.detail(id),human=raw.owner==='human-central'&&raw.metadata.restore?.actor==='human',op=human?raw:this.detail(id);if(op.status==='committed')return op;
    const validate=()=>{external();return human?this.ready(op.metadata.restore.shareId):this.assertReview(op);};validate();this.applying++;
    try{return await this.gateway.apply(id,validate,approval);}
    finally{this.applying--;this.work.reconcile();this.changed();}
  }
  dismiss(id){const op=this.detail(id);if(op.status!=='prepared')throw new AppError('Só uma proposta ainda não enviada pode ser descartada.',409);this.gateway.store.db.prepare("UPDATE write_operations SET status='rejected',error='Descartada pelo humano da central.' WHERE id=? AND status='prepared'").run(id);this.work.reconcile();this.changed();return this.detail(id);}
  async reconcile(id){this.detail(id);const result=await this.gateway.reconcile(id);this.work.reconcile();this.changed();return result;}
  async inspect(id){this.detail(id);return this.gateway.inspectUncertain(id);}
  prepareRestore(input){const share=this.ready();return this.gateway.prepareRestore(input,{shareId:share.id,assert:()=>this.ready(share.id)});}
  async stop(){this.stopping=true;await Promise.allSettled([...this.pendingApplies]);}
}
