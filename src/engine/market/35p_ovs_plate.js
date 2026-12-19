/* Overseas regular-season box scores. Each seven-day window gets its own keyed
   stream. A dated substream posts the games on the existing schedule, so roster
   moves never rewrite a prior result or expose games that have not happened. */
const OVS_ENV={
  MLB:{hit:.261,hr:.039,k:.225,bb:.086,xb:.244},
  AAA:{hit:.267,hr:.036,k:.233,bb:.100,xb:.249},
  NPB:{hit:.248,hr:.025,k:.193,bb:.075,xb:.224},
  CPBL:{hit:.271,hr:.025,k:.170,bb:.080,xb:.235},
  LMB:{hit:.277,hr:.033,k:.181,bb:.091,xb:.254}
};
let ovsPlateHold=0;
const ovsPlateKey=l=>l==='NPB 2군'?null:OVS_ENV[ovlKey(l)]?ovlKey(l):null;
function ovsPlateOn(lg,y=G.year){
  if(WORLD_BUILD||ovsPlateHold||!lg)return false;
  const L=G.ovl?.[lg];
  return L?.cur?.y===y?L.cur.gm?.stat===1:!!L?.h?.some(h=>h.y===y&&h.stat===1);
}
function ovsPlateBlank(y,l,c,stint,pitch,relief){
  const row={y,l,c,g:0,sim:1};
  if(stint!=null)row.stint=stint;
  if(pitch)Object.assign(row,{outs:0,h:0,hr:0,bb:0,hbp:0,so:0,er:0,r:0,rp:relief?1:0,gs:0,w:0,lo:0,sv:0,hld:0}); /* lo: losses (l is the league in compact rows) */
  else Object.assign(row,{pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,r:0,rbi:0,sf:0});
  return row;
}
function ovsPlateCompact(e){
  if(WORLD_BUILD||ovsPlateHold)return null;
  if(e.cu?.sim===1&&e.cu.y===G.year)return e.cu;
  return ovsPlateOn(e.lg)?ovsPlateBlank(G.year,WPS_LV[e.lg],e.c,e.osn,!!e.P,e.ro!=='SP'):null;
}
const ovsPlatePlayed=h=>!!(h&&(h.pa||h.outs||h.g));
function ovsPlateAbroad(a,y=G.year){
  if(!ovsPlateOn(ovsPlateKey(a.lg),y))return null;
  const h=a.plate;
  if(h?.y===y&&h.lvl===a.lg&&h.c===a.ci)return h;
  const {l,...empty}=ovsPlateBlank(y,a.lg,a.ci,a.stint,!!a.isP,(a.fr?.role||'SP')!=='SP');
  return {...empty,lvl:l};
}
const ovsPlatePoolClub=(e,lg)=>Number.isInteger(e.plate?.c)&&OVL_C[lg]?.[e.plate.c]&&ovsPlateKey(e.plate.l)===lg?e.plate.c:Number.isInteger(e.c)&&OVL_C[lg]?.[e.c]?e.c:ovlHashIdx('ovs-plate-pool-'+lg,e.i,OVL_C[lg].length);
function ovsPlatePool(e){
  if(WORLD_BUILD||ovsPlateHold)return null;
  if(e.plate?.sim===1&&e.plate.y===G.year)return e.plate;
  const lg=ovsPlateKey(e.l);
  return ovsPlateOn(lg)?ovsPlateBlank(G.year,e.l,ovsPlatePoolClub(e,lg),null,!!e.P,e.ro!=='SP'):null;
}
function ovsPlateGroups(lg,y,only=null){
  const [start,end]=ovgmBounds(lg,y),elapsed=G.day-start,length=end-start;
  const clubs=OVL_C[lg].map(()=>[]), add=(c,p)=>{ if((only==null||c===only)&&clubs[c])clubs[c].push(p); };
  for(const e of [...(G.wps?.L||[]),...ovrAll()]){
    if(e.lg!==lg||only!=null&&e.c!==only||e.ret||e.out||e.fa||e.dfa||ovgmSeason(lg,y)&&e.ct?.y<=0)continue;
    const at=e.ij?.y===y?Math.round(e.ij.f*length):Infinity;
    if(elapsed>=at&&elapsed<at+e.ij.d)continue;
    add(e.c,{id:e.i,r:e.r,p:!!e.P,role:e.ro,pos:e.ps,e,k:0});
  }
  for(const a of G.abroad||[]){
    if(a.back||a.end!=null||ovsPlateKey(a.lg)!==lg||(a.y1??a.y+1)>y||(a.d??-1)>G.day)continue;
    let p=a.fr||G.players[a.id];
    if(!p&&a.pj)try{p=JSON.parse(a.pj);}catch(e){continue;}
    if(!p?.r)continue;
    if(!a.fr&&(p.injOut||0)>elapsed+Math.max(0,start-(a.d??start)))continue;
    if(a.gij&&ovzqOut(a))continue; /* 12-19: hurt in a game (35zq) */
    const c=a.ci??ovlIdx(a.lg,a.club);
    if(only==null&&a.ci==null&&clubs[c])a.ci=c;
    add(c,{id:a.id,r:p.r,p:!!a.isP,role:p.role||(p.r.sta>=48?'SP':'RP'),pos:p.pos,e:a,k:1});
  }
  for(const e of G.ovp?.L||[]){
    if(ovsPlateKey(e.l)!==lg)continue;
    add(ovsPlatePoolClub(e,lg),{id:e.i,r:e.r,p:!!e.P,role:e.ro,pos:e.ps,e,k:2});
  }
  for(const id of G.fmarket||[]){
    const p=G.players[id];if(!p||p.team!=null||p.ovRecruit||p.inq)continue;
    const src=ovsPlateMarketClub(p);if(ovsPlateKey(src.l)!==lg)continue;
    add(src.c,{id,r:p.r,p:p.isP,role:p.role||(p.r.sta>=48?'SP':'RP'),pos:p.pos,e:p,k:3,src});
  }
  return clubs;
}
const ovsPlateBatV=p=>(p.r.con+p.r.pow+p.r.eye)/3;
const ovsPlatePitV=p=>(p.r.stf+p.r.ctl)/2;
function ovsPlateTeam(people,game,lg){
  const unique=[...new Map(people.map(p=>[p.id,p])).values()];
  const bats=unique.filter(p=>!p.p).sort((a,b)=>ovsPlateBatV(b)-ovsPlateBatV(a)||a.id-b.id);
  const arms=unique.filter(p=>p.p).sort((a,b)=>ovsPlatePitV(b)-ovsPlatePitV(a)||a.id-b.id);
  const bat=[],used=new Set();
  for(const pos of ['C','SS','2B','CF','3B','RF','LF','1B','DH']){
    const p=bats.find(x=>x.pos===pos&&!used.has(x.id));
    if(p){ bat.push(p);used.add(p.id); }
  }
  for(const p of bats)if(bat.length<9&&!used.has(p.id))bat.push(p);
  bat.sort((a,b)=>ovsPlateBatV(b)-ovsPlateBatV(a)||a.id-b.id);
  /* The bench rotates into the last two slots. Sparse legacy clubs can use
     a shorter order, with team-only replacement outs if nobody is available. */
  const bench=bats.filter(p=>!bat.includes(p));
  if(bench.length&&bat.length===9&&game%3===2)bat[8]=bench[Math.floor(game/3)%bench.length];
  const rotation=arms.filter(p=>p.role==='SP').slice(0,5);
  const sp=rotation.length?rotation[game%rotation.length]:arms[game%arms.length];
  const pen=arms.filter(p=>p!==sp&&!rotation.includes(p)), n=pen.length;
  const rp=n?pen[(game*2)%n]:sp, end=n>1?pen[(game*2+1)%n]:rp;
  const z=wpsSt(lg)-8, r={con:z,pow:z,eye:z,stf:z,ctl:z,sta:45};
  const replacement={id:null,r,p:true,k:-1};
  return {bat:bat.length?bat:[{id:null,r,p:false,k:-1}],sp:sp||replacement,arms:[sp||replacement,rp||replacement,end||replacement]};
}
function ovsPlateLine(p,lg,c,y){
  if(p.row)return p.row;
  const e=p.e,l=WPS_LV[lg];
  if(p.k===0){
    if(!e.cu?.sim||e.cu.y!==y)e.cu=ovsPlateBlank(y,l,c,e.osn,p.p,p.role!=='SP');
    return p.row=e.cu;
  }
  if(p.k===1){
    if(e.plate?.y!==y||e.plate.c!==c||e.plate.lvl!==e.lg){
      const {l,...row}=ovsPlateBlank(y,e.lg,c,e.stint,p.p,p.role!=='SP');
      e.plate={...row,lvl:l};
    }
    return p.row=e.plate;
  }
  if(p.k===2){
    if(e.plate?.y!==y||e.plate.c!==c||e.plate.l!==e.l)e.plate=ovsPlateBlank(y,e.l,c,null,p.p,p.role!=='SP');
    return p.row=e.plate;
  }
  if(p.k===3){
    const row=e.ovPlateLive?.y===y&&e.ovPlateLive.l===p.src.l&&e.ovPlateLive.c===c?e.ovPlateLive:ovsPlateBlank(y,p.src.l,c,null,p.p,p.role!=='SP');
    return p.row=e.ovPlateLive=row;
  }
  return p.row=ovsPlateBlank(y,l,c,null,p.p,false);
}
function ovsPlateOdds(b,p,ev,st,f=null){
  // Contact produces hits, power changes extra-base mix, eye and control
  // change walks, and stuff shifts strikeouts and contact quality.
  const con=b.r.con-st,pow=b.r.pow-st,eye=b.r.eye-st,stf=p.r.stf-st,ctl=p.r.ctl-st;
  const bb=clamp(ev.bb+eye*.002-ctl*.0016+(f?.bb||0),.025,.185), hbp=.009;
  const k=clamp(ev.k+stf*.0024-con*.002-.0005*eye+(f?.k||0),.07,.40);
  const hr=clamp(ev.hr+pow*.0012-stf*.0006+(f?.hr||0),.004,.091);
  const hit=clamp(ev.hit*(1-bb-hbp)+con*.0024-stf*.0013+(f?.hit||0),.125,.345);
  return [bb,bb+hbp,bb+hbp+k,bb+hbp+k+hr,bb+hbp+k+Math.max(hr,hit),clamp(ev.xb+pow*.003+(f?.xb||0),.13,.40)];
}
/* Each side completes three outs per inning. Runners remember the pitcher who
   put them on base, so inherited runners count against the right pitcher. */
const OVS_PLATE_KEYS=['pa','ab','h','d','tr','hr','bb','hbp','so','r','rbi','sf'];
function ovsPlateSide(bats,arms,env,st,attack=null,defense=null){
  const factors=arms.map((p,i)=>attack?ovgmFactors(attack,defense,i!==0):null);
  const odds=arms.map((p,i)=>bats.map(b=>ovsPlateOdds(b,p,env,st,factors[i])));
  const bRows=bats.map(b=>b.row), pRows=arms.map(p=>p.row), seen=new Set();
  const played=bRows.slice();
  const prior=OVS_PLATE_KEYS.map(k=>bRows.reduce((n,b)=>n+(b[k]||0),0));
  for(const row of bRows){
    row.g++;
    if(attack){row.sb??=0;row.cs??=0;row.sh??=0;}
  }
  const state={runs:0,outs:0,next:0,sb:0,cs:0,sh:0,advance:0,thrown:0,spOut:0,pRows,cur:null,T:null};
  const bases=[null,null,null],charge=[null,null,null],unearned=[false,false,false];
  const score=(i,b)=>{ bases[i].r++;if(!unearned[i])charge[i].er++;else charge[i].ue=(charge[i].ue||0)+1;charge[i].r++;b.rbi++;state.runs++;if(state.T)state.T.run(state,charge[i]);bases[i]=charge[i]=null;unearned[i]=false; };
  const move=(from,to)=>{ bases[to]=bases[from];charge[to]=charge[from];unearned[to]=unearned[from];bases[from]=charge[from]=null;unearned[from]=false; };
  const add=(b,p)=>{ bases[0]=b;charge[0]=p; };
  const homer=(b,p)=>{ b.h++;b.hr++;p.h++;p.hr++;for(let i=2;i>=0;i--)if(bases[i])score(i,b);b.r++;b.rbi++;p.er++;p.r++;state.runs++;if(state.T)state.T.run(state,p); };
  const visit=p=>{ if(!seen.has(p)){p.g++;seen.add(p);} if(state.T&&state.cur!==p)state.T.enter(state,p); };
  const pa=(b,p)=>{ b.pa++;p.bf=(p.bf||0)+1; };
  const start=clamp(Math.round((arms[0].r.sta||50)*.18+7),13,21)+
    (defense?.t.hook==='quick'?-3:defense?.t.hook==='deep'?3:0);
  const putout=(s,p)=>{state.outs++;p.outs++;if(s===0)state.spOut++;};
  const erase=i=>{bases[i]=charge[i]=null;unearned[i]=false;};
  // This state bats with one club and tracks the other club's pitchers.
  // Queue a pinch hitter until the actual plate appearance, and remove the pitcher batting in that slot.
  let pendingPinch=null,forcedArm=0,armIndex=0,pitcherSlot=null; const leftMound=new Set();
  state.armAt=()=>arms[armIndex];
  state.linkPitcherSlot=(field,toBat)=>{ pitcherSlot={field,toBat,id:field.armAt().id}; };
  state.pinch=(p,field)=>{ if(p)pendingPinch={p,field}; };
  state.pinchReplace=()=>{
    const out=arms[armIndex], next=arms.findIndex((a,i)=>i>armIndex&&a.id!==out.id&&!leftMound.has(a.id)&&!seen.has(pRows[i]));
    if(next<0)return false; // no available pitcher to take over this no-DH slot
    leftMound.add(out.id);forcedArm=next;return true;
  };
  const battingSlotAt=index=>{
    if(index!==bRows.length-1)return;
    let p=null;
    if(pendingPinch){
      const {p:pinch,field}=pendingPinch;pendingPinch=null;
      if(!field||field.pinchReplace())p=pinch;
    }
    if(!p&&pitcherSlot){
      const arm=pitcherSlot.field.armAt();
      if(arm.id!==pitcherSlot.id){ pitcherSlot.id=arm.id; p=pitcherSlot.toBat(arm); }
    }
    if(!p)return;
    if(!played.includes(p.row)){
      for(let i=0;i<OVS_PLATE_KEYS.length;i++)prior[i]+=p.row[OVS_PLATE_KEYS[i]]||0;
      p.row.g++;p.row.sb??=0;p.row.cs??=0;p.row.sh??=0;played.push(p.row);
    }
    bRows[index]=p.row;
    for(let i=0;i<arms.length;i++)odds[i][index]=ovsPlateOdds(p,arms[i],env,st,factors[i]);
  };
  state.inning=(automatic=false,target=Infinity,inning=1)=>{
    const tac=attack&&ovgmGameTactics(attack,defense,inning);
    bases.fill(null);charge.fill(null);unearned.fill(false);
    if(automatic){
      bases[1]=bRows[(state.next+bRows.length-1)%bRows.length];
      charge[1]=pRows[2];unearned[1]=true;
    }
    for(let n=0;n<3&&state.runs<target;){
      let s=Math.max(forcedArm,state.outs<start?0:state.outs<24?1:2); if(leftMound.has(arms[s].id))s=forcedArm; const p=pRows[s]; armIndex=s;
      visit(p);
      // A caught runner can complete the inning without consuming a batter.
      if(tac?.steal&&bases[0]&&!bases[1]&&R()<tac.steal){
        const runner=bases[0];
        if(R()<tac.safe){
          runner.sb=(runner.sb||0)+1;state.sb++;move(0,1);
        }else{
          runner.cs=(runner.cs||0)+1;state.cs++;erase(0);putout(s,p);n++;continue;
        }
      }
      const i=state.next++%bRows.length; battingSlotAt(i); const b=bRows[i],o=odds[s][i];
      pa(b,p);
      if(tac?.bunt&&n===0&&(bases[0]||bases[1])&&!bases[2]&&R()<tac.bunt){
        putout(s,p);n++;
        if(R()<.76){
          if(bases[1])move(1,2);if(bases[0])move(0,1);
          b.sh=(b.sh||0)+1;state.sh++;
        }else b.ab++;
        continue;
      }
      const u=R();
      if(u<o[1]){
        if(u<o[0]){b.bb++;p.bb++;}else{b.hbp++;p.hbp++;}
        if(bases[0]){if(bases[1]){if(bases[2])score(2,b);move(1,2);}move(0,1);} add(b,p);
      }else if(u<o[3]&&u>=o[2]){ b.ab++;homer(b,p); }
      else if(u>=o[3]&&u<o[4]){
        b.ab++;b.h++;p.h++;const x=R(), extra=x<o[5]?x<o[5]*.095?3:2:1; let credit=extra;
        for(let j=2;j>=0;j--)if(bases[j]){
          let to=j+extra;
          if(!tac){
            if(extra===1&&j>0&&R()<(j===1?.46:.30))to++;
          }else if(to<3&&(to===2||!bases[to+1])&&R()<(j===1?.46:.28)+tac.advance){
            if(tac.risk&&R()<tac.risk){
              state.thrown++;erase(j);putout(s,p);n++;if(n===3)break;
              continue;
            }
            state.advance++;to++;
          }
          if(to>=3){score(j,b);if(state.runs>=target){credit=Math.min(credit,3-j);break;}}else move(j,to);
        }
        if(credit===3)b.tr++;else if(credit===2)b.d++;
        if(state.runs<target){bases[extra-1]=b;charge[extra-1]=p;}
      }else{
        putout(s,p);n++;
        if(u<o[2]){b.ab++;b.so++;p.so++;}
        else if(bases[2]&&n<3&&R()<(tac?.sac??.22)){b.sf++;score(2,b);}
        else{b.ab++;if(bases[1]&&!bases[2]&&n<3&&R()<.18)move(1,2);}
      }
    }
    bases.fill(null);charge.fill(null);
  };
  // Finite tie-break in the extremely rare game still level after 18 innings.
  state.walkoff=()=>{const b=bRows[state.next++%bRows.length],p=pRows[2];visit(p);pa(b,p);b.ab++;homer(b,p);};
  state.tally=(a,other)=>{for(let i=0;i<OVS_PLATE_KEYS.length;i++){const k=OVS_PLATE_KEYS[i]; a[i]+=played.reduce((n,b)=>n+(b[k]||0),0)-prior[i];} a[12]+=other.outs;a[13]+=other.runs;a[14]++;};
  return state;
}
/* Starts and decisions from the simulated game (stat-lines 12-16; cafe "해외 리그 선수 기록 제대로"). Each side's pitchers pitch in the other
   side's batting state, so a pitcher's lead = his club's runs minus the batting club's runs. Winner: the batting club's pitcher of record when it
   took the lead for good (a starter needs 5 innings, else the first reliever); loser: the pitcher charged with that go-ahead run. Save: the
   winning club's finisher (not its starter or the winner) who came in leading by 1~3, or leading and got 9+ outs. Hold: any other reliever who came
   in leading by 1~3 and left still leading, without a decision. No draws. A season row made before these columns (gs missing) is first filled once
   from its own line (lineFill, seeded by the row), then counts on. */
const OVS_DEC=['gs','w','lo','sv','hld']; /* lo = losses: l is the league in compact rows */
function ovsDecInit(row){ if(!row||row.gs!=null)return row; const f=row.g&&row.outs?lineFill(row,true,['ovs-dec-init',row.y,row.l??row.lvl,row.c??'',row.stint??'',row.g,row.outs,row.er]):null; for(const k of OVS_DEC)if(row[k]==null)row[k]=f?f[k==='lo'?'l':k]:0; return row; }
function ovsDecTrack(home,away){ const other=X=>X===home?away:home, lead=X=>other(X).runs-X.runs;
  const T={ent:new Map(),go:{},
    enter(X,p){ const prev=X.cur; if(prev){ const e=T.ent.get(prev); if(e&&e.x==null)e.x=lead(X); } X.cur=p; if(!T.ent.has(p))T.ent.set(p,{n:lead(X),x:null,o:p.outs,X}); },
    run(X,charged){ if(X.runs-1===other(X).runs){ const O=other(X); T.go[X===home?'h':'a']={w:O.cur||O.pRows[0],l:charged}; } } };
  home.T=away.T=T; return T; }
function ovsDecide(home,away,T){ for(const X of [home,away]){ const e=T.ent.get(X.cur); if(e&&e.x==null)e.x=lead0(X); }
  function lead0(X){ return (X===home?away:home).runs-X.runs; }
  for(const p of T.ent.keys())ovsDecInit(p); for(const X of [home,away])if(X.pRows[0]&&T.ent.has(X.pRows[0]))X.pRows[0].gs++;
  const win=home.runs>away.runs?'h':away.runs>home.runs?'a':null; let wp=null, lp=null, svp=null;
  if(win){ const W=win==='h'?away:home, L=W===home?away:home, g=T.go[win], sp=W.pRows[0]; wp=g?.w||sp; lp=g?.l||L.pRows[0];
    if(wp===sp&&W.spOut<15){ const rel=[...T.ent.entries()].find(([p,e])=>e.X===W&&p!==sp); if(rel)wp=rel[0]; }
    if(wp){ ovsDecInit(wp); wp.w++; } if(lp&&lp!==wp){ ovsDecInit(lp); lp.lo++; }
    const f=W.cur, e=T.ent.get(f); if(f&&f!==sp&&f!==wp&&e&&e.n>0&&(e.n<=3||f.outs-e.o>=9)){ f.sv++; svp=f; } }
  for(const [p,e] of T.ent){ if(p===e.X.pRows[0]||p===e.X.cur||p===wp||p===lp||p===svp)continue; if(e.n>0&&e.n<=3&&e.x>0)p.hld++; } }
function ovsPlateDay(lg,L){
  const C=L.cur,gm=C.gm,day=G.day,clubs=ovsPlateGroups(lg,C.y),ev=OVS_ENV[lg],st=wpsSt(lg),out=[];
  if(gm.rules===1)return ovgmPlayDay(lg,C,clubs);
  const week=Math.floor((day-ovgWin(C.y)[0])/7);
  withRng(rngHash('ovs-plate',lg,C.y,week,day),()=>{
    const ord=clubs.map((_,i)=>i);
    for(let i=ord.length-1;i>0;i--){ const j=ri(0,i); [ord[i],ord[j]]=[ord[j],ord[i]]; }
    for(let i=0;i+1<ord.length;i+=2){
      const h=ord[i],a=ord[i+1],H=ovsPlateTeam(clubs[h],gm.sp[h]++,lg),A=ovsPlateTeam(clubs[a],gm.sp[a]++,lg);
      for(const [team,c] of [[H,h],[A,a]])for(const p of [...team.bat,...team.arms])ovsPlateLine(p,lg,c,C.y);
      const home=ovsPlateSide(H.bat,A.arms,ev,st),away=ovsPlateSide(A.bat,H.arms,ev,st),dk=ovsDecTrack(home,away);
      for(let n=1;n<=18;n++){away.inning();home.inning();if(n>=9&&home.runs!==away.runs)break;}
      if(home.runs===away.runs)home.walkoff();ovsDecide(home,away,dk);
      const win=home.runs>away.runs;
      gm.W[win?h:a]++;gm.Lo[win?a:h]++;gm.RS[h]+=home.runs;gm.RA[h]+=away.runs;gm.RS[a]+=away.runs;gm.RA[a]+=home.runs;
      home.tally(gm.tot[h],away);away.tally(gm.tot[a],home);
      out.push([h,a,home.runs,away.runs,H.sp.id,A.sp.id]);
    }
  });
  gm.d=day;gm.last.unshift({d:day,g:out});if(gm.last.length>OVG_KEEP)gm.last.length=OVG_KEEP;
  return out.length;
}
function ovsPlateMarketClub(p){
  if(p.ovPlatePool)return p.ovPlatePool;
  const l=p.prevLvl,lg=ovsPlateKey(l);
  return {l,c:lg?ovsPlatePoolClub({i:p.id},lg):null};
}
function ovsPlateMarketLine(p){
  if(WORLD_BUILD||ovsPlateHold)return null;
  const e=p.ovRecruit&&!p.ovRecruit.joined?wpsGet(p.id):null;
  if(e)return ovsPlateCompact(e);
  if(p.team!=null||p.inq)return null;
  const src=ovsPlateMarketClub(p);
  if(ovsPlateOn(ovsPlateKey(src.l)))return p.ovPlateLive?.y===G.year?p.ovPlateLive:ovsPlateBlank(G.year,src.l,src.c,null,p.isP,p.role!=='SP');
  return null;
}

function ovsPlatePublicNow(p){
  const played=ovsPlateMarketLine(p);
  if(!played)return p.now;
  if(!ovsPlatePlayed(played))return null;
  const {l,...row}=played;
  return {...row,lvl:ovsCandLvlOf(l)};
}

/* Retain individual lines which would otherwise be lost when a free agent or
   scouting-pool entry leaves. Ordinary club stints stay on the player. */
function ovsPlateArchive(id,name,row){
  if(WORLD_BUILD||ovsPlateHold||!row?.sim||!ovsPlatePlayed(row))return;
  const L=G.ovl?.[ovsPlateKey(row.l||row.lvl)];
  const box=L?.cur?.y===row.y?L.cur.gm:L?.h?.find(h=>h.y===row.y);
  if(!box||box.stat!==1)return;
  const key=[id,row.c,row.stint??0].join(':');
  (box.dep=box.dep||{})[key]={id,name,...row};
}
function ovsPlateDeparture(p){
  if(!p?.ovPlateLive)return;
  const current=(G.ovp?.L||[]).some(e=>e.i===p.id&&e.plate===p.ovPlateLive);
  if(!current)ovsPlateArchive(p.id,p.name,p.ovPlateLive);
}
/* review11 12-12: an unsigned market candidate keeps his played season when he is
   still on the market at season close (next season's first game starts a new
   row). Keyed by season/level/club, so repeated calls change nothing. No RNG. */
function ovsPlateMarketClose(y=G.year){
  if(WORLD_BUILD||ovsPlateHold)return 0;
  let n=0;
  for(const id of G.fmarket||[]){
    const p=G.players[id],row=p?.ovPlateLive;
    if(!p||p.team!=null||!row?.sim||row.y!==y||!ovsPlatePlayed(row))continue;
    const q=ovpLineE({...row,lvl:row.l},y),L=p.ovpL=p.ovpL||[];
    const i=L.findIndex(l=>l.y===q.y&&l.l===q.l&&(l.c??'')===(q.c??'')&&(l.stint??'')===(q.stint??''));
    if(i<0)L.push(q);else L[i]=q;
    ovsPlateArchive(p.id,p.name,row);n++;
  }
  return n;
}

/* Keep a separate stream per fixture. A new call-up or a walk-off in one
   park must not shift every other club's plate appearances on that day. */
function ovgmGame(lg,C,clubs,h,a,post=null){
  const gm=post||C.gm,env=OVS_ENV[lg],st=wpsSt(lg);
  const H=ovgmField(lg,h,clubs[h],gm.sp[h],G.day,C.y),A=ovgmField(lg,a,clubs[a],gm.sp[a],G.day,C.y);
  for(const [team,c] of [[H,h],[A,a]])for(const p of [...team.bat,...team.arms]){
    if(post)p.row=ovsPlateBlank(C.y,WPS_LV[lg],c,null,p.p,p.role!=='SP');
    else if(p.k===-2)p.row=ovgmPitcherBatLine(ovsPlateLine(p.arm,lg,c,C.y),lg,C.y,c);
    else ovsPlateLine(p,lg,c,C.y);
  }
  if(!ovgmUsesDH(lg,h,C.y)){
    ovgmBatPitcher(H,lg,C.y,h);ovgmBatPitcher(A,lg,C.y,a);
  }
  const hp=ovgmMatchPlan(lg,h),ap=ovgmMatchPlan(lg,a),zq=post?null:ovzqSnap(H,A); /* 12-19: box score and injuries (35zq) */
  const home=ovsPlateSide(H.bat,A.arms,env,st,hp,ap),away=ovsPlateSide(A.bat,H.arms,env,st,ap,hp),dk=ovsDecTrack(home,away);
  // A relief pitcher inherits the pitcher's batting-order spot in a no-DH game.
  const armBat=(p,c)=>({...ovgmAsBatter(p,lg),row:ovgmPitcherBatLine(p.row,lg,C.y,c)});
  if(H.pinch)home.linkPitcherSlot(away,p=>armBat(p,h)); if(A.pinch)away.linkPitcherSlot(home,p=>armBat(p,a));
  const auto=!post&&(lg==='MLB'||lg==='AAA'),draw=post?post.draw:!auto,max=draw?12:30;
  let inning=1;
  for(;inning<=max;inning++){
    if(inning===7){home.pinch(H.pinch,away);away.pinch(A.pinch,home);}
    away.inning(auto&&inning>9,Infinity,inning);
    if(inning>=9&&home.runs>away.runs)break;
    home.inning(auto&&inning>9,inning>=9?away.runs+1:Infinity,inning);
    if(inning>=9&&home.runs!==away.runs)break;
  }
  // The American leagues always play to a decision. Keep the legacy safety
  // valve for a tied 30th inning. Japan and Taiwan can finish level.
  if(!draw&&home.runs===away.runs)home.walkoff();
  ovsDecide(home,away,dk);
  const result=[h,a,home.runs,away.runs,H.sp.id,A.sp.id,Math.min(inning,max)];
  gm.tactics??={};
  for(const [c,side,other] of [[h,home,away],[a,away,home]]){
    const record=gm.tactics[c]??={games:0,spOut:0,sb:0,cs:0,sh:0,advance:0,thrown:0};
    record.games++;record.spOut+=other.spOut;
    for(const key of ['sb','cs','sh','advance','thrown'])record[key]+=side[key];
  }
  if(post)return result;
  if(zq)try{ ovzqAfter(lg,C,h,a,H,A,zq,home.runs,away.runs,result[6]); }catch(e){ console.error(e); }
  if(home.runs===away.runs){gm.T[h]++;gm.T[a]++;}
  else{
    const win=home.runs>away.runs?h:a,loss=win===h?a:h;
    gm.W[win]++;gm.Lo[loss]++;gm.hh[win][loss]++;
  }
  gm.sp[h]++;gm.sp[a]++;
  gm.RS[h]+=home.runs;gm.RA[h]+=away.runs;gm.RS[a]+=away.runs;gm.RA[a]+=home.runs;
  home.tally(gm.tot[h],away);away.tally(gm.tot[a],home);
  return result;
}
function ovgmPlayDay(lg,C,clubs){
  const gm=C.gm,d=G.day,round=ovgmSchedule(lg,C.y,gm)[ovgmDayIndex(lg,C.y,d,gm)];
  const out=round.map(([h,a])=>withRng(rngHash('ovgm-game',lg,C.y,d,h,a),()=>ovgmGame(lg,C,clubs,h,a)));
  // The bracket and the schedule are derived. Only runs and innings are
  // needed to show the entire calendar once an older box score is dropped.
  (gm.scores??=[])[ovgmDayIndex(lg,C.y,d,gm)]=out.flatMap(g=>[g[2],g[3],g[6]]);
  ovgmHalfSeal(lg,gm);
  gm.d=d;gm.last.unshift({d,g:out});
  if(gm.last.length>OVG_KEEP)gm.last.length=OVG_KEEP;
  return out.length;
}
