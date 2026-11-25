const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8'),before=fs.readFileSync(process.env.COACH_BASE_ENGINE,'utf8');
/* Active battery parity freezes intentionally changed non-battery coach effects.
   Current-engine future/vacancy comparisons below retain every new specialty. */
const acorn=require('acorn'),freeze=new Set(['coachBoost','coachCondMult','bpResolveBall','bpReach','bpCatchP','bpChase']); /* 11-26 dribbler physics (intended, not battery): the base lacks it */
const controls=acorn.parse(before,{ecmaVersion:'latest'}).body.filter(n=>n.type==='FunctionDeclaration'&&freeze.has(n.id.name)).map(n=>before.slice(n.start,n.end)).join('\n')+String.raw`
/* 11-26: the per-game tracking side data (bx/bxL, #468 def 2nd stats) is new output the base engine lacks; it is left out of the JSON compare. Play, box and the full RNG draw list are still compared. */
/* 11-25: the coachDefenseV/coachBuntAdj and CAL.phys=0 freezes were for a base engine without those intended changes (11-23 coach specialties, #444 physics). The PR base (main) now contains them, so freezing them on the new engine alone made main differ from itself; removed. Add new freezes here only for intended changes the base lacks. */
`;
const fixture=new Function(source+String.raw`
withRng(112352,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.day=G.cal.open+20;G.entryY=G.year;G.mgrDir={};G.ps=null;for(const t of G.teams)setEntry(t.id);for(const p of Object.values(G.players))if(p.team!=null){p.fat=0;p.injOut=0;p.frehab=false;if(p.isP){p.lastStart=G.day-6;p.lastApp=G.day-6;p.ld=[];p.lsD=[];}}return JSON.stringify(G);
`)();
const play=(text,tid,mode,isolate=false)=>new Function('saved','tid','mode',text+(isolate?'\n'+controls:'')+String.raw`
G=JSON.parse(saved);worldReset();const me=G.user,op=G.teams.find(t=>t.id!==me).id,c=G.coach[tid].cc;delete c.jy;delete c.cs;delete c.sisAway;if(mode==='future'){c.jy=G.year+1;c.cs=G.year+1;}if(mode==='empty')G.coach[tid].cc=null;
const random=FrontOfficeCore.createSeededRandom(112320),draws=[];FO_RNG=()=>{const v=random();draws.push(v);return v;};const g=simGame(G.day,me,op,false),json=JSON.stringify(g,(k,v)=>k==='bx'||k==='bxL'?undefined:v instanceof Map?[...v]:v instanceof Set?[...v]:v);return {json,draws};
`)(fixture,tid,mode);
const me=JSON.parse(fixture).user,op=JSON.parse(fixture).teams.find(t=>t.id!==me).id;
for(const tid of [me,op]){const active=play(source,tid,'active',true),legacy=play(before,tid,'active');assert.equal(active.json,legacy.json,'Battery-only controlled full-game result changed for club '+tid);assert.deepEqual(active.draws,legacy.draws,'Battery-only controlled RNG stream changed');const future=play(source,tid,'future'),empty=play(source,tid,'empty');assert.equal(future.json,empty.json,'Unjoined coach changes an actual game for club '+tid);assert.deepEqual(future.draws,empty.draws,'Unjoined coach changes actual-game RNG stream');console.log('PASS full game + complete RNG stream',JSON.stringify({tid,activeDraws:active.draws.length,emptyDraws:empty.draws.length}));}
