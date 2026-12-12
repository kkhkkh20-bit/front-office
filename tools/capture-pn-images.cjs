'use strict';
/* Patch-note pictures (12-12). Builds nothing: run after
     bash build.sh && node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"
   Usage: node tools/capture-pn-images.cjs <scene-file.cjs> [outDir]
   A scene file exports {setup(page), shots:[{name, prepare(page), target:(page)=>locator, pad?}]} (see tools/pn-scenes/).
   Each shot is captured at deviceScaleFactor 2, then encoded in the browser as WebP: width ≤720px, ≤80KB (quality steps down).
   Output: <outDir>/<name>.<sha256:8>.webp plus <outDir>/shots.json ({name,file,w,h,bytes}). Raw PNGs go to $PN_RAW (default: os.tmpdir()). */
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const crypto=require('node:crypto');
const {chromium}=require('playwright');
const {MAX_W,MAX_BYTES,pnImageName}=require('./lib/pn-images.cjs');

const root=path.resolve(__dirname,'..');
const scene=require(path.resolve(process.argv[2]||path.join(__dirname,'pn-scenes/traits-1212.cjs')));
const outDir=path.resolve(process.argv[3]||path.join(root,'assets/guide',scene.dir));
const rawDir=process.env.PN_RAW||path.join(os.tmpdir(),'pn-raw');
const site=path.join(root,'site');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary','.woff2':'font/woff2'};

function serve(dir){
  const server=http.createServer((req,res)=>{
    let p=decodeURIComponent(new URL(req.url,'http://x').pathname);
    if(p.endsWith('/'))p+='index.html';
    const file=path.join(dir,p);
    if(!file.startsWith(dir)||!fs.existsSync(file)||!fs.statSync(file).isFile()){ res.writeHead(404); return res.end(); }
    res.writeHead(200,{'Content-Type':TYPES[path.extname(file)]||'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r=>server.listen(0,'127.0.0.1',()=>r(server)));
}

/* PNG -> WebP inside Chromium (no native image tools needed on Windows) */
async function toWebp(page,png){
  return page.evaluate(async({b64,maxW,maxBytes})=>{
    const img=new Image(); img.src='data:image/png;base64,'+b64; await img.decode();
    const w=Math.min(maxW,img.naturalWidth), h=Math.round(img.naturalHeight*w/img.naturalWidth);
    const c=document.createElement('canvas'); c.width=w; c.height=h;
    const g=c.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(img,0,0,w,h);
    for(const q of [.9,.85,.8,.75,.7,.65,.6,.55,.5,.45,.4]){
      const url=c.toDataURL('image/webp',q), b64o=url.slice(url.indexOf(',')+1);
      if(b64o.length*3/4<=maxBytes)return {b64:b64o,w,h,q};
    }
    return null;
  },{b64:png.toString('base64'),maxW:MAX_W,maxBytes:MAX_BYTES});
}

(async()=>{
  if(!fs.existsSync(path.join(site,'index.html')))throw Error('Build the site first (tools/build-site.cjs)');
  fs.mkdirSync(outDir,{recursive:true}); fs.mkdirSync(rawDir,{recursive:true});
  const server=await serve(site), url=`http://127.0.0.1:${server.address().port}/`;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/opt/pw-browsers/chromium')?'/opt/pw-browsers/chromium':undefined)});
  const out=[];
  try{
    const [vw,vh]=scene.viewport||[1366,768];
    const context=await browser.newContext({viewport:{width:vw,height:vh},deviceScaleFactor:2});
    const page=await context.newPage();
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.route(/^https:\/\//,route=>route.abort());
    await page.goto(url);
    await page.evaluate(()=>window.fronttimeOpen&&window.fronttimeOpen());
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0&&typeof G!=='undefined',null,{timeout:120000});
    await page.evaluate(()=>document.querySelectorAll('.tpn-w').forEach(x=>x.remove())); /* the title update popup */
    await scene.setup(page);
    for(const shot of scene.shots){
      await shot.prepare(page);
      await page.waitForTimeout(400);
      const el=shot.target(page); await el.first().waitFor();
      /* crop = union of every matched element, so a scene can pick columns or the first cards */
      const box=shot.box?await page.evaluate(shot.box):await el.evaluateAll(L=>{ const r=L.map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height); const x=Math.min(...r.map(r=>r.left)),y=Math.min(...r.map(r=>r.top)); return {x,y,width:Math.max(...r.map(r=>r.right))-x,height:Math.max(...r.map(r=>r.bottom))-y}; });
      const pad=shot.pad??8, view=page.viewportSize();
      const clip={x:Math.max(0,box.x-pad),y:Math.max(0,box.y-pad)}; clip.width=Math.min(view.width-clip.x,box.width+pad*2); clip.height=Math.min(view.height-clip.y,box.height+pad*2);
      const png=await page.screenshot({clip,animations:'disabled'});
      fs.writeFileSync(path.join(rawDir,shot.name+'.png'),png);
      const webp=await toWebp(page,png);
      if(!webp)throw Error(shot.name+': cannot fit '+MAX_BYTES+' bytes');
      const data=Buffer.from(webp.b64,'base64'), file=pnImageName(shot.name,data);
      for(const old of fs.readdirSync(outDir))if(old.startsWith(shot.name+'.')&&old.endsWith('.webp')&&old!==file)fs.unlinkSync(path.join(outDir,old));
      fs.writeFileSync(path.join(outDir,file),data);
      out.push({name:shot.name,file,w:webp.w,h:webp.h,bytes:data.length,q:webp.q});
      console.log(`${file} ${webp.w}x${webp.h} ${data.length}B q${webp.q}`);
    }
    if(errors.length)throw Error('page errors: '+errors.join(' | '));
    await context.close();
  }finally{ await browser.close(); server.close(); }
  fs.writeFileSync(path.join(outDir,'shots.json'),JSON.stringify(out,null,1)+'\n');
})().catch(e=>{ console.error(e); process.exitCode=1; });
