/* Adapters to the game's existing compact records. Do not call migration, school
   setup, player generation or scouting when browsing. IDs, rosters and histories stay intact. */
const edrWorld=(()=>{
  const overseas=()=>['wps','ovr'].flatMap(key=>(G[key]?.L||[]).filter(e=>e&&!e.ret&&!e.out&&e.r));
  const inClub=e=>!e.fa&&!e.dfa&&OVL_LGS.includes(e.lg)&&!!OVL_C[e.lg]?.[e.c];
  const expats=()=>(G.abroad||[]).filter(a=>!a.back&&a.end==null&&(a.pj||a.fr?.r));
  function abroadPlayer(a){
    if(a?.fr?.r)return a.fr;
    if(a?.pj)try{ const p=JSON.parse(a.pj); if(p?.r)return p; }catch(_){}
    return null;
  }
  const grades=()=>AREA.flatMap(a=>a.hs.map(n=>[n,a.k]));
  const school=n=>(G.schools||G.amHsLv)?.[n];
  const isSchool=n=>!!n&&AREA.some(a=>a.hs.includes(n))&&!!school(n);
  const senior=p=>!!p&&!p.college&&!p.ovsRet&&!p.hs4Campus&&amPlayable(p,G.year)&&isSchool(p.school);
  const student=e=>e&&!e.c&&e.r&&amGrade(e,G.year)>=1&&amGrade(e,G.year)<=3&&isSchool(e.s);
  function members(n){
    if(!isSchool(n))return [];
    return amFill(n,G.year,'hs',school(n).lv,true,false,true).filter(f=>{
      const cv=G.amF?.cv?.[n+'#'+f.ey];
      return !cv?.includes((f.isP?'p':'b')+f.i);
    });
  }
  function playerRef(id){
    if(typeof id!=='number'&&!/^\d+$/.test(String(id)))return null;
    const p=G.players[id];
    if(p?.r&&!p.retired&&(!p.ovRecruit||p.ovRecruit.joined||p.team!=null))return 'p:'+p.id;
    if(expats().some(a=>a.id===+id))return 'oa:'+id;
    if(G.ovp?.L?.some(e=>e.i===+id))return 'of:'+id;
    if(['wps','ovr'].some(k=>G[k]?.L?.some(e=>e.i===+id&&!e.out&&!e.ret)))return 'op:'+id;
    return p?.r&&!p.retired?'p:'+p.id:null;
  }
  function amateurRef(id){
    if(String(id).startsWith('f')){
      const f=amFId(id);
      return f&&members(f.sch).some(p=>p.id===id)?'hf:'+id:null;
    }
    if(student(G.amU?.L?.[id]))return 'ha:'+id;
    // Amateur IDs can coincide with unrelated professional or draft IDs.
    // Seniors already use a normal player link in amLnkP.
    return null;
  }
  const pos=p=>p.isP||p.P?'투수':POSK[p.pos||p.ps]||p.pos||p.ps||'타자';
  const league=(lg,c)=>[OVL_LBL[lg]||lg,c>=0?ovlNm(lg,c):''].filter(Boolean).join(' · ');
  const clubRef=(lg,c)=>OVL_LGS.includes(lg)&&OVL_C[lg][c]?'oc:'+lg+':'+c:'';
  const poolLabel=e=>e.k?'아시아쿼터':'용병';
  function abroadClub(a){
    const lg=ovlKey(a.lg);
    return [lg,Number.isInteger(a.ci)&&a.ci>=0?a.ci:ovlIdx(lg,a.club)];
  }
  // Filtering and avatars belong to the UI. Index only identities and current affiliations here.
  function entries(emit){
    if(edrWhy())return;
    const people=overseas(), clubs=new Set(people.filter(inClub).map(e=>clubRef(e.lg,e.c)));
    for(const lg of OVL_LGS)for(const [c] of OVL_C[lg].entries()){
      const ref=clubRef(lg,c);
      if(!Number.isFinite(G.ovl?.[lg]?.s?.[c])&&!clubs.has(ref))continue;
      emit(ref,ovlNm(lg,c),ref,OVL_LBL[lg]+' · 전력 · 선수단','해외 구단',lg);
    }
    for(const e of people){
      const team=inClub(e)?clubRef(e.lg,e.c):'';
      emit('op:'+e.i,e.n,team,[team?league(e.lg,e.c):'자유계약',pos(e),e.a+'세',e.na].filter(Boolean).join(' · '),'해외 선수',e.lg,e.i);
    }
    for(const a of expats()){
      const p=abroadPlayer(a); if(!p)continue;
      const [lg,c]=abroadClub(a);
      emit('oa:'+a.id,a.name,clubRef(lg,c),[league(lg,c),pos(p),p.age+'세'].join(' · '),a.foreign?'해외 용병':'해외파',lg,a.id);
    }
    for(const e of G.ovp?.L||[])if(e?.r){
      emit('of:'+e.i,e.n,'pool',[e.l,e.na,pos(e),e.a+'세'].filter(Boolean).join(' · '),poolLabel(e),'후보',e.i);
    }
    for(const [n,area] of grades())if(isSchool(n)){
      emit('hs:'+n,n,'hs:'+n,area+' · 야구부 전력 · 계좌','고교',area);
      for(const f of members(n))emit('hf:'+f.id,f.n,'hs:'+n,n+' · '+f.gr+'학년 · '+pos(f),'고교 부원',area);
    }
    for(const e of Object.values(G.amU?.L||{}))if(student(e)){
      emit('ha:'+e.id,e.n,'hs:'+e.s,e.s+' · '+amGrade(e,G.year)+'학년 · '+pos(e),'고교 선수',e.a,e.id);
    }
  }
  function refresh(){
    _amRos=_amFE=_hsqMem=null;
    _ovView=null; _ovgC={k:''};
  }
  function record(ref){
    if(!G||!G.players||edrWhy()||typeof ref!=='string')return null;
    const [kind,id,c0]=ref.split(':'), tracks=[], pids=[], fields=[], setters=new Map(), state=[];
    let name='',label='',meta='',hint='',group='',parent='',after=()=>{};
    const track=(path,row,by)=>tracks.push({path:path.map(String),row,by});
    const member=(key,e)=>track([key,'L',G[key].L.indexOf(e)],e,'i');
    function field(k,l,v,set,min,max,step=1){
      if(min!=null&&!Number.isFinite(v))return;
      fields.push({k,l,v,min,max,step}); setters.set(k,set);
    }
    const num=(obj,k,l,min,max,step=1,code=k)=>{
      if(Number.isFinite(obj[k]))field(code,l,step<1?Number(obj[k].toFixed(step===.1?1:2)):obj[k],v=>{ obj[k]=v; },min,max,step);
    };
    const text=(obj,k,l='이름')=>field('name',l,obj[k],v=>{ obj[k]=v; });
    const ratings=(obj,am=false)=>{
      for(const [k,l] of Object.entries(EDR_RL))if(obj.r[k]!=null){
        field('r.'+k,l,edrR1(obj.r[k]),v=>{ obj.r[k]=v; },am?-60:20,80,.1);
      }
    };
    const compactSnapshot=e=>{
      const p=G.players[e.i];
      if(!p?.ovRecruit||p.ovRecruit.joined||p.team!=null)return null;
      pids.push(e.i); return p;
    };
    if(kind==='oc'){
      const lg=id,c=+c0,s=G.ovl?.[lg]?.s;
      if(!Number.isInteger(c)||!OVL_LGS.includes(lg)||clubRef(lg,c)!==ref)return null;
      name=ovlNm(lg,c); label='해외 구단'; group='ov';
      const squad=overseas().filter(e=>e.lg===lg&&e.c===c&&inClub(e));
      const abroad=new Map();
      for(const a of expats()){
        if(ovlKey(a.lg)!==lg||a.ci!==c||squad.some(e=>e.i===a.id))continue;
        const p=abroadPlayer(a); if(!p)continue;
        const e={i:a.id,n:a.name,P:a.isP,r:p.r};
        abroad.set(e,{a,p}); squad.push(e);
      }
      if(!squad.length&&!Number.isFinite(s?.[c]))return null;
      meta=OVL_LBL[lg]+' · 소속 선수 '+squad.length+'명';
      hint='능력 조정은 소속 선수의 실제 능력에 더합니다. 각 능력은 20~80을 유지하며 잠재력과 지난 기록은 바뀌지 않습니다.';
      if(Number.isFinite(s?.[c])){
        track(['ovl',lg,'s'],s);
        field('strength','예상 전력 보정 (천분율)',s[c],v=>{ s[c]=v; },-160,160);
        hint+=' 예상 전력은 시즌 종료 때 다시 계산합니다.';
      }
      for(const [key,desc,isP] of [['hitters','타자',false],['pitchers','투수',true]]){
        const list=squad.filter(e=>!!e.P===isP); if(!list.length)continue;
        for(const e of list){
          state.push([e.i,e.n,e.r,e.pt]);
          if(abroad.has(e)){
            const {a}=abroad.get(e);
            track(['abroad',G.abroad.indexOf(a)],a,'id');
            if(G.players[e.i]?.r)pids.push(e.i);
          }else{ member(G.wps?.L?.includes(e)?'wps':'ovr',e); compactSnapshot(e); }
        }
        field(key,desc+' '+list.length+'명 능력 조정',0,d=>{
          for(const e of list){
            for(const k of Object.keys(e.r))if(Object.hasOwn(EDR_RL,k))e.r[k]=clamp(edrR1(e.r[k]+d),20,80);
            if(abroad.has(e)){
              const {a,p}=abroad.get(e);
              if(!a.fr)a.pj=JSON.stringify(p);
              if(G.players[e.i]?.r)G.players[e.i].r={...p.r};
            }else ovrRecruitSnapshotSync(e);
          }
        },-10,10);
      }
    }else if(kind==='op'||kind==='of'){
      const key=kind==='of'?'ovp':G.wps?.L?.some(e=>e.i===+id)?'wps':'ovr';
      const e=G[key]?.L?.find(p=>p.i===+id);
      if(!e?.r||e.ret||e.out||ref!==kind+':'+e.i)return null;
      member(key,e);
      name=e.n; label=kind==='of'?poolLabel(e)+' 후보':'해외 선수';
      parent=inClub(e)?clubRef(e.lg,e.c):'';
      meta=[parent?league(e.lg,e.c):e.l||'자유계약',e.na,pos(e),'#'+id].filter(Boolean).join(' · ');
      state.push([e.lg,e.c,e.fa,e.dfa,e.ct,e.kop,e.mlbRelease]);
      text(e,'n'); num(e,'a','나이',16,45); num(e,'pt','잠재력',20,80,.1);
      if(e.ad!=null)num(e,'ad','적응력',0,100);
      ratings(e);
      const mirror=compactSnapshot(e);
      if(e.ct?.y>0&&parent&&!e.kop&&!e.mlbRelease&&!mirror){
        num(e.ct,'amt','연봉 (만 달러)',1,10000,1,'salary');
        num(e.ct,'y','잔여 계약 (년)',1,15,1,'years');
      }
      hint='실제 능력과 잠재력은 20~80 기준입니다. 지난 시즌 성적과 기존 스카우트 보고서는 유지됩니다.';
      if(mirror)after=()=>{ mirror.name=e.n; ovrRecruitSnapshotSync(e); };
    }else if(kind==='oa'){
      const a=expats().find(x=>x.id===+id), p=abroadPlayer(a);
      if(!p||ref!=='oa:'+a.id)return null;
      const [lg,c]=abroadClub(a);
      name=a.name; label='해외파'; parent=clubRef(lg,c);
      meta=[league(lg,c),pos(p),'#'+a.id].join(' · '); state.push([a.lg,a.club,a.y,a.end]);
      track(['abroad',G.abroad.indexOf(a)],a,'id');
      text(a,'name'); num(p,'age','나이',16,45); num(p,'pot','잠재력',20,80,.1); ratings(p);
      hint='능력과 잠재력은 20~80 기준입니다. 국내 복귀 시점과 기존 기록은 그대로 유지됩니다.';
      after=()=>{
        if(p.name!=null)p.name=a.name;
        if(p.age!=null)a.age=p.age;
        if(!a.fr)a.pj=JSON.stringify(p);
        if(G.players[a.id]?.r)Object.assign(G.players[a.id],{name:a.name,age:p.age,r:{...p.r},...(p.pot!=null?{pot:p.pot}:{})});
      };
      if(G.players[a.id]?.r)pids.push(a.id);
    }else if(kind==='hs'){
      if(!isSchool(id)||ref!=='hs:'+id)return null;
      const s=school(id), managed=G.hsDir?.n===id, team=managed?G.hsDir:s;
      name=id; label='고교 야구부'; group='hs';
      meta=[s.area||grades().find(([n])=>n===id)?.[1],s.coach?.name&&'감독 '+s.coach.name,managed?'운영 중':''].filter(Boolean).join(' · ');
      track([G.schools?'schools':'amHsLv',id],s);
      num(s,'lv','학교 전력',25,88);
      if(managed){
        track(['hsDir'],team,'n');
        num(team,'bud','야구부 잔액 (백만 원)',-EDR_CASH_MAX,EDR_CASH_MAX,.01);
        num(team,'dis','학부모 불만',0,100);
      }else field('acct','부임 시 잔액 (백만 원)',hsdSeed({...s,n:id}),v=>{ s.acct=v; },0,EDR_CASH_MAX);
      if(s.coach)num(s.coach,'rep','감독 평판',0,100);
      state.push([managed,s.coach?.id]);
      hint=managed?'현재 운영 중인 야구부 계좌에 적용합니다. 기존 수입과 지출 내역은 유지됩니다.':'부임 시 잔액은 이 학교의 운영 이사를 맡을 때 시작하는 금액입니다. 학교 전력은 향후 신입생 모집에 영향을 줍니다.';
    }else if(kind==='ha'){
      const e=G.amU?.L?.[id];
      if(!student(e)||ref!=='ha:'+e.id)return null;
      name=e.n; label='고교 선수'; parent='hs:'+e.s;
      meta=[e.s,amGrade(e,G.year)+'학년',pos(e),'#'+e.id].join(' · ');
      track(['amU','L',id],e,'id'); state.push([e.gy,e.s]);
      text(e,'n'); num(e,'pot','잠재력',20,80,.1);
      if(Number.isFinite(e.inj))field('inj','부상 체질 (%)',edrR1(e.inj*100),v=>{ e.inj=v/100; },3,45,.1);
      ratings(e,true);
      hint='고교 경기의 실제 능력은 12가 평균이며 음수도 가능합니다. 잠재력은 프로 기준 20~80입니다.';
    }else if(kind==='hf'){
      const q=amFId(id); if(!q||ref!=='hf:'+id||!isSchool(q.sch))return null;
      const f=members(q.sch).find(u=>u.id===id); if(!f)return null;
      name=f.n; label='고교 부원'; parent='hs:'+q.sch;
      meta=[q.sch,f.gr+'학년',pos(f)].join(' · ');
      tracks.push({path:['hs3F',id,'editor'],read:()=>G.hs3F?.[id]?.editor});
      const patch=()=>{const x=hs3FSet(id); return x.editor||(x.editor={});};
      field('name','이름',name,v=>{ patch().name=v; });
      field('pot','잠재력',amFPot(f,'hs').pot,v=>{ patch().pot=v; },20,80,.1);
      field('inj','부상 체질 (%)',edrR1((f.inj??f.P0.inj)*100),v=>{ patch().inj=v/100; },3,45,.1);
      for(const [k,l] of Object.entries(EDR_RL))if(f.r[k]!=null){
        field('r.'+k,l,edrR1(f.r[k]),v=>{ const o=patch(); o[k]=edrR1((o[k]||0)+v-f.r[k]); },-60,80,.1);
      }
      hint='고교 경기의 실제 능력은 12가 평균이며 음수도 가능합니다. 잠재력은 프로 기준 20~80입니다. 이후 훈련과 성장도 반영됩니다.';
    }else return null;
    const stamp=JSON.stringify([G.year,G.day,ref,name,meta,fields,state]);
    return {view:{ref,name,label,meta,fields,group,parent,hint,stamp},setters,tracks,pids,after};
  }
  function apply(ref,patch,stamp){
    const why=edrWhy(); if(why)return {err:why};
    const row=record(ref);
    if(!row||row.view.stamp!==stamp)return {err:'대상이나 날짜가 바뀌었습니다. 다시 열어 확인해 주세요.'};
    const edits=[];
    for(const [k,val] of Object.entries(patch||{})){
      const f=row.view.fields.find(x=>x.k===k);
      if(!f)return {err:'수정할 항목을 확인해 주세요.'};
      let v=String(val??'').trim();
      if(f.min==null){
        const msg=edrTxtErr(v,24,f.l); if(msg)return {err:msg};
      }else{
        v=edrNum(v);
        if(!Number.isFinite(v)||v<f.min||v>f.max||Math.abs(Math.round(v/f.step)-v/f.step)>1e-6)
          return {err:`${f.l} 값을 ${f.min}~${f.max} 사이로 입력해 주세요. ${f.step===1?'정수만 가능합니다.':f.step+' 단위입니다.'}`};
      }
      if(f.v!==v)edits.push([k,v,f]);
    }
    if(!edits.length)return {err:'변경할 값이 없습니다.'};
    const label=row.view.name+' '+row.view.label+' 편집';
    return edrWithUndo(label,row.pids,[],()=>{
      for(const [k,v] of edits)row.setters.get(k)(v);
      row.after(); refresh();
      edrCommit('player',label+' · '+edits.map(([,v,f])=>f.l+' '+f.v+'→'+v).join(', '),true);
      return {ok:true,n:edits.length,label};
    },{track:row.tracks,refresh});
  }
  return {entries,view:ref=>record(ref)?.view||null,apply,playerRef,amateurRef,senior,isSchool,clubRef};
})();
