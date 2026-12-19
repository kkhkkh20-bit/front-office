/* ---------- 트레이드 센터 ---------- */
function gmAv(tid,expr){ const g=gmOf(tid); if(!g)return ''; return avImg({persona:'gm',pid:g.id,team:tid,age:g.age,female:g.f,expr:expr||null,name:g.name}); }
function relBar(r){ return `<span class="relb" title="친분 ${relLabel(r)}"><i style="width:${r}%;background:${r>=65?'#3fbf6a':r>=45?'#e6b93b':'#e0564f'}"></i></span>`; }
function deadlineBanner(all){ const per=period(); if(per!=='season'&&(per!=='pre'||!all))return ''; const end=tradeDL(); const d=end-G.day; if(!all&&(d<0||d>30))return ''; if(per==='pre'||d<0||d>30)return `<div class="dlb">${limChip({...limDl(end,{l:'트레이드 마감'}),l:'트레이드 마감'})}${d<0?'<span>포스트시즌이 끝날 때까지 트레이드할 수 없습니다</span>':''}</div>`; /* limits-ui-1212: the date is always visible in season, not only in the last 30 days */
  return `<div class="dlb${d<=7?' hot':''}"><b>${d===0?'오늘 트레이드 마감':`트레이드 마감 D-${d}`}</b><span>7월 31일 자정까지${d<=7?' · 제안이 몰리는 시기입니다':''}</span></div>`; }
function vsBanner(short){ if(!tradeOpen())return ''; const o=seriesOpp(); if(o==null)return ''; const g=gmOf(o), ni=negInfo(o), left=ni.left?`맞대결 협상 ${ni.left}/${ni.cap}회 남음`:`이번 달 협상을 모두 사용했습니다. ${ni.next}부터 재개합니다.`; if(short)return `<div class="vsb sm">${badge(o,16)}<span><b>이번 상대 ${esc(tshort(o))}</b> · ${esc(left)}</span><button class="btn small" data-a="tpartnerGo" data-v="${o}">협상</button></div>`; return `<div class="vsb">${badge(o,22)}<div><b>이번 상대 구단: ${esc(tshort(o))}</b><span>${g?esc(g.name)+' 단장이 경기장에 와 있습니다. ':''}${esc(left)}</span></div><button class="btn small primary" data-a="tpartnerGo" data-v="${o}">협상하기</button></div>`; }
function negChip(tid){ const ni=negInfo(tid); return ni.free?`<span class="negc free${ni.left?'':' out'}">맞대결 중 · 협상 <b>${ni.left}</b>/${ni.cap}</span>`:`<span class="negc ${ni.left?'':'out'}">이번 달 협상 <b>${ni.left}</b>/${ni.cap}${ni.left?'':` · ${ni.next} 재개`}</span>`; }
/* 트레이드 표시(국사왕 11-15 #6·#8): 매물·급매 표시와, 제안해도 규정상 막히는 선수의 '트레이드 불가' 표시. 이유는 말풍선으로.
   hard: 규정상 거래가 막힘(검색에서 숨김 대상). soft: 우리 선수 쪽 표시만(직접 제안은 가능하거나 동의가 필요) */
function tradeBar(p,tid){ if(!p)return null; const H=why=>({l:'트레이드 불가',why,hard:true});
  if(p.team!==G.user&&tradeClubProtected(p))return H(tradeClubVeto(p).msg);
  const hold=tradeHoldLabel(p); if(hold)return {l:hold,why:hold,hard:true};
  if(p.foreign)return H('외국인 선수는 트레이드할 수 없습니다.');
  if(p.joinY>G.year)return H('올해 입단한 신인은 트레이드할 수 없습니다.');
  try{ if(sdLock(p))return H(sdLockWhy(p)); }catch(e){}
  try{ if(faSignLock(p))return H('FA로 계약한 선수는 다음 시즌 개막 전까지 트레이드할 수 없습니다.'); if(faLock(p))return H('FA 신청 예정 선수는 스토브리그 시작 시 FA 공시가 나기 전까지 트레이드할 수 없습니다.'); }catch(e){}
  if(p.team!==G.user){ try{ if(ntcFor(p,G.user)){ if(!ntcAskable(p,G.user))return H(`트레이드 거부권(${p.ntc}년까지)으로 ${dmd(p.ntcAsk[G.user])}에 우리 구단행을 거절했습니다. 30일 뒤 다시 물을 수 있습니다.`); return {l:'거부권',why:`트레이드 거부권(${p.ntc}년까지)이 있습니다. 제안하면 상대 구단이 선수에게 우리 구단행 동의를 묻습니다.`,hard:false}; } }catch(e){} return null; } /* 상대 거부권 선수도 AI 구단끼리처럼 동의를 물어 데려올 수 있다(조항 감사 11-25) */
  try{ if(tid!=null?ntcFor(p,tid):hasNtc(p))return {l:'거부권',why:`트레이드 거부권(${p.ntc}년까지)이 있어 선수 동의가 필요합니다.`,hard:false}; }catch(e){}
  if(p.noTrade)return {l:'트레이드 불가',why:'트레이드 불가 선수입니다. 다른 구단의 요청을 막지만, 우리가 먼저 제안할 수는 있습니다.',hard:false};
  return null; }
const tradeHard=(p,tid)=>{ const b=tradeBar(p,tid); return !!(b&&b.hard); };
function tradeTags(p,tid){ if(!p)return ''; const T=[];
  if(p.team!==G.user&&p.aiListed)T.push(p.aiUrg?['급매','good','소속 구단이 급하게 정리하려는 매물입니다. 일반 매물보다 싸게 데려올 수 있습니다.']:['매물','acc','소속 구단이 트레이드 매물 목록에 올린 선수입니다.']);
  else if(p.team===G.user&&p.listed)T.push([p.urgent?'급매':'매물','acc','우리가 트레이드 매물 목록에 올린 선수입니다.']);
  const b=tradeBar(p,tid); if(b)T.push([b.l,b.hard?'bad':'warn',b.why]);
  { let g=null; try{ g=injGlass(p); }catch(e){} if(g&&g.lv)T.push([INJ_GLASS_L[g.lv],g.lv>=2?'bad':'warn',injGlassTxt(p,g)]); } /* 12-10 glass body */
  if(p.ys&&!milServing(p))T.push(['육성','warn',`육성선수입니다. 받는 구단의 육성선수가 ${YS_MAX}명을 넘지 않을 때만 트레이드할 수 있고, 넘으면 받는 구단이 자기 육성선수를 정리(정식 등록·방출)해야 합니다.`]); /* 카페 11-25: 누가 육성선수인지 트레이드 화면에서 보이게 */
  return T.map(([l,c,w])=>`<span class="pill ${c} trtag" data-tip="${esc(w)}" title="${esc(w)}" tabindex="0">${l}</span>`).join(''); }
/* 트레이드 작업안의 육성선수 안내(카페 11-25 마스터쉐프): 받는 구단의 육성 n/15, 상대가 자리를 만들고 받는지, 막히면 누가 육성선수이고 무엇을 바꿀지. 우리 쪽 정리는 단장이 버튼으로 확인할 때만 */
function tradeYsNotes(tr){ if(tr.tid==null||tr.tid===G.user)return ''; const give=tr.give||[], get=tr.get||[]; if(!ysInL(give).length&&!ysInL(get).length)return '';
  const me=ysRoomPlan(G.user,give,get), th=ysRoomPlan(tr.tid,get,give), nm=L=>L.map(id=>esc(G.players[id].name)).join(', '), out=[];
  if(th.need)out.push(th.ok?`<div class="note good tys">${esc(ysRoomTxt(th))}</div>`:`<div class="note warn tys">${esc(ysBlockMsg(th,G.user,{}))}</div>`);
  else if(th.inYs.length)out.push(`<p class="small muted tys">${esc(tshort(tr.tid))} 육성선수 ${th.n0}/${YS_MAX}명 → ${th.after}명 · 보내는 육성선수 ${nm(th.inYs)}</p>`);
  if(me.need)out.push(`<div class="note warn tys">${esc(ysBlockMsg(me,G.user,{}))}${me.ok?` <button class="btn small" data-a="tpropose" data-v="ys">우리 육성선수 ${me.need}명 정리하고 제안</button>`:''}</div>`);
  else if(me.inYs.length)out.push(`<p class="small muted tys">우리 육성선수 ${me.n0}/${YS_MAX}명 → ${me.after}명 · 받는 육성선수 ${nm(me.inYs)}</p>`);
  return out.join(''); }
/* 검색 조건: 매물만 · 트레이드 불가 숨기기(기본 숨김). 이름으로 찾을 때는 숨기지 않는다 */
function tradeFindOk(p,nm,blkOnly){ if(UI.findBlk==='blk'&&!p.aiListed)return false; if(!blkOnly&&!nm&&UI.findNT!=='show'&&tradeHard(p))return false; return true; }
function tradeFindBar(){ return `<div class="trade-position trade-blk"><span>보기</span><span class="trade-blk-o">${optRow('findBlk',UI.findBlk==='blk'?'blk':'all',[['all','전체'],['blk','매물만']])}${optRow('findNT',UI.findNT==='show'?'show':'hide',[['hide','트레이드 불가 숨김'],['show','트레이드 불가 포함']])}</span></div>`; }
function intLine(tid,short){ if(!interestKnown(tid))return short?'':'<p class="small muted">친분이 얕아 상대 수요를 모릅니다.</p>';
  const L=aiInterest(tid).map(id=>G.players[id]).filter(Boolean); if(!L.length)return short?'':'<p class="small muted">눈여겨보는 우리 선수 없음</p>';
  return `<div class="intl"><span class="small muted">${short?'관심':'우리 선수 관심'}</span>${L.map(p=>`<button class="pill good" data-a="player" data-v="${p.id}" title="${esc(interestWhy(tid,p))}">${esc(p.name)}${short?'':` · ${esc(interestWhy(tid,p))}`}</button>`).join('')}</div>`; }
function gmCard(t,full){ const g=gmOf(t.id); if(!g)return ''; const c=gmContactView(t.id);
  return `<div class="gmc"><div class="gmc-h">${gmAv(t.id)}<div><b>${badge(t.id,16)} ${esc(tfull(t))}${g.ob?obTag(g.ob):''}</b><span>${g.interim?'단장대행 체제':`${esc(g.name)} 단장 · ${g.age}세`}</span></div><span class="pill ${g.trait==='hard'||g.trait==='miser'?'warn':g.trait==='loyal'?'good':'acc'}">${GMT[g.trait].l}</span></div>
    <div class="gmc-r"><span class="small muted">친분</span>${relBar(t.rel)}<span class="small muted">${relLabel(t.rel)}</span></div>
    <p class="gmc-n">${esc(needText(t.id))}</p>${intLine(t.id,true)}<div class="gmc-q">${negChip(t.id)}</div>
    <details class="trade-gm-details"><summary>능력·경력 자세히</summary>    ${(()=>{ const ab=g.interim?null:gmAbil(g); const rc=gmRecord(t.id); const gc=g.interim?null:gmCon(g,t.id), gv=gmVoice(g); return ab?`${gc?`<p class="small">연봉 <b>${money(gc.sal)}</b> · ${gc.y1}년까지 계약${gv?` · 말투 ${esc(GMV[gv].l)}`:''}</p>`:''}<div class="chips gmab"><span class="pill" title="높을수록 성적의 운에 덜 속습니다">보는 눈 ${ab.eye}</span><span class="pill" title="높을수록 트레이드에서 더 받아 내려 합니다">협상 ${ab.neg}</span><span class="pill" title="높을수록 감독 야구에 맞는 선수를 꾸준히 찾습니다">구단 설계 ${ab.plan}</span><span class="pill" title="높을수록 노장 FA에 덜 씁니다">재정 ${ab.money}</span></div><p class="small muted">${t.mode?`올해 계획: <b>${{contend:'우승 도전',rebuild:'재건',mid:'전력 정비'}[t.mode]||'-'}</b> · `:''}재임 ${rc&&rc.n?`${rc.n}시즌 평균 ${rc.avg.toFixed(1)}위 · 최고 ${rc.best}위 · 가을야구 ${rc.ps}회${rc.ch?` · 우승 ${rc.ch}회`:''}`:`${g.since}년 취임 · 아직 마친 시즌 없음`}</p>`:''; })()}
${full?`<p class="small muted">${esc(GMT[g.trait].d)} ${esc(g.car)} · ${g.since}년부터 재임</p>`:''}${(()=>{ const T=g.interim?[]:aiGmTags(t.id); return T.length?`<div class="chips gmtags">${T.map(x=>`<span class="pill" title="${esc(x.d)}">${esc(x.l)}</span>`).join('')}</div>`:''; })()}
    </details><div class="row"><button class="btn small primary" data-a="tpartnerGo" data-v="${t.id}">트레이드 협상</button><button class="btn small" data-a="gmCall" data-v="${t.id}" ${c.call!=null&&c.call>G.day-14?'disabled':''}>안부 연락${c.call!=null&&c.call>G.day-14?` (${c.call+14-G.day}일 뒤)`:''}</button><button class="btn small" data-a="gmMeal" data-v="${t.id}" ${c.meal!=null&&c.meal>G.day-30?'disabled':''}>식사 (1천만)${c.meal!=null&&c.meal>G.day-30?` · ${c.meal+30-G.day}일 뒤`:''}</button></div>
    ${UI.gmRes&&UI.gmRes.t===t.id?`<div class="note ${UI.gmRes.ok?'good':'warn'} gmc-res">${lk(UI.gmRes.m)}</div>`:''}</div>`; }
function feedList(n){ const W=(G.wire||[]).filter(w=>['트레이드','루머','단장'].includes(w.k)).slice(0,n);
  return W.length?`<div class="feed">${W.map(w=>`<div class="fd"><span class="pill ${w.k==='트레이드'?'acc':w.k==='단장'?'warn':''}">${w.k}</span><span>${lk(w.t)}</span><i>${dsh(w.d)}</i></div>`).join('')}</div>`:'<p class="small muted">소식 없음</p>'; }
/* 조건을 주고 스카우트 보고를 받는다 */
// As in findPackages, a single shortlist reads the same rosters and league
// slots for every proposed swap. Release both caches before render or a deal.
function requestTradeReport(c){
  const own=!_rosM;
  if(own)rosterMemoOn();
  try{return slotsHold(()=>recruitReport(c));}
  finally{if(own)rosterMemoOff();}
}
function recCard(){ const c=Object.assign({k:'SS',type:'now',age:'',sal:''},UI.rec||{}); const R=UI._rec;
  const sel=(f,l,opts)=>`<label>${l}<select data-a="recF" data-v="${f}" aria-label="영입 요청 ${l}">${opts.map(([v,t])=>`<option value="${esc(v)}"${String(c[f])===String(v)?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const form=`<div class="row trade-rec-form">${sel('k','포지션',PSLOTS.filter(k=>k!=='DH').map(k=>[k,SLOTK[k]]))}${sel('type','선수 유형',Object.entries(RTYPE))}${sel('age','나이',[['','나이 무관'],['30','30세 이하'],['26','26세 이하'],['23','23세 이하']])}${sel('sal','연봉',[['','연봉 무관'],['1000','10억 이하'],['500','5억 이하'],['300','3억 이하']])}<button class="btn small primary" data-a="rqGo" aria-live="polite">보고 받기</button></div>`;
  let body=''; if(R){ const pm=id=>{ const q=G.players[id]; return q?tradePlayerRow(q):''; };
    body=R.list.length?`<div class="dealg">${R.list.map((x,i)=>{ const p=G.players[x.id]; if(!p)return ''; const push=x.push&&G.players[x.push], blk=x.blk&&G.players[x.blk];
      return `<div class="deal"><div class="deal-h"><b>${SLOTK[x.k]} · ${RTYPE[R.type]}</b><span class="small muted">${esc(tshort(x.tid))}</span></div>
        <div class="deal-b"><div><span class="eyebrow">후보</span>${tradePlayerRow(p)}</div>${x.give.length?`<div><span class="eyebrow">상대가 원하는 선수</span>${x.give.map(pm).join('')}</div>`:''}</div>
        <ul class="rec-w">${x.why.map(w=>`<li>${esc(w)}</li>`).join('')}<li>${esc(x.cost)}</li>${push?`<li>밀려나는 선수: ${esc(push.name)}(${posLabel(push)})</li>`:''}${blk?`<li class="warn">자리가 막힐 수 있는 유망주: ${esc(blk.name)}(${blk.age}세)</li>`:''}</ul>
        <div class="row">${R.open&&x.give.length?`<button class="btn small primary" data-a="tsugGo" data-v="r:${i}">이대로 제안</button><button class="btn small" data-a="tsugEdit" data-v="r:${i}">조건 고치기</button>`:''}<button class="btn small" data-a="star" data-v="${p.id}">${(G.shortlist||[]).includes(p.id)?'★ 관찰 중':'☆ 관찰 명단'}</button></div></div>`; }).join('')}</div>${R.open?'':'<div class="trade-availability" role="status">트레이드 기간이 아니라 관찰 명단에만 올릴 수 있습니다.</div>'}`
      :emptyState(esc(R.hint||'현재 조건에 맞는 후보가 없습니다.')); }
  return `<section class="card trade-packages"><div class="row between"><h2 class="sec">스카우트에게 영입 요청</h2>${R?`<span class="small muted">우리 ${SLOTK[R.k]} 리그 ${R.rank}위</span>`:''}</div>${form}${body}</section>`; }
/* Task navigation stays in the shell; narrower views use the same native select on PC and phones. */
function tradeModeSelect(key,cur,label,opts){return `<label class="trade-mode-select">${label}<select data-list-action="itab" aria-label="${esc(label)}">${opts.map(([k,l])=>`<option value="${key}:${k}"${cur===k?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;}
function tradeDraftLink(){
  const tr=UI.trade||{},n=(tr.give||[]).length+(tr.get||[]).length;
  const label=n?`협상 작업안 계속 · 선수 ${n}명`:'상대 구단부터 협상';
  const short=n?`협상 계속 · ${n}명`:'구단별 협상';
  return `<button class="btn small" data-a="go" data-v="trade:table" title="${label}">${fmOn()?label:navIco('swap')+short}</button>`;
}
function tcMarket(){const open=tradeOpen(),mode=(UI.it||{}).mkv||'find',cur=['find','listed','sug','req','sell','news'].includes(mode)?mode:'find';
 if(cur==='sell')return tcSell(); /* Old saved modes still open the same player selection. */
 const view=cur;
 const bar=`<div class="trade-back trade-task-tools">${tradeModeSelect('mkv',view,'찾는 방법',[['find','선수 목록에서 찾기'],['listed','다른 구단 매물'],['sug','추천 트레이드'],['req','포지션별 영입 요청'],...(view==='news'?[['news','시장 소식']]:[])])}${tradeDraftLink()}</div>`;
 if(view==='find')return bar+tcFind('buy');
 if(view==='listed')return bar+blockCenter('lg');
 if(view==='req')return bar+recCard();
 if(view==='news')return bar+csec('시장 소식',feedList(14));
 const L=open?tradeSuggest(false):[];UI._tsug=L;
 return bar+deadlineBanner(1)+`<section class="card trade-packages"><div class="row between"><h2 class="sec">추천 트레이드</h2><button class="btn small" data-a="itab" data-v="mkv:req">포지션 지정</button>${open?'<button class="tc-i" data-a="tsugMore">새 추천</button>':''}</div>${UI.deskMsg?`<div class="note ${UI.deskOk?'':'bad'}">${esc(UI.deskMsg)}</div>`:''}${!open?emptyState('지금은 트레이드 기간이 아닙니다.'):L.length?`<div class="dealg">${L.map((x,i)=>dealCard(x,i,'d',tradePlayerRow)).join('')}</div>`:emptyState('추천할 선수가 없습니다. 선수를 검색하거나 포지션을 지정해 보세요.')}</section>`;
}
function tcSell(){const cur=(UI.it||{}).tsv==='listed'?'listed':'value';return `<div class="trade-back trade-task-tools">${tradeModeSelect('tsv',cur,'우리 선수 보기',[['value','제안할 선수 고르기'],['listed','우리 매물 관리']])}${tradeDraftLink()}</div>`+(cur==='listed'?blockCenter('mine'):tcFind('sell'));}
const FIND_PK=['velo','stf','ctl','sta'], FIND_BK=['con','pow','eye','spd','def'], FIND_RK=['stf','ctl','sta','con','pow','eye','spd','def'];
const FIND_SORTS=[['cur','현재 능력'],['war','WAR'],['stat','성적(OPS·평균자책)'],['ofp','잠재력'],['young','어린 순'],['sal','연봉 낮은 순'],['velo','투수 · 구속'],['stf','투수 · 구위'],['ctl','투수 · 제구'],['sta','투수 · 체력'],['con','타자 · 컨택'],['pow','타자 · 파워'],['eye','타자 · 선구안'],['spd','타자 · 주루'],['def','타자 · 수비']];
function tradeListSize(){return fmOn()?18:10;} // 목록은 실제 패널 안에서 스크롤하고 페이지 조작은 아래에 고정한다.
/* All trade cards use the same profile target. Keep actions and explanations
   outside it so that neither their width nor their tap area moves the rating. */
function tradePersonLine(id,body){
  return `<div class="trade-result"${rowTap('player',id)}><span class="pm">${body}</span><span class="rt-go" aria-hidden="true">›</span></div>`;
}
function tradePlayerRow(p,{afterAge='',note=''}={}){
  const club=p.team==null?'':`<span class="trade-result-club">${badge(p.team,16)}${esc(tshort(p.team))}</span>`;
  return tradePersonLine(p.id,pMiniBody(p,club,tradeTags(p)+note,afterAge));
}
function tradeSellActions(p){
  return `<div class="trade-sell-actions"><button class="btn small" data-a="findMine" data-v="${p.id}">시장 가치</button><button class="btn small" data-a="toTradeGive" data-v="${p.id}">협상에 담기</button></div>`;
}
function tcFind(mode="buy"){ const tg=UI.findT&&G.players[UI.findT]&&G.players[UI.findT].team!=null&&G.players[UI.findT].team!==G.user?G.players[UI.findT]:null;
  const mine=UI.findM&&G.players[UI.findM]&&G.players[UI.findM].team===G.user?G.players[UI.findM]:null; const open=tradeOpen();
  const pf=UI.findPos||'all';
  const ft=UI.findTeam||'all', fs=UI.findSort||'cur';
  const fval=p=>{ const h=curLine(p); if(fs==='war')return h?wOf(h,p):-9; if(fs==='stat')return h?(p.isP?(h.outs>=30?-pRate(h).era:-99):(h.pa>=50?bRate(h).ops:-1)):-99; if(fs==='ofp'){const r=scoutReport(p);return r.ofp??r.cur;} if(fs==='young')return -p.age*100+(ovrSeen(p)??0); if(fs==='sal')return -p.sal; if(fs==='velo')return reportVelocity(p,scoutReport(p))?.avg??-1; if(FIND_RK.includes(fs)){ if(ovrMine(p))return p.r[fs]; const v=rTool(scoutReport(p),fs,p); return v??-1; } return ovrSeen(p)??-1; }; /* owner 12-12: other clubs' players sort by what our scouts see, not the true rating */
  const nm='', am=+(UI.findAge||0), sm=+(UI.findSal||0), mf=UI.findMil||'all'; const milOk=p=>mf==='all'||milState(p).k===mf;
  const pool0=Object.values(G.players).filter(p=>p.team!=null&&p.team!==G.user&&!p.foreign&&!p.ys&&!(p.joinY>G.year)&&(!nm||p.name.includes(nm))&&(ft==='all'||p.team===+ft)&&(nm||pf==='all'||(p.isP?scoutPitchSlot(p,p.role?null:scoutReport(p)):p.pos)===pf||(!p.isP&&subsOf(p).includes(pf)))&&(!am||p.age<=am)&&(!sm||p.sal<=sm)&&milOk(p)&&(!FIND_PK.includes(fs)||p.isP)&&(!FIND_BK.includes(fs)||!p.isP)&&tradeFindOk(p,nm,true)).map(p=>({p,v:fval(p)})).sort((a,b)=>b.v-a.v).map(x=>x.p); const pool=pool0.filter(p=>tradeFindOk(p,nm)), nHid=pool0.length-pool.length; UI._findPool=pool; /* 조건에 맞는 선수 전부(예전에는 상위 24명만) */ /* 이름을 넣으면 포지션 필터와 상관없이 찾는다 */
  /* 처음에는 적용한 상세 조건을 펼친다. 직접 접어도 조건과 초기화 대상은 남겨 둔다. */
  const nMore=[am,sm].filter(v=>+v).length+(mf!=='all'?1:0)+(UI.findNT==='show'?1:0), findMore=UI.findMore??(nMore>0);
  const wide=fmOn(), compact=!wide&&innerHeight<500&&innerWidth>innerHeight;
  const more=`<button type="button" class="tc-i" data-a="findMore" data-v="${findMore?'close':'open'}" aria-expanded="${findMore}">${findMore?'상세 조건 접기':'상세 조건'+(nMore?' '+nMore:'')}</button>`;
  const fbar=filterBar({id:'tfind',inline:true,cls:'trade-fbar',reset:wide||compact?undefined:false,
    quick:compact?0:undefined,side:compact?`<span class="trade-brief" role="status">검색 결과 <b>${pool.length}명</b>${nHid?hiI(`트레이드 불가 ${nHid}명 숨김`):''}</span>`:'',
    inlineLimit:findMore?undefined:4,groups:[{l:'포지션',k:'findPos',cur:pf,def:'all',opts:[['all','전체'],...PSLOTS.filter(k=>k!=='DH').map(k=>[k,SLOTS_S[k]])]},{l:'구단',k:'findTeam',cur:ft,def:'all',opts:[['all','전체'],...G.teams.filter(t=>t.id!==G.user).map(t=>[t.id,esc(tnick(t.id))])]},{l:'정렬',k:'findSort',cur:fs,def:'cur',opts:FIND_SORTS},{l:'매물',k:'findBlk',cur:UI.findBlk==='blk'?'blk':'all',def:'all',opts:[['all','매물 여부 무관'],['blk','매물·급매만']]},{l:'나이',k:'findAge',cur:am,def:0,opts:[[0,'전체'],[23,'23세 이하'],[26,'26세 이하'],[29,'29세 이하']]},{l:'연봉',k:'findSal',cur:sm,def:0,opts:[[0,'전체'],[100,'1억 이하'],[300,'3억 이하'],[500,'5억 이하']]},{l:'병역',k:'findMil',cur:mf,def:'all',opts:[['all','전체'],['done','군필·면제'],['svc','복무 중·입대 예정'],['free','미필']]},{l:'트레이드 불가',k:'findNT',cur:UI.findNT==='show'?'show':'hide',def:'hide',opts:[['hide','숨김'],['show','포함']]}],extra:wide?more:''});
  const fk=(UI.findBlk==='blk'?'b':'')+(UI.findNT==='show'?'s':''); const fsShow=UI.findBlk==='blk'?'매물 ':'';
  let A='';
  if(tg){ const pk=open?findPackages(tg.id):[]; UI._find=pk.map(g=>({k:pSlot(tg),id:tg.id,tid:tg.team,give:g,rank0:slotRanks(G.user)[pSlot(tg)]?slotRanks(G.user)[pSlot(tg)].rank:null}));
    A=`<section class="card trade-packages"><div class="row between"><h2 class="sec">${esc(tg.name)}을(를) 얻으려면</h2><button class="tc-i" data-a="findT" data-v="">다른 선수</button></div>${tradePlayerRow(tg)}${galDeskInquiryBox(tg.team,[tg.id])}<p class="small muted">${esc(needText(tg.team))}</p>
      ${!open?emptyState('지금은 트레이드 기간이 아닙니다.'):UI._find.length?`<div class="dealg">${UI._find.map((x,i)=>dealCard(x,i,'f',tradePlayerRow)).join('')}</div>`:emptyState('현재 조건에 맞는 조합이 없습니다.')}</section>`; }
  else {
    const summary=`조건에 맞는 ${fsShow}${pool.length}명 · ${esc((FIND_SORTS.find(x=>x[0]===fs)||FIND_SORTS[0])[1])} 순${FIND_PK.includes(fs)?' (투수만)':FIND_BK.includes(fs)?' (야수만)':''}${nHid?` · 트레이드 불가 ${nHid}명 숨김`:''}`;
    const P=pager('find'+ft+pf+fs+fk,pool,tradeListSize());
    const reset=UI._fbar.tfind.length?'<button type="button" class="tc-i" data-a="fbarReset" data-v="tfind">초기화</button>':'';
    const info=compact?'':wide?`<p class="small muted">${summary}</p>`:`<div class="trade-find-meta">
      <span role="status" aria-label="${esc(summary)}">${fsShow||'검색 결과 '}<b>${pool.length}명</b></span>
      ${nHid?`<button type="button" class="hi-i" data-tip="${esc(summary)}" aria-label="트레이드 불가 ${nHid}명 숨김">?</button>`:''}
      <div>${reset}${more}</div></div>`;
    const list=wide?findTable(P.items):`<div class="fl trade-results" data-pg="find${ft}${pf}${fs}${fk}">${P.items.map(p=>tradePlayerRow(p)).join('')}</div>`;
    A=`<section class="card trade-finder" aria-label="선수 찾기">${fbar}${info}${list}${P.bar}</section>`;
  }
  let B='';
  if(mine){ const why=open?marketWhy(mine.id):'', L=open&&!why?marketFor(mine.id):[]; UI._mkt=L; /* QC 12-18: a player the proposal check blocks shows the reason, not offers */
    B=`<section class="card trade-packages"><div class="row between"><h2 class="sec">${esc(mine.name)}의 시장 가치</h2><button class="tc-i" data-a="findMine" data-v="">다른 선수</button></div>${tradePlayerRow(mine)}<div class="row"><button class="btn small" data-a="toTradeGive" data-v="${mine.id}">협상에 담기</button><span class="small muted">상대 구단과 조건을 직접 고릅니다.</span></div>
      ${!open?emptyState('지금은 트레이드 기간이 아닙니다.'):why?emptyState(esc(why)):L.length?L.map((x,i)=>`<div class="mko"><div class="mko-h">${gmAv(x.tid)}<b>${badge(x.tid,14)} ${esc(tshort(x.tid))}</b><span class="small muted">${esc(GMT[gmOf(x.tid).trait].l)}</span></div><div class="mko-b">${x.give.map(id=>tradePlayerRow(G.players[id])).join('')}</div>${dealMoney([mine.id],x.give)}<div class="row mko-act"><button class="btn small" data-a="mktEdit" data-v="${i}">조건 고치기</button><button class="btn small primary" data-a="mktGo" data-v="${i}">이 조건으로 제안</button></div></div>`).join(''):emptyState('현재 이 선수를 원하는 구단이 없습니다.')}</section>`; }
  else {
    const P=pager('mval',domestic(G.user).filter(p=>!p.ys&&!(p.joinY>G.year)).sort((a,b)=>ovr(b)-ovr(a)),tradeListSize());
    const list=wide?findTable(P.items,tradeSellActions):`<div class="fl trade-results" data-pg="mval">${P.items.map(p=>`<div class="trade-sell-row">${tradePlayerRow(p)}${tradeSellActions(p)}</div>`).join('')}</div>`;
    B=`<section class="card trade-finder" aria-label="제안할 우리 선수">${list}${P.bar}</section>`;
  }
  return (UI.deskMsg?`<div class="note ${UI.deskOk?'':'bad'}">${esc(UI.deskMsg)}</div>`:'')+(mode==='sell'?B:A); }
function tcGms(){ return `<section class="card"><div class="row between"><h2 class="sec">상대 단장</h2><span class="small muted">안부 연락 2주 1회 · 식사 한 달 1회</span></div>${UI.gmMsg?`<div class="note">${esc(UI.gmMsg)}</div>`:''}${(()=>{ const L=G.teams.filter(t=>t.id!==G.user), P=innerWidth<700?pager('gms',L,1):{items:L,bar:''}; /* PC는 아홉 구단 단장을 한 칸에 모두(넓으면 한 화면, 좁으면 칸 안 스크롤, 카페 11-18). 휴대폰만 한 명씩 넘긴다 */ return `<div class="gmg" data-pg="gms">${P.items.map(t=>gmCard(t,true)).join('')}</div>${P.bar}`; })()}</section>`; }
/* 당시 추가 대가는 선수 이름 보관 배열의 꼬리와 명시된 현금을 함께 읽는다. 지명권 없이 지급한 현금도 표시한다. */
function lgTradeExtras(x){ const L=(x.bn||[]).slice((x.bg||[]).length); if(x.cash>0&&!L.some(v=>String(v).startsWith('현금 ')))L.push('현금 '+money(x.cash)); return L; }
function tcReport(){ const my=(G.trades||[]).filter(t=>t.gi).slice().reverse();
  const row=t=>{ const r=tradeReport(t); return `<div class="trr"><div><b>${t.y} ${t.d!=null?dmd(t.d):''} · ${badge(t.with,14)} ${esc(tshort(t.with,t.y))}${t.tri?` · ${badge(t.tri.b,14)} ${esc(tshort(t.tri.b,t.y))} 삼각 트레이드`:''}</b><span>받음 ${esc(trSide(t,'get'))} · 보냄 ${esc(trSide(t,'give'))}</span></div><span class="grade g${t.grade||'C'}">${t.grade||'-'}</span>${r?`<span class="trw ${r.net>=.5?'up':r.net<=-.5?'dn':''}">${r.net>=0?'+':''}${r.net.toFixed(1)} WAR</span>`:''}</div>`; };
  const lg=(G.lgTrades||[]).slice(0,10).map(x=>`<div class="fd"><span class="pill acc">${x.y}</span><span>${esc(tshort(x.a,x.y))} ← ${x.ag.map((id,i)=>{ const n=pNmAny(id); return n==='?'&&x.an?x.an[i]:n; }).join(', ')} / ${esc(tshort(x.b,x.y))} ← ${[...x.bg.map((id,i)=>{ const n=pNmAny(id); return n==='?'&&x.bn?x.bn[i]:n; }),...lgTradeExtras(x).map(esc)].join(', ')}</span><i>${dsh(x.d)}</i></div>`).join('');
  return `  <section class="card"><div class="row between"><h2 class="sec">우리 트레이드 성적표</h2><span class="small muted">평점은 거래 당시 언론 평가, WAR은 이후 실제 성적 차이</span></div>${my.some(t=>!t.snap?.byTeam)?'<p class="small muted">옛 거래 일부는 거래 전 기여가 섞여 있을 수 있습니다. '+hiI('옛 거래는 기준 기록이 없어 거래 전 기여가 포함될 수 있습니다. 새 거래는 거래 이후의 구단별 기여만 집계합니다.')+'</p>':''}${my.length?my.map(row).join(''):'<p class="small muted">트레이드 기록 없음</p>'}</section>
  <section class="card"><div class="row between"><h2 class="sec">리그 트레이드</h2><button class="btn small" data-a="go" data-v="trade:hist">역대 트레이드 전체</button></div>${lg?`<div class="feed">${lg}</div>`:'<p class="small muted">아직 없습니다.</p>'}</section>`; }
/* 역대 트레이드(owner 12-09): every trade of the save (ours, AI-AI, archived), filter by league / our club / one club and by season.
   Rows come from tradeHistRows (engine 09b_trade_archive): WAR is tradeReport's basis, the side ahead by 0.5+ WAR is marked. Paged inside the panel */
function trhItems(s){
  const P=s.get.map(o=>{
    const q=o.id!=null&&(G.players[o.id]||G.arch?.[o.id]);
    const name=esc(o.n)+(o.dr?' <i class="small muted">(지명)</i>':'');
    if(!q)return `<span class="trh-p">${name}</span>`;
    if(!q.r)return `<button type="button" class="trh-p" data-a="player" data-v="${o.id}">${name}</button>`;
    const active=G.players[o.id]===q&&!q.retired;
    const desc=`<span class="pm-heading"><b>${name}</b></span><i class="trh-po">${esc(posLabel(q))}${active?'':' · 은퇴'}</i>`;
    // dvSeen and dv already use the selected scale. Only color the displayed number.
    const value=active?dvSeen(q):dv(ovr(q));
    const score=typeof value==='number'?ratingChip(value):`<b class="rc q">${esc(String(value))}</b>`;
    return tradePersonLine(o.id,pMiniLayout(q,desc,score));
  });
  const X=(s.ex||[]).map(x=>`<span class="trh-x">${esc(x)}</span>`); return P.concat(X).join('')||'<span class="small muted">없음</span>'; }
function trhRow(r){ const me=G.unemp?null:G.user;
  const side=s=>`<div class="trh-s${r.win===s.t?' win':''}${s.t===me?' me':''}"><div class="trh-sh">${badge(s.t,16)}<b>${esc(tshort(s.t,r.y))}</b><span class="trh-l">받음</span>${r.win===s.t?'<span class="pill good trh-w">이득</span>':''}<span class="trh-war num${s.war==null?'':s.war>=.5?' up':s.war<=-.5?' dn':''}">${s.war==null?'-':(s.war>=0?'+':'')+s.war.toFixed(1)} WAR</span></div><div class="trh-g">${trhItems(s)}</div></div>`;
  return `<article class="trh-r"><header class="trh-h"><span class="num">${r.y}${r.d!=null?' '+esc(dmd(r.d)):''}</span>${r.tri?'<span class="pill acc">삼각 트레이드</span>':''}${r.src==='u'?'<span class="pill">우리 거래</span>':''}${(r.tags||[]).map(t=>`<span class="pill">${esc(t)}</span>`).join('')}${r.grade?`<span class="grade g${r.grade}" title="거래 당시 언론 평점">${r.grade}</span>`:''}<span class="trh-res small muted">${r.win!=null?esc(tshort(r.win,r.y))+' 이득':r.gap>=0?'비슷':''}</span></header><div class="trh-b">${r.sides.map(side).join('')}</div></article>`; }
function tcHist(){ const f=Object.assign({c:'all',y:'all',s:'new'},UI.trh||{}); if(G.unemp&&f.c==='me')f.c='all';
  if(f.c!=='all'&&f.c!=='me'){
    if(!G.unemp&&String(f.c)===String(G.user))f.c='me';
    else if(!G.teams.some(t=>String(t.id)===String(f.c)))f.c='all';
  }
  if(f.s!=='war')f.s='new';
  const all=tradeHistRows(); const yrs=[...new Set(all.map(r=>r.y))].sort((a,b)=>b-a); if(f.y!=='all'&&!yrs.includes(+f.y))f.y='all';
  const rows=tradeHistFilter(all,f);
  const fbar=filterBar({id:'trh',inline:true,cls:'trh-fbar',groups:[{l:'구단',a:'trhF',vp:'c:',cur:f.c,def:'all',opts:[['all','전체 리그'],...(G.unemp?[]:[['me','우리 구단']]),...G.teams.filter(t=>G.unemp||t.id!==G.user).map(t=>[t.id,esc(tnick(t.id))])]},{l:'시즌',a:'trhF',vp:'y:',cur:f.y,def:'all',opts:[['all','전체 시즌'],...yrs.map(y=>[y,y+'년'])]},{l:'정렬',a:'trhF',vp:'s:',cur:f.s,def:'new',opts:[['new','최신순'],['war','WAR 차이 큰 순']]}]});
  const key='trh:'+f.c+':'+f.y+':'+f.s, P=pager(key,rows,fmOn()?12:8);
  return `<section class="card trh-card" aria-label="역대 트레이드">${fbar}<div class="trh-sum"><b>${rows.length}건</b><span>거래 후 1군 WAR · 현재 능력</span>${hiI('받은 선수가 그 구단에 있는 동안 낸 1군 WAR입니다. 은퇴 선수도 포함합니다. 능력치는 현재 평가이며 타 구단 선수는 스카우트 추정치입니다. 거래한 해는 거래 뒤 기록만 셉니다. 받은 지명권은 그 지명권으로 뽑은 선수의 기록을 셉니다. 0.5 이상 앞선 쪽을 이득으로 표시합니다.')}</div>${rows.length?`<div class="trh-list" data-pg="${esc(key)}">${P.items.map(trhRow).join('')}</div>${P.bar}`:'<p class="small muted">조건에 맞는 트레이드가 없습니다.</p>'}</section>`; }
function tradeCenter(){faCelebrate();const s=curSub('trade'),BODY={block:()=>blockCenter('off'),market:tcMarket,sell:tcSell,fa:faCenter,find:()=>tcFind('buy'),offers:()=>blockCenter('off'),gms:tcGms,report:tcReport,hist:tcHist};
 const tools=s==='block'||s==='offers'?moreMenu([
   {a:'go',v:'trade:report',l:'우리 성적표'},
   {a:'tradeNews',l:'시장 소식'}
 ],{label:'성적표·시장 소식',cls:'trade-extra',ico:'<span>성적표·시장 소식</span>'+MM_CHEV}):'';
 const extra=s==='table'?`<div class="trade-back trade-draft-heading"><b>협상 작업안</b>${tradePhoneDesk()?hiI('선수·현금·지명권을 골라 제안할 수 있습니다.'):'<span class="small muted">선수·현금·지명권을 골라 제안</span>'}<button class="btn small" data-a="go" data-v="trade:sell">우리 선수 고르기</button></div>`:s==='gms'||s==='report'||s==='hist'?`<div class="trade-back trade-history-tools"><button class="btn small" data-a="go" data-v="trade:${s==='gms'?'table':'block'}">‹ ${s==='gms'?'협상 작업안으로':'받은 제안으로'}</button><b>${s==='gms'?'상대 단장':s==='hist'?'역대 트레이드':'우리 성적표'}</b>${s==='report'?'<button class="btn small" data-a="go" data-v="trade:hist">역대 트레이드</button>':s==='hist'?'<button class="btn small" data-a="go" data-v="trade:report">우리 성적표</button>':''}</div>`:s==='block'||s==='offers'?`<div class="trade-back trade-task-tools"><button class="btn small" data-a="itab" data-v="blkv:mine">우리 매물 관리</button>${tools}</div>`:'';
 return `<div class="trade-workspace" data-route="${s}">${subTabs('trade')}${s==='table'?tradeView(extra+deadlineBanner(1)):extra+(BODY[s]||tcMarket)()}</div>`;
}
/* owner 12-02: no celebration popup after deals/picks (grades and fan lines felt tacky). The same content goes to the inbox as a press/fan report and a short toast confirms */
function stampToInbox(){ const s=UI.stamp; UI.stamp=null; if(!s||typeof G==='undefined'||!G)return; const t=s.title||'거래 성사', strip=x=>String(x||'').replace(/<[^>]*>/g,'');
  try{ const body=[strip(s.msg),s.extra?'종합 '+strip(s.extra):'',s.grade?'언론 평점 '+s.grade:'',...((s.fans||[]).length?['','팬 게시판 반응',...s.fans.slice(0,5).map(c=>'· '+(c.nick?c.nick+': ':'')+strip(c.t))]:[])].filter((x,i,a)=>x!==''||i>0&&a[i-1]!=='').join(String.fromCharCode(10)); if(s.grade||(s.fans||[]).length)mail('홍보팀',`[반응] ${t}`,body,{kind:'기록'}); }catch(e){}
  // A three-way receipt already leads with its title. Keep that title only once in the toast.
  try{
    const msg=strip(s.msg),detail=msg.startsWith(t+':')?msg.slice(t.length+1).trim():msg;
    toast(detail&&detail!==t?`${t} · ${detail.slice(0,48)}`:t);
  }catch(e){} }
function stampView(){ const s=UI.stamp; return `<div class="stamp-w" data-a="stampOff"><div class="stamp"><b>${esc(s.title||'거래 성사')}</b><span>${esc(s.msg)}</span>${s.extra?`<div class="sg st-extra">종합 ${s.extra}</div>`:''}${s.grade?`<div class="sg">언론 평점 <i class="grade g${s.grade}">${s.grade}</i></div>`:''}${s.fans&&s.fans.length?fanLinesHtml(s.fans,'팬 게시판 반응'):''}<em>눌러서 닫기</em></div></div>`; }
function unempJobs(J){ J=J.filter(j=>!j.done&&!j.hid&&(j.exp==null||G.day<j.exp)&&(j.who==null||j.who===legMeK())); return J.length?`<div class="eyebrow">받은 제의</div>${J.map(j=>`<div class="job">${badge(j.tid,36)}<div><b>${esc(tname(j.tid))}</b>${(m=>m?` <span class="pill warn" title="${esc(m)}">조건 밖</span>`:'')(typeof jobPrefMiss==='function'?jobPrefMiss(j.tid,j.terms?j.terms.sal:null):'')}${j.terms&&j.terms.broke?'<span class="small bad">생활비가 바닥 · 연봉을 낮춰 제시</span>':''}<span class="small muted">${j.terms?`연봉 ${money(j.terms.sal)} · ${j.terms.yrs}년 · `:''}${esc(needText(j.tid))} · ${j.exp!=null?dmd(j.exp-1)+'까지 답변':'답변 기한 정보 없음'}</span><span class="small">${esc(jobBrief(j.tid).join(' · '))}</span></div><button class="btn primary" data-a="jobYes" data-v="${jobRef(j)}">${jobIvNeed(j)?'면접 보기':'수락 검토'}</button><button class="btn" data-a="jobNo" data-v="${jobRef(j)}">거절</button></div>`).join('')}`:'<p class="small">받은 제의 없음</p>'; }
function unempView(){ const J=(G.jobs||[]).filter(j=>!j.done&&!j.hid); const U=G.unemp; const days=G.day-(U.since??G.day); const mo=Math.floor(days/30);
  const rep=gmFame(),odds=rep>=700?'자주':rep>=500?'가끔':rep>=300?'드물게':'거의 오지 않음';
  return `<section class="card hero"><div class="eyebrow">${U.k==='hs'?'프로 구단 단장 제의':`야인 · ${mo?`${mo}개월째`:`${days}일째`}`}</div>${U.k==='hs'?'':`<h2 class="sec">${U.k==='overseas'?(ABROAD_START_ON?'다음 구단을 선택하세요':'해외 구단 단장직을 마쳤습니다'):esc(tname(U.from??G.user))+' 단장에서 물러났습니다'}</h2>`}<p class="small">${esc(U.msg)}</p>
    <dl class="tsum"><div><dt>단장 명성</dt><dd class="num">${rep}</dd></div><div><dt>평판</dt><dd>${esc(repLabel(rep))}</dd></div><div><dt>제의 가능성</dt><dd>${odds}</dd></div></dl>
    ${(()=>{ const S=personalState(), c=LIVE_UNEMP[S.life||0]; return `<p class="small${personalBroke()?' bad':''}">개인 잔액 ${money(S.cash)} · 월 생활비 ${money(c)}(${esc(PERSONAL_LIFE[S.life||0].l)})${personalBroke()?' · 생활비가 바닥났습니다. 제의 연봉이 10% 낮게 들어옵니다.':''}</p>`; })()}
    <p class="small sdesc">${U.k==='hs'?'운영 이사로 일하는 동안에도 프로 구단의 단장 제의를 받을 수 있습니다. 대회 성적과 제자들의 프로 지명이 명성을 올립니다. ':''}시간은 그대로 흐릅니다. 다른 구단이 단장을 바꿀 때(주로 시즌이 끝난 뒤, 가끔 7월) 명성을 보고 제의가 옵니다. 쉬는 지 한 달이 지나면 매달 중순 하위권 구단이 쇄신을 이유로 연락해 오기도 합니다. 쉬는 동안 명성은 500점까지 조금씩 회복됩니다. 오른쪽 위 계속을 누르며 기다리세요.</p>
    ${unempJobs(J)}
    <div class="row" style="margin-top:8px">${!G.hsDir&&ABROAD_START_ON?ovgmLink('ovgmOpen','MLB','해외 단장 취임','btn primary'):''}<button class="btn small" data-a="retireGM">단장 경력 마치기</button></div></section>`; }

/* 야인 리그 열람(구단주 11-26, 카페 불꽃남자정대만): 구단별 감독·단장과 리그 전체 소식. 읽기 전용 */
function unempLeagueLinks(){ const L=[['stand','순위'],['score','일정·결과'],['rec','기록'],['stat','통계'],['wire','리그 뉴스'],['world','해외 뉴스'],['nt','국가대표'],['am','고교·대학'],['hist','역사']];
  return `<section class="card"><div class="row between"><h2 class="sec">리그 정보</h2><span class="small muted">야인이어도 리그 정보는 모두 볼 수 있습니다</span></div><div class="row wrap" style="gap:6px">${L.map(([k,l])=>`<button class="btn small" data-a="go" data-v="league:${k}">${l}</button>`).join('')}<button class="btn small" data-a="tab" data-v="overseas">해외 리그</button></div></section>`; }
function unempStaffCard(){ const {order}=standOrder(); const ids=(order&&order.length?order.map(o=>o.tid):G.teams.map(t=>t.id));
  const row=tid=>{ const m=G.mgr&&G.mgr[tid], g=team(tid).gm; return `<tr><td><button class="lnk tname" data-a="lteamGo" data-v="${tid}">${badge(tid,16)} ${esc(tshort(tid))}</button></td><td>${m?esc(m.name)+(m.interim?' <span class="pill warn">대행</span>':''):'<span class="muted">공석</span>'}</td><td>${g?esc(g.name)+(g.interim?' <span class="pill warn">대행</span>':''):'-'}</td></tr>`; };
  return `<section class="card"><div class="row between"><h2 class="sec">구단별 감독·단장</h2><span class="small muted">대행 체제 구단에서 제의가 오기 쉽습니다</span></div><div class="tw"><table class="mst"><thead><tr><th>구단</th><th>감독</th><th>단장</th></tr></thead><tbody>${ids.map(row).join('')}</tbody></table></div></section>`; }
function unempNewsCard(){ const K=['FA','트레이드','이적','외국인','감독','단장','코치','구단','기록','포스트시즌','드래프트','징계','리그'];
  const W=(G.wire||[]).filter(w=>K.includes(w.k)).slice(0,15); if(!W.length)return '';
  return `<section class="card"><div class="row between"><h2 class="sec">리그 소식</h2><span class="small muted">FA 이적·트레이드·감독·단장 인사</span></div><div class="list">${W.map(w=>`<div class="item">${w.tid!=null?badge(w.tid,20):''}<span class="pill">${esc(w.k)}</span><span class="small">${esc(w.t)}</span><span class="small muted">${dsh(w.d)}</span></div>`).join('')}</div></section>`; }
/* PC 선수 찾기: FM 선수 검색처럼 한 줄 표(얼굴·이름·소속·포지션·나이·종합·잠재·올해 기록·연봉·계약·병역·협상) */
function findTable(L,actions){ const st=p=>{ const h=curLine(p); return !h?'<span class="muted">기록 없음</span>':yrTag(h)+' '+(p.isP?(h.outs?`ERA ${pRate(h).era.toFixed(2)} · ${ipStr(h.outs)}이닝`:'-'):(h.pa?`OPS ${fmt3(bRate(h).ops)} · ${h.hr||0}홈런`:'-')); };
  return `<div class="tw fnd-w"><table class="fnd-t"><thead><tr><th>선수</th><th>소속</th><th>포지션</th><th>나이</th><th>종합</th><th>잠재력</th><th>기록</th><th>연봉</th><th>계약</th><th>병역</th><th data-tw-pin>${actions?'제안':''}</th></tr></thead><tbody>${L.map(p=>{ const rp=scoutReport(p), pot=rp.ofp==null?'?':`<span title="${esc(potTierP(rp,p).s)}">${potStars(potTierP(rp,p).st)}</span>`;
    return `<tr${rowTap('player',p.id)}><td><span class="pm-n">${avImg(p)}<b>${esc(p.name)}</b></span>${tradeTags(p)}</td><td>${badge(p.team,16)} ${esc(tnick(p.team))}</td><td>${esc(posLabel(p))}</td><td>${p.age}</td><td><span class="trade-condition">${rchipG(rp.cur,rp.exact)}${condChip(p)}</span></td><td class="small">${pot}</td><td class="small">${st(p)}</td><td>${money(p.sal)}</td><td class="small">${esc(tContract(p))}</td><td class="small">${esc(milState(p).l)}</td>${actions?`<td class="trade-table-actions">${actions(p)}</td>`:'<td class="rt-go" aria-hidden="true">›</td>'}</tr>`; }).join('')}</tbody></table></div>`; }
