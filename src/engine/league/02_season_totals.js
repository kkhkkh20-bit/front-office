/* Season rows are in appearance order, including returns to a previous club.
   Imported seasons replace native rows only on the records screens. */
function impCover(rows){
  const covered=new Set();
  for(const h of rows||[])if(h.src==='import'&&!h.y2)covered.add(h.y+'|'+(h.lvl||'1군'));
  return h=>!!covered.size&&h.src!=='import'&&!h.y2&&covered.has(h.y+'|'+(h.lvl||'1군'));
}
/* cafe 12-18 (용똥이): a roster file (hub / .fopatch / Excel) gives svc and maybe imported lines (src 'import'), but no native past rows,
   so every imported regular looked like a rookie. One rule for every "new to the 1군" check (rookie award and race, rookie storyline,
   1군 debut flag, debut achievement, "데뷔 첫" mails, profile career lines). Pure: no RNG, nothing stored.
   proPre(p,y,rows) = the 1군 career before season y that the league's own rows do not hold. null when nothing was imported
   (no roster set, no imported line: every normal new-game player keeps the old rules).
   S: first season of the league's own records (roster start, else game start).
   svc: 1군 seasons credited before S. svcCredit (03_fa_eligibility) credits one season for 145+ 1군 registration days
   (before day tracking: 85 G / 260 PA, 40 G / 90 IP / 16 GS), at most one a season, in the offseason after the awards,
   so svc - (y - S) is a lower bound before y's offseason. 0 when he has native 1군 rows before S or an imported career total (the lines decide),
   and never more than the seasons since his draft year (p.draft, else the file's 지명 연도 p.rsDraft.y).
   pa/outs/data: imported 1군 lines before y (per-season and career total; native rows they replace are dropped by cov). */
const PRO_PRE_ROOKIE=2; /* two credited seasons = 290+ registered 1군 days (or 2x260 PA / 2x90 IP): far past 60 PA / 30 IP. One credit can come from summed short stints, so svc 1 stays a rookie */
function proDraftY(p){ const d=p&&(p.draft&&p.draft.y!=null?+p.draft.y:+(p.rsDraft||p.arch?.rsDraft||{}).y); return Number.isInteger(d)&&d>0?d:null; }
function proPre(p,y,rows){
  if(!p)return null; const H=rows||p.hist||[], imp=H.filter(h=>h&&h.src==='import'), rs=+(G.rosterSet&&G.rosterSet.y);
  if(!(rs>0)&&!imp.length)return null;
  const S=rs>0?rs:+G.startY>0?+G.startY:Math.max(...imp.map(h=>+(h.y2??h.y)||0))+1, play=h=>((h.pa||0)+(h.outs||0))>0;
  let pa=0,outs=0,data=false,full=false;
  for(const h of imp){ if(h.lvl&&h.lvl!=='1군'||!(h.y<y))continue; if(h.y2)full=true; if(play(h)){ data=true; pa+=h.pa||0; outs+=h.outs||0; } }
  const nat=H.some(h=>h&&h.src!=='import'&&h.lvl==='1군'&&!h.y2&&h.y<S&&play(h)), D=proDraftY(p);
  let svc=nat||full?0:Math.max(0,(+p.svc||0)-Math.max(0,y-S)); if(D!=null)svc=Math.min(svc,Math.max(0,S-D-1));
  return {S,svc,pa,outs,data,cov:impCover(H)};
}
/* entry year (the season after the draft). Draft year first (game draft, then the file's 지명 연도); else the earliest of his rows,
   p.joinY, the file's 현 구단 입단 연도 (p.rsJoin: pro entry is no later) and y-(svc-1). Played imported domestic pro rows are also evidence; a range gives only an upper bound. */
function proJoinY(p,y,rows){ const D=proDraftY(p); if(D!=null)return D+1; const J=+(p.rsJoin&&p.rsJoin.y);
  const Y=rows.filter(h=>h&&(h.src!=='import'||((!h.lvl||h.lvl==='1군'||h.lvl==='2군')&&((h.g||0)+(h.pa||0)+(h.outs||0)>0)))).map(h=>Number(h.src==='import'?(h.y2??h.y):h.y)).filter(n=>Number.isInteger(n)&&n>0);
  return Math.min(...Y.concat([p.joinY??y,y,y-Math.max(0,(p.svc||0)-1)],J>0?[J]:[])); }
/* still new by playing time before season y: at most 60 PA and 90 outs in earlier 1군 seasons (native + imported), and fewer than PRO_PRE_ROOKIE pre-record seasons */
function proNew(p,y,rows){ const B=rows||p.hist||[], pre=proPre(p,y,B); if(pre&&pre.svc>=PRO_PRE_ROOKIE)return false;
  const H=B.filter(h=>h&&h.src!=='import'&&h.lvl==='1군'&&h.y<y&&!h.y2&&!(pre&&pre.cov(h)));
  return sum(H.map(h=>h.pa||0))+(pre?pre.pa:0)<=60&&sum(H.map(h=>h.outs||0))+(pre?pre.outs:0)<=90; }
/* rookie award rule (표창규정 제7조) for season y (awards, award race): domestic, never with a pro club abroad, entry within five years, new by playing time */
function proRookie(p,y,rows){ const B=rows||p.hist||[]; return !p.foreign&&!p.ovsExp&&!(G.abroad||[]).some(a=>a.id===p.id)&&proJoinY(p,y,B)>=y-4&&proNew(p,y,B); }
/* already played in the 1군 before the league's records: an imported 1군 line with play, or a credited pre-record season */
function proDebuted(p,y){ const pre=proPre(p,y); return !!pre&&(pre.data||pre.svc>=1); }

// Find one line without allocating a filtered history. Allocate a list only for
// splits. An imported or multi-year summary never enters the live season totals.
function seasonRows(hist,y,lvl,byClub,tid,imp){
  const covered=imp&&impCover(hist);
  let first=null, rows=null;
  for(let i=0;i<hist.length;i++){
    const h=hist[i];
    if(!h||h.y!==y||h.y2||(lvl&&h.lvl!==lvl)||(byClub&&h.t!==tid))continue;
    if(imp?covered(h):h.src==='import')continue;
    if(!first)first=h;
    else (rows||(rows=[first])).push(h);
  }
  return rows||first;
}

// Read-only counting stats for decisions. The usual single row is borrowed;
// a trade or a second stint uses the same ordered addition as the full total.
function seasonCounts(p,y,lvl,tid){
  const rows=seasonRows(p.hist,y,lvl,arguments.length>3,tid,false);
  return Array.isArray(rows)?seasonAddRows(rows):rows;
}
function seasonAddRows(rows){
  const total={...rows[0]};
  for(let i=1;i<rows.length;i++)addTo(total,rows[i]);
  return total;
}
function seasonTotalT(p,y,lvl,tid,imp){
  return seasonMergeRows(seasonRows(p.hist,y,lvl,true,tid,imp),lvl,true,tid);
}
function seasonTotal(p,y,lvl,imp){
  return seasonMergeRows(seasonRows(p.hist,y,lvl,false,null,imp),lvl,false,null);
}
function seasonMergeRows(match,lvl,byClub,tid){
  if(!match)return null;
  const rows=Array.isArray(match)?match:[match], last=rows[rows.length-1];
  const total=seasonAddRows(rows);
  let pp, fielding=false, tracking=false;
  for(const h of rows){
    pp=ppMerge(pp,h.pp);
    if(h.fd)fielding=true;
    if(h.dz||h.qb||h.qp)tracking=true;
  }
  total.pp=pp;
  total.pos=pp?ppTop(pp):last.pos;
  total.t=byClub?tid:last.t;
  if(!byClub&&fielding)total.fd=fdMerge(rows.map(h=>h.fd));
  if(tracking)bxMergeTot(total,rows);
  // WAR of a split season is the sum of the individual club lines.
  if(!byClub&&lvl&&rows.length>1)Object.defineProperty(total,'parts',{value:rows});
  return total;
}
