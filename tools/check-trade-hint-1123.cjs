/* 카페 11-23 트레이드 선수별 반응 힌트: 협상 선수 목록에 단계 표시(숫자 없음)가 보이고, 설정을 끄면 사라진다.
   PC는 화면 스크롤 없이, 휴대폰 390px은 가로 넘침 없이. 사용: node tools/check-trade-hint-1123.cjs (CHROMIUM_EXECUTABLE_PATH로 브라우저 지정, SHOT_DIR로 화면 저장) */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
(async()=>{const root=process.env.REVIEW_ROOT||path.resolve(__dirname,'..');buildSite({root});const server=await startSiteServer(path.join(root,'site'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.waitForFunction(()=>typeof newGame==='function');
 const tid=await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=G.cal.open+10;G.last=null;
   return G.teams.find(t=>t.id!==G.user).id; });
 const open=async(side)=>{ await p.evaluate(([t,s])=>{ A.go('trade:table'); UI.trade={tid:t,give:[],get:[],msg:'',seg:'bat',side:s,sort:'cur'}; render(); },[tid,side]); await p.waitForTimeout(300); };
 const metrics=()=>p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,bw:document.body.scrollWidth}));
 for(const [width,height] of [[1366,768],[390,844]]){ await p.setViewportSize({width,height}); await p.waitForTimeout(200);
  for(const side of ['get','give']){ await open(side);
   const n=await p.locator('.trw .trh').count(), rows=await p.locator('.trws .trw').count(); assert.ok(rows>0&&n===rows,width+' '+side+': 힌트 '+n+'/'+rows);
   const txt=await p.locator('.trws').innerText(); const L=side==='get'?['내주기 아까워함','협상 가능','정리하고 싶어함']:['크게 원함','관심','무관심']; assert.ok(L.some(l=>txt.includes(l)),width+' '+side+': 단계 문구 없음');
   const hh=await p.evaluate(()=>[...document.querySelectorAll('.trh')].map(x=>x.outerHTML).join('')); assert.ok(!/[0-9]/.test(hh.replace(/trh-?[a-z]*/g,'')),width+': 힌트 안에 숫자 '+hh.slice(0,200));
   /* 하나 넣어 보면 그 줄도 힌트가 그대로 */
   await p.locator('.trws .trw-b').first().click(); await p.waitForTimeout(250); if(width<700){ const n2=await p.locator('.trws .trw .trh').count(); assert.ok(n2>0,width+': 고른 뒤 힌트 사라짐'); }
   const m=await metrics(); assert.ok(m.sw<=m.cw+1&&m.bw<=m.cw+1,width+' '+side+': 가로 넘침 '+JSON.stringify(m)); if(width>=1000)assert.ok(m.sh<=m.ch+1,width+' '+side+': PC 화면 스크롤 '+JSON.stringify(m));
   if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,'trhint-'+width+'-'+side+'.png')}); }
  /* 카페 11-25 마스터쉐프: ▲/▼ 힌트가 붙은 선수를 넣으면 반응 막대가 그 방향으로(또는 꽉 차/비어 그대로) 움직인다 */
  { let seen=0; for(const side of ['give','get'])for(const seg of ['bat','pit'])for(const d of ['up','down']){ await p.evaluate(([t,s,g])=>{ const th=domestic(t).filter(q=>!q.ys&&!q.foreign&&!(q.joinY>G.year)); A.go('trade:table'); UI.trade={tid:t,give:[],get:[th[Math.floor(th.length/2)].id],msg:'',seg:g,side:s,sort:'cur'}; render(); },[tid,side,seg]); await p.waitForTimeout(250);
    { const w=()=>p.evaluate(()=>{ const s=document.querySelector('.tbarm span'); if(s)return parseFloat(s.style.width); const tr=UI.trade, m=tradeMood(tr.tid,tr.give,tr.get,tr.cash||0,tr.pk); return m?m.w:null; }); /* 390px 목록 화면에는 막대가 안 그려진다: 같은 tradeMood 값으로 */
      const row=p.locator('.trws .trw:not(.on)').filter({has:p.locator('.trh-'+d)}).first(); if(!(await row.count()))continue;
      const w0=await w(); await row.locator('.trw-b').click(); await p.waitForTimeout(250); const w1=await w(); seen++;
      assert.ok(w0!=null&&w1!=null&&(d==='up'?w1>=w0:w1<=w0),width+' '+side+' '+seg+': '+d+' 힌트인데 막대 '+w0+'→'+w1); } }
   assert.ok(seen>=2,width+': ▲/▼ 힌트가 붙은 선수가 없음 '+seen);
   const m=await metrics(); assert.ok(m.sw<=m.cw+1&&m.bw<=m.cw+1,width+' 막대: 가로 넘침 '+JSON.stringify(m)); if(width>=1000)assert.ok(m.sh<=m.ch+1,width+' 막대: PC 화면 스크롤 '+JSON.stringify(m)); }
  /* 설정 카드 */
  await p.evaluate(()=>{ A.go('cfg:set'); UI.it=Object.assign(UI.it||{},{setg:'rule'}); render(); }); await p.waitForTimeout(300);
  if(!(await p.locator('button[data-a="trHintOff"]').count())){ const b=p.getByRole('button',{name:'경기·규칙',exact:true}); if(await b.count()){ await b.first().click(); await p.waitForTimeout(250); } }
  assert.equal(await p.locator('button[data-a="trHintOff"]').count(),2,width+': 설정에 힌트 켜기/끄기가 없음');
  const m=await metrics(); assert.ok(m.sw<=m.cw+1&&m.bw<=m.cw+1,width+' 설정: 가로 넘침 '+JSON.stringify(m)); if(width>=1000)assert.ok(m.sh<=m.ch+1,width+' 설정: PC 화면 스크롤 '+JSON.stringify(m));
  if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,'trhint-'+width+'-cfg.png')});
  await p.locator('button[data-a="trHintOff"][data-v="1"]').click(); await p.waitForTimeout(250); assert.equal(await p.evaluate(()=>G.cfg.trHintOff),true,width+': 끄기가 저장 안 됨');
  for(const side of ['get','give']){ await open(side); assert.equal(await p.locator('.trh').count(),0,width+' '+side+': 끈 뒤에도 힌트가 보임'); assert.ok(await p.locator('.trws .trw').count()>0,width+': 목록이 사라짐'); }
  await p.evaluate(()=>{ G.cfg.trHintOff=false; }); }
 assert.deepEqual(errors,[],'페이지 오류 '+errors.join(' | ')); console.log('트레이드 선수별 반응 힌트 점검 통과');
}finally{ if(browser)await browser.close(); server.close(); }})().catch(e=>{ console.error(e); process.exit(1); });
