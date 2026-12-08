import {startTeamWorker} from '../src/team/worker.mjs';
import {fakeRuntime} from '../test/fixtures/team-runtime.mjs';
import {fakeStudioRuntime} from '../test/fixtures/team-studio-runtime.mjs';
let worker;
process.on('message',async message=>{
  if(message.type==='start'){
    try{worker=await startTeamWorker({...message.options,runtimeFactory:message.real?undefined:message.studio?fakeStudioRuntime:fakeRuntime});process.send?.({type:'ready',memberId:message.options.credentials.memberId,simulation:!message.real});}
    catch(e){process.send?.({type:'failed',error:e.message});process.exitCode=1;}
  }
  if(message.type==='stop'){await worker?.close();process.send?.({type:'stopped'});process.disconnect();}
  if(message.type==='inspect')process.send?.({type:'inspection',status:worker?.status,error:worker?.lastError,main:worker?.runtime.client?.inventorySummary??null,helper:worker?.runtime.helper?.inventorySummary??null});
});
process.on('disconnect',()=>{worker?.close().finally(()=>process.exit());});
