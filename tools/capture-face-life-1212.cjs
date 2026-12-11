const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.argv[3]||path.join(root,'docs/claude/face-age-wt-1212'));
const slot=Number(process.env.FACE_SLOT||16);

function fixture(slot){
  DEMO.on=false;
  withRng(1212,()=>{
    buildWorld({lite:true});
    claimTeam(0);
    hireMgr(G.mmarket[0].id,3);
  });
  const p=playersOf(G.user).find(p=>!p.foreign&&!p.isP&&p.team===G.user);
  Object.assign(p,{age:22,ht:185,wtE:85});
  G.fam??={};
  G.fam[p.id]={k:'21',c:slot};
  G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.menu=false;
  window.faceSample=p.id;
}

async function comparisons(page){
  await page.evaluate(()=>faceSVG(G.players[faceSample]));
  await page.waitForFunction(()=>F6B.has(faceSVG(G.players[faceSample])));
  const address=await page.evaluate(()=>F6B.get(faceSVG(G.players[faceSample])));
  assert.equal(address.c,slot);
  assert.equal(address.s,'am');
  await page.evaluate(address=>face6Bust(address),address);
  await page.waitForFunction(a=>{face6Bust(a);return F6C.get('B'+faceKeyOf(a))?.done;},address);
  return page.evaluate(()=>{
    const p=G.players[faceSample],before=JSON.stringify(G),rng=FO_RNG;
    FO_RNG=()=>{throw Error('Portrait called the main RNG');};
    try{
      const ages=[22,30,38,45],weights=[74,85,94,105];
      const variants=ages.map(age=>weights.map(wtE=>{
        const person={...p,age,wtE},small=faceSVG(person),a=F6B.get(small);
        return {age,wtE,small,large:faceBust(small),life:a.life,cell:a.c};
      }));
      const keep=JSON.stringify(G)===before;
      const a=F6B.get(variants[3][3].small);
      const z=faceSheets(a,true)[0],old=z.im.faceLifeKey;
      let fallback;
      try{
        z.im.faceLifeKey='unmapped-image';
        const base=face6Cut(z.im,z.cs,z.cell,...z.cr,true,z.fc,z.photo);
        fallback=face6Cut(z.im,z.cs,z.cell,...z.cr,true,z.fc,z.photo,15)===base;
      }finally{z.im.faceLifeKey=old;}
      return {variants,keep,fallback,name:p.name,body:p.ht};
    }finally{FO_RNG=rng;}
  });
}

async function artwork(browser,heading,subtitle,rows,file){
  const page=await browser.newPage({viewport:{width:1180,height:403}});
  try{
    await page.setContent(`<!doctype html><html lang="ko"><meta charset="utf-8"><style>
      *{box-sizing:border-box}body{margin:0;background:#111820;color:#ecf4f3;font:15px system-ui,sans-serif;padding:26px 33px}
      header{margin-bottom:20px}h1{font-size:25px;margin:0 0 4px}p{color:#9fb4b7;margin:0}
      main{display:grid;grid-template-columns:repeat(4,1fr);gap:15px}
      figure{margin:0;border:1px solid #36525a;border-radius:9px;background:#1a262d;overflow:hidden}
      img{display:block;width:100%;height:247px;object-fit:contain;background:#202a30}
      figcaption{padding:9px 13px;border-top:1px solid #36525a;display:flex;justify-content:space-between;align-items:center}
      strong{font-size:17px}small{color:#b0c8ca;font-size:13px}
      </style><header><h1></h1><p></p></header><main></main>`);
    await page.evaluate(({heading,subtitle,rows})=>{
      document.querySelector('h1').textContent=heading;
      document.querySelector('p').textContent=subtitle;
      for(const {label,detail,src} of rows){
        const card=document.createElement('figure'),img=new Image(),caption=document.createElement('figcaption');
        const main=document.createElement('strong'),sub=document.createElement('small');
        img.src=src;img.alt=label;main.textContent=label;sub.textContent=detail;
        caption.append(main,sub);card.append(img,caption);document.querySelector('main').append(card);
      }
    },{heading,subtitle,rows});
    await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth));
    await page.screenshot({path:path.join(out,file)});
  }finally{await page.close();}
}

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const server=await startSiteServer(process.argv[2]||path.join(root,'site'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
    for(const [width,height] of [[1366,768],[390,844]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const errors=[],sheets=new Set();
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(r.url().includes('/assets/v21/amateur200/sheets/'))sheets.add(new URL(r.url()).pathname);});
      await page.route('https://**/*',req=>req.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>typeof window.fronttimeOpen==='function');
      await page.evaluate(()=>window.fronttimeOpen());
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      assert.equal(sheets.size,0,'Title requested a FACE21 sheet');
      await page.evaluate(fixture,slot);
      if(width===1366){
        await page.evaluate(()=>faceSVG(G.players[faceSample]));
        await page.waitForFunction(()=>F6B.has(faceSVG(G.players[faceSample])));
        assert.equal(sheets.size,1,'Small portrait fetched a redundant sheet');
        assert.match([...sheets][0],/\/256\//);
        const m=await comparisons(page);
        assert.equal(new Set(m.variants.flat().map(v=>v.large)).size,16);
        assert.equal(new Set(m.variants.flat().map(v=>v.small)).size,16);
        assert.deepEqual(m.variants.flat().map(v=>v.life),Array.from({length:16},(_,i)=>i));
        assert(m.variants.flat().every(v=>v.cell===slot));
        assert(m.keep&&m.fallback);
        assert.equal(sheets.size,2,'Opening the bust requested unrelated sheets');
        const ob=await page.evaluate(()=>{
          G.obFace??={};G.obFace.fixture=faceSample;
          const person={persona:'coach',pid:'fixture',team:G.user,age:45};
          const u=face7Src(person),a=F6B.get(u);
          return {cell:a?.c,life:a?.life,family:a?.s};
        });
        assert.deepEqual(ob,{cell:slot,life:13,family:'am'});
        await artwork(browser,`${m.name} · 나이별 얼굴`,`같은 얼굴 시트 · ${m.body}cm · 85kg 고정`,m.variants.map(r=>({label:r[1].age+'세',detail:'85kg',src:r[1].large})),'age.png');
        await artwork(browser,`${m.name} · 체중별 얼굴`,`같은 얼굴 시트 · 30세 · ${m.body}cm 고정`,m.variants[1].map((v,i)=>({label:['마름','보통','통통','무거움'][i],detail:v.wtE+'kg',src:v.large})),'weight.png');
      }
      await page.evaluate(()=>{
        const p=G.players[faceSample];
        p.age=38;p.wtE=94;
        render();A.player(p.id);
      });
      await page.waitForFunction(()=>{
        const p=G.players[faceSample],expected=faceBust(faceSVG(p)),photo=document.querySelector('#sheet .pf-fm-face>img.av');
        return expected&&photo?.getAttribute('src')===expected&&photo.complete&&photo.naturalWidth>=464;
      });
      const viewport=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));
      assert.equal(viewport.w,width);
      assert(viewport.sw<=viewport.w,'Page overflowed horizontally');
      if(width===1366)assert(viewport.sh<=viewport.h,'Desktop document scrolls');
      assert.deepEqual(errors,[]);
      await page.screenshot({path:path.join(out,'profile-'+width+'.png')});
      await page.close();
      console.log('PASS portrait '+width+'×'+height+', FACE21 variant and layout');
    }
    console.log('PASS 16 combinations, same slot, retired coach, missing variant and unchanged save/RNG');
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
