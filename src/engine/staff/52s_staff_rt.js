/* ===== Ratings S2 (12-15, docs/claude/RATINGS-PLAN-1213.md): staff on the 1~100 screen in three groups 기술 · 정신 · 안목 =====
   Coaches, managers and medical staff. Display only: every value is a value the engine already reads
   (CAB via trnCoachV/coachSync, staffProfile mental via staffQuality/coachToolV0, manager disc/tac/rest/eye, medical ab via medAb).
   Nothing is stored, no RNG, no save migration. coachToolMult (.85~1.18) kept after the 12-16 measurement (see 52_staff_profiles).
   Mental numbers are shown for our own staff only; other clubs and candidates keep the word (owner 11-13 rule for outsiders).
   Effects are step words (약간/조금/꽤/크게) from the engine weight of each value; the explanation stays in the ? tooltip. */
const SRT_G=[['tech','기술'],['mind','정신'],['eye','안목']];
/* x: signed share the value moves its engine term against an average person (coach growth term, staffQuality, ...) */
const srtStep=x=>{ const a=Math.abs(+x||0); return a<.003?'':a<.012?'약간':a<.03?'조금':a<.06?'꽤':'크게'; };
/* coach CAB weights in trnCoachV (skill .6 / approach .25 / com .1 / teach .05) and coachSync (ana .2 of sk), per point over 55, /200 = coachToolMult slope */
const SRT_CW={stf:.6,ctl:.6,sta:.6,con:.6,pow:.6,eye:.6,def:.6,spd:.6,cat:.6,ifd:.6,ofd:.6,mech:.12,pitch:.12,yng:.25,vet:.25,com:.1,teach:.05,ana:.2,rehab:.4,str:.3};
const SRT_CH={stf:'구위 성장',ctl:'제구 성장',sta:'체력 성장·부상 예방',con:'컨택 성장',pow:'장타 성장',eye:'선구 성장',def:'수비 성장',spd:'주루 성장·추가 진루 판단',cat:'포수 수비 성장·볼 배합',ifd:'내야 수비 성장',ofd:'외야 수비 성장',mech:'제구 훈련 보조',pitch:'구위 훈련 보조',yng:'25세 이하 선수 성장',vet:'30세 이상 선수 성장',com:'지도 전달·선수단 분위기',teach:'지도 전달',ana:'경기 지도력(볼 배합·주루 판단 포함)',rehab:'재활 기간',str:'근력 성장'};
const SRT_MH={pro:'모든 지도·업무의 질',pat:'젊은 선수 지도',adapt:'새 보직·새 구단 적응'};
const srtOwn=tid=>tid!=null&&tid===G.user&&!G.unemp;
function srtRow(g,k,l,v,x,help,o){ o=o||{}; const hid=v==null; return {g,k,l,v,x:hid?0:x,w:hid?'':srtStep(x),help,focus:!!o.focus,word:o.word||''}; } /* a value shown as a word gives no effect word either (no hidden direction) */
/* rows: [{g,k,l,v,x,w,help,focus,word}] — v is the internal value (UI shows dv(v)); v=null means the value is shown as a word */
function staffRtRows(s,kind,tid){ if(!s)return []; const own=srtOwn(tid), R=[];
  if(kind==='coach'){ const a=cAb(s), D=CDOM[s.role]||['teach'];
    const tech=[...new Set([...D,'yng','com','teach'])].filter(k=>k!=='ana');
    if(['cn','fn'].includes(s.role)&&typeof cStr==='function')tech.unshift('str');
    for(const k of tech){ const v=k==='str'?cStr(s):a[k]; R.push(srtRow('tech',k,k==='str'?'근력 강화':CAB[k],v,(v-55)*(SRT_CW[k]||.1)/200,SRT_CH[k]||'',{focus:D.includes(k)})); }
    const M=staffProfile(s,'coach').mental, mx={pro:(M.pro-50)/2000,pat:(M.pat-50)/6000+(M.pat-50)*.025*.6/200,adapt:(M.adapt-50)/5000};
    for(const k of ['pro','pat','adapt'])R.push(srtRow('mind',k,STAFF_MENTAL[k],own?M[k]:null,mx[k],SRT_MH[k],{word:staffTraitWord(M[k])}));
    R.push(srtRow('eye','ana',CAB.ana,a.ana,(a.ana-55)*SRT_CW.ana/200,SRT_CH.ana,{focus:D.includes('ana')}));
    return R; }
  if(kind==='mgr'){ mgrAttr(s); const x=v=>((v??50)-50)/500;
    R.push(srtRow('tech','tac','운영',s.tac,x(s.tac),'경기 중 판단(작전·교체 타이밍)'));
    R.push(srtRow('tech','rest','휴식 관리',s.rest,x(s.rest),'주전 피로·부상 관리'));
    R.push(srtRow('mind','disc','장악력',s.disc,x(s.disc),'선수단 기강·불만 관리'));
    R.push(srtRow('eye','eye','안목',s.eye,x(s.eye),'유망주·선수 평가 정확도'));
    return R; }
  if(kind==='med'){ const D=MEDDOM[s.role]||[], x=v=>(v-55)/400; /* only the values medAb reads for this seat (md: dx·trt, at: trt·rehab); 소통 stays in the old chips */
    const H={dx:'큰 부상 조기 발견·결장 예상 범위',trt:s.role==='md'?'진통제 투혼 악화 확률':'재발 예방',rehab:'재활 기간·바깥 재활·복귀 뒤 감각'};
    for(const k of D)R.push(srtRow(k==='dx'?'eye':'tech',k,MEDAB[k],s.ab[k],x(s.ab[k]),H[k],{focus:true}));
  return R; }
  return R; }
