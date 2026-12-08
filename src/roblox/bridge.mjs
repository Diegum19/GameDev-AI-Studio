import {objectCode} from './objects.mjs';
import {officialRobloxClient,mcpJson} from './stdio.mjs';
import {catalogCode,readCode,casCode,collaborationCode,receiptCode} from './templates.mjs';
import {AppError} from '../errors.mjs';

export class RobloxBridge{
  constructor(client){this.client=client;}
  async call(name,args){this.client??=officialRobloxClient();return mcpJson(await this.client.call(name,args));}
  async list(){const value=await this.call('list_roblox_studios',{});if(!Array.isArray(value.studios))throw new AppError('Lista de Studios inválida.',502);return value.studios;}
  async execute(studio,code){return this.call('execute_luau',{studio_id:studio,datamodel_type:'Edit',code});}
  async catalog(studio){return this.execute(studio,catalogCode());}
  async read(studio,id,dataModel){const r=await this.execute(studio,readCode(id,dataModel));if(r.status==='rejected')throw new AppError(r.reason,409);return r;}
  async collaboration(studio,dataModel,id){return this.execute(studio,collaborationCode(dataModel,id));}
  async objects(studio,action,input){return this.execute(studio,objectCode(action,input));}
  async receipt(studio,dataModel,id){return this.execute(studio,receiptCode(dataModel,id));}
  async compareAndSwap(studio,input){return this.execute(studio,casCode(input));}
  close(){this.client?.close();}
}
