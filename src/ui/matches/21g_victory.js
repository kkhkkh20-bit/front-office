// The decisive game is a fact of the saved series. In particular, never
// infer a title from having won the most recent game in a live series.
function castTitleSeries(g){
  if(!g||g.hs===g.as||!/한국시리즈/.test(g.kind||''))return null;
  const y=g.season??dobj(g.day).y;
  const winner=g.hs>g.as?g.home:g.away,loser=winner===g.home?g.away:g.home;
  const record=G.history?.find(h=>h.y===y)??(G.last?.y===y?G.last:null);
  const series=(G.ps?.y??G.year)===y&&G.ps?.champ!=null?G.ps:record?.ps;
  const ks=series?.res?.ks||series?.ks;
  const champion=series?.champ??ks?.[0]??record?.champ;
  const runner=series?.runner??ks?.[1]??record?.runner;
  if(champion!==winner||runner!=null&&runner!==loser)return null;
  const day=series?.resD?.ks??series?.days?.ks?.d?.at(-1);
  if(day!=null){
    if(day!==g.day)return null;
  }else{
    // Legacy archives may lack a deciding day. Require the full winning
    // tally so a truncated archive cannot crown the winner in Game 1.
    const games=(G.games||[]).filter(q=>/한국시리즈/.test(q.kind||'')&&(q.season??dobj(q.day).y)===y);
    if(games.some(q=>q.day>g.day))return null;
    const wins=games.filter(q=>q.hs!==q.as&&(q.hs>q.as?q.home:q.away)===winner);
    if(wins.length!==(ks?.[2]??4))return null;
  }
  const score=Number.isInteger(ks?.[2])&&Number.isInteger(ks?.[3])?`${ks[2]}승 ${ks[3]}패`:'';
  return {winner,loser,y,score};
}
function c3DPartyKind(g,k){
  const x=g.pbp?.[k];
  if(!x||k!==g.pbp.length-1||g.hs===g.as)return null;
  if(castTitleSeries(g))return 'title';
  return g.hs>g.as&&x[0]%2===1&&(x[1]==='SB'?pbpRunnerScore(x):x[6]>0)?'walkoff':null;
}
function castTitleSquad(g,title){
  const {winner,y}=title,box=g.box[winner===g.home?'h':'a'];
  const used=[...box.bat,...box.pit];
  const idOf=p=>p.id;
  const players=Object.values(G.players||{}).filter(p=>p?.team===winner&&p.e1&&!p.prospect);
  const members=G.champEvents?.[winner+':'+y]?.ringMembers;
  const known=new Set(members||[]);
  const active=players.filter(p=>members?known.has(p.id):y===G.year);
  const side=g.pbp.at(-1)?.[0]%2?g.home:g.away;
  const last=g.pbp.at(-1),finisher=side===winner&&typeof last?.[1]==='number'?last[1]:box.pit.at(-1)?.id;
  const list=new Set([finisher,...used.map(idOf),...active.map(idOf)]);
  const u=cUni(g,winner),targets=[];
  for(const id of list){
    if(id==null)continue;
    const p=G.players[id]||G.arch?.[id]||{},row=used.find(q=>q.id===id);
    const name=row?.n||p.name;
    if(!name)continue;
    const back=p.foreign?String(name).trim().split(/\s+/).pop():name;
    targets.push({id,k:'champ-'+id,cls:'df',name,back,club:tnick(winner),code:G.teams[winner]?.code,
      no:p.team===winner?jno(p):null,position:'',u,celebrant:true,...cAppearance(p.id?p:null)});
    if(targets.length>=Math.max(ENTRY_BASE+1,used.length))break;
  }
  return targets;
}
function castVictoryClear(){
  const stage=document.getElementById('cs-stage');
  if(!stage?.dataset.victory)return;
  delete stage.dataset.victory;
  stage.querySelector('.cs-victory')?.remove();
  const play=document.getElementById('cs-play');
  if(play)play.textContent=UI.cast?.play?'일시정지':'재생';
}
async function castVictory(g){
  const title=castTitleSeries(g),stage=document.getElementById('cs-stage');
  if(!title||!stage)return;
  const {winner,y,score}=title,home=winner===g.home,club=castClub(winner);
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets=castTitleSquad(g,title);
  const live=c3DActive()&&Match3D.champions?.(targets,{...club,y,home,still,tid:winner});
  const bar=document.createElement('aside');
  bar.className='cs-victory';bar.style.cssText=castClubStyle(winner);bar.setAttribute('role','status');
  bar.innerHTML=`<div class="cs-victor">${castBadge(winner,96)}<div><b>${esc(tname(winner))} 우승</b><small>${y} 한국시리즈${score?'　·　'+score:''}</small></div></div>`;
  castClearTurn();cScoreClear();mdShowContact(null);cFx('');cBallHide();
  stage.append(bar);
  const play=document.getElementById('cs-play');if(play){play.textContent='결과 보기';play.dataset.playing='false';}
  const captions={
    rush:`${tname(winner)}, ${y}년 한국시리즈 우승! 선수들이 마운드로 달려갑니다.`,
    embrace:'마운드에 모인 선수들이 두 팔을 들어 환호합니다.',
    lap:`우승 트로피를 들고 관중석을 따라 달리는 ${tname(winner)} 선수들입니다.`,
    salute:`${tname(winner)} 선수단이 끝까지 함께한 팬들에게 인사합니다.`,
    card:`${y}년 한국시리즈, ${tname(winner)}의 우승입니다!`
  };
  const sequence=!live?[['card',3800]]:still?[['salute',3900]]:
    [['rush',5200],['embrace',3200],['lap',6700],['salute',3600]];
  for(const [phase,ms] of sequence){
    stage.dataset.victory=phase;
    cCap(captions[phase],'good',{tid:winner});
    if(live){
      Match3D.victoryPhase(phase,ms/cSpd());
      Match3D.cheer(1,home,'homer');
    }
    if(phase!=='embrace')sfx('cheer_big',phase==='salute'?.88:.68,1,home);
    if(phase==='lap')sndSection(winner,home,true);
    if(phase==='salute'||phase==='card')sfx('homer',.54);
    await cSleep(ms);
  }
  castVictoryClear();cCap('');
}
