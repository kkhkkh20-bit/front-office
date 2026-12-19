/* Read-only league records. Imported and pre-start rating estimates never enter these tables. */
const STX_LEVELS={'1군':'1군',퓨처스:'퓨처스리그'};
const STX_TABS={bat:'타격',pit:'투구',def:'수비',run:'주루',pitch:'투구 세부'};
const stxRatio=(n,d)=>Number.isFinite(n)&&d>0?n/d:null;
const stxObpDen=h=>(h.ab||0)+(h.bb||0)+(h.hbp||0)+(h.sf||0);
const stxFly=h=>h.qp?.[0]&&h.bf>0
  ?stxRatio((h.qp[9]||0)+(h.qp[10]||0),h.qp[0])*Math.max(0,h.bf-(h.bb||0)-(h.hbp||0)-(h.so||0))
  :null;

function stxSum(lines,y,lvl){
  const h={y,lvl,t:lines.at(-1)?.t};
  for(const line of lines)addTo(h,line);
  h.fd=fdMerge(lines.map(x=>x.fd));
  bxMergeTot(h,lines);
  return h;
}
function stxSources(lvl='1군'){
  const live=Object.values(G.players), farm=lvl==='퓨처스';
  const archived=Object.entries(G.arch||{}).filter(([id,a])=>a&&!G.players[id]).map(([,a])=>{
    const p=archP(a);
    if(farm&&archFuturesRows(a).length)p.hist=p.hist.concat(archFuturesRows(a).map(r=>Object.assign({lvl:'퓨처스'},archFull(r))));
    return p;
  });
  return live.concat(archived).flatMap(p=>[p,twOther(p,farm)].filter(Boolean));
}
const stxRecorded=h=>!h.pre&&!h.y2&&h.src!=='import'&&(h.lvl==='1군'||h.lvl==='퓨처스'&&!(h.qe>0)); /* review10 12-12: a futures line holding weekly rating estimates (qe, old saves where the futures league opened mid-season) cannot be split from its real games, so it stays out of player and league tables */
function stxFarmRecorded(y){ return flYearReal(y); }
function stxSeason(sources,y,lvl){
  if(lvl==='퓨처스'&&!stxFarmRecorded(y))return [];
  return sources.flatMap(p=>{
    const lines=(p.hist||[]).filter(h=>h.y===y&&h.lvl===lvl&&stxRecorded(h));
    return lines.length?[{p,lines}]:[];
  });
}
function stxLeague(rows,y,lvl){
  const all=lvl==='1군'?y1Rows(y).filter(x=>!x.h.pre):rows.flatMap(({p,lines})=>lines.map(h=>({isP:p.isP,h})));
  const batting=all.filter(x=>!x.isP).map(x=>x.h);
  if(lvl==='퓨처스'&&stxFarmRecorded(y)&&G.futGone?.[y])batting.push(G.futGone[y]);
  const arms=all.filter(x=>x.isP).map(x=>x.h);
  const bat=stxSum(batting,y,lvl), pit=stxSum(arms,y,lvl);
  const pa=sum(batting.map(h=>h.pa??stxObpDen(h)));
  const woba=wobaOf(bat), obp=stxObpDen(bat)?obpOf(bat):null;
  const validFly=arms.map(h=>[h,stxFly(h)]).filter(([,f])=>f!=null);
  const era=stxRatio(27*(pit.er||0),pit.outs);
  const fipRaw=stxRatio(3*fipEvents(pit),pit.outs);
  const saved=lvl==='퓨처스'&&stxFarmRecorded(y)?G.futWar?.[y]:null;
  const safeFip=saved?.v>=2&&Number.isFinite(saved.fipC)?saved.fipC:era==null?null:era-fipRaw;
  const bases=(bat.h||0)+(bat.d||0)+2*(bat.tr||0)+3*(bat.hr||0)+(bat.bb||0)+(bat.hbp||0)+(bat.sb||0);
  const sbValue=stxRatio(bat.r||0,bases), csCost=stxRatio(bat.r||0,pit.outs);
  const attempts=(bat.sb||0)+(bat.cs||0);
  return {woba,scale:woba>0&&obp>0?wobaRunScale(woba/obp,warSeasonV(y,lvl)):null,rpa:stxRatio(bat.r||0,pa),
    fipC:safeFip,era,hrfb:stxRatio(sum(validFly.map(([h])=>h.hr||0)),sum(validFly.map(([,f])=>f))),
    sbValue,csCost:sbValue!=null&&csCost!=null?sbValue+csCost:null,
    sbRate:stxRatio(bat.sb||0,attempts)};
}
/* Observed home/road scoring environments, neutralized halfway for a season split across home and away. */
function stxPark(tid,y,lvl){
  if(lvl!=='1군'||G.sea?.y!==y)return 1;
  let hg=0,ag=0,hr=0,ar=0;
  for(const g of G.sea.tl?.[tid]||[]){
    if(g[3]){ hg++; hr+=g[1]+g[2]; }
    else { ag++; ar+=g[1]+g[2]; }
  }
  return hg&&ag&&hr>0&&ar>0?(1+(hr/hg)/(ar/ag))/2:1;
}
function stxWrc(h,L,park=1){
  const w=wobaOf(h);
  return w!=null&&L.scale>0&&L.rpa>0&&h.pa>0
    ?100*(1+(w-L.woba)/(L.scale*L.rpa)+1-park):null;
}
function stxBat(h,L,lines,parks){
  const r=bRate(h), q=bxStats(h,false);
  const pa=sum(lines.map(x=>x.pa||0));
  const park=pa?sum(lines.map(x=>(x.pa||0)*(parks.get(x.t)||1)))/pa:1;
  return {g:h.g||0,pa:h.pa||0,ab:h.ab||0,avg:h.ab?r.avg:null,obp:stxObpDen(h)?r.obp:null,slg:h.ab?r.slg:null,
    ops:h.ab&&stxObpDen(h)?r.ops:null,hr:h.hr||0,rbi:h.rbi||0,sb:h.sb||0,woba:wobaOf(h),
    wrc:stxWrc(h,L,park),iso:h.ab?r.slg-r.avg:null,
    babip:stxRatio((h.h||0)-(h.hr||0),(h.ab||0)-(h.so||0)-(h.hr||0)+(h.sf||0)),
    kPct:stxRatio(h.so||0,h.pa),bbPct:stxRatio(h.bb||0,h.pa),ev:q?.ev,la:q?.la,hard:q?.hh};
}
function stxArm(h,L){
  const r=pRate(h), x=stxFly(h), q=bxStats(h,true);
  const fip=h.outs&&L.fipC!=null?3*fipEvents(h)/h.outs+L.fipC:null;
  return {g:h.g||0,gs:h.gs||0,ip:h.outs||0,era:h.outs?r.era:null,wl:h.w||0,
    wlText:`${h.w||0}-${h.l||0}`,sv:h.sv||0,hld:h.hld||0,fip,
    xfip:fip!=null&&x!=null&&L.hrfb!=null?fip+39*(x*L.hrfb-(h.hr||0))/h.outs:null,
    k9:h.outs?r.k9:null,bb9:h.outs?r.bb9:null,hr9:stxRatio((h.hr||0)*27,h.outs),
    kPct:stxRatio(h.so||0,h.bf),bbPct:stxRatio(h.bb||0,h.bf),whip:h.outs?r.whip:null,gb:q?.gb};
}
/* pos: one position (LF/CF/RF also as OF) or null for the whole season line (DRS 12-12) */
const STX_DPOS=['C','1B','2B','3B','SS','LF','CF','RF'];
function stxField(h,pos){
  const d=G.bxLg?.[h.y]?.[h.lvl];
  const t0=d?dzSeason(h):null;
  const want=r=>!pos||r.pos===pos||pos==='OF'&&BP_OF[r.pos];
  const R=t0?t0.rows.filter(want):[];
  const S=k=>R.reduce((s,r)=>s+(r[k]||0),0);
  const t=t0&&R.length?{rows:R,ch:S('ch'),ad:S('ad'),sb:S('sb'),cs:S('cs'),oaa:S('oaa'),runs:S('runs'),drs:S('drs'),rng:S('rng'),err:S('err'),dpr:S('dpr'),darm:S('darm'),cr:S('cr'),
    pos:R.slice().sort((a,b)=>b.ch+(b.sb+b.cs)*3-a.ch-(a.sb+a.cs)*3)[0].pos}:null;
  const hasExpected=t?.rows.some(r=>r.ch>0)&&t.rows.every(r=>!r.ch||d.d?.[r.pos]);
  const F=Object.entries(h.fd||{}).filter(([k])=>!pos||k===pos||pos==='OF'&&BP_OF[k]).map(([,x])=>x);
  const scored=hasExpected||t&&!t.ch&&(t.ad||t.sb||t.cs);
  if(pos&&!t&&!F.length)return null;
  return {pos:t?POSS[t.pos]||t.pos:null,ip:F.length?sum(F.map(x=>x.o||0)):null,e:F.length?sum(F.map(x=>x.e||0)):!pos&&h.g?h.e||0:null,
    oaa:hasExpected?t.oaa:null,frv:scored?t.runs:null,drs:scored?t.drs:null,
    rng:hasExpected?t.rng:null,err:hasExpected?t.err:null,dpr:hasExpected?t.dpr:null,darm:t&&t.ad?t.darm:null,cr:t&&t.sb+t.cs?t.cr:null};
}
function stxRunning(h,L){
  const sb=h.sb||0,cs=h.cs||0;
  return {sb,cs,bsr:L.sbValue==null||L.csCost==null||L.sbRate==null?null:
    sb*L.sbValue-cs*L.csCost-(sb+cs)*(L.sbRate*L.sbValue-(1-L.sbRate)*L.csCost)};
}
function stxPitch(row,names){
  const n=row?.n;
  const both=Number.isFinite(row?.called)&&Number.isFinite(row?.whiffs);
  const values={n:n>0?n:null,whiff:stxRatio(row?.whiffs,row?.swings),chase:stxRatio(row?.chases,row?.outside),
    zone:stxRatio(Number.isFinite(row?.outside)?n-row.outside:null,n),
    csw:stxRatio(both?row.called+row.whiffs:null,n)};
  for(const name of names){
    const t=row?.types?.[name];
    values['usage:'+name]=t?.n>0?stxRatio(t.n,n):null;
    values['speed:'+name]=stxRatio(t?.velo,t?.n);
  }
  return values;
}
function stxLedger(p,y,lvl,tid,lines){
  if(lvl!=='1군'||tid!=null&&lines.some(h=>h.t!==tid))return null;
  return (p.isP?G.pitchY:G.batPY)?.[y]?.[p.id]||null;
}
function stxGames(tid,y,lvl){
  if(lvl==='1군')return tgp(tid,y);
  return flClubGames(tid,y); /* live G.fl, else the stored season summary G.flHist (92b) */
}
function stxLineTeam(p,h,lvl){ return lvl==='퓨처스'?flLineClub(p,h):h.t; }
function stxClubName(t,y){ return t===FL_SM?'상무':tshort(t,y); }
function stxQualified(h,p,lines,tid,y,lvl){
  const weight={};
  for(const x of lines){ const t=stxLineTeam(p,x,lvl); if(t!=null)weight[t]=(weight[t]||0)+(p.isP?x.outs||0:x.pa||0); }
  const key=Object.keys(weight).sort((a,b)=>weight[b]-weight[a]||(a===FL_SM)-(b===FL_SM)||a-b)[0];
  const club=tid??(key===FL_SM?FL_SM:Number(key));
  const games=stxGames(club,y,lvl);
  return games>0&&(p.isP?h.outs>=3*games:h.pa>=Math.round(3.1*games));
}

const STX_COLS={
  bat:[['g','G'],['pa','PA'],['ab','AB'],['avg','AVG','r3'],['obp','OBP','r3'],['slg','SLG','r3'],['ops','OPS','r3'],
    ['hr','HR'],['rbi','RBI'],['sb','SB'],['woba','wOBA','r3'],['wrc','wRC+','int'],['iso','ISO','r3'],
    ['babip','BABIP','r3'],['kPct','K%','pct'],['bbPct','BB%','pct'],['ev','타구속도','velo'],
    ['la','발사각','angle'],['hard','강한 타구%','pct']],
  pit:[['g','G'],['gs','GS'],['ip','IP','ip'],['era','ERA','r2'],['wl','W-L','wl'],['sv','SV'],['hld','HLD'],
    ['fip','FIP','r2'],['xfip','xFIP 근사','r2'],['k9','K/9','r2'],['bb9','BB/9','r2'],['hr9','HR/9','r2'],
    ['kPct','K%','pct'],['bbPct','BB%','pct'],['whip','WHIP','r2'],['gb','GB%','pct']],
  def:[['pos','포지션','txt'],['oaa','OAA','r1'],['drs','DRS','r1'],['rng','범위 득점','r1'],['err','실책 득점','r1'],['dpr','병살 득점','r1'],['darm','송구 득점','r1'],['cr','도루 저지 득점','r1'],
    ['frv','FRV','r1'],['ip','수비 이닝','ip'],['e','실책']],
  run:[['sb','도루'],['cs','도루 실패'],['bsr','주루 득점','r1']],
  pitch:[['n','집계 투구'],['whiff','헛스윙%','pct'],['chase','체이스%','pct'],['zone','존%','pct'],['csw','CSW%','pct']]
};
const STX_LOW=new Set(['name','club','era','fip','xfip','bb9','hr9','whip','e']);
const STX_DEFAULT={bat:'ops',pit:'era',def:'oaa',run:'sb',pitch:'n'};
function stxDisplay(v,fmt){
  if(fmt==='txt')return v==null?'-':esc(String(v));
  if(!Number.isFinite(v))return '-';
  if(fmt==='ip')return ipStr(v);
  if(fmt==='pct')return (v*100).toFixed(1)+'%';
  if(fmt==='velo')return v.toFixed(1)+' km/h';
  if(fmt==='angle')return v.toFixed(1)+'°';
  if(fmt==='r3')return fmt3(v);
  if(fmt==='r2')return v.toFixed(2);
  if(fmt==='r1')return v.toFixed(1);
  return fmt==='int'?String(Math.round(v)):String(v);
}
const stxHas=v=>typeof v==='string'||Number.isFinite(v);
function stxSortRows(rows,k,dir){
  return rows.slice().sort((a,b)=>{
    const x=a[k],y=b[k],hx=stxHas(x),hy=stxHas(y);
    const order=hx&&hy?dir*(typeof x==='string'?x.localeCompare(y,'ko'):x-y):Number(hy)-Number(hx);
    return order||a.name.localeCompare(b.name,'ko')||a.id-b.id;
  });
}
/* 12-18: rank by the current sort column (1,2,2,4). league = the unfiltered league rows (same tab/qualifier), so a club filter keeps league ranks;
   a row's own league line is left out of the count. Empty values get no rank. */
function stxCmp(x,y){
  if(typeof x==='string')return x.localeCompare(y,'ko');
  return Math.abs(x-y)<=1e-9*Math.max(1,Math.abs(x),Math.abs(y))?0:x-y;
}
function stxRanked(rows,league,k,dir){
  const better=(a,b)=>dir*stxCmp(a,b)<0;
  const vals=league.filter(r=>stxHas(r[k])).map(r=>r[k]).sort((a,b)=>dir*stxCmp(a,b));
  const own=new Map(league.filter(r=>stxHas(r[k])).map(r=>[r.id,r[k]]));
  return stxSortRows(rows,k,dir).map(r=>{
    const v=r[k];
    if(!stxHas(v))return {...r,rank:null};
    let lo=0,hi=vals.length;
    while(lo<hi){ const m=(lo+hi)>>1; if(better(vals[m],v))lo=m+1; else hi=m; }
    return {...r,rank:1+lo-(own.has(r.id)&&better(own.get(r.id),v)?1:0)};
  });
}
function stxSelect(key,label,choices,current){
  const selected=choices.find(([v])=>String(v)===String(current))||choices[0];
  return `<label class="stx-select"><span>${label}</span><span class="stx-value" aria-hidden="true">${esc(selected?.[1]||'')}</span><select data-a="stxSelect" data-k="${key}" aria-label="${label}">${choices.map(([v,name])=>
    `<option value="${esc(String(v))}"${String(v)===String(current)?' selected':''}>${esc(name)}</option>`).join('')}</select></label>`;
}
function stxModel(sources,y,lvl,tab,side,tid,qual,dpos){
  const S=stxSeason(sources,y,lvl);
  const league=stxLeague(S,y,lvl);
  const isP=tab==='pit'||tab==='pitch'&&side==='pit';
  const parks=new Map(S.flatMap(({lines})=>lines.map(h=>h.t)).filter(t=>t!=null)
    .filter((t,i,L)=>L.indexOf(t)===i).map(t=>[t,stxPark(t,y,lvl)]));
  const types=new Map();
  if(tab==='pitch'&&isP&&lvl==='1군'){
    for(const row of Object.values(G.pitchY?.[y]||{}))for(const [name,t] of Object.entries(row.types||{}))
      if(t.n>0)types.set(name,(types.get(name)||0)+t.n);
  }
  const names=[...types.keys()].sort((a,b)=>types.get(b)-types.get(a));
  const grouped=new Map();
  if(tab==='def'){
    for(const {p,lines} of S){
      const prev=grouped.get(p.id);
      grouped.set(p.id,{p:prev?.p||p,lines:(prev?.lines||[]).concat(lines)});
    }
  }
  const rows=[];
  for(const {p,lines} of tab==='def'?grouped.values():S){
    if(tab!=='def'&&!!p.isP!==isP)continue;
    const chosen=tid==null?lines:lines.filter(h=>stxLineTeam(p,h,lvl)===tid);
    if(!chosen.length)continue;
    const h=stxSum(chosen,y,lvl);
    if(tab==='def'&&!h.fd&&!h.dz&&!(h.e>0))continue;
    if(qual&&!stxQualified(h,p,chosen,tid,y,lvl))continue;
    const clubs=[...new Set(chosen.map(h=>stxLineTeam(p,h,lvl)).filter(t=>t!=null))];
    const club=clubs.map(t=>stxClubName(t,y)).join(' · ')||'-';
    const values=tab==='bat'?stxBat(h,league,chosen,parks):tab==='pit'?stxArm(h,league):tab==='def'?stxField(h,dpos):
      tab==='run'?stxRunning(h,league):stxPitch(stxLedger(p,y,lvl,tid,lines),names);
    if(!values)continue;
    rows.push(Object.assign({id:p.id,name:p.name,club,me:!G.unemp&&G.user!=null&&clubs.includes(G.user)},values));
  }
  const extra=names.flatMap(n=>[['usage:'+n,n+' 비율','pct'],['speed:'+n,n+' 평균 구속','velo']]);
  return {rows,league,cols:STX_COLS[tab].concat(extra),clubs:[...new Set(S.flatMap(({p,lines})=>lines.map(h=>stxLineTeam(p,h,lvl))))].filter(t=>t!=null).sort((a,b)=>(a===FL_SM)-(b===FL_SM)||a-b)};
}
function stxTable(tab,cols,rows,league=rows,rankTip=''){
  const available=[['club','구단','club'],...cols], id='stats:'+tab+(tab==='pitch'?':'+(UI.stx?.side==='bat'?'bat':'pit'):''), defaults=available.map(c=>c[0]);
  const control=rcolControl(id,available,defaults,'선수 이름');
  cols=rcolResolve(id,available,defaults).map(k=>available.find(c=>c[0]===k));
  const requested=UI.ls?.[tab],all=[['name','선수'],...cols];
  const visible=k=>all.some(c=>c[0]===k);
  const k=visible(requested?.k)?requested.k:visible(STX_DEFAULT[tab])?STX_DEFAULT[tab]:'name';
  const state={dir:requested?.k===k&&(requested.dir===1||requested.dir===-1)?requested.dir:STX_LOW.has(k)?1:-1};
  const sorted=stxRanked(rows,league,k,state.dir);
  const heads=`<th scope="col" class="stx-rank"><span aria-label="순위">#</span>${rankTip?hiI(rankTip):''}</th>`+all.map(([key,label])=>`<th scope="col"${key===k?` aria-sort="${state.dir>0?'ascending':'descending'}"`:''}>
    <button type="button" data-a="stxSort" data-v="${esc(key)}">${esc(label)}${key===k?(state.dir>0?' ▲':' ▼'):''}</button></th>`).join('');
  const body=sorted.map(r=>`<tr${r.me?' class="me"':''}><td class="stx-rank">${r.rank??'-'}</td><th scope="row"><button class="lnk" data-a="player" data-v="${r.id}">${esc(r.name)}</button></th>
    ${cols.map(([key,,fmt])=>`<td class="${key===k?'stx-key':''}">${fmt==='club'?esc(r.club):fmt==='wl'?r.wlText:stxDisplay(r[key],fmt)}</td>`).join('')}</tr>`).join('');
  return {control,table:`<div class="stx-scroll" tabindex="0" role="region" aria-label="${STX_TABS[tab]} 표"><table class="stx-table"><thead><tr>${heads}</tr></thead>
    <tbody>${body||`<tr><td colspan="${all.length+1}" class="stx-empty">선택한 조건에 해당하는 경기 기록이 없습니다.</td></tr>`}</tbody></table></div>`};
}
function statsTableView(tab){
  const f=UI.stx||{}, lvl=STX_LEVELS[f.lvl]?f.lvl:'1군', sources=stxSources(lvl);
  const years=[...new Set([G.year,...sources.flatMap(p=>(p.hist||[]).filter(stxRecorded).map(h=>h.y))])]
    .filter(y=>Number.isInteger(y)&&!estSeasonY(y)).sort((a,b)=>b-a);
  const defaultY=years.includes(statY())?statY():years[0];
  const y=years.includes(f.y)?f.y:defaultY, side=f.side==='bat'?'bat':'pit';
  const isPitch=tab==='pitch', isP=tab==='pit'||isPitch&&side==='pit';
  const showQual=tab!=='def';
  const want=lvl==='퓨처스'&&f.team===FL_SM?FL_SM:/^\d+$/.test(f.team)?+f.team:null;
  const dpos=tab==='def'&&(STX_DPOS.includes(f.dpos)||f.dpos==='OF')?f.dpos:null;
  const qual=showQual&&!!f.qual;
  const all=stxModel(sources,y,lvl,tab,side,null,qual,dpos), selected=all.clubs.includes(want)?want:null;
  const M=selected==null?all:stxModel(sources,y,lvl,tab,side,selected,qual,dpos), leagueRows=all.rows;
  const rankTip='#은 지금 정렬한 열 기준 순위(같은 값은 같은 순위)입니다. 구단을 골라도 리그 전체 순위이며, '+
    (qual?'규정 '+(isP?'이닝':'타석')+'을 채운 선수 안에서 매깁니다.':'규정 '+(isP?'이닝':'타석')+' 미달 선수도 포함합니다.');
  const teamOptions=[['all','전체'],...M.clubs.map(t=>[t,stxClubName(t,y)])];
  const notes={
    bat:'wRC+는 해당 시즌 리그 득점과 가중출루율을 기준으로 계산합니다. 홈·원정 득점 표본이 있는 구장은 보정합니다. 강한 타구는 '+bxHardMin(y)+' km/h 이상입니다.',
    pit:'FIP 상수는 해당 시즌 리그 ERA에 맞춥니다. xFIP 근사는 추적된 뜬공 비율과 리그의 뜬공당 홈런을 사용합니다.',
    def:'OAA와 DRS, FRV는 같은 시즌의 추적 수비에서 계산합니다. DRS는 같은 시즌·같은 포지션 리그 평균 야수보다 막아 낸 실점입니다. 범위(실책도 잡은 타구로 셈) + 실책 + 병살(내야) + 송구(외야 보살·진루 억제) + 도루 저지(포수)를 더하고, 포지션마다 리그 합계는 0입니다. 포수 프레이밍은 투구 엔진이 스트라이크 판정을 공 위치로만 정해 포수의 영향이 없으므로 넣지 않았습니다. FRV는 기존 수비 기여(0.8×OAA + 송구 + 도루 저지)이고 WAR에는 바뀌지 않은 원래 수비 점수가 들어갑니다.',
    run:'주루 득점은 시즌 리그 기준의 도루·도루 실패 득점 기여입니다.',
    pitch:'공별 엔진 장부만 집계합니다. 장부가 없는 시즌·리그와 구단별 분리가 불가능한 이적 기록은 비워 둡니다.'
  };
  const context=tab==='bat'?`리그 wOBA ${stxDisplay(M.league.woba,'r3')} · PA당 득점 ${stxDisplay(M.league.rpa,'r3')}`:
    tab==='pit'?`리그 ERA ${stxDisplay(M.league.era,'r2')} · FIP 상수 ${stxDisplay(M.league.fipC,'r2')}`:'';
  const {control,table}=stxTable(tab,M.cols,M.rows,leagueRows,tab==='def'?'#은 지금 정렬한 열 기준 순위(같은 값은 같은 순위)이며, 구단을 골라도 리그 전체 순위입니다.':rankTip);
  return `<section class="card stx-page ws-own" aria-label="리그 통계">
    <div class="stx-top">
      <header class="stx-head"><h2 class="sec">리그 통계 ${hiI(notes[tab])}</h2><span class="small muted">${M.rows.length}명${context?' · '+context:''}</span></header>
      <div class="stx-tools">${statsTableTabs(tab)}${control}</div>
    </div>
    <div class="stx-filters">
      ${stxSelect('year','시즌',years.map(v=>[v,v+'년']),y)}
      ${stxSelect('league','리그',Object.entries(STX_LEVELS),lvl)}
      ${stxSelect('team','구단',teamOptions,M.clubs.includes(selected)?selected:'all')}
      ${isPitch?stxSelect('side','선수',[['pit','투수'],['bat','타자']],side):''}
      ${tab==='def'?stxSelect('dpos','포지션',[['all','전체'],...STX_DPOS.map(k=>[k,POSS[k]||k]),['OF','외야 전체']],dpos||'all'):''}
      ${showQual?`<button class="btn small${f.qual?' primary':''}" type="button" data-a="stxQual" aria-pressed="${!!f.qual}">규정 ${isP?'이닝':'타석'}</button>`:''}
    </div>
    ${showQual&&f.qual&&lvl==='퓨처스'&&G.fl?.y!==y&&!G.flHist?.[y]?'<p class="small muted stx-note">이 시즌의 구단 경기 수가 보관되어 있지 않습니다.</p>':''}
    ${table}
  </section>`;
}
function statsTableTabs(tab){
  const extra=[['top','부문별 1위'],['bbe','타구 분석'],['team','팀 기록']];
  const current=extra.find(([k])=>k===tab);
  const item=([k,l])=>`<button type="button" data-a="lrec" data-v="${k}"${tab===k?' class="on" aria-current="page"':''}>${l}</button>`;
  return `<nav class="${Object.hasOwn(STX_TABS,tab)?'':'seg '}stx-tabs" aria-label="통계 분류">
    ${Object.entries(STX_TABS).map(item).join('')}
    <details class="stx-other${current?' on':''}"><summary>${current?current[1]:'더 보기'}</summary>${extra.map(item).join('')}</details>
  </nav>`;
}
