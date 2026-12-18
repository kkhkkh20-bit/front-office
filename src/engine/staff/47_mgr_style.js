/* ===== 감독 유형: 공격 작전(스몰볼·빅볼), 수비 중시·타격 중시, 투수 운용, 투수 관리, 기조 =====
   수비 중시 감독은 수비가 좋은 선수를 주전으로 쓰고, 8회 이후 근소하게 앞서면 수비 강화 교체를 한다.
   타격 중시 감독은 수비가 약해도 잘 치는 선수를 쓴다. 야수 수비력은 경기에서 인플레이 타구 안타 확률과 실책에 반영된다 */
const DEF0=53;
const DEFW={C:.8,SS:1.4,'2B':1.1,CF:1.3,'3B':1,RF:.8,LF:.7,'1B':.5};
function teamDefV(ln){ let s=0,w=0; for(const pos in DEFW){ const p=ln[pos]; if(!p)continue; s+=fieldV(p,pos)*DEFW[pos]; w+=DEFW[pos]; } return w?s/w:DEF0; }
function sideDefV(fs){ const ln={}; for(const p of fs.order){ const k=fs.posOf[p.id]; if(k&&k!=='DH')ln[k]=p; } return teamDefV(ln); }
function mgrDefW(tid){ const m=tid!=null?mgrFx(tid):null; if(!m||m.interim)return .38; mgrAttr(m); return clamp(.38+(m.dfn-50)*.005,.2,.6); }
/* 12-17 대수비 (cafe 커브샷: a bench infielder listing 3B sat while an outfielder went to 3B; fielders already in never moved).
   Eligibility class at a spot: 0 = primary or listed secondary (proficiency 50+; ranked by defAt, which carries the proficiency penalty),
   2 = same group as the fielding model's posRaw sees it (2B/SS/3B among themselves, OF among themselves, anyone at 1B), 3 = out of group (emergency only; defAt carries the full posRaw penalty).
   A sub may come in at another spot while one or two fielders slide along a chain into the vacated one (e.g. SS -> 3B, sub at SS);
   a chain must beat the direct swap by 2 defAt points per moved fielder. C and DH never move (the DH stays). No RNG; every club
   uses the same code (user side when the manager makes the call); off while the start world is built (new-game world unchanged). */
const DFX_GRP={'1B':'1B','2B':'IF','3B':'IF',SS:'IF',LF:'OF',CF:'OF',RF:'OF'}, DFX_MV=2, DFX_FIT=.001;
const dfxOn=()=>!(WORLD_BUILD>0)&&!(typeof WORLD_WINTER!=='undefined'&&WORLD_WINTER>0);
function dfxCls(p,pos){ if(!DFX_GRP[pos]||p.pos===pos||(pexpOf(p)[pos]||0)>=50)return 0; return pos==='1B'||DFX_GRP[p.pos]===DFX_GRP[pos]?2:3; }
/* best way to bring q in for p (q===p: p himself changes spot). {p,q,at,mv:[[r,from,to]],gain,cls,sc}; gain = change of summed defAt on the field */
function dfxPlan(fs,p,q,D,maxCls,minSc=-Infinity){ const pos=fs.posOf[p.id], d=(x,k)=>{ const key=x.id+'|'+k; let v=D.get(key); if(v==null)D.set(key,v=defAt(x,k)); return v; };
  if(!DFX_GRP[pos]){ if(q===p)return null; const g=pos==='DH'?0:d(q,pos)-d(p,pos); return g>=minSc?{p,q,at:pos,mv:[],gain:g,cls:0,sc:g}:null; }
  const hold={}; for(const r of fs.order){ const k=fs.posOf[r.id]; if(r!==p&&DFX_GRP[k])hold[k]=r; } let best=null;
  const consider=(at,mv)=>{ let cls=dfxCls(q,at), gain=d(q,at)-d(p,pos); for(const [r,f,t] of mv){ const c=dfxCls(r,t); if(c>2)return; cls=Math.max(cls,c); gain+=d(r,t)-d(r,f); }
    const sc=gain-2*(mv.length+(q===p?1:0)); if(cls>maxCls||sc<minSc)return; if(!best||cls<best.cls||(cls===best.cls&&sc>best.sc))best={p,q,at,mv,gain,cls,sc}; };
  if(q!==p)consider(pos,[]);
  for(const X in hold){ const r=hold[X]; consider(X,[[r,X,pos]]); if(DFX_MV>=2&&q!==p)for(const Y in hold){ if(Y!==X)consider(X,[[r,X,Y],[hold[Y],Y,pos]]); } }
  return best; }
const dfxBetter=(a,b)=>!!a&&(!b||a.cls<b.cls||(a.cls===b.cls&&a.sc>b.sc));
/* set the planned spots (the lineup slot swap is done by the caller); returns the position-change text */
function dfxSet(fs,pl){ for(const [r,,t] of pl.mv)fs.posOf[r.id]=t; fs.posOf[pl.q.id]=pl.at; return pl.mv.map(([r,f,t])=>`${r.name} ${POSK[f]} → ${POSK[t]}`).join(', '); }
function dfxSwap(fs,pl){ const {p,q}=pl, i=fs.order.indexOf(p); (fs.outI=fs.outI||{})[p.id]=i; (fs.subIn=fs.subIn||{})[q.id]=i; fs.order[i]=q; fs.out.push(p); fs.bench.splice(fs.bench.indexOf(q),1); fs.box.set(q.id,bz());
  const t=dfxSet(fs,pl); return `${p.name} → ${q.name}(${POSS[pl.at]||pl.at})${t?', '+t:''}`; }
const dfxFree=fs=>q=>!q.isP&&healthy(q)&&!fs.order.includes(q)&&!fs.out.includes(q)&&!(isC(q)&&fs.bench.filter(x=>isC(x)&&healthy(x)&&!fs.order.includes(x)&&!fs.out.includes(x)).length<=1);
/* a pinch hitter/runner left at a spot of another group (e.g. an outfielder running for the 3B) is fixed when his side takes the field:
   a bench glove comes in for him or fielders slide, whichever ranks best; only when it lowers his class */
function dfxFollow(fs){ const ids=Object.keys(fs.pinch||{}); delete fs.pinch; const out=[], D=new Map(), ok=dfxFree(fs);
  for(const id of ids){ const n=fs.order.find(x=>String(x.id)===id); if(!n)continue; const pos=fs.posOf[n.id]; if(!DFX_GRP[pos])continue; const c0=dfxCls(n,pos); if(c0<2)continue;
    let best=null; const self=dfxPlan(fs,n,n,D,c0-1,DFX_FIT); if(dfxBetter(self,best))best=self; /* 12-18 QC: only when the summed fit (defAt) really improves, not for a lower class alone (a 52 outfielder at SS was swapped for a 29 listed SS) */
    for(const q of fs.bench){ if(!ok(q))continue; const pl=dfxPlan(fs,n,q,D,c0-1,DFX_FIT); if(dfxBetter(pl,best))best=pl; }
    if(!best)continue; if(best.q!==n){ out.push(dfxSwap(fs,best)); continue; } const t=dfxSet(fs,best); out.push(`${n.name} ${POSK[pos]} → ${POSK[best.at]}${t?', '+t:''}`); }
  if(out.length){ fs.defv=sideDefV(fs); sideTraits(fs); } return out.join(', '); }
/* 8회 이후 1~3점 앞설 때 수비 강화 교체 */
/* 12-18 QC: the caller marks fs.dsub only after a real swap. The manager's yes/no is one main R() draw (as before): a no marks fs.dsub here, a yes with no fit candidate keeps fs.dsubY and the next half-inning looks again without a new draw. While the start world is built (dfxOn off) the old one-look rule stays. */
function defSub(fs){ const m=mgrFx(fs.tid); if(!m||m.interim){ fs.dsub=1; return ''; } mgrAttr(m); if(!fs.dsubY){ if(R()>=(m.dfn-45)/40){ fs.dsub=1; return ''; } fs.dsubY=1; } if(!dfxOn())fs.dsub=1;
  const need=m.dfn>=70?5:7, maxN=m.dfn>=70?2:1; const out=[];
  if(dfxOn()){ const D=new Map(), ok=dfxFree(fs), fresh=new Set(); /* a man who just came in is not replaced again */ for(let k=0;k<maxN;k++){ let best=null;
    for(const p of fs.order){ const pos=fs.posOf[p.id]; if(!pos||pos==='DH'||pos==='C')continue; for(const q of fs.bench){ if(!ok(q))continue; if(fresh.has(p))continue; const pl=dfxPlan(fs,p,q,D,2,need); if(dfxBetter(pl,best))best=pl; } }
    if(!best)break; out.push(dfxSwap(fs,best)); fresh.add(best.q); }
    if(out.length){ fs.defv=sideDefV(fs); sideTraits(fs); } return out.join(', '); }
  for(let k=0;k<maxN;k++){ let best=null;
    for(const p of fs.order){ const pos=fs.posOf[p.id]; if(!pos||pos==='DH'||pos==='C')continue;
      for(const q of fs.bench){ if(!healthy(q)||fs.order.includes(q)||fs.out.includes(q)||(isC(q)&&fs.bench.filter(x=>isC(x)&&healthy(x)&&!fs.order.includes(x)&&!fs.out.includes(x)).length<=1))continue; /* 하나뿐인 백업 포수는 대수비로 쓰지 않는다(검수 11-09zh) */ const g=defAt(q,pos)-defAt(p,pos); if(g>=need&&(!best||g>best.g))best={p,q,pos,g}; } }
    if(!best)break; const i=fs.order.indexOf(best.p); (fs.outI=fs.outI||{})[best.p.id]=i; (fs.subIn=fs.subIn||{})[best.q.id]=i; fs.order[i]=best.q; fs.posOf[best.q.id]=best.pos; fs.out.push(best.p); fs.bench.splice(fs.bench.indexOf(best.q),1); fs.box.set(best.q.id,bz());
    out.push(`${best.p.name} → ${best.q.name}(${POSS[best.pos]||best.pos})`); }
  if(out.length){ fs.defv=sideDefV(fs); sideTraits(fs); } return out.join(', '); }
/* 크게 벌어진 경기(7회 이후 7점 차 이상): 주전을 빼고 벤치 선수를 넣는다. 휴식 성향이 큰 감독일수록 많이 바꾼다(커뮤니티 11-12: 시즌 초반 벤치 출전이 거의 없다) */
function blowSub(fs){ const m=mgrFx(fs.tid); const re=!m||m.interim?50:mgrRestEff(m); const maxN=re>=70?3:re>=50?2:1; const out=[]; const D=new Map();
  const freeC=()=>fs.bench.filter(x=>isC(x)&&healthy(x)&&!fs.order.includes(x)&&!fs.out.includes(x)).length;
  for(let k=0;k<maxN;k++){ let best=null;
    for(const p of fs.order){ const pos=fs.posOf[p.id]; if(!pos||pos==='C'||(fs.subIn&&fs.subIn[p.id]!=null))continue;
      for(const q of fs.bench){ if(q.isP||!healthy(q)||fs.order.includes(q)||fs.out.includes(q)||(isC(q)&&freeC()<=1))continue; const pl=pos!=='DH'&&dfxOn()?dfxPlan(fs,p,q,D,2,-12):null; /* 12-17 대수비: the bench man plays a spot he can cover, fielders may slide */ if(pos!=='DH'&&(dfxOn()?!pl:defAt(q,pos)<defAt(p,pos)-12))continue;
        const sc=(p.fat||0)+(p.age>=32?6:0)+(ovr(q)-ovr(p))*.2+(debutOn()&&(debutDue(q)||q.age<=24&&youthOn(fs.tid))?8:0); /* 확대 엔트리 첫 1군 기회·순위가 정해진 구단의 유망주(03_depth youthOn): 크게 앞선 경기에 먼저 낸다 */ if(!best||sc>best.sc)best={p,q,pos,sc,pl}; } }
    if(!best)break; if(best.pl){ out.push(dfxSwap(fs,best.pl)); continue; } const i=fs.order.indexOf(best.p); (fs.outI=fs.outI||{})[best.p.id]=i; (fs.subIn=fs.subIn||{})[best.q.id]=i; fs.order[i]=best.q; fs.posOf[best.q.id]=best.pos; fs.out.push(best.p); fs.bench.splice(fs.bench.indexOf(best.q),1); fs.box.set(best.q.id,bz());
    out.push(`${best.p.name} → ${best.q.name}(${POSS[best.pos]||best.pos})`); }
  if(out.length){ fs.defv=sideDefV(fs); sideTraits(fs); } return out.join(', '); }
/* 대타(카페 11-23 지뇽이: 대타가 없다. 그날 무안타 타자에게 대타를 더 내 주면 좋겠다). 7회부터 4점 차 이내, 지금 타자가 그날 2타수 이상 무안타이고
   벤치에 공격력이 확실히 나은 야수가 있으면 그 타석부터 바꾼다(그 자리 수비를 크게 못 하면 지명타자 자리만). 포수는 바꾸지 않고, 마지막 백업 포수는 쓰지 않는다. 한 경기 두 번까지.
   감독 작전 성향(small)이 높을수록 더 자주. 난수 없음(경기 상태로만), 모든 구단 같은 규칙, 세계 만들기 중·퓨처스 제외 */
function phSub(bs,inn,lead,pit){ const tl=gpLevel(bs,'ph'), policy=gpSitAction(bs,'ph'), youth=policy==='young';
  if(policy==='ban')return ''; /* 12-06g2 plan level: 0 from the 7th, 2 a game, a clearer upgrade / 2 from the 5th, 4 a game, a smaller one */ if(WORLD_BUILD>0||bs.farm||inn<[7,6,5][tl]||!youth&&(lead<-4||lead>3)||(bs.phN||0)>=[2,3,4][tl])return ''; const i=bs.idx%bs.order.length, p=bs.order[i], pos=bs.posOf[p.id]; if(!pos||pos==='C'||(bs.subIn&&bs.subIn[p.id]!=null))return '';
  /* engine audit 11-30: 대타가 경기당 0.15명(실제 0.5~1). 6회부터, 경기당 3명까지, 무안타 타자뿐 아니라 투수와 손이 불리한 타자(좌타 vs 좌투, 우타 vs 우투)도 손이 유리한 벤치 타자로(조금 덜 나아도) */
  const x=bs.box.get(p.id), th=pit&&pit.th, bad=h=>h&&h!=='양'&&h===th, plat=!!(th&&inn>=7&&Math.abs(lead)<=2&&bad(p.bt)); const late=inn>=8&&Math.abs(lead)<=2; if(!x||(!plat&&(x.ab<2||(x.h>0&&!late&&!youth))))return ''; const m=mgrFx(bs.tid); const sm=!m||m.interim?50:(mgrAttr(m),m.small??50); const nb=Math.max(2,6-(sm-50)/10), need=(tl===2?Math.min(nb,4)-1:tl===0?nb+3:nb)-(plat&&tl>0?3:0)-(late?1:0); /* 12-06g2: aggressive = any clear upgrade (+3 or more), whatever the manager's style; restrained = no platoon swaps, a much clearer upgrade */ /* 재측정 11-30: 그래도 경기당 0.2명 → 8회 이후 2점 차 이내면 안타를 친 약한 타자도 더 나은 벤치 타자로, 기준 1 낮춤 */
  const freeC=()=>bs.bench.filter(x=>isC(x)&&healthy(x)&&!bs.order.includes(x)&&!bs.out.includes(x)).length; let best=null;
  const dI=bs.php?bs.php[th==='좌'?'L':'R']:null; let des=null, prospect=null; /* 12-07 plan: the designated first pinch hitter goes in when he is close to the manager's bar (3 lower) */
  for(const q of bs.bench){ if(q.isP||!healthy(q)||bs.order.includes(q)||bs.out.includes(q)||(isC(q)&&freeC()<=1))continue; if(pos!=='DH'&&defAt(q,pos)<defAt(p,pos)-15)continue; if(plat&&bad(q.bt))continue; const g=offV(q)-offV(p); if(dI!=null&&q.id===dI&&g>=need-3)des={q,g}; if(g>=need&&(!best||g>best.g))best={q,g};
    /* A young player still needs a viable position and a competitive bat.
       In a close game require the ordinary upgrade. */
    if(youth&&q.age<=24&&g>=(Math.abs(lead)<=2?need:-5)&&(!prospect||g>prospect.g))prospect={q,g}; }
  if(prospect)best=prospect;
  if(youth&&(lead<-4||lead>3)&&!prospect&&!des)return '';
  if(des)best=des; bs.phDes=des?des.q:null;
  if(!best)return ''; const q=best.q; (bs.outI=bs.outI||{})[p.id]=i; (bs.subIn=bs.subIn||{})[q.id]=i; bs.order[i]=q; bs.posOf[q.id]=pos; bs.out.push(p); bs.bench.splice(bs.bench.indexOf(q),1); bs.box.set(q.id,bz()); bs.phN=(bs.phN||0)+1; if(DFX_GRP[pos]&&dfxOn())(bs.pinch=bs.pinch||{})[q.id]=1;
  bs.defv=sideDefV(bs); sideTraits(bs); return `${p.name} → ${q.name}(${POSS[pos]||pos})`; }
/* 대주자(카페 11-24 뚜땅·구단주: 주력이 빠른 대주자 요원이 쓰이면 좋겠다). 7회부터 동점·역전 주자가 걸린 접전(1점 앞섬~2점 뒤짐)에서
   2루(먼저)·1루의 느린 주자(주력 46 미만)를 벤치의 빠른 야수(55 이상, 12 이상 빠름)로 바꾼다. 그 자리 수비를 크게 못 하면(지명타자 제외) 쓰지 않고,
   포수 주자는 바꾸지 않으며 마지막 백업 포수는 쓰지 않는다. 한 경기 두 번까지, 감독 작전 성향(small)에 따라 쓰는 빈도가 다르다: 스몰볼 감독은 거의 늘(주력 차 10부터), 보통 감독은 절반쯤, 빅볼 감독은 드물게(따로 정한 해시 굴림).
   난수 없음(경기 상태로만), 모든 구단 같은 규칙, 세계 만들기 중·퓨처스 제외. 결정만 돌려주고 베이스·책임 주자 교체는 경기 쪽(06_game)에서 한다 */
function prSub(bs,inn,lead,base){ const tl=gpLevel(bs,'pr'); if(gpSitAction(bs,'pr')==='ban')return null; /* 12-06g2 plan level: 0 from the 7th, once, slower runners only, half as often / 2 up to three times, more runners, more often */ if(WORLD_BUILD>0||bs.farm||inn<[7,6,6][tl]||lead<-3||lead>2||(bs.prN||0)>=[1,2,3][tl])return null; /* engine audit 11-30: 6회부터, -3~+2점 */
  const m=mgrFx(bs.tid); const sm=!m||m.interim?50:(mgrAttr(m),m.small??50); const gap=sm>=65?10:12;
  const freeC=()=>bs.bench.filter(x=>isC(x)&&healthy(x)&&!bs.order.includes(x)&&!bs.out.includes(x)).length;
  let miss2=0; for(const k of [1,0]){ const p=base[k]; if(!p||!p.r||(p.r.spd??50)>=[45,48,56][tl])continue; const i=bs.order.indexOf(p); if(i<0)continue; const pos=bs.posOf[p.id]; if(!pos||pos==='C')continue;
    let best=null; const gp2=tl===2?6:tl===0?gap+4:gap; for(const q of bs.bench){ if(q.isP||!healthy(q)||bs.order.includes(q)||bs.out.includes(q)||(isC(q)&&freeC()<=1)||!q.r)continue; const s=q.r.spd??0; if(s<(tl===2?50:55)||s-p.r.spd<gp2)continue;
      if(pos!=='DH'&&defAt(q,pos)<defAt(p,pos)-15)continue; if(!best||s>best.r.spd)best=q; }
    if(!best)continue; { const u=specU(miss2?'pr1218':'pr1124',[G.day,bs.tid,inn,p.id,best.id].join(':')); if(u>=clamp(clamp(.55+(sm-50)/60,.08,1)*[.5,1,1.5][tl],.04,1)){ if(k===1){ miss2=1; continue; } return null; } } /* 12-18 QC: a 2nd-base no still looks at 1st, on its own hashed roll */ /* manager style: small-ball managers almost always send the runner, big-ball managers rarely (separate hashed roll, no main RNG) */ const q=best; (bs.outI=bs.outI||{})[p.id]=i; (bs.subIn=bs.subIn||{})[q.id]=i; bs.order[i]=q; bs.posOf[q.id]=pos; bs.out.push(p); bs.bench.splice(bs.bench.indexOf(q),1); bs.box.set(q.id,bz()); bs.prN=(bs.prN||0)+1; if(DFX_GRP[pos]&&dfxOn())(bs.pinch=bs.pinch||{})[q.id]=1;
    bs.defv=sideDefV(bs); sideTraits(bs); return {k,p,q}; }
  return null; }
/* 비슷한 백업과 나눠 쓰기(카페 11-23 지뇽이: 같은 자리에 비슷한 선수가 있어도 주전만 쓰고, 휴식 지시를 해도 로테이션을 안 돌린다).
   그 자리에 주전과 3점 안쪽(posScore)인 백업이 있으면 체력과 별개로 가끔 쉬게 한다: 기본 8%, 휴식 중시 감독·단장 휴식 지시(mgrRestEff 70 이상)면 13% 안팎.
   주 난수와 따로 정해진 난수(그날·선수별 고정), 가을야구·세계 만들기 중 제외, 모든 구단 같은 규칙 */
function platRest(tid,day,p,pos,bench,rest,re,ps){ if(WORLD_BUILD>0||ps||!p||!pos)return false; const fm=x=>posScore(x,pos)+mgrForm(tid,x)*.7, sp=fm(p); let best=-1e9; /* 12-05: same season form the lineup used (mgrForm), so a regular benched by form is not seen as a near-equal backup */
  for(const q of bench){ if(!q||q.isP||rest.has(q.id)||!healthy(q))continue; if(pos==='C'&&!isC(q))continue; if(pos!=='C'&&isC(q)&&bench.filter(isC).length<=1)continue; const v=fm(q); if(v>best)best=v; }
  if(best<sp-3)return false; const ch=clamp(.08+(re-50)/400,.04,.2)*(lnNewOn()?restFatW(p.fat):1); /* 12-04: a fresh regular rarely sits for a near-equal backup (47b restFatW); spring games unchanged. 12-05: floor .2 -> .1 (restFatW's own floor): the bench-shape fix (03_depth entryShapeFix) puts more near-equal backups on 1군 benches, and a fresh regular sat 2.4% of games */ return withRng(rngHash('plat1123',tid,day,p.id),R)<ch; }
/* 유형 이름: 성향 조합으로 한 줄 요약 */
const MTYPE={combo_d:['수비·작전 야구형','수비가 좋은 선수를 쓰고 번트·도루로 한 점을 짜냅니다. 앞서면 수비를 굳힙니다.'],combo_o:['공격 야구형','수비가 약해도 잘 치는 선수를 씁니다. 번트 없이 장타로 이깁니다.'],
  pen_all:['불펜 총력형','선발을 일찍 내리고 필승조를 연투·멀티이닝으로 쏟아붓습니다. 투수 부상 위험이 큽니다.'],sp_care:['선발 관리형','선발에게 긴 이닝을 맡기고 불펜 연투를 피합니다.'],
  youth:['육성형','젊은 선수에게 기회를 줍니다. 당장 성적보다 성장을 봅니다.'],dfn:['수비 중시형','수비가 좋은 선수를 주전으로 쓰고, 근소하게 앞서면 수비 강화 교체를 합니다.'],bat:['타격 중시형','수비보다 타격을 보고 주전을 정합니다.'],
  small:['스몰볼형','번트·도루로 한 점씩 쌓습니다.'],big:['빅볼형','번트를 거의 대지 않고 최고 타자를 2번에 두며 장타로 승부합니다.'],gamble:['승부사형','이길 경기는 투수를 무리해서라도 잡습니다.'],care:['투수 보호형','투구 수와 연투를 엄격히 관리합니다.'],bal:['균형형','특정 방식에 치우치지 않습니다.']};
/* 가장 두드러진 성향 조합으로 유형을 정한다 */
const _mtC=new WeakMap(); /* 성능: 기용 점수마다 불려 같은 감독 유형을 매번 다시 골랐다. 성향 값이 그대로면 같은 답(새 객체로 돌려 호출한 쪽이 고쳐도 안전) */
function mgrType(m){ if(!m)return {n:'-',d:''}; mgrAttr(m); const ck=m.small+','+m.dfn+','+m.pen+','+m.arm+','+m.youth, c0=_mtC.get(m); if(c0&&c0.ck===ck)return {k:c0.k,n:c0.n,d:c0.d}; const r=mgrType0(m); _mtC.set(m,{ck,...r}); return r; }
function mgrType0(m){ const s=(m.small-50)*.8, d=(m.dfn-50)*1.05, p=(m.pen-50)*.8, a=(m.arm-50)*1.05, y=(m.youth-50)*.8;
  const c=[['combo_d',Math.min(s,d)+6],['combo_o',Math.min(-s,-d)+6],['pen_all',Math.min(p,a)+6],['sp_care',Math.min(-p,-a)+6],['youth',y-4],['dfn',d],['bat',-d],['small',s],['big',-s],['gamble',a-3],['care',-a-3]];
  c.sort((x,z)=>z[1]-x[1]); const k=c[0][1]>=14?c[0][0]:'bal'; return {k,n:MTYPE[k][0],d:MTYPE[k][1]}; }
