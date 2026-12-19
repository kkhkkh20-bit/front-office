/* 12-19 (cafe 1158): overseas club rows in the three history sheets (구단 연도 성적 · 포스트시즌 · 구단연혁).
   A row is overseas when its 리그 cell names an overseas league, or (리그 blank) its club is not a domestic club but is an
   overseas one (built-in name or this file's 해외구단 rename). Stored apart in G.rosterSet.ovh={yrs,psr,ev} (pre-start
   years only), so domestic rows read exactly as before. An unknown league is skipped and an unknown club kept by name only,
   each with a line-numbered note, never blocking. Read by ovlFileYears / ovlClubFile; a season the game holds
   (G.ovl[lg].h or the current one) wins over the file. RNG-free; a file without such rows stores nothing. */
const RS_LG_COL='리그';
const RS_OV_ALIAS={MLB:['메이저리그','빅리그'],AAA:['트리플A','트리플에이','AAA'],NPB:['일본','일본프로야구'],CPBL:['대만','대만프로야구'],LMB:['멕시코','멕시코리그','LMB']};
/* '' domestic, a league key, or null for a league the game does not know */
function rsOvLg(v){
  const s=String(v??'').trim(), u=s.toUpperCase().replace(/\s+/g,'');
  if(!u||['국내','한국','KBO'].includes(u)||typeof lgName==='function'&&u===String(lgName('KBO')).toUpperCase().replace(/\s+/g,''))return '';
  for(const lg of OVL_LGS){
    const L=[lg,OVL_LBL[lg],...(RS_OV_ALIAS[lg]||[])];
    if(typeof lgName==='function')L.push(lgName(lg),lgName(lg,true));
    if(L.some(x=>x&&String(x).toUpperCase().replace(/\s+/g,'')===u))return lg;
  }
  return null;
}
/* name key -> [{lg,i}]: built-in names, the save's renames and the same file's 해외구단 renames (read leniently; that sheet is checked later) */
const _rsOvNm=new WeakMap();
function rsOvNames(book){
  if(book&&typeof book==='object'&&_rsOvNm.has(book))return _rsOvNm.get(book);
  const st=ovcStage(typeof G!=='undefined'&&G?.rsIntl||{});
  try{ for(const {o} of rsWorldRows(book||{},'해외구단',{errors:[]})){
    const lg=ovlKey(String(o.리그||'').toUpperCase()), no=+o['구단 번호'];
    if(!OVL_LGS.includes(lg)||!Number.isInteger(no)||no<1||no>OVL_C[lg].length)continue;
    const patch={}; if(o.구단명&&!ovcErr('disp',o.구단명))patch.disp=o.구단명;
    for(const [f,h] of RS_OVC_TXT)if(o[h]&&!ovcErr(f,o[h]))patch[f]=o[h];
    ovcPut(st,lg,no-1,patch);
  } }catch(e){}
  const M=new Map(), g={rsIntl:st}, add=(k,lg,i)=>{ k=exlNameKey(k||''); if(!k)return; const L=M.get(k)||[]; if(!L.some(x=>x.lg===lg&&x.i===i))L.push({lg,i}); M.set(k,L); };
  for(const lg of OVL_LGS)OVL_C[lg].forEach((c,i)=>{ add(ovlNmOf(g,lg,i),lg,i); add(c[0]+' '+c[1],lg,i); });
  if(book&&typeof book==='object')_rsOvNm.set(book,M);
  return M;
}
/* {lg,i} or null. With a league, a number is the club's place in that league (1 = first, as in the 해외구단 sheet). */
function rsOvClub(book,lg,v){
  v=String(v??'').trim(); if(!v)return null;
  if(lg&&/^\d+$/.test(v))return +v>=1&&+v<=OVL_C[lg].length?{lg,i:+v-1}:null;
  const L=(rsOvNames(book).get(exlNameKey(v))||[]).filter(x=>!lg||x.lg===lg);
  return L.length===1?L[0]:null;
}
const rsOvRoundKey=r=>String(r??'').trim().toUpperCase().replace(/\s+/g,'');
const rsOvFinal=(lg,r)=>{ const s=rsOvRoundKey(r); return !!s&&(s===rsOvRoundKey(OVL_PS[lg])||['결승','리그결승','시리즈결승','파이널','챔피언십','FINAL','FINALS'].includes(s)); };
const rsOvAcc=res=>res._ov??=(Object.defineProperty(res,'_ov',{value:{yrs:[],psr:[],ev:[],seen:new Set()},enumerable:false,writable:true}),res._ov);
const rsOvNote=(res,sheet,line,msg)=>(res.notes||res.skip||(res.notes=[])).push(sheet+' '+line+'행: '+msg);
/* Which side a row belongs to. Returns '' (domestic: read as before), a league key, or null (unknown league: noted and skipped). */
function rsOvSide(book,get,sheet,line,res,isDom,cols){
  const raw=get(RS_LG_COL), lg=rsOvLg(raw);
  if(lg===null){ rsOvNote(res,sheet,line,'모르는 리그('+get(RS_LG_COL)+')입니다. 이 행은 건너뜁니다.'); return null; }
  if(lg||String(raw??'').trim())return lg;
  const vals=cols.map(get).filter(Boolean);
  if(!vals.length||vals.some(isDom))return '';
  const hit=vals.map(v=>rsOvClub(book,'',v));
  if(hit.every(Boolean)&&hit.every(x=>x.lg===hit[0].lg))return hit[0].lg;
  return '';
}
function rsOvYearRow(book,lg,get,fail,line,res,start){
  const A=rsOvAcc(res), y=get('연도');
  if(!/^\d{4}$/.test(y)||+y<1850||+y>=start)return fail('시작 시즌 전의 연도를 네 자리로 입력하세요.');
  const cn=get('구단'), then=get('당시 구단명'), txt=(v,n)=>[...v].length<=n&&!/[<>\u0000-\u001f]/.test(v);
  if(!cn&&!then)return fail('구단 또는 당시 구단명을 입력하세요.');
  if(!txt(cn,48)||!txt(then,48)||!txt(get('가을야구 단계'),20))return fail('구단명은 48자, 가을야구 단계는 20자 이내로 입력하세요.');
  const num=(v,max)=>v===''?null:/^\d+$/.test(v)&&+v<=max?+v:NaN;
  const N={rk:num(get('정규 순위'),40),w:num(get('승'),200),l:num(get('패'),200),t:num(get('무'),200),fin:num(get('최종 순위'),40)};
  if(Object.values(N).some(Number.isNaN))return fail('순위와 승·패·무는 숫자로 입력하세요.');
  const k=rsOvClub(book,lg,cn)||(!cn?rsOvClub(book,lg,then):null);
  if(!k)rsOvNote(res,RS_YEAR_SHEET,line,(OVL_LBL[lg]||lg)+'에서 구단('+(cn||then)+')을 찾지 못했습니다. 리그 기록에 이름으로만 남깁니다.');
  const key=['oy',lg,+y,k?'c'+k.i:'n'+(then||cn)].join('|');
  if(A.seen.has(key))return rsOvNote(res,RS_YEAR_SHEET,line,y+'년 '+(k?ovlNm(lg,k.i):then||cn)+' 행이 두 번 있습니다. 앞 행만 씁니다.');
  A.seen.add(key);
  A.yrs.push({lg,y:+y,...(k?{c:k.i}:{}),club:then||(!k?cn:''),...Object.fromEntries(Object.entries(N).filter(([,x])=>x!=null)),stage:get('가을야구 단계')});
}
function rsOvPsRow(book,lg,get,fail,line,res,start){
  const A=rsOvAcc(res), y=get('연도');
  if(!/^\d{4}$/.test(y)||+y<1850||+y>=start)return fail('시작 시즌 전의 연도를 네 자리로 입력하세요.');
  const r=get('라운드'), wn=get('승리 구단'), ln=get('패배 구단'), txt=(v,n)=>[...v].length<=n&&!/[<>\u0000-\u001f]/.test(v);
  if(!r||!wn||!ln||!txt(r,20)||!txt(wn,48)||!txt(ln,48))return fail('라운드는 20자, 구단은 48자 이내로 모두 입력하세요.');
  if(wn===ln)return fail('승리 구단과 패배 구단이 같습니다.');
  const num=v=>v===''?null:/^\d+$/.test(v)&&+v<=10?+v:NaN, N={ww:num(get('승')),lw:num(get('패')),t:num(get('무'))};
  if(Object.values(N).some(Number.isNaN))return fail('승·패·무는 0~10 사이 숫자로 입력하세요.');
  const wk=rsOvClub(book,lg,wn), lk=rsOvClub(book,lg,ln), f=rsOvFinal(lg,r);
  if(wk&&lk&&wk.i===lk.i)return fail('승리 구단과 패배 구단이 같습니다.');
  for(const [v,k] of [[wn,wk],[ln,lk]])if(!k)rsOvNote(res,RS_PS_SHEET,line,(OVL_LBL[lg]||lg)+'에서 구단('+v+')을 찾지 못했습니다. 이름으로만 남깁니다.');
  const key=['op',lg,+y,r,wn,ln].join('|');
  if(A.seen.has(key))return fail('같은 시리즈가 앞 행에 있습니다.'); A.seen.add(key);
  if(f){ if(A.seen.has('of|'+lg+'|'+y))return fail(y+'년 '+(OVL_LBL[lg]||lg)+' 결승이 두 번 있습니다.'); A.seen.add('of|'+lg+'|'+y); }
  A.psr.push({lg,y:+y,r,...(f?{f:1}:{}),wn,...(wk?{wc:wk.i}:{}),ln,...(lk?{lc:lk.i}:{}),...Object.fromEntries(Object.entries(N).filter(([,x])=>x!=null))});
}
function rsOvStoryRow(book,lg,get,fail,line,res,start){
  const A=rsOvAcc(res), v=get('구단 번호'), y=get('연도'), desc=get('내용'), label=get('우승 구분'), club=get('당시 구단');
  const k=rsOvClub(book,lg,v)||(!v?rsOvClub(book,lg,club):null);
  if(!k)return rsOvNote(res,'구단연혁',line,(OVL_LBL[lg]||lg)+'에서 구단('+(v||club)+')을 찾지 못했습니다. 이 행은 건너뜁니다.');
  if(!/^\d{4}$/.test(y)||+y<1800||+y>=start)return fail('시작 시즌 전의 연도를 입력하세요.');
  const txt=(s,n)=>[...s].length<=n&&!/[<>\u0000-\u001f]/.test(s);
  if(!txt(desc,180)||!txt(club,48)||(!desc&&!label))return fail('내용은 180자, 당시 구단은 48자 이내로 입력하세요.');
  const kind=!label?'':label==='우승'||label.replace(/\s+/g,'')===String(OVL_PS[k.lg]).replace(/\s+/g,'')||label.replace(/\s+/g,'')===String(OVL_PS[k.lg]).replace(/\s+/g,'')+'우승'?'ch':null;
  if(kind===null)return fail('해외 구단의 우승 구분은 우승 또는 '+OVL_PS[k.lg]+'입니다. 우승 기록이 아니면 비워 두세요.');
  const key=JSON.stringify(['oe',k.lg,k.i,+y,desc,kind]);
  if(A.seen.has(key))return fail('같은 연혁이 이미 있습니다.'); A.seen.add(key);
  if(kind){ const ck='oc|'+k.lg+'|'+y; if(A.seen.has(ck))return fail(y+'년 '+(OVL_LBL[k.lg]||k.lg)+' 우승 기록이 겹칩니다.'); A.seen.add(ck); }
  A.ev.push({lg:k.lg,c:k.i,y:+y,text:desc||OVL_PS[k.lg]+' 우승',kind,club});
}
/* write what the readers collected. live (in-game 구단 역사 import): a club that already has overseas history keeps it */
function rsOvCommit(res,live=false){
  const A=res&&res._ov; if(!A||!G.rosterSet)return 0;
  const cur=G.rosterSet.ovh||{}, out={...cur}; let n=0;
  for(const k of ['yrs','psr','ev']){ const L=A[k]; if(!L.length)continue;
    if(live){ const used=new Set((cur[k]||[]).map(e=>e.lg+':'+e.c)), add=L.filter(e=>!used.has(e.lg+':'+e.c));
      for(const e of L)if(used.has(e.lg+':'+e.c))(res.skip||res.notes||[]).push(ovlNm(e.lg,e.c)+' · 기존 해외 구단 연혁 유지');
      if(add.length){ out[k]=[...(cur[k]||[]),...add]; n+=add.length; } }
    else{ out[k]=L.slice(); n+=L.length; }
    A[k]=[]; }
  if(n){ G.rosterSet.ovh=out; res.ovN=(res.ovN||0)+n; }
  return n;
}
/* export rows (appended after the domestic rows; 리그 is the last column) */
function rsOvBookRows(g,k){
  const H=g?.rosterSet?.ovh, L=H&&Array.isArray(H[k])?H[k]:[], v=x=>x??'', lbl=lg=>OVL_LBL[lg]||lg, nm=(lg,c)=>c!=null&&OVL_C[lg]?.[c]?ovlNmOf(g,lg,c):'';
  if(k==='yrs')return L.map(r=>[r.y,nm(r.lg,r.c),r.club||'',v(r.rk),v(r.w),v(r.l),v(r.t),v(r.fin),r.stage||'',lbl(r.lg)]);
  if(k==='psr')return L.map(r=>[r.y,r.r,r.wn,r.ln,v(r.ww),v(r.lw),v(r.t),lbl(r.lg)]);
  return L.map(e=>[e.c+1,e.y,e.text,e.kind?'우승':'',e.club||'',lbl(e.lg)]);
}
/* Help-sheet example rows with the game's built-in overseas names */
function rsOvHelp(){
  const a=ovlNmOf(null,'NPB',0), b=ovlNmOf(null,'NPB',1), m=ovlNmOf(null,'MLB',0);
  return [
    [RS_YEAR_SHEET,RS_LG_COL+' (해외 구단)','해외 구단도 됩니다. 리그 칸에 MLB·트리플A·NPB·CPBL·멕시코리그 중 하나를 적고 구단에 해외 구단명(또는 해외구단 시트의 구단 번호)을 적습니다. 리그를 비우면 국내 구단이고, 국내에 없는 구단명은 해외 구단명으로 찾습니다. 모르는 리그는 건너뛰고, 찾지 못한 구단은 리그 기록에 이름으로만 남기며 둘 다 경고만 합니다.'],
    [RS_YEAR_SHEET,'해외 구단 예시','2015 · '+a+' · (비움) · 1 · 88 · 52 · 3 · 1 · 우승 · NPB'],
    [RS_PS_SHEET,'해외 구단 예시','2015 · '+OVL_PS.NPB+' · '+a+' · '+b+' · 4 · 1 · 0 · NPB. 라운드에 리그의 결승 이름('+OVL_PS.MLB+'·'+OVL_PS.NPB+' 등)이나 결승을 적으면 그해 우승·준우승이 됩니다.'],
    ['구단연혁','해외 구단 예시','리그 칸을 쓰면 해외 구단 역사가 됩니다. 예: 3 · 1998 · 첫 우승 · 우승 · (비움) · MLB → '+ovlNmOf(null,'MLB',2)+'. 구단 번호는 해외구단 시트의 번호이고 구단명('+m+' 등)도 됩니다. 우승 구분은 우승 또는 리그의 결승 이름입니다.']
  ];
}
/* ---- read side (pure: no G writes, no RNG) ---- */
function ovlFilePlayed(lg){ const L=typeof G!=='undefined'&&G?.ovl?.[lg]; const S=new Set(((L&&L.h)||[]).map(h=>h&&h.y)); if(L&&L.cur)S.add(L.cur.y); return S; }
/* the file's years of one league that the game does not hold, oldest first:
   {y,ch,ru,order:[{c,club,rk,w,l,t,fin,stage}],series:[{r,f,w:{c,club},l:{c,club},ww,lw,t}]}; ch/ru = {c,club} */
const ovlFileSameClub=(a,b)=>!!a&&!!b&&(a.c!=null&&b.c!=null?a.c===b.c:!!a.club&&a.club===b.club);
function ovlFileYears(lg){
  lg=ovlKey(lg); const H=typeof G!=='undefined'&&G?.rosterSet?.ovh; if(!H||!OVL_C[lg])return [];
  const start=G.rosterSet.y||G.year, held=ovlFilePlayed(lg), free=y=>Number.isInteger(y)&&y<start&&!held.has(y), M=new Map();
  const get=y=>{ let e=M.get(y); if(!e){ e={y,lg,ch:null,ru:null,order:[],series:[]}; M.set(y,e); } return e; };
  const who=(c,club)=>({c:Number.isInteger(c)&&OVL_C[lg][c]?c:null,club:club||''});
  for(const e of H.ev||[])if(e&&e.lg===lg&&e.kind&&free(e.y)){ const x=get(e.y); if(!x.ch)x.ch=who(e.c,e.club); }
  for(const r of H.yrs||[])if(r&&r.lg===lg&&free(r.y))get(r.y).order.push({...who(r.c,r.club),rk:r.rk??null,w:r.w??null,l:r.l??null,t:r.t??null,fin:r.fin??null,stage:r.stage||''});
  for(const s of H.psr||[])if(s&&s.lg===lg&&free(s.y))get(s.y).series.push({r:s.r,f:!!s.f&&rsOvFinal(lg,s.r),w:who(s.wc,s.wn),l:who(s.lc,s.ln),ww:s.ww??null,lw:s.lw??null,t:s.t??null});
  for(const e of M.values()){
    e.order.sort((a,b)=>(a.rk??99)-(b.rk??99)||(a.fin??99)-(b.fin??99));
    const fin=e.series.find(s=>s.f);
    if(!e.ch&&fin)e.ch={...fin.w};
    if(!e.ch){ const o=e.order.find(o=>/우승/.test(o.stage)&&!/준우승/.test(o.stage)); if(o)e.ch={c:o.c,club:o.club}; }
    if(e.ch&&!e.ru){ if(fin&&ovlFileSameClub(fin.w,e.ch))e.ru={...fin.l}; else{ const o=e.order.find(o=>/준우승/.test(o.stage)); if(o)e.ru={c:o.c,club:o.club}; } }
    e.series.sort((a,b)=>a.f-b.f);
  }
  return [...M.values()].sort((a,b)=>a.y-b.y);
}
/* one club: its file seasons (newest first) and history lines (oldest first) */
function ovlClubFile(lg,c){
  lg=ovlKey(lg); const H=typeof G!=='undefined'&&G?.rosterSet?.ovh; if(!H||!OVL_C[lg])return {years:[],ev:[],titles:[]};
  const years=[];
  for(const e of ovlFileYears(lg)){ const o=e.order.find(o=>o.c===c), ch=!!e.ch&&e.ch.c===c, ru=!!e.ru&&e.ru.c===c;
    if(o||ch||ru)years.push({y:e.y,club:o?.club||'',rk:o?.rk??null,w:o?.w??null,l:o?.l??null,t:o?.t??null,fin:o?.fin??null,stage:o?.stage||'',ch,ru}); }
  const start=G.rosterSet.y||G.year, ev=(H.ev||[]).filter(e=>e&&e.lg===lg&&e.c===c&&e.y<start).sort((a,b)=>a.y-b.y);
  return {years:years.reverse(),ev,titles:years.filter(x=>x.ch).map(x=>x.y).sort((a,b)=>a-b)};
}
