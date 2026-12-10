// Scratch: mobile DOM for header + roster row.
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('../../tools/node_modules/playwright'),{startHtmlServer}=require('../../tools/lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../../index.html'));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  const p=await b.newPage({viewport:{width:390,height:844}});
  await p.goto(server.url);
  await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:300000});
  await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.tab('roster');render();});
  await p.waitForTimeout(800);
  const o=await p.evaluate(()=>{const strip=s=>s.replace(/src="data:[^"]{40,}"/g,'src="…"');
    const hdr=document.querySelector('#app header, #app .fmtop, #app .topbar, #app .hdr');
    const tr=document.querySelector('#app table tbody tr:nth-child(2)');
    return {hdr:hdr&&strip(hdr.outerHTML).slice(0,2500),tr:tr&&strip(tr.outerHTML).slice(0,2500),
      tops:[...document.querySelectorAll('#app > * , #app > * > *')].slice(0,12).map(e=>e.tagName+'.'+e.className)};});
  console.log(JSON.stringify(o,null,1));
  await b.close();await server.close();
})().catch(e=>{console.error(e);process.exit(1);});
