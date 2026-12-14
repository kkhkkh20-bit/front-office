/* Read-only extension for tools/measure-longrun-1212.cjs. No mode override.
   Compare deliveries to the final scorebook and both season ledgers, including
   the pitch types of individual pitchers. Keep raw sequences only until the
   game is committed. No use of pitchClass, pitchCount or pitchStatsPA here.
   Set PITCH_AUDIT_LEGACY=1 only when measuring a pre-change engine. */
const measurementSeason=(()=>{
  const sim=simGame,apply=applyGame,farm=applyFarm,pa=pePA,resolve=outcome,engine=peResolve;
  const legacy=process.env.PITCH_AUDIT_LEGACY==='1';
  const park=suspPark, played=new WeakMap(),pending=new Map(),resumes=new WeakMap();
  const countKeys=['n','swings','whiffs','outside','chases','called','zone','zswings','zwhiffs','fouls','inplay'];
  if(!legacy)countKeys.push('foulOuts');
  const typeKeys=['n','swings','whiffs','outside','chases','zone','velo','rpm','ab','h'];
  const anchors={bb:'BB',k:'K',hbp:'HBP'};
  const line=keys=>Object.fromEntries(keys.map(k=>[k,0]));
  const start=()=>({games:0,pa:0,bunts:0,ibb:0,ordinary:0,simulated:0,reweighted:0,pc:0,firstAB:0,firstH:0,
    tracked:0,ev:0,la:0,hard:0,hard95:0,exact152:0,barrels:0,oldOnly:0,newOnly:0,calledK:0,firstSwing:0,
    foulFielders:{},foulTag:0,foulSF:0,
    gapHits:Object.fromEntries(['1B','2B','3B','HR'].map(k=>[k,{left:0,right:0,deepLeft:0,deepRight:0,n:0}])),
    targets:Object.fromEntries(Object.keys(anchors).map(k=>[k,{expected:0,variance:0,observed:0}])),
    ...line(countKeys),box:line(['ab','h','d','tr','hr','so','bb','hbp','sf','sh','er','outs','r'])});
  let current=null,delivery=null,season;
  function begin(){
    season={regular:start(),farm:start(),post:start(),pit:{},bat:{},first:{},byCount:{},locations:{},
      lines:{},grids:{regular:Array(256).fill(0),farm:Array(256).fill(0)},faults:{},resumed:0};
  }
  begin();
  function check(value,name){
    if(!value){
      if(!season.faults[name])H.log('Pitch mismatch '+name+' day '+G.day);
      season.faults[name]=(season.faults[name]||0)+1;
    }
  }
  pePA=function(b,p,prof,S,K){
    const r=pa.apply(this,arguments);
    if(current){
      delivery={seq:r.seq,reweighted:!!K.byCount};
      check(K.byCount||K.ok&&K.err<=PE.tol,'invalid pitch solution');
      if(!legacy)for(const x of r.seq)check(prof.pitches.some(q=>q.name===x.t&&q.active!==false&&
        (prof.pitches.length===1||q.use!==0)),'inactive pitch thrown');
    }
    return r;
  };
  peResolve=function(b,p,fs,A){
    const r=engine.apply(this,arguments);
    /* The engine applies preferences, traits and orders to A before it
       simulates. Save the final conditional probabilities for this PA. */
    if(current&&delivery)delivery.target={bb:A.bb,k:A.k,hbp:A.hbp};
    return r;
  };
  outcome=function(b,p){
    delivery=null;
    const result=resolve.apply(this,arguments);
    if(current)current.push({b:b.id,p:p.id,delivery,right:b.bt==='양'?p.th==='좌':b.bt!=='좌'});
    delivery=null;
    return result;
  };
  /* Games can share teams and date (doubleheaders, Futures). Follow the
     actual suspended-game id through snapshot rewrites and retries. A trial
     continuation must never mutate the original, pre-halt observations. */
  suspPark=function(day,h,a,g){
    const entry=park.apply(this,arguments);
    if(played.has(g))pending.set(entry.id,{raw:played.get(g),rows:g.pbp.slice()});
    return entry;
  };
  simGame=function(day,h,a,ps,options){
    if(WORLD_BUILD||(!ps&&day<G.cal.open&&!options?.farm)||options?.sides&&!options?.farm)return sim.apply(this,arguments);
    const previous=current, saved=options?.resume&&(G.suspG||[]).find(e=>e.snap===options.resume);
    if(options?.resume)check(saved&&pending.has(saved.id),'missing pre-halt observations');
    current=saved?pending.get(saved.id)?.raw.slice()||[]:[];
    try{
      const g=sim.apply(this,arguments);
      played.set(g,current);
      if(saved)resumes.set(g,saved.id);
      return g;
    }finally{current=previous;}
  };
  function count(r,z,miss,sw,res,type){
    r.n++;
    if(sw)r.swings++;
    if(miss)r.whiffs++;
    if(z)r.zone++;else{r.outside++;if(sw)r.chases++;}
    if(type)return;
    if(z&&sw)r.zswings++;
    if(z&&miss)r.zwhiffs++;
    if(res==='타격')r.inplay++;
    if(res==='파울')r.fouls++;
    if(res==='스트라이크'||res==='루킹 삼진')r.called++;
  }
  /* First-team regular-season splits use the count before the pitch.
     Attribute contact and HR to the actual final delivery, after scoring. */
  function split(rows,key,z,miss,sw,res,hit,o,ph,caught){
    const r=rows[key]??(rows[key]={...line(countKeys),h:0,hr:0,ev:0,hard:0});
    count(r,z,miss,sw,res);
    if(res==='타격'){
      r.h+=+hit;r.hr+=+(o==='HR');
      if(caught)r.foulOuts++;
      r.ev+=ph?.[0]||0;r.hard+=+(ph?.[0]>=(legacy?152:153));
    }
  }
  /* A player who leaves while two games are suspended receives his own
     lines for BOTH at departure. At the first resumption include the other
     game's pre-halt rows in a copy only. Neither count those rows in the
     league yet nor double count them at the second resumption. */
  function precredited(g,id,index,base,applyRow){
    if(legacy||!pending.size||G.players[id]||!G.arch?.[id])return base;
    let expected=base;
    for(const e of G.suspG||[]){
      if(e.id===resumes.get(g)||!e.snap?.gone?.[id])continue;
      const other=pending.get(e.id);
      check(!!other,'missing simultaneous halt');
      if(!other)continue;
      let n=0;
      for(const row of other.rows){
        if(typeof row[1]!=='number')continue;
        const event=row[18]?.bunt||row[18]?.ibb||row[3]==='SAC'?null:other.raw[n++];
        if(row[index]!==id)continue;
        if(expected===base){
          expected={...base};
          if(base.grid)expected.grid=base.grid.slice();
        }
        const ab=!row[13]&&!['SAC','HBP','BB'].includes(row[3]);
        applyRow(expected,row,ab,event);
      }
      check(n===other.raw.length,'simultaneous halt sequences');
    }
    return expected;
  }
  function countFirst(f,row,ab,event){
    f.pa++;f.pitches+=row[22]?.n??0;
    const bunt=row[18]?.bunt;
    if(bunt){
      f.buntTry++;
      if(bunt==='sac'||bunt==='hit')f.buntOK++;
    }else if(ab&&event?.delivery?.seq?.length===1){
      f.firstAB++;f.firstH+=+['1B','2B','3B','HR'].includes(row[3]);
    }
  }
  /* Accumulate the settled batted balls independently of bxPA. Check both
     sides of a traded player's season and exclude temporary farm players. */
  function contact(s,key,row,ab,seen,match,credit){
    const ph=row[20],o=row[3],batted=!['BB','HBP','K','SAC'].includes(o)&&!row[18]?.bunt;
    if(batted)check(!!ph,'missing batted ball');
    const points={tracked:0,ev:0,la:0,hard:0,barrels:0};
    let cell;
    const more={sweet:0,ground:0,line:0,fly:0,popup:0,pull:0,middle:0,opposite:0};
    if(ph){
      const [v,a,angle]=ph;
      more.sweet=+(a>=8&&a<=32);
      more[a<10?'ground':a<25?'line':a<50?'fly':'popup']++;
      const pull=match?.right?-angle:angle;
      more[pull>15?'pull':pull<-15?'opposite':'middle']++;
      check(batted&&Number.isFinite(v)&&Number.isFinite(a),'unexpected batted ball');
      points.tracked=1;points.ev=v;points.la=a;points.hard=+(v>=(legacy?152:153));
      const oldBarrel=v>=158&&a>=Math.max(8,26-1.1*(v-158))&&a<=Math.min(50,30+1.1*(v-158));
      const mph=Math.floor(v*1000000/1609344+.5);
      const barrel=mph>=98&&a>=8&&a<=50&&a+mph>=124&&3*mph-2*a>=234;
      points.barrels=+(legacy?oldBarrel:barrel);
      const bucket=(v,cuts)=>cuts.filter(c=>v>=c).length;
      cell=8*bucket(v,[100,120,135,145,152,160,170])+bucket(a,[-10,5,12,20,28,36,50]);
      if(!credit){
        if(v>=95*1.609344)s.hard95++;
        if(v===152)s.exact152++;
        if(oldBarrel&&!barrel)s.oldOnly++;
        if(barrel&&!oldBarrel)s.newOnly++;
        for(const k in points)s[k]+=points[k];
      }
      const lg=!credit&&season.grids[key];
      if(lg){
        const j=4*cell, bases=['1B','2B','3B','HR'].indexOf(o)+1;
        lg[j]++;lg[j+1]+=+(bases>0);lg[j+2]+=bases;lg[j+3]+=[0,890,1270,1620,2100][bases];
      }
    }
    function addContact(r){
      for(const k in points)r[k]+=points[k];
      for(const k in more)r[k]=(r[k]||0)+more[k];
      r.max=Math.max(r.max||0,points.ev);
      if(ph)r.grid[cell]++;
      r.ab+=+ab;r.sh+=+(o==='SAC');r.sf+=+(!!row[13]);r.bb+=+(o==='BB');r.hbp+=+(o==='HBP');
    }
    if(credit)return addContact(credit);
    if(ph&&o!=='HR'&&!row[18]?.foulOut&&match?.delivery?.seq?.length){
      const pitch=match.delivery.seq.at(-1),right=match.right;
      const inside=(pitch.x-.5)*(right?-1:1),up=.5-pitch.y;
      const course=s.course??={};
      const group=course[right?'R':'L']??={};
      const bins=(k)=>group[k]??(group[k]={n:0,la:0,gb:0,of:0,pull:0,oppo:0});
      const pos=row[19][3],of=['LF','CF','RF'].includes(pos);
      for(const r of [bins(inside>1/6?'in':inside< -1/6?'out':'middle'),bins(up>1/6?'high':up< -1/6?'low':'mid')]){
        r.n++;r.la+=ph[1];r.gb+=+(ph[1]<10);
        if(of){
          r.of++;
          r.pull+=+(pos===(right?'LF':'RF'));
          r.oppo+=+(pos===(right?'RF':'LF'));
        }
      }
    }
    if(key==='post')return;
    for(const i of [1,2]){
      const id=row[i],pid=key+'-'+i+'-'+id;
      const r=season.lines[pid]??(season.lines[pid]={id,pitcher:i===2,grid:Array(64).fill(0),
        ab:0,sh:0,sf:0,bb:0,hbp:0,tracked:0,ev:0,la:0,hard:0,barrels:0});
      addContact(r);
      seen.add(r);
    }
  }
  function compareContact(g,key,r){
    const p=G.players[r.id], archive=!p&&key==='regular'&&G.arch?.[r.id];
    if(p?.flTemp||key==='farm'&&p?.team==null)return;
    const lvl=key==='regular'?'1군':'퓨처스', isP=r.pitcher;
    let owner=p;
    if(!p&&archive&&!legacy){
      const a=archP(archive);
      owner=!!a.isP===isP?a:twOther(a);
      r=precredited(g,r.id,isP?2:1,r,(line,row,ab,event)=>contact(null,key,row,ab,null,event,line));
    }else if(p&&!isP)owner=twAs(g.S.h,twAs(g.S.a,p));
    if(legacy&&!owner)return;
    const h=owner&&seasonTotal(owner,G.year,lvl);
    if(!h){check(false,'missing season line '+key);return;}
    const q=h[isP?'qp':'qb']||[],grid=h[isP?'qh':'qg']||[],lg=season.grids[key];
    const keys=['tracked','ev','max','la','hard','barrels','sweet','ground','line','fly','popup','pull','middle','opposite'];
    for(const [i,k] of keys.entries())check((q[i]||0)===r[k],key+' '+(isP?'pitcher ':'batter ')+k);
    if(!isP)check(h.ab===r.ab,'batter AB '+key);
    if(isP&&!legacy)check((h.sha||0)===r.sh&&(h.sfa||0)===r.sf,'pitcher sacrifices '+key);
    if(!r.tracked||!r.ab||isP&&legacy)return;
    let hits=0,tb=0,woba=0;
    for(let i=0;i<64;i++){
      const n=r.grid[i];
      check((grid[i]||0)===n,'contact grid '+key);
      if(!n)continue;
      const k=i*4;hits+=n*lg[k+1]/lg[k];tb+=n*lg[k+2]/lg[k];woba+=n*lg[k+3]/lg[k]/1000;
    }
    const actual=bxStats(h,isP),near=(x,y)=>Math.abs(x-y)<1e-10;
    if(!legacy)check(near(actual?.brl,r.barrels/r.tracked)&&
      near(actual?.brlPA,r.barrels/(r.ab+r.bb+r.hbp+r.sf+r.sh)),'barrel denominators '+key);
    check(near(actual?.xba,hits/r.ab)&&near(actual?.xslg,tb/r.ab)&&
      near(actual?.xwoba,(woba+.69*r.bb+.72*r.hbp)/(r.ab+r.bb+r.hbp+r.sf)),'expected stats '+key);
  }
  function game(g,key){
    const raw=played.get(g);
    if(!raw){check(false,'unobserved game '+key);return;}
    const before=H.calls(),s=season[key],rs=key==='regular',byPitcher={};
    const stat=(o,id)=>o[id]??(o[id]=line(countKeys));
    s.games++; if(g.resumed)season.resumed++;
    let n=0,ordinary=0,batPA=0;
    const seen=new Set(),hitters=new Set();
    check(legacy||peOn(),'full mode disabled');
    for(const row of g.pbp){
      if(typeof row[1]!=='number')continue;
      const bid=row[1],pid=row[2],o=row[3],detail=row[18],rec=row[15];
      const score=byPitcher[pid]??(byPitcher[pid]={bf:0,pc:0,h:0,so:0,bb:0,hbp:0,ab:0,sh:0,sf:0});
      const hit=['1B','2B','3B','HR'].includes(o),ab=!row[13]&&!['SAC','HBP','BB'].includes(o);
      const [angle,depth,kind,pos]=row[19]||[];
      const caught=Math.abs(angle)>45;
      check(caught===!!detail?.foulOut,'foul territory without a catch');
      if(caught){
        const ph=row[20];
        check(o==='OUT'&&!detail.error&&!detail.fc&&!detail.bunt&&kind==='PU'&&detail.fielder===pos,'foul result');
        check(ph?.[2]===angle&&Math.abs(angle)<=180&&depth>0&&depth<100&&Math.abs(ph[4])>ph[5],'foul coordinates');
        check(ph?.[7]===1||ph?.[7]===2,'foul catch type');
        s.foulFielders[pos]=(s.foulFielders[pos]||0)+1;
        if(row[14]?.length)s.foulTag++;
        if(row[13]){
          s.foulSF++;
          check(!ab&&row[6]>0&&row[12]>0&&row[14]?.some(m=>m.from===3&&m.to===4&&m.result==='safe'),'foul sacrifice fly');
        }
      }
      if(hit){
        const r=s.gapHits[o];r.n++;
        if(depth>=40&&Math.abs(angle)>=12&&Math.abs(angle)<=24){
          r[angle<0?'left':'right']++;
          if(depth>=65)r[angle<0?'deepLeft':'deepRight']++;
        }
      }
      contact(s,key,row,ab,seen,raw[ordinary]);hitters.add(bid);
      n++;s.pa++;score.bf++;score.h+=+hit;score.ab+=+ab;score.so+=+(o==='K');score.bb+=+(o==='BB');
      score.hbp+=+(o==='HBP');score.sh+=+(o==='SAC');score.sf+=+(!!row[13]);
      if(rs){
        const f=season.first[bid]??(season.first[bid]={firstAB:0,firstH:0,pa:0,pitches:0,buntTry:0,buntOK:0});
        countFirst(f,row,ab,detail?.bunt||detail?.ibb||o==='SAC'?null:raw[ordinary]);
      }
      if(detail?.ibb){s.ibb++;check(!rec&&!row[22]?.n,'automatic walk counted a pitch');continue;}
      if(detail?.bunt||o==='SAC'){
        s.bunts++;score.pc+=row[22]?.n??rec?.pitches?.length??0;
        check(!rec?.simulated&&!row[22]?.first,'bunt entered pitch metrics');continue;
      }
      const event=raw[ordinary++], seq=event?.delivery?.seq;
      s.ordinary++;
      check(event?.b===bid&&event?.p===pid,'PA attribution');
      if(!seq?.length){check(legacy,'missing ordinary PA');score.pc+=row[22]?.n??0;continue;}
      s.simulated++;s.reweighted+=+event.delivery.reweighted;
      for(const k in anchors){
        const v=event.delivery.target[k], a=s.targets[k];
        check(v>=0&&v<=1,'invalid target '+k);
        a.expected+=v;a.variance+=v*(1-v);a.observed+=+(o===anchors[k]);
      }
      score.pc+=seq.length;
      check(row[22]?.n===seq.length,'pitch count marker');
      if(rec)check(rec.simulated&&JSON.stringify(rec.pitches)===JSON.stringify(seq),'replay differs from pitches');
      if(rs&&seq.length===1&&ab){
        s.firstAB++;s.firstH+=+hit;
      }
      const pitcher=rs&&stat(season.pit,pid), batter=rs&&stat(season.bat,bid);
      if(caught){
        s.foulOuts++;
        if(rs){pitcher.foulOuts++;batter.foulOuts++;}
      }
      let b=0,k=0;
      for(const [i,x] of seq.entries()){
        const {res,t,v,rpm}=x, z=x.x>=0&&x.y>=0&&x.x<=1&&x.y<=1;
        const miss=/^헛스윙/.test(res), sw=miss||res==='타격'||res==='파울';
        if(i===0&&sw)s.firstSwing++;
        if(res==='루킹 삼진')s.calledK++;
        check(x.b===b&&x.s===k&&b<=3&&k<=2,'count discontinuity');
        check(t&&v>0&&rpm>0&&Number.isFinite(x.x)&&Number.isFinite(x.y),'invalid tracking data');
        check(sw||z===(res==='스트라이크'||res==='루킹 삼진'),'call vs location');
        const last=i===seq.length-1;
        check(!!x.foulOut===(last&&caught),'pitch vs caught foul');
        if(last)check(o==='K'?k===2&&res.endsWith('삼진'):o==='BB'?b===3&&res==='볼넷':o==='HBP'?res==='몸에 맞는 공':res==='타격','terminal pitch');
        else check(['볼','스트라이크','헛스윙','파울'].includes(res),'premature terminal pitch');
        if(res==='볼')b++;if(res==='스트라이크'||res==='헛스윙')k++;if(res==='파울')k=Math.min(2,k+1);
        count(s,z,miss,sw,res);
        if(!rs)continue;
        const loc=!z?'outside':Math.max(Math.abs(x.x-.5),Math.abs(x.y-.5))<=.46*Math.SQRT1_2?'center':'edge';
        split(season.byCount,x.b+'-'+x.s,z,miss,sw,res,hit,o,row[20],caught);
        split(season.locations,loc,z,miss,sw,res,hit,o,row[20],caught);
        count(pitcher,z,miss,sw,res);count(batter,z,miss,sw,res);
        const types=pitcher.types??(pitcher.types={}), r=types[t]??(types[t]=line(typeKeys));
        count(r,z,miss,sw,res,true);r.velo+=v;r.rpm+=rpm;
        if(last&&ab){r.ab++;r.h+=+hit;}
      }
    }
    check(raw.length===ordinary,'ordinary PA count');
    for(const side of [g.S.h,g.S.a]){
      for(const x of side.box.values())if(x.pa!=null){
        batPA+=x.pa;for(const k of ['ab','h','d','tr','hr','so','bb','hbp','sf','sh'])s.box[k]+=x[k]||0;
      }
      for(const id of side.pitchers){
        const x=side.box.get(id), r=byPitcher[id];
        for(const k of ['pc','bf','h','so','bb','hbp'])check((x[k]||0)===(r?.[k]||0),'pitcher box '+k);
        s.pc+=x.pc||0; for(const k of ['er','outs','r'])s.box[k]+=x[k]||0;
        if(r)check(x.bf-r.sh-r.sf-x.bb-(x.hbp||0)===r.ab,'official at-bats');
      }
    }
    check(batPA===n,'batter PA count');
    for(const r of seen)compareContact(g,key,r);
    if(key!=='post'){
      const live=G.bxLg?.[G.year]?.[rs?'1군':'퓨처스']?.g;
      check(season.grids[key].every((n,i)=>n===(live?.[i]||0)),'league contact grid '+key);
    }
    if(!rs)check(!g.pitchStats&&!g.batPitch,'non-regular game in season ledger');
    if(rs)for(const id of hitters){
      const actual=(G.players[id]||G.arch?.[id])?.playStyleStats, base=season.first[id];
      const expected=precredited(g,id,1,base,countFirst);
      if(expected!==base)H.log('Additional suspended-game credit '+[G.day,id,expected.pa-base.pa,expected.pitches-base.pitches]);
      for(const k of ['firstAB','firstH','pa','pitches','buntTry','buntOK']){
        const v=actual?.y===G.year?actual[k]||0:0;
        check(legacy||v===expected[k],'trait '+k);
        base['stored_'+k]=v;
      }
    }
    if(resumes.has(g))pending.delete(resumes.get(g));
    played.delete(g);
    check(before===H.calls(),'observer consumed RNG');
  }
  applyGame=function(day,h,a,g,ps){
    const result=apply.apply(this,arguments);
    if(!WORLD_BUILD&&(ps||day>=G.cal.open))game(g,ps?'post':'regular');
    return result;
  };
  applyFarm=function(day,g){
    const result=farm.apply(this,arguments);
    if(!WORLD_BUILD)game(g,'farm');
    return result;
  };
  function compare(actual={},expected,keys,label){
    check(Object.keys(actual).length===Object.keys(expected).length,label+' row count');
    for(const [id,r] of Object.entries(expected)){
      for(const k of keys)check(actual[id]?.[k]===r[k],label+' '+k);
      if(r.types)compare(actual[id]?.types,r.types,typeKeys,'pitch type');
    }
  }
  return ()=>{
    const before=H.calls(), {pit,bat,first,lines,grids,...report}=season, y=G.year-1;
    for(const k of ['firstAB','firstH','pa','pitches','buntTry','buntOK'])report.regular['stored_'+k]=Object.values(first).reduce((s,v)=>s+(v['stored_'+k]||0),0);
    if(!legacy){
      check(report.regular.stored_pa===report.regular.pa,'trait season PAs');
      check(report.regular.stored_pitches===report.regular.pc,'trait season pitches');
      for(const s of [report.regular,report.farm,report.post]){
        check(s.foulOuts===Object.values(s.foulFielders).reduce((a,n)=>a+n,0),'foul catch accounting');
        check(s.foulSF<=s.foulTag&&s.foulTag<=s.foulOuts&&s.foulOuts<=s.inplay,'foul catch subset');
        check(Object.values(s.gapHits).reduce((n,r)=>n+r.n,0)===s.box.h,'hit accounting');
        for(const keys of [['in','middle','out'],['high','mid','low']]){
          const n=Object.values(s.course||{}).reduce((a,rows)=>a+keys.reduce((t,k)=>t+(rows[k]?.n||0),0),0);
          check(n===s.tracked-s.box.hr-s.foulOuts,'pitch location sample '+keys[0]);
        }
      }
    }
    compare(G.pitchY?.[y],pit,countKeys,'pitcher');
    compare(G.batPY?.[y],bat,countKeys,'batter');
    for(const rows of [report.byCount,report.locations]){
      for(const k of countKeys)check(Object.values(rows).reduce((s,r)=>s+r[k],0)===report.regular[k],'pitch splits '+k);
      if(!legacy)for(const k of ['hr','ev','hard']){
        check(Object.values(rows).reduce((s,r)=>s+r[k],0)===(k==='hr'?report.regular.box.hr:report.regular[k]),'contact splits '+k);
      }
    }
    report.pitchers=Object.keys(pit).length;report.batters=Object.keys(bat).length;
    report.types={};
    for(const r of Object.values(pit))for(const [name,t] of Object.entries(r.types)){
      const total=report.types[name]??(report.types[name]=line(typeKeys));
      for(const k of typeKeys)total[k]+=t[k];
    }
    check(!pending.size&&report.regular.games>0&&report.farm.games>0,'unfinished season');
    check(before===H.calls(),'season observer consumed RNG');
    if(Object.keys(report.faults).length)throw Error('Pitch audit '+y+' '+JSON.stringify(report.faults));
    H.log('Pitch audit '+y+' '+JSON.stringify([report.regular,report.farm,report.post].map(x=>[x.games,x.ordinary,x.simulated,x.n])));
    begin();
    return report;
  };
})();
