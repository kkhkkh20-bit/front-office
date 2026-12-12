/* ===== Player <-> GM / teammates in the person graph (owner 12-03, FM Favoured/Disliked Personnel) =====
 Same store as 84b (G.rels['keyA|keyB']={v,why,d}); a player key is 'pl:'+id, a GM key is relGmKey(tid) ('me' for our GM).
 Triggers (user and AI clubs alike, no RNG, off during WORLD_BUILD so the new-game world is unchanged):
  - contract talks: signed +8 (big deal +14, brought home +12), contract promises kept +12 / broken -14,
    talks dragged to the round limit -6, insulting offer -6, talks collapsed -12
  - requests: honoured (listed as asked, demand met) +5, heard in a talk +4, ignored -6/-8, public rebuttal -6, discipline -8/-12
  - playing-time promise kept +12 / broken -12; status promise kept +6 / broken -8
  - moves: released -10 (35+ -5), traded against his wishes -8 (long tenure only -5), left unprotected -5, requested trade done +5
  - teammates: long-time teammate +6/season (4+ shared seasons), same school +4/season (core players, one each)
 Effects (small): asking price x(1 - v/1000) (v -60..40 -> +6%..-4%), FA club appeal +-, first FA mood, weekly morale under that GM,
 and at v<=-50 he will not extend with that GM at all. relsYear in 84b decays every pair toward 0 (x0.75 a year when idle). */
const RELP_D={sgn:8,big:14,rtn:12,kpt:12,fld:-6,low:-6,brk:-12,brp:-14,ign:-6,lis:4,hon:5,rbt:-6,dsc:-8,tro:-8,cut:-10,unp:-5,acq:3,tm:6,sch:4};
Object.assign(REL_WHY,{sgn:['계약한 선수','계약해 준 단장',1],big:['큰 계약을 안긴 선수','큰 계약을 준 단장',1],rtn:['고향으로 데려온 선수','고향으로 부른 단장',1],
  kpt:['약속을 지켜 준 선수','약속을 지킨 단장',1],fld:['협상이 겉돈 선수','협상을 질질 끈 단장',-1],low:['헐값 제안을 받은 선수','헐값을 부른 단장',-1],brk:['협상이 깨진 선수','협상을 깨뜨린 단장',-1],
  brp:['약속을 못 지켜 준 선수','약속을 어긴 단장',-1],ign:['요청을 못 들어준 선수','요청을 외면한 단장',-1],lis:['마음을 털어놓은 선수','마음을 알아준 단장',1],hon:['요청을 들어준 선수','요청을 들어준 단장',1],
  rbt:['공개 반박을 받은 선수','공개 망신을 준 단장',-1],dsc:['징계한 선수','징계한 단장',-1],tro:['원치 않게 보낸 선수','원치 않게 보낸 단장',-1],cut:['방출한 선수','방출한 단장',-1],
  unp:['보호 명단에서 뺀 선수','보호 명단에서 뺀 단장',-1],acq:['데려온 선수','데려와 준 단장',1],tm:['오래 함께한 동료','오래 함께한 동료',1],sch:['같은 학교 선후배','같은 학교 선후배',1]});
function relPlOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&!!(G&&G.teams); }
/* GM key per club, cached per GM object (personNetworkKey is not free and FA scoring calls this a lot) */
let _relGk=null;
function relGmKeyC(tid){ if(tid==null)return null; const t=team(tid); if(!t)return null; const me=tid===G.user&&!G.unemp;
  if(!_relGk||_relGk.g!==G)_relGk={g:G,m:{}}; const c=_relGk.m[tid], it=!!(t.gm&&t.gm.interim); if(c&&c.gm===t.gm&&c.it===it&&c.me===me&&c.u===G.user)return c.k; const k=relGmKey(tid); _relGk.m[tid]={gm:t.gm,it,me,u:G.user,k}; return k; }
function relMgrKeyC(tid){ const m=G.mgr&&G.mgr[tid]; if(!m||m.interim)return null; if(!_relGk||_relGk.g!==G)_relGk={g:G,m:{}}; const c=_relGk.m['m'+tid]; if(c&&c.o===m)return c.k; let k=null; try{ k=relKeyOf(m,'mgr'); }catch(e){} _relGk.m['m'+tid]={o:m,k}; return k; }
/* direct graph read: a player is never one of the 'live' me-pairs (84b relMeLive), so the graph value is the value */
function relPlV(p,k){ if(!p||!k||!G.rels)return 0; const e=G.rels[relPK('pl:'+p.id,k)]; return e?e.v:0; }
function relPlGmV(p,tid){ return G.rels?relPlV(p,relGmKeyC(tid)):0; }
function relPlMgrV(p,tid){ return G.rels?relPlV(p,relMgrKeyC(tid)):0; }
/* one event between a player and a club's GM */
function relPlGm(p,tid,code,dv){ if(!relPlOn()||!p||p.prospect||p.fdPool||tid==null)return null; const gk=relGmKeyC(tid); if(!gk)return null; const d=dv??RELP_D[code]; if(!d)return null;
  const before=relPlV(p,gk), e=relAdd('pl:'+p.id,gk,d,code,gk); if(e&&gk==='me')relPlNote(p,before,e.v,code); return e; }
/* notable only: a good player on our side (or an FA we talked to) crosses into / out of the visible lists for our GM */
function relPlNote(p,b,a,code){ if(G.unemp)return; const star=ovr(p)>=56||(p.sal||0)>=500; if(!star||(p.team!=null&&p.team!==G.user))return; const W=REL_WHY[code], why=W?W[1]:'';
  if(b>-REL_LIKE&&a<=-REL_LIKE)note('선수',`${p.name}이(가) 단장님을 싫어하는 인물로 꼽기 시작했습니다. (${why}) 다음 계약 협상에서 더 많이 요구하고, 사이가 더 나빠지면 재계약 자체를 거부합니다.`,p.id);
  else if(b<REL_LIKE&&a>=REL_LIKE&&ovr(p)>=60)note('선수',`${p.name}이(가) 단장님을 좋아하는 인물로 꼽습니다. (${why})`,p.id); }
/* contract talks outcome for (player, club). c: ok|kept|fold|low|close|broke|home; annual/years for 'ok' */
function relNegOut(p,tid,c,annual,years){ if(!p)return; if(c==='ok'||c==='home')try{ affSignCheck(p,tid,annual); }catch(e){} /* pay cut news (84e) */ if(c==='ok'||c==='home'){ const big=(annual||0)>=500||(annual||0)*(years||1)>=3000; return relPlGm(p,tid,c==='home'?'rtn':big?'big':'sgn'); }
  const k={kept:'kpt',fold:'fld',low:'low',close:'brk',broke:'brp'}[c]; if(k)relPlGm(p,tid,k); }
/* did the player ask to leave (so a trade honours him)? */
function relPlWantedOut(p){ return !!((p.treq&&p.treq.day!=null&&G.day-p.treq.day<365)||(p.pd&&p.pd.st>=1&&G.day-(p.pd.d||-1e9)<365)||p.aiWhy==='mood'||(p.grv&&grvHeat(p)>=12)); }
function relTenure(p,tid){ const Y=new Set(); for(const h of p.hist||[])if(h.t===tid)Y.add(h.y); return Y.size; }
/* mvLog hook (every move goes through it) */
function relMove(type,p,from,to){ if(!relPlOn()||!p||p.prospect||from==null||from===to)return; type=type||'';
  if(type==='방출'){ relPlGm(p,from,'cut',p.age>=35?-5:null); return; }
  if(type==='보상선수'||type==='2차 드래프트'){ relPlGm(p,from,'unp'); return; }
  if(type==='트레이드'){ if(relPlWantedOut(p)){ relPlGm(p,from,'hon'); if(to!=null)relPlGm(p,to,'acq'); return; }
    initPers(p); const loy=(p.pers&&p.pers.loy)||10, ten=relTenure(p,from); if(loy>=14)relPlGm(p,from,'tro'); else if(ten>=5)relPlGm(p,from,'tro',-5); } }
/* yearly (relsSeason): long-time teammates and schoolmates among each club's core */
function relMatesYear(y){ if(!relPlOn())return; for(const t of G.teams){ const L=playersOf(t.id).filter(p=>!p.prospect&&!p.ys&&(p.hist||[]).some(h=>h.y===y&&h.t===t.id)); if(L.length<2)continue;
    const core=L.slice().sort((a,b)=>ovr(b)-ovr(a)).slice(0,14), yrs=new Map(L.map(p=>[p.id,new Set((p.hist||[]).filter(h=>h.t===t.id).map(h=>h.y))])), done=new Set();
    for(const p of core){ const A=yrs.get(p.id); let best=null,bn=0; for(const q of L){ if(q===p)continue; let n=0; for(const x of yrs.get(q.id))if(A.has(x))n++; if(n>=4&&(n>bn||(n===bn&&q.id<best.id))){ bn=n; best=q; } }
      if(best){ const pk=relPK('pl:'+p.id,'pl:'+best.id); if(!done.has(pk)){ done.add(pk); relAdd('pl:'+p.id,'pl:'+best.id,RELP_D.tm,'tm'); } }
      if(p.school){ const s=L.filter(q=>q!==p&&q.school===p.school).sort((a,b)=>a.id-b.id)[0]; if(s){ const pk=relPK('pl:'+p.id,'pl:'+s.id)+'s'; if(!done.has(pk)){ done.add(pk); relAdd('pl:'+p.id,'pl:'+s.id,RELP_D.sch,'sch'); } } } } } }
/* ----- effects ----- */
/* asking-price multiplier toward a club: disliked GM asks more, favoured GM a little less. Exactly 1 inside the neutral band */
function relWantMul(p,tid){ const v=relPlGmV(p,tid??G.user); return Math.abs(v)<REL_LIKE?1:1-clamp(v,-60,40)/1000; }
/* first FA mood with our club */
function relMood0(p,tid){ const v=relPlGmV(p,tid??G.user); return Math.abs(v)<REL_LIKE?0:Math.round(clamp(v/4,-12,6)); }
/* at v<=-50 he will not extend with that GM (user and AI alike) */
const REL_NO_TALK=-50;
function relNoTalk(p,tid){ return relPlGmV(p,tid??G.user)<=REL_NO_TALK; }
/* FA club appeal part (faAppeal, every club the same): GM counts fully, manager half */
function relFaPart(p,tid){ const g=relPlGmV(p,tid), m=relPlMgrV(p,tid); const f=(Math.abs(g)>=REL_LIKE?clamp(g,-60,40)/1000:0)+(Math.abs(m)>=REL_LIKE?clamp(m,-40,40)/2000:0); if(Math.abs(f)<.005)return null;
  return [f>0?(g>=REL_LIKE?'좋아하는 단장':'좋아하는 감독'):(g<=-REL_LIKE?'싫어하는 단장':'싫어하는 감독'),Math.round(f*1000)/1000]; }
/* weekly morale while playing under that GM (moraleWeek) */
function relMoodWk(p,gk){ const v=relPlV(p,gk); return v<=-40?-.6:v<=-REL_LIKE?-.3:v>=40?.4:v>=REL_LIKE?.2:0; }
