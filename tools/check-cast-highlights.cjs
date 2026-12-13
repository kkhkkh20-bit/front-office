// Real buttons, progress, clocks and recorded signals in the WebGL fallback.
// 3D title playback, grip and limb checks are in check-match3d-playback.cjs.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');

async function inspectReel(page){
 const read=await page.evaluate(()=>{
  const c=UI.cast,g=G.games[c.g],rows=g.pbp,raw=JSON.stringify(rows);
  const set=mode=>{
   const picked=[],pitches=[];
   rows.forEach((x,k)=>{
    if(!cKeep(g,k,mode))return;
    picked.push(k);
    const seq=cPitchSeq(g,k);
    pitches.push(seq.length-castPitchStart(g,k,seq,mode));
   });
   return {picked,pitches:pitches.reduce((a,b)=>a+b,0)};
  };
  const score=rows.flatMap((x,k)=>castScored(x,cBefore(g,k))?[k]:[]);
  const hr=rows.findIndex((x,k)=>x[3]==='HR'&&x[0]%2&&cBefore(g,k).sa>cBefore(g,k).sh&&x[8]>x[7]);
  const major=cHlSegs(g),short=cHlSegs(g,'key');
  const intros=[...major.scenes,...short.scenes].map(q=>castSegment(g,q,major.scenes.length));
  return {mode:c.mode,score,hr,away:rows.findIndex(x=>x[3]==='HR'&&x[0]%2===0),
   key:set('key'),hl:set('hl'),all:set('all'),n:rows.length,
   leak:intros.find(s=>/홈런|끝내기 안타|역전타|삼진 아웃/.test(s)),same:raw===JSON.stringify(rows)};
 });
 assert.equal(read.mode,'hl');
 assert(read.key.picked.length<read.hl.picked.length&&read.hl.picked.length<read.n);
 assert(read.key.pitches<read.hl.pitches&&read.hl.pitches<read.all.pitches);
 assert(read.hr>0&&read.away>0&&read.same&&!read.leak);
 for(const k of read.key.picked)assert(read.hl.picked.includes(k));
 for(const k of [...read.score,read.n-1])assert(read.key.picked.includes(k),'Missing required event '+k);
 assert.deepEqual(read.all.picked,Array.from({length:read.n},(_,i)=>i));
 assert.deepEqual(await page.locator('.cs-mode button').allTextContents(),['핵심 장면','주요 장면','전 경기']);
 assert.equal(await page.locator('.cs-mode button[aria-pressed="true"]').textContent(),'주요 장면');
 console.log('key/major/full',...['key','hl','all'].map(k=>[read[k].picked.length,read[k].pitches]),'scores',read.score.length);
 return read;
}
async function modeControls(page){
 await page.locator('.cs-mode [data-v="all"]').click();
 const before=await page.evaluate(()=>{
  const g=G.games[0],k=g.pbp.findIndex((r,i)=>typeof r[1]==='number'&&!cKeep(g,i,'key')&&cPitchSeq(g,i).length>=4);
  castJump(k,false);
  const seq=cPitchSeq(g,k);cShowPitch(g,k,seq,0);
  return {k,pitch:UI.cast.pitch};
 });
 assert(before.k>=0&&before.pitch.shown===1);
 await page.locator('.cs-mode [data-v="key"]').click();
 const paused=await page.evaluate(()=>{
  const c=UI.cast;
  c.hold=1;castHoldSync();const hold={...G.castHold};c.hold=0;delete G.castHold;
  return {k:c.k,pitch:c.pitch,mode:c.mode,resume:c.continueAt,hold};
 });
 assert.deepEqual([paused.k,paused.pitch],[before.k,before.pitch]);
 assert.equal(paused.resume,before.k);
 assert.equal(paused.mode,'key');
 assert.equal(paused.hold.mode,'key');
 assert.equal(paused.hold.k,before.k);
 await page.locator('.cs-mode [data-v="all"]').click();
 assert.equal(await page.locator('#md-seek').getAttribute('aria-valuetext'),null);
 await page.locator('.cs-mode [data-v="hl"]').click();
 await page.evaluate(()=>castJump(0,false));
}
async function scoreView(page,k,reduce=false){
 await page.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'});
 return page.evaluate(k=>{
  const g=G.games[0],q=s=>document.querySelector(s),card=q('#md-contact-card');
  const event=()=>q('#md-events [data-v="'+k+'"] .md-event-contact');
  castJump(k,false);
  const ready=q('#cs-flash').classList.contains('homer')||!q('#cs-swing').hidden||!card.hidden||!!event();
  const x=g.pbp[k],st=pbpState(g,k),seq=cPitchSeq(g,k),tid=x[0]%2?g.home:g.away;
  cShowPitch(g,k,seq,seq.length-1);
  cClutch(g,k);
  cBoard(g,st,true);
  const swing=q('#cs-swing'),flash=q('#cs-flash'),ph=x[20];
  const animation=getComputedStyle(card).animationName;
  for(const el of [card,q('.md-clutch')])for(const a of el?.getAnimations()||[])a.finish();
  const box=card.getBoundingClientRect(),field=q('.md-field-body').getBoundingClientRect();
  const avoid=[...document.querySelectorAll('.cs-3d[data-state="fallback"],.md-clutch,.md-pitch-detail[open]>.md-pitch-detail-body')]
    .map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height);
  const expectedStats=[['비거리',Math.round(Math.hypot(ph[4],ph[5]))+'m'],['타구 속도',ph[0]+'km/h'],['발사각',ph[1]+'°']];
  const fits=box.width>0&&box.height>0&&box.left>=field.left&&box.top>=field.top&&box.right<=field.right&&box.bottom<=field.bottom
    &&avoid.every(r=>box.left>=r.right||box.right<=r.left||box.top>=r.bottom||box.bottom<=r.top)
    &&[...card.querySelectorAll('dt,dd')].every(e=>e.clientWidth>0&&e.scrollWidth<=e.clientWidth+1);
  return {ready,tid,team:flash.dataset.team,headline:q('#md-score-change').textContent,
   impact:flash.style.getPropertyValue('--impact'),expected:castClub(tid).primary,
   effect:getComputedStyle(flash).animationName,fireworks:!!q('.cs-fw'),
   moment:q('#cs-cap').dataset.moment,trend:swing.dataset.trend,wp:swing.textContent,
   contact:card.textContent,stats:ph.slice(0,2).map(String),animation,fits,box:box.toJSON(),avoid:avoid.map(r=>r.toJSON()),
   color:card.style.getPropertyValue('--club'),batter:card.querySelector('strong').textContent,name:pcName(g,x[1]),
   labels:[...card.querySelectorAll('dl>div')].map(e=>[e.firstElementChild.textContent,e.lastElementChild.textContent]),expectedStats,
   saved:[...event().children].map(e=>[e.firstChild.textContent.trim(),e.lastElementChild.textContent])};
 },k);
}
function checkHomeRun(view,width){
 assert(!view.ready,'Revealed a homer on seek');
 assert(view.fits,width+' homer out of bounds, clipped or behind another panel '+JSON.stringify([view.box,view.avoid]));
 assert.equal(view.batter,view.name);
 assert.equal(view.color,view.expected);
 assert.deepEqual(view.labels,view.expectedStats);
 assert.deepEqual(view.saved,view.expectedStats);
}
async function responsive(page,hr){
 for(const [width,height] of [[1366,768],[1280,720],[1100,720],[1024,720],[844,390],[390,844],[360,740]]){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{castFit();castJump(0,false);A.castMore('1');});
  const check=await page.evaluate(()=>{
   const issues=[],field=document.querySelector('#cs-stage');
   if(document.documentElement.scrollWidth>innerWidth+1)issues.push('document');
   for(const b of document.querySelectorAll('.cs-mode button,.md-mobile-nav button')){
    const box=b.getBoundingClientRect();
    const hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
    if(!b.contains(hit)||box.width<10||box.left<0||box.right>innerWidth+1||box.bottom>innerHeight+1)issues.push([b.textContent,box.toJSON()]);
   }
   if(field.clientHeight<100)issues.push('field height '+field.clientHeight);
   A.castMore('0');return issues;
  });
  assert.deepEqual(check,[],width+' controls '+JSON.stringify(check));
  for(const v of ['teams','data','field']){
   const nav=page.locator('.md-mobile-nav [data-v="'+v+'"]');
   if(!await nav.isVisible())await page.locator('.md-more-btn').click();
   await nav.click({timeout:3500});
   assert.equal(await page.locator('.match-dashboard').getAttribute('data-view'),v,width+'px navigation');
  }
  await page.evaluate(()=>{document.getElementById('md-pitch-detail').open=innerWidth<=699;});
  const home=await scoreView(page,hr);
  checkHomeRun(home,width);
  assert.equal(home.animation,'cast-slate');
  assert(!home.ready&&home.moment==='homer'&&home.team===String(home.tid)&&home.impact===home.expected);
  assert.match(home.headline,/역전 홈런 \+3점/);
  assert.equal(home.trend,'up');
  assert.match(home.wp,/광주.*승리 확률.*%.*→.*%/);
  assert(home.stats.every(n=>home.contact.includes(n)));
  assert.equal(home.effect,'cast-homer-edge');
  const clean=await page.evaluate(()=>{
   const problem=[];
   for(const s of ['.md-replay','.cs-swing','#cs-cap','.md-field-body']){
    const el=document.querySelector(s),r=el.getBoundingClientRect();
    if(r.right>innerWidth+1||r.left<-1||r.bottom>innerHeight+1)problem.push([s,r.toJSON()]);
   }
   castJump(0,false);
   const q=s=>document.querySelector(s);
   if(q('.cs-fw')||q('.md-clutch')||q('#cs-flash.homer')||q('#cs-cap').dataset.moment||!q('#cs-swing').hidden||!q('#md-contact-card').hidden||q('.md-event-contact'))problem.push('stale effects');
   return problem;
  });
  assert.deepEqual(clean,[],width+' live '+JSON.stringify(clean));
 }
 await page.setViewportSize({width:1366,height:768});
}
async function checkMissingFlight(page,k){
 const issues=await page.evaluate(k=>{
  const g=G.games[0],x=g.pbp[k],card=document.getElementById('md-contact-card'),issues=[];
  const row=x.slice(),ph=x[20];
  // Legacy saves, an invalid measurement and a catch over the wall.
  for(const flight of [undefined,ph.slice(0,6),ph.with(0,0),ph.with(1,NaN),ph.with(4,Infinity),ph.with(7,5)]){
   row[20]=flight;
   mdShowContact(row,g);
   if(!card.hidden||card.textContent||mdHomerStats(row))issues.push(flight);
  }
  mdShowContact(x,g);
  if(card.hidden||!card.textContent)issues.push('restore');
  return issues;
 },k);
 assert.deepEqual(issues,[]);
}
// Verify the same rare fielding plays on the fallback field. Track
// actual throw destinations, not just a caption rendered after the play.
async function checkMapRundowns(page){
 const events=await page.evaluate(async()=>{
  const g=G.games[0],k=UI.cast.k,spd=UI.cast.spd,oldMode=UI.cast.mode;
  const [run,hit,next]=g.box.a.lineup.map(p=>p.id),pid=g.box.h.pit[0].id;
  const record=(id,o,outs,bases)=>[0,id,pid,o,outs,bases,0,0,0];
  const empty=[0,0,0],on=[run,0,0],one=record(run,'1B',0,on),later=record(next,'OUT',1,empty);
  later[0]=1;
  const sends=[],moves=[],results=[],ball=cBall,move=cPlace;
  async function replay(x,code){
   const game=G.games[0]={...g,pbp:[one,x,later],incidents:[],injS:[]};
   castJump(1,false);
   const plans=[cKeep(game,1,'hl'),cKeep(game,1,'key'),castRecapEdit(game,true).keep.has(1)];
   sends.length=moves.length=0;
   const badge=document.getElementById('md-score-change');
   let text='';
   const seen=new MutationObserver(()=>{if(!badge.hidden)text=badge.textContent;});
   seen.observe(badge,{attributes:true,attributeFilter:['hidden']});
   try{await cAnim(1);}finally{seen.disconnect();}
   const chased=x[24].relay;
   const stages=chased?moves.map(p=>p[0]):[];
   const bag=chased&&castChasePoint(chased,.32);
   const tag=chased&&sends.at(-1);
   const outs=Number(document.getElementById('cs-bso').dataset.outs);
   results.push({code,plans,outs,text,completed:UI.cast.completed,
     visible:!c3DActive()&&!!document.getElementById('cs-map'),
     path:chased?stages.length>=3&&stages.includes(CBS[1][0])&&Math.abs(tag[0]-bag[0])<.1&&
      !stages.includes(CBS[2][0])&&sends.some(p=>p[0]===CBS[2][0]):sends.length>=2,
     record:pbpText(x,game)});
  }
  try{
   cBall=(a,b,...r)=>{sends.push(b);return ball(a,b,...r);};
   cPlace=(el,pt,...r)=>{if(el?.dataset.k==='o'+run)moves.push(pt);return move(el,pt,...r);};
   UI.cast.spd=8;UI.cast.mode='key';
   const single=record(hit,'1B',1,[hit,0,0]);
   single[14]=[{id:run,from:1,to:3,result:'out'}];
   single[18]={bipType:'LD',fielder:'LF',ab:1};
   single[19]=[-26,69,'LD','LF'];
   single[20]=[126,15,-26,24,-32,62,7,0,-41,79,0,0,0,[[1,3,-18]]];
   single[24]={pos:'LF',relay:{base:3,id:run,from:1,result:'out',to:'3B',speed:27,trap:['LF','3B','2B'],gap:18}};
   await replay(single,'7-5-4');
   const caught=[0,'CS',run,1,empty,'PK'];
   caught[24]={trap:['P','1B','SS','1B'],base:2};
   await replay(caught,'1-3-6-3');
   const miss=[0,'SB',run,0,[0,run,0],'PKE'];
   miss[24]={trap:['P','1B','SS'],pos:'1B',base:2,error:'rundown'};
   await replay(miss,'1-E3');
   return results;
  }finally{
   cBall=ball;cPlace=move;G.games[0]=g;UI.cast.spd=spd;UI.cast.mode=oldMode;castJump(k,false);
  }
 });
 for(const [i,x] of events.entries()){
  assert(x.plans.every(Boolean)&&x.visible&&x.completed===1&&x.outs===(i===2?0:1)&&x.path&&
     x.text.includes(x.code)&&x.text.includes(i===2?'협살 탈출':'협살 아웃')&&x.record.includes('협살'),JSON.stringify(x));
 }
 console.log('2D rundown routes, safe on a bad throw, cuts and scoreboard passed');
}
async function checkAudio(page){
 await page.locator('#cs-snd').click();
 const mix=await page.evaluate(async()=>{
  const ac=sndReady();await SND.files;
  const bank=SND.buf;
  const rms=(buf,start=0,end=buf.duration)=>{
   const data=buf.getChannelData(0).subarray(start*buf.sampleRate,end*buf.sampleRate);
   let sum=0;for(const x of data)sum+=x*x;
   return Math.sqrt(sum/data.length);
  };
  const output=['cheer_hit','cheer_run','cheer_big','drive','homer'].map(k=>[k,bank[k]?.duration,rms(bank[k])]);
  const noise=bank.wood.map(b=>rms(b,0,.045));
  const bands=Array.from({length:4},(_,i)=>{const sample=sndSection(i,i%2===0);return [sample.p.pan.value,rms(sample.s.buffer)];});
  sfx('pitch');
  const duck=[...SND.shots].filter(x=>x.group==='band'&&x.fading).length;
  const home=sfx('cheer_hit',.6,1,true),away=sfx('cheer_big',.7,1,false);
  sfx('crack',1,1,G.games[0].pbp[34]);
  const shots=SND.shots.size;
  const key=castPace(UI.cast.mode);
  castJump(0,false);
  const cut=SND.shots.size;
  sfx('homer');A.castSnd();
  return {output,noise,bands,duck,shots,key,cut,muted:SND.shots.size,off:sfx('pitch')===null,
   pan:[home.p.pan.value,away.p.pan.value],rate:ac.sampleRate};
 });
 const d=mix.output;
 assert(d.every(a=>a[1]>0&&a[2]>.01),JSON.stringify(mix));
 assert(d[0][1]<d[1][1]&&d[1][1]<d[2][1]);
 assert(mix.noise.every((x,i,a)=>x>0&&(!i||x>a[i-1])));
 assert.equal(new Set(mix.bands.map(x=>x[1])).size,4);
 assert(mix.pan[0]>0&&mix.pan[1]<0&&mix.duck===4&&mix.shots>0);
 assert(mix.off&&!mix.cut&&!mix.muted);
 console.log('Audio',mix.rate,'Hz, four brass sections, bat, panning, cut and mute passed');
}
(async()=>{
 const server=await startHtmlServer(path.resolve(__dirname,'../index.html')),errors=[];
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
  const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&m.text().includes('중계 재생 오류'))errors.push(m.text());});
  await page.route(/^https?:/,r=>new URL(r.request().url()).origin===new URL(server.url).origin?r.continue():r.abort());
  await page.goto(server.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(()=>withRng(1203,()=>{
   buildWorld({lite:true});claimTeam(6);G.tut={done:true,step:99};G.medSet=true;
   G.day=G.cal.open;G.entryY=G.year;for(const t of G.teams)setEntry(t.id);
   // 1203 first game → first matching real game under the current ratings. Keep both the opposing HR and the three-run reversal.
   const h=G.user,a=G.teams.find(t=>t.id!==h).id;
   let game;
   for(let seed=1203;seed<1500;seed++){
    const trial=withRng(seed,()=>simGame(G.day,h,a,false));
    const hr=trial.pbp.find(x=>x[3]==='HR'&&x[0]%2&&x[8]-x[6]<x[7]&&x[8]>x[7]);
    if(hr?.[6]===3&&trial.pbp.findIndex(x=>x[3]==='HR'&&x[0]%2===0)>0){game=trial;break;}
   }
   if(!game)throw Error('No two-sided HR fixture with a go-ahead three-run HR');
   applyGame(G.day,h,a,game,false);
   G.games=[gameRecord(G.day,h,a,game,'')];
   localStorage.setItem('fo_snd','0');UI.title=false;UI.tab='home';render();A.cast(0);castJump(0,false);
  }));
  await page.waitForFunction(()=>document.getElementById('cs-3d')?.dataset.state==='fallback');
  const reel=await inspectReel(page);
  await modeControls(page);
  await responsive(page,reel.hr);
  const away=await scoreView(page,reel.away,true);
  assert(away.effect==='none'&&!away.fireworks&&away.trend==='down'&&away.team===String(away.tid));
  checkHomeRun(away,1366);
  assert.equal(away.animation,'none');
  await checkMissingFlight(page,reel.away);
  await checkAudio(page);
  await checkMapRundowns(page);
  await require('./lib/recap-playback.cjs')(page);
  assert.deepEqual(errors,[]);
  console.log('Three playback modes, score and homer readouts, seven viewports, saved mode and reduced motion passed');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
