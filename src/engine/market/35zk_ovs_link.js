/* 12-17 one career across leagues (cafe 단장님입니다): a player who leaves our league for an overseas club keeps his id in
   G.abroad (the same id as G.players and G.arch), so the archive card, the overseas card and a later return read one person.
   An old save whose overseas record carries another id gets a.kid (our-league id) from a deterministic match (ovsLinkMigrate).
   Everything else here is read-only: no RNG, nothing stored. */
const ovsKid=a=>a?(a.kid??a.id):null;
function ovsAbroadOf(id){ if(id==null)return []; const s=String(id); return (G.abroad||[]).filter(a=>String(a.id)===s||(a.kid!=null&&String(a.kid)===s)); }
/* The overseas season in progress, exactly as the overseas card shows it (hash-based weekly share, no RNG). */
function ovsLiveLine(a){ if(!a||a.back||a.end!=null)return null; let c=null; try{ c=ovqLine(a); }catch(e){ return null; } return c&&c.live&&!(a.lines||[]).some(l=>l.y===c.y)?c:null; }
/* Our-league id for any id an overseas card opens with. */
function ovsLinkKid(id){ if(id==null)return null; const s=String(id), a=(G.abroad||[]).find(x=>String(x.id)===s&&x.kid!=null); return a?a.kid:id; }
/* Our-league seasons by year, level and club (1군 / 2군), from the active player or the archive card. */
function ovsCareerDom(kid){ const p=G.players?.[kid], A=G.arch?.[kid], isP=!!(p?p.isP:A?.isP); let H=[];
  if(p&&Array.isArray(p.hist))H=p.hist.filter(h=>h&&h.src!=='import'&&!h.y2&&h.t!=null&&(h.lvl==='1군'||h.lvl==='퓨처스'));
  else if(A)H=(A.rows||[]).map(r=>({...archFull(r),lvl:'1군'})).concat(archFuturesRows(A).map(r=>({...archFull(r),lvl:'퓨처스'}))).filter(h=>h.t!=null);
  const M=new Map(); for(const h of H){ if(!((h.g||0)+(h.pa||0)+(h.outs||0)+(h.bf||0)))continue; const k=h.y+':'+h.lvl+':'+h.t; let r=M.get(k); if(!r){ r={y:+h.y,dom:1,lvl:h.lvl==='1군'?'1군':'2군',t:h.t,h:Object.assign({},isP?ZP:ZB,{y:+h.y,lvl:h.lvl,t:h.t})}; M.set(k,r); } addTo(r.h,h); }
  return [...M.values()]; }
/* One career table: our-league seasons + overseas seasons (before joining from an overseas roster, after leaving, the current one live), oldest first.
   Within a year the departure order holds: an overseas season before our club came first, our seasons, then the season abroad after leaving. */
function ovsCareerRows(id){ const kid=ovsLinkKid(id), dom=ovsCareerDom(kid), A=ovsAbroadOf(kid), ovs=[], seen=new Set(), key=l=>l.y+':'+ovsParts(l).map(q=>ovsCandLvlOf(q.lvl??q.l)+':'+(q.c??'')).sort().join('|');
  for(const a of A){ for(const l of a.lines||[]){ const k=key(l); if(seen.has(k))continue; seen.add(k); ovs.push({y:+l.y,ovs:1,l,rank:l.y>=(a.y??0)?2:0}); } const c=ovsLiveLine(a); if(c&&!seen.has(key(c))){ seen.add(key(c)); ovs.push({y:+c.y,ovs:1,l:c,live:1,rank:2}); } }
  let w=null; try{ w=typeof wpsGet==='function'?wpsGet(kid):null; }catch(e){} if(w&&w.toKbo!=null&&Array.isArray(w.L)){ const first=dom.length?Math.min(...dom.map(r=>r.y)):Infinity; for(const l of wpsLines(w)){ if(!l||l.live||l.y>first)continue; const k=key(l); if(seen.has(k))continue; seen.add(k); ovs.push({y:+l.y,ovs:1,l,rank:0,pre:1}); } }
  const rows=[...dom.map(r=>({...r,rank:1})),...ovs].sort((x,z)=>x.y-z.y||x.rank-z.rank);
  return {kid,rows,dom:dom.length,ovs:ovs.length}; }
/* Old saves: an overseas record whose id has no player or archive card is linked to the one archive card with the same name,
   pitcher/batter side, foreign kind and departure year whose age (birth year) matches; nationality must agree when both are known.
   Ambiguous or missing matches stay as they are. Idempotent, RNG-free. */
function ovsLinkMigrate(){ if(!G||!Array.isArray(G.abroad)||!G.arch)return 0; let n=0; const taken=new Set(G.abroad.map(a=>String(ovsKid(a))));
  const arch=Object.values(G.arch);
  for(const a of G.abroad){ if(a.kid!=null||G.players?.[a.id]||G.arch[a.id]||!a.name||!Number.isFinite(a.y))continue;
    const nat=a.fr?.nat||a.nat||null;
    const C=arch.filter(A=>A&&A.name===a.name&&!!A.isP===!!a.isP&&(A.foreign||null)===(a.foreign||null)&&A.y===a.y&&Number.isFinite(A.age)&&A.age===a.age&&!(nat&&A.nat&&A.nat!==nat)&&!taken.has(String(A.id))&&!G.players?.[A.id]);
    if(C.length!==1)continue; a.kid=C[0].id; taken.add(String(a.kid)); n++; }
  return n; }
