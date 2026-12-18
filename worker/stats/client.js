/* Stats dashboard client (owner 12-18: '제대로 된 통계 관리 프로그램', own address /stats). Served by worker/stats/page.js as /stats/app.js.
   Plain ES5-style browser code inside String.raw: never use a backtick or a dollar-brace in it (tools/test/play-insight.test.cjs checks).
   The admin key is kept only in this browser's localStorage and sent only in the Authorization header (never in a URL). */
export const CLIENT_JS = String.raw`(function(){
'use strict';
var KEY='fo-stats-key', GAMEKEY='fo-cup-admin';
var S={key:'', days:7, ver:'', d:null, st:'', err:'', page:'overview', dim:'dev', sort:{}, utm:{s:'naver_cafe', m:'notice', c:''}, msg:'', ask:''};
var MENU=[['overview','개요'],['src','유입'],['funnel','퍼널·이탈'],['feat','기능 사용'],['ret','복귀'],['env','기기'],['err','오류'],['ver','버전 비교'],['exp','내보내기·AI'],['utm','UTM 링크 만들기']];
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
function secs(s){ if(s==null)return '-'; s=Math.round(s); if(s<60)return s+'초'; if(s<3600)return Math.floor(s/60)+'분 '+(s%60?s%60+'초':''); return Math.floor(s/3600)+'시간 '+Math.round(s%3600/60)+'분'; }
function labs(){ return (S.d&&S.d.seg_labels)||{dims:{}}; }
function segVal(dim,v){ var L=labs()[dim]; return L&&L[v]!=null?L[v]:v; }
function scr(id){ var s=String(id==null?'':id), p=s.split(':'); return SCR[s]||(SCR[p[0]]?SCR[p[0]]+(p[1]?' › '+p[1]:''):s); }
function untok(t){ return String(t==null?'':t).replace(/\[\[(scr|feat):([^\]]+)\]\]/g,function(m,k,v){ return k==='feat'?(FEAT[v]||v):scr(v); }); }
function cell(k,v,row){
  if(v==null||v==='')return '-';
  if(k==='change'&&row&&row.metric){ if(/rate$/.test(row.metric))return (v>0?'+':'')+(Math.round(v*1000)/10)+'%p'; return (v>0?'+':'')+Math.round(v*100)+'%'; }
  if(k==='this_week'||k==='last_week'){ if(row&&/rate$/.test(row.metric))return pct(v); if(row&&row.metric==='play_s_per_day')return secs(v); }
  if(PCT.test(k)&&typeof v==='number')return pct(v);
  if(SEC.test(k)&&typeof v==='number')return secs(v);
  if(k==='step')return STEP[v]||v; if(k==='feature')return FEAT[v]||v;
  if(k==='screen'||k==='top_screen'||k==='first_end_screen'||k==='tab')return scr(v);
  if(k==='source')return segVal('src',v); if(k==='hour')return HR[v]||v; if(k==='weekday'){ for(var i=0;i<WD.length;i++)if(WD[i][0]===v)return WD[i][1]; return v; }
  if(k==='metric')return WK[v]||v; if(k==='utm_source')return USRC[v]||v; if(k==='utm_medium')return UMED[v]||v;
  if(k==='value'&&row&&row.dimension)return segVal(row.dimension,v); if(k==='dimension')return (labs().dims||{})[v]||v;
  if(k==='significant'||k==='spike'||k==='new_this_week'||k==='new_in_latest'||k==='stuck')return v?'예':'';
  if(typeof v==='number')return num(v);
  return esc(v);
}
/* sortable table: id keeps the sort; cols default to the keys of the first row */
function table(id,rows,cols,opt){
  opt=opt||{}; rows=rows||[]; if(!rows.length)return '<p class="muted">아직 모인 기록이 없습니다.</p>';
  cols=cols||Object.keys(rows[0]); var s=S.sort[id], R=rows.slice();
  if(s)R.sort(function(a,b){ var x=a[s.k], y=b[s.k]; if(x==null&&y==null)return 0; if(x==null)return 1; if(y==null)return -1; var c=typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'ko'); return s.dir*c; });
  if(opt.max)R=R.slice(0,opt.max);
  var h='<div class="tw"><table><thead><tr>'+cols.map(function(k){ var on=s&&s.k===k; return '<th><button data-a="sort" data-t="'+id+'" data-k="'+k+'" class="'+(on?'on':'')+'" aria-sort="'+(on?(s.dir>0?'ascending':'descending'):'none')+'">'+esc(LBL[k]||k)+(on?(s.dir>0?' ▲':' ▼'):'')+'</button></th>'; }).join('')+'</tr></thead><tbody>';
  h+=R.map(function(r){ return '<tr>'+cols.map(function(k){ var v=r[k]; return '<td class="'+(typeof v==='number'?'n':'')+'">'+cell(k,v,r)+'</td>'; }).join('')+'</tr>'; }).join('');
  return h+'</tbody></table></div>';
}
/* horizontal bars (SVG per row) */
function bars(items,fmt){
  if(!items.length)return '<p class="muted">아직 모인 기록이 없습니다.</p>';
  var mx=0; items.forEach(function(x){ if(x.v>mx)mx=x.v; });
  return '<div class="bars">'+items.map(function(x){ var w=mx>0?Math.max(0.5,x.v/mx*100):0;
    return '<div class="bar"><span class="bl">'+esc(x.label)+'</span><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="100" height="10" class="bg"/><rect x="0" y="0" width="'+w.toFixed(2)+'" height="10" class="fg'+(x.cls?' '+x.cls:'')+'"/></svg><span class="bv">'+esc(fmt?fmt(x):num(x.v))+'</span></div>'; }).join('')+'</div>';
}
/* line chart: series = [{label, cls, pts:[number|null]}], xs = labels */
function lines(xs,series,o){
  o=o||{}; var W=600,H=170,L=40,B=22,T=8,mx=0; series.forEach(function(s){ s.pts.forEach(function(v){ if(v!=null&&v>mx)mx=v; }); }); if(o.max)mx=o.max; if(!(mx>0))mx=1;
  var X=function(i){ return L+(xs.length>1?i*(W-L-8)/(xs.length-1):0); }, Y=function(v){ return T+(H-T-B)*(1-v/mx); };
  var g='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.title||'차트')+'">';
  [0,0.5,1].forEach(function(f){ var y=Y(mx*f); g+='<line x1="'+L+'" x2="'+(W-8)+'" y1="'+y+'" y2="'+y+'" class="grid"/><text x="'+(L-4)+'" y="'+(y+4)+'" class="ax" text-anchor="end">'+esc(o.pct?pct(mx*f):num(Math.round(mx*f)))+'</text>'; });
  (xs.length<=8?xs.map(function(x,i){ return i; }):[0,Math.floor((xs.length-1)/2),xs.length-1]).forEach(function(i,j,a){ if(j&&i===a[j-1])return; g+='<text x="'+X(i)+'" y="'+(H-6)+'" class="ax" text-anchor="'+(i===0?'start':i===xs.length-1?'end':'middle')+'">'+esc(xs[i])+'</text>'; });
  series.forEach(function(s){ var d='', pen=false; s.pts.forEach(function(v,i){ if(v==null){ pen=false; return; } d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)+' '; pen=true; });
    g+='<path d="'+d+'" class="ln '+(s.cls||'')+'"/>'; s.pts.forEach(function(v,i){ if(v!=null&&xs.length<=12)g+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(v).toFixed(1)+'" r="3" class="pt '+(s.cls||'')+'"/>'; }); });
  g+='</svg>';
  return g+'<div class="lg">'+series.map(function(s){ return '<span class="k '+(s.cls||'')+'">'+esc(s.label)+'</span>'; }).join('')+'</div>';
}
function card(title,body,extra,cls){ return '<section class="card'+(cls?' '+cls:'')+'"><header><h3>'+esc(title)+'</h3>'+(extra||'')+'</header>'+body+'</section>'; }
function T(k){ return (S.d&&S.d.tables&&S.d.tables[k])||[]; }

/* ---------- pages ---------- */
function delta(cur,prev,kind,bad){
  if(cur==null||prev==null)return '<span class="dl">-</span>';
  var d, txt;
  if(kind==='rate'){ d=cur-prev; txt=(d>0?'+':'')+(Math.round(d*1000)/10)+'%p'; }
  else { if(!prev)return cur?'<span class="dl">새로</span>':'<span class="dl">-</span>'; d=cur/prev-1; txt=(d>0?'+':'')+Math.round(d*100)+'%'; }
  var good=bad?d<0:d>0, cls=Math.abs(d)<(kind==='rate'?0.005:0.03)?'':good?'up':'dn';
  return '<span class="dl '+cls+'">'+(d>0?'▲ ':d<0?'▼ ':'')+txt+'</span>';
}
function kpis(){
  var K=S.d.kpi||[], WN={today:'오늘',d7:'최근 7일',d30:'최근 30일'}, PV={today:'어제 대비',d7:'이전 7일 대비',d30:'이전 30일 대비'};
  var M=[['active','활성 기기',function(v){ return num(v); },'n',0],['new_devices','신규 기기',num,'n',0],['r1','1일 복귀율',pct,'rate',0],['r7','7일 복귀율',pct,'rate',0],['play_s','평균 플레이(기기·일)',secs,'n',0],['err_days','오류 겪은 기기·일',num,'n',1]];
  return '<div class="kpi">'+K.map(function(w){ return '<div class="kw"><div class="kh"><b>'+WN[w.win]+'</b><span class="muted">'+esc(w.from===w.to?w.to:w.from+' ~ '+w.to)+' · '+PV[w.win]+'</span></div><div class="kr">'+M.map(function(m){
    var lab=m[0]==='active'&&w.win!=='today'?'하루 평균 활성':m[1];
    return '<div class="kc"><span class="kl">'+lab+'</span><span class="kv">'+m[2](w.cur[m[0]])+'</span>'+delta(w.cur[m[0]],w.prev[m[0]],m[3],m[4])+'</div>'; }).join('')+'</div></div>'; }).join('')+'</div>';
}
function insights(max){
  var L=(S.d.insights||[]).slice(0,max||99);
  if(!L.length)return '<p class="muted">이번 주에는 표본이 충분하면서 차이가 뚜렷한 항목이 없습니다.</p>';
  var go={src:'src',chg:'ver',err:'err',eff:'feat',flow:'funnel'};
  return '<ol class="ins">'+L.map(function(x){ var g=String(x.go||''), p=g.indexOf('env:')===0?'env':go[g]||'overview', dim=g.indexOf('env:')===0?g.slice(4):'';
    return '<li class="lv-'+esc(x.level)+'"><span>'+esc(untok(x.text))+'</span>'+(x.small?' <em class="sm">표본 적음</em>':'')+' <button class="lnk" data-a="go" data-v="'+p+'" data-d="'+esc(dim)+'">자세히</button></li>'; }).join('')+'</ol>';
}
function srcBars(){ var R=T('segments').filter(function(r){ return r.dimension==='src'&&r.value!=='old'; }).sort(function(a,b){ return b.new_devices-a.new_devices; });
  return bars(R.map(function(r){ return {label:segVal('src',r.value),v:r.new_devices||0}; }),function(x){ return num(x.v)+'대'; }); }
function funnelBars(){ return bars(T('funnel').map(function(r){ return {label:STEP[r.step]||r.step,v:r.devices||0,rate:r.rate}; }),function(x){ return num(x.v)+' · '+pct(x.rate); }); }
function pageOverview(){
  var ser=S.d.kpi_series||[], xs=ser.map(function(r){ return r.day.slice(5); });
  var stops=T('stops').slice().sort(function(a,b){ return (b.stopped||0)-(a.stopped||0); }).slice(0,5);
  var ne=T('errors').filter(function(e){ return e.new_this_week||e.new_in_latest; }).slice(0,5); if(!ne.length)ne=T('errors').slice(0,5);
  return kpis()+'<div class="g3">'+
    card('이번 주 인사이트',insights(6),'<button class="btn" data-a="go" data-v="exp">AI에 물어보기</button>','span2')+
    card('최근 30일 하루 활성·신규',lines(xs,[{label:'활성 기기',cls:'c1',pts:ser.map(function(r){ return r.active; })},{label:'신규',cls:'c2',pts:ser.map(function(r){ return r.new_devices; })},{label:'오류 겪은 기기',cls:'c3',pts:ser.map(function(r){ return r.err_days; })}],{title:'하루 활성·신규·오류'}))+
    card('유입 경로(새 기기)',srcBars(),'<button class="lnk" data-a="go" data-v="src">자세히</button>')+
    card('시작 퍼널',funnelBars(),'<button class="lnk" data-a="go" data-v="funnel">자세히</button>')+
    card('가장 많이 멈춘 화면',bars(stops.map(function(r){ return {label:scr(r.screen),v:r.stopped||0,share:r.share}; }),function(x){ return num(x.v)+' · '+pct(x.share); })+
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
  return '<div class="g2">'+card('유입 경로(새 기기)',srcBars())+card('방문 경로(페이지를 연 세션, 첫 방문·재방문 따로)',table('visits',T('visits')))+'</div>'+dimTables('src')+
    '<div class="g2">'+card('들어온 사이트(도메인만)',table('ref',T('ref_domains'),null,{max:50}))+card('UTM 링크 성과',table('utm',T('utm')),'<button class="lnk" data-a="go" data-v="utm">링크 만들기</button>')+'</div>';
}
function pageEnv(){
  var D=Object.keys(labs().dims||{}).filter(function(k){ return k!=='src'; }); if(D.indexOf(S.dim)<0)S.dim=D[0]||'dev';
  var chips='<div class="chips" role="group" aria-label="기기 구분">'+D.map(function(k){ return '<button data-a="dim" data-v="'+k+'" class="'+(S.dim===k?'on':'')+'" aria-pressed="'+(S.dim===k)+'">'+esc(labs().dims[k])+'</button>'; }).join('')+'</div>';
  var vt=T('visit_time'), heat='<div class="tw"><table class="heat"><thead><tr><th>시간대</th>'+WD.map(function(w){ return '<th>'+w[1]+'</th>'; }).join('')+'</tr></thead><tbody>', mx=0;
  vt.forEach(function(r){ if(r.sessions>mx)mx=r.sessions; });
  ['0_5','6_11','12_17','18_23'].forEach(function(h){ heat+='<tr><th>'+HR[h]+'</th>'+WD.map(function(w){ var x=vt.filter(function(r){ return r.hour===h&&r.weekday===w[0]; })[0], n=x?x.sessions:0, a=mx?n/mx:0; return '<td class="n" style="background:rgba(80,150,255,'+(0.08+a*0.6).toFixed(2)+')">'+num(n)+'</td>'; }).join('')+'</tr>'; });
  heat+='</tbody></table></div>';
  return chips+dimTables(S.dim)+card('접속 시간대·요일(페이지를 연 세션)',heat);
}
function pageFunnel(){
  return '<div class="g2">'+card('시작 퍼널(새 기기)',funnelBars())+card('여기서 멈춘다(세션 끝 화면)',table('stops',T('stops'),null,{max:40}))+'</div>'+'<div class="g2">'+segParts('src').fun+segParts('src').end+'</div>'+
    '<div class="g2">'+card('게임 연차별 이탈',table('years',T('years')))+card('첫 세션에서 첫 진행까지',table('fadv',T('first_advance')))+
    card('세션 끝 직전 화면 3개',table('pend',T('paths_end'),null,{max:30}))+card('첫 세션 경로',table('fpath',T('first_path'),null,{max:30}))+'</div>';
}
function pageFeat(){
  var F=T('features').slice().sort(function(a,b){ return (b.device_days_share||0)-(a.device_days_share||0); });
  return '<div class="g2">'+card('써 본 기기·일 비율',bars(F.map(function(r){ return {label:FEAT[r.feature]||r.feature,v:r.device_days_share||0}; }),function(x){ return pct(x.v); }))+
    card('기능 효과(쓴 날과 안 쓴 날, 상관관계)',table('eff',T('feature_effect'),['feature','days_used','days_not','ret1_used','ret1_not','ret7_used','ret7_not','play_s_used','play_s_not']))+'</div>'+
    card('기능 사용',table('feat',T('features')),'','wide')+'<div class="g2">'+card('사용 프로필',table('prof',T('profile'),null,{max:80}))+card('화면 방문',table('scr',T('screens'),null,{max:60}))+
    card('탭 재방문',table('rev',T('screen_revisit')))+card('메일 버튼',table('mail',T('mail_clicks'),null,{max:60}))+'</div>';
}
function pageRet(){
  var R=T('retention').slice().sort(function(a,b){ return a.cohort_week<b.cohort_week?-1:1; }).slice(-6), ks=['r1','r3','r7','r14','r30'];
  var cls=['c1','c2','c3','c4','c5','c6'];
  return card('처음 온 주별 복귀 곡선(1·3·7·14·30일)',lines(['1일','3일','7일','14일','30일'],R.map(function(r,i){ return {label:r.cohort_week+' ('+num(r.devices)+')',cls:cls[i%6],pts:ks.map(function(k){ return r[k]; })}; }),{pct:true,max:1,title:'복귀 곡선'}))+
    '<div class="g2">'+card('처음 온 주별',table('ret',T('retention')))+card('처음 버전별',table('retv',T('retention_ver')))+'</div>'+
    card('첫 유입별 복귀',table('sret-src2',T('segment_retention').filter(function(r){ return r.dimension==='src'; }),['value','devices','r1','r3','r7','r14','r30','b7']));
}
function pageErr(){
  var ser=S.d.kpi_series||[];
  return '<div class="g2">'+card('하루 오류 겪은 기기',lines(ser.map(function(r){ return r.day.slice(5); }),[{label:'오류 겪은 기기·일',cls:'c3',pts:ser.map(function(r){ return r.err_days; })}]))+
    card('지난주 대비 오류 묶음',table('ew',T('error_week'),null,{max:30}))+'</div>'+card('오류 묶음',table('errs',T('errors'),['message','location','count','devices','ended_after_rate','top_screen','first_day','last_day','versions','new_this_week','new_in_latest'],{max:60}),'','wide')+
    '<div class="g2">'+card('오류 직전 행동 3개',table('eb',T('error_before'),null,{max:40}))+card('로딩',table('boot',T('boot')))+'</div>';
}
function pageVer(){
  var V=T('ver_compare');
  return '<div class="g2">'+card('버전별 세션 100당 오류',bars(V.map(function(r){ return {label:r.ver,v:r.errors_per_100||0}; }),function(x){ return String(x.v); }))+
    card('버전별 새 기기 첫 진행률',bars(V.map(function(r){ return {label:r.ver,v:r.adv1_rate||0}; }),function(x){ return pct(x.v); }))+'</div>'+
    card('버전별 배포 전후',table('vc',V),'','wide')+card('지난주 대비',table('wc',T('week_compare')),'','wide');
}
function askText(){
  var d=S.d, pick=function(k,n){ return T(k).slice(0,n); };
  var J={period:{days:d.days,from:d.from,ver:d.ver||'all'},kpi:d.kpi,insights:(d.insights||[]).map(function(x){ return {text:untok(x.text),small:x.small,z:x.z}; }),
    sources:T('segments').filter(function(r){ return r.dimension==='src'; }),funnel:T('funnel'),stops:pick('stops',10),errors:pick('errors',10),week_compare:T('week_compare'),ver_compare:pick('ver_compare',5),
    retention:pick('retention',8),feature_effect:pick('feature_effect',15),utm:pick('utm',15)};
  return '프런트야구(웹 야구 단장 게임) 익명 플레이 통계 요약입니다. 아래 JSON을 보고 1) 가장 큰 이탈 지점과 원인 가설 3개, 2) 유입 경로별로 무엇을 다르게 할지, 3) 다음 배포에서 확인할 지표를 짧게 제안해 주세요. 표본이 30 미만인 비교는 참고만 해 주세요.\n\n'+JSON.stringify(J);
}
function pageExp(){
  var tabs=Object.keys(S.d.tables||{});
  return '<div class="g2">'+card('내보내기(현재 기간·버전)','<p class="muted">파일에 기기 번호·IP는 없습니다. 표 설명은 저장소 docs/claude/PLAY-INSIGHT-SCHEMA.md에 있습니다.</p><div class="row"><button class="btn" data-a="dl" data-v="zip">전체 zip</button><button class="btn" data-a="dl" data-v="json">전체 JSON</button></div><div class="row"><select data-c="tbl" aria-label="표">'+tabs.map(function(t){ return '<option>'+esc(t)+'</option>'; }).join('')+'</select><button class="btn" data-a="dl" data-v="csv">표 CSV</button></div>')+
    card('AI에 물어보기','<p class="muted">요약 JSON과 요청 문장을 클립보드에 복사합니다. 쓰는 AI 채팅에 붙여 넣으세요. 이 페이지는 외부 AI를 부르지 않습니다.</p><div class="row"><button class="btn pri" data-a="ask">복사하기</button></div><textarea readonly class="ask" aria-label="AI 요청문">'+esc(S.ask||askText())+'</textarea>')+'</div>';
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
function login(){
  return '<div class="login"><section class="card"><h1>프런트야구 통계</h1><p class="muted">관리자 키를 한 번 넣으면 이 기기의 이 브라우저에만 기억합니다. 키는 주소에 들어가지 않습니다.</p>'+
    '<label for="k">관리자 키</label><input id="k" type="password" autocomplete="off" spellcheck="false"><div class="row"><button class="btn pri" data-a="login">들어가기</button></div>'+(S.msg?'<p class="bad">'+esc(S.msg)+'</p>':'')+'</section></div>';
}
function shell(){
  var d=S.d, vers=d&&d.vers||[], pg=S.page;
  var top='<header class="top"><h1>프런트야구 통계</h1><div class="ctl"><span class="chips">'+[[7,'7일'],[30,'30일'],[90,'90일']].map(function(x){ return '<button data-a="days" data-v="'+x[0]+'" class="'+(S.days===x[0]?'on':'')+'" aria-pressed="'+(S.days===x[0])+'">'+x[1]+'</button>'; }).join('')+'</span>'+
    '<select data-c="ver" aria-label="버전"><option value="">모든 버전</option>'+vers.map(function(v){ return '<option value="'+esc(v.ver)+'"'+(S.ver===v.ver?' selected':'')+'>'+esc(v.ver)+(d&&v.ver===d.latest?' (최신)':'')+'</option>'; }).join('')+'</select>'+
    '<button class="btn" data-a="refresh"'+(S.st==='loading'?' disabled':'')+'>새로고침</button><button class="btn" data-a="logout">이 기기에서 로그아웃</button></div>'+
    '<span class="muted st">'+(S.st==='loading'?'받는 중…':d?new Date(d.at).toLocaleString('ko-KR')+' 기준':'')+'</span></header>';
  var nav='<nav class="menu" aria-label="메뉴">'+MENU.map(function(m){ return '<a href="#'+m[0]+'" class="'+(pg===m[0]?'on':'')+'"'+(pg===m[0]?' aria-current="page"':'')+'>'+m[1]+'</a>'; }).join('')+'</nav>';
  var body=!d?'<p class="muted">'+(S.err?esc(S.err):'불러오는 중입니다.')+'</p>':
    pg==='src'?pageSrc():pg==='funnel'?pageFunnel():pg==='feat'?pageFeat():pg==='ret'?pageRet():pg==='env'?pageEnv():pg==='err'?pageErr():pg==='ver'?pageVer():pg==='exp'?pageExp():pg==='utm'?pageUtm():pageOverview();
  return '<div class="app">'+top+nav+'<main id="main" class="pg-'+pg+'">'+(S.err&&d?'<p class="bad">'+esc(S.err)+'</p>':'')+'<h2>'+esc((MENU.filter(function(m){ return m[0]===pg; })[0]||MENU[0])[1])+'</h2>'+body+'</main></div>';
}
function render(){ var root=document.getElementById('app'), m=document.getElementById('main'), y=m?m.scrollTop:0; root.innerHTML=S.key?shell():login(); var n=document.getElementById('main'); if(n&&S.keep)n.scrollTop=y; S.keep=false; var on=document.querySelector('.menu a.on'); if(on&&innerWidth<820&&on.scrollIntoView)on.scrollIntoView({block:'nearest',inline:'center'}); if(!S.key){ var k=document.getElementById('k'); if(k)k.focus(); } }
function api(p){ return fetch(p,{headers:{Authorization:'Bearer '+S.key},cache:'no-store',credentials:'same-origin'}); }
function load(){
  S.st='loading'; render();
  return api('/api/v1/admin/insight?days='+S.days+(S.ver?'&ver='+encodeURIComponent(S.ver):'')).then(function(r){
    if(r.status===401||r.status===403){ try{ localStorage.removeItem(KEY); }catch(e){} S.key=''; S.d=null; S.st=''; S.msg='키가 맞지 않습니다. 다시 넣어 주세요.'; render(); return; }
    return r.json().then(function(j){ if(!r.ok){ S.st='err'; S.err='집계를 받지 못했습니다('+r.status+').'; render(); return; } S.d=j; S.st='ok'; S.err=''; S.ask=''; try{ localStorage.setItem(KEY,S.key); }catch(e){} render(); });
  }).catch(function(){ S.st='err'; S.err='서버에 닿지 못했습니다. 잠시 뒤 새로고침해 주세요.'; render(); });
}
function copy(t){ if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t); return Promise.reject(); }
function dl(fmt){
  var t=(document.querySelector('[data-c="tbl"]')||{}).value||'segments', q='days='+S.days+(S.ver?'&ver='+encodeURIComponent(S.ver):'')+'&format='+fmt+(fmt==='csv'?'&table='+encodeURIComponent(t):'');
  api('/api/v1/admin/insight/export?'+q).then(function(r){ if(!r.ok)throw 0; var cd=r.headers.get('Content-Disposition')||'', m=/filename="?([^";]+)/.exec(cd); return r.blob().then(function(b){ var a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=m?m[1]:'play-insight.'+fmt; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1000); }); })
    .catch(function(){ S.err='내보내기를 받지 못했습니다.'; render(); });
}
var ACT={
  login:function(){ var v=(document.getElementById('k')||{}).value||''; v=v.trim(); if(!v){ S.msg='키를 넣어 주세요.'; render(); return; } S.key=v; S.msg=''; load(); },
  logout:function(){ try{ localStorage.removeItem(KEY); localStorage.removeItem(GAMEKEY); }catch(e){} S.key=''; S.d=null; S.msg='이 기기에서 관리자 키를 지웠습니다(게임 관리자 탭 포함).'; render(); },
  days:function(b){ S.days=+b.dataset.v||7; load(); }, refresh:function(){ load(); },
  sort:function(b){ var id=b.dataset.t, k=b.dataset.k, s=S.sort[id]; S.sort[id]=s&&s.k===k?{k:k,dir:-s.dir}:{k:k,dir:-1}; S.keep=true; render(); },
  go:function(b){ if(b.dataset.d)S.dim=b.dataset.d; location.hash='#'+b.dataset.v; },
  dim:function(b){ S.dim=b.dataset.v; S.keep=true; render(); },
  dl:function(b){ dl(b.dataset.v); },
  ask:function(){ var t=askText(); S.ask=t; copy(t).then(function(){ S.err=''; alertMsg('복사했습니다. AI 채팅에 붙여 넣으세요.'); },function(){ var a=document.querySelector('textarea.ask'); if(a){ a.select(); } alertMsg('아래 글을 길게 눌러 복사해 주세요.'); }); },
  utmCopy:function(){ var o=document.getElementById('utmOut'); copy(o.value).then(function(){ setMsg('utmMsg','복사했습니다.'); },function(){ o.select(); setMsg('utmMsg','선택한 주소를 복사해 주세요.'); }); }
};
function setMsg(id,t){ var e=document.getElementById(id); if(e)e.textContent=t; }
function alertMsg(t){ var e=document.querySelector('.pg-exp .card:last-child header'); if(e){ var s=e.querySelector('.ok')||document.createElement('span'); s.className='ok'; s.textContent=t; e.appendChild(s); } }
document.addEventListener('click',function(ev){ var b=ev.target.closest('[data-a]'); if(!b)return; var f=ACT[b.dataset.a]; if(f){ ev.preventDefault(); f(b); } });
document.addEventListener('keydown',function(ev){ if(ev.key==='Enter'&&ev.target&&ev.target.id==='k'){ ev.preventDefault(); ACT.login(); } });
document.addEventListener('change',function(ev){ var c=ev.target.dataset&&ev.target.dataset.c; if(c==='ver'){ S.ver=ev.target.value; load(); } else if(c==='us'||c==='um'){ S.utm[c==='us'?'s':'m']=ev.target.value; var o=document.getElementById('utmOut'); if(o)o.value=utmLink(); } });
document.addEventListener('input',function(ev){ if(ev.target.dataset&&ev.target.dataset.i==='uc'){ S.utm.c=ev.target.value; var o=document.getElementById('utmOut'); if(o)o.value=utmLink(); } });
function route(){ var h=String(location.hash||'').slice(1); S.page=MENU.some(function(m){ return m[0]===h; })?h:'overview'; if(S.key)render(); var m=document.getElementById('main'); if(m)m.scrollTop=0; }
window.addEventListener('hashchange',route);
try{ S.key=localStorage.getItem(KEY)||localStorage.getItem(GAMEKEY)||''; }catch(e){ S.key=''; }
route(); if(S.key)load(); else render();
window.__stats=S;
})();
`;
