import{draftObservationCode}from'./drafts.mjs';
import{findDurableCode}from'./durable.mjs';
import {fenceCode} from './fence.mjs';
import {objectCode} from './objects.mjs';
import {terrainCode} from './terrain-code.mjs';
import {officialRobloxClient,mcpJson} from './stdio.mjs';
import {catalogCode,readCode,casCode,collaborationCode,receiptCode} from './templates.mjs';
import {AppError} from '../errors.mjs';
import {cloudAuthorizationCode} from './write-scope.mjs';

export class RobloxBridge{
  constructor(client){this.client=client;}
  async call(name,args){this.client??=officialRobloxClient();return mcpJson(await this.client.call(name,args));}
  async list(){const value=await this.call('list_roblox_studios',{});if(!Array.isArray(value.studios))throw new AppError('Lista de Studios inválida.',502);return value.studios;}
  async execute(studio,code){return this.call('execute_luau',{studio_id:studio,datamodel_type:'Edit',code});}
  async catalog(studio){return this.execute(studio,catalogCode());}
  async read(studio,id,dataModel,attribute){const r=await this.execute(studio,readCode(id,dataModel,attribute));if(r.status==='rejected')throw new AppError(r.reason,409);return r;}
  async collaboration(studio,dataModel,id){return this.execute(studio,collaborationCode(dataModel,id));}
  async objects(studio,action,input){return this.execute(studio,objectCode(action,input));}
  async observeDrafts(studio,input){return this.execute(studio,draftObservationCode(input));}
  async terrain(studio,action,input){return this.execute(studio,terrainCode(action,input));}
  async assetLocation(studio,{assetId,version}){if(!/^[1-9][0-9]{0,19}$/.test(assetId??'')||version!==undefined&&!/^[1-9][0-9]{0,9}$/.test(version))throw new AppError('Asset inválido.');this.client??=officialRobloxClient();let r;try{r=await this.client.call('open_cloud_invoke',{studio_id:studio,method:'GET',endpoint:'/asset-delivery-api/v1/assetId/'+assetId+(version?'/version/'+version:''),scopes:['legacy-asset:manage']});}catch{throw new AppError('A leitura de assets precisa da permissão legacy-asset:manage neste Studio. Habilite-a nas permissões MCP do Assistente ou use uma chave temporária autorizada.',409);}const text=(r.content??[]).filter(c=>c.type==='text').map(c=>c.text).join('\n');if(!/^GET [^\n]+ -> 200 OK/.test(text))throw new AppError('Roblox recusou a leitura autenticada do asset. Confira as permissões MCP de entrega de assets.',409);try{return JSON.parse(text.slice(text.indexOf('{')));}catch{throw new AppError('Resposta de entrega de asset inválida.',502);}}
  async findDurable(studio,input){return this.execute(studio,findDurableCode(input));}
  async fence(studio,dataModel,rotate){return this.execute(studio,fenceCode(dataModel,rotate));}
  async authorizeCloud(studio,input){return this.execute(studio,cloudAuthorizationCode(input));}
  async receipt(studio,dataModel,id){return this.execute(studio,receiptCode(dataModel,id));}
  async compareAndSwap(studio,input){return this.execute(studio,casCode(input));}
  close(){this.client?.close();}
}
