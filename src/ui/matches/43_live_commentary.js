/* Short, original caster calls. Facts come from pregame snapshots and revealed plays. */
function pcVoice(g,k,key,lines,all=false){let previous=-1;const type=row=>typeof row?.[1]==='number'?row[3]:row?.[1],wanted=type(g.pbp[k]);for(let i=0;i<=k;i++){if(all?typeof g.pbp[i]?.[1]!=='number':type(g.pbp[i])!==wanted)continue;let index=Math.floor(pcH(g,i,'voice:'+key)*lines.length);if(index===previous)index=(index+1)%lines.length;previous=index;}return lines[Math.max(0,previous)]||'';}
function pcName(g,id){ for(const sd of ['h','a'])for(const k of ['bat','pit']){ const q=(g.box?.[sd]?.[k]||[]).find(p=>p.id===id); if(q&&q.n)return q.n; } if(G.players[id])return G.players[id].name; return (typeof pNmAny==='function'&&pNmAny(id))||'선수'; } /* 투수 목록·보관 기록까지(검수 11-06) */
function pcMoment(g,k){const x=g.pbp[k],pre=pcBefore(g,k),top=x[0]%2===0,before=top?pre.sa-pre.sh:pre.sh-pre.sa,after=top?x[7]-x[8]:x[8]-x[7],inn=Math.floor(x[0]/2)+1;return {x,pre,top,inn,before,after,runs:x[6]||0,risp:!!(pre.bases[1]||pre.bases[2]),loaded:pre.bases.every(Boolean),walkoff:!top&&inn>=9&&before<=0&&after>0,team:top?g.away:g.home};}
function pcScoreFinish(g,k){
 const m=pcMoment(g,k);if(!m.runs)return '';
 const team=tshort(m.team),score=`${m.x[7]}:${m.x[8]}`;
 if(m.walkoff)return ` 끝내기! ${team}, 승부를 끝냅니다!`;
 if(!m.pre.sa&&!m.pre.sh)return ` ${team}, 먼저 점수를 냅니다! ${score}!`;
 if(m.before<0&&m.after>0)return ` ${team}, 역전입니다! ${score}!`;
 if(m.before<0&&m.after===0)return ` ${team}, 다시 동점! ${score}!`;
 if(m.before===0&&m.after>0)return ` ${team}, 균형을 깹니다! ${score}!`;
 return ` ${score}.`;
}
function pcKnownTotals(g,k,id,key,pitcher=false){
 const base=g.broadcast?.players?.[id];if(!base)return null;
 let add=0;for(const x of (g.broadcast?.regular?g.pbp.slice(0,k):[]))if(typeof x[1]==='number'&&x[pitcher?2:1]===id){if(key==='hr'&&x[3]==='HR'||key==='h'&&['1B','2B','3B','HR'].includes(x[3])||key==='so'&&x[3]==='K')add++;}
 return {season:(base.season?.[key]||0)+add,career:(base.career?.[key]||0)+add};
}
function pcPitchingRun(g,k,attack){
 let outs=0,bf=0,hits=0,runs=0,reached=false,half=-1,previous=0;const pitchers=new Set();
 for(const x of g.pbp.slice(0,k+1)){if(x[0]%2!==attack)continue;if(half!==x[0]){half=x[0];previous=0;}if(x[1]==='PC'||x[1]==='SB')continue;
  const next=x[1]==='CS'?x[3]:x[4];outs+=Math.max(0,next-previous);previous=next;
  if(typeof x[1]!=='number')continue;bf++;pitchers.add(x[2]);runs+=x[6]||0;
  if(['1B','2B','3B','HR'].includes(x[3]))hits++;
  if(x[3]==='BB'||x[3]==='HBP'||x[9]||x[5]?.includes(x[1]))reached=true;
 }
 return {outs,bf,hits,runs,reached,pitchers:[...pitchers]};
}
function pcNoHitRecords(g,k){
 const x=g.pbp[k];if(!x||(typeof x[1]!=='number'&&x[1]!=='CS'))return [];
 const out=[],add=(kind,text,priority,tid=x[0]%2?g.away:g.home)=>out.push({kind,text,priority,tid});
 if(k===g.pbp.length-1&&x[0]%2===1){ const r2=pcPitchingRun(g,k,0); if(r2.outs>=27&&!r2.hits&&!r2.runs){ const pf=r2.pitchers.length===1&&!r2.reached&&r2.bf===r2.outs, pn=r2.pitchers.length===1?pcName(g,r2.pitchers[0]):tshort(g.home)+' 투수진'; const wk=x[8]>x[7]; /* 무승부로 끝나면 끝내기가 아니고, 원정 투수 기록도 함께 본다(검수 11-07) */ add(pf?'perfect':'nohit',`${wk?'끝내기로 경기가 끝나면서':'무승부로 경기가 끝나면서'} ${pn}, ${pf?'퍼펙트게임':r2.pitchers.length>1?'팀 합작 노히트 노런':'노히트 노런'}을 완성합니다!`,110,g.home); if(wk)return out; } } /* 홈 투수 대기록은 9회말 끝내기로 확정된다(검수 11-06) */
 const attack=x[0]%2,run=pcPitchingRun(g,k,attack),pitcher=run.pitchers.length===1?pcName(g,run.pitchers[0]):tshort(attack?g.away:g.home)+' 투수진';
 if(!run.hits&&!run.runs){
  if(k===g.pbp.length-1&&run.outs>=27){const perfect=run.pitchers.length===1&&!run.reached&&run.bf===run.outs;add(perfect?'perfect':'nohit',`${pitcher}, ${perfect?'퍼펙트게임':run.pitchers.length>1?'팀 합작 노히트 노런':'노히트 노런'}! 대기록을 완성합니다!`,110);}
  else if((x[1]==='CS'?x[3]:x[4])===3&&[18,21,24].includes(run.outs))add('challenge',`${pitcher}, ${run.outs/3}이닝 무안타! ${run.pitchers.length===1&&!run.reached&&run.bf===run.outs?'퍼펙트게임':'노히트 노런'}에 도전합니다!`,80);
 }
 return out;
}
function pcRecords(g,k){
 const x=g.pbp[k];if(!x)return [];if(typeof x[1]!=='number')return pcNoHitRecords(g,k);
 const name=pcName(g,x[1]),o=x[3],hit=['1B','2B','3B','HR'].includes(o),prior=g.pbp.slice(0,k).filter(r=>r[1]===x[1]),out=[];
 const add=(kind,text,priority=50,tid,stat)=>out.push({kind,text,priority,...(tid!=null?{tid}:{}),...(stat?{stat}:{})});
 if(hit){const types=new Set(prior.map(r=>r[3]));if(['1B','2B','3B','HR'].every(t=>types.has(t)||t===o)&&!['1B','2B','3B','HR'].every(t=>types.has(t)))add('cycle',`${name}, 사이클링 히트 달성!`,100);
  const hits=prior.filter(r=>['1B','2B','3B','HR'].includes(r[3])).length+1;if(hits>=5)add('hits',`${name}, 오늘만 ${hits}안타! 방망이가 멈추지 않습니다!`,60);
  const form=g.broadcast?.regular&&g.broadcast.players?.[x[1]],todayHit=prior.some(r=>['1B','2B','3B','HR'].includes(r[3]));
  if(!todayHit&&form?.streak>=19&&(form.streak+1)%5===0)add('streak',`${name}, ${form.streak+1}경기 연속 안타! 오늘도 이어갑니다!`,75);
 }
 if(o==='HR'){const n=prior.filter(r=>r[3]==='HR').length+1;if(n>=2)add('multihr',`${name}, 오늘 ${n}홈런! ${n>=3?'엄청납니다!':'멀티홈런!'}`,65);}
 const milestones=(id,key,pitcher,label,seasonMarks,step)=>{const n=pcKnownTotals(g,k,id,key,pitcher);if(!n||!g.broadcast?.regular)return;const who=pcName(g,id),tid=!!(x[0]%2)===pitcher?g.away:g.home;
  if(seasonMarks.includes(n.season+1))add('season',`${who}, 시즌 ${n.season+1}${label}!`,70,tid,{id,key,n:n.season+1});
  if(n.career+1>=step&&(n.career+1)%step===0)add('career',`${who}, 통산 ${n.career+1}${label} 달성!`,85,tid,{id,key,n:n.career+1,career:true});};
 if(hit)milestones(x[1],'h',false,'안타',[100,150,200,250],500);
 if(o==='HR')milestones(x[1],'hr',false,'호 홈런',[10,20,30,40,50,60],100);
 if(o==='K'){const n=g.pbp.slice(0,k+1).filter(r=>typeof r[1]==='number'&&r[2]===x[2]&&r[3]==='K').length;if([15,18,20].includes(n))add('strikeouts',`${pcName(g,x[2])}, 한 경기 ${n}탈삼진! 타선을 압도합니다!`,75);milestones(x[2],'so',true,'탈삼진',[100,150,200,250],500);}
 out.push(...pcNoHitRecords(g,k));
 return out.sort((a,b)=>b.priority-a.priority);
}
function pbpCall(g,k,live=false){
 const x=g.pbp[k];if(!x)return {c:'',a:''};const raw=pbpCallBase(g,k),pick=(key,lines)=>pcVoice(g,k,key,lines);
 if(x[1]==='PC')return {c:`${pcName(g,x[2])}, 마운드를 이어받습니다!`,a:''};
 if(x[1]==='SB'&&x[5]==='OFE'){
   const pos=x[24]?.pos||g.pbp[k-1]?.[19]?.[3],player=pos&&pcFielder(g,x[0],pos,k);
   return {c:(player||PC_POS[pos]||'외야수')+', 타구 처리 실책! '+pcName(g,x[2])+', 2루까지 갑니다!',a:''};
 }
 if(x[1]==='SB'&&Array.isArray(x[6])&&['WP','PB'].includes(x[5])){
   return {c:RUNK[x[5]]+'! 3루 주자 '+pcName(g,x[2])+', 홈을 밟습니다!',a:''};
 }
 if(x[1]==='SB'&&x[24]?.trap&&x[24].error==='rundown'){
   const play=x[24],who=pcFielder(g,x[0],play.pos,k);
   return {c:'견제에 걸려 협살! '+(who||PC_POS[play.pos])+'의 송구가 빠집니다! '+pcName(g,x[2])+', '+play.base+'루에 살아 들어갑니다.',a:'',records:pcRecords(g,k)};
 }
 if(x[1]==='CS'&&x[24]?.trap){
   const play=x[24],tag=play.trap[play.trap.length-1],who=pcFielder(g,x[0],tag,k);
   const intro=x[5]==='PK'?'견제에 걸렸습니다!':'송구가 빨랐습니다!';
   return {c:intro+' '+pcName(g,x[2])+', '+(play.base-1)+'루와 '+play.base+'루 사이에서 협살! '+(who||PC_POS[tag])+'의 태그로 아웃입니다.',a:'',records:pcRecords(g,k)};
 }
 if(x[1]==='CS'&&!x[5]&&x[24]?.cover){
   const pos=x[24].cover,who=pcFielder(g,x[0],pos,k)||PC_POS[pos];
   return {c:'2루 송구! '+who+'의 태그가 빨랐습니다. '+pcName(g,x[2])+', 도루자!',a:'',records:pcRecords(g,k)};
 }
 if(x[1]==='SB'||x[1]==='CS'){const from=pcBefore(g,k).bases.indexOf(x[2]),base=from>=0?['2루','3루','홈'][from]:'다음 베이스',name=pcName(g,x[2]);if(x[5]&&runTag(x))return {c:x[5]==='PK'?`견제! ${name}, ${Math.max(1,from+1)}루에서 잡혔습니다!`:`${RUNK[x[5]]}! ${name}, ${base}까지 갑니다!`,a:'',records:pcRecords(g,k)};return {c:x[1]==='SB'?`${name}, 공보다 먼저 들어갑니다! ${base} 도루 성공!`:`아, 잡혔어요! ${name}, ${base}에서 도루자!`,a:'',records:pcRecords(g,k)};}
 if(typeof x[1]!=='number')return {c:raw.c,a:''};
 const name=pcName(g,x[1]),o=x[3],m=pcMoment(g,k),today=pcToday(g,k,x[1]),form=g.broadcast?.players?.[x[1]],hit=['1B','2B','3B','HR'].includes(o);let c='';
 switch(o){
  case 'HR':{const kind=m.runs===4?'만루 홈런':m.runs>1?m.runs+'점 홈런':'솔로 홈런';c=today.hr?`또 홈런을 쳤어요! ${today.hr===1?'멀티홈런':`오늘 ${today.hr+1}홈런`}, ${name}!`:pick('homer-result',[`${name}, 넘어갑니다! ${kind}!`,`아, 이게 뭔가요! ${name}의 ${kind}!`,`담장 밖으로! ${name}, ${kind}!`,`이 한 방에 구장이 들썩입니다! ${name}, ${kind}!`,`제대로 후렸어요! ${name}, ${kind}!`,`잡을 수 없는 곳으로! ${name}, ${kind}!`]);break;}
  case '2B':c=`${name}, ${hitShape(g,k,'2B').c}! 2루타!`+pick('double',['',' 한 방에 득점권입니다.',' 귀중한 장타예요.',' 외야를 흔들어 놓습니다.']);break; /* 무슨 타구인지 먼저(사용자 11-17: 라디오 중계처럼 정확하게). 화면 타구와 같은 hitShape */
  case '3B':c=`${name}, ${hitShape(g,k,'3B').c}! `+pick('triple',['2루를 돌아 3루까지! 3루타!','멈추지 않아요! 3루타!','달리고 또 달립니다! 3루타!']);break;
  case '1B':c=gamePA(x).bunt==='hit'||/내야 안타/.test(raw.c)?raw.c:`${name}, ${hitShape(g,k,'1B').c}!`+pick('single',['',' 살아 나갑니다.',' 공격을 이어 갑니다.',' 방망이가 답합니다.']);break;
  case 'HBP':c=m.loaded?`아, 몸에 맞았어요! ${name}, 밀어내기 사구!`:`아, 몸에 맞았습니다! ${name}, 사구로 1루에 나갑니다.`;break;
  case 'BB':c=x[18]?.ibb?`${name}, 자동 고의4구입니다. 볼넷으로 1루에 나갑니다!`:m.loaded?`${name}, 밀어내기 볼넷! ${storedPitchSequence(x)?.length===4?'공 네 개로 한 점!':'한 점을 거저 얻습니다!'}`:`${name}, 볼넷! 기다림 끝에 1루를 얻습니다.`;break;
  case 'K':{const q=storedPitchSequence(x)?.at(-1);c=q?`${name}, ${q.t}에 ${q.res==='루킹 삼진'?'루킹':'헛스윙'} 삼진!`:`${name}, 삼진! 마운드가 웃습니다!`;break;}
  case 'DP':c=`${raw.c.replace(/\s*$/,'')}${/이닝 종료|이닝이 끝/.test(raw.c)?'':x[4]===3?' 이닝이 끝납니다!':' 아웃 두 개가 한꺼번에 올라갑니다!'}`;break; /* 어느 수비수 정면, 어떤 경로의 병살인지(42_commentary, 화면과 같은 dpPats) */
  case 'SAC':c=`${name}, 짧게 댔습니다! 희생번트로 주자를 보냅니다.`;break;
  default:c=raw.c.replace('몸을 날려 잡고','잡아내고').replace('워닝 트랙에서','수비 위치에서');
 }
 const parts=live?[]:null,pb=pcPlayBeats(g,k,parts);
 {if(pb){c=pb+(o==='HR'&&today.hr?` ${today.hr===1?'멀티홈런':`오늘 ${today.hr+1}홈런`}!`:'');if(['OUT','DP'].includes(o)&&x[4]===3)c+=!m.runs&&m.risp?` ${tshort(m.top?g.home:g.away)}, 실점 위기를 넘깁니다!`:' 이닝 종료!';}} /* 12-07b 해설: beats from the recorded play (42_commentary pcPlayBeats); old records keep the lines above */
 const gap=form?.sinceHit??form?.hitless;
 if(hit&&!today.h&&g.broadcast?.regular&&gap>=3)c=`${gap+1}경기 만의 안타! `+c; /* 특별한 순간은 앞에 붙이고 타구 묘사는 남긴다 */
 if(hit&&m.runs&&m.pre.outs===2&&o!=='HR')c+=` 2아웃 적시타!`;
 if(hit){const before=pcPitchingRun(g,k-1,x[0]%2);if(before.outs>=18&&!before.hits)c=`아, 여기서 안타가 나옵니다! 노히트 행진을 멈추는 한 방! `+c;}
 if(m.runs&&o!=='HR'&&o!=='BB'&&o!=='HBP'&&o!=='OUT')c+=` ${m.runs}점!`;
 if(o!=='OUT'||x[9]||x[5].includes(x[1]))c+=pcScoreFinish(g,k);
 if(o!=='OUT'||x[9]||x[5].includes(x[1]))c+=pcRunFinish(x,id=>pcName(g,id),!!pb);
 const beats=[c.trim()];
 if(o==='HR'&&form?.power){const team=g.broadcast?.teams?.[m.top?'a':'h']||tshort(m.team);beats.push(`역시 ${team}의 거포입니다! ${name}의 한 방!`);}
 const call={c:c.trim(),a:'',beats,records:pcRecords(g,k)};
 if(parts?.length>1&&pb){
  const offset=c.indexOf(pb);
  if(offset>=0){
   const before=c.slice(0,offset).trim(),after=c.slice(offset+pb.length).trim();
   if(before){parts[0].t=before+' '+parts[0].t;call.lead=before;}
   if(after){
     if(m.runs&&parts.at(-1).play==='defense')parts.push({play:'attack',t:after});
     else parts.at(-1).t+=' '+after;
   }
   call.turns=parts.concat(beats.slice(1).map(t=>({play:'result',t})));
  }
 }
 return call;
}
function pcAtBatIntro(g,k){const x=g.pbp[k],m=pcMoment(g,k),name=pcName(g,x[1]),pick=(key,lines)=>pcVoice(g,k,key,lines,true);return {c:m.loaded?`${tshort(m.team)}, ${m.pre.outs}아웃 만루! ${name}의 타석입니다!`:m.risp?`${name}, 득점권 타석! 한 방이면 달라집니다!`:pick('at-bat',[`${name}, 타석에 섭니다. 승부를 보죠!`,`${pcName(g,x[2])} 대 ${name}! 이번에는 누가 웃을까요?`,`${name}, 배트를 고쳐 쥡니다!`,`${name}의 타석입니다. 공 하나에 집중합니다!`]),a:''};}
function pcPitchCall(g,k,q,index){if(/타격|번트/.test(q.res))return null;const name=pcName(g,g.pbp[k][1]),pick=(key,lines)=>{const first=pcVoice(g,k,'pitch:'+key,lines,true);return lines[(lines.indexOf(first)+index)%lines.length];};let c='';
 if(q.res==='몸에 맞는 공')c=`아, 몸에 맞았어요! ${name}, 사구입니다!`;
 else if(q.res==='파울')c=pick('foul',[`${name}, 커트! 승부가 길어집니다!`,`파울이에요! ${name}, 쉽게 물러서지 않아요!`,`또 파울! 이 타석, 끈질깁니다!`]);
 else if(q.res==='볼'||q.res==='볼넷')c=q.res==='볼넷'?`${name}, 볼넷! 1루로 나갑니다!`:q.b===2?`${q.t}, 볼! 이제 쓰리 볼입니다!`:pick('ball',[`${q.t}, 빠졌습니다! 볼!`,`지켜봅니다, ${q.t}! 볼입니다.`,`${q.t}, 존 밖! 타자가 참았어요!`]);
 else if(/삼진/.test(q.res))c=`${q.t}, ${q.res}! 이 승부는 투수의 것입니다!`;
 else c=/헛스윙/.test(q.res)?`${q.t}, 헛스윙!${q.s===1?' 두 스트라이크!':''}`:`${q.t}, 스트라이크!${q.s===1?' 이제 두 스트라이크입니다!':''}`;
 return {c,a:''};}
/* 감독 성향 한마디(사용자 11-17: 감독이 무슨 작전을 내리는 것 같다고). 공격 팀 감독의 작전 성향(small)이 뚜렷할 때만 */
function pcTac(g,k,kind){
 const side=g.pbp[k][0]%2?'h':'a',m=g.broadcast?.staff?.[side];
 if(!m?.name||!Number.isFinite(m.small))return '';
 const manager=m.name+' 감독';
 if(m.small>=65)return ' '+manager+(kind==='bunt'?'이 즐겨 쓰는 번트입니다.':'의 적극적인 주루 작전입니다.');
 if(m.small<=35&&kind==='run')return ' 평소 신중한 '+manager+'이 이번에는 승부를 겁니다.';
 return '';
}
function pcLiveCall(g,k,phase,ctx={}){const name=pcName(g,g.pbp[k][1]),top=g.pbp[k][0]%2===0,pick=(key,lines)=>pcVoice(g,k,'live:'+key,lines,true),fielder=ctx.fielder||'수비수';switch(phase){
 case 'drive':return {c:pick('drive',[
   `${tshort(top?g.away:g.home)}의 ${name}, 깊은 타구를 보냅니다!`,
   `${name}, 강한 타구를 보냅니다. 외야 깊숙이!`,
   `${name}, 제대로 받아쳤습니다! 담장 쪽으로 갑니다!`
 ]),a:''};
 case 'flight':return {c:ctx.arc?pick('air',[
   `${tshort(top?g.home:g.away)} 수비, ${fielder}의 머리 위로 높이 떴습니다!`,
   `${fielder}, 끝까지 타구를 보고 있습니다!`,
   `${fielder}, 낙구 지점으로 이동합니다!`
 ]):ctx.ground?`${fielder}, 땅볼을 잡으러 달려 나옵니다!`:`${fielder}, 낮게 뻗은 타구를 쫓습니다!`,a:''};
 case 'homer':return {c:ctx.landing||pick('homer-impact',[`갔습니다! ${name}, 담장 밖으로!`,`넘어갔어요! ${name}, 홈런입니다!`,`아, 이게 뭔가요! ${name}의 홈런!`]),a:''};
 case 'throw':return {c:ctx.relay?`${fielder}, ${ctx.receiver}에게 중계합니다!`:`${fielder}, ${ctx.receiver}에게 송구합니다!`,a:''};
 case 'steal':return {c:`뜁니다! ${ctx.runner}, ${ctx.base}를 노립니다!${pcTac(g,k,'run')}`,a:''};
case 'align':return {c:({ln:pick('al-ln',['1루수와 3루수가 라인 쪽으로 붙었습니다. 후반 리드, 2루타를 막겠다는 수비입니다.','코너 내야가 파울 라인을 지킵니다. 장타 하나도 주지 않겠다는 계산입니다.']),shallow:pick('al-sh',['외야가 앞으로 들어왔습니다. 2루 주자를 홈에서 잡겠다는 수비입니다.','끝내기 주자가 2루, 외야 전진 수비입니다. 머리 위로 넘어가면 끝입니다.']),in:pick('al-in',['3루 주자를 홈에서 막으려고 내야가 전진 수비를 합니다.','내야 전진 수비! 한 점도 안 주겠다는 수비 벤치의 선택입니다.']),bunt:pick('al-bunt',['번트를 대비해 1루수와 3루수가 앞으로 나옵니다.','1·3루수가 잔디 앞까지 들어왔습니다. 번트 경계입니다.'])+pcTac(g,k,'bunt'),dp:pick('al-dp',['병살을 노리고 유격수와 2루수가 2루 쪽으로 좁혀 섭니다.','키스톤 콤비가 간격을 좁혔습니다. 땅볼 하나면 병살입니다.']),hold:pick('al-hold',['1루수가 베이스에 붙어 주자를 묶어 둡니다.','1루수가 주자 옆에 붙었습니다. 리드를 짧게 만들려는 수비입니다.']),deep:pick('al-deep',['외야가 뒤로 물러났습니다. 장타만은 막겠다는 수비입니다.','앞서 있는 팀, 외야를 깊게 세웠습니다. 단타는 내줘도 장타는 안 된다는 뜻입니다.'])})[ctx.kind]||'',a:''};
case 'pickoff':return {c:pick('po',[`견제구! 발 빠른 ${ctx.runner}, 도루를 경계합니다.`,`투수가 1루로 돌아섭니다. ${ctx.runner}의 리드가 신경 쓰이는 모양입니다.`,`견제! ${ctx.runner}, 몸을 날려 귀루합니다.`])+pcTac(g,k,'run'),a:''};
case 'fakebunt':return {c:pick('fb',['번트 자세를 보였다가 뺍니다. 내야를 흔들어 보려는 벤치의 작전으로 보입니다.','타자가 번트 자세! 아, 빼는군요. 수비 반응을 떠보는 것 같습니다.'])+pcTac(g,k,'bunt'),a:''};
case 'hitrun':return {c:pick('hnr',['1루 주자가 투구와 함께 스타트! 벤치에서 히트 앤드 런 사인이 나온 것 같습니다.','주자 스타트! 히트 앤드 런 작전입니다. 타자는 무조건 맞혀야 합니다.'])+pcTac(g,k,'run'),a:''};
case 'assist':return {c:ctx.home?pick('as-h',[`총알 같은 홈 송구! ${ctx.fielder}, 홈에서 잡아냅니다!`,`강견 ${ctx.fielder}! 노바운드에 가까운 송구로 홈에서 아웃!`,`${ctx.fielder}의 레이저 송구! 홈 보살입니다!`]):pick('as-b',[`${ctx.fielder}, 정확한 송구로 주자를 잡아냅니다! 보살!`,`욕심낸 주자를 ${ctx.fielder}가 응징합니다!`]),a:''};
case 'leap':return {c:pick('leap',[`잡았습니다! ${ctx.fielder}, 몸을 날려 걷어냅니다!`,`엄청난 점프! ${ctx.fielder}의 호수비!`,`빠지는 줄 알았어요! ${ctx.fielder}, 한 발 더 뛰어올라 잡아냅니다!`]),a:''};
 case 'bench-start':return {c:'잠깐, 벤치가 움직입니다! 분위기가 뜨거워져요!',a:''};
 case 'bench-talk':return {c:'말려야 합니다! 동료들이 사이를 막아섭니다!',a:''};
 case 'bench-back':return {c:'됐어요! 각자의 자리로, 다시 야구로 승부합니다!',a:''};
 default:return {c:ctx.text||'',a:''};}}
function cSpeak(g,k,phase,ctx={},cls=''){
 const side=['flight','throw','assist','leap','align','pickoff'].includes(phase)?'defense':phase.startsWith('bench-')?'neutral':'attack';
 cCap(pcLiveCall(g,k,phase,ctx).c,cls,side);
}
/* Long calls become sequential single lines, including on phones.
   어절을 가르지 않는다: 한 글자 관형어('한 방!', '첫 안타')는 뒤 어절과, 끝의 짧은 감탄('방!')은 앞 어절과 묶는다(사용자 11-14 '~한 / 방!').
   쉼표·느낌표 뒤가 줄 중간쯤이면 거기서 나눠 구절 단위로 읽히게 한다 */
function pcCaptionParts(text,limit){const words=String(text).split(/\s+/).filter(Boolean),bare=w=>w.replace(/[^\p{L}\p{N}]/gu,''),units=[];
 for(let i=0;i<words.length;i++){let u=words[i];while(i+1<words.length&&bare(u.split(' ').pop()).length===1&&!/[,.!?…]$/.test(u)&&u.length+words[i+1].length+1<=limit)u+=' '+words[++i];units.push(u);}
 if(units.length>1){const last=units[units.length-1];if(bare(last).length<=2&&units[units.length-2].length+last.length+1<=limit)units.splice(-2,2,units[units.length-2]+' '+last);}
 const out=[];let line='';for(let k=0;k<units.length;k++){let word=units[k];if(line.length+word.length+1>limit&&line){out.push(line);line='';}while(word.length>limit){if(line){out.push(line);line='';}out.push(word.slice(0,limit));word=word.slice(limit);}line+=(line?' ':'')+word;
  const rest=units.slice(k+1).join(' ');if(rest&&/[,!?…]$/.test(word)&&line.length>=limit*.45&&line.length+rest.length+1>limit&&bare(rest).length>2){out.push(line);line='';}}
 if(line)out.push(line);return out;}
// Keep full detail for the radio log. The camera and live captions have
// already called each throw on these plays. Follow the tag with the outcome.
function pcFieldWrap(g,k,call,scene3d){
 const x=g.pbp[k],p=x[24];
 if(!p?.relay?.trap&&!(scene3d&&p?.triple))return call;
 const m=pcMoment(g,k),turns=[],def=tshort(m.top?g.home:g.away);
 if(call.lead)turns.push({play:'attack',t:call.lead});
 if(m.runs){
   const run=m.runs===1&&m.pre.bases[2]?pcName(g,m.pre.bases[2])+', 그사이 홈인!':m.runs+'점 들어왔습니다!';
   turns.push({play:'attack',t:run+pcScoreFinish(g,k)});
 }
 if(p.triple)turns.push({play:'defense',t:def+', 무사 '+(m.loaded?'만루':'1·2루')+' 위기를 넘깁니다!'});
 else if(!m.walkoff){
   const t=PC_POS[p.pos]+'의 보살입니다!'+(x[4]===3?' 이닝 종료!':'');
   turns.push({play:'defense',t});
 }
 return {turns,records:call.records};
}
async function cResultCall(call,cls=''){
 const limit=castCallLimit();
 const turns=call.turns||(call.beats||[call.c]).map(t=>({t,play:'result'}));
 for(const turn of turns)for(const line of pcCaptionParts(turn.t,limit)){cCap(line,cls,turn.play);await cSleep(Math.max(1400,cSpd()*900,Math.min(2600,line.length*65)));}
 for(const record of call.records||[]){
   const card=record.stat&&castRecordSlate(record);
   try{
     for(const line of pcCaptionParts(record.text,limit)){
       cCap(line,'record '+(record.kind==='challenge'?'challenge':''),record.tid!=null?{tid:record.tid}:record.kind==='strikeouts'?'defense':'result');
       await cSleep(2200*cSpd());
     }
   }finally{card?.remove();}
 }
}
if(typeof A!=="undefined")Object.assign(A,{ castCam(){ const v=camPref()==='fixed'?'move':'fixed'; try{ localStorage.setItem('fo_cam',v); }catch(e){} cCamApply(); const b=document.getElementById('cs-cam'); if(b){ b.textContent=v==='fixed'?'화면 고정':'화면 움직임'; b.setAttribute('aria-pressed',v==='fixed'); } } }); /* 중계 카메라 고정·움직임 전환 */
/* Pre-pitch notes use only numbers captured at first pitch and the rows
   strictly before k. No current player card, final box totals or next play. */
function pcMeetings(g,k){
 const x=g.pbp[k];if(typeof x?.[1]!=='number')return null;
 const prior=g.broadcast?.players?.[x[1]]?.vs?.[x[2]];
 const saved=Array.isArray(prior)&&prior.length===6&&prior.every(Number.isFinite)&&prior[0]>0;
 let [pa,ab,h,hr,walk,so]=saved?prior:[0,0,0,0,0,0];
 const regular=!!g.broadcast?.regular,includeToday=!saved||regular;
 let today=0;
 for(let i=0;i<k;i++){
  const t=g.pbp[i];if(t[1]!==x[1]||t[2]!==x[2])continue;
  today++;
  if(!includeToday)continue;
  pa++;if(!['BB','HBP','SAC'].includes(t[3])&&!t[13])ab++;
  if(['1B','2B','3B','HR'].includes(t[3]))h++;
  if(t[3]==='HR')hr++;
  if(t[3]==='BB'||t[3]==='HBP')walk++;
  if(t[3]==='K')so++;
 }
 if(!pa)return null;
 const scope=saved?(regular?'올 시즌':'정규시즌'):'오늘';
 const record=ab?ab+'타수 '+h+'안타':pa+'타석 '+walk+'사사구';
 const line=record+(hr?', 홈런 '+hr+'개':so>=2?', 삼진 '+so+'개':'');
 return {scope,pa,ab,h,hr,so,walk,record,line,today,saved};
}
function pcAppearance(g,k){
 const x=g.pbp[k];if(!g.broadcast?.regular||typeof x?.[1]!=='number')return [];
 const notes=[];
 for(const pitcher of [false,true]){
  const id=x[pitcher?2:1],facts=g.broadcast.players?.[id];
  if(!facts||g.pbp.slice(0,k).some(r=>typeof r[1]==='number'&&r[pitcher?2:1]===id))continue;
  const career=facts.career?.g,season=facts.pre?.g;
  const total=Number.isInteger(career)&&career>=99&&(career+1)%100===0;
  if(!total&&season!==99)continue;
  const mark=total?'통산 '+(career+1):'올 시즌 100';
  notes.push({text:pcName(g,id)+', 오늘이 '+mark+'경기째 출장입니다.',pitcher,id,
    tid:!!(x[0]%2)===pitcher?g.away:g.home,kind:'appearance',stat:{id,key:'g',career:total,n:total?career+1:season+1}});
 }
 return notes;
}
function pcChase(g,k){
 const x=g.pbp[k];if(!g.broadcast?.regular||typeof x?.[1]!=='number')return null;
 for(const [key,pitcher,step,label] of [['h',false,500,'안타'],['hr',false,100,'홈런'],['so',true,500,'탈삼진']]){
  const id=x[pitcher?2:1],base=g.broadcast.players?.[id];
  if(!Number.isInteger(base?.career?.[key]))continue;
  const n=pcKnownTotals(g,k,id,key,pitcher).career+1;
  if(n<step||n%step)continue;
  return {text:pcName(g,id)+', 통산 '+n+label+'까지 하나 남았습니다.',pitcher,
    tid:!!(x[0]%2)===pitcher?g.away:g.home,kind:'chase'};
 }
 return null;
}
function pcMatchIntro(g,k){
 const x=g.pbp[k];if(typeof x?.[1]!=='number')return null;
 const chase=pcChase(g,k);
 if(chase)return chase;
 const duel=pcMeetings(g,k);if(!duel)return null;
 const start=duel.saved&&duel.today===0;
 if(!start&&duel.today!==1&&duel.today!==3)return null;
 const bat=pcName(g,x[1]),arm=pcName(g,x[2]);
 return {kind:'duel',tid:x[0]%2?g.home:g.away,text:bat+', '+duel.scope+' '+arm+' 상대 '+duel.line+'입니다.'};
}
