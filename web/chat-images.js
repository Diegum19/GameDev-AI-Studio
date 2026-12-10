// Drafts and downloaded previews belong to this renderer and this conversation.
// Nothing reads the clipboard until the user pastes into the composer.
export function createChatImagesUI({api,notice,getConversation}){
 const $=s=>document.querySelector(s),drafts=new Map(),cache=new Map();let active;
 const get=room=>{if(!drafts.has(room))drafts.set(room,{text:'',images:[],requestId:null,signature:null,processing:false,sending:false});return drafts.get(room);};
 const dataURL=i=>`data:${i.mime};base64,${i.data}`;
 function zoom(src,name){const dialog=document.createElement('dialog');dialog.className='image-lightbox';const image=document.createElement('img'),close=document.createElement('button'),caption=document.createElement('p');image.src=src;image.alt=name;caption.textContent=name;close.textContent='Fechar imagem';close.className='button subtle';close.onclick=()=>dialog.close();dialog.append(close,image,caption);dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();}
 function render(){if(!active)return;const d=get(active),target=$('#chat-image-drafts');target.replaceChildren();target.hidden=!d.images.length;for(const [index,image]of d.images.entries()){const card=document.createElement('div'),preview=document.createElement('button'),img=document.createElement('img'),remove=document.createElement('button');card.className='chat-image-draft';preview.type=remove.type='button';preview.className='image-preview';img.src=dataURL(image);img.alt=image.name;preview.title='Ampliar '+image.name;preview.onclick=()=>zoom(img.src,image.name);preview.append(img);remove.textContent='×';remove.className='image-remove';remove.title='Remover '+image.name;remove.setAttribute('aria-label',remove.title);remove.disabled=d.sending;remove.onclick=()=>{d.images.splice(index,1);render();};card.append(preview,remove);target.append(card);}$('#chat-image-add').disabled=d.processing||d.sending;$('#prompt').readOnly=d.sending;$('#chat-image-note').textContent=d.processing?'Preparando imagem…':active==='general'?'Imagens enviadas aqui ficam visíveis para a equipe.':'Imagens particulares · não são anexadas à sala da equipe.';}
 function activate(room){if(active!==room){if(active)get(active).text=$('#prompt').value;active=room;$('#prompt').value=get(room).text;}render();}
 $('#prompt').addEventListener('input',()=>{if(active)get(active).text=$('#prompt').value;});
 async function prepare(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Escolha PNG, JPG ou WebP de até 20 MB.');
  const bitmap=await createImageBitmap(file);try{if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40_000_000)throw Error('Essa imagem é grande demais. Recorte o print ou reduza a foto.');let scale=Math.min(1,2000/Math.max(bitmap.width,bitmap.height)),blob;
   do{const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);blob=await new Promise(r=>canvas.toBlob(r,'image/png'));if(!blob)throw Error('Não foi possível preparar esta imagem.');if(blob.size<=3*1024*1024)break;scale*=0.8;}while(scale>0.04);
   if(blob.size>3*1024*1024)throw Error('Não foi possível reduzir a imagem. Recorte a parte importante.');
   const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Não foi possível ler a imagem.'));reader.readAsDataURL(blob);});
   return{name:(file.name||'Print').replace(/\.[^.]+$/,'').slice(0,110)+'.png',mime:'image/png',data:url.split(',')[1]};
  }finally{bitmap.close();}
 }
 async function add(files,room=getConversation()){
  const d=get(room);if(d.sending||d.processing){notice('Aguarde o envio ou preparo da imagem.');return;}d.processing=true;render();
  try{if(files.length+d.images.length>4)throw Error('Envie até quatro imagens por mensagem.');const ready=[];for(const file of files)ready.push(await prepare(file));const all=[...d.images,...ready];if(all.reduce((n,i)=>n+i.data.length*3/4,0)>8*1024*1024)throw Error('As imagens juntas excedem 8 MB. Envie menos imagens.');d.images.push(...ready);}catch(e){notice(e.message);}finally{d.processing=false;if(active===room)render();}
 }
 let pickerRoom;
 $('#chat-image-add').onclick=()=>{pickerRoom=getConversation();$('#chat-image-file').click();};
 $('#chat-image-file').onchange=e=>{const files=[...e.target.files];e.target.value='';if(files.length)void add(files,pickerRoom);};
 $('#composer').addEventListener('paste',e=>{const files=[...(e.clipboardData?.items??[])].filter(i=>i.kind==='file'&&i.type.startsWith('image/')).map(i=>i.getAsFile()).filter(Boolean);if(files.length){e.preventDefault();void add(files);}});
 $('#composer').addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault();});
 $('#composer').addEventListener('drop',e=>{if(e.dataTransfer?.files.length){e.preventDefault();void add([...e.dataTransfer.files]);}});
 return{activate,
  message(room){const d=get(room);if(room!==active||d.processing||d.sending)throw Error('Aguarde o preparo das imagens.');const text=$('#prompt').value.trim();if(!text&&!d.images.length)return null;const signature=JSON.stringify({text,images:d.images});if(signature!==d.signature){d.requestId=crypto.randomUUID();d.signature=signature;}d.text=$('#prompt').value;d.sending=true;render();return{conversation:room,text,images:structuredClone(d.images),requestId:d.requestId};},
  finished(room,requestId,ok){const d=get(room);d.sending=false;if(ok&&d.requestId===requestId){d.images=[];d.text='';d.signature=null;d.requestId=null;if(active===room)$('#prompt').value='';}if(active===room)render();},
  append(message,item,room){if(!message.images?.length)return;const row=document.createElement('div');row.className='message-images';for(const image of message.images){const button=document.createElement('button'),img=document.createElement('img');button.type='button';button.className='message-image image-preview';button.title='Ampliar '+image.name;img.alt=image.name;img.loading='lazy';button.append(img);row.append(button);const key=room+':'+image.id;if(!cache.has(key)){if(cache.size>100)cache.clear();cache.set(key,api('chat-image?'+new URLSearchParams({id:image.id,conversation:room})).catch(e=>{cache.delete(key);throw e;}));}cache.get(key).then(data=>{if(!button.isConnected||active!==room)return;img.src=dataURL(data);button.onclick=()=>zoom(img.src,image.name);}).catch(()=>{if(button.isConnected){button.textContent='Imagem indisponível';button.disabled=true;}});}item.append(row);}
 };
}
