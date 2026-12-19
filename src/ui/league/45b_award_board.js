/* ---------- 시즌 시상 보드: MVP·신인왕·골든글러브(포지션별 얼굴·구단·기록·득표·2위와 표 차·시상 전 예상) + 포스트시즌 MVP ----------
   시상식 '결과' 화면, 리그 → 역사 → 시상, 시상·레이스 기사의 바로 가기 버튼이 모두 이 보드를 쓴다. 우리 구단 수상자는 구단색 테두리 */
const AWB_GG=['P','C','1B','2B','3B','SS','OF0','OF1','OF2','DH'];
let AWB_Y=null; /* award year being drawn: team names as they were that season (cafe review 11-22: a 2026 rename showed on 2025 awards) */
const awbMine=(t,y=AWB_Y)=>!G.unemp&&t!=null&&t===G.user&&(y==null||finCurrentSeason(t,y));
const awbTeam=(t,z,y=AWB_Y)=>{
  if(t==null||!G.teams[t])return '무소속';
  const n=tshort(t,y), current=y==null||(finCurrentSeason(t,y)&&n===tshort(t));
  return (current?badge(t,z)+' ':'')+esc(n);
};
function awbCands(A,k){ const c=A&&A.cand; if(!c)return []; return k==='mvp'?c.mvp||[]:k==='roy'?c.roy||[]:(c.gg||{})[k.startsWith('OF')?'OF':k]||[]; }
/* 다음 순위와 표 차: '+33표 · 2위 김종현'(외야수는 4위와), 같은 표면 기록 점수로 갈렸다고 밝힌다. short면 이름 없이 */
function awbMargin(A,k,w,short){ const C=awbCands(A,k), seats=k.startsWith('OF')?3:1, nx=C[seats]; if(!Number.isFinite(w.v))return ''; if(!nx)return seats===1&&C.length===1&&C[0].id===w.id?'단독 후보':''; if(!Number.isFinite(nx.v))return ''; const d=Math.max(0,w.v-nx.v), r=seats>1?'4위':'2위';
  return short?(d?`${r}와 ${d}표 차`:`${r}와 동표 · 기록 점수 우위`):`${d?`+${d}표`:'동표'} · ${r} ${nx.name}`; }
/* 시상식 전날 기록 점수 예상과 비교 */
function awbPred(A,k,id){ const P=A&&A.pred; if(!P)return ''; const pr=k==='mvp'||k==='roy'?P.mvp&&P.mvp[k]:P.gg&&P.gg.g&&P.gg.g[k.startsWith('OF')?'OF':k]; if(pr==null)return '';
  const L=Array.isArray(pr)?pr:[pr]; if(L.includes(id))return '<span class="pill good awb-p">예상 적중</span>';
  const won=new Set(Object.values(A.gg||{}).map(x=>x&&x.id)); const c=awbCands(A,k).find(c=>L.includes(c.id)&&!(k.startsWith('OF')&&won.has(c.id))); return c?`<span class="pill awb-p" title="시상식 전 기록 점수 예상">예상 ${esc(c.name)}</span>`:''; }
function awbRow(A,k,lab,w,tot){ const p=awP(w.id), pct=Math.round((w.v||0)/tot*100), mg=awbMargin(A,k,w);
  return `<${p?`button data-a="player" data-v="${w.id}"`:'div'} class="awb-r${awbMine(w.t)?' me':''}"><i>${esc(lab)}</i>${cerFace(w)}<span class="awb-n"><b>${esc(w.name)}</b><em>${awbTeam(w.t,14)}</em></span><span class="awb-l">${esc(w.line||'')}</span><span class="awb-v">${w.v!=null?`<span class="cer-bar"><i style="--w:${pct}%"></i></span><b class="num">${w.v}표</b>`:''}${mg?`<em>${esc(mg)}</em>`:''}</span>${awbPred(A,k,w.id)}</${p?'button':'div'}>`; }
function awbHero(A,k,lab,w){ if(!w)return ''; const C=awbCands(A,k), voted=Number.isFinite(w.v), pct=voted?Math.round(w.v/125*100):null, p=awP(w.id);
  return `<div class="awb-h${awbMine(w.t)?' me':''}"><${p?`button data-a="player" data-v="${w.id}"`:'div'} class="awb-hm">${cerFace(w)}<span class="awb-hi"><span class="eyebrow">${esc(lab)}</span><b>${esc(w.name)}</b><span>${awbTeam(w.t,18)}</span><em>${esc(w.line||'')}</em></span></${p?'button':'div'}>
    ${voted?`<div class="cer-sv"><span class="cer-bar"><i style="--w:${pct}%"></i></span><b class="num">${w.v}표 · ${pct}%</b></div>`:'<div class="cer-sv small muted">득표 기록 없음</div>'}<p class="small muted awb-mg">${esc(awbMargin(A,k,w,true))} ${awbPred(A,k,w.id)}</p>
    ${C.length>1?`<div class="awb-ru">${C.slice(1,3).map((c,i)=>`<span>${i+2}위 <b>${esc(c.name)}</b> <em>${[c.t!=null&&G.teams[c.t]?esc(tshort(c.t,AWB_Y)):'',Number.isFinite(c.v)?c.v+'표':''].filter(Boolean).join(' · ')}</em></span>`).join('')}</div>`:''}</div>`; }
function awbGG(A){ const nm=k=>k.startsWith('OF')?'외야수':k==='P'?'투수':POSK[k];
  return `<div class="awb-gg"><div class="awb-fld">${ggField(A,false)}</div><div class="awb-list">${AWB_GG.filter(k=>A.gg&&A.gg[k]).map(k=>awbRow(A,k,nm(k),A.gg[k],288)).join('')}</div></div>`; }
/* 포스트시즌 MVP: 시리즈 MVP(와일드카드→한국시리즈) + 경기 MVP 목록 */
function awbPS(y){ const M=awardPsPublic(y,typeof spoilG==='function'?spoilG():null), S=M.s;
  const RD=PS_RD_ALL, rd=RD.filter(r=>S[r]); /* stage 6: two-league series in play order */ if(!rd.length&&!M.g.length)return '';
  const card=r=>{ const m=S[r], p=awP(m.id); return `<${p?`button data-a="player" data-v="${m.id}"`:'div'} class="awb-ps${awbMine(m.t,y)?' me':''}"><i>${esc(psRoundName(r,y))}</i>${cerFace({id:m.id,name:m.n})}<span class="awb-n"><b>${esc(m.n)}</b><em>${m.t!=null&&G.teams[m.t]?awbTeam(m.t,14,y):''}</em></span><span class="awb-l">${esc(m.line)}</span></${p?'button':'div'}>`; };
  const G0=[...M.g].sort((a,b)=>RD.indexOf(a.rd)-RD.indexOf(b.rd)||a.n-b.n);
  return `<div class="awb-sec"><h3 class="awb-t">${y} 포스트시즌 MVP</h3>${rd.length?`<div class="awb-pss">${rd.map(card).join('')}</div>`:''}${G0.length?`<details class="awb-gm"><summary class="eyebrow">경기 MVP ${G0.length}경기</summary><div class="awb-gml">${G0.map(g=>`<div class="awb-g${awbMine(g.t,y)?' me':''}"><i>${esc(psRoundName(g.rd,y))} ${g.n}차전</i>${G.players[g.id]||G.arch?.[g.id]?`<button class="lnk" data-a="player" data-v="${g.id}">${esc(g.name)}</button>`:`<b>${esc(g.name)}</b>`}<em>${g.t!=null&&G.teams[g.t]?esc(tshort(g.t,y)):''} · ${esc(g.line)}</em></div>`).join('')}</div></details>`:''}</div>`; }
/* 시즌 중: MVP 레이스·신인왕 경쟁 실시간(기사와 같은 점수) */
function awbRace(y){ if(period()!=='season'||!G.sea||G.sea.y!==y)return ''; if(typeof lg2DivOn==='function'&&lg2DivOn(y))return [0,1].map(i=>awbRace1(y,i)).join(''); return awbRace1(y,null); } /* plan stage 7: division seasons show one race per league */
function awbRace1(y,lg){ let M=[],R=[]; try{ M=awRaceTop(y,'mvp',5,lg); R=awRaceTop(y,'roy',5,lg); }catch(e){ return ''; }
  const row=(c,i)=>{ return `<button class="awb-r awb-rc${awbMine(c.t,y)?' me':''}" data-a="player" data-v="${c.id}"><i>${i+1}위</i>${cerFace(c)}<span class="awb-n"><b>${esc(c.name)}</b><em>${awbTeam(c.t,14,y)}${c.pos?' · '+esc(c.pos):''}</em></span><span class="awb-l">${esc(c.line)}</span><span class="awb-v"><b class="num">${c.b.toFixed(1)}점</b><em>WAR ${c.w.toFixed(1)}</em></span></button>`; };
  return `<div class="awb-sec"><h3 class="awb-t">${y} ${lg==null?'':esc(lg2Name(lg))+' '}시상 레이스 <small class="muted">${dmd(G.day)} 기준</small></h3><div class="awb-race"><div><div class="eyebrow">MVP 레이스</div>${M.map(row).join('')||'<p class="small muted">규정 기록을 채운 선수가 아직 없습니다.</p>'}</div><div><div class="eyebrow">신인왕 경쟁</div>${R.map(row).join('')||'<p class="small muted">자격을 갖춘 신인이 아직 없습니다.</p>'}</div></div><p class="small muted">점수 = WAR + 홈런·타점·승리·세이브 같은 눈에 띄는 기록 + 팀 순위 3위 이내 가산(기자단 투표와 같은 기록 점수). 시즌이 끝나면 기자단이 투표합니다.</p></div>`; }
function awbPredText(A,k){ const P=A.pred&&A.pred[k]; if(!P||(k==='gg'&&!P.g))return ''; const nmOf=id=>{ const c=[...(A.cand?.mvp||[]),...(A.cand?.roy||[]),...Object.values(A.cand?.gg||{}).flat()].find(c=>c.id===id); return c?`${esc(c.name)}(${esc(tshort(c.t,AWB_Y))})`:'-'; };
  return k==='mvp'?`<p class="small">시상식 전 예상 · MVP ${nmOf(P.mvp)} · 신인왕 ${nmOf(P.roy)}</p>`:`<p class="small">골든글러브 예상 · ${GG_PK.filter(x=>P.g[x]!=null).map(x=>`${ggPosName(x)} ${(Array.isArray(P.g[x])?P.g[x]:[P.g[x]]).map(nmOf).join(', ')}`).join(' · ')}</p>`; }
function awbHit(A,k){ const P=A.pred?.[k], h=P&&(k!=='gg'||P.g)&&awPredHit(A,k); return h&&h.n?` <span class="pill ${h.hit===h.n?'good':''}">예상 ${h.hit}/${h.n} 적중</span>`:''; }
/* stage 3: per-league awards: one block per league, the second built from A.L1 (no predictions, no ceremony replay) */
function awBoard(A,y){ AWB_Y=y??null; if(!A)return awbRace(y);
  if(A.L1){ const B=[awLgSet(A,0),awLgSet(A,1)]; /* stage 7: second league keeps its own pre-ceremony prediction (A.L1.pred) */ return `<div class="awb">${B.map((x,i)=>awbSecs(x,y,awLgName(A,i))).join('')}${awbPS(y)}</div>`; }
  return `<div class="awb">${awbSecs(A,y,'')}${awbPS(y)}</div>`; }
function awbSecs(A,y,tag){ const mv=awShown(A,'mvp'), gg=awShown(A,'gg'), rp=A.cand&&!A._l1;
  return `<div class="awb-sec"><h3 class="awb-t">${y} ${tag}MVP · 신인왕${mv?awbHit(A,'mvp'):''}${mv&&rp?` <button class="btn small" data-a="cerOpen" data-v="${y}:mvp">시상식 다시 보기</button>`:''}</h3>${mv?`<div class="awb-hs">${awbHero(A,'mvp','MVP',A.mvp)}${awbHero(A,'roy','신인왕',A.roy)}</div>`:`<p class="small muted">${A.days?awDateText(A.days.mvp,y):dmd(KD(11,24))} ${ASSOC.s} 시상식에서 발표합니다.</p>${awbPredText(A,'mvp')}`}</div>
    <div class="awb-sec"><h3 class="awb-t">${y} ${tag}골든글러브${gg?awbHit(A,'gg'):''}${gg&&rp?` <button class="btn small" data-a="cerOpen" data-v="${y}:gg">시상식 다시 보기</button>`:''}</h3>${gg?awbGG(A):`<p class="small muted">${A.days?awDateText(A.days.gg,y):dmd(KD(12,9))} 골든글러브 시상식에서 발표합니다.</p>${awbPredText(A,'gg')}`}</div>`; }
/* 포스트시즌 경기 기록의 경기 MVP(이 업데이트 전 경기는 박스스코어로 같은 식) */
function gameMvpOf(g){ if(!g||!/차전/.test(g.kind||'')||/결정전/.test(g.kind||'')&&!/와일드카드/.test(g.kind||''))return null; if(g.mvp)return g.mvp; try{ return g.box?psGameMvpBox(g.box,g.hs>g.as?'h':g.as>g.hs?'a':null):null; }catch(e){ return null; } }
Object.assign(A,{
  /* 시상·레이스 기사에서: 리그 → 역사 → 시상, 그 해 */
  awOpen(v){ const y=+v; closeSheets(); UI.hy=awardHistoryYears().includes(y)?y:null; UI.it=UI.it||{}; UI.it.histv='aw'; A.go('league:hist'); }
});
/* 골든글러브 후보 (cafe 12-15, 라쿤): 기록·통계 > 골든글러브 후보. ggBoard (93_award_race) reads the existing candidate lists; this only draws them. */
function ggCandRow(c,done,y){ const p=awP(c.id), link=!!(G.players[c.id]||(G.arch&&G.arch[c.id])), face=p?avImg(p):`<span class="av ini">${esc(c.name.slice(0,1))}</span>`;
  const x=done?(c.win?'수상':`${c.v}표`):`WAR ${c.w}`, cls=`ggb-r${c.win?' win':''}${awbMine(c.t,y)?' me':''}`;
  const inner=`${face}<span class="ggb-n"><b>${esc(c.name)}</b><span>${awbTeam(c.t,14,y)}</span><em>${esc(c.line||'')}</em></span><span class="ggb-x">${x}</span>`;
  return link?`<button type="button" class="${cls}" data-a="player" data-v="${c.id}">${inner}</button>`:`<div class="${cls}">${inner}</div>`; }
function ggCandView(switcher){ const ys=ggBoardYears().filter(y=>y!==G.year||!pitchStatsHidden(y)); if(!ys.length)return `<div class="ws-scroll" tabindex="0">${csec('골든글러브 후보','<p class="muted">정규시즌이 끝나면 포지션별 후보를 발표합니다.</p>',switcher)}</div>`;
  const y=ys.includes(UI.ggY)?UI.ggY:ys[0], B=ggBoard(y), done=B.length&&B[0].done;
  const tip='정규시즌이 끝난 뒤 기록(WAR·주요 기록·수비 지표)으로 고른 포지션별 후보입니다. 시상식 전에는 기록 점수 순, 시상식 뒤에는 득표 순으로 보여 줍니다. 외야수는 3명이 받습니다. 이름을 누르면 선수 정보를 엽니다.';
  const season=ys.length>6
    ?`<select data-a="ggYear" aria-label="골든글러브 후보 시즌">${ys.map(v=>`<option value="${v}"${v===y?' selected':''}>${v} 시즌</option>`).join('')}</select>`
    :ys.length>1?`<div class="chips" role="group" aria-label="시즌">${ys.map(v=>`<button type="button" data-a="ggYear" data-v="${v}" class="${v===y?'on':''}">${v}</button>`).join('')}</div>`:'';
  const head=`<div class="ggb-ctl">${season}${switcher}<span class="small">${done?'시상 완료':'시상 전 · 기록 점수 순'}</span><button type="button" class="hi-i" data-tip="${esc(tip)}" aria-label="골든글러브 후보 설명">i</button></div>`;
  const grid=`<div class="ggb-grid">${B.map(b=>`<section class="ggb-pos" aria-label="${esc(b.lg+' '+b.label)}"><h3>${esc((b.lg?b.lg+' ':'')+b.label)}<small>${b.cands.length}명${b.seats>1?` · ${b.seats}명 수상`:''}</small></h3>${b.cands.map(c=>ggCandRow(c,b.done,y)).join('')}</section>`).join('')}</div>`;
  return `<div class="ws-scroll gg-board" tabindex="0">${csec(`${y} 골든글러브 후보`,grid,head)}</div>`; }
