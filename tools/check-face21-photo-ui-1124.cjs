/* Actual app: neutral photographic identity, current expansion kit and cache at PC/phone sizes.
   Uses an in-memory build and a bounded local asset server; no generated site copy. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=process.env.PHOTO21_UI_OUT||path.join(root,'artifacts/face21-photo-1124');
const {chromium}=require('playwright'),{build}=require('./build.cjs');
fs.mkdirSync(out,{recursive:true});const html=build({root,write:false,embedded3d:false}).html,served=new Set(),checks=[];
const sourceSHA=Object.fromEntries(['src/ui/assets/77_assets_ui.js','src/ui/assets/00m_faces_v21_data.js'].map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')]));
const server=http.createServer((q,r)=>{const u=new URL(q.url,'http://local');if(q.method!=='GET'){r.writeHead(405);return r.end();}if(u.pathname==='/'){r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return r.end(html);}
 if(!/^\/assets\/(?:v21\/amateur200\/sheets\/[AB]\/(?:128|256|384)\/[a-z_]+\.webp|v23b\/expansion_kits\/sheets\/[A-Za-z0-9]+\/(?:128|256|384)\/expansion_[ab]\.webp)$/.test(u.pathname)){r.writeHead(404);return r.end();}
 const f=path.join(root,u.pathname);served.add(u.pathname);fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'Content-Type':'image/webp','Cache-Control':'no-store'});r.end(e?'':d);});});
function setup(){
 withRng(1124416,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(0);hireMgr(G.mmarket[0].id,3);});
 G.gmP={name:'전임단장',age:61,face:'p8:0',bg:'corp',bgDone:true,y0:2026,d0:G.day};G.year=2051;G.cal=buildCalendar(G.year);G.day=dnum(2051,11,20);G.startY=2026;
 G.exp={stage:'approved',ay:2051,city:'청주',nick:'팰컨스',region:'충청',market:.88,parent:'청주그룹',userGm:true,hist:[]};withRng(1124417,()=>expDraft());
 G.teams[10].hue=Math.round(u01('expHue',10)*360);delete G.faceT[10];faceTeamOf(10);expKitMigrate();withRng(1124418,()=>makeDraftClass());
 const ids=G.draftClass.filter(id=>G.players[id].college&&!G.players[id].ovsRet).slice(0,2);ids.forEach(id=>amIdx(G.players[id]));
 G.draft={y:G.year,cur:0,done:false,cls:ids,picks:[{rd:1,no:1,tid:10,pid:null},{rd:1,no:2,tid:0,pid:null}]};doPick(ids[0]);doPick(ids[1]);
 G.year=2052;G.cal=buildCalendar(G.year);G.day=dnum(2052,2,1);worldReset();G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.ptab='abil';window.photo21Ids=ids;render();
 const e=withRng(1124419,()=>gmSucceed({name:'후임단장',age:40,face:'p8:1',bg:'corp'},'사용자'));return {e,teams:G.teams.length,user:G.user,line:G.gmLine.length,fam:G.fam[ids[0]]};
}
function showRoster(){closeSheets();const p=G.players[photo21Ids[0]];UI.rosterTeam=G.user;UI.trimHidden=true;UI.trimOn=false;UI.seg=p.isP?'pit':'bat';UI.rscope='all';UI.rlayout='table';UI.it={...(UI.it||{}),roster:'list'};A.tab('roster');render();return p.id;}
function snapshot(){const p=G.players[photo21Ids[0]],u=faceSVG(p),a=F6B.get(u),im=document.querySelector('#sheet .pf-fm-face>img.av');return {id:p.id,team:p.team,fam:G.fam[p.id],adr:a,smallReady:u!==F6WAIT&&u?.startsWith('data:image/'),bigReady:!!(u&&faceBust(u)!==F6WAIT&&faceBust(u)!==u),image:im&&{complete:im.complete,w:im.naturalWidth,h:im.naturalHeight},overflow:document.documentElement.scrollWidth-innerWidth};}
const check=(name,value)=>{assert.ok(value,name);checks.push(name);};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const report={sourceSHA,widths:{}};try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--disable-dev-shm-usage','--no-sandbox','--disable-gpu','--disk-cache-size=0','--media-cache-size=0']});
 for(const width of [1366,390,320]){
  const context=await browser.newContext({viewport:{width,height:width===1366?768:844}}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://**/*',r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&typeof buildWorld==='function');
  const init=await p.evaluate(setup);assert.deepEqual({e:init.e,teams:init.teams,user:init.user,line:init.line},{e:'',teams:11,user:10,line:1});check(width+' native takeover/draft/succession',init.fam.k==='21');
  const id=await p.evaluate(showRoster);await p.waitForFunction(id=>{const u=faceSVG(G.players[id]);return u!==F6WAIT&&F6B.get(u)?.t==='expansion_a'&&document.querySelector('#app .roster-list')?.innerHTML.includes(u);},id);
  const row=p.locator('#app .roster-list [data-a="player"][data-v="'+id+'"]').first();await row.scrollIntoViewIfNeeded();
  const roster=await p.evaluate(id=>{const u=faceSVG(G.players[id]),im=[...document.querySelectorAll('#app .roster-list img.av')].find(x=>x.getAttribute('src')===u);return {im:im&&{complete:im.complete,w:im.naturalWidth},overflow:document.documentElement.scrollWidth-innerWidth};},id);
  check(width+' actual roster photo',roster.im?.complete&&roster.im.w>=64);check(width+' roster no document overflow',roster.overflow<=2);await p.screenshot({path:path.join(out,'roster-'+width+'.png')});
  await row.click();await p.waitForFunction(()=>{const u=faceSVG(G.players[photo21Ids[0]]),im=document.querySelector('#sheet .pf-fm-face>img.av');return u!==F6WAIT&&F6B.get(u)?.t==='expansion_a'&&im&&im.complete&&im.naturalWidth>=232;});
  const profile=await p.evaluate(snapshot);check(width+' large same identity photo',profile.bigReady&&profile.adr.c===init.fam.c);check(width+' profile no document overflow',profile.overflow<=2);await p.screenshot({path:path.join(out,'profile-'+width+'.png')});
  const stable=await p.evaluate(()=>{const before=JSON.stringify(G),rng=FO_RNG;FO_RNG=()=>{throw Error('portrait read consumed engine RNG');};try{const q=G.players[photo21Ids[0]];for(let i=0;i<3;i++){face6Src(q);face6Idx(q);faceBust(faceSVG(q));}return before===JSON.stringify(G);}finally{FO_RNG=rng;}});check(width+' whole save and RNG pure reads',stable);
  const custom=await p.evaluate(()=>{const q=G.players[photo21Ids[0]],c=document.createElement('canvas');c.width=c.height=32;c.getContext('2d').fillRect(0,0,32,32);const u=c.toDataURL();G.cimg=G.cimg||{};G.cimg[cimgKey(q)]=u;A.player(q.id);return u;});
  await p.waitForFunction(u=>document.querySelector('#sheet .pf-fm-face>img.av')?.getAttribute('src')===u,custom);check(width+' actual uploaded photo first',true);
  const saved=await p.evaluate(()=>{const q=G.players[photo21Ids[0]];delete G.cimg[cimgKey(q)];closeSheets();return JSON.stringify(G);});
  await p.reload();await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&typeof buildWorld==='function');await p.evaluate(({saved,id})=>{G=JSON.parse(saved);worldReset();UI.title=false;UI.ptab='abil';window.photo21Ids=[id];render();A.player(id);},{saved,id});
  await p.waitForFunction(()=>{const u=faceSVG(G.players[photo21Ids[0]]);return u!==F6WAIT&&F6B.get(u)?.t==='expansion_a';});const reload=await p.evaluate(snapshot);check(width+' reload same face and kit',reload.adr.c===profile.adr.c&&reload.adr.t===profile.adr.t);
  // Same player, actual new club creation, then A→B→original→A. No cache clearing.
  await p.evaluate(()=>{G.exp={stage:'approved',ay:2052,city:'춘천',nick:'스피릿츠',region:'강원',market:.8,parent:'춘천그룹',userGm:false,hist:[]};withRng(1124420,()=>expDraft());const q=G.players[photo21Ids[0]];q.team=11;UI.ptab='abil';A.player(q.id);});
  await p.waitForFunction(()=>F6B.get(faceSVG(G.players[photo21Ids[0]]))?.t==='expansion_b');const transfer=await p.evaluate(snapshot);check(width+' twelfth club keeps face with second kit',transfer.adr.c===profile.adr.c&&transfer.team===11);await p.screenshot({path:path.join(out,'second-kit-'+width+'.png')});
  await p.evaluate(()=>{const q=G.players[photo21Ids[0]];q.team=0;A.player(q.id);});await p.waitForFunction(()=>F6B.get(faceSVG(G.players[photo21Ids[0]]))?.t===FACE21.teams['0']);const original=await p.evaluate(snapshot);check(width+' original club same identity uses existing photo',original.adr.c===profile.adr.c&&!original.adr.v);
  await p.evaluate(()=>{const q=G.players[photo21Ids[0]];q.team=10;G.user=0;A.player(q.id);});await p.waitForFunction(()=>F6B.get(faceSVG(G.players[photo21Ids[0]]))?.t==='expansion_a');const again=await p.evaluate(snapshot);check(width+' return kit cache independent of user club',again.adr.c===profile.adr.c&&again.adr.t===profile.adr.t);
  if(width===1366){
   // Visual review set: existing people/cell IDs, both expansion kits, original app image helpers.
   await p.evaluate(()=>{closeSheets();window.photo21Samples=[0,2,16,33,52,74,98,114,152,180,181,184,188,199];const base=G.players[photo21Ids[0]],box=document.createElement('div');box.id='photo21-review';box.style='position:fixed;inset:0;z-index:99999;background:#10171f;color:white;overflow:auto;display:grid;grid-template-columns:repeat(6,1fr);gap:8px;padding:8px';document.body.append(box);
    for(const tid of [10,11])for(const c of photo21Samples){const id=900000+tid*1000+c,q={...base,id,team:tid};G.players[id]=q;G.fam[id]={k:'21',c};const d=document.createElement('div');d.dataset.id=id;d.innerHTML='<b>c'+c+' · '+(tid+1)+'구단</b>'+avImg(q,true);box.append(d);}
   });
   await p.waitForFunction(()=>[...document.querySelectorAll('#photo21-review>div')].every(d=>{const q=G.players[+d.dataset.id],u=faceSVG(q);return u!==F6WAIT&&F6B.has(u);}));
   await p.evaluate(()=>{for(const d of document.querySelectorAll('#photo21-review>div')){const q=G.players[+d.dataset.id];d.innerHTML='<b>c'+G.fam[q.id].c+' · '+(q.team+1)+'구단</b>'+avImg(q,true);d.querySelector('img').style='display:block;width:200px;height:200px;object-fit:contain';}});
   await p.waitForFunction(()=>[...document.querySelectorAll('#photo21-review img')].every(i=>i.complete&&i.naturalWidth>0));await p.evaluate(()=>{const e=document.querySelector('#photo21-review');e.style.position='absolute';e.style.inset='0 auto auto 0';e.style.width='1366px';e.style.height='auto';e.style.overflow='visible';});await p.locator('#photo21-review').screenshot({path:path.join(out,'sample-14-both-kits.png')});check('14 real people × two kits browser decoded',true);
  }
  assert.deepEqual(errors,[]);report.widths[width]={init,roster,profile,reload,transfer,original,again,pageErrors:errors};await context.close();console.log('PASS actual FACE21 photo app '+width);
 }
 report.checks=checks;report.served=[...served];fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('FACE21 photo actual app PASS '+checks.length+' checks '+out);
}finally{await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
