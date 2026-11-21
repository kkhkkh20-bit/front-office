// Confirmed owner reports: drafts stay in their save, CSV face replacement, FA role filters.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
(async()=>{const server=await startSiteServer(path.resolve(__dirname,'..'));let browser;const fails=[];
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const width of [1366,390]){const context=await browser.newContext({viewport:{width,height:900}}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;CUR_SLOT=1;SLOT_NEW=true;saveNow();render();});
const test=async(name,fn)=>{try{await fn();console.log('PASS',width,name);}catch(e){fails.push(width+' '+name+': '+e.message);console.error('FAIL',width,name,e.message);await p.evaluate(()=>{UI.cosm=null;closeSheets();});}};
let pid,original;
await test('unsaved player name cannot cross actual copied slots',async()=>{
assert.equal(await p.evaluate(()=>A.slotCopy()),true);({pid,original}=await p.evaluate(()=>{const q=playersOf(G.user).find(x=>!x.foreign&&cosmFace(x));UI.sheet=q.id;UI.ptab='sum';renderSheet();A.pEditOpen(q.id);return {pid:q.id,original:q.name};}));
await p.fill('#pe-nm','다른슬롯초안');const face=p.locator('.pe-box .pe-face:not(.on)').first();await face.click();assert.equal(await p.inputValue('#pe-nm'),'다른슬롯초안','same-save rerender keeps the draft');assert.equal(await p.evaluate(id=>G.players[id].name,pid),original);
assert.equal(await p.evaluate(()=>A.slotLoad(2)),true);await p.evaluate(id=>{UI.sheet=id;UI.ptab='sum';renderSheet();A.pEditOpen(id);},pid);assert.equal(await p.inputValue('#pe-nm'),original,'slot 1 draft leaked into slot 2');await p.click('[data-a="pEditSave"]');assert.equal(await p.evaluate(id=>unpack(sbGet(2)).players[id].name,pid),original,'slot 2 persisted an old draft');assert.equal(await p.evaluate(id=>unpack(sbGet(1)).players[id].name,pid),original,'source slot name changed');
});
await test('CSV replacing a template also removes uploaded photo',async()=>{
const csv=await p.evaluate(id=>{closeSheets();const q=G.players[id];G.cimg=G.cimg||{};G.cimgO=G.cimgO||{};G.cimg['p:'+id]='data:image/png;base64,UPLOAD';G.cimgO['p:'+id]='uploaded';const f=cosmFace(q).L.find(n=>n!==cosmFaceCur(q)),L=cosmRowsCsv([q]).split('\n'),c=L[1].split(',');c[4]=String(f);L[1]=c.join(',');A.cosmOpen();return L.join('\n');},pid);
await p.click('[data-a="cosmIo"]');await p.fill('.cosm-txt',csv);await p.click('[data-a="cosmPv"]');await p.click('[data-a="cosmApply"]');assert.match(await p.locator('.cosm-sheet [role="status"]').innerText(),/얼굴 1명/);assert.deepEqual(await p.evaluate(id=>({photo:G.cimg?.['p:'+id]??null,origin:G.cimgO?.['p:'+id]??null}),pid),{photo:null,origin:null});
// Rejected template changes and a name-only CSV must preserve the photo.
await p.evaluate(id=>{const q=G.players[id];G.cimg['p:'+id]='keep';G.cimgO['p:'+id]='keep';},pid).catch(e=>{throw e;});
const safe=await p.evaluate(id=>{const q=G.players[id],bad=cosmSetFace(q,-1),pv=cosmPreview([{id,name:q.name+'가',face:'',line:2}],COSM_F),r=cosmApply(pv,COSM_F);return {bad,photo:G.cimg['p:'+id],origin:G.cimgO['p:'+id],names:r.names,faces:r.faces};},pid);assert.deepEqual(safe,{bad:false,photo:'keep',origin:'keep',names:1,faces:0});
});
await test('FA protection SP/RP tabs use current role and keep selected IDs',async()=>{
const ids=await p.evaluate(()=>{UI.cosm=null;closeSheets();const P=compPool(G.user).filter(q=>q.isP);if(P.length<2)throw Error('fixture needs two eligible pitchers');const [rp,sp]=P;rp.role='RP';rp.r.sta=70;sp.role='SP';sp.r.sta=35;G.comp=[{id:'review1121',pid:999999,name:'검증선수',from:G.teams.find(t=>t.id!==G.user).id,to:G.user,stage:'protect',grade:'B',prev:300,exp:G.day+7}];UI.prF='all';UI.prot={review1121:[rp.id,sp.id]};A.go('transfer:fa');return {rp:rp.id,sp:sp.id};});
const before=await p.evaluate(()=>JSON.stringify(UI.prot));await p.locator('[data-a="protOpt"][data-v="f:RP"]').click();assert.equal(await p.locator('[data-a="protTog"][data-v="review1121:'+ids.rp+'"]').count(),1);assert.equal(await p.locator('[data-a="protTog"][data-v="review1121:'+ids.sp+'"]').count(),0);await p.locator('[data-a="protOpt"][data-v="f:SP"]').click();assert.equal(await p.locator('[data-a="protTog"][data-v="review1121:'+ids.rp+'"]').count(),0);assert.equal(await p.locator('[data-a="protTog"][data-v="review1121:'+ids.sp+'"]').count(),1);assert.equal(await p.evaluate(()=>JSON.stringify(UI.prot)),before);
});
assert.deepEqual(errors,[],'Browser errors');await context.close();}
assert.deepEqual(fails,[]);console.log('PASS confirmed cosmetic/FA protection reports PC/mobile');
}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
