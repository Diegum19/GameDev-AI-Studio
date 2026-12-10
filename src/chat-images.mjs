import {createHash,randomUUID} from 'node:crypto';
import {inflateSync,crc32} from 'node:zlib';
import {AppError} from './errors.mjs';

export const MAX_CHAT_IMAGES=4,MAX_IMAGE_BYTES=3*1024*1024,MAX_CHAT_IMAGE_BYTES=8*1024*1024;
export const MAX_CHAT_BODY=12*1024*1024,MAX_VISUAL_CONTEXT=24*1024*1024;
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
// The renderer decodes photos and re-encodes PNG. Validate the actual container,
// CRCs and bounded pixel stream here too; never accept URLs, file paths or SVG.
function png(bytes){
 if(bytes.length<57||!bytes.subarray(0,8).equals(signature))throw new AppError('Imagem inválida. Adicione uma foto ou print pelo botão de imagens.');
 let at=8,width,height,channels,ended=false,hasData=false,afterData=false,palette=false,transparency=false;const kept=[signature],compressed=[];
 while(at<bytes.length){
  if(at+12>bytes.length)throw new AppError('Imagem PNG incompleta.');
  const n=bytes.readUInt32BE(at),end=at+12+n;if(end>bytes.length)throw new AppError('Imagem PNG incompleta.');
  const type=bytes.toString('ascii',at+4,at+8),data=bytes.subarray(at+8,at+8+n);
  if(!/^[A-Za-z]{4}$/.test(type)||crc32(bytes.subarray(at+4,at+8+n))!==bytes.readUInt32BE(at+8+n))throw new AppError('A integridade da imagem PNG falhou.');
  if(!width&&type!=='IHDR')throw new AppError('Cabeçalho PNG inválido.');
  if(type==='IHDR'){
   if(width||n!==13)throw new AppError('Cabeçalho PNG inválido.');
   width=data.readUInt32BE(0);height=data.readUInt32BE(4);channels=({0:1,2:3,3:1,4:2,6:4})[data[9]];
   if(!width||!height||width>2048||height>2048||width*height>4_000_000||data[8]!==8||!channels||data[10]||data[11]||data[12])throw new AppError('A imagem precisa ser reduzida pelo seletor do chat.');
  }else if(type==='PLTE'){if(hasData||palette||!n||n>768||n%3)throw new AppError('Paleta PNG inválida.');palette=true;
  }else if(type==='tRNS'){if(hasData||transparency||![0,2,3].includes(kept[1][17])||n>256)throw new AppError('Transparência PNG inválida.');transparency=true;
  }else if(type==='IDAT'){if(afterData)throw new AppError('Ordem PNG inválida.');hasData=true;compressed.push(data);
  }else if(type==='IEND'){if(n||!hasData||end!==bytes.length)throw new AppError('Final PNG inválido.');ended=true;
  }else{if(type[0]===type[0].toUpperCase()||['acTL','fcTL','fdAT'].includes(type))throw new AppError('Formato PNG não suportado. Envie uma imagem estática.');if(hasData)afterData=true;}
  if(['IHDR','PLTE','tRNS','IDAT','IEND'].includes(type))kept.push(bytes.subarray(at,end));
  at=end;
 }
 if(!ended||kept[1][17]===3&&!palette)throw new AppError('Imagem PNG incompleta.');
 const stride=width*channels+1,expected=stride*height;let pixels;
 try{pixels=inflateSync(Buffer.concat(compressed),{maxOutputLength:expected});}catch{throw new AppError('Dados da imagem PNG inválidos.');}
 if(pixels.length!==expected)throw new AppError('Dimensões da imagem PNG inválidas.');
 for(let i=0;i<pixels.length;i+=stride)if(pixels[i]>4)throw new AppError('Filtro PNG inválido.');
 return{bytes:Buffer.concat(kept),width,height};
}
export function validateImages(images=[],{maxCount=MAX_CHAT_IMAGES,maxBytes=MAX_CHAT_IMAGE_BYTES}={}){
 if(!Array.isArray(images)||images.length>maxCount)throw new AppError(`Envie até ${maxCount} imagens por mensagem.`,413);
 let total=0;return images.map((image,i)=>{
  if(!image||image.mime!=='image/png'||typeof image.data!=='string'||image.data.length>Math.ceil(MAX_IMAGE_BYTES/3)*4||!image.data.length||!/^[A-Za-z0-9+/]+={0,2}$/.test(image.data))throw new AppError('Anexo de imagem inválido ou grande demais.',413);
  const original=Buffer.from(image.data,'base64');if(original.toString('base64')!==image.data||(total+=original.length)>maxBytes)throw new AppError('As imagens excedem o limite da mensagem.',413);
  const {bytes,width,height}=png(original),name=(typeof image.name==='string'?image.name:'Imagem '+(i+1)+'.png').replace(/[\x00-\x1f\x7f\\/]/g,'_').slice(0,120)||'Imagem.png';
  return{name,mime:'image/png',data:bytes.toString('base64'),hash:createHash('sha256').update(bytes).digest('hex'),size:bytes.length,width,height};
 });
}
export const imageFingerprint=images=>JSON.stringify(images.map(i=>[i.name,i.hash]));
export function chatInput(input){
 const images=validateImages(input.images),text=typeof input.text==='string'?input.text.trim():'';
 if(text.length>20000||!text&&!images.length)throw new AppError('Escreva uma mensagem ou adicione uma imagem.');
 return{...input,text:text||'Analise as imagens anexadas e use-as como referência para o desenvolvimento do jogo.',images};
}
export class ChatImages{
 constructor(owner){this.owner=owner;this.db=owner.db;this.db.exec('CREATE TABLE IF NOT EXISTS chat_images(id TEXT PRIMARY KEY,message TEXT NOT NULL REFERENCES messages(id),room TEXT NOT NULL,owner TEXT NOT NULL,task TEXT NOT NULL,position INTEGER NOT NULL,name TEXT NOT NULL,mime TEXT NOT NULL,data TEXT NOT NULL,hash TEXT NOT NULL,size INTEGER NOT NULL,width INTEGER NOT NULL,height INTEGER NOT NULL);CREATE INDEX IF NOT EXISTS chat_images_message ON chat_images(message,room);CREATE INDEX IF NOT EXISTS chat_images_task ON chat_images(task,room)');}
 put({message,room,owner,task},images){for(const [position,i]of images.entries())this.db.prepare('INSERT INTO chat_images VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(randomUUID(),String(message),room,owner,task,position,i.name,i.mime,i.data,i.hash,i.size,i.width,i.height);}
 metadata(message,room){return this.db.prepare('SELECT id,name,mime,hash,size,width,height FROM chat_images WHERE message=? AND room=? ORDER BY position').all(String(message),room);}
 inputs(task,room){return this.db.prepare('SELECT name,mime,data,hash FROM chat_images WHERE task=? AND room=? ORDER BY position').all(task,room);}
 read(id,room){const row=this.db.prepare('SELECT name,mime,data,hash FROM chat_images WHERE id=? AND room=?').get(id,room);if(!row)throw new AppError('Imagem indisponível nesta conversa.',404);return row;}
}
