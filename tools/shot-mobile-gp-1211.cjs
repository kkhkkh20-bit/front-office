/* Captures for owner phone feedback 12-11 (game plan board selects, 경기 운영 entry, board switch on top, live pitch box). OUT=dir TAG=before|after */
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OUT||'/tmp',TAG=process.env.TAG||'shot';
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});const out={};
try{const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('pageerror',e.message));
await p.route('https://**',r=>r.abort());
await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;G.day=G.cal.open+5;if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);G.entryY=G.year;for(const t of G.teams)setEntry(t.id);roleSync(G.user);A.go('roster:list');});
await p.waitForTimeout(400);await p.screenshot({path:path.join(OUT,`roster-${TAG}.png`)});
out.rosterTabs=await p.evaluate(()=>[...document.querySelectorAll('button,a')].filter(b=>/경기 운영/.test(b.textContent)).map(b=>{const r=b.getBoundingClientRect();return {t:b.textContent.trim().slice(0,20),x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),vis:r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight};}));
await p.evaluate(()=>A.go('roster:gplan'));await p.waitForTimeout(500);await p.screenshot({path:path.join(OUT,`gplan-${TAG}.png`)});
const sel=()=>p.evaluate(()=>({tabsTop:(()=>{const t=document.querySelector('.gp-tabs');return t?Math.round(t.getBoundingClientRect().top):null;})(),
 selects:[...document.querySelectorAll('.gp-board-controls select')].map(s=>{const r=s.getBoundingClientRect();const o=s.options[s.selectedIndex];return {w:Math.round(r.width),sw:s.scrollWidth,label:o&&o.textContent,x:Math.round(r.left),y:Math.round(r.top)};}),
 sw:document.documentElement.scrollWidth}));
out.gplanDef=await sel();
const bc=p.locator('.gp-board-controls');if(await bc.count()){await bc.first().scrollIntoViewIfNeeded();await p.waitForTimeout(200);await p.screenshot({path:path.join(OUT,`gplan-board-${TAG}.png`)});}
for(const t of ['off','pit']){await p.evaluate(t=>{A.gpTab(t);document.querySelector('.gp-wrap')&&(document.querySelector('.gp-wrap').scrollTop=0);},t);await p.waitForTimeout(300);out['gplan-'+t]=await sel();await p.screenshot({path:path.join(OUT,`gplan-${t}-${TAG}.png`)});}
/* live viewer */
await p.evaluate(()=>{localStorage.removeItem('fo_pitchbox');const h=G.user,a=G.teams.find(t=>t.id!==h).id;G.day=G.cal.open;const game=simGame(G.day,h,a,false);applyGame(G.day,h,a,game,false);const g=gameRecord(G.day,h,a,game,'');G.games=[g];localStorage.setItem('fo_snd','0');UI.tab='home';render();A.cast(0);castJump(5,false);});
await p.waitForTimeout(800);await p.screenshot({path:path.join(OUT,`cast-${TAG}.png`)});
out.cast=await p.evaluate(()=>{const d=document.querySelector('.md-pitch-detail'),z=document.querySelector('.md-zone-map'),f=document.querySelector('.md-field-body');const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];};return {open:!!d&&d.open,zone:R(z),field:R(f),sw:document.documentElement.scrollWidth};});
await p.close();}finally{await browser.close();server.close&&server.close();}
fs.writeFileSync(path.join(OUT,`metrics-${TAG}.json`),JSON.stringify(out,null,1));console.log(JSON.stringify(out));})();
