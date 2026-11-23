const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),engine=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');
const run=body=>new Function(engine+String.raw`
return (()=>{
withRng(1123366,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
`+body+'\n})();')();
const checks=[];
function check(name,fn){try{fn();checks.push({name,ok:true});console.log('PASS',name);}catch(e){checks.push({name,ok:false});console.error('FAIL',name,e.stack);}}
check('postseason bonus reaches result, history, season top/sum once',()=>{
 const x=run(String.raw`
 const C=FrontOfficeCore,U=uld(),e=cupAiEntries(1,'ul')[0];e.name='점수 검수';const why=ulSetDeck(e,'now');if(why)throw Error(why);const made=ulMakeLeague({seed:123});if(!made.ok)throw Error(made.msg);const L=made.league;
 const order=[1,2,0,3,4,5,6,7,8,9];L.sched=[];L.series=[];L.next=0;
 for(let a=0;a<10;a++)for(let b=a+1;b<10;b++){const aw=order.indexOf(a)<order.indexOf(b);L.series.push({r:1,a,b,g:Array.from({length:3},()=>aw?[3,1,9,0]:[1,3,9,0])});}
 L.post={seeds:[1,2,0,3],S:[],next:0,champ:0,runner:1};const R=ulFinish(),after=JSON.stringify(U),again=ulFinish();
 const results=['c','r','s',''].map(ps=>({ps,s:C.ulSeasonAdd2(null,'S1','시즌',{tier:0,rank:3,to:ps==='c'?1:0,ps})}));
 return {rank:R.rank,points:R.pts,bonus:R.psb,hist:U.hist.at(-1).pts,top:U.seas.top,sum:U.seas.sum,again,unchanged:after===JSON.stringify(U),results};
 `);
 assert.equal(x.rank,3);assert.deepEqual([x.points,x.bonus,x.hist,x.top,x.sum],[100,30,100,100,100]);assert.equal(x.again,null);assert.equal(x.unchanged,true);
 for(const row of x.results){const want=70+({c:30,r:10}[row.ps]||0);assert.equal(row.s.top,want);assert.equal(row.s.sum,want);}
});
check('BB and BB/9 exclude HBP; FIP retains HBP and old mixed rates stay unknown',()=>{
 const x=run(String.raw`const C=FrontOfficeCore,D={teams:[{key:'me',name:'검수',kind:'me'}],series:[],te:[0],bat:{},pit:{a:{key:'me:1',outs:483,h:110,bb:58,hbp:6,so:120,er:50,hr:12}}};const team=ulTeamStats(D).T[0],rates=C.ulPitRates(D.pit.a),old=C.ulPitRates({...D.pit.a,bbMixed:true});return {bb:team.bb,team:team.bb9,personal:rates.bb9,old:old.bb9,fip:C.ulFipRaw(D.pit.a)};`);
 assert.equal(x.bb,58);assert.equal(x.team,3.24);assert.equal(x.personal,3.24);assert.equal(x.old,null);assert.equal(x.fip,(13*12+3*(58+6)-2*120)/161);
});
check('real three-game exhibition preserves career and every main RNG draw, including exceptions',()=>{
 const x=run(String.raw`
 const decks=withRng(123,()=>cupAiEntries(2,'ul')),saved=JSON.stringify(G),main=FO_RNG,random=FrontOfficeCore.createSeededRandom(778),draws=[];FO_RNG=()=>{const v=random();draws.push(v);return v;};
 const exhibition=ulExhibit(decks[0],decks[1]),used=draws.length,same=JSON.stringify(G)===saved,restored=FO_RNG!==main,game=cupMatch(decks[0],decks[1],{cup:'control',best:3,all:1,tie:1}),after=JSON.stringify(game),afterDraws=draws.slice();
 const replay=FrontOfficeCore.createSeededRandom(778),controlDraws=[];FO_RNG=()=>{const v=replay();controlDraws.push(v);return v;};const control=cupMatch(decks[0],decks[1],{cup:'control',best:3,all:1,tie:1});
 const beforeError=FO_RNG,original=cupMatch;let threw=false;cupMatch=()=>{R();throw Error('expected exhibition failure');};try{ulExhibit(decks[0],decks[1]);}catch(e){threw=e.message==='expected exhibition failure';}finally{cupMatch=original;}
 return {ok:exhibition.ok,games:exhibition.keys?.length,used,same,restored,after,control:JSON.stringify(control),afterDraws,controlDraws:controlDraws.slice(0,afterDraws.length),exceptionRestored:FO_RNG===beforeError,threw,errorDraws:controlDraws.length-afterDraws.length};
 `);
 assert.equal(x.ok,true);assert.equal(x.games,3);assert.equal(x.used,0);assert.equal(x.same,true);assert.equal(x.restored,true);assert.equal(x.after,x.control);assert.deepEqual(x.afterDraws,x.controlDraws);assert.equal(x.threw,true);assert.equal(x.exceptionRestored,true);assert.equal(x.errorDraws,0);
});
assert.equal(checks.filter(x=>!x.ok).length,0,'Ladder report regressions');
