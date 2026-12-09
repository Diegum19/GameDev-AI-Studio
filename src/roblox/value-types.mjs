const finite=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e12;
const tuple=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(finite);
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
export function validValue(type,value,enums){
 if(type.startsWith('enum:'))return typeof value==='string'&&enums[type.slice(5)]?.includes(value);
 if(type.startsWith('ref:'))return value===false||plain(value)&&Object.keys(value).length===1&&typeof value.ref==='string'&&/^[\w-]{1,200}$/.test(value.ref);
 if(['float','double'].includes(type))return finite(value);if(['int','int64'].includes(type))return Number.isSafeInteger(value);
 if(type==='bool')return typeof value==='boolean';if(['string','ContentId','Content'].includes(type))return typeof value==='string'&&Buffer.byteLength(value)<=8192&&!value.includes('\0');
 if(['Vector2','UDim','NumberRange'].includes(type))return tuple(value,2)&&(type!=='UDim'||Number.isInteger(value[1]))&&(type!=='NumberRange'||value[0]<=value[1]);
 if(['Vector3','Color3'].includes(type))return tuple(value,3)&&(type!=='Color3'||value.every(v=>v>=0&&v<=1));
 if(['UDim2','Rect'].includes(type))return tuple(value,4)&&(type!=='UDim2'||Number.isInteger(value[1])&&Number.isInteger(value[3]));
 if(type==='CFrame')return tuple(value,12)||tuple(value,3);
 if(type==='BrickColor')return Number.isInteger(value)&&value>=1&&value<=1032;
 if(type==='PhysicalProperties')return value===false||tuple(value,5);
 if(type==='Font')return plain(value)&&Object.keys(value).every(k=>['family','weight','style'].includes(k))&&typeof value.family==='string'&&value.family.length<=512&&enums.FontWeight.includes(value.weight)&&enums.FontStyle.includes(value.style);
 if(type==='NumberSequence'||type==='ColorSequence'){const n=type==='NumberSequence'?3:4;return Array.isArray(value)&&value.length>=2&&value.length<=20&&value.every((p,i)=>tuple(p,n)&&p[0]>=0&&p[0]<=1&&(!i||p[0]>value[i-1][0])&&(type!=='ColorSequence'||p.slice(1).every(v=>v>=0&&v<=1)))&&value[0][0]===0&&value.at(-1)[0]===1;}
 if(type==='Axes'||type==='Faces')return Array.isArray(value)&&new Set(value).size===value.length&&value.every(v=>(type==='Axes'?['X','Y','Z']:['Top','Bottom','Front','Back','Left','Right']).includes(v));
 if(type==='Ray')return tuple(value,6);if(type==='DateTime')return Number.isSafeInteger(value)&&value>=0;return false;
}
export const supportedTypes=new Set(['float','double','int','int64','bool','string','ContentId','Content','Vector2','Vector3','Color3','UDim','UDim2','Rect','NumberRange','CFrame','BrickColor','PhysicalProperties','Font','NumberSequence','ColorSequence','Axes','Faces','Ray','DateTime']);
export const valuesLua=`
local function encodeValue(v)
 local t=typeof(v)
 if t=="Vector3" then return {v.X,v.Y,v.Z} elseif t=="Vector2" then return {v.X,v.Y} elseif t=="UDim2" then return {v.X.Scale,v.X.Offset,v.Y.Scale,v.Y.Offset} elseif t=="UDim" then return {v.Scale,v.Offset} elseif t=="Color3" then return {v.R,v.G,v.B} elseif t=="CFrame" then return {v:GetComponents()} elseif t=="BrickColor" then return v.Number elseif t=="Rect" then return {v.Min.X,v.Min.Y,v.Max.X,v.Max.Y}
 elseif t=="NumberRange" then return {v.Min,v.Max} elseif t=="NumberSequence" then local r={} for _,p in ipairs(v.Keypoints) do table.insert(r,{p.Time,p.Value,p.Envelope}) end return r
 elseif t=="ColorSequence" then local r={} for _,p in ipairs(v.Keypoints) do table.insert(r,{p.Time,p.Value.R,p.Value.G,p.Value.B}) end return r
 elseif t=="PhysicalProperties" then return {v.Density,v.Friction,v.Elasticity,v.FrictionWeight,v.ElasticityWeight} elseif t=="Font" then return {family=v.Family,weight=v.Weight.Name,style=v.Style.Name}
 elseif t=="Content" then return v.Uri elseif t=="DateTime" then return v.UnixTimestampMillis elseif t=="Ray" then return {v.Origin.X,v.Origin.Y,v.Origin.Z,v.Direction.X,v.Direction.Y,v.Direction.Z}
 elseif t=="Axes" then local r={} for _,n in ipairs({"X","Y","Z"}) do if v[n] then table.insert(r,n) end end return r elseif t=="Faces" then local r={} for _,n in ipairs({"Top","Bottom","Front","Back","Left","Right"}) do if v[n] then table.insert(r,n) end end return r
 elseif t=="EnumItem" then return v.Name elseif t=="Instance" then return {ref=v:GetDebugId(0)} elseif v==nil then return false elseif t=="boolean" or t=="number" or t=="string" then return v else error("Tipo sem serialização segura: "..t) end
end
local function decodeValue(t,x)
 if string.sub(t,1,5)=="enum:" then return Enum[string.sub(t,6)][x]
 elseif string.sub(t,1,4)=="ref:" then if x==false then return nil end local r=find(x.ref) if not r or not r:IsA(string.sub(t,5)) then error("Referência de instância incompatível") end return r
 elseif t=="Vector3" then return Vector3.new(table.unpack(x)) elseif t=="Vector2" then return Vector2.new(table.unpack(x)) elseif t=="Color3" then return Color3.new(table.unpack(x)) elseif t=="CFrame" then return CFrame.new(table.unpack(x)) elseif t=="UDim" then return UDim.new(table.unpack(x)) elseif t=="UDim2" then return UDim2.new(table.unpack(x)) elseif t=="Rect" then return Rect.new(table.unpack(x)) elseif t=="NumberRange" then return NumberRange.new(table.unpack(x)) elseif t=="BrickColor" then return BrickColor.new(x)
 elseif t=="NumberSequence" then local r={} for _,p in ipairs(x) do table.insert(r,NumberSequenceKeypoint.new(table.unpack(p))) end return NumberSequence.new(r)
 elseif t=="ColorSequence" then local r={} for _,p in ipairs(x) do table.insert(r,ColorSequenceKeypoint.new(p[1],Color3.new(p[2],p[3],p[4]))) end return ColorSequence.new(r)
 elseif t=="PhysicalProperties" then if x==false then return nil end return PhysicalProperties.new(table.unpack(x)) elseif t=="Font" then return Font.new(x.family,Enum.FontWeight[x.weight],Enum.FontStyle[x.style]) elseif t=="Content" then return Content.fromUri(x) elseif t=="DateTime" then return DateTime.fromUnixTimestampMillis(x)
 elseif t=="Ray" then return Ray.new(Vector3.new(x[1],x[2],x[3]),Vector3.new(x[4],x[5],x[6])) elseif t=="Axes" or t=="Faces" then local r={} for _,n in ipairs(x) do table.insert(r,Enum[t=="Axes" and "Axis" or "NormalId"][n]) end return (t=="Axes" and Axes or Faces).new(table.unpack(r))
 else return x end
end
`;
