/* Patch-note pictures (owner 12-12): turn a Playwright PNG screenshot into a WebP that fits the patch-note rules
   (width <= 720px, <= 80KB). Encoding runs in Chromium (canvas.toDataURL('image/webp')), so no extra tools are needed.
   saveWebp(browser, png, file, {maxW, maxKB}) -> {w, h, kb, q}. Quality steps down from .86 until the file fits; then the width shrinks. */
const fs=require('node:fs');
async function saveWebp(browser,png,file,{maxW=720,maxKB=80}={}){
  const page=await browser.newPage();
  try{
    const out=await page.evaluate(async({src,maxW,maxKB})=>{
      const img=new Image(); img.src=src; await img.decode();
      let w=Math.min(maxW,img.naturalWidth);
      for(;;){
        const h=Math.round(img.naturalHeight*w/img.naturalWidth), c=document.createElement('canvas'); c.width=w; c.height=h;
        const x=c.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(img,0,0,w,h);
        for(const q of [.86,.8,.74,.68,.62,.56,.5]){
          const d=c.toDataURL('image/webp',q), kb=Math.ceil((d.length-d.indexOf(',')-1)*3/4/1024);
          if(kb<=maxKB)return {d,w,h,kb,q};
        }
        w=Math.round(w*.9); if(w<240)throw new Error('cannot fit '+maxKB+'KB');
      }
    },{src:'data:image/png;base64,'+png.toString('base64'),maxW,maxKB});
    const buf=Buffer.from(out.d.slice(out.d.indexOf(',')+1),'base64'); fs.writeFileSync(file,buf);
    return {w:out.w,h:out.h,kb:Math.ceil(buf.length/1024),q:out.q};
  }finally{ await page.close(); }
}
module.exports={saveWebp};
