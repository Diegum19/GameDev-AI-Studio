const {app,BrowserWindow}=require('electron');
const {mkdirSync,writeFileSync}=require('node:fs');const path=require('node:path');
const root=path.resolve('.local','team-ui-'+Date.now());mkdirSync(root,{recursive:true});app.setPath('userData',path.join(root,'profile'));
app.on('window-all-closed',()=>{});
let service,win,stage='inicialização';const workers=[],errors=[];const report={mode:'Teste de interface real com respostas simuladas explicitamente',checks:[]};
async function until(fn){const end=Date.now()+15000;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,50));}throw new Error('A interface não chegou ao estado esperado.');}
app.whenReady().then(async()=>{
  try{
    const {startServer}=await import('../src/server.mjs');const {fakeCoordinator,fakeRuntime}=await import('../test/fixtures/team-runtime.mjs');const {startTeamWorker}=await import('../src/team/worker.mjs');
    service=await startServer({dataDir:path.join(root,'data'),teamRuntimeFactory:fakeRuntime,teamCoordinator:fakeCoordinator});
    win=new BrowserWindow({width:1440,height:1080,show:false,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,offscreen:true,backgroundThrottling:false}});win.setMenuBarVisibility(false);
    win.webContents.on('console-message',event=>{if(event.level==='error'||event.level===3)errors.push(event.message);});win.webContents.on('render-process-gone',()=>errors.push('Renderer encerrado.'));
    await win.loadURL(service.url);stage='carregar cartões locais';await until(()=>win.webContents.executeJavaScript("document.querySelectorAll('#team-agents .agent-card').length===2"));
    await win.webContents.executeJavaScript("document.querySelector('[data-view=team]').click();document.querySelector('#host-name').value='Diego · teste local';document.querySelector('#team-host').requestSubmit();");
    stage='criar central pela tela';await until(()=>service.team.enabled&&service.team.worker?.status==='online');
    for(const name of ['Amigo 1 · teste','Amigo 2 · teste']){const creds=service.team.hub.database.addMember(name);workers.push(await startTeamWorker({origin:service.team.hub.origin,credentials:creds,name,dataDir:path.join(root,creds.memberId),runtimeFactory:fakeRuntime}));}
    service.team.hub.notify();stage='mostrar três integrantes';await until(()=>win.webContents.executeJavaScript("document.querySelectorAll('#team-roster .team-member:not(.team-vacancy)').length===3"));
    report.checks.push({name:'criação de central pela tela e três integrantes reais no banco de teste',ok:true});console.log('UI: central e integrantes verificados.');
    await win.webContents.executeJavaScript("document.querySelector('#team-invite').click()");await until(()=>win.webContents.executeJavaScript("!document.querySelector('#team-invite-result').hidden"));report.checks.push({name:'convite individual gerado pela interface',ok:true});
    await win.webContents.executeJavaScript("document.querySelector('#team-invite-result').hidden=true;document.querySelector('#team-invite-code').value='';");
    console.log('UI: capturando tela de equipe.');writeFileSync(path.resolve('.local','team-ui.png'),(await win.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG());console.log('UI: captura concluída.');
    await win.webContents.executeJavaScript("document.querySelector('[data-conversation=private]').click();document.querySelector('#prompt').value='PEER_HELP teste de interface';document.querySelector('#composer').requestSubmit();");
    await until(async()=> (await service.team.teamState()).jobs[0]?.status==='completed');await until(()=>win.webContents.executeJavaScript("document.querySelectorAll('#messages .message').length===2"));report.checks.push({name:'chat privado conclui consulta e ajuda sem encaminhamento humano',ok:true});
    await win.webContents.executeJavaScript("document.querySelector('[data-conversation=general]').click()");await until(()=>win.webContents.executeJavaScript("document.querySelectorAll('#messages .message').length>=4"));report.checks.push({name:'discussão coletiva e quatro cartões de IA',ok:await win.webContents.executeJavaScript("document.querySelectorAll('#team-agents .agent-card').length===4")});
    report.checks.push({name:'renderer sem erro',ok:errors.length===0});if(errors.length)report.errors=errors;
    if(report.checks.some(c=>!c.ok))throw new Error('Uma verificação da interface falhou.');
  }catch(e){report.error=e.message;report.stage=stage;report.errors=errors;if(win){report.notice=await win.webContents.executeJavaScript("document.querySelector('#notice').textContent");writeFileSync(path.resolve('.local','team-ui-error.png'),(await win.webContents.capturePage()).toPNG());}process.exitCode=1;}
  finally{console.log('UI: encerrando executores.');win?.destroy();await Promise.all(workers.map(async(w,i)=>{await w.close();console.log('UI: executor '+i+' encerrado.');}));console.log('UI: encerrando serviço.');
    await service?.close();writeFileSync(path.resolve('.local','team-ui-proof.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));app.exit(process.exitCode??0);}
});
