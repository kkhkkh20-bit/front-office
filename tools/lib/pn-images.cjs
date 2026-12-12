'use strict';
/* Patch-note picture rules (12-12): WebP, width ≤720px, ≤80KB, file name <slug>.<sha256 first 8>.webp.
   build-site guideFiles() calls checkPnImage on every hashed WebP under assets/guide/. */
const crypto=require('node:crypto');
const MAX_W=720, MAX_BYTES=80*1024;
const HASHED=/^([a-z0-9-]+)\.([0-9a-f]{8})\.webp$/;
const sha8=data=>crypto.createHash('sha256').update(data).digest('hex').slice(0,8);
const pnImageName=(slug,data)=>`${slug}.${sha8(data)}.webp`;
/* WebP canvas width from the RIFF header (VP8 / VP8L / VP8X) */
function webpSize(b){
  if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')return null;
  const kind=b.toString('ascii',12,16);
  if(kind==='VP8X')return {w:1+b.readUIntLE(24,3),h:1+b.readUIntLE(27,3)};
  if(kind==='VP8 ')return {w:b.readUInt16LE(26)&0x3fff,h:b.readUInt16LE(28)&0x3fff};
  if(kind==='VP8L'){ const v=b.readUInt32LE(21); return {w:(v&0x3fff)+1,h:((v>>14)&0x3fff)+1}; }
  return null;
}
function checkPnImage(name,data){
  const m=HASHED.exec(name); if(!m)return;
  if(m[2]!==sha8(data))throw Error(`Patch-note picture ${name}: name hash does not match content (${sha8(data)})`);
  if(data.length>MAX_BYTES)throw Error(`Patch-note picture ${name}: ${data.length} bytes > ${MAX_BYTES}`);
  const s=webpSize(data); if(!s)throw Error(`Patch-note picture ${name}: not a WebP`);
  if(s.w>MAX_W)throw Error(`Patch-note picture ${name}: width ${s.w} > ${MAX_W}`);
}
module.exports={MAX_W,MAX_BYTES,pnImageName,webpSize,checkPnImage};
