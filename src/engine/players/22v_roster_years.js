/* Optional per-year league history in a roster file (cafe 12-17 김응삼). Two sheets, every column but 연도 optional:
   구단 연도 성적: one row per club and year (standings, final rank, postseason stage), 포스트시즌: one row per series.
   Stored as given in rosterSet.yrs / rosterSet.psr (pre-start years only) and read by leagueYears() (56b). A 한국시리즈 row whose
   winner is a current club also becomes that club's title year when no other title claims the year (conflicts are warned, never
   blocking). RNG-free; a file without these sheets changes nothing. */
const RS_YEAR_SHEET='구단 연도 성적', RS_PS_SHEET='포스트시즌';
const RS_YEAR_H=['연도','구단','당시 구단명','정규 순위','승','패','무','최종 순위','가을야구 단계','리그'];
const RS_PS_H=['연도','라운드','승리 구단','패배 구단','승','패','무','리그'];
const RS_YEARS_HELP=[
  [RS_YEAR_SHEET,'연도 · 구단 · 당시 구단명','시작 시즌 전의 구단별 시즌 성적입니다. 구단은 구단 시트의 구단명·약칭·id, 당시 구단명은 그해 이름입니다. 지금 없는 구단은 구단을 비우고 당시 구단명만 적습니다. 모르는 칸은 비워 둡니다.'],
  [RS_YEAR_SHEET,'정규 순위 · 승 · 패 · 무 · 최종 순위 · 가을야구 단계','최종 순위는 한국시리즈 결과를 반영한 순위, 가을야구 단계는 우승·준우승·플레이오프처럼 적습니다.'],
  [RS_PS_SHEET,'연도 · 라운드 · 승리 구단 · 패배 구단 · 승 · 패 · 무','시작 시즌 전의 포스트시즌 시리즈 결과입니다. 라운드는 와일드카드 결정전·준플레이오프·플레이오프·한국시리즈. 구단은 그해 이름으로 적어도 됩니다. 한국시리즈 승리 구단이 우승 연도와 다르면 경고하고 우승 연도를 따릅니다.']];
function rsYearsBook(g,empty=false){
  const RS=g&&g.rosterSet, out={}, v=x=>x??'';
  const oy=rsOvBookRows(g,'yrs'), op=rsOvBookRows(g,'psr');
  if(empty||RS&&RS.yrs&&RS.yrs.length||oy.length)out[RS_YEAR_SHEET]=[RS_YEAR_H.slice(),...((RS&&RS.yrs)||[]).map(r=>[r.y,r.cn??(r.tid!=null&&g.teams&&g.teams[r.tid]?tfull(r.tid):''),r.club||'',v(r.rk),v(r.w),v(r.l),v(r.t),v(r.fin),r.stage||'']),...oy];
  if(empty||RS&&RS.psr&&RS.psr.length||op.length)out[RS_PS_SHEET]=[RS_PS_H.slice(),...((RS&&RS.psr)||[]).map(r=>[r.y,r.r,r.wn,r.ln,v(r.ww),v(r.lw),v(r.t)]),...op];
  return out;
}
function rsYearsRead(book,names,set,res){
  const start=G.rosterSet&&G.rosterSet.y||G.year, yrs=[], psr=[], seen=new Set();
  const year=v=>/^\d{4}$/.test(v)&&+v>=1850&&+v<start?+v:null;
  const num=(v,max)=>v===''?null:/^\d+$/.test(v)&&+v<=max?+v:NaN;
  const club=v=>{ if(!v)return null; if(/^\d+$/.test(v))return G.teams[+v]?+v:null; const t=names.get(v); return t==null?null:t; };
  const txt=(v,n)=>[...v].length<=n&&!/[<>\u0000-\u001f]/.test(v);
  rsExtraRows(book,RS_YEAR_SHEET,5000,['연도'],res,(get,fail,line)=>{
    /* 12-19: overseas rows go to rsOvYearRow (22vo); domestic rows below are read exactly as before */
    const side=rsOvSide(book,get,RS_YEAR_SHEET,line,res,v=>club(v)!=null,['구단']); if(side===null)return; if(side)return rsOvYearRow(book,side,get,fail,line,res,start);
    const y=year(get('연도')); if(y==null)return fail('시작 시즌 전의 연도를 네 자리로 입력하세요.');
    const cn=get('구단'), then=get('당시 구단명'), tid=club(cn);
    if(!cn&&!then)return fail('구단 또는 당시 구단명을 입력하세요.');
    if(cn&&tid==null)return fail('구단을 찾을 수 없습니다. 지금 없는 구단은 구단을 비우고 당시 구단명에 적으세요.');
    if(!txt(then,40)||!txt(get('가을야구 단계'),20))return fail('당시 구단명은 40자, 가을야구 단계는 20자 이내로 입력하세요.');
    const N={rk:num(get('정규 순위'),40),w:num(get('승'),200),l:num(get('패'),200),t:num(get('무'),200),fin:num(get('최종 순위'),40)};
    if(Object.values(N).some(Number.isNaN))return fail('순위와 승·패·무는 숫자로 입력하세요.');
    /* 12-18 QC: one row per club and year whatever the 당시 구단명; a later row for the same club is skipped with a note, the first stays */
    const key=tid!=null?['y',y,'t',tid].join('|'):['y',y,'n',then].join('|');
    if(seen.has(key)){ res.notes.push(`${RS_YEAR_SHEET}: ${y}년 ${tid!=null?tfull(tid):then} 행이 두 번 있습니다. 앞 행만 쓰고 뒤 행${then?'('+then+')':''}은 건너뜁니다.`); return; } seen.add(key);
    yrs.push({y,...(tid!=null?{tid}:{}),...(cn&&tid!=null&&cn!==tfull(tid)?{cn}:{}),club:then,...Object.fromEntries(Object.entries(N).filter(([,x])=>x!=null)),stage:get('가을야구 단계')});
  });
  rsExtraRows(book,RS_PS_SHEET,3000,['연도','라운드','승리 구단','패배 구단'],res,(get,fail,line)=>{
    const side=rsOvSide(book,get,RS_PS_SHEET,line,res,v=>club(v)!=null,['승리 구단','패배 구단']); if(side===null)return; if(side)return rsOvPsRow(book,side,get,fail,line,res,start);
    const y=year(get('연도')); if(y==null)return fail('시작 시즌 전의 연도를 네 자리로 입력하세요.');
    const r=get('라운드'), wn=get('승리 구단'), ln=get('패배 구단');
    if(!r||!wn||!ln||!txt(r,20)||!txt(wn,40)||!txt(ln,40))return fail('라운드는 20자, 구단은 40자 이내로 모두 입력하세요.');
    if(wn===ln)return fail('승리 구단과 패배 구단이 같습니다.');
    const N={ww:num(get('승'),10),lw:num(get('패'),10),t:num(get('무'),10)};
    if(Object.values(N).some(Number.isNaN))return fail('승·패·무는 0~10 사이 숫자로 입력하세요.');
    const k=typeof lyRoundKey==='function'?lyRoundKey(r):'', key=['s',y,k||r,wn,ln].join('|');
    if(seen.has(key))return fail('같은 시리즈가 앞 행에 있습니다.'); seen.add(key);
    if(k==='ks'&&seen.has('ks'+y))return fail(y+'년 한국시리즈가 두 번 있습니다.'); if(k==='ks')seen.add('ks'+y);
    const wt=club(wn), lt=club(ln);
    psr.push({y,r,...(k?{k}:{}),wn,...(wt!=null?{wt}:{}),ln,...(lt!=null?{lt}:{}),...Object.fromEntries(Object.entries(N).filter(([,x])=>x!=null))});
  });
  if(!res.errors.length)rsOvCommit(res);
  if(!yrs.length&&!psr.length)return;
  /* title owners the file already names: 구단 시트의 우승 연도 and heritage events (incl. clubs without a successor) */
  const owner=new Map(), titles=set.season&&set.season.titles||{};
  for(const [id,ys] of Object.entries(titles))for(const y of ys)owner.set(+y,{tid:+id,club:tfull(+id)});
  for(const e of (G.rosterSet.heritage&&G.rosterSet.heritage.events)||[])if(e.kind&&!owner.has(e.y))owner.set(e.y,{tid:e.tid,club:e.club||(e.tid!=null?tfull(e.tid):'')});
  const ksT=[];
  for(const s of psr){ if(s.k!=='ks')continue; const o=owner.get(s.y);
    if(s.y===start-1){ if(set.champ==null&&s.wt!=null){ set.champ=s.wt; if(set.runner==null&&s.lt!=null)set.runner=s.lt; } else if(set.champ!=null&&s.wt!==set.champ)res.notes.push(`${s.y}년 한국시리즈 승리 구단(${s.wn})이 지난 시즌 우승 구단과 다릅니다. 우승 기록은 지난 시즌 우승을 따릅니다.`); continue; }
    const h=(G.history||[]).find(h=>h&&h.y===s.y); if(h){ const c=histChamp(h); if(c!=null&&c!==s.wt)res.notes.push(`${s.y}년 한국시리즈 승리 구단(${s.wn})이 저장된 우승 구단과 다릅니다. 저장된 기록을 따릅니다.`); continue; }
    if(o){ const same=o.tid!=null&&s.wt!=null?o.tid===s.wt:o.club===s.wn; if(!same)res.notes.push(`${s.y}년 한국시리즈 승리 구단(${s.wn})과 우승 기록(${o.club})이 다릅니다. 우승 기록을 따릅니다.`); continue; }
    if(s.wt!=null){ const L=titles[s.wt]??=[]; if(!L.includes(s.y)){ L.push(s.y); L.sort((a,b)=>a-b); ksT.push(s.y); } }
  }
  for(const r of yrs){ if(!/우승/.test(r.stage||'')||/준우승/.test(r.stage))continue; const o=owner.get(r.y)||(()=>{ const s=psr.find(s=>s.y===r.y&&s.k==='ks'); return s?{tid:s.wt??null,club:s.wn}:null; })();
    if(o&&!(o.tid!=null&&r.tid!=null?o.tid===r.tid:(o.club===r.club||o.club===r.cn)))res.notes.push(`${r.y}년 구단 연도 성적의 우승 구단(${r.club||tfull(r.tid)})이 우승 기록(${o.club})과 다릅니다. 우승 기록을 따릅니다.`); }
  if(yrs.length)G.rosterSet.yrs=yrs;
  if(psr.length)G.rosterSet.psr=psr;
  if(ksT.length)G.rosterSet.ksT=ksT;
  res.yearN=yrs.length; res.seriesN=psr.length;
}
