/* Records are written only when a live draft ends. An absent year is an unknown legacy cohort. */
const HS4_PATH={pro:'프로',college:'대학',indie:'실업·독립리그',mil:'군 입대',retire:'은퇴',overseas:'해외 프로 직행'};
const HS4_ID_START=30000000, HS4_COL_YEARS=4, HS4_COL_ROSTER=44, HS4_COL_RECRUITS=4;
const hs4Rows=(name,y=G.year)=>G.hs4?.years[y]?.[name]||null;
const hs4SchoolLine=p=>p?.hs4School?`${p.hs4School} 출신 · ${p.school}`:'';

function hs4Form(isP,r){
  if(!r)return 0;
  if(isP)return clamp((4.5-r.er*27/Math.max(1,r.outs))*.12+(r.so*27/Math.max(1,r.outs)-7)*.035,-.5,.5)*Math.min(1,r.outs/60);
  return clamp((bRate(r).ops-.8)*1.7,-.5,.5)*Math.min(1,r.pa/75);
}
function hs4Connections(S,prestige){
  const c=S?.coach, contacts=new Set((c?.ch||[]).map(entry=>entry[3]));
  if(c?.ob&&c.from!=null)contacts.add(c.from);
  return (prestige-45)*.0015+((c?.rep??50)-50)*.001+(c?.alma ? .01 : 0)+Math.min(.03,contacts.size*.01);
}
/* Individual flags carry prior overuse. Season box totals also cover saves without outing flags. */
const hs4Work=(e,r)=>!!(e.P&&(e.hsWork||(r?.g>=3&&r.np>=r.g*90)));
function hs4Choose(e,r,links,tryout,y){
  if(tryout)return {path:'indie'};
  const skill=clamp((amOvr(!!e.P,e.r)*.62+e.pot*.38-24)/24,0,1);
  const form=hs4Form(e.P,r);
  const health=clamp(((e.inj??.18)-.22)*.42,0,.11)+(e.hs4Inj ? .06 : 0)+(hs4Work(e,r) ? .13 : 0);
  const merit=skill+form*.28-health*1.4;
  return withRng(rngHash('hs4-career',y,e.id),()=>{
    const roll=R();
    const college=clamp(.606+skill*.29+form*.16+links-health,.30,.88);
    const indie=clamp(.111+skill*.10+form*.035-health*.25,.05,Math.min(.19,.955-college));
    if(roll<college)return {path:'college',merit,priority:merit+links*1.6,varsity:merit>=.21,preference:R()};
    if(roll<college+indie)return {path:'indie'};
    if(roll<college+indie+Math.min(.073,1-college-indie))return {path:'mil'};
    return {path:'retire'};
  });
}
/* Each offer must fit all four projected squads. Preserve the five ordinary
   members per grade and reserve seats for incoming original league recruits. */
function hs4Vacancies(entries,programs,y,cap=HS4_COL_ROSTER){
  const reserve=Math.ceil(AM_NC()*amScale(true)/Math.max(1,programs.length))+1;
  const slots=new Map(programs.map(s=>[s.n,Array.from({length:HS4_COL_YEARS},(_,i)=>
    cap-HS4_COL_YEARS*(AM_FN.col[0]+AM_FN.col[1])-(i+1)*reserve)]));
  for(const e of entries){
    const free=e.c&&slots.get(e.s);
    if(!free)continue;
    for(let i=0;i<free.length;i++){ const gr=amGrade(e,y+i+1); if(gr>=1&&gr<=HS4_COL_YEARS)free[i]--; }
  }
  return new Map([...slots].map(([n,free])=>[n,clamp(Math.min(...free),0,HS4_COL_RECRUITS)]));
}
function hs4Program(offer,programs,slots){
  const {e,plan}=offer, invite=plan.varsity&&amInviteFor(e);
  // Varsity fit is an ordinal rank. Scale familiarity with the field so adding
  // universities does not dilute a visit. This cannot bypass merit or capacity.
  const familiarity=invite?Math.max(4,(programs.length-1)/3):0;
  const target=clamp(.30+plan.priority*.81+(plan.preference-.5)*.20,0,.99)*(programs.length-1);
  let best=null, bestValue=-Infinity;
  for(const [i,p] of programs.entries()){
    if(plan.varsity&&slots.get(p.n)<=0)continue;
    const fit=plan.varsity?i:-Math.abs(i-target);
    const prog=plan.varsity&&colProg(p.n);
    const value=fit+(p.area===e.a?2.5:0)+(invite?.h===p.n?familiarity:0)+(prog?((colPrestige(p.n)-55)/12+(amSupportOf(prog)?.grant?1.5:0)):0);
    if(value>bestValue){ best=p; bestValue=value; }
  }
  return best;
}
/* Future ordinary cohorts are sampled only when a year starts. If their realized
   size exceeds the forecast, the official list still stays within its limit. */
function hs4LimitRoster(T){
  let excess=T.B.length+T.P.length-HS4_COL_ROSTER;
  if(excess<=0)return;
  // Keep enough of each group to field a team even with a lopsided intake.
  const removable=(pool,kind)=>pool.length>(pool===T.B?9:4)?pool.findLastIndex(u=>u.kind===kind):-1;
  for(const kind of ['f','e','p']){
    while(excess>0){
      const pool=T.B.length>T.P.length?T.B:T.P, other=pool===T.B?T.P:T.B;
      const i=removable(pool,kind), j=i<0?removable(other,kind):-1;
      if(i>=0)pool.splice(i,1); else if(j>=0)other.splice(j,1); else break;
      excess--;
    }
  }
}
function hs4Entry(p){
  return {id:p.id,n:p.name,s:p.school,a:p.area,P:+p.isP,pos:p.pos,t:p.th,b:p.bt,v:p.velo,ht:p.ht,wt:p.wt,
    r:amSimR(p),pot:p.pot,inj:p.inj,hs4Inj:!!p.amInj,ty:p.amTy,hsWork:p.hsWork,hsChange:p.hsChange,fam:p.fam,spec:p.spec,hidT:p.hidT,...hs4Keep(p)};
}
/* review8 12-12: a high-school senior who enters college keeps his real high-school game rows (hsY, apart from the college rows in y) and every
   club's scouting record (amObs, obsBy, obsView, obsD, obsDT, obsDTid: the fields amMat reads back), so the returnee card shows both and the
   college observations keep adding to what the clubs saw in high school. Deep copies (the high-school player object is removed after the draft). */
const HS4_KEEP=['amObs','obsBy','obsView','obsD','obsDT','obsDTid','race','amFrom'];
function hs4Keep(p){ const o={}; const cp=v=>v==null||typeof v!=='object'?v:JSON.parse(JSON.stringify(v));
  if(Array.isArray(p.amY)&&p.amY.length)o.hsY=cp(p.amY); for(const k of HS4_KEEP)if(p[k]!=null)o[k]=cp(p[k]); return o; }
function hs4Filler(f,n,a){
  return {id:f.id,n:f.n,s:n,a:a.k,P:+f.isP,pos:f.pos,t:f.t,b:f.b,v:f.P0.v+(f.hsV||0),ht:f.ht,wt:f.wt,
    r:f.r,pot:amFPot(f,'hs').pot,inj:f.inj??f.P0.inj,hsWork:f.hsWork,hsChange:f.hsChange};
}
function hs4Finish(d,tryout){
  const y=d.y;
  if(WORLD_BUILD||HSD_REPLAY||y!==G.year||!amOn()||!G.amU||G.hs4?.years[y])return null;
  const H=G.hs4||(G.hs4={years:{},next:HS4_ID_START}), schools={}, paths=new Map();
  const groups=AREA.flatMap(a=>a.hs.map(n=>[n,a])), members=new Map(groups);
  const prestige=hsPrestigeAll(), picks=new Set(d.picks.filter(k=>k.pid>0).map(k=>k.pid));
  const U=amPipe().L, links=new Map(groups.map(([n])=>[n,hs4Connections(G.schools?.[n],prestige[n]??45)]));
  const programs=Object.values(amCols()).sort((a,b)=>a.lv-b.lv||a.n.localeCompare(b.n,'ko'));
  const slots=hs4Vacancies(Object.values(U),programs,y), offers=[], reports=[];
  function record(e,r,pro=false){
    const plan=pro?{path:'pro'}:hs4Choose(e,r,links.get(e.s),tryout.has(e.id),y);
    const row=[e.id,e.n,plan.path,null];
    (schools[e.s]||(schools[e.s]=[])).push(row);
    paths.set(e.id,plan.path);
    // Keep the original ID to link a recommended reserve before enrollment
    // gives that player a permanent college ID. No selection input is changed.
    hsrLinkSenior(reports,e.s,e.id,row,y);
    if(plan.path==='college')offers.push({e,plan,row});
  }
  for(const id of new Set(d.cls)){
    const p=G.players[id];
    if(!p)continue;
    if(p.hs4School&&picks.has(id)){
      const row=hs4Rows(p.hs4School,p.hs4Grad)?.find(r=>r[0]===id);
      if(row)row[4]=y;
    }
    if(p.college||p.foreign||p.ovsRet||!members.has(p.school)||(!p.prospect&&!picks.has(id)))continue;
    record(hs4Entry(p),p.amY?.find(r=>r.y===y&&!r.syn),picks.has(id));
  }
  for(const x of G.abroad||[]){
    if(x.y!==y||x.how!=='고교 직행')continue;
    let p;
    try{ p=JSON.parse(x.pj); }catch(e){ continue; }
    if(members.has(p?.school)){
      const row=[x.id,x.name,'overseas',x.club];
      (schools[p.school]||(schools[p.school]=[])).push(row);
      hsrLinkSenior(reports,p.school,x.id,row,y);
    }
  }
  for(const [n,a] of groups){
    const lv=G.schools?.[n]?.lv??G.amHsLv?.[n]?.lv??55;
    for(const f of amFill(n,y,'hs',lv))if(f.gr===3)record(hs4Filler(f,n,a),amFRow(n,f.ey,f.isP,f.i,y));
  }
  // Schools rank varsity applications by merit and connections before committing any seat.
  offers.sort((a,b)=>b.plan.priority-a.plan.priority||String(a.e.id).localeCompare(String(b.e.id),'ko'));
  for(const offer of offers){
    const {e,plan,row}=offer, school=hs4Program(offer,programs,slots);
    if(!school){
      const path=plan.preference<.25+plan.merit*.35?'indie':'retire';
      row[2]=path; paths.set(e.id,path);
      continue;
    }
    if(plan.varsity)slots.set(school.n,slots.get(school.n)-1);
    const id=typeof e.id==='number'?e.id:H.next++;
    // A reserve may have been photographed before receiving a permanent ID.
    const source=G.players[e.id]?.amDep??e.id;
    amCopySchoolPhoto(source,id);
    const entry={...e,id,s:school.n,a:school.area,c:1,gy:y+HS4_COL_YEARS,hs4School:e.s,hs4Grad:y,r:{...e.r},y:[],gp:[],spl:1};
    if(typeof e.id==='string'&&(plan.varsity||!WORLD_BUILD&&!WORLD_WINTER)){
      const original=amDepE(e.id,y);
      if(original){
        entry.hsY=original.y.map(r=>amRowObj(original,r));
        entry.amObs={...original.amObs};
        if(original.amFrom)entry.amFrom={...original.amFrom};
      }
    }
    if(plan.varsity){
      if(typeof e.id==='string')amFollowPromote(e.id,id);
      U[id]=entry;
      amInviteAdmission(e,entry);
    }
    else (H.campus||(H.campus={}))[id]=entry;
    row[0]=id; row[3]=school.n; row[5]=plan.varsity?'team':'campus';
  }
  H.years[y]=schools;
  hsrGraduate(reports,y);
  hsalArchive(H,y);
  _amRos=null; _hsPrC=null;
  amDraftRoutes(y);
  return paths;
}
function hs4GrowCollege(e,y,varsity=true){
  if(WORLD_BUILD||HSD_REPLAY||y<=e.hs4Grad||y>e.gy)return;
  withRng(rngHash('hs4-college-growth',y,e.id),()=>{
    const step=(clamp((e.pot-amOvr(!!e.P,e.r))/(e.gy-y+4),1,3.8)+N(0,.35))*(typeof colDevMul==='function'?colDevMul(e.s):1); /* college head coach teaching (91h) */
    for(const k in e.r)e.r[k]=Math.round(clamp(e.r[k]+step*(varsity?1:.44)+(varsity&&y>e.hs4Grad+1?amLocalGrow(e.s,y):0)+N(0,.35),2,80)*10)/10;
  });
}
function hs4DraftCandidates(y){
  if(WORLD_BUILD||HSD_REPLAY||!G.hs4)return [];
  const L=amPipe().L, out=Object.values(G.players).filter(p=>p.hs4Grad+HS4_COL_YEARS===y&&p.prospect&&p.team==null);
  const campus=G.hs4.campus||{};
  for(const e of [...Object.values(L),...Object.values(campus)]){
    if(!e.hs4School||e.gy!==y)continue;
    const academic=!!campus[e.id];
    const next=G.nextId;
    try{
      const p=withRng(rngHash('hs4-college-draft',y,e.id),()=>{
        const graduate=academic?{...e,r:{...e.r}}:e;
        if(academic)for(let year=e.hs4Grad+1;year<=y;year++)hs4GrowCollege(graduate,year,false);
        const p=amMat(graduate);
        if(academic)p.hs4Campus=1;
        p.hs4School=e.hs4School; p.hs4Grad=e.hs4Grad; if(e.hsY)p.hs4Y=JSON.parse(JSON.stringify(e.hsY)); /* review8 12-12: high-school rows apart from the college rows (amY) */
        if(p.isP)p.amVelo=veloOf(p)-ri(1,3); else p.amRun=(+runOf(p)+.04).toFixed(2);
        potShape(p);
        return p;
      });
      out.push(p); delete (academic?campus:L)[e.id];
    }finally{ G.nextId=next; }
  }
  if(out.length){
    _amRos=null;
    for(const tid of Object.keys(G.amFw||{}))amFollowFix(+tid,out);
  }
  return out;
}
function hs4CollegePrestige(){
  const out={};
  for(const [y,S] of Object.entries(G.hs4?.years||{})){
    const age=G.year-y;
    if(age<0||age>2)continue;
    for(const n in S)out[n]=(out[n]||0)+S[n].filter(r=>r[2]==='college').length*(age===0?1:.6);
  }
  return out;
}
