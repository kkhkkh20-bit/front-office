/* Match-day facts only. Never query today's manager settings or current
   player totals while reshowing an earlier game. */
const CAST_DEF_POS=['1B','2B','SS','3B','LF','CF','RF'];
function castRecordedField(row,neutral=null){
  const data=row?.[23]||neutral;
  if(!Array.isArray(data)||data.length!==15||typeof data[0]!=='string'||
     data.slice(1).some(n=>!Number.isFinite(n)||Math.abs(n)>17000))return null;
  const xy={};
  for(let i=0;i<CAST_DEF_POS.length;i++)xy[CAST_DEF_POS[i]]=[-data[i*2+1]/100,data[i*2+2]/100];
  return {xy,key:data[0]};
}
function castAlignmentNote(g,k){
  const row=g.pbp[k];
  if(typeof row?.[1]!=='number')return null;
  const manual=typeof ulcShiftAt==='function'?ulcShiftAt(g,k):0;
  const recorded=castRecordedField(row);
  // The legacy row contains a subset of the axes. Older games without it
  // have estimated defensive poses, not evidence of a tactical decision.
  const legacy={in:'id=in',dp:'id=dp',ln:'sp=line',deep:'od=deep',shallow:'od=in'};
  const key=recorded?.key??(typeof row[21]==='string'?row[21].split('+').map(t=>legacy[t]).filter(Boolean).join(','):'');
  if(!manual&&!key&&!recorded)return null;
  const axes=Object.fromEntries(key.split(',').filter(Boolean).map(part=>part.split('=')));
  if(manual)axes.ia=manual>0?'left':'right';
  const bat=pcName(g,row[1]),tid=row[0]%2?g.away:g.home;
  const infield={
    left:'내야 시프트, 1·2루 사이를 좁힙니다.',
    right:'내야 시프트, 3루와 유격수 쪽에 무게를 둡니다.',
    partial:'내야에 부분 시프트를 겁니다.',
    five:'중견수까지 들어왔어요. 내야수가 다섯 명입니다.'
  };
  const depth={
    in:'내야 전진 수비입니다. 홈 승부를 준비합니다.',
    corners:'1루수와 3루수가 앞으로 들어옵니다.',
    dp:'유격수와 2루수가 병살 대형을 잡습니다.',
    back:'내야수들이 평소보다 깊게 섭니다.'
  };
  const special={
    line:'양쪽 파울 라인을 지키는 수비입니다.',
    bunt:'번트에 대비해 1루수와 3루수가 전진합니다.',
    hold:axes.sp==='hold'&&pcBefore(g,k).bases?.[0]?'1루수가 베이스에 붙어 주자를 견제합니다.':'1루수가 베이스 쪽으로 붙습니다.'
  };
  const away=axes.oa==='left'?'좌익수 쪽':axes.oa==='right'?'우익수 쪽':'';
  const outfield=away?'외야 전체가 '+away+'으로 이동합니다.':axes.od==='deep'?
    '외야는 장타에 대비해 뒤로 물러섭니다.':axes.od==='in'?'외야수들이 앞쪽으로 당겨 섭니다.':'';
  const cover=axes.cover==='2B'?'2루수':axes.cover==='SS'?'유격수':'';
  const text=(cover&&cover+'가 2루 커버에 들어갑니다.')||infield[axes.ia]||special[axes.sp]||depth[axes.id]||outfield||
    (recorded&&!recorded.key?'야수들이 개별 수비 위치를 조정합니다.':'');
  const tags=[
    {left:'좌타 시프트',right:'우타 시프트',partial:'부분 시프트',five:'5인 내야'}[axes.ia],
    {in:'내야 전진',corners:'코너 전진',dp:'병살 대형',back:'내야 후진'}[axes.id],
    {bunt:'번트 수비',hold:'견제 강화',line:'라인 수비'}[axes.sp],
    {deep:'외야 후진',in:'외야 전진'}[axes.od],away&&'외야 '+away,cover&&cover+' 커버'
  ].filter(Boolean);
  if(!text)return null;
  return {tid,text,bat,key:key+'|'+manual,tag:tags.join(' · ')||'개별 수비 위치',major:!!(axes.ia||axes.sp||axes.oa||axes.id==='in')};
}
function castFieldChange(g,k){
  const note=castAlignmentNote(g,k);
  if(!note)return null;
  for(let j=k-1;j>=0;j--){
    const prev=g.pbp[j];if(prev[0]!==g.pbp[k][0])break;
    if(typeof prev[1]!=='number')continue;
    if(castAlignmentNote(g,j)?.key===note.key)return null;
    break;
  }
  return note;
}
function castOpponentLine(g){
  const q=g.broadcast?.pregame?.h2h;
  if(!q||![q.w,q.l,q.t].every(v=>Number.isInteger(v)&&v>=0))return '';
  if(!q.w&&!q.l&&!q.t)return g.broadcast?.regular?'올 시즌 첫 맞대결':'';
  const home=G.user===g.home,tid=home?g.home:g.away;
  return (g.broadcast.regular?'시즌':'정규시즌')+' 상대 전적 · '+tshort(tid)+' '+
     (home?q.l:q.w)+'승 '+(home?q.w:q.l)+'패'+(q.t?' '+q.t+'무':'');
}
async function castBeforePitch(g,k,b){
  const c=UI.cast,x=g.pbp[k],resume=c.pitch?.k===k&&c.pitch.shown;
  const specials=pcAppearance(g,k),match=pcMatchIntro(g,k),m=castMatchup(g,k,b);
  const intro=castSetupCall(g,k,b);
  if(!resume){
    for(const n of specials){
      const card=castRecordSlate(n);
      try{cCap(n.text,'record',{tid:n.tid});await cSleep(Math.max(2000,1450*cSpd()));}
      finally{card?.remove();}
    }
    if(match&&(match.kind==='chase'||(c.mode==='all'||!c.recap&&match.kind==='duel'&&pcMeetings(g,k).saved))){
      cCap(match.text,match.kind==='chase'?'record challenge':'',{tid:match.tid});
      await cSleep(Math.max(match.kind==='chase'?1900:1550,cSpd()*1200));
    }
  }
  if(!specials.length&&!match||m.sub||m.inherited||resume||!c.liveLine||c.liveLine.k!==k){
    cCap(intro||pcAtBatIntro(g,k).c,'',m.inherited&&!m.sub?'defense':'attack');
    if(!resume&&(m.sub||m.inherited))await cSleep(Math.max(1400,1050*cSpd()));
  }
}
async function castDefensiveCall(g,k){
  const c=UI.cast,x=g.pbp[k];
  if(c.pitch?.k===k&&c.pitch.shown||x[18]?.ibb)return;
  const note=castFieldChange(g,k);
  if(!note)return;
  if(!note.major&&(c.mode==='key'||c.mode!=='all'&&!cInSeg(g,k)||pcH(g,k,'alsay')>=.55)){
    cLogAdd(note.text,'',note.tid);
    return;
  }
  const token=CT.tok;
  cCap(note.text,'',{tid:note.tid});
  const ms=Math.max(note.major?1900:1480,cSpd()*1100);
  const show=note.major&&c3DActive()&&typeof Match3D.defenseView==='function'&&
    camPref()!=='fixed'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&
    Match3D.defenseView({},ms/cSpd());
  try{await cSleep(ms);}finally{if(show&&token===CT.tok)Match3D.endDefenseView();}
}
function castBuntCall(g,k){
  const x=g.pbp[k];
  const text=x[18]?.sq?'3루 주자가 뜁니다. 스퀴즈 번트!':pcName(g,x[1])+', 번트 자세로 바꿉니다!';
  cCap(text,'','attack');
}
function castRecordSlate(note){
  const el=document.getElementById('cs-stage'),c=UI.cast;
  if(!el||!note.stat||!c)return;
  const {id,key,n,career}=note.stat,g=G.games[c.g],tid=note.tid;
  const label={h:'안타',hr:'홈런',so:'탈삼진',g:'경기 출장'}[key];
  if(!label||tid==null)return;
  const card=document.createElement('div');card.id='cs-record';
  card.setAttribute('aria-hidden','true'); // the text call has an aria-live region
  card.style.cssText=castClubStyle(tid);
  card.innerHTML=`<div>${castBadge(tid,46)}</div>
    <span><small>${esc(tshort(tid))} · ${career?'개인 통산':'시즌 기록'}</small><b>${esc(pcName(g,id))}</b></span>
    <strong>${n.toLocaleString('ko-KR')}<i>${label}</i></strong>`;
  el.appendChild(card);
  const pitcher=key==='so';
  if(key!=='g'&&career&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&
     c3DActive()&&camPref()!=='fixed'&&!c3DPartyKind(g,c.k)){
    const who=(pitcher?'d':'o')+id,x=g.pbp[c.k];
    if(pitcher||x[5]?.includes(id)){
      Match3D.reactToPlay?.(who,pitcher?'pitcher_fist_pump':'runner_dugout_salute',pitcher?CHM:CDUG[x[0]%2?'h':'a']);
      Match3D.hero?.(who,2400,true);
    }
    Match3D.cheer?.(.91,tid===g.home,'record');
  }
  return card;
}
