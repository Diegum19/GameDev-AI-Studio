import{terrainObservation}from'./terrain-model.mjs';
import{TerrainEditor,terrainGuide}from'./terrain.mjs';
import{DurableProof}from'./durable.mjs';
import {canWrite,publicWriteScope,assertEnvironment} from './write-scope.mjs';
import {Settlement} from './settlement.mjs';
import {objectHash} from './objects.mjs';
import{mergeSources}from'./merge.mjs';
import {ResourceIdentity} from './identity.mjs';
import {createHash,randomUUID} from 'node:crypto';
import {AppError,required} from '../errors.mjs';
import {RobloxBridge} from './bridge.mjs';
import {sourceDiff} from './diff.mjs';
export const sourceHash=source=>createHash('sha256').update(source,'utf8').digest('hex');
const same=(a,b)=>a.studio===b.studio && a.dataModel===b.dataModel&&(!a.nonce||!b.nonce||a.nonce===b.nonce);
export class RobloxGateway{
  constructor(store,{bridge=new RobloxBridge(),publish=()=>{}}={}){this.store=store;this.bridge=bridge;this.publish=publish;this.identities=new ResourceIdentity(store,this);this.durable=new DurableProof(store,this);this.terrain=new TerrainEditor(store,this);this.settlement=new Settlement(this);this.selection=null;this.inFlight=new Set();this.nonce=randomUUID();store.db.exec('CREATE TABLE IF NOT EXISTS script_observations(resource TEXT NOT NULL,hash TEXT NOT NULL,source TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(resource,hash));CREATE TABLE IF NOT EXISTS studio_binding(id INTEGER PRIMARY KEY CHECK(id=1),place INTEGER NOT NULL,universe INTEGER NOT NULL)');}
  async list(){return this.bridge.list();}
  async select(studio,{testWrites=false,cloudWrites=false}={}){
    required(studio,'Studio');if(typeof testWrites!=='boolean'||typeof cloudWrites!=='boolean'||testWrites&&cloudWrites)throw new AppError('Escolha um modo de escrita válido.');if(this.inFlight.size)throw new AppError('Aguarde as alterações em andamento antes de trocar a autorização.',409);
    const found=(await this.list()).find(s=>s.id===studio);
    if(!found || found.mode!=='Edit')throw new AppError('Selecione um Studio em modo de edição.',409);
    const catalog=await this.bridge.catalog(studio);
    const binding=this.store.db.prepare('SELECT * FROM studio_binding WHERE id=1').get();if(binding&&(catalog.placeId!==binding.place||catalog.universeId!==binding.universe))throw new AppError('Este espaço está associado a outro lugar publicado. Abra o espaço correto em Seus jogos.',409);
    if(testWrites && (found.persistedToCloud!==false || catalog.placeId!==0 || catalog.universeId!==0))throw new AppError('Escrita de teste permitida somente em um lugar local não publicado.',403);
    if(cloudWrites&&(found.persistedToCloud!==true||catalog.placeId<=0||catalog.universeId<=0||!this.bridge.authorizeCloud||!this.bridge.fence))throw new AppError('O Studio não oferece autorização protegida para este lugar publicado.',403);
    if(!binding&&catalog.placeId>0&&catalog.universeId>0)this.store.db.prepare('INSERT INTO studio_binding VALUES (1,?,?)').run(catalog.placeId,catalog.universeId);
    const fence=(testWrites||cloudWrites||this.selection?.studio===studio&&this.selection?.epoch)&&this.bridge.fence?await this.bridge.fence(studio,catalog.dataModel,randomUUID()):null;if(fence&&(fence.version!==1||fence.dataModel!==catalog.dataModel||!fence.epoch||fence.active>0))throw new AppError('Barreira nativa indisponível.',409);
    let cloud;if(cloudWrites){cloud={token:randomUUID(),epoch:fence.epoch,dataModel:catalog.dataModel,placeId:catalog.placeId,universeId:catalog.universeId};const proof=await this.bridge.authorizeCloud(studio,cloud);if(!proof.authorized||proof.dataModel!==catalog.dataModel||proof.placeId!==catalog.placeId||proof.universeId!==catalog.universeId)throw new AppError('O Studio não confirmou o lugar autorizado.',409);}
    this.nonce=randomUUID();this.selection={studio,dataModel:required(catalog.dataModel,'DataModel'),testWrites:!!testWrites,...(cloudWrites?{cloudWrites:true,cloud}:{}),...(fence?{epoch:fence.epoch}:{}),nonce:this.nonce,name:found.name};
    this.publish('state',{});return {selection:this.publicSelection(),catalog};
  }
  publicSelection(){if(!this.selection)return null;return publicWriteScope(this.selection);}
  requireSelection(){if(!this.selection)throw new AppError('Selecione um Studio primeiro.',409);return {...this.selection};}
  async catalog(){const selection=this.requireSelection();const result=await this.bridge.catalog(selection.studio);if(result.dataModel!==selection.dataModel)throw new AppError('O lugar do Studio mudou. Selecione novamente.',409);return {...result,...(this.construction?{construction:this.construction.state()}:{} )};}
  resource(selection,id){required(id,'Identidade do script',100);if(!/^[a-zA-Z0-9-]+$/.test(id))throw new AppError('Identidade de script inválida.');return `roblox/${selection.studio}/${selection.dataModel}/${id}`;}
  async read(id){
    const selection=this.requireSelection();this.resource(selection,id);
    const r=await this.bridge.read(selection.studio,id,selection.dataModel,this.durable.attribute);
    if(r.id!==id || r.dataModel!==selection.dataModel || typeof r.source!=='string')throw new AppError('Identidade ou fonte retornada pelo Studio inválida.',502);
    const result={...r,hash:sourceHash(r.source),...(typeof r.storedSource==='string'?{storedHash:sourceHash(r.storedSource)}:{}),resource:this.resource(selection,id)};this.store.db.prepare('INSERT OR REPLACE INTO script_observations VALUES (?,?,?,?)').run(result.resource,result.hash,result.source,this.store.clock());this.store.db.exec('DELETE FROM script_observations WHERE rowid NOT IN (SELECT rowid FROM script_observations ORDER BY created DESC LIMIT 500)');return result;
  }
  async propose({id,source,expectedHash,task,requestId},actor='developer-local',coordination){
    if(actor!=='developer-local'&&!(actor===`team-developer:${coordination?.team?.memberId}`&&coordination?.assert))throw new AppError('Este agente não tem permissão para propor alterações.',403);
    return this.prepareOperation({id,source,expectedHash,task,requestId},actor,coordination);
  }
  history(id){const s=this.requireSelection(),resource=this.resource(s,id);const resources=[...new Set([resource,...this.identities.aliases(s,id)])];return this.store.db.prepare('SELECT id,hash,owner,task,created,length(source) AS size FROM versions WHERE project=? AND resource IN ('+resources.map(()=>'?').join(',')+') ORDER BY id DESC LIMIT 100').all('initial',...resources);}
  restorationOperations(shareId){if(!this.selection)return[];return this.store.db.prepare("SELECT id,status,resource,error,created,metadata FROM write_operations WHERE owner IN ('human-local','human-central') ORDER BY created DESC LIMIT 100").all().filter(o=>{const m=JSON.parse(o.metadata);return m.nonce===this.selection.nonce&&m.restore?.shareId===(shareId??null);}).map(({metadata,...o})=>({...o,path:JSON.parse(metadata).path,author:'Humano da central',human:true}));}
  async prepareRestore({id,versionId,expectedHash,requestId,reason},scope){
    const selection=this.requireSelection(),resource=this.resource(selection,id);scope?.assert();
    if(!Number.isSafeInteger(versionId)||versionId<1)throw new AppError('Versão inválida.');required(reason,'Motivo',2000);this.store.assertNoWrite('initial',resource);
    const version=this.store.db.prepare('SELECT * FROM versions WHERE id=? AND project=?').get(versionId,'initial');if(!version||![resource,...this.identities.aliases(selection,id)].includes(version.resource))throw new AppError('Versão não pertence a este script ou identidade confirmada.',404);if(sourceHash(version.source)!==version.hash)throw new AppError('Integridade da versão falhou.',409);
    return this.prepareOperation({id,source:version.source,expectedHash,requestId,task:reason},scope?'human-central':'human-local',scope,{versionId,actor:'human',shareId:scope?.shareId??null});
  }
  async prepareOperation({id,source,expectedHash,task,requestId},actor,coordination,restore){
    coordination?.assert();
    required(task,'Motivo',2000);required(requestId,'Identificador',100);required(expectedHash,'Versão base',64);
    if(typeof source!=='string'||Buffer.byteLength(source)>131072)throw new AppError('Fonte inválida ou grande demais.');
    const selection=this.requireSelection(),requestSignature=sourceHash(JSON.stringify([id,source,expectedHash,task,restore??null]));
    const priorOp=this.store.db.prepare('SELECT * FROM write_operations WHERE id=?').get(requestId);if(priorOp){const m=JSON.parse(priorOp.metadata),signature=m.requestSignature??sourceHash(JSON.stringify([m.id,priorOp.after_source,priorOp.before_hash,m.task,m.restore??null]));if(signature!==requestSignature||priorOp.owner!==actor||priorOp.resource!==this.resource(selection,id)||m.nonce!==selection.nonce||m.coordinationJob!==(coordination?.job??null))throw new AppError('Identificador já usado por outra proposta.',409);coordination?.assert();return this.detail(requestId);}
    const current=await this.read(id);
    coordination?.assert();
    if(!['ModuleScript','Script','LocalScript'].includes(current.className))throw new AppError('Classe de script não permitida.',403);
    let merged;if(current.hash!==expectedHash){const base=this.store.db.prepare('SELECT source FROM script_observations WHERE resource=? AND hash=?').get(current.resource,expectedHash);const result=base&&mergeSources(base.source,source,current.source);if(!result?.clean)throw new AppError('O script mudou desde a leitura e há conflito de mesclagem. Leia a versão atual antes de propor.',409);merged={baseHash:expectedHash,currentHash:current.hash};source=result.source;expectedHash=current.hash;}
    if(current.source===source)throw new AppError('A proposta não contém alterações.');
    if(!this.selection || !same(selection,this.selection))throw new AppError('Seleção mudou durante a leitura.',409);
    const analysis=await this.editor?.validateSource(source,current.path);coordination?.assert();
    return this.store.transaction(()=>{
      const duplicate=this.store.db.prepare('SELECT * FROM write_operations WHERE id=?').get(requestId);
      if(duplicate){const prior=JSON.parse(duplicate.metadata);if(duplicate.owner!==actor||duplicate.resource!==current.resource||duplicate.after_source!==source||duplicate.before_hash!==expectedHash||prior.task!==task||prior.nonce!==selection.nonce||prior.coordinationJob!==(coordination?.job??null)||JSON.stringify(prior.restore??null)!==JSON.stringify(restore??null))throw new AppError('Identificador já usado por outra proposta.',409);return this.detail(duplicate.id);}
      this.store.db.prepare('INSERT INTO write_operations VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(requestId,'initial',current.resource,actor,0,'prepared',current.source,source,current.hash,sourceHash(source),JSON.stringify({...selection,requestSignature,id,path:current.path,task,...(merged?{merged}:{}),...(current.storedHash?{storedHash:current.storedHash,storedSource:current.storedSource}:{}),...(analysis?{analysis}:{}),baseVersion:this.identities.latest(selection,id,current.resource),coordinationJob:coordination?.job??null,...(coordination?.team?{team:coordination.team}:{}),...(restore?{restore}:{})}),null,this.store.clock());
      this.store.event('initial',restore?'roblox.restore-prepared':'roblox.proposed',{operation:requestId,path:current.path,...(restore?{versionId:restore.versionId}:{})});
      this.publish('state',{});return this.detail(requestId);
    });
  }
  detail(id){const op=this.store.db.prepare('SELECT * FROM write_operations WHERE id=?').get(id);if(!op)throw new AppError('Proposta não encontrada.',404);const metadata=JSON.parse(op.metadata);if(metadata.kind==='terrain')return this.terrain.detail(id);if(metadata.kind==='repository')return this.repository.detail(id);if(metadata.kind==='data')return this.dataRestore.operation(id);if(metadata.kind==='object'&&this.objectEditor)return this.objectEditor.detail(id);delete metadata.nonce;delete metadata.durable;if(metadata.cloud)delete metadata.cloud.token;const operation={...op,metadata};return {...operation,...(this.editor?{protection:this.editor.review(operation)}:{}),diff:sourceDiff(op.before_source,op.after_source)};}
  operations(){return this.store.db.prepare('SELECT id,status,resource,error,created FROM write_operations ORDER BY created DESC LIMIT 100').all();}
  async apply(id,validate=()=>{},approval){
    if(this.settlement.busy)throw new AppError('Recuperação humana em andamento.',409);validate();const structured=this.store.db.prepare('SELECT metadata FROM write_operations WHERE id=?').get(id);if(structured&&JSON.parse(structured.metadata).kind==='terrain')return this.terrain.apply(id,validate);if(structured&&JSON.parse(structured.metadata).kind==='repository')return this.repository.apply(id,validate);if(structured&&JSON.parse(structured.metadata).kind==='data')throw new AppError('Dados de jogadores exigem a revisão em Backups e versões.',403);if(structured&&JSON.parse(structured.metadata).kind==='object')return this.objectEditor.apply(id,validate);
    const selection=this.requireSelection();
    if(!canWrite(selection))throw new AppError('A escrita não foi habilitada pelo humano neste Studio.',403);
    const operation=this.store.db.prepare('SELECT * FROM write_operations WHERE id=?').get(id);
    if(!operation)throw new AppError('Proposta não encontrada.',404);
    if(operation.status==='committed')return this.detail(id); // repetição não executa outra escrita
    if(operation.status!=='prepared')throw new AppError('Proposta já processada ou pendente de reconciliação.',409);
    const meta=JSON.parse(operation.metadata);const checkProtection=()=>this.editor?.assertApproval({...operation,metadata:meta},approval);checkProtection();
    if(meta.epoch!==selection.epoch || meta.nonce!==this.nonce || !same(meta,selection))throw new AppError('A sessão mudou. Releia e crie uma proposta nova.',409);
    const studios=await this.list();const selected=studios.find(s=>s.id===meta.studio);
    assertEnvironment(selection,selected);
    const current=await this.read(meta.id);
    if(current.path!==meta.path)throw new AppError('O caminho mudou. Releia e revise uma proposta nova.',409);
    validate();checkProtection();
    if(current.hash!==operation.before_hash)throw new AppError('Versão obsoleta: o script foi alterado depois da proposta.',409);
    await this.identities.validate(selection,current);const assertVersion=()=>{this.identities.assertNoWrite(selection,meta.id);if(meta.baseVersion!==this.identities.latest(selection,meta.id,operation.resource))throw new AppError('Versão obsoleta: o histórico avançou depois da proposta. Releia e revise novamente.',409);};assertVersion();
    if(!this.selection || !same(meta,this.selection) || !canWrite(this.selection))throw new AppError('Permissão de teste ou seleção alterada.',409);
    const lease=this.store.reserve({project:'initial',resource:operation.resource,owner:operation.owner,task:id,ttl:60000});
    try{this.store.transaction(()=>{
      checkProtection();this.store.validateLease(lease);this.store.assertNoWrite('initial',operation.resource);assertVersion();
      meta.executionToken=randomUUID();meta.generation=lease.generation;meta.durable=this.durable.prepare(operation,meta,selection,current);
      const changed=this.store.db.prepare("UPDATE write_operations SET status='applying',generation=?,metadata=? WHERE id=? AND status='prepared'").run(lease.generation,JSON.stringify(meta),id);
      if(changed.changes!==1)throw new AppError('Outra execução já processou esta proposta.',409);
      // O snapshot anterior já está durável antes de enviar qualquer comando ao Studio.
      this.store.event('initial','roblox.dispatch',{operation:id,generation:lease.generation});
    });}catch(e){try{this.store.release(lease);}catch{}throw e;}
    this.publish('state',{});this.inFlight.add(id);
    try{
      const binding=this.identities.binding(selection,meta.id);
      const result=await this.bridge.compareAndSwap(meta.studio,{id:meta.id,dataModel:meta.dataModel,before:operation.before_source,after:operation.after_source,path:meta.path,expires:lease.expires,operationId:id,operationToken:meta.executionToken,generation:lease.generation,epoch:meta.epoch,storedBefore:meta.storedSource,durable:meta.durable,...(selection.cloudWrites?{cloud:selection.cloud}:{}),...(binding?{identity:binding.identity,project:binding.space}:{})});
      if(result.status==='drafted'){if(result.id!==meta.id||result.dataModel!==meta.dataModel||sourceHash(result.source??'')!==operation.after_hash)throw new AppError('Comprovante de rascunho divergente; bloqueio mantido.',409);meta.phase='draft-awaiting-commit';meta.editorProof={sourceHash:sourceHash(result.source),storedHash:sourceHash(result.storedSource??'')};this.store.db.prepare("UPDATE write_operations SET status='uncertain',metadata=?,error=? WHERE id=?").run(JSON.stringify(meta),result.reason??'Rascunho aguarda commit/sincronização no Studio.',id);this.publish('state',{});return this.detail(id);}
      if(result.status==='rejected'){
        this.store.transaction(()=>{
          this.store.db.prepare("UPDATE write_operations SET status='rejected',error=? WHERE id=?").run(result.reason??'Escrita recusada pelo Studio.',id);
          this.store.db.prepare('DELETE FROM leases WHERE project=? AND resource=? AND generation=? AND owner=?').run('initial',operation.resource,lease.generation,lease.owner);
          this.store.event('initial','roblox.rejected',{operation:id,reason:result.reason});
        });
        throw new AppError(result.reason??'Escrita recusada pelo Studio.',409);
      }
      if(result.status!=='applied' || result.id!==meta.id || result.dataModel!==meta.dataModel || sourceHash(result.source??'')!==operation.after_hash)throw new Error('Studio não confirmou a escrita esperada.');
      const after=await this.bridge.read(meta.studio,meta.id,meta.dataModel,this.durable.attribute);if(typeof after.storedSource==='string'&&sourceHash(after.storedSource)!==operation.after_hash)throw new Error('A fonte compartilhada divergiu após a escrita.');
      if(after.id!==meta.id || after.dataModel!==meta.dataModel || sourceHash(after.source)!==operation.after_hash)throw new Error('A versão mudou durante a verificação posterior.');
      this.store.transaction(()=>{
        const now=this.store.clock();
        const insert=this.store.db.prepare('INSERT INTO versions(project,resource,source,hash,owner,task,created) VALUES (?,?,?,?,?,?,?)');
        insert.run('initial',operation.resource,operation.before_source,operation.before_hash,operation.owner,id,now);
        insert.run('initial',operation.resource,operation.after_source,operation.after_hash,operation.owner,id,now);
        this.store.db.prepare("UPDATE write_operations SET status='committed',error=NULL WHERE id=?").run(id);
        this.store.db.prepare('DELETE FROM leases WHERE project=? AND resource=? AND generation=?').run('initial',operation.resource,lease.generation);
        this.store.event('initial','roblox.committed',{operation:id,path:meta.path,before:operation.before_hash,after:operation.after_hash});
      });
      return this.detail(id);
    }catch(e){
      this.store.db.prepare("UPDATE write_operations SET status='uncertain',error=? WHERE id=? AND status='applying'").run(e.message,id);
      throw e;
    }finally{this.inFlight.delete(id);this.publish('state',{});}
  }
  async reconcile(id){if(JSON.parse(this.store.db.prepare('SELECT metadata FROM write_operations WHERE id=?').get(id)?.metadata??'{}').kind==='terrain')return this.terrain.reconcile(id);if(JSON.parse(this.store.db.prepare('SELECT metadata FROM write_operations WHERE id=?').get(id)?.metadata??'{}').kind==='repository')return this.repository.reconcile(id);if(JSON.parse(this.store.db.prepare('SELECT metadata FROM write_operations WHERE id=?').get(id)?.metadata??'{}').kind==='data')return this.dataRestore.reconcile(id);
    const op=this.store.db.prepare('SELECT * FROM write_operations WHERE id=?').get(id);if(!op)throw new AppError('Operação não encontrada.',404);if(JSON.parse(op.metadata).kind==='object')return this.objectEditor.reconcile(id);if(!['applying','uncertain'].includes(op.status))return this.detail(id);if(this.inFlight.has(id))throw new AppError('Aguarde a chamada ativa terminar; não haverá reenvio.',409);
    const meta=JSON.parse(op.metadata),selection=this.requireSelection();if(meta.durable&&(selection.studio!==meta.studio||selection.dataModel!==meta.dataModel))return this.durable.reconcile(op);if(selection.studio!==meta.studio||selection.dataModel!==meta.dataModel||!meta.executionToken||!this.bridge.receipt)throw new AppError('Comprovante nativo indisponível para esta operação. Bloqueio mantido.',409);
    const proof=await this.bridge.receipt(meta.studio,meta.dataModel,id),r=proof.receipt;if(!proof.available&&meta.durable)return this.durable.reconcile(op);if(this.requireSelection().nonce!==selection.nonce||!proof.available||proof.dataModel!==meta.dataModel||r?.operation!==id||r.token!==meta.executionToken||r.generation!==op.generation||r.id!==meta.id||r.dataModel!==meta.dataModel||!['applied','rejected','drafted'].includes(r.result?.status))throw new AppError('Não há comprovante válido de término. Bloqueio mantido.',409);
    if(r.result.status==='drafted'){const current=await this.read(meta.id);if(r.result.id!==meta.id||r.result.dataModel!==meta.dataModel||sourceHash(r.result.source??'')!==op.after_hash||current.hash!==op.after_hash||current.storedHash!==op.after_hash)throw new AppError('Rascunho ainda não está confirmado na fonte compartilhada; bloqueio mantido.',409);r.result.status='applied';meta.phase='shared-source-observed-after-editor-write';this.store.db.prepare('UPDATE write_operations SET metadata=? WHERE id=?').run(JSON.stringify(meta),id);}
    if(r.result.status==='applied'&&(r.result.id!==meta.id||r.result.dataModel!==meta.dataModel||sourceHash(r.result.source??'')!==op.after_hash))throw new AppError('Comprovante diverge da alteração. Bloqueio mantido.',409);
    this.store.transaction(()=>{const latest=this.store.db.prepare('SELECT status FROM write_operations WHERE id=?').get(id);if(!['applying','uncertain'].includes(latest.status))return;
      if(r.result.status==='applied'){const insert=this.store.db.prepare('INSERT INTO versions(project,resource,source,hash,owner,task,created) VALUES (?,?,?,?,?,?,?)'),now=this.store.clock();insert.run('initial',op.resource,op.before_source,op.before_hash,op.owner,id,now);insert.run('initial',op.resource,op.after_source,op.after_hash,op.owner,id,now);}
      this.store.db.prepare('UPDATE write_operations SET status=?,error=? WHERE id=?').run(r.result.status==='applied'?'committed':'rejected',r.result.status==='applied'?null:r.result.reason??'Recusa confirmada pelo Studio.',id);this.store.db.prepare('DELETE FROM leases WHERE project=? AND resource=? AND generation=? AND owner=?').run('initial',op.resource,op.generation,op.owner);this.store.event('initial','roblox.reconciled',{operation:id,outcome:r.result.status,proof:'native-completion',resent:false});
    });this.publish('state',{});return this.detail(id);
  }
  async inspectUncertain(id){
    const op=this.detail(id);if(op.metadata.kind==='terrain'){const current=await this.terrain.read(op.before.region);return{observation:current.hash===op.after_hash?'after':current.hash===op.before_hash?'before':'diverged',hash:current.hash,blocked:true,note:'Observação não comprova término. Bloqueio preservado; não reenviar.'};}if(!['applying','uncertain'].includes(op.status))throw new AppError('Operação não está pendente.',409);
    const selection=this.requireSelection();if(!same(selection,op.metadata))throw new AppError('Selecione a mesma sessão para inspecionar.',409);
    const current=await this.read(op.metadata.id);
    const observation=current.hash===op.after_hash?'after':current.hash===op.before_hash?'before':'diverged';
    this.store.event('initial','roblox.reconciliation-observed',{operation:id,observation,hash:current.hash});
    return {observation,hash:current.hash,blocked:true,note:'Leitura não prova que um comando remoto terminou. O bloqueio é mantido; não haverá reenvio automático.'};
  }
  async callAgent(name,args,actor='developer-local',coordination){
    if(coordination?.job&&['studio_propose','studio_object_propose'].includes(name)){coordination.assert();const wait=this.store.db.prepare("SELECT id FROM write_operations WHERE status='uncertain' AND json_extract(metadata,'$.coordinationJob')=? AND json_extract(metadata,'$.phase')='draft-awaiting-commit' LIMIT 1").get(coordination.job);if(wait)return{...this.detail(wait.id),waiting:true,waitReason:'draft-commit',instruction:'Esta etapa aguarda o commit no Studio. Não crie outra proposta; a retomada terá nova consulta e leitura.'};}
    if(name.startsWith('repository_')){if(!this.repository)throw new AppError('Gateway GitHub indisponível.',409);const context={actor,job:coordination?.job,assert:coordination?.assert};if(name==='repository_catalog')return this.repository.catalog();if(name==='repository_read')return this.repository.read(args.path,context);if(name==='repository_propose'&&actor==='developer-local'&&coordination){const op=await this.repository.propose({...args,files:JSON.parse(args.files)},context);return this.constructRepository?this.constructRepository(op,coordination):op;}throw new AppError('Ferramenta GitHub não permitida.',403);}
    const allowed={studio_objects:async()=>{if(args.action==='terrain-guide')return terrainGuide;if(args.action==='terrain')return terrainObservation(await this.terrain.read(JSON.parse(args.id)));if(args.action==='terrain-versions')return {versions:this.terrain.history()};if(args.action==='catalog')return this.objectEditor.catalog();if(args.action==='dependencies')return this.editor.analyze(args.id);if(args.action==='schema')return this.objectEditor.schema(args.id);if(args.action==='archives')return this.objectEditor.archives();if(['read','tree'].includes(args.action)){const r=await (args.action==='tree'?this.objectEditor.readTree(args.id):this.objectEditor.read(args.id));return{...r,hash:objectHash(r)};}throw new AppError('Consulta de objeto inválida.');},studio_object_propose:()=>{const plan=JSON.parse(args.plan);return plan.kind==='terrain'?this.terrain.propose({...args,plan},actor,coordination):this.objectEditor.propose({...args,plan},actor,coordination);},studio_catalog:()=>this.catalog(),studio_read:()=>this.read(args.id),studio_propose:()=>this.propose(args,actor,coordination)};
    if(!Object.hasOwn(allowed,name))throw new AppError('Ferramenta Roblox não permitida pelo gateway.',403);
    const result=await allowed[name]();if(['studio_propose','studio_object_propose'].includes(name)&&this.constructLocal&&coordination)return this.constructLocal(result,coordination);return result;
  }
  close(){this.bridge.close();}
}
