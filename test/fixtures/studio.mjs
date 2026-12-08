export class FakeStudio{
  constructor(){this.dataModel='dm-test';this.mode='Edit';this.published=false;this.calls=0;this.sources=new Map([['module1','return {items = {}}\n'],['module2','return {valid = true}\n']]);this.now=Date.now;}
  async list(){return[{id:'studio-test',name:'Studio simulado explicitamente',mode:this.mode,persistedToCloud:this.published}];}
  async catalog(){await this.beforeCatalog?.();return{dataModel:this.dataModel,placeId:this.published?123:0,universeId:this.published?456:0,items:[...this.sources.keys()].map(id=>({id,name:id,path:'ServerScriptService.'+id,className:'ModuleScript'}))};}
  async read(studio,id,dataModel){await this.beforeRead?.(id);if(dataModel!==this.dataModel||!this.sources.has(id))throw new Error('Identidade do script alterada.');return{id,dataModel:this.dataModel,name:id,path:'ServerScriptService.'+id,className:'ModuleScript',source:this.sources.get(id)};}
  async compareAndSwap(studio,args){this.calls++;await this.beforeSwap?.(args);if(this.timeout)throw new Error('Timeout simulado após envio.');if(this.mode!=='Edit'||this.published||args.dataModel!==this.dataModel||args.before!==this.sources.get(args.id)||this.now()>=args.expires)return{status:'rejected',reason:'Fonte, prazo ou ambiente alterado.'};this.sources.set(args.id,args.after);return{status:'applied',id:args.id,dataModel:this.dataModel,source:args.after};}
  close(){}
}
