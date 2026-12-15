/* Inspect consecutive end-of-December saves in the checkpoint directory of
   a completed measure-longrun-1212.cjs campaign. No engine or RNG required.
   node tools/report-club-resolution-1215.cjs REPORT.json CHECKPOINTS */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const [file,checkpoints]=process.argv.slice(2);
const data=JSON.parse(fs.readFileSync(file,'utf8'));
assert(data.complete&&data.runs.length===data.seeds.length,'incomplete report');
const total=rows=>rows.reduce((s,[,v])=>s+v,0);
const result={clubSeasons:0,netLosses:0,negativeCash:0,shortfalls:0,opened:0,recovered:0,
  sold:0,replaced:0,stillOpen:0,followed:0,covered:0,cases:[]};
for(const run of data.runs){
  const prior=new Map();
  assert(run.complete&&run.rows.length===data.seasons);
  for(const {year:y,extension,regular} of run.rows){
    const name='seed-'+run.seed+'-'+y+'.json.gz';
    const G=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(checkpoints,name))));
    const O=G.ownership;
    assert.equal(G.last.y,y);
    assert.equal(O.lastAnnual,y);
    // Winter expansion teams without a season must not appear in these books.
    const slots=new Set(extension.books.map(x=>x.id));
    assert.equal(slots.size,extension.books.length,name);
    assert.deepEqual(slots,new Set(regular.teams.filter(t=>t.w+t.l+t.t>0).map(t=>t.tid)),name);
    assert.deepEqual(slots,new Set(Object.keys(G.last.fins).filter(k=>G.last.fins[k]).map(Number)),name);
    for(const id of prior.keys())assert.ok(slots.has(id),name+' lost league slot '+id);
    const historyBook=G.history.find(h=>h.y===y);
    assert.equal(new Set(O.capital.map(c=>c.id)).size,O.capital.length,name+' duplicate investment');
    for(const {id,book:f} of extension.books){
      const ctx=name+' team '+id;
      const prev=prior.get(id),s=O.clubs[id];
      assert.equal(f.cash,G.last.fins[id].cash,ctx);
      assert.equal(f.cash,historyBook.fins[id].cash,ctx);
      const net=total(f.inc)-total(f.exp);
      const finalCash=f.cash0+net-f.loanRep-f.sweep-f.div+(f.loanNew||0)-(f.loanPre||0);
      assert.ok(Math.abs(f.net-net)<.0001&&Math.abs(f.cash-finalCash)<.0001,ctx+' cash ledger');
      const fiscal=O.capital.filter(x=>x.tid===id&&(x.fy??x.y)===y);
      assert.equal(f.capital,fiscal.reduce((sum,x)=>sum+x.amount,0),ctx+' fiscal investment');
      // Look up the signed payment from last year's decision. Cash before
      // the buyer arrived can be fractional. The trigger uses round(cash),
      // while the ledger must retire the exact amount once, in the next FY.
      const paid=prev?.investment,covered=paid?Math.min(paid.amount,Math.max(0,-paid.cashBefore)):0;
      assert.equal(f.covered??0,covered,ctx+' predecessor deficit applied once');
      assert.equal(historyBook.fins[id].covered??0,covered,ctx+' prior-year settlement ledger');
      result.covered+=covered;
      if(prev?.investment){
        const entries=fiscal.filter(x=>x.id===prev.investment.id);
        assert.equal(entries.length,1,ctx+' carried investment');
        assert.equal(entries[0].amount,prev.investment.amount,ctx);
        result.followed++;
      }
      const cash=Math.round(f.cash),gap=Math.max(-cash,0);
      result.clubSeasons++;
      if(Math.round(f.net)<0)result.netLosses++;
      if(cash<0)result.negativeCash++;
      if(gap>=100)result.shortfalls++;
      const history=s.history.filter(h=>h.y===y);
      const logged=k=>history.filter(h=>h.kind===k).length;
      const decision=s.reviewResult?.y===y?s.reviewResult:null;
      const acq=fiscal.length>0;
      let investment=null;
      const qualifies=gap>=3000||gap>=100&&prev?.gap>=100&&!prev.resolved&&!acq;
      if(prev?.review){
        const limit=Math.min(3000,Math.max(500,prev.gap));
        const stage=gap<100?'recovered':gap>=limit?'replaced':'sold';
        assert.equal(decision?.id,prev.review.id,ctx);
        assert.equal(decision.stage,stage,ctx);
        assert.equal(decision.gap,gap,ctx);
        assert.equal(decision.limit,limit,ctx);
        assert.equal(logged('tender'),1,ctx);
        assert.equal(logged('bankrupt'),Number(stage==='replaced'),ctx);
        assert.equal(logged('successor'),Number(stage==='replaced'),ctx);
        assert.equal(logged('acquired'),Number(stage==='sold'),ctx);
        assert.equal(logged('recovered'),Number(stage==='recovered'),ctx);
        const capital=O.capital.filter(x=>x.id===decision.id+':buyer');
        assert.equal(capital.length,Number(stage!=='recovered'),ctx);
        if(capital.length){
          const c=investment=capital[0];
          assert.equal(decision.debt,f.debt,ctx+' outstanding debt');
          assert.equal(c.tid,id,ctx);
          assert.equal(c.fy,y+1,ctx);
          assert.equal(c.cashBefore,f.cash,ctx+' closing balance');
          assert.equal(c.cashAfter,c.cashBefore+c.amount,ctx);
          assert.equal(decision.balance,c.cashAfter,ctx+' opening cash');
          assert.equal(c.amount,decision.amount,ctx);
          assert(c.cashAfter>=0&&c.amount>0,ctx);
        }
        const rows=(s.successors||[]).filter(x=>x.fromYear===y+1);
        assert.equal(rows.length,Number(stage==='replaced'),ctx);
        if(rows.length){
          assert.equal(rows[0].caseId,decision.id,ctx);
          assert.notEqual(rows[0].clubId,rows[0].oldClubId,ctx);
        }
        result[stage]++;
        result.cases.push({seed:run.seed,year:y,id,stage,initialGap:prev.gap,gap,limit,capital:decision.amount??0,balance:investment?.cashAfter??null});
      }else assert(!decision,ctx);
      const open=!!(!decision&&qualifies);
      assert.equal(!!s.review,open,ctx);
      assert.equal(logged('review'),Number(open),ctx);
      if(open){
        assert.equal(s.review.opened,y,ctx);
        assert.equal(s.review.due,y+1,ctx);
        assert.equal(s.review.initialGap,gap,ctx);
        result.opened++;
      }
      prior.set(id,{gap,review:s.review,resolved:!!decision,investment});
    }
  }
  result.stillOpen+=[...prior.values()].filter(r=>r.review).length;
}
assert.equal(result.opened,result.stillOpen+result.recovered+result.sold+result.replaced);
console.log(JSON.stringify(result,null,2));
