/* Isolated sensitivity tests. Choose the highest allowed rate each year,
   independently recompute the affordable steps and audit TV redistribution.
   node tools/check-finance-pressure-1215.cjs [path/to/engine.js] */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const engine=fs.readFileSync(process.argv[2]||path.resolve(__dirname,'../dist/engine.js'),'utf8');
const sample=String.raw`
const f1214Book=(total,extra=0)=>({
  inc:[['입장 수입',total-10000],['중계권 배분',8000],['스폰서',1000],['유니폼·상품 판매',1000],
    ['스폰서 성과 보너스',extra],['포스팅 이적료',extra],['포스트시즌 배당금',extra],['모기업 지원(적자 보전)',extra]],
  exp:[['국내 선수 연봉',14000],['외국인 선수 연봉',3500],['구단 운영비',24000],['FA·다년 계약금',9000],
    ['보상금·양도금 지급',4000],['경쟁균형세',500],['모기업 광고·후원 조정',2000]],
  ownRev:total+3*extra,cash:1000,tax:500,debt:200
});
const f1214History=(year,total)=>{
  const record=y=>({y,fins:Object.fromEntries(G.teams.map(t=>[t.id,f1214Book(total,5000)]))});
  G.startY=2026;G.year=year;G.last=record(year);G.history=[record(year-1),G.last];
};

// Evaluate each full 100-year path, including consecutive-raise restrictions.
G={teams:Array.from({length:10},(_,i)=>({id:i})),capY:{},ecoFix:15873,assoc:{cmt:[]}};
function reset(){G.capY={};G.ecoFix=15873;G.assoc.cmt=[];G.last=null;G.history=[];}
const rows=[];
for(const recurring of [30000,38000,39500,40000,40500,41000,42000,45000,50000,54000,58000,65000,80000,100000]){
  reset();
  const rates=[],actual=[];let last=0,lastY=2028;
  for(let y=2029;y<=2128;y++){
    f1214History(y-1,recurring);
    const lim=cmtLimits(y);
    const v=Math.round(lim.cap*(1+lim.lim));
    assert(lim.income===recurring&&lim.cap<=v&&v<=Math.floor(capOf(2026)*1.8));
    assert([0,.02,.03,.05].includes(lim.lim));
    if(last>=.03||lim.cap>=1.5*14397)assert(lim.lim<=.02);
    if(v>lim.cap){assert(v<=Math.floor(recurring*.4));lastY=y;}
    G.capY[y]=v;G.assoc.cmt.unshift({y,held:true,fin:lim.lim});
    rates.push(lim.lim);actual.push(v);last=lim.lim;
    assert.equal(ecoIdx(y),15873/14397);
  }
  rows.push({recurring,first:rates[0],cap2029:actual[0],cap2038:actual[9],cap2048:actual[19],final:actual.at(-1),raised:rates.filter(Boolean).length,lastY});
}
// Find each income cut-off in half-million increments.
reset();
const boundaries=[];
let prev=null;
for(let i=76000;i<=86000;i++){
  f1214History(2028,Math.floor(i/2));
  if(i%2)for(const c of G.teams)G.last.fins[c.id]=f1214Book(Math.ceil(i/2),5000);
  const L=cmtLimits(2029);
  assert.equal(L.income,i/2);
  if(prev!==L.lim)boundaries.push({start:i/2,lim:L.lim,result:Math.round(L.cap*(1+L.lim))});
  assert(prev==null||L.lim>=prev); prev=L.lim;
}
// Independently price steps with incomplete accounts and legacy caps.
let state=13231;
function scratchInt(max){state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state/4294967296*max);}
let checked=0,ceilings=0;
for(let i=0;i<5000;i++){
  const cap=12000+scratchInt(20000), leagueSize=8+scratchInt(13);
  G.teams=Array.from({length:leagueSize},(_,id)=>({id}));
  G.capY={2029:cap};G.assoc.cmt=[{held:true,y:2029,fin:scratchInt(6)/100}];
  const eligible=[];
  f1214History(2029,46000);
  for(const club of G.teams){
    let total=0,valid=true;
    for(const h of G.history){
      const fixed=12500+scratchInt(100000);
      h.fins[club.id]=f1214Book(fixed,100000+scratchInt(1000000));
      if(scratchInt(7)===0){delete h.fins[club.id];valid=false;}
      total+=fixed;
    }
    if(valid)eligible.push(total/2);
  }
  eligible.sort((a,b)=>a-b);
  const N=eligible.length;
  const median=N/leagueSize>=.75?(eligible[(N-1)>>1]+eligible[N>>1])/2:null;
  const max=cap/14397>=1.5||G.assoc.cmt[0].fin>=.03?.02:.05;
  const budget=median==null?Infinity:Math.floor(median*.40);
  const expect=[0,.02,.03,.05].filter(r=>r<=max&&Math.round(cap*(1+r))<=Math.min(Math.floor(14397*1.8),budget)).at(-1)||0;
  const L=cmtLimits(2030);
  assert.equal(L.income,median);
  assert.equal(L.lim,expect);
  if(L.lim<max)ceilings++;
  checked++;
}

// Restart the local deterministic stream for a separate sample of TV deals.
state=13231;
let excluded=0,nClub=0,ineligible=0,active=0,nFuzzy=0;
for(let i=0;i<25000;i++){
  const N=8+scratchInt(13), d={from:2032,to:2034,pool:100+scratchInt(300000),balance:1}, same=scratchInt(10)===1;
  G={teams:Array.from({length:N},(_,j)=>({id:2*j+1,market:scratchInt(250)/100}))};
  f1214History(2031,42000);
  const missing=new Set();
  const top=scratchInt(80000)+12500;
  for(const t of G.teams){
    const q=scratchInt(3)===0?scratchInt(2000000):scratchInt(3)===0?top:top+scratchInt(13);
    for(const h of G.history){
      h.fins[t.id]=f1214Book(same?top:q+scratchInt(2)+11000,scratchInt(1000000));
      if(scratchInt(10)===0){delete h.fins[t.id];missing.add(t.id);}
    }
  }
  const B=finRightsBalance(2032,d), S=G.teams.map(t=>broadcastShare(t.id,2032,d,B));
  assert.equal(sum(S),d.pool); assert(S.every(x=>x>=0&&Number.isInteger(x)));
  assert.equal(!!B,N-missing.size>=Math.ceil(N*.75));
  if(B){
        const rows=Object.values(B.byTeam);
        assert.equal(rows.length,N-missing.size);assert.equal(sum(rows.map(x=>x.delta)),0);
        assert.equal(sum(rows.map(x=>Math.max(0,x.delta))),B.pool);
        for(const {delta,local} of rows){
            assert(delta>=-B.maxOut&&delta<=B.maxIn);
            if(delta)assert.equal(Math.sign(delta),Math.sign(B.avg-local));
            if(same)assert.equal(delta,0);
        }
        if(B.pool)active++;
        for(const id of missing){assert(!B.byTeam[id]);excluded++;}
        nFuzzy+=rows.length;
  }else ineligible++;
  nClub+=N;
}
return {rows,boundaries,checked,ceilings,rights:{nClub,active,excluded,ineligible,nFuzzy}};
`;
const result=new Function('assert',engine+'\n'+sample)(assert);
console.log(JSON.stringify(result,null,2));
