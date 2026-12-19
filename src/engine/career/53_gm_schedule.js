/* ===== 단장 일정: 경기 직관·스카우팅 출장·2군 방문 =====
   단장은 모든 경기를 보지 않는다. 결과는 보고로 받고, 볼 경기를 골라 경기장에 간다(혼자, 구단주와, 사장과).
   경기가 없는 날이나 시즌 중 다른 날에는 고교 대회를 보러 가거나 2군을 찾는다.
   - 직관: 혼자면 선수단 기분·감독 관계가 조금 오르고, 구단주와 보면 이기면 신뢰가 오르고 크게 지면 떨어진다. 사장과 보면 예산 이야기를 나눌 수 있다
   - 스카우팅 출장: 그 지역 드래프트 후보를 단장이 직접 본다. 평가 오차가 줄고(스카우트가 없어도 잠재력 판단 가능), 가끔 숨은 원석을 찾는다
   - 2군 방문: 2군 선수 기분이 오르고 유망주 성장 보고를 받는다
   카페 11-14 '고교 방문, 2군 경기 관전 등이 강화돼야': 현장 활동을 늘렸다(수치는 보고에 드러내지 않는다)
   - 고교 방문(school): 고교 시즌 아무 날, 올해 후보가 있는 학교 하나. 그 학교 후보만 평가 오차가 크게 준다(지역 출장보다 좁고 깊게).
     면담 인상(성실함·야망·기질)을 말로 듣고, 학교 감독과 가까워진다. 가장 좋은 후보가 방문을 기억하면 지명 뒤 기분·미국 직행 설득에 조금 낫다.
     같은 학교를 다시 가면 효과가 준다. 학교 방문은 한 주에 한 번
   - 2군 경기 관전(fut): 우리 2군 경기가 있는 날. 그날 잘한 선수·젊은 선수 흐름·코치 평을 실제 능력·성장으로 전한다. 직접 본 선수는 잠재력 추정이 조금 정확해진다.
     뛴 선수 기분·2군 감독 관계는 한 달에 두 번까지만 오른다(훈련장 방문과 함께 센다). 같은 자리 1군 선수만 한 선수가 있으면 콜업 건의를 붙인다
   - 2군 훈련장 방문(farm): 경기 없는 날의 가벼운 방문. 같은 횟수 제한
   - AI 단장도 매달 고교 권역을 돈다(권역 정보망·학교 감독 친분). 우리와 같은 상한 */
const GM_TOURN=[[3,25,4,10,'이마트배 전국고교야구'],[4,25,5,15,'황금사자기 전국고교야구'],[6,5,6,20,'대통령배 전국고교야구'],[7,5,7,22,'청룡기 전국고교야구'],[8,5,8,25,'봉황대기 전국고교야구']];
function gmTourn(d){ const o=dobj(d); for(const t of GM_TOURN){ const a=dnum(o.y,t[0],t[1]), b=dnum(o.y,t[2],t[3]); if(d>=a&&d<=b)return t[4]; } const w=o.w; if(o.m>=3&&d<=gmHsLast(o.y)&&(w===0||w===6))return '고교야구 주말리그'; return null; }
/* QC 12-17: weekend-league trips only up to the last simmed high-school game (13_amateur_league amLastDay) */
function gmHsLast(y){ return typeof amLastDay==='function'?amLastDay(y):dnum(y,8,31); }
/* Bookings left past that day (old saves) are cancelled with a notice. Idempotent and RNG-free (cancelled plans are done) */
function gmScoutPastCut(){ const P=G.gmPlan; if(!P)return 0; let n=0; for(const d in P){ const q=P[d]; if(!q||q.done||q.k!=='scout'||+d<G.day||+d<=gmHsLast(dobj(+d).y))continue; q.done=true; q.miss=true; q.cancelled='고교 시즌 종료'; n++; note('일정',`${dmd(+d)} ${q.x||''} 고교 대회 관전 출장을 취소했습니다. 그해 고교 경기는 ${dmd(gmHsLast(dobj(+d).y))}에 끝나 그날은 경기가 없습니다.`); } return n; }
function gmPlans(){ return G.gmPlan=G.gmPlan||{}; }
function gmPlanAt(d){ return gmPlans()[d]||null; }
/* QC 12-18: a GM abroad (83_personal_life S.trip, from<=d<to) is not at any domestic site that day. Bookings on those days are refused;
   a booking already on such a day is cancelled with the reason and no effect. Only our GM tours, so AI clubs are unaffected. No RNG */
function gmAbroadOn(d){ const t=G.personal&&G.personal.trip; return t&&Number.isFinite(t.to)&&+d>=(t.from??-Infinity)&&+d<t.to?t:null; }
const GM_PLAN_L={attend:'경기 직관',scout:'고교 대회 관전 출장',school:'고교 방문',fut:'2군 경기 관전',farm:'2군 훈련장 방문',tryout:'공개 트라이아웃 참관'};
function gmAbroadCancel(d,q){ const t=gmAbroadOn(d); if(!t||!q||q.done)return false; q.done=true; q.miss=true; q.cancelled='출장과 겹침';
  if(q.mid){ G.mail=(G.mail||[]).filter(m=>m.id!==q.mid); G.stops=(G.stops||[]).filter(m=>m.id!==q.mid); }
  note('일정',`${dmd(+d)} ${q.k==='school'&&q.x?q.x+' 방문':GM_PLAN_L[q.k]||'단장 일정'}을(를) 취소했습니다. 그날 단장님은 ${t.l} 출장 중입니다(${dmd(t.to)} 귀국). 효과는 없습니다.`); return true; }
function gmAbroadSweep(){ const P=G.gmPlan; if(!P||G.unemp)return 0; let n=0; for(const d in P)if(+d>=G.day&&gmAbroadCancel(+d,P[d]))n++; return n; }
/* Personal reminders persist with the GM. Reads and identifiers never use RNG. */
function calNoteDay(n,y){ if(!n||!Number.isInteger(n.d))return null; const o=dobj(n.d); if(!n.repeat)return o.y===y?n.d:null; if(y<o.y)return null; const last=dnum(o.m===12?y+1:y,o.m===12?1:o.m+1,1)-1; return Math.min(dnum(y,o.m,o.d),last); }
function calNotesAt(d){ const y=dobj(d).y; return (G.calNotes||[]).filter(n=>calNoteDay(n,y)===d); }
function calNoteSet(id,d,text,repeat){
  text=String(text??'').trim(); if(!text)return '메모 내용을 입력하세요.'; if(text.length>200)return '메모는 200자까지 입력할 수 있습니다.';
  if(!Number.isInteger(d)||d<dnum(1900,1,1)||d>dnum(3000,12,31))return '날짜를 다시 선택하세요.';
  if(!repeat&&d<G.day)return '한 번만 알림은 오늘 이후 날짜로 등록하세요.';
  const L=G.calNotes||[], old=id?L.find(n=>n.id===id):null; if(id&&!old)return '이미 삭제된 메모입니다.';
  if(!old&&L.length>=100)return '메모는 100개까지 등록할 수 있습니다.';
  const n=old||{id:Math.max(0,...L.map(n=>Number(n.id)||0))+1}; Object.assign(n,{d:old&&old.repeat&&repeat?old.d:d,text,repeat:!!repeat});
  if(!old)(G.calNotes=G.calNotes||[]).push(n); else calNoteSync(n.id); calNotesDaily(); return '';
}
function calNoteDelete(id){ const L=G.calNotes||[],i=L.findIndex(n=>n.id===id); if(i<0)return '이미 삭제된 메모입니다.'; L.splice(i,1); calNoteSync(id); return ''; }
/* QC 12-18: today's alert follows its memo (linked by m.calNote = memo id). Edited: the alert shows the new text. Deleted or moved off today: the alert
   is removed and no longer stops the advance. Earlier days' alerts stay as history. No RNG */
function calNoteText(n){ return [`메모 알림: ${n.text.slice(0,35)}`,`${dstr(G.day)}의 메모입니다.\n\n${n.text}${n.repeat?'\n\n매년 반복하는 메모입니다.':''}`]; }
function calNoteSync(id){ const n=(G.calNotes||[]).find(x=>x.id===id), L=(G.mail||[]).filter(m=>m.calNote===id&&m.day===G.day); if(!L.length)return;
  if(n&&calNoteDay(n,dobj(G.day).y)===G.day){ const [subj,body]=calNoteText(n); for(const m of L){ m.subj=subj; m.body=body; try{ m.ctx=mailContext(subj,m.acts); }catch(e){} } return; }
  const S=new Set(L); G.mail=G.mail.filter(m=>!S.has(m)); G.stops=(G.stops||[]).filter(m=>!S.has(m)&&!(m&&m.calNote===id&&m.day===G.day)); if(n&&n.sent===G.day)delete n.sent; }
/* Old saves: an alert whose memo is gone no longer stops the advance (idempotent, RNG-free) */
function calNoteOrphans(){ const ids=new Set((G.calNotes||[]).map(n=>n.id)), dead=m=>m&&m.calNote!=null&&!ids.has(m.calNote); for(const m of G.mail||[])if(dead(m)&&m.imp)m.imp=false; if((G.stops||[]).some(dead))G.stops=G.stops.filter(m=>!dead(m)); }
function calNotesDaily(){
  if(G._away)return; calNoteOrphans();
  for(const n of calNotesAt(G.day)){ if(n.sent===G.day)continue; n.sent=G.day;
    const m=mail(G.unemp?'야인':`비서 ${secName()}`,...calNoteText(n),{imp:true,cat:'must',kind:'일정',acts:[{l:'캘린더에서 보기',a:'calJump',v:G.day}]});m.calNote=n.id;
  }
}
/* 예약은 실제 편성 순서의 한 경기에 붙인다. 조회는 난수·저장 상태를 바꾸지 않는다. */
function gmGameRows(d){ return typeof rainGames==='function'?rainGames(+d):dayGames(+d).map(([h,a],j,L)=>({h,a,ordinal:L.slice(0,j+1).filter(m=>m[0]===h&&m[1]===a).length})); }
function gmGameKey(d,h,a,i=1){ return {d:+d,h,a,i}; }
function gmGamePick(d,tid,home,op){ return gmGameRows(d).find(m=>!m.overflow&&(home?m.h===tid:m.h===tid||m.a===tid)&&(op==null||(m.h===tid?m.a:m.h)===op)); }
function gmWatchBooking(next){ const row=gmGamePick(next.d,G.user,false,next.op); return {day:next.d,op:next.op,...(row?{gk:gmGameKey(next.d,row.h,row.a,row.ordinal)}:{})}; }
function gmWatchChoose(next,saved){ if(saved&&saved.day>G.day&&gmPlanLive(saved.day,saved))return saved; const p=next&&gmPlanAt(next.d); return p&&p.k==='attend'&&!p.done&&gmPlanLive(next.d,p)?{day:next.d,op:p.op,...(p.gk?{gk:p.gk}:{})}:next?gmWatchBooking(next):null; }
/* Next-game label: a booking for another opponent or the later leg of a doubleheader is not for this card. */
function gmWatchSameNext(n,p){ if(!n||!p||+p.day!==+n.d)return false; if(!p.gk)return (p.op==null||p.op===n.op)&&gmPlanLive(n.d,p); const h=n.home?G.user:n.op,a=n.home?n.op:G.user; const row=gmGameRows(n.d).find(m=>!m.overflow&&m.h===h&&m.a===a); return !!row&&gmGameMatches(p,n.d,h,a,row.ordinal); }
function gmWatchResult(p){ if(!p)return null; const L=(G.games||[]).map((g,i)=>({g,i})).filter(({g})=>g.gid!=null&&g.day===p.day&&(g.home===G.user||g.away===G.user)&&gmGameMatches(p,g.day,g.home,g.away,g.dh||g.gi||1)); return L.length?{i:L.reduce((a,b)=>b.g.gid<a.g.gid?b:a).i}:null; }
/* 관전·결과만 보기 버튼(카페 11-19: '3D 중계로 보기'를 눌렀는데 중계 없이 경기만 지나갔다).
   비로 밀린 경기의 예약은 새 날짜(몇 주 뒤일 수 있다)로 옮겨 둔다. 그 예약이 '다음 경기' 요청을 대신하면 누를 때마다 다음 경기를 치르고도 예약 날짜의 기록만 찾아 화면 없이 넘어갔다.
   gmWatchSaved: 다음 경기보다 뒤 날짜의 예약은 이번 요청으로 쓰지 않는다. gmWatchLater: 그런 예약은 그 경기 날 다시 묻도록 남겨 둔다.
   gmWatchPlayed: 고른 경기 기록, 없으면 이번 진행(d0 다음 날부터)에서 실제로 치른 우리 첫 경기(other=1). 모두 조회만 하고 난수·저장 상태를 바꾸지 않는다 */
function gmWatchSaved(next,saved){ return saved&&next&&saved.day>next.d?null:saved||null; }
function gmWatchLater(next,saved){ return saved&&next&&saved.day>next.d&&gmPlanLive(saved.day,saved)?saved:null; }
function gmWatchPlayed(plan,d0){ const res=gmWatchResult(plan); if(res)return {res,other:0}; const L=(G.games||[]).map((g,i)=>({g,i})).filter(({g})=>g.gid!=null&&g.day>d0&&g.day<=G.day&&(g.home===G.user||g.away===G.user)); return L.length?{res:{i:L.reduce((a,b)=>b.g.gid<a.g.gid?b:a).i},other:1}:{res:null,other:0}; }
function gmGameMatches(p,d,h,a,i=1){ if(p.gk)return p.gk.d===+d&&p.gk.h===h&&p.gk.a===a&&p.gk.i===i;
  const op=h===G.user?a:h; if(p.op!=null&&p.op!==op||p.a!=null&&p.a!==a||p.home!=null&&p.home!==(h===G.user))return false;
  if(p.op==null&&p.a==null){ const L=gmGameRows(d).filter(m=>p.k==='attend'?m.h===G.user||m.a===G.user:m.h===h); if(L.length!==1||L[0].h!==h||L[0].a!==a)return false; }
  const rows=gmGameRows(d).filter(m=>m.h===h&&m.a===a); return rows.length<=1&&i===1; }
/* 독립 구단에도 개인 구단주는 있다. 모기업 유무 대신 실제 동행 인물을 확인한다. */
function gmCompanion(x,tid=G.user){if(!['owner','ceo'].includes(x))return null;const p=bossOf(tid)[x==='ceo'?'ceo':'own']||null;return p&&p.self?null:p;} /* 단장이 사장을 겸하면(cafe 12-09) 사장 동행은 없다 */
function gmPlanLeave(tid){const text='소속 구단을 떠나 직관 일정을 종료했습니다.';const mids=new Set(Object.values(G.gmPlan||{}).filter(p=>p.tid==null||p.tid===tid).map(p=>p.mid).filter(Boolean));for(const m of G.mail||[])if(mids.has(m.id)||m.ctx?.tid===tid&&(m.acts||[]).some(a=>a.a==='watchPlan')){m.ctx={...m.ctx,tid};m.read=true;m.imp=false;m.closed={label:'기한 종료',text,expired:true};if(!(m.body||'').includes('[종료] '+text))m.body=(m.body||'')+'\n\n[종료] '+text;m.acts=[];mids.add(m.id);}G.stops=(G.stops||[]).filter(m=>!mids.has(m.id));}
/* 그날 우리 경기 상대(엔진이 치를 순서: 미룬 경기·정규 편성·포스트시즌 차전) */
function gmOpsOn(d){ const L=dayGames(d).filter(m=>m.includes(G.user)).map(m=>m[0]===G.user?m[1]:m[0]); const q=psOursAt(d); if(q)L.push(q.op); return L; }
/* 직관 예약은 잡은 경기(상대)에 붙는다: 그 상대 경기가 그날 열려야 유효(옛 저장은 상대 없이 그날 경기만, 검수 11-09zo) */
function gmPlanLive(d,q){ const rows=gmGameRows(d).filter(m=>!m.overflow&&(m.h===G.user||m.a===G.user)); if(rows.some(m=>gmGameMatches(q,+d,m.h,m.a,m.ordinal)))return true; if(q.gk)return false; /* no ordinal in old bookings: don't promise a game that execution can't identify */ const ps=psOursAt(+d); return !!ps&&(q.op==null||q.op===ps.op)&&(q.home==null||q.home===ps.home); }
function gmPlanSet(d,k,x){ if(d<=G.day)return '지난 날짜입니다.'; const P=gmPlans(); const drop=()=>{ const o=P[d]; if(o&&o.mid){ G.mail=G.mail.filter(m=>m.id!==o.mid); G.stops=(G.stops||[]).filter(m=>m.id!==o.mid); } }; /* 정지 목록의 알림도 함께(검수 11-09zzc #25) */ /* 같은 날 일정을 바꾸거나 지우면 옛 '내일 직관' 알림은 지운다. 변경이 거절되면 그대로 둔다(검수 11-06) */ if(!k){ drop(); delete P[d]; return '일정을 지웠습니다.'; }
  { const ab=gmAbroadOn(d); if(ab)return `출장과 겹침: 그날은 ${ab.l} 출장 중입니다(${dmd(ab.to)} 귀국). 귀국한 뒤 날짜로 잡으세요.`; }
  const ops=gmOpsOn(d);
  if(k==='attend'&&!ops.length)return '그날은 우리 경기가 없습니다.';
  if(k==='attend'&&x==='ceo'&&typeof legCeoSelf==='function'&&legCeoSelf(G.user))return '단장님이 대표이사(사장)를 겸하고 있어 사장 동행은 없습니다.';
  if(k==='attend'&&['owner','ceo'].includes(x)&&!gmCompanion(x))return '현재 동행할 '+(x==='owner'?'구단주':'사장')+'가 없습니다.';
  if(k==='attend'&&['owner','ceo'].includes(x)&&typeof cwAttDecline==='function'){ const no=cwAttDecline(x,d); if(no)return no; } /* owner 12-03: attendance trait */
  if(k==='scout'&&!gmTourn(d))return '그날은 고교 대회가 없습니다.';
  if(k==='scout'&&!REG.includes(x))return '지역을 고르세요.';
  if(k==='farm'&&!(dobj(d).m>=4&&dobj(d).m<=9))return '2군 경기가 없는 시기입니다.';
  if(k==='school'){ const w=gmSchWhy(d,x); if(w)return w; }
  if(k==='tryout'&&!tryIsDay(+d))return '그날은 공개 트라이아웃이 없습니다.'; /* 94_tryout */
  const fg=k==='fut'||k==='farm'?flGameOn(G.user,d):null; if(k==='fut'&&!fg)return '그날은 우리 2군 경기가 없습니다.'; if(k==='farm'&&fg)k='fut'; /* 2군 경기가 있는 날 방문은 경기 관전으로 */
  if(k==='attend'&&x==='owner'){ const n=Object.entries(P).filter(([dd,p])=>p.k==='attend'&&p.x==='owner'&&!p.done&&+dd>G.day&&+dd!==+d&&gmPlanLive(dd,p)).length; /* 열리지 않을 경기(일찍 끝난 시리즈의 남은 차전) 예약은 세지 않는다(검수 11-09zo) */ /* 같은 날을 다시 잡는 것은 새 예약이 아니다 */ /* 앞으로 유효한 일정만 센다 */ if(n>=2)return '구단주와의 직관은 한 번에 두 경기까지만 잡을 수 있습니다.'; }
  const game=k==='attend'?gmGamePick(d,G.user,false):null;
  drop(); P[d]={k,x:k==='fut'?null:x||null,done:false,...(k==='fut'?{op:fg.op,home:fg.home,fr:fg.r}:{}),...(k==='attend'?{op:ops[0],tid:G.user,...(game?{gk:gmGameKey(d,game.h,game.a,game.ordinal)}:{}),...(['owner','ceo'].includes(x)?{person:bossOf(G.user)[x==='ceo'?'ceo':'own'].id}:{})}:{})};
  if(k==='attend'&&+d===G.day+1)gmAttendWarn(P[d]); /* 내일 경기를 오늘 잡으면 전날 알림을 바로 보낸다(검수 11-06) */
  if(k==='tryout')return `${dmd(d)} 공개 트라이아웃 참관을 잡았습니다.`;
  return k==='attend'?`${dmd(d)} 경기 직관을 잡았습니다${x==='owner'?'(구단주 동행)':x==='ceo'?'(사장 동행)':''}. 전날 알려 드립니다.`:k==='scout'?`${dmd(d)} ${x} ${gmTourn(d)} 관전 출장을 잡았습니다.`:k==='school'?`${dmd(d)} ${x} 방문을 잡았습니다.`:k==='fut'?`${dmd(d)} 2군 ${flName(fg.op)}전 관전을 잡았습니다.`:`${dmd(d)} 2군 훈련장 방문을 잡았습니다.`; }
/* 고교 시즌: 3~10월, 그해 드래프트 전까지 */
function gmSchSeason(d){ const o=dobj(d); if(o.m<3||o.m>10)return false; const dr=G.cal&&G.cal.draft; return !(dr!=null&&d>=dr&&dobj(dr).y===o.y); }
/* QC 12-18: G.draftClass is this year's class (made on Jan 1). A visit in a later year is booked only once that year's list is out */
function gmSchNextYr(d){ return `${dobj(d).y}년 고교 방문은 그해 드래프트 후보 명단이 나오는 1월 1일부터 잡을 수 있습니다.`; }
/* 올해 드래프트 후보가 있는 고교(대학 제외): [{n,reg,L}] */
function gmSchools(reg){ const m={}; for(const id of G.draftClass||[]){ const p=G.players[id]; if(!p||!p.prospect||p.college||!p.school||reg&&p.region!==reg)continue; (m[p.school]=m[p.school]||{n:p.school,reg:p.region,L:[]}).L.push(p); } return Object.values(m).sort((a,b)=>a.n<b.n?-1:1); }
const gmSchoolCounts=p=>p?.k==='school'&&!p.miss&&!p.cancelled;
function gmSchWhy(d,x){ if(!gmSchSeason(d))return '고교 시즌이 아닙니다.'; if(dobj(d).y!==dobj(G.day).y)return gmSchNextYr(d); if(!gmSchools().some(s=>s.n===x))return '올해 드래프트 후보가 있는 학교를 고르세요.';
  const near=Object.entries(gmPlans()).find(([dd,p])=>gmSchoolCounts(p)&&+dd!==+d&&Math.abs(+dd-d)<7); if(near)return `학교 방문은 한 주에 한 번입니다. ${dmd(+near[0])}에 ${near[1].x} 방문이 있습니다.`; return ''; }
/* 올해 현장 활동 기록(구단·연도가 바뀌면 새로): mon 월별 2군 방문·관전 횟수, sch 학교별 방문 횟수 */
function gmFld(){ let F=G.gmFld; if(!F||F.t!==G.user||F.y!==G.year)F=G.gmFld={t:G.user,y:G.year,mon:{},sch:{}}; return F; }
/* 2군 기분·관계 효과는 한 달에 두 번까지(관전·훈련장 방문 합산) */
function gmFarmFull(){ const F=gmFld(), m=dobj(G.day).m, n=F.mon[m]||0; F.mon[m]=n+1; return n<2; }
/* 한꺼번에 잡기(카페 11-14: 하루하루 말고 기간·대회 단위로). 출장만: 오늘 다음 날부터 고른 날까지, 또는 그 대회 기간 전체. 이미 잡은 직관·방문은 그대로 둔다 */
function gmTournSpan(d){ const o=dobj(d); for(const t of GM_TOURN){ const a=dnum(o.y,t[0],t[1]), b=dnum(o.y,t[2],t[3]); if(d>=a&&d<=b)return [a,b,t[4]]; } return null; }
function gmPlanBulk(d,x,mode,auto){ if(mode==='fut')return gmPlanBulkFut(+d,x); if(mode==='school')return gmPlanBulkSch(+d,x); if(mode==='schm'||mode==='schs'){ const R=gmSchRange(+d,mode); return R?gmPlanBulkSch(R[1],x,R[0]):'고교 시즌에 남은 날이 없습니다.'; } if(!REG.includes(x))return '지역을 고르세요.'; d=+d; let a=G.day+1, b=d; if(mode==='tourn'){ const S=gmTournSpan(d); if(!S)return '대회 기간이 아닙니다.'; a=Math.max(a,S[0]); b=S[1]; }
  const P=gmPlans(); let n=0, kept=0; for(let i=a;i<=b;i++){ if(!gmTourn(i))continue; const o=P[i]; if(o&&(auto||o.k!=='scout')){ kept++; continue; } if(o&&o.x===x&&!o.done)continue; if(gmPlanSet(i,'scout',x).includes('출장을 잡았습니다'))n++; } /* auto fills empty days only; a day already on this region's trip is not counted again (QC 12-17) */
  return n?`${dmd(a)}~${dmd(b)} 고교 대회 ${n}일을 ${x} 출장으로 잡았습니다.${kept?` 직관·2군 방문을 잡은 ${kept}일은 그대로 둡니다.`:''}`:'그 기간에 잡을 고교 대회 날이 없습니다.'; }
/* 달력 표시용 묶음(카페 '그날 일정이 잡혔는지 하루하루 눌러봐야'): 같은 지역 출장은 빈 날 6일까지, 2군 관전은 3일까지 하나의 기간으로 잇는다. 다른 일정이 끼어도 기간은 이어진다. 읽기만 한다
   [{k,key,x,a,b,days,p,multi}] — a~b 사이에 걸친 묶음만, 취소된 일정은 뺀다 */
function gmPlanSpans(a,b){ const P=gmPlans(), out=[], open={}; const D=Object.keys(P).map(Number).filter(d=>P[d]&&!P[d].miss&&!P[d].cancelled).sort((x,y)=>x-y);
  for(const d of D){ const p=P[d], key=p.k==='scout'?'scout:'+p.x:p.k==='fut'?'fut':null, r=key&&open[key];
    if(r&&d-r.b-1<=(p.k==='scout'?6:3)){ r.b=d; r.days.push(d); continue; } const n={k:p.k,key,x:p.x,a:d,b:d,days:[d],p}; if(key)open[key]=n; out.push(n); }
  return out.filter(s=>s.b>=a&&s.a<=b).map(s=>({...s,multi:s.days.length>1})); }
/* 우리 2군 경기를 오늘 다음 날부터 고른 날까지 관전으로(x='home'이면 홈 경기만). 다른 일정은 그대로 둔다. 효과는 한 달 두 번 상한이라 많이 잡아도 쌓이지 않는다 */
function gmPlanBulkFut(d,x,auto){ const P=gmPlans(); let n=0, kept=0; for(let i=G.day+1;i<=d;i++){ const g=flGameOn(G.user,i); if(!g||x==='home'&&!g.home)continue; const o=P[i]; if(o&&(auto||o.k!=='fut'&&o.k!=='farm')){ kept++; continue; } if(o&&o.k==='fut'&&!o.done&&o.op===g.op&&o.home===g.home)continue; /* already booked: not a new booking (QC 12-17) */ gmPlanSet(i,'fut'); if(P[i]&&P[i].k==='fut')n++; }
  return n?`${dmd(G.day+1)}~${dmd(d)} 우리 2군 ${x==='home'?'홈 ':''}경기 ${n}경기를 관전으로 잡았습니다.${kept?` 다른 일정이 있는 ${kept}일은 그대로 둡니다.`:''} 선수단 기분은 한 달에 두 번까지만 오릅니다.`:'그 기간에 잡을 우리 2군 경기가 없습니다.'; }
/* 그 지역 학교를 한 주에 한 곳씩: 덜 가 본 학교부터. 주 1회 제한은 gmPlanSet이 그대로 지킨다 */
function gmPlanBulkSch(d,reg,from){ if(!REG.includes(reg))return '지역을 고르세요.'; { const a0=Math.max(G.day+1,from||0); if(dobj(a0).y!==dobj(G.day).y&&gmSchSeason(Math.min(d,dnum(dobj(a0).y,10,31))))return gmSchNextYr(a0); } const S=gmSchools(reg); if(!S.length)return '그 지역에는 올해 후보가 있는 학교가 없습니다.'; const P=gmPlans(), F=gmFld();
  const cnt=n=>(F.sch[n]||0)+Object.entries(P).filter(([dd,p])=>gmSchoolCounts(p)&&p.x===n&&+dd>G.day).length; let n=0; const a=Math.max(G.day+1,from||0);
  for(let i=a;i<=d;i++){ if(P[i]||!gmSchSeason(i))continue; const s=[...S].sort((a,b)=>cnt(a.n)-cnt(b.n)||(a.n<b.n?-1:1))[0]; gmPlanSet(i,'school',s.n); if(P[i]&&P[i].k==='school')n++; }
  return n?`${dmd(a)}~${dmd(d)} ${reg} 학교 방문 ${n}곳을 한 주에 한 번씩 잡았습니다.`:'그 기간에는 더 잡을 수 있는 학교 방문이 없습니다. 학교 방문은 한 주에 한 번입니다.'; }
/* 국사왕 제안: 고교 방문을 달 단위·시즌 전체로 한꺼번에. schm은 d가 든 달, schs는 그해 고교 시즌(3~10월, 드래프트 전) 끝까지. 남은 날이 없으면 null.
   주 1회·같은 학교 효과 감소·다른 일정 보존은 gmPlanBulkSch·gmPlanSet 규칙 그대로다 */
function gmSchRange(d,mode){ const o=dobj(d); let a, b;
  if(mode==='schm'){ a=dnum(o.y,o.m,1); b=dnum(o.m===12?o.y+1:o.y,o.m===12?1:o.m+1,1)-1; }
  else { const y=dobj(G.day).y; a=dnum(y,3,1); b=dnum(y,10,31); }
  a=Math.max(a,G.day+1); while(a<=b&&!gmSchSeason(b))b--; while(a<=b&&!gmSchSeason(a))a++; return a<=b?[a,b]:null; }
/* 매주 자동 잡기(카페 11-19 '단장 일정' 묶음): G.gmAuto={sch:권역, scout:권역, fut:'all'|'home'}. 없으면(옛 저장) 아무것도 하지 않는다.
   날이 넘어갈 때마다 앞으로 7일을 손으로 '한꺼번에' 누를 때와 같은 함수(gmPlanBulkSch·gmPlanBulk·gmPlanBulkFut)로 채운다. 이미 잡힌 날은 그대로,
   주 1회·같은 학교 효과 감소·대회 날만 출장 같은 규칙은 gmPlanSet이 그대로 지킨다. 난수는 쓰지 않는다.
   우리 구단(G.user)의 G.gmPlan만 다룬다. AI 구단은 gmAiFieldDaily로 따로 돌며 이 일정 체계를 쓰지 않는다 */
function gmAuto(){ return G.gmAuto||null; }
function gmAutoSet(k,v){ const A=G.gmAuto=G.gmAuto||{}; if(A[k]===v)delete A[k]; else A[k]=v; const on=A[k]||null; if(!Object.keys(A).length)delete G.gmAuto; return on; }
function gmAutoFill(h){ const A=gmAuto(); if(!A||G.unemp)return 0; const P=gmPlans(), d=G.day+(h||7), n0=Object.keys(P).length;
  if(A.sch&&REG.includes(A.sch))gmPlanBulkSch(d,A.sch);
  if(A.scout&&REG.includes(A.scout))gmPlanBulk(d,A.scout,'upto',1);
  if(A.fut==='all'||A.fut==='home')gmPlanBulkFut(d,A.fut,1); /* auto never overwrites a booked day (QC 12-17: an auto trip replaced a hand-booked region) */
  return Object.keys(P).length-n0; }
/* 전날: 직관 알림(진행을 멈춘다). 당일: 출장·방문 결과 */
function gmPlanDaily(){ if(G.unemp)return; try{ gmAutoFill(); }catch(e){} try{ const o=dobj(G.day); if(o.m===3&&o.d>=1&&G.gmPlanTip!==o.y&&!G.gmPlanTipSeen){ G.gmPlanTip=o.y; G.gmPlanTipSeen=1; mail('스카우트팀장','달력에서 단장 일정을 잡을 수 있습니다','일정 화면의 달력에서 앞으로의 날짜를 누르면 고교 대회 출장, 고교 방문, 경기 직관, 2군 경기 관전을 잡을 수 있습니다. 출장은 그 지역 후보를 넓게, 고교 방문은 한 학교 후보를 깊게 봅니다. 2군 경기를 보면 선수들 흐름을 직접 확인합니다. 출장과 2군 관전은 기간을 정해 한꺼번에 잡을 수도 있습니다.',{kind:'운영',acts:[{l:'일정 열기',a:'go',v:'league:score'}]}); } }catch(e){} /* 카페 11-14: 60시즌을 해도 몰랐다는 기능을 한 번 알린다 */ const P=gmPlans(); const tm=P[G.day+1];
  if(tm&&!tm.done&&tm.k==='attend'&&!tm.warned)gmAttendWarn(tm);
  /* 우천 순연 등으로 열리지 않은 직관 일정은 취소한다(구단주 동행 한도를 계속 차지하지 않게). 오늘 할 일이 없어도 먼저 정리한다 */
  for(const d in P){ const q=P[d]; if(+d<G.day&&!q.done&&q.k==='attend'){ q.done=true; q.miss=true; if(q.mid){G.mail=G.mail.filter(m=>m.id!==q.mid);G.stops=(G.stops||[]).filter(m=>m.id!==q.mid);} note('일정',`${dmd(+d)} 직관하려던 경기가 열리지 않아 일정을 취소했습니다.`); } }
  /* 앞으로의 직관 중 그 경기가 사라졌거나(시리즈가 일찍 끝남) 상대가 바뀐 예약은 바로 취소(검수 11-09zo) */
  for(const d in P){ const q=P[d]; if(+d>=G.day&&!q.done&&q.k==='attend'&&!gmPlanLive(d,q)){ const L=gmOpsOn(+d); q.done=true; q.miss=true; if(q.mid){G.mail=G.mail.filter(m=>m.id!==q.mid);G.stops=(G.stops||[]).filter(m=>m.id!==q.mid);} const same=L.length&&(q.op==null||L.includes(q.op)); note('일정',same?`${dmd(+d)} 예약한 경기 순번을 확인할 수 없어 직관 일정을 취소했습니다. 달력에서 다시 잡을 수 있습니다.`:L.length?`${dmd(+d)} 직관하려던 ${tshort(q.op)}전이 그날 열리지 않고 상대가 ${[...new Set(L)].map(tshort).join('·')}(으)로 바뀌어 직관 일정을 취소했습니다. 다시 잡을 수 있습니다.`:`${dmd(+d)} 직관하려던 경기가 열리지 않아(시리즈 종료 등) 직관 일정을 취소했습니다.`); } }
  try{ gmScoutPastCut(); }catch(e){}
  try{ gmAbroadSweep(); }catch(e){}
  for(const d in P)if(+d<G.day-40)delete P[d];
  const p=P[G.day]; if(G.gmTripAcc&&!(p&&!p.done&&p.k==='scout'&&p.x===G.gmTripAcc.reg))gmTripFlush(); /* 출장이 끊기면(취소 등) 모아 둔 관전 노트를 보낸다 */
  if(!p||p.done)return;
  if(p.k==='scout'){ p.done=true; gmScoutTrip(p.x); }
  else if(p.k==='school'){ p.done=true; gmSchoolVisit(p.x); } }
/* 2군 관전·방문은 그날 퓨처스 경기가 끝난 뒤(flPlayDay 다음에 부른다). 경기가 열리지 않았으면 훈련장만 둘러본다 */
function gmPlanFarmDaily(){ if(G.unemp)return; const p=gmPlanAt(G.day); if(!p||p.done||(p.k!=='farm'&&p.k!=='fut'))return; const g=flOurGame(G.day); p.done=true;
  if(p.k==='fut'&&g&&!flPlanMatches(p,g)){ p.cancelled='퓨처스 대진 변경'; p.miss=true; note('일정',`${dmd(G.day)} 예약한 2군 상대와 실제 대진이 달라 관전 일정을 취소했습니다. 다시 예약할 수 있습니다.`); return; }
  if(g)gmFutWatch(g); else gmFarmVisit(p.k==='fut'); }
/* 직관 경기가 끝난 뒤(applyGame 이후 호출) */
/* The booked owner/CEO is no longer the club's (or there is none): same check on the day before and on the day (QC 12-18). No RNG */
function gmCompanionGone(p){ if(!p||!['owner','ceo'].includes(p.x)||cwActorMatches(p.x==='ceo'?'ceo':'own',p.tid,p.person))return ''; return gmCompanion(p.x,p.tid??G.user)?'인물 교체':'동행 인물 부재'; }
function gmCompanionCancel(p){ const why=gmCompanionGone(p); if(!why)return false; p.done=true; p.cancelled=why; if(p.mid){ G.mail=(G.mail||[]).filter(m=>m.id!==p.mid); G.stops=(G.stops||[]).filter(m=>m.id!==p.mid); } note('일정','함께 가기로 한 사람이 자리를 떠나 직관 일정을 취소했습니다. 불이익은 없습니다.'); return true; }
function gmAttendResult(rec){ const p=gmPlanAt(rec.day); if(!p||p.k!=='attend'||p.done)return; if(!gmGameMatches(p,rec.day,rec.home,rec.away,rec.dh||rec.gi||1))return; /* 날짜·대진·DH 순번까지 일치한 경기만 */ if(gmCompanionCancel(p))return; if((p.x==='owner'||p.x==='ceo')&&cwStart(rec,p))return; /* 구단주·사장 동석: 동석 관람 대화로 */ p.done=true; const t=team(G.user); const ms=rec.home===G.user?rec.hs-rec.as:rec.as-rec.hs; const L=[];
  const m=G.mgr[G.user]; if(m&&!m.interim){ m.rel=clamp(m.rel+1,0,100); L.push('감독 관계 조금 개선'); } for(const q of playersOf(G.user).filter(q=>q.e1))q.mor=clamp((q.mor??60)+1,0,100); L.push('1군 선수단 기분 조금 상승');
  if(p.x==='owner'){ const d=ms>0?.5:ms<=-5?-1.5:0; trustUp(t,d,'cw'); /* owner 12-03: win +0.5 (was +1.5), capped */ L.push(d?`구단주 신뢰 ${d>0?'조금 상승':'조금 하락'}`:'구단주 신뢰 변화 없음');
    const B=bossOf(G.user); const cm=mail('구단주실',`구단주와 함께 본 경기: ${ms>0?'승리':ms<0?'패배':'무승부'}`,`${ms>0?'"오늘 같은 경기를 자주 보고 싶군요. 수고했습니다."':ms<=-5?'"이런 경기를 보여 주려고 날 부른 겁니까?"':'"쉽지 않은 경기였군요. 계속 지켜보겠습니다."'}\n\n${L.join(' · ')}`,{kind:'구단주'}); if(cm&&cm.id)cm.sgid=rec.gid; void B; } /* 중계를 마칠 때까지 감출 소식(검수 11-09zzc #11) */
  else if(p.x==='ceo'){ L.push('사장과 예산 이야기를 나눴습니다'); const b=budget(); if(b.roomGoal<0&&R()<.5){ trustUp(t,.5,'cw'); L.push('사장이 구단주에게 현장 사정을 잘 전해 주기로 했습니다. 신뢰 조금 상승'); } mail('사장실','사장과 함께 본 경기',L.join(' · '),{kind:'구단주'}); }
  else note('일정',`직관을 마쳤습니다. ${L.join(' · ')}.`); }
/* QC 12-17: the GM observes only players who appear in that day's game records for the region. When the day's records exist (amateur league on and
   simmed), absent candidates are never filled in; underclassmen who played are observed and named too, even if the region has no candidates this year.
   The old draw (league off / no records) stays, and its R() draws happen exactly where they did before. */
function gmTripLow(id){ const e=amPipe().L[id]; return e?`${e.n}(${e.s} ${amGrade(e,G.year)}학년)`:''; }
function gmTripNames(P,low){ const L=[]; if(P.length)L.push(`직접 본 후보: ${P.map(p=>`${p.name}(${posLabel(p)}, ${p.school||p.region})`).join(', ')}`); const U=(low||[]).map(gmTripLow).filter(Boolean); if(U.length)L.push(`직접 본 저학년 ${U.length}명: ${U.join(', ')}`); return L.join('\n'); }
function gmScoutTrip(reg){ const tn=gmTourn(G.day)||'고교 대회'; const C=(G.draftClass||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect&&p.region===reg&&!p.college);
  const rec=amOn()&&amTodayOk(G.day), TS=typeof amTripSeen==='function'?amTripSeen(reg):null; /* 그날 실제로 열린 경기(13_amateur_league): 뛴 선수를 그 경기 기록과 함께 본다 */
  const live=TS?[...new Set(TS.filter(x=>x.kind==='p').map(x=>G.players[x.id]).filter(p=>p&&C.includes(p)))]:[], low=TS?[...new Set(TS.filter(x=>x.kind==='e'&&amPipe().L[x.id]).map(x=>x.id))]:[];
  if(!C.length&&!low.length){ note('스카우트',`${reg} ${tn}을(를) 보고 왔지만 올해 드래프트 후보가 눈에 띄지 않았습니다.`); return; }
  const draw=C.length&&!live.length?legacyDrawOrder(C).slice(0,Math.min(C.length,ri(5,9))):null; /* same R() draws as before the fix; used only without game records */
  const seen=live.length?live:rec?[]:draw||[]; for(const p of seen)gmObserve(p); const vk=areaVisitAdd(seen); /* 다녀온 권역 정보망이 조금 오른다 */
  if(TS){ const done=new Set(seen.map(p=>p.id)); for(const x of TS){ if(done.has(x.id))continue; done.add(x.id); const s=x.kind==='e'?amPipe().L[x.id]:G.players[x.id]; if(s)obsAdd(s,G.user,1); } } /* 단장이 직접 본 후보는 gmObserve로 센다(관찰 횟수 하나, 스카우트 1단계). 경기에 나온 저학년도 하루 한 번 */
  const box=TS?`\n\n오늘 경기에서 본 기록\n${TS.filter(x=>x.kind==='p').slice(0,6).map(x=>{ const p=G.players[x.id]; return p?`${p.name}(${p.school}): ${x.b}`:''; }).filter(Boolean).join('\n')}${low.length?`\n저학년: ${TS.filter(x=>x.kind==='e').slice(0,3).map(x=>{ const e=amPipe().L[x.id]; return e?`${e.n}(${e.s} ${amGrade(e,G.year)}학년) ${x.b}`:''; }).filter(Boolean).join(' · ')}`:''}`:'';
  /* 단장 눈에 들어온 선수도 실제 잠재력이 아니라 직접 본 평가(오차 포함)로 고른다 */ const pool=live.length?live.slice(0,12):draw||[]; /* the old seen list: the gem roll walks it so main R() use is unchanged; only a player actually seen can be picked */ const ev=new Map([...new Set([...seen,...pool])].map(p=>{ const rp=scoutReport(p); return [p.id,rp.ofp??rp.cur]; })); const top=[...seen].sort((a,b)=>ev.get(b.id)-ev.get(a.id)).slice(0,3); const gem0=pool.find(p=>ev.get(p.id)>=58&&(p.press==null||p.press>30)&&R()<.5), gem=gem0&&seen.includes(gem0)?gem0:null;
  const added=gem?(gem.gmGem=G.year,amFollowAdd(gem.id)):false; /* QC 12-17: say 'added' only when the watch list actually changed */
  /* 단장 노트 묶기(사용자 11-30: 같은 대회 관전 노트가 매일 와서 의미가 없다): 같은 권역 출장은 마지막 날 한 통으로. 처음 눈여겨본 선수(gem)가 나온 날만 그날 바로 보낸다. 난수 사용은 예전과 같다 */
  if(!gem){ const A=G.gmTripAcc&&G.gmTripAcc.reg===reg?G.gmTripAcc:(G.gmTripAcc=(G.gmTripAcc&&gmTripFlush(),{reg,tn,d0:G.day,seen:[],low:[],ev:{},bx:[],n:0}));
    A.n++; A.d1=G.day; for(const q of seen){ if(!A.seen.includes(q.id))A.seen.push(q.id); A.ev[q.id]=Math.max(A.ev[q.id]??-1,ev.get(q.id)); } A.low=A.low||[]; for(const id of low)if(!A.low.includes(id))A.low.push(id);
    if(TS)for(const x of TS.filter(x=>x.kind==='p').slice(0,6)){ const q=G.players[x.id]; if(q)A.bx.push({id:q.id,d:G.day,b:x.b}); } if(A.bx.length>40)A.bx=A.bx.slice(-40);
    const nx=gmPlans()[G.day+1]; if(!(nx&&!nx.done&&nx.k==='scout'&&nx.x===reg))gmTripFlush(); return; }
  if(G.gmTripAcc)gmTripFlush();
  mail('단장 노트',`${reg} ${tn} 관전`,`직접 본 후보 ${seen.length}명. 이 선수들은 평가 오차가 줄었습니다.\n눈에 들어온 선수: ${top.map(p=>`${p.name}(${posLabel(p)}, ${p.school||p.region})`).join(', ')}\n${gmTripNames(seen,low)}${box}\n\n눈여겨본 선수: ${gem.name}(${posLabel(gem)}) — 언론 순위는 낮지만 직접 보니 그릇이 커 보입니다. 한두 번 본 인상이라 틀릴 수 있습니다. ${added?'관심 명단에 넣었습니다.':'이미 관심 명단에 있습니다.'}`,{kind:'스카우트',acts:[{l:'드래프트 후보',a:'go',v:'transfer:draft'}],ref:gem.id}); }
function gmTripFlush(){ const A=G.gmTripAcc; G.gmTripAcc=null; if(!A||!A.n)return; const P=A.seen.map(id=>G.players[id]).filter(Boolean), low=(A.low||[]).filter(id=>amPipe().L[id]);
  const top=[...P].sort((a,b)=>(A.ev[b.id]??0)-(A.ev[a.id]??0)).slice(0,3), when=A.n>1?`${dmd(A.d0)}~${dmd(A.d1)} ${A.n}일`:dmd(A.d0);
  const bx=(A.bx||[]).map(x=>({x,p:G.players[x.id]})).filter(o=>o.p&&top.includes(o.p)).slice(0,6);
  mail('단장 노트',`${A.reg} ${A.tn} 관전${A.n>1?` (${A.n}일)`:''}`,`${when} 동안 직접 본 후보 ${P.length}명.${P.length?' 이 선수들은 평가 오차가 줄었습니다.':' 그 지역 경기에 나온 드래프트 후보가 없었습니다.'}${top.length?`
눈에 들어온 선수: ${top.map(p=>`${p.name}(${posLabel(p)}, ${p.school||p.region})`).join(', ')}`:''}${P.length||low.length?`
${gmTripNames(P,low)}`:''}${bx.length?`

눈에 들어온 선수의 경기 기록
${bx.map(o=>`${dmd(o.x.d)} ${o.p.name}(${o.p.school||''}): ${o.x.b}`).join('\n')}`:''}`,{kind:'스카우트',acts:[{l:'드래프트 후보',a:'go',v:'transfer:draft'}],ref:top[0]&&top[0].id}); }
/* 올해 초와 견준 실제 능력 변화를 말로 */
function gmDirWord(p){ const b=G.ovr0&&G.ovr0.y===G.year?G.ovr0.m[p.id]:null; if(b==null)return '아직 지켜보는 중'; const x=ovr(p)-b; return x>=1.5?'올라오는 중':x>=.5?'조금씩 늘고 있음':x>-.5?'정체':'주춤'; }
/* 코치 평: 실제 툴에서 가장 좋은 것과 가장 약한 것 */
function gmCoachSay(p){ const ks=(p.isP?['stf','ctl','sta']:['con','pow','eye','spd','def']).filter(k=>p.r&&p.r[k]!=null).sort((a,b)=>p.r[b]-p.r[a]); if(!ks.length)return ''; const t=ks[0], l=ks[ks.length-1];
  const g=p.r[t]>=53?GOOD[t]:p.r[t]>=48?`그나마 ${TOOLK[t]}이(가) 낫습니다.`:'아직 눈에 띄는 무기는 없습니다.'; return p.r[l]<47&&BAD[l]?`${g} 다만 ${BAD[l]}`:g; }
function gmFmRel(full){ const c=coachesOf(G.user).fm; if(c&&full)try{ staffRelAdd(c,'coach',G.user,'gm',1); }catch(e){} return c||null; }
function gmFarmVisit(miss){ const d=depth(G.user); const F=[...d.futB,...d.futP].filter(p=>!p.ys);
  if(!F.length){ mail('단장 노트','2군 훈련장 방문',`${miss?'보려던 2군 경기가 열리지 않았습니다. ':''}2군에 선수가 없어 훈련장만 둘러봤습니다. 이달 2군 방문 횟수는 쓰지 않았습니다.`,{kind:'육성'}); return; } /* QC 12-18: nobody to visit, so no effect and the monthly count is kept */
  const full=gmFarmFull(); if(full)for(const p of F)p.mor=clamp((p.mor??60)+2,0,100); const fm=gmFmRel(full);
  const best=F.filter(p=>p.age<=24).map(p=>({p,g:potGapEst(p)})).sort((a,b)=>b.g-a.g).slice(0,3).map(x=>x.p);
  const L=[]; if(miss)L.push('보려던 2군 경기가 열리지 않아 훈련장만 둘러봤습니다.'); L.push(full?'2군 선수단 분위기가 조금 밝아졌습니다.':'이달에 자주 와서 선수들이 크게 의식하지 않았습니다.');
  if(best.length)L.push('코치진이 크게 볼 만하다고 꼽은 선수\n'+best.map(p=>`${pidName(p)}: ${gmDirWord(p)}. "${gmCoachSay(p)}"`).join('\n'));
  L.push(`${fm?fm.name+' 2군 감독':'2군 감독'}: "${full?'단장님이 직접 오시니 선수들 눈빛이 다릅니다.':'오셨습니까. 오늘도 훈련은 평소대로 갑니다.'}"`);
  mail('단장 노트','2군 훈련장 방문',L.join('\n\n'),{kind:'육성',ref:best[0]&&best[0].id}); }
/* the 2군 manager's call-up view (game watch letter, player-screen 콜업 건의): ability minus the weakest 1군 player in the same slot; >= -1 means 'ready' */
function futUpGap(p,rk=slotRanks(p.team)){ const sl=rk[pSlot(p)]; const w=sl&&sl.ps&&sl.ps.length?Math.min(...sl.ps.map(q=>ovr(q))):0; return ovr(p)-w; }
/* 우리 2군 경기 관전: 박스스코어로 그날 잘한 선수, 젊은 선수 흐름, 코치 평, 콜업 건의 */
function gmFutWatch(g){ const k=g.h===G.user?'h':'a', S=g.box[k], op=k==='h'?g.a:g.h, my=k==='h'?g.hs:g.as, ot=k==='h'?g.as:g.hs; const P=id=>{ const p=G.players[id]; return p&&!p.flTemp&&p.team===G.user?p:null; };
  const bat=(S.bat||[]).filter(r=>P(r[0])), pit=(S.pit||[]).filter(r=>P(r[0])); const good=[], bad=[];
  for(const r of bat){ const [id,,,,h,rbi,hr,bb,so]=r; const w=hr>=2?'홈런 두 방':hr?'홈런':h>=3?'맹타':h===2?'멀티 히트':rbi>=3?'타점을 쓸어 담음':bb>=2&&h>=1?'출루를 잘 함':null; if(w)good.push({p:P(id),w,s:hr*3+h+rbi*.5}); if(so>=3)bad.push({p:P(id),w:'삼진이 많았음'}); }
  pit.forEach((r,i)=>{ const [id,outs,,rr,er,,so]=r; const sp=i===0; const w=sp?(outs>=18&&er<=2?'선발로 길게 잘 던짐':outs>=15&&er<=3?'선발로 제 몫을 함':null):(outs>=3&&rr===0?(so>=2?'삼진을 섞어 무실점':'무실점으로 막음'):null); if(w)good.push({p:P(id),w,s:outs/3+(sp?0:1)}); if(sp&&er>=5)bad.push({p:P(id),w:'선발로 많이 맞음'}); });
  good.sort((a,b)=>b.s-a.s);
  const ids=[...new Set([...bat.map(r=>r[0]),...pit.map(r=>r[0])])].map(P).filter(Boolean);
  const full=gmFarmFull(); if(full)for(const p of ids)p.mor=clamp((p.mor??60)+3,0,100);
  for(const p of ids){ const f=p.gmFw&&p.gmFw.y===G.year&&p.gmFw.t===G.user?p.gmFw:(p.gmFw={y:G.year,t:G.user,n:0}); f.n=Math.min(3,f.n+1); } /* 직접 본 선수: 잠재력 추정 오차가 조금 준다(ownSd) */
  const fm=gmFmRel(full), fmN=fm?fm.name+' 2군 감독':'2군 감독';
  const yg=ids.filter(p=>p.age<=24).sort((a,b)=>potGapEst(b)-potGapEst(a)).slice(0,3);
  let up=null; try{ const rk=slotRanks(G.user); up=good.map(x=>x.p).find(p=>canUp(p)&&futUpGap(p,rk)>=-1)||null; }catch(e){}
  const res=my>ot?'승리':my<ot?'패배':'무승부'; const L=[`${k==='h'?'홈':'원정'}에서 ${flName(op)} 2군과의 경기를 직접 봤습니다. 결과는 ${res}.`];
  L.push(good.length?'잘한 선수\n'+good.slice(0,4).map(x=>`${pidName(x.p)}: ${x.w}`).join('\n'):'눈에 띄는 활약은 없었습니다.');
  if(bad.length)L.push('아쉬운 선수\n'+bad.slice(0,2).map(x=>`${pidName(x.p)}: ${x.w}`).join('\n'));
  if(yg.length)L.push('젊은 선수 흐름\n'+yg.map(p=>`${pidName(p)}: ${gmDirWord(p)}. 코치 "${gmCoachSay(p)}"`).join('\n'));
  L.push((full?'경기에 나선 선수들 기분이 조금 올랐습니다.':'이달에 자주 와서 선수들이 크게 의식하지 않았습니다.')+' 직접 본 선수들은 잠재력 판단이 조금 더 정확해졌습니다.');
  if(up)L.push(`${fmN}: "${pidName(up)}은(는) 지금 1군 같은 자리 선수와 견줘도 손색없습니다. 콜업을 건의드립니다."`); else L.push(`${fmN}: "${full?'단장님이 보고 계셔서 다들 힘이 났습니다.':'오늘 경기도 기록으로 정리해 올리겠습니다.'}"`);
  mail('단장 노트',`2군 경기 관전: ${flName(op)}전 ${res}`,L.join('\n\n'),{kind:'육성',ref:(up||good[0]&&good[0].p||{}).id,acts:up?[{l:'감독에게 콜업 건의',a:'meetOpen',v:`mgr|use:${up.id}`}]:[]}); }
/* 고교 방문: 그 학교 후보만 깊게. 같은 학교를 다시 가면 효과가 준다 */
function gmSchK(p){ const v=p&&p.gmSchV; if(!v||v.y!==G.year||v.t!==G.user)return 1; return v.n>=3?.68:v.n===2?.72:.8; }
function gmMakeup(p){ initPers(p); const w=k=>mentalRead(p,k).t; return `성실함 ${w('pro')} · 야망 ${w('amb')} · 기질 ${w('temp')}`; }
function gmSchoolVisit(n){ const S=schList()[n]; const C=(G.draftClass||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect&&!p.college&&p.school===n);
  if(!S||!C.length){ note('스카우트',`${n}을(를) 찾았지만 올해 드래프트 후보가 남아 있지 않았습니다.`); return; }
  const F=gmFld(), k=F.sch[n]=(F.sch[n]||0)+1, mul=k===1?1:k===2?.5:.25;
  for(const p of C){ gmObserve(p); const v=p.gmSchV&&p.gmSchV.y===G.year&&p.gmSchV.t===G.user?p.gmSchV:(p.gmSchV={y:G.year,t:G.user,n:0}); v.n++; }
  try{ _dcc=null; }catch(e){} /* 스카우트 주장 캐시도 새로 */
  const l0=schRelLbl(schRel(S)); schAdd(S,Math.max(1,Math.round(6*mul))); const l1=schRelLbl(schRel(S)); const c=S.coach;
  const ev=new Map(C.map(p=>{ const rp=scoutReport(p); return [p.id,rp.ofp??rp.cur??0]; })); const L0=[...C].sort((a,b)=>ev.get(b.id)-ev.get(a.id)); const top=L0[0];
  let mem=false; if(top&&k===1&&!(top.gmVis&&top.gmVis.t===G.user&&top.gmVis.y===G.year)&&R()<.35){ top.gmVis={t:G.user,y:G.year}; mem=true; }
  const L=[`${n} 야구부를 찾아 훈련과 연습 경기를 봤습니다.${k===2?' 두 번째 방문이라 새로 알게 된 것은 많지 않았습니다.':k>=3?' 여러 번 와서 더 볼 것이 거의 없었습니다.':''}`];
  L.push('직접 본 후보\n'+L0.map(p=>`${pidName(p)} ${posLabel(p)}`).join(' · ')+'\n이 학교 후보들은 평가가 더 정확해졌습니다.');
  L.push('면담 인상\n'+L0.slice(0,4).map(p=>`${pidName(p)}: ${gmMakeup(p)}`).join('\n'));
  L.push(`${c?c.name+' 감독':'학교 감독'}과 이야기를 나눴습니다. ${l1!==l0?'사이가 한결 가까워졌습니다.':k===1?'조금 더 가까워졌습니다.':'반갑게 맞아 주었습니다.'}`);
  if(mem)L.push(`${pidName(top)}이(가) 단장이 직접 찾아온 것을 오래 기억할 것 같습니다.`);
  mail('단장 노트',`${n} 방문`,L.join('\n\n'),{kind:'스카우트',acts:[{l:'드래프트 후보',a:'go',v:'transfer:draft'}],ref:top&&top.id}); }
/* AI 단장 현장 활동(매달 1일, 4~9월): 고교 권역을 돌아 권역 정보망(areaNet)과 학교 감독 친분을 쌓는다. 우리 출장과 같은 기록·같은 상한. 경기 난수는 쓰지 않는다 */
function gmAiFieldDaily(){ const o=dobj(G.day); if(o.d!==1||o.m<4||o.m>9||!G.teams)return 0; const C=(G.draftClass||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect&&!p.college); if(!C.length)return 0; G.areaVisitT=G.areaVisitT||{}; let n=0;
  const by={}; for(const p of C){ const a=areaOf(p); if(a)by[a]=(by[a]||0)+1; } const top=Object.keys(by).sort((a,b)=>by[b]-by[a]);
  for(const t of G.teams){ if(t.id===ME()||!t.gm||t.gm.interim)continue; if(relU('aigf'+G.day,t.id)>=.6)continue; const home=teamArea(t.id); const k=relU('aigfa'+G.day,t.id)<.4&&by[home]?home:top[Math.floor(relU('aigfb'+G.day,t.id)*Math.min(3,top.length))]; if(!k)continue;
    const V=G.areaVisitT[t.id]=G.areaVisitT[t.id]||{}; V[k]=(V[k]||0)+1+(relU('aigfc'+G.day,t.id)<.5?1:0); n++;
    const sc={}; for(const p of C)if(areaOf(p)===k&&p.school)sc[p.school]=(sc[p.school]||0)+1; const sn=Object.keys(sc).sort((a,b)=>sc[b]-sc[a])[0]; if(sn)try{ schAdd(schList()[sn],3,t.id); }catch(e){} }
  return n; }

/* 직관 전날 알림. 구단주 동행은 '구단주 초대·행사' 멈춤 설정을 따른다(검수 11-06) */
function gmAttendWarn(tm){ const d=G.day+1; if(!gmPlanLive(d,tm))return; /* 열리지 않는 경기면 알리지 않는다(검수 11-06) */ if(gmAbroadCancel(d,tm)||gmCompanionCancel(tm))return; /* QC 12-18: abroad, or the companion changed, is told the day before */ tm.warned=true; tm.mid=mail('비서실',`내일 직관: ${(()=>{ const key=tm.gk; if(key){ const home=key.h===G.user, op=home?key.a:key.h; return `${home?'vs':'@'} ${tname(op)}`; } const op=tm.op??gmOpsOn(d)[0], g=teamGames(G.user,d,4).find(x=>x.d===d&&x.op===op); return g?`${g.home?'vs':'@'} ${tname(op)}`:'우리 경기'; })()}`,`내일 경기장에 가는 일정입니다${tm.x==='owner'?'. 구단주께서 함께 보십니다':tm.x==='ceo'?'. 사장께서 함께 보십니다':''}. '경기장으로 가기'를 누르면 경기를 처음부터 봅니다.`,{imp:true,kind:'일정',...(tm.x==='owner'?{cat:'owner'}:{}),acts:[{l:'경기장으로 가기',a:'watchPlan',v:String(G.day+1)}]}).id; }
