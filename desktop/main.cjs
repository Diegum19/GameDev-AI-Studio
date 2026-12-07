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
    const report={sqlite:service.store.state().projects.length===1,account:await service.orchestrator.connect()};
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
app.on('before-quit',()=>{service?.orchestrator.close();});
