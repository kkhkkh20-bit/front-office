/* Resolve identity independently of clothing. Compact international records
   are read-only; browsing them must never allocate a player or use world RNG. */
function portraitAbroad(id){
  return (G.abroad||[]).find(a=>!a.back&&a.end==null&&String(a.id)===String(id));
}
function portraitOverseasKey(e){
  if(!e||e.ret||e.out||e.back||e.end!=null)return null;
  const lg=ovlKey(e.lg||e.l),c=e.c??e.ci??(lg==='ABL'?foreignClubList(lg).indexOf(e.club):ovlIdx(lg,e.club));
  return Number.isInteger(c)&&ovColors(lg,c)?lg+':'+c:null;
}
function portraitMarketClub(p){
  if(!p.foreign||p.team!=null||p.fjD!=null||p.ovRecruit?.joined||p.retY!=null||p.retired)return null;
  if(p.ovRecruit)return portraitOverseasKey(wpsGet(p.id)||p.ovRecruit);
  // Do not treat a previous season or a reconstructed older stint as a job.
  if(![p.now,p.ovpCur,p.ovPlateLive].some(row=>row?.y===G.year))return null;
  const current=foreignClubHistory(p).find(h=>h.latest&&!h.est&&h.y===G.year);
  return portraitOverseasKey(current);
}
function portraitSchool(p){
  return p.team==null&&(p.prospect||p.am)&&p.school&&kitSchool(p.school)?.key||null;
}
function portraitAffiliation(p){
  if(p.team!=null)return p.team;
  if(p.u!=null)return p.u;
  const abroad=portraitOverseasKey(portraitAbroad(p.id));
  if(abroad)return abroad;
  if(p.arch||p.retired||p.retY!=null)return 'free';
  if(p.foreign)return portraitMarketClub(p);
  if(!p.foreign&&!p.prospect&&p.faFrom!=null&&G.fa?.pool?.includes(p.id)&&f6T(p.faFrom)!=null)return p.faFrom;
  return portraitSchool(p);
}
function portraitPicked(p){
  return G.f6u?.[p.id]&&G.f6?.[p.id]!=null||G.patchEdits?.players?.[p.id]?.values?.face!=null;
}
// Only use authored template descriptors. In particular, nationality alone
// is not a skin-tone tag. These medium/deep tan slots are from the v18
// production manifest's appearance_brief, indexed after the first 160.
const PORTRAIT_TAN=new Set([192,193,194,200,203,205,206,207,213,215]);
function portraitPreset(i){
  if(FACE6.ids[i]?.preset)return FACE6.ids[i].preset;
  const tag=FACE6.ids[i]?.e;
  if(!tag)return '';
  if(/ White$/.test(tag))return 'white';
  if(/ Black$/.test(tag))return 'black';
  if(PORTRAIT_TAN.has(i))return 'brown';
  if(/^(Korean|Japanese|Taiwanese|Australian Asian)$/.test(tag))return 'asian';
  return '';
}
const portraitPresetPools=new Map();
function portraitPresetPool(race){
  if(!portraitPresetPools.has(race)){
    const pool=FACE6.ids.map((x,i)=>i).filter(i=>!f6Out(i)&&portraitPreset(i)===race&&f6Look(i)<40); /* cafe 12-20: one art style (f6Out) */
    portraitPresetPools.set(race,pool);
  }
  return portraitPresetPools.get(race);
}
function portraitPresetChoices(p,race,legacy=G.f29?.pre29){
  const young=G.schoolFaces?.[p.amDep||p.id]!=null||p.amSim||p.amDep||G.amU?.L?.[p.id]||G.fam?.[p.id]||G.arch?.[p.id]?.portraitYouth;
  return portraitPresetPool(race).filter(i=>(!young||f6Look(i)<=26)&&(!legacy||i<PORTRAIT29_OFFSETS.p));
}
function portraitPresetSlot(p){
  if(!p.race)return null;
  const race=cRaceKey(p.race);
  if(!race||portraitPicked(p))return null;
  const chosen=G.f29?.profiles?.[p.id]?.[race];
  if(chosen&&portraitPreset(chosen[0])===race&&!f6Out(chosen[0]))return chosen[0];
  const current=G.f6?.[p.id],school=G.schoolFaces?.[p.amDep||p.id]!=null;
  // Keep the original domestic and school assignments for the default set.
  if(race==='asian'&&!p.foreign&&(school||p.prospect||p.amSim||p.amDep||G.fam?.[p.id]||G.players?.[p.id]&&current==null))return null;
  if(current!=null&&portraitPreset(current)===race&&!f6Out(current))return current;
  const pool=portraitPresetChoices(p,race);
  // No age, league, contract or team in the seed. Resetting the setting
  // simply uncovers the previous assignment, even after a save reload.
  return pool[rngHash('portrait-preset',p.id,race)%pool.length]??null;
}
function portraitProVariation(p,c){
  if(portraitPicked(p))return 0;
  const profile=G.f29?.profiles?.[p.id]?.[p.race];
  if(profile&&profile[0]===c)return profile[1];
  return G.f6?.[p.id]===c?G.f29?.proLooks?.[p.id]||0:0;
}
// Reserve on a successful edit only. Opening a profile, viewing an opponent
// and replaying a match must not change anybody's face. Keep a previous
// choice per setting so toggling back restores the exact same appearance.
function portraitReservePreset(p,remember=false){
  const state=G.f29,race=cRaceKey(p.race);
  if(!state||!race||state.profiles?.[p.id]?.[race])return;
  const preferred=portraitPresetSlot(p);
  if(preferred==null||G.f6?.[p.id]===preferred)return;
  const profiles=state.profiles??={},record=profiles[p.id]??={};
  if(remember){
    record[race]=[preferred,portraitProVariation(p,preferred)];
    return;
  }
  const pool=portraitPresetChoices(p,race,false),held=new Map(),team=new Set();
  for(const q of Object.values(G.players||{})){
    if(q.id===p.id||q.team==null&&p.team!=null)continue;
    const c=portraitPresetSlot(q)??G.f6?.[q.id];
    if(c==null||portraitPreset(c)!==race)continue;
    if(!held.has(c))held.set(c,new Set());
    held.get(c).add(portraitProVariation(q,c));
    if(q.team===p.team)team.add(c);
  }
  let best=Infinity,slot=preferred;
  const start=pool.indexOf(preferred);
  for(let i=0;i<pool.length;i++){
    const c=pool[(start+i)%pool.length];
    const staff=p.team!=null&&G.f6s?.[p.team+':'+c];
    const score=(staff?1000000:0)+(team.has(c)?100000:0)+(portraitLookalike('p',c,team)?10000:0)+
      (held.get(c)?.size||0)*100+Math.abs(f6Look(c)-f6Tgt(p.age));
    if(score<best){best=score;slot=c;}
  }
  record[race]=[slot,portraitVariation(held.get(slot),p.id)];
}
function portraitProAddress(tid,c){
  if(typeof tid!=='number')return {s:'p',t:TEAM_DEF.length,c,u:tid??'free'};
  const t=f6T(tid)??tid;
  const away=c<100&&kitAway(tid)&&!expPhotoKit(tid)&&FACE6.away?.[t];
  const a={s:'p',t,c},v=away?'a':expPhotoVersion(tid);
  if(v)a.v=v;
  const r=faceCapHex(tid),l=clubLogoTag(tid);
  if(r)a.r=r;
  if(l)a.l=l;
  if(t!==tid&&expKit(tid))a.u=tid;
  return a;
}
function portraitAmAddress(p,c,key){
  const t=amVar(p);
  if(!t)return null;
  const a={s:'am',t,c};
  if(amPhotoKit(t))a.v=FACE21.photo.v+expPhotoVersion(p.team);
  if(typeof key==='number'){
    const r=faceCapHex(key),l=clubLogoTag(key);
    if(r)a.r=r;
    if(l)a.l=l;
    if(t!==photoTeamKey(key)&&p.u!=null)a.u=key;
  }else if(key)a.u=key;
  return a;
}
function portraitSavedSchool(p,key){
  const c=G.schoolFaces?.[schoolPortraitKey(p)];
  if(c==null)return null;
  if(!schoolPortraitSlotOK(c,schoolPortraitConfig().offset+AM_FACES.length))return null;
  return {s:'hsPortrait',c,t:p.school,u:key??'free'};
}
function portraitPlayerAddress(p,readOnly=!!p?.portraitReadOnly){
  if(!G||G.f6off||!p||p.id==null||p.persona||typeof FACE6==='undefined')return null;
  const key=portraitAffiliation(p),domestic=typeof key==='number';
  if(domestic&&key!==p.team)p={...p,team:key};
  const pick=portraitPicked(p),saved=G.f6?.[p.id],am=G.fam?.[p.id]??G.fam?.[p.amDep],slot=portraitPresetSlot(p);
  if(slot!=null){
    const a=portraitProAddress(key,slot),shape=portraitProVariation(p,slot);
    if(shape)a.shape=shape;
    return a;
  }
  if(pick&&saved!=null&&G.f6u?.[p.id]){
    if(domestic&&!readOnly)face6Idx(p);
    return portraitProAddress(key,saved);
  }
  if(pick&&am?.k==='21'&&FACE21.ids[am.c])return portraitAmAddress(p,am.c,key);
  const foreign=!p.foreign&&typeof ovsKrNat==='function'&&ovsKrNat(p.nat)?null:G.f17?.[p.id],origin=p.portraitOrigin||p.arch?.portraitOrigin; /* cafe 12-18: a Korean national never takes a foreign-pool face */
  if(foreign!=null||p.foreign&&((p.team==null||origin)&&saved==null||face17SignedDefault(p))){
    const c=readOnly||origin?foreign??face17Choice(origin?{...p,...origin}:p):face17Idx(p);
    if(c!=null){
      const a=face17Address(p,c);
      if(!pick&&G.f29?.looks?.[p.id]&&G.f29.book[p.id]===c)a.shape=G.f29.looks[p.id];
      return !domestic&&key?{...a,t:key}:a;
    }
  }
  if(!p.foreign&&!pick){
    const s=(!readOnly&&!p.college&&schoolPortraitAddress(p))||portraitSavedSchool(p,key);
    if(s){
      const shape=G.schoolLooks?.[schoolPortraitKey(p)];
      if(shape)s.shape=shape;
      if(!domestic&&key!=='sch:'+s.t)s.u=key??'free';
      return s;
    }
    if(amFaceOn(p)||am){
      const x=readOnly?am:amIdx(p);
      if(x?.k==='21'&&FACE21.ids[x.c]){
        const a=portraitAmAddress(p,x.c,key);
        if(a&&x.shape)a.shape=x.shape;
        return a;
      }
    }
  }
  if(!domestic&&!key&&!readOnly)return null;
  const c=readOnly||!domestic?saved:face6Idx(p);
  if(c==null)return null;
  const a=portraitProAddress(key,c);
  if(!pick&&G.f29?.proLooks?.[p.id])a.shape=G.f29.proLooks[p.id];
  return a;
}
function portraitUploaded(p){
  if(!p)return null;
  const key=cimgKey(p),id=p.pid??p.id;
  return p.img||key&&patchImage(key)||id!=null&&patchImage(patchPhotoPath(id))||G.cimg?.[key]||null;
}
function portraitOverseas(e,big){
  const id=e.i,a=portraitAbroad(id);
  let p=G.players[id]||a?.fr;
  if(!p&&a?.pj)try{p=JSON.parse(a.pj);}catch(err){}
  if(!p)p=G.arch?.[id];
  const image=portraitUploaded(p?{...p,id}:{id});
  if(image)return image;
  const live=G.players[id],tid=live?.team;
  // A market card can carry the last line's club in e.c even between jobs.
  const key=tid??portraitOverseasKey(a)??(live?.foreign?portraitMarketClub(live):portraitOverseasKey(e));
  if(G.f6off){
    const source={...p,id,team:tid,u:key,portraitRecord:null,age:p?.age??e.a,nat:p?.nat??e.na,
      race:p?.race??e.race,foreign:p?.foreign??a?.foreign??(!a&&e.o!=='kr')};
    const src=faceSVG(source);
    return big?faceBust(src):src;
  }
  if(typeof FACE17==='undefined')return null;
  let address=portraitPlayerAddress({...p,id,race:p?.race??e.race,foreign:p?.foreign??a?.foreign,team:tid,u:key},true);
  if(!address){
    const c=ovPortraitChoice(e);
    if(c==null)return null;
    address=tid!=null?face17Address({team:tid},c):{s:'f17',c};
    if(typeof key==='string')address=ovPortraitKitAddress(a||e,address);
  }
  const picked=portraitPicked({id});
  if(!picked&&address.s==='f17'&&G.f29?.looks?.[id]&&G.f29.book[id]===address.c)address.shape=G.f29.looks[id];
  const age=picked?null:live?.age??e.a??p?.age;
  return faceCut(address,!!big,age)||big&&faceCut(address,false,age)||null;
}

/* Jobs move more often than IDs. Do not use the user's club or a candidate's
   last employer as an implicit current employer. Keep external views pure. */
function portraitCoachPost(o){
  if(o.u!=null)return {key:o.u,person:o};
  if(o.school){
    const coach=G.schools?.[o.school]?.coach;
    return {key:'sch:'+o.school,person:coach?.id===o.pid?coach:o};
  }
  const matches=x=>x&&x.id===o.pid,manager=o.persona==='mgr';
  function employed(t){
    if(manager)return matches(G.mgr?.[t])?G.mgr[t]:null;
    return Object.values(G.coach?.[t]||{}).find(matches)
      ||(t===G.user?G.coachX:G.orgT?.[t]?.coachX)?.find(matches);
  }
  if(o.team!=null){
    const person=employed(o.team);
    if(person)return {key:o.team,person};
  }
  for(const club of G.teams||[]){
    const person=employed(club.id);
    if(person)return {key:club.id,person};
  }
  const candidate=(manager?G.mmarket:G.cmarket)?.find(matches);
  if(candidate){
    const n=candidate.hs,head=n&&G.schools?.[n]?.coach;
    // A market listing has a contract ID even before a club hires the
    // school coach. Carry the same school ID that the signing will keep.
    if(head&&!candidate.schPro&&head.id===schPerson(candidate)){
      return {key:'sch:'+n,person:{...head,hsCoach:head.id}};
    }
    return {key:'free',person:candidate};
  }
  if(manager){
    const m=Object.values(G.ipMy||{}).find(x=>matches(x.m))?.m;
    if(m)return {key:m.inner?.tid??'free',person:m};
  }
  return {key:o.team??'free',person:o};
}
function portraitCoachId(o,person){
  return person.inner?.coach??person.cid??person.cp??person.hsCoach??(/^(ch)/.test(o.pid)&&person.hs?String(o.pid).slice(1):o.pid);
}
function portraitCoachSlot(age,seed,female,role,legacy=G.f29?.pre29){
  const pool=female?F8L('staff',true):legacy?FACE7.coach.ids.slice(0,PORTRAIT29_OFFSETS.f7c):FACE7.coach.ids;
  // A school post can later have only its original coach ID left. A broad
  // stable pool keeps that person recognizable across both appointments.
  const candidates=role?pool.filter((_,i)=>i%3===OVS_STF_R.indexOf(role)):pool;
  const near=age==null?candidates:candidates.filter(x=>Math.abs(x.a-age)<=6);
  const choices=near.length?near:candidates;
  return choices[rngHash('coach-portrait',seed)%choices.length]?.c;
}
function portraitFormerId(o,person,alias){
  return o.fid??G.obFace?.[o.pid]??G.obFace?.[alias]??(person.ob&&(G.ob||[]).find(x=>x.id===person.ob)?.fid);
}
function portraitFormerPlayer(o,person,key,alias){
  const fid=portraitFormerId(o,person,alias);
  if(fid==null||!/^\d+$/.test(String(fid)))return null;
  const p=G.players[fid]||G.arch?.[fid]||{};
  const img=portraitUploaded({...p,id:fid});
  if(img)return img;
  const domestic=typeof key==='number';
  const a=portraitPlayerAddress({...p,id:fid,team:domestic?key:null,u:key},true);
  if(!a)return null;
  const reserve=domestic?key:['staff','gm','agent'].includes(o.persona)?o.team:null;
  if(!o.portraitReadOnly&&typeof reserve==='number'&&a.s==='p'&&a.c===G.f6?.[fid]){
    // Keep the existing retired-player cooldown while they are on staff.
    const S=G.f6s=G.f6s||{},mk=o.persona+':'+o.pid,hold=reserve+':'+a.c;
    for(const k in S)if(S[k]===mk&&k!==hold)delete S[k];
    S[hold]=mk;(G.f6sY=G.f6sY||{})[hold]=G.year;
    if(G.f6cd)delete G.f6cd[hold];
  }
  return faceCut(a,false,portraitPicked({id:fid})?null:o.age??person.age??p.age);
}
function portraitCoachSrc(o){
  if(!G||G.f6off||o.pid==null)return null;
  const {key,person}=portraitCoachPost(o),alias=portraitCoachId(o,person);
  if(alias!==o.pid){
    const image=portraitUploaded({persona:'coach',pid:alias});
    if(image)return image;
  }
  const edits=G.patchEdits?.staff;
  const preset=o.patchFace??edits?.[o.pid]?.values?.face??person.patchFace??edits?.[alias]?.values?.face;
  if(preset!=null)return faceCut({s:'f8',c:preset,u:key});
  const school=String(key).startsWith('sch:');
  if(school||person.hs){
    const n=school?key.slice(4):person.hs;
    const old=portraitUploaded({persona:'staff',pid:'hsc:'+n+':'+person.name});
    if(old)return old;
  }
  const former=portraitFormerPlayer(o,person,key,alias);
  if(former)return former;
  const domestic=typeof key==='number',team=domestic?key:null;
  const roleKey=o.persona+':'+o.pid,previousKey=alias!==o.pid&&G.f7?.['coach:'+alias]!=null?'coach:'+alias:roleKey;
  const existing=G.f7?.[previousKey];
  const woman=!!(o.female||person.female||person.f===true||existing>=196&&existing<208&&!G.fieldPhotoMen?.[previousKey]);
  const age=person.age??o.age;
  let slot=existing;
  if(o.international){
    if(o.worldSlot!=null)return faceCut({s:'worldStaff',u:key,c:o.worldSlot},false,age);
    slot=o.slot;
  }else if(slot==null&&(school||person.hsCoach||person.cp)){
    slot=(!woman?G.f29?.schoolBench?.[alias]:null)??portraitCoachSlot(null,alias,woman);
  }else if(!school&&(!o.portraitReadOnly||o.previewFace&&existing==null)&&(existing==null||alias===o.pid)){
    const coach=alias===o.pid?o:{...o,pid:alias,persona:'coach'};
    slot=face7Idx({...coach,team,female:woman})?.c??slot;
  }
  if(slot==null)return null;
  // A later promotion refers to the pro contract ID, not the school pool ID.
  const sourceKey=alias!==o.pid&&G.f7?.['coach:'+alias]===slot?'coach:'+alias:previousKey;
  if(domestic&&!o.portraitReadOnly&&alias!==o.pid){
    (G.f7??={})[roleKey]=slot;
    rememberCoachSource(roleKey,slot,woman);
    const looks=G.f29?.coachLooks;
    if(looks?.[sourceKey])looks[roleKey]=looks[sourceKey];
  }
  if(woman)return faceCut({s:'f8',c:slot,u:key},false,age);
  const a=domestic?{s:'f7c',c:slot,t:key}:{s:'f7c',c:slot,t:TEAM_DEF.length,u:key};
  const shape=G.f29?.coachLooks?.[sourceKey];
  if(shape)a.shape=shape;
  return faceCut(a,false,age);
}
// Only the original three native posts have reserved slots in the save.
// Give the other staff and market candidates reproducible catalogue photos
// from their identity, including across a hire, renewal or GM change.
function portraitOfficePhoto(lg,r,pid,age){
  const asian=benchClubAsian(lg),mgr=r==='mgr';
  const list=asian?FACE7.coach.ids:WORLD_COACH_PHOTOS.ids.filter(p=>p.manager===mgr);
  const job=/^job-(\d+)-(\d+)$/.exec(pid);
  if(job){
    // Consecutive candidates from the same shortlist get distinct slots.
    // A club can see the list from either end when the market wraps.
    const count=OVL_C[lg].length+8,start=rngHash('coach-market-photo',job[1])%list.length;
    return list[(start+Math.floor(+job[2]*list.length/count))%list.length].c;
  }
  const roles=OVGM_ROLE_KEYS.filter(k=>!['mgr','pc','bc'].includes(k));
  const i=roles.indexOf(r);
  const pool=i<0?list:list.filter((_,n)=>n%roles.length===i);
  const near=pool.filter(p=>Math.abs(p.a-age)<=7),choices=near.length?near:pool;
  return choices[rngHash('coach-office-photo',pid)%choices.length].c;
}
function portraitForeignStaff(lg,c,r,x,f){
  lg=ovlKey(lg);
  const u=lg+':'+c,pid=f?'fob:'+f.i:/^(job|acting)-/.test(x.id)?x.id:nativeBenchId(lg,c,r,x.sy);
  const o={persona:r==='mgr'?'mgr':'coach',pid,name:x.n,age:x.a,u,international:true,fid:f?.p};
  const age=Number.isFinite(x.by)?(x.sy??G.year)-x.by:x.a-Math.max(0,G.year-x.sy);
  const extra=ovgmLeague(lg)&&(!['mgr','pc','bc'].includes(r)||/^(job|acting)-/.test(pid));
  const slot=G.f29?.bench?.slots[pid]??(extra?portraitOfficePhoto(lg,r,pid,age):originalBenchPhoto(lg,c,r,pid,age));
  if(benchClubAsian(lg))o.slot=slot;
  else o.worldSlot=slot;
  return o;
}
function portraitDrawnCoach(o){
  if(!G)return o;
  const {key,person}=portraitCoachPost(o),alias=portraitCoachId(o,person);
  const fid=portraitFormerId(o,person,alias),p=fid!=null&&(G.players?.[fid]||G.arch?.[fid]);
  return {...o,pid:alias,team:typeof key==='number'?key:null,u:key,portraitSeed:fid,
    race:p?.race??o.race,female:o.female??person.female??(person.f===true)};
}
function portraitDrawnKit(o){
  if(!o||o==='sec'||!G)return null;
  if(o.persona&&o.persona!=='mgr'&&o.persona!=='coach')return null;
  return kitClothView(kitForKey(o.persona?portraitCoachPost(o).key:portraitAffiliation(o)));
}
