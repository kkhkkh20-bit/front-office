/* Season rows are in appearance order, including returns to a previous club.
   Imported seasons replace native rows only on the records screens. */
function impCover(rows){
  const covered=new Set();
  for(const h of rows||[])if(h.src==='import'&&!h.y2)covered.add(h.y+'|'+(h.lvl||'1군'));
  return h=>!!covered.size&&h.src!=='import'&&!h.y2&&covered.has(h.y+'|'+(h.lvl||'1군'));
}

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
