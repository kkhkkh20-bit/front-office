/* Broadcasts for spring practice and national tournaments. Only the current camp
   and tournament own these records. They never go into G.games or regular totals.
   Keep the pitch keys once per record and decode only the game being watched.
   The one string also avoids walking thousands of pitch objects on a calendar
   advance, auto-save or worker transfer. */
// Keep the common order for the live HUD and append the lineup-only totals.
const SPECIAL_PRE_B=[...PRE_B,'rbi'],SPECIAL_PRE_P=[...PRE_P,'w','l'];
const CAMP_EXTRA_B=['d','tr','hbp','sf','rbi'];
function specialGamePack(r,day,kind,meta,pre){
  const rec=gameRecord(day,r.S.h.tid,r.S.a.tid,r,kind,{pre});
  if(meta.tie)rec.pg={...pgSum(rec,false),gw:r.tbGw||null};
  const people=[],forms=[],roles={},seen=new Set();
  for(const k of ['h','a']){
    const s=r.S[k],nos=new Set(),cc=meta[k].country;
    for(const p of [...s.order,...s.out,s.sp,...s.pen,...s.bench,...s.pitchers.map(id=>G.players[id])]){
      if(!p||seen.has(p.id))continue;
      seen.add(p.id);
      let no=p.no??(1+Math.floor(u01('jno',p.id)*99));
      while(nos.has(no))no=(no+1)%100;
      nos.add(no);
      const {ht,wt}=bodyOf(p);
      const nat=cc&&p.ntTmp?NTN[cc]?.n:p.nat;
      const race=p.race||(p.ntTmp&&['KR','JP','JPA','TW','CHN','HK','THA','PHI','LAO'].includes(cc)?'asian':raceOf({id:p.id,foreign:p.foreign,nat}));
      const row={id:p.id,name:p.name,isP:p.isP,pos:p.pos,age:p.age,th:p.th,bt:p.bt,no,ht,wtE:wt,race,nat,
        foreign:p.foreign,r:p.r,velo:p.velo,delivery:p.delivery,role:p.role,side:k,motion:broadcastMotion(p)};
      people.push(row);
    }
    roles[k]={bench:[...s.bench,...s.order.filter(p=>!s.start.some(x=>x.id===p.id))].map(p=>p.id),pen:s.pen.map(p=>p.id)};
  }
  rec.pbp=rec.pbp.map(x=>{
    const p=x[15];
    if(!p?.pitches)return x;
    const row=x.slice();
    row[15]=[p.simulated||0,p.pitches.map(q=>{
      const keys=Object.keys(q),sig=keys.join(',');
      let i=forms.indexOf(sig);
      if(i<0)i=forms.push(sig)-1;
      return [i,...keys.map(k=>q[k])];
    })];
    return row;
  });
  // Text events duplicate the play-by-play. A tie-break has only an official
  // summary, so keep that separately instead of inventing extra pitches.
  delete rec.ev;
  return {v:1,body:JSON.stringify({rec,meta,people,roles,forms})};
}
function specialGameRead(w){
  if(w?.v!==1||typeof w.body!=='string')return null;
  try{
    const {rec,meta,people,roles,forms}=JSON.parse(w.body);
    if(!['camp','nt'].includes(meta?.type)||!Array.isArray(rec?.pbp)||!rec.pbp.length||!Array.isArray(people)||!people.length)return null;
    const players=Object.fromEntries(people.map(p=>[p.id,p]));
    for(const k of ['a','h']){
      const b=rec.box?.[k],r=roles?.[k];
      if(!meta[k]||b?.lineup?.length!==9||!b.bat?.length||!b.pit?.length||!Array.isArray(r?.bench)||!Array.isArray(r.pen))return null;
      if([...b.lineup,...b.bat,...b.pit].some(p=>players[p.id]?.side!==k))return null;
    }
    const keys=forms.map(x=>x.split(','));
    for(const row of rec.pbp)if(Array.isArray(row[15])){
      const [sim,list]=row[15];
      row[15]={v:1,...(sim?{simulated:1}:{}),pitches:list.map(([i,...vals])=>Object.fromEntries(keys[i].map((k,n)=>[k,vals[n]])))};
    }
    rec.ev=[];
    rec.special={...meta,roles,players};
    return rec;
  }catch(e){return null;}
}
function ntStoreGame(T,g,r){
  const kind=NT_EV[T.k].n+' · '+(g.st==='G'?g.g+'조 ':'')+NT_STL[g.st];
  const meta={type:'nt',h:{country:g.hc},a:{country:g.ac},event:T.k,stage:g.st,
    tie:g.tb?r.ev.at(-1)?.t:undefined};
  // Capture before crediting this game's totals and before deleting NT_TMP.
  g.watch=specialGamePack(r,g.d,kind,meta,(id,K)=>{
    const stat=T.st[ntKey(G.players[id])],line=stat&&!!stat.P===(K===PRE_P)?stat:stat?.x;
    return (K===PRE_P?SPECIAL_PRE_P:SPECIAL_PRE_B).map(k=>line?.[k]||0);
  });
}

/* A practice game uses the same selection, rotation and keyed stream as before.
   Run it once for both clubs. Only the score, camp totals and a home user's
   replay leave the sandbox. No season application, injuries, roster or ID churn. */
function sprcPracticeGames(day,group){
  const S=G.scp,fut=group==='futures',key=fut?'futCamp':'pg',store=fut?(S.futS||={}):S.pgS;
  const plan=id=>fut?S.t[id]?.squad?.fut:S.t[id];
  for(const t of G.teams){
    const tid=t.id,P=plan(tid);
    if(!P||P.pgR?.some(r=>r.d===day))continue;
    const g=P.pg?.find(x=>x.d===day);
    if(!g)continue;
    const oid=g.k==='kbo'?g.tid:null,Q=oid!=null?plan(oid):null;
    if(oid!=null&&(!Q||Q.pgR?.some(r=>r.d===day)))continue;
    const mine=!G.unemp&&(tid===G.user||oid!=null&&oid===G.user);
    withRng(rngHash(fut?'futuresCampGame':'firstCampGame',G.year,Math.min(tid,oid??tid),day),()=>{
      const select=id=>sprcParticipants(id,key,{players:sprcPracticePool(id,group,day),rotate:fut});
      const home=select(tid),away=Q?select(oid):null,nm=sprcOppName(g),b=SPRC_OPP[g.k]?.b||0;
      const track=(p,id,fn)=>!fut&&SPRC_STRONG[g.k]?sprcStrongTrack(p,id,store,fn):fn();
      const meta={type:'camp',group,site:fut?SPRC_FUT_SITES[P.site]?.l:sprcSiteLabel(P,sprcPgPhase(day)),
        h:{club:tid,name:tshort(tid)},a:{club:oid,name:nm,opp:g.k,cid:g.cid}};
      let result=null;
      try{result=sprcPlayGame(day,home,away,meta,mine,store);}
      catch(e){console.error('sprcPlayGame',e);}
      let us,op;
      if(result){
        const {S,score}=result;
        track(P,tid,()=>sprcBoxTotals(store,tid,S.h,home));
        if(Q)track(Q,oid,()=>sprcBoxTotals(store,oid,S.a,away));
        us=score.h;op=score.a;
      }else{
        // Very small or invalid legacy squads keep their old aggregate path.
        const light=(id,seg)=>lightSquadSide(id,b,6,key,store,{lineup:seg});
        const own=track(P,tid,()=>light(tid,home));
        const opp=Q?track(Q,oid,()=>light(oid,away)):{r:Math.max(0,4.4-b*.35+N(0,1.6)),er:Math.max(0,4.4-b*.35+N(0,1.6))};
        us=lightRuns(own,opp);op=lightRuns(opp,own);
      }
      const add=(p,id,o,us,op)=>{
        const row={d:day,o,us,op,k:g.k};
        if(id===G.user&&result?.watch)row.watch=result.watch;
        (p.pgR||=[]).push(row);
      };
      add(P,tid,nm,us,op);
      if(Q)add(Q,oid,tshort(tid),op,us);
      if(!fut&&g.cid)sisAdd(tid,g.cid,2);
      if(!fut&&mine){
        const me=tid===G.user;
        addLog(`1군 연습경기 ${me?nm:tshort(tid)}전 ${me?us:op}:${me?op:us}`);
      }
    });
  }
}
function sprcBoxTotals(store,tid,side,selection){
  if(!store._teams){
    store._legacy=Object.fromEntries(Object.entries(store).filter(([,a])=>Array.isArray(a)).map(([id,a])=>[id,a.slice()]));
    store._teams={};
  }
  const L=store._teams[tid]||={},people=store._people||={};
  for(const p of [...selection.chosen,...selection.pits]){
    const x=side.box.get(p.id);
    if(!x)continue;
    const delta=p.isP?[1,x.outs,x.h,x.er,x.bb,x.so]:[1,x.pa,x.ab,x.h,x.hr,x.bb,x.so,x.h+x.d+2*x.tr+3*x.hr];
    const a=L[p.id]||=Array(delta.length).fill(0);
    for(let i=0;i<delta.length;i++)a[i]+=delta[i]||0;
    const key=tid+':'+p.id;
    people[key]={id:p.id,name:p.name,isP:p.isP,pos:p.pos,role:p.role,team:tid};
    if(!p.isP){
      // Retain only the missing batting columns. The light ledger still uses
      // its original 8/6-column schema, including the strong-opponent split.
      const detail=(store._batDetails||={})[key]||=Array(CAMP_EXTRA_B.length).fill(0);
      CAMP_EXTRA_B.forEach((k,i)=>detail[i]+=x[k]||0);
    }
    lightTotal(store,p.id,delta.length);
  }
}
function sprcPlayGame(day,home,away,meta,record,store){
  if(!home.chosen.length&&!home.pits.length||away&&!away.chosen.length&&!away.pits.length)return null;
  const world=G,players={},clubs={};
  for(const [side,pool] of [['h',home],['a',away]]){
    if(!pool)continue;
    for(const p of [...pool.chosen,...pool.pits.slice(0,8)]){
      players[p.id]=JSON.parse(JSON.stringify({...p,hist:[],injHist:[],gl:null,team:null}));
      clubs[p.id]=meta[side].club;
    }
  }
  try{
    G={...world,players,nextId:1e8+(rngHash('campGuest',G.year,day,meta.h.club,meta.group)>>>0)%1000000*100,
      mgr:{},gplan:null};
    apDirty();
    const h=sprcPlayingSide(home,meta.h),a=sprcPlayingSide(away,meta.a);
    const r=simGame(day,null,null,false,{sides:{h,a},camp:true,pitchRecords:record});
    if(record)try{
      const kind=(meta.group==='futures'?'2군':'1군')+' 스프링캠프 · 연습경기';
      r.watch=specialGamePack(r,day,kind,meta,(id,K)=>{
        const line=store._teams?.[clubs[id]]?.[id];
        if(K===PRE_P)return K.map(k=>line?.[['g','outs','h','er','bb','so'].indexOf(k)]||0);
        const detail=store._batDetails?.[clubs[id]+':'+id];
        const fields=['g','pa','ab','h','hr','bb','so','tb'];
        return SPECIAL_PRE_B.map(k=>line?.[fields.indexOf(k)]??detail?.[CAMP_EXTRA_B.indexOf(k)]??0);
      });
    }catch(e){console.error('sprcStoreGame',e);}
    return r;
  }finally{G=world;apDirty();}
}

function sprcPlayingSide(pool,side){
  const {club,opp}=side,tid='camp:'+(club??'guest');
  const get=p=>G.players[p.id],B=pool?pool.chosen.map(get):[],P=pool?pool.pits.slice(0,8).map(get):[];
  const code=({npb1:'JP',npb2:'JP',cpbl:'TW',aus:'AU',us:'US'})[opp];
  const names=new Set(Object.values(G.players).map(p=>p.name));
  function guest(isP,pos){
    let name;
    if(code)name=ntNameOf(code,names);
    else{
      do{name=surAt(R())+pick(GN);}while(names.has(name)||BLOCK.has(name)||nameBad(name));
      names.add(name);
    }
    const base=pool?36:49-(SPRC_OPP[opp]?.b||0)*1.5;
    const p=newPlayer({isP,pos:pos==='DH'?'1B':pos,name,age:code?25:22,base:base+N(0,3),
      foreign:code?'용병':null,nat:code?NTN[code].n:null});
    if(pool)p.ntFill=1;
    return p;
  }
  // Incomplete local squads may borrow training partners for vacant slots.
  // They have no career IDs and are excluded from both camp ledgers.
  while(B.length<(pool?9:12)){
    const pos=FGPOS.find(k=>k!=='DH'&&!B.some(p=>p.pos===k))||['DH','C','SS','CF'][B.length-8];
    B.push(guest(false,pos));
  }
  while(P.length<(pool?4:8))P.push(guest(true,'P'));
  const ln=ntLineup(B.slice(0,9)),posOf=Object.fromEntries(FGPOS.map(k=>[ln[k].id,k]));
  const order=orderList(ORDER.map(k=>ln[k]),null),[sp,...pen]=P;
  const s={tid,rot:null,order,posOf,bench:B.slice(9),out:[],defv:teamDefV(ln),spAll:[sp],short:false,pen,
    used:new Set([sp.id]),cur:sp,sp,curIsSP:true,idx:0,box:new Map(),pitchers:[sp.id],entry:{},exit:{},
    farm:true,fest:true,camp:true,pitchPool:new Set(P.map(p=>p.id)),changes:[]};
  s.start=order.map((p,o)=>({id:p.id,n:p.name,o,pos:posOf[p.id]}));
  s.box.set(sp.id,pz());
  order.forEach(p=>s.box.set(p.id,bz()));
  sideTraits(s);
  return s;
}
/* Rotate the three reserves in together before the sixth defensive inning.
   Prefer each player's natural position and preserve the batting slot. */
function sprcChangeField(s,half,at){
  if(!s.bench.length)return;
  s.outI={}; s.subIn={};
  for(const q of s.bench){
    const value=p=>{
      const k=s.posOf[p.id];
      return k===q.pos?200:k==='DH'?60:k==='C'?-100:posScore(q,k);
    };
    const old=s.order.filter(p=>s.subIn[p.id]==null).sort((a,b)=>value(b)-value(a))[0];
    const i=s.order.indexOf(old);
    s.outI[old.id]=s.subIn[q.id]=i;
    s.posOf[q.id]=s.posOf[old.id]; s.order[i]=q;
    s.out.push(old); s.box.set(q.id,bz());
  }
  s.bench=[];
  s.changes.push({at,half,lineup:s.order.map((p,o)=>({id:p.id,n:p.name,o,pos:s.posOf[p.id]}))});
  s.defv=sideDefV(s);
  sideTraits(s);
}
