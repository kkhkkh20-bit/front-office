const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const review=JSON.parse(read('docs/reviews/prospect-portrait-age-1203.json'));
function fixture(){
 const hash=(...parts)=>[...parts.join(':')].reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619),2166136261)>>>0;
 const c=vm.createContext({G:{year:2026,players:{},teams:[{}]},FACE21:{ids:Array.from({length:260},()=>({a:20}))},SCHOOL_ADULT_PHOTOS:Array(6),PORTRAITS27:{pro:{small:Array(60)}},AM_FACES:Array(300),AREA:[{hs:['덕수고']}],tpal:()=>['#111111','','','#ffffff'],rngHash:hash,hn:(k,id)=>hash(k,id)/4294967296,R:()=>{throw Error('Main RNG consumed');}});
 c.rosters={'덕수고':{lvl:'hs',B:Array.from({length:366},(_,id)=>({src:{id}})),P:[]}};c.amRosters=()=>c.rosters;
 const ui=read('src/ui/assets/77_assets_ui.js');vm.runInContext(ui.slice(ui.indexOf('const AM_PORTRAIT_AGE_EXCLUDED='),ui.indexOf('function amVar(')),c);
 // 6104832db: load the real club-logo key helper used when the player joins a club.
 vm.runInContext(ui.slice(ui.indexOf('function clubLogoSrc('),ui.indexOf('function clubLogoMark(')),c);
 vm.runInContext(read('src/ui/assets/78_portraits27.js'),c);
 return {c,run:s=>vm.runInContext(s,c)};
}
test('1203 reviewed exclusions match the complete visual audit, without moving source slots',()=>{
 const {run}=fixture();assert.deepEqual(Array.from(run('SCHOOL_PORTRAIT_AGE_EXCLUDED')),review.school.olderAppearance);
 assert.deepEqual(Array.from(run('AM_PORTRAIT_AGE_EXCLUDED')).sort((a,b)=>a-b),[...review.amateur.olderAppearance,...review.amateur.youngerAppearance].sort((a,b)=>a-b));
 assert.equal(run('schoolPortraitConfig().excluded.size'),59);assert.equal(run('AM_PORTRAIT_AGE_EXCLUDED.size'),86);
 assert.equal(run('schoolPortraitConfig().offset+AM_FACES.length'),366);
});
test('1203 school old-save repair changes only excluded slots and survives identical roster reuse',()=>{
 const {c,run}=fixture();c.G.schoolFaces=Object.fromEntries(Array.from({length:366},(_,i)=>[i,i]));const before={...c.G.schoolFaces};
 run('schoolPortraitAssignments(rosters,366)');const excluded=run('schoolPortraitConfig().excluded');
 for(let id=0;id<366;id++)assert(excluded.has(before[id])?!excluded.has(c.G.schoolFaces[id]):c.G.schoolFaces[id]===before[id],String(id));
 const first=JSON.stringify(c.G.schoolFaces);run('schoolPortraitAssignments(rosters,366)');assert.equal(JSON.stringify(c.G.schoolFaces),first);
 c.G=JSON.parse(JSON.stringify(c.G));c.G.schoolFaces[41]=41;run('schoolPortraitAssignments(rosters,366)');assert(!excluded.has(c.G.schoolFaces[41]));
});
test('1203 school identity follows amDep through draft and changes only the kit',()=>{
 const {c,run}=fixture();c.G.schoolFaces={original:41};
 // 7500288e7: fixed cap key → include expansion badge version. Team 0 uses the original kit.
 c.expPhotoVersion=tid=>{assert.equal(tid,0);return '';};
 const a=run("schoolPortraitAddress({id:'original',school:'덕수고',prospect:true})");
 c.G=JSON.parse(JSON.stringify(c.G));const b=run("schoolPortraitAddress({id:'drafted',amDep:'original',school:'덕수고',team:0,amSim:true})");
 assert.equal(a.c,b.c);assert.notEqual(a.v,b.v);assert.equal(b.t,0);assert(!run('schoolPortraitConfig().excluded').has(b.c));
});
test('1203 amateur repair preserves good slots and other stores, including drafted alumni',()=>{
 const {c,run}=fixture();const old=Array.from({length:260},(_,id)=>({id,team:0}));c.G.players=Object.fromEntries(old.map(p=>[p.id,p]));c.G.fam=Object.fromEntries(old.map(p=>[p.id,{k:'21',c:p.id}]));c.G.fam.unrelated={k:'other',c:18};c.G.f7={'coach:one':41};c.G.cimg={'p:1':'custom'};
 const result=run('Array.from({length:260},(_,id)=>amIdx(G.players[id]).c)'),excluded=run('AM_PORTRAIT_AGE_EXCLUDED');result.forEach((slot,id)=>assert(excluded.has(id)?!excluded.has(slot):slot===id));
 assert.deepEqual(c.G.fam.unrelated,{k:'other',c:18});assert.deepEqual(c.G.f7,{'coach:one':41});assert.deepEqual(c.G.cimg,{'p:1':'custom'});
 const once=JSON.stringify(c.G);run('Array.from({length:260},(_,id)=>amIdx(G.players[id]))');assert.equal(JSON.stringify(c.G),once);
});
test('1203 amateur repairs are deterministic across save reload and reversed browsing order',()=>{
 function repair(reverse){const {c,run}=fixture();c.G.fam=Object.fromEntries(review.amateur.olderAppearance.map(id=>[id,{k:'21',c:id}]));c.G=JSON.parse(JSON.stringify(c.G));c.order=review.amateur.olderAppearance.slice();if(reverse)c.order.reverse();run('order.forEach(id=>amIdx({id,team:0}))');return c.G.fam;}
 assert.deepEqual(JSON.parse(JSON.stringify(repair(false))),JSON.parse(JSON.stringify(repair(true))));
});
test('1203 newly generated amateur assignments never select age-excluded slots',()=>{
 const {c,run}=fixture();c.G.players=Object.fromEntries(Array.from({length:520},(_,id)=>[id,{id,prospect:true,age:19}]));const slots=run('Object.values(G.players).map(p=>amIdx(p).c)'),excluded=run('AM_PORTRAIT_AGE_EXCLUDED');assert(slots.every(n=>!excluded.has(n)));assert.equal(new Set(slots).size,174);
});
