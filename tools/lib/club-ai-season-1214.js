// Optional extension for measure-longrun-1212.cjs, never loaded by the game.
// With CLUB_AI_GROUP=odd or even, only that half uses the new policy. Run
// both assignments on the same seeds to compare each club with itself.
const clubAiGroup=process.env.CLUB_AI_GROUP||'all';
if(!['all','odd','even'].includes(clubAiGroup))throw Error('Invalid CLUB_AI_GROUP');
if(clubAiGroup!=='all'){
  const enabled=aiRecruitOn;
  // Keep the delegated human seat on the same policy in both assignments.
  aiRecruitOn=tid=>enabled(tid)&&(G.unemp||tid!==G.user)&&tid%2===(clubAiGroup==='odd'?1:0);
}
const clubSamples=new Map();
function clubSample(){
  if(!clubSamples.has(G.year))clubSamples.set(G.year,{group:clubAiGroup,snap:[],moves:[]});
  return clubSamples.get(G.year);
}
const clubDay=processDay, clubMove=mvLog;
processDay=function(...args){
  if(!WORLD_BUILD&&G.cal&&period()==='season'&&(G.day===G.cal.open||dobj(G.day).d===1)){
    const calls=H.calls(), round=v=>Math.round(v*10)/10;
    const player=(p,k)=>[p.id,pSlot(p),round(ovr(p)),round(slotGain(k,p)),p.foreign||null];
    clubSample().snap.push({day:G.day,user:ME(),soft:SOFT(),hard:HARD(),clubs:G.teams.filter(t=>t.id!==ME()).map(t=>{
      const tid=t.id,d=depth(tid);
      return {tid,pl:planOf(t),lv:aiWinLv(t),rating:round(teamRating(tid)),cap:capPay(tid),
        cash:Math.round(t.cash),toPayroll:t.b3?.fy===G.year?t.b3.mv||0:0,
        foreign:foreignOf(tid).map(p=>player(p,pSlot(p))),
        bat:Object.fromEntries(Object.entries(d.ln).map(([k,p])=>[k,player(p,k)])),
        sp:d.sp.map(p=>player(p,'SP')),rp:d.pen.slice(0,4).map(p=>player(p,'RP'))};
    })});
    if(H.calls()!==calls)throw Error('Club snapshot consumed main RNG');
  }
  return clubDay.apply(this,args);
};
mvLog=function(type,p,from,to,...args){
  if(!WORLD_BUILD&&p)clubSample().moves.push({day:G.day,id:p.id,from,to,type,user:ME(),
    slot:pSlot(p),o:Math.round(ovr(p)),age:p.age,sal:p.sal,foreign:p.foreign||null,
    ...(p.foreign?{injured:p.injOut>0,temporary:!!p.ftmp}:{})});
  return clubMove.call(this,type,p,from,to,...args);
};
function measurementSeason(){ return clubSamples.get(G.year-1); }
