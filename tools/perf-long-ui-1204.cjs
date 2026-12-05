/* Long-save screen/save timings in a real page (pairs with tools/perf-long-save-1204.cjs, which writes the snapshots).
   Loads a G snapshot into index.html and times render() of the heavy screens (median of 3) and the save path
   (prepG = JSON string on the UI thread, packJ = deflate, saveNow = full synchronous save).
   Usage: node tools/perf-long-ui-1204.cjs <snapshot.json> [more snapshots...]   (needs index.html: bash build.sh)
   env HTML (page file, default index.html), CHROMIUM_EXECUTABLE_PATH, SCREENS=home,me,... to limit. Renders must not change the game: G hash before/after is compared. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'); const {chromium}=require('playwright'); const {startHtmlServer}=require('./lib/ui-server.cjs');
const SNAPS=process.argv.slice(2); if(!SNAPS.length){ console.error('usage: node tools/perf-long-ui-1204.cjs <snapshot.json>...'); process.exit(2); }
const SCREENS=[['home','tab','home'],['inbox','tab','inbox'],['me','tab','me'],['roster','tab','roster'],['chron','go','club:chron'],['clubinfo','go','club:info'],['rec','go','league:rec'],['stat','go','league:stat'],['hist','go','league:hist'],['stand','go','league:stand'],['moves','go','transfer:moves'],['player','player',null],['retired','player','arch']];
const want=process.env.SCREENS?new Set(process.env.SCREENS.split(',')):null;
(async()=>{ const server=await startHtmlServer(process.env.HTML||path.resolve(__dirname,'../index.html'));
  const b=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
  try{ for(const file of SNAPS){ const p=await (await b.newContext({viewport:{width:1366,height:768}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.route(/fonts\.g/,r=>r.abort()); await p.route('**/__snap.json',r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(file)}));
    await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
    const info=await p.evaluate(async()=>{ const txt=await (await fetch('/__snap.json')).text(); const t0=performance.now(); G=JSON.parse(txt); migrateDraft(); const t1=performance.now();
      G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[]; UI.title=false; CUR_SLOT=1; SLOT_REV=0; SLOT_NEW=true; render(); return {bytes:txt.length,load:t1-t0,year:G.year}; });
    const hash=()=>p.evaluate(()=>{ const k=G.amBootMs; G.amBootMs=0; const s=JSON.stringify(G); G.amBootMs=k; let h=0; for(let i=0;i<s.length;i+=7)h=(h*31+s.charCodeAt(i))|0; return s.length+':'+h; });
    const h0=await hash(); const out={file:path.basename(file),year:info.year,MB:+(info.bytes/1e6).toFixed(2),parseMigrate:Math.round(info.load)};
    for(const [name,kind,v] of SCREENS){ if(want&&!want.has(name))continue;
      out[name]=await p.evaluate(([kind,v])=>{ try{ UI.player=null; UI.drawer=false;
          if(kind==='tab')A.tab(v); else if(kind==='go')A.go(v); else if(kind==='player'){ const id=v==='arch'?+Object.keys(G.arch||{}).slice(-1)[0]:(Object.values(G.players).filter(q=>q.team===G.user).sort((a,b)=>(b.hist||[]).length-(a.hist||[]).length)[0]||{}).id; A.player(id); }
          const L=[]; for(let i=0;i<3;i++){ const t=performance.now(); render(); L.push(performance.now()-t); } L.sort((a,b)=>a-b); return Math.round(L[1]); }catch(e){ return 'ERR '+String(e&&e.message||e).slice(0,80); } },[kind,v]); }
    const h1=await hash(); out.rendersKeepG=h0===h1||('changed '+h0+' -> '+h1);
    out.save=await p.evaluate(()=>{ const r={}; let t=performance.now(); const j=prepG(); r.prepG=Math.round(performance.now()-t); t=performance.now(); const z=packJ(j); r.packJ=Math.round(performance.now()-t); r.zMB=+(z.length*2/1e6).toFixed(2);
      _svJ=null; t=performance.now(); saveNow(); r.saveNow=Math.round(performance.now()-t); return r; });
    if(+process.env.DAYS>0)out.days=await p.evaluate(n=>{ /* DAYS=n: what one day of 진행 costs on the UI thread: engine day, inbox render, save string (median of n) */
      const q=L=>{ const a=L.slice().sort((x,y)=>x-y); return Math.round(a[Math.floor(a.length/2)]); }; const A0=[],R0=[],S0=[]; A.tab('inbox');
      for(let i=0;i<n;i++){ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null; for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
        let t=performance.now(); try{ advance('day'); }catch(e){} A0.push(performance.now()-t); G.res=null; t=performance.now(); render(); R0.push(performance.now()-t); t=performance.now(); prepG(); S0.push(performance.now()-t); }
      return {adv:q(A0),render:q(R0),prepG:q(S0)}; },+process.env.DAYS);
    if(errs.length)out.errors=errs.slice(0,3);
    console.log(JSON.stringify(out)); await p.context().close(); } }
  finally{ await b.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
