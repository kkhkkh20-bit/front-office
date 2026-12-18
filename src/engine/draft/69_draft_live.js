/* ===== Draft media, showcase and draft-day room (owner 12-02) =====
   Mock drafts / consensus: media see a noisy view of true talent (hash noise, no main RNG). Versions on 8/1, 8/22, 9/5 and draft eve.
   Rumors: '<club> eyes <player>' from the club's real board (aiDraftScore over the consensus top DM_BOARD); RUM_TRUE share true, rest misdirection.
   Showcase: invites 7/25 (consensus top SCW_N), event 8/12. Measurables = real ratings + hash noise. Every AI club attends by rule
   (cost SCW_COST each) and its estimate sd on invited players x SCW_M_ATT; we get the same x SCW_M_ATT if we attend, x SCW_M_PUB from public numbers.
   This changes AI picks after 8/12 the same way for every club (documented change). All off while WORLD_BUILD (start world identical).
   Draft day: pick reactions are stored on the draft (d.rx) by doPick; pick-swap offers only reach the user in the live room and change
   nothing unless accepted, so AI outcomes stay identical without interaction. AI-AI draft-day swaps are not simulated. */
const DM_DAYS=[[8,1],[8,22],[9,5]], DM_TOP=60, DM_BOARD=40, DM_SD=[7,6,5,4];
const RUM_TRUE=.6, RUM_N=3;
const SCW_INV=[7,25], SCW_DAY=[8,12], SCW_N=24, SCW_COST=3, SCW_M_ATT=.85, SCW_M_PUB=.93;
const SC2_GAP=2; /* scout disagreement shown when the two grades are >= 2 rounds apart */
const DDT_P=.3, DDT_MAX=2, DDT_RD=3; /* draft-day offers: chance per user pick window, cap per draft, rounds 1..3 */
const DGRPK={C:'포수',IF:'내야',OF:'외야',SP:'선발',RP:'불펜'};
const dmU=(k,id)=>rngHash(k,id)/4294967296; /* uniform hash in [0,1) (u01 is bell-shaped) */
const dmOn=()=>typeof WORLD_BUILD==='undefined'||!WORLD_BUILD;
function dmPool(){ const d=G.draft, live=d&&!d.done&&d.y===G.year; return ((live?d.cls:G.draftClass)||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect&&p.team==null); }
/* consensus value: public view (visible tools, record) mixed with true talent seen through hash noise; hidden talent stays hidden */
function dmConsV(p,v){ const pot=p.pot-(p.hidT||0); return pot*.75+ovr(p)*.25+amDraftAdj(p)*1.5+hn('dmc0:'+G.year,p.id)*3+hn('dmc:'+G.year+':'+v,p.id)*DM_SD[clamp(v,0,3)]; }
function dmRank(v,pool){ return (pool||dmPool()).map(p=>({p,s:dmConsV(p,v)})).sort((a,b)=>b.s-a.s).map(x=>x.p); }
function dmOf(){ const M=G.dmock; return M&&M.y===G.year&&Array.isArray(M.V)?M:null; }
function dmLast(){ const M=dmOf(); return M&&M.V.length?M.V[M.V.length-1]:null; }
/* consensus rank (1-based) from the latest mock, else the press rank; null = outside the published list */
function dmConsRank(id){ const V=dmLast(); if(V){ const i=V.rk.indexOf(id); return i<0?null:i+1; } const p=G.players[id]; return p&&p.press?p.press:null; }
/* media mock: first round in real order, best consensus name with a small public team-need nudge.
   QC 12-18: territorial (1차) picks are in the mock as well: the club takes its best home prospect in the consensus when he ranks inside the top N of those left
   (the aiTerrPick bar, N = clubs x 1.5), else it passes. Entry [tid,id,0,no,1]; that player is no longer offered to the regular rounds. Hash-free, no RNG */
function dmMock(rk){ const plan=(draftPlan()||[]).filter(k=>k.rd===1||k.rd===0); const left=rk.slice(), out=[], terrN=Math.round(G.teams.length*1.5);
  for(const k of plan){ if(k.terr){ const i=left.findIndex(p=>terrHas(k.tid,p)); if(i>=0&&i<terrN){ const p=left.splice(i,1)[0]; out.push([k.tid,p.id,0,k.no,1]); } continue; }
    const need=draftNeed(k.tid); let bi=0,bs=-1e9; for(let i=0;i<Math.min(left.length,8);i++){ const s=-i+(need[dGrp(left[i])]||0)*1.2; if(s>bs){bs=s;bi=i;} } const p=left.splice(bi,1)[0]; if(!p)break; out.push([k.tid,p.id,k.rd,k.no]); }
  return out; }
/* rumors from AI clubs' real boards: truth = their current top choice; misdirection = another consensus name */
function dmRumors(v,rk){ const top=rk.slice(0,DM_BOARD), L=[]; const clubs=G.teams.map(t=>t.id).filter(t=>t!==ME()).sort((a,b)=>dmU('dmrc'+G.year+':'+v,a)-dmU('dmrc'+G.year+':'+v,b)).slice(0,RUM_N);
  for(const c of clubs){ const need=draftNeed(c); let best=null,bs=-1e9; for(const p of top){ const s=aiDraftScore(c,p,need); if(s>bs){bs=s;best=p;} } if(!best)continue;
    const t=dmU('dmrt'+G.year+':'+v,c)<RUM_TRUE; let id=best.id; if(!t){ const alt=top.slice(0,15).filter(p=>p.id!==best.id); if(!alt.length)continue; id=alt[Math.floor(dmU('dmra'+G.year+':'+v,c)*alt.length)].id; }
    const u=dmU('dmrq'+G.year+':'+v,c), cr=t?(u<.6?2:u<.9?1:0):(u<.25?2:u<.6?1:0); L.push({tid:c,id,t:t?1:0,cr,v}); }
  return L; }
function dmPublish(v,quiet){ if(!dmOn())return null; const pool=dmPool(); if(pool.length<10)return null; const rk=dmRank(v,pool);
  let M=dmOf(); if(!M)M=G.dmock={y:G.year,V:[],R:[]}; if(M.V.some(x=>x.v===v))return null;
  const V={v,d:G.day,rk:rk.slice(0,DM_TOP).map(p=>p.id),mk:dmMock(rk)}; M.V.push(V);
  const R=v>=1?dmRumors(v,rk):[]; M.R=(M.R||[]).concat(R).slice(-12);
  if(!quiet){ const nm=id=>{ const p=G.players[id]; return p?`${p.name}(${p.school||p.region||''}, ${posLabel(p)})`:''; };
    const first=V.mk.find(x=>x[2]===1&&!x[4]), firstName=G.players[first?.[1]]?.name;
    news('드래프트',`${G.year} 모의 드래프트 ${v+1}차${firstName?`: 1순위 ${firstName}`:''}`,`언론 모의 드래프트입니다. 공개 기록과 현장 평판으로 매긴 순위라 실제와 다를 수 있습니다.\n\n${V.mk.slice(0,5).map(x=>`${x[4]?'1차 지명':`${x[2]===0?'우선 ':''}${x[3]}순위`} ${tshort(x[0])}: ${nm(x[1])}`).join('\n')}\n\n전체 모의 지명과 유망주 순위: 신인 드래프트 › 모의 드래프트`,0);
    for(const r of R){ const p=G.players[r.id]; if(p)news('드래프트',`[소문] ${tshort(r.tid)}, ${p.name} 노린다`,`${['업계 추측','업계 소문','구단 관계자 전언'][r.cr]}: ${tname(r.tid)}이(가) ${p.name}(${posLabel(p)})을(를) 1순위 후보로 본다는 이야기가 돕니다.`,0,{tid:r.tid}); } }
  return V; }
/* old save / missed dates: make sure the draft has a consensus (silent, no RNG) */
function dmEnsure(){ if(!dmOn()||dmLast())return; dmPublish(3,true); }
/* ---------- showcase ---------- */
function scwOf(){ const S=G.scw; return S&&S.y===G.year?S:null; }
function scwInvite(){ if(!dmOn()||scwOf())return; const pool=dmPool().filter(p=>!p.ovsRet); if(pool.length<SCW_N)return; const L=dmRank(0,pool).slice(0,SCW_N);
  G.scw={y:G.year,ids:L.map(p=>p.id),d:KD(SCW_DAY[0],SCW_DAY[1]),att:null,m:null};
  news('드래프트',`${G.year} 드래프트 쇼케이스 초청 ${SCW_N}명`,`${dmd(G.scw.d)} 공개 쇼케이스에서 상위 유망주 ${SCW_N}명의 구속·타구 속도·주력·송구를 잽니다. 아마추어 스카우트가 있는 구단은 현장에 보낼 수 있습니다.`,0);
  if(!G.unemp)mail('스카우트팀',`쇼케이스 ${dmd(G.scw.d)}: 참석할까요?`,`초청 ${SCW_N}명. 현장에 가면(${money(SCW_COST)}) 측정값과 함께 직접 보고 평가 폭이 더 좁아집니다. 안 가도 공개 숫자는 받습니다.`,{kind:'업무',imp:true,acts:[{l:'쇼케이스 보기',a:'dview',v:'show'}]}); } /* cafe 12-08 (보더룩): the invite is an important notice so advancing stops on it */
/* who: 'gm' or a scout id; null cancels. Only before the event */
function scwAttend(who){ const S=scwOf(); if(!S||S.m||G.unemp||G.day>S.d)return '쇼케이스 참석을 정할 수 없습니다.'; if(who==null||who===''){ S.att=null; return ''; }
  if(who!=='gm'&&!clubAmScouts(G.user).some(s=>String(s.id)===String(who)))return '현재 아마추어 담당 스카우트를 찾을 수 없습니다.'; S.att=who==='gm'?'gm':String(who); S.attNm=who==='gm'?null:((G.scouts||[]).find(s=>String(s.id)===String(who))||{}).name||null; return ''; }
function scwWho(S){ S=S||scwOf(); if(S&&S.m&&S.A){ if(G.unemp||!S.A[G.user])return null; return (S.W&&S.W[G.user])||'스카우트'; } /* after the event: the club's own record (QC 12-18) */
  if(!S||!S.att)return null; if(S.att==='gm')return '단장'; const s=(G.scouts||[]).find(x=>String(x.id)===S.att); return s?s.name+' 스카우트':'스카우트'; }
/* measurables from current ratings + fixed hash noise (same numbers for every club) */
function scwMeas(p){ const k='scw'+G.year, r=p.r||{}, n=t=>hn(k+t,p.id);
  if(p.isP)return {v:Math.round(Math.min(162,veloOf(p)+n('v')*1.2)),sp:Math.round(2150+((r.stf||40)-40)*18+n('s')*60),st:Math.round(clamp(58+((r.ctl||40)-40)*.7+n('c')*3,35,80))};
  const armB={C:3,SS:3,RF:4,CF:2,'3B':2}[p.pos]||0;
  return {ev:Math.round(clamp(143+((r.pow||45)-45)*.9+((r.con||45)-45)*.2+n('e')*2.5,115,175)),sp:Math.round(clamp(4.30-((r.spd||45)-50)*.012+n('r')*.04,3.85,4.9)*100)/100,arm:Math.round(clamp(122+((r.def||45)-45)*.6+armB+n('a')*3,100,150))}; }
/* QC 12-18: attendance is decided per club on the event day. A club attends with a scout on staff that day: ours sends the chosen person
   (another amateur scout if he has left, none -> absent, no fee); an AI club sends any amateur scout it has. S.A[tid]=1/0 keeps the
   club's record, so a later GM move does not swap effects. No invited player left to measure -> the event is cancelled (no fee, no record). */
function scwSub(){ return clubAmScouts(G.user).slice().sort((a,b)=>effSkill(b)-effSkill(a)||String(a.id).localeCompare(String(b.id)))[0]||null; }
function scwRun(){ const S=scwOf(); if(!dmOn()||!S||S.m)return; S.m={}; S.info={};
  // An invitation does not keep a signed or withdrawn player eligible.
  const eligible=new Set(dmPool().map(p=>p.id));
  for(const id of S.ids)if(eligible.has(id)){ const p=G.players[id]; S.m[id]=scwMeas(p); S.info[id]={name:p.name,isP:!!p.isP,pos:posLabel(p),school:p.school||''}; }
  const P=S.ids.map(id=>G.players[id]).filter(p=>p&&S.m[p.id]);
  if(!P.length){ S.cx=1; S.A={}; news('드래프트',`${G.year} 드래프트 쇼케이스 취소`,`초청 선수가 모두 빠져 ${dmd(S.d)} 쇼케이스가 열리지 않았습니다. 참가비는 없습니다.`,0);
    if(!G.unemp)mail('스카우트팀','쇼케이스 취소',`측정할 초청 선수가 남지 않아 ${dmd(S.d)} 쇼케이스가 취소됐습니다. 참가비는 나가지 않았고 평가 보정도 없습니다.`,{kind:'업무'}); return; }
  S.A={}; let gone=null, reassigned=false, sub=null, nAi=0;
  for(const t of G.teams){ let on=0;
    if(t.id===ME()){ let w=null; if(S.att==='gm')w='단장'; else if(S.att){ const s=(G.scouts||[]).find(x=>String(x.id)===S.att); if(s&&(s.role||'am')==='am'&&s.region)w=s.name+' 스카우트'; else { reassigned=!!s; gone=s?.name||S.attNm||'담당'; sub=scwSub(); if(sub)w=sub.name+' 스카우트'; } }
      if(w){ on=1; (S.W=S.W||{})[t.id]=w; ledgerMe('etc',SCW_COST); } }
    else { on=clubAmScouts(t.id).length?1:0; if(on){ ledger(t.id,'etc',SCW_COST); nAi++; } }
    S.A[t.id]=on; }
  const fp=P.filter(p=>p.isP).sort((a,b)=>S.m[b.id].v-S.m[a.id].v)[0], fb=P.filter(p=>!p.isP).sort((a,b)=>S.m[b.id].ev-S.m[a.id].ev)[0];
  news('드래프트',`쇼케이스: ${fp?`${fp.name} ${S.m[fp.id].v}km`:''}${fp&&fb?' · ':''}${fb?`${fb.name} 타구 ${S.m[fb.id].ev}km`:''}`,`${G.year} 드래프트 쇼케이스 측정 결과가 공개됐습니다. 초청 ${P.length}명.`,0);
  if(!G.unemp){ const me=S.A[G.user], w=scwWho(S), sw=gone?(sub?`${gone} 스카우트가 ${reassigned?'아마추어 담당에서 빠져':'팀을 떠나'} ${sub.name} 스카우트가 대신 다녀왔습니다. `:`${gone} 스카우트가 ${reassigned?'아마추어 담당에서 빠졌고':'팀을 떠났고'} 대신 보낼 아마추어 스카우트가 없어 참석하지 못했습니다. 참가비는 나가지 않았습니다. `):'';
    mail('스카우트팀',`쇼케이스 결과${me&&w?` · ${w} 참석`:gone?' · 불참':''}`,sw+(me?`${w||'우리 스카우트'}이(가) 현장에서 봤습니다. 초청 선수 평가 폭이 좁아졌습니다(오차 x${SCW_M_ATT}).`:`현장에 가지 않아 공개 숫자만 받았습니다(오차 x${SCW_M_PUB}). 다른 구단 ${nAi}곳이 참석했습니다.`),{kind:'업무',acts:[{l:'결과 보기',a:'dview',v:'show'}]}); } }
/* old save (event done before S.A): the record was kept only for the user club, so give it to the club the user runs at load time; every other club attended
   (the old rule). Idempotent, no RNG */
function scwMigrate(){ const S=G.scw; if(!S||!S.m||S.A)return; S.A={}; for(const t of G.teams)S.A[t.id]=t.id===G.user&&!G.unemp?(S.att?1:0):1;
  if(S.att&&!G.unemp&&!(S.W&&S.W[G.user]!=null)){ const s=S.att==='gm'?null:(G.scouts||[]).find(x=>String(x.id)===S.att); (S.W=S.W||{})[G.user]=S.att==='gm'?'단장':s?s.name+' 스카우트':'스카우트'; } }
/* estimate sd multiplier for an invited prospect after the showcase (prosSd for us, aiDraftSd for AI) */
function scwM(p,tid){ if(!dmOn())return 1; const S=G.scw; if(!S||!S.m||S.y!==G.year||!p||!S.m[p.id])return 1; if(S.A)return S.A[tid]?SCW_M_ATT:SCW_M_PUB; return tid===G.user&&!G.unemp?(S.att?SCW_M_ATT:SCW_M_PUB):SCW_M_ATT; }
/* ---------- daily ---------- */
function dmDaily(day){ if(!dmOn()||!G.cal||G.cal.draft==null||day>=G.cal.draft)return;
  try{ if(day===KD(SCW_INV[0],SCW_INV[1]))scwInvite(); if(day===KD(SCW_DAY[0],SCW_DAY[1]))scwRun(); }catch(e){ console.error(e); }
  try{ const i=DM_DAYS.findIndex(([m,dd])=>day===KD(m,dd)); if(i>=0)dmPublish(i); else if(day===G.cal.draft-1)dmPublish(3); }catch(e){ console.error(e); } }
/* ---------- scout disagreement ---------- */
let _sc2=null;
function sc2Cut(){ const k=G.year+':'+G.day+':'+(G.scouts||[]).length; if(_sc2&&_sc2.g===G&&_sc2.k===k)return _sc2.v; const v=dmPool().map(p=>scoutReport(p).ofp).filter(x=>x!=null).sort((a,b)=>b-a); _sc2={g:G,k,v}; return v; }
function sc2Rd(est){ const V=sc2Cut(), n=G.teams.length; let i=0; while(i<V.length&&V[i]>est)i++; return Math.floor(i/n)+1; }
const sc2RdTxt=r=>r>DRAFT_ROUNDS?'지명 밖':r+'라운드';
/* two of our amateur scouts' grades, only when they differ by SC2_GAP rounds or more. Second opinion = another amateur scout,
   error from his own skill and area familiarity (his own region 1x, other regions 1.25x) */
function scoutSplit(p,rp){ if(!p||!p.prospect)return null; rp=rp||scoutReport(p); if(rp.ofp==null||!rp.sc)return null;
  const A=(G.scouts||[]).filter(s=>(s.role||'am')==='am'); if(A.length<2)return null; const a=A.find(s=>s.id===rp.sc.id)||A[0];
  const b=A.filter(s=>s.id!==a.id).sort((x,y)=>(y.region===p.region)-(x.region===p.region)||effSkill(y)-effSkill(x)||String(x.id).localeCompare(String(y.id)))[0]; if(!b)return null;
  const sd=scSd(Object.assign({},b,{skill:effSkill(b)}),p)*(b.region===p.region?1:1.25)*draftVis(p);
  const e2=clamp(r5(p.pot-(p.hidT&&u01('sc2h'+b.id,p.id)>=.2?p.hidT:0)+hn('sc2'+b.id+':'+G.year,p.id)*sd),20,80);
  const r1=sc2Rd(rp.ofp-.01), r2=sc2Rd(e2-.01); if(Math.abs(r1-r2)<SC2_GAP||Math.min(r1,r2)>3)return null;
  return {a:{nm:a.name,rd:r1},b:{nm:b.name,rd:r2,home:b.region===p.region}}; }
/* ---------- draft-day reactions (called by doPick before the pick is applied) ---------- */
function draftRxAdd(d,pk,p){ if(!dmOn()||!d||!pk||!p)return; const n=d.picks.slice(0,d.cur).filter(x=>x.pid>0).length+1, cr=dmConsRank(p.id), K=[];
  if(cr!=null&&cr-n>=12&&n<=40||cr==null&&n<=30)K.push('reach'); if(cr!=null&&cr<=15&&n-cr>=6)K.push('slide');
  try{ const nd=draftNeed(pk.tid), g=dGrp(p); if((nd[g]||0)>=1&&Object.values(nd).every(v=>v<=nd[g]))K.push('need:'+g); }catch(e){}
  const M=dmOf(); if(M&&(M.R||[]).some(r=>r.tid===pk.tid&&r.id===p.id))K.push('rum');
  d.rx=d.rx||{}; d.rx[p.id]=[n,cr,K]; }
function draftRxTxt(pid){ const d=G.draft, x=d&&d.rx&&d.rx[pid]; if(!x)return []; const [n,cr,K]=x; return K.map(k=>k==='reach'?(cr?`예상보다 이른 지명 · 모의 ${cr}위`:'예상보다 이른 지명 · 모의 순위 밖'):k==='slide'?`대어가 미끄러졌다 · 모의 ${cr}위`:k==='rum'?'소문대로':k.startsWith('need:')?`${DGRPK[k.slice(5)]||''} 보강이 급했던 팀`:'').filter(Boolean); }
/* ---------- draft-day pick swaps (existing pick ledger pkSet; value curve PK_V x pkR1Mul at the real slot) ---------- */
function ddtVal(tid,k){ const sl=k.no-1, t=team(tid); const m=k.rd===1?(planPickMul(t)||1):1; return (PK_V[k.rd-1]||.05)*(k.rd===1?pkR1Mul(sl)*m:1.3-.06*sl); }
function ddtOk(k){ return k&&k.rd>=1&&k.rd<=DDT_RD+1&&!k.terr&&!k.pri&&!(k.pid>0)&&!k.pass; }
/* returns the new offer or null. Called by the live room before each AI pick; nothing changes unless the user accepts */
function ddtMaybe(){ const d=G.draft; if(!dmOn()||!d||d.done||d.offer||G.unemp||(d.offN||0)>=DDT_MAX||draftRestOf())return null;
  const me=G.user, i=d.picks.findIndex((k,j)=>j>=d.cur&&k.tid===me); if(i<0)return null; const K=d.picks[i]; if(!ddtOk(K)||K.rd>DDT_RD)return null;
  const gap=i-d.cur; if(gap<1||gap>3)return null; d.offK=d.offK||[]; if(d.offK.includes(i))return null; d.offK.push(i);
  if(dmU('ddt'+G.year,i)>=DDT_P)return null; const later=(tid,j0,rd)=>d.picks.findIndex((k,j)=>j>j0&&k.tid===tid&&ddtOk(k)&&k.rd>rd);
  const down=dmU('ddtk'+G.year,i)<.5; let of=null;
  if(down){ /* an AI club behind us trades up into our slot */ for(let j=i+1;j<Math.min(d.picks.length,i+5);j++){ const k=d.picks[j]; if(k.tid===me||!ddtOk(k)||k.rd!==K.rd)continue; const s=later(k.tid,j,k.rd); if(s<0)continue;
      const give=ddtVal(k.tid,k)+ddtVal(k.tid,d.picks[s]), want=ddtVal(k.tid,K); if(give>=want*.8&&give<=want*1.15){ of={k:'down',tid:k.tid,get:[j,s],give:[i]}; break; } } }
  else { /* an AI club just ahead of us trades down */ for(let j=d.cur;j<i;j++){ const k=d.picks[j]; if(k.tid===me||!ddtOk(k))continue; const s=later(me,i,K.rd); if(s<0)continue;
      const give=ddtVal(k.tid,k), get=ddtVal(k.tid,K)+ddtVal(k.tid,d.picks[s]); if(get>=give*.95&&get<=give*1.3){ of={k:'up',tid:k.tid,get:[j],give:[i,s]}; break; } } }
  if(!of)return null; d.offer=of; d.offN=(d.offN||0)+1; return of; }
function ddtSwap(j,to){ const d=G.draft, k=d.picks[j]; const orig=k.from??k.tid; try{ pkSet(pkKey(k.rd,orig,G.year),to); }catch(e){} k.tid=to; if(orig===to)delete k.from; else k.from=orig; }
function ddtAnswer(yes){ const d=G.draft, of=d&&d.offer; if(!of)return ''; delete d.offer; if(!yes){ addLog(`${tshort(of.tid)}의 지명권 맞교환 제안을 거절했습니다.`); return ''; }
  if([...of.get,...of.give].some(j=>j<d.cur||!ddtOk(d.picks[j])))return '이미 지난 순번이라 거래할 수 없습니다.';
  // Check both sides before changing the first pick or the ownership ledger.
  if(d.done||G.unemp||of.tid===G.user||of.get.some(j=>d.picks[j].tid!==of.tid)||of.give.some(j=>d.picks[j].tid!==G.user))
    return '구단 또는 지명권 소유자가 바뀌어 거래할 수 없습니다.';
  const tx=L=>L.map(j=>dpkTxt(d.picks[j])).join('+'); const a=tx(of.give), b=tx(of.get);
  of.give.forEach(j=>ddtSwap(j,of.tid)); of.get.forEach(j=>ddtSwap(j,G.user));
  news('드래프트',`드래프트 당일 거래: ${tshort(G.user)}·${tshort(of.tid)} 지명권 맞교환`,`${tname(G.user)}이(가) ${a}을(를) ${tname(of.tid)}에 주고 ${b}을(를) 받았습니다.`,0,{tid:of.tid});
  addLog(`지명권 맞교환: ${a} → ${tshort(of.tid)}, ${b} 받음.`); return ''; }
function ddtExpire(){ const d=G.draft, of=d&&d.offer; if(of&&[...of.get,...of.give].some(j=>j<d.cur))delete d.offer; }
