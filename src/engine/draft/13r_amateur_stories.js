/* Compact, factual highlights. We store runs by half-inning and two box lines
   from the same game, never ratings or a second simulation of the result. */
const AM_RECAP_KEEP=6;
function amGameStory(g){
  let a=0,h=0,back=0,lead=0,swing=0;
  for(let i=0;i<g.line.a.length;i++){
    for(const half of ['a','h']){
      const n=+g.line[half][i]||0;
      if(half==='a')a+=n; else h+=n;
      const diff=g.w===g.h?h-a:a-h;
      if(g.w&&diff<0)back=Math.max(back,-diff);
      if(diff>0&&lead<=0)swing=i+1;
      lead=diff;
    }
  }
  const draw=g.hs===g.as, extra=g.inn>9;
  const walk=g.w===g.h&&!draw&&g.inn>=9&&swing===g.inn;
  const tags=[];
  if(draw)tags.push(g.w?'추첨승':'무승부');
  else{
    if(back>=2)tags.push(back+'점 차 역전');
    if(walk)tags.push('끝내기');
    if(extra)tags.push('연장 '+g.inn+'회');
    if(!tags.length&&back)tags.push(swing+'회 역전');
    if(!tags.length&&Math.abs(g.hs-g.as)===1)tags.push('한 점 차');
    if(g.inn<9)tags.push(g.inn+'회 콜드');
    else if(!Math.min(g.hs,g.as))tags.push('무실점 승리');
  }
  return {tags,score:Math.min(6,back)+(walk?5:0)+(extra?4:0)+(Math.abs(g.hs-g.as)===1?2:0)};
}
function amRecapGame(S,g,d,meta){
  if(!S?.live||S.y!==G.year||WORLD_BUILD||HSD_REPLAY||!g.line)return;
  const lvl=meta.lvl, left=amRvLeft(S,meta), final=left===2;
  const recaps=S.recaps||(S.recaps={hs:[],col:[],cup:[]});
  const L=final?recaps.cup:recaps[lvl], rival=amRvOn()&&amRvIs(g.h,g.a);
  const pref=G.amFw?.[ME()]||[], schools=[g.h,g.a];
  const favorite=schools.some(n=>n===hsDir()?.n||pref.includes('s:'+n));
  const {tags,score}=amGameStory(g);
  if(rival)tags.unshift('라이벌전');
  const interest=score+(favorite?12:0)+(rival?6:0)+(left===4?3:0);
  if(!final&&L[0]?.d===d&&L[0].interest>=interest)return;
  const stage=meta.g||[amRvTN(meta.t),amRvRd(left)].filter(Boolean).join(' ');
  const game={d,lvl,h:g.h,a:g.a,hs:g.hs,as:g.as,w:g.w,line:g.line,stars:amRecapStars(g),stage,tags,interest};
  if(!final&&L[0]?.d===d)L[0]=game;
  else L.unshift(game);
  if(!final&&L.length>AM_RECAP_KEEP)L.pop();
}
function amRecapStars(g){
  return [g.h,g.a].map(n=>{
    let best=null,max=-Infinity;
    for(const b of g.M.values()){
      const u=b.u;
      if(u.sch!==n||u.kind==='x')continue;
      const pts=u.isP?b.outs*.34+b.so*.55-b.r*1.5:b.h*1.4+b.hr*2+b.rbi+b.sb*.5;
      if(pts<=max)continue;
      max=pts; best={id:u.id,n:u.src.n||u.src.name,gr:u.gr,b:amBoxTxt(b,u.isP)};
    }
    return best;
  });
}
function amRecaps(S){
  const r=S?.recaps;
  return r?[...r.cup,...r.hs,...r.col,...(r.invite||[])].sort((a,b)=>b.d-a.d):[];
}
/* Complete the existing draft log while the player still has a live record.
   This keeps his original schools available after retirement or a release.
   A matriculation without varsity play is marked separately. */
function amProRoute(p){
  if(!p||p.foreign||p.ovsRet||!p.school)return null;
  const hs=p.hs4School||(!p.college?p.school:null);
  const un=p.college?p.school:null;
  const path={};
  if(hs&&(G.schools?.[hs]||amSleeping(hs)))path.hs=hs;
  if(un&&AREA.some(a=>a.un.includes(un)))path.un=un;
  if(!path.hs&&!path.un)return null;
  if(p.hs4Campus)path.campus=1;
  if(p.amFrom?.n)path.before=p.amFrom.n;
  return path;
}
function amDraftRoutes(y){
  if(!amLocalOn()||y!==G.year)return;
  amRecordPool(y);
  const picks=G.dlog?.[y]||[], via=[];
  for(const k of picks){
    const route=amProRoute(G.players[k.id]);
    if(!route)continue;
    const fans=Object.entries(G.amFw||{}).filter(([,ids])=>ids.includes(k.id)).map(([tid])=>+tid);
    if(fans.length)route.watched=fans;
    k.schoolRoute=route;
    if(route.hs&&route.un&&!route.campus)via.push(k);
  }
  if(via.length){
    const k=via[0], r=k.schoolRoute;
    wire('아마',r.hs+' 출신 '+r.un+' '+k.nm+', '+tshort(k.t)+' 지명 · 고교 졸업 후 대학 야구부를 거쳐 '+via.length+'명 프로 지명',{ref:k.id,tid:k.t});
  }
}
function amProPicks(y){
  const rows=[];
  for(const k of G.dlog?.[y]||[]){
    const route=k.schoolRoute||amProRoute(G.players[k.id]);
    if(route)rows.push({...route,...k,y});
  }
  return rows;
}

/* The first regular-season appearance is already identified by storyGame.
   Keep it on the original draft record, even if the rookie changed clubs.
   A commemorative gift is equipment credit, never a second cash payment.
   The alumni association funds up to three gifts per program per year. */
const AM_DEBUT_GIFT=3, AM_DEBUT_MAX=3;
const amDebutAidText=()=>`동문이 1군에 데뷔하면 동문회가 한 명당 장비비 ${money(AM_DEBUT_GIFT)}을 지원합니다. 대학을 거친 선수도 포함해 매년 ${AM_DEBUT_MAX}명까지 받습니다.`;
function amDraftAidText(s,players){
  const credits=players.filter(p=>p.school===s.n).map(schDraftCredit).filter(v=>v>0);
  const parts=[];
  if(credits.length)parts.push(schLsBan(s)?'현재 리그 장비 지원이 중단된 기간입니다.':
    `고졸 지명자의 계약금 ${Math.round(100*SCH_LS_RATE)}%에 해당하는 ${hsqWon(credits.reduce((a,b)=>a+b,0))}을 장비비로 지원받습니다.`);
  parts.push(amDebutAidText());
  return parts.join(' ');
}
function amProDebut(p,day,opp){
  if(!amLocalOn()||!p?.draft||p.team==null||p.foreign||opp==null||!team(opp))return;
  const k=G.dlog?.[p.draft.y]?.find(x=>x.id===p.id), r=k?.schoolRoute;
  if(!r||r.debut)return;
  r.debut={d:day,y:G.year,t:p.team,opp};
  let gift=0;
  const hs=G.schools?.[r.hs], college=!r.campus&&colProg(r.un);
  for(const s of [hs,college]){
    if(!s)continue;
    const x=amSupportBook(s);
    const L=x.debuts||(x.debuts=[]);
    if(L.length>=AM_DEBUT_MAX)continue;
    L.push({id:p.id,n:p.name,t:p.team,d:day});
    if(s===hs){
      _hsPrC=null;
      gift=AM_DEBUT_GIFT;
      s.eqc=(s.eqc||0)+gift;
      if(hsDir()?.n===s.n)hsdEqCredit(gift,p.name+' 1군 데뷔 기념 동문회 후원');
    }
  }
  const my=ME(), watch=G.amFw?.[my]||[];
  const important=r.watched?.includes(my)||[r.hs,r.un].some(n=>n&&(hsDir()?.n===n||amLocalRisk(n)||watch.includes('s:'+n)));
  if(important){
    const from=[r.hs,r.un].filter(Boolean).join(' → ');
    const msg=from+' 출신 '+p.name+', '+tshort(p.team)+'에서 1군 데뷔'+(gift?' · '+hs.n+' 동문회가 장비 '+money(gift)+' 후원':'');
    wire('아마',msg,{tid:p.team,ref:p.id});
  }
}
/* Current varsity paths have a stable ID, including the fourth-year draft pool.
   Recruits registered after the draft are shown as incoming, not first years. */
function amVarsityPaths(){
  const out=[];
  for(const e of Object.values(G.amU?.L||{})){
    if(!e.c||!e.hs4School||e.gy<G.year)continue;
    out.push({id:e.id,n:e.n,g:Math.max(0,amGrade(e,G.year)),y:e.gy,hs:e.hs4School,un:e.s});
  }
  for(const id of G.draftClass||[]){
    const p=G.players[id];
    if(!p?.hs4School||!p.prospect||p.hs4Campus||p.team!=null||!p.college)continue;
    out.push({id:p.id,n:p.name,g:4,y:G.year,hs:p.hs4School,un:p.school});
  }
  return out;
}

/* Count available names before the amateur draft file is archived. A passed
   pick is not a shortage of candidates. Roster decisions remain with each GM. */
function amCandidatePool(ids,slots){
  const counts={hs:0,un:0,other:0,campus:0,varsity:0,pitchers:0,roles:{P:0,C:0,IF:0,OF:0}};
  const college=new Set(AREA.flatMap(a=>a.un));
  for(const id of new Set(ids)){
    const p=G.players[id]; if(!p)continue;
    const k=p.ovsRet||p.foreign?'other':p.college?(college.has(p.school)?'un':'other'):G.schools?.[p.school]?'hs':'other';
    counts[k]++;
    if(k==='un'&&p.hs4Campus)counts.campus++;
    else if(k!=='other'){
      counts.varsity++;
      counts.roles[dplanG(p)]++;
      if(p.isP)counts.pitchers++;
    }
  }
  return {...counts,total:counts.hs+counts.un+counts.other,slots,y:G.year};
}
function amRecordPool(y){
  const d=G.draft;
  if(!amLocalOn()||!d?.done||d.y!==y||!d.cls?.length||!d.picks?.length)return;
  const list=G.amPools||(G.amPools=[]);
  if(list.some(x=>x.y===y))return;
  const r=amCandidatePool(d.cls,d.picks.length);
  r.picked=d.picks.filter(k=>k.pid>0).length;
  r.teams=G.teams.length;
  r.schools=Object.keys(G.schools||{}).length;
  // Each season keeps one compact population sample, in thousands, per
  // established area. Retain both endpoints for a 60-season comparison.
  const regions=amRegions();
  r.pop=AREA.map(a=>Math.round(regions[a.k].pop*10));
  list.unshift(r);
  if(list.length>61)list.length=61;
}
function amCurrentPool(){
  const done=G.amPools?.find(r=>r.y===G.year);
  if(done)return done;
  const d=G.draft?.y===G.year?G.draft:null;
  if(d?.done)return null;
  const rows=d?.cls||(G.draftClass||[]).filter(id=>G.players[id]?.prospect&&G.players[id].team==null);
  if(!rows.length)return null;
  const data=amCandidatePool(rows,d?.picks?.length||G.teams.length*DRAFT_ROUNDS);
  if(!d)data.basic=true;
  return data;
}
