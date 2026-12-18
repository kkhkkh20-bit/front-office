/* ===== 관리자 › 플레이 분석 (대표 12-18 "플레이어가 어디서 행동을 멈추는지, 어디서 오류를 겪는지") =====
   서버: GET /api/v1/admin/insight?days=7|30&ver= (worker/v1/insight.js, 관리자 키 CUP_ADMIN 뒤 읽기 전용). 모두 하루 단위 합계라 기기 번호·IP는 없다.
   맨 위 요약: 이 기간 가장 많이 멈춘 곳 3 · 가장 많은 오류 3. 칸: 시작 퍼널 · 여기서 멈춘다 · 연차별 이탈 · 오류 목록 · 로딩 · 끝 직전 3개 · 머문 시간 · 수집 상태.
   틀은 래더 현황(ldax)과 같다: PC는 칸 안에서 스크롤(페이지 스크롤 없음), 390은 위에서 아래로 쌓고 표는 칸 안에서 가로 스크롤 */
const PIX={days:7,ver:'',st:'',d:null,err:''};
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
function playInsightView(){ if(!PIX.st)setTimeout(pixLoad,0); const d=PIX.d, vers=d&&d.vers||[];
  const top=`<div class="ldx-top"><div class="row"><h2 class="sec">플레이 분석</h2><span class="small muted">${PIX.st==='loading'?'받는 중':d?ldaAgo(d.at)+' 받음':''}</span>
      <span class="chips ldx-rg">${[[7,'7일'],[30,'30일']].map(([k,l])=>`<button data-a="pixDays" data-v="${k}" class="${PIX.days===k?'on':''}" aria-pressed="${PIX.days===k}">${l}</button>`).join('')}</span>
      <select data-a="pixVer" aria-label="버전"><option value="">모든 버전</option>${vers.map(v=>`<option value="${esc(v.ver)}"${PIX.ver===v.ver?' selected':''}>${esc(v.ver)}${v.ver===d.latest?' (최신)':''}</option>`).join('')}</select>
      <button class="btn small" data-a="pixRefresh"${PIX.st==='loading'?' disabled':''}>새로고침</button></div>${PIX.err?`<div class="note bad">${esc(PIX.err)}</div>`:''}</div>`;
  if(!d)return `${top}<div class="setc ldx-c2"><section class="card"><p class="small muted">${PIX.st==='err'?'집계를 받지 못했습니다.':'불러오는 중입니다.'}</p></section></div>`;
  return `${top}${pixSummary(d)}<div class="setc ldx-c2 pix-main">${pixFunnel(d)}${pixStops(d)}${pixErrors(d)}${pixYears(d)}</div><div class="setc pix-side">${pixSide(d)}</div>`; }
Object.assign(A,{
  pixDays(v){ PIX.days=+v===30?30:7; pixLoad(); },
  pixVer(v){ PIX.ver=String(v||'').slice(0,24); pixLoad(); },
  pixRefresh(){ pixLoad(); },
});
