/* ===== 스카우트 리포트: 숨은 능력을 오차를 섞어 보여준다 ===== */
const TOOLK={con:'컨택',pow:'파워',eye:'선구안',spd:'주루',def:'수비',vit:'체력',stf:'구위',ctl:'제구',sta:'체력'};
const GOOD={vit:'체력이 좋아 연속 출장에도 지치지 않습니다.',con:'배트 컨트롤이 좋아 삼진을 잘 당하지 않습니다.',pow:'타구에 힘이 실려 장타를 기대할 수 있습니다.',eye:'공을 오래 보고 볼넷을 골라냅니다.',spd:'발이 빨라 내야안타와 도루가 됩니다.',def:'수비 범위와 송구가 안정적입니다.',stf:'구위로 타자를 압도합니다.',ctl:'원하는 곳에 던지는 제구가 됩니다.',sta:'긴 이닝을 버틸 체력이 있습니다.'};
const BAD={vit:'체력이 약해 연속 출장이 이어지면 성적이 떨어집니다.',con:'변화구 대처가 약해 삼진이 많습니다.',pow:'장타력이 부족합니다.',eye:'유인구에 방망이가 쉽게 나갑니다.',spd:'주력이 느립니다.',def:'수비에서 실수가 잦습니다.',stf:'구위가 평범해 정타를 자주 허용합니다.',ctl:'제구가 흔들려 볼넷이 많습니다.',sta:'투구 수가 늘면 구위가 떨어집니다.'};
/* 숨은 재능을 못 알아본 만큼 잠재력에서 뺀다: 1군 기록이 쌓여 드러나면(hidR) 0. 스카우트 능력 3부터 알아볼 수 있고(능력 5면 45%), 우리 팀에서 지켜본 시즌만큼 줄어든다 */
function hidPen(p,sc,own){ if(!p||!p.hidT||p.hidR)return 0; const ak=sc&&p.prospect?areaOf(p):null, nb=ak?(areaNet(G.user,ak)-50)*.003:0; /* 권역 정보망이 촘촘할수록 더 알아본다(정보망 100이면 +15%p, 검수 11-09e #18) */ if(sc&&(sc.skill||1)>=3&&u01(p.prospect?'hid'+sc.id:'hidk'+G.user,p.id)<((sc.skill||1)-2)*.15+nb)return 0; return own?p.hidT*Math.max(0,1-ownObs(p)*.5):p.hidT; }
/* 구단의 스카우트 담당 지역(수도권·영남·호남·충청): 창단·연고 이전 구단은 '강원·충청·호남'처럼 세부 지역으로 저장돼 프로 담당 스카우트와 이어지지 않았다(카페 11-13 dddddd: 원주 신생 구단 선수가 '미확인') */
function teamScoutReg(tid){ const t=team(tid); const r=t&&t.region; if(REG.includes(r))return r; const a=t&&typeof AREA!=='undefined'?AREA.find(x=>x.city.includes(t.city)):null; if(a)return a.reg; return r==='강원'||r==='경기'||r==='인천'?'수도권':r==='영남'||r==='경남'||r==='경북'?'영남':'호남·충청'; }
function coverOf(tid){ const reg=teamScoutReg(tid), c=(G.scouts||[]).filter(x=>x.role==='pro'&&x.club===tid).sort((a,b)=>effSkill(b)-effSkill(a))[0]; if(c)return {reg,sc:Object.assign({},c,{skill:Math.min(5,effSkill(c)+1)}),club:true}; return {reg,sc:scoutOf('pro',reg)}; } /* 배치판(35h): 그 구단 전담 스카우트는 능력 +1 */
function publicP(p){ const Y=new Map();for(const h of p.hist||[])if(h.lvl==='1군'&&h.y>=G.year-1){const z=Y.get(h.y)||{pa:0,outs:0};z.pa+=h.pa||0;z.outs+=h.outs||0;Y.set(h.y,z);}return [...Y.values()].some(h=>h.pa>=10||h.outs>=9); }
/* 아마추어 후보 오차: 스카우트 실력·특기·정보망에 실제로 본 횟수까지 */
/* Keep founding snapshots and default training on the original scout estimates. */
const youngPotSd=(p,age=p?.age)=>WORLD_BUILD||!G.aiTruth||p?.foreign||!Number.isFinite(age)?1:1+clamp((25-age)*.055,0,.4);
const prosSd=(sc,p)=>scSd(sc,p)*obsF(dcEvalObs(p,sc))*draftVis(p)*obsTwoM(p,G.user)*facAnaSdm(G.user)*facHqAccuracy(G.user)*scwM(p,G.user)*youngPotSd(p)*combinePublicFactor(p); /* showcase (69_draft_live) */ /* 데이터 분석 장비(AI aiDraftSd와 같은 배수) */ /* 두 스카우트가 본 선수는 0.9배(67_scout_trip) */ /* 관찰 횟수와 이름난 정도(모든 구단 같은 식, 64_scout_obs·aiDraftScore) */
/* 담당 고르기: 후보를 주면 그 후보 오차가 가장 작은 사람(검수 11-09e #20). 지역 없이 부르면 국내(아마추어·프로) 담당 중 최고, 해외 파견자는 국내 선수를 보지 않는다(#26) */
function bestScout(region,p){ if(region){ if(!p)return scoutOf('am',region); return G.scouts.filter(x=>(x.role||'am')==='am'&&x.region===region).map(s=>Object.assign({},s,{skill:effSkill(s)})).sort((a,b)=>prosSd(a,p)-prosSd(b,p))[0]||null; } const s=G.scouts.filter(x=>x.role!=='intl').sort((a,b)=>effSkill(b)-effSkill(a))[0]; return s?Object.assign({},s,{skill:effSkill(s)}):null; }
function archetype(t,p){ // t: 평가된 도구 점수
  if(p.isP){
    if(t.stf>=62&&t.ctl<50)return '강속구 투수(제구 불안)'; if(t.stf>=60&&t.ctl>=57)return '에이스형'; if(t.ctl>=60&&t.stf<53)return '제구형 기교파';
    if(isSP(p)&&t.sta>=60)return '이닝이터'; if(!isSP(p)&&t.stf>=58)return '파워 불펜'; return isSP(p)?'선발 자원':'불펜 자원'; }
  if(t.pow>=62&&t.con<50)return '거포형'; if(t.pow>=57&&t.con>=55)return '중장거리 강타자'; if(t.con>=58&&t.spd>=58)return '교타형 리드오프';
  if(t.con>=60)return '교타자'; if(t.spd>=62)return '준족형'; if(t.def>=62&&t.con+t.pow<100)return '수비형'; if(t.eye>=62)return '선구안형'; return '밸런스형';
}
/* 평가 말은 수준만(FM식): 포지션은 다른 칸에 있으므로 붙이지 않는다(카페 11-18: '리그 최정상급'과 '올스타급 선발'·'상위권 주전 3루'가 들쭉날쭉) */
function roleOf(ofp,p){
  if(ofp>=70)return '리그 최정상급'; if(ofp>=65)return '올스타급'; if(ofp>=60)return '상위권 주전'; if(ofp>=55)return '주전급';
  if(ofp>=50)return p.isP?(isSP(p)?'4~5선발':'필승조급'):'평균 주전·핵심 백업'; if(ofp>=45)return '1군 백업'; if(ofp>=40)return '1.5군'; return '1군 전력 외';
}
/* 잠재력은 끝까지 추정이다. 우리 선수도 스카우트 능력·트래킹 분석원·함께한 시즌 수만큼만 정확해지고, 오차가 0이 되지는 않는다.
   추정은 관찰이 쌓이는 만큼 오차 폭이 줄어 실제 쪽으로 다가간다(오차 방향은 구단마다 고정: potZ) */
/* 프로 선수 잠재력 추정의 오차 방향(사용자 11-18: 드래프트 선수 별이 시즌마다 4~5개와 2~3개를 오갔다). 예전에는 평가자 id·연도·반기로 오차를 새로 뽑아,
   진짜 잠재력이 그대로여도 반년마다 별이 크게 뒤집혔다. 이제 '우리 구단이 이 선수에게 받은 인상'은 하나로 고정하고(평가자가 바뀌거나 육성 등록을 바꿔도 같다),
   관찰이 쌓여 오차 폭(sd)이 줄어드는 만큼 추정이 실제 잠재력 쪽으로 다가간다. 해시 값이라 난수 흐름을 건드리지 않는다 */
function potZ(p){ return clamp(hn('pz'+G.user,p.id),-2.2,2.2); }
/* 12-06c (cafe "잠재력 별이 4개였다가 2개였다가 다시"): amateur and foreign-candidate estimates used a fresh draw (hn keyed by scout id + year + GM visit)
   every new year, whenever another scout became the best observer, and on a GM visit, so the same player jumped up to 2+ stars with no new information.
   Now every report uses the club's one fixed impression of the player (potZ for potential, potZc for current ability), scaled by the error width:
   more and better observation narrows the error, so the estimate only moves toward the truth when new scouting arrives. Display-only, RNG-free */
/* 12-06c: the scouts' taste (clubLean) averaged over every scout of ours who has watched the player, so a new observer shifts it by a share instead of
   swapping one scout's taste for another's (probe: all 2+ star jumps in two seasons were the best observer changing, e.g. 4 -> 0.5 -> 2.5 stars) */
function leanAvg(sc,p,fut){ const ids=(p&&p.obsBy&&p.obsBy[G.user])||[]; const L=ids.map(id=>typeof obsScOf==='function'?obsScOf(G.user,id):null).filter(Boolean); if(!L.length)return clubLean(sc,p,fut); return L.reduce((a,s)=>a+clubLean(s,p,fut),0)/L.length; }
function potZc(p){ return clamp(hn('cz'+G.user,p.id),-2.2,2.2); }
const sdConf=sd=>sd<=2.5?'매우 높음':sd<=4.5?'높음':sd<=7?'보통':'낮음';
/* Ratings S3 (12-15): a scout's 안목 is the one scouting error. 현재 판단 = 투수/타자 평가, 잠재 판단 = 잠재력 판별 (staffOfficeV, the staff card values).
   scSd already reads them (skill, specialty step, office via staffScoutFactor). scCurSd is the current-ability read of a pro scout (scSd x.8 x analysts),
   used by the pro reports and by the derived-field fog (48r rt2FogSd), which had its own skill-only width before. Display/report only, no RNG. */
function scCurSd(sc,p,tid=G.user){ return (sc?scSd(sc,p)*.8:SCOUT_SD[0])*anaEff(tid).sdm; }
const scEyeWord=sd=>!(sd>0)||sd>=90?'':sd<=3.5?'날카로움':sd<=5?'좋음':sd<=7?'보통':'무딤';
/* {w: step word, sd, cur, pot (1~100 안목 of the named scout, null when the reader is not one of our scouts)} for screens */
function scEyeInfo(p,rp){ if(!p||!rp||rp.historical)return null; const sd=rp.exact?rt2FogSd(p,rp):rp.sd; const w=scEyeWord(sd); if(!w)return null;
  const s=rp.sc&&rp.sc.id!=null?(G.scouts||[]).find(x=>x.id===rp.sc.id):null, o=s&&typeof staffOfficeV==='function'?{cur:staffOfficeV(s,'scout',p.isP?'pitch':'bat'),pot:staffOfficeV(s,'scout','potential')}:{cur:null,pot:null};
  return {w,sd,cur:o.cur,pot:o.pot}; }
function halfK(){ return dobj(G.day).m>=7?'h':''; }
/* 합산 줄은 실제 출전했던 연도만 남긴다. 옛 합산 줄의 빈 연도를 추측해 관찰을 만들지 않는다. */
function histObsYears(h){if(!(h.pa||h.outs))return [];return [...new Set((Array.isArray(h.obsY)?h.obsY:[h.y]).filter(y=>Number.isInteger(y)&&y>=h.y&&y<=(h.y2??h.y)))];}
function ownObs(p,tid=G.user){ const y0=G.startY??G.year,Y=new Map();for(const h of p.hist||[])if(h.t===tid){const ys=histObsYears(h).filter(y=>y>=y0);if(!ys.length)continue;const n=(h.y2??h.y)>h.y?histObsYears(h).length:1;for(const y of ys){const z=Y.get(y)||{pa:0,outs:0};z.pa+=(h.pa||0)/n;z.outs+=(h.outs||0)/n;Y.set(y,z);}}return [...Y.values()].filter(h=>p.isP?h.outs>=90:h.pa>=100).length; } /* 검수 644~675: 한 해 100타석·90아웃 이상 관찰한 해만 센다. 검수 676~708: 합산 줄은 실제 출전 연도에 나눠 센다 */
/* 우리 팀을 떠난 지 며칠(2년 안이면), 아니면 null. 이적 기록(tLog)의 마지막 '우리 팀에서 나감' 기준 */
function exOwnD(p){ const x=[...(p.tLog||[])].reverse().find(z=>z.f===G.user),day=x?.d??p.proScoutPast?.[G.user]?.d;if(day==null)return null;const d=G.day-day;return d>=0&&d<=730?d:null; }
/* 떠난 뒤의 평가는 숨은 현재 능력을 다시 읽지 않고, 실제 떠날 때 구단이 알던 평가만 보관한다. */
function scoutDeparture(p,from,to){if(from!==G.user||from===to||G.unemp||p.prospect||p.foreign)return;const old=p.team;let r;try{p.team=from;r=withRng(rngHash('scoutDeparture',p.id,from,G.day),()=>scoutReportBase(p));}finally{p.team=old;}if(!r)return;const data={};for(const k of ['cur','ofp','sd','conf','tools','role','arch','notes','risk','eta','exact','who','unseen','draftEstimate'])if(r[k]!==undefined)data[k]=JSON.parse(JSON.stringify(r[k]));if(r.sc)data.sc={id:r.sc.id,name:r.sc.name,skill:r.sc.skill,role:r.sc.role,region:r.sc.region};(p.proScoutPast=p.proScoutPast||{})[from]={tid:from,d:G.day,y:G.year,r:data};}
function scoutFormerReport(p){if(p.team===G.user||p.prospect||p.foreign)return null;const s=p.proScoutPast?.[G.user],d=exOwnD(p),x=[...(p.tLog||[])].reverse().find(z=>z.f===G.user);if(d==null||!s||!s.r||s.d==null||x&&x.d!==s.d)return null;const r=JSON.parse(JSON.stringify(s.r));return {...r,who:`우리 팀 시절 자료 · ${dstr(s.d)} 당시 평가 보관 · 떠난 지 ${G.day-s.d}일`,historical:true,asOf:s.d};}
function scoutDraftEstimate(p){if(p.dEst)return {...p.dEst,tid:p.dEst.tid??p.draft?.tid,y:p.dEst.y??p.draft?.y};if(!p.prospect&&p.acq?.k==='draft'&&p.acq.ep==null&&p.draft)return {ofp:null,sd:99,who:'지명 당시 잠재력 미확인',tid:p.acq.tid??p.draft.tid,y:p.draft.y,d:p.acq.d};return null;}
function domesticScoutMigrate(){for(const p of Object.values(G.players||{})){const d=scoutDraftEstimate(p);if(!p.dEst&&d)p.dEst=d;if(p.proScoutPast)for(const [k,s] of Object.entries(p.proScoutPast))if(!s||!Number.isFinite(s.d)||!s.r||typeof s.r!=='object')delete p.proScoutPast[k];} const F=G.fa; if(F&&!F.closed&&G.user!=null&&!G.unemp)for(const id of F.pool||[]){const p=G.players[id];if(p&&p.team==null&&p.faFrom===G.user&&!p.prospect&&!p.foreign&&!p.proScoutPast?.[G.user])try{scoutDeparture(p,G.user,null);}catch(e){}}} /* 옛 저장: FA 선언 때 보관이 없던 우리 FA(카페 11-21 뚜땅). 해시 난수만, 두 번째부터 그대로 */
/* 지금 구단을 맡기 전(이직·후임 취임 전)에 그 구단이 지명한 기록인가. 첫 구단은 게임 시작 해부터 내 구단이라 해당 없음. 저장 값만 읽는다 */
function scoutInherited(d){ const s=G.gmSinceD; if(s==null||!(G.gmSince>(G.startY??G.gmSince)||(G.myC?.stints||[]).some(x=>x&&x.tid!==G.user)))return false; /* 다른 구단 재임 기록이 있어야 '맡기 전'이 있다 */ return d.d!=null?d.d<s:d.y!=null&&d.y<G.gmSince; }
function ownSd(p,sc){ const b=sc?scSd(sc,p):SCOUT_SD[0]; const fw=p.gmFw&&p.gmFw.y===G.year&&p.gmFw.t===G.user?1-.06*Math.min(3,p.gmFw.n||0):1; /* 단장이 2군 경기에서 직접 본 선수 */ return clamp(b*anaEff(G.user).sdm*(1-Math.min(.45,ownObs(p)*.15))*fw*sprcEvalSdF(p,G.user)*youngPotSd(p),1.5,8*youngPotSd(p)); } /* 스프링캠프 강팀 연습경기에 나간 선수(97_spring_camp.js sprcEvalSdF) */
/* 겉 포장: 외국인은 1년 보고 뽑으므로 '장래'를 말하지 않고 올해 기량만 말한다. 갓 지명한 우리 신인은 첫 실전 전까지 지명 당시 스카우트 평가를 유지한다 */
/* owner 12-08 (cafe 네이마르는네마리): a pick with no draft-day estimate gets a rough coach estimate once the first spring camp with us is over, instead of waiting for 100 PA/30 IP. Hash noise only (no main R()). */
function ownCampEval(p,d){ if(!p||p.team!==G.user||!d||!Number.isFinite(d.y))return null; const after=G.year>d.y+1||G.year===d.y+1&&(G.camp?!!G.camp.done:(G.cal&&G.day>=G.cal.open)); if(!after)return null; const sd=12; return {ofp:clamp(r5(p.pot-hidPen(p,null)+potZc(p)*sd),20,80),sd}; }
/* editor 숨은 값 보기 (owner 12-12): the normal report is still built (same calls), then the true values replace the estimate */
function scoutReport(p){ const r=scoutReportBase(p); return r&&edrRevealOn()?edrRevealRep(p,r):r; }
// Snapshots keep the scout's estimate even if the editor currently reveals true ratings.
function scoutReportBase(p){ const past=scoutFormerReport(p);if(past)return past;let r=scoutReport1(p); if(!r)return r;
  if(p.foreign){ let c=r.cur; /* 계약 전 후보: 잠재력 칸이 현재 능력 추정보다 정확해 보이지 않게, 기록과 합치고 조사 전 흐림을 얹은 종합 추정을 쓴다(사용자 11-13: 잠재력만 봐도 실력이 드러나 관찰 명단을 쓸 이유가 없었다) */ if(p.team==null&&c!=null&&typeof fScout==='function'){ try{ const f=fScout(p,r); if(f&&f.raw!=null)c=clamp(Math.round(f.raw),20,80); }catch(e){} } r=Object.assign({},r,{ofp:c,role:c!=null?roleOf(c,p):null,tools:(r.tools||[]).map(t=>({...t,fut:t.cur})),notes:(r.notes||[]).filter(n=>!/다 자라지|더 자랄 여지|잠재력/.test(n)),eta:null,now1:true}); }
  else if(scoutDraftEstimate(p)){const d=scoutDraftEstimate(p),date=d.d!=null?dstr(d.d):d.y!=null?`${d.y}년 지명 당시`:'지명 시점 미상',source=d.tid!=null?tname(d.tid):'지명 구단 미상';r={...r,draftEstimate:d};
    const inherited=p.team===G.user&&d.tid===G.user&&!(Number.isFinite(d.ofp)&&d.sd<50)&&scoutInherited(d); /* 이직·후임으로 맡은 구단이 내가 오기 전에 지명한 선수: 지명 평가가 없어도 구단 스카우트·코치진이 아는 우리 선수다(카페 11-21 beeseo: 광주 2군 전원 '판단 불가') */
    const original=!inherited&&p.team===G.user&&d.tid===G.user&&ownObs(p)===0&&p.age<29&&(!p.acq||p.acq.k==='draft'||p.acq.k==='fd');
    if(inherited)r={...r,draftEstimate:d};
    else if(original){const dk=Number.isFinite(d.ofp)&&d.sd<50,ce=!dk&&ownCampEval(p,d),known=dk||!!ce,o=dk?Math.max(r.cur??0,d.ofp):ce?Math.max(r.cur??0,ce.ofp):null,c0=r.cur??Math.round(ovr(p)),sd0=dk?d.sd:ce?ce.sd:99;r={...r,ofp:o,sd:sd0,conf:known?sdConf(sd0):'미확인',who:ce?`코치진 스프링캠프 평가(지명 당시 자료 없음 · 오차 큼)`:`${d.who||'평가자 미상'} · ${source} ${date} 평가(현재 관찰과 구분)`,role:known?roleOf(o,p):null,risk:known?r.risk:'판단 불가',tools:(r.tools||[]).map(t=>({...t,fut:known&&p.age<=26?clamp(Math.round(t.cur+(o-c0)*.9),t.cur,80):t.cur})),notes:[...(r.notes||[]).filter(n=>!/다 자라지|자랄 여지/.test(n)),...(known&&p.age<=26&&o-c0>=10?[`지명 당시에는 ${roleOf(o,p)}까지 기대했습니다. 실전 기록이 쌓이면 코치진이 다시 평가합니다.`]:[]),...(known?[]:[`지명 당시 잠재력을 판단할 자료가 없었습니다(해외 경력 등). 우리 팀에서 한 시즌 ${p.isP?'30이닝':'100타석'} 이상 뛰면(1군·2군 모두) 코치진이 바로 잠재력을 평가합니다.`])]};} /* cafe 11-28 고양스톰: say how an unknown draft-day estimate gets resolved (ownObs) */
    else r={...r,notes:[...(r.notes||[]),`과거 지명 평가 · ${source} · ${date} · ${d.who||'평가자 미상'} · 잠재력 추정 ${dvG(d.ofp)}점. 당시 자료이며 현재 구단의 관찰 판단과 다릅니다.`]};
  }
  if(p.prospect&&p.isP&&p.hsWork)r={...r,notes:[...(r.notes||[]),HS3_SCOUT_NOTE]};
  return r; }
function scoutReport1(p){ // KBO 소속 선수는 현재 능력(오버롤)을 정확히 보여 준다. 잠재력은 우리 선수, 또는 프로 담당 스카우트가 있는 지역 구단 선수만
  const past=scoutFormerReport(p);if(past)return past;
  const r=scoutReport0(p); if(p.prospect||(p.foreign&&p.team==null)||r.unseen)return r; /* 관찰하지 못한 2군 선수는 목록과 같은 기준으로 상세에서도 평가 없음(검수 11-07) */
  const ref=p.team!=null?p.team:p.faFrom; if(ref==null)return r;
  const own=p.team===G.user; const cur=Math.round(ovr(p)); let ofp=own?r.ofp:null, who=r.who, sc=r.sc, psd=own?r.sd:99;
  let hold=null;
  if(!own){ const cv=coverOf(ref), fresh=!!(cv.sc&&cv.sc.skill>=3); if(fresh){ const sd=scSd(cv.sc,p)*anaEff(G.user).sdm*youngPotSd(p); psd=sd; ofp=clamp(r5(p.pot-hidPen(p,cv.sc)+potZ(p)*sd),20,80); who=`${cv.sc.name} 스카우트(${cv.reg} 프로 담당)`; sc=cv.sc; }
    /* 그 지역 프로 스카우트가 없어도 트래킹 분석원이 1군 경기 데이터로 거칠게 추정한다(오차 큼) */
    { const n=scgdObs(p); if(n&&psd<99)psd*=1-.06*Math.min(5,n); if(n&&ofp!=null&&sc){ ofp=clamp(r5(p.pot-hidPen(p,cv.sc)+potZ(p)*psd),20,80); who+=` · 관찰 ${n}주`; } } /* owner 11-30: weeks on our KBO watch list narrow the estimate */
    /* owner QC 12-17: no current scout covers him -> keep the report stored when the scout left (scHoldDomestic) instead of dropping to 미확인. Label from the stored scout object, since old stored labels may carry the item-4 bug */
    const hd=!fresh&&scRulesOn()?p.scProHold?.[G.user]:null;
    if(hd&&r.ofp!=null){ ofp=r.ofp; psd=Number.isFinite(r.sd)?r.sd:99; sc=hd.sc||null; who=`${hd.sc&&hd.sc.name?hd.sc.name+' 스카우트':String(hd.who||'스카우트')} 보관 평가 · 갱신 중단`; hold={d:G.scAway?.[G.user]?.['pro:'+cv.reg]??null,reg:cv.reg}; }
    else if(ofp==null&&scgdObs(p)>=2){ const n=scgdObs(p), sd=9*youngPotSd(p)*(1-.06*Math.min(5,n)); psd=sd; ofp=clamp(r5(p.pot-hidPen(p,null)+potZ(p)*sd),20,80); who=`우리 스카우트 관찰 ${n}주(${cv.reg} 프로 담당 없음 · 거친 추정)`; }
    else if(ofp==null&&anaPow('trk',G.user)>=2&&publicP(p)){ const sd=9.5*anaEff(G.user).sdm*youngPotSd(p); psd=sd; ofp=clamp(r5(p.pot-hidPen(p,null)+potZ(p)*sd),20,80); who=`전력분석팀 데이터 추정(${cv.reg} 프로 스카우트 없음)`; }
    else if(ofp==null)who=cv.sc?`${cv.sc.name} 스카우트(${cv.reg} 프로 담당)`:`${cv.reg} 프로 담당 스카우트 없음`; } /* owner QC 12-17: a fresh scout estimate keeps the scout's name (this used to overwrite it) */
  /* 성장기가 끝난 선수는 잠재 능력이 현재를 크게 넘지 않는다(29세 +4, 30세 +2, 31세 이상 현재 그대로). Shared rule: potFix (04_growth) */
  if(ofp!=null)ofp=potFix(p,ofp,cur);
  const tools=Object.keys(p.r).map(k=>{ const c=Math.round(p.r[k]); const f=ofp!=null&&p.age<=26?clamp(Math.round(c+(ofp-cur)*.9),c,80):c; return {k,cur:c,fut:f}; });
  const tv={}; tools.forEach(t=>tv[t.k]=t.cur);
  const gb=new Set([...Object.values(GOOD),...Object.values(typeof BAD!=='undefined'?BAD:{})]), srt=[...tools].sort((a,b)=>b.cur-a.cur), top=srt[0], low=srt[srt.length-1]; /* 강점·약점 문장은 실제 툴 숫자로 다시 고른다(오차 섞인 예전 평가 문장이 표와 어긋나지 않게, 검수 11-06) */
  const notes=[...(top&&top.cur>=53&&GOOD[top.k]?[GOOD[top.k]]:[]),...(low&&low.cur<47&&typeof BAD!=='undefined'&&BAD[low.k]?[BAD[low.k]]:[]),...((r.cur!=null&&r.notes)||[]).filter(n=>!gb.has(n)&&!(ofp!=null&&/판단하지 못했습니다/.test(n)))]; /* 잠재력을 매겼으면 '판단 못 함' 문구는 지운다(검수 11-07) */ if(!notes.length&&top&&GOOD[top.k])notes.push(GOOD[top.k]);
  if(!own&&ofp==null)notes.push('잠재력은 그 지역 프로 담당 스카우트가 있어야 알 수 있습니다.');
  const gap=ofp==null?0:Math.max(0,ofp-cur),risk=ofp==null?'판단 불가':(gap>14||p.inj>.26)&&p.age<=24?'높음':gap>8||p.inj>.22?'보통':'낮음';
  return Object.assign({},r,{who,sc,cur,ofp,tools,arch:archetype(tv,p),role:ofp!=null?roleOf(ofp,p):null,notes,risk,sd:ofp!=null?psd:99,conf:ofp!=null?sdConf(psd):'현재 능력만',exact:true,holdStop:hold||undefined});
}
/* help text for a stored report that no current scout updates (owner QC 12-17) */
function scHoldTip(rp){ const h=rp&&rp.holdStop; if(!h)return ''; return `${h.d!=null?dmdA(h.d)+' ':''}${h.reg} 프로 담당 스카우트가 자리를 옮겨, 그때 평가를 보관해 보여 줍니다. 지금은 새로 관찰하지 않아 숫자가 바뀌지 않습니다. ${h.reg} 프로 담당을 다시 두면 새 평가로 바뀝니다.`; }
function scoutReport0(p){
  const saved=scRulesOn()?(p.foreign&&p.team==null?p.scRanges?.[G.user]?.report:p.team!==G.user?p.scProHold?.[G.user]:null):null;
  if(saved){ const cap=saved.ofp!=null?potAgeCap(p,Math.round(ovr(p))):Infinity; return saved.ofp>cap?{...saved,ofp:Math.max(saved.cur??0,cap)}:saved; } /* cafe 12-13 pot-est: a held report saved before 29 keeps its old ceiling; read it under today's age rule (view only, no state change) */
  const past=scoutFormerReport(p);if(past)return past;
  const own=p.team===G.user&&!p.prospect; let sc=null, sd, who, futKnown=true, bias=0, cand=null;
  if(p.prospect){ sc=obsScoutFor(p,G.user)||bestScout(p.region,p); sd=prosSd(sc,p); futKnown=!!sc&&dcObs(p,sc)>0; who=sc?`${sc.name} 스카우트(${sc.region||p.region})${sc.direct?' · 실제 현장 관찰':futKnown?' · 구단 관찰 자료 평가':' · 관찰 전 임시 현재능력 추정'}`:'담당 스카우트 없음 · 관찰 전 임시 현재능력 추정'; if(p.gmSeen===G.year){ sd=(sc?sd*.7:SCOUT_SD[2])*gmSchK(p); futKnown=true; who=sc&&sc.direct?`${sc.name} 스카우트(${sc.region||p.region}) · 단장 직접 관찰`:`단장 직접 관찰(${sc?sc.name+' 스카우트는 현장 관찰 기록 없음':'담당 스카우트 없음'})`; } }
  else if(own){ sc=bestScout(); const o=ownObs(p); sd=ownSd(p,sc); who=`전력분석팀·${sc?`${sc.name} 스카우트`:'코치진'} 합동 · 우리 팀에서 ${o?`${o}시즌 관찰`:'관찰 시작'}`; }
  else if(p.foreign&&p.team==null){ const FI=fInfo(G.user,p), r=FI.r, lv=FI.lv; const mf=FI.mine; const isc0=FI.isc0; /* 같은 나라에 여럿이면 가장 뛰어난 사람 기준(검수 11-08) */ sd=fCandSd(p,FI); /* AI 구단도 같은 식(12_foreign fCandEst) */ /* 파견 스카우트 능력도 즉시 평가에 반영(능력 5면 오차 24% 감소, 적응 기간엔 한 단계 낮게, 검수 11-07) */ futKnown=mf||lv>=1||fwatchK(p.id)>=40; const isc=isc0; who=`${IREG[r].l} ${INET[lv].l}${isc?` · ${isc.name} 스카우트 파견`:''}${mf?' · 우리 스카우트가 직접 찾아 관찰':''}`; sc={id:'intl'+r+lv,skill:lv+1,name:IREG[r].l};
    /* 툴 평가는 실전 감각(p.sx)을 못 본다. 현지 사무소와 오래 지켜본 관찰 명단 선수, 우리가 직접 찾은 선수만 일부 보인다 */ bias=fCandBias(p,FI); cand=FI; }
  else if(p.team!=null){ const cv=coverOf(p.team); const pub=publicP(p)||scgdObs(p)>=1; /* owner 11-30: a player our scouts watched in person is seen like a 1군 regular */
    if(!pub&&(!cv.sc||cv.sc.skill<3))return {who:cv.sc?`${cv.sc.name} 스카우트(${cv.reg})`:`${cv.reg} 담당 스카우트 없음`,sc:null,sd:99,conf:'없음',cur:null,ofp:null,tools:[],arch:'평가 없음',role:null,notes:[cv.sc?'1군 기록이 없는 2군 선수라 능력 3 이상 스카우트만 파악할 수 있습니다.':`${cv.reg} 지역을 맡은 스카우트가 없어 이 구단 선수는 평가하지 못했습니다. 기록만 볼 수 있습니다.`],risk:'판단 불가',eta:null,unseen:true};
    sc=cv.sc; sd=scCurSd(sc,p); futKnown=false; who=sc?`${sc.name} 스카우트(${cv.reg} 프로 담당)`:`${cv.reg} 프로 담당 스카우트 없음 · 1군 기록으로 현재 능력만`; } /* 1군 공개 선수는 담당이 없어도 평가를 지우지 않고, 잠재력은 분석원 추정 경로로 넘긴다(검수 11-08) */
  else { const ps=p.faFrom!=null?coverOf(p.faFrom).sc:G.scouts.filter(s=>s.role==='pro').sort((a,b)=>effSkill(b)-effSkill(a))[0]; sc=ps?Object.assign({},ps,{skill:effSkill(ps)}):null;if(!publicP(p)&&(!sc||sc.skill<3))return {who:sc?`${sc.name} 스카우트(프로 담당)`:'프로 담당 스카우트 없음',sc:null,sd:99,conf:'없음',cur:null,ofp:null,tools:[],arch:'평가 없음',role:null,notes:['공개된 1군 기록이나 능력 3 이상 프로 담당자의 평가가 없습니다.'],risk:'판단 불가',eta:null,unseen:true};sd=scCurSd(sc,p); futKnown=!!sc&&sc.skill>=3; who=sc?`${sc.name} 스카우트(프로 담당)`:'프로 담당 스카우트 없음'; } /* 아마추어·해외 담당을 프로 담당으로 붙이지 않는다(검수 11-08) */
  const test=p.prospect&&combineReport(p,G.user);
  if(test&&!G.unemp){ sd*=COMBINE_SD; futKnown=true; who+=' · 개인 테스트'; }
  const key=(sc?sc.id:'none')+(own?'own':'')+G.year+(p.prospect?(p.gmSeen===G.year?'g':''):halfK());
  const hp=futKnown?hidPen(p,sc,own):0, pv=p.pot-hp; const gap=Math.max(0,pv-ovr(p));
  const tools=Object.keys(p.r).map(k=>{ const n=hn('t'+k+key,p.id)*sd*.8+bias; const cur=clamp(r5(p.r[k]+n),20,80); const fut=clamp(r5(p.r[k]+gap*(p.age<=26?1:0)+n+hn('u'+k+key,p.id)*sd*.4),20,80); return {k,cur,fut:futKnown?Math.max(cur,fut):cur}; });
  const cur=cand?fCandCur(p,cand,sd,true):clamp(r5(ovr(p)+bias+potZc(p)*sd*.55),20,80); /* 12-06c: one fixed impression per player (potZc), scaled by the error width */
  const stab=!p.prospect&&!(p.foreign&&p.team==null), cb=stab?Math.round(ovr(p)):cur; /* KBO 소속·FA 선수: 반년마다 새로 뽑는 오차가 아니라 구단마다 고정된 인상(potZ)에 오차 폭만 곱한다. 현재 능력 하한도 흔들리는 추정이 아니라 실제 능력 */
  let ofp=futKnown?clamp(Math.max(cb,r5(pv+bias+potZ(p)*sd)),20,80):null;
  if(ofp!=null)ofp=Math.min(ofp,potAgeCap(p,cb)); /* shared age rule (04_growth potAgeCap; prospects exempt) */
  /* 아마추어: 담당 스카우트마다 좋아하는 툴이 있어 그 툴이 좋아 보이면 잠재력을 후하게 보고, 선수마다 마음에 들고 안 드는 인상도 있다(관찰을 늘려도 줄지 않는 오차) */
  if(ofp!=null&&p.prospect&&sc&&p.gmSeen!==G.year){ ofp=clamp(Math.max(cur,ofp+leanAvg(sc,p,k=>{ const t=tools.find(x=>x.k===k); return t?t.fut:0; })),20,80); } /* AI 구단도 같은 버릇(clubLean, 스카우트 1단계) */ /* 인상 보정 뒤에도 현재 능력 아래로 내려가지 않는다(검수 11-06) */
  const tv={}; tools.forEach(t=>tv[t.k]=t.cur);
  const arch=archetype(tv,p);
  const sorted=[...tools].sort((a,b)=>b.cur-a.cur);
  const notes=[GOOD[sorted[0].k]];
  if(test&&!G.unemp)notes.push(`개인 테스트 · ${test.who}: ${test.text}`);
  if(futKnown){
    if(sorted[sorted.length-1].cur<45)notes.push(BAD[sorted[sorted.length-1].k]);
    if(p.age<=26&&ofp!=null&&ofp-cur>=10)notes.push(p.prospect?`체격과 기술이 더 자랄 여지가 큽니다. ${ofp>=60?'팀의 미래를 걸어 볼 만합니다.':'꾸준히 키우면 1군 자원이 됩니다.'}`:`아직 다 자라지 않았습니다. 2~3년 안에 ${roleOf(ofp,p)}까지 기대합니다.`);
    if(p.age>=32)notes.push('하락세가 시작될 나이입니다. 장기 계약은 신중해야 합니다.');
    { const dh=dtHint(p,sd); if(dh&&(p.age<=30||p.dt==='vet'))notes.push(dh); }
    if(!p.prospect&&!p.foreign){ const pf=perfOvr(p,2); if(pf!=null){ if(pf-cur>=8)notes.push('최근 기록이 우리 평가보다 좋습니다. 수비·타구 결과·표본의 영향이 섞였을 수 있어 기록만으로 값을 매기기는 어렵습니다.'); else if(cur-pf>=8)notes.push('우리 평가가 최근 기록보다 높습니다. 나아질 가능성은 있으나 지금 기록만으로 확정하기 어렵습니다.'); } }
    if(p.foreign&&p.prev&&p.team==null){ notes.push(LG_LV[p.prevLvl]?`${p.prevLvl}: ${LG_LV[p.prevLvl][0]}. ${LG_LV[p.prevLvl][1]}`:`${p.prevLvl} 기록은 리그 수준 차이를 감안해야 합니다.`); const lv=intlLv(origOf(p)); if(lv>=2&&p.adapt!=null){ if(p.adapt>=62)notes.push('성격이 밝고 생활 적응력이 좋아 첫해부터 제 실력을 낼 것으로 봅니다.'); else if(p.adapt<=38)notes.push('낯선 환경에 예민한 편입니다. 첫 시즌 적응에 애를 먹을 수 있습니다.'); else notes.push('적응력은 평범한 수준입니다.'); } }
    if(p.inj>.24&&sd<=7.5)notes.push('잔부상이 잦은 체질입니다. 부상 위험이 높습니다.');
    if(p.hidT&&!p.hidR&&!hp)notes.push('다른 구단 스카우트들이 놓치기 쉬운 재능으로 봅니다. 잠재력이 겉보기보다 큽니다.');
    if(p.prospect&&p.amLevel&&sc&&sc.skill>=4)notes.push(`아마추어 기록은 ${p.amLevel}니다.`);
  } else notes.push(p.foreign&&p.team==null?'에이전트가 보낸 영상과 기록뿐이라 실제 기량과 잠재력은 불확실합니다. 해외 스카우트망을 넓히면 정확해집니다.':p.prospect?(sc?'담당 스카우트가 아직 직접 보지 못했습니다. 현재 능력은 관찰 전 임시 추정이고, 잠재력은 첫 관찰 뒤에 나옵니다.':'이 지역을 맡은 스카우트가 없어 잠재력은 판단하지 못했습니다. 현재능력은 관찰 전 임시 추정입니다.'):'스카우트가 없어 잠재력은 판단하지 못했습니다.');
  const risk=!futKnown?'판단 불가':(gap>14||p.inj>.26)&&p.age<=24?'높음':gap>8||p.inj>.22?'보통':'낮음';
  const eta=p.prospect&&futKnown?Math.max(1,Math.ceil((48-cur)/4)):null;
  const conf=sdConf(sd);
  const R={who,sc,sd,conf,cur,ofp,tools,arch,role:ofp!=null?roleOf(ofp,p):null,notes,risk,eta};
  if(p.prospect&&ofp!=null)R.risk=amRisk(p,R).lv; /* owner 12-05: amateur risk label from the same reasons the report lists (88_draft_view), not the hidden potential gap */
  return R;
}

/* ===== 표시 도구 ===== */
/* owner 12-11 (설정 › 금액 표시): 'real' shows money in 2026 prices (value / cumulative price index ecoIdx). Display only: applies while a view is
   being built (mvRun depth > 0: render, sheet, confirm dialogs), so mail/news text written into the save stays in that year's money. Per device (localStorage). */
const MONEY_VIEW_KEY='fronttime-money-view', MV_BASE_Y=2026; let _mvD=0, _mvPref=null;
function moneyRealPref(){ if(_mvPref==null){ try{ _mvPref=typeof localStorage!=='undefined'&&localStorage.getItem(MONEY_VIEW_KEY)==='real'?'real':'nominal'; }catch(e){ _mvPref='nominal'; } } return _mvPref==='real'; }
function moneyRealSet(on){ _mvPref=on?'real':'nominal'; try{ localStorage.setItem(MONEY_VIEW_KEY,_mvPref); }catch(e){} }
function mvRun(f){ _mvD++; try{ return f(); } finally{ _mvD--; } }
function moneyRealOn(){ return _mvD>0&&moneyRealPref()&&typeof G!=='undefined'&&!!G; }
/* read-only mirror of ecoIdx (ecoCap writes G.ecoFix the first time; a view must never write the save) */
function mvIdx(y){ try{ if(y==null)y=typeof sponSeason==='function'?sponSeason():G.year; const c=!(y>2028)?capOf(Math.min(y,2028)):G.ecoFix!=null?G.ecoFix:capOf(Math.max(2028,Math.min(G.year,y))); return Math.max(1,c/14397); }catch(e){ return 1; } }
function mvAdj(v,y){ return moneyRealOn()&&Number.isFinite(v)?v/mvIdx(y):v; }
/* money of a known season (records, history): deflated by that season's index */
function moneyY(v,y){ return money0(mvAdj(v,y)); }
function money(v){ return money0(mvAdj(v)); }
function money0(v){ const neg=v<0; v=Math.abs(Math.round(v)); if(v===0)return '0원'; let s; if(v>=100)s=(v/100).toFixed(2).replace(/\.?0+$/,'')+'억'; else s=(v*100).toLocaleString('ko-KR')+'만'; return (neg?'-':'')+s; }
const fmt3=x=>x.toFixed(3).replace(/^0/,'');
function curLine(p){ // 이번 시즌 합계(1군 우선), 없으면 지난 시즌
  const y=period()==='pre'?G.year-1:G.year;
  /* 시즌 초 1~2경기 표본은 보여 주지 않는다: 30타석·10이닝 전까지는 지난 시즌 기록 */
  const h=seasonTotal(p,y,'1군'); const fin=period()==='pre'||period()==='post'; const ok=h&&(fin||(p.isP?h.outs>=30:h.pa>=30)); /* 끝난 시즌은 표본이 작아도 그 시즌 기록(검수 11-08) */
  return (ok?h:null)||seasonTotal(p,y-1,'1군')||h||seasonTotal(p,y,'퓨처스')||seasonTotal(p,y-1,'퓨처스');
}
/* 기록 연도 표시: 화면마다 올해 기록인지 지난 기록인지 헷갈리지 않게 */
function yrTag(h){ return h?`${h.y}${h.lvl==='퓨처스'?' 2군':''}`:''; }
function statLine(h,p){ if(!h)return '기록 없음';
  const lv=h.lvl==='퓨처스'?'2군 ':'';
  if(p.isP){ const r=pRate(h); return `${lv}ERA ${h.outs?r.era.toFixed(2):'-'} · ${ipStr(h.outs)}이닝 · WAR ${warOf(h,p).toFixed(1)}${h.sv?` · ${h.sv}세이브`:h.hld?` · ${h.hld}홀드`:h.gs?` · ${h.w}승`:''}`; }
  const r=bRate(h); return `${lv}OPS ${h.pa?fmt3(r.ops):'-'} · ${h.hr}홈런 · WAR ${warOf(h,p).toFixed(1)}${h.e?` · 실책 ${h.e}`:''}`; }



/* ===== 국내 스카우트 센터(owner 11-30, after the import scout center) =====
   Goal for other clubs' players: position, type (this season's 1군 line, else last season; public record), bats/throws, age cap, salary cap, and pool
   (all / trade-listed / FA soon or on the FA market). Each week the scouts put up to 2 matching players on our KBO watch list (G.pwatch, scouts pick 5 at most)
   and every watched KBO player gets a week of pro observation (p.proObs[ours], focus x2, up to 6). Observation narrows our potential estimate (up to -30% error);
   without a pro scout in that region, 2+ weeks give a rough estimate. No RNG; our club only. */
const SCGD_POOL={all:'전체',list:'트레이드 매물',fa:'FA 예정·FA 시장'};
const scgdOf=()=>G.scgd&&G.scgd.on?G.scgd:null;
function scgdSet(k,v){ const g=G.scgd=Object.assign({on:true,pos:'all',type:'any',hand:'any',a1:0,sal:0,pool:'all'},G.scgd||{});
  if(k==='off'){ g.on=false; return ''; } g.on=true; if(k==='pos'&&FFOC.some(x=>x[0]===v))g.pos=v; else if(k==='type'&&SCG_T[v])g.type=v; else if(k==='hand'&&SCG_H[v])g.hand=v;
  else if(k==='a1')g.a1=clamp(Math.round(+v)||0,0,45); else if(k==='sal')g.sal=clamp(Math.round(+v)||0,0,5000); else if(k==='pool'&&SCGD_POOL[v])g.pool=v;
  if(['power','contact','speed','eye'].includes(g.type)&&['P','SP','RP'].includes(g.pos))g.type='any'; if(['stuff','control'].includes(g.type)&&!['all','P','SP','RP'].includes(g.pos))g.type='any'; return ''; }
function scgdLine(p){ const h=seasonTotal(p,G.year,'1군'); return h&&(p.isP?h.outs>=60:h.pa>=60)?h:seasonTotal(p,G.year-1,'1군'); }
function scgdTypeV(p,type){ const h=scgdLine(p); if(!h||type==='any')return 0; if(p.isP){ if(!(h.outs>=30))return 0; return type==='stuff'?(h.so||0)*27/h.outs:type==='control'?-(h.bb||0)*27/h.outs:0; }
  if(!(h.pa>=40))return 0; const r=bRate(h); return type==='power'?(h.hr||0)/h.pa*600:type==='contact'?r.avg*100:type==='speed'?(h.sb||0)/h.pa*600:type==='eye'?(h.bb||0)/h.pa*100:0; }
function scgdFit(p,g){ g=g||scgdOf(); if(!g||!p||p.team===G.user||p.foreign||p.ys||p.prospect||p.retired)return false; const inFA=p.team==null&&!!(G.fa&&!G.fa.closed&&(G.fa.pool||[]).includes(p.id)); if(p.team==null&&!inFA)return false;
  if(!fFocusMatch(p,g.pos||'all'))return false; if(g.type!=='any'&&(p.isP?!['stuff','control'].includes(g.type):['stuff','control'].includes(g.type)))return false;
  if(g.hand!=='any'){ const h=p.isP?p.th:p.bt; if(g.hand==='좌'?!(h==='좌'||h==='양'):h==='좌')return false; }
  if(g.a1&&p.age>g.a1)return false; if(g.sal&&(p.sal||0)>g.sal)return false;
  if(g.pool==='list'&&!p.aiListed)return false; if(g.pool==='fa'){ let soon=false; try{ soon=p.team!=null&&faLeft(p)<=1; }catch(e){} if(!inFA&&!soon)return false; } return true; }
function scgdCands(g){ g=g||scgdOf(); if(!g)return []; const on=new Set(G.pwatch||[]); const L=Object.values(G.players).filter(p=>!on.has(p.id)&&scgdFit(p,g));
  const v=p=>(g.type!=='any'?scgdTypeV(p,g.type)*2:0)+ovr(p); return L.sort((a,b)=>v(b)-v(a)||a.id-b.id); }
const scgdObs=p=>Math.min(6,((p&&p.proObs)||{})[G.user]||0);
const scgdLv=n=>n>=4?3:n>=2?2:1;
function scgdFocus(id){ if(!(G.pwatch||[]).includes(id))return '관찰 명단에 있는 선수만 집중 스카우트할 수 있습니다.'; G.scgdFocus=G.scgdFocus===id?null:id; return G.scgdFocus?'이 선수를 집중 스카우트합니다. 조사가 두 배로 빨라집니다.':'집중 스카우트를 풀었습니다.'; }
function scHoldDomestic(tid,reg){
  if(!scRulesOn()||tid!==ME())return;
  const away=(G.scAway=G.scAway||{});
  (away[tid]=away[tid]||{})['pro:'+reg]=G.day;
  for(const id of G.pwatch||[]){
    const p=G.players[id];
    if(!p||p.team===tid||p.team==null||teamScoutReg(p.team)!==reg||p.scProHold?.[tid])continue;
    const r=scoutReportBase(p);
    (p.scProHold=p.scProHold||{})[tid]=r;
  }
}
function scProCanReport(p){
  if(p.team==null)return true;
  const reg=teamScoutReg(p.team);
  if(G.scAway?.[G.user]?.['pro:'+reg]==null)return true;
  return scClubScouts(G.user).some(s=>s.role==='pro'&&s.region===reg&&!scAdapting(s)&&(s.club==null||s.club===p.team));
}
function scgdWeek(){ if(G.unemp||WORLD_BUILD)return 0; G.pwatch=G.pwatch||[]; if(G.scgdFocus!=null&&!G.pwatch.includes(G.scgdFocus))G.scgdFocus=null;
  for(const id of G.pwatch){ const p=G.players[id]; if(!p||p.team===G.user||!scProCanReport(p))continue; if(p.scProHold)delete p.scProHold[G.user]; const O=p.proObs=p.proObs||{}; O[G.user]=Math.min(6,(O[G.user]||0)+(G.scgdFocus===id?2:1)); traitObserve(p,G.user,'scout'); }
  const g=scgdOf(); if(!g)return 0; const A=G.pwAuto=(G.pwAuto||[]).filter(id=>G.pwatch.includes(id)); const room=Math.min(2,5-A.length,30-G.pwatch.length); if(room<=0)return 0;
  const pick=scgdCands(g).slice(0,room); if(!pick.length)return 0; for(const p of pick){ G.pwatch.unshift(p.id); A.push(p.id); }
  mail('스카우트팀장','국내 관찰 명단에 선수를 올렸습니다',`${pick.map(p=>`${p.name}(${p.team==null?'FA':tshort(p.team)} · ${posLabel(p)} · ${p.age}세 · 연봉 ${money(p.sal||0)})`).join('\n')}\n\n스카우트 센터 목표(${scgGoalTxt(g)}${g.pool!=='all'?' · '+SCGD_POOL[g.pool]:''})에 맞는 선수라 매주 지켜보겠습니다. 지켜볼수록 잠재력 평가가 정확해집니다. 필요 없으면 관찰 명단에서 빼 주세요(스카우트가 올린 선수는 5명까지).`,{kind:'스카우트',acts:[{l:'스카우트 센터',a:'go',v:'staff:scouts'}]});
  return pick.length; }
