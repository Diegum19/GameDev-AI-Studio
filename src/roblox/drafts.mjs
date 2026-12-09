import {sourceHash} from './gateway.mjs';
import {luaString} from './templates.mjs';

// Observes layers only. DraftsService commit/discard privileges are never bypassed.
export function draftObservationCode({dataModel,items}){return `local H=game:GetService("HttpService") local E=game:GetService("ScriptEditorService")
if game:GetDebugId(0)~=${luaString(dataModel)} then error("DataModel alterado") end
local wanted=H:JSONDecode(${luaString(JSON.stringify(items))}) local ids={} for _,v in ipairs(wanted) do ids[v.id]=true end local found={}
local all=game:GetDescendants() if #all>100000 then error("Catálogo incompleto") end
for i,s in ipairs(all) do if s:IsA("LuaSourceContainer") and ids[s:GetDebugId(0)] then found[s:GetDebugId(0)]=s end if i%2000==0 then task.wait() end end
local rows={} for _,v in ipairs(wanted) do local s=found[v.id] if s then local ok,r=pcall(function() local a=E:GetEditorSource(s) local b=s.Source if #a>131072 or #b>131072 then error("Fonte grande") end return {operation=v.operation,id=v.id,source=a,storedSource=b} end) if ok then table.insert(rows,r) end end end
return H:JSONEncode({dataModel=game:GetDebugId(0),rows=rows})`;}

export class DraftMonitor {
 constructor(gateway,{resolved=async()=>{},tick=()=>{},publish=()=>{},interval=3000}={}){Object.assign(this,{gateway,resolved,tick,publish});this.observations=new Map();this.closed=false;this.paused=false;this.pending=null;this.cursor=0;this.timer=setInterval(()=>{void this.poll().catch(()=>{});},interval);this.timer.unref?.();}
 rows(){return this.gateway.store.db.prepare("SELECT id,status,metadata,before_hash,after_hash FROM write_operations WHERE status='uncertain' AND json_extract(metadata,'$.phase')='draft-awaiting-commit' ORDER BY created").all();}
 state(scope){return {automatic:true,commitInStudio:true,pending:this.rows().filter(r=>scope===undefined||typeof scope.shareId==='string'&&JSON.parse(r.metadata).team?.shareId===scope.shareId).map(r=>({id:r.id,path:JSON.parse(r.metadata).path,...(this.observations.get(r.id)??{status:'waiting-studio'})})),note:'Faça o commit dos Drafts no Roblox Studio. O programa confere as duas fontes e retoma a tarefa automaticamente quando a construção continua autorizada. Nenhuma escrita é repetida.'};}
 poll(){if(this.closed||this.paused)return Promise.resolve();if(this.pending)return this.pending;const p=this.check();this.pending=p;void p.finally(()=>{if(this.pending===p)this.pending=null;}).catch(()=>{});return p;}
 async check(){
  const g=this.gateway;g.store.db.exec("UPDATE construction_runs SET status='completed',error=NULL WHERE status='waiting-draft' AND EXISTS (SELECT 1 FROM write_operations w WHERE w.id=construction_runs.operation AND w.status='committed')");this.tick();const s=g.selection;if(!s||g.settlement.busy||g.inFlight.size||!g.bridge.observeDrafts)return;
  const rows=this.rows();if(!rows.length)return;const same=rows.filter(r=>{const m=JSON.parse(r.metadata);return m.studio===s.studio&&m.dataModel===s.dataModel;});
  const batch=same.slice(this.cursor,this.cursor+8);this.cursor=this.cursor+8>=same.length?0:this.cursor+8;
  if(!batch.length)return;
  let result;try{result=await g.bridge.observeDrafts(s.studio,{dataModel:s.dataModel,items:batch.map(r=>({operation:r.id,id:JSON.parse(r.metadata).id}))});}catch{return;}
  if(this.closed||this.paused||g.selection?.nonce!==s.nonce||result.dataModel!==s.dataModel)return;
  for(const row of batch){
   const current=result.rows?.find(v=>v.operation===row.id&&v.id===JSON.parse(row.metadata).id);let status='waiting-studio';
   if(current&&typeof current.source==='string'&&typeof current.storedSource==='string'){
    const editor=sourceHash(current.source),stored=sourceHash(current.storedSource);
    status=editor!==row.after_hash?'conflict':stored===row.after_hash?'confirming':stored===row.before_hash?'waiting-commit':'conflict';
    if(status==='confirming')try{
     const done=await g.reconcile(row.id);if(done.status==='committed'){
      g.store.db.prepare("UPDATE construction_runs SET status='completed',error=NULL WHERE operation=? AND status='waiting-draft'").run(row.id);
      this.observations.delete(row.id);await this.resolved(done);this.publish('state',{});continue;
     }
    }catch{status='proof-required';}
   }
   if(this.observations.get(row.id)?.status!==status){this.observations.set(row.id,{status});this.publish('state',{});}
  }
 }
 async close(){this.closed=true;clearInterval(this.timer);await this.pending?.catch(()=>{});}
}
