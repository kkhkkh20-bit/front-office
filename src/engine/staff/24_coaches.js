const STAFF_RET_AGE=70; /* 감독·코치 은퇴 나이: 이 나이부터 재계약·연장을 하지 않는다. 우리·AI 같음(dddddd 11-15) */
/* 겨울 결산(나이·계약 연수를 센 뒤) 은퇴 판정: 70세부터 계약이 끝나면, 72세부터는 계약이 남아도 은퇴한다. 정식 코치·보조 코치 같은 규칙(검수 11-17 #268) */
const staffRetNow=c=>(c.age||0)>=STAFF_RET_AGE&&(c.yrs<=0||(c.age||0)>=STAFF_RET_AGE+2);
/* ===== 코치진과 감독 사단 =====
 지도력(sk): 1군 경기력에 작게 영향. 육성력(dv): 맡은 선수들의 성장 속도.
 사단: 감독과 함께 다니는 코치 묶음. 같은 사단이면 손발이 맞아 실력이 더 나온다(+6). 고집 센 감독은 남의 코치와 덜 맞는다(-2). */
/* 코치 편제: 기존19자리에서26자리로 확장. 1군14명, 2군 감독·코치8명, 잔류·재활4명.
   추가 보직은 기존 담당자의 지도 비중을 나눠 가진다. 사람 수만으로 보너스를 중복 합산하지 않는다. */
const CROLE={hc:{l:'수석코치',g:1,d:'감독 보좌 · 선수단 분위기'},pc:{l:'투수코치',g:1,d:'투수 경기력·성장(선발 중심)'},bp:{l:'불펜코치',g:1,d:'구원 투수 경기력·성장'},bc:{l:'타격코치',g:1,d:'타자 경기력·성장'},ab:{l:'보조 타격코치',g:1,d:'타자 경기력·성장 보조'},cc:{l:'배터리코치',g:1,d:'포수 수비 성장·볼 배합·투수 제구'},rc:{l:'작전·3루 주루코치',g:1,d:'주루 성장·도루·추가 진루 판단'},r1:{l:'1루 주루코치',g:1,d:'주루 판단 보조·도루 스타트'},dc:{l:'수비코치',g:1,d:'내외야 수비'},cn:{l:'S&C·컨디셔닝코치',g:1,d:'근력·체력 강화 · 부상 예방 · 시즌 후반 피로 관리'},tc:{l:'퀄리티컨트롤코치',g:1,d:'데이터로 경기 준비 · 1군 경기력 보조'},
  fm:{l:'2군 감독',g:2,d:'2군 선수 전체 성장'},fp:{l:'2군 투수코치',g:2,d:'2군 투수 성장'},fb:{l:'2군 타격코치',g:2,d:'2군 타자 성장'},fd:{l:'2군 수비·주루코치',g:2,d:'2군 야수 수비·주루 성장'},fc:{l:'2군 배터리코치',g:2,d:'2군 포수 성장'},rs:{l:'잔류군 투수코치',g:2,d:'3군(2군 등판이 거의 없는) 투수 성장 주담당 · 2군 투수 성장 보조'},rb:{l:'잔류군 타격코치',g:2,d:'3군(2군 출전이 거의 없는) 타자 성장 주담당 · 2군 타자 성장 보조'},rh:{l:'재활군 코치',g:2,d:'3군 재활(장기 부상) 선수 회복 · 부상 후유증 회복 · 부상 예방 보조'}};
Object.assign(CROLE,{ap:{l:'보조 투수코치',g:1,d:'선발·불펜 투구폼 교정과 개별 구종 지도'},ic:{l:'내야 수비코치',g:1,d:'내야수 수비 성장·경기 수비 준비'},oc:{l:'외야 수비코치',g:1,d:'외야수 수비 성장·경기 수비 준비'},fh:{l:'2군 수석코치',g:2,d:'2군 선수 지도 전달·육성 지원'},fr:{l:'2군 주루코치',g:2,d:'2군 주루 성장·번트 작전 지도'},fn:{l:'2군 S&C·컨디셔닝코치',g:2,d:'2군 근력·체력 성장·부상 예방'},rd:{l:'잔류군 수비코치',g:2,d:'3군 야수 수비 성장 주담당 · 2군 야수(포수 제외) 수비 보조'}});
const CKEYS=Object.keys(CROLE), COACH_EXTRA_ROLES=['ap','ic','oc','fh','fr','fn','rd'], CBASE=CKEYS.filter(k=>!COACH_EXTRA_ROLES.includes(k));
const CCAR=['프랜차이즈 스타 출신','국가대표 코치 경력','미국 마이너리그 연수','일본 코치 연수','전력분석원 출신','2군에서 오래 지도','우승 코치진 출신','무명 선수 출신 지도자'];
/* 코치 세부 능력(20~80): 자리마다 보는 능력이 다르다. 지도력(sk)·육성력(dv)은 맡은 자리의 세부 능력에서 나온다.
   훈련 집중 항목은 분야 지도60%·연령별 육성25%·소통10%·지도 전달5%로 계산한다. 소통은 수석코치일 때 선수단 기분에, 데이터 분석은 지도력에 조금 들어간다 */
const CAB={stf:'구위 지도',ctl:'제구 지도',sta:'체력 관리',con:'컨택 지도',pow:'장타 지도',eye:'선구 지도',def:'수비 지도',spd:'주루 지도',cat:'포수 지도',yng:'유망주 육성',com:'소통',ana:'데이터 분석'};
const CAB_BASE=Object.keys(CAB);
Object.assign(CAB,{ifd:'내야 수비 지도',ofd:'외야 수비 지도',bnt:'번트 지도',mech:'투구폼 교정',pitch:'구종 지도',rehab:'재활 지도',vet:'베테랑 관리',teach:'지도 전달'});
const CAB_GROUPS=[['투구 지도',['stf','ctl','mech','pitch']],['타격·주루',['con','pow','eye','bnt','spd']],['수비',['def','ifd','ofd','cat']],['육성·관리',['sta','yng','vet','teach','com','ana','rehab']]];
const CDOM={pc:['stf','ctl','sta'],fp:['stf','ctl','sta'],bp:['stf','ctl'],cc:['cat','ctl'],fc:['cat','ctl'],bc:['con','pow','eye'],fb:['con','pow','eye'],ab:['con','eye'],rc:['spd'],dc:['def'],fd:['def','spd'],cn:['sta'],r1:['spd'],tc:['ana','com'],rh:['sta'],rs:['stf','ctl'],rb:['con','eye'],hc:['com','ana'],fm:['yng','com']};
Object.assign(CDOM,{ap:['mech','pitch','ctl'],ic:['ifd','def'],oc:['ofd','def'],fh:['teach','yng','com'],fr:['spd','bnt'],fn:['sta','rehab'],rd:['ifd','ofd','def']});
function coachSync(c){ const a=cAb(c), D=CDOM[c.role]||['teach']; const dom=avg(D.map(k=>a[k])); c.sk=Math.round(clamp(dom*.8+a.ana*.2,30,90)); c.dv=Math.round(clamp(dom*.5+a.yng*.5,30,90)); }
/* 예전 저장의 코치: 지금 지도력·육성력은 그대로 두고 세부 능력만 그에 맞춰 나눈다 */
function cAb(c){ if(!c)return null; if(c.ab&&Object.keys(CAB).every(k=>Number.isFinite(c.ab[k])))return c.ab;
  const h=k=>hn('cab'+k,String(c.id)), D=CDOM[c.role]||[], a={...(c.ab||{})};
  for(const k of CAB_BASE)if(!Number.isFinite(a[k]))a[k]=clamp(Math.round(46+h(k)*7),25,85);
  if(!c.ab){D.filter(k=>CAB_BASE.includes(k)).forEach(k=>a[k]=clamp(Math.round((c.sk??50)+h('d'+k)*6),25,88));a.yng=clamp(Math.round((c.dv??50)*2-avg(D.filter(k=>CAB_BASE.includes(k)).map(k=>a[k]).concat(D.some(k=>CAB_BASE.includes(k))?[]:[c.sk??50]))),25,88);}
  const source={ifd:a.def,ofd:a.def,bnt:a.con*.5+a.spd*.5,mech:a.ctl,pitch:a.stf,rehab:a.sta,vet:a.com*.5+a.yng*.5,teach:a.com*.5+a.yng*.5};
  for(const [k,v]of Object.entries(source))if(!Number.isFinite(a[k]))a[k]=clamp(Math.round(v+h('extra:'+k)*5),25,90);
  return a; /* 조회는 저장·난수를 바꾸지 않는다. coachFill이 옛 저장을 명시적으로 옮긴다. */ }
function cGrow(c,d){ c.ab={...cAb(c)}; for(const k of new Set(CDOM[c.role].concat('yng')))c.ab[k]=clamp(c.ab[k]+d,25,90); c.sk=clamp(c.sk+d,30,90); c.dv=clamp(c.dv+d,30,90); }
/* cafe 12-19: coaches lose touch with age like scouts/analysts (stYear in 51_staff_league: a winter roll that grows with age). From CAGE_FROM a winter
   may cost 1-3 points of 지도·육성 and the role skills (cGrow), 35% a winter at 62-65 and 50% from 66. OB coaches already fall from 61 in obYear, so they are skipped.
   Same for every club, the market carry and assistants; hashed draws only (no main R() calls); never during world build or with staff off; once per coach a year (c.agY).
   Old saves need no migration: the first winter after the update applies it. */
const CAGE_FROM=62, CAGE_P=a=>a>=66?.5:a>=CAGE_FROM?.35:0;
function cAgeFall(c){ if(!c||c.ob||(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)||staffOff()||!CDOM[c.role]||(c.age||0)<CAGE_FROM||c.agY===G.year)return 0; c.agY=G.year;
  const x=withRng(rngHash('cAgeFall',G.year,String(c.id)),()=>[R(),R()]); if(x[0]>=CAGE_P(c.age))return 0; const d=1+Math.floor(x[1]*3); cGrow(c,-d); return d; }
/* Owner 11-26: coaches were too good across the board. Once the game runs (not world build, after the first played day) every newly made coach is 5 points lower in his domain and 3 in youth work; arithmetic only, the RNG sequence is unchanged. Existing coaches stay; the league average drifts down as new ones replace them. */
const CM_LOW=()=>typeof WORLD_BUILD!=='undefined'&&!WORLD_BUILD&&!!G&&!!G.aiTruth&&!G._cmOff?5:0; /* G._cmOff: test-only switch */
function mkCoach(role,o){ o=o||{}; const b=o.boost||0, lo=CM_LOW(); const L=N(53,8)+b; const a={}; for(const k of CAB_BASE)a[k]=N(45,7); const D=CDOM[role];
  for(const k of D)a[k]=L+N(0,4); if(D.length>=2){ const s=pick(D); a[s]+=rnd(5,12); if(R()<.5){ const w=pick(D.filter(x=>x!==s)); a[w]-=rnd(3,9); } } else a[D[0]]+=rnd(0,6); /* 같은 자리라도 잘하는 분야가 다르다 */
  a.yng=N(CROLE[role].g===2?57:51,9)+b*.6; a.com=N(50,9)+(role==='hc'||role==='fm'?b*.4:0); a.ana=N(48,10)+(role==='hc'?b*.4:0);
  if(R()<.3){ const x=pick(CAB_BASE.filter(k=>!D.includes(k)&&k!=='yng')); a[x]+=rnd(8,15); } /* 자리 밖에도 강점이 있는 코치 */
  for(const k in a)a[k]=clamp(Math.round(a[k]),25,85);
  const c={id:'c'+Math.floor(R()*1e9),name:genName(),age:ri(36,63),role,ab:a,car:exCareer(role)+' · '+pick(CCAR),yrs:0,clan:o.clan||null}; c.ab={...cAb(c)}; coachSync(c); c.sal=round5(clamp(60+(Math.max(c.sk,c.dv)-50)*4.5+N(0,12),45,320)); staffAttach(c,'coach'); if(lo){ for(const k of D)c.ab[k]=clamp(c.ab[k]-lo,25,85); c.ab.yng=clamp(c.ab.yng-lo*.6,25,85); coachSync(c); c.sal=round5(clamp(c.sal-lo*4.5,45,320)); } /* lowered only after every random draw, so the RNG sequence is the same */ return c; }
/* 제구는 투구폼, 구위는 구종 지도를 함께 본다. 연령별 육성은26~29세에 섞고30세부터 베테랑 관리를 쓴다. */
/* 코치가 지금 일하는가: 자리에 있고(호출하는 쪽이 정함) 합류 시즌이 왔고(jy) 교육·연수로 떠나 있지 않다. 성장·세부 훈련·경기력·승격·내부 승격이 모두 이 기준을 쓴다(검수 11-17 #269~#271) */
/* owner 12-16: a coach signed (or re-signed) after the season for next season starts work at the finishing camp (Nov 5), as real staffs do; pay still starts next season. Every club alike; off while the world is built */
function staffEarlyJoin(c){ return !!c&&WORLD_BUILD<=0&&staffPending(c)&&(c.jy==null||c.jy<=G.year+1)&&(c.cs==null||c.cs<=G.year+1)&&G.day>=KD(11,5); }
/* 12-17 연수 QC #3: the one 'on duty' test. Training, coach study and delegation all read it: '' = at work, 'pending' = signed for next
   season and not yet at the Nov 5 wrap-up camp, 'away' = on a club-supported course, 'none' = empty seat */
function coachDuty(c){ if(!c)return 'none'; if(staffPending(c)&&!staffEarlyJoin(c))return 'pending'; if(c.sisAway>G.day)return 'away'; return ''; }
function coachActiveNow(c){ return !!c&&coachDuty(c)===''; }
/* 12-18 코치 계약 QC #1: a coach signed for next season no longer empties his seat. The incumbent he replaces keeps working it
   (G.coachStay[tid][role]={c,mkt}) until the joiner starts work (Nov 5 camp) or the season turns (coachYear), then leaves for the
   market. Severance and the contract-end record stay at signing. Every club alike (hireCoach, coachRelease, poach, staff offers). RNG-free. */
function coachStayOf(tid,role){ const S=G.coachStay&&G.coachStay[tid]; return S&&S[role]?S[role].c:null; }
function coachStayHold(tid,role,old,mkt,from){ if(!old||!CROLE[role]||WORLD_BUILD>0||!G.cal||G.rolled===G.year||ctStartS()<=G.year||staffPending(old))return false;
  const S=(G.coachStay=G.coachStay||{})[tid]=(G.coachStay[tid]||{}); S[role]={c:old,mkt:!!mkt,...(from?{f:1}:{})}; G.cmarket=(G.cmarket||[]).filter(x=>x!==old); return true; }
function coachStayGo(tid,role){ const S=G.coachStay&&G.coachStay[tid], r=S&&S[role]; if(!r)return null; delete S[role]; if(!Object.keys(S).length)delete G.coachStay[tid]; if(!Object.keys(G.coachStay).length)delete G.coachStay;
  const c=r.c; if(!c)return null; if(Object.values(G.coach||{}).some(C=>C&&Object.values(C).includes(c)))return c; /* he took another seat: only the record goes */
  c.clan=null; if(r.f){ c.from=tid; c.fromY=G.year; } G.cmarket=(G.cmarket||[]).filter(x=>x!==c); if(r.mkt&&(c.age||0)<STAFF_RET_AGE)G.cmarket.push(c); try{ interimLeft(c,tid); }catch(e){} return c; }
/* the incumbent leaves once the joiner works (or the seat is retaken by a working coach) or the season has turned (force: coachYear) */
function coachStaySettle(force){ const A=G.coachStay; if(!A)return 0; let n=0;
  for(const tid of Object.keys(A).map(Number))for(const role of Object.keys(A[tid]||{})){ const j=G.coach&&G.coach[tid]?G.coach[tid][role]:null;
    if(force||G.rolled===G.year||!team(tid)||(j&&coachDuty(j)!=='pending')){ coachStayGo(tid,role); n++; } }
  return n; }
/* The working staff of a club: a seat whose signed coach has not joined yet reads the incumbent who stays on. Effects use this; contracts use coachesOf */
function coachesWork(tid){ const C=coachesOf(tid), S=G.coachStay&&G.coachStay[tid]; if(!S)return C; let o=null;
  for(const k in S){ const j=C[k]; if(S[k]&&S[k].c&&(!j||coachDuty(j)==='pending'))(o||(o={...C}))[k]=S[k].c; } return o||C; }
/* 12-18 코치 계약 QC #2: one eligibility test for every move path (role change coachMoveTerms, promotion promoteTerms and its swap).
   self: the coach asked to move; otherwise the coach in the target seat who would be swapped into 'seat'. A coach on a course or not yet joined is never moved */
function coachMoveWhy(x,seat,self){ if(!x||(coachActiveNow(x)&&(self||!staffPending(x))))return ''; const away=x.sisAway>G.day&&!staffPending(x); /* a signed joiner in the target seat is never swapped, even after the Nov 5 early join (as before) */
  if(self)return away?`${x.name} 코치는 교육·연수 중이라(${dmd(x.sisAway)} 복귀) 지금 보직을 옮길 수 없습니다. 복귀한 뒤 옮기세요.`:`${x.name} 코치는 아직 합류 전이라(${x.jy??x.cs} 시즌 합류) 지금 보직을 옮길 수 없습니다.`;
  return away?`${CROLE[seat].l} ${x.name} 코치가 교육·연수 중이라 맞바꿀 수 없습니다.`:`${CROLE[seat].l}에는 합류 전인 ${x.name} 코치가 계약돼 있습니다.`; }
const coachStayAll=()=>Object.values(G.coachStay||{}).flatMap(S=>Object.values(S||{}).map(r=>r&&r.c)).filter(Boolean);
/* old saves (12-18 QC #1): a seat emptied in this postseason by a next-season signing gets its incumbent back if he is still unsigned in the
   market. Found by the same-day '계약 종료' + '영입' records of that seat. Idempotent (he leaves the market), RNG-free */
function coachStayMigrate(){ if(!G.coach||!G.cal||G.rolled===G.year||!(G.day>G.cal.end))return 0; let n=0;
  for(const t of G.teams||[]){ const C=G.coach[t.id], H=(G.clubHist&&G.clubHist[t.id])||[]; if(!C)continue;
    for(const k of CKEYS){ const j=C[k]; if(!j||coachDuty(j)!=='pending'||coachStayOf(t.id,k))continue; const l=CROLE[k].l;
      const hired=H.filter(e=>e.y===G.year&&e.d>G.cal.end&&typeof e.t==='string'&&e.t.startsWith(j.name+' '+l+' 영입')).map(e=>e.d); if(!hired.length)continue;
      const x=(G.cmarket||[]).filter(c=>c&&c.role===k&&c!==j&&(c.yrs||0)<=0&&(c.res==null||c.res===t.id)&&!coachStayAll().includes(c)&&H.some(e=>e.y===G.year&&hired.includes(e.d)&&typeof e.t==='string'&&e.t.startsWith(c.name+' '+l+' 계약 종료'))).pop();
      if(!x)continue; const S=(G.coachStay=G.coachStay||{})[t.id]=(G.coachStay[t.id]||{}); S[k]={c:x,mkt:true}; G.cmarket=G.cmarket.filter(c=>c!==x); n++; } }
  return n; }
function trnCoachV(c,tid,k,p){ if(staffOff())return STAFF_AVG; if(!coachActiveNow(c))return 45; const a=cAb(c), veteran=p?clamp((p.age-25)/5,0,1):0;
  const skill=k==='ctl'?a.ctl*.8+a.mech*.2:k==='stf'?a.stf*.8+a.pitch*.2:(a[k]??c.dv), approach=a.yng*(1-veteran)+a.vet*veteran;
  const base=skill*.6+approach*.25+a.com*.1+a.teach*.05;
  return (base+(effC(c,tid,'dv')-c.dv))*staffQuality(c,'coach',tid); }
/* 잘하는 분야·약한 분야 */
function cStrong(c){ const a=cAb(c); return Object.keys(CAB).filter(k=>a[k]>=60).sort((x,y)=>a[y]-a[x]).slice(0,2); }
function cWeak(c){ const a=cAb(c); return (CDOM[c.role]||[]).filter(k=>a[k]<45); }
function mkClan(m){ // 이름난 감독은 사단을 거느린다
  const n=m.fame>=80?5:m.fame>=70?4:m.fame>=55?2:0; if(!n)return [];
  const roles=['hc',...legacyDrawOrder(['pc','bc','cc','rc','dc','fm','bp','ab'])].slice(0,n);
  return roles.map(r=>mkCoach(r,{clan:m.id,boost:3})); }
function coachesOf(tid){ return (G.coach&&G.coach[tid])||{}; }
function effC(c,tid,k,plan){ if(!plan&&staffOff())return STAFF_AVG; /* 12-16 staff off: every seat reads the average (24n) */ if(!c||c.sisAway>G.day||(!plan&&!coachActiveNow(c)))return 45; /* plan: 영입·비교 화면은 합류한 뒤 일할 값으로 본다(다음 시즌 합류 코치를 빈자리 값 58로 보여 궁합 탓처럼 보이던 문제, 카페 11-09) */ /* 해외 연수 중이거나 다음 시즌부터 합류하는 코치는 빈자리와 같다(검수 11-09zv #12) */ const m=G.mgr[tid]; let v=c[k||'sk']; if(c.ovc)v-=ovmCoachAdapt(c); /* 12-19: overseas clan coach's first season (89f) */ if(m&&c.clan&&c.clan===m.id)v+=6; else if(m&&(m.ego||0)>=70)v-=2; return v; }
function clanCount(tid){ const m=G.mgr[tid]; if(!m)return 0; return Object.values(coachesOf(tid)).filter(c=>c&&c.clan===m.id).length; }
/* 옛 저장: 새로 생긴 코치 자리(불펜·보조 타격·컨디셔닝·2군 수비주루·2군 배터리)를 채운다. undefined만 채우고, 사용자가 비워 둔 자리(null)는 그대로 둔다 */
function coachFill(){ if(!G.coach)return 0; let n=0;
  const all=()=>Object.values(G.coach).flatMap(C=>Object.values(C||{})).concat(G.cmarket||[],G.coachX||[],Object.values(G.orgT||{}).flatMap(o=>o.coachX||[]),Object.values(G.mgr||{}).flatMap(m=>m?.clan||[]),(G.mmarket||[]).flatMap(m=>m.clan||[]),coachStayAll()).filter(Boolean);
  const used=new Set(all().map(c=>c.id));
  const generate=(k,tag)=>{for(let i=0;i<100;i++){const c=withRng(rngHash('coach-depth',G.year,tag,i),()=>mkCoach(k));if(!used.has(c.id)){used.add(c.id);return c;}}throw Error('코치 고유 번호 생성 실패');};
  for(const t of G.teams){const C=G.coach[t.id];if(!C)continue;for(const k of CKEYS){if(C[k]!==undefined)continue;const c=generate(k,'seat:'+t.id+':'+k);staffCt(c,1,G.year);C[k]=c;n++;}}
  /* 명시적으로 비운 null 자리와 기존 코치·계약·기본 지도/육성은 유지한다. */
  if(!G.coachDepthV&&Array.isArray(G.cmarket)){for(const k of COACH_EXTRA_ROLES){let count=G.cmarket.filter(c=>c.role===k).length;while(count<4){G.cmarket.push(generate(k,'market:'+k+':'+count));count++;}}G.coachDepthV=1;}
  for(const c of all())if(!c.ab||Object.keys(CAB).some(k=>!Number.isFinite(c.ab[k])))c.ab={...cAb(c)};
  /* owner 12-15 (89e): the 12-14 role fit ratio is gone. A coach saved while moved under it (c.hm = his home values) gets that role's own
     values back (coachSync, the value every screen now shows for the role) and the home record is dropped. Idempotent, no RNG. */
  for(const c of all()){ if(!c||!c.hm)continue; if(CROLE[c.role]&&c.hm.r!==c.role)coachSync(c); delete c.hm; }
  return n; }
/* 새 게임 코치진: 우리도 AI처럼26자리를 모두 채워 시작한다(구단주 승인 11-17, 검수 11-17 §5).
   전에는 우리 구단만 자리마다 35% 확률로 비어 시작했다. AI에도 같은 규칙을 넣어 재 보니(리그 4개·auto/proR) 승률은 비슷했지만, 'KBO 편제로 모든 구단이 채워진다'(피드백 11-08c)와 맞지 않아 둘 다 없앴다 */
/* 확장 보직·추가 후보는 기존 세계의 난수 순서와 분리한다. 같은 씨앗의 번호가 이미 있으면 결정적으로 다시 뽑는다. */
function coachDepthIds(){ return new Set(Object.values(G.coach||{}).flatMap(C=>Object.values(C||{})).concat(G.cmarket||[],G.coachX||[],Object.values(G.orgT||{}).flatMap(o=>o?.coachX||[]),Object.values(G.mgr||{}).flatMap(m=>m?.clan||[]),(G.mmarket||[]).flatMap(m=>m?.clan||[]),coachStayAll()).filter(Boolean).map(c=>c.id)); }
function coachDepthMake(role,tag,used,candidate){ const names=_nmSet,day=_nmDay; try{ /* 이름 중복 검사 캐시도 따로 둔다. 추가 이름 때문에 뒤의 기존 인물 생성이 재추첨하면 안 된다. */
    _nmSet=names?new Set(names):null;for(let i=0;i<100;i++){const c=withRng(rngHash('coach-depth-extra',G.year,G.day,tag,i),()=>candidate?mkCandCoach(role):mkCoach(role));if(!used.has(c.id)){used.add(c.id);return c;}}throw Error('추가 코치 고유 번호 생성 실패');
  }finally{_nmSet=names;_nmDay=day;} }
function coachInit(){ G.coach=G.coach||{}; G.cmarket=G.cmarket||[];
  for(const t of G.teams){ if(G.coach[t.id])continue; const C={}; const m=G.mgr[t.id]; const clan=m&&t.id!==ME()?(m.clan||(m.clan=mkClan(m))):[];
    for(const k of CBASE){ const cl=clan.find(c=>c.role===k); C[k]=cl||mkCoach(k); C[k].yrs=ri(1,3); }
    if(t.id===G.user){ for(const k of CBASE)R(); } /* 기존19자리의 빈자리 추첨 난수 자리를 지킨다. */
    G.coach[t.id]=C; }
  for(const k in G.mgr){ const m=G.mgr[k]; if(m&&!m.interim&&!m.clan)m.clan=mkClan(m); }
  (G.mmarket||[]).forEach(m=>{ if(!m.clan)m.clan=mkClan(m); });
  if(!G.cmarket.length)refreshCoachMarket();
  const used=coachDepthIds(); for(const t of G.teams){const C=G.coach[t.id],m=G.mgr[t.id];if(!C)continue;for(const k of COACH_EXTRA_ROLES){if(C[k]!==undefined)continue;const tag='seat:'+t.id+':'+k+':'+(C.hc?.id||m?.id||'none'),cl=m&&t.id!==ME()?(m.clan||[]).find(c=>c.role===k):null;const c=cl||coachDepthMake(k,tag,used,false);c.yrs=withRng(rngHash('coach-depth-contract',G.year,tag,c.id),()=>ri(1,3));C[k]=c;}}
  G.coachDepthV=1; }
/* 코치 후보: 자리마다 4~5명. 스타 코치(드묾·비쌈), 베테랑, 보통, 젊은 지도자(싸지만 낮음)가 섞인다 */
/* Staff pools grow with the league (owner 12-10): k = clubs/10, 1 at 10 clubs or fewer, so the 10-club world is unchanged. Extra candidates carry px and draw from side streams (withRng), so the base pool keeps its main-stream draws. */
function stPoolK(){ const n=(G.teams||[]).length; return n>10?n/10:1; }
function stPoolX(base){ return Math.max(0,Math.round(base*stPoolK())-base); }
function stPxR(tag,c){ return withRng(rngHash('stPx',tag,c&&c.id),R); }
function mkCandCoach(k){ const x=R(); const c=x<.1?mkCoach(k,{boost:ri(9,15)}):x<.32?mkCoach(k,{boost:ri(3,7)}):x<.78?mkCoach(k):mkCoach(k,{boost:-ri(2,6)});
  if(x>=.78){ const o=obYoungCoach(k); if(o)return o; /* 자리를 찾는 은퇴 선수가 있으면 그 사람이 젊은 지도자로 */ c.age=ri(33,41); c.car=pick(['은퇴 2년 차 젊은 지도자','전력분석원 출신','2군 코치 경력 3년','해외 코치 연수 막 마침']); c.sal=round5(Math.max(40,c.sal*.7)); }
  if(x<.1){ c.car=pick(['우승 코치진 출신','국가대표 코치 경력','레전드 선수 출신','타 구단 수석코치 출신']); c.star=true; } return c; }
function refreshCoachMarket(){ const L=[]; for(const k of CBASE){ const n=ri(2,4); /* 기존19분야·기본 후보는 예전과 같은 난수 순서로 만든다. */ for(let i=0;i<n;i++)L.push(mkCandCoach(k)); } const res=(G.cmarket||[]).filter(c=>c.res!=null||loyWait(c)); /* 우선권은 구단에 남고, 감독·단장을 기다리는 사람도 재생성 때 유지한다(검수 #516~517) */
  if(CM_LOW())try{ withRng(rngHash('cmExtra',G.year,G.day),()=>{ for(const k of CBASE){ const n=ri(1,2); for(let i=0;i<n;i++)L.push(mkCoach(k,{boost:-ri(0,6)})); } }); }catch(e){} /* owner 11-26: a bigger market of mostly ordinary coaches (seeded, not the main RNG) */
  let obc=[]; try{ obc=G.ob?obCands('coach').filter(o=>!res.some(c=>c.ob===o.id)).map(obCoach):[]; }catch(e){} G.cmarket=[...res,...obc,...L];
  /* 기존 OB 후보까지 먼저 확정해 추가 후보가 같은 은퇴 선수를 다시 고르지 않게 한다. */
  const used=coachDepthIds(),anchor=L[0]?.id||res[0]?.id||'none';for(const k of CKEYS){const tag='market:'+G.user+':'+anchor+':'+k,target=withRng(rngHash('coach-depth-count',G.year,G.day,tag),()=>ri(4,6)),base=L.filter(c=>c.role===k).length;for(let i=base;i<target;i++)G.cmarket.push(coachDepthMake(k,tag+':'+i,used,true));} }
/* cafe 12-19: a wider coach market. Each month CM_MORE more outside candidates (x clubs/10, hashed; cmx: like the 12-10 px extras they leave by a hashed roll and stay out of the per-role floor, so the old main draws keep their place) with a slightly better mix
   than mkCandCoach (stars 15% instead of 10%, good 35% instead of 22%), never a retired player: the OB and coach-pool paths (33_ob, 91d) stay the only way in
   for them. The per-role market cap rises from 6 to 7. Off during world build, so the new-game world is unchanged. */
const CM_MORE=4, CM_CAP_ROLE=()=>typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0?6:7;
function cmMoreCoach(k){ const x=R(), c=x<.15?mkCoach(k,{boost:ri(9,15)}):x<.5?mkCoach(k,{boost:ri(3,7)}):mkCoach(k);
  if(x<.15){ c.car=pick(['우승 코치진 출신','국가대표 코치 경력','타 구단 수석코치 출신','해외 리그 코치 출신']); c.star=true; } c.cmx=1; return c; }
/* review11 12-12: an OB an AI GM's personal sponsorship put on the market (reserved for that club) stays off the main monthly draws */
const coachAiObRes=c=>c?.aob!=null&&c.res===c.aob;
/* 매달 초: 새 후보가 들어오고 오래된 후보 일부는 다른 일을 찾아 떠난다 */
function coachMarketMonth(){ const o=dobj(G.day); const mk=o.y*100+o.m; if(G.cmMonth===mk)return; G.cmMonth=mk; const cp0=cpSnap(); /* coaches who drop out unhired stay in baseball (91d_coach_pool) */
  if(o.m===8&&!G.unemp&&G.coach&&G.coach[G.user]&&G.cExpY!==G.year){ G.cExpY=G.year; staffExpNote(); } /* 같은 사람 만료 안내는 한 해 한 번(8월·9월 중복 방지, 검수 11-06) */ G.cmarket=G.cmarket||[];
  const leave=G.cmarket.filter(c=>c.res!==G.user&&!loyWait(c)&&(c.px||c.cmx?stPxR(mk,c)<.12:c.cpx||coachAiObRes(c)?cpU('cmLeave',c.id+':'+mk)<.12:R()<.12)&&c.res==null).map(c=>c.id); /* cpx: back from the coach pool (91d), a person the old market never had: hashed draw so the others' main draws stay as before */ /* 타 구단 우선권도 보호한다. 기존 월간 추첨 순서는 유지한다(검수 #516). */ G.cmarket=G.cmarket.filter(c=>!leave.includes(c.id)); const n=ri(6,10); for(let i=0;i<n;i++)G.cmarket.push(mkCandCoach(pick(CKEYS)));
  for(const k of CKEYS){let n=G.cmarket.filter(c=>c.role===k&&!c.px&&!c.cmx&&!cpMarketExtra(c)&&!coachAiObRes(c)).length;while(n++<3)G.cmarket.push(mkCandCoach(k));} /* 월간 교체 뒤에도 분야별 후보층을 유지한다. */
  if(stPoolK()>1)withRng(rngHash('cmPx',mk,G.teams.length),()=>{ const add=c=>{ c.px=1; G.cmarket.push(c); }; for(let i=stPoolX(8);i>0;i--)add(mkCandCoach(pick(CKEYS))); const f=Math.round(3*stPoolK()); for(const k of CKEYS){ let n=G.cmarket.filter(c=>c.role===k).length; while(n++<f)add(mkCandCoach(k)); } }); /* 12-10: more clubs, more candidates (monthly inflow ~8 and the per-role floor 3 scale by clubs/10) */
  if(!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0))withRng(rngHash('cmMore',mk,G.teams.length),()=>{ for(let i=Math.round(CM_MORE*stPoolK());i>0;i--)G.cmarket.push(cmMoreCoach(pick(CKEYS))); }); /* cafe 12-19: wider market */
  const regular=G.cmarket.filter(c=>!cpMarketExtra(c)&&!coachAiObRes(c)), capN=Math.round(CKEYS.length*CM_CAP_ROLE()*stPoolK()), keepN=Math.round(3*stPoolK()); /* 12-10: the market cap and the per-role keep scale with clubs/10; pool extras (91d) stay outside the cap */
  if(regular.length>capN){const protectedIds=new Set(),seen={};for(const c of [...regular].reverse()){if(c.res!=null||loyWait(c)||(seen[c.role]||0)<keepN){protectedIds.add(c.id);seen[c.role]=(seen[c.role]||0)+1;}}const room=Math.max(0,capN-protectedIds.size),rest=new Set(room?regular.filter(c=>!protectedIds.has(c.id)).slice(-room).map(c=>c.id):[]);G.cmarket=G.cmarket.filter(c=>cpMarketExtra(c)||coachAiObRes(c)||protectedIds.has(c.id)||rest.has(c.id));}  try{ cpCatchGone(cp0); }catch(e){ console.error(e); } }
/* 보조 코치 명단: 단장이 맡은 구단은 G.coachX, 떠난 구단(야인이면 전 구단)은 그 구단에 남긴 명단(검수 11-09zs) */
function axOf(tid){ return (tid===G.user&&!G.unemp?G.coachX:((G.orgT||{})[tid]||{}).coachX)||[]; }
function coachSal(tid,now){ const C=now&&G.coachStay?.[tid]?coachesWork(tid):coachesOf(tid); return sum(Object.values(C).concat(axOf(tid)).filter(c=>c&&!(now&&c.cs!=null&&c.cs>G.year)).map(c=>c.sal))+pcSalOf(tid,now); } /* 플레잉코치 수당은 코치진 연봉에 한 번만(선수 연봉은 선수단 연봉) */ /* now: 올해 실제로 받는 코치만(다음 시즌부터인 계약 제외) */
/* 감독·코치 남은 지급 연수: 다음 시즌부터인 계약은 기간 전체, 이미 시작했으면 올해 남은 날 + 남은 다음 시즌들(결산 전이면 올해도 계약 연수에 들어 있다) */
function staffLeft(x,due){ const y=Math.max(0,x.yrs||0); if(x.cs!=null&&x.cs>G.year)return y; const rest=Math.max(0,dnum(G.year+1,1,1)-G.day)/365; return G.rolled===G.year&&!due?y+rest:Math.max(0,y-1)+rest; } /* due: 계약을 넘긴(rolled) 뒤지만 이 사람의 올해 연차를 아직 빼지 않았을 때 */
/* 시즌 넘기기(offseason)와 감독 계약 연차 빼기(offseasonMgr 끝) 사이면 그해 연도. 저장되지 않는 한 틱 안의 표식 */
let MGR_YRS_DUE=null;
const coachSev=c=>Math.round(c.sal*staffLeft(c)*.5); /* 코치 잔여 연봉 절반 정산 */
/* 코치 해지 정산: 현재 단장은 지출장부, AI는 현금과 이미 지급한 결산명세에 함께 남긴다. */
function coachPaySev(tid,c){ const pay=coachSev(c); if(pay)ledger(tid,'coach',pay,{ho:'코치진 연봉'}); return pay; }
/* 경기력: 타석 결과에 더하는 보정(보통 ±1 안팎) */
function coachBoost(p){ if(staffOff())return 0; const C=coachesWork(p.team); if(!C)return 0; const tid=p.team,z=(c,k)=>(effC(c,tid,k)-55)/25;
  let b=z(C.hc)*.1+z(C.tc)*.05; if(p.isP)b+=(isSPr(p)?z(C.pc)*.35+z(C.ap)*.1:z(C.pc)*.23+z(C.bp)*.15+z(C.ap)*.07)+z(C.cc)*.15;else b+=z(C.bc)*.34+z(C.ab)*.11;return b; }
/* 올해 출전 중 1군 비율(타자 타석, 투수 아웃카운트). 기록이 없으면 2군에서 보낸 것으로 본다 */
function oneShare(p){ if(SPRC_GROW_CTX?.id===p.id)return SPRC_GROW_CTX.group==='first'?1:0;const y=G.year; const a=seasonCounts(p,y,'1군',p.team), f=seasonCounts(p,y,'퓨처스',p.team); const k=p.isP?'outs':'pa'; const x=(a&&a[k])||0, z=(f&&f[k])||0; return x+z>0?x/(x+z):0; }
/* 11-25: rd (잔류군 수비코치) was read nowhere. Non-catcher fielders' farm defense share (.15) is now fd .1 + rd .05 (same 2:1 fd:rd ratio as coachToolV farm def). Catchers keep fc .15; pitchers unchanged. */
function coachDevMult(p){ if(p.team==null)return 1; if(staffOff())return p.age<=24&&activeMentor(p.team)?1.05:1; /* 12-16 staff off: average staff = 1x; the player mentor is a player, not staff */const C=coachesWork(p.team),tid=p.team,s=oneShare(p),v=c=>effC(c,tid,'dv');
  const v1=(p.isP?(isSPr(p)?v(C.pc)*.45+v(C.ap)*.1+v(C.bp)*.1:v(C.pc)*.3+v(C.ap)*.1+v(C.bp)*.25)+v(C.cc)*.1:v(C.bc)*.55+v(C.ab)*.2)+v(C.hc)*.25;
  const v2=(p.isP?v(C.fp)*.5+v(C.rs)*.1:v(C.fb)*.35+(p.pos==='C'?v(C.fc)*.15:v(C.fd)*.1+v(C.rd)*.05)+v(C.rb)*.1)+v(C.fm)*.3+v(C.fh)*.1;
  /* 11-25 3군·육성 (03c_third_squad): for the farm time a player spent with little or no futures play, the club's 잔류군 coach is his primary farm coach (weights sum to 1 like v2). sq3DevShare is 0 without that coach, so such clubs keep v2 exactly. */
  const f3=sq3DevShare(p), v3=f3>0?(p.isP?v(C.rs)*.6+v(C.fp)*.1:v(C.rb)*.45+(p.pos==='C'?v(C.fc)*.15+v(C.rd)*.05:v(C.rd)*.2)+v(C.fb)*.05)+v(C.fm)*.2+v(C.fh)*.1:0;
  return clamp(1+((v1*s+(v2*(1-f3)+v3*f3)*(1-s))-55)/110,.7,1.35)*axBoost(p)*(p.age<=24&&activeMentor(p.team)?1.05:1); }
/* 계약 시작 시즌: 정규시즌이 끝난 뒤(9월 이후) 맺은 계약은 다음 시즌부터 센다. 그래서 이번 겨울 차감에서 빠진다(cs: 시작 시즌) */
function ctStartS(){ return (dobj(G.day).m>=9&&G.cal&&G.day>G.cal.end)?G.year+1:G.year; }
function staffCt(x,years,start){ x.yrs=years; x.cs=start??ctStartS(); x.ce=x.cs+years-1; x.jy=x.cs; return x; } /* jy: 합류 시즌. 새 계약은 시작 시즌부터 일한다. 지금 일하는 사람의 재계약은 staffRenew */
/* 옛 계약에 시작/합류 시즌이 없으면 재직 중으로 본다. 종료 시즌만으로 미래 합류를 추정하지 않는다. */
function staffPending(x){ return !!(x&&(x.jy>G.year||x.cs>G.year)); }
function staffRenew(x,years,start){ staffCt(x,years,start); delete x.jy; return x; }
/* 연장은 기존 시작 시즌을 유지한다. 옛 저장은 현재 잔여 기간으로 종료 시즌을 복원한다. */
function staffCtExtend(x,add){ if(x&&x.role)x.raidSafe=G.day+365; /* 연장한 코치는 1년간 영입 제안 대상에서 빠진다: 우리·AI 같게 */ const left=Math.max(0,x.yrs); if(!left)return staffRenew(x,add);
  if(x.ce==null){ if(x.cs==null)x.cs=G.rolled===G.year?G.year+1:G.year; x.ce=x.cs+left-1; } x.ce+=add; x.yrs=left+add; return x; }
/* 계약 마지막 시즌: '잔여 1년'이 '올 시즌까지'라는 뜻인데 시즌이 끝난 뒤에도 1년 남은 것처럼 보여, 결산 때 한꺼번에 빠지면 갑자기 빈 것처럼 느껴졌다(카페 문의 11-07) */
function ctEndY(x){ if(x.cs!=null&&x.cs>G.year)return x.cs+Math.max(0,x.yrs)-1; return (G.rolled===G.year?G.year+1:G.year)+Math.max(0,x.yrs)-1; }
const ctLeftTxt=x=>{ const e=ctEndY(x), cur=G.rolled===G.year?G.year+1:G.year; return x.yrs<=0?'계약 끝':e<=cur&&G.rolled!==G.year&&period()!=='pre'&&period()!=='season'?`${e} 시즌으로 만료(결산 때 떠남)`:`${e} 시즌까지`; };
const ctSeasonsTxt=n=>{ const s=ctStartS(); return n>1?`${s}~${s+n-1} 시즌`:`${s} 시즌`; };
function hireCoach(id,years,o){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp)return '구단을 맡고 있지 않습니다.'; years=Math.round(+years); if(!(years>=1&&years<=4))return '계약 기간은 1~4년입니다.'; const c=(G.cmarket||[]).find(x=>x.id===id); if(!c)return '후보가 없습니다.'; if(typeof schMarketWhy==='function'){ const why=schMarketWhy(c); if(why)return why; } const to=o&&o.role&&CROLE[o.role]?o.role:c.role; { const why=coachHireWhy(G.user,c,{years,to}); if(why)return why; } /* 우선 협상권·은퇴 나이·계약 연수: AI와 같은 공통 규칙(89d_coach_rules) */ const prem=o&&CM_PREM.includes(o.prem)?o.prem:0; { const why=cRoleWhy(c,to,prem)||cRoleNo(c,to,prem,G.user); if(why)return why; } /* 89e 보직 선호: 싫어하는 자리는 거절, 괜찮은 자리는 +10% 이상 */
  const contest=!WORLD_BUILD&&!(o&&o.vac)&&c.gmFol?.k!=='me';
  if(contest){
    const why=cmBidWhy(cmBidFunds(G.user,to,cmPremSal(c,prem)));
    if(why)return why;
  }
  { const lost=!(o&&o.vac)&&typeof cmUserContest==='function'?cmUserContest(c,prem,to):''; if(lost)return lost; } if(contest)b3Of(G.user); if(prem)c.sal=cmPremSal(c,prem); /* 얹은 연봉으로 계약(카페 11-23) */ /* 노리는 구단이 있으면 코치가 고른다(89_coach_market cmContest: 우리·AI 같은 규칙). 지면 누구에게 왜 졌는지 알린다. 빈자리 자동 보강(o.vac, 89c cvacHire)은 AI 구단의 빈자리 보강과 같이 경쟁 없이 계약한다([검수 11-18 #494]) */ cRoleSet(c,to); const C=G.coach[G.user]; const old=C[c.role];
  let stay=false; if(old){ const pay=coachSev(old); ledgerMe('coach',pay); stay=coachStayHold(G.user,c.role,old,true); addLog(`${CROLE[c.role].l} ${old.name}와(과) 결별했습니다(잔여 연봉 정산 ${money(pay)}).${stay?` 새 코치가 합류할 때까지 이 자리를 맡습니다.`:''}`); staffHistory('coach',old,'계약 종료',G.user,'단장 결정에 따른 교체'); old.yrs=0; if(!stay){ old.clan=null; G.cmarket.push(old); } } /* 12-18 QC #1: next-season signing leaves the incumbent at work until the joiner starts or the season turns */
  staffCt(c,years); C[c.role]=c; if(contest&&team(G.user).indie)b3IndieCover(G.user); if(old&&!stay)interimLeft(old); G.cmarket=G.cmarket.filter(x=>x.id!==id); delete c.res; delete c.folM; delete c.gmFol; /* 계약하면 우선 협상권과 기다림도 끝(89b_staff_loyalty) */ if(typeof schStaffJoined==='function')schStaffJoined(c,G.user); try{ obTaken(c.ob,c); }catch(e){} obHireBonus(c.ob,CROLE[c.role].l); staffHistory('coach',c,'영입',G.user,`${years}년 · 연 ${money(c.sal)}`); addLog(`${CROLE[c.role].l}(으)로 ${c.name}을(를) ${years}년(${ctSeasonsTxt(years)}) 연 ${money(c.sal)}에 영입했습니다.`); return ''; }
function fireCoach(role){ if(staffOff())return; if(G.unemp)return; const C=G.coach[G.user]; const c=C[role]; if(!c)return; const pay=coachSev(c); ledgerMe('coach',pay); C[role]=null; staffHistory('coach',c,'계약 종료',G.user,'단장 해임'); c.yrs=0; c.clan=null; G.cmarket.push(c); addLog(`${CROLE[role].l} ${c.name}을(를) 내보냈습니다(잔여 연봉 정산 ${money(pay)}).`); interimLeft(c); }
/* 떠난 코치가 감독대행이었으면 남은 코치로 대행을 다시 정한다(해고 검수 11-08, 시장 교체 검수 11-09m) */
function interimLeft(c,tid=G.user){ const m=G.mgr&&G.mgr[tid]; if(c&&m&&m.interim&&(m.cid===c.id||(m.cid==null&&m.name===`${c.name}(감독대행)`))){ staffHistory('mgr',m,'감독대행 임무 종료',tid,`${c.name} 코치 퇴임`); G.mgr[tid]=mkInterim(tid); staffHistory('mgr',G.mgr[tid],'감독대행 선임',tid,'전임 대행 코치 퇴임에 따른 교체'); if(tid===ME())addLog(`감독대행은 ${G.mgr[tid].name.replace('(감독대행)','')}이(가) 맡습니다.`); } }
/* 구버전 대행과 겨울 인사 뒤에도 실제 현직·합류·연수 상태를 다시 확인한다. 외부 대행은 코치가 없을 때 유지한다. */
function interimRefresh(tid){ const m=G.mgr&&G.mgr[tid]; if(!m||!m.interim)return; const active=Object.values(coachesWork(tid)).filter(coachActiveNow),c=active.find(c=>m.cid!=null?c.id===m.cid:m.name===`${c.name}(감독대행)`); if(c||(m.cid==null&&m.name==='감독대행'&&!active.length))return; const n=mkInterim(tid); staffHistory('mgr',m,'감독대행 임무 종료',tid,'현직 코치 근무 상태 변경'); G.mgr[tid]=n; staffHistory('mgr',n,'감독대행 선임',tid,'현재 근무 가능한 코치로 교체'); }
/* 코치 중도 재계약: 계약 중 언제든 1~2년 연장(계약은 최대 4년). 연장 1년마다 연봉 3%(스타 코치 6%) 인상. 64세 이상은 은퇴를 생각해 1년만. 한 해 한 번 */
function coachExtTerms(role,add){ const c=coachesOf(G.user)[role]; if(!c)return null; const sal=round5(c.sal*(1+(c.star?.06:.03)*add)); let why='';
  if((c.age||0)>=STAFF_RET_AGE)why=`${c.name} 코치(${c.age}세)가 이번 계약을 끝으로 은퇴하겠다고 합니다.`; else if(c.extY===G.year)why=`${c.name} 코치와는 올해 이미 계약을 손봤습니다.`; else if(c.age>=64&&add>1)why=`${c.name} 코치(${c.age}세)는 은퇴를 생각하고 있어 1년만 연장합니다.`; else if(c.yrs+add>4)why='코치 계약은 최대 4년까지입니다.';
  return {c,add,sal,why}; }
function extendCoach(role,add){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp)return '구단을 맡고 있지 않습니다.'; if(!(+add===1||+add===2))return '연장은 1~2년입니다.'; const T=coachExtTerms(role,+add); if(!T)return '그 자리에 코치가 없습니다.'; if(T.why)return T.why; const c=T.c;
  staffCtExtend(c,T.add); c.sal=T.sal; c.extY=G.year; c.raidSafe=G.day+365; /* 연장 뒤 1년은 다른 구단이 영입 제안하지 않는다(커뮤니티 11-15) */ staffHistory('coach',c,'연장 계약',G.user,`${T.add}년 연장 · 연 ${money(c.sal)}`); addLog(`${CROLE[role].l} ${c.name}와(과) ${T.add}년 연장 계약했습니다(연 ${money(c.sal)}, 계약 ${c.yrs}년 남음).`); return ''; }
/* 계약이 올해로 끝나는 코치를 한 번에 1년씩 연장(카페 11-09: 코치가 19명이라 하나씩 계약하기 번거롭다). 조건·연봉은 하나씩 할 때와 같다 */
const coachBulkList=()=>G.unemp?[]:CKEYS.filter(k=>{ const c=coachesOf(G.user)[k]; if(!c||c.yrs>1||staffPending(c))return false; const T=coachExtTerms(k,1); return T&&!T.why; });
function extendCoachesAll(){ const L=coachBulkList(); let n=0; for(const k of L)if(!extendCoach(k,1))n++; return n; }
/* 우리 코치 승격(PROMO): 2군 투수·타격코치는 1군 같은 자리로, 1군 코치·2군 감독은 수석코치로. 연봉 15% 인상.
   올라갈 자리에 코치가 있으면 그 코치는 비게 되는 자리로 옮긴다(보직 맞교환, 연봉 그대로). 그 코치가 감독 사단이면 감독 관계가 조금 떨어진다. 같은 해 두 번 승격하지 않는다 */
function promoteTerms(role){ const C=coachesOf(G.user); const c=C[role]; const to=PROMO[role]; if(!c||!to)return null; const o0=C[to]||null; return {c,to,sal:round5(c.sal*cRolePayMul(c,to,1.15)),old:o0,osal:o0?round5(o0.sal*(1+cRoleMinPrem(o0,role))):0,why:cpFirstWhy(c,to)||(cRoleTerms(c,to).no?`${c.name} 코치는 ${CROLE[to].l} 자리를 원하지 않습니다.`:'')|| (c.prY===G.year?`${c.name} 코치는 올해 이미 승격했습니다.`:coachMoveWhy(c,role,1)||coachMoveWhy(C[to],to)||promoteSwapWhy(C[to],role,to))}; } /* 12-18 QC #2: the same test as a role change (coachMoveWhy), so a 1군 coach on a course is not swapped down */ /* 일하지 않는 코치를 올리면 지금 일하는 1군 코치가 밀려나 1군 자리가 빈자리처럼 된다(검수 11-17 #270) */
/* the coach pushed down by a promotion is swapped like a role move (89e coachMoveTerms): he refuses a role he dislikes and moves once a year. In promoteTerms so the button is not offered (Codex review 12-02) */
function promoteSwapWhy(o,role,to){ if(!o)return ''; if(typeof cRoleTerms==='function'&&cRoleTerms(o,role).no)return `${CROLE[to].l} ${o.name} 코치가 ${CROLE[role].l} 자리로 가기를 원하지 않아 승격할 수 없습니다.`; return o.rmY===G.year?`${CROLE[to].l} ${o.name} 코치는 올해 이미 보직을 옮겨 맞바꿀 수 없습니다.`:''; }
function promoteCoach(role){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp)return '구단을 맡고 있지 않습니다.'; const C=G.coach&&G.coach[G.user]; if(!C||!C[role])return '그 자리에 코치가 없습니다.'; const T=promoteTerms(role); if(!T)return `${CROLE[role].l}보다 높은 코치 자리는 없습니다(감독 선임은 감독 화면에서).`; if(T.why)return T.why; /* includes the swap refusals of a role move (promoteSwapWhy) */
  const {c,to,old}=T; staffAttach(c,'coach');if(old)staffAttach(old,'coach'); c.sal=T.sal; c.prY=G.year; cRoleSet(c,to); C[to]=c; C[role]=null; let note=''; /* 새 보직의 값(89e cRoleSet: 화면에 보였던 그 보직 값, owner 12-15). 승격 자리가 괜찮음·싫어함이면 연봉 요구가 오른다(cRolePayMul) */
  if(old){ old.rmY=G.year; if(T.osal)old.sal=T.osal; cRoleSet(old,role); C[role]=old; const m=G.mgr[G.user]; if(m&&!m.interim&&old.clan&&old.clan===m.id){ m.rel=clamp(m.rel-4,0,100); note=` ${m.name} 감독 사단인 ${old.name} 코치가 밀려나 감독이 서운해합니다. 관계 악화.`; } }
  staffHistory('coach',c,'보직 승격',G.user,`${CROLE[role].l}에서 ${CROLE[to].l}`); if(old)staffHistory('coach',old,'보직 이동',G.user,`${CROLE[to].l}에서 ${CROLE[role].l}`); const msg=`${c.name} 코치를 ${CROLE[to].l}(으)로 승격했습니다(연 ${money(c.sal)}).${old?` 기존 ${CROLE[to].l} ${old.name}은(는) ${CROLE[role].l}(으)로 옮겼습니다.`:` ${CROLE[role].l} 자리는 비었습니다.`}${note}`; addLog(msg); return {msg}; }
function clanSev(m){ const C=G.coach&&G.coach[G.user]; if(!C)return 0; return sum((m.clan||[]).map(c=>{ const o=C[c.role]; return o&&o!==c&&!coachHireWhy(G.user,c,{years:coachContractYears(c,Math.min(4,m.yrs||2)),auto:true})?coachSev(o):0; })); }
function hireClan(m,years){ // 감독과 함께 사단 코치를 데려온다
  const C=G.coach[G.user]; const got=[];
  m.clan=clanNow(m); for(const c of (m.clan||[])){ const y=coachContractYears(c,Math.min(4,years)); if(!CKEYS.includes(c.role)||coachHireWhy(G.user,c,{years:y,auto:true}))continue; G.cmarket=(G.cmarket||[]).filter(x=>x!==c); delete c.folM; delete c.res; c.clan=m.id; const old=C[c.role]; let stay=false; if(old&&old!==c){ const pay=coachSev(old); ledgerMe('coach',pay); staffHistory('coach',old,'계약 종료',G.user,'단장 결정에 따른 교체'); old.yrs=0; stay=coachStayHold(G.user,c.role,old,true); if(!stay){ old.clan=null; G.cmarket.push(old); } } staffCt(c,y); C[c.role]=c; if(old&&old!==c&&!stay)coachInterimLeft(G.user,old); staffHistory('coach',c,'영입',G.user,`${m.name} 감독 사단 합류 · ${y}년`); got.push(`${CROLE[c.role].l} ${c.name}`); }
  if(got.length)addLog(`${m.name} 감독 사단 합류: ${got.join(', ')}`); return got; }
function coachYear(){ // 겨울: 계약 정리
  try{ coachStaySettle(true); }catch(e){ console.error(e); } /* 12-18 QC #1: incumbents kept for the postseason leave at the season turn, before the market is rebuilt */
  const cp0=cpSnap(); /* 91d_coach_pool: who leaves the coaching world this winter */
  const vacWhy=Object.fromEntries(G.teams.map(t=>[t.id,{}])); /* AI 빈자리 사유(새 시장에서 채울 때 기록) */ const myExp=[]; /* 올겨울 계약이 끝난 우리 코치(빈자리 안내에 실제로 후보에 남았는지 적는다) */
  G.cmarket=(G.cmarket||[]).filter(c=>(c.age||0)<STAFF_RET_AGE); /* 은퇴 나이 코치는 시장에서도 빠진다 */
  for(const t of G.teams){ const C=G.coach[t.id]; if(!C)continue;
    for(const k of CKEYS){ const c=C[k]; if(!c)continue;
      const o=c.ob&&G.ob?G.ob.find(x=>x.id===c.ob):null; if(o)c.age=o.age; else { c.age++; cAgeFall(c); }
      if(c.cs!=null&&c.cs>G.year)continue;
      c.yrs--;
      const ret=staffRetNow(c); /* 70세부터 계약이 끝나면, 72세부터는 계약이 남아도 은퇴한다. 우리·AI 같음(dddddd 11-16: 해를 넘겨도 그대로) */
      if(ret){ C[k]=null; staffHistory('coach',c,'은퇴',t.id,`${c.age}세`); if(t.id===ME()){ interimLeft(c); cvacMail(mail('운영팀',`${c.name} 코치 은퇴`,`${c.name} 코치(${c.age}세)가 지도자 생활을 마치고 은퇴했습니다. 빈 자리는 코치 시장에서 채워 주세요.`,{kind:'코치',acts:[{l:'코치 시장',a:'goWork',v:'코치진'}]})); } else vacWhy[t.id][k]=`${c.name} 코치 은퇴`; continue; } /* AI 빈자리는 아래에서 새 시장으로 채운다(89c_coach_vacancy) */
      if(c.yrs>0)continue;
      if(t.id===ME()){ C[k]=null; c.from=G.user; c.fromY=G.year; G.cmarket.push(c); myExp.push(c); staffHistory('coach',c,'계약 만료',t.id); interimLeft(c); continue; }
      const v=x=>(x.sk||45)+(x.dv||45), b=(G.cmarket||[]).filter(x=>x.role===k&&!cpMarketExtra(x)&&x.age<66&&x.from!==t.id&&!x.ob&&x.fromY!==G.year&&coachCanHire(t.id,x,{auto:true,cur:null})).sort((a,b)=>v(b)-v(a))[0];
      if(b&&v(b)>=v(c)+4){ G.cmarket=G.cmarket.filter(x=>x!==b); delete b.folM; delete b.gmFol; staffCt(b,Math.min(ri(1,3),coachMaxYrs(b)),G.year+1); C[k]=b; /* 연봉 여력·우선 협상권은 시장 영입과 같은 검사(검수 11-17 #257) */
        if(c.age<62&&!c.ob){ c.yrs=0; c.clan=null; c.from=t.id; c.fromY=G.year; G.cmarket.push(c); }
        staffHistory('coach',c,'계약 만료',t.id,'후임 코치 선임'); staffHistory('coach',b,'영입',t.id,`${c.name} 코치 계약 만료 · ${b.yrs}년`);
      } else if((c.age||0)<STAFF_RET_AGE&&R()<.55){ staffRenew(c,coachContractYears(c,ri(1,2)),G.year+1); staffHistory('coach',c,'재계약',t.id,`${c.yrs}년`);
      } else { if(c.age<62&&!c.ob){ c.yrs=0; c.clan=null; c.from=t.id; c.fromY=G.year; G.cmarket.push(c); }
        C[k]=null; staffHistory('coach',c,'계약 만료',t.id,'후임 코치 선임'); vacWhy[t.id][k]=`${c.name} 코치 계약 만료`; }
    }
  }
  const kept=(G.cmarket||[]).filter(c=>c.fromY===G.year||(cpMarketExtra(c)&&c.cpListed===G.year)||(loyWait(c)&&c.res!==G.user)); /* 감독·단장을 따라 나와 기다리는 코치도 남는다(89b_staff_loyalty) */
  const held=new Set((G.cmarket||[]).filter(c=>(c.age||0)<STAFF_RET_AGE&&((c.res!=null&&team(c.res))||(c.folM&&c.folM.id&&G.year-c.folM.y>=0&&G.year-c.folM.y<=CLAN_WAIT))));
  let cmc=null; try{ cmc=cmCarryPrep(kept,held); }catch(e){ console.error(e); } /* 91e: unhired market coaches carry over or retire (owner 12-14) */
  refreshCoachMarket(); { const ko=new Set(kept.map(c=>c.ob).filter(Boolean)); G.cmarket=G.cmarket.filter(c=>held.has(c)||!(c.ob&&ko.has(c.ob))); } /* 재생성한 OB 중복만 제거하고 유효 우선권·감독 대기 원본은 지킨다(검수 #516~517). */
  G.cmarket=G.cmarket.concat(kept.filter(c=>c.age<64&&!G.cmarket.includes(c))); try{ cmCarryApply(cmc); }catch(e){ console.error(e); }
  try{ coachVacRound(tid=>vacWhy[tid]||{},G.year+1); }catch(e){} /* 새 시장이 열린 뒤 AI 구단과 (맡겼으면) 우리 구단이 같은 규칙·무작위 순서로 빈자리를 채운다 */
  for(const t of G.teams)interimRefresh(t.id); /* 은퇴·계약 만료·후임 영입이 끝난 현직 명단으로 대행을 정한다. */
  const C=G.coach[G.user]; const empty=CKEYS.filter(k=>!C[k]); if(empty.length)cvacMail(mail('운영팀','코치 자리가 비어 있습니다',`계약이 끝나거나 떠나서 ${empty.map(k=>CROLE[k].l).join(', ')} 자리가 비었습니다. 스태프·육성 → 코치진에서 채워 주세요.${cExpMarketTxt(myExp)}`,{imp:true,kind:'감독',acts:[{l:'코치진 보기',a:'go',v:'staff:coach'}]}));  try{ cpCatchGone(cp0); }catch(e){ console.error(e); } }
/* 계약이 끝난 우리 코치 중 실제로 코치 후보에 남은 사람과 빠진 사람(64세 이상은 은퇴를 앞둬 후보로 남지 않는다)을 이름으로 알린다(검수 11-17 #272) */
function cExpMarketTxt(L){ if(!L||!L.length)return ''; const M=new Set(G.cmarket||[]), inM=L.filter(c=>M.has(c)), out=L.filter(c=>!M.has(c)), nm=c=>`${c.name}(${CROLE[c.role]?CROLE[c.role].l:'코치'}, ${c.age}세)`;
  return (inM.length?` 계약이 끝난 우리 코치 ${inM.map(nm).join(', ')}은(는) 후보 목록에 남아 있어 다시 데려올 수 있습니다.`:'')+(out.length?` ${out.map(nm).join(', ')}은(는) 은퇴를 앞두고 있어 후보 목록에 남지 않았습니다.`:''); }
const COACH_GRADE={bat:{l:'타격',ks:['bc','ab','hc'],k:'sk'},pit:{l:'투수',ks:['pc','bp','ap','cc'],k:'sk'},run:{l:'주루',ks:['rc','r1'],k:'sk'},def:{l:'수비',ks:['dc','ic','oc','cc'],k:'sk'},dev1:{l:'1군 육성',ks:['pc','bp','ap','bc','ab','hc'],k:'dv'},dev2:{l:'2군 육성',ks:['fm','fh','fp','fb','fd','fr','fn','fc','rs','rb','rd'],k:'dv'}};
function coachGrade(tid){ const C=coachesWork(tid); return Object.fromEntries(Object.entries(COACH_GRADE).map(([key,{ks,k}])=>{ const v=avg(ks.map(r=>effC(C[r],tid,k)));return [key,{v:Math.round(v),l:v>=66?'A':v>=59?'B':v>=52?'C':'D'}]; })); }

/* 63세 이상은 겨울에 한 살 먹어 64세가 되면 코치 후보로 남지 않는다(coachYear의 age<64, 검수 11-09zw #24) */
function cRetTxt(L){ const o=L.filter(c=>c.age>=63); return o.length?`\n단, ${o.map(c=>`${c.name}(${c.age}세)`).join(', ')}은(는) 은퇴를 앞둬 계약이 끝나면 코치 후보로 남지 않습니다. 함께하려면 시즌 중에 연장해야 합니다.`:''; }
/* 계약 만료 예고(사용자 피드백 11-05: 코치 재계약이 안 되는 줄 알았다): 9월 1일, 올해로 계약이 끝나는 우리 코치를 알리고 연장 방법을 안내한다 */
/* 계약 만료 알림(커뮤니티 11-17 랄프111112: 끝날 때쯤 재계약 요청까지): 8월 1일(시즌 끝 두 달 전)과 9·10월 1일에 올해로 끝나는 코치·보조 코치·감독을 한 통에 모아
   사람마다 '재계약 제안'(기존 연장 함수·조건 그대로, 1년)과 '모두 재계약 제안'을 붙인다. 돈은 단장이 눌러야 나간다(직원 계약 위임은 없다). 같은 사람은 한 해 한 번 */
function staffExpList(){ if(G.unemp||!G.coach||!G.coach[G.user])return []; const L=[], end=x=>x&&x.yrs<=1&&!staffPending(x);
  for(const k of CKEYS){ const c=G.coach[G.user][k]; if(end(c))L.push({key:'c:'+k+':'+c.id,s:c,name:c.name,l:CROLE[k].l,age:c.age}); }
  for(const c of G.coachX||[])if(end(c))L.push({key:'x:'+c.id,s:c,name:c.name,l:'보조 코치',age:c.age});
  const m=G.mgr&&G.mgr[G.user]; if(m&&!m.interim&&end(m)&&m.yrs>0)L.push({key:'m:'+m.id,s:m,name:m.name,l:'감독',age:m.age}); return L; }
function staffRenewFind(key){ const P=String(key||'').split(':'); if(G.unemp)return null; if(P[0]==='c'){ const id=P.slice(2).join(':'), C=coachesOf(G.user), k=CKEYS.find(k=>C[k]&&C[k].id===id); return k?{kind:'c',s:C[k],role:k}:null; } /* 12-18 QC #3: the person in our club now, whatever role he moved to (the mail key keeps the role he had) */ if(P[0]==='x'){ const c=(G.coachX||[]).find(x=>x.id===P.slice(1).join(':')); return c?{kind:'x',s:c}:null; } if(P[0]==='m'){ const m=G.mgr&&G.mgr[G.user]; return m&&!m.interim&&m.id===P.slice(1).join(':')?{kind:'m',s:m}:null; } return null; }
function asstExtTerms(c,add){ const sal=round5(c.sal*(1+(c.star?.06:.03)*add)); let why=''; if((c.age||0)>=STAFF_RET_AGE)why=`${c.name} 코치(${c.age}세)가 이번 계약을 끝으로 은퇴하겠다고 합니다.`; else if(c.extY===G.year)why=`${c.name} 코치와는 올해 이미 계약을 손봤습니다.`; else if(c.yrs+add>3)why='보조 코치 계약은 최대 3년까지입니다.'; return {c,add,sal,why}; }
function extendAsst(id,add){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp)return '구단을 맡고 있지 않습니다.'; const c=(G.coachX||[]).find(x=>x.id===id); if(!c)return '보조 코치가 없습니다.'; const T=asstExtTerms(c,1); if(T.why)return T.why; staffCtExtend(c,1); c.sal=T.sal; c.extY=G.year; staffHistory('coach',c,'연장 계약',G.user,`보조 코치 1년 연장 · 연 ${money(c.sal)}`); addLog(`보조 코치 ${c.name}와(과) 1년 연장 계약했습니다(연 ${money(c.sal)}).`); return ''; }
/* 지금 제안할 수 없는 이유('', 가능). 이미 연장했으면 그 사실을 말한다 */
function staffRenewWhy(key){ const f=staffRenewFind(key); if(!f)return '이미 떠났거나 바뀐 사람입니다.'; const s=f.s; if(s.yrs>1)return `${s.name}: 이미 계약을 연장했습니다.`; if(f.kind==='c')return coachExtTerms(f.role,1).why; if(f.kind==='x')return asstExtTerms(s,1).why; const T=mgrExtTerms(1); return T?T.why:'감독이 없습니다.'; }
function staffRenewSal(key){ const f=staffRenewFind(key); if(!f)return null; const T=f.kind==='c'?coachExtTerms(f.role,1):f.kind==='x'?asstExtTerms(f.s,1):mgrExtTerms(1); return T?T.sal:null; }
function staffRenewOffer(key){ if(staffOff())return {ok:false,msg:STAFF_OFF_MSG}; const why=staffRenewWhy(key); if(why)return {ok:false,msg:why}; const f=staffRenewFind(key), r=f.kind==='c'?extendCoach(f.role,1):f.kind==='x'?extendAsst(f.s.id,1):extendMgr(1); return r?{ok:false,msg:r}:{ok:true,msg:`${f.s.name}와(과) 1년 재계약했습니다(연 ${money(f.s.sal)}).`}; }
function staffRenewAll(keys){ if(staffOff())return {n:0,names:[],msg:STAFF_OFF_MSG}; const L=(keys||staffExpList().map(x=>x.key)).filter(k=>!staffRenewWhy(k)); const done=[]; for(const k of L){ const r=staffRenewOffer(k); if(r.ok)done.push(staffRenewFind(k).s.name); } return {n:done.length,names:done,msg:done.length?`${done.length}명과 1년씩 재계약했습니다: ${done.join(', ')}.`:'재계약할 수 있는 사람이 없습니다.'}; }
function staffExpNote(){ const L=staffExpList().filter(x=>x.s.expN!==G.year); if(!L.length)return null; L.forEach(x=>x.s.expN=G.year); const ok=L.filter(x=>!staffRenewWhy(x.key));
  const line=x=>{ const why=staffRenewWhy(x.key), sal=staffRenewSal(x.key); return `· ${x.l} ${x.name}(${x.age}세): ${why?why:`1년 재계약 · 연 ${money(sal)}${sal!==x.s.sal?` (지금 ${money(x.s.sal)})`:''}`}`; };
  const acts=[...(ok.length>1?[{l:`모두 재계약 제안(${ok.length}명)`,a:'stRenewAll',v:ok.map(x=>x.key).join(',')}]:[]),...ok.map(x=>({l:`재계약 제안 · ${x.name}`,a:'stRenew',v:x.key})),{l:'코치진 보기',a:'go',v:'staff:coach'}];
  return mail('운영팀',`올해로 계약이 끝나는 코치·감독 ${L.length}명`,`이번 시즌으로 계약이 끝납니다.\n${L.map(line).join('\n')}\n\n재계약 제안은 1년 연장이고 조건은 코치진·감독 화면의 연장과 같습니다. 그대로 두면 시즌 뒤 코치 후보로 나가지만 후보 목록에서 다시 영입할 수 있습니다.${cRetTxt(L.filter(x=>!x.key.startsWith('m:')).map(x=>x.s))}`,{kind:'스태프',acts}); }
function coachExpNote(){ return staffExpNote(); }

/* 보조 코치(커뮤니티 요청 11-07: 훈련 시설 단계가 높으면 코치를 더 둘 수 있게): 4단계 이상 세부 시설 하나마다 1자리, 최대 3자리.
   투수·타격 쪽 후보(1·2군 투수·타격·배터리 코치)를 데려와 그 분야 선수 성장에 작게 보탠다(1명당 육성력에 따라 최대 +2.5%) */
const AX_ROLES=['pc','fp','bc','fb','cc'], AX_MAX=3;
function axSlots(tid){ return Math.min(AX_MAX,FACK.filter(k=>(tid==null||tid===G.user?facOf(k):facLvK(tid,k))>=4).length); } /* 어느 구단이든 그 구단 시설 단계로(다른 구단은 99_ai_parity가 코치 시장에서 채운다) */
const axP=c=>['pc','fp','cc'].includes(c.role);
function axBoost(p){ const X=p.team!=null?axOf(p.team).slice(0,Math.max(0,axSlots(p.team)-pcN(p.team))):[]; /* 정원 밖 코치는 일일 계약 정리 전에도 지도 효과를 주지 않는다. */ const pc=pcAxBoost(p); /* 플레잉코치(99c_playing_coach): 보조 코치의 절반 */ if(!X.length)return 1+pc; return 1+pc+sum(X.filter(c=>axP(c)===!!p.isP&&coachActiveNow(c)).map(c=>clamp((c.dv-50)/800,0,.025))); }
/* 시설 단계가 시즌 중 내려가도 실제 계약을 정리한다. 먼저 플레잉코치를 풀고, 남은 보조 코치는 기존 잔여 연봉 절반 규칙으로 정산한다. */
function asstCapacity(tid){ const X=axOf(tid); pcTrim(tid); const n=Math.max(0,axSlots(tid)-pcN(tid)); if(X.length<=n)return []; const out=X.splice(n); for(const c of out){ coachPaySev(tid,c); staffHistory('coach',c,'보조 코치 계약 종료',tid,'시설 축소로 인한 정원 조정'); delete c.ax; c.yrs=0; (G.cmarket=G.cmarket||[]).push(c); } if(tid===ME())mail('운영팀','보조 코치 자리 축소',`시설 단계가 내려가 보조 코치 ${out.map(c=>c.name).join(', ')}와(과) 계약을 정리했습니다(잔여 연봉 절반 정산).`,{kind:'코치'}); return out; }
function asstCapacityDaily(){ for(const t of G.teams||[])asstCapacity(t.id); }
function hireAsst(id,years){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp)return '구단을 맡고 있지 않습니다.'; years=Math.round(+years); if(!(years>=1&&years<=3))return '보조 코치 계약은 1~3년입니다.'; const X=G.coachX=G.coachX||[]; if(axRoom(G.user)<=0)return `보조 코치 자리가 없습니다(4단계 이상 세부 시설 하나마다 1자리, 지금 ${axSlots()}자리${pcN(G.user)?' · 플레잉코치 1명 포함':''}).`;
  const c=(G.cmarket||[]).find(x=>x.id===id); if(!c||!AX_ROLES.includes(c.role))return '투수·타격·배터리 코치 후보만 보조 코치로 둘 수 있습니다.';
  if(typeof schMarketWhy==='function'){ const why=schMarketWhy(c); if(why)return why; } { const why=coachHireWhy(G.user,c,{years,cur:null}); if(why)return why; } staffCt(c,years); c.ax=true; delete c.res; delete c.folM; delete c.gmFol; X.push(c); G.cmarket=G.cmarket.filter(x=>x.id!==id); if(typeof schStaffJoined==='function')schStaffJoined(c,G.user); try{ obTaken(c.ob,c); }catch(e){} staffHistory('coach',c,'보조 코치 영입',G.user,`${years}년 · 연 ${money(c.sal)}`); addLog(`${c.name}을(를) 보조 ${axP(c)?'투수':'타격'}코치로 ${years}년 연 ${money(c.sal)}에 영입했습니다.`); return ''; }
function fireAsst(id){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp)return '구단을 맡고 있지 않습니다.'; const X=G.coachX||[]; const c=X.find(x=>x.id===id); if(!c)return '보조 코치가 없습니다.'; const pay=coachSev(c); ledgerMe('coach',pay); G.coachX=X.filter(x=>x!==c); staffHistory('coach',c,'보조 코치 계약 종료',G.user,'단장 해임'); c.yrs=0; delete c.ax; G.cmarket.push(c); addLog(`보조 코치 ${c.name}을(를) 내보냈습니다(잔여 연봉 정산 ${money(pay)}).`); return ''; }
function asstYear(){ for(const [tid,o] of Object.entries(G.orgT||{})){ if(!o||!o.coachX||!o.coachX.length)continue; for(const c of o.coachX){ const ob=c.ob&&G.ob?G.ob.find(x=>x.id===c.ob):null; if(ob)c.age=ob.age; else { c.age++; cAgeFall(c); } if(c.cs!=null&&c.cs>G.year)continue; c.yrs--; } const ret=o.coachX.filter(c=>!(c.cs!=null&&c.cs>G.year)&&staffRetNow(c)); for(const c of ret){ staffHistory('coach',c,'은퇴',+tid,`보조 코치 · ${c.age}세`); delete c.ax; c.yrs=0; } const gone=o.coachX.filter(c=>c.yrs<=0&&!ret.includes(c)); o.coachX=o.coachX.filter(c=>c.yrs>0&&!ret.includes(c)); for(const c of gone){ staffHistory('coach',c,'보조 코치 계약 만료',+tid); delete c.ax; c.fromY=G.year; (G.cmarket=G.cmarket||[]).push(c); } } /* 떠난 구단에 남겨 둔 보조 코치도 나이·계약이 흐른다(검수 11-08) */
  const X=G.coachX||[]; for(const c of X){ { const o=c.ob&&G.ob?G.ob.find(x=>x.id===c.ob):null; if(o)c.age=o.age; else { c.age++; cAgeFall(c); } } /* OB 출신은 OB 기록 나이(검수 11-07) */ if(c.cs!=null&&c.cs>G.year)continue; c.yrs--; } const ret=X.filter(c=>!(c.cs!=null&&c.cs>G.year)&&staffRetNow(c)); /* 정식 코치와 같은 은퇴 규칙: 72세면 계약이 남아도 은퇴(검수 11-17 #268) */ for(const c of ret){ staffHistory('coach',c,'은퇴',G.user,`보조 코치 · ${c.age}세`); delete c.ax; c.yrs=0; } if(ret.length&&!G.unemp)mail('운영팀','보조 코치 은퇴',`${ret.map(c=>`${c.name}(${c.age}세)`).join(', ')} 보조 코치가 지도자 생활을 마치고 은퇴했습니다. 빈 자리는 코치 시장에서 채워 주세요.`,{kind:'코치'}); const gone=X.filter(c=>c.yrs<=0&&!ret.includes(c)); G.coachX=X.filter(c=>c.yrs>0&&!ret.includes(c)); for(const c of gone){ staffHistory('coach',c,'보조 코치 계약 만료',G.user); delete c.ax; c.fromY=G.year; G.cmarket.push(c); }
  asstCapacityDaily();
  if(gone.length)mail('운영팀','보조 코치 계약 만료',`${gone.map(c=>c.name).join(', ')}의 보조 코치 계약이 끝났습니다.`,{kind:'코치'}); }

/* 구단 지원 코치 교육. 이력은 사람에게, 지원 인연은 비용을 댄 구단에 남는다. */
const COACH_STUDY_LIMIT=12;
function coachEmployer(c){if(!c)return null;for(const t of G.teams||[])if(Object.values(G.coach?.[t.id]||{}).includes(c))return t.id;if((G.coachX||[]).includes(c))return G.user;for(const [tid,o]of Object.entries(G.orgT||{}))if((o.coachX||[]).includes(c))return +tid;return null;}
function coachStudyLedger(c){const L=Array.isArray(c?.studyHist)?c.studyHist:[],seen=new Set();return L.filter(h=>{if(!h||typeof h!=='object')return false;const key=h.key??[h.tid,h.program,h.from,h.to,h.status].join(':');if(seen.has(key))return false;seen.add(key);return true;});}
function coachStudyCopy(h){return {...h,...(h.before?{before:{...h.before,...(h.before.ab?{ab:{...h.before.ab}}:{})}}:{}),...(h.after?{after:{...h.after,...(h.after.ab?{ab:{...h.after.ab}}:{})}}:{})};}
function coachSupportView(c,tid){const base=Number.isFinite(c?.loy)?clamp(c.loy,0,100):20,history=coachStudyLedger(c).filter(h=>h.status==='completed'&&h.tid===tid).map(coachStudyCopy),active=tid!=null&&coachEmployer(c)===tid;let bonus=0;if(active)for(const h of history){if(!Number.isFinite(h.to)||!Number.isFinite(h.loyalty)||h.loyalty<=0)continue;const age=G.day-h.to;if(age<0)continue;bonus+=h.loyalty*(age<=365?1:age<=730?.5:age<=1095?.25:0);}bonus=Math.min(18,Math.round(bonus*10)/10);return {base,bonus,loyalty:clamp(base+bonus,0,100),history};}
function coachLoyalty(c,tid){return coachSupportView(c,tid).loyalty;}
/* cafe 12-17 부올: every coach attribute has a study path. 'str' (근력 강화) is derived (cStr), so its study gain is kept in c.strUp.
   main: the role's own fields + 유망주 육성·베테랑 관리·지도 전달·소통·데이터 분석 (+ 근력 강화·재활 지도 for the S&C/rehab seats); AI clubs pick among main as before. */
const COACH_STUDY_MED=['cn','fn','rh'];
const coachStudyKey=k=>k==='str'||!!CAB[k];
const coachStudyLabel=k=>k==='str'?'근력 강화':CAB[k]||'';
const coachStudyCap=k=>k==='str'?85:90;
/* the number the ability list shows: 근력 강화·체력 관리·재활 지도 are on the 100-point scale as stored, the rest through dvRaw (same as the coach card) */
const coachStudyShown=(k,v)=>['str','sta','rehab'].includes(k)?Math.round(v*10)/10:Number(dvRaw(v).toFixed(1));
function coachStudyAttrs(c){return c?{...cAb(c),str:cStr(c)}:{};}
function coachStudyGained(c){return Math.round(sum(coachStudyLedger(c).filter(h=>h.status==='completed'&&Number.isFinite(h.gain)).map(h=>Math.max(0,h.gain)))*10)/10;}
function coachStudyFields(c,all){const A=coachStudyAttrs(c),main=[...new Set([...(CDOM[c?.role]||[]),'yng','vet','teach','com','ana',...(COACH_STUDY_MED.includes(c?.role)?['str','rehab']:[])])].filter(coachStudyKey),rest=all?['str',...Object.keys(CAB)].filter(k=>!main.includes(k)):[];return [...main.map(k=>({k,l:coachStudyLabel(k),value:A[k]??45,main:true})),...rest.map(k=>({k,l:coachStudyLabel(k),value:A[k]??45,main:false}))];}
function coachStudyForecastInfo(c,focus,raw){const value=coachStudyAttrs(c)[focus]??90,remaining=Math.max(0,COACH_STUDY_LIMIT-coachStudyGained(c)),room=Math.max(0,coachStudyCap(focus)-value),d=raw*clamp((90-value)/30,.2,1);return {d:Math.max(0,Math.floor(Math.min(room,remaining,d)*10+1e-6)/10),capped:room<Math.min(remaining,d)};}
function coachStudyForecast(c,focus,raw){return coachStudyForecastInfo(c,focus,raw).d;}
/* 12-17 연수 QC #4: the number the ability list will show after a gain d (same rounding as coachStudyGrow and the list): 근력 강화 is
   cStr rounded to a whole number, so +0.3 can show as no change or as +1 */
function coachStudyShownAfter(c,focus,d){if(!c)return 0;if(focus==='str')return d>0?cStrAt(c,Math.round(((c.strUp||0)+d)*10)/10):cStr(c);const v=coachStudyAttrs(c)[focus]??45;return coachStudyShown(focus,d>0?Math.round((v+d)*10)/10:v);}
function coachStudyGrow(c,focus,raw){if(focus==='str'){const v0=cStr(c),sk=c.sk,dv=c.dv,ab={...cAb(c)},want=raw*clamp((90-v0)/30,.2,1),left=Math.max(0,COACH_STUDY_LIMIT-coachStudyGained(c)),capped=coachStudyCap('str')-v0<Math.min(want,left),d=Math.max(0,Math.floor(Math.min(coachStudyCap('str')-v0,want,left)*10+1e-6)/10);if(d>0)c.strUp=Math.round(((c.strUp||0)+d)*10)/10;return {before:{value:v0,sk,dv,ab},after:{value:cStr(c),sk:c.sk,dv:c.dv,ab:{...ab}},gain:d,...(capped?{capped:true}:{})};}
  const A=c.ab={...cAb(c)},model0={...c,ab:{...A}};coachSync(model0);const before={value:focus&&A[focus]!=null?A[focus]:null,sk:c.sk,dv:c.dv,ab:{...A}},keys=focus&&CAB[focus]?[focus]:[...new Set([...(CDOM[c.role]||[]),'yng'])];let room=Math.max(0,COACH_STUDY_LIMIT-coachStudyGained(c)),gain=0,capped=false;
  for(let i=0;i<keys.length;i++){const k=keys[i],v=A[k]??45,want=raw*clamp((90-v)/30,.2,1),share=room/(keys.length-i);if(90-v<Math.min(want,share))capped=true;const d=Math.max(0,Math.floor(Math.min(90-v,want,share)*10+1e-6)/10);A[k]=d>0?Math.round((v+d)*10)/10:v;gain+=d;room-=d;}
  const model1={...c,ab:{...A}};coachSync(model1);for(const k of ['sk','dv']){const old=Number.isFinite(before[k])?before[k]:model0[k];c[k]=Math.max(old,Math.min(90,old+Math.max(0,model1[k]-model0[k])));}return {before,after:{value:focus&&A[focus]!=null?A[focus]:null,sk:c.sk,dv:c.dv,ab:{...A}},gain:Math.round(gain*10)/10,...(capped?{capped:true}:{})};}
/* 12-17 연수 QC #4: one result line for the history card, the chronicle and the mail. Shown numbers use the list's rounding; when the
   shown number does not move the internal gain is named; the cap note appears only when the cap cut the gain (h.capped) */
function coachStudyResultText(h){const value=h?.before?.value,after=h?.after?.value;if(!Number.isFinite(value)||!Number.isFinite(after))return '';const lo=coachStudyShown(h.focus,value),hi=coachStudyShown(h.focus,after),g=Number.isFinite(h.gain)?Math.round(h.gain*10)/10:0;
  return `${coachStudyLabel(h.focus)||'선택 분야'} ${lo} → ${hi}${g>0?(hi===lo?` (내부 +${g}, 화면은 반올림해 그대로)`:` (+${Number((hi-lo).toFixed(1))}${Math.abs((hi-lo)-g)>.05?`, 내부 +${g}`:''})`):' · 추가 상승 없음'}${h.capped?' · 능력 상한에 닿아 오른 폭이 줄었습니다':''}`;}
