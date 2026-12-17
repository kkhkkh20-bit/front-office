/* ===== Career-path changes: 투수 ↔ 타자 ↔ 이도류 after signing, and the entry choice with the player's wish — owner 12-16 =====
 Owner conditions: 1. the player must want it. The GM only suggests (player meeting, or the two-way sheet buttons) and the player
   accepts or refuses; or the player asks first. 2. only players whose high-school record on the other side was good.
 Owner 12-16 (rev 4): no counters or "one switch only" rule. Wanting a change comes only when things really do not work (years without
   a 1군 place, stalled growth, age with no spot, injuries on his side); a player doing well does not want it, and a player who already
   changed has staked his career on the new path and almost never wants to go back (cvWill 'set' term). Same function for every club.
 High-school two-way record: fixed per player id (cvHs: pure hash, nothing stored). About a third of pitchers and a seventh of position
   players also played the other side (CV_SH); apt = u^2 so most records are ordinary and few outstanding. Rows are drawn from apt on
   demand (cvHsRows: withRng per id, display only, memory cache): a new world and every existing record stay as on main, no migration.
   Elite two-way amateurs (47_two_way, p.tw without .cv) have real ratings on both sides and always meet condition 2.
 Entry (owner rev 2/3): a drafted player with a good other-side record (cvEntry) or an elite two-way amateur (twAsk) picks 투수/타자/이도류
   with his club. The player has a wish (cvEOpts / twWant: ability gap + personality hash; 이도류 only when both sides are decent), the
   scouts a recommendation. Our GM answers a mail (default = the wish); AI clubs follow the wish unless it is unworkable (cvEAi / twAiPick).
   Choosing against the wish costs morale and bond (cvMisCost) and makes a later wish for that side likelier (cvWill 'wish' term).
 A change (cvDo) reuses the two-way structure: p.tw keeps the other side (rusts every winter unless 이도류: twDevelop), twSwap moves
   ratings/records. A brand-new side (no p.tw yet) is drawn from apt and age (cvGen): current ability well below its potential, and the
   player adapts in 2군 (p.cv.ad: no 1군 entry until then, 03_depth entryEligible). Most end ordinary; a high apt can make a star.
 Automatic requests (Jan 8) and AI suggestions (Jan 10) start from the second simulated season (cvLive); entry choices after the regular
   draft (twOn). All randomness is seeded per player (withRng/rngHash); the main R() stream is never used. */
const CV_SH={P:.36,B:.14}, CV_T1=.45, CV_T2=.7, CV_AGE=31, CV_ACC=.5, CV_SELF=.75, CV_SELF_P=.5, CV_AD1=330, CV_AD2=240, CV_ASK_D=8, CV_AI_D=10, CV_REQ_DAYS=14,
  CV_MIS_MOR=6, CV_MIS_BOND=4, CV_WISH_W=.3, CV_SET_W=1, CV_E_GAP=8, TW_WANT2=47;
const CV_POS=['SS','CF','3B','RF','LF','2B','1B','CF','RF','3B'];
const CV_CL={P:'투수',B:'타자',two:'이도류'};
const cvU=(...a)=>rngHash('cv',...a)/4294967296;
const cvLive=()=>twOn()&&G.startY!=null&&G.year>G.startY;
const cvSide=p=>p.isP?'P':'B';
const cvCur=p=>p.tw&&p.tw.m==='two'?'two':cvSide(p);
const cvElite=p=>!!p&&!!p.tw&&!p.tw.cv; /* two-way amateur with both sides rated (47_two_way) */
/* the high-school main side (the side of his amateur record), fixed at the first change */
const cvHsSide=p=>p.cvH||(p.cvE&&p.cvE.from)||cvSide(p);
function cvHs(p){ if(!p||p.foreign||p.id==null||cvElite(p))return null; const P0=cvHsSide(p)==='P';
  if(cvU(p.id,'has')>=(P0?CV_SH.P:CV_SH.B))return null;
  const apt=Math.round(Math.pow(cvU(p.id,'apt'),2)*1000)/1000; return {apt,tier:apt>=CV_T2?2:apt>=CV_T1?1:0,oP:!P0}; }
const CV_TIER=['평범','좋음','뛰어남'];
const cvSideTxt=oP=>oP?'투구':'타격';
/* high-school graduation year: amateur rows, then the draft year, then the age */
function cvHsEnd(p){ if(!p.college&&!p.ovsRet){ const A=(p.amY||[]).map(r=>+r.y).filter(Boolean); if(A.length)return Math.max(...A); }
  if(p.draft&&+p.draft.y)return +p.draft.y-(p.college?4:0); return G.year-(p.age||18)+18; }
/* other-side high-school rows {y,gr,...AM_BK|AM_PK} (display, measurement). Seeded per player, never the main R() */
const CV_HS_C=new Map();
function cvHsRows(p){ const h=cvHs(p); if(!h)return []; const end=cvHsEnd(p), key=p.id+'|'+end; let L=CV_HS_C.get(key);
  if(!L){ L=withRng(rngHash('cvHsRow',p.id,end),()=>{ const a=h.apt, z0=(a-.4)*3.2, out=[], n=h.tier>=1?3:R()<.5?2:1, vol=.6+a*.8, Lv=AM_LV.hs;
      for(let i=3-n;i<3;i++){ const d=-(2-i)*.3+N(0,.3), gr=i+1, y=end-(2-i);
        if(h.oP){ const z={o:z0+d,s:z0+d+N(0,.35),c:z0+d+N(0,.35),t:N(0,.5)}, outs=Math.max(6,Math.round((i===0?ri(9,30):ri(20,75))*vol)), x=simPit({},outs,0,amProbsP(z,Lv)); x.g=Math.max(2,Math.round(outs/ri(5,9))); out.push(Object.assign({y,gr},x)); }
        else { const s=N(0,.6), z={o:z0+d,c:z0+d+N(0,.35),p:z0+d+N(0,.35),e:z0+d+N(0,.35),s}, pa=Math.max(10,Math.round((i===0?ri(15,45):ri(40,95))*vol)), x=simBat({r:{spd:clamp(50+s*8,25,75)}},pa,0,null,amProbsB(z,Lv)); x.g=Math.max(4,Math.round(pa/3.4)); out.push(Object.assign({y,gr},x)); } }
      return out.map(r=>lineFill(r,h.oP,['cvhs',p.id,r.gr],{lgR:AM_LG_R})); }); CV_HS_C.set(key,L); }
  return L.filter(r=>r.y<G.year||(r.y===G.year&&!p.prospect)); }
/* both sides decent enough for a 이도류 wish (needs rated sides) */
function twTwoOk(p){ if(!p||!p.tw||!p.tw.r)return false; const v=twVals(p); return Math.min(v.P,v.B)>=TW_WANT2&&Math.abs(v.P-v.B)<=TW_GAP+3; }
/* condition 2 for a target side: his high-school main side always; the other side (or both, for 이도류) only with a good record */
function cvHsOk(p,t){ if(cvElite(p))return true; const h=cvHs(p), good=!!h&&h.tier>=1; return t==='two'?good:t===cvHsSide(p)||good; }
/* where the player could go: 이도류 only with both sides decent, or an entry wish for it */
function cvTargets(p){ if(!p)return []; const c=cvCur(p); return ['P','B','two'].filter(t=>t!==c&&cvHsOk(p,t)&&(t!=='two'||(p.tw?twTwoOk(p)||(p.cvE&&p.cvE.want==='two'):!!(p.cvE&&p.cvE.want==='two')))); }
/* default target: an unmet wish, else (이도류) the stronger side, else the other side */
function cvTgt(p){ const w=cvWish(p), c=cvCur(p); if(w&&w!==c&&cvTargets(p).includes(w))return w; if(c==='two'){ const v=twVals(p); return v.P+TW_PBIAS>=v.B?'P':'B'; } return c==='P'?'B':'P'; }
const cvWish=p=>(p.tw&&p.tw.want)||(p.cvE&&p.cvE.want)||null;
/* why a player cannot move to t ('' = status and high-school conditions hold; whether he wants to is cvWill) */
function cvElig(p,t){ if(!p||p.retired)return '은퇴한 선수입니다.'; if(p.foreign)return '외국인 선수는 국내 고교 기록이 없어 대상이 아닙니다.';
  if(p.prospect||p.team==null)return '프로 구단 소속 선수만 바꿀 수 있습니다.'; if((p.cvE&&p.cvE.m==='pend')||(p.tw&&(p.tw.m==='am'||p.tw.m==='pend')))return '입단 진로를 아직 정하지 않았습니다.';
  if(p.mil&&p.mil.until>G.day&&p.mil.from<=G.day)return '군 복무 중입니다.'; t=t||cvTgt(p); if(!CV_CL[t]||t===cvCur(p))return '지금과 같은 진로입니다.';
  if(!cvHsOk(p,t)){ const h=cvHs(p), side=t==='two'?'반대쪽':cvSideTxt(t==='P'); return h?`고교 시절 ${side} 성적이 평범해 대상이 아닙니다.`:`고교 시절 ${side} 기록이 없습니다.`; }
  if(!cvTargets(p).includes(t))return '양쪽 능력이 모두 받쳐 주지 않아 이도류는 어렵습니다.';
  if(p.age>CV_AGE)return `${p.age}세라 진로를 바꾸기 늦었습니다.`; return ''; }
/* 1군 use over last season and this one (0..1) */
function cvUse(p){ let pa=0, outs=0; for(const y of [G.year-1,G.year]){ let h=null; try{ h=seasonTotal(p,y,'1군'); }catch(e){} if(h){ pa=Math.max(pa,h.pa||0); outs=Math.max(outs,h.outs||0); } } return p.isP?clamp(outs/300,0,1):clamp(pa/350,0,1); }
/* long injuries in the last two years (his side blocked) */
const cvInj=p=>(p.injHist||[]).filter(i=>i&&+i.y>=G.year-1&&(i.days||0)>=60).length;
/* willingness, same for every club. s >= CV_ACC: accepts a suggestion; s >= CV_SELF: may ask first. Wanting a change only comes when
   things do not work; set: a player who already changed has staked his career on it. */
function cvWill(p,t){ t=t||cvTgt(p); const e=cvElig(p,t); if(e)return {s:-9,why:'no',r:e}; const c=cvCur(p), o=ovr(p), gap=Math.max(0,(p.pot||o)-o), use=cvUse(p), a=p.age, h=cvHs(p), w=cvWish(p);
  const yrs=p.draft&&+p.draft.y?G.year-+p.draft.y:9, v=p.tw&&p.tw.r?twVals(p):null;
  const W={use:(1-use)*.45, weak:o<44?.2:o<48?.08:o>=52?-.15:0, stall:gap<3?.15:gap<7?0:-.25, age:a<=20?-.3:a<=26?0:a<=28?-.15:a<=30?-.35:-1, rookie:yrs<2?-.25:0, inj:Math.min(2,cvInj(p))*.1,
    apt:v?((t==='two'?Math.min(v.P,v.B):v[t])>(c==='two'?Math.max(v.P,v.B):v[c])+3?.15:0):h&&h.tier>=2&&t!==cvHsSide(p)?.15:0,
    wish:w&&t===w&&c!==w?CV_WISH_W:w&&c===w?-.2:0, set:p.cv||(p.tw&&p.tw.sw!=null)?-CV_SET_W:0, pride:-cvU(p.id,'pride')*.35, mood:(p.mor??60)<45?.05:0};
  if(c==='two'&&t!=='two'&&v&&Math.abs(v.P-v.B)>TW_GAP)W.apt=.25; /* 이도류 whose weaker side fell behind */
  const s=Object.values(W).reduce((x,y)=>x+y,0), neg=Object.entries(W).filter(([,x])=>x<0).sort((x,y)=>x[1]-y[1])[0];
  return {s:Math.round(s*1000)/1000,why:s>=CV_ACC?(W.wish>0?'wish':W.inj>0?'inj':W.use>=.3?'use':W.stall>0?'stall':'apt'):neg?neg[0]:'pride'}; }
/* AI club side: wants the change when the player has no place now and the other side may work (이도류 only near the elite line) */
function cvAiWant(p,t){ t=t||cvTgt(p); const u=cvUse(p), o=ovr(p); if(p.age>27||(t!=='two'&&cvCur(p)!=='two'&&(p.pot||o)-o>=5))return false; /* the club does not push a player who is still growing */ if(t==='two'){ const v=p.tw&&p.tw.r?twVals(p):null; return !!v&&Math.min(v.P,v.B)>=TW_ELITE-3; }
  if(cvCur(p)==='two')return true; if(cvElite(p)||t===cvHsSide(p))return u<.3&&o<46; const h=cvHs(p); if(!h)return false; return h.tier>=2?(u<.3&&o<46):(u<.15&&o<42&&(p.pot||o)<44); }
/* new-side ratings from the aptitude and age (seeded per player and year) */
function cvProj(h,age){ return clamp(18+Math.pow(h.apt,1.6)*46-Math.max(0,age-24)*1.5,25,72); }
function cvGen(p,h,tag){ const toB=!!p.isP, age=p.age;
  return withRng(rngHash('cvNew',tag,p.id,G.year),()=>{ const pot=clamp(cvProj(h,age)+N(0,2.5),25,75), gap=Math.max(3,(age<=21?15:age<=24?12:age<=27?9:6)+N(0,1.5)), cur=clamp(pot-gap,20,pot), pos=toB?pick(CV_POS):'P';
    const q={isP:!toB,r:genRatings(!toB,cur,pos)}; setOvr(q,cur); return {r:q.r,pot:Math.round(pot*10)/10,potB:Math.round(ovr(q)*10)/10,pos:toB?pos:null}; }); }
/* move to t on the two-way structure (p.tw must exist): swap so the main side is t (이도류 is stored as a pitcher) */
function cvSet(p,t,tag){ const T=p.tw; if((t==='B'&&p.isP)||(t!=='B'&&!p.isP))withRng(rngHash('cvSwap',tag,p.id,G.year,G.day),()=>twSwap(p)); T.m=t==='two'?'two':'one'; twReg(p); }
function cvDo(p,t,by){ const from=cvCur(p); if(!p.cvH&&!cvElite(p))p.cvH=cvHsSide(p); let fresh=false;
  if(!p.tw){ const o=cvGen(p,cvHs(p),'cv'); p.tw={m:'one',r:o.r,pot:Math.max(o.pot,o.potB),potB:o.potB,pos:o.pos,y0:G.year,hist:[],cv:1,ch:{y:G.year,d:G.day,c:from,by:'pre'}}; fresh=true; }
  const T=p.tw; cvSet(p,t,'cv'); T.sw=G.year; if(!T.ch)T.ch={y:G.year,d:G.day,c:t,by};
  const newSide=t!=='two'&&from!=='two'; /* a one-way move to the other side: he has to learn it in 2군 (fresh side: longer unless a strong record) */
  const h=cvHs(p); p.cv={y:G.year,d:G.day,from,to:t,by,n:((p.cv&&p.cv.n)||0)+1}; if(newSide)p.cv.ad=G.day+(fresh&&!(h&&h.tier>=2)?CV_AD1:CV_AD2);
  p.cvT={y:G.year,d:G.day,a:1}; if(newSide&&p.e1){ p.e1=false; p.downDay=G.day; } delete p.cvReq;
  story(p,`${G.year} ${CV_CL[t]} 전향 (${by==='ask'?'본인 요청':'구단 권유'})${newSide?' · 2군에서 적응':''}`);
  cvLogAdd({k:'cv',id:p.id,t:p.team,from,to:t,by}); return true; }
function cvLogAdd(o){ const L=G.cvLog=G.cvLog||[]; L.push(Object.assign({y:G.year,d:G.day,ai:o.t!==G.user?1:0},o)); if(L.length>300)L.splice(0,L.length-300); }
const cvAdapt=p=>!!p&&!!p.cv&&p.cv.ad>G.day;
/* morale and bond cost of choosing against the player's wish (same for every club) */
function cvMisCost(p){ p.mor=clamp((p.mor??60)-CV_MIS_MOR,0,100); try{ const S=p.team===G.user?G.personal:team(p.team)?.gm?.personal, c=S&&S.contacts&&S.contacts['pl:'+p.id]; if(c&&Number.isFinite(c.bond))c.bond=clamp(c.bond-CV_MIS_BOND,0,100); }catch(e){} }
/* a suggestion (any club): the player answers by cvWill. Asking again the same year gets the same answer and annoys him a little */
function cvSuggest(p,t,by){ t=t||cvTgt(p); const e=cvElig(p,t); if(e)return {ok:false,r:e}; const again=!!(p.cvT&&p.cvT.y===G.year&&!p.cvT.a);
  const w=cvWill(p,t); if(w.s<CV_ACC){ p.cvT={y:G.year,d:G.day,a:0}; p.mor=clamp((p.mor??60)-(again?3:2),0,100); return {ok:false,why:w.why,again}; }
  cvDo(p,t,by); return {ok:true,why:w.why}; }
const CV_NO_L={set:'이미 한 번 길을 바꿨습니다. 이 길에 다 걸었어요. 이제 와서 돌아갈 수는 없습니다.',wish:'저는 지금 하는 게 원래 하고 싶던 겁니다. 바꿀 생각 없습니다.',stall:'아직 제 자리에서 더 클 수 있다고 생각합니다. 조금만 더 지켜봐 주세요.',weak:'지금 자리에서 잘 풀리고 있는데요. 바꿀 생각은 없습니다.',rookie:'아직 프로 와서 얼마 안 됐습니다. 지금 자리에서 먼저 해 볼게요.',pride:'저는 이 자리가 좋습니다. 여기서 승부를 보고 싶어요.'};
function cvNoLine(p,t,why){ if(why==='age')return p.age<=20?CV_NO_L.rookie:'이 나이에 처음부터 다시 하기는 어렵습니다.'; if(why==='use')return CV_NO_L.weak; return CV_NO_L[why]||CV_NO_L.pride; }
function cvYesLine(p,t,why){ const to=CV_CL[t]; if(why==='wish')return `사실 입단할 때부터 ${to}를 하고 싶었습니다. 해 보겠습니다.`; if(why==='inj')return `몸 때문에 지금 쪽은 버거웠습니다. ${to}로 해 보겠습니다.`; if(why==='use')return `솔직히 지금 자리에선 기회가 안 보였어요. ${to}로 해 보겠습니다.`; if(why==='stall')return `저도 요즘 한계를 느끼고 있었습니다. ${to}로 해 보겠습니다.`; return t==='two'?'양쪽 다 해 보고 싶었습니다. 해 보겠습니다.':`고교 때 ${cvSideTxt(t==='P')}은 자신 있었어요. 해 보겠습니다.`; }
/* our GM in a meeting (53_meeting): lines for the conversation */
function cvMeet(id,t){ const p=G.players[id]; if(!p||p.team!==G.user||G.unemp)return {sys:'우리 선수가 아닙니다.'}; t=t||cvTgt(p); const to=CV_CL[t];
  const me=t==='two'?'양쪽 다 해 보는 건 어때? 던지는 날 말고는 지명타자로도 쓰고 싶은데.':t===cvHsSide(p)&&cvSide(p)!==t?`고교 때 주로 ${to}였지. ${to}로 돌아가 보는 건 어때?`:`고교 때 ${cvSideTxt(t==='P')}도 곧잘 했다던데, ${to}로 다시 시작해 보는 건 어때?`;
  const r=cvSuggest(p,t,'gm'); if(r.r)return {me,them:null,sys:r.r};
  if(!r.ok)return {me,them:(r.again?'그 얘기는 얼마 전에도 하셨잖아요. ':'')+cvNoLine(p,t,r.why),sys:`거절${r.again?' · 같은 이야기를 또 꺼내 기분이 조금 상했습니다':''}`};
  return {me,them:cvYesLine(p,t,r.why),sys:`${p.name}: ${to}${p.cv.ad?` · 2군에서 적응(${dmd(p.cv.ad)}까지)`:''}`}; }
/* player-initiated requests (Jan 8): our club gets a mail, AI clubs answer by cvAiWant. Same willingness for everyone */
function cvAsks(){ for(const p of Object.values(G.players)){ if(!p||p.team==null||p.cvReq||(p.cvT&&p.cvT.y===G.year))continue; const t=cvTgt(p);
    if(cvElig(p,t)||cvWill(p,t).s<CV_SELF||cvU(p.id,'ask',G.year)>=CV_SELF_P)continue; const w=cvWill(p,t); p.cvT={y:G.year,d:G.day,a:0,ask:1};
    if(p.team===G.user&&!G.unemp){ const to=CV_CL[t]; p.cvReq={d:G.day,exp:G.day+CV_REQ_DAYS,t};
      const m=mail(p.name,`${to}${t==='two'?'를 하고':' 전향을 하고'} 싶습니다`,`${p.name}(${posLabel(p)}, ${p.age}세)이(가) 면담을 청했습니다.\n"${cvYesLine(p,t,w.why).replace(/ 해 보겠습니다\.$/,'').replace(/해 보겠습니다\.$/,'')} ${to}${t==='two'?'로 뛰게':'로 바꾸게'} 해 주십시오."\n\n· 허락하면 바로 바뀝니다.${t!=='two'&&cvCur(p)!=='two'?' 새 쪽은 2군에서 적응합니다. 지금 쪽 능력은 해마다 녹고, 새 쪽은 고교 시절 재능만큼 큽니다. 대부분은 평범하게 끝납니다.':t==='two'?' 이도류는 성장이 양쪽으로 나뉘고 피로·부상 위험이 커서, 양쪽이 특급이 아니면 대개 손해입니다.':' 쓰지 않는 쪽 능력은 해마다 녹습니다.'}\n· 한 번 길을 바꾼 선수는 다시 바꾸려 하지 않습니다.\n· 거절하거나 ${dmd(p.cvReq.exp)}까지 답하지 않으면 지금처럼 두고, 선수 기분이 조금 상합니다.`,{kind:'육성',ref:p.id,face:p.id,acts:[{l:'허락',a:'cvAns',v:p.id+':1'},{l:'지금처럼',a:'cvAns',v:p.id+':0'}]});
      if(m&&m.id)p.cvReq.mid=m.id; (G.cvReq=G.cvReq||[]).push(p.id); continue; }
    if(cvAiWant(p,t))cvDo(p,t,'ask'); else p.mor=clamp((p.mor??60)-4,0,100); } }
function cvAnswer(id,yes,auto){ const p=G.players[id]; const Q=p&&p.cvReq; if(!Q)return '이미 답한 요청입니다.'; const mid=Q.mid; delete p.cvReq; G.cvReq=(G.cvReq||[]).filter(x=>x!==id);
  if(p.team!==G.user||G.unemp){ if(mid)twMailClose(mid,'구단을 떠났습니다.'); return '우리 선수가 아닙니다.'; }
  const ok=!!yes&&!cvElig(p,Q.t)&&cvDo(p,Q.t,'ask'); if(!ok)p.mor=clamp((p.mor??60)-4,0,100);
  const r=ok?`${p.name}: ${CV_CL[cvCur(p)]}로 바꿨습니다.${p.cv.ad?` ${dmd(p.cv.ad)}까지 2군에서 적응합니다.`:''}`:`${p.name}: 지금처럼 ${CV_CL[cvCur(p)]}로 뜁니다${auto?'(기한이 지나)':''}.`; if(mid)twMailClose(mid,r); return r; }
/* AI suggestions (Jan 10): one per club a year, the player answers by cvWill like ours. Elite two-way players: twDaily (twRule) */
function cvAiRound(){ const by={}; for(const p of Object.values(G.players)){ if(!p||p.team==null||p.team===G.user||cvElite(p)||(p.cvT&&p.cvT.y===G.year))continue; const t=cvTgt(p); if(cvElig(p,t)||!cvAiWant(p,t))continue; (by[p.team]=by[p.team]||[]).push([p,t]); }
  for(const k in by){ const L=by[k].sort((a,b)=>(cvHs(b[0])?.apt||0)-(cvHs(a[0])?.apt||0)||a[0].id-b[0].id); for(const [p,t] of L){ if(cvSuggest(p,t,'ai').ok)break; } } }

/* ---- entry choice: the player's wish and the scouts' advice ---- */
function cvEOpts(p){ const h=cvHs(p), main=cvSide(p), opp=main==='P'?'B':'P', proj=cvProj(h,p.age), pot=p.pot||ovr(p), lean=(cvU(p.id,'ewant')-.5)*10;
  const two=h.tier>=2&&Math.min(proj,pot)>=TW_WANT2&&Math.abs(proj-pot)<=TW_GAP+3&&cvU(p.id,'etwo')<.6;
  return {main,opp,proj,pot,want:two?'two':proj+lean>pot+1?opp:main,rec:proj>pot+3?opp:main}; }
/* AI clubs: the wish unless it is unworkable (이도류 far below the elite line, or a large gap against the scouts) */
function cvEAi(p,E){ if(E.want==='two')return Math.min(E.proj,E.pot)>=TW_ELITE-3?'two':E.rec; return E.want!==E.rec&&Math.abs(E.proj-E.pot)>CV_E_GAP?E.rec:E.want; }
function cvEApply(p,c,by){ const E=p.cvE; if(!E||E.m!=='pend')return false; const mis=c!==E.want;
  if(c!==E.from){ const o=cvGen(p,cvHs(p),'entry'); p.tw={m:'one',r:o.r,pot:Math.max(o.pot,o.potB),potB:o.potB,pos:o.pos,y0:G.year,hist:[],cv:1,ch:{y:G.year,d:G.day,c,by}}; cvSet(p,c,'entry'); }
  p.cvH=E.from; Object.assign(E,{m:'done',c,by,y:G.year,d:G.day}); if(mis){ E.mis=1; cvMisCost(p); } delete E.exp; delete E.mid; delete E.proj; delete E.pot;
  story(p,`${G.year} 프로 입단 진로: ${CV_CL[c]}${mis?` (본인은 ${CV_CL[E.want]} 희망)`:''}`); cvLogAdd({k:'entry',id:p.id,t:p.team,to:c,by,mis:mis?1:0}); return true; }
function cvEntry(p){ const E0=cvEOpts(p); p.cvE={m:'pend',from:E0.main,want:E0.want,rec:E0.rec,proj:Math.round(E0.proj*10)/10,pot:E0.pot};
  if(p.team!==G.user||G.unemp)return cvEApply(p,cvEAi(p,p.cvE),'ai');
  const E=p.cvE, h=cvHs(p); E.exp=G.day+CV_REQ_DAYS;
  const m=mail('스카우트팀',`진로 결정: ${p.name}(고교 투타 겸업)`,`${p.name}은(는) 고교 시절 ${CV_CL[E0.main]}로 뛰면서 ${cvSideTxt(E0.opp==='P')}도 ${CV_TIER[h.tier]} 성적을 냈습니다. 입단하면서 어느 쪽을 맡을지 선수와 정해 주세요.\n· 선수 희망: ${CV_CL[E.want]}\n· 스카우트팀 추천: ${CV_CL[E.rec]} (${CV_CL[E0.opp]} 쪽: ${h.tier>=2?'가능성 있음':'가능성 조금 있음'})\n\n· 희망대로 정하면 합의로 끝납니다. 반대로 정하면 사기와 관계가 조금 떨어지고, 일이 안 풀릴 때 희망 쪽으로 바꾸자고 할 가능성이 커집니다.\n· 이도류: 성장이 양쪽으로 나뉘고 피로·부상 위험이 커서, 양쪽이 특급이 아니면 대개 손해입니다.\n· 정한 뒤에는 선수가 원할 때만 바뀝니다. 잘 풀리는 선수나 한 번 바꾼 선수는 다시 바꾸려 하지 않습니다.\n${dmd(E.exp)}까지 정하지 않으면 선수 희망대로 합니다.`,{kind:'육성',ref:p.id,face:p.id,acts:[{l:'투수',a:'cvEPick',v:p.id+':P'},{l:'타자',a:'cvEPick',v:p.id+':B'},{l:'이도류',a:'cvEPick',v:p.id+':two'}]});
  if(m&&m.id)E.mid=m.id; (G.cvReq=G.cvReq||[]).push(p.id); return true; }
function cvEPick(id,c,auto){ const p=G.players[id], E=p&&p.cvE; if(!E||E.m!=='pend')return '이미 진로가 정해졌습니다.'; if(!CV_CL[c])return '알 수 없는 선택입니다.'; const mid=E.mid; G.cvReq=(G.cvReq||[]).filter(x=>x!==id);
  if(p.team!==G.user||G.unemp){ cvEApply(p,cvEAi(p,E),'ai'); if(mid)twMailClose(mid,'구단을 떠나 그 구단이 정했습니다.'); return '우리 선수가 아닙니다.'; }
  const mis=c!==E.want; cvEApply(p,c,auto?'auto':'gm'); const r=`${p.name}: ${CV_CL[c]}로 정했습니다${auto?'(기한이 지나 선수 희망대로)':mis?` · 본인은 ${CV_CL[E.want]}를 원해 사기가 떨어졌습니다`:' · 선수와 합의'}.`; if(mid)twMailClose(mid,r); return r; }
/* drafted this year with a good other-side record; once after the regular draft (state: G.cvEY) */
function cvEntryRound(){ for(const k of (G.draft.picks||[])){ const p=k&&k.pid>0&&G.players[k.pid]; if(!p||p.cvE||p.tw||p.prospect||p.team==null||!p.draft||p.draft.y!==G.year)continue; const h=cvHs(p); if(!h||h.tier<1)continue; cvEntry(p); } }

/* ---- elite two-way entrants (47_two_way): the same wish and cost ---- */
function twWant(p){ const T=p.tw; if(T.want)return T.want; const v=twVals(p); if(twTwoOk(p)&&cvU(p.id,'twTwo')<.6)return 'two'; return v.P-v.B+(cvU(p.id,'tww')-.5)*8>=0?'P':'B'; }
function twAiPick(p){ const w=twWant(p), r=twRule(p), v=twVals(p); if(w==='two')return Math.min(v.P,v.B)>=TW_ELITE-3?'two':r==='two'?(v.P+TW_PBIAS>=v.B?'P':'B'):r; if(w!==r&&r!=='two'&&Math.abs(v.P-v.B)>TW_GAP*1.5)return r; return w; }
function twWantCost(p,c){ const T=p.tw, w=T.want||twWant(p); T.want=w; if(c===w)return false; T.mis=1; cvMisCost(p); return true; }

function cvDaily(){ if(!G||!G.players)return;
  for(const id of (G.cvReq||[]).slice()){ const p=G.players[id]; if(p&&p.cvE&&p.cvE.m==='pend'){ if(p.team!==G.user||G.unemp||G.day>p.cvE.exp)cvEPick(id,p.cvE.want,true); continue; }
    if(!p||!p.cvReq){ G.cvReq=(G.cvReq||[]).filter(x=>x!==id); continue; } if(p.team!==G.user||G.unemp||G.day>p.cvReq.exp)cvAnswer(id,false,true); }
  if(twOn()&&G.draft&&G.draft.done&&G.draft.y===G.year&&G.cvEY!==G.year){ G.cvEY=G.year; cvEntryRound(); }
  if(!cvLive())return; if(G.day===KD(1,CV_ASK_D))cvAsks(); if(G.day===KD(1,CV_AI_D))cvAiRound(); }
/* coach/scout words only (owner: no numbers) */
function cvWord(p){ if(!p)return null; if(p.cv&&cvAdapt(p))return `${CV_CL[cvCur(p)]} 전향 적응 중(${dmd(p.cv.ad)}까지 2군)`; if(p.cv)return `${p.cv.y}년 ${CV_CL[p.cv.to]||CV_CL[cvCur(p)]}(으)로 바꿈`;
  const t=cvTargets(p).filter(x=>x!=='two')[0]; if(!t){ const h=cvHs(p); return h?`${CV_CL[h.oP?'P':'B']} 전향 어려움(고교 기록 평범)`:null; } if(cvElite(p)||t===cvHsSide(p))return `${CV_CL[t]} 쪽도 가능(고교 때 함께 함)`;
  const h=cvHs(p); return h.tier>=2?`${CV_CL[t]} 전향 가능성 있음`:`${CV_CL[t]} 전향 가능성 조금 있음`; }
/* measurement / tests */
function cvCensus(){ const o={hs:0,ok:0,top:0,conv:0}; for(const p of Object.values(G.players)){ if(!p||p.retired||p.foreign)continue; if(p.cv)o.conv++; const h=cvHs(p); if(!h)continue; o.hs++; if(h.tier>=1)o.ok++; if(h.tier>=2)o.top++; } return o; }
