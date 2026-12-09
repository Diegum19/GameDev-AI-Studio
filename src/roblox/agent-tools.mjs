import{REPOSITORY_TOOLS}from'../github/tools.mjs';
import {MEMORY_TOOLS} from '../memory.mjs';
const schema=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const string=(description,maxLength=200)=>({type:'string',description,maxLength});
export const ROBLOX_TOOLS=[
  {name:'studio_objects',description:'Terrain: action=terrain-guide com id vazio fornece pincéis/limites; action=terrain com id=JSON {min:[x,y,z],max:[x,y,z]} lê a região; terrain-versions lista cópias. Consulte objetos e modelos da referência. action=catalog e id vazio lista e fornece editing com formatos e classes; action=schema e id=nome da classe mostra propriedades tipadas e enums; action=dependencies e id=script analisa funções, imports, tags e ValueBase por leitura protegida; action=read lê um objeto; tree lê o grupo completo antes de remover/desarquivar; archives lista remoções recuperáveis e seus archiveId. Não altera o jogo.',inputSchema:schema({action:string('catalog/read/tree/archives/schema',20),id:string('Identidade, vazio para catálogo/archives')})},
  {name:'studio_object_propose',description:'Terrain: consulte terrain-guide e leia a região por studio_objects action=terrain antes de propor {kind:"terrain",region:{min,max},brushes:[...]}; use expectedHash da região. Restaure com {kind:"terrain",region,restoreVersion:ID}. Plano JSON estrito. CRIAR: {"kind":"create","parentId":"ID_DO_PAI","node":{"className":"Folder","properties":{"Name":"Sistema"},"children":[]}}. Scripts: className Script/LocalScript/ModuleScript e node.source com fonte completa, fora de properties. ATUALIZAR: {"kind":"update","id":"ID","className":"Script","properties":{"Enabled":true}}. MOVER: {"kind":"move","id":"ID","parentId":"PAI"}. REMOVER recuperável: {"kind":"archive","id":"ID"}; desfazer: {"kind":"restore-archive","id":"ID","archiveId":"OPERAÇÃO"}. Não use action/type/operations no plano. Catálogo studio_objects fornece editing e propriedades. Leia pai para create e alvo para update/move; leia tree para archive/restore. expectedHash é o hash dessa leitura. Construção autorizada revisa/aplica automaticamente; confira committed/execution.verified. Scripts novos começam desativados; ative depois. Na equipe reserve @structure para construir sistemas.',inputSchema:schema({plan:string('JSON de um único plano no formato documentado',131072),expectedHash:string('Hash da leitura do objeto',64),task:string('Motivo',2000),requestId:string('Identificador',100)})},
  {name:'team_consult',description:'Converse com a coordenadora durante a tarefa. Envie uma pergunta técnica compacta para discutir planos, dúvidas, dependências ou pedir ajuda. A resposta volta à sua sessão e a discussão fica na sala da equipe. Não envie dados pessoais ou conversas privadas completas.',inputSchema:schema({question:string('Pergunta e contexto técnico necessário',6000)})},
  {name:'studio_catalog',description:'Lista os scripts do Studio selecionado pelo humano. Não altera o jogo.',inputSchema:schema({})},
  {name:'studio_read',description:'Lê conteúdo e hash atual pelo ID do catálogo. Leia antes de propor.',inputSchema:schema({id:string('Identidade local do script')})},
  {name:'studio_propose',description:'Altera fonte de Script, LocalScript ou ModuleScript existente. A construção automática revisa com a coordenadora e aplica quando autorizada; fora desse modo registra uma proposta para o humano. Confira status committed/ prepared. Use expectedHash da leitura; uma mudança posterior invalida a proposta.',inputSchema:schema({id:string('ID do script'),source:string('Novo código fonte completo',131072),expectedHash:string('SHA-256 da fonte lida',64),task:string('Motivo da alteração',2000),requestId:string('ID único desta proposta',100)})}
];
export function toolsFor(role){return [...ROBLOX_TOOLS,...REPOSITORY_TOOLS,...(role==='coordinator-local'?MEMORY_TOOLS:[])].filter(t=>role==='developer-local'||!['studio_propose','studio_object_propose','repository_propose','team_consult'].includes(t.name)).map(t=>({...t,annotations:{readOnlyHint:!['studio_propose','studio_object_propose','repository_propose','team_consult','memory_write'].includes(t.name),destructiveHint:false,openWorldHint:t.name==='team_consult',idempotentHint:t.name!=='team_consult'}}));}
export async function serveMcp(message,gateway,role,team){
  const id=message?.id??null;
  const result=value=>({jsonrpc:'2.0',id,result:value});
  const error=(code,text)=>({jsonrpc:'2.0',id,error:{code,message:text}});
  if(message?.jsonrpc!=='2.0'||typeof message.method!=='string')return error(-32600,'Requisição MCP inválida.');
  if(message.method==='notifications/initialized')return null;
  if(message.method==='initialize')return result({protocolVersion:'2024-11-05',capabilities:{tools:{listChanged:false}},serverInfo:{name:'GameDev Roblox Guard',version:'0.17.0'}});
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
      if((['studio_propose','studio_object_propose','repository_propose'].includes(tool.name)||tool.name.startsWith('repository_')&&role==='developer-local') && team){const job=team.assertCoordinated();coordination={job,assert:()=>{if(team.assertCoordinated()!==job)throw new Error('A tarefa mudou durante a proposta.');}};}
      response=await gateway.callAgent(tool.name,args,role,coordination);
    }
    return result({content:[{type:'text',text:JSON.stringify(response)}]});
  }
  catch(e){return result({isError:true,content:[{type:'text',text:e.message}]});}
}
