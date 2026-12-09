import {createHash} from 'node:crypto';
import {AppError} from '../errors.mjs';

export const TERRAIN_LIMITS={resolution:4,maxVoxels:32768,maxAxis:64,maxBrushes:32,maxCoordinate:1000000};
const fail=message=>{throw new AppError(message);};
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v,allowed)=>record(v)&&Object.keys(v).every(k=>allowed.includes(k));
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(n=>finite(n,-1000000,1000000));
export function terrainRegion(value){
 if(!keys(value,['min','max'])||!vector(value.min)||!vector(value.max)||[...value.min,...value.max].some(n=>n%4!==0))fail('A região de Terrain precisa de min/max alinhados à grade de 4 studs.');
 const size=value.max.map((v,i)=>(v-value.min[i])/4);
 if(size.some(n=>n<1||n>TERRAIN_LIMITS.maxAxis)||size.reduce((a,b)=>a*b,1)>TERRAIN_LIMITS.maxVoxels)fail('Divida o Terrain em regiões de até 32768 voxels e 256 studs por eixo.');
 return {min:[...value.min],max:[...value.max]};
}
export const regionKey=r=>createHash('sha256').update(JSON.stringify(terrainRegion(r))).digest('hex');
const canonical=v=>Array.isArray(v)?v.map(canonical):record(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export const terrainHash=s=>createHash('sha256').update(JSON.stringify(canonical({region:s.region,palette:s.palette,runs:s.runs}))).digest('hex');
export function unpackTerrain(snapshot){
 const region=terrainRegion(snapshot.region),count=region.max.reduce((n,v,i)=>n*(v-region.min[i])/4,1);
 if(!Array.isArray(snapshot.palette)||snapshot.palette.length!==64||snapshot.palette.some(p=>p!==false&&(!keys(p,['material','variant','color'])||typeof p.material!=='string'||typeof p.variant!=='string'||p.variant.length>200||!Array.isArray(p.color)||p.color.length!==3||!p.color.every(n=>finite(n,0,1)))))fail('Paleta de Terrain inválida.');
 if(!Array.isArray(snapshot.runs)||snapshot.runs.length>count)fail('Cópia de Terrain inválida.');
 const cells=[];for(const run of snapshot.runs){if(!Array.isArray(run)||run.length!==4||!Number.isInteger(run[0])||run[0]<1||cells.length+run[0]>count||!Number.isInteger(run[1])||run[1]<0||run[1]>63||run.slice(2).some(n=>!Number.isInteger(n)||n<0||n>255)||snapshot.palette[run[1]]===false)fail('Voxels de Terrain inválidos.');for(let i=0;i<run[0];i++)cells.push(run.slice(1));}
 if(cells.length!==count)fail('Cópia de Terrain incompleta.');return cells;
}
export function packTerrain(snapshot,cells){
 const runs=[];for(const cell of cells){const last=runs.at(-1);if(last&&last.slice(1).every((n,i)=>n===cell[i]))last[0]++;else runs.push([1,...cell]);}return {...snapshot,runs};
}
// Models receive a bounded observation; the executor retains the complete CAS preimage.
export function terrainObservation(s){
 const cells=unpackTerrain(s),size=s.region.max.map((n,i)=>(n-s.region.min[i])/4),stride=[Math.ceil(size[0]/16),Math.ceil(size[2]/16)],columns=new Map(),materials=new Map();let index=0,solid=0,water=0;
 for(let x=0;x<size[0];x++)for(let y=0;y<size[1];y++)for(let z=0;z<size[2];z++){
  const [slot,occupancy,liquid]=cells[index++],cx=Math.floor(x/stride[0])*stride[0],cz=Math.floor(z/stride[1])*stride[1],key=cx+':'+cz;let col=columns.get(key);if(!col){col=[s.region.min[0]+cx*4,s.region.min[2]+cz*4,null,null];columns.set(key,col);}if(occupancy){solid++;materials.set(slot,(materials.get(slot)??0)+1);col[2]=Math.max(col[2]??-Infinity,s.region.min[1]+y*4+4*occupancy/255);}if(liquid){water++;col[3]=Math.max(col[3]??-Infinity,s.region.min[1]+y*4+4*liquid/255);}
 }
 return {region:s.region,hash:terrainHash(s),dataModel:s.dataModel,terrainId:s.terrainId,voxelCount:cells.length,solidVoxels:solid,waterVoxels:water,palette:s.palette,materials:[...materials].map(([slot,voxels])=>({slot,voxels})),surface:{strideStuds:stride.map(n=>n*4),columns:[...columns.values()],format:'[x,z,highestSolidY,highestWaterY]; null=ausente; até 16×16 blocos. Cavidades podem exigir outra leitura com faixa Y menor.'},note:'Observação resumida. Os três canais completos e a paleta são comparados pelo executor; hash corresponde à região integral, sem perda na proteção.'};
}
export const terrainGuide={...TERRAIN_LIMITS,read:'studio_objects action=terrain, id=JSON {min:[x,y,z],max:[x,y,z]}; devolve hash integral, paleta, contagens e resumo superior limitado; cópia integral mantida no executor. Todos os limites em studs, alinhados a 4.',proposal:'studio_object_propose plan={kind:"terrain",region:{min,max},brushes:[...]}, expectedHash da leitura. Na equipe reserve @structure. Não altera a paleta global.',brushes:{box:{shape:'box',mode:'add',min:[0,0,0],max:[32,16,32],material:'Grass',occupancy:1},sphere:{shape:'ellipsoid',mode:'subtract',center:[16,8,16],radius:[8,8,8]},water:{shape:'box',mode:'water',min:[0,0,0],max:[32,4,32],occupancy:1},paint:{shape:'box',mode:'paint',min:[0,0,0],max:[32,16,32],material:'Sand'},hill:{shape:'heightfield',mode:'add',min:[0,-16,0],max:[32,32,32],heights:[[8,12],[12,8]],material:'Grass'}},modes:'add substitui o sólido na área; subtract remove somente sólido; paint preserva ocupação/água; water preserva sólido; um voxel totalmente sólido desloca água, conforme o motor Roblox; drain remove somente água; clear remove sólido e água SOMENTE na região/forma explícita. Operações são por voxel. heights é grade X/Z interpolada, de 2..33 amostras por eixo, alturas em studs.'};
export function validateTerrainPlan(input){
 if(!keys(input,['kind','region','brushes','restoreVersion'])||input.kind!=='terrain')fail('Plano de Terrain inválido.');const region=terrainRegion(input.region);
 if(input.restoreVersion!==undefined){if(!Number.isSafeInteger(input.restoreVersion)||input.restoreVersion<1||input.brushes!==undefined)fail('Restauração de Terrain inválida.');return {kind:'terrain',region,restoreVersion:input.restoreVersion};}
 if(!Array.isArray(input.brushes)||!input.brushes.length||input.brushes.length>32)fail('Use de 1 a 32 pincéis por região.');
 const brushes=input.brushes.map(b=>{
  if(!keys(b,['shape','mode','min','max','center','radius','material','slot','occupancy','heights'])||!['box','ellipsoid','heightfield'].includes(b.shape)||!['add','subtract','paint','water','drain','clear'].includes(b.mode))fail('Pincel de Terrain inválido.');
  if(b.shape==='ellipsoid'){if(!vector(b.center)||!vector(b.radius)||b.radius.some(n=>n<=0||n>256)||['min','max','heights'].some(k=>k in b))fail('Elipsoide de Terrain inválido.');}
  else if(!vector(b.min)||!vector(b.max)||b.max.some((n,i)=>n<=b.min[i])||['center','radius'].some(k=>k in b))fail('Limites do pincel inválidos.');
  if(b.shape==='heightfield'){const h=b.heights;if(!Array.isArray(h)||h.length<2||h.length>33||!Array.isArray(h[0])||h[0].length<2||h[0].length>33||h.some(row=>!Array.isArray(row)||row.length!==h[0].length||row.some(n=>!finite(n,b.min[1],b.max[1]))))fail('Grade de alturas inválida.');}else if(b.heights!==undefined)fail('Alturas exigem heightfield.');
  if(b.occupancy!==undefined&&!finite(b.occupancy,0,1))fail('Ocupação precisa estar entre 0 e 1.');
  if(['add','paint'].includes(b.mode)){if((typeof b.material!=='string'||!b.material||b.material.length>100)&&!Number.isInteger(b.slot))fail('Escolha um material ou slot existente.');if(b.slot!==undefined&&(!Number.isInteger(b.slot)||b.slot<2||b.slot>63))fail('Slot sólido inválido.');}
  else if(b.material!==undefined||b.slot!==undefined)fail('Este pincel não aceita material sólido.');
  const lo=b.shape==='ellipsoid'?b.center.map((n,i)=>n-b.radius[i]):b.min,hi=b.shape==='ellipsoid'?b.center.map((n,i)=>n+b.radius[i]):b.max;
  if(lo.some((n,i)=>n<region.min[i])||hi.some((n,i)=>n>region.max[i]))fail('O pincel precisa caber na região lida.');
  return structuredClone(b);
 });return {kind:'terrain',region,brushes};
}
function height(b,x,z){const u=(x-b.min[0])/(b.max[0]-b.min[0])*(b.heights.length-1),v=(z-b.min[2])/(b.max[2]-b.min[2])*(b.heights[0].length-1),i=Math.min(Math.floor(u),b.heights.length-2),j=Math.min(Math.floor(v),b.heights[0].length-2),a=u-i,c=v-j;return b.heights[i][j]*(1-a)*(1-c)+b.heights[i+1][j]*a*(1-c)+b.heights[i][j+1]*(1-a)*c+b.heights[i+1][j+1]*a*c;}
export function brushTerrain(before,input){
 const plan=validateTerrainPlan(input),cells=unpackTerrain(before);if(regionKey(plan.region)!==regionKey(before.region))fail('Região diferente da leitura.');let changed=0;
 const brushes=plan.brushes.map(b=>{let slot=b.slot;if(['add','paint'].includes(b.mode)){slot??=before.palette.findIndex(p=>p&&p.material===b.material&&!p.variant);if(slot<2||!before.palette[slot]||b.material&&before.palette[slot].material!==b.material)fail('Material/slot não configurado neste Terrain. A paleta global não será alterada.');}return {...b,slot};});
 const size=before.region.max.map((n,i)=>(n-before.region.min[i])/4);let index=0;
 for(let x=0;x<size[0];x++)for(let y=0;y<size[1];y++)for(let z=0;z<size[2];z++){
  const p=[x,y,z].map((n,i)=>before.region.min[i]+4*n+2),old=cells[index],cell=[...old];
  for(const b of brushes){let inside=b.shape==='ellipsoid'?p.reduce((n,v,i)=>n+((v-b.center[i])/b.radius[i])**2,0)<=1:p.every((n,i)=>n>=b.min[i]&&n<b.max[i]);let occupancy=Math.floor((b.occupancy??1)*255+1e-9);if(inside&&b.shape==='heightfield'){const h=height(b,p[0],p[2]);inside=p[1]-2<h;occupancy=Math.floor(Math.min(1,Math.max(0,(h-(p[1]-2))/4))*(b.occupancy??1)*255+1e-9);}if(!inside)continue;
   if(b.mode==='add'){cell[0]=occupancy?b.slot:0;cell[1]=occupancy;}else if(b.mode==='subtract'){cell[0]=0;cell[1]=0;}else if(b.mode==='paint'&&cell[1])cell[0]=b.slot;else if(b.mode==='water')cell[2]=occupancy;else if(b.mode==='drain')cell[2]=0;else if(b.mode==='clear'){cell[0]=0;cell[1]=0;cell[2]=0;}
  }if(cell[1]===255)cell[2]=0; // Native Terrain displaces liquid in completely solid voxels.
  if(cell.some((n,i)=>n!==old[i]))changed++;cells[index++]=cell;
 }
 if(!changed)fail('O plano não altera nenhum voxel.');return {after:packTerrain(before,cells),changed};
}
