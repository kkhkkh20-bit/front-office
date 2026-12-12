const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const [engine,seed,seasons,policy='baseline']=process.argv.slice(2);
assert.ok(engine&&Number.isInteger(+seed)&&+seasons>0,'usage: node tools/check-fatigue-season-1211.cjs ENGINE SEED SEASONS [baseline|normal|active|minimal]');
assert.ok(['baseline','normal','active','minimal'].includes(policy));
const guard=fs.readFileSync(path.join(__dirname,'check-same-output.cjs'),'utf8');
const normalSetup=guard.split('const RUNNER=String.raw'+String.fromCharCode(96))[1].split('const y0=G.year;')[0];
const fixture=process.env.FATIGUE_FIXTURE==='1';
const setup=fixture?normalSetup.slice(0,normalSetup.indexOf('DEMO.on=false;'))+String.raw`
DEMO.on=false;
buildWorld({lite:true});
G.user=6;
for(const t of G.teams)setEntry(t.id);
`:normalSetup;
const measure=String.raw`
for(let i=0;i<SEASONS;i++){
  const year=G.year;
  if(FIXTURE){
    G.cal=buildCalendar(year);
    G.day=G.cal.open;
    G.sea={y:year,rec:G.teams.map(()=>({w:0,l:0,t:0})),months:[],fspend:{},repl:{},asiaRepl:{}};
  }
  if(POLICY!=='baseline')for(const t of G.teams)t.restPolicy=POLICY;
  if(!FIXTURE)runTo('opening eve',()=>G.year===year&&G.day>=G.cal.open-1,400);
  const stats=Object.fromEntries(G.teams.map(t=>[t.id,{injuries:0,days:0,low:0,medium:0,high:0,restedStarts:0,battingRatingLost:0,games:0,runs:0}]));
  const episodes=new Map(), start=injStart, apply=applyGame;
  injStart=(p,o)=>{
    const h=start(p,o);
    if(h.g&&!h.g.ps&&stats[h.t]&&h.y===year){
      const row=stats[h.t], fatigue=p.fat||0;
      row.injuries++;
      row[fatigue<30?'low':fatigue<60?'medium':'high']++;
      if(!episodes.has(p.id))episodes.set(p.id,[]);
      episodes.get(p.id).push(h);
    }
    return h;
  };
  applyGame=(day,home,away,g,ps)=>{
    const result=apply(day,home,away,g,ps);
    if(!ps)for(const side of ['h','a']){
      const s=g.S[side], row=stats[s.tid];
      row.games++;
      row.runs+=g.score[side];
      for(const [id,pos] of s.fatRested||[]){
        if(s.start.some(p=>p.id===id))continue;
        row.restedStarts++;
        const starter=s.start.find(p=>p.pos===pos);
        const replacement=starter&&twAs(s,G.players[starter.id]);
        if(replacement)row.battingRatingLost+=offV(G.players[id])-offV(replacement);
      }
    }
    return result;
  };
  function sample(day){
    for(const H of episodes.values()){
      const h=H.find(h=>h.d<=day&&(h.bk??h.ret)>day);
      if(h)stats[h.t].days++;
    }
  }
  while(G.year===year&&(FIXTURE?G.day<=G.cal.end:G.day<G.cal.end)){
    const day=G.day;
    if(FIXTURE){
      recoverAll(1);
      for(const p of apVals())if(p.injOut>0)injRecoveryTick(p);
      pofHold(()=>{
        for(const [h,a] of G.cal.sched[day]||[]){
          for(const tid of [h,a])entryManage(tid,false,true);
          applyGame(day,h,a,simGame(day,h,a,false,{pitchRecords:false}),false);
        }
      });
      sample(day);
      G.day++;
    }else{
      if(!step()||G.day!==day+1)throw Error('Regular season stopped at '+day+' '+blocker());
      sample(G.day);
    }
  }
  injStart=start;
  applyGame=apply;
  if(Object.values(stats).some(r=>r.games!==144))throw Error('Incomplete 144-game schedule '+JSON.stringify(stats));
  REPORT({seed:SEED,year,policy:POLICY,fixture:FIXTURE,clubs:stats});
  if(i+1===SEASONS)break;
  if(FIXTURE){
    const gap=buildCalendar(year+1).open-G.day;
    for(const p of apVals()){
      p.age++;
      p.fat=0;
      for(const k of ['lastStart','lastApp','prevApp','ld','armw','fatStart','fatPlayed'])delete p[k];
      if(p.injOut>0){
        p.injOut=Math.max(0,p.injOut-gap);
        if(!p.injOut)for(const h of p.injHist||[])if(h.bk==null)h.bk=h.ret;
      }
    }
    for(const t of G.teams)delete t.fatGame;
    G.year++;
  }else runTo('next year',()=>G.year>year,420);
}
`;
new Function('SEED','HASH','NEW_GAME_ONLY','SEASONS','POLICY','FIXTURE','REPORT',
  fs.readFileSync(path.resolve(root,engine),'utf8')+setup+measure)(
  +seed,()=>'',false,+seasons,policy,fixture,row=>console.log(JSON.stringify(row)));

