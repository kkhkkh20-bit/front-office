/* 12-19 (cafe 1154): hand one player's extension talk to the 운영팀 (engine delegateExtOne). The button sits next to 연장 협상;
   after this season's try it shows the result (the full reason is in the 운영팀 letter and the title). */
function extDlgBtn(p,cls){ if(!p||typeof delegateExtBlock!=='function')return ''; const D=p.dlgExt&&p.dlgExt.y===extSeasonKey()?p.dlgExt:null;
  if(D&&!p.extNext)return `<span class="pill" title="${esc(D.msg||'')}">운영팀 ${D.st==='fail'?'결렬':'보류'}</span>`;
  return delegateExtBlock(p)?'':`<button class="${cls||'tc-i'}" data-a="extDlg" data-v="${p.id}" title="운영팀이 다른 구단과 같은 기준으로 바로 협상합니다(선수당 시즌에 한 번)">운영팀 위임</button>`; }
/* FA list position filter (cafe 12-02): main position, pitchers split into starters and relievers */
const FA_PP=['SP','RP','C','1B','2B','3B','SS','LF','CF','RF','DH'], FA_PPL={SP:'선발',RP:'불펜',C:'포수','1B':'1루수','2B':'2루수','3B':'3루수',SS:'유격수',LF:'좌익수',CF:'중견수',RF:'우익수',DH:'지명타자'};
function faPPok(p){ const k=UI.faPP||'all'; if(k==='all')return true; if(p.isP)return k===(isSPr(p)?'SP':'RP'); return p.pos===k; }
function faFinalControls(p){
  const f=faFinalRecord(p.id),ll=G.fa?.mk?.[p.id]?.ll;
  const showLL=ll&&(ll.tid==null||ll.tid===G.user)&&G.day<=ll.until;
  if(!f&&!showLL)return '';
  const why=showLL?agLastLookBlock(p.id):'';
  const match=showLL?`<button class="btn primary" data-a="faLL" data-v="${faLLValue(p.id)}" ${why?'disabled':''}>라스트 룩 맞추기 (${ll.years}년 연 ${money(ll.annual)})</button>`:'';
  const lastLook=showLL?`${why?`<p class="small bad keep" role="status">${esc(why)}</p>`:''}<div class="row">${match}</div>`:'';
  if(!f){
    if(why||ll.tid!==G.user)return lastLook;
    return `<div class="note keep fa-final-decision" role="status">
      <b>라스트 룩 · ${dsh(ll.until)}까지 답변 필요</b>
      <p class="small keep">조건을 맞춰 결재하면 바로 계약합니다. 거절하면 영입을 포기합니다.</p>
      <div class="talk">${match}<button class="btn small" data-a="faLLDrop" data-v="${faLLValue(p.id)}">마지막 제안 거절</button></div>
    </div>`;
  }
  const turn=f.q.turn||0,rev=faFinalActionRev(f.q),offer=G.fa.offers?.[p.id];
  const bids=turn?[...f.q.bids].sort((a,b)=>faScore(p,b)-faScore(p,a)).slice(0,3):[];
  return `<div class="note keep fa-final-decision" role="status">
    <b>${turn?`경쟁 구단 추가 입찰 ${turn} · 답변 필요`:'FA 최종 답변이 필요합니다'}</b>
    ${bids.length?`<p class="small keep">새 경쟁 조건: ${bids.map(b=>`${esc(tshort(b.tid))} ${b.years}년 연 ${money(b.annual)}`).join(' · ')}</p>`:''}
    <p class="small keep">조건을 올리면 경쟁 구단도 다시 제안할 수 있습니다. 답하기 전에는 날짜와 계약이 넘어가지 않습니다.</p>
    ${offer?.rej?'<p class="small warn keep">선수가 거절한 조건입니다. 그대로 유지해도 계약이 보장되지는 않습니다.</p>':''}
    <div class="talk">
      <button class="btn small primary" data-a="faFinalKeep" data-v="${p.id}:${rev}">${f.q.bid&&offScore(offer||{})>offScore(f.q.bid)?'수정 조건으로 입찰':'현재 조건 유지·경쟁 마무리'}</button>
      <button class="btn small" data-a="faFinalDrop" data-v="${p.id}:${rev}">영입 포기</button>
    </div>
  </div>${lastLook}`;
}
/* ---------- FA 센터 ---------- */
function agAv(ag,expr){ return avImg({persona:'agent',pid:'agt'+ag.id+ag.name,age:agAge(ag),female:!!ag.female,expr:expr||null,name:ag.name}); }
function agentAv(p,expr){ const ag=agentOf(p); return ag?agAv(ag,expr):avImg(p); } /* 에이전트가 없으면 선수 본인 얼굴 */
/* 에이전트 소개 한 줄: 규모 · 스타일 · 친분 · 우리와 계약 실적 */
function agLine(ag){ if(ag.self)return `<span class="pill">${AG_STYLE.self.l}</span><span class="small muted">에이전트 없음 · 수수료 없음</span>`; const st=AG_STYLE[ag.style]||AG_STYLE.rel; const r=agRel(ag); const dl=(ag.deals&&ag.deals[G.user])||0;
  return `<span class="pill ${ag.size==='big'?'acc':''}">${AG_SIZE[ag.size]}</span><span class="pill" title="${esc(st.d)}">${st.l}</span><span class="pill ${r>=60?'good':r<40?'bad':''}">친분 ${agRelLab(r)}</span>${dl?`<span class="small muted">우리와 계약 ${dl}건</span>`:''}`; }
function agClients(ag){ const F=G.fa; if(!F)return []; return F.pool.map(id=>G.players[id]).filter(p=>p&&p.team==null&&agentOf(p)===ag).sort((a,b)=>ovr(b)-ovr(a)); }
/* 에이전트 명단: 이번 겨울 누가 어떤 고객을 맡았는지, 우리와 친분은 어떤지 */
function agDirCard(){ const A=agActive().map(ag=>({ag,n:agClients(ag).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n||a.ag.id-b.ag.id).map(x=>x.ag); const rows=A.map(ag=>{ const cl=agClients(ag); return `<div class="agr">${agAv(ag)}<div class="agm"><b>${esc(ag.name)} <span class="small muted">${esc(ag.firm)}</span></b><span class="agl">${agLine(ag)}</span><span class="small">${cl.length?`이번 겨울 고객 ${cl.length}명: ${cl.slice(0,4).map(p=>`<button class="lnk" data-a="faSel" data-v="${p.id}">${esc(p.name)}</button>`).join(', ')}${cl.length>4?' 등':''}`:'<span class="muted">이번 겨울 FA 고객 없음</span>'}</span></div></div>`; }).join('');
  return `<section class="card"><div class="row between"><h2 class="sec">이번 겨울 FA 에이전트</h2><button class="tc-i" data-a="go" data-v="transfer:agents">전체 명단</button></div><div class="agdir">${rows||'<p class="small muted">FA 고객을 맡은 에이전트가 없습니다.</p>'}</div>
    <details class="frule"><summary class="small">에이전트 규칙 보기</summary><ul class="small muted"><li>대형 에이전시는 자존심이 셉니다. 낮은 제안, 역제안 무시, 협상 결렬은 친분을 크게 깎습니다.</li><li>친한 에이전트는 협상 전에 고객을 먼저 보여 줍니다.</li><li>대어 FA는 며칠마다 다른 구단 제안을 모아 다시 묻습니다. 대어일수록 오래 걸립니다.</li><li>마지막에 우리 제안이 조금 밀리면, 친한 에이전트는 같은 조건을 맞출 기회를 줍니다.</li><li>친분은 해마다 조금씩 보통으로 돌아옵니다. 같은 회사 동료에게도 조금 번집니다.</li><li>에이전트가 없는 선수는 본인이 직접 협상합니다. 요구가 소박하고 원소속 구단 정을 크게 봅니다.</li></ul></details></section>`; }
function faHeat(id){ return Object.keys((G.fa&&G.fa.ai[id])||{}).length; }
/* Explain the stored market grade; never recalculate ranks after clubs have lost their FA players. */
function faGradeInfo(p){ const grade=p.faGrade||'-', n=faPriorN(p); let label='기준 미보관', detail='등급 산정 당시의 순위 기록이 없습니다. 저장된 등급을 표시합니다.';
  if(grade==='C'&&p.age>=35){ label='35세 이상'; detail='만 35세 이상 신규 FA는 C등급입니다.'; }
  else if(grade==='C'&&n>=2){ label='3번째 FA 이상'; detail='세 번째 이상 FA는 C등급입니다.'; }
  else if(grade==='C'&&n===1&&p.faPrevGrade==='C'){ label='재FA'; detail='두 번째 FA · 이전 C등급을 유지합니다.'; }
  else if(grade==='B'&&n===1){ label='재FA'; detail='두 번째 FA의 보상 기준을 적용한 B등급입니다.'; }
  else if(n===0&&p.faRank&&Number.isInteger(p.faRank.tm)&&p.faRank.tm>0&&Number.isInteger(p.faRank.lg)&&p.faRank.lg>0){ label='첫 FA'; detail=`첫 FA · 등급 산정 연봉 순위: 구단 ${p.faRank.tm}위 / 리그 ${p.faRank.lg}위. 최근 3년 연봉 기록을 기준으로 합니다(기록이 적으면 보유 기록 사용).`; }
  if(n>0&&Number.isInteger(p.lastFA))detail+=` 이전 FA 기록: ${p.lastFA}년${Number.isInteger(G.startY)&&p.lastFA<G.startY?' (게임 시작 전 설정)':''}.`;
  return {label,detail:`FA 보상 ${grade}등급\n${detail}`}; }
function faGradeChip(p){ const x=faGradeInfo(p); return `<button type="button" class="fa-grade gl" data-fa-grade="${p.id}" data-tip="${esc(x.detail)}" aria-label="FA 보상 ${esc(p.faGrade||'-')}등급 · ${esc(x.label)} · 설명 보기"><span class="fa-grade-letter">${esc(p.faGrade||'-')}</span><span class="fa-grade-label">${esc(x.label)}</span></button>`; }
function faBig(p){ const o=G.fa.offers[p.id]; const ai=Object.keys(G.fa.ai[p.id]||{}).map(Number); const rp=scoutReport(p); const h=curLine(p);
  const st=!h?'기록 없음':yrTag(h)+' '+(p.isP?(h.outs?`ERA ${pRate(h).era.toFixed(2)} · ${ipStr(h.outs)}이닝`:'-'):(h.pa?`OPS ${fmt3(bRate(h).ops)} · ${h.hr}홈런`:'-'));
  return `<div class="fab-c ${UI.faSel===p.id?'on':''}"><div class="fab-h">${avImg(p,true)}<div>${faGradeChip(p)}<b>${esc(p.name)}</b>${glassPill(p)}<span>${posLabel(p)} · ${p.age}세 · ${tshort(p.faFrom)}</span><span>${st}</span>${faJapanLink(p,true)}</div><b class="pc-ov" style="--c:${rcol(rp.cur)}">${dvG(rp.cur,rp.exact)}</b></div>
    <div class="fab-r"><span class="small muted">요구</span><b>${p.ask.years}년 연 ${money(p.ask.annual)}</b>${p.ask0&&p.ask.annual<p.ask0?`<span class="small muted">처음 ${money(p.ask0)}에서 낮춤</span>`:""}</div>
    <div class="fab-r"><span class="small muted">영입 경쟁</span><span class="heat"><i style="width:${Math.min(100,ai.length*20)}%"></i></span><span class="fab-t">${ai.slice(0,5).map(t=>badge(t,16)).join('')||'<span class="small muted">아직 없음</span>'}</span></div>
    ${o?`<div class="note ${o.rej?'bad':faOutBlocked(G.user,p)?'warn':'good'}">우리 제시 ${o.terms?termsTxt(o.terms,true):`${o.years}년 연 ${money(o.annual)}`}${o.rej?' · 선수가 거절한 조건입니다(계약되지 않음). 조건을 올려 다시 제안하세요':faOutBlocked(G.user,p)?' · 외부 FA 한도를 채워 효력이 없습니다':''}</div>`:''}
    <button class="btn small" data-a="faSel" data-v="${p.id}">${UI.faSel===p.id?'닫기':'협상'}</button></div>`; }
/* 다른 구단 최고 조건 풀이(42_agents faRivalView): 기간 · 총액 · 연평균(상한 반영) · 계약금+연봉 나눔, 우리 요구 조건과 앞서는 데 필요한 환산 연봉을 한 기준으로(제보 11-20) */
function faRivalHtml(p,btn){ let V=null; try{ V=faRivalView(p.id); }catch(e){} if(!V)return ''; const pc=x=>Math.max(1,Math.round(x*100));
  const who=(V.named?esc(tname(V.tid)):V.own?'원소속 구단':'다른 구단 한 곳')+(V.own?' <span class="pill">원소속 구단 · 잔류 선호 반영</span>':''); const why=V.why.slice(0,btn?3:2).map(w=>`${esc(w[1])} +${pc(w[0])}%`).join(', ');
  const rv=`<b>다른 구단 최고 조건</b> ${who} · ${V.years}년 총액 ${money(V.tot)} · 연평균 ${money(V.avg)}${V.bonus?`<span class="small muted">(계약금 ${money(V.bonus)} + 연봉 ${money(V.sal)})</span>`:''}`;
  const dem=`요구 ${p.ask.years}년 연 ${money(p.ask.annual)}(에이전트 환산 연 ${money(V.dem)})`;
  if(!btn)return `<div class="note small ${V.dBeats?'':'warn'} fa-rv">${rv} · ${dem}으로는 ${V.dBeats?'앞섭니다':'<b class="bad">밀립니다</b>'} · 앞서려면 ${V.needY}년 환산 연 <b>${money(V.need)}</b> 이상${why?` <span class="muted">(${why})</span>`:''}</div>`;
  return `<div class="note ${V.dBeats?'':'warn'} fa-rv">${rv}
    <br><span class="small">${dem}으로는 ${V.dBeats?'<b class="good">앞섭니다</b>':'<b class="bad">밀립니다</b>'}. 앞서려면 ${V.needY}년 환산 연 <b>${money(V.need)}</b> 이상${why?` · 같은 돈이면 선수가 그쪽을 더 쳐 줍니다: ${why}`:''}</span>
    <br><span class="small muted">연평균·환산 연봉 = 연봉 + 계약금 ÷ 기간(구단 연봉 상한과 같은 기준)</span></div><div class="row"><button class="btn small" data-a="faMatch" data-v="${p.id}">다른 구단 최고 조건 넘기기 (${V.needY}년 연봉 ${money(V.need)} · 계약금 없이)</button></div>`; }
/* Raise market panel (owner 11-26): who is interested, the best public offer (rival terms only roughly), days left, agent messages and the actions
   관심 등록 · 제시(opening price) · 조건 올리기(raise) · 조건 추가(negotiation window: bonus/options/years/role) · 포기 */
function faRzPanel(p){ if(!faRzOn()||G.unemp||p.foreign)return ''; let V=null; try{ V=faRzView(p.id); }catch(e){} if(!V)return ''; const open=G.day>=G.fa.openDay, o=G.fa.offers[p.id], live=faOfferLive(p.id);
  const cl=V.clubs.length?V.clubs.map(c=>`<span class="fz-c">${badge(c.tid,16)}${esc(tshort(c.tid))} <i class="${c.st==='관심'||c.st==='관망'?'muted':'warn'}">${c.st}</i></span>`).join(''):'<span class="small muted">아직 관심 구단 없음</span>';
  const best=V.best?`${V.bestTid===G.user?'우리 제안':esc(tshort(V.bestTid))+' 쪽'} ${esc(V.best)}`:'아직 제시 없음';
  let B={open:'',raise:''}; try{ if(open)B=faRzBlock(p.id); }catch(e){} const bw=(!o||o.rej)?B.open:B.raise; /* cafe 11-27: an offer we cannot afford is blocked up front with the reason (same gate as signing) */
  const btn=(a,l,dis,pr)=>`<button class="btn small${pr?' primary':''}" data-a="${a}" data-v="${p.id}"${dis?' disabled':''}>${l}</button>`;
  return `<div class="fz" data-fz="${p.id}"><div class="fz-k"><span><i>우리 상태</i><b>${V.us||'없음'}</b></span><span><i>최고 공개 조건</i><b>${best}</b></span><span><i>남은 기간</i><b>${V.left}일${V.dl!=null?' · 에이전트 기한':''}</b></span><span><i>조건 올리기</i><b>${V.raises}회</b></span></div>
    <div class="fz-cl">${cl}</div>${V.log.length?`<ul class="fz-log">${V.log.map(x=>`<li><i>${esc(dsh(x.d))}</i>${esc(x.t)}</li>`).join('')}</ul>`:''}
    <div class="row fz-a">${btn('faInt',V.us==='관심'?'관심 철회':'관심 등록',live)}${btn('faBid','제시',!open||!!o&&!o.rej||!!B.open)}${btn('faRaise','조건 올리기',!open||!o&&!V.best||!!B.raise,true)}${btn('ngtOpen','조건 추가',false).replace(`data-v="${p.id}"`,`data-v="fa:${p.id}"`)}${btn('faQuit','포기',!o&&!V.us)}</div>${bw?`<p class="small warn keep" data-fz-block="1" title="${esc(bw)}">${esc(bw.split('. ')[0].replace(/\.?$/,'.'))}</p>`:''}
    <p class="small muted keep">선수 측이 시장을 돌립니다. 요구가 높으면 구단들은 관심만 두고 값이 내려오기를 기다리고, 누군가 제시하면 며칠에 걸쳐 구단들이 조건을 올립니다. 다른 구단 조건은 대략만 들립니다.</p></div>`; }
function faRoom(p){ const ag=agNeg(p); const n=G.fa.neg&&G.fa.neg[p.id]; const expr=n?(n.counter?'flat':n.hot||n.deal?'smile':n.mood<40?'angry':null):null; const ai=Object.keys(G.fa.ai[p.id]||{}).map(Number); const b=budget();
  const mk=G.fa.mk&&G.fa.mk[p.id]; const need=agShopN(p); const st=AG_STYLE[ag.style]||AG_STYLE.rel;
  const mkTxt=need?(mk&&mk.done?'시장 확인 끝 · 곧 결정':mk&&mk.ll?`라스트 룩 · ${dsh(mk.ll.until)}까지 ${mk.ll.years}년 연 ${money(mk.ll.annual)}`:`시장 확인 ${mk?mk.round:0}/${need}라운드${(()=>{ const nx=mk&&mk.next!=null?faMkNextEv(p.id,mk):null; return nx?(nx.dl?` · 결정 기한 ${dsh(nx.d)}`:` · 다음 보고 ${dsh(nx.d)}`):''; })()}`):'조건이 맞으면 바로 결정하는 선수';
  return `<section class="card faroom">${innerWidth<700?`<header class="ui-bar"><h2>${esc(p.name)} 협상</h2><button class="btn" data-a="faSel" data-v="${p.id}">목록으로</button></header>`:''}${rosterSumLine()}${faFinalControls(p)}<p class="small keep">경쟁 구단의 새 조건을 보고 추가 입찰·현재 조건 유지·영입 포기를 선택할 수 있습니다. 금액·기간·출전 기회·선수 선호를 함께 비교합니다.</p><div class="tgm">${agentAv(p,expr)}<div><b>${ag.self?`${esc(p.name)} 본인 협상`:`${esc(ag.name)} 에이전트 · ${esc(ag.firm)}`}</b><span class="agl">${agLine(ag)}</span><span class="small muted">${esc(st.d)}${ag.self?'':` · ${esc(p.name)} 담당`}${ai.length?` · 경쟁 구단 ${ai.length}곳: ${ai.map(t=>esc(tshort(t))).join(', ')}`:''}</span></div></div>
    ${faRzPanel(p)}
    ${(()=>{ const A=faAppeal(p,G.user); const oth=G.teams.filter(t=>t.id!==G.user).map(t=>faAppeal(p,t.id).f); const avgO=sum(oth)/oth.length; const d=Math.round((A.f/avgO-1)*100);
      return `<div class="faap"><span class="eyebrow">${esc(p.name)}이(가) 보는 우리 구단</span>${A.parts.map(([l,v])=>`<span class="pill ${v>0?'good':v<0?'bad':''}">${esc(l)} ${v?`${effWord(v,.1,.04)} ${v>0?'유리':'불리'}`:'보통'}</span>`).join('')}<span class="small ${d>=0?'good':'bad'}">같은 돈이면 다른 구단보다 ${d?`${effWord(d,10,4)} ${d>0?'유리':'불리'}`:'비슷'}</span></div>`; })()}
    <div class="note ${mk&&mk.ll?'warn':''}">${mkTxt}${need?` <span class="small muted">· ${agTier(p)==='star'?'대어':'준척'} FA는 시장을 돌아본 뒤 결정</span>`:''}</div>
    ${ai.length&&!(mk&&mk.done)&&G.day>=G.fa.openDay?faRivalHtml(p,true):''}
    ${G.fa.pitch&&G.fa.pitch[p.id]&&G.day<=G.fa.pitch[p.id].until?(()=>{const why=agPitchBlock(p.id);return why?`<p class="small bad keep" role="status">${esc(why)}</p>`:`<div class="row"><button class="btn primary" data-a="agPitchOk" data-v="${p.id}">우선 제안 수락 (${G.fa.pitch[p.id].years}년 연 ${money(G.fa.pitch[p.id].annual)})</button></div>`;})():''}
    ${p.faFrom!==G.user&&sntOk(p)&&G.day-G.fa.openDay>=SNT_DAY?(()=>{ const why=sntUserWhy(p); if(why)return `<div class="note small fa-snt"><b>사인 앤 트레이드</b> · ${esc(why)}</div>`; const k=sntUserTerms(p); return `<div class="note small fa-snt">${esc(tshort(p.faFrom))}이(가) ${k.years}년 연 ${money(k.annual)}에 계약해 넘김 · 우리는 현금 ${money(k.ret)}, FA 보상 없음</div><div class="row"><button class="btn" data-a="sntReq" data-v="${p.id}">사인 앤 트레이드 제안</button></div>`; })():''}
    ${(()=>{ if(UI.faMsg&&UI.faMsg.d==null)UI.faMsg.d=G.day; return UI.faMsg&&UI.faMsg.id===p.id&&UI.faMsg.d===G.day?`<div class="note">${esc(UI.faMsg.t)}</div>`:''; })()}
    ${finFaLine(p,b)}
    ${ngtDoor('fa',p)}${negPanel(p,false)}</section>`; }
function faCelebrate(){ const F=G.fa; if(!F||!F.results)return; G.faCel=G.faCel||[]; const r=F.results.find(x=>x.to===G.user&&x.from!==G.user&&!G.faCel.includes(x.id+':'+x.day)); if(!r)return;
  G.faCel.push(r.id+':'+r.day); if(G.faCel.length>40)G.faCel.splice(0,10); UI.stamp={title:'FA 영입',msg:`${r.name} · ${esc(ctRecShort(r))}${r.compPlayer?` · 보상선수 ${r.compPlayer} 이탈`:''}`}; sfx('cheer_big',.7); }
function faCenter(){ const cv=compView(); if((G.comp||[]).some(c=>(c.stage==='protect'&&c.to===G.user)||(c.stage==='pick'&&c.from===G.user)))return cv; /* 진행을 막는 보상 절차 중에는 그 카드만(작업 화면 위에 얹으면 아래 목록이 잘려 안 보였다) */ return cv+limDlLine('fa')+(fmOn()?faFM():faCenter0()); } /* limits-ui-1212: market close date */
function faCenter0(){ const F=G.fa;
  if(!faLive()){ const U=faUpcoming(); const nx=U.filter(x=>x.p.team===G.user).map(x=>x.p).sort((a,b)=>ovr(b)-ovr(a));
    const res=F&&F.results&&F.results.length?`<div class="feed">${F.results.slice(0,10).map(r=>`<div class="fd"><span class="pill">${r.grade}</span><span>${esc(r.name)} · ${esc(tshort(r.from))} → <b>${esc(tshort(r.to))}</b> ${esc(ctRecShort(r))}</span><i>${dsh(r.day)}</i></div>`).join('')}</div>`:'';
    /* 시장 열리기 전: 일정은 한 줄 안내(패널 밖), 첫 칸은 FA 예정자 목록 */
    return `${faUpcomingCard(U)}
      <section class="card"><h2 class="sec">올겨울 FA가 될 우리 선수</h2>${nx.length?`<div class="fl">${nx.map(p=>`<div class="flr">${pMini(p)}<span class="small muted">예상 ${faGradeOf(p,Object.values(G.players).filter(q=>q.team!=null))}등급(FA 보상 기준) ${faJapanLink(p)}</span>${canExtend(p)?`<button class="tc-i" data-a="extOpen" data-v="${p.id}">연장 협상</button>${extDlgBtn(p)}`:'<span class="flx"></span>'}</div>`).join('')}</div>`:'<p class="small muted">없습니다.</p>'}<p class="small muted">FA가 되기 전에 비FA 다년계약으로 묶어 둘 수 있습니다.</p></section>
      ${res?`<section class="card"><h2 class="sec">지난 FA 계약</h2>${res}</section>`:''}${freeCard()}<p class="small muted fa-sched"><b>FA 시장</b> 포스트시즌 뒤 11월 2일 공시 · 11월 6일 협상 시작 · 1월 24일 마감</p>`; } /* 12-04 owner: the schedule line moved under the lists */
  const ids=F.pool.filter(id=>G.players[id]&&G.players[id].team==null).sort((a,b)=>G.players[b].ask.annual-G.players[a].ask.annual);
  const open=G.day>=F.openDay; const d1=open?G.day-F.openDay+1:F.openDay-G.day; const left=KD(1,24)>=G.day?KD(1,24)-G.day:dnum(G.year+1,1,24)-G.day;
  const mine=Object.keys(F.offers).filter(faOfferLive).length; const signed=F.results.length; const b=budget();
  const pf=UI.faPos||'all'; const fq='', list=teamMeetingFaIds(ids).map(id=>G.players[id]).filter(p=>(!fq||p.name.includes(fq))&&(pf==='all'||(pf==='P'?p.isP:pf==='H'?!p.isP:p.faGrade===pf.slice(1)))&&faPPok(p));
  const sel=UI.faSel&&G.players[UI.faSel]&&ids.includes(UI.faSel)?G.players[UI.faSel]:null;
  const ours=ids.map(id=>G.players[id]).filter(p=>p.faFrom===G.user);
  const phone=innerWidth<700;
  const rows=mkt4FaRows(phone?list:list.slice(0,40),sel);
  const view=phone?`<button class="btn" data-a="faPhoneView" aria-pressed="${!!UI.faPhoneDetail}">${UI.faPhoneDetail?'비교 보기':'상세 표'}</button>`:'';
  // Keep the squad limit and signing restrictions visible. Short labels
  // leave room for the first offers on a small screen.
  const stage=open?`협상 ${d1}일째`:`협상 시작까지 ${d1}일`;
  const summary=mkt4Sum([
    `<b>${phone?'':'FA 시장 '}${stage}</b>`,
    open?`${phone?'':'캠프 전 '}마감까지 ${Math.max(0,left)}일`:'',
    `${phone?'':'분위기 '}${faMktLabel(faMktNow())}`,`남은 FA ${ids.length}명`,
    `계약 ${signed}건`,`우리 제시 ${mine}건`,`${phone?'외부 영입':'외부 FA 영입'} ${faOutN(G.user)}/${faCapN()}명`,
    G.unemp?'':faRoomTxt(b)
  ],rosterSumLine());
  return `${summary}
    ${sel?faRoom(sel):''}
    <section class="card${phone?' fa-phone-market':''}"${phone?' data-ws-fixed="short"':' data-wsw="2"'}><div class="row between market-tools"><h2 class="sec">전체 FA ${hiI(compRuleTxt())}</h2>${view}${filterBar({id:'fa',quick:1,groups:[{l:'구분',a:'faPos',cur:pf,def:'all',opts:[['all','전체'],['H','타자'],['P','투수'],['gA','A등급'],['gB','B등급'],['gC','C등급']]},{l:'포지션',a:'faPP',cur:UI.faPP||'all',def:'all',opts:[['all','전체'],...FA_PP.map(k=>[k,FA_PPL[k]])]}]})}</div>
      ${phone&&!UI.faPhoneDetail?faPhoneTable(rows):mkt4Table(rows,{empty:'조건에 맞는 FA가 없습니다.'})}</section>
    ${agDirCard()}
    <section class="card"><div class="row between"><h2 class="sec">빅 네임</h2>${hiI('선수는 매일 제안을 비교하다가 계약합니다. 관심 구단이 많을수록 빨리 결정합니다.')}</div><div class="fabg">${ids.filter(id=>G.players[id]&&ovr(G.players[id])>=55).slice(0,3).map(id=>faBig(G.players[id])).join('')||'<p class="small muted">대어 없음</p>'}</div></section>
    ${ours.length?`<section class="card"><h2 class="sec">우리 구단 FA · 잔류 협상</h2><div class="fl">${ours.map(p=>`<div class="flr"${rowTap('player',p.id)}>${rowQuiet(pMini(p))}<span class="small muted">요구 ${p.ask.years}년 ${money(p.ask.annual)} · 관심 ${faHeat(p.id)}곳</span><button class="tc-i" data-a="faSel" data-v="${p.id}">협상</button></div>`).join('')}</div></section>`:''}
    <section class="card"><h2 class="sec">FA 계약 소식</h2>${F.results.length?`<div class="feed">${F.results.slice(0,14).map(r=>`<div class="fd"><span class="pill ${r.to===G.user?'good':''}">${r.grade}</span><span>${esc(r.name)} · ${esc(tshort(r.from))} → <b>${badge(r.to,14)} ${esc(tshort(r.to))}</b> ${esc(ctRecShort(r))}${r.kind==='cheap'?' <span class="pill warn">헐값</span>':''}${r.ask0&&r.kind!=='cheap'&&r.annual<r.ask0*.85?` <span class="small muted">요구 ${money(r.ask0)}</span>`:''}${r.compPlayer?` · 보상 ${esc(r.compPlayer)}`:''}</span><i>${dsh(r.day)}</i></div>`).join('')}</div>`:'<p class="small muted">계약 소식 없음</p>'}</section>${freeCard()}`; }
function faHomeCard(){ if(!faLive())return ''; const F=G.fa; const ids=F.pool.filter(id=>G.players[id]&&G.players[id].team==null); if(!ids.length)return ''; const top=ids.sort((a,b)=>G.players[b].ask.annual-G.players[a].ask.annual).slice(0,3).map(id=>G.players[id]);
  return `<section class="card fahome"><div class="row between"><h2 class="sec">FA 시장 ${G.day>=F.openDay?'진행 중':'개장 임박'}</h2><button class="btn small primary" data-a="go" data-v="transfer:fa">FA 시장으로</button></div><div class="fl">${top.map(p=>`<div class="flr">${pMini(p)}<span class="small muted">경쟁 ${faHeat(p.id)}곳</span><button class="tc-i" data-a="faOpen" data-v="${p.id}">협상</button></div>`).join('')}</div></section>`; }
/* 무적 선수(자유계약): 방출·FA 미계약 선수. 2년 안에 계약하지 못하면 은퇴 */
/* cafe 12-13: tryout applicants sign only through the tryout until it closes (tryHeld), so the 무적 lists leave them out and say where they are */
const freeShown=()=>freeList().filter(p=>!tryHeld(p)||retOwnMin(p,G.user)), freeHeldN=()=>freeList().filter(p=>tryHeld(p)&&!retOwnMin(p,G.user)).length;
const freeHeldLine=()=>{ const n=freeHeldN(); return n?`<p class="free-held">공개 트라이아웃 신청자 ${n}명은 ${dmd(G.tryout.close)}까지 트라이아웃에서만 계약합니다. <button class="btn small" data-a="go" data-v="transfer:tryout">트라이아웃</button></p>`:''; };
function freeCard(){const L=freeShown().map(p=>({p,rp:scoutReport(p)})).sort((a,b)=>(b.rp.cur??-1)-(a.rp.cur??-1));return csec(`무적 선수 ${L.length}명`,`<p class="small muted">국내 자유계약 후보입니다. 전체 목록에서 포지션별로 비교할 수 있습니다.</p>${freeHeldLine()}<div class="free-preview">${L.slice(0,4).map(({p})=>`<div class="free-preview-row">${pMini(p)}<span class="small">연 ${money(freeAsk(p,G.unemp?null:G.user))}</span></div>`).join('')||'<p class="small muted">현재 후보가 없습니다.</p>'}</div>`, '<button class="btn small" data-a="go" data-v="transfer:free">무적 선수 전체 보기</button>');}

/* 올 시즌 뒤 FA 예정자(다른 구단): 자금을 미리 모으고 노릴 선수를 정할 수 있게. 능력은 스카우트 평가로만 보이고, 연봉·등급·기록은 공개 정보 */
function faJapanLink(p,active=false){
  const j=ovsNpbScout(p,!active);if(!j)return '';
  const label='일본 '+j.club+' 관심'+(active?' · 국내 협상 선택':'');
  return `<span class="small warn fa-japan" title="${esc(j.reason)}">${esc(label)}</span>`;
}
function faUpSt(x){ if(x.why==='end')return 'FA 계약 만료'; if(x.why==='out')return '옵트아웃 예상'; if(x.why==='re')return '자격 보유(지난번 미신청)'; if(x.sure)return '등록일수 충족'; const h=seasonTotal(x.p,G.year,'1군')||{};
  return `등록일수 ${x.p.isP?`${h.g||0}/40경기 또는 ${ipStr(h.outs||0)}/90이닝`:`${h.g||0}/85경기 또는 ${h.pa||0}/260타석`}`; }
function faUpDl(x){ return x.dp>=.8?['신청 유력','good']:x.dp>=.34?['반반','warn']:['잔류 유력','muted']; }
function faUpcomingCard(U){ const all=Object.values(G.players).filter(q=>q.team!=null); const L=U.filter(x=>x.p.team!==G.user);
  const f=UI.fuF||'all'; const R=L.filter(x=>f==='all'||(f==='P'?x.p.isP:f==='H'?!x.p.isP:f==='sure'?x.sure&&x.dp>=.8:true)).map(x=>({...x,g:faGradeOf(x.p,all)})).sort((a,b)=>b.p.sal-a.p.sal);
  const st=faUpSt, dl=faUpDl;
  const nA=R.filter(x=>x.g==='A').length, nB=R.filter(x=>x.g==='B').length; const b=budget(); const lim=UI.fuAll?R.length:15;
  return `<section class="card"><div class="row between"><h2 class="sec">올 시즌 뒤 FA 예정자 · 다른 구단<button type="button" class="hi-i" data-tip="FA 계약이 끝나는 선수, 자격을 채운 선수, 올해 1군 등록일수를 채우면 자격을 얻는 선수입니다. 실제로 시장에 나올지는 선수가 정합니다(가치가 애매하면 신청하지 않고 남습니다). 외부 FA는 한 겨울에 2~3명까지 데려올 수 있고, 원 소속 구단 보상(직전 연봉 기준): ${compGradeLines().join(' · ')}. 지금 ${faRoomTxt(b)}.">i</button></h2><span class="small muted">${L.length}명 · 예상 A등급 ${nA} · B등급 ${nB}</span></div>
    ${filterBar({id:'fu',cls:'fu-fbar',groups:[{l:'보기',a:'fuF',cur:f,def:'all',opts:[['all','전체'],['sure','신청 유력'],['P','투수'],['H','야수']]}]})}
    ${R.length?`<div class="fl">${R.slice(0,lim).map(x=>{ const [d,c]=dl(x); return `<div class="flr fur">${pMini(x.p)}<span class="small">${badge(x.p.team,14)} ${esc(tshort(x.p.team))} · <b>예상 ${x.g}등급</b> · <span class="muted">${st(x)}</span> · <span class="${c}">${d}</span> ${faJapanLink(x.p)}</span></div>`; }).join('')}</div>`:'<p class="small muted">선수 없음</p>'}
    ${R.length>15?`<button class="btn small" data-a="fuAll">${UI.fuAll?'15명만 보기':`전체 ${R.length}명 보기`}</button>`:''}</section>`; }

/* ---------- PC(FM식) 영입·계약 공통: 위 요약 줄 + 왼쪽 큰 표 + 오른쪽 세부 칸. 상자 안에서만 스크롤(34b_staff_fm.js와 같은 방식) ---------- */
const tfKpi=(L,brief=false)=>`<section class="card tf-top">${L.filter(Boolean).map(x=>{
  if(typeof x==='string')return x;
  const detail=x[3]&&!brief?`<i>${x[3]}</i>`:'';
  const title=brief&&x[3]?` title="${esc(x[3])}"`:'';
  return `<div class="tf-k"${title}><span>${x[0]}</span><b class="${x[2]||''}">${x[1]}</b>${detail}</div>`;
}).join('')}</section>`;
const tfBox=(cls,title,em,body,act)=>`<section class="card ${cls||''}"><div class="row between"><h3>${title}${em!=null&&em!==''?` <em>${em}</em>`:''}</h3>${act||''}</div>${body}</section>`;
const tfT=(head,rows,empty)=>`<div class="sf-tw"><table class="sf-t tf-t"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${head.length}" class="muted wrap">${empty||'없습니다.'}</td></tr>`}</tbody></table></div>`;
const tfP=(p,sub,tags)=>`<button class="pm-n" data-a="player" data-v="${p.id}">${avImg(p)}<span><b>${esc(p.name)}</b>${tags?`<span class="pm-tags">${tags}</span>`:''}${sub?`<i>${sub}</i>`:''}</span></button>`;
/* owner 12-13: position and age are their own columns, not a line under the name (name cell = face + name + tags) */
const tfPA=p=>`<td class="tf-pos">${esc(posLabel(p))}</td><td class="num">${p.age}</td>`;
const tfPot=(rp,p)=>rp.ofp==null?'<span class="muted" title="그 지역 프로 담당 스카우트가 있어야 알 수 있습니다">?</span>':(T=>`<span title="${esc(T.s)}">${potStars(T.st)}</span>`)(potTierP(rp,p));
const tfChips=(a,cur,opts)=>`<div class="chips tf-ch">${opts.map(([k,l])=>`<button data-a="${a}" data-v="${k}" class="${cur===k?'on':''}">${l}</button>`).join('')}</div>`;
const tfWrap=(top,L,R,lr,rr)=>`<div class="tf ws-own">${top}<div class="tf-l" style="grid-template-rows:${lr||'minmax(0,1fr)'}">${L}</div><div class="tf-r" style="grid-template-rows:${rr||'minmax(0,1fr)'}">${R}</div></div>`;
function tfRec(p){ const h=curLine(p); return !h?'<span class="muted">기록 없음</span>':yrTag(h)+' '+(p.isP?(h.outs?`ERA ${pRate(h).era.toFixed(2)} · ${ipStr(h.outs)}이닝`:'-'):(h.pa?`OPS ${fmt3(bRate(h).ops)} · ${h.hr||0}홈런`:'-')); }
/* PC FA 시장(FM 이적 센터처럼): 시장이 열리기 전에는 FA 예정자 표, 열리면 전체 FA 표 + 오른쪽 협상실 */
function faFreeBox(){return freeCard();}
function faNewsRows(R){ return R.map(r=>`<tr class="${r.to===G.user||r.from===G.user?'me':''}"><td>${dsh(r.day)}</td><td><span class="pill">${r.grade}</span> ${esc(r.name)}</td><td>${esc(tshort(r.from))} → ${badge(r.to,14)} ${esc(tshort(r.to))}</td><td class="small">${esc(ctRecShort(r))}${r.compPlayer?` · 보상 ${esc(r.compPlayer)}`:''}</td></tr>`); }
function faFM(){ const F=G.fa, b=budget(), all=Object.values(G.players).filter(q=>q.team!=null);
  if(!faLive()){ const U=faUpcoming(), nx=U.filter(x=>x.p.team===G.user).map(x=>x.p).sort((a,c)=>ovr(c)-ovr(a)), L=U.filter(x=>x.p.team!==G.user).map(x=>({...x,g:faGradeOf(x.p,all)})), f=UI.fuF||'all';
    const R=L.filter(x=>f==='all'||(f==='P'?x.p.isP:f==='H'?!x.p.isP:f==='sure'?x.sure&&x.dp>=.8:true)).sort((a,c)=>c.p.sal-a.p.sal), d0=KD(11,2)-G.day;
    const top=tfKpi([['FA 공시',dmd(KD(11,2)),'',d0>0?`D-${d0} · 포스트시즌 뒤`:'포스트시즌 뒤'],['협상 시작',dmd(KD(11,6)),'','1월 24일 마감'],['FA 예정자 · 다른 구단',`${L.length}명`,'',`예상 A등급 ${L.filter(x=>x.g==='A').length} · B등급 ${L.filter(x=>x.g==='B').length}`],['우리 FA 예정',`${nx.length}명`,nx.length?'warn':''],['외부 FA 영입 한도','2~3명','','한 겨울 · 등급별 보상'],...faBudKpi(b)]);
    const up=tfBox('tf-up','올 시즌 뒤 FA 예정자 · 다른 구단',`${R.length}명`,tfChips('fuF',f,[['all','전체'],['sure','신청 유력'],['P','투수'],['H','야수']])+tfT(['선수','포지션','나이','소속','종합','잠재력','기록','연봉','예상 등급','자격','신청 전망'],R.map(x=>{ const rp=scoutReport(x.p), [d,c]=faUpDl(x);
      return `<tr class="fur"><td>${tfP(x.p)}</td>${tfPA(x.p)}<td>${badge(x.p.team,16)} ${esc(tshort(x.p.team))}</td><td>${rchipG(rp.cur,rp.exact)}</td><td>${tfPot(rp,x.p)}</td><td class="small">${tfRec(x.p)}</td><td>${money(x.p.sal)}</td><td><b>${x.g}</b></td><td class="wrap small">${esc(faUpSt(x))} ${faJapanLink(x.p)}</td><td class="${c}">${d}</td></tr>`; }),'선수 없음')
      +`<p class="small muted tipme">실제로 시장에 나올지는 선수가 정합니다(가치가 애매하면 신청하지 않고 남습니다). 외부 FA는 한 겨울에 2~3명까지 데려올 수 있고, 원 소속 구단 보상(직전 연봉 기준): ${compGradeLines().join(' · ')}. 능력은 스카우트 평가로만 보이고 연봉·등급·기록은 공개 정보입니다.</p>`);
    const ours=tfBox('tf-ours','올겨울 FA가 될 우리 선수',`${nx.length}명`,tfT(['선수','포지션','나이','종합','잠재력','연봉','예상 등급',''],nx.map(p=>`<tr><td>${tfP(p)}</td>${tfPA(p)}<td>${rchipRep(scoutReport(p))}</td><td>${tfPot(scoutReport(p),p)}</td><td>${money(p.sal)}</td><td class="wrap">${faGradeOf(p,all)}등급 ${faJapanLink(p)}</td><td>${canExtend(p)?`<button class="tc-i" data-a="extOpen" data-v="${p.id}">연장 협상</button>${extDlgBtn(p)}`:''}</td></tr>`),'없습니다.')+'<p class="small muted tipme">FA가 되기 전에 비FA 다년계약으로 묶어 둘 수 있습니다. 예상 등급은 FA 보상 기준입니다.</p>');
    const past=F&&F.results&&F.results.length?tfBox('tf-news','지난 FA 계약',`${F.results.length}건`,tfT(['날짜','선수','이동','계약'],faNewsRows(F.results.slice(0,30)))):'';
    // Let a short free-agent preview give the unused space to the upcoming contracts.
    return tfWrap(top,up,ours+faFreeBox()+past,'',past?'minmax(0,1fr) fit-content(35%) minmax(0,.8fr)':'minmax(0,1fr) fit-content(50%)'); }
  const ids=F.pool.filter(id=>G.players[id]&&G.players[id].team==null).sort((a,c)=>G.players[c].ask.annual-G.players[a].ask.annual);
  const open=G.day>=F.openDay, d1=open?G.day-F.openDay+1:F.openDay-G.day, left=KD(1,24)>=G.day?KD(1,24)-G.day:dnum(G.year+1,1,24)-G.day, mkP=Math.round((faMktNow()-1)*100);
  const mineN=Object.keys(F.offers).filter(faOfferLive).length, pf=UI.faPos||'all', fq='', list=teamMeetingFaIds(ids).map(id=>G.players[id]).filter(p=>(!fq||p.name.includes(fq))&&(pf==='all'||(pf==='P'?p.isP:pf==='H'?!p.isP:p.faGrade===pf.slice(1)))&&faPPok(p));
  const sel=UI.faSel&&ids.includes(UI.faSel)?G.players[UI.faSel]:null;
  const top=mkt4Sum([`<b>FA 시장 ${open?`협상 ${d1}일째`:`협상 시작까지 ${d1}일`}</b>`,open?`캠프 전 마감까지 ${Math.max(0,left)}일`:dmd(F.openDay)+' 협상 시작',`분위기 ${faMktLabel(faMktNow())}${mkP>=3?` (몸값 ${effWord(mkP,10,5)} 오름)`:mkP<=-3?` (몸값 ${effWord(mkP,10,5)} 내림)`:''}`,`남은 FA ${ids.length}명`,`계약 ${F.results.length}건`,`우리 제시 ${mineN}건`,`외부 FA 영입 ${faOutN(G.user)}/${faCapN()}명`,G.unemp?'':faRoomTxt(b)],rosterSumLine()); /* screens-1213: one summary line instead of the KPI tiles */
  const ost=p=>{ const o=F.offers[p.id]; return o?(o.rej?'<b class="bad">거절됨</b>':faOutBlocked(G.user,p)?'<b class="warn">한도 초과</b>':'<b class="good">제시함</b>'):F.rz&&F.rz.it&&F.rz.it[p.id]&&F.rz.it[p.id][G.user]?'<b class="warn">관심</b>':'<span class="muted">-</span>'; };
  const tbl=tfBox('tf-fa',`전체 FA ${hiI(compRuleTxt())}`,`${list.length}명 · ${!G.unemp&&teamMeetingMarketPlan('fa')?'영입 회의 방향 반영':'요구 연봉순'}`,filterBar({id:'fa',quick:1,groups:[{l:'구분',a:'faPos',cur:pf,def:'all',opts:[['all','전체'],['H','타자'],['P','투수'],['gA','A등급'],['gB','B등급'],['gC','C등급']]},{l:'포지션',a:'faPP',cur:UI.faPP||'all',def:'all',opts:[['all','전체'],...FA_PP.map(k=>[k,FA_PPL[k]])]}]})+mkt4Table(mkt4FaRows(list,sel),{empty:'조건에 맞는 FA가 없습니다.'})+(faOutN(G.user)>=faCapN()?`<p class="small warn">외부 FA 영입 한도(${faCapN()}명)를 다 채워 다른 구단 FA는 더 계약할 수 없습니다. 우리 구단 출신 FA와의 잔류 협상만 됩니다.</p>`:''));
  const mine=[...new Set([...Object.keys(F.offers).map(Number),...ids.filter(id=>G.players[id].faFrom===G.user)])].map(id=>G.players[id]).filter(p=>p&&p.team==null);
  const neg=tfBox('tf-neg','우리 협상 현황',`${mine.length}명`,tfT(['선수','우리 제시','상태','경쟁'],mine.map(p=>{ const o=F.offers[p.id]; return `<tr${rowTap('faSel',p.id,p.name+' 협상실 열기')}><td>${tfP(p,p.faFrom===G.user?'우리 구단 FA · 잔류 협상':`${esc(posLabel(p))} · ${p.age}세`)}</td><td>${o?(o.terms?termsTxt(o.terms,true):`${o.years}년 연 ${money(o.annual)}`):`<span class="muted">요구 ${p.ask.years}년 ${money(p.ask.annual)}</span>`}</td><td>${ost(p)}</td><td>${faHeat(p.id)}곳</td></tr>`; }),'아직 제시한 FA가 없습니다. 표에서 선수 줄을 누르면 협상실이 열립니다.'));
  const news=tfBox('tf-news','FA 계약 소식',`${F.results.length}건`,tfT(['날짜','선수','이동','계약'],faNewsRows(F.results.slice(0,30)),'아직 계약 소식이 없습니다.'));
  const room=sel?tfBox('tf-room',`${esc(pidName(sel))} 협상실`,`${sel.faGrade}등급 · ${esc(posLabel(sel))} · ${sel.age}세`,`<div class="tf-scroll">${faRoom(sel).replace(/^<section class="card faroom">/,'<div class="faroom">').replace(/<\/section>$/,'</div>')}</div>`,`<button class="btn small" data-a="faSel" data-v="${sel.id}">닫기</button>`)
    :tfBox('tf-big','빅 네임','표에서 선수 줄을 누르면 협상실이 열립니다',`<div class="tf-scroll"><div class="fabg">${ids.filter(id=>ovr(G.players[id])>=55).slice(0,3).map(id=>faBig(G.players[id])).join('')||'<p class="small muted">대어 없음</p>'}</div></div>`);
  return tfWrap(top,tbl+`<div class="tf-split">${neg}${news}${faFreeBox()}</div>`,room+agDirCard(),'minmax(0,1.9fr) minmax(170px,1fr)','minmax(0,1.5fr) minmax(0,1fr)'); }

/* 국내 무적 선수는 별도 작업 화면에서 전체 후보를 페이지로 탐색한다. */
function freeWorkspaceState(){const F=UI.freeMarket||{};return {q:'',type:['all','H','P'].includes(F.type)?F.type:'all',pos:F.pos||'all',sort:['rating','age','salary','name','potential'].includes(F.sort)?F.sort:'rating',dir:F.dir===1?1:-1,page:Math.max(0,Math.trunc(F.page||0)),size:[25,50,100].includes(F.size)?F.size:25};}
function freeWorkspaceWhy(p){return G.unemp?'구단을 맡고 있지 않습니다.':freeWhy(p,G.user);}
function freeWorkspaceData(){const f=freeWorkspaceState(),q=f.q.trim().toLocaleLowerCase(),all=freeShown(),rows=all.filter(p=>(f.type==='all'||(f.type==='P'?p.isP:!p.isP))&&(f.pos==='all'||(f.pos==='SP'?p.isP&&isSPr(p):f.pos==='RP'?p.isP&&!isSPr(p):!p.isP&&p.pos===f.pos))).filter(p=>!q||[p.name,p.school,p.region,p.relT!=null?tshort(p.relT):'',posLabel(p)].join(' ').toLocaleLowerCase().includes(q)).map(p=>({p,rp:scoutReport(p),ask:freeAsk(p,G.unemp?null:G.user),why:freeWorkspaceWhy(p)}));
  const value=r=>f.sort==='age'?r.p.age:f.sort==='salary'?r.ask:f.sort==='name'?r.p.name:f.sort==='potential'?(r.rp.ofp??-1):(r.rp.cur??-1);rows.sort((a,b)=>{const av=value(a),bv=value(b),n=typeof av==='string'?av.localeCompare(bv,'ko'):av-bv;return n*f.dir||a.p.id-b.p.id;});const pages=Math.max(1,Math.ceil(rows.length/f.size)),page=Math.min(f.page,pages-1);return {f:{...f,page},all,rows,pages,page,items:rows.slice(page*f.size,(page+1)*f.size)};}
function freeWorkspace(){if((G.comp||[]).some(c=>(c.stage==='protect'&&c.to===G.user)||(c.stage==='pick'&&c.from===G.user)))return compView();const D=freeWorkspaceData(),f=D.f;
  const option=(k,l,options,value)=>`<label class="free-opt"><select data-free-option="${k}" aria-label="${l}">${options.map(([v,t])=>`<option value="${v}" ${String(value)===String(v)?'selected':''}>${t}</option>`).join('')}</select></label>`;
  const sort=(k,l)=>`<button type="button" data-a="freeSort" data-v="${k}">${l}${f.sort===k?(f.dir===1?' ↑':' ↓'):''}</button>`;
  const rows=D.items.map(({p,rp,ask,why})=>{const left=FREE_YEARS-(G.year-p.freeSince); /* screens-1213: shared FA·자유계약 table (45c_mkt4) */
    return {p,tap:rowTap('player',p.id),attrs:` data-free-id="${p.id}"`,tag:glassPill(p),st:why?mkt4St('bad',why):left<=1?mkt4St('warn','무적 마지막 해'):mkt4St('ok','계약 가능'),cur:rchipG(rp.cur,rp.exact),pot:tfPot(rp,p),rec:tfRec(p),sal:money(ask),
      cond:`${why?`<span class="warn">${esc(why)}</span>`:left<=1?'무적 마지막 해 · 1년':'1년 계약'}${p.relT!=null?' · 전 '+esc(tshort(p.relT)):''}${p.school?' · '+esc(schNm(p.school)):''}`,
      act:`<button class="btn small" data-a="signFree" data-v="${p.id}" ${why?'disabled':''} aria-label="${esc(p.name)} 1년 계약" title="${esc(why||'요구 연봉 '+money(ask)+' · 1년 계약')}">1년 계약</button>`};});
  return `<section class="free-workspace ws-own" aria-label="국내 무적 선수 영입"><header class="free-heading">${mkt4Sum([`<b>무적 선수</b> ${hiI('방출·FA 미계약 국내 선수와 1년 계약합니다. 능력과 잠재력은 스카우트 평가이며 미확인 값은 ?로 표시합니다. 포스트시즌·결산 전 신규 등록, 정원 초과, 방출 구단의 1년 재계약 제한은 기존 계약 규칙을 따릅니다. 모든 후보는 아래 페이지에서 확인할 수 있습니다.')}`,`후보 ${D.rows.length}명`],rosterSumLine())}<button class="btn small" data-a="go" data-v="transfer:fa">FA 시장</button></header>${freeHeldLine()}${filterBar({id:'free',quick:fmOn()?2:1,cls:'free-fbar',reset:{a:'freeReset',v:''},groups:[{l:'타자·투수',html:option('type','타자·투수',[['all','전체'],['H','타자'],['P','투수']],f.type),chip:f.type!=='all'&&{l:f.type==='P'?'투수':'타자',a:'freeOpt',v:'type:all'}},{l:'포지션',html:option('pos','포지션',[['all','모든 포지션'],['SP','선발투수'],['RP','불펜투수'],...POS_F.map(k=>[k,POSK[k]])],f.pos),chip:f.pos!=='all'&&{l:f.pos==='SP'?'선발투수':f.pos==='RP'?'불펜투수':POSK[f.pos]||f.pos,a:'freeOpt',v:'pos:all'}},{l:'정렬',html:option('sort','정렬',[['rating','종합 평가'],['potential','잠재력 평가'],['age','나이'],['salary','요구 연봉'],['name','이름']],f.sort),chip:f.sort!=='rating'&&{l:'정렬',a:'freeOpt',v:'sort:rating'}},{l:'한 페이지',html:option('size','한 페이지',[25,50,100].map(n=>[n,n+'명']),f.size),chip:Number(f.size)!==25&&{l:'한 페이지',a:'freeOpt',v:'size:25'}}]})}<div class="free-list ws-scroll" tabindex="0" role="region" aria-label="무적 선수 전체 후보 표" data-reading-key="free-agent-list">${mkt4Table(rows,{start:f.page*f.size,cls:'free-table',cc:{nm:'free-player',cond:'free-status',act:'free-action'},head:['#','상태','이름',sort('age','나이'),'포지션',sort('rating','현재'),sort('potential','잠재력'),'기록',sort('salary','연봉'),'계약/조건','행동'],empty:D.all.length?'조건에 맞는 선수가 없습니다. 유형이나 포지션 필터를 바꿔 주세요.':'현재 무적 선수가 없습니다. 방출되거나 FA 계약을 맺지 못한 국내 선수가 이곳에 표시됩니다.'})}</div><footer class="free-pages"><span>${D.rows.length?f.page*f.size+1:0}–${Math.min(D.rows.length,(f.page+1)*f.size)} / ${D.rows.length}명</span><div><button class="btn small" data-a="freePage" data-v="0" ${f.page===0?'disabled':''}>처음</button><button class="btn small" data-a="freePage" data-v="${f.page-1}" ${f.page===0?'disabled':''}>이전</button><span class="num">${f.page+1} / ${D.pages}</span><button class="btn small" data-a="freePage" data-v="${f.page+1}" ${f.page>=D.pages-1?'disabled':''}>다음</button><button class="btn small" data-a="freePage" data-v="${D.pages-1}" ${f.page>=D.pages-1?'disabled':''}>마지막</button></div></footer></section>`;
}
/* ---------- 에이전트 명단(영입·계약 > 에이전트): 활동 담당자, 소속 에이전시, 우리 선수 고객, 우리와 친분, 최근 계약 ---------- */
function agPct(x){ return Math.round(x*100)+'%'; }
function agRows(){ const C=agCount(); return agActive().map(a=>({a,n:C.n.get(a.id)||0,m:C.club.get(a.id+':'+G.user)||0,r:agRel(a),dl:(a.deals&&a.deals[G.user])||0})).sort((x,y)=>y.m-x.m||y.n-x.n||x.a.id-y.a.id); }
function agDetail(a){ if(!a)return '<p class="small muted">왼쪽에서 에이전트를 고르세요.</p>'; const F0=agFirm(a), st=AG_STYLE[a.style]||AG_STYLE.rel, all=agClientsAll(a), ours=all.filter(p=>p.team===G.user), H=(a.hist||[]).slice().reverse(), lg=(a.log||[]).slice(-4).reverse();
  return `<div class="tgm ag-hd">${agAv(a,relEx(agRel(a)))}<div><b><button class="lnk" data-a="person" data-v="agt:${a.id}">${esc(a.name)}</button> <span class="small muted">${a.age||''}세 · 경력 ${a.exp||1}년</span></b><span class="agl">${agLine(a)}</span><span class="small muted">${esc(a.firm)} · ${AG_SIZE[a.size]} · 평판 ${agRepOf(a)}${F0&&F0.spec?` · ${AG_SPEC[F0.spec]}`:''} · 수수료 ${agFee(a)}%</span></div></div>
    <p class="small muted">${esc(st.d)}${F0?` ${esc(F0.d)}`:''}</p>
    <h4 class="ag-h4">우리 선수 고객 <em>${ours.length}/${AG_MAX_CLUB}명</em></h4>${ours.length?`<div class="fl">${ours.map(p=>`<div class="flr"${rowTap('player',p.id)}>${rowQuiet(pMini(p))}<span class="small muted">${money(p.sal)} · ${esc(ctText(p))}</span></div>`).join('')}</div>`:'<p class="small muted">우리 선수 중 이 에이전트 고객은 없습니다.</p>'}
    <h4 class="ag-h4">전체 고객 <em>${all.length}/${AG_MAX_CL}명</em></h4><p class="small">${all.length?all.slice(0,15).map(p=>`<span class="ag-cl"><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><span class="muted">(${p.team!=null?esc(tshort(p.team)):'FA'})</span></span>`).join(' · '):'<span class="muted">없음</span>'}</p>
    <h4 class="ag-h4">최근 계약</h4>${H.length?`<ul class="tf-ul">${H.slice(0,6).map(h=>`<li>${h.y} ${esc(h.n)} → ${esc(tshort(h.tid))}${h.a?` · 연 ${money(h.a)}`:''}</li>`).join('')}</ul>`:'<p class="small muted">아직 계약 기록이 없습니다.</p>'}
    ${lg.length?`<h4 class="ag-h4">우리와 친분 변화</h4><p class="small muted">${lg.map(x=>`${esc(x.t)} ${x.v>0?'↑':'↓'}`).join(' · ')}</p>`:''}`; }
function agRuleNote(){ return `<details class="frule"><summary class="small">에이전트 제도(실제 리그 기준)</summary><ul class="small muted"><li>선수대리인 제도는 2018년 2월 시작했습니다. 선수협 자격시험에 합격해야 공인되고, 2026년부터 시험은 2년마다 열립니다.</li><li>공인 대리인은 90명 안팎이지만 실제로 선수를 맡은 사람은 30% 정도(약 27명)입니다. 게임에도 활동 담당자 ${agActive().length}명만 둡니다.</li><li>대리인 한 명이 맡을 수 있는 선수는 ${AG_MAX_CL}명, 한 구단 선수는 ${AG_MAX_CLUB}명까지입니다. 수수료는 선수가 내고 계약 규모의 ${AG_FEE_CAP}%를 넘을 수 없습니다.</li><li>에이전트를 둔 선수 비율은 공식 통계가 없어 추정했습니다. FA 자격·고연봉·국가대표 선수는 대부분, 1군 주전은 절반쯤, 2군·신인은 거의 없습니다.</li><li>에이전트가 없는 선수는 본인이 직접 협상합니다. 요구가 소박하고 원소속 구단 정을 크게 보며, 수수료가 없습니다.</li><li>친분은 담당자에게 쌓이고 같은 회사 동료에게 조금 번집니다. 협상이 크게 틀어진 선수는 다음 겨울 회사를 바꾸기도 합니다.</li></ul></details>`; }
function agentsView(){ const R=agRows(), u=agUsage(), ours=domestic(G.user).filter(p=>!p.foreign&&!p.prospect), ok=ours.filter(p=>agentOf(p)).length;
  const sel=(UI.agSel!=null&&agById(UI.agSel))||(R[0]&&R[0].a)||null;
  const tbl=tfT(['에이전트','에이전시','성향','경력','고객','우리 선수','친분','우리와 계약'],R.map(x=>{ const a=x.a; return `<tr class="${sel===a?'sel':''}"${rowTap('agSel',a.id,a.name+' 보기')}><td><span class="pm-n">${agAv(a)}<span><b>${esc(a.name)}</b><i>${a.age||''}세</i></span></span></td><td>${esc(a.firm)}<span class="scn-s">${AG_SIZE[a.size]}</span></td><td>${(AG_STYLE[a.style]||AG_STYLE.rel).l}</td><td>${a.exp||1}년</td><td>${x.n}/${AG_MAX_CL}</td><td class="${x.m?'good':''}">${x.m}/${AG_MAX_CLUB}</td><td class="${x.r>=60?'good':x.r<40?'bad':''}">${agRelLab(x.r)}</td><td>${x.dl?x.dl+'건':'-'}</td></tr>`; }),'활동 중인 에이전트가 없습니다.');
  if(fmOn()){ const top=tfKpi([['활동 에이전트',`${R.length}명`,'',`에이전시 ${AG_FIRMS.length}곳`],['리그 이용률',agPct(u.r),'',`국내 선수 ${u.k}/${u.n}명`],['FA 자격 선수',agPct(u.fr),'',`${u.fk}/${u.fn}명이 에이전트`],['우리 선수',`${ok}/${ours.length}명`,'','에이전트를 둔 선수'],['규정',`${AG_MAX_CL}명 · 구단당 ${AG_MAX_CLUB}명`,'',`수수료 상한 ${AG_FEE_CAP}%`]]);
    return tfWrap(top,tfBox('tf-ag','에이전트',`${R.length}명 · 우리 선수 고객순`,`<div class="tf-scroll">${tbl}</div>`),tfBox('tf-agd',sel?esc(sel.name):'에이전트','',`<div class="tf-scroll">${agDetail(sel)}${agRuleNote()}</div>`)); }
  return `<section class="card"><h2 class="sec">에이전트</h2><p class="small muted">활동 에이전트 ${R.length}명(에이전시 ${AG_FIRMS.length}곳) · 리그 이용률 ${agPct(u.r)} · FA 자격 선수 ${agPct(u.fr)} · 우리 선수 ${ok}/${ours.length}명</p><div class="tw ag-tw">${tbl}</div>${agRuleNote()}</section>${sel?`<section class="card">${agDetail(sel)}</section>`:''}`; }
/* FA 화면 예산 칸(owner 12-02: FA에 얼마 쓸 수 있는지 바로 보이게, 19d): 영입 예산 남음 + 연봉 예산 남음. 기록이 없으면(옛 경로) 예산 여유 */
/* cafe 12-11: FA money comes from 영입 예산 (19d three budgets); show that instead of the old single room */
function faRoomTxt(b){ const s=typeof b3Left==='function'?b3Left(G.user,'s'):null; return s==null?`예산 여유 ${money(Math.round(b.roomGoal))}`:`이적자금 ${s<0?money(-s)+' 부족':money(s)+' 남음'} · 국내 연봉 차감`; }
function faBudKpi(b){ const s=b3Left(G.user,'s'); if(s==null)return [['예산 여유',money(Math.round(b.roomGoal)),b.roomGoal<0?'bad':'good']]; const r=b3Of(G.user),max=finAnnualLimit(finOfferLimits(G.user,r.fy,r)); return [['남은 이적자금',s<0?money(-s)+' 부족':money(s),s<0?'bad':'good',`계약금·보상금 없을 때 연 ${money(max)}까지`]]; }
