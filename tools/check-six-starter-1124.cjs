/* Six-starter engine parity and actual browser controls; never writes deployment artifacts. */
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {build}=require('./build.cjs');
const root=path.resolve(__dirname,'..');
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

function checkEngine(engine){
  new Function('assert','digest',engine+String.raw`
DEMO.on=false;withRng(112406,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.day=G.cal.open+20;G.entryY=G.year;
const base=JSON.stringify(G),reset=()=>{G=JSON.parse(base);worldReset();};
const noRng=fn=>{const prior=FO_RNG;FO_RNG=()=>{throw Error('Rotation control consumed main RNG');};try{return fn();}finally{FO_RNG=prior;}};
const test=(name,fn)=>{reset();fn();console.log('PASS '+name);};
const legacySnapshot=()=>{for(const t of G.teams){setEntry(t.id);roleSync(t.id);}return G.teams.map(t=>{const d=depth(t.id),o={},s=pickStarter(t.id,d,G.day,false,o),e=cupEntryNow({tid:t.id,name:'기준 덱'});return {tid:t.id,ent:playersOf(t.id).filter(p=>p.e1).map(p=>p.id),roles:playersOf(t.id).filter(p=>p.isP).map(p=>[p.id,p.role]),sp:d.sp.map(p=>p.id),pen:d.pen.map(p=>p.id),start:d.start.map(p=>p.id),bench:d.bench.map(p=>p.id),next:s?.id,rot:o.rot??null,deck:e};});};

test('missing, invalid and explicit five preserve the actual pre-change entry/depth/starter/cup golden for every club',()=>{
  // Measured twice with the unmodified 76e8ad2c engine and this seeded fixture before implementation.
  // old→new: 4b58331b… → e04ac5f3… (cafe 11-24 pinch runners: entryVal adds a pinch-run role weight for young fast fielders, so 1군 bench picks changed; verified identical to the old value with prRoleV stubbed to 0)
  const expected='e04ac5f35bdd4dbd7932622eb6db30b4ea81310d092fa1cc5dc7812807bd4eab';
  for(const value of [undefined,null,4,7,'6',{},5]){reset();if(value!==undefined)for(const t of G.teams)t.spSize=value;noRng(()=>assert.equal(digest(legacySnapshot()),expected,'old-save value '+JSON.stringify(value)));}
});

test('six starters are registered/protected, actually start six consecutive games and retain the normal rest floor',()=>{
  const U=G.user,O=G.teams.find(t=>t.id!==U).id;noRng(()=>setSpRotationSize(6));for(const t of G.teams)setEntry(t.id);roleSync(U);
  const initial=depth(U).sp.map(p=>p.id);assert.equal(initial.length,6);assert.ok(initial.every(id=>G.players[id].e1));
  const starters=[];team(U).rot=0;
  const start=G.day;withRng(112407,()=>{for(let i=0;i<6;i++){G.day=start+i;const day=G.day,g=simGame(day,U,O,false),sp=g.S.h.sp;assert.ok(initial.includes(sp.id));assert.ok(sp.lastStart==null||day-sp.lastStart>=5,'rest floor');starters.push(sp.id);applyGame(day,U,O,g,false);}});
  assert.deepEqual(starters,initial,'actual games traverse all six instead of bypassing the sixth');
  noRng(()=>entryManage(U,true,true));assert.ok(initial.every(id=>G.players[id].e1),'weekly rotation protection');
  assert.ok(playersOf(U).filter(p=>p.e1).length<=entryLimit());
});

test('short staff does not bypass injury/hold/suspension/sp2/recall restrictions and backfills when recall becomes legal',()=>{
  const U=G.user;setEntry(U);const pits=playersOf(U).filter(p=>p.isP),keep=depth(U).sp.slice(0,5),candidate=pits.find(p=>!keep.includes(p));
  G.prole={};for(const p of pits){p.injOut=30;p.e1=false;delete p.downDay;}for(const p of keep){p.injOut=0;p.e1=true;}
  candidate.injOut=0;candidate.downDay=G.day-9;
  const blocked=pits.filter(p=>!keep.includes(p)&&p!==candidate).slice(0,4);assert.equal(blocked.length,4);
  for(const p of blocked)p.injOut=0;
  blocked[0].ys=true;blocked[1].hold=true;blocked[2].susp=G.day+3;G.prole[blocked[3].id]={k:'sp2',tid:U,d:G.day};
  const r=noRng(()=>setSpRotationSize(6));assert.match(r,/5명/);assert.equal(depth(U).sp.length,5);assert.ok(!candidate.e1);assert.ok(blocked.every(p=>!p.e1));
  candidate.downDay=G.day-10;noRng(()=>entryManage(U,false,true));assert.ok(candidate.e1);assert.equal(depth(U).sp.length,6);assert.ok(blocked.every(p=>!p.e1));
  assert.ok(playersOf(U).filter(p=>p.e1).length<=entryLimit());assert.ok(cN(playersOf(U).filter(p=>p.e1))>=2);
});

test('club choice round-trips through the actual save migration, survives GM movement, and rejects unauthorized/invalid setters',()=>{
  const U=G.user,O=G.teams.find(t=>t.id!==U).id;setSpRotationSize(6);const rot=team(U).rot,ids=depth(U).sp.map(p=>p.id);
  G=JSON.parse(JSON.stringify(G));noRng(()=>migrateDraft());assert.equal(spRotationSize(U),6);assert.equal(team(U).rot,rot);assert.deepEqual(depth(U).sp.map(p=>p.id),ids);
  const saved=JSON.stringify(G);noRng(()=>assert.match(setSpRotationSize(6,O),/지금 맡은/));assert.equal(JSON.stringify(G),saved);
  noRng(()=>assert.match(setSpRotationSize(7),/5명 또는 6명/));assert.equal(JSON.stringify(G),saved);
  G.unemp=true;const unemployed=JSON.stringify(G);noRng(()=>assert.match(setSpRotationSize(5),/지금 맡은/));assert.equal(JSON.stringify(G),unemployed);
  G.unemp=false;G.user=O;assert.equal(spRotationSize(U),6);assert.equal(spRotationSize(O),5);assert.equal(depth(U).sp.length,6);
  noRng(()=>setSpRotationSize(6));assert.equal(spRotationSize(O),6);assert.equal(spRotationSize(U),6);
  noRng(()=>setSpRotationSize(5));assert.equal(spRotationSize(O),5);assert.equal(spRotationSize(U),6);
});

test('cup export and farm planning stay identical; postseason uses the same top-three starter plan and spare starters relieve',()=>{
  const U=G.user;setEntry(U);const deck=cupEntryNow({name:'고정 덱'}),ctx=rpCtx(U),farm=playersOf(U).filter(p=>!p.e1).map(p=>[p.id,p.role,G.rplan?.[p.id]]);
  // Read-only policy change isolates the export/planning contract from an intentional live roster adjustment.
  team(U).spSize=6;assert.deepEqual(cupEntryNow({name:'고정 덱'}),deck);assert.deepEqual(rpCtx(U),ctx);assert.deepEqual(playersOf(U).filter(p=>!p.e1).map(p=>[p.id,p.role,G.rplan?.[p.id]]),farm);
  roleSync(U);const d=depth(U),top=[...d.sp].sort((a,b)=>spV(b)-spV(a)).slice(0,3),lower=d.sp.filter(p=>!top.includes(p));assert.equal(d.sp.length,6);
  for(const p of d.sp){p.lastStart=G.day-10;p.lastApp=G.day-10;}
  team(U).rot=5;assert.equal(pickStarter(U,d,G.day,{elim:false}),top[0]);
  const s=gameSide(U,G.day,{elim:false});assert.ok(top.includes(s.sp));assert.ok(lower.every(p=>s.pen.includes(p)),'extra regular-season starters move to postseason relief');
});
`)(assert,digest);
}

async function checkBrowser(html){
  const {chromium}=require('playwright');
  const server=http.createServer((req,res)=>{
    const rel=decodeURIComponent(req.url.split('?')[0]);
    if(rel==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;}
    if(rel.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'});res.end('{"ok":false,"error":"not_configured"}');return;}
    const file=path.join(root,rel);if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){res.writeHead(200);fs.createReadStream(file).pipe(res);return;}res.writeHead(404);res.end();
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1440,1000],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
      await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{DEMO.on=false;withRng(112406,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.day=G.cal.open+20;G.entryY=G.year;for(const t of G.teams)setEntry(t.id);G.tut={done:true,step:99};G.medSet=true;UI.title=false;closeSheets();A.go('staff:mgr');A.itab('mgrv:rel');});
      const select=page.locator('select[data-list-action="spRotationSize"]');await select.waitFor();assert.equal(await select.count(),1);assert.equal(await select.inputValue(),'5');assert.equal(await select.locator('option').count(),2);
      const blocked=await page.evaluate(()=>{UI.advRun=true;render();const el=document.querySelector('select[data-list-action="spRotationSize"]'),g=G,before=JSON.stringify(G),rng=FO_RNG,oldSave=save,oldToast=toast;let draws=0,saves=0,message='';FO_RNG=()=>{draws++;return .5;};save=()=>{saves++;};toast=msg=>{message=msg;};el.value='6';try{A.spRotationSize('6',el);return {disabled:el.disabled,value:el.value,same:G===g&&JSON.stringify(G)===before,draws,saves,message};}finally{FO_RNG=rng;save=oldSave;toast=oldToast;UI.advRun=false;render();}});
      assert.deepEqual(blocked,{disabled:true,value:'5',same:true,draws:0,saves:0,message:'진행을 먼저 멈춰 주세요.'});assert.equal(await select.isDisabled(),false);
      await select.selectOption('6');await page.waitForFunction(()=>team(G.user).spSize===6);assert.equal(await page.evaluate(()=>depth(G.user).sp.length),6);assert.match(await select.locator('..').innerText(),/6선발 요청 · 현재 6명/);
      await page.evaluate(async()=>{if(!saveNow())throw Error(SAVE_ERR||'Save failed');const n=curSlot();if(!await sbSettle(n))throw Error('Save did not settle');const g=G;if(!await A.slotLoad(n)||G===g)throw Error('Save reload did not replace the game');A.go('staff:mgr');A.itab('mgrv:rel');});
      assert.equal(await select.inputValue(),'6');assert.equal(await page.evaluate(()=>depth(G.user).sp.length),6);
      await page.evaluate(()=>{const keep=new Set(depth(G.user).sp.slice(0,4).map(p=>p.id));for(const p of playersOf(G.user))if(p.isP&&!keep.has(p.id))p.injOut=30;render();});
      assert.match(await select.locator('..').innerText(),/6선발 요청 · 현재 4명/);assert.match(await select.locator('..').innerText(),/부족/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'no horizontal overflow '+width);
      if(width===1440)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'no desktop page scroll');
      await select.selectOption('5');await page.waitForFunction(()=>spRotationSize(G.user)===5);assert.equal(await select.inputValue(),'5');assert.deepEqual(errors,[],'browser errors '+width);
      console.log('PASS six-starter advance guard/select/save/load/shortage UI '+width+'x'+height);await context.close();
    }
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}

(async()=>{const bundle=build({root,write:false});if(!process.argv.includes('--ui-only'))checkEngine(bundle.engine);if(!process.argv.includes('--engine-only'))await checkBrowser(bundle.html);})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
