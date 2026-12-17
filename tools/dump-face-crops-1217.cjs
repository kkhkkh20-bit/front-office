/* Dump the game's own small crops of every pro (FACE6) and foreign (FACE17)
   template as PNG files, for tools/gen-face-race-1217.py. Run once:
   node tools/dump-face-crops-1217.cjs <out-dir>   (needs bash build.sh first) */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'face-crops');
(async()=>{const site=fs.mkdtempSync(path.join(os.tmpdir(),'front-face-race-'));let browser,server;try{
 buildSite({root,out:site});server=await startSiteServer(site);
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 const page=await (await browser.newContext({viewport:{width:1366,height:768}})).newPage();
 await openSiteGame(page,server.url);
 await page.evaluate(()=>{DEMO.on=false;withRng(12171217,()=>{buildWorld({lite:true});UI.world=G;UI.worldJ=true;G=null;UI.smode='take';A.startGo('0');});});
 for(const s of ['p','f17']){
  const n=await page.evaluate(s=>(s==='p'?FACE6:FACE17).ids.length,s);fs.mkdirSync(path.join(out,s),{recursive:true});
  for(let a=0;a<n;a+=50){
   const L=Array.from({length:Math.min(50,n-a)},(_,i)=>a+i);
   await page.waitForFunction(({s,L})=>L.every(c=>{const u=faceCut(s==='p'?{s:'p',t:0,c}:{s:'f17',c});return u&&u!==F6WAIT;}),{s,L},{timeout:180000});
   const urls=await page.evaluate(({s,L})=>L.map(c=>faceCut(s==='p'?{s:'p',t:0,c}:{s:'f17',c})),{s,L});
   urls.forEach((u,i)=>fs.writeFileSync(path.join(out,s,String(L[i]).padStart(4,'0')+'.'+(/^data:image\/png/.test(u)?'png':'jpg')),Buffer.from(u.split(',')[1],'base64')));
  }
  console.log(s,n);
 }
 // Template metadata without image data, for the classifier's authored labels.
 const meta=await page.evaluate(()=>{const strip=L=>L.map(x=>Object.fromEntries(Object.entries(x).filter(([k,v])=>typeof v!=='string'||v.length<80)));return {p:strip(FACE6.ids),f17:strip(FACE17.ids)};});
 fs.writeFileSync(path.join(out,'meta.json'),JSON.stringify(meta));
}finally{await browser?.close();await server?.close();fs.rmSync(site,{recursive:true,force:true});}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
