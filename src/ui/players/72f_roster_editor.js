/* Roster editor (owner 12-09, stage 2): a pre-game editor for roster files, opened from the title menu ('로스터 에디터') or the
   roster-mode screen ('새 로스터 만들기', '수정' on a listed file). It edits the workbook sheets themselves (선수/구단/기록/정보)
   in Excel-like grids. The season's world is only a sandbox: it builds the starting sheets (base league, or base league with the
   chosen file applied) and checks the file the same way the roster-mode preview does (rsApplyData restores G). Nothing here
   creates a career or touches a save slot. 저장 puts the file in the roster library (playable at once); 엑셀로 내보내기 downloads
   the same .xlsx. Sharing through the hub is a separate, explicit step. */
const RSE_TABS=[['p','선수','선수'],['c','구단','구단'],['s','기록','기록'],['f','스태프','스태프'],['a','수상','수상'],['w','해외','해외구단'],['x','해외 선수','해외선수'],['z','해외 기록','해외기록'],['m','정보','로스터']];
const RSE_PAGE=50, RSE_UNDO=30, RSE_XLSX='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const RSE_POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
const RSE_LISTS={'로고 상징':LOGO_EMB,'겸업 진로':['이도류','투수','타자'],'겸업 수비 위치':RSE_POS,'특성 적용':['직접','추천'],병역:RS_MIL,등록:['정식','육성'],포지션:['P','SP','RP',...RSE_POS],투타:['우투우타','좌투좌타','우투좌타','좌투우타','우투양타','좌투양타'],외국인:['용병','아시아'],학력:['고졸','대졸'],역할:['타자','투수'],'다년 계약':['Y','N']};
/* club columns that roster files do not change (shown for reference) */
const RSE_CLUB_LOCK=['id','연고지','수용 인원'];
const rseKey=t=>(RSE_TABS.find(x=>x[0]===t)||RSE_TABS[0])[2];
function rseSheet(s,t){ const k=rseKey(t||s.tab); if(!Array.isArray(s.sheets[k])||!s.sheets[k].length)s.sheets[k]=[[]]; return s.sheets[k]; }
const rseHead=sh=>(sh[0]||[]).map(exlText);
function rseClubs(s){ const c=s.sheets['구단']||[], ci=rseHead(c).indexOf('구단명'), out=[];
  for(const r of c.slice(1)){ const n=exlText(r[ci]); if(n&&!out.includes(n))out.push(n); }
  const p=s.sheets['선수']||[], ti=rseHead(p).indexOf('구단');
  if(ti>=0)for(const r of p.slice(1)){ const n=exlText(r[ti]); if(n&&!out.includes(n)&&n!=='소속 없음')out.push(n); }
  return out; }
function rseMeta(s,key,val){ const sh=s.sheets['로스터']??=[['항목','값']]; const r=sh.find((x,i)=>i&&exlText(x[0])===key); if(r)r[1]=val; else sh.push([key,val]); }
const rseCopyTitle=s=>(rsSettings(s.sheets).title||'로스터').slice(0,35)+' (사본)';
/* The file wins. A previous-season title in the club sheet also counts as
   an explicit winner. Its year is folded into history during import, so an
   empty metadata cell must not erase that winner from the generated draft. */
function rseMergeMeta(gen,mine,resolved){
  if(!Array.isArray(mine)||mine.length<2)return gen;
  const out=gen.map(r=>[...r]);
  const fromYear=resolved?.champ!=null&&resolved.season?.titles?.[resolved.champ]?.includes(resolved.y-1);
  for(const r of mine.slice(1)){
    const k=exlText(r?.[0]);
    if(!k||fromYear&&k===RS_KEYS.champ&&!exlText(r[1]))continue;
    const o=out.find((x,i)=>i&&exlText(x[0])===k);
    if(o)o[1]=r[1]??'';
  }
  return out; }
/* Pictures (owner 12-11): the 사진 (선수) and 로고 (구단) cells name files in s.images ({file name: data URL}). A file with
   pictures is saved and exported as one .zip (the workbook plus photos/ and logos/), which roster mode reads back. */
const rseImg=(s,v)=>{ const k=exlImageKey(v); if(!k)return ''; if(Object.hasOwn(s.images||{},v))return s.images[v]; if(Object.hasOwn(s.images||{},exlImageRef(v)))return s.images[exlImageRef(v)]; for(const [n,src] of Object.entries(s.images||{}))if(exlImageKey(n)===k)return src; return ''; };
const rseImgCol=(s,h,row)=>(s.tab==='m'&&h==='값'&&row?.[0]===RS_KEYS.logo)||((s.tab==='p'||s.tab==='f'||s.tab==='x')&&h==='사진')||(s.tab==='c'&&(h==='로고'||LOGO_PARTS.some(x=>x[1]===h)||h==='구단주 사진'||h==='구장 전경'))||(s.tab==='w'&&h==='로고');
function rseImageMap(s){ const o={}; for(const [n,src] of Object.entries(s.images||{})){ o[exlImageRef(n)]=src; if(!(exlImageKey(n) in o))o[exlImageKey(n)]=src; } return o; }
/* pictures the sheets still name, by their path in the zip */
function rseUsedImages(s){ const out={};
  const logo=exlText(rsLeagueLogo(s.sheets)?.[1]);
  if(logo&&rseImg(s,logo))out['logos/'+logo.split(/[\\/]/).pop()]=rseImg(s,logo);
  for(const [sheet,label,dir] of [['선수','사진','photos/'],['구단','로고','logos/'],...LOGO_PARTS.map(x=>['구단',x[1],'logos/']),['구단','구단주 사진','photos/'],['구단','구장 전경','photos/'],['스태프','사진','photos/'],['해외선수','사진','photos/'],['해외구단','로고','logos/'],...LOGO_PARTS.map(x=>['해외구단',x[1],'logos/'])]){ const sh=s.sheets[sheet]||[], i=rseHead(sh).indexOf(label); if(i<0)continue;
    for(const r of sh.slice(1)){ const v=exlText(r?.[i]), src=v&&rseImg(s,v); if(src)out[dir+v.split(/[\\/]/).pop()]=src; } }
  return out; }
function rseOpen(o){
  if(UI.rs?.localRequest)rsCancelLocal(UI.rs);
  const s=UI.rse={images:{},work:!!o.work,simple:!!o.simple,hubParent:o.parent||null,tab:'p',club:o.tenure||'',pos:'',q:'',sort:null,page:0,sel:{},undo:[],back:o.back||'main',libId:o.libId||null,src:o.data||null,
    firstTool:o.tool,tableFile:o.tableFile,pick:!!o.pick&&!o.data,make:o.make||'',makeInit:!o.data&&o.make||null,raw:!!o.raw,groups:o.tenure!=null?{p:'tenure'}:{},missing:false,sheets:null,check:null,stale:false,msg:'',bad:false,dirty:false,fail:false,fresh:!o.data,y:o.y||(o.back==='roster'&&!o.data?rsCreateYear():RS_Y0)};
  if(o.data&&o.data.sheets)s.y=rsSettings(o.data.sheets).y||RS_Y0;
  UI.sstep='rsedit'; rseBuild(); render(); window.scrollTo(0,0);
}
/* Previewing an external sheet materializes every rating, even when a creator
   left it blank. Keep the original empty inputs on a unique match so that
   later season edits are evaluated on save. A shared patch or game export
   may carry overrides outside this sheet and is already a complete snapshot. */
function rseKeepAutoCells(source,dest){
  const h=source[0].map(exlText), H=dest[0].map(exlText), index=new Map(), unique=new Set(), duplicate=new Set();
  if(!['이름','구단','생년월일'].every(k=>h.includes(k)&&H.includes(k)))return;
  for(const row of source.slice(1)){
    if(!Array.isArray(row)||!exlText(row[h.indexOf('생년월일')]))continue;
    const key=rsRowKey(h,row);
    index.set(key,index.has(key)?null:row);
  }
  for(const row of dest.slice(1)){
    const key=rsRowKey(H,row);
    if(unique.has(key))duplicate.add(key);
    unique.add(key);
  }
  const cols=labels=>labels.map(label=>[h.indexOf(label),H.indexOf(label)]).filter(([,i])=>i>=0);
  const style=cols(['특성',RS_STYLE_MODE[1]]);
  const ratings=keys=>cols([...keys.map(k=>EDR_RL[k]),exlRxLabel('vl'),exlRxLabel('vr')]);
  const bat=ratings(RS_AUTO_B), pit=ratings(RS_AUTO_P), velo=cols(['평균 구속']);
  const contact=cols([exlRxLabel('bab','BABIP'),exlRxLabel('avk','삼진 회피')]);
  const mix=cols(EXL_PITCH_COLS.filter(([k])=>k!=='ars.velo').map(c=>c[1]));
  for(const row of dest.slice(1)){
    const key=rsRowKey(H,row), orig=index.get(key);
    if(!orig||duplicate.has(key))continue;
    const blank=([i])=>i<0||exlText(orig[i])==='';
    const clear=list=>{for(const pair of list)if(blank(pair))row[pair[1]]='';};
    // Do not freeze rolled or suggested labels when opening the creator's source.
    if(style.length===2&&blank(style[0])){
      clear(style);
      row[style[1][1]]=exlText(orig[style[1][0]]);
    }
    if(Object.hasOwn(EXL_PIT_POS,exlText(row[H.indexOf('포지션')]).toUpperCase())){
      clear(pit); clear(velo);
      if(mix.every(blank))clear(mix);
    }else{
      clear(bat);
      if(!exlText(orig[h.indexOf(EDR_RL.con)])&&contact.every(blank))clear(contact);
    }
  }
}
function rseBuild(){
  const s=UI.rse; if(!s||s.sheets||s.fail)return;
  const w=rsWorld(s.y); if(!w.j)return;
  const base=G, ns=_nmSet, nd=_nmDay;
  try{
    let j=w.j, p=null;
    // The editor constructs its own world from the immutable preview string.
    if(s.src){ p=rsReadyFile(s.src,w)||rsApplyData(s.src,w); j=p.j; }
    G=JSON.parse(j); worldReset(); if(!p)patchStartingStaff();
    const set=s.src&&s.src.sheets?rsSettings(s.src.sheets):null;
    const book=rosterSetWorkbook(set?set.title:p?.title||'새 로스터',set?set.author:p?.author||'',G.year,{ids:true,studio:true,seasonOnly:p?.seasonOnly});
    if(set)book[RS_SHEET]=rseMergeMeta(book[RS_SHEET],s.src.sheets[RS_SHEET]?.filter(r=>![RS_KEYS.base,RS_KEYS.logo].includes(exlText(r[0]))),p.set);
    if(s.src?.patch||set?.origin)rsMarkOrigin(book);
    s.sheets=book;
    s.images=Object.fromEntries(Object.entries(exlImageFiles()).map(([k,v])=>[k.split('/').pop(),v]));
    // Our drafts may intentionally contain incomplete or invalid rows. Restore those
    // cells verbatim, including blank ratings, without materializing the preview.
    if(s.raw&&!set?.kv?.has(RS_PART_ID)&&s.src?.sheets?.스태프?.[0]?.includes(RS_SLOT)&&['구단','스태프','선수','기록',RS_SHEET].every(k=>s.src.sheets[k]?.length)){
      for(const k of ['구단','스태프','선수','기록','수상','지명이력','수비기록','구단연혁','구단인물',RS_YEAR_SHEET,RS_PS_SHEET,RS_PAST_P,RS_PAST_L,RS_PAST_C,RS_PAST_S,RS_SHEET,...Object.keys(RS_INTL_KEYS)]){
        if(!s.src.sheets[k]?.length)continue;
        const current=s.sheets[k][0], restored=s.src.sheets[k].map(r=>Array.from(r,v=>v??''));
        for(const key of current)if(!restored[0].includes(key))restored[0].push(key);
        s.sheets[k]=restored;
      }
      s.images=Object.fromEntries(Object.entries(s.src.images||{}).filter(([n])=>!n.endsWith(':small')));
    }else if(p){
      // Retain the creator's arbitrary filenames until the chosen pictures are
      // available. Only a unique match can receive an unattached reference.
      const source=s.src.sheets?.선수;
      if(source?.length){
        const h=source[0].map(exlText), i=h.indexOf(RS_PICTURE_KEY), v=h.indexOf('사진'), tags=new Map();
        for(const row of source.slice(1)){
          const key=rsRowKey(h,row), tag=exlText(row?.[i])||exlText(row?.[v]);
          tags.set(key,tags.has(key)?'':tag);
        }
        const P=s.sheets.선수, H=P[0], c=H.indexOf(RS_PICTURE_KEY);
        if(!s.src.patch&&!set?.origin&&!p.errors.length)rseKeepAutoCells(source,P);
        for(const row of P.slice(1)){
          const file=tags.get(rsRowKey(H,row));
          if(file&&c>=0&&!EXL_IMAGE_OFF.includes(file)&&!exlText(row[H.indexOf('사진')]))row[c]=file.split(/[\\/]/).pop();
        }
      }
      s.libId=null;
      s.msg='원본은 목록에 남습니다. 수정한 내용은 새 파일로 저장됩니다.'+(p.errors.length?' 읽지 못한 항목은 사본에서 빠집니다. 검사 결과를 확인해 주세요.':'');
      s.bad=!!p.errors.length;
    }
    s.src=null;
    if(s.hubParent&&!s.libId){
      rseMeta(s,RS_KEYS.title,[...(s.hubParent.title||set?.title||'로스터')].slice(0,35).join('')+' 수정본');
      rseMeta(s,RS_KEYS.author,hubNick());
      rseMeta(s,RS_KEYS.desc,'');
      if(!s.bad)s.msg='‘'+s.hubParent.title+'’의 사본을 편집합니다. 원본은 내 로스터에 남습니다.';
    }else if(!s.fresh&&(s.firstTool==='ai'||rseGroup(s)==='tenure'||s.simple&&!s.libId))rseMeta(s,RS_KEYS.title,rseCopyTitle(s));
    if(rseGroup(s)==='tenure'&&s.club&&!rseClubs(s).includes(s.club)){
      s.club=''; s.msg='해당 구단 이름을 찾지 못해 모든 구단을 표시합니다. 구단을 선택해 주세요.';
    }
    // 만드는 방식 (12-17): a fresh draft remembers its base ratings; an opened file keeps its own row
    if(!p&&s.fresh)s.rateBase=rseRateSnap(s.sheets.선수);
    const made=set?.kv?.get(RS_KEYS.make);
    if(RS_MAKE[made]){ s.make=RS_MAKE[made]; rseMeta(s,RS_KEYS.make,made); }
    if(s.makeInit){ const v=s.makeInit; s.makeInit=null; rseMakeApply(s,v,true); if(!s.msg)s.msg=rseMakeFirstMsg(v); }
    if(s.firstTool){ rseNewTool(s.firstTool); s.firstTool=null; }
    if(s.tableFile){ rseLoadTableFile(s,s.tool,s.tableFile); s.tableFile=null; }
    if(p){ s.check=rseCheckOf(p); s.auto=Object.fromEntries((p.autoCells||[]).map(k=>[k,1])); }
  }catch(e){ console.error(e); s.msg='편집할 리그를 만들지 못했습니다. '+(e.message||''); s.bad=true; s.fail=true; }
  finally{ G=base; try{ worldReset(); }catch(x){} _nmSet=ns; _nmDay=nd; }
}
function rseWorldReady(y){ const s=UI.rse; if(!s)return;
  const w=RS_WORLDS[y];
  if(s.tool?.wait===y){
    if(s.tool.type==='teams'){ rseTeamsReady(s,s.tool); return; }
    s.tool.wait=null;
    if(w?.j&&s.tool.step===1){ A.rsePlan(); return; }
    if(w?.err)s.tool.error='리그를 준비할 수 없습니다. 다시 시도해 주세요.';
  }
  if(w&&w.err){ if(s.y===y&&!s.sheets){ s.fail=true; s.msg='리그를 만들지 못했습니다. 시작 화면에서 다시 열어 주세요.'; s.bad=true; } }
  else if(!s.sheets&&s.y===y)rseBuild();
  else if(s.wantCheck===y){ s.wantCheck=null; rseRunCheck(); }
  render(); }
const rseCheckOf=p=>({total:p.summary?.players||0,edit:p.edit||0,auto:p.auto||0,autoEst:p.autoEst||0,autoMatch:p.autoMatch||0,autoMix:p.autoMix||0,players:p.players,clubs:p.clubs||[],stats:p.stats,errors:p.errors||[],warnings:p.warnings||[],notes:p.notes||[]});
/* sheets as written to the file; copies, because applying a file strips columns from what it is given */
function rseOut(s){ const o={}; for(const k of ['로스터','구단','선수','기록','스태프','해외구단','해외선수','해외기록','수상','지명이력','수비기록','구단연혁','구단인물',RS_YEAR_SHEET,RS_PS_SHEET,RS_PAST_P,RS_PAST_L,RS_PAST_C,RS_PAST_S,'설명'])if(s.sheets[k])o[k]=s.sheets[k].map(r=>Array.isArray(r)?r.slice():r); return o; }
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
  if(['p','s','f'].includes(s.tab)){
    const group=rseGroup(s);
    if(s.tab==='p'&&group==='tenure'){
      const foreign=head.indexOf('외국인');
      idx=idx.filter(i=>!exlText(sh[i][foreign])&&exlText(sh[i][ti])&&exlText(sh[i][ti])!=='소속 없음');
    }
    if(s.tab==='p'&&group==='pitch')idx=idx.filter(i=>['P','SP','RP'].includes(rsInPos(sh[i][pi])));
    if(s.tab==='f'&&['mgr','coach','scout'].includes(group))idx=idx.filter(i=>rseRole(sh[i][head.indexOf(RS_SLOT)])===group);
    if(s.missing&&s.tab!=='s')idx=idx.filter(i=>!rseImg(s,sh[i][head.indexOf('사진')]));
    if(s.club&&ti>=0)idx=idx.filter(i=>exlText(sh[i][ti])===s.club);
    if(s.pos&&s.tab==='p'&&pi>=0)idx=idx.filter(i=>{ const v=rsInPos(sh[i][pi]), isP=['P','SP','RP'].includes(v); return s.pos==='TW'?exlText(sh[i][head.indexOf('겸업 진로')])==='이도류':s.pos==='P'?isP:s.pos==='B'?!isP:v===s.pos; });
    if(s.pos&&s.tab==='s'&&ri>=0&&(s.pos==='P'||s.pos==='B'))idx=idx.filter(i=>(exlText(sh[i][ri])==='투수')===(s.pos==='P'));
    if(s.q&&ni>=0){ const q=s.q.toLowerCase(); idx=idx.filter(i=>exlText(sh[i][ni]).toLowerCase().includes(q)); }
  }
  if((rseWorldTab(s.tab)||s.tab==='a')&&s.q){
    const q=s.q.toLowerCase();
    idx=idx.filter(i=>sh[i].some(v=>exlText(v).toLowerCase().includes(q)));
  }
  if(s.sort&&s.sort.t===s.tab){ const c=s.sort.c, d=s.sort.d;
    idx.sort((a,b)=>{ const x=exlText(sh[a][c]), y=exlText(sh[b][c]), nx=+x, ny=+y;
      const r=x!==''&&y!==''&&Number.isFinite(nx)&&Number.isFinite(ny)?nx-ny:x.localeCompare(y,'ko'); return r*d||a-b; }); }
  return {sh,head,idx};
}
function rseListOf(s,h,row){
  if(s.tab==='m'){ const k=exlText(row[0]); return h==='값'&&(k===RS_KEYS.champ||k===RS_KEYS.runner||/^지명 \d+순위$/.test(k))?'rse-l-club':k===RS_KEYS.y&&h==='값'?'rse-l-y':''; }
  if(h==='구단'||h==='그해 구단')return 'rse-l-club';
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
  const view=idx.slice(s.page*RSE_PAGE,(s.page+1)*RSE_PAGE), bulk=['p','s','x','z','a'].includes(s.tab), ni=head.indexOf('이름');
  const cols=rseColumns(s,head), detail=['p','s','c','f'].includes(s.tab);
  const allOn=view.length&&view.every(i=>s.sel[i]);
  const th=cols.map(c=>{ const h=head[c], on=s.sort&&s.sort.t===s.tab&&s.sort.c===c; return `<th><button class="rse-sort" data-a="rseSort" data-v="${c}">${esc(h)}${on?(s.sort.d>0?' ▲':' ▼'):''}</button></th>`; }).join('');
  return `<div class="rse-tw ui-scroll" tabindex="0" aria-label="로스터 편집 표"><table class="tbl rse-t"><thead><tr>${bulk?`<th class="rse-ck"><input type="checkbox" data-rse-all${allOn?' checked':''} aria-label="이 쪽 모두 선택"></th>`:''}${detail?'<th class="rse-jump">상세</th>':''}${th}</tr></thead>
    <tbody>${view.map(i=>{ const row=sh[i]||[]; return `<tr data-rse-row="${i}">${bulk?`<td class="rse-ck"><input type="checkbox" data-rse-sel="${i}"${s.sel[i]?' checked':''} aria-label="행 선택"></td>`:''}${detail?`<td class="rse-jump"><button class="lnk" data-a="rseDetail" data-v="${i}" aria-label="${esc(row[ni>=0?ni:head.indexOf('구단명')]||'')} 상세">열기</button></td>`:''}${cols.map(c=>`<td class="${rseImgCol(s,head[c],row)?'rse-img':''}">${rseInput(s,head,row,i,c)}</td>`).join('')}</tr>`; }).join('')}</tbody></table>
    ${view.length?'':'<p class="small muted rse-none">조건에 맞는 행이 없습니다.</p>'}</div>${s.tab==='p'&&s.auto&&Object.keys(s.auto).length?'<p class="small muted rse-hint"><span class="rse-auto-k"></span> 칸은 파일에 비어 있어 게임이 기록·나이·포지션으로 정한 능력치입니다. 고칠 수 있고, 저장하면 그 값이 파일에 들어갑니다.</p>':''}
    <div class="row rse-pg"><button class="btn small" data-a="rsePg" data-v="-1"${s.page?'':' disabled'}>이전</button><span class="small">${s.page+1}/${pages}쪽 · ${idx.length}행</span><button class="btn small" data-a="rsePg" data-v="1"${s.page<pages-1?'':' disabled'}>다음</button></div>`;
}
function rseBar(s){
  if(rseWorldTab(s.tab))return rseWorldBar(s);
  if(s.tab==='a')return rseAwardBar(s);
  if(s.tab==='c')return '';
  if(s.tab==='m')return `<p class="small muted rse-hint">${rsSettings(s.sheets).y-1}년 우승팀은 ‘지난 시즌 우승’에서 고르세요. 정규시즌 순위만 입력하면 포스트시즌 결과를 게임이 정합니다. 지명 순서를 비우면 지난 시즌 최종 순위의 역순입니다. 시즌을 바꾸면 새 작업을 시작합니다.</p>`;
  const clubs=rseClubs(s), sel=(k,cur,opts,label)=>`<select data-rse-f="${k}" aria-label="${label}">${opts.map(([v,l])=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const n=Object.keys(s.sel).filter(k=>s.sel[k]).length;
  return `<div class="row rse-bar">${sel('club',s.club,[['','모든 구단'],...clubs.map(c=>[c,c]),...(s.tab==='p'?[['소속 없음','소속 없음']]:s.tab==='f'?[['무소속','감독 후보']]:[])],'구단 거르기')}
    ${s.tab==='f'?'':sel('pos',s.pos,s.tab==='p'?[['','모든 포지션'],['B','타자'],['P','투수'],['TW','이도류'],...RSE_POS.map(p=>[p,p])]:[['','타자·투수'],['B','타자'],['P','투수']],'포지션 거르기')}
    <input data-rse-f="q" value="${esc(s.q)}" placeholder="이름 찾기" aria-label="이름 찾기" autocomplete="off">
    ${s.tab==='f'?rseCandidateButton():`<span class="rse-bulk"><button class="btn small" data-a="rseAdd">${s.tab==='p'?'선수 추가':'행 추가'}</button><button class="btn small" data-a="rseCopy"${n?'':' disabled'}>복사</button><button class="btn small" data-a="rseDel"${n?'':' disabled'}>삭제</button>
    ${s.tab==='p'?`${sel('move',s.move||'',[['','옮길 구단'],...clubs.map(c=>[c,c]),['소속 없음','소속 없음']],'옮길 구단')}<button class="btn small" data-a="rseMove"${n?'':' disabled'}>옮기기</button>`:''}<span class="small muted" data-rse-n>${n?n+'행 선택':''}</span></span>`}</div>`;
}
function rseSide(s){
  const c=s.check;
  const bytes=[...new Set(Object.values(rseUsedImages(s)))].reduce((n,src)=>n+src.length,0);
  return `<aside class="card rse-side ui-scroll">
    <div class="row between"><h3 class="sec">로스터 현황</h3><button class="btn small" data-a="rseCheck">검사</button></div>
    <div class="rse-counts">${rseSideStatus(s)}</div>
    ${bytes?`<div class="small row between"><span>그림 용량</span><b class="${bytes>PATCH_IMAGES_MAX?'bad':''}">약 ${(bytes/1000000).toFixed(2)} / 8MB</b></div>`:''}
    <div class="small row between"><span>시즌·통산 기록</span><b>${s.sheets.기록.length-1}행</b></div>
    <div class="rse-audit" data-rse-audit>
    ${s.stale?'<p class="small muted">변경 사항을 다시 검사해 주세요.</p>':!c?'<p class="small muted">검사하면 새 게임에서 건너뛸 항목과 선수단 구성을 확인할 수 있습니다.</p>':`
    <p class="small">적용 후 ${c.total}명 · 추가 ${c.players}명 · 수정 ${c.edit}명</p>${rsAutoSummary(c)}
    ${c.errors.length?`<details class="bad" open><summary>건너뛸 항목 ${c.errors.length}건</summary>${rseErrors(c.errors,true)}</details>`:''}
    ${c.warnings.length?`<details open><summary>확인할 점 ${c.warnings.length}건</summary>${rseErrors(c.warnings)}</details>`:''}
    ${c.notes.length?`<details><summary>참고 ${c.notes.length}건</summary>${rseErrors(c.notes)}</details>`:''}
    ${!c.warnings.length&&!c.errors.length?'<p class="small good">검사를 통과했습니다.</p>':''}`}</div>
    <p class="small muted">저장한 초안은 이 브라우저에 남습니다. 미리보기에서 시작하거나 공유할 파일을 만들 수 있습니다.</p>
    <div class="row">${s.libId?'<button class="btn small" data-a="rseSave" data-v="copy">사본 저장</button>':''}<button class="btn small" data-a="rsGuide">만드는 법</button></div></aside>`;
}
/* 특성 picker (owner 12-13): the chip picker writes the cell, so a roster maker never types trait names */
const rseStyKeys=v=>{ const t=exlText(v); if(!t||t==='없음')return []; return t.split(/[,·\/;]/).map(x=>x.trim()).map(x=>Object.keys(PLAY_STYLE).find(k=>k===x||PLAY_STYLE[k].l===x)).filter(Boolean); };
function rseStyView(s){ const x=s.sty; if(!x)return ''; const sh=s.sheets['선수']||[], row=sh[x.i]||[], hd=rseHead(sh), name=exlText(row[hd.indexOf('이름')]), pos=exlText(row[hd.indexOf('포지션')]).toUpperCase(), isP=['P','SP','RP'].includes(pos)?true:pos?false:null, v=exlText(row[x.c]), mode=exlText(row[hd.indexOf(RS_STYLE_MODE[1])]);
  return `<div class="rv-w"><div class="rv sty-rv" role="dialog" aria-modal="true" aria-label="${esc(name||'선수')} 특성"><div class="sty-top"><b>${esc(name||'선수')} 특성</b><span class="small">${v?'현재 '+esc(v):mode==='직접'?'특성 없음':mode==='추천'?'기록으로 추천':'게임이 정합니다'}</span></div>
    <p class="sty-help">누른 특성만 적용합니다. 최대 4개까지 고를 수 있고, 다시 누르면 빠집니다. 기록이나 플레이 메모로 추천도 받을 수 있습니다.</p>
    ${s.styMsg?`<p class="bad" role="status">${esc(s.styMsg)}</p>`:''}${styPickHtml({on:rseStyKeys(v),fixed:[],isP,act:'rseStyT'})}
    <div class="row sty-acts"><button class="btn small" data-a="rseTraitOne">특성 추천</button><button class="btn small" data-a="rseStySet" data-v="">게임에 맡기기</button><button class="btn small" data-a="rseStySet" data-v="없음">특성 없음</button><button class="btn small primary" data-a="rseStyX">완료</button></div></div></div>`; }
function rseStyPut(s,v){
  const x=s.sty, sh=s.sheets['선수'], row=sh?.[x.i]; if(!row)return;
  const mode=rseHead(sh).indexOf(RS_STYLE_MODE[1]);
  if(String(row[x.c]??'')===v&&exlText(row[mode])===(v?'직접':''))return;
  if(mode<0)rseSnap(s);
  else{
    s.undo.push({k:'선수',t:'p',i:x.i,traitRow:row.slice()});
    if(s.undo.length>RSE_UNDO)s.undo.shift();
  }
  rseTraitWrite(sh,x.i,v);
  rseTouched(s);
}
function rseView(){
  const s=UI.rse;
  const back=s&&s.back==='roster'?['roster','로스터 모드']:['main','시작 화면'];
  const wrap=body=>`<div class="gut"><div class="wrap rse-wrap"><button class="lnk tsback" data-a="rseBack" data-v="${back[0]}">← ${s?.tool&&(s.tool.who||s.detail)?'선수 편집':s?.work&&(s.tool||s.detail)?'제작 도우미':s?.work||s?.tool||s?.detail?s.simple?'수정 목록':'편집 표':back[1]}</button>${body}</div></div>`;
  if(s?.tool)return wrap(rseToolView(s));
  if(s?.detail)return wrap(rseDetailView(s));
  if(!s)return wrap('<h2 class="ts-h">로스터 에디터</h2>');
  if(s.pick)return wrap(rseMakeView(s));
  if(!s.sheets){ const busy=!s.fail;
    return wrap(`<h2 class="ts-h">로스터 에디터</h2>${busy?`<div class="small" role="status">${s.y}시즌 리그를 만드는 중입니다 <b data-rspct>${Math.max(1,Math.round(((UI.rs&&UI.rs.pct)||0)*100))}%</b></div>`:''}${s.msg?`<p class="small${s.bad?' bad':''}" role="status">${esc(s.msg)}</p>`:''}`); }
  const set=rsSettings(s.sheets);
  if(s.work)return wrap(rseWorkView(s,set));
  if(s.simple&&rseSimpleTab(s.tab))return wrap(rseSimpleView(s,set));
  const hint=rseFieldHint(s);
  return wrap(`<div class="row rse-head"><h2 class="ts-h">로스터 에디터</h2>
    <button class="lnk rse-name" data-a="rseTab" data-v="m" title="이름과 설명 고치기" data-rse-name>${esc(set.title||'이름 없는 로스터')}${set.ver?' · v'+esc(set.ver):''} · ${set.y}시즌</button>
    <span class="small bad" data-rse-dirty>${s.dirty?'저장 전':''}</span>
    <span class="rse-acts"><button class="btn small" data-a="rseWork">제작 도우미</button><button class="btn small" data-a="rseSimple" data-v="on">간편 수정</button><button class="btn small" data-a="rseUndo"${s.undo.length?'':' disabled'}>되돌리기</button><button class="btn small" data-a="rseExport">내보내기</button>
    <button class="btn small" data-a="rseSave"${s.saving?' disabled':''}>저장</button><button class="btn small primary" data-a="rseSavePreview"${s.saving?' disabled':''}>저장 후 미리보기</button>
      ${hubOk()?`<button class="btn small" data-a="rsePost"${s.saving?' disabled':''}>${s.hubParent?'수정본 올리기':'공유소에 올리기'}</button>`:''}</span></div>
    <div class="row rse-top"><div class="seg itabs" role="tablist">${RSE_TABS.filter(([v])=>!['x','z'].includes(v)).map(([v,l])=>`<button data-a="rseTab" data-v="${v}" class="${rseTopTab(s.tab)===v?'on':''}" role="tab" aria-selected="${rseTopTab(s.tab)===v}">${l}</button>`).join('')}</div>
      <span class="rse-acts"><button class="btn small" data-a="rseAi">AI로 만들기</button><button class="btn small" data-a="rseTable">표 가져오기</button><button class="btn small" data-a="rsePictures">사진 한꺼번에</button><button class="btn small" data-a="rseTeams">구단 주고받기</button><label class="btn small">엑셀·ZIP 열기<input type="file" data-rse-file accept=".xlsx,.zip,.fopatch" aria-label="엑셀로 한꺼번에 고치기"></label></span></div>
    ${rseMakeBar(s)}
    ${s.msg?`<p class="small rse-msg${s.bad?' bad':''}" role="status">${esc(s.msg)}</p>`:''}
    <div class="rse-body"><section class="rse-main">${rseBar(s)}${rseFieldGroups(s)}${hint?`<p class="small muted rse-hint">${esc(hint)}</p>`:''}${rseGrid(s)}${rseLists(s)}</section>${rseSide(s)}</div>${rseStyView(s)}${rsGuideView()}`);
}
function rseSnap(s){ s.undo.push({k:rseKey(s.tab),t:s.tab,rows:rseSheet(s).map(r=>Array.isArray(r)?r.slice():r)}); if(s.undo.length>RSE_UNDO)s.undo.shift(); }
function rseTouched(s){
  s.dirty=true; s.stale=!!s.check; s.revision=(s.revision||0)+1;
  s.msg=''; s.bad=false;
  const old=document.querySelector('.rse-msg'); if(old)old.hidden=true;
  const recent=document.querySelector('[data-rse-recent][open]'); if(recent)recent.open=false;
  const d=document.querySelector('[data-rse-dirty]'); if(d)d.textContent='저장 전';
  const u=document.querySelector('[data-a="rseUndo"]'); if(u)u.disabled=!s.undo.length;
  const c=document.querySelector('[data-rse-audit]'); if(c&&s.stale)c.textContent='변경 사항을 다시 검사해 주세요.';
}
const rseSelected=s=>Object.keys(s.sel).filter(k=>s.sel[k]).map(Number).filter(i=>i>0).sort((a,b)=>a-b);
function rseCellVal(h,v){ v=String(v).trim(); return !['이름','생년월일','값','구단','구단명','그해 구단','등번호','약칭','구장명','출신 학교','고향','표시 연고지'].includes(h)&&/^-?\d+(\.\d+)?$/.test(v)?+v:v; }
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
    for(const [a,b] of RS_STYLE_PAIRS)if(N.includes(a)&&N.includes(b)){ s.styMsg=`${PLAY_STYLE[a].l}과(와) ${PLAY_STYLE[b].l}은(는) 함께 가질 수 없습니다.`; render(); return; }
    s.styMsg=''; rseStyPut(s,N.length?N.map(x=>PLAY_STYLE[x].l).join(', '):'없음'); render(); },
  rseStySet(v){ const s=UI.rse; if(!s||!s.sty)return; s.styMsg=''; rseStyPut(s,String(v||'')); render(); },
  rseStyX(){ const s=UI.rse; if(!s)return; s.sty=null; s.styMsg=''; render(); },
  rseHome(){ if(UI.rse&&(UI.rse.sheets||!UI.rse.fail)){ UI.rse.back='main'; UI.sstep='rsedit'; rseBuild(); render(); window.scrollTo(0,0); } else rseOpen({back:'main',pick:true}); },
  rseNew(){ rseOpen({back:'roster',pick:true}); },
  async rseLib(id,el){
    const r=rsSt(), assist=el?.dataset?.rseAssist==='1', tenure=el?.dataset?.rseTenure, copy=assist||tenure!=null;
    if(!UI.title||UI.sstep!=='roster'||r.deleting?.has(id)||r.hubUse||copy&&r.sel!==id)return;
    rsCancelLocal(r);
    const token={editId:id}, current=()=>UI.rs===r&&UI.title&&UI.sstep==='roster'&&r.req===token&&r.localRequest===token;
    r.req=r.localRequest=token; r.msg='편집할 로스터를 열고 있습니다.'; r.bad=false;
    render();
    try{
      const rec=await rsLibGet(id);
      if(!current())return;
      if(!rec)throw Error('로스터 파일을 찾을 수 없습니다.');
      const data=r.sel===id&&rsSameFile(r.data,rec)?r.data:await rsReadFile(new File([rec.bytes],rec.name),null,rsImageProgress(r,token));
      if(!current()||copy&&r.sel!==id)return;
      // The preview shortcut always starts a copy, even for an editable draft.
      rseOpen({back:'roster',parent:hubSource(rec),libId:rec.editor&&!copy?id:null,raw:rec.editor,simple:!copy&&rec.layout!=='table'&&el?.dataset?.rseEasy==='1',tool:assist?'ai':null,tenure,data});
    }catch(e){ if(current()){ r.msg=e.message||'파일을 열 수 없습니다.'; r.bad=true; } }
    finally{
      if(r.localRequest===token){
        r.localRequest=null; if(r.req===token)r.req=null;
        if(!r.bad)r.msg='';
        if(UI.rs===r&&UI.sstep==='roster')render();
      }
    }
  },
  rseTab(v){ const s=UI.rse; if(!s||s.tab===v)return; if(s.tab==='a'||v==='a'||rseWorldTab(s.tab)||rseWorldTab(v)||s.simple&&!(s.tab==='p'&&v==='s'||s.tab==='s'&&v==='p'))s.q=''; if(s.club==='무소속'||s.club==='소속 없음')s.club=''; if(!rseSimpleTab(v))s.simple=false; s.tab=v; s.page=0; s.sel={}; s.missing=false; if(v!=='p'&&s.pos&&s.pos!=='B'&&s.pos!=='P')s.pos=''; rseMatchPosition(s); render(); },
  rseSort(v){ const s=UI.rse, c=+v; s.sort=s.sort&&s.sort.t===s.tab&&s.sort.c===c?(s.sort.d>0?{t:s.tab,c,d:-1}:null):{t:s.tab,c,d:1}; render(); },
  rsePg(v){ const s=UI.rse; s.page+=+v; render(); },
  rseUndo(){ const s=UI.rse, u=s&&s.undo.pop(); if(!u)return;
    if(u.previousAuto)s.autoOff=u.previousAuto;
    if(u.make!=null)s.make=u.make;
    if(u.addedImages)for(const name of u.addedImages)delete s.images[name];
    if(u.book){ Object.assign(s.sheets,u.book); s.club=u.club; s.move=u.move; }else if(u.rows)s.sheets[u.k]=u.rows; else if(u.traitRow)s.sheets[u.k][u.i]=u.traitRow; else{ const row=s.sheets[u.k][u.i]; if(row)row[u.c]=u.v; }
    s.tab=u.t; s.sel={}; rseTouched(s); s.msg='되돌렸습니다.'; s.bad=false; render(); },
  rseAdd(){ const s=UI.rse, sh=rseSheet(s), head=rseHead(sh), row=head.map(()=>''), set=(h,v)=>{ const i=head.indexOf(h); if(i>=0)row[i]=v; };
    const club=s.club||rseClubs(s)[0]||'';
    rseSnap(s);
    if(s.tab==='p'){ const pos=s.pos==='P'?'P':RSE_POS.includes(s.pos)?s.pos:s.pos==='B'?'CF':'P';
      set('번호',rseNextNo(sh)); set('이름','새 선수'); set('구단',club); set('포지션',pos); set('투타','우투우타'); set('생년월일',(rsSettings(s.sheets).y-23)+'-03-01'); set('등록','정식'); }
    else if(s.tab==='a'){set('연도',rsSettings(s.sheets).y-1);set('수상','MVP');}
    else if(rseWorldTab(s.tab))rseAddWorld(s,set);
    else{ set('구단',club); set('구분','통산'); set('역할',s.pos==='P'?'투수':'타자'); }
    sh.splice(1,0,row); s.sel={}; s.sort=null; s.q=''; s.page=0; rseTouched(s);
    if(s.simple&&['p','s','a'].includes(s.tab)){ A.rseDetail('1'); return; }
    s.msg='맨 위에 새 행을 넣었습니다.'; s.bad=false; render(); rseScrollTo(1,true); },
  rseCopy(){ const s=UI.rse, sh=rseSheet(s), ni=rseHead(sh).indexOf('이름'), L=rseSelected(s); if(!L.length)return;
    rseSnap(s);
    let no=rseNextNo(sh);
    for(const i of L.reverse()){ const c=sh[i].slice(); if(ni>=0&&s.tab==='p'){ const n=exlText(c[ni]); c[ni]=n.length<COSM_NAME_MAX?n+'2':n; for(const label of ['id','등번호','사진','번호']){ const j=sh[0].indexOf(label); if(j>=0)c[j]=label==='번호'?no++:''; } } sh.splice(i+1,0,c); }
    s.sel={}; rseTouched(s); s.msg=L.length+'행을 복사했습니다. 이름을 고쳐 주세요.'; s.bad=false; render(); },
  rseDel(){ const s=UI.rse, sh=rseSheet(s), L=rseSelected(s); if(!L.length)return;
    if(s.tab==='p'||s.tab==='x'){
      rseSnapMany(s,[rseKey(s.tab),'기록','해외기록','수비기록']);
      if(s.tab==='p')rseMemberStats(s,L.map(i=>sh[i]),null);
      for(const i of L)rseWorldLink(s,sh[i],null);
    }
    else rseSnap(s);
    for(const i of L.reverse())sh.splice(i,1);
    s.sel={}; rseTouched(s); s.msg=L.length+'행을 지웠습니다. 되돌리기로 살릴 수 있습니다.'; s.bad=false; render(); },
  rseMove(){ const s=UI.rse, sh=rseSheet(s), ti=rseHead(sh).indexOf('구단'), L=rseSelected(s); if(!L.length||!s.move||ti<0)return;
    rseSnapMany(s,['선수','기록']); rseMemberStats(s,L.map(i=>sh[i]),{'구단':s.move}); for(const i of L)sh[i][ti]=s.move;
    s.sel={}; rseTouched(s); s.msg=L.length+'명을 '+s.move+'(으)로 옮겼습니다.'; s.bad=false; render(); },
  rseCheck(){ rseRunCheck(); render(); },
  rseSavePreview(){ return A.rseSave('preview'); },
  rsePost(){ return A.rseSave('post'); },
  async rseSave(mode){
    const s=UI.rse;
    if(!s?.sheets||s.saving)return;
    s.saving=true;
    try{
      const codec=await rseCodec(s);
      if(!codec||UI.rse!==s)return;
      rseMeta(s,RS_KEYS.made,String(GAME_VER));
      rseRunCheck();
      const preview=mode==='preview'||mode==='post'||mode==='play';
      if(preview&&(!s.check||s.stale||s.wantCheck||s.check.errors.length)){
        s.msg=s.wantCheck?s.msg:'검사 결과의 오류를 고쳐 주세요. 지금 상태로 보관하려면 ‘저장’을 누르세요.'; s.bad=true; return;
      }
      const rev=s.revision, copy=mode==='copy';
      const target=copy?{...s,sheets:rseOut(s)}:s;
      if(copy)rseMeta(target,RS_KEYS.title,rseCopyTitle(s));
      const {sheets,zip,bytes}=await rseFileBytes(target,codec), name=rseFileName(target,zip);
      const rec={editor:true,layout:s.simple?'list':'table',id:(!copy&&s.libId)||'r'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),...rsFileMeta({sheets},{name}),added:Date.now(),bytes:new Uint8Array(bytes)};
      if(s.hubParent)rec.hubParent=s.hubParent;
      const kept=await rsLibPut(rec);
      s.libId=rec.id; s.fresh=false; s.dirty=rev!==s.revision;
      if(copy&&!s.dirty)rseMeta(s,RS_KEYS.title,rec.title);
      s.msg=s.dirty?'저장 중에 바꾼 내용이 있습니다. 다시 저장해 주세요.':!kept?'이 브라우저에는 저장하지 못해 이번 방문 동안만 목록에 남습니다. 내보내기로 보관해 주세요.':
        copy?'사본을 저장했습니다. 지금부터 사본을 편집합니다.':'저장했습니다. 로스터 모드 목록에서 바로 고를 수 있습니다.';
      s.bad=!kept||s.dirty;
      if(UI.rs){ UI.rs.lib=null; UI.rs.libReq=false; if(UI.rs.sel===rec.id){ UI.rs.sel=null; UI.rs.preview=null; UI.rs.data=null; } }
      if(preview&&!s.dirty&&UI.rse===s&&UI.sstep==='rsedit'){
        UI.sstep='roster'; UI.rse=null; rsSt().tab='lib'; rsSt().q=''; window.scrollTo(0,0); await rsChoose(rec.id,mode==='play');
        if(mode==='post'&&UI.title&&UI.sstep==='roster'&&UI.rs?.tab==='lib'&&UI.rs.sel===rec.id&&UI.rs.preview)A.rsPublish(rec.desc);
      }
    }catch(e){ s.msg='저장하지 못했습니다. '+(e.message||''); s.bad=true; }
    finally{ s.saving=false; if(UI.rse===s)render(); }
  },
  async rseExport(){ const s=UI.rse; if(!s||!s.sheets)return;
    const codec=await rseCodec(s); if(!codec||UI.rse!==s)return;
    rseMeta(s,RS_KEYS.made,String(GAME_VER));
    try{ const {zip,bytes}=await rseFileBytes(s,codec); exlDownload(bytes,rseFileName(s,zip),zip?'application/zip':RSE_XLSX); s.msg=zip?'사진·로고를 함께 묶은 .zip으로 내보냈습니다.':'파일을 내보냈습니다.'; s.bad=false; }
    catch(e){ s.msg='파일을 만들지 못했습니다. '+(e.message||''); s.bad=true; }
    render(); },
  rseImgDel(v){ const s=UI.rse; if(!s)return; const [i,c]=String(v).split(':').map(Number), k=rseKey(s.tab), row=s.sheets[k]&&s.sheets[k][i]; if(!row)return;
    s.undo.push({k,t:s.tab,i,c,v:row[c]??''}); if(s.undo.length>RSE_UNDO)s.undo.shift(); row[c]=''; rseTouched(s); s.msg='그림을 뺐습니다. 게임 얼굴·기본 로고를 씁니다.'; s.bad=false; render(); }
});
if(typeof window!=='undefined')window.addEventListener('beforeunload',e=>{
  if(UI.title&&UI.sstep==='rsedit'&&UI.rse?.dirty){ e.preventDefault(); e.returnValue=''; }
});
if(typeof document!=='undefined'){
  document.addEventListener('change',async e=>{
    const el=e.target, s=UI.rse; if(!s||!el||!el.matches||!UI.title||UI.sstep!=='rsedit')return;
    if(el.matches('[data-rse]')){ const [i,c]=el.dataset.rse.split(':').map(Number), k=rseKey(s.tab), sh=s.sheets[k], row=sh&&sh[i]; if(!row)return;
      const v=rseCellVal(rseHead(sh)[c]||'',el.value); if(String(row[c]??'')===String(v))return;
      rseSetCell(s,i,c,v);
      if(rseWorldTab(s.tab)&&['리그','등급','포지션'].includes(rseHead(sh)[c])){render();return;}
      if(s.detail)rseUpdateTitle(s,sh,row);
      const color=el.parentElement?.querySelector('[data-rse-color]');
      if(color&&/^#[a-f0-9]{6}$/i.test(v))color.value=v;
      if(el.classList.contains('rse-auto')){ const hd=rseHead(sh); (s.autoOff??={})[JSON.stringify([exlText(row[hd.indexOf('이름')]),exlDate(exlText(row[hd.indexOf('생년월일')]??''))])+'|'+hd[c]]=1; el.classList.toggle('rse-auto',false); }
      if(s.tab==='m'){ const set=rsSettings(s.sheets), name=document.querySelector('[data-rse-name]'); if(name)name.textContent=(set.title||'이름 없는 로스터')+(set.ver?' · v'+set.ver:'')+' · '+set.y+'시즌'; }
      return; }
    if(el.matches('[data-rse-color]')){
      const [i,c]=el.dataset.rseColor.split(':').map(Number);
      const v=el.value.toUpperCase(); rseSetCell(s,i,c,v); el.nextElementSibling.value=v; return;
    }
    if(el.matches('[data-rse-img]')){ const file=el.files&&el.files[0]; if(!file)return; const [i,c]=el.dataset.rseImg.split(':').map(Number), k=rseKey(s.tab), sh=s.sheets[k], row=sh&&sh[i]; if(!row)return;
      const tab=s.tab, park=tab==='c'&&rseHead(sh)[c]==='구장 전경', badge=tab==='c'&&rseHead(sh)[c]==='로고'||tab==='w'&&rseHead(sh)[c]==='로고', part=(tab==='c'||tab==='w')&&logoPartOf(rseHead(sh)[c]), active=()=>UI.rse===s&&UI.title&&UI.sstep==='rsedit'&&s.sheets[k]===sh&&sh[i]===row&&s.tab===tab&&!s.tool;
      const put=src=>{ if(!active())return;
        const name=(park?'park-':badge||part||tab==='m'?'logo-':'photo-')+Date.now().toString(36)+(s.imgN=(s.imgN||0)+1)+(/^data:image\/png/.test(src)?'.png':'.webp');
        s.images[name]=src; s.undo.push({k,t:tab,i,c,v:row[c]??''}); if(s.undo.length>RSE_UNDO)s.undo.shift();
        while(row.length<c)row.push(''); row[c]=name; rseTouched(s); s.msg=(park?'구장 전경':part?part[1]:badge||tab==='m'?'로고':'사진')+'을 넣었습니다. 저장하면 사진과 함께 .zip 파일로 남습니다.'; s.bad=false; };
      try{ el.value=''; }catch(x){}
      /* club logos: shared crop + logo touch-up step (logoCrop, 71b_photo_edit.js); the 64px list copy is rebuilt when the set is loaded */
      if(park){
        try{
          const src=await patchNormalizeImage(file,false,false,false,PATCH_IMAGE_MAX,true);
          if(!active())return;
          put(src);s.msg='구장 전경을 넣었습니다. 이 구단을 고를 때 배경으로 표시됩니다.';
        }catch(e){if(!active())return;s.msg=e.message||'사진을 읽지 못했습니다.';s.bad=true;}
        render();return;
      }
      if(tab==='m'){ logoCrop(file,{pair:false,title:'리그 로고 자르기',done:src=>{ put(src); render(); }}); return; }
      if(part){ logoCrop(file,{pair:false,title:(exlText(row[rseHead(sh).indexOf('구단명')])||'구단')+' '+part[1]+' 자르기',done:src=>{ logoPartTrim(src).then(v=>{ put(v); render(); }); }}); return; } /* cafe 12-18 */
      if(badge){ logoCrop(file,{pair:false,title:(exlText(row[rseHead(sh).indexOf('구단명')])||exlText(row[rseHead(sh).indexOf('기본 이름')])||'구단')+' 로고 자르기',done:src=>{ put(src); render(); }}); return; }
      if(file.size>PATCH_IMAGE_INPUT_MAX){ s.msg='20MB 이하의 사진을 선택해 주세요.'; s.bad=true; render(); return; }
      if(file.type&&!/^image\/(png|webp|jpeg|gif|svg\+xml)$/.test(file.type)){ s.msg='PNG, JPG, WebP, GIF 또는 SVG를 선택해 주세요.'; s.bad=true; render(); return; }
      phCrop(file,{active,portrait:src=>{ put(src); render(); }}); return; }
    if(el.matches('[data-rse-sel]')){ s.sel[el.dataset.rseSel]=el.checked; rseSelUi(s); return; }
    if(el.matches('[data-rse-all]')){ const {idx}=rseRows(s); for(const i of idx.slice(s.page*RSE_PAGE,(s.page+1)*RSE_PAGE))s.sel[i]=el.checked; document.querySelectorAll('[data-rse-sel]').forEach(x=>{ x.checked=el.checked; }); rseSelUi(s); return; }
    if(el.matches('[data-rse-f]')){ const k=el.dataset.rseF; s[k]=el.type==='checkbox'?el.checked:el.value; if(k==='pos')rseMatchPosition(s); if(k!=='move'){ s.page=0; s.sel={}; } render(); return; }
    if(el.matches('[data-rse-file]')){ const file=el.files&&el.files[0]; if(!file)return;
      const token={}; s.opening=token;
      const current=()=>UI.rse===s&&s.opening===token&&UI.sstep==='rsedit'&&!s.tool&&!s.detail;
      s.msg='파일을 확인하고 있습니다.'; s.bad=false; render();
      try{ const data=await rsReadFile(file);
        if(!current())return;
        if(rsOtherWorkbook(data,file.name)){ rseNewTool('table'); return rseLoadTableFile(s,s.tool,file); }
        if(s.dirty&&!confirm('저장하지 않은 변경을 버리고 다른 파일을 열까요?')){ s.msg=''; render(); return; }
        if(!data.patch&&!data.photos&&(!data.sheets||!['선수','구단','기록'].some(n=>(data.sheets[n]||[]).length)))throw Error('로스터 파일에 선수·구단·기록 시트가 없습니다.');
        { const y=(data.sheets&&rsSettings(data.sheets).y)||RS_Y0, w=RS_WORLDS[y]; if(w&&w.j){ const p=rsApplyData(data,w);
          if(p.ids&&typeof confirm==='function'&&!confirm(`기본 선수 목록을 이렇게 바꿉니다.
수정 ${p.edit}명 · 추가 ${p.players}명 · 삭제 ${p.removed}명${p.errors.length?`
건너뛴 항목 ${p.errors.length}건`:''}
적용할까요?`)){ s.msg='적용하지 않았습니다.'; s.bad=false; render(); return; } } }
        const rec={id:'r'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),...rsFileMeta(data,file),added:Date.now(),bytes:new Uint8Array(await file.arrayBuffer())};
        await rsLibPut(rec); if(UI.rs){ UI.rs.lib=null; UI.rs.libReq=false; }
        if(current())rseOpen({back:s.back,data}); }
      catch(err){ if(!current())return; s.msg=err.message||'파일을 읽을 수 없습니다.'; s.bad=true; render(); }
      finally{ try{ el.value=''; }catch(x){} } }
  });
}
