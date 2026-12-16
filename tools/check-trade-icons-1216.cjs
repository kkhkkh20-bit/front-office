// Synthetic rosters only. Run against the built engine.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
new Function('assert',fs.readFileSync(path.join(__dirname,'../dist/engine.js'),'utf8')+String.raw`
DEMO.on=false;FO_RNG=FrontOfficeCore.createSeededRandom(1216);newGame(6);
G.day=G.cal.open;G.rosterSet={y:G.year};
const p=domestic(2)[0],u=domestic(G.user)[0];
delete p.fr;p.pers={loy:18};
p.isP=false;p.hist=Array.from({length:7},(_,i)=>({src:'import',t:2,lvl:'1군',y:G.year-i-1,g:100}));
assert.equal(tradeClubProtected(p),false);
p.isP=true;p.hist.forEach(h=>{h.g=55;h.outs=380;});
assert.equal(tradeClubProtected(p),false);
p.hist[0].outs+=40;assert.ok(tradeClubProtected(p));
p.hist[0].outs-=40;p.hist[0].g+=15;assert.ok(tradeClubProtected(p));
p.isP=false;p.hist.forEach(h=>h.g=143);
const deal={from:G.user,to:2,give:[u.id],get:[p.id],cash:0,pk:pkNorm(null)};
assert.ok(tradeClubProtected(p));
p.aiListed=true;
for(const path of ['ai','offer','user']){
  const r=tradeLegal(deal,{path});
  assert.ok(!r.ok&&r.msg.includes('대표하는 선수'),path);
}
assert.match(triLegal({a:2,b:3,legs:[{pid:p.id,to:3}]}).msg,/대표하는 선수/);
assert.equal(tradeEligible(p,{ntc:false,recent:false,healthy:false}),false);
p.hist[0].g=300;p.hist[6].lvl='2군';assert.equal(tradeClubProtected(p),false);
p.rsFran={n:7,y:G.year,t:2};assert.ok(tradeClubProtected(p));
p.team=3;assert.equal(tradeClubProtected(p),false);
p.fr={tid:3};assert.ok(tradeClubProtected(p));
u.fr={tid:G.user};assert.ok(tradeClubProtected(u));
deal.get=[];
assert.match(tradeLegal(deal,{path:'offer'}).msg,/대표하는 선수/);
assert.doesNotMatch(tradeLegal(deal,{path:'user'}).msg||'',/대표하는 선수/);
u.listed=true;assert.equal(tradeClubProtected(u),false);
u.noTrade=true;assert.ok(tradeClubProtected(u));
console.log('PASS imported seasons, listing, NFS, club change, AI, incoming, direct and three-team deals');
`)(assert);
