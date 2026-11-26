/* Static photographs must preserve existing people, save state and game randomness. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{build}=require('./build.cjs'),{coach25PhotoFiles}=require('./build-site.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.COACH_PHOTO_OUT||path.join(root,'artifacts/coach-photo-pool-1126');fs.mkdirSync(out,{recursive:true});
const checks=[],check=(name,value)=>{assert.ok(value,name);checks.push(name);};
const legacy=fs.readFileSync(path.join(root,'src/ui/assets/00e_staff_faces_data.js'),'utf8'),extra=fs.readFileSync(path.join(root,'src/ui/assets/00p_coach25_data.js'),'utf8');
const before=vm.runInNewContext(legacy+';JSON.stringify(FACE7.coach.ids)'),after=JSON.parse(vm.runInNewContext(legacy+extra+';JSON.stringify(FACE7.coach.ids)'));
check('legacy sixty identities and metadata remain byte-equivalent',JSON.stringify(after.slice(0,60))===before);
check('twelve appended identities have distinct stable slots',after.length===72&&new Set(after.map(x=>x.c)).size===72&&after.every((x,i)=>x.c===i));
const files=coach25PhotoFiles(root),assets=new Map(files.map(f=>['/'+f.filename,f.data])),served=[],blocked=new Set();
const html=build({root,write:false,embedded3d:false}).html;
const server=http.createServer((q,r)=>{const u=new URL(q.url,'http://local');if(u.pathname==='/'){r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return r.end(html);}if(assets.has(u.pathname)){served.push(u.pathname);r.writeHead(blocked.has(u.pathname)?404:200,{'Content-Type':'image/webp','Cache-Control':'no-store'});return r.end(blocked.has(u.pathname)?'':assets.get(u.pathname));}r.writeHead(404);r.end();});
async function setup(page,saved){await page.route('https://**/*',r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&typeof buildWorld==='function');
 return page.evaluate(saved=>{DEMO.on=false;if(saved){G=JSON.parse(saved);worldReset();}else{withRng(112625,()=>{buildWorld({lite:true});claimTeam(0);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;}
  const role=Object.keys(coachesOf(G.user)).find(r=>coachesOf(G.user)[r]);const c=coachesOf(G.user)[role];if(!saved)c.age=34;UI.title=false;UI.sheet=null;UI.person=null;render();return {ref:'c:'+role,id:c.id};},saved);}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disk-cache-size=0','--media-cache-size=0']});
 for(const width of [1366,390]){const context=await browser.newContext({viewport:{width,height:844}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);const init=await setup(page);
  const identity=await page.evaluate(()=>{const rng=FO_RNG;FO_RNG=()=>{throw Error('photo consumed game RNG');};try{
   const o={persona:'coach',pid:'coach-static-old',team:0,age:34},key='coach:'+o.pid;G.f7=G.f7||{};G.f7r=G.f7r||{};G.f7[key]=17;G.f7r['c0:17']=key;const old=face7Idx(o).c;
   const address=Array.from({length:12},(_,team)=>face7Idx({...o,team}));const same=address.every(a=>a.c===old);G.f7r={};const repaired=face7Idx({...o,team:11}).c===old;
   const fresh={persona:'coach',pid:'coach-static-new',team:0,age:34};const a=face7Idx(fresh);const selected=a.c===60;const moved=face7Idx({...fresh,team:8}).c===a.c;
   const s=JSON.stringify(G);G=JSON.parse(s);worldReset();const reloaded=face7Idx({...fresh,team:8}).c===a.c;return {same,repaired,selected,moved,reloaded};
  }finally{FO_RNG=rng;}});for(const [name,value]of Object.entries(identity))check(width+' '+name+' coach identity',value);
  served.length=0;await page.evaluate(()=>{for(let c=60;c<72;c++)faceCut({s:'f7c',t:0,c});});await page.waitForFunction(()=>Array.from({length:12},(_,n)=>faceCut({s:'f7c',t:0,c:60+n})).every(u=>u&&u!==F6WAIT));
  check(width+' all new list portraits decode without detail downloads',served.length===0);
  const distinct=await page.evaluate(()=>new Set(Array.from({length:12},(_,n)=>faceCut({s:'f7c',t:0,c:60+n}))).size);check(width+' twelve different photographed people',distinct===12);
  served.length=0;await page.evaluate(()=>faceCut({s:'f7c',t:0,c:60},true));await page.waitForFunction(()=>{faceCut({s:'f7c',t:0,c:60},true);return F6C.get('B'+faceKeyOf({s:'f7c',t:0,c:60}))?.im.naturalWidth===384;});
  check(width+' one detail downloads one real 384px photograph',served.length===1&&served[0]==='/assets/v25/coach12/00.webp');
  const warm=await page.evaluate(()=>{const s=JSON.stringify(G),rng=FO_RNG;FO_RNG=()=>{throw Error('photo consumed RNG');};try{for(let i=0;i<10;i++)faceCut({s:'f7c',t:0,c:60},true);return s===JSON.stringify(G);}finally{FO_RNG=rng;}});check(width+' rendered photographs do not mutate save or RNG',warm);
  await page.evaluate(()=>{for(let t=0;t<12;t++)faceCut({s:'f7c',t,c:60},true);});await page.waitForFunction(()=>Array.from({length:12},(_,t)=>{const a={s:'f7c',t,c:60};faceCut(a,true);const v=F6C.get('B'+faceKeyOf(a));return v?.im.naturalWidth===384&&v.im.src.includes('/v25/coach12/00.webp');}).every(Boolean));check(width+' twelve clubs including both expansion clubs retain the same photographed person',true);
  await page.evaluate(ref=>A.person(ref),init.ref);await page.waitForFunction(()=>{const im=document.querySelector('#sheet .pc-hero img.av');if(!im?.complete)return false;return [...F6C].some(([k,v])=>k.startsWith('B')&&v.u===im.getAttribute('src')&&v.im.naturalWidth===384&&v.im.src.includes('/v25/coach12/'));});
  check(width+' actual coach profile uses new photograph without overflow',await page.evaluate(ref=>UI.person===ref&&document.documentElement.scrollWidth<=innerWidth+2,init.ref));
  await page.screenshot({path:path.join(out,'coach-'+width+'.png')});
  const snapshot=await page.evaluate(id=>({saved:JSON.stringify(G),slot:G.f7['coach:'+id]}),init.id);check(width+' actual profile has an appended portrait slot',snapshot.slot>=60&&snapshot.slot<72);await setup(page,snapshot.saved);await page.evaluate(ref=>A.person(ref),init.ref);await page.waitForFunction(()=>{const im=document.querySelector('#sheet .pc-hero img.av');return im?.complete&&[...F6C].some(([k,v])=>k.startsWith('B')&&v.u===im.getAttribute('src')&&v.im.naturalWidth===384);});
  check(width+' actual profile and selected identity survive save/reload',await page.evaluate(o=>G.f7['coach:'+o.id]===o.slot,{id:init.id,slot:snapshot.slot}));
  if(width===1366){const bad='/assets/v25/coach12/11.webp';blocked.add(bad);await page.evaluate(()=>{faceImg('coach25-large:11',COACH25.base+'11.webp?v='+COACH25.h[11],{big:1})._n=3;faceCut({s:'f7c',t:0,c:71},true);});await page.waitForFunction(()=>{const a={s:'f7c',t:0,c:71};faceCut(a,true);const v=F6C.get('B'+faceKeyOf(a));return v?.done&&v.im===F6IMG['coach25-small:11'];});check('offline detail fallback preserves the same new person',true);blocked.delete(bad);}
  const custom=await page.evaluate(()=>{const o={persona:'coach',pid:'coach-custom-test',team:0,age:34},c=document.createElement('canvas');c.width=c.height=16;const u=c.toDataURL();(G.cimg=G.cimg||{})[cimgKey(o)]=u;return faceSVG(o)===u&&faceBust(u)===u;});check(width+' existing user-uploaded photographs retain priority',custom);
  assert.deepEqual(errors,[]);await context.close();console.log('PASS static coach portraits actual app '+width);
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({base:'b0752dabcf2a',portraits:12,checks},null,2));console.log('Static coach photographs PASS '+checks.length+' checks');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
