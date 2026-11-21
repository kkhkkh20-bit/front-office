// Title-only event visibility. No request in this check writes to a public service.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),src=fs.readFileSync(path.join(root,'src/ui/cup/01_cup_ui.js'),'utf8');
const gateSource=src.slice(src.indexOf('const cupDl='),src.indexOf('function cupEntsLoad()'));
const cfg=(extra={})=>({id:'title-gate-test',deadline:'2099-12-31 21:00',open:true,...extra});
const pub=day=>({v:1,id:'title-gate-test',day});
const cases=[
  ['unopened closed config',cfg({open:false}),null,false],
  ['unopened closed config without deadline',cfg({open:false,deadline:''}),null,false],
  ['closed config with unpublished day zero',cfg({open:false}),pub(0),false],
  ['other tournament publication cannot open the menu',cfg({open:false}),{...pub(1),id:'old'},false],
  ['active registration',cfg(),null,true],
  ['legacy open default',cfg({open:undefined}),null,true],
  ['expired registration keeps the existing stage-two menu',cfg({deadline:'2000-01-01 21:00'}),null,true],
  ['closed registration with published day one',cfg({open:false}),pub(1),true],
  ['closed registration with published day six',cfg({open:false}),pub(6),true],
  ['completed day seven',cfg({open:false}),pub(7),false],
  ['no config despite old result cache',null,null,false],
  ['config fetch failure despite old result cache','fail',null,false],
  ['closed config and publication fetch failure',cfg({open:false}),'fail',false],
  ['open config and publication fetch failure',cfg(),'fail',true],
];
async function unit(){
  let fail=0;
  for(const [name,config,publication,on] of cases){
    const CUP={cfg:null,pub:null},HOF={data:{v:1,cups:[{id:'old',champ:{name:'Old winner'}}]}},cache=JSON.stringify(HOF),calls=[];let inserted=0,renders=0;
    const settings={insertAdjacentHTML:(where,html)=>{assert.equal(where,'beforebegin');assert.match(html,/data-v="cuphof"/);inserted++;}};
    const nav={querySelector:s=>s.includes('cuphof')?(inserted?{}:null):settings};
    const api=new Function('CUP','HOF','cupApi','document','xfAvail','render','FrontOfficeCore',gateSource+'\nreturn {cupEventOn,cupTitleProbe,cupStage,state:CUP_T};')(
      CUP,HOF,async route=>{calls.push(route);if((route===''?config:publication)==='fail')throw Error('mock network failure');return route===''?{r:{ok:!!config},j:config?{cup:config}:{}}:{r:{ok:!!publication},j:publication||{}};},
      {querySelector:s=>s==='.fb-menu'?nav:null},()=>true,()=>{renders++;},{cupKstMs:d=>d?Date.parse(d.replace(' ','T')+'+09:00'):null});
    try{
      assert.equal(api.cupEventOn(),false,'pending probe must not show the event');
      await new Promise(resolve=>setImmediate(resolve));
      assert.equal(api.state.on,on);assert.equal(inserted,on?1:0);assert.equal(renders,0,'title probe must not rerender the whole startup page');
      api.cupTitleProbe();assert.equal(inserted,on?1:0,'duplicate title button');assert.equal(calls.length,2,'only config and publication are queried');
      assert.equal(JSON.stringify(HOF),cache,'title probe changed cached Hall of Fame data');console.log('PASS '+name);
    }catch(e){fail++;console.error('FAIL '+name+'\n'+e.stack);}
  }
  assert.equal(fail,0,fail+' title gate cases failed');console.log(cases.length+' title gate cases passed');
}
async function browser(){
  const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
  const server=await startHtmlServer(path.join(root,'index.html'));let b;
  try{
    b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [1366,390])for(const [name,config,publication,on] of [cases[0],cases[4],cases[8],cases[9]]){
      const p=await b.newPage({viewport:{width,height:width===390?844:768}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
      await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
      await p.route('https://www.googletagmanager.com/**',r=>r.fulfill({body:'',contentType:'text/javascript'}));
      let release;const ready=new Promise(resolve=>release=resolve);
      await p.route('**/api/cup**',async r=>{await ready;const tail=new URL(r.request().url()).pathname.slice('/api/cup'.length);await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(tail===''?{cup:config}:tail==='/pub'?publication||{}:{})});});
      await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await p.evaluate(()=>{window.titleGateBefore={title:document.querySelector('.fb-title'),logo:document.querySelector('.fb-wordmark'),menu:document.querySelector('.fb-menu')};window.titleGateRenders=0;const old=render;render=(...args)=>{titleGateRenders++;return old(...args);};});
      release();await p.waitForFunction(()=>CUP_T.st==='on'||CUP_T.st==='none');
      assert.equal(await p.locator('.fb-menu [data-v="cuphof"]').count(),on?1:0,width+' '+name);
      assert.ok(await p.evaluate(()=>titleGateBefore.title===document.querySelector('.fb-title')&&titleGateBefore.logo===document.querySelector('.fb-wordmark')&&titleGateBefore.menu===document.querySelector('.fb-menu')&&titleGateRenders===0),'startup DOM or render changed');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'title horizontal overflow');assert.deepEqual(errors,[]);
      console.log('PASS browser '+width+'px '+name+'; startup DOM retained');await p.close();
    }
  }finally{await b?.close();await server.close();}
}
(async()=>{await unit();if(process.argv.includes('--browser'))await browser();})().catch(e=>{console.error(e.stack);process.exitCode=1;});
