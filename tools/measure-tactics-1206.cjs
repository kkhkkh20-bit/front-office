/* Tactics phase 2 (12-06g2) measurement: one club plays a regular season (all league games are simmed, day by day) under
   three tactic plans — aggressive, the manager's own (default) and conservative — from the same seeded world, and the script prints
   what the plan changed: steal attempts, sac bunts, starter innings, reliever use by leverage, pinch hitters/runners, intentional walks,
   closer use in ties, and the infield-in outcome change (grounders through / runner on 3rd held or out at the plate).
   Usage (after `bash build.sh --engine-out dist/engine.js`): node tools/measure-tactics-1206.cjs [seed] [days]
   One engine instance at a time (low-RAM PC). League-wide IBB/game comes from the AI-vs-AI games of the default run. */
const fs=require('node:fs'),path=require('node:path');
const ENGINE=process.env.ENGINE||path.join(__dirname,'..','dist/engine.js');
const SEED=+(process.argv[2]||7), DAYS=+(process.argv[3]||200);
const PLANS={aggressive:{st:2,bu:2,ph:2,pr:2,hook:0,ibb:2,al:2,cl:2},manager:null,conservative:{st:0,bu:0,ph:0,pr:0,hook:2,ibb:0,al:0,cl:0}};
const RUNNER=String.raw`
let value=SEED|0;FO_RNG=()=>{value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
DEMO.on=false; newGame(6); fdStart(); fdAdvance(false); let g0=0; while(G.fd&&!G.fd.done&&g0++<500)fdAdvance(true); G.tut={done:true,step:99};
hireMgr(G.mmarket[0].id,3); G.medSet=true;
const U=G.user; G.day=G.cal.open; G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(U);
if(PLAN)G.gplan={tid:U,mid:G.mgr[U].id,d:G.day,y:G.year,L:{tac:PLAN},ev:{d:G.day,w:0,l:0}};
const st={games:0,sbAtt:0,sh:0,spOuts:0,spN:0,relHi:0,relLo:0,relMid:0,ph:0,pr:0,ibbFor:0,clTie:0,lgIbb:0,lgGames:0,in:{pa:0,gb:0,gbHit:0,r3:0,r3Score:0,r3Out:0},no:{pa:0,gb:0,gbHit:0,r3:0,r3Score:0,r3Out:0},tacN:{}};
const HIT={'1B':1,'2B':1,'3B':1,HR:1};
function scanAlign(g){ /* walk the pbp: pre-PA state from the previous row of the half; runner on 3rd with <2 out, grouped by infield in or not */
  let h=-1,base=[0,0,0],outs=0; for(const r of g.pbp){ if(r[0]!==h){ h=r[0]; base=[0,0,0]; outs=0; }
    if(typeof r[1]==='number'){ if(base[2]&&outs<2&&r[3]!=='BB'&&r[3]!=='HBP'&&r[3]!=='K'){ const G2=(r[21]||'').includes('in')?st.in:st.no; G2.pa++; const t=r[19]&&r[19][2]; if(t==='GB'){ G2.gb++; if(HIT[r[3]])G2.gbHit++;
          const r3=base[2]; G2.r3++; const mv=(r[14]||[]).find(m=>m.id===r3&&m.from===3); if(mv&&mv.result==='out')G2.r3Out++; else if(r[6]>0&&!r[5].includes(r3))G2.r3Score++; } }
      base=r[5]; outs=r[4]; }
    else if(r[1]==='SB'||r[1]==='CS'){ base=r[4]; outs=r[3]; } } }
let d=G.day, pd=d; const end=Math.min(G.cal.end,G.day+DAYS);
for(;d<=end;d++){ const L=G.cal.sched[d]; if(!L||!L.length)continue; recoverAll(d-pd); pd=d; G.day=d; G.entryY=G.year;
  for(const p of Object.values(G.players))if(p.injOut>0)p.injOut--; if((d-G.cal.open)%5===0)for(const t of G.teams)try{ setEntry(t.id); }catch(e){} /* the daily loop's upkeep this harness skips: injury days and the 1st-team entry */
  for(const [h,a] of L){ let g; try{ g=simGame(d,h,a,false); }catch(e){ try{ setEntry(h); setEntry(a); g=simGame(d,h,a,false); }catch(e2){ st.skip=(st.skip||0)+1; continue; } } const me=h===U?'h':a===U?'a':null;
    st.lgGames++; for(const k of ['h','a']){ const s=g.S[k]; for(const id of s.pitchers){ const b=s.box.get(id); st.lgIbb+=b&&b.ibb||0; } }
    scanAlign(g);
    if(me){ const s=g.S[me], o=g.S[me==='h'?'a':'h']; st.games++;
      for(const r of g.pbp)if((r[1]==='SB'||r[1]==='CS')&&!r[5]&&(r[0]%2===(me==='h'?1:0)))st.sbAtt++;
      for(const [id,b] of s.box)if(!s.pitchers.includes(id))st.sh+=b.sh||0;
      const sp=s.box.get(s.pitchers[0]); if(sp){ st.spOuts+=sp.outs; st.spN++; }
      for(const id of s.pitchers.slice(1)){ const e=s.entry[id]; if(e==null)continue; const a=Math.abs(e); if(a<=1)st.relHi++; else if(a>=4)st.relLo++; else st.relMid++; }
      st.ph+=s.phN||0; st.pr+=s.prN||0; for(const id of s.pitchers){ const b=s.box.get(id); st.ibbFor+=b&&b.ibb||0; }
      for(const k in (s.tacN||{}))st.tacN[k]=(st.tacN[k]||0)+s.tacN[k]; st.clTie+=(s.tacN&&s.tacN.cl)||0; }
    applyGame(d,h,a,g,false); } }
return st;`;
const f1=(a,b)=>b?(a/b).toFixed(2):'-', pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'-';
const out={};
for(const [name,plan] of Object.entries(PLANS)){ const t=Date.now(); const src=fs.readFileSync(ENGINE,'utf8');
  out[name]=new Function('SEED','PLAN','DAYS',src+RUNNER)(SEED,plan,DAYS); console.error(`${name}: ${out[name].games} games (${((Date.now()-t)/1000).toFixed(0)}s)`); }
const rows=[['games','games',s=>s.games],['SB attempts / game','',s=>f1(s.sbAtt,s.games)],['sac bunts / game','',s=>f1(s.sh,s.games)],['starter IP / start','',s=>f1(s.spOuts/3,s.spN)],
  ['relief entries |lead|<=1 / game','',s=>f1(s.relHi,s.games)],['relief entries |lead| 2-3 / game','',s=>f1(s.relMid,s.games)],['relief entries |lead|>=4 / game','',s=>f1(s.relLo,s.games)],
  ['pinch hitters / game','',s=>f1(s.ph,s.games)],['pinch runners / game','',s=>f1(s.pr,s.games)],['IBB issued / game (club)','',s=>f1(s.ibbFor,s.games)],['closer in tie games (season)','',s=>s.clTie],
  ['league IBB / game (both teams)','',s=>f1(s.lgIbb,s.lgGames)],
  ['R3<2out GB: hit rate, infield in','',s=>pct(s.in.gbHit,s.in.gb)+' (n '+s.in.gb+')'],['R3<2out GB: hit rate, normal','',s=>pct(s.no.gbHit,s.no.gb)+' (n '+s.no.gb+')'],
  ['R3<2out GB: runner scores, infield in','',s=>pct(s.in.r3Score,s.in.r3)],['R3<2out GB: runner scores, normal','',s=>pct(s.no.r3Score,s.no.r3)],
  ['R3<2out GB: runner out at home, infield in','',s=>pct(s.in.r3Out,s.in.r3)],['R3<2out GB: runner out at home, normal','',s=>pct(s.no.r3Out,s.no.r3)],
  ['tactic fires (club, season)','',s=>JSON.stringify(s.tacN)],['games skipped (roster)','',s=>s.skip||0]];
console.log(`tactics measurement · seed ${SEED} · ${DAYS} days from opening · club = user club, all league games simmed`);
console.log(['metric',...Object.keys(PLANS)].join(' | '));
for(const [l,,f] of rows)console.log([l,...Object.keys(PLANS).map(k=>f(out[k]))].join(' | '));
