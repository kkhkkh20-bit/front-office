/* 화면 점검: 브라우저(Playwright)로 index.html을 열어 실제로 눌러 보며 오류를 찾는다
 - 첫 화면이 그려지는지(비면 실패)
 - 새 게임: 구단 고르기 → 단장 소개 → 드래프트 → 시즌 준비
 - 여러 시점(시즌 준비, 시즌 중, 스토브리그 FA, 야인)에서 모든 메뉴·하위 메뉴·안쪽 탭을 차례로 연다
 - 선수 정보 창의 모든 탭, 사람 카드, 협상 창, 스페이스바 진행
 각 단계에서 페이지 오류(예외)·콘솔 오류·빈 화면을 모아 보고한다. 하나라도 있으면 실패(종료 코드 1).
 사용: node tools/check-ui.js [index.html 경로]   (playwright 필요: cd tools && npm i && npx playwright install chromium) */
const path=require('path');
const {startHtmlServer}=require('./lib/ui-server.cjs');
let chromium; try{ ({chromium}=require('playwright')); }catch(e){ console.error('playwright가 없습니다. cd tools && npm i && npx playwright install chromium'); process.exit(2); }
const SRC_FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
/* 숨은 오류: 빈 catch(e){}가 삼키는 예외를 드러내려고 점검용 사본을 만든다(원본은 그대로) */
const fs=require('fs'), os=require('os');
const FILE=(()=>{ if(process.env.HIDDEN==='0')return SRC_FILE; let h=fs.readFileSync(SRC_FILE,'utf8'); h=h.replace(/catch\((\w+)\)\{\s*\}/g,(m,v)=>`catch(${v}){window.__sw&&window.__sw(${v})}`);
  h=h.replace('<script','<script>window.__sw=function(e){ try{ console.error("[숨은 오류] "+(e&&e.message||e)+" @"+String(e&&e.stack||"").split("\\n")[1]); }catch(x){} };</script><script');
  const out=path.join(os.tmpdir(),'dsj-check-'+process.pid+'.html'); fs.writeFileSync(out,h); return out; })();
const QUICK=process.env.QUICK==='1';
if(process.env.UI_GAPS_ONLY==='1'){process.env.PHASE='after';process.env.STRICT='1';process.env.HTML=process.env.HTML||SRC_FILE;require('./lib/ui-gap-audit.cjs').runStandalone().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{if(FILE!==SRC_FILE)fs.rmSync(FILE,{force:true});});}
else (async()=>{ const serving=await startHtmlServer(FILE); let b; try{ b=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}); const W=+process.env.W||1366; const ctx=await b.newContext({viewport:{width:W,height:W<600?844:(+process.env.H||768)},isMobile:W<600,hasTouch:W<600}); const pg=await ctx.newPage();
  /* 일반 순회도 아래 간격 검사와 같이 로컬 게임에서만 진행한다. */
  await ctx.route(/^https?:/,r=>new URL(r.request().url()).origin===new URL(serving.url).origin?r.continue():r.abort());
  const probs=[]; let where='부팅'; const seen=new Set();
  const add=(k,msg)=>{ const key=k+'|'+msg.slice(0,160); if(seen.has(key))return; seen.add(key); probs.push(`[${k}] ${where}: ${msg.slice(0,300)}`); };
  pg.on('pageerror',e=>add('예외',e.message+(e.stack?' @'+(e.stack.split('\n')[1]||'').trim():'')));
  pg.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource|posthog|googletagmanager|fonts\.g/.test(m.text())&&!/^\[숨은 오류\] quota-sim @/.test(m.text()))add('콘솔 오류',m.text()); });
  pg.on('dialog',d=>{ add('대화상자',d.message()); d.dismiss().catch(()=>{}); });
  const appText=()=>pg.evaluate(()=>{ const a=document.getElementById('app'); return a?a.innerText.trim().length:0; });
  const blank=async min=>{ const n=await appText(); if(n<(min||20))add('빈 화면',`글자 ${n}개`); };
  const ev=(fn,arg)=>pg.evaluate(fn,arg).catch(e=>{ add('실행 실패',String(e.message||e)); });
  /* 1) 첫 화면 */
  await pg.goto(serving.url);await pg.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0); await pg.waitForTimeout(1200); where='첫 화면'; await blank(30);
  /* 문서 기본: 표준 모드(doctype)·문자셋·휴대폰 화면 폭(viewport). itch.io처럼 파일을 그대로 띄우는 곳에서 필요 */
  { const d=await ev(()=>({mode:document.compatMode,cs:document.characterSet,vp:!!document.querySelector('meta[name=viewport]'),w:document.documentElement.clientWidth}));
    if(d){ if(d.mode!=='CSS1Compat')add('문서','표준 모드가 아님(doctype 없음)'); if(!/utf-8/i.test(d.cs))add('문서','문자셋이 UTF-8이 아님: '+d.cs); if(!d.vp)add('문서','viewport 메타가 없어 휴대폰에서 PC 화면으로 보임'); if(W<600&&d.w>W+20)add('문서',`휴대폰 폭 ${W}인데 화면 폭이 ${d.w}`); } }
  /* 2) 새 게임: 실제 버튼으로 */
  where='구단 고르기'; try{ await pg.click('[data-a="tsGo"][data-v="mode"]',{timeout:60000}); await pg.waitForTimeout(300); await pg.click('[data-a="smode"][data-v="fd"]',{timeout:120000}); /* 시작 방식 화면에서 리그를 미리 만든다(수 초 동안 화면이 멈춤) */ await pg.waitForTimeout(300); await blank(); await pg.click('[data-a="fdPk"][data-v="5"]',{timeout:3000}); await pg.waitForTimeout(200); await pg.click('[data-a="start"]',{timeout:3000}); await pg.waitForTimeout(300);
    where='단장 소개'; await blank(); await pg.fill('#gp-name','점검단장'); await pg.click('[data-a="gpStart"]'); await pg.waitForFunction(()=>!UI.title,null,{timeout:300000}); /* 11-21: 리그는 Worker에서 만들고, 먼저 누른 시작은 다 만든 뒤 이어진다 */ await pg.waitForTimeout(600); }catch(e){ add('진행 실패',e.message); }
  /* itch 껍데기에서 옛 저장 옮겨 오기: 저장이 없을 때 itch 주소에서 온 저장만 받는다(다른 주소·이미 저장이 있으면 무시) */
  { where='옛 저장 옮겨 오기'; const r=await ev(()=>{ const keep={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); keep[k]=localStorage.getItem(k); } localStorage.clear();
      const BODY=packG(); /* 읽을 수 없는 본문은 옮기지 않으므로(검수 11-09zr #18) 실제 저장 본문으로 시험한다 */ const items={[META]:JSON.stringify({active:1,slots:{1:{tid:3,name:'점검',date:'x',y:2027,at:1}}}),[slotKey(1)]:BODY};
      const bad=ftMigrateAccept(new MessageEvent('message',{data:{type:'ft-migrate',items},origin:'https://evil.example.com',source:window}));
      const ok=ftMigrateAccept(new MessageEvent('message',{data:{type:'ft-migrate',items},origin:'https://html.itch.zone',source:window})); const got=localStorage.getItem(slotKey(1));
      const again=ftMigrateAccept(new MessageEvent('message',{data:{type:'ft-migrate',items:{[META]:items[META],[slotKey(1)]:packJ(JSON.stringify(Object.assign(JSON.parse(prepG()),{day:G.day+1})))}},origin:'https://html.itch.zone',source:window})); const after=localStorage.getItem(slotKey(1));
      localStorage.clear(); for(const k in keep)localStorage.setItem(k,keep[k]); return {bad,ok,got:got===BODY,again,after:after===BODY}; });
    if(r){ if(r.bad)add('옛 저장','itch가 아닌 주소에서 온 저장을 받아들임'); if(!r.ok||!r.got)add('옛 저장','itch에서 온 저장을 옮기지 못함'); if(r.again||!r.after)add('옛 저장','이미 저장이 있는데 덮어씀'); } }
  where='드래프트'; await ev(()=>{ DEMO.on=false; G.tut={done:true,step:99}; A.fdBegin(); }); await pg.waitForTimeout(400); await blank();
  /* 창단 드래프트 시작 버튼: 시작을 눌러야 지명이 되므로 크게 보여야 한다(작은 버튼이라 못 찾던 문제). 선수 정보 창에서도 시작할 수 있어야 한다 */
  { const r=await ev(()=>{ if(!G.fd||G.fd.open!==false)return null; const b=document.querySelector('.fd-gob'); const h=b?Math.round(b.getBoundingClientRect().height):0; const p=Object.values(G.players).find(q=>q.fdPool); A.player(p.id); const s=document.querySelector('#sheet [data-a="fdOpen"]'); closeSheets(); return {h,txt:b?b.innerText:'',sheet:!!s}; });
    if(r){ if(r.h<40)add('드래프트 시작',`시작 버튼이 작거나 없음(높이 ${r.h}px)`); if(!/시작/.test(r.txt))add('드래프트 시작','시작 버튼 문구에 "시작"이 없음'); if(!r.sheet)add('드래프트 시작','시작 전 선수 정보 창에 지명 대신 시작 안내 버튼이 없음'); } }
  /* wRC+: 창단 드래프트 타자 기록표와 선수 정보 창(시즌 기록·최근 3년)에도 보여야 한다 */
  { const r=await ev(()=>{ if(!G.fd)return null; const ov=[UI.fdG,UI.fdV]; UI.fdG='B'; UI.fdV='rec'; render(); const th=[...document.querySelectorAll('#app th')].map(x=>x.innerText.trim()); const fd=th.includes('wRC+');
      const p=Object.values(G.players).find(q=>q.fdPool&&!q.isP&&(q.hist||[]).some(h=>h.lvl==='1군'&&h.pa>=100)); let sh=null; if(p){ A.player(p.id); const t=document.querySelector('#sheet'); sh=!!t&&/wRC\+/.test(t.innerText); closeSheets(); }
      UI.fdV='sc'; render(); const prof=/우리 스카우트 성향/.test((document.querySelector('#app')||document.body).innerText); UI.fdV='dt'; render(); const xh=[...document.querySelectorAll('#app th')].some(x=>/기대 홈런/.test(x.innerText)); UI.fdV='rec'; render(); const y3b=!!document.querySelector('#app [data-a="fdY3"][data-v="1"]'); A.fdY3('1'); const y3on=UI.fdY3===true&&!!document.querySelector('#app [data-a="fdY3"][data-v="1"].on'); A.fdY3('0'); UI.fdFiltOpen=false; UI.fdG=ov[0]; UI.fdV=ov[1]; render(); return {fd,sh,prof,xh,y3b,y3on}; });
    if(r){ if(!r.fd)add('wRC+','창단 드래프트 타자 기록표에 wRC+ 열이 없음'); if(r.sh===false)add('wRC+','선수 정보 창에 wRC+가 없음'); if(!r.prof)add('스카우트 성향','창단 드래프트 스카우트 탭에 우리 스카우트 성향이 없음'); if(!r.xh)add('기대 홈런','창단 드래프트 데이터팀 탭에 기대 홈런 열이 없음'); if(!r.y3b||!r.y3on)add('최근 3년','창단 드래프트 성적 탭의 최근 3년 전환이 없거나 안 됨'); } }
  /* 장래성(3년 뒤 예상)은 스카우트 탭에만, 성적 탭에는 없다. 선수 정보에도 보인다 */
  { const r=await ev(()=>{ if(!G.fd)return null; const ov=UI.fdV; const has=v=>{ UI.fdV=v; render(); return [...document.querySelectorAll('#app th')].some(x=>/장래성/.test(x.textContent)); }; const a=has('rec'), b=has('sc'); UI.fdV=ov; render();
      const p=Object.values(G.players).find(q=>q.fdPool&&q.age<=23); let sh=null; if(p){ A.player(p.id); sh=/장래성/.test((document.querySelector('#sheet')||{}).textContent||''); closeSheets(); } return {a,b,sh}; });
    if(r){ if(r.a)add('장래성','창단 드래프트 성적 탭에 장래성 열이 있음(스카우트 탭에만)'); if(!r.b)add('장래성','창단 드래프트 스카우트 탭에 장래성 열이 없음'); if(r.sh===false)add('장래성','창단 드래프트 선수 정보에 장래성이 없음'); } }
  /* 포지션 칩 '급함': 이미 우리 선수로 채운 자리에는 붙지 않는다(3루를 채웠는데 급함으로 뜨던 문제) */
  { const r=await ev(()=>{ if(!G.fd)return null; const okU=typeof fdUrgent==='function'&&fdUrgent({exp:3},false)&&!fdUrgent({exp:3},true); const d=document.createElement('div'); d.innerHTML=fdPosBoardH('B','all')+fdPosBoardH('P','all'); return {okU,bad:[...d.querySelectorAll('.fpc.ok')].filter(x=>/급함/.test(x.textContent)).length}; });
    if(r&&(!r.okU||r.bad))add('드래프트 급함','채운 포지션에도 급함 표시: '+JSON.stringify(r)); }
  /* 비교 후보 추천 카드는 뺐다(1라운드부터 엉뚱한 선수를 추천해 표 자리만 차지) */
  { const r=await ev(()=>!!G.fd&&typeof fdSuggestCard==='function'); if(r)add('드래프트 후보','뺀 비교 후보 카드가 남아 있음'); }
  /* 지명 직후 카드: 실제 툴 숫자의 색이 그 툴 등급 글자의 색과 같아야 한다(스카우트 등급과 같은 기준·같은 색) */
  { const r=await ev(()=>{ if(!G.fd)return null; const p=Object.values(G.players).find(q=>q.fdPool&&!q.isP); if(!p)return null; const t0=p.team; p.team=G.user; UI.rev={pid:p.id,rd:1,no:1,n:1,open:true}; render();
      const C={S:'r75',A:'r65',B:'r55',C:'r50',D:'r45',E:'r35',F:'r20'}; const box=document.querySelector('.fde-rv .fde-ts:not(.fde-old)'); const bad=[];
      if(box)for(const sp of box.querySelectorAll('.fde-t')){ const em=sp.querySelector('em'), b=sp.querySelector('b'); const L=(em&&em.innerText||'').trim()[0]; if(!C[L])continue; if(!(b.getAttribute('style')||'').includes('--'+C[L]))bad.push(sp.querySelector('i').innerText+' '+L+' '+b.getAttribute('style')); }
      UI.rev=null; p.team=t0; render(); return {has:!!box,bad}; });
    if(r){ if(!r.has)add('지명 카드','실제 능력 툴 칸이 없음'); if(r.bad.length)add('지명 카드','실제 툴 숫자 색이 등급 색과 다름: '+r.bad.join(', ')); } }
  /* 시작을 누르면 다른 구단 지명이 저절로 흘러가야 한다(멈춰 있으면 '진행'을 눌러야 했던 문제) */
  { const first=await ev(()=>{ if(!G.fd||G.fd.open!==false)return null; const pk=G.fd.picks[0]; A.fdOpen(); return pk&&pk.tid!==G.user; }); if(first){ await pg.waitForTimeout(1500); const r=await ev(()=>({on:!!(UI.dl&&UI.dl.on),cur:G.fd.cur})); if(!r.on&&!r.cur)add('드래프트 진행','시작했는데 다른 구단 지명이 흐르지 않음'); await ev(()=>{ try{ dliveStop(); }catch(e){} }); } }
  /* 휴대폰: 위에 고정된 드래프트 상황판이 화면을 너무 많이 차지하지 않는지(우리 차례 기준) */
  if(W<600){ await ev(()=>{ try{ fdAdvance(false); }catch(e){} const F=G.fd; let g=0; while(F.picks[F.cur]&&F.picks[F.cur].tid!==G.user&&g++<60)fdStep(); render(); }); await pg.waitForTimeout(300);
    const hdr=await ev(()=>{ const h=document.querySelector('.dtop'); return h?Math.round(h.getBoundingClientRect().height):0; }); if(hdr>260)add('휴대폰 배치',`드래프트 상단 고정 영역 ${hdr}px(844px 화면의 ${Math.round(hdr/8.44)}%)`); }
  await ev(()=>{ try{ fdAdvance(false); }catch(e){} for(let i=0;i<3;i++){ const r=fdUserRec&&fdUserRec(1)[0]; if(r)A.fdPick(r.id); } });
  await ev(()=>{ let g=0; while(G.fd&&!G.fd.done&&g++<500)fdAdvance(true); if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3); G.medSet=true; for(const id of [...(G.fmarket||[])]){ const p=G.players[id]; try{ if(p&&!foreignCheck(G.user,p))signForeign(G.user,id); }catch(e){} } closeSheets(); render(); });
  /* 시간 흘리기: 결정은 기본안, 인터뷰는 첫 답, 제안은 거절 */
  const sim=(cond,max)=>ev(([cond,max])=>{ const C=new Function('return '+cond); let n=0; while(n++<max&&!C()){ G.live=null; G.res=null; G.stops=[]; for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; } if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){} if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){} (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); if(G.contract&&!G.contract.done&&G.day>=KD(12,10))try{ confirmContracts(); }catch(x){} for(const j of (G.jobs||[]))if(!j.done)try{ jobAnswer(j.tid,false,true); }catch(x){} try{ advance('day',{skipMatchStop:true}); }catch(e){ console.error('advance '+e.message); G.day++; } } G.live=null; G.res=null; G.stops=[]; closeSheets(); render(); return dstr(G.day); },[cond,max]);
  /* 모든 화면 순회 */
  const crawl=async label=>{ const list=(await ev(()=>{ const L=[]; for(const [k] of NAV){ L.push(k); for(const [s] of (SUBS[k]||[]))L.push(k+':'+s); } L.push('cfg:set','cfg:auth','me','inbox'); return [...new Set(L)]; }))||[];
    for(const t of list){ where=`${label} · ${t}`; await ev(t=>{ closeSheets(); UI.cfm=null; if(t.includes(':'))A.go(t); else A.tab(t); },t); await pg.waitForTimeout(60); await blank();
      /* 안쪽 탭과 분류 버튼 */
      const tabs=(await ev(()=>[...document.querySelectorAll('#app [data-a="itab"],#app [data-a="mf"],#app [data-a="nseg"],#app [data-a="fbf"]')].map(x=>[x.dataset.a,x.dataset.v]).slice(0,24)))||[];
      for(const [a,v] of tabs){ where=`${label} · ${t} · ${a}=${v}`; await ev(([a,v])=>{ try{ A[a](v); }catch(e){ console.error(a+' '+e.message); } },[a,v]); await pg.waitForTimeout(30); await blank(); } } };
  const sheets=async label=>{ where=`${label} · 선수 정보`; const tabs=await ev(()=>{ const p=playersOf(G.user)[0]; A.player(p.id); return [...document.querySelectorAll('#sheet [data-a="ptab"]')].map(x=>x.dataset.v); });
    for(const v of (tabs||[])){ where=`${label} · 선수 정보 · ${v}`; await ev(v=>A.ptab(v),v); await pg.waitForTimeout(40); }
    where=`${label} · 전체 화면 선수 프로필`;
    await ev(()=>{const p=playersOf(G.user).find(p=>!p.isP&&!p.prospect);if(!p)throw new Error('프로필 대상 없음');A.player(p.id);A.ptab('abil');});
    { const r=await ev(()=>{const sh=document.querySelector('#sheet .sheet'),box=sh.getBoundingClientRect(),groups=[...sh.querySelectorAll('.pf-attribute-group')],core=[...sh.querySelectorAll('.pf-core-cell strong')].map(x=>+x.textContent),p=G.players[UI.sheet];return {width:box.width,left:box.left,w:document.querySelector('#sheet').clientWidth,hostLeft:document.querySelector('#sheet').getBoundingClientRect().left,board:!!sh.querySelector('.pf-overview'),groups:groups.length,core:core.join(',')===['con','pow','eye','spd','def','vit'].map(k=>dv(p.r[k])).join(','),overflow:sh.scrollWidth>sh.clientWidth+2,last:groups.length?Math.max(...groups.map(g=>g.getBoundingClientRect().bottom)):Infinity,h:innerHeight,season:!!sh.querySelector('.pf-season')};});if(r&&(Math.abs(r.width-r.w)>2||Math.abs(r.left-r.hostLeft)>2||!r.board||r.groups<4||!r.core||r.overflow||!r.season||(W>=1280&&r.last>r.h-12)))add('전체 화면 프로필','화면 폭·핵심 능력·첫 화면 배치 실패 '+JSON.stringify(r)); }
    { const previous=await ev(()=>UI.tab); await pg.keyboard.press('Escape'); const closed=await ev(()=>({n:document.querySelectorAll('#sheet .pf-screen').length,tab:UI.tab})); if(closed&&(closed.n||closed.tab!==previous))add('프로필 닫기','Escape 후 선수 창 또는 기존 탭 복원 실패'); }
    where=`${label} · 선수 분석`;
    await ev(()=>{ const p=playersOf(G.user).find(p=>!p.isP&&!p.prospect); if(!p)throw new Error('분석 대상 타자 없음'); A.player(p.id); UI.analysisY=G.year; A.ptab('analysis'); });
    { const r=await ev(()=>{ const root=document.querySelector('#sheet'); return {cards:root.querySelectorAll('.an-grid>.card').length,sel:!!root.querySelector('[data-k="analysisY"]'),bad:/NaN|Infinity/.test(root.innerText)}; }); if(r&&(r.cards!==4||!r.sel||r.bad))add('선수 분석','4개 분석 카드·시즌 선택·유효 숫자 검사 실패: '+JSON.stringify(r)); }
    // 72b605d00: '투구 코스는 경기에서 기록하지 않아' → season-level storage, after pitch-by-pitch simulation.
    { const visible=await ev(()=>{
        const p=[...document.querySelectorAll('#sheet .an-grid p')].find(p=>p.textContent.includes('투구별 좌표를 보관하지 않아 코스별 타율은 표시하지 않습니다'));
        return !!p&&p.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&p.getBoundingClientRect().height>0;
      });
      if(!visible)add('선수 분석','실제 기록의 범위 설명이 기본 화면에서 숨겨짐');
    }
    { const years=await ev(()=>[...document.querySelectorAll('#sheet [data-k="analysisY"]')].map(o=>o.dataset.v)); if(years&&years.length>1){ const y=years[years.length-1]; await pg.click(`#sheet [data-k="analysisY"][data-v="${y}"]`); await pg.waitForTimeout(120); const text=await pg.locator('#sheet .an-grid h3').first().innerText(); if(!text.includes(y))add('선수 분석','실제 시즌 선택이 화면에 반영되지 않음'); } }
    where=`${label} · 투수 능력과 구종`;
    await ev(()=>{ const p=playersOf(G.user).find(p=>p.isP); if(!p)throw new Error('투수 준비 실패'); A.player(p.id); A.ptab('abil'); });
    { const r=await ev(()=>{const p=G.players[UI.sheet],s=document.querySelector('#sheet');return {state:!!s.querySelector('.pr-readout'),pitches:s.querySelectorAll('.pr-pitch').length,expected:arsenalAll(p,p.r.stf).length,velocity:(s.querySelector('.pf-pitch-head')||s.querySelector('.pr-velo'))?.innerText.includes(String(veloSim(p))),core:[...s.querySelectorAll('.pr-tool strong')].map(x=>+x.textContent).join(',')===(p.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit']).map(k=>dv(p.r[k])).join(','),fake:/회전축[^가-힣]*[0-9]|팔 각도[^가-힣]*[0-9]/.test(s.querySelector('.pr-pitches')?.innerText||'')};}); if(r&&(!r.state||!r.core||r.pitches!==r.expected||!r.velocity||r.fake))add('투수 정보','실제 데이터 연결 실패 '+JSON.stringify(r)); }
    { const bad=await ev(()=>{ const bad=[]; for(const pos of ['P','SS']){const box=document.createElement('div');box.innerHTML=fposList(G.user,pos);for(const row of box.querySelectorAll('.fpl-r')){const p=G.players[+row.dataset.v],txt=row.textContent;if(pos==='P'){const m=txt.match(/체력\s+(\d+)/);if(!m||+m[1]!==dv(p.r.sta))bad.push(p.name+' 체력');}else{const m=(row.querySelector('.fpl-r2 .small.muted')?.textContent||'').match(/수비\s+(\d+)/);if(m&&+m[1]!==dv(defAt(p,pos)))bad.push(p.name+' 수비');}}}return bad; }); if(bad&&bad.length)add('목록 능력 척도',bad.slice(0,4).join(', ')); }
    await ev(()=>{ const p=Object.values(G.players).find(q=>q.team!=null&&q.team!==G.user); if(p)A.player(p.id); }); where=`${label} · 다른 구단 선수`; await pg.waitForTimeout(60);
    for(const k of ['mgr','own','ceo','fan','press']){ where=`${label} · 사람 카드 ${k}`; await ev(k=>{ closeSheets(); A.person(k); },k); await pg.waitForTimeout(40); }
    where=`${label} · 기자 카드`; await ev(()=>{ closeSheets(); const r=pressInit()[0]; if(r)A.person('rep:'+r.id); }); await pg.waitForTimeout(40);
    await ev(()=>closeSheets()); };
  const space=async(label,n)=>{ for(let i=0;i<n;i++){ where=`${label} · 스페이스바 ${i+1}`; await ev(()=>{ G.live=null; G.res=null; closeSheets(); if(UI.tab!=='inbox')A.tab('inbox'); }); await pg.keyboard.press('Space'); await pg.waitForTimeout(250); await ev(()=>{ if(UI.cfm)UI.cfm=null; }); } };
  /* 막 누르기: 화면마다 보이는 버튼 몇 개를 무작위로 눌러 본다(되돌릴 수 없는 버튼은 뺀다). 시드 고정이라 같은 결과가 다시 나온다 */
  const NO=new Set(['newgame','askNew','toTitle','resignGo','resignAsk','slotDel','slotNew','slotOver','impFile','expFile','retireGM','fireMgr','confirmFire','delete','readAll','hireMgr','tsGo','tsCont','gpStart','closeSheet','fdAutoN','calOpen',
    'ulQuit','ulSvDel','clDel','admLdDel','ldaDel','ldaDkDel','rhaDel']);
  let seed=+process.env.MSEED||12345, clicks=0; const rnd=()=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; };
  const monkey=async(label,per)=>{ const list=(await ev(()=>{ const L=[]; for(const [k] of NAV){ for(const [s] of (SUBS[k]||[]))L.push(k+':'+s); } return L; }))||[];
    for(const t of list){ for(let i=0;i<per;i++){ await ev(t=>{ closeSheets(); UI.cfm=null; A.go(t); },t);
        const r=rnd(); where=`${label} · ${t} · 누름`; const hit=await ev(([NO,r])=>{ const L=[...document.querySelectorAll('#app [data-a]')].filter(x=>!x.disabled&&x.offsetParent!==null&&!NO.includes(x.dataset.a)&&typeof A[x.dataset.a]==='function'); if(!L.length)return null; const x=L[Math.floor(r*L.length)]; const info=[x.dataset.a,x.dataset.v||'']; if(x.click)x.click(); else x.dispatchEvent(new MouseEvent('click',{bubbles:true})); return info; },[[...NO],r]);
        if(!hit)break; clicks++; where=`${label} · ${t} · 누름 ${hit[0]}(${hit[1]})`; await pg.waitForTimeout(40); await ev(()=>{
          UI.cfm=null;
          // A random scout edit stages a draft. Undo it before navigating. check-cash-scout-1213 covers the confirmation dialog.
          if(scDraftCurrent()){ A.scDraftUndo(); if(scDraftCurrent())throw Error('스카우트 미확정 변경 취소 실패'); }
        }); await blank(5); } } await ev(()=>{ closeSheets(); UI.cfm=null; render(); }); };
  /* 계약 협상 결과가 눈에 보이는지: 선수단 화면에서 연 다년계약 협상. 거절은 결과 줄(.ng-res)과 다음 제안 가능일, 합의는 계약 창이 닫히고 선수명과 조건을 알림으로 보여 준다 */
  const negResult=async label=>{ where=`${label} · 다년계약 결과`;
    const r=await ev(()=>{ const out={}; closeSheets(); A.tab('roster'); const L=playersOf(G.user).filter(p=>canExtend(p)).sort((a,b)=>ovr(b)-ovr(a)); if(L.length<2)return {skip:true};
      const a=L[0], b=L[1]; G.agRel=G.agRel||{};
      A.player(a.id); A.ngtOpen('ext:'+a.id); UI.ngt.T.annual=MIN_SAL; UI.ngt.T.bonus=0; UI.ngt.T.opt=0; renderSheet(); A.ngtSubmit();
      out.first=(document.querySelector('#sheet .ng-res')||{}).innerText||''; /* 계약 1단계: 한 주 한 번 대신 성향별 라운드 한도. 한도를 넘기면 에이전트가 접고 다시 받는 날을 알린다 */
      for(let i=0;i<6&&!a.extNg?.fold;i++){ UI.ngt.T.annual=MIN_SAL; renderSheet(); A.ngtSubmit(); }
      const res=document.querySelector('#sheet .ng-res'); out.noRes=res?res.innerText:''; const sb=document.querySelector('#sheet [data-a="ngtSubmit"]'); out.noBtn=sb?(sb.disabled?'off':'on'):'none';
      out.again=out.noRes;
      closeSheets(); A.player(b.id); A.ngtOpen('ext:'+b.id); const d=ngtExtDem(b,UI.ngt.T.years); UI.ngt.T.annual=round5(d*1.5); UI.ngt.T.bonus=0; UI.ngt.T.opt=0; renderSheet(); A.ngtSubmit();
      if(UI.ngt&&b.extCounter){ A.ngtCounter(); }
      out.done=!!b.extNext||(b.ext&&b.faC);
      const notice=document.querySelector('#toast.on[role="status"]');
      const years=b.extNext?.years??b.yrs;
      const text=notice?.innerText||'';
      out.notice=!!notice&&notice.getClientRects().length>0&&text.includes('다년계약 합의')&&text.includes(b.name)&&text.includes(years+'년');
      out.closed=!document.querySelector('#sheet .sheet.ngt');
      out.log=(b.extLast||{}).st||''; out.why=[(b.extLast||{}).t||'',b.agId,a.agId,!!b.extCounter,(document.querySelector('#sheet .ng-res')||{}).innerText||''].join(' | '); return out; });
    if(!r||r.skip)return;
    if(!/거절|안 됩니다|시장/.test(r.first))add('협상 결과','낮은 다년계약 제안 뒤 결과 줄이 없음: '+JSON.stringify(r.first));
    if(!/접었|\d+\/\d+/.test(r.noRes))add('협상 결과','라운드 한도 뒤 다시 제안할 수 있는 날이 안 보임: '+JSON.stringify(r.noRes));
    if(r.noBtn==='on')add('협상 결과','에이전트가 협상을 접었는데 제안하기 버튼이 그대로 켜져 있음');
    if(!r.done)add('협상 결과','요구의 1.5배 제안에도 합의되지 않음(시나리오 준비 실패): '+r.why);
    else{
      if(!r.notice)add('협상 결과','다년계약 합의 알림에 선수명과 계약 기간이 안 보임');
      if(!r.closed)add('협상 결과','다년계약 합의 뒤 계약 창이 닫히지 않음');
    }
    await ev(()=>{ UI.stamp=null; closeSheets(); render(); }); };
  /* 경기 결과 정리 창: '다음 일까지'로 경기를 넘기면 결과 창이 떠야 하고, 박스스코어를 닫으면 결과 창으로 돌아오고, 스페이스바로 닫힌다 */
  /* 기록 순위: 홈런·타점 같은 누적 기록으로 정렬하면 규정 타석을 못 채운 선수도 나와야 한다(20홈런 80타점인데 안 보이던 문제). 타율·OPS 같은 비율 기록은 규정 기준 이상만 */
  /* 팬 게시판: 정규시즌이 끝나고 가을야구를 하는 동안 정규시즌 연패·순위 글이 계속 올라오지 않고, 시리즈 결과(업셋·탈락) 글이 올라와야 한다 */
  const psFanCheck=async()=>{ where='팬 게시판 · 가을야구'; const r=await ev(()=>{ const keep={day:G.day,ps:G.ps}; const oS=window.streakOf; try{
      window.streakOf=()=>'5연패'; G.day=G.cal.end+6; const st=standingsNow().map(x=>x.tid).filter(t=>t!==G.user); const seeds=[st[0],st[1],st[2],st[3],G.user];
      G.ps={seeds,order:[],res:{wc:[G.user,st[3],2,0],spo:[st[2],G.user,3,1]},resD:{wc:G.day-4,spo:G.day-1},round:'po',done:false,cur:null};
      const T=fanThreads(); return {streak:T.filter(t=>/^st/.test(t.id)).map(t=>t.title),rank:T.filter(t=>/^rk/.test(t.id)).map(t=>t.title),ps:T.filter(t=>/^ps/.test(t.id)).map(t=>t.title)};
    } finally { window.streakOf=oS; G.day=keep.day; G.ps=keep.ps; } });
    if(r){ if(r.streak.length)add('팬 게시판','가을야구 중에도 정규시즌 연승·연패 글이 올라옴: '+r.streak.join(' / ')); if(r.rank.length)add('팬 게시판','정규시즌이 끝났는데 순위 글이 올라옴: '+r.rank.join(' / '));
      if(!r.ps.some(t=>/업셋/.test(t)))add('팬 게시판','와일드카드 업셋 글이 없음'); if(!r.ps.some(t=>/탈락/.test(t)))add('팬 게시판','준플레이오프 탈락 글이 없음'); } };
  /* 되돌릴 수 없는 단장 결정: 재계약 거절은 결재로 한 번 더 묻는다(버튼이 밀려 잘못 눌러 사임하던 문제). 야인이어도 게임 설정(저장·불러오기)은 열려야 한다 */
  const gmCheck=async()=>{ where='단장 재계약·야인 설정'; const r=await ev(()=>{ const id='t_gm'; (G.evs=G.evs||[]).push({id,k:'gmRenew',t:'재계약 제안',b:'',opts:[{l:'수락',fx:''},{l:'연봉 인상 요구(+15%)',fx:''},{l:'재계약 거절',fx:''}],d:G.day,exp:G.day+14,def:0,done:false});
      const u0=G.unemp; UI.cfm=null; A.evPick(id+':2'); const asked=!!UI.cfm&&!G.unemp; UI.cfm=null; G.evs=G.evs.filter(e=>e.id!==id);
      const keep={u:G.unemp,tab:UI.tab}; G.unemp={since:G.day}; UI.tab='cfg'; render(); const txt=(document.querySelector('#app')||document.body).innerText; const set=/저장 슬롯/.test(txt)&&/내보내기/.test(txt); G.unemp=keep.u; UI.tab=keep.tab; render(); return {asked,set,u0:!!u0}; });
    if(r){ if(!r.asked)add('재계약','재계약 거절을 한 번 더 묻지 않고 바로 처리함'); if(!r.set)add('야인 설정','야인일 때 게임 설정(저장·불러오기)이 안 열림'); } };
  /* 패치 노트: 안 본 업데이트가 있으면 게임 화면에서 한 번 띄우고, 확인하면 다시 뜨지 않는다. 게임 설정에서 다시 볼 수 있다 */
  const patchCheck=async()=>{ where='패치 노트'; const r=await ev(()=>{ if(typeof PATCH==='undefined')return {none:true}; const k='fronttime-patch-seen'; const keep=localStorage.getItem(k); localStorage.setItem(k,PATCH[Math.min(6,PATCH.length-1)].id); UI.patchTest=true; UI.patchClosed=false; UI.tab='home'; render();
      const pop=!!document.querySelector('.pn-w'); const box=document.querySelector('.rv.pn'); if(box)box.style.animation='none'; const _x=0, foot=document.querySelector('.pn-foot'), body=document.querySelector('.pn-body'); const vw=innerWidth, vh=innerHeight;
      const lay=!!(box&&foot&&body&&document.querySelector('.pn-top')&&document.querySelector('.pn-h')); const bw=box?box.getBoundingClientRect().width:0; const wide=vw<700||bw>=Math.min(820,vw*.9); const fb=foot?foot.getBoundingClientRect():null; const footIn=!!fb&&fb.bottom<=vh+1&&fb.top>=0; const scroll=!!body&&/auto|scroll/.test(getComputedStyle(body).overflowY); const fold=document.querySelectorAll('.pn-body details').length>0||patchUnseen().length<=3; A.patchOk(); const gone=!document.querySelector('.pn-w'); const stored=JSON.parse(localStorage.getItem(k)||'null'); const seen=Array.isArray(stored)&&PATCH.every(({id})=>stored.includes(id)); UI.patchClosed=false; render(); const again=!!document.querySelector('.pn-w');
      UI.tab='cfg'; UI.sub=Object.assign({},UI.sub||{},{cfg:'info'}); /* 패치 노트는 설정 › 정보(사용자 11-17) */ render(); const cfg=/패치 노트/.test((document.querySelector('#app')||document.body).innerText); UI.patchTest=false; UI.tab='home'; if(keep!=null)localStorage.setItem(k,keep); else localStorage.removeItem(k); render(); return {pop,gone,seen,again,cfg,lay,wide,footIn,scroll,fold,bw:Math.round(bw)}; });
    if(r){ if(r.none)add('패치 노트','패치 노트가 없음'); else { if(!r.pop)add('패치 노트','안 본 업데이트가 있는데 띄우지 않음'); if(!r.gone||!r.seen)add('패치 노트','확인해도 닫히지 않거나 기록되지 않음'); if(r.again)add('패치 노트','확인한 뒤에도 다시 뜸'); if(!r.cfg)add('패치 노트','게임 설정에 패치 노트가 없음'); if(r.pop){ if(!r.lay)add('패치 노트','제목줄·본문·확인 영역 구분이 없음'); if(!r.wide)add('패치 노트','PC에서 창이 좁게 열림(폭 '+r.bw+')'); if(!r.footIn)add('패치 노트','확인 버튼이 화면 밖으로 밀림'); if(!r.scroll)add('패치 노트','본문만 스크롤되지 않음'); if(!r.fold)add('패치 노트','오래된 업데이트를 접지 않음'); } } } };
  /* 국가대표 탭: 상비군(지금 뽑는다면) 명단, 최종 명단이 나오면 우리 선수 옆에 차출 거부 버튼 */
  const ntCheck=async()=>{ where='국가대표'; const r=await ev(()=>{ if(typeof ntView==='undefined')return {none:true}; const keep={nt:G.nt,tab:UI.tab,l:UI.lseg}; UI.tab='league'; UI.lseg='nt'; render(); const txt=(document.querySelector('#app')||document.body).innerText; const proj=/상비군|예비 명단|최종 명단/.test(txt)&&document.querySelectorAll('#app table tr').length>20;
      const S=ntSquad('ag'); const ids=S.map(x=>x.id); const mine=domestic(G.user).find(p=>!ids.includes(p.id)); if(mine)ids[0]=mine.id; G.nt={k:'ag',y:G.year,ids,wild:[],ref:[],res:null}; const d0=G.day; G.day=Math.min(G.day,KD(9,1)); render(); const btn=!!document.querySelector('[data-a="ntRefuse"]'); G.day=d0; G.nt=keep.nt; UI.tab=keep.tab; UI.lseg=keep.l; render(); return {proj,btn}; });
    if(r){ if(r.none)add('국가대표','국가대표 화면이 없음'); else { if(!r.proj)add('국가대표','상비군 명단이 안 보임'); if(!r.btn)add('국가대표','최종 명단의 우리 선수에게 차출 거부 버튼이 없음'); } } };
  const recCheck=async label=>{ where=`${label} · 기록 순위`;
    const r=await ev(()=>{ closeSheets(); const y=G.year; const B=playerRows(y).filter(x=>!x.p.isP&&x.h.hr>0&&!isQual(x,y)).sort((a,b)=>b.h.hr-a.h.hr); const p=B.find(x=>x.h.rbi>0); if(!p)throw new Error('규정 미달 홈런·타점 선수 준비 실패');
      const old=UI.stx; UI.stx={y,lvl:'1군',team:'all',qual:false}; UI.lrec='bat';
      const has=()=>!!document.querySelector(`#app .stx-table [data-a="player"][data-v="${p.p.id}"]`);
      try{ A.go('league:rec'); A.stxSort('hr'); const hr=has(); A.stxSort('rbi'); const rbi=has();
        A.stxSort('ops'); const unfiltered=has(); A.stxQual(); const ops=has();
        return {name:p.p.name,hr,rbi,unfiltered,ops};
      }finally{ UI.stx=old; } });
    if(!r)return; if(!r.hr||!r.rbi)add('기록 순위',`규정 타석 미달 ${r.name}이(가) 홈런${r.hr?'':'·'}${r.rbi?'':'타점'} 정렬에 안 나옴`); if(!r.unfiltered)add('기록 순위','규정 필터를 켜기 전 OPS 표에 비교 대상이 없음'); if(r.ops)add('기록 순위',`규정 타석 미달 ${r.name}이(가) OPS 정렬(규정 이상)에 나옴`); };
  /* 신인 드래프트(드래프트 시즌): 홈 타일과 드래프트 화면에 남은 날과 우리 1라운드 순위(지난 시즌 역순)가 보여야 한다. 드래프트 화면이 현재 순위로 계산하던 문제 */
  const draftCheck=async label=>{ where=`${label} · 신인 드래프트 안내`;
    const r=await ev(()=>{ if(!(G.day>=KD(3,1)&&G.day<G.cal.draft)||G.unemp)return null; const h=[...G.history].reverse().find(x=>x.y<G.year); const F=G.dr1F&&G.dr1F.y===G.year&&Array.isArray(G.dr1F.ord)?G.dr1F.ord:null; const n=F?G.teams.length-F.indexOf(G.user):[...h.order].reverse().findIndex(o=>o.tid===G.user)+1; /* 11-21: 예전엔 지난 시즌 순위의 역순만. 창단 게임 첫 시즌은 창단 지명 순번의 역순(창단 k순위 → 신인 n+1-k순위) */
      closeSheets(); A.tab('home'); const tl=[...document.querySelectorAll('#app .dtl')].map(x=>x.innerText).find(t=>t.includes('신인 드래프트'))||'';
      UI.it=Object.assign(UI.it||{},{dr:'now'}); A.go('transfer:draft'); const hd=(document.querySelector('#app .dhead')||{}).innerText||''; return {n,tl,hd}; });
    if(!r)return; if(r.tl&&!r.tl.includes('1라운드 '+r.n+'순위'))add('신인 드래프트',`홈 타일에 '1라운드 ${r.n}순위' 없음: ${r.tl.replace(/\n/g,' ')}`); /* PC 홈(구단 현황)에는 타일이 없다(11-06 개편): 타일이 있을 때만 본다 */if(!r.hd.includes('1라운드 '+r.n+'순위'))add('신인 드래프트',`드래프트 화면에 '1라운드 ${r.n}순위' 없음`); };
  /* FA 예정자: 시즌 중 FA 시장 화면에서 다른 구단의 올 시즌 뒤 FA 예정자를 미리 볼 수 있어야 한다(자금 준비) */
  const faUpCheck=async label=>{ where=`${label} · FA 예정자`; const r=await ev(()=>{ closeSheets(); A.go('transfer:fa'); const sec=[...document.querySelectorAll('#app section')].find(x=>x.innerText.includes('올 시즌 뒤 FA 예정자')); return sec?sec.querySelectorAll('.fur').length:-1; });
    if(r===-1)add('FA 예정자','FA 시장 화면에 올 시즌 뒤 FA 예정자 목록이 없음'); else if(r===0)add('FA 예정자','FA 예정자 목록이 비어 있음'); };
  const wkCheck=async label=>{ where=`${label} · 경기 결과 창`;
    const r=await ev(async()=>{ const day0=G.day; G.live=null; G.res=null; G.stops=[]; (G.evs||[]).forEach(e=>{ if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; } }); G.mail.forEach(m=>m.read=true); closeSheets(); A.adv('event'); while(UI.advRun)await new Promise(resolve=>setTimeout(resolve,10));
      const n=G.day>day0&&G.dig&&G.dig.games?G.dig.games.length:0; const rows=document.querySelectorAll('#sheet .wkres .wk-g').length; return {n,rows,res:!!G.res}; });
    if(!r||r.res||!r.n)return; if(r.rows!==r.n)add('경기 결과',`경기 ${r.n}개를 넘겼는데 결과 창 경기 ${r.rows}개`);
    await ev(()=>{ const b=document.querySelector('#sheet .wk-g [data-a="openGame"]'); if(b)b.click(); }); await pg.waitForTimeout(80); await pg.keyboard.press('Escape'); await pg.waitForTimeout(80);
    if(!(await ev(()=>!!document.querySelector('#sheet .wkres'))))add('경기 결과','박스스코어를 닫으면 결과 창으로 돌아오지 않음');
    await pg.keyboard.press(' '); await pg.waitForTimeout(120); if(await ev(()=>!!document.querySelector('#sheet .wkres')))add('경기 결과','스페이스바로 결과 창이 닫히지 않음'); };
  /* 넓은 모니터(1920px): 본문이 가운데 좁은 폭(1180px)에 갇혀 태블릿처럼 보이면 안 된다(itch 전체화면에서 발견) */
  if(W>=1000){ where='넓은 모니터'; await pg.setViewportSize({width:1920,height:1080}); await ev(()=>{ closeSheets(); A.tab('home'); }); await pg.waitForTimeout(150);
    const ww=await ev(()=>{ const w=document.querySelector('main.content'); return w?Math.round(w.getBoundingClientRect().width):0; }); if(ww&&ww<1500)add('넓은 모니터',`1920px 화면에서 본문 폭 ${ww}px(1500px 이상이어야 함)`);
    await pg.setViewportSize({width:W,height:+process.env.H||768}); await pg.waitForTimeout(100); }
  /* 1군 홈구장 그림: 관중석의 방사선(통로선)이 관중석 밖(하늘·화면 위)으로 튀어나오면 안 된다(itch 플레이 스크린샷) */
  { where='홈구장 그림'; const r=await ev(()=>{ closeSheets(); UI.cmap='home'; A.go('staff:train'); const svg=document.querySelector('svg.campus'); if(!svg)return null;
      const st=[...svg.querySelectorAll('path')].find(e=>e.getAttribute('fill')==='#5d6670'); const L=[...svg.querySelectorAll('path')].filter(e=>e.getAttribute('stroke')==='#4c545c'); if(!st||!L.length)return {n:0};
      let bad=0; for(const e of L){ const n=e.getTotalLength(); const a=e.getPointAtLength(0), b=e.getPointAtLength(n*.97); const pt=svg.createSVGPoint(); pt.x=b.x; pt.y=b.y; if(!st.isPointInFill(pt))bad++; } return {n:L.length,bad}; });
    if(r&&r.n&&r.bad)add('홈구장 그림',`관중석 방사선 ${r.n}개 중 ${r.bad}개가 관중석 밖으로 나감`); }
  /* 구단 이름 바꾸기(설정): 입력하고 저장하면 화면 이름이 바뀌고, 기본 이름으로 되돌릴 수 있다 */
  { where='구단 이름 바꾸기'; const r=await ev(()=>{ closeSheets(); UI.it=Object.assign(UI.it||{},{setg:'team'}); A.go('cfg:set'); const c=document.querySelector('input[data-tn="0"][data-k="nick"]'); if(!c)return {no:1}; c.value='점검트윈스'; A.tnSave(); const a=tshort(0); const shown=document.body.innerText.includes('점검트윈스'); A.tnReset(); return {a,shown,b:tshort(0)}; });
    if(!r||r.no)add('구단 이름','설정에 구단 이름 바꾸기가 없음'); else { if(!/점검트윈스/.test(r.a))add('구단 이름','저장해도 이름이 안 바뀜: '+r.a); if(/점검트윈스/.test(r.b))add('구단 이름','기본 이름으로 안 돌아옴'); } }
  /* 백업 권유: itch처럼 다른 사이트 안에서 실행 중이면 게임 날짜 60일마다 상단에 백업 권유가 뜨고, '나중에'를 누르면 닫힌다 */
  { where='백업 권유'; const r=await ev(()=>{ const f0=inFrame; inFrame=()=>true; try{ G.bkAt=G.day-61; closeSheets(); A.tab('home'); const on=!!document.querySelector('.blk.bkn'); A.bkLater(); const off=!document.querySelector('.blk.bkn'); G.bkAt=G.day; A.expCode(); const set=G.bkAt===G.day; UI.expCode=null; return {on,off,set}; } finally { inFrame=f0; render(); } });
    if(r){ if(!r.on)add('백업 권유','다른 사이트 안에서 60일이 지났는데 백업 권유가 안 뜸'); if(!r.off)add('백업 권유',"'나중에'를 눌러도 안 닫힘"); if(!r.set)add('백업 권유','내보내기를 해도 백업 날짜가 기록되지 않음'); } }
  /* 저장은 몰아서(0.7초) 한다: 하루 진행·버튼마다 압축 저장(수백 ms)을 하면 굼떴다. 탭을 숨기면 바로 저장한다. 코드 내보내기는 복사 버튼으로 */
  /* 중계·기록 화면(검수 11-06): 포스트시즌은 정규시즌 누적과 분리, 대기 타자는 그 시점 타순, 끝내기 퍼펙트, 올해 로그만·정확히 100타석, 투수 이름 */
  { where='중계·기록 화면'; const r=await ev(()=>{ const bad=[]; const keep=JSON.stringify(G); try{
      const p=domestic(G.user).find(q=>!q.isP); p.hist=(p.hist||[]).filter(h=>h.y!==G.year).concat([{y:G.year,lvl:'1군',t:G.user,pa:100,ab:100,h:30,g:25}]);
      const OT=G.teams.find(t=>t.id!==G.user).id; const g={day:G.day,home:G.user,away:OT,kind:'한국시리즈 1차전',box:{h:{bat:[],pit:[]},a:{bat:[],pit:[]}},pbp:[[1,p.id,0,'1B',0,[p.id],0]]}; const b=batAt(g,1,p.id); if(!b||Math.abs(b.avg-.3)>1e-9)bad.push('포스트시즌 안타가 정규시즌 타율에 섞임: '+(b&&b.avg));
      const ids=domestic(G.user).filter(q=>!q.isP).slice(0,10).map(q=>q.id); const bat=ids.slice(0,9).map((id,i)=>({id,o:i})); bat.push({id:ids[9],o:0}); const g2={box:{h:{bat:[],pit:[]},a:{bat,pit:[]}},pbp:[[0,ids[8],0,'K',1,[],0],[0,ids[0],0,'K',2,[],0],[2,ids[1],0,'K',1,[],0],[16,ids[9],0,'K',1,[],0]]}; const nx=cNext(g2,0,ids[8],0); if(!nx[0]||nx[0].id!==ids[0])bad.push('대기 타자에 아직 안 들어온 교체 선수');
      const H=G.user, Aw=OT, hp=domestic(H).find(q=>q.isP).id, ap=domestic(Aw).find(q=>q.isP).id, ab=domestic(Aw).find(q=>!q.isP).id, hb=domestic(H).find(q=>!q.isP).id, L=[]; for(let hf=0;hf<18;hf++){ if(hf%2===0)for(let o=1;o<=3;o++)L.push([hf,ab,hp,'K',o,[],0]); else if(hf<17)for(let o=1;o<=3;o++)L.push([hf,hb,ap,'K',o,[],0]); else L.push([hf,hb,ap,'HR',0,[],1]); }
      const g3={home:H,away:Aw,pbp:L,box:{h:{bat:[],pit:[{id:hp,n:'홈투수'}]},a:{bat:[],pit:[]}}}; const rec=pcNoHitRecords(g3,L.length-1); if(!rec.some(x=>x.kind==='perfect'))bad.push('끝내기 승리 퍼펙트게임 멘트 없음');
      const q={team:G.user,isP:false,gl:{y:G.year-1,g:[[1,4,4,1,1,0,0,0,0]]}}; if(rollSeries(q,100).length)bad.push('작년 로그로 추세 그래프');
      const z={team:G.user,isP:false,gl:{y:G.year,g:[...Array(20)].map((_,i)=>[i,6,6,2,2,0,1,0,0])}}; const S=rollSeries(z,100); if(!S.length||S.some(x=>Math.abs(x.a[0]-100)>1e-6))bad.push('최근 100타석이 '+(S[0]&&S[0].a[0])+'타석');
      const gone=9999901; const g4={box:{h:{bat:[],pit:[{id:gone,n:'떠난투수'}]},a:{bat:[],pit:[]}}}; if(pcName(g4,gone)!=='떠난투수')bad.push('박스스코어 투수 이름을 못 읽음');
    }catch(e){ bad.push('실행 오류: '+(e&&e.message||e)); } finally{ G=JSON.parse(keep); } return bad; });
    if(r)for(const m of r)add('중계·기록 화면',m); }
  /* 일정·순위·기록(검수 11-06): 중계 중에는 어떤 화면에서도 최종 박스스코어를 열 수 없다. 선수가 현역 목록에서 보관 기록으로 옮겨져도 그 시즌 팀 합계는 바뀌지 않는다 */
  { where='일정·순위·기록'; const r=await ev(()=>{ const bad=[]; const keep=JSON.stringify(G); const UI0={sheet:UI.sheet,game:UI.game}; try{
      const y=G.year, me=G.user; const d0=G.day; const g={day:d0,home:me,away:G.teams.find(t=>t.id!==me).id,hs:3,as:1,line:{a:[0,1,0],h:[1,0,2]},res:'승',box:{h:{bat:[],pit:[]},a:{bat:[],pit:[]}},pbp:[],kind:'노히트 도전'}; G.games.unshift(g); G.sea.ulog=(G.sea.ulog||[]).concat([{d:d0,h:me,a:g.away,hs:3,as:1,res:'승',k:'노히트 도전'}]); G.cal.sched[d0]=[[me,g.away]];
      G.live={i:0,upto:0}; const cg=calGame(d0); if(cg&&cg.gi>=0)bad.push('중계 중인데 캘린더가 박스스코어 번호를 넘김'); UI.game=null; A.openGame(0); if(UI.game===0)bad.push('중계 중인데 박스스코어가 열림'); delete G.live;
      const cg2=calGame(d0); if(!cg2||cg2.kind!=='노히트 도전')bad.push('캘린더에서 정규시즌 경기 특수 표시가 사라짐: '+(cg2&&cg2.kind));
      const p=domestic(me).find(q=>!q.isP); p.hist=(p.hist||[]).filter(h=>h.y!==y).concat([{y,lvl:'1군',t:me,pa:100,ab:90,h:30,hr:10,bb:10,g:30}]); _tsC=null; const hr0=teamStats(y).find(t=>t.tid===me).hr; dropP(p.id); _tsC=null; const hr1=teamStats(y).find(t=>t.tid===me).hr; if(hr1!==hr0)bad.push('보관 기록으로 옮긴 뒤 팀 홈런 '+hr0+' → '+hr1);
      _tsC=null; delete (G.tsArch||{})[y-1]; const past=teamStats(y-1).find(t=>t.tid===me); if(past&&past.g!=null)bad.push('지난 시즌 팀 기록에 올해 경기 수');
      const L=calUpcomingList(1,60); if(L.length>1)bad.push('다가오는 일정 개수 초과: '+L.length);
      const N=ntUpcoming(4)[0]; if(N){ const ev=calEvents(N.to).map(e=>e.t).join(' '); if(/대표 소집 중/.test(ev))bad.push('복귀일에도 소집 중'); }
      const S=stadOf(me); const old=stadName(me); S.names=[{until:d0,n:'옛 구장'}]; S.name='새 구장'; if(stadNameAt(me,d0-10)!=='옛 구장')bad.push('개장 전 경기를 새 구장으로 표시');
      const st=standingsNow(); G.ps={seeds:st.slice(0,5).map(x=>x.tid),order:st.slice(),res:{},round:'wc',done:false}; const a=G.ps.order[3]; G.ps.order[3]=G.ps.order[4]; G.ps.order[4]=a; const pr=period; period=()=>'post'; try{ const so=standOrder(); if(so.order[3].tid!==a.tid&&so.order[4].tid!==a.tid)bad.push('준비 실패'); if(so.order[4].tid!==a.tid)bad.push('결정전 결과가 순위표에 없음'); }finally{ period=pr; }
    }catch(e){ bad.push('실행 오류: '+(e&&e.message||e)); } finally{ G=JSON.parse(keep); UI.sheet=UI0.sheet; UI.game=UI0.game; _tsC=null; closeSheets(); render(); } return bad; });
    if(r)for(const m of r)add('일정·순위·기록',m); }
  /* 저장 안전(검수 11-06): 저장이 실패하면 현재 진행과 기존 슬롯이 보존되고, 다른 탭이 활성 슬롯을 바꿔도 각 탭은 자신이 연 슬롯에만 쓴다 */
  { where='저장 안전'; const r=await ev(async()=>{ const bad=[]; const keepK={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); keepK[k]=localStorage.getItem(k); } const g0=G, cur0=CUR_SLOT, LS=Storage.prototype, si=LS.setItem, saveImpl=SaveStore.use({...SaveStore.web,name:'quota-both-stores',big:{...SaveStore.web.big,ok:()=>false}});
    const restore=()=>{ LS.setItem=si; SaveStore.use(saveImpl); localStorage.clear(); for(const k in keepK)si.call(localStorage,k,keepK[k]); G=g0; delete G._ck; CUR_SLOT=cur0; try{ slotRevSync(CUR_SLOT); }catch(e){} UI.title=false; closeSheets(); render(); }; /* 저장소를 시험 전으로 되돌리면 다른 탭이 쓴 것처럼 보이므로 슬롯 판 번호도 맞춘다(11-07 다른 탭 보호 뒤) */
    try{ saveNow(); const me=curSlot(), other=me===1?2:1; const otherBody=localStorage.getItem(slotKey(other));
      { const m=meta(); m.active=other; setMeta(m); G.day+=0; saveNow(); if(localStorage.getItem(slotKey(other))!==otherBody)bad.push('다른 탭이 바꾼 활성 슬롯에 저장됨'); const m2=meta(); m2.active=me; setMeta(m2); }
      const mine0=localStorage.getItem(slotKey(me));
      G._ck=1; /* 바뀐 것이 없으면 저장을 건너뛰므로(검수 11-09 #7) 진행이 있는 상태로 만든다 */ LS.setItem=function(k,v){ if(k===slotKey(me))throw new Error('quota-sim'); return si.call(this,k,v); }; await A.slotLoad(me); if(G!==g0)bad.push('저장 실패 뒤 같은 슬롯을 다시 열어 진행이 사라짐'); A.newgame(); if(G!==g0)bad.push('저장 실패인데 새 구단 시작으로 현재 게임을 닫음'); LS.setItem=si;
      G._ck=2; LS.setItem=function(k,v){ if(k===META)throw new Error('quota-sim'); return si.call(this,k,v); }; const ok=saveNow(); LS.setItem=si; if(ok)bad.push('목록 기록이 실패했는데 저장 성공');
      { const m=meta(); const empty=SLOT_IDS.find(n=>!m.slots[n]); if(empty){ si.call(localStorage,slotKey(empty),'x'); await A.slotCopy(); if(localStorage.getItem(slotKey(empty))!=='x')bad.push('목록에 빠진 세이브를 빈 슬롯으로 보고 덮어씀'); localStorage.removeItem(slotKey(empty)); } }
      { const before=localStorage.getItem(slotKey(me)); const txt=prepG(); UI.title=true; LS.setItem=function(k,v){ if(k===META)throw new Error('quota-sim'); return si.call(this,k,v); }; await importText(txt); LS.setItem=si; UI.title=false; G=g0; if(localStorage.getItem(slotKey(me))!==before)bad.push('새 슬롯 가져오기가 기존 세이브를 덮어씀'); }
      { const q=Object.values(G.players).find(p=>p.team!=null&&!p.isP); const t0=q.team; q.team=null; q.use={y:G.year,pos:{SS:81}}; q.l10=[1,2,3]; const J=JSON.parse(prepG()); if(!J.players[q.id].use||!J.players[q.id].l10)bad.push('무적 선수 기용 기록이 저장에서 빠짐'); q.team=t0; delete q.use; delete q.l10; }
      if(G.games&&G.games[0]){ const c0=UI.cast; UI.cast={hold:true,g:0,k:17}; const J=JSON.parse(prepG()); UI.cast=c0; delete G.castHold; if(!J.castHold||J.castHold.k!==17)bad.push('저장의 중계 재개 위치가 다름'); }
    }catch(e){ bad.push('실행 오류: '+(e&&e.message||e)); } finally{ restore(); } return bad; });
    if(r)for(const m of r)add('저장 안전',m); }
  /* 슬롯 전환(검수 11-06): 현재 게임 저장과 활성 슬롯 변경이 모두 성공한 뒤에만 새 슬롯으로 전환한다. 기록 캐시는 세이브를 구분한다 */
  { where='슬롯 전환'; const r=await ev(async()=>{  const bad=[]; const cur=meta().active||1, other=cur===1?2:1; const keepK={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); keepK[k]=localStorage.getItem(k); }
  const g0=G; const LS=Storage.prototype, si=LS.setItem, saveImpl=SaveStore.use({...SaveStore.web,name:'quota-both-stores',big:{...SaveStore.web.big,ok:()=>false}}); const restore=()=>{ LS.setItem=si; SaveStore.use(saveImpl); localStorage.clear(); for(const k in keepK)si.call(localStorage,k,keepK[k]); G=g0; delete G._ck; try{ slotRevSync(curSlot()); }catch(e){} closeSheets(); UI.title=false; render(); };
  try{ saveNow(); const snap=localStorage.getItem(slotKey(cur)); G.day+=0; const gB=JSON.parse(JSON.stringify(G)); gB.name='슬롯검사'; G=gB; G._slotMark='B'; si.call(localStorage,slotKey(other),packG()); G=g0; delete G._slotMark;
    /* 1) 활성 슬롯 변경만 실패 */ LS.setItem=function(k,v){ if(k===META)throw new Error('quota-sim'); return si.call(this,k,v); }; await A.slotLoad(other); LS.setItem=si;
    if(G!==g0)bad.push('활성 슬롯 변경에 실패했는데 다른 슬롯으로 전환함'); if((meta().active||1)!==cur)bad.push('활성 슬롯 번호가 바뀜'); saveNow(); const o2=unpack(localStorage.getItem(slotKey(other))); if(!o2||o2._slotMark!=='B')bad.push('다른 슬롯이 덮어써짐');
    /* 2) 현재 게임 저장 실패 */ G._ck=3; LS.setItem=function(k,v){ if(k===slotKey(cur))throw new Error('quota-sim'); return si.call(this,k,v); }; await A.slotLoad(other); LS.setItem=si;
    if(G!==g0)bad.push('현재 게임 저장에 실패했는데 다른 슬롯으로 이동함');
    /* 3) 기록 캐시: 다른 세이브면 다시 센다 */ const r1=playerRows(G.year); const gC=unpack(packG()); const ids=Object.keys(gC.players); gC.players={[ids[0]]:gC.players[ids[0]]}; const gk=G; G=gC; const r2=playerRows(G.year); G=gk; if(r2===r1)bad.push('다른 세이브인데 직전 세이브 선수 기록 캐시를 씀');
  }catch(e){ bad.push('실행 오류: '+(e&&e.message||e)); } finally{ restore(); } return bad;  }); if(r){ for(const m of r)add('슬롯 전환',m); } }
  /* 12-15 old→new: fixed delay and a changed string → follow the actual adaptive
     queue and verify the exact saved values, including the immediate hide flush.
     svIdle alone can take 3 seconds, before the idle callback and compression. */
  { where='저장 몰아 하기'; const r=await ev(async()=>{
      const n=curSlot(), had=Object.hasOwn(G,'_svProbe'), prev=G._svProbe, probe=(prev||0)+1;
      if(!saveNow()||!await sbSettle(n))throw new Error('기준 저장 실패');
      const a=sbGet(n);
      try{
        G._svProbe=probe;
        const idle=svIdle(), start=performance.now();
        save();
        const b=sbGet(n), queued=_svT?.game===G;
        while((_svT||_svAuto||_svBusy)&&performance.now()-start<SV_MAX)await new Promise(z=>setTimeout(z,50));
        const finished=!_svT&&!_svAuto&&!_svBusy&&await sbSettle(n);
        const c=sbGet(n), changed=finished&&b!==c&&unpack(c)?._svProbe===probe;
        const elapsed=Math.round(performance.now()-start);
        G._svProbe=probe+1; save(); saveFlush();
        const d=sbGet(n), flushed=!_svT&&c!==d&&unpack(d)?._svProbe===probe+1&&await sbSettle(n);
        return {queued,same:!!a&&a===b,changed,flushed,idle,elapsed};
      }finally{
        if(had)G._svProbe=prev; else delete G._svProbe;
        if(!saveNow()||!await sbSettle(n))throw new Error('점검 뒤 저장 복구 실패');
      }
    });
    if(r){
      console.log('  저장 대기 '+r.idle+'ms · 완료 '+r.elapsed+'ms');
      if(!r.queued||!r.same)add('저장','save()가 저장을 예약하지 않거나 즉시 저장함');
      if(!r.changed)add('저장','몰아 저장이 완료되지 않았거나 저장 내용이 다름 '+JSON.stringify(r));
      if(!r.flushed)add('저장','탭을 숨길 때(saveFlush) 최신 상태가 저장되지 않음');
    } }
  /* 저장 압축: LZ 대신 deflate(브라우저 기본 압축·fflate)로 바꿔 저장 한 번에 화면이 굳는 시간을 줄인다. 옛 LZ 저장도 그대로 열려야 하고,
     몰아 저장(비동기)이 끝나기 전에 바로 저장(saveNow)이 끼어들어도 마지막 상태가 남아야 한다 */
  { where='저장 압축'; const r=await ev(async()=>{ const k=slotKey(meta().active||1); saveNow(); const s=localStorage.getItem(k); const g=unpack(s); const fmt=s&&s[0]==='\u0001';
      const back=!!g&&g.day===G.day&&g.year===G.year&&Object.keys(g.players).length===Object.keys(G.players).length;
      const lz=LZString.compressToUTF16(JSON.stringify(G)); const g2=unpack(lz); const old=!!g2&&g2.day===G.day;
      const J=JSON.stringify(G); let t=performance.now(); LZString.compressToUTF16(J); const tLZ=performance.now()-t; t=performance.now(); saveStore(); const tNew=performance.now()-t;
      G._zProbe=1; save(); await new Promise(z=>setTimeout(z,750)); G._zProbe=2; saveNow(); await new Promise(z=>setTimeout(z,600)); const g3=unpack(localStorage.getItem(k)); const last=!!g3&&g3._zProbe===2; delete G._zProbe; saveNow();
      return {fmt,back,old,tLZ:Math.round(tLZ),tNew:Math.round(tNew),last}; });
    if(r){ if(!r.fmt)add('저장 압축','새 압축 형식으로 저장되지 않음'); if(!r.back)add('저장 압축','저장한 것을 다시 읽지 못함'); if(!r.old)add('저장 압축','옛 LZ 저장을 읽지 못함');
      if(r.tNew>r.tLZ*.6)add('저장 압축',`저장이 충분히 빨라지지 않음(LZ ${r.tLZ}ms · 새 방식 ${r.tNew}ms)`); if(!r.last)add('저장 압축','몰아 저장이 늦게 끝나며 더 새 저장을 덮어씀'); console.log('  저장 압축:',r.tLZ+'ms → '+r.tNew+'ms'); } }
  { where='코드 복사'; const r=await ev(async()=>{ closeSheets(); A.go('cfg:save'); /* 설정 › 저장·기기(사용자 11-17) */ A.expCode(); await new Promise(z=>setTimeout(z,100)); const b=!!document.querySelector('[data-a="expCopy"]'); const p=!!document.querySelector('[data-a="impPaste"]'); UI.expCode=null; render(); return {b,p}; });
    if(r){ if(!r.b)add('코드 복사','코드를 만들어도 복사 버튼이 없음'); if(!r.p)add('코드 복사','붙여넣기 버튼이 없음'); } }
  /* 표시 일관성(외부 리뷰): 홈 상단 전력 예상과 오른쪽 전력 예상 순위가 같아야 하고, 감독 운영 유형과 말투 이름이 겹치지 않아야 하며,
     감독 선임 한 번에 소식함이 여러 건으로 쌓이지 않아야 한다(결재 완료 하나로 묶고, 답이 필요한 인터뷰만 따로) */
  { where='표시 일관성'; const r=await ev(()=>{ closeSheets(); UI.tab='home'; render();
      const tl=[...document.querySelectorAll('.dtl')].find(b=>/전력/.test((b.querySelector('.dtl-l')||{}).textContent||'')); const tv=tl?(tl.querySelector('.dtl-v').textContent.match(/(\d+)위/)||[])[1]:null;
      const me=document.querySelector('.mst tr.me .rk'); const sv=me?me.textContent.trim():null;
      const tyN=Object.values(MTYPE).map(x=>x[0]); const clash=Object.values(MV).map(x=>x.l).filter(l=>tyN.includes(l)||/형$/.test(l));
      const s0=G.mailSeq||0; const c=(G.mmarket||[]).find(x=>!(x.clan||[]).length)||(G.mmarket||[])[0]; let n=-1, subj=[];
      if(c){ UI.cfm=null; if(mgrHireBlk())mcf().fire={k:'ok',day:G.day,until:G.day+14}; /* 현 감독 경질 동의(검수 11-17 #244) */ A.hireMgr(c.id+':2:1'); if(UI.cfm)A.cfmOk(); closeSheets(); const nw=G.mail.filter(m=>+String(m.id).slice(1)>s0&&!/인터뷰/.test(m.subj)); n=nw.length; subj=nw.map(m=>m.subj); }
      render(); return {tv,sv,clash,n,subj}; });
    if(r){ if(r.tv&&r.sv&&r.tv!==r.sv)add('전력 예상',`홈 상단 ${r.tv}위 · 오른쪽 전력 예상 ${r.sv}위`); if(r.clash.length)add('감독 표시','운영 유형과 헷갈리는 말투 이름: '+r.clash.join(', '));
      if(r.n>1)add('소식 묶기',`감독 선임 한 번에 소식 ${r.n}건: ${r.subj.join(' / ')}`); } }
  /* 정보 신뢰성(외부 리뷰): 계약 전 외국인 후보는 협상 창·선수 정보에서도 목록과 같은 '예상' 값을 보여야 한다(스카우트 툴 평가만 '현재'로 보이면 정답처럼 읽힘).
     선수 요약 줄의 기록에는 몇 년 기록인지 붙인다 */
  { where='정보 신뢰성'; const r=await ev(()=>{ closeSheets(); const p=(G.fmarket||[]).map(id=>G.players[id]).find(q=>q&&q.foreign&&q.team==null); let neg=null, sh=null, mid=null;
      if(p){ const f=fScout(p); mid=f.mid; UI.negWin={k:'fm',id:p.id}; renderSheet(); const h=(document.querySelector('.sheet.negw .sheet-head')||{}).textContent||''; neg={cur:/현재/.test(h),est:/예상/.test(h)&&h.includes(String(mid)),h:h.slice(0,160)}; UI.negWin=null;
        A.player(p.id); const tx=(document.querySelector('#sheet .sheet')||document.querySelector('.sheet')||{}).textContent||''; sh={cur:/현재 종합/.test(tx),est:tx.includes(String(mid)),tx:tx.slice(0,200)}; closeSheets(); }
      const q=domestic(G.user).find(x=>curLine(x)); const pm=q?pMini(q):''; const yr=/20\d\d(년)?( 2군)? (OPS|ERA)/.test(pm.replace(/<[^>]+>/g,''));
      const st=typeof gmStage==='function'?[gmStage(4,5).s,gmStage(4,9).s,gmStage(10,9).s,gmStage(10,4).s].join(','):'none';
      const o=G.teams.find(t=>t.id!==G.user); const gp=domestic(o.id).sort((a,b)=>ovr(b)-ovr(a))[0]; const md=gp?tradeMood(o.id,[],[gp.id],0):null; const mk=md?md.k:null;
      render(); return {st,mk,has:!!p,mid,neg,sh,yr,pm:pm.replace(/<[^>]+>/g,' ').slice(0,120)}; });
    if(r){ if(r.neg&&(r.neg.cur||!r.neg.est))add('정보 신뢰성',`외국인 후보 협상 창이 목록 예상(${r.mid})과 다른 '현재' 값을 보여 줌: ${r.neg.h}`); if(r.sh&&(r.sh.cur||!r.sh.est))add('정보 신뢰성',`외국인 후보 선수 정보가 목록 예상(${r.mid})과 다른 '현재 종합'을 보여 줌: ${r.sh.tx}`);
      if(r.mk!=null&&r.mk!=='no'&&r.mk!=='more')add('트레이드 예상','상대 에이스를 공짜로 달라는 제안이 수락 가능으로 보임: '+r.mk); if(r.mk===undefined)add('트레이드 예상','반응 예상이 세 단계(수락 가능·추가 대가 필요·거절 가능)로 나뉘지 않음');
      if(r.st!=='관찰,점검,보강 검토,점검')add('판단 강도','경기 후 보고 판단 단계(관찰·점검·보강 검토)가 표본·기존 전력에 맞지 않음: '+r.st);
      if(!r.yr)add('기록 연도','선수 요약 줄 기록에 연도가 없음: '+r.pm); } }
  /* 같은 선수·사람의 숫자는 화면마다 같아야 한다(외부 리뷰): 능력 레이더=능력표, 코치 수치 관계도=코치진 화면. 안 읽은 소식 연속 열기는 맨 아래부터. 입대는 결재 */
  { where='숫자 일치'; const r=await ev(()=>{ const bad=[]; for(const p of playersOf(G.user)){ const d=detailOf(p,scoutReport(p)); const T={}; for(const [,L] of d.groups)for(const x of L)if(typeof x[1]==='number')T[x[0].replace(/ · 결정구$/,'')]=x[1];
        const alias={'파워':'홈런 파워','주루':'스피드'}; for(const [k,v] of d.radar){ const t=T[alias[k]||k]; if(t!=null&&(Math.abs(v-t)>1e-9||dv(v)!==dv(t)))bad.push(`${p.name} ${k} 레이더 ${Math.round(v)} · 표 ${t}`); } }
      const s0=G.mailSeq||0; for(let i=0;i<3;i++)mail('운영팀','점검 소식 '+i,'점검',{}); const ord=ibUnreadOrder().map(m=>m.subj).filter(x=>/점검 소식/.test(x)); G.mail=G.mail.filter(m=>!/점검 소식/.test(m.subj));
      const en=typeof GUARD!=='undefined'&&GUARD.enlist?GUARD.enlist(String((domestic(G.user).find(p=>milFree(p))||{}).id)):null;
      return {bad:bad.slice(0,4),ord,en:!!en,canc:typeof enlistCancel==='function'}; });
    if(r){ if(r.bad.length)add('숫자 일치','능력 레이더와 능력표가 다름: '+r.bad.join(', ')); if(r.ord.join(',')!=='점검 소식 0,점검 소식 1,점검 소식 2')add('소식 순서','안 읽은 소식을 맨 아래(오래된)부터 열지 않음: '+r.ord.join(','));
      if(!r.en)add('입대 결재','현역 입대가 확인 없이 바로 확정됨'); if(!r.canc)add('입대 결재','입대 예약 취소가 없음'); } }
  /* 날짜 넘김 연출: 한 주를 넘기면 경기 결과 창(시트)이 바로 열리는데, 그때도 날짜가 넘어가는 표시는 보여야 한다(휴대폰에서 안 보이던 문제) */
  { where='날짜 넘김'; await ev(()=>{ closeSheets(); const p=domestic(G.user)[0]; A.player(p.id); dayTick(G.day-5); }); await pg.waitForTimeout(350);
    const r=await ev(()=>{ if(fmOn()){ const b=document.querySelector('.fmtop .fm-date'); const vis=b&&b.getBoundingClientRect().height>0&&document.elementFromPoint(b.getBoundingClientRect().left+4,b.getBoundingClientRect().top+4)?.closest('.fm-date'); const busy=!!document.querySelector('.fmtop .goset>button.fm-busy'); closeSheets(); return vis&&busy?{disp:'block',op:1,z:99}:{none:true,fm:true,vis:!!vis,busy}; } /* PC는 FM처럼 오른쪽 위 날짜·계속 버튼 진행 막대 */ if(document.querySelector('.top .goset')){ const b=document.querySelector('.top .tbar .club>div>span'); const R=b&&b.getBoundingClientRect(); const vis=!!(R&&R.height>0&&document.elementFromPoint(R.left+4,R.top+4)?.closest('.top .tbar .club')); const busy=!!document.querySelector('.top .goset>button.fm-busy'); closeSheets(); return vis&&busy?{disp:'block',op:1,z:99}:{none:true,mob:true,vis,busy}; } /* 휴대폰도 위 날짜가 넘어가고 진행하기 버튼에 막대(사용자 11-09, dayTick): 가운데 띠(#dtick)는 위 막대가 없을 때만 */ const el=document.getElementById('dtick'); if(!el)return {none:true}; const cs=getComputedStyle(el); const v={disp:cs.display,op:+cs.opacity,z:+cs.zIndex}; closeSheets(); return v; });
    if(r){ if(r.none||r.disp==='none'||r.op<.5)add('날짜 넘김',`시트가 열려 있으면 날짜 넘김 표시가 안 보임(${JSON.stringify(r)})`); else if(r.z<=40)add('날짜 넘김','날짜 넘김 표시가 시트 뒤에 깔림 z '+r.z); } await pg.waitForTimeout(1800); }
  /* 주황 점: 알림이 뜬 하위 탭에 들어가면 무엇 때문인지 맨 위에 보여야 한다 */
  { where='알림 이유'; const r=await ev(()=>{ closeSheets(); const keep=G.scouts.slice(); G.scouts=G.scouts.filter(x=>(x.role||'am')!=='am'||x.region!=='영남'); const on=subAlert('staff','scouts'); UI.tab='staff'; UI.sub=Object.assign({},UI.sub||{},{staff:'scouts'}); render(); const why=(document.querySelector('#app .alert-why')||{}).textContent||''; G.scouts=keep; UI.tab='home'; render(); return {on,why}; });
    if(r&&r.on&&!/스카우트/.test(r.why))add('알림 이유','스카우트 탭에 주황 점이 떠도 탭 안에 이유가 없음'); }
  /* 소식·기록 표시(외부 리뷰): 읽은 트레이드 제안도 결정할 일로 남고, 지난 '기한 내일' 경고는 지우고, 지난 시즌 기록 구단 칸에 숫자 1이 나오지 않고, 감독 안목은 감독 화면과 같은 척도 */
  { where='소식·기록 표시'; const r=await ev(()=>{ const o={id:'o_chk',from:G.teams.find(t=>t.id!==G.user).id,get:[],give:[],exp:G.day+3,day:G.day}; G.offers=(G.offers||[]).concat([o]); const m=mail('운영팀','점검 트레이드 제안','점검',{}); m.oid='o_chk'; m.read=true;
      const dec=typeof ibDecideList==='function'&&ibDecideList().some(x=>x.id===m.id); G.offers=G.offers.filter(x=>x.id!=='o_chk'); G.mail=G.mail.filter(x=>x.id!==m.id);
      const w=mail('운영팀','점검 지난 결정','점검',{}); w.warn='내일까지 정하지 않으면 "A"(으)로 처리됩니다.'; w.day=G.day-9; const row=mailRow(w,false); G.mail=G.mail.filter(x=>x.id!==w.id); const stale=/기한 내일/.test(row);
      const p=domestic(G.user).find(q=>!q.isP); const keep=p.hist; p.hist=keep.concat([Object.assign({y:G.year-3,t:p.team,lvl:'1군',pre:1},ZB,{pa:50,ab:45,h:12,g:14})]); const tb=statTable(p); p.hist=keep; const one=new RegExp('<td>'+(G.year-3)+'</td><td>1</td>').test(tb);
      return {dec,stale,one}; });
    if(r){ if(!r.dec)add('결정할 일','읽은 트레이드 제안이 결정할 일에서 빠짐'); if(r.stale)add('지난 기한','9일 전 소식에 아직 기한 내일 표시'); if(r.one)add('기록표','지난 시즌 기록 구단 칸에 숫자 1'); } }
  /* 표시 의미(외부 리뷰): 훈련 방향의 코치진 권장 표시는 '코치안'으로 분명히, 비서 처리 내역에는 처리 경로, 관계도 숫자에는 무슨 수치인지 */
  { where='표시 의미'; const r=await ev(()=>{ closeSheets(); const html=trnListBody(); const rec=/trn-rec">코치안/.test(html); (G.autoLog=G.autoLog||[]).unshift({d:G.day,t:'점검 결정',c:'기본안',r:'',k:'x',why:'exp'}); UI.tab='cfg'; UI.sub=Object.assign({},UI.sub||{},{cfg:'auth'}); render(); const why=/응답 기한이 지나 기본안/.test((document.querySelector('#app')||{}).textContent||''); G.autoLog.shift();
      UI.it=Object.assign({},UI.it||{},{relv:'map'}); const map=document.createElement('div'); map.innerHTML=relView(); const rl=map.querySelector('[data-v=own] .rt-l')?.textContent==='신뢰'&&map.querySelector('[data-v=fan] .rt-l')?.textContent==='여론 '+Math.round(G.pr.fan)&&map.querySelector('[data-v=press] .rt-l')?.textContent==='논조 '+Math.round(G.pr.press); UI.tab='home'; render(); return {rec,why,rl}; });
    if(r){ if(!r.rec)add('훈련 방향','코치진 권장 표시가 점(·)뿐이라 선택처럼 보임'); if(!r.why)add('비서 처리','처리 경로(기한 만료 기본안 등)가 없음'); if(!r.rl)add('관계도','관계도 숫자에 신뢰·관계·기분 같은 이름이 없음'); } }
  /* 판단에 필요한 연결 정보(외부 리뷰 B): 부상 관리 첫머리에 지금 부상자, 받은 트레이드 제안에 거래 뒤 요약, 국가대표에 우리 팀 영향, 달력에 대표 소집 */
  { where='연결 정보'; const r=await ev(()=>{ const p=domestic(G.user).find(q=>!q.ys); const k0=p.injOut; p.injOut=11; const med=medBody(); p.injOut=k0; const inj=new RegExp(p.name+'[\\s\\S]*복귀까지 11일').test(med);
      const t=G.teams.find(x=>x.id!==G.user); const o={id:'o_sum',from:t.id,give:[domestic(t.id)[0].id],get:[p.id],exp:G.day+3}; const sm=typeof offerSum==='function'?offerSum(o):''; const ofs=/받는 선수/.test(sm)&&/연봉/.test(sm); /* 제안 요약은 받는·보내는 선수 칸과 연봉·인원 칩(11-08 형식) */
      const nt=/우리 팀 영향/.test(ntView()); const x=ntUpcoming(4)[0]; const cal=x?calEvents(x.from).some(e=>/소집/.test(e.t)):true; return {inj,ofs,nt,cal}; });
    if(r){ if(!r.inj)add('부상 관리','부상 관리에 지금 부상자 목록이 없음'); if(!r.ofs)add('트레이드 제안','받은 제안에 거래 뒤 요약이 없음'); if(!r.nt)add('국가대표','국가대표 화면에 우리 팀 영향 요약이 없음'); if(!r.cal)add('국가대표','달력에 대표 소집이 없음'); } }
  /* Owner removed name search: stale queries must not filter; age filtering remains usable. */
  { where='선수 목록'; const r=await ev(()=>{ const keep={n:UI.findName,a:UI.findAge}; UI.findName=''; const before=tcFind(); UI.findName='__REMOVED_QUERY__'; const h=tcFind(); UI.findAge='23'; const h2=tcFind(); const seg=((h2.split('data-pg="find')[1]||'').split('</section>')[0]); const ages=[...seg.matchAll(/ (\d+)세 · /g)].map(m=>+m[1]); UI.findName=keep.n; UI.findAge=keep.a; return {same:before===h,dbg:ages.join(','),old:ages.filter(a=>a>23).length,inp:/data-a="findName"/.test(h)}; });
    if(r){ if(r.inp||!r.same)add('선수 목록','삭제한 이름 검색이 남거나 숨은 검색값이 목록을 바꿈'); if(r.old)add('선수 목록','23세 이하 조건인데 나이 많은 선수가 나옴 '+r.dbg); } }
  /* 외국인 후보·위험 표시·스폰서 공석(외부 리뷰 B) */
  { where='후보·위험·스폰서'; const r=await ev(()=>{ closeSheets(); const f=(G.fmarket||[]).map(id=>G.players[id]).find(q=>q&&q.foreign&&q.team==null&&q.isP); let fx=null; if(f){ A.player(f.id); const tx=(document.querySelector('#sheet')||{}).textContent||''; fx={role:/올해 역할/.test(tx),grow:/성장 여지 큼/.test(tx)}; closeSheets(); }
      const q=domestic(G.user)[0]; UI.ptab=null; A.player(q.id); const tx2=(document.querySelector('#sheet')||{}).textContent||''; const risk={h:/건강 위험/.test(tx2),u:/평가 불확실성/.test(tx2),old:/위험도/.test(tx2)}; closeSheets();
      const S=sponInit(); const k=Object.keys(SPON_SLOT).find(x=>!SPON_SLOT[x].indie); const keep=S.c[k]; delete S.c[k]; const al=subAlert('club','spon'); UI.tab='club'; UI.sub=Object.assign({},UI.sub||{},{club:'spon'}); render(); const why=/스폰서 자리가 비어/.test((document.querySelector('#app')||{}).textContent||''); if(keep)S.c[k]=keep; UI.tab='home'; render(); return {fx,risk,al,why}; });
    if(r){ if(r.fx&&(!r.fx.role||r.fx.grow))add('외국인 후보','계약 전 외국인 후보에 올해 역할 대신 성장 여지 문구'); if(!r.risk.h||!r.risk.u||r.risk.old)add('위험 표시','위험도가 평가 불확실성·건강 위험으로 나뉘지 않음'); if(!r.al||!r.why)add('스폰서','스폰서 빈자리 알림·이유가 없음'); } }
  /* 시설·스카우트 배치(외부 리뷰 B): 시설은 연 순수익·회수 기간과 계산 전제, 스카우트 배치안은 비는 곳·적응 완료일 */
  { where='시설·스카우트'; const r=await ev(()=>{ const tx=stadView('fac').replace(/<[^>]+>/g,' '); const fac=/연 순수익/.test(tx)&&/회수/.test(tx)&&/예상 관중/.test(tx);
      return {fac}; });
    if(r&&!r.fac)add('시설','구장 시설에 연 순수익·회수 기간·계산 전제가 없음'); }
  /* 경기 복기·저장·경력(외부 리뷰 B): 박스스코어 실책·자책, 중계 일시정지·결승점, 슬롯 메모 유지, 경력은 마친 시즌 기준 */
  { where='복기·저장'; const r=await ev(()=>{ const g={home:0,away:1,hs:4,as:3,line:{a:[0,1,0,2,0,0,0,0,0],h:[0,0,1,0,0,0,0,2,1]},hits:{a:[1,1,1,1,1,1,1,1,1],h:[1,1,1,1,1,1,1,1,1]},box:{h:{bat:[{e:1}],pit:[]},a:{bat:[{e:0}],pit:[]}},pbp:[[0,1,2,'1B',0,[0,0,0],0,1,0],[1,1,2,'HR',0,[0,0,0],0,1,2],[0,1,2,'HR',0,[0,0,0],0,3,2],[1,1,2,'2B',0,[0,0,0],0,3,4]]};
      const ls=lineScore(g); const eCol=/title="실책">E</.test(ls); const wi=typeof castWinIdx==='function'?castWinIdx(g):-2; const pb=pitBox({pit:[]}); const er=/자책/.test(pb);
      const m=meta(); const n=m.active; const keep=m.slots[n]&&m.slots[n].memo; if(m.slots[n]){ m.slots[n].memo='점검 메모'; setMeta(m); } saveNow(); const memo=(meta().slots[n]||{}).memo; const m2=meta(); if(m2.slots[n]){ m2.slots[n].memo=keep; setMeta(m2); }
      const gm=typeof gmCardView==='function'?gmCardView():''; return {eCol,wi,er,memo}; });
    if(r){ if(!r.eCol)add('박스스코어','이닝 표에 실책(E)이 없음'); if(r.wi!==3)add('중계','결승점 위치를 못 찾음: '+r.wi); if(!r.er)add('박스스코어','투수 표에 자책점 표시가 없음'); if(r.memo!=='점검 메모')add('저장 슬롯','저장하면 슬롯 메모가 사라짐'); } }
  /* 기사 분류·경기 성격(외부 리뷰 B): 다른 구단 일반 기사는 홈의 우리 구단 기사에 넣지 않고, 역전패는 경기 성격을 먼저 */
  { where='기사·경기 성격'; const r=await ev(()=>{ const o=G.teams.find(t=>t.id!==G.user); const ttl=`${tshort(o.id)} 점검 감독 "우리 페이스를 지키겠다"`; news('경기',ttl,'점검',0,{tid:o.id}); const card=newsCard(); const leak=card.includes('우리 페이스를 지키겠다'); G.news=(G.news||[]).filter(n=>n.t!==ttl);
      const me=G.user; const g={home:me,away:o.id,hs:3,as:4,line:{h:[1,0,2,0,0,0,0,0,0],a:[0,1,0,0,0,0,0,1,2]}}; const c=typeof gameChar==='function'?gameChar(g):null; return {leak,ck:c&&c.k,ct:c&&c.t}; });
    if(r){ if(r.leak)add('기사','다른 구단 일반 기사가 홈의 우리 구단 기사에 나옴'); if(r.ck!=='blown')add('경기 성격','7회까지 앞서다 진 경기를 역전패로 알리지 않음: '+r.ck); } }
  /* 비FA 다년계약: 이 계약(기간·FA 포함·보장액)과 계약하지 않을 때를 나란히 */
  { where='다년계약 비교'; const r=await ev(()=>{ const p=domestic(G.user).find(q=>canExtend(q)); if(!p)return null; const h=extForm(p); return {cmp:/계약하지 않으면/.test(h)&&/보장 총액/.test(h)}; });
    if(r&&!r.cmp)add('다년계약','다년계약 제안에 계약 안 할 때와의 비교가 없음'); }
  /* 신인 드래프트 추천: 우리 순번을 기준으로 나눠 보여 준다 */
  { where='드래프트 추천 순번'; const r=await ev(()=>{ if(typeof draftCenter!=='function'||typeof mockDraft!=='function')return null; const mk=mockDraft(12); if(!mk.some(m=>m.mine))return null; const all=(G.draftClass||[]).map(id=>G.players[id]).filter(Boolean).map(p=>({p,rp:scoutReport(p)})); if(!all.length)return null; const h=draftCenter(all,false); return {grp:/까지 남을 확률/.test(h)&&/우리 차례에도 남을 듯|반반|앞에서 데려갈 듯/.test(h)}; }); /* 스카우트 1단계(11-16): 순번 기준 묶음이 '우리 차례까지 남을 확률' 구간으로 바뀜 */
    if(r&&!r.grp)add('드래프트 추천','추천이 우리 지명 순번을 고려하지 않음'); }
  /* 추천 트레이드의 다른 자리 공백·예산 이름(외부 리뷰 B) */
  { where='트레이드 공백·예산'; const r=await ev(()=>{ const d=depth(G.user); const sp=d.sp[4]||d.sp[0]; const o=G.teams.find(t=>t.id!==G.user); const q=domestic(o.id).find(x=>!x.isP); const h=typeof dealSide==='function'?dealSide([sp.id],[q.id]):'';
      /* Header budgets live on the mobile home screen and the PC trade screen. PC home only carries an alert when needed. */
      const pc=wide();
      A.go('home');
      if(pc){
        const full=[...document.querySelectorAll('#app .chipn.bud[data-v="club:fin"]')].some(x=>x.getClientRects().length&&!x.querySelector('.bud-alert'));
        if(full)return {gap:/선발 대체 필요/.test(h),bud:false,budgetResult:'PC 홈에 예산 전체가 표시됨'};
        A.go('trade');
      }
      const chip=[...document.querySelectorAll('#app .chipn.bud[data-v="club:fin"]')].find(x=>x.getClientRects().length);
      if(!chip)return {gap:/선발 대체 필요/.test(h),bud:false,budgetResult:'예산 칩이 보이지 않음'};
      const cap=capInfo(G.user), cash=money(team(G.user).cash);
      const remaining=cap.over?'초과 '+money(cap.over):'여유 '+money(cap.cap-cap.pay);
      chip.click(); A.itab('fin:bud');
      const finance=UI.tab==='club'&&UI.sub.club==='fin';
      const cashText=document.querySelector('#app .fin-cash span:first-child .num, #app .fmd-cash .fmd-big')?.innerText||
        [...document.querySelectorAll('#app p.b3-n')].find(p=>p.innerText.includes('보유 현금'))?.innerText||'';
      const hasCash=cashText.includes(cash);
      A.itab('fin:lim');
      const capText=document.querySelector('#app .team-cap .pill')?.textContent.trim()||'';
      A.go('home');
      return {gap:/선발 대체 필요/.test(h),bud:finance&&hasCash&&capText===remaining,
        budgetResult:{finance,cashText,cash,capText,remaining}}; });
    if(r){ if(!r.gap)add('추천 트레이드','선발을 내주는 거래에 선발 공백 안내가 없음'); if(!r.bud)add('예산','모바일 홈 또는 PC 트레이드의 예산 칩에서 재정의 보유 현금 또는 샐러리캡 여유·초과를 확인할 수 없음: '+JSON.stringify(r.budgetResult)); } }
  /* 선수단 계획 합계·캡 여유, 코치 후보 성격(외부 리뷰 B) */
  { where='계획·코치'; const r=await ev(()=>{ const tx=plannerCard().replace(/<[^>]+>/g,' '); UI.tab='staff'; UI.sub=Object.assign({},UI.sub||{},{staff:'coach'}); UI.it=Object.assign({},UI.it||{},{mg_staff_coach:'coach'}); render(); const tc=(document.querySelector('#app')||{}).textContent||''; UI.tab='home'; render(); return {plan:/캡 여유/.test(tx),coach:/후보$|후보 ·|강한 후보|메우는 후보/.test(tc)}; });
    if(r){ if(!r.plan)add('선수단 계획','내년 연봉 합계·캡 여유가 없음'); } }
  /* 분석 보고: 핵심 → 검토할 행동 → 근거. 불펜 한 명에게 실점이 몰리면 그 투수 점검부터 */
  { where='분석 보고'; const r=await ev(()=>{ const me=G.user; const g=()=>({home:me,away:-1,hs:3,as:7,res:'패',day:G.day,box:{h:{pit:[{id:1,n:'갑투',outs:18,er:1},{id:2,n:'을투',outs:3,er:5},{id:3,n:'병투',outs:6,er:1}]},a:{pit:[]}}}); const A=digAnalysis([g(),g(),g()]); return {core:A.core,act:A.act,base:A.base}; });
    if(!r||!/불펜/.test(r.core)||!/을투 점검/.test(r.act)||!/ERA/.test(r.base))add('분석 보고','불펜 실점이 몰린 주에 핵심·검토 행동·근거가 없음: '+JSON.stringify(r)); }
  /* 트레이드 위임 방식: 모두 거절 / 유망한 제안만 보고 */
  { where='트레이드 위임'; const r=await ev(()=>{ const was=G.auto&&G.auto.tro; autoSet('tro',true); const h=authView(); autoSet('tro',was); return /유망한 제안만/.test(h); });
    if(!r)add('트레이드 위임','받은 트레이드 제안 위임에 유망한 제안만 보고 선택이 없음'); }
  /* 팀 빌딩: 지명 경로(직접·자동)와 그때 판단 */
  { where='영입 판단'; const r=await ev(()=>{ const p=playersOf(G.user).find(q=>q.acq&&q.acq.k==='fd'&&!q.acq.auto); if(!p)return null; return {lab:originLabel(p.acq), j:typeof acqJudge==='function'?acqJudge(p.acq):''}; });
    if(r&&(!/지명/.test(r.lab)||!/추정/.test(r.j)))add('영입 판단','데려온 길에 지명 경로·그때 추정이 없음: '+JSON.stringify(r)); }
  /* 리더십 변화 이력: 주장 교체(사유·전임·기강 변화)가 리더십 화면에 쌓인다 */
  { where='리더십 이력'; const r=await ev(()=>{ team(G.user).cap=null; electCaptain(G.user,'점검'); const h=leadCard(); return {hist:/리더십 변화/.test(h),cl:/기강 \d+→\d+/.test(h)}; });
    if(r&&(!r.hist||!r.cl))add('리더십','리더십 화면에 주장 교체 이력·기강 변화가 없음: '+JSON.stringify(r)); }
  /* 감독·코치 중도 재계약, 코치 승격 버튼 */
  { where='감독·코치 계약'; const r=await ev(()=>{
      const C=G.coach[G.user], coach=C.pc, head=C.hc, prev=UI.cprom, mgrv=UI.it?.mgrv;
      try{
        const candidate=coach||withRng(rngHash('ui-coach-contract',G.year,G.user),()=>mkCoach('pc'));
        C.pc={...candidate,age:45,yrs:2,jy:G.year,cs:G.year,prY:null,extY:null,sisAway:null,
          cpTrack:candidate.cpTrack?{...candidate.cpTrack,farm:G.year-1}:null};
        C.hc=null; UI.cprom=null; UI.it={...UI.it,mgrv:'cur'};
        // The incumbent can refuse this promotion. Exercise the real terms
        // and markup for both preferences without changing the saved coach.
        const profile=staffProfile(C.pc,'coach');
        C.pc.staff={...profile,identity:C.pc.id,pref:'hc'};
        const h=coachSlot('pc'), mb=mgrBody();
        const id='ui-contract-pc';
        C.pc={...C.pc,id,role:'pc',staff:{...profile,identity:id,pref:'pc'},
          ab:{...cAb(C.pc),com:30,ana:30,stf:90,sta:90,ctl:90}};
        const refused=coachSlot('pc');
        const denied=cRoleTerms(C.pc,'hc').no&&!refused.includes('data-a="cpromAsk"')&&refused.includes('data-a="extCoach"');
        return {denied,pro:/data-a="cpromAsk" data-v="pc"/.test(h)&&/수석코치(\(으\))?로 승격/.test(h),
          ext:/data-a="extCoach" data-v="pc:1"/.test(h),mext:/연장/.test(mb)};
      }finally{ C.pc=coach; C.hc=head; UI.cprom=prev; UI.it.mgrv=mgrv; }
    });
    if(!r||!r.pro||!r.denied||!r.ext||!r.mext)add('감독·코치 계약','코치 승격 수락·거절 또는 코치·감독 연장 표시 오류: '+JSON.stringify(r)); }
  /* 야인이어도 단장 탭(경력·재임 기간 결산)은 볼 수 있다 */
  { where='야인 경력'; const r=await ev(()=>{ const u0=G.unemp, t0=UI.tab, c0=G.myC; G.unemp={y:G.year,msg:'점검',since:G.day,from:G.user}; G.myC=Object.assign({},c0||{},{tid:null,stints:[{tid:G.user,y0:G.year-1,y1:G.year,how:'경질'}],seas:[{y:G.year-1,tid:G.user,rank:4,w:75,l:64,ch:0}]}); UI.tab='me'; let h=''; try{ h=tabBody(); }finally{ G.unemp=u0; UI.tab=t0; G.myC=c0; } return {blk:/야인입니다/.test(h),car:/시즌별 경력/.test(h)}; });
    if(r&&(r.blk||!r.car))add('야인 경력','야인 상태에서 단장 경력 화면을 볼 수 없음: '+JSON.stringify(r)); }
  /* 내가 꾸린 팀: 요약 줄(취임 당시 선수·주전 나이·계약 결정), 주전 구성, 재임 시즌별 성과, 영입 성과에 상태·계약 */
  { where='재임 성과'; const r=await ev(()=>{ const h=teamBuildView(); return {k:/취임 당시 선수/.test(h)&&/주전 평균 나이/.test(h)&&/계약 결정/.test(h),c:/주전 구성/.test(h),s:/재임 시즌별 성과/.test(h),st:/<th>상태<\/th>/.test(h)&&/<th>계약<\/th>/.test(h)}; });
    if(r&&(!r.k||!r.c||!r.s||!r.st))add('재임 성과','내가 꾸린 팀에 요약·주전 구성·시즌별 성과·상태 칸이 없음: '+JSON.stringify(r)); }
  /* 성장 화살표 설명은 화면 숫자 기준(내부 값 47→48이 아니라 61→62처럼) */
  { where='성장 화살표'; const r=await ev(()=>{ const p=domestic(G.user).find(q=>!q.isP&&!q.prospect); if(!p)return null; const s0=p.rS; const old={...p.r}; for(const k of ['con','pow','eye'])old[k]-=2.6; p.rS=[{d:G.day-10,r:old}];
      UI.ptab='abil'; A.player(p.id); /* 성장 화살표는 능력 탭(전체 화면 프로필 개편 뒤) */ const el=[...document.querySelectorAll('#sheet .dar')].filter(x=>x.getAttribute('title')); const bad=el.filter(x=>{ const m=(x.getAttribute('title')||'').match(/(\d+) → (\d+)/); if(!m)return true; const n=+(x.textContent.replace(/[^0-9]/g,'')); const shown=+(((x.parentElement||{}).querySelector?x.parentElement.querySelector('b.rc'):null)||{textContent:'-1'}).textContent; return Math.abs(+m[2]-+m[1])!==n||+m[2]!==shown; }).length; closeSheets(); UI.ptab=null; p.rS=s0; return {n:el.length,bad}; });
    if(r&&(!r.n||r.bad))add('성장 화살표','성장 화살표 숫자와 설명 숫자가 다른 기준: '+JSON.stringify(r)); }
  /* 연도별 시즌 요약: '우리 팀' 대신 지금 구단 이름, 내 재임 구단 기록은 따로 */
  { where='시즌 요약'; const r=await ev(()=>{ if(!G.history.length)return null; const h=seasonSummary(); return {our:/<th>우리 팀<\/th>/.test(h),nm:h.includes(`<th>${tshort(G.user)}</th>`),mine:/내 재임 구단/.test(h)}; });
    if(r&&(r.our||!r.nm||!r.mine))add('시즌 요약','연도별 시즌 요약에 우리 팀 제목이 남거나 내 재임 구단 칸이 없음: '+JSON.stringify(r)); }
  /* 중계 볼카운트 신호등: 볼 3·스트라이크 2·아웃 2 칸, 투구 결과마다 카운트가 바뀐다(파울은 2스트라이크에서 그대로) */
  { where='볼카운트'; const r=await ev(()=>{ if(typeof cCountAfter!=='function')return {fn:false}; const a=cCountAfter({b:1,s:1,res:'볼'}), b=cCountAfter({b:3,s:2,res:'파울'}), c=cCountAfter({b:0,s:1,res:'헛스윙'}); const i=G.games.findIndex(g=>g.pbp&&g.pbp.length); let mk=null; if(i>=0){ A.cast(i); const el=document.getElementById('cs-bso'); mk=!!el&&el.querySelectorAll('#cs-B i').length===3&&el.querySelectorAll('#cs-S i').length===2&&el.querySelectorAll('#cs-Ob i').length===2; A.castClose(true); }
      return {fn:true,ok:a.b===2&&a.s===1&&b.b===3&&b.s===2&&c.s===2,mk}; });
    if(r&&(!r.fn||!r.ok||r.mk===false))add('볼카운트','중계에 볼카운트 신호등이 없거나 카운트 계산이 틀림: '+JSON.stringify(r)); }
  /* 떠난 선수: 보관된 기록으로 선수 창이 열린다(시즌 결산 리더 버튼이 막히던 문제) */
  { where='떠난 선수'; const r=await ev(()=>{ if(typeof archSheet!=='function')return {fn:false}; const id=-987654; G.arch=G.arch||{}; G.arch[id]={id,name:'점검선수',isP:false,pos:'1B',why:'해외 진출',y:G.year,t:G.user,rows:[{y:G.year-1,t:G.user,pa:500,ab:450,h:130,d:25,tr:2,hr:20,bb:45,so:90,war:3.1}]};
      A.player(id); const h=(document.querySelector('#sheet')||{}).textContent||''; closeSheets(); delete G.arch[id]; return {fn:true,ok:/점검선수/.test(h)&&/해외 진출/.test(h)&&/3\.1/.test(h)}; });
    if(r&&(!r.fn||!r.ok))add('떠난 선수','떠난 선수 기록 창이 열리지 않음: '+JSON.stringify(r)); }
  /* 감독 화면: 추구하는 야구와 원하는 역할, 주전 중 맞는 선수 */
  { where='감독 야구'; const r=await ev(()=>{ const m=G.mgr[G.user]; if(!m||m.interim)return null; const o={small:m.small,dfn:m.dfn}; m.small=85; m.dfn=50; const h=mgrBody(); m.small=o.small; m.dfn=o.dfn; return {a:/추구하는 야구/.test(h),b:/주전 \d+\/\d+명/.test(h)}; });
    if(r&&(!r.a||!r.b))add('감독 야구','감독 화면에 추구하는 야구·원하는 역할 현황이 없음: '+JSON.stringify(r)); }
  /* 단장 카드: 능력 4가지와 재임 성적 */
  { where='단장 카드'; const r=await ev(()=>{ const t=G.teams.find(x=>x.id!==G.user); const h=gmCard(t,true); return {ab:/보는 눈/.test(h)&&/협상/.test(h)&&/설계/.test(h)&&/재정/.test(h),rec:/재임/.test(h)}; });
    if(r&&(!r.ab||!r.rec))add('단장 카드','단장 카드에 능력·재임 성적이 없음: '+JSON.stringify(r)); }
  /* 소식 '자세히'는 펼친 상태를 기억한다(스크롤·다시 그리기에 닫히지 않게), 끝난 인터뷰 요청은 읽은 소식으로 */
  /* Completed interviews are also drawn in the sheet and fan posts. Use the answer shape recorded by ivAnswer. */
  const finishedInterview={done:true,k:'preseason',outlet:'점검일보',rep:'점검',d:{},qs:[],i:1,
    ans:[{q:'이번 시즌은 어땠나요?',a:'다음 시즌을 잘 준비하겠습니다.',tone:'차분',rep:'점검',outlet:'점검일보',fx:{fan:0,press:0}}]};
  { where='소식 자세히'; const r=await ev(iv=>{ const m={id:'zz1',from:'점검',subj:'[인터뷰 요청] 점검',body:Array.from({length:8},(_,i)=>'줄 '+i).join('\n'),acts:[],day:G.day,read:false}; G.mail.unshift(m); const iv0=G.iv; G.iv={...iv,id:999,day:G.day,exp:G.day+3};
      try{ const h=mailCard(m); render(); return {k:/details class="mfold" data-k="mf:zz1"/.test(h),rd:m.read}; }
      finally{ G.iv=iv0; G.mail=G.mail.filter(x=>x!==m); } },finishedInterview);
    if(r&&(!r.k||!r.rd))add('소식','자세히 펼침 기억 또는 끝난 인터뷰 읽음 처리 안 됨: '+JSON.stringify(r)); }
  /* 리그 소식: 종류별로 골라 보기(구단 사정 등) */
  { where='리그 소식'; const r=await ev(()=>{ G.wire=G.wire||[]; G.wire.unshift({d:G.day,k:'구단 사정',t:'점검 구단 사정',tid:null}); const h=wireView(); G.wire.shift(); return /data-a="wk"/.test(h)&&/구단 사정/.test(h); });
    if(r===false)add('리그 소식','리그 소식에 종류별 보기가 없음'); }
  /* 트레이드 비교: 선발을 보내면 빠지는 선발과 선발 가능 인원 변화가 보인다 */
  { where='트레이드 비교 선발'; const r=await ev(()=>{ const sp=spRot(rosterList(G.user))[2]; /* 1군 선발 로테이션 안의 선수(2군·엔트리 밖 선발은 로테이션 변화가 없다) */ if(!sp)return null; const tid=G.teams.find(t=>t.id!==G.user).id; const x=spSwap(tid,[sp.id],[]); const h=tradeInsight(tid,[sp.id],[]); const x2=spSwap(tid,[sp.id],[]); if(x&&!x2)return {line:false,why:'tradeInsight 뒤 spSwap이 바뀜(상태 변경)'}; return {line:/선발 가능 \d+명 → \d+명/.test(h)&&!!x&&x.n1===x.n0-1&&h.includes(esc(spSwapTxt(x))),why:x?(x.n0+'→'+x.n1+' 빠짐 '+x.out.map(o=>o.p.name).join(',')+' / 고른 선발 '+sp.name+' / 줄 '+((h.match(/선발진:[^<]*/)||[''])[0])):'spSwap 없음'}; }); /* 고른 선발이 상위 5명이 아니면(역할 재배정 등) 이름 대신 인원 변화로 본다 */
    if(r&&!r.line)add('트레이드 비교','선발을 보낼 때 빠지는 선발·선발 인원 변화가 없음: '+(r.why||'')); }
  /* old→new: search hides hard blocks by default. Verify exact IDs and counts with and without the filter. */
  { where='선수 찾기 전체'; const r=await ev(()=>{
      const opts={findName:'',findAge:0,findSal:0,findMil:'all',findPos:'all',findTeam:'all',findSort:'cur',findT:null,findM:null,findBlk:'all',findNT:'hide'};
      const keep=Object.fromEntries([...Object.keys(opts),'_findPool'].map(k=>[k,UI[k]]));
      try{
        Object.assign(UI,opts);
        const all=Object.values(G.players).filter(p=>p.team!=null&&p.team!==G.user&&!p.foreign&&!p.ys&&!(p.joinY>G.year));
        const ids=ps=>ps.map(p=>p.id).sort((a,b)=>a-b).join(',');
        const view=(mode,expected)=>{
          UI.findNT=mode;
          const h=tcFind(), m=h.match(/조건에 맞는 (\d+)명|검색 결과 <b>(\d+)명/);
          const hidden=all.length-expected.length;
          return {count:m?+(m[1]||m[2]):null,n:expected.length,exact:ids(UI._findPool)===ids(expected),
            notice:!hidden||h.includes('트레이드 불가 '+hidden+'명 숨김')};
        };
        const filtered=view('hide',all.filter(p=>!tradeHard(p))), full=view('show',all);
        UI.findSort='velo';
        const h=tcFind(), P=UI._findPool;
        /* 12-12 old→new: true velocity → our scouts' observed average, missing reports last. */
        const speeds=P.map(p=>reportVelocity(p,scoutReport(p))?.avg??null);
        return {filtered,full,opt:/data-list-action="findSort"/.test(h)&&/<option value="velo"/.test(h),
          allP:P.length>0&&ids(P)===ids(all.filter(p=>p.isP)),sorted:speeds.every((v,i)=>!i||v===null||(speeds[i-1]!=null&&speeds[i-1]>=v))};
      }finally{Object.assign(UI,keep);}
    });
    if(r){
      for(const v of [r.filtered,r.full])if(v.count!==v.n||!v.exact||!v.notice)add('선수 찾기','인원·선수·제외 안내 불일치 '+JSON.stringify(v));
      if(!r.opt||!r.allP||!r.sorted)add('선수 찾기','구속 순 정렬이 안 됨');
    } }
  /* 다년계약 협상: 기간만 바꾸면 금액도 따라가고, 직접 고친 금액은 유지 표시. 병역·적용 시즌 */
  { where='다년계약 기간 변경'; const r=await ev(()=>{ closeSheets(); A.tab('roster'); const L=playersOf(G.user).filter(p=>canExtend(p)).sort((a,b)=>ovr(b)-ovr(a)); const p=L.find(q=>milFree(q))||L[0]; if(!p)return {skip:1};
      A.player(p.id); A.ngtOpen('ext:'+p.id); const y0=UI.ngt.T.years, y1=y0===2?5:2; const t0=UI.ngt.T.annual+UI.ngt.T.bonus; A.ngtSet('years:='+y1); const t1=UI.ngt.T.annual+UI.ngt.T.bonus; const diff=ngtExtDem(p,y0)!==ngtExtDem(p,y1);
      A.ngtSet('annual:50'); const a2=UI.ngt.T.annual, b2=UI.ngt.T.bonus; A.ngtSet('years:='+y0); const kept=UI.ngt.T.annual===a2&&UI.ngt.T.bonus===b2; const tx=(document.querySelector('#sheet')||{}).textContent||'';
      closeSheets(); return {auto:!diff||t1!==t0,kept,note:/금액은 그대로/.test(tx),mil:!milFree(p)||/병역/.test(tx),seas:/적용 시즌/.test(tx)}; });
    if(r&&r.skip)add('다년계약','점검할 연장 대상이 없음'); else if(r){ if(!r.auto)add('다년계약','기간만 바꿨는데 제안 금액이 그대로'); if(!r.kept||!r.note)add('다년계약','직접 정한 금액 유지 표시가 없음'); if(!r.mil)add('다년계약','협상창에 병역 상태가 없음'); if(!r.seas)add('다년계약','협상창에 적용 시즌이 없음'); } }
  /* 경기 요약: 8회까지 앞서다 9회에 뒤집힌 경기는 빈타가 아니라 역전패, 선발 호투 무산을 함께 */
  { where='경기 요약 전환점'; const r=await ev(()=>{ const o=G.teams.find(t=>t.id!==G.user); const g={home:G.user,away:o.id,hs:1,as:4,line:{h:[0,0,0,0,0,0,0,1,0],a:[0,0,0,0,0,0,0,0,4]},box:{h:{pit:[{id:0,n:'점검선발',outs:24,er:0,so:8}],bat:[{h:5},{h:3}]},a:{pit:[],bat:[]}}}; const c=gameChar(g); return {k:c&&c.k,t:c&&c.t,sub:c&&c.sub}; });
    if(r&&(r.k!=='blown'||!/호투/.test(r.sub||'')||!/8안타/.test(r.sub||'')))add('경기 요약','9회 역전패를 전환점으로 알리지 않음: '+JSON.stringify(r)); }
  /* 성적 표본: 적은 타석의 OPS 옆에 타석 수와 '적은 표본' */
  { where='성적 표본'; const r=await ev(()=>{ const p=Object.values(G.players).find(q=>!q.isP&&q.team!=null&&(curLine(q)||{}).pa>=150); if(!p)return null; const h=curLine(p); const h2={}; for(const k in h)h2[k]=typeof h[k]==='number'&&k!=='y'?Math.round(h[k]/25):h[k]; const keep=curLine; curLine=()=>h2; let html=''; try{ html=pcRec(p,false); }finally{ curLine=keep; } return {pa:/\d+타석/.test(html),tag:/적은 표본/.test(html)}; });
    if(r&&(!r.pa||!r.tag))add('성적 표본','적은 타석의 OPS 옆에 타석 수·적은 표본 표시가 없음'); }
  /* 동률: 공동 선두가 여럿이면 모두 셈 */
  { where='공동 선두'; const r=await ev(()=>{ const keep=standOrder; const fake=G.teams.map((t,i)=>({tid:t.id,w:i<5?1:0,l:i<5?0:1,t:0})); standOrder=()=>({order:fake,live:true,y:G.year}); let h=''; try{ h=miniStand(); }catch(e){ h='ERR '+e.message; } finally{ standOrder=keep; } return {ok:/등 5개 구단 공동 선두/.test(h),h:h.slice(0,80)}; });
    if(r&&!r.ok)add('순위','5개 구단 동률인데 두 팀만 공동 선두로 표시: '+r.h); }
  /* 드래프트: 카드와 아마 프로필의 최고 구속이 같고, 관심 목록은 내 보드(순위 이동·메모·고려 라운드·확인할 것) */
  { where='드래프트 보드'; const r=await ev(()=>{ const pool=draftPool(); const pp=pool.find(q=>q.isP); if(pool.length<2||!pp)return null; const out={};
      const cell=(statCells(pp).match(/최고 구속<\/span><b[^>]*>(\d+)/)||[])[1]; closeSheets(); A.player(pp.id); const sh=((document.querySelector('#sheet')||{}).textContent||''); const prof=(sh.match(/최고 구속(\d+)km/)||[])[1]; closeSheets(); out.velo=cell&&cell===prof; out.dbg=cell+'/'+prof;
      const keep=G.shortlist; G.shortlist=[pool[0].id,pool[1].id]; UI.df={pos:'all',typ:'all',reg:'all',star:false,sort:'rk',seg:'mine',more:20}; const h=draftBoard(); out.board=/data-a="dmemo"/.test(h)&&/data-a="drdB"/.test(h)&&/data-a="dchk"/.test(h);
      if(A.dmove){ A.dmove(pool[1].id+':-1'); out.mv=G.shortlist[0]===pool[1].id; } G.shortlist=keep; UI.df.seg='board'; return out; });
    if(r){ if(!r.velo)add('드래프트','후보 카드와 아마 프로필의 최고 구속이 다름 '+r.dbg); if(!r.board||!r.mv)add('드래프트','관심 목록에 내 순위·메모·고려 라운드·확인할 것이 없음'); } }
  /* 면담: 다시 열면 최근 면담 기록이 보인다 */
  { where='면담 기록'; const r=await ev(()=>{ const p=playersOf(G.user)[0]; if(!p)return null; const keep=p.talkLog; p.talkLog=[{d:G.day,k:'ask',a:'점검 답변'}]; closeSheets(); A.meetOpen('pl:'+p.id); const tx=(document.querySelector('.meet-page')||{}).textContent||''; A.meetClose(); closeSheets(); p.talkLog=keep; return /최근 면담/.test(tx)&&/점검 답변/.test(tx); });
    if(r===false)add('면담','다시 열면 최근 면담 기록이 안 보임'); }
  /* 코치: 훈련 화면 담당 코치 육성력이 코치진 화면과 같은 척도, 코치 카드에 세부 능력 */
  { where='코치 카드'; const r=await ev(()=>{ const p=playersOf(G.user).find(q=>!q.foreign&&q.age<=28&&q.isP); if(!p)return null; const f=trnPlan(p),k=TRN[trnG(p)][f]?.k[0]||(p.isP?'stf':'con');const h=trnCard(p); const keep=UI.coachCards; UI.coachCards=1; const sl=coachView(); UI.coachCards=keep; return {dev:/지도 수준/.test(h)&&h.includes('>'+dv(coachToolV(p,k))+'<'),card:/st-list/.test(sl)&&/세부 능력/.test(coachSlot(CKEYS.find(k=>coachesOf(G.user)[k])))} /* 코치진은 표, 세부 능력은 이름을 눌러 여는 카드 */; });
    if(r){ if(!r.dev)add('코치','훈련 화면 지도 수준이 실제 분야별 코칭 계산과 불일치'); if(!r.card)add('코치','코치 카드에 세부 능력이 없음'); } }
  /* 감독과의 호흡: 투구 수는 실제 집계한 경기 수로, 부담 큰 투수를 따로 */
  { where='투수 관리 표시'; const r=await ev(()=>{ const m=G.mgr[G.user]; if(!m||m.interim)return null; const u=mgrUseStats(); const h=mgrBondView(); return {n:u.n!=null&&(u.n===0||h.includes('최근 '+u.n+'경기')),heavy:/부담 큰 투수/.test(h)}; });
    if(r){ if(!r.n)add('감독','선발 투구 수가 실제 집계 경기 수로 표시되지 않음'); if(!r.heavy)add('감독','최근 부담 큰 투수 목록이 없음'); } }
  /* 훈련 목록: 코치 평가와 실전 확인을 나눠 표시 */
  { where='훈련 목록'; const r=await ev(()=>{ const p=domestic(G.user).find(q=>q.age<=26&&!q.ys&&!(q.joinY>G.year)); if(!p)return null; const keep=G.trn&&G.trn[p.id]; trnSet(p.id,p.isP?'ctl':'con'); UI.it=UI.it||{}; UI.it.trnv=p.isP?'P':'B'; const h=trnListBody(); if(keep)G.trn[p.id]=keep; else delete G.trn[p.id]; return /코치 평가/.test(h)&&/실전/.test(h); });
    if(r===false)add('훈련','훈련 목록에 코치 평가와 실전 확인이 나뉘어 있지 않음'); }
  /* 외국인 후보: 관찰 명단과 선수 화면의 올해 예상이 같고, 관찰 진행·평가 신뢰도·미확인 항목을 나눠 보여 준다 */
  { where='외국인 예상 통일'; const r=await ev(()=>{ const p=(G.fmarket||[]).map(id=>G.players[id]).find(q=>q&&q.foreign==='용병'&&q.team==null&&q.isP); if(!p)return null; const keep=G.fwatch; G.fwatch=[{id:p.id,k:48}];
      const cv=curView(p); const pj=projKBO(p,cv.v,cv.sd); const h=fwatchBox(false); const box=fsBox(p,scoutReport(p)); G.fwatch=keep;
      return {same:!pj||h.includes('올해 예상 ERA '+pj.mid),box:/현장 관찰/.test(box)&&/종합 평가 신뢰도/.test(box)&&/미확인/.test(box)&&!/정밀 조사/.test(box)}; });
    if(r){ if(!r.same)add('외국인','관찰 명단과 선수 화면의 올해 예상 ERA가 다름'); if(!r.box)add('외국인','관찰 진행·평가 신뢰도·미확인 항목이 나뉘어 있지 않음'); } }
  /* 위임: 위임 처리와 기한 만료 처리를 나누고, 규칙은 화면 척도로. 달력에 상무 마감·재논의일. 창단 드래프트 나이 드롭다운 */
  { where='위임·달력'; const r=await ev(()=>{ const keep=G.autoLog; G.autoLog=[{d:G.day,t:'점검 위임',c:'처리',r:'',k:'x',why:'deleg'},{d:G.day,t:'점검 만료',c:'기본안',r:'',k:Object.keys(EV_NAME)[0],why:'exp'}]; const dk=G.deleg; G.deleg={}; const h=authView(); G.autoLog=keep; G.deleg=dk;
      const cal=calEvents(KD(4,14)).some(e=>/상무 지원 마감/.test(e.t)); let re=true; const m=G.mgr[G.user]; if(m&&!m.interim){ const D=mgrDir(); const k0=D.arm; D.arm={ok:false,mid:m.id,day:G.day,rel0:m.rel}; re=calEvents(G.day+30).some(e=>/재논의/.test(e.t)); if(k0)D.arm=k0; else delete D.arm; }
      return {split:/위임에 따라 처리한 일/.test(h)&&/기본안이 적용된 일/.test(h)&&/data-a="evGive"/.test(h),scale:!/능력 55 이상/.test(h)&&!/능력 4 이상/.test(h),cal,re}; });
    if(r){ if(!r.split)add('위임','위임 처리와 기한 만료 처리가 섞여 있음'); if(!r.scale)add('위임','위임 규칙의 능력 기준이 화면 척도와 다름'); if(!r.cal)add('달력','달력에 상무 지원 마감이 없음'); if(!r.re)add('달력','달력에 감독 재논의 가능일이 없음'); } }
  /* 거래 돈 표시: 올해 연봉 변화·내년·확정 잔여 보장액을 나누고, 예산 여유가 그대로면 이유. 다년계약 협상: 연도별 지출과 계약 후 상한 합계 */
  { where='거래 돈 표시'; const r=await ev(()=>{ const me=domestic(G.user).filter(p=>!p.ys).sort((a,b)=>b.sal-a.sal)[2]; const o=G.teams.find(t=>t.id!==G.user); const op=domestic(o.id).filter(p=>!p.ys)[0]; if(!me||!op)return null; const h=dealMoney([me.id],[op.id]);
      let ext=true; const L=playersOf(G.user).filter(p=>canExtend(p)); if(L.length){ closeSheets(); A.player(L[0].id); A.ngtOpen('ext:'+L[0].id); const tx=(document.querySelector('#sheet')||{}).textContent||''; ext=/연도별 (현금 )?지출/.test(tx)&&/상한 합계/.test(tx); UI.ngt=null; closeSheets(); }
      return {h:/확정 잔여 보장액/.test(h)&&/내년/.test(h),ext}; });
    if(r){ if(!r.h)add('트레이드','거래 돈 표시가 올해·내년·확정 보장액으로 나뉘지 않음'); if(!r.ext)add('다년계약','협상창에 연도별 지출·계약 후 상한 합계가 없음'); } }
  /* 선수단 목록: 능력 열(우리 평가 범위), 표시 범위 1군/2군/전체, 성적 기준 올 시즌/지난 시즌/통산 */
  { where='선수단 열·범위·시즌'; const r=await ev(()=>{ closeSheets(); const keep={seg:UI.seg,rscope:UI.rscope,rsea:UI.rsea,rosterTeam:UI.rosterTeam,rlayout:UI.rlayout,rpos:UI.rpos,rstf:UI.rstf,it:UI.it};
      Object.assign(UI,{seg:'bat',rosterTeam:G.user,it:{...UI.it,roster:'list'},rlayout:'table',rpos:{bat:'all',pit:'all'},rstf:'all'});
      const abil=['t_stf','t_ctl','velo'].every(k=>rcolAll(true).some(x=>x[0]===k))&&['t_def','t_spd','t_pow'].every(k=>rcolAll(false).some(x=>x[0]===k));
      // A group heading with a count → a slot cell per player. Check the actual IDs in all three views.
      // 12-13 old→new: role-only title → role and position. Check the starters by ID too.
      const depth=gpShowDepth(G.user);
      const ids=L=>L.map(p=>String(p.id)).sort().join(',');
      const expected=ids(depth.futB),starters=ids(depth.order||depth.start);
      const view=sc=>{
        UI.rscope=sc;
        const box=document.createElement('template');box.innerHTML=rosterView();
        const table=box.content.querySelector('table.rt'),select=box.content.querySelector('select[data-list-action="rscope"]');
        const rows=[...table.querySelectorAll('tr[data-a=player]')];
        const group=label=>rows.filter(row=>{
          const slot=row.querySelector('.rslot');
          return slot&&slot.textContent&&slot.title===label+' · '+slot.textContent;
        }).map(row=>row.dataset.v).sort().join(',');
        const futures=group('2군');
        return {futures,values:[...select.options].map(o=>o.value).join(','),selected:select.value,
          first:group('주전'),season:!!box.content.querySelector('[data-list-action="rsea"]')};
      };
      let one,two,all,prev;
      try{one=view('one');two=view('two');all=view('all');UI.rsea='prev';prev=rosterView();}
      finally{Object.assign(UI,keep);}
      const scope=one.values==='one,two,all'&&one.selected==='one'&&two.selected==='two'&&all.selected==='all'&&
        !!starters&&one.first===starters&&!one.futures&&!two.first&&two.futures===expected&&all.first===starters&&all.futures===expected;
      return {abil,scope,sea:one.season&&prev.includes(String(statY()-1))}; });
    if(r){ if(!r.abil)add('선수단','열 설정에 능력 항목(구위·제구·구속·수비·주력·파워)이 없음'); if(!r.scope)add('선수단','1군/2군/전체 표시 범위가 없음'); if(!r.sea)add('선수단','성적 기준(올 시즌/지난 시즌/통산) 선택이 없음'); } }
  /* 선수 비교(같은 시즌·같은 군), 열 구성을 내 보기로 저장 */
  { where='선수 비교·보기 저장'; const r=await ev(()=>{ const L=playersOf(G.user).filter(p=>p.isP).slice(0,2); if(L.length<2||typeof pcmpView!=='function')return {cmp:false,sv:typeof rcolPanel==='function'&&/data-a="rvSave"/.test(rcolPanel(false))}; UI.pcmp=[]; L.forEach(p=>A.pcmpTg(String(p.id))); const h=pcmpView(); UI.pcmp=[];
      return {cmp:L.every(p=>h.includes(p.name))&&/같은 시즌/.test(h)&&/평가 확신도/.test(h),sv:/data-a="rvSave"/.test(rcolPanel(false))}; });
    if(r){ if(!r.cmp)add('선수 비교','선수 2~3명을 같은 조건으로 비교할 수 없음'); if(!r.sv)add('선수단','열 구성을 내 보기로 저장할 수 없음'); } }
  /* 선수별 장기 연봉표, 리그 분포 산점도 */
  { where='장기 연봉표·리그 분포'; const r=await ev(()=>{ const g=typeof contractGrid==='function'?contractGrid():''; const d=typeof distView==='function'?distView():'';
      return {grid:/확정 합계/.test(g)&&/(협상 예상|FA|확정)/.test(g),dist:/<svg/.test(d)&&/data-a="player"/.test(d)&&/data-a="dsAx"/.test(d)}; });
    if(r){ if(!r.grid)add('연봉표','선수별 장기 연봉표가 없음'); if(!r.dist)add('리그 분포','리그 분포 산점도가 없음'); } }
  /* 데이터: 구단 지표(득점×실점·피타고리안·경기 흐름), 선수 리그 백분위 */
  { where='데이터 차트'; const r=await ev(()=>{ const keepTl=G.sea&&G.sea.tl; if(G.sea)G.sea.tl=G.teams.map((t,i)=>Array.from({length:6},(_,j)=>[j%2?1:-1,3+i%4,2+j%3,j%2,(i+1)%G.teams.length,G.day])); const tv=typeof teamDataView==='function'?teamDataView():''; if(G.sea)G.sea.tl=keepTl; const p=playersOf(G.user).find(q=>!q.isP&&!hideOvr(q)); const pc=p&&typeof pctCard==='function'?pctCard(p):'';
      return {team:/피타고리안/.test(tv)&&/득점/.test(tv),pct:/리그 백분위/.test(pc)}; });
    if(r){ if(!r.team)add('데이터','구단 지표(득점·실점·피타고리안) 화면이 없음'); if(!r.pct)add('데이터','선수 리그 백분위 카드가 없음'); } }
  /* 좌우 상대 비교·이동 구간 추세 카드 */
  { where='좌우·추세'; const r=await ev(()=>{ const p=playersOf(G.user).find(q=>!q.isP); if(!p||typeof splitCard!=='function'||typeof rollCard!=='function')return {ok:false}; const k1=p.spl, k2=p.gl; p.spl={y:G.year,L:[60,52,15,24,6,12,2],R:[120,104,30,50,12,20,4]}; p.gl={y:G.year,g:Array.from({length:40},(_,i)=>[G.day-40+i,4,4,1,2,0,1,0])};
      const h1=splitCard(p), h2=rollCard(p); p.spl=k1; p.gl=k2; return {ok:/좌투수/.test(h1)&&/타석/.test(h1)&&/<svg/.test(h2)}; });
    if(r&&!r.ok)add('기록','좌우 상대 비교나 이동 구간 추세 카드가 없음'); }
  /* 구장 효과 표, 타구 분포도 */
  { where='구장·타구 분포'; const r=await ev(()=>{ const pv=typeof parkView==='function'?parkView():''; const p=playersOf(G.user).find(q=>!q.isP); if(!p||typeof sprayCard!=='function')return {park:/구장/.test(pv),spr:false}; const k=p.spr; p.spr={y:G.year,z:{LF:[30,12,5,2],CF:[25,8,3,1],RF:[15,5,2,0],SS:[20,5,0,0],'3B':[12,3,0,0],'2B':[14,3,0,0],'1B':[8,2,0,0]},t:{GB:[54,13],LD:[25,17],FB:[40,8],PU:[5,0]}}; const h=sprayCard(p); p.spr=k;
      return {park:/홈런 지수/.test(pv)&&/득점 지수/.test(pv),spr:/<svg/.test(h)&&/땅볼/.test(h)}; });
    if(r){ if(!r.park)add('구장','구장 효과(설정·관측) 표가 없음'); if(!r.spr)add('타구','타구 분포도가 없음'); } }
  /* 창단 지명 직후 카드: 올해 예상 역할과 함께 장래성(3년 뒤 예상 역할·등급)을 보여 준다(사용자 2026-11-01 19:39: 장래 주전급인지 안 뜸) */
  { where='창단 지명 카드'; const r=await ev(()=>{ if(!G.fd||typeof revView!=='function')return null; const p=playersOf(G.user).find(q=>q.fdPool||(G.fd.picks||[]).some(x=>x.pid===q.id&&x.tid===G.user)); if(!p)return null; const keep=UI.rev; UI.rev={pid:p.id,rd:1,no:1,n:1,open:true}; const h=revView(); UI.rev=keep; const cur=fdRole(p,ovr(p)), fut=fdRole(p,fdPotEst(p)); return {fut:/장래성 · 최대 예상/.test(h),role:/올해 예상 역할/.test(h),ord:FD_ROLE_RANK(fut)>=FD_ROLE_RANK(cur)&&h.indexOf(cur)>=0,cur,futR:fut}; });
    if(r){ if(!r.fut)add('창단 지명','지명 직후 카드에 장래성(최대 예상)이 없음'); if(!r.role)add('창단 지명','올해 예상 역할과 장래를 구분하지 않음'); if(!r.ord)add('창단 지명','올해 역할(실제 능력 기준)과 장래 역할이 맞지 않음: '+r.cur+' → '+r.futR); } }
  /* 리그 분포 확장(사용자 문서 2026-11-01 20:06): 가로·세로 축 따로 선택, 같은 지표 양축 금지, 포지션 필터, 표시 선수 평균선, 이상치를 가장자리로 붙이지 않음, 기록 없는 선수 제외 안내 */
  { where='리그 분포 축 선택'; const r=await ev(()=>{ if(typeof distView!=='function')return null; const keep={g:UI.dsG,x:UI.dsX,yk:UI.dsYk,pos:UI.dsPos,ax:UI.dsAx,min:UI.dsMin}; const out={};
      UI.dsG='B'; UI.dsAx=null; UI.dsMin=0; UI.dsX='ops'; UI.dsYk='sb'; let h=distView(); out.sel=/data-[ak]="dsX"/.test(h)&&/data-[ak]="dsYk"/.test(h)&&/data-a="dsAx"/.test(h); /* 축 선택은 버튼 줄(optRow: data-k) */ out.lab=/OPS와 도루/.test(h); out.mean=/표시 선수 평균/.test(h); out.pre=['obp_slg','bb_k','sal_war'].every(k=>h.indexOf('data-a="dsAx" data-v="'+k+'"')>=0); render(); out.bnav=!!document.querySelector('.bnav [data-a="tab"][data-v="league"], .fmside [data-a="tab"][data-v="league"]'); /* PC는 왼쪽 주 메뉴에 */ { const B=[...document.querySelectorAll('.bnav .in > button')]; const tops=new Set(B.map(x=>Math.round(x.getBoundingClientRect().top))); out.bnavRow=tops.size<=1; }
      const pts=[...h.matchAll(/data-v="(\d+)" data-x="([-\d.e]+)" data-y="([-\d.e]+)"><title>[^<]*<\/title><circle cx="([\d.]+)"/g)].map(m=>({id:+m[1],vx:+m[2],cx:+m[4]})); out.n=pts.length;
      const S=[...pts].sort((a,b)=>b.vx-a.vx); out.edge=S.length>2&&!(S[0].vx>S[1].vx+1e-9&&S[0].cx<=S[1].cx+1e-6)&&!(S[S.length-1].vx<S[S.length-2].vx-1e-9&&S[S.length-1].cx>=S[S.length-2].cx-1e-6);
      UI.dsX='war'; UI.dsYk='war'; h=distView(); out.same=!/WAR와 WAR/.test(h);
      UI.dsX='ops'; UI.dsYk='war'; UI.dsPos='SS'; h=distView(); const ids=[...h.matchAll(/class="ds-p[^"]*" data-a="dsPick" data-v="(\d+)"/g)].map(m=>+m[1]); out.pos=ids.every(id=>{ const q=G.players[id]||(G.arch&&G.arch[id]&&archP(G.arch[id])); return q&&q.pos==='SS'; }) /* 리그를 떠난(보관) 선수의 그 시즌 기록도 점으로 들어간다(검수 11-09zg) */&&/data-[ak]="dsPos"/.test(h);
      UI.dsPos=null; UI.dsG='P'; UI.dsX='hr9'; UI.dsYk='ip'; h=distView(); out.pit=/HR\/9와 이닝/.test(h);
      Object.assign(UI,{dsG:keep.g,dsX:keep.x,dsYk:keep.yk,dsPos:keep.pos,dsAx:keep.ax,dsMin:keep.min}); return out; });
    if(r){ if(!r.sel)add('리그 분포','가로·세로 축 선택과 기본 차트 선택이 없음'); if(!r.lab)add('리그 분포','고른 축(OPS·도루)으로 그리지 않음'); if(!r.mean)add('리그 분포','기준선이 표시 선수 평균이라고 적혀 있지 않음'); if(!r.pre)add('리그 분포','기본 차트가 바로 누를 수 있게 보이지 않음(사용자 2026-11-01 20:48)'); if(!r.bnav)add('하단 탭','하단 탭에 리그가 없음(사용자 2026-11-01 20:48)'); if(r.bnavRow===false)add('하단 탭','하단 탭 버튼이 두 줄로 넘어감'); if(r.n<5)add('리그 분포','점 좌표·값을 읽을 수 없음('+r.n+')'); else if(!r.edge)add('리그 분포','가장 큰·작은 값의 점이 다른 점과 같은 가장자리에 붙음(이상치 숨김)');
      if(!r.same)add('리그 분포','같은 지표를 양쪽 축에 그림'); if(!r.pos)add('리그 분포','포지션 필터가 없거나 다른 포지션이 섞임'); if(!r.pit)add('리그 분포','투수 HR/9·이닝 축 없음'); } }
  /* 리그 분포 2차: 겹친 점(가까운 선수) 고르기, 내 차트 저장·불러오기·같은 이름 덮어쓰기 확인·삭제, 설정만 저장(선수·값 저장 안 함), 없는 지표 키는 기본 차트로 */
  { where='리그 분포 내 차트'; const r=await ev(()=>{ if(typeof distView!=='function')return null; const keep={g:UI.dsG,x:UI.dsX,yk:UI.dsYk,pos:UI.dsPos,ax:UI.dsAx,min:UI.dsMin,sel:UI.dsSel,ch:G.dsCharts}; const out={}; delete G.dsCharts;
      UI.dsG='B'; UI.dsAx=null; UI.dsMin=0; UI.dsX='ops'; UI.dsYk='war'; UI.dsPos=null; UI.dsSel=null; let h; try{ h=distView(); out.old=/내 차트/.test(h); }catch(e){ out.old=false; }
      const P=[...h.matchAll(/data-v="(\d+)" data-x="[^"]+" data-y="[^"]+"><title>[^<]*<\/title><circle cx="([\d.]+)" cy="([\d.]+)"/g)].map(m=>({id:+m[1],x:+m[2],y:+m[3]}));
      let pair=null; for(let i=0;i<P.length&&!pair;i++)for(let j=i+1;j<P.length;j++)if(Math.hypot(P[i].x-P[j].x,P[i].y-P[j].y)<7){ pair=[P[i],P[j]]; break; }
      if(pair){ UI.dsSel=pair[0].id; h=distView(); out.near=/가까운 선수/.test(h)&&h.indexOf('data-a="dsPick" data-v="'+pair[1].id+'"')>=0&&/class="ds-near/.test(h); } else out.near='skip';
      UI.dsSel=null; UI.dsPos='SS'; UI.dsMin=50; render(); document.body.insertAdjacentHTML('beforeend','<input id="dsName" value="  유격수 연봉 효율  ">'); const nm=document.querySelectorAll('#dsName'); nm[nm.length-1].value='  유격수 OPS·WAR  ';
      A.dsSave(); const C=G.dsCharts||[]; const c=C[0]; out.saved=C.length===1&&c&&c.name==='유격수 OPS·WAR'&&c.x==='ops'&&c.y==='war'&&c.pos==='SS'&&c.min===50&&c.g==='B'&&!JSON.stringify(c).match(/"ids"|"pts"|"vx"/);
      UI.dsX='avg'; UI.dsYk='hr'; UI.dsPos=null; h=distView(); out.mod=/변경됨/.test(h)||!/data-a="dsLoad"[^>]*class="[^"]*on/.test(h);
      A.dsLoad(c.id); out.load=UI.dsX==='ops'&&UI.dsYk==='war'&&UI.dsPos==='SS'&&+UI.dsMin===50;
      document.querySelectorAll('#dsName').forEach(e=>e.value='유격수 OPS·WAR'); UI.dsMin=100; A.dsSave(); out.dupAsk=(G.dsCharts||[]).length===1&&!!UI.dsOver&&G.dsCharts[0].min===50; A.dsSave('over'); out.over=G.dsCharts.length===1&&G.dsCharts[0].min===100&&!UI.dsOver;
      G.dsCharts.push({v:1,id:'bad1',name:'옛 차트',g:'B',x:'zzz',y:'war',pos:null,min:100,lv:'1군'}); A.dsLoad('bad1'); h=distView(); out.bad=/data-[ak]="dsX"/.test(h)&&DS_M.B.includes(dsAxes('B')[0]);
      A.dsDel(c.id); out.del=!G.dsCharts.some(x=>x.id===c.id); document.querySelectorAll('#dsName').forEach(e=>e.remove());
      Object.assign(UI,{dsG:keep.g,dsX:keep.x,dsYk:keep.yk,dsPos:keep.pos,dsAx:keep.ax,dsMin:keep.min,dsSel:keep.sel,dsOver:null}); if(keep.ch)G.dsCharts=keep.ch; else delete G.dsCharts; render(); return out; });
    if(r){ if(!r.old)add('리그 분포','저장 차트가 없는 옛 저장에서 내 차트 영역이 안 나오거나 오류'); if(r.near===false)add('리그 분포','겹친 점을 골랐을 때 가까운 선수 목록이 없음'); if(!r.saved)add('리그 분포','내 차트 저장이 이름(앞뒤 공백 제거)·축·포지션·최소 표본을 설정으로만 남기지 않음'); if(!r.mod)add('리그 분포','저장 차트를 바꾼 상태 표시가 없음');
      if(!r.load)add('리그 분포','내 차트를 불러와도 설정이 돌아오지 않음'); if(!r.dupAsk)add('리그 분포','같은 이름 저장 때 덮어쓰기 확인 없이 바뀌거나 중복 저장'); if(!r.over)add('리그 분포','덮어쓰기를 골라도 바뀌지 않음'); if(!r.bad)add('리그 분포','없는 지표 키가 든 차트를 불러오면 기본 차트로 돌아가지 않음'); if(!r.del)add('리그 분포','내 차트 삭제가 안 됨'); } }
  /* 데이터 출처 구분·단정 문구(리뷰 2026-11-01 21:12): 백분위는 경기 기록과 능력 기반 측정값을 나눠 적고, 화면 설명에 운·불운·반등 단정이 없다 */
  { where='데이터 출처·분석 문구'; const r=await ev(()=>{ const BAD=/운이 따름|불운|운이 좋았|반등 여지|반등 후보|운이 섞였/; const out={};
      const fns=['fdView','recent3','pctCard','fdDataLine','statNotes'].filter(n=>typeof window[n]==='function'||typeof globalThis[n]==='function'); out.bad=fns.filter(n=>BAD.test(String(globalThis[n])));
      const y=statY(); const p=Object.values(G.players).find(q=>!q.isP&&q.team===G.user&&seasonTotal(q,y,'1군')&&seasonTotal(q,y,'1군').pa>=100)||Object.values(G.players).find(q=>!q.isP&&seasonTotal(q,y,'1군')&&seasonTotal(q,y,'1군').pa>=100);
      const h=p&&typeof pctCard==='function'?pctCard(p):''; const card=document.createElement('div'); card.innerHTML=h; const labels=[...card.querySelectorAll('.pct-g')].map(x=>x.textContent); out.pct=!!h&&labels.some(t=>/경기 기록.*실제 누적.*타석/.test(t))&&labels.some(t=>/추정값.*능력 기반 추정/.test(t)); out.has=!!h; return out; });
    if(r){ if(r.bad.length)add('분석 문구','화면 설명에 운·불운·반등 단정이 남음: '+r.bad.join(', ')); if(!r.pct)add('데이터 출처','백분위가 경기 기록과 능력 기반 측정값을 나눠 적지 않음'); } }
  /* 구단 로고 바꾸기(사용자 2026-11-01 21:15): 설정의 구단 카드에서 상징·색·글자·이미지를 고르고, 배지에 바로 반영된다 */
  { where='구단 로고'; const r=await ev(()=>{ if(typeof setTeamLogo!=='function')return {none:true}; const keep=JSON.stringify(G.teams[2].logo||null); const out={};
      const d0=badge(2,40); UI.lgEdit=2; const c=teamNameCard(); out.ed=/data-a="lgEmb"/.test(c)&&/type="color"/.test(c)&&/type="file"/.test(c)&&/data-a="lgReset"/.test(c);
      A.lgEmb('2:왕관'); const b1=badge(2,40); out.emb=b1!==d0&&G.teams[2].logo.emb==='왕관';
      // Inline shield → encoded SVG image (6ba6f7d6d). Check the mark in both the mini and full crest.
      const svgText=(html,value)=>{
        const box=document.createElement('template');box.innerHTML=html;
        const src=box.content.querySelector('img.badge')?.getAttribute('src')||'';
        if(!src.startsWith('data:image/svg+xml;'))return false;
        const svg=new DOMParser().parseFromString(decodeURIComponent(src.slice(src.indexOf(',')+1)),'image/svg+xml');
        return [...svg.querySelectorAll('text')].some(el=>el.textContent===value);
      };
      A.lgEmb('2:글자'); setTeamLogo(2,{code:'XYZ'}); out.code=[24,64].every(sz=>svgText(badge(2,sz),'XYZ'));
      setTeamLogo(2,{img:'data:image/png;base64,iVBORw0KGgo='}); out.img=/<img[^>]+class="badge bimg bup"[^>]+src="data:image\/png/.test(badge(2,24)); /* 마인2 11-16: 올린 이미지는 방패로 자르지 않고 그대로(contain) */
      A.lgReset('2'); out.reset=badge(2,40)===d0; UI.lgEdit=null; const k=JSON.parse(keep); if(k)G.teams[2].logo=k; else delete G.teams[2].logo; render(); return out; });
    if(r){ if(r.none)add('구단 로고','로고 바꾸기 기능이 없음'); else { if(!r.ed)add('구단 로고','로고 편집(상징·색·이미지·기본으로)이 없음'); if(!r.emb)add('구단 로고','상징을 바꿔도 배지가 그대로'); if(!r.code)add('구단 로고','글자 로고가 배지에 안 나옴'); if(!r.img)add('구단 로고','올린 이미지 로고가 배지에 안 나옴'); if(!r.reset)add('구단 로고','기본으로 되돌려도 원래 배지가 아님'); } } }
  /* 구단 배지(assets/badges/v2): 10개 구단 이름으로 매핑, 게임 전(구단 선택)에도, 작은 표시는 64px·큰 표시는 128px, 별칭에 맞는 배지, 직접 바꾼 로고가 우선, 깨진 이미지 없음 */
  { where='구단 배지'; const r=await ev(()=>{ if(typeof BADGE_IMG==='undefined')return {none:true}; const out={};
      out.map=TEAM_DEF.every((d,i)=>BADGE_IMG[i]&&BADGE_IMG[i].n===d.city+' '+d.nick); out.all=G.teams.every(t=>/<img class="badge bimg[^"]*"[^>]*src="data:image\/png/.test(badge(t.id,24)));
      const im=(i,big)=>BADGE_IMG[i].c||(big?BADGE_IMG[i].l:BADGE_IMG[i].s); /* v2 엠블럼(c)이 있으면 크기와 관계없이 그것(사용자 11-07) */
      out.size=badge(3,24).indexOf(im(3))>=0&&badge(3,40).indexOf(im(3,1))>=0&&/alt=""/.test(badge(3,24));
      const g=G; let pre=''; try{ G=null; pre=badge(5,30); }finally{ G=g; } out.pre=pre.indexOf(im(5))>=0;
      // Stock badge after a rename → a generated crest for the new nickname, then the original art on reset.
      const club=G.teams[2],nk=club.nick;
      try{
        club.nick='테스트';
        const large=badge(2,64);
        out.ren=badge(2,24).includes(clubVectorArt(club,2,'mini'))&&large.includes(clubVectorArt(club,2,'crest'))&&
          decodeURIComponent(large).includes('>테스트</text>');
      }finally{club.nick=nk;}
      out.ren=out.ren&&badge(2,24).includes(im(2));
      const keep=G.teams[1].logo; setTeamLogo(1,{emb:'별'}); out.cust=!/bimg/.test(badge(1,24)); if(keep)G.teams[1].logo=keep; else delete G.teams[1].logo;
      UI.tab='league'; render(); const I=[...document.querySelectorAll('img.bimg')]; out.n=I.length; out.broken=I.filter(x=>x.complete&&!x.naturalWidth).length; return out; });
    if(r){ if(r.none)add('구단 배지','배지 데이터가 없음'); else { if(!r.map)add('구단 배지','구단 이름과 배지가 맞지 않음'); if(!r.all)add('구단 배지','기본 배지가 이미지가 아닌 구단이 있음'); if(!r.size)add('구단 배지','표시 크기별 이미지(64/128)·빈 alt가 아님'); if(!r.pre)add('구단 배지','게임 전(구단 선택) 화면에 배지가 안 나옴'); if(!r.ren)add('구단 배지','별칭 변경·복원 뒤 배지가 구단과 맞지 않음'); if(!r.cust)add('구단 배지','직접 바꾼 로고보다 기본 배지가 우선함'); if(!r.n||r.broken)add('구단 배지','화면에 배지 이미지가 없거나 깨짐('+r.n+'개 중 '+r.broken+'개)'); } } }
  /* 진행 멈춤 설정(위임과 별개): 설정 화면에 분류별 켜고 끄기, 필수 분류는 잠김, 위임 화면에서 바로 갈 수 있음 */
  { where='진행 멈춤 설정'; const r=await ev(()=>{ if(typeof stopCard!=='function')return {none:true}; const keep=G.stopCfg; G.stopCfg={}; const h=stopCard(); const out={};
      out.tg=['trade','inj','mgr','squad','owner','spon','press','info'].every(k=>h.indexOf('data-a="stopTg" data-v="'+k+'"')>=0)&&/checked disabled/.test(h);
      A.stopTg('spon'); out.off=G.stopCfg.spon===false&&!stopOn({kind:'스폰서',from:'마케팅팀'}); A.stopTg('spon'); out.on=G.stopCfg.spon===true;
      out.link=/data-a="stopCfg"/.test(authView()); G.stopCfg=keep; render(); return out; });
    if(r){ if(r.none)add('진행 멈춤','진행 멈춤 설정이 없음'); else { if(!r.tg)add('진행 멈춤','분류별 켜고 끄기·필수 잠금이 없음'); if(!r.off||!r.on)add('진행 멈춤','스폰서 멈춤을 끄고 켜도 반영되지 않음'); if(!r.link)add('진행 멈춤','위임 화면에서 진행 멈춤 설정으로 가는 길이 없음'); } } }
  /* 에셋 v2.1·v3·v4·v5: 유니폼·모자(v5 실사 WebP)는 구단명으로 매핑해 구단 소개·국가대표에, 수상은 종류별 v4 실사 트로피(WebP)(상패 부문·대기록 숫자는 글자로 겹침), 포스트시즌·한국시리즈 마크와 트로피는 엔진 상태(G.ps)의 실제 진출팀·전적으로, 구장 배경은 구장 화면에. 이미지가 깨지지 않는다 */
  { where='에셋 v2.1·v3'; const r=await ev(()=>{ if(typeof ASSET==='undefined')return {none:true}; const out={}; const S3=ASSET.v4&&ASSET.v4.img||{}, TRO=(typeof TRO16!=='undefined'&&TRO16.series)||S3.championship_trophy||ASSET.comp.trophy; /* v16 우승 트로피가 있으면 그것(trophyImg) */
      out.map=TEAM_DEF.every((d,i)=>ASSET.uni[i]&&ASSET.uni[i].n===d.city+' '+d.nick&&/^data:image\/(png|svg|webp)/.test(ASSET.uni[i].h)&&/^data:image\/(png|svg|webp)/.test(ASSET.uni[i].c));
      const A=l=>awV3(l)[0]; out.aw=A('MVP')==='mvp_trophy'&&A('신인왕')==='rookie_trophy'&&A('골든글러브(투수)')==='golden_glove'&&A('삼성 우승 반지')==='championship_ring'&&A('올스타(드림)')==='all_star_dream_badge'&&A('올스타(나눔)')==='all_star_nanum_badge'&&A('WBC 우승')==='national_gold_medal'&&A('WBC 준우승')==='national_silver_medal'&&A('아시안게임 동메달')==='national_bronze_medal'&&A('WBC 조별 탈락')==null&&awV3('세이브왕').join()==='pitching_title_blank,세이브왕'&&awV3('홈런왕').join()==='batting_title_blank,홈런왕'&&awArt('홈런왕',256).indexOf('>홈런왕</b>')>0&&awArt('홈런왕',34).indexOf('<b')<0; /* 상패 부문 글자는 읽을 수 있는 크기에서만 겹친다 */
      out.v4=Object.keys(S3).length>=28&&Object.values(S3).every(u=>/^data:image\/(png|webp)/.test(u)); out.feat=featIcon({k:'cyc',txt:'사이클링 히트'}).indexOf(S3.cycling_hit)>0&&featIcon({k:'mile',txt:'통산 2000안타'}).indexOf('>2000</b>')>0&&featIcon({k:'s3030',txt:'30-30 (31홈런 33도루)'}).indexOf('>30-30</b>')>0&&featIcon({k:'h5',txt:'한 경기 5안타'}).indexOf('<img')<0;
      out.chron=clubProfileOverview(G.user).indexOf(ASSET.uni[G.user].h)>=0; /* 11-10 구단 기록 개편: 유니폼은 연대기 대신 구단 소개 개요에 */ out.nt=typeof ntView!=='function'||ntView().indexOf(ASSET.nat.b128)>=0; out.stad=/class="bg-hero stad-hero"/.test(stadView('now'));
      const keep=G.ps; const ord=G.teams.map(t=>t.id).sort((a,b)=>a-b); const sd=[ord[3],ord[7],ord[1],ord[9],ord[0]]; const d0=G.day;
      G.ps={seeds:sd,order:[],res:{wc:[sd[3],sd[4],1,0],spo:[sd[2],sd[3],3,1],po:[sd[1],sd[2],3,2],ks:[sd[0],sd[1],4,3]},resD:{ks:d0},round:'ks',done:true}; const h=psBody();
      const pos=sd.map(t=>h.indexOf('<b>'+esc(tshort(t))+'</b>')); out.seeds=pos.every((x,i)=>x>0&&(i===0||x>pos[i-1])); out.champ=h.indexOf(TRO)>=0&&h.indexOf(esc(tname(sd[0]))+' 우승')>=0&&/4승 3패/.test(h)&&h.indexOf(ASSET.comp.ks)>=0&&h.indexOf(ASSET.comp.ps)>=0;
      G.ps={seeds:sd,order:[],res:{},round:'wc',done:false}; const h2=psBody(); out.noChamp=h2.indexOf(TRO)<0; G.ps=keep;
      document.body.insertAdjacentHTML('beforeend','<div id="astest">'+h+chronView()+trophyRoom()+featIcon({k:'mile',txt:'통산 100홈런'})+awArt('타점왕',64)+'</div>'); return out; });
    await pg.waitForTimeout(300); const im=await ev(()=>{ const I=[...document.querySelectorAll('#astest img')]; const b=I.filter(x=>x.complete&&!x.naturalWidth).length; document.getElementById('astest').remove(); return {n:I.length,b}; });
    if(r){ if(r.none)add('에셋','에셋 데이터가 없음'); else { if(!r.map)add('에셋','유니폼·모자가 구단명과 맞지 않음'); if(!r.v4)add('에셋','v4 실사 트로피·대기록(PNG/WebP 28종)이 없음'); if(!r.aw)add('에셋','수상 종류별 v4 트로피·상패 부문 글자가 맞지 않음'); if(!r.feat)add('에셋','대기록 배지(전용 그림·통산/시즌 틀 숫자)가 맞지 않음'); if(!r.chron)add('에셋','구단 소개에 우리 유니폼·모자가 없음'); if(!r.nt)add('에셋','국가대표 화면에 국가대표 배지가 없음'); if(!r.stad)add('에셋','구장 화면에 분위기 배경이 없음');
      if(!r.seeds)add('에셋','포스트시즌 진출팀이 엔진 시드 순서대로 나오지 않음'); if(!r.champ)add('에셋','한국시리즈 우승(트로피·실제 우승팀·전적·대회 마크)이 엔진 결과대로 나오지 않음'); if(!r.noChamp)add('에셋','한국시리즈가 끝나기 전에 우승 트로피가 나옴'); }
      if(im&&(im.b||!im.n))add('에셋','이미지가 깨짐('+im.n+'개 중 '+im.b+'개)'); } }
  /* 휴대폰 터치 밀림(커뮤니티 제보 2026-10-31: 인터뷰 3번을 누르면 2번이 나가거나 위로 잘못 찍힘): 더블탭 확대 막기, 창이 열리면 뒤 화면 스크롤 잠금,
     답한 직후 같은 자리에 새로 그려진 다른 선택지를 곧바로 눌러도(연속 터치) 답이 하나 더 나가지 않음, 새 질문이 창 안에 보임 */
  { where='터치 밀림'; const r=await ev(()=>{ const out={}; out.ta=getComputedStyle(document.documentElement).touchAction; G.iv=null; ivRequest('preseason',{}); const v=G.iv; if(!v)return {ta:out.ta,none:true};
      A.ivOpen(String(v.id)); out.lock=(document.documentElement.classList.contains('modal-open')&&getComputedStyle(document.body).overflow==='hidden')||(document.documentElement.classList.contains('detail-page-open')&&getComputedStyle(document.querySelector('#app')).display==='none');
      const pick=()=>document.querySelectorAll('#sheet .iv-o')[Math.min(1,document.querySelectorAll('#sheet .iv-o').length-1)]; const b1=pick(); if(!b1)return {ta:out.ta,none:true};
      b1.click(); const i1=G.iv.i; const b2=pick(); if(b2&&!G.iv.done)b2.click(); out.i1=i1; out.i2=G.iv.i; out.guard=G.iv.done||G.iv.i===i1;
      const sh=document.querySelector('#sheet .sheet'), q=document.querySelector('#sheet .iv-q.now'); if(sh&&q){ const a=sh.getBoundingClientRect(), b=q.getBoundingClientRect(); out.vis=b.top>=a.top-1&&b.top<a.bottom-40; } else out.vis=true; return out; });
    await pg.waitForTimeout(450); const r2=await ev(()=>{ if(!G.iv||G.iv.done)return null; const i0=G.iv.i; const b=document.querySelectorAll('#sheet .iv-o')[0]; if(b)b.click(); const ok=G.iv.done||G.iv.i===i0+1; UI.ivSh=false; G.iv=null; closeSheets(); render(); return {ok,lock:document.documentElement.classList.contains('modal-open')}; });
    if(r){ if(r.ta!=='manipulation')add('터치','더블탭 확대가 막혀 있지 않음(touch-action '+r.ta+')'); if(!r.none){ if(!r.lock)add('터치','창이 열려도 뒤 화면 스크롤이 잠기지 않음'); if(!r.guard)add('터치','답한 직후 같은 자리의 새 선택지가 바로 눌려 답이 하나 더 나감('+r.i1+'→'+r.i2+')'); if(!r.vis)add('터치','답한 뒤 새 질문이 창 밖(맨 위로 튐)'); }
      if(r2&&!r2.ok)add('터치','잠깐 뒤 정상 터치가 먹히지 않음'); if(r2&&r2.lock)add('터치','창을 닫아도 스크롤 잠금이 남음'); } }
  /* 트레이드 비교판: 예상 주전(한 선수 한 자리)과 야수 주전 변화, 활용 가능 자원(겹침 허용)을 나눠 보여 준다(리뷰 2026-11-01 22:35 1번) */
  { where='트레이드 예상 주전'; const r=await ev(()=>{ const S=posStarters(rosterList(G.user)); const p=S.who.SS||S.who['2B']; if(!p)return null; const tid=G.teams.find(t=>t.id!==G.user).id; const h=tradeInsight(tid,[p.id],[]); return {head:/트레이드 후 예상 주전/.test(h), /* 11-13 괄호 정리: 제목 괄호 설명을 뺌 */swap:h.indexOf('야수 예상 주전')>=0&&h.indexOf(esc(p.name)+'(')>=0,depth:/가용 자원|활용 가능 자원/.test(h)}; });
    if(r){ if(!r.head)add('트레이드 비교','트레이드 후 예상 주전 표시가 없음'); if(!r.swap)add('트레이드 비교','야수 주전 변화(누가 빠지고 누가 들어가는지)가 없음'); if(!r.depth)add('트레이드 비교','포지션별 활용 가능 자원이 없음'); } }
  /* 12-13 old→new: neutral selected row → the skin’s selected surface, without an unread marker or accent stripe. */
  { where='소식함 끝난 일 강조'; const r=await ev(iv=>{ closeSheets(); const m=mail('홍보팀','[인터뷰 요청] 점검일보: 시즌 결산','본문',{kind:'언론',acts:[{l:'인터뷰하기',a:'ivOpen',v:'999999'}]}); m.read=false; const keepIv=G.iv; G.iv={...iv,id:999999,day:G.day-1,exp:G.day+3};
      try{
      if(!ivSheet().includes(iv.ans[0].a))throw new Error('완료된 인터뷰의 답변이 없음');
      galClubPosts(G.user,[]);
      UI.mfFrom=null; UI.mfPriority='all'; UI.mfUnread=false; UI.mailFocus=null; UI.ibOpen=null;
      UI.tab='inbox'; UI.mf='all'; UI.ibSel=m.id; render(); const row=document.querySelector('.ibr[data-mid="'+m.id+'"]'); const out={}; out.row=!!row; if(row){ out.unread=row.classList.contains('unread'); out.need=row.classList.contains('need');
        const chip=document.createElement('span');
        chip.style.backgroundColor='var(--fr-open)';
        row.appendChild(chip);
        const st=getComputedStyle(row);
        out.cur=row.classList.contains('cur');
        out.selected=!!st.getPropertyValue('--fr-open').trim()&&st.backgroundColor===getComputedStyle(chip).backgroundColor;
        out.stripe=parseFloat(st.borderLeftWidth)>0;
        chip.remove();
      }
      return out;
      }finally{ G.iv=keepIv; G.mail=G.mail.filter(x=>x!==m); UI.ibSel=null; render(); } },finishedInterview);
    if(r&&!r.row)add('소식함','완료된 인터뷰 요청이 목록에 없음');
    if(r&&r.row){ if(r.unread||r.need)add('소식함','끝난 인터뷰가 안 읽음·확인 필요로 강조됨'); if(r.cur&&(!r.selected||r.stripe))add('소식함','선택한 스킨과 강조색이 다르거나 왼쪽 강조선이 남음'); } }
  /* 트레이드 돈: 연간 연봉 변화·일회성 현금·올해 총부담·거래 후 예산 여유·승인 필요를 나눠 적고, 현금을 얹으면 예산 여유에도 반영(리뷰 2026-11-01 22:35 2번) */
  { where='트레이드 돈 표시'; const r=await ev(()=>{ const mine=rosterList(G.user).filter(p=>!p.foreign).sort((a,b)=>a.sal-b.sal); const tid=G.teams.find(t=>t.id!==G.user).id; const th=rosterList(tid).filter(p=>!p.foreign).sort((a,b)=>b.sal-a.sal);
      const give=[mine[0].id], get=[th[0].id]; const ra=roomAfter(give,get); const cash=1000; const h0=dealMoney(give,get,0), h1=dealMoney(give,get,cash); const out={};
      out.sep=/연간 선수 연봉/.test(h1)&&/일회성 현금/.test(h1)&&/올해 총부담/.test(h1); out.after=h1.indexOf(money(ra.after-cash))>=0&&h0.indexOf(money(ra.after))>=0;
      const oc=tradeOwnerCheck(give,get,5000); out.msg=!oc||!oc.msg||(!/연봉이 [^ ]+ 늘어/.test(oc.msg)&&/현금/.test(oc.msg)); return out; });
    if(r){ if(!r.sep)add('트레이드 돈','연간 연봉 변화·일회성 현금·올해 총부담이 나뉘어 있지 않음'); if(!r.after)add('트레이드 돈','현금을 얹어도 거래 후 예산 여유가 그대로'); if(!r.msg)add('트레이드 돈','구단주 승인 문구가 현금을 연봉 증가로 합쳐 적음'); } }
  /* 차트(리뷰 2026-11-01 22:35 3~5, 23:07 6): 비교로 넘어갈 때 시즌·1/2군 유지, 기준 줄('성적: N시즌 · 소속팀·포지션: 현재 기준'), 이름은 고른 선수만(전체 표시는 선택), 휴대폰은 설정을 한 줄 요약으로 접고 저장은 버튼 → 이름 입력 */
  { where='차트 기준·비교 연결'; const r=await ev(()=>{ const keep={y:UI.dsY,lv:UI.dsLv,sea:UI.pcSea,lvl:UI.pcLvl,nm:UI.dsNames,cmp:UI.pcmp}; const out={}; UI.dsG='B'; UI.dsY='prev'; UI.dsLv='퓨처스'; UI.dsMin=0; UI.dsX='obp'; UI.dsYk='slg'; let h=distView();
      out.basis=/성적: \d{4}시즌[^<]*소속팀·포지션: 현재 기준/.test(h); out.lbl=/현재 우리 선수/.test(h)&&/현재 포지션/.test(h);
      const ids=[...h.matchAll(/data-a="dsPick" data-v="(\d+)"/g)].map(m=>+m[1]); UI.pcmp=[...new Set(ids)].slice(0,2); if(UI.pcmp.length===2){ A.dsCmpOpen(); out.keep=UI.pcSea==='prev'&&UI.pcLvl==='퓨처스'; } else out.keep=true; closeSheets();
      UI.dsY=null; UI.dsLv=null; UI.dsMin=0; UI.dsNames=false; h=distView(); const mine=(h.match(/class="ds-p me[^"]*"[^>]*>(?:(?!<\/g>).)*?<text/g)||[]).length; out.names=mine<=1; UI.dsNames=true; h=distView(); out.namesAll=(h.match(/<text x=/g)||[]).length>=Math.min(3,(h.match(/class="ds-p me/g)||[]).length);
      out.sum=/class="ds-sum"/.test(h)&&/data-a="dsSaveOpen"/.test(h);
      Object.assign(UI,{dsY:keep.y,dsLv:keep.lv,pcSea:keep.sea,pcLvl:keep.lvl,dsNames:keep.nm,pcmp:keep.cmp}); render(); return out; });
    if(r){ if(!r.basis)add('차트','기준 줄(성적 시즌 · 소속·포지션 현재 기준)이 없음'); if(!r.lbl)add('차트','현재 포지션·현재 우리 선수 표기가 없음'); if(!r.keep)add('차트','비교로 넘어가면 시즌·1/2군 기준이 바뀜'); if(!r.names)add('차트','기본 화면에 우리 선수 이름이 모두 붙어 겹침'); if(!r.namesAll)add('차트','이름 모두 표시를 켜도 이름이 안 나옴'); if(!r.sum)add('차트','설정 한 줄 요약·내 차트 저장 버튼이 없음'); } }
  /* 위임 처리 상태 한 줄(리뷰 2026-11-01 23:07 3번), 이적하면 없어지는 계약 조건 안내(23:00 ⑤) */
  { where='위임 상태·계약 조건'; const r=await ev(()=>{ const keepA=G.auto, keepC=G.contract; G.auto=Object.assign({},G.auto||{},{sal:true}); G.contract={y:G.year,tid:G.user,ended:[],foreignEnd:[],foreignDrop:[],released:[],done:false}; const h=authView(); const st=/처리 예정|처리 완료|대기/.test(h); G.auto=keepA; G.contract=keepC;
      const p=playersOf(G.user).find(q=>!q.foreign); const k={ctT:p.ctT,opt:p.opt,rp:p.roleProm}; p.ctT=p.team; p.opt={a:300,until:G.year+1,c:'b'}; p.roleProm=1; const tid=G.teams.find(t=>t.id!==G.user).id; const h2=tradeInsight(tid,[p.id],[]); const ls=(String(h2).match(/이적하면 끝나는 약속[^<]*/)||[''])[0], ks=(String(h2).match(/새 구단이 잇는 계약 조항[^<]*/)||[''])[0]; const lost=/역할 약속/.test(ls)&&!/성과 옵션/.test(ls)&&/성과 옵션/.test(ks); /* old: 성과 옵션이 없어진다고 안내. new(#332, KBO 계약 양도): 성과 옵션 등 계약서 조항은 승계되고 계약서 밖 약속(역할 약속)만 없어진다 */ p.ctT=k.ctT; if(k.opt)p.opt=k.opt; else delete p.opt; if(k.rp!=null)p.roleProm=k.rp; else delete p.roleProm; return {st,lost}; });
    if(r){ if(!r.st)add('위임','위임한 연봉 업무에 처리 상태(예정·완료·대기)가 없음'); if(!r.lost)add('트레이드','이적하면 없어지는 계약 조건 안내가 없음'); } }
  /* 이름·등번호 고치기(사용자 2026-11-01 23:49), 은퇴 기록 ERA NaN·방출 정산금 나눠 보기(리뷰 2026-11-02) */
  { where='이름·등번호 고치기'; const r=await ev(()=>{ const out={}; const p=playersOf(G.user).find(q=>!q.foreign); const keep={nm:p.name,no:p.no,noT:p.noT,ren:p.renamed}; UI.ptab=null; UI.cast=null; UI.sheet=p.id; renderSheet(); /* 선수 정보는 마지막 탭을 기억하므로 기본 탭에서 본다 */ const sh=()=>document.querySelector('#sheet');
      out.btn=!!sh().querySelector('.pno')&&!!sh().querySelector(`[data-a="pEditOpen"][data-v="${p.id}"]`); A.pEditOpen(p.id); const nm=sh().querySelector('#pe-nm'), no=sh().querySelector('#pe-no'); out.box=!!nm&&!!no;
      if(out.box){ const free=[...Array(100).keys()].find(n=>!teamNos(G.user).has(n)); nm.value='테스트이름'; no.value=String(free); A.pEditSave(p.id); out.saved=p.name==='테스트이름'&&jno(p)===free; UI.sheet=p.id; renderSheet(); out.shown=(sh().querySelector('.pno')||{}).textContent===String(free)&&sh().innerHTML.includes('테스트이름');
        const o=playersOf(G.user).find(q=>q!==p); A.pEditOpen(p.id); sh().querySelector('#pe-no').value=String(jno(o)); A.pEditSave(p.id); out.err=/쓰고 있습니다/.test(sh().innerHTML)&&jno(p)===free; }
      p.name=keep.nm; p.no=keep.no; p.noT=keep.noT; if(keep.ren)p.renamed=keep.ren; else delete p.renamed; UI.pEdit=null; closeSheets();
      const a={id:-77,name:'보관투수',isP:true,pos:'선발',age:35,y:G.year,t:G.user,rows:[{y:G.year-1,t:G.user,g:2,outs:15}]}; { const h=archSheet(a).replace(/data:[^"']*/g,''); /* 구단 문양 그림(base64)에 'NaN' 글자가 우연히 들어 있을 수 있다 */ out.nan=!/NaN/.test(h)&&/0\.00/.test(h); }
      const q=playersOf(G.user).find(x=>!x.foreign&&!x.faC&&!x.extNext); q.extNext={annual:1000,years:4}; const cf=GUARD.relNow(String(q.id)); delete q.extNext; out.rel=!!cf&&cf.lines.some(l=>/다음 시즌 확정 계약 정산금/.test(l))&&cf.lines.some(l=>/총 방출 비용/.test(l)); render(); return out; });
    if(r){ if(!r.btn)add('이름·등번호','선수 정보에 등번호·고치기 버튼이 없음'); if(!r.box)add('이름·등번호','고치기 칸이 열리지 않음'); if(r.box&&!r.saved)add('이름·등번호','저장이 반영되지 않음'); if(r.box&&!r.shown)add('이름·등번호','저장한 이름·등번호가 화면에 안 나옴'); if(r.box&&!r.err)add('이름·등번호','겹치는 등번호 안내가 없거나 저장됨'); if(!r.nan)add('은퇴 기록','무자책 투수 ERA가 0.00이 아님'); if(!r.rel)add('방출','다음 시즌 확정 계약 정산금이 확인창에 없음'); } }
  /* 이적 선수 추세 차트 안내(리뷰 2026-11-02 00:37 9번): 우리 구단에서 모은 경기별 기록과 시즌 전체를 나눠 적는다 */
  { where='추세 차트 범위'; const r=await ev(()=>{ const p=playersOf(G.user).find(q=>!q.isP); const k={gl:p.gl,hist:p.hist}; const y=G.year; const ot=G.teams.find(t=>t.id!==G.user).id; p.gl={y,g:[[G.day,80,70,20,30,8,15,3]]}; p.hist=[Object.assign({},ZB,{y,t:ot,lvl:'1군',pa:400,ab:350,h:100}),Object.assign({},ZB,{y,t:G.user,lvl:'1군',pa:80,ab:70,h:20})];
      const h=rollCard(p); p.gl=k.gl; p.hist=k.hist; return {h}; });
    if(r&&!(/우리 구단에서 모은 경기별 기록 80타석/.test(r.h)&&/이번 시즌 전체 480타석/.test(r.h)))add('추세 차트','이적 선수 기록 범위 안내가 없음: '+String(r.h).replace(/<[^>]+>/g,'').slice(0,80)); }
  /* 확인창 = 실제 실행 계산(리뷰 2026-11-02 00:55): 연봉조정 선수는 구단안/선수안, 감독 교체 정산금은 약속 위반 절반 반영 */
  { where='확인창 계산'; const r=await ev(()=>{ const out={}; const keepC=G.contract; const ps=playersOf(G.user).filter(p=>!p.foreign&&!p.faC).slice(0,2); const [a,b]=ps; const ka=a.newSal, kb=b.newSal; a.newSal=a.sal+50; b.newSal=b.sal;
      G.contract={y:G.year,tid:G.user,ended:ps.map(p=>p.id),foreignEnd:[],foreignDrop:[],released:[],done:false,neg:{[b.id]:{st:'arb',arb:{club:200,player:1000},ask:1000,off:200}}};
      const dd=G.day; G.day=dnum(G.year+1,1,21); /* 1월 20일 전 조정 중이면 결재 문서 대신 막힘 안내(검수 11-09s) */ const cf=GUARD.confirmContracts(); G.day=dd; out.arb=!!cf&&cf.lines.some(l=>/구단안/.test(l)&&/선수안/.test(l))&&cf.lines.some(l=>/연봉조정 중/.test(l)); G.contract=keepC; a.newSal=ka; b.newSal=kb; if(ka==null)delete a.newSal; if(kb==null)delete b.newSal;
      const cur=G.mgr[G.user]; if(cur&&!cur.interim&&(G.mmarket||[]).length){ const k={plv:cur.plv,yrs:cur.yrs}; cur.plv=[{y:G.year},{y:G.year}]; cur.yrs=Math.max(2,cur.yrs||0); const f0=mcf().fire; G.mcf.fire={k:"ok",day:G.day,until:G.day+14}; const c2=GUARD.hireMgr?GUARD.hireMgr(G.mmarket[0].id+":2:0"):null; const txt=c2?c2.lines.join(' '):''; out.sev=!!c2&&txt.includes(money(mgrSevPay(cur).pay)); G.mcf.fire=f0; cur.plv=k.plv; cur.yrs=k.yrs; } else out.sev=true;
      return out; });
    if(r){ if(!r.arb)add('확인창','연봉조정 중 선수를 구단안/선수안으로 나눠 보여 주지 않음'); if(!r.sev)add('확인창','감독 교체 정산금이 실제 경질 계산과 다름'); } }
  /* PC: 왼쪽 주 메뉴 + 상단 현재 위치·세부 탭·단축키 */
  if(W>=1100){ where='PC FM식 메뉴'; const keep=await ev(()=>({tab:UI.tab,sub:JSON.stringify(UI.sub||{}),ls:UI.lseg})); await ev(()=>{ closeSheets(); A.tab('home'); });
    const lay=await ev(()=>({top:!!document.querySelector('.fmtop .fm-context strong'),side:document.querySelectorAll('.fmside button').length,duplicate:document.querySelectorAll('.fmtop .fm-menu,.fmtop .fmm-b').length,tabs:document.querySelectorAll('.fm-sub [data-a="homePanel"]').length,want:FM_SIDE.flat().length}));
    if(lay){ if(!lay.top)add('PC 메뉴','상단 현재 위치가 없음'); if(lay.side!==lay.want)add('PC 메뉴','왼쪽 사이드바 메뉴가 '+lay.side+'개('+lay.want+'개 기대)'); if(lay.duplicate)add('PC 메뉴','상단에 대메뉴가 중복됨'); if(lay.tabs!==0)add('PC 메뉴','홈 세부 탭이 '+lay.tabs+'개(없어야 함)'); }
    const parent=await ev(()=>{const it=JSON.stringify(UI.it||{}),out=[];for(const [route,tab] of [['staff:med','staff:med'],['staff:mgr','staff:coach'],['transfer:foreign','transfer'],['trade:market','trade'],['league:stat','league'],['club:rel','club:owner']]){A.go(route);const on=document.querySelectorAll('.fmside button.on');out.push(on.length===1&&on[0].dataset.v===tab);}A.fmPlan();out.push(document.querySelector('.fmside button.on')?.dataset.v==='roster');A.calOpen();out.push(document.querySelector('.fmside button.on')?.dataset.v==='cal');UI.it=JSON.parse(it);return out.every(Boolean);});
    if(!parent)add('PC 메뉴','하위 화면·선수단 계획·달력에서 상위 메뉴 표시가 사라짐');
    const seq=[]; for(const k of ['F3','F5','F10','Shift+O','Backspace']){ await pg.keyboard.press(k); await pg.waitForTimeout(60); seq.push(await ev(()=>UI.tab+(SUBS[UI.tab]?':'+curSub(UI.tab):''))); }
    if(seq.join(',')!=='roster,trade:market,cal,club:fin,cal')add('단축키','F3·F5·F10·Shift+O·Backspace 이동 '+seq.join(','));
    await pg.keyboard.press('F1'); await pg.waitForTimeout(80); const kk=await ev(()=>!!document.querySelector('.fmkeys')); await pg.keyboard.press('Escape'); if(!kk)add('단축키','F1 단축키 목록이 안 열림');
    await ev(k=>{ UI.tab=k.tab; UI.sub=JSON.parse(k.sub); UI.lseg=k.ls; render(); },keep); }
  /* 외국인 종류별 횟수: 시장·선수 상세·협상·방출 확인이 같은 제한을 보여야 한다 */
  { where='외국인 종류별 교체 안내'; const r=await ev(()=>{ const keep=JSON.stringify(G), ff=UI.ff, fo=UI.fo, it=UI.it, pg=UI.pg;
      try { G.day=G.cal.open+20; G.contract=null; G.sea.repl[G.user]=F_REPL_MAX; G.sea.asiaRepl={[G.user]:0};
        for(const p of foreignOf(G.user).filter(p=>p.foreign==='아시아'))p.team=null;
        const q=newForeign('아시아',{market:true}); q.ask=100; q.fknow=[G.user]; q.fpub=G.day; G.fmarket=[q.id]; UI.ff={t:'asia',r:'all',s:'rk'}; UI.fo=null; UI.it={fview:'market'}; UI.pg={};
        const box=document.createElement('div'); box.innerHTML=foreignView(); const btn=box.querySelector('[data-a="negOpen"][data-v="fm:'+q.id+'"]');
        const out={market:!!btn&&!btn.disabled}; UI.it.fview='rule'; box.innerHTML=foreignView(); out.summary=/교체 0\/1회/.test(box.textContent); UI.it.fview='market';
        box.innerHTML=foPanel(q); const offer=box.querySelector('[data-a="foGo"]'); out.panel=!!offer&&!offer.disabled;
        const other=foreignOf(G.user).find(p=>p.foreign==='용병'); if(other){ other.foreign='아시아'; const guard=GUARD.relNow(other.id); const text=guard?guard.lines.join(' '):''; out.guard=/남은 교체 1회/.test(text); other.foreign='용병'; } else out.guard=false;
        G.sea.asiaRepl[G.user]=1; G.sea.repl[G.user]=0; box.innerHTML=foreignView(); const btn2=box.querySelector('[data-a="negOpen"][data-v="fm:'+q.id+'"]'); out.blocked=!!btn2&&btn2.disabled;
        return out;
      } finally { G=JSON.parse(keep); UI.ff=ff; UI.fo=fo; UI.it=it; UI.pg=pg; G._cl=null; } });
    if(r)for(const [k,v] of Object.entries(r))if(!v)add('외국인 교체 안내',k+' 화면이 종류별 교체 횟수와 다름'); }
  where='시즌 준비'; await crawl('시즌 준비'); await sheets('시즌 준비'); await negResult('시즌 준비'); await space('시즌 준비',4);
  if(!QUICK){
    where='시뮬 → 시즌 중'; console.log('  시즌 중:',await sim('period()==="season"&&G.day>=G.cal.open+60',400)); await crawl('시즌 중'); await sheets('시즌 중'); await wkCheck('시즌 중'); await recCheck('시즌 중'); await psFanCheck(); await gmCheck(); await patchCheck(); await ntCheck(); await draftCheck('시즌 중'); await faUpCheck('시즌 중'); await space('시즌 중',6);
    await monkey('시즌 중',+process.env.MONKEY||4);
    where='시뮬 → FA'; console.log('  FA:',await sim('G.fa&&!G.fa.closed&&G.day>=KD(11,6)',600)); await crawl('스토브리그 FA');
    where='FA 협상 창'; await ev(()=>{ const id=(G.fa.pool||[]).find(i=>G.players[i]); if(id!=null)A.negOpen('fa:'+id); }); await pg.waitForTimeout(100); await ev(()=>closeSheets());
    await monkey('스토브리그 FA',+process.env.MONKEY||4);
    where='사임 → 야인'; await ev(()=>{ A.tab('me'); A.resignAsk(); A.resignGo(); }); await pg.waitForTimeout(200); await crawl('야인'); }
  /* Shared packing audit: uncaught gaps >30% of viewport fail, including legacy containers. */
  where='패널 빈 공간';
  const {audit}=require('./lib/ui-gap-audit.cjs');
  const gapContext=await b.newContext({viewport:{width:W,height:W<600?844:(+process.env.H||768)},isMobile:W<600,hasTouch:W<600});
  const gapPage=await gapContext.newPage();await gapPage.route('https://**/*',r=>r.abort());await gapPage.goto(serving.url);await gapPage.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const rows=await audit(gapPage,{root:path.resolve(__dirname,'..'),phase:'after',mobile:W<600,capture:process.env.CAPTURE!=='0'});await gapContext.close();
  const outDir=path.join(__dirname,'../docs/claude/ui-gaps-1212'); fs.mkdirSync(outDir,{recursive:true});
  fs.writeFileSync(path.join(outDir,W<600?'after-390.json':'after.json'),JSON.stringify(rows,null,2));
  for(const r of rows){for(const g of r.gaps)if(g.ratio>30)add('패널 공백',r.screen+' '+g.container+' '+g.column+'열 '+g.ratio+'%');if(r.dimensions[0]>r.dimensions[1]+1)add('가로 넘침',r.screen+' '+r.dimensions);if(W>=700&&r.dimensions[2]>r.dimensions[3]+1)add('페이지 스크롤',r.screen+' '+r.dimensions);}
  console.log('  패널 순회 '+rows.length+'화면');
  console.log(`  막 누르기 ${clicks}번`);
  if(probs.length){ console.log(probs.join('\n')); console.log(`화면 점검: 문제 ${probs.length}건`); process.exitCode=1; return; }
  console.log('화면 점검: 문제 없음');
  } finally {
    try{ if(b&&b.isConnected())await b.close(); }
    finally{ await serving.close(); if(FILE!==SRC_FILE)fs.rmSync(FILE,{force:true}); }
  }
})().catch(e=>{ console.error(e); process.exitCode=1; });
