/* School alumni. Keep the six live cohorts used by recruitment unchanged.
   Move each older class once, without copying its player objects or stats.
   A missing class on an old save is unknown. Never generate classmates. */
function hsalArchive(H,y){
  if(WORLD_BUILD||HSD_REPLAY)return;
  for(const yr of Object.keys(H.years))if(+yr<y-5){
    const book=H.album||(H.album={});
    if(!book[yr])book[yr]=H.years[yr];
    delete H.years[yr];
  }
}
/* The university's front page has a sample of twelve names, which is
   insufficient for linking namesakes. Follow only the actual senior ID. */
function hsalCollegeExit(p,y,f){
  if(WORLD_BUILD||HSD_REPLAY||!p?.hs4School||!G.hs4?.years||p.hs4Grad==null||!COL_FATE[f])return;
  const a=hs4Rows(p.hs4School,p.hs4Grad)?.find(x=>x[0]===p.id&&x[2]==='college');
  if(a&&a[4]==null&&!a[6])a[6]=[y,f];
}
const HSAL_GROUPS={all:'전체',pro:'국내 프로',college:'대학',abroad:'해외 프로',retired:'프로 은퇴',other:'기타 진로',legends:'레전드'};
const hsalId=(a,b)=>a!=null&&b!=null&&String(a)===String(b);
function hsalPositions(){
  const map=new Map();
  const mark=(c,title)=>{
    if(c?.ob)map.set('ob:'+c.ob,title);
    const key=c?.cp??c?.id;
    if(typeof key==='string'&&/^t\d+$/.test(key))map.set(key,title);
  };
  for(const t of G.cptr||[])mark(t,'지도자 연수 중');
  for(const s of Object.values(G.schools||{})){
    mark(s.coach,s.n+' 감독');mark(s.cpAssist,s.n+' 코치');
    for(const a of s.hso?.a||[])mark(a,s.n+' 코치');
  }
  for(const s of Object.values(G.col?.P||{}))mark(s.coach,s.n+' 감독');
  for(const t of G.teams){
    for(const c of Object.values(G.coach?.[t.id]||{}))if(c)mark(c,tshort(t.id)+' '+(CROLE[c.role]?.l||'코치'));
    mark(G.mgr?.[t.id],tshort(t.id)+' 감독');mark(t.gm,tshort(t.id)+' 단장');
  }
  return map;
}
/* The retirement archive called G.legends also contains ordinary
   award winners. Use enshrinement, a retired jersey, the club's player
   tier or the league's original fictional OB class. No WAR ranking cutoff. */
function hsalHonors(r,hall,numbers){
  const o=r.ob, id=String(r.id), list=[];
  if(o?.hof||hall.has(id))list.push('명예의 전당');
  for(const [tid,L] of numbers){
    for(const b of L)if(hsalId(b.pid,id)||hsalId(b.ob,o?.id)){
      list.push(tshort(tid)+' 영구결번'+(b.no==null?'':' '+b.no+'번'));
    }
    if(o&&figObTier(o,tid,L)?.tier==='leg')list.push(tshort(tid)+' 레전드');
  }
  if(o?.retNo&&!list.some(x=>x.includes('영구결번')))list.push('영구결번');
  if(o&&/^obs\d+_[01]$/.test(String(o.fid)))list.push('초창기 레전드');
  // The OB profile itself labels a player with fame 70+ a legend (obTag).
  if(!list.length&&o?.fame>=70)list.push('레전드 · 명성 '+o.fame);
  return [...new Set(list)];
}
/* Only a current registration can establish a current employer or campus.
   An old destination, draft or retirement event merely documents a stop. */
const HSAL_SECOND='야구 외 제2의 직업';
function hsalResolve(r,positions,ix){
  const p=r.player, a=r.archive, o=r.ob, x=r.abroad;
  const active=p&&!p.prospect&&!p.retired&&p.retY==null&&p.team!=null;
  const foreign=x&&!x.back&&x.end==null;
  const retired=p?.retY??o?.retY??(a?retiredYearOf(a,ix):null)??(!x?.back?x?.end:null);
  const schoolJob=positions.get('t'+r.id)||(o&&positions.get('ob:'+o.id));
  const abroadName=x?[x.lg,x.club].filter(Boolean).join(' · '):'';
  const now=(group,current)=>{r.group=group;r.current=current;};
  if(active){
    const duty=milServing(p)?'군 복무':p.joinY>G.year?p.joinY+'년 합류 예정':p.ys?'육성선수':'';
    now('pro',tshort(p.team)+(duty?' · '+duty:''));
  }else if(foreign){
    now('abroad',abroadName||'해외 프로');
  }else if(retired!=null||o||p?.retired){
    r.ret=retired;
    const job=schoolJob||(o&&o.path&&obWhere(o)?.t);
    if(job&&!job.includes('undefined'))r.job=job;
    now('retired',r.job||HSAL_SECOND); /* cafe 12-19 (1157): only baseball jobs are named; everyone else has a second career outside baseball */
  }else if(p&&!p.prospect&&!p.tryK&&(p.draft?.tid!=null||p.faFrom!=null||p.hist?.some(h=>h.lvl==='1군'&&careerPlayed(h)))){
    now('pro',p.faFrom!=null?'자유계약선수':'무소속');
  }else if(r.varsity||r.campusNow){
    const g=r.varsity?.g??r.campusNow.g;
    now('college',r.un+' · '+(g>0?g+'학년':'진학 예정'));
  }else if(schoolJob){
    now('other',schoolJob);r.job=schoolJob;
  }else if(p?.tryK){
    now('other','입단 테스트 후보');
  }else if(r.exit&&COL_FATE[r.exit[1]]){
    now('other',r.exit[0]+'년 '+COL_FATE[r.exit[1]]+(r.exit[1]==='leave'?' · '+HSAL_SECOND:''));
  }else if(r.path==='college'&&!r.pick&&!r.proof){
    now('other',r.pickYear?r.pickYear+'년 지명 · '+HSAL_SECOND:'진학 후 '+HSAL_SECOND);
  }else if(r.path&&['mil','indie','retire'].includes(r.path)){
    now('other','졸업 후 '+HS4_PATH[r.path]+(r.path==='retire'?' · '+HSAL_SECOND:''));
  }else now('other',r.pick||r.pickYear?'지명 후 '+HSAL_SECOND:HSAL_SECOND);
  if(r.abroad&&r.abroad.back&&!active&&!r.ret&&!r.job&&!p)now('other','국내 복귀 후 '+HSAL_SECOND);
}
/* Resolve by stable player ID, including numeric strings in old saves.
   Never infer a high school from the location of a college or pro team. */
function hsalRows(n){
  if(!n||!G.schools?.[n]&&!amSleeping(n))return [];
  const entries=new Map(), known=id=>entries.has(String(id));
  const row=(id,name)=>{
    const k=String(id);
    if(!entries.has(k))entries.set(k,{id,n:name||'',hs:n});
    const r=entries.get(k);if(!r.n&&name)r.n=name;
    return r;
  };
  for(const records of [G.hs4?.album,G.hs4?.years]){
    for(const [y,schools] of Object.entries(records||{}))for(const e of schools[n]||[]){
      if(e?.[0]==null)continue;
      const [id,name,path,dest,pickYear,kind,exit]=e, r=row(id,name);
      Object.assign(r,{grad:+y,path,pickYear,exit});
      if(path==='college'){r.un=dest;r.campus=kind==='campus';r.academy=kind==='team';}
      if(path==='overseas')r.direct=dest||'해외 프로';
    }
  }
  for(const v of amVarsityPaths()){
    if(v.hs!==n)continue;
    const r=row(v.id,v.n);
    r.varsity=v;r.un=v.un;r.academy=true;r.grad??=v.y-HS4_COL_YEARS;
  }
  for(const v of Object.values(G.hs4?.campus||{})){
    if(v.hs4School!==n||v.gy<G.year)continue;
    const r=row(v.id,v.n);r.un=v.s;r.campus=true;r.grad??=v.hs4Grad;
    r.campusNow={g:Math.max(0,amGrade(v,G.year))};
  }
  for(const [year,L] of Object.entries(G.dlog||{}))for(const k of L){
    if(k.id==null)continue;
    const path=k.schoolRoute;
    if(path?.hs!==n&&!known(k.id)){
      const p=G.players[k.id],a=G.arch?.[k.id];
      if(!((p&&!p.foreign&&(p.hs4School||p.school)===n)||a?.hs5School===n))continue;
    }
    if(path?.hs&&path.hs!==n)continue;
    const r=row(k.id,k.nm);
    r.pick={y:+year,t:k.t,rd:k.rd,no:k.no,terr:k.terr};
    if(path?.un){r.un=path.un;r.campus=!!path.campus;r.academy=!r.campus;}
    if(path?.debut)r.debut=path.debut;
    if(path?.before)r.before=path.before;
    if(path?.hs&&!path.un)r.grad??=+year;
    if(k.pos)r.pos=k.pos;
  }
  for(const p of Object.values(G.players||{})){
    if(p.foreign||p.fdPool||p.id==null)continue;
    const match=known(p.id);
    if(!match&&(hs5Origin(p)!==n||p.prospect||p.team==null&&!p.draft&&!p.retired&&!p.retY&&!p.hist?.some(h=>h.lvl==='1군'&&careerPlayed(h))))continue;
    const r=row(p.id,p.name);r.player=p;
    if(!p.prospect&&p.name)r.n=p.name;
    if(p.hs4Grad!=null)r.grad=p.hs4Grad;
    if(p.hs4School===n&&p.school!==n){
      r.un=p.school;r.campus=!!p.hs4Campus;r.academy=!r.campus;
      if(p.hs4Campus&&p.prospect&&p.team==null)r.campusNow={g:4};
    }
    r.assigned=!!p.schH&&!p.hs4School;
    if(!r.before&&p.amFrom?.n)r.before=p.amFrom.n;
    if(!r.pick&&p.draft?.tid!=null&&p.draft.y!=null)r.pick={y:p.draft.y,t:p.draft.tid,rd:p.draft.rd,no:p.draft.no,terr:p.draft.terr};
  }
  for(const x of G.abroad||[]){
    if(x.id==null||x.foreign||x.cand)continue;
    let info=null;
    if(x.pj)try{info=JSON.parse(x.pj);}catch(e){}
    if(!known(x.id)&&(!info||hs5Origin(info)!==n))continue;
    const r=row(x.id,x.name||info?.name);
    if(x.how==='고교 직행'){r.direct=x.club||'해외 프로';r.grad??=x.y;}
    if(info?.hs4Grad!=null)r.grad??=info.hs4Grad;
    if(info?.hs4School===n&&info.school){r.un=info.school;r.campus=!!info.hs4Campus;r.academy=!r.campus;}
    if(!r.abroad||(x.y??0)>(r.abroad.y??0)){r.abroad=x;r.abroadInfo=info;}
  }
  for(const a of Object.values(G.arch||{})){
    if(a.foreign||a.id==null||a.hs5School!==n&&!known(a.id))continue;
    const r=row(a.id,a.name);r.archive=a;
    if(!r.player&&a.hs5Assigned)r.assigned=true;
  }
  for(const o of G.ob||[]){
    if(o.foreign||o.id==null)continue;
    const id=o.fid??('ob:'+o.id), arch=G.arch?.[id];
    if(arch?.foreign||G.players?.[id]?.foreign)continue;
    if(!known(id)&&(o.school!==n||arch?.hs5School&&arch.hs5School!==n))continue;
    const r=row(id,o.name);r.ob=o;
    if(!r.archive&&arch)r.archive=arch;
    if(!r.player&&!r.grad&&o.schH)r.assigned=true;
  }
  const ix=retiredYearIx(), positions=hsalPositions();
  const hall=new Set(hofList().map(retiredKey)), numbers=G.teams.map(t=>[t.id,retNosOf(t.id)]);
  const rows=[...entries.values()];
  for(const r of rows){
    r.proof=!!(r.pick||r.pickYear||r.path==='pro'||r.ob||r.archive||r.abroad||r.player?.team!=null);
    r.honors=r.proof?hsalHonors(r,hall,numbers):[];
    hsalResolve(r,positions,ix);
    const a=r.archive,p=r.player,o=r.ob;
    if(!r.pos)r.pos=o?.pos||a?.pos||(p&&(p.isP||p.pos)?posLabel(p):'');
    if(!r.proof)continue;
    const c=p&&!p.prospect?careerOfAll(p):a?.rows?careerOfAll(archP(a)):null;
    if(c?.seasons?.size){
      r.stat={war:c.war,seasons:c.seasons.size,h:c.h,hr:c.hr,w:c.w,sv:c.sv,hld:c.hld};
    }else if(o?.seasons)r.stat={war:o.war,seasons:o.seasons,estimate:1};
    if(r.abroadInfo){
      const list=ovsStatRows(r.abroadInfo).filter(careerPlayed);
      if(list.length){
        r.over={seasons:new Set(list.map(x=>x.y)).size};
        for(const k of ['h','hr','w','sv'])r.over[k]=sum(list.map(q=>q[k]||0));
      }
    }
  }
  return rows;
}
