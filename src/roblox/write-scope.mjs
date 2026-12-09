import {AppError} from '../errors.mjs';
export const canWrite=s=>s?.testWrites===true||s?.cloudWrites===true;
export function publicWriteScope(s){const copy={...s};delete copy.nonce;if(copy.cloud)copy.cloud={placeId:copy.cloud.placeId,universeId:copy.cloud.universeId,mode:'central-closed-scripts'};return copy;}
export const scopeLua=`
local function scopeValid(scope)
 if not scope then return game.PlaceId==0 and game.GameId==0 end
 local grant=shared.__GameDevAICloudGrant
 return type(grant)=="table" and grant.token==scope.token and grant.epoch==scope.epoch and grant.dataModel==game:GetDebugId(0) and grant.placeId==game.PlaceId and grant.universeId==game.GameId and scope.placeId==game.PlaceId and scope.universeId==game.GameId
end
local function sharedScriptSafe(editor,script)
 local ok,document=pcall(function() return editor:FindScriptDocument(script) end)
 if not ok or document~=nil then return false end
 local ok2,e=pcall(function() return editor:GetEditorSource(script) end)
 local ok3,s=pcall(function() return script.Source end)
 return ok2 and ok3 and e==s
end
`;
export function cloudAuthorizationCode(input){return `local H=game:GetService("HttpService") local p=H:JSONDecode(${JSON.stringify(JSON.stringify(input))})
if not game:GetService("RunService"):IsEdit() or game:GetDebugId(0)~=p.dataModel or game.PlaceId~=p.placeId or game.GameId~=p.universeId or p.placeId<=0 or p.universeId<=0 then error("Lugar publicado mudou antes da autorização") end
local f=shared.__GameDevAIFence if not f or f.epoch~=p.epoch then error("Geração nativa mudou") end
shared.__GameDevAICloudGrant=p
return H:JSONEncode({authorized=true,dataModel=p.dataModel,placeId=game.PlaceId,universeId=game.GameId,mode="central-closed-scripts"})`;}
export function assertEnvironment(s,studio){if(studio?.mode!=='Edit')throw new AppError('Saia do Play antes de construir no projeto.',409);if(s.cloudWrites){if(studio.persistedToCloud!==true||studio.placeId!==s.cloud?.placeId||studio.universeId!==s.cloud?.universeId)throw new AppError('O lugar publicado autorizado mudou.',409);}else if(studio.persistedToCloud!==false)throw new AppError('Ambiente de teste local não publicado não está mais disponível.',409);}
