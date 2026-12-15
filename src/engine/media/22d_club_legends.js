/* ===== Club legends (owner 12-02, FM-style): retired players strongly tied to a club talk about it =====
 Who: preset lore legends (new careers that took the club lore) + retired OB people (G.ob) with a long, strong
 spell at the club (6+ seasons and WAR 15+, or a retired number / hall of fame). Top LEG_N per club by a fixed score.
 What they do, same rules for every club (user and AI):
 - React to facts: franchise star leaving, star signing, manager hire/fire, long slump, title race, title, major record.
   Interview quote in the news (our club) or the league wire (other clubs, big events only).
 - Their opinion moves that club's fan mood a little: at most LEG_CAP up and LEG_CAP down per club per season,
   one opinion per club per LEG_CLUB_CD days, one per legend per LEG_ONE_CD days. Clubs without a fan-mood ledger
   (prOf null, i.e. never managed) use the same bounded change in their public fan opinion.
 - Advice on a young player at the legend's old position, with real numbers. The managed club also gets a non-blocking mail.
 - Invitations: ceremony / first pitch (fan +1..2, cost LEG_CER_C from fan marketing, 2 per club per season) and
   spring camp guest coach (cost LEG_CAMP_C, one per camp; up to 5 young players at the legend's position get
   season form +LEG_CAMP_FX at camp end). AI clubs invite on hash rules with the same costs and effects.
 - Personality by hash (outspoken / loyal / critical) changes tone and how often they talk; relation to the club
   (0..100) drops when favourites are sold and rises with invitations; below LEG_REL_NO they decline invitations.
 Main RNG: never used. Everything runs inside withRng(rngHash(...)) and decisions use uniform hashes (legU).
 New game: nothing runs during buildWorld (WORLD_BUILD) and state G.legend is created on the first played day. */
const LEG_N=3, LEG_CAP=3, LEG_CLUB_CD=7, LEG_ONE_CD=21, LEG_CER_C=20, LEG_CAMP_C=30, LEG_CER_MAX=2, LEG_CAMP_FX=.4, LEG_CAMP_N=5, LEG_REL_NO=30, LEG_ADV_MAX=3;
const LEG_PERS={out:{l:'거침없는 입담',f:1.3,neg:1.25,pos:1.1,base:60},loyal:{l:'구단 충성파',f:.8,neg:.6,pos:1,base:70},crit:{l:'쓴소리 담당',f:1,neg:1.2,pos:.6,base:52}};
const LEG_EVP={sell:.85,sign:.45,fire:.6,hire:.5,slump:.55,race:.5,champ:.9,record:.35};
const legU=(k,id)=>rngHash('leg',k,id)/4294967296; /* uniform hash in [0,1) */
const legJ=(w,a,b)=>{ w=String(w); const c=w.trim().slice(-1), k=c.charCodeAt(0); let j=null; if(k>=0xAC00&&k<=0xD7A3)j=(k-0xAC00)%28>0; else if(/[0-9]/.test(c))j=!![1,1,0,1,0,0,1,1,1,0][+c]; return w+(j===false?b:a); };
const legGroupPos=s=>{ s=String(s||''); return /투수|선발|불펜|마무리|중간/.test(s)?'P':/포수/.test(s)?'C':/1루|2루|3루|유격|내야/.test(s)?'IF':/외야|좌익|중견|우익/.test(s)?'OF':'H'; };
const legGroupP=p=>p.isP?'P':p.pos==='C'?'C':['1B','2B','3B','SS'].includes(p.pos)?'IF':['LF','CF','RF'].includes(p.pos)?'OF':'H';
const legGroupOk=(g,p)=>g===legGroupP(p)||(g==='H'&&!p.isP);
const LEG_GL={P:'투수',C:'포수',IF:'내야',OF:'외야',H:'야수'};
function legState(){ if(!G.legend||typeof G.legend!=='object')G.legend={v:1,base:null}; legendMigrate(); return G.legend; }
/* Old saves and new fields: normalize only. Idempotent, no RNG, no events (the first played day only records a baseline). */
function legendMigrate(){ const S=G&&G.legend; if(!S||typeof S!=='object')return; for(const k of ['seen','tm','cd','lc','cap','rel','inv','adv','camp'])if(!S[k]||typeof S[k]!=='object'||Array.isArray(S[k]))S[k]={}; if(!Array.isArray(S.log))S.log=[]; if(S.log.length>60)S.log.length=60; S.v=1; }
function legPers(id,loy){ const x=legU('legPers',id)+(Number.isFinite(loy)?(loy-12)/40:0); return x>.64?'loyal':x<.3?'crit':'out'; }
/* --- who: deterministic, read-only --- */
let _legC=null;
function clubLegends(tid,playersOnly=false){ if(tid==null||typeof G==='undefined'||!G||!team(tid))return []; const key=[G.day,G.rosterSet?.heritage?.people.length||0,(G.ob||[]).length,(G.legends||[]).length,G.plog&&G.plog.p?Object.keys(G.plog.p).length:0,(G.history||[]).length,(G.retNos||[]).length,(G.discL||[]).length,G.chronN||0].join(':');
  if(!_legC||_legC.g!==G||_legC.k!==key)_legC={g:G,k:key,m:{}}; const cacheKey=tid+':'+playersOnly; if(_legC.m[cacheKey])return _legC.m[cacheKey];
  /* owner 12-03: the speaking legends are the club figures of the top two tiers (22e clubFigures) */
  const L=[]; let F=[]; try{ F=clubFigures(tid); }catch(e){}
  for(const f of F){ if(f.tier!=='leg'&&f.tier!=='sym')continue;
    if(f.src==='lore'&&f.id?.startsWith('lore:rs:')&&!clubLorePerson(f.id)?.meet)continue;
    if(playersOnly&&f.src!=='ob'&&!(f.src==='lore'&&f.role==='선수'))continue; if(f.age!=null&&f.age>85)continue; const o=f.src==='ob'?(G.ob||[]).find(q=>q.id===f.ob):null;
    const score=f.src==='lore'?(f.tier==='leg'?75:55)+(f.retNo?5:0):f.src==='ob'?(f.war||0)+f.ys*1.5+(f.retNo?25:0)+(f.hof?12:0):f.ys*3+(f.ti||0)*10+20;
    const x={id:f.id,src:f.src,name:f.name,role:f.role,tier:f.tier,no:f.no,pos:f.pos,g:legGroupPos(f.src==='staff'?'':f.pos),tid,ys:f.src==='lore'?null:f.ys,war:f.war,retNo:f.retNo,hof:f.hof,retY:f.retY,age:f.age??null,career:f.src==='lore'?f.years:'',sum:f.src==='lore'?f.sum:'',score,pers:legPers(f.id,o&&o.pers&&o.pers.loy),busy:f.busy||null,media:!!(o&&o.path==='media')};
    if(f.ob)x.ob=f.ob; if(f.now)x.now=f.now; L.push(x); }
  L.sort((a,b)=>FIG_RANK[a.tier]-FIG_RANK[b.tier]||b.score-a.score||String(a.id).localeCompare(String(b.id)));
  const top=L.slice(0,LEG_N); for(const x of top)x.st=clamp((x.score-20)/70,0,1);
  return (_legC.m[cacheKey]=top); }
const legRelKey=(tid,id)=>tid+'|'+id;
function legRel(tid,L){ const S=G.legend, v=S&&S.rel&&S.rel[legRelKey(tid,L.id)]; return Number.isFinite(v)?v:LEG_PERS[L.pers].base+(L.retNo?5:0); }
function legRelAdd(tid,L,d){ const S=legState(); S.rel[legRelKey(tid,L.id)]=clamp(Math.round(legRel(tid,L)+d),0,100); }
const legRelWord=v=>v>=70?'각별함':v>=50?'원만함':v>=LEG_REL_NO?'서먹함':'틀어짐';
const legDesc=(L,T)=>L.src==='staff'?`${legJ(T,'을','를')} 이끌었던 ${L.role} ${L.name}`:`${L.ys?`${T}에서 ${L.ys}시즌을 뛴 `:''}${T} 레전드 ${L.name}${L.no!=null?`(${L.no}번)`:''}`;
/* --- fan mood: bounded per club per season --- */
function legFan(tid,d){ if(!d)return 0; const S=legState(); const C=S.cap[tid]&&S.cap[tid].y===G.year?S.cap[tid]:(S.cap[tid]={y:G.year,p:0,n:0});
  let x=d>0?Math.min(d,LEG_CAP-C.p):-Math.min(-d,LEG_CAP-C.n); x=Math.round(x*10)/10; if(!x)return 0;
  if(x>0)C.p=Math.round((C.p+x)*10)/10; else C.n=Math.round((C.n-x)*10)/10; const pr=fanAwayPr(tid,(G.clubT||{})[tid]); /* postreview3 12-12 parity: every club's own fan mood (AI clubs: per-club pr, as lcalFanAdd), same cap */ pr.fan=clamp((pr.fan??55)+x,0,100); return x; }
/* --- interview lines: fact-tied, picked by hash --- */
const LEG_Q={
  sell:{loyal:[c=>`${legJ(c.P,'은','는')} ${c.T} 팬들이 함께 키운 선수입니다. 떠나보내는 마음이 무겁네요.`,c=>`${c.T}에서 뛰어 봐서 압니다. ${c.P}의 빈자리는 쉽게 채워지지 않을 겁니다.`,c=>`${c.P}에게 고맙다는 말부터 하고 싶습니다. 팬들도 같은 마음일 거예요.`],
    crit:[c=>`${legJ(c.P,'을','를')} 보내는 건 구단의 얼굴을 내주는 일입니다. 프런트가 팬들에게 설명해야 합니다.`,c=>`계산기만 두드려서 ${legJ(c.P,'을','를')} 내보냈다면 틀린 계산입니다. 팀의 역사는 숫자로만 쌓이지 않아요.`,c=>`${c.P} 같은 선수가 떠나는 팀이 우승을 말할 수 있을까요? 다시 생각해 봐야 합니다.`],
    out:[c=>`솔직히 이해가 안 됩니다. ${c.P} 같은 선수를 왜 내보냅니까?`,c=>`${c.P} 이적 소식에 저도 전화기를 몇 번이나 들었다 놨습니다. 팬들 마음은 오죽하겠어요.`,c=>`${c.T}의 상징 하나가 또 사라졌습니다. 이러면 팬들이 정을 붙이기 어렵습니다.`]},
  sign:{loyal:[c=>`${legJ(c.P,'이','가')} ${c.T} 유니폼을 입는다니 반갑습니다. ${c.G} 쪽에 확실히 힘이 생깁니다.`,c=>`좋은 선수가 왔네요. 이제 중요한 건 ${legJ(c.P,'이','가')} ${c.T}에 녹아드는 겁니다.`],
    crit:[c=>`${c.P} 영입에 큰돈을 썼다면 결과로 보여줘야 합니다. 영입만으로 우승하는 팀은 없어요.`,c=>`${legJ(c.P,'은','는')} 좋은 선수입니다. 다만 우리 유망주들 자리가 줄어드는 건 따져 봐야죠.`],
    out:[c=>`${c.P} 영입, 이건 잘한 겁니다. 올 시즌 ${c.T} 경기가 기대됩니다.`,c=>`${legJ(c.P,'이','가')} 오면서 ${c.G} 경쟁이 붙겠네요. 기존 선수들도 긴장해야 합니다.`]},
  fire:{loyal:[c=>`${c.M} 감독도 최선을 다했을 겁니다. 다만 이 팀은 기다려 주는 팀이 아니죠.`,c=>`감독이 바뀌면 선수들이 가장 먼저 흔들립니다. 고참들이 중심을 잡아 줘야 해요.`],
    crit:[c=>`감독만 바꾼다고 달라지지 않습니다. 선수 구성부터 다시 봐야 합니다.`,c=>`${c.M} 감독 한 사람에게 책임을 다 지우는 건 공정하지 않습니다. 프런트도 돌아봐야 해요.`],
    out:[c=>`또 감독 교체입니다. ${c.T}는 언제쯤 한 방향으로 갈 수 있을까요?`,c=>`${c.M} 감독이 떠난 지금, ${c.T}는 다음 경기부터 방향을 보여 줘야 합니다.`]},
  hire:{loyal:[c=>`${c.M} 감독에게 시간을 줘야 합니다. 저도 팬으로서 응원하겠습니다.`,c=>`새 감독이 왔으니 선수들도 새 마음으로 뛸 겁니다. ${c.T}다운 야구를 기대합니다.`],
    crit:[c=>`${c.M} 감독이 어떤 야구를 할지 아직 모르겠습니다. 첫 달을 지켜보겠습니다.`,c=>`감독 선임은 시작일 뿐입니다. 코치진과 선수 구성이 뒷받침돼야죠.`],
    out:[c=>`${c.M} 감독, 기대가 큽니다. 선수들 눈빛부터 바뀌었으면 좋겠네요.`,c=>`${c.M} 감독에게 필요한 건 첫해 성적보다 프런트의 신뢰입니다.`]},
  slump:{loyal:[c=>c.n>=5?`${c.n}연패라도 고개 숙일 필요 없습니다. 저 때도 이런 시기는 있었어요.`:`최근 20경기 ${c.w}승이라도 시즌은 깁니다. 팬들이 조금만 더 믿어 주셨으면 합니다.`,c=>`지금은 서로 탓할 때가 아닙니다. ${c.T}는 이런 고비를 넘어 온 팀이에요.`],
    crit:[c=>c.n>=5?`${c.n}연패는 우연이 아닙니다. 준비 과정부터 다시 봐야 해요.`:`최근 20경기 ${c.w}승입니다. 이 정도면 운이 아니라 실력 문제죠.`,c=>`선수들 표정에 절실함이 안 보입니다. 기본부터 다시 해야 합니다.`],
    out:[c=>c.n>=5?`${c.n}연패를 하는 동안 바뀐 게 뭡니까? 뭐라도 바꿔야 합니다.`:`최근 20경기 ${c.w}승, 팬들 속이 타들어 갑니다.`,c=>`${legJ(c.T,'은','는')} 일단 눈앞의 한 경기부터 잡아야 합니다. 연패 전체를 한꺼번에 만회할 수는 없어요.`]},
  race:{
    loyal:[c=>`${c.T} ${c.rk}위라면 마지막 몇 주는 체력 싸움입니다. 불펜을 아껴야 해요.`,c=>`${c.T} 선수들이 여기까지 왔습니다. 남은 경기에서도 본인들 야구를 했으면 합니다.`],
    crit:[c=>c.rk===1?`선두 ${c.T}도 안심할 수 없습니다. 지금부터 한 경기 한 경기가 결승전입니다.`:(c.gb>0?`선두까지 ${c.gb}경기 차면`:'선두와 승차도 없는데')+` 남이 지기만 기다려선 안 됩니다. ${c.T}가 먼저 이겨야죠.`,c=>`${c.rk}위에 만족할 때는 아닙니다. ${c.T}는 남은 경기에서 잡을 경기를 놓치지 말아야 해요.`],
    out:[c=>c.rk===1?`선두 ${c.T}, 이제 우리 팬들 목소리가 커질 때입니다!`:(c.gb>0?`${c.gb}경기 차면 따라잡을 수 있죠.`:'선두와 승차도 없습니다. 충분히 뒤집을 수 있죠.')+` ${c.T}가 마지막까지 몰아붙였으면 합니다!`,c=>`${c.T}가 ${c.rk}위라니 남은 일정표에 벌써 동그라미를 쳤습니다.`]},
  champ:{loyal:[c=>`${c.y}년 우승을 축하합니다. ${c.T} 유니폼이 이렇게 자랑스러운 날이 또 올 줄 알았습니다.`,c=>`팬들과 함께 기다린 우승입니다. 후배들에게 고맙다고 말하고 싶어요.`],
    crit:[c=>`축하할 일입니다. 다만 한 번으로 끝나면 안 됩니다. 지키는 게 더 어렵습니다.`,c=>`${c.y}년 우승, 잘했습니다. 이제 이 전력을 어떻게 유지할지가 숙제예요.`],
    out:[c=>`${c.y}년 ${c.T} 우승! 오늘은 저도 팬으로 돌아가 마음껏 기뻐하겠습니다.`,c=>`이 맛에 야구합니다. ${c.T} 선수들 정말 대단합니다.`]},
  record:{loyal:[c=>`${c.P}의 기록은 ${c.T} 역사에 남을 겁니다. 후배가 이런 기록을 쓰니 기분이 좋네요.`],
    crit:[c=>`${c.P} 기록은 축하합니다. 이제 팀 성적으로 이어져야 의미가 커집니다.`],
    out:[c=>`${c.P}, 정말 대단합니다. 저도 못 해 본 기록이에요.`]}
};
const legPick=(A,k)=>A[Math.floor(legU('legQ',k)*A.length)%A.length];
function legShort(q){ const m=String(q).match(/^[^.?!]*[.?!]?/), s=(m?m[0]:String(q)).trim(); /* no lookbehind: old iOS */ return s.length>34?s.slice(0,33)+'…':s; }
// Remember exact sentences across reloads, without storing an unbounded transcript.
function legSentences(q){ return q.split(/[.!?](?:\s+|$)/).map(x=>x.trim()).filter(Boolean).map(x=>rngHash('legend-sentence',x)); }
function legDistinctQuote(S,quotes,key){
  if(!Array.isArray(S.words))S.words=S.log.flatMap(r=>typeof r.q==='string'?legSentences(r.q):[]);
  const used=new Set(S.words), start=Math.floor(legU('legQ',key)*quotes.length);
  for(let i=0;i<quotes.length;i++){
    const q=quotes[(start+i)%quotes.length], words=legSentences(q);
    if(words.some(w=>used.has(w)))continue;
    S.words.push(...words);
    if(S.words.length>512)S.words.splice(0,S.words.length-512);
    return q;
  }
  return null;
}
function legPublish(tid,k,title,body,ref,key){
  if(tid===ME())return news('구단',title,body,0,{tid,ref});
  if(['sell','release','champ','fire'].includes(k)||legU('legWire',key)<.32)wire('레전드',title,{tid,ref,x:{legendBody:body}});
  return null;
}
/* one reaction; returns the log row or null */
function legendReact(ev){ const tid=ev.tid; if(WORLD_BUILD||tid==null||!team(tid))return null; const S=legState(), key=ev.key;
  if(ev.k!=='champ'&&G.day-(S.cd[tid]??-99)<LEG_CLUB_CD)return null;
  const Ls=clubLegends(tid,true).filter(L=>!L.busy&&G.day-(S.lc[L.id]??-99)>=LEG_ONE_CD); if(!Ls.length)return null;
  const p=ev.pid!=null?G.players[ev.pid]:null;
  const L=Ls.slice().sort((a,b)=>((p&&legGroupOk(b.g,p))?1:0)-((p&&legGroupOk(a.g,p))?1:0)||legU('legWho',key+':'+a.id)-legU('legWho',key+':'+b.id))[0];
  const P=LEG_PERS[L.pers], go=Math.min(.97,(LEG_EVP[ev.k==='release'?'sell':ev.k]||.4)*P.f*(L.media?1.2:1)); if(legU('legGo',key+':'+L.id)>=go)return null;
  const rel=legRel(tid,L), T=tshort(tid), m=G.mgr&&G.mgr[tid];
  const c={T,P:p?p.name:(ev.pn||''),G:ev.pos||(p?LEG_GL[legGroupP(p)]:'선수단'),M:ev.nm||(m&&m.name)||'새',n:ev.n||0,w:ev.w??0,gb:ev.gb??0,rk:ev.rk??1,y:ev.y??G.year};
  const topic=ev.k==='release'?'sell':ev.k;
  const A=(LEG_Q[topic]||{})[L.pers]||[];
  if(!A.length)return null;
  const q=legDistinctQuote(S,A.map(line=>line(c)),key+':'+L.id);
  if(!q)return null;
  let v={sell:-1,release:-1,slump:-1,champ:1,race:1,record:.5,sign:L.pers==='crit'?0:1,fire:L.pers==='loyal'?0:-1,hire:L.pers==='crit'?0:.6}[ev.k]||0;
  if(v>0&&rel<45)v*=.5; const d=v?Math.round(v*(.6+.6*L.st)*(v<0?P.neg:P.pos)*10)/10:0;
  S.cd[tid]=G.day; S.lc[L.id]=G.day; if(topic==='sell')legRelAdd(tid,L,-6); else if(ev.k==='champ')legRelAdd(tid,L,5); else if(ev.k==='fire')legRelAdd(tid,L,-2);
  const fx=legFan(tid,d);
  const row={d:G.day,y:G.year,tid,id:L.id,n:L.name,k:ev.k,q,fx}; S.log.unshift(row); if(S.log.length>60)S.log.length=60;
  const title=`${T} 레전드 ${L.name} "${legShort(q)}"`, fact=ev.fact?` ${ev.fact}`:'';
  legPublish(tid,ev.k,title,`${legDesc(L,T)}이(가) 인터뷰에서 말했다. "${q}"${fact}`,p?p.id:null,key);
  return row; }
/* --- facts --- */
function legStarMap(prev){ const L=[]; for(const p of Object.values(G.players||{}))if(p&&p.team!=null&&!p.fdPool&&!p.prospect)L.push(p);
  const top=new Set(L.sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id).slice(0,50).map(p=>p.id)), out={};
  for(const p of L)if(top.has(p.id)||(p.fr&&p.fr.tid!=null))out[p.id]=p.team;
  for(const id in prev||{}){ if(id in out)continue; const p=G.players[id]; if(p&&p.team==null&&p.retY==null)out[id]=prev[id]; } /* unsigned FA / abroad: remember the last club */
  return out; }
function legWireKey(w){ return 'w:'+w.d+':'+w.k+':'+w.t; }
function legEvents(S){ const ev=[], o=dobj(G.day), per=period();
  for(const w of G.wire||[]){ if(w.d<G.day-3)break; const k=legWireKey(w); if(S.seen[k]!=null)continue; S.seen[k]=G.day; if(w.tid==null)continue;
    if(w.k==='감독'&&w.x&&(w.x.hire||w.x.fire))ev.push({k:w.x.fire?'fire':'hire',tid:w.tid,nm:w.x.nm||G.mgr[w.tid]?.name,key:k,fact:w.t});
    else if(w.k==='기록'&&w.x&&w.x.feat&&w.ref!=null&&G.players[w.ref]&&G.players[w.ref].team===w.tid)ev.push({k:'record',tid:w.tid,pid:w.ref,key:k,fact:w.t}); }
  const recorded=new Set();
  for(const m of G.moves||[]){
    if(m.d<G.day-1)break;
    if(m.from===m.to||!['방출','트레이드','FA','외국인','해외 복귀','무적 영입'].includes(m.t))continue;
    recorded.add(m.pid);
    const key='move:'+(m.seq??[m.d,m.t,m.pid,m.from,m.to].join(':'));
    if(S.seen[key]!=null)continue;
    S.seen[key]=G.day;
    const p=G.players[m.pid], fanFavorite=(p?.fr?.tid!=null&&p.fr.tid===m.from)||(p&&starPower(p)>=25);
    const info={pid:m.pid,pn:m.n,pos:m.pos};
    if(m.from!=null&&(fanFavorite||m.o>=62)){
      const k=m.t==='방출'?'release':'sell';
      ev.push({...info,k,tid:m.from,key:key+':out',fact:m.to==null?`${m.n} 선수가 방출됐습니다.`:`${m.n} 선수가 ${tshort(m.to)}(으)로 이적했습니다.`});
    }
    if(m.to!=null&&(m.o>=62||m.t==='FA'&&m.amt>=1500))
      ev.push({...info,k:'sign',tid:m.to,key:key+':in',fact:`${tshort(m.to)}의 ${m.n} 영입이 확정됐습니다.`});
  }
  const cur=legStarMap(S.tm);
  for(const id in cur){ const a=S.tm[id], b=cur[id], p=G.players[id]; if(a==null||b==null||a===b||!p||recorded.has(p.id))continue; const k='mv:'+id+':'+G.day;
    if(p.fr&&p.fr.tid===a&&!p.foreign)ev.push({k:'sell',tid:a,pid:p.id,key:k+':s',fact:`${p.name}은(는) ${tshort(b)}(으)로 떠났다.`});
    if(!p.foreign)ev.push({k:'sign',tid:b,pid:p.id,key:k+':i',fact:`${p.name}은(는) ${tshort(a)}에서 왔다.`}); }
  S.tm=cur;
  const h=(G.history||[]).slice(-1)[0]; if(h&&h.champ!=null&&S.seen['champ:'+h.y]==null){ S.seen['champ:'+h.y]=G.day; ev.push({k:'champ',tid:h.champ,y:h.y,key:'champ:'+h.y}); }
  if(per==='season'){
    for(const t of G.teams){ const tl=(G.sea&&G.sea.tl&&G.sea.tl[t.id])||[]; if(tl.length<15)continue; let n=0; for(let i=tl.length-1;i>=0&&tl[i][0]<0;i--)n++; const w20=tl.slice(-20).filter(x=>x[0]>0).length;
      const sk='slump:'+t.id; if((n>=7||(o.w===1&&tl.length>=30&&w20<=5))&&G.day-(S.seen[sk]??-99)>=30){ S.seen[sk]=G.day; ev.push({k:'slump',tid:t.id,n:n>=5?n:0,w:w20,key:sk+':'+G.day}); } }
    if(o.w===1&&G.day>=G.cal.end-24){
      const st=standingsNow(), leader=st[0];
      if(leader&&st[1]&&((leader.w-leader.l)-(st[1].w-st[1].l))/2<=3){
        st.slice(0,3).forEach((r,i)=>{
          const gb=((leader.w-leader.l)-(r.w-r.l))/2, key='race:'+G.year+':'+r.tid;
          if(gb>3||S.seen[key]!=null)return;
          S.seen[key]=G.day;
          ev.push({k:'race',tid:r.tid,gb,rk:i+1,key});
        });
      }
    }
  }
  return ev; }
/* --- advice in the press, with a non-blocking copy to the club's GM --- */
function legAdvice(S,tid=ME()){ if(tid<0||!team(tid))return null; const o=dobj(G.day); if(o.d!==12||![5,7,12].includes(o.m))return null;
  const book=S.advBy||(S.advBy={[G.user]:S.adv}), prior=book[tid];
  const A=book[tid]=prior?.y===G.year?prior:{y:G.year,n:0,l:{}}; if(A.n>=LEG_ADV_MAX||A['m'+o.m])return null; A['m'+o.m]=1;
  const Ls=clubLegends(tid,true).filter(L=>!L.busy&&!A.l[L.id]&&legRel(tid,L)>=45); if(!Ls.length)return null;
  const L=Ls.slice().sort((a,b)=>legU('legAdv',G.year+':'+tid+':'+o.m+':'+a.id)-legU('legAdv',G.year+':'+tid+':'+o.m+':'+b.id))[0]; if(legU('legAdvGo',G.year+':'+o.m+':'+L.id)>=.65*LEG_PERS[L.pers].f)return null;
  const ys=G.year, C=domestic(tid).filter(p=>p.age<=24&&legGroupOk(L.g,p)).sort((a,b)=>(b.pot||0)-(a.pot||0)||a.age-b.age||a.id-b.id); const p=C[0]; if(!p)return null;
  const one=seasonTotalT(p,ys,'1군',tid), fut=seasonTotalT(p,ys,'퓨처스',tid); let line='', tip='';
  if(p.isP){ const o1=one&&one.outs||0, f1=fut&&fut.outs||0, e1=o1?pRate(one).era:null, ef=f1?pRate(fut).era:null, bb=o1?pRate(one).bb9:null;
    line=o1?`올해 1군 ${ipStr(o1)}이닝 평균자책점 ${e1.toFixed(2)}`:f1?`올해 퓨처스 ${ipStr(f1)}이닝 평균자책점 ${ef.toFixed(2)}`:'아직 올해 등판 기록이 많지 않습니다';
    tip=o1<60&&f1>=60&&ef<=3.6?'퓨처스에서는 증명했습니다. 1군 불펜에서 짧게라도 던지게 해 보세요.':o1>=45&&bb>=5?'볼넷이 많습니다. 구속보다 초구 스트라이크를 먼저 주문하세요.':o1>=150?'이닝이 많이 쌓였습니다. 어린 어깨는 한번 무리하면 오래갑니다.':'서두르지 말고 한 가지 구종을 확실히 만들게 해 주세요.'; }
  else { const pa=one&&one.pa||0, fp=fut&&fut.pa||0, op=pa?bRate(one).ops:null, of=fp?bRate(fut).ops:null;
    line=pa?`올해 1군 ${pa}타석 OPS ${op.toFixed(3).replace(/^0/,'')}`:fp?`올해 퓨처스 ${fp}타석 OPS ${of.toFixed(3).replace(/^0/,'')}`:'아직 올해 타석 기록이 많지 않습니다';
    tip=pa<60&&fp>=80&&of>=.8?'퓨처스에서 칠 만큼 쳤습니다. 1군 타석을 꾸준히 줘 볼 때입니다.':pa>=80&&op<.65?'타석에서 조급해 보입니다. 하위 타순에서 부담을 덜어 주세요.':pa>=80?'지금처럼 꾸준히 내보내 주세요. 이 나이에 경기 경험만큼 좋은 코치는 없습니다.':'수비에서 믿음을 얻으면 타석 기회는 따라옵니다.'; }
  const q=legDistinctQuote(S,[
    `${p.name}에게 전하고 싶은 조언입니다. ${tip}`,
    `${p.name}의 기록을 보니 이런 부분부터 살펴봤으면 합니다. ${tip}`,
    `${p.name}의 경우라면 ${tip.charAt(0).toLowerCase()+tip.slice(1)}`
  ],'advice:'+G.day+':'+L.id);
  if(!q)return null;
  A.n++; A.l[L.id]=1; const T=tshort(tid);
  if(tid===ME())mail(`${L.name} (${T} 레전드)`,`${L.name}의 조언: ${p.name}`,`단장님, ${L.name}입니다. ${LEG_GL[L.g]} 출신으로서 ${p.name}(${p.age}세, ${posLabel(p)})에 대해 한마디 드리고 싶습니다.\n\n${line}. ${tip}\n\n결정은 단장님과 감독님 몫입니다. 참고만 해 주세요.`,{kind:'구단',ref:p.id,acts:[{l:'선수 보기',a:'player',v:p.id}]});
  legPublish(tid,'advice',`${T} 레전드 ${L.name}, ${p.name}에게 조언`,`${line}. "${q}"`,p.id,'advice:'+tid+':'+G.day);
  const row={d:G.day,y:G.year,tid,id:L.id,n:L.name,k:'advice',q,fx:0}; S.log.unshift(row); if(S.log.length>60)S.log.length=60; return row; }
/* --- invitations (same function for user and AI) --- */
function legInvWhy(tid,L,k){ const S=G.legend||{}, mine=tid===ME();
  if(!L)return '이 구단 레전드가 아닙니다.'; if(L.busy)return `${L.name}은(는) 지금 ${L.busy}(으)로 일하고 있어 초청할 수 없습니다.`;
  if(legRel(tid,L)<LEG_REL_NO)return `${L.name}은(는) 요즘 구단과 사이가 좋지 않아 초청을 고사합니다.`;
  const iv=(S.inv||{})[tid], used=iv&&iv.y===G.year?iv.l:[];
  if(k==='cer'){ if(!G.cal||G.day<G.cal.exh||G.day>G.cal.end)return '시구·기념 행사는 시범경기와 정규시즌 홈경기에 엽니다.'; if(used.some(x=>x.k==='cer'&&x.id===L.id))return `${L.name}은(는) 올 시즌 이미 초청했습니다.`; if(used.filter(x=>x.k==='cer').length>=LEG_CER_MAX)return `레전드 행사는 시즌에 ${LEG_CER_MAX}번까지 엽니다.`;
    if(mine){ const w=typeof fanCashWhy==='function'?fanCashWhy(LEG_CER_C):''; if(w)return w; } else if((team(tid).cash||0)<LEG_CER_C*5)return '행사 자금이 부족합니다.'; }
  else if(k==='camp'){ if(typeof sprcOpen!=='function'||!sprcOpen())return '캠프 초청 코치는 캠프 장소를 정하는 기간(11월~1월 24일)에 부릅니다.'; const cp=(S.camp||{})[tid]; if(cp&&cp.y===sprcYear())return `${sprcYear()} 캠프에는 이미 ${cp.n}을(를) 초청했습니다.`;
    const free=mine?sprcFree(tid):(team(tid).cash||0)-LEG_CAMP_C*4; if(free<LEG_CAMP_C)return `캠프 초청 비용 ${money(LEG_CAMP_C)}을(를) 낼 돈이 부족합니다.`; }
  else return '없는 초청입니다.'; return ''; }
function legInviteDo(tid,lid,k){ const L=clubLegends(tid).find(x=>x.id===lid), why=legInvWhy(tid,L,k); if(why)return {ok:false,msg:why};
  const S=legState(), mine=tid===ME(), T=tshort(tid);
  if(k==='cer'){ const iv=S.inv[tid]&&S.inv[tid].y===G.year?S.inv[tid]:(S.inv[tid]={y:G.year,l:[]}); iv.l.push({k,id:L.id,d:G.day});
    ledger(tid,'fan',LEG_CER_C,{ho:'팬 마케팅·구단 이벤트'}); legRelAdd(tid,L,6); const up=legRel(tid,L)>=45?1+(L.st>=.6?1:0):1; if(mine)prInit(); const pr=prOf(tid); if(pr)pr.fan=clamp(pr.fan+up,0,100);
    const q=legPick([c=>`다시 ${c.T} 팬들 앞에 서니 가슴이 뜁니다. 오늘만큼은 저도 선수로 돌아간 기분이에요.`,c=>`이 마운드에 다시 오를 줄 몰랐습니다. 불러 준 구단과 팬들께 감사드립니다.`,c=>`${c.T} 팬들 함성은 그대로네요. 후배들 응원 많이 해 주십시오.`],'cer:'+tid+':'+L.id+':'+G.year)({T});
    const row={d:G.day,y:G.year,tid,id:L.id,n:L.name,k:'cer',q,fx:up}; S.log.unshift(row); if(S.log.length>60)S.log.length=60;
    if(mine)news('구단',`${T}, 레전드 ${L.name} 초청 시구 "${legShort(q)}"`,`${legDesc(L,T)}이(가) 홈경기 시구와 기념 행사에 나섰다. "${q}"`,0,{tid}); else wire('레전드',`${T}, 레전드 ${L.name} 초청 시구 행사`,{tid});
    return {ok:true,msg:`${L.name} 초청 시구·기념 행사를 열었습니다(비용 ${money(LEG_CER_C)}). 팬 여론 +${up}.`}; }
  const y=sprcYear(); S.camp[tid]={y,id:L.id,n:L.name,g:L.g,d:G.day}; ledger(tid,'etc',LEG_CAMP_C,{ho:'스프링캠프 초청 코치'}); legRelAdd(tid,L,4);
  const row={d:G.day,y:G.year,tid,id:L.id,n:L.name,k:'camp',q:`${y} 스프링캠프 ${LEG_GL[L.g]} 초청 코치`,fx:0}; S.log.unshift(row); if(S.log.length>60)S.log.length=60;
  if(!mine)wire('레전드',`${T}, ${y} 스프링캠프에 레전드 ${L.name} 초청 코치로`,{tid});
  return {ok:true,msg:`${L.name}을(를) ${y} 스프링캠프 ${LEG_GL[L.g]} 초청 코치로 모십니다(비용 ${money(LEG_CAMP_C)}). 캠프가 끝날 때 ${LEG_GL[L.g]} 젊은 선수 최대 ${LEG_CAMP_N}명의 시즌 컨디션이 조금 오릅니다.`}; }
/* user action */
function legendInvite(lid,k){ if(G.unemp)return '지금은 구단 단장이 아닙니다.'; return withRng(rngHash('legInv',G.day,lid,k),()=>legInviteDo(G.user,lid,k).msg); }
/* AI: same rules, hash decisions. Ceremony once a season on a hash day, camp coach on 1/20 with odds by plan and cash */
function legAiInvites(){ if(!G.cal)return; const o=dobj(G.day);
  for(const t of G.teams){ if(t.id===ME())continue;
    const cd=G.cal.open+7+Math.floor(legU('legAiCerD',t.id+':'+G.year)*Math.max(1,G.cal.end-G.cal.open-30));
    if(G.day!==cd&&!(o.m===1&&o.d===20))continue; /* perf 12-05f: a club acts on two days a year; its legend list (pure, no RNG) is built only then */
    const Ls=clubLegends(t.id).filter(L=>!L.busy); if(!Ls.length)continue;
    if(G.day===cd&&legU('legAiCer',t.id+':'+G.year)<.55)legInviteDo(t.id,Ls[0].id,'cer');
    if(o.m===1&&o.d===20&&legU('legAiCamp',t.id+':'+G.year)<((t.cash||0)>3000?.4:.2)){ const L=Ls[Math.floor(legU('legAiCampW',t.id+':'+G.year)*Ls.length)%Ls.length]; legInviteDo(t.id,L.id,'camp'); } } }
/* camp effect at camp end: season form up a little for young players at the legend's position */
function legCampApply(S){ for(const t of G.teams){ const cp=S.camp[t.id]; if(!cp||cp.y!==G.year||cp.done)continue; cp.done=G.day;
    const L=domestic(t.id).filter(p=>p.age<=27&&p.sf&&p.sf.y===G.year&&legGroupOk(cp.g,p)).sort((a,b)=>a.age-b.age||(b.pot||0)-(a.pot||0)||a.id-b.id).slice(0,LEG_CAMP_N);
    for(const p of L)p.sf.v=clamp(p.sf.v+LEG_CAMP_FX,-6.5,6); cp.pids=L.map(p=>p.id);
    if(t.id===ME()&&L.length)mail('코칭스태프',`초청 코치 ${cp.n} 캠프 결산`,`레전드 ${cp.n}이(가) 캠프 동안 ${LEG_GL[cp.g]} 젊은 선수들을 지도했습니다. ${L.map(p=>p.name).join(', ')}의 시즌 컨디션이 조금 올랐습니다.`,{kind:'캠프'}); } }
/* daily entry (07_daily). Never during world build; never on main RNG. */
function legendDaily(){ if(WORLD_BUILD>0||typeof G==='undefined'||!G||!G.teams||!G.cal)return; withRng(rngHash('legendDay',G.year,G.day),()=>{
  const fresh=!G.legend; const S=legState();
  if(fresh||S.base==null){ S.base=G.day; S.tm=legStarMap(S.tm); for(const w of G.wire||[])S.seen[legWireKey(w)]=G.day; const h=(G.history||[]).slice(-1)[0]; if(h)S.seen['champ:'+h.y]=G.day; return; } /* first day: baseline only */
  for(const k in S.seen)if(G.day-S.seen[k]>500)delete S.seen[k];
  for(const ev of legEvents(S))try{ legendReact(ev); }catch(e){}
  for(const t of G.teams)try{ legAdvice(S,t.id); }catch(e){}
  try{ legAiInvites(); }catch(e){}
  if(G.day===G.cal.campEnd+1)try{ legCampApply(S); }catch(e){} }); }
