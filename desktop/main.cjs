const {app,BrowserWindow,dialog}=require('electron');
const path=require('node:path');
let service,mainWindow;
if(process.env.GAMEDEV_DATA_DIR){const profile=path.join(process.env.GAMEDEV_DATA_DIR,'desktop-profile');require('node:fs').mkdirSync(profile,{recursive:true});app.setPath('userData',profile);}
if(!app.requestSingleInstanceLock())app.quit();
else app.whenReady().then(async()=>{
  const {startServer}=await import('../src/server.mjs');
  service=await startServer({dataDir:process.env.GAMEDEV_DATA_DIR || path.join(app.getPath('userData'),'data')});
  const win=new BrowserWindow({width:1440,height:980,minWidth:1000,minHeight:720,title:'GameDev AI Studio',backgroundColor:'#101217',show:!process.env.GAMEDEV_CAPTURE && !process.env.GAMEDEV_SMOKE,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});
  mainWindow=win;win.setMenuBarVisibility(false);
  if(process.env.GAMEDEV_SMOKE){
    let report;
    if(process.env.GAMEDEV_TEAM_SMOKE){
      if(!service.team.enabled)await service.team.host({name:'Teste do executável',port:0});
      if(process.env.GAMEDEV_TEAM_STUDIO)await service.team.selectStudio(process.env.GAMEDEV_TEAM_STUDIO,{testWrites:false});
      const account=await service.team.connect(),state=await service.team.teamState(),view=await service.team.viewState();
      await service.team.hub.coordinator.client.account();await service.team.worker.runtime.helper.account();
      report={sqlite:service.store.state().projects.length===1,account,team:{mode:state.mode,status:state.status,memberId:state.memberId,members:state.members.length,studioWrite:view.capabilities.studioWrite,reference:state.roblox?.selection?.scope??null},inventory:service.team.worker.runtime.client.inventorySummary,coordinatorInventory:service.team.hub.coordinator.client.inventorySummary,helperInventory:service.team.worker.runtime.helper.inventorySummary};
      if(process.env.GAMEDEV_COLLAB_SMOKE){const catalog=await service.roblox.catalog(),diagnostic=await service.collaboration.inspect(catalog.items[0]?.id);report.collaboration={kind:diagnostic.kind,platformValidated:diagnostic.platformValidated,distributedWrites:diagnostic.distributedWrites,reportCount:service.collaboration.list().length};}
    }else report={sqlite:service.store.state().projects.length===1,account:await service.orchestrator.connect()};
    if(process.env.GAMEDEV_BACKUP_SMOKE){const bytes=require('node:fs').readFileSync(process.env.GAMEDEV_BACKUP_FILE),id=process.env.GAMEDEV_BACKUP_ID,copyId=process.env.GAMEDEV_BACKUP_COPY_ID;const backup=await service.backups.import({id,name:path.basename(process.env.GAMEDEV_BACKUP_FILE),bytes}),copy=await service.backups.restoreCopy({id,requestId:copyId}),download=await service.backups.download(copy.id);report.backups={id:backup.id,copyId:copy.id,hash:backup.hash,size:backup.size,byteMatch:download.bytes.equals(bytes),ready:service.backups.list().backups.filter(b=>b.status==='ready').length,copies:service.backups.list().copies.filter(c=>c.status==='ready').length};}
    require('node:fs').writeFileSync(process.env.GAMEDEV_SMOKE,JSON.stringify(report,null,2));
    app.quit();return;
  }
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',(event,url)=>{if(new URL(url).origin!==service.origin)event.preventDefault();});
  if(process.env.GAMEDEV_CAPTURE)win.webContents.once('did-finish-load',()=>setTimeout(async()=>{
    try{const image=await win.webContents.capturePage();require('node:fs').writeFileSync(process.env.GAMEDEV_CAPTURE,image.toPNG());}finally{app.quit();}
  },1200));
  await win.loadURL(service.url);
}).catch(error=>{dialog.showErrorBox('Não foi possível iniciar',error.message);app.quit();});
app.on('window-all-closed',()=>app.quit());
app.on('second-instance',()=>{if(mainWindow){if(mainWindow.isMinimized())mainWindow.restore();mainWindow.show();mainWindow.focus();}});
let closing=false;
app.on('before-quit',event=>{if(service&&!closing){event.preventDefault();closing=true;service.close().catch(()=>{}).finally(()=>app.quit());}});
