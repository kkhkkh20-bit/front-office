/* Full overseas rosters: compact-world invariants and real list -> card -> back flows.
   node tools/check-overseas-league-rosters-1123.cjs [--engine-only | --ui-only]
   OVERSEAS_ROSTER_SHOTS optionally saves desktop/mobile review captures.
   Builds in memory; never rewrites index.html or dist. */
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {build}=require('./build.cjs');
const root=path.resolve(__dirname,'..');
const checksum=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

function checkEngine(engine){
 // These UI modules only declare functions and register actions at top level.
 // Execute their real record/card selectors without constructing or mocking a DOM.
 const recordUI=['16b_ovs_league.js','16d_world_view.js','16e_overseas_cards.js'].map(f=>fs.readFileSync(path.join(root,'src/ui/league',f),'utf8')).join('\n');
 new Function('assert','checksum',engine+'\nconst UI={it:{}},A={};\n'+recordUI+String.raw`
const clone=x=>JSON.parse(JSON.stringify(x));
const small=()=>{worldReset();G={year:2026,day:dnum(2026,1,2),user:0,teams:[{id:0,name:'기준 서울'},{id:1,name:'기준 부산'}],players:{17:{id:17,name:'김기준',team:0}},nextId:18,ob:[],ovp:{L:[]},abroad:[],ovw:[]};_nmSet=new Set(['김기준','기준 보존']);_nmDay=G.day;};
const noMain=fn=>{const previous=FO_RNG;FO_RNG=()=>{throw Error('overseas operation consumed main RNG');};try{return fn();}finally{FO_RNG=previous;}};
const test=(name,fn)=>{try{fn();}catch(e){e.message=name+': '+e.message;throw e;}console.log('PASS '+name);};
const clubs=()=>WPS_LGS.flatMap(lg=>OVL_C[lg].map((_,c)=>[lg,c]));
const role=e=>e.P?(e.ro==='SP'?'SP':'RP'):e.ps;
const template={C:2,'1B':2,'2B':2,'3B':1,SS:2,LF:1,CF:2,RF:1,DH:1,SP:5,RP:9};
const assertRosters=()=>{assert.equal(clubs().length,98);for(const [lg,c] of clubs()){const L=[...G.wps.L.filter(e=>e.lg===lg&&e.c===c),...ovrRoster(lg,c)];assert.ok(L.length>=28&&L.length<=34,lg+':'+c+' roster '+L.length);for(const [k,n] of Object.entries(template))assert.ok(L.filter(e=>role(e)===k).length>=n,lg+':'+c+' '+k);}};

test('historical WORLD_BUILD WPS identities, contracts, records and yearly draws match the pre-appointment engine',()=>{
 /* Old→new d9ed32d9 → c6ae9899e, the independently built pre-appointment
    engine. The compact world grew from 420 to 426 spotlight players.
    Keep the calendar-free migration fixture and compare all seven full hashes. */
 small();const names=_nmSet,day=_nmDay,random=FrontOfficeCore.createSeededRandom(112323),previous=FO_RNG;let calls=0;FO_RNG=()=>{calls++;return random();};
 try{wpsMigrate();assert.equal(checksum(G.wps),'43178d82bf5e638468166aa61f82ef31d875af02877c5b807f8ec1fca8e5c519');assert.equal(G.wps.L.length,426);
  const expected=['98f23c9bd510533071bd85b4cdceabdfadecfd2ea4a5d2310a2beb1de5c70795','8ece4180282534868af547307fe196fff76473cd2410c761d6bd311f7a4fdaa0','d50829854f757553697dec559dacfe7980e2baa43bf07861c315b6c42f956aa6','b58e740321206d96cc229d77fca6a7629a0e2e78dccfee23b0d30f95ac02c1ff','f84eb13a350b29375c8565f55c419e919d9874b3844bfdfc284cab936389efa3','7345a58f2ef928aa7dfb9645e46c41d4c860443f576e83a1e54e0524158f5690'];
  /* Future guarantee preservation intentionally changes annual contracts; retain every original hash for historical world generation. Actual future contracts/stints are covered by the ecosystem lifecycle scenarios. */ WORLD_BUILD++;try{for(let k=0;k<3;k++){wpsSeasonEnd();assert.equal(checksum(G.wps),expected[k*2]);G.year++;G.day=dnum(G.year,1,2);wpsNewYear();assert.equal(checksum(G.wps),expected[k*2+1]);}}finally{WORLD_BUILD--;}
  assert.equal(calls,0);assert.equal(G.nextId,18);assert.equal(_nmSet,names);assert.deepEqual([..._nmSet].sort(),['기준 보존','김기준']);assert.equal(_nmDay,day);assert.equal(R(),0.8490432421676815);assert.equal(genName(),'이상욱');
 }finally{FO_RNG=previous;}
});
// Old→new lifecycle fixture. Active seasons now consult the domestic
// calendar for the current period. The minimal historical case above still
// has no calendar. Both future reference hashes are from c6ae9899e.
small();G.cal={open:dnum(2026,3,28),end:dnum(2026,9,28)};noMain(()=>wpsMigrate());const base=JSON.stringify(G);
const reset=()=>{G=JSON.parse(base);worldReset();};

test('all 98 clubs have complete positional rosters and independent compact identities',()=>{
 reset();assertRosters();const L=ovrAll();assert.ok(L.length>2200);const ids=L.map(e=>e.i);assert.equal(new Set(ids).size,L.length);
 const old=new Set([...Object.keys(G.players),...G.wps.L.map(e=>String(e.i))]);for(const e of L){assert.ok(Number.isInteger(e.i)&&e.i>=3000001);assert.ok(!old.has(String(e.i)));assert.equal(e.rr,1);assert.ok(e.n&&e.na);assert.ok(!G.players[e.i]);assert.ok(e.ct.y>0&&Number.isFinite(e.ct.amt)&&e.ct.amt>0);assert.ok(e.bd!=null);const keys=e.P?['stf','ctl','sta']:['con','pow','eye','spd','def'];for(const k of keys)assert.ok(Number.isFinite(e.r[k])&&e.r[k]>=20&&e.r[k]<=80,e.i+'.'+k);assert.ok(e.L.length&&e.L.every(l=>l.y<G.year));assert.equal(e.cu.y,G.year);assert.equal(e.cu.c,e.c);}
 assert.equal(G.nextId,18);assert.equal(Object.keys(G.players).length,1);assert.ok(JSON.stringify(G.ovr).length<1500000,'initial compact roster budget');
});

test('legacy migration is deterministic, idempotent, collision safe and preserves name caches',()=>{
 reset();delete G.ovr;G.players[3000001]={id:3000001,name:'충돌 국내'};G.ovp.L.push({i:3000002,n:'충돌 후보'});G.abroad.push({id:3000003,name:'충돌 해외'});
 const before={wps:JSON.stringify(G.wps),players:JSON.stringify(G.players),next:G.nextId};const saved=JSON.stringify(G);_nmSet=new Set(['보존 이름']);_nmDay=123;const names=_nmSet;
 noMain(()=>ovrMigrate());const first=JSON.stringify(G.ovr);assert.ok(!ovrAll().some(e=>[3000001,3000002,3000003].includes(e.i)));assert.equal(_nmSet,names);assert.deepEqual([...names],['보존 이름']);assert.equal(_nmDay,123);assert.equal(JSON.stringify(G.wps),before.wps);assert.equal(JSON.stringify(G.players),before.players);assert.equal(G.nextId,before.next);
 const state=G.ovr;noMain(()=>{ovrMigrate();wpsMigrate();});assert.equal(G.ovr,state);assert.equal(JSON.stringify(G.ovr),first);
 G=JSON.parse(saved);worldReset();const emptyNames=_nmSet,emptyDay=_nmDay;noMain(()=>ovrMigrate());assert.equal(_nmSet,emptyNames,'empty name cache is not populated');assert.equal(_nmDay,emptyDay);assert.equal(JSON.stringify(G.ovr),first,'same minimal save gets the same identities/data');
 G=JSON.parse(JSON.stringify(G));worldReset();noMain(()=>wpsMigrate());assert.equal(JSON.stringify(G.ovr),first,'serialized migration reload is idempotent');
});

test('roster lookup distinguishes actual club seasons, current membership and archive identities',()=>{
 reset();const e=ovrAll().find(e=>e.lg==='AAA'&&e.c===0),id=e.i;assert.equal(wpsGet(String(id)),e);assert.equal(ovrGet(id),e);const original=JSON.stringify(G.ovr);
 noMain(()=>{for(let k=0;k<3;k++){ovrGet(id);wpsGet(id);ovrAll();ovrRoster('AAA',0);}});assert.equal(JSON.stringify(G.ovr),original,'lookup cache is not serialized');
 e.L=[{...e.L[0],y:G.year-1,c:0,l:'트리플A'}];e.c=1;assert.ok(ovrRoster('AAA',0,G.year-1).some(p=>p.i===id));assert.ok(!ovrRoster('AAA',1,G.year-1).some(p=>p.i===id));assert.ok(!ovrRoster('AAA',0).some(p=>p.i===id));assert.ok(ovrRoster('AAA',1).some(p=>p.i===id));assert.ok(!ovrRoster('AAA',1,G.year+1).some(p=>p.i===id));
 G.ovr.L=G.ovr.L.filter(p=>p.i!==id);e.ret=G.year;e.L.push({...e.L[0],y:G.year,c:1});delete e.cu;G.ovr.A.push(e);
 assert.equal(ovrGet(id),e);assert.equal(wpsGet(id),e);assert.ok(!ovrRoster('AAA',1).some(p=>p.i===id),'archive is not an active current roster');assert.ok(ovrRoster('AAA',0,G.year-1).some(p=>p.i===id));
 G=JSON.parse(JSON.stringify(G));worldReset();assert.equal(wpsGet(id).n,e.n,'archive card identity survives serialization');
});

test('real WPS lifecycle hooks grow once, commit records, retire and refill without main RNG',()=>{
 reset();const e=ovrAll().find(e=>e.lg==='MLB'&&e.c===0),id=e.i;const rating=clone(e.r),future=clone(e.cu),contract=e.ct.y;e.a=40;G.ovw.push({id,since:G.day,y0:G.year,h:[]});
 noMain(()=>wpsSeasonEnd());const retired=ovrGet(id);assert.equal(retired.ret,G.year);assert.ok(!ovrAll().some(p=>p.i===id));assert.equal(retired.cu,undefined);assert.deepEqual(retired.r,rating);assert.deepEqual(retired.L.at(-1),future);assert.equal(retired.ct.y,contract-1);assert.ok(G.ovw[0].h.some(l=>l.y===G.year));assertRosters();
 const once=JSON.stringify(G.ovr);noMain(()=>wpsSeasonEnd());assert.equal(JSON.stringify(G.ovr),once,'end twice does not duplicate records/renew contracts');
 G.year++;G.day=dnum(G.year,1,2);const p=ovrAll()[0],age=p.a;noMain(()=>wpsNewYear());assert.equal(p.a,age+1);assert.equal(p.cu.y,G.year);for(const e of ovrAll())for(const n of Object.values(e.r))assert.ok(Number.isFinite(n)&&n>=20&&n<=80);const year=JSON.stringify(G.ovr);noMain(()=>wpsNewYear());assert.equal(JSON.stringify(G.ovr),year,'new year twice does not age twice');
});

test('completed-season minimal saves fill only played history and retain existing spotlight data',()=>{
 reset();delete G.ovr;G.ovl={MLB:{h:[{y:G.year}]}};G.wps.y=G.year;for(const e of G.wps.L)delete e.cu;const before=JSON.stringify(G.wps);noMain(()=>wpsMigrate());assert.equal(JSON.stringify(G.wps),before);assert.equal(G.ovr.y,G.year);assert.ok(ovrAll().every(e=>!e.cu&&e.L.length===1&&e.L[0].y===G.year));const ids=ovrAll().map(e=>e.i);G.year++;G.day=dnum(G.year,1,2);noMain(()=>wpsNewYear());assert.deepEqual(ovrAll().map(e=>e.i),ids);assert.ok(ovrAll().every(e=>e.cu.y===G.year));
});

test('supplemental stages catch up when the legacy stage already completed in a minimal save',()=>{
 reset();delete G.ovr;delete G.ovl;G.wps.y=G.year;for(const e of G.wps.L)delete e.cu;const legacy=JSON.stringify(G.wps);noMain(()=>wpsMigrate());assert.equal(G.ovr.y,G.year,'legacy completed marker is authoritative without league history');assert.equal(JSON.stringify(G.wps),legacy);assert.ok(ovrAll().every(e=>!e.cu&&e.L.at(-1).y===G.year));
 // Old→new first depth player → a young regular in a league without
 // winter depth trimming. Only a retained player has a next-season line.
 reset();G.wps.y=G.year;const wps=JSON.stringify(G.wps),e=ovrAll().find(p=>p.lg==='CPBL'&&p.a<=25),year=G.year;assert.ok(e);assert.equal(e.cu.y,year);assert.equal(noMain(()=>wpsSeasonEnd()),0,'legacy return count preserved');assert.equal(G.ovr.y,year);assert.equal(e.cu,undefined);assert.equal(e.L.at(-1).y,year);assert.equal(JSON.stringify(G.wps),wps,'legacy records are not rerun');
 G.year++;G.day=dnum(G.year,1,2);G.wps.ny=G.year;const wpsYear=JSON.stringify(G.wps),age=e.a;assert.equal(noMain(()=>wpsNewYear()),0);assert.equal(G.ovr.ny,G.year);assert.equal(e.a,age+1);assert.equal(e.cu.y,G.year);assert.equal(JSON.stringify(G.wps),wpsYear,'legacy yearly growth is not rerun');
});

test('a real supplemental league leader keeps its exact recorded season after retirement and January rollover',()=>{
 reset();G.day=KD(9,28);let fixture;
 for(const lg of WPS_LGS){const ranked=ovlLgPool(lg).R.filter(r=>!r.isP&&r.h.pa>=200).sort((a,b)=>bRate(b.h).ops-bRate(a.h).ops),index=ranked.findIndex((r,i)=>i<5&&ovrGet(r.id));if(index>=0){fixture={lg,rank:index+1,row:ranked[index]};break;}}
 assert.ok(fixture,'actual generated supplemental top5 OPS player with at least200PA');const e=ovrGet(fixture.row.id),id=e.i,year=G.year,c=e.c,line=clone(e.cu),name=e.n;assert.ok(id>=3000001);assert.ok(ovlLgPool(fixture.lg).R.some(r=>r.id===id));
 e.a=40;noMain(()=>wpsSeasonEnd());assert.equal(ovrGet(id).ret,year);assert.deepEqual(ovrGet(id).L.find(l=>l.y===year),line);const atEnd=ovlLgPool(fixture.lg);assert.equal(atEnd.y,year);assert.deepEqual(atEnd.R.find(r=>r.id===id)?.h,wpsH(line,false),'completed season record survives immediate retirement');
 G.year++;G.day=KD(1,2);noMain(()=>wpsNewYear());const pool=noMain(()=>ovlLgPool(fixture.lg));assert.equal(pool.y,year);assert.equal(pool.last,true);assert.equal(pool.R.filter(r=>r.id===id).length,1,'retired leader appears exactly once');assert.deepEqual(pool.R.find(r=>r.id===id).h,wpsH(line,false),'ranking retains every actual season stat');
 assert.ok(ovClubPlayers(fixture.lg,c,year).some(p=>p.id===id));assert.ok(!ovClubPlayers(fixture.lg,c,G.year).some(p=>p.id===id));const card=noMain(()=>ovPlayerData(id));assert.equal(card.e.n,name);assert.deepEqual(card.lines.find(l=>l.y===year),wpsH(line,false));
 G=clone(G);worldReset();assert.deepEqual(ovlLgPool(fixture.lg).R.find(r=>r.id===id)?.h,wpsH(line,false),'saved archive rankings reload with the same actual line');assert.equal(ovPlayerData(id).e.n,name);
});

test('actual legacy retirement and spotlight demotion preserve identities, seasons and one contract settlement',()=>{
 reset();G.day=KD(9,28);const originals=new Map(G.wps.L.map(e=>[e.i,clone(e)])),retired=[],demoted=[],retire=ovrRetireSpotlight,demote=ovrDemoteSpotlight,contractFn=wpsCt,renewals=new Map(),names=_nmSet,day=_nmDay,next=G.nextId;
 // Observe the actual old lifecycle branches; neither their random decisions nor stats are replaced.
 try{wpsCt=e=>{const result=contractFn(e);if(e.fromWps){const prior=renewals.get(e.i)||[];prior.push(clone(result));renewals.set(e.i,prior);}return result;};ovrRetireSpotlight=e=>{retired.push({id:e.i,entry:clone(e)});return retire(e);};ovrDemoteSpotlight=e=>{demoted.push({id:e.i,entry:clone(e)});return demote(e);};noMain(()=>wpsSeasonEnd());}finally{ovrRetireSpotlight=retire;ovrDemoteSpotlight=demote;wpsCt=contractFn;}
 assert.ok(retired.length>0&&demoted.length>0,'fixed real world exercises both legacy removal branches');/* 11-24 actual future guarantee retention changes only22 contract/provenance fields in6 demoted players; paired old/new engines have identical other fields. Historical WORLD_BUILD hashes above remain exact. *//* 11-25 old->new: a willing 31+ MLB/NPB veteran whose deal ends stays an unsigned FA through the winter (wpsKboFaHold; the same contract draw is kept in ctN for opening week). With KW.faHold disabled this fingerprint is still 930456347804a667221e074744f105c6336a32eaa1808f597e87fdb3ef48aa71. *//* 11-27 old->new: d2e075d8de399ac20206df5857ef94b28add354a0559efacffce38d6d1d78b39 -> f7dbc71c... after the foreign/Asian-quota rebalance (79ad150d2, cafe 11-27) raised the winter FA-hold bar KW.faHold 50->58 (fewer MLB veterans wait for Korea); with faHold:50 the old value still matches. *//* 12-15 old→new f7dbc71c → 7c957fe4 with the current calendar and player pool. */assert.equal(checksum(G.wps),'7c957fe4a09e207f519a2fa5528f58bca9a514d38ed38669b00af2c080ee1529','protected-contract future WPS fingerprint');assert.equal(_nmSet,names);assert.equal(_nmDay,day);assert.equal(G.nextId,next);
 const r=retired.find(x=>!originals.get(x.id).P&&G.wps.ev.some(ev=>ev.id===x.id&&/은퇴/.test(ev.t))),d=demoted.find(x=>x.entry.a<=30&&ovrAll().some(e=>e.i===x.id)),continuing=demoted.find(x=>x.entry.ct?.y>0&&ovrAll().some(e=>e.i===x.id));assert.ok(r&&d&&continuing,'actual retired batter, young expired-contract demotion and continuing-contract demotion');
 for(const x of [r,d,continuing]){const before=originals.get(x.id),e=ovrGet(x.id);assert.ok(x.id>=2000001&&x.id<3000001,'transfer retains legacy spotlight ID');assert.ok(!G.wps.L.some(p=>p.i===x.id));assert.equal(wpsGet(x.id),e);assert.equal(e.n,before.n);assert.deepEqual(e.r,before.r);assert.equal(e.L.filter(l=>l.y===G.year).length,1);assert.deepEqual(e.L.find(l=>l.y===G.year),before.cu,'actual legacy season retained exactly');if(x===r||x.entry.ct?.y>0){assert.deepEqual(e.ct,x.entry.ct,'supplemental loop does not charge the legacy contract a second time');assert.equal((renewals.get(x.id)||[]).length,0);}else{assert.equal((renewals.get(x.id)||[]).length,1,'expired legacy contract renews exactly once');assert.ok(e.ct.y>0);assert.deepEqual(e.ct,renewals.get(x.id)[0]);}assert.equal(e.cu,undefined);}
 const re=ovrGet(r.id),de=ovrGet(d.id);assert.equal(re.ret,G.year);assert.ok(G.ovr.A.some(e=>e.i===r.id));assert.ok(G.wps.ev.some(ev=>ev.id===r.id&&/은퇴/.test(ev.t)),'real legacy retirement event');assert.equal(de.rr,1);assert.equal(de.fromWps,1);assert.equal(ovrGet(continuing.id).fromWps,1);assert.ok(ovrAll().some(e=>e.i===d.id));assert.equal(de.ret,undefined);assert.equal(de.a,originals.get(d.id).a);
 const once=JSON.stringify(G.ovr);noMain(()=>wpsSeasonEnd());assert.equal(JSON.stringify(G.ovr),once);const year=G.year,age=de.a;G.year++;G.day=KD(1,2);noMain(()=>wpsNewYear());/* 11-24 actual future guarantee retention changes only22 contract/provenance fields in6 demoted players; paired old/new engines have identical other fields. Historical WORLD_BUILD hashes above remain exact. *//* 11-25 old->new: same winter FA hold as above (KW.faHold disabled keeps 6df932eae5d78e46de6cfc2179a788afc60620902f0790d0465d615836b5ab9f). *//* 11-27 old->new: 206c4286cede2a884a73d34d7708a94e883f87e5a60c87ae6c1c39a51b96866e -> 165ea14b... same cause (KW.faHold 50->58, 79ad150d2). *//* 12-15 old→new 165ea14b → 0d3749d5 with the current calendar and player pool. */assert.equal(checksum(G.wps),'0d3749d588ec1da7a6f8707e08b3bb8457a8812d3a4e524627c769a0f80c0a1d','protected-contract future WPS fingerprint');assert.equal(de.a,age+1,'demoted player ages once in the normal supplemental year hook');assert.equal(de.cu.y,G.year);
 for(const x of [r,d,continuing]){const old=originals.get(x.id),pool=noMain(()=>ovlLgPool(old.lg));assert.equal(pool.y,year);assert.deepEqual(pool.R.find(p=>p.id===x.id)?.h,wpsH(old.cu,!!old.P));assert.ok(ovClubPlayers(old.lg,old.c,year).some(p=>p.id===x.id));assert.equal(ovPlayerData(x.id).e.n,old.n);}
 assert.ok(!ovClubPlayers(originals.get(r.id).lg,originals.get(r.id).c,G.year).some(p=>p.id===r.id));assert.ok(ovClubPlayers(de.lg,de.c,G.year).some(p=>p.id===d.id));
});

test('archived records remain viewable without accepting new live-player actions',()=>{
 reset();G.day=KD(9,28);const e=ovrAll()[0],id=e.i,name=e.n;assert.equal(ovqTarget(id)?.k,'wps');assert.match(noMain(()=>ovwToggle(id)),/올렸/);assert.ok(ovwOn(id));e.a=40;noMain(()=>wpsSeasonEnd());const w=G.ovw.find(w=>w.id===id),history=clone(w.h);assert.ok(history.length>0,'actual annual hook supplied watched season history');assert.equal(ovrGet(id).ret,G.year);assert.equal(ovqTarget(id),null,'retired archive is not a live target');assert.equal(wpsGet(id).n,name);assert.equal(ovPlayerData(id)?.e.n,name,'read-only archive card survives the live-target guard');
 assert.equal(noMain(()=>ovwSync()),1);assert.equal(w.gone,G.day);assert.deepEqual(w.h,history);const synced=JSON.stringify(G.ovw);assert.equal(noMain(()=>ovwSync()),0);assert.equal(JSON.stringify(G.ovw),synced,'gone history sync is idempotent');
 const denied=archived=>{assert.equal(ovqTarget(archived.i),null);const before=JSON.stringify(G);assert.match(noMain(()=>ovwToggle(archived.i)),/관찰할 수 없습니다/);assert.ok(!ovwOn(archived.i));const inquiry=noMain(()=>ovsInquire(G.user,archived.i));assert.ok(!inquiry.p&&inquiry.why,'archive cannot be materialized as an inquiry candidate');assert.equal(JSON.stringify(G),before,'rejected archive actions preserve all saved state');assert.equal(wpsGet(archived.i).n,archived.n);assert.equal(ovPlayerData(archived.i)?.e.n,archived.n);};
 assert.match(noMain(()=>ovwToggle(id)),/뺐/);assert.ok(!ovwOn(id),'existing gone watch can still be removed');denied(e);
 const demoted=ovrAll().find(e=>e.fromWps&&!e.ret&&!e.out);assert.ok(demoted,'actual first-year spotlight demotion');assert.equal(ovqTarget(demoted.i)?.k,'wps');assert.match(noMain(()=>ovwToggle(demoted.i)),/올렸/);assert.ok(ovwOn(demoted.i));noMain(()=>ovwSync());assert.equal(G.ovw.find(w=>w.id===demoted.i).gone,undefined,'active demotion remains a live watch');
 let out=G.ovr.A.find(e=>e.out!=null);for(let k=0;k<10&&!out;k++){G.year++;G.day=KD(1,2);noMain(()=>wpsNewYear());G.day=KD(9,28);noMain(()=>wpsSeasonEnd());out=G.ovr.A.find(e=>e.out!=null);}assert.ok(out,'actual annual role-cap movement creates an out archive');if(ovwOn(out.i))noMain(()=>ovwToggle(out.i));denied(out);
 const line=out.L.at(-1);if(line.y===G.year){G.year++;G.day=KD(1,2);noMain(()=>wpsNewYear());}assert.ok(ovClubPlayers(ovlKey(line.l||line.lvl),line.c,line.y).some(p=>p.id===out.i),'former player stays in its actual historical club');assert.ok(!ovClubPlayers(out.lg,out.c,G.year).some(p=>p.id===out.i),'former player is absent from the current roster');
});

test('ten seasons bound active rosters and stored history while keeping watched archive cards',()=>{
 reset();const watched=ovrAll()[0];watched.a=40;G.ovw.push({id:watched.i,since:G.day,y0:G.year,h:[]});const started=performance.now();
 for(let k=0;k<10;k++){noMain(()=>wpsSeasonEnd());assertRosters();for(const e of [...ovrAll(),...G.ovr.A])assert.ok(e.L.length<=4);const once=JSON.stringify(G.ovr);noMain(()=>wpsSeasonEnd());assert.equal(JSON.stringify(G.ovr),once);G.year++;G.day=dnum(G.year,1,2);noMain(()=>wpsNewYear());}
 assert.equal(ovrGet(watched.i).n,watched.n);assert.ok(G.ovr.A.some(e=>e.i===watched.i));assert.ok(G.ovr.A.every(e=>e.i===watched.i||(e.ret??e.out)>=G.year-5),'unwatched archives expire');assert.ok(ovrAll().length<=98*34);assert.ok(JSON.stringify(G.ovr).length<6500000,'bounded compact save budget after10seasons');console.log('INFO supplemental active='+ovrAll().length+' archive='+G.ovr.A.length+' JSON='+JSON.stringify(G.ovr).length+' chars tenSeasonsMs='+Math.round(performance.now()-started));
});
`) (assert,checksum);
}

async function checkUI(html){
 const {chromium}=require('playwright'),server=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(html);});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const width of (process.env.OVERSEAS_WIDTHS?process.env.OVERSEAS_WIDTHS.split(',').map(Number):[1366,390])){
   const context=await browser.newContext({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
   page.setDefaultTimeout(12000);await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const data=await page.evaluate(()=>{
    withRng(112323,()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;uiSaveSync();A.go('league:ovs');
    const source=(e,k)=>({id:e.i,n:e.n,lg:e.lg,c:e.c,k}),hidden=G.wps.L.find(e=>wkView(G.user,e).s==='hide'&&wpsLines(e).length),low=ovrAll().find(e=>e.lg==='CPBL'&&!e.P),pitch=ovrAll().find(e=>e.lg==='CPBL'&&e.P),pool=G.ovp.L.find(e=>ovlKey(e.l)==='AAA'&&Number.isInteger(e.c)&&e.a<=35),abroad=G.abroad.find(a=>!a.back&&a.end==null&&OVL_C[ovlKey(a.lg)]&&Number.isInteger(a.ci));
    if(!hidden||!low||!pitch||!pool||!abroad)throw Error('Missing actual world/card source fixtures');
    return {year:G.year,counts:Object.fromEntries(WPS_LGS.map(lg=>[lg,OVL_C[lg].length])),knowledge:Object.fromEntries(WPS_LGS.map(lg=>[lg,wkKnow(G.user,lg)])),hidden:source(hidden,'wps'),low:source(low,'supplemental'),pitch:source(pitch,'supplemental'),pool:{id:pool.i,n:pool.n,lg:ovlKey(pool.l),c:pool.c,k:'pool'},abroad:{id:abroad.id,n:abroad.name,lg:ovlKey(abroad.lg),c:abroad.ci,k:'abr'}};
   });
   // Old → new navigation. The shell now hosts the full player and club pages.
   const back=async()=>{
    await page.evaluate(()=>document.activeElement?.blur());
    await page.keyboard.press('Escape');
    await page.waitForTimeout(170);
   };
   const close=async()=>{for(let i=0;i<4&&await page.locator('.ov-club-card,.ov-player-card,#sheet .sheet').count();i++)await back();};
   const section=async(lg,key)=>{
    await close();
    await page.evaluate(()=>document.querySelectorAll('.ws-scroll').forEach(e=>{e.scrollTop=0;}));
    const button=page.locator('[data-a="secgo"][data-v$="|ovGo|h:'+key+'"]:visible,[data-a="ovGo"][data-v="h:'+key+'"]:visible,[data-a="itab"][data-v="ovlh:'+key+'"]:visible');
    if(!await button.count()&&key==='pl')await page.locator('[data-a="secfold"][data-v^="overseas|"]:visible').filter({hasText:/^선수$/}).click();
    if(await button.count())await button.first().click();
    const league=page.locator('[data-a="itab"][data-v="ovls:'+lg+'"]:visible');
    if(await league.count())await league.first().click();
    else await page.locator('select:visible').filter({has:page.locator('option[value="itab|ovls:'+lg+'"]')}).first().selectOption('itab|ovls:'+lg);
    assert.equal(await page.evaluate(()=>UI.it.ovlh),key);
    assert.equal(await page.evaluate(()=>UI.it.ovls),lg);
   };
   // Old → new mobile filters. Open the disclosure through its visible
   // control before interacting with a position or season select.
   const chooseFilter=async(key,value)=>{
    const field=page.locator('select[data-list-action="'+key+'"]');
    if(!await field.isVisible())await page.locator('details.ov-filt-det:not([open]) [data-a=ovFiltFold]').click();
    await field.selectOption(value);
   };
   const noSearch=async()=>assert.equal(await page.locator('main.content input[type="search"],#sheet input[type="search"],[data-fbq],[data-network-query]').count(),0,'overseas browsing has no local name search');
   const dimensions=async()=>assert.ok(await page.evaluate(()=>document.scrollingElement.scrollWidth<=innerWidth+1),width+': no horizontal page overflow');
   const capture=async name=>{if(process.env.OVERSEAS_ROSTER_SHOTS){fs.mkdirSync(process.env.OVERSEAS_ROSTER_SHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.OVERSEAS_ROSTER_SHOTS,name+'-'+width+'.png')});}};
   /* 11-26 deep rosters move the chosen market row lower in 주요 선수; the 390px workspace list keeps its scroll after the card closes, so return to its top (as a user does) before using the tab bar. */
   const openClub=async(lg,c)=>{await section(lg,'clubs');assert.equal(await page.locator('.ov-club-browser [data-a="ovlClub"]').count(),data.counts[lg],lg+' all clubs available');await page.locator('.ov-club-browser [data-a="ovlClub"][data-v="'+lg+':'+c+'"]').click();assert.ok(await page.locator('.ov-club-card').isVisible());await page.locator('nav.club-page-tabs [data-a="ovClubTab"][data-v="roster"]:visible').click(); /* 12-03: club page top tab bar (old: .ov-club-tabs inside the card) */ /* 11-27 owner: club cards open on the 개요 tab; this check reads the 선수단 tab (old: roster was the whole card) */await page.locator('.ov-public-kind [data-a="ovClubKind"][data-v="all"]').click();};
   const checkCard=async(f,unknown=false,scope='.ov-club-card')=>{
    await page.locator(scope+' [data-a="ovlPlayer"][data-v="'+f.id+'"]').first().click();assert.equal(await page.locator('.ov-player-card h2').innerText(),f.n);assert.equal(await page.locator('.ov-player-card [data-player-id]').getAttribute('data-player-id'),String(f.id));assert.equal(await page.locator('.ov-player-card .ov-player-portrait img.av').count(),1,'real player portrait');await page.locator('.ov-player-card .ov-player-portrait img.av').evaluate(img=>img.decode());assert.ok(await page.locator('.ov-player-card .ov-player-hero').isVisible(),'profile hero contains public identity and club');assert.ok(await page.locator('.ov-player-card .wps-ht tbody tr').count()>0,'actual public season records');
    assert.ok(!/NaN|undefined/.test(await page.locator('.ov-player-card').innerText()));
    if(unknown){assert.equal(await page.locator('.ov-player-card svg.radar').count(),0,'unknown abilities do not fabricate a radar');assert.ok(await page.locator('.ov-ability.unknown').count()>=3);assert.ok(!/\d+~\d+/.test(await page.locator('.ov-abilities').innerText()),'unknown tools remain masked');}
    await noSearch();await dimensions();
   };
   const globalOpen=async(query,key)=>{await page.locator('[data-global-search-toggle]').click();await page.locator('[data-global-search-input]').fill(query);await page.locator('[data-global-search-results] [data-a="globalSearchOpen"][data-v="'+key+'"]').click();};
   await globalOpen(data.low.n,'overseas:'+data.low.id);assert.equal(await page.locator('.ov-player-card h2').innerText(),data.low.n,'global search opens supplemental card at vanilla scouting');await back();
   const clubName=await page.evaluate(f=>ovlNm(f.lg,f.c),data.low);await globalOpen(clubName,'overseas-club:'+data.low.lg+':'+data.low.c);assert.equal(await page.locator('.ov-club-card .fxc-info .fx-h b').innerText(),clubName,'global search opens overseas club');await back();
   let clubs=0;for(const lg of Object.keys(data.counts)){await openClub(lg,0);clubs+=data.counts[lg];const ids=await page.locator('.ov-roster-table [data-ov-player]').evaluateAll(nodes=>nodes.map(n=>n.dataset.ovPlayer));const expected=await page.evaluate(lg=>[...G.wps.L.filter(e=>e.lg===lg&&e.c===0),...ovrRoster(lg,0)].map(e=>String(e.i)),lg);assert.ok(expected.length>=28);assert.ok(expected.every(id=>ids.includes(id)),lg+' complete public core roster at vanilla scouting');await noSearch();await dimensions();await back();assert.ok(await page.locator('.ov-club-browser').isVisible(),'club -> back restores browser');}assert.equal(clubs,98);console.log('INFO '+width+': all5leagues/98club entries and full rosters passed');
   await openClub(data.hidden.lg,data.hidden.c);await checkCard(data.hidden,true);await capture('legacy-public-card');await back();assert.ok(await page.locator('.ov-club-card').isVisible());
   await openClub(data.low.lg,data.low.c);assert.ok(data.knowledge.CPBL<45,'vanilla low-knowledge fixture');await capture('full-roster');
   // Open all players explicitly; the new roster starts on the batter list.
   const all=await page.locator('.ov-roster-table [data-ov-player]').count();await page.locator('.ov-public-kind [data-a="ovClubKind"][data-v="P"]').click();const pitchers=await page.locator('.ov-roster-table [data-ov-player]').count();assert.ok(pitchers>=14&&pitchers<all);await chooseFilter('ovClubPos','SP');assert.equal(await page.locator('.ov-roster-table [data-ov-player]').count(),await page.evaluate(()=>ovClubPlayers('CPBL',0,G.year).filter(p=>p.isP&&p.posKey==='SP').length));
   await page.locator('.ov-public-kind [data-a="ovClubKind"][data-v="B"]').click();assert.ok(await page.locator('.ov-roster-table [data-ov-player]').count()>=14);await page.locator('.ov-public-kind [data-a="ovClubKind"][data-v="all"]').click();await checkCard(data.low,true);await capture('low-knowledge-card');const record=page.locator('.ov-player-card .wps-ht [data-a="ovlClub"]').first(),recordValue=await record.getAttribute('data-v');await record.click();assert.equal(await page.locator('select[data-list-action="ovClubYear"]').inputValue(),recordValue.split(':')[2],'public record link keeps its actual season');assert.equal(await page.locator('.ov-roster-table [data-ov-player="'+data.low.id+'"]').count(),1);await back();assert.equal(await page.locator('.ov-player-card h2').innerText(),data.low.n);await back();
   await chooseFilter('ovClubYear',String(data.year-1));const actual=await page.locator('.ov-roster-table [data-ov-player]').evaluateAll(nodes=>nodes.map(n=>n.dataset.ovPlayer).sort()),historical=await page.evaluate(y=>ovClubPlayers('CPBL',0,y).map(e=>String(e.id)).sort(),data.year-1);assert.deepEqual(actual,historical,'year filter uses actual selected season memberships');await chooseFilter('ovClubYear',String(data.year));
   await openClub(data.pool.lg,data.pool.c);await checkCard(data.pool);assert.equal(await page.locator('.ov-player-card [data-a="ovqAsk"]').count(),1,'pool candidate keeps real inquiry action');await back();
   await openClub(data.abroad.lg,data.abroad.c);await checkCard(data.abroad);await back();
   // Choose an actually listed candidate by public performance, then use the real inquiry.
   // Legacy pool lines can lack a club number, so they do not establish a fictitious club history.
   const market=await page.evaluate(()=>{let candidate;for(const lg of ['AAA','NPB','CPBL','LMB']){const P=ovlLgPool(lg);for(const isP of [false,true]){const r=P.R.filter(r=>r.isP===isP).sort((a,b)=>ovsVal(b.h,isP)-ovsVal(a.h,isP)).slice(0,30).find(r=>r.pool&&!ovqWhy(G.user,r.id));if(r){candidate={id:r.id,lg};break;}}if(candidate)break;}if(!candidate)throw Error('No actual top30 publicly listed candidate eligible for inquiry');const result=ovsInquire(G.user,candidate.id);if(!result.p)throw Error(result.why);const d=ovPlayerData(candidate.id);return {...candidate,n:result.p.name,kind:d.t.k};});assert.equal(market.kind,'mkt');
   await section(market.lg,'pl');await checkCard(market,false,'#app .ovh-pt');assert.equal(await page.locator('.ov-player-card [data-a="ovqAsk"]').count(),1,'market player keeps negotiation action');await back();
   await page.evaluate(()=>{G.intl={...G.intl,us:3,jp:3,tw:3,la:3};});await openClub(data.low.lg,data.low.c);await checkCard(data.low);assert.equal(await page.locator('.ov-player-card svg.radar').count(),1);assert.equal(await page.locator('.ov-ability.unknown').count(),0);assert.match(await page.locator('.ov-abilities').innerText(),/\d+~\d+/);await capture('observed-batter-card');await back();
   await openClub(data.pitch.lg,data.pitch.c);await checkCard(data.pitch);assert.equal(await page.locator('.ov-player-card svg.radar').count(),1);assert.equal(await page.locator('.ov-ability[data-tool]').count(),3);await capture('observed-pitcher-card');await back();
   const pure=await page.evaluate(id=>{const d=ovPlayerData(id),snapshot=JSON.stringify(G),n=G.nextId,names=_nmSet,day=_nmDay,rng=FO_RNG,expand=wpsExpand;let stable,independent;try{FO_RNG=()=>{throw Error('card rendering consumed main RNG');};wpsExpand=()=>{throw Error('card rendering generated a full player');};const a=ovAbilityCard(d),b=ovAbilityCard({...d,e:{...d.e,r:{...d.e.r,pow:20}}}),get=(h,k)=>new DOMParser().parseFromString(h,'text/html').querySelector('[data-tool="'+k+'"]').outerHTML;independent=get(a,'con')===get(b,'con')&&get(a,'pow')!==get(b,'pow');stable=ovPlayerSheet(id)===ovPlayerSheet(id);for(const lg of WPS_LGS)for(let c=0;c<OVL_C[lg].length;c++)ovClubPlayers(lg,c,G.year);}finally{FO_RNG=rng;wpsExpand=expand;}return {stable,independent,pure:snapshot===JSON.stringify(G),next:n===G.nextId,names:names===_nmSet&&day===_nmDay};},data.low.id);assert.ok(Object.values(pure).every(Boolean),'all source reads/cards remain pure and each tool is independently estimated');
   const membership=await page.evaluate(()=>{const snapshot=JSON.stringify(G),out=[];for(const e of [G.wps.L.find(e=>e.lg==='MLB'&&e.c===0),ovrAll().find(e=>e.lg==='CPBL'&&e.c===0)]){const c=e.c,L=e.L;try{e.L=[...L,{...L.at(-1),y:G.year,c,l:WPS_LV[e.lg]}];e.c=1;out.push(!ovClubPlayers(e.lg,c,G.year).some(p=>p.id===e.i)&&ovClubPlayers(e.lg,1,G.year).some(p=>p.id===e.i)&&ovClubPlayers(e.lg,c,G.year-1).some(p=>p.id===e.i));}finally{e.c=c;e.L=L;}}
    const a=G.abroad.find(a=>!a.back&&a.end==null&&a.lines?.some(l=>l.y===G.year-1&&ovlKey(l.lvl)===ovlKey(a.lg)&&l.c===a.ci));if(!a)throw Error('Missing actual alumni previous-club season');const lines=a.lines,back=a.back,end=a.end,lg=ovlKey(a.lg),h=lines.find(l=>l.y===G.year-1&&ovlKey(l.lvl)===lg&&l.c===a.ci);try{a.lines=[...lines,{...h,y:G.year}];for(const key of ['back','end']){if(key==='back')a.back=true;else{a.back=false;a.end=G.year;}out.push(!ovClubPlayers(lg,a.ci,G.year).some(p=>p.id===a.id)&&ovClubPlayers(lg,a.ci,G.year-1).some(p=>p.id===a.id));}}finally{a.lines=lines;a.back=back;if(end===undefined)delete a.end;else a.end=end;}return {out,pure:snapshot===JSON.stringify(G)};});assert.deepEqual(membership,{out:[true,true,true,true],pure:true},'same-year old stints do not recreate current memberships for moved WPS/roster or returned/ended alumni');
   await close();assert.ok(await page.evaluate(()=>saveCurrentConfirmed()),'actual save commits the supplemental store');await page.reload();await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);assert.equal(await page.evaluate(id=>wpsGet(id)?.n,data.low.id),data.low.n,'saved supplemental identity resolves after actual reload');await page.evaluate(()=>{UI.title=false;A.go('league:ovs');});await openClub(data.low.lg,data.low.c);await checkCard(data.low);await back();await back();assert.equal(await page.locator('#sheet .sheet').count(),0,'back closes the complete reloaded navigation trail');
   // A real annual hook retires the fixture at its deterministic age boundary.
   // Its saved archive card stays reachable from a year it actually played.
   await page.evaluate(id=>{const e=ovrGet(id);e.a=40;wpsSeasonEnd();if(!ovrGet(id)?.ret)throw Error('Actual annual hook did not archive the40year old');},data.low.id);assert.ok(await page.evaluate(()=>saveCurrentConfirmed()));await page.reload();await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await page.evaluate(()=>{UI.title=false;A.go('league:ovs');});assert.equal(await page.evaluate(id=>ovrGet(id)?.ret,data.low.id),data.year);await openClub(data.low.lg,data.low.c);assert.equal(await page.locator('.ov-roster-table [data-ov-player="'+data.low.id+'"]').count(),0,'retired archive is excluded from current club');await chooseFilter('ovClubYear',String(data.year-1));await checkCard(data.low);assert.match(await page.locator('.ov-player-card .ov-player-hero').innerText(),/은퇴/);assert.ok(!/올 시즌 뒤 FA|계약 \d+년 남음|연 약/.test(await page.locator('.ov-card-report').innerText()),'archived profile does not claim an active contract');assert.match(await page.locator('.ov-card-report').innerText(),/은퇴|이전 소속|보관/);assert.equal(await page.locator('.ov-player-card [data-a="ovwT"],.ov-player-card [data-a="ovqAsk"]').count(),0,'archived card has no active-player actions');await back();await back();
   assert.deepEqual(errors,[]);await context.close();console.log('PASS '+width+': 98-club browser, full rosters, native filters, WPS/pool/abroad/market cards, scouting, global search, record links, pure rendering and active/archive save/reload');
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
}
(async()=>{const args=process.argv.slice(2);assert.ok(args.every(a=>['--engine-only','--ui-only'].includes(a))&&args.length<=1,'use --engine-only or --ui-only');const b=build({root,write:false});if(!args.includes('--ui-only'))checkEngine(b.engine);if(!args.includes('--engine-only'))await checkUI(b.html);})().catch(e=>{console.error(e);process.exitCode=1;});
