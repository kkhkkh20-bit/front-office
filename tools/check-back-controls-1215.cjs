// Cafe #981. Run with the packaged site directory or the built index.html.
// The game is a disposable seeded fixture. Do not record or touch user saves.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const shots=process.env.SHOT_DIR;

function inspectFrame(){
  const top=document.querySelector('header.top .tbar');
  const arrows=document.querySelectorAll('.phone-back');
  const b=arrows[0],box=x=>x.getBoundingClientRect();
  const buttons=top?[...top.children].filter(x=>x.offsetWidth):[];
  const tooWide=buttons.filter(x=>box(x).left<-.5||box(x).right>innerWidth+1).map(x=>x.className);
  const blocked=buttons.filter(x=>{
    const {x:l,y:t,width:w,height:h}=box(x);
    if(!x.matches('button,.club,.gsearch,.goset')||x.disabled)return false;
    return !x.contains(document.elementFromPoint(l+w/2,t+h/2));
  }).map(x=>x.className);
  const short=top?.querySelector('.go-count');
  const doc=document.documentElement;
  return {
    width:innerWidth,scroll:doc.scrollWidth-innerWidth,height:doc.scrollHeight-innerHeight,
    blocked,tooWide,arrows:arrows.length,backHeight:b?.offsetHeight,backWidth:b?.offsetWidth,
    shortLabel:short?!!short.offsetWidth&&short.scrollWidth<=short.clientWidth+1:undefined,
    budget:top?.querySelector('.hbud')?.innerText
  };
}

function checkPalette(){
  const light=hex=>hex.substring(1).match(/../g).reduce((sum,h,i)=>{
    const c=parseInt(h,16)/255;
    return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  },0);
  const samples=['#ff0000','#00ff00','#0000ff','#faeb42','#e20058','#003686'];
  for(let i=0;i<256;i++)samples.push('#'+i.toString(16).padStart(2,'0').repeat(3));
  for(const main of samples)for(const club of [true,false]){
    const colors=foSkinPalette({main,bg:'#141a1f'},club),ink=light(colors['go-ink']);
    for(const key of ['go','go-hi','go-start','go-drop']){
      const fill=light(colors[key]),contrast=(Math.max(fill,ink)+.05)/(Math.min(fill,ink)+.05);
      if(contrast<4.5)throw Error([main,key,contrast].join(' '));
    }
  }
  return samples.length*2;
}

async function test(B,width,height){
  const {page:p,settle,errors}=await B.prepare(width,height);
  const phone=width<700;
  const tap=async selector=>{
    const el=p.locator(selector+':visible').first();
    await el[phone?'tap':'click']({timeout:5500});
    await settle();
  };
  const shot=async name=>{if(shots)await p.screenshot({path:path.join(shots,name+'.png')});};
  const press=()=>tap('.phone-back');
  const system=async()=>{
    const url=p.url();
    await p.goBack({waitUntil:'commit'});
    await settle(240);
    assert.equal(p.url(),url,'left this game');
    assert(await p.evaluate(()=>!!G&&!UI.title&&!!history.state?.foGuard),'back guard was not restored');
  };
  const check=async key=>{
    const s=await p.evaluate(()=>({k:fmNavKey(),stack:UI.navH.slice(),index:UI.navI,exit:!!UI.backExit}));
    assert.equal(s.k,key,JSON.stringify(s));
    assert.equal(s.stack[s.index],key,JSON.stringify(s));
    assert(!s.exit,'unexpected exit prompt at '+key);
    console.log('PASS',width,key,s.index);
  };
  const go=async key=>{await p.evaluate(v=>A.go(v),key);await settle();};
  const fresh=async()=>{await p.evaluate(()=>{closeSheets();UI.fromMail=null;UI.navH=[];UI.navI=-1;A.tab('home');});await settle(300);};
  const frame=async w=>{
    const f=await p.evaluate(inspectFrame),s=JSON.stringify(f);
    assert.equal(f.width,w,s);
    assert(f.scroll<=1,s);
    assert.equal(f.arrows,w<1100?1:0,s);
    assert(!f.blocked.length&&!f.tooWide.length,s);
    if(f.arrows)assert(f.backHeight>=44&&f.backWidth>=29,s);
    if(w<700)assert(f.shortLabel!==false,s);
    if(w>=1100)assert(f.height<=1,s);
    return f;
  };
  const resize=async(w,h)=>{
    await p.setViewportSize({width:w,height:h});await settle(420);
  };
  try{
    await fresh();await frame(width);await check('home');
    await shot('home-'+width);
    if(phone){
      assert(await p.locator('.phone-back').isDisabled(),'the header must never exit the game');
      await tap('.bnav button[data-v=roster]');await check('roster:list');
      await tap('.bnav button[data-v=trade]');await check('trade:market');
      await shot('trade-'+width);
      await resize(768,838);await frame(768);await check('trade:market');
      await system();await check('roster:list');await shot('back-768');
      await resize(390,844);await press();await check('home');
      await system();
      assert(await p.evaluate(()=>UI.backExit>0),'expected first root back to warn');
      await tap('.bnav button[data-v=inbox]');await check('inbox');
      await tap('.ibr[data-mid]');
      assert(await p.evaluate(()=>!!UI.ibOpen),'open mail on phone');
      await system();
      assert(!await p.evaluate(()=>!!UI.ibOpen),'mail body -> list');
      await check('inbox');
      await press();await check('home');
      await tap('.bnav [data-a=menu]');
      assert(await p.evaluate(()=>!!UI.menu));
      await system();assert(!await p.evaluate(()=>!!UI.menu));await check('home');
      await tap('.bnav button[data-v=roster]');
      await shot('roster-'+width);
      await tap('#app main.content [data-a=player]');
      assert(await p.evaluate(()=>UI.sheet!=null),'open player card');
      await system();assert(await p.evaluate(()=>UI.sheet==null),'card -> list');await check('roster:list');
      await p.evaluate(()=>A.itab('roster:diag'));await settle();await check('roster:diag');
      await press();await check('roster:list');
      await go('staff:scouts');await check('staff:scouts:focus');
      await p.evaluate(()=>A.itab('scoutpg:watch'));await settle();await check('staff:scouts:watch');
      await press();await check('staff:scouts:focus');
      await system();await check('roster:list');
      await go('club:owner');await check('club:owner:main');
      await p.evaluate(()=>A.ownGo('rec'));await settle();await check('club:owner:rec');
      await p.evaluate(()=>A.ownGo('rel'));await settle();await check('club:owner:rel');
      await system();await check('club:owner:rec');
      await press();await check('club:owner:main');
      await system();await check('roster:list');
      await go('cfg:set');await check('cfg:set:view');
      await tap('[data-a=itab][data-v="setg:run"]');await check('cfg:set:run');
      await system();await check('cfg:set:view');await press();await check('roster:list');
      await go('league:stat');await check('league:stat:lrep');
      await go('league:park');await check('league:stat:park');
      await resize(1100,800);await check('league:stat:park');
      await resize(390,844);await check('league:stat:park');
      await system();await check('league:stat:lrep');
      await press();await check('roster:list');
      await press();await check('home');
      // Another team's roster and the club overview are separate history entries.
      const other=async()=>{await p.evaluate(()=>A.lteamRos('1'));await settle();await check('roster:team:1');};
      await go('trade:market');await other();
      await press();await check('trade:market');await press();await check('home');
      await go('roster:list');await other();await go('trade:market');
      await system();await check('roster:team:1');await system();await check('roster:list');
      await press();await check('home');
      await go('league:stand');await p.evaluate(()=>A.lteam('1'));await settle();await check('clubInspect:1:overview');
      await go('trade:market');await system();await check('clubInspect:1:overview');
      await system();await check('league:stand');await press();await check('home');
      await p.evaluate(()=>{UI.navH=[];UI.navI=-1;A.go('trade:market');});
      await settle();await check('trade:market');
      await press();await check('home');
      for(const [w,h] of [[320,568],[344,882],[360,780],[390,844],[412,915],[620,351],[700,855],[768,838],[820,1080],[900,862],[1024,720],[1099,800],[1100,800],[390,844]]){
        await resize(w,h);await frame(w);
        if([320,344,820,1099].includes(w))await shot('home-'+w);
      }
      assert.deepEqual(await p.evaluate(()=>UI.navH),['home'],'folding the phone creates no navigation');
    }else{
      assert(!await p.locator('.phone-back').count());
      await go('roster:list');await check('roster:list');await frame(width);
      await shot('roster-'+width);
      await go('trade:market');await check('trade:market');await frame(width);
      await tap('[data-a=fmBack]');await check('roster:list');
      await tap('[data-a=fmFwd]');await check('trade:market');
      await system();await check('roster:list');
    }
    await go('cfg:set');await frame(width);
    const pref=async()=>p.evaluate(()=>[document.documentElement.dataset.foButtons,localStorage.getItem('fronttime-button-style'),document.documentElement.dataset.foSkin,localStorage.getItem(FO_RATING_KEY)]);
    console.log('PASS',await p.evaluate(checkPalette),'palettes with readable advance controls');
    const before=await pref();
    assert.equal(before[0],'modern');
    const style=async v=>{
      const select='button[data-a=foButtonsChoose][data-v='+v+']';
      await tap(select);
      const current=await pref();
      assert.deepEqual(current,[v,v,...before.slice(2)]);
      assert.equal(await p.locator(select+':visible').first().getAttribute('aria-pressed'),'true');
      await shot(v+'-'+width);
    };
    const measure=()=>p.evaluate(()=>[...document.querySelectorAll('#app button,#app select')].filter(e=>e.offsetWidth).map(e=>[e.dataset.a,e.dataset.v,e.offsetWidth,e.offsetHeight,getComputedStyle(e).fontSize]));
    const dims=await measure();
    await style('classic');assert.deepEqual(await measure(),dims,'control measurements changed');
    await style('modern');await style('classic');
    await p.reload();
    await p.evaluate(()=>window.fronttimeOpen?.());
    await p.waitForFunction(()=>document.documentElement.dataset.foButtons==='classic',null,{timeout:15000});
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'back navigation, viewport and independent button setting');
  }catch(e){
    await shot('failed-'+width).catch(()=>{});
    console.error('Page errors',errors.slice(0,4));
    throw e;
  }finally{await p.close();}
}

(async()=>{
  const site=path.resolve(process.argv[2]||'index.html');
  if(shots)fs.mkdirSync(shots,{recursive:true});
  const B=await reviewBrowser(site,{site:fs.statSync(site).isDirectory()});
  try{
    await test(B,390,844);
    await test(B,1366,768);
  }finally{await B.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
