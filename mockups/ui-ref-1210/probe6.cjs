// Scratch: play a full season + postseason, capture current postseason page, save state for later capture.
const path=require('node:path'),fs=require('node:fs'),{boot}=require('./boot.cjs');
(async()=>{const t0=Date.now();const {server,b,p,step}=await boot({days:0});
  let last='';for(let k=0;k<80;k++){const st=await p.evaluate(()=>({per:period(),y:G.year,day:G.day,ps:G.ps?{done:!!G.ps.done,cur:!!G.ps.cur}:null}));
    const s=JSON.stringify(st);if(s!==last&&k%5===0)console.log(((Date.now()-t0)/1000|0)+'s',s);last=s;
    if(st.ps&&st.ps.done)break; if(st.y>2026)break; await step(5);}
  const o=await p.evaluate(()=>{const ps=G.ps;return {keys:ps&&Object.keys(ps),ser:ps&&JSON.stringify(ps.ser||ps.series||ps.rounds||'').slice(0,1500),seeds:ps&&JSON.stringify(ps.seeds||ps.teams||'').slice(0,400),stats:Object.keys(G.sea||{}).join(','),awards:JSON.stringify(G.awards||G.aw||'').slice(0,600)};});
  console.log(JSON.stringify(o,null,1));
  await p.evaluate(()=>{fmGoKey('league:stand');});await p.waitForTimeout(800);
  const tabs=await p.evaluate(()=>[...document.querySelectorAll('#app .seg button,#app .itabs button')].map(b=>b.textContent.trim()+'|'+(b.dataset.a||'')+'|'+(b.dataset.v||'')).slice(0,30));console.log(tabs.join('\n'));
  await p.screenshot({path:path.join(__dirname,'shots','probe-stand.png')});
  const psb=await p.$('#app button:has-text("포스트시즌")');if(psb){await psb.click();await p.waitForTimeout(1200);}
  await p.screenshot({path:path.join(__dirname,'shots','probe-ps.png')});
  // persist state so the capture script can reload it
  const snap=await p.evaluate(()=>{try{return JSON.stringify(prepG?prepG():G);}catch(e){return JSON.stringify(G);}}).catch(e=>null);
  if(snap)fs.writeFileSync(path.join(__dirname,'shots','ps-state.json'),snap);
  await b.close();await server.close();console.log('ok',(Date.now()-t0)/1000|0,snap?snap.length:0);
})().catch(e=>{console.error(e);process.exit(1);});
