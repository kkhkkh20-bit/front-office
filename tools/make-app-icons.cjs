// Offline export only. ImageMagick 7 (magick) or 6 (convert) is enough.
// The HTML and site builders read the checked-in PNGs and need no renderer.
const {execFileSync,spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../assets/app');
const source=path.join(dir,'icon-source.png');
const magick=spawnSync('magick',['-version']).status===0?'magick':'convert';
if(!execFileSync(magick,['-version'],{encoding:'utf8'}).includes('ImageMagick'))throw Error('ImageMagick required');
const variants=[
  ['favicon.png',64],['apple-touch-icon.png',180],
  ['icon-192.png',192],['icon-512.png',512],['icon-maskable-512.png',512,400]
];
for(const [name,size,art=size] of variants){
  const args=[source,'-strip','-filter','Lanczos','-resize',art+'x'+art];
  if(art!==size){
    // Leave both tips of the F inside the 40% radius safe zone. Extend
    // the opaque edge into the bleed so non-circular masks stay seamless.
    const pad=(size-art)/2;
    args.push('-virtual-pixel','edge','-filter','point','-define',
      'distort:viewport='+size+'x'+size+'-'+pad+'-'+pad,'-distort','SRT','0','+repage');
  }
  const data=execFileSync(magick,[...args,'-define','png:exclude-chunk=date,time','PNG24:-']);
  if(data.readUInt32BE(16)!==size||data.readUInt32BE(20)!==size)throw Error('Unexpected size for '+name);
  const file=path.join(dir,name);
  fs.writeFileSync(file+'.tmp',data);
  fs.renameSync(file+'.tmp',file);
  console.log(name,data.length);
}
