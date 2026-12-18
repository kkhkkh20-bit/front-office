/* ===== 기록: 타석 단위로 만든다 ===== */
const cc=(x,b)=>clamp((x+b-20)/60,0,1.25);
function seasonLuck(p){ return p.sf&&p.sf.y===G.year?(p.sf.lk||0):0; }
/* 11-15 타자 균형(커뮤니티: "컨택·선구안보다 갭파워·홈런파워만 높으면 기록이 잘 나온다"). 측정(세계 8개 2025시즌, 300타석 이상 734명, 표준화 회귀):
   wRC+ 기여 컨택 .31·선구안 .20·파워 .45, 선구안의 삼진 억제가 작고(.04), 화면의 갭 파워는 (컨택+파워)/2인데 경기 2루타는 파워만 썼다.
   선구안 삼진 억제 .04→.08, 컨택 인플레이 안타 .07→.09, 2루타는 화면과 같은 (컨택+파워)/2, 볼넷 폭 .72→.80·홈런 폭 .85→.82(06_game TWB).
   절편은 평균 능력(약 52)에서 리그 평균이 그대로 되게 옮겼다. 측정 뒤(세계 16개): wRC+ 기여 컨택 .38·선구안 .24·파워 .42, 고유 설명 컨택+선구안 20% · 파워 16%, 리그 타율·출루·장타·홈런·삼진·볼넷 평균은 ±2% 안, 홈런 1위 평균 37.8→36.4 */
function batProbs(p,b){ const r=p.r; const be=b*.4, bc=b*.3, bh=b*.55; /* 기세(b)는 인플레이 타구에 주로 실리고 삼진·홈런은 실력대로(한 시즌에도 빨리 안정됨) */
  return {bb:.01+cc(r.eye,be)*.145, k:clamp(.3325-cc(conKV(p),bc)*.17-cc(r.eye,be)*.08-trt(p,'k')*.002,.06,.36), hr:.003+Math.pow(cc(r.pow,bh),1.6)*.06,
    babip:clamp(.2575+cc(conBabV(p),b)*.09+cc(r.spd,b)*.035+seasonLuck(p),.22,.39), d2:clamp(.16+cc((r.con+r.pow)/2,b)*.08+(trt(p,'gap')+rxD(p,'gap')/3)*.004,.1,.3), d3:.004+cc(r.spd,b)*.025}; /* ratings-1213 (48r): strikeouts read the avoid-K part of contact, hits on balls in play the BABIP part (their mean is the contact rating) */
}
function simBat(p,pa,b,slot,q0){
  const q=q0||shrinkQ(batProbs(p,b||0),TWB,QCB); /* q0: 아마추어처럼 프로와 다른 척도의 확률을 직접 줄 때(10_draft amProbs) */ /* 경기를 돌리지 않는 기록(아마추어·2군·해외·외국인 이전 리그·옛 시즌)도 1군 경기와 같은 폭으로 능력이 드러나게 */ const o={pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,r:0,rbi:0,sb:0,cs:0};
  for(let i=0;i<pa;i++){ o.pa++; const x=R();
    if(x<q.bb){o.bb++;continue} o.ab++;
    if(x<q.bb+q.k){o.so++;continue}
    if(x<q.bb+q.k+q.hr){o.h++;o.hr++;continue}
    if(R()<q.babip){ o.h++; const y=R(); if(y<q.d3)o.tr++; else if(y<q.d3+q.d2)o.d++; }
  }
  const on=o.h-o.hr-o.d-o.tr+o.bb; const att=rr(on*clamp((p.r.spd-40)/60,0,.6)*.25*rnd(.7,1.3)); const sr=clamp(.55+(p.r.spd-50)*.008,.4,.9);
  o.sb=rr(att*sr); o.cs=Math.max(0,att-o.sb);
  const sf=slot||{r:1,rbi:1};
  o.r=rr((on+o.d+o.tr)*.3*sf.r+o.hr); o.rbi=rr(o.hr*1.5+(o.h-o.hr)*.26*sf.rbi+o.bb*.02);
  return o;
}
/* 투수 능력치의 역할(레퍼런스: OOTP는 구위=삼진, 무브먼트=피홈런, 제구=볼넷. 우리는 무브먼트가 없어 강한 타구 억제를 구위·제구가 나눠 맡는다)
   - 구위: 삼진, 강한 타구 억제(피홈런·2루타·3루타)
   - 제구: 볼넷, 맞춰 잡기(몰린 공이 줄어 피홈런·인플레이 안타 감소), 투구 수 절약(06_game 투구 수)
   - 체력: 투구 수가 늘수록 떨어지는 구위·제구를 늦게·덜 떨어지게(06_game 경기 중 피로), 선발 투구 수 한도
   +10 실험(1,500경기): 평균자책점 구위 -1.26 · 제구 -1.32 · 체력 -0.47(선발 +0.5이닝). 리그 평균(타율·평균자책점·득점)은 예전과 같게 맞췄다 */
/* fm(경기 초반 투수 보정): 11-15 전 1이었다. 포수 리드 기준점(CL0)이 실제 주전 포수 평균보다 높아 생긴 투수 쪽 -1과 상쇄되던 값이라, 기준점을 실제 평균(57)으로 고치면서 0으로(리그 평균 그대로) */
var PW={k0:.074,h0:.046,hs:.020,hc:.020,b0:.361,bs:.035,bc:.06,xs:.35,xc:.15,eff:.9,ft0:-5,fts:1,ftd:9,fm:0,l0:30,ls:.95};
function pitProbs(p,b){ const r=p.r; const be=b*.4, bk=b*.35, kn=knShare(p); /* knuckleball (48_sim_traits): more walks, softer but erratic contact */
  return {k:PW.k0+cc(r.stf,bk)*.24+arsenalK(p), bb:clamp(.15-cc(r.ctl,be)*.13,.025,.16)*(1+.3*kn), hr:clamp((PW.h0-cc(r.stf,b)*PW.hs-cc(r.ctl,be)*PW.hc-mvT(p)*.0008)*(1-gbT(p)*.13),.006,.06), babip:clamp(PW.b0-cc(r.stf,b)*PW.bs-cc(r.ctl,be)*PW.bc-mvT(p)*.0008+gbT(p)*.003-seasonLuck(p),.25,.36)-.014*kn,
    x2:clamp(1-(cc(r.stf,b)-.5)*PW.xs-(cc(r.ctl,be)-.5)*PW.xc-gbT(p)*.05,.6,1.4)}; /* 땅볼형: 피홈런·장타가 줄고 땅볼 안타는 조금 는다 */ /* x2: 인플레이 안타 중 2루타·3루타가 되는 비율에 곱한다 */
}
function simPit(p,outs,b,q0){
  const q=q0||shrinkQ(pitProbs(p,b||0),TWP,QCP); /* 1군 경기와 같은 폭 */ const o={outs:0,h:0,hr:0,bb:0,hbp:0,so:0,tb:0};
  let guard=0;
  while(o.outs<outs&&guard++<5000){ const x=R();
    if(x<q.bb){o.bb++;continue}
    if(x<q.bb+q.k){o.so++;o.outs++;continue}
    if(x<q.bb+q.k+q.hr){o.h++;o.hr++;o.tb+=4;continue}
    if(R()<q.babip){ o.h++; const y=R(); o.tb+=y<.03?3:y<.23?2:1; } else o.outs++;
  }
  const A=o.h+o.bb-o.hr, B=(1.4*o.tb-.6*o.h-3*o.hr+.1*o.bb)*1.02, C=o.outs;
  const runs=(B+C>0?A*B/(B+C):0)+o.hr;
  o.er=Math.max(0,Math.round(runs*.92+N(0,Math.sqrt(runs+.5)*.35)));
  delete o.tb; return o;
}
const ZB={pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,r:0,rbi:0,sb:0,cs:0,g:0,e:0,sf:0};
const ZP={g:0,gs:0,outs:0,h:0,hr:0,bb:0,hbp:0,so:0,er:0,w:0,l:0,sv:0,hld:0,bf:0};
/* stat-lines 12-16 (cafe "외국인 후보 승패세홀 다 0"): lines drawn from ratings (simPit/simBat summaries: foreign candidates' past seasons, the
   compact overseas lines, amateur rows made before the amateur league) carry outs and runs but no starts or decisions, and compact overseas
   lines drop runs/RBI/caught stealing. lineFill returns a copy with only the missing columns made consistent with the line itself:
   starts from games and outs (start ~5.5 IP, relief outing ~1.1 IP; a starter's line is all starts), wins/losses as a Pythagorean share of the
   decisions (starter decision rate grows with innings per start), saves for a closer and holds for a setup man (role by quality and K rate),
   one result at most per outing; runs allowed = earned + ~8% unearned; batters' runs/RBI by the simBat formulas, caught stealing from steals. Present fields stay. Seeded by the
   person and season (key), never the main R(); the same line reads the same everywhere. Display only (no AI or valuation reads it). */
/* key l: losses here; a compact overseas row (l = league) gives its losses as lo */
const LF_SO=16.5, LF_RO=3.3, LF_PK=['gs','w','l','sv','hld'];
function lineFill(h,isP,key,o){ if(!h)return h; o=o||{}; const x=Object.assign({},h);
  if(isP){ if(typeof x.l!=='number'){ if(x.lo!=null)x.l=x.lo; else delete x.l; } delete x.lo; /* compact/simulated overseas rows keep the league in l and losses in lo (35p) */ const O=x.outs||0; if(x.g==null)x.g=O?Math.max(1,Math.round(O/(x.rp?LF_RO:LF_SO))):0;
    if(!LF_PK.some(k=>x[k]==null)&&x.r!=null)return x; const G0=x.g||0;
    if(!O||!G0){ for(const k of LF_PK)if(x[k]==null)x[k]=0; if(x.r==null)x.r=x.er||0; return x; }
    const f=withRng(rngHash('line-fill',...(key||[])),()=>{
      let gs=x.gs; if(gs==null){ gs=clamp(Math.round((O-LF_RO*G0)/(LF_SO-LF_RO)),0,G0); if(x.rp)gs=Math.min(gs,Math.floor(G0*.15)); gs=Math.min(gs,Math.floor(O/9)); }
      const rel=G0-gs, relO=Math.min(O-gs*9,rel*LF_RO), per=gs?(O-relO)/gs:0;
      const ra9=(x.er||0)*27/O*1.08, lg=o.lgR||4.6, wp=clamp(1/(1+Math.pow(Math.max(.5,ra9)/lg,1.83)),.12,.88), q=lg/Math.max(.8,ra9), k9=(x.so||0)*27/O;
      let w=0,l=0,sv=0,hld=0; const dec=()=>{ if(R()<wp)w++; else l++; };
      const pd=clamp(.48+(per-12)*.04,.35,.85); for(let i=0;i<gs;i++)if(R()<pd)dec();
      const pure=rel>=10&&gs<=rel*.1, cl=pure&&R()<clamp(.1+((q-1)*1.4+(k9-8)*.08)*.5,.03,.8), setup=pure&&!cl&&R()<clamp(.25+(q-1),.1,.7);
      const svo=cl?.55:pure?.012:.008, hdo=cl?.06:setup?.36:pure?.12:.05, conv=clamp(.82+(q-1)*.15,.65,.95);
      for(let i=0;i<rel;i++){ const u=R();
        if(u<svo){ if(R()<conv)sv++; else if(R()<.65)(R()<.3?w++:l++); }
        else if(u<svo+hdo){ if(R()<.86)hld++; else if(R()<.5)l++; }
        else if(R()<(cl?.08:.1))dec(); }
      const r=(x.er||0)+rr((x.er||0)*.08); return {gs,w,l,sv,hld,r}; });
    for(const k of LF_PK)if(x[k]==null)x[k]=f[k]; if(x.r==null)x.r=f.r; return x; }
  if(x.g==null)x.g=x.pa?Math.max(1,Math.round(x.pa/4.1)):0;
  if(x.r!=null&&x.rbi!=null&&(x.cs!=null||x.sb==null))return x;
  withRng(rngHash('line-fill',...(key||[])),()=>{ const H=x.h||0, hr=x.hr||0, d=x.d||0, tr=x.tr||0, bb=x.bb||0, on=Math.max(0,H-hr-d-tr)+bb;
    if(x.r==null)x.r=rr((on+d+tr)*.3+hr); if(x.rbi==null)x.rbi=rr(hr*1.5+Math.max(0,H-hr)*.26+bb*.02);
    if(x.cs==null&&x.sb!=null)x.cs=x.sb?rr(x.sb*.38):0; });
  return x; }
/* a line's season key for lineFill: the same person-season reads the same on every screen (league names as in the candidate tables) */
/* stat-lines 12-16 (cafe "10경기 0선발 57.1이닝"): a foreign/Asian-quota candidate's rating-drawn pitching line (12_foreign newForeign p.prev)
   draws its games apart from its innings and role (18~40 games for 50~140 IP), so a starter read "36 games, 3 starts". Shown games follow innings
   and role the way prev2 and the overseas world lines are made (17 outs a starter's game, 3.5 a reliever's); MLB call-up lines keep their games
   (mg also sets mlbG: about an inning a game, relief). A reliever's games stop at 75 (a long man's extra innings become a few starts in
   lineFill) and his line is marked rp so lineFill keeps its starts few. Only lines that are the stored prev/prev2 (also their ovpL copies, same
   counts): game-simulated and overseas-world lines already follow their role. Display only, stored line unchanged. */
function fCandPitLine(p,h){ if(!h||!p||!p.isP||h.sim||h.gs!=null||!(h.outs>0))return h;
  if(![p.prev,p.prev2].some(q=>q&&q.outs===h.outs&&q.er===h.er&&q.so===h.so&&q.h===h.h))return h;
  const sp=isSPr(p), x=Object.assign({},h); if((h.lvl??h.l??p.prevLvl)!=='MLB')x.g=Math.max(1,sp?Math.round(h.outs/17):Math.min(75,Math.round(h.outs/3.5))); if(!sp&&x.rp==null)x.rp=1; return x; }
const lineKey=(id,h)=>[id,h&&h.y,h?(typeof ovsCandLvlOf==='function'?ovsCandLvlOf(h.lvl??h.l??''):(h.lvl??h.l??'')):'',h&&h.stint!=null?h.stint:''];
/* 좌우 상대 기록(정규시즌 1군): 타자는 상대 투수 손, 투수는 상대 타자 쪽(양타는 투수 반대편). [타석, 타수, 안타, 루타, 볼넷, 삼진, 홈런] */
function splAdd(b,p,o,f,rsp,home){ const y=G.year; const tb={'1B':1,'2B':2,'3B':3,HR:4}[o]||0; const noAB=o==='BB'||o==='HBP'||o==='SAC'||f==='SF'; /* 볼넷·희생번트·희생플라이는 타수가 아니다(박스스코어와 같게) */ const row=(x,k)=>{ if(!x.spl||x.spl.y!==y){ if(x.spl&&x.spl.y===y-1)x.splP=x.spl; x.spl={y}; } const a=x.spl[k]||(x.spl[k]=[0,0,0,0,0,0,0,0]); a[0]++; if(!noAB)a[1]++; if(tb){ a[2]++; a[3]+=tb; } if(o==='HBP')a[7]=(a[7]||0)+1; if(o==='SAC')a[8]=(a[8]||0)+1; /* 희생번트는 출루율 분모에서 뺀다 */ if(o==='BB')a[4]++; if(o==='K')a[5]++; if(o==='HR')a[6]++; };
  row(b,p.th==='좌'?'L':'R'); const side=b.bt==='양'?(p.th==='좌'?'R':'L'):(b.bt==='좌'?'L':'R'); row(p,side);
  if(rsp){ row(b,'RS'); row(p,'RS'); } /* 득점권(타석 시작 때 2·3루 주자) */ if(home!=null){ row(b,home?'H':'A'); row(p,home?'A':'H'); } /* 홈·원정(OOTP Splits 참고): 타자는 자기 구장 여부, 투수는 그 반대 */ try{ vsAdd(b,p,o,noAB,tb); }catch(e){} }
/* 투수별 맞대결: 옛 앞6칸은 유지, 뒤에 볼넷·사구·구분 불명인 옛 합산을 따로 저장한다. */
function vsAdd(b,p,o,noAB,tb){ const y=G.year; if(!b.vs||b.vs.y!==y)b.vs={y,m:{}}; const M=b.vs.m; const a=M[p.id]||(M[p.id]=[0,0,0,0,0,0,0,0,0]); if(a.length<9){a[6]=0;a[7]=0;a[8]=a[4]||0;} a[0]++; if(!noAB)a[1]++; if(tb)a[2]++; if(o==='HR')a[3]++; if(o==='BB'||o==='HBP')a[4]++; if(o==='BB')a[6]++; if(o==='HBP')a[7]++; if(o==='K')a[5]++;
  const ks=Object.keys(M); if(ks.length>80){ ks.sort((x,z)=>M[x][0]-M[z][0]); for(const k of ks.slice(0,ks.length-70))delete M[k]; } }
/* 선수 경기별 기록(모든 구단, 이동 구간 추세·중계 연속 기록용, 이번 시즌만): 타자 [날짜, 타석, 타수, 안타, 루타, 볼넷, 삼진, 홈런], 투수 [날짜, 상대 타자, 아웃, 삼진, 볼넷, 피안타, 피홈런, 자책] */
function glAdd(p,day,x,opp,dec,gs){ const y=G.year; if(!p.gl||p.gl.y!==y)p.gl={y,g:[]}; const r=p.isP?[day,x.bf||0,x.outs||0,x.so||0,x.bb||0,x.h||0,x.hr||0,x.er||0,x.r??null]:[day,x.pa||0,x.ab||0,x.h||0,(x.h||0)+(x.d||0)+2*(x.tr||0)+3*(x.hr||0),x.bb||0,x.so||0,x.hr||0,x.hbp||0,x.sf||0,x.sh||0]; if(!WORLD_BUILD&&opp!=null)r.push(...(p.isP?[opp,dec||0,gs?1:0]:[opp,x.rbi||0,x.sb||0,x.r||0,x.d||0,x.tr||0])); p.gl.g.push(r); } /* 타자 끝 칸: 사구. Game log tail (cafe 11-28): pitcher [9]opp [10]dec 1W2L3S4H [11]start; batter [11]opp [12]rbi [13]sb [14]r [15]2B [16]3B. Old rows lack the tail (glOpp falls back to the team log). */
const GL_DEC=['','승','패','세','홀'];
function glDecOf(g,id){ return !g||!g.dec?0:g.dec.w===id?1:g.dec.l===id?2:g.dec.sv===id?3:(g.dec.hld||[]).includes(id)?4:0; }
/* Club a player was with on day d: the current club, walked back through the league move log (G.moves, newest first). undefined when it
   cannot be told (a move that day, or the join day p.mvD is after d with the move no longer in the log). stat-qc 12-17 #4 */
function glTeamOn(p,d){ let t=p.team, hit=false;
  for(const m of G.moves||[]){ if(m.pid!==p.id||m.from===m.to||m.d==null)continue; if(m.d<d)break; if(m.d===d)return undefined; t=m.from; hit=true; }
  if(!hit&&p.mvD!=null&&p.mvD>d)return undefined; return t; }
/* Opponent of one game-log row: stored tail, else the game list (G.sea.tl) that day of the club the player was with then (old rows; not the
   current club after a move, stat-qc 12-17 #4). Unknown club or an ambiguous double header give null. */
function glOpp(p,r){ const i=p.isP?9:11; if(r[i]!=null)return r[i]; const t=glTeamOn(p,r[0]); const L=t!=null&&G.sea&&G.sea.tl?G.sea.tl[t]:null; if(!L)return null; const m=L.filter(z=>z[5]===r[0]); return m.length===1?m[0][4]:null; }
/* Recent game log (newest first, capped). Public record: shown for every club's player. */
function glRecent(p,n){ const L=p&&p.gl&&p.gl.y===G.year?p.gl.g||[]:[]; return L.slice(-(n||15)).reverse(); }
function glText(p,r){ if(p.isP){ const ip=typeof ipStr==='function'?ipStr(r[2]||0):String(r[2]||0); const a=[`${ip}이닝`,r[8]!=null?`${r[8]}실점${r[8]!==r[7]?`(${r[7]}자책)`:''}`:`${r[7]||0}자책`]; /* stat-qc 12-17 #5: rows before runs were kept (no r[8]) show earned runs as such */ if(r[5])a.push(`${r[5]}피안타`); if(r[6])a.push(`${r[6]}피홈런`); if(r[3])a.push(`${r[3]}삼진`); if(r[4])a.push(`${r[4]}볼넷`); return {main:a.join(' '),dec:GL_DEC[r[10]||0]||'',gs:!!r[11]}; }
  const a=[`${r[2]}타수 ${r[3]}안타`]; if(r[7])a.push(`${r[7]}홈런`); if(r[13])a.push(`${r[13]}도루`); if(r[6])a.push(`${r[6]}삼진`); const x=[]; if(r[12])x.push(`${r[12]}타점`); if(r[14])x.push(`${r[14]}득점`); if(r[5])x.push(`${r[5]}볼넷`); if(r[8])x.push(`${r[8]}사구`); return {main:a.join(' '),extra:x.join(' '),dec:'',gs:false}; }
function lineFor(p,y,t,lvl,sv){ sv=sv||undefined; let h=p.hist.find(x=>x.src!=='import'&&x.y===y&&x.t===t&&x.lvl===lvl&&x.milT===sv); /* cafe 12-18: milT = service team (상무) line (h.sv is saves), kept apart from the club's own 2군 line */ const j=p.hist.indexOf(h); if(h&&p.hist.some((x,i)=>i>j&&x.y===y&&x.lvl===lvl)){ p.hist.splice(j,1); p.hist.push(h); } /* A→B→A로 돌아와 뛰면 그 줄을 맨 뒤로: 시즌 합계 소속은 마지막으로 뛴 팀(검수 11-09l) */ if(!h){ h=Object.assign({y,t,lvl},p.isP?ZP:ZB,sv?{milT:sv}:null); p.hist.push(h); if(!p.salYr)p.salYr={}; if(p.salYr[y]==null)p.salYr[y]=p.sal||0; } return h; }
/* 그 시즌 연봉: 그해 첫 기록이 생길 때 남긴 값. 기록이 없는 해는 비운다(지금 연봉을 지난 성적에 붙이지 않는다). 기록 전인 이번 시즌만 지금 연봉 */
function salOfY(p,y){ if(!p)return null; const v=p.salYr?p.salYr[y]:null; if(v!=null)return v; const o=Array.isArray(p.salH)?p.salH.find(x=>x.y===y):null; if(o)return o.s; /* 스토브리그 연봉 기록(국내 선수, 4년) */ return y===G.year?(p.sal||0):null; }
function addTo(h,o){ for(const k in o) if(k!=='y'&&k!=='t'&&typeof o[k]==='number') h[k]=(h[k]||0)+o[k]; }
/* Fielding by position on a season line: h.fd={pos:{g,o,po,a,e}} (o = defensive outs; innings = o/3). 1군 regular season only, from the 11-22 update on */
const FD_K=['g','o','po','a','e','sb','cs','pb','pko'];
function fdHist(h,fd,gset,pOuts){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)return; if(!fd&&!(gset&&[...gset].some(p=>p!=='DH'))&&pOuts==null)return; const D=h.fd||(h.fd={}); const R0=pos=>D[pos]||(D[pos]={g:0,o:0,po:0,a:0,e:0});
  for(const pos of gset||[])if(pos!=='DH')R0(pos).g++; for(const pos in fd||{}){ const r=R0(pos), x=fd[pos]; for(const k of FD_K)if(k!=='g'&&x[k])r[k]=(r[k]||0)+x[k]; } /* every counting field incl. passed balls and pickoffs (pb·pko were dropped from season lines, fielding review 12-02); games come from gset only */ if(pOuts!=null)R0('P').o+=pOuts; }
function fdMerge(L){ let out=null; for(const d of L)if(d)for(const pos in d){ out=out||{}; const r=out[pos]||(out[pos]={g:0,o:0,po:0,a:0,e:0}); for(const k of FD_K)if(d[pos][k])r[k]=(r[k]||0)+d[pos][k]; } return out; }
const fdPct=r=>{ const tc=(r.po||0)+(r.a||0)+(r.e||0); return tc?((r.po||0)+(r.a||0))/tc:null; }; /* fielding % = (PO+A)/(PO+A+E) */
// 비율 기록
/* 출루율 = (안타+볼넷+사구)/(타수+볼넷+사구+희생플라이). 희생번트는 분모에 넣지 않는다 */
function obpOf(h){ const d=(h.ab||0)+(h.bb||0)+(h.hbp||0)+(h.sf||0); return d?((h.h||0)+(h.bb||0)+(h.hbp||0))/d:0; }
function bRate(h){ const avg=h.ab?h.h/h.ab:0, obp=obpOf(h), slg=h.ab?(h.h+h.d+2*h.tr+3*h.hr)/h.ab:0; return {avg,obp,slg,ops:obp+slg}; }
/* 12-15 runs allowed (r) per pitcher line: null when any row predates the counter (no r, or rx = started before it), never estimated */
function pitRuns(rows){ const L=Array.isArray(rows)?rows:rows?[rows]:[]; let t=0; for(const h of L){ if(!h||h.r==null||h.rx)return null; t+=h.r; } return L.length?t:null; }
/* 12-16 (cafe 단장님입니다: the column stayed empty all season in saves updated mid-season): runs counted so far, flagged part when a row began
   before the counter (rx) or has none (older seasons). null when no row has any count. Never estimated */
function pitRunsSeen(rows){ const L=Array.isArray(rows)?rows:rows?[rows]:[]; let t=0, n=0, part=false; for(const h of L){ if(!h)continue; if(h.r==null){ part=true; continue; } t+=h.r; n++; if(h.rx)part=true; } return n?{v:t,part}:null; }
function pitRunsTxt(rows){ const x=pitRunsSeen(rows); return x?x.part?x.v+'*':x.v:'-'; }
function pRate(h){ const ip=h.outs/3; return {ip,era:h.outs?h.er*27/h.outs:0,whip:h.outs?(h.h+h.bb)*3/h.outs:0,k9:h.outs?h.so*27/h.outs:0,bb9:h.outs?h.bb*27/h.outs:0}; }
const ipStr=outs=>Math.floor(outs/3)+(outs%3?'.'+outs%3:'');
const POS_ADJ={C:10,SS:8,'2B':5,CF:4,'3B':2,LF:-6,RF:-6,'1B':-10,DH:-15}; /* 자리 희소성(600타석당 득점): 포수·유격·2루가 귀하고 1루·지명은 누구나 간다 */
function lgOf(y){ return (G.lg&&G.lg[y])||{ops:.72,era:4.5}; }
/* The opening world keeps its original internal valuation until generation completes. */
function warKey(h){ return h.y+':'+(h.lvl||'')+':'+(h.t??'')+':'+(h.pa||0); }
/* 포지션별 타석(pp)에서 가장 많이 뛴 자리 */
function ppTop(pp){ let k=null,v=-1; for(const x in pp||{})if(pp[x]>v){ v=pp[x]; k=x; } return k; }
function ppMerge(a,b){ if(!a&&!b)return undefined; const o=Object.assign({},a||{}); for(const k in b||{})o[k]=(o[k]||0)+b[k]; return o; }
function worldWarOf(h,p){ if(!h||!p)return 0; if(p.arch&&h.war!=null)return h.war; /* 보관 선수는 보관할 때 저장한 WAR(기본 능력으로 다시 계산하지 않는다, 검수 11-07) */ if(h.y2&&h.agg&&h.agg.war!=null)return h.agg.war; /* 여러 해 합산한 2군 줄은 합칠 때 더해 둔 연도별 WAR(검수 11-17 #209) */ if(h.parts)return sum(h.parts.map(x=>warOf(x,p))); if(p.isP||!h.pa||h.y==null||h.y2)return warRaw(h,p);
  const pre=h.y<(G.startY??-1); if(!pre&&h.y>=G.year&&G.warFz!==h.y)return warRaw(h,p); /* 정규시즌이 끝나 고정한 해는 고정값(마무리캠프로 바뀌지 않게, 검수 11-08) */
  p.pw=p.pw||{}; const k=warKey(h); if(p.pw[k]==null){ const old=pre?p.pw[h.y+':'+(h.lvl||'')]:null; /* 이전 저장 형식 */ p.pw[k]=old!=null?old:Math.round((pre?fdWar(p,h):warRaw(h,p))*100)/100; } return p.pw[k]; }
function warFreeze(y){ if(!WORLD_BUILD){ if(!G.lg?.[y]?.war)updateLg(y); G.warFz=y; return; } G.warFz=y; for(const p of Object.values(G.players)){ if(p.isP||!p.hist)continue; const L=p.hist.filter(h=>h.y===y&&!h.y2&&h.pa); if(!L.length)continue; p.pw=p.pw||{};
  const lv=[...new Set(L.map(h=>h.lvl))]; for(const h of L.concat(lv.map(l=>seasonTotal(p,y,l)).filter(Boolean))){ const k=warKey(h); if(p.pw[k]==null)p.pw[k]=Math.round(warRaw(h,p)*100)/100; } } }
function worldWarBat(h,lg){ return h.pa?(bRate(h).ops/lg.ops-1)*h.pa*.016:0; } /* 타자 WAR 중 리그 평균에 따라 바뀌는 몫 */
/* 보관 선수 올해 WAR: 리그 평균이 바뀔 때 현역과 같은 기준으로 다시 계산(투수는 기록만으로, 타자는 보관 때 남긴 수비·자리 몫 wn에 타격 몫을 더해, 검수 11-09zf) */
function archWarSync(y){ const A=G.arch||{}, lg=lgOf(y); for(const id in A){ const a=A[id], R=(a.rows||[]).filter(r=>r.y===y); if(!R.length)continue; const q=a.isP?archP(a):null; for(const r of R){ if(!WORLD_BUILD)r.war=warRaw(Object.assign(archFull(r),{lvl:'1군'}),a); else if(q)r.war=warRaw(Object.assign(archFull(r),{lvl:'1군'}),q); else if(r.wn!=null)r.war=r.wn+worldWarBat(archFull(r),lg); } } }
function worldWarRaw(h,p){
  if(!h)return 0; const lg=lgOf(h.y);
  if(p.isP){ const ip=(h.outs||0)/3; const svS=(h.y!=null&&!h.y2&&p.hist)?p.hist.reduce((s,r)=>r.y===h.y&&!r.y2&&r.lvl===h.lvl?s+(r.sv||0):s,0):0; const lev=Math.max(h.sv||0,svS)>5?1.3:1; /* 마무리 보정은 그 선수의 시즌 전체 세이브로 정하고 구단별 기록에도 같은 배수를 쓴다(구단별 합 = 시즌 전체) */ return ((lg.era+.9)*ip/9-(h.er||0))/10*lev; } /* 아웃 없이 낸 자책도 깎는다(검수 11-09zf) */
  if(!h.pa)return 0; const pos=h.pos||p.pos;
  const bat=worldWarBat(h,lg)*10, rep=20*h.pa/600; const dOf=k=>k==='DH'||!DWR[k]?0:(defAt(p,k)-DAVG[k])*DWR[k];
  let adj=(POS_ADJ[pos]||0)*h.pa/600, def=dOf(pos)*h.pa/600; { const pp=h.pp, tot=pp?Object.values(pp).reduce((s,v)=>s+v,0):0; if(tot>0){ adj=0; def=0; for(const k in pp){ const w=pp[k]/tot*h.pa/600; adj+=(POS_ADJ[k]||0)*w; def+=dOf(k)*w; } } } /* 여러 자리를 뛰었으면 자리별 타석 비율로(마지막 출전 자리 하나로 시즌 전체를 보지 않는다) */ /* 그 자리 수비가 실제로 막은 실점(유격이 1루의 약 3배) */
  return (bat+rep+adj+def)/10;
}

/* Rates use only the corresponding league and season. */
const WAR_POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
function warPositions(h){
  const entries=Object.entries(h.pp||{}).filter(([pos,n])=>WAR_POS.includes(pos)&&n>0);
  if(!entries.length)return WAR_POS.includes(h.pos)?[[h.pos,1]]:[];
  const total=sum(entries.map(([,n])=>n));
  return entries.map(([pos,n])=>[pos,n/total]);
}
const fipEvents=h=>13*(h.hr||0)+3*((h.bb||0)+(h.hbp||0))-2*(h.so||0);
function warBatRuns(h,L){ const w=wobaOf(h); return w==null?0:(w-L.woba)/L.scale*(h.pa||0); }
function warBatAbove(h,L){
  const sb=h.sb||0, cs=h.cs||0;
  const running=sb*L.sbValue-cs*L.csCost-(sb+cs)*L.stealMean;
  const position=sum(warPositions(h).map(([pos,w])=>w*(L.pos[pos]||0)));
  return warBatRuns(h,L)+running+warFieldRuns(h)+(h.pa||0)*position;
}
/* WAR fielding runs (owner 12-12: DRS replaces the raw tracked runs; positional adjustment unchanged).
   A season whose league table carries the DRS counters (46d: some position row longer than 24, written since drs-1212) uses DRS.
   Older tracked seasons have no error/double-play counters: they keep the previous raw runs and warFieldSrc marks them 'old'.
   Computed on read from the stored counters: no RNG, nothing written, so it is idempotent and needs no migration. */
function warDrsReady(y,lvl){ const d=G.bxLg?.[y]?.[lvl||'1군']?.d; if(!d)return false; for(const k in d)if((d[k]||[]).length>24)return true; return false; }
function warFieldSrc(h){ if(!h||!(h.dz||h.fd?.C))return null; return warDrsReady(h.y,h.lvl)?'drs':'old'; }
function warFieldRuns(h){ const d=dzSeason(h); if(!d)return 0; return warDrsReady(h.y,h.lvl)?d.drs:dzSeason(h,true).runs; }
let _warLeague={};
/* 12-18 WAR balance (cafe 01mph: batters took nearly every MVP after the 12-07 real-event WAR). Measured on new worlds (seed 11, 3 seasons):
   pitchers 38% of league WAR (real leagues ~43%), 0 pitchers in the season top 10, top pitcher 5.2 vs top batter 9.1, ace 182-188 IP (innings fine).
   Calculation only (v3; the game is untouched):
   - wOBA run scale: the weights in wobaOf are FanGraphs' already-scaled weights (raw run values above an out x ~1.2), so runs per wOBA point are
     1.2 x (league wOBA / league OBP) of that season, not wOBA/OBP alone (that read every batting run ~22% too large; team runs vs team wOBA confirm ~1.1-1.2).
   - Replacement level: FanGraphs' 1000 wins per 2430 games (a .294 club = .2058 wins per team-game), 57% to batters by PA and 43% to pitchers
     by innings (starter .12 / reliever .03 per nine, scaled to the 43%), from that season's own games, PA and innings.
   - Pitchers: FanGraphs fWAR's ifFIP (pop-ups, launch angle 50+, count with strikeouts) and per-pitcher runs per win (dynamic RPW).
   v2 snapshots that the surviving rows cannot reproduce keep the v2 formula (warRaw reads L.v); warV3Migrate upgrades the rest on load. */
const WAR_V=3, WAR_WOBA_SCALE=1.2, WAR_REP_TG=1000/2430/2, WAR_REP_BAT=.57;
/* 12-18 wRC+ scale: runs per wOBA point, shared by WAR batting runs, wRC+, the stats tables and the fence estimate (one number, here).
   raw = league wOBA / league OBP (lgBat().scale, stored raw in G.lg[y]); v3 seasons read it x WAR_WOBA_SCALE.
   A season whose saved WAR table stays v2 (old saves whose surviving rows cannot reproduce it, see warV3Migrate) keeps the raw scale,
   so a season's WAR and wRC+ always use the same scale. Read-time only: nothing stored changes, no RNG, stored awards untouched. */
function warSeasonV(y,lvl){
  lvl=lvl||'1군';
  const s=lvl==='퓨처스'?G.futWar?.[y]:lvl==='1군'?G.lg?.[y]?.war:null;
  return s?.v>=2&&(lvl==='퓨처스'||y<G.year||G.warFz===y)?s.v:WAR_V;
}
function wobaRunScale(raw,v=WAR_V){ return v>=3?raw*WAR_WOBA_SCALE:raw; }
const warPu=h=>(h&&Array.isArray(h.qp)&&h.qp[10])||0;
const warIfEvents=h=>fipEvents(h)-2*warPu(h);
const warRepRaw=h=>(.03+.09*(h.g?Math.min(1,(h.gs||0)/h.g):0))*(h.outs||0)/27;
function warLeague(y,lvl){
  lvl=lvl||'1군';
  const saved=lvl==='퓨처스'?G.futWar?.[y]:G.lg?.[y]?.war;
  if(lvl==='퓨처스'&&saved?.v>=2)return saved;
  if(lvl==='1군'&&saved?.v>=2&&(y<G.year||G.warFz===y))return saved;
  const stamp=y<G.year?G.year:[G.year,G.day,G.games?.length,G.mvN,G.warFz].join(':');
  if(_warLeague.g!==G)_warLeague={g:G,m:new Map()};
  const key=y+':'+lvl;
  const cached=_warLeague.m.get(key);
  if(cached?.stamp===stamp)return cached.L;
  const L=warLeagueCalc(y,lvl);
  _warLeague.m.set(key,{stamp,L});
  return L;
}
/* One season's WAR table from its rows (no cache, no saved snapshot). warLeague caches it; warV3Migrate compares it with an old snapshot. */
function warLeagueCalc(y,lvl){
  const rows=lvl==='1군'?y1Rows(y):Object.values(G.players).flatMap(p=>(p.hist||[])
    .filter(h=>h.y===y&&h.lvl===lvl&&!h.y2).map(h=>({h,isP:p.isP})));
  const bats=rows.filter(x=>!x.isP&&!x.h.pre).map(x=>x.h);
  const arms=rows.filter(x=>x.isP&&!x.h.pre).map(x=>x.h);
  const total=(L,k)=>sum(L.map(h=>h[k]||0));
  const outs=total(arms,'outs'), starts=total(arms,'gs');
  const runs=total(bats,'r'), sb=total(bats,'sb'), cs=total(bats,'cs');
  const bases=total(bats,'h')+total(bats,'d')+2*total(bats,'tr')+3*total(bats,'hr')+total(bats,'bb')+total(bats,'hbp')+sb;
  const rpg=starts?runs/starts:0; // Each start represents one team's game.
  const F=outs?sum(arms.map(fipEvents))*3/outs:null;
  // Convert runs to wins using the local slope of the league's run-based win model.
  const {woba,scale}=lgBat(y,lvl,bats);
  const pa=total(bats,'pa'), rep=WAR_REP_TG*starts, rawP=sum(arms.map(warRepRaw));
  const L={v:WAR_V,woba,scale:wobaRunScale(scale),rpg,rpw:rpg*4/1.83,fipC:F==null?null:total(arms,'er')*27/outs-F,
    fipRaw:F,sbValue:bases?runs/bases:0,csCost:0,stealMean:0,pos:{},
    ifRaw:outs?sum(arms.map(warIfEvents))*3/outs:null,ra9:outs?runs*27/outs:null,
    repB:pa?WAR_REP_BAT*rep/pa:0,repP:rawP?(1-WAR_REP_BAT)*rep/rawP:0};
  L.csCost=L.sbValue+(outs?runs/outs:0);
  L.stealMean=sb+cs?(sb*L.sbValue-cs*L.csCost)/(sb+cs):0;
  const spots={};
  for(const h of bats){
    const bat=warBatRuns(h,L);
    for(const [pos,w] of warPositions(h)){
      const spot=spots[pos]||(spots[pos]={pa:0,bat:0});
      spot.pa+=(h.pa||0)*w;
      spot.bat+=bat*w;
    }
  }
  const tracked=Object.values(spots);
  const posPA=sum(tracked.map(x=>x.pa));
  const posMean=posPA?sum(tracked.map(x=>x.bat))/posPA:0;
  for(const [pos,x] of Object.entries(spots))if(x.pa)L.pos[pos]=posMean-x.bat/x.pa;
  return L;
}
/* Pitcher runs per win (FanGraphs dynamic RPW): the pitcher's own FIP-based runs per nine fill his share of the game; equals L.rpw for a league-average pitcher. */
function warPitRpw(h,L){
  const ipg=h.g?Math.min(9,(h.outs||0)/3/h.g):0, r9=h.outs?3*warIfEvents(h)/h.outs-L.ifRaw+L.ra9:L.ra9;
  const own=(((18-ipg)*L.ra9+ipg*r9)/18+2)*1.5, lg=(L.ra9+2)*1.5;
  return Math.max(L.rpw*.5,L.rpw*own/lg);
}
/* Replacement wins in a line (v3 tables): the season's share by PA (batters) or innings (pitchers); v2 tables keep their fixed rates. */
function warRepOf(h,p,L){
  if(!h||h.y==null||h.y2||h.pre)return 0;
  L=L||warLeague(h.y,h.lvl==='MLB'||h.lvl==='NPB'?'1군':h.lvl);
  if(!L.rpw)return 0;
  if(p.isP)return L.v>=3?L.repP*warRepRaw(h):(.03+.09*(h.g?(h.gs||0)/h.g:0))*(h.outs||0)/27;
  return (L.v>=3?L.repB:2/600)*(h.pa||0);
}
/* Old saves: a season table frozen before v3 (G.lg[y].war.v 2) becomes v3 only when that season's surviving rows give back the same table
   (same wOBA, runs per game, FIP and running values); otherwise the season keeps its old WAR. Runs on load: idempotent, no RNG, stored awards untouched. */
function warV3Migrate(){
  if(!G||!G.lg)return 0; let n=0;
  const same=(a,b)=>a===b||(a!=null&&b!=null&&Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b)));
  for(const k of Object.keys(G.lg)){
    const y=+k, old=G.lg[k]?.war;
    if(!Number.isInteger(y)||old?.v!==2||!(y<G.year||G.warFz===y))continue;
    let L=null; try{ L=warLeagueCalc(y,'1군'); }catch(e){ continue; }
    if(!['woba','rpg','fipRaw','fipC','sbValue','csCost','stealMean'].every(f=>same(L[f],old[f])))continue;
    G.lg[k].war=L; n++;
  }
  if(n)_warLeague={};
  return n;
}
function fipOf(h){
  if(!h||!h.outs||h.y==null||h.pre)return null;
  const c=warLeague(h.y,h.lvl).fipC;
  return c==null?null:3*fipEvents(h)/h.outs+c;
}
function warOf(h,p){
  if(h?.src==='import')return 0;
  if(WORLD_BUILD)return worldWarOf(h,p);
  if(!h||!p)return 0;
  if(h.y2&&h.agg)return h.agg.war||0;
  if(h.parts)return sum(h.parts.map(x=>warOf(x,p)));
  return warRaw(h,p);
}
function warRaw(h,p){
  if(h?.src==='import')return 0;
  if(WORLD_BUILD)return worldWarRaw(h,p);
  if(!h||h.y==null||h.y2||h.pre)return 0;
  // Overseas top-league lines (MLB/NPB) have no simulated league rows here; rate them on that season's KBO table as before the rewrite (else always 0).
  const L=warLeague(h.y,h.lvl==='MLB'||h.lvl==='NPB'?'1군':h.lvl);
  if(!L.rpw)return 0;
  if(p.isP){
    if(L.fipRaw==null)return 0;
    const games=(h.outs||0)/27;
    if(L.v>=3){
      if(L.ifRaw==null||L.ra9==null)return 0;
      return (L.ifRaw*games-warIfEvents(h)/9)/warPitRpw(h,L)+warRepOf(h,p,L);
    }
    // FanGraphs replacement wins per nine innings, weighted by starting share.
    const replacement=.03+.09*(h.g?(h.gs||0)/h.g:0);
    // FIP is already on the ERA scale. Its event numerator divided by nine is runs.
    const runsAboveAverage=L.fipRaw*games-fipEvents(h)/9;
    return runsAboveAverage/L.rpw+replacement*games;
  }
  return warBatAbove(h,L)/L.rpw+warRepOf(h,p,L);
}

/* ===== wRC+ (조정 득점 창출력) =====
   wOBA(가중출루율) = (0.69×볼넷 + 0.89×단타 + 1.27×2루타 + 1.62×3루타 + 2.10×홈런) / (타수 + 볼넷 + 희생플라이). 가중치는 FanGraphs 표준 근삿값.
   wRC+ = 100 × ((wOBA - 리그 wOBA) / wOBA 스케일 + 리그 타석당 득점) / 리그 타석당 득점. 스케일 = WAR와 같은 wobaRunScale(1.2 × 리그 wOBA / 리그 출루율, 12-18).
   구장 보정은 넣지 않았다. 100이 리그 평균, 150이면 평균보다 득점 기여가 50% 많다 */
function wobaOf(h){ const ab=h.ab||0, bb=h.bb||0, sf=h.sf||0,hbp=h.hbp||0, den=ab+bb+hbp+sf; if(!den)return null; const s1=(h.h||0)-(h.d||0)-(h.tr||0)-(h.hr||0); return (.69*bb+.72*hbp+.89*s1+1.27*(h.d||0)+1.62*(h.tr||0)+2.10*(h.hr||0))/den; }
/* 개인 기록을 압축하거나 리그에서 떠날 때 빠지는 연도별 퓨처스 타격 합계를 보존한다.
   호출자는 실제로 없애는 원본 연도 행만 넘긴다. 여러 해 합산(y2)은 연도별로 추정 배분하지 않는다. */
const FUT_LEAGUE_K=['ab','bb','hbp','sf','h','d','tr','hr','r'];
// Old departed-player totals did not retain PA. Use only the events still present.
function leaguePA(h){return h.pa??((h.ab||0)+(h.bb||0)+(h.hbp||0)+(h.sf||0));}
function realBatYear(y){return !WORLD_BUILD&&y>=(G.startY??-Infinity);}
function futLeagueCarry(p,rows){
  if(!p||p.isP)return;
  for(const x of rows||[]){
    if(x.lvl!=='퓨처스'||x.y2||!Number.isInteger(x.y))continue;
    const real=realBatYear(x.y);
    if(real&&(x.pre||x.src==='import'))continue;
    const F=G.futGone=G.futGone||{},o=F[x.y]=F[x.y]||{};
    if(real)o.pa=leaguePA(o)+leaguePA(x);
    for(const k of FUT_LEAGUE_K)o[k]=(o[k]||0)+(x[k]||0);
  }
  _lgbC={k:'',m:{}};
}
let _lgbC={k:'',m:{}};
/* 2군 기록 압축(compactPlayers)의 여러 해 합산 줄(y2): 한 해 리그 기준으로 다시 계산하면 통산 WAR·wRC+가 압축만으로 바뀐다(검수 11-17 #209·#210).
   합칠 때 연도별 WAR 합과 wRC+×타석 합을 h.agg={war,ws,wn}에 남긴다. 객체라 addTo(숫자만 더함) 합계에 섞이지 않는다.
   futAggRow: 한 줄의 몫(연도 줄은 그해 기준으로 계산, 합산 줄은 남긴 값). futAgg: 합산 줄의 남긴 값(옛 저장은 futAggFix가 채운다) */
function futAgg(h){ return h&&h.y2&&h.agg?h.agg:null; }
function futAggRow(p,h){ if(h.y2&&h.agg)return h.agg; const w=warOf(h,p); const c=!p.isP&&h.pa&&!h.y2?wrcPlus(h,h.y):null; return {war:w,ws:c!=null?c*h.pa:0,wn:c!=null?h.pa:0}; }
function futAggAdd(o,g){ o.war=(o.war||0)+(g.war||0); o.ws=(o.ws||0)+(g.ws||0); o.wn=(o.wn||0)+(g.wn||0); return o; }
/* 옛 저장의 합산 줄(agg 없음) 수리: 불러올 때 한 번. 난수 없음, 두 번 불러도 같다.
   WAR: 타자는 연도별 고정값(p.pw '연도:퓨처스:구단:타석')이 그 구단 그 기간에 한 해 한 개씩 남아 있고 타석 합이 맞으면 그 합, 아니면 지금 보이는 값을 그대로 고정(더 바뀌지 않게).
   wRC+: 연도별 기록이 없어 기간 리그 기준의 평균으로 한 번 추정해 고정한다(한 해 기준으로 여러 해를 재던 값보다 가깝다) */
function futAggFix(){ if(!G||!G.players)return 0; let n=0;
  for(const p of Object.values(G.players)){ for(const h of p.hist||[]){ if(h.lvl!=='퓨처스'||!h.y2||h.agg)continue;
      let war=null; if(!p.isP&&p.pw){ const by={}; let ok=true, pa=0, w=0; for(const k in p.pw){ const m=/^(-?\d+):퓨처스:([^:]*):(\d+)$/.exec(k); if(!m)continue; const y=+m[1]; if(y<h.y||y>h.y2||m[2]!==String(h.t??''))continue; if(by[y]){ ok=false; break; } by[y]=1; pa+=+m[3]; w+=p.pw[k]; } if(ok&&Object.keys(by).length&&pa===(h.pa||0))war=w; }
      if(war==null)war=warRaw(h,p);
      let ws=0, wn=0; if(!p.isP&&h.pa){ const w=wobaOf(h); let a=0,b=0,c=0,k=0; for(let y=h.y;y<=h.y2;y++){ const L=lgBat(y,'퓨처스'); if(!(L.rpa>0))continue; a+=L.woba; b+=wobaRunScale(L.scale,warSeasonV(y,'퓨처스')); c+=L.rpa; k++; } if(w!=null&&k){ const v=Math.round(100*((w-a/k)/(b/k)+c/k)/(c/k)); ws=v*h.pa; wn=h.pa; } }
      h.agg={war,ws,wn,est:1}; n++; } }
  return n; }
function lgBat(y,lvl,recorded){
  lvl=lvl||'1군';
  const real=realBatYear(y);
  const frozen=!recorded&&lvl==='1군'&&y<G.year&&G.lg?.[y];
  if(frozen?.woba&&(!real||frozen.pa!=null))return frozen;
  const k=[G.year,G.day,G.games?.length,real].join(':');
  if(_lgbC.k!==k||_lgbC.g!==G)_lgbC={k,m:{},g:G};
  const ck=y+':'+lvl;
  if(!recorded&&_lgbC.m[ck])return _lgbC.m[ck];
  const T={};
  let pa=0;
  const add=x=>{
    if(real&&(x.pre||x.src==='import'))return;
    pa+=leaguePA(x);
    for(const key of FUT_LEAGUE_K)T[key]=(T[key]||0)+(x[key]||0);
  };
  if(recorded){
    for(const x of recorded)add(x);
  }else if(lvl==='1군'){
    for(const z of y1Rows(y))if(!z.isP)add(z.h);
  }else{
    for(const p of Object.values(G.players)){
      if(p.isP||!p.hist)continue;
      for(const x of p.hist)if(x.y===y&&x.lvl===lvl&&!x.y2)add(x);
    }
    const g=lvl==='퓨처스'&&G.futGone?.[y];
    if(g)add(g);
  }
  // Sacrifice bunts count toward runs per PA, but not toward OBP or wOBA.
  const den=(T.ab||0)+(T.bb||0)+(T.hbp||0)+(T.sf||0);
  const woba=den?wobaOf(T):.32,obp=den?(T.h+T.bb+T.hbp)/den:.33;
  const n=real?pa:den;
  let o={pa,woba,scale:Math.max(.8,woba/Math.max(.2,obp)),rpa:n?T.r/n:real?null:.12};
  // Correct old snapshots on read only when the surviving rows reproduce their baseline.
  if(frozen?.woba)o=den&&frozen.rpa===T.r/den&&frozen.woba===woba?{...frozen,rpa:o.rpa}:frozen;
  if(!recorded)_lgbC.m[ck]=o;
  return o;
}
function wrcPlus(h,y){ if(!h||!h.pa)return null; const yy=y??h.y; if(typeof yy!=='number')return null; const w=wobaOf(h); if(w==null)return null; const lv=h.lvl==='퓨처스'?'퓨처스':'1군', L=lgBat(yy,lv); if(!(L.rpa>0))return null; return Math.round(100*((w-L.woba)/wobaRunScale(L.scale,warSeasonV(yy,lv))+L.rpa)/L.rpa); } /* 퓨처스 기록은 퓨처스 리그 기준 */
/* 여러 시즌 wRC+: 시즌별 값을 타석으로 가중 평균(통산·최근 3년 합계용) */
function wrcMulti(L){ let a=0,n=0; for(const h of L){ if(h.src==='import')continue; if(h.y2){ const g=futAgg(h); if(g&&g.wn){ a+=g.ws; n+=g.wn; } continue; } /* 여러 해 합산 줄: 연도별 wRC+×타석 합(검수 11-17 #210) */ const w=wrcPlus(h,h.y); if(w==null)continue; a+=w*h.pa; n+=h.pa; } return n?Math.round(a/n):null; }
/* 한 시즌 1군 기록 줄 전부: 지금 선수 목록 + 리그를 떠난 선수의 보관 기록(시즌 중 교체된 외국인 등). 팀·리그 합계는 이걸로 센다(이미 치른 경기 기록은 선수가 떠나도 그대로) */
function y1Rows(y){ const L=[]; for(const p of Object.values(G.players)) for(const h of p.hist) if(h.src!=='import'&&h.y===y&&h.lvl==='1군'&&!h.y2)L.push({isP:!!p.isP,h}); const A=G.arch||{}; for(const id in A){ if(G.players[id])continue; const a=A[id]; for(const r of a.rows||[])if(r.y===y)L.push({isP:!!a.isP,h:archFull(r)}); } for(const k in (G.archRest||{})){ const r=G.archRest[k]; if(r.y===y)L.push({isP:!!r.isP,h:archFull(r)}); } /* 보관 한도로 이름이 지워진 선수의 몫(검수 11-09zz) */
  for(const p of Object.values(G.players)){ const T=p.tw; if(!T||!Array.isArray(T.hist))continue; for(const h of T.hist)if(h.y===y&&h.lvl==='1군'&&!h.y2)L.push({isP:!p.isP,h}); } /* review 13 (12-02, #47): two-way other-side rows (DH batting of a pitcher) */
  for(const id in A){ if(G.players[id])continue; const w=A[id]&&A[id].tw; if(!w)continue; for(const r of w.rows||[])if(r.y===y)L.push({isP:!!w.isP,h:archFull(r)}); }
  return L; }
function updateLg(y){
  const bl=[],pl=[];
  for(const x of y1Rows(y))(x.isP?pl:bl).push(x.h);
  const s=(a,k)=>sum(a.map(h=>h[k]||0));
  const ab=s(bl,'ab'),H=s(bl,'h'),bb=s(bl,'bb'),hbp=s(bl,'hbp'),pa=ab+bb+hbp+s(bl,'sf'),tb=s(bl,'h')+s(bl,'d')+2*s(bl,'tr')+3*s(bl,'hr');
  const outs=s(pl,'outs'),er=s(pl,'er');
  if(!G.lg)G.lg={};
  G.lg[y]={ops:pa&&ab?(H+bb+hbp)/pa+tb/ab:.72, era:outs?er*27/outs:4.5}; try{ _lgbC={k:'',m:{}}; const W=lgBat(y); Object.assign(G.lg[y],{woba:W.woba,scale:W.scale,rpa:W.rpa}); if(realBatYear(y))G.lg[y].pa=W.pa; }catch(e){} /* wRC+ 기준(시즌이 끝나면 고정) */ if(!WORLD_BUILD){ _warLeague.m?.delete(y+':1군'); G.lg[y].war=warLeague(y); } try{ archWarSync(y); }catch(e){}
}

/* ===== 주간 파워랭킹(OOTP Power Rankings 참고): 정규시즌 매주 월요일. 시즌 승률·피타고리안 기대 승률(득실점)·최근 10경기·현재 전력(teamRating)을 섞고,
   시즌 초(10경기 전)에는 전력 비중을 높인다. 지난주 순위와 비교해 변동을 남긴다 */
function pwrWeek(){ if(period()!=='season'||!G.sea||!G.sea.rec)return; const TL=(G.sea.tl)||[]; const P=G.pwr&&G.pwr.y===G.year?G.pwr:null; const prev={}; if(P)for(const r of P.rows)prev[r.tid]=r.rk;
  const rat=G.teams.map(t=>{ try{ return teamRating(t.id); }catch(e){ return 0; } }), lo=Math.min(...rat), hi=Math.max(...rat);
  const rows=G.teams.map((t,i)=>{ const r=G.sea.rec[t.id]||{w:0,l:0}, gp=(r.w||0)+(r.l||0), L=TL[t.id]||[]; const rs=sum(L.map(x=>x[1]||0)), ra=sum(L.map(x=>x[2]||0));
    const pct=gp?r.w/gp:.5, py=rs+ra>0?Math.pow(rs,1.83)/(Math.pow(rs,1.83)+Math.pow(ra,1.83)):.5, l10=L.slice(-10), decided=l10.filter(x=>x[0]!==0).length, r10=decided?l10.filter(x=>x[0]>0).length/decided:.5, rn=hi>lo?(rat[i]-lo)/(hi-lo):.5;
    const wr=gp<10?.55:gp<40?.25:.12; const s=(pct*.42+py*.28+r10*.18)*(1-wr)/.88+rn*wr;
    return {tid:t.id,s:Math.round(s*1000)/10,w:r.w||0,l:r.l||0,t:r.t||0,rd:rs-ra,r10:l10.length?`${l10.filter(x=>x[0]>0).length}-${l10.filter(x=>x[0]<0).length}`:'-',py:Math.round(py*1000)/1000}; });
  rows.sort((a,b)=>b.s-a.s).forEach((r,i)=>{ r.rk=i+1; r.prev=prev[r.tid]??null; });
  G.pwr={y:G.year,d:G.day,rows}; }
/* ===== 포스트시즌 기록(모든 구단): 정규시즌 시즌 기록(hist)과 섞지 않고 따로 남긴다.
   G.psSer[y][라운드][선수] = 시리즈 합계(한국시리즈 최우수선수·포스트시즌 기록 화면), p.psY[y] = 그해 포스트시즌 합계(선수 카드). 25년치만 */
/* 경기의 표시 날짜와 소속 시즌은 다르다. 명시 시즌을 우선하고, 옛 박스는 유일한 보관 대진 근거를 사용한다. */
/* 12-10 two leagues: '<league> 클라이맥스 1단계|최종' -> cs1/cs2 (+b for the second league) */
function psCsOf(k,y){ const st=k.includes('최종')?'cs2':'cs1', b=typeof psLgSide==='function'?psLgSide(k,y)===1:typeof lg2Name==='function'&&k.includes(lg2Name(1))&&!k.includes(lg2Name(0)); return st+(b?'b':''); } /* stage 6: the league names of that season (y), or any season's when unknown, so a renamed league still reads right */
/* stage 3: '<league> 와일드카드 1|2' -> dw1/dw2 (league 1: dw3/dw4), '<league> 챔피언십' -> lc0/lc1 */
function psDvOf(k,y){ if(typeof psLgSide!=='function')return null; const sd=psLgSide(k,y), b=sd===1; if(k.includes('챔피언십'))return b?'lc1':'lc0'; const m=k.match(/와일드카드 ([12])$/); if(!m||sd==null)return null; return 'dw'+(+m[1]+(b?2:0)); }
function psRoundOf(k,y){k=String(k||'');const dv=psDvOf(k.replace(/ [0-9]+차전$/,''),y); /* plan stage 5: a game kind ends in 'N차전' (division wild card '… 와일드카드 1 2차전') */ return k.includes('클라이맥스')?psCsOf(k,y):dv?dv:k.includes('한국시리즈')?'ks':k.includes('준플레이오프')?'spo':k.includes('플레이오프')?'po':k.includes('와일드카드')?'wc':k.includes('결정전')?'tb':null;}
function psGameSeason(g){if(g.season!=null)return Number.isInteger(g.season)?g.season:null;const rd=psRoundOf(g.kind),Y=new Set(),check=(P,y)=>{if(!P||!Number.isInteger(y))return;const S=P.days&&P.days[rd],D=S&&S.d,H=S&&S.h,pair=(P.res||P)[rd];if(!Array.isArray(D))return;for(let i=0;i<D.length;i++){if(D[i]!==g.day||H&&H[i]!=null&&H[i]!==g.home)continue;if(Array.isArray(pair)&&(!pair.slice(0,2).includes(g.home)||!pair.slice(0,2).includes(g.away)))continue;if(!H&&!Array.isArray(pair))continue;Y.add(y);}};
  if(rd){check(G.ps,G.ps&&G.ps.y);for(const h of G.history||[])check(h.ps,h.y);if(G.last)check(G.last.ps,G.last.y);if(Y.size===1)return [...Y][0];if(Y.size>1)return null;}if(!Number.isFinite(g.day))return null;const d=dobj(g.day);return d.y-(rd&&d.m<3?1:0);}
/* 현재·별도 보관함의 같은 박스는 한 경기다. 실측 항목이 더 온전한 사본을 사용한다. */
function psStoredGames(){const M=new Map(),score=g=>sum(['h','a'].map(k=>sum(['bat','pit'].map(t=>sum((Array.isArray(g.box&&g.box[k]&&g.box[k][t])?g.box[k][t]:[]).map(p=>p?Object.values(p).filter(Number.isFinite).length:0))))));
  for(const g of [...(G.games||[]),...(G.gamesOff||[])]){if(!g)continue;const key=JSON.stringify(g.gid!=null?[psGameSeason(g),String(g.gid)]:[psGameSeason(g),g.day,g.home,g.away,g.kind,g.dh||0]),old=M.get(key);if(!old||score(g)>score(old))M.set(key,g);}return [...M.values()];}
const PS_BK=['pa','ab','h','d','tr','hr','bb','hbp','sf','sh','so','r','rbi','sb','cs','e'], /* 희생플라이·번트도 쌓는다: 출루율 분모(검수 11-17 #208) */ PS_PK=['outs','h','hr','r','bb','hbp','so','er','bf','e'];
/* two-way players (47_two_way): the side a row was opened with keeps that side; the other side's games go to row.tw {isP,g,...} like the regular-season p.tw.hist
   (review #38 12-02: DH games were added into the pitching line). psSide reads one side of a row (old merged rows have no tw). */
function psSideW(o,isP,p){ if(!!o.isP===!!isP||!p||!p.tw)return o; return o.tw=o.tw&&typeof o.tw==='object'?{...o.tw}:{g:0,isP:!!isP}; }
function psSide(o,isP){ if(!o||typeof o!=='object')return null; if(!!o.isP===!!isP)return o; return o.tw&&typeof o.tw==='object'&&!!o.tw.isP===!!isP?o.tw:null; }
function psRec(round,g){ const y=G.year,copy=o=>o&&typeof o==='object'&&!Array.isArray(o)?{...o}:{},all=copy(G.psSer),Y=copy(all[y]),S=copy(Y[round]),personal=new Map();
  for(const k of ['h','a']){ const s=g.S[k]; for(const [id,x] of s.box){ const p=G.players[id]; if(!p)continue; const isP=s.pitchers.includes(id); const K=isP?PS_PK:PS_BK;
      const prev=copy(S[id]),o0=S[id]=Object.keys(prev).length?prev:{t:s.tid,n:p.name,isP,g:0},o=psSideW(o0,isP,p); o.g=(o.g||0)+1; for(const f of K)o[f]=(o[f]||0)+(x[f]||0);
      if(isP){if(id===(s.sp?.id??s.pitchers[0]))o.gs=(o.gs||0)+1; if(g.dec.w===id)o.w=(o.w||0)+1; if(g.dec.l===id)o.l=(o.l||0)+1; if(g.dec.sv===id)o.sv=(o.sv||0)+1; if((g.dec.hld||[]).includes(id))o.hld=(o.hld||0)+1; }
      const P=personal.get(p)||copy(p.psY),old=copy(P[y]),t0=P[y]=Object.keys(old).length?old:{t:s.tid,g:0,isP},t=psSideW(t0,isP,p);t.g=(t.g||0)+1; for(const f of K)t[f]=(t[f]||0)+(x[f]||0); if(isP){if(id===(s.sp?.id??s.pitchers[0]))t.gs=(t.gs||0)+1; if(g.dec.w===id)t.w=(t.w||0)+1; if(g.dec.l===id)t.l=(t.l||0)+1; if(g.dec.sv===id)t.sv=(t.sv||0)+1;if((g.dec.hld||[]).includes(id))t.hld=(t.hld||0)+1; }
      personal.set(p,P);
      const ys=Object.keys(P); if(ys.length>25)delete P[Math.min(...ys.map(Number))]; } }
  /* 양 팀을 모두 계산한 뒤에만 저장한다. 손상된 옛 개인 컨테이너는 빈 기록으로 시작한다. */
  Y[round]=S;all[y]=Y;const ys=Object.keys(all);if(ys.length>25)delete all[Math.min(...ys.map(Number))];G.psSer=all;for(const[p,P]of personal)p.psY=P; }
/* 기존 라운드 합계와 보관 박스가 온전히 남은 경우에만 개인 PS 합계의 누락 항목을 복원한다. */
function psRecordMigrate(){ if(!G.psSer)return;const boxes=new Map(),seen=new Set(),round=(k,y)=>psRoundOf(k,y); /* stage 6: the shared reader (season names; '… N차전' kinds) */
  for(const g of psStoredGames()){if(!round(g.kind||'')||!g.box||g.day==null)continue;const key=g.gid??[g.day,g.home,g.away,g.kind].join(':');if(seen.has(key))continue;seen.add(key);const y=psGameSeason(g);if(!Number.isInteger(y))continue;const rd=round(g.kind||'',y);if(!rd)continue;
    for(const side of ['h','a'])for(const p of g.box[side]?.pit||[]){const k=[y,rd,p.id].join(':'),a=boxes.get(k)||{g:0,hbp:0,bf:0,hbpOK:true,bfOK:true};a.g++;for(const f of ['hbp','bf']){if(!Number.isFinite(p[f]))a[f+'OK']=false;else a[f]+=p[f];}boxes.set(k,a);}}
  for(const [y,R] of Object.entries(G.psSer)){const totals={};for(const [rd,S] of Object.entries(R||{}))for(const [id,o] of Object.entries(S||{})){if(!o.isP)continue;const b=boxes.get([y,rd,id].join(':'));if(b&&b.g===o.g)for(const f of ['hbp','bf'])if(b[f+'OK'])o[f]=b[f];const a=totals[id]=totals[id]||{g:0,hld:0,hbp:0,bf:0,hbpOK:true,bfOK:true};a.g+=o.g||0;a.hld+=o.hld||0;for(const f of ['hbp','bf']){if(!Number.isFinite(o[f]))a[f+'OK']=false;else a[f]+=o[f];}}
    for(const [id,a] of Object.entries(totals)){const p=G.players[id]||G.arch?.[id],t=p?.psY?.[y];if(!t||t.g!==a.g)continue;t.hld=a.hld;for(const f of ['hbp','bf'])if(a[f+'OK'])t[f]=a[f];}}
}
