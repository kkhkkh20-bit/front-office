/* 같은 현재 기량·잠재력·숨은 실현율·좋은 해에서, 최고 자원이 개인 성장 성향을 지우지 않는지 확인한다. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..');
const engine=process.env.MENTAL_ENGINE?fs.readFileSync(process.env.MENTAL_ENGINE,'utf8'):require('./build.cjs').build({root,write:false}).engine;let seed=82711;
const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
new Function('assert','random','setSeed',engine.replace('createRandom(Math.random)','createRandom(random)').replace('const FO_RNG0=Math.random;','const FO_RNG0=random;')+`
DEMO.on=false;newGame(6);hireMgr(G.mmarket[0].id,3);const base=JSON.stringify(G),rows=[];let count=0;
const check=(name,fn)=>{fn();count++;console.log('PASS '+name);};
const run=(s,pro,max)=>{G=JSON.parse(base);worldReset();const p=newPlayer({age:28,isP:s%2===0,pos:s%2?'1B':undefined,base:52,pot:60,team:G.user});p.r=p.isP?{stf:52,ctl:52,sta:52}:{con:52,pow:52,eye:52,spd:52,def:52,vit:55};p.pot=60;p.potB=48;p.realK=.75;p.dt='norm';p.pers={pro,amb:11,temp:10,loy:10};p.mil={done:true};p.svc=0;p.hist=[p.isP?{...ZP,y:G.year,t:G.user,lvl:'1군',g:30,gs:30,outs:540}:{...ZB,y:G.year,t:G.user,lvl:'1군',g:144,pa:600}];delete p.gy;delete p.gcar;delete p.devQ;delete p.potUp;delete p.boomY;delete p.slumpY;
 const m=G.mgr[G.user];m.youth=max?100:50;m.ego=20;for(const c of Object.values(G.coach[G.user]))if(c){c.ab=Object.fromEntries(Object.keys(CAB).map(k=>[k,max?90:55]));c.sk=max?90:55;c.dv=max?90:55;c.clan=m.id;}
 if(max){G.fac={lv:5,it:Object.fromEntries(FACK.map(k=>[k,5])),build:null};G.mpick={back:true,y:G.year,mid:m.id,ids:[p.id]};}else G.mpick=null;
 p.trI={y:G.year,s:(max?1.3:1)*32,n:32};G.day=dnum(G.year,12,31);const before=ovr(p),hist=JSON.stringify(p.hist);setSeed(rngHash('mental-support-case',s)%2147483646+1);develop(p);
 assert.ok(ovr(p)-before<=5.011,'겨울 +5 상한');assert.equal(p.pers.pro,pro,'28세 성향을 다시 뽑음');assert.equal(JSON.stringify(p.hist),hist,'과거 시즌을 바꿈');
 return {seed:s,pro,max,gain:ovr(p)-before,rawEnv:p.devLog.env,event:p.devLog.reasons.includes('slump')||p.boomY===G.year+1};};
for(let s=0;s<120&&rows.length<24;s++){const strong=[5,10,17].map(pro=>run(s,pro,true));if(strong.some(x=>x.event))continue;const normal=[5,10,17].map(pro=>run(s,pro,false));if(normal.some(x=>x.event))continue;rows.push({strong,normal});}
check('같은 잠재력·실현율·좋은 해에서도 최고 지원이 낮은 프로의식의 영향을 지우지 않음',()=>{assert.ok(rows.length>=16);const lo=avg(rows.map(x=>x.strong[0].gain)),hi=avg(rows.map(x=>x.strong[2].gain));assert.ok(hi>lo+.08,JSON.stringify({lo,hi}));});
check('낮은 프로의식도 성장하고 지원으로 개선되며 자동 실패가 아님',()=>{const normal=avg(rows.map(x=>x.normal[0].gain)),strong=avg(rows.map(x=>x.strong[0].gain));assert.ok(strong>normal+.05&&strong>0,JSON.stringify({normal,strong}));});
check('기존 개인 성장 성향은 보통 환경에서도 유지',()=>{assert.ok(avg(rows.map(x=>x.normal[2].gain))>avg(rows.map(x=>x.normal[0].gain))+.08);});
check('추가 성장 계산은 저장된 성향·이력·계약을 소급 변경하지 않음',()=>{G=JSON.parse(base);const p=Object.values(G.players)[0],saved=JSON.stringify(p);for(let i=0;i<20;i++)initPers(p);assert.equal(JSON.stringify(p),saved);setSeed(19217);const next=R();setSeed(19217);initPers(p);assert.equal(R(),next);});
console.log(JSON.stringify({count,pairedGoodYears:rows.length,meanGain:Object.fromEntries([['normal','normal'],['best','strong']].map(([name,k])=>[name,[5,10,17].map((pro,i)=>({pro,gain:avg(rows.map(x=>x[k][i].gain))}))]))},null,2));
`)(assert,random,s=>{seed=s;});
