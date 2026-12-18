/* Stats dashboard client (owner 12-18: '제대로 된 통계 관리 프로그램', own address /stats). Served by worker/stats/page.js as /stats/app.js,
   after /stats/lib.js (state, formatting, tables, charts) and /stats/ga4.js (the whole frontga4 GA4 dashboard). Plain classic scripts sharing globals.
   Inside String.raw: never use a backtick or a dollar-brace in it (tools/check-logic.js checks).
   The admin key is kept only in this browser's localStorage and sent only in the Authorization header (never in a URL).
   12-19 part 3 (owner '요약 말고 통으로 합쳐 주고, 최대한 디테일한 데이터를 차트와 함께'): the menu is frontga4's tabs; each topic shows the GA4 column
   and the game-telemetry column side by side, a ? on every page explains how the two numbers differ. Period chips 7/14/30/전체 and a
   previous-period toggle drive both columns. '이번 주 인사이트' merges the worker's lines with GA4 lines tested the same way.
   'AI에 물어보기' gives the full aggregate JSON of the period (GA4 + game), copied when small, otherwise as a file. */
export const CLIENT_JS = String.raw`'use strict';
var KEY='fo-stats-key', GAMEKEY='fo-cup-admin', THEME='fo-stats-theme';
var MENU=[['overview','개요'],['ops','운영 관리'],['ver','변화 감지'],['src','유입'],['entry','진입점'],['funnel','진행 단계'],['ret','재방문'],['env','기기·운영체제'],['feat','게임 행동'],['err','오류'],['time','시간대'],['ga4','최근 30분 접속자'],['exp','내보내기·AI'],['utm','UTM 링크 만들기']];
var DEF0='<p><b>GA4</b>는 사이트를 연 사람 수입니다(기기·브라우저 단위, 첫 화면만 보고 나가도 셉니다). 대표님 frontga4 대시보드의 공개 파일을 이 브라우저가 직접 읽습니다.</p><p><b>게임 기록</b>은 익명 플레이 기록을 켠 기기만 세고 표본 비율로 보정합니다. 기록을 끈 기기, 추적 방지로 막힌 기기는 빠집니다. 그래서 GA4 숫자가 보통 더 큽니다. 두 숫자의 크기보다 각자의 추이와 비율을 비교하세요.</p>';
var DEF={src:'<p><b>GA4 유입</b>은 세션이 시작될 때 이전 페이지 주소(사이트 단위)로 나눕니다. 비율은 그 경로로 세션을 시작한 사람 중 단계를 한 번이라도 남긴 사람입니다.</p><p><b>게임 유입</b>은 그 기기가 처음 들어온 경로(도메인·UTM)를 기기마다 한 번만 셉니다. 비율은 그 경로로 처음 온 새 기기 중 단계에 닿은 비율입니다.</p><p>유입 × 기기 교차는 두 쪽 모두 두 구분을 함께 담은 데이터가 없어 만들지 않았습니다.</p>',
 entry:'<p><b>GA4 진입점</b>은 GA4가 받은 이전 페이지 주소를 글 단위로 정리한 값입니다(글 번호 외 주소는 버림). <b>게임</b> 쪽은 들어온 사이트의 도메인과 UTM 링크 성과입니다(경로·검색어는 보내지 않음).</p>',
 funnel:'<p><b>GA4 단계</b>는 게임이 GA4로 보내는 이벤트(구단 선택 team_pick, 단장 생성 gm_created, 드래프트, 시즌 개막·종료)를 남긴 사람입니다. 첫 방문일 묶음은 그날 처음 온 사람을 끝까지 따라간 값입니다.</p><p><b>게임 퍼널</b>은 새 기기가 첫 화면 → 구단 → 단장 → 첫 진행 → 첫 개막을 지난 수입니다. 단계 이름과 기준이 달라 비율을 그대로 맞대지 마세요.</p>',
 ret:'<p><b>GA4 재방문</b>은 첫 방문일 묶음 중 N일째 다시 접속한 사람 비율입니다(같은 브라우저). <b>게임 복귀</b>는 처음 온 주 묶음 기기 중 N일 뒤 다시 게임을 연 비율이고 날수를 채운 주만 셉니다.</p>',
 env:'<p><b>GA4 기기·운영체제·브라우저</b>는 GA4가 알려 주는 값입니다. <b>게임 기기</b>는 게임이 잰 화면 크기·입력 방식·실행 방식 같은 구간입니다.</p>',
 feat:'<p><b>GA4 행동</b>은 게임이 GA4로 보내는 이벤트를 그날 방문자 중 한 번이라도 한 사람 비율입니다. <b>게임 기능 사용</b>은 기기·일 단위로 써 본 비율과 횟수, 쓴 날과 안 쓴 날의 복귀 차이입니다.</p>',
 err:'<p><b>GA4 오류</b>는 js_error 이벤트를 남긴 사람 비율과 메시지별 사람 수입니다. <b>게임 오류</b>는 같은 메시지·파일·함수로 묶은 횟수, 처음 겪은 기기, 처음·마지막 버전입니다.</p>',
 time:'<p><b>GA4 시간대</b>는 시간별 방문자 수입니다(한 사람이 여러 시간에 오면 여러 번 셉니다). <b>게임</b>은 페이지를 연 세션을 6시간 구간과 요일로 셉니다.</p>'};

function T(k){ return (S.d&&S.d.tables&&S.d.tables[k])||[]; }
function ser(){ return (S.d&&S.d.kpi_series)||[]; }
function serP(){ return (S.d&&S.d.kpi_series_prev)||[]; }
/* game daily trend for the chosen period (series hold 30 days, so 전체 shows 30) with the period before dashed */
function trend(k,label,c,o){ var A=serP().concat(ser()), P=Math.min(perN()||30,30,ser().length), cur=A.slice(A.length-P), prev=A.slice(Math.max(0,A.length-2*P),A.length-P), xs=cur.map(function(r){ return md(r.day); });
  var L=[{label:label+' (최근 '+P+'일)',c:c||'s1',pts:cur.map(function(r){ return r[k]; })}]; if(S.cmp&&prev.length===cur.length&&prev.some(function(r){ return r[k]; }))L.unshift({label:'그 전 '+P+'일',c:'pv',dash:1,pts:prev.map(function(r){ return r[k]; })});
  return lineChart(xs,L,Object.assign({legend:1,tipX:cur.map(function(r,i){ return md(r.day)+(S.cmp&&prev[i]?' (그 전 '+md(prev[i].day)+')':''); })},o||{})); }
function gx(n,a){ if(typeof GAX==='undefined'||!GAX[n])return '<section class="card ga gafail"><header><h3>GA4</h3></header><p class="bad">GA4 모듈(/stats/ga4.js)을 불러오지 못했습니다. 새로고침해 주세요.</p></section>';
  try{ return GAX[n](a); }catch(e){ return '<section class="card ga gafail"><header><h3>GA4</h3></header><p class="bad">GA4 칸을 그리지 못했습니다: '+esc(e&&e.message)+'</p></section>'; } }
/* one topic, two columns: GA4 left, game telemetry right (stacked on a phone) */
function pair(ga,gm){ return '<div class="pair"><div class="col cga"><div class="colh"><b>GA4</b><span>사이트를 연 사람</span></div>'+ga+'</div><div class="col cgm"><div class="colh"><b>게임 기록</b><span>플레이 기록을 켠 기기</span></div>'+gm+'</div></div>'; }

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
  return '<div class="kpi">'+K.map(function(w){ return '<div class="kw"><div class="kh"><b>게임 기록 · '+WN[w.win]+'</b><span class="muted">'+esc(w.from===w.to?w.to:w.from+' ~ '+w.to)+' · '+PV[w.win]+'</span></div><div class="kr">'+M.map(function(m){
    var lab=m[0]==='active'&&w.win!=='today'?'하루 평균 활성':m[1], base=m[3]==='rate'?w.cur[m[0]+'_n']:null;
    var sp=m[5]?spark(s.map(function(r){ return r[m[5]]; }),w.days,lab+' 최근 30일',m[2]):'<span class="kn">분모 '+num(base)+'대'+small(base)+'</span>';
    return '<div class="kc"><span class="kl">'+lab+'</span><span class="kv">'+m[2](w.cur[m[0]])+'</span>'+delta(w.cur[m[0]],w.prev[m[0]],m[3],m[4])+sp+'</div>'; }).join('')+'</div></div>'; }).join('')+'</div>';
}
/* game-only extra line: where errors concentrate (share of all error events on the busiest screen) */
function errFocus(){ var E=T('errors'), by={}, tot=0; E.forEach(function(e){ by[e.top_screen]=(by[e.top_screen]||0)+e.count; tot+=e.count; }); if(tot<MIN_N)return [];
  var k=Object.keys(by).sort(function(a,b){ return by[b]-by[a]; })[0], g=E.filter(function(e){ return e.top_screen===k; })[0]; if(!k||by[k]/tot<0.3)return [];
  return [{level:'info',kind:'err_focus',text:'게임 오류의 '+pct(by[k]/tot)+'가 화면 '+scr(k)+'에서 납니다('+num(tot)+'번 중'+(g?', 가장 많은 묶음: '+String(g.message).slice(0,40):'')+')',a:by[k]/tot,n_a:tot,z:null,small:0,go:'err'}]; }
/* merged weekly lines: the worker's (game) + GA4 lines; alerts first, then |z|, then small samples (at most 3) */
function allIns(){ var G=(S.d&&S.d.insights||[]).map(function(x){ return Object.assign({},x,{text:untok(x.text)}); }), A=G.concat(typeof gaIns==='function'?gaIns():[]).concat(errFocus());
  var main=A.filter(function(x){ return !x.small; }).sort(function(a,b){ var ra=a.level==='alert'?0:1, rb=b.level==='alert'?0:1; if(ra!==rb)return ra-rb; return Math.abs(b.z||0)-Math.abs(a.z||0); });
  return main.slice(0,14).concat(A.filter(function(x){ return x.small; }).slice(0,3)); }
function insights(max){
  var L=allIns().slice(0,max||99);
  if(!L.length)return '<p class="muted">이번 주에는 표본이 충분하면서 차이가 뚜렷한 항목이 없습니다.</p>';
  var go={src:'src',chg:'ver',err:'err',eff:'feat',flow:'funnel'};
  return '<ol class="ins">'+L.map(function(x){ var g=String(x.go||''), p=g.indexOf('env:')===0?'env':go[g]||(MENU.some(function(m){ return m[0]===g; })?g:'overview'), dim=g.indexOf('env:')===0?g.slice(4):'';
    return '<li class="lv-'+esc(x.level)+'">'+(x.ga?'<em class="src ga">GA4</em> ':'<em class="src gm">게임</em> ')+'<span>'+esc(x.ga?String(x.text).replace(/^GA4:? ?/,''):x.text)+'</span>'+(x.small?' '+small(0,1):'')+(x.z!=null&&!x.small?' <span class="muted zt" data-tip="두 비율 차이 검정의 z값(|z| '+IJ.Z_SIG+' 이상, 양쪽 표본 '+MIN_N+' 이상일 때만 뚜렷함)">z '+(+x.z).toFixed(1)+'</span>':'')+' <button class="lnk" data-a="go" data-v="'+p+'" data-d="'+esc(dim)+'">자세히</button></li>'; }).join('')+'</ol>';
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
  return '<section class="card vis"><header><h3>방문자 한눈에</h3>'+hlp(DEF0)+'<button class="lnk" data-a="go" data-v="ga4">최근 30분 접속자</button></header><div class="g2 vg">'+ga+gm+'</div></section>';
}
function newErrs(){ var ne=T('errors').filter(function(e){ return e.new_this_week||e.new_in_latest; }).slice(0,5); if(!ne.length)ne=T('errors').slice(0,5);
  return ne.length?'<ol class="el">'+ne.map(function(e){ return '<li><b>'+esc(e.message)+'</b> <span class="muted">'+esc(scr(e.top_screen))+' · '+num(e.count)+'번 · 기기 '+num(e.devices)+'</span></li>'; }).join('')+'</ol>':'<p class="muted">없습니다.</p>'; }
function pageOverview(){
  return visitors()+kpis()+gx('tiles')+'<div class="g3">'+
    card('이번 주 인사이트',insights(12),'<button class="btn" data-a="go" data-v="exp">AI에 물어보기</button>'+hlp('<p>게임 기록(서버가 최근 7일로 계산)과 GA4 파일에서 같은 기준으로 고른 문장입니다. 두 비율을 비교하는 문장은 양쪽 분모가 '+MIN_N+' 이상이고 차이 검정(|z| '+IJ.Z_SIG+' 이상, 차이 '+Math.round(IJ.MIN_DIFF*100)+'%p 이상, '+IJ.MIN_RATIO+'배 이상)을 통과할 때만 나옵니다. 표본이 적은데 차이가 큰 것은 \'표본 적음\'으로 따로 표시합니다.</p><p>GA4 쪽 \'전체 기간\' 문장은 GA4가 날짜 없이 주는 합계로 계산했습니다.</p>'),'span2')+
    card('최근 하루 활성 기기 (게임)',trend('active','활성 기기','s1',{unit:'대',title:'하루 활성 기기',w:cw()<700?360:420}))+'</div>'+
    '<div class="g2">'+gx('finds')+'<div>'+gx('todo')+gx('daily')+'</div></div><div class="g3">'+
    card('유입 경로(새 기기, 게임)',srcBars(),'<button class="lnk" data-a="go" data-v="src">자세히</button>')+
    card('시작 퍼널 (게임)',funnelChart(),'<button class="lnk" data-a="go" data-v="funnel">자세히</button>')+
    card('가장 많이 멈춘 화면 (게임)',stopBars(5)+'<h4>새 오류</h4>'+newErrs(),'<button class="lnk" data-a="go" data-v="err">자세히</button>')+'</div>';
}
function segParts(dim){
  var f=function(k){ return T(k).filter(function(r){ return r.dimension===dim; }); };
  var steps=['title','team_pick','gm_created','adv1','season_open'], vals=f('segments').map(function(r){ return r.value; });
  var fun=vals.map(function(v){ var o={value:v,dimension:dim}; steps.forEach(function(s){ var x=f('segment_funnel').filter(function(r){ return r.value===v&&r.step===s; })[0]; o['s_'+s]=x?x.rate:null; }); return o; });
  steps.forEach(function(s){ LBL['s_'+s]=STEP[s]; });
  var kf=['trade_offer','fa_talk','draft','gameplan','train','deleg','scout','hub_get'], feat=vals.map(function(v){ var o={value:v,dimension:dim}; kf.forEach(function(k){ var x=f('segment_features').filter(function(r){ return r.value===v&&r.feature===k; })[0]; o['f_'+k]=x?x.share:null; LBL['f_'+k]=FEAT[k]; }); return o; });
  var dn=(labs().dims||{})[dim]||dim;
  return {main:card(dn+'별 지표 (게임)',table('seg-'+dim,f('segments'),['value','new_devices','adv1_rate','season_open_rate','first_session_s','r1','r7','r30','r7_base','device_days','play_s_per_day','year_avg','error_day_rate'])),
    fun:card(dn+'별 퍼널(첫 화면 대비, 게임)',table('sfun-'+dim,fun,['value'].concat(steps.map(function(s){ return 's_'+s; })))),
    heat:card(dn+' × 진행 단계 (게임)',heat('xs-'+dim,fun.map(function(o){ return {label:segVal(dim,o.value),o:o}; }),steps.map(function(s){ return {k:'s_'+s,label:STEP[s]}; }),function(R,c){ var v=R.o[c.k]; return v==null?null:{v:v,t:pct(v),tip:R.label+' · '+c.label+'\n첫 화면 대비 '+pct(v)}; },{norm:'col',corner:dn,fmt:pct,empty:'이 기간에 '+dn+'별 퍼널 기록이 없습니다.'})),
    ret:card('복귀 곡선 ('+dn+'별, 게임)',table('sret-'+dim,f('segment_retention'),['value','devices','r1','r3','r7','r14','r30','b7'])),
    feat:card('주요 기능 사용률(써 본 기기·일, 게임)',table('sfeat-'+dim,feat,['value'].concat(kf.map(function(k){ return 'f_'+k; })))),
    end:card('첫 세션이 끝난 화면 (게임)',table('send-'+dim,f('segment_first_end'),['value','screen','devices','share'],{max:30}))};
}
function dimTables(dim){ var p=segParts(dim); return p.main+p.heat+p.fun+p.ret+p.feat+p.end; }
function pageSrc(){
  var V=T('visits');
  return pair(gx('src')+gx('srcStep'),card('유입 경로(새 기기)',srcBars())+card('방문 경로(페이지를 연 세션, 첫 방문·재방문 따로)',hbars(V.map(function(r){ return {label:segVal('src',r.source),v:(r.sessions_new||0)+(r.sessions_return||0),nw:r.sessions_new||0}; }),{top:7,fmt:function(x){ return num(x.v)+'세션'+(x.nw!=null?' · 첫 방문 '+num(x.nw):''); }})+table('visits',V))+dimTables('src'));
}
function pageEntry(){
  return pair(gx('entry'),card('들어온 사이트(도메인만, 게임)',table('ref',T('ref_domains'),null,{max:50}))+card('UTM 링크 성과 (게임)',table('utm',T('utm')),'<button class="lnk" data-a="go" data-v="utm">링크 만들기</button>')+
    card('방문 경로별 세션 (게임)',table('visits2',T('visits'))));
}
function pageEnv(){
  var D=Object.keys(labs().dims||{}).filter(function(k){ return k!=='src'; }); if(D.indexOf(S.dim)<0)S.dim=D[0]||'dev';
  var chips='<div class="chips" role="group" aria-label="기기 구분">'+D.map(function(k){ return '<button data-a="dim" data-v="'+k+'" class="'+(S.dim===k?'on':'')+'" aria-pressed="'+(S.dim===k)+'">'+esc(labs().dims[k])+'</button>'; }).join('')+'</div>';
  var segs=T('segments').filter(function(r){ return r.dimension===S.dim; }), dn=(labs().dims||{})[S.dim]||S.dim;
  return pair(gx('env'),chips+card(dn+'별 새 기기',hbars(segs.map(function(r){ return {label:segVal(S.dim,r.value),v:r.new_devices||0}; }),{top:7,fmt:function(x){ return num(x.v)+'대'; }}))+
    card(dn+'별 첫 진행률',hbars(segs.map(function(r){ return {label:segVal(S.dim,r.value),v:r.adv1_rate,n:r.new_devices}; }),{top:7,other:'max',max:1,fmt:function(x){ return pct(x.v); },fmtV:pct}))+dimTables(S.dim));
}
function visitHeat(){ var vt=T('visit_time'); return heat('vt',WD.map(function(w){ return {label:w[1],k:w[0]}; }),['0_5','6_11','12_17','18_23'].map(function(h){ return {k:h,label:HR[h]}; }),function(R,c){ var x=vt.filter(function(r){ return r.hour===c.k&&r.weekday===R.k; })[0], n=x?x.sessions:0; return {v:n,tip:R.label+'요일 '+c.label+'\n'+num(n)+'세션'}; },{norm:'all',corner:'요일 \\ 시간',empty:'접속 시간대 기록이 없습니다.'}); }
function pageTime(){ return pair(gx('time'),card('접속 시간대·요일(페이지를 연 세션, 게임)',visitHeat())); }
function pageFunnel(){
  var Y=T('years'), sp=segParts('src');
  return pair(gx('funnel'),card('시작 퍼널·이탈(새 기기, 게임)',funnelChart())+card('여기서 멈춘다(세션 끝 화면)',stopBars(8)+'<h4>표</h4>'+table('stops',T('stops'),null,{max:40}))+sp.fun+sp.end+
    card('게임 연차별 이탈',hbars(Y.map(function(r){ return {label:r.stage,v:r.stopped||0}; }),{top:8,fmt:function(x){ return num(x.v)+'번 멈춤'; }})+table('years',Y))+card('첫 세션에서 첫 진행까지',table('fadv',T('first_advance')))+
    card('세션 끝 직전 화면 3개',table('pend',T('paths_end'),null,{max:30}))+card('첫 세션 경로',table('fpath',T('first_path'),null,{max:30})));
}
function pageFeat(){
  var F=T('features');
  return pair(gx('feat'),card('기능 사용: 써 본 기기·일 비율 (게임)',hbars(F.map(function(r){ return {label:FEAT[r.feature]||r.feature,v:r.device_days_share||0}; }),{top:10,other:'max',max:1,fmt:function(x){ return pct(x.v); },fmtV:pct}))+
    card('기능 효과(쓴 날과 안 쓴 날, 상관관계)',table('eff',T('feature_effect'),['feature','days_used','days_not','ret1_used','ret1_not','ret7_used','ret7_not','play_s_used','play_s_not']))+
    card('기능 사용 표 (게임)',table('feat',F))+card('사용 프로필',table('prof',T('profile'),null,{max:80}))+card('화면 방문',table('scr',T('screens'),null,{max:60}))+
    card('탭 재방문',table('rev',T('screen_revisit')))+card('메일 버튼',table('mail',T('mail_clicks'),null,{max:60})));
}
function pageRet(){
  var R=T('retention').filter(function(r){ return r.devices>0; }).slice().sort(function(a,b){ return a.cohort_week<b.cohort_week?-1:1; }).slice(-5), ks=['r1','r3','r7','r30'], C=['s1','s2','s3','s4','s5'];
  var lowN=R.filter(function(r){ return r.devices<MIN_N; }).length, all=T('retention').slice().sort(function(a,b){ return a.cohort_week<b.cohort_week?1:-1; });
  var ch=heat('gm-coh',all.map(function(r){ return {label:r.cohort_week+' ('+num(r.devices)+'대)',r:r}; }),[['r1','1일'],['r3','3일'],['r7','7일'],['r14','14일'],['r30','30일']].map(function(c){ return {k:c[0],label:c[1]}; }),function(X,c){ var v=X.r[c.k]; return v==null?null:{v:v,t:pct(v),tip:X.r.cohort_week+' 주에 처음 온 '+num(X.r.devices)+'대\n'+c.label+' 복귀 '+pct(v)+(X.r.devices<MIN_N?'\n표본 적음':'')}; },{norm:'col',corner:'처음 온 주',fmt:pct,empty:'처음 온 주별 복귀 기록이 아직 없습니다.'});
  return pair(gx('ret'),card('처음 온 주별 복귀 곡선(1·3·7·30일, 게임)',(lowN?'<p class="note">'+small(0,1)+' 점선은 처음 온 기기가 '+MIN_N+'대 미만인 주입니다. 아직 날수를 못 채운 칸은 비워 둡니다.</p>':'')+
      lineChart(['1일','3일','7일','30일'],R.map(function(r,i){ return {label:r.cohort_week+' 주 ('+num(r.devices)+'대)',c:C[i%5],dash:r.devices<MIN_N,pts:ks.map(function(k){ return r[k]; })}; }),{fmt:pct,max:1,tick:function(v){ return Math.round(v*100)+'%'; },unit:'%(처음 온 기기 중 그날 돌아온 비율)',title:'복귀 곡선',legend:1,empty:'처음 온 주별 복귀 기록이 아직 없습니다.'}))+
    card('주별 × 경과일 복귀 코호트 (게임)',ch+'<p class="note">빈칸은 그 주가 아직 날수를 채우지 못한 곳입니다.</p>')+
    card('처음 온 주별',table('ret',T('retention')))+card('처음 버전별',table('retv',T('retention_ver')))+
    card('첫 유입별 복귀',table('sret-src2',T('segment_retention').filter(function(r){ return r.dimension==='src'; }),['value','devices','r1','r3','r7','r14','r30','b7'])));
}
function pageOps(){ return pair(gx('ops'),card('지난주 대비 (게임)',table('wc',T('week_compare')))+card('하루 활성 기기 (게임)',trend('active','활성 기기','s1',{unit:'대'}))+card('하루 신규 기기 (게임)',trend('new_devices','신규 기기','s2',{unit:'대'}))+
  card('기기·일당 평균 플레이 (게임)',trend('play_s','평균 플레이','s3',{fmt:secShort}))+card('하루 오류 겪은 기기 (게임)',trend('err_days','오류 겪은 기기','s2',{unit:'대'}))); }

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
function errRow(e){
  var x=errDet(e), id=T('errors').indexOf(e), bef=T('error_before').filter(function(r){ return r.group===e.group; }).slice(0,3);
  var badge=(e.new_in_latest?'<em class="tag bad">최신 버전 새</em>':e.new_this_week?'<em class="tag">이번 주 새</em>':'');
  var sp=x.days?spark(x.days,0,'하루 겪은 기기'):'';
  return '<li><details class="er"'+(S.open&&S.open[e.group]?' open':'')+' data-g="'+esc(e.group)+'"><summary><span class="em">'+esc(e.message)+'</span>'+badge+
    '<span class="ed"><span>'+esc(scr(e.top_screen))+'</span><span>'+num(e.count)+'번</span><span>기기 '+num(e.devices)+'대</span>'+(sp?'<span class="es" data-tip="최근 14일 하루 겪은 기기">'+sp+'</span>':'')+'</span></summary>'+
    '<div class="eb"><pre class="msg">'+esc(e.message)+'</pre><dl class="kvl">'+
    '<dt>위치</dt><dd><code>'+esc(e.location||'?')+'</code> <span class="muted">(파일·함수, 줄 번호는 빌드마다 달라 뺌)</span></dd>'+
    '<dt>처음 본 버전</dt><dd>'+esc(x.first_ver||'-')+' · '+esc(e.first_day||'-')+'</dd><dt>마지막 본 버전</dt><dd>'+esc(x.last_ver||'-')+' · '+esc(e.last_day||'-')+'</dd>'+
    '<dt>나온 버전</dt><dd>'+esc(e.versions||'-')+'</dd><dt>오류 뒤 세션 종료</dt><dd>'+pct(e.ended_after_rate)+' ('+num(e.ended_after)+'번)</dd>'+
    (bef.length?'<dt>직전 행동</dt><dd>'+bef.map(function(r){ return esc(trailTxt(r.before))+' <span class="muted">'+num(r.count)+'번</span>'; }).join('<br>')+'</dd>':'')+'</dl>'+
    (x.days?'<h4>최근 14일 하루 겪은 기기</h4>'+lineChart(x.days.map(function(v,k){ return md(dayPlus(S.d.error_detail.from,k)); }),[{label:'겪은 기기',c:'s1',pts:x.days}],{h:130,unit:'대',empty:'최근 14일에는 없었습니다.'}):'')+
    '<div class="row"><button class="btn pri" data-a="fix" data-i="'+id+'">고치기 요청 복사</button><span class="ok" id="fixMsg'+id+'">'+(S.fix===id?esc(S.fixMsg):'')+'</span></div>'+
    (S.fix===id&&S.fixShow?'<textarea readonly class="ask" aria-label="고치기 요청문">'+esc(fixText(e))+'</textarea>':'')+'</div></details></li>';
}
function pageErr(){
  var E=T('errors'), by={}; E.forEach(function(e){ by[e.top_screen]=(by[e.top_screen]||0)+e.count; });
  var scrBars=hbars(Object.keys(by).map(function(k){ return {label:scr(k),v:by[k],a:'escr',d:k,on:S.escr===k}; }),{top:7,fmt:function(x){ return num(x.v)+'번'; },empty:'이 기간에는 오류가 없습니다.'});
  var L=errList(), chips='<div class="chips" role="group" aria-label="화면별 묶음"><button data-a="escr" data-v="" class="'+(S.escr?'':'on')+'" aria-pressed="'+!S.escr+'">전체 '+E.length+'</button>'+Object.keys(by).sort(function(a,b){ return by[b]-by[a]; }).slice(0,8).map(function(k){ return '<button data-a="escr" data-v="'+esc(k)+'" class="'+(S.escr===k?'on':'')+'" aria-pressed="'+(S.escr===k)+'">'+esc(scr(k))+'</button>'; }).join('')+'</div>';
  return pair(gx('err'),card('하루 오류 겪은 기기 (게임)',trend('err_days','오류 겪은 기기','s2',{unit:'대',title:'하루 오류 겪은 기기'}))+card('화면별 오류(누르면 아래 목록을 그 화면만)',scrBars)+
    card('오류 묶음',chips+(L.length?'<ol class="erl">'+L.slice(0,60).map(errRow).join('')+'</ol>':empty('이 화면·기간에는 오류가 없습니다.')),hlp('<p>같은 메시지·파일·함수의 오류를 한 묶음으로 셉니다. 줄을 누르면 메시지 전체, 처음·마지막 본 버전, 최근 14일 겪은 기기 추이가 펼쳐집니다.</p><p>\'고치기 요청 복사\'는 메시지·위치·버전·화면·영향 수를 작업 지시문으로 복사합니다. 기기 번호·IP는 들어가지 않습니다.</p>'))+
    card('지난주 대비 오류 묶음',table('ew',T('error_week'),null,{max:30}))+card('오류 직전 행동 3개',table('eb',T('error_before'),null,{max:40}))+card('로딩',table('boot',T('boot')))+card('오류 묶음 표',table('errs',E,['message','location','count','devices','ended_after_rate','top_screen','first_day','last_day','versions','new_this_week','new_in_latest'],{max:60})))+gx('verErr');
}
function pageVer(){
  var V=T('ver_compare');
  return pair(gx('ver'),card('버전 비교: 버전별 세션 100당 오류 (게임)',hbars(V.map(function(r){ return {label:r.ver,v:r.errors_per_100||0,n:r.sessions}; }),{sort:false,top:8,other:false,fmt:function(x){ return String(x.v)+'건'; }}))+
    card('버전별 새 기기 첫 진행률 (게임)',hbars(V.map(function(r){ return {label:r.ver,v:r.adv1_rate||0,n:r.new_devices}; }),{sort:false,top:8,other:false,max:1,fmt:function(x){ return pct(x.v); }}))+
    card('버전별 배포 전후 (게임)',table('vc',V))+card('지난주 대비 (게임)',table('wc2',T('week_compare'))));
}
function pageGa(){ return visitors()+gx('live'); }

/* ---------- export / AI: the whole aggregate of the period (GA4 + game) ---------- */
var ASK_COPY_MAX=300000;
/* raw error messages in the legacy errors list may carry ids: fold them like the worker's errMsgN (insight2.js) before they leave the page */
function msgN(m){ return String(m==null?'':m).replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/https?:\/\/\S+/g,'#url').replace(/\b0x[0-9a-f]+\b/gi,'#').replace(/\b[0-9a-f]{8,}\b/gi,'#').replace(/\d+(?:\.\d+)?/g,'#').replace(/#(?:[\s.,:]*#)+/g,'#').replace(/\s+/g,' ').trim().slice(0,100); }
function gameAsk(){ var d=JSON.parse(JSON.stringify(S.d||{})), f=function(L){ (L||[]).forEach(function(e){ if(e&&e.m!=null)e.m=msgN(e.m); }); }; f(d.errors); if(d.summary)f(d.summary.errors); return d; }
function askObj(){ var d=gameAsk();
  return {request:'프런트야구(웹 야구 단장 게임)의 통계입니다. game은 게임 안 익명 플레이 기록(기록을 켠 기기, 표본 비율 보정)의 이 기간 전체 집계이고, ga4는 GA4(사이트를 연 사람)의 공개 파일 전체입니다. 측정 방법이 달라 숫자 크기가 다릅니다. '+
      '1) 가장 큰 이탈 지점과 원인 가설 3개, 2) 유입 경로별로 무엇을 다르게 할지, 3) 오류·버전에서 먼저 고칠 것, 4) 다음 배포에서 확인할 지표를 근거 숫자와 함께 제안해 주세요. 분모가 30 미만인 비교는 참고만 해 주세요.',
    period:{days:d.days,from:d.from,ver:d.ver||'all',ga4_window:typeof gWin==='function'&&S.ga.st==='ok'?[gWin().from,gWin().to]:null},
    insights:allIns().map(function(x){ return {src:x.ga?'ga4':'game',level:x.level,text:x.text,a:x.a,b:x.b,n_a:x.n_a,n_b:x.n_b,z:x.z,small:x.small}; }),
    game:d,ga4:typeof gaFull==='function'?gaFull():{state:'불러오지 못함'}}; }
function askText(){ var o=askObj(), r=o.request; delete o.request; return r+'\n\n'+JSON.stringify(o); }
function dlText(t,name,type){ var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([t],{type:type||'application/json'})); a.download=name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1000); }
function pageExp(){
  var tabs=Object.keys(S.d.tables||{}), t=S.ask||askText(), big=t.length>ASK_COPY_MAX;
  return '<div class="g2">'+card('내보내기(현재 기간·버전, 게임 기록)','<p class="muted">파일에 기기 번호·IP는 없습니다. 표 설명은 저장소 docs/claude/PLAY-INSIGHT-SCHEMA.md에 있습니다.</p><div class="row"><button class="btn" data-a="dl" data-v="zip">전체 zip</button><button class="btn" data-a="dl" data-v="json">전체 JSON</button></div><div class="row"><select data-c="tbl" aria-label="표">'+tabs.map(function(x){ return '<option>'+esc(x)+'</option>'; }).join('')+'</select><button class="btn" data-a="dl" data-v="csv">표 CSV</button></div>')+
    card('AI에 물어보기','<p class="muted">요약이 아니라 이 기간의 전체 집계 JSON입니다: 게임 기록 응답 전체와 GA4 공개 파일 전체(날짜가 있는 파일은 '+esc(perLab())+'로 자름), brief.md 발견, 이번 주 인사이트. GA4 '+(S.ga.st==='ok'?'포함':'('+(S.ga.st==='err'?'불러오지 못함':'불러오는 중')+')')+'. 크기 '+num(Math.round(t.length/1024))+'KB.'+(big?' 커서 파일로 내려받습니다.':'')+' 이 페이지는 외부 AI를 부르지 않습니다.</p>'+
      '<div class="row">'+(big?'':'<button class="btn pri" data-a="ask">복사하기</button>')+'<button class="btn'+(big?' pri':'')+'" data-a="askdl">파일로 내려받기</button></div><textarea readonly class="ask" aria-label="AI 요청문">'+esc(big?t.slice(0,4000)+'\n…(나머지는 파일로 내려받기)':t)+'</textarea>')+'</div>';
}
function utmCamp(c){ return String(c==null?'':c).trim().toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9_-]/g,'').replace(/^[_-]+/,'').slice(0,24); }
function utmLink(){ var u=S.utm, s=UTM_SRC.indexOf(u.s)>=0?u.s:'naver_cafe', m=UTM_MED.indexOf(u.m)>=0?u.m:'notice', c=utmCamp(u.c);
  return location.origin+'/?utm_source='+s+'&utm_medium='+m+(c?'&utm_campaign='+c:''); }
function pageUtm(){
  var opt=function(L,M,v){ return L.filter(function(k){ return k!=='etc'; }).map(function(k){ return '<option value="'+k+'"'+(k===v?' selected':'')+'>'+esc(M[k]||k)+' ('+k+')</option>'; }).join(''); };
  return card('UTM 링크 만들기','<p class="muted">카페 공지·유튜브 설명 등에 이 주소를 붙이면 그 링크로 처음 들어온 기기를 따로 셉니다(진입점 › UTM 링크 성과). 캠페인 이름은 영문 소문자·숫자·-·_ 24자까지만 남습니다.</p>'+
    '<div class="form"><label>붙일 곳<select data-c="us">'+opt(UTM_SRC,USRC,S.utm.s)+'</select></label><label>매체<select data-c="um">'+opt(UTM_MED,UMED,S.utm.m)+'</select></label><label>캠페인 이름<input data-i="uc" maxlength="40" placeholder="notice-1218" value="'+esc(S.utm.c)+'"></label></div>'+
    '<div class="row"><input id="utmOut" readonly value="'+esc(utmLink())+'" aria-label="만든 링크"><button class="btn pri" data-a="utmCopy">복사</button></div><p class="muted" id="utmMsg"></p>','','wide')+
    card('예시','<ul class="ex"><li>네이버 카페 공지: 붙일 곳 네이버 카페 · 매체 공지 · 캠페인 notice-1218</li><li>유튜브 영상 설명: 유튜브 · 영상 설명 · yt-update-12</li><li>디시 갤러리 글: 디시인사이드 · 글 · dc-guide</li></ul>');
}

/* ---------- shell ---------- */
var PAGES={overview:pageOverview,ops:pageOps,ver:pageVer,src:pageSrc,entry:pageEntry,funnel:pageFunnel,ret:pageRet,env:pageEnv,feat:pageFeat,err:pageErr,time:pageTime,ga4:pageGa,exp:pageExp,utm:pageUtm};
var THN={auto:'자동',light:'밝게',dark:'어둡게'};
function applyTheme(){ var r=document.documentElement; if(!r)return; if(S.theme==='auto')r.removeAttribute('data-theme'); else r.setAttribute('data-theme',S.theme); }
function login(){
  return '<div class="login"><section class="card"><h1>프런트야구 통계</h1><p class="muted">관리자 키를 한 번 넣으면 이 기기의 이 브라우저에만 기억합니다. 키는 주소에 들어가지 않습니다.</p>'+
    '<label for="k">관리자 키</label><input id="k" type="password" autocomplete="off" spellcheck="false"><div class="row"><button class="btn pri" data-a="login">들어가기</button></div>'+(S.msg?'<p class="bad">'+esc(S.msg)+'</p>':'')+'</section></div>';
}
function shell(){
  var d=S.d, vers=d&&d.vers||[], pg=S.page, cur=MENU.filter(function(m){ return m[0]===pg; })[0]||MENU[0];
  var top='<header class="top"><h1>프런트야구 통계</h1><div class="ctl"><span class="chips" role="group" aria-label="기간">'+[[7,'7일'],[14,'14일'],[30,'30일'],[90,'전체']].map(function(x){ return '<button data-a="days" data-v="'+x[0]+'" class="'+(S.days===x[0]?'on':'')+'" aria-pressed="'+(S.days===x[0])+'"'+(x[0]===90?' data-tip="게임 기록은 보관하는 90일, GA4는 집계 시작부터"':'')+'>'+x[1]+'</button>'; }).join('')+'</span>'+
    '<button class="btn" data-a="cmp" aria-pressed="'+S.cmp+'">지난 기간 비교 '+(S.cmp?'켬':'끔')+'</button>'+
    '<select data-c="ver" aria-label="버전"><option value="">모든 버전</option>'+vers.map(function(v){ return '<option value="'+esc(v.ver)+'"'+(S.ver===v.ver?' selected':'')+'>'+esc(v.ver)+(d&&v.ver===d.latest?' (최신)':'')+'</option>'; }).join('')+'</select>'+
    '<button class="btn" data-a="refresh"'+(S.st==='loading'?' disabled':'')+'>새로고침</button><button class="btn" data-a="theme" aria-label="화면 밝기: '+THN[S.theme]+'">화면: '+THN[S.theme]+'</button><button class="btn" data-a="logout">이 기기에서 로그아웃</button></div>'+
    '<span class="muted st">'+(S.st==='loading'?'받는 중…':d?new Date(d.at).toLocaleString('ko-KR')+' 기준':'')+(S.ga.st==='ok'?' · GA4 '+esc(gaWhen()):S.ga.st==='err'?' · GA4 불러오지 못함':'')+'</span></header>';
  var nav='<nav class="menu" aria-label="메뉴">'+MENU.map(function(m){ return '<a href="#'+m[0]+'" class="'+(pg===m[0]?'on':'')+'"'+(pg===m[0]?' aria-current="page"':'')+'>'+m[1]+'</a>'; }).join('')+'</nav>';
  var body; CH={}; chN=0; TB={};
  if(!d)body='<p class="muted">'+(S.err?esc(S.err):'불러오는 중입니다.')+'</p>';
  else { try{ body=(PAGES[pg]||pageOverview)(); }catch(e){ body='<p class="bad">이 화면을 그리지 못했습니다: '+esc(e&&e.message)+'</p>'; } }
  var def=pg==='exp'||pg==='utm'?'':hlp(DEF[pg]||DEF0);
  return '<div class="app">'+top+nav+'<main id="main" class="pg-'+pg+'">'+(S.err&&d?'<p class="bad">'+esc(S.err)+'</p>':'')+'<div class="ph"><h2>'+esc(cur[1])+'</h2>'+def+'<span class="muted">'+esc(perLab())+(S.cmp?' · 점선은 지난 기간':'')+'</span></div>'+body+'</main></div>';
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
function keepOpen(){ S.open={}; var L=document.querySelectorAll('details.er[open]'); for(var i=0;i<L.length;i++)if(L[i].dataset.g)S.open[L[i].dataset.g]=1; }
function rer(){ S.keep=true; keepOpen(); render(); }
function stamp(b,t){ var o=b.textContent; b.textContent=t; setTimeout(function(){ if(b.isConnected)b.textContent=o; },1600); }
function filt(inp){ var id=inp.dataset.f, q=String(inp.value||'').trim().toLowerCase(), w=document.querySelector('.tw[data-tw="'+id+'"]'); S.flt[id]=inp.value; if(!w)return;
  var R=tRows(id), n=R.length, cap=w.parentNode.querySelector('.tn'); if(q&&n<=600){ var tb=w.querySelector('tbody'), t=TB[id]; tb.innerHTML=R.slice(0,600).map(function(r){ return '<tr>'+t.cols.map(function(k){ var v=r[k]; return '<td class="'+(typeof v==='number'?'n':'')+'">'+cell(k,v,r)+'</td>'; }).join('')+'</tr>'; }).join(''); if(cap)cap.textContent=num(n)+'줄'; }
  else { var cur=inp.selectionStart; rer(); var again=document.querySelector('input[data-f="'+id+'"]'); if(again){ again.focus(); try{ again.setSelectionRange(cur,cur); }catch(e){} } } }
var ACT={
  login:function(){ var v=(document.getElementById('k')||{}).value||''; v=v.trim(); if(!v){ S.msg='키를 넣어 주세요.'; render(); return; } S.key=v; S.msg=''; load(); },
  logout:function(){ try{ localStorage.removeItem(KEY); localStorage.removeItem(GAMEKEY); }catch(e){} S.key=''; S.d=null; S.msg='이 기기에서 관리자 키를 지웠습니다(게임 관리자 탭 포함).'; render(); },
  days:function(b){ S.days=+b.dataset.v||30; load(); }, refresh:function(){ gaLoad(); load(); },
  cmp:function(){ S.cmp=!S.cmp; rer(); },
  sort:function(b){ var id=b.dataset.t, k=b.dataset.k, s=S.sort[id]; S.sort[id]=s&&s.k===k?{k:k,dir:-s.dir}:{k:k,dir:-1}; rer(); },
  csv:function(b){ var id=b.dataset.t, t=csvOf(id); copy(t).then(function(){ stamp(b,'복사함 ('+t.split('\n').length+'줄)'); },function(){ dlText('\ufeff'+t,id+'.csv','text/csv'); stamp(b,'파일로 받음'); }); },
  go:function(b){ if(b.dataset.d)S.dim=b.dataset.d; location.hash='#'+b.dataset.v; },
  gsel:function(b){ S.g[b.dataset.k]=b.dataset.v; if(b.dataset.k==='ev'){ S.keep=true; render(); return; } rer(); },
  dim:function(b){ S.dim=b.dataset.v; rer(); },
  escr:function(b){ var v=b.dataset.v||''; S.escr=S.escr===v?'':v; rer(); },
  theme:function(){ S.theme=S.theme==='auto'?'light':S.theme==='light'?'dark':'auto'; try{ localStorage.setItem(THEME,S.theme); }catch(e){} applyTheme(); rer(); },
  gaRetry:function(){ gaLoad(); render(); },
  fix:function(b){ var i=+b.dataset.i, e=T('errors')[i]; if(!e)return; var t=fixText(e); keepOpen(); S.open[e.group]=1;
    copy(t).then(function(){ S.fix=i; S.fixShow=false; S.fixMsg='복사했습니다. 작업 채팅에 붙여 넣으세요.'; S.keep=true; render(); },function(){ S.fix=i; S.fixShow=true; S.fixMsg='자동 복사가 막혀 아래에 글을 펼쳤습니다. 길게 눌러 복사해 주세요.'; S.keep=true; render(); }); },
  dl:function(b){ dl(b.dataset.v); },
  ask:function(b){ var t=askText(); S.ask=t; copy(t).then(function(){ S.err=''; stamp(b,'복사했습니다'); },function(){ var a=document.querySelector('textarea.ask'); if(a){ a.select(); } stamp(b,'아래 글을 길게 눌러 복사'); }); },
  askdl:function(b){ var o=askObj(); dlText(JSON.stringify(o,null,1),'front-stats-'+String(S.d.from||'').replace(/-/g,'')+'-'+S.days+'d.json'); stamp(b,'내려받았습니다'); },
  utmCopy:function(){ var o=document.getElementById('utmOut'); copy(o.value).then(function(){ setMsg('utmMsg','복사했습니다.'); },function(){ o.select(); setMsg('utmMsg','선택한 주소를 복사해 주세요.'); }); }
};
function setMsg(id,t){ var e=document.getElementById(id); if(e)e.textContent=t; }
document.addEventListener('click',function(ev){ var b=ev.target.closest('[data-a]'); if(!b)return; var f=ACT[b.dataset.a]; if(f){ ev.preventDefault(); f(b); } });
document.addEventListener('keydown',function(ev){ if(ev.key==='Enter'&&ev.target&&ev.target.id==='k'){ ev.preventDefault(); ACT.login(); } else if((ev.key==='Enter'||ev.key===' ')&&ev.target&&ev.target.getAttribute&&ev.target.getAttribute('role')==='button'&&ev.target.dataset.a){ ev.preventDefault(); var f=ACT[ev.target.dataset.a]; if(f)f(ev.target); } else if(ev.key==='Escape')hideTip(); });
document.addEventListener('change',function(ev){ var c=ev.target.dataset&&ev.target.dataset.c; if(c==='ver'){ S.ver=ev.target.value; load(); } else if(c==='gsel'){ S.g[ev.target.dataset.k]=ev.target.value; rer(); } else if(c==='us'||c==='um'){ S.utm[c==='us'?'s':'m']=ev.target.value; var o=document.getElementById('utmOut'); if(o)o.value=utmLink(); } });
document.addEventListener('input',function(ev){ var d=ev.target.dataset||{}; if(d.i==='uc'){ S.utm.c=ev.target.value; var o=document.getElementById('utmOut'); if(o)o.value=utmLink(); } else if(d.f)filt(ev.target); });
document.addEventListener('pointermove',hover); document.addEventListener('pointerdown',hover);
document.addEventListener('scroll',hideTip,true);
function route(){ var h=String(location.hash||'').slice(1); S.page=MENU.some(function(m){ return m[0]===h; })?h:'overview'; if(S.key)render(); var m=document.getElementById('main'); if(m)m.scrollTop=0; }
window.addEventListener('hashchange',route);
try{ S.key=localStorage.getItem(KEY)||localStorage.getItem(GAMEKEY)||''; S.theme=THN[localStorage.getItem(THEME)]?localStorage.getItem(THEME):'auto'; }catch(e){ S.key=''; }
applyTheme(); route(); if(S.key)load(); else render();
window.__stats=S;
window.__statsT={fixText:fixText,askText:askText,askObj:askObj,gaAsk:gaAsk,gaLoad:gaLoad,gaIns:gaIns,allIns:allIns,pages:PAGES,shell:shell,errList:errList,csvOf:csvOf,menu:MENU};
`;
