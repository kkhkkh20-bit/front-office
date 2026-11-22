/* Real post-game publication boundaries; optional baseline proves unchanged RNG and non-news state. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),body=String.raw`
if(shared){G=JSON.parse(shared);worldReset();}else withRng(359,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
G.tut={done:true,step:99};G.medSet=true;const snapshot=JSON.stringify(G),out=[];
const cases=[
 ['win',2,[7,1],3],['loss',-2,[1,7],-3],['win ends losses',-4,[7,1],1],['loss ends wins',4,[1,7],-1],
 ['tie ends wins',4,[3,3],0],['tie ends losses',-4,[3,3],0],['old save without streak',null,[7,1],1],
 ['away win',2,[1,7],3,'away'],['postseason',4,[7,1],4,'post'],['close win',2,[2,1],3],['one run loss',-2,[1,2],-3]
];
for(const [name,st,score,expected,mode]of cases){G=JSON.parse(snapshot);worldReset();G.day=mode==='post'?G.cal.end+2:G.cal.open+10;G.ps=mode==='post'?{done:false,round:'po',res:{}}:null;G.news=[];if(st==null)delete G.sea.streak;else G.sea.streak=st;prInit();const op=G.teams.find(t=>t.id!==G.user).id,away=mode==='away',rec={day:G.day,home:away?op:G.user,away:away?G.user:op,hs:score[0],as:score[1],box:null};const delta=away?rec.as-rec.hs:rec.hs-rec.as;rec.res=delta>0?'승':delta<0?'패':'무';
 const value=withRng(359,()=>{const seeded=FO_RNG;let calls=0;FO_RNG=()=>{calls++;return seeded();};prAfterGame(rec);const used=calls;FO_RNG=seeded;const next=Array.from({length:6},()=>R()),state=JSON.parse(JSON.stringify(G)),news=state.news;delete state.news;return {name,expected,run:G.sea.streak,news,state,next,calls:used};});out.push(value);}
/* Same-date real publisher calls must retain each game's number, without a new save field. */
G=JSON.parse(snapshot);worldReset();G.day=G.cal.open+10;G.ps=null;G.news=[];G.sea.streak=4;const op=G.teams.find(t=>t.id!==G.user).id;
const dhEffect=withRng(359,()=>{const seeded=FO_RNG;let calls=0;FO_RNG=()=>{calls++;return seeded();};for(const dh of [1,2])prAfterGame({day:G.day,dh,home:G.user,away:op,hs:7,as:1,res:'승',box:null});const used=calls;FO_RNG=seeded;const next=Array.from({length:6},()=>R()),state=JSON.parse(JSON.stringify(G)),news=state.news;delete state.news;return {state,news,next,calls:used};});out.push({name:'doubleheader',run:G.sea.streak,titles:G.news.map(n=>n.t),saved:JSON.parse(JSON.stringify(G.news)).map(n=>n.t),...dhEffect});
return {cases:out,world:snapshot};`;
function run(file,shared){return new Function('shared',fs.readFileSync(file,'utf8')+'\n'+body)(shared);}
const result=run(process.env.STREAK_ENGINE||path.join(root,'dist/engine.js')),current=result.cases;
for(const c of current){if(c.name==='doubleheader'){assert.equal(c.run,6);assert.ok(c.titles.some(t=>t.startsWith('5연승 · ')));assert.ok(c.titles.some(t=>t.startsWith('6연승 · ')));assert.deepEqual(c.saved,c.titles);}else{assert.equal(c.run,c.expected,c.name+' post-game counter');const interview=c.news.filter(n=>n.t.includes(' 감독 '));for(const n of interview){if(c.name==='postseason'||Math.abs(c.expected)<2)assert.doesNotMatch(n.t,/^\d+연[승패] · /);else assert.ok(n.t.startsWith(Math.abs(c.expected)+'연'+(c.expected>0?'승':'패')+' · '),c.name+' headline '+n.t);}if(['win','loss','away win'].includes(c.name))assert.ok(interview.length,c.name+' actual interview publication');}console.log('PASS boundary',c.name);}
if(process.env.STREAK_BASE_ENGINE){const base=run(process.env.STREAK_BASE_ENGINE,result.world).cases;for(let i=0;i<base.length;i++){const a=base[i],b=current[i];assert.equal(b.calls,a.calls,a.name+' main RNG calls');assert.deepEqual(b.next,a.next,a.name+' following RNG values');assert.deepEqual(b.state,a.state,a.name+' non-news save state');assert.equal(b.news.length,a.news.length,a.name+' publication count');}console.log('PASS exact baseline RNG calls/next values, publication counts and all non-news save state');}
console.log('Streak boundaries passed:',current.length);
