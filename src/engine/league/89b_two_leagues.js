/* ===== Two leagues (owner 12-10, expansion-20 plan stage 2) =====
   Dormant below 14 clubs: G.lg2 is created only when the council first takes up the split, so new games and old saves are unchanged.
   - Council (Dec 3 agenda, Dec 12 vote, majority of votes cast): from 14 clubs the split may be tabled (the user from the 협회 screen until Dec 2,
     or the association with a keyed chance once LG2_GAP seasons have passed since the last vote); at 16+ clubs it is on the agenda every year until it passes.
   - Split by region: clubs sorted north -> south (city latitude), the northern half is league 0. Clubs that join later go to the smaller league
     (equal: the league whose average latitude is nearer). After the split, expansion adds a pair (one club per league) so the leagues stay equal.
   - A passed split takes effect the next season if the club count is even; with an odd count it waits for the season the leagues are equal.
   - Formats by league size m (both leagues): in-league series lengths per opponent + interleague series per opponent, 144 games:
     7: 6x17 + 7x6 · 8: 7x16 + 8x4 (Japanese format) · 9: 8x14 + 8 of 9 x4 · 10: 9x12 + 9 of 10 x4 (opponents left out rotate yearly).
   - Postseason (08_season_events): per league 2nd v 3rd best-of-3, then 1st (one win in hand) best-of-6; the two champions meet in the Korean Series.
   - All-star game: league vs league (91_league_events allStarSide). Draft, FA, trades and the cap stay one market.
   RNG: no main R(); AI votes use hn, the association's own proposal a keyed withRng. */
const LG2_PROP=14, LG2_MUST=16, LG2_GAP=2;
const LG2_NAMES=['북부 리그','남부 리그'];
const LG2_LAT={서울:37.57,인천:37.46,수원:37.26,고양:37.66,성남:37.42,용인:37.24,화성:37.2,부천:37.5,안산:37.32,평택:36.99,원주:37.34,춘천:37.88,강릉:37.75,
  대전:36.35,청주:36.64,천안:36.81,세종:36.48,광주:35.16,전주:35.82,순천:34.95,목포:34.81,부산:35.18,대구:35.87,울산:35.54,창원:35.23,포항:36.02,김해:35.23,제주:33.5};
const LG2_REG_LAT={수도권:37.4,강원:37.6,충청:36.6,호남:35.2,영남:35.5,제주:33.5};
function lg2Lat(t){ if(!t)return 36; const v=LG2_LAT[t.city]; if(v!=null)return v; const r=typeof popReg==='function'?popReg(t.city,t):null; return LG2_REG_LAT[r]??36; }
function lg2St(){ return G.lg2||(G.lg2={on:false,from:null,last:null,prop:null,hist:[],L:{},names:LG2_NAMES.slice()}); }
/* pure reads (renders call these) */
function lg2Name(i){ const S=typeof G!=='undefined'&&G&&G.lg2; const n=S&&S.names&&S.names[i]; return n||LG2_NAMES[i]||''; }
function lg2Of(tid){ const S=typeof G!=='undefined'&&G&&G.lg2; if(!S||!S.on||!S.L)return null; const v=S.L[tid]; return v===0||v===1?v:null; }
/* split in force for season y (default: the season on the calendar) */
function lg2Split(y){ if(typeof G==='undefined'||!G||!G.lg2||!G.teams)return false; const S=G.lg2; if(!S.on||S.from==null)return false;
  y=y??((G.sea&&G.sea.y)??G.year); if(S.from>y)return false; const T=seaTeams(y); if(T.length<LG2_PROP||T.length%2)return false;
  let n0=0; for(const t of T){ const v=S.L[t.id]; if(v===0)n0++; else if(v!==1)return false; } return n0*2===T.length; }
function lg2Teams(i,y){ return seaTeams(y).filter(t=>lg2Of(t.id)===i); }
/* region split: northern half = league 0 (ties: lower id first) */
function lg2Assign(){ const S=lg2St(), T=G.teams.slice().sort((a,b)=>lg2Lat(b)-lg2Lat(a)||a.id-b.id), h=Math.ceil(T.length/2); S.L={}; T.forEach((t,i)=>{ S.L[t.id]=i<h?0:1; }); return S.L; }
/* a club joining after the split: the smaller league, else the league whose average latitude is nearer */
function lg2Join(tid){ const S=G.lg2; if(!S||!S.on)return null; const t=team(tid); const n=[0,1].map(i=>G.teams.filter(x=>x.id!==tid&&S.L[x.id]===i));
  let i; if(n[0].length!==n[1].length)i=n[0].length<n[1].length?0:1; else { const m=n.map(L=>L.length?avg(L.map(lg2Lat)):36), la=lg2Lat(t); i=Math.abs(la-m[0])<=Math.abs(la-m[1])?0:1; }
  S.L[tid]=i; return i; }
/* expansion after the split adds two clubs at once while the leagues are equal (16 -> 18 -> 20) */
function lg2PairExp(){ const S=typeof G!=='undefined'&&G&&G.lg2; return !!(S&&S.on&&G.teams.length%2===0); }
/* past 16 clubs only with two leagues */
function lg2ExpBlock(){ return G.teams.length>=LG2_MUST&&!(G.lg2&&G.lg2.on); }
/* ---------- schedule ---------- */
const LG2_FMT={7:{lin:[3,3,3,3,3,2],lout:[3,3],k:7},8:{lin:[3,3,3,3,2,2],lout:[2,2],k:8},9:{lin:[3,3,2,2,2,2],lout:[2,2],k:8},10:{lin:[3,3,2,2,2],lout:[2,2],k:9}};
function lg2Fmt(y){ if(!lg2Split(y))return null; const m=lg2Teams(0,y).length; return LG2_FMT[m]?{m,...LG2_FMT[m]}:null; }
function lg2Games(y){ const F=lg2Fmt(y); return F?sum(F.lin)*(F.m-1)+sum(F.lout)*F.k:null; }
function lg2RR(ids){ const a=ids.slice(); if(a.length%2)a.push(null); const T=a.length, out=[]; let arr=a.slice();
  for(let r=0;r<T-1;r++){ const pr=[]; for(let i=0;i<T/2;i++){ const x=arr[i], z=arr[T-1-i]; if(x!=null&&z!=null)pr.push([x,z]); } out.push(pr); arr=[arr[0],arr[T-1],...arr.slice(1,T-1)]; } return out; }
/* rounds for buildCalendar: [{pr, lens}] — in-league rounds of both leagues side by side, then interleague rounds (k of m, rotating by year) */
function lg2Rounds(y){ const F=lg2Fmt(y); if(!F)return null; const A=lg2Teams(0,y).map(t=>t.id).sort((a,b)=>a-b), B=lg2Teams(1,y).map(t=>t.id).sort((a,b)=>a-b);
  const ra=lg2RR(A), rb=lg2RR(B), out=[]; for(let r=0;r<ra.length;r++)out.push({pr:[...ra[r],...(rb[r]||[])],lens:F.lin});
  for(let r=0;r<F.m;r++){ if((r+y)%F.m>=F.k)continue; out.push({pr:A.map((a,i)=>[a,B[(i+r)%F.m]]),lens:F.lout}); } return out; }
/* ---------- council vote ---------- */
function lg2Lean(t,y,N){ return .25*(N-15)+((t.market??1)<1?.05:-.05)+hn('lg2'+y,t.id)*.35; } /* small markets like the regional league (rivals nearby), big ones the national gate */
function lg2Vote(t,P){ let v=lg2Lean(t,P.y,P.n); if(P.by===G.user&&t.id!==G.user&&!G.unemp){ const r=t.rel??50; v+=r>=70?.2:r>=60?.1:r<35?-.1:0; } return v>0; }
function lg2CanPropose(){ if(!asEmp())return '구단을 맡고 있을 때만 안건을 올릴 수 있습니다.'; const N=G.teams.length; if(G.lg2&&G.lg2.on)return '이미 양대 리그로 나누기로 했습니다.';
  if(N<LG2_PROP)return `${LG2_PROP}구단부터 올릴 수 있습니다.`; if(N>=LG2_MUST)return `${LG2_MUST}구단부터는 해마다 협회가 안건을 올립니다.`; if(G.day>=KD(12,3))return '올해 안건 접수는 12월 2일에 끝났습니다.';
  const S=G.lg2; if(S&&S.prop&&S.prop.y===G.year)return '올해는 이미 안건이 올라가 있습니다.'; if(S&&S.last!=null&&G.year-S.last<LG2_GAP)return `표결한 지 ${LG2_GAP}년이 지나야 다시 올릴 수 있습니다(${S.last+LG2_GAP}년부터).`; return ''; }
function lg2Propose(){ const w=lg2CanPropose(); if(w)return w; const S=lg2St(); S.prop={y:G.year,by:G.user,n:G.teams.length};
  wire('리그',`${tshort(G.user)} ${meName()||'단장'} 단장, 양대 리그 전환 안건 상정`,{tid:G.user}); return ''; }
function lg2Call(){ const N=G.teams.length; if(N<LG2_PROP)return; const S=lg2St(); if(S.on)return;
  if(!(S.prop&&S.prop.y===G.year)){ if(N>=LG2_MUST)S.prop={y:G.year,by:null,n:N,must:true};
    else if((S.last==null||G.year-S.last>=LG2_GAP)&&withRng(rngHash('lg2Prop',G.year,N),()=>R())<.35)S.prop={y:G.year,by:null,n:N}; }
  const P=S.prop; if(!P||P.y!==G.year)return; P.n=N;
  wire('리그',`${ASSOC.s} 실행위원회 안건: 양대 리그 전환${P.must?` (${LG2_MUST}구단 의무 표결)`:P.by!=null?` · ${tshort(P.by)} 상정`:''}`); lg2Ask(); }
function lg2SplitTxt(){ const T=G.teams.slice().sort((a,b)=>lg2Lat(b)-lg2Lat(a)||a.id-b.id), h=Math.ceil(T.length/2); return [T.slice(0,h),T.slice(h)].map((L,i)=>`${lg2Name(i)}: ${L.map(t=>tshort(t.id)).join('·')}`).join('\n'); }
function lg2Ask(){ const S=lg2St(), P=S.prop; if(!P||P.y!==G.year||P.done||!asEmp()||P.uvT!=null||P.ask===G.user||G.day>=KD(12,12))return; P.ask=G.user;
  const N=G.teams.length, m=Math.floor(N/2), even=N%2===0;
  const sit=`${P.must?`${N}구단이 되어 협회가 양대 리그 전환을 표결에 부칩니다(부결되면 이듬해 다시 표결).`:`${P.by!=null?`${tshort(P.by)}${P.by===G.user?'(우리)':''}이(가)`:'협회가'} 양대 리그 전환 안건을 올렸습니다.`} 12월 12일 실행위원회에서 기권을 뺀 표의 과반이면 ${even?`${G.year+1}시즌부터`:'구단 수가 짝수가 되는 시즌부터'} 두 리그로 나눕니다.
지역(북쪽·남쪽)으로 반씩 나눕니다:
${lg2SplitTxt()}
리그마다 ${even?m:`${m}~${m+1}`}개 구단. 정규시즌은 144경기로 같은 리그 상대와 더 많이 붙고, 다른 리그와는 인터리그로 만납니다. 포스트시즌은 리그별 클라이맥스(2위-3위 3전 2선승, 승자-1위 6전 4선승·1위 1승 안고 시작) 뒤 두 리그 우승팀이 한국시리즈를 치릅니다. 올스타전은 리그 대항전입니다.
드래프트(전 구단 통합 역순), FA·트레이드·연봉 상한은 그대로 하나입니다. 나눈 뒤에는 신생 구단이 리그마다 하나씩, 두 구단씩 들어옵니다(최대 20구단).`;
  evNew('lg2',`실행위원회: 양대 리그 전환 표결`,sit,[{l:'찬성',fx:'두 리그로 나누는 데 찬성표를 던집니다.'},{l:'반대',fx:'단일 리그를 지키는 쪽에 표를 던집니다.'},{l:'기권',fx:'표를 던지지 않습니다.'}],{from:ASSOC.s,exp:Math.max(1,KD(12,11)-G.day),def:2}); }
EVH.lg2={ pick(e,i){ const P=G.lg2&&G.lg2.prop; if(!P||P.done||P.y!==G.year)return '표결이 이미 끝났습니다.'; P.uv=i===0?1:i===1?0:null; P.uvT=G.user; return P.uv==null?'이번 표결은 기권합니다.':`12월 12일 회의에서 양대 리그 전환에 ${P.uv?'찬성':'반대'}표를 던집니다.`; } };
EV_KEY.add('lg2'); EV_GM.add('lg2');
function lg2Council(){ const S=G.lg2, P=S&&S.prop; if(!P||P.y!==G.year||P.done||S.on)return; let yes=0,no=0; const rows=[]; P.n=G.teams.length;
  for(const t of G.teams){ let v; if(t.id===G.user&&!G.unemp&&(P.uvT===G.user||P.ask===G.user)){ if(P.uvT!==G.user||P.uv==null)continue; v=!!P.uv; } else v=lg2Vote(t,P); v?yes++:no++; rows.push([t.id,v?1:0]); }
  const pass=yes>no; P.done=true; S.last=G.year; for(const e of G.evs||[])if(e.k==='lg2'&&!e.done)try{ evPick(e.id,e.def,true); }catch(err){}
  if(pass){ S.on=true; S.from=G.year+1; lg2Assign(); }
  S.hist.push({y:G.year,by:P.by,must:!!P.must,n:P.n,yes,no,pass,v:rows}); if(S.hist.length>12)S.hist.shift();
  const N=G.teams.length, when=N%2?'구단 수가 짝수가 되는 시즌부터':`${G.year+1}시즌부터`;
  wire('리그',`${ASSOC.s} 실행위원회, 양대 리그 전환 ${pass?'가결':'부결'}(찬성 ${yes} · 반대 ${no})`);
  try{ news('리그',`양대 리그 전환 ${pass?'가결':'부결'}`,`${ASSOC.name} 실행위원회가 양대 리그 전환 안건을 찬성 ${yes}표, 반대 ${no}표로 ${pass?'통과시켰습니다':'부결했습니다'}. ${pass?`${when} ${lg2Name(0)}와 ${lg2Name(1)}로 나눕니다.\n${[0,1].map(i=>`${lg2Name(i)}: ${G.teams.filter(t=>S.L[t.id]===i).map(t=>tshort(t.id)).join('·')}`).join('\n')}`:N>=LG2_MUST?'내년 12월에 다시 표결합니다. 그때까지 신생 구단은 더 들어오지 않습니다.':'단일 리그가 이어집니다.'}`,0); }catch(e){}
  if(asEmp())try{ mail(ASSOC.s,`양대 리그 전환 ${pass?'가결':'부결'}`,`찬성 ${yes} · 반대 ${no}.\n찬성: ${rows.filter(r=>r[1]).map(r=>tshort(r[0])).join(', ')||'-'}\n반대: ${rows.filter(r=>!r[1]).map(r=>tshort(r[0])).join(', ')||'-'}\n${pass?`${when} 두 리그로 나뉩니다. 리그 이름은 협회 화면에서 바꿀 수 있습니다.`:''}`,{kind:'리그'}); }catch(e){} }
function lg2Daily(day){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0||!G.teams||G.teams.length<LG2_PROP&&!G.lg2)return;
  if(day===KD(12,3))lg2Call(); else if(day>KD(12,3)&&day<KD(12,12))lg2Ask(); if(day===KD(12,12))lg2Council(); }
/* league names: user-editable once the split has passed (1-8 characters) */
function lg2Rename(i,name){ const S=G.lg2; if(!S||!S.on)return '양대 리그로 나눈 뒤에 이름을 정할 수 있습니다.'; i=+i; if(i!==0&&i!==1)return '리그를 고르세요.';
  const v=String(name??'').replace(/\s+/g,' ').trim(); if(!v)return '이름을 입력하세요.'; if(v.length>8)return '8자까지 쓸 수 있습니다.'; if(/kbo/i.test(v))return '쓸 수 없는 이름입니다.';
  const other=lg2Name(1-i); if(v===other)return '두 리그 이름이 같을 수 없습니다.'; S.names=[lg2Name(0),lg2Name(1)]; S.names[i]=v; return ''; }
