/* Paired league schedule sample. Fixed healthy rosters isolate preferred-play effects;
   both passes play the same fixtures/side-stream seeds and rotate starters. No fake stats.
   Usage: node tools/measure-play-styles-1211.cjs [games=720] [output.json]
   Neither this harness nor the compatibility switch changes the stored baseline. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),games=+(process.argv[2]||720);assert.ok(Number.isSafeInteger(games)&&games>0);
const pitch=Number(process.env.STYLE_PITCH_ENGINE||0);assert.ok([0,1].includes(pitch));
const run=new Function('games','pitch',fs.readFileSync(path.join(root,'dist/engine.js'),'utf8')+String.raw`
PITCH_ENGINE=pitch;DEMO.on=false;withRng(1211,()=>{buildWorld({});claimTeam(6);});wpsMigrate();G.entryY=G.year;for(const t of G.teams)setEntry(t.id);
const allLeague=Object.values(G.players).filter(p=>p.team!=null&&G.teams.some(t=>t.id===p.team&&!t.indie)),initialHealth={players:allLeague.length,injuredAtStart:allLeague.filter(p=>p.injOut>0).length,nonzeroFat:allLeague.filter(p=>(p.fat||0)>0).length};
const initial=JSON.stringify(G),natural=playStyles,league=Object.values(G.players).filter(p=>p.team!=null&&!p.isP&&!p.prospect&&G.teams.some(t=>t.id===p.team&&!t.indie));
const ids=league.map(p=>p.id),traits=Object.fromEntries(league.map(p=>[p.id,natural(p)])),counts={},sizes=[0,0,0,0];
for(const p of league){sizes[natural(p).length]++;for(const k of natural(p))counts[k]=(counts[k]||0)+1;}
const fixtures=[];for(let d=G.cal.open;d<=G.cal.end&&fixtures.length<games;d++)for(const [h,a] of G.cal.sched[d]||[])if(fixtures.length<games)fixtures.push([d,h,a]);
if(fixtures.length<games)throw Error('Sample exceeds one league schedule');
function measure(on){
  G=JSON.parse(initial);PLAYER_STYLES=1;playStyles=on?natural:()=>[];
  const P=Object.fromEntries(ids.map(id=>[id,{pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,sf:0,sb:0,cs:0,e:0,bip:0,pull:0,oppo:0,fdOut:0,fdE:0}]));let runs=0;
  for(const [day,h,a] of fixtures){G.day=day;const g=withRng(rngHash('styles-season1211',day,h,a),()=>simGame(day,h,a,false,{pitchRecords:false}));runs+=g.score.h+g.score.a;
    for(const s of [g.S.h,g.S.a]){
      if(s.rot!=null)team(s.tid).rot=s.rot;
      for(const [id,x] of s.box){const p=P[id];if(!p)continue;for(const k of ['pa','ab','h','d','tr','hr','bb','hbp','so','sf','sb','cs','e'])p[k]+=x[k]||0;}
      for(const [id,rows] of s.fd||[]){const p=P[id];if(!p)continue;for(const r of Object.values(rows)){p.fdOut+=r.po||0;p.fdE+=r.e||0;}}
    }
    for(const r of g.pbp){const p=P[r[1]],a=r[19]?.[0],b=G.players[r[1]],pit=G.players[r[2]];if(!p||a==null)continue;
      const side=bipSide(b,pit);p.bip++;if(side==='R'?a<-15:a>15)p.pull++;if(side==='R'?a>15:a<-15)p.oppo++;
    }
    playStyleGameStats(g.S,g.pbp);
  }
  for(const id of ids)Object.assign(P[id],G.players[id].playStyleStats||{});
  const sum=list=>{const x={};for(const id of list)for(const [k,v] of Object.entries(P[id]))if(k!=='y'&&typeof v==='number')x[k]=(x[k]||0)+v;return x;};
  const rates=x=>{const pa=x.pa||0,ab=x.ab||0,ob=ab+(x.bb||0)+(x.hbp||0)+(x.sf||0), tb=(x.h||0)+(x.d||0)+2*(x.tr||0)+3*(x.hr||0);
    return {...x,avg:ab?x.h/ab:null,ops:ab&&ob?(x.h+x.bb+x.hbp)/ob+tb/ab:null,bbRate:pa?x.bb/pa:null,kRate:pa?x.so/pa:null,
      ppa:pa?(x.pitches||0)/pa:null,firstAvg:x.firstAB?(x.firstH||0)/x.firstAB:null,pullRate:x.bip?(x.pull||0)/x.bip:null,oppoRate:x.bip?(x.oppo||0)/x.bip:null,
      buntRate:x.buntTry?(x.buntOK||0)/x.buntTry:null,runRate:x.runChances?(x.runTry||0)/x.runChances:null,runOutRate:x.runTry?(x.runOut||0)/x.runTry:null};};
  const byTrait={};for(const k in PLAY_STYLE){const yes=ids.filter(id=>traits[id].includes(k)),no=ids.filter(id=>!traits[id].includes(k));byTrait[k]={n:yes.length,with:rates(sum(yes)),without:rates(sum(no))};}
  return {games:fixtures.length,runs,overall:rates(sum(ids)),byTrait,byPresence:{with:rates(sum(ids.filter(id=>traits[id].length))),without:rates(sum(ids.filter(id=>!traits[id].length)))}};
}
const before=measure(false),after=measure(true);playStyles=natural;return {pitchEngine:pitch,initialHealth,sample:'One league schedule; fixed healthy rosters, starters rotate; same fixture seeds. Trait cohorts retain identical ratings in both passes.',players:ids.length,sizes,counts,before,after};
`);
const result=run(games,pitch);if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({players:result.players,sizes:result.sizes,counts:result.counts}));
for(const [label,x] of [['before',result.before],['after',result.after]])console.log(label,JSON.stringify({games:x.games,runs:x.runs,ops:x.overall.ops,bb:x.overall.bbRate,k:x.overall.kRate,sb:x.overall.sb,cs:x.overall.cs,ppa:x.overall.ppa}));
for(const k of Object.keys(result.counts)){const b=result.before.byTrait[k].with,a=result.after.byTrait[k].with,n=result.after.byTrait[k].without;console.log(k,JSON.stringify({n:result.counts[k],before:b,after:a,without:n}));}
