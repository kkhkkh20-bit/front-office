/* Real UI, saved people and decoded images. Set SITE_DIR=site to run the
   same scenarios on the split release instead of the standalone build.
   Add --all for the blue, red and gold pixel check on every wearable source. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const root=path.resolve(__dirname,'..'),split=process.env.SITE_DIR;
const log=(msg,...details)=>console.log('PASS',msg,...details);
async function settled(page){
  await page.waitForFunction(()=>!_faceRfFirst&&Object.values(F6IMG).every(im=>im.ok||im.bad));
}
async function screenChecks(page,width){
  await page.setViewportSize({width,height:width===390?844:768});
  for(const route of ['school','college','overseas']){
    await page.evaluate(route=>{
      closeSheets();
      if(route==='overseas')A.ovlClub('MLB:0');
      else A.amSch(route==='school'?'덕수고':Object.keys(amCols())[0]);
    },route);
    await page.locator('main .kit-row').first().waitFor();
    await settled(page);
    const report=await page.evaluate(async route=>{
      const root=document.querySelector('main .kit-row');
      const heads=[...document.querySelectorAll(route==='overseas'?'.ov-fmx .fxc-ppl img.av':'.am-sch-r img.av')];
      const parts=[...root.querySelectorAll('figure')];
      const imgs=[...root.querySelectorAll('img'),...heads];
      await Promise.all(imgs.map(im=>im.decode()));
      const doc=document.documentElement,box=root.getBoundingClientRect();
      return {count:heads.length,parts:parts.length,cap:!!root.querySelector('.kit-cap image'),
        ready:imgs.every(im=>im.naturalWidth&&im.getAttribute('src')!==F6WAIT),
        visible:box.width>100&&box.height>0&&parts.every(el=>el.getBoundingClientRect().width>10),
        fits:doc.scrollWidth<=innerWidth+1&&(innerWidth<1100||doc.scrollHeight<=innerHeight+1)};
    },route);
    assert.ok(report.count>=(route==='overseas'?3:1)&&report.parts===3&&report.cap&&report.ready&&report.visible&&report.fits,
      route+' '+width+' '+JSON.stringify(report));
    log(width+' '+route+' uniforms and native portraits',report.count);
  }
}
async function checkEditor(page){
  const person=await page.evaluate(()=>{
    closeSheets();A.go('roster:list');
    const p=playersOf(G.user).find(q=>!q.foreign&&!q.amSim&&!q.prospect&&!q.amDep);
    const a=portraitPlayerAddress(p);A.player(p.id);
    return {id:p.id,c:a.c,team:p.team};
  });
  for(const race of ['white','black','brown','asian','','brown']){
    await page.evaluate(id=>A.pEditOpen(id),person.id);
    await page.locator('#pe-race').waitFor({state:'attached'});
    const result=await page.evaluate(({id,race})=>{
      const p=G.players[id],sel=document.querySelector('#pe-race');
      sel.value=race; A.pEditSave(id);
      const a=portraitPlayerAddress(p);
      return {race:p.race||'',match:portraitPreset(a.c),c:a.c,cast:cAppearance(p).race,cur:cosmFaceCur(p),base:G.f6[id],
        assigned:G.f29.profiles?.[id]?.[race]?.[0]};
    },{id:person.id,race});
    assert.equal(result.race,race);
    assert.equal(result.base,person.c);
    assert.equal(result.cur,result.c);
    if(race){assert.equal(result.match,race);assert.equal(result.cast,race);}
    else assert.equal(result.c,person.c);
    if(race==='brown'){
      assert.equal(result.assigned,result.c,'Saving an appearance did not reserve its photograph');
      if(person.brown!=null)assert.equal(result.c,person.brown,'Reapplying an appearance changed the photo');
      person.brown=result.c;
    }
    person.current=result.c;
  }
  await settled(page);
  const applied=await page.evaluate(id=>{
    const p=G.players[id],src=faceBust(faceSVG(p));
    return !!src&&src!==F6WAIT&&[...document.querySelectorAll('#sheet img.av.big')].some(im=>im.getAttribute('src')===src);
  },person.id);
  assert.ok(applied,'profile never displayed the edited preset');
  assert.ok(await page.evaluate(async()=>{closeSheets();return await saveCurrentConfirmed();}),'save committed');
  log('four explicit presets, cast, editor and reset restore the original slot');
  return person;
}
async function expandWorld(page){
  return page.evaluate(()=>{
    G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;closeSheets();
    withRng(121401,()=>{
      schList();amCols();amFillOpen(G.year);
      while(G.teams.length<20){
        const i=G.teams.length;
        Object.assign(expInit(),{city:['전주','춘천','제주','울산','포항','성남','천안','청주','부천','안산'][i-10],nick:EXP_NICK[i-10]});
        expAddTeam();
      }
      amNewOpen(G.year+AM_NEW_YRS,true);
      ovlInit();ovsWorldStart();wpsMigrate();
    });
    return {teams:G.teams.length,high:AREA.flatMap(a=>a.hs).length,college:AREA.flatMap(a=>a.un).length,
      overseas:OVL_LGS.map(lg=>[lg,OVL_C[lg].length]),newSchools:G.amNew.filter(x=>!x.f).length};
  });
}
// Run inside the browser. Wait for all native and fallback cells needed by
// one batch. Looking at F6B alone can accept an interim low-resolution shot.
function setupAudit(){
  const ok=(condition,message)=>{if(!condition)throw Error(message);};
  async function warm(fns){
    const deadline=performance.now()+30000;
    while(performance.now()<deadline){
      const src=fns.map(fn=>fn()),pending=Object.values(F6IMG).filter(im=>!im.ok&&!im.bad);
      if(!pending.length&&src.every(u=>u&&u!==F6WAIT))return src;
      await Promise.all(pending.map(im=>im.decode().catch(()=>{})));
      await new Promise(requestAnimationFrame);
    }
    const bad=fns.findIndex(fn=>!fn()||fn()===F6WAIT);
    throw Error('unresolved portrait '+bad+' '+Object.keys(F6IMG).filter(k=>!F6IMG[k].ok).slice(-6).join(','));
  }
  async function pixels(src){
    const im=new Image();im.src=src;await im.decode();
    const c=document.createElement('canvas');c.width=c.height=128;
    const g=c.getContext('2d');g.drawImage(im,0,0,128,128);
    return g.getImageData(0,0,128,128).data;
  }
  const checkKey=(src,key)=>{
    const a=F6B.get(src),actual=a&&kitForPhoto(a)?.key;
    ok(a&&actual===key,'wrong employer '+actual+' for '+key+' '+JSON.stringify(a));
    return a;
  };
  const safe=fn=>{
    const old=FO_RNG;FO_RNG=()=>{throw Error('portrait consumed game RNG');};
    try{return fn();}finally{FO_RNG=old;}
  };
  window.kitAudit={ok,warm,pixels,checkKey,safe};
}
async function checkAllTeams(page){
  return page.evaluate(async()=>{
    const {ok,warm,checkKey,safe}=kitAudit;
    const clubs=G.teams.map(t=>kitDomestic(t.id)),schools=AREA.flatMap(a=>[...a.hs,...a.un]).map(kitSchool);
    ok(new Set(schools.map(k=>k.mark)).size===schools.length,'duplicate crest among original and expansion schools');
    const overseas=OVL_LGS.flatMap(lg=>OVL_C[lg].map((_,c)=>kitOverseas(lg,c)));
    const australian=foreignClubList('ABL').map((_,c)=>kitOverseas('ABL',c));
    ok(australian.length===6&&new Set(australian.map(k=>k.mark)).size===6,'Australian market clubs');
    const kits=[...clubs,...schools,...overseas,...australian];
    ok(new Set(kits.map(k=>k.key)).size===kits.length,'kit key collision');
    const schoolSlots=new Set(),worldSlots=new Set();
    const snapshot=()=>JSON.stringify([G.f7,G.f6,G.f17,G.fam,G.schoolFaces,G.nextId,G.f29]);
    const old=snapshot();
    let players=0,coaches=0;
    for(let i=0;i<kits.length;i+=20){
      const group=kits.slice(i,i+20),fns=[],refs=[],shirts=[];
      function add(fn,key){fns.push(()=>safe(fn));refs.push(key);}
      for(const k of group){
        ok(k.mark&&k.home!==k.away,'colours or mark missing '+k.key);
        const cap=kitEmbroidery(k);
        ok(/^[A-Z]$/.test(cap?.initial)&&cap.initial===k.stitch.letters,'Missing single initial '+k.key);
        const template=document.createElement('template');
        template.innerHTML=typeof k.key==='number'?uniRow(k.key):kitRow(k);
        ok(template.content.querySelectorAll('figure').length===3,'kit panel '+k.key);
        ok(template.content.querySelector('.kit-cap image')?.getAttribute('href')===kitCapSource(kitClothView(k)),'Incorrect cap preview '+k.key);
        const art=template.content.querySelectorAll('img');
        ok(art.length>=2&&art[0].src!==art[1].src,'home and away kit '+k.key);
        for(const im of art){const pic=new Image();pic.src=im.getAttribute('src');shirts.push(pic.decode());}
        if(typeof k.key==='number'){
          add(()=>faceCut(portraitProAddress(k.key,0)),k.key);
          add(()=>faceCut({s:'f7c',c:1,t:k.key}),k.key);
          add(()=>faceCut({s:'f7c',c:89,t:k.key}),k.key);
          add(()=>faceCut({s:'f8',c:197,u:k.key}),k.key);
          add(()=>faceCut(face17Address({team:k.key},506)),k.key);
          add(()=>faceCut(portraitProAddress(k.key,365)),k.key);
        }else if(k.key.startsWith('sch:')){
          add(()=>faceCut({s:'hsPortrait',t:k.name,c:64}),k.key);
          const person=G.schools[k.name]?.coach;
          if(person)add(()=>face7Src(schCoachAvO(k.name,person)),k.key);
        }else if(k.key.startsWith('ABL:')){
          const c=+k.key.slice(4),club=foreignClubList('ABL')[c];
          const e={i:'audit-au-'+c,lg:'ABL',club,o:'au',na:'호주'};
          ok(ovBadge('ABL',c).includes('club-identity')&&portraitOverseasKey(e)===k.key,'Australian crest '+club);
          add(()=>portraitOverseas(e,false),k.key);
        }else{
          const [lg,s]=k.key.split(':'),ci=+s,staff=ovsStaff(lg,ci);
          const e=ovrRoster(lg,ci,G.year).find(e=>e.c===ci&&e.lg===lg&&!e.ret&&!e.out);
          ok(e,'no active roster '+k.key);
          add(()=>portraitOverseas(e,false),k.key);players++;
          const roles=['mgr','pc','bc'].map(r=>portraitForeignStaff(lg,ci,r,staff[r],fobAt(lg,ci,r)));
          ok(new Set(roles.map(o=>o.slot??o.worldSlot)).size===3,'duplicate staff '+k.key);
          for(const o of roles){
            worldSlots.add(o.worldSlot!=null?'world/'+o.worldSlot:'coach/'+o.slot);
            add(()=>face7Src(o),k.key);coaches++;
          }
        }
      }
      const images=await warm(fns).catch(e=>{throw Error(refs.join(',')+' '+e.message);});
      images.forEach((src,j)=>{
        const a=checkKey(src,refs[j]);
        if(a.s==='f7c'&&String(refs[j]).startsWith('sch:'))schoolSlots.add(a.c);
      });
      await Promise.all(shirts);
    }
    ok(snapshot()===old,'public clubs changed face assignments or player identifiers');
    ok(schoolSlots.size>=150,'school staff lack variety '+schoolSlots.size);
    ok(worldSlots.size===294,'shared international coaches '+worldSlots.size);
    return {kits:kits.length,players,coaches,schoolStaff:schoolSlots.size};
  });
}
async function checkCareers(page,person){
  return page.evaluate(async person=>{
    const {ok,warm,checkKey,safe}=kitAudit;
    const read=async(o,key)=>{
      const [src]=await warm([()=>safe(()=>faceSVG(o))]);
      const a=checkKey(src,key);
      return {a,src};
    };
    const p=G.players[person.id],home=await read(p,p.team);
    ok(expSdTake(19,p.team,p.id)&&p.team===19,'special draft did not move the player');
    const expansion=await read(p,19);
    ok(home.a.c===expansion.a.c&&home.src!==expansion.src,'expansion draft changed person or kept old apparel');
    const record={id:p.id,name:p.name,lg:'MLB',ci:0,pj:JSON.stringify(p),y:G.year,lines:[]};
    (G.abroad??=[]).push(record);delete G.players[p.id];
    const compact={i:p.id,n:p.name,lg:'MLB',c:0};
    for(const [lg,ci] of [['MLB',0],['NPB',0],['CPBL',2],['멕시코리그',8]]){
      record.lg=lg;record.ci=ci;
      const [src]=await warm([()=>safe(()=>portraitOverseas(compact,false))]);
      const a=checkKey(src,ovlKey(lg)+':'+ci);
      ok(a.s===home.a.s&&a.c===person.current,'domestic player changed abroad');
    }
    G.players[p.id]=p;p.team=6;record.back=true;
    const back=await read(p,6);
    ok(back.a.c===person.current,'return from overseas');
    const manual=cosmFace(p).L.find(i=>portraitPreset(i)==='brown'&&i!==person.current);
    ok(cosmSetFace(p,manual),'manual template not offered');
    p.race='black';p.team=18;
    ok((await read(p,18)).a.c===manual&&face6Idx(p)===manual,'manual template lost after transfer');
    const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
    const upload=canvas.toDataURL();(G.cimg??={})[cimgKey(p)]=upload;
    ok(faceSVG(p)===upload&&portraitOverseas(compact,false)===upload&&face6Src(p)!==upload,'upload priority or cup isolation');
    delete G.cimg[cimgKey(p)];

    const pupil=G.draftClass.map(id=>G.players[id]).find(q=>q?.prospect&&!q.college&&q.school&&kitSchool(q.school));
    const high=await read(pupil,'sch:'+pupil.school),college=Object.keys(amCols())[0];
    const prior=G.fam?.[pupil.id];
    ok(cosmFaceCur(pupil)===null&&G.fam?.[pupil.id]===prior,'opening the gallery allocated a second school photo');
    const university={...pupil,hs4School:pupil.school,college:true,school:college};
    const enrolled=await read(university,'sch:'+college);
    const signed=await read({...university,team:19,prospect:false},19);
    ok(high.a.s==='hsPortrait'&&high.a.c===enrolled.a.c&&high.a.c===signed.a.c&&high.src!==enrolled.src&&enrolled.src!==signed.src,'school, college, pro continuity');
    for(const [race,id] of [['asian',90001211],['brown',90001212]]){
      // One graduate already has a school cell. The other had a preset
      // before ever receiving an automatic amateur slot.
      const grad={...pupil,id,race,amDep:null,team:7,prospect:false,amSim:1,age:37,hist:[]};
      if(race==='asian')G.schoolFaces[id]=high.a.c;
      const pro=await read(grad,7);
      Object.assign(lineFor(grad,G.year,7,'1군'),grad.isP?{g:12,outs:66}:{g:70,pa:248,h:69});
      archPlayer(grad);
      const alumni=await read({persona:'coach',pid:'alumni-'+id,team:16,fid:id},16);
      ok(alumni.a.s===pro.a.s&&alumni.a.c===pro.a.c&&alumni.src!==pro.src,'graduate appearance lost at retirement '+race);
    }

    const staff=Object.values(coachesOf(2)).find(x=>x&&!x.ob&&!x.cp&&!x.hs);
    const face={persona:'coach',pid:staff.id,team:2,age:staff.age,name:staff.name};
    const initial=await read(face,2);
    const role=Object.keys(G.coach[2]).find(k=>G.coach[2][k]===staff);
    delete G.coach[2][role];G.coach[18][role]=staff;
    const hired=await read(face,18);
    const mgr=withRng(121412,()=>coachToMgr(staff,18));G.mgr[18]=mgr;
    const promoted=await read({persona:'mgr',team:18,pid:mgr.id,name:mgr.name,age:mgr.age},18);
    ok(initial.a.c===hired.a.c&&initial.src!==hired.src&&promoted.src===hired.src,'staff transfer or promotion');
    const edit=patchStaffRows().find(x=>x.p===staff);
    ok(edit&&!patchStaffEdit(edit,{face:0},true)?.err,'staff editor refused slot zero');
    const custom=await read(face,18),asManager=await read({persona:'mgr',team:18,pid:mgr.id},18);
    ok(custom.a.s==='f8'&&custom.a.c===0&&asManager.src===custom.src,'promoted coach lost staff editor face');
    // The smaller staff10 pool is shared across the league. Reusing a
    // reverse-map entry years later must not reassign a travelling coach.
    const coach={persona:'coach',pid:'audit-travel',team:1,age:29,female:true};
    const beforeMove=await read(coach,1);
    for(let i=0;i<36;i++)face7Idx({...coach,pid:'other-coach-'+i});
    const afterMove=await read({...coach,team:6,age:37},6);
    ok(beforeMove.a.s==='f8'&&beforeMove.a.c===afterMove.a.c&&beforeMove.src!==afterMove.src,'staff10 transfer changed person');
    const s=G.schools['덕수고'],head=s.coach;
    const schoolHead=await read(schCoachAvO(s.n,head),'sch:'+s.n);
    const h=hwCard(s);
    G.cmarket=(G.cmarket||[]).filter(x=>schPerson(x)!==head.id);
    G.cmarket.push(h);
    const candidate=await read({persona:'coach',team:null,pid:h.id,name:h.name,age:h.age},'sch:'+s.n);
    ok(schoolHead.src===candidate.src,'school coach changed on the hiring list');
    withRng(121415,()=>cmAiTake(17,h,G.coach[17][h.role]));
    ok(G.coach[17][h.role]===h&&h.schPro&&s.coach!==head,'school coach did not accept the pro offer');
    const proHead=await read({persona:'coach',team:17,pid:h.id,name:h.name,age:h.age},17);
    ok(schoolHead.a.c===proHead.a.c&&schoolHead.src!==proHead.src,'school coach turned professional');
    // Old → new. Once portraits age, cloning a different manager would
    // compare two age stages. Exercise the real age-preserving promotion.
    G.mgr[17]=withRng(121414,()=>coachToMgr(h,17));
    ok(G.mgr[17].inner.coach===h.id&&G.mgr[17].age===h.age,'school promotion broke the contract link');
    const nextHead=await read({persona:'mgr',pid:G.mgr[17].id,team:17},17);
    ok(nextHead.src===proHead.src,'school coach identity lost on second promotion');
    const retired={persona:'coach',pid:'audit-retired',team:16};
    (G.obFace??={})[retired.pid]=p.id;
    const ob=await read(retired,16);
    ok(ob.a.c===manual&&ob.a.s==='p','retired player appearance');
    for(const persona of ['staff','gm','agent']){
      const office=await read({...retired,persona},'free');
      ok(office.a.c===manual&&office.src!==ob.src,'former player in a new office job '+persona);
    }
    // Direct AI signings do not allocate a slot. The archive must retain
    // enough data to retrieve the same photograph in the new employer's kit.
    const importPlayer=withRng(121411,()=>newForeign('용병',{market:true,isP:false}));
    Object.assign(importPlayer,{team:3,fjD:G.day,orig:'ve',nat:'베네수엘라'});
    Object.assign(lineFor(importPlayer,G.year,3,'1군'),{g:80,pa:301,h:70});
    const active=await read(importPlayer,3);
    ok(G.f17?.[importPlayer.id]==null&&active.a.s==='f17','fixture needs an unseen signing');
    archPlayer(importPlayer);delete G.players[importPlayer.id];
    const secondJob={persona:'coach',pid:'audit-import',team:11};
    G.obFace[secondJob.pid]=importPlayer.id;
    const importCoach=await read(secondJob,11);
    ok(importCoach.a.s==='f17'&&importCoach.a.c===active.a.c,'international player retired into coaching');
    const overseasJob=portraitForeignStaff('LMB',3,'pc',{n:importPlayer.name,a:44,sy:G.year},{i:'f'+importPlayer.id,p:importPlayer.id});
    const abroadCoach=await read(overseasJob,'LMB:3');
    ok(abroadCoach.a.s===active.a.s&&abroadCoach.a.c===active.a.c,'former player coaching overseas');
    const entry=G.wps.L.find(e=>!G.players[e.i]&&!e.ret&&!e.out&&e.lg==='MLB'&&e.c===0);
    entry.race='white';
    const offer=withRng(121407,()=>ovqRosterPlayer(entry));
    const initialOffer=await read(offer,'MLB:0');
    ok(offer.race===entry.race&&portraitPreset(initialOffer.a.c)===entry.race,'inquiry lost overseas preset');
    offer.race='black';
    const changed=await read(offer,'MLB:0');
    ok(ovpBack(offer),'unsuccessful inquiry');
    dropP(offer.id);
    const [resumed]=await warm([()=>safe(()=>portraitOverseas(entry,false))]);
    ok(checkKey(resumed,'MLB:0').c===changed.a.c&&portraitPreset(changed.a.c)==='black','edit lost after inquiry ended');
    const reoffer=withRng(121408,()=>ovqRosterPlayer(entry));
    reoffer.team=15;
    const joined=await read(reoffer,15);
    ok(changed.a.c===joined.a.c&&changed.src!==joined.src,'overseas signing rerolled an edited preset');
    const auction={id:90001214,foreign:'아시아',nat:'호주',orig:'au',prevLvl:'ABL',prev:{y:G.year-1,lvl:'ABL',c:5}};
    ok(!portraitAffiliation(auction),'last season was confused with a current contract');
    G.players[auction.id]=auction;
    const oldCard={i:auction.id,n:'후보',lg:'ABL',c:5};
    const [free]=await warm([()=>portraitOverseas(oldCard,false)]);
    ok(F6B.has(free)&&!kitForPhoto(F6B.get(free)),'the market card dressed a free player in last season’s uniform');
    auction.now={y:G.year,lvl:'ABL',c:3,g:3,pa:13};
    const preview=await read(auction,'ABL:3');
    checkKey((await warm([()=>portraitOverseas(oldCard,false)]))[0],'ABL:3');
    const domestic=await read({...auction,fjD:G.day,team:6},6);
    ok(preview.a.c===domestic.a.c&&preview.src!==domestic.src,'Australian market to domestic signing');
    delete G.players[auction.id];
    const front={persona:'staff',pid:'audit-front',age:39,team:2};
    const [civilian]=await warm([()=>face7Src(front)]);
    ok(!kitForPhoto(F6B.get(civilian))&&face7Src({...front,team:19})===civilian,'front office received field kit');
    return {p:p.id,student:pupil.id,coach:staff.id,school:head.id};
  },person);
}
async function checkCloth(page){
  return page.evaluate(async()=>{
    const {ok,warm,pixels}=kitAudit;
    async function compare(name,one,two,{sameCap=false,sameShirt=false}={}){
      const [l,r]=await Promise.all([pixels(one),pixels(two)]);
      const delta=(x0,y0,x1,y1)=>{
        let count=0;
        for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
          const j=(y*128+x)*4;
          if([0,1,2].some(i=>Math.abs(l[j+i]-r[j+i])>3))count++;
        }
        return count;
      };
      // The long bills reach row 52. The closest jacket starts at row 70.
      const cloth=delta(0,101,128,128),cap=delta(20,0,108,39),face=delta(42,54,86,69);
      ok(!face&&(sameCap?!cap:cap>25)&&(sameShirt?!cloth:cloth>25),name+' cap='+cap+' jersey='+cloth+' face='+face);
    }
    // These pairs use identical source cells. Compare pixels rather than
    // comparing URLs so a cache-key-only change cannot satisfy the test.
    const teams=[12,19],sets=[
      ['pro',t=>portraitProAddress(t,53)],['pro27',t=>portraitProAddress(t,368)],
      ['school',t=>({s:'hsPortrait',t,c:64})],['college',t=>({s:'am',t:photoTeamKey(t),c:191})],
      ['foreign',t=>face17Address({team:t},243)],['foreign28',t=>face17Address({team:t},507)],
      ['coach',t=>({s:'f7c',t,c:9})],['coach27',t=>({s:'f7c',t,c:84})],
      ['women',t=>({s:'f8',c:205,u:t})],['world',t=>({s:'worldStaff',c:4,u:t})]
    ];
    for(const [name,addr] of sets){
      const src=await warm(teams.map(t=>()=>faceCut(addr(t),true)));
      await compare(name,...src);
    }
    // Keep pinstripes off both light and blue-grey studio walls.
    const wallSamples=[
      ...[144,161,167,169,320,332,336].map(c=>portraitProAddress('MLB:0',c)),
      ...[4,27,64,70,108,161].map(c=>({s:'am',c,t:FACE21.photo.source,u:'MLB:0'}))
    ];
    for(const a of wallSamples)for(const big of [false,true]){
      await warm([()=>faceCut(a,big)]);
      const x=kitPhotoSheets(a,big,kitForPhoto(a))[0],n=x.cs;
      const {d}=capCell(x.im,n,x.cell);
      const ctx=kitPhotoCanvas(x.im,n,x.cell,x.photo).getContext('2d');
      const out=ctx.getImageData(0,0,n,n).data;
      for(let y=Math.ceil(n*.63);y<n*.70;y++)for(let u=0;u<n*.1;u++){
        for(const col of [u,n-u-1]){
          const i=4*(y*n+col);
          ok([0,1,2].every(k=>d.data[i+k]===out[i+k]),'paint outside jersey '+[a.s,a.c,n,col,y]);
        }
      }
    }
    // A staff sheet number can be used by all three occupations. Compare
    // the dressed appearances, and make sure the original is still available
    // to office staff and the staff-editor gallery.
    for(let c=0;c<PATCH_FACE_COUNT;c++){
      const f={pid:'uniform-pick-'+c,age:41,patchFace:c};
      const [coach,manager,office,gallery]=await warm([
        ()=>faceBust(faceSVG({...f,persona:'coach',team:12})),
        ()=>faceBust(faceSVG({...f,persona:'mgr',team:19})),
        ()=>faceSVG({...f,persona:'staff',team:12}),()=>face8Src(c)
      ]);
      ok(office===gallery&&!kitForPhoto(F6B.get(office)),'field uniform in staff gallery '+c);
      await compare('staff editor '+c,coach,manager);
    }
    const photosOff=G.f6off;
    try{
      G.f6off=true;
      const drawn=(o)=>faceBust(faceSVG(o));
      for(const [name,make] of [
        ['player',team=>drawn({id:921401,age:25,race:'brown',team})],
        ['coach',team=>drawn({pid:'drawn-1214',persona:'coach',age:42,team})],
        ['graduate',n=>drawn({id:921402,age:19,prospect:true,school:n===12?'덕수고':'고려대'})],
        ['international',n=>portraitOverseas({i:921403,o:'us',a:29,race:'black',lg:n===12?'MLB':'CPBL',c:0},true)]
      ]){
        const src=await warm(teams.map(t=>()=>kitAudit.safe(()=>make(t))));
        ok(src.every(s=>s.startsWith('data:image/svg+xml')&&decodeURIComponent(s).includes('<image href="data:image/')),'missing drawn club crest '+name);
        await compare('drawn '+name,...src);
      }
      const staff=drawn({pid:'drawn-office',persona:'staff',age:43,team:12});
      ok(!decodeURIComponent(staff).includes('<image href='),'field mark on drawn office worker');
    }finally{G.f6off=photosOff;}
    const tid=19,t=team(tid),show=async()=> (await warm([()=>faceCut(portraitProAddress(tid,369),true)]))[0];
    const jackets=()=>warm([()=>faceCut({s:'f7c',c:9,t:tid},true),()=>faceCut({s:'f7c',c:84,t:tid},true),()=>faceCut({s:'f8',c:205,u:tid},true)]);
    const before=await show(),oldJackets=await jackets();
    const style=t.patchIdentity,logo=t.logo;
    t.patchIdentity={homeColor:'#302450',awayColor:'#9edbbf'};
    const dyed=await show(),newJackets=await jackets();
    await compare('home edit',before,dyed,{sameCap:true});
    for(let i=0;i<newJackets.length;i++)await compare('home jacket '+i,oldJackets[i],newJackets[i],{sameCap:true});
    const cast=UI.cast,games=G.games;
    try{
      G.games=[{home:0,away:tid}];UI.cast={g:0};
      const road=await show(),roadJackets=await jackets();
      await compare('road game',dyed,road,{sameCap:true});
      for(let i=0;i<newJackets.length;i++)await compare('road jacket '+i,newJackets[i],roadJackets[i],{sameCap:true});
    }finally{G.games=games;UI.cast=cast;}
    ok(await show()===dyed,'road kit remained on the home screen');
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#ffed5a';ctx.fillRect(4,4,56,56);
    t.logo={...logo,img:canvas.toDataURL()};
    const crest=await show();
    await compare('uploaded logo',dyed,crest,{sameShirt:true});
    t.logo=logo;t.patchIdentity=style;
    ok(await show()===before,'reset did not recover the original shirt');
    return {sources:sets.length,staffEditor:PATCH_FACE_COUNT,drawn:4};
  });
}
// The original mask correctly refuses 18 unsafe positions on ten v18
// portraits (check-cap-crest-1214). The game can use their reviewed alternate
// poses. Verify the actual pixels in both the list and full profile.
async function checkClippedCaps(page){
  return page.evaluate(async()=>{
    const {ok,warm,pixels}=kitAudit;
    const cases=[[2,183],[4,163],[5,172],[5,176],[5,177],[5,178],[5,179],[8,245],[8,332],[8,336]];
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    canvas.width=canvas.height=32;
    let renders=0;
    for(const [t,c] of cases){
      const club=team(t),old=club.logo;
      try{
        const output=async color=>{
          g.fillStyle=color;g.fillRect(0,0,32,32);
          club.logo={img:canvas.toDataURL()};
          const addr=portraitProAddress(t,c);
          const src=await warm([()=>faceCut(addr),()=>faceCut(addr,true)]);
          ok(F6B.get(src[0])?.c===c,'alternate pose changed person '+c);
          return Promise.all(src.map(pixels));
        };
        const red=await output('#ff0021'),green=await output('#00ff84');
        for(let i=0;i<2;i++){
          let cap=0,below=0;
          for(let k=0;k<red[i].length;k+=4){
            if(red[i][k]-green[i][k]>48&&green[i][k+1]-red[i][k+1]>48){
              if(k<128*42*4)cap++;else below++;
            }
          }
          ok(cap>=15&&!below,'edited crest '+[t,c,i,cap,below]);
          renders++;
        }
      }finally{club.logo=old;}
    }
    return renders;
  });
}
async function checkCrestSampling(){
  const {ok,warm}=kitAudit;
  // Thin strokes used to disappear or turn into solid pixels depending on
  // the subpixel position. Include hidden white RGB in transparent pixels
  // to catch non-premultiplied filtering.
  const n=128,mark=new Uint8ClampedArray(n*n*4),mask=new Float32Array(n*n).fill(1);
  mask[10*n+8]=0;
  for(const shift of [0,1,2,3]){
    for(let i=0;i<n*n;i++)mark.set(i%4===shift?[0,0,240,255]:[255,255,255,0],4*i);
    const d=new Uint8ClampedArray(n*n*4).fill(20);
    amPhotoCrest(d,n,[0,0,0,0,19.5,24,48],mark,n,n,mask);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=y*n+x,j=i*4;
      const inside=mask[i]&&y>=8&&y<24&&x>=6&&x<=22;
      const a=inside ? .94*(x===6||x===22 ? .125 : .25) : 0;
      const red=Math.round(20*(1-a)),blue=Math.round(20*(1-a)+240*a);
      if(d[j]!==red||d[j+1]!==red||d[j+2]!==blue||d[j+3]!==20){
        throw Error('Incorrect crest coverage '+[shift,x,y,...d.slice(j,j+4)]);
      }
    }
  }
  // With a gold cap the blue-grey wall was being dyed in a rectangular
  // band beside the crown. Compare actual older photos with their originals.
  let wall=0;
  for(const c of [169,340,355]){
    const a={s:'hsPortrait',t:0,c},kit={...kitDomestic(0),cap:'#f3bd32'};
    const {im,cs,photo}=kitPhotoSheets(a,true,kit)[0];await im.decode();
    const source=capCell(im,cs,0).d.data;
    const result=kitPhotoCanvas(im,cs,0,{...photo,mark:null}).getContext('2d').getImageData(0,0,cs,cs).data;
    let gold=0;
    for(let y=0;y<40;y++)for(let x=0;x<cs;x++){
      const i=(y*cs+x)*4;
      if(y<12&&x>=48&&x<70){
        ok(source[i]===result[i]&&source[i+1]===result[i+1]&&source[i+2]===result[i+2],'Dyed backdrop '+[c,x,y]);
        wall++;
      }
      if(x>=104&&x<152&&result[i]-result[i+2]>90)gold++;
    }
    ok(gold>1200,'Lost centre panel '+c);
  }
  // Colour edits can be saved without an explicit new club name or symbol.
  // Both the native home shirt and the shared school photo use the small
  // badge shown on the player's card. Restore all edits after this probe.
  const team=G.teams[0],old=team.logo;
  try{
    for(const patch of [{c1:'#efb734'},{c2:'#17223d'}]){
      delete team.logo;
      ok(!setTeamLogo(0,patch),'Could not edit club colours');
      const t=document.createElement('template');t.innerHTML=badge(0,22);
      const expected=t.content.querySelector('img').getAttribute('src'),kit=kitDomestic(0);
      ok(kit.mark===expected,'Old crest left on recoloured kit');
      for(const a of [portraitProAddress(0,3),{s:'hsPortrait',t:0,c:169},{s:'p',t:0,c:421}]){
        const list=kitPhotoSheets(a,true,kit);
        if(!list[0].photo)capTag(a,true,list,kit);
        const photo=list[0].photo,logo=photo.recap?photo.logo:photo.mark;
        ok(logo?.getAttribute('src')===expected,'Cap and profile badge differ '+JSON.stringify(a));
        await warm([()=>faceCut(a,true)]);
        ok(logo.ok,'Crest did not decode');
      }
    }
  }finally{if(old===undefined)delete team.logo;else team.logo=old;}
  return {phases:4,wall,palettes:2};
}
// Café 978. Check the decoded trade-card portraits, not only SVG names
// or the existence of a badge. A full roundel and the old parallel bands
// could pass all of the transfer/colour tests.
async function checkInitialCaps(){
  const {ok,warm,pixels,safe}=kitAudit;
  ok(kitCapMode==='initial','Clean browser should start with alphabet caps');
  const stock=TEAM_DEF.map((_,i)=>kitDomestic(i));
  ok(stock.map(k=>k.stitch.letters).join('')==='CHSSSRBTWA','Founding club nickname initials');
  ok(new Set(stock.map(kitCapSource)).size===10,'Founding clubs need distinct cap lettering');
  ok(G.teams.slice(10).map(t=>kitDomestic(t.id).stitch.letters).join('')==='MBTHCKTSOP','Expansion name changed or used an unrelated slot');
  for(const name of [...EXP_NICK,...OVL_LGS.flatMap(lg=>OVL_C[lg].map(c=>c[1])),...foreignClubList('ABL').map(c=>c.split(' ').pop())])
    ok(KIT_NICK_INITIAL.has(name),'Missing English spelling for '+name);
  for(const [lg,c,expected] of [['MLB',0,'K'],['MLB',24,'I'],['AAA',9,'I'],['AAA',11,'W'],['NPB',3,'P'],['CPBL',1,'C'],['LMB',2,'I'],['ABL',1,'A']])
    ok(kitOverseas(lg,c).stitch.letters===expected,'Wrong overseas initial '+lg+' '+c);
  const alphabet=Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  const samples=alphabet.map(letter=>{
    const stitch=kitInitialSpec(letter.toLowerCase()+' club');
    ok(stitch.letters===letter&&KIT_CAP_LETTERS[letter],'Missing alphabet path '+letter);
    return kitCapSource({...stock[0],stitch});
  });
  ok(new Set(samples).size===26,'Two Latin letters produced the same artwork');
  for(const [name,letter] of [['코메츠','C'],['라이온즈','L'],['나이츠','K'],['이글스','E'],['용산고','Y'],['덕수고','D'],['고려대','K'],
    ['연세대','Y'],['  23 · blue','B'],['ｗiz','W'],['Étoiles','E'],['알파','A'],['한빛','H'],['기아','K'],['엘지','L'],['에스에스지','S']])
    ok(kitNameInitial(name)===letter,'Wrong initial for '+name);
  for(const t of G.teams){
    const kit=kitClothView(kitDomestic(t.id)),art=safe(()=>castTeamArt(t.id));
    ok(art.capLetter===kit.stitch.letters&&art.capMark===kitCapSource(kit)&&art.crest!==art.capMark,'3D cap and crest '+t.id);
  }
  const school=schoolGround('덕수고');
  ok(school.capLetter==='D'&&school.capMark===kitCapSource(kitClothView(kitSchool('덕수고')))&&school.crest!==school.capMark,'School park lettering');
  const t=team(7),old={...t};
  const cv=document.createElement('canvas'),g=cv.getContext('2d');
  cv.width=cv.height=96;g.fillStyle='#13fac1';g.fillRect(5,4,86,88);
  const src=cv.toDataURL();
  let pairs=0;
  try{
    t.logo={img:src,emb:'왕관',code:'ZZ'};
    const refs=()=>[portraitProAddress(7,3),portraitProAddress(7,104),portraitProAddress(7,176),portraitProAddress(7,421),
      face17Address({team:7},506),{s:'am',c:21,u:7},{s:'hsPortrait',t:7,c:169},
      {s:'f7c',t:7,c:8},{s:'f7c',t:7,c:84},{s:'worldStaff',u:7,c:170},{s:'f8',u:7,c:5}];
    const read=async letter=>{
      const k=kitDomestic(7),art=castTeamArt(7);
      ok(k.stitch.letters===letter&&kitEmbroidery(k).initial===letter,'Wrong nickname '+letter);
      ok(k.mark===src&&art.crest===src&&badge(7,56).includes(src),'Editing the cap modified the badge');
      ok(art.capMark===kitCapSource(k)&&art.capMark!==src,'Broadcast cap replaced by crest');
      ok(kitDrawnCrest(k)&&kitCapArt(k,72).includes(art.capMark),'Drawn or preview initial missing');
      return warm(refs().flatMap(a=>[false,true].map(big=>()=>safe(()=>faceCut(a,big)))));
    };
    const start=await read('T');
    t.disp='대구 Comets';
    const renamed=await read('C');
    t.abbr='한빛';
    const abbreviated=await read('H');
    for(let i=0;i<start.length;i++){
      const [a,b,c]=(await Promise.all([start[i],renamed[i],abbreviated[i]].map(pixels))).map(p=>new Uint32Array(p.buffer));
      let x=0,y=0;
      for(let j=0;j<a.length;j++){
        if(a[j]===b[j]&&b[j]===c[j])continue;
        ok(j<128*56,'Initial changed face or shirt '+i);
        if(a[j]!==b[j])x++;
        if(b[j]!==c[j])y++;
      }
      ok(x>=3&&y>=3,'No change on the cap '+i);
      pairs+=2;
    }
    delete t.abbr;delete t.disp;
    ok((await read('T')).every((s,i)=>s===start[i]),'Cached previous name after reset');
  }finally{
    for(const key of ['disp','abbr','logo'])if(Object.hasOwn(old,key))t[key]=old[key];else delete t[key];
  }
  return {clubs:G.teams.length,alphabet:samples.length,pairs};
}
// Same three people as the cap-size report. The H used to fill about
// 30% of its cap, even when the C and S were already close to 19%.
// Measure the final visible thread against independently reviewed crown
// spans on a 128px grid (compact / detail), after the thumbnail crop.
async function checkCapProportions(){
  const {ok,warm,pixels,safe}=kitAudit;
  const samples=[[0,421,69,69],[1,104,74,56],[2,699,72,72]];
  const ratios=[];
  for(const [id,c,small,large] of samples){
    const a=portraitProAddress(id,c);
    const photos=await warm([false,true].map(big=>()=>safe(()=>faceCut(a,big))));
    for(const [j,src] of photos.entries()){
      const data=await pixels(src);
      let top=128,bottom=-1,ink=0;
      for(let y=0;y<39;y++)for(let x=48;x<80;x++){
        const k=4*(y*128+x);
        if(Math.min(data[k],data[k+1],data[k+2])<150)continue;
        top=Math.min(top,y);bottom=Math.max(bottom,y);ink++;
      }
      const ratio=(bottom-top+1)/(j?large:small);
      ok(ink>25&&top>=3&&ratio>.155&&ratio<.227,'Cap ink or clearance '+[id,c,j,top,bottom,ink,ratio]);
      ratios.push(ratio);
    }
  }
  ok(Math.max(...ratios)-Math.min(...ratios)<.046,'Inconsistent cap lettering '+ratios);
  // The same crown can carry an old shield or a thin lightning bolt.
  // A different erasure rectangle must not zoom the face or the mark.
  const cloth=k=>k%128>=34&&k%128<94;
  const a=kitPhotoStamp(128,[55,15,18,16],cloth),b=kitPhotoStamp(128,[60,17,8,12],cloth);
  ok(a.size===b.size&&a.top===b.top&&a.left===b.left&&a.cropTop===b.cropTop,'Old crest determined size or crop');
  const low=kitCapFrame(80,64,14,16);
  ok(low.size<16&&low.top>6&&low.top+low.size<22,'Overfilled a shallow crown');
  // On these angled 128px poses, the bright wing or cloud previously
  // survived next to the replacement. A solid dark mark exposes residue.
  const swatch=document.createElement('canvas');swatch.width=swatch.height=64;
  swatch.getContext('2d').fillRect(0,0,64,64);swatch.ok=swatch.fit=true;
  for(const [tid,c,x,y,w,h] of [[2,167,62,10,16,12],[7,310,62,6,11,12]]){
    const kit=kitDomestic(tid),addr=portraitProAddress(tid,c);
    const {im,cs,cell,photo}=kitPhotoSheets(addr,false,kit).at(-1);
    await im.decode();
    ok(cs===128&&photo.recap,'Lost original compact pose '+c);
    const capKit={...kit,stitch:null,upload:true,autoCap:false};
    const result=capRecolorCanvas(im,cs,cell,{...photo,capKit,logo:swatch});
    ok(result?.crestTop!=null,'No room for angled replacement '+c);
    const data=result.getContext('2d').getImageData(x,y,w,h).data;
    for(let i=0;i<data.length;i+=4)ok(Math.min(data[i],data[i+1],data[i+2])<150,'Old symbol still visible '+[tid,c,i]);
  }
  // The raised bill on this graduate exposes blue hair beneath the cap.
  // A new letter must stay on the front in both resolutions.
  for(const big of [false,true]){
    const kit=kitForKey('MLB:0'),a={s:'am',c:157,t:FACE21.photo.source,u:kit.key};
    const {im,cs,cell,photo}=kitPhotoSheets(a,big,kit)[0];
    await im.decode();
    const picture=kitPhotoCanvas(im,cs,cell,photo);
    const data=picture.getContext('2d').getImageData(0,0,cs,cs).data;
    let ink=0;
    for(let y=0;y<.25*cs;y++)for(let x=Math.floor(.47*cs);x<.56*cs;x++){
      const i=4*(y*cs+x);
      if(Math.min(data[i],data[i+1],data[i+2])<150)continue;
      ok(y<.154*cs,'Letter crossed the raised bill '+[cs,x,y]);ink++;
    }
    ok(ink>18,'Letter disappeared on raised bill '+cs);
  }
  return ratios.map(r=>Math.round(r*100));
}
// Check the native photo before any crop/resizing or JPEG/WebP encoding.
// Switching to a generic source can change the player's expression as well
// as the original jersey, even when the resulting cap looks correct.
async function checkHomeLetters(all){
  const {ok}=kitAudit;
  let checked=0;
  for(const coach of [true,false]){
    const slots=all?Array.from({length:coach?60:200},(_,i)=>i):coach?[8,54]:[4,31,41,144];
    const teams=TEAM_DEF.length+(coach?2:0);
    for(let tid=0;tid<teams;tid++)for(const big of [false,true])for(const c of slots){
      const a=coach?{s:'f7c',t:tid,c}:{s:'am',t:photoTeamKey(tid),c};
      // Include the 128px fallback of the two v23 staff sheets.
      const index=big?0:-1,original=faceSheets(a,big).at(index),kit=kitDomestic(tid);
      const {im,cell,cs,photo}=kitPhotoSheets(a,big,kit).at(index);
      const where=JSON.stringify([a,big]);
      ok(original.im===im&&original.cell===cell&&original.cs===cs,'Replaced native pose '+where);
      ok(photo?.mark?.initial===kit.stitch.letters,'Native mark missing '+where);
      if(!im.ok)await im.decode();
      const source=capCell(im,cs,cell).d.data,before=new Uint32Array(source.buffer);
      const result=kitPhotoCanvas(im,cs,cell,photo);
      const painted=result.getContext('2d').getImageData(0,0,cs,cs).data,after=new Uint32Array(painted.buffer);
      let changed=0,last=0;
      for(let p=0;p<before.length;p++)if(before[p]!==after[p]){changed++;last=p;}
      ok(changed>=8&&result.crestTop!=null,'Cap unchanged '+where);
      ok(last<cs*cs*(coach ? .30 : .37),'Changed pixels below cap '+where);
      if(coach&&tid===TEAM_DEF.length+1){
        // The old crown tips should not show beside the letter B.
        const [x,y,w,h]=EXP_PORTRAIT_PATCHES['staff/'+cs][c][0];
        for(let row=y;row<y+h;row++)for(let col=x-cs/64;col<x+w+cs/64;col++){
          if(col>=x&&col<x+w)continue;
          const i=4*(row*cs+col);
          if(Math.min(source[i],source[i+1],source[i+2])>=96)
            ok(Math.min(painted[i],painted[i+1],painted[i+2])<96,'Crown tip remained '+where);
        }
      }
      checked++;
    }
  }
  return checked;
}
async function checkTailoring(){
  const {ok,warm,safe}=kitAudit,t=team(7),saved={...t},mode=kitCapMode;
  ok(mode==='upload','Run the full artwork regression in registered logo mode');
  const caps=new Set();
  for(let id=0;id<10;id++){
    const kit=kitDomestic(id),art=safe(()=>kitEmbroidery(kit));
    ok(art?.stitched,'Missing cap silhouette '+id);
    caps.add(art.toDataURL());
  }
  ok(caps.size===10,'Two founding clubs share the same cap');
  const badge=document.createElement('canvas'),g=badge.getContext('2d');
  badge.width=badge.height=96;
  g.fillStyle='#ffffff';g.beginPath();g.arc(48,48,48,0,Math.PI*2);g.fill();
  g.fillStyle='#163986';g.beginPath();g.arc(48,48,41,0,Math.PI*2);g.fill();
  g.fillStyle='#ffffff';g.fillRect(20,40,56,16);
  const upload=badge.toDataURL();
  let middle=0,maxBand=0,profiles=0;
  try{
    const card=(c,b)=>safe(()=>faceCut(portraitProAddress(7,c),b));
    const native=[104,176].map(c=>faceSheets(portraitProAddress(7,c),true)[0]);
    t.logo={img:upload,c1:'#0955a6'};
    t.abbr='SB';
    const serial=JSON.stringify(t);
    // Old → new. The roundel was always replaced. Now only the optional
    // automatic setting may use the club monogram for a detailed upload.
    const custom=await warm([()=>card(421,false),()=>card(421,true),()=>card(104,true),()=>card(176,true)]);
    const uploaded=kitDomestic(7);
    ok(kitEmbroidery(uploaded)===kitMark(uploaded)&&kitRow(uploaded).includes(upload),'Lost the uploaded roundel');
    kitCapMode='auto';
    const sources=await warm([()=>card(421,false),()=>card(421,true),()=>card(104,true),()=>card(176,true)]);
    ok(custom.every((u,i)=>u!==sources[i]),'Stale logo after switching cap mode');
    const k=kitDomestic(7),full=kitMark(k),glyph=kitEmbroidery(k,full);
    ok(k.mark===upload&&full.ok&&glyph.stitched&&glyph!==full,'Club roundel copied onto cap');
    ok(k.stitch.letters==='SB'&&kitRow(k).includes(glyph.capURL),'Edited initials missing from preview');
    for(const [i,c] of [104,176].entries()){
      const x=kitPhotoSheets(portraitProAddress(7,c),true,k)[0];
      ok(x.im===native[i].im&&x.cell===native[i].cell&&x.photo?.recap,'Replaced native head on badge edit '+c);
    }
    for(const big of [false,true])for(const c of [421,434,513,713]){
      await warm([()=>card(c,big)]);
      const {im,cs:n,cell,photo}=kitPhotoSheets(portraitProAddress(7,c),big,k)[0];
      const raw=kitGridCell(im,n,cell,photo.grid).getContext('2d').getImageData(0,0,n,n).data;
      const out=kitPhotoCanvas(im,n,cell,photo).getContext('2d').getImageData(0,0,n,n).data;
      for(let j=4*n*Math.ceil(n*.39);j<4*n*Math.floor(n*.69);j++){
        ok(raw[j]===out[j],'Altered face '+[c,n,j]);middle++;
      }
      // Original suspenders crossed these shoulder rows in strips 6% wide.
      // Pinstripes must remain visible but separated by the jersey fabric.
      if(c===421||c===434){
        let runs=0;
        for(let y=Math.floor(.94*n);y<n-1;y++)for(const side of [0,1]){
          let run=0;
          for(let x=Math.round(n*.07);x<.235*n;x++){
            const i=4*(y*n+(side?n-1-x:x));
            if(out[i+2]>out[i]+36&&out[i+2]>96){
              if(!run)runs++;
              run++;maxBand=Math.max(maxBand,run/n);
            }else run=0;
          }
        }
        ok(runs>n*.075&&maxBand<.03,'Missing pinstripes or apron bands '+[c,n,runs,maxBand]);
      }
      profiles++;
    }
    ok(JSON.stringify(t)===serial,'Drawing changed the club editor');
    t.logo={...t.logo,code:'PC'};
    const changed=await warm([()=>card(421,false),()=>card(421,true)]);
    ok(kitDomestic(7).stitch.letters==='PC'&&changed.every((s,i)=>s!==sources[i]),'Stale cap for same uploaded badge');
    kitCapMode='upload';
    const restored=await warm([()=>card(421,false),()=>card(421,true),()=>card(104,true),()=>card(176,true)]);
    ok(custom.every((u,i)=>u===restored[i]),'An abbreviation overrode an uploaded image');
    g.clearRect(0,0,96,96);g.fillStyle='#4df989';g.fillRect(18,10,16,74);g.fillRect(18,10,63,16);
    t.logo={img:badge.toDataURL()};
    await warm([()=>card(421,true)]);
    const simple=kitDomestic(7),mark=kitMark(simple);
    ok(kitEmbroidery(simple,mark)===mark,'Lost the custom single-colour cap glyph');
    kitCapMode='auto';
    ok(kitEmbroidery(kitDomestic(7),mark)===mark,'Automatic mode lost the single-colour glyph');
    t.logo={emb:'글자'};
    t.abbr='해오름';
    ok(kitDomestic(7).stitch.letters==='해오','Text badge and cap use different initials');
    t.logo={emb:'왕관'};
    ok(kitDomestic(7).stitch.shape===LOGO_EMB.indexOf('왕관'),'Editor symbol ignored');
    return {caps:caps.size,profiles,middle,maxBand};
  }finally{
    kitCapMode=mode;
    for(const prop of ['logo','abbr'])if(Object.hasOwn(saved,prop))t[prop]=saved[prop];else delete t[prop];
  }
}
// The badge can be correct while the cap silently falls back to initials.
// Swap two distinct, multicoloured images without changing *any* team field
// except the image, then look for the change on the decoded cap itself.
async function checkClubCapImages(){
  const {ok,warm,pixels,safe}=kitAudit;
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=96;
  const g=canvas.getContext('2d');
  function emblem(fill){
    g.clearRect(0,0,128,96);
    g.fillStyle='#fdf9f2';g.fillRect(3,4,122,88);
    g.fillStyle=fill;g.fillRect(9,10,110,76);
    g.fillStyle='#162957';g.fillRect(19,16,18,64);g.fillRect(91,16,18,64);
    return canvas.toDataURL();
  }
  const a=emblem('#ef1842'),b=emblem('#10f5ac');
  const saved={...G};
  let pairs=0;
  try{
    for(const t of G.teams){
      const id=t.id,old={...t},key='club:'+id;
      const views=()=>[portraitProAddress(id,3),portraitProAddress(id,176),portraitProAddress(id,421),
        face17Address({team:id},506),{s:'am',c:21,u:id},{s:'hsPortrait',t:id,c:169},
        {s:'f7c',t:id,c:8},{s:'f7c',t:id,c:84},{s:'worldStaff',u:id,c:170},{s:'f8',u:id,c:5}];
      async function pictures(src){
        const kit=kitDomestic(id),refs=views(),im=kitMark(kit);
        ok(kit.upload&&kit.mark===src&&kitCapArt(kit,72).includes(src),'Wrong preview before decode '+id);
        const batch=refs.flatMap(ref=>[false,true].map(big=>()=>safe(()=>faceCut(ref,big))));
        const photos=await warm(batch);
        ok(im.ok&&kitEmbroidery(kit,im)===im&&kitCapArt(kit,72).includes(src),'Replaced uploaded crest '+id);
        ok(kitDrawnCrest(kit).includes('data:image/'),'Missing drawn crest '+id);
        return photos;
      }
      try{
        ok(!setTeamLogo(id,{img:a,code:'HQ'}),'Direct logo upload '+id);
        const direct=await pictures(a);
        ok(!patchImageSet(key,b),'Club patch '+id);
        const patched=await pictures(b);
        const refs=views();
        for(let i=0;i<patched.length;i++){
          const [x,y]=await Promise.all([pixels(direct[i]),pixels(patched[i])]);
          let changed=0;
          for(let j=0;j<128*48*4;j+=4)if(x[j]-y[j]>48&&y[j+1]-x[j+1]>48)changed++;
          ok(changed>=3,'No uploaded colours on cap '+JSON.stringify([id,refs[i>>1],i%2,changed]));
          pairs++;
        }
        ok(!patchImageSet(key,null),'Remove club patch '+id);
        const restored=await pictures(a);
        ok(direct.every((url,i)=>restored[i]===url),'Removing a patch left stale images '+id);
      }finally{
        if(Object.hasOwn(old,'logo'))t.logo=old.logo;else delete t.logo;
      }
    }
  }finally{
    for(const key of ['patchImages','patchImageOwners'])if(Object.hasOwn(saved,key))G[key]=saved[key];else delete G[key];
  }
  return {clubs:G.teams.length,pairs};
}
async function checkGoldCloth(){
  const {ok,warm,pixels,safe}=kitAudit;
  const ids=[2,3,7],logos=ids.map(t=>team(t).logo);
  const school={s:'hsPortrait',t:7,c:169,shape:14};
  const read=async a=>(await warm([()=>safe(()=>faceCut(a)),()=>safe(()=>faceCut(a,true))]));
  const before=await read(school);
  let count=0,protectedPixels=0;
  try{
    for(const id of ids){
      setTeamLogo(id,null);
      ok(!setTeamLogo(id,{c1:'#ffff00'}),'yellow edit rejected');
    }
    const kit=kitDomestic(7),preview=kitClothView(kit);
    ok(kit.cap==='#ffff00'&&team(7).logo.c1===kit.cap&&preview.mark===kit.mark,'recoloured swatch or badge');
    const panel=document.createElement('template');panel.innerHTML=kitRow(kit);
    const cap=panel.content.querySelector('.kit-cap'),surface=new Image();
    surface.src=cap.style.backgroundImage.slice(5,-2);
    ok(decodeURIComponent(surface.src).includes('fill="'+preview.cap+'"'),'different cap in kit preview');
    await surface.decode();
    const panelPixels=await pixels(surface.src),sampleAt=4*(128*56+69);
    const [red,green,blue]=panelPixels.slice(sampleAt,sampleAt+3);
    ok(red>180&&red-green>28&&green-blue>70,'cap preview lost the warm gold fabric');
    const sample=kitClothView({...kit,cap:'#efb734',home:'#EFB734',away:'#222244'});
    ok(sample.cap==='#f5ab20'&&sample.home===sample.cap&&sample.away==='#222244','matching shirt fabric');
    for(const cap of ['#ffff00','#efb734','#d0a060','#fff065']){
      const tone=kitGold(photoRGB(cap)),ramp=capGoldRamp(tone,38);
      ok(tone&&tone.every((v,k)=>ramp[38*3+k]===v),'shifted cloth midtone '+cap);
      for(let j=3;j<ramp.length;j++)ok(ramp[j]>=ramp[j-3],'inverted fold shading '+cap);
    }
    for(const cap of ['#f37321','#ff8000','#f0f0d0','#9bde31','#003080','#c80825','#ffffff','#121212']){
      ok(!kitGold(photoRGB(cap))&&kitClothView({...kit,cap}).cap===cap,'unrelated colour changed '+cap);
    }
    // These off-centre caps can pass at list size yet fail in the detail sheet.
    const edge=[187,191,199].map(c=>portraitProAddress(2,c));
    const photos=[school,...edge,portraitProAddress(7,134),portraitProAddress(2,304),portraitProAddress(3,205),
      portraitProAddress(7,373),portraitProAddress(7,421),{s:'am',c:89,t:photoTeamKey(7),u:7},
      {s:'f7c',c:7,t:7},{s:'f7c',c:61,t:7},{s:'worldStaff',c:17,u:7},
      {s:'f17',t:'MLB:24',c:972},{s:'hsPortrait',t:'율곡고',c:169}];
    for(const addr of photos){
      for(const url of await read(addr)){
        const d=await pixels(url),hues=[];
        for(let i=0;i<44*128*4;i+=4){
          const r=d[i],g=d[i+1],b=d[i+2];
          if(r>120&&g>75&&r-b>80&&g-b>48)hues.push((g-b)/(r-b));
        }
        hues.sort((a,b)=>a-b);
        const h=hues[hues.length>>1];
        ok(hues.length>110&&h>.55&&h<.75,'dim or lemon cap '+JSON.stringify([addr,hues.length,h]));
        count++;
      }
    }
    // The old blue v13 left dark patches on the crown. The black v18
    // treated the glasses, brows and even the pupils as part of the hat.
    for(const [tid,c] of [[7,134],[3,205],[2,304]]){
      const a=portraitProAddress(tid,c),k=kitForPhoto(a);
      for(const big of [false,true]){
        const list=kitPhotoSheets(a,big,k);
        capTag(a,big,list,k);
        const {im,cs:n,cell,photo}=list[0];
        await Promise.all([im,photo.ref,photo.logo].filter(x=>x instanceof HTMLImageElement).map(x=>x.decode()));
        const src=capCell(im,n,cell).d.data;
        const dst=capRecolorCanvas(im,n,cell,photo).getContext('2d').getImageData(0,0,n,n).data;
        const [lx,ly,rx,ry]=portraitAgeGuide(a).map(v=>v*n/1000),gap=rx-lx;
        let cloth=0,residue=0;
        for(let y=0;y<n*.5;y++)for(let x=0;x<n;x++){
          const u=(x+.5-lx)/gap,v=(ly+u*(ry-ly)-y-.5)/gap,dx=Math.abs(u-.5),i=4*(y*n+x);
          if(dx<.66&&v<.34&&v>-.22){
            for(let j=i;j<i+3;j++)ok(src[j]===dst[j],'cap spilled onto glasses or eyes '+[tid,c,n,x,y]);
            protectedPixels++;
          }
          if(tid===7&&dx>.68&&dx<1&&v>.72&&v<1.4&&src[i+2]>src[i+1]+28){
            cloth++;
            if(dst[i+2]>dst[i]+12)residue++;
          }
        }
        if(tid===7)ok(cloth>20&&residue<cloth*.05,'blue left under yellow '+[n,residue,cloth]);
      }
    }
    const gold=await read(school),transfer=await read({...school,t:1});
    ok(gold.every((url,i)=>url!==transfer[i]&&url!==before[i]),'stale kit after edit or transfer');
  }finally{
    ids.forEach((id,i)=>{if(logos[i]===undefined)delete team(id).logo;else team(id).logo=logos[i];});
  }
  ok((await read(school)).every((url,i)=>url===before[i]),'old colours not restored');
  return {count,protectedPixels};
}
// The main path checks actual UI crops. This optional exhaustive pass compares
// whole source cells before cropping, including the wall outside the shoulders.
async function checkCatalogue(page,big){
  return page.evaluate(async big=>{
    const base=kitForKey('MLB:0'),destination=base.key;
    const variants=[
      {...base,cap:'#174ea9',home:'#f7f7f7',accent:'#0e4487',pattern:2},
      {...base,cap:'#ce2143',home:'#7c1d40',accent:'#ebad21',pattern:5},
      {...base,cap:'#ffff00',home:'#f7f7f7',accent:'#0e4487',pattern:2}
    ];
    const schoolCount=schoolPortraitConfig().offset+AM_FACES.length;
    const groups=[
      ['p',FACE6.ids.length,TEAM_DEF.length],['am',FACE21.ids.length,FACE21.photo.source],
      ['f17',FACE17.ids.length,destination],['hsPortrait',schoolCount,'덕수고'],
      ['f7c',FACE7.coach.ids.length,TEAM_DEF.length],['f8',PATCH_FACE_COUNT],
      ['f8',KIT_COACH_F.length,null,196],['worldStaff',WORLD_COACH_PHOTOS.ids.length]
    ];
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    let count=0;
    for(const [s,n,t,offset=0] of groups)for(let c=offset;c<offset+n;c++){
      if(s==='hsPortrait'&&!schoolPortraitSlotOK(c,n))continue;
      const a={s,c,t,u:destination};
      const source=kitPhotoSheets(a,big,base)[0];
      if(!source?.photo)throw Error('No kit for '+JSON.stringify(a));
      const {im,cs,cell,photo}=source;
      await Promise.all([im,photo.cap,photo.jacket,photo.mark].filter(x=>x instanceof HTMLImageElement).map(x=>x.decode()));
      const [l,r,gold]=variants.map(uniform=>{
        const input={...photo,uniform};
        if(photo.expansion)input.expansion={pal:[uniform.cap,uniform.accent]};
        ctx.drawImage(kitPhotoCanvas(im,cs,cell,input),0,0,128,128);
        return ctx.getImageData(0,0,128,128).data;
      });
      // Original staff photos show more torso than player photos.
      const faceRow=s==='f8'||s==='f7c'&&c<COACH25.offset?43:57;
      const guide=photo.world&&PORTRAIT_GUIDES[s][c];
      const jaw=guide&&[Math.ceil(guide[0]*.128),Math.floor(guide[2]*.128),Math.floor(guide[8]*.128)];
      let cap=0,shirt=0,face=0,wall=0,amber=0;
      for(let y=0;y<128;y++)for(let x=0;x<128;x++){
        const i=(y*128+x)*4;
        const redChange=Math.abs(l[i]-r[i])+Math.abs(l[i+1]-r[i+1])+Math.abs(l[i+2]-r[i+2])>=17;
        const goldChange=Math.abs(l[i]-gold[i])+Math.abs(l[i+1]-gold[i+1])+Math.abs(l[i+2]-gold[i+2])>=17;
        if(!redChange&&!goldChange)continue;
        if(redChange&&y<42)cap++;
        if(redChange&&y>102)shirt++;
        if(goldChange&&y<42&&gold[i]>125&&gold[i]-gold[i+1]>22&&gold[i+1]-gold[i+2]>45)amber++;
        if(y>=faceRow&&y<faceRow+11&&x>=48&&x<80)face++;
        if(jaw&&y>=faceRow&&y<jaw[2]&&x>=jaw[0]&&x<=jaw[1])face++;
        if((x<5||x>122)&&y>56&&y<84)wall++;
        if(photo.world&&y<48&&(x<10||x>117))wall++;
      }
      if(face||wall||cap<100||shirt<100||amber<80)throw Error('Incorrect garment region '+JSON.stringify({s,c,big,cap,shirt,face,wall,amber}));
      count++;
    }
    return count;
  },big);
}
async function main(){
  const server=await startSiteServer(split?path.resolve(split):root);
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--disable-dev-shm-usage','--no-sandbox']});
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());page.setDefaultTimeout(90000);
    async function open(){
      if(split)await openSiteGame(page,server.url);
      else{
        await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
      }
    }
    await open();
    await page.evaluate(()=>{
      DEMO.on=false;
      withRng(121405,()=>{
        buildWorld({lite:true});UI.world=G;UI.worldJ=true;G=null;UI.smode='take';A.startGo('0');hireMgr(G.mmarket[0].id,3);
      });
      G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;
      ovsWorldStart();wpsMigrate();ovlInit();render();
    });
    const person=await checkEditor(page);
    await open();
    assert.ok(await page.evaluate(({id,current})=>G.players[id].race==='brown'&&portraitPlayerAddress(G.players[id]).c===current,person));
    log('saved preset and person restored');
    await page.evaluate(()=>{UI.title=false;A.go('league:am');});
    for(const width of [1366,390])await screenChecks(page,width);
    await page.setViewportSize({width:1366,height:768});
    await page.evaluate(()=>{A.go('home');});
    const info=await expandWorld(page);
    assert.equal(info.teams,20);
    assert.ok(info.high>=102&&info.college>=25&&info.newSchools>0);
    assert.equal(info.overseas.reduce((n,[,c])=>n+c,0),98);
    log('real expansion and program openings',JSON.stringify(info));
    await settled(page);
    await page.evaluate(setupAudit);
    log('team and uniform coverage',JSON.stringify(await checkAllTeams(page)));
    log('expansion, international, amateur and staff careers',await checkCareers(page,person));
    log('automatic first letters, renames, caps and 3D art',await page.evaluate(checkInitialCaps));
    log('letter height as a percentage of cap width (C, H, S)',await page.evaluate(checkCapProportions));
    log('original staff and amateur home photos',await page.evaluate(checkHomeLetters,process.argv.includes('--all')));
    // Old → new. The former default is still offered. Retain all of its
    // pixel checks and the additional automatic logo classification tests.
    await page.evaluate(()=>{kitCapMode='upload';});
    log('decoded cap, jersey and face pixels, edits, road and reset',await checkCloth(page));
    log('edited crests on previously clipped cap photos',await checkClippedCaps(page));
    log('filtered cap marks and clean backdrop',await page.evaluate(checkCrestSampling));
    log('cap silhouettes, edited initials, native photos and narrow pinstripes',await page.evaluate(checkTailoring));
    log('custom colour logos on caps, patch precedence and removal',await page.evaluate(checkClubCapImages));
    await page.evaluate(()=>{kitCapMode='initial';});
    log('gold fabric, original marks and eye protection',await page.evaluate(checkGoldCloth));
    if(process.argv.includes('--all')){
      const small=await checkCatalogue(page,false),large=await checkCatalogue(page,true);
      // Old → new. Include the 1,548 wearable v29 templates.
      assert.ok(small>=3259);
      assert.equal(large,small);
      log('all photographed cells, blue, red and gold, both sizes',{small,large});
    }
    assert.deepEqual(errors,[]);
    log('portrait uniforms');
  }finally{
    if(browser)await browser.close();
    await server.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
