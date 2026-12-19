/* ===== 홈 '먼저 처리할 결정' (owner 12-08) =====
   A compact queue at the top of the home screen: decisions that block advancing or have a deadline, each with its D-day and a button to the
   screen that settles it. Only existing state is read: blocker(), open GM decisions (G.evs, exp), trade offers (G.offers, exp), FA compensation
   (G.comp, exp), the manager's game-plan revision request (G.gplan.rev, GP_REV_DAYS), no manager / empty foreign slots before opening day,
   open salary talks, the rookie draft, and inbox items that still need an answer (ibDecideList, deadline ibDue). Read only, no RNG.
   Space on home/inbox already opens the next unread mail (19_inbox ibSpace); the strip only reminds of it. */
const DEC_MAX=8;
function decDday(dd){ return dd==null?'':dd<=0?'오늘':`D-${dd}`; }
/* where a blocker() reason is settled (same targets as 00_core blkLink) */
function decBlkGo(b){ b=String(b||'');
  if(b.includes('해외 단장실'))return {a:'ovgmTask',v:'draft',l:'신인 지명'};
  if(/^건강한/.test(b))return {a:'tab',v:'roster',l:'선수단'};
  if(b.includes('트레이드 제안'))return {a:'go',v:'trade:block',l:'제안 보기'};
  if(b.includes('보상'))return {a:'go',v:'transfer:fa',l:'보상 처리'};
  if(b.includes('오기로 했습니다'))return {a:'go',v:'staff:smkt',l:'스태프'};
  if(/FA|계약 제안/.test(b))return {a:'go',v:'transfer:fa',l:'FA 협상'};
  if(b.includes('창단 드래프트'))return {a:'tab',v:'home',l:'드래프트'};
  if(/신인 드래프트|지명/.test(b)&&G.draft&&!G.draft.done)return {a:'goWork',v:'신인드래프트',l:'드래프트'};
  if(b.includes('감독'))return {a:'goWork',v:'감독',l:'감독 후보'};
  if(/로스터|육성선수|전역/.test(b))return {a:'tab',v:'roster',l:'선수단'};
  return {a:'tab',v:'inbox',l:'소식함'}; }
function decEvMail(e){ const m=(G.mail||[]).find(m=>(m.acts||[]).some(a=>a.a==='evPick'&&String(a.v).split(':')[0]===String(e.id))); return m?m.id:null; }
/* items: {k, t (what), w (short why), dd (days left, null = no deadline), block, go:{a,v,l}} */
function decQueue(){ if(!G||G.unemp||G.gameOver||G.demoEnd||G.user==null)return []; const D=G.day, L=[], per=period(); let b='';
  { const r=G.res; G.res=null; try{ b=blocker()||''; }catch(e){} finally{ G.res=r; } }
  if(b&&!G.live)L.push({k:'blk',t:b,w:'진행이 막혀 있습니다',dd:0,block:true,go:decBlkGo(b)});
  const seenMail=new Set();
  for(const e of (G.evs||[]).filter(e=>e&&!e.done&&!(e.exp!=null&&D>e.exp))){ const mid=decEvMail(e); if(mid)seenMail.add(mid);
    L.push({k:'ev',t:e.title,w:EV_KEY.has(e.k)?'단장 결정':'일상 결정',dd:e.exp!=null?e.exp-D:null,go:mid?{a:'openMail',v:mid,l:'결정하기'}:{a:'tab',v:'inbox',l:'소식함'}}); }
  if(!/트레이드 제안/.test(b)){ const O=(G.offers||[]).filter(o=>o&&!o.blk&&(o.exp==null||o.exp>=D)); for(const o of O){ const m=(G.mail||[]).find(m=>m.oid===o.id); if(m)seenMail.add(m.id); }
    if(O.length){ const e=O.map(o=>o.exp).filter(x=>x!=null), dd=e.length?Math.min(...e)-D:null; L.push({k:'offer',t:O.length===1?`${tshort(O[0].from)} 트레이드 제안`:`트레이드 제안 ${O.length}건`,w:'답하지 않으면 마감일에 진행이 막힙니다',dd,go:{a:'go',v:'trade:block',l:'제안 보기'}}); } }
  if(!/보상/.test(b))for(const c of (G.comp||[]).filter(c=>(c.stage==='protect'&&c.to===ME())||(c.stage==='pick'&&c.from===ME())))L.push({k:'comp',t:c.stage==='protect'?`${c.name} 영입 보상: 보호선수 명단`:`${c.name} 이적 보상: 보상선수 고르기`,w:'기한이 지나면 자동 처리',dd:c.exp!=null?c.exp-D:null,go:{a:'go',v:'transfer:fa',l:'보상 처리'}});
  { const g=G.gplan; if(g&&g.rev&&!g.rev.expired&&g.tid===G.user&&typeof GP_REV_DAYS!=='undefined'&&Number.isFinite(g.rev.d)&&D<g.rev.d+GP_REV_DAYS)L.push({k:'gplan',t:'감독의 경기 운영 계획 수정 요청',w:(g.rev.why||[]).slice(0,1).join('')||'계획을 다시 맞춰 주세요',dd:Math.max(0,g.rev.d+GP_REV_DAYS-D),go:{a:'go',v:'roster:gplan',l:'운영 계획'}}); }
  if(!b.includes('감독')&&!G.mgr[G.user]&&(per==='pre'||per==='off'))L.push({k:'mgr',t:'감독 선임',w:'개막 전까지 감독이 있어야 합니다',dd:per==='pre'&&G.cal&&G.cal.open>D?G.cal.open-1-D:null,go:{a:'goWork',v:'감독',l:'감독 후보'}});
  try{ if(per!=='season'&&per!=='post'&&foreignOpen()){ const n=foreignOf(G.user).length, nMax=fMaxYB(G.user)+1; if(n<nMax)L.push({k:'frn',t:`외국인 선수 ${nMax-n}자리 비어 있음`,w:`외국인 ${nMax}명(아시아쿼터 포함)을 채울 수 있습니다`,dd:per==='pre'&&G.cal&&G.cal.open>D?G.cal.open-D:null,go:{a:'go',v:'transfer:foreign',l:'외국인'}}); } }catch(e){}
  { const C=G.contract; if(C&&(C.tid??G.user)===G.user&&!C.done&&C.neg){ const n=Object.values(C.neg).filter(x=>x&&x.st==='open').length; if(n){ const dl=[KD(1,10),KD(1,20)].find(x=>x>D); L.push({k:'sal',t:`연봉 협상 남은 선수 ${n}명`,w:dl?`${dmd(dl)} ${dl===KD(1,10)?'연봉조정 신청':'연봉조정 결정'}`:'계약 화면에서 확정하세요',dd:dl?dl-D:null,go:{a:'go',v:'transfer:contract',l:'계약'}}); } } }
  if(G.draft&&!G.draft.done&&!autoOn('draft')&&!/드래프트|해외 단장실/.test(b))L.push({k:'draft',t:'신인 드래프트 진행 중',w:'우리 순번에 지명하세요',dd:0,go:{a:'goWork',v:'신인드래프트',l:'드래프트'}});
  try{ for(const m of (typeof ibDecideList==='function'?ibDecideList():[])){ if(seenMail.has(m.id)||L.length>=DEC_MAX+4)continue; let due=null; try{ due=ibDue(m); }catch(e){}
    L.push({k:'mail',t:m.subj,w:(m.from||'소식')+' · 답이 필요한 소식',dd:due!=null?due-D:null,go:{a:'openMail',v:m.id,l:'열기'}}); } }catch(e){}
  return L.map((x,i)=>({...x,i})).sort((a,b)=>(b.block?1:0)-(a.block?1:0)||(a.dd??999)-(b.dd??999)||a.i-b.i).slice(0,DEC_MAX); }
/* alerts beside the decisions (UI audit 12-10 item 4, clean home): injured players and our FA-to-be. Read only, no RNG. The inbox count stays on the side menu badge only (audit C4) */
function decAlerts(){ if(!G||G.unemp||G.gameOver||G.demoEnd||G.user==null)return []; const P=playersOf(G.user), L=[];
  const inj=P.filter(p=>p.injOut>0).sort((a,b)=>b.injOut-a.injOut);
  if(inj.length)L.push({k:'inj',l:'부상',t:inj.length===1?`${inj[0].name} ${inj[0].injOut}일`:`${inj.length}명 · ${inj[0].name} ${inj[0].injOut}일 외`,w:inj.slice(0,8).map(p=>`${p.name} ${p.injOut}일`).join(', '),go:{a:'go',v:'staff:med',l:'의료'}});
  try{ const per=period(); if(per==='season'||per==='pre'){ const fa=P.filter(p=>!p.foreign&&faLeft(p)<=1); if(fa.length)L.push({k:'fa',l:'FA',t:`올 시즌 뒤 FA 예정 ${fa.length}명`,w:fa.slice(0,8).map(p=>p.name).join(', '),go:{a:'go',v:'transfer:contract',l:'계약'}}); } }catch(e){}
  return L; }
function decStrip(){ let Q=[],AL=[]; try{ Q=decQueue(); }catch(e){ return ''; } try{ AL=decAlerts(); }catch(e){} if(!Q.length&&!AL.length)return '';
  const chip=x=>`<button class="hw-dec-i${x.block?' blk':x.dd!=null&&x.dd<=1?' soon':''}" data-a="${x.go.a}" data-v="${esc(String(x.go.v))}" title="${esc(x.t+(x.w?' · '+x.w:''))}">${x.dd!=null||x.block?`<em>${x.block?'막힘':decDday(x.dd)}</em>`:''}<b>${esc(x.t)}</b><span>${esc(x.go.l)} ›</span></button>`;
  const al=x=>`<button class="hw-dec-i al" data-a="${x.go.a}" data-v="${esc(String(x.go.v))}" title="${esc(x.w)}"><em>${x.l}</em><b>${esc(x.t)}</b><span>${esc(x.go.l)} ›</span></button>`;
  return `<section class="hw-dec" aria-label="${Q.length?'먼저 처리할 결정':'알림'}"><h2>${Q.length?`먼저 처리할 결정 <i>${Q.length}</i>`:'알림'}</h2><div class="hw-dec-l">${Q.map(chip).join('')}${AL.map(al).join('')}</div><span class="hw-dec-k" title="스페이스바: 다음 안 읽은 소식 열기(다 읽었으면 진행)">Space 다음 소식</span></section>`; }
