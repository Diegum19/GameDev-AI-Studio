const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('studioDesktop',{invoke:(action,input)=>ipcRenderer.invoke('studio:human',action,input)});
