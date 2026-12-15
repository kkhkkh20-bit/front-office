/* ===== 타구 모델: 인플레이 타구의 유형과 방향을 먼저 정하고, 그 방향을 맡은 야수의 수비로 안타·아웃을 가른다 =====
 - 유형: 땅볼·라인드라이브·뜬공·팝플라이. 타자 파워가 높을수록 뜬공, 컨택이 높을수록 라인드라이브, 투수 땅볼 성향(gbT)이 클수록 땅볼.
 - 방향: 당겨치기·가운데·밀어치기. 파워가 높을수록 당겨친다. 오른쪽 타석은 당기면 3루·좌익 쪽, 왼쪽 타석은 1루·우익 쪽(양타는 투수 반대편 타석).
 - 안타 확률: 타자·투수 결합으로 정한 인플레이 안타율(babip)을 유형별 상대 크기(라인드라이브가 가장 높고 팝플라이가 가장 낮음)로 나누고,
   그 자리 야수 수비력이 그 자리 보통 수준(ERRN)보다 좋으면 줄고 나쁘면 는다(땅볼·뜬공은 크게, 라인드라이브는 작게).
   유형 평균을 내면 원래 babip이 그대로 나오게 맞춰, 리그 평균(타율·장타율)은 바꾸지 않고 '누가 그 공을 받았나'가 결과를 가른다.
 - 장타: 뜬공·라인드라이브 안타가 2루타·3루타가 되기 쉽고 땅볼 안타는 대부분 단타. 타자의 장타 성향(d2·d3)과 투수 장타 억제(x2) 평균은 그대로 */
let LBIP=null; const BIP_K=.995; /* 실제 주전 수비 평균이 자리별 보통 수준(ERRN)보다 조금 낮아 생기는 차이를 되돌려 리그 BABIP를 예전과 같게 */
const BIP_TF={GB:.24,LD:.68,FB:.14,PU:.02}, BIP_XB={GB:.07,LD:.26,FB:.40,PU:0}, BIP_FK={GB:.0075,LD:.003,FB:.0065,PU:.001};
function bipMix(b,p){ const pw=cc(b.r.pow,0), cn=cc(b.r.con,0); const gb=clamp(.43-(pw-.5)*.10+hn('bgb',b.id)*.03+gbT(p)*.05-playStyleLa(b,p)*.012,.25,.62), ld=clamp(.21+(cn-.5)*.05,.14,.28);
  const fa=Math.max(.1,1-gb-ld), pu=fa*clamp(.24-(pw-.5)*.10+hn('bpu',b.id)*.03,.1,.36); return {GB:gb,LD:ld,FB:fa-pu,PU:pu}; }
function bipSide(b,p){ return b.bt==='양'?(p.th==='좌'?'R':'L'):(b.bt==='좌'?'L':'R'); }
function bipDir(b,preference=0){
  const pw=cc(b.r.pow,0), h=pullOf(b), shift=preference*.07;
  const pull=clamp(.40+(pw-.5)*.18+h*.05,.28,.56)+shift;
  const oppo=clamp(.25-(pw-.5)*.08-h*.03,.14,.33)-shift;
  const x=R();
  return x<pull?'pull':x<pull+oppo?'oppo':'mid';
}
/* 방향 → 맡는 자리. 'L3'은 3루·좌익 쪽, 'R1'은 1루·우익 쪽 */
function bipPos(t,dir,side){ const d=dir==='mid'?'mid':(dir==='pull')===(side==='R')?'L3':'R1'; const x=R();
  if(t==='GB')return d==='L3'?(x<.5?'3B':'SS'):d==='mid'?(x<.42?'SS':x<.84?'2B':'P'):(x<.55?'2B':'1B'); /* 1루 쪽 땅볼은 2루수가 55%(11-15: 1루수가 땅볼의 17%를 맡아 1루 수비 1점 무게가 유격의 절반을 넘었다. MLB 1루수 몫 약 13%) */
  if(t==='PU')return d==='L3'?(x<.6?'3B':'SS'):d==='mid'?(x<.4?'SS':x<.75?'2B':'C'):(x<.6?'1B':'2B');
  return d==='mid'?'CF':x<.1?'CF':d==='L3'?'LF':'RF'; } /* 좌·우 쪽 뜬공·라이너의 10%는 중견수가 맡는다(좌중간·우중간): 11-15 수비 감사에서 중견수 몫이 외야 타구의 35%로 좌익수와 같아 중견 수비가 좌익만큼만 실점을 바꿨다(MLB 외야 자살 중견 약 41%) */
function fielderAt(fs,pos){ if(!fs)return null; if(pos==='P')return fs.cur||null; for(const q of (fs.order||[]))if(fs.posOf&&fs.posOf[q.id]===pos)return q; return null; }
/* ===== Fielding record (classic: PO, A, E, defensive outs) =====
 Read-only on the game: credits come from what the engine already decided (batted-ball type and the fielder who took it, DP/force flags,
 runner moves, errors). No main R() call, no change to results. Kept in fs.fd (a Map, not the box rows) so box hashes stay as they were.
 Throws the engine does not model are assigned by fixed scoring conventions: DP pivots (6-4-3, 4-6-3, 5-4-3, 3-6-3, 1-6-3), the
 force at 2nd covered by the middle infielder opposite the fielder, steals of 2nd covered by the shortstop, bunts fielded at 3rd (the
 fielder the engine logs for bunts). A runner thrown out on the bases is an assist for the fielder who had the ball and a putout at that base. */
function fdAdd(fs,q,pos,k,n){ if(!fs||!q||!pos)return; const M=fs.fd||(fs.fd=new Map()); let d=M.get(q.id); if(!d)M.set(q.id,d={}); const r=d[pos]||(d[pos]={o:0,po:0,a:0,e:0}); r[k]=(r[k]||0)+(n??1); } /* catcher also gets sb (steals allowed) and cs (caught stealing) */
function fdAt(fs,pos,k,n){ fdAdd(fs,fielderAt(fs,pos),pos,k,n); }
const FD_BASE={2:'SS',3:'3B',4:'C'}, FD_DP={SS:'2B','2B':'SS','3B':'2B','1B':'SS',P:'SS',C:'SS'}, FD_FC={SS:'2B','3B':'2B','2B':'SS','1B':'SS',P:'SS',C:'SS'};
const RUNK={PK:'견제사',PKE:'견제 악송구',PB:'포일',WP:'폭투',SBE:'포수 송구 실책',OFE:'외야 처리 실책'}; /* 주자 기록 줄(SB/CS)의 6번째 칸 표시: 도루가 아닌 진루·아웃(수비 보정 11-22) */
function runTag(x){ return x&&RUNK[x[5]]?x[5]:null; }
function fdThrow(fs,from,to){ if(from===to)fdAt(fs,to,'po'); else { fdAt(fs,from,'a'); fdAt(fs,to,'po'); } }
function fdCS(fs,toBase,trap=null,cover=null){ if(trap)fdTrapOut(fs,trap);else fdThrow(fs,'C',cover||FD_BASE[toBase]); fdAt(fs,'C','cs'); }
function fdBunt(fs,bunt,toBase){ if(bunt==='sac'||bunt==='out')fdThrow(fs,'3B','1B'); else if(bunt==='fc')fdThrow(fs,'3B',FD_BASE[toBase]||'SS'); }
/* one plate appearance: o, dp, eRun (reached on error: no PO/A), paFC (force at 2nd, batter safe), moves (runner moves with results), L=LBIP */
function fdR(fs,k){ return withRng(rngHash(k,fs.tid,SIMDAY,fs.fdN=(fs.fdN||0)+1),R); } /* 기록 귀속만 가르는 별도 난수: 경기 결과·본 난수와 무관 */
function fdPA(fs,o,dp,eRun,paFC,moves,L,plan=null){ if(o==='K'){ if(fdR(fs,'d3k')<.012)fdThrow(fs,'C','1B'); else fdAt(fs,'C','po'); return; } /* 낫아웃 송구 아웃(약 1%)은 포수 어시스트 */
  const X=(L&&L.pos)||'SS';
  if(plan?.triple&&plan.line){fdAt(fs,plan.pos,'po');fdAt(fs,plan.pos,'po');fdThrow(fs,plan.pos,'1B');return;}
  if(plan?.triple){fdAt(fs,'3B','po');fdThrow(fs,'3B','2B');fdThrow(fs,'2B','1B');return;}
  if(plan?.extra){
    const {extra,pivot,first}=plan;
    if(!extra.before)fdThrow(fs,X,pivot||first.to);
    fdThrow(fs,extra.from,extra.to);
    if(extra.before)fdThrow(fs,extra.to,first.to);
    return;
  }
  let dOff=null; if(o==='OUT'&&!eRun){ const BT=L&&L.t;
    dOff=dp&&BT==='LD'?(moves||[]).find(m=>m.result==='out'&&m.from===1&&m.to===2):null; /* hit-and-run line drive: the catch retires the batter and the runner is doubled off first (06_game), not a ground force double play (fielding review 12-02: 3 PO for 2 outs) */
    if(dOff){ fdAt(fs,X,'po'); fdThrow(fs,X,'1B'); }
    else if(dp){ const pv=plan?.pivot||FD_DP[X]||'2B'; fdThrow(fs,X,pv);fdThrow(fs,pv,plan?.firstTo||'1B'); }
    else if(plan?.first){fdThrow(fs,X,plan.first.to);}
    else if((moves||[]).some(m=>m.from===1&&m.to===2)){ if(paFC)fdThrow(fs,X,plan?.pivot||FD_FC[X]||'SS'); else fdThrow(fs,X,'1B'); }
    else if(BT==='GB'){ if(X==='1B'&&fdR(fs,'fd31')<.5)fdThrow(fs,'1B','P'); else fdThrow(fs,X,'1B'); } else fdAt(fs,X,'po'); } /* 1루수 땅볼의 절반 가까이는 투수가 1루 커버(3-1) */

  for(const m of moves||[])if(m!==dOff&&m.result==='out'&&!(paFC&&m.from===1&&m.to===2)&&FD_BASE[m.to]){
    const relay=plan?.relay;
    if(relay?.result==='out'&&relay.id===m.id){
      if(relay.trap){fdTrapOut(fs,relay);continue;}
      if(relay.via)fdAt(fs,X,'a');
      fdThrow(fs,relay.via||X,relay.to);
    }else{
      fdThrow(fs,X,FD_BASE[m.to]);
      if(!plan&&m.to>=3&&BP_OF[X])fdAt(fs,X==='RF'?'2B':'SS','a');
    }
  }
}
/* mid-inning defensive change: credit this half's outs so far to the fielders who were on the field, then the rest of the half goes to the new alignment (fielding review 12-02: a sub after one out got 9.0 innings, the departed fielder 0) */
function fdOutsAt(fs,outs){ if(!fs)return; const n=(outs|0)-(fs.oC||0); if(n>0)fdOuts(fs,n); fs.oC=Math.max(fs.oC||0,outs|0); }
function fdOuts(fs,n){ if(!n||!fs)return; for(const q of fs.order||[]){ const pos=fs.posOf&&fs.posOf[q.id]; if(pos&&pos!=='DH'&&pos!=='P')fdAdd(fs,q,pos,'o',n); } }
/* Physics (46c_bip_phys, CAL.phys): the old draw sequence still runs on the main stream (same R() calls) and its first draw seeds the physics stream */
let BIP_X=0;
function bipResolve(b,p,babip,qb,qp,fs,follow,pitch){
  const o=bipResolve0(b,p,babip,qb,qp,fs);
  if(BPH&&fs){
    // In full mode the first resolution only supplies the old main-stream
    // decisions. The physical ball with the final pitch follows separately.
    const control=!!follow&&peOn()&&!pitch;
    const side=LBIP.side, seed=rngHash('bph1124',BIP_X,b.id,p.id),rec=bpPlay(b,p,babip,qb,qp,fs,seed,control,pitch);
    // Fielding changes and caught fouls may affect who can throw or advance.
    // The old play still owns the conditional draws for runner decisions
    // and errors, even if a pitch trait replaces it.
    if(follow&&!control&&WORLD_BUILD<=0&&(rec.foul||rec.first||!rec.out&&BP_OF[rec.pos])){
      const old=bpPlay(b,p,babip,qb,qp,fs,seed,true);
      if(rec.foul||old.res!==rec.res||old.pos!==rec.pos||old.ct!==rec.ct||old.tp!==rec.tp||
         old.rp?.[0]!==rec.rp?.[0]||old.rp?.[1]!==rec.rp?.[1]){
        follow.original=old.res;follow.ball=bpLBIP(old,side,fs,b);
        follow.seed=rngHash('fieldFollow1213',seed);
      }
    }
    LBIP=bpLBIP(rec,side,fs,b);
    return rec.res;
  }
  if(WORLD_BUILD>0)return o;
  const preference=batterSprayPreference(pullOf(b));
  if(!preference)return o;
  // Keep the legacy draw count even when the new direction changes the hit result.
  return withRng(rngHash('bip-preference',BIP_X,b.id,p.id),()=>bipResolve0(b,p,babip,qb,qp,fs,preference));
}
function bipResolve0(b,p,babip,qb,qp,fs,preference=0){ const M=bipMix(b,p); let x=R(), t='PU'; BIP_X=x; for(const k of ['GB','LD','FB','PU']){ x-=M[k]; if(x<=0){ t=k; break; } }
  const side=bipSide(b,p), pos=bipPos(t,bipDir(b,preference),side), f=fielderAt(fs,pos); const base=ERRN[pos]||DEF0; const fv=f?rngV(f,pos)+(t==='LD'&&pos!=='P'?reaOff(f):0):base; /* ratings-1213: line drives read reaction (48r) */ /* 수비 범위(투수는 견제·수비, 48_sim_traits rngV) */
  const norm=M.GB*BIP_TF.GB+M.LD*BIP_TF.LD+M.FB*BIP_TF.FB+M.PU*BIP_TF.PU; const ff=clamp(1-(fv-base)*BIP_FK[t],.7,1.35);
  const ph=clamp(babip*BIP_TF[t]/norm*ff*BIP_K,0,.95); LBIP={t,pos,side,fid:f?f.id:null};
  if(R()>=ph)return 'OUT';
  const hw=k=>M[k]*BIP_TF[k]; const E=(hw('GB')*BIP_XB.GB+hw('LD')*BIP_XB.LD+hw('FB')*BIP_XB.FB)/norm; const xm=(qp&&qp.x2)||1;
  const xbP=clamp(BIP_XB[t]*((qb.d2+qb.d3)*xm)/Math.max(.01,E),0,.92); if(R()<xbP){ const tr=qb.d3/Math.max(.001,qb.d2+qb.d3); return t!=='GB'&&R()<tr*(t==='FB'?1.55:1)?'3B':'2B'; } return '1B'; }
function bipHR(b,p){ const side=bipSide(b,p); const d=PARK!=null?parkHRDir(PARK,side):(x=>x<.6?'pull':x<.88?'mid':'oppo')(R()); return {t:'FB',pos:bipPos('FB',d,side),side,hr:true}; }
/* 타구 좌표(사용자 11-23 '타구 방향이 너무 뻔하다': 분포도가 수비 자리 9곳 둘레에만 찍혀 좌·중·우 세 덩어리였고 홈런도 담장 안에 찍혔다).
   각도(도, 왼쪽 파울선 -45 ~ 오른쪽 +45)와 거리(담장 1.0 기준)를 맡은 자리 구역 안에서 정한다. 아웃은 야수 정면 쪽, 안타는 빈틈(유격·3루 사이, 투수 옆 가운데, 1·2루 사이, 좌·우중간, 파울선) 쪽.
   거리는 유형·결과로: 땅볼 아웃은 내야, 땅볼 안타는 외야 잔디 앞, 외야 단타는 얕게, 2루타는 깊게, 3루타는 펜스 앞, 홈런은 담장 너머.
   기록용 별도 난수(withRng)라 주 난수·경기 결과는 바뀌지 않는다. 세계 만들기 중에는 예전 모양 그대로 둔다 */
const SPRA_Z={'3B':[-45,-29,-37],SS:[-29,-6,-17],P:[-6,6,0],'2B':[6,29,17],'1B':[29,45,37],C:[-30,30,0],LF:[-45,-16,-30],CF:[-16,16,0],RF:[16,45,30]};
const SPRA_GAP={'3B':[-44,-29],SS:[-29,-3],P:[-4,4],'2B':[3,29],'1B':[29,44],C:[-25,25],LF:[-43,-18],CF:[-18,18],RF:[18,43]};
function sprPt(b,L,o,S){ if(WORLD_BUILD>0)return [L.pos,o]; if(L.a!=null&&L.d!=null)return [L.pos,o,L.a,L.d]; /* 경기 기록(pbp)에 이미 정한 좌표가 있으면 그대로: 중계 화면과 분포도가 같은 공 */
  let n=0; for(const k in S.z)n+=S.z[k][0]; const g=sprGeo(L,o,rngHash('spr1123',b.id,G.year,G.day,n)); return [L.pos,o,g[0],g[1]]; }
function sprGeo(L,o,seed){ return withRng(seed,()=>{ const u=()=>R(), Z=SPRA_Z[L.pos]||[-45,45,0], hit=o!=='OUT'&&o!=='DP', t=L.t||'FB';
    let a; if(o==='HR'||!hit){ const w=(Z[1]-Z[0])/2; a=Z[2]+(u()+u()-1)*w*(o==='HR'?1:.75); } else { const g=SPRA_GAP[L.pos]||[Z[0],Z[1]], e=g[u()<.5?0:1]; a=u()<.6?e+(u()-.5)*8:Z[0]+u()*(Z[1]-Z[0]); }
    a=clamp(a,-44.5,44.5); /* 거리는 그 방향 담장까지를 1.0으로 */
    const d=o==='HR'?1.04+u()*.16:o==='3B'?.86+u()*.12:o==='2B'?.72+u()*.24:t==='GB'?(hit?.38+u()*.3:.2+u()*.18):t==='PU'?(L.pos==='C'?.03+u()*.08:.16+u()*.18):hit?.42+u()*.36:L.pos==='LF'||L.pos==='CF'||L.pos==='RF'?.58+u()*.32:.25+u()*.15;
    return [Math.round(a),Math.round(d*100)]; }); }
/* 방향별 타구 기록(정규시즌 1군): 타자 spr.z[자리]=[타구, 안타, 장타, 홈런], 유형 spr.t[유형]=[타구, 안타]. 투수는 맞은 타구 유형만 */
function sprAdd(b,p,o,L){ if(!L)return; const y=G.year; const ini=x=>{ if(!x.spr||x.spr.y!==y){ if(x.spr&&x.spr.y===y-1)x.sprP=x.spr; x.spr={y,z:{},t:{}}; } return x.spr; };
  const hit=o!=='OUT', xb=o==='2B'||o==='3B'||o==='HR'; const S=ini(b); const PT=S.points=S.points||[]; PT.push(sprPt(b,L,o,S)); if(PT.length>250)PT.shift(); /* 저장 크기: 분포도는 최근 250타구만(구역 집계 z는 시즌 전체) */ const z=S.z[L.pos]||(S.z[L.pos]=[0,0,0,0]); z[0]++; if(hit)z[1]++; if(xb)z[2]++; if(o==='HR')z[3]++;
  const tt=S.t[L.t]||(S.t[L.t]=[0,0]); tt[0]++; if(hit)tt[1]++; const P=ini(p); const pt=P.t[L.t]||(P.t[L.t]=[0,0]); pt[0]++; if(hit)pt[1]++; }
