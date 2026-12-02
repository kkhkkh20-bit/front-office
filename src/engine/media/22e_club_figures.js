/* ===== Club figures (owner 12-03, FM club profile): three tiers of famous people per club =====
 Tiers, FM's Korean words and order: leg 전설적인 선수 (top; managers too) · sym 상징적인 인물 · fav 좋아하는 인물.
 Sources, read-only and computed on the fly (nothing stored, no migration):
 - starting lore (CLUB_LORE_FIGS via clubLoreFigs): fixed tiers, only in careers that took the lore;
 - retired players (G.ob) by their spell at the club: seasons, WAR, titles (ring members), awards, postseason series MVPs,
   retired number, hall of fame, fame;
 - managers and coaches from the permanent person ledger (G.plog): seasons in charge and titles.
 Speaking club legends (22d clubLegends) come from tiers leg and sym. Pure functions: no main RNG, no hashes needed. */
const FIG_TIERS=[['leg','전설적인 선수'],['sym','상징적인 인물'],['fav','좋아하는 인물']], FIG_RANK={leg:0,sym:1,fav:2}, FIG_CAP={leg:9,sym:14,fav:6};
const figTierL=k=>(FIG_TIERS.find(t=>t[0]===k)||[,''])[1];
/* titles won at the club while on the roster (ring members kept at the title) */
function figTitles(fid,tid){ let n=0; if(fid==null)return 0; for(const r of Object.values(G.champEvents||{}))if(r&&r.tid===tid&&Array.isArray(r.ringMembers)&&r.ringMembers.includes(fid))n++; return n; }
/* postseason big moments for the club: series MVP (KS counts 2), KS game MVP 0.5 */
function figMoments(fid,tid){ let n=0; if(fid==null)return 0; for(const Y of Object.values(G.psMvp||{})){ if(!Y)continue; for(const [rd,s] of Object.entries(Y.s||{}))if(s&&s.id===fid&&s.t===tid)n+=rd==='ks'?2:1; for(const r of Array.isArray(Y.g)?Y.g:[])if(Array.isArray(r)&&r[0]==='ks'&&r[2]===fid&&r[3]===tid)n+=.5; } return n; }
function figAw(fid){ const p=G.players&&G.players[fid]; if(p&&Array.isArray(p.aw))return p.aw; const a=G.arch&&G.arch[fid]; if(a&&Array.isArray(a.aw))return a.aw; const r=(G.legends||[]).find(r=>(r.pid??r.id)===fid); return r&&Array.isArray(r.aw)?r.aw:[]; }
/* one retired player's standing at one club; null when not a figure there */
function figObTier(o,tid,rn){ const c=o.tys?o.tys[tid]:(o.team===tid?{ys:o.ys,war:o.mineWar??o.war}:null); if(!c||!(c.ys>0))return null;
  const ys=c.ys, war=+c.war||0, row=(rn||[]).find(r=>(r.ob!=null&&r.ob===o.id)||(r.pid!=null&&r.pid===o.fid)), share=Math.min(1,ys/Math.max(1,o.seasons||ys));
  const ac=typeof hofAwardCounts==='function'?hofAwardCounts(figAw(o.fid)):{mvp:0,gg:0}, ti=figTitles(o.fid,tid), big=figMoments(o.fid,tid), fame=+o.fame||0;
  const S=war+ys*1.5+(row?25:0)+(o.hof?12:0)+ti*5+(ac.mvp*8+ac.gg*2)*share+big*6+Math.max(0,fame-60)*.3*share;
  const tier=(S>=95&&ys>=8)||(row&&o.hof&&ys>=10)?'leg':(ys>=6&&war>=15)||row||(o.hof&&ys>=8)?'sym':ys>=2&&(big>=1||(ti>=1&&ys>=3)||(fame>=70&&ys>=3)||S>=30)?'fav':null;
  return tier?{tier,S:+S.toFixed(1),ys,war:+war.toFixed(1),row,ti,big}:null; }
/* staff spells from the person ledger: {key:{n,tid:{mgr:{ys,ti,y0,y1},coach:{...}}}} */
function figStaffIdx(){ const L=G.plog; if(!L||!L.p)return {}; const H=(G.history||[]).filter(h=>h&&h.order&&Number.isFinite(h.d)), out={};
  const seats={}; for(const s in L.seat||{}){ const x=L.seat[s]; if(x&&x.key)(seats[x.key]=seats[x.key]||[]).push(s); }
  const keys=new Set([...Object.keys(L.p),...Object.keys(seats)]);
  for(const key of keys){ if(String(key).startsWith('me:'))continue; const E=(L.p[key]||[]).filter(e=>e&&(e.k==='start'||e.k==='end')&&e.role&&e.role!=='단장'), iv=[], open={};
    const grp=r=>r==='감독'?'mgr':'coach';
    for(const e of E){ const g=grp(e.role)+':'+e.tid; if(e.k==='start')open[g]=e.d; else { iv.push({g,a:open[g]??-Infinity,b:e.d}); delete open[g]; } }
    for(const g in open)iv.push({g,a:open[g],b:Infinity});
    for(const s of seats[key]||[]){ const tid=+s.split(':')[0], g=(s.split(':')[1]==='mgr'?'mgr':s.split(':')[1]==='c'?'coach':null); if(!g)continue; const k=g+':'+tid; if(!iv.some(x=>x.g===k&&x.b===Infinity))iv.push({g:k,a:-Infinity,b:Infinity}); }
    for(const x of iv){ const [g,t]=x.g.split(':'), tid=+t; const Y=H.filter(h=>h.d-30>=x.a&&h.d-30<=x.b); if(!Y.length)continue;
      const P=out[key]=out[key]||{n:(L.n||{})[key]||null}; const T=(P[tid]=P[tid]||{}), R=T[g]=T[g]||{ys:0,ti:0,pn:0,y0:null,y1:null,now:false,ys_:{}};
      for(const h of Y){ if(R.ys_[h.y])continue; R.ys_[h.y]=1; R.ys++; if(h.champ===tid)R.ti++; if(h.order[0]&&h.order[0].tid===tid)R.pn++; R.y0=R.y0==null?h.y:Math.min(R.y0,h.y); R.y1=R.y1==null?h.y:Math.max(R.y1,h.y); }
      if(x.b===Infinity)R.now=true; } }
  return out; }
function figStaffTier(R,g){ if(!R)return null; if(g==='mgr'){ const S=R.ys*4+R.ti*14+R.pn*4; const tier=R.ti>=3||(R.ti>=2&&R.ys>=6)?'leg':(R.ti>=1&&R.ys>=3)||R.ys>=8||R.ti>=2?'sym':R.ti>=1||R.ys>=5?'fav':null; return tier?{tier,S}:null; }
  const S=R.ys*2+R.ti*3; const tier=R.ys>=14?'sym':R.ys>=8?'fav':null; return tier?{tier,S}:null; }
let _figC=null;
function figCache(){ const key=[G.day,(G.ob||[]).length,(G.legends||[]).length,G.plog&&G.plog.p?Object.keys(G.plog.p).length:0,(G.history||[]).length,(G.retNos||[]).length].join(':');
  if(!_figC||_figC.g!==G||_figC.k!==key)_figC={g:G,k:key,m:{},staff:null}; return _figC; }
/* all figures of a club, grouped order (tier, then score), capped per tier. Read-only: never creates state. */
function clubFigures(tid){ if(tid==null||typeof G==='undefined'||!G||!team(tid))return []; const C=figCache(); if(C.m[tid])return C.m[tid];
  const L=[], T=tshort(tid);
  let lore=[]; try{ lore=typeof clubLoreFigs==='function'?clubLoreFigs(tid):[]; }catch(e){}
  lore.forEach((p,i)=>{ const ry=(String(p.career||'').match(/(\d{4})년 은퇴/)||[])[1], ends=[...String(p.career||'').matchAll(/(\d{4})(?:–(\d{4}))?/g)].map(m=>+(m[2]||m[1]));
    L.push({id:p.id,src:'lore',name:p.name,role:p.role||'선수',pos:p.pos||'',tier:p.tier,years:p.career||'',sum:p.summary||'',no:p.no??null,retNo:!!p.retiredNo,hof:false,ys:null,war:null,
      retY:ry?+ry:(ends.length?Math.max(...ends):null),score:({leg:100,sym:60,fav:30}[p.tier]||0)+(p.retiredNo?5:0)-i*.01}); });
  const rn=typeof retNosOf==='function'?retNosOf(tid):[], byKey={};
  for(const o of G.ob||[]){ let f=null; try{ f=figObTier(o,tid,rn); }catch(e){} if(!f)continue;
    const age=Number.isFinite(o.age)&&Number.isFinite(o.retY)?o.age+(G.year-o.retY):null;
    const x={id:o.id,src:'ob',ob:o.id,name:o.name,role:'선수',pos:o.pos||'',tier:f.tier,years:`${T} ${f.ys}시즌${o.retY!=null?` · ${o.retY}년 은퇴`:''}`,sum:'',no:f.row?f.row.no:(Number.isInteger(o.no)?o.no:null),
      retNo:!!f.row,hof:!!o.hof,ys:f.ys,war:f.war,ti:f.ti,big:f.big,retY:o.retY??null,age,score:f.S};
    x.sum=[f.ti?`우승 ${f.ti}회`:'',f.big?'가을 무대의 해결사':'',x.war!=null?`${T} WAR ${x.war}`:''].filter(Boolean).join(' · ');
    L.push(x); byKey[typeof o.fid==='number'?'pl:'+o.fid:'ob:'+o.id]=x; }
  if(!C.staff){ try{ C.staff=figStaffIdx(); }catch(e){ C.staff={}; } }
  for(const key in C.staff){ const P=C.staff[key], Q=P[tid]; if(!Q||!P.n)continue;
    for(const g of ['mgr','coach']){ const R=Q[g], f=figStaffTier(R,g); if(!f)continue; const role=g==='mgr'?'감독':'코치', yrs=`${T} ${role} ${R.y0===R.y1?R.y0:R.y0+'–'+(R.now?'':R.y1)}`;
      const sum=[`${R.ys}시즌`,R.ti?`우승 ${R.ti}회`:'',R.pn&&!R.ti?`정규시즌 1위 ${R.pn}회`:''].filter(Boolean).join(' · ');
      const ob=byKey[key]; if(ob){ ob.role='선수·'+role; ob.years+=` · ${yrs}`; ob.sum=[ob.sum,`${role} ${sum}`].filter(Boolean).join(' · '); if(FIG_RANK[f.tier]<FIG_RANK[ob.tier])ob.tier=f.tier; ob.score+=f.S; continue; }
      L.push({id:'fig:'+key+':'+g,src:'staff',key,name:P.n,role,pos:role,tier:f.tier,years:yrs,sum,no:null,retNo:false,hof:false,ys:R.ys,war:null,ti:R.ti,retY:R.now?null:R.y1,score:f.S,now:R.now}); } }
  /* where they are now */
  let seat={}; try{ const S=typeof plSeats==='function'?plSeats():{}; for(const s in S){ const x=S[s]; if(x&&x.key&&!String(x.key).startsWith('me:'))seat[x.key]=`${tshort(+s.split(':')[0])} ${plRoleL(s)}`; } }catch(e){}
  for(const x of L){ if(x.src==='ob'){ const o=(G.ob||[]).find(q=>q.id===x.ob); let w=null; try{ w=o&&typeof obWhere==='function'?obWhere(o):null; }catch(e){} if(w&&['mgr','gm','coach','scout','front'].includes(w.k))x.busy=w.t; else if(w&&w.t)x.now=w.t; }
    else if(x.src==='staff'){ x.busy=seat[x.key]||null; x.now=null; } }
  L.sort((a,b)=>FIG_RANK[a.tier]-FIG_RANK[b.tier]||b.score-a.score||String(a.id).localeCompare(String(b.id)));
  const n={leg:0,sym:0,fav:0}, out=L.filter(x=>++n[x.tier]<=FIG_CAP[x.tier]);
  return (C.m[tid]=out); }
/* grouped: [[key,label,rows]] */
function clubFigGroups(tid){ const L=clubFigures(tid); return FIG_TIERS.map(([k,l])=>[k,l,L.filter(x=>x.tier===k)]); }
