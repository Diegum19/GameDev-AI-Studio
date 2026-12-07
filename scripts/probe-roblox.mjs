import {RobloxBridge} from '../src/roblox/bridge.mjs';
const b=new RobloxBridge();
try{const studios=await b.list();console.log(JSON.stringify({studios},null,2));for(const studio of studios.filter(s=>s.mode==='Edit' && s.persistedToCloud===false))console.log(JSON.stringify({studio:studio.id,catalog:await b.catalog(studio.id)},null,2));}finally{b.close();}
