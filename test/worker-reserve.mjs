import {workerData,parentPort} from 'node:worker_threads';
import {Store} from '../src/store.mjs';
const gate=new Int32Array(workerData.gate);if(Atomics.load(gate,0)===0)Atomics.wait(gate,0,0);
const store=new Store(workerData.path);
try{store.reserve({project:'initial',resource:'same/script',owner:workerData.owner,task:workerData.owner});parentPort.postMessage({granted:true});}
catch(e){if(e.status!==409)throw e;parentPort.postMessage({granted:false});}
finally{store.close();}
