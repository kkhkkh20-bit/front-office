/* 분석 화면: 관측·모형 추정·미집계 항목의 근거를 구분한다. */
function analysisColor(pc){ const a=pc<50?[50,113,183]:[198,66,94], w=Math.abs(pc-50)/50; return `rgb(${a.map(v=>Math.round(177+(v-177)*w)).join(',')})`; }
function analysisBar(label,value,pc,fmt,note){ const valid=value!=null&&Number.isFinite(value); return `<div class="an-bar"><span>${esc(label)}</span><span class="an-track">${pc!=null?`<i style="width:${pc}%;background:${analysisColor(pc)}"></i><b style="left:${pc}%;background:${analysisColor(pc)}">${pc}</b>`:''}</span><strong>${valid?fmt(value):'—'}</strong>${note?`<small>${esc(note)}</small>`:''}</div>`; }
function analysisDots(p,a){ const points=(a.s&&a.s.points)||[], hits=points.filter(x=>['1B','2B','3B','HR'].includes(x[1])); if(!hits.length)return `<p class="small muted keep">${points.length?'집계된 안타가 없습니다.':'안타 분포는 업데이트 이후 1군 경기부터 쌓입니다. 그 전 타구는 개별 결과가 남아 있지 않습니다.'}</p>`; /* 타구 유형 카드는 위 칸에 이미 있다(검수 11-09zg) */
  const colors={'1B':'#84939e','2B':'#329c50','3B':'#dc681d',HR:'#ce4276'}, labels={'1B':'단타','2B':'2루타','3B':'3루타',HR:'홈런'};
  const angles={LF:-34,CF:0,RF:34,'3B':-36,SS:-16,'2B':16,'1B':36,P:0,C:0};
  const H=[180,330], R0=160, fR=a=>R0*(1+.13*(1-Math.abs(a)/45)), at=(a,r)=>[H[0]+Math.sin(a*Math.PI/180)*r,H[1]-Math.cos(a*Math.PI/180)*r]; /* 담장: 가운데가 깊다(그 방향 담장까지 거리 1.0) */
  const fence='M'+[...Array(19)].map((_,i)=>at(-45+i*5,fR(-45+i*5)).map(v=>v.toFixed(1)).join(' ')).join('L');
  const dots=hits.map((pt,i)=>{ const [pos,o]=pt; let ang=pt[2], d=pt[3]; if(ang==null){ const jitter=k=>(hn('analysis-dot'+k,p.id+':'+a.y+':'+i)+3)/6; const out=['LF','CF','RF'].includes(pos); ang=(angles[pos]||0)+(jitter('a')-.5)*20; d=o==='HR'?108:((out?.6:.3)+jitter('r')*(out?.35:.3))*100; } /* 옛 기록(자리만 남음)은 자리 둘레에 도식 배치 */
    const [x,y]=at(ang,fR(ang)*d/100); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${o==='HR'?4.5:3.5}" fill="${colors[o]}" opacity=".8"><title>${labels[o]} · ${POSS[pos]||pos} 방향</title></circle>`; }).join('');
  const old=hits.some(pt=>pt[2]==null);
  return `<svg class="an-field" viewBox="0 92 360 252" role="img" aria-label="안타 결과와 방향 분포도"><path d="M${H[0]} ${H[1]}L${at(-45,fR(-45)).map(v=>v.toFixed(1)).join(' ')}${fence.replace(/^M/,'L')}Z" fill="rgba(78,155,88,.12)" stroke="var(--line)"/><path d="${fence}" fill="none" stroke="#25768a" stroke-width="3"/><path d="M180 330l-48-48 48-48 48 48z" fill="none" stroke="var(--line)"/>${dots}</svg><div class="an-legend">${Object.keys(colors).map(k=>`<span><i style="background:${colors[k]}"></i>${labels[k]} ${hits.filter(x=>x[1]===k).length}</span>`).join('')}<span class="muted">${points.length>=250?'최근 250타구':`이번 시즌 ${points.length}타구`}</span></div><p class="small muted keep">${a.s.points.length}타구 중 안타 ${hits.length}개.${old?' 업데이트 전 타구는 방향(수비 자리)만 남아 있어 그 둘레에 도식으로 찍었습니다.':''}</p>`; }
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
  }).join('');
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
    ${rates}${details}<p class="small muted">구속·회전은 구종별 50구부터, 피안타율은 해당 구종으로 끝난 공식 타수 30회부터 표시합니다. 백분위는 같은 시즌·같은 항목에서 기준을 채운 투수가 15명 이상일 때 표시합니다.</p></section>`;
}
function analysisEstCard(p,y,h){
  const line=!h?'기록 없음':p.isP?(()=>{ const r=pRate(h); return `${ipStr(h.outs||0)}이닝 · 평균자책 ${h.outs?r.era.toFixed(2):'-'} · 탈삼진 ${h.so||0} · 볼넷 ${h.bb||0}`; })():(()=>{ const r=bRate(h); return `${h.pa||0}타석 · 타율 ${fmt3(r.avg)} · OPS ${fmt3(r.ops)} · 홈런 ${h.hr||0}`; })();
  return `<div class="an-grid panel-flow"><section class="card an-est"><h3>${y} 시즌 <span class="st-est" title="${ST_EST_TIP}">추정</span></h3><p class="small">${esc(line)}</p><p class="small muted">게임 시작 전 시즌은 실제 경기를 치르지 않고 능력으로 타석·이닝 결과를 뽑아 만든 추정 기록입니다. 그래서 리그 백분위·런 밸류·타구 분석을 계산하지 않습니다. 실제 경기 기록이 있는 시즌을 고르면 볼 수 있습니다.</p></section></div>`; }
function playerAnalysisTab(p){
  const years=[...new Set([G.year,...(p.hist||[]).filter(h=>h.src!=='import'&&h.lvl==='1군'&&!h.y2).map(h=>h.y)])].sort((a,b)=>b-a);
  const y=years.includes(+UI.analysisY)?+UI.analysisY:(years.includes(statY())?statY():G.year), a=playerAnalysis(p,y), h=a.h;
  const opts=optRow('analysisY',y,years.map(v=>[v,v+' 시즌'+(estSeasonY(v)?' · 추정':'')]),null,'wsx');
  const head=`<div class="row between an-head"><h2 class="sec">선수 분석</h2>${opts}</div>`;
  if(a.est)return head+analysisEstCard(p,y,h); /* review 7: pre-start seasons are drawn from ratings, not played: no real-game percentiles or run values */
  if(p.isP)return head+`<div class="an-grid panel-flow">${analysisPitchCard(p,y)}<section class="card an-pitch-season">${pctCard(p,y)}${a.s?sprayCard(p,a.s):''}</section></div>`;
  const base=pctVals(p,h), rows=[['woba','wOBA',a.observed&&a.observed.woba,1,fmt3,'실제 시즌 기록'],['avg','타율',a.observed&&a.observed.avg,1,fmt3,'실제 시즌 기록'],['slg','장타율',a.observed&&a.observed.slg,1,fmt3,'실제 시즌 기록'],['obp','출루율',base.obp,1,fmt3,'실제 시즌 기록'],['ops','OPS',base.ops,1,fmt3,'실제 시즌 기록'],['iso','순수 장타 ISO',base.iso,1,fmt3,'실제 시즌 기록'],['kp','삼진%',base.kp,-1,v=>v.toFixed(1),'실제 시즌 기록'],['bbp','볼넷%',base.bbp,1,v=>v.toFixed(1),'실제 시즌 기록'],['sb','도루',h?h.sb||0:null,1,v=>v.toFixed(0),'실제 시즌 기록'],['cs','도루 실패',h?h.cs||0:null,-1,v=>v.toFixed(0),'실제 시즌 기록']];
  const pt=batPitchRow(p.id,y);
  if(pt&&!pitchStatsHidden(y)){
    for(const [k,l,dir,,src] of PCT_B)if(src===2){
      const sample=k==='whiffR'?'스윙 50회':k==='chaseR'?'존 밖 투구 100구':'존 안 스윙 50회';
      const counts=k==='whiffR'?'스윙 '+pt.swings+'회 중 헛스윙 '+pt.whiffs+'회':
        k==='chaseR'?'존 밖 '+pt.outside+'구 중 스윙 '+pt.chases+'회':
        '존 안 스윙 '+pt.zswings+'회 중 컨택 '+(pt.zswings-pt.zwhiffs)+'회';
      rows.push([k,l,base[k],dir,v=>v.toFixed(1)+'%',base[k]==null?'표본 부족 · '+sample+' 이상':counts]);
    }
  }
  const pool=Object.values(G.players).filter(q=>!q.isP&&!q.fdPool&&pctQual(false,seasonTotal(q,y,'1군'))).map(q=>{ const d=playerAnalysis(q,y),v=pctVals(q,d.h); return {...v,woba:d.observed&&d.observed.woba,avg:d.observed&&d.observed.avg,slg:d.observed&&d.observed.slg,sb:d.h.sb||0,cs:d.h.cs||0,bat:d.runs.bat,br:d.runs.run,fld:d.runs.field}; });
  for(const id in (G.arch||{})){ if(G.players[id])continue; const q=G.arch[id]; if(q.isP)continue; const h=archSeason(q,y); if(!pctQual(false,h))continue; const l=lgBat(y,'1군'), w=wobaOf(h); pool.push({...pctVals({isP:false,arch:q},h),...bRate(h),woba:w,sb:h.sb||0,cs:h.cs||0,bat:w==null?null:(w-l.woba)/l.scale*h.pa,br:analysisRunRuns(h,y)}); }
  const percentile=(k,v,dir)=>{ if(v==null||!h||h.pa<50)return null; const all=pool.map(v=>v[k]).filter(v=>v!=null&&Number.isFinite(v)); return all.length>=15?Math.round((all.filter(x=>dir>0?x<v:x>v).length+all.filter(x=>x===v).length/2)/all.length*100):null; }; /* 같은 값은 절반씩(모두 0이면 50, 검수 11-06) */
  const signed=v=>(v>0?'+':'')+v.toFixed(1);
  return `${head}<div class="an-grid panel-flow"><section class="card"><h3>${y} 시즌 백분위</h3>${rows.map(([k,l,v,dir,fmt,n])=>analysisBar(l,v,percentile(k,v,dir),fmt,n)).join('')}<p class="small muted">백분위는 같은 시즌 1군 50타석 이상 15명부터 표시합니다. 100에 가까울수록 좋은 값이며 삼진률은 낮을수록 상위입니다. 표본이 부족하면 백분위는 비웁니다.</p></section>
  <section class="card"><h3>${y} 시즌 가치 · 런 밸류</h3>${analysisBar('타격 런 밸류',a.runs.bat,percentile('bat',a.runs.bat,1),signed,'시즌 wOBA의 리그 평균 대비 득점')}${analysisBar('주루 런 밸류',a.runs.run,percentile('br',a.runs.run,1),signed,'도루·도루 실패 × 그 시즌 리그 득점 가치(WAR와 같은 식) · 리그 평균 0')}${analysisBar(warDrsReady(y,'1군')?'수비 런 밸류(DRS)':'수비 런 밸류',a.runs.field,percentile('fld',a.runs.field,1),signed,warDrsReady(y,'1군')?'DRS: 범위·실책·병살·송구·도루 저지 · 리그 평균 0 · WAR의 수비 몫과 같은 값':'추적 타구 처리·송구·도루 저지 · 리그 평균 0 · DRS 집계 전 시즌')}<p class="small muted">단위는 득점입니다. 주루는 도루·실패만, 수비는 추적 타구의 실제 처리 결과만 반영하며 포지션 보정·대체선수 가치는 포함하지 않습니다.</p></section>
  <section class="card"><h3>타구 유형 · 실제 경기 기록</h3>${a.s?sprayCard(p,a.s):'<p class="small muted keep">해당 시즌에 집계된 타구가 없습니다.</p>'}<p class="small muted keep">시즌 기록에는 투구별 좌표를 보관하지 않아 코스별 타율은 표시하지 않습니다.</p></section>
  <section class="card"><h3>타구 분포도 · 안타</h3>${analysisDots(p,a)}</section></div>`;
}
