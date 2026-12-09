import {FakeStudio} from './studio.mjs';
import {terrainHash} from '../../src/roblox/terrain-model.mjs';
export const region={min:[0,0,0],max:[8,8,8]};
export const terrainPlan={kind:'terrain',region,brushes:[{shape:'box',mode:'add',min:[0,0,0],max:[8,8,8],material:'Grass'}]};
export class TerrainStudio extends FakeStudio {
 constructor(){super();this.palette=Array(64).fill(false);for(const [i,name]of ['Air','Water','Grass','Rock'].entries())this.palette[i]={material:name,variant:'',color:[.3,.4,.5]};this.state={region,palette:this.palette,runs:[[8,0,0,0]],terrainId:'terrain1',dataModel:this.dataModel,placeId:0,universeId:0};this.markers=new Map();this.terrainCalls=0;}
 async fence(studio,dataModel,epoch){this.epoch=epoch;return{version:1,dataModel,epoch,active:0,acknowledged:true};}
 async terrain(studio,action,p){if(action==='read')return {...structuredClone(this.state),dataModel:this.dataModel,...(p.attribute?{marker:this.markers.get(p.attribute)}:{})};
  this.terrainCalls++;await this.beforeTerrain?.(p);if(this.epoch!==p.epoch||terrainHash(p.before)!==terrainHash(this.state))return{status:'rejected',reason:'Terrain ou paleta mudou'};
  this.state=structuredClone(p.after);if(!this.noProof)this.markers.set(p.durable.attribute,p.durable.record);if(this.terrainTimeout)throw Error('Timeout simulado após escrita');return{status:'applied',operation:p.operationId,dataModel:this.dataModel,terrainId:this.state.terrainId,marker:p.durable.record};
 }
}
