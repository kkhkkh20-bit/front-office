/* Exercise each of the ten clubs as the current GM, in a disposable world.
   node tools/check-finance-clubs-1214.cjs [--mode draft|roster|winter|hard] [--club 0..9]
   The winter case keeps the real winter market intact and only checks quotes.
   The other starts add a synthetic C-grade player and execute a signing. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {values:args}=require('node:util').parseArgs({options:{
  engine:{type:'string'},mode:{type:'string'},club:{type:'string'}
}});
const modes=['draft','roster','winter','hard'];
if(args.mode!=null)assert.ok(modes.includes(args.mode),'invalid mode');
if(args.club!=null)assert.match(args.club,/^[0-9]$/,'invalid club');
const ids=args.club==null?Array.from({length:10},(_,i)=>i):[Number(args.club)];
const engine=fs.readFileSync(args.engine||path.resolve(__dirname,'../dist/engine.js'),'utf8');
const sim=String.raw`
DEMO.on=false;
let result={id,mode,plans:0,signed:0,splits:0};
withRng(1214,()=>{
 if(mode==='roster')newGame(id,{real:true,jan:true});
 else if(mode==='winter')newGame(id,{real:true});
 else {
  newGame(id);fdStart();fdAdvance(false);
  let i=0;while(G.fd&&!G.fd.done&&i++<500)fdAdvance(true);
 }
 const t=team(id); assert.equal(G.user,id,'user team');
 if(mode==='hard')G.cfg={...G.cfg,hard:true,soft:false};
 if(!G.mgr&&G.mmarket?.length)hireMgr(G.mmarket[0].id,3);
 G.tut={done:true,step:99};G.medSet=true;
 const r=b3Of(id),y=sponSeason();
 assert.ok(r&&r.fy===y,'active budget');
 if(mode!=='winter')G.fa={pool:[],offers:{},ai:{},neg:{},results:[],outN:{},cap:3,y0:y-1,open:true,closed:false,openDay:G.day-40};
 function rows(){
  const D=finBudgetUse(), F=finOutlook();
  assert.deepEqual(D.bud,F.bud,'main vs forecast');
  for(const x of D.bud){
   const z=b3Row(id,x.k);
   assert.equal(x.u+x.r+x.left,x.a,'row total '+x.k);
   assert.equal(x.left,z.left,'balance '+x.k);
   assert.equal(x.u+x.r,z.u,'expense/hold '+x.k);
   if(x.k==='o'){
    assert.equal(sum(D.parts.map(x=>x.sp)),x.u,'operations used');
    assert.equal(sum(D.parts.map(x=>x.pl)),x.r,'operations expected');
    if(!t.indie)assert.equal(Math.max(0,x.left),opsFunds(id),'optional expense');
   }
  }
  return Object.fromEntries(D.bud.map(x=>[x.k,x.left]));
 }
 const start=rows(),firstB=finOfferBase();
 assert.equal(firstB.current.base,capInfo(id).pay,'top 40');
 result={...result,year:y,name:tfull(t),start,cash:t.cash,limit:finAnnualLimit(firstB),plan:firstB.b.endCash,indie:!!t.indie};
 const from=(id+1)%G.teams.length;
 function newFA(){
 const p=newPlayer({age:28,isP:false,base:56,pot:58,team:from});
 p.team=null;p.sal=100;p.faFrom=from;p.faGrade='C';p.faPrevSal=100;p.ask={annual:300,years:3};p.ask0=300;
 if(mode!=='winter')G.fa.pool.push(p.id);
 return p;
 }
 let p=newFA(),comp=faCompMax(p,id);
 for(const [k,scenario] of ['as-is','tight','reserve','overspent','zero'].entries()){
  if(scenario==='tight'){
    const S=b3Split(id);
    if(S.pool>0){
      const val=b3SplitPct(S,12,90),e=b3SplitSet(id,val);
      assert.ok(typeof e!=='string',String(e));
      const aft=b3Split(id);
      assert.deepEqual([aft.s,aft.p,aft.o],[val.s,val.p,val.o],'allocations after adjustment');
      result.splits++;
    }
  }else if(scenario==='reserve')G.comp=[...(G.comp||[]),{to:id,grade:'A',prev:540,stage:'wait'}];
  else if(scenario==='overspent'){r.uS+=25000;G.spend.etc=(G.spend.etc||0)+20000;}
  else if(scenario==='zero'){r.uS+=b3Left(id,'s');}
  // The same quote must agree with the spending checks even when the
  // team has an unsettled award or a pre-existing budget overrun.
  const bud=rows(),B=finOfferBase();
  assert.equal(bud.s,B.sign,'sign capacity');
  const min=minSalOf(B.y);
  for(const years of [1,2,3,4,5,6]){
   for(const bonus of new Set([0,5,601,800,Math.max(0,B.sign-comp),Math.max(0,B.sign-comp+1)])){
    // Check either side of the exact salary limit as well as broad bids.
    // Old cap-only maximum → include upfront fees in the first season.
    const m=finAnnualLimit(B,Math.round(bonus/years),bonus+comp),each=new Set([min,100,500,Math.max(min,m),Math.max(min,m+1),13500]);
    for(const annual of each){
      const terms={years,annual,bonus,opt:0};
      const q=finOfferPlan(B,{...terms,comp});
      if(!q)throw new Error('bad quote '+JSON.stringify(terms));
      const expected=capPayWith(id,p.id,q.amount,B.y);
      const check=faFundsCheck(p,{tid:id,years,annual:q.amount,terms},id);
      assert.equal(q.pay,expected.tot,'cap');
      assert.equal(q.approvalPay,faSupportCap(p,q.amount,id).pay,'approval');
      assert.equal(Boolean(check),q.shortP||q.shortS,'funds at '+[scenario,annual,bonus,years,q.shortP,q.shortS,check?.msg]);
      if(check)assert.equal(!!check.pay,!q.shortS&&q.shortP,'first failing check');
      assert.equal(q.maxPay,m,'max annual');
      assert.equal(q.total+comp,sum(q.schedule.map(x=>x.out)),'cash outlays');
      assert.equal(Math.floor(q.leftP),Math.round(B.limit)-Math.round(q.approvalPay),'rounding');
      if(m>=min&&annual===m)assert.ok(q.capRoom>=0&&!q.shortP&&!q.shortS,'max salary fits');
      if(annual===m+1)assert.ok(q.capRoom<0||q.shortP||q.shortS,'one million over');
      if(q.split){
        const z=finOfferPlan(B,{...terms,...q.split,comp});
        assert.equal(z.total,q.total,'split guarantee');
        assert.equal(z.pay,q.pay,'split cap');
        assert.equal(z.shortS,false);
      }
      result.plans++;
    }
   }
  }
  if(k===0&&mode!=='winter'){
   const terms={annual:500,bonus:800,opt:0,years:4},o={tid:id,annual:700,years:4,terms};
   const refused=faUserBlock(p,o);
   if(refused){
     result.firstRefusal=refused;
     const q=finOfferPlan(B,{...terms,comp});
     // A signing can be short of transfer cash even with ample cap room.
     // A smaller up-front payment can keep the same total and cap charge.
     if(q.shortS&&q.split){
       assert.ok(faFundsCheck(p,o,id),'initial transfer cash shortage must block the offer');
       Object.assign(terms,q.split);
       const split=finOfferPlan(B,{...terms,comp});
       assert.equal(split.total,q.total,'rescheduled guarantee');
       assert.equal(split.amount,q.amount,'rescheduled cap charge');
       assert.equal(split.shortS,false,'rescheduled cash fits');
     }
     if(faUserBlock(p,o)&&(q.shortS||q.shortP||q.capRoom<0)){
       const bonus=q.shortS?0:terms.bonus;
       const m=finAnnualLimit(B,Math.round(bonus/terms.years),bonus+comp);
       if(m>=min){
         terms.bonus=bonus;terms.annual=Math.min(m,terms.annual);
         o.annual=terms.annual+Math.round(bonus/terms.years);
       }
     }
   }
   if(!faUserBlock(p,o)){
     const q=finOfferPlan(B,{...terms,comp});
     // The contract cannot spend operating funds. Updated ticket, advertising
     // and merchandise forecasts can still change the spending allowance.
     const prior=b3Row(id,'o'),base=r.rev?.base;
     const credit=inc=>{
       if(base==null)return 0;
       const receipts=Math.round(sum(inc.filter(([k])=>B3_RECEIPTS.has(k)).map(x=>x[1])));
       return Math.max(0,Math.min(receipts-base,Math.floor(base*.10)));
     };
     const before=credit(B.b.inc);
     G.fa.offers[p.id]=o;faSign(p,[o]);
     assert.equal(p.team,id,'actually joined');
     assert.equal(capInfo(id).pay,q.pay,'actual cap');
     const aft=rows();
     assert.equal(aft.s,q.leftS,'actual cash');
     assert.equal(aft.p,Math.floor(q.leftP),'actual salary');
     const after=budget(),ops=b3Row(id,'o'),change=credit(after.inc)-before;
     assert.equal(b3Of(id).rev?.base,base,'operating revenue baseline');
     result.creditChange=change;
     assert.equal(ops.u,prior.u,'no signing paid out of operations');
     assert.equal(ops.a,prior.a+change,'only forecast credit changes the allowance');
     assert.equal(aft.o,bud.o+change,'operating balance after updated receipts');
     assert.equal(Math.round(after.E-B.b.E),q.delta,'expenses');
     result.signed++; p=newFA();comp=faCompMax(p,id);
   }else result.blocked=faUserBlock(p,o);
  }
 }
});
return result;`;
const run=new Function('assert','id','mode',engine+'\n'+sim);
const totals={teams:0,plans:0,signed:0,splits:0};
for(const mode of args.mode?[args.mode]:modes){
  for(const id of ids){
    try{
      const result=run(assert,id,mode);
      assert.ok(result.plans>0,'no quotes');
      if(mode!=='winter')assert.equal(result.signed,1,result.blocked||'expected a signing');
      totals.teams++;
      for(const k of ['plans','signed','splits'])totals[k]+=result[k];
      console.log('PASS',mode,id,result.name,result.plans,'quotes,',result.signed,'signed',
        result.signed?(result.firstRefusal?'revised, ':'')+'forecast credit change '+result.creditChange:'');
    }catch(e){
      console.error('FAIL',mode,id);
      throw e;
    }
  }
}
console.log('PASS budget and cap checks',totals);
