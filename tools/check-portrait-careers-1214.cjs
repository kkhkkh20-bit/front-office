/* Career photos in the real game. Set SITE_DIR to verify a split build.
   Compare the original identity (collection, slot), not the cropped URL.
   Different kits, age stages and detail sizes can share one identity. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const root=path.resolve(__dirname,'..'),split=process.env.SITE_DIR;
const log=(msg,report)=>console.log('PASS',msg,JSON.stringify(report));

function prepare(){
  DEMO.on=false;
  withRng(121405,()=>{
    buildWorld({lite:true});UI.world=G;UI.worldJ=true;G=null;UI.smode='take';
    A.startGo('0');hireMgr(G.mmarket[0].id,3);
  });
  G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;closeSheets();
  const save=JSON.stringify(G);
  window.restore=()=>{closeSheets();G=JSON.parse(save);worldReset();};
  window.expectPhoto=(ok,reason)=>{if(!ok)throw Error(reason);};
  window.quiet=fn=>{
    const rng=FO_RNG;FO_RNG=()=>{throw Error('Portrait advanced the main RNG');};
    try{return fn();}finally{FO_RNG=rng;}
  };
  window.readyPhoto=async fn=>{
    for(let i=0;i<12;i++){
      const result=fn();if(result)return result;
      await Promise.all(Object.values(F6IMG).filter(im=>!im.ok&&!im.bad).map(im=>im.decode().catch(()=>{})));
      await new Promise(requestAnimationFrame);
    }
    throw Error('Unresolved photograph '+fn.toString().slice(0,90));
  };
  window.addr=async fn=>readyPhoto(()=>F6B.get(quiet(fn)));
  window.frontPhoto=c=>{const t=document.createElement('template');t.innerHTML=frtFace(c);return t.content.querySelector('img')?.getAttribute('src');};
}

function winter(n){
  restore();
  if(n===20)withRng(121401,()=>{
    schList();amCols();amFillOpen(G.year);
    const cities=['전주','춘천','제주','울산','포항','성남','천안','청주','부천','안산'];
    for(const city of cities){Object.assign(expInit(),{city,nick:'확장'+G.teams.length});expAddTeam();}
  });
  expectPhoto(G.teams.length===n,'Failed expansion');
  G.day=dnum(G.year,11,1);frtDaily();
}

async function offices(){
  const year=G.year,staff=new Map(),seen=new Map(),images=new Set();
  let minRest=Infinity,max=0;
  const slots=F8L('front',false);
  // 242 → 278. A 20-club market first ran short after 36 seasons.
  expectPhoto(slots.length>=278,'Missing civilian photographs');
  await readyPhoto(()=>slots.map(x=>faceCut({s:'f8',c:x.c})).every(u=>F6B.has(u)));
  const tmp=document.createElement('template');
  const months=1200;
  for(let k=0;k<months;k++){
    const month=10+k;
    G.year=year+Math.floor(month/12);G.day=dnum(G.year,month%12+1,1);frtDaily();
    const list=[...frtAll(),...G.frt.mkt].filter(x=>x.ob==null);
    // All offices and current offers, including employees not on this page.
    const held=new Set();
    quiet(()=>{
      for(const p of k%2?list.reverse():list){
        const a=face7Idx({persona:'staff',role:'front',pid:p.id,age:p.age,female:p.female});
        expectPhoto(a.k==='8'&&FACE8.ids[a.c].r==='front'&&!held.has(a.c),'Shared civilian slot '+a.c+' in month '+k);
        expectPhoto(!staff.has(p.id)||staff.get(p.id)===a.c,'Replaced employee '+p.id);
        const old=seen.get(a.c);
        if(old&&old.id!==p.id)minRest=Math.min(minRest,G.year-old.year);
        held.add(a.c);staff.set(p.id,a.c);seen.set(a.c,{id:p.id,year:G.year});images.add(a.c);
      }
    });
    if(k>0&&k%120===0){G=JSON.parse(JSON.stringify(G));worldReset();}
    tmp.innerHTML=frtView();
    const current=new Set();
    for(const i of tmp.content.querySelectorAll('.fdp-seat img.av,.fdp-candidate img.av')){
      const o=FACE_VIEWS.get(i.dataset.faceView)?.o,a=F6B.get(i.getAttribute('src'));
      expectPhoto(a?.s==='f8'&&kitForPhoto(a)?.key==null&&a.c===staff.get(o?.pid)&&!current.has(a.c),'Unstable roster card '+o?.pid+' in month '+k);
      current.add(a.c);
    }
    // In the 20-club fixture all first-winter offers are hired in November.
    const seated=FRT_K.reduce((n,d)=>n+(+!!frtSeat(G.user,d,'h'))+(+!!frtSeat(G.user,d,'s')),0);
    const eligible=frtCands(G.user,'ops','h',true).length;
    expectPhoto(seated===FRT_K.length&&current.size===seated+eligible,'Missing office portrait in month '+k);
    max=Math.max(max,held.size);
  }
  expectPhoto(staff.size>slots.length&&Number.isFinite(minRest)&&minRest>=5,'Office reuse gap '+minRest);
  const reserve=[...images].filter(c=>FACE8.ids[c].sheet==='staff-g').length;
  if(G.teams.length===20)expectPhoto(reserve>0,'Never used the civilian reserve');
  return {clubs:G.teams.length,months,people:staff.size,photos:images.size,max,minRest,reserve};
}

async function staffScreens(page){
  await page.evaluate(winter,10);
  for(const width of [1366,390]){
    await page.setViewportSize({width,height:width===390?844:768});
    for(const route of ['front','coach']){
      await page.evaluate(route=>{closeSheets();A.go('staff:'+route);UI.foSel='ops:h';render();},route);
      await page.waitForFunction(()=>!_faceRfFirst&&Object.values(F6IMG).every(im=>im.ok||im.bad));
      const result=await page.evaluate(async route=>{
        const doc=document.documentElement,sel=route==='front'?'.fdp-seat img.av,.fdp-candidate img.av':'main img.av';
        const imgs=[...document.querySelectorAll(sel)];
        await Promise.all(imgs.map(im=>im.decode()));
        const a=imgs.map(im=>F6B.get(im.getAttribute('src')));
        return {count:imgs.length,ready:imgs.every(im=>im.naturalWidth&&im.getAttribute('src')!==F6WAIT),
          stock:route!=='front'||a.every(x=>x?.s==='f8'&&FACE8.ids[x.c].r==='front'&&!kitForPhoto(x)),
          fits:doc.scrollWidth<=innerWidth+1&&(innerWidth<1100||doc.scrollHeight<=innerHeight+1)};
      },route);
      assert.ok(result.count>5&&result.ready&&result.stock&&result.fits,route+' '+width+' '+JSON.stringify(result));
      log(width+' '+route,result);
    }
  }
  await page.setViewportSize({width:1366,height:768});
}

async function transitions(){
  restore();
  const mgr={persona:'mgr',pid:'next',inner:{coach:'overlap'},age:50,team:1};
  const coach={persona:'coach',pid:'overlap',age:43,team:0};
  (G.f7??={})['coach:overlap']=196;
  const a=await addr(()=>portraitCoachSrc(coach));
  expectPhoto(a.s==='f8'&&a.c===196,'Legacy female coach');
  rememberCoachSource('coach:overlap',196,false);
  const b=await addr(()=>portraitCoachSrc(coach));
  const c=await addr(()=>portraitCoachSrc(mgr));
  G=JSON.parse(JSON.stringify(G));worldReset();
  const d=await addr(()=>portraitCoachSrc({...mgr,inner:null,team:2}));
  expectPhoto([b,c,d].every((x,i)=>x.s==='f7c'&&x.c===196&&x.t===i),'New coach lost identity at promotion');
  const press=Array.from({length:F8L('press',false).length+1},(_,i)=>({persona:'agent',pid:'press'+i,age:35}));
  const series=()=>press.map(o=>face7Idx(o).c);
  const first=series();
  expectPhoto(new Set(first).size<first.length&&series().every((c,i)=>first[i]===c),'Shared press photos changed on redraw');
  for(const o of [{persona:'gm',pid:'newGM',age:51},{persona:'staff',pid:'st:t1:0',age:39}]){
    const x=face7Idx(o),y=face7Idx({...o,age:o.age+8});
    expectPhoto(x.k===y.k&&x.c===y.c,'Birthday replaced '+o.pid);
  }
  const p=playersOf(G.user).filter(x=>!x.foreign&&!x.amDep&&!x.amSim).sort((a,b)=>b.age-a.age)[0];
  const playing=await addr(()=>faceSVG(p));
  G.day=dnum(G.year,11,1);frtDaily();
  const ob=withRng(115,()=>obMake({fid:p.id,name:p.name,team:G.user,ys:12,war:30,seasons:12,awards:0,
    age:p.age,retY:G.year,path:'front',pers:p.pers,isP:p.isP,pos:posLabel(p)}));
  p.team=null;p.retY=G.year;
  const applicant=frtObPerson(ob);
  const candidate=await addr(()=>frontPhoto(applicant));
  const why=frtHire('ops','s',applicant.id,2);expectPhoto(!why,why);
  const seat=frtSeat(G.user,'ops','s');
  const department=await addr(()=>frontPhoto(seat));
  const history=await addr(()=>faceSVG(obAvO(ob,obWhere(ob))));
  const same=x=>x.s===playing.s&&x.c===playing.c;
  expectPhoto(playing.s==='p'&&[candidate,department,history].every(same),'Retiree identity mismatch');
  expectPhoto(![candidate,department,history].some(x=>typeof kitForPhoto(x)?.key==='number'),'Retired employee still wears a club uniform');
  return {staff:[a.s,b.s,c.s,d.s],alumnus:[playing,candidate,department,history].map(x=>[x.s,x.c,kitForPhoto(x)?.key])};
}

// These two reported slots use different generations of artwork. Both
// frames are full, uncropped, lossless renders, as are the v29 staff slots.
async function contours(){
  restore();
  const cases=[{s:'hsPortrait',t:0,c:169},{s:'f17',t:'AAA:21',c:972},
    {s:'p',t:7,c:421},{s:'f7c',t:2,c:102},{s:'worldStaff',u:'MLB:2',c:109}];
  let renders=0;
  for(const a of cases)for(const big of [false,true]){
    const [lx,ly,rx,ry,,,,,chin,left,right]=portraitAgeGuide(a);
    const cx=(lx+rx)/2,cy=(ly+ry)/2;
    const urls=new Set();
    let original;
    for(let shape=0;shape<PORTRAIT_LOOK_COUNT;shape++){
      const address={...a,shape};
      const url=await readyPhoto(()=>{
        const u=quiet(()=>faceCut(address,big));
        return F6C.get((big?'B':'S')+faceKeyOf(address))?.done&&u;
      });
      const im=new Image();im.src=url;await im.decode();
      const c=document.createElement('canvas'),n=c.width=c.height=im.naturalWidth;
      const g=c.getContext('2d');g.drawImage(im,0,0);
      const data=g.getImageData(0,0,n,n).data;
      urls.add(url);renders++;
      if(!shape){original=data;continue;}
      let changed=0;
      for(let i=0;i<data.length;i+=4){
        if(data[i]===original[i]&&data[i+1]===original[i+1]&&data[i+2]===original[i+2])continue;
        const x=(i/4%n+.5)*1000/n,y=(Math.floor(i/4/n)+.5)*1000/n;
        if(x<=left+.2*(cx-left)||x>=right-.2*(right-cx)||y>=chin-.2*(chin-cy)||y<cy-.3*(rx-lx)){
          throw Error('Silhouette, neck or clothing changed '+JSON.stringify({a,big,shape,x,y}));
        }
        changed++;
      }
      expectPhoto(changed>n*n*.005,'No visible variation '+JSON.stringify(address));
    }
    expectPhoto(urls.size===33,'Collapsed saved variations '+JSON.stringify(a));
  }
  return {cases:cases.length,renders};
}

async function ageing(){
  restore();
  const slots=Object.values(PORTRAIT_GUIDES).flat();
  // 6,768 → 6,804. The new civilian sheet also supports ageing.
  expectPhoto(slots.length===6804&&slots.every(x=>x?.length===12),'Incomplete built-in gallery guides');
  const items=[{s:'p',t:0,c:421},{s:'f7c',t:2,c:102},{s:'f8',c:437},{s:'f17',c:544,t:'MLB:8'},
    {s:'am',c:270,t:'hs_home',u:3},{s:'hsPortrait',t:'덕수고',c:0},{s:'p',t:5,c:206},
    {s:'worldStaff',u:'MLB:2',c:109},{s:'f8',c:582}];
  for(const a of items){
    const urls=[];
    for(const age of [24,50,65,65]){
      const u=await readyPhoto(()=>{const u=faceCut(a,false,age);return F6B.has(u)?u:null;});
      const x=F6B.get(u);
      expectPhoto(x.c===a.c&&x.s===a.s&&!!x.ageStage===(age>24),'Age changed slot or did not advance '+JSON.stringify(a));
      urls.push(u);
    }
    expectPhoto(new Set(urls).size===3&&urls[2]===urls[3],'Non-deterministic or missing ageing '+JSON.stringify(a));
    // The cap, including its badge, is independent of ageing.
    if(a.s==='f8')continue;
    const pixels=async url=>{
      const img=new Image();img.src=url;await img.decode();
      const canvas=document.createElement('canvas'),n=canvas.width=canvas.height=img.naturalWidth;
      const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
      return ctx.getImageData(0,0,n,Math.floor(n*.18)).data;
    };
    const young=await pixels(urls[0]),old=await pixels(urls[2]);
    expectPhoto(young.every((v,i)=>v===old[i]),'Aged the cap '+JSON.stringify(a));
  }
  const p=playersOf(G.user).find(p=>!p.foreign&&!p.amDep&&!p.amSim);
  face6Idx(p);(G.f6u??={})[p.id]=1;
  const manual=await addr(()=>face6Src({...p,age:64}));
  expectPhoto(!manual.ageStage&&manual.c===G.f6[p.id],'Manual portrait altered');
  return {guides:slots.length,samples:items.length};
}

function migrate(){
  restore();
  withRng(121401,()=>{ovlInit();ovsWorldStart();wpsMigrate();});
  delete G.f29;
  const keep=G.wps.L.find(e=>!e.ret&&!e.out),signed={id:8009001,nat:'일본',orig:'jp',foreign:'아시아',team:2,fjD:G.day};
  G.players[signed.id]=signed;
  (G.f17??={})[keep.i]=122;
  const people=G.teams.slice(0,3).map(t=>playersOf(t.id).find(p=>!p.foreign&&!p.amDep&&!G.fam?.[p.id]&&G.schoolFaces?.[p.id]==null));
  const field=G.teams.slice(0,3).map(t=>Object.values(G.coach[t.id]).find(c=>c&&!c.female&&!c.ob&&!c.hsCoach&&!c.cp));
  const veteran=Object.values(G.coach).flatMap(team=>Object.values(team)).find(p=>p?.ob&&/^obs/.test(G.obFace?.[p.id]));
  expectPhoto(veteran,'Missing background veteran');
  field.push(veteran);
  for(const p of people)(G.f6??={})[p.id]=0;
  (G.f6u??={})[people[2].id]=1;
  for(const c of field)(G.f7??={})['coach:'+c.id]=3;
  const high=[0,1,2].map(i=>'f덕수고#'+G.year+'b'+i);
  const college=[0,1,2].map(i=>'f동의대#'+G.year+'b'+i);
  for(const k of high)(G.schoolFaces??={})[k]=0;
  for(const k of college)(G.fam??={})[k]={k:'21',c:10};
  const prior=JSON.stringify([G.f6,G.f7,G.schoolFaces]);
  const original=face17CatalogChoice(signed,544);
  expectPhoto(original!=null&&original<544,'Legacy test fixture');
  quiet(()=>foreign26Prepare(G,false));
  const groups=[
    people.map(p=>G.f29.proLooks?.[p.id]||0),
    field.map(p=>G.f29.coachLooks?.['coach:'+p.id]||0),
    high.map(k=>G.schoolLooks?.[k]||0),
    college.map(k=>G.fam[k].shape||0)
  ];
  expectPhoto(groups.every(x=>new Set(x).size===x.length)&&!groups[0][2],'Failed to distinguish old shared photos or changed a pick');
  expectPhoto(prior===JSON.stringify([G.f6,G.f7,G.schoolFaces])&&college.every(k=>G.fam[k].c===10),'Changed existing slots');
  const snapshot=()=>JSON.stringify([G.f29,G.schoolLooks,G.fam]);
  const first=snapshot();
  G=JSON.parse(JSON.stringify(G));worldReset();
  quiet(()=>{foreign26Prepare(G,false);worldPhotoReserve(G);});
  expectPhoto(snapshot()===first,'Migration was not idempotent');
  expectPhoto(G.f29.pre29&&face17Choice(signed)===original&&ovPortraitChoice(keep)===122,'Reassigned a legacy overseas player');
  return {signed:original,chosen:122,shared:groups};
}

function appearanceEdits(){
  restore();
  const roster=playersOf(G.user).filter(q=>!q.foreign&&!q.amSim&&!q.amDep&&!portraitPicked(q));
  const pool=portraitPresetPool('brown'),bases=new Set(),seen=new Map(),looks=new Set();
  // Old → new. Every preset has enough original photos for this roster.
  // Add more test players separately to continue testing pool exhaustion.
  expectPhoto(roster.length>=58&&pool.length===82,'Missing preset photographs');
  const identity=p=>{
    const a=portraitPlayerAddress(p);
    expectPhoto(a.s==='p'&&portraitPreset(a.c)===p.race&&cAppearance(p).race===p.race,'Preset mismatch for '+p.id);
    return a.c+'/'+(a.shape||0);
  };
  const original=quiet(()=>roster.map(p=>portraitPlayerAddress(p).c));
  const coverage={};
  quiet(()=>{
    for(const race of ['white','black','asian']){
      const slots=new Set();
      for(const p of roster){
        p.race=race;portraitReservePreset(p);
        slots.add(identity(p).split('/')[0]);
      }
      expectPhoto(slots.size===roster.length,'Shared original with an available preset '+race);
      coverage[race]=slots.size;
    }
    for(const p of roster){
      p.race='brown';portraitReservePreset(p);
      const key=identity(p),slot=+key.split('/')[0];
      expectPhoto(!looks.has(key),'Shared appearance after edit '+key);
      if(bases.size<pool.length)expectPhoto(!bases.has(slot),'Reused an occupied photo ahead of a free one');
      bases.add(slot);seen.set(p.id,key);looks.add(key);
    }
    expectPhoto(bases.size===roster.length,'Repeated original before pool exhaustion');
    coverage.brown=bases.size;
    for(let i=roster.length;i<pool.length+10;i++){
      const id=90800100+i;
      const p=G.players[id]={...roster[0],id};
      portraitReservePreset(p);
      const key=identity(p),slot=+key.split('/')[0];
      expectPhoto(!looks.has(key),'Identical faces after pool exhaustion');
      if(i<pool.length)expectPhoto(!bases.has(slot),'Shared preset before reaching capacity');
      bases.add(slot);looks.add(key);seen.set(id,key);
    }
    for(const [i,p] of roster.entries()){
      delete p.race;
      expectPhoto(portraitPlayerAddress(p).c===original[i],'Reset lost the original face');
      p.race='white';portraitReservePreset(p);identity(p);
      p.race='brown';portraitReservePreset(p);
      expectPhoto(identity({...p,team:1,age:p.age+7})===seen.get(p.id),'Preset changed on transfer');
    }
  });
  G=JSON.parse(JSON.stringify(G));worldReset();
  const prior=JSON.stringify(G.f29);
  quiet(()=>{
    for(const [id,key] of seen)expectPhoto(identity(G.players[id])===key,'Edited appearance changed after loading');
  });
  expectPhoto(JSON.stringify(G.f29)===prior,'Reading an edited profile wrote to the save');
  return {coverage,saturated:{people:seen.size,photos:bases.size,looks:looks.size}};
}

function weeklyImports(){
  restore();
  return quiet(()=>{
    const owner=G.players[601],pool=face17CatalogPool(owner),original=portraitPlayerAddress(owner);
    expectPhoto(original.s==='f17'&&G.f17?.[owner.id]==null,'Need an unseen opening import');
    const originals=new Set([original.c]),assignments=[];
    // A scout found 1384 midseason. IDs 601 and 1384 used the same default.
    // Exercise both a market profile and a direct contract without a preview.
    for(const [i,id] of [1384,1384+20000*pool.length].entries()){
      expectPhoto(!G.players[id]&&G.f29.book[id]==null,'Weekly import test ID in use');
      const p=G.players[id]={...owner,id,team:null,fjD:null,ovRecruit:null,now:null,ovpCur:null,age:23};
      G.fmarket.push(id);
      expectPhoto(face17CatalogChoice(p)===original.c,'Weekly import fixture no longer collides');
      const snapshot=()=>JSON.stringify([G.f17,G.f29]);
      const before=snapshot(),slot=face17Choice(p);
      expectPhoto(before===snapshot()&&!originals.has(slot)&&pool.includes(slot),'Import preview reused a signed player or wrote state');
      if(!i)expectPhoto(portraitPlayerAddress(p).c===slot,'Market preview changed');
      foreignSigningLine(p);
      expectPhoto(G.f29.book[id]===slot&&(!i||G.f17?.[id]==null),'The contract did not hold the forecast');
      G.fmarket.pop();p.team=owner.team;p.fjD=G.day;
      const a=portraitPlayerAddress(p);
      expectPhoto(a.s===original.s&&a.c===slot,'Lost identity after signing');
      originals.add(a.c);assignments.push([id,a.c,a.shape||0]);
    }
    // A player who signed unseen can become available over winter. The
    // market refresh must not assign a new slot just because f17 is empty.
    for(const [id] of assignments){
      G.players[id].team=null;
      G.fmarket.push(id);
    }
    worldPhotoReserve(G);
    for(const [id,c,v] of assignments){
      const p=G.players[id];
      expectPhoto(face17Choice(p)===c,'Winter market changed an import');
      foreignSigningLine(p);
      p.team=(owner.team+1)%G.teams.length;
      const a=portraitPlayerAddress(p);
      expectPhoto(a.c===c&&(a.shape||0)===v,'New contract changed a signed import');
    }
    expectPhoto(portraitPlayerAddress(owner).c===original.c,'Incumbent changed after a signing');
    return {incumbent:original.c,arrivals:assignments};
  });
}

function returningPlayers(){
  const results=[];
  for(const abroad of [false,true]){
    restore();
    quiet(()=>{
      const [returning,recruit]=playersOf(G.user).filter(q=>!q.foreign&&!q.amSim&&!q.amDep&&!portraitPicked(q));
      const original=portraitPlayerAddress(returning);
      const slot=original.c,team=G.user;
      f6Gone(returning.id);returning.team=null;
      if(abroad){
        (G.abroad??=[]).push({id:returning.id,lg:'MLB',ci:1,fr:returning});
        delete G.players[returning.id];
      }
      f6Gone(recruit.id);delete G.f6[recruit.id];
      // Only the departing player's source remains available. A returning
      // free agent can join a newcomer before either card is opened again.
      for(const i of face6Pool(recruit))if(i!==slot)(G.f6s??={})[team+':'+i]='held';
      const a=portraitPlayerAddress(recruit);
      expectPhoto(a.c===slot&&(a.shape||0)!==(original.shape||0),'Shared rosterless player appearance');
      if(abroad){G.abroad.pop();G.players[returning.id]=returning;}
      returning.team=team;
      const b=portraitPlayerAddress(returning),next=portraitPlayerAddress(recruit);
      expectPhoto(b.c===slot&&b.shape===original.shape&&a.shape===next.shape,'Return changed a career portrait');
      const snapshot=()=>JSON.stringify([G.f6,G.f6r,G.f6s,G.f6cd,G.f29]);
      const before=snapshot();
      cupFaceOf({id:recruit.id,name:'다른선수',age:25},{club:{tid:team}});
      expectPhoto(snapshot()===before,'A visiting roster changed the saved assignment');
      results.push([slot,b.shape||0,a.shape]);
    });
  }
  return results;
}

// A winter without a job removes the reverse hold and the market entry.
// The original appointment can still return to the newcomer's staff.
function returningStaff(){
  const results=[];
  for(const vacancy of ['mgr','coach']){
    restore();
    quiet(()=>{
      const team=G.user;
      const mgr={persona:'mgr',pid:'g122902107',team,age:55};
      const coach={persona:'coach',pid:'c777637929',team,age:52};
      const [returning,newcomer]=vacancy==='mgr'?[mgr,coach]:[coach,mgr];
      const owner=vacancy+':'+returning.pid,next=newcomer.persona+':'+newcomer.pid;
      function reset(){
        G.f7={};G.f7r={};G.fieldPhotoReleased={};G.fieldPhotoMen={};G.f29.coachLooks={};
      }
      reset();
      const slot=face7Idx(newcomer).c;
      reset();
      // Keep the original portrait while both the market and active lists
      // are empty for this person. Only the saved assignment remains.
      G.f7[owner]=slot;
      rememberCoachSource(owner,slot,false);
      const a=face7Idx(newcomer),variation=G.f29.coachLooks[next]||0;
      expectPhoto(a.c===slot&&variation!==0,'Shared a returning '+vacancy+' portrait');
      G.mgr[team]={id:mgr.pid,age:mgr.age};
      G.coach[team][CKEYS[0]]={id:coach.pid,age:coach.age};
      G=JSON.parse(JSON.stringify(G));worldReset();
      expectPhoto(face7Idx(returning).c===slot&&!G.f29.coachLooks[owner],'Changed a returning '+vacancy);
      expectPhoto(face7Idx(newcomer).c===slot&&G.f29.coachLooks[next]===variation,'Changed the new hire');
      results.push([vacancy,slot,variation]);
    });
  }
  return results;
}

async function initialRosters(expanded=false){
  if(!expanded)restore();
  else withRng(13082,()=>{for(let tid=10;tid<20;tid++)expFill(tid,50);});
  const unique=new Set(),dugout=new Set(),playerLooks=new Set(),staffLooks=new Set();
  let players=0,staff=0,maxCoachGap=0;
  for(const t of G.teams){
    const p=playersOf(t.id),people=[G.mgr[t.id],...CKEYS.map(k=>G.coach[t.id][k])];
    const ids=new Set(),coaches=new Set();
    const proSlots=new Set(),fieldSlots=new Set();
    for(const player of p){
      const a=quiet(()=>portraitPlayerAddress(player));
      expectPhoto(a,'Starting player missing '+player.id);
      const id=a.s+':'+a.c;
      expectPhoto(!ids.has(id),'Starting roster duplicate '+t.id+' '+id);
      if(a.s==='p'){
        expectPhoto(!portraitLookalike('p',a.c,proSlots),'Two similar automatic players at '+t.id+' '+a.c);
        proSlots.add(a.c);
      }
      unique.add(id);ids.add(id);players++;playerLooks.add(id+'/'+(a.shape||0));
    }
    const cards=people.map((p,i)=>p&&({persona:i?'coach':'mgr',pid:p.id,name:p.name,age:p.age,team:t.id,female:p.female})).filter(Boolean);
    const pictures=await readyPhoto(()=>{
      const all=quiet(()=>cards.map(o=>F6B.get(faceSVG(o))));
      return all.every(Boolean)?all:null;
    });
    for(const [idx,a] of pictures.entries()){
      const id=a.s+':'+a.c;
      expectPhoto(!coaches.has(id),'Starting staff duplicate '+t.id+' '+id);
      if(a.s==='f7c'){
        maxCoachGap=Math.max(maxCoachGap,Math.abs(FACE7.coach.ids[a.c].a-cards[idx].age));
        expectPhoto(!portraitLookalike('f7c',a.c,fieldSlots),'Two similar automatic coaches at '+t.id+' '+a.c);
        fieldSlots.add(a.c);
      }
      coaches.add(id);dugout.add(id);staff++;staffLooks.add(id+'/'+(a.shape||0));
    }
  }
  if(expanded)expectPhoto(players>=1100&&unique.size>=600&&staff>=520&&dugout.size>=260,'Expansion roster coverage');
  else expectPhoto(players>=600&&unique.size===players&&staff>=260&&dugout.size===staff,'Opening league reuses a portrait');
  expectPhoto(playerLooks.size===players&&staffLooks.size===staff,'Repeated automatic face across clubs');
  expectPhoto(maxCoachGap<=7,'Photo beyond the coaching age band '+maxCoachGap);
  return {players,unique:unique.size,looks:playerLooks.size,staff,staffUnique:dugout.size,staffLooks:staffLooks.size,maxCoachGap};
}

// Deliberately choose portraits that have a second owner in a different
// club. If a save only remembered the sheet slot these checks would fail.
async function expandedTransfers(){
  const player=Object.values(G.players).find(p=>p.team!=null&&G.f29.proLooks?.[p.id]);
  const coach=G.teams.flatMap(t=>Object.values(G.coach[t.id])).find(o=>o&&G.f29.coachLooks?.['coach:'+o.id]);
  expectPhoto(player&&coach,'No shared expansion templates to transfer');
  const before=await addr(()=>faceSVG(player));
  const prior=await addr(()=>faceSVG({persona:'coach',pid:coach.id,age:coach.age}));
  const dest=(player.team+1)%20,club=(kitForPhoto(prior).key+1)%20;
  player.team=dest;
  const manager={persona:'mgr',pid:'promoted',team:club,age:coach.age+2};
  const now=await addr(()=>portraitCoachSrc({...manager,inner:{coach:coach.id}}));
  const same=(a,b,t)=>a.shape&&a.shape===b.shape&&a.s===b.s&&a.c===b.c&&kitForPhoto(b)?.key===t;
  expectPhoto(same(prior,now,club),'Lost features at promotion');
  G=JSON.parse(JSON.stringify(G));worldReset();
  const after=await addr(()=>faceSVG(G.players[player.id]));
  const again=await addr(()=>portraitCoachSrc(manager));
  expectPhoto(same(before,after,dest)&&same(prior,again,club),'Lost features on reload after transfer');
  return {player:after.shape,manager:again.shape};
}

// Several cohorts can share a source even when none of the current pupils
// at this school uses it. Give the last free look to one newcomer only.
function fullSchoolPhoto(){
  restore();
  return quiet(()=>{
    const size=schoolPortraitConfig().offset+AM_FACES.length;
    const school={덕수고:{lvl:'hs',B:[{src:{id:'pupil'}}],P:[]}};
    G.schoolFaces={};G.schoolLooks={};G.schoolPhotoYears={};G.players={};G.abroad=[];G.hs4={campus:{}};
    const source=schoolPortraitAssignments(school,size).pupil;
    const clearPupil=()=>{
      delete G.schoolFaces.pupil;delete G.schoolLooks.pupil;G.schoolPhotoYears={};
    };
    clearPupil();
    for(let n=0;n<32;n++){
      const id=70000+n;
      G.players[id]={id,team:n%10};G.schoolFaces[id]=source;
      if(n)G.schoolLooks[id]=n;
    }
    schoolPortraitAssignments(school,size);
    expectPhoto(G.schoolFaces.pupil===source&&G.schoolLooks.pupil===32,'Skipped the final unused school look');
    const check=label=>{
      clearPupil();
      const next=schoolPortraitAssignments(school,size).pupil;
      expectPhoto(next!==source&&schoolPortraitSlotOK(next,size),'Shared a fully reserved photo with '+label);
      const saved=JSON.stringify([G.schoolFaces,G.schoolLooks]);
      schoolPortraitAssignments(school,size);
      expectPhoto(JSON.stringify([G.schoolFaces,G.schoolLooks])===saved,'Reassigned a saved student');
      return next;
    };
    const id=70032;
    G.schoolFaces[id]=source;G.schoolLooks[id]=32;G.hs4.campus[id]={id};
    const college=check('a college student');
    delete G.hs4.campus[id];G.abroad.push({id,lg:'MLB',ci:1});
    const abroad=check('an overseas player');
    G.abroad[0].back=true;
    clearPupil();schoolPortraitAssignments(school,size);
    expectPhoto(G.schoolFaces.pupil===source&&G.schoolLooks.pupil===32,'An expired stint kept a reservation');
    return {source,college,abroad};
  });
}

function fullCollegePhoto(){
  restore();
  withRng(121401,()=>{schList();amCols();amFillOpen(G.year);});
  const rosters=amRosters(G.year);
  const name=Object.keys(rosters).sort().find(n=>rosters[n].lvl==='col');
  const {B,P}=rosters[name],q=[...B,...P][0].src;
  const student={...q,school:name,college:true,prospect:true,team:null};
  return quiet(()=>{
    G.fam={};G.collegePhotoYears={};
    collegeFaceBook(student);
    const c=G.fam[student.id]?.c;
    expectPhoto(c!=null,'Missing first college portrait');
    const reserved={};
    for(let shape=0;shape<=32;shape++){
      const id=81000+shape;
      G.players[id]={id,team:shape%10};reserved[id]={k:'21',c,shape};
    }
    const check=label=>{
      G.fam={...reserved};G.collegePhotoYears={};
      collegeFaceBook(student);
      const next=G.fam[student.id]?.c;
      expectPhoto(next!=null&&next!==c,'Shared a fully reserved college photo with '+label);
      return next;
    };
    const active=check('a rostered player');
    G.players[81032].team=null;
    const unattached=check('a free agent');
    G.abroad=[{id:81032,lg:'MLB',ci:1}];delete G.players[81032];
    return {c,active,unattached,abroad:check('an overseas player')};
  });
}

// Model a high number of college entrants by passing every draft pick.
// Players who attended different high schools can meet in a later class.
async function campus(){
  restore();
  withRng(121401,()=>{schList();amCols();amFillOpen(G.year);});
  const people=new Map(),years=15;
  let first,entries=0,repeats=0,graduates=0,shared=0,sample;
  const student=(p,school,lvl)=>G.players[p.id]||{...p,school,college:lvl==='col',am:1,prospect:true};
  for(let step=0;step<years;step++){
    if(step)withRng(77121+step,()=>{
      G.day=dnum(G.year,9,15);
      G.draft={y:G.year,cur:0,done:false,cls:[...G.draftClass],picks:[]};
      finishDraft();G.year++;G.cal=buildCalendar(G.year);G.day=dnum(G.year,1,1);delete G.draft;
      makeDraftClass();
      if(step===6){G=JSON.parse(JSON.stringify(G));worldReset();}
    });
    const rosters=amRosters(G.year),counts={hs:[0,0],col:[0,0]};
    for(const [school,{lvl,B,P}] of Object.entries(rosters)){
      if(!counts[lvl])continue;
      const seen=new Map(),base=new Map(),ids=new Set();
      for(const {src:p} of [...B,...P]){
        const id=schoolPortraitKey(p);
        if(ids.has(id))continue;
        const a=quiet(()=>portraitPlayerAddress(student(p,school,lvl)));
        expectPhoto(a,'Missing student '+school+' '+id);
        const raw=a.s+'/'+a.c,key=raw+'/'+(a.shape||0);
        expectPhoto(!seen.has(key),'Repeated classmate '+school+' '+key+' '+id+' '+seen.get(key));
        if(people.has(id)){
          expectPhoto(people.get(id)===key,'Replaced student '+id+' in '+G.year);
          repeats++;
        }
        if(lvl==='col'&&a.s==='hsPortrait')graduates++;
        if(base.has(raw)){
          expectPhoto(step>0&&lvl==='col'&&a.s==='hsPortrait','Repeated base photo inside a new cohort');
          shared++;
          sample??=[base.get(raw),a];
        }
        base.set(raw,a);people.set(id,key);ids.add(id);seen.set(key,id);entries++;
      }
      counts[lvl][0]++;counts[lvl][1]+=seen.size;
    }
    first??=counts;
    expectPhoto(counts.hs[0]>=102&&counts.col[0]>=25&&counts.hs[1]>1900&&counts.col[1]>600,'Incomplete amateur teams');
  }
  expectPhoto(sample&&repeats>25000&&graduates>1500,'Amateur progression was not exercised');
  const frames=[];
  for(const a of sample){
    const src=await readyPhoto(()=>{const s=faceCut(a);return F6B.has(s)?s:null;});
    const img=new Image();img.src=src;await img.decode();
    const c=document.createElement('canvas'),g=c.getContext('2d');
    c.width=c.height=128;g.drawImage(img,0,0,128,128);
    frames.push(g.getImageData(0,0,128,128).data);
  }
  let facialPixels=0;
  for(let i=0;i<frames[0].length;i+=4){
    const y=Math.floor(i/512),d=Math.max(...[0,1,2].map(k=>Math.abs(frames[0][i+k]-frames[1][i+k])));
    if(y<26||y>119)expectPhoto(d===0,'Changed crest or uniform on a shared school photo');
    if(y>=35&&y<110&&d>10)facialPixels++;
  }
  expectPhoto(facialPixels>100,'Two graduates have the same actual face pixels');
  return {first,years,entries,repeats,graduates,shared,facialPixels};
}

async function overseas(){
  restore();
  withRng(121401,()=>{schList();amCols();amFillOpen(G.year);ovlInit();ovsWorldStart();wpsMigrate();});
  const prospect=[...G.wps.L,...G.ovr.L].find(e=>!e.ret&&!e.out&&e.c!=null&&!G.players[e.i]&&G.f29.looks?.[e.i]);
  expectPhoto(prospect,'No shared international template');
  const before=JSON.stringify(G.f29);
  const abroad=await addr(()=>portraitOverseas(prospect,false));
  expectPhoto(JSON.stringify(G.f29)===before,'Public photograph wrote back to the save');
  const local=await addr(()=>face6Src({id:prospect.i,foreign:'용병',nat:prospect.na,orig:prospect.o,team:1,fjD:G.day,age:prospect.a}));
  expectPhoto(abroad.s==='f17'&&local.s===abroad.s&&abroad.c===local.c&&abroad.shape&&abroad.shape===local.shape&&
    kitForPhoto(abroad)?.key===portraitOverseasKey(prospect)&&kitForPhoto(local)?.key===1,'Overseas signature changed identity');
  const seen=new Map(),years=32,staff=new Map(),last=new Map();
  let shortestRest=Infinity;
  let moves=0,appearances=0;
  for(let y=0;y<years;y++){
    const clubs=new Map();
    const entries=[...G.wps.L,...G.ovr.L,...G.ovp.L,...G.abroad.filter(x=>!x.back&&x.end==null)
      .map(a=>({i:a.id,na:a.nat||'대한민국',o:a.fr?.orig||'kr',c:a.ci,lg:a.lg,a:a.age}))];
    const before=JSON.stringify(G.f29);
    quiet(()=>{
      const portraits=new Set();
      for(const lg of OVL_LGS)for(let c=0;c<OVL_C[lg].length;c++){
        for(const job of ['mgr','pc','bc']){
          const x=portraitForeignStaff(lg,c,job,ovsNative(lg,c,job,G.year));
          const slot=x.worldSlot!=null?'world/'+x.worldSlot:'coach/'+x.slot;
          expectPhoto(!portraits.has(slot),'Two international coaches share '+slot+' in '+G.year);
          expectPhoto(!staff.has(x.pid)||staff.get(x.pid)===slot,'Replaced international coach '+x.pid);
          const post=lg+':'+c+'/'+slot,prev=last.get(post);
          if(prev&&prev.id!==x.pid)shortestRest=Math.min(shortestRest,G.year-prev.year);
          portraits.add(slot);staff.set(x.pid,slot);last.set(post,{id:x.pid,year:G.year});
        }
      }
      expectPhoto(portraits.size===294,'Missing international jobs');
      for(const e of entries){
        if(e.ret||e.out||e.c==null)continue;
        const key=ovlKey(e.lg||e.l)+':'+e.c;
        if(!clubs.has(key))clubs.set(key,new Map());
        const team=clubs.get(key),slot=ovPortraitChoice(e),old=seen.get(e.i);
        expectPhoto(FACE17.ids[slot]&&!team.has(slot),'Repeated overseas slot '+G.year+' '+key+' '+slot);
        const shape=G.f29.looks?.[e.i]||0;
        expectPhoto(!old||old.slot===slot&&old.shape===shape,'Overseas move changed '+e.i);
        if(old&&old.team!==key)moves++;
        team.set(slot,e.i);seen.set(e.i,{team:key,slot,shape});appearances++;
      }
    });
    expectPhoto(JSON.stringify(G.f29)===before,'Public cards wrote photo assignments');
    if(y<years-1)withRng(12345+y,()=>{
      G.day=dnum(G.year,11,5);wpsSeasonEnd();ovpYear();G.year++;G.day=dnum(G.year,2,2);wpsNewYear();
    });
  }
  expectPhoto(seen.size>10000&&moves>2500,'Incomplete overseas churn');
  expectPhoto(staff.size>2000&&shortestRest>=5,'Incomplete overseas coaching turnover or early reuse');
  return {years,people:seen.size,moves,appearances,staff:staff.size,shortestRest};
}

async function main(){
  const server=await startSiteServer(split?path.resolve(split):root);
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--disable-dev-shm-usage','--no-sandbox']});
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());page.setDefaultTimeout(90000);
    if(split)await openSiteGame(page,server.url);
    else{
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
    }
    await page.evaluate(prepare);
    await staffScreens(page);
    for(const fn of [initialRosters,appearanceEdits,weeklyImports,returningPlayers,returningStaff,transitions,fullSchoolPhoto,fullCollegePhoto,campus,migrate]){
      log(fn.name,await page.evaluate(fn));
    }
    await page.evaluate(winter,20);
    log('expansion rosters',await page.evaluate(initialRosters,true));
    log('shared templates after transfer',await page.evaluate(expandedTransfers));
    for(const n of [10,20]){
      await page.evaluate(winter,n);
      log('offices',await page.evaluate(offices));
    }
    log('overseas',await page.evaluate(overseas));
    log('unchanged contours',await page.evaluate(contours));
    log('ageing',await page.evaluate(ageing));
    assert.deepEqual(errors,[]);
    console.log('PASS career photographs');
  }finally{
    if(browser)await browser.close();
    await server.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
