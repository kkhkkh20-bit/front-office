/* ===== 관리자 › 플레이 분석 (대표 12-18 "플레이어가 어디서 행동을 멈추는지, 어디서 오류를 겪는지") =====
   서버: GET /api/v1/admin/insight?days=7|30|90&ver= (worker/v1/insight.js, 관리자 키 CUP_ADMIN 뒤 읽기 전용). 모두 하루 단위 합계라 기기 번호·IP는 없다.
   맨 위 요약: 이 기간 가장 많이 멈춘 곳 3 · 가장 많은 오류 3. 칸: 시작 퍼널 · 여기서 멈춘다 · 연차별 이탈 · 오류 목록 · 로딩 · 끝 직전 3개 · 머문 시간 · 수집 상태.
   2차(12-18): 맨 위 '이번 주 핵심 3줄' 아래 하위 탭(멈춤·오류 = 1차 칸 · 사용 현황 · 기능 효과 · 복귀 · 오류 상세 · 내보내기). 기간 7/30/90일.
   틀은 래더 현황(ldax)과 같다: PC는 본문 칸(.pix-body) 안에서 스크롤(페이지 스크롤 없음), 390은 위에서 아래로 쌓고 표는 칸 안에서 가로 스크롤 */
const PIX={days:7,ver:'',st:'',d:null,err:'',sub:'flow',msg:'',dl:''};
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
const PIX_SUBS=[['flow','멈춤·오류'],['use','사용 현황'],['eff','기능 효과'],['ret','복귀'],['err','오류 상세'],['exp','내보내기']];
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
  const top=`<div class="ldx-top"><div class="row"><h2 class="sec">플레이 분석</h2><span class="small muted">${PIX.st==='loading'?'받는 중':d?ldaAgo(d.at)+' 받음':''}</span>
      <span class="chips ldx-rg">${[[7,'7일'],[30,'30일'],[90,'90일']].map(([k,l])=>`<button data-a="pixDays" data-v="${k}" class="${PIX.days===k?'on':''}" aria-pressed="${PIX.days===k}">${l}</button>`).join('')}</span>
      <select data-a="pixVer" aria-label="버전"><option value="">모든 버전</option>${vers.map(v=>`<option value="${esc(v.ver)}"${PIX.ver===v.ver?' selected':''}>${esc(v.ver)}${v.ver===d.latest?' (최신)':''}</option>`).join('')}</select>
      <button class="btn small" data-a="pixRefresh"${PIX.st==='loading'?' disabled':''}>새로고침</button></div>${PIX.err?`<div class="note bad">${esc(PIX.err)}</div>`:''}</div>`;
  if(!d)return `${top}<div class="setc pix-body"><section class="card"><p class="small muted">${PIX.st==='err'?'집계를 받지 못했습니다.':'불러오는 중입니다.'}</p></section></div>`;
  const sub=PIX_SUBS.some(([k])=>k===PIX.sub)?PIX.sub:'flow', nav=`<nav class="seg itabs pix-tabs" role="tablist" aria-label="플레이 분석 보기">${PIX_SUBS.map(([k,l])=>`<button data-a="pixSub" data-v="${k}" class="${sub===k?'on':''}" role="tab" aria-selected="${sub===k}">${l}</button>`).join('')}</nav>`;
  const body=sub==='use'?pixUse(d):sub==='eff'?pixEff(d):sub==='ret'?pixRet(d):sub==='err'?pixErr2(d):sub==='exp'?pixExp(d):`${pixSummary(d)}<div class="pix-g2 pix-main"><div class="pix-col">${pixFunnel(d)}${pixStops(d)}${pixErrors(d)}${pixYears(d)}</div><div class="pix-col">${pixSide(d)}</div></div>`;
  return `${top}${pixKey3(d)}${nav}<div class="setc pix-body pix-${sub}" role="tabpanel">${body}</div>`; }
Object.assign(A,{
  pixDays(v){ PIX.days=+v===90?90:+v===30?30:7; pixLoad(); },
  pixSub(v){ PIX.sub=PIX_SUBS.some(([k])=>k===v)?v:'flow'; PIX.msg=''; render(); },
  pixDl(v){ if(!PIX.dl)pixDownload(v); },
  pixVer(v){ PIX.ver=String(v||'').slice(0,24); pixLoad(); },
  pixRefresh(){ pixLoad(); },
});
