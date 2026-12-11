/* Usage: node tools/defense-rules-calib.cjs [games per option] [baseline engine path].
   First build dist/engine.js. The baseline defaults to the local main ref, using
   the current bundled core only when main has byte-identical core sources. */
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const games=Number(process.argv[2]||30);
assert.ok(Number.isSafeInteger(games)&&games>0,'Expected a positive game count');
const read=file=>fs.readFileSync(path.resolve(root,file),'utf8');
const engine=read('dist/engine.js');

function mainEngine(){
  const git=file=>execFileSync('git',['show','main:'+file],{cwd:root,encoding:'utf8',maxBuffer:30e6});
  const manifest=JSON.parse(git('src/modules.json'));
  for(const file of manifest.bundles.core)assert.equal(read(file).replace(/\r\n/g,'\n'),git(file).replace(/\r\n/g,'\n'),
    'Build main separately and pass its engine path when a core module differs');
  const current=JSON.parse(read('src/modules.json'));
  const first=read(current.bundles.engine[0]).slice(0,80), end=engine.indexOf(first);
  assert.ok(end>0,'Cannot find the end of the bundled core');
  return engine.slice(0,end)+manifest.bundles.engine.map(git).join('');
}

const scenario=String.raw`
DEMO.on=false;
withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});
wpsMigrate();
G.entryY=G.year;
for(const t of G.teams)setEntry(t.id);
const initial=JSON.stringify(G);
const fixtures=[];
for(let day=G.cal.open;day<=G.cal.end&&fixtures.length<games;day++){
  for(const [h,a] of G.cal.sched[day]||[])if(fixtures.length<games)fixtures.push([day,h,a]);
}
if(fixtures.length!==games)throw Error('Sample exceeds one league schedule');

let plan;
if(!baseline){
  const source=simGame0.toString(), hook='const fieldBoard=BPH&&!options?.sides&&!options?.farm;';
  if(!source.includes(hook))throw Error('Calibration hook missing');
  simGame0=eval('('+source.replace(hook,hook+' if(fieldBoard&&plan)S.h.gpField=S.a.gpField=plan;')+')');
}
function measure(label,axes){
  G=JSON.parse(initial);
  if(!baseline)plan={rules:[gpFieldRule('base',axes)]};
  const sum={h:0,d:0,tr:0,hr:0,ab:0,so:0,sf:0,sb:0,cs:0};
  for(const [day,h,a] of fixtures){
    G.day=day;
    const g=withRng(rngHash('defense-calib',day,h,a),()=>simGame(day,h,a,false,{pitchRecords:false}));
    for(const side of [g.S.h,g.S.a])for(const [id,box] of side.box){
      if(box.ab==null)continue;
      for(const k in sum)sum[k]+=box[k]||0;
    }
  }
  const {h,d,tr,hr,ab,so,sf,sb,cs}=sum, bip=ab-so-hr+sf;
  const rate=(a,b)=>b?100*a/b:0;
  const result={BABIP:rate(h-hr,bip),'1B/AB':rate(h-d-tr-hr,ab),'2B/AB':rate(d,ab),
    'SB%':rate(sb,sb+cs),'SB/G':sb/games};
  emit(label,result,games);
  return result;
}
if(baseline)return measure(baseline);
const auto=measure('감독 판단',{});
const neutral={id:'normal',ia:'normal',od:'normal',oa:'normal',sp:'none'};
const control=measure('중립',neutral);
for(const [axis,[name,options]] of Object.entries(GP_FIELD_AXES)){
  for(const [value,label] of Object.entries(options)){
    if(value==='auto'||value===neutral[axis])continue;
    measure(name+' / '+label,{...neutral,[axis]:value});
  }
}
function contactRates(axes){
  const P=Object.values(G.players).filter(p=>p.team===G.user&&!p.isP);
  const st={order:[],posOf:{},gpPosition:{active:true,axes:{...neutral,...axes}}};
  for(const pos of ['C','1B','2B','3B','SS','LF','CF','RF']){
    const p=P.find(p=>p.pos===pos);
    if(p){st.order.push(p);st.posOf[p.id]=pos;}
  }
  const b=P.find(p=>p.bt==='우'), D={lf:99,cf:122,rf:99};
  const counts={pull:0,opposite:0,line:0,holes:0};
  for(let i=0;i<480;i++){
    const a0=18+(i%24), ev=22+(i%19), la=-2-(i%4)*2, air=14+(i%8);
    const shot=(a,type,angle)=>withRng(rngHash('defense-contact',i,a,type),()=>
      bpResolveBall({a,ev,la:angle},type,b,st,D,fenceAt(D,a),'R',R,()=>N(0,1),1).res);
    counts.pull+=shot(-a0,'GB',la)!=='OUT';
    counts.opposite+=shot(a0,'GB',la)!=='OUT';
    counts.line+=shot(i%2?-41:41,'LD',air)==='2B';
    counts.holes+=shot(i%2?-35:35,'GB',la)==='1B';
  }
  return Object.fromEntries(Object.entries(counts).map(([key,n])=>[key,+(100*n/480).toFixed(2)]));
}
console.log('Controlled contact · GB pull/opposite hit%, line 2B%, hole 1B%');
console.table({neutral:contactRates({}),rightShift:contactRates({ia:'right'}),guardLines:contactRates({sp:'line'})});
return auto;`;
const rows=[];
const run=(code,baseline)=>new Function('games','baseline','emit',code+scenario)(games,baseline,(option,result)=>{
  rows.push({option,...result});
  console.log(option+' '+Object.entries(result).map(([k,v])=>k+'='+v.toFixed(2)).join(' '));
});
const main=run(process.argv[3]?read(process.argv[3]):mainEngine(),'main');
const auto=run(engine,null);
const delta=(x,y)=>Object.fromEntries(Object.keys(y).map(k=>[k,+(x[k]-y[k]).toFixed(2)]));
console.log(games+' games per row · Δ percentage points (SB/G per game)');
console.log('감독 판단 − main',delta(auto,main));
const {option:controlName,...control}=rows[2];
console.log('Effect sizes vs '+controlName);
console.table(rows.slice(3).map(({option,...result})=>({option,...delta(result,control)})));
