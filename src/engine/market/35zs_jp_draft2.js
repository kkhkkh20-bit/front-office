/* ===== Japan development draft and active-player draft (league parity, owner 12-19) =====
   - 육성 지명: on the NPB draft day (35z ovgmDraftDate) each club first lets the 육성 players whose contract ends this
     season go, then takes development picks up to its 육성 places (35zo ovjfIkTarget), in reverse order of the season's
     first-team table. Picks are new farm people (e.ik=1) with a three-year development contract, joining next season.
   - 현역 드래프트 (December, OVJD.act): every club lists two 지배하 players of its own (Japanese, 23-31, under contract next
     season, not drafted or moved by this draft this year): the two least valuable among those at farm level or better.
     In reverse table order each club takes the most valuable listed player of another club that has not lost one yet,
     so no club loses more than one. Upper-squad players move with ovrSeasonMove, farm players change club in place.
   Same rule for every club, the user's included (the desk log and a desk note tell the user's club). No main R(). */
const OVJD={act:[12,9],ik:4};
function ovjdOrder(y){
  const T=ovlTable('NPB',y),rows=T?.div?.flatMap(d=>d.L)||OVL_C.NPB.map((_,i)=>({i,w:0,l:0}));
  return rows.slice().sort((a,b)=>a.w/Math.max(1,a.w+a.l)-b.w/Math.max(1,b.w+b.l)||a.i-b.i).map(r=>r.i);
}
function ovjdNote(c,title,text){
  const o=ovgmSlot('NPB',c);if(!o)return;
  ovgmLog(o,text);if(o.user)ovgmNote('NPB',c,title,text);
}
function ovjdDevelopment(y){
  const S=G.ovr,J=S.jf;if(J.ik>=y||G.day<ovgmDraftDate('NPB',y))return 0;
  J.ik=y;let n=0;
  const gone=new Set(S.JF.filter(e=>e.ik&&e.ct?.y<=1));
  if(gone.size)S.JF=S.JF.filter(e=>!gone.has(e));
  const used=ovrNames(),ids=ovrIds(),order=ovjdOrder(y);
  for(const c of order)withRng(rngHash('ovjd-ik',y,c),()=>{
    const names=[];
    for(let k=0;k<OVJD.ik&&ovjfIkN(c)<ovjfIkTarget(c);k++){
      const [isP,role]=ovjfNeed(c),e=ovjfMake(c,isP,role,used,ids,y+1,true);
      e.ogDraft={lg:'NPB',y,ik:1}; /* jfY=y+1: the January pass skips him, so his three contract seasons are y+1..y+3 */
     S.JF.push(e);names.push(e.n);n++;
    }
    if(names.length)ovjdNote(c,'육성 지명',y+' 육성 지명: '+names.join(', '));
  });
  return n;
}
function ovjdNominees(c,y){
  const ok=e=>e.c===c&&!e.ik&&(e.na==='일본'||ovjpLocal(e))&&e.a>=23&&e.a<=31&&e.ct?.y>1&&e.ogDraft?.y!==y&&e.adY!==y&&!e.ret&&!e.out&&!e.fa&&!e.dfa&&!e.rel&&e.faK==null&&!ovlegKeep(e); /* 35zj: a club never nominates its raised star */
  const L=[...ovrAll().filter(e=>e.lg==='NPB'&&e.rr&&ok(e)&&ovgmMovable(e)),...ovjfAll().filter(ok)].filter(e=>wpsOvr(e)>=ovjfSt());
  return L.sort((a,b)=>ovjfVal(a)-ovjfVal(b)||a.i-b.i).slice(0,2);
}
function ovjdActive(y){
  const S=G.ovr,J=S.jf;if(J.ad?.y>=y||G.day<dnum(y,OVJD.act[0],OVJD.act[1]))return 0;
  const order=ovjdOrder(y),list=new Map(order.map(c=>[c,ovjdNominees(c,y)])),lost=new Set(),moves=[];
  const held=new Map(order.map(c=>[c,ovjfUpper(c).length+ovjpAbroad(c)]));
  let plan=[];
  for(const c of order){
    const n=held.get(c); if(n>OVJP_ORG||n===OVJP_ORG&&!lost.has(c)&&!list.get(c).length)continue;
    const pick=[...list.entries()].filter(([k])=>k!==c&&!lost.has(k)).flatMap(([,L])=>L).sort((a,b)=>ovjfVal(b)-ovjfVal(a)||a.i-b.i)[0];
    if(!pick)continue;
    const from=pick.c; lost.add(from); list.set(from,[]); plan.push({pick,from,c});
  }
  // Validate the net batch, not the order in which moves are applied. Removing
  // an invalid move may leave another full club without its outgoing spot.
  for(;;){
    const out=new Set(plan.map(x=>x.from)), next=plan.filter(({c})=>held.get(c)+1-(out.has(c)?1:0)<=OVJP_ORG);
    if(next.length===plan.length)break; plan=next;
  }
  const why='현역 드래프트';
  for(const {pick,from,c} of plan){
    if(pick.lg==='NPB')ovrSeasonMove(pick,'NPB',c,why);
    else{pick.c=c;ovjfMoveLog(pick,OVJF.lg,OVJF.lg,c,why,from);}
    pick.adY=y;moves.push([pick.i,from,c]);
    ovjdNote(c,why,pick.n+' 지명 · '+ovlNm('NPB',from)+'에서 이적');ovjdNote(from,why,pick.n+' · '+ovlNm('NPB',c)+'로 이적');
  }
  J.ad={y,m:moves};
  if(moves.length){delete S.lineups;ovgmInvalidate();}
  return moves.length;
}
function ovjdTick(){
  if(!ovjfOn()||G.ovr.jf.yr!==G.year)return 0;
  const y=G.year;
  return ovjdDevelopment(y)+ovjdActive(y);
}
