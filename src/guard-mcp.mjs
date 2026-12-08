import {createServer} from 'node:http';
import {AppError} from './errors.mjs';
export function validToolArgs(tool,args){return !!tool&&!!args&&typeof args==='object'&&!Array.isArray(args)&&!Object.keys(args).some(k=>!Object.hasOwn(tool.inputSchema.properties,k))&&!(tool.inputSchema.required??[]).some(k=>typeof args[k]!=='string'||args[k].length>tool.inputSchema.properties[k].maxLength);}

// Gateway exclusivo de loopback. Cada credencial tem inventário e função próprios.
export async function startGuardMcp(roles){
  let origin,stopping=false;
  const server=createServer(async(req,res)=>{
    const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(value===undefined?'':JSON.stringify(value));};
    try{
      if(stopping)throw new AppError('Gateway encerrando.',503);
      if(req.headers.host!==new URL(origin).host||req.headers.origin&&req.headers.origin!==origin)throw new AppError('Origem inválida.',403);
      const role=roles.find(r=>req.headers.authorization===`Bearer ${r.token}`);
      if(req.method!=='POST'||req.url!=='/mcp'||!role)throw new AppError('Acesso ao gateway negado.',401);
      let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>600000)throw new AppError('Mensagem grande demais.',413);}
      let msg;try{msg=JSON.parse(raw);}catch{throw new AppError('JSON inválido.');}
      const reply=result=>send(200,{jsonrpc:'2.0',id:msg?.id??null,result});
      const error=(code,message)=>send(200,{jsonrpc:'2.0',id:msg?.id??null,error:{code,message}});
      if(msg?.jsonrpc!=='2.0'||typeof msg.method!=='string')return error(-32600,'Requisição MCP inválida.');
      if(msg.method==='notifications/initialized')return send(202);
      if(msg.method==='initialize')return reply({protocolVersion:'2024-11-05',capabilities:{tools:{}},serverInfo:{name:'GameDev Guard',version:'0.7.0'}});
      if(msg.method==='ping')return reply({});
      if(msg.method==='tools/list')return reply({tools:role.tools});
      const tool=role.tools.find(t=>t.name===msg.params?.name),args=msg.params?.arguments??{};
      if(msg.method!=='tools/call'||!tool)return error(-32601,'Ferramenta não permitida.');
      if(!validToolArgs(tool,args))return error(-32602,'Argumentos não permitidos.');
      try{const response=await role.call(tool.name,args);return reply({content:[{type:'text',text:JSON.stringify(response)}]});}
      catch(e){return reply({isError:true,content:[{type:'text',text:e.message}]});}
    }catch(e){if(!res.headersSent)send(e.status??500,{error:e.message});else res.end();}
  });
  server.on('clientError',(_,socket)=>socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'));
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});origin=`http://127.0.0.1:${server.address().port}`;
  let closing;return{origin,close(){return closing??=(async()=>{stopping=true;await new Promise(r=>server.close(r));})();}};
}
