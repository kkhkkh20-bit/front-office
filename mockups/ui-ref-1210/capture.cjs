// Scratch capture (never shipped): before/after shots for the 5 UI ideas at 1440x900 and 390x844.
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('../../tools/node_modules/playwright'),{startHtmlServer}=require('../../tools/lib/ui-server.cjs');
const OUT=path.join(__dirname,'shots');fs.mkdirSync(OUT,{recursive:true});
const CSS=fs.readFileSync(path.join(__dirname,'mock.css'),'utf8'),JS=fs.readFileSync(path.join(__dirname,'mock.js'),'utf8');
const SIZES=[['pc',1440,900],['m',390,844]];
const log=(...a)=>console.log(new Date().toISOString().slice(11,19),...a);
(async()=>{
  const server=await startHtmlServer(process.env.GAME_HTML||path.resolve(__dirname,'../../index.html'));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  const p=await b.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(60000);
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(server.url);
  await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:300000});
  await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('home');});
  await p.evaluate(JS);await p.evaluate(c=>{window.__MKCSS=c;},CSS);
  const pid=await p.evaluate(()=>{const ps=Object.values(G.players).filter(x=>(x.t??x.team)===G.user);const s=ps.filter(x=>!x.pit&&x.pos!=='P').sort((a,b)=>(b.ovr||0)-(a.ovr||0));return (s[0]||ps[0]).id;});
  log('booted pid',pid);
  const fit={};
  async function screen(kind){
    await p.evaluate(()=>{document.querySelectorAll('#mk-css,.mk-extra,.mk-drawer').forEach(e=>e.remove());document.querySelectorAll('.mk-badge').forEach(e=>e.remove());});
    await p.evaluate(k=>{try{if(document.documentElement.classList.contains('detail-page-open'))A.detailBack();}catch(e){}
      if(k==='roster'){A.tab('roster');} else if(k==='inbox'){A.tab('inbox');} else if(k==='detail'){A.tab('roster');}
      render();},kind);
    await p.waitForTimeout(600);
    if(kind==='detail'){await p.evaluate(id=>A.player(String(id)),pid);await p.waitForTimeout(900);}
  }
  async function shot(name){
    const f=await p.evaluate(()=>({vScroll:document.documentElement.scrollHeight>innerHeight+2,hOverflow:document.documentElement.scrollWidth>innerWidth+2}));
    fit[name]=f;await p.screenshot({path:path.join(OUT,name+'.png')});log(name,JSON.stringify(f));
  }
  const IDEAS=[
    ['1-strip','roster',`MK.strip()`],
    ['2-chips','roster',`MK.chips()`],
    ['3-bars','detail',`MK.bars()`],
    ['4a-cards','inbox',`MK.cards()`],
    ['4b-header','detail',`MK.header()`],
    ['5-menu','roster',`MK.menu('roster','선수 명단')`],
    ['6-all','roster',`MK.strip();MK.chips();MK.menu('roster','선수 명단')`],
  ];
  for(const [sz,w,h] of SIZES){
    await p.setViewportSize({width:w,height:h});await p.waitForTimeout(400);
    for(const kind of ['roster','detail','inbox']){await screen(kind);await shot(`${sz}-before-${kind}`);}
    for(const [id,kind,code] of IDEAS){
      await screen(kind);
      await p.evaluate(c=>{MK.css(window.__MKCSS);return eval(c);},code).catch(e=>log('ERR',id,e.message));
      await p.waitForTimeout(300);
      await shot(`${sz}-after-${id}`);
    }
  }
  fs.writeFileSync(path.join(OUT,'fit.json'),JSON.stringify({fit,errs},null,1));
  await b.close();await server.close();log('done');
})().catch(e=>{console.error(e);process.exit(1);});
