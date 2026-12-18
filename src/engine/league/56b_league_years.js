/* League history by year (cafe 12-17 김응삼): one read-only source for 우승 트로피 counts, 우승팀, 지난 시즌, 포스트시즌 기록 and 리그 연감.
   Stored seasons (G.history through histList, incl. the derived start season) come first. Years before them come from the starting lore
   (CLUB_LORE titles, roster heritage), the roster file's title years and its optional per-year sheets (rosterSet.yrs / rosterSet.psr).
   Every year before clubPreEnd() is tagged pre (shown as '시작 전'). Precedence for a year's champion: stored season > file titles and
   heritage > the file's 한국시리즈 row > static lore. Pure read: no G writes, no RNG. */
const LY_RD=['tb','wc','spo','po','ks'];
const LY_NONE=new Set(['정규시즌 종료','포스트시즌 기록 없음']);
function lyClub(tid,club,y){ const id=tid==null||tid===''?null:+tid; return {tid:Number.isInteger(id)&&typeof G!=='undefined'&&G.teams&&G.teams[id]?id:null,club:club||(Number.isInteger(id)&&G.teams&&G.teams[id]?tshort(id,y):'')}; }
function lySame(a,b){ return !!a&&!!b&&(a.tid!=null&&b.tid!=null?a.tid===b.tid:a.club===b.club); }
function lyRoundKey(label){ const s=String(label||'').replace(/\s+/g,'').trim(); if(!s)return ''; const K=typeof ROUNDK!=='undefined'?ROUNDK:{};
  for(const [k,v] of Object.entries(K))if(k===s||String(v).replace(/\s+/g,'')===s)return k; if(s==='와일드카드')return 'wc'; if(s==='준PO')return 'spo'; if(s==='PO')return 'po'; return ''; }
function lyPreEnd(){ return typeof clubPreEnd==='function'?clubPreEnd():-Infinity; }
/* series of a stored season: [winner, loser, winner wins, loser wins]; ties from the games played when the days were kept */
function lySeriesOf(h){ const P=h&&h.ps; if(!P)return []; const keys=P.lg2||P.dv?[...psRoundKeys(P)]:LY_RD, out=[];
  for(const k of keys){ const r=P[k]; if(!Array.isArray(r)||r.length<2||r[0]==null)continue; const d=P.days&&P.days[k], n=d&&Array.isArray(d.d)?d.d.length:null;
    out.push({k,rn:typeof psRoundName==='function'?psRoundName(k,h.y):k,w:lyClub(r[0],null,h.y),l:lyClub(r[1],null,h.y),ww:r[2]??null,lw:r[3]??null,t:n!=null&&r[2]!=null?Math.max(0,n-r[2]-(r[3]||0)):null}); }
  return out; }
function leagueYears(){
  if(typeof G==='undefined'||!G)return [];
  const M=new Map(), pe=lyPreEnd(), RS=G.rosterSet||null;
  const get=y=>{ let e=M.get(y); if(!e){ e={y,pre:y<pe,champ:null,runner:null,kind:'',order:[],series:[],src:''}; M.set(y,e); } return e; };
  for(const h of histList()){ if(!h||!Number.isInteger(h.y))continue; const e=get(h.y); e.h=h; e.src='hist';
    if(h.champ!=null){ e.champ=lyClub(h.champ,null,h.y); e.kind='ks'; }
    if(h.runner!=null)e.runner=lyClub(h.runner,null,h.y);
    if(Array.isArray(h.order)&&h.order.length&&h.order[0]&&typeof h.order[0]==='object'&&h.order[0].w!=null){
      const fin=h.champ!=null||h.ps;
      e.order=h.order.map((o,i)=>{ const st=fin?clubSeasonResult(h,o.tid):''; return {...lyClub(o.tid,null,h.y),rk:i+1,w:o.w,l:o.l,t:o.t||0,fin:kboFinalRank(h,o.tid)||i+1,stage:LY_NONE.has(st)?'':st}; }); }
    e.series=lySeriesOf(h); }
  const free=y=>!M.has(y)||!M.get(y).h;
  /* titles: file (roster title years, heritage events) first, static lore last */
  const crown=(y,tid,club,kind,src)=>{ if(!Number.isInteger(y)||!free(y))return; const e=get(y), c=lyClub(tid,club,y); if(!c.tid&&!c.club)return;
    if(e.champ){ if(lySame(e.champ,c)&&club&&!e.champ.club0){ e.champ.club=club; e.champ.club0=1; } return; }
    e.champ=c; if(club)c.club0=1; e.kind=kind||'ks'; e.src=src; };
  /* 12-18 QC: a title year the club-history sheet also names keeps that sheet's kind (전·후기 통합 stays out of the 한국시리즈 count) */
  const hk=new Map(); for(const ev of (RS&&RS.heritage&&RS.heritage.events)||[])if(ev&&ev.kind&&ev.tid!=null&&!hk.has(ev.tid+'|'+ev.y))hk.set(ev.tid+'|'+ev.y,ev.kind);
  for(const [id,ys] of Object.entries(RS&&RS.titles||{}))for(const y of ys||[])crown(+y,+id,'',hk.get(+id+'|'+(+y))||'ks','file');
  for(const ev of (RS&&RS.heritage&&RS.heritage.events)||[])if(ev&&ev.kind)crown(ev.y,ev.tid,ev.club||'',ev.kind,'file');
  const lore=[];
  for(const t of G.teams||[]){ if(!t)continue; let L=null; try{ L=clubLoreFor(t.id); }catch(_){ L=null; } if(!L)continue;
    for(const x of L.titles||[])if(x&&x.y<pe&&!(typeof finClubEra==='function'&&finClubEra(t.id,x.y))){ if(x.der)crown(x.y,t.id,'',x.kind,L.custom?'file':'lore'); else lore.push([x.y,t.id,x.kind]); } }
  /* per-year sheets of the roster file */
  /* one row per club and year: saves imported before the 12-18 check may hold the same club twice in a year (the first row wins) */
  const once=new Set();
  for(const r of (RS&&RS.yrs)||[]){ if(!free(r.y))continue; const ck=r.y+'|'+(r.tid!=null?'t'+r.tid:'n'+(r.club||'')); if(once.has(ck))continue; once.add(ck); const e=get(r.y); e.order.push({...lyClub(r.tid,r.club,r.y),rk:r.rk??null,w:r.w??null,l:r.l??null,t:r.t??null,fin:r.fin??null,stage:r.stage||''}); }
  for(const r of (RS&&RS.psr)||[]){ if(!free(r.y))continue; const e=get(r.y); e.series.push({k:r.k||lyRoundKey(r.r),rn:r.r,w:lyClub(r.wt,r.wn,r.y),l:lyClub(r.lt,r.ln,r.y),ww:r.ww??null,lw:r.lw??null,t:r.t??null,file:1}); }
  for(const e of M.values()){ if(e.h)continue;
    e.order.sort((a,b)=>(a.rk??99)-(b.rk??99)||(a.fin??99)-(b.fin??99));
    const ks=e.series.find(s=>s.k==='ks');
    if(ks&&!e.champ){ e.champ={...ks.w}; e.kind='ks'; e.src='series'; }
    if(!e.champ){ const o=e.order.find(o=>o.fin===1&&/우승/.test(o.stage)&&!/준우승/.test(o.stage)); if(o){ e.champ={tid:o.tid,club:o.club}; e.kind='ks'; e.src='years'; } }
    if(!e.runner&&e.champ&&e.kind==='ks'){ if(ks&&lySame(ks.w,e.champ))e.runner={...ks.l}; else{ const o=e.order.find(o=>/준우승/.test(o.stage)); if(o)e.runner={tid:o.tid,club:o.club}; } }
    e.series.sort((a,b)=>LY_RD.indexOf(a.k)-LY_RD.indexOf(b.k)); }
  for(const [y,tid,kind] of lore){ if(!free(y))continue; const e=get(y); if(!e.champ){ e.champ=lyClub(tid,'',y); e.kind=kind||'ks'; e.src='lore'; } }
  return [...M.values()].filter(e=>e.champ||e.order.length||e.series.length||e.h).sort((a,b)=>a.y-b.y);
}
/* 12-18 QC: a W-L-T record with blanks kept blank: 'w-l-t' when all are known, otherwise only the known parts ('4승'); '-' when none */
function lyWLT(w,l,t){ if(w==null&&l==null&&t==null)return '-'; if(w!=null&&l!=null&&t!=null)return w+'-'+l+'-'+t; return [w!=null?w+'승':'',l!=null?l+'패':'',t!=null?t+'무':''].filter(Boolean).join(' '); }
function leagueYear(y){ return leagueYears().find(e=>e.y===+y)||null; }
/* 한국시리즈 titles per franchise (a rebrand keeps them; a replacement club and a defunct club keep their own line). pre = titles before the start */
function lyTitleCounts(L=leagueYears()){
  const rows=new Map(), key=(c,y)=>c.tid!=null?(typeof finClubId==='function'?finClubId(c.tid,y):'club:'+c.tid):'old:'+c.club;
  const row=(c,y)=>{ const k=key(c,y); let x=rows.get(k); if(!x){ x={k,tid:c.tid,club:c.club,past:c.tid==null||typeof finCurrentSeason==='function'&&!finCurrentSeason(c.tid,y),c:[],pre:0,r:0,lg:[]}; rows.set(k,x); } x.y=y; if(c.tid==null)x.club=c.club; return x; };
  for(const e of L){ if(e.champ){ const x=row(e.champ,e.y); if(e.kind==='league')x.lg.push(e.y); else{ x.c.push(e.y); if(e.pre)x.pre++; } }
    if(e.runner&&e.kind!=='league')row(e.runner,e.y).r++; }
  return [...rows.values()].filter(x=>x.c.length||x.r||x.lg.length).sort((a,b)=>b.c.length-a.c.length||b.lg.length-a.lg.length||b.r-a.r); }
/* award winners of a year: the season's ceremony (G.awards, postseason MVPs) or the roster file's 수상 rows */
const LY_AW_K={mvp:'MVP',roy:'신인왕',ksmvp:'한국시리즈 MVP',asmvp:'올스타전 MVP'};
function lyAwards(y){ const out=[], A=G.awards&&G.awards[y];
  if(A&&typeof awShown==='function'){ const sets=typeof awSets==='function'?awSets(A):[A];
    for(const S of sets){ const lg=typeof awLgTag==='function'?awLgTag(A,S):''; if(awShown(A,'mvp')){ if(S.mvp)out.push({k:'mvp',l:lg+'MVP',name:S.mvp.name,id:S.mvp.id,tid:S.mvp.t}); if(S.roy)out.push({k:'roy',l:lg+'신인왕',name:S.roy.name,id:S.roy.id,tid:S.roy.t}); }
      if(awShown(A,'gg'))for(const [pos,x] of Object.entries(S.gg||{}))if(x)out.push({k:'gg',l:'골든글러브',pos:pos.startsWith('OF')?'외야수':pos==='P'?'투수':(typeof POSK!=='undefined'&&POSK[pos])||pos,name:x.name,id:x.id,tid:x.t}); } }
  try{ const P=typeof awardPsPublic==='function'?awardPsPublic(y):null, k=P&&P.s&&P.s.ks; if(k&&(k.n||k.name))out.push({k:'ksmvp',l:'한국시리즈 MVP',name:k.n||k.name,id:k.id,tid:k.t}); }catch(_){}
  /* 12-18 QC: merged per award type; a stored award wins its own type and the roster file's rows fill the other types */
  const has=new Set(out.map(x=>x.k));
  if(typeof rsAwardRows==='function')for(const o of rsAwardRows(G))if(o.y===+y&&!has.has(o.k||(o.pos?'gg':'mvp')))out.push({k:o.k||(o.pos?'gg':'mvp'),l:o.k?LY_AW_K[o.k]:o.pos?'골든글러브':'MVP',pos:o.pos||'',name:o.name,id:o.id,club:o.club,pre:1});
  return out; }
