/* /stats shared library (12-19 part 3: the whole GA4 dashboard merged in). Served as /stats/lib.js, loaded before /stats/ga4.js and /stats/app.js.
   The three files are plain classic scripts that share globals (no module system, no external library, CSP script-src 'self').
   Inside String.raw: never a backtick or a dollar-brace (tools/check-logic.js checks).
   Here: state S, formatting, sortable/filterable tables with CSV copy, own SVG charts (lines with the previous period dashed, value labels,
   bands and markers; sorted bars; drop-off waterfall; heat tables; bubbles), one tooltip for every chart, and the two-proportion test
   that the worker's weekly insights use (same constants, injected as IJ by worker/stats/page.js). */
export const LIB_JS = String.raw`'use strict';
var GA_BASE='https://kkhkkh20-bit.github.io/frontga4/', MIN_N=IJ.MIN_N;
var S={key:'', days:30, cmp:true, ver:'', d:null, st:'', err:'', page:'overview', dim:'dev', sort:{}, flt:{}, g:{}, utm:{s:'naver_cafe', m:'notice', c:''}, msg:'', ask:'', theme:'auto', ga:{st:'idle'}, escr:'', fix:-1, fixMsg:''};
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
var PCT=/^(s_.+|f_.+|r\d+|rate|share|.*_rate|.*_share|ret\d+_(used|not))$/, SEC=/(_s|_s_used|_s_not|_s_per_day)$/, GPCT=/(_pct|^pct)$/, GMIN=/(_min|min_per_session)$/;

function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function num(n){ return n==null||n===''||isNaN(+n)?'-':(+n).toLocaleString('ko-KR'); }
function pct(x){ return x==null?'-':(Math.round(x*1000)/10)+'%'; }
function p1(x){ return x==null||isNaN(+x)?'-':(+x).toFixed(1)+'%'; }
function secs(s){ if(s==null)return '-'; s=Math.round(s); if(s<60)return s+'초'; if(s<3600)return Math.floor(s/60)+'분'+(s%60?' '+s%60+'초':''); return Math.floor(s/3600)+'시간 '+Math.round(s%3600/60)+'분'; }
function secShort(s){ s=Math.round(s||0); return s<60?s+'초':s<3600?Math.round(s/60)+'분':(Math.round(s/360)/10)+'시간'; }
function labs(){ return (S.d&&S.d.seg_labels)||{dims:{}}; }
function segVal(dim,v){ var L=labs()[dim]; return L&&L[v]!=null?L[v]:v; }
function scr(id){ var s=String(id==null?'':id), p=s.split(':'); return SCR[s]||(SCR[p[0]]?SCR[p[0]]+(p[1]?' › '+p[1]:''):s); }
function untok(t){ return String(t==null?'':t).replace(/\[\[(scr|feat):([^\]]+)\]\]/g,function(m,k,v){ return k==='feat'?(FEAT[v]||v):scr(v); }); }
function md(d){ return String(d||'').slice(5).replace('-','.'); }
function sum(a,f){ var s=0; (a||[]).forEach(function(x,i){ var v=f?f(x,i):x; if(v!=null&&!isNaN(+v))s+=+v; }); return s; }
function mean(a){ var L=(a||[]).filter(function(v){ return v!=null&&!isNaN(v); }); return L.length?sum(L)/L.length:null; }
function sdev(a){ var m=mean(a), L=(a||[]).filter(function(v){ return v!=null; }); if(L.length<2)return 0; return Math.sqrt(sum(L,function(v){ return (v-m)*(v-m); })/(L.length-1)); }
function r1(x){ return x==null||isNaN(x)?null:Math.round(x*10)/10; }
function cell(k,v,row){
  if(v==null||v==='')return '-';
  if(v&&typeof v==='object'&&v.href)return '<a href="'+esc(v.href)+'" target="_blank" rel="noopener noreferrer">'+esc(v.text)+'</a>';
  if(k==='change'&&row&&row.metric){ if(/rate$/.test(row.metric))return (v>0?'+':'')+(Math.round(v*1000)/10)+'%p'; return (v>0?'+':'')+Math.round(v*100)+'%'; }
  if(k==='this_week'||k==='last_week'){ if(row&&/rate$/.test(row.metric))return pct(v); if(row&&row.metric==='play_s_per_day')return secs(v); }
  if(GPCT.test(k)&&typeof v==='number')return p1(v);
  if(GMIN.test(k)&&typeof v==='number')return v.toFixed(1)+'분';
  if(PCT.test(k)&&typeof v==='number')return pct(v);
  if(SEC.test(k)&&typeof v==='number')return secs(v);
  if(k==='step')return STEP[v]||esc(v); if(k==='feature')return FEAT[v]||esc(v);
  if(k==='screen'||k==='top_screen'||k==='first_end_screen'||k==='tab')return esc(scr(v));
  if(k==='source')return esc(segVal('src',v)); if(k==='hour')return HR[v]||esc(v); if(k==='weekday'){ for(var i=0;i<WD.length;i++)if(WD[i][0]===v)return WD[i][1]; return esc(v); }
  if(k==='metric')return WK[v]||esc(v); if(k==='utm_source')return USRC[v]||esc(v); if(k==='utm_medium')return UMED[v]||esc(v);
  if(k==='value'&&row&&row.dimension)return esc(segVal(row.dimension,v)); if(k==='dimension')return esc((labs().dims||{})[v]||v);
  if(k==='significant'||k==='spike'||k==='new_this_week'||k==='new_in_latest'||k==='stuck')return v?'예':'';
  if(typeof v==='number')return num(v);
  return esc(v);
}
function plain(h){ return String(h==null?'':h).replace(/<[^>]*>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'); }
/* tables: sortable (header buttons), filterable (text box, matches any shown cell) and copyable as CSV; id keeps the sort and the filter.
   cols default to the keys of the first row. Rows over opt.max are cut after sort and filter (the CSV has every matching row). */
var TB={};
function tRows(id){ var t=TB[id]; if(!t)return []; var s=S.sort[id], R=t.rows.slice(), q=String(S.flt[id]||'').trim().toLowerCase();
  if(s)R.sort(function(a,b){ var x=a[s.k], y=b[s.k]; if(x&&x.text!=null)x=x.text; if(y&&y.text!=null)y=y.text; if(x==null&&y==null)return 0; if(x==null)return 1; if(y==null)return -1; var c=typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'ko'); return s.dir*c; });
  if(q)R=R.filter(function(r){ return t.cols.some(function(k){ return plain(cell(k,r[k],r)).toLowerCase().indexOf(q)>=0; }); });
  return R; }
function csvOf(id){ var t=TB[id]; if(!t)return ''; var q=function(x){ x=String(x==null?'':x); return /[",\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x; };
  return [t.cols.map(function(k){ return q(LBL[k]||k); }).join(',')].concat(tRows(id).map(function(r){ return t.cols.map(function(k){ var v=r[k]; if(v&&v.text!=null)v=v.href||v.text; return q(typeof v==='number'?v:plain(cell(k,v,r))); }).join(','); })).join('\n'); }
function tbar(id,n){ return '<div class="tbar"><input type="search" data-f="'+esc(id)+'" value="'+esc(S.flt[id]||'')+'" placeholder="표에서 찾기" aria-label="표에서 찾기"><span class="muted tn">'+num(n)+'줄</span><button class="lnk" data-a="csv" data-t="'+esc(id)+'">CSV 복사</button></div>'; }
function table(id,rows,cols,opt){
  opt=opt||{}; rows=rows||[]; if(!rows.length)return empty(opt.empty);
  cols=cols||Object.keys(rows[0]); TB[id]={rows:rows,cols:cols}; var s=S.sort[id], R=tRows(id), all=R.length;
  if(opt.max)R=R.slice(0,opt.max);
  var h=tbar(id,all)+'<div class="tw" data-tw="'+esc(id)+'"><table><thead><tr>'+cols.map(function(k){ var on=s&&s.k===k; return '<th><button data-a="sort" data-t="'+esc(id)+'" data-k="'+k+'" class="'+(on?'on':'')+'" aria-sort="'+(on?(s.dir>0?'ascending':'descending'):'none')+'">'+esc(LBL[k]||k)+(on?(s.dir>0?' ▲':' ▼'):'')+'</button></th>'; }).join('')+'</tr></thead><tbody>';
  h+=R.map(function(r){ return '<tr>'+cols.map(function(k){ var v=r[k]; return '<td class="'+(typeof v==='number'?'n':'')+'">'+cell(k,v,r)+'</td>'; }).join('')+'</tr>'; }).join('');
  return h+'</tbody></table></div>'+(opt.max&&all>opt.max?'<p class="note">위 '+num(opt.max)+'줄만 보입니다. 찾기·정렬·CSV는 '+num(all)+'줄 전체에 적용됩니다.</p>':'');
}
/* heat table: rows [{label, key}], cols [{k, label}], get(row,col) -> {v, t?, tip?} ; o {norm:'row'|'col'|'all', id (CSV), fmt} */
function heat(id,rows,cols,get,o){
  o=o||{}; if(!rows.length||!cols.length)return empty(o.empty);
  var G=rows.map(function(r){ return cols.map(function(c){ return get(r,c)||null; }); }), mx={}, all=0;
  G.forEach(function(L,i){ L.forEach(function(x,j){ if(!x||x.v==null)return; var v=+x.v; all=Math.max(all,v); mx['r'+i]=Math.max(mx['r'+i]||0,v); mx['c'+j]=Math.max(mx['c'+j]||0,v); }); });
  var fmt=o.fmt||num, flat=[];
  var h='<div class="tbar"><span class="muted tn">'+(o.norm==='row'?'줄마다 가장 큰 값을 가장 진하게':o.norm==='col'?'칸(열)마다 가장 큰 값을 가장 진하게':'전체에서 가장 큰 값을 가장 진하게')+'</span><button class="lnk" data-a="csv" data-t="'+esc(id)+'">CSV 복사</button></div><div class="tw"><table class="heat"><thead><tr><th>'+esc(o.corner||'')+'</th>'+cols.map(function(c){ return '<th>'+esc(c.label)+'</th>'; }).join('')+'</tr></thead><tbody>';
  rows.forEach(function(r,i){ var fr={}; fr[o.corner||'구분']=r.label; h+='<tr><th>'+esc(r.label)+'</th>'+cols.map(function(c,j){ var x=G[i][j]; fr[c.label]=x&&x.v!=null?x.v:'';
      if(!x||x.v==null)return '<td class="n na">'+(x&&x.t?esc(x.t):'')+'</td>'; var m=o.norm==='row'?mx['r'+i]:o.norm==='col'?mx['c'+j]:all, a=m?+x.v/m:0;
      return '<td class="n'+(a>0.62?' hi':'')+'" style="--a:'+(0.04+a*0.66).toFixed(2)+'" data-tip="'+esc(x.tip||(r.label+' · '+c.label+': '+fmt(x.v)))+'">'+esc(x.t!=null?x.t:fmt(x.v))+'</td>'; }).join('')+'</tr>'; flat.push(fr); });
  TB[id]={rows:flat,cols:[o.corner||'구분'].concat(cols.map(function(c){ return c.label; }))};
  return h+'</tbody></table></div>';
}

/* ---------- charts (own SVG) ---------- */
var CH={}, chN=0;
function empty(t){ return '<div class="empty" role="status"><b>아직 모인 기록이 없습니다</b><span>'+esc(t||'기간을 늘리거나 버전 필터를 풀어 보세요.')+'</span></div>'; }
function small(n,always){ return n!=null&&n<MIN_N||always?'<em class="sm" data-tip="분모가 '+MIN_N+' 미만이라 우연으로 크게 흔들릴 수 있습니다">표본 적음</em>':''; }
function hlp(t){ return '<details class="hlp"><summary aria-label="도움말" title="도움말">?</summary><div class="hlpb">'+t+'</div></details>'; }
function niceStep(x){ if(!(x>0))return 1; var e=Math.pow(10,Math.floor(Math.log(x)/Math.LN10)), f=x/e; return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e; }
function cw(){ var m=document.getElementById('main'), w=m&&m.clientWidth?m.clientWidth:innerWidth; return w; }
/* line chart. series [{label, c:'s1'..'s6'|'pv', pts:[number|null], dash}] ; o {fmt, tick, unit, max, min, tipX, h, w, title, empty, legend,
   band:{lo:[],hi:[]}, marks:[null|'good'|'bad'|'out'], vmarks:[{i, hot}], tipExtra(i) -> html, vlab:false} */
function lineChart(xs,series,o){
  o=o||{}; var all=[]; series.forEach(function(s){ s.pts.forEach(function(v){ if(v!=null)all.push(v); }); }); if(o.band)o.band.hi.concat(o.band.lo).forEach(function(v){ if(v!=null)all.push(v); });
  if(!xs.length||!all.length||all.every(function(v){ return v===0; }))return empty(o.empty);
  var W=o.w||(cw()<700?360:640),H=o.h||(W<500?190:210),L=48,R=30,T=14,B=24, mn=o.min!=null?o.min:Math.min(0,Math.min.apply(null,all)), mx=o.max||Math.max.apply(null,all), st=niceStep((mx-mn)/4), top=o.max||st*Math.ceil(mx/st), bot=o.min!=null?o.min:mn<0?-st*Math.ceil(-mn/st):0, fmt=o.fmt||num, tk=o.tick||fmt, n=xs.length;
  if(!o.fmt&&st<1&&all.every(function(v){ return v===Math.round(v); })){ st=1; top=Math.max(1,Math.ceil(mx)); } /* counts: whole-number ticks */
  if(!(top>bot))top=bot+1;
  var X=function(i){ return L+(n>1?i*(W-L-R)/(n-1):(W-L-R)/2); }, Y=function(v){ return T+(H-T-B)*(1-(v-bot)/(top-bot)); }, id='c'+(++chN);
  CH[id]={X:X,Y:Y,n:n,W:W,L:L,R:R,xs:o.tipX||xs,series:series,fmt:fmt,sfx:o.sfx!=null?o.sfx:!o.fmt&&o.unit&&o.unit.length<=3?o.unit.replace('명·대',''):'',extra:o.tipExtra};
  var g='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.title||'추이')+'">';
  for(var t=bot;t<=top+1e-9;t+=o.max?(top-bot)/4:st){ var y=Y(t); g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y.toFixed(1)+'" y2="'+y.toFixed(1)+'" class="grid'+(t===0?' base':'')+'"/><text x="'+(L-6)+'" y="'+(y+4).toFixed(1)+'" class="ax" text-anchor="end">'+esc(tk(t))+'</text>'; }
  var lab=n<=8?xs.map(function(x,i){ return i; }):[0,1,2,3,4,5].map(function(k){ return Math.round(k*(n-1)/5); });
  lab.forEach(function(i,j){ if(j&&i===lab[j-1])return; g+='<text x="'+X(i).toFixed(1)+'" y="'+(H-6)+'" class="ax" text-anchor="'+(n>1&&i===0?'start':n>1&&i===n-1?'end':'middle')+'">'+esc(xs[i])+'</text>'; });
  if(o.vmarks)o.vmarks.forEach(function(m){ if(m.i<0||m.i>=n)return; var x=X(m.i).toFixed(1); g+='<line class="vm'+(m.hot?' hot':'')+'" x1="'+x+'" x2="'+x+'" y1="'+T+'" y2="'+(H-B)+'"/><rect class="vmb'+(m.hot?' hot':'')+'" x="'+(X(m.i)-3).toFixed(1)+'" width="6" y="'+(H-B-Math.max(2,m.n||2)*3)+'" height="'+(Math.max(2,m.n||2)*3)+'"/>'; });
  if(o.band){ var up='', dn=''; o.band.hi.forEach(function(v,i){ if(v!=null)up+=(up?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)+' '; }); for(var i2=n-1;i2>=0;i2--){ var v2=o.band.lo[i2]; if(v2!=null)dn+='L'+X(i2).toFixed(1)+' '+Y(Math.max(bot,v2)).toFixed(1)+' '; } if(up)g+='<path class="bandA" d="'+up+dn+'Z"/>'; }
  var vl=[];
  series.forEach(function(s){ var d='', pen=false; s.pts.forEach(function(v,i){ if(v==null){ pen=false; return; } d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)+' '; pen=true; });
    g+='<path d="'+d+'" class="ln '+(s.c||'s1')+(s.dash?' dash':'')+'"/>'; if(n<=14||s.pts.filter(function(v){ return v!=null; }).length===1)s.pts.forEach(function(v,i){ if(v!=null)g+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(v).toFixed(1)+'" r="3.2" class="pt '+(s.c||'s1')+'"/>'; });
    if(o.vlab!==false&&!s.dash){ var li=-1, mi=-1; s.pts.forEach(function(v,i){ if(v==null)return; li=i; if(mi<0||v>s.pts[mi])mi=i; }); if(li>=0)vl.push([li,s.pts[li],s.c]); if(mi>=0&&mi!==li&&n>3)vl.push([mi,s.pts[mi],s.c]); } });
  if(o.marks)o.marks.forEach(function(m,i){ var v=series[0].pts[i]; if(m&&v!=null)g+='<circle class="mk '+m+'" r="5.5" cx="'+X(i).toFixed(1)+'" cy="'+Y(v).toFixed(1)+'"/>'; });
  var used=[]; vl.slice(0,6).forEach(function(a){ var x=X(a[0]), y=Y(a[1])-7; if(used.some(function(u){ return Math.abs(u[0]-x)<34&&Math.abs(u[1]-y)<11; }))y+=20; if(y<10)y=Y(a[1])+15; used.push([x,y]);
    g+='<text class="vl '+(a[2]||'s1')+'" x="'+Math.min(W-2,Math.max(L+2,x)).toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+(x>W-R-20?'end':x<L+20?'start':'middle')+'">'+esc(fmt(a[1]))+'</text>'; });
  g+='<line class="hv" x1="0" x2="0" y1="'+T+'" y2="'+(H-B)+'" style="opacity:0"/>'+series.map(function(s,k){ return '<circle class="hd '+(s.c||'s1')+'" r="5" cx="-20" cy="-20" data-k="'+k+'"/>'; }).join('')+'</svg>';
  return '<div class="cw" data-ch="'+id+'">'+g+'</div><div class="lg">'+(o.unit?'<span class="un">단위: '+esc(o.unit)+'</span>':'')+(series.length>1||o.legend?series.map(function(s){ return '<span class="k '+(s.c||'s1')+(s.dash?' dash':'')+'">'+esc(s.label)+'</span>'; }).join(''):'')+(o.note?'<span>'+esc(o.note)+'</span>':'')+'</div>';
}
function tipEl(){ var t=document.getElementById('tip'); if(!t){ t=document.createElement('div'); t.id='tip'; t.className='tip'; t.setAttribute('role','tooltip'); document.body.appendChild(t); } return t; }
function hideTip(){ var t=document.getElementById('tip'); if(t)t.style.display='none'; var h=document.querySelectorAll('.cw .hv'); for(var i=0;i<h.length;i++)h[i].style.opacity=0; }
function place(t,ev){ var tw=t.offsetWidth, th=t.offsetHeight, px=ev.clientX+14, py=ev.clientY-th-10; if(px+tw>innerWidth-6)px=ev.clientX-tw-14; if(px<6)px=6; if(py<6)py=ev.clientY+16; if(py+th>innerHeight-6)py=innerHeight-th-6; t.style.left=px+'px'; t.style.top=py+'px'; }
function hover(ev){
  var tg=ev.target&&ev.target.closest?ev.target:null, w=tg&&tg.closest('.cw'), c=w&&CH[w.dataset.ch];
  if(!c){ var e=tg&&tg.closest('[data-tip]'); if(!e){ hideTip(); return; } var t0=tipEl(), L0=String(e.getAttribute('data-tip')).split('\n'); t0.innerHTML='<div class="th">'+esc(L0[0])+'</div>'+L0.slice(1).map(function(x){ return '<div>'+esc(x)+'</div>'; }).join(''); t0.style.display='block'; place(t0,ev); return; }
  var svg=w.querySelector('svg'), r=svg.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width*c.W, i=c.n>1?Math.round((x-c.L)/((c.W-c.L-c.R)/(c.n-1))):0; i=Math.max(0,Math.min(c.n-1,i));
  var X=c.X(i), hv=svg.querySelector('.hv'); hv.setAttribute('x1',X); hv.setAttribute('x2',X); hv.style.opacity=1;
  var rows=[]; c.series.forEach(function(s,k){ var v=s.pts[i], d=svg.querySelector('.hd[data-k="'+k+'"]'); if(d){ d.setAttribute('cx',v==null?-20:X); d.setAttribute('cy',v==null?-20:c.Y(v)); }
    rows.push('<div><i class="sw '+(s.c||'s1')+(s.dash?' dash':'')+'"></i>'+esc(s.label)+'<b>'+(v==null?'-':esc(c.fmt(v)+c.sfx))+'</b></div>'); });
  var t=tipEl(); t.innerHTML='<div class="th">'+esc(c.xs[i])+'</div>'+rows.join('')+(c.extra?c.extra(i)||'':''); t.style.display='block'; place(t,ev);
}
/* sorted horizontal bars: items [{label, v, n?, a?, d?, tip?, c?}] ; o {fmt(x), top, other:'sum'|'max'|false, sort, max} */
function hbars(items,o){
  o=o||{}; var L=items.filter(function(x){ return x.v!=null; }); if(!L.length||L.every(function(x){ return !x.v; }))return empty(o.empty);
  if(o.sort!==false)L=L.slice().sort(function(a,b){ return b.v-a.v; });
  var top=o.top||8, fmt=o.fmt||function(x){ return num(x.v); };
  if(L.length>top+1&&o.other!==false){ var rest=L.slice(top); L=L.slice(0,top);
    if(o.other==='max')L.push({label:'기타 '+rest.length+'개',v:rest[0].v,oth:1,txt:'각 '+(o.fmtV?o.fmtV(rest[0].v):num(rest[0].v))+' 이하'});
    else L.push({label:'기타 '+rest.length+'개',v:rest.reduce(function(s,x){ return s+x.v; },0),oth:1}); }
  var mx=o.max||Math.max.apply(null,L.map(function(x){ return x.v; }))||1;
  return '<div class="bars">'+L.map(function(x){ var w=Math.max(x.v>0?1:0,Math.min(100,x.v/mx*100)), tx=x.txt||fmt(x), at=x.a?' data-a="'+x.a+'" data-v="'+esc(x.d)+'" tabindex="0" role="button"':'';
    return '<div class="bar'+(x.oth?' oth':'')+(x.on?' on':'')+'"'+at+' data-tip="'+esc(x.tip||(x.label+'\n'+tx))+'"><span class="bl">'+esc(x.label)+(x.n!=null?small(x.n):'')+'</span><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="100" height="10" rx="2" class="bg"/><rect x="0" y="0" width="'+w.toFixed(2)+'" height="10" rx="2" class="fg'+(x.c?' '+x.c:'')+'"/></svg><span class="bv">'+esc(tx)+'</span></div>'; }).join('')+'</div>';
}
/* drop-off waterfall: rows [{label, n}] in order. Blue = still there (share of the first step), red = lost since the step before; o {unit} */
function funnel(rows,o){
  o=o||{}; var u=o.unit||'대'; rows=rows.filter(function(r){ return r.n!=null; }); if(!rows.length||!rows[0].n)return empty(o.empty||'새 기기가 첫 화면에 온 기록이 아직 없습니다.');
  var f=rows[0].n, big=-1, bi=-1; rows.forEach(function(r,i){ if(i&&rows[i-1].n>0&&!r.skip){ var d=1-r.n/rows[i-1].n; if(d>big){ big=d; bi=i; } } });
  return (f<MIN_N?'<p class="note">'+small(f,1)+' 첫 단계 '+num(f)+u+': 비율이 크게 흔들릴 수 있습니다.</p>':'')+'<ol class="fun wf">'+rows.map(function(r,i){ var w=Math.max(r.n>0?1:0,Math.min(100,r.n/f*100)), drop='', pw=w;
    if(i){ var p=rows[i-1].n, d=p>0?1-r.n/p:null; pw=Math.min(100,p/f*100); drop='<li class="drop'+(i===bi&&big>0?' big':'')+'" aria-label="이탈">'+(d==null?'-':d<0?'↑ 늘어남 '+pct(-d):'↓ 이탈 '+pct(d)+' ('+num(Math.max(0,p-r.n))+u+')')+(i===bi&&big>0?' <em class="tag">가장 큰 이탈</em>':'')+(r.note?' <span class="muted">'+esc(r.note)+'</span>':'')+'</li>'; }
    return drop+'<li class="fs" data-tip="'+esc(r.label+'\n'+num(r.n)+u+' · 첫 단계의 '+pct(r.n/f)+(i&&rows[i-1].n?'\n앞 단계의 '+pct(r.n/rows[i-1].n):''))+'"><span class="bl">'+esc(r.label)+'</span><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="100" height="10" rx="2" class="bg"/>'+(i&&pw>w?'<rect x="'+w.toFixed(2)+'" y="0" width="'+(pw-w).toFixed(2)+'" height="10" class="dr"/>':'')+'<rect x="0" y="0" width="'+w.toFixed(2)+'" height="10" rx="2" class="fg"/></svg><span class="bv">'+num(r.n)+u+' · '+pct(r.n/f)+'</span></li>'; }).join('')+'</ol><div class="lg"><span class="k s1">남은 수(첫 단계 대비)</span><span class="k dr">앞 단계에서 줄어든 몫</span></div>';
}
/* bubbles: pts [{label, x, y, r, tip}] in % ; o {xl, yl} */
function bubbles(pts,o){
  o=o||{}; if(!pts.length)return empty(o.empty);
  var W=cw()<700?360:640, H=260, L=44, R=16, T=16, B=34, xs=pts.map(function(p){ return p.x; }), ys=pts.map(function(p){ return p.y; }), rm=Math.max.apply(null,pts.map(function(p){ return p.r; }))||1;
  var x0=Math.max(0,Math.floor((Math.min.apply(null,xs)-5)/10)*10), x1=Math.min(100,Math.ceil((Math.max.apply(null,xs)+5)/10)*10), y1=Math.min(100,Math.ceil((Math.max.apply(null,ys)+5)/10)*10);
  if(x1<=x0)x1=x0+10; if(y1<=0)y1=10;
  var X=function(v){ return L+(v-x0)/(x1-x0)*(W-L-R); }, Y=function(v){ return T+(1-v/y1)*(H-T-B); }, g='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.title||'거품 그래프')+'">';
  for(var t=0;t<=y1+1e-9;t+=y1/4){ g+='<line class="grid'+(t===0?' base':'')+'" x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'"/><text class="ax" x="'+(L-6)+'" y="'+(Y(t)+4).toFixed(1)+'" text-anchor="end">'+Math.round(t)+'%</text>'; }
  for(var u=x0;u<=x1+1e-9;u+=(x1-x0)/5)g+='<text class="ax" x="'+X(u).toFixed(1)+'" y="'+(H-18)+'" text-anchor="middle">'+Math.round(u)+'%</text>';
  g+='<text class="ax" x="'+(W-R)+'" y="'+(H-3)+'" text-anchor="end">가로: '+esc(o.xl||'')+' →</text><text class="ax" x="'+(L+4)+'" y="10">세로: '+esc(o.yl||'')+'</text>';
  pts.slice().sort(function(a,b){ return b.r-a.r; }).forEach(function(p,i){ var rr=4+Math.sqrt(p.r/rm)*Math.min(30,W/20); g+='<g data-tip="'+esc(p.tip||p.label)+'"><circle class="bub c'+(i%6+1)+'" cx="'+X(p.x).toFixed(1)+'" cy="'+Y(p.y).toFixed(1)+'" r="'+rr.toFixed(1)+'"/>'+(i<7?'<text class="vl" x="'+X(p.x).toFixed(1)+'" y="'+(Y(p.y)-rr-3).toFixed(1)+'" text-anchor="middle">'+esc(p.label)+'</text>':'')+'</g>'; });
  return '<div class="cw0">'+g+'</svg></div><div class="lg"><span>거품 크기 = 방문자 수, 위 7개만 이름 표시(나머지는 올리면 보입니다)</span></div>';
}
/* sparkline of a series; the window (last w points) is shaded */
function spark(vals,w,lab,fmt){
  var P=(vals||[]).map(function(v){ return v==null?null:+v; }), ok=P.filter(function(v){ return v!=null; }); if(ok.length<2)return '';
  var W=100,H=24,mx=Math.max.apply(null,ok), mn=Math.min.apply(null,ok), rg=mx-mn||1, n=P.length, X=function(i){ return i*(W-4)/(n-1)+2; }, Y=function(v){ return H-3-(v-mn)/rg*(H-6); }, d='', pen=false;
  P.forEach(function(v,i){ if(v==null){ pen=false; return; } d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)+' '; pen=true; });
  var b=w&&w<n?'<rect x="'+X(n-w).toFixed(1)+'" y="0" width="'+(W-X(n-w)).toFixed(1)+'" height="'+H+'" class="band"/>':'', last=P[n-1];
  return '<svg class="spk" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="'+esc(lab+': '+(fmt||num)(mn)+'~'+(fmt||num)(mx))+'">'+b+'<path d="'+d+'"/>'+(last!=null?'<circle cx="'+X(n-1).toFixed(1)+'" cy="'+Y(last).toFixed(1)+'" r="2"/>':'')+'</svg>';
}
function card(title,body,extra,cls){ return '<section class="card'+(cls?' '+cls:'')+'"><header><h3>'+esc(title)+'</h3>'+(extra||'')+'</header>'+body+'</section>'; }
/* two-proportion test, same rules as the worker's weekly insights (worker/v1/insight3.js judge: constants injected as IJ) */
function z2(x1,n1,x2,n2){ if(!(n1>0&&n2>0))return 0; var p=(x1+x2)/(n1+n2), se=Math.sqrt(p*(1-p)*(1/n1+1/n2)); return se>0?(x1/n1-x2/n2)/se:0; }
function zPois(a,b){ return a+b>0?(a-b)/Math.sqrt(a+b):0; }
function judge(x1,n1,x2,n2){ if(!(n1>0&&n2>0))return {v:'',z:0}; var a=x1/n1, b=x2/n2, z=z2(x1,n1,x2,n2), d=Math.abs(a-b), hi=Math.max(a,b), lo=Math.min(a,b), ratio=lo>0?hi/lo:Infinity, N=n1+n2, p=(x1+x2)/N;
  if(n1>=IJ.MIN_N&&n2>=IJ.MIN_N&&p*N>=5&&(1-p)*N>=5)return {v:Math.abs(z)>=IJ.Z_SIG&&d>=IJ.MIN_DIFF&&ratio>=IJ.MIN_RATIO?'sig':'',z:z};
  if(Math.min(n1,n2)>=IJ.SMALL_N&&d>=IJ.SMALL_DIFF&&ratio>=IJ.SMALL_RATIO)return {v:'small',z:z}; return {v:'',z:z}; }
function dayPlus(d,k){ var t=Date.parse(String(d)+'T00:00:00Z'); if(!(t>0))return ''; return new Date(t+k*864e5).toISOString().slice(0,10); }
function wdOf(d){ var t=Date.parse(String(d)+'T00:00:00Z'); return t>0?new Date(t).getUTCDay():0; }
function weekOf(d){ return dayPlus(d,-((wdOf(d)+6)%7)); }
function ageDays(a,b){ return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5); }
function perN(){ return S.days===90?0:S.days; }
function perLab(){ return S.days===90?'전체 기간':'최근 '+S.days+'일'; }
`;
