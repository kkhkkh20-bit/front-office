/* Save packing check (12-12 save size): in the built index.html, a real save JSON goes through the sync packer (packJ), the
   piecewise packers (packPartsWorker, packPartsSync: 12-12 long save) and the main-thread CompressionStream fallback, and must come back byte-identical through unpack's
   decoder; a pre-12-12 plain slot body (deflate of plain JSON) and an LZ body still read; the packed body is smaller.
   Usage: SAVE=<G snapshot .json> node tools/check-save-pack-1212.cjs [index.html]   (snapshots: tools/perf-long-save-1204.cjs SNAP=...) */
const path=require('path'),fs=require('fs');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const {chromium}=require('playwright');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const SAVE=process.env.SAVE; if(!SAVE){ console.error('SAVE=<snapshot.json> needed'); process.exit(2); }
(async()=>{ const serving=await startHtmlServer(FILE); let b; let fail=0;
  try{ b=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
    const pg=await b.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message||e)));
    await pg.goto(serving.url); await pg.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
    const j=JSON.stringify(JSON.parse(fs.readFileSync(SAVE,'utf8')));
    const r=await pg.evaluate(async j=>{ const dec=s=>{ const txt=new TextDecoder().decode(fflate.inflateSync(unz15(s))); return JSON.stringify(svcOpen(JSON.parse(txt))); };
      const out={}; let t=performance.now(); const a=packJ(j); out.syncMs=Math.round(performance.now()-t); out.syncSame=dec(a)===j; out.packed=a.length;
      t=performance.now(); out.plain=z15(fflate.deflateSync(new TextEncoder().encode(j),{level:6})).length; out.plainMs=Math.round(performance.now()-t); t=performance.now(); for(let i=0;i<2;i++)packJ(j); out.sync2Ms=Math.round((performance.now()-t)/2); out.plainSame=dec(z15(fflate.deflateSync(new TextEncoder().encode(j),{level:6})))===j;
      /* 12-12 long save: autosave packs G piece by piece (gParts) in the Worker and on this thread; same text back, fingerprint of the plain text */
      G=JSON.parse(j); t=performance.now(); const wr=await packPartsWorker(gParts()); const w=wr.s; out.workerMs=Math.round(performance.now()-t); out.worker=!!zWorker(); out.workerSame=dec(w)===j; out.workerPacked=w.length<out.plain; out.workerHash=wr.h===svcHash(j);
      const sr=packPartsSync(gParts()); out.piecesSyncSame=dec(sr.s)===j&&sr.h===wr.h; G=null;
      const cs=new Blob([svcJ(j)]).stream().pipeThrough(new CompressionStream('deflate-raw')); const c=z15(new Uint8Array(await new Response(cs).arrayBuffer())); out.csSame=dec(c)===j;
      t=performance.now(); const g=unpack(a); out.unpackMs=Math.round(performance.now()-t); out.unpackOk=!!g&&JSON.stringify(g)===j;
      out.lzOk=(()=>{ const g2=unpack(LZString.compressToUTF16(j)); return !!g2&&JSON.stringify(g2)===j; })();
      return out; },j);
    console.log(JSON.stringify(r));
    const need=['syncSame','plainSame','worker','workerSame','workerPacked','workerHash','piecesSyncSame','csSame','unpackOk','lzOk']; for(const k of need)if(!r[k]){ console.log('FAIL '+k); fail++; }
    if(!(r.packed<r.plain)){ console.log('FAIL packed not smaller'); fail++; }
    if(errs.length){ console.log('FAIL page errors: '+errs.slice(0,3).join(' | ')); fail++; }
    console.log(fail?'save pack: FAIL':`save pack: PASS (slot chars ${r.plain} -> ${r.packed}, ${(100-100*r.packed/r.plain).toFixed(1)}% smaller)`);
  }finally{ if(b)await b.close(); await serving.close(); }
  process.exit(fail?1:0); })().catch(e=>{ console.error(e); process.exit(1); });
