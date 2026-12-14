/* editor-safe 12-13 (cafe: an editor "super team" save postponed its last game every day until Nov 29).
   League emergency registration. Used only where a season game would otherwise be postponed (07_daily playDay, after the
   club's own entry fix failed), so healthy clubs and new worlds are untouched:
   1) emgSign: a club whose whole roster (futures incl., not away, not developmental) has fewer than EMG_B healthy position players
      or fewer than EMG_P healthy pitchers signs the missing minimum from unattached domestic free agents, best OVR first (id breaks
      ties), at the minimum salary for one season. The user club gets a mail. No FA with compensation (faLeft) or on waivers.
   2) emgEntry: if the 1군 entry still lacks EMG_B healthy position players or a healthy pitcher, healthy club players are called up
      even mid-series (injured or away entries go down first; over the limit only when nobody can go down).
   simFailNote: a game that still fails keeps its cause (error, code location, per-club counts, players in odd states) in G.simFail
   (last 10, saved, so the next report's save shows it) and console.error.
   Same rule for every club; no RNG; off while the world is built. */
const EMG_B=9, EMG_P=1, EMG_POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
const emgCan=p=>healthy(p)&&!p.ys&&!(p.joinY>G.year)&&psOk(p);
function emgShort(t){ const E=playersOf(t).filter(emgCan); return {b:Math.max(0,EMG_B-E.filter(p=>!p.isP).length),p:Math.max(0,EMG_P-E.filter(p=>p.isP).length)}; }
function emgPool(){ return Object.values(G.players).filter(p=>isFree(p)&&!p.faLeft&&!p.wv&&!p.retired&&!p.ys&&healthy(p)&&!isAway(p)).sort((a,b)=>(ovr(b)-ovr(a))||(a.id-b.id)); }
function emgSign(t,day){ if(WORLD_BUILD>0||!G.teams[t])return []; const need=emgShort(t); if(!need.b&&!need.p)return [];
  const pool=emgPool(), got=[];
  for(const [isP,n] of [[false,need.b],[true,need.p]])for(const p of pool.filter(q=>!!q.isP===isP).slice(0,n)){
    p.team=t; p.sal=MIN_SAL; p.yrs=1; p.joinY=undefined; p.e1=false; for(const k of ['freeSince','freeDay','relT','relD','tryK','retOwn'])delete p[k];
    p.emg={y:G.year,d:day}; mvLog('리그 긴급 등록',p,null,t,`연 ${money(MIN_SAL)}`,MIN_SAL); story(p,`리그 긴급 등록으로 ${tname(t)}와(과) 임시 계약`,'move'); got.push(p); }
  if(!got.length)return got; G.mvN=(G.mvN||0)+1;
  const L=got.map(p=>`${p.name}(${posLabel(p)})`).join(', ');
  try{ wire('리그',`${tname(t)}, 경기에 나설 선수가 모자라 리그 긴급 등록 ${got.length}명(${L})`,{tid:t}); }catch(e){}
  if(t===G.user&&!G.unemp)try{ mail('운영팀',`리그 긴급 등록 ${got.length}명`,`${dmd(day)} 경기에 나설 건강한 선수가 모자라(야수 ${EMG_B}명·투수 ${EMG_P}명 기준) 리그가 무적 선수 중 능력 순으로 최소 인원만 임시 계약했습니다: ${L}. 연봉은 최저 연봉, 계약은 이번 시즌까지입니다. 선수를 영입하거나 부상자가 돌아오면 방출해도 됩니다.`,{}); }catch(e){}
  return got; }
function emgEntry(t){ if(!entryOn()||!G.teams[t])return 0; const lim=entryLimit(); let n=0;
  for(let g=0;g<EMG_B+EMG_P+2;g++){ const PS=playersOf(t), E=PS.filter(p=>p.e1), H=E.filter(p=>healthy(p)); const nb=EMG_B-H.filter(p=>!p.isP).length, np=EMG_P-H.filter(p=>p.isP).length; if(nb<=0&&np<=0)break;
    const wantP=np>0, c=PS.filter(p=>!p.e1&&!!p.isP===wantP&&emgCan(p)).sort((a,b)=>(ovr(b)-ovr(a))||(a.id-b.id))[0]; if(!c)break;
    if(E.length>=lim){ const out=E.filter(p=>!healthy(p)).sort((a,b)=>a.id-b.id)[0]; if(out){ out.e1=false; out.downDay=G.day; } }
    c.e1=true; c.upDay=G.day; n++; }
  return n; }
function emgRescue(h,a,day){ if(WORLD_BUILD>0)return 0; let n=0; for(const t of [h,a]){ try{ n+=emgSign(t,day).length; }catch(e){ console.error('리그 긴급 등록 실패',t,e); } try{ n+=emgEntry(t); }catch(e){ console.error('긴급 콜업 실패',t,e); } } return n; }
function simDiag(t){ const P=playersOf(t), E=P.filter(p=>p.e1), bad=[];
  for(const p of Object.values(G.players)){ if(p.team!==t)continue; const w=[];
    if(!p.r||typeof p.r!=='object')w.push('능력치 없음'); else if(Object.values(p.r).some(v=>typeof v!=='number'||!isFinite(v)))w.push('능력치 값 이상');
    if(!p.isP&&!EMG_POS.includes(p.pos))w.push('포지션 '+p.pos); if(p.e1&&isAway(p))w.push('1군 등록 중 이탈'); if(p.e1&&!healthy(p))w.push('1군 등록 중 부상·정지'); if(p.e1&&p.ys)w.push('육성 선수 1군 등록');
    if(w.length&&bad.length<8)bad.push({id:p.id,n:p.name,w:w.join(',')}); }
  return {t,b:P.filter(p=>!p.isP&&emgCan(p)).length,p:P.filter(p=>p.isP&&emgCan(p)).length,e1:E.length,e1b:E.filter(p=>!p.isP&&healthy(p)).length,e1p:E.filter(p=>p.isP&&healthy(p)).length,bad}; }
function simFailNote(day,h,a,e){ const msg=String(e&&e.message||e).slice(0,200), at=String(e&&e.stack||'').split('\n').slice(1,3).map(s=>s.trim()).join(' | ').slice(0,240);
  let s=[]; try{ s=[simDiag(h),simDiag(a)]; }catch(x){}
  const rec={y:G.year,d:day,h,a,msg,at,s}, L=G.simFail=Array.isArray(G.simFail)?G.simFail:[]; L.push(rec); if(L.length>10)L.splice(0,L.length-10);
  try{ console.error('경기 처리 실패 원인',dmd(day),h,a,JSON.stringify(rec)); }catch(x){}
  try{ if(typeof teleEv==='function')teleEv('sim_error',{msg:msg.slice(0,120),at:at.slice(0,120)}); }catch(x){}
  return rec; }
/* Old saves (load only; savePrepareGame also runs migrateDraft, so not while saving): 1군 flags on players no longer on a club go,
   and a club whose entry lacks 9 healthy position players or a healthy pitcher calls up from its own players. Idempotent, no RNG. */
function emgLoadFix(){ if(!G||!G.players||!Array.isArray(G.teams)||(typeof _saveGStage!=='undefined'&&_saveGStage))return 0; let n=0;
  for(const p of Object.values(G.players))if(p.e1&&(p.team==null||p.retired)){ p.e1=false; n++; }
  if(G.cal&&period()==='season')for(const t of G.teams)n+=emgEntry(t.id);
  return n; }
