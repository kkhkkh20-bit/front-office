const path=require('node:path'),{makeD1,hasSqlite}=require('./d1-shim.cjs');
const root=path.resolve(__dirname,'../..'),ORIGIN='https://fronttime.example.workers.dev';
function deck(name='테스트팀'){const P=[],pos=['C','1B','2B','3B','SS','LF','CF','RF','SS','C','LF','1B'];for(let i=0;i<12;i++)P.push({id:i+1,name:'타자'+i,age:22+i%8,isP:false,pos:pos[i],th:'우',bt:'좌',r:{con:50,pow:54,eye:48,spd:52,def:50,vit:60},sal:100});for(let i=0;i<12;i++)P.push({id:100+i,name:'투수'+i,age:24+i%7,isP:true,pos:'P',th:'우',bt:'우',r:{stf:52,ctl:49,sta:i<5?60:40},sal:100});return {v:1,kind:'cup-entry',name,club:{city:'서울',nick:name},year:2035,mgr:{name:'감독'},P,ln:pos.slice(0,8).map((p,i)=>[i+1,p]).concat([[9,'DH']]),bn:[10,11,12],rot:[100,101,102,103,104],pen:[105,106,107,108,109,110,111],bp:{},ovr:{t:62,p:63,b:61},payRef:9000};}
async function setup(){const W=await import(path.join(root,'worker/index.js')),V=await import(path.join(root,'worker/v1/index.js')),RL=await import(path.join(root,'worker/v1/ratelimit.js')),SE=await import(path.join(root,'worker/v1/season.js')),LD=await import(path.join(root,'worker/v1/ladder.js')),US=await import(path.join(root,'worker/v1/usage.js'));V._v1Reset();RL._resetRL();SE._resetSeason();LD._genReset();LD._metaReset();US._resetUsage();
 const DB=makeD1(),env={DB,CUP_ADMIN:'test-private-admin'},clock={now:Date.UTC(2026,10,24,5)};const H=(method,p,body,headers={})=>W.handle(new Request(ORIGIN+p,{method,body:body==null?undefined:JSON.stringify(body),headers:{Origin:ORIGIN,'CF-Connecting-IP':'203.0.113.9',...headers}}),env,clock.now++);
 const J=async(...args)=>{const r=await H(...args);return {_s:r.status,...await r.json()};};await J('POST','/api/v1/admin/migrate',null,{Authorization:'Bearer test-private-admin'});
 const mk=async(name,i=1)=>{const p=await J('POST','/api/v1/player',{nickname:name,wid:'w'+i.toString(16).padStart(16,'0')},{'CF-Connecting-IP':'10.3.0.'+i});return {id:p.player.id,token:p.token,A:{Authorization:'Bearer '+p.token,'CF-Connecting-IP':'10.3.0.'+i}};};
 const put=(p,e=deck())=>J('PUT','/api/v1/ladder/deck',{e,auto:1},p.A);
 const result=(p,key,o={})=>J('POST','/api/v1/ladder/result',{key,rank:5,teams:10,w:15,l:11,d:1,opps:[],...o},p.A);
 return {DB,env,clock,H,J,mk,put,result,AK:{Authorization:'Bearer test-private-admin'}};
}
module.exports={setup,deck,hasSqlite};
