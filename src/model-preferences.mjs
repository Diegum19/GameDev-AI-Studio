import {AppError} from './errors.mjs';
import {CodexClient} from './codex.mjs';

export const MODEL_ROLES=['developer','coordinator'];
const efforts=new Set(['none','minimal','low','medium','high','xhigh','max']);
// Native automatic delegation is outside the four coordinated roles of this app.
export function normalizeModels(rows){
 if(!Array.isArray(rows)||rows.length>500)throw new AppError('Catálogo de modelos inválido.',502);
 const seen=new Set();return rows.filter(m=>m&&!m.hidden).map(m=>{if(typeof m.model!=='string'||!m.model||m.model.length>200||seen.has(m.model)||typeof m.displayName!=='string')throw new AppError('Identidade de modelo inválida.',502);seen.add(m.model);const supported=[...new Set((m.supportedReasoningEfforts??[]).map(v=>v.reasoningEffort).filter(v=>efforts.has(v)))];return{model:m.model,name:m.displayName.slice(0,160),isDefault:m.isDefault===true,efforts:supported,defaultEffort:supported.includes(m.defaultReasoningEffort)?m.defaultReasoningEffort:null};});
}

export class ModelPreferences{
 constructor(store,{client=new CodexClient(),cacheMs=60000}={}){this.store=store;this.client=client;this.cacheMs=cacheMs;this.cached=null;this.loading=null;}
 get(role){if(!MODEL_ROLES.includes(role))throw new AppError('Papel de IA inválido.');const row=this.store.db.prepare('SELECT * FROM model_preferences WHERE role=?').get(role);return row?{model:row.model,effort:row.effort,revision:row.revision}:{model:null,effort:null,revision:0};}
 snapshot(){return Object.fromEntries(MODEL_ROLES.map(role=>[role,this.get(role)]));}
 async catalog({refresh=false}={}){if(!refresh&&this.cached&&Date.now()-this.cached.at<this.cacheMs)return this.cached.models;if(this.loading)return this.loading;this.loading=(async()=>{const account=await this.client.account();if(account.type!=='chatgpt')throw new AppError('Entre no Codex com sua conta ChatGPT para consultar os modelos disponíveis.',409);const models=normalizeModels(await this.client.models());if(!models.length)throw new AppError('Nenhum modelo disponível nesta conta.',409);this.cached={at:Date.now(),models};return models;})();try{return await this.loading;}finally{this.loading=null;}}
 async resolve(role,saved=this.get(role)){if(saved.revision===0&&saved.model===null&&saved.effort===null)return undefined;const models=await this.catalog(),model=saved.model?models.find(m=>m.model===saved.model):models.find(m=>m.isDefault)??models[0];if(!model)throw new AppError('O modelo escolhido não aparece mais nesta conta. Escolha outro em Modelos e esforço.',409);const effort=saved.effort??model.defaultEffort;if(effort!==null&&!model.efforts.includes(effort))throw new AppError('O esforço escolhido não é mais compatível com este modelo. Revise Modelos e esforço.',409);return{model:model.model,effort};}
 async save({role,model,effort,revision},{assert=()=>{}}={}){assert();if(!MODEL_ROLES.includes(role)||model!==null&&(typeof model!=='string'||!model.length||model.length>200)||effort!==null&&!efforts.has(effort)||!Number.isSafeInteger(revision)||revision<0)throw new AppError('Seleção de modelo ou esforço inválida.');await this.catalog({refresh:true});await this.resolve(role,{model,effort});return this.store.transaction(()=>{assert();const current=this.get(role);if(current.revision!==revision)throw new AppError('Esta seleção mudou em outra janela. Atualize antes de salvar.',409);this.store.db.prepare('INSERT INTO model_preferences VALUES (?,?,?,?) ON CONFLICT(role) DO UPDATE SET model=excluded.model,effort=excluded.effort,revision=excluded.revision').run(role,model,effort,revision+1);this.store.event('initial','models.changed',{role,model,effort});return this.get(role);});}
 async close(){await this.client.close();}
}
