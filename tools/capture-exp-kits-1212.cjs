const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');

const root=path.resolve(__dirname,'..');
const output=path.resolve(process.argv[3]||path.join(root,'docs/claude/exp-nick-1212'));

function setupLeague(){
  const cities=['청주','전주','천안','울산','춘천','원주','목포','포항','김해','제주'];
  // Move the first two labels into the illustrated kits to show their marks in the league.
  const nicknames=[...EXP_NICK.slice(-2),...EXP_NICK.slice(0,-2)];
  DEMO.on=false;
  withRng(1212,()=>{
    buildWorld({lite:true});
    claimTeam(0);
    hireMgr(G.mmarket[0].id,3);
    for(let i=0;i<EXP_KIT.length;i++){
      G.exp={city:cities[i],nick:nicknames[i],region:popReg(cities[i]),market:1};
      expAddTeam();
    }
  });
  G.user=12;
  G.year=2042;
  G.day=dnum(G.year,5,1);
  G.cal=withRng(1213,()=>buildCalendar(G.year));
  G.sea.y=G.year;
  for(const t of G.teams){
    const w=t.id<10?17-Math.floor(t.id/2):23-Math.floor((t.id-10)/2);
    G.sea.rec[t.id]={w,l:36-w,t:0};
  }
  G.tut={done:true,step:99};
  G.medSet=true;
  UI.title=false;
  const player=Object.values(G.players).find(p=>p.team===0&&!p.isP&&!p.foreign&&p.age>=30);
  player.team=G.user;
  withRng(1214,()=>{fillRoster(G.user,ROSTER_MIN);setEntry(G.user);});
  G.f6v=3;
  G.f6={...G.f6,[player.id]:5};
  G.f6r={...G.f6r,[G.user+':5']:player.id};
  window.expCapturePlayer=player.id;
  render();
}

async function preview(page,browser){
  const badges=await page.evaluate(()=>EXP_NICK.map((label,i)=>{
    const tid=[13,14][i]??TEAM_DEF.length+i;
    return {label,b:expBadge(tid,label),colors:expKit(tid).pal};
  }));
  const preview=await browser.newPage({viewport:{width:1160,height:715}});
  try{
    await preview.setContent(`<!doctype html><html lang="ko"><meta charset="utf-8"><base href="${page.url()}">
      <style>
      *{box-sizing:border-box}body{margin:0;padding:38px 46px;background:#f7f4ec;color:#182435;font:16px 'Noto Sans CJK KR',sans-serif}
      header{border-bottom:1px solid #bcb5a4;padding-bottom:18px;margin-bottom:18px}
      h1{font-size:30px;margin:0 0 4px}p{margin:0;color:#535b64;font-size:13px}
      main{display:grid;grid-template-columns:repeat(5,1fr);column-gap:12px;row-gap:15px}
      article{height:258px;text-align:center;padding:2px 10px}
      strong{display:block;margin:0 0 5px;font-size:16px;font-weight:700}
      .crest{width:160px;height:160px;display:block;margin:0 auto 3px}
      .examples{display:flex;justify-content:center;align-items:center;gap:10px}
      .examples span{height:16px;width:27px;border-radius:3px;border:1px solid #151a2730}
      small{color:#535b64;font-size:10px;letter-spacing:.07em}
      </style>
      <header><h1>프런트야구 신생 구단 엠블럼</h1><p>새 별칭 10종의 크레스트와 순위표용 16·24px 마크 · 색 조합은 예시</p></header>
      <main>${badges.map(({label,b,colors})=>`<article><img class="crest" src="${b.c}">
        <strong>${label}</strong><div class="examples">
        <img width="16" height="16" src="${b.s}"><img width="24" height="24" src="${b.s}">
        <span style="background:${colors[0]}"></span><span style="background:${colors[1]}"></span></div>
        <small>${colors[0]} / ${colors[1]}</small></article>`).join('')}</main>`);
    await preview.evaluate(()=>Promise.all([...document.images].map(im=>im.decode()).concat(document.fonts.ready)));
    await preview.screenshot({path:path.join(output,'emblems.png')});
  }finally{await preview.close();}
}

async function checkPortraits(page){
  await page.waitForFunction(()=>{
    const ready=u=>u&&u!==F6WAIT;
    const ids=G.teams.slice(12).map(t=>t.id);
    return ids.every(tid=>{
      const kit=expKit(tid),v=expPhotoVersion(tid);
      return [5,104,180,331,360].every(c=>ready(faceCut({s:'p',t:tid,c,v},true)))
        &&ready(faceCut({s:'am',t:kit.key,c:1,v},true))
        &&ready(faceCut(face17Address({team:tid},180),true));
    });
  },null,{timeout:90000});

  const variants=await page.evaluate(()=>{
    const teams=G.teams.slice(12);
    return [
      t=>faceCut({s:'p',t:t.id,c:5,v:expPhotoVersion(t.id)},true),
      t=>faceCut({s:'p',t:t.id,c:360,v:expPhotoVersion(t.id)},true),
      t=>faceCut({s:'am',t:expKit(t.id).key,c:1,v:expPhotoVersion(t.id)},true),
      t=>faceCut(face17Address({team:t.id},180),true),
    ].map(paint=>new Set(teams.map(paint)).size);
  });
  assert.deepEqual(variants,[8,8,8,8]);

  const pixels=await page.evaluate(()=>{
    const a={s:'p',t:12,c:5,v:expPhotoVersion(12)};
    const item=faceSheets(a,true).find(x=>x.im.ok&&x.cs===256);
    if(!item)return null;
    const {im,cs,cell,photo}=item;
    const raw=document.createElement('canvas');raw.width=raw.height=cs;
    const ctx=raw.getContext('2d'),sx=cell%10*im.pitch+im.off,sy=Math.floor(cell/10)*im.pitch+im.off;
    ctx.drawImage(im,sx,sy,cs,cs,0,0,cs,cs);
    const before=ctx.getImageData(0,0,cs,cs).data;
    const after=expPortraitCanvas(im,cs,cell,photo).getContext('2d').getImageData(0,0,cs,cs).data;
    const changes={hat:0,face:0,jersey:0};
    for(let y=0;y<cs;y++)for(let x=0;x<cs;x++){
      const i=(y*cs+x)*4;
      if(before[i]===after[i]&&before[i+1]===after[i+1]&&before[i+2]===after[i+2])continue;
      if(y<cs*.49)changes.hat++;
      else if(y<cs*.67)changes.face++;
      else changes.jersey++;
    }
    return changes;
  });
  assert.ok(pixels&&pixels.hat>1000&&pixels.jersey>1000&&pixels.face===0,JSON.stringify(pixels));
  console.log('PASS eight kits across professional, amateur and foreign photo families',pixels);
}

async function checkViewport(page,width,height){
  const [scrollWidth,scrollHeight,x,y]=await page.evaluate(()=>[
    document.documentElement.scrollWidth,document.documentElement.scrollHeight,scrollX,scrollY,
  ]);
  assert.ok(scrollWidth<=width&&x===0,`horizontal document overflow: ${scrollWidth}/${width}`);
  if(width===1366)assert.ok(scrollHeight<=height&&y===0,`desktop page scroll: ${scrollHeight}/${height}`);
}

(async()=>{
  fs.mkdirSync(output,{recursive:true});
  const server=await startSiteServer(process.argv[2]||root);
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('https://**/*',route=>route.abort());
    await page.goto(server.url,{timeout:120000});
    const start=page.locator('#site-title [data-v="mode"]');
    if(await start.count()){
      await page.waitForFunction(()=>typeof window.fronttimeOpen==='function');
      await page.evaluate(()=>window.fronttimeOpen());
    }
    await page.waitForFunction(()=>typeof expPortraitCanvas==='function'&&typeof buildWorld==='function',null,{timeout:120000});
    await page.evaluate(setupLeague);
    await checkPortraits(page);
    await preview(page,browser);
    for(const [width,height] of [[1366,768],[390,844]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{closeSheets();UI.it={...UI.it,stand:'tbl'};A.go('league:stand');});
      await page.waitForFunction(()=>Array.from({length:20},(_,id)=>id).every(id=>
        [...document.querySelectorAll('table img.badge[data-bt="'+id+'"]')].some(im=>im.complete&&im.naturalWidth>0)));
      await checkViewport(page,width,height);
      await page.screenshot({path:path.join(output,'standings-'+width+'.png')});
      await page.evaluate(()=>{UI.ptab='abil';A.player(expCapturePlayer);});
      await page.waitForFunction(()=>{
        const player=G.players[expCapturePlayer],image=document.querySelector('#sheet .pf-fm-face>img.av');
        return F6B.get(faceSVG(player))?.t===12&&image?.complete&&image.naturalWidth>=232;
      });
      await checkViewport(page,width,height);
      await page.screenshot({path:path.join(output,'player-'+width+'.png')});
      console.log('PASS standings and player profile',width,height);
    }
    assert.deepEqual(errors,[]);
  }finally{
    await browser?.close();
    await server.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
