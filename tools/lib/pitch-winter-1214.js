/* End-to-end winter trait check for measure-longrun-1212.cjs.
   node tools/measure-longrun-1212.cjs --seeds 44,55,66 --seasons 3 \
     --extension tools/lib/pitch-winter-1214.js --out dist/pitch-winter.json
   Validate the season log, actual changes, and the modifiers used in the
   next year's real matchups. Never write to players or draw a new outcome. */
const measurementSeason=(()=>{
  const winter=traitWinter, rates=playStyleRates;
  const direct=new Set(['upper','level','contact','free','eye','spray','headfirst','nibble','attack','gbp','fbp','kArtist']);
  const counts=()=>({postseason:0,slump:0,mentor:0,recovery:0,age:0});
  const nextYear=()=>({pending:0,seen:0,applied:0,direct:0,different:0,from:counts(),effects:counts()});
  let previous=new Map(), report=null, follow=nextYear();
  function check(ok,message){if(!ok)throw Error('Winter traits: '+message);}
  // Reconstruct the longest eligible window ending at each appearance,
  // including same-day games and any earlier appearances in that window.
  function slump(p,y){
    const log=p.gl?.y===y?p.gl.g:[];
    for(let i=0;i<log.length;i++){
      const day=log[i][0];
      const appearances=log.slice(0,i+1).filter(r=>r[0]>=day-34);
      if(day-appearances[0][0]<26)continue;
      const sum=k=>appearances.reduce((a,r)=>a+(r[k]||0),0);
      if(p.isP){
        const outs=sum(2);
        if(outs>=36&&27*sum(7)/outs>=7.5)return true;
      }else{
        const ab=sum(2),walks=sum(5)+sum(8);
        if(ab>=65&&(sum(3)+walks)/(ab+walks+sum(9))+sum(4)/ab<.530)return true;
      }
    }
    return false;
  }
  // Only the first matchup in the original role after opening day is
  // counted. Compare with an otherwise identical copy undoing this one
  // winter decision. Other effects (steals, defense etc.) are out of scope.
  function observePA(q,arm,b,p,fs,actual){
    const event=previous.get(q.id);
    if(!event||event.arm!==arm||event.y+1!==G.year||G.day<G.cal.open)return;
    const n=H.calls(), {k,g,c}=event;
    previous.delete(q.id);
    follow.seen++;follow.from[c]++;
    if(playStyles(q).includes(k)===g){
      follow.applied++;
      if(direct.has(k)){
        follow.direct++;
        const copy={...q,sty:g?q.sty.filter(x=>x!==k):[...q.sty,k]};
        const alternative=arm?rates(b,copy,fs):rates(copy,p,fs);
        check(playStyles(copy).includes(k)!==g,'counterfactual trait did not toggle');
        if(['k','bb','hr','bab'].some(x=>actual[x]!==alternative[x])){
          follow.different++;follow.effects[c]++;
        }
      }
    }
    check(n===H.calls(),'observer drew a PA');
  }
  playStyleRates=function(b,p,fs){
    const actual=rates.apply(this,arguments);
    if(previous.size&&fs&&peOn()){
      observePA(b,false,b,p,fs,actual);
      observePA(p,true,b,p,fs,actual);
    }
    return actual;
  };
  traitWinter=function(y){
    if(!traitIntelOn()||G.styWinter===y||G.cal?.y!==y)return winter.apply(this,arguments);
    check(!report,'unexpected additional winter');
    const n=H.calls(), pros=new Map(), mvps=new Set((G.psMvp?.[y]?.g||[]).map(r=>r[2]));
    report={y,pros:0,withLog:0,slumping:0,mvps:0,gained:0,lost:0,changes:counts(),byTrait:{},follow};
    for(const p of Object.values(G.players)){
      if(p.team==null||!team(p.team)||p.prospect||isAway(p)||p.joinY>y)continue;
      const weak=slump(p,y), styles=playStyles(p);
      check(weak===traitSlump(p,y),'performance window');
      const count=p.styHistory?.length||0;
      pros.set(p.id,{p,weak,styles,count});report.pros++;
      if(p.gl?.y===y&&p.gl.g.length)report.withLog++;
      if(weak)report.slumping++;
      if(mvps.has(p.id))report.mvps++;
    }
    const value=winter.apply(this,arguments);
    previous=new Map();
    for(const {p,weak,styles,count} of pros.values()){
      const added=p.styHistory?.slice(count)||[];
      if(!added.length)continue;
      check(added.length===1,'multiple changes');
      const {k,g,c,y:year,tid}=added[0];
      check(year===y&&tid===p.team&&Object.hasOwn(report.changes,c),'invalid season history');
      check(styles.includes(k)!==g&&playStyles(p).includes(k)===g,'effect disagrees with history');
      check(g===(c==='postseason'||c==='mentor'),'change direction');
      if(c==='slump')check(weak,'loss without slump');
      if(c==='postseason')check(mvps.has(p.id)&&psFit(p,k)>=0,'gain without MVP or fit');
      report[g?'gained':'lost']++;report.changes[c]++;
      report.byTrait[k]=(report.byTrait[k]||0)+1;
      previous.set(p.id,{k,g,c,y,arm:!!p.isP});
    }
    follow={...nextYear(),pending:previous.size};
    check(G.styWinter===y&&H.calls()===n,'missing winter or changed RNG');
    return value;
  };
  return ()=>{
    check(report&&report.withLog>0,'incomplete season');
    const r=report;report=null;
    H.log('Winter traits '+JSON.stringify([r.y,r.changes,r.follow]));
    return r;
  };
})();
