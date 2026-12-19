/* ===== Japan farm league (NPB 2군) and development contracts (league parity, owner 12-19) =====
   G.ovr.JF holds each NPB organization's people below its upper squad (the G.wps.L/G.ovr.L group the first-team
   registration picks 31 from, 35zi ovjpRegister). Like US Double-A (35zm) they live outside G.ovr.L, so the world
   passes that draw main R() per person never see them; everything here is deterministic or runs in withRng(rngHash()).
   - 지배하 (registered organization) = upper squad + abroad + JF people without ik, at most OVJP_ORG (70); the farm
     fill keeps it at OVJF.org so winter signings and conversions have room. 육성 (development contract, e.ik=1) is
     outside the 70 and never joins the upper squad until converted.
   - Farm league: Eastern (OVJF.east) and Western clubs. On farm days (no games Monday/Thursday) inside the NPB regular
     season the clubs of each division are paired by a hashed shuffle and play one 35p light game (DH, ties after 12).
     The farm side is the club's healthy JF people plus upper players who are not registered that day.
   - Daily before first-team registration: an upper player out OVJF.hurt+ more days goes down and the best healthy
     farm player of that side comes up; weekly a registered upper player clearly worse than a farm player swaps with
     him. Same rule for every club, the user's included (focus and pinned picks stay). Swaps keep G.ovr.L's size.
   - 육성 players are converted to 지배하 (weekly, until July 31) when the organization has room and he is ready.
   - Farm rows stay on e.jf during the season and become e.jfL lines ('NPB 2군') after it; they never enter e.L, so no
     first-team table, award or eligibility count reads them.
   - New year: age, growth, contracts, releases (removed, not archived), refill. Drafts: 35zs.
   Off during world build. Built on the first live NPB day of a save (new games and old saves alike). */
const OVJF={v:1,nid0:3700001,lv:'NPB 2군',lg:'JF',org:66,keep:3,ikYears:3,hurt:10,east:[0,4,5,7,8,9,10],up:[7,31],margin:1.5,weekly:2};
WPS_LV.JF=OVJF.lv; /* farm people read their level strength like the US Double-A people (WPS_LV.AA) */
const ovjfSt=()=>lgSt(OVJF.lv)??54, ovjfSd=()=>(LEAGUE_LV[OVJF.lv]||{sd:5}).sd;
const ovjfAll=()=>Array.isArray(G?.ovr?.JF)?G.ovr.JF:[];
const ovjfClub=c=>ovjfAll().filter(e=>e.c===c);
const ovjfHeld=c=>ovjfAll().filter(e=>e.c===c&&!e.ik).length; /* 지배하 farm people (35zi ovjpAbroad adds them to the 70) */
const ovjfIkN=c=>ovjfAll().filter(e=>e.c===c&&e.ik).length;
const ovjfIkTarget=c=>6+rngHash('ovjf-ik',c)%4; /* 육성 places a club keeps, fixed per club (6-9) */
const ovjfDiv=c=>OVJF.east.includes(c)?0:1;
const ovjfDivName=k=>k===0?'이스턴리그':'웨스턴리그';
const ovjfVal=e=>e.P?(e.r.stf+e.r.ctl)/2:(e.r.con+e.r.pow+e.r.eye)/3;
const ovjfOn=()=>!WORLD_BUILD&&Array.isArray(G?.ovr?.JF)&&!!G.ovr.jf;
function ovjfUpper(c){
  return [...(G.wps?.L||[]),...ovrAll()].filter(e=>e.lg==='NPB'&&e.c===c&&!e.ret&&!e.out&&!e.fa&&!e.dfa);
}
function ovjfHurt(e,y,d=G.day){
  if(e.ij?.y!==y)return 0;
  const [s,t]=ovgmBounds('NPB',y),el=d-s,at=Math.round(e.ij.f*(t-s));
  return el>=at&&el<at+e.ij.d?at+e.ij.d-el:0;
}
function ovjfMake(c,isP,role,used,ids,y,ik){
  const S=G.ovr,st=ovjfSt(),sd=ovjfSd(),age=ik?ri(18,22):R()<.6?ri(18,23):ri(24,30);
  const o=clamp(st+sd*N(ik?-1.1:age<=23?-.5:-.15,.7),25,72);
  let id=Math.max(OVJF.nid0,S.jnid||OVJF.nid0);while(ids.has(String(id)))id++;S.jnid=id+1;ids.add(String(id)); /* own id range: S.nid stays as main assigns it */
  const e={i:id,n:wpsName('jp',used),na:'일본',o:'jp',lg:OVJF.lg,c,t:age<=23?'p':'r',P:isP?1:0,a:age,r:wpsRat(isP,isP?null:role,isP?role:null,o),jfY:y};
  if(isP)e.ro=role;else e.ps=role;
  e.pt=Math.round(clamp(wpsOvr(e)+(age<=23?rnd(4,14):rnd(0,3)),20,80)*10)/10;
  e.th=R()<.25?'좌':'우';e.bt=R()<.06?'양':R()<.3?'좌':'우';
  e.ct=ik?{y:OVJF.ikYears,amt:ri(3,6)}:{y:ri(1,3),amt:ri(6,20)};
  if(ik)e.ik=1;
  bdSetW(e);return e;
}
/* The side and position the organization is shortest of (pitchers about 55%). */
function ovjfNeed(c){
  const L=[...ovjfUpper(c),...ovjfClub(c)],arms=L.filter(e=>e.P).length,isP=arms<L.length*.55;
  if(isP)return [true,L.filter(e=>e.P&&e.ro==='SP').length<arms*.4?'SP':'RP'];
  const want={C:5,SS:4,'2B':3,CF:3,'3B':3,'1B':2,LF:2,RF:2},have={};
  for(const e of L)if(!e.P)have[e.ps]=(have[e.ps]||0)+1;
  return [false,Object.keys(want).sort((a,b)=>(have[a]||0)/want[a]-(have[b]||0)/want[b])[0]];
}
function ovjfFill(c,y,used,ids,ik){
  let n=0;
  const room=()=>OVJF.org-ovjfUpper(c).length-ovjpAbroad(c);
  if(!ik)while(room()>0&&n<60){const [isP,role]=ovjfNeed(c);G.ovr.JF.push(ovjfMake(c,isP,role,used,ids,y,false));n++;}
  else while(ovjfIkN(c)<ovjfIkTarget(c)&&n<20){const [isP,role]=ovjfNeed(c);G.ovr.JF.push(ovjfMake(c,isP,role,used,ids,y,true));n++;}
  return n;
}
function ovjfState(y){
  const n=OVL_C.NPB.length,z=()=>Array(n).fill(0);
  return {v:OVJF.v,y,d:-1,W:z(),Lo:z(),T:z(),sp:z(),reg:z(),off:z(),up:z(),sw:z(),yr:y,h:G.ovr?.jf?.h||[],ik:G.ovr?.jf?.ik??-1,ad:G.ovr?.jf?.ad??null};
}
function ovjfBuild(){
  const S=G.ovr;if(!S||Array.isArray(S.JF)||WORLD_BUILD||!ovjpLive())return 0;
  S.JF=[];S.jf=ovjfState(G.year);
  const used=ovrNames(),ids=ovrIds(),y=G.year;let n=0;
  for(let c=0;c<OVL_C.NPB.length;c++)withRng(rngHash('ovjf-build',y,c),()=>{n+=ovjfFill(c,y,used,ids,false)+ovjfFill(c,y,used,ids,true);});
  return n;
}
/* New year: age, growth, contracts, releases and refill. Once a year, before the season (G.ovr.jf.yr). */
function ovjfYear(){
  const S=G.ovr,J=S?.jf,y=G.year;if(!ovjfOn()||J.yr>=y)return 0;
  const keep=J.h,ik=J.ik,ad=J.ad;S.jf=ovjfState(y);S.jf.h=keep;S.jf.ik=ik;S.jf.ad=ad;
  let n=0;
  withRng(rngHash('ovjf-year',y,S.JF.length,S.jnid||0),()=>{
    const out=new Set();
    for(const e of S.JF){
      if(e.jfY<y){
        e.jfY=y;e.a++;
        const o=wpsOvr(e),grow=e.a<=22?1.3:e.a<=25?.7:e.a<=28?0:-.8,up=e.a<=25?Math.min(Math.max(0,(e.pt||o)-o),rnd(0,1.6)):0,z=N(0,.5);
        for(const k in e.r)e.r[k]=Math.round(clamp(e.r[k]+grow+up+z,20,80)*10)/10;
        e.pt=Math.max(e.pt||0,wpsOvr(e));
        if(e.ct)e.ct.y--;
      }
      const weak=wpsOvr(e)<ovjfSt()-ovjfSd()*1.3;
      if(e.ik?e.ct?.y<=0:!ovlegKeep(e)&&(e.a>=32||e.ct?.y<=0&&(e.a>=28||weak))){out.add(e);n++;continue;} /* 35zj: a raised star resting in the farm is not cut */
      if(!e.ik&&e.ct?.y<=0)e.ct={y:ri(1,2),amt:e.ct.amt||8};
    }
    if(out.size)S.JF=S.JF.filter(e=>!out.has(e));
    const used=ovrNames(),ids=ovrIds();
    for(let c=0;c<OVL_C.NPB.length;c++)ovjfFill(c,y,used,ids,false);
  });
  return n;
}
function ovjfMoveLog(e,from,to,c,why,fc=c){
  (e.moves=e.moves||[]).push({y:G.year,d:G.day,from,fc,to,tc:c,why});if(e.moves.length>12)e.moves.splice(0,e.moves.length-12);
}
function ovjfUp(e,c,why){
  const S=G.ovr,y=G.year,i=S.JF.indexOf(e);if(i<0||e.ik||!OVL_C.NPB[c])return false;
  S.JF.splice(i,1);
  e.lg='NPB';e.c=c;e.osf=ovlFrac(y);e.osn=(e.osn||0)+1;e.dp=e.a<=23?2:1;e.rr=1;e.L=e.L||[];delete e.ose;delete e.cu;
  ovjfMoveLog(e,'JF','NPB',c,why);e.ogMoved=G.day;S.L.push(e);delete S.lineups;
  return true;
}
function ovjfDown(e,c,why){
  const S=G.ovr,i=S.L.indexOf(e);if(i<0||e.lg!=='NPB'||!e.rr)return false;
  if(e.cu?.sim)ovrSaveObserved(e);
  if(G.ovgm)ovgmUnassign('NPB',c,[e.i]);
  S.L.splice(i,1);
  delete e.cu;delete e.osf;delete e.ose;
  e.lg=OVJF.lg;e.c=c;e.jfY=e.jfY??G.year;e.ogMoved=G.day;
  ovjfMoveLog(e,'NPB','JF',c,why);S.JF.push(e);delete S.lineups;
  return true;
}
/* An upper person this rule may move: a supplemental roster person (not a spotlight player, not in a deal or listing). */
const ovjfMovable=e=>!!e&&e.rr&&e.lg==='NPB'&&!e.ret&&!e.out&&!e.fa&&!e.dfa&&e.faK==null&&!ovrOpportunityActive(e)&&!ovgmDomesticHold(e)&&!ovgmListed(e); /* callers pass people from ovrAll() */
function ovjfSwapClub(c,y,d,weekly){
  const o=ovgmSlot('NPB',c),keep=new Set(Object.values(o?.focus||{}).map(String)),tac=ovgmTac('NPB',c);
  for(const id of ovgmPinned(o?.depth,+tac.rotation))keep.add(String(id));
  const farm=isP=>ovjfClub(c).filter(e=>!e.ik&&!!e.P===isP&&!ovjfHurt(e,y,d)).sort((a,b)=>ovjfVal(b)-ovjfVal(a)||a.i-b.i);
  const log=[];
  for(const e of ovrAll().filter(e=>e.c===c&&ovjfMovable(e)&&ovjfHurt(e,y,d)>=OVJF.hurt).sort((a,b)=>a.i-b.i)){
    const L=farm(!!e.P),pos=!e.P&&L.find(f=>f.ps===e.ps),u=pos||L[0];
    if(!u||!ovjfDown(e,c,'부상 · 2군 재활'))continue;
    ovjfUp(u,c,'1군 부상 공백 · 2군에서 승격');log.push(e.n+' 2군 · '+u.n+' 1군');G.ovr.jf.sw[c]++;
  }
  if(weekly){
    const gm=G.ovl.NPB.cur?.gm,reg=new Set((gm?.jpRoster||[]).map(String)),pol=o?.policy||'balanced';
    const val=e=>ovgmValue({id:e.i,r:e.r,p:!!e.P,e,k:0},pol);
    for(const isP of [true,false]){
      const ups=ovrAll().filter(e=>e.c===c&&!!e.P===isP&&reg.has(String(e.i))&&ovjfMovable(e)&&!keep.has(String(e.i))).sort((a,b)=>val(a)-val(b)||a.i-b.i);
      const L=farm(isP),used=new Set();
      for(let k=0;k<OVJF.weekly;k++){
        let pair=null;
        for(const w of ups){if(used.has(w))continue;const f=L.find(f=>!used.has(f)&&(isP?f.ro===w.ro:f.ps===w.ps));if(f&&ovjfVal(f)>=val(w)+OVJF.margin){pair=[w,f];break;}}
        if(!pair||!ovjfDown(pair[0],c,'부진 · 2군 조정'))break;
        used.add(pair[0]);used.add(pair[1]);
        ovjfUp(pair[1],c,'2군 활약 · 1군 승격');log.push(pair[0].n+' 2군 · '+pair[1].n+' 1군');G.ovr.jf.sw[c]++;
      }
    }
  }
  if(log.length&&o)ovgmLog(o,log.join(' · '));
  return log.length;
}
/* 지배하 conversion of a ready 육성 player (one a week per club, until July 31). */
function ovjfConvert(c,y,d){
  if(d>dnum(y,OVJF.up[0],OVJF.up[1]))return 0;
  const held=ovjfUpper(c).length+ovjpAbroad(c);if(held>=OVJP_ORG)return 0;
  const e=ovjfClub(c).filter(e=>e.ik&&e.a<=26&&wpsOvr(e)>=ovjfSt()+1).sort((a,b)=>ovjfVal(b)-ovjfVal(a)||a.i-b.i)[0];
  if(!e)return 0;
  delete e.ik;e.ct={y:2,amt:Math.max(8,e.ct?.amt||0)};ovjfMoveLog(e,'JF','JF',c,'육성 → 지배하 등록');G.ovr.jf.up[c]++;
  const o=ovgmSlot('NPB',c);if(o)ovgmLog(o,e.n+' 지배하 선수 등록');
  return 1;
}
/* Before the day's first-team registration (35zi ovjpRegister). */
function ovjfBefore(y,d){
  if(!ovjfOn()||G.ovr.jf.y!==y)return 0;
  const [s]=ovgmBounds('NPB',y),weekly=(d-s)%7===6;let n=0;
  for(let c=0;c<OVL_C.NPB.length;c++){n+=ovjfSwapClub(c,y,d,weekly);if(weekly)n+=ovjfConvert(c,y,d);}
  if(n)ovgmInvalidate();
  return n;
}
function ovjfRow(e,y,c){
  if(e.jf?.y===y&&e.jf.c!==c)ovjfStash(e);
  if(e.jf?.y!==y)e.jf=ovsPlateBlank(y,OVJF.lv,c,null,!!e.P,e.ro!=='SP');
  return e.jf;
}
function ovjfStash(e){
  const h=e.jf;delete e.jf;if(!h||!ovsPlatePlayed(h))return null;
  const l={...h};delete l.sim;for(const k in l)if(l[k]===0&&k!=='g')delete l[k]; /* zero counts are not stored (ovpFill reads them back as 0) */
  (e.jfL=e.jfL||[]).push(l);if(e.jfL.length>OVJF.keep)e.jfL.splice(0,e.jfL.length-OVJF.keep);
  return l;
}
const ovjfGameDay=d=>{const w=dobj(d).w;return w!==1&&w!==4;};
function ovjfSide(c,y,d,reg,groups){
  const people=[];
  for(const e of ovjfClub(c))if(!ovjfHurt(e,y,d))people.push(e);
  for(const p of groups[c]||[])if(p.k===0&&!reg.has(String(p.id)))people.push(p.e);
  return people.map(e=>({id:e.i,r:e.r,p:!!e.P,role:e.ro,pos:e.ps,e,k:0,row:ovjfRow(e,y,c)}));
}
/* After the day's first-team registration: the farm games of the day. */
function ovjfPlay(y,d,groups){
  const J=G.ovr?.jf;if(!ovjfOn()||J.y!==y||J.d>=d||!ovjfGameDay(d))return 0;
  J.d=d;groups=groups||ovsPlateGroups('NPB',y);const reg=new Set((G.ovl.NPB.cur?.gm?.jpRoster||[]).map(String)),env=OVS_ENV.NPB,st=ovjfSt();let n=0;
  for(const k of [0,1]){
    const ord=OVL_C.NPB.map((_,c)=>c).filter(c=>ovjfDiv(c)===k);
    withRng(rngHash('ovjf-day',y,d,k),()=>{
      for(let i=ord.length-1;i>0;i--){const j=ri(0,i);[ord[i],ord[j]]=[ord[j],ord[i]];}
      for(let i=0;i+1<ord.length;i+=2){
        const h=ord[i],a=ord[i+1],H=ovsPlateTeam(ovjfSide(h,y,d,reg,groups),J.sp[h]++,'NPB'),A=ovsPlateTeam(ovjfSide(a,y,d,reg,groups),J.sp[a]++,'NPB');
        for(const [team,c] of [[H,h],[A,a]])for(const p of [...team.bat,...team.arms])ovsPlateLine(p,'NPB',c,y);
        const home=ovsPlateSide(H.bat,A.arms,env,st),away=ovsPlateSide(A.bat,H.arms,env,st),dk=ovsDecTrack(home,away);
        for(let n=1;n<=12;n++){away.inning(false,Infinity,n);if(n>=9&&home.runs>away.runs)break;home.inning(false,n>=9?away.runs+1:Infinity,n);if(n>=9&&home.runs!==away.runs)break;}
        ovsDecide(home,away,dk);
        if(home.runs===away.runs){J.T[h]++;J.T[a]++;}else{const hw=home.runs>away.runs;J.W[hw?h:a]++;J.Lo[hw?a:h]++;}
        n++;
      }
    });
  }
  return n;
}
/* Registration counts from 35zi: people added to and taken off the first-team list (opening day excluded). */
function ovjfRegCount(prev,next,prevClub={},nextClub={}){
  const J=G.ovr?.jf;if(!ovjfOn()||J.y!==G.year||!prev.length)return;
  const a=new Set(prev.map(String)),b=new Set(next.map(String));
  const changed=id=>prevClub[id]!=null&&nextClub[id]!=null&&prevClub[id]!==nextClub[id];
  const club=(id,map,allowFarm)=>{ if(map[id]!=null)return map[id]; const e=wpsGet(id);
    return e&&(e.lg==='NPB'||allowFarm&&e.lg===OVJF.lg)?e.c:null; };
  for(const id of next)if(!a.has(String(id))||changed(id)){const c=club(id,nextClub,false);if(c!=null&&OVL_C.NPB[c])J.reg[c]++;}
  for(const id of prev)if(!b.has(String(id))||changed(id)){const c=club(id,prevClub,true);if(c!=null&&OVL_C.NPB[c])J.off[c]++;}
}
/* After the regular season: farm rows become 'NPB 2군' lines; the farm table is kept for three seasons. */
function ovjfSeasonEnd(){
  const J=G.ovr?.jf,y=G.year;if(!ovjfOn()||J.y!==y||J.end===y||G.day<=ovgmBounds('NPB',y)[1])return 0;
  J.end=y;let n=0;
  for(const e of [...ovjfAll(),...ovrAll(),...(G.wps?.L||[]),...(Array.isArray(G.ovr.A)?G.ovr.A:[])])if(e.jf?.y===y&&ovjfStash(e))n++;
  J.h=[{y,W:J.W.slice(),Lo:J.Lo.slice(),T:J.T.slice(),reg:J.reg.slice(),off:J.off.slice()},...(J.h||[]).filter(r=>r.y!==y)].slice(0,3);
  return n;
}
/* Daily, all year (35zi ovjpBegin). */
function ovjfTick(){
  if(WORLD_BUILD||!G?.ovr||!ovgmLive())return 0;
  if(!Array.isArray(G.ovr.JF))return ovjfBuild();
  return ovjfYear();
}
/* The daily scheduler calls this after replaying pending regular-season days. */
function ovjfAfter(){
  if(!ovjfOn())return 0;
  const n=ovjfSeasonEnd();
  return n+(typeof ovjdTick==='function'?ovjdTick():0);
}
/* Farm table of a division for a season (current or one of the last three). */
function ovjfTable(k,y=G.year){
  const J=G.ovr?.jf;if(!J)return null;
  const S=J.y===y&&J.end!==y?J:(J.h||[]).find(r=>r.y===y)||(J.y===y?J:null);if(!S)return null;
  return OVL_C.NPB.map((_,c)=>c).filter(c=>ovjfDiv(c)===k).map(c=>({c,w:S.W[c],l:S.Lo[c],t:S.T[c],pct:S.W[c]/Math.max(1,S.W[c]+S.Lo[c])}))
    .sort((a,b)=>b.pct-a.pct||b.w-a.w||a.c-b.c);
}
/* Public farm lines of a person (finished seasons and the season in progress), in the overseas line shape. */
function ovjfLines(e){
  const out=(e?.jfL||[]).map(l=>({...l,lvl:OVJF.lv}));
  if(e?.jf?.y===G.year&&ovsPlatePlayed(e.jf))out.push({...e.jf,lvl:OVJF.lv,live:1});
  return out;
}
