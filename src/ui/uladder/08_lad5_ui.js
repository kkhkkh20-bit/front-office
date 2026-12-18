/* ===== Ladder v5 screen (owner 12-19 "공개 중인 래더를 컴프매 래더처럼" + "덱 구경하는 재미") =====
   Four parts in the 래더 tab: 내 덱 (register the career 1군 with the game plan, under the salary cap) · 도전 (recommended decks near my score,
   search, one game per challenge) · 주간 순위 (top 10 + my rank) · 우승 기록 (weekly champions and each week's top 10).
   A public deck page opens in place from any list (back button), with the six-axis scouting card, value for money, aces, real ladder record,
   "나와 붙으면" and the deck's source. Games run on this device (l5Play, 05_lad5.js) with the server's one-use ticket as the seed.
   Rules: src/core/lad5.mjs. Server: worker/v1/lad5.js. Nothing here changes the career world (the deck copy restores jersey numbers: ulNoKeep). */
const L5={me:null,meSt:'',board:null,boardSt:'',rec:null,recSt:'',skip:0,hist:null,histSt:'',wk:{},dk:{},view:null,vsnap:null,q:'',sr:null,srSt:'',play:null,busy:false,msg:'',bad:false,name:'',desc:'',pv:null,tok:0,why:'edit'};
const L5_PAGES=[['mine','내 덱'],['ch','도전'],['rank','주간 순위'],['hist','우승 기록']];
const L5_OLD={lobby:'mine',deck:'mine',league:'ch',data:'rank',rank:'rank',rec:'hist'}; /* old ladder links keep working */
const L5_AXN={bat:'타격',pow:'장타',sp:'선발',rp:'불펜',def:'수비',run:'주루'};
const L5_REPORT=[['edit','편집·조작 의심'],['rate','능력치가 이상함'],['name','부적절한 이름·소개']];
function l5Page(){ const s=curSub('uld'), m=L5_OLD[s]||s; return L5_PAGES.some(x=>x[0]===m)?m:'mine'; }
const l5C=()=>FrontOfficeCore;
const l5Ok=r=>r&&r.ok&&r.data&&r.data.ok;
function l5Err(r,def){ const d=r&&r.data; if(r&&(r.offline||!r.status))return '연결이 끊겨 서버에 닿지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요.'; if(r&&r.status===429)return '요청이 많습니다. 잠시 뒤 다시 시도해 주세요.'; if(r&&r.status===503)return '래더 서버를 준비 중입니다. 잠시 뒤 다시 시도해 주세요.'; return d&&(d.errors&&d.errors[0]||d.message)||def; }
function l5Done(){ try{ render(); }catch(e){} }
/* ---- loading (one request at a time per part; a stale answer after a reset is dropped) ---- */
function l5Get(k,f,set){ if(L5[k+'St'])return; L5[k+'St']='loading'; const tk=L5.tok;
  Promise.resolve().then(f).then(r=>{ if(tk!==L5.tok)return; if(l5Ok(r)){ set(r.data); L5[k+'St']='ok'; } else { L5[k+'St']='err'; L5[k+'Msg']=l5Err(r,'받지 못했습니다.'); } },()=>{ if(tk===L5.tok)L5[k+'St']='err'; }).finally(()=>{ if(tk===L5.tok)l5Done(); }); }
const l5LoadMe=()=>{ if(!ulNet().signedIn()){ L5.meSt='ok'; L5.me=null; return; } l5Get('me',()=>ulV1Call(()=>ulNet().l5Me()),d=>{ L5.me=d; }); };
const l5LoadBoard=()=>l5Get('board',()=>ulNet().l5Board(),d=>{ L5.board=d; });
const l5LoadRec=()=>{ if(!ulNet().signedIn()){ L5.recSt='ok'; L5.rec=null; return; } l5Get('rec',()=>ulV1Call(()=>ulNet().l5Rec(L5.skip)),d=>{ L5.rec=d; }); };
const l5LoadHist=()=>l5Get('hist',()=>ulNet().l5Hist(),d=>{ L5.hist=d; });
function l5LoadDeck(pub){ const D=L5.dk; if(D[pub])return; const ks=Object.keys(D); if(ks.length>=8)delete D[ks[0]]; D[pub]={st:'loading'}; const tk=L5.tok;
  ulNet().l5Deck(pub).then(r=>{ if(tk!==L5.tok)return; D[pub]=l5Ok(r)?Object.assign({st:'ok'},r.data):{st:'err',msg:r.status===404?'이 덱은 지금 볼 수 없습니다. 덱을 내렸거나 숨긴 덱입니다.':l5Err(r,'덱을 받지 못했습니다.')}; },()=>{ if(tk===L5.tok)D[pub]={st:'err',msg:'덱을 받지 못했습니다.'}; }).finally(()=>{ if(tk===L5.tok)l5Done(); }); }
function l5Reset(){ L5.tok++; Object.assign(L5,{meSt:'',boardSt:'',recSt:'',histSt:'',dk:{},wk:{}}); }
/* ---- small pieces ---- */
function l5Club(c,sz){ const pal=c&&Array.isArray(c.pal)?c.pal:[], a=pal[0]||(c&&c.hue!=null?`hsl(${+c.hue|0} 55% 42%)`:'#556'), b=pal[1]||'#fff'; return `<span class="l5-club" style="--a:${esc(a)};--b:${esc(b)};--s:${sz||22}px" aria-hidden="true">${esc(String(c&&(c.code||c.nick)||'').slice(0,2))}</span>`; }
const l5Tags=T=>(T||[]).map(t=>`<span class="l5-tag">${esc(t)}</span>`).join('');
const l5WL=(w,l,t)=>`${w|0}승 ${l|0}패${t?` ${t|0}무`:''}`;
const l5Sgn=d=>d>0?`+${d}`:String(d|0);
function l5Ago(ms){ const m=Math.max(0,Math.round((Date.now()-ms)/60e3)); return m<1?'방금':m<60?`${m}분 전`:m<1440?`${Math.round(m/60)}시간 전`:`${Math.round(m/1440)}일 전`; }
function l5Left(end){ const m=Math.max(0,Math.round((end-Date.now())/60e3)); return m>=1440?`${Math.floor(m/1440)}일 ${Math.floor(m%1440/60)}시간`:m>=60?`${Math.floor(m/60)}시간 ${m%60}분`:`${m}분`; }
function l5Card(title,body,tip,cls){ return `<section class="card l5-card${cls?' '+cls:''}"><header class="ui-bar"><h2>${title}</h2>${tip?`<div class="ui-tools">${hiI(tip)}</div>`:''}</header><div class="l5-body">${body}</div></section>`; }
function l5Note(){ return L5.msg?`<div class="note ${L5.bad?'bad':'good'} l5-msg" role="status">${esc(L5.msg)}</div>`:''; }
function l5Row(r,o){ o=o||{}; const me=o.me; return `<button type="button" class="l5-row${me?' me':''}" data-a="l5View" data-v="${esc(r.pub)}">${o.rank!=null?`<b class="l5-rk num">${o.rank}</b>`:''}${l5Club(r.club,o.big?28:22)}<span class="l5-nm"><b>${esc(r.name||'')}</b><span class="l5-sub">${esc(r.nickname||'')}${r.w!=null?` · ${l5WL(r.w,r.l,r.t)}`:''}</span></span><span class="l5-tags">${l5Tags(r.tags)}</span>${o.extra||''}<b class="l5-sc num">${r.score|0}</b></button>`; }
/* six-axis chart: percentile = 100 - "top x%". mine (optional) is drawn dashed over it */
function l5Radar(tops,mine){ if(!tops)return ''; const K=['bat','pow','sp','rp','def','run'], R=58, cx=80, cy=72;
  const pt=(i,v)=>{ const a=(-90+i*60)*Math.PI/180, r=R*Math.max(4,Math.min(100,v))/100; return [cx+r*Math.cos(a),cy+r*Math.sin(a)]; };
  const poly=T=>K.map((k,i)=>pt(i,100-(+T[k]||50)).map(x=>x.toFixed(1)).join(',')).join(' ');
  const grid=[25,50,75,100].map(v=>`<polygon points="${K.map((k,i)=>pt(i,v).map(x=>x.toFixed(1)).join(',')).join(' ')}" class="l5-rg"/>`).join('');
  const lab=K.map((k,i)=>{ const [x,y]=pt(i,128); return `<text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="middle" class="l5-rl" font-size="10">${L5_AXN[k]}</text>`; }).join('');
  return `<svg class="l5-radar" viewBox="0 0 160 150" role="img" aria-label="6축 전력 그래프">${grid}<polygon points="${poly(tops)}" class="l5-rp"/>${mine?`<polygon points="${poly(mine)}" class="l5-rm"/>`:''}${lab}</svg>`; }
function l5Axes(tops,mine){ if(!tops)return '<p class="l5-cap">분석할 덱 정보가 없습니다.</p>'; return `<ul class="l5-ax">${['bat','pow','sp','rp','def','run'].map(k=>{ const t=tops[k]|0, v=100-t; return `<li><span>${L5_AXN[k]}</span><i class="l5-bar"><i style="width:${Math.max(3,v)}%" class="${t<=15?'hi':t>=70?'lo':''}"></i></i><b class="num">상위 ${t}%</b>${mine?`<small class="num">나 ${mine[k]|0}%</small>`:''}</li>`; }).join('')}</ul>`; }
/* ---- the current deck; roster, roster cap and plan may change without advancing the date ---- */
function l5Preview(){ const k=G.year+':'+G.day+':'+G.user; const C=l5C(); let e=null, err='';
  try{ e=ulNoKeep(()=>l5Entry({name:L5.name||l5DefName(),desc:L5.desc})); }catch(x){ e=null; }
  if(!e)err='현재 1군 덱을 만들 수 없습니다. 1군 등록 인원과 선수 구성을 확인해 주세요.'; let x=null;
  if(e){ x=C.ulSlim(e); x.h=C.cupEntryHash(x); x.ovr=cupOvr(x); const v=C.cupValidate(x,{}); if(!v.ok)err=v.errors&&v.errors[0]&&v.errors[0].msg||'선수 구성을 확인해 주세요.'; }
  L5.pv={k,x,err,cap:x?C.l5Cap(x):null}; return L5.pv; }
function l5DefName(){ const U=uld(); return U&&U.l5name||(U&&U.deck&&U.deck.e&&U.deck.e.name)||(team(G.user)&&team(G.user).nick)||'내 덱'; }
/* ---- 내 덱 ---- */
function l5MinePage(){ const C=l5C(), M=L5.me, ed=ulEditedHard(); l5LoadMe(); const U=uld()||{};
  if(L5.name==='')L5.name=l5DefName(); if(L5.desc===''&&U.l5desc&&!L5.descTouched)L5.desc=U.l5desc;
  if(M?.deck&&M.pub)l5LoadDeck(M.pub); const reg=L5.dk?.[M?.pub];
  const P=G.unemp?null:l5Preview(), cap=P&&P.cap, plan=P&&P.x&&C.l5PlanSum(P.x.plan);
  const capLine=cap?`<div class="l5-capm ${cap.ok?'':'bad'}"><span>1군 연봉 합계</span><b class="num">${l5C().cupWon(cap.pay)}</b><span>/ 샐러리캡 ${l5C().cupWon(cap.cap)}</span><i class="l5-bar"><i style="width:${Math.min(100,cap.pay/cap.cap*100).toFixed(1)}%"></i></i>${cap.ok?`<span class="good">${l5C().cupWon(cap.room)} 남음</span>`:`<b class="bad">${l5C().cupWon(cap.over)} 초과 — 등록할 수 없습니다</b>`}</div>`:'';
  const form=G.unemp?'<p>구단을 맡고 있을 때 덱을 등록할 수 있습니다.</p>':ed?`<div class="note bad">${esc(ed)}</div>`:`
    <label class="l5-f"><span>덱 이름</span><input class="ui-ctl" maxlength="20" value="${esc(L5.name)}" data-l5in="name" aria-label="덱 이름"></label>
    <label class="l5-f"><span>한 줄 소개</span><input class="ui-ctl" maxlength="60" value="${esc(L5.desc)}" data-l5in="desc" placeholder="예: 선발 다섯이 버티는 팀" aria-label="한 줄 소개"></label>
    ${capLine}${P&&P.err?`<div class="note bad">${esc(P.err)}</div>`:''}
    <p class="l5-cap">담기는 것: 1군 ${P&&P.x?P.x.P.length:0}명 · 감독 · 경기 운영(${esc((plan||[]).slice(0,3).join(', ')||'감독 성향 그대로')}${plan&&plan.length>3?' 외':''})</p>
    <div class="btns"><button type="button" class="btn primary" data-a="l5Reg" ${L5.busy||!P||!P.x||P.err||(cap&&!cap.ok)?'disabled':''}>${M&&M.deck?'지금 1군으로 다시 등록':'내 덱 등록'}</button></div>`;
  const mine=M&&M.deck?`<div class="l5-me">${l5Club(reg?.st==='ok'?reg.club:null,34)}<div><b class="l5-big">${esc(M.deck.name)}</b><p class="l5-cap">${esc(M.deck.desc||'소개 없음')}</p><div class="l5-tags">${l5Tags(M.tags)}</div></div></div>
    <div class="l5-stats"><div><span>점수</span><b class="num">${M.score|0}</b></div><div><span>이번 주 순위</span><b class="num">${M.rank?M.rank+'위':'-'}</b></div><div><span>이번 주</span><b>${l5WL(M.week_rec.w,M.week_rec.l,M.week_rec.t)}</b></div><div><span>통산</span><b>${l5WL(M.career.w,M.career.l,M.career.t)}</b></div><div><span>최고 순위</span><b class="num">${M.best_rank?M.best_rank+'위':'-'}</b></div><div><span>주간 우승</span><b class="num">${M.titles|0}회</b></div></div>
    ${l5CosHtml(M)}<div class="btns"><button type="button" class="btn" data-a="l5View" data-v="${esc(M.pub)}">내 덱 공개 화면</button><button type="button" class="btn" data-a="l5Share" data-v="${esc(M.pub)}">공유 링크 복사</button></div>`
    :L5.meSt==='loading'?'<p>내 덱 정보를 받는 중입니다.</p>':L5.meSt==='err'?`<div class="note bad">${esc(L5.meMsg||'내 덱 정보를 받지 못했습니다.')}</div><button type="button" class="btn" data-a="l5Reload">다시 받기</button>`:'<p>아직 등록한 덱이 없습니다. 아래에서 지금 1군을 등록하면 누구나 이 덱에 도전할 수 있습니다.</p>';
  const games=M&&M.games&&M.games.length?`<div class="l5-list">${M.games.map(g=>`<button type="button" class="l5-g" data-a="l5View" data-v="${esc(g.opp.pub||'')}" ${g.opp.pub?'':'disabled'}><b class="l5-r l5-r${g.r}">${g.r==='W'?'승':g.r==='L'?'패':'무'}</b><span>${g.role==='a'?'도전':'방어'} · ${esc(g.opp.name||'내린 덱')} <small>${esc(g.opp.nickname||'')}</small></span><span class="num">${g.my}:${g.op}${g.inn>9?` (${g.inn}회)`:''}</span><b class="num ${g.d>0?'good':g.d<0?'bad':''}">${l5Sgn(g.d)}</b><small>${l5Ago(g.at)}</small></button>`).join('')}</div>`:'<p class="l5-cap">아직 치른 경기가 없습니다.</p>';
  const ana=M&&M.deck&&M.tops?l5Card('내 덱 전력 분석',`<div class="l5-ana">${l5Radar(M.tops)}${l5Axes(M.tops)}</div><p class="l5-scout">${esc(M.scout||'')}</p><p class="l5-val">${M.value&&M.value.text?esc(M.value.text):''}${M.value&&M.value.tag?' <span class="l5-tag">가성비 덱</span>':''}</p>`,`래더에 등록된 덱 ${M.decks|0}개 중 백분위입니다. 다른 단장이 내 덱 화면에서 보는 분석과 같습니다.`):'';
  return [l5Note()+l5Card('등록한 덱',mine,'등록한 덱은 누구나 순위표·검색·공유 링크로 보고 도전할 수 있습니다. 다시 등록해도 점수는 그대로입니다.')+ana,l5Card(M&&M.deck?'다시 등록':'덱 등록',form,'커리어 1군 전원, 감독, 경기 운영(타순·로테이션·불펜·작전·상황별 지시)이 그대로 담깁니다. 1군 연봉 합계가 샐러리캡(모든 저장 같은 금액) 이하여야 등록됩니다.')
    +l5Card('최근 경기',games,'도전은 내가 건 경기, 방어는 다른 단장이 내 덱에 건 경기입니다. 방어 경기는 점수가 절반만 움직입니다.')]; }
function l5CosHtml(M){ const c=l5C().l5Cosmetic(M), on=c.titles.filter(x=>x.on); return `<div class="l5-cos"><span class="ul-fr ul-fr${c.frame}" title="${esc(c.frameName||'')}">${ulEmblem(c.tier,30)}</span><span>${c.frameName?`<b>${esc(c.frameName)}</b> · `:''}${on.length?on.map(x=>esc(x.n)).join(' · '):'칭호 없음'}</span>${hiI('테두리와 칭호는 주간 순위로 정해집니다. 주간 10위 안 동 테두리, 3위 안 은 테두리, 주간 우승 금 테두리.')}</div>`; }
/* ---- 도전 ---- */
function l5ChPage(){ const C=l5C(), M=L5.me; l5LoadMe(); l5LoadRec(); const R=L5.rec, sc=M?.score??C.L5_START;
  const play=l5PlayHtml();
  const rec=!ulNet().signedIn()?'<p>덱을 등록하면 내 점수 근처 덱을 추천합니다.</p>':L5.recSt==='loading'?'<p>추천 상대를 찾는 중입니다.</p>':R&&R.decks&&R.decks.length?`<div class="l5-list">${R.decks.map(d=>{ const w=C.l5Delta(sc,d.score,1,0).a, l=C.l5Delta(sc,d.score,0,0).a;
      return `<div class="l5-opp">${l5Row(d,{extra:`<span class="l5-exp num">승률 ${Math.round(d.exp*100)}%<small>이기면 ${l5Sgn(w)} · 지면 ${l5Sgn(l)}</small></span>`})}<button type="button" class="btn primary" data-a="l5Go" data-v="${esc(d.pub)}" ${L5.busy||!(M&&M.deck)?'disabled':''}>도전</button></div>`; }).join('')}</div>`
    :L5.recSt==='err'?`<div class="note bad">${esc(L5.recMsg||'추천 상대를 받지 못했습니다.')}</div>`:'<p>아직 추천할 덱이 없습니다.</p>';
  const tools=`<div class="btns"><button type="button" class="btn" data-a="l5More" ${L5.recSt==='loading'?'disabled':''}>새로 고침</button></div>`;
  const sr=`<form class="l5-sf"><input class="ui-ctl" name="q" maxlength="20" value="${esc(L5.q)}" placeholder="덱 이름이나 단장 별명" aria-label="덱 검색"><button type="submit" class="btn">검색</button></form>${L5.srSt==='loading'?'<p>찾는 중입니다.</p>':L5.srSt==='err'?`<div class="note bad">${esc(L5.srMsg||'검색 결과를 받지 못했습니다.')}</div>`:L5.sr?L5.sr.length?`<div class="l5-list">${L5.sr.map(d=>l5Row(d)).join('')}</div>`:'<p class="l5-cap">찾는 덱이 없습니다.</p>':''}`;
  return [l5Note()+(play?l5Card('경기 결과',play,'',`l5-res`):'')+l5Card(`추천 상대 <small class="num">내 점수 ${sc|0}</small>`,(M&&!M.deck?'<div class="note">도전하려면 먼저 내 덱을 등록해 주세요.</div>':'')+rec+tools,'내 점수와 가까운 덱을 다섯 개씩 보여 줍니다. 순위표·검색·덱 화면에서도 아무 덱에나 도전할 수 있고 횟수 제한은 없습니다. 같은 상대와 24시간 안에 세 번째 경기부터는 점수가 1/5만 움직입니다.'),
    l5Card('덱 찾기',sr,'덱 이름이나 단장 별명 일부로 찾습니다.')]; }
/* challenge: ticket from the server -> one game here -> result back. A 10-second gap per account is the only limit */
function l5Line(g){ try{ const L=String(g.line||'').split('\n').map(r=>r.split('\t')); const n=L[0].length-4, v=r=>r.slice(1,1+n).map(x=>x===''||x==='X'?null:+x); return {n,a:v(L[1]),b:v(L[2]),ra:L[1].slice(-3),rb:L[2].slice(-3),na:L[1][0],nb:L[2][0]}; }catch(e){ return null; } }
function l5Box(g){ const out={a:{},b:{}}, id=k=>{ const n=+String(k||'').split(':')[1]; return Number.isInteger(n)?n:null; };
  for(const x of (g.stats&&g.stats.bat)||[]){ const i=id(x.key); if(i==null)continue; const s=out[x.k==='A'?'a':'b'], c=s[i]||(s[i]=[0,0,0,0,0,0]); c[0]+=x.ab|0; c[1]+=x.h|0; c[2]+=x.hr|0; }
  for(const x of (g.stats&&g.stats.pit)||[]){ const i=id(x.key); if(i==null)continue; const s=out[x.k==='A'?'a':'b'], c=s[i]||(s[i]=[0,0,0,0,0,0]); c[3]+=x.outs|0; c[4]+=x.er|0; c[5]+=x.so|0; }
  return out; }
function l5PlayHtml(){ const P=L5.play; if(!P)return ''; if(P.st==='ticket')return '<p>도전권을 받는 중입니다.</p>'; if(P.st==='run')return `<p>${esc(P.T.opp.name)}와(과) 경기 중입니다.</p>`;
  if(P.st==='err')return `<div class="note bad">${esc(P.msg)}</div>`;
  const g=P.g, T=P.T, R=P.R, L=l5Line(g), res=g.sa>g.sb?'승리':g.sa<g.sb?'패배':'무승부';
  const ls=L?`<div class="tw"><table class="ls"><thead><tr><th></th>${Array.from({length:L.n},(_,j)=>`<th>${j+1}</th>`).join('')}<th class="key">R</th><th>H</th><th>E</th></tr></thead><tbody>${[[L.na,L.a,L.ra,'me'],[L.nb,L.b,L.rb,'']].map(([n,v,r,c])=>`<tr class="${c}"><td>${esc(n)}</td>${v.map(x=>`<td>${x==null?'X':x}</td>`).join('')}<td class="key">${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>`:'';
  const top=k=>((g.stats&&g.stats.bat)||[]).filter(x=>x.k===k&&(x.h>=2||x.hr||x.rbi>=2)).slice(0,4).map(x=>`${esc(x.name)} ${x.ab}타수 ${x.h}안타${x.hr?` ${x.hr}홈런`:''}${x.rbi?` ${x.rbi}타점`:''}`).join(' · ');
  const hl=(g.hl||[]).slice(0,12).map(h=>`<li><b>${h.inn|0}회${esc(h.half||'')}</b> ${esc(h.team||'')} — ${esc((h.plays||[]).join(', '))} <small>${esc(h.score||'')}</small></li>`).join('');
  const dl=R?`<div class="l5-dl"><b class="num ${R.d>0?'good':R.d<0?'bad':''}">${l5Sgn(R.d)}</b><span>내 점수 <b class="num">${R.score}</b>${R.rank?` · 이번 주 ${R.rank}위`:''}${R.f<1?' · 같은 상대 반복(1/5)':''}</span><small>상대 ${l5Sgn(R.dopp)} → ${R.opp_score}</small></div>`:`<div class="note bad">${esc(P.msg||'결과를 서버에 올리지 못했습니다.')}</div>`;
  return `<div class="l5-score"><span>${esc(L?L.na:'')}</span><b class="num">${g.sa} : ${g.sb}</b><span>${esc(L?L.nb:T.opp.name)}</span><em class="${g.sa>g.sb?'good':g.sa<g.sb?'bad':''}">${res}${g.inn>9?` · ${g.inn}회`:''}</em></div>${dl}${ls}
    ${g.mvp&&g.mvp.txt?`<p class="l5-cap">수훈 선수 <b>${esc(g.mvp.name)}</b> ${esc(g.mvp.txt)}</p>`:''}${top('A')?`<p class="l5-cap">우리 타선: ${top('A')}</p>`:''}${top('B')?`<p class="l5-cap">상대 타선: ${top('B')}</p>`:''}
    ${hl?`<details class="l5-hl" open><summary>하이라이트 (득점 장면)</summary><ol>${hl}</ol></details>`:''}
    <div class="btns"><button type="button" class="btn" data-a="l5Go" data-v="${esc(T.opp.pub)}" ${L5.busy?'disabled':''}>한 번 더</button><button type="button" class="btn" data-a="l5View" data-v="${esc(T.opp.pub)}">상대 덱 보기</button><button type="button" class="btn" data-a="l5Close">닫기</button></div>`; }
/* ---- 주간 순위 ---- */
function l5RankPage(){ l5LoadBoard(); l5LoadMe(); const B=L5.board, M=L5.me;
  if(!B)return [l5Card('주간 순위',L5.boardSt==='err'?`<div class="note bad">${esc(L5.boardMsg||'순위를 받지 못했습니다.')}</div><div class="btns"><button type="button" class="btn" data-a="l5Reload">다시 받기</button></div>`:'<p>순위를 받는 중입니다.</p>')];
  const rows=B.top.length?`<div class="l5-list l5-top">${B.top.map(r=>l5Row(r,{rank:r.rank,big:r.rank<=3,me:M&&M.pub===r.pub})).join('')}</div>`:'<p>이번 주에는 아직 도전한 덱이 없습니다. 첫 도전으로 1위에 올라 보세요.</p>';
  const mine=M&&M.deck?`<div class="l5-mine"><span>내 순위</span><b class="num">${M.rank?M.rank+'위':'순위 밖'}</b><span>점수 <b class="num">${M.score|0}</b> · 이번 주 ${l5WL(M.week_rec.w,M.week_rec.l,M.week_rec.t)}</span>${M.rank?'':'<small>이번 주 도전 1회부터 순위에 오릅니다.</small>'}</div>`:'';
  const head=`<p class="l5-week">${esc(B.label)} · 마감까지 <b>${l5Left(B.ends)}</b> · 순위에 오른 덱 <b class="num">${B.n|0}</b> / 등록 덱 <b class="num">${B.decks|0}</b></p>`;
  const ch=B.champ?`<button type="button" class="l5-champ" data-a="l5Snap" data-v="${B.champ.week}:${B.champ.rank||1}" title="우승 당시 덱 보기"><span>지난주 우승</span>${l5Club(B.champ.club,24)}<b>${esc(B.champ.name)}</b><span>${esc(B.champ.nickname||'')} · ${B.champ.score}점 · ${l5WL(B.champ.w,B.champ.l,B.champ.t)}</span></button>`:'';
  return [l5Card('이번 주 상위 10',head+mine+rows,'월요일 0시부터 일요일 23시 59분(한국 시간)까지 한 주입니다. 이번 주에 한 번 이상 도전한 덱만 순위에 오릅니다. 주가 끝나면 1위가 주간 우승으로 남고, 모든 점수가 1000점 쪽으로 절반 돌아갑니다.')+(ch?l5Card('지난주',ch):'')]; }
/* ---- 우승 기록 ---- */
function l5HistPage(){ l5LoadHist(); const H=L5.hist;
  if(!H)return [l5Card('우승 기록',L5.histSt==='err'?`<div class="note bad">${esc(L5.histMsg||'기록을 받지 못했습니다.')}</div>`:'<p>기록을 받는 중입니다.</p>')];
  const wk=L5.wkSel!=null?L5.wk[L5.wkSel]:null;
  const t=H.champs.length?`<div class="ui-scroll" role="region" aria-label="주간 우승 기록" tabindex="0"><table class="tbl l5-ht"><thead><tr><th>주</th><th>덱</th><th>단장</th><th class="num">점수</th><th>성적</th><th></th></tr></thead><tbody>${H.champs.map(c=>`<tr class="${L5.wkSel===c.week?'on':''}"><td><button type="button" class="btn dense" data-a="l5Week" data-v="${c.week}">${esc(c.label)}</button></td><td>${l5Club(c.club,20)} ${esc(c.name||'')}</td><td>${esc(c.nickname||'')}</td><td class="num">${c.score|0}</td><td>${l5WL(c.w,c.l,c.t)}</td><td><button type="button" class="btn dense" data-a="l5Snap" data-v="${c.week}:1">덱</button></td></tr>`).join('')}</tbody></table></div>`:'<p>아직 끝난 주가 없습니다. 첫 주간 우승의 주인공이 되어 보세요.</p>';
  const w=wk?wk.st==='ok'?`<div class="l5-list">${wk.top.map(r=>`<button type="button" class="l5-row" data-a="l5Snap" data-v="${r.week}:${r.rank}"><b class="l5-rk num">${r.rank}</b>${l5Club(r.club,22)}<span class="l5-nm"><b>${esc(r.name||'')}</b><span class="l5-sub">${esc(r.nickname||'')} · ${l5WL(r.w,r.l,r.t)}</span></span><b class="l5-sc num">${r.score|0}</b></button>`).join('')}</div>`:wk.st==='err'?`<div class="note bad">${esc(wk.msg||'주간 순위를 받지 못했습니다.')}</div><button type="button" class="btn" data-a="l5Week" data-v="${L5.wkSel}">다시 받기</button>`:'<p>받는 중입니다.</p>':'<p class="l5-cap">주를 누르면 그 주 상위 10을 봅니다.</p>';
  return [l5Card('주간 우승',t,'주가 끝날 때 1위 덱이 우승으로 남습니다. 덱 단추는 그 주 마감 때의 덱을 보여 줍니다.'),l5Card(wk?`${esc(wk.label||'')} 상위 10`:'주간 상위 10',w)]; }
/* ---- public deck page (in place) ---- */
function l5DeckPage(pub){ const C=l5C(); l5LoadDeck(pub); l5LoadMe(); const D=L5.dk[pub], M=L5.me, back=`<button type="button" class="btn" data-a="l5Back">← 돌아가기</button>`;
  if(!D||D.st==='loading')return [l5Card('덱 보기',`<div class="btns">${back}</div><p>덱을 받는 중입니다.</p>`)];
  if(D.st!=='ok')return [l5Card('덱 보기',`<div class="btns">${back}</div><div class="note bad">${esc(D.msg)}</div>`)];
  const mine=M&&M.pub===pub, e=D.e, P=new Map(e.P.map(p=>[p.id,p]));
  const head=`<div class="btns">${back}<button type="button" class="btn" data-a="l5Share" data-v="${esc(pub)}">공유 링크 복사</button></div>
    <div class="l5-me">${l5Club(D.club,40)}<div><b class="l5-big">${esc(D.name)}</b> <span class="l5-sub">${esc(D.nickname||'')}</span><p class="l5-cap">${esc(D.desc||'소개 없음')}</p><div class="l5-tags">${l5Tags(D.tags)}</div></div></div>
    <div class="l5-stats"><div><span>점수</span><b class="num">${D.score|0}</b></div><div><span>이번 주</span><b>${D.rank?D.rank+'위':'순위 밖'}</b></div><div><span>최고 순위</span><b>${D.best_rank?D.best_rank+'위':'-'}</b></div><div><span>주간 우승</span><b class="num">${D.titles|0}회</b></div></div>`;
  const myTops=!mine&&M&&M.tops?M.tops:null;
  const ana=`<div class="l5-ana">${l5Radar(D.tops,myTops)}${l5Axes(D.tops,myTops)}</div>${myTops?'<p class="l5-cap">점선은 내 덱입니다.</p>':''}<p class="l5-scout">${esc(D.scout||'')}</p>
    <p class="l5-val">${D.value&&D.value.text?esc(D.value.text):'연봉 정보 없음'}${D.value&&D.value.tag?' <span class="l5-tag">가성비 덱</span>':''}</p>`;
  const ace=(a,k)=>a?`<div class="l5-ace"><span>${k==='b'?'간판 타자':'간판 투수'}</span><b>${esc(a.name)}</b><small>${esc(k==='p'?'투수':(CUP_POSK[a.pos]||a.pos||''))} · 능력 ${P.get(a.id)?cupPOvr(P.get(a.id)):'-'}</small><em>${k==='b'?(a.ab?`래더 ${a.avg!=null?a.avg.toFixed(3).replace(/^0/,''):'-'} · ${a.hr}홈런 (${a.ab}타수)`:'래더 기록 없음'):(a.ip?`래더 ERA ${a.era!=null?a.era.toFixed(2):'-'} · ${a.so}탈삼진 (${a.ip}이닝)`:'래더 기록 없음')}</em></div>`:'';
  const rc=(D.recent||[]).map(r=>`<i class="l5-dot l5-r${r}" title="${r==='W'?'승':r==='L'?'패':'무'}"></i>`).join('')||'<span class="l5-cap">경기 없음</span>';
  const real=`<div class="l5-stats"><div><span>이번 주</span><b>${l5WL(D.week.w,D.week.l,D.week.t)}</b></div><div><span>통산</span><b>${l5WL(D.career.w,D.career.l,D.career.t)}</b></div><div><span>상위 10위 상대</span><b>${l5WL(D.vs_top.w,D.vs_top.l,D.vs_top.t)}</b></div><div><span>최대 연승</span><b class="num">${D.best_streak|0}</b></div><div><span>역전승</span><b class="num">${D.comeback|0}</b></div></div><div class="l5-dots" aria-label="최근 10경기(왼쪽이 최근)">${rc}</div>`;
  const vs=mine?'<p class="l5-cap">내 덱입니다.</p>':M&&M.deck?(()=>{ const ex=C.l5Expect(M.score,D.score), w=C.l5Delta(M.score,D.score,1,0).a, l=C.l5Delta(M.score,D.score,0,0).a; return `<div class="l5-vs"><div><span>예상 승률</span><b class="num">${Math.round(ex*100)}%</b></div><div><span>이기면</span><b class="num good">${l5Sgn(w)}</b></div><div><span>지면</span><b class="num bad">${l5Sgn(l)}</b></div></div><div class="btns"><button type="button" class="btn primary" data-a="l5Go" data-v="${esc(pub)}" ${L5.busy?'disabled':''}>이 덱과 붙기</button></div>`; })():'<p class="l5-cap">내 덱을 등록하면 이 덱에 도전할 수 있습니다.</p>';
  const src=D.src||{}, srcH=`<p>${src.diff?`난이도 <b>${({easy:'쉬움',norm:'보통',hard:'어려움'})[src.diff]}</b> · `:''}마친 시즌 <b class="num">${src.seasons|0}</b> · ${src.year|0}년 로스터 · ${src.rs?'로스터 파일로 시작한 저장':'기본 로스터로 시작한 저장'} · 에디터 사용 안 함</p><p class="l5-cap">에디터를 쓴 저장은 래더에 등록할 수 없습니다.</p>`;
  const row=(p,lab)=>p?`<div class="ulp"><span class="ulp-l">${esc(lab)}</span><b class="ulp-n">${esc(p.name)}${p.tw?' <span class="ul-k">이도류</span>':''}</b><span class="dk-o num">${cupPOvr(p)}</span><span class="ulp-s">${p.age?`${p.age|0}세 · `:''}${p.isP?`${esc(p.th||'우')}투`:`${esc(p.bt||'우')}타`}${p.sal!=null?` · ${l5C().cupWon(p.sal)}`:''}</span></div>`:'';
  const sec=(t,rows)=>rows.length?`<p class="dk-t">${t} <small>${rows.length}</small></p><div class="ulps">${rows.join('')}</div>`:'';
  const roster=sec('타순',(e.ln||[]).map(([id,pos],i)=>row(P.get(id),`${i+1} ${CUP_POSK[pos]||pos}`)).filter(Boolean))+sec('선발',(e.rot||[]).map((id,i)=>row(P.get(id),`선발${i+1}`)).filter(Boolean))+sec('불펜',(e.pen||[]).map((id,i)=>row(P.get(id),cupPenRole(e,id,i))).filter(Boolean))+sec('벤치',(e.bn||[]).map(id=>{ const q=P.get(id); return q?row(q,CUP_POSK[q.pos]||q.pos||'벤치'):''; }).filter(Boolean));
  const rep=mine?'':`<div class="l5-rep"><select class="ui-ctl" data-l5in="why" aria-label="신고 이유">${L5_REPORT.map(([k,n])=>`<option value="${k}" ${L5.why===k?'selected':''}>${n}</option>`).join('')}</select><button type="button" class="btn" data-a="l5Report" data-v="${esc(pub)}" ${ulNet().signedIn()?'':'disabled'}>의심 덱 신고</button></div>`;
  return [l5Note()+l5Card('덱 보기',head)+l5Card('덱 전력 분석',ana,`6축은 래더에 등록된 덱 ${D.decks|0}개 중 백분위입니다. 타격=컨택·선구, 장타=파워, 수비=포수~우익수 수비, 주루=주력, 선발=상위 5명, 불펜=상위 5명. 가성비는 1군 연봉 합계가 샐러리캡의 85% 이하이면서 덱 전력이 상위 25% 안일 때 붙습니다.`)+l5Card('간판선수',ace(D.aces&&D.aces.b,'b')+ace(D.aces&&D.aces.p,'p'),'덱에서 능력이 가장 높은 타자·투수와 그 선수의 래더 경기 기록입니다.'),
    l5Card('실전 성적',real,'도전·방어 경기를 모두 셉니다. 최근 10경기는 왼쪽이 가장 최근입니다.')+l5Card('나와 붙으면',vs,'예상 승률은 두 점수로 계산한 Elo 기대 승률입니다. 점수 변동은 같은 상대와 24시간 안 세 번째 경기부터 1/5로 줄어듭니다.')+l5Card('덱 출처',srcH+rep,'신고는 관리자만 봅니다. 신고한 사람은 공개되지 않습니다.'),
    l5Card(`명단 <small>${esc(e.mgr&&e.mgr.name?'감독 '+e.mgr.name:'')}</small>`,`<p class="l5-cap">작전: ${esc((D.plan||[]).join(' · ')||'감독 성향 그대로')}</p><div class="l5-ros nolink">${roster}</div>`,'','l5-roster')]; }
function l5SnapPage(){ const S=L5.vsnap, back=`<button type="button" class="btn" data-a="l5Back">← 돌아가기</button>`;
  if(!S||S.st!=='ok')return [l5Card('그 주의 덱',`<div class="btns">${back}</div><p>${S&&S.st==='err'?'덱을 받지 못했습니다.':'받는 중입니다.'}</p>`)];
  const e=S.e, P=new Map(e.P.map(p=>[p.id,p])), row=(p,lab)=>p?`<div class="ulp"><span class="ulp-l">${esc(lab)}</span><b class="ulp-n">${esc(p.name)}</b><span class="dk-o num">${cupPOvr(p)}</span></div>`:'';
  const bench=(e.bn||[]).map(id=>{const q=P.get(id);return q?row(q,CUP_POSK[q.pos]||q.pos||'벤치'):'';}).join('');
  return [l5Card(`${esc(S.label)} ${S.rank}위 덱`,`<div class="btns">${back}${S.pub?`<button type="button" class="btn" data-a="l5View" data-v="${esc(S.pub)}">지금 덱 보기</button>`:''}</div><div class="l5-me">${l5Club(S.club,34)}<div><b class="l5-big">${esc(S.name)}</b> <span class="l5-sub">${esc(S.nickname||'')}</span><p class="l5-cap">${esc(S.desc||'')} · ${S.score}점 · ${l5WL(S.w,S.l,S.t)}</p></div></div><p class="l5-cap">작전: ${esc((S.plan||[]).join(' · ')||'감독 성향 그대로')}</p>`),
    l5Card('그 주 명단',`<div class="ulps nolink">${(e.ln||[]).map(([id,pos],i)=>row(P.get(id),`${i+1} ${CUP_POSK[pos]||pos}`)).join('')}${(e.rot||[]).map((id,i)=>row(P.get(id),`선발${i+1}`)).join('')}${(e.pen||[]).map((id,i)=>row(P.get(id),cupPenRole(e,id,i))).join('')}</div>${bench?`<p class="dk-t">벤치</p><div class="ulps nolink">${bench}</div>`:''}`)]; }
/* ---- screen ---- */
function l5Hash(){ const m=String(location.hash||'').match(/^#l5=(d[0-9a-f]{12})$/); if(!m)return false; L5.view=m[1]; L5.vsnap=null; try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} return true; }
function l5View(){ if(!G)return ''; l5Hash(); const pg=l5Page();
  let cols=L5.vsnap?l5SnapPage():L5.view?l5DeckPage(L5.view):pg==='mine'?l5MinePage():pg==='ch'?l5ChPage():pg==='rank'?l5RankPage():l5HistPage();
  if((pg==='mine'||pg==='rank')&&!L5.view&&cols.length&&typeof ulNickNudge==='function'){ const nk=ulNickNudge(); if(nk)cols[0]=nk+cols[0]; }
  const top=fmOn()?'':subTabs('uld'), body=cols.map(c=>`<div class="setc">${c||''}</div>`).join('');
  return `${top}<div class="setx panel-flow ws-own ulx l5x l5-p-${L5.view?'deck':pg}">${body}</div>`; }
async function l5Register(){ const C=l5C(); if(L5.busy)return; const ed=ulEditedHard(); if(ed){ L5.msg=ed; L5.bad=true; return l5Done(); }
  L5.pv=null; const P=l5Preview(); if(!P.x||P.err){ L5.msg=P.err||'덱을 만들 수 없습니다.'; L5.bad=true; return l5Done(); }
  if(!P.cap.ok){ L5.msg=`1군 연봉 합계가 샐러리캡보다 ${l5C().cupWon(P.cap.over)} 많습니다.`; L5.bad=true; return l5Done(); }
  L5.busy=true; L5.msg='덱을 올리는 중입니다.'; L5.bad=false; l5Done();
  try{ if(!await ulV1Player()){ L5.msg='래더 서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'; L5.bad=true; return; }
    const r=await ulV1Call(()=>ulNet().putDeck(P.x,0,cupWid(),{man:1,l5:1}));
    if(r.ok&&r.data&&r.data.ok){ const U=uld(); if(U){ U.l5name=P.x.name; U.l5desc=L5.desc; } L5.msg='덱을 등록했습니다. 이제 누구나 이 덱에 도전할 수 있습니다.'; L5.bad=false; l5Reset(); }
    else { L5.msg=l5Err(r,'덱을 등록하지 못했습니다.'); L5.bad=true; } }
  finally{ L5.busy=false; l5Done(); } }
async function l5Challenge(pub){ const C=l5C(); if(L5.busy)return; L5.view=null; L5.vsnap=null; ulGo('ch'); L5.busy=true; L5.msg=''; L5.play={st:'ticket'}; l5Done();
  try{ if(!await ulV1Player()){ L5.play={st:'err',msg:'래더 서버에 연결하지 못했습니다.'}; return; }
    const r=await ulV1Call(()=>ulNet().l5Challenge(pub)); if(!l5Ok(r)){ L5.play={st:'err',msg:l5Err(r,'도전권을 받지 못했습니다.')}; return; }
    const T=r.data; L5.play={st:'run',T}; l5Done(); await new Promise(res=>setTimeout(res,40));
    let x=null; try{ x=l5Play(T.mine,T.e,{seed:T.seed}); }catch(e){ console.error(e); x=null; }
    if(!x||!x.ok){ L5.play={st:'err',msg:'경기를 진행하지 못했습니다. 게임을 새로 고친 뒤 다시 시도해 주세요.'}; return; }
    const g=x.game, Ln=l5Line(g), body={ticket:T.ticket,sa:g.sa,sb:g.sb,inn:g.inn,la:Ln?Ln.a:null,lb:Ln?Ln.b:null,eng:typeof teleVer==='function'?String(teleVer()).slice(0,40):'',box:l5Box(g)};
    let rr=await ulV1Call(()=>ulNet().l5Result(body));
    if(!rr.ok&&rr.status===429&&rr.data&&rr.data.error==='too_fast'){ await new Promise(res=>setTimeout(res,Math.min(11e3,(rr.data.wait|0)+300))); rr=await ulV1Call(()=>ulNet().l5Result(body)); }
    L5.play={st:'done',T,g,R:l5Ok(rr)?rr.data:null,msg:l5Ok(rr)?'':l5Err(rr,'결과를 서버에 올리지 못했습니다.')};
    L5.tok++; Object.assign(L5,{meSt:'',boardSt:'',recSt:''}); delete L5.dk[pub]; }
  finally{ L5.busy=false; l5Done(); } }
Object.assign(A,{
  l5View(v){ if(!v)return; L5.view=String(v); L5.vsnap=null; render(); try{ document.querySelector('.l5x')?.scrollTo?.(0,0); }catch(e){} },
  l5Back(){ L5.view=null; L5.vsnap=null; render(); },
  l5Reg(){ return l5Register(); },
  l5Go(v){ return l5Challenge(String(v||'')); },
  l5Close(){ L5.play=null; render(); },
  l5More(){ L5.skip++; L5.recSt=''; render(); },
  l5Reload(){ l5Reset(); render(); },
  l5Find(v){ const q=String(v||'').trim().slice(0,20), seq=(L5.srSeq||0)+1; L5.srSeq=seq; L5.q=q; L5.srMsg=''; if(!q){ L5.sr=null; L5.srSt=''; return render(); } L5.srSt='loading'; render();
    const fail=r=>{ if(seq!==L5.srSeq)return; L5.sr=null; L5.srSt='err'; L5.srMsg=l5Err(r,'검색 결과를 받지 못했습니다.'); };
    return ulNet().l5Search(q).then(r=>{ if(seq!==L5.srSeq)return; if(!l5Ok(r))return fail(r); L5.sr=r.data.decks; L5.srSt='ok'; },()=>fail(null)).finally(()=>{ if(seq===L5.srSeq)l5Done(); }); },
  l5Week(v){ const w=+v; L5.wkSel=w; if(!L5.wk[w]||L5.wk[w].st==='err'){ L5.wk[w]={st:'loading'}; ulNet().l5Hist(w).then(r=>{ L5.wk[w]=l5Ok(r)?Object.assign({st:'ok'},r.data):{st:'err',msg:l5Err(r,'주간 순위를 받지 못했습니다.')}; },()=>{ L5.wk[w]={st:'err'}; }).finally(l5Done); } render(); },
  l5Snap(v){ const [w,k]=String(v).split(':').map(Number), pending={st:'loading'}; L5.vsnap=pending; render(); let applied=false;
    const set=x=>{if(L5.vsnap===pending){L5.vsnap=x; applied=true;}};
    return ulNet().l5Snap(w,k).then(r=>set(l5Ok(r)?Object.assign({st:'ok'},r.data):{st:'err'}),()=>set({st:'err'})).finally(()=>{if(applied)l5Done();}); },
  l5Share(v){ const u=location.origin+location.pathname+'#l5='+String(v||''); const ok=()=>{ L5.msg='공유 링크를 복사했습니다. 받은 사람이 게임에서 열면 이 덱 화면이 열립니다.'; L5.bad=false; l5Done(); };
    try{ navigator.clipboard.writeText(u).then(ok,()=>{ L5.msg='링크: '+u; L5.bad=false; l5Done(); }); }catch(e){ L5.msg='링크: '+u; l5Done(); } },
  async l5Report(v){ const why=(L5_REPORT.find(x=>x[0]===L5.why)||L5_REPORT[0])[1]; const r=await ulV1Call(()=>ulNet().l5Report(String(v||''),why)); L5.msg=l5Ok(r)?'신고를 접수했습니다. 관리자가 확인합니다.':l5Err(r,'신고를 보내지 못했습니다.'); L5.bad=!l5Ok(r); l5Done(); },
});
/* text fields and the report reason keep their value without a redraw; the search form submits without leaving the page */
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{ const t=e.target, k=t&&t.dataset&&t.dataset.l5in; if(!k)return; if(k==='name'){ L5.name=String(t.value||'').slice(0,20); L5.pv=null; } else if(k==='desc'){ L5.desc=String(t.value||'').slice(0,60); L5.descTouched=true; } });
  document.addEventListener('change',e=>{ const t=e.target; if(t&&t.dataset&&t.dataset.l5in==='why')L5.why=String(t.value||'edit'); });
  document.addEventListener('submit',e=>{ const f=e.target; if(!f||!f.classList||!f.classList.contains('l5-sf'))return; e.preventDefault(); A.l5Find(f.q?f.q.value:''); });
}
try{ window.addEventListener('hashchange',()=>{ if(G&&l5Hash()){ try{ A.go('uld:ch'); }catch(e){ render(); } } }); }catch(e){}
/* a share link opened on a fresh page: wait until a save is loaded (title screen closed), then open the deck once */
try{ if(/^#l5=d[0-9a-f]{12}$/.test(String(location.hash||''))){ const t=setInterval(()=>{ if(!/^#l5=/.test(String(location.hash||''))){ clearInterval(t); return; } if(typeof G!=='undefined'&&G&&!UI.title&&l5Hash()){ clearInterval(t); try{ A.go('uld:ch'); }catch(e){ render(); } } },1500); } }catch(e){}
