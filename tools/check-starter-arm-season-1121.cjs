/* Full existing check-sim invariants with an accepted arm directive. Only the additional
   recorded-PA counter skips farm sides; all original farm/game/day checks still execute.
   SEED=7 TEAM=6 ARM_SEASON_OUT=/tmp/arm-season.json node tools/check-starter-arm-season-1121.cjs 2027 */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const root=path.resolve(__dirname,'..'),file=path.join(root,'tools/check-sim.js');let s=fs.readFileSync(file,'utf8');
const inject=(needle,replacement)=>{assert.equal(s.split(needle).length-1,1,'exactly one season injection: '+needle);s=s.replace(needle,replacement);};
if(!process.argv[2])process.argv[2]='2027';assert.match(process.argv[2],/^\d{4}$/,'end year');
inject('G.medSet=true;',"G.medSet=true;G.mgr[G.user].arm=85;G.mgrDir={arm:{ok:true,mid:G.mgr[G.user].id}};G._push=null;");
inject('const _sg=simGame;',"const armSeason={starts:0,pitches:0,maxFinalPc:0,crossed100:0,emergencies:0,illegalNewPA:0,skippedFarm:0};const _sg=simGame;");
inject('const S=g.S, num=',`for(const k of ['h','a']){const side=g.S[k];if(side.farm){armSeason.skippedFarm++;continue;}if(!armDirOn(side.tid))continue;if(!side.sp)throw Error('managed first-team side missing starter');const id=side.sp.id,emergency=(side.armEmergency||[]).some(e=>e.id===id);let pc=0;for(const row of g.pbp.filter(r=>typeof r[1]==='number'&&r[2]===id)){if(pc>=100&&!(side.armEmergency||[]).some(e=>e.id===id&&Number.isFinite(e.startPc)&&e.startPc<=pc)){armSeason.illegalNewPA++;INV('100구 경계','새 타석 시작 '+pc);}if(!row[15]?.pitches)throw Error('recorded first-team PA missing pitch data');pc+=row[15].pitches.length;}if(pc!==side.box.get(id).pc)INV('실제 투구수','공별 기록 불일치');armSeason.starts++;armSeason.pitches+=pc;armSeason.maxFinalPc=Math.max(armSeason.maxFinalPc,pc);if(pc>100)armSeason.crossed100++;if(emergency)armSeason.emergencies++;}const S=g.S, num=`);
inject('return {end:dstr(G.day),sec:', 'return {armSeason,end:dstr(G.day),sec:');
inject('if(G.day%30===0){ for(', 'if(G.day%30===0){console.log("SEASON_PROGRESS "+dstr(G.day)+" managed starts "+armSeason.starts+" farm sides "+armSeason.skippedFarm); for(');
s+='\nif(!r||!r.armSeason||!(r.armSeason.starts>0))throw Error("No managed first-team starts were measured");console.log("ARM_SEASON "+JSON.stringify(r.armSeason));if(process.env.ARM_SEASON_OUT){const reportFile=path.resolve(process.env.ARM_SEASON_OUT);fs.mkdirSync(path.dirname(reportFile),{recursive:true});fs.writeFileSync(reportFile,JSON.stringify(r.armSeason,null,2));}\n';
new Function('require','module','__filename','__dirname',s)(createRequire(file),module,file,path.dirname(file));
