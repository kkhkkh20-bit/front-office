/* ===== Overseas in-game injuries and box scores (league parity stage 5, owner 12-19) =====
   Game-by-game overseas leagues (35p ovgmGame) now do what a domestic game does after the last out:
   - Box score: every player who batted or pitched gets a line (the difference of his season row before and after
     the game, so nothing is simulated twice). Kept like the domestic results (26_results: the user's last 25 games):
     the user's overseas club (ovgmOwn) keeps its last OVZQ.mine games, every other game stays OVZQ.days game days.
   - In-game injuries: each player who took part rolls once (rngHash per league, season, day, fixture and person;
     never the main R() and not the game's own stream, so the score and every other line stay the same).
     Pitchers who faced batters and older players get hurt more often; the American leagues already have their
     season injury schedule (35zl ovusInjuries), so their in-game rate is lower. The club's hired medical staff
     (35zn ovdEdge 'med' against the default incumbents) lowers the chance and shortens the time out (ovdInjF).
     The injury is the person's season injury (e.ij = {y, d, f start as a fraction of his league's season, g:1 in a
     game, w body part}), the field every overseas path already reads: the lineup (ovsPlateGroups), moves and trades
     (35t ovgmReady), the US injured list (35zl ovusOnIl; in the American leagues it lasts OVUS_IL.min+ days like
     every US injury) and next season's recovery (35e). A person with a current or upcoming season injury does not
     roll. Korean players abroad (G.abroad) carry it as a.gij = {y, s start day, d, w} (their club side reads p.injOut).
     Same rule for every club, the user's included.
   - Off while the world is built and for postseason games (ovgmGame post), so a new game's world is unchanged. Old
     saves need no migration: games played before this version simply have no box score. */
const OVZQ={v:1,mine:25,days:2,bat:.0032,pit:.0045,sp:.0065,us:.55,age:.035,prev:.01,prevLo:.85,prevHi:1.15,
  sev:[[.66,2,9],[.93,10,35],[1,36,110]]};
const OVZQ_PART={bat:['햄스트링','허리','발목','옆구리','손목','무릎','손가락','종아리','허벅지'],pit:['어깨','팔꿈치','옆구리','허리','손가락 물집','햄스트링','전완근']};
const ovzqU=(...a)=>rngHash(...a)/4294967296;
/* the in-game injury a person carries today: {s, d} or null (a world person: e.ij with g; a Korean player abroad: a.gij) */
function ovzqSpan(e,day=G.day){
  if(!e)return null;
  const g=e.gij;
  if(g&&g.y===G.year)return day>=g.s&&day<g.s+g.d?{s:g.s,d:g.d}:null;
  const j=e.ij;
  if(!j||!j.g||j.y!==G.year||!e.lg)return null;
  const [a,b]=ovgmBounds(e.lg,j.y),s=a+Math.round(j.f*(b-a));
  return day>=s&&day<s+j.d?{s,d:j.d}:null;
}
const ovzqOut=(e,day=G.day)=>!!ovzqSpan(e,day);
const ovzqLeft=(e,day=G.day)=>{ const x=ovzqSpan(e,day); return x?x.s+x.d-day:0; };
/* the stored person behind a lineup entry: world/organization people (k 0) and Korean players abroad (k 1) */
const ovzqHost=x=>x&&(x.k===0||x.k===1)&&x.e?x.e:null;
function ovzqAge(x){
  const e=x.e||{};
  if(x.k===1){ const p=e.fr||G.players?.[x.id]; return p?.age??e.age??28; }
  return e.a??28;
}
/* rows of everyone who may appear: starters, rotation, bullpen and the queued pinch hitter */
function ovzqSnap(H,A){
  const S=new Map();
  for(const [side,T] of [['h',H],['a',A]])for(const x of [...(T.bat||[]),...(T.arms||[]),...(T.pinch?[T.pinch]:[])]){
    if(!x||!x.row||S.has(x.row))continue;
    S.set(x.row,{x,side,pit:(T.arms||[]).includes(x),o:{...x.row}});
  }
  return S;
}
const OVZQ_BK=['pa','ab','r','h','d','tr','hr','rbi','bb','hbp','so','sb'],OVZQ_PK=['outs','bf','h','r','er','bb','hbp','so','hr','w','lo','sv','hld'];
const ovzqDiff=(row,o,K)=>K.map(k=>(row[k]||0)-(o[k]||0));
/* after a regular-season game: the box score and the injury rolls */
function ovzqAfter(lg,C,h,a,H,A,S,rh,ra,inn){
  if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return null;
  const d=G.day,y=C.y,box={d,h,a,rh,ra,inn,b:{h:[],a:[]},p:{h:[],a:[]},ij:[]};
  for(const {x,side,pit,o} of S.values()){
    const name=ovgmName(x);
    if(pit){
      const v=ovzqDiff(x.row,o,OVZQ_PK);
      if(!v[0]&&!v[1])continue;
      const [outs,bf,hh,r,er,bb,hbp,so,hr,w,lo,sv,hld]=v;
      box.p[side].push([x.id,name,outs,hh,r,er,bb+hbp,so,hr,w?'승':lo?'패':sv?'세':hld?'홀':'',bf]);
    }else{
      const v=ovzqDiff(x.row,o,OVZQ_BK);
      if(!v[0])continue;
      const [pa,ab,r,hh,d2,tr,hr,rbi,bb,hbp,so,sb]=v;
      box.b[side].push([x.id,name,x.pos||'',ab,r,hh,hr,rbi,bb+hbp,so,d2,tr,sb]);
    }
  }
  // the starter first, then in order of entry (Map order follows the lineup and the staff order)
  for(const s of ['h','a']){ const sp=(s==='h'?H:A).sp?.id; box.p[s].sort((p,q)=>(q[0]===sp)-(p[0]===sp)); }
  for(const {x,side,pit} of S.values()){
    const e=ovzqHost(x),line=pit?box.p[side].find(r=>r[0]===x.id):box.b[side].find(r=>r[0]===x.id);
    if(!e||!line||ovzqOut(e,d+1)||x.k===-2)continue;
    if(x.k===0&&e.ij&&e.ij.y===y){ const [s0,s1]=ovgmBounds(e.lg,y),at=Math.round((e.ij.f??0)*(s1-s0)),el=d+1-s0; if(el<at+e.ij.d)continue; } /* a current or upcoming season injury (same reading as ovsPlateGroups) */
    const c=side==='h'?h:a,sp=pit&&line[2]>=9&&box.p[side][0]?.[0]===x.id,key=String(x.id);
    if(ovzqU('ovzq-inj',lg,y,d,h,a,key)>=ovzqChance(lg,c,ovzqAge(x),pit?(sp?'sp':'pit'):'bat'))continue;
    const us=e.lg==='MLB'||e.lg==='AAA',days=Math.max(us&&x.k===0?OVUS_IL.min:1,ovzqDays(lg,c,ovzqU('ovzq-sev',lg,y,d,h,a,key),ovzqU('ovzq-days',lg,y,d,h,a,key)));
    const L=OVZQ_PART[pit?'pit':'bat'],w=L[Math.floor(ovzqU('ovzq-part',lg,y,d,h,a,key)*L.length)];
    if(x.k===0){ const [s0,s1]=ovgmBounds(e.lg,y); e.ij={y,d:days,f:(d+1-s0)/(s1-s0),g:1,w}; }
    else e.gij={y,s:d+1,d:days,w};
    box.ij.push([side,x.id,line[1],w,days]);
    ovzqNotice(lg,c,line[1],w,days);
  }
  ovzqKeep(lg,y,box);
  return box;
}
/* chance of an in-game injury: kind bat / pit (faced batters) / sp (started); the hired medical staff lowers it */
function ovzqChance(lg,c,age,kind){
  const prev=clamp(1-ovdEdge(lg,c,'med')*OVZQ.prev,OVZQ.prevLo,OVZQ.prevHi);
  return OVZQ[kind]*(1+Math.max(0,(age||28)-30)*OVZQ.age)*(lg==='MLB'||lg==='AAA'?OVZQ.us:1)*prev;
}
/* days out from two uniform draws: mostly a week or less, sometimes weeks, rarely months; the medical staff shortens it (35zn ovdInjF) */
function ovzqDays(lg,c,u,u2){
  const band=OVZQ.sev.find(b=>u<b[0])||OVZQ.sev.at(-1),span=band[2]-band[1]+1;
  return Math.max(1,Math.round((band[1]+Math.floor(u2*span))*ovdInjF(lg,c)));
}
function ovzqNotice(lg,c,name,w,days){
  const o=ovgmSlot(lg,c);
  const t=`${name} 부상(${w}) · ${ovzqSpanWord(days)} 결장`;
  if(o)try{ ovgmLog(o,t); }catch(e){}
  if(ovgmOwn(lg,c)&&days>=10)try{ mail('의료팀',`${name} 부상`,`${dstr(G.day)} 경기에서 ${name} 선수가 ${w} 부상을 입었습니다. ${ovzqSpanWord(days)} 출전할 수 없습니다.${lg==='MLB'?' 부상자 명단에 올립니다.':''}`,{kind:'부상'}); }catch(e){}
}
const ovzqSpanWord=n=>n<=3?'며칠':n<=9?'일주일 안팎':n<=20?'2~3주':n<=45?'한 달 넘게':'두 달 넘게';
/* storage: G.ovbx[lg] = {y, m: {"d:h:a": box}}, outside the season's game record so an archived season carries none
   (a new season starts empty). The user's club keeps its last OVZQ.mine games, every game stays OVZQ.days game days. RNG-free. */
function ovzqStore(lg,y=G.year){ const S=G.ovbx=G.ovbx||{}; if(!S[lg]||S[lg].y!==y)S[lg]={y,m:{}}; return S[lg].m; }
function ovzqKeep(lg,y,box){
  const all=ovzqStore(lg,y);
  all[box.d+':'+box.h+':'+box.a]=box;
  const days=[...new Set(Object.values(all).map(b=>b.d))].sort((x,z)=>z-x).slice(0,OVZQ.days),j=ovgmJob(),mine=j&&j.lg===lg?j.c:null;
  const keepMine=new Set(mine==null?[]:Object.keys(all).filter(k=>all[k].h===mine||all[k].a===mine).sort((x,z)=>all[z].d-all[x].d).slice(0,OVZQ.mine));
  for(const k of Object.keys(all))if(!days.includes(all[k].d)&&!keepMine.has(k))delete all[k];
}
const ovzqAll=lg=>{ const S=G.ovbx&&G.ovbx[lg]; return S&&S.y===(G.ovl?.[lg]?.cur?.y??G.year)?S.m:{}; };
/* the stored box score of a fixture, or null */
function ovzqBox(lg,d,h,a){ return ovzqAll(lg)[d+':'+h+':'+a]||null; }
/* a club's stored games, newest first */
function ovzqClubBoxes(lg,c){ return Object.values(ovzqAll(lg)).filter(b=>b.h===c||b.a===c).sort((x,z)=>z.d-x.d); }
/* the people of a club who are out with an in-game injury today */
function ovzqHurtList(lg,c){
  const out=[];
  for(const e of [...(G.wps?.L||[]),...ovrAll()])if(e.lg===lg&&e.c===c&&!e.ret&&!e.out&&ovzqOut(e))out.push({id:e.i,n:e.n,w:e.ij.w||'',left:ovzqLeft(e)});
  for(const a of G.abroad||[])if(!a.back&&a.end==null&&ovsPlateKey(a.lg)===lg&&(a.ci??ovlIdx(a.lg,a.club))===c&&ovzqOut(a))out.push({id:a.id,n:a.name||G.players?.[a.id]?.name||'—',w:a.gij.w,left:ovzqLeft(a)});
  return out.sort((x,y)=>y.left-x.left);
}
