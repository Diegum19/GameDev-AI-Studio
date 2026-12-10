import {scopeLua} from './write-scope.mjs';
import {dispatchGuard,finishDispatch} from './fence.mjs';
// Apenas templates internos. Código fonte de scripts é dado, nunca código executado pelo gateway.
export function luaString(value){return '"'+[...Buffer.from(value,'utf8')].map(b=>'\\'+String(b).padStart(3,'0')).join('')+'"';}
const base=`local HttpService=game:GetService("HttpService")
local Editor=game:GetService("ScriptEditorService")
local function emit(value) return HttpService:JSONEncode(value) end
${scopeLua}
local roots={Workspace=true,ServerScriptService=true,ServerStorage=true,ReplicatedStorage=true,StarterPlayer=true,StarterGui=true,ReplicatedFirst=true,Lighting=true,SoundService=true,MaterialService=true,TextChatService=true,Teams=true}
local function allowed(instance)
 local p=instance
 while p and p.Parent~=game do p=p.Parent end
 return p and roots[p.Name]==true
end
local function metadata(s)
 return {id=s:GetDebugId(0),dataModel=game:GetDebugId(0),name=s.Name,path=s:GetFullName(),className=s.ClassName,identity=s:GetAttribute("GameDevAI_ResourceId"),project=s:GetAttribute("GameDevAI_ProjectId")}
end
local function locate(id)
 local all=game:GetDescendants()
 if #all>100000 then error("Catálogo grande demais para esta prévia.") end
 for i,s in ipairs(all) do
  if s:IsA("LuaSourceContainer") and allowed(s) and s:GetDebugId(0)==id then return s end
  if i%1000==0 then task.wait() end
 end
 return nil
end
`;
export function catalogCode(){return base+`
local items={}
local all=game:GetDescendants()
if #all>100000 then error("Catálogo grande demais.") end
local truncated=false
for i,s in ipairs(all) do
 if s:IsA("LuaSourceContainer") and allowed(s) then
  if #items>=200 then truncated=true;break end
  table.insert(items,metadata(s))
 end
 if i%1000==0 then task.wait() end
end
return emit({dataModel=game:GetDebugId(0),placeId=game.PlaceId,universeId=game.GameId,items=items,truncated=truncated})
`;}
export function readCode(id,dataModel,receiptAttribute){return base+`
if game:GetDebugId(0)~=${luaString(dataModel)} then return emit({status="rejected",reason="DataModel alterado."}) end
local s=locate(${luaString(id)})
if not s then return emit({status="rejected",reason="Script não encontrado."}) end
local result=metadata(s)
result.source=Editor:GetEditorSource(s)
${receiptAttribute?`local marker=s:GetAttribute(${luaString(receiptAttribute)}) if type(marker)=="string" and #marker<=16384 then result.receiptMarker=marker end`:""}
local storedOk,stored=pcall(function()return s.Source end) if storedOk then result.storedSource=stored end
local docOk,doc=pcall(function()return Editor:FindScriptDocument(s)end) result.editorOpen=docOk and doc~=nil
if #result.source>131072 then error("Script excede o limite desta prévia.") end
return emit(result)
`;}
// Diagnóstico somente leitura; não cria/descarta/commita rascunhos ou identidades.
export function collaborationCode(dataModel,id){return base+`
if game:GetDebugId(0)~=${luaString(dataModel)} then error("DataModel alterado.") end
local function probe(fn)
 local ok,value=pcall(fn)
 if not ok then return {available=false} end
 return {available=true,value=value}
end
local draftsService
local draftInstances
local drafts=probe(function() draftsService=game:GetService("DraftsService");draftInstances=draftsService:GetDrafts();return #draftInstances end)
local draftSet={}
if drafts.available then for _,s in ipairs(draftInstances) do draftSet[s]=true end end
local function labMetadata(s)
 local m=metadata(s)
 m.resourceGuid=s:GetAttribute("GameDevTC_ResourceId")
 local p=s.Parent
 m.parentSessionId=p and p:GetDebugId(0) or nil
 m.parentGuid=p and p:GetAttribute("GameDevTC_ResourceId") or nil
 local depth=0
 while p and p~=game and depth<64 do
  local lab=p:GetAttribute("GameDevTC_LabId")
  if type(lab)=="string" then m.labId=string.sub(lab,1,100);break end
  p=p.Parent;depth+=1
 end
 if type(m.resourceGuid)~="string" then m.resourceGuid=nil else m.resourceGuid=string.sub(m.resourceGuid,1,100) end
 if type(m.parentGuid)~="string" then m.parentGuid=nil else m.parentGuid=string.sub(m.parentGuid,1,100) end
 return m
end
local items={}
local all=game:GetDescendants()
if #all>100000 then error("Catálogo grande demais.") end
local truncated=false
for i,s in ipairs(all) do
 if s:IsA("LuaSourceContainer") and allowed(s) then
  if #items>=200 then truncated=true;break end
  table.insert(items,labMetadata(s))
 end
 if i%1000==0 then task.wait() end
end
local selected
${id?`local s=locate(${luaString(id)})
if not s then error("Script não encontrado.") end
selected=labMetadata(s)
selected.editor=probe(function() local source=Editor:GetEditorSource(s);if #source>131072 then error("Fonte grande demais") end return source end)
selected.stored=probe(function() local source=s.Source;if #source>131072 then error("Fonte grande demais") end return source end)
selected.draftPresent=drafts.available and {available=true,value=draftSet[s]==true} or {available=false}
selected.draftStatus=probe(function() return tostring(game:GetService("DraftsService"):GetDraftStatus(s)) end)
selected.editors=probe(function() return #game:GetService("DraftsService"):GetEditors(s) end)
selected.engineIdentity=probe(function() return tostring(s.UniqueId) end)` : ''}
return emit({dataModel=game:GetDebugId(0),placeId=game.PlaceId,universeId=game.GameId,placeVersion=game.PlaceVersion,edit=game:GetService("RunService"):IsEdit(),drafts=drafts,items=items,truncated=truncated,selected=selected})
`;}
export function completionCode({operationId,operationToken,generation,dataModel,id,epoch}){
  return dispatchGuard({epoch,operationToken})+(operationId&&operationToken&&Number.isSafeInteger(generation)?`
local function complete(result)
 finished()
 pcall(function()
  shared.__GameDevAIReceipts=shared.__GameDevAIReceipts or {}
  shared.__GameDevAIReceiptOrder=shared.__GameDevAIReceiptOrder or {}
  if shared.__GameDevAIReceipts[${luaString(operationId)}]==nil then table.insert(shared.__GameDevAIReceiptOrder,${luaString(operationId)}) end
  shared.__GameDevAIReceipts[${luaString(operationId)}]={operation=${luaString(operationId)},token=${luaString(operationToken)},generation=${generation},dataModel=${luaString(dataModel)},id=${luaString(id)},result=result}
  while #shared.__GameDevAIReceiptOrder>128 do local old=table.remove(shared.__GameDevAIReceiptOrder,1) shared.__GameDevAIReceipts[old]=nil end
 end)
 return emit(result)
end
`:'local function complete(result) finished() return emit(result) end\n')+'local function run()\n';
}
export function casCode({id,dataModel,before,after,path,expires,operationId,operationToken,generation,identity,project,epoch,cloud,storedBefore,durable}){
  if(!Number.isSafeInteger(expires))throw new Error('Prazo inválido.');
  const receipt=completionCode({id,dataModel,operationId,operationToken,generation,epoch});
  return base+receipt+`
local function permitted()
 return epochValid() and game:GetDebugId(0)==${luaString(dataModel)} and scopeValid(${cloud?`HttpService:JSONDecode(${luaString(JSON.stringify(cloud))})`:'nil'}) and game:GetService("RunService"):IsEdit() and DateTime.now().UnixTimestampMillis<${expires}
end
if not permitted() then return complete({status="rejected",reason="Sessão, modo ou prazo inválido."}) end
local s=locate(${luaString(id)})
if not s or not (s:IsA("ModuleScript") or s:IsA("Script") or s:IsA("LocalScript")) then return complete({status="rejected",reason="Tipo de script não permitido."}) end
${storedBefore!==undefined?`if s.Source~=${luaString(storedBefore)} then return complete({status="rejected",reason="Fonte compartilhada mudou desde a leitura"}) end`:cloud?'if not sharedScriptSafe(Editor,s) then return complete({status="rejected",reason="Camadas de fonte divergentes; releia antes de alterar."}) end':''}
local expected=${luaString(before)}
local replacement=${luaString(after)}
local accepted=false
local reason="Versão alterada."
${identity?`local function identityValid()
 if s:GetAttribute("GameDevAI_ResourceId")~=${luaString(identity)} or s:GetAttribute("GameDevAI_ProjectId")~=${luaString(project)} then return false end
 local all=game:GetDescendants() if #all>100000 then return false end local count=0
 for _,v in ipairs(all) do if string.lower(tostring(v:GetAttribute("GameDevAI_ResourceId")))==${luaString(identity)} and string.lower(tostring(v:GetAttribute("GameDevAI_ProjectId")))==${luaString(project)} then count+=1 end end
 return count==1
end`:''}
Editor:UpdateSourceAsync(s,function(current)
 accepted=false
 if not permitted() or not s:IsDescendantOf(game) or not allowed(s) ${storedBefore!==undefined?`or s.Source~=${luaString(storedBefore)}`:cloud?'or not sharedScriptSafe(Editor,s)':''} then reason="Sessão ou prazo inválido.";return nil end
 if s:GetDebugId(0)~=${luaString(id)} or current~=expected ${path?`or s:GetFullName()~=${luaString(path)}`:""} then reason="Versão alterada.";return nil end
 ${identity?'if not identityValid() then reason="Identidade persistente alterada ou duplicada.";return nil end':''}
 accepted=true
 return replacement
end)
if not accepted then return complete({status="rejected",reason=reason}) end
local function stamp(phase)
${durable?`s:SetAttribute(${luaString(durable.attribute)},phase=="drafted" and ${luaString(durable.drafted)} or ${luaString(durable.applied)})`:''}
end
local actual=Editor:GetEditorSource(s)
if actual~=replacement then return complete({status="uncertain",reason="Editor divergiu após a escrita"}) end
${cloud||storedBefore!==undefined?'local deadline=os.clock()+1 while s.Source~=replacement and Editor:GetEditorSource(s)==replacement and permitted() and os.clock()<deadline do task.wait(0.05) end if s.Source~=replacement then stamp("drafted") return complete({status="drafted",id=s:GetDebugId(0),dataModel=game:GetDebugId(0),source=actual,storedSource=s.Source,reason="Rascunho preparado no editor; aguarda commit/sincronização do Studio"}) end':''}
stamp("applied")
return complete({status="applied",id=s:GetDebugId(0),dataModel=game:GetDebugId(0),source=actual})
`+finishDispatch;}

export function receiptCode(dataModel,operationId){return base+`
if game:GetDebugId(0)~=${luaString(dataModel)} then error("DataModel alterado.") end
local ok,record=pcall(function() return shared.__GameDevAIReceipts and shared.__GameDevAIReceipts[${luaString(operationId)}] end)
return emit({available=ok and type(record)=="table",receipt=ok and record or nil,dataModel=game:GetDebugId(0)})
`;}
