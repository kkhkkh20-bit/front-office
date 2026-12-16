/* Season snapshots use the official calendar. Historical replays and the initial world are read-only. */
const hs5Live=()=>!WORLD_BUILD&&!HSD_REPLAY;
const HS5_PRESTIGE=['전력','전국대회','현역 프로 배출','상위 프로 선수','최근 지명','대학 진학','스타 동문','1군 데뷔','주전 정착','골든글러브·MVP','미국 진출','학교 전통','지난 명성 유지'];
const hs5Years=()=>Object.keys(G.hs5?.years||{}).map(Number).sort((a,b)=>b-a);
const hs5Origin=p=>{
  const n=p.hs4School||p.school;
  return !p.foreign&&(G.schools?.[n]||amSleeping(n))?n:null;
};
function hs5RecruitWeight(n){
  const last=G.hs5?.last;
  return hs5Live()&&last!=null?((hsPrestige(n)||0)-45)/60:0;
}
function hs5Intake(S,rosters){
  if(!hs5Live()||!S.live||S.y!==G.year||G.hs5?.intake?.y===S.y)return;
  const H=G.hs5||(G.hs5={years:{}});
  const schools={}, C=AMC.hs;
  for(const [n,T] of Object.entries(rosters)){
    if(T.lvl!=='hs')continue;
    const L=T.P.concat(T.B).filter(u=>u.gr===1&&(u.kind==='e'||u.kind==='f'));
    if(L.length)schools[n]=[L.length,Math.round(sum(L.map(u=>clamp(50+(amOvr(u.isP,u.src.r)-C.m)*C.s,10,99)))/L.length*10)/10];
  }
  H.intake={y:S.y,schools};
}
function hs5Results(S){
  const schools={};
  for(const [k,T] of Object.entries(S.tour||{})){
    if(amCollegeCup(k)||!T.ch)continue;
    T.rd.forEach((round,i)=>{
      const size=2**(T.rd.length-i);
      for(const [a,b] of round)for(const n of [a,b]){
        if(!n)continue;
        const r=schools[n]||(schools[n]={});
        r[k]=size;
      }
    });
    (schools[T.ch]||(schools[T.ch]={}))[k]=1;
  }
  return schools;
}
/* Compare runs contributed above the league rate at qualifying workloads.
   Pitchers: earned runs prevented. Hitters: OPS above the league rate times PA, in runs. */
/* review9 12-12 #2: a transfer during the season keeps the season row whole (player cards, draft) and notes how far it had come at the old
   school: e.yS[y] = [{s: school left, r: copy of the row then}]. The player-of-the-year compares each school's own part and stores that school. */
function hs5MoveMark(e,from){ if(!hs5Live()||!e||!Array.isArray(e.y)||!from)return; /* not in the initial world (identical to main) */ const y=G.year, r=e.y.find(x=>x[0]===y); if(!r)return;
  const M=e.yS||(e.yS={}); for(const k of Object.keys(M))if(+k<y-1)delete M[k]; const L=M[y]||(M[y]=[]); if(L.some(x=>x.s===from&&JSON.stringify(x.r)===JSON.stringify(r)))return; L.push({s:from,r:r.slice()}); }
function hs5Parts(x,y){ const L=x.e&&x.e.yS&&x.e.yS[y]; if(!Array.isArray(L)||!L.length)return [x]; const K=x.isP?AM_PK:AM_BK, out=[]; let prev=null;
  const part=(arr,s)=>{ const row=amRowObj(x.e,arr); if(prev)for(const k of K)row[k]=(row[k]||0)-(prev[k]||0); prev=amRowObj(x.e,arr); return {...x,sch:s,row}; };
  for(const m of L)out.push(part(m.r,m.s)); out.push(part(x.e.y.find(r=>r[0]===y)||L[L.length-1].r,x.sch)); return out.filter(o=>K.some(k=>o.row[k]>0)); }
function hs5Player(S){
  const y=S.y, all=amYearRows(y,'hs').flatMap(x=>hs5Parts(x,y)), teamG=amTeamG(y,'hs'), B=S.tot.hs;
  const batting=bRate(hs5BatTotal(all)).ops, pitching=B.outs?B.er/B.outs:0;
  let best=null;
  for(const x of all){
    const r=x.row;
    if(!G.schools?.[x.sch]||r.syn||(x.isP?r.outs<Math.max(9,teamG*2.4):r.pa<Math.max(10,teamG*2.5)))continue;
    const rate=x.isP?r.er*27/r.outs:bRate(r).ops;
    if(!Number.isFinite(rate))continue;
    const score=x.isP?(pitching*r.outs-r.er):(rate-batting)*r.pa*.30;
    if(score<=0)continue;
    if(!best||score>best.score||(score===best.score&&String(x.id)<String(best.id))){
      best={id:x.id,n:x.n,s:x.sch,p:+x.isP,rate:Math.round(rate*1000)/1000,work:x.isP?r.outs:r.pa,score};
    }
  }
  return best;
}
function hs5BatTotal(rows){
  const total=bz();
  for(const x of rows)if(!x.isP)addTo(total,x.row);
  return total;
}
function hs5Close(S){
  if(!hs5Live()||!S.live||!S.tot.hs.g||G.hs5?.years?.[S.y])return null;
  const rank=amRankCalc(S).filter(r=>r.gp||r.tw);
  if(!rank.length)return null;
  const H=G.hs5||(G.hs5={years:{}});
  const row={rank:rank.map(r=>[r.n,Math.round(r.sc*100)/100,r.w,r.l,r.d,r.tw,r.ch]),cups:hs5Results(S),mvp:hs5Player(S),prestige:hsPrestigeAll(true),intake:H.intake?.y===S.y?H.intake.schools:{}};
  hsLineClose(S.y,row.prestige);
  H.years[S.y]=row;
  H.last=Math.max(H.last??S.y,S.y);
  wire('아마',`${S.y} 고교야구 최종 순위 · ${rank.slice(0,10).map((r,i)=>`${i+1}위 ${r.n}`).join(' · ')}`);
  wire('아마',`${S.y} 올해의 학교 ${rank[0].n}${row.mvp?` · 올해의 선수 ${row.mvp.n}(${row.mvp.s})`:''}`);
  return row;
}
function hs5SchoolSeason(n){
  const years=new Map();
  for(const h of G.amH||[]){
    const cups={};
    for(const [k,l] of Object.entries(h.ch||{})){
      if(!amCollegeCup(k)&&l?.includes(n))cups[k]=l[0]===n?1:2;
    }
    if(Object.keys(cups).length)years.set(h.y,{y:h.y,cups});
  }
  for(const recent of [G.amLp,G.amL?.done?G.amL:null])if(recent&&!G.hs5?.years?.[recent.y]){
    const cups=hs5Results(recent)[n];
    if(cups)years.set(recent.y,{y:recent.y,cups});
  }
  for(const y of hs5Years()){
    const h=G.hs5.years[y], rank=h.rank.findIndex(r=>r[0]===n)+1;
    if(rank||h.cups[n])years.set(y,{y,rank,cups:h.cups[n]||{},mvp:h.mvp?.s===n?h.mvp:null});
  }
  return [...years.values()].sort((a,b)=>b.y-a.y);
}
function hs5CoachChange(S,c){
  if(!hs5Live())return;
  if(c)(S.hs5Coaches||(S.hs5Coaches=[])).push({id:c.id,n:c.name,sty:c.sty,from:S.hs5CoachSince??c.y0??null,to:G.year});
  S.hs5CoachSince=G.year;
}
function hs5Alumni(n){
  const rows=[], known=new Map(), seen=new Set();
  for(const schools of Object.values(G.hs4?.years||{})){
    for(const h of schools[n]||[])if(h[2]==='pro'||h[4]!=null)known.set(String(h[0]),1);
  }
  const ob=new Map((G.ob||[]).filter(o=>o.fid!=null).map(o=>[String(o.fid),o]));
  const ix=retiredYearIx();
  const add=(p,c,ret,team,link)=>{
    seen.add(String(p.id));
    rows.push({id:p.id,n:p.name,ret,team,link,war:c.war??0,h:c.h,w:c.w,sv:c.sv,hr:c.hr,seasons:c.seasons instanceof Set?c.seasons.size:c.seasons});
  };
  for(const p of Object.values(G.players)){
    if(!p.prospect&&(hs5Origin(p)===n||known.has(String(p.id)))&&(p.team!=null||p.draft?.tid!=null||p.hist?.some(h=>h.lvl==='1군'&&careerPlayed(h))))add(p,careerOfAll(p),p.retY??null,p.team,true);
  }
  // Abroad rows include direct signings with no domestic archive.
  for(const a of G.abroad||[]){
    if(seen.has(String(a.id))||a.foreign||a.cand||a.back||!a.pj)continue;
    let p;
    try{ p=JSON.parse(a.pj); }catch(e){ continue; }
    if(!p||hs5Origin(p)!==n)continue;
    const rowsOverseas=ovsStatRows(p).filter(careerPlayed);
    const c={seasons:new Set(rowsOverseas.map(r=>r.y))};
    for(const k of ['h','hr','w','sv'])c[k]=sum(rowsOverseas.map(r=>r[k]||0));
    add({id:a.id,name:a.name},c,a.end??null,null,false);
    Object.assign(rows[rows.length-1],{abroad:[a.lg,a.club].filter(Boolean).join(' · ')||'해외',overseas:true});
  }
  for(const a of Object.values(G.arch||{})){
    const id=String(a.id), o=ob.get(id);
    if(seen.has(id)||!(a.hs5School===n||!a.hs5School&&(o?.school===n||known.has(id))))continue;
    add(a,careerOfAll(archP(a)),retiredYearOf(a,ix),null,true);
  }
  for(const [id,o] of ob){
    if(!seen.has(id)&&o.school===n&&o.retY!=null&&o.seasons>0)add({id,name:o.name},o,o.retY,null,false);
  }
  return rows.sort((a,b)=>b.war-a.war||b.seasons-a.seasons||String(a.id).localeCompare(String(b.id)));
}
