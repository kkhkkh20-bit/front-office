/* ===== 선수 1:1 비교(owner 11-30, FM 비교 화면·참고 게임의 1:1 정밀 비교) =====
   비교에 두 명을 담으면 나란히 표 대신 1:1 화면: 두 선수 머리 카드(구단색), 항목별 우위 판정, 능력 막대(좌우 대칭), 레이더, 같은 시즌·통산 기록, 연봉·계약.
   능력은 선수 화면 스카우트 리포트와 같은 값만 쓴다(다른 구단 선수는 우리 스카우트가 아는 만큼). 한 명만 담으면 비슷한 선수를 추천해 바로 고른다. 3명은 기존 표. */
const PC2_A='#75c9f3', PC2_B='#f5bd65';
const PC2_TB=[['con','컨택'],['pow','파워'],['eye','선구'],['spd','주력'],['def','수비']], PC2_TP=[['stf','구위'],['ctl','제구'],['sta','체력']];
// Compare the grades each side can see. Exact grades must not be snapped
// to the five-point estimate scale and ties on screen must remain ties.
function pc2Tool(p,rp,k){ const v=rTool(rp,k,p); return v==null?null:dvG(v,rp.exact); }
function pc2Current(p,rp){ const cv=curView(p,rp); return cv.v==null||hideOvr(p)&&!cv.est?null:dvG(cv.v,cv.ex); }
function pc2Career(p){ const Z={g:0,pa:0,ab:0,h:0,d:0,tr:0,hr:0,sb:0,bb:0,so:0,outs:0,er:0,w:0,sv:0,hbp:0,sf:0}; let n=0; for(const h of p.hist||[]){ if(h.src==='import'||h.lvl&&h.lvl!=='1군')continue; n++; for(const k in Z)Z[k]+=+h[k]||0; } return n?Z:null; }
/* 비슷한 선수(같은 투타·비슷한 포지션, 현재 능력 차이가 작은 순): 빠른 비교 추천 */
function pc2Sugg(a,n=6){ const ra=scoutReport(a), ca=pc2Current(a,ra);
  if(ca==null)return [];
  const grp=(p,r)=>p.isP?scoutPitchSlot(p,r):['C'].includes(p.pos)?'C':['1B','3B','DH'].includes(p.pos)?'CI':['2B','SS'].includes(p.pos)?'MI':'OF';
  const target=grp(a,ra); if(!target)return [];
  return Object.values(G.players).filter(p=>p.id!==a.id&&p.team!=null&&!p.ys&&!p.prospect&&!p.retired&&p.isP===a.isP).map(p=>{ const r=scoutReport(p); const c=pc2Current(p,r); return c!=null&&grp(p,r)===target?{p,c}:null; }).filter(Boolean).sort((x,y)=>(x.p.team===a.team)-(y.p.team===a.team)||Math.abs(x.c-ca)-Math.abs(y.c-ca)||x.p.id-y.p.id).slice(0,n); } /* 다른 구단 선수 먼저, 모자라면 같은 팀 */
function pc2Card(p,rp,side){
  const cv=curView(p,rp), col=side==='A'?PC2_A:PC2_B;
  const club=p.team!=null?badge(p.team,16)+' '+esc(tshort(p.team)):'무소속';
  const score=hideOvr(p)&&!cv.est?'?':rchipG(cv.v,cv.ex);
  return `<section class="pc2-card" style="--pc:${col}" aria-label="선수 ${side} ${esc(p.name)}">
    <div class="pc2-face">${avImg(p,true)}</div>
    <div class="pc2-id"><div class="pc2-top"><span class="pc2-tag">${side}</span><button class="tc-i pc2-x" data-a="pcmpTg" data-v="${p.id}" aria-label="${esc(p.name)} 비교에서 빼기" title="비교에서 빼기">빼기</button></div>
      <button class="lnk pc2-name" data-a="player" data-v="${p.id}">${esc(p.name)}</button>
      <div class="pc2-bio"><span>${club}</span><span>${esc(posLabel(p))} · ${p.age}세${p.foreign?' · 외국인':''}</span></div>
      <div class="pc2-ov"><div><span>${scoutSaved(rp)?'당시':'현재'}</span>${score}${cv.est?` <span>${cv.lo}~${cv.hi}</span>`:''}</div><div><span>잠재</span>${potChip(rp,p)}</div></div>
      <div class="pc2-contract">${money(p.sal||0)} · ${esc(ctText(p))}</div>
      <div class="pc2-confidence">${scoutSaved(rp)?'이적 당시 · ':''}평가 확신도 ${esc(rp.conf||'-')}</div>
    </div></section>`;
}
/* card QC 12-17: the winner is judged at the shown precision (.300 vs .300 is a tie even if 30/100 and 300/1001 differ) */
function pc2Bar(l,a,b,o={}){ const fa=o.fmt||(v=>v==null?'-':String(v)), lo=o.low, has=a!=null&&b!=null, win=!has||a===b||fa(a)===fa(b)?0:(lo?a<b:a>b)?1:2, mx=o.max??Math.max(1,Math.abs(a||0),Math.abs(b||0)), w=v=>v==null?0:Math.max(2,Math.min(100,Math.abs(v)/mx*100));
  return {win,html:`<div class="pc2-r"><span class="pc2-v a${win===1?' w':''}">${fa(a)}</span>${o.bar?`<span class="pc2-b a"><i style="width:${w(a)}%"></i></span>`:'<span></span>'}<span class="pc2-l">${l}</span>${o.bar?`<span class="pc2-b b"><i style="width:${w(b)}%"></i></span>`:'<span></span>'}<span class="pc2-v b${win===2?' w':''}">${fa(b)}</span></div>`}; }
function pc2Radar(axes){ if(axes.length<3)return ''; const N=axes.length, R=88, cx=120, cy=112;
  const unit=dv20()?v=>(v-20)/60:v=>v/100;
  const pt=(i,f)=>{ const t=-Math.PI/2+i*2*Math.PI/N, r=R*f; return [cx+r*Math.cos(t),cy+r*Math.sin(t)]; };
  const ring=f=>axes.map((_,i)=>pt(i,f).join(',')).join(' '), poly=(k,c)=>axes.some(x=>x[k]==null)?'':`<polygon points="${axes.map((x,i)=>pt(i,unit(x[k])).join(',')).join(' ')}" fill="${c}22" stroke="${c}" stroke-width="2"/>`;
  return `<svg class="pc2-radar" viewBox="0 0 240 230" role="img" aria-label="능력 레이더">${[.25,.5,.75,1].map(f=>`<polygon points="${ring(f)}" fill="none" stroke="#ffffff1a"/>`).join('')}${axes.map((x,i)=>{ const [ex,ey]=pt(i,1), [lx,ly]=pt(i,1); return `<line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" stroke="#ffffff14"/><text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" font-size="12" fill="currentColor">${x.l}</text>`; }).join('')}${poly('a',PC2_A)}${poly('b',PC2_B)}</svg>`; }
/* cafe 12-16: an 이도류 (twIs) is compared on the side he shares with the other player: batting against a batter, pitching against a pitcher,
   both sides when both are 이도류. pc2Side gives that side's view (main side: the player and our report; other side: twScout's flat copy, report null when unseen). Reads only */
function pc2Sides(a,b){ const bat=p=>!p.isP||twIs(p), pit=p=>!!p.isP||twIs(p); return [...(bat(a)&&bat(b)?['B']:[]),...(pit(a)&&pit(b)?['P']:[])]; }
function pc2Side(p,isP){ if(!!p.isP===isP)return {p,rp:scoutReport(p)}; const v=twScout(p); return v?{p:v.f,rp:v.rp}:{p:twFlat(p),rp:null}; }
function pc2Plan(a,b){ return pc2Sides(a,b).map(s=>{ const isP=s==='P'; return {s,isP,keys:isP?PC2_TP:PC2_TB,A:pc2Side(a,isP),B:pc2Side(b,isP)}; }); }
function pcmp2View(a,b){ const y=UI.pcSea==='prev'?statY()-1:statY(), ra=scoutReport(a), rb=scoutReport(b), plan=pc2Plan(a,b), tw=twIs(a)||twIs(b); const W=[0,0,0];
  const add=r=>{ W[r.win]++; return r.html; };
  const grade={bar:true,max:dv20()?80:100,fmt:v=>v??'?'}, future=r=>r.ofp==null?null:dvG(r.ofp);
  const top=[add(pc2Bar(scoutSaved(ra)||scoutSaved(rb)?'평가 능력':'현재 능력',pc2Current(a,ra),pc2Current(b,rb),grade)),add(pc2Bar('잠재력(추정)',future(ra),future(rb),grade)),
    add(pc2Bar('나이(어릴수록 유리)',a.age,b.age,{low:true,fmt:v=>v+'세'})),add(pc2Bar('연봉(낮을수록 가성비)',a.sal||0,b.sal||0,{low:true,fmt:v=>money(v)}))];
  const lv=UI.pcLvl==='퓨처스'?'퓨처스':'1군'; /* codex 12-04 #57: 2명 비교도 3명 비교와 같은 군 선택을 쓴다 */ const ipF=v=>v==null?'-':ipStr(v); /* #58: 이닝은 아웃 수로 비교하고 5.1·5.2처럼 표시 */
  const opt=(k,v,l,cur)=>`<button data-a="pcOpt" data-v="${k}:${v}" class="${cur?'on':''}">${l}</button>`;
  const secs=plan.map((x,i)=>{ const pa=x.A.p, pb=x.B.p, T=(S,k)=>S.rp?pc2Tool(S.p,S.rp,k):null, nm=tw?(x.isP?' · 투구':' · 타격'):'';
    const tools=x.keys.map(([k,l])=>add(pc2Bar(l,T(x.A,k),T(x.B,k),grade)));
    if(x.isP)tools.push(add(pc2Bar('구속',x.A.rp?reportVelocity(pa,x.A.rp)?.avg:null,x.B.rp?reportVelocity(pb,x.B.rp)?.avg:null,{fmt:v=>v==null?'?':v+'km'})));
    const radar=pc2Radar(x.keys.map(([k,l])=>({l,a:T(x.A,k),b:T(x.B,k)})));
    const H=p=>seasonTotal(p,y,lv), ha=H(pa), hb=H(pb), sRows=[];
    if(!x.isP){ const r=h=>h?bRate(h):null, A=r(ha), B=r(hb), f3=v=>v==null?'-':fmt3(v); sRows.push(add(pc2Bar('타석',ha?ha.pa:null,hb?hb.pa:null)),add(pc2Bar('타율',A&&A.avg,B&&B.avg,{fmt:f3})),add(pc2Bar('출루율',A&&A.obp,B&&B.obp,{fmt:f3})),add(pc2Bar('장타율',A&&A.slg,B&&B.slg,{fmt:f3})),add(pc2Bar('홈런',ha?ha.hr:null,hb?hb.hr:null)),add(pc2Bar('도루',ha?ha.sb:null,hb?hb.sb:null)),add(pc2Bar('WAR',ha?+wOf(ha,pa).toFixed(1):null,hb?+wOf(hb,pb).toFixed(1):null))); }
    else { const r=h=>h&&h.outs?pRate(h):null, A=r(ha), B=r(hb), f2=v=>v==null?'-':v.toFixed(2); sRows.push(add(pc2Bar('이닝',ha?ha.outs:null,hb?hb.outs:null,{fmt:ipF})),add(pc2Bar('평균자책',A&&A.era,B&&B.era,{low:true,fmt:f2})),add(pc2Bar('WHIP',A&&A.whip,B&&B.whip,{low:true,fmt:f2})),add(pc2Bar('9이닝 삼진',A&&A.k9,B&&B.k9,{fmt:v=>v==null?'-':v.toFixed(1)})),add(pc2Bar('9이닝 볼넷',A&&A.bb9,B&&B.bb9,{low:true,fmt:v=>v==null?'-':v.toFixed(1)})),add(pc2Bar('WAR',ha?+wOf(ha,pa).toFixed(1):null,hb?+wOf(hb,pb).toFixed(1):null))); }
    const Ca=pc2Career(pa), Cb=pc2Career(pb), cRows=[pc2Bar('통산 경기',Ca&&Ca.g,Cb&&Cb.g).html];
    if(x.isP)cRows.push(pc2Bar('통산 이닝',Ca?Ca.outs:null,Cb?Cb.outs:null,{fmt:ipF}).html,pc2Bar('통산 평균자책',Ca&&Ca.outs?+(Ca.er*27/Ca.outs).toFixed(2):null,Cb&&Cb.outs?+(Cb.er*27/Cb.outs).toFixed(2):null,{low:true}).html,pc2Bar('통산 승',Ca&&Ca.w,Cb&&Cb.w).html,pc2Bar('통산 세이브',Ca&&Ca.sv,Cb&&Cb.sv).html);
    else cRows.push(pc2Bar('통산 안타',Ca&&Ca.h,Cb&&Cb.h).html,pc2Bar('통산 홈런',Ca&&Ca.hr,Cb&&Cb.hr).html,pc2Bar('통산 타율',Ca&&Ca.ab?+(Ca.h/Ca.ab).toFixed(3):null,Cb&&Cb.ab?+(Cb.h/Cb.ab).toFixed(3):null,{fmt:v=>v==null?'-':fmt3(v)}).html,pc2Bar('통산 도루',Ca&&Ca.sb,Cb&&Cb.sb).html);
    const ctl=i?'':`<div class="seg sm">${opt('sea','cur',`${statY()}`,UI.pcSea!=='prev')}${opt('sea','prev',`${statY()-1}`,UI.pcSea==='prev')}</div><div class="seg sm">${opt('lvl','1군','1군',lv==='1군')}${opt('lvl','퓨처스','2군',lv==='퓨처스')}</div>`;
    return `<section class="card pc2-sec"><h3>세부 능력${nm}(스카우트 평가)</h3><div class="pc2-tools">${radar}<div>${tools.join('')}</div></div>${i===plan.length-1?'<p class="small muted">다른 구단 선수는 우리 스카우트가 본 만큼만 보입니다(?는 아직 모름).</p>':''}</section>
    <div class="pc2-two"><section class="card pc2-sec"><div class="row between"><h3>${y} ${lv} 성적${nm}</h3>${ctl}</div>${i?'':'<p class="small muted keep">같은 시즌·같은 군 기록을 비교합니다.</p>'}${sRows.join('')||'<p class="small muted">기록 없음</p>'}</section><section class="card pc2-sec"><h3>통산(1군)${nm}</h3>${cRows.join('')||'<p class="small muted">기록 없음</p>'}</section></div>`; });
  const sug=pc2Sugg(a).filter(x=>x.p.id!==b.id);
  const picker=sug.length?`<select data-list-action="pcmpB" aria-label="선수 B를 비슷한 선수로 변경"><option value="" disabled selected>비슷한 선수</option>${sug.map(x=>`<option value="${x.p.id}">${esc(x.p.name)} · ${x.p.team!=null?esc(tshort(x.p.team))+' · ':''}${x.c}</option>`).join('')}</select>`:'';
  return `<div class="pc2 pc2-pair" style="--pa:${PC2_A};--pb:${PC2_B}">
    <div class="pc2-head">${pc2Card(a,ra,'A')}${pc2Card(b,rb,'B')}</div>
    <div class="pc2-actions"><button class="btn pc2-sw" data-a="pcmpSwap" title="양쪽 선수 위치를 바꿉니다">${navIco('trade')}좌우 교체</button>${picker}</div>
    <div class="pc2-verdict"><span style="color:var(--pa)">A 우위 ${W[1]}</span><span>동률·미상 ${W[0]}</span><span style="color:var(--pb)">B 우위 ${W[2]}</span></div>
    <section class="card pc2-sec"><h3>종합 · 가치 · 계약</h3>${top.join('')}</section>
    ${secs.length?secs.join(''):'<p class="note small">투수와 타자는 세부 능력·기록을 나란히 비교하지 않습니다.</p>'}
  </div>`; }
/* 한 명만 담았을 때: 비슷한 선수를 골라 바로 1:1 */
function pcmp1View(a){ const sug=pc2Sugg(a,8); return `<div class="pc2"><div class="pc2-head">${pc2Card(a,scoutReport(a),'A')}</div><p class="small keep">${sug.length?"선수 B를 고르세요. 다른 선수 화면 위쪽 '비교에 담기'로도 담을 수 있습니다.":"비슷한 선수를 추천할 평가 자료가 부족합니다. 다른 선수 화면 위쪽 '비교에 담기'를 눌러 직접 고르세요."}</p><div class="pc2-sug">${sug.map(x=>`<button class="chip" data-a="pcmpB" data-v="${x.p.id}">${esc(x.p.name)} <span class="muted">${x.p.team!=null?esc(tshort(x.p.team)):''} · ${x.c}</span></button>`).join('')}</div></div>`; }
