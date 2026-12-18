/* A U-league season earns eight berths. The July open championship remains separate.
   Results, MVP, player lines, rest limits and scout observations use the normal amateur game. */
const AM_CROWN={k:'uc',n:'대학 왕중왕전',a:[8,19],b:[8,29]};
const amCrownDates=y=>[19,24,29].map(d=>dnum(y,8,d));
const amCollegeCup=k=>k==='ct'||k===AM_CROWN.k;
const amCups=()=>AM_TOURS().concat([AM_COLT,AM_CROWN]);
const amCrownOn=S=>!!S?.live&&!WORLD_BUILD&&!HSD_REPLAY&&S.y===G.year&&amOn();
/* Rank teams from unequal groups on rates. The last two places go to the best third
   places (or next best teams when a legacy save has too few groups). */
function amCrownField(S){
  if(!S?.rec)return [];
  const compare=(a,b)=>b.p-a.p||b.diff-a.diff||b.runs-a.runs||(a.n<b.n?-1:1);
  const groups=amColGroups().map(([g])=>amStand(S,g).filter(r=>r.w+r.l+r.d>0&&amOpenIn(r.n,S.y)).map((r,i)=>({
    ...r,g,rank:i+1,diff:(r.rs-r.ra)/(r.w+r.l+r.d),runs:r.rs/(r.w+r.l+r.d)
  })));
  const top=groups.flatMap(rows=>rows.slice(0,2)).sort((a,b)=>a.rank-b.rank||compare(a,b));
  const wild=groups.flatMap(rows=>rows.slice(2)).sort((a,b)=>a.rank-b.rank||compare(a,b));
  return top.concat(wild.slice(0,Math.max(0,8-top.length)));
}
function amCrownDraw(S){
  const field=amCrownField(S);
  if(field.length!==8||new Set(field.map(r=>r.n)).size!==8)return null;
  /* Protect group winners and avoid immediate rematches where possible. Only 24 assignments. */
  const seeds=[field[0],field[3],field[1],field[2]];
  let best=null, min=Infinity;
  function match(pairs,left,penalty){
    const i=pairs.length/2;
    if(!left.length){ if(penalty<min){ min=penalty; best=pairs; } return; }
    const h=seeds[i];
    for(const a of left){
      const cost=(h.g===a.g?100:0)+Math.abs(field.indexOf(h)+field.indexOf(a)-7);
      match([...pairs,h.n,a.n],left.filter(x=>x!==a),penalty+cost);
    }
  }
  match([],field.slice(4),0);
  return {k:AM_CROWN.k,n:AM_CROWN.n,cur:best,rd:[],days:amCrownDates(S.y),ch:null,ru:null,n0:8};
}
/* Expanded worlds can have a longer group schedule. Do not put a school into two
   games on one day or play a regular-season game after the championship. */
function amCollegeDays(y,S){
  const days=amLeagueDays(y,true);
  if(!amCrownOn(S))return days;
  const [start]=amTourSpan(y,AM_CROWN);
  const before=days.filter(d=>d<start);
  const needed=Math.max(0,...amColGroups().map(([,L])=>{const n=amSeasonSchools(S,L).length;return 2*(n+n%2-1);}));
  if(needed<=before.length)return before;
  const [a,b]=amTourSpan(y,AM_COLT);
  // Add Sundays first. If several expansion clubs share a region, distribute
  // extra fixtures over the entire season, reserving the July tournament.
  for(const w of [0,6,5,1,3]){
    if(before.length>=needed)break;
    const extra=[];
    for(let d=dnum(y,4,1);d<start;d++)if(dobj(d).w===w&&(d<a||d>b))extra.push(d);
    const count=Math.min(extra.length,needed-before.length);
    for(let i=0;i<count;i++)before.push(extra[Math.floor((i+.5)*extra.length/count)]);
  }
  return before.sort((a,b)=>a-b);
}
/* The first ten programs remain the legacy bootstrap. As soon as official play
   starts every U-league team (including later expansion teams) has a coach. */
function amCollegeOpen(y){
  if(!colOn()||!amOn()||y!==G.year)return null;
  const st=colEnsure();
  if(!st)return null;
  for(const a of AREA)for(const n of a.un){
    if(st.P[n])continue;
    const coach=colGenCoach(n,a.k,0);
    coach.y0=y;
    st.P[n]={n,area:a.k,y0:y,coach,hist:[]};
  }
  return st;
}
function amCrownResult(n,y){
  const h=(G.amH||[]).find(h=>h.y===y)?.ch?.uc;
  const t=(G.amL?.y===y?G.amL:G.amLp?.y===y?G.amLp:null)?.tour?.uc;
  return (h?.[0]||t?.ch)===n?2:(h?.[1]||t?.ru)===n?1:0;
}

/* A save midway through an old season can have a different schedule.
   Never crown teams while a regular-season fixture is outstanding. */
function amLeagueComplete(S){
  const days=S.clD||amCollegeDays(S.y,S), start=amCrownDates(S.y)[0];
  return amColGroups().every(([,L])=>{
    const n=amSeasonSchools(S,L).length,last=2*(n+n%2-1)-1;
    return last<0||days[last]<start&&days[last]<=S.last;
  });
}
function amCrownPreview(S){
  if(!amCrownOn(S)||S.tour.uc||S.last>G.day)return;
  if(!amLeagueComplete(S))return;
  const T=amCrownDraw(S);
  if(!T)return;
  S.tour.uc=T;
  const pairs=T.cur.flatMap((n,i)=>i%2?[]:[n+'–'+T.cur[i+1]]);
  wire('아마','대학 왕중왕전 8강 대진 확정 · '+pairs.join(' / ')+' · 8월 19일 개막');
}
