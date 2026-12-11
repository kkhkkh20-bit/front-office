/* ===== Player bonds 인연 (owner 12-04 "인연·사건 연결": 동기·선후배·라이벌·스승) =====
 Derived on demand from data the save already has; one index per day/roster signature (bondIdx). Stored only:
  - p.bdC={k,n,y,t,r}: the 2nd-team coach of the last season a young player (<=24) spent developing in the futures league (bondSeason)
  - G.bdE={y,u:{},a:{},seen:[]}: this season's event counters (rate caps) and pairs already announced
 bonds(p) -> [{k,ks,id,pid,n,label,why,link}] merged per person. k (primary) / ks (all):
  dong 동기 (same school, same birth year) · sun 선배 / hoo 후배 (same school, 1-3 years apart) · riv 라이벌 · tch 스승 · pup 제자.
  Rivals: same position group, birth years within 1, and the same draft class in round 1-2 (first-pick/territorial = round 1)
  or the same U-18 squad, or both among the 3 best (potential >= BD_RIV_POT) of one birth year at that group; each player keeps at most 2, matched greedily by closeness (symmetric by construction).
  스승: veteran mentor (84b 'men' pairs), the 2nd-team coach in p.bdC, or his high-school coach if still at the school and there since before he graduated.
 Family ties (p.fam, separate work) slot in through BOND_SRC: push a function p=>[{k:'fam',id,pid,n,label,why,link}].
 Effects (every club the same; off in WORLD_BUILD and before the first processed day, so a new game's world is unchanged; no main R()):
  - weekly morale in season: +BD_MOR per bonded teammate (동기·선후배·스승·제자), max BD_MOR_CAP (29_mood moraleWeek, shows as a 기분 reason)
  - game: facing the club of his rival, a hashed focus swing uniform in [-BD_RIV,+BD_RIV] rating points (mean 0) for that day (06_game boostOf)
  - FA club appeal: +BD_FA per 동기/스승 at the club (max BD_FA_MAX); -BD_FA_RIV when his rival is that club's regular in his spot (58_champion faAppeal)
  - reunion (move to a club with his 동기/스승/제자): both +BD_REU morale once; graph pair +4 (동기)
  - season end: 동기 teammates +4 in the person graph ('bdd'), 2nd-team coach and pupil +5 ('bdc'): shows in 좋아하는 인물
 Events (few, capped per season): reunion news (our club 4 / league wire 4, stars only), pupil's 1군 debut (ours 3 / league 2).
 Rival note before games: UI only (19b ibdOpp) via bondRivMeet. */
const BD_MOR=.12, BD_MOR_CAP=.3, BD_RIV=.6, BD_FA=.015, BD_FA_MAX=.03, BD_FA_RIV=.02, BD_REU=2;
const BD_RIV_POT=56; /* strong enough to be a same-age rival (internal potential, about 68 on screen) */
const BD_CAP={u:{reu:4,deb:3},a:{reu:4,deb:2}};
const BOND_SRC=[]; /* extension point: family ties etc. */
const BOND_L={dong:'동기',sun:'선배',hoo:'후배',riv:'라이벌',tch:'스승',pup:'제자',fam:'가족'};
const BOND_ORD=['fam','tch','pup','dong','riv','sun','hoo'];
function bondOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&!!G&&!!G.teams&&!!G.aiTruth&&!G.bdOff; }
let _bdSchSet=null;
function bondSchLv(n){ if(!_bdSchSet){ _bdSchSet=new Map(); for(const a of AREA){ for(const s of a.hs)_bdSchSet.set(s,'hs'); for(const s of a.un||[])_bdSchSet.set(s,'un'); } } return _bdSchSet.get(n)||null; }
/* original school (not the cosmetic edit, so renaming cannot make bonds) */
function bondSch(p){ if(!p||p.foreign)return null; let n=null; try{ n=homeSchool0(p); }catch(e){} const lv=n&&bondSchLv(n); return lv?{n,lv}:null; }
const bondIn=p=>!!p&&!p.retired&&!p.foreign&&!p.prospect&&!p.fdPool&&p.age!=null;
const bondPG=p=>p.isP?'P':p.pos==='C'?'C':['1B','2B','3B','SS'].includes(p.pos)?'IF':'OF';
let _bdI=null;
function bondSig(){ return G.year+':'+G.day+':'+(G.mvN||0)+':'+G.nextId+':'+(G.relSea||0)+':'+(G.bdE&&G.bdE.seen?G.bdE.seen.length:0); }
function bondIdx(){ const sig=bondSig(); if(_bdI&&_bdI.g===G&&_bdI.sig===sig)return _bdI;
  const S=new Map(), me=new Map(), pool=[];
  for(const p of Object.values(G.players||{})){ if(!bondIn(p))continue; const by=bdYear(p); if(by==null)continue; pool.push(p); const s=bondSch(p); if(!s)continue;
    me.set(p.id,{s:s.n,lv:s.lv,by}); let m=S.get(s.n); if(!m)S.set(s.n,m=new Map()); let L=m.get(by); if(!L)m.set(by,L=[]); L.push(p.id); }
  /* rivals */
  const grp=new Map(), put=(k,p)=>{ let L=grp.get(k); if(!L)grp.set(k,L=[]); L.push(p); };
  for(const p of pool){ const g=bondPG(p), d=p.draft; if(d&&d.y!=null&&(d.terr||d.pri||(d.rd>=1&&d.rd<=2)))put('d:'+d.y+':'+(d.terr||d.pri?1:d.rd)+':'+g,p); if(p.u18)put('u:'+p.u18+':'+g,p); }
  { const A=new Map(); for(const p of pool){ if((p.pot||0)<BD_RIV_POT)continue; const k='g:'+bdYear(p)+':'+bondPG(p); let L=A.get(k); if(!L)A.set(k,L=[]); L.push(p); } /* the strongest of one birth year at one position group (also covers the founding world, which has no draft class or U-18 record) */
    for(const [k,L] of A){ L.sort((a,b)=>(b.pot||0)-(a.pot||0)||a.id-b.id); for(const p of L.slice(0,3))put(k,p); } }
  const cand=new Map();
  for(const [k,L] of grp){ if(L.length<2)continue; L.sort((a,b)=>a.id-b.id); for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){ const a=L[i],b=L[j], dy=Math.abs(bdYear(a)-bdYear(b)); if(dy>1)continue;
      const s=Math.abs((a.pot||0)-(b.pot||0))+(a.pos===b.pos?0:2)+dy*2+(k[0]==='g'?3:0), pk=a.id+'|'+b.id, o=cand.get(pk); if(!o||s<o.s)cand.set(pk,{a:a.id,b:b.id,s,w:k}); } }
  const riv=new Map(), rn=id=>(riv.get(id)||[]).length;
  for(const c of [...cand.values()].sort((x,y)=>x.s-y.s||x.a-y.a||x.b-y.b)){ if(rn(c.a)>=2||rn(c.b)>=2)continue; for(const [x,y] of [[c.a,c.b],[c.b,c.a]]){ let L=riv.get(x); if(!L)riv.set(x,L=[]); L.push({id:y,w:c.w}); } }
  /* veteran mentor pairs from the person graph (84b relMentorYear) */
  const men=new Map(), addM=(id,o)=>{ let L=men.get(id); if(!L)men.set(id,L=[]); if(!L.some(x=>x.id===o.id))L.push(o); };
  for(const pk in G.rels||{}){ if(!pk.startsWith('pl:'))continue; const e=G.rels[pk], w=e&&Array.isArray(e.why)?e.why.find(x=>x&&x[0]==='men'):null; if(!w)continue; const i=pk.indexOf('|'), a=pk.slice(0,i), b=pk.slice(i+1); if(!b.startsWith('pl:'))continue;
    const sj=w[2]===1?b:a, ot=sj===a?b:a, mi=+sj.slice(3), pi=+ot.slice(3); if(!G.players[mi]||!G.players[pi])continue; addM(pi,{id:mi,k:'tch'}); addM(mi,{id:pi,k:'pup'}); }
  /* current coaches by person key (FA appeal, morale) */
  const ck=new Map(); for(const t of G.teams||[])for(const c of Object.values(coachesOf(t.id))){ if(!c||!c.name)continue; let k=null; try{ k=relKeyOf(c,'coach'); }catch(e){} if(k)ck.set(k,t.id); }
  return _bdI={g:G,sig,S,me,riv,men,ck}; }
/* all bonds of one player, merged per person, ordered by importance */
function bonds(p){ if(!p||p.foreign||!G||!G.players)return []; const I=bondIdx(), M=new Map();
  const add=(id,k,o)=>{ let x=M.get(id); if(!x){ x=Object.assign({id,k,ks:[]},o); M.set(id,x); } if(!x.ks.includes(k))x.ks.push(k); if(BOND_ORD.indexOf(k)<BOND_ORD.indexOf(x.k)){ x.k=k; Object.assign(x,o); } };
  const pl=(q,k,why)=>add('pl:'+q.id,k,{pid:q.id,n:q.name,why,link:{a:'player',v:String(q.id)}});
  const m=I.me.get(p.id);
  if(m){ const lv=m.lv==='hs'?'고교':'대학', Sm=I.S.get(m.s); for(let dy=-3;dy<=3;dy++){ for(const id of (Sm&&Sm.get(m.by+dy))||[]){ if(id===p.id)continue; const q=G.players[id]; if(!q)continue; pl(q,dy===0?'dong':dy<0?'sun':'hoo',`${m.s} ${lv} ${dy===0?'동기':dy<0?'선배':'후배'}`); } } }
  for(const r of I.riv.get(p.id)||[]){ const q=G.players[r.id]; if(!q)continue; const P=r.w.split(':'); pl(q,'riv',P[0]==='d'?`${P[1]} 드래프트 ${P[2]}라운드 라이벌`:P[0]==='u'?`${P[1]} U-18 대표 라이벌`:`${P[1]}년생 동갑내기 라이벌`); }
  for(const r of I.men.get(p.id)||[]){ const q=G.players[r.id]; if(q)pl(q,r.k,r.k==='tch'?'베테랑 멘토':'멘토로 이끈 후배'); }
  if(p.bdC&&p.bdC.k)add(p.bdC.k,'tch',{n:p.bdC.n,why:`${p.bdC.y} ${tshort(p.bdC.t)} 2군 시절 코치`,link:bondCoachLink(p.bdC.k)});
  if(m&&m.lv==='hs'){ const c=bondSchCoach(m.s,m.by); if(c)add('hs:'+m.s,'tch',{n:c.name,why:`${m.s} 감독 · 고교 은사`,link:c.ob!=null?{a:'person',v:'ob:'+c.ob}:null}); }
  for(const f of BOND_SRC){ try{ for(const b of f(p)||[])if(b&&b.id&&b.k)add(b.id,b.k,b); }catch(e){} }
  const out=[...M.values()]; for(const x of out)x.label=x.ks.slice().sort((a,b)=>BOND_ORD.indexOf(a)-BOND_ORD.indexOf(b)).map(k=>BOND_L[k]||k).join(' · ');
  return out.sort((a,b)=>BOND_ORD.indexOf(a.k)-BOND_ORD.indexOf(b.k)||(String(a.id)<String(b.id)?-1:1)); }
/* high-school coach who was there before the player graduated (G.schools is read only, never created here) */
function bondSchCoach(n,by){ const S=G.schools&&G.schools[n], c=S&&S.coach; if(!c||!c.name||c.y0==null)return null; return c.y0<=by+17?c:null; }
let _bdNoLink=false; /* perf 12-05f: the weekly mood count does not read links; relWho() re-signs every player and archived player per call */
function bondCoachLink(k){ if(_bdNoLink)return null; try{ const W=relWho().get(k); return W&&W.link||null; }catch(e){ return null; } }
const bondHas=(b,...K)=>K.some(k=>b.ks.includes(k));
/* short tie words without the school or year: '고교 동기', '2군 시절 코치', '베테랑 멘토', '고교 은사' */
const bondShort=b=>/(고교|대학) (동기|선배|후배)$/.test(b.why||'')?b.why.replace(/^\S+ /,''):String(b.why||BOND_L[b.k]||'').split(' · ').pop().replace(/^\d{4} \S+ /,'');
/* rivals of p (player objects) */
function bondRivals(p){ const I=bondIdx(); return (I.riv.get(p&&p.id)||[]).map(r=>G.players[r.id]).filter(Boolean); }
/* bonded people on a club right now: players with him on that club, coaches on its staff */
function bondAt(p,tid,K){ if(tid==null)return []; const I=bondIdx(); return bonds(p).filter(b=>bondHas(b,...K)&&(b.pid!=null?(G.players[b.pid]&&G.players[b.pid].team===tid):I.ck.get(b.id)===tid)); }
/* ----- effects ----- */
function bondMoodWk(p){ if(!bondOn()||!p||p.team==null||p.foreign)return 0; const nl=_bdNoLink; _bdNoLink=true; let n=0; try{ n=bondAt(p,p.team,['dong','sun','hoo','tch','pup','fam']).length; } finally{ _bdNoLink=nl; } return n?Math.round(Math.min(BD_MOR_CAP,n*BD_MOR)*100)/100:0; }
let _bdG=null;
function bondRivB(p){ if(BDA==null||PARK==null||SIMDAY==null||!p||p.foreign||(p.team!==PARK&&p.team!==BDA))return 0;
  const key=SIMDAY+':'+PARK+':'+BDA; if(!_bdG||_bdG.key!==key||_bdG.g!==G){ _bdG={key,g:G,m:new Map()}; if(bondOn()){ for(const [tid,op] of [[PARK,BDA],[BDA,PARK]])for(const q of playersOf(tid)){ if(q.foreign)continue; if(bondRivals(q).some(r=>r.team===op))_bdG.m.set(q.id,Math.round(((rngHash('bdriv',SIMDAY,q.id)>>>0)/4294967296*2-1)*BD_RIV*1000)/1000); } } }
  return _bdG.m.get(p.id)||0; }
/* FA club appeal parts [label, value] */
function bondFaParts(p,tid){ if(!bondOn()||!p||p.foreign||tid==null)return []; const out=[];
  const B=bondAt(p,tid,['dong','tch','fam']); if(B.length)out.push([`${bondShort(B[0])} ${B[0].n}${B.length>1?` 외 ${B.length-1}명`:''}`,Math.min(BD_FA_MAX,B.length*BD_FA)]);
  const rv=bondRivals(p).find(q=>q.team===tid&&bondPG(q)===bondPG(p)&&(!p.isP||isSPr(p)===isSPr(q))&&(()=>{ try{ return isRegular(q); }catch(e){ return false; } })());
  if(rv)out.push([`라이벌 ${rv.name}이(가) 주전`,-BD_FA_RIV]); return out; }
/* ----- events ----- */
function bondEv(){ let E=G.bdE; if(!E||E.y!==G.year)E=G.bdE={y:G.year,u:{},a:{},seen:[]}; return E; }
function bondEvTake(kind,me,pk){ const E=bondEv(); if(pk&&E.seen.includes(pk))return false; const C=me?E.u:E.a; if((C[kind]||0)>=BD_CAP[me?'u':'a'][kind])return false; C[kind]=(C[kind]||0)+1; if(pk){ E.seen.push(pk); if(E.seen.length>60)E.seen.shift(); } return true; }
const bondWa=w=>w+(jB(w)?'과':'와');
/* mvLog hook (50_moves): a move to a club where his 동기/스승/제자 already plays */
function bondMove(type,p,from,to){ if(!bondOn()||!p||to==null||from===to||p.foreign||p.prospect||/지명|드래프트/.test(type||''))return;
  const nl=_bdNoLink; _bdNoLink=true; let B; try{ B=bondAt(p,to,['dong','tch','pup','fam']).filter(b=>b.pid!=null); } finally{ _bdNoLink=nl; } if(!B.length)return; const b=B[0], q=G.players[b.pid]; /* perf 12-10: only player bonds are used here, so coach links (relWho re-signs every player and archived player) are not built */
  for(const x of [p,q]){ const m0=x.mor??60; x.mor=clamp(m0+BD_REU,0,100); try{ morLog(x,'bdr',x.mor-m0); }catch(e){} }
  if(bondHas(b,'dong'))try{ relAdd('pl:'+p.id,'pl:'+q.id,4,'bdd'); }catch(e){}
  const me=to===G.user&&!G.unemp; if(!me&&Math.max(ovr(p),ovr(q))<58)return; if(!bondEvTake('reu',me,'r'+relPK('pl:'+p.id,'pl:'+q.id)))return;
  const lab=bondShort(b), t=`${p.name}, ${lab} ${bondWa(q.name)} 한솥밥`;
  withRng(rngHash('bdreu',p.id,q.id,G.day),()=>{ if(me)news('선수',t,`${tshort(to)}에 합류한 ${p.name}(${posLabel(p)})이(가) ${b.why} ${bondWa(q.name)} 다시 한 팀이 됐습니다. "${bondHas(b,'tch')?'다시 배울 수 있어 든든합니다.':bondHas(b,'pup')?'이번엔 제가 옆에서 돕겠습니다.':'학교 다닐 때처럼 같이 웃고 싶습니다.'}"`,1,{ref:p.id,tid:to}); else wire('이적',t,{tid:to,ref:p.id}); }); }
/* storyGame wrap: a pupil's 1군 debut, told from his teacher */
function bondDebut(p,day,opp){ if(!bondOn()||!p||p.team==null||p.foreign||period()!=='season')return; const nl=_bdNoLink; _bdNoLink=true; let T; try{ T=bonds(p).filter(b=>bondHas(b,'tch')); } finally{ _bdNoLink=nl; } if(!T.length)return; /* perf 12-10: links are not used here */
  const b=T.find(x=>x.why.includes('2군'))||T[0], me=p.team===G.user&&!G.unemp; if(!bondEvTake('deb',me,'d'+p.id))return;
  const t=`${p.name} 1군 데뷔… ${bondShort(b)} ${b.n} "기다렸습니다"`;
  withRng(rngHash('bddeb',p.id,day),()=>{ if(me)news('선수',t,`${p.name}(${posLabel(p)})이(가) ${dmd(day)} ${tshort(opp)}전에서 1군 데뷔전을 치렀습니다. ${b.why} ${b.n}이(가) 누구보다 먼저 축하를 전했습니다.`,1,{ref:p.id,tid:p.team}); else wire('선수',t,{tid:p.team,ref:p.id}); }); }
(function(){ try{ const f=storyGame; storyGame=function(p,x,day,opp){ let pre=false; try{ pre=bondOn()&&!!p&&p.team!=null&&(cumInit(p),!p.fl.deb); }catch(e){} const r=f.apply(this,arguments); if(pre)try{ if(p.fl&&p.fl.deb)bondDebut(p,day,opp); }catch(e){} return r; }; }catch(e){} })();
/* season end (84b relsSeason): 2nd-team coach record + graph pairs that show in 좋아하는 인물 */
function bondSeason(y){ if(!bondOn())return;
  for(const t of G.teams){ const C=coachesOf(t.id);
    for(const p of playersOf(t.id)){ if(p.foreign||p.prospect||p.age>24)continue; const h=seasonTotal(p,y,'퓨처스'); if(!h||!(p.isP?(h.outs||0)>=150:(h.pa||0)>=200))continue;
      const r=p.isP?(C.fp?'fp':'fm'):(C.fb?'fb':'fm'), c=C[r]; if(!c||!c.name||c.interim)continue; let k=null; try{ k=relKeyOf(c,'coach'); }catch(e){} if(!k)continue;
      p.bdC={k,n:c.name,y,t:t.id,r}; try{ relAdd('pl:'+p.id,k,5,'bdc',k); }catch(e){} }
    const done=new Set(); for(const p of playersOf(t.id)){ if(p.foreign)continue; for(const b of bondAt(p,t.id,['dong'])){ const pk=relPK('pl:'+p.id,b.id); if(done.has(pk))continue; done.add(pk); try{ relAdd('pl:'+p.id,b.id,4,'bdd'); }catch(e){} } } } }
try{ Object.assign(REL_WHY,{bdd:['학교 동기','학교 동기',1],bdc:['2군 시절 제자','2군 시절 스승',1]}); }catch(e){}
try{ Object.assign(MOR_EV,{bdr:['옛 인연과 다시 한 팀이 됐습니다','옛 인연과 다시 한 팀이 됐습니다']}); }catch(e){}
/* pre-game: rival pairs between our club and the opponent where both are regulars (19b ibdOpp) */
function bondRivMeet(tid,op){ if(tid==null||op==null)return []; const out=[], seen=new Set(); const reg=q=>{ try{ return isRegular(q); }catch(e){ return false; } };
  for(const p of playersOf(tid)){ if(p.foreign||!reg(p))continue; for(const q of bondRivals(p)){ if(q.team!==op||!reg(q))continue; const k=relPK('pl:'+p.id,'pl:'+q.id); if(seen.has(k))continue; seen.add(k); const b=bonds(p).find(x=>x.pid===q.id); out.push({p,q,why:b?b.why:'라이벌'}); } }
  return out.slice(0,3); }
