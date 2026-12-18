/* /stats GA4 module (owner 12-19: 'GA4 대시보드를 요약 말고 통으로'). Served as /stats/ga4.js between /stats/lib.js and /stats/app.js.
   The browser reads every public file of the owner's frontga4 page (GitHub Pages, CORS *): data/<name>.json (37 files, names from its shim.js)
   and brief.md. No GA4 key here or in the worker. The calculations are ports of frontga4's core/ops/auto/entry/insights (d3 replaced by own SVG).
   Periods: files with a date (daily, date_event, date_hour, cohort, cohort_funnel, stickiness, daily_newret, ref_daily) follow the 7/14/30/전체
   choice and draw the previous period dashed; the other files are whole-period totals of the GA4 property and say so on their card.
   GAX.<page>() returns the GA4 column of a page; every card has class 'ga' so a GA4 failure changes only those cards. Plain classic script. */
export const GA_JS = String.raw`'use strict';
var GA_FILES=['meta','summary','daily','events','cohort','devices','cities','date_event','device_event','source_event','os_event','segments','hourly','date_hour','realtime',
 'cohort_funnel','browser_event','patches','errors','version_event','gm_year','mode_event','notes','ref_posts','ref_daily','src_stats','landing','landing_tags','daily_newret',
 'entry_event','entry1_event','app_event','entryref_event','feature_use','visit_n','stickiness','kpi_targets'];
var GSTEP=[['team_pick','구단 선택','team_pct'],['gm_created','단장 생성','gm_pct'],['draft_begin','드래프트 시작','draft_begin_pct'],['draft_done','드래프트 완료','draft_done_pct'],['season_open','시즌 개막','season_pct'],['season_end','시즌 종료','season_end_pct']];
var EVK={overseas_program:['해외','연수','교육리그'],draft_begin:['드래프트'],draft_pick:['드래프트','지명'],draft_done:['드래프트'],trade_propose:['트레이드'],trade_offer_answer:['트레이드','제안'],fa_negotiate:['FA','협상'],fa_signed:['FA','계약'],
 fa_accept_counter:['FA','역제안'],foreign_sign:['외국인','용병'],mgr_hire:['감독'],mgr_fire:['감독','경질'],mgr_request:['감독','건의'],interview_done:['인터뷰','면담'],interview_skip:['인터뷰','면담'],press_play:['경기','중계'],
 train_set:['훈련'],role_set:['역할','보직'],pos_conv:['포지션','전환'],mail_action:['소식','메일','결재'],advance:['진행','일정'],team_pick:['구단','새 게임','시작'],gm_created:['단장','새 게임','시작'],season_open:['시즌','개막'],season_end:['시즌'],scoop:['기사','언론','특종'],js_error:['오류','저장']};
Object.assign(LBL,{seg:'구분',users:'사람',spu:'1인당 세션',eng_min:'세션당',team_pct:'구단 선택',gm_pct:'단장 생성',draft_begin_pct:'드래프트 시작',draft_done_pct:'드래프트 완료',season_pct:'시즌 개막',season_end_pct:'시즌 종료',err_pct:'오류',
 site_ko:'사이트',returning_pct:'재방문자 비중',min_per_session:'세션당',engaged_pct:'참여 세션',post:'글 주소',first_date:'처음 본 날',recent7:'최근 7일',peak:'가장 많던 날(14일)',key:'운영체제 · 브라우저',screen_pct:'화면 이동',
 msg:'메시지',src:'위치',events:'횟수',label:'행동',event:'이벤트 이름',share_pct:'방문자 중',per_user:'1인당',kpi:'지표',cur:'최근 7일',prev:'그 전 7일',diff:'변화',verdict:'판단',target:'목표',page:'처음 연 주소',tag:'꼬리표',
 ga_users:'GA4 방문자',ga_err_pct:'GA4 오류 겪은 비율',gm_sessions:'게임 세션',gm_err100:'게임 세션 100당 오류',gm_year:'단장 연차',season_open:'시즌 개막',season_end:'시즌 종료',gm_out:'단장 물러남',city:'지역',entry:'진입점',act:'버튼',
 mob_share:'모바일 비중',cohort_date:'첫 방문일',date:'날짜',d1:'다음날',d7:'7일째',team:'구단 선택',season:'시즌 개막'});
var GC={};
function gOk(){ return S.ga.st==='ok'; }
function gR(n){ var x=S.ga[n]; return Array.isArray(x)?x:[]; }
function C(k,f){ if(GC.__g!==S.ga||GC.__d!==S.days)GC={__g:S.ga,__d:S.days}; if(!(k in GC)){ try{ GC[k]=f(); }catch(e){ GC[k]=null; } } return GC[k]; }
function gaGet(u,json){ var c=typeof AbortController==='function'?new AbortController():null, t=c?setTimeout(function(){ c.abort(); },15000):0;
  return fetch(GA_BASE+u,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',signal:c?c.signal:undefined}).then(function(r){ clearTimeout(t); if(!r.ok)throw new Error(r.status); return json?r.json():r.text(); },function(e){ clearTimeout(t); throw e; }); }
function gaLoad(){
  S.ga={st:'loading'}; var G=S.ga, jobs=GA_FILES.map(function(n){ return gaGet('data/'+n+'.json',1).then(function(j){ G[n]=j; },function(){ G[n+'_err']=1; }); });
  jobs.push(gaGet('brief.md',0).then(function(t){ G.brief=String(t).slice(0,200000); },function(){ G.brief_err=1; }));
  return Promise.all(jobs).then(function(){ G.st=Array.isArray(G.daily)&&Array.isArray(G.summary)?'ok':'err'; if(S.ga===G&&S.key&&typeof render==='function'){ S.keep=true; render(); } });
}
function gaMeta(){ var m=S.ga.meta; return (Array.isArray(m)?m[0]:m)||{}; }
function gaWhen(){ var u=gaMeta().updated_at; return u?String(u).replace('T',' ').slice(0,16)+' 갱신':''; }
function gToday(){ var D=gR('daily'); return gaMeta().end||(D[D.length-1]||{}).date; }
function gaToday(){ var D=gR('daily'), end=gToday(); for(var i=D.length-1;i>=0;i--)if(D[i].date===end)return D[i]; return D[D.length-1]; }
function briefPart(h){ var t=S.ga.brief||'', i=t.indexOf('\n## '+h); if(i<0)return ''; var j=t.indexOf('\n## ',i+4); return t.slice(i+4+h.length,j<0?undefined:j).replace(/^[^\n]*\n/,'').trim(); }
/* brief.md '핵심 발견': "1. [문제] [태그] **제목**" + body lines + "- 할 일: ..." (frontga4 insights.js, rebuilt hourly) */
function briefFinds(){ var L=briefPart('핵심 발견').split('\n'), out=[], cur=null, LV={'문제':'bad','주의':'warn','참고':'info','좋음':'ok'};
  L.forEach(function(l){ var m=/^\d+\.\s*(?:\[([^\]]+)\]\s*)?(?:\[([^\]]+)\]\s*)?\*\*(.+?)\*\*/.exec(l);
    if(m){ cur={level:LV[m[1]]||'info',tag:m[2]||'',title:m[3],body:'',todo:''}; out.push(cur); return; }
    if(/^###/.test(l))cur=null; if(!cur)return; var s=l.trim(); if(!s)return; if(/^- 할 일:/.test(s))cur.todo=s.replace(/^- 할 일:\s*/,''); else cur.body+=(cur.body?' ':'')+s.replace(/\*\*/g,''); });
  return out; }
function briefFind(n){ return briefFinds().slice(0,n||8).map(function(f){ return f.title; }); }

/* ---------- windows ---------- */
function gDates(){ return gR('daily').map(function(r){ return r.date; }); }
function gWin(){ return C('win',function(){ var D=gDates(), N=perN(), n=N?Math.min(N,D.length):D.length, cur=D.slice(D.length-n), prev=N?D.slice(Math.max(0,D.length-2*n),D.length-n):[];
  return {cur:cur,prev:prev,from:cur[0]||'',to:cur[cur.length-1]||'',n:n,all:D}; }); }
function inW(d){ var w=gWin(); return d>=w.from&&d<=w.to; }
function inP(d){ var w=gWin(); return w.prev.length&&d>=w.prev[0]&&d<=w.prev[w.prev.length-1]; }
function wLab(){ var w=gWin(); return perLab()+' '+md(w.from)+'~'+md(w.to); }
function tot(){ return '<span class="pill" data-tip="이 표·그래프는 GA4가 날짜 없이 주는 전체 기간 합계라 기간 선택이 적용되지 않습니다">GA4 전체 기간 '+esc(md(gaMeta().start))+'~'+esc(md(gaMeta().end))+'</span>'; }
function wpill(){ return '<span class="pill on" data-tip="위 기간 선택(7·14·30·전체)이 적용됩니다">'+esc(wLab())+'</span>'; }
/* daily line for the window with the previous window dashed: G [{label, c, f(date)}] (first one is compared) */
function gLine(G,o){ o=o||{}; var w=gWin(), off=w.cur.length-w.prev.length, L=[];
  if(S.cmp&&w.prev.length&&o.cmp!==false)L.push({label:'지난 기간 '+G[0].label,c:'pv',dash:1,pts:w.cur.map(function(d,i){ var j=i-off; return j>=0?G[0].f(w.prev[j]):null; })});
  G.forEach(function(g){ L.push({label:g.label,c:g.c||'s1',pts:w.cur.map(g.f)}); });
  return lineChart(w.cur.map(md),L,Object.assign({legend:1,tipX:w.cur.map(function(d,i){ var j=i-off; return md(d)+'('+'일월화수목금토'.charAt(wdOf(d))+')'+(d===gToday()?' 오늘, 진행 중':'')+(S.cmp&&w.prev[j]?' · 지난 기간 '+md(w.prev[j]):''); })},o)); }
function gcard(t,b,x){ return card(t,b,x,'ga'); }
function gaFail(t){ var G=S.ga; return '<section class="card ga gafail"><header><h3>'+esc(t||'GA4')+'</h3></header>'+(G.st==='err'?'<div class="empty bad" role="status"><b>GA4 요약을 불러오지 못했습니다</b><span>GA4 대시보드(GitHub Pages)에 닿지 못했습니다. 게임 기록 쪽은 그대로 볼 수 있습니다.</span><button class="btn" data-a="gaRetry">다시 시도</button></div>':'<p class="muted">GA4 데이터를 불러오는 중입니다.</p>')+'</section>'; }
function gnone(t,names){ return gcard(t,'<div class="empty" role="status"><b>GA4 파일이 아직 비어 있습니다</b><span>'+esc(names)+' 파일에 줄이 없습니다. 게임이 이 값을 보내고 GA4 맞춤 측정기준에 등록되면 다음 갱신부터 자동으로 채워집니다.</span></div>'); }

/* ---------- calculations (ports of frontga4) ---------- */
function evL(){ return C('evl',function(){ var o={}; gR('events').forEach(function(e){ o[e.event]=e; }); return o; }); }
function evLab(e){ var x=evL()[e]; return x&&x.label?x.label:e; }
function ED(){ return C('ed',function(){ var base={}, by={}; gR('date_event').forEach(function(r){ if(r.event==='session_start')base[r.date]=+r.users; });
  gR('date_event').forEach(function(r){ if(r.event==='session_start')return; var b=base[r.date]||0; (by[r.event]=by[r.event]||{})[r.date]={users:+r.users,events:+r.events,base:b,share:b?r1(r.users/b*100):null,per_user:+r.users?r1(r.events/r.users):null}; });
  return {base:base,by:by}; }); }
function SEG(){ return C('seg',function(){ var ev={}, add=function(s,e,u){ (ev[s]=ev[s]||{})[e]=+u; };
  gR('source_event').forEach(function(r){ add(r.source,r.event,r.users); }); gR('os_event').forEach(function(r){ add(r.os,r.event,r.users); }); gR('device_event').forEach(function(r){ add(r.device,r.event,r.users); });
  return gR('segments').map(function(s){ var e=ev[s.seg]||{}, b=e.session_start||+s.users||1, pc=function(k){ return e[k]==null?null:r1(e[k]/b*100); };
    return {seg:s.seg,dim:s.dim,users:+s.users,base:b,spu:r1(s.sessions/s.users),eng_min:s.eng_sec==null?null:r1(s.eng_sec/60),team_pct:pc('team_pick'),gm_pct:pc('gm_created'),draft_begin_pct:pc('draft_begin'),draft_done_pct:pc('draft_done'),season_pct:pc('season_open'),season_end_pct:pc('season_end'),err_pct:pc('js_error'),ev:e}; }); }); }
function segOf(dim,min){ return SEG().filter(function(r){ return r.dim===dim&&r.users>=(min||0); }); }
function COH(){ return C('coh',function(){ var d0={}, dn={}; gR('cohort').forEach(function(r){ if(+r.day===0)d0[r.cohort_date]=+r.users; else (dn[r.cohort_date]=dn[r.cohort_date]||{})[+r.day]=+r.users; }); return {d0:d0,dn:dn}; }); }
/* pooled N-day return of the cohorts f(date) keeps, only cohorts old enough (last finished day as the reference) */
function retPool(day,f){ var c=COH(), last=gDates().slice(-2)[0]||gToday(), x=0, n=0; Object.keys(c.d0).forEach(function(d){ if(f&&!f(d))return; if(ageDays(d,last)<day)return; n+=c.d0[d]; x+=(c.dn[d]||{})[day]||0; }); return {x:x,n:n,p:n?x/n*100:null}; }
function CS(){ return C('cs',function(){ var by={}; gR('cohort_funnel').forEach(function(r){ (by[r.cohort_date]=by[r.cohort_date]||{})[r.event]=+r.users; });
  return Object.keys(by).sort().filter(function(d){ return (by[d].session_start||0)>=50; }).map(function(d){ var v=by[d], o={cohort_date:d,users:v.session_start,raw:v};
    ['team_pick','gm_created','draft_begin','season_open','season_end','js_error'].forEach(function(s){ o[s]=r1((v[s]||0)/v.session_start*100); }); return o; }); }); }
function tiles(){ return C('tiles',function(){ var s=gR('summary')[0]||{}, a=+s.active_users||1, ev={}, dv={}; gR('events').forEach(function(e){ ev[e.event]=+e.users; }); gR('devices').forEach(function(d){ dv[d.raw]=r1(d.users/a*100); });
  var d1=retPool(1), d7=retPool(7);
  return {active:a,sessions:+s.sessions,spu:r1(s.sessions/a),play_min:r1(s.avg_engagement_sec_per_session/60),d1:r1(d1.p),d7:r1(d7.p),gm:r1((ev.gm_created||0)/a*100),season:r1((ev.season_open||0)/a*100),season_end:r1((ev.season_end||0)/a*100),
    err:r1((ev.js_error||0)/a*100),err_users:ev.js_error||0,mob:dv.mobile,pc:dv.desktop,tab:dv.tablet,today:(gaToday()||{}).active_users,rt:gaMeta().realtime_users,bounce:s.bounce_rate_pct}; }); }
/* ops series (frontga4 ops.js): finished days only */
function OPS(){ return C('ops',function(){
  var daily=gR('daily').slice(0,-1), last=daily.length?daily[daily.length-1].date:null, nr={}, st={}, e=ED().by, c=COH(), cs={};
  gR('daily_newret').forEach(function(r){ nr[r.date]=r; }); gR('stickiness').forEach(function(r){ st[r.date]=r; }); CS().forEach(function(r){ cs[r.cohort_date]=r; });
  var by=function(f){ var o={}; daily.forEach(function(r){ var v=f(r); if(v!=null&&!isNaN(v))o[r.date]=v; }); return o; }, sh=function(ev){ var o={}; Object.keys(e[ev]||{}).forEach(function(d){ var v=e[ev][d].share; if(d<=last&&v!=null)o[d]=v; }); return o; };
  var ret=function(k){ var o={}; Object.keys(c.d0).forEach(function(d){ if(c.d0[d]>=30&&last&&ageDays(d,last)>=k)o[d]=((c.dn[d]||{})[k]||0)/c.d0[d]*100; }); return o; };
  var csA=function(k,a){ var o={}; Object.keys(cs).forEach(function(d){ if(last&&ageDays(d,last)>=a)o[d]=cs[d][k]; }); return o; };
  var o2=function(src,f){ var o={}; Object.keys(src).forEach(function(d){ if(d<=last){ var v=f(src[d]); if(v!=null)o[d]=v; } }); return o; };
  return [
    {id:'dau',label:'하루 방문자',unit:'명',better:'up',s:by(function(r){ return +r.active_users; })},
    {id:'new',label:'하루 신규 방문자',unit:'명',better:'up',s:by(function(r){ return +r.new_users; })},
    {id:'ret_share',label:'재방문자 비중',unit:'%',better:'none',pp:1,note:'새 방문자가 줄면 저절로 올라가 좋고 나쁨을 판단하지 않습니다.',s:o2(nr,function(r){ return r['new']+r.returning?r.returning/(r['new']+r.returning)*100:null; })},
    {id:'stick',label:'고착도(하루÷28일 활성)',unit:'%',better:'up',pp:1,note:'28일 동안 온 사람 중 하루에 오는 비율.',s:o2(st,function(r){ return r.mau?r.dau/r.mau*100:null; })},
    {id:'d1',label:'다음날 재방문율',unit:'%',better:'up',pp:1,note:'첫 방문일 묶음(30명 이상), 하루가 지난 묶음만.',s:ret(1)},
    {id:'d7',label:'7일째 재방문율',unit:'%',better:'up',pp:1,note:'7일이 지난 묶음만.',s:ret(7)},
    {id:'team',label:'첫 방문자 구단 선택률',unit:'%',better:'up',pp:1,note:'그날 처음 온 사람을 끝까지 따라간 값.',s:csA('team_pick',1)},
    {id:'season',label:'첫 방문자 시즌 개막률',unit:'%',better:'up',pp:1,note:'3일 이상 지난 묶음만.',s:csA('season_open',3)},
    {id:'err',label:'오류 겪은 비율',unit:'%',better:'down',pp:1,s:sh('js_error')},
    {id:'eng',label:'세션당 플레이 시간',unit:'분',better:'up',s:by(function(r){ return r.avg_engagement_sec_per_session==null?null:r.avg_engagement_sec_per_session/60; })},
    {id:'spu',label:'1인당 하루 세션',unit:'회',better:'up',s:by(function(r){ return +r.active_users?r.sessions/r.active_users:null; })}]; }); }
function oFmt(k,v){ if(v==null||isNaN(v))return '-'; return k.unit==='명'?num(Math.round(v))+'명':k.unit==='회'?v.toFixed(2)+'회':k.unit==='분'?v.toFixed(1)+'분':v.toFixed(1)+'%'; }
function KB(){ return C('kb',function(){ var T={}; gR('kpi_targets').forEach(function(t){ if(t&&t.kpi)T[t.kpi]=t; });
  return OPS().map(function(k){ var ds=Object.keys(k.s).sort(), cur=ds.slice(-7), prev=ds.slice(-14,-7), m=function(L){ return L.length?mean(L.map(function(d){ return k.s[d]; })):null; }, c=m(cur), p=m(prev), tr='flat';
    if(c!=null&&p!=null){ var df=c-p, bg=k.pp?Math.abs(df)>=1:Math.abs(df)>=0.03*Math.max(Math.abs(p),1e-9); if(bg&&k.better!=='none')tr=(df>0)===(k.better==='up')?'good':'bad'; }
    var t=T[k.id], tv=t&&t.target!=null&&t.target!==''?+t.target:null;
    return {k:k,id:k.id,label:k.label,cur:c,prev:p,diff:c!=null&&p!=null?c-p:null,rel:c!=null&&p?(c-p)/Math.abs(p)*100:null,trend:tr,target:tv,meet:tv==null||c==null?null:k.better==='up'?c>=tv:c<=tv,spark:ds.slice(-28).map(function(d){ return k.s[d]; }),days:ds}; }); }); }
function AN(id){ return C('an'+id,function(){ var k=OPS().filter(function(x){ return x.id===id; })[0]; if(!k)return []; var ds=Object.keys(k.s).sort(), out=[];
  ds.forEach(function(d,i){ if(i<7)return; var w=ds.slice(Math.max(0,i-14),i).map(function(x){ return k.s[x]; }), mu=mean(w), sd=sdev(w), v=k.s[d], o=sd>0&&Math.abs(v-mu)>2*sd;
    out.push({date:d,v:v,mu:mu,lo:mu-2*sd,hi:mu+2*sd,out:o,dir:v>mu?'up':'down',good:o&&k.better!=='none'?(v>mu)===(k.better==='up'):null,k:k}); }); return out; }); }
function ANout(){ return C('anout',function(){ var L=[]; OPS().forEach(function(k){ AN(k.id).forEach(function(r){ if(r.out)L.push(r); }); }); return L.sort(function(a,b){ return a.date<b.date?1:-1; }); }); }
function RC(){ return C('rc',function(){ var c=COH(), by={}, ds=Object.keys(c.d0).sort(), last=ds[ds.length-1];
  ds.forEach(function(d){ var w=weekOf(d), o=by[w]=by[w]||{week:w,base:{},ret:{}}; o.base[d]=c.d0[d]; Object.keys(c.dn[d]||{}).forEach(function(k){ if(+k<=30)o.ret[k]=(o.ret[k]||0)+c.dn[d][k]; }); });
  return Object.keys(by).sort().map(function(w){ var o=by[w], dts=Object.keys(o.base), pts={}; for(var day=1;day<=30;day++){ if(!dts.every(function(d){ return ageDays(d,last)>=day; }))break; var b=sum(dts,function(d){ return o.base[d]; }); if(b)pts[day]={p:(o.ret[day]||0)/b*100,x:o.ret[day]||0,n:b}; }
    return {week:w,users:sum(dts,function(d){ return o.base[d]; }),pts:pts,dates:dts}; }); }); }
function PD(){ return C('pd',function(){ var by={}; gR('patches').forEach(function(p){ (by[p.date]=by[p.date]||[]).push(p.title); }); return by; }); }
function hitKw(ev,t){ return (EVK[ev]||[]).some(function(k){ return t.indexOf(k)>=0; }); }
function SH(){ return C('sh',function(){ var days=gR('daily').slice(0,-1).filter(function(r){ return +r.active_users>=100; }).map(function(r){ return r.date; }), e=ED().by, L=evL(), pd=PD(), out=[];
  Object.keys(e).forEach(function(ev){ if(!L[ev]||L[ev].kind!=='게임')return; var arr=days.map(function(d){ return e[ev][d]?e[ev][d].share:null; }), cand=[];
    for(var i=3;i<days.length;i++){ var pre=arr.slice(Math.max(0,i-7),i).filter(function(v){ return v!=null; }), post=arr.slice(i,i+3).filter(function(v){ return v!=null; }); if(pre.length<3||!post.length)continue;
      var a=mean(pre), b=mean(post), df=b-a; if(Math.abs(df)>=5&&Math.abs(df)>=0.4*Math.max(a,1))cand.push({i:i,a:a,b:b,df:df}); }
    cand.sort(function(x,y){ return Math.abs(y.df)-Math.abs(x.df); }); var kept=[]; cand.forEach(function(c){ if(kept.every(function(k){ return Math.abs(k.i-c.i)>=4; }))kept.push(c); });
    kept.slice(0,2).forEach(function(c){ var d=days[c.i], pv=dayPlus(d,-1), cands=(pd[pv]||[]).map(function(t){ return {d:pv,t:t}; }).concat((pd[d]||[]).map(function(t){ return {d:d,t:t}; })), hit=cands.filter(function(x){ return hitKw(ev,x.t); });
      out.push({event:ev,label:L[ev].label,date:d,before:r1(c.a),after:r1(c.b),diff:r1(c.df),patches:cands.length,related:hit.slice(0,3).map(function(x){ return md(x.d)+' '+x.t; }).join(' / ')}); }); });
  return out.sort(function(x,y){ return Math.abs(y.diff)-Math.abs(x.diff); }); }); }
function YD(){ return C('yd',function(){ var days=gR('daily').slice(0,-1).map(function(r){ return r.date; }), last=days[days.length-1], p7=days.slice(-8,-1), e=ED().by, L=evL(), out=[];
  Object.keys(e).forEach(function(ev){ if(!L[ev]||L[ev].kind!=='게임'||!e[ev][last]||e[ev][last].share==null)return; var P=p7.map(function(d){ return e[ev][d]?e[ev][d].share:null; }).filter(function(v){ return v!=null; }); if(P.length<4)return;
    var m=mean(P), sd=sdev(P)||0.5, v=e[ev][last].share, z=r1((v-m)/sd), df=r1(v-m); if(Math.abs(z)>=2&&Math.abs(df)>=3)out.push({event:ev,label:L[ev].label,date:last,today:v,mean:r1(m),z:z,diff:df}); });
  return out.sort(function(a,b){ return Math.abs(b.z)-Math.abs(a.z); }); }); }
function grpE(rows,key){ var by={}; rows.forEach(function(r){ (by[r[key]]=by[r[key]]||{})[r.event]=+r.users; }); return by; }
function BS(){ return C('bs',function(){ var by={}; gR('browser_event').forEach(function(r){ var k=r.os+' · '+r.browser; (by[k]=by[k]||{os:r.os,browser:r.browser})[r.event]=+r.users; });
  return Object.keys(by).filter(function(k){ return (by[k].session_start||0)>=100; }).map(function(k){ var v=by[k], p=function(e){ return r1((v[e]||0)/v.session_start*100); };
    return {key:k,os:v.os,browser:v.browser,users:v.session_start,screen_pct:p('screen'),team_pct:p('team_pick'),gm_pct:p('gm_created'),season_pct:p('season_open'),err_pct:p('js_error'),x_team:v.team_pick||0,x_err:v.js_error||0}; }).sort(function(a,b){ return b.users-a.users; }); }); }
function VS(){ return C('vs',function(){ var by=grpE(gR('version_event'),'ver');
  return Object.keys(by).filter(function(v){ return (by[v].session_start||0)>=30&&/^\d/.test(v); }).map(function(v){ var o=by[v], p=function(e){ return r1((o[e]||0)/o.session_start*100); };
    return {ver:v,users:o.session_start,team_pct:p('team_pick'),season_pct:p('season_open'),err_pct:p('js_error'),x_err:o.js_error||0}; }).sort(function(a,b){ return b.users-a.users; }); }); }
function PS(){ return C('ps',function(){ var D=gDates(), lst=D.slice(-8,-1), pv=D.slice(-15,-8), by={}; gR('ref_daily').forEach(function(r){ (by[r.post]=by[r.post]||{})[r.date]=r.users; });
  return gR('ref_posts').map(function(r){ var d=by[r.post]||{}, sm=function(L){ return sum(L,function(x){ return d[x]||0; }); }, pk=null; Object.keys(d).forEach(function(k){ if(!pk||d[k]>d[pk])pk=k; });
    var path=r.post.replace(/^[^/]+/,''); return {site_ko:r.site_ko||r.site,post:{href:'https://'+r.post,text:r.post.length>60?r.post.slice(0,58)+'…':r.post},raw:r.post,users:+r.users,first_date:r.first_date||null,recent7:sm(lst),prev7:sm(pv),peak:pk?md(pk)+' '+num(d[pk])+'명':null,is_post:path.length>1}; }); }); }
function entryG(rows,key){ var by=grpE(rows,key); return Object.keys(by).map(function(k){ var o=by[k], b=o.session_start||o.title_view||0, p=function(e){ return b?r1((o[e]||0)/b*100):null; };
  return {entry:k,users:b,team_pct:p('team_pick'),gm_pct:p('gm_created'),season_pct:p('season_open'),err_pct:p('js_error')}; }).filter(function(r){ return r.users>=10; }).sort(function(a,b){ return b.users-a.users; }); }

/* ---------- pages (GA4 column) ---------- */
var GAX={};
function gtile(l,v,sub,tip){ return '<div class="kc"'+(tip?' data-tip="'+esc(tip)+'"':'')+'><span class="kl">'+esc(l)+'</span><span class="kv">'+v+'</span><span class="kn">'+(sub||'')+'</span></div>'; }
GAX.tiles=function(){ if(!gOk())return gaFail('GA4 핵심 숫자'); var k=tiles();
  return gcard('GA4 핵심 숫자','<div class="kr k5">'+gtile('최근 30분 접속자',num(k.rt)+'명','갱신 시점 실시간')+gtile('오늘 방문자 (진행 중)',num(k.today)+'명','처리 지연으로 적게 보일 수 있음')+gtile('누적 방문자',num(k.active)+'명','기기·브라우저가 바뀌면 다른 사람')+
    gtile('접속 횟수(세션)',num(k.sessions)+'회','한 사람당 평균 '+num(k.spu)+'회')+gtile('한 번 접속에 머문 시간',num(k.play_min)+'분','탭이 앞에 떠 있던 시간')+gtile('다음날 다시 온 비율',p1(k.d1),'7일째 '+p1(k.d7))+
    gtile('단장까지 만든 사람',p1(k.gm),'방문자 중 gm_created')+gtile('시즌 개막까지 간 사람',p1(k.season),'시즌 종료까지 '+p1(k.season_end))+gtile('오류를 겪은 사람',p1(k.err),num(k.err_users)+'명이 js_error')+gtile('모바일 비중',p1(k.mob),'PC '+p1(k.pc)+' · 태블릿 '+p1(k.tab))+'</div>',tot()+'<span class="muted st">'+esc(gaWhen())+'</span>'); };
GAX.finds=function(max){ if(!gOk())return gaFail('GA4 핵심 발견'); var F=briefFinds(), one=briefPart('한 줄 요약');
  if(!S.ga.brief)return gcard('GA4 핵심 발견','<p class="bad">요약 글(brief.md)을 불러오지 못했습니다.</p>');
  var LV={bad:'문제',warn:'주의',info:'참고',ok:'좋음'};
  return gcard('GA4 핵심 발견 ('+F.length+'개, 중요한 순)',(one?'<p>'+esc(one)+'</p>':'')+'<ol class="finds">'+F.slice(0,max||99).map(function(f){ return '<li class="lv-'+f.level+'"><details><summary><em class="lvb '+f.level+'">'+LV[f.level]+'</em> '+(f.tag?'<span class="muted">'+esc(f.tag)+'</span> ':'')+'<b>'+esc(f.title)+'</b></summary><p>'+esc(f.body)+'</p>'+(f.todo?'<p class="todo">할 일: '+esc(f.todo)+'</p>':'')+'</details></li>'; }).join('')+'</ol>',
    hlp('<p>frontga4가 매시간 같은 계산으로 만드는 brief.md의 \'핵심 발견\'입니다. 빨강은 문제로 보이는 것, 노랑은 확인할 것입니다. 줄을 누르면 근거와 할 일이 펼쳐집니다.</p>')); };
GAX.todo=function(){ if(!gOk())return gaFail('먼저 확인할 것'); var F=briefFinds().filter(function(f){ return f.todo; });
  return gcard('먼저 확인할 것 (GA4, 중요한 순)',F.length?'<ol class="ins">'+F.slice(0,8).map(function(f){ return '<li class="lv-'+(f.level==='bad'?'alert':f.level)+'">'+esc(f.todo)+'</li>'; }).join('')+'</ol>':'<p class="muted">할 일이 붙은 발견이 없습니다.</p>'); };
GAX.daily=function(t){ if(!gOk())return gaFail(t||'GA4 하루 방문자'); var D={}; gR('daily').forEach(function(r){ D[r.date]=r; }); var w=gWin(), pk=null; w.cur.forEach(function(d){ if(D[d]&&(!pk||D[d].active_users>D[pk].active_users))pk=d; });
  return gcard(t||'GA4 하루 방문자',gLine([{label:'방문자',c:'s1',f:function(d){ return D[d]?+D[d].active_users:null; }},{label:'처음 온 사람',c:'s2',f:function(d){ return D[d]?+D[d].new_users:null; }}],{unit:'명',title:'GA4 하루 방문자'})+(pk?'<p class="note">이 기간 가장 많이 온 날은 '+md(pk)+'('+num(D[pk].active_users)+'명)입니다. 오늘 숫자는 하루가 끝나지 않아 낮게 보입니다.</p>':''),wpill()); };
GAX.overview=function(){ return {tiles:GAX.tiles(),finds:GAX.finds(),todo:GAX.todo(),daily:GAX.daily()}; };

GAX.ops=function(){ if(!gOk())return gaFail('GA4 운영 관리'); var K=KB(), wd={good:'좋아짐',bad:'나빠짐',flat:'비슷'};
  var board='<div class="kr k4">'+K.map(function(x){ var k=x.k, ch=x.diff==null?'비교할 지난주 값 없음':(Math.abs(x.diff)<1e-9?'→ ':x.diff>0?'▲ ':'▼ ')+(k.pp?Math.abs(x.diff).toFixed(1)+'%p':Math.abs(x.rel).toFixed(1)+'%')+' (지난주 '+oFmt(k,x.prev)+')';
    return '<div class="kc ops '+(x.meet===false?'bad':x.trend)+'" data-tip="'+esc(x.label+'\n'+(k.note||'최근 7일(오늘 제외) 평균, 그 전 7일과 비교'))+'"><span class="kl">'+esc(x.label)+'</span><span class="kv">'+oFmt(k,x.cur)+'</span><span class="dl '+(x.trend==='good'?'up':x.trend==='bad'?'dn':'')+'">'+esc(ch)+'</span>'+spark(x.spark,7,x.label,function(v){ return oFmt(k,v); })+'<span class="kn">'+(x.target==null?'목표 미설정':'목표 '+oFmt(k,x.target)+' · '+(x.meet?'달성':'미달'))+'</span></div>'; }).join('')+'</div>';
  var wr=K.map(function(x){ return {kpi:x.label,cur:oFmt(x.k,x.cur),prev:oFmt(x.k,x.prev),diff:x.diff==null?'-':(x.diff>0?'+':'')+(x.k.pp?x.diff.toFixed(1)+'%p':x.rel.toFixed(1)+'%'),verdict:x.diff==null?'-':wd[x.trend],target:x.target==null?'-':oFmt(x.k,x.target)+(x.meet?' 달성':' 미달')}; });
  var ak=S.g.ak||'dau', A=AN(ak), k0=(OPS().filter(function(x){ return x.id===ak; })[0])||{unit:''}, pick='<div class="chips" role="group" aria-label="지표 고르기">'+OPS().map(function(k){ return '<button data-a="gsel" data-k="ak" data-v="'+k.id+'" class="'+(ak===k.id?'on':'')+'" aria-pressed="'+(ak===k.id)+'">'+esc(k.label)+'</button>'; }).join('')+'</div>';
  var Aw=A.filter(function(r){ return !perN()||r.date>=gWin().from; }), an=lineChart(Aw.map(function(r){ return md(r.date); }),[{label:'그날 값',c:'s1',pts:Aw.map(function(r){ return r.v; })},{label:'앞 14일 평균',c:'s4',dash:1,pts:Aw.map(function(r){ return r.mu; })}],
    {band:{lo:Aw.map(function(r){ return r.lo; }),hi:Aw.map(function(r){ return r.hi; })},marks:Aw.map(function(r){ return r.out?(r.good==null?'out':r.good?'good':'bad'):null; }),fmt:function(v){ return oFmt(k0,v); },tick:function(v){ return oFmt(k0,v).replace(/명|회|분|%/,''); },legend:1,title:'이상치',note:'칠한 띠 = 앞 14일 평균 ±2 표준편차, 큰 점 = 띠 밖(초록 좋은 쪽, 빨강 나쁜 쪽)',empty:'앞 7일 이상 쌓인 날이 없습니다.'});
  var lst=ANout().slice(0,10), anl=lst.length?'<ul class="el">'+lst.map(function(r){ return '<li class="'+(r.good==null?'':r.good?'ok':'bad')+'">'+md(r.date)+' '+esc(r.k.label)+': '+oFmt(r.k,r.v)+' (평소 '+oFmt(r.k,r.mu)+', '+(r.dir==='up'?'높음':'낮음')+(r.good==null?'':r.good?' · 좋은 쪽':' · 나쁜 쪽')+')</li>'; }).join('')+'</ul>':'<p class="muted">정상 범위를 벗어난 날이 없습니다.</p>';
  var R=RC().filter(function(o){ return o.users>=100&&(!perN()||o.week>=weekOf(gWin().from)); }).slice(-6), C6=['s1','s2','s3','s4','s5','s6'], ds=[1,2,3,4,5,6,7,8,9,10,11,12,13,14];
  var rc=lineChart(ds.map(function(d){ return d+'일째'; }),R.map(function(o,i){ return {label:md(o.week)+' 주('+num(o.users)+'명)',c:C6[i%6],pts:ds.map(function(d){ return o.pts[d]?o.pts[d].p:null; })}; }),{fmt:p1,tick:function(v){ return Math.round(v)+'%'; },legend:1,title:'주별 재방문 곡선',empty:'100명 이상인 주가 없습니다.'});
  var stk={}; gR('stickiness').forEach(function(r){ stk[r.date]=r; });
  var st=gLine([{label:'하루 활성(DAU)',c:'s1',f:function(d){ return stk[d]&&d!==gToday()?stk[d].dau:null; }},{label:'7일 활성(WAU)',c:'s2',f:function(d){ return stk[d]&&d!==gToday()?stk[d].wau:null; }},{label:'28일 활성(MAU)',c:'s3',f:function(d){ return stk[d]&&d!==gToday()?stk[d].mau:null; }}],{unit:'명',title:'활성 사용자',tipExtra:function(i){ var d=gWin().cur[i], r=stk[d]; return r&&r.mau?'<div>고착도<b>'+p1(r.dau/r.mau*100)+'</b></div>':''; }});
  var O={}, cd=gWin().cur; OPS().forEach(function(k){ O[k.id]=k.s; });
  var rt=lineChart(cd.map(md),[{label:'구단 선택률',c:'s3',pts:cd.map(function(d){ return O.team[d]!=null?O.team[d]:null; })},{label:'시즌 개막률',c:'s4',pts:cd.map(function(d){ return O.season[d]!=null?O.season[d]:null; })},{label:'다음날 재방문율',c:'s1',pts:cd.map(function(d){ return O.d1[d]!=null?O.d1[d]:null; })},{label:'7일째 재방문율',c:'s2',pts:cd.map(function(d){ return O.d7[d]!=null?O.d7[d]:null; })}],{fmt:p1,tick:function(v){ return Math.round(v)+'%'; },legend:1,title:'첫 방문일별 전환과 재방문'});
  return gcard('핵심 지표: 최근 7일과 그 전 7일 (GA4)',board,hlp('<p>끝나지 않은 오늘은 뺐습니다. 초록은 지난주보다 좋아짐, 빨강은 나빠짐(%는 1%p, 그 밖은 3% 이상만). 작은 그래프는 최근 28일, 칠한 부분이 이번 주입니다. 목표는 frontga4의 kpi_targets.json에 적으면 달성·미달로 나옵니다.</p>'))+
    gcard('주간 리포트 (GA4)',table('g-wr',wr,['kpi','cur','prev','diff','verdict','target']))+
    gcard('이상치 감지 (GA4)',pick+an+'<h4>최근 이상치 10개</h4>'+anl,wpill())+
    gcard('주별 재방문 곡선 (GA4)',rc,wpill())+gcard('활성 사용자(하루·7일·28일, GA4)',st,wpill())+gcard('첫 방문일별 전환과 재방문 추이 (GA4)',rt,wpill()); };

GAX.ver=function(){ if(!gOk())return gaFail('GA4 변화 감지'); var Y=YD(), H=SH(), pd=PD(), w=gWin(), e=ED().by;
  var yl=Y.length?'<ul class="el">'+Y.slice(0,6).map(function(r){ return '<li>'+esc(r.label)+' ('+esc(r.event)+'): '+p1(r.today)+' · 앞 7일 평균 '+p1(r.mean)+' ('+(r.diff>0?'+':'')+r.diff+'%p, 표준점수 '+r.z+')</li>'; }).join('')+'</ul>':'<p class="muted">평소(앞 7일) 범위를 크게 벗어난 행동은 없습니다.</p>';
  var hl=H.length?'<ol class="erl">'+H.slice(0,8).map(function(r){ return '<li class="shf '+(r.diff>0?'up':'dn')+'"><b>\''+esc(r.label)+'\' '+(r.diff>0?'급증':'급감')+': '+p1(r.before)+' → '+p1(r.after)+'</b> <span class="muted">'+md(r.date)+'부터 · '+esc(r.event)+'</span><br><span class="muted">'+esc(r.related?'직전·당일 관련 패치: '+r.related:r.patches?'직전·당일 패치 '+r.patches+'건 중 이름이 겹치는 것은 없습니다.':'직전·당일 패치 기록이 없습니다.')+'</span> <button class="lnk" data-a="gsel" data-k="ev" data-v="'+esc(r.event)+'">추이 보기</button></li>'; }).join('')+'</ol>':'<p class="muted">기준을 넘는 큰 변화는 아직 없습니다.</p>';
  var L=evL(), evs=Object.keys(L).filter(function(k){ return L[k].kind==='게임'; }).sort(function(a,b){ return L[b].users-L[a].users; }), ev=S.g.ev||(H[0]&&H[0].event)||'js_error';
  var sel='<select data-c="gsel" data-k="ev" aria-label="행동 고르기">'+evs.map(function(k){ return '<option value="'+esc(k)+'"'+(k===ev?' selected':'')+'>'+esc(L[k].label+' ('+k+')')+'</option>'; }).join('')+'</select>';
  var E=e[ev]||{}, vm=[]; w.cur.forEach(function(d,i){ if(pd[d])vm.push({i:i,n:pd[d].length,hot:pd[d].some(function(t){ return hitKw(ev,t); })}); });
  var ptr=gLine([{label:evLab(ev),c:'s1',f:function(d){ return E[d]&&E[d].base>=100?E[d].share:null; }}],{fmt:p1,tick:function(v){ return Math.round(v)+'%'; },vmarks:vm,title:'행동 비율과 패치',
    tipExtra:function(i){ var d=w.cur[i], x=E[d], t=pd[d]||[], rel=t.filter(function(s){ return hitKw(ev,s); }); return (x?'<div>'+num(x.users)+'명 / 방문자 '+num(x.base)+'명 · 1인당 '+x.per_user+'회</div>':'')+(t.length?'<div class="th">그날 패치 '+t.length+'건'+(rel.length?'(관련 '+rel.length+')':'')+'</div>'+(rel.length?rel:t).slice(0,4).map(function(s){ return '<div class="pt2">· '+esc(s)+'</div>'; }).join(''):''); },
    note:'세로 점선 = 패치가 나간 날(진하면 이 행동과 이름이 겹치는 제목)'});
  var days=Object.keys(pd).sort().reverse().slice(0,7), pl=days.length?days.map(function(d){ return '<details class="er"><summary>'+md(d)+' · '+pd[d].length+'건</summary><ul class="el">'+pd[d].map(function(t){ return '<li>'+esc(t)+'</li>'; }).join('')+'</ul></details>'; }).join(''):'<p class="muted">패치 노트를 읽지 못했습니다.</p>';
  return '<div class="g2">'+gcard('어제가 평소와 달랐던 행동 (GA4)',yl,hlp('<p>마지막으로 끝난 날을 앞 7일과 비교했습니다(표준점수 2 이상, 3%p 이상 차이만).</p>'))+gcard('최근 패치 노트',pl,'<span class="pill">게임 저장소 패치 노트</span>')+'</div>'+
    gcard('크게 달라진 행동과 그때 나간 패치 (GA4)',hl,hlp('<p>행동마다 그날부터 3일 평균이 앞 7일 평균보다 5%p 이상(상대적으로 40% 이상) 달라진 날을 찾고, 전날·당일 패치 제목 중 관련 있어 보이는 것을 붙였습니다. 같은 때 일어난 일일 뿐 원인으로 확정하지 않습니다.</p>'))+
    gcard('행동 비율과 패치 날짜 겹쳐 보기 (GA4)',sel+ptr,wpill())+gcard('게임 버전별 비교 (GA4)',table('g-vs',VS(),['ver','users','team_pct','season_pct','err_pct'],{max:15}),tot()); };

GAX.src=function(){ if(!gOk())return gaFail('GA4 유입'); var U=segOf('유입'), B=U.filter(function(r){ return r.users>=30&&r.gm_pct!=null&&r.season_pct!=null; });
  var fmk=sum(U.filter(function(r){ return /에펨코리아/.test(r.seg); }),function(r){ return r.users; }), all=tiles().active;
  return gcard('어디서 알고 왔나 (GA4)',hbars(U.map(function(r){ return {label:r.seg,v:r.users,tip:r.seg+'\n처음 이 경로로 온 사람 '+num(r.users)+'명\n1인당 세션 '+r.spu+'회 · 세션당 '+r.eng_min+'분'}; }),{top:9,fmt:function(x){ return num(x.v)+'명'; }})+(fmk?'<p class="note">에펨코리아(PC+모바일)에서 온 사람이 '+p1(fmk/all*100)+'입니다.</p>':''),tot())+
    gcard('어디서 온 사람이 깊이 들어가나 (GA4)',bubbles(B.map(function(r){ return {label:r.seg,x:r.gm_pct,y:r.season_pct,r:r.users,tip:r.seg+'\n방문자 '+num(r.users)+'명\n단장 생성 '+p1(r.gm_pct)+'\n시즌 개막 '+p1(r.season_pct)}; }),{xl:'단장 생성까지 간 비율',yl:'시즌 개막까지 간 비율',title:'유입 경로별 깊이',empty:'방문자 30명 이상인 경로가 없습니다.'}),tot())+
    gcard('유입 경로별 비교표 (GA4)',table('g-src',U,['seg','users','spu','eng_min','team_pct','gm_pct','draft_done_pct','season_pct','err_pct']),tot()); };
/* cross: source x funnel step (GA4 side) */
GAX.srcStep=function(){ if(!gOk())return gaFail('유입 × 진행 단계 (GA4)'); var U=segOf('유입',30), cols=GSTEP.map(function(s){ return {k:s[2],label:s[1]}; }).concat([{k:'err_pct',label:'오류'}]);
  return gcard('유입 × 진행 단계 (GA4)',heat('g-xss',U.map(function(r){ return {label:r.seg+' ('+num(r.users)+'명)',r:r}; }),cols,function(R,c){ var v=R.r[c.k]; return v==null?null:{v:v,t:p1(v),tip:R.r.seg+' · '+c.label+'\n'+p1(v)+' ('+num(R.r.users)+'명 중)'}; },{norm:'col',corner:'유입 경로',fmt:p1}),tot()); };

GAX.entry=function(){ if(!gOk())return gaFail('GA4 진입점'); var P=PS(), w=gWin(), D=gDates();
  var site=gR('src_stats').filter(function(r){ return r.site!=='self'&&r.site!=='unknown'&&r.users>=10; });
  var top=P.filter(function(r){ return r.recent7+r.prev7>0; }).sort(function(a,b){ return (b.recent7+b.prev7)-(a.recent7+a.prev7); }).slice(0,5), rd={}, rds={};
  gR('ref_daily').forEach(function(r){ rd[r.post+'|'+r.date]=r.users; rds[r.date]=1; }); var rdd=Object.keys(rds).sort();
  var nm=function(t){ return t.site_ko+' '+(t.is_post?t.raw.replace(/^[^/]+/,'').slice(0,26):'(글 주소 없음)'); }, C6=['s1','s2','s3','s4','s5'];
  var pt=lineChart(rdd.map(md),top.map(function(t,i){ return {label:nm(t),c:C6[i],pts:rdd.map(function(d){ return rd[t.raw+'|'+d]||0; })}; }),{unit:'명',legend:1,title:'글별 진입',empty:'최근 14일 동안 주소가 남은 진입이 없습니다.'});
  var wk=[1,2,3,4,5,6,0].map(function(i){ var rs=gR('daily').filter(function(r){ return inW(r.date)&&r.date!==gToday()&&wdOf(r.date)===i; }); return {i:i,n:rs.length,u:rs.length?Math.round(mean(rs.map(function(r){ return +r.active_users; }))):null,nw:rs.length?Math.round(mean(rs.map(function(r){ return +r.new_users; }))):null}; });
  var mx=Math.max.apply(null,wk.map(function(x){ return x.u||0; }));
  var NR={}; gR('daily_newret').forEach(function(r){ NR[r.date]=r; });
  var nr=gLine([{label:'새 방문자',c:'s2',f:function(d){ return NR[d]?NR[d]['new']:null; }},{label:'재방문자',c:'s1',f:function(d){ return NR[d]?NR[d].returning:null; }}],{unit:'명',title:'새로 온 사람과 다시 온 사람',tipExtra:function(i){ var r=NR[w.cur[i]]; return r&&r['new']+r.returning?'<div>재방문 비중<b>'+p1(r.returning/(r['new']+r.returning)*100)+'</b></div>':''; }});
  var EE=[['entry_event','게임이 직접 계산한 진입점'],['entryref_event','글별로 실제로 어디까지 갔나'],['app_event','앱 안 브라우저별'],['entry1_event','처음 들어온 경로별']], miss=[], more='';
  EE.forEach(function(x){ var R=gR(x[0]); if(!R.length){ miss.push(x[1]+'('+x[0]+')'); return; } more+=gcard(x[1]+' (GA4)',table('g-'+x[0],entryG(R,x[0]==='entry_event'?'entry':x[0]==='entryref_event'?'entry_ref':x[0]==='app_event'?'app':'entry1'),['entry','users','team_pct','gm_pct','season_pct','err_pct'],{max:25}),tot()); });
  var vn=gR('visit_n'); if(vn.length){ var b={}; vn.forEach(function(r){ var n=+r.visit_n, k=n>=20?'20번 이상':n>=10?'10~19번':n>=5?'5~9번':n+'번째'; b[k]=(b[k]||0)+(+r.users); });
    more+=gcard('몇 번째 방문인가 (GA4)',hbars(['1번째','2번째','3번째','4번째','5~9번','10~19번','20번 이상'].filter(function(k){ return b[k]; }).map(function(k){ return {label:k,v:b[k]}; }),{sort:false,other:false,fmt:function(x){ return num(x.v)+'명'; }}),tot()); } else miss.push('몇 번째 방문인가(visit_n)');
  return gcard('사이트별로 누가 얼마나 깊이 들어가나 (GA4)',table('g-site',site.map(function(r){ return Object.assign({},r); }),['site_ko','users','returning_pct','spu','min_per_session','engaged_pct','team_pct','gm_pct','season_pct','err_pct']),tot())+
    gcard('어느 글에서 들어왔나 (GA4)',table('g-post',P.slice().sort(function(a,b){ return b.users-a.users; }),['site_ko','post','users','first_date','recent7','peak'],{max:30}),tot())+
    gcard('최근 14일 글별 진입 추이 (GA4)',pt,'<span class="pill">GA4 파일이 최근 14일만 담음</span>')+
    '<div class="g2">'+gcard('처음 연 주소의 꼬리표 (GA4)',hbars(gR('landing_tags').map(function(r){ return {label:r.tag,v:+r.sessions,tip:r.tag+'\n세션 '+num(r.sessions)+'회 · 방문자 '+num(r.users)+'명'}; }),{top:8,fmt:function(x){ return num(x.v)+'회'; }})+table('g-land',gR('landing'),['page','sessions','users'],{max:15}),tot())+
    gcard('요일별 평균 방문자 (GA4)',hbars(wk.filter(function(x){ return x.u!=null; }).map(function(x){ return {label:'일월화수목금토'.charAt(x.i)+'요일',v:x.u,c:x.u===mx?'':'mute',txt:num(x.u)+'명 · 신규 '+num(x.nw),tip:'일월화수목금토'.charAt(x.i)+'요일 평균('+x.n+'일)\n방문자 '+num(x.u)+'명 · 신규 '+num(x.nw)+'명'}; }),{sort:false,other:false}),'<span class="pill on">'+esc(wLab())+', 오늘 뺌</span>')+'</div>'+
    gcard('새로 온 사람과 다시 온 사람 (GA4)',nr,wpill())+more+(miss.length?gnone('아직 비어 있는 GA4 진입점 파일',miss.join(', ')):''); };

GAX.funnel=function(){ if(!gOk())return gaFail('GA4 진행 단계'); var w=gWin(), T={}; gR('cohort_funnel').forEach(function(r){ if(inW(r.cohort_date))T[r.event]=(T[r.event]||0)+(+r.users); });
  var lab={session_start:'첫 방문(세션 시작)',title_view:'타이틀 화면',screen:'화면 이동',team_pick:'구단 선택',gm_created:'단장 생성',draft_begin:'드래프트 시작(드래프트 게임만)',draft_done:'드래프트 완료(드래프트 게임만)',season_open:'시즌 개막',season_end:'시즌 종료'};
  var wf=funnel(['session_start','team_pick','gm_created','draft_begin','draft_done','season_open','season_end'].map(function(k){ return {label:lab[k],n:T[k]||0,skip:/^draft_|season_open/.test(k)&&k!=='season_end'?1:0}; }),{unit:'명',empty:'이 기간에 처음 온 사람 기록이 없습니다.'});
  var ev={}; gR('events').forEach(function(e){ ev[e.event]=+e.users; });
  var wf2=funnel([['first_visit','첫 방문'],['team_pick','구단 선택'],['gm_created','단장 생성'],['draft_begin','드래프트 시작(드래프트 게임만)'],['draft_done','드래프트 완료'],['season_open','시즌 개막'],['season_end','시즌 종료']].map(function(s){ return {label:s[1],n:ev[s[0]]||0,skip:/^draft_|season_open/.test(s[0])?1:0}; }),{unit:'명'});
  var me={}; gR('mode_event').forEach(function(r){ if(r.event==='gm_created')me[r.mode]=+r.users; });
  var mtx=me.take&&me.fd?'<p>시작 방식이 기록된 뒤 단장 생성은 <b>단장 취임(드래프트 없음) '+num(me.take)+'명</b>, <b>드래프트 게임 '+num(me.fd)+'명</b>입니다(단장 취임 '+p1(me.take/(me.take+me.fd)*100)+'). 그래서 단장 생성 → 드래프트 시작 사이의 감소는 이탈이 아니라 시작 방식 차이입니다.</p>':'<p class="muted">시작 방식(mode) 기록이 아직 없습니다.</p>';
  var dm={}, i05=w.cur.indexOf('2026-11-05'); gR('date_event').forEach(function(r){ if(r.event==='gm_created'||r.event==='draft_begin')(dm[r.date]=dm[r.date]||{})[r.event]=+r.users; });
  var dmc=gLine([{label:'단장 만든 사람 중 드래프트 시작',c:'s1',f:function(d){ var x=dm[d]; return x&&(x.gm_created||0)>=30?r1((x.draft_begin||0)/x.gm_created*100):null; }}],{fmt:p1,tick:function(v){ return Math.round(v)+'%'; },vmarks:i05>=0?[{i:i05,hot:1,n:4}]:null,note:i05>=0?'빨간 점선: 11/5 저녁 단장 취임(드래프트 없음) 추가':'',tipExtra:function(i){ var x=dm[w.cur[i]]; return x?'<div>단장 생성 '+num(x.gm_created)+'명 중 드래프트 시작 '+num(x.draft_begin||0)+'명</div>':''; }});
  var cs=CS().filter(function(r){ return inW(r.cohort_date); }).reverse(), cc=[['team_pick','구단 선택'],['gm_created','단장 생성'],['draft_begin','드래프트 시작'],['season_open','시즌 개막'],['season_end','시즌 종료'],['js_error','오류']];
  var csh=heat('g-cs',cs.map(function(r){ return {label:md(r.cohort_date)+' ('+num(r.users)+'명)',r:r}; }),cc.map(function(c){ return {k:c[0],label:c[1]}; }),function(R,c){ return {v:R.r[c.k],t:Math.round(R.r[c.k])+'%',tip:md(R.r.cohort_date)+'에 처음 온 '+num(R.r.users)+'명\n'+c.label+': '+p1(R.r[c.k])}; },{norm:'col',corner:'첫 방문일',fmt:p1,empty:'이 기간에 50명 이상 처음 온 날이 없습니다.'});
  var sf=function(dim,min){ var L=segOf(dim,min), C6=['s1','s2','s3','s4','s5','s6']; return lineChart(GSTEP.map(function(s){ return s[1]; }),L.map(function(r,i){ return {label:r.seg+' ('+num(r.users)+'명)',c:C6[i%6],pts:GSTEP.map(function(s){ return r[s[2]]; })}; }),{fmt:p1,tick:function(v){ return Math.round(v)+'%'; },max:100,legend:1,title:dim+'별 단계'}); };
  var D=gR('daily'), pk=D.reduce(function(a,b){ return +b.active_users>+(a.active_users||0)?b:a; },{}).date, pde={}; gR('date_event').forEach(function(r){ if(r.date===pk)pde[r.event]=+r.users; });
  var pkd=[['first_visit','첫 방문'],['team_pick','구단 선택'],['gm_created','단장 생성'],['draft_begin','드래프트 시작'],['draft_pick','드래프트 지명'],['draft_done','드래프트 완료'],['season_open','시즌 개막']].map(function(s){ return {label:s[1],v:pde[s[0]]||0,c:s[0]==='draft_begin'?'bad':''}; });
  return gcard('처음 온 사람이 어디까지 가나 (GA4, 첫 방문일 묶음)',wf+'<p class="note">이 기간에 처음 온 사람을 지금까지 따라간 값입니다. 최근에 온 사람은 진행할 시간이 짧아 뒤 단계가 낮습니다. \'가장 큰 이탈\'은 드래프트·개막 단계를 빼고 고릅니다.</p>',wpill())+
    gcard('단계별 인원 (GA4, 한 번이라도 남긴 사람)',wf2,tot()+hlp('<p>각 단계 이벤트를 집계 기간 동안 한 번이라도 남긴 사람 수입니다. 같은 사람이 순서대로 지나갔다는 보장은 없습니다.</p>'))+
    '<div class="g2">'+gcard('드래프트 단계를 읽을 때: 시작 방식이 두 가지입니다',mtx,tot())+gcard('단장을 만든 사람 중 드래프트를 시작한 비율 (GA4)',dmc,wpill())+'</div>'+
    gcard('첫 방문일별로 어디까지 갔나 (GA4)',csh,wpill())+'<div class="g2">'+gcard('기기별로 어디까지 가나 (GA4)',sf('기기',100),tot())+gcard('운영체제별로 어디까지 가나 (GA4)',sf('운영체제',150),tot())+'</div>'+
    gcard('확인: 방문자 최다일('+md(pk)+') 하루만',hbars(pkd,{sort:false,other:false,fmt:function(x){ return num(x.v)+'명'; }})+(pde.gm_created?'<p class="note">이날 단장을 만든 사람 중 드래프트 시작을 남긴 사람은 '+p1((pde.draft_begin||0)/pde.gm_created*100)+'입니다.</p>':'')); };

/* cohort table: first-visit week x days since (pooled, only when every day of that week has reached the day) */
var CDAYS=[1,2,3,4,5,6,7,10,14,21,28,30];
GAX.cohortTable=function(){ if(!gOk())return gaFail('주별 × 경과일 코호트 (GA4)'); var R=RC().filter(function(o){ return !perN()||o.week>=weekOf(gWin().from); }).reverse();
  return gcard('주별 × 경과일 재방문 코호트 (GA4)',heat('g-coh',R.map(function(o){ return {label:md(o.week)+' 주 ('+num(o.users)+'명)',o:o}; }),CDAYS.map(function(d){ return {k:d,label:d+'일'}; }),function(R2,c){ var x=R2.o.pts[c.k]; return x?{v:r1(x.p),t:p1(x.p),tip:md(R2.o.week)+' 주에 처음 온 '+num(x.n)+'명\n'+c.k+'일째 다시 온 사람 '+num(x.x)+'명 ('+p1(x.p)+')'+(x.n<MIN_N?'\n표본 적음':'')}:null; },{norm:'col',corner:'처음 온 주',fmt:p1,empty:'이 기간에 처음 온 주가 없습니다.'})+'<p class="note">빈칸은 그 주의 모든 날이 아직 그 날수를 채우지 못한 곳입니다. 칸(열)마다 가장 높은 주가 가장 진합니다.</p>',wpill()); };
GAX.ret=function(){ if(!gOk())return gaFail('GA4 재방문'); var w=gWin(), ds=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,21,28,30];
  var cur=ds.map(function(d){ return retPool(d,inW); }), prv=ds.map(function(d){ return retPool(d,inP); });
  var L=[{label:'이 기간에 처음 온 사람',c:'s1',pts:cur.map(function(x){ return x.n>=MIN_N?r1(x.p):null; })}]; if(S.cmp&&w.prev.length)L.unshift({label:'지난 기간에 처음 온 사람',c:'pv',dash:1,pts:prv.map(function(x){ return x.n>=MIN_N?r1(x.p):null; })});
  var rl=lineChart(ds.map(function(d){ return d+'일째'; }),L,{fmt:p1,tick:function(v){ return Math.round(v)+'%'; },legend:1,title:'며칠째 다시 오나',tipExtra:function(i){ return '<div>분모(그 날수를 채운 사람)<b>'+num(cur[i].n)+'명</b></div>'; },empty:'이 기간에 날수를 채운 첫 방문 묶음이 없습니다.'});
  var c=COH(), dts=Object.keys(c.d0).filter(inW).sort().reverse(), last=gDates().slice(-2)[0];
  var grid=heat('g-cg',dts.map(function(d){ return {label:md(d)+' ('+num(c.d0[d])+'명)',d:d}; }),[1,2,3,4,5,6,7,8,9,10,11,12,13,14].map(function(k){ return {k:k,label:k+'일'}; }),function(R,col){ var b=c.d0[R.d]; if(!b||ageDays(R.d,last)<col.k)return null; var x=(c.dn[R.d]||{})[col.k]||0, p=x/b*100; return {v:r1(p),t:Math.round(p)+'',tip:md(R.d)+'에 처음 온 '+num(b)+'명\n'+col.k+'일째 '+num(x)+'명 ('+p1(p)+')'}; },{norm:'all',corner:'첫 방문일',fmt:p1});
  var Y=gR('gm_year'), ys={}; Y.forEach(function(r){ if(/^\d+$/.test(r.gm_year))(ys[r.gm_year]=ys[r.gm_year]||{gm_year:+r.gm_year})[r.event]=+r.users; }); var yr=Object.keys(ys).map(function(k){ return ys[k]; }).sort(function(a,b){ return a.gm_year-b.gm_year; });
  var NR={}; gR('daily_newret').forEach(function(r){ NR[r.date]=r; });
  return gcard('처음 온 뒤 며칠째에 다시 오나 (GA4)',rl+'<p class="note">분모가 '+MIN_N+'명 미만인 날수는 그리지 않습니다. 뒤로 갈수록 계산에 쓰인 사람이 적습니다.</p>',wpill())+GAX.cohortTable()+
    gcard('첫 방문일별 재방문율 (GA4, %)',grid,wpill())+
    '<div class="g2">'+gcard('단장 몇 년차까지 시즌을 끝냈나 (GA4)',hbars(yr.map(function(r){ return {label:r.gm_year+'년차',v:r.season_end||0}; }),{sort:false,top:12,other:false,fmt:function(x){ return num(x.v)+'명'; }})+table('g-gy',yr,['gm_year','season_open','season_end','gm_out']),tot())+
    gcard('날마다 새로 온 사람과 다시 온 사람 (GA4)',gLine([{label:'다시 온 사람',c:'s1',f:function(d){ return NR[d]?NR[d].returning:null; }},{label:'처음 온 사람',c:'s2',f:function(d){ return NR[d]?NR[d]['new']:null; }}],{unit:'명',title:'신규·재방문'}),wpill())+'</div>'; };

GAX.env=function(){ if(!gOk())return gaFail('GA4 기기·운영체제'); var dim=S.g.ed||'기기', L=SEG().filter(function(r){ return r.dim===dim&&r.eng_min!=null&&r.users>=100; });
  var chips='<div class="chips" role="group" aria-label="구분">'+['기기','운영체제','유입'].map(function(k){ return '<button data-a="gsel" data-k="ed" data-v="'+k+'" class="'+(dim===k?'on':'')+'" aria-pressed="'+(dim===k)+'">'+k+'</button>'; }).join('')+'</div>';
  var a=tiles().active;
  return gcard('기기·운영체제별 비교표 (GA4)',table('g-dev',SEG().filter(function(r){ return r.dim==='기기'||r.dim==='운영체제'; }),['seg','users','spu','eng_min','team_pct','gm_pct','draft_done_pct','season_pct','err_pct']),tot())+
    gcard('운영체제 · 브라우저별 비교 (GA4)',table('g-br',BS(),['key','users','screen_pct','team_pct','gm_pct','season_pct','err_pct'],{max:30})+'<p class="note">방문자 100명 이상 조합만. \'(in-app)\'·Webview는 커뮤니티·메신저 앱 안에서 연 경우, \'화면 이동\'은 타이틀 다음 화면까지 간 비율입니다.</p>',tot())+
    '<div class="g2">'+gcard('한 번 접속에 몇 분 머무나 (GA4)',chips+hbars(L.map(function(r){ return {label:r.seg,v:r.eng_min,txt:r.eng_min.toFixed(1)+'분 · '+num(r.users)+'명',tip:r.seg+' ('+r.dim+')\n세션당 평균 '+r.eng_min.toFixed(1)+'분\n1인당 세션 '+r.spu+'회'}; }),{top:10}),tot())+
    gcard('어느 지역에서 하나 (GA4, 상위 10곳)',hbars(gR('cities').map(function(r){ return {label:r.city,v:+r.users}; }),{top:10,other:false,fmt:function(x){ return num(x.v)+'명'; }})+'<h4>기기 종류</h4>'+hbars(gR('devices').map(function(r){ return {label:r.device,v:+r.users,txt:num(r.users)+'명 · '+p1(r.users/a*100)}; }),{other:false}),tot())+'</div>'; };

GAX.feat=function(){ if(!gOk())return gaFail('GA4 게임 행동'); var L=evL(), e=ED().by, w=gWin(), evs=Object.keys(L).filter(function(k){ return L[k].kind==='게임'; }).sort(function(a,b){ return L[b].users-L[a].users; }), ev=S.g.ev2||'draft_begin', E=e[ev]||{};
  var sel='<select data-c="gsel" data-k="ev2" aria-label="행동 고르기">'+evs.map(function(k){ return '<option value="'+esc(k)+'"'+(k===ev?' selected':'')+'>'+esc(L[k].label+' ('+k+')')+'</option>'; }).join('')+'</select>';
  var c1=gLine([{label:'방문자 중 한 사람',c:'s1',f:function(d){ return E[d]?E[d].share:null; }}],{fmt:p1,tick:function(v){ return Math.round(v)+'%'; },title:'행동 비율',tipExtra:function(i){ var x=E[w.cur[i]]; return x?'<div>'+num(x.users)+'명 / '+num(x.base)+'명</div>':''; }});
  var c2=gLine([{label:'1인당 횟수',c:'s3',f:function(d){ return E[d]?E[d].per_user:null; }}],{title:'1인당 횟수',h:150,note:'갑자기 튀는 날은 반복 전송·같은 동작 반복을 의심할 날입니다.'});
  var top=evs.slice(0,18), hm=heat('g-evh',top.map(function(k){ return {label:L[k].label,k:k}; }),w.cur.map(function(d){ return {k:d,label:md(d)}; }),function(R,c){ var x=(e[R.k]||{})[c.k]; return x&&x.share!=null?{v:x.share,t:Math.round(x.share)+'',tip:R.label+' · '+md(c.k)+'\n'+p1(x.share)+' ('+num(x.users)+'명, 1인당 '+x.per_user+'회)'}:null; },{norm:'row',corner:'행동',fmt:p1});
  var act=tiles().active, st=evs.map(function(k){ var x=L[k]; return {label:x.label,event:k,users:+x.users,share_pct:r1(x.users/act*100),per_user:r1(x.event_count/x.users)}; });
  return gcard('행동 하나를 골라 날짜별로 보기 (GA4)',sel+c1+c2,wpill())+gcard('날짜별로 어떤 행동이 많았나 (GA4, 상위 18개, %)',hm+'<p class="note">줄마다 그 행동이 가장 많은 날을 가장 진하게 칠했습니다(줄끼리 진하기를 비교하지 마세요). 맨 오른쪽(오늘)은 하루가 끝나지 않은 값입니다.</p>',wpill())+
    gcard('게임 안에서 무엇을 많이 했나 (GA4, 전체 기간 합계)',table('g-ev',st,['label','event','users','share_pct','per_user']),tot())+(gR('feature_use').length?'':gnone('어떤 버튼(기능)을 누르나 (GA4)','feature_use')); };

GAX.err=function(){ if(!gOk())return gaFail('GA4 오류'); var E=(ED().by.js_error)||{}, w=gWin(), dim=S.g.erd||'기기', today=gToday();
  var c=gLine([{label:'오류 겪은 비율',c:'s2',f:function(d){ var x=E[d]; return x&&x.base>=30&&d!==today?x.share:null; }}],{fmt:p1,tick:function(v){ return Math.round(v)+'%'; },title:'오류 겪은 비율',tipExtra:function(i){ var x=E[w.cur[i]]; return x?'<div>'+num(x.users)+'명 / 방문자 '+num(x.base)+'명</div>':''; }});
  var pool=function(L){ var x=0,n=0; L.forEach(function(d){ var r=E[d]; if(r&&r.base>=30&&d!==today){ x+=r.users; n+=r.base; } }); return n?x/n*100:null; };
  var chips='<div class="chips" role="group" aria-label="구분">'+['기기','운영체제','유입'].map(function(k){ return '<button data-a="gsel" data-k="erd" data-v="'+k+'" class="'+(dim===k?'on':'')+'" aria-pressed="'+(dim===k)+'">'+k+'</button>'; }).join('')+'</div>';
  var sg=segOf(dim,100).filter(function(r){ return r.err_pct!=null; }), pc=segOf('기기').filter(function(r){ return r.seg==='PC'; })[0], mo=segOf('기기').filter(function(r){ return r.seg==='모바일'; })[0];
  return gcard('날마다 방문자 중 몇 %가 오류를 겪었나 (GA4)',c+(w.prev.length?'<p class="note">그 전 '+w.prev.length+'일 평균 '+p1(pool(w.prev))+', 이 기간 평균 '+p1(pool(w.cur))+'(오늘과 방문자 30명 미만인 날은 뺌, 사람 수로 가중).</p>':''),wpill())+
    gcard('어디서 오류가 많나 (GA4)',chips+hbars(sg.map(function(r){ return {label:r.seg,v:r.err_pct,txt:p1(r.err_pct)+' · '+num(r.users)+'명 중',tip:r.seg+'\n오류를 겪은 사람 '+p1(r.err_pct)+'\n세션당 '+(r.eng_min==null?'-':r.eng_min.toFixed(1))+'분'}; }),{top:10})+(pc&&mo?'<p class="note">PC는 접속 시간이 길어(PC '+pc.eng_min+'분, 모바일 '+mo.eng_min+'분) 오류에 부딪힐 기회도 많습니다.</p>':''),tot())+
    gcard('가장 많은 오류 메시지 (GA4)',table('g-err',gR('errors'),['msg','src','users','events'],{max:40}),tot()); };
/* cross: version x error (GA4 version_event and the game's per-version error rate, joined by the version string) */
GAX.verErr=function(){ var G=gOk()?VS():[], gm={}; ((S.d&&S.d.tables&&S.d.tables.ver_compare)||[]).forEach(function(r){ gm[r.ver]=r; });
  var keys={}; G.slice(0,25).forEach(function(r){ keys[r.ver]=1; }); Object.keys(gm).forEach(function(k){ keys[k]=1; });
  var rows=Object.keys(keys).map(function(v){ var g=G.filter(function(r){ return r.ver===v; })[0]||{}, m=gm[v]||{}; return {ver:v,ga_users:g.users==null?null:g.users,ga_err_pct:g.err_pct==null?null:g.err_pct,gm_sessions:m.sessions==null?null:m.sessions,gm_err100:m.errors_per_100==null?null:m.errors_per_100}; })
    .filter(function(r){ return r.ga_users!=null||r.gm_sessions!=null; }).sort(function(a,b){ return (b.ga_users||0)-(a.ga_users||0)||(b.gm_sessions||0)-(a.gm_sessions||0); });
  var both=rows.filter(function(r){ return r.ga_users!=null&&r.gm_sessions!=null; }).length;
  return '<section class="card ga xc"><header><h3>버전 × 오류 (GA4와 게임 기록)</h3>'+hlp('<p>GA4: 그 버전에서 세션을 시작한 사람 중 js_error를 남긴 비율(전체 기간). 게임 기록: 그 버전 세션 100번당 오류 수(위 기간). 버전 문자열이 같은 것끼리 한 줄에 놓았습니다.</p>')+'</header>'+
    (gOk()?hbars(G.filter(function(r){ return r.users>=MIN_N; }).slice(0,10).map(function(r){ return {label:r.ver,v:r.err_pct,n:r.users,txt:p1(r.err_pct)+' · '+num(r.users)+'명',tip:r.ver+'\nGA4 오류 겪은 비율 '+p1(r.err_pct)+'\n방문자 '+num(r.users)+'명'+(gm[r.ver]?'\n게임 세션 100당 오류 '+gm[r.ver].errors_per_100:'')}; }),{other:false}):'<p class="muted">GA4 데이터 없이 게임 기록만 보입니다.</p>')+
    table('x-ver',rows,['ver','ga_users','ga_err_pct','gm_sessions','gm_err100'],{max:30})+'<p class="note">두 쪽 모두 있는 버전 '+both+'개.</p></section>'; };

GAX.time=function(){ if(!gOk())return gaFail('GA4 시간대'); var w=gWin(), DH={}, hrs=[]; for(var h=0;h<24;h++)hrs.push(h);
  gR('date_hour').forEach(function(r){ (DH[r.date]=DH[r.date]||{})[+r.hour]=+r.users; });
  var hs=function(L){ return hrs.map(function(h){ return sum(L,function(d){ return (DH[d]||{})[h]||0; }); }); }, cur=hs(w.cur), prv=hs(w.prev), tc=sum(cur);
  var S1=[{label:'이 기간',c:'s1',pts:cur}]; if(S.cmp&&w.prev.length)S1.unshift({label:'지난 기간',c:'pv',dash:1,pts:prv});
  var hb=lineChart(hrs.map(function(h){ return h+'시'; }),S1,{unit:'명(시간대별 방문자 합)',legend:1,title:'시간대별 방문자',tipExtra:function(i){ return tc?'<div>이 기간의<b>'+p1(cur[i]/tc*100)+'</b></div>':''; }});
  var H=gR('hourly').slice().sort(function(a,b){ return a.hour-b.hour; }), he=lineChart(H.map(function(r){ return r.hour+'시'; }),[{label:'세션당 머문 시간',c:'s3',pts:H.map(function(r){ return r1(r.eng_sec/60); })}],{fmt:function(v){ return v.toFixed(1)+'분'; },title:'시간대별 머문 시간',tipExtra:function(i){ var r=H[i]; return r?'<div>세션 '+num(r.sessions)+'회 · 방문자 '+num(r.users)+'명</div>':''; }});
  var heng=function(a,b){ var rs=H.filter(function(r){ return r.hour>=a&&r.hour<=b; }), s=sum(rs,function(r){ return r.sessions; }); return s?r1(sum(rs,function(r){ return r.eng_sec/60*r.sessions; })/s):null; };
  var dh=heat('g-dh',w.cur.slice().reverse().map(function(d){ return {label:md(d)+'('+'일월화수목금토'.charAt(wdOf(d))+')',d:d}; }),hrs.map(function(h){ return {k:h,label:h+''}; }),function(R,c){ var v=(DH[R.d]||{})[c.k]; return v==null?null:{v:v,tip:md(R.d)+' '+c.k+'시\n방문자 '+num(v)+'명'}; },{norm:'all',corner:'날짜 \\ 시'});
  var wv={}; w.cur.forEach(function(d){ if(d===gToday())return; var k=wdOf(d), o=wv[k]=wv[k]||{n:0,h:{}}; o.n++; hrs.forEach(function(h){ o.h[h]=(o.h[h]||0)+((DH[d]||{})[h]||0); }); });
  var wh=heat('x-wh',[1,2,3,4,5,6,0].filter(function(k){ return wv[k]; }).map(function(k){ return {label:'일월화수목금토'.charAt(k)+' ('+wv[k].n+'일)',k:k}; }),hrs.map(function(h){ return {k:h,label:h+''}; }),function(R,c){ var o=wv[R.k], v=Math.round(o.h[c.k]/o.n); return {v:v,tip:'일월화수목금토'.charAt(R.k)+'요일 '+c.k+'시\n하루 평균 '+num(v)+'명 ('+o.n+'일)'}; },{norm:'all',corner:'요일 \\ 시',empty:'이 기간에 끝난 날이 없습니다.'});
  return gcard('몇 시에 많이 오나 (GA4)',hb,wpill())+gcard('요일 × 시간대 히트맵 (GA4, 하루 평균 방문자)',wh+'<p class="note">오늘은 뺐습니다. GA4 속성 시간대(한국 시간) 기준.</p>',wpill())+
    gcard('몇 시에 들어온 사람이 오래 하나 (GA4)',he+'<p class="note">0~4시 평균 '+num(heng(0,4))+'분, 7~9시 평균 '+num(heng(7,9))+'분.</p>',tot())+gcard('날짜 × 시간대 방문자 (GA4)',dh,wpill()); };

GAX.live=function(){ if(!gOk())return gaFail('최근 30분 접속자'); var k=tiles(), sm=gR('summary')[0]||{}, RT=gR('realtime').slice().sort(function(a,b){ return b.minutes_ago-a.minutes_ago; }), DH={}, td=gToday(), hrs=[];
  for(var h=0;h<24;h++)hrs.push(h); gR('date_hour').forEach(function(r){ (DH[r.date]=DH[r.date]||{})[+r.hour]=+r.users; }); var p7=gDates().slice(-8,-1);
  var tl='<div class="kr k6">'+gtile('최근 30분 접속',num(k.rt)+'명')+gtile('오늘 방문자',num(k.today)+'명','진행 중')+gtile('누적 방문자',num(sm.active_users)+'명')+gtile('세션',num(sm.sessions)+'회')+gtile('세션당 머문 시간',secs(sm.avg_engagement_sec_per_session))+gtile('이탈률',sm.bounce_rate_pct!=null?sm.bounce_rate_pct+'%':'-')+'</div>';
  var rt=lineChart(RT.map(function(r){ return r.minutes_ago?r.minutes_ago+'분 전':'지금'; }),[{label:'접속자',c:'s1',pts:RT.map(function(r){ return r.users; })}],{unit:'명',title:'최근 30분 접속자',h:170});
  var tdc=lineChart(hrs.map(function(h){ return h+'시'; }),[{label:'지난 7일 같은 시간 평균',c:'pv',dash:1,pts:hrs.map(function(h){ return Math.round(mean(p7.map(function(d){ return (DH[d]||{})[h]||0; }))); })},{label:'오늘',c:'s1',pts:hrs.map(function(h){ var v=(DH[td]||{})[h]; return v==null?null:v; })}],{unit:'명',legend:1,title:'오늘 시간대별'});
  var s=typeof ser==='function'?ser():[], dm={}; s.forEach(function(r){ dm[r.day]=r.active; }); var D={}; gR('daily').forEach(function(r){ D[r.date]=r; });
  var both=gLine([{label:'GA4 방문자',c:'s1',f:function(d){ return D[d]?+D[d].active_users:null; }},{label:'게임 내 활성 기기',c:'s3',f:function(d){ return dm[d]!=null?dm[d]:null; }}],{unit:'명·대',title:'GA4 방문자와 게임 활성 기기',cmp:false});
  var F=briefFinds().slice(0,3), one=briefPart('한 줄 요약');
  return gcard('최근 30분 접속자 (GA4)',tl+rt,'<span class="muted st">'+esc(gaWhen())+'</span>')+'<div class="g2">'+gcard('오늘 시간대별 방문자와 지난 7일 평균 (GA4)',tdc)+gcard('GA4 방문자와 게임 내 활성 기기',both,hlp('<p>GA4는 사이트를 연 사람 수, 게임 기록은 익명 플레이 기록을 켠 기기 중 게임을 연 기기 수입니다. 측정 방법이 달라 GA4가 보통 더 큽니다. 같은 날 함께 오르내리는지를 보세요.</p>'))+'</div>'+
    GAX.daily('GA4 하루 방문자')+gcard('GA4 요약(매시간 갱신, AI용 brief.md 핵심)',S.ga.brief?'<p>'+esc(one)+'</p><ol class="ins">'+F.map(function(f){ return '<li class="lv-'+(f.level==='bad'?'alert':f.level)+'">'+esc(f.title)+'</li>'; }).join('')+'</ol><p class="muted">전체 발견은 개요 화면에 있습니다.</p>':'<p class="bad">요약 글(brief.md)을 불러오지 못했습니다.</p>'); };

/* ---------- GA4 lines for '이번 주 인사이트' (same rules as the worker: n >= MIN_N each side, z test, small-sample marks) ---------- */
function gaIns(){ if(!gOk())return []; return C('ins',function(){ var out=[], push=function(x){ out.push(Object.assign({level:'info',a:null,b:null,n_a:null,n_b:null,z:null,small:0,ga:1},x)); }, P=function(x){ return p1(x*100); };
  var pair=function(L,f,nf,kind,go,txt){ var ok=L.filter(function(r){ return nf(r)>=MIN_N&&f(r)!=null; }); if(ok.length<2)ok=L.filter(function(r){ return nf(r)>=IJ.SMALL_N&&f(r)!=null; }); if(ok.length<2)return;
    var hi=ok.reduce(function(a,b){ return f(b)>f(a)?b:a; }), lo=ok.reduce(function(a,b){ return f(b)<f(a)?b:a; }); if(hi===lo)return; var n1=nf(hi), n2=nf(lo), x1=Math.round(f(hi)/100*n1), x2=Math.round(f(lo)/100*n2), J=judge(x1,n1,x2,n2); if(!J.v)return;
    push({kind:kind,go:go,text:txt(hi,lo),a:r1(f(hi))/100,b:r1(f(lo))/100,n_a:n1,n_b:n2,z:Math.round(J.z*100)/100,small:J.v==='small'?1:0}); };
  var site=gR('src_stats').filter(function(r){ return r.site!=='self'&&r.site!=='unknown'; });
  pair(site,function(r){ return r.season_pct; },function(r){ return r.users; },'ga_src','src',function(h,l){ return 'GA4 유입: '+h.site_ko+'에서 온 사람의 시즌 개막 '+p1(h.season_pct)+', '+l.site_ko+' '+p1(l.season_pct)+' (전체 기간)'; });
  pair(site,function(r){ return r.returning_pct; },function(r){ return r.users; },'ga_ret','entry',function(h,l){ return 'GA4 재방문자 비중: '+h.site_ko+' '+p1(h.returning_pct)+', '+l.site_ko+' '+p1(l.returning_pct)+' (전체 기간)'; });
  pair(segOf('운영체제'),function(r){ return r.team_pct; },function(r){ return r.base; },'ga_os','env',function(h,l){ return 'GA4 첫 단계(구단 선택): '+h.seg+' '+p1(h.team_pct)+', '+l.seg+' '+p1(l.team_pct)+' (전체 기간)'; });
  pair(segOf('기기').filter(function(r){ return r.seg==='PC'||r.seg==='모바일'; }),function(r){ return r.err_pct; },function(r){ return r.base; },'ga_err','err',function(h,l){ return 'GA4 오류 겪은 비율: '+h.seg+' '+p1(h.err_pct)+', '+l.seg+' '+p1(l.err_pct)+' (전체 기간)'; });
  var be={i:{},o:{}}; gR('browser_event').forEach(function(r){ var k=/in-app|Webview/i.test(r.browser)?'i':'o'; be[k][r.event]=(be[k][r.event]||0)+(+r.users); });
  if(be.i.session_start&&be.o.session_start){ var J=judge(be.o.team_pick||0,be.o.session_start,be.i.team_pick||0,be.i.session_start); if(J.v)push({kind:'ga_inapp',go:'env',level:'alert',text:'GA4: 앱 안 브라우저에서 연 사람의 구단 선택 '+P((be.i.team_pick||0)/be.i.session_start)+', 일반 브라우저 '+P((be.o.team_pick||0)/be.o.session_start)+' (전체 기간)',a:(be.o.team_pick||0)/be.o.session_start,b:(be.i.team_pick||0)/be.i.session_start,n_a:be.o.session_start,n_b:be.i.session_start,z:Math.round(J.z*100)/100,small:J.v==='small'?1:0}); }
  var D=gDates().slice(0,-1), tw=D.slice(-7), lw=D.slice(-14,-7), E=ED().by.js_error||{}, pool=function(L){ var x=0,n=0; L.forEach(function(d){ if(E[d]){ x+=E[d].users; n+=E[d].base; } }); return {x:x,n:n}; };
  if(tw.length===7&&lw.length===7){ var a=pool(tw), b=pool(lw), J2=judge(a.x,a.n,b.x,b.n); if(J2.v)push({kind:'ga_errw',go:'err',level:a.x/a.n>b.x/b.n&&J2.v==='sig'?'alert':'info',text:'GA4 오류 겪은 비율 이번 주 '+P(a.x/a.n)+', 지난주 '+P(b.x/b.n),a:a.x/a.n,b:b.x/b.n,n_a:a.n,n_b:b.n,z:Math.round(J2.z*100)/100,small:J2.v==='small'?1:0});
    var DD={}; gR('daily').forEach(function(r){ DD[r.date]=r; }); [['active_users','GA4 하루 방문자'],['new_users','GA4 신규 방문자']].forEach(function(m){ var A=sum(tw,function(d){ return DD[d]?+DD[d][m[0]]:0; }), B=sum(lw,function(d){ return DD[d]?+DD[d][m[0]]:0; }), z=zPois(A,B), ch=B?A/B-1:null;
      if(A>=MIN_N&&B>=MIN_N&&Math.abs(z)>=IJ.Z_SIG&&ch!=null&&Math.abs(ch)>=0.2)push({kind:'ga_vis',go:'ops',level:ch<0?'alert':'info',text:m[1]+' 이번 주 합계 '+num(A)+'명, 지난주 '+num(B)+'명 ('+(ch>0?'+':'')+Math.round(ch*100)+'%)',a:A,b:B,n_a:A,n_b:B,z:Math.round(z*100)/100}); });
    var c=COH(), last=D[D.length-1], r1p=function(L){ var x=0,n=0; L.forEach(function(d){ if(c.d0[d]&&ageDays(d,last)>=1){ n+=c.d0[d]; x+=(c.dn[d]||{})[1]||0; } }); return {x:x,n:n}; }, ra=r1p(tw), rb=r1p(lw), J3=judge(ra.x,ra.n,rb.x,rb.n);
    if(J3.v)push({kind:'ga_d1',go:'ret',level:ra.x/ra.n<rb.x/rb.n&&J3.v==='sig'?'alert':'info',text:'GA4 다음날 재방문: 이번 주 처음 온 사람 '+P(ra.x/ra.n)+', 지난주 '+P(rb.x/rb.n),a:ra.x/ra.n,b:rb.x/rb.n,n_a:ra.n,n_b:rb.n,z:Math.round(J3.z*100)/100,small:J3.v==='small'?1:0}); }
  /* busiest 3-hour window of the last 7 finished days (descriptive share; hour sums count a person once per hour) */
  var DH={}, ht=[]; gR('date_hour').forEach(function(r){ if(tw.indexOf(r.date)>=0)ht[+r.hour]=(ht[+r.hour]||0)+(+r.users); }); var T3=sum(ht);
  if(T3>=MIN_N){ var bi=0, bv=-1; for(var h=0;h<24;h++){ var v=(ht[h]||0)+(ht[(h+1)%24]||0)+(ht[(h+2)%24]||0); if(v>bv){ bv=v; bi=h; } } push({kind:'ga_hour',go:'time',text:'GA4: '+bi+'~'+((bi+2)%24+1)+'시 방문이 최근 7일 전체의 '+p1(bv/T3*100)+' (3시간 창, 시간대별 방문자 합 기준)',a:bv/T3,n_a:T3}); }
  return out; }); }

/* full GA4 aggregate for 'AI에 물어보기' (period-filtered where a file has dates; aggregate-only files whole) */
function gaWin(rows){ var w=gWin(); if(!perN())return rows; return rows.filter(function(r){ var d=r.date||r.cohort_date; return d==null||d>=w.from&&d<=w.to; }); }
function gaFull(){ var G=S.ga; if(G.st!=='ok')return {state:G.st==='loading'?'불러오는 중':'불러오지 못함'};
  var files={}, w=gWin(); GA_FILES.forEach(function(n){ if(Array.isArray(G[n]))files[n]=gaWin(G[n]); else if(G[n+'_err'])files[n]='불러오지 못함'; });
  return {source:GA_BASE+'brief.md',updated_at:gaMeta().updated_at,property_period:[gaMeta().start,gaMeta().end],window:{from:w.from,to:w.to,days:w.n,note:'date·cohort_date가 있는 파일만 이 기간으로 잘랐습니다. 나머지는 GA4 전체 기간 합계입니다. 사람 수는 GA4 기준(기기·브라우저 단위).'},
    one_line:briefPart('한 줄 요약'),findings:briefFinds(),
    calc:{tiles:tiles(),kpi_board:KB().map(function(x){ return {kpi:x.id,label:x.label,unit:x.k.unit,cur:r1(x.cur),prev:r1(x.prev),trend:x.trend,target:x.target}; }),anomalies:ANout().slice(0,30).map(function(r){ return {date:r.date,kpi:r.k.id,v:r1(r.v),mean:r1(r.mu),good:r.good}; }),
      seg_stats:SEG().map(function(r){ var o=Object.assign({},r); delete o.ev; return o; }),browser_stats:BS(),version_stats:VS().slice(0,60),shifts:SH(),yesterday:YD(),cohort_steps:CS().filter(function(r){ return !perN()||inW(r.cohort_date); }).map(function(r){ var o=Object.assign({},r); delete o.raw; return o; }),
      weekly_cohorts:RC().map(function(o){ var p={}; Object.keys(o.pts).forEach(function(k){ p[k]=r1(o.pts[k].p); }); return {week:o.week,users:o.users,pct:p}; }),insights:gaIns()},
    files:files}; }
function gaAsk(){ return gaFull(); }
`;
