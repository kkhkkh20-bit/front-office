/* ===== 스프링캠프 장소 · 훈련 강도 · 연습경기 · 시범경기 =====
 실제 KBO(2026) 참고
 - 1월 21~25일 출국, 3월 4~9일 귀국. 1차: 미국 애리조나·플로리다, 호주, 대만 가오슝·타이난, 괌, 일본 가고시마. 2차: 일본 오키나와·미야자키(대만에 머무는 구단도 있다).
 - 미국 캠프는 환율·물가·이상 한파·시차·비자 문제로 줄었다(1차 미국 2023년 7개 구단 → 2026년 3개). 호주는 시차가 거의 없고 따뜻하지만 연습 상대가 적다.
 - 오키나와·미야자키에는 일본 구단과 한국 구단이 몰려 연습경기를 잡기 쉽다.
 - 시범경기: 3월 12일 개막, 팀당 12경기(총 60경기), 연장·더블헤더 없음, 순위에 들어가지 않는다. 정규시즌은 3월 28일 개막.
 게임 규칙
 - 장소는 11월(스토브리그)부터 1월 24일까지 예약한다. 장소마다 받을 수 있는 구단 수가 정해져 있고 다른 구단도 하나씩 채워 간다. 좋은 곳은 일찍 예약해야 한다.
 - 예약 성공과 값은 단장 명성(현지 네트워크)과 지난해에도 쓴 곳인지에 달렸다. 비용은 기본 운영비(대만·국내 기준)보다 더 드는 돈만 받는다.
 - 훈련 강도는 감독과 함께 정한다. 감독 성향(규율)으로 원하는 강도가 있고, 단장이 다르게 정하면 캠프 시작 때 감독 관계가 깎이고 효과도 조금 준다.
 - 강도: 빡센 캠프는 성장이 크고 캠프 부상이 늘며 개막 컨디션이 늦게 올라온다. 자율 훈련은 반대. */
const SPRC1={
  az:{l:'미국 애리조나',c:600,wx:1.03,wv:.07,fq:1.08,tr:3,sl:2,pg:3,ap:.55,opp:'us',d:'최고 수준의 훈련 단지입니다. 최근 이상 한파가 잦고 시차·이동 부담이 큽니다.'},
  fl:{l:'미국 플로리다',c:550,wx:1.05,wv:.04,fq:1.06,tr:3,sl:1,pg:2,ap:.45,opp:'us',d:'따뜻하고 시설이 좋습니다. 비용과 이동 부담이 큽니다.'},
  au:{l:'호주(멜버른·시드니)',c:250,wx:1.05,wv:.03,fq:1.0,tr:1,sl:3,pg:1,ap:.7,opp:'aus',d:'한여름이라 따뜻하고 시차가 거의 없습니다. 연습경기 상대가 적습니다.'},
  tw:{l:'대만(가오슝·타이난)',c:0,wx:1.0,wv:.04,fq:.96,tr:1,sl:3,pg:3,ap:.55,opp:'cpbl',d:'비용이 가장 적고 가깝습니다. 대만 프로 구단과 연습경기를 잡기 쉽습니다.'},
  gu:{l:'괌',c:200,wx:1.04,wv:.02,fq:.93,tr:1,sl:2,pg:0,ap:.4,opp:null,d:'따뜻하고 가깝지만 구장이 작고 연습 상대가 없습니다. 몸 만들기 위주입니다.'},
  jk:{l:'일본 가고시마',c:150,wx:.97,wv:.04,fq:1.0,tr:1,sl:1,pg:1,ap:.35,opp:'npb2',d:'가깝고 시설이 괜찮지만 2월 초는 쌀쌀합니다.'}};
const SPRC2={
  oki:{l:'일본 오키나와',c:200,wx:1.0,wv:.05,fq:1.02,tr:1,sl:6,pg:4,ap:.8,opp:'npb',d:'일본·한국 구단이 몰려 연습경기를 가장 많이, 강한 상대와 잡을 수 있습니다. 인기가 많아 자리가 빨리 찹니다.'},
  miy:{l:'일본 미야자키',c:150,wx:.99,wv:.05,fq:1.02,tr:1,sl:3,pg:3,ap:.6,opp:'npb',d:'일본 구단 캠프지가 모여 있어 연습경기를 잡기 좋습니다.'},
  tw:{l:'대만',c:0,wx:1.0,wv:.04,fq:.96,tr:1,sl:3,pg:2,ap:.3,opp:'cpbl',d:'1차에 이어 대만에 머뭅니다. 비용이 적고 대만 프로 구단과 붙습니다.'},
  home:{l:'국내(일찍 귀국)',c:0,wx:.86,wv:.04,fq:.95,tr:0,sl:10,pg:1,ap:.1,opp:'kr2',d:'일찍 귀국해 국내에서 마무리합니다. 춥고 실내 훈련 위주라 효과가 떨어집니다.'}};
const SPRC_INT={hard:{l:'빡센 캠프',g:1.28,inj:.035,cond:-.5,d:'훈련량이 많습니다. 성장이 크지만 캠프 부상이 늘고 개막 컨디션이 늦게 올라옵니다.'},norm:{l:'보통',g:1,inj:.015,cond:0,d:'정해진 일정대로 갑니다.'},easy:{l:'자율 훈련',g:.78,inj:.007,cond:.3,d:'베테랑 위주로 스스로 몸을 만듭니다. 부상이 적고 개막 컨디션이 좋지만 성장은 작습니다.'}};
const SPRC_INTK=['easy','norm','hard'];
const SPRC_PGN=[0,4,6,8,10,12];
const SPRC_LV={hard:'강팀 위주(일본 1군)',mix:'섞어서',easy:'실전 감각 위주(2군·국내)'};
/* 연습 상대 수준: 우리 타자·투수 기록에 주는 보정(음수면 상대가 강하다) */
const SPRC_OPP={npb1:{l:'일본 프로 1군',b:-3},npb2:{l:'일본 프로 2군',b:2},cpbl:{l:'대만 프로 구단',b:1},aus:{l:'호주리그 팀',b:3},us:{l:'미국 대학·마이너 팀',b:2},kr2:{l:'국내 대학·실업 팀',b:4}};
/* 연습경기 상대 방침 효과(구단주 결정 11-19). 성장 보너스는 없다. 실제로 치른 경기와 상대로 정하고 난수를 쓰지 않는다. 우리·AI 같은 함수.
 - 개막 컨디션(sprcPgFx): cs=강한 상대(일본 1군·국내 구단) 1경기당, cp=약한 상대 1경기당(기존 경기당 +0.04에 더한다). 강팀은 6경기, 약한 상대는 8경기까지만 센다.
 - 평가(sprcCampEval): 강한 상대 경기에 실제로 나간 선수는 그 경기 수 × ev만큼 잠재력 추정 범위가 좁아진다(17_scouting ownSd, 우리 선수 추정 오차).
   AI 구단은 자기 선수 잠재력을 그대로 알므로(16_trade potSeenD) 좁힐 추정이 없다. 같은 기록(p.campEv)을 남기지만 효과는 사기 쪽만 받는다.
 - 사기(sprcCampMorale): 강한 상대에게 60% 이상, 3번 이상 졌으면 그 경기에 나간 선수 사기 -2(섞어서 -1, 한 해 한 번). 오르는 쪽은 없다. */
const SPRC_PGFX={hard:{cs:-.017,cp:0,ev:1,d:'선수 평가가 정확해집니다(강팀 경기에 나간 선수의 능력 추정 범위가 좁아짐). 강팀에게 많이 지면 사기가 조금 떨어지고, 경기가 힘들어 개막 컨디션이 약간 늦게 올라옵니다.'},mix:{cs:0,cp:.02,ev:.5,d:'중간입니다. 평가가 정확해지는 효과와 개막 컨디션이 좋아지는 효과를 반씩 받습니다.'},easy:{cs:0,cp:.04,ev:0,d:'개막 컨디션이 좋아집니다(약한 상대와 치른 경기마다).'}};
const SPRC_STRONG={npb1:1,kbo:1};
const sprcPgLvOf=P=>P&&SPRC_PGFX[P.pgLv]?P.pgLv:'mix'; /* 옛 저장·이상한 값은 섞어서 */
const sprcPgKind=(P,r)=>r.k||((P.pg||[]).find(g=>g.d===r.d)||{}).k; /* 옛 기록은 일정에서 상대를 찾는다 */
function sprcPgFx(P){ const lv=sprcPgLvOf(P),F=SPRC_PGFX[lv]; let s=0,q=0,sl=0; if(P)for(const r of P.pgR||[]){ const k=sprcPgKind(P,r); if(!k)continue; if(SPRC_STRONG[k]){ s++; if(r.us<r.op)sl++; } else q++; }
  const ns=s; s=Math.min(6,s); q=Math.min(8,q); return {lv,s,q,ns,sl,ev:F.ev,c:Math.round((F.cs*s+F.cp*q)*100)/100}; }
/* 강한 상대 경기에 나간 선수와 그 경기 기록(P.sg: 선수별 강팀 상대 합계). lightSide가 쌓는 기록의 앞뒤 차이로 구한다(난수 없음) */
function sprcStrongTrack(P,tid,store,fn){ const L0=(store._teams||{})[tid]||{}, before={}; for(const id in L0)before[id+':'+L0[id].length]=L0[id].slice();for(const [id,row] of Object.entries(store._otherRole?.[tid]||{}))before[id+':'+row.a.length]=row.a.slice(); const out=fn(); const L=(store._teams||{})[tid]||{}, SG=P.sg=P.sg||{};
  for(const id in L){ const a=L[id], b=before[id+':'+a.length]; if(b&&b[0]===a[0])continue; const d=a.map((v,i)=>v-(b?b[i]||0:0)), c=SG[id]; SG[id]=c&&c.length===d.length?c.map((v,i)=>v+d[i]):d; } return out; }
/* 강팀 상대 출전 n경기 × 방침 비율(ev): 우리 선수 잠재력 추정 오차가 경기당 4%씩, 최대 24% 좁아진다 */
const sprcEvalN=(p,tid)=>{ const e=p&&p.campEv; return e&&e.y===G.year&&e.t===tid?e.n||0:0; };
const sprcEvalSdF=(p,tid)=>1-.04*Math.min(6,sprcEvalN(p,tid));
function sprcCampEval(tid,P){ const x=sprcPgFx(P); if(!P||P.evY===G.year)return x; P.evY=G.year; if(!x.ev)return x;
  for(const id in P.sg||{}){ const p=G.players[id]; if(!p||p.team!==tid)continue; const n=Math.round((P.sg[id][0]||0)*x.ev*10)/10; if(n>0)p.campEv={y:G.year,t:tid,n}; } return x; }
function sprcCampMorale(tid,P){ const x=sprcPgFx(P); if(!P||P.morY===G.year||!x.ev||x.sl<3||x.sl<x.ns*.6)return 0; P.morY=G.year; const dm=Math.round(2*x.ev); let n=0; /* 강팀 위주 -2, 섞어서 -1 */
  for(const id in P.sg||{}){ const p=G.players[id]; if(!p||p.team!==tid)continue; p.mor=clamp((p.mor??60)-dm,0,100); n++; } return n; }
/* 총평 메일 판정: 강팀 상대 기록 + 실제 능력. 아는 만큼만(우리 추정 오차 sd가 작을수록 실제 능력을, 클수록 연습경기 기록을 더 믿는다). 주전은 빼고 경쟁 중인 선수만 */
function sprcVerdicts(tid,P){ const d=depth(tid), reg=new Set([...d.start,...d.sp].map(p=>p.id)), sc=typeof bestScout==='function'?bestScout():null, out=[];
  for(const id in P.sg||{}){ const p=G.players[id], a=P.sg[id]; if(!p||p.team!==tid||reg.has(p.id))continue; const isP=a.length===6; if(isP?a[1]<6:a[1]<5)continue;
    const perf=isP?50+(4.5-exhEra(a))*2.5:50+(exhOps(a)-.7)*35, sd=tid===G.user?ownSd(p,sc):3, k=clamp((8-sd)/6.5,0,1), est=k*ovr(p)+(1-k)*clamp(perf,35,65);
    const g=est>=50, v=g?'1군에서 통할 선수':est<46?'아직 부족한 선수':null; if(v)out.push({p,v,g,est,t:isP?`강팀 상대 ${Math.floor(a[1]/3)}${a[1]%3?'.'+a[1]%3:''}이닝 평균자책 ${exhEra(a).toFixed(2)}`:`강팀 상대 ${a[1]}타석 OPS ${exhF3(exhOps(a))}`}); }
  const up=out.filter(x=>x.g).sort((a,b)=>b.est-a.est).slice(0,3), dn=out.filter(x=>!x.g).sort((a,b)=>a.est-b.est).slice(0,3); return up.concat(dn); }
/* 캠프 화면·총평 메일 안내: 실제 치른 경기 기준 효과 */
function sprcPgFxText(P){ const x=sprcPgFx(P); return `연습 상대 ${SPRC_LV[x.lv]}: 강팀 ${x.ns}경기(${x.sl}패) · 약한 상대 ${x.q}경기 → 개막 컨디션 ${x.c>0?'+'+x.c.toFixed(2):x.c<0?x.c.toFixed(2):'변화 없음'}${x.ev?`, 강팀 경기에 나간 선수 평가 정확도 ${x.ev<1?'절반 효과':'상승'}`:''}`; }
/* AI 구단의 연습 상대 방침: 감독 성향(규율)에서 정한다. 빡센 캠프를 원하는 감독은 강팀 위주, 자율파는 실전 감각 위주 */
const sprcAiPgLv=m=>({hard:'hard',easy:'easy'})[sprcMgrPref(m)]||'mix';
/* 감독이 원하는 강도(규율 성향) */
function sprcMgrPref(m){ if(!m||m.interim)return 'norm'; const d=m.disc??45; return d>=62?'hard':d<=38?'easy':'norm'; }
const sprcYear=()=>dobj(G.day).y===G.year&&dobj(G.day).m>=11&&G.last&&G.last.y===G.year?G.year+1:G.year;
const sprcCal=()=>{ const y=sprcYear(); return G.cal&&G.cal.y===y?G.cal:{y,camp:dnum(y,1,25),campEnd:dnum(y,3,5),exh:dnum(y,3,12)}; };
const sprcOpen=()=>{ const c=sprcCal(),o=dobj(G.day); return !!G.cal&&G.day<c.camp&&(o.m===1||(o.y<G.year&&o.m>=11||o.m>=11&&G.last&&G.last.y===G.year)); };
function sprcInit(){ const y=sprcYear(); if(G.scp&&G.scp.y===y)return G.scp; const prev={}; if(G.scp&&G.scp.t)for(const k in G.scp.t){ const P=G.scp.t[k]; if(P&&P.s1)prev[k]={s1:P.s1,s2:P.s2}; }
  G.scp={y,t:{},prev,pgS:{}}; return G.scp; }
function sprcPlan(tid){ const S=sprcInit(); if(!S.t[tid]){ const m=staffOff()?mgrFx(tid):G.mgr[tid]; S.t[tid]={s1:null,s2:null,int:sprcMgrPref(m),pgN:6,pgLv:'mix',fail:{},c:0}; } return S.t[tid]; }
/* cafe 12-12: site slots were sized for 10 clubs (1차 total 12), so with expansion clubs most sites filled early and booking odds fell ('돈도 있는데
   캠프 예약을 못함'). Above 10 clubs every site takes clubs in proportion (ceil(sl*n/10)); 10 clubs unchanged. Same for AI and user */
function sprcSl(lvl,k){ const D=(lvl===1?SPRC1:SPRC2)[k]; if(!D)return 0; const n=(G.teams||[]).length; return n>10?Math.ceil(D.sl*n/10):D.sl; }
function sprcTaken(lvl,k){ const S=sprcInit(); return Object.values(S.t).filter(P=>P&&P[lvl===1?'s1':'s2']===k).length; }
/* 예약 성공 확률·값: 명성(현지 네트워크) · 지난해에도 쓴 곳 · 자리가 얼마나 찼는지 · 예약 시기 */
function sprcOdds(tid,lvl,k){ const D=(lvl===1?SPRC1:SPRC2)[k]; if(!D)return {q:0,c:0}; const S=sprcInit(); const pv=S.prev[tid]&&S.prev[tid][lvl===1?'s1':'s2']===k; const rep=tid===G.user?(G.rep??50):50; const m=dobj(G.day).m; const late=m===1?.1:m===12?.04:0;
  const sb=k!=='home'&&sisSite(tid,lvl,k); /* 자매구단 캠프지: 성사 +25%p, 비용 20% 할인(98_sister_club.js) */
  const q=k==='home'?1:clamp(.62+(rep-50)/100+(pv?.2:0)-sprcTaken(lvl,k)/sprcSl(lvl,k)*.25-late+(sb?.25:0),.25,.97);
  const c=Math.max(0,Math.round(D.c*(1-(rep-50)/250+late)*(sb?.8:1)/10)*10); return {q,c,pv,sb}; }
/* 같은 장부의 예약은 지출 취소, 이직·결산을 거친 예약은 돈을 낸 구단 현금으로 환급. */
function sprcRefund(tid,P,lvl){ const old=P['c'+lvl]||0,back=Math.round(old*.7),pay=P['pay'+lvl]; if(!back)return 0; let led=0;
  if(pay&&pay.mode==='ledger'&&pay.ep===G.spEp&&tid===ME()){ led=Math.min(back,G.spend.etc||0); if(led)ledgerMe('etc',-led); }
  if(back>led){
    const cash=back-led;
    ledger(tid,'etc',-cash,{me:false,ho:[[['캠프 예약 환급',cash]],[]]});
    // Previous GM paid in cash. Restore the current GM's operating
    // authority too. AI balances already reflect the negative charge.
    if(b3MeRun(tid))b3OpsBack(tid,cash);
  }
  return back;
}
function sprcCharge(tid,P,lvl,k,c){ const user=ledger(tid,'etc',c,{ho:c?'스프링캠프 예약':null}); P['s'+lvl]=k; P['c'+lvl]=c; P['pay'+lvl]={tid,ep:G.spEp,mode:user?'ledger':'cash'}; P.c=(P.c1||0)+(P.c2||0); }
/* 예약: 성공하면 비용을 내고 자리를 잡는다. 이미 잡은 자리를 바꾸면 위약금 30%를 뺀 나머지를 돌려받는다 */
/* Cash a camp booking may use. An independent club pays from cash, and its earlier bookings sit unpaid in the etc ledger until settlement, so they are taken out here like fan events and sponsor sales (cafe review 11-22: 6.6억 then 2.2억 both booked on 7억). Parent-company clubs' etc is covered by the owner budget, unchanged */
function sprcFree(tid,refund=0){ const c=opsFunds(tid,refund); /* owner 12-02: camps are running costs, paid from the 운영비 budget (opsFunds, 19d) */ if(tid!==ME()||!team(tid).indie||b3Of(tid))return c; const S=G.spend||{}; return c-(S.fan||0)-Math.max(0,(S.etc||0)-(S.trC||0)); }
function sprcBook(lvl,k){ if(G.unemp)return '구단을 맡고 있지 않습니다.'; if(!sprcOpen())return '캠프 장소는 11월부터 1월 24일까지 정합니다.'; lvl=+lvl; const D=(lvl===1?SPRC1:SPRC2)[k]; if(!D)return '없는 장소입니다.';
  const P=sprcPlan(G.user), key=lvl===1?'s1':'s2'; if(P[key]===k)return ''; if(sprcTaken(lvl,k)>=sprcSl(lvl,k)&&!sisSite(G.user,lvl,k))return `${D.l}은(는) 이미 다른 구단으로 꽉 찼습니다.`; /* 자매구단이 자리를 마련해 준다 */
  const f=P.fail[lvl+k]; if(f!=null&&G.day-f<7)return `${D.l} 측과 협상이 결렬된 지 얼마 안 됐습니다. ${7-(G.day-f)}일 뒤 다시 시도할 수 있습니다.`;
  const o=sprcOdds(G.user,lvl,k),old=P[key]&&P['c'+lvl]||0, free=sprcFree(G.user,Math.round(old*.7)); if(free<o.c)return `캠프 예약 자금이 부족합니다(${money(o.c)} 필요, ${old?'환급 후 ':''}쓸 수 있는 운영비 ${money(Math.max(0,free))}).${team(G.user).indie?'':' 재정 › 예산 조정 ▾에서 영입 예산을 운영비로 옮길 수 있습니다(구단주 승인 한도 안).'}`;
  if(R()>=o.q){ P.fail[lvl+k]=G.day; return `${D.l} 예약 협상이 결렬됐습니다. 현지 측이 다른 구단과 먼저 이야기 중이라고 합니다. 7일 뒤 다시 시도하거나 다른 곳을 잡으세요.`; }
  const club=team(G.user),mo=club.b3?.mo||0;
  const back=sprcRefund(G.user,P,lvl); sprcCharge(G.user,P,lvl,k,o.c); if(P.s1&&P.s2)P.pgN=Math.min(P.pgN,sprcPgCap(P));
  const mvd=club.indie?Math.max(0,(club.b3?.mo||0)-mo):0;
  addLog(`스프링캠프 ${lvl}차 장소: ${D.l} 예약(추가 비용 ${money(o.c)}${old?`, 이전 예약 위약금 ${money(old-back)}`:''}).${mvd?` 운영비가 모자라 영입 예산 ${money(mvd)}을(를) 운영비로 옮겼습니다(독립구단은 세 예산이 모두 구단 현금이라 자유롭게 옮깁니다).`:''}`); return ''; }
function sprcSetInt(k){ if(!SPRC_INT[k])return '없는 강도입니다.'; if(!sprcOpen())return '훈련 강도는 캠프 시작 전에 정합니다.'; sprcPlan(G.user).int=k; return ''; }
function sprcSetPg(n,lv){ if(!sprcOpen())return '연습경기는 캠프 시작 전에 잡습니다.'; const P=sprcPlan(G.user); if(n!=null&&n!==''){ if(!SPRC_PGN.includes(+n)&&+n!==sprcPgCap(P))return '선택할 수 없는 경기 수입니다.'; if(!P.s1||!P.s2)return '먼저 1·2차 캠프 장소를 정하세요.'; if(+n>sprcPgCap(P))return `지금 장소에서는 최대 ${sprcPgCap(P)}경기까지 가능합니다.`; P.pgN=+n; } if(lv&&SPRC_LV[lv])P.pgLv=lv; return ''; }
/* 다른 구단 예약: 11월엔 드문드문, 12월엔 많이, 1월이면 거의 다 끝난다 */
function sprcAiPick(t,lvl){ const T=lvl===1?SPRC1:SPRC2; const S=sprcInit(); const pv=S.prev[t.id]; const rich=(t.cash||0)>3000, poor=(t.cash||0)<0;
  let best=null, bs=-9; for(const k in T){ const D=T[k],o=sprcOdds(t.id,lvl,k); if(sprcTaken(lvl,k)>=sprcSl(lvl,k)&&!o.sb||opsFunds(t.id)<o.c)continue; const s=D.ap+hn('sprc'+lvl+k,t.id)*.15+N(0,.08)+(pv&&pv[lvl===1?'s1':'s2']===k?.35:0)+(o.sb?.3:0)-(D.c>=500?(rich?-.05:poor?.5:.15):0); if(s>bs){ bs=s; best=k; } } return best; }
function sprcAiBook(force){ const m=dobj(G.day).m; const pr=force?1:m===11?.03:m===12?.07:.22;
  for(const t of G.teams){ if(t.id===G.user&&!G.unemp)continue; const P=sprcPlan(t.id); if(P.s1&&P.s2)continue; if(R()>=pr)continue;
    for(const lvl of [1,2])if(!P['s'+lvl]){ const k=sprcAiPick(t,lvl); if(k)sprcCharge(t.id,P,lvl,k,sprcOdds(t.id,lvl,k).c); } P.int=sprcMgrPref(staffOff()?mgrFx(t.id):G.mgr[t.id]); P.pgLv=sprcAiPgLv(staffOff()?mgrFx(t.id):G.mgr[t.id]); P.pgN=Math.min(SPRC2[P.s2]&&SPRC2[P.s2].pg>=3?8:4,sprcPgCap(P)); } }
/* 우리 구단이 끝까지 안 정하면 운영팀이 남은 곳 중 싼 곳으로 잡는다 */
function sprcAutoUser(){ if(G.unemp)return; const P=sprcPlan(G.user); const L=[]; for(const lvl of [1,2]){ const key=lvl===1?'s1':'s2'; if(P[key])continue; const T=lvl===1?SPRC1:SPRC2; const k=Object.keys(T).filter(x=>(sprcTaken(lvl,x)<sprcSl(lvl,x)||sisSite(G.user,lvl,x))&&sprcOdds(G.user,lvl,x).c<=sprcFree(G.user) /* 직접 예약(sprcBook)과 같은 자금 기준: 독립 구단은 아직 안 낸 지출(앞 단계 예약 포함)을 뺀다(봄 리뷰 12-02) */).sort((a,b)=>T[a].c-T[b].c||T[b].fq-T[a].fq)[0]; if(!k)continue; sprcCharge(G.user,P,lvl,k,sprcOdds(G.user,lvl,k).c); L.push(`${lvl}차 ${T[k].l}`); }
  if(L.length)mail('운영팀','스프링캠프 장소를 운영팀이 정했습니다',`캠프 출국 전까지 장소가 정해지지 않아 남은 곳 중 비용이 적은 곳으로 잡았습니다: ${L.join(', ')}.\n\n좋은 장소는 다른 구단이 먼저 채웁니다. 다음 해에는 11~12월에 미리 예약하세요.`,{kind:'캠프',acts:[{l:'캠프 계획',a:'goWork',v:'스프링캠프'}]}); }
/* 캠프 효과 배수(79_camps.js campGrow가 스프링캠프 성장에 곱한다). 계획이 없는 옛 저장은 1 */
function sprcGrowMul(tid){ if(SPRC_GROW_CTX?.tid===tid)return SPRC_GROW_CTX.eff||1;const S=G.scp; const P=S&&S.y===G.year&&S.t[tid]; if(!P||!P.eff)return 1; return P.eff; }
/* 연습경기 일정: 1차 장소 2월 8~18일, 2차 장소 2월 21일~3월 4일. 잡을 수 있는 수는 장소에 따라 다르고, 경기마다 성사 여부를 굴린다 */
function sprcPgCap(P){ const a=SPRC1[P.s1], b=SPRC2[P.s2]; return (a?a.pg:0)+(b?b.pg*2:0); }
/* 상대 구단의 요청을 받는 경기에도 같은 차수별 장소 한도를 적용한다. */
const sprcPgPhase=d=>d<KD(2,20)?1:2;
function sprcPgRoom(P,d){ const lvl=sprcPgPhase(d),D=(lvl===1?SPRC1:SPRC2)[P['s'+lvl]],cap=D?D.pg*(lvl===2?2:1):0;
  return (P.pg||[]).filter(g=>sprcPgPhase(g.d)===lvl).length<cap; }
const sprcSiteLabel=(P,lvl)=>((lvl===1?SPRC1:SPRC2)[P['s'+lvl]]||{}).l||'국내 잔류 · 일반 훈련';
function sprcSchedule(tid,P=sprcPlan(tid),plans=G.scp.t){ const a=SPRC1[P.s1], b=SPRC2[P.s2]; const want=Math.min(P.pgN||0,sprcPgCap(P)); const n2=Math.min(want,b?b.pg*2:0), n1=Math.min(want-n2,a?a.pg:0);
  const rep=tid===G.user?(G.rep??50):50; const rel=avg(G.teams.filter(t=>t.id!==tid).map(t=>t.rel??50)); const odds=lvl=>clamp(.62+(rep-50)/120+(rel-50)/200+(sisSite(tid,lvl,lvl===1?P.s1:P.s2)?.1:0),.35,.95); /* 해당 단계 캠프지의 자매구단만 주선 */
  const mates=lvl=>G.teams.filter(t=>t.id!==tid&&(plans[t.id]||{})[lvl===1?'s1':'s2']===(lvl===1?P.s1:P.s2)).map(t=>t.id);
  const oppOf=(lvl,D)=>{ const M=mates(lvl); const r=R(); if(D.opp==='npb'){ const lv=P.pgLv; if(M.length&&r<(lv==='hard'?.2:lv==='mix'?.35:.45))return {k:'kbo',tid:pick(M)}; return {k:R()<(lv==='hard'?.8:lv==='mix'?.5:.15)?'npb1':'npb2'}; } if(M.length&&r<.35)return {k:'kbo',tid:pick(M)}; return D.opp?{k:D.opp}:null; };
  const days=(d0,d1,n)=>{ const L=[]; for(let d=d0;d<=d1;d++)L.push(d); shuffle(L); return L.slice(0,n).sort((x,y)=>x-y); };
  const out=[]; let miss=0;
  for(const [lvl,D,n,d0,d1] of [[1,a,n1,KD(2,8),KD(2,18)],[2,b,n2,KD(2,21),KD(3,4)]]){ if(!D||!n)continue; for(const d of days(d0,d1,n)){ if(R()>=odds(lvl)){ miss++; continue; } const o=oppOf(lvl,D); if(o&&o.k!=='kbo'){ const cid=sisOppClub(tid,lvl,lvl===1?P.s1:P.s2); if(cid)o.cid=cid; } if(o)out.push(Object.assign({d},o)); else miss++; } }
  P.pg=out; P.pgMiss=miss; P.pgR=[]; return out; }
/* 국내 구단 상대 일정은 한 경기를 양쪽에 싣고 같은 날 중복 대진을 제거한다. */
function sprcPairSchedules(){ const S=G.scp,rows=[]; for(const t of G.teams){ const P=S.t[t.id]; for(const g of P.pg||[])rows.push({tid:t.id,g}); P.pg=[]; }
  rows.sort((a,b)=>a.g.d-b.g.d||a.tid-b.tid); const busy=new Map();
  for(const {tid,g} of rows){ const P=S.t[tid],key=tid+':'+g.d,used=busy.get(key); if(used){ if(!(g.k==='kbo'&&used.k==='kbo'&&used.tid===g.tid))P.pgMiss++; continue; }
    if(P.pg.length>=Math.min(P.pgN||0,sprcPgCap(P))||!sprcPgRoom(P,g.d)){P.pgMiss++;continue;}
    if(g.k==='kbo'){const Q=S.t[g.tid],other=g.tid+':'+g.d;if(!Q||g.tid===tid||busy.has(other)||Q.pg.length>=Math.min(Q.pgN||0,sprcPgCap(Q))||!sprcPgRoom(Q,g.d)){P.pgMiss++;continue;}const mirror={d:g.d,k:'kbo',tid};Q.pg.push(mirror);busy.set(other,mirror);}
    P.pg.push(g);busy.set(key,g);
  }
}
/* 새 기록은 경기 당시 구단별로 나눈다. 옛 평면 기록은 출전 구단을 추정하지 않는다. */
function lightRows(st,tid){ if(!st||!st._teams)return [];const L=st._teams[tid]||{};const row=(id,a,snap)=>({p:snap?Object.assign({},G.players[id],snap):G.players[id],a});return Object.entries(L).map(([id,a])=>row(id,a,st._people?.[tid+':'+id])).concat(Object.entries(st._otherRole?.[tid]||{}).map(([id,x])=>row(id,x.a,x.p))).filter(x=>x.p); }
const lightLegacyCount=st=>Object.values(st&&st._teams?st._legacy||{}:st||{}).filter(a=>Array.isArray(a)).length;
function lightTotal(st,id,n){const a=Array(n).fill(0),old=st._legacy&&st._legacy[id];if(old&&old.length===n)old.forEach((v,i)=>a[i]+=v);for(const L of Object.values(st._teams))if(L[id]&&L[id].length===n)L[id].forEach((v,i)=>a[i]+=v);for(const L of Object.values(st._otherRole||{})){const x=L[id]?.a;if(x?.length===n)x.forEach((v,i)=>a[i]+=v);}st[id]=a;}
/* 가벼운 경기 모형: 선발 9명 3타석 + 교체 3명 2타석, 선발 투수가 정한 아웃만큼 던지고 나머지는 계투(젊은 투수 포함)가 한 이닝씩.
   득점 = 우리 타자 득점 추정과 상대 투수 자책을 반씩. 연장 없음(비기면 무승부). 기록은 정규 기록(hist)에 남지 않는다 */
function lightSide(tid,b,spOuts,rotKey,store,selection){ if(selection)return lightSquadSide(tid,b,spOuts,rotKey,store,selection);const d=depth(tid); const ok=p=>p&&healthy(p)&&!isAway(p)&&!ovsAbroad(p)&&!(p.joinY>G.year); const st=d.start.filter(ok).slice(0,9); const subs=d.bench.concat(d.futB||[]).filter(ok).sort((x,y)=>x.age-y.age).slice(0,3);
  const sps=d.sp.filter(ok); const R0=G.exhRot=G.exhRot||{}; const ri0=(R0[rotKey+tid]||0); R0[rotKey+tid]=ri0+1; const sp=sps.length?sps[ri0%sps.length]:null;
  const pen=d.pen.concat(d.futP||[]).filter(p=>ok(p)&&p!==sp); shuffle(pen); let r=0, er=0; const all=store||{};if(!all._teams)all._legacy=Object.fromEntries(Object.entries(all).filter(([,a])=>Array.isArray(a)).map(([id,a])=>[id,a.slice()]));const teams=all._teams=all._teams||{},L=teams[tid]=teams[tid]||{},people=all._people=all._people||{}; for(const p of st.concat(subs,sps,pen))people[tid+':'+p.id]={id:p.id,name:p.name,isP:p.isP,pos:p.pos,role:p.role,team:tid};
  const addB=(p,pa)=>{ const o=simBat(p,pa,b); r+=o.r; const a=L[p.id]||(L[p.id]=[0,0,0,0,0,0,0,0]); a[0]++; a[1]+=o.pa; a[2]+=o.ab; a[3]+=o.h; a[4]+=o.hr; a[5]+=o.bb; a[6]+=o.so; a[7]+=o.h+o.d+2*o.tr+3*o.hr; lightTotal(all,p.id,8); /* 루타 */ };
  for(const p of st)addB(p,3); for(const p of subs)addB(p,2);
  let outs=27; const addP=(p,n)=>{ const o=simPit(p,n,b); /* b<0: 상대가 강하면 우리 투수도 더 맞는다 */ er+=o.er; outs-=o.outs; const a=L[p.id]||(L[p.id]=[0,0,0,0,0,0]); a[0]++; a[1]+=o.outs; a[2]+=o.h; a[3]+=o.er; a[4]+=o.bb; a[5]+=o.so; lightTotal(all,p.id,6); };
  if(sp)addP(sp,spOuts); for(const p of pen){ if(outs<=0)break; addP(p,Math.min(3,outs)); } return {r,er}; }
const lightRuns=(own,opp)=>Math.max(0,Math.round(own.r*.5+opp.er*.5+(R()<.25?1:0)));
/* 하루 진행에서 부른다(07_daily.js) */
function sprcDaily(day){ const c=G.cal; if(!c)return;
  if(sprcOpen()){ sprcInit(); try{ sprcAiBook(false); }catch(e){} const o=dobj(day);
    if(!G.unemp&&o.m===1&&o.d===10){ const P=sprcPlan(G.user); if(!P.s1||!P.s2){ const t_=(`스프링캠프 장소가 아직 ${!P.s1&&!P.s2?'정해지지 않았습니다':!P.s1?'1차가 비어 있습니다':'2차가 비어 있습니다'}. 1월 24일까지 정하지 않으면 운영팀이 남은 곳 중 싼 곳으로 잡습니다. 훈련 강도와 연습경기도 감독과 함께 정해 두세요.`); mail(FROM['캠프']||'운영팀',headline(t_),t_,{imp:true,easyOk:true,kind:'캠프',cat:'must',acts:kindActs('캠프')}); } /* 캠프 장소는 정하지 않으면 운영팀이 가장 싼 곳을 잡는다: 일반 소식이 아니라 진행을 멈춘다(플레이 테스트 11-13) */; }
    if(day===c.camp-1){ sprcAiBook(true); sprcAutoUser(); } }
  if(day===c.camp)try{ sprcCampStart(); }catch(e){ console.error(e); }
  if(day>c.camp&&day<c.campEnd)try{ sprcCampDay(day); }catch(e){ console.error(e); }
  if(day===c.campEnd)try{ sprcCampEnd(); }catch(e){ console.error(e); }
  if(day>=c.campEnd&&day<=c.exh&&!(G.exh&&G.exh.y===G.year))exhBuild();
  if(day===c.open-1)try{ sprcOpenCond(); }catch(e){ console.error(e); }
  if(G.exh&&G.exh.y===G.year&&G.exh.days[day])try{ exhDay(day); }catch(e){ console.error(e); }
  if(G.exh&&G.exh.y===G.year&&!G.exh.done&&day===G.exh.last)try{ exhEnd(); }catch(e){ console.error(e); } }
function sprcCampStart(){ const S=sprcInit(); for(const t of G.teams)sprcPlan(t.id); const fallback=G.teams.some(t=>!SPRC1[S.t[t.id].s1]||!SPRC2[S.t[t.id].s2]); let shadow;
  if(fallback){/* 이전 강제 배정의 날씨·대진 결정 슬롯만 지역 계획에 재현한다. 비용·소식·선수 상태는 건드리지 않는다. */
    sisInit(); shadow=Object.fromEntries(Object.entries(S.t).map(([id,P])=>[id,{...P}]));
    for(const t of G.teams){const Q=shadow[t.id];if(!SPRC1[Q.s1])Q.s1='tw';if(!SPRC2[Q.s2])Q.s2='home';const a=SPRC1[Q.s1],b=SPRC2[Q.s2];Q.wx1=clamp(a.wx+N(0,a.wv),.8,1.15);Q.wx2=clamp(b.wx+N(0,b.wv),.75,1.12);sprcSchedule(t.id,Q,shadow);}
  }
  const messages=[]; for(const t of G.teams){ const P=sprcPlan(t.id), a=SPRC1[P.s1], b=SPRC2[P.s2];
    /* 예약을 못 잡은 차수는 구단에서 일반 훈련한다. 만석 해외 장소에 억지로 넣거나 비용을 새로 청구하지 않는다. */
    if(!a)P.dom1=true; else delete P.dom1; if(!b)P.dom2=true; else delete P.dom2;
    P.wx1=a?(shadow?shadow[t.id].wx1:clamp(a.wx+N(0,a.wv),.8,1.15)):1; P.wx2=b?(shadow?shadow[t.id].wx2:clamp(b.wx+N(0,b.wv),.75,1.12)):1; const m=staffOff()?mgrFx(t.id):G.mgr[t.id]; const pref=sprcMgrPref(m); const gap=Math.abs(SPRC_INTK.indexOf(P.int)-SPRC_INTK.indexOf(pref)); P.pref=pref; P.gap=gap;
    P.eff=a&&b?Math.round((P.wx1*a.fq*.65+P.wx2*b.fq*.35)*SPRC_INT[P.int].g*(gap?.93:1)*1000)/1000:1; if(shadow)withRng(rngHash('sprcFallbackPlan',G.year,t.id),()=>sprcSchedule(t.id));else sprcSchedule(t.id);
    if(t.id===G.user&&!G.unemp&&m&&!m.interim){ messages.push(()=>{ m.rel=clamp((m.rel??50)+(gap?-3*gap:1),0,100);
      const wx=a?(P.wx1<a.wx-.04?` 1차 ${a.l}은(는) 올해 날씨가 좋지 않다고 합니다.`:P.wx1>a.wx+.04?` 1차 ${a.l} 날씨가 아주 좋습니다.`:''):'';
      const fallback=P.dom1||P.dom2?`\n예약 가능한 장소와 예산을 확보하지 못한 차수는 국내에 남아 일반 훈련합니다. 해당 차수의 해외 캠프 추가 효과·비용·연습경기는 없습니다.`:'';
      mail(`${m.name} 감독`,gap?`캠프 강도, 제 생각과는 다릅니다`:'캠프 출발합니다',gap?`단장님이 정한 ${SPRC_INT[P.int].l}로 갑니다. 다만 저는 ${SPRC_INT[pref].l}이(가) 맞다고 봤습니다. 선수들 앞에서는 티 내지 않겠지만, 제 방식이 아니라 코치진도 손에 덜 익을 겁니다. ${P.dom1||P.dom2?'감독 관계 악화.':'감독 관계 악화, 캠프 효과 조금 감소.'}${wx}${fallback}`:`말씀 나눈 대로 ${SPRC_INT[P.int].l}로 갑니다. 1차 ${sprcSiteLabel(P,1)}, 2차 ${sprcSiteLabel(P,2)}. 연습경기는 ${P.pg.length}경기 잡혔습니다${P.pgMiss?`(원한 ${P.pg.length+P.pgMiss}경기 중 ${P.pgMiss}경기는 상대를 못 구함)`:''}.${wx} (감독 관계 조금 개선)${fallback}`,{kind:'감독',acts:[{l:'캠프 계획',a:'goWork',v:'스프링캠프'}]}); }); } }
  sprcPairSchedules(); for(const send of messages)send(); const L={}; for(const t of G.teams){ const P=G.scp.t[t.id],k=sprcSiteLabel(P,1); (L[k]=L[k]||[]).push(tshort(t.id)); }
  try{ sisCampStart(); }catch(e){ console.error(e); }
  news('리그',`${G.year} 스프링캠프 출국`,Object.entries(L).map(([k,v])=>`${k}: ${v.join(', ')}`).join('\n'),0); }
/* 캠프 기간: 강도·이동 부담에 따른 캠프 부상(캠프 동안 고르게) · 우리 연습경기 */
function sprcCampDay(day){ const c=G.cal; const len=Math.max(20,c.campEnd-c.camp);
  for(const t of G.teams){ const P=G.scp&&G.scp.t[t.id]; if(!P||!P.int)continue; const rate=(SPRC_INT[P.int].inj+((SPRC1[P.s1]||{}).tr||0)*.002)/len;
    campInjuryDay(t.id,rate,day); }
  const S=G.scp;if(!S||S.y!==G.year)return;if(G.camp?.squadV&&!sprcSquadWorld())return sprcSquadPracticeDay(day); for(const t of G.teams){const P=S.t[t.id];if(!P||(P.pgR||[]).some(r=>r.d===day))continue;const g=(P.pg||[]).find(x=>x.d===day);if(!g)continue;
    const strong=!!SPRC_STRONG[g.k], side=(P0,tid,b)=>strong&&P0?sprcStrongTrack(P0,tid,S.pgS,()=>lightSide(tid,b,6,'pg',S.pgS)):lightSide(tid,b,6,'pg',S.pgS); /* 강팀 경기 출전 선수 기록(평가·사기) */
    const me=side(P,t.id,g.k==='kbo'?0:SPRC_OPP[g.k].b);let them;
    if(g.k==='kbo')them=side(S.t[g.tid],g.tid,0);else{const b=SPRC_OPP[g.k].b;them={r:Math.max(0,4.4-b*.35+N(0,1.6)),er:Math.max(0,4.4-b*.35+N(0,1.6))};}
    const us=lightRuns(me,them),op=lightRuns(them,me),nm=sprcOppName(g);(P.pgR=P.pgR||[]).push({d:day,o:nm,us,op,k:g.k});if(g.cid)sisAdd(t.id,g.cid,2);
    if(g.k==='kbo'){const Q=S.t[g.tid];if(Q)(Q.pgR=Q.pgR||[]).push({d:day,o:tshort(t.id),us:op,op:us,k:'kbo'});}
    if(!G.unemp&&(t.id===G.user||g.k==='kbo'&&g.tid===G.user)){const mine=t.id===G.user;addLog(`연습경기 ${mine?nm:tshort(t.id)}전 ${mine?us:op}:${mine?op:us} ${(mine?us>op:op>us)?'승':us===op?'무':'패'}`);}
  } }
/* 캠프 끝: 개막 컨디션(강도·이동·실전 수) 반영, 감독의 캠프 총평 */
function sprcCampEnd(){ const S=G.scp; if(!S||S.y!==G.year)return;sprcFuturesEnd();
  for(const t of G.teams){ const P=S.t[t.id]; if(!P||!P.int)continue; const nPg=(P.pgR||[]).length; const cond=SPRC_INT[P.int].cond-((SPRC1[P.s1]||{}).tr||0)*.12-((SPRC2[P.s2]||{}).tr||0)*.06+Math.min(8,nPg)*.04+sprcPgFx(P).c; /* 연습 상대 방침: 실전 감각 위주면 더 좋고 강팀 위주면 약간 늦다 */
    P.cond=Math.round(cond*100)/100; sprcCampEval(t.id,P); sprcCampMorale(t.id,P); } /* 강팀 위주: 평가 정확도·많이 졌을 때 사기(우리·AI 같은 함수) */
  const P=S.t[G.user], m=G.mgr[G.user]; if(G.unemp||!P||!m||m.interim)return; const R0=P.pgR||[]; const w=R0.filter(x=>x.us>x.op).length, l=R0.filter(x=>x.us<x.op).length;
  const top=exhLeaders(S.pgS,G.user,8,9); const cd=P.cond>=.2?'몸이 일찍 올라왔습니다. 개막 초반 컨디션이 좋을 겁니다.':P.cond<=-.3?'훈련량이 많았고 이동도 길어 선수들 몸이 무겁습니다. 4월 초반엔 감이 늦게 올라올 수 있습니다.':'개막에 맞춰 몸 상태는 무난합니다.';
  mail(`${m.name} 감독`,`캠프 총평: 연습경기 ${w}승 ${l}패${R0.length-w-l?` ${R0.length-w-l}무`:''}`,`${sprcSiteLabel(P,1)} · ${sprcSiteLabel(P,2)} 캠프를 마쳤습니다. 훈련 강도 ${SPRC_INT[P.int].l}.\n${cd}\n${sprcPgFxText(P)}.${P.morY===G.year?' 강팀에게 많이 져서 나간 선수들 사기가 조금 떨어졌습니다.':''}\n${(()=>{ const V=sprcVerdicts(G.user,P); return V.length?`\n강팀 상대 평가\n${V.map(x=>`${x.p.name}(${posLabel(x.p)}): ${x.v} · ${x.t}`).join('\n')}\n`:''; })()}\n${R0.length?`연습경기\n${R0.map(x=>`${dmd(x.d)} ${x.o} ${x.us}:${x.op}`).join('\n')}\n\n`:'연습경기는 없었습니다.\n\n'}${top.b.length?`방망이가 좋았던 선수: ${top.b.map(x=>`${x.p.name}(${x.t})`).join(', ')}\n`:''}${top.p.length?`공이 좋았던 투수: ${top.p.map(x=>`${x.p.name}(${x.t})`).join(', ')}`:''}`,{kind:'감독',acts:[{l:'캠프·시범경기',a:'goWork',v:'스프링캠프'}]}); }
/* 개막 전날: 캠프에서 만든 몸 상태를 개막 컨디션(주간 기세 sf.m)에 싣는다. 몇 주 지나면 원래대로 돌아온다 */
function sprcOpenCond(){ const S=G.scp; if(!S||S.y!==G.year||S.condY===G.year)return; S.condY=G.year;if(G.campA?.spring?.squadV&&!sprcSquadWorld()){for(const p of Object.values(G.players))if(p.sf?.y===G.year){const c=sprcSquadCond(p);if(c==null)continue;p.sf.m=clamp((p.sf.m||0)+c+withRng(rngHash('springSquadCond',G.year,p.id),()=>N(0,.2)),-2.5,2.5);}return;} for(const t of G.teams){ const P=S.t[t.id]; if(!P||P.cond==null)continue; for(const p of playersOf(t.id))if(p.sf&&p.sf.y===G.year)p.sf.m=clamp((p.sf.m||0)+P.cond+N(0,.2),-2.5,2.5); } }
/* 기록 정리: 타자 [경기,타석,타수,안타,홈런,볼넷,삼진,루타], 투수 [경기,아웃,피안타,자책,볼넷,삼진] */
const exhOps=a=>{ const obp=(a[3]+a[5])/Math.max(1,a[2]+a[5]); return obp+a[7]/Math.max(1,a[2]); };
const exhEra=a=>a[1]?a[3]*27/a[1]:99;
const exhAvg=a=>a[2]?a[3]/a[2]:0;
const exhF3=v=>v.toFixed(3).replace(/^0/,'');
function exhLeaders(st,tid,minPa,minOuts,current=false){ const rows=current?lightRows(st,tid).map(x=>({p:G.players[x.p.id],a:x.a})).filter(x=>x.p&&x.p.team===tid&&healthy(x.p)&&!isAway(x.p)&&!ovsAbroad(x.p)&&!(x.p.joinY>G.year)):lightRows(st,tid);
  const b=rows.filter(x=>!x.p.isP&&x.a.length===8&&x.a[1]>=minPa).sort((x,y)=>exhOps(y.a)-exhOps(x.a)), p=rows.filter(x=>x.p.isP&&x.a.length===6&&x.a[1]>=minOuts).sort((x,y)=>exhEra(x.a)-exhEra(y.a));
  const tb=x=>`타율 ${exhF3(exhAvg(x.a))} ${x.a[4]}홈런 OPS ${exhF3(exhOps(x.a))}`, tp=x=>`${Math.floor(x.a[1]/3)}${x.a[1]%3?'.'+x.a[1]%3:''}이닝 평균자책 ${exhEra(x.a).toFixed(2)} 삼진 ${x.a[5]}`;
  return {b:b.slice(0,3).map(x=>({p:x.p,t:tb(x),a:x.a})),p:p.slice(0,3).map(x=>({p:x.p,t:tp(x),a:x.a})),bw:b.slice(-3).reverse().map(x=>({p:x.p,t:tb(x),a:x.a})),pw:p.slice(-3).reverse().map(x=>({p:x.p,t:tp(x),a:x.a}))}; }
/* 시범경기 일정: 3월 12일부터 월요일 쉬고, 개막 사흘 전까지 최대 12일. 같은 상대와 2연전(같은 구장) 6번 = 팀당 12경기 */
function exhBuild(){ const c=G.cal; const days=[]; for(let d=c.exh;d<=c.open-3&&days.length<12;d++)if(dobj(d).w!==1)days.push(d);
  const ids=G.teams.map(t=>t.id);
  const make=(T,bye)=>{let arr=[...Array(T).keys()];const rounds=[];for(let r=0;r<T-1;r++){const pr=[];for(let i=0;i<T/2;i++){const a=ids[arr[i]],b=ids[arr[T-1-i]];if(!bye||a!=null&&b!=null)pr.push([a,b]);}rounds.push(pr);arr=[arr[0],arr[T-1],...arr.slice(1,T-1)];}
    shuffle(rounds);const sched={};days.forEach((d,i)=>{const pr=rounds[Math.floor(i/2)%rounds.length];sched[d]=pr.map(([a,b])=>R()<.5?[a,b]:[b,a]);});for(let i=1;i<days.length;i+=2)sched[days[i]]=sched[days[i-1]].map(x=>x.slice());return sched;};
  let sched;if(ids.length%2){make(ids.length,false);/* 기존 홀수 편성의 shuffle·홈 배정 난수 슬롯은 결과를 저장하지 않고 그대로 소모한다. */sched=withRng(rngHash('exhBye',G.year,ids.join(','),days.join(',')),()=>make(ids.length+1,true));}else sched=make(ids.length,false);
  G.exh={y:G.year,days:sched,last:days[days.length-1],rec:Object.fromEntries(ids.map(id=>[id,[0,0,0]])),ps:{},res:[],done:false}; G.exhRot={}; }
/* 홀수 구단 리그에는 쉬는 구단이 있으므로 날짜 수를 팀 경기 수로 안내하지 않는다. */
function exhCountText(E){ const n=Object.keys(E.rec||{}).map(id=>Object.values(E.days||{}).reduce((v,L)=>v+L.filter(([h,a])=>h===+id||a===+id).length,0)); if(!n.length)return '0'; const lo=Math.min(...n),hi=Math.max(...n); return lo===hi?String(lo):`${lo}~${hi}`; }
function exhDay(day){ const E=G.exh; const gi=Object.keys(E.days).map(Number).sort((a,b)=>a-b).indexOf(day); const spOuts=Math.min(15,9+gi); /* 시범경기 선발은 3이닝에서 5이닝까지 늘린다 */
  for(const [h,a] of E.days[day]){ const H=lightSide(h,0,spOuts,'ex',E.ps), A=lightSide(a,0,spOuts,'ex',E.ps); const hs=lightRuns(H,A), as=lightRuns(A,H); E.res.push({d:day,h,a,hs,as});
    const k=hs>as?[0,1]:hs<as?[1,0]:[2,2]; E.rec[h][k[0]]++; E.rec[a][k[1]]++;
    if(!G.unemp&&(h===G.user||a===G.user)){ const me=h===G.user, us=me?hs:as, op=me?as:hs; addLog(`시범경기 ${tshort(me?a:h)}전 ${us}:${op} ${us>op?'승':us<op?'패':'무'}`); } }
  if(gi===0&&!G.unemp)note('일정',`시범경기가 시작됩니다. 팀당 ${exhCountText(E)}경기, 연장·더블헤더 없이 치르고 순위에는 들어가지 않습니다. 개막(${dmd(G.cal.open)})까지 선수 상태를 점검하세요.`); }
const exhPct=r=>(r[0]+r[1])?r[0]/(r[0]+r[1]):.5;
function exhStand(){ const E=G.exh; return E?Object.entries(E.rec).map(([id,r])=>({tid:+id,r})).sort((x,y)=>exhPct(y.r)-exhPct(x.r)||y.r[0]-x.r[0]):[]; }
/* 시범경기 끝: 감독이 기록을 보고 개막 엔트리·타순을 건의, 리그·팬 반응 */
function exhEnd(){ const E=G.exh; E.done=true; const st=exhStand(); const top=st[0];
  news('리그',`${G.year} 시범경기 마감, 1위 ${tshort(top.tid)}`,`${tname(top.tid)}이(가) ${top.r[0]}승 ${top.r[1]}패${top.r[2]?` ${top.r[2]}무`:''}로 시범경기 1위에 올랐습니다. 시범경기 순위는 정규시즌과 무관합니다.`,0,{tid:top.tid});
  if(G.unemp)return; const rk=st.findIndex(x=>x.tid===G.user)+1, my=E.rec[G.user]; const L=exhLeaders(E.ps,G.user,12,12);
  const ti=clubTitleInfo(G.user); /* cafe 11-28: champions are not "is this year different?" */
  news('팬',rk<=3?(ti.def?`디펜딩 챔피언 시범경기 ${rk}위, "역시 챔피언"`:ti.n&&ti.drought<=3?`시범경기 ${rk}위, "올해도 우리 차례"`:`시범경기 ${rk}위, "올해는 다르다?"`):rk>=8?(ti.def?`디펜딩 챔피언 시범경기 ${rk}위, 팬들 "본게임은 다르다"`:`시범경기 ${rk}위에 팬들 한숨`):`시범경기 ${rk}위, 팬들 "본게임은 지금부터"`,rk<=3?`"시범경기 성적은 의미 없다지만 그래도 기분은 좋다." ${L.b[0]?`${L.b[0].p.name} 타격감에 기대가 크다는 글이 많습니다.`:''}`:rk>=8?`"시범경기니까 괜찮다"는 글과 "이대로면 큰일"이라는 글이 엇갈립니다.${L.bw[0]?` ${L.bw[0].p.name} 부진을 걱정하는 글이 많습니다.`:''}`:'성적보다 주전 경쟁 결과에 관심이 쏠립니다.',rk<=3?1:rk>=8?-1:0);
  const m=G.mgr[G.user]; if(!m||m.interim)return; const d=depth(G.user); const reg=new Set([...d.start,...d.sp].map(p=>p.id));
  const C=exhLeaders(E.ps,G.user,12,12,true); const up=C.b.filter(x=>!reg.has(x.p.id)).concat(C.p.filter(x=>!reg.has(x.p.id))).slice(0,2), dn=C.bw.filter(x=>reg.has(x.p.id)).concat(C.pw.filter(x=>reg.has(x.p.id))).slice(0,2);
  const tone=m.disc>=62?'결과로 말하는 겁니다.':m.disc<=38?'시범경기는 시범경기입니다. 너무 신경 쓰지 않으려 합니다.':'숫자만 보지는 않겠지만 참고는 하겠습니다.';
  const sug=[...up.map(x=>`${x.p.name}(${posLabel(x.p)}): ${x.t}. 개막 엔트리에 넣고 ${x.p.isP?'초반 계투로 써 보고 싶습니다':'선발 출전 기회를 주고 싶습니다'}.`),...dn.map(x=>`${x.p.name}(${posLabel(x.p)}): ${x.t}. ${x.p.isP?'감이 안 올라와 첫 턴은 뒤로 미루겠습니다':'감이 늦게 올라와 개막 초반엔 하위 타순에 두겠습니다'}.`)];
  mail(`${m.name} 감독`,`시범경기 ${my[0]}승 ${my[1]}패${my[2]?` ${my[2]}무`:''}(${rk}위) — 개막 엔트리 건의`,`시범경기를 마쳤습니다. ${tone}\n\n${L.b.length?`잘 친 선수: ${L.b.map(x=>`${x.p.name}(${x.t})`).join(', ')}\n`:''}${L.p.length?`잘 던진 투수: ${L.p.map(x=>`${x.p.name}(${x.t})`).join(', ')}\n`:''}${L.bw.length?`안 맞은 선수: ${L.bw.map(x=>`${x.p.name}(${x.t})`).join(', ')}\n`:''}\n${sug.length?`개막 엔트리·타순 건의\n${sug.join('\n')}`:'개막 엔트리는 지금 구상대로 가겠습니다.'}\n\n개막 엔트리는 ${dmd(G.cal.open-1)}에 정해집니다.`,{kind:'감독',acts:[{l:'선수단 보기',a:'go',v:'roster:glance'},{l:'시범경기 기록',a:'goWork',v:'스프링캠프'}]}); }

/* ===== 특수 아카데미 제휴(육성 인프라) =====
 실제: 한 구단은 2024년 말 투수 5명을, 2024년 6월 4명을 미국 사설 투구 아카데미에 구단 비용으로 보냈다(코치·데이터팀·트레이너 동행).
 게임: 해외 연수 프로그램(31_dev_medical.js OVS)에 보낼 수 있는 인원과 성과를 제휴 단계가 올린다. 가입비(c)에 해마다 제휴비(y)가 든다(공략 방지: 한 번 내면 끝이던 것). 우리·AI 같은 값 */
const ACAD=[{l:'제휴 없음',c:0,y:0,d:'프로그램마다 정해진 인원만 보냅니다.'},{l:'연구소 단기 제휴',c:300,y:80,d:'프로그램마다 1명 더 보내고, 현지 측정 자료를 받아 크게 늘 가능성이 조금 오릅니다. 해마다 제휴비가 듭니다.'},{l:'아카데미 연간 제휴',c:700,y:180,d:'프로그램마다 2명 더, 우리 코치가 현지 과정을 함께 받아 부상 위험이 줄어듭니다. 해마다 제휴비가 듭니다.'},{l:'R&D 공동 연구 협약',c:1200,y:300,d:'프로그램마다 3명 더, 선수별 맞춤 과정을 짜 성과가 가장 좋습니다. 해마다 제휴비가 듭니다.'}];
const acadFee=tid=>(ACAD[acadLv(tid)]||ACAD[0]).y||0; /* 연 제휴비 */
/* 어느 구단이든 제휴 단계: 맡은 구단은 G.acad, 다른 구단은 그 구단 기록(G.orgT, 이직하면 그대로 이어받는다) */
const acadLv=tid=>Math.min(3,((tid==null||tid===G.user?G.acad:((G.orgT||{})[tid]||{}).acad)||{}).lv||0);
const ovsLim=(o,tid)=>o.lim+acadLv(tid);
function acadUp(){ if(G.unemp)return '구단을 맡고 있지 않습니다.'; const lv=acadLv(); if(lv>=3)return '이미 최고 단계입니다.'; const n=ACAD[lv+1], t=team(G.user); if(spendable(G.user)<n.c)return `쓸 수 있는 돈이 부족합니다(${money(n.c)} 필요). ${spendWhy()}.`;
  if(!ownerCapitalOK(G.user,n.c))return OWNER_CAPITAL_SHORT; const k0=ledgerPay(G.user,'facB',n.c,{me:true}); facInit(); G.fac.inv=(G.fac.inv||0)+n.c; (G.fac.hist=G.fac.hist||[]).push({d:G.day,k:'acad',lv:lv+1,c:n.c,src:'cash',...(k0<n.c?{sup:n.c-k0}:{})}); G.acad={lv:lv+1,d:G.day}; addLog(`특수 아카데미 제휴: ${n.l}(${money(n.c)}).`); return ''; }
