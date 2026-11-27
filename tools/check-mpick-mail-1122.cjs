/* Independent replay: naturally selected manager recommendations, real release actions,
   actual decision mail, JSON save/reload, and normal accept/reject controls. No browser/save writes. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),arg=process.argv.find(x=>x.startsWith('--engine=')),engine=fs.readFileSync(arg?arg.slice(9):path.join(root,'dist/engine.js'),'utf8');
let state=7,calls=0;Math.random=()=>{calls++;state|=0;state=state+0x6D2B79F5|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};globalThis.__mpickMailRng=()=>[state,calls];
const run=new Function('assert','seed','mode',engine+String.raw`
withRng(seed,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.day=G.cal.open+20;G.auto={};G.mgr[G.user].rel=60;delete G.mpick;mpickPlan();
let e=G.evs.find(e=>e.k==='mpick'&&!e.done);assert.ok(e&&e.data.ids.length===2,'natural two-player request prerequisite');const id=e.id,requested=e.data.ids.slice();assert.ok(G.mail.find(m=>m.id===e.mid)?.acts.some(a=>a.a==='evPick'),'real pending decision mail');
const release=mode.startsWith('all-')?requested:mode==='mixed'?requested.slice(0,1):[];for(const pid of release)releasePlayer(pid);assert.ok(release.every(pid=>G.players[pid]?.team==null),'real release action');
G=JSON.parse(JSON.stringify(G));worldReset();e=G.evs.find(e=>e.id===id);const m=G.mgr[G.user];m.rel=60;const before=new Map(Object.values(G.players).map(p=>[p.id,p.mor])),rng=__mpickMailRng(),accept=mode!=='all-reject'&&mode!=='normal-reject',live=requested.filter(pid=>G.players[pid]?.team===G.user),slots=live.map(pid=>({id:pid,isP:G.players[pid].isP,slot:pSlot(G.players[pid])}));
const result=evPick(id,accept?0:1),afterRng=__mpickMailRng();assert.deepEqual(afterRng,rng,'decision ownership check must consume no main RNG');assert.equal(m.rel,live.length?(accept?64:58):60,'manager relation follows only a valid current request');
for(const p of Object.values(G.players)){let want=before.get(p.id);if(live.length&&accept){if(live.includes(p.id))want=clamp(want+5,0,100);else if(p.team===G.user&&!requested.includes(p.id)&&!p.ys&&!isAway(p)&&!(p.joinY>G.year))want=clamp(want-3*slots.filter(s=>s.isP===p.isP&&s.slot===pSlot(p)).length,0,100);}assert.equal(p.mor,want,'morale scope for player '+p.id);}
assert.equal(!!e.void,!live.length,'fully stale request is void');assert.equal(G.mpick.back,live.length?accept:false,'backing state');assert.deepEqual(G.mpick.ids,live,'removed candidates cannot regain a previous growth preference');const finalMor=JSON.stringify(Object.values(G.players).map(p=>[p.id,p.mor]));evPick(id,0);assert.equal(JSON.stringify(Object.values(G.players).map(p=>[p.id,p.mor])),finalMor,'completed mail is idempotent');
return {seed,mode,requested,released:release,live,rel:m.rel,void:!!e.void,rngStable:JSON.stringify(rng)===JSON.stringify(afterRng),result};
`);
const rows=[];for(const seed of [7,21,33])for(const mode of ['all-accept','all-reject','mixed','normal-accept','normal-reject']){const row=run(assert,seed,mode);rows.push(row);console.log('PASS '+JSON.stringify(row));}
if(process.env.MPICK_MAIL_OUT)fs.writeFileSync(process.env.MPICK_MAIL_OUT,JSON.stringify(rows,null,2));console.log('Manager recommendation mail checks passed: '+rows.length);
