/* ===== 팬 게시판 여론 투표 글 (cafe 11-28 뤼롱, owner-approved) =====
 Every 14 days (FP_BLK) one poll-style thread appears on the fan board and ends with a 여론 정리 (summary):
  - covet: "타팀 선수 중 누가 제일 탐나냐" — votes weighted by public performance (season WAR) and popularity (19c plPop);
           players at our weakest public position (OPS / ERA vs league at that slot) get more votes, and the summary hints at that slot.
  - fa:    "이번 FA 우리 팀 ○○ 무조건 잡아라" — our player who becomes FA after this season; fan % for re-signing, and a marketing hint
           (popularity, team merch rank) about what losing him costs.
  - pros:  "고교/대학 유망주 ○○ 쩔지 않냐" — an amateur with a public press rank; opinions use only public info (press rank, school,
           measured velocity / 1st-base time) plus deliberate hashed noise, never the true potential.
 The poll's numbers are fixed when the thread is first made for that block (G.fanPoll, last 4); its text is regenerated from the snapshot
 with fRng hashes. No main RNG. Created only when the fan board is read (UI), never during world build. */
const FP_BLK=14, FP_KEEP=4, FP_KINDS=['covet','fa','pros'];
const fpBlock=d=>Math.floor(d/FP_BLK);
/* public season line: this season once it has some games, else last season */
function fpLine(p){ const h=seasonTotal(p,G.year,'1군'); if(h&&((h.pa||0)>=60||(h.outs||0)>=60))return h; return seasonTotal(p,G.year-1,'1군'); }
function fpWar(p){ const h=fpLine(p); return h?warOf(h,p):0; }
/* our weakest public slot: field positions by OPS of the most-used player there, SP/RP by ERA, each vs the league average at that slot */
function fpWeak(tid){ const rows={}, add=(t,k,v,w)=>{ ((rows[k]=rows[k]||{})[t]=rows[k][t]||[]).push([v,w]); };
  for(const p of Object.values(G.players)){ if(p.team==null||p.prospect)continue; const h=fpLine(p); if(!h)continue;
    if(p.isP){ if((h.outs||0)<30)continue; add(p.team,isSPr(p)?'SP':'RP',h.er*27/h.outs,h.outs); }
    else{ if((h.pa||0)<40)continue; const ps=h.pos||p.pos; if(!POSS[ps]||ps==='DH')continue; add(p.team,ps,bRate(h).ops,h.pa); } }
  let best=null; for(const [k,T] of Object.entries(rows)){ const mine=T[tid]; if(!mine)continue; const val=L=>{ const w=sum(L.map(x=>x[1]))||1; return sum(L.map(x=>x[0]*x[1]))/w; };
    const lg=avg(Object.values(T).map(val)), v=val(mine), d=k==='SP'||k==='RP'?(lg-v)/1.0:(v-lg)/.1; if(!best||d<best.d)best={k,d,v,lg}; }
  return best&&best.d<-.3?best:null; }
const fpSlotL=k=>k==='SP'?'선발':k==='RP'?'불펜':(l=>/수$/.test(l)?l:l+'수')(POSS[k]||k);
const fpSlotOf=p=>p.isP?(isSPr(p)?'SP':'RP'):((fpLine(p)||{}).pos||p.pos);
function fpMake(b,kind){ const me=G.user, d=b*FP_BLK, r=fRng('fp'+G.year+':'+b);
  if(kind==='covet'){ const weak=fpWeak(me); const C=Object.values(G.players).filter(p=>p.team!=null&&p.team!==me&&!p.prospect&&fpLine(p)).map(p=>({p,s:Math.max(.2,fpWar(p)+plPop(p)/22-1.5)})).sort((a,c)=>c.s-a.s).slice(0,14);
    if(C.length<4)return null; C.forEach(x=>{ x.w=x.s*x.s*(weak&&fpSlotOf(x.p)===weak.k?1.8:1); }); const W=sum(C.map(x=>x.w)), tally={}, n=30;
    for(let i=0;i<n;i++){ let x=r()*W; for(const c of C){ if((x-=c.w)<=0){ tally[c.p.id]=(tally[c.p.id]||0)+1; break; } } }
    const top=Object.entries(tally).sort((a,c)=>c[1]-a[1]).slice(0,5).map(([id,v])=>[isNaN(+id)?id:+id,v]); return {b,k:kind,d,c:top,n:sum(Object.values(tally)),weak:weak?{k:weak.k,v:+weak.v.toFixed(3),lg:+weak.lg.toFixed(3)}:null}; }
  if(kind==='fa'){ const S=G.fanPoll&&G.fanPoll.L||[]; const L=playersOf(me).filter(p=>!p.foreign&&!p.prospect&&!(p.joinY>G.year)&&ctrlYears(p)<=1&&!S.some(x=>x.k==='fa'&&x.pid===p.id&&x.y===G.year)&&fpLine(p)).map(p=>({p,s:plPop(p)/20+fpWar(p)})).sort((a,c)=>c.s-a.s);
    const x=L[0]; if(!x||x.s<2.5)return null; const p=x.p, war=fpWar(p), pop=plPop(p); let rk=null; try{ const M=merchSplit(me,10000); const i=M.findIndex(z=>z.p===p); if(i>=0)rk=i+1; }catch(e){}
    const yes=Math.round(clamp(35+(pop-50)*.8+war*7+(p.age<=31?8:p.age>=34?-12:0)+(r()-.5)*12,8,97)); return {b,k:kind,d,y:G.year,pid:p.id,yes,pop,rk}; }
  if(kind==='pros'){ const S=G.fanPoll&&G.fanPoll.L||[]; const L=Object.values(G.players).filter(p=>p.prospect&&p.press&&p.press<=25&&!S.some(x=>x.k==='pros'&&x.pid===p.id)).sort((a,c)=>a.press-c.press);
    if(!L.length)return null; const p=L[Math.floor(r()*Math.min(6,L.length))]; const velo=p.isP?amVmax(p):null; /* public: press rank, school, measured velocity */
    const sc=(26-p.press)/25+(velo&&velo>=150?.2:0)+hn('fp:pros',String(p.id))*.45; const r1=Math.round(clamp(30+sc*40,5,92)), bub=Math.round(clamp(28-sc*22,3,60)); return {b,k:kind,d,pid:p.id,r1,bub:Math.min(bub,100-r1),press:p.press}; }
  return null; }
/* Board previews use a private list. The daily press update freezes the poll in the save. */
function fanPolls(record=true){ if(G.user==null||G.unemp||!G.cal)return []; const b=fpBlock(G.day); const S={v:1,L:G.fanPoll?.v===1?G.fanPoll.L.slice():[]};
  if(!S.L.some(x=>x.b===b&&fpClub(x)===G.user)){ let p=null; for(let i=0;i<FP_KINDS.length&&!p;i++){ try{ p=fpMake(b,FP_KINDS[(b+i)%FP_KINDS.length]); }catch(e){ console.error(e); } } S.L.unshift({...(p||{b,k:null}),t:G.user}); S.L=S.L.slice(0,FP_KEEP); }
  if(record)G.fanPoll=S;
  return S.L.filter(x=>fpClub(x)===G.user).map(fpThread).filter(Boolean); }
/* QC 12-18: a poll belongs to the club whose board it was made on (t). Old polls without t: only the current
   tenure's (made after the switch block); in the switch block an FA poll needs the player to be ours (now or as his FA club). */
function fpClub(x){ if(!x)return null; if(x.t!==undefined)return x.t; const s=G.gmSinceD; if(s==null)return G.user; const b0=fpBlock(s); if(x.b!==b0)return x.b>b0?G.user:null;
  if(x.k==='fa'){ const p=G.players[x.pid]; return p&&(p.team===G.user||p.faFrom===G.user)?G.user:null; }
  if(x.k==='covet')return (x.c||[]).some(([pid])=>G.players[pid]&&G.players[pid].team===G.user)?null:G.user;
  return G.user; }
const FP_T={covet:['타팀 선수 중 누가 제일 탐나냐','솔직히 다른 팀에서 딱 한 명 데려온다면?','트레이드든 FA든 이 선수는 꼭 데려왔으면','타팀 선수 한 명 골라 봐라 (투표)'],
  fa:['이번 FA 우리 팀 {p} 무조건 잡아라','{p} FA 잡아야 됨? 찬반 ㄱㄱ','{p} 재계약 투표 갑니다','{p} 놓치면 진짜 큰일 남'],
  pros:['{s} {p} 쩔지 않냐','올해 드래프트 {p} 어떻게 봄?','{p} 영상 봤는데 물건이더라','{p} 1라운드감임?']};
const FP_C={covet:['{p} 무조건. 우리 {w} 보면 답 나옴','난 {p}. {O}에서 제일 아까운 선수','{p} 데려오면 {T} 가을야구 각','{p}지 뭘 고민함','{p} 유니폼 바로 산다 ㅋㅋ','{p}. 인기도 실력도 다 있음','{p} 한 표. 근데 몸값이 감당이 되나','{p} 보고 야구 보는 사람 많을 듯'],
  faYes:['{p} 못 잡으면 프런트 각오해라','{p} 없는 {T} 상상이 안 됨','{p} 유니폼 산 지 얼마 안 됐다고','돈 좀 써라 {p}는 잡아야지','{p} 잡고 우승 가자'],
  faNo:['{p} 나이 생각하면 장기계약은 무리','{p} 몸값 보고 결정해야지','솔직히 {p} 거품임','{p} 보내고 보상선수 받는 게 나을 수도'],
  prosY:['{p} 직관 갔는데 공 끝이 달라 보이더라','{p} 1라운드 아니면 이상한 거','{p} 오면 바로 1군 각','{p} 하이라이트 돌려 봤는데 물건'],
  prosN:['{p} 아마 성적은 거품 낀 거','고교 때 잘한 애들 다 프로 와서 고생함','{p}는 몇 년 키워야 함','{p} 언론이 띄우는 거 아님?'],
  prosM:['{p} 일단 지켜보자','스카우트 평가 나와 봐야 앎','{p} 장단점이 확실한 듯']};
function fpoCm(key,L,vv,tid,n){ const r=fRng(key), out=[], used=new Set(); for(let i=0;i<Math.min(n,L.length);i++){ let c=fPick(r,L); for(let a=0;a<6&&used.has(c);a++)c=fPick(r,L); if(used.has(c))continue; used.add(c); const t=fFill(c,vv); if(!t)continue; const like=Math.floor(Math.pow(r(),2.2)*200);
    out.push({nick:fNick(r,tid),tid,t,like,dis:Math.floor(Math.pow(r(),2)*(like*.3+6)),cat:'mix',ago:Math.floor(r()*600),site:r()<.55?'dc':'mp'}); }
  out.sort((a,b)=>b.like-a.like); if(out[0]&&out[0].like>=40)out[0].best=true; return out; }
function fpThread(x){ if(!x||!x.k)return null; const me=x.t??G.user, r=fRng('fpt'+x.b+x.k), T=tnick(me), id='poll'+x.b+x.k;
  if(x.k==='covet'){ const L=x.c.map(([pid,v])=>({p:G.players[pid],v})).filter(z=>z.p); if(!L.length)return null; const w=x.weak?fpSlotL(x.weak.k):'뎁스';
    const cm=[]; L.forEach((z,i)=>cm.push(...fpoCm(id+':'+z.p.id,FP_C.covet,{p:pidName(z.p),w,O:z.p.team!=null?tnick(z.p.team):'',T},me,Math.max(1,Math.round(z.v/4))))); cm.sort((a,b)=>b.like-a.like);
    const sum0=`여론 정리: ${L.slice(0,3).map((z,i)=>`${i+1}위 ${pidName(z.p)}(${z.p.team!=null?tshort(z.p.team):'-'}) ${Math.round(z.v/x.n*100)}%`).join(' · ')}.${x.weak?` 우리 ${w} 자리가 약하다는 말이 많았습니다(올 시즌 우리 ${w} ${x.weak.k==='SP'||x.weak.k==='RP'?`평균자책점 ${x.weak.v.toFixed(2)} · 리그 평균 ${x.weak.lg.toFixed(2)}`:`OPS ${fmt3(x.weak.v)} · 리그 평균 ${fmt3(x.weak.lg)}`}).`:''}`;
    return {id,d:x.d,cat:'여론',title:fPick(r,FP_T.covet),body:`팬 ${x.n}명 투표.`,tid:null,ref:L[0].p.id,hot:true,cm,poll:{sum:sum0,bars:L.map(z=>[z.p.name,Math.round(z.v/x.n*100),z.p.id])}}; }
  if(x.k==='fa'){ const p=G.players[x.pid]; if(!p)return null; const vv={p:pidName(p),T}, yesN=Math.round(x.yes/10), noN=10-yesN;
    const cm=[...fpoCm(id+'y',FP_C.faYes,vv,me,Math.max(1,Math.round(yesN*.7))),...fpoCm(id+'n',FP_C.faNo,vv,me,Math.max(1,Math.round(noN*.7)))].sort((a,b)=>b.like-a.like);
    const big=x.pop>=62||(x.rk!=null&&x.rk<=3); const hint=big?`${pidName(p)}은(는) 우리 팀 유니폼 판매 ${x.rk!=null?x.rk+'위':'상위'}(${popWord(x.pop)})라, 놓치면 상품 판매와 팬 여론이 떨어질 수 있습니다.`:`인기(${popWord(x.pop)})가 크지 않아 놓쳐도 마케팅 손해는 작겠다는 의견이 많았습니다.`;
    return {id,d:x.d,cat:'여론',title:fFill(fPick(r,FP_T.fa),{...vv,p:p.name}),body:`${pidName(p)}(${posLabel(p)}, ${p.age}세)이(가) 올 시즌 뒤 FA 자격을 얻습니다.`,tid:me,ref:p.id,hot:true,cm,poll:{sum:`여론 정리: 재계약 찬성 ${x.yes}% · 반대 ${100-x.yes}%. ${hint}`,bars:[['잡아라',x.yes],['보내도 된다',100-x.yes]]}}; }
  if(x.k==='pros'){ const p=G.players[x.pid]; if(!p)return null; const s=p.college?'대학':'고교', vv={p:pidName(p),s}, mid=Math.max(0,100-x.r1-x.bub);
    const cm=[...fpoCm(id+'y',FP_C.prosY,vv,null,Math.max(1,Math.round(x.r1/14))),...fpoCm(id+'n',FP_C.prosN,vv,null,Math.max(1,Math.round(x.bub/14))),...fpoCm(id+'m',FP_C.prosM,vv,null,Math.max(1,Math.round(mid/18)))].sort((a,b)=>b.like-a.like);
    const pub=`${p.school||s} · ${posLabel(p)} · 언론 순위 ${x.press}위${p.isP?` · 최고 구속 ${amVmax(p)}km/h`:''}`;
    return {id,d:x.d,cat:'여론',title:fFill(fPick(r,FP_T.pros),{...vv,p:p.name}),body:`${s} 유망주 ${pidName(p)}: ${pub}.`,tid:null,ref:p.id,cm,poll:{sum:`여론 정리: '1라운드감' ${x.r1}% · '거품' ${x.bub}% · '지켜보자' ${mid}%. 팬 평가는 아마 기록·영상·언론 순위만 보고 한 것이라 실제 잠재력과 다를 수 있습니다.`,bars:[['1라운드감',x.r1],['거품',x.bub],['지켜보자',mid]]}}; }
  return null; }
