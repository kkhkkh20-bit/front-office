/* 12-18 logo parts (cafe 김응삼): emblem + optional wordmark (uniform chest) and symbol (cap).
   Screenshots of the settings logo editor, the drawn kit (chest wordmark, cap symbol), a player portrait and the
   3D broadcast at 1366x768 and 390x844. Checks PC page scroll and 390px horizontal overflow, the trim of a padded
   wordmark, and that clubs without parts keep the old kit drawing.
   Use: CHROMIUM_EXECUTABLE_PATH=... OUT=dir node tools/shot-logo-parts-1218.cjs */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));let browser;const errors=[];const out=process.env.OUT||'.';try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:2});page.on('pageerror',e=>errors.push(String(e)));
 await page.route('https://**',r=>r.fulfill({body:'',contentType:'text/css'}));
 await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,{},{timeout:180000});
 const made=await page.evaluate(async()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;
   const other=G.teams.find(t=>t.id!==G.user).id;window.__other=other;A.lgCapMode('upload');
   const before=kitVersion(kitDomestic(other)),beforeArt=clubVectorArt(G.teams[other],other,'home');
   // a wordmark drawn in the middle of a padded 256 square (as the crop dialog saves it), trimmed like an upload
   const sq=document.createElement('canvas');sq.width=sq.height=256;const g=sq.getContext('2d');
   g.font='italic 900 64px Arial';g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='#0d2a4a';g.fillStyle='#ffd23f';g.strokeText('WAVES',128,128);g.fillText('WAVES',128,128);
   const word=await logoPartTrim(sq.toDataURL('image/png'));
   const im=new Image();im.src=word;await im.decode();
   const sc=document.createElement('canvas');sc.width=sc.height=128;const h=sc.getContext('2d');
   h.fillStyle='#ffd23f';h.beginPath();h.arc(64,64,58,0,Math.PI*2);h.fill();h.fillStyle='#0d2a4a';h.font='900 80px Georgia';h.textAlign='center';h.textBaseline='middle';h.fillText('W',64,70);
   const e1=setTeamLogoPart(G.user,'word',word),e2=setTeamLogoPart(G.user,'sym',sc.toDataURL('image/png'));
   UI.title=false;render();
   return {w:im.naturalWidth,h:im.naturalHeight,e1,e2,same:kitVersion(kitDomestic(other))===before&&clubVectorArt(G.teams[other],other,'home')===beforeArt};});
 console.log('made',JSON.stringify(made));
 assert.equal(made.e1,'');assert.equal(made.e2,'');assert.ok(made.w>made.h*2&&made.w<=256,'wordmark trimmed to a wide image');
 assert.ok(made.same,'a club without parts keeps its kit');
 const kit=await page.evaluate(()=>{const k=kitDomestic(G.user);return {sym:!!k.sym,custom:k.custom,word:!!clubWordSrc(G.user),art:clubVectorArt(G.teams[G.user],G.user,'home').includes(encodeURIComponent('width="44"'))};});
 console.log('kit',JSON.stringify(kit));assert.deepEqual(kit,{sym:true,custom:true,word:true,art:true});
 const fit=async(size,name)=>{const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
   console.log(name,size.width,JSON.stringify(m));assert.ok(m.sw<=m.cw+1,name+' 가로 넘침');if(size.width>1000)assert.ok(m.sh<=m.ch+1,name+' PC 페이지 스크롤');};
 for(const size of [{width:1366,height:768},{width:390,height:844}]){
  await page.setViewportSize(size);await page.waitForTimeout(400);
  // settings > 구단 이름·로고 > 로고 editor of our club
  await page.evaluate(()=>{closeSheets?.();UI.lgEdit=G.user;UI.lgMsg='';fmGoKey('cfg:set:team');});await page.waitForTimeout(800);
  await page.evaluate(()=>{document.querySelector('.lg-parts')?.scrollIntoView({block:'center'});});await page.waitForTimeout(300);
  const ed=await page.evaluate(()=>{const r=document.querySelector('.lg-parts');const box=r?.getBoundingClientRect();
    return {imgs:r?.querySelectorAll('img').length,del:r?.querySelectorAll('[data-a="lgPartDel"]').length,up:r?.querySelectorAll('[data-lgpart]').length,tip:!!r?.querySelector('.hi-i[data-tip]'),right:box&&Math.round(box.right),vw:innerWidth};});
  console.log('editor',JSON.stringify(ed));assert.equal(ed.imgs,2);assert.equal(ed.del,2);assert.equal(ed.up,2);assert.ok(ed.tip,'help (i)');assert.ok(ed.right<=ed.vw,'row fits');
  await fit(size,'settings');await page.screenshot({path:path.join(out,'logo-parts-settings-'+size.width+'.png')});
  // the drawn kit (home, away, cap) of our club and of a club without parts
  await page.evaluate(()=>{const d=document.createElement('div');d.id='kitdump';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#1c2330;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;overflow:hidden';
    d.innerHTML=kitRow(kitDomestic(G.user),Math.min(200,innerWidth/3.4|0))+kitRow(kitDomestic(window.__other),Math.min(120,innerWidth/3.4|0));document.body.appendChild(d);});
  await page.waitForTimeout(600);await fit(size,'kit');await page.screenshot({path:path.join(out,'logo-parts-kit-'+size.width+'.png')});
  await page.evaluate(()=>document.getElementById('kitdump')?.remove());
  // player portrait (our club: symbol on the cap)
  await page.evaluate(()=>{const p=Object.values(G.players).filter(p=>p.team===G.user&&!p.isP).sort((a,b)=>ovr(b)-ovr(a))[0];A.player(p.id);});await page.waitForTimeout(6000);
  await fit(size,'player');await page.screenshot({path:path.join(out,'logo-parts-portrait-'+size.width+'.png')});
  await page.evaluate(()=>closeSheets?.());await page.waitForTimeout(300);
 }
 // removing the parts restores the old drawing
 const back=await page.evaluate(()=>{const v=kitVersion(kitDomestic(G.user));setTeamLogoPart(G.user,'word',null);setTeamLogoPart(G.user,'sym',null);const k=kitDomestic(G.user);const out={sym:!!k.sym,changed:kitVersion(k)!==v};return out;});
 console.log('cleared',JSON.stringify(back));assert.deepEqual(back,{sym:false,changed:true});
 await page.evaluate(()=>{const W=document.createElement('canvas');W.width=200;W.height=50;const g=W.getContext('2d');g.font='italic 900 44px Arial';g.fillStyle='#ffd23f';g.fillText('WAVES',4,42);
   const S=document.createElement('canvas');S.width=S.height=96;const h=S.getContext('2d');h.fillStyle='#ffd23f';h.beginPath();h.arc(48,48,44,0,Math.PI*2);h.fill();h.fillStyle='#0d2a4a';h.font='900 60px Georgia';h.textAlign='center';h.fillText('W',48,70);
   setTeamLogoPart(G.user,'word',W.toDataURL('image/png'));setTeamLogoPart(G.user,'sym',S.toDataURL('image/png'));});
 // 3D jersey and cap sheets as the match scene paints them (club-art.mjs with three stubbed): chest wordmark, cap symbol
 await page.setViewportSize({width:1366,height:768});
 const mod=require('node:fs').readFileSync(path.resolve(__dirname,'../src/scene3d/club-art.mjs'),'utf8')
   .replace(/^import \{CanvasTexture,Color,SRGBColorSpace\} from 'three';/m,"const CanvasTexture=class{constructor(c){this.image=c;}};const SRGBColorSpace='';const Color=class{constructor(h){const n=parseInt(String(h).slice(1),16);this.r=(n>>16&255)/255;this.g=(n>>8&255)/255;this.b=(n&255)/255;}};")
   .replace(/export function /g,'function ').replace(/export const /g,'const ')+'\nwindow.__clubArt={syncClubArt,jerseySheet,mark};';
 await page.addScriptTag({content:mod});
 const sheets=await page.evaluate(async()=>{const C=window.__clubArt,mk=tid=>{const s={ownedTextures:[]};C.syncClubArt(s,{...castTeamArt(tid),visitor:null},{},null);return s;};
   const us=mk(G.user),them=mk(window.__other);await new Promise(r=>setTimeout(r,800));
   const d=document.createElement('div');d.id='sheetdump';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#444;display:grid;grid-template-columns:repeat(4,auto);gap:12px;align-content:center;justify-content:center';
   const add=(tex,w)=>{const c=tex.image;c.style.width=w+'px';c.style.background='#e8e8e8';d.appendChild(c);};
   const pl=tid=>({u:{tid},club:tnick(G.teams[tid]),no:12,back:'예시'});
   add(C.jerseySheet(us,pl(G.user),'#0d2a4a','#ffffff',true),300);add(C.mark(us,pl(G.user),'#c8102e'),160);
   add(C.jerseySheet(them,pl(window.__other),'#0d2a4a','#ffffff',true),300);add(C.mark(them,pl(window.__other),'#8a1538'),160);
   document.body.appendChild(d);await new Promise(r=>setTimeout(r,300));
   return {word:!!us.clubArt.get(G.user).wordmark?.image,cap:us.clubArt.get(G.user).cap?.image?.src===clubSymSrc(G.user),otherWord:!!them.clubArt.get(window.__other).wordmark};});
 console.log('3d sheets',JSON.stringify(sheets));assert.deepEqual(sheets,{word:true,cap:true,otherWord:false});
 await page.screenshot({path:path.join(out,'logo-parts-3d-sheets.png')});
 await page.evaluate(()=>document.getElementById('sheetdump')?.remove());
 // 3D broadcast, camera behind the plate: our pitcher faces it with the wordmark on the chest and the symbol on the cap
 await page.setViewportSize({width:1366,height:768});
 await page.evaluate(()=>{localStorage.setItem('fo_pitch_view','hitter');closeSheets?.();G.day=G.cal.open+2;for(const t of G.teams)setEntry(t.id);const other=window.__other,g=simGame(G.day,G.user,other,false);applyGame(G.day,G.user,other,g,false);G.games=[gameRecord(G.day,G.user,other,g,'')];UI.tab='home';render();A.cast(0);castJump(0,false);});
 await page.waitForFunction(()=>Match3D.ready(),{},{timeout:240000});
 const art=await page.evaluate(()=>{const a=castTeamArt(G.user),b=castTeamArt(window.__other);return [!!a.word,!!a.sym,!!b.word,!!b.sym,a.kit==null];});
 console.log('cast art',JSON.stringify(art));assert.deepEqual(art,[true,true,false,false,true]);
 await page.evaluate(()=>{UI.cast.mode='all';UI.cast.spd=1;A.castPlay();});
 await page.waitForFunction(()=>UI.cast?.pitch?.shown>0,{},{timeout:120000});
 await page.evaluate(()=>{if(UI.cast.play)A.castPlay();});await page.waitForTimeout(1500);
 await page.screenshot({path:path.join(out,'logo-parts-3d-1366.png')});
 await page.screenshot({path:path.join(out,'logo-parts-3d-zoom.png'),clip:{x:615,y:140,width:130,height:110}});
 assert.deepEqual(errors,[]);console.log('PASS logo parts 12-18');
}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e);process.exit(1);});
