/* ===== Career-path changes on the player sheet (owner 12-16, engine 47c_convert) =====
   기록 tab: the other-side high-school rows (cvRecCard; amateurs: amRecTab). 육성 tab: coach's word, the player's wish and the meeting
   shortcut (cvCard). Words only for the outlook (owner: no numbers); the high-school stat lines are records and show as they are. */
const CV_HELP='투수가 타자로, 타자가 투수로(또는 이도류로) 바꾸는 일은 선수 본인이 원해야 합니다. 단장은 면담에서 권할 수만 있고, 선수가 먼저 요청하기도 합니다. 고교 시절 반대쪽 기록이 좋았던 선수만 대상입니다. 잘 풀리는 선수는 바꾸려 하지 않고, 몇 년째 1군 자리가 없거나 성장이 멈췄거나 부상으로 막힌 선수가 원합니다. 한 번 바꾼 선수는 새 길에 인생을 걸어 다시 바꾸려 하지 않습니다. 새 쪽은 2군에서 적응하고, 대부분은 평범하게 끝나지만 고교 시절 재능이 뛰어났다면 드물게 크게 됩니다. 이도류는 성장이 양쪽으로 나뉘고 피로·부상 위험이 커서 양쪽이 특급이 아니면 대개 손해입니다.';
/* the other-side high-school rows as an amateur year table (same columns as the main amateur record) */
function cvHsTable(p){ let L=[]; try{ L=cvHsRows(p); }catch(e){ return ''; } if(!L.length)return ''; const h=cvHs(p), oP=h.oP;
  const q={id:p.id,isP:oP,college:false,amSim:true,amY:L.map(r=>({...r})),am:null}; const K=oP?AM_PK:AM_BK, t={}; for(const k of K)t[k]=L.reduce((a,r)=>a+(r[k]||0),0); q.am=t;
  const hsT=`고교 ${cvSideTxt(oP)} 기록(${oP?'투수':'타자'} 겸업) · ${CV_TIER[h.tier]}`; /* 12-20: column button on the title row */
  return `<div class="cv-hs">${q.amY&&q.amY.length&&typeof colHead==='function'?colHead(hsT,amYearKey(q))+amYearTable(q,1):`<div class="eyebrow">${hsT}</div>${amYearTable(q)}`}</div>`; }
function cvRecCard(p){ if(!p||p.foreign)return ''; const t=cvHsTable(p); if(!t)return ''; const w=p.prospect?null:cvWord(p);
  return `<section class="card cv-rec"><div class="row between"><h3>고교 겸업 기록</h3>${hiI(CV_HELP)}</div>${t}${w?`<p class="small">코치진: ${esc(w)}</p>`:''}</section>`; }
/* 육성 tab: our players with a possible change (or one already made) */
function cvCard(p){ if(!p||p.team!==G.user||G.unemp||p.foreign||p.prospect)return ''; let T=[]; try{ T=cvTargets(p); }catch(e){ return ''; }
  const w=cvWord(p), wish=cvWish(p), E=p.cvE&&p.cvE.m==='done'?p.cvE:null; if(!T.length&&!p.cv&&!w)return '';
  const rows=[w?`<p class="small">코치진: ${esc(w)}</p>`:'',wish?`<p class="small">입단 때 희망: ${CV_CL[wish]}${E&&E.mis?` · 구단이 ${CV_CL[E.c]}로 정함`:p.tw&&p.tw.mis?' · 구단이 다른 쪽으로 정함':''}</p>`:'',
    p.cvT&&p.cvT.y===G.year&&!p.cvT.a&&!p.cvReq?`<p class="small">${p.cvT.ask?'올해 본인 요청: 받아들이지 않아 지금 쪽으로 뜁니다.':'올해 면담: 지금 쪽을 계속하고 싶다고 했습니다.'}</p>`:'',p.cvReq?`<p class="small">본인 요청: ${CV_CL[p.cvReq.t]} · ${dmd(p.cvReq.exp)}까지 메일로 답해 주세요.</p>`:''].join('');
  const btn=T.filter(t=>!cvElig(p,t)).map(t=>`<button class="btn small" data-a="meetOpen" data-v="pl:${p.id}|cv:${t}">면담에서 ${CV_CL[t]} 권하기</button>`).join('');
  const why=!btn&&T.length?cvElig(p,T[0]):'';
  return `<section class="card cv-card"><div class="row between"><h3>진로 전향</h3>${hiI(CV_HELP)}</div>${rows}${btn?`<div class="row cv-acts">${btn}</div>`:why?`<p class="small">${esc(why)}</p>`:''}</section>`; }
Object.assign(A,{ cvAns(v){ const [id,y]=String(v).split(':'); const r=cvAnswer(+id,y==='1'); UI.actRes=r; if(r)toast(r); save(); render(); },
  cvEPick(v){ const [id,c]=String(v).split(':'); const r=cvEPick(+id,c); UI.actRes=r; if(r)toast(r); save(); render(); } });
