/* ===== 12-16 staff management off: setting card, new-game option and the screen line (engine: 24n_staff_off) ===== */
const STAFF_OFF_HELP='끄면 모든 구단이 같은 평균 수준 감독·코치·프런트·의료진으로 운영됩니다. 영입·재계약 없이 구단 운영에 집중합니다. 성장·부상 회복은 그대로 진행됩니다.';
/* 게임 설정 › 경기·규칙 */
function staffOffCard(){ if(!G)return ''; const off=staffOff();
  return `<section class="card staff-off-card"><h2 class="sec">스태프 운영 ${hiI(STAFF_OFF_HELP+' 스카우트·전력분석원은 이 설정과 관계없이 직접 운영합니다.')}</h2><div class="chips">${[['0','켜짐'],['1','끔']].map(([v,l])=>`<button data-a="staffOffSet" data-v="${v}" class="${(off?'1':'0')===v?'on':''}" aria-pressed="${(off?'1':'0')===v}">${l}</button>`).join('')}</div>`+
    `<p class="small keep">${off?`꺼짐 · 모든 구단 스태프 운영비 연 ${money(staffPayFix())}${G.cfg.staffOffY?` · ${G.cfg.staffOffY}년부터`:''}`:'켜짐 · 감독·코치·프런트·의료진을 직접 영입하고 재계약합니다.'}</p></section>`; }
/* 스태프 화면(감독·코치진·프런트·스태프 시장) 자리: 한 줄 안내 */
function staffOffLine(){ return `<div class="card staff-off-line"><p class="keep">${STAFF_OFF_MSG.replace(/\.$/,'')} · <button class="lnk" data-a="staffOffCfg">설정에서 켜기</button></p></div>`; }
const STAFF_OFF_SUBS=['mgr','coach','front','smkt'];
Object.assign(A,{
  staffOffSet(v){ toast(staffOffSet(String(v)!=='1')); save(); render(); },
  staffOffCfg(){ if(typeof closeSheets==='function')closeSheets(); UI.it=Object.assign(UI.it||{},{setg:'rule'}); A.go('cfg:set'); },
  sstaff(v){ UI.staffOff=String(v)==='off'; render(); } /* new game option */
});
