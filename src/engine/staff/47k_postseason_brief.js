/* Each of our playoff games gets its own important report before and
   after play, including a clincher. The final review also carries round
   totals. Use the series state at keepGame, before psFinishSeries advances
   the bracket. Ordinary tiebreaks are not part of the playoff override. */
function gpFallRound(x){
  return !!x?.round&&!['tie','tb'].includes(x.round);
}
function gpFallStatus(x,after){
  const s=G.ps?.cur;
  if(!gpFallRound(x)||!s?.need||s.round!==x.round||x.tid!==G.user||
      ![s.hi,s.lo].includes(G.user)||![s.hi,s.lo].includes(x.op))return null;
  const high=s.hi===G.user, w=high?s.wh:s.wl, l=high?s.wl:s.wh, draws=Math.max(0,s.gi-w-l);
  const left=s.need[high?0:1]-w, other=s.need[high?1:0]-l;
  const winner=psSeriesWinner(s), no=s.gi+(after?0:1);
  const round=s.round, label=(ROUNDK[round]||'가을야구')+' '+no+'차전';
  const standing=`${w}승 ${l}패${draws?' '+draws+'무':''}`;
  const target=round==='ks'?'우승':'진출';
  let focus='';
  if(winner)focus=winner[0]===G.user?(target==='우승'?'우승 확정':'다음 라운드 진출'):'시즌 종료';
  else if((round==='wc'||PS_CS[round])&&s.days.length-s.gi===s.need[1]-s.wl)
    focus=high?'승리 또는 무승부로 진출':'무승부도 탈락 · 승리 필수';
  else if(left===1&&other===1)focus=`${target}까지 1승 · 지면 탈락`;
  else if(other===1)focus='지면 탈락 · 남은 승수 '+left+'승';
  else if(left===1)focus=target+'까지 1승';
  else focus=target+'까지 '+left+'승';
  return {round,no,label,standing,focus,year:G.year,...(winner&&(winner[0]!==G.user||round==='ks')?{finished:true}:{})};
}
function gpFallPrepared(x,series,game,D){
  const fall=gpFallStatus(x,false);
  if(!fall)return null;
  const id=x.ids.at(-1), last=id!=null?G.games.find(g=>g.gid===id):null;
  const m=last?.gpReview?.facts?.m;
  const rows=[];
  if(m){
    const result=gpSeriesGame(last,x);
    rows.push(['직전 경기',`${result.title} · 도루 ${m.sb}/${m.st} 성공 · 불펜 ${m.penPc}구 ${m.penR}실점`]);
  }
  const memo={v:{}}, ready=p=>gpBullpenStatus(p,game.d,game.post,memo);
  const closer=G.players[D.pen.cl], setup=D.pen.su.map(i=>G.players[i]).filter(Boolean);
  const options=setup.filter(p=>ready(p)==='가능');
  rows.push(['우리 불펜',[(closer?'마무리 '+closer.name+' · '+ready(closer):'마무리 미정'),
    '연투 없는 필승조 '+options.length+'/'+setup.length+'명'+(options.length?' · '+options.map(p=>p.name).join('·'):'')].join(' / ')]);
  if(fall.no>1&&x.ids.length){
    /* Later mail focuses on this game. The open meeting can always
       refresh the rest of the rotation, team report and batting orders. */
    series.starts=series.starts.slice(0,1);
    series.team=series.team.filter(([key])=>key==='상대 불펜');
    series.single=true;
  }
  series.team.unshift(...rows);
  return fall;
}
function gpFallReview(rec,x,roundup){
  const playoff=gpFallStatus(x,true), game=gpSeriesGame(rec,x);
  if(!playoff)return gpReviewSingle(rec,game.change);
  playoff.starter=game.starter;
  if(roundup){
    /* An existing save may start tracking in the middle of a round.
       Use the official record, label the coverage of measured tactics. */
    const firstNo=playoff.no-roundup.earlier.length;
    roundup.keyStats[0][1]=playoff.standing;
    if(firstNo>1){
      roundup.firstNo=firstNo;
      roundup.head=`전술 집계 ${firstNo}차전부터 · `+roundup.head;
    }
  }
  return gpReviewSingle(rec,game.change,{playoff,...(roundup?{roundup}:{})});
}
