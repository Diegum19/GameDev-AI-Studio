import {crc32,deflateSync} from 'node:zlib';
import {randomBytes} from 'node:crypto';
export function pngChunk(type,data){const kind=Buffer.from(type),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([kind,data])));return Buffer.concat([n,kind,data,crc]);}
export function chatImage({width=24,height=24,noise=false,secret}={}){
 const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=6;
 const stride=width*4+1,pixels=noise?randomBytes(stride*height):Buffer.alloc(stride*height);for(let y=0;y<height;y++){pixels[y*stride]=0;if(!noise)for(let x=0;x<width;x++){const at=y*stride+1+x*4;pixels[at+(x<width/2?0:2)]=255;pixels[at+3]=255;}}
 const bytes=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',header),...(secret?[pngChunk('tEXt',Buffer.from('Description\0'+secret))]:[]),pngChunk('IDAT',deflateSync(pixels)),pngChunk('IEND',Buffer.alloc(0))]);
 return{name:'referencia.png',mime:'image/png',data:bytes.toString('base64')};
}
