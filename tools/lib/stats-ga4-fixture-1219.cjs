/* 12-19 stats part 3: fake frontga4 files (all 37 data/*.json plus brief.md) in the real shapes, deterministic, for the vm probe and the browser check.
   Aggregates only (no ids). end = last day (YYYY-MM-DD), n = number of days. Sizes chosen so the statistical lines have enough samples. */
const DAY=86400e3;
function make(end,n){
  n=n||60; const e=Date.parse(end+'T00:00:00Z'), days=Array.from({length:n},(x,i)=>new Date(e-(n-1-i)*DAY).toISOString().slice(0,10));
  let s=7; const rnd=()=>{ s=(s*1103515245+12345)%2147483648; return s/2147483648; }, ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
  const au=days.map((d,i)=>200+i*3+ri(0,40)+(new Date(d).getUTCDay()===6?60:0));
  const daily=days.map((d,i)=>({date:d,active_users:au[i],new_users:Math.round(au[i]*0.42),sessions:au[i]*3,avg_engagement_sec_per_session:900+ri(0,600)}));
  const EV=[['session_start','게임 접속(세션 시작)','자동',1],['first_visit','첫 방문','자동',0.42],['title_view','첫 화면 봄','자동',0.95],['screen','화면 이동','자동',0.9],['team_pick','구단 선택','게임',0.62],['gm_created','단장 생성','게임',0.58],
    ['draft_begin','드래프트 시작','게임',0.3],['draft_done','드래프트 끝','게임',0.27],['season_open','시즌 개막','게임',0.34],['season_end','시즌 종료','게임',0.12],['advance','진행 버튼','게임',0.55],['trade_propose','트레이드 제안','게임',0.18],
    ['fa_negotiate','FA 협상','게임',0.15],['js_error','오류','게임',0.09],['gm_out','단장 해임','게임',0.02],['mail_action','메일 버튼','게임',0.33],['(other)','기타','기타',0.2]];
  const events=EV.map(x=>({event:x[0],label:x[1],kind:x[2],users:Math.round(9000*x[3]),event_count:Math.round(9000*x[3]*(x[0]==='screen'?40:3))}));
  const date_event=[]; days.forEach((d,i)=>EV.forEach(x=>{ const r=x[3]*(x[0]==='js_error'&&i>n-8?1.8:1); date_event.push({date:d,event:x[0],users:Math.round(au[i]*Math.min(1,r)),events:Math.round(au[i]*r*3)}); }));
  const cohort=[], cohort_funnel=[]; days.forEach((d,i)=>{ const c=Math.round(au[i]*0.42); for(let k=0;k<=Math.min(30,n-1-i);k++)cohort.push({cohort_date:d,day:k,users:k?Math.round(c*(0.32/Math.sqrt(k))*(i>n-20?1.25:1)):c});
    [['session_start',1],['title_view',0.96],['screen',0.9],['team_pick',0.63],['gm_created',0.59],['draft_begin',0.31],['draft_done',0.28],['season_open',0.33],['season_end',0.1],['js_error',0.08]].forEach(x=>cohort_funnel.push({cohort_date:d,event:x[0],users:Math.round(c*x[1])})); });
  const DEV=[['모바일','mobile',5600],['PC','desktop',3200],['태블릿','tablet',300],['(other)','(other)',12]], OS=[['Windows',3000],['Android',3400],['iOS',2300],['Macintosh',300],['Linux',60]];
  const SRC=[['fmkorea','에펨코리아',3600,0.71,0.32,0.30,0.12],['direct','주소 없음(직접·앱)',2600,0.66,0.40,0.42,0.09],['naver_cafe','네이버 카페',900,0.6,0.22,0.38,0.08],['google','구글',600,0.55,0.18,0.20,0.10],['naver','네이버',500,0.52,0.17,0.19,0.07],['dcinside','디시인사이드',300,0.5,0.2,0.21,0.09],['mlbpark','MLB파크',280,0.58,0.26,0.25,0.1],['youtube','유튜브',12,0.5,0.2,0.1,0.1]];
  const fun=(u,f)=>[['session_start',1],['title_view',0.96],['team_pick',f],['gm_created',f*0.94],['season_open',f*0.5],['js_error',0.09]].map(x=>[x[0],Math.round(u*x[1])]);
  const device_event=[], os_event=[], source_event=[], mode_event=[], browser_event=[], version_event=[];
  DEV.forEach(d=>fun(d[2],d[0]==='PC'?0.7:0.6).forEach(x=>device_event.push({device:d[0],event:x[0],users:x[1],events:x[1]*4})));
  OS.forEach(o=>fun(o[1],o[0]==='iOS'?0.55:0.65).forEach(x=>os_event.push({os:o[0],event:x[0],users:x[1]})));
  SRC.forEach(r=>fun(r[2],r[3]).forEach(x=>source_event.push({source:r[1],raw:r[0],event:x[0],users:x[1]})));
  [['take',0.6],['fd',0.4],['(not set)',0.05]].forEach(m=>['session_start','team_pick','gm_created','draft_begin','season_open'].forEach((ev,k)=>mode_event.push({mode:m[0],event:ev,users:Math.round(5000*m[1]*(1-k*0.15))})));
  [['Windows','Chrome',2500],['Windows','Edge',400],['Android','Chrome',1900],['Android','Samsung Internet',900],['Android','Android Webview',500],['iOS','Safari',1700],['iOS','Safari (in-app)',500],['Macintosh','Chrome',200]].forEach(b=>
    fun(b[2],/in-app|Webview/.test(b[1])?0.45:0.66).forEach(x=>browser_event.push({os:b[0],browser:b[1],event:x[0],users:x[1]})));
  const VERS=['0.9-1111aaa','0.9-2222bbb','0.9-3333ccc','0.9-4444ddd','(not set)'];
  VERS.forEach((v,k)=>[['session_start',800],['team_pick',500],['js_error',k===3?140:40],['season_open',240]].forEach(x=>version_event.push({ver:v,event:x[0],users:x[1]})));
  const segments=[].concat(SRC.map(r=>({dim:'유입',seg:r[1],users:r[2],sessions:r[2]*4,eng_sec:1500+r[2]%700})),OS.map(o=>({dim:'운영체제',seg:o[0],users:o[1],sessions:o[1]*4,eng_sec:1800})),DEV.map(d=>({dim:'기기',seg:d[0],users:d[2],sessions:d[2]*4,eng_sec:d[0]==='PC'?2600:1700})));
  const hourly=Array.from({length:24},(x,h)=>{ const w=h>=21&&h<=23?2.4:h>=18?1.6:h<7?0.4:1; return {hour:h,users:Math.round(900*w),sessions:Math.round(2700*w),eng_sec:1500,events:Math.round(90000*w)}; });
  const date_hour=[]; days.forEach((d,i)=>{ for(let h=0;h<24;h++)date_hour.push({date:d,hour:h,users:Math.round(au[i]/24*(h>=21&&h<=23?2.4:h<7?0.4:1))}); });
  const src_stats=SRC.map(r=>({site:r[0],site_ko:r[1],users:r[2],new_users:Math.round(r[2]*0.9),sessions:r[2]*4,engaged_pct:80,min_per_session:30+r[2]%13,spu:4.1,returning_pct:+(r[4]*100).toFixed(1),team_pct:+(r[3]*100).toFixed(1),gm_pct:+(r[3]*95).toFixed(1),season_pct:+(r[5]*100).toFixed(1),err_pct:+(r[6]*100).toFixed(1)}));
  const ref_posts=[{post:'fmkorea.com',site:'fmkorea',site_ko:'에펨코리아',users:3000,first_date:days[0]},{post:'cafe.naver.com/kbogm/123',site:'naver_cafe',site_ko:'네이버 카페',users:700,first_date:days[10]},{post:'mlbpark.donga.com/mp/b.php?b=kbotown&id=1',site:'mlbpark',site_ko:'MLB파크',users:250,first_date:days[20]}];
  const ref_daily=[]; days.slice(-14).forEach((d,i)=>ref_posts.forEach((p,k)=>ref_daily.push({post:p.post,date:d,users:Math.round(p.users/40*(1+((i+k)%4)/4))})));
  const stick=days.map((d,i)=>({date:d,dau:au[i],wau:au.slice(Math.max(0,i-6),i+1).reduce((a,b)=>a+b,0)*0.7|0,mau:au.slice(Math.max(0,i-29),i+1).reduce((a,b)=>a+b,0)*0.6|0}));
  const patches=[]; days.forEach((d,i)=>{ if(i%3===0)patches.push({date:d,title:'패치 '+(i+1)+': 트레이드 화면 정리'}); if(i===n-5)patches.push({date:d,title:'드래프트 순서 표시'}); });
  const gm_year=[]; ['1','2','3','4','5','(not set)'].forEach((y,k)=>['season_open','season_end','gm_out'].forEach(ev=>gm_year.push({gm_year:y,event:ev,users:Math.round((ev==='gm_out'?60:ev==='season_end'?900:1500)/(k+1))})));
  const files={meta:[{updated_at:end+'T11:57+09:00',start:days[0],end,property:'0',realtime_users:17}],summary:[{active_users:4321,new_users:4000,sessions:9000,avg_engagement_sec_per_session:1200,event_count:1,bounce_rate_pct:19.5}],
    daily,events,cohort,devices:DEV.map(d=>({device:d[0],raw:d[1],users:d[2]})),cities:[['서울','Seoul',3000],['부산','Busan',800],['인천','Incheon',600]].map(c=>({city:c[0],raw:c[1],users:c[2]})),date_event,device_event,source_event,
    segments,hourly,date_hour,realtime:Array.from({length:30},(x,i)=>({minutes_ago:29-i,users:10+i%5})),cohort_funnel,browser_event,patches,
    errors:[{msg:'stop',src:'promise',users:300,events:900},{msg:"Uncaught TypeError: Cannot read properties of undefined (reading '0')",src:'ui.93b5b1ac770d.js:173',users:66,events:717},{msg:'Uncaught ReferenceError: pri is not defined',src:'ui.aa88e5600fad.js:43',users:40,events:120}],
    version_event,gm_year,mode_event,notes:[],ref_posts,ref_daily,src_stats,
    landing:[{page:'/',sessions:20000,users:6000},{page:'/?utm_source=naver_cafe&utm_medium=notice',sessions:900,users:300},{page:'(not set)',sessions:400,users:200}],
    landing_tags:[{tag:'꼬리표 없음',sessions:20000,users:6000},{tag:'utm_source=naver_cafe',sessions:900,users:300},{tag:'fbclid(페이스북·인스타그램·스레드 앱)',sessions:200,users:90}],
    daily_newret:days.map((d,i)=>({date:d,new:Math.round(au[i]*0.42),returning:au[i]-Math.round(au[i]*0.42)})),stickiness:stick,
    kpi_targets:[['dau','하루 방문자(명)'],['new','하루 신규 방문자(명)'],['ret_share','재방문자 비중(%)'],['stick','고착도 DAU/MAU(%)'],['d1','다음날 재방문율(%)'],['d7','7일째 재방문율(%)'],['team','첫 방문자 구단 선택률(%)'],['season','첫 방문자 시즌 개막률(%)'],['err','오류 겪은 비율(%, 낮을수록 좋음)'],['eng','세션당 플레이 시간(분)'],['spu','1인당 하루 세션(회)']].map(x=>({kpi:x[0],label:x[1],target:null})),
    os_event,entry_event:[],entry1_event:[],app_event:[],entryref_event:[],feature_use:[],visit_n:[]};
  const out={}; Object.keys(files).forEach(k=>{ out['data/'+k+'.json']=files[k]; });
  out['brief.md']='# 요약\n\n## 한 줄 요약\n지금까지 4,321명이 다녀갔습니다.\n\n## 지표\n- 누적 방문자: 4,321명\n\n## 핵심 발견 (중요한 순, 2개)\n\n1. [문제] [진입] **첫 화면 이탈이 큽니다**\n   첫 화면만 보고 나간 사람이 많습니다.\n   - 할 일: 첫 화면 안내를 줄입니다.\n2. [좋음] [재방문] **다음날 재방문이 늘었습니다**\n   최근 2주 묶음이 좋아졌습니다.\n\n## 표\n';
  return out;
}
module.exports={make};
