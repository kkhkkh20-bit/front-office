/* 능력치 설명(커뮤니티 11-12: 몸·성격 수치가 어디에 영향을 주는지 모호하다): 마우스를 올리면 보이고, 선수 상세 i에도 모은다 */
const ATTR_HELP={
  '컨택':'공을 맞히는 능력. 삼진이 줄고 안타·타율이 오릅니다. 2루타(갭 파워)에도 절반이 들어갑니다.','파워':'장타력. 홈런이 늘고, 2루타(갭 파워)에도 절반이 들어갑니다.','선구안':'볼을 골라내는 능력. 볼넷이 늘고 삼진이 줄어 출루율이 오릅니다.','주루':'발 빠르기. 내야안타·도루·추가 진루가 늘어납니다.','종합 수비':'수비 범위 40%·송구 30%·포구 30%의 평균입니다. 종합 능력(OVR)에는 이 값이 들어갑니다.','수비':'수비 범위 40%·송구 30%·포구 30%를 합친 값입니다. 같은 수치라도 유격수는 범위·어깨, 1루수는 포구, 우익수는 어깨에 따라 적합도가 달라집니다.',
  '구위':'공의 힘. 탈삼진이 늘고 강한 타구를 덜 맞습니다.','제구':'원하는 곳에 던지는 능력. 볼넷이 줄어듭니다.','스태미나':'투수가 긴 이닝을 던지는 힘. 선발로 오래 버티고 등판 뒤 회복도 빠릅니다.',
  '체력':'경기마다 쌓이는 피로가 적고 회복이 빨라 휴식이 덜 필요합니다. 높으면 30대 노화 하락도 덜합니다. 투수는 스태미나와 같습니다.',
  '내구성':'부상을 잘 당하지 않는 정도. 낮으면 부상이 잦습니다.',
  '부상 위험':'내구성, 나이, 누적 피로, 최근 부상 이력 등을 반영한 경기 전 상대 위험입니다. 휴식으로 누적 피로를 줄일 수 있습니다.',
  /* 세부 수비 능력: 경기 계산(48_sim_traits rngV·errV·catArm·catLead, 06_game dpF)과 같은 뜻 */
  '수비 범위':'타구를 따라가 아웃으로 만드는 능력. 높을수록 그 자리로 간 타구가 안타가 덜 됩니다. 나이가 들면 가장 먼저 떨어집니다(하락 나이보다 몇 년 일찍).','포구':'공을 놓치지 않는 능력. 낮으면 실책이 늘어납니다(내야 땅볼 실책은 송구도 40% 영향). 나이가 들어도 오래 유지됩니다.',
  '송구':'어깨. 내야 땅볼 송구 실책을 줄이고, 외야수는 주자의 추가 진루를 막고, 유격·2루수는 병살을 더 완성합니다.','송구·도루 저지':'포수 어깨. 도루 시도와 성공률을 낮춥니다.',
  '병살·중계':'유격·2루수의 병살 완성 능력. 송구(어깨)가 절반 들어갑니다.','블로킹':'원바운드 공을 막는 능력. 투수 리드에 15% 들어갑니다.',
  '투수 리드':'포수 수비·리드 감각·블로킹·경험. 그 경기 투수 전원의 결과(삼진·볼넷·피안타)에 조금씩 더해집니다.','견제·수비':'견제와 투수 앞 타구 처리. 도루와 투수 앞 땅볼 안타를 줄입니다.'};
function attrHelp(l){ const k=String(l).replace(/\(.*?\)/g,'').replace(/·?\s*(결정구|보유.*)$/,'').trim(); if(ATTR_HELP[k])return ATTR_HELP[k]; for(const x in ATTR_HELP)if(k===x||k.startsWith(x))return ATTR_HELP[x]; return ''; }
function attrHelpList(){ return `<p class="small">${ratingKey()}</p><dl class="attr-help">${Object.entries(ATTR_HELP).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`; }
/* ---------- 세부 능력치 · 레이더 · 성장 차트 ---------- */
function detailOf(p,rp,showInjuryRisk=false){ const tv={}, tf={}; for(const t of rp.tools){ tv[t.k]=t.cur; tf[t.k]=t.fut; } const id=p.id; const o=(k,s)=>hn('dt'+k,id)*(s||4);
  const c=v=>clamp(v,20,80); const pers=p.pers||{pro:12,amb:12,loy:12,temp:12}; const ps=v=>c(20+(v-4)/16*60);
  const G2=[];
  if(!p.isP){ const L=p.bt==='좌'?-4:p.bt==='양'?0:2, Rr=p.bt==='좌'?2:p.bt==='양'?0:-1;
    G2.push(['타격',[['평균 타구속도 추정',evOf(p)+'km/h','t'],['컨택',c(tv.con)],['갭 파워',c((tv.con+tv.pow)/2+o('gap'))],['홈런 파워',c(tv.pow)],['선구안',c(tv.eye)],['삼진 회피',c(tv.con*.7+tv.eye*.3+o('k'))],['좌투수 상대',c(tv.con+L+o('vl',3))],['우투수 상대',c(tv.con+Rr+o('vr',3))]]]);
    G2.push(['주루',[['스피드',c(tv.spd)],['도루',c(tv.spd+o('sb'))],['주루 센스',c(tv.spd*.6+tv.eye*.4+o('br'))]]]);
    const ds=dsubVals(p,tv.def); /* 세부 수비 능력(03b_def_sub): 경기·AI 평가와 같은 값. 종합 수비는 범위 40%·송구 30%·포구 30%의 평균 */
    G2.push(['수비',[['종합 수비',c(tv.def)],['수비 범위',c(ds.rng)],['포구',c(ds.fld)],[p.pos==='C'?'송구(어깨)·도루 저지':'송구(어깨)',c(ds.arm)],p.pos==='C'?['블로킹',c(tv.def+o('cat'))]:['병살·중계',c(dpShow(p,tv.def))],...(p.pos==='C'?[['투수 리드(안방)',c(catLead(Object.assign({},p,{r:Object.assign({},p.r,{def:tv.def})})))]]:[])]]); } /* 포수 리드: 투수 전원의 결과에 더해진다 */
  else { const velo=veloOf(p);
    const viewP={...p,r:{...p.r,stf:tv.stf}}; const arsenal=arsenal_(viewP,tv.stf).map(([k,v])=>[k,c(v)]); const best=[...arsenal].sort((a,b)=>b[1]-a[1])[0][0];
    const L=p.th==='좌'?3:-2;
    G2.push(['투구',[['구위',c(tv.stf)],['무브먼트',c((tv.stf+tv.ctl)/2+o('mv'))],['제구',c(tv.ctl)],['스태미나',c(tv.sta)],['좌타자 상대',c(tv.stf+L+o('vl',3))],['우타자 상대',c(tv.stf-L/2+o('vr',3))],['견제·수비',c(50+o('hold',8))]]]);
    { const use=new Set(arsenal.map(x=>x[0])); const rest=arsenalAll(viewP,tv.stf).filter(([k])=>!use.has(k)).map(([k,v])=>[k+' · 보유',c(v)]); G2.push(['구종',arsenal.map(([k,v])=>[k+(k===best?' · 결정구':''),v]).concat(rest)]); }
    G2.push(['투구 정보',[['직구 평균',velo+'km/h','t'],['직구 최고',veloMax(p)+'km/h','t'],['유형',(hn('gb',id)>.5?'땅볼형':hn('gb',id)<-.5?'뜬공형':'중립'),'t'],['투구 팔',p.th==='좌'?'좌완':'우완','t'],['타순 세 바퀴째',(()=>{ const n=arsenal.length, pn=clamp(1.6-.3*(n-2),.4,1.6); return `구종 ${n}개 · ${pn<=.7?'잘 버팀':pn<=1.1?'보통':'맞기 쉬움'}`; })(),'t']]]); }
  const body=[['체력',c(p.isP?tv.sta:tv.vit)],['내구성',c(80-(clamp(medInj(p),.03,.42)-.03)/.39*60)]];
  if(showInjuryRisk&&!p.prospect&&p.retY==null)body.push(['부상 위험',injProfileRisk(p),'t']);
  G2.push(['체력·몸',body]);
  const mr=k=>mentalRead(p,k).t; const mind=[['프로의식(평판)',mr('pro'),'t'],['야망(평판)',mr('amb'),'t'],['예민도(평판·낮을수록 좋음)',mr('temp'),'t'],['충성심(평판)',mr('loy'),'t'],['승부처 집중(멘탈)',c(mentalRt(p))],['꾸준함(기복 적음)',c(consRt(p))]]; /* 멘탈: 득점권·접전 후반·포스트시즌에서만 능력에 더해짐. 꾸준함: 경기별 컨디션·몇 주 단위 슬럼프 폭 */
  if(p.foreign&&p.adapt!=null)mind.push(['한국 적응력',c(p.adapt)]); if(!p.foreign&&p.team!=null)mind.push(['해외 진출 의지',c(20+mlbOf(p)*.6),'i']);
  /* 성격(프로의식·야망·예민도·충성심·승부처·꾸준함·적응력)은 화면에 보이지 않는다(사용자 11-12): 감독·코치의 훈련 태도 평, 스카우트 소문, 보고서 문장으로만 알 수 있다 */ void mind;
  const radar=!p.isP?[['컨택',c(tv.con),c(tf.con)],['파워',c(tv.pow),c(tf.pow)],['선구안',c(tv.eye),c(tf.eye)],['주루',c(tv.spd),c(tf.spd)],['수비',tv.def,tf.def],['체력',c(tv.vit),c(tf.vit)]]
    :[['구위',c(tv.stf),c(tf.stf)],['제구',c(tv.ctl),c(tf.ctl)],['스태미나',c(tv.sta),c(tf.sta)],['무브먼트',c((tv.stf+tv.ctl)/2+o('mv')),c((tf.stf+tf.ctl)/2+o('mv'))],['구속',c(20+(veloOf(p)-130)/25*60),c(20+(veloOf(p)-130)/25*60)],['결정구',Math.max(...G2[1][1].map(x=>x[1])),Math.max(...G2[1][1].map(x=>x[1]))]];
  return {groups:G2,radar,exact:!!rp.exact}; } /* exact: 확인된 능력(정수 그대로). 아니면 5점 단위 스카우트 평가(dvG) */
/* Player charts use the report the viewer can see. A range is plotted at its
   midpoint. Neither SVG coordinates nor accessible text reveal the hidden grade. */
function radarReference(){ return dv20()?dvKbo(pcInv(63)):63; }
function radarKey(estimated){
  const n=radarReference(), tip='바깥선에 가까울수록 높습니다. 점선은 1군 비교 기준 '+n+'입니다.'+(estimated?' 추정 범위는 중간값으로 그립니다.':'');
  return `<span class="small keep pf-rd-key" title="${tip}"><i class="k1"></i>${estimated?'추정':'현재'}<i class="k3"></i>1군 ${n}</span>`;
}
function profileRadar(ax,rgLab,exact){
  const cx=138, cy=123, R=92, small=dv20(), ref=radarReference();
  const unit=x=>clamp(small?(x-20)/60:x/100,0,1);
  const axes=ax.map(([label,v,,alias],i)=>{
    const a=i*2*Math.PI/ax.length, sx=Math.sin(a), sy=-Math.cos(a);
    const xy=r=>[(cx+sx*R*r).toFixed(1),(cy+sy*R*r).toFixed(1)];
    const shown=String(alias??(rgLab?rgLab(v):dvG(v,exact))??'—');
    const score=ratingMid(shown), range=alias!=null||!!rgLab;
    return {label,shown,score,range,xy,sx,sy,point:xy(score==null?0:unit(score))};
  });
  const ring=r=>axes.map(x=>x.xy(r).join(',')).join(' ');
  const guide=[100,80,60,40,20].map(v=>`<polygon points="${ring(v/100)}" class="rd-ring" fill="var(--chart-${v})"/>`).join('');
  const spokes=axes.map(({xy})=>`<path d="M${cx} ${cy} L${xy(1).join(' ')}"/>`).join('');
  const area=axes.every(x=>x.score!=null)?`<polygon class="rd-area" points="${axes.map(x=>x.point.join(',')).join(' ')}"/>`:'';
  const labels=axes.map(({label,shown,range,score,sx,sy,xy,point})=>{
    const pole=Math.abs(sx)<.01, x=pole?cx:cx+Math.sign(sx)*110;
    const y=pole?(sy<0?22:237):Math.round(cy+R*sy)-3;
    const color=score==null?'var(--dim)':ratingInk(score,small), [px,py]=point;
    const val=`class="rd-v${range?' rd-rg':''}" fill="${color}"`;
    const fit='textLength="52" lengthAdjust="spacingAndGlyphs"';
    const text=pole?`<text x="${x}" y="${y}" class="rd-n">${esc(label)}<tspan dx="6" ${val}>${esc(shown)}</tspan></text>`
      :`<text x="${x}" y="${y}" class="rd-n" ${label.length>=4?fit:''}>${esc(label)}</text><text x="${x}" y="${y+19}" ${val} ${shown.length>=6?fit:''}>${esc(shown)}</text>`;
    const dot=range||score==null?'':`<circle cx="${px}" cy="${py}" r="3.2"/>`;
    return `<g class="rd-axis"><title>${esc(label)} ${esc(shown)} · 1군 기준 ${ref}</title><path d="M${cx} ${cy} L${xy(1).join(' ')}"/>${dot}${text}</g>`;
  }).join('');
  const summary=axes.map(x=>x.label+' '+x.shown).join(', ');
  return `<svg class="radar rd-big" viewBox="0 0 276 246" text-anchor="middle" role="img" aria-label="능력 차트 · ${small?'20–80':'100점'} · 1군 기준 ${ref} · ${esc(summary)}">
    ${guide}<g class="rd-spokes">${spokes}</g><polygon class="rd-ref" points="${ring(unit(ref))}"/>${area}${labels}</svg>`;
}
function radarSVG(ax,showFut,big,rgLab,ex){
  if(big)return profileRadar(ax,rgLab,ex); /* No individual potential layer, owner 11-30. */
  const n=ax.length, cx=110, cy=104, R=78; const pt=(i,v)=>{ const a=-Math.PI/2+i*2*Math.PI/n, r=R*clamp((v-20)/60,0,1); return [cx+r*Math.cos(a),cy+r*Math.sin(a)]; };
  const ring=v=>ax.map((_,i)=>pt(i,v).map(x=>x.toFixed(1)).join(',')).join(' ');
  const poly=k=>ax.map((a,i)=>pt(i,a[k]).map(x=>x.toFixed(1)).join(',')).join(' ');
  const lab=ax.map((a,i)=>{ const [x,y]=pt(i,92); const anc=Math.abs(x-cx)<8?'middle':x>cx?'start':'end'; return `<text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="${anc}" class="rd-l">${a[0]} <tspan fill="${rcol(Math.round(a[1]))}" font-weight="800">${a[3]!=null?esc(a[3]):dvG(a[1],ex)}</tspan></text>`; }).join('');
  return `<svg class="radar" viewBox="-30 0 280 208" role="img" aria-label="능력치 레이더">
    ${[35,50,65,80].map(v=>`<polygon points="${ring(v)}" fill="none" stroke="${v===50?'#55606e':'#2a333e'}" stroke-dasharray="${v===50?'3 3':''}"/>`).join('')}
    ${ax.map((_,i)=>{ const [x,y]=pt(i,80); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#2a333e"/>`; }).join('')}
    ${showFut?`<polygon points="${poly(2)}" fill="rgba(230,185,59,.08)" stroke="#e6b93b" stroke-dasharray="4 3" stroke-width="1.4"/>`:''}
    <polygon points="${poly(1)}" fill="color-mix(in srgb, var(--acc) 28%, transparent)" stroke="var(--acc)" stroke-width="2"/>${lab}</svg>`; }
function growthSVG(p){ let ex=ovrMine(p); if(!ex)try{ ex=!!scoutReport(p).exact; }catch(e){} /* owner 12-12: the overall line is the true value, so only where our report is exact; else WAR bars only */ const H=ex?(p.oh||[]).slice(-10).filter(h=>h.y!==G.year).concat(hideOvr(p)?[]:[{y:G.year,o:Math.round(ovr(p))}]).slice(-10):[]; const wars=[...new Set(p.hist.filter(h=>h.src!=='import'&&h.lvl==='1군').map(h=>h.y))].sort().slice(-10).map(y=>({y,w:wOf(seasonTotal(p,y,'1군'),p)}));
  if(H.length<2&&wars.length<2)return ''; const ys=[...new Set([...H.map(x=>x.y),...wars.map(x=>x.y)])].sort((a,b)=>a-b); const W=300, Hh=120, x=y=>14+(ys.indexOf(y))*(W-28)/Math.max(1,ys.length-1);
  const oy=v=>Hh-14-(clamp(v,20,80)-20)/60*(Hh-30); const wy=v=>Hh-14-clamp(v,-2,10)/12*(Hh-30)-(Hh-30)*2/12;
  const bars=wars.map(w=>{ const y0=wy(0), y1=wy(w.w); return `<rect x="${(x(w.y)-7).toFixed(1)}" y="${Math.min(y0,y1).toFixed(1)}" width="14" height="${Math.abs(y1-y0).toFixed(1)}" fill="${w.w>=0?'#3fbf6a55':'#e0564f55'}"/><text x="${x(w.y).toFixed(1)}" y="${(Math.min(y0,y1)-3).toFixed(1)}" text-anchor="middle" class="gr-w">${w.w.toFixed(1)}</text>`; }).join('');
  const line=H.length>=2?`<polyline points="${H.map(h=>`${x(h.y).toFixed(1)},${oy(h.o).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.2"/>${H.map(h=>`<circle cx="${x(h.y).toFixed(1)}" cy="${oy(h.o).toFixed(1)}" r="3" fill="var(--acc)"/><text x="${x(h.y).toFixed(1)}" y="${(oy(h.o)-7).toFixed(1)}" text-anchor="middle" class="gr-o">${dv(h.o)}</text>`).join('')}`:'';
  return `<svg class="growth" viewBox="0 0 ${W} ${Hh+14}" role="img" aria-label="성장 추이">${bars}${line}${ys.map(y=>`<text x="${x(y).toFixed(1)}" y="${Hh+8}" text-anchor="middle" class="gr-y">${String(y).slice(2)}</text>`).join('')}</svg>
    <p class="small muted">${H.length>=2?'<span class="lg" style="background:var(--acc)"></span>종합 능력(해마다 겨울 기준) ':''}<span class="lg" style="background:#3fbf6a88"></span>1군 WAR</p>`; }
/* 측정 데이터(트래킹): 능력치를 모르는 선수도 볼 수 있는 객관적 수치 */
function trackCard(p){ if(p.prospect)return ''; const T=trackOf(p); if(!T)return ''; const it=(l,v,sub)=>`<div class="kb"><span>${l}</span><b>${v}</b>${sub?`<i>${sub}</i>`:''}</div>`;
  const L=p.isP?[it('직구 평균',T.velo+'km/h','경기 계산 공통 구속'),it('직구 최고 상한',T.vmax+'km/h','평균 구속 기반 환산')]
    :[it('평균 타구속도',T.ev+'km',`최고 ${T.evmax}km`),it('강한 타구',T.hh+'%','150km 이상'),it('헛스윙률',T.whiff+'%'),it('볼 스윙률',T.chase+'%'),it('1루 도달',T.run.toFixed(2)+'초'),it('송구 속도',T.arm+'km')];
  return `<section class="card"><div class="row between"><h2 class="sec">능력 환산 추정값</h2><span class="small muted">경기 기록이 아닌 핵심 능력 환산 추정</span></div><div class="trk">${L.join('')}</div></section>`; }
function detailCard(p){ const rp=scoutReport(p); if(hideOvr(p)||!rp.tools||!rp.tools.length)return ''; const shown=rp.exact?{...rp,tools:rp.tools.map(t=>({...t,cur:p.r[t.k]}))}:rp; const d=detailOf(p,shown,true); const fut=false; /* owner 11-30: no per-ability potential (radar layer off) */
  /* 능력치 변화(FM 화살표): 우리 선수는 약 6개월 전 능력과 비교해 오른 항목은 ▲와 막대의 밝은 부분, 떨어진 항목은 ▼ */
  const OLD={}; let RT=''; const DL=p.team===G.user&&rp.exact?rDelta(p):null; if(DL&&rp.tools.some(t=>Math.abs(DL.d[t.k]||0)>=.5)){ RT=`${dsh(DL.from)} 대비`; const od=detailOf(p,{...rp,tools:shown.tools.map(t=>({...t,cur:t.cur-(DL.d[t.k]||0)}))}); for(const [,L] of od.groups)for(const [l,v,t] of L)if(!t)OLD[String(l).split(' · ')[0]]=v; }
  const bar=r=>{ const h=bar0(r), t=attrHelp(r[0]); return t&&!h.startsWith('<div class="dt" title=')?h.replace('<div class="dt"','<div class="dt" title="'+esc(t)+'"'):h; };
  const bar0=([l,v,t])=>t==='t'?`<div class="dt" title="${esc(attrHelp(l))}"><span>${esc(l)}</span><b class="dt-t">${esc(String(v))}</b></div>`:t==='n'||t==='i'?`<div class="dt" title="${esc(attrHelp(l)||(t==='n'?'성향: 좋고 나쁨이 없습니다':'낮을수록 구단에 유리합니다'))}"><span>${esc(l)}</span><b class="num" style="text-align:center;color:${t==='n'?'var(--ink)':rcol(100-v)}">${Math.round(v)}</b><span class="track"><span class="mid"></span><span class="now" style="width:${Math.round((v-20)/60*100)}%;--c:${t==='n'?'var(--dim)':rcol(100-v)}"></span></span></div>`:(()=>{ const o=OLD[String(l).split(' · ')[0]]; const dd=o!=null?dvG(v,d.exact)-dvG(o,d.exact):0; /* 화면에 보이는 숫자(rchip과 같은 기준)로 오르내림을 센다 */ const w=x=>Math.round((clamp(x,20,80)-20)/60*100);
    const ar=dd>=1?`<i class="dar up" title="${esc(RT)} ${dvG(o,d.exact)} → ${dvG(v,d.exact)}">▲${dd}</i>`:dd<=-1?`<i class="dar dn" title="${esc(RT)} ${dvG(o,d.exact)} → ${dvG(v,d.exact)}">▼${-dd}</i>`:'';
    const gb=dd>=1?`<span class="gain" style="left:${w(o)}%;width:${Math.max(1,w(v)-w(o))}%"></span>`:dd<=-1?`<span class="loss" style="left:${w(v)}%;width:${Math.max(1,w(o)-w(v))}%"></span>`:'';
    return `<div class="dt"><span>${esc(l)}</span><span class="dtv">${rchipG(v,d.exact)}${ar}</span><span class="track"><span class="mid"></span><span class="now" style="width:${w(dd>=1?o:v)}%;--c:${rcol(v)}"></span>${gb}</span></div>`; })();
  const gr=growthSVG(p);
  return `<section class="card"><div class="row between"><h2 class="sec">능력치</h2><span class="small muted">${rp.exact?'코치진 평가':'스카우트 추정'} · 100점 만점, 63이 1군 평균</span></div>
    <div class="dgrid"><div class="dradar">${radarSVG(d.radar,fut,false,null,d.exact)}<p class="small muted"><span class="lg" style="background:var(--acc)"></span>현재${fut?' <span class="lg" style="background:#e6b93b"></span>잠재력(점선)':''} · 점선 고리가 1군 평균(63)</p></div>
      <div class="dgroups">${d.groups.map(([h,L])=>`<div class="dg"><div class="eyebrow">${h}</div>${L.map(bar).join('')}</div>`).join('')}</div></div>
    ${RT?`<p class="small muted dleg"><i class="dar up">▲</i> 오른 항목 · <i class="dar dn">▼</i> 떨어진 항목 (${RT}, 막대의 밝은 부분이 오른 만큼)</p>`:''}
    ${gr?`<div class="eyebrow" style="margin-top:10px">성장 추이</div>${gr}`:''}
    <p class="small muted">세부 항목은 핵심 능력치(${p.isP?'구위·제구·스태미나':'컨택·파워·선구안·주루·수비·체력'})를 선수 특성에 따라 나눠 보여 주는 값입니다. 경기 계산은 핵심 능력치와 좌우 손잡이로 합니다. ${rp.exact?'':'영입 전 선수는 스카우트 추정이라 오차가 있습니다.'}</p></section>`; }


