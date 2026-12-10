// Scratch: postseason data shapes after a full season (+ winter awards).
const path=require('node:path'),fs=require('node:fs'),{boot}=require('./boot.cjs');
(async()=>{const t0=Date.now();const {server,b,p}=await boot({days:+process.env.DAYS||380});console.log('booted',(Date.now()-t0)/1000|0);
  const o=await p.evaluate(()=>{const kinds={};(G.games||[]).forEach(g=>{const k=(g.kind||'')+'|'+(g.ps?'ps':'');kinds[k]=(kinds[k]||0)+1;});
    const ys=bkYears();const y=ys[ys.length-1];const D=y!=null?bkData(y):null;
    const psg=(G.games||[]).filter(g=>g.ps||/ps|post|wc|ks|po/i.test(g.kind||''));
    const p0=Object.values(G.players).find(p=>(p.hist||[]).some(h=>h.lvl&&!/^(1군|퓨처스)$/.test(h.lvl)));
    return {day:G.day,year:G.year,per:period(),stall:window.__stall,kinds,ys,D:D&&{keys:Object.keys(D),seeds:D.seeds,res:JSON.stringify(D.res).slice(0,600),order:JSON.stringify(D.order).slice(0,300)},
      psg:psg.length,psg0:psg[0]&&{kind:psg[0].kind,ps:psg[0].ps,day:psg[0].day,box:!!psg[0].box},
      aw:G.awards&&Object.keys(G.awards),awY:G.awards&&y!=null&&G.awards[y]&&{keys:Object.keys(G.awards[y]),gg:JSON.stringify(G.awards[y].gg).slice(0,700),mvp:JSON.stringify(G.awards[y].mvp).slice(0,300),psmvp:JSON.stringify(G.awards[y].ksMvp||G.awards[y].psMvp||G.awards[y].ksmvp||'').slice(0,300)},
      histLvls:[...new Set(Object.values(G.players).flatMap(p=>(p.hist||[]).map(h=>h.lvl)))],histPs:p0&&JSON.stringify(p0.hist.filter(h=>!/^(1군|퓨처스)$/.test(h.lvl))).slice(0,400),
      hl:(()=>{try{const h=histList().slice(-1)[0];return h&&{keys:Object.keys(h),ps:JSON.stringify(h.ps).slice(0,800)};}catch(e){return e.message;}})()};});
  fs.writeFileSync(path.join(__dirname,'shots','probe8.json'),JSON.stringify(o,null,1));
  await b.close();await server.close();console.log('ok',(Date.now()-t0)/1000|0);
})().catch(e=>{console.error(e);process.exit(1);});
