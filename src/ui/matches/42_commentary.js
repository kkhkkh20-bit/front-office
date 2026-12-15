/* ---------- 중계 멘트: 캐스터(상황 묘사)와 해설(분석) ----------
   타구 방향, 수비수 이름, 상황(선두 타자·득점권·만루·역전·동점·끝내기), 오늘 기록, 시즌 기록, 결정구, 좌우 대결,
   감독 성향을 섞어 같은 결과도 매번 다르게 말한다. 같은 경기·같은 타석이면 항상 같은 멘트가 나온다 */
function pcH(g,k,s){ const t='pc'+g.day+':'+g.home+':'+k+':'+s; let h=2166136261; for(let i=0;i<t.length;i++){ h^=t.charCodeAt(i); h=Math.imul(h,16777619); } h^=h>>>13; h=Math.imul(h,1274126177); h^=h>>>16; return (h>>>0)/4294967296; } /* 고르게 퍼진 고정 난수 */
/* 병살 경로(사용자 11-17: 여러 병살 코스). [잡은 수비수, 2루 중계(없으면 직접 밟음), 표기, 1루 받는 선수]. 같은 항목을 여러 번 넣어 흔한 경로를 자주 */
function dpPats(){ return [['SS','2B','6-4-3','1B'],['SS','2B','6-4-3','1B'],['SS','2B','6-4-3','1B'],['SS',null,'6-3','1B'],['2B','SS','4-6-3','1B'],['2B','SS','4-6-3','1B'],['2B',null,'4-3','1B'],['3B','2B','5-4-3','1B'],['3B','2B','5-4-3','1B'],['1B','SS','3-6-3','1B'],['1B','SS','3-6-1','P'],['P','SS','1-6-3','1B']]; }
/* 기록된 최초 처리 야수에 맞춘 표준 경로. 야수 기록도 없으면 숫자 경로를 사실처럼 읽지 않는다. */
function pcDpPat(g,k){
 const play=g.pbp[k]?.[24];
 if(play?.pivot){
   const start=play.pos,pivot=play.step?null:play.pivot,first=play.firstTo||'1B';
   const label=[start,pivot,first].filter(Boolean).map(p=>['','P','C','1B','2B','3B','SS','LF','CF','RF'].indexOf(p)).join('-');
   return {start,pivot,first,known:true,label};
 }
 const f=gamePA(g.pbp[k]).fielder,p=dpPats().find(p=>p[0]===f);return p?{start:p[0],pivot:p[1],label:p[2],first:p[3],known:true}:{start:'SS',pivot:'2B',label:'',first:'1B',known:false};}
/* 안타 타구 모양(사용자 11-17: 라디오 중계처럼 정확하게). 해설 문장과 3D 화면이 같은 결정을 쓴다: 각도 th(음수=왼쪽), 거리 r(cPolar 칸), 뜬공 arc, 땅볼 gb, 해설 구절 */
function hitShape(g,k,o){ const h=t=>pcH(g,k,t), j=h('hsj')*2-1;
  const fact=gamePA(g.pbp[k]);if(fact.bunt==='hit')return {th:fact.fielder==='1B'?35:-35,r:13,arc:false,gb:true,c:'짧게 댄 번트, 1루 세이프! 번트 안타'};
  { const ph=g.pbp[k]&&g.pbp[k][20]; if(o==='1B'&&Array.isArray(ph)&&ph[12]===1&&PC_POS[fact.fielder]&&!['LF','CF','RF'].includes(fact.fielder)){ const sp=fact.spray; return {th:sp?sp.a:0,r:Math.max(4,Math.hypot(ph[4],ph[5])*.85),arc:false,gb:fact.bipType==='GB',c:`${PC_POS[fact.fielder]} 앞 내야 안타`}; } } /* 물리 내야 안타(11-26): 잡은 내야수 이름으로 */
  if(['1B','2B','3B'].includes(o)&&PC_POS[fact.fielder]&&fact.bipType){const sp=fact.spray,th=sp?sp.a:({P:0,C:0,'1B':37,'2B':17,SS:-17,'3B':-37,LF:-29,CF:0,RF:29})[fact.fielder],gb=fact.bipType==='GB',arc=['FB','PU'].includes(fact.bipType),how=gb?'땅볼':fact.bipType==='LD'?'직선 타구':'뜬 타구';const zone=sp?(Math.abs(sp.a)>=38?(sp.a<0?'3루 선상':'1루 선상'):pcHitGap(sp)):null; /* 엔진이 정한 타구 각도·거리(사용자 11-23) */
  const r=sp?Math.min(92,sp.d*.9):o==='3B'?87:o==='2B'?78:58;
  if(sp&&o==='1B'&&['LF','CF','RF'].includes(fact.fielder)){ const w=pcHitGap(sp)||pcDirWord(sp.a), hole=gb?pcHole(sp.a):null; /* 12-06 bip-dir: the words come from the recorded angle (좌전/중전/우전, 3유간, 1·2루간) */
    return {th,r,arc,gb,c:hole?`${hole} 땅볼 안타`:gb?`땅볼로 빠져나가는 ${w} 안타`:arc?`살짝 떠서 떨어지는 ${w} 안타`:`라인드라이브로 뻗는 ${w} 안타`}; }
  const of=sp&&['LF','CF','RF'].includes(fact.fielder)?pcOFAt(sp.a):fact.fielder; /* outfield side named by the angle, so the words never contradict the drawn ball */
  return {th,r,arc,gb,c:zone?`${zone} ${how}${o==='1B'?' 안타':''}`:`${PC_POS[of]} 쪽 ${how}${o==='1B'?' 안타':''}`};}
  if(o==='2B'){ const where=pcPick(g,k,'t2',['lc','rc','lc','rc','ll','rl','wall']), kind=h('t2a');
    if(where==='lc'||where==='rc'){ const sd=where==='lc'?-1:1, side=where==='lc'?'좌중간':'우중간'; return kind<.5?{th:sd*(15+j*4),r:78+h('t2r')*8,arc:false,gb:false,c:pcPick(g,k,'t2l',[`빨랫줄 같은 타구가 ${side}을 가릅니다`,`쭉 뻗는 라인드라이브, ${side}을 꿰뚫습니다`])}:{th:sd*(15+j*4),r:80+h('t2r')*8,arc:true,gb:false,c:`높이 뜬 타구, ${side} 깊숙한 곳에 떨어집니다`}; }
    if(where==='ll'||where==='rl'){ const sd=where==='ll'?-1:1, base=where==='ll'?'3루':'1루', line=where==='ll'?'좌익선상':'우익선상'; return kind<.55?{th:sd*(41+j*2),r:66+h('t2r')*8,arc:false,gb:true,c:`${base} 선상을 타고 빠지는 타구, ${line} 끝까지 굴러갑니다`}:{th:sd*(40+j*2),r:66+h('t2r')*8,arc:false,gb:false,c:`${line}에 떨어지는 날카로운 타구`}; }
    return {th:j*14,r:90,arc:true,gb:false,c:'펜스를 직접 맞히는 큰 타구'}; }
  if(o==='3B'){ const where=pcPick(g,k,'t3',['rc','lc','rl']), kind=h('t3a');
    if(where==='rl')return {th:41+j*2,r:78+h('t3r')*6,arc:false,gb:kind<.6,c:'우익선상을 타고 끝까지 굴러가는 타구'};
    const sd=where==='lc'?-1:1, side=where==='lc'?'좌중간':'우중간'; return kind<.5?{th:sd*(14+j*4),r:86+h('t3r')*6,arc:false,gb:false,c:`${side}을 완전히 가르는 총알 같은 타구`}:{th:sd*(14+j*4),r:86+h('t3r')*6,arc:true,gb:false,c:`${side} 가장 깊은 곳으로 날아가는 타구`}; }
  if(o==='1B'){ const t=pcPick(g,k,'t1',['좌전','중전','우전','3유간을 빠지는','1·2루간을 꿰뚫는','유격수 키를 넘기는']), jj=h('t1j')*2-1, rr=56+h('t1r')*6, arc=h('t1a')<.5, gb=!arc&&h('t1g')<.6, how=arc?'살짝 떠서 떨어지는':gb?'땅볼로 빠져나가는':'라인드라이브로 뻗는';
    if(t==='좌전')return {th:-26+jj*8,r:rr,arc,gb,c:`${how} 좌전 안타`}; if(t==='중전')return {th:jj*8,r:rr,arc,gb,c:`${how} 중전 안타`}; if(t==='우전')return {th:26+jj*8,r:rr,arc,gb,c:`${how} 우전 안타`};
    if(t==='3유간을 빠지는')return {th:-31+jj*3,r:55,arc:false,gb:true,c:'3유간을 빠지는 땅볼 안타'}; if(t==='1·2루간을 꿰뚫는')return {th:31+jj*3,r:55,arc:false,gb:true,c:'1·2루간을 꿰뚫는 땅볼 안타'};
    return {th:-17+jj*4,r:52+h('t1r')*4,arc:true,gb:false,c:'유격수 키를 살짝 넘기는 안타'}; }
  return null; }
/* 12-06 bip-dir: words for a spray angle (r[19][0], -45 = 3B line, +45 = 1B line), shared by text and tests */
function pcDirWord(a){ return a<-15?'좌전':a>15?'우전':'중전'; }
// Match the field diagram. A short ball on the same bearing can still
// be an infield hit. A relay identifies the thrower, not the landing angle.
function pcHitGap(sp){
  if(!(sp?.d>=40&&Math.abs(sp.a)>=12&&Math.abs(sp.a)<=24))return '';
  return sp.a<0?'좌중간':'우중간';
}
function pcHole(a){ return a<=-18&&a>=-36?'3유간을 빠지는':a>=18&&a<=36?'1·2루간을 꿰뚫는':null; }
function pcOFAt(a){ return Math.abs(a)<16?'CF':a<0?'LF':'RF'; }
/* 12-07b 해설: a play call built as short beats (pitch + contact, batter, flight vs the fielder, wall, result, fielder + throw, runner + call), every beat read
   from the record the 3D and the box score use (r[15] pitches, r[19]/r[20] physics, r[6] runs); a beat whose data is missing is dropped. Wording pools go
   through pcVoice (pcH hash of the play, display only, never the game RNG; the same pool never repeats on consecutive plays of one kind). */
function pcJ(w,a,b){ w=String(w||''); const c=w.charCodeAt(w.length-1); return w+(c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?a:b); } /* 받침 조사: 을/를, 이/가 */
function pcPh(x){ const ph=Array.isArray(x&&x[20])?x[20]:null; return ph&&ph.length>=13?ph:null; }
const PC_CT={HIT:0,ROUTINE:1,RUNNING:2,DIVING:3,WALL:4,ROBBED:5,FIELDED:6,STOP:7,HR:8,OFFWALL:9}; /* 46c BCT */
function pcContact(ph){ const ev=ph&&ph[0]; return !ev?null:ev>=155?'sweet':ev<=100?'weak':ev<=115?'end':null; } /* exit velocity km/h */
function pcWallAt(g,a){ try{ const D=g.special?castVenue(g).dim:stadDim(g.home); return {h:wallAt(D,a),d:fenceAt(D,a)}; }catch(e){ return null; } }
/* throw after an extra-base hit: the engine's rule (46c bpExtra) relays when the pick-up point is over BP.relay m from the base; null without a record */
function pcThrowPlan(g,k){ const x=g.pbp[k],ph=pcPh(x);
 const p=x[24];if(p?.relay)return {pos:p.pos,base:p.relay.base,relay:!!p.relay.via,margin:ph?.[11]}; if(!ph||!['2B','3B'].includes(x[3])||ph[10]!==(x[3]==='2B'?2:3))return null; const pos=CPH_POS[ph[6]]; if(!['LF','CF','RF'].includes(pos))return null;
  const W=ph[7]===PC_CT.OFFWALL?pcWallAt(g,ph[2]):null, P=W?xyA(W.d-1-((typeof BP!=='undefined'&&BP.carom)||0),ph[2]):[ph[4],ph[5]]; /* off the wall: picked up on the carom (46c bpChase) */
  const b=BASE_XY[ph[10]], d=Math.hypot(P[0]-b[0],P[1]-b[1]); return {pos,base:ph[10],relay:d>((typeof BP!=='undefined'&&BP.relay)||55),margin:ph[11]}; }
function pcPlayBeats(g,k,turns){ const x=g.pbp[k]; if(!x||typeof x[1]!=='number')return null; const o=x[3],f=gamePA(x);
  if(f.bunt&&!x[24]?.appeal||f.error||f.fc&&!x[24]?.extra||f.sf&&!x[24]?.relay||x[16]||x[18]?.ibb||!['1B','2B','3B','HR','OUT','DP','K','BB'].includes(o))return null;
  if(o==='OUT'&&(x[5]||[]).includes(x[1]))return null;
  const ph=pcPh(x),half=x[0],pit=storedPitchSequence(x),q=pit&&pit.length?pit[pit.length-1]:null,BN=pcName(g,x[1]),runs=x[6]||0;
  const fn=pos=>{ const n=pcFielder(g,half,pos,k); return n?`${PC_POS[pos]} ${n}`:PC_POS[pos]; }, V=(key,lines)=>pcVoice(g,k,'beat:'+key,lines);
  // Preserve team switches inside one sentence, including relay throws
  // followed by a safe runner. Plain text clients still get one complete line.
  let side=o==='K'?'defense':'attack';
  const B=[], add=(t,opt=false,play=side)=>{if(t)B.push({t,opt,play});}, outW=()=>runs?V('out-run',[`아웃, 그 사이 주자 홈인! ${runs}점.`,`아웃! 그 사이 주자가 들어와 ${runs}점.`]):V('out',['아웃!',`${x[4]>=3?'세 번째':x[4]===2?'두 번째':'첫'} 아웃!`]);
  if(o==='K'){ if(!q||!/삼진/.test(q.res))return null; const look=q.res==='루킹 삼진', v=Math.round(q.v), t=q.t;
    add(look?V('k-look',[`${BN}, ${v}km ${t}에 꼼짝 못 합니다! 루킹 삼진!`,`${pcJ(t,'이','가')} 존을 통과합니다! ${BN}, 루킹 삼진!`,`${BN}, ${pcJ(t,'을','를')} 그대로 지켜봅니다. 루킹 삼진!`]):V('k-swing',[`${BN}, ${v}km ${t}에 방망이가 헛돕니다! 헛스윙 삼진!`,`${t}에 배트가 따라 나갑니다! ${BN}, 헛스윙 삼진!`,`${BN}, 크게 돌렸지만 ${t}! 헛스윙 삼진!`]));
    return pcBeatLine(B,turns); }
  if(o==='BB'){ if(!q||q.res!=='볼넷')return null; const t=q.t, full=q.b===3&&q.s===2, loaded=pcBefore(g,k).bases.every(Boolean);
    add(pit.length===4?V('bb4',[`${BN}, 공 네 개를 모두 골라냅니다. 스트레이트 볼넷!`,`네 번째 ${t}도 빠집니다! ${BN}, 스트레이트 볼넷!`]):full?V('bbf',[`풀카운트에서 ${pcJ(t,'이','가')} 빠집니다! ${BN}, 볼넷!`,`${BN}, 풀카운트 끝에 ${pcJ(t,'을','를')} 골라냅니다. 볼넷!`]):V('bb',[`${pcJ(t,'이','가')} 빠집니다! ${BN}, 볼넷으로 걸어 나갑니다.`,`${BN}, 마지막 ${pcJ(t,'을','를')} 골라냅니다. 볼넷!`]));
    if(loaded)add('밀어내기로 1점!'); return pcBeatLine(B,turns); }
  /* contact beat: pitch type from the pitch record, quality from the exit velocity */
  if(ph&&q&&q.res==='타격'){ const c=pcContact(ph), t=q.t;
    add(c==='sweet'?V('c-sweet',[`${pcJ(t,'을','를')} 배트 중심에 맞혔습니다!`,`${pcJ(t,'을','를')} 정확히 받아칩니다!`,`${t}, 제대로 맞았어요!`]):c==='weak'?V('c-weak',[`${t}에 빗맞은 타구!`,`${pcJ(t,'을','를')} 빗맞혔습니다!`]):c==='end'?V('c-end',[`${t}, 배트 끝에 걸렸습니다!`,`${pcJ(t,'을','를')} 배트 끝으로 건드립니다!`]):`${pcJ(t,'을','를')} 받아칩니다!`,true); }
  const contactLine=()=>add(B.length?`${BN}!`:o==='DP'?`${BN}, 땅볼을 칩니다!`:`${BN}, 받아칩니다!`);
  if(f.triple&&x[24]?.line){
    add(BN+', 중앙을 가르는 직선타!');
    side='defense';
    add(fn(x[24].pos)+', 잡았습니다! 직접 2루를 밟고 1루로 던집니다!');
    add('두 주자 모두 귀루가 늦었습니다. 삼중살입니다!');
    return pcBeatLine(B,turns);
  }
  if(f.triple){
    add(BN+', 3루 쪽 강한 땅볼입니다!');side='defense';
    add(pcJ(fn('3B'),'이','가')+' 직접 3루를 밟고 2루로!');
    add(fn('2B')+', 다시 1루! 5-4-3 삼중살입니다!');
    return pcBeatLine(B,turns);
  }
  if(x[24]?.appeal){
    const base=x[24].appeal;
    add(BN+(base===3?', 번트가 뜹니다!':', 직선 타구!'));
    side='defense';
    add(fn(x[24].pos)+', 잡았습니다! '+base+'루 주자도 돌아오지 못합니다. 병살!');
    return pcBeatLine(B,turns);
  }
  const plan=x[24],relay=plan?.relay;
  if(plan?.extra){
    const e=plan.extra,bag=e.base===4?'홈':'3루';
    add(BN+', 땅볼!');side='defense';
    const out=plan.pivot?'2루 포스아웃!':'1루 아웃!';
    add(fn(plan.pos)+', 잡았습니다!');
    if(!e.before)add(out);
    add(fn(e.to)+', '+bag+'에서 '+pcName(g,e.id)+' 태그 아웃!');
    if(e.before)add('다시 1루로 던집니다. 타자도 아웃!');
    return pcBeatLine(B,turns);
  }
  const relayHit=()=>{
    const inf=ph?.[12]===1&&ph[6]<7,dir=pcDirWord(f.spray?.a??ph?.[2]??0);
    const gap=pcHitGap(f.spray);
    const result=inf?'내야 안타':o==='1B'?(gap||dir)+' 안타':(gap?gap+' ':'')+(o==='3B'?'3루타':'2루타');
    const ground=f.bipType==='GB'&&!inf?'땅볼이 빠져나갑니다! ':'';
    add(ground+V('relay-hit',[BN+', '+result+'!',BN+'의 '+result+'입니다!']));
  };
  if(relay?.result==='hold'&&o!=='OUT'){
    const bag=relay.base===4?'홈':'3루';
    const held=x[5]?.indexOf(relay.id)+1;
    if(held>=1&&held<relay.base){
      relayHit();
      add(fn(plan.pos)+', '+(relay.via?fn(relay.via)+'에게 연결합니다!':bag+' 쪽으로 바로 송구!'),false,'defense');
      add(pcName(g,relay.id)+', '+held+'루에서 멈춥니다.',false,'attack');
      return pcBeatLine(B,turns);
    }
  }
  if(relay&&['out','safe'].includes(relay.result)){
    const bag=relay.base===4?'홈':relay.base+'루';
    if(o==='OUT'){
      if(!B.length)add(BN+', 타구가 뜹니다!',!!f.foulOut);
      side='defense';
      add(fn(plan.pos)+(f.foulOut?', 파울 플라이 잡습니다!':', 잡아냅니다!'));
    }
    else relayHit();
    add(pcName(g,relay.id)+', '+(relay.tag?'태그업! ':'')+bag+(relay.base===4?'으로':'로')+' 뜁니다!',false,'attack');
    side='defense';
    add(relay.via?(o==='OUT'?'':fn(plan.pos)+'의 송구, ')+fn(relay.via)+'의 중계 송구!':fn(plan.pos)+', '+bag+'에 바로 뿌립니다!');
    if(relay.trap){
      add(pcJ(fn('3B'),'이','가')+' 먼저 받습니다!',true);
      add('2루와 3루 사이 협살! '+fn(relay.trap.at(-1))+', 태그 아웃!');
      add(PC_POS[plan.pos]+'의 보살입니다.',true);
    }else add(relay.result==='out'?bag+'에서 태그 아웃! '+PC_POS[x[24].pos]+'의 보살입니다.':bag+'에서 세이프!',false,relay.result==='out'?'defense':'attack');
    if(f.sf)add(BN+'의 희생플라이입니다.',false,'attack');
    return pcBeatLine(B,turns);
  }
  if(f.sf)return null;
  if(o==='DP'){ const pat=pcDpPat(g,k); if(!pat.known)return null; contactLine(); side='defense'; add(V('dp-start',[`${fn(pat.start)}, ${pat.pivot?'잡아서 2루로!':'잡아서 직접 2루를 밟고'}`,`${fn(pat.start)}, ${pat.pivot?plan?.toss?'2루로 토스!':'2루로 던집니다!':'공을 잡고 2루 베이스를 밟고'}`]));
    if(pat.pivot)add(`${fn(pat.pivot)}, ${pat.first==='P'?'1루 커버 투수에게!':'1루로!'}`); add(V('dp',[`${pat.label} 병살!`,`${pat.label}, 병살로 연결됩니다!`])); return pcBeatLine(B,turns); }
  const sp=f.spray; if(!ph||!sp)return null; const a=sp.a, pos=CPH_POS[ph[6]]||f.fielder, t=f.bipType, ct=ph[7], L=Math.hypot(ph[4],ph[5]), F=Math.hypot(ph[8],ph[9]), OF=['LF','CF','RF'].includes(pos);
  if(!PC_POS[pos])return null; contactLine();
  if(o==='HR'){ const d=Math.round(L), area=a<=-27?'좌측 관중석':a>=27?'우측 관중석':a<=-10?'좌중간 담장 너머':a>=10?'우중간 담장 너머':'가운데 담장 너머', kind=runs===4?'만루 홈런':runs>1?runs+'점 홈런':'솔로 홈런';
    add(V('hr-fly',[`${area}로 날아갑니다!`,`크게 뻗습니다! ${area}!`,`${area}, 끝까지 갑니다!`])); if(d>=60)add(`비거리 ${d}m!`,true); add(`${kind}!`); return pcBeatLine(B,turns); }
  const zone=Math.abs(a)>=38?(a<0?'3루 선상':'1루 선상'):pcHitGap(sp);
  if(['1B','2B','3B'].includes(o)){
    if(ph[12]===1&&!OF){ add(`${fn(pos)}, ${L<F-3?'달려 나와 잡아':'잡아서'} 1루 송구!`,false,'defense'); add(ph[11]>=-3?V('ifh-close',['간발의 차로 세이프! 내야 안타!','발이 먼저입니다! 내야 안타!']):V('ifh',['여유 있게 세이프! 내야 안타!','송구가 늦었습니다. 내야 안타!'])); return pcBeatLine(B,turns); }
    if(!OF)return null; const side=({LF:'좌측',CF:'가운데',RF:'우측'})[pos], W=ct===PC_CT.OFFWALL?pcWallAt(g,a):null;
    let fl;
    if(t==='GB'){ const hole=pcHole(a); fl=zone&&Math.abs(a)>=38?`${zone}을 타고 빠져나갑니다`:hole?`${hole} 땅볼`:Math.abs(a)<10?'투수 옆을 스쳐 가운데로 빠집니다':`${PC_POS[pos]} 앞으로 굴러갑니다`; if(W)fl+=`, 펜스까지 굴러갑니다`; }
    else { const over=L>F+2, front=L<F-3; fl=over?`${PC_POS[pos]}의 키를 넘어 ${zone||side+' 깊숙이'}`:front?`${PC_POS[pos]} 앞에 떨어집니다`:zone?`${zone}에 떨어집니다`:`${PC_POS[pos]} 옆에 떨어집니다`;
      if(W){ fl=(over?fl:`${zone||side}`)+(L>=W.d-3?` ${W.h.toFixed(1)}m 펜스에 맞고 튀어나옵니다`:', 원바운드로 펜스까지 굴러갑니다'); } }
    add(fl+'!'); { const r=o==='1B'?`${pcHitGap(sp)||pcDirWord(a)} 안타`:o==='2B'?'2루타':'3루타'; add(V('res',[`${r}!`,`${r}입니다!`])); }
    const tp=o==='1B'?null:pcThrowPlan(g,k); if(tp&&relay){
      const dest=relay.base===4?'홈':relay.base+'루';
      add(fn(tp.pos)+', '+(relay.via?fn(relay.via)+'에게 연결합니다.':dest+(dest==='홈'?'으로':'로')+' 송구합니다.'),false,'defense');
      add(BN+', '+(o==='3B'?'3루':'2루')+'까지 갑니다.',false,'attack');
    }else if(tp){ add(`${fn(tp.pos)}, ${tp.base}루로 ${tp.relay?V('relay',['중계 송구','중계 플레이']):'바로 송구'}!`,false,'defense');
      add(tp.margin>=-5?V('slide',[`${BN}, 슬라이딩이 먼저입니다. 세이프!`,`${BN}, 슬라이딩! 손이 먼저 닿습니다. 세이프!`]):V('stand',[`${BN}, 여유 있게 ${tp.base}루에 들어갑니다.`,`${BN}, 서서 ${tp.base}루에 들어갑니다.`])); }
    return pcBeatLine(B,turns); }
  /* OUT */
  side='defense';
  if(t==='GB'&&!OF){ const af=Math.atan2(ph[8],ph[9])*180/Math.PI, da=a-af, b1=BASE_XY[1];
    const how=ct===PC_CT.STOP?'몸을 날려 막아내고':L<F-4?'달려 나와 잡아':da<-4&&pos!=='1B'&&pos!=='P'?'백핸드로 잡아':Math.abs(da)>4?'옆으로 따라가 잡아':'정면에서 잡아';
    const first=x[24]?.first,self=first?first.kind==='step':pos==='1B'&&Math.hypot(ph[4]-b1[0],ph[5]-b1[1])<14;
    const feed=self?'직접 1루를 밟습니다':(first?.to==='P'?'1루를 커버하는 투수에게 ':first?.kind==='toss'?'1루로 ':'1루 ')+(first?.kind==='toss'?'가볍게 토스':'송구');
    add(fn(pos)+', '+how+' '+feed+'!');
    add(!runs&&ph[10]===1&&ph[11]<=3&&!self?V('out-close',['간발의 차로 아웃!','한 발 늦었습니다. 아웃!']):outW(),false,runs?'attack':'defense'); return pcBeatLine(B,turns); }
  if(t==='LD'){ add(ct===PC_CT.DIVING?V('ld-dive',[`${fn(pos)}, 몸을 날려 잡아냅니다!`,`${fn(pos)}, 다이빙 캐치!`]):`${fn(pos)} 정면 직선타, 잡아냅니다.`); add(outW(),false,runs?'attack':'defense'); return pcBeatLine(B,turns); }
  if(t==='FB'||t==='PU'){ let c;
    if(f.foulOut)c=fn(pos)+', '+(Math.abs(a)>90?'홈 뒤':a<0?'3루 쪽':'1루 쪽')+' 파울 플라이를 잡습니다!';
    else if(ct===PC_CT.ROBBED)c=`${fn(pos)}, 점프! 담장을 넘어가는 공을 낚아챕니다!`;
    else if(pos==='C')c=`${fn(pos)}, 홈 앞에서 잡아냅니다.`;
    else if(!OF)c=`${fn(pos)}, 내야 뜬공을 잡습니다.`;
    else if(ct===PC_CT.WALL)c=V('fb-wall',[`${fn(pos)}, 펜스 앞까지 따라가 잡아냅니다!`,`${fn(pos)}, 펜스 앞에서 잡습니다!`]);
    else if(ct===PC_CT.DIVING)c=V('fb-dive',[`${fn(pos)}, 다이빙 캐치!`,`${fn(pos)}, 몸을 날려 걷어냅니다!`]);
    else if(ct===PC_CT.RUNNING)c=`${fn(pos)}, ${L>F+2?'뒤로 달려가며':L<F-3?'앞으로 달려 나와':'옆으로 달려가'} 잡아냅니다!`;
    else c=V('fb-easy',[`${fn(pos)}, 자리를 잡고 편안하게 잡습니다.`,`${fn(pos)} 쪽 뜬공, 잡아냅니다.`]);
    add(c); add(outW(),false,runs?'attack':'defense'); return pcBeatLine(B,turns); }
  return null; }
/* join beats into one call of at most ~120 characters: optional beats go first when it is long */
function pcBeatLine(B,turns){
  const list=B.slice(),s=()=>list.map(b=>b.t).join(' ');
  while(s().length>120&&list.some(b=>b.opt))list.splice(list.findIndex(b=>b.opt),1);
  if(turns)for(const {play,t} of list){
    const prev=turns.at(-1);
    if(prev?.play===play)prev.t+=' '+t;
    else turns.push({play,t});
  }
  return s();
}
function pcPick(g,k,s,arr){ return arr[Math.floor(pcH(g,k,s)*arr.length)]; }
const PC_POS={P:'투수','C':'포수','1B':'1루수','2B':'2루수','3B':'3루수',SS:'유격수',LF:'좌익수',CF:'중견수',RF:'우익수'};
function pcFielder(g,half,pos,k){const side=half%2?'a':'h',def=g.box[side];if(!def)return '';k=k??g.pbp.length;if(pos==='P'){const id=typeof cPit==='function'?cPit(g,k):def.pit?.[0]?.id;return def.pit?.find(p=>p.id===id)?.n||G.players[id]?.name||'';}const rows=typeof castLineup==='function'?castLineup(g,side,k):def.bat;const player=rows.find(p=>p.pos===pos);return player?(player.n||G.players[player.id]?.name||''):'';} /* 경기 당시 이름 먼저(개명, 검수 11-09zu) */
/* k번째 기록 직전 상태 */
function pcBefore(g,k){ const L=g.pbp, x=L[k]; if(k<=0)return {outs:0,bases:[0,0,0],sa:0,sh:0};
  const p=L[k-1]; const s=pbpState(g,k-1); if(p[0]!==x[0])return {outs:0,bases:[0,0,0],sa:s.sa,sh:s.sh}; return {outs:s.outs>=3?0:s.outs,bases:s.outs>=3?[0,0,0]:pbpRunnerChanges(g,k,x[0],s.bases).slice(),sa:s.sa,sh:s.sh}; }
function pcToday(g,k,id){ let pa=0,h=0,hr=0,so=0; for(let i=0;i<k;i++){ const y=g.pbp[i]; if(y[1]!==id)continue; pa++; if(['1B','2B','3B','HR'].includes(y[3]))h++; if(y[3]==='HR')hr++; if(y[3]==='K')so++; } return {pa,h,hr,so}; }
function pcPitToday(g,k,id){ let so=0,bf=0; for(let i=0;i<k;i++){ const y=g.pbp[i]; if(typeof y[1]!=='number'||y[2]!==id)continue; bf++; if(y[3]==='K')so++; } return {so,bf}; }
function pcBest(p){ try{ const a=arsenal(p,p.r.stf).filter(x=>x[0]!=='직구').sort((x,z)=>z[1]-x[1])[0]; return a?a[0]:''; }catch(e){ return ''; } }
function pcHand(b,p){ if(!b||!p||b.bt==='양')return ''; return b.bt===p.th?(b.bt==='좌'?'좌 대 좌':'우 대 우'):''; }
/* 메인: {c:캐스터, a:해설} */
/* 실책한 야수의 자리(기록에 남은 경우) */
function pcFAt(g,half,pos,k){ const r=castLineup(g,half%2?'a':'h',k??g.pbp.length).find(z=>z.pos===pos); return r?G.players[r.id]:null; } /* 그 타석 시점의 수비수(경기 끝 배치가 아니라, 검수 11-08) */
function pcErrPos(g,k){ const x=g.pbp[k]; if(!x||!x[9])return null; const sd=x[0]%2?'a':'h'; const f=castLineup(g,sd,k).find(z=>z.id===x[9])||(g.box[sd].bat||[]).find(z=>z.id===x[9]); if(f&&f.pos&&f.pos!=='DH')return f.pos; if(x[9]===cPit(g,k))return 'P'; return null; } /* 실책 당시 위치: 나중에 교체돼도(검수 11-08) */
// Name the actual out rather than the intended destination of a rundown.
// Each runner already described in the play-by-play gets one call.
function pcRunFinish(x,name,called){
  if(!Array.isArray(x[14]))return '';
  const play=x[24];
  return x[14].map(m=>{
    const relay=play?.relay?.id===m.id?play.relay:null;
    if(called&&(play?.triple||play?.extra?.id===m.id||relay&&['out','safe'].includes(relay.result)))return '';
    if(relay?.trap)return ' '+name(m.id)+', 2루와 3루 사이에서 협살 아웃.';
    return ' '+name(m.id)+', '+(m.to===4?'홈':m.to+'루')+(m.result==='out'?'에서 아웃.':'까지 진루.');
  }).join('');
}
function pbpCallBase(g,k){ const L=g.pbp, x=L[k]; if(!x)return {c:'',a:''}; const nm=id=>pNmAny(id,g);
  const half=x[0], inn=Math.floor(half/2)+1, top=half%2===0, atT=top?g.away:g.home, dfT=top?g.home:g.away; const pk=(s,a)=>pcPick(g,k,s,a);
  if(x[1]==='PC'){ const p=G.players[x[2]]; const st=pbpState(g,k); const diff=top?st.sh-st.sa:st.sa-st.sh; /* 수비 팀 기준 */
    const c=`${tshort(dfT)} 마운드 교체. ${nm(x[2])} 투수가 올라옵니다.${p?` 시즌 평균자책점 ${eraAt(g,k,x[2])}.`:''}`;
    let a=''; if(p){ const cd=p.ld?consecDays(p,g.day):0; const role=posLabel(p);
      if(cd>=2)a=`${nm(p.id)}은(는) ${cd+1}일 연속 등판입니다. ${mgrOf(dfT).name} 감독이 이 경기를 꼭 잡겠다는 뜻이지만 팔 부담이 큽니다.`;
      else if(inn>=8&&Math.abs(diff)<=2)a=pk('pa',[`승부처에 ${role} ${nm(p.id)}을(를) 올립니다. 여기서 막아야 합니다.`,`${inn}회 접전, 벤치가 아껴 둔 카드를 꺼냅니다.`]);
      else if(inn<=5)a=pk('pb',['선발이 일찍 내려갑니다. 불펜 소모가 커지겠네요.','예상보다 빠른 교체입니다. 벤치가 흐름을 끊으려 합니다.']); }
    return {c,a}; }
  const pre=pcBefore(g,k);
  if(x[1]==='SB'||x[1]==='CS'){ const r=G.players[x[2]]; const from=pre.bases.indexOf(x[2]); const to=from>=0?['2루','3루','홈'][from]:'다음 베이스'; const cat=pcFielder(g,half,'C',k);
    if(x[5]&&runTag(x))return {c:x[5]==='PK'?`${nm(x[2])}, 견제에 걸렸습니다! ${Math.max(1,from+1)}루에서 아웃.`:`${RUNK[x[5]]}! ${nm(x[2])}, 한 베이스 더 갑니다.`,a:''}; /* 태그 없는 구형 도루 기록은 추가 진루 판독 없이 읽는다. */
    if(x[1]==='SB')return {c:`${nm(x[2])}, ${to} 도루 성공!${cat?` 포수 ${cat}의 송구가 늦었습니다.`:''}`,a:r&&r.r.spd>=68?pk('sb',[`${nm(r.id)}의 발은 리그에서도 손꼽힙니다.`,'투수가 견제를 더 신경 써야 했습니다.']):''};
    const c0=pcFAt(g,half,'C',k); return {c:`${nm(x[2])}, ${to} 도루 실패!${cat?` 포수 ${cat}의 정확한 송구에 걸렸습니다.`:''}`,a:c0&&catArm(c0)>=60?`${nm(c0.id)} 포수 어깨가 좋습니다. 함부로 뛸 수 없는 포수입니다.`:pk('cs',['무리한 주루였습니다. 흐름이 끊깁니다.','타이밍을 빼앗겼습니다.'])}; }
  const pitches=storedPitchSequence(x),lastPitch=pitches?.at(-1);
  const b=G.players[x[1]], p=G.players[x[2]], o=x[3], runs=x[6]||0, outsA=x[4];
  const sa=x[7], sh=x[8], befA=pre.sa, befH=pre.sh; const myB=top?sa:sh, opB=top?sh:sa, myB0=top?befA:befH, opB0=top?befH:befA;
  const lead0=myB0-opB0, lead1=myB-opB; const walkoff=!top&&inn>=9&&lead0<=0&&lead1>0;
  const risp=!!(pre.bases[1]||pre.bases[2]), loaded=pre.bases.every(Boolean), leadoff=pre.outs===0&&!pre.bases.some(Boolean)&&(k===0||L[k-1][0]!==half||L.slice(0,k).filter(y=>y[0]===half&&typeof y[1]==='number').length===0);
  const BN=pcName(g,x[1]), PN=pcName(g,x[2]); /* 경기 당시 이름(검수 11-08) */ const fld=pos=>{ const n=pcFielder(g,half,pos,k); return n?`${PC_POS[pos]} ${n}`:PC_POS[pos]; };
  const batAfter=x[5].includes(x[1]); const today=pcToday(g,k,x[1]);
  let c='', a='';
  switch(o){
    case 'HR':{ c=`${BN}, ${runs===4?'만루 홈런':runs>1?runs+'점 홈런':'솔로 홈런'}!`;
      const sea=seasonAt(g,k,x[1],false),n=sea?sea.hr+1:0;a=n?`시즌 ${n}호 홈런입니다.`:'';if(today.hr>=1)a+=` 오늘만 ${today.hr+1}번째 홈런, 멀티 홈런 경기입니다.`;break; }
    case '3B': c=`${BN}, ${hitShape(g,k,'3B').c}! 3루까지 달립니다. 3루타!`; a=b&&b.r.spd>=62?'발이 빠르니까 3루까지 가능한 타구였습니다.':''; break;
    case '2B': c=`${BN}, ${hitShape(g,k,'2B').c}! 2루타.`; break;
    case '1B':{const fact=gamePA(x);const inf=!fact.bunt&&!fact.bipType&&b&&b.r.spd>=64&&pcH(g,k,'if')<.25; c=inf?`${BN}, ${fld(pk('ip',['SS','3B','2B']))} 쪽 느린 땅볼, 1루 세이프! 내야 안타.`:`${BN}, ${hitShape(g,k,'1B').c}.`; break; }
    case 'BB': if(lastPitch){c=loaded?`${BN}, 볼넷! 밀어내기로 1점이 들어옵니다.`:`${BN}, ${pitches.length===4?'스트레이트 볼넷.':lastPitch.s===2?'풀카운트 끝에 볼넷.':'볼넷으로 걸어 나갑니다.'}`;if(loaded)a='투수에게 가장 뼈아픈 실점입니다.';break;}c=loaded?`${BN}, 볼넷! 밀어내기로 1점이 들어옵니다.`:`${BN}, ${pk('bb',['볼넷으로 걸어 나갑니다.','풀카운트 끝에 볼넷.','공 네 개가 모두 빠집니다. 스트레이트 볼넷.','끈질기게 커트하더니 볼넷을 얻어 냅니다.'])}`; if(loaded)a='투수에게 가장 뼈아픈 실점입니다.'; break;
    case 'K':{ const best=p?pcBest(p):''; const look=lastPitch?lastPitch.res==='루킹 삼진':pcH(g,k,'kl')<.28; c=lastPitch?`${BN}, ${lastPitch.t}에 ${look?'루킹':'헛스윙'} 삼진!`:look?`${BN}, ${pk('kl2',['바깥쪽 꽉 찬 공에 그대로 서서 삼진!','몸쪽 꽉 찬 직구에 루킹 삼진!'])}`:`${BN}, ${best&&pcH(g,k,'kb')<.6?`결정구 ${best}에 `:''}헛스윙 삼진!`;
      const pt=pcPitToday(g,k,x[2]); if(pt.so+1>=6)a=`${PN}, 오늘 벌써 ${pt.so+1}번째 탈삼진입니다.`; else if(pcHand(b,p)&&pcH(g,k,'hh')<.5)a=`${pcHand(b,p)} 승부, 타자가 불리한 싸움이었습니다.`; break; }
    case 'DP':{const pat=pcDpPat(g,k);c=pat.known?`${BN}, ${fld(pat.start)} 정면 땅볼! 2루와 1루에서 아웃, ${pat.label} 병살!`:`${BN}, 땅볼 병살! 선행 주자와 타자가 모두 아웃됩니다.`; a=p&&gbT(p)>.6?`${PN}은(는) 땅볼 유도형 투수입니다. 원하던 그림이 나왔습니다.`:pk('dpa',['한 번에 불이 꺼집니다.','공격 흐름이 완전히 끊겼습니다.']); break; }
    case 'SAC':{ c=`${BN}, 희생번트! 주자를 ${pre.bases[1]?'2·3루':'2루'}로 보냅니다.`; const m=mgrOf(atT); if(m&&!m.interim&&m.small>=62)a=`${m.name} 감독다운 작전입니다. 한 점을 짜내겠다는 뜻입니다.`; break; }
    case 'OUT':{const fact=gamePA(x),target=cOutTarget(g,k);if(fact.bunt==='fc'){c=`${BN}, 번트 실패! ${target?`${nm(target.id)}, ${target.base}루에서 포스아웃.`:'앞선 주자가 포스아웃됩니다.'} 타자는 1루에 살아남습니다.`;a='작전이 어긋났습니다.';break;}
      if(fact.bunt==='out'){c=`${BN}, 번트 실패. 타자가 1루에서 아웃됩니다.${pre.bases.every((id,i)=>!id||x[5][i]===id)?' 주자는 그대로입니다.':''}`;break;}
      if(fact.error&&batAfter){const ep=pcErrPos(g,k)||fact.fielder;c=`${BN}, ${ep?fld(ep)+'의':'수비'} 실책! 타자 주자 1루에 살아 나갑니다.`;a='수비에서 나온 실수가 아쉽습니다.';break;}
      if(fact.fc){c=`${BN}, 야수선택! ${target?`${nm(target.id)}, ${target.base}루에서 포스아웃.`:'선행 주자가 아웃됩니다.'} 타자는 1루에 살아남습니다.`;break;}
      if(fact.foulOut){
        c=BN+', '+(fact.fielder?fld(fact.fielder)+' 쪽 ':'')+'파울 플라이 아웃.'+(fact.sf?' 3루 주자 홈인! 희생플라이로 '+runs+'점.':'');
        break;
      }
      if(fact.sf){c=`${BN}, ${fact.fielder?fld(fact.fielder)+' 쪽':'외야'} 뜬공. 3루 주자 홈인! 희생플라이로 ${runs}점.`;break;}
      const pos=PC_POS[fact.fielder]?fact.fielder:null,t=fact.bipType;
      if(t==='GB')c=`${BN}, ${pos?fld(pos)+' 앞 ':''}땅볼. 1루에서 아웃${runs?`되는 사이 주자 홈인, ${runs}점.`:'.'}`;
      else if(t==='LD')c=`${BN}, ${pos?fld(pos)+' 정면 ':''}직선타, 잡아냅니다. 아웃.`;
      else if(t==='FB'||t==='PU')c=`${BN}, ${pos?fld(pos)+' 쪽 ':''}뜬공, 잡아냅니다. 아웃.`;
      else c=`${BN}, ${pos?fld(pos)+' 쪽 ':''}타구를 처리합니다. 아웃${runs?`, 그 사이 주자 홈인, ${runs}점.`:'.'}`;break; }
    default: c=`${BN} ${OUTK[o]||o}`; }
  /* 득점 상황 */
  if(runs>0&&o!=='HR'&&o!=='BB'&&!(o==='OUT'&&!batAfter))c+=` ${runs}점!`;
  if(runs>0){ if(walkoff)c+=` 끝내기! ${tshort(atT)}가 경기를 끝냅니다!`; else if(lead0<0&&lead1>0)c+=` 역전! ${myB}:${opB}.`; else if(lead0<0&&lead1===0)c+=` 동점! ${myB}:${opB}.`; else c+=` 스코어 ${sa}:${sh}.`; }
  /* 해설: 큰 장면 우선, 없으면 기록·상황 */
  if(!a){ if(['1B','2B','3B'].includes(o)&&risp&&pre.outs===2&&runs>0)a='2아웃 이후 나온 적시타. 이게 정말 값집니다.';
    else if(['1B','2B','3B','HR'].includes(o)&&today.h>=2)a=`오늘만 ${today.h+1}안타째, 감이 아주 좋습니다.`;
    else if(['1B','2B','3B','HR'].includes(o)&&today.pa>=3&&today.h===0)a='앞선 타석들의 침묵을 깨는 안타입니다.';
    else if(['1B','2B','3B','BB'].includes(o)&&leadoff)a=pk('lo',['선두 타자 출루. 이번 이닝 기회가 옵니다.','선두 타자가 살아 나갔습니다. 벤치가 바빠지겠네요.']);
    else if(o==='K'&&risp&&outsA===3)a='위기를 삼진으로 넘깁니다. 투수가 주먹을 불끈 쥡니다.';
    else if(outsA===3&&risp&&runs===0)a=`득점권 주자를 두고 이닝이 끝납니다. ${tshort(atT)}로선 아쉬운 공격.`;
    else if(inn>=8&&Math.abs(lead1)<=1&&typeof x[1]==='number'&&pcH(g,k,'lt')<.35)a='한 타석 한 타석이 승부처입니다.'; }
  if(outsA===3&&!walkoff)c+=` 이닝 종료.`;
  if(!x[16])c+=pcRunFinish(x,nm,false);
  return {c,a}; }
