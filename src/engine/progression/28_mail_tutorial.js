/* ===== 메일 ===== */
const SEC_DEF='서하린'; function secName(){ return (typeof G!=='undefined'&&G&&typeof G.secName==='string'&&G.secName.trim())||SEC_DEF; } /* owner 12-13 (cafe): secretary name editable in 설정 › 표시 */
const FROM={병역:'운영팀',엔트리:'감독실',언론:'홍보팀',구단주:'구단주실',부상:'팀 닥터 · 의무팀',복귀:'팀 닥터 · 의무팀',트레이드:'운영팀',get 일정(){ return `비서 ${secName()}`; },FA:'운영팀',연봉:'운영팀',결산:'구단주실',경기:'전력분석팀',기록:'홍보팀',get 월간(){ return `비서 ${secName()}`; },드래프트:'스카우트팀장',get 새해(){ return `비서 ${secName()}`; },캠프:'코칭스태프',get 스토브리그(){ return `비서 ${secName()}`; },외국인:'운영팀',get 포스트시즌(){ return `비서 ${secName()}`; },get 취임(){ return `비서 ${secName()}`; },면담:'선수단',감독:'운영팀',연수:'육성팀',의무:'팀 닥터 · 의무팀'};
const GOTO={구장:'구장',연봉:'연봉협상',드래프트:'신인드래프트',FA:'FA시장',결산:'시즌결산',캠프:'스프링캠프',감독:'감독',스토브리그:'FA시장',외국인:'외국인선수',용병:'외국인선수',트레이드:'트레이드'};
/* ===== 진행 멈춤 조건(위임과 별개, 리뷰 2026-11-01 5번) =====
   중요한 소식(imp)이 와도, 플레이어가 끈 분류면 소식함에만 남기고 진행은 멈추지 않는다(결정은 기한이 지나면 기본안으로 처리).
   계약·협상·등록·규정·구단주 주문·드래프트·포스트시즌(must)은 항상 멈춘다. 일반 소식(일정·시상식·결산 알림)은 기본으로 멈추지 않는다 */
const STOP_CATS=[['must','계약·협상·등록·규정·구단주 주문','항상 멈춤: 정하지 않으면 손해가 크거나 규정 문제가 생기는 일'],['trade','트레이드 제안','다른 구단이 보낸 제안'],['inj','부상·복귀','선수 이탈·복귀 소식'],['mgr','감독 요청','보강·기용·미디어데이 등 감독이 묻는 일'],['squad','선수단 사건','지각·징계·충돌·슬럼프 등 선수단 관리'],['retire','선수가 은퇴를 고려할 때','우리 선수가 은퇴를 예고할 때(시즌 전 2월 1일·드물게 시즌 중). 만류할 수 있는 기간이 시작됩니다'],['owner','구단주 초대·행사','관전 초대 등 구단주와의 일정'],['gm','다른 구단 단장 초대','식사·통화 초대(정하지 않으면 기한 뒤 정중히 거절. 업무 권한에서 비서에게 맡길 수도 있음)'],['spon','스폰서·팬 행사','스폰서 제안·팬 행사 제안'],['press','언론 인터뷰 요청','인터뷰·후속 질문'],['asg','올스타 행사','올스타 행사 날: 홈런 더비·올스타전 관전 안내'],['info','일반 소식','일정·시상식·결산·캠프 결산 알림(결정할 것이 없는 소식)']];
const STOP_DEF={trade:true,inj:true,mgr:true,squad:true,retire:false,owner:true,gm:true,spon:true,press:true,asg:true,info:false};
const STOP_INFO=new Set(['일정','새해','포스트시즌알림','기록','캠프','스토브리그','업무','결산','월간','경기','연수']);
function stopCat(m){ if(m&&m.cat)return m.cat; const k=m&&m.kind, f=m&&m.from||'';
  if(k==='부상'||k==='복귀'||k==='의무')return 'inj'; if(k==='트레이드')return 'trade'; if(k==='스폰서'||f==='마케팅팀')return 'spon'; if(k==='언론')return 'press'; if(k==='면담')return 'squad';
  if(k==='감독')return 'mgr'; if(k==='결정'){ if(f==='감독실')return 'mgr'; if(f==='구단주실')return 'owner'; if(f==='에이전트'||f==='부단장')return 'must'; return 'squad'; }
  if(STOP_INFO.has(k))return 'info'; return 'must'; }
function easyStopsOff(){ try{ return typeof guideEasy==='function'&&!!guideEasy(); }catch(e){ return false; } } /* 쉬운 진행(Codex play review 12-02): reports and staff-handled notices no longer stop progress; real decisions (must) still do unless the mail says staff will handle it (m.easyOk) */
function stopOn(m){ const c=stopCat(m); if(easyStopsOff()&&(m&&m.easyOk||c!=='must'&&c!=='trade'&&c!=='inj'))return false; if(c==='must')return true; const S=(typeof G!=='undefined'&&G&&G.stopCfg)||{}; return S[c]!=null?!!S[c]:STOP_DEF[c]; }
/* 결정(G.evs)이 진행을 멈추게 하는가: 그 결정을 알린 소식의 분류로 본다 */
function evStops(e){ if(e&&EV_GM.has(e.k))return true; const m=e&&e.mid!=null&&G.mail?G.mail.find(x=>x.id===e.mid):null; return stopOn(m||{kind:'결정',from:e&&e.from}); } /* 소식이 지워져도 같은 분류로 본다(검수 11-09za) */
function injDelegOn(){ return !WORLD_BUILD&&!G.unemp&&G.injDeleg===true; }
function injWeekMail(){
  if(WORLD_BUILD||!G.injWeek?.length)return;
  const rows=G.injWeek.filter(r=>r.tid===G.user);
  delete G.injWeek;
  if(!rows.length||G.unemp)return;
  const section=(kind,label)=>{
    const entries=rows.filter(r=>r.kind===kind).map(r=>`· ${dmd(r.day)} ${r.text}`);
    return label+(entries.length?'\n'+entries.join('\n'):' 없음');
  };
  mail(FROM.부상,'이번 주 부상·복귀 요약',section('부상','새 부상')+'\n\n'+section('복귀','복귀'),{kind:'의무',acts:[{l:'의무 화면',a:'go',v:'staff:med'}]});
}
/* 소식이 가리킨 구단·회차를 보존한다. 다음 제안/시즌의 상태로 옛 버튼이 살아나지 않게 한다. */
function mailContext(subj,acts){ const c={tid:G.user},has=k=>(acts||[]).some(a=>k.includes(a.a));
  if(has(['renewMgr','pactKeep','pactEnd'])){c.mid=G.mgr?.[G.user]?.id;c.pact=G.pact?.day;}
  if(has(['jobYes','jobNo'])){const j=jobGet((acts||[]).find(a=>a.a==='jobYes'||a.a==='jobNo').v);if(j){c.job=j.exp;c.jobId=j.id;}}
  if(has(['stKeep','stLet']))c.raid=(G.stRaid||[]).find(r=>r.id===String((acts||[]).find(a=>a.a==='stKeep'||a.a==='stLet').v).split(':')[0])?.exp;
  if(has(['scoutPlanGo']))c.scout=scoutPlan().filter(x=>x.move).map(x=>({id:x.s.id,role:x.role,key:x.key}));
  if(has(['cwOpen']))c.cw=G.cwS?.id;
  if(/스폰서 제안/.test(subj))c.spon=(G.spon?.off||[]).filter(x=>x.day===G.day).map(x=>x.id); /* 이번 소식이 알린 오늘 제안만(검수 11-09za) */
  if(/보호선수|보상선수/.test(subj))c.comp=(G.comp||[]).find(x=>(x.stage==='protect'&&x.to===G.user)||(x.stage==='pick'&&x.from===G.user))?.id;
  if(/연봉 협상이 시작|연봉 미계약|연봉 계약 마감|연봉조정 신청/.test(subj))c.contract=G.contract?.y;
  if(has(['faOpen','faMatch','faLL','agPitchOk','faInt','faRaise','faQuit'])||/FA 승인 선수|FA 협상이 열립니다|스토브리그가 시작/.test(subj))c.fa=G.fa?.y0;
  return c; }
function mail(from,subj,body,o){ o=o||{}; if(G._away)return {read:true,acts:[]}; /* 떠난 구단 대리 처리 중(fanAway) */ if(G.unemp&&o.kind!=='경력'&&from!=='야인')return {read:true,acts:[]}; /* 야인일 때는 전 소속 구단 업무 메일을 받지 않는다 */
  const archived=injDelegOn()&&(o.kind==='부상'||o.kind==='복귀');
  if(!archived){ const d=G.mail.slice(0,60).find(x=>!x.read&&x.subj===subj&&x.body===body&&G.day-x.day<=7&&JSON.stringify(x.acts||[])===JSON.stringify(o.acts||[])); if(d){ mailSetPresentation(d,o); if(o.imp&&!d.imp){ d.imp=true; if(stopOn(d))G.stops.push(d); } return d; } } /* 같은 소식이 안 읽힌 채 있으면 다시 보내지 않고, 중요 경고면 기존 소식을 중요로 올린다(검수 11-09za). 버튼이 다른(다른 결정) 소식은 따로(검수 11-09z) */
  /* 외국인 스카우팅 잔소식(새 후보·관찰 명단·정보 유출 등, 중요 표시 없는 것)은 한 주 동안 소식 하나로 묶는다(플레이 테스트 11-13: 안 읽은 소식 170건) */
  const dg=!o.imp&&o.kind==='외국인'&&/^스카우트팀/.test(from)&&/^새 외국인 후보|관찰 명단/.test(subj)?'fscout':null; /* 공개 임박·정보 유출처럼 시점이 중요한 소식은 따로 둔다 */
  if(dg){ const d=G.mail.slice(0,80).find(x=>x.dg===dg&&!x.read&&G.day-(x.dg0??x.day)<=7); if(d){ d.dgN=(d.dgN||1)+1; d.body=`${d.body}\n\n· ${subj}\n${body}`; d.subj=`외국인 스카우팅 소식 ${d.dgN}건`; const A=[...(d.acts||[]),...(o.acts||[])], seen=new Set(); d.acts=A.filter(x=>{ const k=x.a+':'+x.v; if(seen.has(k))return false; seen.add(k); return true; }).slice(0,4); d.day=G.day; const i=G.mail.indexOf(d); if(i>0){ G.mail.splice(i,1); G.mail.unshift(d); } return d; } }
  const m={id:o.id||'m'+(G.mailSeq=(G.mailSeq||0)+1), /* o.id: deadline alerts (07l_limits) keep their own id so other mail ids stay as before */day:G.day,from,subj,body,read:archived,imp:!archived&&!!o.imp,acts:o.acts||[],ref:o.ref??null,kind:o.kind||'일반',face:o.face??null,ctx:mailContext(subj,o.acts)};
  if(archived){ m.injArchived=true; injKeep(m); if(o.injSummary)(G.injWeek=G.injWeek||[]).push({tid:G.user,day:G.day,kind:o.kind,text:o.injSummary}); }
  mailSetPresentation(m,o);
  if(o.cat)m.cat=o.cat; if(o.easyOk)m.easyOk=true; if(dg){ m.dg=dg; m.dg0=G.day; m.body=`· ${subj}\n${body}`; } G.mail.unshift(m); mailPrune(); if(m.imp&&stopOn(m))G.stops.push(m); return m; }
/* 12-11 meddeleg fix: delegated injury/return originals are stored read, so mailPrune may drop them from G.mail at once. A separate bounded list keeps them for the 전체 tab and the medical screen */
const INJ_KEPT_MAX=60;
function injKeep(m){ const L=G.injKept=G.injKept||[]; if(L.some(x=>x.id===m.id))return; L.push(m); L.sort((a,b)=>(b.day??0)-(a.day??0)); if(L.length>INJ_KEPT_MAX)L.length=INJ_KEPT_MAX; }
function mailById(id){ return (G.mail||[]).find(x=>x.id===id)||(G.injKept||[]).find(x=>x.id===id)||(G.teamMinutes||[]).find(x=>x.id===id)||null; }
/* G.mail plus kept originals no longer in it, merged by day (newest first) without reordering G.mail */
function mailAllList(){ const K=[...(G.injKept||[]),...(G.teamMinutes||[])]; if(!K.length)return G.mail; const ids=new Set(G.mail.map(m=>m.id)), X=K.filter(m=>!ids.has(m.id)).sort((a,b)=>b.day-a.day); if(!X.length)return G.mail;
  const out=[]; let j=0; for(const m of G.mail){ while(j<X.length&&(X[j].day??0)>(m.day??0))out.push(X[j++]); out.push(m); } while(j<X.length)out.push(X[j++]); return out; }
/* 이미 보낸 소식을 다시 알릴 때: 새 소식을 만들지 않고 원래 소식을 오늘로 끌어올려 안 읽음으로 되돌린다 */
function mailBump(m,warn){ const i=G.mail.indexOf(m); if(i<0)return null; G.mail.splice(i,1); G.mail.unshift(m); if(m.day0==null)m.day0=m.day; m.day=G.day; m.read=false; m.imp=true; m.warn=warn||m.warn||''; if(stopOn(m))G.stops.push(m); return m; }
/* 소식함 한도: 160건을 넘으면 오래된 '읽은' 소식부터 지운다. 안 읽은 소식은 남기고, 그래도 240건을 넘을 때만 가장 오래된 것을 지운다 */
function mailPrune(){ for(const m of G.mail)if(!m.read&&G.day-(m.day??G.day)>14&&!m.imp&&!m.oid&&(m.gpBrief||!(m.acts||[]).length))m.read=true; /* 2주 지난 일반 보고는 읽은 것으로 접는다(사용자 피드백 11-05: 안 읽은 소식 200건 이상). 중요·답할 일은 남긴다 */ if(G.mail.length<=160)return; for(let i=G.mail.length-1;i>=0;i--)if(G.mail[i].injArchived&&G.mail[i].read&&!(G.injKept||[]).some(k=>k.id===G.mail[i].id))injKeep(G.mail[i]); /* 12-11 meddeleg fix: delegated originals survive in G.injKept (covers saves made before it existed) */ const live=new Set((G.evs||[]).filter(e=>!e.done&&e.mid!=null).map(e=>e.mid)), offs=new Set((G.offers||[]).map(o=>o.id)); const hard=m=>live.has(m.id)||(m.oid!=null&&offs.has(m.oid)), keep=m=>hard(m)||(m.acts||[]).some(a=>mailLiveAct(m,a)); /* 아직 정하지 않은 결정·제안(단장직 제의·직원 영입 제안 포함) 소식은 읽었어도 지우지 않는다(검수 11-07·11-09za) */ for(let i=G.mail.length-1;i>=0&&G.mail.length>160;i--)if(G.mail[i].read&&!keep(G.mail[i]))G.mail.splice(i,1);
  for(const f of [keep,hard])for(let i=G.mail.length-1;i>=0&&G.mail.length>240;i--)if(!f(G.mail[i]))G.mail.splice(i,1); } /* 240건 한도도 오래된 일반 소식부터. 미결 결정·제안 소식은 지우지 않는다(검수 11-09za) */
/* 답을 기다리는 직원·코치 영입 제안, 단장직 제의 버튼인가(엔진 판정, 소식함 보관용) */
function mailLiveAct(m,a){ const c=m.ctx||{}, id=String(a.v??'').split(':')[0];
  if(a.a==='stKeep'||a.a==='stLet')return (G.stRaid||[]).some(r=>r.id===id&&(c.raid==null||r.exp===c.raid));
  if(a.a==='cmKeep'||a.a==='cmLet')return !!cmRaidFind(String(a.v));
  if(a.a==='jobYes'||a.a==='jobNo'){const j=jobMailOffer(m,a);return !!(j&&!j.done&&G.day<j.exp);}
  return false; }
function headline(t){ const i=t.search(/[.!?](\s|$)/); return i>0&&i<46?t.slice(0,i):t.length>40?t.slice(0,38)+'…':t; }
function kindActs(kind,ref){ const a=[]; if(ref!=null&&G.players[ref])a.push({l:'선수 보기',a:'player',v:ref}); if(GOTO[kind])a.push({l:'해당 화면으로',a:'goWork',v:GOTO[kind]}); return a; }
function stop(kind,t,ref){ return mail(FROM[kind]||'프런트',headline(t),t,{imp:true,ref,kind,acts:kindActs(kind,ref),face:ref!=null&&kind!=='부상'?ref:null}); }
function note(kind,t,ref,injSummary){ return mail(FROM[kind]||'프런트',headline(t),t,{ref,kind,acts:kindActs(kind,ref),injSummary}); }

/* ===== 비서 업무 안내(튜토리얼) ===== */
const TUT=[
  {k:'welcome',title:'취임 인사',subj:'단장님, 취임을 축하드립니다',get body(){ return `비서 ${secName()}입니다. 구단에 보고되는 모든 소식은 이 소식함으로 옵니다.\n\n하루 흐름은 이렇습니다. 첫째, 새 소식을 읽습니다. 버튼이 있는 소식은 눌러서 처리하세요. 다른 화면으로 가면 제목 옆 '◀ 소식함으로'를 눌러 돌아오면 됩니다. 둘째, 다 읽었으면 스페이스바(또는 오른쪽 위 '진행하기')로 시간을 넘깁니다. 진행 전에 어디까지 갈지 한 번 묻습니다. 셋째, 시즌 중에는 중요한 소식이 생기거나 한 주가 끝날 때까지 경기를 몰아서 진행하고, 그 기간 경기 정리를 소식으로 남깁니다. 하루씩 넘기려면 '진행하기' 옆의 '하루 진행'을, 시즌 중 우리 경기를 직접 보려면 그 자리의 '중계'를 누르세요.\n\n스페이스바만 눌러도 소식을 차례로 읽고 진행할 수 있습니다.`; },check:()=>true},
  {k:'mgr',title:'감독 선임',subj:'감독 자리가 비어 있습니다',body:'사령탑이 빈자리입니다. 외국인 선수보다 감독을 먼저 정하시길 권합니다. 감독이 와야 어떤 외국인이 필요한지 함께 상의할 수 있습니다. 개막 전까지는 반드시 선임해야 합니다.\n\n감독마다 성향이 다릅니다. 스몰볼 감독은 도루와 작전을 많이 쓰고, 불펜을 적극 쓰는 감독은 선발을 일찍 내립니다. 육성형 감독은 젊은 선수 성장을 돕고, 장악력이 강한 감독은 선수단 분위기를 안정시킵니다. 연봉이 높을수록 경기 운영 능력이 좋은 편입니다. 감독을 뽑은 뒤에는 홈의 감독실에서 팀 상황과 원하는 외국인 선수를 자주 물어보세요. 감독이 원한 유형은 외국인 시장에 "감독 선호"로 표시됩니다.',btn:'감독 후보 보기',go:['goWork','감독'],check:()=>!!G.mgr[G.user]},
  {k:'foreign',title:'외국인 선수 구성',subj:'외국인 선수를 구성하세요',get body(){ return `외국인 선수 ${fMaxYB(G.user)>3?'다섯':'네'} 자리가 모두 비어 있습니다. 외국인 선수 ${fMaxYB(G.user)}명과 아시아쿼터 ${asiaMax()}명을 채울 수 있습니다.\n\n감독실에 들러 어떤 유형이 필요한지 먼저 물어보세요. 후보 카드의 감독 의견 버튼을 누르면 감독이 그 선수를 어떻게 보는지 알려 줍니다.\n\n보통은 선발 투수 2명과 타자 1명으로 구성합니다. 규정상 3명을 모두 투수나 모두 타자로 채울 수는 없습니다. 신규 계약은 1인 ${Math.round(F_NEW_CAP*fEcoK()/USD)}만 달러, 아시아쿼터는 ${Math.round(asiaCap()/USD)}만 달러까지이고, 외국인 선수 3명 합계는 400만 달러를 넘을 수 없습니다.\n\n화면 위쪽에서 외국인과 아시아쿼터 탭이 나뉩니다. 후보 정보가 얼마나 정확한지는 그 나라에 우리 스카우트망이 얼마나 있느냐에 달려 있습니다. 지금은 미국에만 현지 통신원이 있고, 나머지 지역은 에이전트 자료뿐입니다. 스카우팅 메뉴의 해외 스카우트망에서 지역별로 늘릴 수 있습니다.\n\n지난 리그 기록은 리그 수준 차이를 감안해서 보세요.`; },btn:'외국인 후보 보기',go:['goWork','외국인선수'],check:()=>{const f=foreignOf(G.user); return f.filter(p=>p.foreign==='용병').length>=3&&f.filter(p=>p.foreign==='아시아').length>=asiaMax();},prog:()=>{const f=foreignOf(G.user); return `외국인 ${f.filter(p=>p.foreign==='용병').length}/3 · 아시아쿼터 ${f.filter(p=>p.foreign==='아시아').length}/${asiaMax()}`;}},
  {k:'med',from:'팀 닥터 · 의무팀',title:'부상 관리 체계',subj:'부상 방지 프로그램과 병원 제휴를 정해 주세요',body:'의무팀에서 올 시즌 운영안을 올렸습니다. 부상 방지 프로그램 단계가 높을수록 부상이 줄고, 제휴 병원이 좋을수록 재활 기간이 짧아집니다. 종합 스포츠의학센터와 제휴하면 정밀 검진으로 선수의 부상 체질도 알 수 있습니다.\n\n비용은 하루 단위로 쌓여 시즌 결산 때 나갑니다.',btn:'의무 운영안 보기',go:['goWork','부상방지·병원'],check:()=>!!G.medSet},
  {k:'dev',from:'육성팀',title:'선수 육성',subj:'훈련 방향과 해외 연수 안내',body:'육성팀입니다. 선수들의 훈련 주안점(구위·제구·장타·수비 등)은 감독과 코치진이 상의해 정합니다. 단장님은 선수 정보의 육성 탭이나 스태프·육성 > 훈련·육성에서 바꿔 달라고 요청할 수 있습니다.\n\n성장 속도는 1군 출장, 잠재력과 성장 의지, 훈련 시설, 코치 수준에 따라 다릅니다.\n\n가을에는 교육리그(일본 미야자키·국내 울산)와 호주리그 파견, 미국·일본 단기 연수 같은 해외 연수를 보낼 수 있습니다. 돈이 들고 결과는 선수마다 크게 갈립니다.',btn:'선수 육성 보기',go:['goWork','2군연수'],check:()=>Object.keys(G.trn||{}).length>=1},
  {k:'scout',from:'스카우트팀장',title:'스카우트 공백',subj:'스카우트 담당 지역에 공백이 있습니다',get body(){ return '스카우트팀장입니다. 스카우트는 한 사람이 한 가지 업무만 맡습니다. 아마추어(지역 고교·대학 선수), 프로(그 지역 연고 구단 선수), 해외(외국인 선수 시장) 중 하나입니다. 최대 '+scoutMax()+'명까지 고용할 수 있습니다. 드래프트 시즌에는 수도권·영남·호남·충청 세 지역의 아마추어 담당을 확보하고, 겨울에는 해외·프로 관찰을 우선합니다. 스카우트팀장에게 배치를 맡기면 시기에 맞게 자동 조정합니다. 업무를 바꾸면 30일 동안 적응 기간이 있습니다.'; } /* 한도는 실제 값으로(검수 11-09e #25) */,btn:'스카우트 팀 보기',go:['goWork','스카우트팀'],check:()=>!scoutWorkStatus().needs},
  {k:'lineup',from:'코칭스태프',title:'배치 확인',subj:'감독이 정한 선수단 배치를 확인해 주세요',body:'선수단 탭의 야구장 그림에 포지션별 주전이 나옵니다. 주전 기용과 타순, 투수 운용은 감독 권한입니다. 단장은 선수 구성과 감독 선임으로 팀을 바꿉니다. 자리를 누르면 그 포지션 후보를 비교합니다.',btn:'선수단 보기',go:['tab','roster'],check:()=>!!(G.tutFlags&&G.tutFlags.roster)||(G.cal&&G.day>G.cal.open+7)},
  {k:'go',title:'캠프 준비',subj:'개막 준비가 끝났습니다',body:'기본 업무 안내는 여기까지입니다. 소식함의 확인할 소식과 홈의 처리할 일(코치 빈자리 등)을 마저 정리하고 스페이스바로 시간을 넘겨 보세요. 1월 25일에 스프링캠프가 시작되면 훈련 방향을 정해 주셔야 합니다.\n\n그 밖에 비FA 다년계약과 트레이드는 영입·계약 메뉴, 마케팅 예산은 구단·재정 메뉴에서 언제든 볼 수 있습니다.',btn:'캠프까지 넘기기',go:['adv','next'],check:()=>G.day>=G.cal.camp},
];
/* winter start (owner 12-12): the first-season guide starts with the stove league in the order a new GM meets it:
   보류 명단 -> FA -> 외국인 -> 연봉 -> 캠프. Short; on easy/normal the steps that staff can do carry a hand-off (hold: winHoldAuto, fre/sal: m.auto).
   G.tut.win = first season year; the guide lives through that winter (tutTick/newYear keep it until camp). */
const tutWPast=()=>!!(G.tut&&G.tut.win&&G.year>=G.tut.win);
const TUT_W=[
  {k:'welcome',title:'취임 인사',subj:'단장님, 취임을 축하드립니다',get body(){ return `비서 ${secName()}입니다. 한국시리즈가 끝났고 오늘부터 스토브리그 준비가 단장님 일입니다. 구단에 보고되는 소식은 모두 이 소식함으로 옵니다.\n\n겨울 일은 이 순서로 하시면 됩니다.\n1. 보류 명단 정리(11월 25일 전): 내년에 함께할 선수를 정하고 나머지는 내보냅니다.\n2. FA 시장(11월 초 공시): 영입과 우리 FA 잔류 협상은 단장님이 직접 합니다.\n3. 외국인·아시아쿼터(12월부터): 재계약할 선수를 정하고 빈자리를 채웁니다.\n4. 연봉 협상(12월~1월): 국내 선수 연봉을 계약합니다.\n5. 스프링캠프(${G.tut&&G.tut.win?G.tut.win:G.year+1}년 1월 말): 캠프 장소와 훈련 방향을 정합니다.\n\n${G.cfg&&G.cfg.hard?'':'반복 업무는 안내 소식의 버튼으로 운영팀에 맡길 수 있습니다. '}다 읽었으면 스페이스바(또는 오른쪽 위 \'진행하기\')로 시간을 넘깁니다.`; },check:()=>true},
  {k:'hold',title:'보류 명단 정리',subj:'먼저 보류 명단을 정리해 주세요',get body(){ return `내년에 함께할 선수 명단(보류 명단)을 11월 25일 전에 정리합니다. 선수단 화면의 로스터 정리에서 방출 후보를 볼 수 있습니다. 지금 정식 선수는 ${rosterN(G.user)}명이고 정원은 ${ROSTER_MAX}명입니다. 신인과 FA·외국인 영입 자리를 남겨 두세요.${G.cfg&&G.cfg.hard?'':'\n\n맡기시면 운영팀이 AI 구단과 같은 기준(성장 여지가 없고 방출 비용이 적은 하위 선수)으로 정원 여유를 만듭니다.'}`; },btn:'로스터 정리',go:['tab','roster'],hold:1,check:()=>tutWPast()||!!(G.tutFlags&&(G.tutFlags.roster||G.tutFlags.hold))||G.day>=KD(11,25)},
  {k:'fa',title:'FA 시장',subj:'FA 시장을 살펴보세요',body:'FA 자격 선수는 11월 초에 공시되고 며칠 뒤 협상이 열립니다. 다른 구단 FA 영입과 우리 FA 잔류 협상은 단장님이 직접 정합니다. 관심 있는 선수가 없으면 지나쳐도 됩니다. FA를 데려오면 원소속 구단에 보상 선수나 보상금을 내야 합니다.',btn:'FA 시장 보기',go:['goWork','FA시장'],check:()=>tutWPast()||!!(G.tutFlags&&G.tutFlags.fa)||G.day>=KD(12,1)},
  {k:'foreign',title:'외국인·아시아쿼터',subj:'외국인 선수 재계약과 새 영입',get body(){ return `12월부터 외국인 선수 시장이 열립니다. 지금 외국인 선수와 재계약할지 먼저 정하고, 빈자리는 새 후보로 채웁니다. 외국인 ${fMaxYB(G.user,sponSeason())}명(투수와 타자를 섞어서)과 아시아쿼터 ${asiaMax(sponSeason())}명까지 둘 수 있습니다. 감독실에서 어떤 유형이 필요한지 물어보세요.`; },btn:'외국인 선수 보기',go:['goWork','외국인선수'],auto:['fre'],check:()=>tutWPast()||!!(G.tutFlags&&G.tutFlags.foreign&&foreignOpen())||autoOn('fre')||!!(G.contract&&G.contract.done)},
  {k:'sal',title:'연봉 협상',subj:'국내 선수 연봉 협상',body:'12월 1일에 국내 선수 연봉 협상이 시작되고 1월 31일까지 계약해야 합니다. 직접 하시면 산정안에 더 가깝게 맞출 수 있고, 맡기시면 운영팀이 산정안과 요구액의 중간쯤에서 1월 5일에 확정합니다.',btn:'연봉 협상 보기',go:['goWork','연봉협상'],auto:['sal'],check:()=>autoOn('sal')||!!(G.contract&&(G.contract.done||G.tutFlags&&G.tutFlags.sal))},
  {k:'go',title:'캠프 준비',subj:'다음은 스프링캠프입니다',body:'겨울 업무 안내는 여기까지입니다. 1월 말에 스프링캠프가 시작되면 훈련 방향을 정해 주셔야 합니다. 캠프 장소는 스태프·육성 › 스프링캠프에서 미리 고를 수 있습니다. 개막 전까지 감독, 의무 운영안, 스카우트 배치도 한 번씩 확인하세요.',btn:'스프링캠프 보기',go:['goWork','스프링캠프'],check:()=>tutWPast()&&!!G.cal&&G.cal.y>=G.tut.win&&G.day>=G.cal.open}, /* owner 12-12 onboarding: the winter guide (home card included) runs to opening day, was camp start */
  /* in-season steps of the classic guide continue after opening day (post: skipped without mail when already done then) */
  ...['med','dev','lineup'].map(k=>{ const s=TUT.find(x=>x.k===k); return k==='lineup'?{...s,post:1,check:()=>!!(G.tutFlags&&G.tutFlags.lineupS)||(G.cal&&G.day>G.cal.open+7)}:{...s,post:1}; }),
];
/* ===== first winter card (owner 12-12 onboarding): the eight stove-league jobs of a winter-start game, in this order, each with the deadline of the rule
   that runs it: 보류 명단 11/25 (TUT_W hold) · 외국인 재계약 12/1 contractStart → 1/31 confirmContracts · FA openDay → 1/25 faClose · 외국인 영입 12/1 foreignOpen → opening
   · 연봉 12/1 → 1/31 (맡기면 1/5 autoConfirm) · 스태프 → opening · 2차 드래프트 SD_OPEN → sd2.exp-1 (odd years only) · 캠프 장소 11/1 sprcOpen → camp-1 (sprcAutoUser).
   deleg: existing hand-offs only (winHoldAuto, AUTO_AREAS keys). Read only, no RNG. */
function winOn(){ const t=G&&G.tut; if(!t||!t.win||t.done||G.unemp||!G.cal)return false; return G.year===t.win-1||(G.year===t.win&&(G.cal.y!==t.win||G.day<G.cal.open)); }
function winSteps(){ const W=G.tut.win, Y=W-1, d=G.day, F=G.tutFlags||{}, hard=!!(G.cfg&&G.cfg.hard), past=G.year>=W;
  const C=G.contract&&G.contract.y===Y?G.contract:null, fa=G.fa&&(G.fa.y0??Y)===Y?G.fa:null, open=G.cal&&G.cal.y===W?G.cal.open:null, dec1=dnum(Y,12,1);
  const pend=new Set(C&&!C.done?fRePending():[]), fl=(()=>{ try{ return fReRoster(G.user,W,G.contract); }catch(e){ return foreignOf(G.user); } })().filter(p=>!pend.has(p.id)), /* undecided re-signs are not signed yet */ yb=fl.filter(p=>p.foreign==='용병').length, as=fl.filter(p=>p.foreign==='아시아').length, asMax=asiaMax(W);
  const cm=coachesOf(G.user), cv=CKEYS.filter(k=>!cm[k]).length, sw=(()=>{ try{ return scoutWorkStatus(); }catch(e){ return {needs:false,shortage:0}; } })(), mgr=!!(G.mgr&&G.mgr[G.user]);
  const sdOn=sdYear(Y), S=G.sd2&&G.sd2.y===Y?G.sd2:null, sdDl=(S?S.exp:dnum(Y,...SD_DAY))-1;
  const P=G.scp&&G.scp.y===W&&G.scp.t?G.scp.t[G.user]:null, ybMax=fMaxYB(G.user,W); /* new clubs: 4 regular foreigners (fMaxYB) */
  const L=[
    {k:'hold',t:'보류 명단·방출',why:'내년에 함께할 선수를 정하고 나머지는 내보냅니다. 11월 25일에 명단이 확정됩니다.',start:G.winS&&G.winS.d!=null?G.winS.d:d,dl:dnum(Y,11,25),ok:!!F.hold||d>=dnum(Y,11,25)||past,go:['tab','roster'],dAct:hard?null:'winHold'},
    {k:'fre',t:'외국인 재계약 결정',why:'지금 외국인 선수와 재계약할지 정합니다. 정하지 않은 선수는 1월 31일 마감에 제시안대로 처리됩니다.',start:dec1,dl:dnum(W,1,31),ok:!!C&&(C.done||!fRePending().length),go:['goWork','연봉협상'],deleg:['fre']},
    {k:'fa',t:'FA 시장',why:'FA 영입과 우리 FA 잔류 협상은 단장이 직접 합니다. 관심 있는 선수가 없으면 시장을 살펴보기만 해도 됩니다.',start:fa&&fa.openDay!=null?fa.openDay:dnum(Y,11,6),dl:dnum(W,1,25),ok:!!F.fa||!!(fa&&fa.closed)||d>dnum(W,1,25),go:['goWork','FA시장']},
    {k:'fsign',t:'외국인 영입',why:`빈자리를 새 외국인 후보로 채웁니다. 외국인 ${ybMax}명(투수와 타자를 섞어서)과 아시아쿼터 ${asMax}명까지입니다.`,start:dec1,dl:open,ok:d>=dec1&&yb>=ybMax&&as>=asMax,prog:`외국인 ${yb}/${ybMax} · 아시아쿼터 ${as}/${asMax}`,go:['goWork','외국인선수']},
    {k:'sal',t:'연봉 협상',why:'국내 선수 연봉을 계약합니다. 맡기면 운영팀이 산정안과 요구액 중간쯤에서 1월 5일에 확정합니다.',start:dec1,dl:dnum(W,1,31),ok:!!C&&!!C.done,go:['goWork','연봉협상'],deleg:['sal']},
    {k:'staff',t:'스태프 점검',why:'감독은 개막 전까지 반드시 있어야 합니다. 코치 빈자리와 스카우트 공백도 채웁니다.',start:G.winS&&G.winS.d!=null?G.winS.d:d,dl:open,ok:mgr&&!cv&&!sw.needs,prog:[mgr?'':'감독 없음',cv?`코치 빈자리 ${cv}`:'',sw.needs?'스카우트 공백':''].filter(Boolean).join(' · '),go:['goWork',mgr?'코치진':'감독'],deleg:[cv?'cvac':'',sw.shortage?'svac':'',sw.needs?'scout':''].filter(Boolean)},
    {k:'sd2',t:'2차 드래프트',why:sdOn?'보호선수 최대 35명을 냅니다. 내지 않으면 마감 다음 날 운영팀 기준으로 명단이 나갑니다. 지명 차례가 오면 지명하거나 건너뜁니다.':'2차 드래프트는 홀수 해 겨울에만 열립니다. 이번 겨울은 할 일이 없습니다.',na:!sdOn,start:dnum(Y,...SD_OPEN),dl:sdOn?sdDl:null,ok:!sdOn||past||!!S&&(S.stage==='done'||S.stage==='protect'&&sdSubd(G.user)),go:['go','transfer:kbo']},
    {k:'camp',t:'캠프 준비',why:'스프링캠프 1차·2차 장소를 고릅니다. 1월 24일까지 정하지 않으면 운영팀이 남은 곳 중 비용이 적은 곳으로 잡습니다.',start:dnum(Y,11,1),dl:dnum(W,1,24),ok:!!(P&&P.s1&&P.s2),prog:P&&(P.s1||P.s2)?`${P.s1?'1차 정함':'1차 미정'} · ${P.s2?'2차 정함':'2차 미정'}`:'',go:['goWork','스프링캠프']}];
  for(const x of L){ x.deleg=(hard?[]:(x.deleg||[])).filter(k=>!autoOn(k)); x.by=!x.ok&&(x.k==='fre'&&autoOn('fre')||x.k==='sal'&&autoOn('sal'))?'운영팀':'';
    x.st=x.ok?'done':d>=x.start?'doing':'todo'; /* doing: its window is open now */ x.dlT=x.na?'이번 겨울 없음':x.dl!=null?`${dmd(x.dl)}까지`:'개막 전까지'; }
  return L; }
function tutList(){ return G&&G.tut&&G.tut.win?TUT_W:TUT; }
function sendTut(){ const L=tutList(), s=L[G.tut.step]; if(!s)return; const hard=!!(G.cfg&&G.cfg.hard), acts=s.btn?[{l:s.btn,a:s.go[0],v:s.go[1]}]:[]; if(s.hold&&!hard)acts.push({l:'운영팀에 맡기기',a:'winHold',v:G.user+':'+G.year}); /* review9 12-12: the request names its club and season */
  const m=mail(s.from||`비서 ${secName()}`,s.subj,s.body,{kind:'업무',acts,face:s.from?null:'sec'}); if(s.auto&&!hard&&m){ const need=s.auto.filter(k=>!autoOn(k)); if(need.length)m.auto=need; } }
/* 보류 명단 hand-off: the AI clubs' weekly rule (aiDeadwood list) once for our club, down to ROSTER_MAX-aiRoom() (at most 5). No RNG */
/* review9 12-12: the hand-off runs once, for the club and season of its mail (v 'tid:year'; old mails '1' = now), before the Nov 25 deadline of the
   winter-start guide and never on hard. Every other press is refused with the reason, and the button leaves the mail */
function winHoldClose(){ for(const m of G.mail||[])if(m&&Array.isArray(m.acts)&&m.acts.some(a=>a&&a.a==='winHold'))m.acts=m.acts.filter(a=>!(a&&a.a==='winHold')); }
function winHoldWhy(v){ if(G.cfg&&G.cfg.hard)return '어려움 난이도에서는 보류 명단을 운영팀에 맡길 수 없습니다.'; const W=G.tut&&G.tut.win;
  if(!W||G.year!==W-1)return '보류 명단 위임은 취임한 첫 겨울에만 쓸 수 있습니다.'; const [t,y]=String(v??'1').includes(':')?String(v).split(':').map(Number):[G.user,G.year];
  if(t!==G.user||y!==G.year)return '다른 구단·시즌의 요청이라 처리하지 않습니다.'; if(G.day>=KD(11,25))return '보류 명단 마감(11월 25일)이 지났습니다.';
  if(G.tutFlags&&G.tutFlags.hold)return '보류 명단은 이미 운영팀에 맡겼습니다.'; return ''; }
function winHoldAuto(v){ if(!G||G.unemp)return ''; { const why=winHoldWhy(v); if(why){ winHoldClose(); return why; } } winHoldClose(); const tid=G.user, n=Math.min(5,rosterN(tid)-(ROSTER_MAX-aiRoom())); G.tutFlags=G.tutFlags||{}; G.tutFlags.hold=true;
  if(n<=0)return `정원 여유(${ROSTER_MAX-rosterN(tid)}자리)가 있어 운영팀이 내보낼 선수는 없습니다. 보류 명단은 지금 선수단 그대로 냅니다.`;
  const out=[]; for(const p of deadwoodList(tid).slice(0,n)){ const c=relCost(p).tot; if(c>0)ledger(tid,'rel',c); if(relGoFree(p))toFree(p,`${tname(tid)}에서 방출`,c); else retireOut(p,`${tname(tid)}에서 방출된 뒤 은퇴`); out.push(p.name); }
  try{ tutTick(); }catch(e){}
  return out.length?`운영팀이 보류 명단에서 ${out.length}명을 뺐습니다: ${out.join(', ')}.`:'운영팀 기준에 맞는 방출 후보가 없어 보류 명단을 그대로 냅니다.'; }
function tutTick(){
  const t=G.tut; if(!t||t.done)return; if(G.fdWait||(G.fd&&!G.fd.done))return; if(G.cal&&G.day>G.cal.end&&!(t.win&&G.year<t.win)){ t.done=true; return; } const TUT=tutList(); /* winter start: the stove league before the first season is part of it */ /* 시즌이 끝나면 첫해 안내는 정리한다 */
  let guard=0;
  while(guard++<12&&!t.done){ const s=TUT[t.step]; if(!s.check())break;
    if(s.k!=='welcome'&&s.k!=='go'){ const m=mail(`비서 ${secName()}`,`완료: ${s.title}`,`${s.title} 업무가 끝났습니다. 다음 업무를 안내해 드리겠습니다.`,{kind:'업무',face:'sec'}); m.read=true; }
    t.step++; while(TUT[t.step]&&TUT[t.step].post&&TUT[t.step].check())t.step++; /* in-season steps already done at opening: no mail */ if(t.step>=TUT.length){ t.done=true; mail(`비서 ${secName()}`,'업무 안내를 마칩니다','기본 업무 안내를 모두 마쳤습니다. 앞으로도 중요한 소식은 이곳으로 보내 드리겠습니다. 좋은 시즌 되십시오.',{kind:'업무',face:'sec'}); break; }
    sendTut(); }
}
function tutSkip(){ const t=G.tut, TUT=tutList(); if(!t||t.done)return; t.step++; if(t.step>=TUT.length){t.done=true;return;} sendTut(); }

