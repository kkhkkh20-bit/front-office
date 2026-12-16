/* The old fixture matrix is indexed by a shared round. The 2026 grid is
   indexed by calendar day, including blank dates. Keep the marker on both
   working and archived seasons so the old score arrays stay readable. */
const OVUS_CAL=26;
const OVUS_RIVAL=[15,17,16,19,18,20,23,24,21,22,29,28,27,25,26];
const OVUS_VENUES={
  '425:28':'멕시코시티','426:28':'멕시코시티',
  '608:14':'라스베이거스','609:14':'라스베이거스','610:14':'라스베이거스',
  '612:14':'라스베이거스','613:14':'라스베이거스','614:14':'라스베이거스',
  '813:9':'다이어스빌','823:22':'윌리엄스포트'
};
function ovusVenue(y,d,home){
  if(y!==2026)return '';
  const date=dobj(d);
  return OVUS_VENUES[date.m*100+date.d+':'+home]||'';
}
function ovusDates(y,S){
  if(y<2026)return false;
  if(S===undefined){
    const L=G?.ovl?.MLB;
    S=L?.cur?.y===y?L.cur.gm:L?.h?.find(h=>h.y===y);
  }
  if(S)return S.usCal===OVUS_CAL;
  return !WORLD_BUILD&&!WORLD_WINTER&&!ovsPlateHold;
}
function ovusStart(y){
  // Opening Wednesday, with the last game on the Sunday nearest Sep 27.
  const ref=dnum(y,9,27);
  return ref+(10-dobj(ref).w)%7-3-(OVUS_DAYS.length-1);
}
function ovgmBounds(lg,y=G.year,S){
  if(lg==='NPB'&&ovjpDates(y,S)){
    const start=ovjpStart(y);return [start,start+OVJP_DAYS.length-1];
  }
  if(lg!=='MLB'||!ovusDates(y,S))return ovgWin(y);
  const a=ovusStart(y);
  return [a,a+OVUS_DAYS.length-1];
}
// Future games use two-year cycles. Keep the real rivalries and divisions
// together, rotate slots within each division, and alternate visiting parks.
function ovusGrid(y){
  const shift=Math.floor((y-2026)/2)%5,slot=ovgmSeq(30);
  for(let i=0;i<15;i++){
    const k=i-i%5+(i+shift)%5;
    slot[i]=k;slot[OVUS_RIVAL[i]]=OVUS_RIVAL[k];
  }
  const flip=y%2;
  return OVUS_DAYS.map(day=>{
    const games=[];
    for(let i=0;i<day.length;i+=2){
      const h=slot[OVUS_SYMBOLS.indexOf(day[i])],v=slot[OVUS_SYMBOLS.indexOf(day[i+1])];
      games.push(flip?[v,h]:[h,v]);
    }
    return games;
  });
}
function ovusRoundDates(y,side,round){
  const end=ovusStart(y)+OVUS_DAYS.length-1;
  const late=side===y%2;
  const offsets=round===0?[2,3,4]:round===1?late?[6,8,10,11,13]:[6,7,9,10,12]:
    round===2?late?[15,16,18,19,20,22,23]:[14,15,17,18,19,21,22]:[26,27,29,30,31,33,34];
  return offsets.map(n=>end+n);
}
function ovusDraftDate(y){
  // Saturday before the Tuesday All-Star Game. Two rounds of decisions
  // span the weekend, with rounds 1–4 on Saturday and 5–20 on Sunday.
  return ovusStart(y)+108;
}
function ovgmDeadline(lg,y=G.year){
  if((lg==='MLB'||lg==='AAA')&&y===2026&&ovusDates(y))return dnum(y,8,3);
  return dnum(y,...OVGM_DEADLINE[lg]);
}
function ovusRange(gm){
  const counts=gm.W.map((v,c)=>ovgmGP(gm,c)),lo=Math.min(...counts),hi=Math.max(...counts);
  return lo===hi?String(hi):lo+'~'+hi;
}
