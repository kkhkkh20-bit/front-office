/* ---------- 12-06g 경기 운영 계획 (선수단 > 전력 > 경기 운영 계획). Engine: 47d_game_plan.js ----------
   The screen opens with the manager's current plan (agreed lines + his own choices). The draft lives in UI.gpD (not saved) until the GM asks the
   manager; the odds per changed line are shown before submitting. Three columns on PC (lineup | rotation + bullpen | pitching plan + agreement),
   stacked on phones. Each column scrolls inside itself so the PC page never scrolls.
   Owner 12-06: lineup and late-relief board are edited by drag and drop (mouse; 12-11 also touch after a long press) or tap-to-select then tap-to-place.
   Drag/tap tokens: b:<pid> bench bat, s:<i> batting slot, p:<i> slot position, pen:<pid> reliever, late:a|b|cl board slot (gpAct). */
let gpDraftGame=null;
function gpDraft(){ const tid=G.user, roster=actOf(tid).map(p=>p.id).sort((a,b)=>a-b).join(',');
  const D=UI.gpD; if(D&&gpDraftGame===G&&D._day===G.day&&D._tid===tid&&D._mid===(G.mgr[tid]||{}).id&&D._roster===roster)return D;
  if(D){ UI.gpFieldRow=null; UI.gpSel=null; UI._gpDrag=null; UI.gpMenu=null; UI.gpRes=null; }
  const N=gplDefault(tid); N._day=G.day; N._tid=tid; N._mid=(G.mgr[tid]||{}).id; N._roster=roster; gpDraftGame=G; UI.gpD=N; return N; }
const gpP=id=>G.players[id];
const gpBt=p=>p?(p.bt==='양'?'양타':p.bt==='좌'?'좌타':'우타'):'';
/* pen membership follows the rotation: 1st-team pitchers not in the rotation; new arms enter as middle relief */
function gpNorm(D){ const tid=G.user; const d=depth(tid); const pit=[...new Set([...d.sp,...d.pen].map(p=>p.id).concat(D.rot))]; const rot=new Set(D.rot), on=new Set(pit.filter(id=>!rot.has(id)));
  const P=D.pen||{cl:null,su:[],mr:[],mu:[],lr:null}; const f=a=>(a||[]).filter(id=>on.has(id)); const o={cl:on.has(P.cl)?P.cl:null,su:f(P.su),mr:f(P.mr),mu:f(P.mu),lr:on.has(P.lr)&&P.lr!==P.cl?P.lr:null};
  const seen=new Set([o.cl,...o.su,...o.mr,...o.mu,o.lr]); for(const id of pit)if(on.has(id)&&!seen.has(id))o.mr.push(id); D.pen=o; return D; }

function gpRenderFieldRule(el){
  const cards=()=>[...document.querySelectorAll('.gp-def .fmp-at')];
  const positions=new Map(cards().map(card=>[card.className,card.getBoundingClientRect()]));
  const wrap=document.querySelector('.gp-wrap'), scroll=wrap?.scrollTop||0;
  const listScroll=document.querySelector('.gp-field-chips')?.scrollTop||0;
  const sideScroll=document.querySelector('.gp-def>.gp-tcol')?.scrollTop||0;
  const focused=el===document.activeElement;
  const axis=el?.dataset.listX;
  UI.gpFieldDetails=!!document.querySelector('.gp-field-details')?.open;
  render();
  gpFitBoard();
  const newWrap=document.querySelector('.gp-wrap'), list=document.querySelector('.gp-field-chips');
  if(newWrap)newWrap.scrollTop=scroll;
  const side=document.querySelector('.gp-def>.gp-tcol');
  if(side)side.scrollTop=sideScroll;
  if(list)list.scrollTop=listScroll;
  if(focused){
    const next=axis?document.querySelector('.gp-field-rules [data-list-x="'+axis+'"]')
      :el?.dataset.a==='gpFieldPreset'?document.querySelector('.gp-formations [aria-pressed="true"]')
      :el?.dataset.a==='gpFieldRunner'?document.querySelector('.gp-runners [data-v="'+el.dataset.v+'"]')
      :list?.querySelector('[aria-pressed="true"]');
    next?.focus({preventScroll:true});
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const card of cards()){
    const old=positions.get(card.className), now=card.getBoundingClientRect();
    if(!old||!now.width)continue;
    const dx=old.left-now.left, dy=old.top-now.top;
    if(Math.abs(dx)+Math.abs(dy)<1)continue;
    card.animate([{translate:dx+'px '+dy+'px'},{translate:'0 0'}],{duration:300,easing:'ease-out'});
  }
}
const GP_BOARD_FORMATIONS=['base','in','dp','deep','left','right','auto','pull'];
const gpBoardFormation=k=>k==='pull'?'타석 맞춤 시프트':GP_FIELD[k];
const GP_BOARD_TRADEOFF={
  in:'홈 송구에 유리합니다. 빠른 땅볼을 잡을 시간이 줄어듭니다.',
  dp:'유격수와 2루수가 2루로 좁혀 섭니다. 양옆 땅볼 길이 넓어집니다.',
  deep:'외야 장타를 막기 쉬워집니다. 짧은 뜬공이 떨어질 공간이 넓어집니다.',
  left:'1루 쪽으로 이동합니다. 3루 쪽 공간이 넓어집니다.',
  right:'3루 쪽으로 이동합니다. 1루 쪽 공간이 넓어집니다.',
  pull:'기록상 당겨치는 타자에게만 적용합니다. 반대쪽 공간이 넓어집니다.'
};
function gpBoardCondition(r){
  if(r.condition!=='custom')return GP_FIELD_CONDITIONS[r.condition];
  const w=r.when, result=[];
  for(let i=0;i<3;i++)if(w.runners&(1<<i))result.push((i+1)+'루 주자');
  if(w.inn>1)result.push(w.inn+'회 이후');
  for(const [k,[,options]] of Object.entries(GP_FIELD_WHEN))if(w[k]!=='any')result.push(options[w[k]]);
  return result.join(' · ')||'조건을 선택하세요';
}
/* Preserve shared sorts across tabs. A hidden column must not order the rows or change the first click on the visible default. */
function gpSquadTable(){
  const tab=gpActiveTab();
  const splitMode=tab==='off'?UI.gpSplit||'season':'season';
  const COLS=tab==='pit'?[['slot','역할'],['name','이름'],['th','좌우',1],['ovr','종합'],['cond','컨디션'],['fat','피로',1],['era','ERA',1],['ip','이닝',1],['rest','휴식',1]]:[...(tab==='def'?[['bo','타순']]:[]),['slot','자리'],['name','이름'],['pos','포지션'],['bt','타석',1],['ovr','종합'],['cond','컨디션'],['fat','피로',1],...(splitMode==='season'?[['avg','타율',1],['obp','출루율',1],['ops','OPS',1]]:[['splitPA','타석'],['splitOPS','OPS']])];
  const compact=typeof matchMedia==='function'&&matchMedia('(max-width:520px)').matches; /* .gt-x */
  const s=UI.gpSort;
  const sort=s&&COLS.some(([k,,x])=>k===s.k&&!(x&&compact))?s:{k:tab==='def'?'bo':'slot',d:1};
  return {tab,splitMode,COLS,sort};
}
function gpView(){ const tid=G.user; if(G.unemp)return emptyState('맡은 구단이 없습니다.'); const m=G.mgr[tid]; if(!m)return `<div class="empty-state gp-nomgr" role="status"><p><b>감독이 없어 경기 운영 계획을 세울 수 없습니다.</b> 경기 운영은 감독과 합의해 정하므로, 감독을 먼저 선임해 주세요.</p><button type="button" class="btn primary" data-a="go" data-v="staff:mgr">감독 선임하러 가기</button></div>`; /* UI audit 12-12 item 16: reason + shortcut */
  if(gpActiveTab()==='prep'&&spoilG())return gpPrepHeld();
  const D=gpNorm(gpDraft()); const chk={err:gpCheck(D,tid,gpChanged(D,tid)).err,warn:gpCheck(D,tid).warn}; const odds=chk.err.length?[]:gpOdds(D,tid); const g=gpCur(tid); const hand=UI.gpH==='L'?'L':'R', key='ln'+hand;
  if(gpActiveTab()==='prep')return gpPrepView(D,chk,odds,g,m);
  const bats=actOf(tid).filter(p=>!p.isP).sort((a,b)=>ovr(b)-ovr(a)), pits=actOf(tid).filter(p=>p.isP&&healthy(p)).sort((a,b)=>spV(b)-spV(a));
  const wOf=(k,id)=>chk.warn.filter(w=>w.k===k&&w.id===id);
  const sel=(act,x,cur,opts,lab,extra)=>`<select class="gp-sel" data-list-action="${act}" data-list-x="${x}" aria-label="${esc(lab)}"${extra||''}${UI.advRun?' disabled':''}>${opts.map(([v,l])=>`<option value="${esc(String(v))}"${String(cur)===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const cur=gplDefault(tid), chg=k=>!gpSame(k,D,cur)?'<span class="gp-chg">변경</span>':g&&g.L[k]!=null?'<span class="gp-agr">합의</span>':'';
  /* two tabs (owner 12-06: "실행은 감독이 하되 플랜은 단장이"): 수비 = field positions + pitching plan, 공격 = batting order + pinch plan (phase 2) */
  const {tab,splitMode,COLS,sort:{k:SK,d:SD}}=gpSquadTable();
  const L=D[key], hd=hand==='L'?'좌':'우', selT=UI.gpSel||'';
  const tok=(t,cls,body,lab)=>`<button type="button" class="gp-tok ${cls}${selT===t?' sel':''}${selT&&gpFits(selT,t)?' tgt':''}" data-a="gpTap" data-v="${t}" data-gpd="${t}" data-gpt="${t}" aria-label="${esc(lab)}"${UI.advRun?' disabled':''}>${body}</button>`;
  /* 12-07 owner (FM-style, image first): face card = portrait, position/role chips on top, overall in the corner, condition arrow, name, one small line */
  const chipC=x=>x==='C'?'c':['1B','2B','3B','SS'].includes(x)?'if':['LF','CF','RF'].includes(x)?'of':x==='DH'?'dh':'p';
  const chip=x=>`<em class="gp-chip k-${chipC(x)}">${esc(x)}</em>`;
  const fitV=(p,pos)=>pos==='DH'?null:p.pos===pos?100:Math.round((pexpOf(p)||{})[pos]||0);
  const stars=v=>{ if(v==null)return '<i class="gp-st">지명타자</i>'; const n=Math.max(0,Math.min(5,Math.round(v/20))); return `<i class="gp-st ${v>=80?'good':v>=50?'warn':'bad'}" title="숙련 ${v}">${'★'.repeat(n)}${'☆'.repeat(5-n)}</i>`; };
  const fatD=p=>(p.fat||0)>=50?`<em class="gp-fat ${(p.fat||0)>=80?'bad':'warn'}" title="피로 ${Math.round(p.fat)}"></em>`:'';
  const arrowT=p=>condChip(p,'gp-cd');
  const card=(p,chips,sub,ring)=>`<span class="gp-fc${ring?' r-'+ring:''}">${avImg(p)}<span class="gp-chips">${chips||''}</span>${fatD(p)}${arrowT(p)}${healthy(p)?'':'<em class="gp-inj" title="부상">부상</em>'}</span><b>${esc(p.name)}</b>`;
  const fitR=(p,pos)=>{ const v=fitV(p,pos); return v==null?'':v>=80?'good':v>=50?'warn':'bad'; };
  const emptyF=l=>`<span class="gp-fc gp-ec"></span><b>${esc(l)}</b>`;
  /* 12-07 v3 (owner): reuse the stadium lineup board (58_lineup_field lfCard/lineupField, the Golden Glove look) — glass cards, team-color strip, face frame; drag/tap attributes ride on x.btn */
  const tcol=typeof cTeamCol==='function'?cTeamCol(tid):'#c33';
  const btnA=(t,lab,fit)=>`data-a="gpTap" data-v="${t}" data-gpd="${t}" data-gpt="${t}" aria-label="${esc(lab)}"${selT===t?' data-gst="sel"':selT&&gpFits(selT,t)?' data-gst="tgt"':''}${fit?` data-fit="${fit}"`:''}${UI.advRun?' disabled':''}`;
  /* Both the lineup card and player list use the same condition indicator. */
  const KG=x=>x==='C'?'c':['1B','2B','3B','SS'].includes(x)?'if':['LF','CF','RF'].includes(x)?'of':x==='DH'?'dh':x;
  const starH=v=>{ const n=Math.max(0,Math.min(10,Math.round((v||0)*2))); let h=''; for(let i=0;i<5;i++)h+=n>=2*i+2?'<i class="on">★</i>':n===2*i+1?'<i class="hf">★</i>':'<i>★</i>'; return `<span class="fmc-st" title="${(n/2).toFixed(1)}">${h}</span>`; };
  const abS=p=>{ const d=+dv(ovr(p)); return isFinite(d)?(d-20)/8:2.5; };
  const condI=p=>condChip(p,'fmc-cd');
  const barH=b=>`<span class="fmc-bar"><i class="k-${b[1]}">${esc(b[0])}</i><i class="k-${b[3]}">${esc(b[2])}</i></span>`;
  /* 12-07 v5: while the photo sheet is still loading avImg gives the grey silhouette (F6WAIT); show the generated face instead (same path as G.f6off, photos off). data-face-view stays, so faceViewRefresh swaps in the photo when it arrives */
  const faceH=p=>{ const h=avImg(p,true); if(typeof F6WAIT==='undefined'||!h.includes(F6WAIT))return h; let u=''; const o=G.f6off; try{ G.f6off=true; u=faceSVG(p)||''; }catch(e){ u=''; } finally{ G.f6off=o; } return u&&u!==F6WAIT?h.replace(F6WAIT,u).replace('<img ','<img data-face-alt="1" '):'<span class="fmc-sil"></span>'; };
  /* 12-07 v5 (owner): the manager speaks per player — a small badge on any card or row he objects to or will change on the day; hover shows it, selecting the card puts it in the bottom bar */
  const MW=new Map(); for(const w of chk.warn)if(w.id!=null&&(w.k===key||w.k==='pi'||w.k==='php'||w.k==='rot')&&!MW.has(w.id))MW.set(w.id,w.t);
  const fixW=id=>{ const p=gpP(id); if(!p)return null; if(!healthy(p))return '다쳐서 그날은 제가 다른 선수로 정하겠습니다'; if(p.susp>G.day)return '출장 정지라 그날은 다른 선수로 갑니다'; if(!p.isP&&(p.fat||0)>=85)return '많이 지쳐서 그날은 쉬게 하겠습니다'; return null; };
  const mgWhy=id=>fixW(id)||MW.get(id)||null;
  const mgB=id=>{ const w=mgWhy(id); return w?`<em class="fmc-mg" title="${esc(m.name)} 감독: ${esc(w)}" aria-label="감독 의견: ${esc(w)}">감</em>`:''; };
  const piOf=id=>(D.pi&&D.pi[id])||{}, piTag=id=>{ const x=piOf(id); const t=[x.st===2?'그린':x.st===0?'도루×':'',x.bu===0?'번트×':'',x.ap===2?'적극':x.ap===0?'신중':'',x.pc?x.pc+'구':'',x.cd?'접전':''].filter(Boolean); return t.length?`<em class="fmc-pi" title="선수 지시: ${esc(t.join(' · '))}">${esc(t[0])}${t.length>1?'+':''}</em>`:''; };
  const gsT=t=>selT===t?' data-gst="sel"':selT&&gpFits(selT,t)?' data-gst="tgt"':'', dis=UI.advRun?' disabled':'';
  /* card: the face selects / drags (data-gpd on the card), the bar under it opens the player's menu (FM: click the role bar) */
  const gcard=(p,bar,tag,t,lab,fit,sv)=>p?`<div class="fmc${UI.gpMenu===p.id?' mopen':''}" data-gpd="${t}" data-gpt="${t}" data-gpm="${p.id}"${gsT(t)}${fit?` data-fit="${fit}"`:''}><button type="button" class="fmc-face" data-a="gpTap" data-v="${t}" aria-label="${esc(lab)}"${dis}><span class="fmc-ph">${faceH(p)}${tag!=null&&tag!==''?`<em class="fmc-no">${tag}</em>`:''}${condI(p)}${healthy(p)?'':'<em class="fmc-inj">부상</em>'}${(p.fat||0)>=50?`<em class="fmc-fat ${(p.fat||0)>=80?'bad':'warn'}" title="피로 ${Math.round(p.fat)}"></em>`:''}${mgB(p.id)}${piTag(p.id)}</span></button><button type="button" class="fmc-m" data-a="gpMenu" data-v="${p.id}" aria-label="${esc(p.name)} 지시" aria-expanded="${UI.gpMenu===p.id}"${dis}>${barH(bar)}${starH(sv==null?abS(p):sv)}<b class="fmc-nm">${esc(p.name)}</b>${traitBoardBadge(p)}</button></div>`
    :`<div class="fmc emp" data-gpd="${t}" data-gpt="${t}"${gsT(t)}><button type="button" class="fmc-face" data-a="gpTap" data-v="${t}" aria-label="${esc(lab)}"${dis}><span class="fmc-ph"><span class="fmc-sil"></span></span></button><span class="fmc-m">${barH(bar)}<span class="fmc-st"></span><b class="fmc-nm">${String(t).startsWith('role:')?'끌어서 추가':'비어 있음'}</b></span></div>`;
  const panel=(cls,inner)=>`<div class="fm-turf fm-grass ${cls}" style="--tc:${tcol}">${inner}</div>`;
  const pitchArt='<img class="fmp-svg" src="'+GP_FIELD_ART+'" loading="lazy" decoding="async" alt=""><svg class="fmp-svg fmp-accent" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 76Q200 -12 410 76L410 81Q200 -7 -10 81Z"/></svg>';
  const FM_SPOT={CF:1,LF:1,RF:1,SS:1,'2B':1,'3B':1,'1B':1,C:1,DH:1,P:1}; /* 12-07 v6: positions live in CSS (.fp-XX), following the fielders' real arc */ /* one card size everywhere (owner 12-07 v5): three cards per column at most, gaps >= one card height */
  const laterH=t=>`<div class="gp-later small muted" aria-disabled="true">추후 추가: ${t}</div>`;
  const autoB=`<button type="button" class="btn small gp-auto" data-a="gpAuto" title="감독이 추천하는 배치로 채웁니다"${UI.advRun?' disabled':''}>자동 배치</button>`;
  const fitOf=(p,pos)=>{ if(pos==='DH')return {t:'지명',c:''}; const v=p.pos===pos?100:Math.round((pexpOf(p)||{})[pos]||0); return {t:'숙련 '+v,c:v>=80?'good':v>=50?'warn':'bad'}; };
  const spl=p=>{ const a=p.bt==='양'?'s':(hd==='우'?p.bt==='좌':p.bt==='우')?'a':'d'; return a==='s'?'<span class="gp-sp s" title="양타: 어느 쪽 투수든 유리한 타석">양타</span>':a==='a'?`<span class="gp-sp a" title="${gpBt(p)}: ${hd}투수 상대 유리">${hd}투↑</span>`:`<span class="gp-sp d" title="${gpBt(p)}: ${hd}투수 상대 불리">${hd}투↓</span>`; };
  const inLn=new Set(L.map(x=>x[0])); const bench=bats.filter(q=>!inLn.has(q.id));
  const benchH=`<div class="gp-bench"><div class="small muted">1군 벤치 ${bench.length}명 · 끌어서 넣거나 누른 뒤 놓을 곳을 누릅니다</div><div class="gp-bl">${bench.map(q=>tok('b:'+q.id,'bn fc',card(q,chip(q.pos),`<i>${esc(POSS[q.pos]||q.pos)} · ${gpBt(q)}</i>`),`벤치 ${q.name}`)).join('')||'<span class="small muted">벤치 야수가 없습니다.</span>'}</div></div>`;
  const poGaps=posOnlyOn(tid)?posOnlyGaps(L):[]; /* cafe 12-15 주 포지션만: spots with no main-position player, in the manager's report wording */
  const lnWarn=chk.warn.filter(w=>w.k===key).map(w=>`<li class="${w.bad?'bad':''}">${esc(w.t)}</li>`).join('')+(poGaps.length?`<li class="bad">감독 보고: 주 포지션이 아닌 자리에 ${esc(posOnlyText(poGaps))}을(를) 내보냅니다.</li>`:'');
  const handSeg=`<div class="seg gp-hand" role="group" aria-label="상대 선발"><button type="button" data-a="gpH" data-v="R" class="${hand==='R'?'on':''}" aria-pressed="${hand==='R'}">우투 상대 ${chg('lnR')}</button><button type="button" data-a="gpH" data-v="L" class="${hand==='L'?'on':''}" aria-pressed="${hand==='L'}">좌투 상대 ${chg('lnL')}</button></div>`;
  const tip=`<p class="small muted gp-tip">${selT?'놓을 곳을 누르세요(같은 칸을 다시 누르면 취소).':'끌어서 옮기거나, 누른 뒤 놓을 곳을 누릅니다.'}</p>`;
  const copyB=`<div class="row gp-tools"><button type="button" class="btn small" data-a="gpCopy" data-v="${hand}">${hand==='R'?'좌투 상대에도 복사':'우투 상대에도 복사'}</button></div>`;
  /* 수비: field diagram, each position is a drop target (bench player replaces, another position swaps) */
  const spMound=(()=>{ let q=null; try{ q=(projStarters(tid,1)[0]||{}).sp||null; }catch(e){} if(!q)return ''; return `<div class="fmp-at fp-P"><div class="fmc fmc-ro" title="예정 선발투수(투수진 탭에서 정합니다)"><button type="button" class="fmc-face" data-a="player" data-v="${q.id}" aria-label="예정 선발투수 ${esc(q.name)}"><span class="fmc-ph">${faceH(q)}</span></button><span class="fmc-m">${barH(['P','sp','선발','sp'])}${starH(abS(q))}<b class="fmc-nm">${esc(q.name)}</b></span></div></div>`; })();
  const F=D.field, nextGame=tab==='def'?teamGames(tid,G.day,1)[0]:null;
  const opponents=nextGame?depth(nextGame.op).start.filter(p=>!p.isP||twIs(p)):[];
  const batter=opponents.find(p=>p.id===UI.gpFieldBatter)||opponents[0];
  const side=batter?bipSide(batter,{th:UI.gpFieldHand==='L'?'좌':'우'}):'R';
  const spray=batter?gpFieldSpray(batter,side):{n:0,known:false};
  const suggested=gpFieldShift(spray,side,Math.max(1,D.tac.al));

  const fieldRow=F.rules[UI.gpFieldRow]?UI.gpFieldRow:F.rules.length-1;
  const rule=F.rules[fieldRow], condition=rule.condition;
  const when=rule.when, wSide=when?.hitter==='left'?'L':when?.hitter==='right'?'R':null;
  const previewSide=wSide||(condition==='left'?'L':condition==='right'?'R':side);
  const [previewInn,previewBase,previewLead]=when
    ?[when.inn,[1,2,4].map(bit=>when.runners&bit),when.score==='trail1'?-1:['one','lead1'].includes(when.score)?1:0]:({
    in:[8,[0,0,1],0],dp:[6,[1,0,0],0],deep:[9,[0,0,0],1],bunt:[7,[1,0,0],0],walk:[9,[0,0,1],0]
  }[condition]||[6,[0,0,0],0]);
  const C={inn:previewInn,outs:['0','1','2'].includes(when?.outs)?+when.outs:0,
    base:previewBase,lead:previewLead,side:previewSide,spray:()=>spray};
  const position=gpFieldResolve(F,D.tac.al,C,fieldRow);
  const fieldBands=position.players;
  const move=(id,pos)=>{
    if(!BP_IF[pos]&&!BP_OF[pos])return '';
    const D0={lf:99,cf:122,rf:99}, start=bpStart(null,pos,D0,previewSide);
    const [r,a]=bpOrigin(pos,D0), end=bpTacticsStart(pos,r,a,position.active?position.axes:position.pick,fieldBands?.[id],previewSide);
    const dy=pos==='CF'&&position.axes.ia==='five'?24+(42-end[1])*1.22:(start[1]-end[1])*1.22;
    return ' style="--gp-dx:'+((end[0]-start[0])*1.22).toFixed(2)+'%;--gp-dy:'+dy.toFixed(2)+'%"';
  };
  const pct=n=>Math.round(n*100/spray.n)+'%';
  const fieldHelp='위에서부터 먼저 맞는 규칙을 적용합니다. 평소는 마지막에 적용합니다.';
  const formation=GP_BOARD_FORMATIONS.find(k=>{
    const preset=gpFieldPreset(k);
    return Object.keys(GP_FIELD_AXES).every(axis=>rule[axis]===preset[axis]);
  });
  const formationH=tab==='def'?'<div class="gp-formations ui-tools" role="group" aria-label="팀 대형">'+GP_BOARD_FORMATIONS.map(k=>
    `<button type="button" class="ui-ctl" data-a="gpFieldPreset" data-v="${k}" aria-label="${gpBoardFormation(k)}" aria-pressed="${formation===k}"${dis}>${k==='pull'?'타석 맞춤<span class="gp-long"> 시프트</span>':gpBoardFormation(k)}</button>`).join('')+'</div>':'';
  const fieldH=`<div class="gp-lf fmp" style="--tc:${tcol}"><div class="fmp-box">${pitchArt}${L.map(([id,pos],i)=>{ const q=gpP(id); if(!q)return ''; return `<div class="fmp-at fp-${FM_SPOT[pos]?pos:'DH'}"${move(id,pos)}>${gcard(q,[pos,KG(pos),POSS[q.pos]||q.pos,KG(q.pos)],i+1,'f:'+pos,`${i+1}번 ${POSS[pos]} ${q.name}`,fitR(q,pos),pos==='DH'?null:fitV(q,pos)/20)}</div>`; }).join('')}${spMound}</div></div>`;
  /* 12-07 v5 (owner): no agreement column. FM bottom bar: manager face, one sentence, relationship change, 합의 / 되돌리기 */
  const rel=gpRel(m), ego=gpEgo(m), res=UI.gpRes, noO=odds.filter(o=>!o.back&&o.p<GP_DIS);
  const say=(()=>{ if(chk.err.length)return chk.err[0]; const mi=UI.gpMenu!=null?gpP(UI.gpMenu):null; if(mi){ const w=mgWhy(mi.id); return w||`${mi.name}에 대한 지시는 단장님 뜻대로 하겠습니다.`; }
    const si=/^(f|s|pen):/.test(selT)?(selT[0]==='f'?(L.find(x=>x[1]===selT.slice(2))||[])[0]:selT[0]==='s'?(L[+selT.slice(2)]||[])[0]:+selT.slice(4)):null; if(si!=null&&mgWhy(si))return mgWhy(si);
    if(res&&res.msg)return res.msg; if(res&&res.lines&&res.lines.length){ const x=res.lines.find(l=>l.dis)||res.lines.find(l=>l.fix&&l.fix.length)||res.lines[0]; return x.msg; }
    if(g&&g.rev&&!odds.length)return `${g.rev.why.join(' / ')} — 다시 맞춰 주셨으면 합니다.`;
    if(noO.length){ const o=noO[0]; return `${noO.map(x=>x.l).slice(0,2).join(', ')}은(는) 생각이 다릅니다${o.why.length?` (${o.why[0]})`:''}. 그래도 정하시면 따르겠습니다.`; }
    if(odds.length){ const f=odds.find(o=>o.fix&&o.fix.length); return f?`좋습니다. 다만 ${f.fix.slice(0,2).join(', ')}은(는) 그날 제가 다른 선수로 정하겠습니다.`:`바꾼 ${odds.length}개 항목, 좋습니다. 그렇게 가 보겠습니다.`; }
    return g?(gpOn()?'합의한 계획대로 운영하고 있습니다.':'합의한 계획은 정규시즌 개막일부터 적용합니다. 그 전 경기는 제 운영대로 갑니다.'):'지금은 제 운영대로 가고 있습니다. 바꿀 곳을 누르세요.'; })();
  const dRel=gpRelCost(odds,m);
  const mFace=avImg({persona:'mgr',pid:m.id,team:tid,age:m.age,expr:typeof relEx==='function'?relEx(m.rel):null,name:m.name});
  /* 12-10 phone/narrow (<=900px): the bar sits under the whole scroller, sticky at its bottom, so list scrolling or the player menu never hides 합의/되돌리기 */
  const policy=fatiguePolicy(G.user);
  const tired=actOf(G.user).filter(p=>healthy(p)&&(p.fat||0)>=45).sort((a,b)=>b.fat-a.fat);
  const tiredNames=tired.slice(0,2).map(p=>esc(p.name)).join(', ');
  const restPolicy=`<div class="gp-fatigue-policy"><small>휴식 정책</small><div class="seg" role="group" aria-label="휴식 정책">${Object.entries(FAT_REST_POLICY).map(([k,v])=>`<button type="button" data-a="gpFatigue" data-v="${k}" class="${policy===k?'on':''}" aria-pressed="${policy===k}">${v.label}</button>`).join('')}</div></div>`;
  const restNote=`<small class="muted">${tired.length?`피로 주의 ${tired.length}명 · ${tiredNames}`:'피로 주의 선수 없음'}</small>`;
  const restBar=`<div class="gp-fatigue">${restPolicy}${restNote}</div>`;
  const labels=(r,only)=>Object.entries(GP_FIELD_AXES).filter(([k])=>only(k,r[k])).map(([k,[,opts]])=>opts[r[k]]);
  const whenEditor=when?`<div class="gp-when">
    <div class="gp-runners" role="group" aria-label="필요한 주자"><span>주자</span>${[1,2,3].map(i=>
      `<button type="button" data-a="gpFieldRunner" data-v="${i}" aria-pressed="${!!(when.runners&(1<<(i-1)))}"${dis}>${i}루</button>`).join('')}<small>${when.runners?'선택한 루에 모두 주자가 있을 때':'주자 무관'}</small></div>
    <label>이닝${sel('gpFieldWhen','inn',when.inn,GP_FIELD_INNING.map(n=>[n,n===1?'무관':n+'회 이후']),'이닝')}</label>
    ${Object.entries(GP_FIELD_WHEN).map(([k,[name,opts]])=>`<label>${name}${sel('gpFieldWhen',k,when[k],Object.entries(opts),name)}</label>`).join('')}
  </div>`:'';
  const sprayH=tab==='def'?`<div class="gp-spray">
    <div class="gp-spray-head"><b>상대 타구 방향</b>${opponents.length?sel('gpFieldBatter','batter',batter.id,opponents.map(p=>[p.id,p.name+' · '+gpBt(p)]),'상대 타자'):''}
    ${batter?.bt==='양'?sel('gpFieldHand','hand',UI.gpFieldHand||'R',[['R','우투 상대'],['L','좌투 상대']],'양타자 상대 투수'):''}</div>
    ${spray.n?`<div class="gp-spray-chart" aria-hidden="true">${[spray.left,spray.n-spray.left-spray.right,spray.right].map(n=>`<i style="flex:${n}"></i>`).join('')}</div>
    <p>최근 ${spray.n}타구 · 좌 ${pct(spray.left)} · 중 ${pct(spray.n-spray.left-spray.right)} · 우 ${pct(spray.right)}</p>
    <small>${!spray.known?'양타자는 타석별 기록이 없어 좌우 분포만 표시합니다.':spray.n<30?'타석 맞춤 시프트 판단에는 타구 30개가 필요합니다.':`당겨 친 타구 ${spray.pull}/${spray.n} (${pct(spray.pull)}) · ${suggested==='base'?'타석 맞춤 조건 미충족':gpBoardFormation(suggested)}`}</small>`
    :'<p>상대 타구 방향 기록 없음</p>'}
  </div>`:'';
  const fieldRules=tab==='def'?`<div class="gp-field-rules">
    <div class="gp-rules-head ui-bar"><h2 class="sec">상황별 수비 규칙</h2><button type="button" class="btn small" data-a="gpFieldAdd"${F.rules.length>=GP_FIELD_MAX?' disabled':dis}>+ 상황 추가</button></div>
    <div class="gp-field-chips" role="group" aria-label="상황별 수비 규칙">${F.rules.map((r,i)=>
      `<button type="button" class="ui-ctl" data-a="gpFieldRow" data-v="${i}" aria-pressed="${i===fieldRow}"><b>${gpBoardCondition(r)}</b><small>${labels(r,(k,v)=>v!=='auto'&&v!=='none'&&v!=='normal').join(' · ')||(r.id==='auto'?'감독 판단':'기본')}</small></button>`
    ).join('')}</div>
    ${condition==='base'?'':`<div class="gp-rule-actions"><button type="button" class="btn small gp-rule-preview" data-a="gpFieldPreview">배치 보기</button><button type="button" class="btn small" data-a="gpFieldMove" data-v="-1" aria-label="우선순위 올리기"${fieldRow===0?' disabled':dis}>↑</button><button type="button" class="btn small" data-a="gpFieldMove" data-v="1" aria-label="우선순위 내리기"${fieldRow===F.rules.length-2?' disabled':dis}>↓</button><button type="button" class="btn small" data-a="gpFieldDelete"${dis}>삭제</button></div>`}
    ${condition==='base'?'':`<label class="gp-condition">조건${sel('gpFieldRule','condition',condition,Object.entries(GP_FIELD_CONDITIONS).filter(([k])=>k!=='base'),'조건')}</label>`}
    ${whenEditor}
    <details class="gp-field-details"${UI.gpFieldDetails?' open':''}><summary>대형 세부 설정</summary><div class="gp-rule-editor">
    ${Object.entries(GP_FIELD_AXES).map(([k,[name,opts]])=>`<label>${name}${sel('gpFieldRule',k,rule[k],Object.entries(opts),name)}</label>`).join('')}</div></details>
    ${sprayH}
  </div>`:'';
  const mbarOut=typeof matchMedia==='function'&&matchMedia('(max-width:900px)').matches;
  const mbar=`<div class="gp-mbar${noO.length||chk.err.length?' no':''}" role="status"><span class="gp-mf">${mFace}</span><b class="gp-mn">${esc(m.name)} <i>${m.interim?'감독대행':'감독'}</i></b><span class="gp-say">${esc(say)}</span><span class="gp-rel" title="${ego>=65?'고집 셈':ego<=35?'유연함':'보통 성향'}">관계 ${Math.round(rel)}${dRel?` <b class="bad">${dRel}</b>`:''}</span><button type="button" class="btn small primary" data-a="gpSend"${UI.advRun?' disabled title="날짜 진행 중에는 합의할 수 없습니다"':chk.err.length?` disabled title="${esc('먼저 고칠 곳: '+chk.err.slice(0,2).join(' · '))}"`:!odds.length?' disabled title="바꾼 곳이 없어 합의할 내용이 없습니다"':''}>합의</button><button type="button" class="btn small" data-a="gpReset"${odds.length||res?'':' disabled title="되돌릴 변경이 없습니다"'}>되돌리기</button>${g?'<button type="button" class="btn small gp-cla" data-a="gpClearAll" title="합의한 계획을 지우고 감독에게 모두 맡깁니다">맡기기</button>':''}</div>`;
  const tabs=`<div class="seg gp-tabs" role="group" aria-label="경기 운영 계획">${gpTabButtons({
    def:chg('field')||chg('lnR')||chg('lnL'),off:chg('php')||chg('pi'),pit:chg('rot')||chg('pen')
  })}</div>`;
  const tacB=`<button type="button" class="btn small gp-tacb${UI.gpTacOpen?' on':''}" data-a="gpTacOpen" aria-expanded="${!!UI.gpTacOpen}">팀 작전 ${chg('tac')||chg('pc')||chg('late')||chg('situ')||chg('tw')}</button>`;
  /* owner 12-11: on phones the 수비·공격·투수 switch is its own sticky row at the top of the scroller (no-hoist keeps the shell from moving it into the second card) */
  const phTabs=typeof matchMedia==='function'&&matchMedia('(max-width:699px)').matches;
  const fieldTools='<div class="gp-board-controls">'+restPolicy+'</div>';
  const head=(title,tipT,c,actions='')=>`<div class="row between gp-h gp-hd ui-bar"><h2 class="sec">${title} ${hiI(tipT)}</h2>${c||''}${tab==='pit'?restBar:''}<span class="gp-sp1"></span>${phTabs||fmOn()?'':tabs}${actions}${tacB}${autoB}</div>`;
  const twOpts=twDHCands(tid,depth(tid))||[], dhId=L.find(x=>x[1]==='DH')?.[0];
  const poB=`<button type="button" class="btn small gp-po${posOnlyOn(tid)?' on':''}" data-a="gpPosOnly" aria-pressed="${posOnlyOn(tid)}"${UI.advRun?' disabled':''}>주 포지션만</button>${hiI('켜면 감독이 수비 자리에 그 포지션이 주 포지션이거나 서브 포지션(경험 50 이상)으로 등록된 선수만 넣습니다. 지명타자는 누구나 됩니다. 맡을 선수가 없으면 경기는 그대로 하되 가장 나은 선수를 넣고 받은편지함으로 보고합니다. 우리 구단에만 적용됩니다.')}`;
  const twPick=twOpts.length?sel('gpTwDh',hand,twOpts.some(p=>p.id===dhId)?dhId:'',[['','이도류 지명타자'],...twOpts.map(p=>[p.id,p.name])],'이도류 지명타자') : '';
  const colField=`<section class="card gp-col gp-fcol gp-mid" data-wsl="수비 전술판">${head('수비 전술판','얼굴을 다른 자리로 끌면 선수를 바꿉니다. 얼굴 밑 이름을 누르면 개인 위치를 정합니다. '+fieldHelp,chg('field')||chg(key))}<div class="gp-hrow">${handSeg}${copyB}${twPick}${poB}${fieldTools}</div><div class="gp-formation-head"><b>팀 대형</b><span>${gpBoardCondition(rule)}</span></div>${formationH}${GP_BOARD_TRADEOFF[formation]?`<small class="gp-tradeoff">${GP_BOARD_TRADEOFF[formation]}</small>`:''}${fieldH}${lnWarn?`<ul class="gp-warn small">${lnWarn}</ul>`:''}${mbarOut?'':mbar}</section>`;
  /* 공격: batting order 1-9 */
  /* 12-07 owner: batting order as one vertical list 1-9 (not a 3x3 grid); FM-style compact rows, drag a row onto another or tap one then the other to swap */
  /* 12-07 owner ref 74: thin 체력 / 컨디션 bars per order row */
  const hbH=p=>{ const f=Math.round(clamp(100-(p.fat||0),0,100)), c=typeof condOf==='function'?condOf(p):0, cw=Math.round((c+5)*10); return `<span class="fmr-hb" title="체력 ${f}% · 컨디션 ${c>0?'+':''}${c}"><i class="hb-f" style="width:${f}%"></i><i class="hb-c" style="width:${cw}%"></i></span>`; };
  /* scheduled opposing starter (projStarters, same list as the calendar) */
  const nxG=(()=>{
    const day=G.day, game=teamGames(tid,day,1)[0];
    const series=game?.d===day&&game.ps&&G.ps?.cur, ps=series?psGameContext(series):false;
    const played=(G.games||[]).find(g=>g.day===day&&g.box&&(g.home===tid||g.away===tid));
    if(played){
      const side=played.home===tid?'a':'h', op=side==='a'?played.away:played.home;
      const line=played.box[side]?.pit?.[0], p=line&&G.players[line.id];
      return {op,ps,sp:line?{id:line.id,name:line.n||p?.name||'선수',th:line.th||p?.th}:null};
    }
    if(game?.d!==day)return null;
    return {op:game.op,ps,sp:pickStarter(game.op,depth(game.op),day,ps,{preview:true})};
  })();
  const nxH=nxG?`<div class="gp-nx">오늘 상대 선발 <b>${esc(tnick(nxG.op))}</b> ${nxG.sp?`<button type="button" class="lnk" data-a="player" data-v="${nxG.sp.id}">${esc(nxG.sp.name)}</button> <i>${nxG.sp.th==='좌'?'좌투':'우투'}</i>${(nxG.sp.th==='좌'?'L':'R')!==hand?` <button type="button" class="lnk gp-nxh" data-a="gpH" data-v="${nxG.sp.th==='좌'?'L':'R'}">${nxG.sp.th==='좌'?'좌투':'우투'} 상대 타순 보기</button>`:''}`:'미정'}</div>`:'<div class="gp-nx">오늘 상대 선발 미정</div>';
  const lnAct=`<span class="gp-lact">${[['undo','타순 복원','저장된 계획(없으면 감독 라인업)으로 이 타순을 되돌립니다'],['last','전 경기 불러오기','지난 경기 선발 타순·수비 위치를 불러옵니다'],['nat','기본 라인업 복원','감독이 짜는 기본 라인업으로 채웁니다']].map(([v,l,t])=>`<button type="button" class="btn small" data-a="gpLnAct" data-v="${v}" title="${t}"${UI.advRun?' disabled':''}>${l}</button>`).join('')}</span>`;
  const lnRows=panel('fm-ol',L.map(([id,pos],i)=>{ const p=gpP(id), w=wOf(key,id)[0], t='s:'+i, lab=`${i+1}번 ${p?p.name:''}`; return p?`<div class="fmr${UI.gpMenu===p.id?' mopen':''}" data-gpd="${t}" data-gpt="${t}" data-gpm="${p.id}"${gsT(t)}${w?` data-fit="${w.bad?'bad':'warn'}"`:''}><button type="button" class="fmr-t fmr-a" data-a="gpTap" data-v="${t}" aria-label="${esc(lab)}"${dis}><b class="fmr-no">${i+1}</b><span class="fmr-ph">${faceH(p)}</span></button><button type="button" class="fmc-m fmr-m" data-a="gpMenu" data-v="${p.id}" aria-label="${esc(p.name)} 지시" aria-expanded="${UI.gpMenu===p.id}"${dis}>${barH([pos,KG(pos),POSS[p.pos]||p.pos,KG(p.pos)])}</button><button type="button" class="fmr-t fmr-b" data-a="gpTap" data-v="${t}" aria-label="${esc(lab)}"${dis}><span class="trait-order-name"><span class="fmr-nm">${esc(p.name)} <i>${gpBt(p)}</i></span>${traitBoardBadge(p)}</span>${hbH(p)}${starH(abS(p))}<span class="fmr-bd">${condI(p)}${(p.fat||0)>=50?`<em class="fmc-fat ${(p.fat||0)>=80?'bad':'warn'}" title="피로 ${Math.round(p.fat)}"></em>`:''}${healthy(p)?'':'<em class="fmc-inj">부상</em>'}${piTag(p.id)}${mgB(p.id)}</span></button></div>`:''; }).join(''));
  /* 12-06g2 tactics: three levels per item, the manager's default marked; one 'tac' line for the agreement */
  const TN=gpTacNat(tid), T=D.tac||TN, TIP={st:'도루 시도 빈도(자제 약 절반, 적극 약 1.7배). 8회 이후 5점 차 이상이면 시도하지 않습니다.',bu:'무사 1루·1·2루 희생번트 빈도(자제 약 1/4, 적극 약 1.8배).',ph:'대타: 자제는 7회부터 경기당 2명, 확실히 나을 때만 / 적극은 5회부터 4명까지.',pr:'대주자: 자제는 7회부터 한 번, 아주 느린 주자만 / 적극은 세 번까지, 더 자주.',hook:'선발 교체 기준 투구 수(빠르게 -12구, 길게 +10구). 빠르게는 3실점 이후 일찍, 길게는 실점으로 일찍 바꾸지 않습니다.',ibb:'1루가 비고 득점권 주자가 있을 때 강타자를 거르고 다음 타자와 승부. 상황별은 후반 접전·2아웃, 적극은 5회부터 더 넓게.',al:'정석: 병살 수비만. 상황별: 7회 이후 동점·1점 리드에 3루 주자면 내야 전진, 후반 리드 시 라인·외야 장타 방지, 9회 동점 2루 주자면 외야 전진. 적극: 5회부터 전진 수비, 더 넓게.',cl:'세이브 상황만 / 감독 성향(홈 동점 9회에 가끔) / 동점 9회 이후 늘 마무리.'};
  const tacH=(keys,title)=>`<div class="gp-tac"><div class="row between gp-h ui-bar"><h2 class="sec">${title} ${hiI('경기에서 감독이 이 기준으로 작전을 냅니다. 바꾸면 작전 성향 한 항목으로 감독과 합의합니다. 점(•)은 감독 기본값입니다.')}</h2>${chg('tac')}</div>${keys.map(k=>`<div class="gp-r gp-tr"><span class="gp-lab">${esc(GP_TAC[k][0])} ${hiI(TIP[k]||'')}</span><div class="seg gp-tseg" role="group" aria-label="${esc(GP_TAC[k][0])}">${GP_TAC[k][1].map((l,i)=>`<button type="button" data-a="gpTac" data-v="${k}:${i}" class="${T[k]===i?'on':''}" aria-pressed="${T[k]===i}"${UI.advRun?' disabled':''}>${esc(l)}${TN[k]===i?'<i class="gp-dot" title="감독 기본값" aria-hidden="true">•</i>':''}</button>`).join('')}</div></div>`).join('')}</div>`;
  const PH=D.php||{R:null,L:null}, phW=chk.warn.filter(w=>w.k==='php');
  /* 12-07 v6 (owner): 대타 1순위 as compact rows in the order-row style, not big cards */
  const phRow=h=>{ const p=PH[h]!=null?gpP(PH[h]):null, l=h==='R'?'우투 상대':'좌투 상대', t='ph:'+h, bar=['대타','dh',h==='R'?'우투전':'좌투전','dh'], no=`<b class="fmr-no">${h==='R'?'우':'좌'}</b>`;
    return p?`<div class="fmr fmr-pr${UI.gpMenu===p.id?' mopen':''}" data-gpd="${t}" data-gpt="${t}" data-gpm="${p.id}"${gsT(t)}><button type="button" class="fmr-t fmr-a" data-a="gpTap" data-v="${t}" aria-label="${esc(l+' 대타 1순위 '+p.name)}"${dis}>${no}<span class="fmr-ph">${faceH(p)}</span></button><button type="button" class="fmc-m fmr-m" data-a="gpMenu" data-v="${p.id}" aria-label="${esc(p.name)} 지시" aria-expanded="${UI.gpMenu===p.id}"${dis}>${barH(bar)}</button><button type="button" class="fmr-t fmr-b" data-a="gpTap" data-v="${t}" aria-label="${esc(l+' 대타 1순위 '+p.name)}"${dis}><span class="fmr-nm">${esc(p.name)} <i>${gpBt(p)}</i></span>${hbH(p)}${starH(abS(p))}<span class="fmr-bd">${mgB(p.id)}</span></button><button type="button" class="gp-x fmr-x" data-a="gpPhClr" data-v="${h}" aria-label="${l} 대타 1순위 비우기"${UI.advRun?' disabled':''}>×</button></div>`
      :`<div class="fmr fmr-pr emp" data-gpd="${t}" data-gpt="${t}"${gsT(t)}><button type="button" class="fmr-t fmr-a" data-a="gpTap" data-v="${t}" aria-label="${l} 대타 1순위 비어 있음"${dis}>${no}<span class="fmr-ph"></span></button><span class="fmr-m">${barH(bar)}</span><button type="button" class="fmr-t fmr-b" data-a="gpTap" data-v="${t}" aria-label="${l} 대타 1순위 비어 있음"${dis}><span class="fmr-nm">비어 있음</span></button></div>`; };
  const phH=`<div class="row between gp-h ui-bar"><h2 class="sec">대타 1순위 ${hiI('대타를 낼 때 감독이 먼저 고르는 선수입니다. 표의 벤치 선수를 칸으로 끌거나, 누른 뒤 칸을 누릅니다. 칸의 얼굴을 표로 끌거나 ×를 누르면 비웁니다.')}</h2>${chg('php')}</div><div class="fm-phl">${phRow('R')}${phRow('L')}</div>${phW.length?`<ul class="gp-warn small">${phW.map(w=>`<li>${esc(w.t)}</li>`).join('')}</ul>`:''}`;
  const colOrder=`<section class="card gp-col gp-mid" data-wsl="타순">${head('타순','상대 선발이 우투수면 우투 상대, 좌투수면 좌투 상대 타순으로 나갑니다. 줄끼리 끌거나 누른 뒤 다른 줄을 누르면 순서가 바뀝니다. 표의 벤치 선수를 끌어 넣으면 그 타순 선수와 바뀝니다. 포지션 띠를 누르면 그 선수 지시 메뉴가 열립니다. 이름 옆 막대는 체력(초록)과 컨디션(파랑)입니다.',chg(key),lnAct)}<div class="gp-nxr">${nxH}${handSeg}${twPick}${poB}${restBar}</div>${tab==='off'?`<p class="small gp-line-status">${esc(gpLineupStatus(L,chk.warn.filter(w=>w.k===key),tid))}</p>`:''}${lnRows}${lnWarn?`<ul class="gp-warn small">${lnWarn}</ul>`:''}${phH}${mbarOut?'':mbar}</section>`;
  /* 투수 tab: rotation sockets, bullpen role sockets, labeled under each face; everyone else is in the table */
  const P=D.pen, pcOpts=[[0,'감독에게 맡김'],...GP_PC.map(v=>[v,v+'구'])];
  const rotRow=D.rot.map((id,i)=>gcard(gpP(id),['SP','sp',`${i+1}선발`,'sp'],null,'r:'+i,`${i+1}선발`)).join('');
  /* 12-07 v5 bullpen: every active reliever is a card, grouped like the late-game plan: 마무리, 승리조 A/B/C, 추격조, 패전조·롱릴리프, 중간계투 */
  const pcard=(id,code,g2,l,lab)=>{ const p=id!=null?gpP(id):null; return gcard(p,[code,g2,l,g2],null,p?'pen:'+id:lab,l); };
  const lane=(t,cards,cls,n=1)=>`<div class="fm-lane ${cls||''}" style="--gp-arms:${n}"><div class="fm-ll">${t}</div><div class="fm-gc">${cards}</div></div>`;
  const muC=(P.mu.length?P.mu.map((id,k)=>pcard(id,'MU','mu','추격'+(k+1),'')).join(''):'')+(P.mu.length<2?pcard(null,'MU','mu','추격','role:mu'):'');
  /* owner 12-12: rows follow game flow — 선발 / low-leverage (패전조·롱릴리프, 추격조, 중간계투) / late lead (승리조, 셋업, 마무리 at the far right) */
  const penH=`<div class="fm-prow">${lane('패전조·롱릴리프',pcard(P.lr,'LR','lr','패전조','role:lr'),'g-lr')+lane('추격조',muC,'g-mu',P.mu.length<2?P.mu.length+1:P.mu.length)+(P.mr.length?lane('중간계투',P.mr.map(id=>pcard(id,'MR','mr','중계','')).join(''),'g-mr',P.mr.length):'')}</div><div class="fm-prow">${lane('승리조',pcard(P.su[0],'SU','su','7회','sk:su.0')+pcard(P.su[2],'SU','su','승리C','sk:su.2'),'g-su',2)+lane('셋업',pcard(P.su[1],'SU','su','8회','sk:su.1'),'g-su')+lane('마무리',pcard(P.cl,'CL','cl','마무리','role:cl'),'g-cl')}</div>`;
  const colStaff=`<section class="card gp-col gp-scol gp-mid" data-wsl="투수진">${head('투수진','카드를 다른 카드나 빈 칸으로 끌면 서로 자리가 바뀝니다. 표의 투수(행)를 칸으로 끌어도 됩니다. 띠를 누르면 역할·투구 수 한도·등판 조건 메뉴가 열립니다. 마무리: 9회 세이브 상황(1~3점 리드, 동점 주자가 누상·타석·대기 타석). 쉬어야 하면 셋업이 맡습니다. 셋업: 8회. 승리조: 앞서는 경기 7회. 추격조: 뒤질 때. 패전조·롱릴리프: 3점 이상 뒤지거나 6점 이상 앞설 때, 선발이 일찍 무너지면 여러 이닝. 접전에 선발이 일찍 내려가면 쉬어 있는 가장 좋은 중간 투수가 길게 던집니다. 모든 구단 같은 규칙.',chg('rot')||chg('pen'),gpPitchSwitch())}
    ${panel('gpit',`${lane('선발',rotRow,'g-sp')}${penH}`)}${mbarOut?'':mbar}</section>`;
  /* 팀 작전 popover (header button): tactics levels, starter pitch cap, late relief */
  const tacS=k=>`<div class="gs-r" title="${esc(TIP[k]||'')}"><span>${esc(GP_TAC[k][0])}</span>${sel('gpTacS',k,T[k],GP_TAC[k][1].map((l,i)=>[i,l+(TN[k]===i?' •':'')]),GP_TAC[k][0])}</div>`;
  /* cafe 12-19: 이도류 등판일 타석 / 다음 날 지명타자 (plan line 'tw'); shown when the club has an 이도류. Help only in the (i) tooltip */
  const TWN=twPlanNat(tid), TWD=twPlanFix(D.tw||TWN), twGrp=twBatOpts(tid).length?`<div><div class="gs-h">이도류 ${chg('tw')} ${hiI('등판일 타석: 함이면 선발 등판하는 날에도 지명타자 자리에서 타석에 섭니다. 국내 리그 규정상 그 경기는 지명타자가 없어지고, 마운드에서 내려오면 경기에서 빠집니다. 다음 날 지명타자: 출장이면 선발 다음 날에도 지명타자로 나섭니다. 두 경우 모두 피로가 더 쌓이며, 내구성·회복력이 낮을수록 더 지칩니다. 피로가 높으면 설정과 관계없이 쉽니다. 점(•)은 감독 기본값이고, 다른 구단도 감독 성향에 따라 같은 규칙을 씁니다.')}</div><div class="gs-r"><span>등판일 타석</span>${sel('gpTwS','sd',TWD.sd,[[0,'안 함'+(TWN.sd===0?' •':'')],[1,'함'+(TWN.sd===1?' •':'')]],'등판일 타석')}</div><div class="gs-r"><span>다음 날 지명타자</span>${sel('gpTwS','nd',TWD.nd,[[0,'쉼'+(TWN.nd===0?' •':'')],[1,'출장'+(TWN.nd===1?' •':'')]],'다음 날 지명타자')}</div></div>`:'';
  const tacPop=UI.gpTacOpen?`<div class="gpt-pop" role="dialog" aria-label="팀 작전"><div class="gpm-h"><b>팀 작전</b>${chg('tac')}<button type="button" class="gpm-x" data-a="gpTacOpen" aria-label="닫기">×</button></div><div class="gpt-g"><div><div class="gs-h">공격</div>${GP_TAC_OFF.filter(k=>k!=='pr').map(tacS).join('')}</div><div><div class="gs-h">수비</div>${GP_TAC_DEF.filter(k=>k!=='al').map(tacS).join('')}</div>${twGrp}<div><div class="gs-h">투수 운용 ${chg('pc')||chg('late')}</div><div class="gs-r"><span>선발 투구 수</span>${sel('gpPc','pc',D.pc||0,pcOpts,'선발 투구 수 한도')}</div><button type="button" class="gp-late${D.late?' on':''}" data-a="gpLate" aria-pressed="${!!D.late}"${dis}><span class="gp-box" aria-hidden="true">${D.late?'✓':''}</span><span>7회+ 1~3점 리드: ${D.late?'승리조 A → B → 마무리':'감독에게 맡김'}</span></button></div></div><p class="gs-n"><button type="button" class="btn small" data-a="gpDetailed"${dis}>상황별 지시 · 보관함 · 누적 분석 ›</button> • 감독 기본값 · 선수별 지시는 얼굴 밑 띠를 누릅니다</p></div>`:'';
  /* player menu (FM: click the bar under the face): batters position / steal / bunt / approach, pitchers role / pitch cap / use */
  const menuH=(()=>{ const id=UI.gpMenu, p=id!=null?gpP(id):null; if(!p||p.team!==tid)return ''; const x=piOf(id);
    const seg=(lab,k,opts,cur,action='gpPi')=>`<div class="gpm-r"><span>${lab}</span><div class="seg">${opts.map(([v,l])=>`<button type="button" data-a="${action}" data-v="${id}:${k}:${v}" class="${cur===v?'on':''}" aria-pressed="${cur===v}"${dis}>${l}</button>`).join('')}</div></div>`;
    let body='';
    if(!p.isP){ const li=L.findIndex(q=>q[0]===id), cur=li>=0?L[li][1]:null;
      body+=li>=0?`<div class="gpm-r gpm-pos"><span>포지션</span><div class="gpm-pl">${['C','1B','2B','3B','SS','LF','CF','RF','DH'].map(ps=>{ const v=fitV(p,ps), n=v==null?null:Math.round(v/20); return `<button type="button" data-a="gpPiPos" data-v="${id}:${ps}" class="${cur===ps?'on':''}"${dis}><b>${ps}</b><i>${v==null?'지명':'★'.repeat(n)+'☆'.repeat(5-n)}</i></button>`; }).join('')}</div></div>`:'<p class="gpm-n">벤치 선수: 포지션은 표에서 끌어 넣습니다</p>';
      body+=seg('도루','st',[[0,'금지'],[1,'감독 판단'],[2,'그린라이트']],x.st??1)+seg('번트','bu',[[0,'금지'],[1,'허용']],x.bu??1)+seg('타석 접근','ap',[[0,'신중'],[1,'보통'],[2,'적극']],x.ap??1);
      if(tab==='def'&&(BP_IF[cur]||BP_OF[cur])){
        const f=fieldBands?.[id]||{};
        body+=`<p class="gpm-n">${gpBoardCondition(rule)}</p>`;
        body+=seg('수비 깊이','d',[[-1,'전진'],[0,'보통'],[1,'후진']],f.d||0,'gpFieldPlayer');
        body+=seg('좌우 위치','a',[[-1,'당겨'],[0,'기본'],[1,'밀어']],f.a||0,'gpFieldPlayer');
      } }
    else { const ri=D.rot.indexOf(id), w=gpPenAt(D.pen,id);
      body+=ri>=0?`<div class="gpm-r"><span>역할</span><i>${ri+1}선발 · 표나 카드를 끌어 바꿉니다</i></div>`+seg('투구 수 한도','pc',[[0,'감독 판단'],...GP_PC.map(v=>[v,v+'구'])],x.pc||0)
        :seg('역할','role',[['cl','마무리'],['su','승리조'],['mu','추격조'],['lr','패전조'],['mr','중간계투']],w?w[0]:'mr').replace(/data-a="gpPi" data-v="(\d+):role:/g,'data-a="gpRole2" data-v="$1:')+seg('등판 조건','cd',[[0,'상황 무관'],[1,'접전만']],x.cd||0); }
    const resting=fatigueWeekRest(p,G.day);
    body+=`<div class="gpm-r"><div class="seg"><button type="button" data-a="gpWeekRest" data-v="${id}" class="${resting?'on':''}" aria-pressed="${resting}"${dis}>이번 주 휴식</button></div></div>`;
    const traitWarning=playStyleConflict(p,x)||playStylePlanClash(p,G.user);
    if(traitWarning)body+=`<p class="gpm-trait-warn">성향과 맞지 않는 지시 · ${esc(traitWarning)}</p>`;
    const w=mgWhy(id);
    return `<div class="gpm" role="dialog" aria-label="${esc(p.name)} 지시" data-gpmenu="${id}"><div class="gpm-h"><b>${esc(p.name)}</b><span>${esc(p.isP?(p.th==='좌'?'좌투':'우투'):(POSS[p.pos]||p.pos)+' · '+gpBt(p))}</span>${chg('pi')}<button type="button" class="gpm-x" data-a="gpMenu" data-v="${id}" aria-label="닫기">×</button></div>${body}${w?`<p class="gpm-w"><b>${esc(m.name)} 감독</b> ${esc(w)}</p>`:''}</div>`; })();

  if(menuH&&typeof setTimeout==='function')setTimeout(gpMenuPos,0);
  /* squad table (FM player list): starters in slot order with a role-colored block, bench S1.., then the rest; rows drag onto the pitch/slots */
  const isP=tab==='pit', allT=UI.gpAll==='all', act=new Set(actOf(tid).map(p=>p.id)), slot=new Map();
  if(!isP){ L.forEach(([id,pos],i)=>slot.set(id,tab==='def'?{s:pos,g:chipC(pos),o:ORDER.indexOf(pos),bo:i,t:'f:'+pos}:{s:(i+1)+'번',g:chipC(pos),o:i,t:'s:'+i})); let n=0; for(const q of bats)if(!slot.has(q.id))slot.set(q.id,{s:'S'+(++n),g:'bn',o:100+n,t:'b:'+q.id}); for(const o of twBatOpts(tid))if(!slot.has(o.p.id))slot.set(o.p.id,{s:'이도류',g:'bn',o:150,t:'b:'+o.p.id}); } /* cafe 12-19: 1군 이도류 bat from the bench list too (DH, first pinch hitter) */
  else { D.rot.forEach((id,i)=>slot.set(id,{s:(i+1)+'선발',g:'sp',o:i,t:'r:'+i})); const put=(id,l,g2,o)=>{ if(id!=null&&!slot.has(id))slot.set(id,{s:l,g:g2,o,t:'pen:'+id}); };
    P.su.forEach((id,i)=>put(id,'승리'+('ABC'[i]||''),'su',10+i)); P.mu.forEach((id,i)=>put(id,'추격'+('AB'[i]||''),'mu',20+i)); put(P.cl,'마무리','cl',30); put(P.lr,'패전조','lr',35); P.mr.forEach((id,i)=>put(id,'중계','mr',40+i)); }
  const pool=(allT?playersOf(tid):actOf(tid)).filter(p=>!!p.isP===isP).concat(isP?[]:twBatOpts(tid).map(o=>o.face)); /* cafe 12-19: 이도류 rows (batting side) in the batter table */
  const stOf=p=>{ const h=typeof seasonTotal==='function'?seasonTotal(p,G.year,'1군'):null; if(isP)return {era:h&&h.outs?pRate(h).era:null,ip:h?h.outs||0:null,rest:p.lastApp==null?null:Math.max(0,G.day-p.lastApp)}; return {avg:h&&h.ab?h.h/h.ab:null,obp:h&&h.pa?bRate(h).obp:null,ops:h&&h.pa?bRate(h).ops:null}; };
  const posL=p=>{ const px=pexpOf(p)||{}; return [p.pos,...Object.keys(px).filter(k=>k!==p.pos&&k!=='DH'&&px[k]>=80).sort((a,b)=>px[b]-px[a]).slice(0,2)].filter(Boolean).join(' '); };
  const rowsD=pool.map(p=>{ const sl=act.has(p.id)?slot.get(p.id):null, st=stOf(p); return {p,sl,st,o:sl?sl.o:999,bo:sl&&sl.bo!=null?sl.bo:null,ovr:ovr(p),cond:typeof condOf==='function'?condOf(p):0,fat:p.fat||0}; });
  const kv={slot:r=>r.o*1000-r.ovr,bo:r=>(r.bo!=null?r.bo:r.o)*1000-r.ovr,name:r=>r.p.name,ovr:r=>-r.ovr,cond:r=>-r.cond,fat:r=>r.fat,avg:r=>-(r.st.avg??-1),obp:r=>-(r.st.obp??-1),ops:r=>-(r.st.ops??-1),era:r=>r.st.era??99,ip:r=>-(r.st.ip??-1),rest:r=>-(r.st.rest??-1)};
  rowsD.sort((a,b)=>{ const f=kv[SK]||kv.slot, x=f(a), y=f(b); return (typeof x==='string'?x.localeCompare(y,'ko'):x-y)*SD||kv.slot(a)-kv.slot(b); });
  const splitTabs=tab==='off'?`<div class="seg gp-splits" role="group" aria-label="타격 기록">${[['season','시즌'],['recent','최근 10경기'],['L','좌투 상대 성적'],['R','우투 상대 성적']].map(([v,l])=>`<button type="button" data-a="gpSplit" data-v="${v}" class="${splitMode===v?'on':''}" aria-pressed="${splitMode===v}">${l}</button>`).join('')}</div>`:'';
  const splitOf=p=>{
    if(splitMode!=='recent')return splLine(p.spl?.y===G.year?p.spl[splitMode]:null);
    const b=cwRecentB(p,10);
    return splLine([b.pa,b.ab,b.h,b.h+b.d+2*b.tr+3*b.hr,b.bb,b.so,b.hr,b.hbp,b.sf]);
  };
  const thH=COLS.map(([k,l,x])=>`<th class="gt-${k}${x?' gt-x':''}">${['th','bt','pos','splitPA','splitOPS'].includes(k)?esc(l):`<button type="button" data-a="gpSort" data-v="${k}">${esc(l)}${SK===k?(SD>0?'▾':'▴'):''}</button>`}</th>`).join('');
  const cell=(k,r)=>{ const p=r.p, st=r.st; switch(k){
    case 'bo': return r.bo!=null?String(r.bo+1):'';
    case 'slot': return `<span class="gt-b g-${r.sl?r.sl.g:'no'}" title="${grpOf(r)}">${r.sl?esc(r.sl.s):act.has(p.id)?'-':'2군'}</span>`;
    case 'name': return `<button type="button" class="lnk gt-pf" data-a="player" data-v="${p.id}" title="프로필 보기">${esc(p.name)}</button>${healthy(p)?'':' <em class="gt-inj">부상</em>'}${act.has(p.id)&&mgWhy(p.id)?` <em class="gt-mg" title="${esc(m.name)} 감독: ${esc(mgWhy(p.id))}">감</em>`:''}`;
    case 'pos': return esc(posL(p)); case 'bt': return esc(p.bt||''); case 'th': return p.th==='좌'?'좌':'우';
    case 'ovr': return rchip(r.ovr);
    case 'cond': return playerStateIcon(p,'cond');
    case 'fat': return `<span title="${esc(fatigueTip(p))}" class="${r.fat>=80?'bad':r.fat>=50?'warn':''}">${Math.round(r.fat)}</span>`;
    case 'splitPA': return r.split?.pa??'-'; case 'splitOPS': return r.split?fmt3(r.split.ops):'-';
    case 'avg': return st.avg==null?'-':fmt3(st.avg); case 'obp': return st.obp==null?'-':fmt3(st.obp); case 'ops': return st.ops==null?'-':fmt3(st.ops);
    case 'era': return st.era==null?'-':st.era.toFixed(2); case 'ip': return st.ip==null?'-':ipStr(st.ip); case 'rest': return st.rest==null?'-':st.rest+'일'; } return ''; };
  const grpOf=r=>isP?(r.o<10?'선발 로테이션':r.o<40?'불펜 역할':r.o<999?'중간계투':'2군'):(r.o<100?(tab==='def'?'선발 수비':'선발 타순'):r.o<999?'벤치':'2군');
  const trH=rowsD.map(r=>{ if(splitMode!=='season')r.split=splitOf(r.p); const t=r.sl&&r.sl.t||(isP&&!act.has(r.p.id)?'up:'+r.p.id:null); return `<tr class="gt-r${t?'':' off'}${!act.has(r.p.id)?' farm':''}${t&&selT===t?' sel':''}${t&&selT&&gpFits(selT,t)?' tgt':''}"${t?` data-a="gpTap" data-v="${t}" data-gpd="${t}" data-gpt="${t}" tabindex="0" aria-label="${esc(((r.sl&&r.sl.s)||'2군')+' '+r.p.name)}"`:''}>${COLS.map(([k,,x])=>`<td class="gt-${k}${x?' gt-x':''}">${cell(k,r)}</td>`).join('')}</tr>`; }).join('');
  const pv=isP&&UI.gpPv!=='sq';
  const avRows=(()=>{ if(!isP)return ''; const memo=bullpenPreviewMemo(), rl=[[P.cl,'마무리'],[P.su[1],'셋업'],[P.su[0],'승리조'],[P.su[2],'승리조'],...P.mu.map(id=>[id,'추격조']),[P.lr,'패전조'],...P.mr.map(id=>[id,'중간계투'])].filter(x=>x[0]!=null), seen=new Set(), dd=[3,2,1].map(k=>G.day-k);
    return rl.filter(([id])=>!seen.has(id)&&seen.add(id)).map(([id,r])=>{ const p=gpP(id); if(!p)return ''; const pcs=dd.map(d=>(p.ld||[]).filter(x=>x[0]===d).reduce((a,x)=>a+(x[1]||0),0)); const status=gpBullpenStatus(p,G.day,nxG?.ps,memo); return `<tr class="gt-r" data-gpm="${id}"><td class="gt-name"><button type="button" class="lnk" data-a="gpMenu" data-v="${id}">${esc(p.name)}</button> <i class="gav-r">${r}</i></td>${pcs.map(v=>`<td class="gav-d${v>=25?' warn':''}">${v||'-'}</td>`).join('')}<td><span class="gav-s ${status==='휴식'?'no':status==='연투 주의'?'warn':'ok'}">${status}</span></td></tr>`; }).join(''); })();
  const avN=isP?(avRows.match(/gav-s (?:ok|warn)/g)||[]).length:0;
  const pvSeg=isP?`<div class="seg gp-allT" role="group" aria-label="투수 보기"><button type="button" data-a="gpPv" data-v="av" class="${pv?'on':''}" aria-pressed="${pv}">불펜 가용</button><button type="button" data-a="gpPv" data-v="sq" class="${pv?'':'on'}" aria-pressed="${!pv}">선수단</button></div>`:'';
  const avT=pv?`<div class="row between gp-h ui-bar"><h2 class="sec">오늘 불펜 가용 <span class="muted small">${avN}명 가능 · 최근 3일 투구 수</span> ${hiI('최근 3일 날짜별 투구 수와 오늘 등판 가능 여부(연투·투구 수·피로 기준, 모든 구단 같은 규칙)입니다. 이름을 누르면 그 투수 지시 메뉴가 열립니다.')}</h2>${pvSeg}</div><div class="tw gt-wrap"><table class="sqt rt gt gav"><thead><tr><th>투수</th>${[3,2,1].map(k=>`<th>${k}일 전</th>`).join('')}<th>오늘</th></tr></thead><tbody>${avRows}</tbody></table>${gpReserves()}</div>`:'';
  const colTable=pv?`<section class="card gp-col gp-tcol" data-wsl="불펜 가용">${avT}</section>`:`<section class="card gp-col gp-tcol" data-wsl="선수단"><div class="row between gp-h ui-bar"><h2 class="sec">${isP?'투수':'야수'} ${pool.length}명 ${hiI('행을 끌어 왼쪽 자리·칸에 놓거나, 행을 누른 뒤 놓을 곳을 누릅니다. 왼쪽 얼굴을 행으로 끌면 서로 바뀝니다. 머리글을 누르면 정렬됩니다. ' + (isP?'2군 투수를 끌어 놓으면 1군 등록 요청을 확인합니다. 보직은 등록한 다음 지정합니다.':'2군 선수는 엔트리 관리에서 올립니다.')+'')}</h2>${pvSeg}<div class="seg gp-allT" role="group" aria-label="보기 범위"><button type="button" data-a="gpAll" data-v="1" class="${allT?'':'on'}" aria-pressed="${!allT}">1군</button><button type="button" data-a="gpAll" data-v="all" class="${allT?'on':''}" aria-pressed="${allT}">전체</button></div></div>${fieldRules}${splitTabs}<div class="tw gt-wrap"><table class="sqt rt gt"><thead><tr>${thH}</tr></thead><tbody>${trH}</tbody></table></div></section>`;
  if(tab==='def'&&typeof requestAnimationFrame==='function')requestAnimationFrame(gpFitBoard);
  return `<div class="gp-wrap gp-v2 gp-v5 ws-own">${phTabs?`<div class="gp-phtabs no-hoist">${tabs}</div>`:''}<div class="gp gp-${tab}${isP&&!gpPitchPacked()?' gp-spread':''}">${tab==='def'?colField:tab==='off'?colOrder:colStaff}${colTable}</div>${mbarOut?mbar:''}${tacPop}${menuH}</div>`; }
/* Anchor the matchup on the real field. Shift only the visible labels when a
   shift, custom alignment, or a small screen puts two cards on top of each other.
   Work in local CSS pixels so zoom and the transition transform do not feed back
   into the next measurement. No lineup or simulation coordinates are changed. */
function gpFitBoard(){
  const box=document.querySelector('.gp-def .fmp-box');
  if(!box||!box.clientWidth||!box.clientHeight)return;
  const w=box.clientWidth,h=box.clientHeight,gap=3;
  const order=['P','C','SS','2B','3B','1B','LF','RF','CF','DH'];
  const cards=order.map(pos=>box.querySelector('.fp-'+pos)).filter(Boolean).map(el=>{
    const s=getComputedStyle(el),get=k=>parseFloat(s.getPropertyValue('--gp-'+k))||0;
    return {el,w:el.offsetWidth,h:el.offsetHeight,x:(get('x')+get('dx'))*w/100,y:(get('y')+get('dy'))*h/100};
  });
  const used=[];
  for(const c of cards){
    const limit=(v,size,extent)=>Math.max(gap+size/2,Math.min(extent-gap-size/2,v));
    const xs=[limit(c.x,c.w,w)],ys=[limit(c.y,c.h,h)];
    for(const a of used){
      const dx=(c.w+a.w)/2+gap,dy=(c.h+a.h)/2+gap;
      if(a.x-dx>=c.w/2)xs.push(a.x-dx);
      if(a.x+dx<=w-c.w/2)xs.push(a.x+dx);
      if(a.y-dy>=c.h/2)ys.push(a.y-dy);
      if(a.y+dy<=h-c.h/2)ys.push(a.y+dy);
    }
    let best=Infinity,x=xs[0],y=ys[0];
    for(const u of xs)for(const v of ys){
      const cost=(u-c.x)**2+(v-c.y)**2;
      if(cost>=best||used.some(a=>Math.abs(u-a.x)<(c.w+a.w)/2+gap-.01&&Math.abs(v-a.y)<(c.h+a.h)/2+gap-.01))continue;
      best=cost;x=u;y=v;
    }
    used.push({x,y,w:c.w,h:c.h});
  }
  cards.forEach(({el},i)=>{el.style.left=used[i].x+'px';el.style.top=used[i].y+'px';});
  if(typeof ResizeObserver!=='undefined'&&!box._gpObserver){
    box._gpObserver=new ResizeObserver(([entry],observer)=>{
      if(!entry.target.isConnected)observer.disconnect();
      else gpFitBoard();
    });
    box._gpObserver.observe(box);
  }
}
/* anchor the player menu under the bar that opened it (fixed, kept inside the window) */
function gpMenuPos(e){
  const menu=document.querySelector('.gpm');
  if(!menu||e?.target===menu)return;
  if(!gpMenuPos.listening){
    gpMenuPos.listening=true;
    window.addEventListener('resize',gpMenuPos);
    window.visualViewport?.addEventListener('resize',gpMenuPos); /* cafe 12-12 (phone): the browser toolbar shrinks the visible height */
    document.addEventListener('scroll',gpMenuPos,true);
  }
  const id=menu.dataset.gpmenu;
  const slot=UI.gpMenuSlot;
  const source=slot==null?'':slot?`[data-gpd="${slot}"]`:':not([data-gpd])';
  const anchor=document.querySelector(`[data-gpm="${id}"]${source} [data-a="gpMenu"]`);
  const bar=menu.parentElement.querySelector(':scope > .gp-mbar');
  const header=document.querySelector('header.top');
  const nav=document.querySelector('.bnav');
  const vv=window.visualViewport, z=uiZ(), vw=innerWidth/z, vh=Math.min(innerHeight,vv?vv.height+vv.offsetTop:innerHeight)/z;
  const top=Math.max(0,(header?.getBoundingClientRect().bottom||0)/z)+4;
  const bottom=Math.min(vh,bar?bar.getBoundingClientRect().top/z:vh,
    nav?.offsetHeight?nav.getBoundingClientRect().top/z:vh)-4;
  const r=anchor?.getBoundingClientRect();
  const aboveEnd=r?Math.min(bottom,r.top/z-4):top;
  const belowStart=r?Math.max(top,r.bottom/z+4):top;
  const above=aboveEnd-top, below=bottom-belowStart;
  const height=menu.scrollHeight+menu.offsetHeight-menu.clientHeight;
  const down=!r||height<=below||(height>above&&below>=above);
  const room=down?below:above;
  menu.style.visibility=room>=20?'':'hidden';
  menu.style.maxHeight=Math.max(0,Math.floor(room))+'px';
  const width=menu.getBoundingClientRect().width/z;
  const left=r?(r.left+r.width/2)/z-width/2:(vw-width)/2;
  menu.style.left=Math.max(4,Math.min(vw-width-4,left))+'px';
  menu.style.top=(down?belowStart:aboveEnd-menu.getBoundingClientRect().height/z)+'px';
}
/* which drop is legal: players onto slots/bench, positions onto positions, relievers onto the late board (and back) */
function gpFits(a,b){ const k=x=>String(x).split(':')[0]; const A0=k(a), B0=k(b); if(a===b)return false; if((A0==='b'||A0==='s')&&B0==='s')return true; if(A0==='s'&&B0==='b')return true; if((A0==='b'||A0==='f')&&B0==='f')return true; if(A0==='f'&&B0==='b')return true;
  if(A0==='p'&&B0==='p')return true; if(A0==='b'&&B0==='ph'||A0==='ph'&&(B0==='ph'||B0==='b'))return true; if(A0==='r'&&(B0==='r'||B0==='pen')||A0==='pen'&&(B0==='r'||B0==='pen'||B0==='role'||B0==='sk'))return true; if(A0==='up'&&(B0==='role'||B0==='sk'||B0==='pen'||B0==='r'||B0==='late'))return true; if(A0==='pen'&&B0==='late'||A0==='late'&&B0==='pen'||A0==='late'&&B0==='late')return true; return false; }
function gpAct(a,b){ if(UI.advRun||!gpFits(a,b))return; if(String(a).startsWith('up:')){ UI.gpSel=null;render();A.gpRequestUp(String(a).slice(3));return; } const D=gpNorm(gpDraft()), key='ln'+(UI.gpH==='L'?'L':'R'), L=D[key]; const [ka,va]=String(a).split(':'), [kb,vb]=String(b).split(':');
  if((ka==='s'||ka==='f')&&kb==='b')return gpAct(b,a);
  if(ka==='ph'||kb==='ph'){ const Q=D.php=Object.assign({R:null,L:null},D.php); if(ka==='b')Q[vb]=+va; else if(kb==='b')Q[va]=null; else { const t=Q[va]; Q[va]=Q[vb]; Q[vb]=t; } UI.gpRes=null; render(); return; }
  if(ka==='r'||kb==='r'||kb==='role'||kb==='sk'||ka==='pen'&&kb==='pen'){ gpPitAct(D,ka,va,kb,vb); UI.gpRes=null; render(); return; }
  if(kb==='f'){ const j=L.findIndex(x=>x[1]===vb); if(j<0)return; if(ka==='f'){ const i=L.findIndex(x=>x[1]===va); if(i<0||G.players[L[i][0]]?.isP||G.players[L[j][0]]?.isP)return; L[i]=[L[i][0],vb]; L[j]=[L[j][0],va]; } else { const id=+va; if(G.players[id]?.isP&&vb!=='DH')return; if(!L.some(x=>x[0]===id))L[j]=[id,vb]; } UI.gpRes=null; render(); return; }
  if(kb==='s'){ const n=+vb; if(!L[n])return; if(ka==='s'){ const j=+va, t=L[n]; L[n]=L[j]; L[j]=t; } else { const id=+va; if(G.players[id]?.isP&&L[n][1]!=='DH')return; if(!L.some(x=>x[0]===id))L[n]=[id,L[n][1]]; } }
  else if(ka==='p'&&kb==='p'){ const i=+va, j=+vb; if(!L[i]||!L[j])return; const t=L[i][1]; L[i]=[L[i][0],L[j][1]]; L[j]=[L[j][0],t]; }
  else { const P=D.pen, at=k=>k==='cl'?P.cl:P.su[k==='a'?0:1]; let slot, id; if(ka==='late'&&kb==='late'){ slot=vb; id=at(va); } else if(ka==='late'){ slot=va; id=+vb; } else { slot=vb; id=+va; } if(id==null)return; gpLateSet(P,slot,id); D.late=1; }
  UI.gpRes=null; render(); }
/* 12-07 cards: rotation slot r:i, reliever pen:id, role zone role:cl|su|mr|mu */
function gpPenAt(P,id){ return id===P.cl?['cl',0]:id!=null&&id===P.lr?['lr',0]:P.su.includes(id)?['su',P.su.indexOf(id)]:P.mr.includes(id)?['mr',P.mr.indexOf(id)]:P.mu.includes(id)?['mu',P.mu.indexOf(id)]:null; }
function gpPenOut(P,id){ if(P.lr===id)P.lr=null; P.su=P.su.filter(x=>x!==id); P.mr=P.mr.filter(x=>x!==id); P.mu=P.mu.filter(x=>x!==id); if(P.cl===id)P.cl=P.su.length?P.su.shift():null; }
function gpPitAct(D,ka,va,kb,vb){ const P=D.pen;
  if(ka==='r'&&kb==='r'){ const i=+va, j=+vb, t=D.rot[i]; D.rot[i]=D.rot[j]; D.rot[j]=t; return; }
  if(ka==='r'||kb==='r'){ const i=+(ka==='r'?va:vb), id=+(ka==='pen'?va:vb), old=D.rot[i], w=gpPenAt(P,id); if(id==null||old==null)return;
    if(w&&(w[0]==='mr'||w[0]==='mu'))P[w[0]][w[1]]=old; else if(w&&w[0]==='lr')P.lr=old; else { gpPenOut(P,id); P.mr.unshift(old); } D.rot[i]=id; gpNorm(D); const Q=D.pen; if(Q.cl==null&&Q.su.length)Q.cl=Q.su.shift(); return; }
  if(kb==='sk'){ const id=+va, [r,k0]=String(vb).split('.'), k=+k0, Lr=P[r], w=gpPenAt(P,id); if(!Lr||!w)return; const old=Lr[k]; /* role r, place k (승리조 A/B/C, 추격조 A/B) */
    if(k>Lr.length||(old==null&&w[0]===r)){ toast('필승조는 앞 순번부터 연속해서 채워 주세요.'); return; }
    if(w[0]===r){ if(old!=null){ Lr[w[1]]=old; Lr[k]=id; } else { Lr.splice(w[1],1); Lr.push(id); } }
    else if(old!=null){ if(w[0]==='cl')P.cl=old; else if(w[0]==='lr')P.lr=old; else P[w[0]][w[1]]=old; Lr[k]=id; }
    else { gpPenOut(P,id); if(r==='su'&&P.su.length>=GP_SU_MAX)P.mr.unshift(P.su.pop()); P[r].push(id); } }
  else if(kb==='role'){ const id=+va, r=vb; if(!['cl','su','mr','mu','lr'].includes(r)||gpPenAt(P,id)==null)return; if(r==='lr'){ if(P.lr===id)return; const old=P.lr; gpPenOut(P,id); if(old!=null)P.mr.unshift(old); P.lr=id; } else if(r==='cl'){ if(P.cl===id)return; const old=P.cl; gpPenOut(P,id); if(old!=null)P.su.unshift(old); P.cl=id; } else { gpPenOut(P,id); if(r==='su'&&P.su.length>=GP_SU_MAX)P.mr.unshift(P.su.pop()); P[r].push(id); } } /* a full setup group: the new arm takes the last place, that arm goes to middle relief */
  else { const a=+va, b=+vb, wa=gpPenAt(P,a), wb=gpPenAt(P,b); if(!wa||!wb)return; const set=(w,v)=>{ if(w[0]==='cl')P.cl=v; else if(w[0]==='lr')P.lr=v; else P[w[0]][w[1]]=v; }; set(wa,b); set(wb,a); }
  if(P.su.length>GP_SU_MAX)P.mr.unshift(...P.su.splice(GP_SU_MAX)); }
/* put reliever id on the late board slot (a = setup A, b = setup B, cl = closer); whoever held it takes id's old place */
function gpLateSet(P,slot,id){ const where=x=>x===P.cl?['cl']:P.su.includes(x)?['su',P.su.indexOf(x)]:P.mr.includes(x)?['mr']:P.mu.includes(x)?['mu']:null; const from=where(id);
  if(slot==='cl'){ const old=P.cl; if(old===id)return; if(from&&from[0]==='su'){ P.su[from[1]]=old; } else { if(from)P[from[0]]=P[from[0]].filter(x=>x!==id); if(old!=null)P.su.unshift(old); } P.cl=id; }
  else { const k=slot==='a'?0:1; const old=P.su[k]; if(old===id)return; if(from&&from[0]==='cl'){ P.cl=old!=null?old:null; if(old==null)P.su.splice(k,0,id); else P.su[k]=id; }
    else if(from&&from[0]==='su'){ P.su[from[1]]=old; P.su[k]=id; if(old==null)P.su=P.su.filter(x=>x!=null); }
    else { if(from)P[from[0]]=P[from[0]].filter(x=>x!==id); if(old!=null){ P.su[k]=id; P.mr.unshift(old); } else P.su.splice(Math.min(k,P.su.length),0,id); } }
  P.su=P.su.filter(x=>x!=null); if(P.cl==null&&P.su.length)P.cl=P.su.shift(); if(P.su.length>GP_SU_MAX)P.mr.unshift(...P.su.splice(GP_SU_MAX)); }
/* 12-11 owner: drag and drop for mouse AND touch (pointer events; old: HTML5 drag, mouse only). Tap-then-tap (gpTap) stays.
   Mouse: drag starts after 6px of movement. Touch/pen: hold 350ms without moving, then drag; moving first scrolls as usual.
   While dragging every legal drop gets data-gst="tgt" (dashed), the one under the finger gets .over, a ghost card follows the pointer, scroll boxes auto-scroll at their edges. Registered once. */
if(typeof document!=='undefined'&&!globalThis._gpDnd){ globalThis._gpDnd=1;
  const H={s:null};
  const clear=()=>{ const s=H.s; H.s=null; UI._gpDrag=null; clearTimeout(s&&s.lp); cancelAnimationFrame(s&&s.raf); if(s&&s.gh)s.gh.remove(); document.body.classList.remove('gp-dnd');
    document.querySelectorAll('[data-gpt].over,[data-gpd].drag').forEach(x=>x.classList.remove('over','drag')); document.querySelectorAll('[data-gst][data-dnd]').forEach(x=>{ x.removeAttribute('data-gst'); x.removeAttribute('data-dnd'); }); };
  const begin=()=>{ const s=H.s; if(!s||s.on)return; if(UI.advRun||!document.contains(s.el))return clear(); s.on=true; UI._gpDrag=s.t; UI.gpMenu=null; document.body.classList.add('gp-dnd'); s.el.classList.add('drag');
    for(const x of document.querySelectorAll('[data-gpt]'))if(!x.hasAttribute('data-gst')&&gpFits(s.t,x.dataset.gpt)){ x.setAttribute('data-gst','tgt'); x.setAttribute('data-dnd','1'); }
    const r=s.el.getBoundingClientRect(), g=s.el.cloneNode(true); g.removeAttribute('data-gpt'); g.removeAttribute('data-gpd'); g.querySelectorAll('[data-gpt],[data-gpd],[id]').forEach(x=>{ x.removeAttribute('data-gpt'); x.removeAttribute('data-gpd'); x.removeAttribute('id'); });
    g.className+=' gp-ghost'; g.style.cssText+=`;width:${Math.min(r.width,260)}px;left:0;top:0`; s.dx=Math.min(r.width,260)/2; s.dy=Math.min(r.height,80)/2; document.body.appendChild(g); s.gh=g; move(s.x,s.y);
    if(navigator.vibrate&&s.pt!=='mouse')try{ navigator.vibrate(15); }catch(_){} };
  const scroller=el=>{ for(let e=el;e&&e!==document.body;e=e.parentElement){ const c=getComputedStyle(e); if(/(auto|scroll)/.test(c.overflowY)&&e.scrollHeight>e.clientHeight+2)return e; } return null; };
  const target=(s,el)=>{ const t=el?.closest?.('[data-gpt]'); return t&&gpFits(s.t,t.dataset.gpt)?t:null; };
  const hover=(s,el)=>{
    const t=target(s,el);
    if(t===s.ov)return;
    s.ov?.classList.remove('over');
    t?.classList.add('over');
    s.ov=t;
  };
  const tick=now=>{
    const s=H.s; if(!s||!s.on)return;
    let el=document.elementFromPoint(s.x,s.y);
    const sc=scroller(el);
    if(sc){
      /* The tabs and manager bar sit over the scroll box on phones. Start scrolling at the visible edge of the cards. */
      const r=sc.getBoundingClientRect();
      const top=sc.querySelector(':scope > .gp-phtabs')?.getBoundingClientRect().bottom||r.top;
      const bottom=sc.querySelector(':scope > .gp-mbar')?.getBoundingClientRect().top||r.bottom;
      const E=Math.min(36,(bottom-top)/8), y=Math.max(top,Math.min(bottom,s.y));
      const v=y<top+E?y-top-E:y>bottom-E?y-bottom+E:0;
      /* Give quick drops on a visible edge row time to land before the row starts moving. */
      if(!v)s.edge=null;
      else if(s.edge?.sc!==sc||s.edge.dir!==Math.sign(v))s.edge={sc,dir:Math.sign(v),since:now};
      else if(now-s.edge.since>=200){
        const before=sc.scrollTop;
        sc.scrollTop+=Math.round(v/3);
        if(sc.scrollTop!==before)el=document.elementFromPoint(s.x,s.y);
      }
    }else s.edge=null;
    /* A stationary pointer gets no pointermove while cards scroll beneath it. Use the same hit test as pointerup. */
    hover(s,el);
    s.raf=requestAnimationFrame(tick);
  };
  const move=(x,y)=>{ const s=H.s; if(!s)return; s.x=x; s.y=y; if(!s.on)return; s.gh.style.transform=`translate(${Math.round(x-s.dx)}px,${Math.round(y-s.dy)}px)`;
    hover(s,document.elementFromPoint(x,y)); if(!s.raf)s.raf=requestAnimationFrame(tick); };
  document.addEventListener('pointerdown',e=>{ H.eat=0; if(H.s)clear(); if(e.button>0||UI.advRun)return; const el=e.target&&e.target.closest?e.target.closest('[data-gpd]'):null; if(!el||e.target.closest('select,input,[data-a="gpMenu"],.gpm'))return;
    H.s={el,t:el.dataset.gpd,pt:e.pointerType,id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY};
    if(e.pointerType!=='mouse')H.s.lp=setTimeout(()=>{ if(H.s&&!H.s.on){ begin(); } },350); },true);
  document.addEventListener('pointermove',e=>{ const s=H.s; if(!s||e.pointerId!==s.id)return; const d=Math.hypot(e.clientX-s.x0,e.clientY-s.y0);
    if(!s.on){ if(s.pt==='mouse'){ if(d>6)begin(); } else if(d>10){ clear(); return; } } if(s.on){ e.preventDefault(); move(e.clientX,e.clientY); } else { s.x=e.clientX; s.y=e.clientY; } },{passive:false});
  document.addEventListener('pointerup',e=>{ const s=H.s; if(!s||e.pointerId!==s.id)return; if(!s.on){ clear(); return; } const t=target(s,document.elementFromPoint(e.clientX,e.clientY)), src=s.t; clear(); H.eat=Date.now();
    if(t){ UI.gpSel=null; gpAct(src,t.dataset.gpt); } else render(); },true);
  document.addEventListener('pointercancel',e=>{ const s=H.s; if(s&&e.pointerId===s.id){ const on=s.on; clear(); if(on)H.eat=Date.now(); } },true);
  /* a held finger must not scroll the page or open the long-press menu; the click after a drop must not run the tap path */
  document.addEventListener('touchmove',e=>{ if(H.s&&H.s.on&&e.cancelable)e.preventDefault(); },{passive:false});
  document.addEventListener('contextmenu',e=>{ if(H.s&&e.target&&e.target.closest&&e.target.closest('[data-gpd]'))e.preventDefault(); },true);
  document.addEventListener('click',e=>{ if(H.eat&&Date.now()-H.eat<350&&e.target&&e.target.closest&&e.target.closest('[data-gpd],[data-gpt]')){ H.eat=0; e.preventDefault(); e.stopPropagation(); } },true); /* only the click the drop itself produces on a card; 되돌리기 and other buttons right after a drop still work */
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&H.s&&H.s.on){ clear(); render(); } });
  globalThis.gpDndState=()=>H.s?{t:H.s.t,on:!!H.s.on}:null; }
function gpLnSet(h,i,f){ const D=gpDraft(), k='ln'+(h==='L'?'L':'R'); const L=D[k]; if(!L||!L[i])return; f(L); UI.gpRes=null; render(); }
Object.assign(A,{
  gpH(v){ UI.gpH=v==='L'?'L':'R'; UI.gpSel=null; render(); },
  gpSide(v){ gpChooseTab(v); A.go('roster:gplan'); },
  gpSplit(v){ UI.gpSplit=['recent','L','R'].includes(v)?v:'season'; render(); },
  gpWeekRest(v){
    const p=G.players[+v];
    if(UI.advRun||G.unemp||!p||p.team!==G.user)return;
    if(fatigueWeekRest(p,G.day))delete p.fatRest;
    else p.fatRest={tid:G.user,until:G.day+6};
    save();
    render();
  },
  medRest(v){ /* 12-11 stage 2: rest request from the 의무팀 report or the medical risk table (on only, never toggles off) */
    const p=G.players[+v];
    if(UI.advRun||G.unemp||!p||p.team!==G.user)return;
    const block=injRiskRestBlock(p); if(block){ toast(block); render(); return; }
    const was=fatigueWeekRest(p,G.day+1);
    if(!injRiskRest(p))return;
    toast(was?`${p.name}${josaPick(p.name,'은(는)')||'은(는)'} 이미 이번 주 휴식 중입니다.`:`${p.name}${josaPick(p.name,'을(를)')||'을(를)'} 내일부터 ${dmd(injRiskRestUntil())}까지 쉬게 합니다.`);
    save();
    render();
  },
  gpFatigue(v){
    if(UI.advRun||!Object.hasOwn(FAT_REST_POLICY,v))return;
    const club=G.teams[G.user];
    if(!club||G.unemp)return;
    club.restPolicy=v;
    save();
    render();
  },
  gpTab(v){ gpChooseTab(v); render(); },
  /* 12-07 v5 player menu: open from the bar under a face; options save to the draft (plan line 'pi', position swap, bullpen role) */
  gpMenu(v,el){ const id=+v; UI.gpMenuSlot=el?.closest('[data-gpm]')?.dataset.gpd ?? (el?'':null); UI.gpMenu=UI.gpMenu===id?null:id; UI.gpSel=null; UI.gpTacOpen=false; render(); },
  gpTacOpen(){ UI.gpTacOpen=!UI.gpTacOpen; UI.gpMenu=null; render(); },
  gpPopClose(){ if(UI.gpMenu==null&&!UI.gpTacOpen)return false; UI.gpMenu=null; UI.gpTacOpen=false; render(); return true; },

  gpFieldRow(v,el){ if(!gpDraft().field.rules[+v])return; UI.gpFieldRow=+v; UI.gpMenu=null; gpRenderFieldRule(el); },
  gpFieldPreview(){
    const group=document.querySelector('.gp-formations');
    group?.scrollIntoView({block:'center'});
    group?.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  },
  gpFieldAdd(v,el){
    const rows=gpDraft().field.rules;
    if(UI.advRun||rows.length>=GP_FIELD_MAX)return;
    UI.gpFieldRow=rows.length-1;
    rows.splice(UI.gpFieldRow,0,gpFieldRule('custom',{...gpFieldPreset('in'),when:GP_FIELD_EXAMPLE}));
    UI.gpMenu=null; UI.gpRes=null; gpRenderFieldRule(el);
  },
  gpFieldMove(v,el){
    const rows=gpDraft().field.rules, from=UI.gpFieldRow, to=from+Number(v);
    if(UI.advRun||![-1,1].includes(Number(v))||!rows[from]||from>=rows.length-1||to<0||to>=rows.length-1)return;
    [rows[from],rows[to]]=[rows[to],rows[from]];
    UI.gpFieldRow=to; UI.gpMenu=null; UI.gpRes=null; gpRenderFieldRule(el);
  },
  gpFieldDelete(v,el){
    const rows=gpDraft().field.rules, i=UI.gpFieldRow;
    if(UI.advRun||!rows[i]||rows[i].condition==='base')return;
    rows.splice(i,1);
    UI.gpMenu=null; UI.gpRes=null; gpRenderFieldRule(el);
  },
  gpFieldRule(v,el){
    const axis=el?.dataset.listX, rows=gpDraft().field.rules, r=rows[UI.gpFieldRow]||rows.at(-1);
    if(UI.advRun)return;
    if(axis==='condition'){
      if(v==='base'||r.condition==='base'||!Object.hasOwn(GP_FIELD_CONDITIONS,v))return;
      delete r.legacy;
      if(v==='custom')r.when=gpFieldWhen(GP_FIELD_EXAMPLE);
      else delete r.when;
    }else if(!GP_FIELD_AXES[axis]||!Object.hasOwn(GP_FIELD_AXES[axis][1],v))return;
    r[axis]=v;
    UI.gpMenu=null; UI.gpRes=null; gpRenderFieldRule(el);
  },
  gpFieldPreset(v,el){
    if(UI.advRun||!GP_BOARD_FORMATIONS.includes(v))return;
    const rows=gpDraft().field.rules, r=rows[UI.gpFieldRow]||rows.at(-1), preset=gpFieldPreset(v);
    for(const k of Object.keys(GP_FIELD_AXES))r[k]=preset[k];
    if(r.legacy)r.legacy.fo=1; /* review10 12-12: a migrated row keeps its old trigger (manager-style innings); only the formation is replaced */
    UI.gpRes=null; gpRenderFieldRule(el);
  },
  gpFieldWhen(v,el){
    const r=gpDraft().field.rules[UI.gpFieldRow], key=el?.dataset.listX;
    if(UI.advRun||r?.condition!=='custom'||(key!=='inn'&&!Object.hasOwn(GP_FIELD_WHEN,key)))return;
    r.when=gpFieldWhen({...r.when,[key]:key==='inn'?Number(v):v});
    UI.gpRes=null; gpRenderFieldRule(el);
  },
  gpFieldRunner(v,el){
    const r=gpDraft().field.rules[UI.gpFieldRow], base=Number(v);
    if(UI.advRun||r?.condition!=='custom'||![1,2,3].includes(base))return;
    r.when.runners^=1<<(base-1);
    UI.gpRes=null; gpRenderFieldRule(el);
  },
  gpFieldBatter(v,el){ UI.gpFieldBatter=+v; gpRenderFieldRule(el); },
  gpFieldHand(v,el){ UI.gpFieldHand=v==='L'?'L':'R'; gpRenderFieldRule(el); },
  gpFieldPlayer(v){
    if(UI.advRun)return;
    const [id,k,n]=String(v).split(':');
    if(!['d','a'].includes(k)||![-1,0,1].includes(+n))return;
    const D=gpDraft(), F=D.field, row=F.rules[UI.gpFieldRow]?UI.gpFieldRow:F.rules.length-1;
    const x=gpFieldBands(F,row)?.[id]||{d:0,a:0};
    F.rules[row].bands[id]={...x,[k]:+n};
    D.field=gpFieldFix(F,G.user);
    UI.gpRes=null; gpRenderFieldRule();
  },
  gpPi(v){ if(UI.advRun)return; const [a,k,b]=String(v).split(':'), id=+a, n=+b; if(!['st','bu','ap','pc','cd'].includes(k))return; const D=gpDraft(); const P=D.pi=Object.assign({},D.pi), x=Object.assign({},P[id]); x[k]=n; P[id]=x; D.pi=gpPiFix(P,G.user); UI.gpRes=null; render(); },
  gpPiPos(v){ if(UI.advRun)return; const [a,ps]=String(v).split(':'), id=+a, D=gpDraft(), L=D['ln'+(UI.gpH==='L'?'L':'R')]; const i=L.findIndex(x=>x[0]===id), j=L.findIndex(x=>x[1]===ps); if(i<0||j<0||i===j||G.players[L[i][0]]?.isP||G.players[L[j][0]]?.isP)return; L[j]=[L[j][0],L[i][1]]; L[i]=[id,ps]; UI.gpRes=null; render(); },
  gpRole2(v){ if(UI.advRun)return; const [a,r]=String(v).split(':'), id=+a, D=gpNorm(gpDraft()); if(gpPenAt(D.pen,id)==null)return; gpPitAct(D,'pen',String(id),'role',r); UI.gpRes=null; render(); },
  gpTap(v){ if(UI.advRun)return; UI.gpMenu=null; UI.gpTacOpen=false; const s=UI.gpSel; if(!s&&(/^(role|sk):/.test(v)||(/^ph:/.test(v)&&!(gpDraft().php||{})[v.slice(3)])))return; if(!s||s===v){ UI.gpSel=s===v?null:v; render(); return; } if(gpFits(s,v)){ UI.gpSel=null; gpAct(s,v); return; } UI.gpSel=v; render(); },
  gpAuto(){ if(UI.advRun)return; const tid=G.user, D=gpDraft(), N=gpNat(tid), t=gpActiveTab(); UI.gpMenu=null; if(t==='pit'){ D.rot=N.rot.slice(); D.pen=JSON.parse(JSON.stringify(N.pen)); } else { D.lnR=N.lnR.map(x=>[...x]); D.lnL=N.lnL.map(x=>[...x]); if(t==='off')D.php={R:null,L:null}; } UI.gpSel=null; UI.gpRes=null; render(); },
  gpTacS(v,el){ const k=el&&el.dataset.listX; if(k&&GP_TAC[k])A.gpTac(k+':'+v); },
  gpTwS(v,el){ const k=el&&el.dataset.listX; if(UI.advRun||(k!=='sd'&&k!=='nd'))return; const D=gpDraft(); D.tw=Object.assign(twPlanFix(D.tw||twPlanNat(G.user)),{[k]:+v===1?1:0}); UI.gpRes=null; render(); },
  gpAll(v){ UI.gpAll=v==='all'?'all':'1'; render(); },
  gpPv(v){ UI.gpPv=v==='sq'?'sq':'av'; render(); },
  gpPosOnly(){ if(UI.advRun)return; const t=G.teams[G.user]; if(!t||G.unemp)return; if(t.posOnly===1){ delete t.posOnly; delete t.posOnlyW; } else t.posOnly=1; save(); render(); },
  depthTwDh(v){ if(UI.advRun||G.unemp)return; const id=+v, tid=G.user, p=G.players[id]; if(!p||!twDHCands(tid,depth(tid))?.some(x=>x.id===id))return; const D=gpDraft(); let n=0;
    for(const k of ['lnR','lnL']){ const dh=(D[k]||[]).find(x=>x[1]==='DH'); if(dh&&dh[0]!==id){ const was=D[k].find(x=>x[0]===id); if(was)was[0]=dh[0]; dh[0]=id; n++; } }
    UI.gpRes=null; UI.fpos=null; toast(n?`${p.name}을(를) 지명타자로 넣었습니다. 경기 운영 계획에서 감독과 합의하면 적용됩니다.`:`${p.name}은(는) 이미 지명타자입니다.`); A.go('roster:gplan'); },
  gpTwDh(v,el){ if(UI.advRun||!v)return; const id=+v, tid=G.user;
    if(!twDHCands(tid,depth(tid))?.some(p=>p.id===id))return;
    const L=gpDraft()['ln'+(el?.dataset.listX==='L'?'L':'R')], dh=L.find(x=>x[1]==='DH');
    if(dh){ dh[0]=id; UI.gpRes=null; render(); }
  },
  gpLnAct(v){ if(UI.advRun)return; const tid=G.user, D=gpDraft(), key='ln'+(UI.gpH==='L'?'L':'R'); UI.gpMenu=null; UI.gpSel=null; UI.gpRes=null;
    if(v==='undo'){ D[key]=gplDefault(tid)[key].map(x=>[...x]); }
    else if(v==='nat'){ D[key]=gpNat(tid)[key].map(x=>[...x]); }
    else if(v==='last'){ const r=(G.games||[]).find(x=>x&&x.box&&(x.home===tid||x.away===tid)), b=r&&r.box[r.home===tid?'h':'a'], L=b&&b.lineup, act=new Set(actOf(tid).map(p=>p.id));
      if(!L||L.length!==9){ toast('불러올 지난 경기 타순이 없습니다'); return; } const miss=L.filter(x=>!act.has(x.id)); if(miss.length){ toast('지난 경기 선수 중 지금 1군에 없는 선수가 있습니다: '+miss.map(x=>x.n).join(', ')); return; }
      D[key]=[...L].sort((a,b)=>a.o-b.o).map(x=>[x.id,x.pos]); }
    render(); },
  gpSort(v){ const o=gpSquadTable().sort; UI.gpSort=o.k===v?{k:v,d:-o.d}:{k:v,d:1}; render(); },
  gpPhClr(v){ const D=gpDraft(); if(v==='R'||v==='L'){ D.php=Object.assign({R:null,L:null},D.php); D.php[v]=null; } UI.gpRes=null; render(); },
  gpCopy(v){ const D=gpDraft(); const a=v==='L'?'lnL':'lnR', b=v==='L'?'lnR':'lnL'; D[b]=D[a].map(x=>[...x]); UI.gpRes=null; render(); },
  gpRot(v,el){ const D=gpDraft(), n=+(el&&el.dataset.listX), id=+v; const j=D.rot.indexOf(id); if(j>=0&&j!==n){ const t=D.rot[n]; D.rot[n]=D.rot[j]; D.rot[j]=t; } else if(j<0)D.rot[n]=id; gpNorm(D); UI.gpRes=null; render(); },
  gpRole(v,el){ const D=gpNorm(gpDraft()), id=+(el&&el.dataset.listX); const P=D.pen; P.su=P.su.filter(x=>x!==id); P.mr=P.mr.filter(x=>x!==id); P.mu=P.mu.filter(x=>x!==id);
    if(v==='cl'){ if(P.cl!=null&&P.cl!==id)P.su.unshift(P.cl); P.cl=id; } else { if(P.cl===id)P.cl=null; (P[v]||P.mr).push(id); } if(P.su.length>GP_SU_MAX)P.mr.unshift(...P.su.splice(GP_SU_MAX)); UI.gpRes=null; render(); },
  gpSuUp(v){ const D=gpDraft(), id=+v, S=D.pen.su, i=S.indexOf(id); if(i>0){ S[i]=S[i-1]; S[i-1]=id; } UI.gpRes=null; render(); },
  gpPc(v){ if(UI.advRun)return; gpDraft().pc=+v||0; UI.gpRes=null; render(); },
  gpLate(){ if(UI.advRun)return; const D=gpDraft(); D.late=D.late?0:1; UI.gpRes=null; render(); },
  gpTac(v){ if(UI.advRun)return; const [k,l]=String(v).split(':'); if(!GP_TAC[k])return; const D=gpDraft(); D.tac=Object.assign(tacFix(D.tac||gpTacNat(G.user)),{[k]:clamp(+l|0,0,2)}); UI.gpRes=null; render(); },
  gpReset(){ UI.gpD=null; UI.gpRes=null; UI.gpSel=null; render(); },
  gpSend(){ if(UI.advRun){ toast('진행을 먼저 멈춰 주세요.'); return; } const D=gpNorm(gpDraft()); const r=gpSubmit(D,G.user); UI.gpRes=r; if(r.res!=='err'&&r.res!=='none'){ UI.gpD=null; const m=G.mgr[G.user]; note('감독',`경기 운영 계획: ${m?m.name+' 감독 ':''}${GP_RES_T[r.res]||r.res} (${r.lines.length}항목)`); try{ roleSync(G.user); }catch(e){} save(); } render(); },
  gpClearAll(){ if(UI.advRun)return; const msg=gpClear(); UI.gpD=null; UI.gpRes={res:'none',err:[],lines:[],msg}; try{ roleSync(G.user); }catch(e){} save(); render(); }
});

/* cafe 12-12 (쌉싸코, phone): the player menu and 팀 작전 popovers close like the shared sheets: Esc / phone back (foAppBack sends Esc) and a tap outside them. */
if(typeof document!=='undefined'){
  const gpPopOpen=()=>(UI.gpMenu!=null||UI.gpTacOpen)&&!!document.querySelector('.gpm,.gpt-pop')&&!document.querySelector('#sheet .sheet,#sheet .cast');
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&gpPopOpen()){ e.preventDefault(); e.stopImmediatePropagation(); A.gpPopClose(); } },true);
  document.addEventListener('click',e=>{ if(!gpPopOpen()||!e.target.closest)return; if(e.target.closest('.gpm,.gpt-pop,[data-a="gpMenu"],[data-a="gpTacOpen"]'))return; if(e.target.closest('[data-a]')){ UI.gpMenu=null; UI.gpTacOpen=false; return; } A.gpPopClose(); },true);
}
