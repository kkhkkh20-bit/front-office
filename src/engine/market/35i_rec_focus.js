/* ===== 영입 집중 · 스카우트 추천 (owner 12-01, FM 스카우트 센터 참고) =====
   단장이 "어느 리그의 어떤 선수"를 찾는지 조건(영입 집중)을 정하면, 그 리그를 보는 스카우트(배치판 sbLgScout)가 조건에 맞는 공개 선수를 추천 목록에 올린다.
   - 조건: 리그(전체 가능) · 포지션(선발·불펜·포수·내야·외야·1루/지명) · 나이 상한 · 요구 연봉 상한(만 달러) · 지금 문의 가능만.
   - 스카우트가 없는 리그 선수는 추천에 오르지 않는다(배치가 곧 범위). 추천 등급·능력 추정은 화면(33g)에서 우리 선수단과 비교해 매긴다.
   - 매주(7일마다) 새로 조건에 든 선수를 스카우트팀 소식으로 알린다(조건이 없으면 아무것도 하지 않는다).
   난수 없음. 우리 구단만(AI는 외국인 후보 모형 fScoutLv 그대로). 세계 생성 중에는 끈다 */
const RF_POS=[['all','모든 포지션'],['SP','선발투수'],['RP','불펜투수'],['C','포수'],['IF','내야수(2루·3루·유격)'],['OF','외야수'],['1B','1루·지명']];
const RF_AGE=[[99,'나이 무관'],[25,'25세 이하'],[28,'28세 이하'],[31,'31세 이하'],[34,'34세 이하']];
const RF_PAY=[[0,'연봉 무관'],[50,'50만 달러 이하'],[80,'80만 달러 이하'],[100,'100만 달러 이하'],[150,'150만 달러 이하']];
/* 필터 하나(owner 12-01: 조건을 쌓지 말고 바꾸면 바로, 기본은 전체 선수). G.recF[0]에 저장해 주간 알림에도 쓴다 */
const RF_DEF={lg:'all',pos:'all',age:99,pay:0,open:0};
function rfList(){ return G.recF=Array.isArray(G.recF)?G.recF:[]; }
function rfCur(){ const L=rfList(); if(!L[0])L[0]={...RF_DEF}; for(const k in RF_DEF)if(L[0][k]==null)L[0][k]=RF_DEF[k]; if(L.length>1)L.length=1; return L[0]; }
const rfIsDef=f=>Object.keys(RF_DEF).every(k=>String(f[k])===String(RF_DEF[k]));
function rfSet(k,v){ const f=rfCur(); if(!(k in RF_DEF))return; f[k]=k==='lg'||k==='pos'?String(v):+v||0; if(k==='age'&&!f.age)f.age=99; }
function rfReset(){ G.recF=[{...RF_DEF}]; }
function rfPosOk(e,pos){ if(!pos||pos==='all')return true; if(pos==='SP'||pos==='RP')return !!e.P&&((e.ro==='SP')===(pos==='SP')); if(e.P)return false; const p=e.ps;
  return pos==='C'?p==='C':pos==='IF'?['2B','3B','SS'].includes(p):pos==='OF'?['LF','CF','RF'].includes(p):['1B','DH'].includes(p); }
function rfRowsAll(){ const M=new Map(); for(const e of [...((G.wps&&G.wps.L)||[]),...(typeof ovrAll==='function'?ovrAll():[])])if(e&&!e.ret&&!e.out&&e.lg&&WK.reg[e.lg])M.set(String(e.i),e); return [...M.values()]; }
function rfCovered(lg){ try{ return !!sbLgScout(lg); }catch(x){ return false; } }
function rfMatch(f,e){ if(!f||!e)return false; if(f.lg&&f.lg!=='all'&&e.lg!==f.lg)return false; if(!rfPosOk(e,f.pos))return false; if(f.age&&f.age<99&&!(e.a<=f.age))return false;
  if(f.open){ let why='x'; try{ why=ovqRosterWhy(e); }catch(x){} if(why)return false; }
  if(f.pay>0){ let q=Infinity; try{ q=ovqRosterQuote(e); }catch(x){} if(!(q<=f.pay*USD))return false; } return true; }
/* 필터에 맞는 선수. all: 스카우트가 없는 리그도 포함(화면 기본), 아니면 그 리그를 보는 스카우트가 있을 때만(주간 알림). [{e,cov}] */
/* 발견한 선수만(owner 12-01: 전부 보이면 찾는 재미가 없다): 리그 지식이 그 선수의 눈에 띄는 정도(wkThr)를 넘었거나(wkView hide 아님), 단장이 직접 관찰 명단에 올린 선수(ovwOn). 간판은 늘 보인다 */
function rfFound(e){ try{ if(typeof ovwOn==='function'&&ovwOn(e.i))return 'watch'; return wkView(G.user,e).s!=='hide'?'scout':''; }catch(x){ return ''; } }
function rfRows(all){ if(G.unemp)return []; const f=rfCur(), cov={}, out=[]; let hid=0;
  for(const e of rfRowsAll()){ if(cov[e.lg]==null)cov[e.lg]=rfCovered(e.lg); if(!all&&!cov[e.lg])continue; if(!rfMatch(f,e))continue; const src=rfFound(e); if(!src){ hid++; continue; } out.push({e,f,cov:cov[e.lg],src}); } out.hid=hid; return out; }
const rfLabel=f=>[f.lg&&f.lg!=='all'?(OVL_LBL[f.lg]||f.lg):'전체 리그',(RF_POS.find(x=>x[0]===f.pos)||RF_POS[0])[1],f.age&&f.age<99?`${f.age}세 이하`:'',f.pay>0?`${f.pay}만 달러 이하`:'',f.open?'지금 문의 가능':''].filter(Boolean).join(' · ');
/* 매주 새 추천 알림(우리 구단만). 처음 본 선수만 센다(G.recSeen) */
function rfDaily(){ if(WORLD_BUILD>0||G.unemp||!rfList().length||rfIsDef(rfCur()))return; /* 필터를 좁혀 둔 때만(전체면 알림이 너무 많다) */ if(G.day-(G.rfLast??-99)<7)return; G.rfLast=G.day;
  const seen=G.recSeen=G.recSeen||{}, R=rfRows(), nw=R.filter(r=>!seen[r.e.i]); for(const r of R)seen[r.e.i]=G.day;
  for(const k of Object.keys(seen))if(G.day-seen[k]>400)delete seen[k]; /* 오래 안 보인 선수는 잊는다(저장 크기) */
  if(!nw.length)return; const L=nw.slice(0,8).map(r=>`· ${r.e.n} (${OVL_LBL[r.e.lg]||r.e.lg} · ${typeof wpsPos==='function'?wpsPos(r.e):''} · ${r.e.a}세) — ${rfLabel(r.f)}`);
  mail('스카우트팀',`영입 집중 추천 ${nw.length}명`,`영입 집중 조건에 맞는 새 선수입니다.\n\n${L.join('\n')}${nw.length>8?`\n· 외 ${nw.length-8}명`:''}\n\n스카우트 > 영입 집중에서 우리 선수단과 비교한 추천 등급과 함께 볼 수 있습니다.`,{kind:'스카우트',acts:[{l:'스카우트 추천 보기',a:'rfOpen',v:'1'}]}); }
