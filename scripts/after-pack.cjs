const fs=require('node:fs/promises');
const path=require('node:path');
module.exports=async context=>{
  const root=context.packager.projectDir;
  await fs.copyFile(path.join(root,'node_modules','electron','LICENSE'),path.join(context.appOutDir,'LICENSE.electron.txt'));
  await fs.copyFile(path.join(root,'node_modules','electron','dist','LICENSES.chromium.html'),path.join(context.appOutDir,'LICENSES.chromium.html'));
};
