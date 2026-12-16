/* ===== 편집됨 표시(G.edited)·능력치 지문(G.rdg): 에디터 기획 1단계(docs/design/editor-plan-2026-11-18.md §8, 구단주 11-18) =====
 - G.edited = {d(처음 편집한 날 G.day), y(그 해), k:[종류], n(편집 횟수)}. 한 번 붙으면 지우는 길이 없다(영구). 예전 저장은 undefined = 편집 안 함(이주 없음).
   예전 능력 에디터(11-17에 없앰)가 남긴 true도 편집됨으로 보고, 다음 표시 때 객체로 바꾼다(종류 'legacy').
 - 붙이는 길은 markEdited(kind) 하나. 종류: rating·contract·roster(앞으로 만들 에디터) · external(게임 밖에서 고친 저장 파일) · legacy.
 - 이름·얼굴·등번호 바꾸기(22c_cosmetic·72_cosmetic)는 편집으로 보지 않는다(능력·계약·명단이 그대로라 공정성과 무관).
 - 편집된 저장은 래더 등록(자동·직접)·프런트컵 신청·서버 리그 결과/기록실·도전과제에서 빠진다. 서버도 덱의 edited 표시를 거부한다(worker/v1/ladder.js·worker/uladder.js·worker/cup.js).
 - 에디터 본체: 22f_editor.js (owner 12-06, 쉬움·보통 난이도에서만). 엔진 난수(R)를 쓰지 않는다.
 - 능력치 지문(G.rdg): 정상 저장(화면 prepG·가져오기 savePrepareGame)이 문자열로 만들기 직전에 모든 선수 능력치(r)·잠재력(pot)의 가벼운 해시를 적는다.
   불러올 때(saveCheck: 이주 전 원본) 지문이 있는데 능력치가 다르면 markEdited('external'). 지문이 없는 예전 저장은 보지 않는다.
   지문을 모르는 예전 판 게임(다른 탭·내려받은 게임)이 지문을 그대로 실은 채 진행해 저장하면 능력치가 바뀌어도 지문이 그대로다: 진행 표(날짜·경기·소식 수)가 지문을 적을 때와 다르면 판단하지 않는다(헛표시 방지). */
const EDITED_KINDS=['rating','contract','roster','funds','player','external','legacy','patch']; /* patch: new game started from a .fopatch roster file (owner 12-13, roster hub) */
function markEdited(kind,g){ g=g||G; if(!g||typeof g!=='object')return null; const k=EDITED_KINDS.includes(kind)?kind:'other'; let e=g.edited;
  if(!e||typeof e!=='object'||Array.isArray(e)){ const was=!!e; e={d:Number.isFinite(g.day)?g.day:0,y:Number.isFinite(g.year)?g.year:0,k:was?['legacy']:[],n:was?1:0}; g.edited=e; }
  if(!Array.isArray(e.k))e.k=[]; if(!e.k.includes(k))e.k.push(k); e.n=(e.n|0)+1; return e; }
function isEdited(g){ g=g===undefined?G:g; return !!(g&&g.edited); }
const EDITED_MSG='에디터를 사용한 저장은 래더에 등록할 수 없습니다. 이 저장은 능력·계약·명단을 바꾼 편집 기록(또는 게임 밖에서 고친 저장 파일)이 있어 래더 등록과 프런트컵 신청을 할 수 없습니다. 서버 순위·기록에도 올라가지 않습니다. 이 기기에서의 플레이는 그대로 할 수 있습니다.';
/* 래더·대회·서버 기록을 막을 이유(편집 안 한 저장은 빈 문자열) */
/* old->new (owner 12-16, roster hub stage 2): a roster-file start no longer blocks by itself; only editor use after the start does (rsElig below) */
const EDITED_PATCH_MSG='로스터 파일로 시작한 뒤 에디터로 능력·계약·명단을 고친 게임은 래더 등록과 프런트컵 신청을 할 수 없습니다.';
function editedBlock(g){ g=g===undefined?G:g; if(!editorUsed(g))return ''; return rosterStartOf(g)?EDITED_PATCH_MSG:EDITED_MSG; }
/* ===== Roster-file start: rule-based ladder/cup eligibility (owner 12-13 -> 12-16, roster hub stage 2) =====
 - rosterStartOf: the game began from a roster file (roster mode leaves G.rosterSet; a .fopatch start marks edited kind 'patch'; hub rosters are both).
 - G.edSeal: the edit count (G.edited.n) when the roster start finished (rsApplyCopy 72e, patchApplyUI 72d). Ability/contract/roster edits the file
   applied are inside it; any later markEdited (editor, outside-the-game file change) goes past it and keeps the old block (editedBlock).
   Saves made before 12-16 have no seal (blocked as before) until a load runs editedMigrate: edSealGuess accepts them only when every logged ability/contract/roster edit sits on the first edit day
   (the day the file was applied) and no external/legacy mark exists; otherwise -1 (blocked as editor use). Stored once (idempotent, no RNG).
 - Name/photo/number edits never mark (22c), so they stay allowed as before.
 - A roster start without later editor use joins when its deck keeps FrontOfficeCore.cupElig (1군 평균 OVR, 샐러리캡, 1군·정식 선수 인원).
   Normal games are not checked (owner 11-18: the ladder stays free). */
const rosterStartOf=g=>!!(g&&(g.rosterSet||(g.edited&&typeof g.edited==='object'&&Array.isArray(g.edited.k)&&g.edited.k.includes('patch'))));
function edSealGuess(g){ const e=g&&g.edited; if(!e)return 0; if(typeof e!=='object'||Array.isArray(e))return -1; const k=Array.isArray(e.k)?e.k:[]; if(k.includes('external')||k.includes('legacy'))return -1;
  const L=(Array.isArray(g.editLog)?g.editLog:[]).filter(x=>x&&x.k!=='cosm'); return (L.length?L.every(x=>(x.y|0)===(e.y|0)&&(x.d|0)===(e.d|0)):k.every(x=>x==='patch'))?(e.n|0):-1; }
function edSealSet(g){ g=g||G; if(!g||typeof g!=='object')return; const e=g.edited; g.edSeal=e&&typeof e==='object'&&!Array.isArray(e)?(e.n|0):e?-1:0; }
function editedMigrate(g){ g=g||G; if(!g||typeof g!=='object'||g.edSeal!==undefined||!rosterStartOf(g))return; g.edSeal=edSealGuess(g); }
function editorUsed(g){ g=g===undefined?G:g; if(!isEdited(g))return false; if(!rosterStartOf(g))return true; const e=g.edited, s=Number.isFinite(g.edSeal)?g.edSeal:-1; /* unsealed = blocked until a load runs editedMigrate */
  return !(s>=0&&e&&typeof e==='object'&&!Array.isArray(e)&&(e.n|0)<=s); }
const ELIG_HEAD='로스터 파일로 시작한 게임은 참가 규칙을 지킬 때만 래더 등록과 프런트컵 신청을 할 수 있습니다.';
/* rules for deck e (default: the current 1군 deck, cupEntryNow) of this game's club. null when the game is not a roster start, has no club or used the editor */
function rsElig(e){ if(!G||!rosterStartOf(G)||G.unemp||G.user==null||!team(G.user)||editorUsed(G))return null; const tid=G.user;
  let x=e; if(!x){ CUP_SNAP_RO++; try{ x=cupEntryNow({tid}); }catch(err){ x=null; }finally{ CUP_SNAP_RO--; } }
  let pay=null; try{ const c=capInfo(tid); pay={pay:c.pay,cap:c.cap}; }catch(err){}
  return FrontOfficeCore.cupElig(x||{P:[]},{pay,club:{n:rosterN(tid),max:ROSTER_MAX}}); }
/* '' when deck e may join, else one sentence naming the broken rules (now and limit) */
function rsEligWhy(e){ const c=rsElig(e); return c&&!c.ok?`${ELIG_HEAD} 넘은 규칙: ${c.errors.join(', ')}.`:''; }

/* 에디터 공통 입구(예전 이름 유지): 선수 능력치(r.키)·잠재력(pot)·연봉(sal) 한 칸. 22f_editor edrPlayer로 보낸다(난이도 검사·범위·로그·편집 표시) */
function editorSet(id,field,v){ const f=String(field||''); const P=f==='pot'?{pot:v}:f==='sal'?{sal:v}:{r:{[f.replace(/^r\./,'')]:v}}; return edrPlayer(id,P).err; }

/* 능력치 지문: 선수마다(번호·능력치 키·값×100 반올림·잠재력) 섞은 32비트 값을 더한다(선수 순서와 무관). 값이 undefined인 칸은 JSON에서 빠지므로 세지 않는다 */
const RDG_V=1;
function rdgOf(g){ const P=g&&g.players; if(!P||typeof P!=='object')return null; let s=0,n=0;
  for(const id in P){ const p=P[id]; if(!p||typeof p!=='object')continue; let h=Math.imul((+id|0)^0x9e3779b9,0x85ebca6b); const r=p.r;
    if(r&&typeof r==='object')for(const k in r){ const v=r[k]; if(v===undefined||typeof v==='function')continue; h=Math.imul(h^(k.charCodeAt(0)|k.length<<8|k.charCodeAt(k.length-1)<<16),0x01000193); h=Math.imul(h^Math.round(v*100),0x85ebca6b); h^=h>>>13; n++; }
    if(p.pot!=null){ h=Math.imul(h^Math.round(p.pot*100),0xc2b2ae35); h^=h>>>16; }
    s=(s+(h>>>0))%4294967296; }
  return {v:RDG_V,h:(s>>>0).toString(16).padStart(8,'0'),n,pg:rdgProg(g)}; }
/* 진행 표: 지문을 적은 뒤 이 판이 아닌 게임이 진행했는지 가늠한다 */
function rdgProg(g){ const L=x=>Array.isArray(x)?x.length:0; return [g.year|0,g.day|0,L(g.games),L(g.mail),L(g.news),Object.keys(g.players||{}).length].join('.'); }
function rdgStamp(g){ g=g||G; if(!g||!g.players)return null; return g.rdg=rdgOf(g); }
/* 불러온 원본(이주 전) 검사: 지문이 있고 진행 표가 같은데 능력치가 다르면 게임 밖에서 고친 파일 → 편집됨. 표시했으면 true */
function rdgCheck(g){ const d=g&&g.rdg; if(!d||typeof d!=='object'||d.v!==RDG_V||typeof d.h!=='string')return false; let now=null; try{ now=rdgOf(g); }catch(e){ return false; }
  if(!now||d.pg!==now.pg)return false; if(now.h===d.h&&now.n===d.n)return false; markEdited('external',g); return true; }
