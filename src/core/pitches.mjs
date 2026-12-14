/* 타석 확률 모형이 정한 결과에 맞춰 투구 사건을 구성한다.
   위치는 시뮬레이션 좌표(포수 시점), 실제 경기 추적 자료가 아니다.
   난수원을 주입하므로 화면 조회가 경기 난수를 소비하지 않는다.
   engine audit 11-30: 예전에는 가능한 (볼, 스트라이크, 파울) 조합 가운데 하나를 고르게 골라 풀카운트 3%·3-0 13%·0-2 36%로 어색했다.
   이제 카운트마다 다른 비율(3-0은 스트라이크를 넣고, 0-2·1-2는 유인구, 2스트라이크 뒤 파울이 늘어남)로 한 공씩 고르되,
   정해진 길이(n)와 결과(볼넷은 3볼에서, 삼진은 2스트라이크에서 끝)를 지킬 수 있는 공만 고른다. 구종도 투수의 좋은 공과 카운트(불리하면 직구, 2스트라이크면 변화구)에 따라 */
const FBK=/직구|투심|커터|싱커/;
function pitchW(b,s){ const two=s===2, behind=b>s, ahead=s>b;
  return {ball:b===3?.30:two&&b<2?.46:behind?.33:b===0&&s===0?.40:.36, called:b===3&&s<2?.36:b===3?.16:two?.05:behind?.22:s===0&&b===0?.20:.15, swing:two?.14:.10, foul:two?.32:.17}; }
function pickPitch(pitches,b,s,first,random){ const two=s===2, behind=b>s, ahead=s>b;
  const w=pitches.map(p=>{ const v=Math.max(.15,(p.value??50)/50), fb=FBK.test(p.name); return Math.pow(v,1.6)*(fb?(behind||b===3?1.7:first?1.3:two?.75:1):(two?1.5:ahead?1.2:behind?.55:1)); });
  let t=random()*w.reduce((a,x)=>a+x,0); for(let i=0;i<w.length;i++){ t-=w[i]; if(t<=0)return pitches[i]; } return pitches[pitches.length-1]; }
export function buildPitchSequence({outcome,target=4,profile},random){
  const pitches=profile.pitches.filter(p=>p.active!==false);
  const off={'직구':0,'투심':-3,'커터':-5,'슬라이더':-12,'스위퍼':-14,'체인지업':-15,'포크':-13,'커브':-22,'싱커':-2,'스플리터':-10,'너클커브':-20,'너클볼':-28};
  const n=Math.max(outcome==='BB'?4:outcome==='K'?3:1,Math.round(target));
  const BB=outcome==='BB', K=outcome==='K';
  /* 남은 공(rem, 마지막 결정구 제외)으로 결과에 닿을 수 있는지: 볼넷은 3볼, 삼진은 2스트라이크까지 필요하고 나머지 공은 파울로 채운다 */
  const ok=(b,s,rem)=>BB?(3-b)<=rem:K?(2-s)<=rem:true;
  let b=0,s=0; const calls=[];
  for(let i=0;i<n-1;i++){ const rem=n-1-i-1, W=pitchW(b,s), opt=[];
    const kB=K?1.4:1, bB=BB?1.3:1; /* 삼진 타석은 초반 스트라이크, 볼넷 타석은 초반 볼이 많다(초구 스트라이크 뒤 삼진이 늘어나는 실제 경향) */
    if(b<3&&ok(b+1,s,rem))opt.push(['볼',W.ball*bB]);
    if(s<2&&ok(b,s+1,rem)){ opt.push(['스트라이크',W.called*kB]); opt.push(['헛스윙',W.swing*kB]); }
    if(ok(b,Math.min(2,s+1),rem))opt.push(['파울',W.foul]);
    let t=random()*opt.reduce((a,x)=>a+x[1],0), pick=opt[opt.length-1][0]; for(const [r,w] of opt){ t-=w; if(t<=0){ pick=r; break; } }
    calls.push(pick); if(pick==='볼')b++; else if(pick==='파울')s=Math.min(2,s+1); else s++; }
  calls.push(BB?'볼넷':K?(random()<.28?'루킹 삼진':'헛스윙 삼진'):outcome==='HBP'?'몸에 맞는 공':outcome==='SAC'?'번트':'타격');
  b=0;s=0;
  return calls.map((res,i)=>{
    const pitch=i===calls.length-1&&K&&random()<.5?[...pitches].sort((a,c)=>c.value-a.value)[0]:pickPitch(pitches,b,s,i===0,random);
    const t=pitch.name,v=Math.min(profile.max,Math.round(profile.velo+(off[t]??-10)+(random()-.5)*4));
    const location=pitchLocation(res,random);
    if(res==='몸에 맞는 공'){location.x=profile.batterHand==='좌'?2.699:-1.699;location.y=.268;}
    const q={t,v,...location,res,b,s};
    const after=pitchCountAfter(q);b=after.b;s=after.s;return q;
  });
}
/* Old plate appearances kept outcomes, not pitch measurements. Reconstruct only
   a deterministic count/location sequence; never invent a measured velocity. */
export function buildLegacyPitchSequence({outcome,batterHand},random){
  const target=Math.max(outcome==='BB'?4:outcome==='K'?3:1,2+Math.floor(random()*5));
  const profile={pitches:[{name:'구종 미기록',value:0}],velo:0,max:0,batterHand};
  return buildPitchSequence({outcome,target,profile},random).map(q=>({...q,v:null,legacy:true}));
}
export function pitchCountAfter(q){
  let {b,s}=q;
  if(q.res==='볼'||q.res==='볼넷')b++;
  else if(q.res==='파울')s=Math.min(2,s+1);
  else if(/스트라이크|헛스윙|삼진/.test(q.res))s++;
  return {b,s};
}
export function pitchInZone(q){return q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1;}
export function pitchLocation(res,random){
  let x=.04+random()*.92,y=.04+random()*.92;
  const ball=res==='볼'||res==='볼넷',chase=/헛스윙|파울/.test(res)&&random()<.4;
  if(ball||chase){const side=Math.floor(random()*4),edge=-.08-random()*.16;if(side===0)x=edge;else if(side===1)x=1-edge;else if(side===2)y=edge;else y=1-edge;}
  return {x:+x.toFixed(3),y:+y.toFixed(3)};
}
