/* Mobile 3D broadcast memory (12-17 cafe report: phones reload the tab after 1-2 PAs).
   Phone emulation (390x844, DPR 3, touch). Plays plate appearances in the 3D cast and
   records live WebGL objects (textures/buffers/programs/framebuffers/renderbuffers),
   estimated GPU bytes, three.js renderer.info, drawing buffer size and JS heap after
   1, 5 and 20 PAs. Then forces WEBGL_lose_context and checks that the cast keeps
   going in the 2D broadcast without page errors.
   PAS=20 (number of PAs), OUT=file.json (save numbers), STRICT=0 (only report). */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
// Tally WebGL objects and their approximate GPU bytes before three.js creates its context.
function glHook(){
 const meta=new WeakMap(),live={texture:new Map(),buffer:new Map(),program:new Set(),framebuffer:new Set(),renderbuffer:new Map()},bound={tex:null,buf:{},rb:null},peak={bytes:0};
 const bpp=(fmt,type)=>{const G=WebGL2RenderingContext;if(type===G.FLOAT)return 16;if(type===G.HALF_FLOAT)return 8;return 4;};
 const sum=()=>{let t=0,b=0,r=0;for(const v of live.texture.values())t+=v;for(const v of live.buffer.values())b+=v;for(const v of live.renderbuffer.values())r+=v;return {t,b,r};};
 const touch=()=>{const s=sum(),n=s.t+s.b+s.r;if(n>peak.bytes)peak.bytes=n;};
 for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){const P=C.prototype,wrap=(name,fn)=>{const o=P[name];if(!o)return;P[name]=function(...a){const r=o.apply(this,a);try{fn.call(this,a,r);}catch(e){}return r;};};
  wrap('createTexture',(a,r)=>live.texture.set(r,0));wrap('deleteTexture',a=>{live.texture.delete(a[0]);});wrap('bindTexture',a=>{bound.tex=a[1];});
  const setTex=(level,bytes,dim)=>{if(!bound.tex||!live.texture.has(bound.tex))return;if(level===0){live.texture.set(bound.tex,(live.texture.get(bound.tex)||0)+bytes);if(dim)meta.set(bound.tex,dim);}touch();};
  wrap('texImage2D',a=>{let w,h,fmt,type;if(a.length>=8){w=a[3];h=a[4];fmt=a[6];type=a[7];}else{const src=a[5];w=src?.videoWidth||src?.naturalWidth||src?.width||0;h=src?.videoHeight||src?.naturalHeight||src?.height||0;fmt=a[3];type=a[4];}const face=a[0]!==this.TEXTURE_2D?1:1;setTex(a[1],Math.round(w*h*bpp(fmt,type)*face*(a[0]===this.TEXTURE_2D?4/3:1)),w+'x'+h+(a.length>=8?' data':' img'));});
  wrap('texImage3D',a=>setTex(a[1],a[3]*a[4]*a[5]*4));
  wrap('texStorage2D',a=>{if(!bound.tex||!live.texture.has(bound.tex))return;const fm=a[2],w=a[3],h=a[4],b=(fm===0x8814||fm===0x881A)?(fm===0x8814?16:8):fm>=0x8E8C&&fm<=0x8E8F||fm>=0x9270&&fm<=0x9279||fm>=0x93B0&&fm<=0x93DD||fm>=0x83F0&&fm<=0x83F3||fm>=0x8C4C&&fm<=0x8C4F?1:4;const faces=a[0]===this.TEXTURE_CUBE_MAP?6:1;live.texture.set(bound.tex,Math.round(w*h*b*faces*(a[1]>1?4/3:1)));meta.set(bound.tex,w+'x'+h+' storage 0x'+fm.toString(16)+' L'+a[1]);touch();});
  wrap('texStorage3D',a=>{if(!bound.tex||!live.texture.has(bound.tex))return;live.texture.set(bound.tex,a[3]*a[4]*a[5]*4);touch();});
  wrap('compressedTexImage2D',a=>{const d=a[a.length-1];setTex(a[1],d?.byteLength||0,a[3]+'x'+a[4]+' cmp 0x'+a[2].toString(16));});
  wrap('compressedTexSubImage2D',a=>{const d=a.find(x=>ArrayBuffer.isView(x));if(a[1]===0&&bound.tex&&live.texture.has(bound.tex)){live.texture.set(bound.tex,(live.texture.get(bound.tex)||0)+(d?.byteLength||0));touch();}});
  wrap('createBuffer',(a,r)=>live.buffer.set(r,0));wrap('deleteBuffer',a=>{live.buffer.delete(a[0]);});wrap('bindBuffer',a=>{bound.buf[a[0]]=a[1];});
  wrap('bufferData',function(a){const b=bound.buf[a[0]];if(!b||!live.buffer.has(b))return;live.buffer.set(b,typeof a[1]==='number'?a[1]:(a[1]?.byteLength||0));touch();});
  wrap('createProgram',(a,r)=>live.program.add(r));wrap('deleteProgram',a=>{live.program.delete(a[0]);});
  wrap('createFramebuffer',(a,r)=>live.framebuffer.add(r));wrap('deleteFramebuffer',a=>{live.framebuffer.delete(a[0]);});
  wrap('createRenderbuffer',(a,r)=>live.renderbuffer.set(r,0));wrap('deleteRenderbuffer',a=>{live.renderbuffer.delete(a[0]);});wrap('bindRenderbuffer',a=>{bound.rb=a[1];});
  const rbs=(a,samples)=>{if(!bound.rb||!live.renderbuffer.has(bound.rb))return;live.renderbuffer.set(bound.rb,a[a.length-2]*a[a.length-1]*4*Math.max(1,samples));touch();};
  wrap('renderbufferStorage',a=>rbs(a,1));wrap('renderbufferStorageMultisample',a=>rbs(a,a[1]));
 }
 window.__glTex=()=>{const m={};for(const [t,b] of live.texture){const k=meta.get(t)||'?';const e=m[k]||(m[k]={n:0,mb:0});e.n++;e.mb=+(e.mb+b/1048576).toFixed(1);}return m;};
 window.__glStats=()=>{const s=sum();let big=0;for(const b of live.texture.values())if(b>=16384)big++;return {textures:live.texture.size,bigTextures:big,buffers:live.buffer.size,programs:live.program.size,framebuffers:live.framebuffer.size,renderbuffers:live.renderbuffer.size,texMB:+(s.t/1048576).toFixed(1),bufMB:+(s.b/1048576).toFixed(1),rbMB:+(s.r/1048576).toFixed(1),totalMB:+((s.t+s.b+s.r)/1048576).toFixed(1),peakMB:+(peak.bytes/1048576).toFixed(1)};};
}
const phoneGpu=()=>{for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){const o=C.prototype.getParameter;C.prototype.getParameter=function(p){return p===0x9246?'Adreno (TM) 740':p===0x9245?'Qualcomm':o.call(this,p);};}};
const setupGame=()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open+2;for(const t of G.teams)setEntry(t.id);const op=G.teams.find(t=>t.id!==G.user).id,g=simGame(G.day,G.user,op,false);applyGame(G.day,G.user,op,g,false);G.games=[gameRecord(G.day,G.user,op,g,'')];UI.title=false;UI.tab='home';render();};
const hostState=()=>{const h=document.querySelector('#cs-3d');return {state:h?.dataset.state,fail:h?.dataset.fail,bg:h?.dataset.bg||null,renderer:h?.parentElement.dataset.renderer,text:h?.querySelector('.cs-3d-status')?.textContent,info:Match3D.info()};};
(async()=>{const root=path.resolve(__dirname,'..');if(!process.env.SKIP_SITE_BUILD)buildSite({root});const server=await startSiteServer(path.join(root,'site'));let browser;const errors=[],out={};const PAS=+(process.env.PAS||20),STRICT=process.env.STRICT!=='0';try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc']});
 // Phone: 390x844, DPR 3, touch. The GPU name reads as a phone GPU so the page takes the hardware path
 // (pixel ratio, shadows) instead of its software-rendering path.
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'});
 async function openPage(init){const page=await ctx.newPage();await page.addInitScript(glHook);if(process.env.GPU!=='software')await page.addInitScript(phoneGpu);await page.addInitScript(()=>{window.__FO3D_DEBUG=1;window.__FO3D_AUTO=0;}); /* memory is measured at the device profile; SwiftShader frames are slow, so the frame-rate steps (checked in check-3d-auto-quality.cjs) stay off here */if(process.env.DEVICE_MEMORY)await page.addInitScript(m=>{Object.defineProperty(navigator,'deviceMemory',{get:()=>m});},+process.env.DEVICE_MEMORY);if(init)await page.addInitScript(init);
  await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await page.route('https://www.googletagmanager.com/**',r=>r.fulfill({body:'',contentType:'text/javascript'}));
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|favicon/.test(m.text()))errors.push('console: '+m.text().slice(0,200));});
  await page.goto(server.url);if(await page.locator('.tpn-ok').isVisible())await page.locator('.tpn-ok').click();await page.evaluate(()=>window.fronttimeOpen());
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await page.waitForFunction(()=>typeof newGame==='function'&&typeof A!=='undefined');
  await page.evaluate(setupGame);return page;}
 const page=await openPage();
 const result0=await page.evaluate(()=>{const g=G.games[0];return {hs:g.hs,as:g.as,pbp:JSON.stringify(g.pbp).length};});
 const cdp=await ctx.newCDPSession(page);
 // Baseline before the broadcast opens: the game page alone.
 {await page.evaluate(()=>window.gc?.());await cdp.send('HeapProfiler.collectGarbage').catch(()=>{});const h=await cdp.send('Runtime.getHeapUsage');out.base={heapMB:+(h.usedSize/1048576).toFixed(1),backingMB:h.backingStorageSize!=null?+(h.backingStorageSize/1048576).toFixed(1):undefined};console.log('base',JSON.stringify(out.base));}
 await page.evaluate(()=>{A.cast(0);castJump(0,false);});
 await page.waitForFunction(()=>typeof Match3D!=='undefined'&&Match3D.ready(),{},{timeout:240000});
 const snap=async label=>{await page.evaluate(()=>window.gc?.());await cdp.send('HeapProfiler.collectGarbage').catch(()=>{});const heap=await cdp.send('Runtime.getHeapUsage');if(process.env.TEX)console.log(label,'tex',JSON.stringify(await page.evaluate(()=>Object.entries(window.__glTex()).sort((a,b)=>b[1].mb-a[1].mb).slice(0,25))));const r=await page.evaluate(()=>{const i=Match3D.info(),c=document.querySelector('#cs-3d canvas'),gl=c?.getContext('webgl2');return {k:UI.cast?.k,three:i?{...i.memory,calls:i.calls,triangles:i.triangles,pixelRatio:i.pixelRatio,actors:i.actors}:null,canvas:c?{css:[Math.round(c.clientWidth),Math.round(c.clientHeight)],buffer:[gl?.drawingBufferWidth,gl?.drawingBufferHeight]}:null,gl:window.__glStats(),canvases:document.querySelectorAll('canvas').length,labels:document.querySelectorAll('.cs-3d-labels > *').length,dom:document.getElementsByTagName('*').length};});
  // CPU copies the scene keeps: compressed mip data, decoded images, drawn canvases, geometry arrays.
  r.cpu=await page.evaluate(()=>{const s=globalThis.__s;if(!s)return null;const tex=new Set(),geo=new Set();const visit=root=>root?.traverse?.(n=>{if(n.geometry)geo.add(n.geometry);for(const m of [].concat(n.material||[]))for(const k in m){const v=m[k];if(v?.isTexture)tex.add(v);}});visit(s.scene);for(const k in s.assets||{})visit(s.assets[k]?.scene);for(const t of s.ownedTextures||[])tex.add(t);for(const t of s.numberTextures?.values()||[])tex.add(t);let mip=0,bmp=0,cvs=0,g=0;for(const t of tex){if(t.mipmaps?.length&&t.mipmaps[0]?.data)mip+=t.mipmaps.reduce((n,m)=>n+(m.data?.byteLength||0),0);else{const i=t.image;if(!i)continue;if(typeof ImageBitmap!=='undefined'&&i instanceof ImageBitmap)bmp+=i.width*i.height*4;else if(i instanceof HTMLCanvasElement)cvs+=i.width*i.height*4;}}const arr=new Set();for(const x of geo){for(const a of Object.values(x.attributes))arr.add(a.array||a.data?.array);if(x.index)arr.add(x.index.array);}for(const a of arr)g+=a?.byteLength||0;const M=n=>+(n/1048576).toFixed(1);return {textures:tex.size,mipDataMB:M(mip),bitmapMB:M(bmp),canvasMB:M(cvs),geometryMB:M(g)};});
  r.heapMB=+(heap.usedSize/1048576).toFixed(1);r.backingMB=heap.backingStorageSize!=null?+(heap.backingStorageSize/1048576).toFixed(1):undefined;out[label]=r;console.log(label,JSON.stringify(r));return r;};
 await snap('ready');
 // Plate appearances: pbp rows whose batter is a player id. Jump to each PA start and play it at 3x until the cast moves on.
 const pas=await page.evaluate(()=>G.games[0].pbp.map((x,i)=>typeof x[1]==='number'?i:-1).filter(i=>i>=0));
 const marks=new Set([1,5,PAS]);let done=0;const t0=Date.now();
 for(const k of pas.slice(0,PAS)){
  await page.evaluate(k=>{UI.cast.spd=3;UI.cast.mode='all';castJump(k,true);},k);
  await page.waitForFunction(k=>!UI.cast||UI.cast.k>k||!CT.run&&!UI.cast.play,k,{timeout:240000,polling:200});
  done++;if(marks.has(done))await snap('pa'+done);
 }
 out.seconds=Math.round((Date.now()-t0)/1000);
 // (a) Context loss: the broadcast keeps running in 2D and 3D does not reopen on its own.
 await page.evaluate(()=>{const c=document.querySelector('#cs-3d canvas');c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();});
 await page.waitForFunction(()=>document.querySelector('#cs-3d')?.dataset.state==='fallback',{},{timeout:30000});
 const lost=out.contextLost=await page.evaluate(hostState);console.log('context lost',JSON.stringify(lost));
 const next=pas[PAS]||pas[pas.length-1];
 await page.evaluate(k=>{UI.cast.spd=3;castJump(k,true);},next);
 await page.waitForFunction(k=>UI.cast.k>k,next,{timeout:120000,polling:200});
 out.afterLoss=await page.evaluate(()=>({k:UI.cast.k,state:document.querySelector('#cs-3d')?.dataset.state,renderer:document.querySelector('#cs-3d')?.parentElement.dataset.renderer}));console.log('after loss',JSON.stringify(out.afterLoss));
 const result1=await page.evaluate(()=>{const g=G.games[0];return {hs:g.hs,as:g.as,pbp:JSON.stringify(g.pbp).length};});
 assert.deepEqual(result1,result0,'the broadcast must not change the game result');
 assert.equal(lost.state,'fallback');assert.equal(lost.renderer,'fallback');assert.equal(lost.info,null,'3D scene is released after context loss');assert.equal(out.afterLoss.renderer,'fallback','the 2D broadcast continues after context loss');
 // (b) The next broadcast in this tab starts in the basic view; 3D 다시 시도 opens 3D one profile lower (phone: 1x).
 await page.evaluate(()=>{A.castClose(true);A.cast(0);});
 await page.waitForFunction(()=>document.querySelector('#cs-3d')?.dataset.fail==='guard',{},{timeout:60000});
 const guard=out.nextCast=await page.evaluate(hostState);console.log('next cast',JSON.stringify(guard));
 assert.equal(guard.state,'fallback');assert.match(guard.text,/기본 중계로 봅니다.*3D 다시 시도/);assert.equal(guard.info,null);
 assert.ok(await page.locator('[data-a="castRetry3d"]').isVisible(),'3D 다시 시도 button');
 await page.locator('[data-a="castRetry3d"]').click();
 await page.waitForFunction(()=>Match3D.ready(),{},{timeout:240000});
 const retry=out.retry=await page.evaluate(()=>({pixelRatio:Match3D.info().pixelRatio,state:document.querySelector('#cs-3d').dataset.state}));console.log('retry',JSON.stringify(retry));
 assert.equal(retry.state,'ready');assert.equal(retry.pixelRatio,1,'retry after a loss: min profile on a phone');
 await page.evaluate(()=>A.castClose(true));
 // (c) A tab that died while 3D was drawing comes back with the live mark: the first broadcast starts in the basic view.
 const crashed=await openPage(()=>{try{sessionStorage.setItem('fo3d-live','1');}catch(e){}});
 await crashed.evaluate(()=>{A.cast(0);castJump(0,false);});
 await crashed.waitForFunction(()=>document.querySelector('#cs-3d')?.dataset.fail==='guard',{},{timeout:120000});
 const crash=out.crash=await crashed.evaluate(hostState);console.log('after crash',JSON.stringify(crash));
 assert.match(crash.text,/화면이 다시 열렸습니다/);assert.equal(crash.renderer,'fallback');
 out.errors=errors;
 if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(out,null,1));
 if(STRICT){const a=out.pa5.gl,b=out['pa'+PAS].gl;
  // Skeleton bone textures (12x12, 2 KB) come and go with the players on screen; count textures of 16 KB and up.
  for(const key of ['bigTextures','buffers','programs','framebuffers','renderbuffers'])assert.ok(b[key]<=a[key]+4,`${key} stays flat from PA 5 to PA ${PAS}: ${a[key]} -> ${b[key]}`);
  assert.ok(b.totalMB<=a.totalMB+8,`GPU bytes stay flat: ${a.totalMB} -> ${b.totalMB} MB`);
  assert.ok(b.totalMB<=200,`phone GPU budget: ${b.totalMB} MB`);
  assert.ok(out.pa1.canvas.buffer[0]*out.pa1.canvas.buffer[1]<=out.pa1.canvas.css[0]*out.pa1.canvas.css[1]*1.5*1.5+4,'phone drawing buffer is at most 1.5x CSS pixels');}
 assert.deepEqual(errors,[]);console.log('모바일 3D 메모리·컨텍스트 손실 점검 통과');
 }finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
