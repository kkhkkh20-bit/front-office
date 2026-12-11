/* Records are written only when a live draft ends. An absent year is an unknown legacy cohort. */
const HS4_PATH={pro:'프로',college:'대학',indie:'실업·독립리그',mil:'군 입대',retire:'은퇴',overseas:'해외 프로 직행'};
const HS4_ID_START=30000000, HS4_COL_YEARS=4;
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
  const form=hs4Form(e.P,r), work=hs4Work(e,r) ? .07 : 0;
  return withRng(rngHash('hs4-career',y,e.id),()=>{
    const local=areaDef(e.a)?.un||[], all=AREA.flatMap(a=>a.un), roll=R();
    const college=all.length?clamp(.065+skill*.34+form*.12+links-work,.02,.6):0;
    const indie=clamp(.10+skill*.27+form*.10+links*.5-work*.4,.04,Math.min(.43,.96-college));
    if(roll<college){
      const schools=local.length&&R()<.74?local:all;
      return {path:'college',school:pick(schools)};
    }
    if(roll<college+indie)return {path:'indie'};
    if(roll<college+indie+.46*(1-college-indie))return {path:'mil'};
    return {path:'retire'};
  });
}
function hs4Entry(p){
  return {id:p.id,n:p.name,s:p.school,a:p.area,P:+p.isP,pos:p.pos,t:p.th,b:p.bt,v:p.velo,ht:p.ht,wt:p.wt,
    r:amSimR(p),pot:p.pot,inj:p.inj,ty:p.amTy,hsWork:p.hsWork,hsChange:p.hsChange,fam:p.fam,spec:p.spec,hidT:p.hidT};
}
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
  function record(e,r,pro=false){
    const R0=schools[e.s]||(schools[e.s]=[]);
    const {path,school}=pro?{path:'pro'}:hs4Choose(e,r,links.get(e.s),tryout.has(e.id),y);
    let id=e.id;
    if(school){
      if(typeof id!=='number')id=H.next++;
      const a=AREA.find(a=>a.un.includes(school));
      U[id]={...e,id,s:school,a:a.k,c:1,gy:y+HS4_COL_YEARS,hs4School:e.s,hs4Grad:y,r:{...e.r},y:[],gp:[],spl:1};
    }
    paths.set(e.id,path);
    R0.push([id,e.n,path,school||null]);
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
    if(members.has(p?.school))(schools[p.school]||(schools[p.school]=[])).push([x.id,x.name,'overseas',x.club]);
  }
  for(const [n,a] of groups){
    const lv=G.schools?.[n]?.lv??G.amHsLv?.[n]?.lv??55;
    for(const f of amFill(n,y,'hs',lv))if(f.gr===3)record(hs4Filler(f,n,a),amFRow(n,f.ey,f.isP,f.i,y));
  }
  H.years[y]=schools;
  for(const yr in H.years)if(+yr<y-5)delete H.years[yr];
  _amRos=null; _hsPrC=null;
  return paths;
}
function hs4GrowCollege(e,y){
  if(WORLD_BUILD||HSD_REPLAY||y<=e.hs4Grad||y>e.gy)return;
  withRng(rngHash('hs4-college-growth',y,e.id),()=>{
    const step=clamp((e.pot-amOvr(!!e.P,e.r))/(e.gy-y+4),1,3.8)+N(0,.35);
    for(const k in e.r)e.r[k]=Math.round(clamp(e.r[k]+step+N(0,.35),2,80)*10)/10;
  });
}
function hs4DraftCandidates(y){
  if(WORLD_BUILD||HSD_REPLAY||!G.hs4)return [];
  const L=amPipe().L, out=Object.values(G.players).filter(p=>p.hs4Grad+HS4_COL_YEARS===y&&p.prospect&&p.team==null);
  for(const e of Object.values(L)){
    if(!e.hs4School||e.gy!==y)continue;
    const next=G.nextId;
    try{
      const p=withRng(rngHash('hs4-college-draft',y,e.id),()=>{
        const p=amMat(e);
        p.hs4School=e.hs4School; p.hs4Grad=e.hs4Grad;
        if(p.isP)p.amVelo=veloOf(p)-ri(1,3); else p.amRun=(+runOf(p)+.04).toFixed(2);
        potShape(p);
        return p;
      });
      out.push(p); delete L[e.id];
    }finally{ G.nextId=next; }
  }
  if(out.length)_amRos=null;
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
