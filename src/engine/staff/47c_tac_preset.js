/* ===== OOTP2 12-02 작전 프리셋 (one-tap team strategy presets) =====
 A preset is only a bundle of the GM's existing manager instructions; applying one calls the same setters the separate controls call:
   pol  -> setPolicy (운영 기조 win/bal/youth: 2-week cool-down, the manager follows by ego/relation, 30_manager)
   rest -> setMgrDir('rest') (주전 휴식 보장: manager may refuse, 36_relations; mgrRestEff)
   arm  -> setMgrDir('arm')  (투수 관리: 3-day relief limit, 100-pitch cap; armOkM)
   sp   -> setSpRotationSize (5/6 starters, 77_pitch_role)
 No new sim rule and no new knob. Steal/bunt/hit-and-run and bullpen hooks stay the manager's own style (mgr.small/pen/tac), shown read-only.
 A knob already in the preset's state is left alone (no repeat asks). The current preset is the one whose four knobs all match (else custom). */
const TACP=[
  {k:'bal',l:'균형',pol:'bal',rest:0,arm:0,sp:5,d:'감독 본래 운영에 맡깁니다.'},
  {k:'all',l:'총력전',pol:'win',rest:0,arm:0,sp:5,d:'검증된 주전과 필승조를 끝까지 씁니다. 피로와 부상 위험이 커집니다.'},
  {k:'long',l:'장기 레이스',pol:'win',rest:1,arm:1,sp:5,d:'이기는 쪽을 보되 주전 휴식과 투수 보호를 챙깁니다.'},
  {k:'care',l:'관리 야구',pol:'bal',rest:1,arm:1,sp:6,d:'6선발과 휴식 보장으로 시즌 끝까지 체력을 지킵니다.'},
  {k:'youth',l:'유망주 기용',pol:'youth',rest:0,arm:1,sp:6,d:'젊은 선수에게 출전과 선발 기회를 줍니다. 당장 성적은 떨어질 수 있습니다.'}];
const TACP_POL={win:'성적 우선',bal:'균형 기조',youth:'육성 우선'};
/* the four knobs as they stand now (directives count only when the current manager accepted them) */
function tacKnobs(){ const m=G.mgr&&G.mgr[G.user]; const d=typeof mgrDir==='function'?mgrDir():{}; const on=k=>!!(m&&!m.interim&&d[k]&&d[k].ok&&d[k].mid===m.id);
  return {pol:G.policy&&G.policy.k||'bal',rest:on('rest')?1:0,arm:on('arm')?1:0,sp:spRotationSize(G.user)}; }
function tacPresetCur(){ const K=tacKnobs(); const x=TACP.find(P=>P.pol===K.pol&&P.rest===K.rest&&P.arm===K.arm&&P.sp===K.sp); return x?x.k:''; }
/* effect chips for one preset (or the current knobs) */
function tacChips(P){ return [TACP_POL[P.pol]||'균형 기조',P.rest?'주전 휴식 보장':'주전 계속 출전',P.arm?'투수 보호':'불펜 총력',P.sp+'선발']; }
function applyTacPreset(k){ const P=TACP.find(x=>x.k===k); if(!P)return ['프리셋을 골라 주세요.']; if(G.unemp)return ['맡은 구단이 없습니다.']; const m=G.mgr[G.user]; if(!m||m.interim)return ['정식 감독이 있어야 지시할 수 있습니다.'];
  const K=tacKnobs(), out=[];
  if(K.pol!==P.pol){ const r=setPolicy(P.pol); if(r&&r.msg)out.push(r.msg); }
  for(const x of ['rest','arm'])if(K[x]!==P[x]){ const r=setMgrDir(x,!!P[x]); if(r)out.push(r); }
  if(K.sp!==P.sp){ const r=setSpRotationSize(P.sp); if(r)out.push(r); }
  if(!out.length)out.push(`이미 ${P.l} 운영입니다.`);
  return out; }
