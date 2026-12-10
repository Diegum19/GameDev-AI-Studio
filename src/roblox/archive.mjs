import {AppError} from '../errors.mjs';
export const archival=plan=>['archive','restore-archive'].includes(plan.kind);
const equal=(a,b)=>typeof a==='number'&&typeof b==='number'?a===b||Math.fround(a)===Math.fround(b):Array.isArray(a)&&Array.isArray(b)?a.length===b.length&&a.every((v,i)=>equal(v,b[i])):a&&b&&typeof a==='object'&&typeof b==='object'?Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k])):a===b;
export function verifyArchiveTree(before,after,{restoring=false,operation,original,parentId}={}){
 const basis=restoring?original:before;
 const visit=(b,a,root=false)=>{if(!a||a.id!==b.id||a.dataModel!==b.dataModel||a.className!==b.className||a.identity!==b.identity||a.project!==b.project||a.source!==b.source||a.childrenNodes?.length!==b.childrenNodes?.length||!equal(a.children,b.children)||a.path!==after.path+b.path.slice(basis.path.length)||!root&&(a.parentId!==b.parentId||a.archivedBy!==b.archivedBy))throw new AppError('A estrutura removida divergiu do snapshot.',409);const props={...b.properties};if(['Script','LocalScript'].includes(b.className))props.Enabled=restoring?b.properties.Enabled:false;if(!equal(a.properties,props))throw new AppError('As propriedades da remoção divergem.',409);if(root){if(a.parentId!==parentId||a.archivedBy!==(restoring?undefined:operation))throw new AppError('Destino de remoção/restauração incorreto.',409);}for(const c of b.childrenNodes??[])visit(c,a.childrenNodes.find(v=>v.id===c.id));};visit(basis,after,true);
}
export const archiveApplyLua=`
elseif plan.kind=="archive" or plan.kind=="restore-archive" then
 local count=0
 local function tree(v) count+=1 if count>100 then error("Grupo excede 100 objetos") end local r=snapshot(v) r.childrenNodes={} for _,c in ipairs(v:GetChildren()) do table.insert(r.childrenNodes,tree(c)) end return r end
 if target.Parent==game or not equal(tree(target),input.before) then return complete({status="rejected",reason="Grupo ou filhos mudaram antes da remoção"}) end
 for _,v in ipairs(target:GetDescendants()) do if not schema[v.ClassName] then return complete({status="rejected",reason="Grupo contém classe fora da cobertura recuperável"}) end if input.cloud and v:IsA("LuaSourceContainer") and not sharedScriptSafe(E,v) then return complete({status="rejected",reason="Grupo tem script aberto ou rascunho"}) end end
 local storage=game:GetService("ServerStorage")
 local folderName="GameDevAI_Archive_"..string.sub(input.project,1,8)
 local folder=nil local matches=0 for _,v in ipairs(storage:GetChildren()) do if v.Name==folderName then folder=v matches+=1 end end
 if matches>1 or (folder and (not folder:IsA("Folder") or folder:GetAttribute("GameDevAI_ArchiveSpace")~=input.project)) then return complete({status="rejected",reason="Pasta de recuperação ambígua"}) end
 if plan.kind=="archive" then
  if target:GetAttribute("GameDevAI_ArchivedBy")~=nil or target==folder or (folder and target:IsDescendantOf(folder)) then return complete({status="rejected",reason="Objeto já está arquivado"}) end
  if not folder then folder=Instance.new("Folder") folder.Name=folderName folder:SetAttribute("GameDevAI_ArchiveSpace",input.project) folder.Parent=storage end
  local function disable(v) if v:IsA("Script") or v:IsA("LocalScript") then v.Enabled=false end for _,c in ipairs(v:GetChildren()) do disable(c) end end
  disable(target) target:SetAttribute("GameDevAI_ArchivedBy",input.operation) target.Parent=folder
  count=0 return complete({status="applied",operation=input.operation,archiveFolderId=folder:GetDebugId(0),state=tree(target),dataModel=game:GetDebugId(0)})
 else
  local origin=input.archiveOrigin local destination=origin and find(origin.parentId)
  if not folder or target.Parent~=folder or target:GetAttribute("GameDevAI_ArchivedBy")~=plan.archiveId or not destination or not equal(snapshot(destination),input.destination) or destination:FindFirstChild(origin.properties.Name) then return complete({status="rejected",reason="Origem da restauração mudou ou está ocupada"}) end
  local function restoreFlags(v,n) if v:GetDebugId(0)~=n.id then error("Identidade do grupo mudou") end if v:IsA("Script") or v:IsA("LocalScript") then v.Enabled=n.properties.Enabled end for _,c in ipairs(v:GetChildren()) do local prior=nil for _,p in ipairs(n.childrenNodes or {}) do if p.id==c:GetDebugId(0) then prior=p break end end if not prior then error("Filho não reconhecido") end restoreFlags(c,prior) end end
  target.Parent=destination restoreFlags(target,origin) target:SetAttribute("GameDevAI_ArchivedBy",nil)
  count=0 return complete({status="applied",operation=input.operation,state=tree(target),dataModel=game:GetDebugId(0)})
 end
`;
