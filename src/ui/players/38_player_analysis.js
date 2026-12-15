/* 분석 화면: 관측·모형 추정·미집계 항목의 근거를 구분한다. */
function analysisColor(pc){ const a=pc<50?[50,113,183]:[198,66,94], w=Math.abs(pc-50)/50; return `rgb(${a.map(v=>Math.round(177+(v-177)*w)).join(',')})`; }
function analysisBar(label,value,pc,fmt,note){ const valid=value!=null&&Number.isFinite(value); return `<div class="an-bar"><span>${esc(label)}</span><span class="an-track">${pc!=null?`<i style="width:${pc}%;background:${analysisColor(pc)}"></i><b style="left:${pc}%;background:${analysisColor(pc)}">${pc}</b>`:''}</span><strong>${valid?fmt(value):'—'}</strong>${note?`<small>${esc(note)}</small>`:''}</div>`; }
/* A foul that keeps the PA alive has no landing coordinate. A caught foul
   is already included in inplay. Older engines generated fair BBE only. */
function analysisFouls(row){
  if(![row?.fouls,row?.inplay].every(v=>Number.isSafeInteger(v)&&v>=0))return '';
  const contacts=row.fouls+row.inplay, caught=row.foulOuts??0;
  if(!Number.isSafeInteger(caught)||caught<0||caught>row.inplay)return '';
  const rate=contacts?(100*row.fouls/contacts).toFixed(1)+'%':'—';
  const end=`페어 타구 ${row.inplay-caught}개`+(row.foulOuts!=null?` · 파울 아웃 ${caught}개`:'');
  return `<div class="an-contact"><span>시즌 컨택 중 파울 <strong>${rate}</strong></span><span>일반 파울 ${row.fouls}개 / 컨택 ${contacts}개</span><span>타석 종료 · ${end}</span></div>`;
}
function analysisSprayMode(){
  if(UI.analysisSpray)return UI.analysisSpray;
  try{ if(localStorage.getItem('fo_analysis_spray')==='all')return 'all'; }catch(e){}
  return 'hits';
}
/* Only old [fielder, result] rows need a schematic. Interpolate broad
   quartiles of angle and fence-relative depth by fielder and result. The
   corner outfielders cover the alleys and the lines. Extra-base hits to
   center tend towards either alley. Never put this estimate in spr or stats. */
function analysisSprayEstimate(pos,o,id,y,ordinal){
  const u=k=>rngHash('sprayChart',id,y,ordinal,pos,o,k)/4294967296;
  const sample=(values,key)=>{
    const x=u(key)*(values.length-1), i=Math.floor(x);
    return values[i]+(values[i+1]-values[i])*(x-i);
  };
  const cf=pos==='CF', of=cf||pos==='LF'||pos==='RF', out=o==='OUT', xb=o==='2B'||o==='3B';
  let angle,depth;
  if(o==='HR'){
    angle=cf?[0,16]:[16,44.5];
    depth=[101,103,107,114,130];
  }else if(xb&&of){
    // The new corner positioning lets more doubles and triples reach
    // the lines. Use broad ranges from the three outfield test seasons.
    angle=cf?[0,11,13,15,20]:o==='3B'?[12,38,41,43,44.5]:[12,23,39,42,44.5];
    depth=cf?[32,56,68,87,100]:[32,62,85,94,100];
  }else if(of){
    angle=cf?[0,3,6,9,18]:out?[10,19,25,31,44.5]:[12,21,26,33,44.5];
    depth=out?(cf?[59,74,81,88,100]:[56,68,76,85,100]):[23,51,62,70,99];
  }else{
    const zone=SPRA_Z[pos]||[-45,45];
    angle=zone.slice(0,2);
    // The old model could record an extra-base grounder against an
    // infielder's sector. Keep that direction, even when it rolled deep.
    depth=xb?[54,72,84,95,100]:pos==='C'?[2,10]:pos==='P'?[6,22]:out?[22,44]:[12,27,46,57,79];
  }
  const sign=(cf||pos==='P'||pos==='C')?(u('side')<.5?-1:1):pos==='LF'||pos==='SS'||pos==='3B'?-1:1;
  return [sample(angle,'a')*(of||o==='HR'?sign:1),sample(depth,'d')];
}
function analysisSprayPoints(p,a,recordedOnly=false){
  const points=a.s?.points||[];
  // A rolling window must not move an old dot whenever a new ball is added.
  const start=Math.max(0,Object.values(a.s?.z||{}).reduce((n,z)=>n+z[0],0)-points.length);
  return points.map((point,i)=>{
    if(!Array.isArray(point))return null;
    let [pos,o,angle,depth]=point;
    if(!Object.hasOwn(AN_SPRAY,o))return null;
    const knownD=Number.isFinite(depth)&&depth>=0&&(o==='HR'||depth<=100);
    const foulOut=o==='OUT'&&knownD&&depth>0&&depth<100&&Number.isFinite(angle)&&Math.abs(angle)>45&&Math.abs(angle)<=180;
    const knownA=Number.isFinite(angle)&&(Math.abs(angle)<=45||foulOut);
    const estimated=!knownA||!knownD;
    if(estimated){
      if(recordedOnly)return null;
      const [a0,d0]=analysisSprayEstimate(pos,o,p.id,a.y,start+i);
      if(!knownA)angle=a0;
      if(!knownD)depth=d0;
    }
    return {pos,o,angle,depth,estimated,foulOut};
  }).filter(Boolean);
}
const AN_SPRAY={
  '1B':['단타','#84939e','h1'],'2B':['2루타','#329c50','xb'],'3B':['3루타','#dc681d','xb'],
  HR:['홈런','#ce4276','hr'],OUT:['아웃 등','#889ed4','out']
};
const AN_FOUL=['파울 아웃','#b284da','fo'];
function analysisSpraySvg(rows,mode){
  const tracked=mode==='tracking', all=mode==='all';
  // All parks share a reference outline. Depth is a percentage of the
  // actual fence at this angle, not a distance in metres.
  const dim={lf:99,cf:122,rf:99};
  const at=(angle,depth=100)=>{
    const [x,y]=xyA(fenceAt(dim,angle)*depth/100,angle);
    return [x,-y].map(v=>v.toFixed(2));
  };
  const fence=Array.from({length:31},(_,i)=>at(-45+i*3).join(' ')).join('L');
  let height=150,bottom=5;
  const dots=rows.map(({o,pos,angle,depth,estimated,foulOut})=>{
    const [x,y]=at(angle,depth);
    height=Math.max(height,10-Number(y),(Math.abs(x)+5)*1.4+5);
    const r=o==='OUT'?1.65:o==='HR'?2.6:2.1;
    if(foulOut)bottom=Math.max(bottom,Number(y)+5);
    const [label,color,group]=foulOut?AN_FOUL:AN_SPRAY[o];
    const fill=tracked?`class="bx-d ${group}"`:estimated?`fill-opacity=".16" stroke="${color}" stroke-width="1"`:'';
    const side=angle<0?'좌':'우', abs=Math.abs(angle);
    const dir=abs<12?'중앙':abs<=24&&depth>=40?side+'중간':side+'측';
    const fielder=pos==='P'?'투수':POSS[pos]||pos;
    const tip=foulOut?`${abs>90?'홈 뒤':side+'측 파울 지역'} · ${fielder} 포구`:
      estimated?`${fielder} 방향 · 위치 추정`:`${dir} ${abs}° · 담장 거리의 ${depth}%`;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" ${fill} opacity="${o==='OUT'&&!tracked ? .65 : .9}"><title>${label} · ${esc(tip)}</title></circle>`;
  }).join('');
  const top=5-Math.ceil(height),h=Math.ceil(bottom)-top,w=Math.ceil(h/1.4);
  const bases=BASE_XY.slice(1,4).map(([x,y])=>`<rect x="-1.45" y="-1.45" width="2.9" height="2.9" transform="translate(${x},${-y}) rotate(45)"/>`).join('');
  return `<svg class="${tracked?'bx-spray':'an-field'}" viewBox="${-w} ${top} ${2*w} ${h}" role="img" aria-label="${tracked?'타구 위치':all?'전체 타구 결과와 방향 분포도':'안타 결과와 방향 분포도'}">
    <path class="bx-fld" d="M0 0L${fence}Z"/>
    <path class="bx-fence" d="M${fence}"/>
    <path class="bx-inf" d="M${BASE_XY.map(([x,y])=>[x,-y].join(' ')).join('L')}Z"/>
    <g fill="var(--muted)">${bases}</g>${dots}</svg>`;
}
function analysisDots(p,a){
  const points=analysisSprayPoints(p,a), all=analysisSprayMode()==='all';
  const hit=pt=>pt.o!=='OUT', hits=points.filter(hit), other=points.filter(pt=>!hit(pt));
  const selected=all?[...other,...hits]:hits;
  const header=`<h3 class="an-spray-head">타구 분포도<span class="chips optrow" role="group" aria-label="타구 분포 선택">${[['hits','안타'],['all','전체 타구']].map(([v,l])=>{
    const active=(v==='all')===all;
    return `<button type="button" data-a="analysisSpray" data-v="${v}" class="${active?'on':''}" aria-pressed="${active}">${l}</button>`;
  }).join('')}</span></h3>`;
  if(!points.length)return header+'<p class="small muted keep">이 시즌에는 개별 타구 기록이 없습니다.</p>';
  const scope=`${points.length>=250?'최근':a.y+'년'} ${points.length}타구 중 안타 ${hits.length}개`;
  if(!selected.length)return header+`<p class="small muted keep">${scope}. 전체 타구를 선택하면 안타 이외의 타구도 볼 수 있습니다.</p>`;
  const old=selected.filter(pt=>pt.estimated).length;
  const note=old?`<p class="small muted keep an-spray-note">빈 원 ${old}개는 좌표가 없어 수비 위치와 결과로 추정했습니다.</p>`:'';
  const entries=Object.entries(AN_SPRAY).filter(([k])=>all||k!=='OUT');
  if(all&&other.some(pt=>pt.foulOut))entries.push(['FO',AN_FOUL]);
  const legend=entries.map(([k,[label,color]])=>
    `<span><i style="background:${color}"></i>${label} ${selected.filter(pt=>(pt.foulOut?'FO':pt.o)===k).length}</span>`).join('');
  return header+`<p class="small muted keep">${scope} · ${all?'타석이 이어진 파울 제외':'안타만 표시'}</p>${note}
    ${analysisSpraySvg(selected,all?'all':'hits')}<div class="an-legend">${legend}</div>`;
}
function pitchStatsHidden(y){
  const hidden=spoilG();
  return !!hidden&&spoilYear(hidden)===y&&!/차전/.test(hidden.kind||'');
}
function analysisPitchCard(p,y){
  if(pitchStatsHidden(y)){
    return `<section class="card an-pitch"><h3>${y} 시즌 투구 백분위</h3>
      <p class="small muted">보던 중계를 마치면 투구 기록을 표시합니다.</p></section>`;
  }
  const season=G.pitchY?.[y]||{}, row=season[p.id], peers=Object.values(season);
  const fmtPct=v=>(v*100).toFixed(1)+'%';
  const overall=[['whiff','헛스윙률','헛스윙 ÷ 스윙 · 100스윙 이상'],
    ['chase','체이스율','존 밖 스윙 ÷ 존 밖 투구 · 100구 이상'],
    ['csw','CSW%','(루킹 스트라이크 + 헛스윙) ÷ 전체 투구 · 200구 이상']];
  const rates=overall.map(([key,label,tip])=>{
    const value=pitchStatValue(row,key), rank=pitchStatPercentile(peers,key,value);
    if(value==null)return analysisBar(label,value,rank,fmtPct,'표본 부족 · '+tip);
    const counts=key==='whiff'?'스윙 '+row.swings+'회 중 헛스윙 '+row.whiffs+'회':
      key==='chase'?'존 밖 '+row.outside+'구 중 스윙 '+row.chases+'회':
      row.n+'구 중 루킹 스트라이크 '+row.called+'구 · 헛스윙 '+row.whiffs+'구';
    return analysisBar(label,value,rank,fmtPct,(rank==null?'비교 표본 부족 · ':'')+counts);
  }).join('')+(()=>{ /* 12-15 zone%: in-zone pitches over located pitches; a style metric, higher ranks higher */
    const value=pitchRowValue(row,'zone'), rank=pitchRowPercentile(peers,'zone',value), tip='존 안 투구 ÷ 전체 투구 · 200구 이상';
    return analysisBar('존 비율',value,rank,fmtPct,value==null?'표본 부족 · '+tip:(rank==null?'비교 표본 부족 · ':'')+(row.zone+row.outside)+'구 중 존 안 '+row.zone+'구');
  })();
  const fmt={velo:v=>v.toFixed(1),rpm:v=>Math.round(v),avg:fmt3};
  const cell=(key,name,type)=>{
    const value=pitchStatValue(type,key), rank=pitchStatPercentile(peers,key,value,name);
    if(value==null)return '<td class="small muted">표본 부족</td>';
    return `<td><strong>${fmt[key](value)}</strong><span class="small muted">${rank==null?'비교 표본 부족':`백분위 ${rank}`}</span></td>`;
  };
  const types=Object.entries(row?.types||{}).sort(([,a],[,b])=>b.n-a.n);
  const details=types.length?`<table class="an-pitch-types">
    <caption>구종별 기록</caption><thead><tr><th scope="col">구종</th><th scope="col">구속<span>km/h</span></th><th scope="col">회전<span>rpm</span></th><th scope="col">피안타율</th></tr></thead>
    <tbody>${types.map(([name,type])=>`<tr><th scope="row">${esc(name)}<span>${type.n}구</span></th>${['velo','rpm','avg'].map(key=>cell(key,name,type)).join('')}</tr>`).join('')}</tbody>
  </table>`:'';
  return `<section class="card an-pitch"><h3>${y} 시즌 투구 백분위</h3><p class="small muted">1군 정규시즌 실제 투구 ${row?.n||0}구</p>
    ${rates}${analysisFouls(row)}${details}<p class="small muted">구속·회전은 구종별 50구부터, 피안타율은 해당 구종으로 끝난 공식 타수 30회부터 표시합니다. 백분위는 같은 시즌·같은 항목에서 기준을 채운 투수가 15명 이상일 때 표시합니다.</p></section>`;
}
function analysisEstCard(p,y,h){
  const line=!h?'기록 없음':p.isP?(()=>{ const r=pRate(h); return `${ipStr(h.outs||0)}이닝 · 평균자책 ${h.outs?r.era.toFixed(2):'-'} · 탈삼진 ${h.so||0} · 볼넷 ${h.bb||0}`; })():(()=>{ const r=bRate(h); return `${h.pa||0}타석 · 타율 ${fmt3(r.avg)} · OPS ${fmt3(r.ops)} · 홈런 ${h.hr||0}`; })();
  return `<div class="an-grid panel-flow"><section class="card an-est"><h3>${y} 시즌 <span class="st-est" title="${ST_EST_TIP}">추정</span></h3><p class="small">${esc(line)}</p><p class="small muted">게임 시작 전 시즌은 실제 경기를 치르지 않고 능력으로 타석·이닝 결과를 뽑아 만든 추정 기록입니다. 그래서 리그 백분위·런 밸류·타구 분석을 계산하지 않습니다. 실제 경기 기록이 있는 시즌을 고르면 볼 수 있습니다.</p></section></div>`; }
function analysisSeasons(p){
  const years=[...new Set([G.year,...(p.hist||[]).filter(h=>h.src!=='import'&&h.lvl==='1군'&&!h.y2).map(h=>h.y)])].sort((a,b)=>b-a);
  const y=years.includes(+UI.analysisY)?+UI.analysisY:(years.includes(statY())?statY():G.year);
  return {years,y};
}
function playerAnalysisTab(p,action=''){
  const {years,y}=analysisSeasons(p), a=playerAnalysis(p,y), h=a.h;
  const opts=optRow('analysisY',y,years.map(v=>[v,v+' 시즌'+(estSeasonY(v)?' · 추정':'')]),null,'wsx');
  const head=`<div class="row between an-head"><div class="row sv-entry"><h2 class="sec">선수 분석</h2>${action}</div>${opts}</div>`;
  if(a.est)return head+analysisEstCard(p,y,h); /* review 7: pre-start seasons are drawn from ratings, not played: no real-game percentiles or run values */
  if(p.isP)return head+`<div class="an-grid panel-flow">${analysisPitchCard(p,y)}<section class="card an-pitch-season">${pctCard(p,y)}${a.s?sprayCard(p,a.s):''}</section></div>`;
  const base=pctVals(p,h), rows=[['woba','wOBA',a.observed&&a.observed.woba,1,fmt3,'실제 시즌 기록'],['avg','타율',a.observed&&a.observed.avg,1,fmt3,'실제 시즌 기록'],['slg','장타율',a.observed&&a.observed.slg,1,fmt3,'실제 시즌 기록'],['obp','출루율',base.obp,1,fmt3,'실제 시즌 기록'],['ops','OPS',base.ops,1,fmt3,'실제 시즌 기록'],['iso','순수 장타 ISO',base.iso,1,fmt3,'실제 시즌 기록'],['kp','삼진%',base.kp,-1,v=>v.toFixed(1),'실제 시즌 기록'],['bbp','볼넷%',base.bbp,1,v=>v.toFixed(1),'실제 시즌 기록'],['sb','도루',h?h.sb||0:null,1,v=>v.toFixed(0),'실제 시즌 기록'],['cs','도루 실패',h?h.cs||0:null,-1,v=>v.toFixed(0),'실제 시즌 기록']];
  const pt=batPitchRow(p.id,y), showPitches=pt&&!pitchStatsHidden(y);
  if(showPitches){
    for(const [k,l,dir,,src] of PCT_B)if(src===2){
      const sample=k==='whiffR'?'스윙 50회':k==='chaseR'?'존 밖 투구 100구':'존 안 스윙 50회';
      const counts=k==='whiffR'?'스윙 '+pt.swings+'회 중 헛스윙 '+pt.whiffs+'회':
        k==='chaseR'?'존 밖 '+pt.outside+'구 중 스윙 '+pt.chases+'회':
        '존 안 스윙 '+pt.zswings+'회 중 컨택 '+(pt.zswings-pt.zwhiffs)+'회';
      rows.push([k,l,base[k],dir,v=>v.toFixed(1)+'%',base[k]==null?'표본 부족 · '+sample+' 이상':counts]);
    }
    /* 12-15 zone swing% and first-pitch swing% (style metrics: higher ranks higher) */
    rows.push(['zsw','존 안 스윙률',base.zsw,1,v=>v.toFixed(1)+'%',base.zsw==null?'표본 부족 · 존 안 투구 100구 이상':'존 안 '+pt.zone+'구 중 스윙 '+pt.zswings+'회']);
    rows.push(['fpsw','초구 스윙률',base.fpsw,1,v=>v.toFixed(1)+'%',base.fpsw==null?'표본 부족 · 타석 첫 공 50구 이상':'타석 첫 공 '+pt.fp+'구 중 스윙 '+pt.fpsw+'회']);
  }
  const pool=pctPeers(false,y).map(([q,line])=>{
    const d=playerAnalysis(q,y,line);
    return {...pctVals(q,line),...d.observed,sb:line.sb||0,cs:line.cs||0,bat:d.runs.bat,br:d.runs.run,fld:d.runs.field};
  });
  const percentile=(k,v,dir)=>!Number.isFinite(v)||!pctQual(false,h)?null:
    leaguePercentile(pool.map(row=>row[k]).filter(Number.isFinite),v,dir);
  const signed=v=>(v>0?'+':'')+v.toFixed(1);
  return `${head}<div class="an-grid panel-flow"><section class="card"><h3>${y} 시즌 백분위</h3>${rows.map(([k,l,v,dir,fmt,n])=>analysisBar(l,v,percentile(k,v,dir),fmt,n)).join('')}<p class="small muted">백분위는 같은 시즌 1군 50타석 이상 15명부터 표시합니다. 100에 가까울수록 좋은 값이며 삼진률은 낮을수록 상위입니다. 표본이 부족하면 백분위는 비웁니다.</p></section>
  <section class="card"><h3>${y} 시즌 가치 · 런 밸류</h3>${analysisBar('타격 런 밸류',a.runs.bat,percentile('bat',a.runs.bat,1),signed,'시즌 wOBA의 리그 평균 대비 득점')}${analysisBar('주루 런 밸류',a.runs.run,percentile('br',a.runs.run,1),signed,'도루·도루 실패 × 그 시즌 리그 득점 가치(WAR와 같은 식) · 리그 평균 0')}${analysisBar(warDrsReady(y,'1군')?'수비 런 밸류(DRS)':'수비 런 밸류',a.runs.field,percentile('fld',a.runs.field,1),signed,warDrsReady(y,'1군')?'DRS: 범위·실책·병살·송구·도루 저지 · 리그 평균 0 · WAR의 수비 몫과 같은 값':'추적 타구 처리·송구·도루 저지 · 리그 평균 0 · DRS 집계 전 시즌')}<p class="small muted">단위는 득점입니다. 주루는 도루·실패만, 수비는 추적 타구의 실제 처리 결과만 반영하며 포지션 보정·대체선수 가치는 포함하지 않습니다.</p></section>
  <section class="card"><h3>타구 유형 · 실제 경기 기록</h3>${a.s?sprayCard(p,a.s):'<p class="small muted keep">해당 시즌에 집계된 타구가 없습니다.</p>'}<p class="small muted keep">시즌 기록에는 투구별 좌표를 보관하지 않아 코스별 타율은 표시하지 않습니다.</p></section>
  <section class="card">${analysisDots(p,a)}${showPitches?analysisFouls(pt):''}</section></div>`;
}
