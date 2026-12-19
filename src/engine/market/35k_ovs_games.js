/* Game dates and season rollover. Old seasons keep their own simulation and
   draws. A fresh managed season uses versioned dates with scheduled
   opponents, lineups and separate postseason. Never upgrade a played season. */
const OVG_RPG={MLB:4.4,AAA:5.0,NPB:3.8,CPBL:5.2,LMB:5.6};
const OVG_KEEP=2; /* 최근 경기일 결과 보관(화면 스코어보드) */
function ovgWin(y=G.year){ return [dnum(y,3,27),dnum(y,9,28)]; } /* y: that season's year (a stale season closed after the year rolled over must use its own window) */
function ovgIsGameDay(lg,day,y=G.year,S,c=null){
  if(lg==='MLB'&&ovusDates(y,S)||lg==='NPB'&&ovjpDates(y,S)){
    const dayGames=ovgmSchedule(lg,y,S)[ovgmDayIndex(lg,y,day,S)];
    return !!dayGames?.length&&(c==null||dayGames.some(pair=>pair.includes(c)));
  }
  const [a,b]=ovgWin(y), D=b-a+1, k=day-a; if(k<0||k>=D)return false; const g=OVL_G[lg]; return Math.floor((k+1)*g/D)>Math.floor(k*g/D); }
let _ovgC={k:''};
/* 구단 전력(그날 한 번): 타선 평균·로테이션 능력(순번)·불펜 상위 4명 평균 */
function ovgTeam(lg,c){ const k=G.year+':'+G.day; if(_ovgC.k!==k||_ovgC.g!==G)_ovgC={k,g:G,m:{}}; const key=lg+':'+c; if(_ovgC.m[key])return _ovgC.m[key];
  let T={off:50,rot:[50],pen:50,ids:{}}; try{ const I=_ovgIdx&&_ovgIdx.lg===lg?(_ovgIdx.m||(_ovgIdx.m=ovrPeopleByClub(lg))):null, base=I?I.get(c)||[]:undefined; /* perf 12-05f: inside one day's games the league is grouped once */ const people=ovrLineupPeople(lg,c,base), M=new Map(people.map(e=>[String(e.i),e])), Lu=ovrClubLineup(lg,c,base), v=id=>{ const e=M.get(String(id)); return e?wpsOvr(e):null; };
    const bat=Lu.batting.map(x=>v(x.id)).filter(x=>x!=null), rot=Lu.rotation.map(x=>v(x.id)).filter(x=>x!=null), pen=Lu.bullpen.slice(0,4).map(x=>v(x.id)).filter(x=>x!=null);
    T={off:bat.length?avg(bat):45,rot:rot.length?rot:[45],pen:pen.length?avg(pen):45,rotIds:Lu.rotation.filter(x=>v(x.id)!=null).map(x=>x.id)}; }catch(e){}
  return _ovgC.m[key]=T; }
const ovgStr=T=>T.off*.5+(avg(T.rot)*.6+T.pen*.4)*.5;
function ovgPois(l){ const L=Math.exp(-Math.max(.2,l)); let k=0,p=1; do{ k++; p*=R(); }while(p>L&&k<30); return k-1; }
/* 새 시즌을 경기 단위로 시작: 개막 전(또는 개막일)에 그 시즌 기록판을 만든다 */
function ovgStart(){ const O=G.ovl; if(!O)return; for(const lg of OVL_LGS){ const L=O[lg]; if(!L||!L.cur||L.cur.y!==G.year||L.cur.gm||G.day>ovgWin()[0])continue; const n=OVL_C[lg].length, z=()=>Array(n).fill(0);
  L.cur.gm={W:z(),Lo:z(),RS:z(),RA:z(),sp:z(),last:[],d:-1};
  if(!WORLD_BUILD&&!ovsPlateHold&&G.ovr&&G.wps){L.cur.gm.stat=1;L.cur.gm.tot=Array.from({length:n},()=>Array(15).fill(0));} } }
let _ovgIdx=null; /* perf 12-05f: {lg,m} while one league's games of a day are played (no roster moves in between) */
function ovgPlayDay(lg,L){ const gm=L.cur.gm; if(gm.d===G.day||!ovgIsGameDay(lg,G.day,L.cur.y,gm))return 0; if(gm.stat===1&&!WORLD_BUILD&&!ovsPlateHold)return ovsPlateDay(lg,L); gm.d=G.day; const n=OVL_C[lg].length, base=OVG_RPG[lg]||4.5, out=[];
  const idx0=_ovgIdx; _ovgIdx={lg,m:null}; try{ withRng(rngHash('ovg',lg,L.cur.y,G.day),()=>{ const ord=[...Array(n).keys()]; for(let i=n-1;i>0;i--){ const j=Math.floor(R()*(i+1)); [ord[i],ord[j]]=[ord[j],ord[i]]; }
    for(let i=0;i+1<n;i+=2){ const h=ord[i], a=ord[i+1], Th=ovgTeam(lg,h), Ta=ovgTeam(lg,a); const spH=Th.rot[gm.sp[h]%Th.rot.length], spA=Ta.rot[gm.sp[a]%Ta.rot.length];
      const spIdH=(Th.rotIds||[])[gm.sp[h]%Math.max(1,(Th.rotIds||[]).length)], spIdA=(Ta.rotIds||[])[gm.sp[a]%Math.max(1,(Ta.rotIds||[]).length)]; gm.sp[h]++; gm.sp[a]++;
      const pitH=spH*.62+Th.pen*.38, pitA=spA*.62+Ta.pen*.38; let rh=ovgPois(base*clamp(1+(Th.off-pitA)*.035,.45,1.8)*1.03), ra=ovgPois(base*clamp(1+(Ta.off-pitH)*.035,.45,1.8));
      if(rh===ra){ const p=clamp(.5+(ovgStr(Th)-ovgStr(Ta))*.02+.02,.2,.8); if(R()<p)rh++; else ra++; }
      const hw=rh>ra; gm.W[hw?h:a]++; gm.Lo[hw?a:h]++; gm.RS[h]+=rh; gm.RA[h]+=ra; gm.RS[a]+=ra; gm.RA[a]+=rh; out.push([h,a,rh,ra,spIdH??null,spIdA??null]); } }); } finally{ _ovgIdx=idx0; } /* [홈,원정,홈점수,원정점수,홈선발,원정선발] */
  gm.last.unshift({d:G.day,g:out}); if(gm.last.length>OVG_KEEP)gm.last.length=OVG_KEEP; return out.length; }
/* 선수단 기준 전력 값(L.s, 천분율): 마감 때 포스트시즌·다음 해 예상에 쓴다 */
function ovgStrS(lg){ const n=OVL_C[lg].length, v=[...Array(n).keys()].map(c=>ovgStr(ovgTeam(lg,c))), m=avg(v); return v.map(x=>Math.round(clamp((x-m)*.012,-.15,.15)*1000)); }
function ovgmPrepare(){
  if(WORLD_BUILD>0||!G.ovl||G.ovl.v!==2||OVL_LGS.some(l=>!G.ovl[l]))return 0;
  ovgStart();
  if(ovgmLive()&&ovgmInit()){
    for(const lg of OVGM_LEAGUES){
      const gm=G.ovl[lg].cur?.gm;
      // Never retrofit a running save, even if it already used plate appearances.
      if(gm?.stat===1&&!gm.rules&&gm.d<0&&G.day<=ovgWin()[0]){
        gm.rules=1;gm.scores=[];gm.T=gm.W.map(()=>0);gm.hh=gm.W.map(()=>gm.W.map(()=>0));
      }
      if(G.year>=2026&&gm?.rules===1&&gm.d<0&&!gm.scores?.length&&G.day<=ovgWin()[0]){
        if(lg==='MLB')gm.usCal=OVUS_CAL;
        if(lg==='NPB')gm.jpCal=OVJP_CAL;
      }
    }
    ovusBegin();
    ovjpBegin();
    ovgmDaily();
  }
  return true;
}
// A restored calendar or an accelerated advance may cross several game days.
// Replay only missing dates, in order, with the original day as their seed.
function ovgmThrough(lg,L,through){
  const gm=L.cur.gm,[a,b]=ovgmBounds(lg,L.cur.y,gm);
  const start=Math.max(a,gm.d+1),end=Math.min(b,through);
  if(start>end)return 0;
  if(!gm.usCal&&!gm.jpCal&&start===end&&end===G.day)return ovgPlayDay(lg,L);
  const original=G.day;let n=0;
  try{
    for(let d=start;d<=end;d++){
      G.day=d;
      if(gm.usCal)ovusService(gm,L.cur.y,d);if(gm.jpCal)ovjpRegister(gm,L.cur.y,d);
      n+=ovgPlayDay(lg,L);
    }
  }finally{G.day=original;}
  return n;
}
function ovgDaily(){
  if(!ovgmPrepare())return 0;
  let n=0,jpAfter=false;
  for(const lg of OVL_LGS){
    const L=G.ovl[lg];
    if(L.cur?.y===G.year&&L.cur.gm){
      if(L.cur.gm.rules===1&&ovgmLive()){
        n+=ovgmThrough(lg,L,G.day);
        if(lg==='NPB'){ovjfAfter();jpAfter=true;}
        n+=ovgmPostThrough(lg,L.cur,G.day);
        const gm=L.cur.gm;
        if(gm.closeDue&&gm.ps?.ch!=null){
          ovlStore(lg,L,G.year,null,gm);
          if(!ovgmAwaitTitle())withRng(rngHash('overseas-winter',G.year),()=>{wpsSeasonEnd();r40Winter();ovlChampWire();});
        }
      }else n+=ovgPlayDay(lg,L);
    }
  }
  if(!jpAfter)ovjfAfter(); /* The first-team table may already have closed in December. */
  return n;
}
/* 남은 경기일 몰아 치르기(마감이 경기일보다 먼저 올 때) */
function ovgFinish(lg,L){ const gm=L&&L.cur&&L.cur.gm; if(!gm)return; const [a,b]=ovgmBounds(lg,L.cur.y,gm), d0=G.day; if(gm.d>=b)return; _ovgC={k:'',g:G,m:{}}; /* one roster-strength pass for the whole catch-up, not one per day */ try{ for(let d=Math.max(a,gm.d+1);d<=b;d++){ G.day=d; _ovgC.k=G.year+':'+d; if(gm.usCal)ovusService(gm,L.cur.y,d);if(gm.jpCal)ovjpRegister(gm,L.cur.y,d); ovgPlayDay(lg,L); } }finally{ G.day=d0; _ovgC.k=G.year+':'+d0; } if(lg==='NPB')ovjfAfter(); }
