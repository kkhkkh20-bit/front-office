/* Controlled winter exercise. Use identical end-of-season saves produced by
   observe-finance-1214.js. Run the real close, extensions and FA market in
   isolation for 21 days. No roster, ratings, budget or offer edits.
   Compare with whole careers separately. No game save is overwritten.
   node tools/replay-market-1215.cjs CHECKPOINTS ENGINE OUT [seed-year regex] */
'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path'),assert=require('node:assert/strict');
const [dir,engine,out,pattern='.']=process.argv.slice(2);
const body=String.raw`
G=snapshot.game;
let calls=snapshot.calls,state=(seed+Math.imul(calls,0x6D2B79F5))|0;
FO_RNG=()=>{calls++;state=(state+0x6D2B79F5)|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const spy=fn=>{const n=calls,x=fn();assert.equal(calls,n,'Observer consumed main draw');return x;};
const year=G.year,ext=[],bids=[],market=[],offers=[],invites=[],neg=[],oversight=[];
const origExt=aiExtensions,origNeg=aiExtNeg,origBid=faRzOfferSet,origInterest=faRzInterest;
const classify=p=>({id:p.id,o:ovr(p),age:p.age,service:faSvc(p)-(p.svc||0),war:faExpWar(p),lastYear:!!(p.faC||p.ext)});
aiExtNeg=function(p,t,years,room){
  const x=origNeg.apply(this,arguments);
  neg.push({tid:t.id,id:p.id,years,accepted:!!x,annual:x?.a});
  return x;
};
aiExtensions=function(all,only){
  const watch=spy(()=>all.filter(p=>p.team!=null&&p.team!==ME()&&(only==null||p.team===only)&&!p.foreign&&!p.ys&&!p.extNext&&!p.prospect&&
    ((p.faC||p.ext)?p.yrs===1:faSvc(p)-(p.svc||0)<=1&&faSvc(p)-(p.svc||0)>=0)).map(p=>({...classify(p),tid:p.team,cash:team(p.team).cash,sal:p.sal})));
  const n=origExt.apply(this,arguments);
  for(const x of watch){
    const p=G.players[x.id];
    ext.push({...x,attempts:neg.filter(j=>j.id===x.id).length,annual:p.extNext?.annual,years:p.extNext?.years});
  }
  return n;
};
faRzInterest=function(p,t,B,day){
  const was=!!G.fa.rz?.it?.[p.id]?.[t.id],r=origInterest.apply(this,arguments);
  if(!was&&G.fa.rz?.it?.[p.id]?.[t.id])invites.push({id:p.id,tid:t.id,day:day-G.fa.openDay});
  return r;
};
faRzOfferSet=function(p,t,a,y,day,kind,ev){
  const prev=G.fa.ai[p.id]?.[t.id],prior=prev?.annual,was=!!prev;
  const r=origBid.apply(this,arguments),o=G.fa.ai[p.id]?.[t.id],d=day-G.fa.openDay;
  if(r){
    const x={day:d,id:p.id,tid:t.id,kind,was,prior,annual:o.annual,years:o.years};
    bids.push(x);
    if(kind==='raise'&&was)assert.ok(o.annual>prior,'a raise must improve the live offer');
  }
  return r;
};
settlement();
for(const t of G.teams){
  const s=G.ownership?.clubs?.[t.id],f=G.last.fins[t.id];
  oversight.push({id:t.id,cash:f.cash,stage:s?.review?.stage||(s?.reviewResult?.y===year?s.reviewResult.stage:null)});
}
G.day=Math.max(G.day,dnum(year,11,1));offseason();
G.day=Math.max(G.day,dnum(year,11,2));faAnnounce();
const F=G.fa;
spy(()=>{for(const id of F.pool){
  const p=G.players[id];if(!p||p.foreign||p.team!=null)continue;
  market.push({...classify(p),home:p.faFrom,grade:p.faGrade,ask:p.ask?.annual,years:p.ask?.years});
}});
const exposure=[];
// Recompute exposure from raw proposals independently of the holds in
// the game. Include every live candidate, honoring external signing limits.
// A club-day must fit both the signing budget and one joint top 40.
function measureOffers(day){
  if(F.closed)return;
  for(const t of G.teams){
    const tid=t.id;
    if(tid===ME())continue;
    const live=Object.entries(F.ai).flatMap(([pid,book])=>{
      const p=G.players[pid],a=book?.[tid];
      if(!p||p.team!=null||p.foreign||!a||a.rej||!F.pool.includes(p.id))return [];
      if(p.faFrom!==tid&&faOutN(tid)>=faCapLimit(F))return [];
      const b=a.terms||aiFaSplit(p,a),bonus=b.bonus||0;
      const pay=(b.annual||0)+Math.round(bonus/Math.max(1,a.years||1));
      const comp=p.faFrom===tid?0:Math.round((p.faPrevSal??p.sal??0)*(COMP[p.faGrade]?.cash||0));
      return [{pid:p.id,pay,bonus,comp:a.snt?Math.max(0,Math.round(a.snt.ret||0)):comp}];
    });
    if(!live.length)continue;
    const s=sponSeason(),post=postCapOut(tid,s),X=post.ids.size?post.ids:null;
    const y0=sponSeason(),nxt=s>y0||preSeason(s),pool=nxt?domPayNext(tid,s):domPayOf(tid);
    const add=new Map(live.map(v=>[v.pid,v.pay]));
    const cb=q=>q.capB&&q.ctT===q.team&&q.capB.until>=G.year?q.capB.a:0;
    const val=q=>add.has(q.id)?add.get(q.id):nxt?salNext(q)+capBAt(q,s):q.sal+cb(q);
    const fid=franFromPayroll(tid,pool,val,nxt?s:null,X,[...add.keys()]),L=[];
    for(const p of pool){
      if(add.has(p.id)||X?.has(p.id)||(nxt?p.draft?.y===s-1:isRookie(p)))continue;
      L.push(capAmt(p,tid,val(p),fid));
    }
    L.push(...capDeadA(tid,nxt?s:G.year));
    for(const x of live){
      const p=G.players[x.pid];
      if(nxt?p.draft?.y===s-1||milCapOut(p,s):isRookie(p)||milServing(p))continue;
      L.push(x.pay*(x.pid===fid?.5:1));
    }
    const pay=sum(L.sort((a,b)=>b-a).slice(0,40)),now=capPayWith(tid,null,null,s,X).tot;
    if(live.length===1)assert.equal(pay,capPayWith(tid,live[0].pid,live[0].pay,s,X).tot);
    const r=team(tid).b3,allow=r?.fy===s?b3Allow(tid,r):null,limit=allow?.p??null;
    const cash=allow?Math.round(allow.s)-Math.round(r.uS+faCompReserve(tid)):spendable(tid);
    const need=sum(live.map(v=>v.bonus+v.comp)),cap=!!aiCapTake(tid,pay,now,s)?.hard;
    if(typeof faOpenBids==='function'&&limit!=null){
      assert.equal(faCashHeld(tid),need,'raw offers must match signing holds');
      assert.equal(faCapPledges(tid,null,null,s,X).tot,pay,'combined top 40');
    }
    const over=need>cash&&need>0||limit!=null&&pay>limit||cap;
    exposure.push({tid,day,count:live.length,cash,need,pay,limit,cap,over,ids:live.map(v=>v.pid)});
  }
}
function reply(){
  for(let i=0;i<150;i++){
    const a=faFinalWait();
    if(a){
      const turn=a.q.turn||0;faFinalAnswer(a.p.id,'keep');
      if(faFinalRecord(a.p.id)?.q.turn===turn)faFinalAnswer(a.p.id,'drop');
      continue;
    }
    const b=faLastLookWait();
    if(b){faLastLookDrop(b.p.id);continue;}
    return;
  }
  throw Error('unanswered decision');
}
for(let i=0;i<21&&!F.closed;i++){
  G.day=F.openDay+i;reply();faDay(G.day);reply();spy(()=>measureOffers(i));
  for(const [id,book] of Object.entries(F.ai))for(const [tid,o] of Object.entries(book)){
    if(!o)continue;
    const prev=offers.findLast(x=>x.id===+id&&x.tid===+tid);
    if(!prev||prev.annual!==o.annual||prev.years!==o.years)offers.push({id:+id,tid:+tid,day:i,annual:o.annual,years:o.years});
  }
}
for(const x of market){
  const p=G.players[x.id],A=bids.filter(b=>b.id===x.id);
  x.bidders=new Set(A.map(b=>b.tid)).size;
  x.competitive=A.filter(b=>b.kind==='raise').length;
  x.raised=A.filter(b=>b.was&&b.kind==='raise').length;
  x.signed=p?.team!=null;
  x.winner=x.signed?p.team:null;
  x.value=x.signed?p.sal+(p.capB?.a||0):null;
}
return {seed,year,ext,market,bids,invites,offers,neg,oversight,exposure};
`;
const run=new Function('snapshot','seed','assert',fs.readFileSync(engine,'utf8')+'\n'+body),rows=[];
for(const file of fs.readdirSync(dir).sort()){
  const name=file.match(/^seed-(\d+)-pre-(\d{4})\.json\.gz$/);
  if(!name||!new RegExp(pattern).test(name[1]+'-'+name[2]))continue;
  const row=run(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir,file)))),+name[1],assert);
  rows.push(row);
  const top=x=>x.age<=33&&(x.o>=60||x.o>=54&&x.war>=3||x.war>=4);
  const stars=row.market.filter(top),ext=row.ext.filter(top);
  console.log(name[1],name[2],JSON.stringify({ext:ext.length,signed:ext.filter(x=>x.years).length,fa:row.market.length,
    stars:stars.map(x=>[Math.round(x.o),x.bidders,x.competitive,x.raised]),review:row.oversight.filter(x=>x.stage)}));
  fs.writeFileSync(out,JSON.stringify(rows));
}
assert.ok(rows.length,'No checkpoint selected');
