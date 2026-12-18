/* 구형 모바일 브라우저 보완(iOS 15.3 이하 등): Array/String .at() */
if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(i){ i=Math.trunc(i)||0; if(i<0)i+=this.length; return i<0||i>=this.length?undefined:this[i]; },writable:true,configurable:true});
if(!Object.hasOwn)Object.hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k); /* iOS 15.3 이하 */
if(!String.prototype.at)Object.defineProperty(String.prototype,'at',{value:function(i){ i=Math.trunc(i)||0; if(i<0)i+=this.length; return i<0||i>=this.length?undefined:this.charAt(i); },writable:true,configurable:true});
'use strict';
/* ===== 기본 도구 ===== */
const FO_RNG0=Math.random; let FO_RNG=null; /* FO_RNG: 잠깐 바꿔 끼우는 난수원(withRng). 평소에는 비어 있어 처음 묶인 난수원을 그대로 쓴다 */
const FO_RANDOM=FrontOfficeCore.createRandom(()=>(FO_RNG||FO_RNG0)());
/* 따로 씨앗을 둔 난수로 fn을 돌린다: 본 난수 흐름을 한 번도 쓰지 않는다(해외 활성화 3-1: 새 게임 해외파·후보군을 만들어도 시작 세계·이후 난수가 그대로) */
function withRng(seed,fn){ const o=FO_RNG; FO_RNG=FrontOfficeCore.createSeededRandom(seed|0); try{ return fn(); }finally{ FO_RNG=o; } }
/* 해시(문자열 여러 개 → 32비트). 난수가 아니다: 대회·래더의 키·결과 요약용. 본게임·대회·래더 경기는 모두 평범한 난수(Math.random)로 돈다(구단주 11-17: 같은 전력이어도 돌릴 때마다 결과가 달라야 한다) */
function rngHash(){ let h=2166136261>>>0; for(let k=0;k<arguments.length;k++){ const s=String(arguments[k]); for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0; } h^=124; h=Math.imul(h,16777619)>>>0; }
  h^=h>>>16; h=Math.imul(h,2246822507)>>>0; h^=h>>>13; h=Math.imul(h,3266489909)>>>0; h^=h>>>16; return h>>>0; }
const R=FO_RANDOM.R;
// Keep the original per-runtime ordering and draw count for old random
// comparators. A hot list.sort() call site in Chromium can switch small
// lists to a different sort than a fresh page or worker. Use the generic
// native entry point here. New code should use an explicit keyed shuffle.
function legacyDrawOrder(list){
  return Reflect.apply(Array.prototype.sort,list,[()=>R()-.5]);
}
const rnd=FO_RANDOM.rnd;
const ri=FO_RANDOM.ri;
const gauss=FO_RANDOM.gauss;
const N=FO_RANDOM.N;
const clamp=FrontOfficeCore.clamp;
const pick=FO_RANDOM.pick;
const avg=FrontOfficeCore.avg;
const sum=FrontOfficeCore.sum;
const r5=FrontOfficeCore.r5;
const rr=FO_RANDOM.rr;
/* 숨은 효과 크기를 말로: 크게/꽤/조금 (화면에 정확한 수치를 보이지 않는다) */
function effWord(x,big,mid){x=Math.abs(+x||0);return x>=big?'크게':x>=mid?'꽤':'조금';}
/* 능력치 화면 표시: 내부 계산은 20~80 스카우트 척도 그대로 두고, 보여 줄 때만 100점 척도로 바꾼다.
   1군 평균(51)=63, 상급(58)=73, 대박(65)=84, 초대형(72)=95, 유망주 평균(24)=42 */
const DV_PTS=FrontOfficeCore.DV_PTS;
const dvRaw=FrontOfficeCore.dvRaw;
const dvRawL=FrontOfficeCore.dvRawL; /* pre-11-28 display curve for game rules written in display numbers (core ratings.mjs) */
/* 능력치 표기 선택(설정, 사용자 11-12): 기본은 100점 척도, '20-80'이면 KBO 기준 20-80(계산은 같다).
   KBO 기준(세계 척도 P1 11-18): 화면 = 50 + (내부 − DV_K), 20~80으로 자른다. DV_K는 KBO 1군 주전 평균(외국인 포함, lgStartAvg ALL)의 내부 값이라 리그 주전 평균이 50으로 보인다.
   날마다 흔들리지 않게 고정 상수로 둔다: 시작 세계 50~52, 시즌 중 52~53.5, LV_UP(국내 상위 300명 +3)이 몇 해에 걸쳐 차면 더 오른다(설계 노트 docs/design/world-scale-plan-2026-11-18.md). 정수라 화면 차이(a−b)는 예전과 같다 */
/* 하드 모드(11-12): 새 게임에서 고른다. AI에게 보너스를 주지 않고 우리 구단 환경을 까다롭게(거래 웃돈·FA 선호·수입·구단주 인내) */
const HARD=()=>typeof G!=='undefined'&&!!G&&!!G.cfg&&!!G.cfg.hard;
const SOFT=()=>typeof G!=='undefined'&&!!G&&!!G.cfg&&!!G.cfg.soft&&!G.cfg.hard; /* 쉬움(사용자 11-21): 우리와 하는 트레이드에서 다른 단장들이 덜 요구한다. 그 밖의 규칙·AI끼리 거래는 보통과 같다 */
const dv20=()=>typeof G!=='undefined'&&!!G&&!!G.cfg&&G.cfg.scale==='2080';
const DV_K=52; /* 측정(11-18, 시드 3·5·11): 주전 평균 개막 전 50.4~52.1, 시즌 중 51.7~53.9(시드 평균 약 52.5). 52면 시즌 중 리그 주전 평균이 50~51로 보인다 */
const dvKbo=x=>Math.max(20,Math.min(80,Math.round(50+x-DV_K)));
const dv=x=>dv20()?(typeof x==='number'&&isFinite(x)?dvKbo(x):x):FrontOfficeCore.dv(x);
const dvL=x=>dv20()?(typeof x==='number'&&isFinite(x)?dvKbo(x):x):FrontOfficeCore.dvL(x); /* same as dv before 11-28: rules only, never text */
/* 5점 단위 평가 값(스카우트 리포트 r5·수비 카드·성장 그래프)의 화면 표시(카페 11-19 국사왕: 20-80에서 끝자리가 3·8만 나옴).
   P1의 KBO 기준 이동(−(DV_K−50))을 5점 눈금 값에 그대로 빼면 55→53처럼 눈금이 어긋난다. 20-80이면 먼저 옮기고 5점 단위로 반올림해 고전 20-80 눈금(끝자리 0·5)에 놓는다.
   exact(확인된 능력: KBO 소속 선수 리포트의 Math.round 값 등)면 dv 그대로, 눈금 밖 값도 dv 그대로. 100점 척도는 dv 그대로. 표시 전용(저장 값·계산 불변) */
const dvG=(x,exact)=>!exact&&dv20()&&typeof x==='number'&&Number.isInteger(x)&&x%5===0?Math.max(20,Math.min(80,r5(50+x-DV_K))):dv(x);
const dvRep=rp=>rp&&rp.cur!=null?dvG(rp.cur,rp.exact):'-'; /* 스카우트 리포트 종합: 확인된 능력(exact)은 dv 그대로 */
/* 엔진 판단 두 곳(외국인 시장 새 후보 다시 뽑기·라이벌 이적 소식)이 예전부터 화면 표기에 따라 기준이 달랐다(20-80이면 내부 값 그대로 비교).
   P1은 난수·밸런스를 바꾸지 않으므로 그 두 곳만 예전 식 그대로 둔다. 표기와 무관한 FrontOfficeCore.dv로 바꾸는 일은 따로(20-80 사용자 난수 흐름이 바뀐다) */
const dvLegacy=x=>dv20()?(typeof x==='number'&&isFinite(x)?Math.round(x):x):FrontOfficeCore.dvL(x); /* rules only (foreign candidate refresh, rivalry moves): pre-11-28 curve */
const dvSd=(c,sd)=>dv20()?Math.max(1,Math.round(sd||0)):FrontOfficeCore.dvSd(c,sd);
function dvo(p){ return p?dv(ovr(p)):'-'; }
function dvInv(d){ d=+d; if(!Number.isFinite(d))return null; if(dv20())return Math.max(20,Math.min(80,d-50+DV_K)); const P=DV_PTS; if(d<=P[0][1])return P[0][0]; for(let i=1;i<P.length;i++){ const [a,b]=P[i-1],[c,e]=P[i]; if(d<=e)return a+(d-b)*(c-a)/(e-b); } return P[P.length-1][0]; } /* 화면 100점 척도 → 내부 20~80(에디터 입력용) */
const hn=FrontOfficeCore.hn;


/* 종합 능력 등급(게임 공통, 원래 능력 단위): 화면과 엔진(창단 지명 평가) 모두 쓴다 */
/* 등급은 리그 순위 기준(외국인 포함 리그 선수 능력 순위): S 상위 5명 · A 상위 25명 · B 상위 90명(주전급) · C 상위 280명(1군급) · D 상위 450명 · E 상위 560명 · 그 아래 F.
   경계값은 그날 리그 분포에서 정한다(장래성도 같은 경계로 본다 — 지금 리그 기준으로 그 정도 선수가 될 수 있는가). 리그가 아직 없으면 예전 고정 경계 */
const GRD_RANK=[['S',5],['A',25],['B',90],['C',280],['D',450],['E',560]];
let _grdC={k:null};
function grdCuts(){ if(typeof G==='undefined'||!G||!G.players)return null; const k=G.day+':'+G.year+':'+Object.keys(G.players).length; if(_grdC.k===k)return _grdC.v;
  const V=Object.values(G.players).filter(p=>!p.prospect&&(p.team!=null||p.fdPool)).map(p=>ovr(p)).sort((a,b)=>b-a); let v=null;
  if(V.length>=150){ v={}; for(const [g,n] of GRD_RANK)v[g]=V[Math.min(V.length-1,n-1)]; } _grdC={k,v}; return v; }
function GRD(v){ const c=grdCuts(); if(!c)return v>=75?'S':v>=65?'A':v>=55?'B':v>=50?'C':v>=45?'D':v>=35?'E':'F'; for(const [g] of GRD_RANK)if(v>=c[g])return g; return 'F'; }

/* A cache keyed by .g already misses after loading another career. Drop that
   stale entry now, even when the new league never visits its club or screen.
   worldReset also runs during same-world previews and temporary roster edits. */
function dropPriorCareerCaches(){
  const stale=c=>c&&c.g&&c.g!==G, keep=c=>stale(c)?null:c;
  if(_chronGame&&_chronGame!==G){ _chronGame=null; _chronIds=null; _chronSources=null; }
  for(const map of [_capC,_sqMemo,_sqRl,_sqTg]){
    for(const [tid,c] of map)if(stale(c))map.delete(tid);
  }
  _sqLg=keep(_sqLg); _affM=keep(_affM); _famK=keep(_famK); _famC=keep(_famC);
  _relGk=keep(_relGk); _relWho=keep(_relWho); _legC=keep(_legC); _trhMemo=keep(_trhMemo);
  _doc=keep(_doc); _galDeskMemo=keep(_galDeskMemo); _popDef=keep(_popDef);
  _stAlC=keep(_stAlC); _figC=keep(_figC); _calNx=keep(_calNx);
  _sc2=keep(_sc2); _ovView=keep(_ovView); _fdfC=keep(_fdfC);
  _bdG=keep(_bdG); _bdI=keep(_bdI); INJR_REF=keep(INJR_REF); R40_PLAN=keep(R40_PLAN);
  _amFE=keep(_amFE); _amFYR=keep(_amFYR); _amFolU=keep(_amFolU); _amRos=keep(_amRos);
  _amRvB=keep(_amRvB); _amRvD=keep(_amRvD); _amRvE=keep(_amRvE); _amZ=keep(_amZ);
  _hsPrC=keep(_hsPrC); _hsfTm=keep(_hsfTm); _hsqMem=keep(_hsqMem); _hsqPro=keep(_hsqPro);
  if(stale(_amToday))_amToday={g:null,d:-1,L:[]};
  if(stale(_saC))_saC={k:null,v:{}};
  if(stale(_promoVC))_promoVC={k:null};
  if(stale(_promoSC))_promoSC={k:null};
  if(stale(_frtC))_frtC={k:null,g:null,v:{}};
  if(stale(_capRace))_capRace={k:''};
  if(stale(_domC))_domC={k:null,m:null};
  if(stale(_fpr))_fpr={k:null,m:null};
  if(stale(_fps))_fps={k:null,r:{}};
  if(stale(_lrC))_lrC={k:null};
  if(stale(_mkD))_mkD={k:null,m:{}};
  if(stale(_mkP))_mkP={k:null,m:{}};
  if(stale(_mkS))_mkS={k:null,m:{}};
  if(stale(_nmAll))_nmAll={g:null,d:null,s:null};
  if(stale(_ovgC))_ovgC={k:''};
  if(stale(_ovlLiveC))_ovlLiveC={};
  if(stale(_pkCls))_pkCls={k:null,g:null,m:{}};
  if(stale(_pkLn))_pkLn={k:null,g:null,v:null};
  if(stale(_pkN))_pkN={k:null};
  if(stale(_tpC))_tpC={g:null,d:-1,on:false};
  if(stale(_trnAiC))_trnAiC={g:null,w:-1,m:new Map()};
  if(stale(_trnCnC))_trnCnC={g:null,d:-1,m:{}};
  if(stale(_waC))_waC={k:null,g:null,m:null};
  if(stale(_warLeague))_warLeague={};
}

/* 새 게임·불러오기·가져오기로 G가 바뀌면 계산 캐시를 모두 비운다(캐시 열쇠가 연도·날짜라 다른 세계의 값을 그대로 쓰던 문제).
   화면 쪽 캐시는 엔진만 도는 점검에선 없으므로 있을 때만 비운다 */
function worldReset(){ const L=x=>{ try{ return x(); }catch(e){ return null; } };
  L(()=>{ _spC={k:null}; _poC={k:null}; _dcc=null; _ftr=null; _xhrC=null; _ak.clear(); _lgbC={k:'',m:{}}; _subC.clear(); _pvC.clear(); _slC={k:null}; _grdC={k:null}; _pjC={}; _faCtx=null; _intC={}; _lkC={k:'',m:new Map()}; _tcC={k:null,m:{}}; _evOut=null; _stC={k:'',m:{}}; _ldC.clear(); _nmSet=null; _nmDay=null; _pctC={k:null}; _bxPool={k:null}; });
  L(dropPriorCareerCaches);
  if(typeof amNewSync==='function')L(()=>amNewSync()); /* post-expansion school programs follow the loaded save (13j) */
  if(typeof _lk!=='undefined')L(()=>{ _lk={k:null}; _psC={k:null}; _tsC=null; _prC=null; _fdAllSet=null; });
  /* 열쇠가 날짜·선수 id뿐인 캐시: 다른 세계에서 같은 id·같은 날이면 남의 값을 썼다(구종 수·FA 잠금·중계 사본, 안정화 점검) */
  for(const f of [()=>_pn.clear(),()=>{ _faLk={k:null,s:null}; },()=>{ _domSeen={d:-1,s:new Set()}; },()=>{ SPOIL_SNAP=null; },()=>{ _lsaC={v:null,k:null}; },()=>{ _faPC=null; },()=>{ _sq3G=null; }])L(f); }

/* 이름 뒤에 보이지 않는 선수 번호 표시(⁣ + 0/1 비트 + ⁤). 화면에서 이름을 링크할 때 동명이인 대신 그 선수로 잇는다(네오클라우드 11-11: 단장 식사에서 동명이인 링크) */
const PNM_A='\u2063', PNM_Z='\u2064';
function pidName(p){ if(!p||!p.name)return ''; if(typeof p.id!=='number')return p.name; return p.name+PNM_A+p.id.toString(2).replace(/0/g,'\u200b').replace(/1/g,'\u200c')+PNM_Z; }
function pnmId(m){ if(!m)return null; const b=m.slice(1,-1).replace(/\u200b/g,'0').replace(/\u200c/g,'1'); return b?parseInt(b,2):null; }
