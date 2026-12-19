/* ===== Two-way players (투타겸업 → 투수 / 타자 / 이도류) — owner 11-27 =====
 Owner: "고교 때는 투타 다 잘하는 선수가 가끔 있다. 프로 오면 선택. 이도류는 어빌(성장)을 나눠 먹어야 해서 힘들다. 선수 화면에서 투수/타자 능력창을 골라 보게."
 Model: p.tw = { m, r, pot, potB, pos, hist, v, ch, ask, sw }
   m: 'am' amateur with both skills (draft class) | 'pend' signed, our GM still choosing | 'two' 이도류 | 'one' one-way (other skill rusts)
   r/pot/potB: the OTHER side's ratings (pitcher keys stf/ctl/sta or batter keys con/pow/eye/spd/def/vit); pos: batting position when the other side bats
   hist: other-side 1군 stat rows (never in p.hist, so every existing stat/contract reader sees only the main side); v: other-side game-log state (l10, use, gl, sf)
 - Generation: draft classes made after the first processed day (G.aiTruth, never in WORLD_BUILD), seeded per player (withRng) -> new-game world unchanged.
 - Choice: AI clubs decide the day after signing by twRule (same rule is the user's default); our GM gets a decision mail (14 days, default = twRule).
   이도류 is always stored as a pitcher (rotation/bullpen as usual) who bats as DH on non-pitching days.
 - Growth (04_growth develop + 31_dev_medical addR): an 이도류 keeps TW_SPLIT of every positive main-side gain and the other side grows at TW_SPLIT of a
   one-way rate (total ~1.2x, each side slower). One-way: the other skill rusts every winter. Seeded RNG only.
 - Games (06_game gameSide/applyGame): DH on days he does not start, not the day after a start, not when tired; batting adds fatigue to the same arm.
   Injury risk x TW_INJ. Same for every club (parity).
 - Switching (owner 12-13 → 12-16): the GM suggests and the player decides (47c_convert cvWill, no count; T.sw = year of the last switch).
   AI clubs suggest twRule's one-way side on Jan 10 and the player answers the same way. Entry: the player's wish (twWant) and the same cost (twWantCost).
 - Rarity (owner 12-13): only elite amateurs (current >= TW_GEN_OVR and potential >= TW_GEN_POT) can be two-way, and both sides are strong. */
const TW_SPLIT=.75, TW_INJ=1.12, TW_DH_FAT=50, TW_DH_EDGE=.5, TW_ELITE=51, TW_GAP=6, TW_PBIAS=1, TW_GEN_OVR=40, TW_GEN_POT=55;
const TW_POS=['SS','CF','3B','RF','1B','LF','2B','SS','CF'];
const twOn=()=>!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&!!G&&!!G.aiTruth;
const twMode=p=>p&&p.tw?p.tw.m:null;
const twIs=p=>!!p&&!!p.tw&&p.tw.m==='two';
function twTag(p){ const m=twMode(p); return m==='two'?'·이도류':m==='am'||m==='pend'?'·투타겸업':''; }
const twOvr2=p=>p&&p.tw?ovr({isP:!p.isP,r:p.tw.r}):0;
/* other side as a plain object (UI, evaluation, WAR). Never stored. */
function twFlat(p){ const T=p.tw; const q=Object.assign({},p,{isP:!p.isP,r:{...T.r},pot:T.pot,pos:p.isP?(T.pos||'1B'):'P',role:null,hist:T.hist||[],gl:(T.v&&T.v.gl)||null,l10:(T.v&&T.v.l10)||[],twV:1}); Object.defineProperty(q,'twBase',{value:p}); return q; }
/* review 12-06t (이도류 시상): one place that finds a player's other-side 1군 rows, active (p.tw.hist) or archived (archP / arch pseudo with p.arch.tw.rows).
   twReal: the stored player behind a twFlat copy or a twView proxy. twOther: other-side view (null when none). twOtherSeason: {p,h,w} of that side for year y.
   twSideHist: rows of the pitching (isP) or batting side, whichever of main/other holds it. twRowsBoth: [row, sideView] for both sides. Reads only, no RNG. */
function twReal(p){ return p&&p.twV?(p.twBase||(G&&G.players&&G.players[p.id])||p):p; }
function twOther(p,includeFutures=false){ const b=twReal(p); if(!b)return null; if(b.tw&&(b.tw.hist||[]).length)return twFlat(b); const a=b.arch, T=a&&a.tw; if(!T||!((T.rows||[]).length||T.preStats?.length||(includeFutures&&T.fr?.length)))return null;
  const isP=!!T.isP, pos0=isP?'P':'DH'; const q=Object.assign({},b,{isP,pos:pos0,role:null,twV:1,hist:(T.rows||[]).map(r=>Object.assign({lvl:'1군',pos:r.pos||pos0},archFull(r))).concat(includeFutures?archFuturesRows(T).map(r=>Object.assign({lvl:'퓨처스',pos:r.pos||pos0},archFull(r))):[],T.preStats||[])}); Object.defineProperty(q,'twBase',{value:b}); return q; }
/* review 7: archives made before review 5 copied a two-way player's file-imported other-side lines (p.tw.hist src:'import') into a.tw.rows without src,
   so they read as 1군 game seasons. A row with no league club or from a season before the first simulated one cannot be a game row: it moves to
   a.tw.preStats as an import. Two rows of one club in one season cannot both be game rows (one line per club-season): the one with game-only
   position counts (pp) stays if it is the only such row, the others move to a.tw.unk, which no record total reads. Idempotent, no RNG */
function twArchSrcMigrate(){ let n=0; const y0=simY0();
  for(const id in (G.arch||{})){ const T=G.arch[id]&&G.arch[id].tw; if(!T||!Array.isArray(T.rows)||!T.rows.length)continue;
    const ext=r=>!r||r.t==null||!G.teams[r.t]||r.tn!=null||+r.y<y0, keep=[], imp=[], unk=[], by=new Map();
    for(const r of T.rows){ if(ext(r)){ imp.push(r); continue; } const k=r.y+'|'+r.t; if(!by.has(k))by.set(k,[]); by.get(k).push(r); }
    for(const L of by.values()){ if(L.length===1){ keep.push(L[0]); continue; } const g=L.filter(r=>r.pp); if(g.length===1){ keep.push(g[0]); unk.push(...L.filter(r=>r!==g[0])); } else unk.push(...L); }
    if(!imp.length&&!unk.length)continue;
    T.rows=T.rows.filter(r=>keep.includes(r));
    if(imp.length)T.preStats=(T.preStats||[]).concat(imp.map(r=>{ const o=Object.assign({lvl:'1군'},archFull(r),{src:'import'}); delete o.war; delete o.pre; return o; }));
    if(unk.length)T.unk=(T.unk||[]).concat(unk);
    n+=imp.length+unk.length; }
  return n; }
function twOtherSeason(p,y){ const q=twOther(p); if(!q)return null; let h=null; try{ h=seasonTotal(q,y,'1군'); }catch(e){} if(!h)return null; const b=q.twBase, A=!(b.tw&&(b.tw.hist||[]).length)&&b.arch&&b.arch.tw;
  let w=0; try{ w=A?sum(A.rows.filter(r=>r.y===y).map(r=>r.war||0)):warOf(h,q); }catch(e){} return {p:q,h,w:Number.isFinite(w)?w:0}; }
function playerSeasonWar(p,y,lvl='1군',tid=null){
  const line=q=>tid==null?seasonTotal(q,y,lvl):seasonTotalT(q,y,lvl,tid);
  const main=twReal(p), a0=main.arch;
  if(a0){
    if(lvl!=='1군')return 0;
    return sum((a0.rows||[]).concat(a0.tw?.rows||[]).filter(h=>h.y===y&&(tid==null||h.t===tid)).map(h=>h.war||0));
  }
  const h=line(main), q=twOther(main);
  const a=h?warOf(h,main):0, b=q&&line(q);
  return a+(b?warOf(b,q):0);
}
function twSideHist(p,isP){ const b=twReal(p); if(!b)return null; if(!!b.isP===!!isP)return b.hist||[]; const q=twOther(b); return q&&!!q.isP===!!isP?q.hist:null; }
function twRowsBoth(p){ const b=twReal(p); if(!b)return []; const q=twOther(b), L=(b.hist||[]).map(h=>[h,b]); if(q)for(const h of q.hist)L.push([h,q]); return L; }
/* live batting view of an 이도류 pitcher for one game: reads go to the real player except the batting side; writes (fatigue, injury, form) reach the real player,
   batting-only state (stat rows, recent games, usage) goes to p.tw. */
const TW_VK={l10:1,use:1,gl:1,sf:1,pexp:1,dsb:1};
function twView(p,sd){ const T=p.tw; if(!T.hist)T.hist=[]; if(!T.v)T.v={}; const O={isP:false,r:T.r,pos:'DH',pot:T.pot,role:undefined,twV:1}; if(sd){ O.bk='b'+p.id; O.twSD=1; } /* cafe 12-19: sd = batting on his pitching day (separate box key) */
  return new Proxy(p,{ get(t,k){ if(k==='hist')return T.hist; if(Object.prototype.hasOwnProperty.call(O,k))return O[k]; if(TW_VK[k])return T.v[k]; return t[k]; },
    set(t,k,v){ if(k==='hist'){ T.hist=v; return true; } if(Object.prototype.hasOwnProperty.call(O,k))return true; if(TW_VK[k]){ T.v[k]=v; return true; } t[k]=v; return true; },
    deleteProperty(t,k){ if(TW_VK[k]){ delete T.v[k]; return true; } if(k==='hist'||Object.prototype.hasOwnProperty.call(O,k))return true; delete t[k]; return true; } }); }
/* cafe 12-19 (1167, 이도류 해외 연수): the other side as a player for overseas training. Ratings, potential, the year-growth base (gy) and the one-time
   potential raise (ovsPot) live on p.tw; everything else (age, injuries, team, personality) is the real player. No RNG */
function twSideView(p){ const T=p.tw; const O={isP:!p.isP,devQ:null,twV:1};
  const W={r:1,pot:1,gy:1,ovsPot:1};
  return new Proxy(p,{ get(t,k){ if(Object.prototype.hasOwnProperty.call(O,k))return O[k]; if(W[k])return T[k]; return t[k]; },
    set(t,k,v){ if(Object.prototype.hasOwnProperty.call(O,k))return true; if(W[k]){ T[k]=v; return true; } t[k]=v; return true; } }); }
/* side of an overseas trip: 'P' pitcher / 'B' batter. Only a two-way player (tw.m==='two') can go as his other side; a booking without side (old saves) and
   every other player go as the registered side. AI picks the side with more room (potential minus current), registered side on ties. No RNG */
function ovsSideReg(p){ return p&&p.isP?'P':'B'; }
function ovsSideOk(p){ return !!(p&&p.tw&&p.tw.m==='two'&&p.tw.r); }
function ovsSideOf(p,s){ return ovsSideOk(p)&&(s==='P'||s==='B')?s:ovsSideReg(p); }
function ovsSideAuto(p){ if(!ovsSideOk(p))return ovsSideReg(p); const a=p.pot-ovr(p), q=twSideView(p), b=q.pot-ovr(q); return b>a+1e-9?ovsSideReg(q):ovsSideReg(p); }
function ovsSideP(p,s){ return ovsSideOf(p,s)===ovsSideReg(p)?p:twSideView(p); }
function twReg(p){ const L=G.twIds=G.twIds||[]; if(!L.includes(p.id))L.push(p.id); }
/* cafe 12-17 (78원, 이도류 복귀): a player abroad is out of G.players (ovsLeave -> dropP), so twDaily drops his id from G.twIds; twDHCands reads only G.twIds,
   so a returning 이도류 kept his label (p.tw.m) but never batted again. twKeep = the rule twDaily uses to keep scanning; twBack re-registers at the return
   (35_abroad abroadYear); twIdsFix (load, migrateDraft) re-registers players dropped that way in old saves. p.tw itself (path, ratings) is never changed.
   Same for every club, no RNG, idempotent. */
const twKeep=p=>!!p&&!!p.tw&&!p.retired&&!(p.tw.m==='one'&&p.age>27&&twOvr2(p)<32&&!(p.tw.hist||[]).length);
function twBack(p){ if(twKeep(p))twReg(p); }
function twIdsFix(){ if(!G||!G.players)return 0; const S=new Set(G.twIds||[]); let n=0;
  for(const id in G.players){ const p=G.players[id]; if(!p||!p.tw||S.has(p.id)||!twKeep(p))continue; twReg(p); S.add(p.id); n++; } return n; }

/* ---- amateur generation (makeDraftClass, after start only) ---- */
function twGenClass(cls){ if(!twOn())return 0; let n=0;
  for(const id of cls||[]){ const p=G.players[id]; if(!p||!p.prospect||p.tw||p.foreign||p.ovsRet||(!p.isP&&p.pos==='C'))continue;
    if(ovr(p)<TW_GEN_OVR||p.pot<TW_GEN_POT)continue; /* owner 12-13: elite amateurs only (about 1-2 a class instead of ~9) */
    const t=withRng(rngHash('tw',G.year,p.id),()=>{ const base=p.college?.15:.3, m=p.pot>=60?1.2:1; if(R()>=base*m)return null;
      const pot2=clamp(p.pot-Math.abs(N(1.5,3)),25,78) /* elite at both (HS aces who bat cleanup) */, cur2=clamp(pot2-Math.max(0,p.pot-ovr(p))-Math.abs(N(1,1.5)),20,pot2), pos2=p.isP?pick(TW_POS):null;
      const q={isP:!p.isP,r:genRatings(!p.isP,cur2,pos2||'P')}; setOvr(q,cur2); return {r:q.r,pot:Math.round(pot2*10)/10,potB:Math.round(ovr(q)*10)/10,pos:pos2}; });
    if(!t)continue; p.tw={m:'am',r:t.r,pot:Math.max(t.pot,t.potB),potB:t.potB,pos:t.pos,y0:G.year,hist:[]}; twReg(p); n++; }
  if(n)twStat(G.year).am=n; return n; }
function twStat(y){ const S=G.twStat=G.twStat||{}; return S[y]=S[y]||{am:0,P:0,B:0,two:0}; } /* yearly counts (measurement, tests) */

/* ---- the choice ---- */
const twVal=(isP,r,pot)=>pot*.7+ovr({isP,r})*.3;
function twVals(p){ const a=twVal(p.isP,p.r,p.pot), b=twVal(!p.isP,p.tw.r,p.tw.pot); return p.isP?{P:a,B:b}:{P:b,B:a}; }
/* deterministic, same for every club: 이도류 only when both sides project as front-line (both ~ star potential) and close; else the better side (pitcher slight edge) */
function twRule(p){ const v=twVals(p); if(Math.min(v.P,v.B)>=TW_ELITE&&Math.abs(v.P-v.B)<=TW_GAP)return 'two'; return v.P+TW_PBIAS>=v.B?'P':'B'; }
const TW_CL={P:'투수',B:'타자',two:'이도류'};
function twSwap(p){ const T=p.tw; const r=p.r, pot=p.pot, pb=p.potB; p.r=T.r; p.pot=T.pot; T.r=r; T.pot=pot; if(T.potB!=null||pb!=null){ p.potB=T.potB??Math.round(ovr({isP:!p.isP,r:p.r})*10)/10; T.potB=pb; }
  const toB=p.isP; const H=p.hist||[], H2=T.hist||[]; const Z=toB?ZB:ZP;
  const keep=H2.slice(); for(const h of H)if(!keep.some(x=>x.y===h.y&&x.t===h.t&&x.lvl===h.lvl))keep.push(Object.assign({y:h.y,t:h.t,lvl:h.lvl},Z)); /* club membership rows stay (rings, club history) */
  keep.sort((a,b)=>a.y-b.y); p.hist=keep; T.hist=H;
  if(toB){ T.dl=p.delivery; delete p.delivery; delete p.role; p.isP=false; p.pos=T.pos||'1B'; T.pos=null; delete p.dsb; }
  else { T.pos=p.pos; p.isP=true; p.pos='P'; p.delivery=T.dl||pitchDelivery(p); delete p.dsb; }
  const V=T.v||{}; T.v={l10:p.l10,use:p.use,gl:p.gl,sf:p.sf}; if(p.pexp)T.v.pexp=p.pexp; p.l10=V.l10||[]; if(V.use)p.use=V.use; else delete p.use; if(V.gl)p.gl=V.gl; else delete p.gl; if(V.sf)p.sf=V.sf; else delete p.sf; if(V.pexp)p.pexp=V.pexp; else delete p.pexp;
  /* review 13 (12-02): fielding experience (pexp) travels with its role instead of being dropped (#50: CF 99 -> 0 after batter -> pitcher -> batter); a missing incoming form (sf) is cleared, not shared (#49) */
  for(const k of ['devQ','declP'])if(p[k]&&Object.keys(p[k].D||p[k]).some(x=>p.r[x]==null))delete p[k];
  trnRoleFix(p); /* devplan QC 12-17: focus order and this season's focus gains belong to the old role */ delete p.gcar; if(p.gy)p.gy.o=Math.floor(ovr(p)*100+1e-6)/100; }
function twApply(p,c,by){ const T=p.tw; if(!T||!TW_CL[c])return false; if((c==='B'&&p.isP)||(c!=='B'&&!p.isP))twSwap(p);
  const first=!T.ch; if(first)twStat(G.year)[c]++; if(first&&!T.cv)twWantCost(p,c); /* owner 12-16: the player's wish (47c_convert) */ T.m=c==='two'?'two':'one'; T.ch={y:first?G.year:T.ch.y,d:G.day,c,by}; if(!first)T.sw=G.year; delete T.ask;
  story(p,`${G.year} ${first?'프로 입단 진로':'진로 변경'}: ${TW_CL[c]}${c==='two'?'(투타 겸업)':''}`); return true; }
/* A saved report belongs to the role that was actually scouted. Do not apply the
   primary's draft potential, frozen pro evaluation or departure snapshot to the other side.
   twFlat owns its copy of r and hist is read only. This view never mutates the player. */
function twScout(p){
  const f=twFlat(p), keys=f.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit'];
  if(!Number.isFinite(f.pot)||keys.some(k=>!Number.isFinite(f.r[k])))return null;
  if(f.dEst)f.dEst={...f.dEst,ofp:null,sd:99};
  const rp=scoutReport(f);
  if(!rp||rp.unseen||rp.cur==null||(!rp.reveal&&(rp.historical||(f.team!==G.user&&scRulesOn()&&f.scProHold?.[G.user]))))return null;
  const S=scoutShow(f,rp), tools=keys.map(k=>S.tools.find(t=>t.k===k));
  if(!Number.isFinite(S.cur?.v)||tools.some(t=>!Number.isFinite(t?.v)))return null;
  return {f,rp,S,tools}; }
function twPotLabel(p,rp){ return rp?.reveal?String(dv(p.pot)):potTierP(rp,p)?.s||'?'; }
function twTxt(p){ const a=scoutReport(p), b=twScout(p);
  const line=(cur,pot)=>`종합 ${cur} · 잠재력 ${pot}`;
  const main=line(dvSeen(p),twPotLabel(p,a)), other=b?line(dvSeen(b.f),twPotLabel(b.f,b.rp)):'평가 없음';
  return `· 투수: ${p.isP?main:other}\n· 타자: ${p.isP?other:main}${p.isP?` (${POSK[p.tw.pos]||p.tw.pos||'야수'})`:''}`; }
function twAsk(p){ const T=p.tw, rec=twRule(p), want=T.want=twWant(p); T.m='pend'; T.ask={d:G.day,exp:G.day+14,rec,want};
  const m=mail('스카우트팀',`진로 결정: ${p.name}(투타겸업)`,`${p.name}은(는) 아마추어 시절 투수와 타자를 함께 했습니다. 프로에서 어느 쪽을 맡길지 정해 주세요.\n${twTxt(p)}\n\n· 투수/타자: 한쪽에 성장을 모읍니다. 다른 쪽 능력은 해마다 녹습니다.\n· 이도류: 선발로 던지고 다른 날 지명타자로 나섭니다. 성장을 양쪽에 나눠 먹어 각각 ${Math.round(TW_SPLIT*100)}% 속도로 크고, 피로·부상 위험이 큽니다. ${rec==='two'?'스카우트팀은 양쪽 모두 특급이라 버틸 만하다고 봅니다.':'스카우트팀은 이 선수가 이도류로 가면 대개 손해라고 봅니다.'}\n· 선수 희망: ${TW_CL[want]}. 희망대로 정하면 합의로 끝납니다. 반대로 정하면 사기와 관계가 조금 떨어지고, 일이 안 풀릴 때 희망 쪽으로 바꾸자고 할 가능성이 커집니다.\n· 정한 뒤에는 선수가 원할 때만 바뀝니다. 잘 풀리는 선수나 한 번 바꾼 선수는 다시 바꾸려 하지 않습니다.\n\n스카우트팀 추천: ${TW_CL[rec]}. ${dmd(T.ask.exp)}까지 정하지 않으면 선수 희망대로 합니다.`,{kind:'육성',ref:p.id,face:p.id,acts:[{l:'투수',a:'twPick',v:p.id+':P'},{l:'타자',a:'twPick',v:p.id+':B'},{l:'이도류',a:'twPick',v:p.id+':two'}]});
  if(m&&m.id)T.ask.mid=m.id; }
function twMailClose(mid,t){ const m=(G.mail||[]).find(x=>x.id===mid); if(!m||!(m.acts||[]).length)return; m.acts=[]; m.read=true; m.body+=`\n\n[결정] ${t}`; }
function twPick(id,c,auto){ const p=G.players[id]; const T=p&&p.tw; if(!T||T.m!=='pend')return '이미 진로가 정해졌습니다.'; if(!TW_CL[c])return '알 수 없는 선택입니다.';
  if(p.team!==G.user||G.unemp){ const r=twAiPick(p), mid0=T.ask&&T.ask.mid; twApply(p,r,'ai'); if(mid0)twMailClose(mid0,'구단을 떠나 그 구단이 정했습니다.'); /* review 13 (12-02, #48): twApply deletes T.ask, so read the mail id first */ return '우리 선수가 아닙니다.'; }
  const mid=T.ask&&T.ask.mid; twApply(p,c,auto?'auto':'gm'); const w=T.want, r=`${p.name}: ${TW_CL[c]}${auto?'(기한이 지나 선수 희망대로)':''}로 정했습니다${w&&!auto?c===w?' · 선수와 합의':` · 본인은 ${TW_CL[w]}를 원해 사기가 떨어졌습니다`:''}.`; if(mid)twMailClose(mid,r); return r; }
/* old→new owner 12-16: owner 12-13 allowed one GM switch (T.sw lock). Now no count: the GM suggests and the player decides (cvWill, 47c_convert);
   a player who already switched has staked his career on it and almost never wants to go back. T.sw = year of the last switch (record only). */
const twCur=p=>p.tw.m==='two'?'two':p.isP?'P':'B';
function twCanSwitch(p){ const T=p&&p.tw; return !!T&&!!T.ch&&(T.m==='two'||T.m==='one')&&!p.retired; }
const twSwTo=p=>twCanSwitch(p)?cvTargets(p):[];
function twSwitch(id,c){ const p=G.players[id]; if(!p||p.team!==G.user||G.unemp)return '우리 선수가 아닙니다.'; if(!TW_CL[c])return '알 수 없는 진로입니다.';
  if(twCur(p)===c)return '지금과 같은 진로입니다.'; const r=cvSuggest(p,c,'gm'); return r.ok?`${p.name}: ${TW_CL[c]}로 바꿨습니다.`:`${p.name}: ${r.r||cvNoLine(p,c,r.why)}`; }
/* daily (07_daily processDay): AI clubs decide the day after signing; our pending choices default at the deadline; Jan 10 AI re-check of young players */
function twDaily(){ if(!twOn()||!G.twIds||!G.twIds.length)return; const jan10=G.day===KD(1,10);
  for(const id of G.twIds.slice()){ const p=G.players[id]; if(!p||!p.tw){ G.twIds=G.twIds.filter(x=>x!==id); continue; } const T=p.tw;
    if(T.m==='am'){ if(p.team!=null&&!p.prospect){ if(p.team===G.user&&!G.unemp)twAsk(p); else twApply(p,twAiPick(p),'ai'); } continue; } /* owner 12-16: AI clubs follow the player's wish unless the gap is large */
    if(T.m==='pend'){ if(p.team!==G.user||G.unemp)twPick(id,twAiPick(p),true); else if(T.ask&&G.day>T.ask.exp)twPick(id,T.ask.want||twWant(p),true); continue; }
    if(jan10&&p.team!=null&&(p.team!==G.user||G.unemp)&&twCanSwitch(p)&&!T.cv&&!(p.cvT&&p.cvT.y===G.year)){ const c=twRule(p); if(c!=='two'&&c!==twCur(p))cvSuggest(p,c,'ai'); } /* the club suggests, the player decides (cvWill), like ours */
    if(!p.retired&&!twKeep(p))G.twIds=G.twIds.filter(x=>x!==id); /* long one-way: stop scanning (data kept) */ } }

/* ---- growth (04_growth develop, before the potential tidy) ---- */
function twDevelop(p,r0,T,age,svc){ const W=p.tw; if(!W||W.m==='am')return; const two=W.m==='two';
  if(two){ for(const k in p.r){ const d=p.r[k]-(r0[k]??p.r[k]); if(d>0)p.r[k]=Math.round((r0[k]+d*TW_SPLIT)*10)/10; } if(p.gcar>0)p.gcar=Math.round(p.gcar*TW_SPLIT*10)/10; }
  const q={isP:!p.isP,r:W.r}, o2=ovr(q);
  withRng(rngHash('twDev',G.year,p.id),()=>{ let g;
    if(W.m==='one'){ g=-(age<=22?.6:age<=26?1.2:1.8); W.pot=Math.max(o2+g,W.pot-1.5); }
    else { const k=p.realK??.75, potE=(W.potB??o2)+Math.max(0,W.pot-(W.potB??o2))*k, gap=Math.max(0,potE-o2), env=clamp((p.devLog&&p.devLog.env)||1,.5,1.6), f=two?TW_SPLIT:1;
      if(svc==='현역')g=-1; else if(age<=T.grow)g=gap*clamp(1/(T.grow-age+1.5),.1,.4)*rnd(.65,1.35)*env*f+N(0,.6); else if(age<=T.peak)g=N(.2,.8)*f; else g=-(age-T.fall+1)*.35-.2;
      g=Math.min(g,YEAR_GROW_CAP*f); }
    for(const k in W.r){ if(k==='vit')continue; W.r[k]=clamp(W.r[k]+g+N(0,.5),20,80); } roundR(q);
    if(ovr(q)>Math.max(W.pot,o2)+.05)setOvr(q,Math.max(W.pot,o2)); });
  if(age>=T.grow)W.pot=Math.min(W.pot,ovr(q)+Math.max(0,T.grow+3-age)*1.5+2); /* unrealised potential fades after the growth years, like the main side */
  W.pot=Math.round(clamp(Math.max(W.pot,ovr(q)),20,80)*10)/10; }

/* ---- games (06_game gameSide) ---- */
/* cafe 12-19 (등판일·다음 날 타자 출장): two game-plan settings per club, tw={sd,nd}. sd 등판일 타석 0 안 함 / 1 함 (today's starter may take the DH spot),
   nd 다음 날 지명타자 0 쉼 / 1 출장 (the day after a start). The manager's default comes from his rest tendency (mgrRestEff); AI clubs never have a plan,
   so they always use it (parity). Over his fatigue line (twDHFat, around TW_DH_FAT) he never bats, whatever the settings. Same-day rule from leagueRules(lg).game.twoWay:
   'out' (domestic/Japan/Taiwan: the starter bats in the DH spot, the club loses the DH and he leaves the game with the mound), 'stay' (US: pitcher and DH,
   stays as DH). Batting on a pitching day or the day after adds TW_SD_LOAD / TW_ND_LOAD fatigue scaled by 내구성·회복력 (twLoadF); injury risk follows
   fatigue through the existing fatigueGameRisk. No RNG anywhere here. */
const TW_SD_LOAD=4, TW_ND_LOAD=3;
const twPlanFix=v=>({sd:v&&+v.sd===1?1:0,nd:v&&+v.nd===1?1:0});
function twPlanNat(tid){ let re=50; try{ const m=mgrFx(tid); re=!m||m.interim?50:mgrRestEff(m); }catch(e){} return {sd:re<=40?1:0,nd:re<=50?1:0}; }
function twPlanOf(tid){ let g=null; try{ g=typeof gpOn==='function'&&gpOn()?gpCur(tid):null; }catch(e){} const t=g&&g.L&&g.L.tw; return t?twPlanFix(t):twPlanNat(tid); }
function twRuleOf(tid){ let r=null; try{ r=leagueRules('kr'); }catch(e){} return r&&r.game&&r.game.twoWay||'out'; }
const twDurV=p=>clamp(80-(clamp((p.inj??.1)*(typeof injStam==='function'?injStam(p):1),.03,.42)-.03)/.39*60,20,80);
const twLoadF=p=>clamp((1+(50-twDurV(p))/60)*(1+(50-(typeof recV==='function'?recV(p):50))/80),.6,1.6);
/* cafe 23152152 (12-19): the fatigue line over which an 이도류 does not bat moves with 회복력 (recV) and 내구성 (twDurV): 50 at 50/50, up to 60 for a
   very sturdy quick recoverer, down to 45. Monotone, clamped, no RNG; twDHReady, twSdOk and the screens use this one line */
const twDHFat=p=>clamp(TW_DH_FAT+((typeof recV==='function'?recV(p):50)-50)*.24+(twDurV(p)-50)*.12,45,60);
function twDHReady(p,sp,day,nd){ if(nd==null)nd=p.lastStart!=null&&day-p.lastStart===1?twPlanOf(p.team).nd:0; return p!==sp&&!fatigueWeekRest(p,day)&&p.lastApp!==day&&(p.lastStart==null||day-p.lastStart>1||(nd&&day-p.lastStart===1))&&(p.fat||0)<=twDHFat(p)&&healthy(p)&&!(p.susp>day); }
/* today's starter may also bat (plan sd, rested enough, never in a farm/world-build game) */
function twSdOk(p,day){ return !!p&&twIs(p)&&p.isP&&twPlanOf(p.team).sd===1&&!fatigueWeekRest(p,day)&&(p.fat||0)<=twDHFat(p)&&healthy(p)&&!(p.susp>day); }
/* same-day batting entry: the box key 'b'+id keeps his batting line apart from his pitching line (both under one id otherwise) */
const bbx=(s,p)=>s.box.get(p&&p.bk||p.id);
/* rule 'out': once relieved he leaves the game; the best bench bat takes his spot at the start of his club's next turn at bat (no RNG) */
function twSdLeave(s){ const v=s.twB, p=s.twSD; if(!v||!p||!v.bk||s.twRule!=='out'||s.cur===p||s.twSDx)return null; const i=s.order.indexOf(v); if(i<0)return null;
  let q=null, bv=-1e9; for(const x of s.bench){ if(!x||x.isP||x.twV||!healthy(x))continue; const o=offV(x); if(o>bv){ bv=o; q=x; } } if(!q)return null; s.twSDx=1;
  (s.outI=s.outI||{})[v.id]=i; (s.subIn=s.subIn||{})[q.id]=i; s.order[i]=q; s.posOf[q.id]='DH'; s.out.push(v); s.bench.splice(s.bench.indexOf(q),1); s.box.set(q.id,bz()); return q; }
/* cafe 12-19 (트레이드한 이도류가 타석에 안 섬): candidates were only the rotation and the first seven relievers, so an 이도류 deeper in the bullpen,
   outside an agreed plan's pitcher lists or new after a trade, never batted and never showed in the plan's DH choice. Any 1군 이도류 pitcher counts now
   (same rule for every club, no RNG). */
function twDHCands(tid,d){ if(WORLD_BUILD>0||!G.twIds||!G.twIds.length)return null; let L=null, act=null;
  for(const id of G.twIds){ const p=G.players[id]; if(!p||p.team!==tid||!p.isP||!twIs(p))continue; if(!(d.sp.includes(p)||d.pen.includes(p))){ act=act||new Set(actOf(tid)); if(!act.has(p))continue; } (L=L||[]).push(p); }
  return L; }
/* cafe 12-19: the 이도류 of a club as batting candidates (depth chart, plan screens): [{p, face (batting side, pos DH), ready (could bat as DH on 'day'), why}].
   Read only, no RNG. */
function twBatOpts(tid,day=G.day+1,sp=null){ let c=null; try{ c=twDHCands(tid,depth(tid)); }catch(e){ return []; } if(!c)return [];
  return c.map(p=>{ const ready=p===sp?twSdOk(p,day):twDHReady(p,sp,day); return {p,face:twBatFace(p),ready,why:ready?'':!healthy(p)?'부상':(p.fat||0)>twDHFat(p)?'피로':p===sp?'선발 등판일':p.lastStart!=null&&day-p.lastStart<=1?'선발 다음 날':''}; }); }
/* manager's call, same for every club: the best rested 이도류 bats as DH when his bat beats the current DH */
function twDHSet(ln,bench,cands,sp,day){ let best=null, bv=-1e9; for(const c of cands){ const sd=c===sp; if(sd?!twSdOk(c,day):!twDHReady(c,sp,day))continue; const v=twView(c,sd), s=offV(v); if(s>bv){ bv=s; best=v; } }
  if(!best)return null; const cur=ln.DH; if(cur&&offV(cur)>=bv-TW_DH_EDGE)return null; if(cur)bench.push(cur); ln.DH=best; return best; }
/* cafe 12-18 (선수 명단 UI): twDHSet preview for screens with no agreed lineup. Next game's projected starter and day, the same twDHReady test and
   TW_DH_EDGE margin; the DH shows as his batting side (twBatFace) and the replaced DH goes to the bench. Read-only: no RNG, no state writes */
function twShowDH(tid,d){ let c=null; try{ c=twDHCands(tid,d); }catch(e){ return d; } if(!c)return d;
  let g=null; try{ g=(projStarters(tid,1)||[])[0]||null; }catch(e){}
  const day=g&&g.d!=null?g.d:G.day+1, sp=g?g.sp:null; let best=null, bv=-1e9;
  for(const p of c){ if(p===sp?!twSdOk(p,day):!twDHReady(p,sp,day))continue; const v=offV(twBatFace(p)); if(v>bv){ bv=v; best=p; } }
  if(!best)return d; const cur=d.ln.DH; if(cur&&offV(cur)>=bv-TW_DH_EDGE)return d;
  const ln={...d.ln,DH:twBatFace(best)}; return {...d,ln,start:ORDER.filter(k=>ln[k]).map(k=>ln[k]),bench:cur?[...d.bench,cur]:d.bench}; }
const twAs=(s,p)=>s&&p&&s.twB&&s.twB.id===p.id?s.twB:s&&p&&s.twPH&&s.twPH.id===p.id?s.twPH:p; /* cafe 12-19: a designated 이도류 pinch hitter (gpTwPh) records as a batter too */

/* ---- stats (UI) ---- */
function twSeason(p,y,lvl){ if(!p||!p.tw||!(p.tw.hist||[]).length)return null; try{ return seasonTotal(twFlat(p),y,lvl||'1군'); }catch(e){ return null; } }
/* measurement / tests: league-wide counts */
function twCensus(){ const out={am:0,pend:0,two:0,one:0,pro2:0}; for(const id of G.twIds||[]){ const p=G.players[id]; if(!p||!p.tw)continue; out[p.tw.m]=(out[p.tw.m]||0)+1; if(p.tw.m==='two'&&p.team!=null)out.pro2++; } return out; }
