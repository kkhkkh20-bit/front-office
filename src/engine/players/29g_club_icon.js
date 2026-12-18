/* ===== Club icon, "구단 상징" (owner 12-18, cafe: AI clubs traded real-roster franchise faces before the season) =====
 clubIconOf(p) says whether p is a symbol of his club now, and why. Pure: no RNG, nothing stored, computed on demand
 (team ranks cached per day in memory only). Same rule for the user's club and AI clubs. Off while the world is built.
 Inputs:
 - roster file / editor: '구단 상징' Y/N (p.rsIcon {t,v}) and '현 구단 입단 연도' (p.rsJoin {t,y}); both only count while he is at club t.
   Stored at roster import or by the editor only (iconSet / iconJoinSet: idempotent). Existing '지명 구단' (p.rsDraft.club) and
   '현 구단 1군 시즌' (p.rsFran via franYrs) are read as they are.
 - club legend (29f clubLegend) and franchise star (p.fr / isFranchise, 22_club_history): always icons (level 2).
 - automatic (level 1, level 2 with two or more reasons):
   young face: age <= ICON_YOUNG and a top-ICON_TOP_Y domestic player of his club by ability (ovr >= ICON_OVR);
   homegrown core: drafted by this club, ICON_HOME_YS+ seasons there and top ICON_TOP_H by ability or performance or top 3 by popularity;
   long-serving core: ICON_LONG_YS+ seasons there and top ICON_TOP_L by ability or top 3 by popularity;
   fan favourite: the most popular domestic player of the club with ICON_POP_YS+ seasons there.
 '구단 상징 N' switches the automatic part off for that club (legend and franchise status are their own rules).
 Tenure = max(franYrs at the club, seasons since '현 구단 입단 연도'). */
const ICON_YOUNG=25, ICON_TOP_Y=3, ICON_OVR=55, ICON_HOME_YS=5, ICON_TOP_H=5, ICON_LONG_YS=8, ICON_TOP_L=8, ICON_POP_YS=3;
const RS_ICON_COL=['icon','구단 상징','Y면 지금 구단의 상징(간판) 선수로 봅니다. N이면 기록·순위로 상징 판정을 하지 않습니다. 비우면 자동으로 판정합니다. 레전드와 달리 트레이드 금지는 아니며 간판 선수 판단에 쓰입니다. 구단 소속 국내 선수만.'];
const RS_JOIN_COL=['joinYr','현 구단 입단 연도','지금 구단에 처음 들어온 해(신인 입단·이적 포함)입니다. 비우면 기록으로 셉니다. 상징 판정의 현 구단 연수에 쓰입니다. 구단 소속 국내 선수만.'];
const iconVal=v=>{ const s=exlText(v).trim().toLowerCase(); return ['y','1','true','o','예','상징'].includes(s)?true:['n','0','false','x','아니오'].includes(s)?false:null; };
/* roster file / editor writes (idempotent: the same value twice leaves the same state). on null = back to automatic */
function iconSet(p,on){
  if(!p||p.team==null||p.foreign)return false;
  if(on==null){ delete p.rsIcon; return true; }
  p.rsIcon={t:p.team,v:on?1:0}; return true;
}
function iconJoinErr(p,v){
  const s=exlText(v).replace(/년$/,'').trim();
  if(!s)return '';
  if(!p||p.team==null||p.foreign)return '현 구단 입단 연도는 구단 소속 국내 선수만 적어 주세요.';
  const lo=Math.max(1982,G.year-Math.max(0,p.age)+15);
  return /^\d{4}$/.test(s)&&+s>=lo&&+s<=G.year?'':`현 구단 입단 연도는 ${lo}~${G.year} 사이 연도로 적어 주세요.`;
}
function iconJoinSet(p,v){
  const s=exlText(v).replace(/년$/,'').trim();
  if(!s||s==='자동'){ delete p.rsJoin; return true; }
  if(iconJoinErr(p,s))return false;
  p.rsJoin={t:p.team,y:+s}; return true;
}
const iconJoinY=p=>p&&p.rsJoin&&p.rsJoin.t===p.team&&p.team!=null?p.rsJoin.y:null;
const iconCell=p=>p&&p.team!=null&&!p.foreign&&p.rsIcon&&p.rsIcon.t===p.team?(p.rsIcon.v?'Y':'N'):'';
const iconJoinCell=p=>{ const y=iconJoinY(p); return y==null?'':y; };
/* drafted by his club now: a game draft (p.draft.tid) or the roster file's '지명 구단' text naming this club */
function iconHome(p){
  if(!p||p.team==null)return false;
  if(p.draft&&p.draft.tid!=null)return p.draft.tid===p.team;
  const c=p.rsDraft&&p.rsDraft.club; if(!c)return false;
  const k=String(c).normalize('NFC').replace(/\s+/g,'').toLowerCase(), t=G.teams[p.team]; if(!k||!t)return false;
  return [tfull(p.team),tnick(p.team),t.nick,t.disp].filter(Boolean).map(x=>String(x).normalize('NFC').replace(/\s+/g,'').toLowerCase()).some(n=>n===k||n.length>=2&&k.endsWith(n));
}
function iconTenure(p){
  if(!p||p.team==null)return 0;
  let n=0; try{ n=franYrs(p,p.team); }catch(e){}
  const y=iconJoinY(p); if(y!=null)n=Math.max(n,G.year-y);
  return n;
}
/* best first-team WAR of this season and the last one (roster-file lines use their WAR column) */
function iconWar(p){
  let best=0;
  for(const y of [G.year,G.year-1]){
    let w=0;
    for(const h of p.hist||[]){
      if(!h||h.y!==y||h.lvl!=='1군'||h.y2||h.agg)continue;
      let v=0; try{ v=h.src==='import'?(+h.war||0):warOf(h,p); }catch(e){}
      w+=Number.isFinite(v)?v:0;
    }
    best=Math.max(best,w);
  }
  return best;
}
let _iconRk=null;
/* domestic ranks of one club: ability (ovr), performance (WAR, only players with some), popularity. Memory cache only */
function iconRanks(tid){
  if(!_iconRk||_iconRk.g!==G||_iconRk.d!==G.day)_iconRk={g:G,d:G.day,m:new Map()};
  const L=Object.values(G.players).filter(q=>q&&q.team===tid&&!q.foreign&&!q.ys&&!q.retired&&q.r&&!(q.joinY>G.year));
  const sig=L.map(q=>q.id).join(','), c=_iconRk.m.get(tid);
  if(c&&c.sig===sig)return c.v;
  const rank=f=>{ const S=L.map(q=>[q,f(q)]).sort((a,b)=>b[1]-a[1]||a[0].id-b[0].id), M=new Map(); S.forEach(([q,s],i)=>M.set(q.id,s>0?i+1:Infinity)); return M; };
  const v={o:rank(q=>ovr(q)),w:rank(q=>iconWar(q)),p:rank(q=>{ try{ return plPopM(q); }catch(e){ return 0; } }),n:L.length};
  _iconRk.m.set(tid,{sig,v}); return v;
}
/* {on, lv (0-2), src ('file'|'legend'|'franchise'|'auto'|''), why: [evidence lines], off: file N} */
function clubIconOf(p){
  const out={on:false,lv:0,src:'',why:[],off:false};
  if(!p||WORLD_BUILD||p.team==null||p.foreign||!G.teams[p.team])return out;
  const tid=p.team, ten=iconTenure(p), home=iconHome(p), jy=iconJoinY(p), why=out.why;
  const file=p.rsIcon&&p.rsIcon.t===tid?p.rsIcon.v:null;
  let leg=false, fr=false; try{ leg=clubLegend(p,tid); }catch(e){} try{ fr=isFranchise(p); }catch(e){}
  if(file===1)why.push('로스터 지정: 구단 상징');
  if(leg)why.push('구단 레전드');
  if(fr)why.push('프랜차이즈 스타');
  const R=iconRanks(tid), o=R.o.get(p.id)??Infinity, w=R.w.get(p.id)??Infinity, pp=R.p.get(p.id)??Infinity;
  const auto=[];
  if(p.age<=ICON_YOUNG&&o<=ICON_TOP_Y&&ovr(p)>=ICON_OVR)auto.push(`젊은 간판(${p.age}세, 팀 능력 ${o}위)`);
  if(home&&ten>=ICON_HOME_YS&&(o<=ICON_TOP_H||w<=ICON_TOP_H||pp<=3))auto.push('원클럽 주축(지명 구단 = 현 구단)');
  if(ten>=ICON_LONG_YS&&(o<=ICON_TOP_L||pp<=3))auto.push(`장기 근속 주축(현 구단 ${ten}시즌)`);
  if(pp===1&&ten>=ICON_POP_YS)auto.push('팀 최고 인기');
  if(file===0){ out.off=true; why.push('로스터 지정: 상징 아님(자동 판정 끔)'); }
  else why.push(...auto);
  /* evidence that did not decide alone */
  const facts=[`현 구단 ${ten}시즌${jy!=null?` (${jy}년 입단)`:''}`,home?'지명 구단 = 현 구단':'',`팀 내 순위: 능력 ${o<Infinity?o+'위':'-'} · 성적 ${w<Infinity?w+'위':'-'} · 인기 ${pp<Infinity?pp+'위':'-'} (국내 ${R.n}명)`].filter(Boolean);
  if(file===1||leg||fr){ out.on=true; out.lv=2; out.src=file===1?'file':leg?'legend':'franchise'; }
  else if(file!==0&&auto.length){ out.on=true; out.lv=auto.length>=2?2:1; out.src='auto'; }
  out.facts=facts;
  return out;
}
const isClubIcon=p=>clubIconOf(p).on;
