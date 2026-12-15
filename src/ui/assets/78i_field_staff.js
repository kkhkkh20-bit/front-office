/* A local appointment abroad lasts for the era returned by ovsNative.
   Record only its photo number. An alumni appointment can temporarily
   hide that person, so reserve the incumbent's photo until the era ends. */
const benchClubAsian=lg=>lg==='NPB'||lg==='CPBL';
function nativeBenchId(lg,c,r,year){return 'ovs:'+lg+':'+c+':'+r+':'+year;}
function originalBenchPhoto(lg,c,r,pid,age,legacy){
  if(benchClubAsian(lg))return portraitCoachSlot(age,pid,false,r,legacy);
  const parity=(c+(r==='pc'?1:0))%2,seed=rngHash('overseas-staff',pid);
  return r==='mgr'?seed%16:16+(seed%8)*2+parity;
}
function worldBenchPhotos(g,legacy=false){
  const year=g.year,prior=g.f29?.bench;
  if(!g.f29||prior?.year===year||!year||WORLD_BUILD)return;
  const slots={},history=prior?.history||{},pending=[];
  const local=new Set(),world=new Set();
  const managers=WORLD_COACH_PHOTOS.ids.filter(x=>x.manager);
  const coaches=WORLD_COACH_PHOTOS.ids.filter(x=>!x.manager);
  for(const lg of OVL_LGS)for(let c=0;c<OVL_C[lg].length;c++){
    const held=history[lg+':'+c]??={},asian=benchClubAsian(lg);
    const used=asian?local:world;
    for(const i in held)if(year-held[i]>=WORLD_FACE_REST)delete held[i];
    for(const r of ['mgr','pc','bc']){
      const post=ovsNative(lg,c,r,year),id=nativeBenchId(lg,c,r,post.sy);
      const base=post.a-(year-post.sy);
      const old=prior?.slots[id]??(legacy?originalBenchPhoto(lg,c,r,id,base,true):null);
      if(old!=null&&!used.has(old)){
        slots[id]=old;used.add(old);held[old]=year;
      }else pending.push({id,age:post.a,used,held,pool:asian?FACE7.coach.ids:r==='mgr'?managers:coaches});
    }
  }
  // Fill vacancies after reserving every incumbent. Prefer a new face in
  // this dugout even if the previous coach would be a closer age match.
  for(const {id,age,used,held,pool} of pending){
    const start=rngHash('world-coach',id)%pool.length;
    let best=Infinity,chosen;
    for(let i=0;i<pool.length;i++){
      const {c,a}=pool[(i+start)%pool.length];
      const rest=held[c]==null?0:WORLD_FACE_REST+held[c]-year;
      const close=used===local&&PORTRAIT_NEIGHBOURS.f7c.get(c)?.some(i=>held[i]===year);
      const score=(used.has(c)?100000:0)+(close?10000:0)+rest*1000+Math.abs(a-age);
      if(score<best){best=score;chosen=c;}
    }
    slots[id]=chosen;used.add(chosen);held[chosen]=year;
  }
  g.f29.bench={year,slots,history};
}

// Some school coaches later join the pro market with a different contract
// ID. Keep this number under the permanent identity used by both jobs.
function schoolBenchPhotos(g,legacy=false){
  if(!g?.f29||!g.schools||WORLD_BUILD||HSD_REPLAY)return;
  const slots=g.f29.schoolBench??={},used=new Set(),pending=[];
  for(const s of Object.values(g.schools)){
    const p=s.coach;
    if(!p||p.female||p.f===true)continue;
    const alias=portraitCoachId({pid:p.id},p);
    const old=g.f7?.['coach:'+alias]??slots[alias];
    if(old!=null){used.add(old);continue;}
    const previous=legacy?portraitCoachSlot(null,alias,false,null,true):null;
    if(previous!=null&&!used.has(previous)){used.add(previous);slots[alias]=previous;}
    else pending.push({alias,age:p.age||50});
  }
  const pool=FACE7.coach.ids;
  for(const {alias,age} of pending){
    const start=rngHash('school-coach',alias)%pool.length;
    let chosen,best=Infinity;
    for(let i=0;i<pool.length;i++){
      const {c,a}=pool[(i+start)%pool.length];
      const score=(used.has(c)?1000:0)+Math.abs(age-a);
      if(score<best){chosen=c;best=score;}
    }
    slots[alias]=chosen;used.add(chosen);
  }
}
