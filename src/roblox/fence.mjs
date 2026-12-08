import {luaString} from './templates.mjs';

// One state for all guarded dispatches in this VM. Rotation never replaces active calls.
export function fenceCode(dataModel,rotate){return `
local H=game:GetService("HttpService")
if game:GetDebugId(0)~=${luaString(dataModel)} then error("DataModel alterado") end
if shared.__GameDevAIFence==nil then shared.__GameDevAIFence={version=1,epoch=H:GenerateGUID(false),active={},seen={}} end
local f=shared.__GameDevAIFence
if f.version~=1 then error("Protocolo de barreira incompatível") end
${rotate?`f.epoch=${luaString(rotate)} f.seen={}`:''}
local function count() local n=0 for _,_ in pairs(f.active) do n+=1 end return n end
${rotate?'local untilTime=os.clock()+4 while count()>0 and os.clock()<untilTime do task.wait(0.05) end':''}
return H:JSONEncode({version=1,dataModel=game:GetDebugId(0),epoch=f.epoch,active=count(),acknowledged=count()==0})
`;}

export function dispatchGuard({epoch,operationToken}){return epoch?`
local fence=shared.__GameDevAIFence
local dispatch=${luaString(operationToken)}
if type(fence)=="table" and fence.active[dispatch] then return emit({status="uncertain",reason="O mesmo despacho ainda está ativo; bloqueio mantido."}) end
if type(fence)~="table" or fence.version~=1 or fence.epoch~=${luaString(epoch)} then return emit({status="rejected",reason="Geração nativa encerrada; releia e revise."}) end
if fence.seen[dispatch] then return emit({status="uncertain",reason="Despacho já recebido; consulte o comprovante ou revise o estado, sem repetir."}) end
local count=0 for _,_ in pairs(fence.seen) do count+=1 end
if count>=4096 then return emit({status="rejected",reason="Renove a sessão de escrita."}) end
fence.seen[dispatch]=true fence.active[dispatch]=true
local function epochValid() return fence==shared.__GameDevAIFence and fence.epoch==${luaString(epoch)} end
local function finished() fence.active[dispatch]=nil end
`:'local function epochValid() return true end\nlocal function finished() end\n';}

export const finishDispatch=`
end
local ok,result=xpcall(run,function() return "Falha nativa; inspecione o estado antes de continuar." end)
if not ok then return complete({status="uncertain",reason=result}) end
return result
`;
