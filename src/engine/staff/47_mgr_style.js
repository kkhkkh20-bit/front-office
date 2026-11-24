/* ===== 감독 유형: 공격 작전(스몰볼·빅볼), 수비 중시·타격 중시, 투수 운용, 투수 관리, 기조 =====
   수비 중시 감독은 수비가 좋은 선수를 주전으로 쓰고, 8회 이후 근소하게 앞서면 수비 강화 교체를 한다.
   타격 중시 감독은 수비가 약해도 잘 치는 선수를 쓴다. 야수 수비력은 경기에서 인플레이 타구 안타 확률과 실책에 반영된다 */
const DEF0=53;
const DEFW={C:.8,SS:1.4,'2B':1.1,CF:1.3,'3B':1,RF:.8,LF:.7,'1B':.5};
function teamDefV(ln){ let s=0,w=0; for(const pos in DEFW){ const p=ln[pos]; if(!p)continue; s+=fieldV(p,pos)*DEFW[pos]; w+=DEFW[pos]; } return w?s/w:DEF0; }
function sideDefV(fs){ const ln={}; for(const p of fs.order){ const k=fs.posOf[p.id]; if(k&&k!=='DH')ln[k]=p; } return teamDefV(ln); }
function mgrDefW(tid){ const m=tid!=null?mgrOf(tid):null; if(!m||m.interim)return .38; mgrAttr(m); return clamp(.38+(m.dfn-50)*.005,.2,.6); }
/* Shared batting-substitution bookkeeping. Choices are side-authoritative for
   mixed exhibition/Futures squads; ordinary games also require club ownership.
   Neither function draws randomness or refreshes tactical/fielding state. */
function gameBatChoices(side,outId){
  if(!side||outId==null||side.tid==null||!Array.isArray(side.order)||!Array.isArray(side.bench)||!Array.isArray(side.out)||!side.posOf||typeof side.posOf!=='object'||!(side.box instanceof Map))return [];
  if([side.outI,side.subIn].some(x=>x!=null&&(typeof x!=='object'||Array.isArray(x))))return [];
  for(const L of [side.order,side.bench,side.out])if(L.some(p=>!p||p.id==null)||new Set(L.map(p=>p.id)).size!==L.length)return [];
  const p=side.order.find(p=>p.id===outId), gone=new Set(side.out.map(p=>p.id));
  if(!p||p.isP||!ORDER.includes(side.posOf[outId])||gone.has(outId)||(side.outI&&side.outI[outId]!=null)||(!side.farm&&p.team!==side.tid))return [];
  const active=new Set(side.order.map(p=>p.id));
  return side.bench.filter(q=>!q.isP&&healthy(q)&&!active.has(q.id)&&!gone.has(q.id)&&(!side.outI||side.outI[q.id]==null)&&(!side.subIn||side.subIn[q.id]==null)&&!side.box.has(q.id)&&(side.farm||q.team===side.tid)).map(q=>q.id);
}
function gameBatReplace(side,outId,inId){
  if(!gameBatChoices(side,outId).includes(inId))return false;
  const i=side.order.findIndex(p=>p.id===outId), p=side.order[i], j=side.bench.findIndex(q=>q.id===inId), q=side.bench[j], pos=side.posOf[p.id];
  (side.outI=side.outI||{})[p.id]=i; (side.subIn=side.subIn||{})[q.id]=i; side.order[i]=q; side.posOf[q.id]=pos; side.out.push(p); side.bench.splice(j,1); side.box.set(q.id,bz());
  return true;
}
/* 8회 이후 1~3점 앞설 때 수비 강화 교체 */
function defSub(fs){ const m=mgrOf(fs.tid); if(!m||m.interim)return ''; mgrAttr(m); if(R()>=(m.dfn-45)/40)return '';
  const need=m.dfn>=70?5:7, maxN=m.dfn>=70?2:1; const out=[];
  for(let k=0;k<maxN;k++){ let best=null;
    for(const p of fs.order){ const pos=fs.posOf[p.id]; if(!pos||pos==='DH'||pos==='C')continue;
      for(const q of fs.bench){ if(!healthy(q)||fs.order.includes(q)||fs.out.includes(q)||(isC(q)&&fs.bench.filter(x=>isC(x)&&healthy(x)&&!fs.order.includes(x)&&!fs.out.includes(x)).length<=1))continue; /* 하나뿐인 백업 포수는 대수비로 쓰지 않는다(검수 11-09zh) */ const g=defAt(q,pos)-defAt(p,pos); if(g>=need&&(!best||g>best.g))best={p,q,pos,g}; } }
    if(!best||!gameBatReplace(fs,best.p.id,best.q.id))break;
    out.push(`${best.p.name} → ${best.q.name}(${POSS[best.pos]||best.pos})`); }
  if(out.length){ fs.defv=sideDefV(fs); sideTraits(fs); } return out.join(', '); }
/* 크게 벌어진 경기(7회 이후 7점 차 이상): 주전을 빼고 벤치 선수를 넣는다. 휴식 성향이 큰 감독일수록 많이 바꾼다(커뮤니티 11-12: 시즌 초반 벤치 출전이 거의 없다) */
function blowSub(fs){ const m=mgrOf(fs.tid); const re=!m||m.interim?50:mgrRestEff(m); const maxN=re>=70?3:re>=50?2:1; const out=[];
  const freeC=()=>fs.bench.filter(x=>isC(x)&&healthy(x)&&!fs.order.includes(x)&&!fs.out.includes(x)).length;
  for(let k=0;k<maxN;k++){ let best=null;
    for(const p of fs.order){ const pos=fs.posOf[p.id]; if(!pos||pos==='C'||(fs.subIn&&fs.subIn[p.id]!=null))continue;
      for(const q of fs.bench){ if(q.isP||!healthy(q)||fs.order.includes(q)||fs.out.includes(q)||(isC(q)&&freeC()<=1))continue; if(pos!=='DH'&&defAt(q,pos)<defAt(p,pos)-12)continue;
        const sc=(p.fat||0)+(p.age>=32?6:0)+(ovr(q)-ovr(p))*.2+(debutOn()&&debutDue(q)?8:0); /* 확대 엔트리 첫 1군 기회(03_depth DEBUT_N): 크게 앞선 경기에 먼저 낸다 */ if(!best||sc>best.sc)best={p,q,pos,sc}; } }
    if(!best||!gameBatReplace(fs,best.p.id,best.q.id))break;
    out.push(`${best.p.name} → ${best.q.name}(${POSS[best.pos]||best.pos})`); }
  if(out.length){ fs.defv=sideDefV(fs); sideTraits(fs); } return out.join(', '); }
/* 대타(카페 11-23 지뇽이: 대타가 없다. 그날 무안타 타자에게 대타를 더 내 주면 좋겠다). 7회부터 4점 차 이내, 지금 타자가 그날 2타수 이상 무안타이고
   벤치에 공격력이 확실히 나은 야수가 있으면 그 타석부터 바꾼다(그 자리 수비를 크게 못 하면 지명타자 자리만). 포수는 바꾸지 않고, 마지막 백업 포수는 쓰지 않는다. 한 경기 두 번까지.
   감독 작전 성향(small)이 높을수록 더 자주. 난수 없음(경기 상태로만), 모든 구단 같은 규칙, 세계 만들기 중·퓨처스 제외 */
function phSub(bs,inn,lead){ if(WORLD_BUILD>0||bs.farm||inn<7||lead<-4||lead>3||(bs.phN||0)>=2)return ''; const i=bs.idx%bs.order.length, p=bs.order[i], pos=bs.posOf[p.id]; if(!pos||pos==='C'||(bs.subIn&&bs.subIn[p.id]!=null))return '';
  const x=bs.box.get(p.id); if(!x||x.ab<2||x.h>0)return ''; const m=mgrOf(bs.tid); const sm=!m||m.interim?50:(mgrAttr(m),m.small??50); const need=Math.max(2,6-(sm-50)/10);
  const freeC=()=>bs.bench.filter(x=>isC(x)&&healthy(x)&&!bs.order.includes(x)&&!bs.out.includes(x)).length; let best=null;
  for(const q of bs.bench){ if(q.isP||!healthy(q)||bs.order.includes(q)||bs.out.includes(q)||(isC(q)&&freeC()<=1))continue; if(pos!=='DH'&&defAt(q,pos)<defAt(p,pos)-15)continue; const g=offV(q)-offV(p); if(g>=need&&(!best||g>best.g))best={q,g}; }
  if(!best)return ''; const q=best.q; if(!gameBatReplace(bs,p.id,q.id))return ''; bs.phN=(bs.phN||0)+1;
  bs.defv=sideDefV(bs); sideTraits(bs); return `${p.name} → ${q.name}(${POSS[pos]||pos})`; }
/* 비슷한 백업과 나눠 쓰기(카페 11-23 지뇽이: 같은 자리에 비슷한 선수가 있어도 주전만 쓰고, 휴식 지시를 해도 로테이션을 안 돌린다).
   그 자리에 주전과 3점 안쪽(posScore)인 백업이 있으면 체력과 별개로 가끔 쉬게 한다: 기본 8%, 휴식 중시 감독·단장 휴식 지시(mgrRestEff 70 이상)면 13% 안팎.
   주 난수와 따로 정해진 난수(그날·선수별 고정), 가을야구·세계 만들기 중 제외, 모든 구단 같은 규칙 */
function platRest(tid,day,p,pos,bench,rest,re,ps){ if(WORLD_BUILD>0||ps||!p||!pos)return false; const sp=posScore(p,pos); let best=-1e9;
  for(const q of bench){ if(!q||q.isP||rest.has(q.id)||!healthy(q))continue; if(pos==='C'&&!isC(q))continue; if(pos!=='C'&&isC(q)&&bench.filter(isC).length<=1)continue; const v=posScore(q,pos); if(v>best)best=v; }
  if(best<sp-3)return false; const ch=clamp(.08+(re-50)/400,.04,.2); return withRng(rngHash('plat1123',tid,day,p.id),R)<ch; }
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
