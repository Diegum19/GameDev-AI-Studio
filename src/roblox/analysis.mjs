import{symbolicDependencies}from'./symbolic.mjs';
import {spawn} from 'node:child_process';import {readFile} from 'node:fs/promises';import {resolve} from 'node:path';import {createHash} from 'node:crypto';import {AppError} from '../errors.mjs';
const binding=n=>n?.local?binding(n.local):n?.type==='AstLocal'?n.name+'@'+n.location:null;
export class LuauAnalysis{
 constructor(root=process.resourcesPath?resolve(process.resourcesPath,'luau'):resolve('.local','luau')){this.root=root;}
 async parse(source){
  if(typeof source!=='string'||Buffer.byteLength(source)>131072)throw new AppError('Fonte grande demais para análise.');
  let manifest,binary;try{manifest=JSON.parse(await readFile(resolve(this.root,'manifest.json')));binary=await readFile(resolve(this.root,'luau-ast.exe'));}catch(e){if(e.code==='ENOENT')return{available:false,reason:'Analisador Luau não instalado.'};throw e;}
  if(manifest.sha256!=='e9d2ebab0d3ce8e2acd9b8ade24f62cf83a59f672aa6bffa394fd06c125608e9'||createHash('sha256').update(binary).digest('hex')!==manifest.sha256)throw new AppError('Analisador Luau alterado.',409);
  return new Promise((resolveResult,reject)=>{const child=spawn(resolve(this.root,'luau-ast.exe'),['-'],{stdio:['pipe','pipe','pipe'],windowsHide:true,shell:false}),parts=[];let size=0,error='',done=false;const timer=setTimeout(()=>{child.kill();finish(new AppError('Análise excedeu o prazo.',408));},5000);const finish=(e,value)=>{if(done)return;done=true;clearTimeout(timer);e?reject(e):resolveResult(value);};child.on('error',e=>finish(e));child.stdout.on('data',b=>{size+=b.length;if(size>12*1024*1024){child.kill();finish(new AppError('AST excedeu o limite.',413));}else parts.push(b);});child.stderr.on('data',b=>{if(error.length<10000)error+=b.toString();});child.on('close',code=>{if(code!==0)return finish(null,{available:true,valid:false,diagnostics:error.slice(0,10000)});try{finish(null,{available:true,valid:true,ast:JSON.parse(Buffer.concat(parts)),version:manifest.version});}catch{finish(new AppError('Resposta do analisador inválida.',502));}});child.stdin.on('error',e=>finish(e));child.stdin.end(source);});
 }
 async inspect(source,path,context){const parsed=await this.parse(source);if(!parsed.available||!parsed.valid)return parsed;const base=analyzeAst(parsed.ast,path),extra=symbolicDependencies(parsed.ast,path,context),dependencies=[...base.dependencies.filter(d=>!extra.covered.includes(d.location)),...extra.dependencies],unresolved=[...base.unresolved.filter(u=>!(u.kind==='require-dinâmico'&&extra.covered.includes(u.location))),...extra.unresolved];return{available:true,valid:true,version:parsed.version,...base,dependencies:[...new Map(dependencies.map(d=>[JSON.stringify([d.path,d.assetId,d.location]),d])).values()],unresolved:[...new Map(unresolved.map(u=>[JSON.stringify(u),u])).values()],partial:unresolved.length>0,staticExports:extra.staticExports,assets:extra.assets,queries:extra.queries};}
}

// Scope references are linked by the parser's declaration locations, not by name searches.
export function analyzeAst(ast,path){
 const constants=new Map(),tables=new Map(),env=new Map(),members=new Map(),dependencies=[],unresolved=[],uses=[],exports=new Set();let nodes=0;
 function constant(n){if(!n)return null;if(n.type==='AstExprConstantString'||n.type==='AstExprConstantNumber')return n.value;if(n.type==='AstExprGroup')return constant(n.expr);if(n.type==='AstExprLocal')return constants.get(binding(n))??null;if(n.type==='AstExprBinary'&&n.op==='Concat'){const a=constant(n.left),b=constant(n.right);if(typeof a==='string'&&typeof b==='string'&&a.length+b.length<=4000)return a+b;}return null;}
 const property=n=>{const value=constant(n);return typeof value==='string'?value:null;};
 function reference(n){if(!n)return null;if(n.type==='AstExprGroup')return reference(n.expr);if(n.type==='AstExprGlobal')return n.global==='game'?[]:n.global==='workspace'?['Workspace']:n.global==='script'?path.split('.'):null;if(n.type==='AstExprLocal')return env.get(binding(n))??null;
  if(n.type==='AstExprIndexName'){if(n.expr?.type==='AstExprLocal'&&tables.has(binding(n.expr)))return tables.get(binding(n.expr)).get(n.index)??null;const base=reference(n.expr);return base?n.index==='Parent'?base.slice(0,-1):[...base,n.index]:null;}
  if(n.type==='AstExprIndexExpr'){const key=property(n.index);if(n.expr?.type==='AstExprLocal'&&tables.has(binding(n.expr)))return tables.get(binding(n.expr)).get(key)??null;const base=reference(n.expr);return base&&key?[...base,key]:null;}
  if(n.type==='AstExprCall'&&n.func?.type==='AstExprGlobal'&&n.func.global==='require')return reference(n.args?.[0]);
  if(n.type==='AstExprCall'&&n.func?.type==='AstExprIndexName'){const base=reference(n.func.expr),method=n.func.index,arg=property(n.args?.[0]);if(method==='GetService'&&base?.length===0&&arg)return[arg];if(['WaitForChild','FindFirstChild'].includes(method)&&base&&arg)return[...base,arg];}return null;
 }
 const tableKeys=n=>n?.type==='AstExprTable'?new Set(n.items.filter(i=>i.key?.type==='AstExprConstantString').map(i=>i.key.value)):n?.type==='AstExprLocal'?members.get(binding(n)):null;
 function walk(n,top=false){if(!n||typeof n!=='object')return;if(++nodes>250000)throw new AppError('AST excedeu o limite.',413);
  if(n.type==='AstStatLocal'){for(let i=0;i<n.vars.length;i++){const key=binding(n.vars[i]);constants.set(key,constant(n.values[i]));env.set(key,reference(n.values[i]));if(n.values[i]?.type==='AstExprTable')tables.set(key,new Map(n.values[i].items.map(v=>[property(v.key),reference(v.value)])));const keys=tableKeys(n.values[i]);if(keys)members.set(key,new Set(keys));}for(const value of n.values)walk(value);return;}
  if(n.type==='AstStatAssign'){for(const v of n.vars??[]){if(v.type==='AstExprLocal'){env.delete(binding(v));constants.delete(binding(v));tables.delete(binding(v));}else if(['AstExprIndexName','AstExprIndexExpr'].includes(v.type)&&v.expr?.type==='AstExprLocal')tables.delete(binding(v.expr));else if(v.type==='AstExprIndexName'&&v.expr?.type==='AstExprLocal')members.get(binding(v.expr))?.add(v.index);}}
  if(['AstStatIf','AstStatWhile','AstStatRepeat','AstStatFor','AstStatForIn'].includes(n.type))unresolved.push({kind:'fluxo-condicional-ou-repetido',location:n.location});
  if(n.type==='AstStatFunction'&&n.name?.type==='AstExprIndexName'&&n.name.expr?.type==='AstExprLocal')members.get(binding(n.name.expr))?.add(n.name.index);
  if(n.type==='AstExprCall')for(const arg of n.args??[])if(arg?.type==='AstExprLocal'&&tables.has(binding(arg))){unresolved.push({kind:'tabela-passada-a-função',location:n.location});tables.delete(binding(arg));}
  if(n.type==='AstExprCall'&&n.func?.type==='AstExprGlobal'&&n.func.global==='require'){const target=reference(n.args?.[0]);if(target)dependencies.push({path:target.join('.'),location:n.location});else if(typeof constant(n.args?.[0])==='number')dependencies.push({assetId:constant(n.args[0]),external:true,location:n.location});else unresolved.push({kind:'require-dinâmico',location:n.location});}
  if(n.type==='AstExprIndexName'){const target=reference(n.expr);if(target)uses.push({path:target.join('.'),member:n.index,location:n.location});}
  if(top&&n.type==='AstStatReturn'){const keys=tableKeys(n.list?.[0]);if(keys)for(const k of keys)exports.add(k);else unresolved.push({kind:'contrato-de-retorno-dinâmico',location:n.location});}
  for(const [key,value] of Object.entries(n)){if(key==='local'||key==='vars')continue;if(Array.isArray(value))for(const v of value)walk(v,n.type==='AstStatBlock'&&n===ast.root);else if(value&&typeof value==='object')walk(value,false);}
 }
 for(const statement of ast.root?.body??[])walk(statement,true);
 return{dependencies,uses,exports:[...exports].sort(),unresolved,partial:unresolved.length>0,note:'Análise sintática e resolução estática de caminhos/aliases. require dinâmico, reflexão e comportamento em execução exigem validação adicional.'};
}
