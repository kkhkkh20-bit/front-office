/* ---------- 플레이 기록(익명, 테스트용) ----------
 테스트 배포 때 '단장을 만들고 어디까지, 몇 년 차까지 하는지'와 어느 기능을 쓰는지, 어디서 막히는지를 보기 위한 기록.
 - TELE.ga(GA4 측정 ID)가 들어 있어 웹 배포판은 기본으로 켜진다(사용자 결정 11-09). TELE.ph(PostHog)는 비어 있어 꺼져 있다. 둘 다 비면 아무것도 보내지 않는다.
 - 이름·얼굴·저장 내용은 보내지 않는다. 기기마다 무작위 익명 번호만 쓴다. 세션 녹화에서는 입력칸을 가린다.
 - 설정 > 게임 설정에서 언제든 끌 수 있다.
 기록하는 것
 0) 로딩(사이트판만, tools/lib/site-runtime.cjs): boot_start → title_view(load_s 여는 데 걸린 초) / boot_fail(파일 못 받음)·boot_error(여는 중 오류)·boot_slow(20초 넘음)·boot_leave(열리기 전에 떠남)
 1) 시작 퍼널: title_view → team_list → team_pick → gm_created(mode 시작 방식 take/fd, diff, easy, guide) → draft_begin(드래프트 게임만) → draft_done → season_open → season_end(몇 년 차) → gm_out
 2) 기능: trade_propose · trade_offer_answer · fa_negotiate · fa_accept_counter · fa_signed · foreign_sign · draft_pick · train_set · role_set · pos_conv
          mgr_request · mgr_hire · mgr_fire · interview_done · interview_skip · press_play · scoop · overseas_program · mail_action · advance
 3) 화면: screen(어느 화면에서 어느 화면으로, 머문 초)
 4) 세션: session_start · session_end(플레이 시간, 읽은 소식 수, 진행 횟수, 마지막 화면과 게임 날짜)
 5) 오류: js_error(메시지, 위치, 화면, 게임 날짜)
 6) 앱 안 브라우저 안내(00_core.js inappBanner): inapp_notice_shown(app 앱 종류, os) · inapp_notice_click(app, act chrome/copy/close, os)
 7) 게임 서버(대표 12-18 플레이 분석): 위 기록 가운데 이탈·오류 집계용 일부만 묶어서 /api/v1/tele로(teleSrv*). 끄면 함께 꺼진다
 8) 게임 서버 2차(12-18 사용 통계): 기기 안 사용 요약(fo_tele_p)의 구간 값·기능 비트, 기능 사용 횟수, 코호트 복귀, 오류 묶음(teleDay·teleFeat·teleRet). 새 기능 기록: gameplan_set · lineup_edit · editor_apply · hub_get · hub_put · ladder_run · hs_mode · deleg_set · owner_ask · facility_build · scout_assign
 9) 게임 서버 3차(12-18 유입·기기): 첫 방문 때 한 번 정한 구간 값(유입 경로·기기 종류·OS·브라우저 계열·화면 폭·홈 화면 앱·시간대·요일, fo_tele_src)과 UTM 키를 퍼널·복귀·하루 프로필·플레이 초에 붙인다(teleLand·teleEnv·teleSrc). 들어온 주소는 도메인만 쓰고 검색어·경로는 버린다
 모든 기록의 ver: 게임 버전-배포 커밋(없으면 빌드 번호 앞 8자). 단독 파일은 게임 버전만 */
var TELE={ph:'',phHost:'https://us.i.posthog.com',replay:true,ga:'G-78C5MN0LHM',lib:'https://cdn.jsdelivr.net/npm/posthog-js@1.435.5/dist/array.full.js'};
var TELE_GA=TELE.ga; /* 예전 이름 호환 */
function teleOn(){ if(!TELE.ph&&!TELE.ga)return false; try{ if(navigator.webdriver||/^(127\.|localhost$|0\.0\.0\.0$|\[::1\]$)/.test(location.hostname)||location.protocol==='file:')return false; }catch(e){} const m=meta(); return m.tele!==false; } /* 자동 점검·로컬 실행은 보내지 않는다(GA에 127.0.0.1 사용자 510명이 섞여 있었음, 11-08) */
function teleUid(){ try{ let u=localStorage.getItem('dsj_uid'); if(!u){ u='u'+Math.random().toString(36).slice(2,10)+Date.now().toString(36); localStorage.setItem('dsj_uid',u); } return u; }catch(e){ return 'anon'; } }
var TS={q:[],ready:false,fail:false,t0:Date.now(),reads:0,adv:0,space:0,acts:0,err:0,scr:null,scrT:Date.now()};
/* 배포 판별용 버전(11-17): GAME_VER만으로는 배포마다 같은 '0.9'라 어느 배포에서 생긴 일인지 몰랐다 */
function teleVer(){ if(TS.ver!=null)return TS.ver; let v=typeof GAME_VER!=='undefined'?GAME_VER:''; try{ const q=n=>(document.querySelector('meta[name="fronttime-'+n+'"]')||{}).content||''; const c=q('commit'), b=q('build'); if(c||b)v+='-'+(c?c.slice(0,7):b.slice(0,8)); }catch(e){} return TS.ver=v; }
function teleBase(){ const b={ver:teleVer(),tab:UI&&UI.tab||'',sub:UI&&UI.tab&&UI.sub?UI.sub[UI.tab]||'':''};
  try{ if(G){ b.game_year=G.year; b.game_date=dobj(G.day).m+'/'+dobj(G.day).d; b.period=period(); b.gm_year=(G.year-((G.gmP&&G.gmP.y0)||G.startY||G.year))+1; b.team=G.user; b.unemp=!!G.unemp; b.gm_bg=G.gmP?G.gmP.bg:''; } }catch(e){} return b; }
function teleLoad(){ if(window._teleL||!teleOn())return; window._teleL=1;
  if(TELE.ph){ try{ const s=document.createElement('script'); s.async=true; s.crossOrigin='anonymous'; s.src=TELE.lib;
      s.onload=()=>{ try{ window.posthog.init(TELE.ph,{api_host:TELE.phHost,person_profiles:'always',autocapture:false,capture_pageview:false,capture_pageleave:false,persistence:'localStorage',disable_session_recording:!TELE.replay,session_recording:{maskAllInputs:true},loaded:ph=>{ try{ ph.identify(teleUid()); }catch(e){} TS.ready=true; teleFlush(); }}); }catch(e){ TS.fail=true; teleFlush(); } };
      s.onerror=()=>{ TS.fail=true; teleFlush(); }; document.head.appendChild(s); setTimeout(()=>{ if(!TS.ready){ TS.fail=true; teleFlush(); } },8000); }catch(e){ TS.fail=true; } }
  if(TELE.ga){ try{ const pre=!!window._gaBoot; /* 사이트 첫 페이지가 로딩 기록용으로 gtag를 먼저 불렀다(tools/lib/site-runtime.cjs) */ window.dataLayer=window.dataLayer||[]; if(!pre){ window.gtag=function(){ dataLayer.push(arguments); }; gtag('js',new Date()); } if(pre){ gtag('event','page_view',{page_title:'프런트타임'}); return; } /* 첫 페이지가 이미 config를 했다(send_page_view:false): config를 두 번 하지 않고 페이지뷰만 한 번(11-17) */ gtag('config',TELE.ga,{user_id:teleUid(),send_page_view:true,page_title:'프런트타임',cookie_flags:'SameSite=None;Secure'}); /* 처음 한 번 페이지뷰를 보내야 유입 경로(첫 사용자 소스)와 페이지 보고서가 채워진다 */ const s=document.createElement('script'); s.async=true; s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(TELE.ga); document.head.appendChild(s); }catch(e){} } }
/* PostHog 스크립트를 못 불러오면 직접 묶어 보낸다 */
function telePost(evs,beacon){ if(!TELE.ph||!evs.length)return; const body=JSON.stringify({api_key:TELE.ph,batch:evs.map(e=>({event:e.n,timestamp:e.ts,properties:Object.assign({distinct_id:teleUid(),$lib:'dsj-lite'},e.p)}))});
  try{ if(beacon&&navigator.sendBeacon){ navigator.sendBeacon(TELE.phHost+'/batch/',new Blob([body],{type:'application/json'})); return; } fetch(TELE.phHost+'/batch/',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{}); }catch(e){} }
function teleFlush(beacon){ const Q=TS.q.splice(0); if(!Q.length)return; if(TS.ready&&window.posthog&&window.posthog.capture){ for(const e of Q)try{ window.posthog.capture(e.n,e.p,beacon?{transport:'sendBeacon'}:undefined); }catch(x){} } else if(TS.fail)telePost(Q,beacon); else TS.q.unshift(...Q); }
function teleEv(name,p,beacon){ try{ if(!teleOn())return; teleLoad(); const e={n:name,p:Object.assign(teleBase(),p||{}),ts:new Date().toISOString()};
  if(TELE.ga&&window.gtag)try{ gtag('event',name,e.p); }catch(x){} teleSrvEv(name,e.p); if(!TELE.ph)return; TS.q.push(e); if(TS.ready||TS.fail)teleFlush(beacon); }catch(x){} }
/* 게임 서버로도(대표 12-18 '플레이 분석', 관리자 화면 src/ui/cup/05_play_insight.js · 서버 worker/v1/insight.js): 같은 기록 가운데 이탈·오류 집계에 쓰는 것만 골라 /api/v1/tele로 묶어 보낸다.
 - 끄기 설정·자동 점검·로컬 실행 제외는 teleOn() 그대로(끄면 GA와 서버 둘 다 안 보낸다). http(s) 사이트에서만.
 - 보내는 것: 화면 id·머문 초, 세션 시작·끝(마지막 화면, 게임 연차 단계, 끝 직전 화면·행동 3개), 첫 도달 단계 id, 오류 메시지 앞 120자·위치, 로딩 결과. 이름·얼굴·저장 내용·자유 입력은 없다.
 - 묶음: 40개마다, 세션 끝·화면 숨김 때 beacon. 세션당 최대 300개, 한 번에 12KB. 같은 오류는 세션당 한 번
 - 시작 단계(fo_tele_f)는 기기마다 처음 한 번만. 이 기능 전부터 하던 기기(저장이 있음)는 시작 단계를 세지 않는다 */
var TSV={q:[],n:0,max:300,errs:{},trail:[],f:null,first:false,strail:[],fc:{},mc:{},u1:0,sv1:{},errT:{},p:null,src:null,land:null,pl:0};
const TSV_URL='/api/v1/tele', TSV_BATCH=40, TSV_MAXB=12000;
const TSV_ACT=new Set(['trade_propose','trade_offer_answer','fa_negotiate','fa_accept_counter','fa_signed','foreign_sign','draft_begin','draft_pick','draft_done','train_set','role_set','pos_conv','mgr_request','mgr_hire','mgr_fire','interview_done','interview_skip','press_play','scoop','overseas_program','mail_action','advance']);
const TSV_STEP={title_view:'title',team_pick:'team_pick',gm_created:'gm_created',advance:'adv1',mail_action:'mail1',trade_propose:'recruit1',fa_negotiate:'recruit1',foreign_sign:'recruit1',fa_signed:'recruit1',season_open:'season_open',season_end:'season_end',gm_out:'gm_out'};
function teleSrvOk(){ try{ return teleOn()&&/^https?:$/.test(location.protocol); }catch(e){ return false; } }
const teleTok=x=>String(x==null?'':x).replace(/[^A-Za-z0-9_.:-]/g,'_').slice(0,40);
function teleStage(){ try{ if(!G||UI.title)return 'title'; if(G.unemp)return 'unemp'; const y=Math.max(1,Math.min(10,(G.year-((G.gmP&&G.gmP.y0)||G.startY||G.year))+1)); return 'y'+y+':'+period(); }catch(e){ return 'title'; } }
function teleTrail(x){ const t=teleTok(x); if(!t)return; const L=TSV.trail; if(L[L.length-1]!==t)L.push(t); if(L.length>3)L.splice(0,L.length-3); }
function teleSteps(){ if(TSV.f)return TSV.f; let m=null; try{ m=JSON.parse(localStorage.getItem('fo_tele_f')||'null'); }catch(e){}
  if(!m||typeof m!=='object'){ m={}; try{ if(G||(typeof anySave==='function'&&anySave()))m.old=1; }catch(e){} try{ localStorage.setItem('fo_tele_f',JSON.stringify(m)); }catch(e){} } return TSV.f=m; }
function teleStep(k){ const m=teleSteps(); if(m.old||m[k])return; m[k]=1; try{ localStorage.setItem('fo_tele_f',JSON.stringify(m)); }catch(e){} const S=teleSrc(), e={n:'f',k,s1:TSV.first?1:0,g:S.g}; if(S.u&&TL_USTEP.includes(k))e.u=S.u; teleSrv(e); }
function teleGames(){ try{ const r=G&&!G.unemp&&G.sea&&G.sea.rec&&G.sea.rec[G.user]; return r?(r.w|0)+(r.l|0)+(r.t|0):0; }catch(e){ return 0; } }
/* 기기마다 처음 본 오류인지(영향받은 기기 수): 버전+메시지+위치의 짧은 해시만 기기에 남긴다(최대 100개) */
function teleErrFirst(k){ let h=5381; for(let i=0;i<k.length;i++)h=((h<<5)+h+k.charCodeAt(i))|0; const id=(h>>>0).toString(36);
  try{ const L=JSON.parse(localStorage.getItem('fo_tele_e')||'[]'); if(L.includes(id))return 0; L.push(id); localStorage.setItem('fo_tele_e',JSON.stringify(L.slice(-100))); return 1; }catch(e){ return 0; } }
function teleSrv(e,force){ if(!teleSrvOk())return; if(TSV.n>=TSV.max+(force?12:0))return; /* 세션 끝 묶음(끝·기능 횟수·메일·플레이 초·오류 뒤 끝)은 상한을 조금 넘겨도 보낸다 */ TSV.n++; TSV.q.push(e); if(TSV.q.length>=TSV_BATCH)teleSrvFlush(false); }
function teleSrvFlush(beacon){ if(!TSV.q.length)return; if(!teleSrvOk()){ TSV.q.length=0; return; }
  const ev=TSV.q.splice(0,60), mk=()=>JSON.stringify({v:1,d:teleUid(),ver:teleVer(),ev}), size=b=>{ try{ return new TextEncoder().encode(b).length; }catch(e){ return b.length*3; } };
  let body=mk(); while(size(body)>TSV_MAXB&&ev.length>1){ ev.pop(); body=mk(); }
  if(size(body)<=TSV_MAXB)try{ if(!(beacon&&navigator.sendBeacon&&navigator.sendBeacon(TSV_URL,new Blob([body],{type:'application/json'}))))fetch(TSV_URL,{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true,credentials:'omit'}).catch(()=>{}); }catch(e){}
  if(TSV.q.length)teleSrvFlush(beacon); }
/* 새 세션(창을 열거나 숨겼다 다시 볼 때): 지난 세션이 끝난 화면·단계에서 돌아왔다고 알린다(세션 끝 - 돌아옴 = 멈춤) */
function teleSrvStart(){ TSV.n=0; TSV.errs={}; TSV.trail=[]; TSV.strail=[]; TSV.fc={}; TSV.mc={}; TSV.u1=0; TSV.sv1={}; TSV.errT={}; let last=null; try{ last=JSON.parse(localStorage.getItem('fo_tele_last')||'null'); localStorage.removeItem('fo_tele_last'); }catch(e){}
  try{ TSV.first=!localStorage.getItem('fo_tele_s'); localStorage.setItem('fo_tele_s','1'); }catch(e){ TSV.first=false; } teleSteps();
  teleSrv({n:'start'}); if(last&&last.s)teleSrv({n:'back',s:teleTok(last.s),y:teleTok(last.y)}); teleVisit(); teleRet(); }
/* ---- 2차(대표 12-18 '프로그램 사용 통계'): 기기 안 사용 요약(fo_tele_p)과 그 요약 값만 보내는 기록. 서버 worker/v1/insight2.js, 필드 뜻 docs/claude/PLAY-INSIGHT-SCHEMA.md
 - 기기 안에만 둔다: 처음 시작한 날·주·버전, 누적 사용 기능 비트(u)·다시 쓴 기능 비트(r), 처음 본·다시 본 탭, 누적 플레이 초, 접속 일수, 도달 연차, 지난 시즌 수, 진행 단위 횟수, 복귀 보고한 단계
 - 보내는 것: 하루 한 번 프로필(기능 비트 + 구간 값 9개), 전날 이후 돌아옴(간격), 세션 플레이 초, 세션별 기능 사용 횟수, 메일 종류·버튼 클릭 수, 기능·탭을 처음 쓴/다시 쓴 때,
   처음 시작한 주 코호트의 1·3·7·14·30일 복귀, 첫 진행까지 걸린 초와 거친 탭, 끝 직전 화면 3개, 오류 묶음 키 재료(메시지·파일·함수 이름)와 오류 직전 행동 3개
 - 이 기능 전부터 하던 기기(o=1)는 코호트 복귀·첫 진행을 보내지 않는다(처음 시작한 날을 모르므로) */
const TSV_FEAT=['trade_offer','trade_done','fa_talk','fa_sign','draft','gameplan','lineup','train','editor','hub_get','hub_put','ladder','hs','deleg','owner','facility','scout','mail','role','manager','media','overseas','posconv']; /* 비트 순서: 뒤에만 더한다(서버 FEATS와 같다) */
const TSV_FEAT_OF={trade_propose:'trade_offer',fa_negotiate:'fa_talk',fa_accept_counter:'fa_talk',fa_signed:'fa_sign',foreign_sign:'fa_sign',draft_pick:'draft',draft_done:'draft',gameplan_set:'gameplan',lineup_edit:'lineup',train_set:'train',editor_apply:'editor',hub_get:'hub_get',hub_put:'hub_put',ladder_run:'ladder',hs_mode:'hs',deleg_set:'deleg',owner_ask:'owner',facility_build:'facility',scout_assign:'scout',mail_action:'mail',role_set:'role',mgr_request:'manager',mgr_hire:'manager',mgr_fire:'manager',interview_done:'media',interview_skip:'media',press_play:'media',scoop:'media',overseas_program:'overseas',pos_conv:'posconv'};
const TSV_RET=[0,1,3,7,14,30];
/* ---- 3차(대표 12-18 '어디서 온 유저인지부터'): 첫 유입 경로·기기 환경. 서버 worker/v1/insight3.js, 필드 뜻 docs/claude/PLAY-INSIGHT-SCHEMA.md
 - 들어온 주소(document.referrer)는 호스트 이름만 떼어 분류하고 곧바로 버린다. 검색어·경로·전체 주소는 저장하지도 보내지도 않는다.
 - UTM은 이 페이지 주소의 utm_source·utm_medium·utm_campaign만 읽는다. 출처·매체는 허용 목록 밖이면 etc, 캠페인은 영문 소문자·숫자·_- 24자까지(밖이면 etc).
 - 기기 안(fo_tele_src)에 처음 한 번: 구간 값 8개 'src.dev.os.br.scr.pwa.hr.wd'(g), 첫 방문 UTM 키(u), 새 기기 여부(nw). 들어온 도메인은 첫 세션에 한 번 보내기만 하고 남기지 않는다.
 - 이 기능 전부터 하던 기기는 첫 유입을 모르므로 src=old. 기기 환경(종류·OS·브라우저·화면 폭)과 시간대·요일은 fo_tele_src를 처음 만든 때의 값 */
const TL_REF=[['cafe',/(^|\.)cafe\.naver\.com$/],['naver',/(^|\.)naver\.(com|me)$/],['google',/(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/],['daum',/(^|\.)(daum\.net|kakao\.com|kakaocorp\.com|kakao\.co\.kr)$/],['youtube',/(^|\.)(youtube\.com|youtu\.be)$/],
  ['comm',/(^|\.)(dcinside\.com|fmkorea\.com|ruliweb\.com|arca\.live|theqoo\.net|clien\.net|inven\.co\.kr|ppomppu\.co\.kr|todayhumor\.co\.kr|instiz\.net|bobaedream\.co\.kr|dogdrip\.net|humoruniv\.com|82cook\.com|reddit\.com|namu\.wiki)$/],
  ['sns',/(^|\.)(twitter\.com|x\.com|t\.co|instagram\.com|facebook\.com|fb\.com|threads\.net|threads\.com|discord\.com|discord\.gg|tiktok\.com|band\.us|linkedin\.com)$/]];
const TL_USRC=['naver_cafe','cafe','naver','blog','google','daum','kakao','youtube','dc','fmkorea','ruliweb','arca','inven','theqoo','clien','community','x','twitter','instagram','facebook','threads','discord','tiktok','band','sns','email','etc']; /* 서버 UTM_SRC와 같다 */
const TL_UMED=['notice','post','comment','video','description','shorts','banner','profile','chat','share','social','referral','email','cpc','etc']; /* 서버 UTM_MED와 같다 */
const TL_UCAT={naver_cafe:'cafe',cafe:'cafe',naver:'naver',blog:'naver',google:'google',daum:'daum',kakao:'daum',youtube:'youtube',dc:'comm',fmkorea:'comm',ruliweb:'comm',arca:'comm',inven:'comm',theqoo:'comm',clien:'comm',community:'comm',x:'sns',twitter:'sns',instagram:'sns',facebook:'sns',threads:'sns',discord:'sns',tiktok:'sns',band:'sns',sns:'sns'};
const TL_USTEP=['title','team_pick','gm_created','adv1','season_open'];
function teleUtmV(v,L){ if(v==null||v==='')return '-'; v=String(v).trim().toLowerCase().replace(/[\s-]+/g,'_'); return v.length<=30&&L.includes(v)?v:'etc'; }
/* 이 페이지를 어디서 열었나: {c 분류, h 들어온 호스트(다른 사이트일 때만), u UTM 키}. 주소 문자열 자체는 이 함수 밖으로 나가지 않는다 */
function teleLand(){ const o={c:'direct',h:'',u:''}; let host='', self='';
  try{ const m=/^[a-z][a-z0-9+.-]*:\/\/(?:[^@\/?#]*@)?([^\/?#:]+)/i.exec(String(document.referrer||'')); if(m)host=m[1].toLowerCase().replace(/^(www|m|mobile)\./,''); }catch(e){ host=''; }
  try{ self=String(location.hostname||'').toLowerCase().replace(/^(www|m)\./,''); }catch(e){}
  if(host&&host!==self&&host.length<=60&&/^[a-z0-9.-]+$/.test(host)){ o.h=host; o.c='etc'; for(const [c,r] of TL_REF)if(r.test(host)){ o.c=c; break; } }
  else if(!host){ let k=''; try{ k=typeof inappKind==='function'?inappKind():''; }catch(e){} if(k==='kakaotalk'||k==='daum')o.c='daum'; else if(['instagram','facebook','line','band'].includes(k))o.c='sns'; }
  try{ const q=new URLSearchParams(String(location.search||'')), us=q.get('utm_source'), um=q.get('utm_medium'), uc=q.get('utm_campaign');
    if(us||um||uc){ const s=teleUtmV(us,TL_USRC), m=teleUtmV(um,TL_UMED), cl=String(uc==null?'':uc).trim().toLowerCase(), c=!cl?'-':/^[a-z0-9][a-z0-9_-]{0,23}$/.test(cl)?cl:'etc'; o.u=s+'|'+m+'|'+c; if(TL_UCAT[s])o.c=TL_UCAT[s]; } }catch(e){}
  let pwa=false; try{ pwa=!!(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true; }catch(e){}
  if(pwa&&!o.h&&!o.u)o.c='pwa';
  return o; }
/* 기기 환경 구간: 종류·OS 계열·브라우저 계열·화면 폭(CSS px)·홈 화면 앱 */
function teleEnv(){ let ua='', br='etc', scr='x', pwa='0'; try{ ua=String(navigator.userAgent||''); }catch(e){}
  let ios=false; try{ ios=typeof isIOSLike==='function'?isIOSLike():/iP(hone|ad|od)/.test(ua); }catch(e){}
  const os=ios?'ios':/Android/.test(ua)?'android':/CrOS/.test(ua)?'chromeos':/Windows/.test(ua)?'windows':/Macintosh|Mac OS X/.test(ua)?'mac':/Linux|X11/.test(ua)?'linux':'etc';
  const tab=/iPad|Tablet/.test(ua)||(ios&&/Macintosh/.test(ua))||(os==='android'&&!/Mobile/.test(ua)), dev=tab?'tablet':(ios||os==='android'||/Mobi/.test(ua))?'mobile':ua?'pc':'x';
  let k=''; try{ k=typeof inappKind==='function'?inappKind(ua):''; }catch(e){}
  br=k==='kakaotalk'?'kakao':k==='naver'?'naver':k?'inapp':/SamsungBrowser\//.test(ua)?'samsung':/Whale\//.test(ua)?'whale':/Edg(A|iOS)?\//.test(ua)?'edge':/(Firefox|FxiOS)\//.test(ua)?'firefox':/(Chrome|CriOS)\//.test(ua)?'chrome':/Safari\//.test(ua)?'safari':'etc';
  try{ const w=Math.round(+window.innerWidth||0); scr=!w?'x':w<400?'lt400':w<768?'400_767':w<1100?'768_1099':w<1440?'1100_1439':'1440p'; }catch(e){}
  try{ pwa=(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true?'1':'0'; }catch(e){}
  return {dev,os,br,scr,pwa}; }
/* 한국 시간 시간대·요일 */
function teleWhen(t){ const d=new Date((t==null?Date.now():t)+9*3600e3), h=d.getUTCHours(); return [h<6?'0_5':h<12?'6_11':h<18?'12_17':'18_23',['sun','mon','tue','wed','thu','fri','sat'][d.getUTCDay()]]; }
/* 기기의 첫 유입 요약(처음 한 번 만들고 그대로 쓴다) */
function teleSrc(){ if(TSV.src)return TSV.src; let s=null; try{ s=JSON.parse(localStorage.getItem('fo_tele_src')||'null'); }catch(e){}
  if(!s||typeof s!=='object'||s.v!==1||typeof s.g!=='string'){ const L=TSV.land||(TSV.land=teleLand()), E=teleEnv(), W=teleWhen(); let nw=false; try{ nw=!!TSV.first&&!teleSteps().old; }catch(e){}
    s={v:1,g:[nw?L.c:'old',E.dev,E.os,E.br,E.scr,E.pwa,W[0],W[1]].join('.'),u:nw?L.u:'',nw:nw?1:0}; try{ localStorage.setItem('fo_tele_src',JSON.stringify(s)); }catch(e){} }
  return TSV.src=s; }
/* 페이지를 열 때 한 번: 이번 방문의 유입(첫 방문·재방문 따로), 새 기기의 첫 방문이면 들어온 도메인·UTM */
function teleVisit(){ if(TSV.pl||!teleSrvOk())return; TSV.pl=1; const L=TSV.land||(TSV.land=teleLand()), S=teleSrc(), W=teleWhen(), first=!!(TSV.first&&S.nw);
  const e={n:'sg',g:S.g,s:L.c,r:first?0:1,b:W[0]+'.'+W[1]}; if(first){ if(S.u)e.u=S.u; if(L.h)e.h=L.h; } teleSrv(e); }
const teleKst=t=>new Date((t==null?Date.now():t)+9*3600e3).toISOString().slice(0,10);
const teleDd=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
function teleWeek(d){ const t=Date.parse(d+'T00:00:00Z'), w=(new Date(t).getUTCDay()+6)%7; return new Date(t-w*864e5).toISOString().slice(0,10); }
function teleProf(){ if(TSV.p)return TSV.p; let p=null; try{ p=JSON.parse(localStorage.getItem('fo_tele_p')||'null'); }catch(e){}
  if(!p||typeof p!=='object'||p.v!==1){ const d=teleKst(); let o=0; try{ const m=teleSteps(); o=m.old||localStorage.getItem('fo_tele_s')&&!TSV.first?1:0; }catch(e){}
    p={v:1,d0:d,w0:teleWeek(d),v0:teleVer(),o,u:0,r:0,sv:[],sr:[],ps:0,nd:0,ld:'',lm:'',pdd:'',yr:0,se:0,rt:0,ac:{},fp:[],fa:0}; }
  return TSV.p=p; }
function teleProfSave(){ try{ if(TSV.p)localStorage.setItem('fo_tele_p',JSON.stringify(TSV.p)); }catch(e){} }
/* 처음 시작한 주 코호트: 처음 시작한 날로부터 N일 이후 다시 왔으면 그 단계를 한 번만 알린다(0 = 코호트 크기) */
function teleRet(){ if(!teleSrvOk())return; const p=teleProf(); if(p.o)return; const dd=teleDd(p.d0,teleKst()), th=TSV_RET.filter((t,i)=>dd>=t&&!(p.rt&(1<<i))); if(!th.length)return;
  for(const t of th)p.rt|=1<<TSV_RET.indexOf(t); teleProfSave(); const S=teleSrc(), e={n:'rt',w:p.w0,v:p.v0,th,g:S.g}; if(S.u)e.u=S.u; teleSrv(e); }
const teleBk=(x,E,L)=>L[E.filter(e=>x>=e).length];
function teleGmYear(){ try{ return G&&!G.unemp?Math.max(1,(G.year-((G.gmP&&G.gmP.y0)||G.startY||G.year))+1):0; }catch(e){ return 0; } }
function teleMask(){ return (teleProf().u>>>0).toString(36); }
/* 프로필 구간 값 9개(순서는 서버 PROF와 같다): 도달 연차·지난 시즌 수·누적 플레이·접속 일수·세이브 슬롯·난이도·시작 방식·진행 단위·위임 비율 */
function teleProfStr(){ const p=teleProf(), x=[];
  x.push(p.yr>=11?'11p':String(p.yr|0)); x.push(teleBk(p.se|0,[1,2,3,6,11],['0','1','2','3_5','6_10','11p'])); x.push(teleBk(p.ps|0,[600,1800,3600,10800,36000,108000],['a','b','c','d','e','f','g']));
  x.push(teleBk(p.nd|0,[2,4,8,15,31],['1','2_3','4_7','8_14','15_30','31p']));
  let sl='0'; try{ const S=meta().slots||{}; sl=teleBk((typeof SLOT_IDS!=='undefined'?SLOT_IDS:Object.keys(S)).filter(n=>S[n]&&!S[n].deleting).length,[1,2,3],['0','1','2','3p']); }catch(e){} x.push(sl);
  let df='x', md='x', dl='x'; try{ if(G&&G.cfg){ df=G.cfg.hard?'hard':G.cfg.soft?'easy':'norm'; } if(G)md=G.rosterSet?'roster':(G.scn||G.edited)?'custom':'base';
    if(G&&!G.unemp&&typeof AUTO_AREAS!=='undefined'&&typeof autoOn==='function'&&AUTO_AREAS.length){ const r=AUTO_AREAS.filter(([k])=>autoOn(k)).length/AUTO_AREAS.length*100; dl=r<=0?'0':r<=25?'1_25':r<=50?'26_50':r<=75?'51_75':'76_100'; } }catch(e){}
  const ac=p.ac||{}, un=['day','week','auto'].filter(k=>ac[k]>0).sort((a,b)=>ac[b]-ac[a])[0]||'x'; x.push(df,md,un,dl); return x.join('.'); }
/* 하루 한 번 프로필, 그리고 지난 활동일 이후 돌아왔다는 기록(지난 날의 기능 비트로, 서버는 그 날짜에 센다) */
function teleDay(force){ if(!teleSrvOk())return; const p=teleProf(), d=teleKst(); if(p.pdd===d)return; if(!G&&!force)return;
  p.yr=Math.max(p.yr|0,teleGmYear()); p.nd=(p.nd|0)+1; const m=teleMask();
  if(p.ld&&p.lm){ const g=teleDd(p.ld,d); if(g>=1&&g<=30)teleSrv({n:'pr',a:p.lm,g}); }
  teleSrv({n:'pd',a:m,b:teleProfStr(),g:teleSrc().g}); p.pdd=d; p.ld=d; p.lm=m; teleProfSave(); }
/* 기능 사용: 세션별 횟수, 기기에서 처음 쓴 때(fn r=0)와 다른 세션에서 다시 쓴 때(fn r=1) 한 번씩 */
function teleFeat(f){ const i=TSV_FEAT.indexOf(f); if(i<0||!teleSrvOk())return; const p=teleProf(), b=1<<i; TSV.fc[f]=(TSV.fc[f]||0)+1;
  if(!(p.u&b)){ p.u|=b; TSV.u1|=b; teleProfSave(); teleSrv({n:'fn',k:f,r:0}); }
  else if(!(p.r&b)&&!(TSV.u1&b)){ p.r|=b; teleProfSave(); teleSrv({n:'fn',k:f,r:1}); } }
/* 오류 묶음 키(서버 errKey와 같은 규칙): 숫자·주소·긴 16진 id는 #, 파일은 경로·줄 번호·빌드 해시를 뺀 이름, 맨 위 함수 이름 */
function teleErrMsgN(m){ return String(m==null?'':m).replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/https?:\/\/\S+/g,'#url').replace(/\b0x[0-9a-f]+\b/gi,'#').replace(/\b[0-9a-f]{8,}\b/gi,'#').replace(/\d+(?:\.\d+)?/g,'#').replace(/#(?:[\s.,:]*#)+/g,'#').replace(/\s+/g,' ').trim().slice(0,100); }
function teleErrFileN(src){ let s=String(src==null?'':src).split(/[?#]/)[0]; s=s.slice(s.lastIndexOf('/')+1).replace(/(:\d+)+$/,''); s=s.replace(/[.-]([A-Za-z0-9_]{6,})(?=\.m?js$)/,(x,h)=>/\d/.test(h)&&/[a-z]/i.test(h)?'':x); return s.replace(/[^A-Za-z0-9_.-]/g,'').slice(0,40)||'?'; }
function teleErrKey(m,src,fn){ const M=teleErrMsgN(m); if(!M)return ''; const f=/^[A-Za-z0-9_.:-]{1,40}$/.test(String(fn||''))?String(fn):''; return (M+' @ '+teleErrFileN(src)+(f?' '+f:'')).slice(0,160); }
function teleErrFn(st){ const L=String(st||'').split('\n'); for(const l of L){ const m=/^\s*at (?:async )?([A-Za-z_$][\w$.]*) [(\[]/.exec(l)||/^([A-Za-z_$][\w$.]*)@/.exec(l); if(m){ const n=m[1].split('.').pop(); if(n&&n!=='Object'&&n!=='anonymous')return teleTok(n); } } return ''; }
function teleSrvEv(name,p){ try{ if(!teleSrvOk())return; p=p||{};
  if(name==='session_start')return teleSrvStart();
  if(TSV_STEP[name])teleStep(TSV_STEP[name]);
  if(name==='advance'&&teleGames()>0)teleStep('game1');
  const ft=TSV_FEAT_OF[name]; if(ft)teleFeat(ft); if((name==='trade_propose'||name==='trade_offer_answer')&&p.done)teleFeat('trade_done');
  if(name==='mail_action'){ const k=teleTok(p.kind)||'none', a=teleTok(p.act)||'none', key=k+'|'+a; TSV.mc[key]=(TSV.mc[key]||0)+1; }
  if(name==='season_end'){ const P=teleProf(); P.se=(P.se|0)+1; P.yr=Math.max(P.yr|0,teleGmYear()); teleProfSave(); }
  if(name==='title_view')teleSrv({n:'boot',k:'ok'});
  else if(name==='screen'){ teleSrv({n:'sc',s:teleTok(p.from),w:Math.max(0,p.dwell_s|0)}); teleTrail(p.to);
    const to=teleTok(p.to), tab=to.split(':')[0], P=teleProf(); if(to&&TSV.strail[TSV.strail.length-1]!==to){ TSV.strail.push(to); if(TSV.strail.length>3)TSV.strail.splice(0,TSV.strail.length-3); }
    if(tab&&tab!=='title'){ if(!P.sv.includes(tab)){ P.sv.push(tab); TSV.sv1[tab]=1; teleProfSave(); teleSrv({n:'sv',s:tab,r:0}); } else if(!P.sr.includes(tab)&&!TSV.sv1[tab]){ P.sr.push(tab); teleProfSave(); teleSrv({n:'sv',s:tab,r:1}); }
      if(!P.o&&!P.fa&&P.fp[P.fp.length-1]!==tab&&P.fp.length<6){ P.fp.push(tab); teleProfSave(); } }
    teleDay(false); }
  else if(name==='advance'){ const P=teleProf(), u=(typeof UI!=='undefined'&&UI&&UI.advRun)?'auto':p.mode==='day'?'day':(p.mode==='week'||p.mode==='mon')?'week':'auto'; P.ac=P.ac||{}; P.ac[u]=(P.ac[u]|0)+1;
    if(!P.o&&!P.fa){ P.fa=1; teleSrv({n:'fa',w:Math.round((P.ps|0)+(Date.now()-TS.t0)/1000),p:P.fp.slice(0,6)}); P.fp=[]; } teleProfSave(); teleTrail(name); }
  else if(name==='js_error'){ const m=String(p.msg||'').slice(0,120), src=String(p.src||'').slice(0,60), fn=teleTok(p.fn), g=teleErrKey(m,src,fn), k=g||m+'|'+src; if(TSV.errs[k])return; TSV.errs[k]=1; TSV.errT[k]={t:Date.now(),m,src,fn};
    teleSrv({n:'err',m,src,s:teleTok(TS.scr||'title'),f:teleErrFirst(teleVer()+'|'+m+'|'+src),g:g?teleErrFirst('g|'+g):0,fn,t:TSV.trail.slice(-3)},true);
    const P=teleProf(), dk=teleKst(); if(P.ed!==dk){ P.ed=dk; teleProfSave(); teleSrv({n:'es',g:teleSrc().g},true); } /* 3차: 오류를 겪은 기기·일(하루 한 번) */ }
  else if(name==='session_end'){ const s=teleTok(p.last_screen)||'title', y=teleStage(), dur=Math.max(0,p.dur_s|0); teleDay(true); const P=teleProf();
    teleSrv({n:'end',s,w:Math.max(0,Math.round((Date.now()-TS.scrT)/1000)),y,t:TSV.trail.slice(-3),p:TSV.strail.slice(-3),d:dur},true);
    if(Object.keys(TSV.fc).length)teleSrv({n:'fc',c:TSV.fc},true); if(Object.keys(TSV.mc).length)teleSrv({n:'mc',c:TSV.mc},true); TSV.fc={}; TSV.mc={};
    teleSrv({n:'pt',a:P.lm||teleMask(),w:Math.min(dur,14400),g:teleSrc().g},true); if(TSV.first&&teleSrc().nw)teleSrv({n:'x1',s,w:Math.min(dur,14400),g:teleSrc().g},true); /* 3차: 새 기기의 첫 세션이 끝난 화면 */ P.ps=(P.ps|0)+dur; P.yr=Math.max(P.yr|0,teleGmYear()); teleProfSave();
    const now=Date.now(); for(const x of Object.values(TSV.errT))if(now-x.t<=60e3)teleSrv({n:'ee',m:x.m,src:x.src,fn:x.fn},true); TSV.errT={};
    try{ localStorage.setItem('fo_tele_last',JSON.stringify({s,y})); }catch(e){} teleSrvFlush(true); }
  else if(TSV_ACT.has(name)||ft)teleTrail(name);
}catch(e){} }
/* 함수 감싸기: 원래 함수는 그대로 실행하고 끝난 뒤 기록만 남긴다 */
function teleWrap(name,fn){ const f=window[name]; if(typeof f!=='function'||f._tw)return; const w=function(...a){ const pre={tr:(G&&G.trades||[]).length,fa:(G&&G.fa&&G.fa.results||[]).length,iv:G&&G.iv&&!G.iv.done}; const r=f.apply(this,a); try{ fn(a,r,pre); }catch(e){} return r; }; w._tw=1; window[name]=w; }
function teleActWrap(k,fn){ const f=A[k]; if(typeof f!=='function'||f._tw)return; const w=function(...a){ let pre=null; try{ pre=fn.pre?fn.pre(a):null; }catch(e){} const r=f.apply(this,a); try{ fn(a,r,pre); }catch(e){} return r; }; w._tw=1; w._gw=f._gw; A[k]=w; } /* 결재창 감싸기 표시(_gw)를 물려받아 guardWrap이 두 번 감싸지 않게 */
function teleHooks(){ if(window._teleH)return; window._teleH=1; const ev=teleEv, me=()=>!G||G.unemp?false:true;
  /* 기능 사용 */
  teleWrap('proposeTrade',(a,r,pre)=>ev('trade_propose',{partner:a[0],give_n:(a[1]||[]).length,get_n:(a[2]||[]).length,cash:a[3]||0,done:(G.trades||[]).length>pre.tr}));
  teleWrap('answerOffer',(a,r,pre)=>ev('trade_offer_answer',{yes:!!a[1],done:(G.trades||[]).length>pre.tr}));
  teleWrap('faNegotiate',(a)=>ev('fa_negotiate',{pid:a[0]}));
  teleWrap('faAcceptCounter',(a)=>ev('fa_accept_counter',{pid:a[0]}));
  teleWrap('faSign',(a,r,pre)=>{ const R=G.fa&&G.fa.results||[]; if(R.length>pre.fa&&R[0].to===G.user&&R[0].from!==G.user)ev('fa_signed',{annual:R[0].annual,years:R[0].years,grade:R[0].grade||''}); });
  teleWrap('signForeign',(a)=>{ if(a[0]===G.user&&!UI.title&&G.gmP)ev('foreign_sign',{}); });
  /* 단장이 직접 누른 것만(엔진이 스스로 부르는 경우는 빼려고 화면 동작을 감싼다) */
  /* 실제로 바뀐 때만 보낸다(11-17): 같은 버튼을 다시 누르거나 막힌 요청(군 복무·합류 전 등)은 빼려고 누르기 전후 상태를 비교한다 */
  const js=x=>{ try{ return JSON.stringify(x===undefined?null:x); }catch(e){ return ''; } }, pid=a=>+String(a[0]).split(':')[0];
  teleActWrap('trnSet',Object.assign((a,r,pre)=>{ if(pre!=null&&pre!==js(G.trn&&G.trn[pid(a)]))ev('train_set',{focus:String(a[0]).split(':')[1]}); },{pre:a=>js(G.trn&&G.trn[pid(a)])}));
  teleActWrap('trnApply',Object.assign((a,r,pre)=>{ if(!pre)return; const n=pre.ids.filter(id=>pre.v[id]!==js(G.trn&&G.trn[id])).length; if(n)ev('train_set',{bulk:true,n}); },{pre:()=>{ const ids=Object.keys(UI.trnPend||{}), v={}; for(const id of ids)v[id]=js(G.trn&&G.trn[id]); return {ids,v}; }}));
  teleActWrap('proleSet',Object.assign((a,r,pre)=>{ if(pre!=null&&pre!==js(G.prole&&G.prole[pid(a)]))ev('role_set',{role:String(a[0]).split(':')[1]}); },{pre:a=>js(G.prole&&G.prole[pid(a)])}));
  teleActWrap('posConv',Object.assign((a,r,pre)=>{ const p=G.players[pid(a)]; if(pre!=null&&p&&pre!==js(p.pconv))ev('pos_conv',{pos:String(a[0]).split(':')[1]||'stop'}); },{pre:a=>{ const p=G.players[pid(a)]; return p?js(p.pconv):null; }}));
  /* 엔트리 건의: 감독에게 실제로 전달된 때만(받아들임·거절 모두). 시즌 밖·대상 아님 같은 안내는 빼고, ok=받아들여 엔트리가 바뀌었는지 */
  const reqPre=a=>{ const p=G.players[+a[0]], m=G.mgr&&G.mgr[G.user]; return p?{e1:!!p.e1,rel:m?m.rel:null,mail:(G.mail||[]).length}:null; };
  const reqPost=up=>(a,r,pre)=>{ const p=G.players[+a[0]], m=G.mgr&&G.mgr[G.user]; if(!pre||!p)return; const ok=!!p.e1!==pre.e1; if(ok||(m&&m.rel!==pre.rel)||(G.mail||[]).length!==pre.mail)ev('mgr_request',{up,ok}); };
  teleActWrap('reqUp',Object.assign(reqPost(true),{pre:reqPre}));
  teleActWrap('reqDown',Object.assign(reqPost(false),{pre:reqPre}));
  teleWrap('hireMgr',(a)=>{ if(me())ev('mgr_hire',{years:a[1],pledges:(a[3]||[]).length}); });
  teleWrap('fireMgr',()=>ev('mgr_fire',{}));
  teleWrap('ivAnswer',(a,r,pre)=>{ if(pre.iv&&G.iv&&G.iv.done)ev('interview_done',{topic:G.iv.k}); });
  teleWrap('ivSkip',(a,r,pre)=>{ if(pre.iv)ev('interview_skip',{topic:G.iv&&G.iv.k,lapse:!!(G.iv&&G.iv.lapse)}); });
  teleWrap('pressPlay',(a)=>ev('press_play',{kind:a[1]}));
  teleWrap('repScoop',()=>ev('scoop',{}));
  teleWrap('setOvs',(a)=>ev('overseas_program',{prog:a[1]||'none'}));
  teleWrap('fdFinish',()=>{ const F=G.fd; ev('draft_done',{manual:F?F.picks.filter(x=>x.tid===G.user&&x.pid&&!x.auto).length:0}); });
  teleWrap('openingDay',()=>ev('season_open',{}));
  teleActWrap('fdPick',Object.assign((a,r,pre)=>{ if(pre!=null&&G.fd&&G.fd.cur>pre)ev('draft_pick',{rd:G.fd.picks[G.fd.cur-1].rd}); },{pre:()=>G.fd?G.fd.cur:null}));
  teleActWrap('fdBegin',Object.assign((a,r,pre)=>{ if(pre&&!G.fdWait)ev('draft_begin',{}); },{pre:()=>!!(G&&G.fdWait)})); /* 이미 시작한 뒤 다시 눌러도 기록하지 않는다(1인당 최대 29.7회로 부풀던 문제, 11-17 대시보드) */
  teleActWrap('mailAct',Object.assign((a,r,pre)=>{ if(!pre)return; TS.acts++; ev('mail_action',pre); },{pre:a=>{ const [id,i]=String(a[0]).split(':'); const m=G&&G.mail.find(x=>x.id===id); const ac=m&&m.acts&&m.acts[+i]; if(!ac)return null; let end=null; try{ end=typeof mailButtonStatus==='function'?mailButtonStatus(m,ac):null; }catch(e){} return end?null:{act:ac.a,kind:m.kind||''}; }})); /* 없는 버튼·이미 끝난 일(mailButtonStatus)은 빼고(11-17) */
  teleActWrap('mailJump',()=>{ TS.reads++; });
  /* 2차(12-18): 빠졌던 주요 기능. 누르기 전후 상태가 바뀐 때만(막힌 요청·같은 값 다시 누름 제외). 구단주 요청·경기장 공사는 요청을 넣은 때 */
  const snap=f=>()=>{ try{ return js(f()); }catch(e){ return null; } }, chg=(name,f)=>{ const g=snap(f); return Object.assign((a,r,pre)=>{ if(pre!=null&&pre!==g())ev(name,{}); },{pre:g}); };
  teleActWrap('gpSend',()=>{ const R=UI.gpRes; if(R&&R.res!=='err'&&R.res!=='none')ev('gameplan_set',{res:R.res,n:(R.lines||[]).length}); });
  for(const k of ['gpTap','gpLnAct','depthTwDh'])teleActWrap(k,chg('lineup_edit',()=>{ const D=typeof gpDraft==='function'&&G&&!G.unemp?gpDraft():null; return D?[D.lnR,D.lnL]:null; }));
  for(const k of ['edrApply','edtApply'])teleActWrap(k,chg('editor_apply',()=>G&&G.edited));
  for(const k of ['hubPlay','hubQuickEdit'])teleActWrap(k,chg('hub_get',()=>UI.rs&&UI.rs.hubUse&&UI.rs.hubUse.key));
  teleActWrap('hubPublish',chg('hub_put',()=>{ const S=typeof hubSt==='function'?hubSt():null; return !!(S&&S.form&&S.form.busy); }));
  teleActWrap('ulStart',chg('ladder_run',()=>typeof UL!=='undefined'&&!!UL.busy));
  for(const k of ['autoScope','invMode','troMode','troF','evPol','stalkT','evHand','evDeleg','evHandAll','evTake','scoutAuto','takeBack'])teleActWrap(k,chg('deleg_set',()=>G&&[G.auto,G.deleg,G.evPol,G.scoutAuto]));
  teleActWrap('ownAsk',()=>{ if(me())ev('owner_ask',{via:'ask'}); });
  teleActWrap('owGo',Object.assign((a,r,pre)=>{ if(pre)ev('owner_ask',{via:'talk'}); },{pre:()=>!!(UI.ow&&UI.ow.k)}));
  for(const k of ['buildFacItem','facFund'])teleActWrap(k,()=>{ if(me()&&!UI.facMsg)ev('facility_build',{}); });
  for(const k of ['stadBuild','stadXpStart'])teleActWrap(k,chg('facility_build',()=>typeof stadOf==='function'&&G?stadOf(G.user):null));
  for(const k of ['scMove','scoutPlanGo'])teleActWrap(k,chg('scout_assign',()=>typeof scClubScouts==='function'&&G?scClubScouts(G.user).map(x=>[x.id,x.role,x.region,x.key]):null));
  teleActWrap('adv',Object.assign((a,r,pre)=>{ if(!pre)return; const d=G.day-pre.d; if(d>0){ TS.adv++; ev('advance',{mode:a[0],days:d,stopped:!!(G.stops&&G.stops.length)}); } },{pre:()=>G?{d:G.day}:null}));
  teleActWrap('smode',Object.assign((a,r,pre)=>{ if(UI.sstep==='team'&&pre!=='team')ev('team_list',{mode:UI.smode==='take'?'take':'fd'}); },{pre:()=>UI.sstep})); /* 구단 목록은 시작 방식(smode)을 고를 때 열린다. 예전엔 tsGo('team')(단장 만들기에서 '구단 다시 고르기')만 걸려 거의 기록되지 않았다(11-17) */
  teleActWrap('tsGo',Object.assign((a,r,pre)=>{ if(a[0]==='team'&&pre!=='team')ev('team_list',{mode:UI.smode==='take'?'take':'fd'}); },{pre:()=>UI.sstep}));
  teleActWrap('start',Object.assign((a,r,pre)=>{ if(UI.sstep==='prof'&&UI.pickT===+a[0]&&pre!==UI.sstep+':'+UI.pickT)ev('team_pick',{pick:+a[0],mode:UI.smode==='take'?'take':'fd'}); },{pre:()=>UI.sstep+':'+UI.pickT})); /* 창단 지명 순서를 안 고르면 막힌다(fdNeed): 그때는 빼고 */
  /* 화면 이동: 렌더할 때 화면이 바뀌었으면 이전 화면에 머문 시간과 함께 */
  const R0=window.render; if(typeof R0==='function'&&!R0._tw){ const w=function(...a){ const r=R0.apply(this,a); try{ const k=UI.title?'title':(UI.tab||'')+(UI.sub&&UI.sub[UI.tab]?':'+UI.sub[UI.tab]:''); if(k!==TS.scr){ const now=Date.now(); if(TS.scr)ev('screen',{from:TS.scr,to:k,dwell_s:Math.round((now-TS.scrT)/1000)}); TS.scr=k; TS.scrT=now; } if(!TS.hsOnce&&G&&typeof hsMode==='function'&&hsMode()){ TS.hsOnce=1; ev('hs_mode',{}); } /* 고교 감독 모드: 세션마다 한 번 */ if(G&&teleSrvOk()){ const m=teleSteps(); if(!m.old){ if(!m.guide&&typeof guideOn==='function'&&guideOn())teleStep('guide'); if(m.guide&&!m.guide_done&&G.tut&&G.tut.done)teleStep('guide_done'); } } }catch(e){} return r; }; w._tw=1; window.render=w; }
  /* 오류 */
  window.addEventListener('error',e=>{ if(TS.err++>=10)return; ev('js_error',{msg:String(e.message||'').slice(0,200),src:String(e.filename||'').split('/').pop()+':'+(e.lineno||0),fn:teleErrFn(e.error&&e.error.stack)}); });
  window.addEventListener('unhandledrejection',e=>{ if(e.reason==='stop'||e.defaultPrevented)return; /* closing/skipping the broadcast cancels its waits on purpose; not an error (GA4 12-02: 'stop' was the top error, 579 people) */ if(TS.err++>=10)return; ev('js_error',{msg:String(e.reason&&e.reason.message||e.reason||'').slice(0,200),src:'promise',fn:teleErrFn(e.reason&&e.reason.stack)}); });
  /* 세션 끝: 창을 닫거나 다른 탭으로 갈 때 */
  const end=()=>{ if(!teleOn()||TS.ended)return; TS.ended=true; ev('session_end',{dur_s:Math.round((Date.now()-TS.t0)/1000),reads:TS.reads,advances:TS.adv,mail_actions:TS.acts,last_screen:TS.scr||''},true); teleFlush(true); };
  window.addEventListener('pagehide',end); document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden')end(); else if(TS.ended){ TS.ended=false; TS.t0=Date.now(); TS.reads=TS.adv=TS.acts=TS.hsOnce=0; TS.scrT=Date.now(); try{ if(teleOn())teleSrvStart(); }catch(e){} } });
  teleSession(); ev('title_view',{returning:!!(G||(typeof anySave==='function'&&anySave())),load_s:Math.round(performance.now()/100)/10}); }
function teleSession(){ if(TS.sess)return; TS.sess=1; teleEv('session_start',{}); }
/* 개인정보 처리 안내(설정 카드·크레딧 공용). 보내는 항목이 바뀌면 이 문구와 docs/privacy.md를 같이 고친다 */
function telePrivacyTxt(){ const by=[TELE.ga&&'Google Analytics(Google)',TELE.ph&&'PostHog'].filter(Boolean).join('와 ');
  return `웹판은 게임을 다듬기 위해 ${by}로 플레이 기록을 보냅니다: 기기마다 무작위로 만든 번호, 화면 이동과 머문 시간, 기능 사용(트레이드·FA 금액 같은 게임 수치 포함), 게임 날짜·연차·구단과 시작 방식, 오류 메시지와 게임을 여는 데 걸린 시간, 앱 안 브라우저 안내를 눌렀는지. ${TELE.ga?'Google은 접속 IP·쿠키·브라우저 정보를 함께 처리합니다. ':''}같은 익명 통계(화면 이동·머문 시간, 시작 단계, 게임 연차, 오류 메시지)와 익명 사용 통계(쓴 기능 종류·횟수, 도달 연차·지난 시즌 수·플레이 시간 구간, 난이도·진행 단위 같은 설정)를 게임 서버에도 보내 어디서 멈추고 어떤 기능이 쓰이는지 집계합니다. 어느 사이트에서 들어왔는지(사이트 도메인과 분류만, 검색어·주소 제외)와 기기 종류(모바일·PC, 운영체제·브라우저 계열, 화면 폭 구간)도 익명으로 함께 셉니다. 이름·얼굴·저장 내용은 보내지 않습니다.${TELE.ph&&TELE.replay?' 화면 녹화에서는 입력칸을 가립니다.':''} 내려받은 파일이나 내 컴퓨터에서 실행하면 보내지 않습니다. 설정의 '플레이 기록' 카드에서 언제든 끌 수 있고, 끄면 둘 다 보내지 않습니다.`; }
function teleCard(){ if(!TELE.ph&&!TELE.ga)return ''; const on=teleOn();
  return `<section class="card"><div class="row between"><h2 class="sec">플레이 기록</h2><button class="btn small" data-a="teleTog">${on?'끄기':'켜기'}</button></div><p class="small muted">${telePrivacyTxt()} 지금: <b>${on?'켜짐':'꺼짐'}</b></p></section>`; }
Object.assign(A,{ inappGo(v){ const k=inappKind(); try{ teleEv('inapp_notice_click',{app:k,act:v,os:inappOs()}); }catch(e){}
    if(v==='close'){ UI.inappX=true; try{ sessionStorage.setItem('fo_inapp_x','1'); }catch(e){} render(); return; }
    if(v==='chrome'||v==='safari'){ const u=inappOpenURL(k,inappOs()); if(u)setTimeout(()=>{ location.href=u; },60); return; } /* 기록이 나간 뒤 이동(intent·카카오톡 외부 열기 링크) */
    if(v==='copy'){ let u=''; try{ u=location.href.split('#')[0]; }catch(e){} inappCopy(u).then(ok=>toast(ok?(inappOs()==='ios'?INAPP_COPIED:'게임 주소를 복사했습니다. Chrome 주소창에 붙여 넣어 열어 주세요.'):`복사하지 못했습니다. 주소를 직접 입력해 주세요: ${u}`)); } },
  licShow(){ UI.licOpen=!UI.licOpen; render(); }, teleTog(){ const m=meta(); m.tele=!teleOn(); setMeta(m); try{ if(!m.tele&&window.posthog&&window.posthog.opt_out_capturing)window.posthog.opt_out_capturing(); }catch(e){} render(); } });
/* 부팅 뒤 걸어 둔다(다른 파일의 함수가 모두 정의된 다음) */
setTimeout(()=>{ try{ if(TELE.ph||TELE.ga)teleHooks(); }catch(e){} },0);
