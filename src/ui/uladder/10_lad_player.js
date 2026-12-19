/* ===== Ladder player window (owner 12-19 "래더 선수 능력치 창이 커리어 선수 상세와 달라 어색하다").
   A name in any ladder deck (mine, a public deck, pre-game, a past game, the plan preview) opens the career player sheet itself:
   renderSheet0 draws UI.ladP through ladPlayerSheet -> playerFullscreenHeader + playerProfileOverview (35_full_player_profile.js), the same
   functions as a career player. The deck snapshot is turned into a read-only guest player (p.lad): team null, so the career-only parts
   (contract work, trade, compare, edit, scouting tabs, mood, storylines) stay out; the pfLad* parts below fill the few boxes whose career
   content comes from the career world.
   Disclosure: ratings are the deck's own (exactly what the ladder game uses, no scouting in the ladder). Potential follows the career rule
   for our own players (our scouts' estimate of the same player, if he is still in this world); other GMs' players show it as 미확인 like an
   unscouted club. Never writes G, no RNG. ===== */
/* deck behind a depth chart / roster key (09_lad6_ui.js keys) */
function l6DeckOf(k){ k=String(k||''); const M=L5.me;
  if(k==='me'||k==='my')return M&&M.e||null;
  if(k.startsWith('o:')){ const D=L5.dk&&L5.dk[k.slice(2)]; return D&&D.st==='ok'?D.e:null; }
  if(k==='pd')return typeof l6PdDeck==='function'?l6PdDeck():null;
  if(k==='ma'||k==='mb'){ const T=L6.m&&L6.m.T; return T?(k==='ma'?T.mine:T.e):null; }
  if(k==='ga'||k==='gb'){ const V=L6.gv&&L6.gv[L6.gvSel], d=V&&V.d; return d?(k==='ga'?d.a&&d.a.e:d.b&&d.b.e):null; }
  return null; }
function l6OwnKey(k){ k=String(k||''); const M=L5.me; if(k==='me'||k==='my'||k==='pd'||k==='ma')return true;
  if(k.startsWith('o:'))return !!(M&&M.pub&&M.pub===k.slice(2));
  if(k==='ga'||k==='gb'){ const V=L6.gv&&L6.gv[L6.gvSel], d=V&&V.d; return !!d&&(d.role==='a')===(k==='ga'); }
  return false; }
/* the deck role of a player: batting order and spot, rotation slot, bullpen role, bench */
function l6RoleOf(e,p){ const i=(e.ln||[]).findIndex(x=>x[0]===p.id); if(i>=0)return `${i+1}번 ${POSK[e.ln[i][1]]||e.ln[i][1]}`;
  const r=(e.rot||[]).indexOf(p.id); if(r>=0)return `${r+1}선발`; if((e.pen||[]).includes(p.id))return L6_ROLE[l6PenRoles(e).get(p.id)]||'불펜'; return p.isP?'투수':'벤치'; }
/* season line carried by the deck (p.st, added at registration from the career record) -> the career profile's season tiles */
function l6Tiles(p){ const s=p&&p.st; if(!s||!s.y)return null; const f3=v=>v==null?'-':Number(v).toFixed(3).replace(/^0/,''), w=v=>v==null?'-':Number(v).toFixed(1);
  return p.isP?[['ERA',s.era!=null?Number(s.era).toFixed(2):'-',1],['FIP',s.fip!=null?Number(s.fip).toFixed(2):'-',1],['WAR',w(s.war),1],['이닝',ipStr(s.outs|0)],['탈삼진',s.so|0],[s.sv?'세이브':s.hld?'홀드':'승',s.sv||s.hld||s.w||0]]
    :[['OPS',f3(s.ops),1],['wRC+',s.wrc!=null?Math.round(s.wrc):'-',1],['WAR',w(s.war),1],['타율',f3(s.avg)],['홈런',s.hr|0]]; }
/* deck snapshot player -> read-only guest player + exact report (same shape as leagueCurrentReport's exact report) */
function ladGuest(e,id,own){ const sp=((e&&e.P)||[]).find(p=>p.id===+id); if(!sp)return null;
  const q=JSON.parse(JSON.stringify(sp)); delete q.foreign; q.team=null; q.hist=[]; q.injHist=[]; q.aw=[]; q.story=[]; q.oh=[];
  q.lad={own:!!own,deck:e.name||'',role:l6RoleOf(e,sp)};
  try{ q.sty=playStyleRoll(q); }catch(x){ q.sty=[]; } /* traits the ladder game rolls for this snapshot (stored, so no world cache) */
  const tools=Object.entries(q.r||{}).map(([k,cur])=>({k,cur,fut:cur}));
  const rp={cur:Math.round(ovr(q)),ofp:null,sd:99,tools,exact:true,unseen:false,arch:'',role:null,conf:'미확인'};
  const cp=own&&G.players[q.id]; if(cp&&cp.name===q.name&&cp.team===G.user){ try{ q.img=cp.img||faceBust(faceSVG(cp)); }catch(x){} /* our own player still in this world: the career photo */ try{ const r=scoutReport(cp); if(r&&r.ofp!=null)Object.assign(rp,{ofp:r.ofp,sd:r.sd,conf:r.conf,who:r.who,role:r.role,risk:r.risk,arch:r.arch||''}); }catch(x){} }
  return {q,rp,tiles:l6Tiles(q)}; }
/* the sheet: same frame and functions as renderSheet0's career player (능력 tab) */
function ladPlayerSheet(){ const S=UI.ladP, e=S&&l6DeckOf(S.k), own=S&&l6OwnKey(S.k), G0=e&&ladGuest(e,S.id,own);
  if(!G0)return `<div class="scrim" data-a="closeSheet"><div class="sheet gut" data-stop="1" role="dialog" aria-label="선수 정보"><div class="sheet-head"><h2 class="sec">선수 정보</h2><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div><p>덱 정보를 다시 받는 중입니다.</p></div></div>`;
  const {q,rp,tiles}=G0, where=(own?'내 덱':'래더 덱')+' · '+(e.name||''), pal=e.club&&Array.isArray(e.club.pal)?e.club.pal:null, pst=pal&&pal[2]&&pal[3]?`--pt:${pal[2]};--pt2:${pal[3]}`:'';
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut psh pf-screen psh2 lad-ps" style="${esc(pst)}" role="dialog" aria-modal="true" aria-label="${esc(q.name)} 선수 정보" data-stop="1" data-lad="${own?'own':'opp'}">
   <div class="pf-topnav">${playerFullscreenHeader(q,rp,where,false)}<div class="seg ptabs"><button class="on" aria-pressed="true">능력</button></div></div>
   ${playerProfileOverview(q,rp,null,tiles,'')}</div></div>`; }
/* ---- guest parts of playerProfileOverview / playerFullscreenHeader (p.lad) ---- */
function pfLadIdentity(p,where){ const sb=!p.isP&&typeof subsOf==='function'?subsOf(p):[];
  return `<div class="eyebrow">${esc(where)} · ${uiCountry(p.nat||'한국')}</div><h2 class="sec">${p.no!=null?`<span class="pno">${esc(String(p.no))}</span>`:''}${esc(p.name)}</h2><p class="pinfo keep">${posLabel(p)}${sb.length?' · '+sb.map(k=>POSK[k]||k).join('·')+' 가능':''} · ${esc(p.age+'세')} · ${handFull(p)}</p>`; }
function pfLadCt(p,row){ return `<section class="card pf-fm-info pf-ctc"><h3>연봉</h3>${row('연봉',money(p.sal||0))}${row('덱 역할',esc(p.lad.role||'-'))}${row('기준','래더 덱 등록 때')}</section>`; }
function pfLadInfo(p,row){ return `<section class="card pf-fm-info pf-ident"><h3>신분</h3>${row('국적',uiCountry(p.nat||'한국'))}${row('투타',esc(handFull(p)))}${row('덱',esc(p.lad.deck||'-'))}</section>`; }
function pfLadState(p,traits){ return `<section class="card pr-readout pf-state">${traits}<header class="ui-bar"><h3>${navIco('act')}현재 상태</h3></header><div class="pf-status"><span class="pill">래더 등록 선수</span><span class="pill">${esc(p.lad.role||'')}</span></div><p class="small muted keep">래더 경기에서는 부상·피로 없이 모두 정상으로 뜁니다.</p></section>`; }
function pfLadReport(p,rp){ const row=(l,v)=>`<div class="pf-fact"><span>${l}</span><b>${v}</b></div>`, pos=!p.isP&&/번 /.test(p.lad.role||'')?String(p.lad.role).split(' ').slice(1).join(' '):'', k=pos?Object.keys(POSK).find(x=>POSK[x]===pos):null;
  let ab=null; try{ if(k)ab=Math.round(k==='DH'?offV(p):posScore(p,k)); }catch(x){}
  return `<section class="card pf-report"><header class="ui-bar"><h3>${navIco('file')}보고서</h3></header>${row('덱 역할',esc(p.lad.role||'-'))}${ab!=null?row('그 자리 능력',rchipG(ab,true)):''}${row('종합',rchipG(rp.cur,true))}${row('잠재력',rp.ofp!=null?esc(potTierP(rp,p).s):'미확인')}<p class="small muted keep">${p.lad.own?'잠재력은 우리 스카우트 평가입니다.':'다른 단장의 선수라 잠재력은 알 수 없습니다.'} 능력은 등록할 때의 덱 기준입니다.</p></section>`; }
function pfLadSeason(p){ const s=p.st, head=`<h3>${navIco('chart')}시즌 통계</h3>`; if(!s||!s.y)return head+'<p class="small muted keep">덱에 담긴 시즌 기록이 없습니다(12-19 이전에 등록한 덱).</p>';
  const f3=v=>v==null?'-':Number(v).toFixed(3).replace(/^0/,''), w=v=>v==null?'-':Number(v).toFixed(1);
  const C=p.isP?[['경기',s.g],['선발',s.gs],['이닝',ipStr(s.outs|0)],['ERA',s.era!=null?Number(s.era).toFixed(2):'-'],['FIP',s.fip!=null?Number(s.fip).toFixed(2):'-'],['승',s.w],['패',s.l],['세이브',s.sv],['홀드',s.hld],['탈삼진',s.so],['WAR',w(s.war)]]
    :[['경기',s.g],['타석',s.pa],['타율',f3(s.avg)],['OPS',f3(s.ops)],['홈런',s.hr],['타점',s.rbi],['도루',s.sb],['wRC+',s.wrc!=null?Math.round(s.wrc):'-'],['WAR',w(s.war)]];
  return head+`<div class="ui-scroll" role="region" aria-label="시즌 통계" tabindex="0"><table class="tbl"><thead><tr><th>시즌</th>${C.map(c=>`<th>${c[0]}</th>`).join('')}</tr></thead><tbody><tr><td>${s.y} ${s.f?'2군':'1군'}</td>${C.map(c=>`<td class="num">${c[1]==null?'-':c[1]}</td>`).join('')}</tr></tbody></table></div><p class="small muted keep">덱을 등록할 때의 커리어 시즌 기록입니다.</p>`; }
/* registration: each player's current career season line, display only (the ladder game never reads p.st).
   Numbers only, no account data; the public deck answer passes it through deck-public.js. */
function l6StSnap(x){ if(!x||!Array.isArray(x.P))return x; const r3=v=>Number.isFinite(v)?Math.round(v*1000)/1000:undefined;
  for(const q of x.P){ const p=G.players[q.id]; if(!p)continue; let h=null; try{ h=curLine(p); }catch(e){ h=null; } if(!h)continue;
    try{ const war=r3(wOf(h,p)); if(p.isP){ const R=pRate(h); q.st={y:h.y,g:h.g|0,gs:h.gs|0,outs:h.outs|0,era:h.outs?r3(R.era):undefined,fip:r3(fipOf(h)),w:h.w|0,l:h.l|0,sv:h.sv|0,hld:h.hld|0,so:h.so|0,war}; }
      else { const B=bRate(h); let wrc; try{ wrc=wrcPlus(h,h.y); }catch(e){} q.st={y:h.y,g:h.g|0,pa:h.pa|0,avg:h.pa?r3(B.avg):undefined,ops:h.pa?r3(B.ops):undefined,hr:h.hr|0,rbi:h.rbi|0,sb:h.sb|0,wrc:Number.isFinite(wrc)?Math.round(wrc):undefined,war}; }
      if(h.lvl==='퓨처스')q.st.f=1; for(const k in q.st)if(q.st[k]===undefined)delete q.st[k]; }catch(e){ delete q.st; } }
  return x; }
