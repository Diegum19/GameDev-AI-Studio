import {startTeamWorker} from '../src/team/worker.mjs';
import {fakeRuntime} from '../test/fixtures/team-runtime.mjs';
let worker;
process.on('message',async message=>{
  if(message.type==='start'){
    try{worker=await startTeamWorker({...message.options,runtimeFactory:message.real?undefined:fakeRuntime});process.send?.({type:'ready',memberId:message.options.credentials.memberId,simulation:!message.real});}
    catch(e){process.send?.({type:'failed',error:e.message});process.exitCode=1;}
  }
  if(message.type==='stop'){await worker?.close();process.send?.({type:'stopped'});process.disconnect();}
});
process.on('disconnect',()=>{worker?.close().finally(()=>process.exit());});
