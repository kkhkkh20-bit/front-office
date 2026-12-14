/* 잠재력 표시: 숫자 대신 스카우트 등급 말 + 말풍선에 근거와 변수 */
// In roster comparison mode the entire rating cell selects the player.
// Keep the description on hover without opening the tap hint over the row.
function potChip(rp,p,picking=false){ if(!rp||rp.ofp==null)return '<span class="ptier q" title="담당 스카우트가 없어 잠재력을 판단할 수 없습니다">판단 불가</span>'; const T=potTierP(rp,p);
  return `<span class="ptier t${T.n}" ${picking?'title':'data-tip'}="${esc((p?potLine(p,rp):T.l)+'\n\n'+POT_HELP)}">${potStars(T.st)}</span>`; }

/* 잠재력 추정 범위(카페 12-06): 스카우트 리포트(rp.ofp·rp.sd)와 감독 의견(mgrView fut·sd)이 이미 계산한 값을 숫자 범위로만 보인다. 진짜 잠재력(p.pot)은 읽지 않는다. 표시 전용: G를 쓰지 않는다.
   범위는 내부 20~80 척도에서 값±오차를 잡고(현재 능력 아래로는 내리지 않음) 화면 척도(dv)로 바꾼다. 등급 말은 같은 범위의 양 끝에서 뽑아 범위와 어긋나지 않게 한다 */
/* 표시용 오차 바닥(코치와 같은 ±3.5): 감독 추정은 엔진 판단(미는 선수 등)에도 쓰이므로 값은 그대로 두고 화면에서만 넓힌다. 어릴수록 더 넓다 */
function potSdShow(sd,age,observed=false){
  // Keep the age cushion. A second read reduces the display floor too, so
  // a strong eye still benefits without ever exposing an exact potential.
  return Math.max(observed?2.5:3.5,sd||0)+(age<=21?2:age<=23?1.2:age<=25?.5:0);
}
function potRangeI(mid,sd,cur){ if(mid==null||!isFinite(mid)||sd==null||!isFinite(sd)||sd>=90)return null; let lo=Math.max(20,mid-sd),hi=Math.min(80,mid+sd); if(cur!=null&&isFinite(cur)){ lo=Math.max(lo,cur); hi=Math.max(hi,cur); } /* cafe 12-07 (리아네트): a coach whose read is below the player's confirmed ability showed 40~45 for a 46; potential is a ceiling, so the range never goes under the current ability (a read at or under it shows the current value: little growth left) */ return {lo,hi,mid,sd}; }
function potRangeShow(R,exact){ const a=dv(R.lo),b=dv(R.hi); return {lo:Math.min(a,b),hi:Math.max(a,b),e:dvSd(R.mid,R.sd),mid:dvG(R.mid,false)}; }
function potEstText(S){ return S.lo>=S.hi?String(S.lo):S.lo+'~'+S.hi; }
/* 스카우트 말(장래 역할): 범위 양 끝의 역할. 끝이 같으면 하나만, 다르면 '낮은 끝~높은 끝' */
function potRoleRange(R,p){ const a=roleOf(R.lo,p),b=roleOf(R.hi,p); return a===b?a:a+'~'+b; }
function potTierRange(R,cur){ const a=potTier(R.lo,cur),b=potTier(R.hi,cur); if(!a||!b)return ''; return a.s===b.s?a.s:a.s+'~'+b.s; }
/* 우리 선수: 담당 코치(주)와 감독, 영입 전 스카우트 평가는 있을 때만. 다른 구단 선수는 스카우트만. 외국인(올해 기량만 평가)·아마추어·창단 후보는 제외 */
function potEsts(p,rp){ try{ if(!p||!rp||p.prospect||p.fdPool||p.foreign||rp.ofp==null||rp.cur==null)return null; const own=p.team===G.user&&!G.unemp, L=[];
    const mk=(k,fut,sd,cur,src,full,role)=>{ const R=potRangeI(fut,sd,cur); return R?{k,R,S:potRangeShow(R),src,full,role:role(R)}:null; };
    if(own){ const cur=Math.round(ovr(p)), cv=typeof coachPotView==='function'?coachPotView(p):null; /* 우리 선수: 매일 보는 코치진이 주, 감독이 보조 */
      if(cv){ const x=mk('co',cv.fut,cv.sd,cur,cv.coach.name+' '+cv.role,cv.coach.name+' '+cv.role+' · 평가 '+cv.q+' · 함께한 '+cv.n+'시즌',R=>potTierRange(R,cur)); if(x)L.push(x); }
      const watch=typeof mgrOffice!=='undefined'&&mgrOffice.report(p,G.user);
      const v=watch?.read||(typeof mgrView==='function'?mgrView(p):null),m=G.mgr&&G.mgr[G.user];
      if(v&&!v.mute&&m){ const title=m.name+' 감독'+(watch?' · 집중 관찰':'');
        const x=mk('mg',v.fut,potSdShow(v.sd,watch?v.age:p.age,!!watch),cur,title,title+' · 안목 '+dv(v.eye)+(watch?' · '+dmd(watch.d)+' 보고':''),R=>potTierRange(R,cur)); if(x)L.push(x); }
      if(rp.draftEstimate||!L.length){ const x=mk('sc',rp.ofp,rp.sd,rp.cur,rp.draftEstimate?'영입 전 스카우트 평가':(rp.sc&&rp.sc.name?rp.sc.name+' 스카우트':String(rp.who||'스카우트').split(' · ')[0]),String(rp.who||''),R=>potRoleRange(R,p)); if(x)L.push(x); } }
    else { const x=mk('sc',rp.ofp,rp.sd,rp.cur,rp.sc&&rp.sc.name?rp.sc.name+' 스카우트':String(rp.who||'스카우트').split(' · ')[0],String(rp.who||''),R=>potRoleRange(R,p)); if(x)L.push(x); }
    if(!L.length)return null; const mn=Math.min(...L.map(x=>x.S.e)), low=L.filter(x=>x.S.e===mn), best=L.length>1&&low.length===1?low[0]:null; let hint='';
    for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){ const A=L[a].S,B=L[b].S, ov=Math.min(A.hi,B.hi)-Math.max(A.lo,B.lo), w=Math.min(A.hi-A.lo,B.hi-B.lo); if(ov<w*.3)hint='두 추정이 거의 겹치지 않습니다. 관찰을 더 하면 좁혀집니다.'; }
    return {L,best,hint,head:(best||L[0])}; }catch(e){ return null; } }
/* 잠재력 칸에 붙이는 한 줄: 가장 정확한 쪽의 범위 */
function potEstShort(p,rp){ const E=potEsts(p,rp); return E?`추정 ${potEstText(E.head.S)}`:''; }
/* 스카우트 장래 역할 말: 범위가 있으면 범위에서 뽑고, 없으면 기존 값 */
function potRoleTxt(p,rp){ const R=rp&&p&&!p.foreign&&!p.prospect&&!p.fdPool?potRangeI(rp.ofp,rp.sd,rp.cur):null; return R?potRoleRange(R,p):(rp&&rp.role)||''; }
/* 스태프 의견의 스카우트 줄('장래 ○○.')도 같은 범위에서 뽑은 말로 바꾼다 */
function staffNotesR(p){ const L=staffNotes(p); try{ const rp=scoutReport(p); if(rp&&rp.role&&!p.foreign){ const t=potRoleTxt(p,rp); if(t&&t!==rp.role)for(const x of L)if(x.w==='스카우트'&&x.t&&x.t.indexOf('장래 '+rp.role+'.')===0)x.t='장래 '+t+'.'+x.t.slice(('장래 '+rp.role+'.').length); } }catch(e){} return L; }
function potEstBox(p,rp){ const E=potEsts(p,rp); if(!E)return '';
  const one=E.L.length===1, row=x=>`<div class="potx-r${E.best===x?' best':''}" title="${esc(x.full)}"><span class="potx-s">${esc(x.src)}</span>${one?'':`<b class="num">${potEstText(x.S)}</b><i>오차 ±${x.S.e}</i>`}<em>${esc(x.role)}</em>${E.best===x?'<u>더 정확함</u>':''}</div>`;
  return `<div class="potx" title="${esc('범위는 평가자의 추정이며 실제 값은 이 안에 없을 수도 있습니다.'+(E.L.length>1?' 오차가 작은 쪽이 더 믿을 만합니다.':''))}"><div class="potx-h"><b>잠재력 추정</b><span class="num">${potEstText(E.head.S)}</span><i>오차 ±${E.head.S.e}</i></div>${E.L.map(row).join('')}${E.hint?`<p class="small muted potx-hint">${E.hint}</p>`:''}<p class="small muted potx-note">잠재력은 도달 가능한 상한 추정입니다. 실제로 얼마나 클지는 성실성·기회·부상에 달려 있습니다.</p></div>`; }

/* 우리가 지명한 선수(지명 직후, 합류 전 포함)의 리포트 표시: 값은 기존 규칙(scoutReport의 지명 당시 평가 유지) 그대로 두고,
   화면 문구만 우리 기존 선수와 같은 꼴로(구단주 11-19: "평가가 어떻다느니 이런 건 왜 나와? 이제 실전인데"). 아마추어 스카우트의 '지명 당시 평가(현재 관찰과 구분)'·'지명 당시에는 … 기대' 문장을 내지 않는다 */
function rpOwnView(p,rp){ if(!rp||!p||!G||p.team!==G.user||p.prospect||!rp.draftEstimate)return rp; let sc=null; try{ sc=bestScout(); }catch(e){} return Object.assign({},rp,{who:`전력분석팀·${sc?`${sc.name} 스카우트`:'코치진'} 합동 · 우리 팀에서 관찰 시작`,notes:(rp.notes||[]).filter(n=>!/지명 당시|과거 지명 평가/.test(n))}); }
/* 이름 옆 잠재력 칩(계약·연봉 협상·무적 선수 목록, 카페 피드백 11-08) */
/* Story lines a club may read (cafe 11-27 고양스톰: another club's late bloomer showed '늦게 터진 재능: 잠재력이 크게 올랐다' in 경력·수상/최근 이력,
   i.e. true potential beyond our scouting). Potential notes stay with the player's own club; records, moves and awards are public. Display only. */
function storyPub(p){ const S=(p&&p.story)||[]; return p&&p.team===G.user&&!G.unemp?S.slice():S.filter(s=>!/잠재력/.test(String(s.t||''))); }
function potChipP(p){ try{ return ' '+potChip(rpOwnView(p,scoutReport(p)),p); }catch(e){ return ''; } }

/* 별 그림: 회색 별 5개 위에 금색 별을 비율만큼 덮는다(반 칸) */
function potStars(st){ if(st==null)return ''; return `<span class="pst" aria-label="별 ${st}개"><i class="pst-fill" aria-hidden="true" style="width:${st*20}%">★★★★★</i>☆☆☆☆☆</span>`; } /* cafe 12-08 (자동로그인): empty stars are outlined so a phone that recolors text (dark/high-contrast modes) still shows how many are filled */
/* 현재와 잠재력은 같은 내부 등급표로 비교한다. 화면 환산점수를 다시 별로 바꾸지 않는다. */
function currentAbilityStars(rp){ const known=rp&&typeof rp.cur==='number'&&isFinite(rp.cur),label=scoutSaved(rp)?'이적 당시 능력':rp&&rp.exact?'현재 능력':'현재 능력 · 스카우트 추정'; return `<span class="current-rating-stars" data-tip="${esc(label+'\n\n'+POT_HELP)}" aria-label="${esc(label)}">${known?potStars(potStarN(rp.cur)):'?'}</span>`; }

/* 1년 전 대비 종합 능력 증감(카페 11-18: 지난 시즌 대비 증감을 다시 보고 싶다). 우리 선수만, 매달 남기는 능력치 기록(rmBase '1y')과 비교.
   1년 치 기록이 없으면 가장 오래된 기록과 비교하고, 말풍선에 기준 날짜를 적는다 */
function yrDelta(p){ if(!p||p.team!==G.user||p.prospect||!p.r)return null; const b=typeof rmBase==='function'?rmBase(p,'1y'):null; if(!b||b.d>=G.day)return null; const o=dv(ovr({isP:p.isP,r:b.r})), n=dv(ovr(p)); return {x:n-o,o,n,from:b.d}; }
function yrDTag(p,cls){ const D=yrDelta(p); if(!D||!D.x)return ''; const up=D.x>0; return `<i class="ovd pf-dl ${up?'up':'dn'}${cls?' '+cls:''}" title="${esc(`${dsh(D.from)} 대비 종합 ${D.o} → 지금 ${D.n}`)}" aria-label="${esc(`${dsh(D.from)} 대비 ${up?'상승':'하락'} ${Math.abs(D.x)}`)}">${up?'+':'−'}${Math.abs(D.x)}</i>`; }

/* 목록 줄의 능력 칸(카페 11-19): 색 꼬리표 · 컨디션 · 1년 전 대비 증감을 저마다 폭이 정해진 자리에 놓는다. 증감·컨디션이 없는 줄도 자리는 남아 꼬리표가 한 줄로 선다.
   선수 명단 '현재' 열 · 엔트리 관리 · 트라이아웃이 같이 쓴다. solo는 컨디션·증감이 있을 수 없는 목록(계약 전 선수)용: 꼬리표 자리만 */
function abilSlots(tag,cond,delta,solo){ return `<span class="abc${solo?' abc-solo':''}"><span class="abc-t">${tag}</span>${solo?'':`<span class="abc-c">${cond||''}</span><span class="abc-d">${delta||''}</span>`}</span>`; }
function abilCell(p,rp,showCondition=true){ rp=rp||scoutReport(p); return abilSlots(rchipG(rp.cur,rp.exact),showCondition?condChip(p):'',yrDTag(p)); }
/* 꼬리표 + 잠재력 별(이름 옆에 붙이는 묶음) */
function abilPot(p,rp){ rp=rp||scoutReport(p); return `<span class="abp">${abilCell(p,rp)}${potChip(rp,p)}</span>`; }

function prospectReviewView(p,card=false){
  const rows=G.unemp||p.foreign?[]:(p.prospectReviews||[]).filter(row=>row.tid===G.user).slice(-5).reverse();
  if(!rows.length)return '';
  return `<details class="pf-prospect-review${card?' card':''}"><summary>잠재력 평가 이력</summary>${rows.map(r=>`<div class="pf-prospect-row"><span>${esc(r.y)}년 · ${esc(r.age)}세</span><b>${esc(potEstText(potRangeShow(potRangeI(r.ofp,r.sd,r.cur))))} · 오차 ±${esc(r.sd)}</b></div>`).join('')}</details>`;
}
