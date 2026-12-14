/* Use the real calendar in spectator mode, or a fixed regular-season fixture for isolation experiments.
   node tools/measure-injury-rate-1212.cjs ENGINE SEED SEASONS [normal|active|staff]
   Optional FIXTURE=1, PITCH=0|1 (default is the engine's deployed setting). JSON lines, one per season. */
const fs=require('node:fs');
const [engine,seed,seasons,policy='normal']=process.argv.slice(2);
if(!engine||!Number.isInteger(+seed)||!Number.isInteger(+seasons)||+seasons<1||!['normal','active','staff'].includes(policy)){
  throw Error('Expected ENGINE SEED SEASONS [normal|active|staff]');
}
const run=String.raw`
let state=seed|0;
FO_RNG=()=>{state=(state+0x6D2B79F5)|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
DEMO.on=false;
if(fixture){buildWorld({lite:true});G.user=6;for(const t of G.teams)setEntry(t.id);}
else {newGame(6,{real:true});const refused=resignGM();if(refused||!G.unemp)throw Error(refused||'Spectator mode unavailable');}
if(pitch!=null&&typeof PITCH_ENGINE!=='undefined')PITCH_ENGINE=pitch;
const sim=simGame;
simGame=(day,home,away,ps,opts)=>sim(day,home,away,ps,{...opts,pitchRecords:false});
const policySet=()=>{if(policy!=='staff')for(const t of G.teams)t.restPolicy=policy;};
const years=new Map(), episodes=[];
let game=null;
const yr=()=>{const y=G.year;if(!years.has(y))years.set(y,{clubs:{},players:new Map(),open:G.cal.open});return years.get(y);};
const club=(m,tid)=>m.clubs[tid]??={games:0,apps:0,inj:0,il:0,days:0,long10:0,long30:0,long60:0,causes:{},spPC:0,spN:0,rested:0};
function row(m,p){if(!m.players.has(p.id))m.players.set(p.id,{id:p.id,inj:p.inj??.15,apps:0,cases:0});return m.players.get(p.id);}
const apply=applyGame;
applyGame=(day,home,away,g,ps)=>{
  if(ps||WORLD_BUILD)return apply(day,home,away,g,ps);
  game={day,counts:new Set()};
  try{
    const m=yr();
    for(const side of ['h','a']){
      const s=g.S[side],r=club(m,s.tid);r.games++;
      r.rested+=(s.fatRested||[]).length;
      for(const [id,x] of s.box){
        const p=G.players[id];const key=s.tid+':'+id;
        if(!p||game.counts.has(key))continue;
        game.counts.add(key);
        r.apps++;row(m,p).apps++;
        if(id===s.sp?.id){r.spPC+=x.pc||0;r.spN++;}
      }
    }
    return apply(day,home,away,g,ps);
  }finally{game=null;}
};
const inj0=injStart;
injStart=(p,o)=>{
  const left=p.injOut||0;
  const h=inj0(p,o);
  if(!WORLD_BUILD&&!h.farm&&h.t!=null&&(game||((period()==='season'||period()==='post'||period()==='pre')&&p.e1))){
    episodes.push({p:p.id,h,y:G.year,qualified:!!game||period()==='season'});
    if(game&&game.counts.has(h.t+':'+p.id))row(yr(),p).cases++;
    if(!left)episodes.at(-1).newSpell=true;
  }
  return h;
};
function report(y,end){
  const m=years.get(y);
  if(!m||Object.keys(m.clubs).length!==G.teams.length||Object.values(m.clubs).some(r=>r.games!==144)){
    throw Error('Incomplete season '+y+' '+JSON.stringify(m?.clubs));
  }
  const spans=new Map();
  for(const {p,h,y:episodeYear,newSpell,qualified} of episodes){
    if(!m.clubs[h.t])continue;
    const a=Math.max(m.open,h.d), b=Math.min(end+1,h.bk??h.ret??h.d+h.days);
    if(b>a){const key=h.t+':'+p;if(!spans.has(key))spans.set(key,[]);spans.get(key).push([a,b]);}
    if(episodeYear!==y||!qualified||h.d<m.open||h.d>end)continue;
    const r=m.clubs[h.t];
    r.inj++;r.il+=Number(!!newSpell);
    r.long10+=Number(h.days>=10);r.long30+=Number(h.days>=30);r.long60+=Number(h.days>=60);
    const key=h.cz??'legacy';r.causes[key]=(r.causes[key]||0)+1;
  }
  for(const [key,sp] of spans){
    let last=-Infinity;
    for(const [a,b] of sp.sort((x,y)=>x[0]-y[0])){
      m.clubs[key.split(':')[0]].days+=Math.max(0,b-Math.max(a,last));last=Math.max(last,b);
    }
  }
  const cohort=[...m.players.values()].sort((a,b)=>a.inj-b.inj||a.id-b.id);
  const quintiles=Array.from({length:5},()=>({apps:0,cases:0}));
  cohort.forEach((p,i)=>{const q=quintiles[Math.floor(i*5/cohort.length)];q.apps+=p.apps;q.cases+=p.cases;});
  emit({seed,year:y,policy,fixture,pitch:typeof PITCH_ENGINE==='undefined'?null:PITCH_ENGINE,clubs:m.clubs,quintiles});
}
policySet();
if(fixture){
  for(let i=0;i<seasons;i++){
    const y=G.year;G.cal=buildCalendar(y);G.day=G.cal.open;
    G.sea={y,rec:G.teams.map(()=>({w:0,l:0,t:0})),months:[],fspend:{},repl:{},asiaRepl:{}};
    for(;G.day<=G.cal.end;G.day++){
      recoverAll(1);for(const p of apVals())if(p.injOut>0)injRecoveryTick(p);
      pofHold(()=>{for(const [h,a] of G.cal.sched[G.day]||[]){
        for(const tid of [h,a])entryManage(tid,false,true);
        applyGame(G.day,h,a,simGame(G.day,h,a,false),false);
      }});
    }
    report(y,G.cal.end);
    const gap=buildCalendar(y+1).open-G.day;
    for(const p of apVals()){
      p.age++;p.fat=0;
      for(const k of ['lastStart','lastApp','prevApp','ld','armw','fatStart','fatPlayed'])delete p[k];
      if(p.injOut>0){p.injOut=Math.max(0,p.injOut-gap);if(!p.injOut)for(const h of p.injHist||[])if(h.bk==null)h.bk=h.ret;}
    }
    for(const t of G.teams)delete t.fatGame;
    G.year++;
  }
}else{
  const close=seasonEnd;
  let done=0, last=-1;
  seasonEnd=()=>{const result=close();if(last!==G.year){report(G.year,G.day-1);last=G.year;done++;}return result;};
  for(let tries=0;done<seasons&&tries<1100;tries++){
    const day=G.day;G.live=null;G.res=null;G.stops=[];advance('day');
    if(G.day===day)throw Error('Stopped at '+dstr(day)+' '+blocker());
    policySet();
  }
  if(done!==seasons)throw Error('Missing season end');
}
`;
new Function('seed','seasons','policy','fixture','pitch','emit', fs.readFileSync(engine,'utf8')+run)(
  +seed,+seasons,policy,process.env.FIXTURE==='1',process.env.PITCH==null?null:+process.env.PITCH,row=>console.log(JSON.stringify(row))
);
