/* ===== Active fans, last 30 game days (cafe request 12-13) =====
   G.fan30 = {y, d:[day...], g:<league games played at the last snapshot>, v:{tid:[active fans|null...]}, u:[[tid,pop,win,mood,star,sub]...]}
   - One snapshot per game day of the regular season (when the league games total grew since the last one), plus a baseline on opening day.
     Taken in processDay before that day's games, so a snapshot holds the state after the previous day's games. Capped at FAN30_CAP entries.
   - Active fans = the estimated fans of 관중·팬 현황 (city fans shared by the clubs in that city, fanSeasonRows) x the club-level demand terms of the
     attendance model (attOf): 구단 인기 (t.pop), season win% (shrunk: (W+5)/(W+L+10)), fan mood (prOf: own and left clubs), star pull (starAttM, recomputed here
     without its per-day cache so attendance stays identical). Same formula for every club (parity). Each term is 1 for an average club.
   - u: the user club's terms (x1000) and YouTube subscribers, for the cause breakdown.
   - Pure reads + one write to G.fan30. No RNG. Off during buildWorld. Old saves start collecting from load (no back-fill); a new season starts over. */
const FAN30_CAP=60, FAN30_N=30;
/* 12-16: x the club's regional fan ratio (88d fmRatio, 1 until the first season end) */
function fan30Base(t){ const c=t&&popCity(t.city); if(!c)return null; const b=10000*popFans(c)/Math.pow(Math.max(1,popClubs(t.city).length),.6), r=fmRatio(t.id); return r===1?b:b*r; }
/* win% shrunk toward .500 by 10 games: no jump at the attendance model's 10-game threshold, so early-season fans move gradually */
function fan30Wp(tid){ const r=G.sea&&G.sea.rec&&G.sea.rec[tid]; return r?((r.w||0)+5)/((r.w||0)+(r.l||0)+10):.5; }
/* starAttM without the per-day cache */
function fan30Star(tid){ return starAttendance(tid); }
function fan30Parts(tid){ const t=team(tid), P=prOf(tid); return {pop:(.82+.3*(t.pop??1))/1.12, win:(.9+(fan30Wp(tid)-.5)*1.3)/.9, mood:P?.9+P.fan/500:1, star:fan30Star(tid)}; }
function fan30Now(tid){ const t=team(tid), b=fan30Base(t); if(b==null)return null; const p=fan30Parts(tid); return Math.round(b*p.pop*p.win*p.mood*p.star); }
function fan30Games(){ const R=(G.sea&&G.sea.rec)||{}; let n=0; for(const k in R){ const r=R[k]; if(r)n+=(r.w||0)+(r.l||0)+(r.t||0); } return n; }
function fan30Daily(){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return; const c=G.cal; if(!c||G.day<c.open||G.day>c.end+1)return;
  let F=G.fan30; if(!F||F.y!==G.year)F=G.fan30={y:G.year,d:[],g:null,v:{},u:[]};
  const tot=fan30Games(); if(F.g!=null&&tot<=F.g)return; if(F.d.length&&F.d[F.d.length-1]===G.day)return;
  const n=F.d.length; F.d.push(G.day); F.g=tot;
  // All clubs are sampled at the same instant. Membership is fixed here.
  pofHold(()=>{
    for(const t of G.teams){
      const A=F.v[t.id]||(F.v[t.id]=Array(n).fill(null));
      while(A.length<n)A.push(null);
      A.push(fan30Now(t.id));
    }
  });
  for(const k in F.v)while(F.v[k].length<F.d.length)F.v[k].push(null); /* a club no longer in the league */
  if(!G.unemp&&team(G.user)){ const p=fan30Parts(G.user), q=x=>Math.round(x*1000); F.u.push([G.user,q(p.pop),q(p.win),q(p.mood),q(p.star),Math.round((G.fanOps&&G.fanOps.sub)||0)]); } else F.u.push(null);
  if(F.d.length>FAN30_CAP){ const k=F.d.length-FAN30_CAP; F.d.splice(0,k); F.u.splice(0,k); for(const id in F.v)F.v[id].splice(0,k); } }
/* Read: per club change over the last FAN30_N game days (or fewer when fewer were collected). Rows sorted by % change. Pure. */
function fan30Rows(){ const F=G.fan30; if(!F||F.y!==G.year||F.d.length<2)return null; const n=F.d.length, i0=Math.max(0,n-1-FAN30_N);
  const rows=G.teams.map(t=>{ const A=F.v[t.id]||[]; let j=i0; while(j<n-1&&A[j]==null)j++; const a=A[j], b=A[n-1];
    if(a==null||b==null||j>=n-1)return {id:t.id,now:b??null,d:null,pct:null};
    return {id:t.id,now:b,from:a,d:b-a,pct:a?(b-a)/a*100:null,d0:F.d[j]}; });
  const R=rows.filter(r=>r.pct!=null).sort((x,y)=>y.pct-x.pct||y.d-x.d||x.id-y.id); R.forEach((r,i)=>{ r.rk=i&&r.pct===R[i-1].pct&&r.d===R[i-1].d?R[i-1].rk:i+1; });
  return {rows:[...R,...rows.filter(r=>r.pct==null)],from:F.d[i0],to:F.d[n-1],days:n-1-i0}; }
/* User club causes over the same window: share of the change by term (log split), and subscriber change. null when the user club changed in between. */
function fan30Causes(){ const F=G.fan30; if(G.unemp||!F||F.y!==G.year||F.d.length<2)return null;
  const n=F.d.length, j=Math.max(0,n-1-FAN30_N);
  /* The ranking covers the full window. A shorter stint would give its breakdown a different total. */
  for(let i=j;i<n;i++)if(F.u?.[i]?.[0]!==G.user)return null;
  const a=F.u[j], b=F.u[n-1], A=F.v[G.user]||[], fa=A[j], fb=A[n-1]; if(fa==null||fb==null)return null;
  const keys=['pop','win','mood','star'], lr=keys.map((k,i)=>Math.log(b[i+1]/a[i+1])), tot=lr.reduce((s,x)=>s+x,0), d=fb-fa;
  const L=Math.abs(tot)>1e-6?d/tot:fa; /* log mean of the two values (LMDI): parts add up to the change and stay bounded when terms cancel */
  const parts=keys.map((k,i)=>({k,v:Math.round(L*lr[i])})); const other=d-parts.reduce((s,x)=>s+x.v,0); /* rounding and city base (year turn only) */
  return {d,parts,other,sub:b[5]-a[5],subNow:b[5]}; }
