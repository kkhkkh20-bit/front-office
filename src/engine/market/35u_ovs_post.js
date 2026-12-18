/* Shared ranking for the table, championship qualification and the archive.
   Teams can have different game counts. Ties do not count in
   winning percentage. The tied group is fixed before comparing head-to-head. */
const ovgmGP=(gm,i=0)=>gm.W[i]+gm.Lo[i]+(gm.T?.[i]||0);
function ovgmOrder(lg,w,t,gp,hh,rs,ra){
  const ids=ovgmSeq(w.length),pct=w.map((v,c)=>v/Math.max(1,(Array.isArray(gp)?gp[c]:gp)-(t?.[c]||0)));
  const mark=ids.map(c=>{
    let head=0,division=0;
    if(hh)for(const k of ids){
      const diff=hh[c][k]-hh[k][c];
      if(pct[c]===pct[k])head+=diff;
      if(OVL_C[lg][c][2]===OVL_C[lg][k][2])division+=diff;
    }
    return {head,division,diff:(rs?.[c]||0)-(ra?.[c]||0)};
  });
  return ids.sort((a,b)=>pct[b]-pct[a]||mark[b].head-mark[a].head||mark[b].division-mark[a].division||
    mark[b].diff-mark[a].diff||hn('ovo',a)-hn('ovo',b)||a-b);
}
// Date-indexed seasons rank tied teams within the relevant competition.
// Japan separates the Central and Pacific tiebreak orders. The US checks
// head-to-head, division, league and the most recent league games.
function ovgmDatedRank(lg,gm,ids,y=G.year){
  const jp=lg==='NPB',division=c=>OVL_C[lg][c][2],side=c=>jp?division(c):Math.floor(division(c)/3);
  const rate=(w,l)=>w/Math.max(1,w+l);
  const pct=gm.W.map((w,c)=>rate(w,gm.Lo[c])),ratio=(c,other)=>{
    let w=0,l=0;
    for(let k=0;k<gm.W.length;k++)if(other(k)){w+=gm.hh[c][k];l+=gm.hh[k][c];}
    return rate(w,l);
  };
  const prior=jp?G.ovl?.NPB?.h?.find(h=>h.y===y-1)?.order:null;
  const mark=[];
  for(const c of ids){
    const rivals=ids.filter(k=>k!==c&&pct[k]===pct[c]&&side(c)===side(k));
    const h2h=ratio(c,k=>rivals.includes(k)),group=ratio(c,k=>division(c)===division(k));
    mark[c]=jp?[division(c)===0?gm.W[c]:0,h2h,group,prior?-prior.indexOf(c):0]:
      [h2h,group,ratio(c,k=>side(c)===side(k))];
  }
  const latest={};
  function lastHalf(c){
    if(latest[c])return latest[c];
    const record=[],schedule=ovgmSchedule(lg,y,gm);
    for(let i=gm.scores.length-1;i>=0;i--){
      const result=gm.scores[i];if(!result)continue;
      const at=schedule[i].findIndex(pair=>pair.includes(c));
      if(at<0)continue;
      const [h,v]=schedule[i][at];
      if(side(h)!==side(v))continue;
      record.push(Number((result[3*at]>result[3*at+1])===(h===c)));
    }
    let wins=0;
    return latest[c]=record.map(x=>wins+=x).slice(Math.max(0,Math.ceil(record.length/2)-1));
  }
  const compare=(A,B)=>{
    for(let i=0;i<Math.min(A.length,B.length);i++)if(A[i]!==B[i])return B[i]-A[i];
    return 0;
  };
  return ids.slice().sort((a,b)=>pct[b]-pct[a]||side(a)-side(b)||compare(mark[a],mark[b])||
    (!jp&&gm.scores&&ovgmGP(gm,a)===162&&ovgmGP(gm,b)===162?compare(lastHalf(a),lastHalf(b)):0)||
    (gm.RS[b]-gm.RA[b])-(gm.RS[a]-gm.RA[a])||a-b);
}
function ovgmRanks(lg,gm){
  if(gm.usCal||gm.jpCal)return ovgmDatedRank(lg,gm,ovgmSeq(gm.W.length));
  return ovgmOrder(lg,gm.W,gm.T,gm.W.map((w,c)=>ovgmGP(gm,c)),gm.hh,gm.RS,gm.RA);
}
/* World Series finalists are in different leagues, so the regional seeding order is not a tiebreak. */
function ovgmSeriesHostDiff(gm,a,b){
  const div=c=>OVL_C.MLB[c][2],side=c=>Math.floor(div(c)/3);
  const rate=(c,inGroup)=>{ let w=0,l=0;
    for(let k=0;k<gm.W.length;k++)if(k!==c&&inGroup(c,k)){w+=gm.hh[c][k];l+=gm.hh[k][c];}
    return w/Math.max(1,w+l);
  };
  const sameDiv=(c,k)=>div(c)===div(k),sameLeague=(c,k)=>side(c)===side(k);
  return gm.W[a]-gm.W[b]||gm.hh[a][b]-gm.hh[b][a]||
    rate(a,sameDiv)-rate(b,sameDiv)||rate(a,sameLeague)-rate(b,sameLeague);
}
const ovgmRegional=(lg,group,rank)=>rank.filter(c=>Math.floor(OVL_C[lg][c][2]/(lg==='MLB'?3:lg==='AAA'?2:1))===group);
function ovgmBracket(lg,gm,y){
  const order=ovgmRanks(lg,gm),series=[],po=[];
  // A negative slot points to the winner of an earlier series.
  const add=(a,b,need,offset,adv=0,draw=false)=>{
    series.push({a,b,need,offset,adv,draw,x:adv,z:0,games:[]});
    return -series.length;
  };
  if(lg==='MLB'){
    const sides=ovlSeeds(lg,gm.W,I=>gm.usCal?ovgmDatedRank(lg,gm,I,y):order.filter(i=>I.includes(i)));
    const champs=sides.map(s=>{
      po.push(...s);
      const wc1=add(s[3],s[4],2,1),wc2=add(s[2],s[5],2,1);
      const ds1=add(s[0],wc1,3,5),ds2=add(s[1],wc2,3,5);
      return add(ds1,ds2,4,13);
    });
    add(champs[0],champs[1],4,23);
  }else if(lg==='AAA')ovgmMinorBracket(gm,order,po,add);
  else if(lg==='NPB')ovgmJapanBracket(order,po,add);
  else if(lg==='CPBL')ovgmTaiwanBracket(gm,order,po,add);
  if(lg==='MLB'&&gm.usCal)series.forEach((s,i)=>{
    s.dates=ovusRoundDates(y,i<5?0:1,i===10?3:[0,0,1,1,2][i%5]);
  });
  const ps={lg,y,po,order,series,sp:gm.sp.map(()=>0),d:ovgmBounds(lg,y,gm)[1]};
  if(lg==='MLB'&&gm.usCal){
    // Only potential finalists need a World Series home-field comparison.
    ps.home={};
    for(const a of po.slice(0,6))for(const b of po.slice(6)){
      const diff=ovgmSeriesHostDiff(gm,a,b);
      ps.home[a+':'+b]=diff>=0?a:b;
    }
  }
  if(lg==='NPB'&&gm.jpCal){
    ps.jp={wins:gm.W.slice(),losses:gm.Lo.slice()};
    series.forEach((s,i)=>{s.dates=ovjpPostDates(y,i);});
  }
  return ps;
}
function ovgmResolveSeries(ps,s){
  const team=k=>k<0?ps.series[-k-1].winner:k;
  // A club advancing first is already entitled to the next round's date,
  // even while the other series is still in progress.
  s.a=team(s.a)??s.a;s.b=team(s.b)??s.b;
  if(s.a<0||s.b<0)return false;
  if(!s.games.length){
    if(ps.jp)ovjpAdvantage(ps,s);
    const final=s===ps.series.at(-1);
    // League winners use their seed for the LCS. Overall record determines
    // the World Series venue. The Japan Series starts in alternate leagues.
    const order=final?ps.order:ps.po;
    const host=final&&ps.home?(ps.home[s.a+':'+s.b]??ps.home[s.b+':'+s.a]):null;
    if(ps.lg==='MLB'&&(host==null?order.indexOf(s.b)<order.indexOf(s.a):host===s.b)||
       ps.lg==='NPB'&&final&&OVL_C.NPB[s.a][2]!==ps.y%2)[s.a,s.b]=[s.b,s.a];
  }
  return true;
}
function ovgmPostDate(y,s){
  const n=s.games.length,rest=s.need<=2||s.draw?0:(n>=2?1:0)+(n>=(s.need===3?4:5)?1:0);
  if(s.dates)return s.dates[n]??s.dates.at(-1)+n+1-s.dates.length;
  return ovgWin(y)[1]+s.offset+n+rest;
}
function ovgmPostHost(s){
  const n=s.games.length;
  if(s.draw||s.need<=2)return s.a;
  if(s.need===3&&s.adv)return n===0||n===3?s.a:s.b;
  const home=s.need===3?[0,1,4].includes(n):[0,1,5,6,7].includes(n);
  return home?s.a:s.b;
}
function ovgmPostGame(lg,C,ps,s,day,clubs){
  const n=s.games.length,final=s===ps.series.at(-1);
  const h=ovgmPostHost(s),a=h===s.a?s.b:s.a;
  const draw=lg==='NPB'&&(s.draw||final&&n<7);
  const game=withRng(rngHash('ovgm-ps',lg,C.y,day,h,a),()=>ovgmGame(lg,C,clubs,h,a,{sp:ps.sp,draw}));
  ps.sp[h]++;ps.sp[a]++;
  const [, ,rh,ra]=game;
  s.games.push([day,...game]);
  if(rh!==ra){if((rh>ra?h:a)===s.a)s.x++;else s.z++;}
  const left=2*s.need-1-s.adv-s.games.length;
  if(s.x>=s.need||s.z>=s.need||s.draw&&(s.x>=s.z+left||s.z>s.x+left))
    s.winner=s.x>=s.z?s.a:s.b;
}
function ovgmPostThrough(lg,C,through){
  const gm=C.gm,end=ovgmBounds(lg,C.y,gm)[1];
  if(gm?.rules!==1||through<end||gm.W.some((_,c)=>ovgmGP(gm,c)!==OVL_G[lg]))return 0;
  if(!gm.ps){
    gm.ps=ovgmBracket(lg,gm,C.y);
    const j=ovgmJob();
    if(C===G.ovl?.[lg]?.cur&&j?.lg===lg&&gm.ps.po.includes(j.c))
      ovgmNote(lg,j.c,'포스트시즌 진출',ovlNm(lg,j.c)+'이 가을야구에 진출했습니다. 포스트시즌 대진표와 기용 명단을 확인해 주세요.',true);
  }
  const ps=gm.ps;
  if(ps.ch!=null||through<=ps.d)return 0;
  const original=G.day;let count=0;
  try{
    for(let day=ps.d+1;day<=through&&ps.ch==null;day++){
      let clubs;
      for(const s of ps.series){
        if(s.winner!=null||!ovgmResolveSeries(ps,s)||day<ovgmPostDate(C.y,s))continue;
        G.day=day;
        if(!clubs)clubs=ovsPlateGroups(lg,C.y);
        ovgmPostGame(lg,C,ps,s,day,clubs);count++;
      }
      ps.d=day;
      const final=ps.series.at(-1);
      if(final.winner!=null){
        ps.ch=final.winner;ps.ru=ps.ch===final.a?final.b:final.a;
        ps.pn=[final.a,final.b];ps.sr=Math.max(final.x,final.z)+'-'+Math.min(final.x,final.z);
      }
    }
  }finally{G.day=original;}
  // An early championship (especially Triple-A) may be weeks before the
  // domestic close. Evaluate the incumbents now, exactly once per live season.
  if(ps.ch!=null&&!gm.board&&C===G.ovl?.[lg]?.cur){
    const results={y:C.y,w:gm.W,t:gm.T,po:ps.po,ch:ps.ch};
    ovgmReview(lg,results);
    if(results.board)gm.board=results.board;
  }
  return count;
}
function ovgmArchive(lg,C){
  ovgmPostThrough(lg,C,ovgWin(C.y)[1]+50);
  const gm=C.gm,ps=gm.ps;
  if(ps?.ch==null)throw Error('Incomplete overseas championship '+lg+' '+C.y);
  const br=ps.series.map(s=>[s.a,s.b,s.winner===s.a?0:1,Math.max(s.x,s.z)+'-'+Math.min(s.x,s.z),s.adv]);
  return {y:C.y,rules:1,...(gm.usCal?{usCal:gm.usCal}:{}),...(gm.jpCal?{jpCal:gm.jpCal}:{}),board:gm.board,tactics:gm.tactics,scores:gm.scores,...(ovgmSplit(lg)?{halves:ovgmHalves(lg,gm)}:{}),w:gm.W.slice(),t:gm.T.slice(),rs:gm.RS.slice(),ra:gm.RA.slice(),order:ps.order,
    ch:ps.ch,ru:ps.ru,pn:ps.pn,sr:ps.sr,po:ps.po,br,post:ps.series.map(s=>s.games),tie:3};
}

/* Store one immutable first-half snapshot. Second-half tables are differences,
   including the head-to-head tiebreak, so reloading never restarts a half. */
const ovgmSplit=lg=>lg==='AAA'||lg==='CPBL';
function ovgmHalfSeal(lg,gm){
  if(!ovgmSplit(lg)||gm.half||ovgmGP(gm)!==OVL_G[lg]/2)return;
  gm.half={w:gm.W.slice(),t:gm.T.slice(),rs:gm.RS.slice(),ra:gm.RA.slice(),hh:gm.hh.map(row=>row.slice()),order:ovgmRanks(lg,gm)};
}
function ovgmHalves(lg,gm){
  const limit=OVL_G[lg]/2,gp=ovgmGP(gm),h=gm.half;
  if(!h)return [{w:gm.W,t:gm.T,order:ovgmRanks(lg,gm),gp}];
  const diff=(a,b)=>a.map((v,i)=>v-b[i]),w=diff(gm.W,h.w),t=diff(gm.T,h.t);
  const order=ovgmOrder(lg,w,t,gp-limit,gm.hh.map((row,i)=>diff(row,h.hh[i])),diff(gm.RS,h.rs),diff(gm.RA,h.ra));
  return [{w:h.w,t:h.t,order:h.order,gp:limit},{w,t,order,gp:gp-limit}];
}
function ovgmMinorBracket(gm,order,po,add){
  const [first,second]=ovgmHalves('AAA',gm);
  const champions=[0,1].map(g=>{
    const a=ovgmRegional('AAA',g,first.order)[0];
    const b=ovgmRegional('AAA',g,second.order).find(c=>c!==a);
    po.push(a,b);return add(a,b,2,1);
  });
  add(champions[0],champions[1],1,5);
}

function ovgmJapanBracket(order,po,add){
  const champs=[0,1].map(g=>{
    const [a,b,c]=ovgmRegional('NPB',g,order);
    po.push(a,b,c);
    return add(a,add(b,c,2,2,0,true),4,7,1,true);
  });
  add(champs[0],champs[1],4,16);
}

function ovgmTaiwanBracket(gm,order,po,add){
  const halves=ovgmHalves('CPBL',gm),champs=halves.map(h=>h.order[0]);
  const winners=order.filter(c=>champs.includes(c)),wild=order.filter(c=>!champs.includes(c));
  const sweep=winners.length===1;
  const a=winners[0],b=sweep?wild[0]:winners[1],c=sweep?wild[1]:wild[0];
  po.push(a,b,c);
  // A sweep awards the opening win in the final. Otherwise it belongs to
  // the other half winner in the qualifying series, never to both.
  add(a,add(b,c,3,3,sweep?0:1),4,12,sweep?1:0);
}
