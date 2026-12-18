/* OOTP 12-02 trade builder: partner need bar + "맞춰 보기" package cards (engine trFitPackages / trNeedBar, 16e_trade_fit + 23c_league_report).
   No popup: the cards sit inside the negotiation board; one tap loads a package into the builder, proposing stays a separate tap. */
const LR_SHORT={C:'포','1B':'1','2B':'2','3B':'3',SS:'유',LF:'좌',CF:'중',RF:'우',SP:'선',RP:'불'};
function lrRankCol(rank,n){ const q=n>1?(rank-1)/(n-1):0; return q<=.12?'var(--r70)':q<=.3?'var(--r55)':q<=.5?'var(--r50)':q<=.7?'var(--r45)':q<=.88?'var(--r35)':'var(--r20)'; }
function trNeedBarHtml(tid){ let B=[]; try{ B=trNeedBar(tid); }catch(e){ B=[]; } if(!B.length)return '';
  return `<span class="tneed" aria-label="상대 포지션 전력"><i class="tneed-l">전력</i>${B.map(x=>`<b class="tneed-c${x.want?' want':''}${x.rank==null?' q':''}" style="--c:${x.rank==null?'#8a96a4':lrRankCol(x.rank,x.n)}" data-tip="${esc(SLOTS_S[x.k]+(x.rank==null?' 스카우트 정보 없음':' 리그 '+x.rank+'위')+(x.want?' · 보강 원함':''))}">${LR_SHORT[x.k]}</b>`).join('')}${hiI('우리 스카우트가 본 상대 구단 포지션별 전력 순위입니다. 파랑·초록일수록 강하고 주황·빨강일수록 약합니다. 테두리 친 칸은 상대 단장이 보강을 원하는 자리라, 그 자리 선수를 보내면 더 후하게 봅니다.')}</span>`; }
function trFitSig(tr){ return [tr.tid,(tr.get||[]).join(','),pkNorm(tr.pk).get.join(','),G.year,G.day,(G.trades||[]).length].join('|'); }
const TRF_KIND={players:'선수만',pick:'지명권 포함',cash:'현금 포함'}, TRF_TIER={low:['부담 작음','good'],fair:['적정','acc'],high:['출혈 큼','warn']};
function trFitPanel(tr){ if(!tr||tr.tid==null)return ''; const pg=pkNorm(tr.pk).get; if(!(tr.get||[]).length&&!pg.length)return '';
  const F=UI.trFit&&UI.trFit.sig===trFitSig(tr)?UI.trFit:null, R=F&&F.res;
  const head=`<div class="trfit-h"><b>맞춰 보기</b><span class="small muted">받을 선수는 그대로, 상대가 받아들일 우리 쪽 조합</span>${hiI('상대 단장이 실제 제안을 판단하는 기준 그대로 우리 선수(주전 제외)·지명권·현금 조합을 찾아, 우리 손실이 적은 순으로 최대 3개를 보여 줍니다. 불러온 뒤 제안하기를 눌러야 보냅니다. 협상 횟수·거부권 동의·거래 간격 같은 제한은 그대로입니다. 하루가 지나거나 조건이 바뀌면 다시 맞춰 보세요.')}<button class="btn small${R?'':' primary'}" data-a="trFit">${R?'다시 맞춰 보기':'맞춰 보기'}</button></div>`;
  if(!R)return `<div class="trfit">${head}</div>`;
  const nm=id=>G.players[id]?G.players[id]:null;
  const card=(c,i)=>{ const T=TRF_TIER[c.tier]||TRF_TIER.fair, dSal=sum(c.get.map(id=>nm(id)?nm(id).sal:0))-sum(c.give.map(id=>nm(id)?nm(id).sal:0));
    const items=[...c.give.map(id=>{ const p=nm(id); return p?`<span class="trfit-p">${esc(p.name)}<i>${esc(posLabel(p))} · ${p.age}세</i></span>`:''; }),...c.pk.give.map(k=>{ const q=pkParse(k); return `<span class="trfit-p pk">${q.y} ${q.rd}라운드${q.o!==G.user?` (${esc(tshort(q.o))})`:''}<i>지명권</i></span>`; }),...(c.cash>0?[`<span class="trfit-p cash">${money(c.cash)}<i>현금</i></span>`]:[])].join('');
    return `<div class="trfit-c"><div class="trfit-ch"><span class="pill ${T[1]}">${T[0]}</span><span class="pill">${c.kind==='cash'&&!c.give.length&&!c.pk.give.length?'현금만':TRF_KIND[c.kind]||''}</span><span class="small muted num">연봉 ${dSal>=0?'+':''}${money(dSal)}</span></div><div class="trfit-b">${items}</div><button class="btn small primary" data-a="trFitLoad" data-v="${i}">이 조합 불러오기</button></div>`; };
  const body=R.list.length?`<div class="trfit-g">${R.list.map(card).join('')}</div>`:`<p class="small trfit-none">${R.why==='gate'?esc(R.gate||'상위 지명권은 값으로 맞출 수 없습니다.'):R.why==='closed'?'트레이드 기간이 아닙니다.':'맞출 수 있는 조합이 없습니다. 받을 선수를 줄이거나 다른 선수로 바꿔 보세요.'}</p>`;
  return `<div class="trfit">${head}${body}</div>`; }
Object.assign(A,{
  trFit(){ const tr=UI.trade; if(!tr||tr.tid==null)return; let res; try{ res=trFitPackages(tr.tid,tr.get||[],pkNorm(tr.pk).get); }catch(e){ res={list:[],n:0,why:'none'}; } UI.trFit={sig:trFitSig(tr),res}; render(); },
  trFitLoad(v){ const tr=UI.trade, F=UI.trFit; if(!tr||!F||F.sig!==trFitSig(tr))return; const c=F.res.list[+v]; if(!c)return;
    const f=trFitFresh(tr.tid,c); /* QC 12-18: recheck membership and tradability at load time (a player released the same day stays in old cards) */
    tr.give=f.give; tr.cash=f.cash; tr.pk=f.pk; tr.counters=null; tr.ok=false; tr.want=null;
    if(f.drop.length){ UI.trFit=null; tr.msg=`${f.drop.join(', ')}은(는) 맞춰 본 뒤 방출·부상 등으로 보낼 수 없게 돼 빼고 불러왔습니다. 다시 맞춰 보기를 눌러 새 조합을 찾아보세요.`; }
    else tr.msg='맞춰 본 조합을 불러왔습니다. 확인하고 제안하기를 누르세요.'; render(); },
});
