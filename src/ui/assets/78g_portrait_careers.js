/* A career keeps its original slot. Hold the slots of the current roster
   before considering new people, including when an old save is first opened.
   Dates record a release, never a count of views or an RNG draw. */
const OFFICE_REST_YEARS=5;
const officeFaceKey=id=>'staff:'+id;
let officeBook=null;
function officeFaceIndex(o){
  const m=G.f7??={},r=G.f7r??={},s=G.frt;
  const gm=String(G.gmP?.face||''),mine=gm.startsWith('p8:')?Number(gm.slice(3)):-1;
  const stamp=[G.user,G.year,s?.mon,s?.rev,mine].join('/');
  if(officeBook?.g!==G||officeBook.m!==m||officeBook.r!==r||officeBook.s!==s||
     officeBook.market!==s?.mkt||officeBook.stamp!==stamp){
    const staff=s?.t?frtAll():[],offers=s?.t?[...s.mkt,...frtObCands(G.user,true)]:[];
    const seen=new Set(),alive=new Set(),assigned=new Map(),pending=[];
    const released=G.frontReleased??={};
    const groups=[F8L('front',false),F8L('front',true)];
    function retain(p){
      const key=officeFaceKey(p.id),c=m[key];
      if(seen.has(key))return;
      seen.add(key);
      const f=!!p.female;
      if(c!=null&&c!==mine&&!alive.has(c)&&FACE8.ids[c]?.r==='front'&&!!FACE8.ids[c].f===f){
        assigned.set(key,c);alive.add(c);
        delete released[c];
      }else pending.push(p);
    }
    // Keep an incumbent when two old automatic assignments share a photo.
    // Alumni who have a real player portrait do not need a second slot.
    for(const p of [...staff,...offers]){
      if(p.ob!=null){
        const fid=frtObOf(p)?.fid;
        if(fid!=null&&(G.f6?.[fid]!=null||G.fam?.[fid]||G.schoolFaces?.[fid]!=null||G.f17?.[fid]!=null))continue;
      }
      retain(p);
    }
    for(const group of groups)for(const {c} of group){
      const k='8Lfront:'+c;
      if(r[k]!=null&&!alive.has(c)){released[c]=G.year;delete r[k];}
    }
    for(const [key,c] of assigned)r['8Lfront:'+c]=key;
    officeBook={g:G,m,r,s,market:s?.mkt,stamp,assigned,alive,groups,mine,released};
    // The order is independent of which department or sort the user opens.
    pending.sort((a,b)=>b.age-a.age||String(a.id).localeCompare(String(b.id),'en'));
    for(const person of pending)officeFaceAssign(officeBook,person.id,person.age,person.female);
  }
  return officeFaceAssign(officeBook,o.pid,o.age,o.female);
}
function officeFaceAssign(book,id,age,female){
  const {assigned,alive,groups,mine,m,r,released}=book,key=officeFaceKey(id);
  let c=assigned.get(key);
  if(c==null){
    const group=groups[+!!female],prev=m[key];
    // A returning employee takes their old photograph back when available.
    if(prev!=null&&prev!==mine&&!alive.has(prev)&&group.some(x=>x.c===prev))c=prev;
    else{
      let best=Infinity;
      for(const x of group){
        if(x.c===mine)continue;
        const left=released[x.c],rest=left==null?0:Math.max(0,OFFICE_REST_YEARS-(G.year-left));
        // Exhaustion: use the longest rested slot before sharing with anyone
        // still in the directory. Age is never allowed to defeat a hold.
        // Keep the usual assignments when possible. Use the extra sheet
        // before shortening the five-season break in a large league.
        const reserve=x.sheet==='staff-g'?1000:0;
        const score=(alive.has(x.c)?100000:rest*2000)+reserve+(portraitLookalike('f8',x.c,alive)?500:0)+Math.abs(x.a-(age||40))+
          rngHash('front-photo',id,x.c)/4294967296;
        if(score<best){c=x.c;best=score;}
      }
    }
    if(c==null)return null;
    m[key]=c;assigned.set(key,c);
    if(!alive.has(c))r['8Lfront:'+c]=key;
    alive.add(c);delete released[c];
  }
  return {k:'8',c,team:'L'};
}

// If each new person grabs the nearest age, the most common ages exhaust
// their photos while neighbouring ages go unused. Match the two ordered
// distributions. These suggestions are not saved or assigned until a
// portrait is actually requested, and never supersede a prior assignment.
const rosterPhotoPlans=new WeakMap();
function rosterPhotoPlan(){
  const previous=rosterPhotoPlans.get(G);
  if(previous?.year===G.year&&previous.teams===G.teams.length)return previous;
  const players=[],staff=[];
  const add=(list,id,age)=>list.push({id,age,order:rngHash('photo-person',id)});
  function field(p,job){
    if(!p||p.female||p.f===true||p.hsCoach||p.cp)return;
    // Only a real historical player has a numeric ID to inherit. The
    // opening world's generated veterans need their own coaching slots.
    if(p.ob!=null&&/^\d+$/.test(String(portraitFormerId({pid:p.id},p,p.id))))return;
    add(staff,job+':'+p.id,p.age||50);
  }
  for(const {id} of G.teams){
    for(const p of playersOf(id)){
      if(!p.foreign&&!G.fam?.[p.id]&&G.schoolFaces?.[p.amDep??p.id]==null)add(players,p.id,p.age||27);
    }
    field(G.mgr?.[id],'mgr');
    for(const c of Object.values(G.coach?.[id]||{}))field(c,'coach');
    for(const c of (id===G.user?G.coachX:G.orgT?.[id]?.coachX)||[])field(c,'coach');
  }
  const compare=(a,b)=>a.age-b.age||a.order-b.order;
  function match(list,slots,age){
    const choices=slots.map(c=>({id:c,age:age(c),order:rngHash('photo-slot',c)})).sort(compare);
    const plan=new Map();
    for(const [index,p] of list.sort(compare).entries()){
      const slot=choices[Math.floor((index+.5)*choices.length/list.length)];
      if(slot&&Math.abs(slot.age-p.age)<=6)plan.set(p.id,slot.id);
    }
    return plan;
  }
  const pro=match(players,face6Pool({}).filter(c=>f6Look(c)<40),f6Look);
  const coach=match(staff,FACE7.coach.ids.map(x=>x.c),c=>FACE7.coach.ids[c].a);
  const plan={year:G.year,teams:G.teams.length,pro,coach};
  rosterPhotoPlans.set(G,plan);
  return plan;
}

// Older saves used 196..207 exclusively for female staff from FACE8.
// Only the new coach collection can now share one of those numbers.
function rememberCoachSource(key,c,woman){
  if(!woman&&c>=196&&c<208)(G.fieldPhotoMen??={})[key]=1;
  else if(G.fieldPhotoMen)delete G.fieldPhotoMen[key];
}
function fieldPhotoChoice(o,pool,scope){
  const read=!!o.portraitReadOnly;
  const m=G.f7||{},r=read?{...G.f7r}:G.f7r,used=new Set(),offers=new Set(),totals=new Uint16Array(pool.length);
  const variants=new Map();
  const released=read?{...G.fieldPhotoReleased}:(G.fieldPhotoReleased??={});
  const age=o.age||50;
  const identity=o.persona+':'+o.pid,preferred=rosterPhotoPlan().coach.get(identity);
  function reserve(person,job,tid){
    if(!person||person.female||person.f===true)return;
    const id=person.id,key=job+':'+id,alias=portraitCoachId({pid:id},person);
    const held=m['coach:'+alias]!=null?'coach:'+alias:key,c=m[held];
    if(c==null||!FACE7.coach.ids[c]||(c>=196&&c<208&&!G.fieldPhotoMen?.[held]))return;
    if(!variants.has(c))variants.set(c,new Set());
    variants.get(c).add(G.f29?.coachLooks?.[held]||0);
    totals[c]++;
    if(tid==null)offers.add(c);
    else if(tid===(o.team??G.user))used.add(c);
  }
  for(const {id} of G.teams){
    reserve(G.mgr?.[id],'mgr',id);
    for(const p of Object.values(G.coach?.[id]||{}))reserve(p,'coach',id);
    const extra=id===G.user?G.coachX:G.orgT?.[id]?.coachX;
    for(const p of extra||[])reserve(p,'coach',id);
  }
  for(const p of G.mmarket||[])reserve(p,'mgr',null);
  for(const p of G.cmarket||[])reserve(p,'coach',null);
  let best=Infinity,chosen;
  for(const {c,a} of pool){
    const k=scope+':'+c,active=o.team==null?offers.has(c):used.has(c);
    if(active)delete released[k];
    else if(r[k]!=null){released[k]=G.year;delete r[k];}
    const rest=released[k]==null?0:Math.max(0,5-(G.year-released[k]));
    const visible=o.team==null?used.has(c):o.team===G.user&&offers.has(c);
    const delta=Math.abs(a-age);
    const similar=portraitLookalike('f7c',c,used)||((o.team==null||o.team===G.user)&&portraitLookalike('f7c',c,offers));
    const score=(active?1000000:0)+(visible?100000:0)+(similar?10000:0)+rest*1000+
      Math.floor(delta/8)*50+totals[c]*16+delta-(c===preferred?9:0)+rngHash('coach-photo',o.pid,c)/4294967296;
    if(score<best){best=score;chosen=c;}
  }
  if(chosen!=null)delete released[scope+':'+chosen];
  if(!read&&chosen!=null&&G.f29){
    // A manager or coach may be out of both the market and a club for
    // several winters. Keep their features available when they return.
    // If all 33 variations have been seen, protect current jobs and offers.
    const live=variants.get(chosen),held=new Set(live);
    for(const key in m){
      if(m[key]!==chosen||key===identity||!(key.startsWith('mgr:')||key.startsWith('coach:')))continue;
      if(chosen>=196&&chosen<208&&!G.fieldPhotoMen?.[key])continue;
      held.add(G.f29.coachLooks?.[key]||0);
    }
    const shape=portraitVariation(held.size<PORTRAIT_LOOK_COUNT?held:live,identity);
    if(shape)(G.f29.coachLooks??={})[identity]=shape;
    else if(G.f29.coachLooks)delete G.f29.coachLooks[identity];
  }
  return chosen;
}

// Several schools share the same limited catalogue. Neighbours may later
// enter the same university or sign with the same club. Give them different
// facial proportions at their first appearance, never on the day they meet.
// 0 is always the original. Higher values select five independent features.
const PORTRAIT_LOOK_COUNT=1+(1<<5);
function portraitVariation(taken,id){
  if(!taken?.size||!taken.has(0))return 0;
  const start=rngHash('portrait-variation',id)%32;
  let best=-1,choice=0;
  for(let k=0;k<32;k++){
    const v=1+(start+k)%32;
    if(taken.has(v))continue;
    let distance=6;
    for(const existing of taken)if(existing){
      let mask=(existing-1)^(v-1),n=0;
      while(mask){n++;mask&=mask-1;}
      distance=Math.min(distance,n);
    }
    if(distance>best){best=distance;choice=v;}
  }
  return choice;
}
function rememberProLook(id,slot){
  if(!G.f29)return;
  const looks=G.f29.proLooks;
  if(looks)delete looks[id];
  // Someone between jobs has no club reservation but may sign tomorrow.
  // Travellers, unsigned players and alumni can all meet a newcomer later.
  const used=new Set(),live=new Set(),self=String(id);
  for(const key in G.f6){
    if(G.f6[key]!==slot||key===self)continue;
    const v=G.f6u?.[key]?0:looks?.[key]||0;
    used.add(v);
    if(G.players[key]||portraitAbroad(key))live.add(v);
  }
  for(const [key,choices] of Object.entries(G.f29.profiles||{}))if(key!==self){
    for(const [c,v] of Object.values(choices))if(c===slot){
      used.add(v);
      if(G.players[key])live.add(v);
    }
  }
  const shape=portraitVariation(used.size<PORTRAIT_LOOK_COUNT?used:live,id);
  if(shape)(G.f29.proLooks??={})[id]=shape;
}
function schoolPhotoVariants(rosters,slots,size){
  const variants=G.schoolLooks??={},used=new Map(),full=new Uint8Array(size);
  function group(slot){
    if(!used.has(slot))used.set(slot,new Set());
    return used.get(slot);
  }
  function reserve(slot,shape){
    if(group(slot).add(shape).size>=PORTRAIT_LOOK_COUNT)full[slot]=1;
  }
  function keep(p){
    const id=schoolPortraitKey(p),slot=slots[id];
    if(slot!=null)reserve(slot,variants[id]||0);
  }
  for(const {B,P} of Object.values(rosters))for(const u of [...B,...P])keep(u.src);
  for(const p of Object.values(G.players||{}))keep(p);
  for(const p of Object.values(G.hs4?.campus||{}))keep(p);
  for(const p of G.abroad||[])if(p&&!p.back&&p.end==null){
    keep(p.fr?.amDep&&slots[p.fr.amDep]!=null?p.fr:p);
  }
  function assign(id,slot){
    const shape=portraitVariation(group(slot),id);
    reserve(slot,shape);
    if(shape)variants[id]=shape;
    else delete variants[id];
  }
  return {full,assign};
}

/* Ordinary reserve players have a string ID until their draft season. The
   same student can then be addressed by that ID or by the new numeric one.
   Build the whole class first so the order of opening cards has no effect. */
const COLLEGE_REST_YEARS=4;
let collegeBook=null;
function collegeFaceBook(p){
  if(!p.college||!amFaceOn(p)||typeof amRosters!=='function'||!G.amU||G.amU.yr==null)return;
  const m=G.fam??={},year=G.year;
  if(collegeBook?.g===G&&collegeBook.m===m&&collegeBook.year===year&&collegeBook.draft===G.draftClass&&
      collegeBook.count===G.draftClass?.length&&collegeBook.rosters===_amRos)return;
  const teams=amRosters(year),totals=new Uint16Array(FACE21.ids.length);
  const history=G.collegePhotoYears??={},pending=[],variants=FACE21.ids.map(()=>new Set());
  // A graduate's college portrait stays reserved between contracts and
  // while playing abroad, including when the former club is no longer set.
  function reserve(q){
    const x=m[q.id]??m[q.amDep];
    if(x?.k==='21')variants[x.c]?.add(x.shape||0);
  }
  for(const q of Object.values(G.players||{}))reserve(q);
  for(const q of G.abroad||[])if(q&&!q.back&&q.end==null)reserve(q.fr?.amDep&&m[q.fr.amDep]?q.fr:q);
  for(const n of Object.keys(teams).sort()){
    const {lvl,B,P}=teams[n];
    if(lvl!=='col')continue;
    const held=history[n]??={},used=new Set();
    for(const c of Object.keys(held))if(year-held[c]>=COLLEGE_REST_YEARS)delete held[c];
    const people=new Map();
    for(const u of [...B,...P]){
      const source=u.src,id=schoolPortraitKey(source);
      if(id!=null)people.set(id,source);
    }
    // Explicit user choices always win, even if the user intentionally
    // selected the same photograph for more than one person.
    const manual=q=>G.patchEdits?.players?.[q.id]?.values?.face!=null;
    const order=[...people.keys()].sort().sort((a,b)=>+manual(people.get(b))-(+manual(people.get(a))));
    for(const id of order){
      const q=people.get(id),slot=m[q.id]??m[id],picked=manual(q);
      if(!picked&&G.schoolFaces?.[id]!=null)continue;
      if(slot?.k==='21'&&FACE21.ids[slot.c]&&(picked||!AM_PORTRAIT_AGE_EXCLUDED.has(slot.c)&&!used.has(slot.c))){
        m[q.id]=m[id]=slot;totals[slot.c]++;held[slot.c]=year;used.add(slot.c);
        variants[slot.c].add(slot.shape||0);
      }else pending.push({id,q,used,held});
    }
  }
  const eligible=FACE21.ids.map((_,c)=>c).filter(c=>!AM_PORTRAIT_AGE_EXCLUDED.has(c));
  for(const {id,q,used,held} of pending){
    const start=rngHash('campus-face',id)%eligible.length;
    let best=Infinity,c;
    for(let i=0;i<eligible.length;i++){
      const j=eligible[(start+i)%eligible.length];
      const score=(variants[j].size>=PORTRAIT_LOOK_COUNT?1000000:0)+(used.has(j)?100000:0)+
        (portraitLookalike('am',j,used)?10000:0)+
        (held[j]==null?0:1000*(held[j]+COLLEGE_REST_YEARS-year))+
        totals[j]*10+Math.abs(FACE21.ids[j].a-(q.age||21));
      if(score<best){c=j;best=score;}
    }
    if(c==null)continue;
    const shape=portraitVariation(variants[c],id);
    variants[c].add(shape);
    m[q.id]=m[id]={k:'21',c,...(shape?{shape}:{})};used.add(c);totals[c]++;held[c]=year;
  }
  collegeBook={g:G,m,year,draft:G.draftClass,count:G.draftClass?.length,rosters:_amRos};
}

/* Foreign player cards are read-only, including the compact overseas lists.
   Reserve at load, import and roster-generation boundaries, never from a
   click on a public card. The old hand-picked f17 map stays authoritative. */
const WORLD_FACE_REST=5;
// A spotlight player can move to any club. Local depth players normally
// move between a club and its affiliate. Reserve a separate part of each
// national catalogue for those local rosters, with room for both clubs.
// These are preferences. Keep the full pool as a fallback in small saves.
const WORLD_LOCAL_SLOTS={US:96,JP:33,TW:38,DO:40,VE:29,MX:39,AU:15};
function worldFacePool(row){
  const pool=face17CatalogPool(row);
  const count=WORLD_LOCAL_SLOTS[FACE17.ids[pool[0]]?.n];
  if(!count||pool.length<=count)return {pool};
  const sorted=pool.map(c=>[c,rngHash('world-depth',c)]).sort((a,b)=>a[1]-b[1]);
  return {pool,depth:new Set(sorted.slice(0,count).map(x=>x[0]))};
}
// Weekly scouts and short-term replacements can enter after the yearly
// overseas allocations. Check all current employers before assigning their
// photos. A preview uses the same choice without changing the save. Never
// reserve during newForeign itself: the world builder reuses temporary IDs.
function worldMarketPhoto(g,p,commit=false){
  const state=g.f29,id=p.id,prior=g.f17?.[id]??state?.book?.[id];
  if(prior!=null&&FACE17.ids[prior])return prior;
  const base=face17CatalogChoice(p);
  if(base==null||state?.v!==1||!g.players?.[id]||g.f6?.[id]!=null||g.fam?.[id]||WORLD_BUILD)return base;
  const taken=new Set(),active=new Set();
  for(const q of Object.values(g.players)){
    if(!q.foreign||q.id===id||q.retY!=null||q.retired)continue;
    const c=g.f17?.[q.id]??state.book[q.id];
    if(c==null)continue;
    taken.add(c);
    if(q.team!=null)active.add(c);
  }
  let c=base;
  if(taken.has(c)){
    const pool=face17CatalogPool(p),start=pool.indexOf(c);
    const order=pool.slice(start).concat(pool.slice(0,start));
    c=order.find(slot=>!taken.has(slot))??order.find(slot=>!active.has(slot))??base;
  }
  if(commit){
    const used=new Set();
    for(const key in state.book)if(state.book[key]===c)used.add(state.looks?.[key]||0);
    if(taken.has(c))used.add(0);
    const shape=portraitVariation(used,id);
    state.book[id]=c;
    if(shape)(state.looks??={})[id]=shape;
  }
  return c;
}
// Long-running saves may already have several people using a single stock
// image. Keep the slot, leaving the first person and all user choices alone.
// Apply a distinction once, before the first card is requested. Visit only
// stored records here. Loading must not generate a new class or a new job.
function legacyPortraitDetails(g){
  const groups=new Map(),state=g.f29;
  function add(family,c,id,locked,write){
    const key=family+'/'+c;
    if(!groups.has(key))groups.set(key,{used:new Set(),people:new Map()});
    const {used,people}=groups.get(key);
    if(locked)used.add(0);
    else people.set(String(id),write);
  }
  const manual=id=>g.f6u?.[id]||g.patchEdits?.players?.[id]?.values?.face!=null;
  const alumni=new Map();
  for(const p of Object.values(g.players||{})){
    if(p.amDep)alumni.set(p.amDep,p);
    const c=g.f6?.[p.id];
    if(c==null||p.retY!=null||p.retired||g.fam?.[p.id]||g.schoolFaces?.[p.amDep??p.id]!=null)continue;
    add('p',c,p.id,manual(p.id)||p.race,v=>(state.proLooks??={})[p.id]=v);
  }
  function field(p,role){
    // The background veterans in a new world have an OB link but no
    // historical player record. They use their stored coaching photo.
    if(!p||p.female||p.f===true)return;
    const alias=portraitCoachId({pid:p.id},p),other='coach:'+alias,key=role+':'+p.id;
    const source=alias!==p.id&&g.f7?.[other]!=null?other:key,c=g.f7?.[source];
    if(!Number.isInteger(c)||c<0||c>=PORTRAIT29_OFFSETS.f7c)return;
    const locked=p.patchFace!=null||g.patchEdits?.staff?.[p.id]?.values?.face!=null||
      g.patchEdits?.staff?.[alias]?.values?.face!=null;
    add('c',c,source,locked,v=>{
      (state.coachLooks??={})[source]=v;
      if(g.f7[key]===c)state.coachLooks[key]=v;
    });
  }
  for(const {id} of g.teams){
    field(g.mgr?.[id],'mgr');
    for(const c of Object.values(g.coach?.[id]||{}))field(c,'coach');
    for(const c of (id===g.user?g.coachX:g.orgT?.[id]?.coachX)||[])field(c,'coach');
  }
  for(const p of g.mmarket||[])field(p,'mgr');
  for(const p of g.cmarket||[])field(p,'coach');
  for(const [family,book] of [['hs',g.schoolFaces],['col',g.fam]]){
    for(const [id,x] of Object.entries(book||{})){
      const p=g.players?.[id]||alumni.get(id);
      if(!p&&!g.amU?.L?.[id]&&!(amFId(id)?.ey>=g.year-3))continue;
      const alias=p?.amDep??id,main=p?.id??id,hs=family==='hs';
      if(!hs&&(x?.k!=='21'||g.schoolFaces?.[alias]!=null))continue;
      if(hs?id!==String(alias)&&book[alias]!=null:id!==String(main)&&book[main])continue;
      add(family,hs?x:x.c,alias,manual(main)||p?.race,v=>{
        for(const k of new Set([main,alias])){
          if(hs&&book[k]===x)(g.schoolLooks??={})[k]=v;
          if(!hs&&book[k]?.c===x.c)book[k].shape=v;
        }
      });
    }
  }
  for(const {used,people} of groups.values())for(const [id,write] of people){
    const v=portraitVariation(used,id);
    if(v)write(v);
    used.add(v);
  }
}
function worldPhotoInit(g,fresh){
  if(!g?.teams||g.f29?.v===1)return;
  const f=g.f29={v:1,pre29:!fresh,book:{},clubs:{},released:{}};
  if(!fresh){
    legacyPortraitDetails(g);
    // Older careers used ID modulo the previous catalogue. Preserve even
    // implicit assignments of signed players, retirees and open candidates.
    const freeze=p=>{
      if(p?.id==null||!p.foreign||g.f6?.[p.id]!=null||g.f17?.[p.id]!=null||g.fam?.[p.id])return;
      if(p.team!=null&&!p.ovRecruit&&p.fjD==null)return;
      const c=face17CatalogChoice(p,PORTRAIT29_OFFSETS.f17);
      if(c!=null)f.book[p.id]=c;
    };
    for(const p of Object.values(g.players||{}))freeze(p);
    for(const p of Object.values(g.arch||{}))if(p?.portraitOrigin)freeze({...p,...p.portraitOrigin});
    for(const x of g.ovr?.A||[])freeze({id:x.i,nat:x.na,orig:x.o,foreign:true});
  }
  schoolBenchPhotos(g,!fresh);
  worldPhotoReserve(g,!fresh);
}
function worldPhotoReserve(g,legacy=false){
  const state=g?.f29;
  if(state?.v!==1||typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return;
  worldBenchPhotos(g,legacy);
  const {book,clubs,released}=state,year=g.year,rows=new Map(),active=new Map(),pending=[];
  const totals=new Uint16Array(FACE17.ids.length),pools=new Map();
  function add(id,lg,c,nat,orig,age,foreign,local=false){
    if(id==null||rows.has(id))return;
    const player=g.players?.[id];
    if(player?.team!=null||g.f6?.[id]!=null||g.fam?.[id]||g.schoolFaces?.[player?.amDep??id]!=null)return;
    const team=lg&&c!=null?lg+':'+c:'market';
    const paired=lg==='AAA'?'MLB':lg==='MLB'?'AAA':null;
    const affiliate=paired?paired+':'+c:null;
    rows.set(id,{id,team,nat,orig,age,affiliate,local,foreign:foreign||'용병'});
  }
  for(const list of [g.wps?.L,g.ovr?.L,g.ovp?.L])for(const e of list||[]){
    if(e.ret||e.out)continue;
    const lg=ovlKey(e.lg||e.l);
    add(e.i,lg,e.c,e.na,e.o,e.a,e.k?'아시아':null,list===g.ovr?.L&&!e.fromWps);
  }
  for(const a of g.abroad||[]){
    if(a.back||a.end!=null)continue;
    const p=g.players?.[a.id]||a.fr;
    add(a.id,ovlKey(a.lg),a.ci,p?.nat||a.nat||(!a.foreign?'대한민국':null),p?.orig||(!a.foreign?'kr':null),p?.age??a.age,p?.foreign);
  }
  for(const id of g.fmarket||[]){
    const p=g.players?.[id];
    if(p?.foreign)add(id,null,null,p.nat,p.orig,p.age,p.foreign);
  }
  const variants=new Map(),signed=new Set();
  // A player signed without opening the market has no f17 entry. Keep the
  // original ID-based slot for that person and reserve it for later arrivals.
  for(const p of Object.values(g.players||{})){
    if(!p.foreign||p.team==null||g.f6?.[p.id]!=null||g.fam?.[p.id])continue;
    const prior=g.f17?.[p.id]??book[p.id];
    if(prior==null&&p.fjD==null&&!p.ovRecruit)continue;
    const c=prior??face17CatalogChoice(p);
    if(c==null||!FACE17.ids[c])continue;
    if(!variants.has(c))variants.set(c,new Set());
    const used=variants.get(c);
    if(prior==null){
      book[p.id]=c;
      const shape=portraitVariation(used,p.id);
      if(shape)(state.looks??={})[p.id]=shape;
    }
    signed.add(c);used.add(state.looks?.[p.id]||0);
  }
  function claim(row,c,newcomer=false){
    active.get(row.team).add(c);totals[c]++;
    if(g.f17?.[row.id]==null)book[row.id]=c;
    if(!variants.has(c))variants.set(c,new Set());
    const set=variants.get(c);
    if(newcomer){
      const shape=portraitVariation(set,row.id);
      if(shape)(state.looks??={})[row.id]=shape;
    }
    set.add(state.looks?.[row.id]||0);
  }
  for(const row of rows.values()){
    if(!active.has(row.team))active.set(row.team,new Set());
    const c=g.f17?.[row.id]??book[row.id];
    if(c!=null&&FACE17.ids[c])claim(row,c);
    else pending.push(row);
  }
  // Locked choices follow the owner through a trade. New people wait for
  // everyone who already owns a slot, even if the roster order has changed.
  for(const team of Object.keys(clubs)){
    const held=released[team]??={};
    for(const c of clubs[team])if(!active.get(team)?.has(c))held[c]=year;
    for(const c of Object.keys(held))if(year-held[c]>=WORLD_FACE_REST)delete held[c];
  }
  const newcomers=[];
  for(const row of pending){
    const id=row.id;
    const key=[row.nat,row.orig,row.foreign].join('/');
    if(!pools.has(key))pools.set(key,worldFacePool(row));
    const {pool,depth}=pools.get(key);
    if(!pool.length)continue;
    const prev=legacy?face17CatalogChoice(row,PORTRAIT29_OFFSETS.f17):null;
    if(prev!=null&&!active.get(row.team).has(prev))claim(row,prev,true);
    else newcomers.push({row,pool,depth});
  }
  for(const {row,pool,depth} of newcomers){
    const used=active.get(row.team),sibling=active.get(row.affiliate),held=released[row.team];
    const start=rngHash('world-face',row.id)%pool.length;
    let best=Infinity,c;
    for(let i=0;i<pool.length;i++){
      const j=pool[(start+i)%pool.length],left=held?.[j];
      const rest=left==null?0:Math.max(0,WORLD_FACE_REST-(year-left));
      const score=(used.has(j)?1000000:0)+(sibling?.has(j)||row.team==='market'&&signed.has(j)?100000:0)+
        (depth&&depth.has(j)!==row.local?20000:0)+(!row.local&&totals[j]?30000:0)+rest*1000+totals[j]*12+
        Math.abs((FACE17.ids[j].a||26)-(row.age||26));
      if(score<best){c=j;best=score;}
    }
    if(c!=null)claim(row,c,true);
  }
  for(const team of Object.keys(clubs))if(!active.has(team))delete clubs[team];
  for(const [team,slots] of active){
    clubs[team]=Array.from(slots).sort((a,b)=>a-b);
    if(released[team])for(const c of slots)delete released[team][c];
    if(!Object.keys(released[team]||{}).length)delete released[team];
  }
  // The engine eventually drops unwatched supplemental and unsigned records.
  // Only discard those photos after the corresponding person is unreachable.
  const keep=new Set([...rows.keys()].map(String));
  for(const a of g.abroad||[])keep.add(String(a.id));
  for(const e of g.ovr?.A||[])keep.add(String(e.i));
  for(const o of g.ob||[])keep.add(String(o.fid));
  for(const o of g.fob||[])keep.add(String(o.p));
  for(const id of Object.keys(book))if(!keep.has(id)&&!g.players?.[id]&&!g.arch?.[id]){
    delete book[id];
    if(state.looks)delete state.looks[id];
  }
}
