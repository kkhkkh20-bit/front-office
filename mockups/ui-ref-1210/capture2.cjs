// Scratch capture for ideas 6-10 (mid-season) and 11 (MODE=ps, after a full season). Never shipped.
const path=require('node:path'),fs=require('node:fs'),{boot}=require('./boot.cjs');
const OUT=path.join(__dirname,'shots');
const CSS=fs.readFileSync(path.join(__dirname,'mock.css'),'utf8')+fs.readFileSync(path.join(__dirname,'mock2.css'),'utf8');
const JS=fs.readFileSync(path.join(__dirname,'mock2.js'),'utf8')+'\n'+(fs.existsSync(path.join(__dirname,'mock3.js'))?fs.readFileSync(path.join(__dirname,'mock3.js'),'utf8'):'');
const log=(...a)=>console.log(new Date().toISOString().slice(11,19),...a);
const PS=process.env.MODE==='ps';
(async()=>{const {server,b,p,errs}=await boot(PS?{days:0,toEnd:true}:{days:30});log('booted',await p.evaluate(()=>JSON.stringify(G.sea.tl&&G.sea.tl[0]).slice(0,200)));
  await p.evaluate(JS);
  const fit=fs.existsSync(path.join(OUT,'fit2.json'))?JSON.parse(fs.readFileSync(path.join(OUT,'fit2.json'),'utf8')):{};
  const reset=async()=>{await p.evaluate(()=>{document.querySelectorAll('#mk2-css').forEach(e=>e.remove());try{if(document.documentElement.classList.contains('detail-page-open'))A.detailBack();}catch(e){}try{closeSheets();}catch(e){}UI.tab='home';render();});await p.waitForTimeout(400);};
  const shot=async name=>{await p.waitForTimeout(150);const f=await p.evaluate(()=>({vScroll:document.documentElement.scrollHeight>innerHeight+2,hOverflow:document.documentElement.scrollWidth>innerWidth+2}));fit[name]=f;await p.screenshot({path:path.join(OUT,name+'.png')});log(name,JSON.stringify(f));};
  const BEFORE=PS?{
    '11-ps':async()=>{await p.evaluate(()=>{fmGoKey('league:stand');UI.it=UI.it||{};UI.it.stand='ps';render();});},
  }:{
    '6-pregame':()=>p.evaluate(()=>A.matchOpen()),
    '7-result':()=>p.evaluate(()=>{const gs=(G.games||[]).map((g,i)=>[g,i]).filter(([g])=>g.box&&(g.home===G.user||g.away===G.user));A.openGame(gs[gs.length-1][1]);}),
    '8-squad':async()=>{await p.evaluate(()=>{A.tab('roster');render();});},
    '9-board':()=>p.evaluate(()=>fmGoKey('roster:gplan')),
    '10-save':()=>p.evaluate(()=>fmGoKey('cfg:save')),
  };
  const AFTER=PS?{'11-ps':'MK3.ps()'}:{'6-pregame':'MK2.pregame()','7-result':'MK2.result()','8-squad':'MK2.squad(false)','9-board':'MK2.board()','10-save':'MK2.save()'};
  for(const [sz,w,h] of [['pc',1440,900],['m',390,844]]){
    await p.setViewportSize({width:w,height:h});
    for(const k in BEFORE){await reset();await BEFORE[k]();await p.waitForTimeout(900);await shot(`${sz}-before-${k}`);
      await reset();if(k==='8-squad'||k==='9-board'||k==='10-save'||k==='11-ps')await BEFORE[k]();await p.waitForTimeout(300);
      const r=await p.evaluate(([c,code])=>{const s=document.createElement('style');s.id='mk2-css';s.textContent=c;document.head.appendChild(s);return eval(code);},[CSS,AFTER[k]]).catch(e=>'ERR '+e.message);
      if(String(r).startsWith('ERR')||!r)log('mock',k,r);for(let t=0;t<4;t++){await p.waitForTimeout(800);if(!(await p.$('.m2'))){log('retry',k,t);await p.evaluate(code=>eval(code),AFTER[k]);}}
      await shot(`${sz}-after-${k}`);
      if(k==='8-squad'){await p.evaluate(()=>MK2.squad(true));await shot(`${sz}-after-8-squad-p`);}
    }
  }
  fit._errs=errs.slice(0,5);fs.writeFileSync(path.join(OUT,'fit2.json'),JSON.stringify(fit,null,1));
  await b.close();await server.close();log('done');
})().catch(e=>{console.error(e);process.exit(1);});
