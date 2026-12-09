import {luaString,completionCode} from './templates.mjs';
import {scopeLua} from './write-scope.mjs';
import {finishDispatch} from './fence.mjs';
import {terrainRegion} from './terrain-model.mjs';

const engine=`local H=game:GetService("HttpService") local HttpService=H
local function emit(v) return H:JSONEncode(v) end
local T=workspace.Terrain
local channels={"SolidMaterialIndex","SolidOccupancy","LiquidOccupancy"}
local function equal(a,b) if type(a)~=type(b) then return false end if type(a)~="table" then return a==b end for k,v in pairs(a) do if not equal(v,b[k]) then return false end end for k,_ in pairs(b) do if a[k]==nil then return false end end return true end
local function region(p) return Region3.new(Vector3.new(table.unpack(p.min)),Vector3.new(table.unpack(p.max))) end
local function snapshot(p)
 local r=region(p) local v=T:ReadVoxelChannels(r,4,channels) local palette={}
 for i=0,63 do local material,variant,color=T:GetMaterialSlot(i) palette[i+1]=material and {material=material.Name,variant=variant,color={color.R,color.G,color.B}} or false end
 local size={(p.max[1]-p.min[1])/4,(p.max[2]-p.min[2])/4,(p.max[3]-p.min[3])/4} local runs={}
 for x=1,size[1] do for y=1,size[2] do for z=1,size[3] do
  local m=v.SolidMaterialIndex[x][y][z] local s=math.round(v.SolidOccupancy[x][y][z]*255) local l=math.round(v.LiquidOccupancy[x][y][z]*255) local last=runs[#runs]
  if last and last[2]==m and last[3]==s and last[4]==l then last[1]+=1 else table.insert(runs,{1,m,s,l}) end
 end end end
 return {region=p,palette=palette,runs=runs,terrainId=T:GetDebugId(0),dataModel=game:GetDebugId(0),placeId=game.PlaceId,universeId=game.GameId}
end
local function expand(p)
 local out={SolidMaterialIndex={},SolidOccupancy={},LiquidOccupancy={}} local size={(p.region.max[1]-p.region.min[1])/4,(p.region.max[2]-p.region.min[2])/4,(p.region.max[3]-p.region.min[3])/4} local ri=1 local left=p.runs[1][1]
 for x=1,size[1] do for _,a in pairs(out) do a[x]={} end for y=1,size[2] do for _,a in pairs(out) do a[x][y]={} end for z=1,size[3] do
  local run=p.runs[ri] out.SolidMaterialIndex[x][y][z]=run[2] out.SolidOccupancy[x][y][z]=run[3]/255 out.LiquidOccupancy[x][y][z]=run[4]/255 left-=1 if left==0 and ri<#p.runs then ri+=1 left=p.runs[ri][1] end
 end end end return out
end
`;
export function terrainCode(action,input){
 const r=terrainRegion(input.region);
 const prefix=engine+`\nlocal p=H:JSONDecode(${luaString(JSON.stringify(r))})\nif game:GetDebugId(0)~=${luaString(input.dataModel)} then error("DataModel alterado") end\n`;
 if(action==='read')return prefix+`local result=snapshot(p) ${input.attribute?`result.marker=T:GetAttribute(${luaString(input.attribute)})`:''} return emit(result)`;
 if(action!=='apply')throw new Error('Ação de Terrain inválida.');
 const {before,after,cloud,durable,expires}=input;
 if(!Number.isSafeInteger(expires))throw new Error('Prazo inválido.');
 return prefix+scopeLua+completionCode({...input,id:before.terrainId})+`
local function permitted() return epochValid() and game:GetDebugId(0)==${luaString(input.dataModel)} and T:GetDebugId(0)==${luaString(before.terrainId)} and game:GetService("RunService"):IsEdit() and scopeValid(${cloud?`H:JSONDecode(${luaString(JSON.stringify(cloud))})`:'nil'}) and DateTime.now().UnixTimestampMillis<${expires} end
if not permitted() then return complete({status="rejected",reason="Sessão, autorização ou prazo de Terrain alterado."}) end
local before=H:JSONDecode(${luaString(JSON.stringify(before))}) local after=H:JSONDecode(${luaString(JSON.stringify(after))})
local attribute=${luaString(durable.attribute)} local marker=${luaString(durable.record)}
if T:GetAttribute(attribute)~=nil then return complete({status="rejected",reason="Identificador de Terrain já despachado; consulte o comprovante."}) end
local values=expand(after)
local current=snapshot(p)
if not equal(current.runs,before.runs) or not equal(current.palette,before.palette) then return complete({status="rejected",reason="Terrain ou paleta mudou desde a leitura; nenhuma alteração foi enviada."}) end
if not permitted() then return complete({status="rejected",reason="Autorização encerrada antes da escrita."}) end
-- No yield between the last comparison and this bounded native write.
T:WriteVoxelChannels(region(p),4,values)
local actual=snapshot(p)
if not equal(actual.runs,after.runs) or not equal(actual.palette,after.palette) then return complete({status="uncertain",reason="Terrain divergiu na conferência; não repetir nem restaurar sem revisão."}) end
T:SetAttribute(attribute,marker)
${(input.prune??[]).map(m=>`if T:GetAttribute(${luaString(m.attribute)})==${luaString(m.record)} then T:SetAttribute(${luaString(m.attribute)},nil) end`).join('\n')}
return complete({status="applied",operation=${luaString(input.operationId)},dataModel=game:GetDebugId(0),terrainId=T:GetDebugId(0),marker=marker})
${finishDispatch}`;
}
