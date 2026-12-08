import {randomUUID} from 'node:crypto';
import {AppError} from '../errors.mjs';
import {luaString} from './templates.mjs';
import {MAX_ATTACHMENT} from '../attachments.mjs';

// Fixed read-only Engine calls; no datastore write method or agent tool is exposed.
export function dataStoreCode(input){return `
local H=game:GetService("HttpService") local D=game:GetService("DataStoreService")
local input=H:JSONDecode(${luaString(JSON.stringify(input))})
if game:GetDebugId(0)~=input.dataModel or tostring(game.GameId)~=input.universeId or not game:GetService("RunService"):IsEdit() then error("Universo, sessão ou modo alterado") end
shared.__GameDevAIDataReads=shared.__GameDevAIDataReads or {}
local sessions=shared.__GameDevAIDataReads local now=os.clock() local count=0
for k,v in pairs(sessions) do if now-v.at>600 then sessions[k]=nil else count+=1 end end
if input.action=="close" then sessions[input.token]=nil return H:JSONEncode({closed=true}) end
if not sessions[input.token] then if count>=8 then error("Muitas capturas de leitura") end sessions[input.token]={at=now} end
local s=sessions[input.token] s.at=now
local result={dataModel=game:GetDebugId(0),universeId=tostring(game.GameId)}
if input.action=="stores" then
 if input.first then s.list=D:ListDataStoresAsync("",25) else if not s.list or s.list.IsFinished then error("Página encerrada") end s.list:AdvanceToNextPageAsync() end
 local items={} for _,v in ipairs(s.list:GetCurrentPage()) do table.insert(items,{name=v.DataStoreName}) end
 result.items=items result.finished=s.list.IsFinished
elseif input.action=="keys" then
 if input.first then
  local options=Instance.new("DataStoreOptions") options.AllScopes=true
  s.store=D:GetDataStore(input.name,"",options) s.name=input.name s.ordered=false s.keys=s.store:ListKeysAsync("",25,"",true)
 else if s.name~=input.name or not s.keys or s.keys.IsFinished then error("Página encerrada") end s.keys:AdvanceToNextPageAsync() end
 local items={} for _,v in ipairs(s.keys:GetCurrentPage()) do table.insert(items,{key=v.KeyName}) end
 result.items=items result.finished=s.keys.IsFinished
elseif input.action=="read" then
 if s.name~=input.name or s.ordered or not s.store then error("DataStore não selecionado") end
 local options=Instance.new("DataStoreGetOptions") options.UseCache=false
 local value,info=s.store:GetAsync(input.key,options)
 result.key=input.key result.present=value~=nil
 if value~=nil then result.valueJson=H:JSONEncode(value) end
 if info then result.version=info.Version result.created=info.CreatedTime result.updated=info.UpdatedTime result.metadataJson=H:JSONEncode(info:GetMetadata()) result.userIds=info:GetUserIds() end
elseif input.action=="ordered" then
 if input.first then s.ordered=true s.name=input.name s.scope=input.scope s.keys=D:GetOrderedDataStore(input.name,input.scope):GetSortedAsync(true,25)
 else if not s.ordered or s.name~=input.name or s.scope~=input.scope or s.keys.IsFinished then error("Página encerrada") end s.keys:AdvanceToNextPageAsync() end
 result.items=s.keys:GetCurrentPage() result.finished=s.keys.IsFinished
else error("Consulta não permitida") end
local encoded=H:JSONEncode(result) if #encoded>5500000 then error("Página grande demais; captura não confirmada") end return encoded
`;}

export async function captureDataStores(gateway,vault,{apiAccessConfirmed=false,ordered=[]}={}){
 if(apiAccessConfirmed!==true)throw new AppError('Confirme que habilitou o acesso do Studio às APIs no lugar selecionado.',409);
 if(!Array.isArray(ordered)||ordered.length>20||ordered.some(v=>!v||Object.keys(v).some(k=>!['name','scope'].includes(k))||[v.name,v.scope].some(x=>typeof x!=='string'||!x.length||x.length>100||/[\x00-\x1f]/.test(x))))throw new AppError('Lista de ordered DataStores inválida.');
 const s=gateway.requireSelection(),catalog=await gateway.catalog();if(!catalog.universeId||!catalog.placeId)throw new AppError('Selecione o universo publicado que deseja consultar.',409);
 const token=randomUUID(),universeId=String(catalog.universeId),started=Date.now(),stores=[],errors=[],attachments=[],names=new Set();let count=0,total=0,listed=false;
 const query=async args=>{if(Date.now()-started>300000)throw new AppError('Captura atingiu cinco minutos.',408);if(gateway.requireSelection().nonce!==s.nonce)throw new AppError('Studio mudou durante a captura.',409);const r=await gateway.bridge.execute(s.studio,dataStoreCode({dataModel:s.dataModel,universeId,token,...args}));if(r.dataModel!==s.dataModel||r.universeId!==universeId)throw new AppError('Resposta pertence a outra sessão ou universo.',409);return r;};
 const pages=async(action,args,visit)=>{let previous='',done=false;for(let p=0;p<200;p++){const r=await query({action,...args,first:p===0});if(!Array.isArray(r.items)||typeof r.finished!=='boolean')throw new AppError('Página de dados inválida.',502);const signature=JSON.stringify(r.items);if(p>0&&signature===previous&&!r.finished)throw new AppError('Paginação repetida.',409);previous=signature;for(const item of r.items)await visit(item);if(r.finished){done=true;break;}}if(!done)throw new AppError('Enumeração excedeu o limite de páginas.',413);};
 try{
  await pages('stores',{},item=>{if(typeof item.name!=='string'||!item.name||item.name.length>100||names.has(item.name)||stores.length>=100)throw new AppError('Lista de DataStores incompleta ou duplicada.',409);names.add(item.name);stores.push({name:item.name,type:'standard',allScopes:true});});listed=true;
  for(const store of [...stores,...ordered.map(v=>({...v,type:'ordered',allScopes:false}))]){
   const entries=[],seen=new Set();let complete=false;try{await pages(store.type==='ordered'?'ordered':'keys',{name:store.name,...(store.type==='ordered'?{scope:store.scope}:{})},async item=>{if(typeof item.key!=='string'||!item.key||item.key.length>2048||seen.has(item.key)||++count>5000)throw new AppError('Chave repetida ou limite de 5000 entradas atingido.',409);seen.add(item.key);const entry=store.type==='ordered'?item:await query({action:'read',name:store.name,key:item.key});if(store.type==='standard'&&(entry.key!==item.key||typeof entry.present!=='boolean'||entry.present&&typeof entry.valueJson!=='string'))throw new AppError('Entrada inválida.',502);if(entry.valueJson!==undefined)JSON.parse(entry.valueJson);total+=Buffer.byteLength(JSON.stringify(entry));if(total>192*1024*1024||Buffer.byteLength(JSON.stringify(entries))+Buffer.byteLength(JSON.stringify(entry))>MAX_ATTACHMENT-10000)throw new AppError('Limite seguro da captura atingido.',413);entries.push(entry);});complete=true;}catch(e){errors.push({name:store.name,type:store.type,message:e.message});}
   const capture={format:'GameDev-DataStore-Engine-v1',universeId,store,started,completed:Date.now(),atomicSnapshot:false,completeEnumeration:complete,entries};const row=await vault.import({name:'DataStore-'+randomUUID()+'.json',kind:'player-export',bytes:Buffer.from(JSON.stringify(capture)),metadata:{universeId,store,entryCount:entries.length,completeEnumeration:complete,atomicSnapshot:false}});attachments.push({id:row.id,hash:row.hash,store,complete,entries:entries.length});
  }
 }catch(e){errors.push({stage:listed?'capture':'enumeration',message:e.message});}
 finally{try{await gateway.bridge.execute(s.studio,dataStoreCode({dataModel:s.dataModel,universeId,token,action:'close'}));}catch{}}
 const manifest={format:'GameDev-DataStore-Coverage-v1',universeId,started,completed:Date.now(),standardStoresEnumerated:listed,standardComplete:listed&&attachments.filter(v=>v.store.type==='standard').length===stores.length&&attachments.filter(v=>v.store.type==='standard').every(v=>v.complete),orderedDiscovery:'explicit-list-only',orderedRequested:ordered.length,atomicSnapshot:false,attachments,errors,note:'Cópias somente leitura no intervalo informado. Ordered DataStores precisam constar na lista. Não inclui versões históricas apagadas, MemoryStore ou dados fora deste universo. Recuperação exporta cópias; não escreve sobre jogadores em produção.'};
 const row=await vault.import({name:'Cobertura-DataStores-'+Date.now()+'.json',kind:'player-export',bytes:Buffer.from(JSON.stringify(manifest)),metadata:{universeId,manifest:true,standardComplete:manifest.standardComplete,errors:errors.length}});return{manifestId:row.id,...manifest};
}
