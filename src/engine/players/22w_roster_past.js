/* ===== 12-19 unified ids, stage d: pre-start people and former clubs from roster files (cafe 1168, UNIFIED-ID-PLAN.md section 5) =====
   Four optional sheets. A file without them reads exactly as before; the game itself never supplies real people.
     은퇴인물     one row per person who retired before the game starts: 인물번호 (required, unique in the sheet), 이름, bio and career totals.
     은퇴기록     that person's season lines (인물번호 + 연도). A person with season lines is kept in full.
     옛구단       a club that no longer exists: 구단번호 (required, unique in the sheet), 이름, years, parent, stadium, successor (a current club id).
     옛구단성적   its season results (구단번호 + 연도).
   Record level of a person (lv): 2 full = has season lines, 1 summary = career totals only, 0 name only.
   Stored in G.rosterSet.past={v,people:[...],clubs:[...]} and nowhere else: NOT in G.arch. G.arch is read by about ninety files (club
     totals, achievements, awards, portraits...), and a roster-file-only person there would have to satisfy every one of them. The people
     are read through rsPastPerson / personOf (kind 'pre') and shown on their own page (72x_roster_past).
   Numbers: uidSync registers 'pre:<인물번호>' (P 20,000,000~) and 'old:<구단번호>' (C 20000~) in G.uid, so the file number and the game
     number stay paired across exports. No RNG, no G.nextId, no player or club objects.
   Caps: 2,000 people in full (the rest keep totals only), 12,000 people, 200 clubs, about 6 MB of JSON; a preview note says what was reduced. */
const RS_PAST_V=1, RS_PAST_FULL=2000, RS_PAST_MAX=12000, RS_PAST_LINES=40000, RS_PAST_CLUBS=200, RS_PAST_SEASONS=8000, RS_PAST_BYTES=6000000;
const RS_PAST_P='은퇴인물', RS_PAST_L='은퇴기록', RS_PAST_C='옛구단', RS_PAST_S='옛구단성적';
/* [stored key, header, max] — batting then pitching. Innings are stored as outs (o). */
const RS_PAST_BAT=[['g','경기',4000],['pa','타석',16000],['ab','타수',15000],['h','안타',5000],['hr','홈런',900],['rbi','타점',2500],['sb','도루',1500],['bb','볼넷',2800]];
const RS_PAST_PIT=[['pg','등판',1500],['w','승',450],['l','패',350],['sv','세이브',700],['hld','홀드',500],['o','이닝',18000],['so','탈삼진',5500],['er','자책점',3000]];
const RS_PAST_STATS=[...RS_PAST_BAT,...RS_PAST_PIT];
const RS_PAST_PH=[RS_NO,'이름','생년월일','포지션','국적','출신 학교','입단 연도','은퇴 연도','소속','수상',...RS_PAST_STATS.map(x=>x[1]),'WAR','소개'];
const RS_PAST_LH=[RS_NO,'연도','당시 구단',RS_CNO,...RS_PAST_STATS.map(x=>x[1]),'WAR'];
const RS_PAST_CH=[RS_CNO,'이름','도시','창단 연도','해체 연도','모기업','구장','후신 구단','소개'];
const RS_PAST_SH=[RS_CNO,'연도','순위','승','패','무','결과'];
const rsPast=g=>{ const z=g&&g.rosterSet&&g.rosterSet.past; return z&&typeof z==='object'&&Array.isArray(z.people)&&Array.isArray(z.clubs)?z:null; };
const rsPastHas=(g=G)=>{ const z=rsPast(g); return !!z&&(z.people.length>0||z.clubs.length>0); };
const rsPastLv=p=>p&&Array.isArray(p.L)&&p.L.length?2:p&&p.tot&&Object.keys(p.tot).length?1:0;
const rsPastIp=o=>o==null?'':Math.floor(o/3)+(o%3?'.'+o%3:'');
function rsPastPerson(no,g=G){ const z=rsPast(g); if(!z||no==null)return null; const k=rsNoKey(no); return z.people.find(p=>p.no===k)||null; }
function rsPastClub(no,g=G){ const z=rsPast(g); if(!z||no==null)return null; const k=rsNoKey(no); return z.clubs.find(c=>c.no===k)||null; }
/* the club cell of a season line: an old club number, else the text as written */
function rsPastLineClub(l,g=G){ const c=l&&l.cno?rsPastClub(l.cno,g):null; return c?c.name:(l&&l.club)||''; }
function rsPastStatCells(s){ return RS_PAST_STATS.map(([k])=>s&&s[k]!=null?(k==='o'?rsPastIp(s[k]):s[k]):''); }
function rsPastBook(g,empty=false){
  const z=rsPast(g), out={}, v=x=>x??'';
  if(empty||z&&z.people.length){
    out[RS_PAST_P]=[RS_PAST_PH.slice(),...((z&&z.people)||[]).map(p=>[p.no,p.name,v(p.birth),v(p.pos),v(p.nat),v(p.school),v(p.y0),v(p.y1),v(p.clubs),v(p.aw),...rsPastStatCells(p.tot),p.tot&&p.tot.war!=null?p.tot.war:'',v(p.bio)])];
    const lines=((z&&z.people)||[]).flatMap(p=>(p.L||[]).map(l=>[p.no,l.y,v(l.club),v(l.cno),...rsPastStatCells(l),l.war!=null?l.war:'']));
    if(empty||lines.length)out[RS_PAST_L]=[RS_PAST_LH.slice(),...lines];
  }
  if(empty||z&&z.clubs.length){
    out[RS_PAST_C]=[RS_PAST_CH.slice(),...((z&&z.clubs)||[]).map(c=>[c.no,c.name,v(c.city),v(c.y0),v(c.y1),v(c.parent),v(c.stad),v(c.succ),v(c.bio)])];
    const rows=((z&&z.clubs)||[]).flatMap(c=>(c.S||[]).map(s=>[c.no,s.y,v(s.rk),v(s.w),v(s.l),v(s.t),v(s.res)]));
    if(empty||rows.length)out[RS_PAST_S]=[RS_PAST_SH.slice(),...rows];
  }
  return out;
}
const rsPastFree=(v,len)=>{ const s=exlText(v).replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' '); return s.length<=len?s:null; };
/* stat cells of one row -> {key:number} (empty cells are left out). Returns null and reports through fail() on a bad cell. */
function rsPastReadStats(get,fail,who){
  const s={};
  for(const [k,h,max] of RS_PAST_STATS){ const c=get(h); if(!c)continue;
    if(k==='o'){ const m=/^(\d+)(?:\.([012]))?$/.exec(c), o=m?Number(m[1])*3+Number(m[2]||0):NaN; if(!(o<=max)){ fail(who+'의 이닝을 확인해 주세요. 소수점은 .1 또는 .2입니다.'); return null; } s.o=o; continue; }
    const n=rsWorldNum(c,0,max); if(Number.isNaN(n)){ fail(who+'의 '+h+' 값을 확인해 주세요(0~'+max.toLocaleString('ko-KR')+').'); return null; } s[k]=n; }
  const w=get('WAR'); if(w){ const n=Number(w); if(!/^-?\d+(\.\d+)?$/.test(w)||!(n>=-30&&n<=250)){ fail(who+'의 WAR 값을 확인해 주세요.'); return null; } s.war=Math.round(n*10)/10; }
  if(s.h>s.ab||s.ab>s.pa||s.hr>s.h){ fail(who+'의 타석·타수·안타·홈런 크기를 확인해 주세요.'); return null; }
  return s;
}
/* Read the four sheets into G.rosterSet.past. Whole-file import only (the sheets describe the world before the start). */
function rsPastApply(book,res){
  const has=k=>Array.isArray(book&&book[k])&&book[k].length>1;
  if(![RS_PAST_P,RS_PAST_L,RS_PAST_C,RS_PAST_S].some(has))return;
  if(!G.rosterSet)return;
  const start=G.rosterSet.y||G.startY||G.year, n0=res.errors.length;
  const year=(c,lo,hi)=>rsWorldNum(c,lo,hi);
  const clubs=new Map(), people=new Map();
  rsExtraRows(book,RS_PAST_C,RS_PAST_CLUBS,[RS_CNO,'이름'],res,(get,fail)=>{
    const no=rsNoKey(get(RS_CNO)), name=get('이름'); if(!no||!rsWorldText(name,32))return fail('구단번호와 이름을 확인해 주세요.');
    if(clubs.has(no))return fail('구단번호 '+rsNoText(get(RS_CNO))+'이(가) 두 번 나옵니다.');
    const city=get('도시'), parent=rsPastFree(get('모기업'),40), stad=rsPastFree(get('구장'),40), bio=rsPastFree(get('소개'),300);
    const y0=year(get('창단 연도'),1850,start-1), y1=year(get('해체 연도'),1850,start-1), sc=get('후신 구단'), succ=sc===''?null:rsWorldNum(sc,0,G.teams.length-1);
    if(city&&!rsWorldText(city,24)||parent==null||stad==null||bio==null||Number.isNaN(y0)||Number.isNaN(y1)||y0!=null&&y1!=null&&y1<y0||Number.isNaN(succ))return fail(name+'의 도시, 연도(게임 시작 전), 모기업, 구장, 후신 구단(구단 시트의 id), 소개를 확인해 주세요.');
    clubs.set(no,{no,name,...(city?{city}:{}),...(y0!=null?{y0}:{}),...(y1!=null?{y1}:{}),...(parent?{parent}:{}),...(stad?{stad}:{}),...(succ!=null?{succ}:{}),...(bio?{bio}:{}),S:[]});
  });
  rsExtraRows(book,RS_PAST_S,RS_PAST_SEASONS,[RS_CNO,'연도'],res,(get,fail)=>{
    const c=clubs.get(rsNoKey(get(RS_CNO))); if(!c)return fail('옛구단 시트에 없는 구단번호입니다.');
    const y=year(get('연도'),1850,start-1), num=(k,max)=>rsWorldNum(get(k),0,max), r={y,rk:num('순위',64),w:num('승',400),l:num('패',400),t:num('무',400)}, text=rsPastFree(get('결과'),40);
    if(!y||Object.values(r).some(Number.isNaN)||text==null)return fail(c.name+'의 연도(게임 시작 전), 순위, 승패, 결과를 확인해 주세요.');
    if(c.S.some(s=>s.y===y))return fail(c.name+'의 '+y+'년이 두 번 나옵니다.');
    c.S.push(Object.fromEntries(Object.entries({...r,res:text||null}).filter(([,x])=>x!=null)));
  });
  rsExtraRows(book,RS_PAST_P,RS_PAST_MAX,[RS_NO,'이름'],res,(get,fail)=>{
    const no=rsNoKey(get(RS_NO)), name=get('이름'); if(!no||!rsWorldText(name,32))return fail('인물번호와 이름을 확인해 주세요.');
    if(people.has(no))return fail('인물번호 '+rsNoText(get(RS_NO))+'이(가) 두 번 나옵니다.');
    const birth=rsWorldBirth(get('생년월일')), pc=get('포지션'), isP=['P','투수','SP','RP'].includes(pc)||(pc?rsInPos(pc)==='P'||['SP','RP'].includes(rsInPos(pc)):false), pos=!pc?null:isP?'P':rsInPos(pc);
    const nat=get('국적'), school=get('출신 학교'), text=rsPastFree(get('소속'),160), aw=rsPastFree(get('수상'),240), bio=rsPastFree(get('소개'),300);
    const y0=year(get('입단 연도'),1850,start-1), y1=year(get('은퇴 연도'),1850,start-1);
    if(get('생년월일')&&!birth||pc&&!isP&&!POS_F.includes(pos)&&pos!=='DH'||nat&&!rsWorldText(nat,24)||school&&!rsWorldText(school,64)||text==null||aw==null||bio==null||Number.isNaN(y0)||Number.isNaN(y1)||y0!=null&&y1!=null&&y1<y0)
      return fail(name+'의 생년월일, 포지션, 국적, 학교, 연도(게임 시작 전), 소속·수상·소개 길이를 확인해 주세요.');
    const tot=rsPastReadStats(get,fail,name); if(!tot)return;
    people.set(no,{no,name,...(birth?{birth}:{}),...(pos?{pos,isP}:{}),...(nat?{nat}:{}),...(school?{school}:{}),...(y0!=null?{y0}:{}),...(y1!=null?{y1}:{}),...(text?{clubs:text}:{}),...(aw?{aw}:{}),...(bio?{bio}:{}),...(Object.keys(tot).length?{tot}:{}),L:[]});
  });
  rsExtraRows(book,RS_PAST_L,RS_PAST_LINES,[RS_NO,'연도'],res,(get,fail)=>{
    const p=people.get(rsNoKey(get(RS_NO))); if(!p)return fail('은퇴인물 시트에 없는 인물번호입니다.');
    const y=year(get('연도'),1850,start-1), club=get('당시 구단'), cc=get(RS_CNO), cno=cc?rsNoKey(cc):'';
    if(!y||club&&!rsWorldText(club,32)||cno&&!clubs.has(cno))return fail(p.name+'의 연도(게임 시작 전), 당시 구단, 구단번호(옛구단 시트)를 확인해 주세요.');
    const s=rsPastReadStats(get,fail,p.name+' '+y+'년'); if(!s)return;
    if(p.L.some(l=>l.y===y&&(l.club||'')===club&&(l.cno||'')===cno))return fail(p.name+'의 '+y+'년 같은 구단 줄이 두 번 나옵니다.');
    p.L.push({y,...(club?{club}:{}),...(cno?{cno}:{}),...s});
  });
  if(res.errors.length>n0)return;
  const P=[...people.values()], C=[...clubs.values()];
  for(const p of P){ p.L.sort((a,b)=>a.y-b.y); if(!p.L.length)delete p.L; }
  for(const c of C){ c.S.sort((a,b)=>a.y-b.y); if(!c.S.length)delete c.S; }
  /* caps: season lines are kept for the first RS_PAST_FULL people that have them, then while the whole block stays under the size limit */
  /* a person whose season lines are cut keeps the career line: the 통산 cells, else the sum of the lines */
  const had=p=>p.tot&&Object.keys(p.tot).length, drop=p=>{ if(!had(p)){ const t=rsPastTotals(p); if(t)p.tot=t; } delete p.L; };
  let cut=0, full=0;
  for(const p of P){ if(!p.L)continue; if(full<RS_PAST_FULL)full++; else { drop(p); cut++; } }
  let size=JSON.stringify({people:P,clubs:C}).length;
  for(let i=P.length-1;i>=0&&size>RS_PAST_BYTES;i--){ const p=P[i]; if(!p.L)continue; size-=JSON.stringify(p.L).length+5; drop(p); cut++; }
  if(size>RS_PAST_BYTES){ res.errors.push(RS_PAST_P+'·'+RS_PAST_C+' 시트가 너무 큽니다. 소개와 소속 글을 줄이거나 인물 수를 줄여 주세요(합계 약 6MB까지).'); return; }
  if(cut&&res.notes)res.notes.push(`${RS_PAST_P}: 시즌 기록은 ${RS_PAST_FULL.toLocaleString('ko-KR')}명·약 6MB까지 보관합니다. ${cut.toLocaleString('ko-KR')}명은 통산 기록만 넣었습니다.`);
  if(P.length||C.length)G.rosterSet.past={v:RS_PAST_V,people:P,clubs:C}; else delete G.rosterSet.past;
  res.pastPeopleN=P.length; res.pastClubN=C.length;
  try{ uidSync(); }catch(e){}
}
/* career totals shown on a card: the 통산 cells when given, else the sum of the season lines */
function rsPastTotals(p){ if(!p)return null; if(p.tot&&Object.keys(p.tot).length)return p.tot; if(!p.L||!p.L.length)return null;
  const t={}; for(const l of p.L)for(const [k] of [...RS_PAST_STATS,['war']])if(l[k]!=null)t[k]=Math.round(((t[k]||0)+l[k])*10)/10; return t; }
