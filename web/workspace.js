export function createWorkspaceUI(){
 const $=s=>document.querySelector(s),tabs=[...document.querySelectorAll('[data-resource-tab]')];
 function show(name){for(const b of tabs){const active=b.dataset.resourceTab===name;b.classList.toggle('selected',active);b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;}for(const p of document.querySelectorAll('[data-resource-pane]'))p.hidden=p.dataset.resourcePane!==name;$('#resources-view').scrollTop=0;}
 tabs.forEach((b,i)=>{b.onclick=()=>show(b.dataset.resourceTab);b.onkeydown=e=>{if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;show(tabs[next].dataset.resourceTab);tabs[next].focus();};});show('connection');
 $('#open-help').onclick=()=>$('#quick-help').showModal();$('#close-help').onclick=()=>$('#quick-help').close();
 for(const b of document.querySelectorAll('[data-help-target]'))b.onclick=()=>{$('#quick-help').close();document.querySelector('.nav[data-view='+b.dataset.helpTarget+']').click();};
 return{show};
}
export function describeObjectOperation(op){
 const names={Folder:'pasta',Model:'modelo',Part:'peça',ModuleScript:'módulo de código',Script:'script de servidor',LocalScript:'script de cliente',StringValue:'valor de texto',Name:'Nome',Enabled:'Ativado',Transparency:'Transparência',Size:'Tamanho',Position:'Posição',Anchored:'Ancorado',CanCollide:'Colisão',Color:'Cor',Value:'Valor'};
 const plan=op.plan,lines=[];if(plan.kind==='create'){lines.push('Criar dentro de: '+op.before.path);const node=(n,depth=0)=>{lines.push('  '.repeat(depth)+'• '+(names[n.className]??n.className)+' “'+n.properties.Name+'”');for(const [key,value] of Object.entries(n.properties)){if(key==='Name')continue;lines.push('  '.repeat(depth+1)+(names[key]??key)+': '+(typeof value==='boolean'?value?'sim':'não':JSON.stringify(value)));}if(n.source!==undefined)lines.push('  '.repeat(depth+1)+'Código: '+n.source.split('\n').length+' linha(s) · disponível no plano completo');for(const child of n.children)node(child,depth+1);};node(plan.node);
 }else if(plan.kind==='identity')lines.push('Cadastrar identidade de: '+op.before.path,'Esse vínculo permite associar o histórico ao reabrir o arquivo. A associação em uma nova sessão exige sua confirmação.');else{lines.push('Alterar: '+op.before.path);for(const [key,value] of Object.entries(plan.properties))lines.push((names[key]??key)+': '+JSON.stringify(op.before.properties[key])+' → '+JSON.stringify(value));}return lines.join('\n');
}
