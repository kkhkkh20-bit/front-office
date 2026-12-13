const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright');
const {buildSite}=require('./build-site.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');
const dest=process.env.SHOT||path.resolve(__dirname,'../artifacts/kit-crest');
const out=fs.mkdtempSync(path.join(os.tmpdir(),'club-art-'));
(async()=>{
 let server,browser;
 try{
  fs.mkdirSync(dest,{recursive:true});
  buildSite({root:path.resolve(__dirname,'..'),out});
  server=await startSiteServer(out);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const page=await browser.newPage({viewport:{width:1366,height:768}}),gallery=await browser.newPage(),errors=[];
  for(const p of [page,gallery]){
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'&&/svg|attribute/i.test(m.text()))errors.push(m.text());});
   await p.route('https://**/*',r=>r.abort());
  }
  await page.goto(server.url);
  await page.evaluate(()=>window.fronttimeOpen());
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
  if(await page.locator('.tpn-ok').count())await page.locator('.tpn-ok').click();
  const cards=await page.evaluate(async()=>{
   withRng(1212,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
   G.tut={done:true,step:99};G.medSet=true;UI.title=false;
   const club=G.teams[2];
   if(applyTeamNames([{id:2,nick:'골든윙스'}])||!clubVectorTeam(club,2))throw Error('nick-only edit');
   if(setTeamLogo(2,{c1:'#124875',c2:'#ffd16b'}))throw Error('palette edit');
   const before=JSON.stringify(G),rng=FO_RNG;
   const html=[],shapes=new Set(),patterns=new Set();
   try{
    FO_RNG=()=>{throw Error('unexpected draw');};
    for(let id=12;id<20;id++){
     const t={id,city:'해오름',nick:EXP_NICK[id-12],born:2032,hue:expKit(id).hue};
     const world={...G,teams:{...G.teams,[id]:t}};
     const box=document.createElement('div');
     box.innerHTML=[24,32,104].map(n=>badge(id,n,world)).join('');
     if(box.children.length!==3)throw Error('missing expansion crest');
     for(const im of box.children){
      await im.decode();
      if(im.src!==clubVectorArt(t,id,im.width===104?'crest':'mini'))throw Error('wrong expansion art');
     }
     for(const kind of ['home','away']){
      const im=new Image();im.src=clubVectorArt(t,id,kind);await im.decode();
     }
     const i=(id*5+3)&7;
     for(const [j,[c1,c2]] of [['#124875','#ffd16b'],['#9a2348','#ffd6b7'],['#127163','#b9ec9d']].entries()){
      const sample={...t,logo:{c1,c2},nick:['샛별','바람새','번개','산맥','왕관','파도','다이아','북극성'][i]};
      const img=(kind,n)=>`<img src="${clubVectorArt(sample,id,kind)}" width="${n}" height="${n}">`;
      shapes.add(clubVectorArt({...sample,nick:'A',logo:{} ,id:12},id,'mini'));
      patterns.add(clubVectorArt({...sample,nick:'A',logo:{},id:12},id,'home'));
      html[8*j+i]=`<section><b>0${i+1}</b>${img('mini',24)}${img('mini',32)}${img('crest',76)}${img('home',80)}${img('away',80)}</section>`;
     }
    }
    if(shapes.size!==8||patterns.size!==8)throw Error('duplicate art');
    const odd={...club,disp:'A<&"아주긴구단이름',logo:{c1:'#ffffff',c2:'#ffffff'}};
    for(const k of ['mini','crest','home','away']){
     const im=new Image();im.src=clubVectorArt(odd,2,k);await im.decode();
    }
    if(before!==JSON.stringify(G))throw Error('save changed');
   }finally{FO_RNG=rng;}
   A.go('roster');
   return html;
  });
  await gallery.setContent(`<!doctype html><html lang="ko"><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;padding:12px;background:#111d31;color:white;font:14px Arial,sans-serif}
    header,section{display:flex;align-items:center;justify-content:space-between}
    header{height:52px;padding:0 8px;font-size:20px}span{font-size:13px;color:#b7cedf}
    main{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
    article{border-radius:10px;overflow:hidden;background:#f1f4f8}
    section{height:86px;padding:0 16px;color:#55667a;border-bottom:1px solid #cbd6e1}
    section:nth-child(even){background:white}b{font:700 12px monospace}
    @media(max-width:1100px){main{grid-template-columns:1fr}section{padding:0 6px}header{font-size:16px}span{font-size:11px}}
   </style><header><strong>프런트야구　/　구단 디자인</strong><span>24 · 32px　엠블럼　홈　원정</span></header>
   <main>${[0,8,16].map(i=>'<article>'+cards.slice(i,i+8).join('')+'</article>').join('')}</main></html>`);
  assert.equal(await gallery.locator('img').count(),120);
  await gallery.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
  for(const [width,height] of [[1366,768],[390,844]]){
   for(const p of [gallery,page])await p.setViewportSize({width,height});
   async function shot(p,key){
    const [w,h]=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
    assert.ok(w<=width&&(width===390||h<=height),key+' '+w+'x'+h);
    await p.screenshot({path:path.join(dest,key+'-'+width+'.png'),fullPage:p===gallery});
    console.log('PASS',key,w,h);
   }
   await shot(gallery,'gallery');
   await page.evaluate(()=>{closeSheets();A.lteam('2');});
   await page.waitForFunction(()=>UI.tab==='club'&&UI.clubInspect===2);
   if(await page.locator('.tpn-ok').count())await page.locator('.tpn-ok').click();
   const shirts=page.locator('.uni-row img[src^="data:image/svg"]');
   await shirts.first().waitFor({state:'attached',timeout:6000});
   await shirts.first().scrollIntoViewIfNeeded();
   await shirts.evaluateAll(els=>Promise.all(els.map(i=>i.decode())));
   assert.ok(await shirts.count()>=2);
   assert.ok(await shirts.first().evaluate(el=>{
    const r=el.getBoundingClientRect(),f=el.closest('figure'),card=el.closest('.fxc-uni');
    return r.height>=72&&f.querySelector('figcaption').getBoundingClientRect().bottom<=card.getBoundingClientRect().bottom;
   }));
   await shot(page,'club');
   await page.evaluate(()=>A.teamInspectTab('roster'));
   await page.locator('img.badge[data-bt="2"]').first().waitFor({state:'attached',timeout:6000});
   await shot(page,'roster');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();await server?.close();fs.rmSync(out,{force:true,recursive:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
