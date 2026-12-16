/* The regular-season ledger uses local dates, including replacement
   fixtures. Subsequent seasons reuse weekdays and alternate host teams. */
const OVJP_CAL=26;
const OVJP_CITIES=['도쿄','고시엔','나고야','히로시마','요코하마','진구','후쿠오카','기타히로시마','센다이','지바','도코로자와','오사카','오미야','기타큐슈','구마모토','히로사키','마에바시','야마가타','고베','고리야마','나하','아키타','모리오카','마쓰야마','도요하시','나가노','기후','후쿠이','이와키','구라시키','니가타'];
function ovjpDates(y,S){
  if(y<2026)return false;
  if(S===undefined){
    const L=G?.ovl?.NPB;
    S=L?.cur?.y===y?L.cur.gm:L?.h?.find(h=>h.y===y);
  }
  return S?S.jpCal===OVJP_CAL:!WORLD_BUILD&&!WORLD_WINTER&&!ovsPlateHold;
}
function ovjpStart(y){
  const ref=dnum(y,3,27);
  return ref+(8-dobj(ref).w)%7-3;
}
function ovjpGrid(y){
  const shift=Math.floor((y-2026)/2)%6;
  const slot=k=>k-k%6+(k+shift)%6;
  return OVJP_DAYS.map(row=>{
    const games=[];
    for(let i=0;i<row.length;i+=4){
      const a=slot(OVJP_SYMBOLS.indexOf(row[i])),b=slot(OVJP_SYMBOLS.indexOf(row[i+1]));
      games.push(y%2?[b,a]:[a,b]);
    }
    return games;
  });
}
function ovjpSite(y,round,k){
  if(y!==2026)return '';
  const row=OVJP_DAYS[round],i=k*4;
  return OVJP_CITIES[OVJP_SYMBOLS.indexOf(row[i+2])]+' · '+OVJP_TIMES[OVJP_SYMBOLS.indexOf(row[i+3])];
}
function ovjpPostDates(y,i){
  const end=ovjpStart(y)+OVJP_DAYS.length-1;
  const days=i===4?[16,17,19,20,21,23,24,25,27]:i%2===0?[2,3,4]:[6,7,8,9,10,11,12];
  return days.map(k=>end+k);
}
// In 2026 the finalist determines which advantage the pennant winner
// receives. The first-stage winner is not yet known when the bracket opens.
function ovjpAdvantage(ps,s){
  if(!ps.jp||s.need!==4||!s.draw||s.games.length||s.b<0)return;
  const {wins,losses}=ps.jp;
  const gap=(wins[s.a]-wins[s.b]+losses[s.b]-losses[s.a])/2;
  if(gap>=10||wins[s.b]<losses[s.b]){
    s.adv=2;s.x=2;s.need=5;
  }
}
