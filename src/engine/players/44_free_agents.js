/* ===== 자유계약(무적) 선수 =====
   방출되거나 FA 시장에서 팀을 찾지 못한 선수는 바로 은퇴하지 않고 무적 선수로 남는다.
   어느 구단이든 연봉을 낮춰 데려갈 수 있고(국내 선수는 정규시즌 종료일까지 등록 가능),
   마지막 계약이 끝난 뒤 2년 동안 계약하지 못하거나 38세가 되면 은퇴한다 */
const FREE_YEARS=2;
/* Older archives used fr for a franchise marker; only an array holds Futures stats. */
const archFuturesRows=a=>Array.isArray(a?.fr)?a.fr:[];
/* 구단을 떠나며 유니폼을 벗는 선수: 통산 은퇴 기록·명예의 전당 심사·OB를 거친 뒤 지운다(어느 경로든 같게) */
/* 리그를 떠나는 선수(은퇴·해외·방출·시장 정리): 1군 시즌 기록을 따로 보관해 시즌 결산·통산 순위에서 계속 열어 볼 수 있게 한다.
   1군 기록이 없으면 보관하지 않는다. 소속·WAR에 관계없이 선수별 기록을 영구 보관한다 */
const ARCH_K=['g','pa','ab','h','d','tr','hr','bb','so','sb','cs','e','rbi','outs','er','w','l','sv','hld','gs','hbp','sf','r','bf','sh','roe','sha','sfa']; /* roe 실책 출루 허용(수비 타구 처리율, 검수 11-09l) */ /* cs 도루 실패·e 실책도 보관(검수 11-06) */
/* 보관 기록 한 줄 읽기: 저장할 때 0인 칸은 빼므로 읽을 때 모두 0으로 되살린다. 비율 기록은 현역과 같은 계산(bRate: 출루율 분모 타수+볼넷+희생플라이)을 쓴다 */
function archFull(r){ const o=Object.assign({},r); for(const k of ARCH_K)o[k]=o[k]||0; return o; }
function archLine(r){ const h=archFull(r); return Object.assign(bRate(h),{era:h.outs?h.er*27/h.outs:null}); }
/* 보관 카드 투수 보직: 정해진 보직이 있으면 그대로, 비어 있으면 1군 기록(선발 등판이 절반 이상이면 선발), 기록도 없으면 선발 자원 판정(isSP). 보직이 비었다고 불펜으로 두지 않는다(검수 11-23) */
function archPRole(p,H){ if(p.role==='SP')return '선발'; if(p.role)return '불펜'; let g=0,gs=0; for(const h of H||[]){ g+=h.g||0; gs+=h.gs||0; } return g?(gs*2>=g?'선발':'불펜'):(isSP(p)?'선발':'불펜'); }
/* Keep the same contact sums on either side of a two-way player's archive.
   The current season is still accumulating the reference data (including
   suspended games). Only freeze older seasons here. */
function archTracking(row,h){
  if(!h.dz&&!h.qb&&!h.qp)return;
  const c=JSON.parse(JSON.stringify(h));
  if(h.y!==G.year)bxFin(c);
  for(const k of ['dz','qb','qp','qg','qh','qx','qy'])if(c[k])row[k]=c[k];
}
/* 12-16 retired records (cafe 단장님입니다): a pitcher row keeps a counted zero for runs allowed (r:0) and the started-mid-season flag (rx),
   since archive rows drop zero fields and a missing r means "not counted" on the stat table. Off in buildWorld (new-game world identical). */
function archRunKeep(o,h,isP){ if(WORLD_BUILD||!isP||!h)return; if(h.r===0)o.r=0; if(h.rx)o.rx=1; }
/* 12-16: 퓨처스 season rows kept in a.fr / a.tw.fr (display only: no record total, title board or league sum reads them). Same counting
   fields as the 1군 rows, plus pos and the quick-tally game count (qe) so the 추정 tag stays. Off in buildWorld. */
function archFutRows(hist,isP,p){ if(WORLD_BUILD||!Array.isArray(hist))return []; return hist.filter(h=>h&&h.src!=='import'&&h.lvl==='퓨처스'&&!h.y2&&((h.pa||0)+(h.outs||0)+(h.bf||0)+(h.g||0)+(h.er||0)+(h.r||0))>0).map(h=>{ const o={y:h.y,t:h.t}; { const S=histSvc(p,h); if(S)o[S.mix?'milM':'milT']=S.sv; } /* cafe 12-18: the archive has no service dates */ for(const k of ARCH_K)if(h[k])o[k]=h[k]; archRunKeep(o,h,isP); if(!isP&&h.pos)o.pos=h.pos; if(h.qe)o.qe=h.qe; if(h.est)o.est=1; return o; }); }
/* review 13 (12-02, #44): a two-way player's other-side 1군 rows (p.tw.hist) are archived too (a.tw={isP,rows}); y1Rows/titleBoard read them */
function archTwRows(p){ const T=p&&p.tw; if(!T||!Array.isArray(T.hist))return []; let F=null; return T.hist.filter(h=>h&&h.src!=='import'&&h.lvl==='1군'&&!h.y2&&((h.pa||0)+(h.outs||0)+(h.bf||0)+(h.er||0)+(h.g||0))>0).map(h=>{ const o={y:h.y,t:h.t}; if(!WORLD_BUILD&&h.pre)o.pre=h.pre; for(const k of ARCH_K)if(h[k])o[k]=h[k]; archRunKeep(o,h,!p.isP); if(h.pos)o.pos=h.pos; if(h.pp)o.pp=h.pp; if(!WORLD_BUILD&&h.fd)o.fd=JSON.parse(JSON.stringify(h.fd)); archTracking(o,h); /* DH games for the Golden Glove gate (review 12-06t) */ let w=0; try{ F=F||twFlat(p); w=warOf(h,F); }catch(e){} o.war=Number.isFinite(w)?w:0; return o; }); }
function archPlayer(p){ if(!p||!p.hist)return; const imported=p.hist.filter(h=>h.src==='import'); const H=p.hist.filter(h=>h.src!=='import'&&h.lvl==='1군'&&!h.y2&&((h.pa||0)+(h.outs||0)+(h.bf||0)+(h.er||0)+(h.g||0))>0); /* 아웃 없이 실점한 등판도 남긴다(리그 합계 유지) */ const TW=archTwRows(p), ti=(p.tw?.hist||[]).filter(h=>h.src==='import'), fr=archFutRows(p.hist,!!p.isP,p), tf=archFutRows(p.tw?.hist,!p.isP,p); if(!p.rsDraft&&!p.rsField?.length&&!imported.length&&!H.length&&!TW.length&&!ti.length&&!fr.length&&!tf.length&&!Object.values(p.psY||{}).some(h=>h&&typeof h==='object'&&(h.g||h.pa||h.outs||h.bf)))return; const A=G.arch=G.arch||{};
  const rows=H.map(h=>{ const o={y:h.y,t:h.t}; for(const k of ARCH_K)if(h[k])o[k]=h[k]; archRunKeep(o,h,!!p.isP); if(!p.isP&&h.pos)o.pos=h.pos; if(h.pp)o.pp=h.pp; /* 그 시즌 수비 포지션(골든글러브 판정) */ if(h.fd)o.fd=JSON.parse(JSON.stringify(h.fd)); archTracking(o,h); /* 포지션별 수비 기록(PO·A·E·이닝): 은퇴·방출 뒤에도 보관 카드에서 본다(검수 11-23) */ if(p.use&&p.use.y===h.y&&p.use.pos)o.up=Object.assign({},p.use.pos); if(p.use&&p.use.y===h.y&&p.use.fpos){o.fp=Object.assign({},p.use.fpos);o.fOf=p.use.fOf??['LF','CF','RF'].reduce((n,k)=>n+(p.use.fpos[k]||0),0);} /* 포지션별 출장 수: 떠나도 골든글러브 자격이 바뀌지 않게(검수 11-07) */ let w=0; try{ w=warOf(h,p); }catch(e){} o.war=w; if(WORLD_BUILD&&!p.isP&&h.y===G.year&&h.pa)try{ o.wn=w-worldWarBat(h,lgOf(h.y)); }catch(e){} /* 리그 평균이 바뀌면 다시 계산할 몫(검수 11-09zf) */ /* 구단별로 반올림하면 합계 순서가 뒤집힌다: 반올림 없이(검수 11-09l) */ return o; });
  const last=(p.story||[]).slice(-1)[0], lastFut=fr.concat(tf).reduce((a,r)=>r.t!=null&&(!a||r.y>=a.y)?r:a,null), lastMain=rows[rows.length-1], lastT=!WORLD_BUILD&&lastFut&&(!lastMain||lastFut.y>lastMain.y)?lastFut.t:lastMain?.t??lastFut?.t; A[p.id]={id:p.id,name:p.name,isP:!!p.isP,pos:p.isP?archPRole(p,H):p.pos,foreign:p.foreign||null,age:p.age,y:G.year,...(p.retY!=null?{retY:p.retY}:{}),t:p.team??lastT,why:last&&last.y===G.year?last.t:'',rows,...(imported.length?{preStats:imported.map(h=>({...h}))}:{}),...(Number.isInteger(+p.joinY)&&+p.joinY>0?{joinY:+p.joinY}:{}),...(p.draft?{draft:{...p.draft}}:{}),...(p.draft&&p.draft.y!=null?{dy:p.draft.y}:{}),...(p.draft&&p.draft.tid!=null?{dt:p.draft.tid}:{}),...(p.svc?{svc:p.svc}:{}),...(p.ovsExp?{ovsExp:p.ovsExp}:{}), /* 해외 프로 경험: 은퇴 뒤에도 신인왕 자격이 같게(검수 11-09zz) */fy:Math.min(...p.hist.filter(h=>h.src!=='import').map(h=>h.y).concat([G.year])), /* 입단 연도·등록 연차·첫 기록 연도: 보관 뒤에도 신인 자격이 같게(검수 11-06) */...(p.aw&&p.aw.length?{aw:p.aw.slice()}:{}),...(TW.length||ti.length||tf.length?{tw:{isP:!p.isP,rows:TW,...(ti.length?{preStats:ti.map(h=>({...h}))}:{})}}:{}),...(p.psY&&Object.keys(p.psY).length?{psY:JSON.parse(JSON.stringify(p.psY))}:{}),...(()=>{ const F=(p.feats||[]).filter(f=>FEAT_PONLY.has(f.k)||!(G.feats||[]).some(x=>x.id===f.i)); return F.length?{feats:F}:{}; })()}; /* 리그 연표에 없는 선수 기록: 선수 전용(만루 홈런·끝내기 안타, 검수 11-09zp)과 600건 한도로 리그 연표에서 밀려난 기록(검수 11-09zz) */
  { if(fr.length)A[p.id].fr=fr; if(tf.length)A[p.id].tw.fr=tf; } /* 12-16 퓨처스 rows for the retired stat table */
  /* The current-season play summary includes any pre-halt appearances.
     Retain it for this season only, even when the player leaves the roster. */
  if(p.rsDraft)Object.assign(A[p.id],{rsDraft:{...p.rsDraft},rsBirth:exlBirth(p),school:p.school||''});
  if(p.rsField?.length)A[p.id].rsField=p.rsField.map(r=>({...r}));
  if(!WORLD_BUILD&&p.playStyleStats?.y===G.year)A[p.id].playStyleStats={...p.playStyleStats};
  cchKeepStarts(p);
  if(p.race){
    A[p.id].race=p.race;
    // A preset selected before the first school photo has no saved slot.
    if(p.amSim||p.amDep)A[p.id].portraitYouth=1;
  }
  // A direct signing may still use a read-only international portrait
  // derived from the player's ID and catalogue, without an assigned slot.
  if(!WORLD_BUILD&&p.foreign&&(p.fjD!=null||p.ovRecruit)&&G.f17?.[p.id]==null&&G.f6?.[p.id]==null)
    A[p.id].portraitOrigin={nat:p.nat,orig:p.orig};
  if(p.amDep&&G.schoolFaces?.[p.amDep]!=null)amCopySchoolPhoto(p.amDep,p.id);
  if(hs5Live()){
    const n=hs5Origin(p);
    if(n){
      A[p.id].hs5School=n;
      if(p.schH&&!p.hs4School)A[p.id].hs5Assigned=1;
    }
  }
}
/* 보관 선수의 누락 PS 연도만 실제 시리즈 원기록에서 복구한다. 기존 합계와 정규시즌 행은 바꾸지 않는다. */
function archPsMigrate(){ let n=0; const YS=Object.entries(G.psSer||{}).map(([y,rounds])=>{ const ids=new Set(); for(const round of Object.values(rounds||{}))if(round&&typeof round==='object')for(const k in round)ids.add(k); return [y,rounds,ids]; }); /* perf 12-04: players who appear in each year's series, so each archived player skips years he was not in */
  for(const [id,a] of Object.entries(G.arch||{})){ if(!a||!Array.isArray(a.rows))continue; for(const [y,rounds,ids] of YS){ if(!ids.has(id)||a.psY?.[y])continue; let h=null; for(const round of Object.values(rounds||{})){ const o=round&&round[id]; if(!o||typeof o!=='object'||!(o.g>0))continue; if(!h)h={t:o.t,isP:!!o.isP,g:0}; const add=(q,r)=>{ for(const [k,v] of Object.entries(r))if(k!=='t'&&k!=='isP'&&Number.isFinite(v))q[k]=(q[k]||0)+v; }, at=sd=>psSide(h,sd)||(h.tw=h.tw||{g:0,isP:sd}); add(at(!!o.isP),o); if(o.tw&&typeof o.tw==='object')add(at(!!o.tw.isP),o.tw); } /* two-way rows keep both sides (review #38) */ if(h){ (a.psY=a.psY||{})[y]=h;n++; } } }return n; }
/* 지우지 않는 보관 기록: 단장이 맡았던 구단(M: 지금·예전)에서 뛴 선수, 명예의 전당·영구결번(후보)·해외 현역 선수(LG), 수상자, 우리 트레이드에 들어간 선수(기억할 이유가 WAR만은 아니다). 구조화 기록의 보호 분류(옛 저장 호환) */
function archKeep(a,M,LG){ if(!a||!a.rows)return false; M=M||new Set([G.user]); if(a.preStats?.length||a.rows.some(r=>M.has(r.t))||archFuturesRows(a).some(r=>M.has(r.t))||archFuturesRows(a.tw).some(r=>M.has(r.t))||(!WORLD_BUILD&&a.tw?.rows?.some(r=>M.has(r.t)))||(LG&&LG.has(String(a.id)))||(a.aw&&a.aw.length)||Object.values(a.psY||{}).some(r=>r&&typeof r==='object'&&(r.g||r.pa||r.outs||r.bf)))return true; /* 수상자는 시상 기록에서 카드를 연다(검수 11-09zz) */ const id=a.id; return (G.trades||[]).some(t=>(t.gi||[]).includes(id)||(t.go||[]).includes(id)); }
function dropP(id){ offerDropMoved([id]); const p=G.players[id]; if(p?.ovPlateLive)ovsPlateDeparture(p); if(p)fTmpOriginalGone(p); try{ if(p&&p.team!=null)optLedKeep(p); }catch(e){} /* 정규시즌 뒤 은퇴·해외 진출로 지워져도 그 시즌 골든글러브 옵션은 계약 구단이 낸다(트레이드·방출과 같은 장부, 검수 11-17 #196) */ try{ if(p&&typeof f6Gone==='function')f6Gone(p.id); }catch(e){} /* 떠난 선수 얼굴은 그 구단에서 20시즌 쉰다(77_assets_ui.js) */ if(p&&p.foreign)try{ ovsTrackGone(p); }catch(e){} /* KBO를 떠나는 외국인: 해외 리그 기록을 이어 본다(35a_ovs_league) */ if(p&&p.ftmp){ const o=G.players[p.ftmp.o]; if(o&&o.frehab===p.id){ delete o.frehab; if(o.team===p.team&&fBackClash(o,p))o.frehab='hold'; } try{ fTmpEvClose(p); }catch(e){} } /* 돌아오면 같은 유형 3명이면 재활 명단 유지(검수 11-09a: 대체 선수 방출로 투수 3명) */ /* 부상 대체 선수가 어떤 길로 떠나도 원 선수를 재활 명단에서 풀어 준다(검수 11-05) */ if(p)try{ suspGone(p); }catch(e){} /* review8 12-12 #1: pre-stoppage line of a pending suspended game, before the archive card (93b_incidents) */ if(p)try{ archPlayer(p); }catch(e){} if(p)futLeagueCarry(p,p.hist); /* 압축 때 이미 옮긴 y2 행은 다시 더하지 않는다. */ let T=[]; const y=G.year; try{ if(p&&!p.foreign&&G.day>=payWin(y)[0])T=[...new Set([p.team,...(p.tLog||[]).filter(x=>x.y===y).flatMap(x=>[x.f,x.t])])].filter(t=>t!=null&&G.teams[t]); }catch(e){} const pre=T.map(t=>payYear(t,y)); delete G.players[id]; apDirty(); T.forEach((t,i)=>{ let d=pre[i]-payYear(t,y); if(t===p.team)d=Math.min(d,Math.round((p.sal||0)*ysWinF(y,-1e9,G.day))); /* 소속 중 은퇴: 지난 기간만 */ if(d>0){ for(const k in (G.payGone||{}))if(+k<y-1)delete G.payGone[k]; const P=G.payGone=G.payGone||{}; const Y=P[y]=P[y]||{}; Y[t]=(Y[t]||0)+d; } }); } /* 은퇴·삭제돼도 이미 생긴 올해 연봉은 남긴다(검수 11-08) */
function retireOut(p,why){ if(!p)return; tryGone(p,'은퇴'); /* QC 12-18 #5 */ sdObEnd(p,'ret'); try{ legendRetire(p); }catch(e){} /* 선수단 정리로 은퇴해도 프랜차이즈 은퇴 기록(검수 11-09zz) */ if(why)story(p,why,'move'); let rec=null; try{ rec=retireRecord(p); }catch(e){} try{ obFromPlayer(p,rec); }catch(e){} if(G.lineup)for(const k in G.lineup)if(G.lineup[k]===p.id)delete G.lineup[k]; if(Array.isArray(G.retired))G.retired.push({name:p.name,team:p.team,age:p.age}); p._rt=1; /* 은퇴: 해외 기록을 잇지 않는다 */ dropP(p.id); }
/* Review 11-25 (D1, parity): a user release always goes through waivers to the free market (releasePlayer -> toFree), but AI releases, cap cuts, trade-room cuts and roster trims retired every 36+ player at once,
   even ones the age/skill rule keeps playing (measured: released 36-40 with ovr 41-49 retired on the spot). Now a 36+ player who passes retireVetRule goes free like a user release; freeYear still retires him if nobody signs him.
   Up to 35 unchanged (ovr 30). Old behaviour while the new-game world is built. No RNG. */
function relGoFree(p){ if(p.age<=35)return ovr(p)>=30; return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&ovr(p)>=30&&!retireVetRule(p); }
function toFree(p,why,paid,noWv){ if(!p)return; sdObEnd(p,'rel'); try{ if(p.team!=null&&!p.foreign&&optEarnedNow(p)&&p.opt.paidY!==G.year){ optPaid(p.team,p.opt.a); p.opt.paidY=G.year; if(p.team===G.user)addLog(`${p.name}이(가) 이미 달성한 성과 옵션 ${money(p.opt.a)}을(를) 방출과 함께 지급합니다.`); } }catch(e){} /* 방출해도 달성한 옵션은 준다(국내, 검수 11-06) */ if(p.team!=null){ try{ capDeadAdd(p,p.team); }catch(e){} /* 시즌 중 방출은 그해 상한 산정에 남는다(01_rules) */ const pc=postClause(p)?{...p.postC}:null; mvLog('방출',p,p.team,null,why||''); if(!noWv)try{ wvStart(p,paid,pc); }catch(e){} /* 웨이버 공시: 계약을 지우기 전에 남겨 둔다 */ p.relT=p.team; p.relD=G.day; const B=p.relBan=Object.assign({},p.relBan||{}); for(const k in B)if(B[k]<=G.day)delete B[k]; B[p.team]=G.day+365; } /* 구단별 재계약 제한 종료일: 다른 구단에서 다시 방출돼도 앞 구단 제한은 만료일까지 남는다 */ termsClear(p); /* 방출되면 계약 조건(상한 반영·옵션·약속·거부권)도 끝난다: 같은 구단에 다시 와도 되살아나지 않게 */ p.team=null; if(p.freeSince==null)p.freeSince=G.year; p.freeDay=G.day; p.faC=false; p.ext=false; p.yrs=0; delete p.newSal; if(G.contract){ if(G.contract.neg)delete G.contract.neg[p.id]; if(G.contract.ended)G.contract.ended=G.contract.ended.filter(x=>x!==p.id); } /* 옛 구단과의 연봉 협상(미확정 산정안)도 끝난다: 새 구단 계약이 옛 협상 금액을 읽지 않게 */
  delete p.cyrs; delete p.extNext; delete p.ys; delete p.role; delete p.faFrom; delete p.ask; delete p.listed; delete p.aiListed; delete p.hold; /* 옛 구단과의 미계약 상태도 끝난다(검수 11-08: 새 구단 계약을 덮어씀) */ if(p.mil&&p.mil.app)p.mil=null; /* 구단을 통해 낸 상무 지원도 무효: 새 구단에서 다시 지원해야 한다(검수 11-09zx) */ if(!p.injK)p.injOut=Math.min(p.injOut||0,60);
  if(why)story(p,why,'move'); try{captainReconcile(p.relT);}catch(e){} }
function isFree(p){ return !!p&&p.team==null&&p.freeSince!=null&&!p.retAsk&&!p.foreign&&!p.prospect&&!p.ovsWait&&!(G.fa&&!G.fa.closed&&(G.fa.pool||[]).includes(p.id)); } /* 해외 복귀 우선협상은 옛 무적 기록보다 먼저 적용한다. 계약·AI 영입·무적 은퇴가 같은 자격을 쓴다. */
function freeList(){ return Object.values(G.players).filter(p=>isFree(p)&&!p.wv); } /* 웨이버 공시 중(7일)인 선수는 아직 자유계약이 아니다 */
/* 무적 선수의 요구 연봉: 시장가의 35%와 직전 연봉의 60% 중 낮은 쪽, 최저연봉 이상 */
/* owner 11-26 (real KBO): 미계약 FA (p.faLeft) keeps grade compensation. Ask falls 0.4%/day (about 12%/month) from the market ask, never below 55% of it
   nor below the ordinary free-agent floor; the home club gets it 20% cheaper. Another club pays cash compensation at signing (A 300%, B 200%, C 150% of the last salary, KBO cash-only option) */
function faLeftAsk(p,tid,base){ const L=p.faLeft; if(!L)return base; const dec=Math.max(.55,1-.004*Math.max(0,G.day-(L.d0??G.day))), fl=L.ask0>0?Math.min(base,L.ask0):base; let a=Math.max(fl,round5((L.ask0||base)*dec)); /* cafe 11-28 리아네트: the floor never sits above his last FA-market ask (an ask that fell to 4.7 during the market jumped to the 9.0 free-agent rate after it closed). Same for every club, no RNG */ if(tid!=null&&tid===L.from)a=Math.max(fl,round5(a*.8)); /* review 13 (12-02, #41): the home floor is the same capped floor, never the uncapped base (ask0 4.7 gave home 8.6 vs 4.7 elsewhere) */ return a; }
function faLeftComp(p,tid){ const L=p&&p.faLeft; if(!L||tid==null||tid===L.from)return 0; return Math.round((L.prev||0)*((COMP[L.g]||{}).cash||0)); }
/* QC 12-17: one club-aware calculation for the final confirm and the contract itself (salary with the home discount, one-time cash compensation to the original club). Read-only, no RNG */
function freeTerms(p,tid){ return {sal:freeAsk(p,tid),comp:faLeftComp(p,tid),from:p&&p.faLeft?p.faLeft.from:null,g:p&&p.faLeft?p.faLeft.g:null}; }
/* cafe 11-30: minimum a club pays a returnee whose priority talks it let lapse (retOwn; old saves: relBan with retMin = 85% of the ask) */
function retOwnMin(p,tid){ if(!p||tid==null)return 0; if(p.retOwn&&p.retOwn.tid===tid&&p.retOwn.until>=G.day)return p.retOwn.sal||0; if(p.relBan&&p.relBan[tid]>G.day&&p.retMin)return round5(p.retMin.sal/.85); return 0; } /* old saves: only the returnee ban (retMin is set only by ovsBackFree); a normal release ban (toFree relBan) stays a ban */
function freeAsk(p,tid){ const rm=Math.max(p.retMin&&p.retMin.until>=G.day?p.retMin.sal:0,retOwnMin(p,tid)); /* 해외 복귀 우선협상이 불발된 선수: 복귀 요구액에 가깝게 */ const mv=marketSal(ovr(p)+pvShift(p)), star=p.age<=33?clamp((ovr(p)-52)*.06,0,.7):0; return Math.min(Math.max(rm,vetValue(p,1)),faLeftAsk(p,tid,Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),rm,Math.min(mv*.35,(p.sal||MIN_SAL)*.6),mv*star))))); } /* 주전급 이상은 무적이 돼도 시장가의 일정 몫 아래로 내려가지 않는다: 보상금을 부풀려 FA를 막은 뒤 헐값에 다시 데려오는 우회 방지(커뮤니티 피드백 11-11) */
function freeOpen(){ return period()!=='post'&&!preSettle(); } /* 국내 무적 선수는 정규시즌 종료일까지. 외국인 마감일과 PS 신규 등록 제한은 별개다. */
/* 국내 신규 계약은 현재 정원과 다음 개막의 입단 예정·군 복귀를 함께 확인한다. */
function domesticRegN(tid,nextOnly=false){ return nextOnly?rosterProj(tid):Math.max(rosterN(tid),rosterProj(tid)); }
function domesticRosterWhy(tid,nextOnly=false){ return rosterFullMsg(tid,nextOnly); } /* 내역은 rosterFullMsg(지금 + 합류 예정 = 다음 개막, 카페 11-20) */
/* 같은 금액·적용 시즌의 상한 검사를 화면·직접 계약·AI 후보 선정이 함께 사용한다. 조회는 결재 효과를 적용하지 않는다. */
function domesticCapCheck(p,tid,sal,key,s=sponSeason()){ const X=WORLD_BUILD>0?{ids:new Set(),amt:0}:postCapOut(tid,s), sk=X.ids.size?X.ids:null; const after=capPayWith(tid,p.id,sal,s,sk).tot, before=capPayWith(tid,null,null,s,sk).tot; return postCapNote(tid===ME()?capOwnerCheck(after,before,s,key):aiCapTake(tid,after,before,s),X); } /* 12-15: pending postings count as leaving */
function domesticCapWhy(c){ return c&&(c.hard||c.ok===false)?(c.msg||'구단주 허용 한도를 넘거나 긴축 중이라 이 연봉으로 계약할 수 없습니다.'):''; }
/* The top-40 check uses the face salary. Transfer funds pay only the
   change in this club's rounded payroll and any full cash compensation. */
function milLateDue(p){ return milFree(p)&&p.age>=28&&!(p.mil&&p.mil.app); }
function freeWageChange(p,tid,sal,day=G.day,from=null){
  const y=sponSeason(),q={...p,team:tid,sal,joinY:undefined};
  if(p.wv?.c?.extNext)q.extNext=p.wv.c.extNext;
  milInit(q);
  const proof=milProofPlan(q,day);
  if(proof)q.mil=proof.mil;
  if(milLateDue(q))q.mil={unit:'현역',from:day+14,until:day+14+MIL_DAYS};
  if(y===G.year)q.tLog=(p.tLog||[]).concat({y,d:day,f:from,t:tid,s:sal});
  return payYear0(tid,y,apVals().map(v=>v.id===q.id?q:v))-payYear(tid,y);
}
function freeTransferWhy(p,tid,sal,fc=0){
  const left=signFunds(tid);
  // Most lists have ample funds. Only price the dated move near the limit.
  if(left>=fc+sal)return '';
  const need=fc+freeWageChange(p,tid,sal);
  return need>0&&left<need?`이적자금 부족 · 올해 연봉${fc?'과 보상금':''}으로 ${money(need)}이 필요합니다.`:'';
}
function freeFundsWhy(p,tid,sal){ const fc=faLeftComp(p,tid), r3=b3Of(tid), cm=()=>`미계약 FA ${p.name}을(를) 데려오려면 원소속 구단 ${tshort(p.faLeft.from)}에 보상금 ${money(fc)}(${p.faLeft.g}등급)도 내야 합니다. 영입 예산이 모자랍니다.`;
  if(!r3)return fc>0&&signFunds(tid)<fc+sal?cm():''; if(fc>0&&signFunds(tid)<fc)return cm();
  const short=freeTransferWhy(p,tid,sal,fc); if(short)return short;
  const c=faSupportCap(p,sal,tid), A=b3Allow(tid,r3), before=capPayWith(tid,null,null,c.s).tot; return c.pay>A.p&&c.pay>before?`연봉 예산 초과 · 계약하면 연봉 총액이 ${money(c.pay)}로 올해 연봉 예산 ${money(A.p)}을 ${money(c.pay-A.p)} 넘습니다. 재정 화면에서 영입 예산을 연봉 예산으로 옮기거나 다른 선수를 정리하세요.`:''; }
/* Unsigned-FA (p.faLeft) gate and settlement shared by every route that signs him (signFree, tryout trySign; review 12-05 #67/#68/#79): external-FA limit of the latest market
   (G.fa; his own club exempt), compensation from the 영입 예산 and salary against the 연봉 예산 (freeFundsWhy), then compensation paid, FA contract bookkeeping and the count. Every club the same; no RNG */
function freeFaWhy(p,tid,sal){ if(p&&p.faLeft&&tid===p.faLeft.from&&woActive(p,tid))return `${p.name}은(는) 트레이드를 요구하고 FA로 나온 선수라 원소속 구단과는 다시 계약하지 않겠다고 합니다.`; /* 12-06d review: same as the FA market (faScore -1), every club */ if(p&&p.faLeft&&tid!==p.faLeft.from&&faOutN(tid)>=faCapN())return `이번 겨울 다른 구단 FA는 ${faCapN()}명까지만 영입할 수 있습니다(미계약 FA 포함). 이미 ${faOutN(tid)}명을 데려왔습니다.`; return freeFundsWhy(p,tid,sal); }
function freeFaSettle(p,tid){ const L=p&&p.faLeft; if(!L)return 0; const fc=faLeftComp(p,tid); faContractBook(p,1); if(tid!==L.from)faOutAdd(tid);
  if(fc>0){ payOut(tid,fc,'comp'); payIn(L.from,fc); { const U=ME(); if(tid===U||L.from===U){ (G.comp=G.comp||[]).unshift({id:'cp'+(G.compSeq=(G.compSeq||0)+1),pid:p.id,name:p.name,grade:L.g,from:L.from,to:tid,prev:L.prev||0,day:G.day,stage:'done',done:G.day,prot:[],cash:fc,left:1}); compTrim(); } } /* QC 12-17: post-market cash compensation goes to the same FA compensation history as market signings */ wire('FA',`${tname(tid)}, 미계약 FA ${p.name}와(과) 계약 · ${tshort(L.from)}에 보상금 ${money(fc)}`,{tid,ref:p.id}); } else wire('FA',`${tname(tid)}, 미계약 FA ${p.name}와(과) 재계약`,{tid,ref:p.id}); delete p.faLeft; return fc; }
function freeWhy(p,tid=G.user){ if(!isFree(p))return '계약할 수 없는 선수입니다.'; if(tryHeld(p)&&!retOwnMin(p,tid))return `${p.name}은(는) 공개 트라이아웃 신청자라 ${dmd(G.tryout.close)}까지 트라이아웃(영입·계약 → 트라이아웃)으로만 계약할 수 있습니다.`; /* cafe 12-13: retOwn returnees keep this route (tryWhy sends them here) */ if((p.relT===tid&&G.day-(p.relD??-999)<365)||(p.relBan&&p.relBan[tid]>G.day&&!retOwnMin(p,tid)))return `방출한 구단은 1년 동안 ${p.name}과(와) 다시 계약할 수 없습니다.`;
  if(p.wv)return `${p.name}은(는) ${dmd(p.wv.end-1)}까지 웨이버 공시 중입니다. 영입·계약 → 웨이버·2차에서 양수를 신청하세요.`; if(!freeOpen())return '포스트시즌과 결산 전에는 국내 무적 선수를 새로 등록할 수 없습니다. 결산 후 다시 계약할 수 있습니다.';
  { const fw=freeFaWhy(p,tid,freeAsk(p,tid)); if(fw)return fw; }
  return domesticRosterWhy(tid)||domesticCapWhy(domesticCapCheck(p,tid,freeAsk(p,tid),'free'+p.id)); }
function signFree(id,tid){ if(tid==null&&userRole()!=='pro')return USER_ROLE_MSG; /* audit 12-13: the user's own signing; AI calls name the club */ tid=tid??G.user; const p=G.players[id], why=freeWhy(p,tid); if(why)return why;
  const sal=freeTerms(p,tid).sal, cc=domesticCapCheck(p,tid,sal,'free'+p.id); postCapMark(tid,p.id); freeFaSettle(p,tid); /* 상한 결재(13_roster capOwnerCheck) */ p.team=tid; p.sal=sal; p.yrs=1; p.joinY=undefined; delete p.tryK; delete p.tryRetY; delete p.retOwn; if(p.relBan){ delete p.relBan[tid]; if(!Object.keys(p.relBan).length)delete p.relBan; } const yrs=G.year-p.freeSince; delete p.freeSince; delete p.freeDay; p.mor=clamp((p.mor??55)+8,0,100); mvLog('무적 영입',p,null,tid,`연 ${money(sal)}`,sal);
  story(p,`${tname(tid)}와(과) 계약 (무적 선수, 연 ${money(sal)})`,'move');
  milLate(p,tid); /* 무적으로 해를 넘겨 새해 입대 검사를 피한 선수(검수 11-08) */
  if(cc)capOwnerOk(cc,`무적 선수 ${p.name} 영입`);
  if(tid===G.user)addLog(`무적 선수 ${p.name}(${posLabel(p)}, ${p.age}세)과(와) 연 ${money(sal)}에 계약했습니다.`); else if(ovr(p)>=50)wire('이적',`${tname(tid)}, 무적 선수 ${p.name} 영입`,{tid,ref:p.id});
  void yrs; return ''; }
/* 소속 없이 해를 넘겨 새해 입대 검사(milNewYear)를 피한 28세 이상 미필: 새 구단에 들어가면 2주 뒤 현역(무적 계약·웨이버 양수) */
function milLate(p,tid){ try{ milInit(p); milProofFix(p); if(milLateDue(p)){ enlist(p,'현역',G.day+14); if(tid===G.user)mail('운영팀',`${p.name} 현역 입대 예정 · ${dmd(G.day+14)}`,`${p.name}은(는) 입대 연기 한도(28세)를 넘긴 미필 선수라 합류 2주 뒤 현역으로 입대합니다.`,{kind:'병역',ref:p.id}); } }catch(e){} }
/* 새해: 2년 동안 계약하지 못한 선수, 38세 이상은 은퇴 */
function freeYear(){ let n=0; for(const p of freeList()){ if(G.year-p.freeSince>=FREE_YEARS||(p.age>=RET_VET_AGE&&(WORLD_BUILD||retireVetRule(p))&&(p.freeDay==null||G.day-p.freeDay>=FREE_VET_DAYS))||ovr(p)<26||faLeftFringeOut(p)){ /* 11-20 노장 방출(사용자): 37세 이상(RET_VET_AGE, 35~36세는 예전처럼 무적 2년)은 방출·FA 미계약 뒤 FREE_VET_DAYS(약 넉 달) 넘게 아무도 데려가지 않았으면 새해에 은퇴한다(예전 38세 일괄). 그보다 늦게 풀린 노장은 다음 시즌 무적 시장에서 한 번 더 기다린다. 우리·AI 출신 같음 */ if(tryRetDefer(p)){ p.tryRetY=G.year; continue; } /* QC 12-18 #5: an open-tryout participant retires at its close (tryClose) */ tryGone(p,'은퇴'); freeRetire(p); n++; } } try{ freeIndie(); }catch(e){} return n; }
function freeRetire(p){ story(p,p.faLeft?'미계약 FA로 지내다 은퇴':'무적 선수로 지내다 은퇴','move'); if(p.faLeft){ wire('FA',`미계약 FA ${p.name}(${p.age}세)이(가) 새 팀을 찾지 못하고 은퇴했습니다.`,{ref:p.id}); if(p.faLeft.from===ME()&&!G.unemp)note('FA',`우리 구단 출신 미계약 FA ${p.name}이(가) 계약하지 못하고 은퇴했습니다.`); } let rec=null; try{ rec=retireRecord(p); }catch(e){} try{ obFromPlayer(p,rec); }catch(e){} if(Array.isArray(G.retired))G.retired.push({name:p.name,team:null,age:p.age}); dropP(p.id); /* 정상 은퇴와 같이 통산 기록·명예의 전당 심사를 거친다 */ }
/* 구단주 11-27 FA 미아: 1군 언저리 기량으로 FA를 신청했다가 계약하지 못한 30세 이상 미계약 FA는 FREE_VET_DAYS(약 넉 달) 넘게 아무도 데려가지 않으면 새해에 은퇴한다(원소속 구단 늦은 재계약·다른 구단 영입 기회는 그 전까지 faLeftAi·signFree). 29세 이하는 다른 무적 선수처럼 2년 기다린다 */
function faLeftFringeOut(p){ const L=p.faLeft; return !!(L&&L.fr&&p.age>=30&&(p.freeDay==null||G.day-p.freeDay>=FREE_VET_DAYS)); }
/* 독립리그·입단 테스트 출신(카페 11-09e): KBO 구단은 방출 선수뿐 아니라 독립리그(경기도·스코어본 등)에서 뛰거나 입단 테스트를 보는 선수를 해마다 몇 명씩 데려간다.
   장기 플레이에서 방출이 은퇴로 바로 이어지는 고참이 늘면 무적 시장이 20명대로 마르므로, 새해마다 최소 FREE_MIN명이 되게 채우고 그보다 많아도 FREE_NEW명은 새로 나온다.
   나이 22~30세(지명받지 못했거나 방출된 뒤 독립리그에서 뛰는 연령대), 능력 38±5(28~52): 신인 보충(fillRoster 34 안팎)보다 조금 위, 리그 중간값(45 안팎)보다 아래라 대부분 백업 경쟁이고 가끔 1군 자원이 나온다.
   못 데려가면 다른 무적 선수처럼 2년 뒤 은퇴하므로 시장이 끝없이 늘지 않는다 */
const FREE_MIN=50, FREE_NEW=5, FREE_VET_DAYS=120;
function freeIndie(){ const k=Math.max(FREE_NEW,FREE_MIN-freeList().filter(p=>p.tryRetY==null).length); /* QC 12-18 #5: players retiring at the tryout close do not fill the market minimum */
  for(let i=0;i<k;i++){ const age=ri(22,30), b=clamp(N(38,5),28,52); const p=newPlayer({age,base:b,pot:b+ri(0,age<=25?10:4)}); p.freeSince=G.year; p.tryK='indie'; /* 연말 공개 트라이아웃에도 나온다(94_tryout) */ story(p,R()<.6?'독립리그에서 뛰며 프로 입단을 준비':'구단 입단 테스트 응시','move'); } }
/* owner 11-26: 미계약 FA on the 1st and 15th. Home club first (cheap re-sign when the player is worth it to them), then the club with the biggest surplus
   (faWorth - ask - half the compensation) with a roster spot and cap room. Same rules as a human GM's signFree. No RNG */
function faLeftAi(){ if(WORLD_BUILD||!freeOpen())return; withRng(rngHash('faLeftAi',G.year,G.day),faLeftAi0); } /* new path: any randomness inside signFree comes from a seeded stream, main R() untouched */
function faLeftAi0(){ const L=freeList().filter(p=>p.faLeft).sort((a,b)=>ovr(b)-ovr(a));
  for(const p of L){ const F=p.faLeft, home=team(F.from);
    if(home&&F.from!==ME()&&G.day-(F.d0??G.day)>=7){ try{ if((aiVal(home,p)>=1&&faWorth(home,p)>=freeAsk(p,F.from)||ovr(p)>=wvBar(F.from))&&!freeWhy(p,F.from)){ /* real KBO: the home club re-signs a still-useful 미계약 FA cheaply (owner 11-26) */ if(!signFree(p.id,F.from))continue; } }catch(e){} }
    let best=null; for(const t of G.teams){ if(t.id===ME()||t.id===F.from||freeWhy(p,t.id))continue; let w=0; try{ w=faWorth(t,p); }catch(e){ continue; } const s=w-freeAsk(p,t.id)-faLeftComp(p,t.id)/2; if(s>0&&(!best||s>best.s))best={t,s}; }
    if(best)signFree(p.id,best.t.id); } }
/* 매달 1일: 부상자가 많거나 자리가 빈 AI 구단은 쓸 만한 무적 선수를 데려간다 */
// A released prospect can be worth a roster place before he can beat a
// veteran. Use the same age limit and scouting error as the trade desk.
// A waiver inherits the existing contract, including a pending extension.
function aiReleasedValue(t,p,w){
  if(!p||p.team!=null||p.foreign||p.prospect||p.ys||p.faLeft||p.age>25||
     !t||!aiRecruitOn(t.id)||t.id===G.user&&!G.unemp||t.cash<0)return 0;
  const from=w?.from??p.relT;
  if(from==null||from===t.id||p.relBan?.[t.id]>G.day||planOf(t)==='tight'||
     !aiRecruitReady(p,G.day+projBack(),t.id))return 0;
  const current=ovr(p)+seenDelta(t,p), scout=potAI(p)+potSeenD(t,p);
  const rebuild=planOf(t)==='build'||planOf(t)==='next';
  const bar=(rebuild?51:53)+Math.max(0,p.age-22);
  if(!(scout>=bar&&scout-current>=6&&current>=(p.age<=22?32:36)))return 0;
  const c=w?.c, cost=c?Math.max(c.sal||0,c.extNext?.annual||0)+
    (c.capB?.a||0)+Math.round((c.extNext?.terms?.bonus||0)/Math.max(1,c.extNext?.years||1)):freeAsk(p,t.id);
  if(!(cost<=Math.max(MIN_SAL*3,capOf(sponSeason())*.012))||
     c&&(c.yrs>2||c.extNext?.years>2||c.ntc||c.pOut||c.postC))return 0;
  return scout-bar+Math.min(10,(current-30)*.35)+(25-p.age)*.65-cost/Math.max(50,MIN_SAL*2);
}

// Waiver priority is resolved by wvDaily. Revisit the unsigned pool weekly
// after that process. Leave room for the next draft and an injury replacement.
function aiReleasedWeek(){
  if(!aiWinOn()||!freeOpen())return 0;
  const pool=freeList().filter(p=>p.relT!=null&&p.age<=25&&!p.faLeft&&!p.foreign&&
    !p.ys&&!p.prospect&&G.day-(p.relD??p.freeDay??-1e6)<=365);
  if(!pool.length)return 0;
  const bids=[];
  for(const t of G.teams){
    if(!aiRecruitOn(t.id)||t.id===G.user&&!G.unemp||t.cash<0||
       t.aiYouth?.y===G.year&&(t.aiYouth.n>=2||t.aiYouth.d===G.day))continue;
    const picks=pool.map(p=>({t,p,value:aiReleasedValue(t,p)})).filter(x=>x.value>0);
    if(!picks.length)continue;
    // Preserve at least one open slot and any vacancies still needed for
    // imports. A highly rated prospect can use one of the other two places.
    const room=ROSTER_MAX-domesticRegN(t.id);
    if(room<=Math.max(1,fMaxYB(t.id)+1-fStayOf(t.id).length))continue;
    for(const pick of picks)if(room>3||pick.value>=(room===3?7:10))bids.push(pick);
  }
  // Do not give the lowest club ID first choice every week.
  const signed=new Set();
  for(const {t,p} of bids.sort((a,b)=>b.value-a.value||a.p.id-b.p.id||hn('released'+G.day,a.t.id)-hn('released'+G.day,b.t.id))){
    if(signed.has(t.id)||p.team!=null||freeWhy(p,t.id))continue;
    if(withRng(rngHash('released',G.day,t.id,p.id),()=>signFree(p.id,t.id)))continue;
    t.aiYouth={y:G.year,n:(t.aiYouth?.y===G.year?t.aiYouth.n:0)+1,d:G.day};
    signed.add(t.id);
  }
  return signed.size;
}

// Rate affordable help by the job the player could win, including an
// outstanding FA compensation bill. Monthly depth hires also need injuries,
// a short side of the roster, or the existing clear upgrade over the bench.
function aiFreeTargets(tid,board,list,depthNeed){
  const day=G.day+projBack(), year=dobj(day).y, targets=[], budget=capOf(sponSeason());
  for(const p of list){
    const o=ovr(p);
    if(depthNeed?!depthNeed(p):o<47)continue;
    if(!aiRecruitReady(p,day,tid,year)||(p.age>35&&retireVetRule(p)))continue;
    // milLate schedules these unsigned veterans for service in two weeks.
    if(p.age>=28){
      const copy={...p};
      milInit(copy);
      if(milFree(copy)&&!copy.mil?.app&&!milProofOf(copy))continue;
    }
    const fit=aiRecruitFit(board,p,seenDelta(team(tid),p));
    if(!depthNeed&&fit.gain<3)continue;
    const price=freeAsk(p,tid)+faLeftComp(p,tid);
    const value=Math.max(0,fit.wins)+(o-45)*.045-price/(budget*.055);
    if(value>0||depthNeed&&price<=budget*.01)targets.push({p,value});
  }
  return targets.sort((a,b)=>b.value-a.value||a.p.id-b.p.id).map(x=>x.p);
}
function freeAiMonthly(){ if(!freeOpen())return; const L=freeList().sort((a,b)=>ovr(b)-ovr(a)); if(!L.length)return; const signed=new Set();
  for(const t of G.teams){ if(t.id===ME())continue; const n=rosterN(t.id); if(n>=ROSTER_MAX-1)continue; const hurt=playersOf(t.id).filter(p=>p.injOut>14).length;
    if(n>=ROSTER_MAX-6&&hurt<3)continue; const own=domestic(t.id).map(ovr).sort((a,b)=>b-a); const bar=own[Math.min(own.length-1,35)]||35;
    const basic=p=>p.team==null&&ovr(p)>=bar&&(p.age<=35||!retireVetRule(p)); /* 저니맨(11-20 사용자, 고효준 사례: 방출된 노장도 쓸 만하면 여러 구단을 옮겨 다닌다): 36세 이상도 은퇴 기준에 안 걸리면 같은 기준(구단 상위 36명 수준·빈자리)으로 데려간다. 요구 연봉은 최저연봉 근처(freeAsk) */ const basic0=p=>p.team==null&&ovr(p)>=bar&&p.age<=35; if(L.some(basic0))R(); else if(!L.some(basic))continue; /* 예전 무작위(50%) 자리: 후보별로 다시 뽑지 않고 한 번만 소비한다. 주 난수는 예전 조건(35세 이하 후보가 있을 때)에만 써서 저니맨 허용(11-20)이 난수 흐름을 바꾸지 않게 */ if(!L.some(basic))continue;
    if(aiRecruitOn(t.id)){
      const D=domestic(t.id).filter(p=>!p.ys), injured=playersOf(t.id).filter(p=>p.injOut>14);
      const short=isP=>injured.filter(p=>p.isP===isP).length>=2||
        n<ROSTER_MAX-6&&D.filter(p=>p.isP===isP).length<D.length*.46;
      const arms=short(true), bats=short(false);
      const targets=aiFreeTargets(t.id,aiRecruitBoard(t.id),L.filter(basic),p=>(p.isP?arms:bats)||ovr(p)>=bar+4);
      const c=targets.find(p=>!freeWhy(p,t.id));
      if(c&&!signFree(c.id,t.id))signed.add(t.id);
      continue;
    }
    const c=L.find(p=>basic(p)&&!freeWhy(p,t.id)); if(!c)continue;
    /* AI 판단 점검 #14: 그 자리(투수/야수)가 실제로 비었을 때만 데려온다. 같은 쪽 부상자가 둘 이상이거나, 정원 여유가 많고 같은 쪽 국내 선수가 46%에 못 미치거나, 확실히 나은 선수(기준선 +4)일 때 */
    const side=playersOf(t.id).filter(p=>p.isP===c.isP), hs=side.filter(p=>p.injOut>14).length, D=domestic(t.id).filter(p=>!p.ys), thin=D.filter(p=>p.isP===c.isP).length<D.length*.46;
    if(hs>=2||(n<ROSTER_MAX-6&&thin)||ovr(c)>=bar+4){if(!signFree(c.id,t.id))signed.add(t.id);} }
  if(!WORLD_BUILD)for(const t of G.teams)if(!signed.has(t.id))aiFreeUpgrade(t.id);
}
/* A nearly full roster still scouts clear first-team upgrades. This pass has its
   own stream; the legacy monthly participation draws above remain unchanged. */
function aiFreeUpgrade(tid,maxN=1){
  if(WORLD_BUILD||tid===ME()||!freeOpen())return 0; const t=team(tid); if(!t||(t.cash||0)<-3000)return 0;
  return withRng(rngHash('free-upgrade-1124',tid,G.day),()=>{let count=0;
    for(let i=0;i<maxN;i++){
      const board=aiRecruitOn(tid)?aiRecruitBoard(tid):null;
      const fits=p=>{ const own=domestic(tid).filter(q=>!q.ys&&q.isP===p.isP&&(!p.isP?q.pos===p.pos:isSP(q)===isSP(p))).map(ovr).sort((a,b)=>b-a);
        const slot=p.isP?(isSP(p)?Math.min(4,Math.max(0,own.length-1)):Math.min(3,Math.max(0,own.length-1))):0;
        return ovr(p)>=52&&ovr(p)>=(own[slot]||35)+4; };
      const L=board?aiFreeTargets(tid,board,freeList()):freeList().filter(p=>fits(p)&&(p.age<=35||!retireVetRule(p))).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id);
      if(!L.length)break;
      const nextFull=board&&rosterProj(tid)>=ROSTER_MAX;
      const full=nextFull||rosterN(tid)>=ROSTER_MAX;
      const guard=board&&full?aiRosterGuard(tid,board):null;
      const floor=board&&full?emgFloor(tid):null;
      const D=full?depth(tid):null;
      const core=D&&new Set([...D.start,...D.sp,...D.pen.slice(0,5)].map(p=>p.id));
      let chosen=null,cut=null;
      for(const p of L){
        let q=null;
        if(full){
          const price=freeAsk(p,board?tid:undefined);
          q=domestic(tid).filter(q=>!core.has(q.id)&&!guard?.has(q.id)&&!floor?.held(q)&&
            !q.ys&&!q.faC&&!q.ext&&!q.extNext&&!q.hold&&!isAway(q)&&!isRookie(q)&&
            q.age>=25&&q.pot<ovr(p)&&q.sal<=price&&!sdLock(q)&&!legHold(q)&&(!nextFull||!milOn(q,rosterOpenDay())))
            .sort((a,b)=>relKeep(a)-relKeep(b)||a.id-b.id)[0];
          if(!q)continue;
        }
        let why; if(q){const old=q.team;try{q.team=null;worldReset();why=freeWhy(p,tid);}finally{q.team=old;worldReset();}}else why=freeWhy(p,tid);
        if(why)continue;const cost=q?relCost(q).tot:0;if(cost>Math.max(0,(t.cash||0)-1000))continue;chosen=p;cut=q;break;
      }
      if(!chosen)break;
      const undo=cut?settlementUndo():null;
      try{if(cut){const cost=relCost(cut).tot;if(cost)ledger(tid,'rel',cost);toFree(cut,`${tname(tid)}에서 전력 보강을 위해 방출`,cost);worldReset();}
        if(signFree(chosen.id,tid)){if(undo){undo();worldReset();}break;}count++;worldReset();
      }catch(e){if(undo){undo();worldReset();}throw e;}
    }return count;
  });
}
/* 삭제 뒤에만 주장 이탈을 확정한다. 읽기 함수에서는 사기·선출을 바꾸지 않는다. */
const _captainDropP=dropP;dropP=function(id){const tid=G.players[id]?.team,r=_captainDropP(id);try{captainReconcile(tid);}catch(e){}return r;};
