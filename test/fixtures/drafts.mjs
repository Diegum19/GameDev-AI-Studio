import {FakeStudio} from './studio.mjs';
export class DraftStudio extends FakeStudio {
 constructor(){super();this.stored=new Map(this.sources);this.receipts=new Map();}
 async read(studio,id,dm){return {...await super.read(studio,id,dm),editorOpen:true,storedSource:this.stored.get(id)};}
 async compareAndSwap(studio,p){this.calls++;if(this.sources.get(p.id)!==p.before||this.stored.get(p.id)!==p.storedBefore)return{status:'rejected',reason:'Mudou'};this.sources.set(p.id,p.after);const result={status:'drafted',id:p.id,dataModel:this.dataModel,source:p.after};this.receipts.set(p.operationId,{operation:p.operationId,token:p.operationToken,generation:p.generation,dataModel:this.dataModel,id:p.id,result});return result;}
 async receipt(studio,dm,id){return{available:this.receipts.has(id),dataModel:this.dataModel,receipt:structuredClone(this.receipts.get(id))};}
 async observeDrafts(studio,p){await this.beforeObservation?.();return{dataModel:this.dataModel,rows:p.items.filter(v=>this.sources.has(v.id)).map(v=>({...v,source:this.sources.get(v.id),storedSource:this.stored.get(v.id)}))};}
 commit(id='module1'){this.stored.set(id,this.sources.get(id));}
}
