const U={kind:'unknown'},K=value=>({kind:'const',value}),R=path=>({kind:'ref',path}),key=n=>n?.local?key(n.local):n?.type==='AstLocal'?n.name+'@'+n.location:null;
// Bounded abstract interpretation. No Lua, module or game code is executed.
export function symbolicDependencies(ast,path,{imports={},values={},tags={}}={}){
 const dependencies=[],unresolved=[],assets=new Set(),queries=[],covered=new Set(),functions=new Set(),calls=new Set();let steps=0,depth=0;const env=new Map(),end=Date.now()+250;
 const unknown=(kind,n)=>{if(unresolved.length<500)unresolved.push({kind,location:n?.location});return U;};
 const pack=(v,d=0)=>d>8?U:v?.kind==='table'?{kind:'table',entries:[...v.entries].slice(0,100).map(([k,v])=>[k,pack(v,d+1)])}:['const','ref','module','nil'].includes(v?.kind)?v:U;
 const unpack=v=>v?.kind==='table'?{kind:'table',entries:new Map(v.entries.map(([k,v])=>[k,unpack(v)]))}:v??U;
 const scalar=v=>v?.kind==='const'?v.value:undefined;
 const resultString=s=>{if(typeof s==='string'&&s.length<=8192){if(/rbxassetid:\/\/\d+|https:\/\/(?:www\.)?roblox\.com\/asset/.test(s))assets.add(s);return K(s);}return U;};
 function get(v,k,n){if(!['string','number'].includes(typeof k))return unknown('índice-dinâmico',n);if(v?.kind==='table')return v.tainted?U:v.entries.get(k)??U;if(v?.kind==='module')return get(unpack(imports[v.path.join('.')]),k,n);if(v?.kind==='ref'){if(k==='Parent')return R(v.path.slice(0,-1));if(k==='Value'){const p=v.path.join('.');queries.push({kind:'value',path:p});if(values[p]){unknown('valor-observado-pode-mudar-em-execução',n);return unpack(values[p]);}}return R([...v.path,String(k)]);}if(v?.kind==='library')return{kind:'builtin',name:v.name+'.'+k};return U;}
 function escaped(v){if(v?.kind==='function')v.escaped=true;else if(v?.kind==='table'){v.tainted=true;for(const x of v.entries.values())escaped(x);}}
 function evaluate(n,scope=env){if(!n||++steps>100000||Date.now()>end||depth>24)return unknown('limite-simbólico',n);depth++;try{
  if(['AstExprConstantString','AstExprConstantNumber','AstExprConstantBool'].includes(n.type))return typeof n.value==='string'?resultString(n.value):K(n.value);if(n.type==='AstExprConstantNil')return{kind:'nil'};
  if(n.type==='AstExprLocal')return scope.get(key(n))??U;if(n.type==='AstExprGlobal')return n.global==='game'?R([]):n.global==='workspace'?R(['Workspace']):n.global==='script'?R(path.split('.')):['require','tonumber','tostring','ipairs','pairs'].includes(n.global)?{kind:'builtin',name:n.global}:['string','math'].includes(n.global)?{kind:'library',name:n.global}:U;
  if(n.type==='AstExprGroup')return evaluate(n.expr,scope);if(n.type==='AstExprFunction'){const f={kind:'function',node:n,scope,visited:false,escaped:false};functions.add(f);return f;}
  if(n.type==='AstExprTable')return{kind:'table',entries:new Map((n.items??[]).map((p,i)=>[p.key?scalar(evaluate(p.key,scope)):i+1,evaluate(p.value,scope)]))};
  if(n.type==='AstExprIndexName')return get(evaluate(n.expr,scope),n.index,n);if(n.type==='AstExprIndexExpr')return get(evaluate(n.expr,scope),scalar(evaluate(n.index,scope)),n);
  if(n.type==='AstExprBinary'){const a=scalar(evaluate(n.left,scope)),b=scalar(evaluate(n.right,scope));if(n.op==='Concat'&&['string','number'].includes(typeof a)&&['string','number'].includes(typeof b))return resultString(String(a)+String(b));if(typeof a==='number'&&typeof b==='number'){const v=n.op==='Add'?a+b:n.op==='Sub'?a-b:n.op==='Mul'?a*b:n.op==='Div'?a/b:NaN;if(Number.isFinite(v)&&Math.abs(v)<=1e12)return K(v);}return U;}
  if(n.type==='AstExprCall'){
   const args=(n.args??[]).map(a=>evaluate(a,scope)),name=n.func?.type==='AstExprIndexName'?n.func.index:null,receiver=name?evaluate(n.func.expr,scope):null;
   if(name==='GetService'&&receiver?.kind==='ref'&&!receiver.path.length&&typeof scalar(args[0])==='string')return R([scalar(args[0])]);
   if(['WaitForChild','FindFirstChild'].includes(name)&&receiver?.kind==='ref')return typeof scalar(args[0])==='string'?R([...receiver.path,scalar(args[0])]):unknown('nome-de-filho-dinâmico',n);
   if(name==='GetTagged'&&typeof scalar(args[0])==='string'){const tag=scalar(args[0]);queries.push({kind:'tag',tag});unknown('coleção-observada-pode-mudar-em-execução',n);return tags[tag]?{kind:'table',entries:new Map(tags[tag].map((r,i)=>[i+1,R(r.path.split('.'))]))}:U;}
   const fn=evaluate(n.func,scope);
   if(fn.kind==='builtin'){
    if(fn.name==='require'){const v=args[0];if(v?.kind==='ref'){covered.add(n.location);dependencies.push({path:v.path.join('.'),location:n.location,confidence:'symbolic'});return imports[v.path.join('.')]?unpack(imports[v.path.join('.')]):{kind:'module',path:v.path};}if(typeof scalar(v)==='number'&&Number.isSafeInteger(scalar(v))&&scalar(v)>0){covered.add(n.location);dependencies.push({assetId:scalar(v),external:true,location:n.location,confidence:'symbolic'});return U;}return unknown('require-dinâmico',n);}
    if(['ipairs','pairs'].includes(fn.name))return args[0]??U;if(fn.name==='tostring'&&['string','number','boolean'].includes(typeof scalar(args[0])))return resultString(String(scalar(args[0])));if(fn.name==='tonumber'&&typeof scalar(args[0])==='string'&&/^[0-9]+$/.test(scalar(args[0])))return K(Number(scalar(args[0])));
    if(fn.name==='string.format'&&typeof scalar(args[0])==='string'){let index=1,valid=true;const text=scalar(args[0]).replace(/%([%sdi])/g,(_,t)=>{if(t==='%')return'%';const v=scalar(args[index++]);if(!['string','number'].includes(typeof v)){valid=false;return'';}return t==='s'?String(v):String(Math.trunc(Number(v)));});if(valid&&!/%[a-zA-Z]/.test(text))return resultString(text);}
   }
   if(fn.kind==='function'){if(calls.has(fn))return unknown('recursão-simbólica',n);fn.visited=true;calls.add(fn);const local=new Map(fn.scope);for(let i=0;i<(fn.node.args??[]).length;i++)local.set(key(fn.node.args[i]),args[i]??U);const out=walkBlock(fn.node.body,local);calls.delete(fn);return out??U;}
   for(const a of args)escaped(a);return unknown('chamada-com-efeitos-desconhecidos',n);
  }return U;
 }finally{depth--;}}
 function mergeEnv(target,a,b){for(const k of new Set([...a.keys(),...b.keys()])){const x=a.get(k)??U,y=b.get(k)??U;target.set(k,x===y||JSON.stringify(pack(x))===JSON.stringify(pack(y))?x:U);}}
 function walkBlock(block,scope){for(const n of block?.body??[]){if(++steps>100000||Date.now()>end){unknown('limite-simbólico',n);return U;}if(n.type==='AstStatLocal'){for(let i=0;i<n.vars.length;i++)scope.set(key(n.vars[i]),evaluate(n.values[i],scope));continue;}
  if(n.type==='AstStatLocalFunction'){scope.set(key(n.name),evaluate(n.func,scope));continue;}
  if(n.type==='AstStatAssign'){for(let i=0;i<n.vars.length;i++){const dest=n.vars[i],v=evaluate(n.values[i],scope);if(dest.type==='AstExprLocal')scope.set(key(dest),v);else if(['AstExprIndexName','AstExprIndexExpr'].includes(dest.type)){const t=evaluate(dest.expr,scope),k=dest.type==='AstExprIndexName'?dest.index:scalar(evaluate(dest.index,scope));if(t.kind==='table')t.entries.set(k,v);}}continue;}
  if(n.type==='AstStatReturn'){const v=evaluate(n.list?.[0],scope);markReturned(v);return v;}
  if(n.type==='AstStatExpr'){evaluate(n.expr,scope);continue;}
  if(n.type==='AstStatIf'){evaluate(n.condition,scope);const a=new Map(scope),b=new Map(scope);walkBlock(n.thenbody,a);walkBlock(n.elsebody?.type==='AstStatBlock'?n.elsebody:{body:n.elsebody?[n.elsebody]:[]},b);mergeEnv(scope,a,b);continue;}
  if(n.type==='AstStatForIn'){const v=evaluate(n.values?.[0],scope),entries=v.kind==='table'?[...v.entries].slice(0,32):[[undefined,U]];if(v.kind!=='table'||v.entries.size>32)unknown('iteração-dinâmica',n);for(const[k,value]of entries){const local=new Map(scope);if(n.vars?.[0])local.set(key(n.vars[0]),K(k));if(n.vars?.[1])local.set(key(n.vars[1]),value);walkBlock(n.body,local);}continue;}
  if(n.type==='AstStatFunction'){evaluate(n.func,scope);continue;}
  if(n.body){unknown('fluxo-simbólico-parcial',n);walkBlock(n.body,new Map(scope));}
 }return U;}
 function markReturned(v){if(v?.kind==='function')v.escaped=true;else if(v?.kind==='table')for(const x of v.entries.values())markReturned(x);}
 const exports=walkBlock(ast.root,env);for(const f of functions)if(!f.visited||f.escaped){const local=new Map(f.scope);for(const a of f.node.args??[])local.set(key(a),U);walkBlock(f.node.body,local);}
 const unique=items=>[...new Map(items.map(v=>[JSON.stringify(v),v])).values()];return{dependencies:unique(dependencies),unresolved:unique(unresolved),staticExports:pack(exports),assets:[...assets],queries:unique(queries),covered:[...covered]};
}
