/* Long-save inbox action probe (cafe 12-12: iPhone Safari tab killed on every inbox decision in a ~75-season save).
   Loads a G snapshot into index.html, adds one inbox decision (evNew 'fan'), then clicks its button like a player and waits until
   the debounced autosave has written the slot. Reports per action:
     click ms  : the click handler (evPick + save() + renders), CPU throttled 4x
     save ms   : main-thread time of the autosave (prepG + write), 4x
     peak MB   : renderer process peak RSS (Linux VmHWM, reset before the click) minus the RSS before the click: main thread,
                 save Worker and DOM together, the closest desktop stand-in for iOS WebKit's per-tab memory limit
     heap MB   : main-thread JS heap after the action (precise memory info)
   Usage: node tools/perf-inbox-action-1212.cjs <snapshot.json> [more...]   (needs index.html: bash build.sh)
   env HTML, CHROMIUM_EXECUTABLE_PATH, ACTIONS (default 3), THROTTLE (default 4). Linux only (reads /proc). */
const fs=require('fs'),path=require('path'),cp=require('child_process'); const {chromium}=require('playwright'); const http=require('http');
/* page and snapshot from one local server (a route fulfil sends the body over the DevTools socket, which drops bodies of ~70 MB) */
async function serve(html){ const page=fs.readFileSync(html); let snap=null; const sv=http.createServer((q,r)=>{ if(q.url==='/'){ r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}); r.end(page); } else if(q.url==='/__snap.json'&&snap){ r.writeHead(200,{'Content-Type':'application/json'}); fs.createReadStream(snap).pipe(r); } else { r.writeHead(404); r.end(); } });
  await new Promise(ok=>sv.listen(0,'127.0.0.1',ok)); return {url:`http://127.0.0.1:${sv.address().port}/`,set:f=>{ snap=f; },close:()=>new Promise(ok=>sv.close(ok))}; }
const SNAPS=process.argv.slice(2); if(!SNAPS.length){ console.error('usage: node tools/perf-inbox-action-1212.cjs <snapshot.json>...'); process.exit(2); }
const N=+process.env.ACTIONS||3, THR=+process.env.THROTTLE||4, PROF=process.env.PROF||''; /* PROF=1: CPU profile (self ms, 4x) of the last action, click to saved; PROF=click: the click handler only */
const procStat=pid=>{ const s=fs.readFileSync(`/proc/${pid}/status`,'utf8'); const g=k=>+((s.match(new RegExp('^'+k+':\\s+(\\d+)','m'))||[])[1]||0)/1024; return {rss:g('VmRSS'),hwm:g('VmHWM')}; };
const renderers=()=>cp.execSync('ps -eo pid,args').toString().split('\n').filter(l=>/--type=renderer/.test(l)&&!/--extension-process/.test(l)).map(l=>+l.trim().split(/\s+/)[0]);
const mb=x=>Math.round(x);
(async()=>{ const server=await serve(process.env.HTML||path.resolve(__dirname,'../index.html'));
  const b=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--enable-precise-memory-info','--js-flags=--expose-gc','--renderer-process-limit=1']});
  try{ for(const file of SNAPS){ const before=new Set(renderers()); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.route(/fonts\.g/,r=>r.abort()); server.set(path.resolve(file)); p.on('crash',()=>console.log('renderer crashed: '+path.basename(file)));
    await p.goto(server.url); await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:180000});
    const pid=renderers().filter(x=>!before.has(x)).map(x=>[x,procStat(x).rss]).sort((a,c)=>c[1]-a[1])[0]?.[0]||renderers().map(x=>[x,procStat(x).rss]).sort((a,c)=>c[1]-a[1])[0][0];
    const info=await p.evaluate(async()=>{ const txt=await (await fetch('/__snap.json')).text(); G=JSON.parse(txt); migrateDraft();
      G.tut={done:true,step:99}; G.medSet=true; G.stops=[]; G.deleg={}; G.evPol={}; UI.title=false; CUR_SLOT=1; SLOT_REV=0; SLOT_NEW=true; UI.tab='inbox'; render(); svMark(); /* like boot: the loaded save is the last-saved state */
      return {bytes:txt.length,year:G.year,startY:G.startY||null,mail:(G.mail||[]).length}; });
    const cdp=await ctx.newCDPSession(p); const out={file:path.basename(file),year:info.year,saveMB:+(info.bytes/1e6).toFixed(1),actions:[]};
    for(let k=0;k<N;k++){
      const mid=await p.evaluate(()=>{ const e=evNew('fan','팬 행사 제안','측정용 결정입니다.',[{l:'진행',fx:'팬 +1'},{l:'보류',fx:'변화 없음'}]); UI.tab='inbox'; A.mailJump(e.mid); render(); return e.mid; });
      await p.waitForFunction(()=>!_svT&&!_svBusy,null,{timeout:300000,polling:200}); await p.evaluate(()=>{ gc(); gc(); }); for(const w of p.workers())try{ await w.evaluate('gc(); gc();'); }catch(e){} await new Promise(r=>setTimeout(r,1500));
      const s0=procStat(pid); fs.writeFileSync(`/proc/${pid}/clear_refs`,'5'); const hwm0=procStat(pid).hwm;
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:THR}); if(PROF&&k===N-1){ await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval',{interval:200}); await cdp.send('Profiler.start'); }
      const c=await p.evaluate(mid=>{ window.__sv={ms:0,depth:0,keep:{}}; const S=window.__sv; /* main-thread save work: text (prepG, gParts/gText for the Worker), packing on this thread, slot write */
        for(const name of ['prepG','gParts','packPartsWorker','packPartsSync','packJ','writeSlot'])if(typeof window[name]==='function'){ const f0=S.keep[name]=window[name]; window[name]=function(){ const t=performance.now(); S.depth++; try{ return f0.apply(this,arguments); } finally{ if(--S.depth===0)S.ms+=performance.now()-t; } }; }
        const btn=document.querySelector(`[data-a="mailAct"][data-v="${mid}:0"]`); const t=performance.now(); if(btn)btn.click(); else A.mailAct(mid+':0'); return {btn:!!btn,click:performance.now()-t}; },mid);
      let prof=null; if(PROF==='click'&&k===N-1)prof=(await cdp.send('Profiler.stop')).profile;
      const r=Object.assign(c,await p.evaluate(async()=>{ const S=window.__sv; const t1=performance.now(); while((_svT||_svBusy)&&performance.now()-t1<600000)await new Promise(r=>setTimeout(r,50)); const wait=performance.now()-t1; for(const k in S.keep)window[k]=S.keep[k];
        return {save:S.ms,wait,heap:performance.memory.usedJSHeapSize/1048576,ok:!_svFail,err:SAVE_ERR}; }));
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
      if(PROF&&k===N-1){ const profile=prof||(await cdp.send('Profiler.stop')).profile; const self={},byId=new Map(profile.nodes.map(n=>[n.id,n])); const dt=(profile.endTime-profile.startTime)/1000/Math.max(1,profile.samples.length);
        for(const id of profile.samples){ const n=byId.get(id); const key=n.callFrame.functionName+'@'+n.callFrame.lineNumber; self[key]=(self[key]||0)+dt; }
        out.profile=Object.entries(self).filter(([k])=>!/^\(idle\)|^\(program\)/.test(k)).sort((a,c)=>c[1]-a[1]).slice(0,25).map(([k,v])=>k+' '+v.toFixed(0)); }
      const s1=procStat(pid); out.actions.push({click:mb(r.click),save:mb(r.save),saveWait:mb(r.wait),rss0:mb(s0.rss),peakRss:mb(s1.hwm),peakOverBase:mb(s1.hwm-s0.rss),heapAfter:mb(r.heap),saved:r.ok,btn:r.btn,...(r.ok?{}:{err:String(r.err).slice(0,80)})});
    }
    if(errs.length)out.errors=errs.slice(0,3);
    console.log(JSON.stringify(out)); await ctx.close(); } }
  finally{ await b.close(); await server.close(); } })().catch(e=>{ console.error(e); process.exit(1); });
