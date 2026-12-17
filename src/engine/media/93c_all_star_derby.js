/* ===== All-star hub support (cafe 12-02 "올스타전을 좀 더 재미있게 관전") =====
   - Home Run Derby v2: 8 roster batters by season HR (ties: power, id; 4 or 2 when fewer can play), seeded bracket 1-8 4-5 2-7 3-6, 7 outs per batter per round.
     Every batter-round draws from its own seed withRng(rngHash('hrd',y,round,id)): the main R() stream never moves and the same save gives the same derby.
     HR chance comes from power (main), contact and season HR; distance (m) from power. Ties: 3-swing swing-offs (up to 5), then the round's longest ball, then seed.
     Stored A.hrd={v:2,L:[[id,name,team,first round,final|null,semi|null,season HR,longest]],w,rd:[[duel...]...],far:[id,m]}. Old saves keep the v1 shape (4 batters).
   - All-star game record for the broadcast: the same simGame result as A.game, kept as a normal game record (A.game.rec, this year only) with season lines as "pre".
   - Fan-vote rank on each roster row (fr, fv): same score as the interim boards (asgVoteBoard), final count. Read-only and RNG-free. */
const HRD_OUTS=7;
function hrdSeasonHr(p,y){ const h=seasonTotal(p,y,'1군'); return h?h.hr||0:0; }
function hrdPick(A,d=G.day){ if(!A||!A.teams)return []; const y=A.y, seen=new Set();
  const U=Object.values(A.teams).flat().filter(x=>!x.isP).map(x=>G.players[x.id]).filter(p=>p&&!seen.has(p.id)&&seen.add(p.id)&&asgCanPlay(p,null,d,y));
  U.sort((a,b)=>hrdSeasonHr(b,y)-hrdSeasonHr(a,y)||((b.r&&b.r.pow)||0)-((a.r&&a.r.pow)||0)||a.id-b.id);
  return U.slice(0,U.length>=8?8:U.length>=4?4:U.length>=2?2:0); }
function hrdRate(p,hr){ const r=p.r||{}; return clamp(.28+((r.pow||50)-50)*.012+((r.con||50)-50)*.003+Math.min(hr||0,50)*.003,.1,.62); }
function hrdDist(p){ const pw=(p.r&&p.r.pow)||50; return Math.round(clamp(108+(pw-50)*.4+R()*20+(R()<.1?R()*10:0),95,160)); }
/* one batter's turn: [home runs, longest m] */
function hrdBat(p,y,rd,hr){ return withRng(rngHash('hrd',y,rd,p.id)|0,()=>{ const pr=hrdRate(p,hr); let n=0,o=0,far=0; while(o<HRD_OUTS){ if(R()<pr){ n++; const m=hrdDist(p); if(m>far)far=m; } else o++; } return [n,far]; }); }
function hrdSwings(p,y,key,hr){ return withRng(rngHash('hrd',y,key,p.id)|0,()=>{ const pr=hrdRate(p,hr); let n=0; for(let i=0;i<3;i++)if(R()<pr)n++; return n; }); }
/* duel row: [aId,aHR,aFar,bId,bHR,bFar,winnerId,swing-offs,aSO,bSO] */
function hrdDuel(a,b,y,r){ const x=hrdBat(a.p,y,r,a.hr), z=hrdBat(b.p,y,r,b.hr); let w=x[0]>z[0]?a:z[0]>x[0]?b:null, so=0, sa=0, sb=0;
  while(!w&&so<5){ so++; const i=hrdSwings(a.p,y,r+'s'+so,a.hr), j=hrdSwings(b.p,y,r+'s'+so,b.hr); sa+=i; sb+=j; if(i!==j)w=i>j?a:b; }
  if(!w)w=x[1]!==z[1]?(x[1]>z[1]?a:b):(a.seed<b.seed?a:b);
  return {w,row:[a.p.id,x[0],x[1],b.p.id,z[0],z[1],w.p.id,so,sa,sb]}; }
function hrdRun(A,d=G.day){ const y=A.y, P=hrdPick(A,d); if(P.length<2)return null; const S=P.map((p,i)=>({p,hr:hrdSeasonHr(p,y),seed:i+1}));
  let cur=(P.length===8?[0,7,3,4,1,6,2,5]:P.length===4?[0,3,1,2]:[0,1]).map(i=>S[i]); const rd=[], cnt={}, far={};
  for(let r=1;cur.length>1;r++){ const next=[], row=[]; for(let i=0;i<cur.length;i+=2){ const D=hrdDuel(cur[i],cur[i+1],y,r); row.push(D.row); next.push(D.w); for(const [id,n,m] of [[D.row[0],D.row[1],D.row[2]],[D.row[3],D.row[4],D.row[5]]]){ (cnt[id]=cnt[id]||[])[r-1]=n; far[id]=Math.max(far[id]||0,m); } } rd.push(row); cur=next; }
  const R0=rd.length, at=(id,i)=>{ const c=cnt[id]||[]; return c[i]??null; };
  const L=S.map(s=>[s.p.id,s.p.name,s.p.team,at(s.p.id,0),R0>1?at(s.p.id,R0-1):null,R0>2?at(s.p.id,1):null,s.hr,far[s.p.id]||0]);
  const top=[...L].sort((a,b)=>b[7]-a[7]||a[0]-b[0])[0];
  return {v:2,L,w:cur[0].p.id,rd,far:top&&top[7]?[top[0],top[7]]:null}; }
function hrdNewsBody(H){ const nm=id=>{ const x=H.L.find(x=>x[0]===id); return x?`${x[1]}(${tshort(x[2])})`:''; }, w=H.L.find(x=>x[0]===H.w);
  if(H.v!==2)return `${tshort(w[2])} ${w[1]}이(가) 결승에서 ${w[4]}개를 넘겨 홈런 더비 정상에 올랐습니다.\n${H.L.map(x=>`${x[1]}(${tshort(x[2])}) 예선 ${x[3]}개${x[4]!=null?` · 결승 ${x[4]}개`:''}`).join('\n')}`;
  const f=H.rd[H.rd.length-1][0], wa=f[6]===f[0], mine=wa?f[1]:f[4], other=wa?f[4]:f[1], opp=wa?f[3]:f[0];
  const so=f[7]>0?[wa?f[8]:f[9],wa?f[9]:f[8]]:null; /* QC 12-18: a tied final is decided by the stored swing-off (then the longest ball) */
  const how=so?`결승 ${mine}-${other}, 스윙오프 ${so[0]}-${so[1]}${so[0]===so[1]?'에서도 비긴 뒤 최장 비거리로':'로'} ${nm(opp)}를 꺾고`:mine===other?`결승 ${mine}-${other}에서 최장 비거리로 ${nm(opp)}를 꺾고`:`결승에서 ${mine}개를 넘겨 ${nm(opp)}(${other}개)를 꺾고`;
  return `${nm(H.w)}이(가) ${how} 홈런 더비 정상에 올랐습니다.${H.far?`\n최장 비거리 ${H.far[1]}m · ${nm(H.far[0])}`:''}\n참가: ${H.L.map(x=>`${x[1]}(${x[6]}홈런)`).join(', ')}`; }
/* winner's award line (shown on the player card awards list); same rule for every club */
function hrdAward(A){ const H=A&&A.hrd, p=H&&G.players[H.w]; if(!p)return; const lab=`${A.y} 홈런 더비 우승`; if(!(p.aw||[]).includes(lab))addAward(p,lab); }
/* all-star game as a broadcastable record: gSeq untouched, no bench-clearing incidents, season lines (not game-adjusted) as pre */
function asgRecOf(g,d,y){ const s0=G.gSeq; let rec; try{ rec=gameRecord(d,'asg:나눔','asg:드림',g,'올스타전'); }finally{ G.gSeq=s0; }
  rec.gid=8e8+y; rec.incidents=[]; rec.asg=y;
  for(const sd of ['h','a'])for(const [k,K] of [['bat',PRE_B],['pit',PRE_P]])for(const r of rec.box[sd][k]||[]){ const p=G.players[r.id], t=p&&seasonTotal(p,y,'1군'); if(t)r.pre=K.map(q=>t[q]||0); else delete r.pre; }
  try{ rec.pg=pgSum(rec,true); }catch(e){}
  return rec; }
/* fan-vote rank within each side and position group (pool slot, like the interim boards; same score, full count). Only fills rows that have none. */
function asgFanRank(A,pool){ if(!A||!A.teams||!pool)return; for(const side of ASG_SIDES){ const V=pool.filter(x=>allStarSide(x.p.team)===side).map(x=>[x.p.id,Math.round(Math.max(.2,x.score)*90000+clamp(x.p.pop||0,0,100)*700),x.slot]).sort((a,b)=>b[1]-a[1]||a[0]-b[0]), n={};
  const at=new Map(V.map(x=>[x[0],[n[x[2]]=(n[x[2]]||0)+1,x[1],x[2]]])); for(const x of A.teams[side]||[])if(x.fr==null&&at.has(x.id)){ const [r,v,k]=at.get(x.id); x.fr=r; x.fv=v; x.fk=k; } } }
/* event-day notice: the one mail that stops the calendar (own stop category 'asg'; easy mode and the stop settings apply) */
function asgNoteMail(A,body){ const acts=[{l:'올스타 화면',a:'asgHub',v:String(A.y)}]; if(A.game&&A.game.rec)acts.push({l:'올스타전 중계',a:'asgWatch',v:String(A.y)});
  const m=note('일정',body); if(!m||!m.id)return m; /* same note() as before (unemployed/away: no mail); then the hub buttons and the stop */
  m.acts=acts; m.cat='asg'; m.imp=true; m.ctx=mailContext(m.subj,acts); if(stopOn(m)&&!(G.stops||[]).includes(m))(G.stops=G.stops||[]).push(m); return m; }
