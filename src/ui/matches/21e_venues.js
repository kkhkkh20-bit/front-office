// Snapshot the match-day configuration for rendering. Never initialise a
// stadium, finish construction or change attendance while opening a replay.
function castVenue(g){
  if(g.special){
    const camp=g.special.type==='camp',level=camp?1:5;
    return {name:camp?g.special.site||'스프링캠프 훈련장':g.kind||'국제대회 야구장',dome:false,kind:'pro',
      cap:camp?3200:32000,att:null,levels:{seat:level,prem:level,fnb:level,vis:level,turf:level},
      // Both exhibition formats simulate at a neutral park, even if the
      // listed home team is a domestic club with a different stadium.
      dim:bpDim(null)};
  }

  const tid=g.home,T=G.teams[tid]||{},S=T.stad||{},day=g.day??G.day;
  const base=STAD_NM[tid]||(T.city||T.nick||'홈')+' 야구장',defaultDome=/돔/.test(base);
  const names=[...(S.names||[])].sort((a,b)=>a.until-b.until);
  const days=[...(S.opens||[]),S.opened,S.reloc?.d,...names.filter(h=>h.open).map(h=>h.until)]
    .filter(Number.isFinite).sort((a,b)=>a-b);
  const start=days.filter(d=>d<=day).at(-1)??-Infinity,end=days.find(d=>d>day)??Infinity;
  const old=end<Infinity||(!names.length&&S.built>dobj(day).y);
  const name=names.find(h=>day<h.until)?.n||(old?base:S.name||base);
  // An active stadium's display name is editable and does not install a roof.
  // For older parks use the original configuration or the archived opening name.
  const initialName=names.find(h=>start<h.until)?.n;
  const dome=old?(start===-Infinity?defaultDome:/돔/.test(initialName||name)):
    S.dome!=null?!!S.dome:S.nk==='dome'||!S.built&&defaultDome;
  const levels={};
  for(const k of ['seat','prem','fnb','vis','turf'])levels[k]=Math.max(1,Math.min(12,!old&&+S.lv?.[k]||2));
  const standard={lf:98,cf:121,rf:98,wl:3,wc:3,wr:3};
  const initial=start!==-Infinity&&start===S.reloc?.d?standard:
    STAD_DIM[tid]||(start!==-Infinity&&Number.isInteger(tid)?STAD_DIM[0]:standard);
  const changes=(S.fenceH||[]).filter(x=>Number.isFinite(x.d)&&x.d>=start&&x.d<end)
    .sort((a,b)=>a.d-b.d);
  const last=changes.filter(x=>x.d<=day).at(-1),later=changes.find(x=>x.d>day);
  const dim={...initial,...(later?.from||last?.to||(!old&&S.dim))};
  for(const k in standard)dim[k]=Number.isFinite(+dim[k])&&+dim[k]>0?+dim[k]:standard[k];
  // Recorded capacity includes closed seats. Reading a missing record through
  // stadOf() would create a stadium in the save just by opening this replay.
  let cap=+g.cap;
  if(!(cap>0)){
    cap=+(!old&&S.cap)||STAD_CAP[tid]||17000;
    if(!old&&S.lv&&typeof stadXpSeats==='function'&&typeof stadPower==='function')
      cap+=stadXpSeats(S,day)-(stadPower(levels.prem)-2)*300;
  }
  return {name,dome,cap:Math.round(cap),levels,dim,att:g.att??null,kind:'pro'};
}
function castMountOptions(g){
  return {day:g.special?.type==='camp'||[0,6].includes(dobj(g.day).w),venue:castVenue(g)};
}
function castStandInfo(venue){
  const {dim:d,cap,att,dome}=venue;
  const seats=cap.toLocaleString('ko-KR')+'석',fans=att==null?'':Number(att).toLocaleString('ko-KR')+'명 / ';
  return `<div class="cs-venue-facts"><b>${esc(venue.name)}</b><span>${dome?'돔':'야외'} · ${fans+seats}</span>
    <span>담장 거리　${esc([d.lf,d.cf,d.rf].join(' · '))} m</span>
    <span>담장 높이　${esc([d.wl,d.wc,d.wr].join(' · '))} m</span>
    <small>좌익 · 중앙 · 우익 순</small></div>`;
}
