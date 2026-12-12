/* Club logo crop (71b_photo_edit.js logoCrop): settings logo upload opens the shared crop dialog with logo options;
   background removal + auto margin, touch drag/pinch at 390px, output 256px + 64px with transparent corners.
   Usage: bash build.sh && node tools/check-logo-crop-1212.cjs [--shots] (CHROMIUM_EXECUTABLE_PATH optional) */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const SHOTS=process.argv.includes('--shots'), OUT=path.resolve(__dirname,'../docs/claude/logo-crop-1212');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;
try{browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
for(const [width,height,touch] of [[1366,768,false],[390,844,true]]){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:SHOTS?2:1}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('home');});
 /* sample "AI-made" logo: off-white background, crest off-centre with wide uneven margins, white field inside the crest */
 const png=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=900; c.height=700; const g=c.getContext('2d'); g.fillStyle='#f7f6f2'; g.fillRect(0,0,900,700);
   g.fillStyle='#14306b'; g.beginPath(); g.moveTo(220,120); g.lineTo(520,120); g.lineTo(520,330); g.quadraticCurveTo(520,470,370,540); g.quadraticCurveTo(220,470,220,330); g.closePath(); g.fill();
   g.fillStyle='#f7f6f2'; g.fillRect(260,160,220,150); g.fillStyle='#d4202e'; g.font='bold 120px sans-serif'; g.textAlign='center'; g.fillText('FO',370,290); g.fillStyle='#d4202e'; g.fillRect(250,360,240,26);
   return c.toDataURL('image/png').split(',')[1]; });
 const tid=await p.evaluate(()=>G.user);
 await p.evaluate(t=>{ const i=document.createElement('input'); i.type='file'; i.hidden=true; i.dataset.lgimg=String(t); i.id='lgtest'; document.body.appendChild(i); },tid);
 await p.locator('#lgtest').setInputFiles({name:'club-logo.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await p.waitForSelector('#phdlg .ph-logo .phc-stage canvas');await p.waitForTimeout(200);
 assert.equal(await p.locator('#phdlg [data-lgp]').count(),8,'real-size previews on dark and light cards');
 assert.ok(await p.locator('#phdlg [data-lgc="alpha"]').isChecked(),'keep alpha on by default');
 assert.ok(await p.evaluate(()=>{ const b=PH.c.lg.bgc; return b&&b.a===255&&b.r>240; }),'corner background colour found');
 assert.equal(await p.evaluate(t=>G.teams[t].logo?.img??null,tid),null,'nothing saved before apply');
 const click=async sel=>{ const q=p.locator(sel); touch?await q.tap():await q.click(); };
 await click('#phdlg label:has([data-lgc="bg"])');await click('#phdlg label:has([data-lgc="fit"])');await p.waitForTimeout(150);
 const m=await p.evaluate(()=>{ const c=PH.c, b=logoBox(c.lg.px,c.w,c.h,c.lg.bgc,c.lg.tol), l=c.x+b.x*c.s, r=c.V-(c.x+(b.x+b.w)*c.s), t=c.y+b.y*c.s, bt=c.V-(c.y+(b.y+b.h)*c.s); return {l,r,t,bt,V:c.V,corner:c.lg.px[3]}; });
 assert.ok(Math.abs(m.l-m.r)<.5&&Math.abs(m.t-m.bt)<.5,'even margin after auto fit '+JSON.stringify(m));assert.equal(m.corner,0,'background removed to alpha');
 if(SHOTS)await p.screenshot({path:path.join(OUT,'crop-'+width+'.png')});
 if(SHOTS&&touch){ await p.evaluate(()=>{ const b=document.querySelector('#phdlg .ph-box'); b.scrollTop=b.scrollHeight; }); await p.waitForTimeout(100); await p.screenshot({path:path.join(OUT,'crop-'+width+'-preview.png')}); await p.evaluate(()=>{ document.querySelector('#phdlg .ph-box').scrollTop=0; }); }
 const ov=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,box:document.querySelector('#phdlg .ph-box').getBoundingClientRect().right,bw:document.querySelector('#phdlg .ph-box').scrollWidth-document.querySelector('#phdlg .ph-box').clientWidth}));
 assert.ok(ov.sw<=ov.iw+1&&ov.box<=ov.iw+1&&ov.bw<=1,'no horizontal overflow '+JSON.stringify(ov));
 if(!touch){ const fit=await p.evaluate(()=>{ const b=document.querySelector('#phdlg .ph-box'); return b.scrollHeight<=b.clientHeight+1; }); assert.ok(fit,'PC dialog fits 768px without inner scroll'); }
 /* manual move switches auto fit off (touch: one-finger drag, two-finger pinch) */
 await p.locator('#phdlg .phc-stage').scrollIntoViewIfNeeded();const box=await p.locator('#phdlg .phc-stage').boundingBox(),cx=box.x+box.width/2,cy=box.y+box.height/2,s0=await p.evaluate(()=>({x:PH.c.x,s:PH.c.s}));
 if(touch){ const ev=(type,id,x,y)=>p.locator('#phdlg .phc-stage').dispatchEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===1,clientX:x,clientY:y,bubbles:true,cancelable:true});
   await ev('pointerdown',1,cx,cy);for(let i=1;i<=4;i++)await ev('pointermove',1,cx+i*10,cy);await ev('pointerup',1,cx+40,cy);
   assert.ok(await p.evaluate(x=>PH.c.x>x+20,s0.x),'finger drag moves');
   await ev('pointerdown',1,cx-20,cy);await ev('pointerdown',2,cx+20,cy);for(let i=1;i<=4;i++){ await ev('pointermove',1,cx-20-i*10,cy);await ev('pointermove',2,cx+20+i*10,cy); }await ev('pointerup',1,cx-60,cy);await ev('pointerup',2,cx+60,cy);
   assert.ok(await p.evaluate(s=>PH.c.s>s*1.3,s0.s),'two-finger pinch zooms'); }
 else { await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+40,cy,{steps:4});await p.mouse.up();assert.ok(await p.evaluate(x=>PH.c.x>x+20,s0.x),'mouse drag moves'); }
 assert.equal(await p.locator('#phdlg [data-lgc="fit"]').isChecked(),false,'manual move turns auto fit off');
 await click('#phdlg label:has([data-lgc="fit"])');await p.waitForTimeout(100);
 await click('#phdlg [data-a="phCropOk"]');await p.waitForFunction(t=>!!G.teams[t].logo?.img,tid);assert.equal(await p.locator('#phdlg').count(),0,'dialog closes on apply');
 const out=await p.evaluate(async t=>{ const L=G.teams[t].logo, rd=async u=>{ const im=new Image(); im.src=u; await im.decode(); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0); const N=im.width, a=(x,y)=>g.getImageData(Math.round(x*(N-1)),Math.round(y*(N-1)),1,1).data[3]; return {n:N,type:u.slice(5,u.indexOf(';')),corner:Math.max(a(0,0),a(1,0),a(0,1),a(1,1)),mid:a(.5,.3)}; };
   return {big:await rd(L.img),small:await rd(L.imgSmall||L.img),len:L.img.length}; },tid);
 assert.equal(out.big.n,256);assert.equal(out.small.n,64);assert.ok(/image\/(webp|png)/.test(out.big.type)&&/image\/(webp|png)/.test(out.small.type),'webp/png only '+JSON.stringify(out));
 assert.equal(out.big.corner,0,'large keeps transparent corners');assert.equal(out.small.corner,0,'small keeps transparent corners');assert.equal(out.big.mid,255,'crest opaque');
 assert.ok(out.len<=64000,'within 64KB');
 assert.deepEqual(errors,[]);console.log(width+'x'+height+' logo crop ok '+JSON.stringify({len:out.len,type:out.big.type}));await ctx.close();
}
}finally{await browser?.close();await server.close();}console.log('logo crop check passed');})().catch(e=>{console.error(e.stack||e.message);process.exitCode=1;});
