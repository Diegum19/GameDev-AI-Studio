export function fakeRuntime({name,tools}){
  return {async initialize(){},async question(){return 'Como coordenar o sistema de inventário sem conflitos?';},async finish(task){
    if(task.question.includes('PEER_HELP')){const help=await tools.askPeer('Como separar validação de itens?','auto');return `${name} recebeu ${help.answer}`;}
    return `Plano da IA de ${name}`;
  },async help(){return `Ajuda técnica da IA de ${name}: valide os itens no servidor.`;},async close(){}};
}
export const fakeCoordinator={async reply({question}){return `Orientação técnica: ${question.slice(0,100)}`;},async close(){}};
