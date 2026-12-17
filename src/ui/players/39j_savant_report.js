/* Read-only player report. Reuse the public season, tracking and pitch
   populations; the presentation preference is the only persisted value. */
const savantReport=(()=>{
  const pref='fronttime-savant-report';
  let enabled=false;
  try{ enabled=localStorage.getItem(pref)==='1'; }catch{}
  const pct=v=>(v*100).toFixed(1)+'%', pct100=v=>v.toFixed(1)+'%', speed=v=>v.toFixed(1);
  const decimal=v=>v.toFixed(2), count=v=>(v||0).toLocaleString('ko-KR');
  const fields={
    era:['평균자책점',decimal,'9이닝당 자책점입니다. 낮을수록 좋습니다.'],
    whip:['WHIP',decimal,'이닝당 허용한 안타와 볼넷의 합입니다. 낮을수록 좋습니다.'],
    kpp:['탈삼진율',pct100,'상대 타자 중 삼진을 잡은 비율입니다.'],
    bbpp:['볼넷 허용률',pct100,'상대 타자 중 볼넷을 내준 비율입니다. 낮을수록 좋습니다.'],
    ops:['OPS',fmt3,'출루율과 장타율을 더한 값입니다.'],
    obp:['출루율',fmt3,'안타, 볼넷과 몸에 맞는 공으로 출루한 비율입니다.'],
    iso:['순수 장타율',fmt3,'장타율에서 타율을 뺀 값입니다.'],
    kp:['삼진율',pct100,'타석당 삼진 비율입니다. 낮을수록 좋습니다.'],
    bbp:['볼넷률',pct100,'타석당 볼넷 비율입니다.'],
    velo:['직구 구속',speed,'직구로 분류된 공의 평균 구속입니다. 투심과 커터는 따로 셉니다.'],
    whiff:['헛스윙 유도율',pct,'상대 타자의 스윙 중 헛스윙 비율입니다.'],
    chase:['체이스율',pct,'스트라이크 존 밖으로 던진 공에 상대 타자가 스윙한 비율입니다.'],
    csw:['CSW%',pct,'추적한 투구 중 타자가 지켜본 스트라이크와 헛스윙의 비율입니다.'],
    vmax:['직구 최고 구속',speed,'그 시즌 직구 중 가장 빠른 공의 구속입니다. 직구 50구부터 비교합니다.'],
    zone:['존 비율',pct,'던진 공 중 스트라이크 존 안에 들어간 비율입니다. 좋고 나쁨보다 승부 성향을 보여 주며, 높을수록 백분위가 높습니다.'],
    zsw:['존 안 스윙률',pct100,'스트라이크 존 안에 온 공에 스윙한 비율입니다. 적극성을 보여 주며, 높을수록 백분위가 높습니다.'],
    fpsw:['초구 스윙률',pct100,'타석의 첫 공에 스윙한 비율입니다. 성향 지표이며, 높을수록 백분위가 높습니다.'],
    whiffR:['헛스윙률',pct100,'스윙 중 헛스윙 비율입니다. 낮을수록 좋습니다.'],
    chaseR:['볼 스윙률',pct100,'스트라이크 존 밖에 온 공에 스윙한 비율입니다. 낮을수록 좋습니다.'],
    zc:['존 안 컨택률',pct100,'존 안에서 스윙해 파울을 포함해 배트에 맞힌 비율입니다.'],
    ev:['평균 타구 속도',speed,'기록된 타구의 평균 속도입니다.','피타구 속도'],
    evM:['최고 타구 속도',speed,'기록된 타구 중 가장 빠른 타구의 속도입니다.'],
    hh:['강한 타구율',pct,y=>bxMetricTip('hh',y),'강한 타구 허용률'],
    brl:['배럴 비율',pct,y=>bxMetricTip('brl',y),'배럴 허용률'],
    gb:['땅볼 유도율',pct,'타구 중 땅볼의 비율입니다. 땅볼이 많을수록 백분위가 높습니다.'],
    sw:['스윗스팟 비율',pct,'발사각이 8~32도인 타구의 비율입니다.'],
    xba:['기대 타율',fmt3,'타구 속도와 발사각이 비슷한 타구의 해당 시즌 리그 안타 비율로 계산합니다. 삼진은 안타 가능성 0으로 반영합니다.','기대 피안타율'],
    xslg:['기대 장타율',fmt3,'타구 속도와 발사각이 비슷한 타구의 해당 시즌 리그 평균 루타로 계산합니다.','기대 피장타율'],
    xwoba:['기대 wOBA',fmt3,'비슷한 속도와 발사각을 가진 타구의 리그 평균 가치에 볼넷과 몸에 맞는 공을 반영합니다.','허용 xwOBA'],
    oaa:['OAA',bxSg,'같은 포지션에서 비슷한 난도의 타구를 처리한 리그 평균과 비교한 아웃 기여도입니다.'],
    drs:['DRS',bxSg,'같은 포지션의 리그 평균과 비교해 수비로 막은 실점입니다. 수비 범위, 실책, 병살, 송구와 도루 저지를 반영합니다.']
  };
  const seasonKeys=pit=>pit?['era','whip','kpp','bbpp']:['ops','obp','iso','kp','bbp'];
  const BAT_EXTRA={zsw:['존 안 투구','구'],fpsw:['타석 첫 공','구']};
  const pitchKeys=pit=>pit?['velo','vmax','whiff','chase','csw','zone']:['whiffR','chaseR','zc','zsw','fpsw'];
  const ballKeys=pit=>pit?['ev','hh','brl','gb','xba','xslg','xwoba']:['ev','evM','hh','brl','sw','xba','xslg','xwoba'];
  const label=(k,pit)=>pit&&fields[k][3]||fields[k][0];
  const unit=k=>['velo','vmax','ev','evM'].includes(k)?'km/h':'';
  const valid=Number.isFinite;
  const played=(p,h)=>h&&!h.pre&&(p.isP?h.outs||h.bf:h.pa);
  const blocked=y=>{const g=spoilG();return !!(g&&spoilYear(g)===y&&!/차전/.test(g.kind||''));};
  const visible=p=>p&&!hideOvr(p);
  const pitchesOf=(p,y)=>p.isP?G.pitchY?.[y]?.[p.id]:batPitchRow(p.id,y);
  const name=(p,y)=>y+'년 '+p.name;
  function clubs(h){
    return [...new Set((h.parts||[h]).map(r=>r.t).filter(t=>t!=null&&G.teams[t]))];
  }
  const clubLabel=(h,y)=>clubs(h).map(t=>tshort(t,y)).join(' · ')||'소속 기록 없음';
  function line(p,y,h){
    const pit=!!p.isP, stats=pctVals(p,h), pool=pctPool(pit,y), qual=pctQual(pit,h);
    const pitch=pitchesOf(p,y), n=pitch?.n||0, defense=pit?null:dzSeason(h);
    const b=bxStats(h,pit), balls=b?.n||0, peers=balls>=40?bxPool(y)[pit?'P':'B']:[];
    const sample=pit?ipStr(h.outs||0)+'이닝':count(h.pa)+'타석', gate=pit?'20이닝':'50타석';
    const m={};
    function add(k,v,rank,size,detail,reason){
      const value=valid(v)?fields[k][1](v):'—', pc=valid(v)&&valid(rank)?rank:null;
      const empty=reason||(!valid(v)?'기록 없음':'비교 부족');
      const note=pc==null?(empty==='비교 부족'?`비교 대상 ${size}명 · 15명부터 표시`:empty):`${size}명 중 ${pc}백분위`;
      m[k]={value,pc,raw:v,label:label(k,pit),unit:unit(k),empty,tip:`${name(p,y)}　${value}${valid(v)?unit(k):''}\n${detail} · ${note}`};
    }
    for(const k of [...seasonKeys(pit),...(pit?[]:[...pitchKeys(false).filter(k=>!BAT_EXTRA[k]),'oaa','drs'])]){
      let detail=sample+' (기준 '+gate+')', reason=qual?'':'표본 부족';
      const v=stats[k], bk={whiffR:'whiff',chaseR:'chase',zc:'zc'}[k];
      if(bk){
        const [,den,min]=BAT_PITCH_METRICS[bk];
        const help={whiffR:'스윙',chaseR:'존 밖 투구',zc:'존 안 스윙'}[k];
        detail=`${help} ${count(pitch?den(pitch):0)}회 · ${min}회와 50타석부터 비교`;
        if(!valid(v))reason=n?'표본 부족':'기록 없음';
      }else if(k==='drs'||k==='oaa'){
        const attempts=(defense?.sb||0)+(defense?.cs||0);
        detail=`${sample} · 수비 기회 ${count(defense?.ch)}회${attempts?' · 도루 시도 '+attempts+'회':''}\n50타석 이상이며 ${k==='oaa'?'수비 기회 40회':'수비 기회 40회 또는 포수 도루 시도 10회'}부터 비교`;
        /* stat-qc 12-17 #3: OAA counts tracked balls only, so a catcher with steal attempts but no chance has no OAA record */
        if(!valid(v))reason=defense&&(k!=='oaa'||defense.ch)?'표본 부족':'기록 없음';
      }else if(k==='kpp'||k==='bbpp')detail+=` · 상대 타자 ${count(h.bf)}명`;
      add(k,v,qual?pctOf(p,k,v,y):null,pool.filter(q=>valid(q[k])).length,detail,reason);
    }
    for(const k of ballKeys(pit)){
      const v=b?.[k], dir=pit&&k!=='gb'?-1:1;
      add(k,v,balls>=40?bxRank(peers,k,v,dir):null,peers.filter(q=>valid(q[k])).length,
        `추적 타구 ${count(balls)}개 (기준 40개)`,!balls?'기록 없음':balls<40?'표본 부족':'');
    }
    if(!pit){
      /* 12-15 zone swing% and first-pitch swing%: ranked among the same pool's batters (50 PA), from the batter pitch ledger */
      const pool=pctPool(false,y);
      for(const k of pitchKeys(false))if(BAT_EXTRA[k]){
        const v=stats[k], [what,unitN]=BAT_EXTRA[k], [,den,min]=BAT_PITCH_METRICS[k];
        const vals=pool.map(q=>q[k]).filter(valid);
        add(k,v,qual&&valid(v)?leaguePercentile(vals,v,1):null,vals.length,`${what} ${count(pitch?den(pitch):0)}${unitN} · ${min}${unitN}와 50타석부터 비교`,!n?'기록 없음':!valid(v)||!qual?'표본 부족':'');
      }
    }
    if(pit){
      const all=Object.values(G.pitchY?.[y]||{});
      for(const k of pitchKeys(true))if(k==='vmax'||k==='zone'){
        const v=k==='vmax'?pitchTypeMax(pitch,'직구'):pitchRowValue(pitch,'zone');
        const vals=all.map(r=>k==='vmax'?pitchTypeMax(r,'직구'):pitchRowValue(r,'zone')).filter(valid);
        const rank=k==='vmax'?pitchTypeMaxPercentile(all,'직구',v):pitchRowPercentile(all,'zone',v);
        const amt=k==='vmax'?pitch?.types?.['직구']?.n:(pitch?.zone||0)+(pitch?.outside||0), min=k==='vmax'?PITCH_VMAX_MIN:PITCH_ROW_METRICS.zone[2];
        add(k,v,rank,vals.length,`${k==='vmax'?'직구':'추적 투구'} ${count(amt)}구 (기준 ${min}구)`,!n?'기록 없음':!valid(v)?'표본 부족':'');
      }else{
        const fast=k==='velo', get=r=>fast?pitchTypeValue(r,'직구',k):pitchStatValue(r,k);
        const v=get(pitch), size=all.filter(r=>valid(get(r))).length;
        const [den,threshold]=PITCH_STAT_METRICS[k], min=fast?PITCH_TYPE_METRICS.velo[2]:threshold;
        const amt=fast?pitch?.types?.['직구']?.n:pitch?.[den];
        const what={velo:'직구',whiff:'스윙',chase:'존 밖 투구',csw:'추적 투구'}[k], suffix=k==='whiff'?'회':'구';
        const rank=fast?pitchTypePercentile(all,'직구',k,v):pitchStatPercentile(all,k,v);
        add(k,v,rank,size,`${what} ${count(amt)}${suffix} (기준 ${min}${suffix})`,!n?'기록 없음':!valid(v)?'표본 부족':'');
      }
    }
    return {p,y,h,pit,m,sample,n,balls,pitch};
  }

  /* The number travels with the end of the bar, including at 0 and 100.
     Low ERA, BB% allowed, opposing contact etc. already rank high upstream. */
  function color(pc){
    const mid=[91,103,120], end=pc<50?[37,101,183]:[196,45,54];
    const w=Math.pow(Math.abs(pc-50)/50,.74);
    return 'rgb('+end.map((v,i)=>Math.round(mid[i]+(v-mid[i])*w)).join(',')+')';
  }
  function bar({pc,empty}){
    if(pc==null)return `<span class="sv-absent">${empty}</span>`;
    return `<span class="sv-track" style="--sv-pc:${pc}%;--sv-tone:${color(pc)}"><i></i><b>${pc}</b></span>`;
  }
  function row(k,list){
    const a=list[0], l=label(k,a.pit), suffix=unit(k);
    // A comparison can straddle the season that changed the thresholds.
    const help=fields[k][2], rules=list.map(x=>typeof help==='function'?help(x.y):help);
    const definition=rules.every(t=>t===rules[0])?rules[0]:rules.map((t,i)=>list[i].y+'년 · '+t).join('\n');
    const tip=[l+'　'+definition+(a.pit&&fields[k][3]?' 투수는 낮을수록 좋습니다.':''),...list.map(x=>x.m[k].tip)].join('\n\n');
    const lab=`<span class="sv-label">${l}</span>`;
    const val=m=>`<strong class="sv-value">${m.value}${suffix&&m.value!=='—'?`<small>${suffix}</small>`:''}</strong>`;
    const side=m=>`<span class="sv-side">${val(m)}${bar(m)}</span>`;
    const body=list.length===2?side(a.m[k])+lab+side(list[1].m[k]):lab+bar(a.m[k])+val(a.m[k]);
    return `<button type="button" class="sv-stat" data-a="svTip" data-v="${k}" data-tip="${esc(tip)}" aria-label="${esc(l+' '+list.map(x=>x.m[k].tip).join(' · ')+' · 계산 기준 보기')}">${body}</button>`;
  }
  function group(title,keys,list,amount,missing){
    const single=list.length===1, annual=!single&&list[0].y!==list[1].y;
    const tag=x=>`<span>${esc(annual?x.y+'년':x.p.name)}${amount?' · '+amount(x):''}</span>`;
    return `<section class="sv-group"><div class="sv-heading">${single?'':tag(list[0])}<h3>${title}</h3>${single?`<span>${amount?amount(list[0]):''}</span>`:tag(list[1])}</div>
      ${missing?`<p class="sv-empty">${missing}</p>`:keys.map(k=>row(k,list)).join('')}</section>`;
  }
  function repertoire(x){
    const types=Object.entries(x.pitch?.types||{}).filter(([,t])=>t?.n>0).sort((a,b)=>b[1].n-a[1].n);
    if(!types.length)return '';
    const peers=Object.values(G.pitchY[x.y]).filter(r=>r?.types);
    const cell=(type,k)=>{
      const v=pitchTypeValue(x.pitch,type,k);
      if(!valid(v))return '<td aria-label="표본 부족">—</td>';
      const pc=pitchTypePercentile(peers,type,k,v);
      return `<td>${fields[k][1](v)}${valid(pc)?`<span class="sv-dot" style="background:${color(pc)}" aria-label="${pc}백분위">${pc}</span>`:''}</td>`;
    };
    const help=`같은 구종을 던져 기준을 채운 투수가 15명 이상이면 수치 옆에 백분위를 붙입니다. 구사율은 전체 ${PITCH_TYPE_METRICS.usage[2]}구, 구속은 ${PITCH_TYPE_METRICS.velo[2]}구, 헛스윙률은 스윙 ${PITCH_TYPE_METRICS.whiff[2]}회, 체이스율은 존 밖 투구 ${PITCH_TYPE_METRICS.chase[2]}구, 존 비율은 ${PITCH_TYPE_METRICS.zone[2]}구, CSW%는 ${PITCH_TYPE_METRICS.csw[2]}구부터 표시합니다. 기준에 못 미치면 —로 표시합니다.\n\nCSW%는 루킹 스트라이크와 헛스윙을 더해 그 구종 투구 수로 나눈 값입니다. 업데이트 전부터 이어진 시즌은 CSW%를 다음 시즌부터 셉니다.`;
    return `<section class="sv-group"><div class="sv-heading"><h3>구종별 비교 ${hiI(help)}</h3><span>색상 칸은 같은 구종의 백분위</span></div>
      <div class="tw"><table class="sv-pitches" aria-label="구종별 투구 기록과 백분위"><thead><tr><th scope="col">구종</th><th scope="col">투구 <small>구사율</small></th><th scope="col">구속 <small>km/h</small></th><th scope="col">헛스윙</th><th scope="col">체이스</th><th scope="col">존</th><th scope="col">CSW</th></tr></thead>
      <tbody>${types.map(([type,t])=>`<tr><th scope="row">${esc(type)}</th><td>${count(t.n)}${valid(pitchTypeValue(x.pitch,type,'usage'))?`<small> ${pct(pitchTypeValue(x.pitch,type,'usage'))}</small>`:''}</td>${['velo','whiff','chase','zone','csw'].map(k=>cell(type,k)).join('')}</tr>`).join('')}</tbody></table></div></section>`;
  }
  function identity(x){
    const {p,h,y}=x, tid=h.t;
    const club=clubs(h).length===1&&tid!=null&&G.teams[tid]?badge(tid,40):'';
    return `<div class="sv-person">${club}<div><strong><span>${y}</span> ${esc(p.name)}</strong>
      <div>${esc(clubLabel(h,y))} · ${x.sample}</div></div></div>`;
  }
  function summary(x){
    const pairs=x.pit?[['평균자책점',x.m.era.value],['탈삼진',x.h.so],['볼넷',x.h.bb]]:[['OPS',x.m.ops.value],['홈런',x.h.hr],['볼넷',x.h.bb]];
    return `<div class="sv-summary">${pairs.map(([k,v])=>`<div>${k}<b>${v??'—'}</b></div>`).join('')}</div>`;
  }
  function insight(a,b){
    const keys=a.pit?['kpp','bbpp','whiff','chase','velo','ev','hh','brl','xba']:['obp','iso','kp','bbp','whiffR','chaseR','ev','hh','brl','xba','drs'];
    const validKeys=keys.filter(k=>a.m[k].pc!=null&&(!b||b.m[k].pc!=null));
    if(validKeys.length<2)return '';
    let title,labels;
    if(b){
      const diff=k=>Math.abs(b.m[k].pc-a.m[k].pc);
      const show=validKeys.filter(diff).sort((i,j)=>diff(j)-diff(i)).slice(0,2);
      if(!show.length)return '';
      const year=a.y!==b.y;
      title=year?'두 시즌의 변화':'차이가 큰 지표';
      labels=show.map(k=>`${label(k,a.pit)} <b>${a.m[k].value}${unit(k)} ${year?'→':'·'} ${b.m[k].value}${unit(k)}</b> (${a.m[k].pc} ${year?'→':'·'} ${b.m[k].pc}백분위)`);
    }else{
      validKeys.sort((i,j)=>a.m[j].pc-a.m[i].pc);
      const lo=validKeys[validKeys.length-1],hi=validKeys[0];
      if(a.m[hi].pc===a.m[lo].pc)return '';
      title='눈여겨볼 점';
      labels=[hi,lo].map(k=>`${label(k,a.pit)} <b>${a.m[k].value}${unit(k)}</b> (${a.m[k].pc}백분위)`);
    }
    return `<div class="sv-note"><strong>${title}</strong>${labels.map(l=>`<span>${l}</span>`).join('')}</div>`;
  }
  // A conversation must never restore a report that the player cannot open.
  function forReview(p,y){
    if(!visible(p)||!Number.isInteger(y)||y>G.year||blocked(y)||estSeasonY(y))return null;
    const h=seasonTotal(p,y,'1군');
    return played(p,h)?line(p,y,h):null;
  }
  function chart(list,voice){
    const [a,b]=list, pit=a.pit;
    const box=group('시즌 성적',seasonKeys(pit),list,x=>pit?'상대 '+count(x.h.bf)+'명':x.sample);
    const pitches=group(pit?'투구 분석':'선구안',pitchKeys(pit),list,x=>'추적 '+count(x.n)+'구',
      !list.some(x=>x.n)&&'한 구씩 추적한 투구 기록이 없습니다.');
    const balls=group(pit?'허용한 타구':'타구의 질',ballKeys(pit),list,x=>'타구 '+count(x.balls)+'개',
      !list.some(x=>x.balls)&&'속도와 발사각을 기록한 타구가 없습니다.');
    const rest=pit?(b?'':repertoire(a)):group('수비',['oaa','drs'],list);
    const note=insight(a,b), beside=pit&&!!rest;
    const help='원 안의 80은 그해 리그 상위 약 20%입니다. 가운데 선은 50입니다. 평균자책점처럼 낮을수록 좋은 기록도 상위일수록 빨간색에 가까워집니다.\n\n같은 해 1군 정규시즌에서 지표별 기준을 채운 선수가 15명 이상이면 비교합니다. 같은 수치에는 가운데 순위를 줍니다.\n\n투구 분석과 선구안은 한 구씩 추적한 타석만 반영합니다. 타구의 질은 추적 타구 40개부터 비교합니다. 세부 기록이 없는 시즌은 추정치로 채우지 않습니다.';
    return `<section class="card sv-card nolink${b?' sv-duo':''}" aria-label="서번트 리포트">
      <div class="sv-identity">${identity(a)}${b?identity(b):summary(a)}</div>
      ${voice?savantStaff.panel(list,voice):''}
      <div class="sv-guide"><div><b>리그 백분위</b> ${hiI(help)} <span>지표를 누르면 계산 기준이 열립니다</span></div>
        <div class="sv-legend"><span>하위</span><i></i>중간 50<span>상위</span></div></div>
      <div class="sv-columns"><div>${box}${pitches}${beside?note:''}</div><div>${balls}${rest}</div></div>
      ${beside?'':note}</section>`;
  }

  function pickList(key,title,current,items,empty){
    return `<select class="ui-ctl sv-${key}" data-a="svPick" data-v="${key}" aria-label="${title}"${!items.length?' disabled':''}>
      ${empty?`<option value="">${esc(empty)}</option>`:''}
      ${items.map(([v,l])=>`<option value="${v}"${String(v)===String(current)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  }
  /* Only active profiles with a public line in the chosen season. Use the
     clubs in that line, not today's employer. Never select a player by name. */
  function candidates(p,y){
    const rows=[];
    for(const q of Object.values(G.players)){
      if(q.id===p.id||!!q.isP!==!!p.isP||!visible(q))continue;
      const h=seasonTotal(q,y,'1군');
      if(!played(q,h))continue;
      rows.push({q,h,ids:clubs(h),amount:(p.isP?h.outs:h.pa)||0});
    }
    return rows;
  }
  const pageKey='svOpponents';
  const firstPage=()=>{(UI.pg??={})[pageKey]=0;};
  function results(p,y,s,rows){
    const clean=v=>String(v).normalize('NFC').toLowerCase().replace(/\s/g,'');
    const query=clean(s.query||'');
    const options=rows.filter(r=>(!s.club||r.ids.includes(+s.club))&&clean(r.q.name).includes(query))
      .sort((a,b)=>b.amount-a.amount||a.q.name.localeCompare(b.q.name,'ko')||a.q.id-b.q.id);
    if(!options.length)return '<p class="sv-empty" role="status">조건에 맞는 선수가 없습니다. 이름이나 구단을 바꿔 보세요.</p>';
    const page=pager(pageKey,options,innerWidth>1240?18:innerWidth>=820?10:6);
    const choice=({q,h,amount})=>{
      const sample=p.isP?ipStr(amount)+'이닝':count(amount)+'타석';
      const value=p.isP?'ERA '+(amount?decimal(pRate(h).era):'—'):'OPS '+fmt3(bRate(h).ops);
      return `<button class="btn sv-candidate" type="button" data-a="svPlayer" data-v="${q.id}" aria-pressed="${String(q.id)===s.other}">
        <span><b>${esc(q.name)}</b> ${esc(clubLabel(h,y))} · ${sample}</span><strong>${value}</strong></button>`;
    };
    return `<div class="row between"><span role="status">${options.length}명 · ${p.isP?'이닝':'타석'} 순</span>${page.bar}</div>
      <div class="sv-candidates">${page.items.map(choice).join('')}</div>`;
  }
  function opponents(p,y,s){
    const rows=candidates(p,y);
    if(!rows.length)return {message:'이 시즌에 비교할 다른 '+(p.isP?'투수':'타자')+'가 없습니다.'};
    const chosen=rows.find(({q})=>String(q.id)===s.other);
    const html=chosen?`<button type="button" class="btn small" data-a="svChange" aria-expanded="${!!s.edit}">${s.edit?'선택 닫기':'선수 바꾸기'}</button>`:'';
    const second=chosen&&line(chosen.q,y,chosen.h);
    if(chosen&&!s.edit)return {html,second};
    const teams=[...new Set(rows.flatMap(r=>r.ids))].sort((a,b)=>a-b).map(t=>[t,tshort(t,y)]);
    const panel=`<section class="sv-picker card nolink" data-pg="${pageKey}" aria-label="비교할 선수 선택">
      <div class="sv-find"><b>${esc(p.name)} · ${y}년 비교 상대${chosen?'　현재 '+esc(chosen.q.name):''}</b>
      ${pickList('club','비교 구단',s.club,teams,'구단 전체')}
      <input type="search" class="ui-ctl" aria-label="비교할 선수 이름 검색" data-a="svSearch" placeholder="선수 이름 검색" value="${esc(s.query||'')}" autocomplete="off"></div>
      <div class="sv-results">${results(p,y,s,rows)}</div></section>`;
    return {html,second,panel};
  }
  /* Do not replace the input or interrupt keyboard composition while typing. */
  function search(el){
    const box=el.closest('.sv-picker')?.querySelector('.sv-results'),p=G.players[UI.sheet],s=UI._svCompare;
    if(!box||!visible(p)||s?.id!==p.id||s.mode!=='players')return;
    const {y}=analysisSeasons(p);
    if(blocked(y))return;
    s.query=el.value;firstPage();
    box.innerHTML=results(p,y,s,candidates(p,y));
  }
  function seasons(p,y,years,s){
    const opts=years.filter(z=>z!==y&&!estSeasonY(z)&&!blocked(z)&&played(p,seasonCounts(p,z,'1군')));
    const tracked=opts.filter(z=>pitchesOf(p,z)?.n);
    const preferred=tracked.length?tracked:opts;
    const target=opts.includes(+s.year)?+s.year:preferred.find(z=>z<y)??preferred.at(-1);
    const html=pickList('year','비교 시즌',target,opts.map(z=>[z,z+'년과 비교']),opts.length?'':'비교 시즌 없음');
    const second=target!=null&&line(p,target,seasonTotal(p,target,'1군'));
    return {html,second,message:'비교할 다른 시즌의 1군 기록이 없습니다.'};
  }
  function report(p){
    const {years,y}=analysisSeasons(p), h=seasonTotal(p,y,'1군');
    const s=UI._svCompare?.id===p.id?UI._svCompare:{mode:'one'};
    const empty=blocked(y)?'보던 중계를 마치면 이 시즌의 리포트를 볼 수 있습니다.':
      estSeasonY(y)||h?.pre?'게임 시작 전 추정 기록입니다. 실제 경기 기록이 있는 시즌을 고르세요.':
      !played(p,h)?'이 시즌의 1군 정규시즌 기록이 없습니다.':'';
    const other=empty||s.mode==='one'?null:s.mode==='players'?opponents(p,y,s):seasons(p,y,years,s);
    const list=empty||other?.panel&&!other.second?[]:[line(p,y,h)];
    if(other?.second)list.push(other.second);
    if(s.mode==='years')list.sort((a,b)=>a.y-b.y);
    const modes=[['one','한 명 보기'],['players','선수 비교'],['years','시즌 비교']];
    const selector=pickList('base','기준 시즌',y,years.map(z=>[z,z+' 시즌'+(estSeasonY(z)?' · 추정':'')]));
    const canAsk=list.length&&!G.unemp&&team(G.user);
    const staff=canAsk?`<button type="button" class="btn small sv-staff-btn" data-a="svVoice" data-v="toggle" aria-expanded="${!!s.voice}">스태프 의견 <span aria-hidden="true">${s.voice?'▴':'▾'}</span></button>`:'';
    const controls=`<div class="sv-tools">
      <h2 class="sec">서번트 리포트</h2>
      <div class="seg sv-modes" role="group" aria-label="리포트 보기 방식">${modes.map(([v,l])=>`<button type="button" class="${s.mode===v?'on':''}" data-a="svMode" data-v="${v}" aria-pressed="${s.mode===v}">${l}</button>`).join('')}</div>
      <div class="sv-picks">${selector}${other?.html||''}</div>
      <div class="sv-actions">${staff}<button type="button" class="btn small" data-a="svView" data-v="original">기존 분석</button></div>
    </div>`;
    const msg=empty||other&&!other.second&&other.message;
    return `<div class="sv-report" data-inline-help>${controls}${other?.panel||''}${msg?`<p class="sv-message" role="status">${msg}</p>`:''}${list.length?chart(list,canAsk&&s.voice):''}</div>`;
  }
  function tab(p){
    if(!visible(p))return playerAnalysisTab(p);
    if(enabled)return report(p);
    return playerAnalysisTab(p,'<button type="button" class="btn small" data-a="svView" data-v="report">서번트 리포트</button>');
  }
  /* The phone profile is above its tabs. Keep the tabs in reach while
     bringing the report past the sticky Back/Next bar, inside the sheet. */
  function align(){
    if(innerWidth>=820||!enabled)return;
    const host=sheetScrollHost(), tools=host?.querySelector('.sv-tools');
    if(!tools)return;
    const tabs=host.querySelector('.ptabs'), bar=host.querySelector('.detail-navigation');
    const top=(tabs?.getClientRects().length?tabs:tools).getBoundingClientRect().top;
    const offset=bar&&getComputedStyle(bar).position==='sticky'?bar.getBoundingClientRect().height:0;
    sheetScrollTo(sheetScrollY()+(top-host.getBoundingClientRect().top-offset)/uiZ()-8);
  }
  function switchView(on){
    enabled=on;
    try{localStorage.setItem(pref,on?'1':'0');}catch{}
    renderSheet();
    const toggle=document.querySelector('#sheet [data-a="svView"]');
    if(toggle)toggle.focus({preventScroll:true});
    align();
  }
  function pick(k,v){
    const p=G.players[UI.sheet];
    if(!enabled||UI.ptab!=='analysis'||!visible(p))return;
    const s=UI._svCompare?.id===p.id?UI._svCompare:{id:p.id,mode:'one'};
    if(k==='mode'){s.mode=v;s.edit=false;firstPage();}
    else if(k==='base'){
      const {years,y}=analysisSeasons(p);
      if(!years.includes(+v))return;
      if(s.mode==='years'&&+v===+s.year)s.year=y;
      UI.analysisY=+v;
      s.club=s.other=s.query='';firstPage();
    }else if(k==='club'){s.club=v;firstPage();}
    else if(k==='edit'){s.edit=!s.edit;s.query=s.club='';firstPage();}
    else if(k==='other'){s.other=v;s.edit=false;}
    else if(k==='year')s.year=+v;
    else if(k==='voice')s.voice=v==='toggle'?(s.voice?'':'auto'):v;
    UI._svCompare=s;
    renderSheet();
    if(k==='voice'){
      const target=document.querySelector(v==='toggle'?'#sheet .sv-staff-btn':'#sheet .sv-voices [aria-pressed="true"]');
      target?.focus({preventScroll:true});
    }
    if(k==='other'||k==='mode'||k==='edit')align();
  }
  return {tab,switchView,pick,align,search,forReview};
})();
