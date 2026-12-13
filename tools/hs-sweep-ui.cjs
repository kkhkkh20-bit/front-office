/* HS sweep, UI part (audit 12-13): loads every snapshot written by `SNAP=<dir> node tools/hs-sweep.cjs` into the built index.html
   (JSON.parse + migrateDraft, as a save load) and renders each HS screen once: 고교·대학 hub tabs, 내 학교 tabs, the director school's page.
   Logs page errors / render exceptions per snapshot and tab. Usage: SNAP=<dir> node tools/hs-sweep-ui.cjs */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'),dir=process.env.SNAP; if(!dir){ console.error('SNAP=<dir> required'); process.exit(2); }
 const files=fs.readdirSync(dir).filter(f=>f.endsWith('.json.gz')).sort(); const bad=[];
 const server=await startHtmlServer(path.join(root,'index.html'));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
 try{
  const page=await (await browser.newContext({viewport:{width:1366,height:768}})).newPage(); let errs=[];
  page.on('pageerror',e=>errs.push(String(e.message).slice(0,200))); page.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push('console: '+m.text().slice(0,200)); });
  await page.route('https://**/*',r=>r.abort()); await page.goto(server.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  for(const f of files){ const s=zlib.gunzipSync(fs.readFileSync(path.join(dir,f))).toString('utf8'); errs=[];
   const r=await page.evaluate(s=>{ const out=[]; try{ G=JSON.parse(s); migrateDraft(); }catch(e){ return [['load',String(e.stack||e).slice(0,300)]]; }
     UI.title=false; UI.it=UI.it||{}; const go=(tag,fn)=>{ try{ fn(); render(); const t=document.querySelector('#app')?.innerText||''; if(/오류가 발생|undefined|NaN/.test(t)){ const m=/.{0,40}(오류가 발생|undefined|NaN).{0,40}/.exec(t); out.push([tag,'text: '+(m?m[0]:'')]); } }catch(e){ out.push([tag,String(e.stack||e).split('\n').slice(0,3).join(' | ').slice(0,300)]); } };
     const hub=hsDir()?['dir','sum','lg','tour','rec','aw','col','ply','sch']:['sum','lg','tour','rec','aw','col','ply','sch','dir'];
     for(const k of hub)go('amhub:'+k,()=>{ UI.amSch=null; UI.amP=null; A.go('league:am'); UI.it.amhub=k; });
     if(hsDir()){ for(const k of ['fin','staff','fac','rec','sq','tr','pg','comp','game','career','combine']){ go('hsd:'+k,()=>{ A.go('league:am'); UI.it.amhub='dir'; UI.it.hsd=k; }); if(!document.querySelector('.hsj'))out.push(['hsd:'+k,'director screen (.hsj) not rendered']); }
       go('school',()=>clubPageOpen('sch:'+hsDir().n,'home')); }
     else { const n=Object.keys(schList()).sort()[0]; go('school',()=>clubPageOpen('sch:'+n,'home')); }
     return out; },s);
   for(const [tag,msg] of r)bad.push(`${f} ${tag}: ${msg}`); for(const e of [...new Set(errs)])bad.push(`${f} pageerror: ${e}`);
   console.log(`${f}: ${r.length+errs.length?'PROBLEMS '+(r.length+errs.length):'ok'}`); }
 } finally { await browser.close(); server.close&&server.close(); }
 console.log(bad.length?'FINDINGS\n  '+bad.join('\n  '):'UI sweep: no render errors');
})().catch(e=>{ console.error(e); process.exit(1); });
