'use strict';
/* Controlled pitch experiment. Fixed matchup and parallel draws across variants,
   with the real outcome / pitch / contact physics paths and two season counters.
   N=40000 node tools/measure-pitch-skills-1214.cjs --check
   The optional directional checks are for this fixed sample. Small N runs
   intended for exploration can omit --check.
   For a comparison with a previous engine that defaults to selective mode:
   ENGINE=/path/to/prior.js FORCE=1 N=40000 node tools/measure-pitch-skills-1214.cjs
   These results describe one matchup, not every player. To exercise strong
   early-count orders on a separate sample across the opening rosters:
   N=20000 node tools/measure-pitch-skills-1214.cjs --orders */
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(process.env.ENGINE||path.resolve(__dirname,'../dist/engine.js'),'utf8');
const n=Number(process.env.N||40000);
if(!Number.isSafeInteger(n)||n<1)throw Error('N must be a positive integer');
const orders=process.argv.includes('--orders');
const run=new Function('n','on','print','orders',src+String.raw`
DEMO.on=false;
withRng(903001,()=>{ buildWorld({lite:true});claimTeam(6); hireMgr(G.mmarket[0].id,3);
  G.day=G.cal.open+3;G.entryY=G.year;for(const t of G.teams)setEntry(t.id); });
if(on)PITCH_ENGINE=1;
if(!peOn())throw Error('Expected full pitch engine by default');
if(orders){
  playStyleFill(true);
  const clubs=withRng(903010,()=>G.teams.map(t=>gameSide(t.id,G.day,false)));
  const pickOne=list=>list[Math.floor(R()*list.length)];
  const schedule=withRng(903011,()=>Array.from({length:n},(_,i)=>{
    const f=pickOne(clubs),a=pickOne(clubs.filter(s=>s!==f));
    return {b:pickOne(a.order),p:pickOne([f.sp,...f.pen]),f,load:(R()-.3)*5,seed:rngHash('1214-order',i)};
  }));
  const solve=peSolve,play=pePA;
  BPH=1;CLUTCH=0;PSG=0;GP_AP=null;
  const totals=[];
  for(const order of [0,-1,1]){
    const r={order,n,pitches:0,initialFailures:0,reweighted:0,bb:0,k:0,hbp:0};
    peSolve=function(){
      const fit=solve.apply(this,arguments);
      if(!fit.ok)r.initialFailures++;
      return fit;
    };
    pePA=function(b,p,prof,S,K){
      if(K.byCount)r.reweighted++;
      return play.apply(this,arguments);
    };
    try{
      for(const {b,p,f,load,seed} of schedule){
        PARK=f.tid;PE_SEQ=null;
        const result=withRng(seed,()=>outcome(b,p,f.defv,load,f,order));
        if(!PE_SEQ?.length)throw Error('Missing pitch sequence for order '+order);
        r.pitches+=PE_SEQ.length;r.bb+=+(result==='BB');r.k+=+(result==='K');r.hbp+=+(result==='HBP');
      }
    }finally{peSolve=solve;pePA=play;}
    if(r.reweighted!==r.initialFailures)throw Error('Unresolved PA for order '+order);
    totals.push(r.pitches);
    print({...r,mean:r.pitches/n});
  }
  if(n>=20000&&!(totals[1]<totals[0]&&totals[0]<totals[2]))throw Error('Unexpected order effect');
  return;
}
const sides=withRng(120014,()=>[gameSide(G.user,G.day,false),gameSide(G.teams.find(t=>t.id!==G.user).id,G.day,false)]);
const bat=sides[0].order.find(q=>!q.isP),pit=sides[1].sp,c=fielderAt(sides[1],'C');
const b0={...bat,bt:'우',sty:[],r:{...bat.r,con:52,eye:52,pow:52,spd:52},rx:{}};
const p0={...pit,role:'SP',th:'우',r:{...pit.r,ctl:52,stf:52,sta:52},sty:[],ars:[{k:'슬라이더',q:0,u:30},{k:'체인지업',q:0,u:25}],fbU:45,velo:0,rx:{}};
/* Isolate the fixed approach normally derived from the player's id.
   Apply all other traits through the normal eligibility and conflict rules. */
batterPlatePreference=b=>b.pref||0;
playStyleFixed=b=>b.pref?[b.pref<0?'first':'cut']:[];
BPH=1;PARK=p0.team;CLUTCH=0;PSG=0;GP_AP=null;
const variants=[
  ['base',{}],['eye+10',{br:{eye:62}}],['contact+10',{br:{con:62}}],['power+10',{br:{pow:62}}],
  ['avoidK+10',{bx:{avk:10}}],['BABIP+10',{bx:{bab:10}}],['vsFB+10',{bx:{pffb:10}}],
  ['stuff+10',{pr:{stf:62}}],['control+10',{pr:{ctl:62}}],['movement+10',{px:{mv:10}}],['velocity+5',{velo:5}],
  ['first',{pref:-1}],['cut',{pref:1}],['free',{bt:['free']}],['eye-skill',{br:{eye:62},bt:['eye']}],
  ['take',{bt:['take']}],['guess',{bt:['guess']}],['attack',{pt:['attack']}],['nibble',{pt:['nibble']}],['fastball',{pt:['fbPref']}],
  ['high',{ct:['hiball']}],['outside',{ct:['outside']}],['weak',{ct:['weakspot']}],['chatter',{ct:['chatter']}],
  ['manager-aggressive',{pcd:-1}],['manager-patient',{pcd:1}],
  ['eye-10',{br:{eye:42}}],['contact-10',{br:{con:42}}],['power-10',{br:{pow:42}}],
  ['stuff-10',{pr:{stf:42}}],['control-10',{pr:{ctl:42}}],['velocity-5',{velo:-5}],
  ['vsBreaking+10',{bx:{pfbrk:10}}],['vsOffspeed+10',{bx:{pfoff:10}}],
  ['contact-skill',{bt:['contact']}],['level',{bt:['level']}],['upper',{br:{pow:62},bt:['upper']}],
  ['strikeout',{pr:{stf:62},pt:['kArtist']}],['guess+power',{br:{pow:62},bt:['guess']}],
  ['strong-vs-fb+weakspot',{bx:{pffb:10},ct:['weakspot']}],
  /* A trait may be counterproductive if the supporting rating is low.
     Pair each variant with the same ratings and no trait. */
  ['eye-skill-low',{br:{eye:42},bt:['eye']}],
  ['level-high',{br:{con:62},bt:['level']}],['level-low',{br:{con:42},bt:['level']}],
  ['take-high',{br:{eye:62},bt:['take']}],['take-low',{br:{eye:42},bt:['take']}],
  ['strikeout-low',{pr:{stf:42},pt:['kArtist']}],
  ['read+10',{br:{con:62,eye:62}}],['read-10',{br:{con:42,eye:42}}],
  ['guess-high',{br:{con:62,eye:62},bt:['guess']}],['guess-low',{br:{con:42,eye:42},bt:['guess']}]
];
const resolve0=peResolve;
let lastTarget;
peResolve=function(b,p,fs,A){
  const value=resolve0.apply(this,arguments);
  lastTarget=A; /* final targets after trait/strategy multipliers */
  return value;
};
function sample(name,d){
  const p={...p0,r:{...p0.r,...d.pr},rx:{...d.px},velo:d.velo||0,sty:d.pt||[]};
  const b={...b0,r:{...b0.r,...d.br},rx:{...d.bx},pref:d.pref||0,sty:d.bt||[]};
  const catcher={...c,sty:d.ct||[]};
  for(const q of [p,b,catcher])if(q.sty.some(k=>!playStyleHas(q,k)))throw Error(name+' inactive trait');
  const f={...sides[1],cur:p,sp:p,order:sides[1].order.map(q=>q.id===c.id?catcher:q)};
  const a={k:0,bb:0,hbp:0,h:0,hr:0,ev:0,angle:0,hard:0,barrels:0,recorded:0,firstSwing:0,highFast:0,twoFast:0,away:0,center:0,velo:0,fast:0,firstAB:0,firstH:0};
  const P={},B={},goal={k:0,bb:0,hbp:0,hrA:0};
  let calledK=0;
  for(let i=0;i<n;i++){
    lastTarget=null;
    const result=withRng(rngHash('1214-skill',i),()=>outcome(b,p,50,0,f,d.pcd||0));
    if(!PE_SEQ?.length||!lastTarget)throw Error(name+' missing sequence #'+i);
    const seq=PE_SEQ;PE_SEQ=null;
    for(const k in goal)goal[k]+=lastTarget[k];
    calledK+=+(seq[seq.length-1].res==='루킹 삼진');
    pitchStatsPA(P,p.id,seq,result,false);batPitchPA(B,b.id,seq);
    const hit=['1B','2B','3B','HR'].includes(result);
    a.h+=+hit;a.k+=+(result==='K');a.bb+=+(result==='BB');a.hr+=+(result==='HR');a.hbp+=+(result==='HBP');
    if(LBIP?.ph){
      const [ev,la]=LBIP.ph;
      a.ev+=ev;a.angle+=la;a.hard+=+(ev>=95*1.609344);a.barrels+=+bxBarrel(ev,la);a.recorded++;
    }
    if(seq.length===1&&seq[0].res==='타격'){a.firstAB++;a.firstH+=+hit;}
    a.firstSwing+=+pitchClass(seq[0]).swing;
    for(const q of seq){
      if(q.t==='직구'){a.fast++;a.velo+=q.v;}
      if(q.res==='몸에 맞는 공')continue;
      a.away+=+(q.x>.5);a.center+=+(Math.max(Math.abs(q.x-.5),Math.abs(q.y-.5))<=.46*Math.SQRT1_2);
      if(q.s===2&&PE_FBK.test(q.t)){a.twoFast++;a.highFast+=+(q.y<.5);}
    }
  }
  const r=P[p.id],t=B[b.id],fb=r.types.직구||{},sl=r.types.슬라이더||{},ch=r.types.체인지업||{};
  if(BAT_PITCH_K.some(k=>r[k]!==t[k])||r.inplay!==a.recorded||r.inplay+a.k+a.bb+a.hbp!==n)throw Error(name+' ledger mismatch');
  const round=(x,digits=3)=>Number.isFinite(x)?+x.toFixed(digits):null,pct=(x,y)=>round(x*100/y);
  return {name,n,ppa:round(r.n/n),k:pct(a.k,n),bb:pct(a.bb,n),hr:pct(a.hr,n),avg:round(a.h/(n-a.bb-a.hbp),4),
    calledK:pct(calledK,n),hbp:pct(a.hbp,n),targetK:pct(goal.k,n),targetBB:pct(goal.bb,n),targetHBP:pct(goal.hbp,n),targetHR:pct(goal.hrA,n),
    foul:pct(r.fouls,r.fouls+r.inplay),swing:pct(r.swings,r.n),whiff:pct(r.whiffs,r.swings),chase:pct(r.chases,r.outside),zone:pct(r.zone,r.n),zCon:pct(r.zswings-r.zwhiffs,r.zswings),csw:pct(r.whiffs+r.called,r.n),
    firstSwing:pct(a.firstSwing,n),firstAvg:round(a.firstH/a.firstAB),ev:round(a.ev/a.recorded),fastball:pct(a.fast,r.n),fbV:round(a.velo/a.fast),
    la:round(a.angle/a.recorded),hard:pct(a.hard,a.recorded),barrels:pct(a.barrels,a.recorded),
    slMiss:pct(sl.whiffs,sl.swings),chMiss:pct(ch.whiffs,ch.swings),slider:pct(sl.n,r.n),changeup:pct(ch.n,r.n),
    fbMiss:pct(fb.whiffs,fb.swings),fbAvg:round(fb.h/fb.ab,4),twoHigh:pct(a.highFast,a.twoFast),away:pct(a.away,r.n-a.hbp),center:pct(a.center,r.zone)};
}
for(const [name,d] of variants)print(sample(name,d));
`);
const rows=new Map();
run(n,process.env.FORCE==='1',row=>{
  if(!orders)rows.set(row.name,row);
  console.log(JSON.stringify(row));
},orders);
if(!orders&&process.argv.includes('--check')){
  let total=0;
  function rising(key,...names){
    const values=names.map(name=>rows.get(name)?.[key]);
    if(!values.every((v,i)=>Number.isFinite(v)&&(!i||v>values[i-1])))
      throw Error(key+' expected to increase across '+names.join(', ')+' | '+values.join(', '));
    total++;
  }
  rising('chase','eye-skill','eye+10','base','eye-10');
  rising('bb','eye-10','base','eye+10','eye-skill');
  rising('whiff','contact+10','base','contact-10');
  rising('k','contact+10','base','contact-10');
  rising('avg','contact-10','base','contact+10');
  rising('ev','power-10','base','power+10');
  rising('hard','power-10','base','power+10');
  rising('barrels','power-10','base','power+10');
  rising('la','level','base');
  rising('la','power+10','upper');
  rising('hr','power-10','base','power+10','upper');
  rising('k','avoidK+10','base');
  rising('avg','base','BABIP+10');
  rising('fbMiss','vsFB+10','base');
  rising('slMiss','vsBreaking+10','base');
  rising('chMiss','vsOffspeed+10','base');
  rising('slider','vsBreaking+10','base');
  rising('changeup','vsOffspeed+10','base');
  rising('fastball','strong-vs-fb+weakspot','vsFB+10','base','fastball');
  rising('whiff','stuff-10','base','stuff+10');
  rising('k','stuff-10','base','stuff+10','strikeout');
  rising('zone','control-10','base','control+10');
  rising('bb','control+10','base','control-10');
  rising('hr','movement+10','base');
  rising('fbV','velocity-5','base','velocity+5');
  rising('fbMiss','velocity-5','base','velocity+5');
  rising('firstSwing','take','base','guess','first');
  rising('ppa','first','base','cut');
  rising('foul','base','cut');
  rising('swing','base','free');
  rising('k','contact-skill','base','free');
  rising('center','nibble','base','attack');
  rising('bb','attack','base','nibble');
  rising('twoHigh','base','high');
  rising('away','base','outside');
  rising('chase','base','chatter');
  rising('ppa','manager-aggressive','base','manager-patient');
  rising('chase','eye-10','eye-skill-low');
  rising('targetBB','eye-skill-low','eye-10');
  rising('targetBB','take-low','eye-10');
  rising('targetBB','eye+10','take-high');
  rising('calledK','base','take');
  rising('targetK','level-high','contact+10');
  rising('targetK','contact-10','level-low');
  rising('targetK','strikeout-low','stuff-10');
  rising('targetK','stuff+10','strikeout');
  rising('targetHR','guess-low','read-10');
  rising('targetHR','read+10','guess-high');
  const base=rows.get('base');
  if(rows.get('level').targetK!==base.targetK||rows.get('take').targetBB!==base.targetBB)
    throw Error('A neutral fit changed a fit-dependent target');
  /* These samples have fixed inputs. Allow five binomial standard errors
     plus the solver tolerance. HR has additional contact/fielding checks. */
  let tested=0;
  for(const r of rows.values())for(const [key,target] of [['bb','targetBB'],['k','targetK'],['hbp','targetHBP']]){
    const p=r[target]/100;
    if(!Number.isFinite(r[target])||!Number.isFinite(r[key])||p<0||p>1||
       Math.abs(r[key]/100-p)>5*Math.sqrt(p*(1-p)/n)+.00101)
      throw Error(r.name+' '+key+' '+r[key]+' vs target '+r[target]);
    tested++;
  }
  console.error('PASS '+total+' directional, 2 neutral-fit and '+tested+' rate comparisons, '+rows.size+' conditions x '+n+' PAs');
}
