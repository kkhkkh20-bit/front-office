/* Scout assignment / network / scout-center goal changes wait in UI.scPend until '확정' (player suggestion 12-13: changes applied instantly with no undo).
   UI-only queue: nothing touches G until scPendApply(). Entries:
   {k:'mv',id,via:'as'|'sb',role,key}  one per scout (as = assignScout like the old scMove/sAssign, sb = sbAssign like the board)
   {k:'net',r,lv}  one per network region (scNetSet like setIntl)
   {k:'gd',f,v}    scout-center goal field (scgdSet), kept in order
   {k:'auto',on}   chief delegation (autoSet('scout')) */
const scPendL=()=>(UI.scPend=UI.scPend||[]);
const scPendN=()=>scPendL().length;
function scPendMv(id){ return scPendL().find(e=>e.k==='mv'&&e.id===id)||null; }
function scPendNet(r){ const e=scPendL().find(e=>e.k==='net'&&e.r===r); return e?e.lv:null; }
function scPendAuto(){ const e=scPendL().find(e=>e.k==='auto'); return e?e.on:!!G.scoutAuto; }
/* sbAssign-style key -> fields it would leave on the scout (display only) */
function scPendFields(e,s){ const o={role:e.role,region:e.key,club:undefined,lg:undefined,half:undefined};
  if(e.via==='as')return Object.assign(o,{club:s.club});
  if(e.role==='intl'){ const m=/^(MLB|AAA):(E|W)$/.exec(String(e.key)), lg=m?m[1]:(WK.reg[e.key]?e.key:null); o.lg=lg||undefined; o.half=m?m[2]:undefined; o.region=lg?WK.reg[lg]:e.key; return o; }
  if(String(e.key).startsWith('c:')){ const tid=+String(e.key).slice(2); o.role='pro'; o.region=teamScoutReg(tid); o.club=tid; return o; }
  return o; }
/* The scout as he would be after the queued move (a copy; G is untouched) */
function scEff(s){ const e=s&&scPendMv(s.id); if(!e)return s; const o=Object.assign({},s,scPendFields(e,s)); for(const k of ['club','lg','half'])if(o[k]===undefined)delete o[k]; o.since=G.day; if(scRulesOn())o.moveD=G.day; o._pend=1; return o; }
const scEffList=()=>(G.scouts||[]).map(scEff);
function scoutOfE(role,key){ const L=scEffList().filter(x=>(x.role||'am')===role&&x.region===key).sort((a,b)=>effSkill(b)-effSkill(a)); const s=L[0]; return s?Object.assign({},s,{skill:effSkill(s)}):null; }
/* same slot as now -> the entry is dropped */
function scPendSame(s,e){ const f=scPendFields(e,s); if((s.role||'am')!==f.role||s.region!==f.region)return false; if(e.via==='as')return true; return (s.club??null)===(f.club??null)&&(s.lg??null)===(f.lg??null)&&(s.half??null)===(f.half??null); }
function scPendPut(e){ const L=scPendL();
  if(e.k==='mv'){ const s=(G.scouts||[]).find(x=>x.id===e.id); if(!s)return '스카우트를 찾을 수 없습니다.'; const why=scMoveWhy(s); if(why)return why;
    if(e.via==='as'&&(!SROLE[e.role]||(e.role==='intl'?!IREG[e.key]:!REG.includes(e.key))))return '지원하지 않는 배치입니다.';
    if(s.nat&&e.via==='as'&&(e.role!=='intl'||e.key!==s.nat))return '현지 계약 스카우트는 그 나라 리그만 맡습니다.';
    const i=L.findIndex(x=>x.k==='mv'&&x.id===e.id); if(i>=0)L.splice(i,1); if(!scPendSame(s,e))L.push(e); return ''; }
  if(e.k==='net'){ const why=scNetWhy(G.user,e.r,e.lv); if(why)return why; const i=L.findIndex(x=>x.k==='net'&&x.r===e.r); if(i>=0)L.splice(i,1); if(intlNet(e.r)!==e.lv)L.push(e); return ''; }
  if(e.k==='auto'){ const i=L.findIndex(x=>x.k==='auto'); if(i>=0)L.splice(i,1); if(!!G.scoutAuto!==e.on)L.push(e); return ''; }
  if(e.k==='gd'){ const i=L.findIndex(x=>x.k==='gd'&&x.f===e.f); if(i>=0)L.splice(i,1); if(e.f==='off')for(let j=L.length-1;j>=0;j--)if(L[j].k==='gd')L.splice(j,1); L.push(e);
    const g=scgdEff(), now=Object.assign({on:false,pos:'all',type:'any',hand:'any',a1:0,sal:0,pool:'all'},G.scgd||{}); if(JSON.stringify(g)===JSON.stringify(now))UI.scPend=L.filter(x=>x.k!=='gd'); return ''; }
  return ''; }
/* scout-center goal with the queued edits (scgdSet run on a copy) */
function scgdEff(){ const base=Object.assign({on:false,pos:'all',type:'any',hand:'any',a1:0,sal:0,pool:'all'},G.scgd||{}), E=scPendL().filter(e=>e.k==='gd'); if(!E.length)return base;
  const real=G.scgd; G.scgd=Object.assign({},base); try{ for(const e of E)scgdSet(e.f,e.v); return Object.assign({},G.scgd); }finally{ G.scgd=real; } }
/* yearly network cost change scNetSet would book (same formula, no state change) */
function scNetDelta(r,lv){ if(!scRulesOn())return 0; const prev=intlNet(r); if(prev===lv)return 0; const cur=scNetRecord(G.user,scNetYear())?.cost?.[r]??INET[prev].c;
  if(scNetWinter())return INET[lv].c-cur; return Math.round((INET[lv].c-INET[prev].c)*clamp((finYearEnd()-G.day)/365,0,1)); }
function scPendCost(){ return sum(scPendL().filter(e=>e.k==='net').map(e=>scNetDelta(e.r,e.lv))); }
const scNetName=r=>r==='dom'?'국내 정보망':IREG[r]?IREG[r].l+' 정보망':r;
function scPendSlotTxt(e,s){ const f=scPendFields(e,s); if(f.role==='intl'&&f.lg)return `${SROLE.intl} · ${OVL_LBL[f.lg]||f.lg}${f.half?' '+WK_HALF_L[f.half]:''}`; if(f.club!=null&&e.via==='sb')return `${SROLE.pro} · ${tshort(f.club)} 전담`; return scoutSlotTxt(f.role,f.region); }
function scPendLines(){ return scPendL().map(e=>{ if(e.k==='mv'){ const s=(G.scouts||[]).find(x=>x.id===e.id); return s?`${s.name}: ${scoutSlotTxt(s.role||'am',s.region)} → ${scPendSlotTxt(e,s)}`:''; }
  if(e.k==='net'){ const d=scNetDelta(e.r,e.lv); return `${scNetName(e.r)} ${intlNet(e.r)}단계 → ${e.lv}단계${d?` · ${d>0?'+':'−'}${money(Math.abs(d))}`:''}`; }
  if(e.k==='auto')return e.on?'스카우트팀장에게 배치 맡기기':'스카우트팀장 배치 끄기(직접 배치)';
  if(e.k==='gd')return e.f==='off'?'국내 스카우트 목표 끄기':`국내 스카우트 목표 변경`; return ''; }).filter((x,i,a)=>x&&!(x==='국내 스카우트 목표 변경'&&a.indexOf(x)<i)); }
function scPendApply(){ const L=scPendL().slice(), err=[]; UI.scPend=[];
  for(const e of L){ let why='';
    if(e.k==='mv'){ const s0=(G.scouts||[]).find(x=>x.id===e.id); if(!s0)continue;
      if(e.via==='sb')why=sbAssign(e.id,e.role,e.key)||'';
      else { const was=(s0.role||'am')+':'+s0.region; why=assignScout(e.id,e.role,e.key)||'';
        try{ if(!why&&e.role==='intl'&&s0.role==='intl'&&was!==s0.role+':'+s0.region&&s0.half==null){ const lg=sbLg(s0); if(lg&&WK_HALF[lg])sbAssign(s0.id,'intl',scoutChiefUs(s0)); } }catch(x){} } /* same US East/West fix as the phone assignment rows */
      if(why)why=`${s0.name}: ${why}`; }
    else if(e.k==='net'){ const before=intlNet(e.r); why=scNetSet(G.user,e.r,e.lv)||''; if(!why&&before!==e.lv)addLog(`${e.r==='dom'?'국내':IREG[e.r].l} 정보망 ${e.lv}단계 · ${scNetYear()}년 비용 확정`); }
    else if(e.k==='gd')why=scgdSet(e.f,e.v)||'';
    else if(e.k==='auto')autoSet('scout',e.on);
    if(why)err.push(why); }
  return {n:L.length-err.length,err}; }
/* The strip shown in every scout screen that edits the queue */
function scPendBar(){ const n=scPendN(); if(!n)return ''; const c=scPendCost(), L=scPendLines();
  return `<div class="scp-bar" role="status"><b>변경 ${n}건</b><span class="scp-l" title="${esc(L.join('\n'))}">${esc(L.slice(0,2).join(' · '))}${L.length>2?` 외 ${L.length-2}건`:''}</span>${c?`<span class="scp-c">비용 ${c>0?'+':'−'}${money(Math.abs(c))}</span>`:''}<button class="btn" data-a="scPendUndo">되돌리기</button><button class="btn primary" data-a="scPendGo">확정</button></div>`; }
/* Screens that edit the queue: staff › scouts › 스카우트 배치 / 스카우트 팀 / 스카우트 센터 / 지역 정보망 */
function scPendHere(){ if(!G||UI.tab!=='staff')return false; let s=''; try{ s=curSub('staff'); }catch(e){ return false; } if(s!=='scouts')return false; const t=(UI.it||{}).scoutpg||'focus'; return ['team','board','center','map'].includes(t); }
const scNavSnap=()=>({tab:UI.tab,sub:JSON.stringify(UI.sub||{}),it:JSON.stringify(UI.it||{}),lseg:UI.lseg});
function scNavSet(n){ UI.tab=n.tab; UI.sub=JSON.parse(n.sub); UI.it=JSON.parse(n.it); UI.lseg=n.lseg; }
/* Click dispatcher hook (41_guard_boot): run the action; if it left the scout screens with changes pending, go back and ask once */
function scPendGuard(a,run){ if(UI._cfmPass||!G||!scPendN()||!scPendHere()||/^(scPend|cfm)/.test(a))return run(); const from=scNavSnap(); run(); if(scPendHere()||!scPendN())return;
  const to=scNavSnap(); scNavSet(from); UI._scLeaveTo=to; render();
  UI.cfm={k:'scPendLeave',v:'',doc:{head:'스카우트',subj:`확정하지 않은 변경 ${scPendN()}건이 있습니다`,lines:scPendLines().concat(['이동하면 이 변경은 적용되지 않습니다.']),ok:'버리고 이동',no:'머무르기',primaryNo:true,noMail:true}}; cfmRender(); }
Object.assign(A,{
  scPendUndo(){ UI.scPend=[]; UI.scSel=null; render(); },
  scPendGo(){ if(!scPendN())return; const c=scPendCost();
    if(c&&!UI._cfmPass){ UI.cfm={k:'scPendGo',v:'',doc:{head:'스카우트',subj:`변경 ${scPendN()}건 확정 · 비용 ${c>0?'+':'−'}${money(Math.abs(c))}`,lines:scPendLines(),ok:'확정',no:'취소',noMail:true}}; cfmRender(); return; }
    const r=scPendApply(); UI.scSel=null; toast(r.err.length?`${r.n}건 적용 · ${r.err.length}건 실패: ${r.err.join(' / ')}`:`변경 ${r.n}건을 적용했습니다.`); save(); render(); },
  scPendLeave(){ const to=UI._scLeaveTo; UI.scPend=[]; UI.scSel=null; UI._scLeaveTo=null; if(to)scNavSet(to); render(); window.scrollTo(0,0); },
  scPendNetSet(v){ if(G.unemp)return; const [r,l]=String(v).split(':'), lv=Number(l); const cur=scPendNet(r); const why=scPendPut({k:'net',r,lv:cur===lv?intlNet(r):lv}); if(why)toast(why); render(); }
});
/* '고향 우선 자동 배치' as a plan on the queued state (same rules as scHomeAuto in 12_scout_area.js, which the GM page still runs directly) */
function scHomePlan(){ const orig=id=>(G.scouts||[]).find(x=>x.id===id), am=scEffList().filter(s=>(s.role||'am')==='am'&&!s.nat), reg={}, out=[]; for(const s of am)reg[s.id]=s.region;
  for(const s of am){ const o=orig(s.id); let r=scHomeReg(o); try{ r=scBestReg(o)||r; }catch(e){} if(r&&reg[s.id]!==r&&!scMoveWhy(o)){ reg[s.id]=r; out.push([s.id,r]); } }
  for(const r of REG){ if(am.some(s=>reg[s.id]===r))continue; const by={}; for(const s of am)by[reg[s.id]]=(by[reg[s.id]]||0)+1; const d=am.filter(s=>by[reg[s.id]]>1&&!scMoveWhy(orig(s.id))&&!(scRulesOn()&&out.some(x=>x[0]===s.id))).sort((a,b)=>a.skill-b.skill)[0]; if(d){ reg[d.id]=r; out.push([d.id,r]); } }
  return out; }
Object.assign(A,{
  scHomePend(){ if(!(G.scouts||[]).some(s=>(s.role||'am')==='am'&&!s.nat)){ toast('아마추어 스카우트가 없습니다.'); return; } const P=scHomePlan(); if(!P.length){ toast('이미 고향 지역에 배치돼 있습니다.'); return; }
    for(const [id,r] of P)scPendPut({k:'mv',id,via:'as',role:'am',key:r}); toast(`${P.length}명 이동을 변경 목록에 넣었습니다. 확정을 눌러야 적용됩니다.`); render(); }
});
