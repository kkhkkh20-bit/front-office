/* ===== 영입 집중 · 스카우트 추천 (owner 12-01, FM 스카우트 센터 참고) =====
   단장이 "어느 리그의 어떤 선수"를 찾는지 조건(영입 집중)을 정하면, 그 리그를 보는 스카우트(배치판 sbLgScout)가 조건에 맞는 공개 선수를 추천 목록에 올린다.
   - 조건: 리그(전체 가능) · 포지션(선발·불펜·포수·내야·외야·1루/지명) · 나이 상한 · 요구 연봉 상한(만 달러) · 지금 문의 가능만.
   - 스카우트가 없는 리그 선수는 추천에 오르지 않는다(배치가 곧 범위). 추천 등급·능력 추정은 화면(33g)에서 우리 선수단과 비교해 매긴다.
   - 매주(7일마다) 새로 조건에 든 선수를 스카우트팀 소식으로 알린다(조건이 없으면 아무것도 하지 않는다).
   난수 없음. 우리 구단만(AI는 외국인 후보 모형 fScoutLv 그대로). 세계 생성 중에는 끈다 */
const RF_POS=[['all','모든 포지션'],['SP','선발투수'],['RP','불펜투수'],['IF','내야수(2루·3루·유격)'],['OF','외야수'],['C','포수'],['1B','1루·지명'],['2B','2루수'],['3B','3루수'],['SS','유격수'],['LF','좌익수'],['CF','중견수'],['RF','우익수']];
/* 선수 유형(owner 12-01 "선수 스타일 유형도 보게"): 능력치(20~80)로 타자·투수 유형 하나. 화면은 스카우트 추정치로, 요청 발견은 실제 능력으로(스카우트가 현장에서 찾는 일) */
const RF_STY_B=[['pow','거포'],['con','교타자'],['eye','선구안형'],['spd','준족'],['def','수비형'],['bal','균형형']];
const RF_STY_P=[['stf','파워피처'],['ctl','제구형'],['sta','이닝이터'],['bal','균형형']];
const RF_STY_L=Object.fromEntries([...RF_STY_B,...RF_STY_P.map(([k,l])=>['p'+k,l])]);
function rfStyleOf(r,isP,ro){ if(!r)return null; const g=k=>+r[k]||0;
  if(isP){ const s=g('stf'),c=g('ctl'),t=g('sta'); if(s>=60&&s>=c+3)return 'pstf'; if(c>=60&&c>=s)return 'pctl'; if(ro==='SP'&&t>=62)return 'psta'; return 'pbal'; }
  const c=g('con'),p=g('pow'),e=g('eye'),sp=g('spd'),d=g('def'); if(p>=60&&p>=c)return 'pow'; if(c>=60&&c>p)return 'con'; if(sp>=62)return 'spd'; if(d>=62)return 'def'; if(e>=60)return 'eye'; return 'bal'; }
/* 스카우트 직접 요청(owner 12-01 "우익수 거포 찾아달라"): 포지션·유형(·리그). 스카우트가 나가 있는 리그에서 아직 못 찾은 선수 중 맞는 선수를 매주 조금씩(4주 안팎이면 대부분) 찾아낸다. 난수 없음(해시) */
function rfReqHit(e){ const q=G.rfReq; if(!q||!e||WORLD_BUILD>0)return false; if(q.lg&&q.lg!=='all'&&e.lg!==q.lg)return false; if(!rfPosOk(e,q.pos))return false; if(rfStyleOf(e.r,!!e.P,e.ro)!==(q.sty||null))return false;
  let b=null; try{ b=sbLgScout(e.lg,wkHalfE(e)); }catch(x){} if(!b)return false; const wk=(G.day-q.d)/7, pace=.18+.06*Math.min(5,effSkill(b.s)); return u01('rfreq',String(e.i)+':'+q.d)<Math.min(1,wk*pace*(b.own?1:.5)*(b.hf??1)); }
function rfReqSet(o){ if(!o||!o.pos||!o.sty)return '포지션과 유형을 고르세요.'; G.rfReq={pos:o.pos,sty:o.sty,lg:o.lg||'all',d:G.day}; G.rfReqSeen={}; return ''; }
function rfReqLabel(q){ q=q||G.rfReq; if(!q)return ''; return [q.lg&&q.lg!=='all'?(OVL_LBL[q.lg]||q.lg):'',(RF_POS.find(x=>x[0]===q.pos)||[0,q.pos])[1],RF_STY_L[q.sty]||q.sty].filter(Boolean).join(' · '); }

const RF_AGE=[[99,'나이 무관'],[25,'25세 이하'],[28,'28세 이하'],[31,'31세 이하'],[34,'34세 이하']];
const RF_PAY=[[0,'연봉 무관'],[20,'20만 달러 이하'],[50,'50만 달러 이하'],[80,'80만 달러 이하'],[100,'100만 달러 이하'],[150,'150만 달러 이하']];
/* 필터 하나(owner 12-01: 조건을 쌓지 말고 바꾸면 바로, 기본은 전체 선수). G.recF[0]에 저장해 주간 알림에도 쓴다 */
const RF_DEF={lg:'all',pos:'all',age:99,pay:0,open:0,sty:'all',aq:0}; /* aq: Asian-quota eligible only (cafe 12-09) */
function rfList(){ return G.recF=Array.isArray(G.recF)?G.recF:[]; }
function rfCur(){ const L=rfList(); if(!L[0])L[0]={...RF_DEF}; for(const k in RF_DEF)if(L[0][k]==null)L[0][k]=RF_DEF[k]; if(L.length>1)L.length=1; return L[0]; }
const rfIsDef=f=>Object.keys(RF_DEF).every(k=>String(f[k])===String(RF_DEF[k]));
function rfSet(k,v){ const f=rfCur(); if(!(k in RF_DEF))return; f[k]=k==='lg'||k==='pos'||k==='sty'?String(v):+v||0; if(k==='age'&&!f.age)f.age=99; }
function rfReset(){ G.recF=[{...RF_DEF}]; }
function rfPosOk(e,pos){ if(!pos||pos==='all')return true; if(pos==='SP'||pos==='RP')return !!e.P&&((e.ro==='SP')===(pos==='SP')); if(e.P)return false; const p=e.ps;
  return pos==='C'?p==='C':pos==='IF'?['2B','3B','SS'].includes(p):pos==='OF'?['LF','CF','RF'].includes(p):pos==='1B'?['1B','DH'].includes(p):p===pos; }
/* cafe 12-09 마인2라 ("can scouts find Asian-quota players?"): the overseas candidate pool (G.ovp: NPB 1군·2군, CPBL, 트리플A, 멕시코리그) is where
   Asian-quota players come from; NPB/CPBL roster regulars are under contract or paid far above the cap. Scouts covering that league now find pool
   players too (same knowledge/visibility rule, wkView), and the existing inquiry (ovqTarget 'pool') brings them to the market. Read-only views
   {...e, lg, pool:1}; the pool itself is unchanged. AI clubs already draw from the same pool (ovpPick), so this only shows the user what scouts see. */
function rfPoolRows(){ const out=[]; for(const e of (G.ovp&&G.ovp.L)||[]){ if(!e||e.i==null)continue; const lg=ovlKey(e.l); if(lg&&WK.reg[lg])out.push(Object.assign({},e,{lg,pool:1})); } return out; }
const rfKind=e=>e&&e.pool?(e.k?'아시아':'용병'):ovqRosterKind(e);
function rfWhy(e){ return e&&e.pool?ovqWhy(G.user,e.i):ovqRosterWhy(e); }
function rfQuote(e){ if(!e||!e.pool)return ovqRosterQuote(e); return fAsk({foreign:rfKind(e),isP:!!e.P,r:e.r,role:e.ro,pos:e.ps,age:e.a,mlbG:e.m||0,prevLvl:e.l,flaw:e.fl}); }
function rfRowsAll(){ const M=new Map(); for(const e of [...((G.wps&&G.wps.L)||[]),...(typeof ovrAll==='function'?ovrAll():[]),...rfPoolRows()])if(e&&!e.ret&&!e.out&&e.lg&&WK.reg[e.lg]&&!M.has(String(e.i)))M.set(String(e.i),e); return [...M.values()]; }
/* Agent-market candidate the player's side would turn away at once (same predicate as the negotiation refusal card: foListErr + foRefuseKind). Returns the reason text or ''. Read-only. */
function rfAgentClosed(p){ let e=''; try{ e=foListErr(p); }catch(x){} return e&&foRefuseKind(e)?e:''; }
function rfCovered(lg){ try{ return !!sbLgScout(lg); }catch(x){ return false; } }
function rfMatch(f,e){ if(!f||!e)return false; if(f.lg&&f.lg!=='all'&&e.lg!==f.lg)return false; if(!rfPosOk(e,f.pos))return false; if(f.age&&f.age<99&&!(e.a<=f.age))return false;
  if(f.aq){ let k=''; try{ k=rfKind(e); }catch(x){} if(k!=='아시아')return false; }
  if(f.open){ let why='x'; try{ why=rfWhy(e); }catch(x){} if(why)return false; }
  if(f.pay>0){ let q=Infinity; try{ q=rfQuote(e); }catch(x){} if(!(q<=f.pay*USD))return false; } return true; }
/* 필터에 맞는 선수. all: 스카우트가 없는 리그도 포함(화면 기본), 아니면 그 리그를 보는 스카우트가 있을 때만(주간 알림). [{e,cov}] */
/* 발견한 선수만(owner 12-01: 전부 보이면 찾는 재미가 없다): 리그 지식이 그 선수의 눈에 띄는 정도(wkThr)를 넘었거나(wkView hide 아님), 단장이 직접 관찰 명단에 올린 선수(ovwOn). 간판은 늘 보인다 */
function rfFound(e){ try{ if(typeof ovwOn==='function'&&ovwOn(e.i))return 'watch'; if(rfReqHit(e))return 'req'; if(typeof agcIntroduced==='function'&&agcIntroduced(e.i))return 'agency'; return wkView(G.user,e).s!=='hide'?'scout':''; }catch(x){ return ''; } }
function rfRows(all){ if(G.unemp)return []; const f=rfCur(), cov={}, out=[]; let hid=0;
  for(const e of rfRowsAll()){ if(cov[e.lg]==null)cov[e.lg]=rfCovered(e.lg); if(!all&&!cov[e.lg])continue; if(!rfMatch(f,e))continue; const src=rfFound(e); if(!src){ hid++; continue; } out.push({e,f,cov:cov[e.lg],src}); } out.hid=hid; return out; }
const rfLabel=f=>[f.lg&&f.lg!=='all'?(OVL_LBL[f.lg]||f.lg):'전체 리그',(RF_POS.find(x=>x[0]===f.pos)||RF_POS[0])[1],f.age&&f.age<99?`${f.age}세 이하`:'',f.pay>0?`${f.pay}만 달러 이하`:'',f.open?'지금 문의 가능':'',f.aq?'아시아쿼터 대상':''].filter(Boolean).join(' · ');
/* 매주 새 추천 알림(우리 구단만). 처음 본 선수만 센다(G.recSeen) */
function rfReqDaily(){ const q=G.rfReq; if(!q||(G.day-q.d)%7||G.day===q.d)return; const seen=G.rfReqSeen=G.rfReqSeen||{}, nw=[]; for(const e of rfRowsAll()){ if(seen[e.i]||!rfReqHit(e))continue; seen[e.i]=G.day; nw.push(e); }
  { const live=new Set(); for(const e of [...((G.wps&&G.wps.L)||[]),...(typeof ovrAll==='function'?ovrAll():[])])if(e)live.add(String(e.i)); if(live.size)for(const k of Object.keys(seen))if(!live.has(k))delete seen[k]; } /* save size: forget players gone from the world lists (rfReqSet also resets the map). Raw lists, so a player who is only flagged out/retired is not re-announced */
  if(!nw.length)return; const L=nw.slice(0,8).map(e=>`· ${e.n} (${OVL_LBL[e.lg]||e.lg} · ${typeof wpsPos==='function'?wpsPos(e):''} · ${e.a}세)`);
  mail('스카우트팀',`요청하신 ${rfReqLabel(q)} ${nw.length}명을 찾았습니다`,`요청: ${rfReqLabel(q)}\n\n${L.join('\n')}${nw.length>8?`\n· 외 ${nw.length-8}명`:''}\n\n스카우트 > 영입 집중에 '요청 발견'으로 올렸습니다. 관찰 명단에 올리면 능력 범위가 더 좁아집니다.`,{kind:'스카우트',acts:[{l:'후보 보기',a:'rfOpen',v:'1'}]}); }
function rfDaily(){ if(WORLD_BUILD>0||G.unemp)return; try{ rfReqDaily(); }catch(x){} if(!rfList().length||rfIsDef(rfCur()))return; /* 필터를 좁혀 둔 때만(전체면 알림이 너무 많다) */ if(G.day-(G.rfLast??-99)<7)return; G.rfLast=G.day;
  const seen=G.recSeen=G.recSeen||{}, R=rfRows(), nw=R.filter(r=>!seen[r.e.i]); for(const r of R)seen[r.e.i]=G.day;
  for(const k of Object.keys(seen))if(G.day-seen[k]>400)delete seen[k]; /* 오래 안 보인 선수는 잊는다(저장 크기) */
  if(!nw.length)return; const L=nw.slice(0,8).map(r=>`· ${r.e.n} (${OVL_LBL[r.e.lg]||r.e.lg} · ${typeof wpsPos==='function'?wpsPos(r.e):''} · ${r.e.a}세) — ${rfLabel(r.f)}`);
  mail('스카우트팀',`영입 집중 추천 ${nw.length}명`,`영입 집중 조건에 맞는 새 선수입니다.\n\n${L.join('\n')}${nw.length>8?`\n· 외 ${nw.length-8}명`:''}\n\n스카우트 > 영입 집중에서 우리 선수단과 비교한 추천 등급과 함께 볼 수 있습니다.`,{kind:'스카우트',acts:[{l:'스카우트 추천 보기',a:'rfOpen',v:'1'}]}); }
