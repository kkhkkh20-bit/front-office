/* Stats dashboard client (owner 12-18: '제대로 된 통계 관리 프로그램', own address /stats). Served by worker/stats/page.js as /stats/app.js.
   Plain ES5-style browser code inside String.raw: never use a backtick or a dollar-brace in it (tools/test/play-insight.test.cjs checks).
   The admin key is kept only in this browser's localStorage and sent only in the Authorization header (never in a URL).
   12-18 part 2 (owner '보기 좋게 + GA4와 한 곳으로'): own SVG charts with hover/tap tooltips (lines with the previous period dashed,
   sorted bars with top N + 기타, funnel with drop-off, cohort curves, KPI sparklines), light/dark theme, and a GA4 menu that reads the
   public hourly summary of the owner's frontga4 page (GitHub Pages, CORS *) straight from the browser: no GA4 key here or in the worker.
   If GA4 cannot be read only its cards say so; everything else keeps working. */
export const CLIENT_JS = String.raw`(function(){
'use strict';
var KEY='fo-stats-key', GAMEKEY='fo-cup-admin', THEME='fo-stats-theme', GA_BASE='https://kkhkkh20-bit.github.io/frontga4/', MIN_N=30;
var S={key:'', days:7, ver:'', d:null, st:'', err:'', page:'overview', dim:'dev', sort:{}, utm:{s:'naver_cafe', m:'notice', c:''}, msg:'', ask:'', theme:'auto', ga:{st:'idle'}, escr:'', fix:-1, fixMsg:''};
var MENU=[['overview','개요'],['ga4','GA4 방문'],['src','유입'],['funnel','퍼널·이탈'],['feat','기능 사용'],['ret','복귀'],['env','기기'],['err','오류'],['ver','버전 비교'],['exp','내보내기·AI'],['utm','UTM 링크 만들기']];
var STEP={title:'첫 화면',team_pick:'구단 고름',gm_created:'단장 만듦',guide:'안내 시작',adv1:'첫 진행',mail1:'첫 메일 처리',recruit1:'첫 영입 시도',season_open:'첫 개막',game1:'첫 경기',guide_done:'안내 끝',season_end:'첫 시즌 끝',gm_out:'단장 물러남'};
var FEAT={trade_offer:'트레이드 제안',trade_done:'트레이드 성사',fa_talk:'FA 협상',fa_sign:'FA·외국인 계약',draft:'드래프트',gameplan:'게임 플랜',lineup:'라인업 수정',train:'훈련 지시',editor:'편집기',hub_get:'로스터 받기',hub_put:'로스터 올리기',ladder:'래더',hs:'고교 감독 모드',deleg:'위임 설정',owner:'구단주 요청',facility:'시설',scout:'스카우트 배치',mail:'메일 버튼',role:'역할 지정',manager:'감독 건의·인사',media:'인터뷰·언론',overseas:'해외 연수',posconv:'포지션 전향'};
var SCR={title:'타이틀',home:'홈',inbox:'소식함',roster:'선수단',trade:'트레이드',transfer:'이적 시장',league:'리그',staff:'스태프',cal:'일정',me:'단장실',club:'구단',scout:'스카우트',train:'훈련',overseas:'해외',draft:'드래프트',game:'경기',settings:'설정'};
var USRC={naver_cafe:'네이버 카페',youtube:'유튜브',dc:'디시인사이드',fmkorea:'에펨코리아',ruliweb:'루리웹',arca:'아카라이브',inven:'인벤',theqoo:'더쿠',clien:'클리앙',community:'기타 커뮤니티',naver:'네이버',blog:'블로그',google:'구글',kakao:'카카오톡',daum:'다음',x:'X(트위터)',twitter:'트위터',instagram:'인스타그램',facebook:'페이스북',threads:'스레드',discord:'디스코드',tiktok:'틱톡',band:'밴드',sns:'기타 SNS',email:'이메일',cafe:'카페',etc:'기타'};
var UMED={notice:'공지',post:'글',comment:'댓글',video:'영상',description:'영상 설명',shorts:'쇼츠',banner:'배너',profile:'프로필',chat:'채팅방',share:'공유',social:'소셜',referral:'소개',email:'이메일',cpc:'광고',etc:'기타'};
var WK={device_days:'활동 기기·일',sessions:'세션',new_devices:'새 기기',adv1_rate:'새 기기 첫 진행 도달률',error_day_rate:'오류 겪은 날 비율',play_s_per_day:'기기·일당 플레이'};
var HR={'0_5':'0~6시','6_11':'6~12시','12_17':'12~18시','18_23':'18~24시',x:'모름'}, WD=[['mon','월'],['tue','화'],['wed','수'],['thu','목'],['fri','금'],['sat','토'],['sun','일']];
var LBL={day:'날짜',devices:'기기',sessions:'세션',session_ends:'끝난 세션',errors:'오류',writes:'쓰기',refused_batches:'거절 묶음',sample_pct:'표본 %',ver:'버전',first_day:'처음',last_day:'마지막',
 step:'단계',first_session_devices:'첫 세션에',rate:'비율',screen:'화면',ended:'끝남',returned:'돌아옴',stopped:'멈춤',share:'비율',last_dwell_s:'마지막 머문 시간',avg_dwell_s:'평균 머문 시간',stuck:'오래 머문 뒤 떠남',
 stage:'게임 연차',views:'방문',under_10s:'10초 미만',s10_60:'10초~1분',m1_5:'1~5분',m5_30:'5~30분',over_30m:'30분 이상',tab:'탭',first_devices:'처음 쓴 기기',revisit_devices:'다시 온 기기',revisit_rate:'재방문율',
 feature:'기능',uses:'횟수',sessions_used:'쓴 세션',uses_per_session:'세션당',reuse_devices:'다시 쓴 기기',reuse_rate:'다시 쓴 비율',device_days_with:'써 본 기기·일',device_days_share:'써 본 비율',
 days_used:'쓴 기기·일',days_not:'안 쓴 기기·일',ret1_used:'다음 날 복귀(씀)',ret1_not:'다음 날 복귀(안 씀)',ret7_used:'7일 복귀(씀)',ret7_not:'7일 복귀(안 씀)',play_s_used:'플레이(씀)',play_s_not:'플레이(안 씀)',year_used:'연차(씀)',year_not:'연차(안 씀)',
 dimension:'구분',value:'값',device_days:'기기·일',cohort_week:'처음 온 주',first_ver:'처음 버전',r1:'1일 복귀',r3:'3일',r7:'7일 복귀',r14:'14일',r30:'30일 복귀',n1:'1일 분모',n3:'3일 분모',n7:'7일 분모',n14:'14일 분모',n30:'30일 분모',
 b1:'1일 분모',b3:'3일 분모',b7:'7일 분모',b14:'14일 분모',b30:'30일 분모',path:'경로',trail:'끝 직전 3개',bucket:'걸린 시간',avg_s:'평균',group:'오류 묶음',message:'메시지',location:'위치',count:'횟수',ended_after:'뒤 종료',ended_after_rate:'뒤 종료율',
 top_screen:'주 화면',versions:'버전',new_this_week:'이번 주 새',new_in_latest:'최신 새',before:'직전 행동',mail_kind:'메일',act:'버튼',clicks:'클릭',result:'결과',new_devices:'새 기기',funnel_title:'첫 화면',funnel_gm_created:'단장 만듦',funnel_adv1:'첫 진행',
 funnel_season_open:'첫 개막',adv1_rate:'첫 진행률',season_open_rate:'개막 도달률',first_end_screen:'첫 세션 끝 화면',first_end_share:'그 비율',first_session_s:'첫 세션 길이',r1_base:'1일 분모',r7_base:'7일 분모',r30_base:'30일 분모',
 play_s_per_day:'기기·일당 플레이',year_avg:'평균 연차',error_day_rate:'오류 겪은 날',source:'경로',sessions_new:'첫 방문',sessions_return:'재방문',return_share:'재방문 비율',hour:'시간대',weekday:'요일',domain:'도메인',
 utm_source:'출처',utm_medium:'매체',utm_campaign:'캠페인',reach_gm_created:'단장 만듦',reach_adv1:'첫 진행',reach_season_open:'첫 개막',metric:'지표',this_week:'이번 주',last_week:'지난주',change:'변화',z:'z',significant:'뚜렷함',
 errors_per_100:'세션 100당 오류',adv1:'첫 진행',new_error_groups:'새 오류 묶음',new_error_devices:'새 오류 기기',spike:'급증'};
var PCT=/^(s_.+|f_.+|r\d+|rate|share|.*_rate|.*_share|ret\d+_(used|not))$/, SEC=/(_s|_s_used|_s_not|_s_per_day)$/;

function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function num(n){ return n==null||n===''?'-':(+n).toLocaleString('ko-KR'); }
function pct(x){ return x==null?'-':(Math.round(x*1000)/10)+'%'; }
function secs(s){ if(s==null)return '-'; s=Math.round(s); if(s<60)return s+'초'; if(s<3600)return Math.floor(s/60)+'분'+(s%60?' '+s%60+'초':''); return Math.floor(s/3600)+'시간 '+Math.round(s%3600/60)+'분'; }
function secShort(s){ s=Math.round(s||0); return s<60?s+'초':s<3600?Math.round(s/60)+'분':(Math.round(s/360)/10)+'시간'; }
function labs(){ return (S.d&&S.d.seg_labels)||{dims:{}}; }
function segVal(dim,v){ var L=labs()[dim]; return L&&L[v]!=null?L[v]:v; }
function scr(id){ var s=String(id==null?'':id), p=s.split(':'); return SCR[s]||(SCR[p[0]]?SCR[p[0]]+(p[1]?' › '+p[1]:''):s); }
function untok(t){ return String(t==null?'':t).replace(/\[\[(scr|feat):([^\]]+)\]\]/g,function(m,k,v){ return k==='feat'?(FEAT[v]||v):scr(v); }); }
function md(d){ return String(d||'').slice(5).replace('-','.'); }
function cell(k,v,row){
  if(v==null||v==='')return '-';
  if(k==='change'&&row&&row.metric){ if(/rate$/.test(row.metric))return (v>0?'+':'')+(Math.round(v*1000)/10)+'%p'; return (v>0?'+':'')+Math.round(v*100)+'%'; }
  if(k==='this_week'||k==='last_week'){ if(row&&/rate$/.test(row.metric))return pct(v); if(row&&row.metric==='play_s_per_day')return secs(v); }
  if(PCT.test(k)&&typeof v==='number')return pct(v);
  if(SEC.test(k)&&typeof v==='number')return secs(v);
  if(k==='step')return STEP[v]||v; if(k==='feature')return FEAT[v]||v;
  if(k==='screen'||k==='top_screen'||k==='first_end_screen'||k==='tab')return esc(scr(v));
  if(k==='source')return esc(segVal('src',v)); if(k==='hour')return HR[v]||v; if(k==='weekday'){ for(var i=0;i<WD.length;i++)if(WD[i][0]===v)return WD[i][1]; return v; }
  if(k==='metric')return WK[v]||v; if(k==='utm_source')return USRC[v]||esc(v); if(k==='utm_medium')return UMED[v]||esc(v);
  if(k==='value'&&row&&row.dimension)return esc(segVal(row.dimension,v)); if(k==='dimension')return esc((labs().dims||{})[v]||v);
  if(k==='significant'||k==='spike'||k==='new_this_week'||k==='new_in_latest'||k==='stuck')return v?'예':'';
  if(typeof v==='number')return num(v);
  return esc(v);
}
/* sortable table: id keeps the sort; cols default to the keys of the first row */
function table(id,rows,cols,opt){
  opt=opt||{}; rows=rows||[]; if(!rows.length)return empty();
  cols=cols||Object.keys(rows[0]); var s=S.sort[id], R=rows.slice();
  if(s)R.sort(function(a,b){ var x=a[s.k], y=b[s.k]; if(x==null&&y==null)return 0; if(x==null)return 1; if(y==null)return -1; var c=typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'ko'); return s.dir*c; });
  if(opt.max)R=R.slice(0,opt.max);
  var h='<div class="tw"><table><thead><tr>'+cols.map(function(k){ var on=s&&s.k===k; return '<th><button data-a="sort" data-t="'+id+'" data-k="'+k+'" class="'+(on?'on':'')+'" aria-sort="'+(on?(s.dir>0?'ascending':'descending'):'none')+'">'+esc(LBL[k]||k)+(on?(s.dir>0?' ▲':' ▼'):'')+'</button></th>'; }).join('')+'</tr></thead><tbody>';
  h+=R.map(function(r){ return '<tr>'+cols.map(function(k){ var v=r[k]; return '<td class="'+(typeof v==='number'?'n':'')+'">'+cell(k,v,r)+'</td>'; }).join('')+'</tr>'; }).join('');
  return h+'</tbody></table></div>';
}

/* ---------- charts (own SVG) ---------- */
var CH={}, chN=0;
function empty(t){ return '<div class="empty" role="status"><b>아직 모인 기록이 없습니다</b><span>'+esc(t||'기간을 늘리거나 버전 필터를 풀어 보세요.')+'</span></div>'; }
function small(n,always){ return n!=null&&n<MIN_N||always?'<em class="sm" title="분모가 '+MIN_N+' 미만이라 우연으로 크게 흔들릴 수 있습니다">표본 적음</em>':''; }
function hlp(t){ return '<details class="hlp"><summary aria-label="도움말" title="도움말">?</summary><div class="hlpb">'+t+'</div></details>'; }
function niceStep(x){ if(!(x>0))return 1; var e=Math.pow(10,Math.floor(Math.log(x)/Math.LN10)), f=x/e; return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e; }
/* line chart. series [{label, c:'s1'..'s5'|'pv', pts:[number|null], dash}] ; o {fmt, tick, unit, max, tipX, h, title, empty} */
function lineChart(xs,series,o){
  o=o||{}; var all=[]; series.forEach(function(s){ s.pts.forEach(function(v){ if(v!=null)all.push(v); }); });
  if(!xs.length||!all.length||all.every(function(v){ return v===0; }))return empty(o.empty);
  var W=o.w||(innerWidth<820?380:640),H=o.h||(W<500?190:200),L=48,R=14,T=12,B=24, mx=o.max||Math.max.apply(null,all), st=niceStep(mx/4), top=o.max||st*Math.ceil(mx/st), fmt=o.fmt||num, tk=o.tick||fmt, n=xs.length;
  if(!o.fmt&&st<1&&all.every(function(v){ return v===Math.round(v); })){ st=1; top=Math.max(1,Math.ceil(mx)); } /* counts: whole-number ticks */
  if(!(top>0))top=1;
  var X=function(i){ return L+(n>1?i*(W-L-R)/(n-1):(W-L-R)/2); }, Y=function(v){ return T+(H-T-B)*(1-v/top); }, id='c'+(++chN);
  CH[id]={X:X,Y:Y,n:n,W:W,L:L,R:R,xs:o.tipX||xs,series:series,fmt:fmt,sfx:o.sfx!=null?o.sfx:!o.fmt&&o.unit&&o.unit.length<=3?o.unit.replace('명·대',''):''};
  var g='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.title||'추이')+'">';
  for(var t=0;t<=top+1e-9;t+=o.max?top/4:st){ var y=Y(t); g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y.toFixed(1)+'" y2="'+y.toFixed(1)+'" class="grid'+(t===0?' base':'')+'"/><text x="'+(L-6)+'" y="'+(y+4).toFixed(1)+'" class="ax" text-anchor="end">'+esc(tk(t))+'</text>'; }
  var lab=n<=8?xs.map(function(x,i){ return i; }):[0,1,2,3,4,5].map(function(k){ return Math.round(k*(n-1)/5); });
  lab.forEach(function(i,j){ if(j&&i===lab[j-1])return; g+='<text x="'+X(i).toFixed(1)+'" y="'+(H-6)+'" class="ax" text-anchor="'+(n>1&&i===0?'start':n>1&&i===n-1?'end':'middle')+'">'+esc(xs[i])+'</text>'; });
  series.forEach(function(s){ var d='', pen=false; s.pts.forEach(function(v,i){ if(v==null){ pen=false; return; } d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)+' '; pen=true; });
    g+='<path d="'+d+'" class="ln '+(s.c||'s1')+(s.dash?' dash':'')+'"/>'; if(n<=12||s.pts.filter(function(v){ return v!=null; }).length===1)s.pts.forEach(function(v,i){ if(v!=null)g+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(v).toFixed(1)+'" r="3.5" class="pt '+(s.c||'s1')+'"/>'; }); });
  g+='<line class="hv" x1="0" x2="0" y1="'+T+'" y2="'+(H-B)+'" style="opacity:0"/>'+series.map(function(s,k){ return '<circle class="hd '+(s.c||'s1')+'" r="5" cx="-20" cy="-20" data-k="'+k+'"/>'; }).join('')+'</svg>';
  return '<div class="cw" data-ch="'+id+'">'+g+'</div><div class="lg">'+(o.unit?'<span class="un">단위: '+esc(o.unit)+'</span>':'')+(series.length>1||o.legend?series.map(function(s){ return '<span class="k '+(s.c||'s1')+(s.dash?' dash':'')+'">'+esc(s.label)+'</span>'; }).join(''):'')+'</div>';
}
function tipEl(){ var t=document.getElementById('tip'); if(!t){ t=document.createElement('div'); t.id='tip'; t.className='tip'; t.setAttribute('role','tooltip'); document.body.appendChild(t); } return t; }
function hideTip(){ var t=document.getElementById('tip'); if(t)t.style.display='none'; var h=document.querySelectorAll('.cw .hv'); for(var i=0;i<h.length;i++)h[i].style.opacity=0; }
function hover(ev){
  var w=ev.target&&ev.target.closest&&ev.target.closest('.cw'), c=w&&CH[w.dataset.ch]; if(!c){ hideTip(); return; }
  var svg=w.querySelector('svg'), r=svg.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width*c.W, i=c.n>1?Math.round((x-c.L)/((c.W-c.L-c.R)/(c.n-1))):0; i=Math.max(0,Math.min(c.n-1,i));
  var X=c.X(i), hv=svg.querySelector('.hv'); hv.setAttribute('x1',X); hv.setAttribute('x2',X); hv.style.opacity=1;
  var rows=[]; c.series.forEach(function(s,k){ var v=s.pts[i], d=svg.querySelector('.hd[data-k="'+k+'"]'); if(d){ d.setAttribute('cx',v==null?-20:X); d.setAttribute('cy',v==null?-20:c.Y(v)); }
    rows.push('<div><i class="sw '+(s.c||'s1')+(s.dash?' dash':'')+'"></i>'+esc(s.label)+'<b>'+(v==null?'-':esc(c.fmt(v)+c.sfx))+'</b></div>'); });
  var t=tipEl(); t.innerHTML='<div class="th">'+esc(c.xs[i])+'</div>'+rows.join(''); t.style.display='block';
  var tw=t.offsetWidth, th=t.offsetHeight, px=ev.clientX+14, py=ev.clientY-th-10; if(px+tw>innerWidth-6)px=ev.clientX-tw-14; if(px<6)px=6; if(py<6)py=ev.clientY+16; if(py+th>innerHeight-6)py=innerHeight-th-6;
  t.style.left=px+'px'; t.style.top=py+'px';
}
/* sorted horizontal bars: items [{label, v, n?, a?, d?}] ; o {fmt(x), top, other:'sum'|'max'|false, sorted, base} */
function hbars(items,o){
  o=o||{}; var L=items.filter(function(x){ return x.v!=null; }); if(!L.length||L.every(function(x){ return !x.v; }))return empty(o.empty);
  if(o.sort!==false)L=L.slice().sort(function(a,b){ return b.v-a.v; });
  var top=o.top||8, fmt=o.fmt||function(x){ return num(x.v); };
  if(L.length>top+1&&o.other!==false){ var rest=L.slice(top); L=L.slice(0,top);
    if(o.other==='max')L.push({label:'기타 '+rest.length+'개',v:rest[0].v,oth:1,txt:'각 '+(o.fmtV?o.fmtV(rest[0].v):num(rest[0].v))+' 이하'});
    else L.push({label:'기타 '+rest.length+'개',v:rest.reduce(function(s,x){ return s+x.v; },0),oth:1}); }
  var mx=o.max||Math.max.apply(null,L.map(function(x){ return x.v; }))||1;
  return '<div class="bars">'+L.map(function(x){ var w=Math.max(x.v>0?1:0,Math.min(100,x.v/mx*100)), tx=x.txt||fmt(x), at=x.a?' data-a="'+x.a+'" data-v="'+esc(x.d)+'" tabindex="0" role="button"':'';
    return '<div class="bar'+(x.oth?' oth':'')+(x.on?' on':'')+'"'+at+' title="'+esc(x.label+': '+tx)+'"><span class="bl">'+esc(x.label)+(x.n!=null?small(x.n):'')+'</span><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="100" height="10" rx="2" class="bg"/><rect x="0" y="0" width="'+w.toFixed(2)+'" height="10" rx="2" class="fg"/></svg><span class="bv">'+esc(tx)+'</span></div>'; }).join('')+'</div>';
}
/* funnel: rows [{label, n}] in order; bar = share of the first step, between steps the drop-off */
function funnel(rows){
  rows=rows.filter(function(r){ return r.n!=null; }); if(!rows.length||!rows[0].n)return empty('새 기기가 첫 화면에 온 기록이 아직 없습니다.');
  var f=rows[0].n, big=-1, bi=-1; rows.forEach(function(r,i){ if(i&&rows[i-1].n>0){ var d=1-r.n/rows[i-1].n; if(d>big){ big=d; bi=i; } } });
  return (f<MIN_N?'<p class="note">'+small(f,1)+' 첫 단계 '+num(f)+'대: 비율이 크게 흔들릴 수 있습니다.</p>':'')+'<ol class="fun">'+rows.map(function(r,i){ var w=Math.max(r.n>0?1:0,r.n/f*100), drop='';
    if(i){ var p=rows[i-1].n, d=p>0?1-r.n/p:null; drop='<li class="drop'+(i===bi&&big>0?' big':'')+'" aria-label="이탈">'+(d==null?'-':'↓ 이탈 '+pct(d)+' ('+num(Math.max(0,p-r.n))+'대)')+(i===bi&&big>0?' <em class="tag">가장 큰 이탈</em>':'')+'</li>'; }
    return drop+'<li class="fs" title="'+esc(r.label+': '+num(r.n)+'대 · 첫 단계의 '+pct(r.n/f))+'"><span class="bl">'+esc(r.label)+'</span><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="100" height="10" rx="2" class="bg"/><rect x="0" y="0" width="'+w.toFixed(2)+'" height="10" rx="2" class="fg"/></svg><span class="bv">'+num(r.n)+'대 · '+pct(r.n/f)+'</span></li>'; }).join('')+'</ol>';
}
/* sparkline of the last 30 days; the window (last w points) is shaded */
function spark(vals,w,lab,fmt){
  var P=(vals||[]).map(function(v){ return v==null?null:+v; }), ok=P.filter(function(v){ return v!=null; }); if(ok.length<2)return '';
  var W=100,H=24,mx=Math.max.apply(null,ok), mn=Math.min.apply(null,ok), rg=mx-mn||1, n=P.length, X=function(i){ return i*(W-4)/(n-1)+2; }, Y=function(v){ return H-3-(v-mn)/rg*(H-6); }, d='', pen=false;
  P.forEach(function(v,i){ if(v==null){ pen=false; return; } d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)+' '; pen=true; });
  var b=w&&w<n?'<rect x="'+X(n-w).toFixed(1)+'" y="0" width="'+(W-X(n-w)).toFixed(1)+'" height="'+H+'" class="band"/>':'', last=P[n-1];
  return '<svg class="spk" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="'+esc(lab+' 최근 30일: '+(fmt||num)(mn)+'~'+(fmt||num)(mx))+'">'+b+'<path d="'+d+'"/>'+(last!=null?'<circle cx="'+X(n-1).toFixed(1)+'" cy="'+Y(last).toFixed(1)+'" r="2"/>':'')+'</svg>';
}
function card(title,body,extra,cls){ return '<section class="card'+(cls?' '+cls:'')+'"><header><h3>'+esc(title)+'</h3>'+(extra||'')+'</header>'+body+'</section>'; }
function T(k){ return (S.d&&S.d.tables&&S.d.tables[k])||[]; }
function ser(){ return (S.d&&S.d.kpi_series)||[]; }
function serP(){ return (S.d&&S.d.kpi_series_prev)||[]; }
/* 30-day trend with the previous 30 days dashed */
function trend(k,label,c,o){ var s=ser(), p=serP(), xs=s.map(function(r){ return md(r.day); });
  var L=[{label:label+' (최근 30일)',c:c||'s1',pts:s.map(function(r){ return r[k]; })}]; if(p.length===s.length&&p.some(function(r){ return r[k]; }))L.unshift({label:'그 전 30일',c:'pv',dash:1,pts:p.map(function(r){ return r[k]; })});
  return lineChart(xs,L,Object.assign({legend:1,tipX:s.map(function(r,i){ return md(r.day)+(p[i]?' (그 전 '+md(p[i].day)+')':''); })},o||{})); }

/* ---------- pages ---------- */
function delta(cur,prev,kind,bad){
  if(cur==null||prev==null)return '<span class="dl">비교 없음</span>';
  var d, txt;
  if(kind==='rate'){ d=cur-prev; txt=(d>0?'+':'')+(Math.round(d*1000)/10)+'%p'; }
  else { if(!prev)return cur?'<span class="dl">새로 생김</span>':'<span class="dl">변화 없음</span>'; d=cur/prev-1; txt=(d>0?'+':'')+Math.round(d*100)+'%'; }
  var flat=Math.abs(d)<(kind==='rate'?0.005:0.03), good=bad?d<0:d>0, cls=flat?'':good?'up':'dn';
  return '<span class="dl '+cls+'">'+(flat?'– ':d>0?'▲ ':'▼ ')+txt+(flat?' 비슷':good?' 좋아짐':' 나빠짐')+'</span>';
}
function kpis(){
  var K=S.d.kpi||[], WN={today:'오늘',d7:'최근 7일',d30:'최근 30일'}, PV={today:'어제 대비',d7:'이전 7일 대비',d30:'이전 30일 대비'}, s=ser();
  var M=[['active','활성 기기',num,'n',0,'active'],['new_devices','신규 기기',num,'n',0,'new_devices'],['r1','1일 복귀율',pct,'rate',0,''],['r7','7일 복귀율',pct,'rate',0,''],['play_s','평균 플레이(기기·일)',secs,'n',0,'play_s'],['err_days','오류 겪은 기기·일',num,'n',1,'err_days']];
  return '<div class="kpi">'+K.map(function(w){ return '<div class="kw"><div class="kh"><b>'+WN[w.win]+'</b><span class="muted">'+esc(w.from===w.to?w.to:w.from+' ~ '+w.to)+' · '+PV[w.win]+'</span></div><div class="kr">'+M.map(function(m){
    var lab=m[0]==='active'&&w.win!=='today'?'하루 평균 활성':m[1], base=m[3]==='rate'?w.cur[m[0]+'_n']:null;
    var sp=m[5]?spark(s.map(function(r){ return r[m[5]]; }),w.days,lab,m[2]):'<span class="kn">분모 '+num(base)+'대'+small(base)+'</span>';
    return '<div class="kc"><span class="kl">'+lab+'</span><span class="kv">'+m[2](w.cur[m[0]])+'</span>'+delta(w.cur[m[0]],w.prev[m[0]],m[3],m[4])+sp+'</div>'; }).join('')+'</div></div>'; }).join('')+'</div>';
}
function insights(max){
  var L=(S.d.insights||[]).slice(0,max||99);
  if(!L.length)return '<p class="muted">이번 주에는 표본이 충분하면서 차이가 뚜렷한 항목이 없습니다.</p>';
  var go={src:'src',chg:'ver',err:'err',eff:'feat',flow:'funnel'};
  return '<ol class="ins">'+L.map(function(x){ var g=String(x.go||''), p=g.indexOf('env:')===0?'env':go[g]||'overview', dim=g.indexOf('env:')===0?g.slice(4):'';
    return '<li class="lv-'+esc(x.level)+'"><span>'+esc(untok(x.text))+'</span>'+(x.small?' '+small(0,1):'')+' <button class="lnk" data-a="go" data-v="'+p+'" data-d="'+esc(dim)+'">자세히</button></li>'; }).join('')+'</ol>';
}
function srcBars(){ var R=T('segments').filter(function(r){ return r.dimension==='src'&&r.value!=='old'; });
  return hbars(R.map(function(r){ return {label:segVal('src',r.value),v:r.new_devices||0}; }),{fmt:function(x){ return num(x.v)+'대'; },top:7}); }
function funnelChart(){ return funnel(T('funnel').map(function(r){ return {label:STEP[r.step]||r.step,n:r.devices}; })); }
function stopBars(top){ var R=T('stops'), tot=R.reduce(function(s,r){ return s+(r.stopped||0); },0);
  return hbars(R.map(function(r){ return {label:scr(r.screen),v:r.stopped||0}; }),{top:top||7,fmt:function(x){ return num(x.v)+'번 · '+pct(tot?x.v/tot:null); }}); }
function visitors(){
  var G=S.ga, t=(S.d.kpi||[])[0]||{cur:{}}, w=(S.d.kpi||[])[1]||{cur:{}}, ga;
  if(G.st==='ok'){ var td=gaToday(), sm=(G.summary||[])[0]||{};
    ga='<div class="vt"><span class="kl">GA4 방문자</span><span class="kv">오늘 '+num(td&&td.active_users)+'명</span><span class="muted">누적 '+num(sm.active_users)+'명'+(gaMeta().realtime_users!=null?' · 최근 30분 '+num(gaMeta().realtime_users)+'명':'')+'</span><span class="dl">'+esc(gaWhen())+'</span></div>'; }
  else ga='<div class="vt"><span class="kl">GA4 방문자</span><span class="kv '+(G.st==='err'?'bad':'muted')+'">'+(G.st==='err'?'불러오지 못함':'불러오는 중')+'</span>'+(G.st==='err'?'<button class="lnk" data-a="gaRetry">다시 시도</button>':'')+'</div>';
  var gm='<div class="vt"><span class="kl">게임 내 활성 기기</span><span class="kv">오늘 '+num(t.cur.active)+'대</span><span class="muted">최근 7일 하루 평균 '+num(w.cur.active)+'대</span><span class="dl">플레이 기록을 켠 기기</span></div>';
  return '<section class="card vis"><header><h3>방문자 한눈에</h3>'+hlp('<p><b>GA4 방문자</b>는 사이트를 연 사람(기기·브라우저) 수입니다. 첫 화면만 보고 나간 방문도 셉니다. 대표님의 GA4 대시보드가 매시간 만드는 공개 요약을 이 브라우저가 직접 읽습니다.</p><p><b>게임 내 활성 기기</b>는 익명 플레이 기록을 켠 기기 중 그날 게임을 연 기기 수입니다. 기록을 끈 기기, 광고 차단·추적 방지로 막힌 기기는 빠지고 표본 비율로 보정합니다.</p><p>그래서 GA4 숫자가 보통 더 큽니다. 두 숫자의 차이보다 각각의 추이를 보세요.</p>')+'<button class="lnk" data-a="go" data-v="ga4">GA4 자세히</button></header><div class="g2 vg">'+ga+gm+'</div></section>';
}
function pageOverview(){
  var stops=T('stops');
  var ne=T('errors').filter(function(e){ return e.new_this_week||e.new_in_latest; }).slice(0,5); if(!ne.length)ne=T('errors').slice(0,5);
  return visitors()+kpis()+'<div class="g3">'+
    card('이번 주 인사이트',insights(6),'<button class="btn" data-a="go" data-v="exp">AI에 물어보기</button>','span2')+
    card('최근 30일 하루 활성 기기',trend('active','활성 기기','s1',{unit:'대',title:'하루 활성 기기',w:innerWidth<820?380:420}))+
    card('유입 경로(새 기기)',srcBars(),'<button class="lnk" data-a="go" data-v="src">자세히</button>')+
    card('시작 퍼널',funnelChart(),'<button class="lnk" data-a="go" data-v="funnel">자세히</button>')+
    card('가장 많이 멈춘 화면',stopBars(5)+
      '<h4>새 오류</h4>'+(ne.length?'<ol class="el">'+ne.map(function(e){ return '<li><b>'+esc(e.message)+'</b> <span class="muted">'+esc(scr(e.top_screen))+' · '+num(e.count)+'번 · 기기 '+num(e.devices)+'</span></li>'; }).join('')+'</ol>':'<p class="muted">없습니다.</p>'),'<button class="lnk" data-a="go" data-v="err">자세히</button>')+
    '</div>';
}
function segParts(dim){
  var f=function(k){ return T(k).filter(function(r){ return r.dimension===dim; }); };
  var steps=['title','team_pick','gm_created','adv1','season_open'], vals=f('segments').map(function(r){ return r.value; });
  var fun=vals.map(function(v){ var o={value:v,dimension:dim}; steps.forEach(function(s){ var x=f('segment_funnel').filter(function(r){ return r.value===v&&r.step===s; })[0]; o['s_'+s]=x?x.rate:null; }); return o; });
  steps.forEach(function(s){ LBL['s_'+s]=STEP[s]; });
  var kf=['trade_offer','fa_talk','draft','gameplan','train','deleg','scout','hub_get'], feat=vals.map(function(v){ var o={value:v,dimension:dim}; kf.forEach(function(k){ var x=f('segment_features').filter(function(r){ return r.value===v&&r.feature===k; })[0]; o['f_'+k]=x?x.share:null; LBL['f_'+k]=FEAT[k]; }); return o; });
  return {main:card((labs().dims||{})[dim]+'별 지표',table('seg-'+dim,f('segments'),['value','new_devices','adv1_rate','season_open_rate','first_session_s','r1','r7','r30','r7_base','device_days','play_s_per_day','year_avg','error_day_rate']),'','wide'),
    fun:card((labs().dims||{})[dim]+'별 퍼널(첫 화면 대비)',table('sfun-'+dim,fun,['value'].concat(steps.map(function(s){ return 's_'+s; })))),
    ret:card('복귀 곡선',table('sret-'+dim,f('segment_retention'),['value','devices','r1','r3','r7','r14','r30','b7'])),
    feat:card('주요 기능 사용률(써 본 기기·일)',table('sfeat-'+dim,feat,['value'].concat(kf.map(function(k){ return 'f_'+k; })))),
    end:card('첫 세션이 끝난 화면',table('send-'+dim,f('segment_first_end'),['value','screen','devices','share'],{max:30}))};
}
function dimTables(dim){ var p=segParts(dim); return p.main+'<div class="g2">'+p.fun+p.ret+p.feat+p.end+'</div>'; }
function pageSrc(){
  var V=T('visits');
  return '<div class="g2">'+card('유입 경로(새 기기)',srcBars())+card('방문 경로(페이지를 연 세션, 첫 방문·재방문 따로)',hbars(V.map(function(r){ return {label:segVal('src',r.source),v:(r.sessions_new||0)+(r.sessions_return||0),nw:r.sessions_new||0}; }),{top:7,fmt:function(x){ return num(x.v)+'세션'+(x.nw!=null?' · 첫 방문 '+num(x.nw):''); }})+table('visits',V))+'</div>'+dimTables('src')+
    '<div class="g2">'+card('들어온 사이트(도메인만)',table('ref',T('ref_domains'),null,{max:50}))+card('UTM 링크 성과',table('utm',T('utm')),'<button class="lnk" data-a="go" data-v="utm">링크 만들기</button>')+'</div>';
}
function pageEnv(){
  var D=Object.keys(labs().dims||{}).filter(function(k){ return k!=='src'; }); if(D.indexOf(S.dim)<0)S.dim=D[0]||'dev';
  var chips='<div class="chips" role="group" aria-label="기기 구분">'+D.map(function(k){ return '<button data-a="dim" data-v="'+k+'" class="'+(S.dim===k?'on':'')+'" aria-pressed="'+(S.dim===k)+'">'+esc(labs().dims[k])+'</button>'; }).join('')+'</div>';
  var vt=T('visit_time'), heat='<div class="tw"><table class="heat"><thead><tr><th>시간대</th>'+WD.map(function(w){ return '<th>'+w[1]+'</th>'; }).join('')+'</tr></thead><tbody>', mx=0;
  vt.forEach(function(r){ if(r.sessions>mx)mx=r.sessions; });
  ['0_5','6_11','12_17','18_23'].forEach(function(h){ heat+='<tr><th>'+HR[h]+'</th>'+WD.map(function(w){ var x=vt.filter(function(r){ return r.hour===h&&r.weekday===w[0]; })[0], n=x?x.sessions:0, a=mx?n/mx:0; return '<td class="n" style="--a:'+(0.06+a*0.6).toFixed(2)+'" title="'+w[1]+' '+HR[h]+': '+num(n)+'세션">'+num(n)+'</td>'; }).join('')+'</tr>'; });
  heat+='</tbody></table></div>';
  var segs=T('segments').filter(function(r){ return r.dimension===S.dim; });
  return chips+'<div class="g2">'+card((labs().dims||{})[S.dim]+'별 새 기기',hbars(segs.map(function(r){ return {label:segVal(S.dim,r.value),v:r.new_devices||0}; }),{top:7,fmt:function(x){ return num(x.v)+'대'; }}))+
    card((labs().dims||{})[S.dim]+'별 첫 진행률',hbars(segs.map(function(r){ return {label:segVal(S.dim,r.value),v:r.adv1_rate,n:r.new_devices}; }),{top:7,other:'max',max:1,fmt:function(x){ return pct(x.v); },fmtV:pct}))+'</div>'+
    dimTables(S.dim)+card('접속 시간대·요일(페이지를 연 세션)',heat);
}
function pageFunnel(){
  var Y=T('years');
  return '<div class="g2">'+card('시작 퍼널(새 기기)',funnelChart())+card('여기서 멈춘다(세션 끝 화면)',stopBars(8)+'<h4>표</h4>'+table('stops',T('stops'),null,{max:40}))+'</div>'+'<div class="g2">'+segParts('src').fun+segParts('src').end+'</div>'+
    '<div class="g2">'+card('게임 연차별 이탈',hbars(Y.map(function(r){ return {label:r.stage,v:r.stopped||0}; }),{top:8,fmt:function(x){ return num(x.v)+'번 멈춤'; }})+table('years',Y))+card('첫 세션에서 첫 진행까지',table('fadv',T('first_advance')))+
    card('세션 끝 직전 화면 3개',table('pend',T('paths_end'),null,{max:30}))+card('첫 세션 경로',table('fpath',T('first_path'),null,{max:30}))+'</div>';
}
function pageFeat(){
  var F=T('features');
  return '<div class="g2">'+card('써 본 기기·일 비율',hbars(F.map(function(r){ return {label:FEAT[r.feature]||r.feature,v:r.device_days_share||0}; }),{top:10,other:'max',max:1,fmt:function(x){ return pct(x.v); },fmtV:pct}))+
    card('기능 효과(쓴 날과 안 쓴 날, 상관관계)',table('eff',T('feature_effect'),['feature','days_used','days_not','ret1_used','ret1_not','ret7_used','ret7_not','play_s_used','play_s_not']))+'</div>'+
    card('기능 사용',table('feat',F),'','wide')+'<div class="g2">'+card('사용 프로필',table('prof',T('profile'),null,{max:80}))+card('화면 방문',table('scr',T('screens'),null,{max:60}))+
    card('탭 재방문',table('rev',T('screen_revisit')))+card('메일 버튼',table('mail',T('mail_clicks'),null,{max:60}))+'</div>';
}
function pageRet(){
  var R=T('retention').filter(function(r){ return r.devices>0; }).slice().sort(function(a,b){ return a.cohort_week<b.cohort_week?-1:1; }).slice(-5), ks=['r1','r3','r7','r30'], C=['s1','s2','s3','s4','s5'];
  var lowN=R.filter(function(r){ return r.devices<MIN_N; }).length;
  return card('처음 온 주별 복귀 곡선(1·3·7·30일)',(lowN?'<p class="note">'+small(0,1)+' 점선은 처음 온 기기가 '+MIN_N+'대 미만인 주입니다. 아직 날수를 못 채운 칸은 비워 둡니다.</p>':'')+
      lineChart(['1일','3일','7일','30일'],R.map(function(r,i){ return {label:r.cohort_week+' 주 ('+num(r.devices)+'대)',c:C[i%5],dash:r.devices<MIN_N,pts:ks.map(function(k){ return r[k]; })}; }),{fmt:pct,max:1,tick:function(v){ return Math.round(v*100)+'%'; },unit:'%(처음 온 기기 중 그날 돌아온 비율)',title:'복귀 곡선',legend:1,empty:'처음 온 주별 복귀 기록이 아직 없습니다.'}))+
    '<div class="g2">'+card('처음 온 주별',table('ret',T('retention')))+card('처음 버전별',table('retv',T('retention_ver')))+'</div>'+
    card('첫 유입별 복귀',table('sret-src2',T('segment_retention').filter(function(r){ return r.dimension==='src'; }),['value','devices','r1','r3','r7','r14','r30','b7']));
}

/* ---------- errors ---------- */
function errDet(e){ var D=S.d&&S.d.error_detail&&S.d.error_detail.groups; return (D&&D[e.group])||{}; }
function trailTxt(t){ return String(t||'').split('>').map(function(x){ return FEAT[x]||scr(x); }).join(' → '); }
function errList(){ var E=T('errors'); return S.escr?E.filter(function(e){ return e.top_screen===S.escr; }):E; }
/* Korean work order for fixing one error group. Only aggregate fields of tables.errors / error_detail / error_before: no device id, IP or key. */
function fixText(e){
  var x=errDet(e), loc=String(e.location||'').split(' '), file=loc[0]||'?', fn=loc.slice(1).join(' '), bef=T('error_before').filter(function(r){ return r.group===e.group; }).slice(0,3);
  var L=['[오류 고치기 요청] 프런트야구 · /stats 오류 탭에서 복사','',
    '- 메시지: '+e.message,
    '- 발생 위치: '+file+(fn?' · 함수 '+fn:'')+' (줄 번호는 빌드마다 바뀌어 묶을 때 뺐습니다. 이 파일의 이 함수에서 메시지와 맞는 줄을 찾아 주세요.)',
    '- 버전: 처음 본 버전 '+(x.first_ver||'?')+' ('+(e.first_day||'?')+'), 마지막 본 버전 '+(x.last_ver||'?')+' ('+(e.last_day||'?')+')'+(e.versions?', 나온 버전 '+e.versions:''),
    '- 화면: '+scr(e.top_screen)+' ('+e.top_screen+')',
    '- 영향: 최근 '+S.d.days+'일'+(S.ver?'(버전 '+S.ver+')':'')+' '+num(e.count)+'번, 처음 겪은 기기 '+num(e.devices)+'대, 오류 뒤 바로 세션이 끝난 비율 '+pct(e.ended_after_rate)+(e.new_in_latest?', 최신 버전에서 처음 나옴':e.new_this_week?', 이번 주 처음 나옴':'')];
  if(x.days)L.push('- 최근 14일 하루 겪은 기기('+(S.d.error_detail.from||'')+'부터): '+x.days.join(' '));
  if(bef.length)L.push('- 오류 직전 행동(많은 순): '+bef.map(function(r){ return trailTxt(r.before)+' '+num(r.count)+'번'; }).join(' / '));
  L.push('','할 일:','1. 위 위치에서 원인을 찾아 고칩니다. 저장소 CLAUDE.md 규칙(같은 규칙, 저장 호환, 난수 호출 수 유지)을 지킵니다.','2. 같은 상황을 재현하는 규칙 테스트를 tools/check-logic.js에 추가합니다.','3. 배포 뒤 /stats 오류 탭에서 새 버전에 이 묶음이 다시 나오지 않는지 확인합니다.');
  return L.join('\n');
}
function errRow(e,i){
  var x=errDet(e), id=T('errors').indexOf(e), bef=T('error_before').filter(function(r){ return r.group===e.group; }).slice(0,3);
  var badge=(e.new_in_latest?'<em class="tag bad">최신 버전 새</em>':e.new_this_week?'<em class="tag">이번 주 새</em>':'');
  var sp=x.days?spark(x.days,0,'하루 겪은 기기'):'';
  return '<li><details class="er"'+(S.open&&S.open[e.group]?' open':'')+' data-g="'+esc(e.group)+'"><summary><span class="em">'+esc(e.message)+'</span>'+badge+
    '<span class="ed"><span>'+esc(scr(e.top_screen))+'</span><span>'+num(e.count)+'번</span><span>기기 '+num(e.devices)+'대</span>'+(sp?'<span class="es" title="최근 14일 하루 겪은 기기">'+sp+'</span>':'')+'</span></summary>'+
    '<div class="eb"><pre class="msg">'+esc(e.message)+'</pre><dl class="kvl">'+
    '<dt>위치</dt><dd><code>'+esc(e.location||'?')+'</code> <span class="muted">(파일·함수, 줄 번호는 빌드마다 달라 뺌)</span></dd>'+
    '<dt>처음 본 버전</dt><dd>'+esc(x.first_ver||'-')+' · '+esc(e.first_day||'-')+'</dd><dt>마지막 본 버전</dt><dd>'+esc(x.last_ver||'-')+' · '+esc(e.last_day||'-')+'</dd>'+
    '<dt>나온 버전</dt><dd>'+esc(e.versions||'-')+'</dd><dt>오류 뒤 세션 종료</dt><dd>'+pct(e.ended_after_rate)+' ('+num(e.ended_after)+'번)</dd>'+
    (bef.length?'<dt>직전 행동</dt><dd>'+bef.map(function(r){ return esc(trailTxt(r.before))+' <span class="muted">'+num(r.count)+'번</span>'; }).join('<br>')+'</dd>':'')+'</dl>'+
    (x.days?'<h4>최근 14일 하루 겪은 기기</h4>'+lineChart(x.days.map(function(v,k){ return md(dayPlus(S.d.error_detail.from,k)); }),[{label:'겪은 기기',c:'s1',pts:x.days}],{h:130,unit:'대',empty:'최근 14일에는 없었습니다.'}):'')+
    '<div class="row"><button class="btn pri" data-a="fix" data-i="'+id+'">고치기 요청 복사</button><span class="ok" id="fixMsg'+id+'">'+(S.fix===id?esc(S.fixMsg):'')+'</span></div>'+
    (S.fix===id&&S.fixShow?'<textarea readonly class="ask" aria-label="고치기 요청문">'+esc(fixText(e))+'</textarea>':'')+'</div></details></li>';
}
function dayPlus(d,k){ var t=Date.parse(String(d)+'T00:00:00Z'); if(!(t>0))return ''; return new Date(t+k*864e5).toISOString().slice(0,10); }
function pageErr(){
  var E=T('errors'), by={}; E.forEach(function(e){ by[e.top_screen]=(by[e.top_screen]||0)+e.count; });
  var scrBars=hbars(Object.keys(by).map(function(k){ return {label:scr(k),v:by[k],a:'escr',d:k,on:S.escr===k}; }),{top:7,fmt:function(x){ return num(x.v)+'번'; },empty:'이 기간에는 오류가 없습니다.'});
  var L=errList(), chips='<div class="chips" role="group" aria-label="화면별 묶음"><button data-a="escr" data-v="" class="'+(S.escr?'':'on')+'" aria-pressed="'+!S.escr+'">전체 '+E.length+'</button>'+Object.keys(by).sort(function(a,b){ return by[b]-by[a]; }).slice(0,8).map(function(k){ return '<button data-a="escr" data-v="'+esc(k)+'" class="'+(S.escr===k?'on':'')+'" aria-pressed="'+(S.escr===k)+'">'+esc(scr(k))+'</button>'; }).join('')+'</div>';
  return '<div class="g2">'+card('하루 오류 겪은 기기',trend('err_days','오류 겪은 기기','s2',{unit:'대',title:'하루 오류 겪은 기기'}))+card('화면별 오류(누르면 아래 목록을 그 화면만)',scrBars)+'</div>'+
    card('오류 묶음',chips+(L.length?'<ol class="erl">'+L.slice(0,60).map(errRow).join('')+'</ol>':empty('이 화면·기간에는 오류가 없습니다.')),hlp('<p>같은 메시지·파일·함수의 오류를 한 묶음으로 셉니다. 줄을 누르면 메시지 전체, 처음·마지막 본 버전, 최근 14일 겪은 기기 추이가 펼쳐집니다.</p><p>\'고치기 요청 복사\'는 메시지·위치·버전·화면·영향 수를 작업 지시문으로 복사합니다. 기기 번호·IP는 들어가지 않습니다.</p>'),'wide')+
    '<div class="g2">'+card('지난주 대비 오류 묶음',table('ew',T('error_week'),null,{max:30}))+card('오류 직전 행동 3개',table('eb',T('error_before'),null,{max:40}))+card('로딩',table('boot',T('boot')))+card('오류 묶음 표',table('errs',E,['message','location','count','devices','ended_after_rate','top_screen','first_day','last_day','versions','new_this_week','new_in_latest'],{max:60}))+'</div>';
}
function pageVer(){
  var V=T('ver_compare');
  return '<div class="g2">'+card('버전별 세션 100당 오류',hbars(V.map(function(r){ return {label:r.ver,v:r.errors_per_100||0,n:r.sessions}; }),{sort:false,top:8,other:false,fmt:function(x){ return String(x.v)+'건'; }}))+
    card('버전별 새 기기 첫 진행률',hbars(V.map(function(r){ return {label:r.ver,v:r.adv1_rate||0,n:r.new_devices}; }),{sort:false,top:8,other:false,max:1,fmt:function(x){ return pct(x.v); }}))+'</div>'+
    card('버전별 배포 전후',table('vc',V),'','wide')+card('지난주 대비',table('wc',T('week_compare')),'','wide');
}

/* ---------- GA4 (owner's frontga4 page: public hourly summary, read in the browser) ---------- */
var GA_FILES=['meta','summary','daily','realtime','daily_newret'];
function gaGet(u,json){ var c=typeof AbortController==='function'?new AbortController():null, t=c?setTimeout(function(){ c.abort(); },9000):0;
  return fetch(GA_BASE+u,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',signal:c?c.signal:undefined}).then(function(r){ clearTimeout(t); if(!r.ok)throw new Error(r.status); return json?r.json():r.text(); },function(e){ clearTimeout(t); throw e; }); }
function gaLoad(){
  S.ga={st:'loading'}; var G=S.ga, jobs=GA_FILES.map(function(n){ return gaGet('data/'+n+'.json',1).then(function(j){ G[n]=j; },function(){ G[n+'_err']=1; }); });
  jobs.push(gaGet('brief.md',0).then(function(t){ G.brief=String(t).slice(0,60000); },function(){ G.brief_err=1; }));
  return Promise.all(jobs).then(function(){ G.st=Array.isArray(G.daily)&&Array.isArray(G.summary)?'ok':'err'; if(S.ga===G&&S.key)render(); });
}
function gaToday(){ var D=S.ga.daily||[], end=gaMeta().end; for(var i=D.length-1;i>=0;i--)if(!end||D[i].date===end)return D[i]; return D[D.length-1]; }
function gaMeta(){ var m=S.ga.meta; return (Array.isArray(m)?m[0]:m)||{}; }
function gaWhen(){ var u=gaMeta().updated_at; return u?String(u).replace('T',' ').slice(0,16)+' 갱신':''; }
function briefPart(h){ var t=S.ga.brief||'', i=t.indexOf('\n## '+h); if(i<0)return ''; var j=t.indexOf('\n## ',i+4); return t.slice(i+4+h.length,j<0?undefined:j).trim(); }
function briefFind(n){ return briefPart('핵심 발견').split('\n').filter(function(l){ return /^\d+\.\s/.test(l); }).slice(0,n||8).map(function(l){ return l.replace(/^\d+\.\s*/,'').replace(/\*\*/g,''); }); }
function gaAsk(){
  var G=S.ga; if(G.st!=='ok')return {state:G.st==='loading'?'불러오는 중':'불러오지 못함'};
  var sm=(G.summary||[])[0]||{}, td=gaToday()||{};
  return {source:GA_BASE+'brief.md',updated_at:gaMeta().updated_at,period:[gaMeta().start,gaMeta().end],today_users:td.active_users,total_users:sm.active_users,sessions:sm.sessions,realtime_users:gaMeta().realtime_users,
    one_line:briefPart('한 줄 요약').slice(0,600),metrics:briefPart('지표').split('\n').filter(function(l){ return /^- /.test(l); }).map(function(l){ return l.slice(2); }).slice(0,14),findings:briefFind(8),
    daily_last14:(G.daily||[]).slice(-14).map(function(r){ return [r.date,r.active_users,r.new_users]; })};
}
function pageGa(){
  var G=S.ga, link='<a class="lnk" href="'+GA_BASE+'" target="_blank" rel="noopener noreferrer">GA4 대시보드 열기</a>';
  if(G.st!=='ok')return card('GA4 방문',G.st==='err'?'<div class="empty bad" role="status"><b>GA4 요약을 불러오지 못했습니다</b><span>GA4 대시보드(GitHub Pages)에 닿지 못했습니다. 나머지 메뉴는 그대로 쓸 수 있습니다.</span><button class="btn" data-a="gaRetry">다시 시도</button></div>':'<p class="muted">GA4 요약을 불러오는 중입니다.</p>',link,'wide');
  var sm=(G.summary||[])[0]||{}, td=gaToday()||{}, D=(G.daily||[]).slice(-30), P=(G.daily||[]).slice(-60,-30), RT=(G.realtime||[]).slice().sort(function(a,b){ return b.minutes_ago-a.minutes_ago; }), NR=(G.daily_newret||[]).slice(-30), s=ser();
  var tile=function(l,v,sub){ return '<div class="kc"><span class="kl">'+l+'</span><span class="kv">'+v+'</span><span class="dl">'+(sub||'')+'</span></div>'; };
  var tiles='<div class="kw"><div class="kh"><b>GA4</b><span class="muted">'+esc(gaWhen())+' · 집계 '+esc(gaMeta().start||'')+' ~ '+esc(gaMeta().end||'')+'</span></div><div class="kr">'+
    tile('최근 30분 접속',num(gaMeta().realtime_users)+'명')+tile('오늘 방문자',num(td.active_users)+'명','진행 중')+tile('누적 방문자',num(sm.active_users)+'명')+tile('세션',num(sm.sessions)+'회')+tile('세션당 머문 시간',secs(sm.avg_engagement_sec_per_session))+tile('이탈률',sm.bounce_rate_pct!=null?sm.bounce_rate_pct+'%':'-')+'</div></div>';
  var visit=lineChart(D.map(function(r){ return md(r.date); }),(P.length===D.length?[{label:'그 전 30일',c:'pv',dash:1,pts:P.map(function(r){ return r.active_users; })}]:[]).concat([{label:'하루 방문자',c:'s1',pts:D.map(function(r){ return r.active_users; })},{label:'신규',c:'s2',pts:D.map(function(r){ return r.new_users; })}]),{unit:'명',title:'GA4 하루 방문자',legend:1,tipX:D.map(function(r,i){ return md(r.date)+(P[i]?' (그 전 '+md(P[i].date)+')':''); })});
  var dm={}; s.forEach(function(r){ dm[r.day]=r.active; });
  var both=lineChart(D.map(function(r){ return md(r.date); }),[{label:'GA4 방문자',c:'s1',pts:D.map(function(r){ return r.active_users; })},{label:'게임 내 활성 기기',c:'s3',pts:D.map(function(r){ return dm[r.date]!=null?dm[r.date]:null; })}],{unit:'명·대',title:'GA4 방문자와 게임 활성 기기',legend:1});
  var nr=lineChart(NR.map(function(r){ return md(r.date); }),[{label:'신규',c:'s2',pts:NR.map(function(r){ return r['new']; })},{label:'재방문',c:'s3',pts:NR.map(function(r){ return r.returning; })}],{unit:'명',title:'신규·재방문',legend:1});
  var rt=lineChart(RT.map(function(r){ return r.minutes_ago?r.minutes_ago+'분 전':'지금'; }),[{label:'접속자',c:'s1',pts:RT.map(function(r){ return r.users; })}],{unit:'명',title:'최근 30분 접속자',h:150});
  var F=briefFind(8), one=briefPart('한 줄 요약');
  var brief=G.brief?'<p>'+esc(one)+'</p>'+(F.length?'<ol class="ins">'+F.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ol>':'')+'<p class="muted">전체 글: <a class="lnk" href="'+GA_BASE+'brief.md" target="_blank" rel="noopener noreferrer">brief.md</a></p>':'<p class="bad">요약 글(brief.md)을 불러오지 못했습니다.</p>';
  return '<div class="kpi">'+tiles+'</div><div class="g2">'+card('GA4 하루 방문자(최근 30일)',visit,link)+card('GA4 방문자와 게임 내 활성 기기',both,hlp('<p>GA4는 사이트를 연 사람 수, 게임 기록은 익명 플레이 기록을 켠 기기 중 게임을 연 기기 수입니다. 측정 방법이 달라 GA4가 보통 더 큽니다. 같은 날 함께 오르내리는지를 보세요.</p>'))+
    card('신규·재방문(GA4)',nr)+card('최근 30분 접속자(GA4)',rt)+'</div>'+card('GA4 요약(매시간 갱신, AI용 brief.md 핵심)',brief,'','wide');
}

/* ---------- export / AI ---------- */
function askText(){
  var d=S.d, pick=function(k,n){ return T(k).slice(0,n); };
  var J={period:{days:d.days,from:d.from,ver:d.ver||'all'},kpi:d.kpi,insights:(d.insights||[]).map(function(x){ return {text:untok(x.text),small:x.small,z:x.z}; }),
    sources:T('segments').filter(function(r){ return r.dimension==='src'; }),funnel:T('funnel'),stops:pick('stops',10),errors:pick('errors',10),week_compare:T('week_compare'),ver_compare:pick('ver_compare',5),
    retention:pick('retention',8),feature_effect:pick('feature_effect',15),utm:pick('utm',15),ga4:gaAsk()};
  return '프런트야구(웹 야구 단장 게임) 익명 플레이 통계 요약입니다. 아래 JSON을 보고 1) 가장 큰 이탈 지점과 원인 가설 3개, 2) 유입 경로별로 무엇을 다르게 할지, 3) 다음 배포에서 확인할 지표를 짧게 제안해 주세요. 표본이 30 미만인 비교는 참고만 해 주세요. '+
    'ga4는 GA4 대시보드 요약(사이트를 연 사람 수)이고, 나머지는 게임 안 익명 플레이 기록(기록을 켠 기기)이라 숫자 크기가 다릅니다.\n\n'+JSON.stringify(J);
}
function pageExp(){
  var tabs=Object.keys(S.d.tables||{});
  return '<div class="g2">'+card('내보내기(현재 기간·버전)','<p class="muted">파일에 기기 번호·IP는 없습니다. 표 설명은 저장소 docs/claude/PLAY-INSIGHT-SCHEMA.md에 있습니다.</p><div class="row"><button class="btn" data-a="dl" data-v="zip">전체 zip</button><button class="btn" data-a="dl" data-v="json">전체 JSON</button></div><div class="row"><select data-c="tbl" aria-label="표">'+tabs.map(function(t){ return '<option>'+esc(t)+'</option>'; }).join('')+'</select><button class="btn" data-a="dl" data-v="csv">표 CSV</button></div>')+
    card('AI에 물어보기','<p class="muted">요약 JSON과 요청 문장을 클립보드에 복사합니다. GA4 요약(brief.md 핵심)도 함께 들어갑니다'+(S.ga.st==='ok'?'':'(지금은 '+(S.ga.st==='err'?'불러오지 못함':'불러오는 중')+')')+'. 쓰는 AI 채팅에 붙여 넣으세요. 이 페이지는 외부 AI를 부르지 않습니다.</p><div class="row"><button class="btn pri" data-a="ask">복사하기</button></div><textarea readonly class="ask" aria-label="AI 요청문">'+esc(S.ask||askText())+'</textarea>')+'</div>';
}
function utmCamp(c){ return String(c==null?'':c).trim().toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9_-]/g,'').replace(/^[_-]+/,'').slice(0,24); }
function utmLink(){ var u=S.utm, s=UTM_SRC.indexOf(u.s)>=0?u.s:'naver_cafe', m=UTM_MED.indexOf(u.m)>=0?u.m:'notice', c=utmCamp(u.c);
  return location.origin+'/?utm_source='+s+'&utm_medium='+m+(c?'&utm_campaign='+c:''); }
function pageUtm(){
  var opt=function(L,M,v){ return L.filter(function(k){ return k!=='etc'; }).map(function(k){ return '<option value="'+k+'"'+(k===v?' selected':'')+'>'+esc(M[k]||k)+' ('+k+')</option>'; }).join(''); };
  return card('UTM 링크 만들기','<p class="muted">카페 공지·유튜브 설명 등에 이 주소를 붙이면 그 링크로 처음 들어온 기기를 따로 셉니다(유입 › UTM 링크 성과). 캠페인 이름은 영문 소문자·숫자·-·_ 24자까지만 남습니다.</p>'+
    '<div class="form"><label>붙일 곳<select data-c="us">'+opt(UTM_SRC,USRC,S.utm.s)+'</select></label><label>매체<select data-c="um">'+opt(UTM_MED,UMED,S.utm.m)+'</select></label><label>캠페인 이름<input data-i="uc" maxlength="40" placeholder="notice-1218" value="'+esc(S.utm.c)+'"></label></div>'+
    '<div class="row"><input id="utmOut" readonly value="'+esc(utmLink())+'" aria-label="만든 링크"><button class="btn pri" data-a="utmCopy">복사</button></div><p class="muted" id="utmMsg"></p>','','wide')+
    card('예시','<ul class="ex"><li>네이버 카페 공지: 붙일 곳 네이버 카페 · 매체 공지 · 캠페인 notice-1218</li><li>유튜브 영상 설명: 유튜브 · 영상 설명 · yt-update-12</li><li>디시 갤러리 글: 디시인사이드 · 글 · dc-guide</li></ul>');
}

/* ---------- shell ---------- */
var PAGES={overview:pageOverview,ga4:pageGa,src:pageSrc,funnel:pageFunnel,feat:pageFeat,ret:pageRet,env:pageEnv,err:pageErr,ver:pageVer,exp:pageExp,utm:pageUtm};
var THN={auto:'자동',light:'밝게',dark:'어둡게'};
function applyTheme(){ var r=document.documentElement; if(!r)return; if(S.theme==='auto')r.removeAttribute('data-theme'); else r.setAttribute('data-theme',S.theme); }
function login(){
  return '<div class="login"><section class="card"><h1>프런트야구 통계</h1><p class="muted">관리자 키를 한 번 넣으면 이 기기의 이 브라우저에만 기억합니다. 키는 주소에 들어가지 않습니다.</p>'+
    '<label for="k">관리자 키</label><input id="k" type="password" autocomplete="off" spellcheck="false"><div class="row"><button class="btn pri" data-a="login">들어가기</button></div>'+(S.msg?'<p class="bad">'+esc(S.msg)+'</p>':'')+'</section></div>';
}
function shell(){
  var d=S.d, vers=d&&d.vers||[], pg=S.page;
  var top='<header class="top"><h1>프런트야구 통계</h1><div class="ctl"><span class="chips">'+[[7,'7일'],[30,'30일'],[90,'90일']].map(function(x){ return '<button data-a="days" data-v="'+x[0]+'" class="'+(S.days===x[0]?'on':'')+'" aria-pressed="'+(S.days===x[0])+'">'+x[1]+'</button>'; }).join('')+'</span>'+
    '<select data-c="ver" aria-label="버전"><option value="">모든 버전</option>'+vers.map(function(v){ return '<option value="'+esc(v.ver)+'"'+(S.ver===v.ver?' selected':'')+'>'+esc(v.ver)+(d&&v.ver===d.latest?' (최신)':'')+'</option>'; }).join('')+'</select>'+
    '<button class="btn" data-a="refresh"'+(S.st==='loading'?' disabled':'')+'>새로고침</button><button class="btn" data-a="theme" aria-label="화면 밝기: '+THN[S.theme]+'">화면: '+THN[S.theme]+'</button><button class="btn" data-a="logout">이 기기에서 로그아웃</button></div>'+
    '<span class="muted st">'+(S.st==='loading'?'받는 중…':d?new Date(d.at).toLocaleString('ko-KR')+' 기준':'')+'</span></header>';
  var nav='<nav class="menu" aria-label="메뉴">'+MENU.map(function(m){ return '<a href="#'+m[0]+'" class="'+(pg===m[0]?'on':'')+'"'+(pg===m[0]?' aria-current="page"':'')+'>'+m[1]+'</a>'; }).join('')+'</nav>';
  var body; CH={}; chN=0;
  if(!d)body='<p class="muted">'+(S.err?esc(S.err):'불러오는 중입니다.')+'</p>';
  else { try{ body=(PAGES[pg]||pageOverview)(); }catch(e){ body='<p class="bad">이 화면을 그리지 못했습니다: '+esc(e&&e.message)+'</p>'; } }
  return '<div class="app">'+top+nav+'<main id="main" class="pg-'+pg+'">'+(S.err&&d?'<p class="bad">'+esc(S.err)+'</p>':'')+'<h2>'+esc((MENU.filter(function(m){ return m[0]===pg; })[0]||MENU[0])[1])+'</h2>'+body+'</main></div>';
}
function render(){ var root=document.getElementById('app'), m=document.getElementById('main'), y=m?m.scrollTop:0; hideTip(); root.innerHTML=S.key?shell():login(); var n=document.getElementById('main'); if(n&&S.keep)n.scrollTop=y; S.keep=false; var on=document.querySelector('.menu a.on'); if(on&&innerWidth<820&&on.scrollIntoView)on.scrollIntoView({block:'nearest',inline:'center'}); if(!S.key){ var k=document.getElementById('k'); if(k)k.focus(); } }
function api(p){ return fetch(p,{headers:{Authorization:'Bearer '+S.key},cache:'no-store',credentials:'same-origin'}); }
function load(){
  S.st='loading'; render();
  return api('/api/v1/admin/insight?days='+S.days+(S.ver?'&ver='+encodeURIComponent(S.ver):'')).then(function(r){
    if(r.status===401||r.status===403){ try{ localStorage.removeItem(KEY); }catch(e){} S.key=''; S.d=null; S.st=''; S.msg='키가 맞지 않습니다. 다시 넣어 주세요.'; render(); return; }
    return r.json().then(function(j){ if(!r.ok){ S.st='err'; S.err='집계를 받지 못했습니다('+r.status+').'; render(); return; } S.d=j; S.st='ok'; S.err=''; S.ask=''; try{ localStorage.setItem(KEY,S.key); }catch(e){} if(S.ga.st==='idle')gaLoad(); render(); });
  }).catch(function(){ S.st='err'; S.err='서버에 닿지 못했습니다. 잠시 뒤 새로고침해 주세요.'; render(); });
}
function copy(t){ if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t); return Promise.reject(); }
function dl(fmt){
  var t=(document.querySelector('[data-c="tbl"]')||{}).value||'segments', q='days='+S.days+(S.ver?'&ver='+encodeURIComponent(S.ver):'')+'&format='+fmt+(fmt==='csv'?'&table='+encodeURIComponent(t):'');
  api('/api/v1/admin/insight/export?'+q).then(function(r){ if(!r.ok)throw 0; var cd=r.headers.get('Content-Disposition')||'', m=/filename="?([^";]+)/.exec(cd); return r.blob().then(function(b){ var a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=m?m[1]:'play-insight.'+fmt; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1000); }); })
    .catch(function(){ S.err='내보내기를 받지 못했습니다.'; render(); });
}
function keepOpen(){ S.open={}; var L=document.querySelectorAll('details.er[open]'); for(var i=0;i<L.length;i++)S.open[L[i].dataset.g]=1; }
var ACT={
  login:function(){ var v=(document.getElementById('k')||{}).value||''; v=v.trim(); if(!v){ S.msg='키를 넣어 주세요.'; render(); return; } S.key=v; S.msg=''; load(); },
  logout:function(){ try{ localStorage.removeItem(KEY); localStorage.removeItem(GAMEKEY); }catch(e){} S.key=''; S.d=null; S.msg='이 기기에서 관리자 키를 지웠습니다(게임 관리자 탭 포함).'; render(); },
  days:function(b){ S.days=+b.dataset.v||7; load(); }, refresh:function(){ gaLoad(); load(); },
  sort:function(b){ var id=b.dataset.t, k=b.dataset.k, s=S.sort[id]; S.sort[id]=s&&s.k===k?{k:k,dir:-s.dir}:{k:k,dir:-1}; S.keep=true; keepOpen(); render(); },
  go:function(b){ if(b.dataset.d)S.dim=b.dataset.d; location.hash='#'+b.dataset.v; },
  dim:function(b){ S.dim=b.dataset.v; S.keep=true; render(); },
  escr:function(b){ var v=b.dataset.v||''; S.escr=S.escr===v?'':v; S.keep=true; render(); },
  theme:function(){ S.theme=S.theme==='auto'?'light':S.theme==='light'?'dark':'auto'; try{ localStorage.setItem(THEME,S.theme); }catch(e){} applyTheme(); S.keep=true; keepOpen(); render(); },
  gaRetry:function(){ gaLoad(); render(); },
  fix:function(b){ var i=+b.dataset.i, e=T('errors')[i]; if(!e)return; var t=fixText(e); keepOpen(); S.open[e.group]=1;
    copy(t).then(function(){ S.fix=i; S.fixShow=false; S.fixMsg='복사했습니다. 작업 채팅에 붙여 넣으세요.'; S.keep=true; render(); },function(){ S.fix=i; S.fixShow=true; S.fixMsg='자동 복사가 막혀 아래에 글을 펼쳤습니다. 길게 눌러 복사해 주세요.'; S.keep=true; render(); }); },
  dl:function(b){ dl(b.dataset.v); },
  ask:function(){ var t=askText(); S.ask=t; copy(t).then(function(){ S.err=''; alertMsg('복사했습니다. AI 채팅에 붙여 넣으세요.'); },function(){ var a=document.querySelector('textarea.ask'); if(a){ a.select(); } alertMsg('아래 글을 길게 눌러 복사해 주세요.'); }); },
  utmCopy:function(){ var o=document.getElementById('utmOut'); copy(o.value).then(function(){ setMsg('utmMsg','복사했습니다.'); },function(){ o.select(); setMsg('utmMsg','선택한 주소를 복사해 주세요.'); }); }
};
function setMsg(id,t){ var e=document.getElementById(id); if(e)e.textContent=t; }
function alertMsg(t){ var e=document.querySelector('.pg-exp .card:last-child header'); if(e){ var s=e.querySelector('.ok')||document.createElement('span'); s.className='ok'; s.textContent=t; e.appendChild(s); } }
document.addEventListener('click',function(ev){ var b=ev.target.closest('[data-a]'); if(!b)return; var f=ACT[b.dataset.a]; if(f){ ev.preventDefault(); f(b); } });
document.addEventListener('keydown',function(ev){ if(ev.key==='Enter'&&ev.target&&ev.target.id==='k'){ ev.preventDefault(); ACT.login(); } else if((ev.key==='Enter'||ev.key===' ')&&ev.target&&ev.target.getAttribute&&ev.target.getAttribute('role')==='button'&&ev.target.dataset.a){ ev.preventDefault(); var f=ACT[ev.target.dataset.a]; if(f)f(ev.target); } else if(ev.key==='Escape')hideTip(); });
document.addEventListener('change',function(ev){ var c=ev.target.dataset&&ev.target.dataset.c; if(c==='ver'){ S.ver=ev.target.value; load(); } else if(c==='us'||c==='um'){ S.utm[c==='us'?'s':'m']=ev.target.value; var o=document.getElementById('utmOut'); if(o)o.value=utmLink(); } });
document.addEventListener('input',function(ev){ if(ev.target.dataset&&ev.target.dataset.i==='uc'){ S.utm.c=ev.target.value; var o=document.getElementById('utmOut'); if(o)o.value=utmLink(); } });
document.addEventListener('pointermove',hover); document.addEventListener('pointerdown',hover);
document.addEventListener('scroll',hideTip,true);
function route(){ var h=String(location.hash||'').slice(1); S.page=MENU.some(function(m){ return m[0]===h; })?h:'overview'; if(S.key)render(); var m=document.getElementById('main'); if(m)m.scrollTop=0; }
window.addEventListener('hashchange',route);
try{ S.key=localStorage.getItem(KEY)||localStorage.getItem(GAMEKEY)||''; S.theme=THN[localStorage.getItem(THEME)]?localStorage.getItem(THEME):'auto'; }catch(e){ S.key=''; }
applyTheme(); route(); if(S.key)load(); else render();
window.__stats=S;
window.__statsT={fixText:fixText,askText:askText,gaAsk:gaAsk,gaLoad:gaLoad,pages:PAGES,shell:shell,errList:errList};
})();
`;
