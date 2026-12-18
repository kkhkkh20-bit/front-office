/* ===== 관리자 › 플레이 분석 (대표 12-18 "플레이어가 어디서 행동을 멈추는지, 어디서 오류를 겪는지") =====
   서버: GET /api/v1/admin/insight?days=7|30|90&ver= (worker/v1/insight.js, 관리자 키 CUP_ADMIN 뒤 읽기 전용). 모두 하루 단위 합계라 기기 번호·IP는 없다.
   맨 위 요약: 이 기간 가장 많이 멈춘 곳 3 · 가장 많은 오류 3. 칸: 시작 퍼널 · 여기서 멈춘다 · 연차별 이탈 · 오류 목록 · 로딩 · 끝 직전 3개 · 머문 시간 · 수집 상태.
   2차(12-18): 맨 위 '이번 주 핵심 3줄' 아래 하위 탭(멈춤·오류 = 1차 칸 · 사용 현황 · 기능 효과 · 복귀 · 오류 상세 · 내보내기). 기간 7/30/90일.
   3차(12-18): 맨 위 '이번 주 인사이트'(규칙 기반 문장·자세히·AI에 물어보기)와 핵심 3줄, 하위 탭 유입 · 기기 · 변화(지난주·버전), UTM 링크 만들기.
   틀은 래더 현황(ldax)과 같다: PC는 본문 칸(.pix-body) 안에서 스크롤(페이지 스크롤 없음), 390은 위에서 아래로 쌓고 표는 칸 안에서 가로 스크롤 */
const PIX={days:7,ver:'',st:'',d:null,err:'',sub:'flow',msg:'',msgAt:'',dl:'',dim:'dev',utm:{s:'naver_cafe',m:'notice',c:''}};
const PIX_STEP={title:'첫 화면',team_pick:'구단 고름',gm_created:'단장 만듦',guide:'안내 시작',adv1:'첫 진행',mail1:'첫 메일 처리',recruit1:'첫 영입 시도',season_open:'첫 개막',game1:'첫 경기',guide_done:'안내 끝',season_end:'첫 시즌 끝',gm_out:'단장 물러남'};
const PIX_PER={pre:'개막 전',season:'시즌 중',post:'포스트시즌',off:'스토브리그'};
const PIX_ACT={advance:'진행',mail_action:'메일 처리',trade_propose:'트레이드 제안',trade_offer_answer:'트레이드 답',fa_negotiate:'FA 협상',fa_accept_counter:'FA 역제안 수락',fa_signed:'FA 계약',foreign_sign:'외국인 계약',draft_begin:'드래프트 시작',draft_pick:'지명',draft_done:'드래프트 끝',train_set:'훈련 지정',role_set:'역할 지정',pos_conv:'포지션 전향',mgr_request:'감독 건의',mgr_hire:'감독 선임',mgr_fire:'감독 경질',interview_done:'인터뷰',interview_skip:'인터뷰 넘김',press_play:'언론 대응',scoop:'특종',overseas_program:'해외 연수'};
const PIX_BOOT=[['ok','열림'],['fail','파일 못 받음'],['error','여는 중 오류'],['slow','20초 넘음'],['leave','열리기 전 떠남']];
const PIX_DW=[['a','10초 미만'],['b','10초~1분'],['c','1~5분'],['d','5~30분'],['e','30분 이상']];
function pixScr(k){ k=String(k||''); if(k==='title')return '타이틀'; if(PIX_ACT[k])return PIX_ACT[k]; const [t,s]=k.split(':'); const T=typeof TITLE!=='undefined'&&TITLE[t]||t||'?'; return s?T+' › '+s:T; }
function pixStage(y){ y=String(y||''); if(y==='title')return '게임 밖(타이틀)'; if(y==='unemp')return '단장 공백'; const m=/^y(\d+):(\w+)$/.exec(y); return m?`${m[1]}년 차 ${PIX_PER[m[2]]||m[2]}`:y; }
const pixSec=s=>{ s=+s||0; return s<60?s+'초':s<3600?Math.round(s/60)+'분':Math.round(s/360)/10+'시간'; };
const pixPct=x=>Math.round((+x||0)*1000)/10+'%';
const pixN=n=>(+n||0).toLocaleString('ko-KR');
async function pixLoad(){ PIX.st='loading'; PIX.err=''; try{ render(); }catch(e){}
  const q=new URLSearchParams({days:String(PIX.days)}); if(PIX.ver)q.set('ver',PIX.ver);
  try{ const {r,j}=await ldaApi('/api/v1/admin/insight?'+q); if(r.ok){ PIX.d=j; PIX.st='ok'; } else { PIX.st='err'; PIX.err=r.status===403?'관리자 키가 맞지 않습니다.':(j&&j.message)||('서버 응답 '+r.status); } }
  catch(e){ PIX.st='err'; PIX.err='서버에 연결할 수 없습니다.'; }
  try{ render(); }catch(e){} }
const pixCard=(title,body,cls)=>`<section class="card pix-card${cls?' '+cls:''}"><h2 class="sec">${title}</h2>${body}</section>`;
const pixTbl=(label,head,rows)=>`<div class="pix-tw" role="region" aria-label="${label}" tabindex="0"><table class="lda-t pix-t"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${head.length}" class="muted">아직 모인 기록이 없습니다.</td></tr>`}</tbody></table></div>`;
/* 맨 위 요약: 숫자 나열 대신 '어디부터 볼지' */
function pixSummary(d){ const S=d.summary||{stops:[],errors:[]}, T=d.totals||{};
  const stop=S.stops.length?`<ol class="pix-top">${S.stops.map(x=>`<li><b>${esc(pixScr(x.s))}</b> <span class="muted">멈춘 세션 ${pixN(x.left)} · ${pixPct(x.share)} · 평균 ${pixSec(x.avg_dwell)}</span></li>`).join('')}</ol>`:'<p class="muted">아직 끝난 세션이 없습니다.</p>';
  const err=S.errors.length?`<ol class="pix-top">${S.errors.map(x=>`<li><b>${esc(x.m)}</b>${x.new?' <span class="pill pix-new">새 오류</span>':''} <span class="muted">${esc(pixScr(x.s))} · ${pixN(x.n)}번 · 기기 ${pixN(x.devs)}</span></li>`).join('')}</ol>`:'<p class="muted">이 기간에 들어온 오류가 없습니다.</p>';
  return `<section class="card pix-sum"><div class="pix-sum2"><div><h2 class="sec">가장 많이 멈춘 곳 3 <small class="muted">최근 ${d.days}일</small></h2>${stop}</div><div><h2 class="sec">가장 많은 오류 3 <small class="muted">최근 ${d.days}일</small></h2>${err}</div></div>
    <p class="pix-kn">최근 ${d.days}일${d.ver?` · 버전 ${esc(d.ver)}`:''} · 기기(하루 고유 합) ${pixN(T.devices)} · 세션 ${pixN(T.sessions)} · 끝난 세션 ${pixN(T.ends)} · 오류 ${pixN(T.errors)}</p></section>`; }
function pixFunnel(d){ const F=d.funnel||[], top=Math.max(1,(F[0]||{}).n||0);
  const rows=F.map(x=>{ const w=Math.min(100,x.n/top*100), w1=Math.min(100,x.s1/top*100); return `<div><span>${PIX_STEP[x.k]||esc(x.k)}</span><span class="lda-hb" role="img" aria-label="${PIX_STEP[x.k]||x.k} ${pixPct(x.rate)}"><i style="width:${w.toFixed(1)}%"></i><i class="d" style="width:${w1.toFixed(1)}%"></i></span><b class="num">${pixN(x.n)} · ${pixPct(x.rate)}</b></div>`; }).join('');
  return pixCard('시작 퍼널 <small class="muted">새 기기, 첫 화면 대비 남은 비율</small>',`<div class="lda-tiers pix-fn">${rows}</div><p class="pix-kn">진한 막대: 기간 안에 처음 도달한 기기 · 옅은 막대: 그중 첫 세션 안에 도달. 이 기능 전부터 하던 기기는 세지 않습니다.</p>`); }
function pixStops(d){ const L=(d.stops||[]).slice(0,25);
  return pixCard('여기서 멈춘다 <small class="muted">세션 끝 직전 화면</small>',pixTbl('세션 끝 직전 화면',['화면','멈춤','비율','끝남','돌아옴','그 화면 마지막','평균 머문','오래 머문 뒤'],
    L.map(x=>`<tr><th>${esc(pixScr(x.s))}</th><td class="num"><b>${pixN(x.left)}</b></td><td class="num">${pixPct(x.share)}</td><td class="num">${pixN(x.end)}</td><td class="num">${pixN(x.back)}</td><td class="num">${pixSec(x.last_dwell)}</td><td class="num">${pixSec(x.avg_dwell)}</td><td class="num">${x.stuck?pixN(x.stuck):'-'}</td></tr>`))+
    `<p class="pix-kn">멈춤 = 그 화면에서 끝난 세션 - 그 화면에서 끝난 뒤 다시 돌아온 세션. 오래 머문 뒤: 마지막 화면에 ${pixSec(d.stuck_s||180)} 넘게 있다가 떠난 세션(막힘 의심).</p>`); }
function pixYears(d){ const L=d.years||[], mx=Math.max(1,...L.map(x=>x.left));
  return pixCard('게임 연차별 이탈',`<div class="lda-tiers pix-yr">${L.map(x=>`<div><span>${esc(pixStage(x.y))}</span><span class="lda-hb"><i style="width:${(x.left/mx*100).toFixed(1)}%"></i></span><b class="num">${pixN(x.left)} <small class="muted">/ 끝 ${pixN(x.end)}</small></b></div>`).join('')||'<p class="muted">아직 모인 기록이 없습니다.</p>'}</div><p class="pix-kn">세션이 끝날 때의 게임 단계. 막대 = 그 단계에서 끝나고 아직 돌아오지 않은 세션.</p>`); }
function pixErrors(d){ const L=d.errors||[];
  return pixCard('오류 목록 <small class="muted">많이 난 순서</small>',pixTbl('오류 목록',['오류','횟수','기기','화면','위치','버전','처음','마지막'],
    L.map(x=>`<tr class="${x.new?'pix-nr':''}"><th class="pix-m">${esc(x.m)}${x.new?' <span class="pill pix-new">새 오류</span>':''}</th><td class="num">${pixN(x.n)}</td><td class="num">${pixN(x.devs)}</td><td>${esc(pixScr(x.s))}</td><td class="pix-src">${esc(x.src)}</td><td>${esc(x.ver)}</td><td>${esc(String(x.first||'').slice(5))}</td><td>${esc(String(x.last||'').slice(5))}</td></tr>`))+
    `<p class="pix-kn">같은 오류는 세션마다 한 번만 셉니다. 기기 = 그 오류를 처음 겪은 기기 수. 새 오류 = 최신 버전${d.latest?`(${esc(d.latest)})`:''}에서만 나온 오류. 처음·마지막은 90일 안의 날짜.</p>`); }
function pixSide(d){ const B=d.boot||{}, bt=PIX_BOOT.reduce((a,[k])=>a+(B[k]||0),0)||1, bad=(B.fail||0)+(B.error||0);
  const boot=pixCard('로딩',`<div class="lda-tiers">${PIX_BOOT.map(([k,l])=>`<div><span>${l}</span><span class="lda-hb"><i style="width:${((B[k]||0)/bt*100).toFixed(1)}%"></i></span><b class="num">${pixN(B[k])}</b></div>`).join('')}</div><p class="pix-kn">로딩 실패(파일·오류) ${pixN(bad)}번 · 열림 대비 ${pixPct(bad/Math.max(1,B.ok||0))}.</p>`);
  const tr=pixCard('끝 직전 화면·행동 3개',`<ol class="pix-tr">${(d.trails||[]).map(x=>`<li><span>${x.t.map(t=>esc(pixScr(t))).join(' → ')}</span><b class="num">${pixN(x.n)}</b></li>`).join('')||'<li class="muted">아직 없습니다.</li>'}</ol>`);
  const dw=pixCard('화면별 머문 시간',pixTbl('화면별 머문 시간',['화면','평균',...PIX_DW.map(x=>x[1])],(d.dwell||[]).slice(0,15).map(x=>`<tr><th>${esc(pixScr(x.s))}</th><td class="num">${pixSec(x.avg)}</td>${PIX_DW.map(([k])=>`<td class="num">${x.n?Math.round((x.b[k]||0)/x.n*100)+'%':'-'}</td>`).join('')}</tr>`)));
  const U=d.usage||{}, vers=(d.vers||[]).slice(0,8);
  const st=pixCard('수집 상태',`<p class="small">오늘 D1 쓰기 약 ${pixN(U.w_today)} / 상한 ${pixN(U.cap)} · 표본 ${U.sample}%${U.drop?` · 상한으로 버린 묶음 ${pixN(U.drop)}`:''}</p><p class="small">버전(처음 본 날): ${vers.map(v=>`${esc(v.ver)} ${esc(String(v.first||'').slice(5))}`).join(' · ')||'-'}</p><p class="pix-kn">원시 기록은 저장하지 않고 하루 합계만 ${d.keep_days||90}일 둡니다. 기기 번호는 하루 고유 수를 세는 해시로만 쓰고 저장하지 않습니다.</p>`);
  return boot+tr+dw+st; }
/* 관리자 › 플레이 분석 화면(02_cup_admin.js의 cupAdminView가 부른다) */
/* ===== 2차(대표 12-18 '프로그램 사용 통계'): 하위 탭 사용 현황 · 기능 효과 · 복귀 · 오류 상세 · 내보내기, 맨 위 '이번 주 핵심 3줄'.
   데이터: 같은 응답의 tables(worker/v1/insight2.js teleTables)와 key3. 표·필드 뜻은 docs/claude/PLAY-INSIGHT-SCHEMA.md */
const PIX_SUBS=[['flow','멈춤·오류'],['src','유입'],['env','기기'],['chg','변화'],['use','사용 현황'],['eff','기능 효과'],['ret','복귀'],['err','오류 상세'],['exp','내보내기']];
const PIX_FEAT={trade_offer:'트레이드 제안',trade_done:'트레이드 성사',fa_talk:'FA 협상',fa_sign:'FA·외국인 계약',draft:'드래프트',gameplan:'게임 플랜',lineup:'라인업 수정',train:'훈련 지시',editor:'편집기',hub_get:'로스터 받기',hub_put:'로스터 올리기',ladder:'래더',hs:'고교 감독 모드',deleg:'위임 설정',owner:'구단주 요청',facility:'시설',scout:'스카우트 배치',mail:'메일 버튼',role:'역할 지정',manager:'감독 건의·인사',media:'인터뷰·언론',overseas:'해외 연수',posconv:'포지션 전향'};
const PIX_DIM={yr:'도달 연차',seas:'지난 시즌 수',pt:'누적 플레이',days:'접속 일수',slots:'세이브 슬롯',diff:'난이도',mode:'시작 방식',unit:'진행 단위',dlg:'위임 비율'};
const PIX_VAL={pt:{a:'10분 미만',b:'10~30분',c:'30분~1시간',d:'1~3시간',e:'3~10시간',f:'10~30시간',g:'30시간 이상'},diff:{easy:'쉬움',norm:'보통',hard:'어려움'},mode:{base:'기본',roster:'로스터',custom:'커스텀'},unit:{day:'하루',week:'주',auto:'자동(일정까지)'},yr:{0:'단장 전'}};
const PIX_FA={a:'1분 미만',b:'1~3분',c:'3~10분',d:'10~30분',e:'30분~1시간',f:'1시간 이상'};
const pixFeat=f=>PIX_FEAT[f]||f;
function pixVal(d,v){ v=String(v); const m=PIX_VAL[d]&&PIX_VAL[d][v]; if(m)return m; if(v==='x')return '모름'; const u={yr:'년 차',seas:'시즌',days:'일',slots:'개',dlg:'%'}[d]||''; return /p$/.test(v)?v.slice(0,-1)+u+' 이상':v.replace('_','~')+u; }
const pixR=x=>x==null?'-':pixPct(x);
const pixPath=p=>String(p||'').split('>').map(t=>esc(pixScr(t))).join(' → ');
const pixDiff=(a,b)=>{ if(a==null||b==null)return ''; const d=Math.round((a-b)*1000)/10; return ` <span class="${d>0?'pix-up':d<0?'pix-dn':'muted'}">${d>0?'+':''}${d}%p</span>`; };
const pixBar=(x,mx)=>`<span class="lda-hb pix-hb"><i style="width:${Math.min(100,(+x||0)/Math.max(1e-9,mx)*100).toFixed(1)}%"></i></span>`;
/* 맨 위 '이번 주 핵심 3줄'(늘 최근 7일): 가장 많이 쓴 기능, 복귀율 변화, 새 오류 */
function pixKey3(d){ const K=d.key3||{}, F=K.feature, R=K.ret, E=K.new_err||{n:0};
  const l1=F?`가장 많이 쓴 기능은 <b>${esc(pixFeat(F.feature))}</b>입니다. 이번 주 ${pixN(F.sessions)}개 세션에서 ${pixN(F.uses)}번 썼습니다${F.share!=null?` · 써 본 적 있는 기기·일 ${pixR(F.share)}`:''}.`:'이번 주에 기록된 기능 사용이 아직 없습니다.';
  const l2=R?`<b>${esc(R.week)}</b> 주 시작 코호트의 다음 날 복귀율은 <b>${pixR(R.r1)}</b>입니다${R.prev_week?`. 한 주 전 코호트(${esc(R.prev_week)})는 ${pixR(R.prev_r1)}입니다${pixDiff(R.r1,R.prev_r1)}`:''}${R.r7!=null?` · 7일 복귀 ${pixR(R.r7)}`:''}.`:'복귀율을 비교할 코호트가 아직 없습니다. 처음 시작한 주가 끝나고 하루가 지나면 나옵니다.';
  const l3=E.n?`이번 주 처음 나온 오류 묶음 <b>${pixN(E.n)}개</b>${E.top?`, 가장 많은 것은 <b>${esc(E.top.group)}</b>(${pixN(E.top.count)}번, 기기 ${pixN(E.top.devices)})`:''}.`:'이번 주 처음 나온 오류 묶음은 없습니다.';
  return `<section class="card pix-k3"><h2 class="sec">이번 주 핵심 3줄 <small class="muted">최근 7일${d.ver?` · 버전 ${esc(d.ver)}`:''}</small></h2><ol class="pix-top"><li>${l1}</li><li>${l2}</li><li>${l3}</li></ol></section>`; }
function pixUse(d){ const T=d.tables||{}, F=(T.features||[]), mxS=Math.max(1,...F.map(x=>x.device_days_share||0));
  const feat=pixCard('기능 사용 <small class="muted">쓴 세션 많은 순</small>',pixTbl('기능 사용',['기능','사용 횟수','쓴 세션','세션당','처음 쓴 기기','다시 쓴 기기','다시 쓴 비율','써 본 기기·일'],
    F.map(x=>`<tr><th>${esc(pixFeat(x.feature))}</th><td class="num"><b>${pixN(x.uses)}</b></td><td class="num">${pixN(x.sessions_used)}</td><td class="num">${x.uses_per_session==null?'-':x.uses_per_session}</td><td class="num">${pixN(x.first_devices)}</td><td class="num">${pixN(x.reuse_devices)}</td><td class="num">${pixR(x.reuse_rate)}</td><td class="num pix-bc">${pixBar(x.device_days_share,mxS)}${pixR(x.device_days_share)}</td></tr>`))+
    `<p class="pix-kn">다시 쓴 비율 = 처음 쓴 뒤 다른 세션에서 다시 쓴 기기 / 처음 쓴 기기. 써 본 기기·일 = 그날 프로필에 그 기능을 한 번이라도 쓴 기록이 있는 기기·일 비율(하루 한 번 보내는 프로필 기준).</p>`);
  const P=T.profile||[], dims=Object.keys(PIX_DIM);
  const prof=pixCard('사용 프로필 <small class="muted">기기·일 기준</small>',`<div class="pix-dims">${dims.map(k=>{ const L=P.filter(x=>x.dimension===k&&x.device_days>0), mx=Math.max(1e-9,...L.map(x=>x.share||0));
      return `<div><h3 class="pix-h3">${PIX_DIM[k]}</h3><div class="lda-tiers pix-pv">${L.map(x=>`<div><span>${esc(pixVal(k,x.value))}</span>${pixBar(x.share,mx)}<b class="num">${pixR(x.share)}</b></div>`).join('')||'<p class="muted small">없음</p>'}</div></div>`; }).join('')}</div>
    <p class="pix-kn">기기마다 하루 한 번 보낸 요약 값입니다. 도달 연차·시즌 수·플레이 시간·접속 일수는 그 기기의 누적, 난이도·시작 방식·위임 비율은 그날 처음 연 게임 기준, 진행 단위는 가장 많이 누른 단위입니다.</p>`);
  const S=T.screen_revisit||[];
  const scr=pixCard('화면 방문·재방문 <small class="muted">위쪽 탭 기준</small>',pixTbl('화면 방문·재방문',['탭','처음 본 기기','다른 세션에 다시 본 기기','재방문율'],S.map(x=>`<tr><th>${esc(pixScr(x.tab))}</th><td class="num">${pixN(x.first_devices)}</td><td class="num">${pixN(x.revisit_devices)}</td><td class="num">${pixR(x.revisit_rate)}</td></tr>`))+`<p class="pix-kn">화면별 조회 수와 머문 시간은 '멈춤·오류'의 화면별 머문 시간 표에 있습니다.</p>`);
  const M=(T.mail_clicks||[]).slice(0,25);
  const mail=pixCard('메일 버튼 클릭 <small class="muted">메일 종류 · 버튼</small>',pixTbl('메일 버튼 클릭',['메일 종류','버튼','클릭'],M.map(x=>`<tr><th>${esc(x.mail_kind)}</th><td>${esc(x.act)}</td><td class="num">${pixN(x.clicks)}</td></tr>`)));
  return `<div class="pix-g2">${feat}${prof}${scr}${mail}</div>`; }
function pixEff(d){ const L=((d.tables||{}).feature_effect||[]).filter(x=>x.days_used>0).sort((a,b)=>b.days_used-a.days_used);
  const row=x=>`<tr><th>${esc(pixFeat(x.feature))}</th><td class="num">${pixN(x.days_used)} / ${pixN(x.days_not)}</td><td class="num">${pixR(x.ret1_used)} / ${pixR(x.ret1_not)}${pixDiff(x.ret1_used,x.ret1_not)}</td><td class="num">${pixR(x.ret7_used)} / ${pixR(x.ret7_not)}${pixDiff(x.ret7_used,x.ret7_not)}</td><td class="num">${x.play_s_used==null?'-':pixSec(x.play_s_used)} / ${x.play_s_not==null?'-':pixSec(x.play_s_not)}</td><td class="num">${x.year_used==null?'-':x.year_used} / ${x.year_not==null?'-':x.year_not}</td></tr>`;
  return `<div class="pix-g1">${pixCard('기능 효과 <small class="muted">써 본 기기·일 / 안 써 본 기기·일</small>',pixTbl('기능 효과',['기능','기기·일(씀/안 씀)','다음 날 복귀','7일 안 복귀','하루 플레이','평균 도달 연차'],L.map(row))+
    `<p class="pix-kn">한 줄은 '그날 시작할 때 그 기능을 써 본 적이 있는 기기·일'과 '없는 기기·일'의 비교입니다. 다음 날 복귀는 하루 전까지, 7일 안 복귀는 7일 전까지의 기기·일만 셉니다(아직 돌아올 시간이 지나지 않은 날 제외). 함께 움직이는 관계일 뿐 원인은 아닙니다. 오래 한 기기일수록 많은 기능을 써 봤으므로 평균 도달 연차를 같이 보세요.</p>`)}</div>`; }
function pixRet(d){ const T=d.tables||{}, C=T.retention||[], V=T.retention_ver||[], TH=[1,3,7,14,30];
  const cell=(r,n)=>r==null?`<td class="na">${n?pixN(n):'-'}</td>`:`<td style="--a:${Math.min(1,r).toFixed(3)}" title="${n}">${pixPct(r)}</td>`;
  const coh=pixCard('처음 시작한 주 코호트별 복귀 <small class="muted">그 주에 처음 시작한 기기 중 N일 이후 다시 온 비율</small>',`<div class="pix-tw" role="region" aria-label="코호트 복귀" tabindex="0"><table class="ldx-coh pix-coh"><thead><tr><th>시작 주</th><th>기기</th>${TH.map(t=>`<th>${t}일</th>`).join('')}</tr></thead><tbody>${C.map(x=>`<tr><th>${esc(x.cohort_week)}</th><td class="n">${pixN(x.devices)}</td>${TH.map(t=>cell(x['r'+t],x['n'+t])).join('')}</tr>`).join('')||`<tr><td colspan="7" class="muted">아직 모인 기록이 없습니다.</td></tr>`}</tbody></table></div><p class="pix-kn">회색 숫자 = 아직 모든 기기가 그 날수를 채우지 않아 비율을 내지 않은 칸(돌아온 기기 수만). 기간 선택과 상관없이 90일 안의 코호트를 모두 보여 줍니다. 이 기능 전부터 하던 기기는 들어가지 않습니다.</p>`);
  const ver=pixCard('처음 시작한 버전별 복귀',pixTbl('버전별 복귀',['처음 버전','기기',...TH.map(t=>t+'일')],V.map(x=>`<tr><th>${esc(x.first_ver)}</th><td class="num">${pixN(x.devices)}</td>${TH.map(t=>`<td class="num">${pixR(x['r'+t])}</td>`).join('')}</tr>`))+`<p class="pix-kn">날수를 채운 주의 기기만 모아 계산합니다. 배포 직후 버전은 칸이 비어 있습니다.</p>`);
  const FA=T.first_advance||[], fmx=Math.max(1,...FA.map(x=>x.devices));
  const fa=pixCard('첫 세션에서 첫 진행까지',`<div class="lda-tiers pix-pv">${FA.map(x=>`<div><span>${PIX_FA[x.bucket]||x.bucket}</span>${pixBar(x.devices,fmx)}<b class="num">${pixN(x.devices)}</b></div>`).join('')}</div>
    <ol class="pix-tr">${(T.first_path||[]).slice(0,8).map(x=>`<li><span>${pixPath(x.path)}</span><b class="num">${pixN(x.devices)}</b></li>`).join('')||'<li class="muted">아직 없습니다.</li>'}</ol><p class="pix-kn">새 기기가 처음 '진행'을 누르기까지 플레이한 시간과, 그 전에 거친 탭 순서(최대 6개).</p>`);
  const pe=pixCard('세션 끝 직전 화면 3개',`<ol class="pix-tr">${(T.paths_end||[]).slice(0,15).map(x=>`<li><span>${pixPath(x.path)}</span><b class="num">${pixN(x.sessions)} · ${pixR(x.share)}</b></li>`).join('')||'<li class="muted">아직 없습니다.</li>'}</ol>`);
  return `<div class="pix-g2">${coh}${ver}${fa}${pe}</div>`; }
function pixErr2(d){ const T=d.tables||{}, L=(T.errors||[]).slice(0,40), B=T.error_before||[];
  const tbl=pixCard('오류 묶음 <small class="muted">빌드 해시·줄 번호·숫자를 지운 같은 오류</small>',pixTbl('오류 묶음',['오류','위치','횟수','기기','바로 끝남','주 화면','처음','마지막','버전'],
    L.map(x=>`<tr class="${x.new_this_week?'pix-nr':''}"><th class="pix-m">${esc(x.message)}${x.new_this_week?' <span class="pill pix-new">이번 주 새 오류</span>':''}${x.new_in_latest?' <span class="pill pix-new">최신 버전만</span>':''}</th><td class="pix-src">${esc(x.location)}</td><td class="num">${pixN(x.count)}</td><td class="num">${pixN(x.devices)}</td><td class="num">${pixR(x.ended_after_rate)}</td><td>${esc(pixScr(x.top_screen))}</td><td>${esc(String(x.first_day||'').slice(5))}</td><td>${esc(String(x.last_day||'').slice(5))}</td><td class="pix-src">${esc(x.versions)}</td></tr>`))+
    `<p class="pix-kn">기기 = 그 오류 묶음을 처음 겪은 기기 수. 바로 끝남 = 오류 뒤 ${60}초 안에 세션이 끝난 비율. 처음·마지막은 90일 안의 날짜.</p>`);
  const top=L.slice(0,10).map(x=>{ const R=B.filter(b=>b.group===x.group).slice(0,3); return R.length?`<li><b>${esc(x.message)}</b><ul>${R.map(b=>`<li><span>${pixPath(b.before)}</span> <b class="num">${pixN(b.count)}</b></li>`).join('')}</ul></li>`:''; }).join('');
  const bf=pixCard('오류 직전 행동 3개 <small class="muted">많은 오류 10개</small>',`<ol class="pix-tr pix-eb">${top||'<li class="muted">아직 없습니다.</li>'}</ol>`);
  return `<div class="pix-g1">${tbl}${bf}</div>`; }
function pixExp(d){ const T=d.tables||{}, names=Object.keys(T), q=`days=${PIX.days}${PIX.ver?'&ver='+encodeURIComponent(PIX.ver):''}`;
  return `<div class="pix-g2">${pixCard('AI 분석용 내보내기',`<p class="small">지금 고른 기간(최근 ${PIX.days}일)${PIX.ver?`과 버전 ${esc(PIX.ver)}`:''}의 전체 집계를 받습니다. 기간·버전은 위에서 바꿉니다.</p>
    <div class="row pix-dl"><button class="btn" data-a="pixDl" data-v="zip"${PIX.dl?' disabled':''}>CSV 묶음(zip) 받기</button><button class="btn" data-a="pixDl" data-v="json"${PIX.dl?' disabled':''}>JSON 받기</button></div>${PIX.msg?`<p class="small">${esc(PIX.msg)}</p>`:''}
    <p class="pix-kn">zip에는 표마다 CSV 하나와 같은 내용의 data.json이 들어 있습니다. 필드 뜻·단위·주의점은 저장소의 docs/claude/PLAY-INSIGHT-SCHEMA.md에 있습니다. 문서와 파일을 함께 AI에 넣으면 됩니다.</p>
    <p class="pix-kn">같은 내용을 주소로도 받을 수 있습니다(관리자 키 필요, 없으면 403): <code>GET /api/v1/admin/insight/export?${esc(q)}&amp;format=zip</code> · <code>format=json</code> · <code>format=csv&amp;table=표 이름</code>, 머리글 <code>Authorization: Bearer 관리자 키</code>.</p>`)}
    ${pixCard('표별 CSV',`<ul class="pix-tl">${names.map(n=>`<li><button class="btn small" data-a="pixDl" data-v="csv:${esc(n)}"${PIX.dl?' disabled':''}>${esc(n)}.csv</button> <span class="muted small">${pixN((T[n]||[]).length)}줄</span></li>`).join('')}</ul>`)}</div>`; }
async function pixDownload(v){ const [fmt,table]=String(v||'json').split(':'), q=new URLSearchParams({days:String(PIX.days),format:fmt}); if(PIX.ver)q.set('ver',PIX.ver); if(table)q.set('table',table);
  PIX.dl=v; PIX.msg='받는 중입니다.'; try{ render(); }catch(e){}
  try{ const r=await fetch('/api/v1/admin/insight/export?'+q,{cache:'no-store',credentials:'same-origin',headers:{Authorization:'Bearer '+ADM.key}});
    if(!r.ok){ PIX.msg=r.status===403?'관리자 키가 맞지 않습니다.':'서버 응답 '+r.status; }
    else { const b=await r.blob(), cd=r.headers.get('Content-Disposition')||'', name=(/filename="([^"]+)"/.exec(cd)||[])[1]||('play-insight.'+(fmt==='csv'?'csv':fmt)), u=URL.createObjectURL(b), a=document.createElement('a');
      a.href=u; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),2000); PIX.msg=`${name}을(를) 받았습니다(${Math.max(1,Math.round(b.size/1024))}KB).`; } }
  catch(e){ PIX.msg='서버에 연결할 수 없습니다.'; }
  PIX.dl=''; try{ render(); }catch(e){} }
function playInsightView(){ if(!PIX.st)setTimeout(pixLoad,0); const d=PIX.d, vers=d&&d.vers||[];
  const top=`<div class="ldx-top"><div class="row"><h2 class="sec">플레이 분석</h2><a class="btn primary pix-dash" href="/stats/" target="_blank" rel="noopener" title="게임과 따로 여는 통계 페이지(휴대폰 홈 화면에도 추가할 수 있습니다)">통계 대시보드 열기 ↗</a><span class="small muted">${PIX.st==='loading'?'받는 중':d?ldaAgo(d.at)+' 받음':''}</span>
      <span class="chips ldx-rg">${[[7,'7일'],[30,'30일'],[90,'90일']].map(([k,l])=>`<button data-a="pixDays" data-v="${k}" class="${PIX.days===k?'on':''}" aria-pressed="${PIX.days===k}">${l}</button>`).join('')}</span>
      <select data-a="pixVer" aria-label="버전"><option value="">모든 버전</option>${vers.map(v=>`<option value="${esc(v.ver)}"${PIX.ver===v.ver?' selected':''}>${esc(v.ver)}${v.ver===d.latest?' (최신)':''}</option>`).join('')}</select>
      <button class="btn small" data-a="pixRefresh"${PIX.st==='loading'?' disabled':''}>새로고침</button></div>${PIX.err?`<div class="note bad">${esc(PIX.err)}</div>`:''}</div>`;
  if(!d)return `${top}<div class="setc pix-body"><section class="card"><p class="small muted">${PIX.st==='err'?'집계를 받지 못했습니다.':'불러오는 중입니다.'}</p></section></div>`;
  const sub=PIX_SUBS.some(([k])=>k===PIX.sub)?PIX.sub:'flow', nav=`<nav class="seg itabs pix-tabs" role="tablist" aria-label="플레이 분석 보기">${PIX_SUBS.map(([k,l])=>`<button data-a="pixSub" data-v="${k}" class="${sub===k?'on':''}" role="tab" aria-selected="${sub===k}">${l}</button>`).join('')}</nav>`;
  const body=sub==='src'?pixSrc(d):sub==='env'?pixEnv(d):sub==='chg'?pixChg(d):sub==='use'?pixUse(d):sub==='eff'?pixEff(d):sub==='ret'?pixRet(d):sub==='err'?pixErr2(d):sub==='exp'?pixExp(d):`${pixSummary(d)}<div class="pix-g2 pix-main"><div class="pix-col">${pixFunnel(d)}${pixStops(d)}${pixErrors(d)}${pixYears(d)}</div><div class="pix-col">${pixSide(d)}</div></div>`;
  return `${top}<div class="pix-hd">${pixIns(d)}${pixKey3(d)}</div>${nav}<div class="setc pix-body pix-${sub}" role="tabpanel">${body}</div>`; }
Object.assign(A,{
  pixDays(v){ PIX.days=+v===90?90:+v===30?30:7; pixLoad(); },
  pixSub(v){ PIX.sub=PIX_SUBS.some(([k])=>k===v)?v:'flow'; PIX.msg=''; render(); },
  pixDl(v){ if(!PIX.dl)pixDownload(v); },
  pixVer(v){ PIX.ver=String(v||'').slice(0,24); pixLoad(); },
  pixRefresh(){ pixLoad(); },
});
/* ===== 3차(대표 12-18 '어디서 온 유저인지부터, 인사이트를 바로'): 맨 위 '이번 주 인사이트'(AI에 물어보기), 하위 탭 유입 · 기기 · 변화, UTM 링크 만들기.
   데이터: 같은 응답의 insights·seg_labels와 tables(segments·segment_*·visits·visit_time·ref_domains·utm·week_compare·ver_compare·error_week, worker/v1/insight3.js).
   인사이트 문장은 서버가 규칙(표본 30 이상, 두 비율 차이 검정 |z|>=2.58, 차이 5%p·1.25배 이상)으로 만든다. [[scr:id]]·[[feat:id]]는 여기서 화면·기능 이름으로 바꾼다 */
const PIX3_DIMS=[['dev','기기 종류'],['os','운영체제'],['br','브라우저'],['scr','화면 폭'],['pwa','실행 방식'],['hr','첫 접속 시간'],['wd','첫 접속 요일']];
const PIX3_STEPS=['title','team_pick','gm_created','adv1','recruit1','season_open','game1','season_end'];
const PIX3_KF=['trade_offer','fa_talk','draft','gameplan','train','deleg','scout','hub_get'];
const PIX3_USRC=[['naver_cafe','네이버 카페'],['youtube','유튜브'],['dc','디시인사이드'],['fmkorea','에펨코리아'],['ruliweb','루리웹'],['arca','아카라이브'],['inven','인벤'],['theqoo','더쿠'],['clien','클리앙'],['community','기타 커뮤니티'],['naver','네이버'],['blog','블로그'],['google','구글'],['kakao','카카오톡'],['daum','다음'],['x','X(트위터)'],['instagram','인스타그램'],['facebook','페이스북'],['threads','스레드'],['discord','디스코드'],['tiktok','틱톡'],['band','밴드'],['sns','기타 SNS'],['email','이메일']]; /* 값은 서버 UTM_SRC 안에서만 */
const PIX3_UMED=[['notice','공지'],['post','글'],['comment','댓글'],['video','영상'],['description','영상 설명'],['shorts','쇼츠'],['banner','배너'],['profile','프로필'],['chat','채팅방'],['share','공유'],['social','소셜'],['referral','소개'],['email','이메일']];
const PIX3_WK={device_days:'활동 기기·일',sessions:'세션',new_devices:'새 기기',adv1_rate:'새 기기 첫 진행 도달률',error_day_rate:'오류 겪은 날 비율',play_s_per_day:'기기·일당 플레이'};
const PIX3_HR={'0_5':'0~6시','6_11':'6~12시','12_17':'12~18시','18_23':'18~24시',x:'모름'}, PIX3_WD=[['mon','월'],['tue','화'],['wed','수'],['thu','목'],['fri','금'],['sat','토'],['sun','일']];
const pix3Q=(t,l)=>typeof hq==='function'?hq(t,l):'';
function pixSegL(d,dim,v){ const L=(d&&d.seg_labels||{})[dim]||{}; return L[v]||String(v); }
const pixInTxt=t=>esc(String(t==null?'':t)).replace(/\[\[scr:([^\]]+)\]\]/g,(m,id)=>esc(pixScr(id))).replace(/\[\[feat:([^\]]+)\]\]/g,(m,id)=>esc(pixFeat(id)));
const pix3Sm=(r,b)=>r==null?'-':`<span${b!=null&&b<30?` class="pix-sm" title="표본 ${pixN(b)}"`:''}>${pixPct(r)}</span>`;
const pix3Div=(a,b)=>b>0?a/b:null;
/* 맨 위 '이번 주 인사이트': 문장마다 근거 숫자와 '자세히'(그 표로). 표본이 적은 큰 차이는 '표본 적음' */
function pixIns(d){ const L=d.insights||[];
  const li=x=>`<li class="pix-il pix-l-${esc(x.level)}${x.small?' pix-sml':''}"><span>${pixInTxt(x.text)}${x.small?' <span class="pill pix-smp">표본 적음</span>':''}</span><button class="btn small" data-a="pixGo" data-v="${esc(x.go||'flow')}">자세히</button></li>`;
  const help='유입·기기·버전·기능 사용 여부별 비율을 비교해, 두 쪽 모두 표본 30 이상이고 차이 검정(|z| 2.58 이상, 약 p<0.01)을 통과하며 차이가 5%p·1.25배 이상일 때만 보여 줍니다. 표본이 30 미만인데 차이가 아주 큰 것(15%p·1.5배 이상)은 표본 적음으로 따로 붙입니다. 복귀율은 최근 90일 코호트, 지난주 대비는 오늘을 뺀 7일끼리, 오류 급증은 이번 주가 지난주의 3배 이상이고 10번 이상일 때입니다.';
  return `<section class="card pix-ins"><div class="pix-ih"><h2 class="sec">이번 주 인사이트 <small class="muted">최근 7일${d.ver?` · 버전 ${esc(d.ver)}`:''}</small>${pix3Q(help,'인사이트 기준')}</h2><button class="btn small" data-a="pixAsk">AI에 물어보기</button></div>
    ${L.length?`<ol class="pix-il0">${L.map(li).join('')}</ol>`:'<p class="small muted">아직 뚜렷한 차이가 없습니다. 표본이 쌓이면 나옵니다.</p>'}${PIX.msg&&PIX.msgAt==='ask'?`<p class="small">${esc(PIX.msg)}</p>`:''}</section>`; }
/* 유입·기기 공용 표 */
function pix3Rows(d,k,dim){ return ((d.tables||{})[k]||[]).filter(x=>x.dimension===dim); }
function pixSegTbl(d,dim,title){ const L=pix3Rows(d,'segments',dim);
  return pixCard(title+' <small class="muted">새 기기 기준 · 복귀는 90일 코호트</small>',pixTbl(title,[pixSegL(d,'dims',dim)||'구분','새 기기','단장 만듦','첫 진행','첫 개막','첫 세션 끝 1위','첫 세션','1일 복귀','7일 복귀','30일 복귀','하루 플레이','평균 연차','오류 겪은 날'],
    L.map(x=>{ const base=x.funnel_title||x.new_devices; return `<tr><th>${esc(pixSegL(d,dim,x.value))}</th><td class="num"><b>${pixN(x.new_devices)}</b></td><td class="num">${pix3Sm(pix3Div(x.funnel_gm_created,base),base)}</td><td class="num">${pix3Sm(x.adv1_rate,base)}</td><td class="num">${pix3Sm(x.season_open_rate,base)}</td>
      <td>${x.first_end_screen?`${esc(pixScr(x.first_end_screen))} <span class="muted">${pixR(x.first_end_share)}</span>`:'-'}</td><td class="num">${x.first_session_s==null?'-':pixSec(x.first_session_s)}</td>
      <td class="num">${pix3Sm(x.r1,x.r1_base)}</td><td class="num">${pix3Sm(x.r7,x.r7_base)}</td><td class="num">${pix3Sm(x.r30,x.r30_base)}</td><td class="num">${x.play_s_per_day==null?'-':pixSec(x.play_s_per_day)}</td><td class="num">${x.year_avg==null?'-':x.year_avg}</td><td class="num">${pix3Sm(x.error_day_rate,x.device_days)}</td></tr>`; }))+
    `<p class="pix-kn">흐린 숫자는 표본 30 미만입니다. 하루 플레이·평균 연차·오류 겪은 날은 기기·일 기준입니다.</p>`,'pix-wide'); }
function pixSegFun(d,dim){ const L=pix3Rows(d,'segment_funnel',dim), vals=[...new Set(L.map(x=>x.value))];
  const cell=(v,k)=>{ const x=L.find(y=>y.value===v&&y.step===k); return x?`<td style="--a:${Math.min(1,x.rate||0).toFixed(3)}" title="${pixN(x.devices)}">${pixPct(x.rate)}</td>`:'<td class="na">-</td>'; };
  return pixCard('퍼널 <small class="muted">첫 화면 대비 도달</small>',`<div class="pix-tw" role="region" aria-label="유입별 퍼널" tabindex="0"><table class="ldx-coh pix-coh"><thead><tr><th></th>${PIX3_STEPS.map(k=>`<th>${PIX_STEP[k]||k}</th>`).join('')}</tr></thead><tbody>${vals.map(v=>`<tr><th>${esc(pixSegL(d,dim,v))}</th>${PIX3_STEPS.map(k=>cell(v,k)).join('')}</tr>`).join('')||'<tr><td class="na">아직 모인 기록이 없습니다.</td></tr>'}</tbody></table></div>`); }
function pixSegRet(d,dim){ const L=pix3Rows(d,'segment_retention',dim), TH=[1,3,7,14,30];
  const cell=(x,t)=>x['r'+t]==null?'<td class="na">-</td>':`<td class="${x['b'+t]<30?'thin':''}" style="--a:${Math.min(1,x['r'+t]).toFixed(3)}" title="표본 ${x['b'+t]}">${pixPct(x['r'+t])}</td>`;
  return pixCard('복귀 곡선 <small class="muted">처음 온 날로부터 N일 이후 다시 온 비율</small>',`<div class="pix-tw" role="region" aria-label="복귀 곡선" tabindex="0"><table class="ldx-coh pix-coh"><thead><tr><th></th><th>기기</th>${TH.map(t=>`<th>${t}일</th>`).join('')}</tr></thead><tbody>${L.map(x=>`<tr><th>${esc(pixSegL(d,dim,x.value))}</th><td class="n">${pixN(x.devices)}</td>${TH.map(t=>cell(x,t)).join('')}</tr>`).join('')||'<tr><td class="na">아직 모인 기록이 없습니다.</td></tr>'}</tbody></table></div>`); }
function pixSegFeat(d,dim){ const L=pix3Rows(d,'segment_features',dim), vals=[...new Set(L.map(x=>x.value))];
  return pixCard('주요 기능 사용률 <small class="muted">써 본 기기·일 비율</small>',pixTbl('주요 기능 사용률',['',...PIX3_KF.map(pixFeat)],vals.map(v=>`<tr><th>${esc(pixSegL(d,dim,v))}</th>${PIX3_KF.map(f=>{ const x=L.find(y=>y.value===v&&y.feature===f); return `<td class="num">${x?pixR(x.share):'-'}</td>`; }).join('')}</tr>`))); }
function pixSegEnd(d,dim){ const L=pix3Rows(d,'segment_first_end',dim), vals=[...new Set(L.map(x=>x.value))];
  return pixCard('첫 세션이 끝난 화면 <small class="muted">새 기기, 상위 3</small>',`<ol class="pix-tr pix-eb">${vals.map(v=>`<li><b>${esc(pixSegL(d,dim,v))}</b><ul>${L.filter(x=>x.value===v).slice(0,3).map(x=>`<li><span>${esc(pixScr(x.screen))}</span> <b class="num">${pixN(x.devices)} · ${pixR(x.share)}</b></li>`).join('')}</ul></li>`).join('')||'<li class="muted">아직 없습니다.</li>'}</ol>`); }
/* UTM 링크: 붙일 곳·매체·캠페인 이름으로 게임 주소 뒤에 utm 값을 붙인다(값은 서버 허용 목록 안). 이 칸은 관리자 화면 안에서만 쓰고 보내지 않는다 */
function pixUtmCamp(c){ return String(c==null?'':c).trim().toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9_-]/g,'').replace(/^[_-]+/,'').slice(0,24); }
function pixUtmLink(base,u){ const s=PIX3_USRC.some(x=>x[0]===u.s)?u.s:'naver_cafe', m=PIX3_UMED.some(x=>x[0]===u.m)?u.m:'notice', c=pixUtmCamp(u.c);
  return String(base||'').split(/[?#]/)[0]+'?utm_source='+s+'&utm_medium='+m+(c?'&utm_campaign='+c:''); }
function pixUtmBase(){ try{ return location.origin+location.pathname; }catch(e){ return ''; } }
function pixUtmTool(){ const u=PIX.utm, opt=(L,v)=>L.map(([k,l])=>`<option value="${k}"${k===v?' selected':''}>${l}</option>`).join('');
  const help='카페 공지·유튜브 설명란 같은 곳에 게임 주소 대신 이 링크를 붙이면, 그 링크로 처음 들어온 기기가 아래 UTM 표에 따로 잡힙니다. 붙일 곳과 매체를 고르고 캠페인 이름(영문 소문자·숫자·-·_ 24자, 예: notice-1218)을 쓰면 바로 링크가 만들어집니다. 같은 글에는 같은 이름을 쓰세요.';
  return pixCard(`UTM 링크 만들기${pix3Q(help,'UTM 링크')}`,`<div class="pix-ut"><label>붙일 곳<select data-pixu="s" aria-label="붙일 곳">${opt(PIX3_USRC,u.s)}</select></label><label>매체<select data-pixu="m" aria-label="매체">${opt(PIX3_UMED,u.m)}</select></label>
    <label>캠페인 이름<input data-pixu="c" maxlength="24" value="${esc(u.c)}" placeholder="notice-1218" autocomplete="off" spellcheck="false"></label></div>
    <div class="row pix-dl"><input id="pixUtmOut" class="pix-uo" readonly aria-label="만든 링크" value="${esc(pixUtmLink(pixUtmBase(),u))}"><button class="btn small" data-a="pixUtmCopy">복사</button></div>${PIX.msg&&PIX.msgAt==='utm'?`<p class="small">${esc(PIX.msg)}</p>`:''}`); }
if(typeof document!=='undefined'&&document.addEventListener)['input','change'].forEach(t=>document.addEventListener(t,e=>{ const el=e.target; if(!el||!el.dataset||!el.dataset.pixu)return; PIX.utm[el.dataset.pixu]=String(el.value||'').slice(0,40); const o=document.getElementById('pixUtmOut'); if(o)o.value=pixUtmLink(pixUtmBase(),PIX.utm); }));
function pixSrc(d){ const T=d.tables||{}, V=T.visits||[], R=T.ref_domains||[], U=T.utm||[];
  const vis=pixCard('방문 경로 <small class="muted">페이지를 연 세션, 첫 방문·재방문 따로</small>',pixTbl('방문 경로',['경로','첫 방문','재방문','재방문 비율'],V.map(x=>`<tr><th>${esc(pixSegL(d,'src',x.source))}</th><td class="num">${pixN(x.sessions_new)}</td><td class="num">${pixN(x.sessions_return)}</td><td class="num">${pixR(x.return_share)}</td></tr>`)));
  const ref=pixCard('들어온 사이트 <small class="muted">새 기기, 도메인만</small>',`<ol class="pix-tr">${R.slice(0,15).map(x=>`<li><span>${esc(x.domain)} <span class="muted">${esc(pixSegL(d,'src',x.source))}</span></span><b class="num">${pixN(x.new_devices)}</b></li>`).join('')||'<li class="muted">아직 없습니다.</li>'}</ol>`);
  const utm=pixCard('UTM 링크 성과 <small class="muted">그 링크로 처음 온 기기</small>',pixTbl('UTM 링크 성과',['출처','매체','캠페인','새 기기','단장 만듦','첫 진행','첫 개막','1일 복귀','7일 복귀'],U.map(x=>`<tr><th>${esc(x.utm_source)}</th><td>${esc(x.utm_medium)}</td><td>${esc(x.utm_campaign)}</td><td class="num"><b>${pixN(x.new_devices)}</b></td><td class="num">${pixN(x.reach_gm_created)}</td><td class="num">${pixN(x.reach_adv1)}</td><td class="num">${pixN(x.reach_season_open)}</td><td class="num">${pix3Sm(x.r1,x.r1_base)}</td><td class="num">${pix3Sm(x.r7,x.r7_base)}</td></tr>`)));
  return `<div class="pix-g1">${pixSegTbl(d,'src','유입 경로별')}</div><div class="pix-g2">${pixSegFun(d,'src')}${pixSegRet(d,'src')}${pixSegFeat(d,'src')}${vis}${utm}${pixUtmTool()}${ref}${pixSegEnd(d,'src')}</div>`; }
function pixEnv(d){ const dim=PIX3_DIMS.some(([k])=>k===PIX.dim)?PIX.dim:'dev', VT=(d.tables||{}).visit_time||[], mx=Math.max(1,...VT.map(x=>x.sessions));
  const chips=`<div class="chips pix-dims3" role="group" aria-label="기기 구분">${PIX3_DIMS.map(([k,l])=>`<button data-a="pixDim" data-v="${k}" class="${dim===k?'on':''}" aria-pressed="${dim===k}">${l}</button>`).join('')}</div>`;
  const vt=pixCard('접속 시간대·요일 <small class="muted">페이지를 연 세션</small>',`<div class="pix-tw" role="region" aria-label="접속 시간대" tabindex="0"><table class="ldx-coh pix-coh"><thead><tr><th></th>${PIX3_WD.map(([,l])=>`<th>${l}</th>`).join('')}</tr></thead><tbody>${Object.keys(PIX3_HR).filter(h=>VT.some(x=>x.hour===h)).map(h=>`<tr><th>${PIX3_HR[h]}</th>${PIX3_WD.map(([w])=>{ const x=VT.find(y=>y.hour===h&&y.weekday===w); return x?`<td style="--a:${(x.sessions/mx).toFixed(3)}">${pixN(x.sessions)}</td>`:'<td class="na">-</td>'; }).join('')}</tr>`).join('')||'<tr><td class="na">아직 모인 기록이 없습니다.</td></tr>'}</tbody></table></div>`);
  return `${chips}<div class="pix-g1">${pixSegTbl(d,dim,PIX3_DIMS.find(([k])=>k===dim)[1]+'별')}</div><div class="pix-g2">${pixSegFun(d,dim)}${pixSegRet(d,dim)}${pixSegEnd(d,dim)}${pixSegFeat(d,dim)}${vt}</div>`; }
function pixChg(d){ const T=d.tables||{}, W=T.week_compare||[], V=T.ver_compare||[], E=(T.error_week||[]).slice(0,20);
  const val=(m,x)=>x==null?'-':/_rate$/.test(m)?pixPct(x):m==='play_s_per_day'?pixSec(x):pixN(x);
  const chg=x=>x.change==null?'-':/_rate$/.test(x.metric)?`${x.change>0?'+':''}${Math.round(x.change*1000)/10}%p`:`${x.change>0?'+':''}${Math.round(x.change*100)}%`;
  const wk=pixCard('지난주 대비 <small class="muted">오늘을 뺀 7일끼리, 표본 비율로 보정</small>',pixTbl('지난주 대비',['지표','지난주','이번 주','변화','판정'],W.map(x=>`<tr><th>${PIX3_WK[x.metric]||esc(x.metric)}</th><td class="num">${val(x.metric,x.last_week)}</td><td class="num"><b>${val(x.metric,x.this_week)}</b></td><td class="num">${chg(x)}</td><td>${x.significant?'<span class="pill pix-new">뚜렷함</span>':'<span class="muted">-</span>'}</td></tr>`)));
  const ver=pixCard('버전별 배포 전후 <small class="muted">새 버전부터</small>',pixTbl('버전별 배포 전후',['버전','처음 본 날','세션','오류','세션 100개당','새 기기','첫 진행','새 오류 묶음','영향 기기'],V.map(x=>`<tr><th>${esc(x.ver)}</th><td>${esc(String(x.first_day||'').slice(5))}</td><td class="num">${pixN(x.sessions)}</td><td class="num">${pixN(x.errors)}</td><td class="num">${x.errors_per_100==null?'-':x.errors_per_100}</td><td class="num">${pixN(x.new_devices)}</td><td class="num">${pixR(x.adv1_rate)}</td><td class="num">${x.new_error_groups?`<b>${pixN(x.new_error_groups)}</b>`:'0'}</td><td class="num">${pixN(x.new_error_devices)}</td></tr>`)));
  const er=pixCard('오류 묶음 이번 주·지난주',pixTbl('오류 묶음 주간',['오류','이번 주','지난주','기기',''],E.map(x=>{ const i=x.group.lastIndexOf(' @ '); return `<tr class="${x.spike?'pix-nr':''}"><th class="pix-m">${esc(i>0?x.group.slice(0,i):x.group)}</th><td class="num">${pixN(x.this_week)}</td><td class="num">${pixN(x.last_week)}</td><td class="num">${pixN(x.devices)}</td><td>${x.spike?'<span class="pill pix-new">급증</span>':''}</td></tr>`; })));
  return `<div class="pix-g2">${wk}${ver}</div><div class="pix-g1">${er}</div>`; }
/* AI에 물어보기: 지금 기간의 핵심 집계 요약(JSON 일부)과 분석 요청문을 클립보드로. 외부 AI를 부르거나 키를 두지 않는다 */
function pixAskText(d){ const T=d.tables||{}, un=t=>String(t==null?'':t).replace(/\[\[(?:scr|feat):([^\]]+)\]\]/g,'$1'), top=(L,n)=>(L||[]).slice(0,n);
  const sum={period_days:d.days,from:d.from,ver:d.ver||'all',latest_ver:d.latest,totals:d.totals,insights:(d.insights||[]).map(x=>({text:un(x.text),small:x.small,z:x.z})),key3:d.key3,
    week_compare:T.week_compare,ver_compare:top(T.ver_compare,6),sources:(T.segments||[]).filter(x=>x.dimension==='src'),devices:(T.segments||[]).filter(x=>x.dimension==='dev'||x.dimension==='br'),
    utm:top(T.utm,10),funnel:T.funnel,stops:top(T.stops,10),errors:top(T.errors,10).map(x=>({group:x.group,count:x.count,devices:x.devices,top_screen:x.top_screen,new_in_latest:x.new_in_latest})),
    features:top(T.features,12),retention:top(T.retention,6),first_end_by_device:(T.segment_first_end||[]).filter(x=>x.dimension==='dev')};
  let j=JSON.stringify(sum); if(j.length>40000){ delete sum.devices; delete sum.first_end_by_device; j=JSON.stringify(sum).slice(0,40000); }
  return `아래는 야구 단장 웹게임 '프런트야구'의 최근 ${d.days}일 익명 플레이 집계입니다(하루 합계, 기기 번호·IP 없음). 필드 뜻은 저장소의 docs/claude/PLAY-INSIGHT-SCHEMA.md와 같습니다.
다음을 한국어로 짧게 정리해 주세요.
1. 유입 경로·기기별로 새 유저가 어디서 멈추는지와 그 근거 숫자
2. 복귀율(1·7·30일)을 올리려면 무엇부터 고칠지 우선순위 3개
3. 지난주·직전 버전과 비교해 나빠진 것
4. 표본이 적어 믿기 어려운 결론은 따로 표시
집계(JSON):
${j}`; }
async function pixAskCopy(){ const d=PIX.d; if(!d)return; const t=pixAskText(d); let ok=false;
  try{ ok=typeof inappCopy==='function'?await inappCopy(t):(navigator.clipboard?await navigator.clipboard.writeText(t).then(()=>true,()=>false):false); }catch(e){ ok=false; }
  PIX.msgAt='ask'; PIX.msg=ok?`분석 요청문과 집계 요약(${Math.max(1,Math.round(t.length/1024))}KB)을 복사했습니다. AI 대화창에 붙여 넣으세요.`:'복사하지 못했습니다. 브라우저의 클립보드 권한을 확인하세요.'; try{ render(); }catch(e){} }
Object.assign(A,{
  pixGo(v){ const [s,dim]=String(v||'').split(':'); PIX.sub=PIX_SUBS.some(([k])=>k===s)?s:'flow'; if(dim&&PIX3_DIMS.some(([k])=>k===dim))PIX.dim=dim; PIX.msg=''; render(); try{ const b=document.querySelector('.pix-body'); if(b)b.scrollTop=0; }catch(e){} },
  pixDim(v){ PIX.dim=PIX3_DIMS.some(([k])=>k===v)?v:'dev'; render(); },
  pixAsk(){ pixAskCopy(); },
  pixUtmCopy(){ const t=pixUtmLink(pixUtmBase(),PIX.utm); const done=ok=>{ PIX.msgAt='utm'; PIX.msg=ok?'링크를 복사했습니다: '+t:'복사하지 못했습니다. 링크 칸을 길게 눌러 복사하세요.'; try{ render(); }catch(e){} };
    try{ (typeof inappCopy==='function'?inappCopy(t):navigator.clipboard.writeText(t).then(()=>true,()=>false)).then(done,()=>done(false)); }catch(e){ done(false); } },
});
