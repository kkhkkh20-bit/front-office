/* ===== 드래프트 예상: 소문과 확률 (스카우트 1단계, 사용자 결정 11-17) =====
   예전 '예상 지명'은 AI의 실제 지명 함수(aiDraftChoose)를 돌려 거의 정답을 보여 줬다. 이제는 그 구단이 정당하게 아는 것만 쓴다.
   - 재료: 우리 평가(스카우트 보고서·신뢰도), 공개 정보(언론 순위·공개 아마 성적 amDraftAdj), 각 구단 로스터로 짐작한 자리 필요(draftNeed),
     구단 운영 방향(우승 도전·재건, 공개), 소문(그 구단 관심 명단에서 흘러나온 이름. 우리 정보망이 좋을수록 맞는 소문이 많다).
   - 방법: 후보의 '진짜 값'을 우리 평가와 언론 평가를 신뢰도만큼 섞어 뽑고, 다른 구단마다 제 눈의 오차를 더해 앞 순번부터 고르게 하는 모의를 240번 돌린다.
     우리 차례에는 우리 보드(관심 목록 순서, 없으면 스카우트 순위) 1순위를 고른다. 남은 횟수가 곧 '우리 차례까지 남을 확률'이다.
   - AI 구단의 숨은 평가(aiDraftScore·aiDraftChoose)는 읽지 않는다. 다른 구단(tid)도 같은 함수로 자기 평가를 넣어 쓸 수 있다. */
const DO_N=240, DO_PUB_SD=8, DO_CLUB_SD=8, DO_RUM_B=2.5;
/* 그 구단이 보는 후보 값과 오차: 우리는 스카우트 보고서, AI는 자기 추정(aiDraftEst) */
function doOwn(tid,p){ if(tid===G.user){ const rp=scoutReport(p); return {v:rp.ofp??(rp.cur+4),sd:rp.ofp==null?11:Math.sqrt(clamp(rp.sd||6,2,10)**2+9),cur:rp.cur}; } /* 스카우트 버릇·인상 오차(약 3)는 확신도에 안 보이므로 더한다 */ const e=aiDraftEst(tid,p); return {v:e.v,sd:clamp(e.sd,2,10),cur:ovr(p)}; }
/* 언론 순위를 잠재력 척도로(1위 60 안팎, 10위 48, 30위 43, 100위 37) */
const doPress=p=>p.press?60-5*Math.log(p.press):36;
/* 소문: 한 주에 한 번 새로 돈다. 구단마다 1~2개. 맞을 확률 q = 그 구단 연고 권역 정보망과 그 지역 프로 담당 스카우트 */
function draftRumors(tid){ tid=tid??G.user; const wk=Math.floor(G.day/7); const live=G.draft&&!G.draft.done; const pool=((live?G.draft.cls:G.draftClass)||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect&&p.team==null);
  if(pool.length<10)return []; const top=[...pool].sort((a,b)=>(a.press||999)-(b.press||999)).slice(0,30); const out=[];
  for(const t of G.teams){ const c=t.id; if(c===tid)continue; const rr=seededRand('rum:'+G.year+':'+wk+':'+tid+':'+c);
    const pro=tid===G.user?!!coverOf(c).sc:true; const q=clamp(.3+areaNet(tid,teamArea(c))/200+(pro?.15:0),.3,.85);
    const fw=amFollowL(c).filter(id=>typeof id==='number'&&pool.some(p=>p.id===id)).slice(0,5); const k=rr()<.5?2:1;
    for(let i=0;i<k;i++){ const truth=fw.length&&rr()<q; const id=truth?fw[Math.floor(rr()*fw.length)]:top[Math.floor(rr()*top.length)].id; if(out.some(x=>x.tid===c&&x.id===id))continue; out.push({tid:c,id,q:Math.round(q*100)/100}); } }
  return out; }
const doRelL=q=>q>=.65?'믿을 만한 소문':q>=.5?'반쯤 믿을 소문':'흘려들을 소문';
/* seededRand와 같은 수열(같은 비트 연산)을 부호 있는 32비트로 들고 다녀 큰 수 객체를 만들지 않는다(성능, 카페 11-17). 값은 seededRand와 같다(check-logic [드래프트 확률 성능]) */
function doSeed(seed){ let h=2166136261|0; const s=String(seed); for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h; }
function doRand(seed){ let h=doSeed(seed); return ()=>{ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; return (h>>>0)/4294967296; }; }
let _doc=null; /* 저장하지 않는 계산 캐시 */
const _doStat={calc:0,skip:0,full:0,ref:false}; /* 일 횟수(성능 점검용, 저장 안 함). ref: 건너뛰기·미리 세기를 끈 기준 계산(규칙 점검이 결과가 같은지 견준다) */
/* 앞으로 남은 지명 순번(우리 차례 두 번째까지) */
function doPicks(tid){ const d=G.draft, live=d&&!d.done; const L=live?d.picks.slice(d.cur):(draftPlan()||[]); const out=[]; let mine=0; for(const k of L){ out.push(k); if(k.tid===tid&&!k.terr&&++mine>=2)break; } return out; } /* terr (territorial, rd 0) slots stay in the list so the sim can model them, but never count as 'our turn' */
/* Our slot status (QC 12-18), by the rules the real pick uses: 'col' = our last pick while we still owe the college pick (draftColMust; before the skip setting and the roster limit),
   'pass' = skip setting, 'full' = delegated pick with the roster at the limit (draftRestFullSkip), 'pick' = a real pick. Each earlier real pick of ours adds one to the roster forecast.
   'col' only when certain (no earlier real pick of ours that could have been the college one); the sim still applies the duty per run */
function doSlotSt(tid,picks,allP,rest,proj0,cg,colN,hasTerrCol=false){ const st=picks.map(()=>null); let proj=proj0, before=false;
  for(let i=0;i<picks.length;i++){ const k=picks[i]; if(k.tid!==tid)continue;
    let rem=0; for(let j=i;j<allP.length;j++)if(allP[j].tid===tid)rem++;
    const must=cg<DRAFT_COL_MIN&&rem===1&&(k.terr?hasTerrCol:colN>0)&&!before;
    if(k.terr&&!must){ if(rest?.mode!=='pass'&&proj<ROSTER_MAX)before=true; continue; }
    const s=must?'col':rest?.mode==='pass'?'pass':draftRestFullSkip(rest,proj)?'full':'pick'; st[i]=s; if(s==='pick'||s==='col'){ proj++; before=true; } }
  return st; }
const DO_ST_L={col:'대졸 의무 지명',pass:'남은 지명 건너뛰기',full:'정원 초과로 건너뜀',halt:'계산 불가(스카우트 확인 필요)'};
function draftOdds(tid){ tid=tid??G.user; const d=G.draft, live=d&&!d.done; const pool=((live?d.cls:G.draftClass)||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect&&p.team==null);
  const picks=doPicks(tid), rest=tid===G.user?(live?draftRestOf():draftRestPre()):null;
  const reports=new Map(pool.map(p=>[p.id,scoutReport(p)]));
  const boardOrder=draftBoardOrder();
  const picked0=live?d.picks.filter(k=>k.tid===tid&&k.pid>0).map(k=>G.players[k.pid]).filter(Boolean):[];
  /* 성능(카페 11-19 지명마다 느림): 등록 인원 전망(rosterProj, 전 선수 훑기)과 구단별 자리 필요(draftNeed)는 한 번의 계산 안에서 바뀌지 않는다. 240번 모의마다·열쇠와 본계산에서 따로 다시 세지 않고 한 번만 센다(값은 같다) */
  const proj0=rosterProj(tid), _need=new Map(), needOf=c=>{ let v=_need.get(c); if(!v){ v=draftNeed(c); _need.set(c,v); } return v; }; _doStat.calc++;
  const rum=draftRumors(tid); /* QC 12-18: rumor confidence follows the scouting network, which can change within a day: the rumors themselves are part of the reuse key */
  const key=JSON.stringify([tid,G.year,G.day,live?d.cur:-1,picks,rest,dplanOf(),draftPolK(),boardOrder,rum,pool.map(p=>[p.id,reports.get(p.id),obsCount(p,tid),p.press,amDraftAdj(p)]),G.teams.map(t=>[t.id,t.mode,needOf(t.id)]),proj0]);
  if(_doc&&_doc.g===G&&_doc.k===key)return _doc.r;
  const own=new Map(pool.map(p=>[p.id,doOwn(tid,p)])); const RB={}; for(const r of rum)RB[r.tid+':'+r.id]=DO_RUM_B*r.q;
  const base=pool.map(p=>{ const o=own.get(p.id), w1=1/(o.sd*o.sd), w2=1/(DO_PUB_SD*DO_PUB_SD); const m=(o.v*w1+doPress(p)*w2)/(w1+w2); return {p,m,s:Math.sqrt(1/(w1+w2)),cur:o.cur??40,adj:amDraftAdj(p),g:dGrp(p)}; });
  const clubs=[...new Set(picks.map(k=>k.tid))]; const need={}, cw={}; for(const c of clubs){ need[c]=needOf(c); const t=team(c); cw[c]=t.mode==='contend'?.5:.25; } /* 자리 필요는 각 구단 로스터(공개)로, 성향은 운영 방향(공개)으로 */
  const board=boardOrder.filter(id=>pool.some(p=>p.id===id));
  let h=doSeed('dodds:'+G.year+':'+G.day+':'+tid+':'+(live?d.cur:-1)); /* doRand와 같은 수열을 반복문 안에서 바로 굴린다(함수 호출 없이, 값은 같다) */
  const P={}; for(const p of pool)P[p.id]={av:0,av2:0,by:{},r1:0};
  const allP=live?d.picks.slice(d.cur):(draftPlan()||[]), cgT=live?((draftColState(tid)||{}).got||0):0;
  const coll=pool.filter(draftIsCol); const st=doSlotSt(tid,picks,allP,rest,proj0,cgT,coll.length,picks.some(k=>k.tid===tid&&k.terr)&&coll.some(p=>terrHas(tid,p))); /* QC 12-18: college-duty and roster-full slots, the same rules as the real pick */
  const myIdx=picks.map((k,i)=>st[i]==='pick'||st[i]==='col'?i:-1) /* ordinary territorial, skipped and roster-full slots are not our next board pick */.filter(i=>i>=0); const slot=picks.map(()=>({}));
  const reach=new Int32Array(picks.length); let nHalt=0, haltI=-1; /* runs that reached each slot; runs halted by our conditional pick (QC 12-18 #3) */
  /* 성능(카페 11-17 드래프트 지명 렉): 240번 × 순번 × 후보 반복에서 Map 조회·문자열 키(RB)·Set을 빼고 후보 번호(j) 배열로 돈다.
     난수(gn) 부르는 순서와 더하는 순서(T+오차+성향+자리+아마+소문)는 그대로라 결과는 같다 */
  const nB=base.length, id2j=new Map(base.map((b,j)=>[b.p.id,j])), ids=base.map(b=>b.p.id);
  const add={}; for(const c of clubs){ const a1=new Float64Array(nB), a2=new Float64Array(nB), a4=new Float64Array(nB); for(let j=0;j<nB;j++){ const b=base[j]; a1[j]=(b.cur-35)*cw[c]; a2[j]=(need[c][b.g]||0); a4[j]=(RB[c+':'+b.p.id]||0); } add[c]={a1,a2,a4}; }
  const adj=base.map(b=>b.adj), boardJ=board.map(id=>id2j.get(id)), repJ=base.map(b=>reports.get(b.p.id)), tierJ=new Array(nB); /* 잠재 등급은 시뮬레이션마다 같아 한 번만 계산 */
  const tierOf=j=>tierJ[j]===undefined?(tierJ[j]=potTierP(repJ[j],base[j].p)||null):tierJ[j];
  /* 우리 차례 점수(draftUserScore)는 '평가 + 감독 방침 가산'이 모의마다 같고, 라운드 목표 가산(dplanBonus)만 그 모의에서 이미 뽑은 자리에 따라 달라진다: 앞의 둘은 후보마다 한 번, 뒤는 자리(투·포·내·외)마다 한 번만 센다. 더하는 순서는 draftUserScore와 같다 */
  const usAB=new Float64Array(nB), usOk=new Uint8Array(nB), plG=base.map(b=>dplanG(b.p)), polK=draftPolK();
  const usOf=(j,rd,picked,bon)=>{ const p=base[j].p; if(_doStat.ref||!repJ[j])return draftUserScore(p,rd,picked,repJ[j]); if(!usOk[j]){ usAB[j]=draftVal(repJ[j],p)+(polK&&draftFit(p,polK)?4:0); usOk[j]=1; } const g=plG[j]; let b=bon[g]; if(b===undefined)b=bon[g]=dplanBonus(p,rd,picked); return usAB[j]+b; };
  const av=new Float64Array(nB), av2=new Float64Array(nB), T=new Float64Array(nB), left=new Uint8Array(nB);
  /* Territorial picks (10b_terr_pick): only home-area prospects are eligible and the club skips unless its best home prospect ranks inside its top N overall (same shape as aiTerrPick, but with the public/our-estimate values used here). Built only when the list has such picks */
  const hasT=picks.some(k=>k.terr), tArea={}, V=hasT?new Float64Array(nB):null, terrN=Math.round(G.teams.length*1.5); if(hasT)for(const c of clubs){ const a=new Uint8Array(nB); for(let j=0;j<nB;j++)a[j]=terrHas(c,base[j].p)?1:0; tArea[c]=a; } /* territory per club and prospect (10b terrHas) */
  let nSkip=0, nFull=0;
  /* KBO 대졸 의무 지명(카페 11-21): 실제 지명(aiDraftPick·draftRestPick·userAutoPick)처럼, 대졸이 없는 구단의 남은 지명이 마지막 1번이고 대졸 후보가 남았으면 그 지명은 대졸 중 1위(건너뛰기·로스터 한도와 상관없이). 난수는 쓰지 않는다 */
  const isColJ=base.map(b=>draftIsCol(b.p)), rem0={}, cg0={}; for(const c of clubs){ rem0[c]=allP.filter(k=>k.tid===c).length; cg0[c]=live?((draftColState(c)||{}).got||0):0; } const col0=isColJ.filter(Boolean).length;
  for(let n=0;n<DO_N;n++){ for(let j=0;j<nB;j++){ const b=base[j]; let u=0; while(!u){ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; u=(h>>>0)/4294967296; } h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; T[j]=b.m+Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*((h>>>0)/4294967296))*b.s; } left.fill(1); const picked=[...picked0]; let proj=proj0; const rem={...rem0}, cg={...cg0}; let colLeft=col0;
    for(let i=0;i<picks.length;i++){ const k=picks[i]; reach[i]++; if(i===myIdx[0])for(let j=0;j<nB;j++)av[j]+=left[j]; if(i===myIdx[1])for(let j=0;j<nB;j++)av2[j]+=left[j];
      let best=-1,bs=-1e9; const mustC=cg[k.tid]<DRAFT_COL_MIN&&rem[k.tid]===1&&colLeft>0&&(!k.terr||tArea[k.tid].some((local,j)=>local&&left[j]&&isColJ[j])); rem[k.tid]--;
      if(k.terr){ const ar=tArea[k.tid]; /* territorial slot: a skip only passes this slot (continue), it never ends the mock */
        if(k.tid===tid){ if(!mustC&&(rest?.mode==='pass'||proj>=ROSTER_MAX))continue; /* ours: board order among home prospects first, else the same top-N bar on our own scores */
          if(!rest||rest.mode==='board'){ for(const j of boardJ)if(left[j]&&ar[j]&&(!mustC||isColJ[j])){ best=j; break; } }
          if(best<0){ const bon={}; for(let j=0;j<nB;j++){ if(!left[j])continue; const v=V[j]=usOf(j,1,picked,bon); if(ar[j]&&(!mustC||isColJ[j])&&v>bs){bs=v;best=j;} } if(best>=0){ let c=0; for(let j=0;j<nB;j++)if(left[j]&&V[j]>bs)c++; if(!mustC&&c>=terrN)best=-1; } }
          if(best<0)continue; picked.push(base[best].p); proj++; }
        else { const A=add[k.tid], a1=A.a1, a2=A.a2, a4=A.a4;
          for(let j=0;j<nB;j++){ if(!left[j]||!ar[j]||mustC&&!isColJ[j])continue; let u=0; while(!u){ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; u=(h>>>0)/4294967296; } h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; const u2=(h>>>0)/4294967296; nFull++;
            const v=T[j]+Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*u2)*DO_CLUB_SD+a1[j]+a2[j]+adj[j]+a4[j]; if(v>bs){ bs=v; best=j; } }
          if(best<0)continue; let c=0; /* how many other prospects this club rates above its best home one (same noise-cap shortcut as below, so the result equals the full calculation) */
          for(let j=0;j<nB;j++){ if(!left[j]||ar[j]&&!(mustC&&!isColJ[j]))continue; let u=0; while(!u){ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; u=(h>>>0)/4294967296; } h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; const u2=(h>>>0)/4294967296; const cap=u>=.6066?1:u>=.1354?2:u>=.0112?3:u>=3.4e-4?4:6.7;
            if(!_doStat.ref&&T[j]+a1[j]+a2[j]+adj[j]+a4[j]+cap*DO_CLUB_SD+1e-6<=bs){ nSkip++; continue; } nFull++;
            if(T[j]+Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*u2)*DO_CLUB_SD+a1[j]+a2[j]+adj[j]+a4[j]>bs)c++; }
          if(!mustC&&c>=terrN)continue; } }
      else if(mustC){ const A=k.tid===tid?null:add[k.tid], bon={}; for(let j=0;j<nB;j++){ if(!left[j]||!isColJ[j])continue; const v=A?T[j]+A.a1[j]+A.a2[j]+adj[j]+A.a4[j]:usOf(j,k.rd,picked,bon); if(v>bs){bs=v;best=j;} } if(best>=0&&k.tid===tid){ picked.push(base[best].p); proj++; } }
      else if(k.tid===tid){ if(rest?.mode==='pass'||draftRestFullSkip(rest,proj))continue; /* roster limit: the real delegated-pick rule (auto still picks) */ /* 우리 차례는 난수를 쓰지 않는다: 지명 방식(보드·조건·건너뛰기)과 등록 인원 전망대로 */
        if(!rest||rest.mode==='board'){ for(const j of boardJ)if(left[j]){ best=j; break; } }
        if(best<0){ const bon={}; const cond=rest&&(rest.mode==='cond'||rest.mode==='board'); let unknown=false;
          for(let j=0;j<nB;j++){ if(!left[j])continue; const p=base[j].p, rp=repJ[j];
            if(cond){ const tier=tierOf(j); if(!tier){ unknown=true; continue; } if(tier.n<(rest.min||3))continue; }
            const v=usOf(j,k.rd,picked,bon); if(v>bs){bs=v;best=j;} }
          if(best<0&&cond){ if(unknown&&clubAmScouts(tid).length){ nHalt++; if(haltI<0||i<haltI)haltI=i; break; } /* the real delegated pick stops here too: later slots are not computable */
            if(!unknown)continue;
            for(let j=0;j<nB;j++){ if(!left[j])continue; const v=usOf(j,k.rd,picked,bon); if(v>bs){bs=v;best=j;} } } }
        if(best>=0){ picked.push(base[best].p); proj++; } }
      else { const A=add[k.tid], a1=A.a1, a2=A.a2, a4=A.a4; for(let j=0;j<nB;j++){ if(!left[j])continue;
          /* 난수는 예전과 똑같이 두 번 뽑고(수열 유지), 이 후보가 지금 1위를 넘을 수 없으면 로그·코사인 계산만 건너뛴다: |정규 난수| ≤ √(−2·ln u) 이므로 u로 상한을 안다. 넘을 수 있는 후보는 예전 식 그대로 계산해 결과가 같다 */
          let u=0; while(!u){ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; u=(h>>>0)/4294967296; } h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; const u2=(h>>>0)/4294967296; const cap=u>=.6066?1:u>=.1354?2:u>=.0112?3:u>=3.4e-4?4:6.7;
          if(!_doStat.ref&&T[j]+a1[j]+a2[j]+adj[j]+a4[j]+cap*DO_CLUB_SD+1e-6<=bs){ nSkip++; continue; } nFull++;
          const v=T[j]+Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*u2)*DO_CLUB_SD+a1[j]+a2[j]+adj[j]+a4[j]; if(v>bs){ bs=v; best=j; } } }
      if(best<0)break; left[best]=0; if(isColJ[best]){ cg[k.tid]++; colLeft--; } const bid=ids[best]; if(k.tid!==tid){ const o=P[bid].by; o[k.tid]=(o[k.tid]||0)+1; if(k.rd<=1)P[bid].r1++; /* 우선지명·1차 지명(rd 0)도 1라운드 안 */ } slot[i][bid]=(slot[i][bid]||0)+1; } }
  _doStat.skip+=nSkip; _doStat.full+=nFull;
  for(let j=0;j<nB;j++){ P[ids[j]].av=av[j]; P[ids[j]].av2=av2[j]; }
  const r1=myIdx.length?reach[myIdx[0]]:0, r2=myIdx.length>1?reach[myIdx[1]]:0, halt2=myIdx.length>1&&r2<DO_N/2; /* our second slot after a halt in most runs: no number (QC 12-18 #3) */
  const noPick=myIdx.length?null:rest?.mode==='pass'?'pass':st.includes('full')?'full':'none';
  for(const id in P){ const o=P[id]; o.av=r1?o.av/r1:null; o.av2=myIdx.length>1&&!halt2?o.av2/r2:null; o.noPick=noPick; if(halt2)o.halt2=true; o.r1/=DO_N; const b=Object.entries(o.by).sort((a,b)=>b[1]-a[1])[0]; o.top=b?{tid:+b[0],s:b[1]/DO_N}:null; delete o.by; }
  const r={at:G.day,tid,live,pick:myIdx.length?picks[myIdx[0]]:null,pick2:myIdx.length>1?picks[myIdx[1]]:null,pickSt:myIdx.length?st[myIdx[0]]:null,pick2St:myIdx.length>1?st[myIdx[1]]:null,st,halt:nHalt?{i:haltI,n:nHalt}:null,halt2,picks,slot:slot.map(o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0]).map((x,i)=>x?{id:+x[0],s:x[1]/(reach[i]||DO_N)}:null),slotL:slot.map((o,i)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>({id:+x[0],s:x[1]/(reach[i]||DO_N)}))),P,rum}; /* slot shares count the runs that reached the slot */
  _doc={g:G,k:key,r}; return r; }
/* '1라운드에 남을 확률 40%' 같은 말 */
const doPct=v=>v>=.995?'99%':v<=.005?'1% 미만':Math.round(v*100)+'%';
/* 예전 모의 지명 자리(드래프트 센터): 순번마다 가장 자주 나온 이름(확률 표시용). 우리 다음 차례까지 */
function mockDraft(n){ const O=draftOdds(G.user); const out=[]; const used=new Set(); for(let i=0;i<O.picks.length&&out.length<(n||12);i++){ const k=O.picks[i]; if(k.terr&&k.tid===G.user)continue; /* our territorial slot is not 'our turn' in the mock */ if(k.tid===G.user&&O.st&&(O.st[i]==='pass'||O.st[i]==='full'))continue; /* skipped or roster-full slot: no pick there (QC 12-18) */ if(O.live&&k.tid===G.user)break; if(!O.live&&k.rd>1)break; const s=(O.slotL&&O.slotL[i]||[O.slot[i]]).find(x=>x&&!used.has(x.id)); if(!s)continue; if(k.terr&&s.s<.5)continue; /* territorial slot the club more likely skips: show nothing and keep the name free for later slots */ used.add(s.id); /* 앞 순번에 이미 나온 이름이면 그 순번 다음 후보(사용자 11-17 모의 지명) */ out.push({pk:k,id:s.id,mine:k.tid===G.user,s:s.s,st:O.st?O.st[i]:null}); } return out; }
/* 보정 측정: 드래프트 시작 때 우리 첫 순번에 남을 확률을 남기고, 끝나면 실제와 견준다(브라이어 점수·구간별 적중) */
function draftOddsSnap(){ try{ if(G.unemp)return; const O=draftOdds(G.user); if(!O.pick)return; const top=Object.entries(O.P).filter(([,v])=>v.av>.02&&v.av<.98).map(([id,v])=>[+id,Math.round(v.av*1000)/1000]); G.dOddsS={y:G.year,no:O.pick.no,rd:O.pick.rd,L:top}; }catch(e){} }
function draftOddsCal(){ const S=G.dOddsS, d=G.draft; if(!S||!d||S.y!==(d.y||G.year))return null; const i0=d.picks.findIndex(k=>k.rd===S.rd&&k.no===S.no); if(i0<0)return null;
  const R=S.L.map(([id,p])=>{ const j=d.picks.findIndex(k=>k.pid===id); return {p,o:j<0||j>=i0?1:0}; }); if(!R.length)return null;
  const br=R.reduce((a,x)=>a+(x.p-x.o)**2,0)/R.length; const bins=[[0,.2],[.2,.4],[.4,.6],[.6,.8],[.8,1.01]].map(([a,b])=>{ const L=R.filter(x=>x.p>=a&&x.p<b); return {a,b,n:L.length,p:L.length?L.reduce((s,x)=>s+x.p,0)/L.length:null,o:L.length?L.reduce((s,x)=>s+x.o,0)/L.length:null}; });
  const c={y:S.y,n:R.length,brier:Math.round(br*1000)/1000,bins}; G.dOddsC=c; delete G.dOddsS; return c; }
