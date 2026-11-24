/* Local friendly manager prototype. No ranked state, server submission or career record writes.
   A handle owns a live canonical generator; only its compact replay specification is serializable. */
const UL_MANAGER_V=1, UL_MANAGER_SESSIONS=new WeakMap();
const ulManagerCopy=x=>JSON.parse(JSON.stringify(x));
const ulManagerError=(code,msg)=>({ok:false,code,msg});
const ulManagerKeys=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k));
function ulManagerEntry(e){
  if(!e||!Array.isArray(e.P)||e.P.length>30)throw Error('deck');
  const pick=(x,keys)=>Object.fromEntries(keys.filter(k=>x&&x[k]!=null).map(k=>[k,ulManagerCopy(x[k])]));
  const q=pick(e,['v','kind','cup','name','year','seasons','pay','payRef','capRef','ln','bn','rot','pen','bp']);
  q.club=pick(e.club,['tid','city','nick','code','hue','pal']);q.mgr=pick(e.mgr,CUP_MK);
  q.P=e.P.map(p=>pick(p,[...CUP_PK,'fat','sal','no']));
  if(q.P.some(p=>!Number.isSafeInteger(p.id)||p.id<1))throw Error('player');
  const validation=FrontOfficeCore.cupValidate(q,{});if(!validation.ok)throw Error('deck');
  q.h=FrontOfficeCore.cupEntryHash(q);return q;
}
function ulManagerOptions(o){
  o=o==null?{}:o;
  if(!ulManagerKeys(o,['seed','home','order','starter'])||(o.home!==undefined&&typeof o.home!=='boolean')||
    (o.seed!==undefined&&(!Number.isInteger(o.seed)||o.seed<0||o.seed>0xffffffff)))throw Error('options');
  const result={seed:o.seed==null?ulSeed32():o.seed,home:o.home==null?true:o.home};
  if(o.order!=null){if(!Array.isArray(o.order))throw Error('order');result.order=ulManagerCopy(o.order);}
  if(o.starter!=null){if(!Number.isSafeInteger(o.starter)||o.starter<1)throw Error('starter');result.starter=o.starter;}
  return result;
}
function ulManagerPregame(entry,options){
  const e=ulManagerCopy(entry),P=new Map(e.P.map(p=>[p.id,p]));
  if(options.order){
    if(options.order.length!==9||options.order.some(x=>!Array.isArray(x)||x.length!==2||!Number.isSafeInteger(x[0])||!P.has(x[0])||P.get(x[0]).isP||P.get(x[0]).injOut>0))throw Error('order');
    e.ln=ulManagerCopy(options.order);const inLine=new Set(e.ln.map(x=>x[0]));e.bn=e.P.filter(p=>!p.isP&&!inLine.has(p.id)).map(p=>p.id);
  }
  if(options.starter!=null){
    const p=P.get(options.starter);if(!p||!p.isP||p.injOut>0)throw Error('starter');
    const old=e.rot.slice();e.rot=[p.id,...old.filter(id=>id!==p.id)].slice(0,5);
    e.pen=[...e.pen.filter(id=>id!==p.id),...old.filter(id=>!e.rot.includes(id)&&!e.pen.includes(id))];
  }
  e.h=FrontOfficeCore.cupEntryHash(e);if(!FrontOfficeCore.cupValidate(e,{}).ok)throw Error('pregame');return e;
}
/* All resumes are synchronous. Install the private world/RNG/memo only for next(), then restore
   the career context in nested finally blocks before returning any frame to the UI. */
function ulManagerContext(s,fn){
  return ulExContext(0,()=>ladderSwap(s.world,()=>{
    const previous=FO_RNG;FO_RNG=s.random;_rosM=s.memo;_rdM=null;
    if(s.context){LRULE=s.context.rules;PARK=s.context.park;SIMDAY=s.context.day;HOME_ADV=s.context.home;CLUTCH=s.context.clutch;LBIP=s.context.bip;RSP0=s.context.rsp;}
    else{HOME_ADV=0;CLUTCH=0;LBIP=null;RSP0=false;}
    try{return fn();}
    finally{s.context={rules:LRULE,park:PARK,day:SIMDAY,home:HOME_ADV,clutch:CLUTCH,bip:LBIP,rsp:RSP0};s.world=G;s.memo=_rosM;FO_RNG=previous;}
  }));
}
function ulManagerDigest(s){return FrontOfficeCore.cupHashStr(JSON.stringify({cursor:s.cursor,done:s.done,frame:s.frame,result:s.result||null,draws:s.draws,rng:s.randomHash}));}
function ulManagerCheckpoint(s){s.checkpoint={cursor:s.cursor,done:s.done,digest:ulManagerDigest(s),draws:s.draws,rngHash:s.randomHash,logs:s.log.length};}
function ulManagerRoster(session){
  const s=UL_MANAGER_SESSIONS.get(session);if(!s)return ulManagerError('missing','친선 명단이 없습니다.');
  const side=C=>({name:C.e.name,club:ulManagerCopy(C.e.club||{}),players:C.e.P.map(p=>({...ulManagerCopy(p),id:p.id+C.off,originalId:p.id,team:C.tid}))});
  return {ok:true,controlled:s.controlled,sides:{h:side(s.options.home?s.CA:s.CB),a:side(s.options.home?s.CB:s.CA)}};
}
function ulManagerCommandShape(c){
  const types={pitch:['type','id'],ph:['type','id'],pr:['type','id','out'],defense:['type','id','out'],hit:['type'],bunt:['type'],steal:['type','id'],ibb:['type']};
  const keys=c&&Object.prototype.hasOwnProperty.call(types,c.type)?types[c.type]:null;return !!keys&&ulManagerKeys(c,keys)&&Object.keys(c).length===keys.length&&keys.every(k=>k==='type'||Number.isSafeInteger(c[k]));
}
function ulManagerCommandAllowed(s,c){
  if(!ulManagerCommandShape(c)||s.done||s.frame.kind!=='decision')return false;
  const f=s.frame,a=f.actions||{},attack=f.batting===s.controlled,defense=f.defending===s.controlled;
  if(c.type==='pitch'||c.type==='ph'||c.type==='steal')return (c.type==='pitch'?defense:attack)&&Array.isArray(a[c.type])&&a[c.type].includes(c.id);
  if(c.type==='pr'||c.type==='defense')return (c.type==='defense'?defense:attack)&&Array.isArray(a[c.type])&&a[c.type].some(x=>x.out===c.out&&x.ids.includes(c.id));
  return (c.type==='ibb'?defense:attack)&&a[c.type]===true;
}
function ulManagerCommandIds(c,delta){const q={type:c.type};for(const k of ['id','out'])if(c[k]!==undefined)q[k]=c[k]+delta;return q;}
function ulManagerView(s,session){
  const frame=ulManagerCopy(s.frame);
  if(frame){const a=frame.actions||{},attack=frame.kind==='decision'&&frame.batting===s.controlled,defense=frame.kind==='decision'&&frame.defending===s.controlled;
    frame.actions={pitch:defense?a.pitch||[]:[],ph:attack?a.ph||[]:[],pr:attack?a.pr||[]:[],defense:defense?a.defense||[]:[],hit:attack&&a.hit===true,bunt:attack&&a.bunt===true,steal:attack?a.steal||[]:[],ibb:defense&&a.ibb===true};}
  return {ok:true,...(session?{session,roster:ulManagerRoster(session)}:{}),cursor:s.cursor,frame,done:s.done,...(s.done?{result:ulManagerCopy(s.result)}:{})};
}
function ulManagerNext(s,command){
  const next=s.steps.next(command);
  if(next.done){s.done=true;s.game=next.value;s.result=cupGameOut(next.value,{i:0,aHome:s.options.home,CA:s.CA,CB:s.CB,key:s.key,best:1});}
  else{s.frame=next.value;s.cursor++;}
  return next;
}
function ulManagerStart(me,op,o){
  let entries,options,prepared;
  try{entries=[ulManagerEntry(me),ulManagerEntry(op)];options=ulManagerOptions(o);prepared=[ulManagerPregame(entries[0],options),ulManagerCopy(entries[1])];}
  catch(e){return ulManagerError('invalid','친선 덱·타순·선발 또는 경기 설정을 확인해 주세요.');}
  if(entries[0].h===entries[1].h)return ulManagerError('same','서로 다른 덱을 골라 주세요.');
  if(typeof FO_ENGINE_HASH!=='string'||!/^[a-f0-9]{64}$/.test(FO_ENGINE_HASH))return ulManagerError('engine','경기 엔진 버전을 확인하지 못했습니다.');
  const s={entries,options,prepared,engine:FO_ENGINE_HASH,world:null,memo:new Map(),context:null,cursor:0,done:false,frame:null,result:null,log:[],draws:0,randomHash:0,controlled:options.home?'h':'a'};
  const random=FrontOfficeCore.createSeededRandom(rngHash('ul-manager-match',UL_MANAGER_V,options.seed,...entries.map(e=>e.h)));
  s.random=()=>{const value=random();s.draws++;s.randomHash=rngHash(s.randomHash,value);return value;};
  s.key=['ul-manager',UL_MANAGER_V,options.seed,...entries.map(e=>e.h)].join(':');
  try{
    ulExContext(0,json=>{s.world=JSON.parse(json);s.worldHash=FrontOfficeCore.cupHashStr(JSON.stringify(s.world,(k,v)=>k==='amBootMs'?undefined:v));});
    ulManagerContext(s,()=>{
      // The immutable source hashes keep original player identities stable when pregame order changes.
      const ka=cupIdBase(entries[0]),kb=cupIdBase(entries[1],ka);s.CA=cupInstall(0,prepared[0],ka);s.CB=cupInstall(1,prepared[1],kb);s.mine=s.CA;
      const H=options.home?s.CA:s.CB,A=options.home?s.CB:s.CA;s.day=G.day;
      s.steps=simGameSteps0(s.day,H.tid,A.tid,false,{sides:{h:ladderSide(H,s.day),a:ladderSide(A,s.day)},pitchRecords:true,bipLog:true,stepFrames:true,controlledSide:s.controlled});
      ulManagerNext(s,null);
    });
    const session=Object.freeze({v:UL_MANAGER_V,kind:'friendly-manager',seed:options.seed,home:options.home,a:entries[0].name,b:entries[1].name});
    UL_MANAGER_SESSIONS.set(session,s);ulManagerCheckpoint(s);return ulManagerView(s,session);
  }catch(e){return ulManagerError('failed','친선 경기를 준비하지 못했습니다. 커리어 상태는 유지됩니다.');}
}
function ulManagerAdvance(session,o){
  const s=UL_MANAGER_SESSIONS.get(session);if(!s)return ulManagerError('missing','친선 경기를 먼저 열어 주세요.');
  o=o==null?{to:'pa'}:o;
  if(!ulManagerKeys(o,['to','command','cursor'])||!['pa','half','end','command'].includes(o.to)||
    (o.cursor!==undefined&&(!Number.isSafeInteger(o.cursor)||o.cursor!==s.cursor)))return ulManagerError('stale','진행 방식 또는 현재 경기 지점을 확인해 주세요.');
  if(s.failed)return ulManagerError('failed','마지막 저장 지점을 다시 불러와 주세요.');
  const command=o.command==null?null:o.command;
  if(command!==null&&!ulManagerCommandAllowed(s,command))return ulManagerError('command','지금 선택할 수 없는 작전입니다.');
  if(o.to==='command'&&!command)return ulManagerError('command','먼저 적용할 작전을 골라 주세요.');
  if(s.done)return ulManagerView(s);
  const start=(s.frame.pbp||[]).filter(p=>typeof p[1]==='number').length;
  try{
    ulManagerContext(s,()=>{
      let next=ulManagerNext(s,command);
      while(!next.done){
        const f=s.frame,pa=f.pbp.filter(p=>typeof p[1]==='number').length>start;
        if(o.to==='command'||o.to==='pa'&&(pa||f.kind==='half-end')||o.to==='half'&&f.kind==='half-end')break;
        next=ulManagerNext(s,null);
      }
    });
    s.log.push({to:o.to,...(command?{command:ulManagerCommandIds(command,-s.mine.off)}:{})});
    ulManagerCheckpoint(s);return ulManagerView(s);
  }catch(e){s.failed=true;return ulManagerError('failed','친선 진행이 멈췄습니다. 마지막 저장 지점을 다시 불러와 주세요.');}
}
function ulManagerSave(session){
  const s=UL_MANAGER_SESSIONS.get(session);if(!s)return ulManagerError('missing','저장할 친선 경기가 없습니다.');const c=s.checkpoint;
  return {ok:true,spec:ulManagerCopy({v:UL_MANAGER_V,kind:'friendly-manager-replay',engine:s.engine,world:s.worldHash,entries:s.entries,options:s.options,inputHash:s.entries.map(e=>e.h),cursor:c.cursor,done:c.done,digest:c.digest,draws:c.draws,rngHash:c.rngHash,log:s.log.slice(0,c.logs)})};
}
function ulManagerRestore(spec){
  const keys=['v','kind','engine','world','entries','options','inputHash','cursor','done','digest','draws','rngHash','log'];
  try{
    if(!ulManagerKeys(spec,keys)||JSON.stringify(spec).length>262144||spec.v!==UL_MANAGER_V||spec.kind!=='friendly-manager-replay'||spec.engine!==FO_ENGINE_HASH||
      !Array.isArray(spec.entries)||spec.entries.length!==2||!Array.isArray(spec.inputHash)||spec.inputHash.length!==2||!Array.isArray(spec.log)||spec.log.length>4096||
      !Number.isSafeInteger(spec.cursor)||spec.cursor<1||spec.cursor>65536||typeof spec.done!=='boolean'||!Number.isSafeInteger(spec.draws)||spec.draws<0||!Number.isSafeInteger(spec.rngHash)||
      !spec.options||!Number.isInteger(spec.options.seed)||typeof spec.options.home!=='boolean'||
      spec.entries.some((e,i)=>ulManagerEntry(e).h!==spec.inputHash[i]||e.h!==spec.inputHash[i]))return ulManagerError('incompatible','친선 저장 형식·덱 또는 엔진 버전이 맞지 않습니다.');
    for(const item of spec.log)if(!ulManagerKeys(item,['to','command'])||!['pa','half','end','command'].includes(item.to)||item.command!==undefined&&!ulManagerCommandShape(item.command))return ulManagerError('invalid','친선 작전 기록을 확인해 주세요.');
  }catch(e){return ulManagerError('invalid','친선 저장 내용을 읽지 못했습니다.');}
  const started=ulManagerStart(spec.entries[0],spec.entries[1],spec.options);if(!started.ok)return started;
  const session=started.session,s=UL_MANAGER_SESSIONS.get(session),reject=()=>{UL_MANAGER_SESSIONS.delete(session);return ulManagerError('mismatch','당시 경기 지점을 재현하지 못했습니다. 원본 저장은 유지됩니다.');};
  if(s.worldHash!==spec.world)return reject();
  for(const item of spec.log){const out=ulManagerAdvance(session,{to:item.to,...(item.command?{command:ulManagerCommandIds(item.command,s.mine.off)}:{})});if(!out.ok)return reject();}
  const c=s.checkpoint;if(c.cursor!==spec.cursor||c.done!==spec.done||c.digest!==spec.digest||c.draws!==spec.draws||c.rngHash!==spec.rngHash||c.logs!==spec.log.length)return reject();
  return ulManagerView(s,session);
}
