const {openSiteGame}=require('./lib/open-site-game.cjs');
/* Exercise actual split-site photos, old saves, overseas cards and signings. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{buildSite,foreign26PhotoFiles}=require('./build-site.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.FOREIGN26_OUT||path.join(root,'artifacts/foreign-photo-pool-1126');fs.mkdirSync(out,{recursive:true});
const site=fs.mkdtempSync(path.join(os.tmpdir(),'front-foreign26-site-')),checks=[],requests=[],blocked=new Set();
const check=(name,value)=>{assert.ok(value,name);checks.push(name);console.log('PASS '+name);};
const {release}=buildSite({root,out:site});
const server=http.createServer((q,r)=>{const p=new URL(q.url,'http://local').pathname,f=path.resolve(site,'.'+(p==='/'?'/index.html':p));
 if(!f.startsWith(site+path.sep)||!fs.existsSync(f)||blocked.has(p)){r.writeHead(404);r.end();return;}
 requests.push(p);r.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json','.glb':'model/gltf-binary'}[path.extname(p)]||'text/html'));r.end(fs.readFileSync(f));});
let browser;
(async()=>{try{
 check('site publishes only180 new detail photographs',foreign26PhotoFiles(root).length===180&&release.files.filter(f=>f.path.startsWith('assets/v26/')).length===180&&!release.files.some(f=>f.path.includes('foreign180/source/')));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disk-cache-size=0']});
 for(const width of (process.env.FOREIGN26_WIDTHS||'1366,390').split(',').map(Number)){
  const context=await browser.newContext({viewport:{width,height:844}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  await openSiteGame(page,'http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>{DEMO.on=false;withRng(112626,()=>{buildWorld({lite:true});UI.world=G;UI.worldJ=true;G=null;UI.smode='take';A.startGo('0');hireMgr(G.mmarket[0].id,3);ovsWorldStart();wpsMigrate();});if(!G.f26||UI.photo26Fresh)throw Error('New-game action did not initialize photo catalog');G.tut={done:true,step:99};G.medSet=true;UI.title=false;uiSaveSync();A.go('league:ovs');});
  // Old → new: v29 appends 540 players to 544; the v26 fixtures remain in 180..359.
  check(width+' actual website has 1084 people and split list photo files',await page.evaluate(()=>FACE17.ids.length===1084&&FOREIGN26.ids.length===180&&FOREIGN26.small.every(s=>s.startsWith('assets/images/')||s.startsWith('./assets/images/'))));
  requests.length=0;await page.evaluate(()=>{for(let c=180;c<360;c++)faceCut({s:'f17',c});});
  await page.waitForFunction(()=>Array.from({length:180},(_,n)=>faceCut({s:'f17',c:180+n})).every(u=>u&&u!==F6WAIT));
  check(width+' all180 new list photos decode without detail downloads',!requests.some(p=>p.startsWith('/assets/v26/')));
  const pixels=await page.evaluate(()=>{
   const before=JSON.stringify(G),rng=FO_RNG;FO_RNG=()=>{throw Error('Portrait read consumed gameplay RNG');};
   try{let minimum=Infinity,outside=0,skinChanged=0,skinSamples=[];const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const g=canvas.getContext('2d');
    for(let n=180;n<360;n++){g.drawImage(F6IMG['f24-small:'+n],0,0,128,128);const raw=g.getImageData(0,0,128,128).data,painted=new Uint8ClampedArray(raw),mask=foreignPhotoCapMask(raw,128,FOREIGN24.anchors[n],n);foreignPhotoPaint(painted,128,foreignPhotoKit('seoul_comets').rgb,FOREIGN24.anchors[n],null,0,0,n);let changed=0;
     for(let k=0;k<mask.length;k++){const i=k*4,d=raw[i]!==painted[i]||raw[i+1]!==painted[i+1]||raw[i+2]!==painted[i+2];if(d)changed++;if(mask[k]===0&&d)outside++;const x=k%128,y=Math.floor(k/128);if(d&&x>15&&x<113&&y>20&&y<105&&raw[i]>40&&raw[i]>raw[i+1]*1.05&&raw[i]>raw[i+2]*1.2){skinChanged++;if(skinSamples.length<16)skinSamples.push({n,x,y,raw:[raw[i],raw[i+1],raw[i+2]],mask:mask[k]});}}minimum=Math.min(minimum,changed);}
    return {minimum,outside,skinChanged,skinSamples,pure:before===JSON.stringify(G)};
   }finally{FO_RNG=rng;}
  });
  check(width+' every new cap recolors with source cloth texture',pixels.minimum>50);
  if(pixels.skinChanged)console.log('SKIN '+JSON.stringify(pixels));check(width+' face hair background and jersey pixels remain untouched',pixels.outside===0&&pixels.skinChanged===0&&pixels.pure);
  check(width+' known ear-edge regression probes keep exact source pixels',await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');return [[181,35,49],[192,92,43],[194,93,42],[220,94,45]].every(([n,x,y])=>{g.drawImage(F6IMG['f24-small:'+n],0,0);const raw=g.getImageData(0,0,128,128).data,painted=new Uint8ClampedArray(raw),m=foreignPhotoCapMask(raw,128,FOREIGN24.anchors[n],n),i=(y*128+x)*4;foreignPhotoPaint(painted,128,foreignPhotoKit('seoul_comets').rgb,FOREIGN24.anchors[n],null,0,0,n);return m[y*128+x]>0&&[0,1,2,3].every(k=>raw[i+k]===painted[i+k]);});}));
  const target=await page.evaluate(()=>{
   const e=ovrAll().find(e=>e.na==='미국'&&face17Choice({id:e.i,nat:e.na,orig:e.o,foreign:'용병'})>=180&&face17Choice({id:e.i,nat:e.na,orig:e.o,foreign:'용병'})<360);if(!e)throw Error('Actual new overseas portrait missing: '+JSON.stringify({rows:ovrAll().length,marker:G.f26,assigned:Object.keys(G.f17||{}).length,sample:ovrAll().slice(0,3).map(e=>[e.na,e.i,ovPortraitChoice(e)])}));
   window._photo26target=e.i;window._photo26slot=ovPortraitChoice(e);A.ovlPlayer(e.i);return {id:e.i,slot:_photo26slot,file:'/assets/v26/foreign180/'+String(FACE17.ids[_photo26slot].c-180).padStart(3,'0')+'.webp'};
  });
  await page.waitForFunction(()=>{const img=document.querySelector('.ov-player-hero img.ov-portrait-native'),n=FACE17.ids[_photo26slot].c;return img?.complete&&F6IMG['f24-large:'+n]?.ok;});
  const detailRequests=requests.filter(p=>p.startsWith('/assets/v26/'));check(width+' actual overseas player card lazily loads384px photo',detailRequests.length===1&&detailRequests[0]===target.file&&await page.evaluate(()=>{const n=FACE17.ids[_photo26slot].c;return F6IMG['f24-large:'+n].naturalWidth===384&&!!document.querySelector('.ov-player-hero');}));
  check(width+'384px detail preserves photographed skin and background pixels',await page.evaluate(()=>{const n=FACE17.ids[_photo26slot].c,c=document.createElement('canvas');c.width=c.height=384;const g=c.getContext('2d');g.drawImage(F6IMG['f24-large:'+n],0,0);const raw=g.getImageData(0,0,384,384).data,painted=new Uint8ClampedArray(raw),m=foreignPhotoCapMask(raw,384,FOREIGN24.anchors[n],n);foreignPhotoPaint(painted,384,foreignPhotoKit('seoul_comets').rgb,FOREIGN24.anchors[n],null,0,0,n);for(let k=0;k<m.length;k++){const i=k*4,d=raw[i]!==painted[i]||raw[i+1]!==painted[i+1]||raw[i+2]!==painted[i+2],x=k%384,y=Math.floor(k/384),skin=x>45&&x<339&&y>60&&y<315&&raw[i]>40&&raw[i]>raw[i+1]*1.05&&raw[i]>raw[i+2]*1.2;if(d&&(m[k]===0||skin))return false;}return true;}));
  await page.screenshot({path:path.join(out,'overflow-debug-'+width+'.png')});const overflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,elements:[...document.querySelectorAll('body *')].map(e=>({tag:e.tagName,cl:e.className,rect:e.getBoundingClientRect().toJSON()})).filter(e=>e.rect.width&&e.rect.right>innerWidth+2).slice(-20)}));if(overflow.scroll>overflow.width+2)console.log('OVERFLOW '+JSON.stringify(overflow));check(width+' website has no horizontal overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.screenshot({path:path.join(out,'overseas-'+width+'.png')});
  const rosters=await page.evaluate(()=>{
   const before=JSON.stringify({wps:G.wps,ovr:G.ovr,players:G.players,nextId:G.nextId}),rng=FO_RNG;FO_RNG=()=>{throw Error('Roster portrait consumed RNG');};let clubs=0,faces=0;
   try{for(const lg of WPS_LGS)for(let c=0;c<OVL_C[lg].length;c++){const rows=ovrRoster(lg,c);for(const e of rows){const slot=ovPortraitChoice(e);if(slot==null||!FACE17.ids[slot])throw Error('Missing roster face');ovPortrait(e,false);faces++;}clubs++;}
    return {clubs,faces,pure:before===JSON.stringify({wps:G.wps,ovr:G.ovr,players:G.players,nextId:G.nextId})};
   }finally{FO_RNG=rng;}
  });
  check(width+'98 overseas clubs render valid portraits without changing players',rosters.clubs===98&&rosters.faces>2000&&rosters.pure);
  const signing=await page.evaluate(()=>{
   let p=(G.fmarket||[]).map(id=>G.players[id]).find(p=>p?.nat==='미국'&&p.foreign!=='아시아'&&face17Choice(p)>=180&&face17Choice(p)<360);withRng(1126267,()=>{for(let k=0;k<120&&!p;k++){const q=newForeign('용병',{market:true,lvl:'트리플A'});(G.fmarket=G.fmarket||[]).push(q.id);if(q.nat==='미국'&&face17Choice(q)>=180&&face17Choice(q)<360)p=q;}for(const q of playersOf(G.user).filter(q=>q.foreign&&q.foreign!=='아시아'))releaseForeign(q.id);});if(!p)throw Error('Natural new foreign candidate missing');
   const c=face17Choice(p);withRng(1126268,()=>{const why=signForeign(G.user,p.id);if(why)throw Error(why);});
   if(face17Idx(p)!==c)throw Error('Signing changed face');window._photo26signed=p.id;window._photo26signedSlot=c;A.player(p.id);return {id:p.id,slot:c};
  });
  await page.waitForFunction(()=>{const img=document.querySelector('#sheet .pf-fm-face img.av'),n=FACE17.ids[_photo26signedSlot].c;return img?.complete&&F6IMG['f24-large:'+n]?.ok;});
  check(width+' actual signing opens normal ability page with same person',await page.evaluate(()=>UI.ptab==='abil'&&!!document.querySelector('#sheet .pf-overview')&&face17Idx(G.players[_photo26signed])===_photo26signedSlot));
  await page.screenshot({path:path.join(out,'signed-'+width+'.png')});
  const kits=await page.evaluate(()=>{const p=G.players[_photo26signed],c=face17Idx(p);for(let t=0;t<12;t++)faceCut(face17Address({...p,team:t},c));return true;});
  await page.waitForFunction(()=>{const p=G.players[_photo26signed],c=face17Idx(p);return Array.from({length:12},(_,t)=>faceCut(face17Address({...p,team:t},c))).every(u=>u&&u!==F6WAIT);});
  check(width+'12 current-club photographic cap variants preserve one face',kits&&await page.evaluate(()=>{const p=G.players[_photo26signed],c=face17Idx(p);return new Set(Array.from({length:12},(_,t)=>faceCut(face17Address({...p,team:t},c)))).size===12;}));
  check(width+' transfer and ageing preserve portrait identity',await page.evaluate(()=>{const p=G.players[_photo26signed],c=face17Idx(p),team=p.team;p.team=(team+1)%10;p.age+=5;const same=face17Idx(p)===c;p.team=team;return same;}));
  const saved=await page.evaluate(async()=>{closeSheets();return await saveCurrentConfirmed();});check(width+' real browser save commits portrait catalog',saved);
  await openSiteGame(page,page.url());await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  check(width+' save reload keeps signed and overseas portrait identity',await page.evaluate(({signing,target})=>G.f26?.v===1&&face17Idx(G.players[signing.id])===signing.slot&&ovPortraitChoice(wpsGet(target.id))===target.slot,{signing,target}));
  check(width+' uploaded photograph keeps priority',await page.evaluate(id=>{const p=G.players[id],c=document.createElement('canvas');c.width=c.height=16;const src=c.toDataURL();(G.cimg=G.cimg||{})[cimgKey(p)]=src;return faceSVG(p)===src;},signing.id));
  if(width===1366){const bad='/assets/v26/foreign180/179.webp';blocked.add(bad);await page.evaluate(()=>{const n=359,u=FOREIGN26.base+'179.webp?v='+FOREIGN24.h[n];faceImg('f24-large:'+n,u,{big:1})._n=3;faceCut({s:'f17',c:359},true);});
   await page.waitForFunction(()=>{faceCut({s:'f17',c:359},true);return F6C.get('B'+faceKeyOf({s:'f17',c:359}))?.im===F6IMG['f24-small:359'];});check('offline detail uses the same person small photo',true);blocked.delete(bad);}
  assert.deepEqual(errors,[]);await context.close();
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks},null,2));console.log('Foreign photo catalog PASS '+checks.length+' checks');
}finally{await browser?.close();await new Promise(r=>server.close(r));fs.rmSync(site,{recursive:true,force:true});}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
