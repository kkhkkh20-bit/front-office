/* Same-person opportunities and protected overseas career transitions. LOCAL follow-up. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const engine=fs.readFileSync(process.env.OVERSEAS_ECOSYSTEM_ENGINE||path.join(__dirname,'../dist/engine.js'),'utf8');
new Function('assert',engine+String.raw`
DEMO.on=false;withRng(112424,()=>{buildWorld({lite:true});claimTeam(6);});wpsMigrate();G.day=KD(1,5);for(const p of foreignOf(G.user))delete G.players[p.id];G.sea.repl[G.user]=0;G.sea.asiaRepl[G.user]=0;G.fmarket=[];G.ovsInq=null;G.ovw=[];G.fwatch=[];G.fwNo=[];const ecoSaved=JSON.stringify(G);
const ecoClone=x=>JSON.parse(JSON.stringify(x)),ecoAll=()=>[...G.wps.L,...ovrAll()];let ecoPassed=0;
const ecoReset=()=>{G=JSON.parse(ecoSaved);worldReset();};
const ecoNoRng=fn=>{const old=FO_RNG;FO_RNG=()=>{throw Error('operation consumed shared RNG');};try{return fn();}finally{FO_RNG=old;}};
const ecoTest=(name,fn)=>{ecoReset();fn();ecoPassed++;console.log('PASS '+name);};
const ecoOpen=()=>{ecoNoRng(()=>ovrOpportunityWeek());return ecoAll().filter(e=>ovrOpportunityActive(e));};
const ecoPick=()=>ecoOpen().find(e=>e.lg==='AAA'&&e.P&&e.ro==='SP'&&ovqRosterKind(e)==='용병'&&!ovqWhy(G.user,e.i));

ecoTest('initial views do not create or roll release windows; a weekly club decision opens a meaningful bounded pool',()=>{
 const before=JSON.stringify(G),nid=G.nextId,eligible=ecoAll().filter(e=>e.lg==='AAA'&&!ovqRosterContractWhy(e));assert.ok(eligible.length>300);for(const e of eligible.slice(0,30)){assert.match(ecoNoRng(()=>ovqRosterWhy(e)),/검토 기간/);assert.equal(ecoNoRng(()=>ovrOpportunityActive(e)),false);}assert.equal(JSON.stringify(G),before);
 const L=ecoOpen();assert.ok(L.length>=12&&L.length<=60,'window pool '+L.length);assert.ok(L.filter(e=>ovqRosterQuote(e)>=85*USD).length>=8);for(const e of L){assert.ok(e.kop.end-e.kop.start>=14&&e.kop.end-e.kop.start<=27);assert.equal(e.kop.ct,JSON.stringify(e.ct));assert.ok(!ovqRosterContractWhy(e));assert.equal(ovrPromotionBlocked(e),true);}assert.equal(G.nextId,nid);
 const watched=L[0].i;ecoReset();ecoNoRng(()=>ovwToggle(watched));ecoNoRng(()=>ovrOpportunityWeek());const person=wpsGet(watched),notice=G.ovsFeed.find(x=>String(x.id)===String(watched));assert.ok(notice&&notice.t.includes(person.n)&&notice.t.includes('무상 방출 동의'));assert.equal(ovqTarget(notice.id).k,'wps');assert.equal(G.ovsFeed.filter(x=>String(x.id)===String(watched)).length,1);const noticed=JSON.stringify(G);assert.equal(ecoNoRng(()=>ovrOpportunityWeek()),0);assert.equal(JSON.stringify(G),noticed);
});
ecoTest('same saved people keep the same opportunity after reload, different clubs and repeated reads; same week is idempotent',()=>{
 const L=ecoOpen(),keys=L.map(e=>e.i+':'+e.kop.id),raw=JSON.stringify(G);for(const e of L)for(const tid of [G.user,G.teams.find(t=>t.id!==G.user).id])assert.equal(ecoNoRng(()=>ovqRosterWhy(e)),'');assert.equal(JSON.stringify(G),raw);assert.equal(ecoNoRng(()=>ovrOpportunityWeek()),0);assert.equal(JSON.stringify(G),raw);
 G=JSON.parse(raw);worldReset();assert.equal(ecoNoRng(()=>ovrOpportunityWeek()),0);assert.deepEqual(ecoAll().filter(ovrOpportunityActive).map(e=>e.i+':'+e.kop.id),keys);assert.equal(JSON.stringify(G),raw);
});
ecoTest('actual inquiry preserves identity/source and earned overseas knowledge but starts market-rumor time today',()=>{
 const e=ecoPick();assert.ok(e);const id=G.nextId,tools=JSON.stringify(e.r);G.ovw=[{id:e.i,since:G.day-56,y0:G.year-1,h:[]}];const p=ecoNoRng(()=>ovsInquire(G.user,e.i)).p;assert.ok(p);assert.equal(p.id,e.i);assert.equal(p.bd,e.bd);assert.equal(JSON.stringify(p.r),tools);assert.equal(wpsGet(e.i),e);assert.ok(!e.out);assert.equal(G.nextId,id);assert.equal(G.fwatch.find(w=>w.id===e.i).since,G.day);assert.equal(fwatchK(e.i),8*WK.watchWk);assert.equal(p.ovRecruit.window,e.kop.id);
});
ecoTest('expiry refuses the same market candidate at final signing without cost, replacement, ID or source mutation',()=>{
 const e=ecoPick(),p=ecoNoRng(()=>ovsInquire(G.user,e.i)).p;assert.ok(p);G.day=e.kop.end+1;const raw=JSON.stringify(G);assert.match(ecoNoRng(()=>foreignCheck(G.user,p)),/검토 기한/);assert.match(ecoNoRng(()=>signForeignT(G.user,p.id,foCap(p),0)),/검토 기한/);assert.equal(JSON.stringify(G),raw);assert.equal(wpsGet(e.i),e);assert.ok(!e.out);const old=ecoClone(e.kop);G.day+=7;ecoNoRng(()=>ovrOpportunityWeek());assert.deepEqual(e.kop,old);
});
ecoTest('changing the source contract or affiliation invalidates approval without granting a new release',()=>{
 const e=ecoPick();assert.ok(e);const w=ecoClone(e.kop);e.ct.amt++;assert.equal(ovrOpportunityActive(e),false);assert.ok(ovqRosterWhy(e));e.ct.amt--;e.c=(e.c+1)%OVL_C.AAA.length;assert.equal(ovrOpportunityActive(e),false);assert.deepEqual(e.kop,w);
});
ecoTest('an ambiguous old MLB demotion cannot use a copied opportunity as release evidence; actual expiry/FA remains eligible',()=>{
 const e=ecoAll().find(e=>e.lg==='AAA'&&e.P&&e.a>=27&&e.a<=32);e.r={stf:54,ctl:54,sta:60};e.pt=55;e.L=[{y:G.year-1,l:'MLB',c:0,g:20,outs:80,h:40,bb:15,so:20,er:20,hr:4}];e.ct={y:1,amt:30,mi:1};e.kop={y:G.year,start:G.day,end:G.day+20,lg:e.lg,c:e.c,ct:JSON.stringify(e.ct),consent:1};assert.match(ecoNoRng(()=>ovqRosterWhy(e)),/기존 계약 해제/);e.ct.y=0;e.fa=1;assert.equal(ecoNoRng(()=>ovqRosterWhy(e)),'');assert.ok(ecoNoRng(()=>ovsInquire(G.user,e.i)).p);
});
ecoTest('the real annual MLB-to-affiliate demotion preserves the remaining guarantee and salary',()=>{
 const e=ecoAll().find(e=>e.lg==='MLB');e.a=30;e.c=0;e.P=1;e.ro='SP';e.r={stf:50,ctl:50,sta:60};e.ct={y:3,amt:200};G.day=KD(12,5);G.wps.L=[e];G.wps.y=G.year-1;G.ovw=[{id:e.i,since:G.day-30,h:[]}];delete G.ovr;const old=WPS.n;try{WPS.n=Object.fromEntries(WPS_LGS.map(lg=>[lg,[0,0]]));let n=G.wps.nid;while(withRng(rngHash('wps','end',G.year,n,1),()=>{R();R();return R();})>=.4)n++;G.wps.nid=n;ecoNoRng(()=>wpsSeasonEnd());assert.equal(e.lg,'AAA');assert.equal(e.c,0);assert.deepEqual(e.ct,{y:2,amt:200});assert.ok(e.mlbContract);assert.match(ecoNoRng(()=>ovqRosterWhy(e)),/보장 계약/);assert.ok(e.L.some(l=>l.y===G.year&&l.l==='MLB'));}finally{WPS.n=old;}
});
ecoTest('WORLD_BUILD suppresses opportunity metadata and release decisions entirely',()=>{
 const raw=JSON.stringify(G);WORLD_BUILD++;try{assert.equal(ecoNoRng(()=>ovrOpportunityWeek()),0);assert.equal(JSON.stringify(G),raw);}finally{WORLD_BUILD--;}
});
ecoTest('actual same-position overseas club trade preserves IDs, tools, contract liability and already observed stints',()=>{
 G.day=KD(6,15);const a=ecoAll().find(e=>e.lg==='AAA'&&!e.P&&e.ps==='1B'),b=ecoAll().find(e=>e.lg==='AAA'&&!e.P&&e.ps==='1B'&&e.c!==a.c),ac=a.c,bc=b.c,aid=a.i,bid=b.i,ar=JSON.stringify(a.r),br=JSON.stringify(b.r),act=JSON.stringify(a.ct),bct=JSON.stringify(b.ct),ah=ecoClone(ovrObserved(a)),bh=ecoClone(ovrObserved(b));G.ovw=[{id:a.i,since:G.day-30,y0:G.year,h:[]}];
 assert.equal(ecoNoRng(()=>ovrSwap(a,b,'contract-preserving overseas trade')),true);assert.equal(a.i,aid);assert.equal(b.i,bid);assert.equal(a.c,bc);assert.equal(b.c,ac);assert.equal(JSON.stringify(a.r),ar);assert.equal(JSON.stringify(b.r),br);assert.equal(JSON.stringify(a.ct),act);assert.equal(JSON.stringify(b.ct),bct);assert.equal(a.L.at(-1).pa,ah.pa);assert.equal(b.L.at(-1).pa,bh.pa);assert.equal(a.L.at(-1).c,ac);assert.equal(a.cu.c,bc);assert.equal(ovrYearLine(a,G.year,'AAA').pa,ah.pa);assert.equal(G.ovw[0].h.length,1);assert.ok(a.moves.at(-1).why);
 G.day+=21;const observed=ovrObserved(a),total=ovrYearLine(a,G.year,'AAA');assert.equal(total.pa,ah.pa+observed.pa);assert.ok(observed.pa>0);assert.equal(ecoNoRng(()=>ovrSwap(a,{...b,ret:G.year},'invalid')),false);
 G.day=KD(12,5);ecoNoRng(()=>wpsSeasonEnd());const y=G.year;G.year++;G.day=KD(1,5);assert.ok(ovrRoster('AAA',ac,y).some(e=>e.i===aid)||G.wps.L.some(e=>e.i===aid&&e.L.some(l=>l.y===y&&l.c===ac)));assert.ok(a.L.filter(l=>l.y===y).length>=2);assert.equal(new Set(a.L.filter(l=>l.y===y).map(ovrLineKey)).size,a.L.filter(l=>l.y===y).length);
});
// Old 68/60 fixtures → a promotion-ready starter on the current 73 scale.
// The legacy weekly path requires MLB level minus four for a call-up.
const ecoReadyArm=()=>{const v=wpsSt('MLB');return {stf:v,ctl:v,sta:v};};
ecoTest('a real seeded weekly affiliate swap links MLB and AAA while preserving demoted guaranteed pay and same identities',()=>{
 G.day=KD(6,15);const week=G.year+':'+Math.floor(G.day/7),c=OVL_C.MLB.findIndex((_,i)=>withRng(rngHash('ovr-affiliate-week',week,i),()=>R())<.2);assert.ok(c>=0);const d=ecoAll().find(e=>e.lg==='MLB'&&e.c===c&&e.P&&e.ro==='SP'),u=ecoAll().find(e=>e.lg==='AAA'&&e.c===c&&e.P&&e.ro==='SP');assert.ok(d&&u);d.r={stf:42,ctl:42,sta:60};d.ct={y:3,amt:200};d.cu={y:G.year,l:'MLB',c,g:30,outs:300,h:170,bb:70,so:100,er:100,hr:30};u.r=ecoReadyArm();assert.ok(wpsOvr(u)>=wpsSt('MLB')-4);u.a=27;u.ct={y:1,amt:30,mi:1};const di=d.i,ui=u.i;ecoNoRng(()=>ovrLifecycleWeek());assert.equal(d.i,di);assert.equal(u.i,ui);assert.equal(d.lg,'AAA');assert.equal(u.lg,'MLB');assert.equal(d.c,c);assert.equal(u.c,c);assert.deepEqual(d.ct,{y:3,amt:200});assert.ok(d.mlbContract);assert.equal(u.ct.mi,undefined);assert.ok(u.ct.amt>=74);assert.match(ovqRosterWhy(d),/보장 계약/);const raw=JSON.stringify(G);assert.equal(ecoNoRng(()=>ovrLifecycleWeek()),0);assert.equal(JSON.stringify(G),raw);
});
ecoTest('every real overseas lineup contains unique roster IDs and an actual exported star participates without revealing tools',()=>{
 ecoNoRng(()=>ovrLineupsUpdate());assert.equal(Object.keys(G.ovr.lineups).length,98);const before=JSON.stringify(G);for(const lg of WPS_LGS)for(let c=0;c<OVL_C[lg].length;c++){const L=ecoNoRng(()=>ovrClubLineup(lg,c)),ids=new Set(ovrLineupPeople(lg,c).map(e=>e.i));assert.equal(L.batting.length,9);assert.equal(new Set(L.batting.map(e=>e.id)).size,9);assert.equal(L.rotation.length,5);for(const row of [...L.batting,...L.rotation,...L.bullpen]){assert.ok(ids.has(row.id));assert.equal(row.r,undefined);assert.equal(row.pot,undefined);}}assert.equal(JSON.stringify(G),before);
 const p=Object.values(G.players).find(p=>!p.isP&&!p.foreign);p.pos='1B';p.r={con:80,pow:80,eye:80,spd:30,def:60};withRng(112466,()=>ovsLeave(p,'MLB',ovlNm('MLB',0),2,200,'FA',0));assert.ok(!G.players[p.id]&&G.abroad.some(a=>a.id===p.id&&a.pj));const L=ecoNoRng(()=>ovrClubLineup('MLB',0));assert.ok(L.batting.some(r=>r.id===p.id));
});
ecoTest('known supplemental MLB guarantee expiry creates real provenance before a consenting minor opportunity can be approached',()=>{
 const d=KD(12,5),week=G.year+':'+Math.floor(d/7),c=OVL_C.MLB.findIndex((_,i)=>withRng(rngHash('ovr-opportunity-club',week,i+':P'),()=>R())<.6),E=ovrAll().filter(e=>e.lg==='MLB'&&e.c===c&&e.P).slice(0,10);assert.equal(E.length,10);G.day=KD(6,15);for(const e of E){e.a=29;e.r={stf:54,ctl:54,sta:e.ro==='SP'?60:38};e.pt=55;e.ct={y:1,amt:200};ecoNoRng(()=>ovrMove(e,'AAA',c,'option assignment with guarantee'));assert.deepEqual(e.ct,{y:1,amt:200});}
 G.day=d;ecoNoRng(()=>ovrSeasonEnd());for(const e of E){assert.ok(e.ct.mi);assert.equal(ovrMlbReleased(e),true);assert.ok(!ovqRosterContractWhy(e).includes('기존 계약 해제'));}const big=ovrAll().filter(e=>e.lg==='MLB'&&e.c===c);G.wps.L=[];G.ovr.L=[...E,...big];delete G.ovr.opWeek;assert.ok(ecoNoRng(()=>ovrOpportunityWeek())>0);const e=E.find(ovrOpportunityActive);assert.ok(e);const p=ecoNoRng(()=>ovsInquire(G.user,e.i)).p;assert.ok(p&&p.id===e.i&&p.ovRecruit.mode==='release'&&p.ovRecruit.fee===0);
});
ecoTest('a real December approval retains its published January deadline, consent and the same person actual age/tools',()=>{
 G.day=KD(12,5);ecoNoRng(()=>wpsSeasonEnd());G.day=KD(12,20);const e=ecoPick();assert.ok(e);const p=ecoNoRng(()=>ovsInquire(G.user,e.i)).p,deadline=e.kop.end,approval=e.kop.id,ask=p.ask,a=p.age;assert.ok(p);G.year++;G.day=KD(1,1);G.cal=withRng(112477,()=>buildCalendar(G.year));ecoNoRng(()=>wpsNewYear());assert.equal(e.kop.end,deadline);assert.equal(e.kop.id,approval);assert.equal(ovrOpportunityActive(e),true);assert.equal(ovqRosterWhy(e),'');assert.equal(p.age,a+1);assert.equal(p.age,e.a);assert.deepEqual(p.r,e.r);assert.ok(p.pot>=wpsOvr(e));assert.equal(p.ask,ask);const raw=JSON.stringify(G);ecoNoRng(()=>wpsNewYear());assert.equal(JSON.stringify(G),raw);assert.equal(ecoNoRng(()=>signForeignT(G.user,p.id,foCap(p),0)),'');assert.equal(p.team,G.user);assert.deepEqual(p.r,e.r);
});
ecoTest('an expired failed inquiry cannot freeze the same retained watched person; active approval stays protected and later MLB movement blocks stale signing',()=>{
 G.day=KD(6,15);const week=G.year+':'+Math.floor(G.day/7),all=ecoAll(),c=OVL_C.MLB.findIndex((_,i)=>withRng(rngHash('ovr-affiliate-week',week,i),()=>R())<.2&&withRng(rngHash('ovr-opportunity-club',week,i+':P'),()=>R())<.6&&all.some(e=>e.lg==='AAA'&&e.c===i&&e.P&&e.ro==='SP'&&e.ct?.mi&&!e.m&&!e.mlbG&&!e.mlbPast&&!e.L.some(l=>(l.l||l.lvl)==='MLB')));assert.ok(c>=0);
 const d=all.find(e=>e.lg==='MLB'&&e.c===c&&e.P&&e.ro==='SP'),u=all.find(e=>e.lg==='AAA'&&e.c===c&&e.P&&e.ro==='SP'&&e.ct?.mi&&!e.m&&!e.mlbG&&!e.mlbPast&&!e.L.some(l=>(l.l||l.lvl)==='MLB'));assert.ok(d&&u);const spotlight=new Set(G.wps.L);G.wps.L=[d,u].filter(e=>spotlight.has(e));G.ovr.L=[d,u].filter(e=>!spotlight.has(e));
 d.r={stf:68,ctl:68,sta:65};d.ct={y:3,amt:200};u.r={stf:60,ctl:60,sta:65};u.a=27;u.pt=62;u.ct={y:1,amt:30,mi:1};assert.equal(ecoNoRng(()=>ovrOpportunityWeek()),1);assert.equal(ovrOpportunityActive(u),true);ecoNoRng(()=>ovwToggle(u.i));const p=ecoNoRng(()=>ovsInquire(G.user,u.i)).p;assert.ok(p);const id=p.id,bd=p.bd,tools=JSON.stringify(u.r);assert.ok(fwatchOn(id)&&G.fmarket.includes(id));
 // Exercise the protected week with enough talent to qualify. A 60-rated arm
 // could stay down simply because he was never eligible for the major club.
 const original=u.r,ready=ecoReadyArm(),readyTools=JSON.stringify(ready);
 u.r=ready;assert.ok(wpsOvr(u)>=wpsSt('MLB')-4&&ovrOpportunityActive(u));
 d.r={stf:42,ctl:42,sta:60};d.cu={y:G.year,l:'MLB',c,g:30,outs:300,h:170,bb:70,so:100,er:100,hr:30};ecoNoRng(()=>ovrLifecycleWeek());assert.equal(u.lg,'AAA','active original-club consent must protect negotiation');assert.equal(d.lg,'MLB');
 assert.equal(JSON.stringify(u.r),readyTools);
 // Check deadline refusal on the original inquiry terms before trying the
 // identical promotion-ready pairing again with consent expired.
 u.r=original;assert.equal(JSON.stringify(u.r),tools);
 G.day=u.kop.end+1;while(withRng(rngHash('ovr-affiliate-week',G.year+':'+Math.floor(G.day/7),c),()=>R())>=.2)G.day++;assert.ok(G.day<foreignDL());assert.equal(ovrOpportunityActive(u),false);assert.equal(G.players[id],p);const expired=JSON.stringify(G);assert.match(ecoNoRng(()=>signForeignT(G.user,id,foCap(p),0)),/검토 기한/);assert.equal(JSON.stringify(G),expired);assert.equal(JSON.stringify(u.r),tools);u.r=ready;ecoNoRng(()=>ovrLifecycleWeek());assert.equal(u.lg,'MLB','expired watched market copy froze real overseas career');assert.equal(d.lg,'AAA');assert.equal(u.i,id);assert.equal(u.bd,bd);assert.equal(JSON.stringify(u.r),readyTools);assert.equal(G.players[id],p);assert.ok(fwatchOn(id)&&G.fmarket.includes(id));assert.deepEqual(d.ct,{y:3,amt:200});// Old generic contract error → the specific changed-club/re-inquiry guard.
 const raw=JSON.stringify(G);assert.match(ecoNoRng(()=>signForeignT(G.user,id,foCap(p),0)),/문의 뒤 해외 소속이 .*바뀌었습니다\. 새 소속 조건으로 다시 문의해야 합니다\./);assert.equal(JSON.stringify(G),raw);
});
console.log(JSON.stringify({passed:ecoPassed,total:14}));
`)(assert);
