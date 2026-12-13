/* Read-only report from the regular-season checkpoints produced by lib/stat-real-1213.js.
   node tools/report-stat-real-1213.cjs /tmp/season-dir [dist/engine.js] > /tmp/summary.json */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const [dir,file='dist/engine.js']=process.argv.slice(2);
function summarize(sample){
  G=sample.game;
  const y=G.year,b=sample.box,teams=Object.keys(b.teams).length,games=b.games;
  const total=(L,k)=>L.reduce((n,h)=>n+(h[k]||0),0);
  const sumBy=(L,f)=>L.reduce((n,h)=>n+f(h),0);
  const aggregate=(L,Z)=>Object.fromEntries(Object.keys(Z).map(k=>[k,total(L,k)]));
  const dist=L=>{
    const a=L.slice().sort((a,b)=>a-b);
    if(!a.length||a.some(x=>!Number.isFinite(x)))throw Error('Missing or nonfinite sample');
    const q=p=>a[Math.ceil(p*a.length)-1];
    return {n:a.length,min:a[0],p10:q(.1),p90:q(.9),max:a.at(-1),sum:sum(a)};
  };
  const bats=Object.values(b.bat),arms=Object.values(b.pit);
  const B=aggregate(bats,ZB),P=aggregate(arms,ZP);
  const source=y1Rows(y).filter(r=>!r.h.pre),bat=source.filter(r=>!r.isP).map(r=>r.h),pit=source.filter(r=>r.isP).map(r=>r.h);
  const players=Object.values(G.players).concat(Object.values(G.arch||{}).filter(a=>!G.players[a.id]).map(a=>archP(a)));
  const war=[],field=[],qualified=[],wrc=[],byClub={};
  for(const p of players){
    let value=0,oaa=0,drs=0,ch=0;
    const pa={};
    for(const [h,q] of twRowsBoth(p)){
      if(h.src==='import'||h.y!==y||h.pre||h.y2||h.lvl!=='1군')continue;
      if(!q.isP)pa[h.t]=(pa[h.t]||0)+(h.pa||0);
      value+=warOf(h,q);
      const d=dzSeason(h);
      if(d){ch+=d.ch+d.ad+d.sb+d.cs;oaa+=d.oaa;drs+=d.drs;}
    }
    const club=Object.keys(pa).sort((a,b)=>pa[b]-pa[a])[0],h=b.bat[p.id];
    if(h&&b.teams[club]&&h.pa>=Math.round(3.1*b.teams[club])){
      qualified.push(bRate(h));
      wrc.push(wrcPlus({...h,y,lvl:"1군"},y));
      byClub[club]=(byClub[club]||0)+1;
    }
    if(ch)field.push({oaa,drs});
    if(b.bat[p.id]||b.pit[p.id])war.push(value);
  }
  const leader=k=>bats.reduce((a,h)=>h[k]>a[k]?h:a);
  const rates=bRate(B),pitch=pRate(P);
  const lg=warLeague(y,'1군'),batRep=B.pa/300;
  const pitRep=sumBy(pit,h=>h.outs/27*(.03+.09*(h.g?h.gs/h.g:0)));
  const batResidual=sumBy(bat,h=>warBatRuns(h,lg))/lg.rpw;
  const fieldResidual=sumBy(bat,h=>warFieldRuns(h))/lg.rpw;
  const phys=Object.keys(B).filter(k=>!['g','e'].includes(k));
  const discrepancies={};
  for(const [src,k,v] of [...phys.map(k=>[bat,k,B[k]]),...['outs','er','h','hr','so','bb','hbp'].map(k=>[pit,k,P[k]]),[pit,'w',total(arms,'wins')],[pit,'sv',total(arms,'saves')]]){
    const diff=total(src,k)-v;
    if(diff)discrepancies[(src===bat?'bat.':'pit.')+k]=diff;
  }
  return {y,calls:sample.calls,games,teams,teamGames:b.teams,byClub,rates,wrc,hrTotal:B.hr,rbiTotal:B.rbi,rbiHR:leader("rbi").hr,bip:B.ab-B.so-B.hr+B.sf,hrPA:leader("hr").pa,rbiPA:leader("rbi").pa,
    win9:arms.filter(x=>x.wins===9).length,starts25:pit.filter(x=>x.gs>=25).length,
    avg290:qualified.filter(x=>x.avg>=.29&&x.avg<.3).length,
    closers20:arms.filter(x=>x.saves>=20).length,

    tails:Object.fromEntries(Object.keys(rates).map(k=>[k,dist(qualified.map(r=>r[k]))])),
    hr:Math.max(...bats.map(x=>x.hr)),rbi:Math.max(...bats.map(x=>x.rbi)),above300:qualified.filter(x=>x.avg>=.3).length,
    pitch,ten:arms.filter(x=>x.wins>=10).length,sv:Math.max(...arms.map(x=>x.saves||0)),
    oaa:dist(field.map(x=>x.oaa)),drs:dist(field.map(x=>x.drs)),errors:b.errors,
    war:dist(war),batResidual,fieldResidual,batRep,pitRep,repPct:.5-(batRep+pitRep)/(2*games),
    rpg:b.runs/(2*games),minutes:b.min/games,pitches:b.pc/games,sb:B.sb/(B.sb+B.cs),
    attempts:B.sb+B.cs,pa:B.pa,paDen:B.ab+B.bb+B.hbp+B.sf,ballRuns:B.r,scoreRuns:b.runs,
    rpa:lgBat(y,'1군').rpa,actualRpa:b.runs/B.pa,lgRpg:lg.rpg,lgOps:G.lg[y]?.ops,
    historyErrors:total(bat,'e')+total(pit,'e'),discrepancies};
}
const src=fs.readFileSync(file,'utf8');
const out=[];
for(const f of fs.readdirSync(dir).sort()){
  const match=/^seed-(\d+)-regular-(\d+)\.json\.gz$/.exec(f);
  if(!match)continue;
  const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir,f))));
  const run=new Function('sample','Math',src+'\nreturn ('+summarize.toString()+')(sample)');
  out.push({seed:+match[1],...run(data,Object.assign(Object.create(Math),{random(){throw Error('RNG in report');}}))});
}
console.log(JSON.stringify(out,null,2));
