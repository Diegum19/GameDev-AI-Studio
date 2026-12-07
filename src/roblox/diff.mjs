import {diffLines} from 'diff';
export function sourceDiff(before,after){
  const parts=diffLines(before,after,{timeout:250,maxEditLength:4000});
  if(!parts)return {available:false,reason:'Comparação grande demais. Consulte as duas versões completas.',added:null,removed:null,parts:[]};
  return {available:true,added:parts.filter(p=>p.added).reduce((n,p)=>n+p.count,0),removed:parts.filter(p=>p.removed).reduce((n,p)=>n+p.count,0),parts:parts.map(p=>({type:p.added?'added':p.removed?'removed':'context',count:p.count,text:p.value}))};
}
