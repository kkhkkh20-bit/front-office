/* ---------- 해외 리그 > 세계 선수(세계척도 P2·P3 11-19): 해외 구단 주목 선수 · 스카우트 지식 · 관찰 기록 ----------
   엔진: 35e_world_players(G.wps), 35f_world_scout(지식·추정·추천). 화면은 읽기만 한다(관찰 등록은 기존 ovwT). */
/* Public identity and records are independent of scouting knowledge. Only ability estimates are gated. */
function ovPublicRows(){const M=new Map();for(const e of [...(G.wps?.L||[]),...(typeof ovrAll==='function'?ovrAll():[])])if(e&&!e.ret&&!e.out)M.set(String(e.i),e);return [...M.values()];}
function ovPublicView(e,K){if(ovgmJob())return ovgmScoutView(e);K=K??wkKnowE(G.user,e);const keys=e.P?['stf','ctl','sta']:['con','pow','eye','spd','def'];if(!keys.every(k=>Number.isFinite(e.r?.[k])))return {K,s:'stat'};const v=wkView(G.user,e,K);return v.s==='hide'?{K,s:'stat'}:v;}
const WPS_TAB=[['MLB',lgName('MLB',1)],['AAA','트리플A'],['NPB',lgName('NPB',1)],['CPBL',lgName('CPBL',1)],['LMB','멕시코']];
const wpsPos=e=>e.P?(e.ro==='SP'?'선발':'불펜'):POSK[e.ps]||'';
/* 40-man status pill (owner 12-02): 26인·40인·마이너·DFA·방출, explanation in the title */
const r40PillH=s=>s?`<span class="pill r40-st ${s.cls||''}" data-r40="${s.k}" title="${esc(s.t)}">${esc(s.l)}</span>`:'';
const r40StH=e=>{ try{ return r40PillH(r40Status(e)); }catch(x){ return ''; } };
const R40_HELP='빅리그 구단은 26인 현역 명단(9월 28인)과 40인 명단을 둡니다. 40인 명단 선수만 빅리그에 오를 수 있고, 40인 명단 선수를 트리플A로 내리면 마이너 옵션 1년을 씁니다(3년까지). 옵션을 다 쓴 선수나 정원을 넘긴 선수는 양도 지명(DFA)되어 7일 웨이버를 거치고, 다른 구단이 데려가지 않으면 마이너 이관 또는 방출됩니다. 방출된 선수는 자유계약 선수라 영입 문의를 할 수 있습니다. 겨울에는 유망주를 40인 명단에 올려 보호합니다.';
function r40ClubH(lg,c){ try{ if(!G.ovr||!(lg==='MLB'||lg==='AAA'))return ''; const n=r40Count(c), a=r40Active(c).size, d=r40People().filter(e=>e.c===c&&e.dfa).length;
  return `<p class="small r40-club">40인 명단 <b>${n}/${R40.max}</b> · ${ovgmSeason('MLB')?ovgmLimits('MLB').active:26}인 현역 <b>${a}</b>${d?` · DFA <b>${d}명</b>`:''}${hiI(R40_HELP)}</p>`; }catch(x){ return ''; } }
const wpsFlagH=e=>r40StH(e)+wpsFlags(e).map(([l,c])=>`<span class="pill ${c}">${esc(l)}</span>`).join('');
function wpsLineH(e,l){ const lg=ovlKey(l.lvl||l.l||l.lg||e.lg),club=l.c!=null?ovlNm(lg,l.c):''; return `<tr${l.live?' class="live"':''}><td>${l.y}${l.live?' <span class="small muted">진행 중</span>':''}</td><td class="wps-lc">${esc(ovsLvlL(l.lvl||l.l))}${club?`<span class="small muted">${ovqTeamBtn(l.lvl||lg,l.c,club,l.y)}</span>`:''}</td><td class="wps-ln">${lineTxt(l,!!e.P)}</td></tr>`; }
const wpsHistT=(e,L)=>L.length?`<div class="tw"><table class="tbl wps-ht"><thead><tr><th>시즌</th><th>리그·구단</th><th>기록</th></tr></thead><tbody>${L.slice().reverse().map(l=>wpsLineH(e,l)).join('')}</tbody></table></div>`:'<p class="small muted">기록이 없습니다.</p>';
/* 추정 능력 칸: 지식이 모자라면 '기록만' */
function wpsEstH(v){ if(!v||v.s==='stat'||v.s==='hide'||!Number.isFinite(v.mid))return '<span class="wps-est muted" title="스카우트 지식이 45% 이상이어야 능력을 추정합니다">기록만</span>'; return `<span class="wps-est ${v.s}" title="${v.s==='tight'?'좁은 범위':'대략(범위가 넓음)'}"><b>${v.mid}</b><i>${v.lo}~${v.hi}</i></span>`; }
/* 심층 보고서(지식 70% 이상): 저장된 투타·도구와 번호로 구종만 읽는다. */
function wpsDeepH(e,v){if(!v||v.s!=='tight'||!e.r)return '';const p={id:e.i,isP:!!e.P,r:{...e.r},role:e.ro,pos:e.ps,th:e.th,bt:e.bt,velo:e.v,addP:e.ap?[...e.ap]:[]};let ar='';try{if(p.isP)ar=arsenal(p,p.r.stf).map(x=>x[0]).join('·');}catch(x){}const hand=p.th&&p.bt?`${p.th}투 ${p.bt}타`:'투타 정보 미확인';return `<p class="small">심층 보고서 · ${esc(hand)}${ar?` · 구종 ${esc(ar)}`:''}</p>`;}
function wpsRowH(e,v,K){ const L=wpsLines(e), last=L[L.length-1], w=(G.ovw||[]).find(x=>String(x.id)===String(e.i)), on=!!w;
  const sum=`<summary><span class="wps-nm"><button class="lnk wps-player-link" data-a="ovlPlayer" data-v="${esc(String(e.i))}">${esc(e.n)}</button><i><span title="생년월일 ${bdText(e)}">${e.a}세</span> · ${esc(wpsPos(e))} · ${esc(e.na||'')}</i></span><span class="wps-fl">${wpsFlagH(e)}</span><span class="wps-last small">${last?`${last.y}${last.live?'(진행)':''} ${lineTxt(last,!!e.P)}`:''}</span>${wpsEstH(v)}</summary>`;
  if(v.og){
    const note=v.model?'파악도 '+v.K+'% · 선수 이름을 눌러 스카우트 보고와 구단 업무를 확인하세요.':'공개 기록만 확인할 수 있습니다.';
    return `<details class="wp" data-k="wp_${e.i}"${UI.open?.['wp_'+e.i]?' open':''}>${sum}<div class="wp-b"><p class="small">${esc(wpsCtTxt(e,v.K))} · ${note}</p>${wpsHistT(e,L)}</div></details>`;
  }
  const ai=v.s==='stat'?'':` · 같은 수준으로 파악한 다른 국내 리그 구단 ${wkClubs(e)}곳`;
  const why=v.s==='stat'?'아직 능력을 추정할 수 없습니다. 해외망을 확장하거나 스카우트를 파견하세요.':`예상 능력 ${v.mid}(범위 ${v.lo}~${v.hi})${v.k?` · 관찰 파악도 ${v.k}%`:''}`;
  const btn=G.unemp?'':`<button class="tc-i ovq-b${on?' on':''}" data-a="ovwT" data-v="${esc(String(e.i))}" aria-pressed="${on}">${on?'관찰 해제':'관찰 등록'}</button>`;
  return `<details class="wp" data-k="wp_${e.i}"${UI.open&&UI.open['wp_'+e.i]?' open':''}>${sum}<div class="wp-b"><p class="small">${esc(wpsCtTxt(e,K))} · ${esc(why)}${ai}</p>${wpsDeepH(e,v)}${wpsHistT(e,L)}<div class="ovq-row">${btn}<span class="small muted">관찰 기록은 해마다 남습니다. 오래 관찰할수록 추정 범위가 좁아집니다.</span></div></div></details>`; }
function wpsKnowCard(lg,S){ const K=S[lg].K, cls=K>=WK.tight?'good':K>=WK.rough?'acc':K>=25?'warn':'bad';
  const lvl=K>=WK.tight?'좁은 범위로 능력 추정':K>=WK.rough?'대략적인 능력 추정(범위가 넓음)':'기록·나이·계약만';
  const ev=((G.wps&&G.wps.ev)||[]).filter(x=>{ const e=wpsGet(x.id); return x.t.includes(OVL_LBL[lg])||x.t.includes(lg)||e&&e.lg===lg; /* lg: old saves' event text holds the key-style name */ }).slice(0,5);
  const j=ovgmJob();
  if(j){
    const own=ovgmKnowledge(lg,j.c,j),sc=ovgmCoach(j.lg,j.c,'sc');
    return csec(esc(ovlNm(j.lg,j.c))+' 스카우트 보고',
      `<div class="wps-k"><b class="${cls}">${K}%</b><span class="bar"><i style="width:${K}%"></i></span></div>
      <p class="small">${esc(sc.n)} 스카우트 · 공개 주목 선수 ${S[lg].n}명</p>
      <div class="small keep">${K?'다른 구단의 선수 파악도입니다. '+(lg===j.lg?'우리 구단':'연계 구단')+' 선수는 '+own+'%까지 파악합니다.':'담당 리그와 연계 리그 밖에서는 공개 기록만 확인할 수 있습니다.'}</div>`+
      (ev.length?`<div class="eyebrow">최근 움직임</div><ul class="wps-ev small">${ev.map(x=>`<li>${x.y} ${esc(x.t)}</li>`).join('')}</ul>`:''));
  }
  const dig=G.unemp?'':`<label class="chk wps-dig"><input type="checkbox" data-a="wkDigT"${G.cfg&&G.cfg.wkDig===false?'':' checked'}> 해외 스카우트 주간 추천 받기<span class="small muted">(해외 파견 스카우트나 해외망 2단계 이상 지역이 있을 때)</span></label>`;
  return csec(`스카우트 지식${hiI('해외망, 파견 기간·스카우트 능력, 리그 인지도를 반영합니다. 이름·소속·기록은 공개되며, 지식이 낮으면 능력을 추정할 수 없습니다. 45%부터 넓은 범위, 70%부터 좁은 범위로 능력을 추정합니다. 다른 구단은 해외망 대신 스카우트진 수준을 반영합니다.')}`,
    `<div class="wps-k"><b class="${cls}">${K}%</b><span class="bar"><i style="width:${K}%"></i></span></div><p class="small">${esc(lvl)} · 공개 주목 선수 ${S[lg].n}명</p><ul class="wps-why small">${wkWhy(G.user,lg).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>${dig}`+
    (ev.length?`<div class="eyebrow">최근 움직임</div><ul class="wps-ev small">${ev.map(x=>`<li>${x.y} ${esc(x.t)}</li>`).join('')}</ul>`:''));
}
function wpsClubsH(lg,K){ const W=G.wps, n=OVL_C[lg].length, y=G.year, watched=new Set((ovgmJob()?[]:G.ovw||[]).map(w=>String(w.id))); let out='';
  for(let c=0;c<n;c++){ const L=W.L.filter(e=>e.lg===lg&&e.c===c), V=L.map(e=>({e,v:ovPublicView(e,K)})), vis=V.sort((a,b)=>(b.e.t==='s')-(a.e.t==='s')||b.e.a-a.e.a), hid=V.length-vis.length; if(!L.length)continue;
    const key=`wpc_${lg}_${c}`, hasW=L.some(e=>watched.has(String(e.i))), op=UI.open&&UI.open[key]!=null?UI.open[key]:hasW||c===0; let tr=null; try{ tr=ovlTeamRec(lg,c,y)||ovlTeamRec(lg,c,y-1); }catch(x){}
    out+=`<details class="ovl-d wpc" data-k="${key}"${op?' open':''}><summary><b>${ovqTeamBtn(lg,c,ovlNm(lg,c))}</b><span class="small muted">${lg==='AAA'?esc(ovlNick('MLB',c))+' 산하 · ':''}${tr?`${tr.w}승 ${tr.l}패 · `:''}주목 선수 ${vis.length}명${hasW?' · 관찰 중':''}</span></summary>${vis.length?vis.map(x=>wpsRowH(x.e,x.v,K)).join(''):'<p class="small muted wps-none">등록된 선수 기록이 없습니다.</p>'}</details>`; }
  return out; }
/* 관찰 기록: 관찰을 시작한 시즌부터 해마다 한 줄(은퇴·명단 제외 뒤에도 남는다) */
function wpsWatchView(){ const L=(G.ovw||[]).filter(w=>w.h||wpsGet(w.id)); const other=(G.ovw||[]).length-L.length;
  const card=w=>{ const e=wpsGet(w.id),former=!!(e&&(e.ret||e.out)); const K=e?wkKnowE(G.user,e):0, v=e?ovPublicView(e,K):null; const isP=e?!!e.P:!!(w.h&&w.h[0]&&w.h[0].outs!=null);
    const H=(w.h||[]).map(l=>Object.assign(wpsH(l,isP),{lg:l.lg})); if(e&&!former){ const cur=wpsLines(e).find(l=>l.live); if(cur&&!H.some(l=>l.y===cur.y))H.push(cur); }
    const nm=e?e.n:(w.nm||'선수'), sub=e?`${e.ret?e.ret+'년 은퇴 · ':e.out?'이전 소속 · ':''}${e.a}세 · ${wpsPos(e)} · ${OVL_LBL[e.lg]} ${ovlNm(e.lg,e.c)}`:'은퇴·명단 제외 선수';
    return `<div class="wpw"><div class="wpw-h"><span class="wps-nm">${e?`<button class="lnk wps-player-link" data-a="ovlPlayer" data-v="${esc(String(e.i))}">${esc(nm)}</button>`:`<b>${esc(nm)}</b>`}<i>${esc(sub)}</i></span>${e?`<span class="wps-fl">${wpsFlagH(e)}</span>${wpsEstH(v)}`:''}<button class="tc-i ovq-b on" data-a="ovwT" data-v="${esc(String(w.id))}">관찰 해제</button></div>
      <p class="small muted">${G.year>=w.y0?`${w.y0} 시즌부터 관찰`:'관찰 시작'} · 관찰 ${Math.max(0,Math.floor((G.day-w.since)/7))}주${former?' · 이전 소속의 보관 기록':e?' · '+esc(wpsCtTxt(e,K)):''}</p>${wpsHistT(e||{P:isP?1:0,lg:''},H)}</div>`; };
  return csec(`관찰 중인 세계 선수 ${L.length}명${hiI(`해외 관찰 명단(지금 최대 ${ovwMax()}명, 해외 스카우트망 투자 단계마다 +5명·최대 40명)에 올린 해외 구단 주목 선수입니다. 관찰을 시작한 시즌부터 해마다 기록을 한 줄씩 남깁니다. 국내 리그 출신 외국인·해외 후보군 관찰은 '주목 선수'·'국내 리그 출신' 탭에서 봅니다.`)}`,
    (L.length?`<div class="wpw-l">${L.map(card).join('')}</div>`:emptyState('관찰 중인 세계 선수가 없습니다. 선수 카드에서 관찰 등록을 누르세요.'))+(other?`<p class="small muted">이 밖에 해외 관찰 ${other}명(국내 리그 출신·후보군)</p>`:'')); }
function ovlWorldView(){ if(!G.wps||!G.wps.L)return csec('세계 선수','<p class="small muted">날짜를 진행하면 해외 주목 선수 명단을 불러옵니다.</p>');
  const j=ovgmJob();
  const S=Object.fromEntries(WPS_LGS.map(lg=>{const n=(G.wps.L||[]).filter(e=>e.lg===lg).length;return [lg,{K:j?ovgmKnowledge(lg,-1,j):wkKnow(G.user,lg),n,vis:n}];})), nW=(G.ovw||[]).filter(w=>w.h||wpsGet(w.id)).length;
  const lt=inTabs('wpsl',[...WPS_TAB.map(([k,l])=>[k,`${l} ${S[k].vis}`]),...(j?[]:[['watch',`관찰 ${nW}`]])],'MLB');
  if(lt.cur==='watch')return lt.bar+wpsWatchView();
  const lg=lt.cur, K=S[lg].K;
  const list=csec(`${OVL_LBL[lg]} 구단별 주목 선수${hiI(j?'주목 선수의 이름을 눌러 선수 정보와 가능한 거래를 확인하세요. 리그별 구단 화면에서 전체 선수단을 볼 수 있습니다.':'구단별 주목 선수 기록입니다. 전체 선수단은 리그별 → 구단·선수단에서 볼 수 있습니다. 매년 기록·나이와 은퇴·승격·이적을 반영합니다. 노장·부상 후 부진·부진 표시는 공개 기록과 부상 소식을 기준으로 합니다. 현재는 관찰만 가능하며 영입할 수 없습니다.')}`,`<div class="wpc-l">${wpsClubsH(lg,K)}</div>`);
  return lt.bar+list+`<div class="ovs-side">${wpsKnowCard(lg,S)}</div>`; } /* 작업 화면 두 칸(KBO 출신 탭과 같은 구조): 명단 · 지식 */
Object.assign(A,{
  ovlWorld(v){ UI.it=UI.it||{}; UI.it.ovlv='world'; if(v)UI.it.wpsl=String(v); closeSheets(); A.go('league:ovs'); },
  wkDigT(){ G.cfg=G.cfg||{}; G.cfg.wkDig=G.cfg.wkDig===false; save(); render(); }
});
