/* ===== League faces (owner 12-18): the league's 5-8 best-known players =====
 Chosen once per season from completed seasons only (last two first-team WAR, awards of the last three seasons, national team
 caps, popularity), so the list holds through the season and the winter after it and changes when the next season's list is made
 (settlement -> sponSeason). Stored as G.lgFace={s,ids} so a reload never changes it. No RNG; off while the world is built.
 Same rules for every club:
 - trades: a league face is club-protected (16b tradeClubProtected0): AI clubs never list, sell or ask for him; asking another
   club for one gets "구단 상징 선수라 문의조차 어렵습니다" (tradeClubVeto). A GM may still offer or list his own.
 - interest rumors (06_ai_trades): never about a club icon or a league face; only realistic targets (bench, last contract year, listed).
 - FA buzz: a club icon / league face a season away from FA gets one rumor that year (mail for our club, wire for others).
 - role models: a few young players (<=25) and amateur prospects of the same position group name a league face (relLikes row). */
const LGF_MIN=5, LGF_MAX=8, RM_AGE=25, RM_P=.2;
const lgfU=(...a)=>rngHash(...a)/4294967296;
/* season score: completed seasons B (x1) and B-1 (x.5), awards B-2..B, national team, popularity */
function lgfScore(p,B){
  let war=0;
  for(const [y,k] of [[B,1],[B-1,.5]]){ let h=null; try{ h=seasonTotal(p,y,'1군',true); }catch(e){} if(!h)continue;
    let w=0; try{ w=h.src==='import'&&Number.isFinite(+h.war)?+h.war:warOf(h,p); }catch(e){} if(Number.isFinite(w))war+=Math.max(0,w)*k; }
  const aw=(p.aw||[]).filter(a=>{ const m=/^(\d{4}) /.exec(String(a)); return m&&+m[1]<=B&&+m[1]>=B-2; });
  let ac={mvp:0,gg:0}; try{ ac=hofAwardCounts(aw); }catch(e){}
  const other=Math.max(0,aw.length-ac.mvp-ac.gg);
  const nt=Math.min(4,((p.ntcr&&p.ntcr.ev)||[]).length);
  let pop=50; try{ pop=plPopM(p); }catch(e){}
  return war+ac.mvp*5+ac.gg*2+other*.5+nt*.75+Math.max(0,pop-55)/5;
}
const lgfPool=p=>!!p&&!p.foreign&&!p.prospect&&!p.fdPool&&!p.ys&&p.retY==null&&!(p.joinY>G.year);
/* the current list (ids, best first); computed once per season */
function lgFaceIds(){
  if(!G||WORLD_BUILD)return [];
  const s=sponSeason(), F=G.lgFace;
  if(F&&F.s===s&&Array.isArray(F.ids))return F.ids;
  const B=s-1, L=[];
  for(const p of Object.values(G.players||{})){ if(!lgfPool(p))continue; const v=lgfScore(p,B); if(v>0)L.push({id:p.id,v}); }
  L.sort((a,b)=>b.v-a.v||String(a.id).localeCompare(String(b.id)));
  const top=L.length?L[0].v:0; let n=L.filter(x=>x.v>=top*.6).length; n=Math.max(LGF_MIN,Math.min(LGF_MAX,n));
  G.lgFace={s,ids:L.slice(0,n).map(x=>x.id)};
  return G.lgFace.ids;
}
let _lgfSet=null;
function lgFaceSet(){ const ids=lgFaceIds(); if(!_lgfSet||_lgfSet.a!==ids)_lgfSet={a:ids,s:new Set(ids)}; return _lgfSet.s; }
/* is p a league face now (retired or departed abroad players drop out) */
function leagueFace(p){ if(!p||WORLD_BUILD||!lgfPool(p))return false; return lgFaceSet().has(p.id); }
/* icon for rumors and FA buzz: a league face, a club icon (29g isClubIcon: legend, franchise star, roster flag, young face, core),
   a club star of the AI-trade rule (16b tradeStarLv) or a 'face' player (16b tradeFaceLv). Reuses those judgements; no new club-level rule */
function lgfIcon(p){ if(!p||p.team==null||p.foreign)return false; if(leagueFace(p))return true; if(WORLD_BUILD)return false;
  try{ if(isClubIcon(p))return true; }catch(e){} try{ if(tradeStarLv(p,p.team)>0)return true; }catch(e){} try{ if(tradeFaceLv(p,p.team)>0)return true; }catch(e){}
  return false; }
/* a realistic target for a "club X is interested" rumor about one of our players: never an icon; a bench player, a regular in his
   last contract year, or one we listed */
function lgfRumorOk(p,starters){ if(!p||lgfIcon(p))return false; if(p.listed)return true; if(!starters||!starters.has(p.id))return true;
  let up=false; try{ up=keepUp(p); }catch(e){} return up; }
/* ----- role models ----- */
const rmGrp=p=>p.isP?(isSPr(p)?'SP':'RP'):({LF:'OF',CF:'OF',RF:'OF',DH:'1B'})[p.pos]||p.pos;
const rmYoung=q=>!!q&&!q.foreign&&q.retY==null&&(q.prospect||q.fdPool||(q.team!=null&&(q.age||99)<=RM_AGE));
/* the league face q looks up to (same position group), or null. Only some young players have one (hash gate per player) */
function roleModelOf(q){
  if(!rmYoung(q)||WORLD_BUILD||leagueFace(q)||lgfU('rm1218',q.id)>=RM_P)return null;
  const g=rmGrp(q);
  for(const id of lgFaceIds()){ const f=G.players[id]; if(f&&f.id!==q.id&&lgfPool(f)&&rmGrp(f)===g)return f; }
  return null;
}
/* 좋아하는 인물 row (84b relLikes puts it after family) */
function rmLikeRows(k){ if(!k||typeof k!=='string'||!k.startsWith('pl:'))return []; const q=G.players[+k.slice(3)], f=roleModelOf(q); if(!f)return [];
  return [{k:'pl:'+f.id,n:f.name,r:(f.team!=null?tshort(f.team)+' ':'')+posLabel(f),w:'롤모델 · 리그 대표 선수',link:{a:'player',v:String(f.id)},me:false}]; }
/* draft interview line (64_scout_obs rchkAns '성격') */
function rmVoice(q){ const f=roleModelOf(q); return f?` "${f.name} 선배처럼 되고 싶습니다"라고 말합니다.`:''; }
/* ----- FA buzz: a club icon / league face whose FA comes after this season. Once a player a year; not after an extension (keepUp) ----- */
function lgfFaBuzz(){
  if(WORLD_BUILD||period()!=='season')return 0; const o=dobj(G.day); if(o.m<5||(o.d!==1&&o.d!==15))return 0;
  let n=0; const up=p=>{ try{ return keepUp(p); }catch(e){ return false; } };
  if(!G.unemp)for(const p of domestic(G.user)){ if(p.faBuzzY===G.year||!lgfIcon(p)||!up(p))continue;
    p.faBuzzY=G.year; n++;
    mail('운영팀',`${p.name}, FA 앞두고 영입전 예고`,`${p.name}(${posLabel(p)}, ${p.age}세)이(가) 올 시즌을 마치면 FA가 됩니다. ${leagueFace(p)?'리그를 대표하는 선수라':'구단을 대표하는 선수라'} FA가 되면 여러 구단이 영입전에 뛰어들 것으로 보입니다. 붙잡으려면 시즌 중 연장 계약을 검토해 보세요.`,{kind:'계약',ref:p.id,face:p.id,acts:[{l:'선수 보기',a:'player',v:p.id}]}); }
  for(const id of lgFaceIds()){ const p=G.players[id]; if(!p||p.team==null||p.team===G.user||p.faBuzzY===G.year||!leagueFace(p)||!up(p))continue;
    p.faBuzzY=G.year; n++;
    wire('루머',`${tshort(p.team)} ${p.name}, FA가 되면 여러 구단이 영입전에 뛰어들 것으로 보입니다.`,{tid:p.team,ref:p.id}); }
  return n;
}
