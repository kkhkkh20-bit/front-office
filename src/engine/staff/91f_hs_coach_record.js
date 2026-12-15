/* ===== Living world stage 1 (docs/claude/LIVING-WORLD-PLAN.md): HS results open the pro door; alumni coaches =====
   The coach pool (91d) already moves people between pro clubs and schools. What was missing:
   - An HS head coach's reputation never changed with results, so winning schools did not send their coach to the pros.
     Now each winter, a head coach whose school finished in the national top HW_TOP in HW_NEED of the last HW_SPAN official
     seasons he coached (and who has no market card yet) may be listed on the pro coach market (2nd-team roles).
     Every school follows the same rule; AI clubs hire him in the pool listing pass (91d cpRecruit, side stream), the user from the market.
     If a club hires him, his school appoints a successor on a side stream and keeps the old coach as the shadow (c.sh),
     so the old world's winter draws (91_schools schYear1) stay as before.
   - HS stints now carry the best national rank in the coach history (ch entry [y0,y1,'h',school,null,bestRank]).
   - School screen: alumni and former head coaches who coach anywhere now (hwAlumniCoaches).
   Off in world build / HS replay (cpOn). No main R() draws: listing cards and successors use withRng(rngHash(...)). */
const HW_TOP=8, HW_NEED=2, HW_SPAN=3, HW_N=3, HW_P=.6, HW_AGE=58;
/* official seasons this coach led the school (appointed in winter of `since`, so seasons after it) */
function hwSince(S){ const c=S?.coach; return c?(S.hs5CoachSince??c.y0??G.year):G.year; }
function hwRanks(S){ if(!S?.coach)return []; const since=hwSince(S), out=[];
  for(const [y,row] of Object.entries(G.hs5?.years||{})){ if(+y<=since)continue; const i=(row.rank||[]).findIndex(r=>r[0]===S.n); if(i>=0)out.push([+y,i+1,row.rank[i][6]||0]); }
  return out.sort((a,b)=>b[0]-a[0]); }
function hwBest(S){ const L=hwRanks(S); return L.length?Math.min(...L.map(r=>r[1])):null; }
/* results summary for the card text, e.g. "전국 최고 2위 · 상위 8위 3회" */
function hwTxt(S){ const L=hwRanks(S); if(!L.length)return ''; const top=L.filter(r=>r[1]<=HW_TOP).length, ch=sum(L.map(r=>r[2]));
  return `전국 최고 ${Math.min(...L.map(r=>r[1]))}위${top?` · 상위 ${HW_TOP}위 ${top}회`:''}${ch?` · 우승 ${ch}회`:''}`; }
function hwQual(S){ const c=S?.coach; if(!c||c.user||c.tmp||S.fill||(c.sh||c).age>=66||c.age>HW_AGE)return false;
  const last=hs5Years().filter(y=>y<=G.year).slice(0,HW_SPAN), R3=hwRanks(S).filter(r=>last.includes(r[0]));
  return R3.filter(r=>r[1]<=HW_TOP).length>=HW_NEED; }
const hwListed=c=>[...(G.cmarket||[]),...(G.scoutMarket||[])].some(x=>schPerson(x)===c.id);
/* market card for a winning head coach: same shape as schMarketCard's coach card, on a hashed stream */
function hwCard(S){ const c=S.coach, L=hwRanks(S), top=L.filter(r=>r[1]<=HW_TOP).length;
  const x=withRng(rngHash('hwCard',S.n,G.year),()=>{ const x=mkCoach(pick(['fm','fp','fb','fd','rs','rb']));
    const sk=Math.round(clamp(42+c.rep*.3+top*2+N(0,3),35,78)), dv=Math.round(clamp(48+c.rep*.3+top*2+(c.sty==='육성형'?5:0)+N(0,3),35,82));
    for(const k of CDOM[x.role])x.ab[k]=clamp(sk+ri(-3,3),25,85); x.ab.yng=clamp(dv,25,88); coachSync(x); return x; });
  x.id='c'+c.id; x.name=c.name; x.age=c.age; x.hs=S.n; x.hsCoach=c.id; if(c.ob)x.ob=c.ob; x.sal=round5(clamp(60+(Math.max(x.sk,x.dv)-50)*4,45,200));
  try{ cpHsToPro(x,c,S); }catch(e){}
  x.car=`${S.n} 감독 ${Math.max(1,G.year-hwSince(S))}년 · ${hwTxt(S)} · 프로 진출 도전`; x.cpx=1; x.hsWin=G.year; x.cpListed=G.year; delete x.star; return x; }
/* winter (cpYear, after schYear so the legacy schToMarket draws are untouched) */
function hwYear(){ if(!cpOn()||!G.schools||!G.hs5)return 0; let n=0;
  const L=Object.values(G.schools).filter(S=>S.coach&&hwQual(S)&&!hwListed(S.coach)).sort((a,b)=>(hwBest(a)??99)-(hwBest(b)??99)||(a.n<b.n?-1:1));
  for(const S of L){ if(n>=HW_N)break; if(cpU('hwPro',S.coach.id+':'+G.year)>=HW_P)continue;
    const x=hwCard(S); (G.cmarket=G.cmarket||[]).push(x); (G.schOut=G.schOut||[]).push({id:x.id,k:'c',n:S.n}); n++;
    try{ wire('아마',`${S.n} ${S.coach.name} 감독, 프로 코치 후보로 (${hwTxt(S)})`); }catch(e){} }
  return n; }
/* successor when a winning coach's card is hired (91_schools schStaffJoined): the old coach stays as the shadow */
function hwShadow(n,old){ if(!n||!old)return n; const m=old.sh||old; n.sh={age:m.age,rep:m.rep,ob:old.sh?old.sh.ob||null:null}; return n; }
/* who from this school coaches now (pro clubs, managers, HS head coaches, school assistants), plus former head coaches now in the pros */
function hwAlma(c){ if(!c)return null; if(c.ob){ const o=(G.ob||[]).find(x=>x.id===c.ob); if(o?.school)return o.school; } return c.cpSchool||c.s||null; }
function hwAlumniCoaches(n){ const rows=[], seen=new Set(), add=(c,job,k)=>{ const id=String(c.cp||c.ob||c.id); if(seen.has(id))return; seen.add(id); rows.push({nm:c.name||c.nm,job,k}); };
  for(const t of G.teams||[]){ const m=G.mgr?.[t.id]; if(m&&hwAlma(m)===n)add(m,`${tshort(t.id)} 감독`,'p');
    for(const c of Object.values(G.coach?.[t.id]||{}))if(c&&(hwAlma(c)===n||c.hs===n)){ const r=CROLE[c.role]; add(c,`${tshort(t.id)} ${r?(r.g===1?'1군 ':'')+r.l:'코치'}`,c.hs===n&&hwAlma(c)!==n?'f':'p'); } }
  for(const S of Object.values(G.schools||{})){ const c=S.coach; if(c&&(c.alma&&S.n===n||hwAlma(c)===n))add(c,`${S.n} 감독${S.n===n?' (모교)':''}`,'h');
    const a=S.cpAssist; if(a&&a.s===n)add(a,`${S.n} 코치${S.n===n?' (모교)':''}`,'h'); }
  const S0=G.schools?.[n]; for(const v of (Array.isArray(S0?.adv)?S0.adv:[]).slice(0,ALMA_ADV_SHOW))add({id:'v'+v.id,name:v.nm},`야구부 자문 ${v.y}~${v.t!=null&&team(v.t)?` · 전 ${tshort(v.t)} 코치`:''}${v.al?' (모교)':''}`,'v'); /* 64+ retired pro coaches (91g) */
  return rows; }
