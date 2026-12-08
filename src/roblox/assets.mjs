import {AppError} from '../errors.mjs';
import {luaString} from './templates.mjs';
import {MAX_ATTACHMENT} from '../attachments.mjs';

const content={MeshPart:['MeshId','TextureID'],SpecialMesh:['MeshId','TextureId'],Decal:['Texture'],Texture:['Texture'],ImageLabel:['Image'],ImageButton:['Image','HoverImage','PressedImage'],Sound:['SoundId'],Animation:['AnimationId'],VideoFrame:['Video'],ParticleEmitter:['Texture'],Beam:['Texture'],Trail:['Texture'],SurfaceAppearance:['ColorMap','MetalnessMap','NormalMap','RoughnessMap'],Sky:['SkyboxBk','SkyboxDn','SkyboxFt','SkyboxLf','SkyboxRt','SkyboxUp','MoonTextureId','SunTextureId'],Shirt:['ShirtTemplate'],Pants:['PantsTemplate'],ShirtGraphic:['Graphic'],CharacterMesh:['MeshId','BaseTextureId','OverlayTextureId'],PackageLink:['PackageId']};
export function assetInventoryCode(dataModel){return `
local H=game:GetService("HttpService") local E=game:GetService("ScriptEditorService")
if game:GetDebugId(0)~=${luaString(dataModel)} then error("DataModel alterado") end
local schema=H:JSONDecode(${luaString(JSON.stringify(content))})
local all=game:GetDescendants() if #all>100000 then error("Lugar excede limite") end
local roots={Workspace=true,ServerScriptService=true,ServerStorage=true,ReplicatedStorage=true,ReplicatedFirst=true,StarterGui=true,StarterPlayer=true,Lighting=true,SoundService=true,MaterialService=true,TextChatService=true,Teams=true}
local function allowed(v) local p=v while p and p.Parent~=game do p=p.Parent end return p and roots[p.Name]==true end
local refs={} local unread={} local sources=0 local truncated=false
local function add(v,p,x,confidence) if #refs>=10000 then truncated=true return end if type(x)=="number" and x>0 then x="rbxassetid://"..tostring(x) end if type(x)=="string" and #x>0 and #x<=8192 then table.insert(refs,{path=v:GetFullName(),property=p,value=x,confidence=confidence or "property"}) end end
for i,v in ipairs(all) do
 if allowed(v) then
 for _,p in ipairs(schema[v.ClassName] or {}) do local ok,x=pcall(function() return v[p] end) if ok then add(v,p,x) else table.insert(unread,{path=v:GetFullName(),property=p}) end end
 if v:IsA("LuaSourceContainer") then local ok,source=pcall(function() return E:GetEditorSource(v) end)
  if ok and #source<=131072 and sources+#source<=2000000 then sources+=#source
   for id in string.gmatch(source,"rbxassetid://(%d+)") do add(v,"Source literal","rbxassetid://"..id,"source-candidate") end
   for id in string.gmatch(source,"require%s*%(%s*(%d+)%s*%)") do add(v,"require literal","rbxassetid://"..id,"source-candidate") end
  else table.insert(unread,{path=v:GetFullName(),property="Source"}) end
 end
 end
 if i%1000==0 then task.wait() end
end
return H:JSONEncode({dataModel=game:GetDebugId(0),placeId=game.PlaceId,universeId=game.GameId,refs=refs,unread=unread,truncated=truncated,scanned=#all,propertyClasses=${Object.keys(content).length}})
`;}

export function assetReference(value){
 if(typeof value!=='string')return{kind:'unresolved'};if(value.startsWith('rbxasset://'))return{kind:'builtin'};
 let m=value.match(/^rbxassetid:\/\/([1-9][0-9]{0,19})$/);if(m)return{kind:'asset',assetId:m[1]};
 try{const url=new URL(value);if(['www.roblox.com','roblox.com','assetdelivery.roblox.com'].includes(url.hostname)&&url.protocol==='https:'&&/^\/(?:asset\/?|v[12]\/asset)$/.test(url.pathname)){const id=url.searchParams.get('id');if(/^[1-9][0-9]{0,19}$/.test(id??'')){const version=url.searchParams.get('version');return{kind:'asset',assetId:id,...(/^[1-9][0-9]{0,9}$/.test(version??'')?{version}:{})};}}}catch{}
 return{kind:'unresolved'};
}
async function limited(response,max){if(!response.ok)throw new AppError('Leitura de asset recusada (HTTP '+response.status+').',409);let size=0;const chunks=[];for await(const chunk of response.body){size+=chunk.length;if(size>max)throw new AppError('Asset excede o limite seguro.',413);chunks.push(chunk);}if(!size)throw new AppError('Asset vazio.',502);return Buffer.concat(chunks);}
export async function downloadAsset({assetId,version,apiKey},fetcher=fetch){
 if(!/^[1-9][0-9]{0,19}$/.test(assetId??'')||version!==undefined&&!/^[1-9][0-9]{0,9}$/.test(version)||typeof apiKey!=='string'||apiKey.length<20||apiKey.length>4096||/\s/.test(apiKey))throw new AppError('Asset ou chave temporária inválidos.');
 const url='https://apis.roblox.com/asset-delivery-api/v1/assetId/'+assetId+(version?'/version/'+version:''),response=await fetcher(url,{method:'GET',headers:{'x-api-key':apiKey},redirect:'error',signal:AbortSignal.timeout(15000)});let data;try{data=JSON.parse(await limited(response,65536));}catch(e){if(e instanceof AppError)throw e;throw new AppError('Resposta de asset inválida.',502);}
 return downloadDeliveredAsset(data,fetcher);
}
export async function downloadDeliveredAsset(data,fetcher=fetch){
 let location;try{location=new URL(data.location);}catch{throw new AppError('Localização de asset ausente.',502);}if(location.protocol!=='https:'||location.username||location.password||location.port||!/(^|\.)rbxcdn\.com$/.test(location.hostname))throw new AppError('Destino de asset fora da CDN permitida.',409);
 // Never forward auth headers to the CDN, never follow a redirect to another host.
 return limited(await fetcher(location.href,{method:'GET',redirect:'error',signal:AbortSignal.timeout(30000)}),MAX_ATTACHMENT);
}
export async function inventoryAssets(gateway){const s=gateway.requireSelection(),r=await gateway.bridge.execute(s.studio,assetInventoryCode(s.dataModel));if(r.dataModel!==s.dataModel||gateway.requireSelection().nonce!==s.nonce||!Array.isArray(r.refs)||r.refs.length>10000||!Array.isArray(r.unread))throw new AppError('Inventário de assets inválido ou Studio alterado.',409);if(Number.isSafeInteger(r.placeId)&&r.placeId>0)r.refs.push({path:'game',property:'SavedPlace',value:'rbxassetid://'+r.placeId,confidence:'published-place',savedPlace:true});return{...r,refs:r.refs.map(ref=>({...ref,...assetReference(ref.value)})),note:'Inventário das classes/propriedades suportadas e candidatos literais no código. Conteúdo montado em execução, arquivos fora do lugar e dependências internas dos assets podem exigir anexos adicionais.'};}
export async function captureAssets(gateway,vault,{apiKey,authMode=apiKey?'api-key':'studio'}={},fetcher=fetch){if(!['api-key','studio'].includes(authMode))throw new AppError('Autenticação de assets inválida.');const s=gateway.requireSelection(),inventory=await inventoryAssets(gateway),started=Date.now(),items=[],seen=new Set();let bytes=0;for(const ref of inventory.refs){if(ref.kind!=='asset')continue;const key=ref.assetId+':'+(ref.version??'current');if(seen.has(key))continue;seen.add(key);if(items.length>=200||bytes>=128*1024*1024||Date.now()-started>300000){items.push({assetId:ref.assetId,version:ref.version,status:'limit'});break;}try{if(gateway.requireSelection().nonce!==s.nonce)throw new AppError('Seleção mudou.',409);const data=authMode==='studio'?await downloadDeliveredAsset(await gateway.bridge.assetLocation(s.studio,ref),fetcher):await downloadAsset({...ref,apiKey},fetcher);if(bytes+data.length>128*1024*1024)throw new AppError('Limite de 128 MiB por captura atingido.',413);bytes+=data.length;const row=await vault.import({name:(ref.savedPlace?'place-':'asset-')+ref.assetId+(ref.version?'-v'+ref.version:'')+(ref.savedPlace?'.rbxl':'.bin'),kind:'external',bytes:data,metadata:{assetId:ref.assetId,version:ref.version??null,captured:Date.now(),source:'authenticated-asset-delivery',authMode}});items.push({assetId:ref.assetId,version:ref.version,savedPlace:!!ref.savedPlace,status:'saved',id:row.id,hash:row.hash,size:row.size});}catch(e){items.push({assetId:ref.assetId,version:ref.version,status:'unavailable',message:e instanceof AppError?e.message:'Falha de rede ao ler asset.'});}}
 const pending=inventory.refs.filter(v=>v.kind==='unresolved').length,manifest={format:'GameDev-Asset-Coverage-v1',started,completed:Date.now(),placeId:inventory.placeId,universeId:inventory.universeId,inventory,items,completeKnownReferences:!inventory.truncated&&!inventory.unread.length&&!pending&&items.length===seen.size&&items.every(v=>v.status==='saved'),note:'Somente os bytes dos assets identificados e autorizados são arquivados. Assets privados/inacessíveis e referências externas não resolvidas ficam pendentes. Arquivos .bin são cópias inertes; não são executados ou enviados ao Roblox.'};const row=await vault.import({name:'Cobertura-assets-'+Date.now()+'.json',kind:'external',bytes:Buffer.from(JSON.stringify(manifest)),metadata:{manifest:true,completeKnownReferences:manifest.completeKnownReferences,saved:items.filter(v=>v.status==='saved').length}});return{manifestId:row.id,...manifest};}
