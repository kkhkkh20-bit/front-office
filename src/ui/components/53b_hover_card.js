/* Hover mini profile (owner 12-17). PC only: a mouse resting ~350 ms on any [data-a="player"] name opens a small card next to the pointer.
   One delegated document listener, no per-screen code, nothing is built until a hover. Display only: the same report as the player screen
   (leagueCurrentReport -> scoutShow ranges, potTierP stars, reportPitchProfile for pitches), so estimates, unseen values and 숨은 값 보기
   follow it exactly. No RNG, no writes to G. Click still opens the player screen; touch devices never build a card. */
const HC_KEY='fronttime-hover-card', HC_DELAY=350, HC_STAT={built:0};
let _hcCache={g:null,day:null,m:new Map()};
/* card QC 12-17: the choice made in this window wins over storage, so a blocked localStorage still keeps the checkbox and the listener in step */
let _hcPref=null;
function hcardPrefOn(){ if(_hcPref!=null)return _hcPref; try{ return localStorage.getItem(HC_KEY)!=='0'; }catch(e){ return true; } }
/* returns false when the choice could not be stored (kept for this window only) */
function hcardPrefSet(on){ _hcPref=!!on; try{ localStorage.setItem(HC_KEY,on?'1':'0'); return true; }catch(e){ return false; } }
function hcardDevice(){ try{ return typeof matchMedia==='function'&&matchMedia('(hover:hover) and (pointer:fine)').matches; }catch(e){ return false; } }
/* midpoint of a shown value ('62~70' or 66) on the display scale, for the bar length only */
function hcardMid(v){ if(typeof v==='number')return v; const m=/^(\d+)(?:~(\d+))?$/.exec(String(v??'')); return m?(m[2]?(+m[1]+ +m[2])/2:+m[1]):null; }
function hcardPct(v){ const n=hcardMid(v); if(n==null)return 0; const lo=dv20()?20:0, hi=dv20()?80:100; return Math.round(clamp((n-lo)/(hi-lo),0,1)*100); }
function hcardSeasons(p){
  const out=[], y0=G.year;
  for(const y of [y0,y0-1,y0-2]){
    /* card QC 12-17: a level counts when he appeared there (games), so 1G 0 outs in 1군 still shows the 1군 line (ERA '-') */
    const app=h=>!!h&&((h.g||0)>0||(p.isP?(h.outs||0)>0:(h.pa||0)>0));
    let h=null, lvl='1군'; try{ h=seasonTotal(p,y,'1군'); if(!app(h)){ h=seasonTotal(p,y,'퓨처스'); lvl='퓨처스'; } }catch(e){ h=null; }
    if(!app(h))continue;
    let war=null; try{ war=warOf(h,p); }catch(e){}
    const W=Number.isFinite(war)?war.toFixed(1):'-';
    let sv=null; if(lvl==='퓨처스'&&typeof histSvc==='function'){ const L=[].concat(seasonRows(p.hist||[],y,'퓨처스',false,null,false)||[]).map(x=>histSvc(p,x)); if(L.length&&L.every(x=>x&&!x.mix&&x.sv===L[0].sv))sv=L[0].sv; } /* cafe 12-18: a season played only for 상무 */
    if(p.isP){ let f=null; if(h.outs)try{ f=fipOf(h); }catch(e){}
      out.push({y,lvl,sv,c:[h.g||0,ipStr(h.outs||0),h.outs?((h.er||0)*27/h.outs).toFixed(2):'-',Number.isFinite(f)?f.toFixed(2):'-',h.so||0,h.bb||0,W]}); }
    else { const r=bRate(h); out.push({y,lvl,sv,c:[h.g||0,h.pa||0,h.ab?fmt3(r.avg):'-',h.pa?fmt3(r.obp):'-',h.ab?fmt3(r.slg):'-',h.hr||0,W]}); }
  }
  return out;
}
/* The data the card shows. Every rating comes from the report the player screen reads (playerProfileOverview / fmCard). */
function hcardData(p){
  const rp=leagueCurrentReport(p), S=scoutShow(p,rp), fc=S.fc, rg=v=>showRg(S.rg(v));
  const own=p.team===G.user&&!G.unemp, saved=scoutSaved(rp);
  const keys=p.isP?[['stf','구위'],['ctl','제구'],['sta','스태미나']]:[['con','컨택'],['pow','파워'],['eye','선구안'],['spd','스피드'],['def','수비'+(POSS[p.pos]?` (${POSS[p.pos]})`:'')]];
  const tools=[], shownTools=[];
  for(const [k,l] of keys){ const t=(rp.tools||[]).find(t=>t.k===k); if(!t){ tools.push({k,l,v:'?'}); continue; } const cur=scoutToolValue(p,rp,t); shownTools.push({...t,cur}); tools.push({k,l,v:rg(cur)}); }
  let pitches=[], velo='';
  if(p.isP&&shownTools.length){ try{ const shown={...rp,tools:shownTools}, pv=saved?reportPlayerView(p,shown):p, pf=reportPitchProfile(pv,shown);
    if(pf){ velo=pf.velo+'~'+pf.max+'km/h'; pitches=pf.pitches.filter(x=>x.active).sort((a,b)=>b.value-a.value).slice(0,4).map(x=>({n:x.name,v:rg(x.value),best:x===pf.best})); } }catch(e){} }
  const cur=fc&&fc.mid!=null?`${fc.lo}~${fc.hi}`:rp.cur==null?'?':rg(rp.cur);
  const curRaw=fc&&fc.raw!=null?fc.raw:rp.cur;
  const curLabel=saved?'당시 능력':fc||!rp.exact?'능력 추정':'현재 능력';
  const potT=rp.ofp!=null?potTierP(rp,p):null;
  const club=p.team!=null&&G.teams[p.team]?tshort(p.team):p.prospect?'드래프트 대상':p.fdPool?'창단 드래프트 후보':p.foreign?'외국인 후보':G.fa&&(G.fa.pool||[]).includes(p.id)?'FA':'무소속';
  let ct='';
  if(p.prospect)ct=`언론 순위 ${p.press||'-'}위`;
  else if(fc)ct=`요구 연봉 ${p.ask?Math.round(mvAdj(p.ask)/USD)+'만 달러':'-'} · 외국인 1년`;
  else { let t=''; try{ t=ctText(p); }catch(e){} ct=`${money(p.sal||0)}${t?' · '+t:''}`; }
  const chips=[];
  if(p.injOut>0)chips.push({c:'bad',t:`부상 ${p.injOut}일`});
  if(own&&p.mor!=null&&p.mor<45)chips.push({c:'warn',t:moodLabel(p.mor)});
  let traits=[], hiddenTraits=0; try{ const tv=traitVisibility(p,ME()); traits=tv.styles.slice(0,3).map(k=>PLAY_STYLE[k].l); hiddenTraits=tv.hidden||0; }catch(e){}
  return {id:p.id,name:p.name,isP:!!p.isP,own,club,pos:posLabel(p),age:p.age,body:bodyTxt(p),cur,curRaw,exact:!!rp.exact&&!fc,curLabel,
    pot:potT?potT.s:'미확인',potSt:potT?potT.st:null,tools,pitches,velo,ct,chips,traits,hiddenTraits,seasons:hcardSeasons(p)};
}
function hcardHtml(p,faceTok){
  const d=hcardData(p), E=typeof esc==='function'?esc:String;
  const ink=v=>typeof ratingTextInk==='function'?` style="color:${ratingTextInk(v)}"`:'';
  const stars=typeof potStars==='function'?potStars:null;
  const face=faceTok!=null?faceTok:typeof avImg==='function'?avImg(p):'', team=p.team!=null&&G.teams[p.team]&&typeof badge==='function'?badge(p.team,14)+' ':'';
  const no=p.team!=null&&typeof jno==='function'?`<span class="hc-no">${jno(p)}</span>`:'';
  const hnd=typeof handFull==='function'?handFull(p):typeof hand==='function'?hand(p):'';
  const curStars=d.curRaw!=null&&stars?stars(potStarN(d.curRaw)):'';
  const potHtml=d.potSt!=null&&stars?`<span title="${E(d.pot)}">${stars(d.potSt)}</span>`:E(d.pot);
  const bar=t=>`<div class="hc-bar"><span>${E(t.l)}</span><i aria-hidden="true"><b style="width:${hcardPct(t.v)}%${typeof ratingTextInk==='function'?';background:'+ratingTextInk(t.v):''}"></b></i><strong class="num"${ink(t.v)}>${E(t.v)}</strong></div>`;
  const pitches=d.isP&&d.pitches.length?`<div class="hc-pitch"><span class="hc-k">구종${d.velo?' · '+E(d.velo):''}</span>${d.pitches.map(x=>`<span class="hc-pt${x.best?' best':''}">${E(x.n)} <b class="num"${ink(x.v)}>${E(x.v)}</b></span>`).join('')}</div>`:'';
  const chips=[...d.chips.map(c=>`<span class="pill ${c.c}">${E(c.t)}</span>`),...d.traits.map(t=>`<span class="pill">${E(t)}</span>`),...(d.hiddenTraits&&typeof traitHiddenLabel==='function'?[`<span class="pill">${E(traitHiddenLabel(d.hiddenTraits))}</span>`]:[])].join('');
  const head=d.isP?['G','IP','ERA','FIP','K','BB','WAR']:['G','PA','AVG','OBP','SLG','HR','WAR'];
  const stats=d.seasons.length?`<table class="hc-st"><thead><tr><th></th>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${d.seasons.map(s=>`<tr><td>${s.y}${s.lvl==='퓨처스'?`<small>${s.sv?esc(s.sv):'2군'}</small>`:''}</td>${s.c.map(v=>`<td class="num">${E(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`:`<p class="hc-none">${p.prospect||p.fdPool||p.foreign&&p.team==null?'프로 기록 없음':'최근 기록 없음'}</p>`;
  return `<div class="hc-top">${face}<div class="hc-id"><b>${no}${E(d.name)}</b><span>${team}${E(d.club)} · ${E(d.pos)}</span><span>${d.age}세 · ${E(hnd)} · ${E(d.body)}</span></div></div>
<div class="hc-key"><div><span class="hc-l">${d.curLabel}</span><b class="num"${ink(d.cur)}>${E(d.cur)}</b>${curStars}</div><div><span class="hc-l">잠재력</span><b>${potHtml}</b></div></div>
<div class="hc-bars">${d.tools.map(bar).join('')}</div>${pitches}
<p class="hc-ct">${E(d.ct)}</p>${chips?`<div class="hc-chips">${chips}</div>`:''}${stats}`;
}
/* card QC 12-17: role, position, name and ratings change without a new day (투타 전향, 포지션 변경, 선수 편집), so they are part of the key */
function hcardSig(p){ let r=''; try{ r=JSON.stringify(p.r||{}); }catch(e){} return [p.isP?1:0,p.pos,p.role||'',p.name,p.team!=null&&typeof jno==='function'?jno(p):'',p.tw&&p.tw.m||'',p.cv&&p.cv.n||0,p.pot??'',r].join('~'); }
/* Cached per player per game day (and per report-relevant state), so re-hovering a long list costs nothing. The face is drawn fresh each time (a late portrait replaces the placeholder). */
function hcardCached(p){
  const day=G.year+':'+G.day; if(_hcCache.g!==G||_hcCache.day!==day)_hcCache={g:G,day,m:new Map()};
  let rv=false; try{ rv=!!scoutReport(p).reveal; }catch(e){}
  const k=[p.id,hcardSig(p),p.team,p.sal,p.injOut,p.mor,rv,dv20(),typeof ratingUsePrevious!=='undefined'?ratingUsePrevious:'',typeof moneyRealOn==='function'?moneyRealOn():''].join('|'); let h=_hcCache.m.get(k);
  if(h==null){ h=hcardHtml(p,'\u0001'); HC_STAT.built++; _hcCache.m.set(k,h); }
  return h.replace('\u0001',typeof avImg==='function'?avImg(p):'');
}
/* returns the card html, or null when this device/setting/target never shows one (touch, turned off, unknown id) */
function hcardFor(id){
  if(!hcardDevice()||!hcardPrefOn()||typeof G==='undefined'||!G||!G.players)return null;
  const p=G.players[id]; if(!p||p.persona)return null;
  return hcardCached(p);
}
/* setting (화면·표시): default on, device-local like the other display choices */
function hcardPrefCard(){ return `<section class="card hc-pref"><h2 class="sec">미니 프로필</h2><label class="chk"><input type="checkbox" data-hcard-pref${hcardPrefOn()?' checked':''}> 선수 이름에 마우스를 올리면 표시</label></section>`; }
if(typeof document!=='undefined'&&typeof window!=='undefined'){
  let tmr=0, src=null, px=0, py=0;
  const box=()=>{ let b=document.getElementById('hcard'); if(!b){ b=document.createElement('div'); b.id='hcard'; b.setAttribute('role','tooltip'); document.body.appendChild(b); } return b; };
  const hide=()=>{ clearTimeout(tmr); tmr=0; const b=document.getElementById('hcard'); const was=!!(b&&b.classList.contains('on')); if(b){ b.classList.remove('on'); b.innerHTML=''; } if(src)src.removeAttribute('aria-describedby'); src=null; return was; };
  /* any name link or name button (with or without a face); a table-row link only on the cell holding the name, a big card link only on the name text */
  const target=(t,byKey)=>{ const el=t&&t.closest&&t.closest('[data-a="player"][data-v]'); if(!el||el.closest('#hcard'))return null;
    if(typeof UI!=='undefined'&&String(UI.sheet)===el.dataset.v)return null;
    if(byKey)return el;
    const nm=typeof G!=='undefined'&&G&&G.players&&G.players[el.dataset.v]?G.players[el.dataset.v].name:''; if(!nm)return null;
    const has=n=>!!n&&el.contains(n)&&String(n.textContent||'').includes(nm);
    if(el.tagName==='TR')return has(t.closest('td,th'))?el:null;
    if(el.matches('.tcard,.pc')||el.getBoundingClientRect().height>72)return has(t.closest('b,strong,span,.pn,.nm,.pc-id,.tc-name'))?el:null;
    return el; };
  const place=(b,x,y,r)=>{ const W=innerWidth, H=innerHeight, w=b.offsetWidth, h=b.offsetHeight, g=14; let L, T;
    if(r){ L=r.left; T=r.bottom+6; if(T+h>H-8)T=r.top-h-6; }
    else { L=x+g; T=y+g; if(L+w>W-8)L=x-g-w; if(T+h>H-8)T=y-g-h; }
    b.style.left=Math.round(clamp(L,8,Math.max(8,W-w-8)))+'px'; b.style.top=Math.round(clamp(T,8,Math.max(8,H-h-8)))+'px'; };
  const show=byKey=>{ const el=src; if(!el||!el.isConnected)return; let h=null; try{ h=hcardFor(el.dataset.v); }catch(e){ h=null; } if(!h)return;
    const b=box(); b.innerHTML=h; b.classList.add('on'); el.setAttribute('aria-describedby','hcard'); place(b,px,py,byKey?el.getBoundingClientRect():null); };
  const arm=(el,x,y,byKey)=>{ hide(); src=el; px=x; py=y; tmr=setTimeout(()=>show(byKey),HC_DELAY); };
  document.addEventListener('pointerover',e=>{ if(e.pointerType!=='mouse'||!hcardDevice()||!hcardPrefOn())return; const el=target(e.target,false); if(el===src)return; if(el&&src&&!src.isConnected&&el.dataset.v===src.dataset.v){ src=el; return; } /* the list re-rendered under a still pointer (face images arriving): same player, keep the timer */ if(!el){ if(src)hide(); return; } arm(el,e.clientX,e.clientY,false); },{passive:true});
  document.addEventListener('pointermove',e=>{ if(src&&tmr&&e.pointerType==='mouse'){ px=e.clientX; py=e.clientY; } },{passive:true});
  document.addEventListener('pointerout',e=>{ if(!src)return; const n=e.relatedTarget; if(n&&n.nodeType&&src.contains(n))return; if(e.target===src||src.contains(e.target))hide(); },{passive:true});
  document.addEventListener('focusin',e=>{ if(!hcardDevice()||!hcardPrefOn())return; const el=target(e.target,true); if(!el||el!==e.target||!el.matches(':focus-visible'))return; arm(el,0,0,true); });
  document.addEventListener('focusout',e=>{ if(src&&e.target===src)hide(); });
  document.addEventListener('pointerdown',()=>{ if(src)hide(); },true);
  document.addEventListener('scroll',e=>{ const t=e.target; if(src&&(t===document||t===document.documentElement||t&&t.contains&&t.contains(src)))hide(); },{capture:true,passive:true});
  window.addEventListener('blur',()=>{ if(src)hide(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&src&&hide()){ e.preventDefault(); e.stopImmediatePropagation(); } },true);
  document.addEventListener('change',e=>{ if(!e.target.matches?.('input[data-hcard-pref]'))return; const on=!!e.target.checked; if(!on)hide(); if(!hcardPrefSet(on)&&typeof toast==='function')toast('미니 프로필 설정을 지금 열린 창에만 적용했습니다.'); });
}
