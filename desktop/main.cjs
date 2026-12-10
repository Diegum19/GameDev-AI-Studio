const {app,BrowserWindow,dialog,safeStorage,ipcMain,shell}=require('electron');
const path=require('node:path');
let service,mainWindow,manager,setup,updates;
if(process.env.GAMEDEV_DATA_DIR){const profile=path.join(process.env.GAMEDEV_DATA_DIR,'desktop-profile');require('node:fs').mkdirSync(profile,{recursive:true});app.setPath('userData',profile);}
if(!app.requestSingleInstanceLock())app.quit();
else app.whenReady().then(async()=>{
  if(app.isPackaged){const runtime=path.join(process.resourcesPath,'codex-runtime'),manifest=JSON.parse(require('node:fs').readFileSync(path.join(runtime,'runtime-manifest.json'),'utf8')),exe='vendor/x86_64-pc-windows-msvc/bin/codex.exe',record=manifest.files.find(f=>f.path===exe),file=path.join(runtime,exe);for(const name of ['codex.exe','codex-code-mode-host.exe']){const relative='vendor/x86_64-pc-windows-msvc/bin/'+name,entry=manifest.files.find(f=>f.path===relative);if(!entry||manifest.version!=='0.172.0'||require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync(path.join(runtime,relative))).digest('hex')!==entry.sha256)throw new Error('Runtime Codex ausente ou alterado. Reinstale o programa pelo instalador verificado.');}process.env.GAMEDEV_CODEX_PATH=file;}
  const {ProjectManager}=await import('../src/projects.mjs'),{SecureFiles}=await import('../src/security.mjs'),{GuidedSetup}=await import('../src/setup.mjs');
  const dataRoot=process.env.GAMEDEV_DATA_DIR || path.join(app.getPath('userData'),'data');require('node:fs').mkdirSync(dataRoot,{recursive:true});
  if(process.platform==='win32'){const cp=require('node:child_process'),identity=cp.execFileSync('whoami',['/user','/fo','csv','/nh'],{encoding:'utf8',windowsHide:true}),sid=identity.match(/S-1-5-[0-9-]+/)?.[0];if(!sid)throw new Error('Não foi possível identificar o usuário do Windows.');cp.execFileSync('icacls',[dataRoot,'/inheritance:r','/grant:r',`*${sid}:(OI)(CI)F`,'*S-1-5-18:(OI)(CI)F'],{windowsHide:true,stdio:'ignore'});}
  manager=new ProjectManager(dataRoot,{secureFactory:dir=>SecureFiles.open(dir,safeStorage),onOpen:async next=>{service=next;if(mainWindow)await mainWindow.loadURL(next.url);}});await manager.initialize();
  setup=new GuidedSetup({getService:()=>service,openExternal:url=>shell.openExternal(url)});
  const {UpdateManager}=await import('../src/updates.mjs'),verifyFile=require('./signature.cjs');updates=new UpdateManager({updater:require('electron-updater').autoUpdater,secureFiles:manager.registrySecure,root:dataRoot,version:app.getVersion(),signature:app.isPackaged?await verifyFile(process.execPath):{valid:false},verifyFile,assertIdle:()=>{if(manager.busy)throw new Error('Aguarde a operação do jogo.');service.assertIdle();},prepareShutdown:async()=>{service.suspend();manager.stopping=true;await setup.close();await manager.close();}});await updates.restore();updates.start();
  require('./bridge.cjs')({ipcMain,getWindow:()=>mainWindow,getService:()=>service,manager,setup,updates});
  const win=new BrowserWindow({width:1440,height:980,minWidth:720,minHeight:600,title:'GameDev AI Studio',icon:path.join(process.resourcesPath,'app-icon.png'),backgroundColor:'#101217',show:!process.env.GAMEDEV_CAPTURE && !process.env.GAMEDEV_SMOKE,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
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
app.on('before-quit',event=>{if(service&&!closing){event.preventDefault();closing=true;updates?.close();Promise.resolve().then(()=>setup?.close()).then(()=>manager?.close()??service.close()).catch(()=>{}).finally(()=>app.quit());}});
