// Scratch: data shapes for mockups 6-10 + squad 상세 view shot.
const path=require('node:path'),fs=require('node:fs'),{boot}=require('./boot.cjs');
(async()=>{const {server,b,p}=await boot({days:30});
  const o=await p.evaluate(()=>{const ps=Object.values(G.players).filter(x=>(x.t??x.team)===G.user);const bat=ps.find(x=>x.pos!=='P'&&!x.pit),pit=ps.find(x=>x.pos==='P'||x.pit);
    const sh=o=>{const r={};for(const k in o){const v=o[k];r[k]=v&&typeof v==='object'?(Array.isArray(v)?'arr'+v.length+':'+JSON.stringify(v).slice(0,80):'{'+Object.keys(v).slice(0,25).join(',')+'}'):v;}return r;};
    const gs=(G.games||[]).filter(g=>g.box&&(g.home===G.user||g.away===G.user));const g=gs[gs.length-1];
    const fns=['ovr','dv','condOf','POSS','projStarters','teamGames','nextGames','standings','stand','rankOf','teamRank','seasonLine','batLine','pitLine','pStat','statOf','sStat','bstat','pstat','avgOf','era','faceH','avImg','teamName','tname','tnm','tShort','logoH','badgeH','lineupOf','KG','abil','abils','RAT','pRat','batRat','pitRat','potOf','pot','starsOf','money','dstr','lastN','streak','teamStreak','recentForm','psGameContext','gpBt','btTxt','handTxt'];
    const have=fns.filter(f=>typeof window[f]!=='undefined');
    return {have,bat:sh(bat),pit:sh(pit),team:sh(G.teams[G.user]),rec:G.sea.rec[G.user],seaKeys:Object.keys(G.sea),game:g&&{keys:Object.keys(g),boxH:sh(g.box.h),boxHb0:JSON.stringify((g.box.h.b||g.box.h.bat||[])[0]||'').slice(0,300),boxHp0:JSON.stringify((g.box.h.p||g.box.h.pit||[])[0]||'').slice(0,300),line:JSON.stringify(g.line).slice(0,200),res:JSON.stringify(g.res).slice(0,300)},lineup:JSON.stringify(G.lineup&&G.lineup[G.user]||G.lineup).slice(0,400),next:JSON.stringify((typeof nextGames==='function'&&nextGames(1))||'').slice(0,300)};});
  fs.writeFileSync(path.join(__dirname,'shots','probe7.json'),JSON.stringify(o,null,1));
  await p.evaluate(()=>{A.tab('roster');render();});await p.waitForTimeout(600);
  await p.selectOption('#app select >> nth=3','상세').catch(e=>console.log('sel',e.message));await p.waitForTimeout(1000);
  await p.screenshot({path:path.join(__dirname,'shots','probe-squad-detail.png')});
  await b.close();await server.close();console.log('ok');
})().catch(e=>{console.error(e);process.exit(1);});
