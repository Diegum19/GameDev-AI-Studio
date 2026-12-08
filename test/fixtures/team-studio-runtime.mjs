export function fakeStudioRuntime({name,tools}){
  async function read(helper=false){const cat=await tools.studio('studio_catalog',{},helper),item=cat.items[0];return tools.studio('studio_read',{id:item.id,shareId:cat.shareId},helper);}
  return{async initialize(){},async question(){return 'Confira a fonte de referência e oriente uma alteração mínima, sem sobrescritas.';},async finish(task){
    const r=await read();if(task.question.includes('PEER_HELP')&&!task.resumeOf){const {members}=await tools.state();for(const peer of members.filter(m=>m.name!==name&&m.online).slice(0,2))await tools.askPeer('Confira a fonte e recomende um teste mínimo.',peer.id);}
    const op=await tools.studio('studio_propose',{id:r.id,shareId:r.shareId,expectedHash:r.hash,source:r.source+`-- proposta da IA de ${name}\n`,task:'Comentário isolado de prova',requestId:'proposal-'+task.id});return op.waiting?'Aguardando a vez no recurso.':'Proposta preparada para revisão: '+op.id;
  },async help(){const r=await read(true);return 'Conferi a fonte '+r.hash+'. Preserve o retorno do módulo.';},async close(){}};
}
