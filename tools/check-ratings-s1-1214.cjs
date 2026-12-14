/* ratings S1 12-14 browser check + screenshots: node tools/check-ratings-s1-1214.cjs <index.html> <outDir>
   Player card: tendencies are words (no 1-100 pull/ground-ball rows), velocity is a km range, derived rows of another club's player go through
   the fixed scouting error (deterministic, engine values unchanged; the main-RNG count is checked in check-logic [12-14 능력치 S1]), detail rows fold under '세부', core tools show potential (PC) / toggle (390px).
   Layout: PC no page scroll, 390px no horizontal overflow. Set CHROMIUM_EXECUTABLE_PATH. */
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const [file,outDir]=process.argv.slice(2);
const {chromium}=require('playwright');
const {startHtmlServer}=require(path.join(__dirname,'lib/ui-server.cjs'));
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function boot(days){
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  let n=0; while(n++<400&&!(period()==='season'&&G.day>=G.cal.open+days)){ G.live=null; G.res=null; G.stops=[];
    for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
    if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
    if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){} (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} });
    try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){} try{ replyFA(); }catch(x){} advance('day'); }
  G.evs=[]; G.stops=[]; UI.tab='home'; render();
  const reg=q=>!q.prospect&&q.team!=null, bat=q=>{ const h=seasonTotal(q,G.year,'1군'); return h&&h.qb?h.qb[0]:0; };
  const ob=ownedOf(G.user).filter(q=>!q.isP&&reg(q)).sort((a,b)=>bat(b)-bat(a))[0], op=ownedOf(G.user).filter(q=>q.isP&&reg(q)).sort((a,b)=>(seasonTotal(b,G.year,'1군')?.outs||0)-(seasonTotal(a,G.year,'1군')?.outs||0))[0];
  const xb=Object.values(G.players).filter(q=>!q.isP&&reg(q)&&q.team!==G.user).sort((a,b)=>bat(b)-bat(a))[0];
  window.__ids={ob:ob.id,op:op.id,xb:xb.id};
  return [period(),G.day-G.cal.open,window.__ids];
}
function data(){ const P=G.players, I=window.__ids, ob=P[I.ob], op=P[I.op], xb=P[I.xb];
  const rows=d=>d.groups.flatMap(g=>g[1].map(r=>[g[0],r[0],r[1],r[2]||'']));
  const v0=RT2_FIELDS.map(f=>rt2Applies(xb,f[0])?rt2Val(xb,f[0]):null);
  const dOb=detailOf(ob,scoutReport(ob),true), dOp=detailOf(op,scoutReport(op),true), rx=scoutReport(xb), dX1=detailOf(xb,rx), dX2=detailOf(xb,scoutReport(xb)), dXe=(()=>{ const t=xb.team; xb.team=G.user; try{ return detailOf(xb,scoutReport(xb)); }finally{ xb.team=t; } })();
  let diff=0; dX1.groups.forEach((g,i)=>g[1].forEach((r,j)=>{ const e=dXe.groups[i]&&dXe.groups[i][1][j]; if(e&&typeof r[1]==='number'&&Math.abs(r[1]-e[1])>1e-9)diff++; }));
  return {ob:rows(dOb),op:rows(dOp),same:JSON.stringify(dX1.groups)===JSON.stringify(dX2.groups),diff,engine:RT2_FIELDS.every((f,i)=>v0[i]===(rt2Applies(xb,f[0])?rt2Val(xb,f[0]):null)),velo:[veloOf(op),veloMax(op)]}; }
async function open(page,id){ await page.evaluate(id=>{ closeSheets(); UI.pfDet=false; UI.pfCorePot=false; A.player(id); A.ptab('abil'); },id); await wait(600); }
const layout=page=>page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.documentElement.scrollHeight,innerHeight]);
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{ for(const dev of ['pc','m']){ const phone=dev==='m';
      const page=await browser.newPage({viewport:VIEW[dev],hasTouch:phone,isMobile:phone}); const errs=[];
      page.on('pageerror',e=>errs.push(e.message));
      await page.route('https://**/*',r=>r.abort()); await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
      page.setDefaultTimeout(600000);
      console.log(dev,'boot',JSON.stringify(await page.evaluate(boot,30)));
      if(!phone){ const D=await page.evaluate(data);
        assert.ok(![...D.ob,...D.op].some(r=>/당겨치기|땅볼 성향/.test(r[1])),'pull/ground-ball left as a 1-100 row');
        const tb=D.ob.filter(r=>r[0]==='성향'), tp=D.op.filter(r=>r[0]==='성향'); assert.ok(tb.length===4&&tb.every(r=>r[3]==='t')&&tp.length===1,'tendency rows '+JSON.stringify(tb));
        assert.ok(D.ob.some(r=>r[1]==='타구 방향'&&/(당겨치기|밀어치기|보통)( · \d+%)?$/.test(r[2])),'spray label '+JSON.stringify(tb));
        const v=D.op.find(r=>r[1]==='구속(km/h)'); assert.equal(v[2],D.velo[0]+'~'+D.velo[1]);
        assert.ok(D.same&&D.diff>=5&&D.engine,'fog '+JSON.stringify({same:D.same,diff:D.diff,engine:D.engine}));
        console.log('tendency',JSON.stringify(tb),JSON.stringify(tp),'velo',v[2],'fog rows',D.diff); }
      const ids=await page.evaluate(()=>window.__ids);
      for(const [k,id] of [['own-bat',ids.ob],['own-pit',ids.op],['other-bat',ids.xb]]){
        await open(page,id);
        const st=await page.evaluate(()=>{ const det=[...document.querySelectorAll('.pf-attributes .pf-attribute-row.det')], vis=e=>!!e.getClientRects().length;
          const fut=[...document.querySelectorAll('.pf-core-cell .pf-core-fut')];
          return {det:det.length,detVis:det.filter(e=>vis(e)&&!e.classList.contains('dom')).length,tend:!!document.querySelector('.pf-attribute-group[data-group="성향"]'),fut:fut.length,futVis:fut.filter(vis).length}; });
        assert.ok(st.det>0&&st.detVis===0&&st.tend,k+' fold/tendency '+JSON.stringify(st)); assert.ok(st.fut>0&&(phone?st.futVis===0:st.futVis===st.fut),k+' core potential '+JSON.stringify(st));
        let L=await layout(page); assert.ok(L[0]<=L[1],k+' horizontal overflow '+L); if(!phone)assert.ok(L[2]<=L[3],k+' PC page scroll '+L);
        fs.writeFileSync(path.join(outDir,`${k}-${dev}.png`),await page.screenshot());
        if(k==='own-bat'){ await page.evaluate(()=>A.pfDet()); await wait(400);
          const n=await page.evaluate(()=>[...document.querySelectorAll('.pf-attributes .pf-attribute-row.det')].filter(e=>e.getClientRects().length).length); assert.ok(n>0,'세부 does not unfold');
          L=await layout(page); assert.ok(L[0]<=L[1],'overflow after 세부 '+L); if(!phone)assert.ok(L[2]<=L[3],'PC page scroll after 세부 '+L);
          fs.writeFileSync(path.join(outDir,`${k}-detail-${dev}.png`),await page.screenshot());
          if(phone){ await page.evaluate(()=>{ UI.pfDet=false; A.pfCorePot(); }); await wait(400); const e=await page.$('.pf-core-grid'); if(e)await e.scrollIntoViewIfNeeded(); await wait(200);
            const f=await page.evaluate(()=>[...document.querySelectorAll('.pf-core-cell .pf-core-fut')].filter(e=>e.getClientRects().length).length); assert.ok(f>0,'phone toggle shows no potential');
            fs.writeFileSync(path.join(outDir,`${k}-pot-${dev}.png`),await page.screenshot()); } } }
      /* compare screen: velocity range in the table */
      await page.evaluate(()=>{ const I=window.__ids, P=G.players; const p2=Object.values(P).find(q=>q.isP&&!q.prospect&&q.team!=null&&q.team!==G.user); closeSheets(); UI.pcmp=[I.op,p2.id,I.ob]; A.pcmpOpen(); }); await wait(600);
      const vt=await page.evaluate(()=>{ const r=[...document.querySelectorAll('table.pcmp tr')].find(tr=>tr.firstElementChild&&tr.firstElementChild.textContent==='구속'); return r?[...r.children].slice(1).map(td=>td.textContent):null; });
      assert.ok(vt&&/^\d+~\d+km$/.test(vt[0])&&/^\d+~\d+km$/.test(vt[1]),'compare velocity '+vt);
      const L=await layout(page); assert.ok(L[0]<=L[1],'compare overflow '+L);
      fs.writeFileSync(path.join(outDir,`compare-${dev}.png`),await page.screenshot());
      assert.deepEqual(errs,[],'page errors'); console.log(dev,'ok');
      await page.close(); } }
  finally{ await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
