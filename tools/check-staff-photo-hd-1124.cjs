/* Real large staff portraits: same identity, per-person lazy loading, low-res fallback, save/RNG purity. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('playwright'),{build}=require('./build.cjs'),{staffPhotoFiles}=require('./build-site.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.STAFF_PHOTO_HD_OUT||path.join(root,'artifacts/staff-photo-hd-1124');fs.mkdirSync(out,{recursive:true});
const files=staffPhotoFiles(root),assetMap=new Map(files.map(f=>['/'+f.filename,f.data])),source=fs.readFileSync(path.join(root,'src/ui/assets/77_assets_ui.js'),'utf8');
const html=build({root,write:false,embedded3d:false}).html,checks=[],served=[],blocked=new Set();
assert.equal(files.length,920);assert.ok(Math.max(...files.map(f=>f.data.length))<16000);assert.ok(html.includes(source));
const check=(name,value)=>{assert.ok(value,name);checks.push(name);};
const server=http.createServer((q,r)=>{const u=new URL(q.url,'http://local');if(q.method!=='GET'){r.writeHead(405);return r.end();}
 if(u.pathname==='/'){r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return r.end(html);}
 if(assetMap.has(u.pathname)){served.push(u.pathname);r.writeHead(blocked.has(u.pathname)?404:200,{'Content-Type':'image/webp','Cache-Control':'no-store'});return r.end(blocked.has(u.pathname)?'':assetMap.get(u.pathname));}
 if(/^\/assets\/(?:v19\/secretary20\/sheets\/(?:128|256)\.webp|v23b\/expansion_kits\/sheets\/[A-Za-z0-9]+\/(?:128|256)\/expansion_[ab]\.webp)$/.test(u.pathname))return fs.readFile(path.join(root,u.pathname),(e,d)=>{r.writeHead(e?404:200,{'Content-Type':'image/webp'});r.end(e?'':d);});
 r.writeHead(404);r.end();});
async function setup(page,saved){await page.addInitScript(()=>{let s=1124417;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};});await page.route('https://**/*',r=>r.abort());await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&typeof buildWorld==='function');
 return page.evaluate(saved=>{if(saved){G=JSON.parse(saved);worldReset();}else{DEMO.on=false;withRng(1124417,()=>{buildWorld({lite:true});claimTeam(0);hireMgr(G.mmarket[0].id,3);});stInit();scoutMkt();anaMarket();G.tut={done:true,step:99};G.medSet=true;}
  UI.title=true;UI.sheet=null;UI.person=null;render();const s=G.scouts[0],a=G.analysts[0];
  // Old → new: the first coach may now come from a 6×6 sheet. Exercise
  // an actual staff member assigned to one of the original 256px cells.
  const role=Object.keys(coachesOf(G.user)).find(k=>{
    const c=coachesOf(G.user)[k];if(!c||c.ob||c.female||c.cp||c.hsCoach)return false;
    const x=face7Idx({persona:'coach',pid:c.id,age:c.age,team:G.user});
    return x?.k==='c'&&x.c<60;
  });
  if(!role)throw Error('Original HD coach missing from fixture');
  const refs={scout:'sc:'+s.id,analyst:'an:'+a.id,coach:'c:'+role};return {refs,user:G.user,saved:JSON.stringify(G)};},saved);}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const report={sourceSHA:crypto.createHash('sha256').update(source).digest('hex'),assetCount:files.length,totalBytes:files.reduce((n,f)=>n+f.data.length,0),maxPortraitBytes:Math.max(...files.map(f=>f.data.length)),widths:{}};try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disk-cache-size=0','--media-cache-size=0']});
 for(const width of [1366,390]){const context=await browser.newContext({viewport:{width,height:844}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);const init=await setup(page);
  const coverage=await page.evaluate(()=>{const list=[];for(let t=0;t<10;t++)for(let c=0;c<60;c++)list.push(staffPhotoHdPath({s:'f7c',t,c}));for(let c=0;c<FACE8.ids.length;c++){const p=staffPhotoHdPath({s:'f8',c});if(p)list.push(p);}return list;});
  check(width+' all assigned HD identities have unique files',coverage.length===920&&new Set(coverage).size===920&&coverage.every(p=>assetMap.has('/'+p)));
  served.length=0;await page.evaluate(()=>{for(let c=0;c<5;c++)faceCut({s:'f7c',t:0,c});for(const c of [0,48,100,120,180,220])if(FACE8.ids[c])faceCut({s:'f8',c});});await page.waitForTimeout(250);check(width+' lists request no HD photographs',served.length===0);
  const target='/assets/staff-photo-hd/v1/coach/0/0.webp';await page.waitForFunction(()=>faceCut({s:'f7c',t:0,c:0})!==F6WAIT);served.length=0;
  await page.evaluate(()=>faceCut({s:'f7c',t:0,c:0},true));await page.waitForFunction(()=>{faceCut({s:'f7c',t:0,c:0},true);return F6C.get('B'+faceKeyOf({s:'f7c',t:0,c:0}))?.im?.naturalWidth===256;});
  check(width+' one large photo loads only that person',served.length===1&&served[0]===target);
  const warm=await page.evaluate(()=>{const a={s:'f7c',t:0,c:0},s=JSON.stringify(G),rng=FO_RNG;FO_RNG=()=>{throw Error('photo consumed RNG');};try{const url=faceCut(a,true);const size=(()=>{const i=new Image();i.src=url;return url;})();for(let k=0;k<4;k++)faceCut(a,true);return {same:s===JSON.stringify(G),url:size};}finally{FO_RNG=rng;}});check(width+' portrait reads preserve save and engine RNG',warm.same);
  for(const [kind,ref] of Object.entries(init.refs)){
   await page.evaluate(()=>{UI.title=false;render();});await page.evaluate(ref=>A.person(ref),ref);
   await page.waitForFunction(()=>!!document.querySelector('#sheet .pc-hero img.av'));
   await page.waitForFunction(()=>{const im=document.querySelector('#sheet .pc-hero img.av');if(!im?.complete)return false;for(const [k,v] of F6C)if(k.startsWith('B')&&v.u===im.getAttribute('src'))return v.im.naturalWidth===256;return false;});
   const actual=await page.evaluate(()=>{const im=document.querySelector('#sheet .pc-hero img.av'),v=[...F6C].find(([k,v])=>k.startsWith('B')&&v.u===im.getAttribute('src'))?.[1];return {person:UI.person,source:v?.im.src,sourceWidth:v?.im.naturalWidth,width:im.naturalWidth,overflow:document.documentElement.scrollWidth-innerWidth};});
   check(width+' '+kind+' actual identity profile',actual.person===ref&&actual.width>=232&&actual.overflow<=2);check(width+' '+kind+' real 256px source',actual.sourceWidth===256&&actual.source.includes('/staff-photo-hd/'));
   await page.screenshot({path:path.join(out,kind+'-'+width+'.png')});
   if(width===1366){
    await page.locator('#sheet .pc-hero img.av').screenshot({path:path.join(out,kind+'-face.png')});
    const low=await page.evaluate(()=>{const im=document.querySelector('#sheet .pc-hero img.av'),entry=[...F6C].find(([k,v])=>k.startsWith('B')&&v.u===im.getAttribute('src'));const parts=entry[0].slice(1).split(/[@~]/)[0].split(':'),a={s:parts[0],t:parts[1]||undefined,c:+parts[2]},x=faceSheets(a,true).findLast(x=>x.cs===128&&x.im.ok);if(!x)throw Error('Requires real original 128px source');const u=face6Cut(x.im,x.cs,x.cell,...x.cr,true,x.fc,x.photo);im.src=u;return u;});
    await page.waitForFunction(u=>{const im=document.querySelector('#sheet .pc-hero img.av');return im?.complete&&im.getAttribute('src')===u;},low);
    await page.screenshot({path:path.join(out,kind+'-before-'+width+'.png')});await page.locator('#sheet .pc-hero img.av').screenshot({path:path.join(out,kind+'-before-face.png')});check(kind+' old/new keep exact same assigned cell',true);
   }
   await page.evaluate(()=>closeSheets());
  }
  if(width===1366){
   // Every source family is decoded through the real cropping path, including aged GMs and women staff.
   const families=await page.evaluate(async()=>{const seen=new Set(),result=[];for(let c=0;c<FACE8.ids.length;c++){const a={s:'f8',c},p=staffPhotoHdPath(a);if(!p)continue;const family=p.split('/').at(-2);if(seen.has(family))continue;seen.add(family);faceCut(a,true);result.push({a,p,family});}return result;});
   for(const f of families)await page.waitForFunction(a=>{faceCut(a,true);const v=F6C.get('B'+faceKeyOf(a));return v?.im.src.includes('staff-photo-hd')&&v.im.naturalWidth===256;},f.a);
   check('all seven civilian source families decode',families.length===7);
   const bad='/assets/staff-photo-hd/v1/coach/9/59.webp';blocked.add(bad);await page.evaluate(()=>faceCut({s:'f7c',t:9,c:59},true));await page.waitForFunction(()=>{const a={s:'f7c',t:9,c:59};faceCut(a,true);const v=F6C.get('B'+faceKeyOf(a));return v?.done&&v.im===F6IMG.c79&&v.im.naturalWidth===1280;});check('failed HD uses same existing 128px identity',true);blocked.delete(bad);
   const custom=await page.evaluate(ref=>{const o={persona:'staff',pid:'photo-test',role:'scout',age:50},c=document.createElement('canvas');c.width=c.height=32;const src=c.toDataURL();G.cimg=G.cimg||{};G.cimg[cimgKey(o)]=src;return faceSVG(o)===src&&faceBust(src)===src;},init.refs.scout);check('custom uploaded photos remain first',custom);
  }
  assert.deepEqual(errors,[]);report.widths[width]={refs:init.refs,pageErrors:errors};await context.close();console.log('PASS staff HD actual app '+width);
 }
 report.checks=checks;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('Staff photographic quality PASS '+checks.length+' checks '+out);
}finally{await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
