/* Stage 3 follows the director-mode switch from operating policy. Tasks are fixed to a school and a training window.
   Ordinary members are rebuilt from seeds; only their earned deltas and public workload flags are stored. */
const HS3_TASK={velo:'구속',change:'체인지업',ctl:'제구',con:'컨택',def:'수비'};
const HS3_P=['velo','change','ctl'], HS3_B=['con','def'];
const HS3_GAIN=.4, HS3_COST=.1;
const HS3_FAT_MAX=100, HS3_RECOVER=10;
const HS3_SCOUT_NOTE='혹사 우려 · 고교 공식 경기에서 부담이 큰 등판이 반복됐습니다.';
const hs3On=()=>amPolOn();
const hs3Due=(y,phase)=>dnum(y,phase===0?3:8,1);
const hs3Name=u=>u.kind==='p'?u.src.name:u.src.n;
const hs3Options=u=>u.isP?HS3_P:HS3_B;

function hs3Default(T,S){
  const coach=S?.coach?.sty;
  const take=(players,k)=>players.slice().sort((a,b)=>b[k]-a[k]||(String(a.id)<String(b.id)?-1:1)).slice(0,2);
  return [
    ...take(T.P,'sv').map((u,i)=>[u.id,coach==='데이터형'||i?'change':coach==='육성형'?'ctl':'velo']),
    ...take(T.B,'bv').map(u=>[u.id,u.E.def<u.E.con?'def':'con'])
  ];
}
function hs3Phase(y,phase){
  const P=G.hs3Plan;
  return P?.y===y&&P.phase===phase?P:null;
}
function hs3Tasks(name,T,edits){
  const rows=hs3Default(T,G.schools?.[name]);
  if(!edits?.length)return rows;
  const split=Math.min(2,T.P.length);
  return [T.P,T.B].flatMap((members,i)=>{
    const custom=edits.filter(([id,k])=>members.some(u=>u.id===id&&hs3Options(u).includes(k)));
    const defaults=rows.slice(i?split:0,i?rows.length:split);
    return custom.concat(defaults.filter(([id])=>!custom.some(([pid])=>pid===id))).slice(0,2);
  });
}
/* Legacy pending plans froze every school without recording which rows the director changed.
   Recover task changes that can still be identified for schools the director actually managed. */
function hs3PlanMigrate(){
  const P=G.hs3Plan;
  if(!P?.schools||P.done||P.edits)return;
  const names=new Set((G.hsdHist||[]).filter(j=>j.y0<=P.y&&j.y1>=P.y).map(j=>j.n));
  if(G.hsDir&&G.hsDir.y0<=P.y)names.add(G.hsDir.n);
  const legacy=Object.fromEntries([...names].filter(n=>P.schools[n]).map(n=>[n,P.schools[n]]));
  G.hs3Plan={y:P.y,phase:P.phase,edits:{},legacy};
}
function hs3Edits(P,name,T){
  if(!P?.legacy?.[name])return P?.edits?.[name];
  const defaults=new Map(hs3Default(T,G.schools?.[name])), members=new Map([...T.P,...T.B].map(u=>[u.id,u]));
  /* review 7: a stored row stays while the player is still at this school and the task fits his position, even if a rating-rank shift moved him out of
     the current default top 2. A row equal to today's default is not an edit. hs3Tasks keeps at most two per group, stored rows first */
  return P.legacy[name].filter(([id,k])=>{ const u=members.get(id); return !!u&&hs3Options(u).includes(k)&&defaults.get(id)!==k; });
}
function hs3View(name,day=G.day){
  const {y,m}=dobj(day), phase=m<7?0:1, P=hs3Phase(y,phase), T=amRosters(y)[name];
  if(!T||T.lvl!=='hs')return {phase,rows:[],open:false};
  const rows=P?.done?P.schools[name]||[]:day<hs3Due(y,phase)?hs3Tasks(name,T,hs3Edits(P,name,T)):[];
  const members=new Map([...T.P,...T.B].map(u=>[u.id,u]));
  const open=hs3On()&&G.unemp&&hsDir()?.n===name&&day<hs3Due(y,phase)&&!P?.done;
  return {phase,open,rows:rows.flatMap(([id,k])=>{const u=members.get(id); return u?[{id,name:hs3Name(u),gr:u.gr,k,options:hs3Options(u)}]:[];})};
}
function hs3Set(id,k){
  const J=hsDir();
  if(!J||!hs3On()||userRole()!=='hs')return '맡은 학교에서만 과제를 바꿀 수 있습니다.';
  hs3PlanMigrate();
  const V=hs3View(J.n), row=V.rows.find(x=>String(x.id)===String(id));
  if(!V.open)return '이번 육성 과제의 변경 기간이 끝났습니다.';
  if(!row||!row.options.includes(k))return '이 선수에게 정할 수 없는 과제입니다.';
  const P=hs3Phase(G.year,V.phase)||(G.hs3Plan={y:G.year,phase:V.phase,edits:{}});
  const T=amRosters(G.year)[J.n];
  const edits=(hs3Edits(P,J.n,T)||[]).filter(([pid])=>pid!==row.id);
  const original=hs3Default(T,G.schools?.[J.n]).find(([pid])=>pid===row.id);
  if(k!==original?.[1])edits.push([row.id,k]);
  if(P.legacy)delete P.legacy[J.n];
  if(edits.length)P.edits[J.n]=edits;
  else delete P.edits[J.n];
  return '';
}

function hs3FOf(id){ return G.hs3F?.[id]; }
function hs3FSet(id){ const F=G.hs3F||(G.hs3F={}); return F[id]||(F[id]={}); }
function hs3Adjust(r,k,n,lo=2){ r[k]=Math.round(clamp(r[k]+n,lo,80)*10)/10; }
/* Filler deltas are applied to each rebuilt roster once, just like the previous stage's growth. */
function hs3FApply(f){
  if(WORLD_BUILD>0||HSD_REPLAY>0)return;
  const x=hs3FOf(f.id);
  if(!x)return;
  if(x.tools)for(const [k,d] of Object.entries(x.tools))hs3Adjust(f.r,k,d);
  if(x.velo)f.hsV=x.velo;
  if(x.change)f.hsChange=x.change;
  if(x.work)f.hsWork=1;
  // Keep a generated member's individual edits across roster rebuilds while
  // preserving later growth and the original distribution (including negative grades).
  if(x.editor){
    if(x.editor.name)f.n=x.editor.name;
    if(Number.isFinite(x.editor.pot))f.editorPot=x.editor.pot;
    if(Number.isFinite(x.editor.inj))f.inj=x.editor.inj;
    for(const k in f.r)if(Number.isFinite(x.editor[k]))hs3Adjust(f.r,k,x.editor[k],-60);
  }
}
function hs3FPrune(y){
  for(const id in G.hs3F){ const key=amFId(id); if(!key||key.ey+3<y)delete G.hs3F[id]; }
}
function hs3Train(u,k){
  const p=u.src, f=u.kind==='f', pro=u.kind==='p';
  const r=pro?amSimR(p):p.r;
  const target=k==='velo'?'stf':k;
  const info=f?hs3FSet(u.id):p;
  if(f)info.tools=info.tools||{};
  if(k==='velo'){
    if(f)p.hsV=info.velo=Math.round(((info.velo||0)+HS3_GAIN)*10)/10;
    else if(pro)p.velo=Math.round(((p.velo||0)+HS3_GAIN)*10)/10;
    else p.v=Math.round(((p.v||0)+HS3_GAIN)*10)/10;
  }
  if(k==='change'){
    const key=f?'change':'hsChange';
    p.hsChange=info[key]=Math.min(4,Math.round(((info[key]||0)+HS3_GAIN)*10)/10);
  }
  for(const key in r){
    if(key==='vit')continue;
    const d=key===target?HS3_GAIN:-HS3_COST;
    if(f)info.tools[key]=Math.round(((info.tools[key]||0)+d)*10)/10;
    hs3Adjust(r,key,d,pro&&!p.amR?20:2);
    if(pro&&p.amR&&Object.hasOwn(p.r,key))p.r[key]=clamp(r[key],20,80);
  }
}
function hs3Advance(day){
  if(!hs3On())return;
  const {y,m}=dobj(day), phase=m<7?0:1;
  const old=hs3Phase(y,phase);
  if(old?.done)return;
  const due=hs3Due(y,phase);
  if(day<due||(!old&&(G.hsoSince!=null?G.hsoSince>due:(hsDir()?.d0??day)>=due)))return;
  hs3PlanMigrate();
  // A screen may have cached the roster before the deadline or regular-season training policy.
  _amRos=null;
  const P={y,phase,schools:{}};
  const rosters=amRosters(y), pending=hs3Phase(y,phase);
  for(const [name,T] of Object.entries(rosters))if(T.lvl==='hs')P.schools[name]=hs3Tasks(name,T,hs3Edits(pending,name,T));
  for(const [name,rows] of Object.entries(P.schools)){
    const T=rosters[name];
    if(!T)continue;
    for(const [id,k] of rows){
      const u=(HS3_P.includes(k)?T.P:T.B).find(member=>member.id===id);
      if(u){
        hs3Train(u,k);
        Object.assign(u,amUnit(u.src,u.kind,name,'hs',y));
      }
    }
  }
  P.done=true; G.hs3Plan=P;
  _amFE=null; _amFYR=null;
}

/* [last outing day, post-outing fatigue, heavy outings in season, injury-until, pitches].
   Cool down on rest days on read. The rest rule still handles mandatory days off separately. */
function hs3Fat(row,day){ return row?Math.max(0,row[1]-Math.max(0,day-row[0])*HS3_RECOVER):0; }
/* Tracked students use the same injury calendar as the existing recovery action. */
function hs3Injury(S,u){
  const end=S?.hsLoad?.[u.id]?.[3]||0;
  if(!end||u.kind==='f')return end;
  return Math.min(end,(u.kind==='e'?u.src.hOut:u.src.amHOut)||0);
}
function hs3InjRisk(fat,pc){ return pc>=30?Math.min(.14,Math.max(0,fat-31)*.0022):0; }
function hs3PitchRecord(S,u,d,pc){
  if(!pc||u.kind==='x')return;
  const L=S.hsLoad||(S.hsLoad={}), old=L[u.id];
  const fat=Math.min(HS3_FAT_MAX,Math.round(hs3Fat(old,d)+pc*.43+Math.max(0,pc-75)*.55));
  const heavy=(old?.[2]||0)+(fat>=52||pc>=95?1:0);
  let until=hs3Injury(S,u);
  const chance=hs3InjRisk(fat,pc);
  if(chance&&until<=d){
    const days=withRng(rngHash('hs3-load',S.y,d,u.id),()=>R()<chance?ri(6,18):0);
    if(days){
      until=d+days;
      if(u.kind==='e')u.src.hOut=Math.max(u.src.hOut||0,until);
      if(u.kind==='p')u.src.amHOut=Math.max(u.src.amHOut||0,until);
    }
  }
  L[u.id]=[d,fat,heavy,until,pc];
  if(heavy===2&&old?.[2]!==2){
    if(u.kind==='f')hs3FSet(u.id).work=1;
    else u.src.hsWork=1;
  }
}
