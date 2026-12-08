const {execFile}=require('node:child_process');
module.exports=file=>new Promise(resolve=>{
 const literal="'"+file.replaceAll("'","''")+"'",script=`$s=Get-AuthenticodeSignature -LiteralPath ${literal};[PSCustomObject]@{valid=($s.Status -eq 'Valid' -and $s.SignatureType -eq 'Authenticode');publisher=$(if($s.SignerCertificate){$s.SignerCertificate.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName,$false)}else{''})}|ConvertTo-Json -Compress`;
 execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:15000,maxBuffer:10000},(error,stdout)=>{try{resolve(error?{valid:false}:JSON.parse(stdout));}catch{resolve({valid:false});}});
});
