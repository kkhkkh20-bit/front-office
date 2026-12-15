/* Inspect an isolated twenty-club checkpoint. This runs the engine in
   memory and never writes a save. Intended for preseason checkpoints.
   node tools/check-expanded-finance-1215.cjs SAVE.json.gz [ENGINE] */
'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path'),assert=require('node:assert/strict');
const [file,engine=path.resolve(__dirname,'../dist/engine.js')]=process.argv.slice(2);
const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
const source=String.raw`
G=g;
DEMO.on=false;
let calls=0;
const local=FrontOfficeCore.createSeededRandom(57);
FO_RNG=()=>{calls++;return local();};
assert.equal(G.teams.length,20);
assert.equal(calNT(G.cal),20);
assert.ok(lg2DivOn(G.year));
assert.equal(stPoolK(),2);
assert.equal(expStatus().stage,'max');
const divisions=[0,1].flatMap(i=>[0,1].map(d=>lg2DivTeams(i,d,G.year).map(t=>t.id)));
assert.deepEqual(divisions.map(g=>g.length),[5,5,5,5]);
assert.equal(new Set(divisions.flat()).size,20);
const home=Array(20).fill(0),away=home.slice();
for(const pairs of Object.values(G.cal.sched)){
  const seen=new Set();
  for(const [h,a] of pairs){
    assert.ok(h!==a&&!seen.has(h)&&!seen.has(a),'double booking');
    seen.add(h);seen.add(a);home[h]++;away[a]++;
  }
}
assert.deepEqual(home,Array(20).fill(72));
assert.deepEqual(away,home);
const year=sponSeason(),rows=finLeagueRows();
assert.deepEqual(rows.map(x=>x.tid),G.teams.map(t=>t.id));
assert.equal(new Set(G.teams.map(t=>finClubId(t.id,year))).size,20);
const deal=broadcastDeal(year),adjustment=finRightsBalance(year,deal);
const shares=G.teams.map(t=>broadcastShare(t.id,year,deal,adjustment));
assert.ok(shares.every(q=>Number.isSafeInteger(q)&&q>=0));
assert.equal(sum(shares),deal.pool,'rights deal must balance');
if(adjustment)assert.equal(sum(Object.values(adjustment.byTeam).map(r=>r.delta)),0);
console.log('PASS media rights',year,deal.pool,'pool, across',shares.length,'clubs, redistribution',adjustment?.pool||0);
const out=[];
for(const t of G.teams){
  const id=t.id,b=b3Of(id),before=t.cash,cap=capInfo(id),r=rows.find(x=>x.tid===id);
  assert.equal(b.fy,year);
  assert.equal(r.pay,cap.pay);
  assert.ok(Number.isFinite(r.pay)&&Number.isFinite(r.cap)&&r.cap>0);
  assert.ok(G.ownership.clubs[id]);
  const funds=finBuildRoom(id),left=ownerCapitalLeft(id);
  assert.equal(funds.available,Math.max(0,Math.floor(Math.min(spendable(id),left??Infinity))));
  const a={};
  for(const k of ['o','s','p']){
    const {a:allocation,u,left:balance}=b3Row(id,k);
    assert.ok([allocation,u,balance].every(Number.isFinite));
    assert.equal(balance+u,allocation);
    a[k]=balance;
  }
  assert.equal(signFunds(id),a.s);
  assert.equal(t.cash,before);
  out.push({id,name:tfull(t),...a,cap:r.cap,pay:r.pay,fac:funds.available});
}
assert.equal(calls,0,'financial views must not use main RNG');
console.log('PASS schedule',home.reduce((a,b)=>a+b),'games, 72 home and 72 away each, 4 divisions');
console.log('PASS',out.length,'clubs',3*out.length,'budget rows, league cap, facility balances, unique IDs');
console.log('Last two clubs',JSON.stringify(out.slice(-2)));
// The saved game is disposable in this process. Reject an overdrawn
// transfer and, if allowed, move exactly one million in each direction.
let moves=0,denied=0;
for(const t of G.teams){
  const id=t.id,s=signFunds(id),o=b3Left(id,'o'),c=ownerCapitalLeft(id),before=t.cash;
  assert.ok(ownerTransfer(id,'s','x',Math.max(s,0)+1));
  assert.equal(signFunds(id),s);
  assert.equal(ownerCapitalLeft(id),c);
  if(ownerTransferCheck(id,'s','x',1)){denied++;continue;}
  assert.equal(ownerTransfer(id,'s','x',1),'');
  assert.equal(signFunds(id),s-1);
  assert.equal(ownerCapitalLeft(id),c+1);
  assert.equal(b3Left(id,'o'),o);
  assert.equal(t.cash,before);
  assert.equal(ownerTransfer(id,'x','s',1),'');
  assert.equal(signFunds(id),s);
  assert.equal(ownerCapitalLeft(id),c);
  moves++;
}
assert.equal(moves+denied,20);
assert.equal(calls,0);
console.log('PASS transfers, rejected overdrafts 20, funded',moves,'blocked',denied);
// Separate controlled insolvency test. Deliberately replace the closing
// balances on a private copy. Exercise the last three slots at the
// boundaries and keep the former club's seasons and contracts intact.
const ids=[17,18,19],clubs=G.ownership.clubs,y=G.year;
const close=(season,cash)=>{
  G.year=season;G.day=dnum(season,10,31);
  const fins={};
  for(const t of G.teams){
    t.cash=cash[t.id]??9000;
    fins[t.id]={cash:t.cash,net:-5000,profit:-5000};
  }
  G.last={y:season,d:G.day,fins,tid:G.user};
  G.history.push(JSON.parse(JSON.stringify(G.last)));
};
const old=ids.map(id=>finClubId(id,y)),names=ids.map(id=>tfull(team(id)));
const frozen=()=>JSON.stringify([G.lg2,G.teams.map(t=>[t.id,t.city,t.born,t.loans,t.capOver]),G.cal.sched,
  // Simulated closings cross enlistments, returns and joining dates. Check
  // every signed player, including those away from the active roster.
  ids.map(id=>Object.values(G.players).filter(p=>p&&p.team===id)
    .map(p=>[p.id,p.team,p.contract,p.sal,p.extNext,p.joinY,p.mil,p.ntFrom,p.ntAway])),G.mgr,G.comp,G.myC]);
const capital=G.ownership.capital.length,contracts=frozen();
close(y,{17:-3000,18:-3000,19:-3000});
finReviewAnnual(y);finReviewAnnual(y);
assert.ok(ids.every(id=>clubs[id].review?.limit===3000));
G.year=y+1;G.day=dnum(y+1,7,1);
finReviewDaily();finReviewDaily();
assert.ok(ids.every(id=>clubs[id].review?.stage==='tender'));
assert.equal(G.ownership.capital.length,capital);
close(y+1,{17:-99,18:-2999,19:-3000});
const history=JSON.stringify(G.history);
finReviewAnnual(y+1);finReviewAnnual(y+1);
assert.deepEqual(ids.map(id=>clubs[id].reviewResult?.stage),['recovered','sold','replaced']);
assert.equal(history,JSON.stringify(G.history));
assert.equal(contracts,frozen());
assert.equal(G.ownership.capital.length,capital+2);
for(const [i,id] of ids.entries()){
  assert.equal(finClubId(id,y+1),old[i]);
  assert.equal(finClubId(id,y+2)===old[i],id!==19);
  assert.equal(tfull(team(id))===names[i],id!==19);
  assert.equal(clubs[id].history.filter(q=>q.kind==='tender'&&q.y===y+1).length,1);
}
assert.equal(G.teams.length,20);
assert.equal(new Set(G.teams.map(t=>finClubId(t.id,y+2))).size,20);
assert.equal(new Set(G.teams.map(t=>tfull(t))).size,20);
assert.equal(calls,0,'ownership review consumed main RNG');
console.log('PASS controlled recovery, sale and replacement in slots 18-20, no extra slot, two investments, preserved contracts and schedule');
`;
new Function('g','assert',fs.readFileSync(engine,'utf8')+'\n'+source)(data,assert);
