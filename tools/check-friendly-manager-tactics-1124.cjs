/* Adapter accepts only canonical current-phase choices and replays each actual tactic. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),engine=require('./build.cjs').build({root,write:false}).engine;
const suite=String.raw`
const checks=[],coverage=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
const json=x=>JSON.stringify(x,(k,v)=>v instanceof Map?{map:[...v]}:v instanceof Set?{set:[...v]}:v),pa=f=>f.pbp.filter(p=>typeof p[1]==='number').length;
DEMO.on=false;withRng(11243001,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
const E=[cupEntryNow({tid:6,name:'친선 감독 우리'}),cupEntryNow({tid:0,name:'친선 감독 상대'})],career=JSON.stringify(G),official=LADDER_WORLD,source0=FO_RNG;let draws=0;FO_RNG=()=>{draws++;throw Error('friendly leaked to career RNG');};
const choice=(frame,type)=>{const a=frame.actions;if(!a)return null;if(['hit','bunt','ibb'].includes(type))return a[type]?{type}:null;if(type==='pr'||type==='defense'){const group=(a[type]||[]).find(x=>x.ids.length);return group?{type,out:group.out,id:group.ids[0]}:null;}return a[type]?.length?{type,id:a[type][0]}:null;};
const find=type=>{const attack=['ph','pr','hit','bunt','steal'].includes(type);let out=ulManagerStart(...E,{seed:31,home:!attack});check(out.ok,'start actual tactic fixture '+type);const session=out.session;for(let n=0;n<140&&!out.done;n++){const command=choice(out.frame,type);if(command)return {session,out,command};out=ulManagerAdvance(session,{to:'pa'});check(out.ok,'native search reaches legal phase '+type);}throw Error('no real legal fixture '+type);};
try{
 for(const type of ['pitch','ph','pr','defense','hit','bunt','steal','ibb']){
   const {session,out,command}=find(type),s=UL_MANAGER_SESSIONS.get(session),before=JSON.stringify(ulManagerSave(session)),oldFrame=ulManagerCopy(out.frame),privateDraws=s.draws,ownSide=s.controlled;
   const invalids=[{...command,extra:1},{...command,type:'constructor'},...(command.id!=null?[{...command,id:String(command.id)},{...command,id:-1}]:[{...command,id:1}]),...(command.out!=null?[{...command,out:String(command.out)},{...command,out:out.frame.batter+99999}]:[])];
   for(const bad of invalids)check(!ulManagerAdvance(session,{to:'command',command:bad,cursor:out.cursor}).ok,'strict invalid tactic rejected '+type);
   check(JSON.stringify(ulManagerSave(session))===before&&s.draws===privateDraws,'invalid tactic leaves accepted log/cursor/private RNG unchanged '+type);
   const result=ulManagerAdvance(session,{to:['hit','bunt','ibb'].includes(type)?'pa':'command',command,cursor:out.cursor});check(result.ok,'legal actual tactic accepted '+type);
   const after=result.frame,newRows=after.pbp.slice(oldFrame.pbp.length);
   if(['pitch','ph','pr','defense'].includes(type))check(pa(after)===pa(oldFrame)&&s.draws===privateDraws,'substitution applies with zero PA/zero private draws '+type);
   if(type==='pitch')check(after.pitcher===command.id&&newRows.some(p=>p[1]==='PC'&&p[2]===command.id),'pitch enters real native pitching ledger');
   if(type==='ph')check(after.batter===command.id&&after.lineup[ownSide].some(p=>p.id===command.id),'PH takes actual current batting slot');
   if(type==='pr')check(after.bases.includes(command.id)&&!after.bases.includes(command.out)&&newRows.some(p=>p[1]==='PR'&&p[2]===command.out&&p[3]===command.id),'PR replaces actual runner and retains original-identity event');
   if(type==='defense')check(after.lineup[ownSide].some(p=>p.id===command.id)&&!after.lineup[ownSide].some(p=>p.id===command.out),'defensive replacement changes actual defending lineup');
   if(type==='hit')check(pa(after)===pa(oldFrame)+1&&newRows.filter(p=>typeof p[1]==='number').every(p=>p[3]!=='SAC'),'hit intent resolves actual PA without an automatic bunt');
   if(type==='bunt')check(newRows.some(p=>typeof p[1]==='number'&&p[18]?.bunt),'bunt intent uses real native bunt outcome and record');
   if(type==='steal')check(pa(after)===pa(oldFrame)&&(newRows.some(p=>['SB','CS'].includes(p[1]))||json(after.bases)!==json(oldFrame.bases)),'steal resolves actual runner play/preemption without inventing a batter PA');
   if(type==='ibb'){const row=newRows.find(p=>typeof p[1]==='number');check(row&&row[3]==='BB'&&row[15]?.intentionalWalk&&row[15].pitches.length===0&&s.draws===privateDraws,'intentional walk resolves a zero-pitch native BB without private random draws');}
   const saved=ulManagerSave(session).spec,accepted=saved.log.at(-1).command;check(accepted.type===type,'save retains exact accepted tactic type '+type);
   for(const k of ['id','out'])if(command[k]!=null)check(accepted[k]===command[k]-s.mine.off&&s.entries[0].P.some(p=>p.id===accepted[k]),'save maps authorized original '+k+' '+type);
   const restored=ulManagerRestore(ulManagerCopy(saved));check(restored.ok&&json(restored.frame)===json(result.frame),'tactic reload reconstructs identical resolved boundary '+type);
   const complete=ulManagerAdvance(session,{to:'end'}),replay=ulManagerAdvance(restored.session,{to:'end'}),r=UL_MANAGER_SESSIONS.get(restored.session);
   check(complete.ok&&complete.done&&replay.ok&&replay.done&&json(s.game)===json(r.game)&&s.draws===r.draws&&s.randomHash===r.randomHash,'tactic continuation/replay complete game and private stream identical '+type);
   check(JSON.stringify(G)===career&&LADDER_WORLD===official&&draws===0,'tactic/replay leaves career world/official cache/main RNG intact '+type);
   coverage.push(type);
 }
 // The core exposes both clubs' legal choices; the adapter exposes/accepts only our current phase.
 const defend=ulManagerStart(...E,{seed:19,home:true}),ds=UL_MANAGER_SESSIONS.get(defend.session),attack=ulManagerStart(...E,{seed:19,home:false}),as=UL_MANAGER_SESSIONS.get(attack.session);
 check(!defend.frame.actions.hit&&!defend.frame.actions.ph.length&&!defend.frame.actions.pr.length&&!defend.frame.actions.steal.length,'opponent attack buttons are hidden');
 check(!attack.frame.actions.ibb&&!attack.frame.actions.pitch.length&&!attack.frame.actions.defense.length,'opponent defense buttons are hidden');
 const wrong=[{session:defend.session,command:{type:'hit'}},{session:defend.session,command:{type:'ph',id:ds.frame.actions.ph[0]}},{session:attack.session,command:{type:'ibb'}},{session:attack.session,command:{type:'defense',out:as.frame.actions.defense[0].out,id:as.frame.actions.defense[0].ids[0]}}];
 for(const x of wrong){const before=JSON.stringify(ulManagerSave(x.session));check(!ulManagerAdvance(x.session,{to:'command',command:x.command}).ok&&JSON.stringify(ulManagerSave(x.session))===before,'known opposing legal choice cannot command rival');}
 return {checks:checks.length,coverage,mainSourceDraws:draws,engine:FO_ENGINE_HASH};
}finally{FO_RNG=source0;}
`;
try{const result=new Function(engine+suite)();assert.deepEqual(result.coverage,['pitch','ph','pr','defense','hit','bunt','steal','ibb']);console.log('PASS native friendly tactic adapter '+JSON.stringify(result));if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(result,null,2)+'\n');}catch(e){console.error(e.stack);process.exitCode=1;}
