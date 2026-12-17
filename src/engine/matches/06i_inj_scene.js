/* ===== 12-12 contact injuries at the moment they happen (owner 12-10) =====
 The events are the ones the box score already counts: hit-by-pitch, a slide on a steal / caught stealing / hard slide, the batter's own
 foul ball off the foot (one chance per PA), the starting catcher's foul tip and a starting fielder's collision (one chance a game, at a
 keyed point of the game), a liner back at the pitcher (one chance per batter faced). They are judged inside the game (simGame0) right
 after the PA that counted them, with the same per-event rates as the old post-game reading (INJ_CONTACT, INJ_RATE_F, injClubF), times
 the player's carried fatigue (injSceneFat: a rested player is hurt less, a worn one more; no settings).
 Each event index has its own uniform from withRng(rngHash('injScene1212',...)): the judgment adds or removes no main R() call.
 A hurt player: the trainer comes out. A bruise (contus / liner) stays in by the manager's rest policy (FAT_REST_POLICY: 적극 always takes
 him out, 보통 when the game is decided by 4+ runs, 최소 keeps him); any other injury is replaced at once when the bench allows (fielder:
 best glove at his spot from the bench, a catcher for a catcher; a runner's replacement takes his base; pitcher: the normal bullpen choice,
 bringIn). One line on the broadcast (g.injS, shown after pbp row `at`) and in the game log (ev).
 applyGame records the injury with injure() exactly as the old reading did (same kind, type, game tag) and skips the old box-score reading
 for the game (g.injOn), so nothing is judged twice. Same rule for every club. Off in world build, farm / special-side games and the
 all-star game (those keep the old reading). State lives on the game sides only (s.injJ, s.injS, s.injSt), never in the save. */
const INJ_SCENE_T={hbp:'몸에 맞는 공에 맞고 쓰러졌습니다',slide:'슬라이딩하다 쓰러졌습니다',foul:'자기 파울 타구에 발을 맞았습니다',tip:'파울팁에 맞고 쓰러졌습니다',coll:'수비 중 충돌로 쓰러졌습니다',liner:'강습 타구에 맞았습니다'};
const INJ_SCENE_AT=30; /* the tip / collision chance comes within the first 30 PAs the club fields */
function injSceneOn(S,options){ return injNewOn()&&!(WORLD_BUILD>0)&&!(options&&options.sides)&&!!S&&!!S.h&&!!S.a&&!(S.h.farm||S.a.farm||S.h.fest||S.a.fest); }
/* carried fatigue: same curve as the game injury risk (fatigueGameRisk), damped (0.75 rested .. 1.4 worn out) and divided by its mean over
   judged events (INJ_SCENE_FN, measured 0.81 on seed 22, one season) so the league count of contact injuries stays where it was */
const INJ_SCENE_FN=.81;
function injSceneFat(p){ return clamp(.7+.3*fatigueGameRisk(p,60),.75,1.4)/INJ_SCENE_FN; }
function injSceneU(p,day,tag,kind,i){ return withRng(rngHash('injScene1212',kind,G.year,p.id,day,tag||'',i),()=>R()); }
function injScenePick(p,day,tag,kind,i){ const E=INJ_CONTACT[kind]; if(!E)return null; const risk=E.p*INJ_RATE_F*(kind==='slide'&&playStyleHas(p,'slide')?1.04:1)*injSceneFat(p);
  const u=injSceneU(p,day,tag,kind,i); if(u>=risk||u>=risk*injClubF(p.team))return null; let v=injSceneU(p,day,tag,kind+'k',i), k=null; for(const [t,w] of Object.entries(E.t)){ k=t; v-=w; if(v<0)break; } return k; }
function injSceneInit(s,tag,day){ s.injJ={}; s.injS=[]; s.injTag=tag; s.injFPA=0; s.injSt={};
  for(const p of s.order){ const pos=s.posOf[p.id]; if(!pos||pos==='DH')continue; s.injSt[p.id]={pos,at:1+(rngHash('injSceneAt',G.year,day,tag,p.id)>>>0)%INJ_SCENE_AT}; } }
const injScenePit=(s,id)=>{ const p=G.players[id]; return !!p&&p.isP&&s.pitchers.includes(id); };
/* new events counted on side s since the last look; live: in the game (tip/collision only when due and fielding), else the final sweep */
function injSceneScan(s,day,live,fielding){ const out=[]; if(!s||!s.injJ)return out;
  for(const [id,x] of s.box){ const J=s.injJ[id]||(s.injJ[id]={}); if(J.hit)continue; const p=G.players[id]; if(!p||p.injOut>0)continue;
    const L=injScenePit(s,id)?[['liner',x.bf||0]]:[['hbp',x.hbp||0],['slide',(x.sb||0)+(x.cs||0)+(playStylesOn()?x.roughSlides||0:0)],['foul',x.pa??((x.ab||0)+(x.bb||0)+(x.hbp||0))]];
    const st=s.injSt[id]; if(st&&!injScenePit(s,id)&&(!live||(fielding&&s.injFPA>=st.at))){ if(st.pos==='C')L.push(['tip',1]); L.push(['coll',1]); }
    for(const [kind,n] of L){ const m=Math.min(n,400); for(let i=J[kind]||0;i<m;i++){ J[kind]=i+1; const k=injScenePick(p,day,s.injTag,kind,i); if(!k)continue; J.hit=1; out.push({id,kind,i,k}); break; } if(J.hit)break; } }
  return out; }
/* replace a hurt position player from the bench (best glove at his spot; a catcher for a catcher). Returns the new man or null */
function injSceneField(s,p,C){ const i=s.order.indexOf(p); if(i<0)return null; const pos=s.posOf[p.id]; if(!pos)return null;
  const L=s.bench.filter(q=>q&&!q.isP&&healthy(q)&&!s.order.includes(q)&&!s.out.includes(q)&&(pos!=='C'||isC(q))); if(!L.length)return null;
  let pl=null; if(DFX_GRP[pos]&&dfxOn()){ const D=new Map(); for(const x of L){ const t=dfxPlan(s,p,x,D,3); if(t&&(dfxBetter(t,pl)||(pl&&t.cls===pl.cls&&t.sc===pl.sc&&x.id<pl.q.id)))pl=t; } } /* 12-17 대수비: same group before an emergency glove, fielders may slide (47_mgr_style dfxPlan) */
  const sc=q=>pos==='DH'?offV(q):defAt(q,pos); const q=pl?pl.q:L.reduce((a,b)=>sc(b)>sc(a)||(sc(b)===sc(a)&&b.id<a.id)?b:a);
  if(!C.isBat&&typeof fdOutsAt==='function')try{ fdOutsAt(s,C.outs); }catch(e){}
  (s.outI=s.outI||{})[p.id]=i; (s.subIn=s.subIn||{})[q.id]=i; s.order[i]=q; s.posOf[q.id]=pos; s.out.push(p); s.bench.splice(s.bench.indexOf(q),1); s.box.set(q.id,bz()); s.dfxT=pl?dfxSet(s,pl):''; s.defv=sideDefV(s); sideTraits(s);
  const b=C.isBat&&C.base?C.base.indexOf(p):-1;
  if(b>=0){ C.base[b]=q; const ref=C.runnerRefs.get(p.id); if(ref){ ref.id=q.id; C.runnerRefs.set(q.id,ref); C.runnerRefs.delete(p.id); } if(C.resp.has(p.id)){ C.resp.set(q.id,C.resp.get(p.id)); C.resp.delete(p.id); } if(C.ueR.delete(p.id))C.ueR.add(q.id); }
  (s.changes=s.changes||[]).push({at:C.pbp.length,half:C.half,...(b>=0?{runner:[b,p.id,q.id]}:{}),lineup:s.order.map((z,o)=>({id:z.id,n:z.name,o,pos:s.posOf[z.id]}))});
  return q; }
/* trainer's call and the substitution; one record per injury on the side, one line in the game log */
function injSceneAct(s,h,C){ s.dfxT=''; const p=G.players[h.id]; const minor=h.k==='contus'||h.k==='liner', pol=fatiguePolicy(s.tid);
  const stay=minor&&(pol==='minimal'||(pol==='normal'&&Math.abs(C.lead)<4)); let rep=null, later=false; const onField=s.order.includes(p)||s.cur===p;
  if(C.live&&onField&&!stay){ if(s.cur===p){ const b=C.bring(s); if(b==='later')later=true; else if(b)rep=s.cur!==p?s.cur:null; } else rep=injSceneField(s,p,C); }
  const tail=!C.live||!onField?'트레이너가 상태를 확인했습니다.':later?'트레이너가 나와 상태를 살폈고, 다음 수비 때 투수를 바꿉니다.':rep?`트레이너가 나와 상태를 살핀 뒤 ${rep.name}(으)로 교체합니다.${s.dfxT?` 수비 위치 조정: ${s.dfxT}.`:''}`:stay?'트레이너가 나와 상태를 살폈고, 그대로 경기를 이어 갑니다.':'트레이너가 나와 상태를 살폈지만 바꿀 선수가 없어 그대로 뜁니다.';
  const t=`${p.name}, ${INJ_SCENE_T[h.kind]}. ${tail}`;
  const rec={id:p.id,tid:s.tid,kind:h.kind,i:h.i,k:h.k,at:Math.max(0,C.pbp.length-1),h:C.half,t,...(rep?{rep:rep.id}:{}),...(stay?{stay:1}:{})}; s.injS.push(rec);
  if(C.ev.length<400)C.ev.push({h:C.half,t:`부상: ${t}`,inj:1}); return rec; }
/* after each PA (live), at the end of a half (live, no new fielded PA) and after the game (final sweep: no substitutions) */
function injScenePA(C,pa){ if(pa)C.fs.injFPA++; for(const [s,isBat] of [[C.bs,true],[C.fs,false]]){ const H=injSceneScan(s,C.day,C.live,!isBat); for(const h of H)injSceneAct(s,h,{...C,isBat}); } }
function injSceneOf(g,id){ return g&&g.injS?g.injS.find(e=>e.id===id)||null:null; }
