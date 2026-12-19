/* ===== Retired-player careers (12-19) =====
   A second layer on top of ob.path: what a retired player does while he holds no pro job.
   pro: looks for a pro coach/scout/front job (old behavior). tv: commentator. yt: baseball content creator.
   acad: private coach or academy. am: independent, amateur or youth coach. out: left baseball, shown only as
   OBC_SECOND (no named job). out/yt/acad stay out of the pro and school coach pools until their return year
   cr.b; some never return. The draw is hashed (withRng(rngHash('obCareer',...))), so main R() is untouched.
   obcSync stores it on the first day advance (new games and old saves alike) and for each new retiree the
   next day. Until that first sync nothing changes, so a new world and its first markets match main.
   Between syncs a new retiree's career is computed on the fly with no side effects. */
const OBC={v:1,lbl:{pro:'프로 지도자·스카우트·프런트',tv:'해설위원',yt:'유튜버·야구 콘텐츠',acad:'사설 코치·야구 아카데미',am:'독립·사회인·유소년 지도자',out:'야구 외 제2의 직업'},
  away:{out:[.35,3,8],yt:[.45,2,7],acad:[.55,3,8]},backAge:60,newsFame:68,backFame:55};
const OBC_SECOND='야구 외 제2의 직업';
const OBC_AM=['독립리그 코치','사회인 야구 감독','유소년 야구단 감독','대학 야구부 코치'];
const obcMemo=new WeakMap();
function obcOn(){ return !WORLD_BUILD; }
function obcPick(w){ let x=R()*w.reduce((s,a)=>s+a[1],0); for(const [k,v] of w){ x-=v; if(x<=0)return k; } return w[w.length-1][0]; }
function obcCalc(ob){
  return withRng(rngHash('obCareer',ob.id,ob.fid,ob.retY),()=>{
    const P=ob.pers||{pro:10,amb:10,loy:10,temp:10}, fame=ob.fame||0, ys=ob.ys||0, cat=ob.pos==='포수';
    let fr=null; try{ fr=obFr(ob); }catch(e){}
    let k='pro';
    if(ob.minor)k=ob.am?'am':'pro'; /* short careers keep 33b_ob_cycle's choice */
    else if(ob.pc||fr||(ob.cy||0)+(ob.sy||0)+(ob.fy||0)>0||ob.alt&&ob.alt.k&&ob.alt.k!=='hsx')k=ob.path==='media'?'tv':'pro';
    else if(ob.path==='media')k=obcPick([['tv',2+(fame>=70?3:fame>=55?1:0)],['yt',1.5+(P.temp>=14?1:0)+(fame<55?1:0)+((ob.age||40)<36?.5:0)]]);
    else if(ob.path==='coach')k=obcPick([['pro',6+(cat?2:0)+Math.min(3,ys/4)+P.pro/10],['tv',fame>=70?2:0],['yt',fame>=60&&P.temp>=12?.6:.3],['acad',1.2+P.amb/10],['am',1.2+P.loy/10],['out',.8+(P.pro<8?.8:0)+(ys<6?.6:0)]]);
    else k=obcPick([['pro',6],['out',1.2+(P.pro<8?.6:0)]]);
    const cr={v:OBC.v,k}, A=OBC.away[k], u=R(), u2=R(), u3=R(), u4=R();
    if(A&&u<A[0]){ const b=ob.retY+A[1]+Math.floor(u2*(A[2]-A[1]+1)); if((ob.age||40)+b-G.year<=OBC.backAge)cr.b=b; }
    if(k==='acad')cr.t=u3<.5?'야구 아카데미 운영':'사설 야구 코치';
    if(k==='am')cr.t=ob.am||(ob.school&&u3<.35?`모교 ${ob.school} 코치`:OBC_AM[Math.floor(u4*OBC_AM.length)]);
    return cr; }); }
function obcGet(ob){ if(!ob||ob.retY==null)return null; if(ob.cr)return ob.cr; if(!obcOn()||!G.obcV)return null;
  let c=obcMemo.get(ob); if(!c){ try{ c=obcCalc(ob); }catch(e){ c=null; } if(c)obcMemo.set(ob,c); } return c; }
function obcBack(ob,c=obcGet(ob)){ return !!c&&(c.r!=null||c.b!=null&&G.year>=c.b||c.k==='yt'&&ob.path==='coach'); }
/* away from baseball: not a coach, scout or school-coach candidate, for the user and AI clubs alike */
function obcAway(ob){ if(!obcOn())return false; const c=obcGet(ob); return !!(c&&OBC.away[c.k]&&!obcBack(ob,c)); }
function obcYears(ob){ const n=G.year-ob.retY; return n>=1?` · ${n}년째`:''; }
/* obWhere text for a free (or waiting) OB; null keeps the old text */
function obcText(ob,wait){ try{ const c=obcGet(ob); if(!c)return null;
  if(OBC.away[c.k]&&obcBack(ob,c))return wait?null:`야구계 복귀 · ${OBPATH[ob.path]||'지도자'} 자리를 찾는 중`;
  if(c.k==='tv')return '해설위원'+obcYears(ob);
  if(c.k==='yt')return '야구 유튜버'+obcYears(ob);
  if(c.k==='acad')return (c.t||'사설 야구 코치')+obcYears(ob);
  if(c.k==='am')return ob.minor?ob.am||c.t:(c.t||OBC_AM[0])+obcYears(ob);
  if(c.k==='out')return OBC_SECOND;
  return null; }catch(e){ return null; } }
/* path line on OB cards ('지도자의 길'), for people without a pro job */
function obcPathLine(ob,w){ const c=(!w||w.k==='free'||w.k==='wait')?obcGet(ob):null;
  if(c&&OBC.away[c.k]&&!obcBack(ob,c))return c.k==='out'?'야구를 떠남':OBC.lbl[c.k];
  if(c&&OBC.away[c.k])return `야구계 복귀 · ${OBPATH[ob.path]}의 길`;
  if(c&&(c.k==='tv'||c.k==='am')&&ob.path!=='media')return `${OBC.lbl[c.k]} · ${OBPATH[ob.path]}의 길`;
  return `${OBPATH[ob.path]}의 길`; }
function obcMediaWord(ob){ const c=obcGet(ob); return c&&c.k==='yt'?'야구 콘텐츠':'해설'; }
const OBC_DEBUT={tv:'해설위원으로 마이크를 잡았습니다',yt:'야구 유튜브 채널을 열었습니다',acad:'레슨을 시작했습니다',am:'맡았습니다',out:'야구를 떠나 제2의 직업을 시작했습니다'};
const OBC_BACK={out:'제2의 직업을 접고 야구계로 돌아왔습니다',yt:'방송 활동을 접고 지도자의 길을 택했습니다',acad:'아카데미를 정리하고 프로 지도자 자리를 찾습니다'};
function obcDebut(ob,c){ const t=c.k==='acad'?`${c.t}로 ${OBC_DEBUT.acad}`:c.k==='am'?`${c.t}를 ${OBC_DEBUT.am}`:OBC_DEBUT[c.k];
  if(!t||c.k==='am'&&ob.minor)return; /* short-career amateur coaches already have their line (33b) */
  (ob.log=ob.log||[]).push({y:G.year,t});
  if(c.k==='tv'&&(ob.fame||0)>=OBC.newsFame)wire('은퇴',`${tshort(ob.team)} ${ob.fame>=70?'레전드 ':''}${ob.name}, 해설위원으로 새 출발`,{tid:ob.team});
  else if(c.k==='yt'&&(ob.fame||0)>=OBC.newsFame+4)wire('은퇴',`${tshort(ob.team)} 출신 ${ob.name}, 야구 유튜브 채널 개설`,{tid:ob.team}); }
function obcReturn(ob,c){ c.r=G.year; const n=G.year-ob.retY, was=c.k;
  if(ob.path!=='coach'){ ob.path='coach'; if(ob.aim==='gm')ob.aim=null; }
  const L=ob.log=ob.log||[], last=L[L.length-1];
  if(was==='yt'&&last&&last.y===G.year&&last.t==='해설을 접고 지도자의 길을 택했습니다')last.t=OBC_BACK.yt; else L.push({y:G.year,t:OBC_BACK[was]});
  if((ob.fame||0)>=OBC.backFame||ob.team===G.user)wire('코치',`${tshort(ob.team)} 출신 ${ob.name}, ${n}년 만에 야구계 복귀 · 지도자 자리 찾는다`,{tid:ob.team}); }
/* daily (07_daily) and in winter: store each OB's career once. The first pass (new game or old save) is quiet;
   later passes are this year's retirees and get their history line (and news if famous). An OB who is away
   leaves the open coach/scout market entries no club has claimed yet. */
function obcSync(){ if(!obcOn()||!G.ob)return; const first=!G.obcV; G.obcV=1;
  for(const ob of G.ob)try{ if(ob.cr||ob.retY==null)continue;
    const c=obcCalc(ob); obcMemo.delete(ob); ob.cr=c;
    if(c.b!=null&&c.b<=G.year)c.r=c.b; /* an old OB whose year passed came back quietly */
    else if(!first&&ob.retY>=G.year-1)obcDebut(ob,c);
    if(obcAway(ob)){ const open=x=>x.ob===ob.id&&x.res==null&&!x.acc&&!x.bid; if(G.cmarket)G.cmarket=G.cmarket.filter(x=>!open(x)); if(G.scoutMarket)G.scoutMarket=G.scoutMarket.filter(x=>!open(x)); } }catch(e){} }
/* winter, right after obYear: bring back those whose year has come */
function obcYear(){ if(!obcOn()||!G.ob)return; obcSync();
  for(const ob of G.ob)try{ const c=ob.cr; if(!c||c.r!=null||!OBC.away[c.k])continue;
    const w=obWhere(ob); if(w.k!=='free'&&w.k!=='wait')continue;
    if(c.k==='yt'&&ob.path==='coach'||c.b!=null&&G.year+1>=c.b)obcReturn(ob,c); }catch(e){}
}
/* path counts for checks and reports: {k:{all,away,back}} over the OB list (or one retirement year) */
function obcCount(y){ const S={}; for(const o of G.ob||[]){ if(y!=null&&o.retY!==y)continue; const c=obcGet(o); if(!c)continue; const s=S[c.k]=S[c.k]||{all:0,away:0,back:0}; s.all++; if(obcAway(o))s.away++; if(c.r!=null)s.back++; } return S; }
