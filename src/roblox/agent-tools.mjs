import {MEMORY_TOOLS} from '../memory.mjs';
const schema=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const string=(description,maxLength=200)=>({type:'string',description,maxLength});
export const ROBLOX_TOOLS=[
  {name:'studio_objects',description:'Consulte objetos e modelos da referência. action=catalog e id vazio lista; action=read lê um objeto. Não altera o jogo.',inputSchema:schema({action:string('catalog ou read',20),id:string('Identidade, vazio para catálogo')})},
  {name:'studio_object_propose',description:'Proponha criação de modelo/objetos/scripts ou edição de propriedades com plano JSON estruturado. Leia studio_objects antes; use expectedHash da leitura. Nenhum código é aplicado. Novos Script/LocalScript começam desativados. Reserve @structure com a coordenadora para esta etapa.',inputSchema:schema({plan:string('Plano JSON create/update',131072),expectedHash:string('Hash da leitura do objeto',64),task:string('Motivo',2000),requestId:string('Identificador',100)})},
  {name:'team_consult',description:'Converse com a coordenadora durante a tarefa. Envie uma pergunta técnica compacta para discutir planos, dúvidas, dependências ou pedir ajuda. A resposta volta à sua sessão e a discussão fica na sala da equipe. Não envie dados pessoais ou conversas privadas completas.',inputSchema:schema({question:string('Pergunta e contexto técnico necessário',6000)})},
  {name:'studio_catalog',description:'Lista os scripts do Studio selecionado pelo humano. Não altera o jogo.',inputSchema:schema({})},
  {name:'studio_read',description:'Lê conteúdo e hash atual pelo ID do catálogo. Leia antes de propor.',inputSchema:schema({id:string('Identidade local do script')})},
  {name:'studio_propose',description:'Registra uma proposta de alteração em ModuleScript existente para revisão humana. Não executa a mudança. Use expectedHash da leitura; uma mudança posterior invalida a proposta.',inputSchema:schema({id:string('ID do script'),source:string('Novo código fonte completo',131072),expectedHash:string('SHA-256 da fonte lida',64),task:string('Motivo da alteração',2000),requestId:string('ID único desta proposta',100)})}
];
export function toolsFor(role){return [...ROBLOX_TOOLS,...(role==='coordinator-local'?MEMORY_TOOLS:[])].filter(t=>role==='developer-local'||!['studio_propose','studio_object_propose','team_consult'].includes(t.name)).map(t=>({...t,annotations:{readOnlyHint:!['studio_propose','studio_object_propose','team_consult','memory_write'].includes(t.name),destructiveHint:false,openWorldHint:t.name==='team_consult',idempotentHint:t.name!=='team_consult'}}));}
export async function serveMcp(message,gateway,role,team){
  const id=message?.id??null;
  const result=value=>({jsonrpc:'2.0',id,result:value});
  const error=(code,text)=>({jsonrpc:'2.0',id,error:{code,message:text}});
  if(message?.jsonrpc!=='2.0'||typeof message.method!=='string')return error(-32600,'Requisição MCP inválida.');
  if(message.method==='notifications/initialized')return null;
  if(message.method==='initialize')return result({protocolVersion:'2024-11-05',capabilities:{tools:{listChanged:false}},serverInfo:{name:'GameDev Roblox Guard',version:'0.9.0'}});
  if(message.method==='ping')return result({});
  if(message.method==='tools/list')return result({tools:toolsFor(role)});
  if(message.method!=='tools/call')return error(-32601,'Método não permitido.');
  const tool=toolsFor(role).find(t=>t.name===message.params?.name);
  if(!tool)return error(-32601,'Ferramenta não permitida para este agente.');
  const args=message.params.arguments??{};
  if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(tool.inputSchema.properties,k))||tool.inputSchema.required.some(k=>typeof args[k]!=='string'||args[k].length>tool.inputSchema.properties[k].maxLength))return error(-32602,'Argumentos inválidos.');
  try{
    let response;
    if(tool.name.startsWith('memory_'))response=await team.memory(tool.name,args);
    else if(tool.name==='team_consult')response=await team.consult(args.question);
    else {
      let coordination;
      if(['studio_propose','studio_object_propose'].includes(tool.name) && team){const job=team.assertCoordinated();coordination={job,assert:()=>{if(team.assertCoordinated()!==job)throw new Error('A tarefa mudou durante a proposta.');}};}
      response=await gateway.callAgent(tool.name,args,role,coordination);
    }
    return result({content:[{type:'text',text:JSON.stringify(response)}]});
  }
  catch(e){return result({isError:true,content:[{type:'text',text:e.message}]});}
}
