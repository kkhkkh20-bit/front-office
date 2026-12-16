/* ===== 기념 상품 제안 (owner 12-16; real case: a superstar's records sold out commemorative shirts, the player earned from marked shirts and the club relied less on its parent company) =====
 Flow (every club, same rule):
  1. Trigger: a big record of a popular player (G.feats via featAdd), the MVP award, a title (team goods) or a star's announced last season.
     The trigger waits in G.mchEv.q and the marketing team proposes it 2-4 days later (2 more days and only big records with popular players when the department is empty).
  2. Proposal: product (기념 유니폼 / 한정 굿즈 / 컬래버 에디션), three order plans (신중 x0.6 · 보통 x1 · 공격적 x1.6 of the forecast), sales range and stock risk, a deadline.
     Our club: a decision mail (EV kind 'memo'); delegated (G.evPol.memo or 일상 결정 위임) = 보통안; no answer = expired.
     AI clubs (and our former club while unemployed): the marketing policy picks (marketing budget and owner type), on the proposal day.
  3. Sales (mchEvRun): demand = forecast(proposal) x time decay since the trigger x a hashed noise (withRng(rngHash), never the main R()).
     Demand > order: sold out (missed sales shown, fan sentiment and popularity up a little). Order > demand: unsold stock is cleared at a discount (35% of its cost back).
     A repeat edition of the same player within a year sells less unless the new record is clearly bigger.
  4. Money: our club writes G.spend.fan (cost) and G.spend.fanIn/goods (sales, settlement line '기념 유니폼 판매' in the merch category); AI clubs use ledger() with the
     same settlement labels (hoBook). The player's share (MCH_PL_SH of the marked sales) is paid out of the sales and kept in p.imgInc [[year, amount]].
 Gate: merchOn() (off in world build). No main R() anywhere in this file. */
const MCH_PL_SH=.05, MCH_SALV=.35, MCH_MAX=6, MCH_DECAY=30, MCH_U0=5000; /* U0: units of a big record (size 1) of a popular player (plPop 55) at a league-average fan base */
const MCH_PROD={uni:{l:'기념 유니폼',u:.06,c:.04,fix:20,n:1},goods:{l:'한정 굿즈',u:.025,c:.01,fix:10,n:3},collab:{l:'컬래버 에디션',u:.08,c:.05,fix:60,n:.9}};
const MCH_PLAN=[['신중안',.6],['보통안',1],['공격적안',1.6]];
/* record size by feat kind (G.feats); kinds not listed (team, streaks, walk-offs, small game feats) get no product */
const MCH_SZ={s2020:.6,cyc:1,pg:1.3,nh:1.1,hr4:1,h6:.75,s3030:.8,s330:.75,s4040:1.15,s5050:1.3,s6060:1.4,s7070:1.5,hr50:1.2,hr40:.75,h200:1,avg400:1.3,tcB:1.1,tcP:1.1,w20:.8,sv40:.7,k200:.65,era1:.7,era0:1,srec:1};
function mchEvS(){ const S=G.mchEv=G.mchEv||{}; S.q=S.q||[]; S.L=S.L||[]; S.seen=S.seen||{}; S.h=S.h||{}; S.n=S.n||{}; return S; }
/* marketing department: empty -> rarer proposals and wider forecast error. Without the front-office system it reads as an average department */
function mchMkt(tid){ if(!frtOn()||staffOff())return {empty:false,sh:.5}; const z=G.frt.t&&G.frt.t[tid]&&G.frt.t[tid].mkt; return {empty:!(z&&z.h),sh:frtShare(tid,'mkt')}; }
const mchSig=tid=>{ const M=mchMkt(tid); return M.empty?.55:.28+.17*(1-M.sh); };
/* club fan base relative to the league (fan30 active fans), 0.6~1.6 */
function mchFanF(tid){ let me=null, L=[]; try{ me=fan30Now(tid); L=G.teams.map(t=>fan30Now(t.id)).filter(v=>v>0); }catch(e){ return 1; } if(!(me>0)||!L.length)return 1; return clamp(Math.pow(me/avg(L),.7),.6,1.6); }
const mchTimeF=days=>Math.exp(-Math.max(0,days)/MCH_DECAY);
const mchPhaseF=()=>({season:1,post:1.1,off:.85,pre:.9})[period()]||1;
/* earlier editions of the same player within a year: each one cuts demand, unless the new record is clearly bigger */
function mchFatigue(pid,sz){ if(pid==null)return 1; const H=(mchEvS().h[pid]||[]).filter(r=>G.day-r[0]<365); if(!H.length)return 1; const mx=Math.max(...H.map(r=>r[1])); return sz>mx+.1?.9:Math.pow(.65,H.length); }
/* queue a trigger. k: feat kind | 'mvp' | 'champ' | 'ret'. Dedup by key; one waiting trigger per player (the bigger record stays) */
function mchEvTrig(k,tid,p,sz,txt,key){ if(!merchOn()||tid==null||!team(tid))return null; if(G.mchEv&&G.mchEv.seen&&G.mchEv.seen[key])return null;
  const pid=p?p.id:null, M=mchMkt(tid), pop=p?plPopM(p):teamPop(tid);
  const big=k==='mvp'||k==='champ', th=big?(M.empty?48:0):(M.empty?58:48); if(pop<th||M.empty&&sz<1)return null; /* the marketing team proposes shirts that sell (an MVP or a title always gets one); an empty department misses the smaller chances */
  if(pid!=null&&(G.evs||[]).some(e=>e.k==='memo'&&!e.done&&e.data&&e.data.pid===pid))return null; /* a decision on this player is still open: no second mail */
  const S=mchEvS(); S.seen[key]=G.day; /* state is created only by a real trigger (saves without one stay as before) */
  const w=S.q.find(x=>x.tid===tid&&x.pid===pid&&pid!=null); if(w){ if(sz>w.sz){ w.sz=sz; w.k=k; w.txt=txt; } return w; }
  const due=G.day+2+rngHash('mchDue',key)%3+(M.empty?2:0), x={id:'m'+(S.seq=(S.seq||0)+1),k,tid,pid,sz,txt,y:G.year,d0:G.day,due};
  S.q.push(x); return x; }
/* hooks: feats (featAdd, every club), awards, titles and announced last seasons (mchEvDaily) */
function mchEvFeat(f,p){ if(!f||!p||f.tid==null||!merchOn()||period()==='pre')return; let sz=MCH_SZ[f.k]; if(f.k==='mile')sz=f.maj?.9:null; if(!sz)return; mchEvTrig(f.k,f.tid,p,sz,f.txt,FEATG[f.k]?'f:'+f.id:'sk:'+f.y+':'+p.id+':'+f.k); } /* season records share the key of the same mark reached during the season */
/* during the season (23_notes_odds): season marks the moment they are reached, and 20-20/30-30/40-40 (season HR so far and SB) */
const MCH_MILE={hr:{40:'hr40',50:'hr50'},h:{200:'h200'},w:{20:'w20'},sv:{40:'sv40'}};
function mchEvMile(p,k,m){ const fk=MCH_MILE[k]&&MCH_MILE[k][m]; if(!fk||!merchOn()||p.team==null||period()!=='season')return; mchEvTrig(fk,p.team,p,MCH_SZ[fk],`시즌 ${m}${({hr:'홈런',h:'안타',w:'승',sv:'세이브'})[k]}`,'sk:'+G.year+':'+p.id+':'+fk); }
function mchEvClub(p,x,S){ if(!merchOn()||p.isP||p.team==null||period()!=='season'||!(x.hr||x.sb)||(S.hr||0)<20)return; const h=seasonTotal(p,G.year,'1군'), sb=(h&&h.sb||0)+(x.sb||0), c=Math.min(S.hr,sb)>=40?40:Math.min(S.hr,sb)>=30?30:Math.min(S.hr,sb)>=20?20:0; if(!c)return;
  const fk='s'+c+c; mchEvTrig(fk,p.team,p,MCH_SZ[fk],`${c}-${c}`,'sk:'+G.year+':'+p.id+':'+fk); }
function mchEvScan(){ const y=G.year, D=dobj(G.day);
  const A=G.awards&&G.awards[y], dl=A&&A.delivery&&A.delivery.mvp&&A.delivery.mvp.delivered; if(dl)for(const s of awSets(A)){ const x=s.mvp; if(!x||!dl[`${y} MVP:${x.id}`])continue; const p=G.players[x.id]; if(p&&p.team!=null)mchEvTrig('mvp',p.team,p,1.1,`${y} MVP`,'mvp:'+y+':'+x.id); }
  if(period()==='off'&&G.ps&&G.ps.done&&G.ps.champ!=null)mchEvTrig('champ',G.ps.champ,null,1.2,`${y} 우승`,'champ:'+y);
  if(D.m===2&&D.d>=3&&D.d<=9&&period()==='pre')for(const p of Object.values(G.players))if(p.team!=null&&p.lastY===y&&!p.foreign)mchEvTrig('ret',p.team,p,.85,'은퇴 시즌','ret:'+y+':'+p.id); } /* the first week after the Feb 1 last-season notices (09r) */
/* proposal numbers: forecast units at a launch day, plans with cost, sales range and stock risk */
function mchProdOf(x,p){ return x.pid==null?'goods':x.sz>=1.2&&p&&plPopM(p)>=75?'collab':'uni'; }
function mchBase(x){ const p=x.pid!=null?G.players[x.pid]:null, pop=p?plPopM(p):teamPop(x.tid), popF=clamp(Math.pow(pop/55,x.pid!=null?2.5:1.5),.3,3);
  const pr=MCH_PROD[x.prod||mchProdOf(x,p)]; return MCH_U0*popF*mchFanF(x.tid)*x.sz*mchFatigue(x.pid,x.sz)*mchPhaseF()*pr.n; }
const mchUnits=v=>Math.max(1000,Math.round(v/500)*500);
const mchPhi=z=>1/(1+Math.exp(-1.702*z));
const mchRisk=pr=>pr<.2?'낮음':pr<.4?'조금':pr<.65?'꽤 있음':'큼';
function mchPlans(P){ const pr=MCH_PROD[P.prod], ec=ecoIdx(), F=P.F, s=P.sig, lo=F*Math.exp(-.84*s), hi=F*Math.exp(.84*s);
  return MCH_PLAN.map(([l,m],i)=>{ const q=mchUnits(F*m), cost=Math.round((pr.fix+q*pr.c)*ec), a=Math.round(Math.min(q,lo)), b=Math.round(Math.min(q,hi));
    return {i,l,q,cost,a,b,ra:Math.round(a*pr.u*ec),rb:Math.round(b*pr.u*ec),risk:mchRisk(1-mchPhi(Math.log(q/F)/s))}; }); }
function mchProposal(x){ const p=x.pid!=null?G.players[x.pid]:null, prod=mchProdOf(x,p), base=mchBase({...x,prod}), F=mchUnits(base*mchTimeF(G.day-x.d0));
  return {v:2,id:x.id,k:x.k,tid:x.tid,pid:x.pid,sz:x.sz,txt:x.txt,d0:x.d0,y:x.y,prod,base,F,sig:mchSig(x.tid),nm:`${p?p.name+' ':`${tshort(x.tid)} `}${x.txt}`}; }
/* AI marketing policy: a big marketing budget or a PR-minded owner orders more, a profit-minded owner less */
function mchAiPlan(tid){ const t=team(tid), MK=G.mktT&&G.mktT[tid], mkt=MK&&Number.isFinite(MK.v)?MK.v:2000; const s=(mkt/2000-1)*.8+(t.owner==='pr'?.25:t.owner==='profit'?-.25:0); return s>.2?2:s<-.2?0:1; }
/* production is paid by pre-orders (the budget already nets goods sales against event spending, 19d b3OpsNow0): only an independent club needs the cash up front */
function mchAfford(tid,cost,me){ const t=team(tid); if(!t.indie)return true; if(me){ const S=G.spend||{}, free=Math.max(0,spendable(tid))-(S.fan||0)-Math.max(0,(S.etc||0)-(S.trC||0)); return free>=cost; } return (t.cash||0)>=cost; }
/* sales of one order (both sides). launch: the day the order starts selling. Returns the result row (also logged) */
function mchEvRun(P,i,o){ o=o||{}; const tid=P.tid, me=tid===ME(), t=team(tid), p=P.pid!=null?G.players[P.pid]:null, pr=MCH_PROD[P.prod], ec=ecoIdx(), plan=mchPlans(P)[i];
  const z=withRng(rngHash('mchEv',P.id,tid),()=>N(0,1)), D=Math.round(P.base*mchTimeF(G.day-P.d0)*Math.exp(z*P.sig)), q=plan.q, sold=Math.min(q,D);
  const rev=Math.round(sold*pr.u*ec), salv=Math.round((q-sold)*pr.c*ec*MCH_SALV), cost=plan.cost, share=p&&P.prod!=='goods'?Math.round(rev*MCH_PL_SH):0, club=rev+salv-share, missed=Math.max(0,Math.round((D-q)*pr.u*ec));
  if(me){ const S=G.spend=G.spend||{}; S.fan=(S.fan||0)+cost; S.fanIn=(S.fanIn||0)+club; S.goods=(S.goods||0)+club; }
  else { ledger(tid,'fan',cost,{me:false,ho:'팬 마케팅·구단 이벤트'}); ledger(tid,'fanIn',club,{inc:true,me:false,ho:'기념 유니폼 판매'}); }
  const out=D>=q, boom=D>=q*1.3, flop=sold<q*.7, PRc=prOf(tid);
  const fan=boom?2:out?1:0, pop=boom?.003:out?.001:0; if(PRc&&fan)PRc.fan=clamp(PRc.fan+fan,0,100); if(pop)t.pop=clamp((t.pop||1)+pop,.4,1.6);
  let mor=0; if(p){ mor=boom?3:out?2:1; p.mor=clamp((p.mor??60)+mor,0,100); if(share>0){ const H=(p.imgInc||[]).filter(r=>r[0]!==G.year), c=(p.imgInc||[]).find(r=>r[0]===G.year); H.push([G.year,(c?c[1]:0)+share]); p.imgInc=H.slice(-5); } }
  if(P.pid!=null){ const S=mchEvS(); (S.h[P.pid]=(S.h[P.pid]||[]).filter(r=>G.day-r[0]<365)).push([G.day,P.sz]); }
  const row={y:G.year,d:G.day,tid,pid:P.pid,nm:P.nm,prod:P.prod,plan:i,q,D,sold,rev,salv,cost,share,club,missed,auto:!!o.auto,out,boom};
  const L=mchEvS().L; L.unshift(row); if(L.length>80)L.length=80;
  if(me){ const M=G.memoL=G.memoL||[]; M.unshift({y:G.year,d:G.day,pid:P.pid,name:p?p.name:'',nm:P.nm,q,sold,inc:club,cost}); if(M.length>20)M.length=20; }
  const title=boom?`${P.nm} ${pr.l} 오픈런…온라인몰 서버 폭주`:out?`${P.nm} ${pr.l} 매진`:flop?`${P.nm} ${pr.l}, 재고 할인 판매`:`${P.nm} ${pr.l} 출시`;
  const body=boom?`예약 첫날 접속이 몰려 ${q.toLocaleString('ko-KR')}벌이 금세 동났습니다. 추가 제작 요청이 이어집니다.`:out?`${q.toLocaleString('ko-KR')}벌이 모두 팔렸습니다.`:flop?`${(q-sold).toLocaleString('ko-KR')}벌이 남아 할인 판매합니다.`:`${sold.toLocaleString('ko-KR')}벌이 팔렸습니다.`;
  if(me)news('구단',title,body,0,{ref:P.pid,tid}); else if(out||P.k==='champ')wire('구단',`${tshort(tid)} ${title}`,{tid,ref:P.pid});
  return row; }
function mchRunText(r){ return `${r.q.toLocaleString('ko-KR')}벌 발주, ${r.sold.toLocaleString('ko-KR')}벌 판매${r.out?' (매진)':''}. 판매 수입 ${money(r.rev+r.salv)}${r.salv?`(재고 할인 처분 ${money(r.salv)} 포함)`:''}, 제작비 ${money(r.cost)}${r.share?`, 선수 몫 ${money(r.share)}`:''}, 손익 ${money(r.club-r.cost)}.${r.missed?` 놓친 매출 약 ${money(r.missed)}.`:''}${r.boom?' 팬 여론 조금 상승.':r.out?' 팬 여론 약간 상승.':''}`; }
/* proposal day: our club gets a decision mail, other clubs decide by policy */
function mchEvOffer(x){ const P=mchProposal(x), tid=x.tid, S=mchEvS(), nk=x.y+':'+tid; if((S.n[nk]||0)>=MCH_MAX)return null; S.n[nk]=(S.n[nk]||0)+1;
  if(tid===ME())return mchEvMail(P);
  let i=mchAiPlan(tid); const PL=mchPlans(P); while(i>0&&!mchAfford(tid,PL[i].cost,false))i--; if(!mchAfford(tid,PL[i].cost,false))return null; return mchEvRun(P,i,{auto:true}); }
function mchEvMail(P){ const p=P.pid!=null?G.players[P.pid]:null, pr=MCH_PROD[P.prod], M=mchMkt(P.tid), PL=mchPlans(P), fanW=v=>v>=1.25?'큼':v>=1.05?'조금 큼':v>.9?'보통':'작음';
  const who=!p?`${tshort(P.tid)}이(가) ${P.txt}을(를) 차지했습니다.`:`${p.name}(${posLabel(p)}, ${p.age}세)이(가) ${P.k==='mvp'?`${P.y}시즌 MVP로 뽑혔습니다.`:P.k==='ret'?'올 시즌을 끝으로 은퇴합니다.':`${P.txt} 기록을 세웠습니다.`}`;
  const sit=`${who} 마케팅팀은 ${pr.l}을(를) 내자고 합니다.\n예상 수요 약 ${P.F.toLocaleString('ko-KR')}벌 · ${p?`선수 인기 ${popWord(plPopM(p))} · `:''}구단 팬 규모 ${fanW(mchFanF(P.tid))}. 결정이 늦을수록 관심이 식어 수요가 줄어듭니다.${M.empty?'\n마케팅팀이 비어 있어 예측이 크게 빗나갈 수 있습니다.':''}${p&&P.prod!=='goods'?`\n이름 마킹 판매 수입의 ${Math.round(MCH_PL_SH*100)}%는 선수 몫(초상권)으로 나갑니다.`:''}`;
  const opts=PL.map(x=>({l:`${x.l} ${x.q.toLocaleString('ko-KR')}벌`,fx:`제작비 ${money(x.cost)} · 예상 판매 ${x.a.toLocaleString('ko-KR')}~${x.b.toLocaleString('ko-KR')}벌(수입 ${money(x.ra)}~${money(x.rb)}) · 재고 위험 ${x.risk}`})).concat([{l:'제안 거절',fx:'비용도 수입도 없습니다.'}]);
  return evNew('memo',`${P.nm} ${pr.l} 제안`,sit,opts,{ref:P.pid,face:P.pid,from:'마케팅팀',data:P,def:3,exp:7}); }
function mchEvDaily(){ if(!merchOn())return; try{ mchEvScan(); }catch(e){ console.error(e); } if(!G.mchEv)return; const S=mchEvS(); if(!S.q.length)return;
  const due=S.q.filter(x=>x.due<=G.day); if(!due.length)return; S.q=S.q.filter(x=>x.due>G.day);
  for(const x of due){ const p=x.pid!=null?G.players[x.pid]:null; if(x.pid!=null&&(!p||p.team!==x.tid))continue; if(!team(x.tid))continue; try{ mchEvOffer(x); }catch(e){ console.error(e); } }
  for(const k of Object.keys(S.seen))if(G.day-S.seen[k]>400)delete S.seen[k]; }
/* old saves: pending memo decisions made before 12-16 keep the old rule (data without v) */
EVH.memo={ autoPick(e,pol){ return pol==='safe'?0:pol==='no'?3:1; },
  autoWhy(e,i){ return i===3?'비서 기준: 기념 상품 제안은 거절합니다.':`비서 기준: 마케팅팀 ${MCH_PLAN[i][0]}대로 진행합니다.`; },
  can(e,i){ const P=e.data||{}; if(P.v!==2)return memoCanLegacy(e,i); if(i>=3)return ''; const c=mchPlans(P)[i].cost; return mchAfford(G.user,c,true)?'':`쓸 수 있는 운영비가 부족합니다. 제작비 ${money(c)}.`; },
  pick(e,i){ const P=e.data||{}; if(P.v!==2)return memoPickLegacy(e,i); if(i>=3)return e.auto&&!e.deleg?'기한이 지나 제안이 만료됐습니다.':'기념 상품 제안을 거절했습니다.';
    const p=P.pid!=null?G.players[P.pid]:null; if(P.pid!=null&&(!p||p.team!==G.user))return '이제 우리 선수가 아닙니다.'; if(P.tid!==G.user)return '이제 우리 구단 일이 아닙니다.';
    const why=this.can(e,i); if(why)return why; return mchRunText(mchEvRun(P,i,{auto:!!e.auto})); } };
EV_POL.memo=[['judge','보통안 진행'],['safe','신중안 진행'],['no','늘 거절'],['self','직접 결정']]; /* judge (= 일상 결정 위임) runs the marketing team's 보통안 */
/* player's image income (선수 몫) of a season and the salary-talk line */
const imgIncOf=(p,y)=>{ const r=(p&&p.imgInc||[]).find(x=>x[0]===y); return r?r[1]:0; };
/* finance: self-sufficiency = own revenue / total revenue of a settlement (parent support and capital excluded from own revenue) */
function finSelfRatio(f){ if(!f||!Array.isArray(f.inc))return null; const I=sum(f.inc.map(x=>x[1])); if(!(I>0))return null; const own=sum(f.inc.filter(x=>finCatI(x[0])!=='par').map(x=>x[1])); return clamp(own/I,0,1); }
function finSelfPrev(tid,y){ const h=[...(G.history||[])].reverse().find(h=>h.y<y&&h.fins&&h.fins[tid]); return h?finSelfRatio(h.fins[tid]):null; }
/* owner trust from a better self-sufficiency (settlement, every parent-owned club): +1 from 5%p better, +2 from 15%p */
function finSelfTrust(tid,y,f){ if(!merchOn()||team(tid).indie)return 0; const a=finSelfRatio(f), b=finSelfPrev(tid,y); if(a==null||b==null)return 0; const d=a-b; return d>=.15?2:d>=.05?1:0; }
