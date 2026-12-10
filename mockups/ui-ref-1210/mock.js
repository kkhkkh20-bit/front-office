// Scratch mockup transforms (never shipped). window.MK.* called from capture.cjs after the real screen renders.
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const T=()=>G.teams[G.user];
// position -> group
const GRP={'포수':'c','C':'c','1루':'if','2루':'if','3루':'if','유격':'if','1B':'if','2B':'if','3B':'if','SS':'if','좌익':'of','중견':'of','우익':'of','LF':'of','CF':'of','RF':'of','외야':'of','지명':'dh','DH':'dh','선발':'sp','SP':'sp','중계':'rp','마무리':'rp','셋업':'rp','불펜':'rp','RP':'rp','CL':'rp'};
function grpOf(t){if(GRP[t])return GRP[t];t=t.replace(/수$/,'');for(const k in GRP)if(t.startsWith(k))return GRP[k];return null;}
function chip(label,g){return `<span class="mk-pos ${g}">${label}</span>`;}
MK={};
MK.css=css=>{const s=document.createElement('style');s.id='mk-css';s.textContent=css;document.head.appendChild(s);};
MK.badge=t=>{const d=document.createElement('div');d.className='mk-badge';d.textContent=t;document.body.appendChild(d);};
// 1. strip
MK.strip=(sample)=>{const t=T(),rec=(G.sea&&G.sea.rec&&G.sea.rec[G.user])||{};
  const s=sample||{rk:3,w:rec.w||18,d:rec.d||1,l:rec.l||12,rd:23,stk:'3연승'};
  const hue=t.hue!=null?`hsl(${t.hue} 65% 42%)`:'#3d8bfd';
  const el=document.createElement('div');el.className='mk-strip';el.style.setProperty('--tc',hue);
  el.innerHTML=`<span class="bd">${(t.code||t.nick||'').slice(0,3)}</span><span class="rk">${s.rk}위</span><span class="sep"></span><span>${s.w}승 ${s.d}무 ${s.l}패</span><span class="sep xs-hide"></span><span class="xs-hide"><span class="mu">득실</span> <b class="${s.rd>=0?'pos':'neg'}">${s.rd>=0?'+':''}${s.rd}</b></span><span class="stk ${/승/.test(s.stk)?'w':'l'}">${s.stk}</span>`;
  const club=$('.fmtop .fm-club'),host=club&&club.parentElement;
  // place right after club name block
  const after=club&&club.nextElementSibling&&club.nextElementSibling.tagName!=='BUTTON'?club.nextElementSibling:club;
  if(innerWidth<=600){ const bar=$('.fmtop')||$('#app header.top'); const row=document.createElement('div');row.style.cssText='display:flex;justify-content:center;padding:4px 6px;background:var(--bg);border-bottom:1px solid var(--line)';row.appendChild(el);bar.after(row);}
  else after.after(el);
};
// 2. position chips in any table with a 포지션 header
MK.chips=()=>{let n=0;$$('#app table').forEach(tb=>{const hs=[...(tb.tHead?.rows[0]?.cells||[])];const i=hs.findIndex(h=>/^포지션$|^위치$|^수비$/.test(h.textContent.trim()));if(i<0)return;
  [...tb.tBodies].forEach(bd=>[...bd.rows].forEach(r=>{const c=r.cells[i];if(!c||c.colSpan>1)return;const txt=c.textContent.trim();const parts=txt.split(/\s+/);
    const main=parts[0].replace(/\(.*\)/,''),g=grpOf(main);if(!g)return;const rest=txt.slice(parts[0].length).trim();
    const sub=parts[0].match(/\((.*)\)/);
    c.innerHTML=chip(main.replace(/수$/,'')||main,g)+(sub?` <span class="muted small">(${sub[1]})</span>`:'')+(rest?` <span class="muted small">${rest}</span>`:'');n++;}));});$$('#app small.rname-pos').forEach(e=>{const t=e.textContent.trim(),m=t.match(/^([^(]+)(\(.*\))?/),g=grpOf(m[1]);if(g){e.outerHTML=' '+chip(m[1],g)+(m[2]?'<small class="muted">'+m[2]+'</small>':'');n++;}});return n;};
// 5. menu
const NAV=[['home','홈','home',[]],['inbox','소식함','inbox',[]],['roster','선수단','roster',['선수 명단','엔트리 관리','포지션 진단','전력 구성','출전 시간','선수단 계획','만족도','병역']],['gplan','경기 운영','roster:gplan',[]],
 ['acq','선수 영입','trade',['트레이드','FA·계약','신인 드래프트','외국인','웨이버·2차','스카우트']],['staff','스태프·육성','staff:coach',['감독·코치진','훈련·육성','의료','데이터 분석','스태프 시장']],
 ['cal','일정','cal',[]],['league','리그','league',['순위','일정·결과','기록·통계','리그 뉴스','협회','국가대표','올스타','역사']],['am','아마·해외','league:am',['고교·대학','해외 리그','해외 뉴스']],
 ['club','구단','club:owner',['구단주·목표','재정·스폰서','구단 정보','시설','팬·언론','프런트컵']]];
MK._ico=MK._ico||{};
MK.menu=(activeKey,subOn)=>{const side=$('.fmside');
  const icon=v=>{const b=side&&side.querySelector(`[data-v="${v}"]`);const h=b?.querySelector('svg')?.outerHTML;if(h)MK._ico[v]=h;return h||MK._ico[v]||'';};
  const ICV={home:'home',inbox:'inbox',roster:'roster',gplan:'roster:gplan',acq:'trade',staff:'staff:coach',cal:'cal',league:'league',am:'overseas',club:'club:owner'};
  const unread=(side&&side.querySelector('.cnt')?.textContent)||document.querySelector('.bnav i, .bnav .cnt')?.textContent||'';
  const html=NAV.map(([k,l,,subs],i)=>{const on=k===activeKey;return `${i===4||i===6||i===9?'<div class="gap"></div>':''}<button class="${on?'on':''}">${icon(ICV[k])}<span>${l}</span>${k==='inbox'&&unread?`<i class="cnt">${unread}</i>`:''}</button>${on&&subs.length?`<div class="subs">${subs.map(s=>`<span class="${s===subOn?'on':''}">${s}</span>`).join('')}</div>`:''}`;}).join('');
  if(innerWidth<=600){const d=document.createElement('div');d.className='mk-drawer';d.style.cssText='position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.55)';d.innerHTML=`<aside class="mk-side" style="position:absolute;left:0;top:0;bottom:0;width:260px;background:var(--panel);border-right:1px solid var(--line);overflow:auto">${html}</aside>`;document.body.appendChild(d);}
  else{side.innerHTML=`<div class="mk-side">${html}</div>`;}
};
// 3. ability bars: every plain number cell inside the 세부 능력 / 능력 card
const lv=n=>n>=65?'top':n>=50?'hi':n>=35?'mid':'lo';
MK.bars=()=>{const dp=$('.detail-page')||document;const heads=$$('h2,h3,.sec',dp).filter(h=>/세부 능력/.test(h.textContent));let n=0;
  heads.forEach(h=>{const card=h.closest('section,.card,.pf-card,div');let box=card;for(let i=0;i<3&&box&&!/평균 타구|컨택|구위|제구/.test(box.textContent);i++)box=box.parentElement;
    $$('*',box).filter(e=>!e.children.length&&/^\d{1,3}$/.test(e.textContent.trim())&&e.closest('h2,h3')==null).forEach(e=>{const v=+e.textContent.trim();if(v<1||v>100)return;
      const w=document.createElement('span');w.className='mk-ab '+lv(v);w.style.setProperty('--w',v+'%');w.innerHTML=`<i></i><b>${v}</b>`;w.style.gridTemplateColumns='1fr 26px';
      e.replaceWith(w);n++;});});return n;};
// 4a. inbox items as roomy cards (CSS on the real list)
MK.cards=()=>{const s=document.createElement('style');s.textContent=`
 .ibx-list{padding:6px 8px!important;background:transparent!important}
 .ibx-list .ibr{margin:0 0 8px!important;padding:12px 14px!important;border:1px solid var(--line)!important;border-left:3px solid var(--line2)!important;border-radius:8px!important;background:var(--panel)!important;gap:12px!important;min-height:64px}
 .ibx-list .ibr.unread{border-left-color:var(--acc)!important;background:color-mix(in srgb,var(--acc) 6%,var(--panel))!important}
 .ibx-list .ibr.need{border-left-color:#e0a32e!important}
 .ibx-list .ibr .av{width:40px!important;height:40px!important;border-radius:10px!important}
 .ibx-list .ibr .ibr-s{font-size:14px!important;line-height:20px!important;margin-top:3px}
 .ibx-list .ibr .ibr-top{font-size:12px!important;color:var(--muted)}
 .ibx-day{margin:6px 8px 4px!important;background:transparent!important}
 :is(.ibx-og,.ibx-q)+*{}
 .inbox-workspace .card,.inbox-workspace section{border-radius:10px}
 `;s.className='mk-extra';document.head.appendChild(s);
 // right-hand panels: list rows become spaced cards too
 $$('.inbox-workspace .card, .inbox-workspace section').forEach(c=>{c.style.padding='16px 18px';});return $$('.ibx-list .ibr').length;};
// 4b. profile header card on the player page
MK.header=()=>{const dp=$('.detail-page');if(!dp)return 0;const pidE=dp.dataset.selfPid,pl=G.players[pidE]||{};
  const txt=dp.textContent;const g=(re)=>{const m=txt.match(re);return m?m[1]:'-';};
  const face=$('.pf-name img.av',dp)?.outerHTML||'';
  const tc=getComputedStyle(dp).getPropertyValue('--pt2').trim()||'#3d8bfd';
  const no=g(/선호 (\d+)번/)!=='-'?g(/선호 (\d+)번/):(pl.no??'');
  const pos=($('.pf-name',dp)?.textContent||'').trim();
  const posMain=(document.querySelector('.sheet-head')?.previousElementSibling,(dp.querySelector('[class*=pf-] .small')||{}).textContent)||'';
  const tm=((($('.fmtop')?.textContent||'')+' '+txt).match(/(포수|1루|2루|3루|유격|좌익|중견|우익|지명|선발|중계|마무리|셋업)/)||[]);const pm=(tm[1]||'');const posChip=pm&&grpOf(pm)?chip(pm,grpOf(pm)):'';const tt=T();const club=((typeof tt.city==='string'?tt.city:(tt.city&&tt.city.name)||'')+' '+(tt.nick||'')).trim();
  const el=document.createElement('div');el.className='mk-ph';el.style.setProperty('--tc',tc);
  const sub=(txt.match(/(\d+)세 \(만 \d+세\) · ([^\n·]+)/)||[]);
  el.innerHTML=`<div class="face">${face}</div><div><h2><span class="no">${no}</span>${dp.dataset.selfName}${posChip}</h2>
   <div class="sub"><span><b>${club}</b></span><span>${sub[1]?sub[1]+'세':''}</span><span>${(sub[2]||'').trim()}</span><span>계약 <b>${g(/연봉 ([\d,.]+[억만]+)/)}</b></span><span>${g(/(\d시즌 뒤 FA)/)}</span></div></div>
   <div class="kpi"><div><small>현재</small><b>${g(/현재 능력[^\d]*(\d+)/)}</b></div><div><small>잠재 추정</small><b>${g(/추정 (\d+~\d+)/)}</b></div><div><small>OPS</small><b>${g(/OPS ([.\d]+)/)}</b></div><div><small>WAR</small><b>${g(/WAR ([-.\d]+)/)}</b></div></div>`;
  el.style.margin='0 0 10px';
  const nav=$('nav.detail-navigation',dp);nav.after(el);return 1;};
})();
