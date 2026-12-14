/* Roster editor (owner 12-09, stage 2): a pre-game editor for roster files, opened from the title menu ('로스터 에디터') or the
   roster-mode screen ('새 로스터 만들기', '수정' on a listed file). It edits the workbook sheets themselves (선수/구단/기록/정보)
   in Excel-like grids. The season's world is only a sandbox: it builds the starting sheets (base league, or base league with the
   chosen file applied) and checks the file the same way the roster-mode preview does (rsApplyData restores G). Nothing here
   creates a career or touches a save slot. 저장 puts the file in the roster library (playable at once); 엑셀로 내보내기 downloads
   the same .xlsx. Sharing stays file-based: there is no upload or link anywhere. */
const RSE_TABS=[['p','선수','선수'],['c','구단','구단'],['s','기록','기록'],['f','스태프','스태프'],['m','정보','로스터']];
const RSE_PAGE=50, RSE_UNDO=30, RSE_XLSX='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const RSE_POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
const RSE_LISTS={병역:['군필','미필','면제','상무 복무 중','현역 복무 중'],등록:['정식','육성'],포지션:['P','SP','RP',...RSE_POS],투타:['우투우타','좌투좌타','우투좌타','좌투우타','우투양타','좌투양타'],외국인:['용병','아시아'],학력:['고졸','대졸'],역할:['타자','투수'],'다년 계약':['Y','N']};
/* club columns that roster files do not change (shown for reference) */
const RSE_CLUB_LOCK=['id','연고지','수용 인원','모기업'];
const rseKey=t=>(RSE_TABS.find(x=>x[0]===t)||RSE_TABS[0])[2];
function rseSheet(s,t){ const k=rseKey(t||s.tab); if(!Array.isArray(s.sheets[k])||!s.sheets[k].length)s.sheets[k]=[[]]; return s.sheets[k]; }
const rseHead=sh=>(sh[0]||[]).map(exlText);
function rseClubs(s){ const c=s.sheets['구단']||[], ci=rseHead(c).indexOf('구단명'), out=[];
  for(const r of c.slice(1)){ const n=exlText(r[ci]); if(n&&!out.includes(n))out.push(n); }
  const p=s.sheets['선수']||[], ti=rseHead(p).indexOf('구단');
  if(ti>=0)for(const r of p.slice(1)){ const n=exlText(r[ti]); if(n&&!out.includes(n)&&n!=='소속 없음')out.push(n); }
  return out; }
function rseMeta(s,key,val){ const sh=s.sheets['로스터']??=[['항목','값']]; const r=sh.find((x,i)=>i&&exlText(x[0])===key); if(r)r[1]=val; else sh.push([key,val]); }
/* the file's own 로스터 sheet wins (title, author, champion, draft order); keys it lacks come from the generated one */
function rseMergeMeta(gen,mine){ if(!Array.isArray(mine)||mine.length<2)return gen; const out=gen.map(r=>[...r]);
  for(const r of mine.slice(1)){ const k=exlText(r?.[0]); if(!k)continue; const o=out.find((x,i)=>i&&exlText(x[0])===k); if(o)o[1]=r[1]??''; else out.push([k,r[1]??'']); }
  return out; }
/* Pictures (owner 12-11): the 사진 (선수) and 로고 (구단) cells name files in s.images ({file name: data URL}). A file with
   pictures is saved and exported as one .zip (the workbook plus photos/ and logos/), which roster mode reads back. */
const rseImg=(s,v)=>{ const k=exlImageKey(v); if(!k)return ''; for(const [n,src] of Object.entries(s.images||{}))if(exlImageKey(n)===k)return src; return ''; };
const rseImgCol=(s,h)=>((s.tab==='p'||s.tab==='f')&&h==='사진')||(s.tab==='c'&&h==='로고');
function rseImageMap(s){ const o={}; for(const [n,src] of Object.entries(s.images||{})){ o[exlImageRef(n)]=src; if(!(exlImageKey(n) in o))o[exlImageKey(n)]=src; } return o; }
/* pictures the sheets still name, by their path in the zip */
function rseUsedImages(s){ const out={};
  for(const [sheet,label,dir] of [['선수','사진','photos/'],['구단','로고','logos/'],['스태프','사진','photos/']]){ const sh=s.sheets[sheet]||[], i=rseHead(sh).indexOf(label); if(i<0)continue;
    for(const r of sh.slice(1)){ const v=exlText(r?.[i]), src=v&&rseImg(s,v); if(src)out[dir+v.split(/[\\/]/).pop()]=src; } }
  return out; }
function rseOpen(o){
  const s=UI.rse={images:{},tab:'p',club:'',pos:'',q:'',sort:null,page:0,sel:{},undo:[],back:o.back||'main',libId:o.libId||null,src:o.data||null,
    sheets:null,check:null,stale:false,msg:'',bad:false,dirty:false,fail:false,y:RS_Y0};
  if(o.data&&o.data.sheets)s.y=rsSettings(o.data.sheets).y||RS_Y0;
  UI.sstep='rsedit'; rseBuild(); render(); window.scrollTo(0,0);
}
function rseBuild(){
  const s=UI.rse; if(!s||s.sheets||s.fail)return;
  const w=rsWorld(s.y); if(!w.j)return;
  const base=G, ns=_nmSet, nd=_nmDay;
  try{
    let j=w.j, p=null;
    if(s.src){ p=rsApplyData(s.src,w); j=p.j; }
    G=JSON.parse(j); worldReset();
    const set=s.src&&s.src.sheets?rsSettings(s.src.sheets):null;
    const book=rosterSetWorkbook(set?set.title:'새 로스터',set?set.author:'',G.year,{ids:true});
    if(set)book['로스터']=rseMergeMeta(book['로스터'],s.src.sheets['로스터']);
    s.sheets=book; s.src=null;
    s.images=Object.fromEntries(Object.entries(exlImageFiles()).map(([k,v])=>[k.split('/').pop(),v]));
    if(p){ s.check=rseCheckOf(p); s.auto=Object.fromEntries((p.autoKeys||[]).map(k=>[k,1])); }
  }catch(e){ console.error(e); s.msg='편집할 리그를 만들지 못했습니다. '+(e.message||''); s.bad=true; s.fail=true; }
  finally{ G=base; try{ worldReset(); }catch(x){} _nmSet=ns; _nmDay=nd; }
}
function rseWorldReady(y){ const s=UI.rse; if(!s)return;
  const w=RS_WORLDS[y];
  if(w&&w.err){ if(s.y===y&&!s.sheets){ s.fail=true; s.msg='리그를 만들지 못했습니다. 시작 화면에서 다시 열어 주세요.'; s.bad=true; } }
  else if(!s.sheets&&s.y===y)rseBuild();
  else if(s.wantCheck===y){ s.wantCheck=null; rseRunCheck(); }
  render(); }
const rseCheckOf=p=>({auto:p.auto||0,autoEst:p.autoEst||0,players:p.players,clubs:p.clubs||[],stats:p.stats,errors:p.errors||[],warnings:p.warnings||[],notes:p.notes||[]});
/* sheets as written to the file; copies, because applying a file strips columns from what it is given */
function rseOut(s){ const o={}; for(const k of ['로스터','구단','선수','기록','스태프','설명'])if(s.sheets[k])o[k]=s.sheets[k].map(r=>Array.isArray(r)?r.slice():r); return o; }
function rseRunCheck(){
  const s=UI.rse; if(!s||!s.sheets)return;
  const y=rsSettings(s.sheets).y||RS_Y0, w=rsWorld(y);
  if(!w.j){ s.wantCheck=y; s.msg=y+'시즌 리그를 만든 뒤 검사합니다.'; s.bad=false; return; }
  try{ s.check=rseCheckOf(rsApplyData({sheets:rseOut(s),images:rseImageMap(s)},w)); s.stale=false; s.msg=''; s.bad=false; }
  catch(e){ console.error(e); s.check=null; s.msg='검사하지 못했습니다. '+(e.message||''); s.bad=true; }
}
function rseRows(s){
  const sh=rseSheet(s), head=rseHead(sh), ti=head.indexOf('구단'), ni=head.indexOf('이름'), pi=head.indexOf('포지션'), ri=head.indexOf('역할');
  let idx=[]; for(let i=1;i<sh.length;i++)idx.push(i);
  if(s.tab==='p'||s.tab==='s'){
    if(s.club&&ti>=0)idx=idx.filter(i=>exlText(sh[i][ti])===s.club);
    if(s.pos&&s.tab==='p'&&pi>=0)idx=idx.filter(i=>{ const v=exlText(sh[i][pi]).toUpperCase(), isP=['P','투수','SP','RP'].includes(v); return s.pos==='P'?isP:s.pos==='B'?!isP:v===s.pos; });
    if(s.pos&&s.tab==='s'&&ri>=0&&(s.pos==='P'||s.pos==='B'))idx=idx.filter(i=>(exlText(sh[i][ri])==='투수')===(s.pos==='P'));
    if(s.q&&ni>=0){ const q=s.q.toLowerCase(); idx=idx.filter(i=>exlText(sh[i][ni]).toLowerCase().includes(q)); }
  }
  if(s.sort&&s.sort.t===s.tab){ const c=s.sort.c, d=s.sort.d;
    idx.sort((a,b)=>{ const x=exlText(sh[a][c]), y=exlText(sh[b][c]), nx=+x, ny=+y;
      const r=x!==''&&y!==''&&Number.isFinite(nx)&&Number.isFinite(ny)?nx-ny:x.localeCompare(y,'ko'); return r*d||a-b; }); }
  return {sh,head,idx};
}
function rseListOf(s,h,row){
  if(s.tab==='m'){ const k=exlText(row[0]); return h==='값'&&(k===RS_KEYS.champ||k===RS_KEYS.runner||/^지명 \d+순위$/.test(k))?'rse-l-club':k===RS_KEYS.y&&h==='값'?'rse-l-y':''; }
  if(h==='구단')return 'rse-l-club';
  if(h==='구분')return 'rse-l-kind';
  const i=Object.keys(RSE_LISTS).indexOf(h); return i>=0?'rse-l-'+i:'';
}
function rseLists(s){ const opt=a=>a.map(v=>`<option value="${esc(v)}">`).join('');
  return `<datalist id="rse-l-club">${opt([...rseClubs(s),...(s.tab==='p'?['소속 없음']:[])])}</datalist><datalist id="rse-l-y">${opt([RS_YMIN,RS_Y0,RS_YMAX].map(String))}</datalist>`
    +`<datalist id="rse-l-kind">${opt(['통산',...[3,2,1].map(n=>String((rsSettings(s.sheets).y||RS_Y0)-n))])}</datalist>`
    +Object.values(RSE_LISTS).map((a,i)=>`<datalist id="rse-l-${i}">${opt(a)}</datalist>`).join(''); }
function rseGrid(s){
  const {sh,head,idx}=rseRows(s), pages=Math.max(1,Math.ceil(idx.length/RSE_PAGE));
  s.page=Math.max(0,Math.min(s.page,pages-1));
  const view=idx.slice(s.page*RSE_PAGE,(s.page+1)*RSE_PAGE), bulk=s.tab==='p'||s.tab==='s', ni=head.indexOf('이름');
  /* widths in em (Korean text is about 1em a letter); datalist inputs get room for their picker arrow */
  const wem=(h,l)=>(h==='이름'?6:h==='구단'||h==='구단명'||h==='구장명'?7:h==='값'?12:h==='생년월일'?7.4:h==='투타'?4.8:h==='주색'||h==='보조색'?5.6:h==='약칭'?4.6:h==='항목'?9:h.length>3?4.4:3.8)+(l?1.6:0);
  const ak=s.tab==='p'&&s.auto?(row=>JSON.stringify([exlText(row[ni]),exlDate(exlText(row[head.indexOf('생년월일')]??''))])):null, RL=Object.values(EDR_RL);
  const cell=(i,c,row)=>{ const h=head[c]||'', v=row[c]??'', l=rseListOf(s,h,row);
    if(rseImgCol(s,h)){ const src=rseImg(s,v), who=esc((ni>=0?exlText(row[ni]):exlText(row[rseHead(sh).indexOf('구단명')]))+' '+h);
      return `<td class="rse-img"><label class="rse-ph" title="${src?h+' 바꾸기':String(v)?esc(String(v))+' 파일 없음':h+' 올리기'}">${src?`<img src="${src}" width="28" height="28" alt="">`:String(v)?'<span>?</span>':s.tab==='c'&&/^\d+$/.test(exlText(row[head.indexOf('id')]))?`<span class="rse-def">${badge(+exlText(row[head.indexOf('id')]),24,null)}</span>`:'<span>+</span>'}<input type="file" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml" data-rse-img="${i}:${c}" aria-label="${who} 올리기"></label>${String(v)?`<button class="lnk small rse-imgx" data-a="rseImgDel" data-v="${i}:${c}" aria-label="${who} 지우기">×</button>`:''}</td>`; }
    if(s.tab==='p'&&h==='특성')return `<td><button type="button" class="btn small rse-sty" data-a="rseSty" data-v="${i}:${c}" aria-label="${esc((ni>=0?exlText(row[ni]):'')+' 특성 고르기')}">${esc(String(v))||'고르기'}</button></td>`;
    const au=ak&&String(v)!==''&&RL.includes(h)&&s.auto[ak(row)]&&!(s.autoOff||{})[ak(row)+'|'+h], lock=s.tab==='f'?h!=='사진':s.tab==='m'?c===0||exlText(row[0])===RS_KEYS.base:s.tab==='c'?RSE_CLUB_LOCK.includes(h):s.tab==='p'&&h==='id';
    return `<td>${lock?`<span class="rse-k">${esc(String(v))}</span>`:`<input data-rse="${i}:${c}"${au?' class="rse-auto" title="기록으로 정한 능력치(고칠 수 있음)"':''} value="${esc(String(v))}" style="width:${wem(h,l)}em"${l?` list="${l}"`:''} aria-label="${esc((ni>=0?exlText(row[ni]):'')+' '+h)}" autocomplete="off" spellcheck="false">`}</td>`; };
  const allOn=view.length&&view.every(i=>s.sel[i]);
  const th=head.map((h,c)=>{ const on=s.sort&&s.sort.t===s.tab&&s.sort.c===c; return `<th><button class="rse-sort" data-a="rseSort" data-v="${c}">${esc(h)}${on?(s.sort.d>0?' ▲':' ▼'):''}</button></th>`; }).join('');
  return `<div class="rse-tw"><table class="tbl rse-t"><thead><tr>${bulk?`<th class="rse-ck"><input type="checkbox" data-rse-all${allOn?' checked':''} aria-label="이 쪽 모두 선택"></th>`:''}${th}</tr></thead>
    <tbody>${view.map(i=>{ const row=sh[i]||[]; return `<tr>${bulk?`<td class="rse-ck"><input type="checkbox" data-rse-sel="${i}"${s.sel[i]?' checked':''} aria-label="행 선택"></td>`:''}${head.map((h,c)=>cell(i,c,row)).join('')}</tr>`; }).join('')}</tbody></table>
    ${view.length?'':'<p class="small muted rse-none">조건에 맞는 행이 없습니다.</p>'}</div>${s.tab==='p'&&s.auto&&Object.keys(s.auto).length?'<p class="small muted rse-hint"><span class="rse-auto-k"></span> 칸은 파일에 비어 있어 게임이 기록·나이·포지션으로 정한 능력치입니다. 고칠 수 있고, 저장하면 그 값이 파일에 들어갑니다.</p>':''}
    <div class="row rse-pg"><button class="btn small" data-a="rsePg" data-v="-1"${s.page?'':' disabled'}>이전</button><span class="small">${s.page+1}/${pages}쪽 · ${idx.length}행</span><button class="btn small" data-a="rsePg" data-v="1"${s.page<pages-1?'':' disabled'}>다음</button></div>`;
}
function rseBar(s){
  if(s.tab==='c')return '<p class="small muted rse-hint">구단 수는 바꿀 수 없습니다. 구단명·약칭·구장명·색(#RRGGBB)을 고치고, 로고 칸을 눌러 로고 그림(PNG·JPG·WebP·SVG)을 넣습니다. id·연고지·수용 인원·모기업은 확인용입니다.</p>';
  if(s.tab==='f')return '<p class="small muted rse-hint">감독·코치·스카우트의 사진 칸을 눌러 사진(PNG·JPG·WebP)을 넣습니다. 이름·구단·보직은 게임 속 스태프를 찾는 데 쓰는 확인용입니다.</p>';
  if(s.tab==='m')return `<p class="small muted rse-hint">이름·제작자·버전·설명, 시작 시즌(${RS_YMIN}~${RS_YMAX}), 지난 시즌 우승·준우승, 첫 신인 드래프트 순서(비우면 지난 시즌 순위의 역순)를 적습니다.</p>`;
  const clubs=rseClubs(s), sel=(k,cur,opts,label)=>`<select data-rse-f="${k}" aria-label="${label}">${opts.map(([v,l])=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const n=Object.keys(s.sel).filter(k=>s.sel[k]).length;
  return `<div class="row rse-bar">${sel('club',s.club,[['','모든 구단'],...clubs.map(c=>[c,c]),...(s.tab==='p'?[['소속 없음','소속 없음']]:[])],'구단 거르기')}
    ${sel('pos',s.pos,s.tab==='p'?[['','모든 포지션'],['B','타자'],['P','투수'],...RSE_POS.map(p=>[p,p])]:[['','타자·투수'],['B','타자'],['P','투수']],'포지션 거르기')}
    <input data-rse-f="q" value="${esc(s.q)}" placeholder="이름 찾기" aria-label="이름 찾기" autocomplete="off">
    <span class="rse-bulk"><button class="btn small" data-a="rseAdd">${s.tab==='p'?'선수 추가':'행 추가'}</button><button class="btn small" data-a="rseCopy"${n?'':' disabled'}>복사</button><button class="btn small" data-a="rseDel"${n?'':' disabled'}>삭제</button>
    ${s.tab==='p'?`${sel('move',s.move||'',[['','옮길 구단'],...clubs.map(c=>[c,c]),['소속 없음','소속 없음']],'옮길 구단')}<button class="btn small" data-a="rseMove"${n?'':' disabled'}>옮기기</button>`:''}<span class="small muted" data-rse-n>${n?n+'행 선택':''}</span></span></div>`;
}
function rseSide(s){
  const c=s.check, list=a=>`<ul>${a.slice(0,200).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
  return `<aside class="card rse-side"><div class="row between"><h3 class="sec">검사</h3><button class="btn small" data-a="rseCheck">검사</button></div>
    ${!c?'<p class="small muted">로스터 모드 미리보기와 같은 기준으로 파일을 확인합니다.</p>':`${s.stale?'<p class="small muted">고친 뒤 아직 다시 검사하지 않았습니다.</p>':''}
    <p class="small">선수 ${c.players}명 · 바뀌는 구단 ${c.clubs.length}곳 · 기록 ${c.stats}명</p>${c.auto?`<p class="small">빈 능력치를 게임이 정할 선수 ${c.auto}명(기록으로 추정 ${c.autoEst}명)</p>`:''}
    ${c.warnings.length?`<details open><summary>확인할 점 ${c.warnings.length}건</summary>${list(c.warnings)}</details>`:''}
    ${c.errors.length?`<details class="bad" open><summary>건너뛸 항목 ${c.errors.length}건</summary>${list(c.errors)}</details>`:''}
    ${c.notes.length?`<details><summary>참고</summary>${list(c.notes)}</details>`:''}
    ${!c.warnings.length&&!c.errors.length?'<p class="small good">문제가 없습니다.</p>':''}`}
    <p class="small muted">저장하면 이 브라우저의 로스터 목록에 들어가 로스터 모드에서 바로 고를 수 있습니다. 나눌 때는 ‘내보내기’로 받은 파일(사진·로고가 있으면 .zip)을 카페나 드라이브에 올리세요.</p></aside>`;
}
/* 특성 picker (owner 12-13): the chip picker writes the cell, so a roster maker never types trait names */
const rseStyKeys=v=>{ const t=exlText(v); if(!t||t==='없음')return []; return t.split(/[,·\/;]/).map(x=>x.trim()).map(x=>Object.keys(PLAY_STYLE).find(k=>k===x||PLAY_STYLE[k].l===x)).filter(Boolean); };
function rseStyView(s){ const x=s.sty; if(!x)return ''; const sh=s.sheets['선수']||[], row=sh[x.i]||[], hd=rseHead(sh), name=exlText(row[hd.indexOf('이름')]), pos=exlText(row[hd.indexOf('포지션')]).toUpperCase(), isP=['P','SP','RP'].includes(pos)?true:pos?false:null, v=exlText(row[x.c]);
  return `<div class="rv-w"><div class="rv sty-rv" role="dialog" aria-modal="true" aria-label="${esc(name||'선수')} 특성"><div class="sty-top"><b>${esc(name||'선수')} 특성</b><span class="small">${v?'지금: '+esc(v):'빈칸 · 게임이 정합니다'}</span></div>
    <p class="sty-help">누르면 바로 칸에 들어가고, 다시 누르면 뺍니다. 리그를 만들 때 숨은 타격 성향으로 고정 특성(초구 공략·끈질긴 타석·당겨치기·밀어치기)이 붙는 선수는 그만큼 자리를 쓰고, 넘치는 특성은 뒤에서부터 뺍니다.</p>
    ${s.styMsg?`<p class="bad" role="status">${esc(s.styMsg)}</p>`:''}${styPickHtml({on:rseStyKeys(v),fixed:[],isP,act:'rseStyT'})}
    <div class="row sty-acts"><button class="btn small" data-a="rseStySet" data-v="">비우기(게임이 정함)</button><button class="btn small" data-a="rseStySet" data-v="없음">특성 없음</button><button class="btn small primary" data-a="rseStyX">완료</button></div></div></div>`; }
function rseStyPut(s,v){ const x=s.sty, sh=s.sheets['선수'], row=sh&&sh[x.i]; if(!row)return; if(String(row[x.c]??'')===v)return; s.undo.push({k:'선수',t:'p',i:x.i,c:x.c,v:row[x.c]??''}); if(s.undo.length>RSE_UNDO)s.undo.shift(); while(row.length<x.c)row.push(''); row[x.c]=v; rseTouched(s); }
function rseView(){
  const s=UI.rse;
  const back=s&&s.back==='roster'?['roster','로스터 모드']:['main','시작 화면'];
  const wrap=body=>`<div class="gut"><div class="wrap rse-wrap"><button class="lnk tsback" data-a="tsGo" data-v="${back[0]}">← ${back[1]}</button>${body}</div></div>`;
  if(!s)return wrap('<h2 class="ts-h">로스터 에디터</h2>');
  if(!s.sheets){ const busy=!s.fail;
    return wrap(`<h2 class="ts-h">로스터 에디터</h2>${busy?`<div class="small" role="status">${s.y}시즌 리그를 만드는 중입니다 <b data-rspct>${Math.max(1,Math.round(((UI.rs&&UI.rs.pct)||0)*100))}%</b></div>`:''}${s.msg?`<p class="small${s.bad?' bad':''}" role="status">${esc(s.msg)}</p>`:''}`); }
  const set=rsSettings(s.sheets);
  return wrap(`<div class="row rse-head"><h2 class="ts-h">로스터 에디터</h2><span class="small muted">${esc(set.title||'이름 없는 로스터')}${set.ver?' · v'+esc(set.ver):''} · ${set.y}시즌</span><span class="small bad" data-rse-dirty>${s.dirty?'저장하지 않은 변경 있음':''}</span></div>
    <div class="row rse-top"><div class="chips" role="tablist">${RSE_TABS.map(([v,l])=>`<button data-a="rseTab" data-v="${v}" class="${s.tab===v?'on':''}" role="tab" aria-selected="${s.tab===v}">${l}</button>`).join('')}</div>
      <span class="rse-acts"><button class="btn small" data-a="rseUndo"${s.undo.length?'':' disabled'}>되돌리기</button><button class="btn small primary" data-a="rseSave">저장</button><button class="btn small" data-a="rseExport">내보내기</button><button class="btn small" data-a="rsGuide">만드는 법</button><label class="btn small">엑셀로 한꺼번에 고치기<input type="file" data-rse-file accept=".xlsx,.zip" aria-label="엑셀로 한꺼번에 고치기"></label></span></div>
    ${s.msg?`<p class="small${s.bad?' bad':''}" role="status">${esc(s.msg)}</p>`:''}
    <div class="rse-body"><section class="rse-main">${rseBar(s)}${s.tab==='c'?'<p style="font-size:var(--ui-caption)">'+PATCH_LOGO_HINT+'</p>':''}${rseGrid(s)}${rseLists(s)}</section>${rseSide(s)}</div>${rseStyView(s)}${rsGuideView()}`);
}
function rseSnap(s){ s.undo.push({k:rseKey(s.tab),t:s.tab,rows:rseSheet(s).map(r=>Array.isArray(r)?r.slice():r)}); if(s.undo.length>RSE_UNDO)s.undo.shift(); }
function rseTouched(s){ s.dirty=true; s.stale=!!s.check; }
const rseSelected=s=>Object.keys(s.sel).filter(k=>s.sel[k]).map(Number).filter(i=>i>0).sort((a,b)=>a-b);
function rseCellVal(h,v){ v=String(v).trim(); return h!=='이름'&&h!=='생년월일'&&h!=='값'&&/^-?\d+(\.\d+)?$/.test(v)?+v:v; }
/* selection changes update the bar in place, so the grid keeps its scroll position */
function rseSelUi(s){ const n=rseSelected(s).length, t=document.querySelector("[data-rse-n]"); if(t)t.textContent=n?n+"행 선택":"";
  document.querySelectorAll("[data-a=rseCopy],[data-a=rseDel],[data-a=rseMove]").forEach(b=>{ b.disabled=!n; }); }
async function rseCodec(s){ const codec=await exlLoad(); if(!codec){ s.msg='엑셀 도구를 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; s.bad=true; render(); } return codec; }
const rseFileName=(s,zip)=>(rsSettings(s.sheets).title.replace(/[\\/:*?"<>|]/g,'_').trim()||'로스터')+(zip?'.zip':'.xlsx');
/* the file as saved: a plain workbook, or a zip when cells name pictures */
async function rseFileBytes(s,codec){ const sheets=rseOut(s), used=rseUsedImages(s), zip=Object.keys(used).length>0;
  return {sheets,zip,bytes:zip?await exlZip(sheets,used,'로스터.xlsx'):codec.write(sheets)}; }
Object.assign(A,{
  rseSty(v){ const s=UI.rse; if(!s)return; const [i,c]=String(v).split(':').map(Number); s.sty={i,c}; s.styMsg=''; render(); },
  rseStyT(k){ const s=UI.rse; if(!s||!s.sty||!PLAY_STYLE[k])return; const row=(s.sheets['선수']||[])[s.sty.i]; if(!row)return; const L=rseStyKeys(row[s.sty.c]), had=L.includes(k), N=had?L.filter(x=>x!==k):[...L,k];
    if(N.length>PLAY_STYLE_MAX){ s.styMsg=`특성은 ${PLAY_STYLE_MAX}개까지입니다. 하나를 빼고 고르세요.`; render(); return; }
    for(const [a,b] of [['upper','level'],['contact','free'],['gbp','fbp'],['nibble','attack']])if(N.includes(a)&&N.includes(b)){ s.styMsg=`${PLAY_STYLE[a].l}과(와) ${PLAY_STYLE[b].l}은(는) 함께 가질 수 없습니다.`; render(); return; }
    s.styMsg=''; rseStyPut(s,N.length?N.map(x=>PLAY_STYLE[x].l).join(', '):'없음'); render(); },
  rseStySet(v){ const s=UI.rse; if(!s||!s.sty)return; s.styMsg=''; rseStyPut(s,String(v||'')); render(); },
  rseStyX(){ const s=UI.rse; if(!s)return; s.sty=null; s.styMsg=''; render(); },
  rseHome(){ if(UI.rse&&(UI.rse.sheets||!UI.rse.fail)){ UI.rse.back='main'; UI.sstep='rsedit'; rseBuild(); render(); window.scrollTo(0,0); } else rseOpen({back:'main'}); },
  rseNew(){ rseOpen({back:'roster'}); },
  async rseLib(id){
    const r=rsSt();
    try{ const rec=(await rsLibAll()).find(x=>x.id===id); if(!rec)throw Error('로스터 파일을 찾을 수 없습니다.');
      const data=await rsReadFile(new File([rec.bytes],rec.name)); if(!data.sheets)throw Error('이 파일은 에디터에서 열 수 없습니다.');
      rseOpen({back:'roster',libId:id,data}); }
    catch(e){ r.msg=e.message||'파일을 열 수 없습니다.'; r.bad=true; render(); }
  },
  rseTab(v){ const s=UI.rse; if(!s||s.tab===v)return; s.tab=v; s.page=0; s.sel={}; if(v!=='p'&&s.pos&&s.pos!=='B'&&s.pos!=='P')s.pos=''; render(); },
  rseSort(v){ const s=UI.rse, c=+v; s.sort=s.sort&&s.sort.t===s.tab&&s.sort.c===c?(s.sort.d>0?{t:s.tab,c,d:-1}:null):{t:s.tab,c,d:1}; render(); },
  rsePg(v){ const s=UI.rse; s.page+=+v; render(); },
  rseUndo(){ const s=UI.rse, u=s&&s.undo.pop(); if(!u)return;
    if(u.rows)s.sheets[u.k]=u.rows; else{ const row=s.sheets[u.k][u.i]; if(row)row[u.c]=u.v; }
    s.tab=u.t; s.sel={}; rseTouched(s); s.msg='되돌렸습니다.'; s.bad=false; render(); },
  rseAdd(){ const s=UI.rse, sh=rseSheet(s), head=rseHead(sh), row=head.map(()=>''), set=(h,v)=>{ const i=head.indexOf(h); if(i>=0)row[i]=v; };
    const club=s.club||rseClubs(s)[0]||'';
    rseSnap(s);
    if(s.tab==='p'){ const pos=s.pos==='P'?'P':RSE_POS.includes(s.pos)?s.pos:s.pos==='B'?'CF':'P';
      set('이름','새 선수'); set('구단',club); set('포지션',pos); set('투타','우투우타'); set('생년월일',(rsSettings(s.sheets).y-23)+'-03-01'); set('등록','정식'); }
    else{ set('구단',club); set('구분','통산'); set('역할',s.pos==='P'?'투수':'타자'); }
    sh.splice(1,0,row); s.sel={}; s.sort=null; s.q=''; s.page=0; rseTouched(s);
    s.msg='맨 위에 새 행을 넣었습니다.'; s.bad=false; render(); },
  rseCopy(){ const s=UI.rse, sh=rseSheet(s), ni=rseHead(sh).indexOf('이름'), L=rseSelected(s); if(!L.length)return;
    rseSnap(s);
    for(const i of L.reverse()){ const c=sh[i].slice(); if(ni>=0&&s.tab==='p'){ const n=exlText(c[ni]); c[ni]=n.length<COSM_NAME_MAX?n+'2':n; const ii=rseHead(sh).indexOf('id'); if(ii>=0)c[ii]=''; } sh.splice(i+1,0,c); }
    s.sel={}; rseTouched(s); s.msg=L.length+'행을 복사했습니다. 이름을 고쳐 주세요.'; s.bad=false; render(); },
  rseDel(){ const s=UI.rse, sh=rseSheet(s), L=rseSelected(s); if(!L.length)return;
    rseSnap(s); for(const i of L.reverse())sh.splice(i,1);
    s.sel={}; rseTouched(s); s.msg=L.length+'행을 지웠습니다. 되돌리기로 살릴 수 있습니다.'; s.bad=false; render(); },
  rseMove(){ const s=UI.rse, sh=rseSheet(s), ti=rseHead(sh).indexOf('구단'), L=rseSelected(s); if(!L.length||!s.move||ti<0)return;
    rseSnap(s); for(const i of L)sh[i][ti]=s.move;
    s.sel={}; rseTouched(s); s.msg=L.length+'명을 '+s.move+'(으)로 옮겼습니다.'; s.bad=false; render(); },
  rseCheck(){ rseRunCheck(); render(); },
  async rseSave(){ const s=UI.rse; if(!s||!s.sheets)return;
    const codec=await rseCodec(s); if(!codec||UI.rse!==s)return;
    rseMeta(s,RS_KEYS.made,String(GAME_VER));
    rseRunCheck();
    try{ const {sheets,zip,bytes}=await rseFileBytes(s,codec), name=rseFileName(s,zip);
      const rec={id:s.libId||'r'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),...rsFileMeta({sheets},{name}),added:Date.now(),bytes:new Uint8Array(bytes)};
      const kept=await rsLibPut(rec); s.libId=rec.id; s.dirty=false;
      s.msg=(kept?'저장했습니다.':'이 브라우저에는 저장하지 못해 이번 방문 동안만 목록에 남습니다.')+' 로스터 모드 목록에서 바로 고를 수 있습니다.'; s.bad=!kept;
      if(UI.rs){ UI.rs.lib=null; UI.rs.libReq=false; if(UI.rs.sel===rec.id){ UI.rs.sel=null; UI.rs.preview=null; UI.rs.data=null; } }
    }catch(e){ s.msg='저장하지 못했습니다. '+(e.message||''); s.bad=true; }
    render(); },
  async rseExport(){ const s=UI.rse; if(!s||!s.sheets)return;
    const codec=await rseCodec(s); if(!codec||UI.rse!==s)return;
    rseMeta(s,RS_KEYS.made,String(GAME_VER));
    try{ const {zip,bytes}=await rseFileBytes(s,codec); exlDownload(bytes,rseFileName(s,zip),zip?'application/zip':RSE_XLSX); s.msg=zip?'사진·로고를 함께 묶은 .zip으로 내보냈습니다.':'파일을 내보냈습니다.'; s.bad=false; }
    catch(e){ s.msg='파일을 만들지 못했습니다. '+(e.message||''); s.bad=true; }
    render(); },
  rseImgDel(v){ const s=UI.rse; if(!s)return; const [i,c]=String(v).split(':').map(Number), k=rseKey(s.tab), row=s.sheets[k]&&s.sheets[k][i]; if(!row)return;
    s.undo.push({k,t:s.tab,i,c,v:row[c]??''}); if(s.undo.length>RSE_UNDO)s.undo.shift(); row[c]=''; rseTouched(s); s.msg='그림을 뺐습니다. 게임 얼굴·기본 로고를 씁니다.'; s.bad=false; render(); }
});
if(typeof document!=='undefined'){
  document.addEventListener('change',async e=>{
    const el=e.target, s=UI.rse; if(!s||!el||!el.matches||!UI.title||UI.sstep!=='rsedit')return;
    if(el.matches('[data-rse]')){ const [i,c]=el.dataset.rse.split(':').map(Number), k=rseKey(s.tab), sh=s.sheets[k], row=sh&&sh[i]; if(!row)return;
      const v=rseCellVal(rseHead(sh)[c]||'',el.value); if(String(row[c]??'')===String(v))return;
      s.undo.push({k,t:s.tab,i,c,v:row[c]??''}); if(s.undo.length>RSE_UNDO)s.undo.shift();
      while(row.length<c)row.push(''); row[c]=v; rseTouched(s);
      if(el.classList.contains('rse-auto')){ const hd=rseHead(sh); (s.autoOff??={})[JSON.stringify([exlText(row[hd.indexOf('이름')]),exlDate(exlText(row[hd.indexOf('생년월일')]??''))])+'|'+hd[c]]=1; el.classList.toggle('rse-auto',false); }
      const d=document.querySelector('[data-rse-dirty]'); if(d)d.textContent='저장하지 않은 변경 있음';
      const u=document.querySelector('[data-a="rseUndo"]'); if(u)u.disabled=false;
      if(s.tab==='m')render(); return; }
    if(el.matches('[data-rse-img]')){ const file=el.files&&el.files[0]; if(!file)return; const [i,c]=el.dataset.rseImg.split(':').map(Number), k=rseKey(s.tab), sh=s.sheets[k], row=sh&&sh[i]; if(!row)return;
      const tab=s.tab, put=src=>{ if(UI.rse!==s||s.sheets[k]!==sh)return;
        const name=(tab==='c'?'logo-':'photo-')+Date.now().toString(36)+(s.imgN=(s.imgN||0)+1)+(/^data:image\/png/.test(src)?'.png':'.webp');
        s.images[name]=src; s.undo.push({k,t:tab,i,c,v:row[c]??''}); if(s.undo.length>RSE_UNDO)s.undo.shift();
        while(row.length<c)row.push(''); row[c]=name; rseTouched(s); s.msg=(tab==='c'?'로고':'사진')+'을 넣었습니다. 저장하면 사진과 함께 .zip 파일로 남습니다.'; s.bad=false; };
      try{ el.value=''; }catch(x){}
      /* club logos: shared crop + logo touch-up step (logoCrop, 71b_photo_edit.js); the 64px list copy is rebuilt when the set is loaded */
      if(tab==='c'){ logoCrop(file,{pair:false,title:(exlText(row[rseHead(sh).indexOf('구단명')])||'구단')+' 로고 자르기',done:src=>{ put(src); render(); }}); return; }
      try{ put(await patchNormalizeImage(file,false)); }
      catch(err){ s.msg=err.message||'그림을 읽지 못했습니다.'; s.bad=true; }
      render(); return; }
    if(el.matches('[data-rse-sel]')){ s.sel[el.dataset.rseSel]=el.checked; rseSelUi(s); return; }
    if(el.matches('[data-rse-all]')){ const {idx}=rseRows(s); for(const i of idx.slice(s.page*RSE_PAGE,(s.page+1)*RSE_PAGE))s.sel[i]=el.checked; document.querySelectorAll('[data-rse-sel]').forEach(x=>{ x.checked=el.checked; }); rseSelUi(s); return; }
    if(el.matches('[data-rse-f]')){ const k=el.dataset.rseF; s[k]=el.value; if(k!=='move'){ s.page=0; s.sel={}; } render(); return; }
    if(el.matches('[data-rse-file]')){ const file=el.files&&el.files[0]; if(!file)return;
      s.msg='파일을 확인하고 있습니다.'; s.bad=false; render();
      try{ const data=await rsReadFile(file);
        if(!data.sheets||!['선수','구단','기록'].some(n=>(data.sheets[n]||[]).length))throw Error('로스터 파일에 선수·구단·기록 시트가 없습니다.');
        { const y=rsSettings(data.sheets).y||RS_Y0, w=RS_WORLDS[y]; if(w&&w.j){ const p=rsApplyData(data,w);
          if(p.ids&&typeof confirm==='function'&&!confirm(`기본 선수 목록을 이렇게 바꿉니다.
수정 ${p.edit}명 · 추가 ${p.players}명 · 삭제 ${p.removed}명${p.errors.length?`
건너뛴 항목 ${p.errors.length}건`:''}
적용할까요?`)){ s.msg='적용하지 않았습니다.'; s.bad=false; render(); return; } } }
        const rec={id:'r'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),...rsFileMeta(data,file),added:Date.now(),bytes:new Uint8Array(await file.arrayBuffer())};
        await rsLibPut(rec); if(UI.rs){ UI.rs.lib=null; UI.rs.libReq=false; }
        rseOpen({back:s.back,libId:rec.id,data}); }
      catch(err){ s.msg=err.message||'파일을 읽을 수 없습니다.'; s.bad=true; render(); }
      finally{ try{ el.value=''; }catch(x){} } }
  });
}
