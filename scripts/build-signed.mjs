import {spawnSync} from 'node:child_process';
if(!process.env.CSC_LINK&&!process.env.WIN_CSC_LINK&&!process.env.GAMEDEV_SIGN_SUBJECT)throw new Error('Assinatura oficial pendente: configure um certificado próprio ou serviço de assinatura. Nenhum certificado artificial será criado.');
const args=['--publish','never','--win','nsis','--x64','--config.forceCodeSigning=true','--config.win.signExecutable=true'];if(process.env.GAMEDEV_SIGN_SUBJECT)args.push('--config.win.signtoolOptions.certificateSubjectName='+process.env.GAMEDEV_SIGN_SUBJECT);
const child=spawnSync(process.execPath,['node_modules/electron-builder/out/cli/cli.js',...args],{stdio:'inherit',windowsHide:true});if(child.error)throw child.error;process.exitCode=child.status??1;
