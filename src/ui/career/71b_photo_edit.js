/* ===== 사진 고치기·자르기(사용자 11-16: "사진 적용할 때 그 화면에서 크롭해서 적용", "사진 옆에서 수정") =====
 - 얼굴 사진 모서리의 연필 버튼(phPen)이 고르기 창을 연다: 갤러리 사진 · 자르기 다시 · 원래대로 · (비서) 템플릿 사진
 - 갤러리에서 고른 사진은 바로 저장하지 않고 자르기 단계를 거친다: 정사각형 틀, 끌어서 옮기기, 두 손가락·휠·막대로 확대, 둥근·네모 미리보기
 - 결과는 예전과 같은 384px WebP(못 만들면 JPEG, 71_gm_me.js IMG_OUT·imgEnc). 단장 사진(data-meimg)·새 단장 만들기(data-gpimg)도 같은 단계
 - '자르기 다시'용 원본은 긴 변 960px로 줄여 G.cimgO에 둔다. 한 장 350KB를 넘거나 4장이 넘으면(오래된 것부터) 두지 않는다 → 그때는 파일을 다시 고른다
 - 창은 #app·#sheet 밖(body 끝) 한 개만 쓴다: 화면을 다시 그려도 사라지지 않고, 고르기 → 자르기는 같은 창의 내용만 바꾼다(창이 겹쳐 쌓이지 않음). Esc로 닫는다
 - 사진 읽기는 비동기다. 창을 열고·닫고·새 파일을 고를 때마다 PH.sid(편집 차례 번호)를 올리고, 읽기가 끝났을 때 번호가 바뀌었으면 결과를 버린다
   (제보 11-17: 다 읽기 전에 닫으면 읽기가 끝난 뒤 자르기 창이 다시 떴다)
 - 키보드: '갤러리에서 고르기'는 진짜 버튼(phPick → 숨은 파일 입력칸 click). Tab은 창 안의 보이는·누를 수 있는 것만 돈다. 닫으면 연 버튼(연필)으로 초점을 돌린다 */
const PH={k:null,mode:null,c:null,back:null,backSel:null,sid:0};
const PH_KEEP=960, PH_KEEP_MAX=350000, PH_KEEP_N=4;
const PH_PEN='<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M11.3 1.9a1.6 1.6 0 0 1 2.3 0l.5.5a1.6 1.6 0 0 1 0 2.3L5.4 13.4 1.8 14.2l.8-3.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.8 3.4l2.8 2.8" stroke="currentColor" stroke-width="1.6"/></svg>';
function phPen(k){ if(!k||!G)return ''; return `<button type="button" class="ph-pen" data-a="phMenu" data-v="${esc(k)}" title="사진 바꾸기" aria-label="사진 바꾸기">${PH_PEN}</button>`; }
/* 얼굴 사진과 연필 버튼을 한 덩어리로(버튼이 사진 오른쪽 아래 모서리에 붙는다) */
function phWrap(av,k){ const b=phPen(k); return b?`<span class="ph-w">${av}${b}</span>`:av; }
function phEl(){ let d=document.getElementById('phdlg'); if(!d){ d=document.createElement('div'); d.id='phdlg'; d.className='ph-scrim'; d.addEventListener('click',e=>{ if(e.target===d)phClose(); }); document.body.appendChild(d); const b=document.activeElement; PH.back=b&&b!==document.body?b:null; PH.backSel=b&&b.dataset&&b.dataset.a?{a:b.dataset.a,v:b.dataset.v||''}:null; } return d; }
function phClose(){ const d=document.getElementById('phdlg'); if(d)d.remove(); clearTimeout(PH.t); PH.sid++; PH.k=null; PH.mode=null; PH.c=null; PH.lastEl=null; const b=PH.back, q=PH.backSel; PH.back=PH.backSel=null; phBackFocus(b,q); if(q)for(const ms of [0,150,400])setTimeout(()=>{ if(!document.getElementById('phdlg'))phBackFocus(b,q,true); },ms); /* 적용·템플릿 고르기 뒤 render()로 연 버튼이 새로 그려져 초점이 body로 빠지면 같은 버튼을 찾아 돌아간다(다른 곳에 초점이 있으면 그대로) */ }
function phBackFocus(b,q,only){ try{ const a=document.activeElement; if(only&&a&&a!==document.body&&a.isConnected)return; let t=b&&b.isConnected?b:null; if(!t&&q)t=[...document.querySelectorAll('[data-a]')].find(x=>x.dataset.a===q.a&&(x.dataset.v||'')===q.v&&x.offsetParent!==null); if(t)t.focus({preventScroll:true}); }catch(e){} }
/* 지금 화면에 보이는 그 사람 사진(연필 버튼 옆 사진) */
function phCurSrc(k){ const b=[...document.querySelectorAll('#app .ph-pen,#sheet .ph-pen')].find(x=>x.dataset.v===k), im=b&&b.parentElement&&b.parentElement.querySelector('img'); return (G.cimg&&G.cimg[k])||(im&&im.getAttribute('src'))||''; }
function phMenuHtml(k){ const cur=phCurSrc(k), own=!!(G.cimg?.[k]||patchImage(k)), orig=!!(G.cimgO&&G.cimgO[k]&&own), tpl=phTplHtml(k);
  return `<div class="ph-box" tabindex="-1" role="dialog" aria-modal="true" aria-label="사진 바꾸기"><div class="ph-head"><b>사진 바꾸기</b><button type="button" class="x" data-a="phClose" aria-label="닫기">×</button></div>
    <div class="ph-cur">${cur?`<img class="av big" src="${cur}" alt="">`:'<span class="av big ini">?</span>'}<p class="small muted">${own?'갤러리에서 넣은 사진입니다.':'기본 사진입니다.'} 고른 사진은 이 기기 저장에만 넣습니다.</p></div>
    <div class="ph-acts"><button type="button" class="btn primary" data-a="phPick">갤러리에서 고르기</button><input type="file" accept="image/*" data-cimg="${esc(k)}" hidden tabindex="-1" aria-hidden="true">${orig?`<button type="button" class="btn" data-a="phRecrop" data-v="${esc(k)}">자르기 다시</button>`:''}${own?`<button type="button" class="btn" data-a="cimgDel" data-v="${esc(k)}">원래대로</button>`:''}</div>
    ${tpl?`<div class="ph-tpl">${tpl}</div>`:''}</div>`; }
/* 템플릿 칸: 비서(secPickHtml, 77_assets_ui.js) 또는 선수(p:id) 템플릿 얼굴(cosmPhTpl, 72_cosmetic.js) */
function phTplHtml(k){ return (typeof secPickHtml==='function'?secPickHtml(k).replace('<details class="pe-sec sec-pick">','<details class="pe-sec sec-pick" open>'):'')||(typeof cosmPhTpl==='function'?cosmPhTpl(k):''); }
function phMenu(k){ if(!k||!G)return; const d=phEl(); PH.sid++; PH.k=k; PH.mode='menu'; PH.c=null; d.innerHTML=phMenuHtml(k); phFocus(d); phTplWait(); }
/* 템플릿 사진을 받는 중이면 잠시 뒤 템플릿 칸만 다시 그린다(파일 고르기 입력칸은 그대로 둔다) */
function phTplWait(n){ clearTimeout(PH.t); const d=document.getElementById('phdlg'); if(!d||PH.mode!=='menu')return; const w=d.querySelector('.ph-tpl .av.ini'); if(!w||(n||0)>8)return; PH.t=setTimeout(()=>{ const box=d.querySelector('.ph-tpl'); if(box&&PH.mode==='menu'){ const f=phFocusKey(d), h=phTplHtml(PH.k); if(h){ box.innerHTML=h; phFocusBack(d,f); } } /* 예전에는 비서 칸만 다시 만들어 선수 템플릿 얼굴 칸이 0.6초 뒤 비었다 */ phTplWait((n||0)+1); },600); }
/* 사진을 바꾼 뒤(원래대로·템플릿) 창 안의 현재 사진과 버튼을 새로 */
function phRefresh(){ if(PH.mode!=='menu'||!PH.k)return; const d=document.getElementById('phdlg'); if(d){ const f=phFocusKey(d); d.innerHTML=phMenuHtml(PH.k); phFocusBack(d,f)||phFocus(d); phTplWait(); } }
/* 창 안을 다시 그려도 누르던 버튼(같은 data-a·data-v)에 초점을 남긴다 */
function phFocusKey(d){ const a=document.activeElement; if(!a||a===d||!d.contains(a))return null; return a.dataset&&a.dataset.a?{a:a.dataset.a,v:a.dataset.v||''}:{i:phTabbable(d).indexOf(a)}; }
function phFocusBack(d,f){ if(!f)return false; const F=phTabbable(d), t=f.a?F.find(x=>x.dataset.a===f.a&&(x.dataset.v||'')===f.v):F[Math.min(f.i,F.length-1)]; if(!t)return false; try{ t.focus({preventScroll:true}); }catch(e){} return true; }
/* Tab이 돌 수 있는 것: 창 안에서 보이고, 꺼지지 않았고, 실제로 초점을 받는 것만(숨은 파일 입력칸·label 제외) */
function phTabbable(d){ return [...d.querySelectorAll('button,input,select,textarea,a[href],summary,[tabindex]')].filter(x=>!x.disabled&&!x.hidden&&x.tabIndex>=0&&!(x.type==='file')&&x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden'&&!x.closest('[hidden],details:not([open]) > :not(summary)')); }
function phFocus(d){ setTimeout(()=>{ if(!d.isConnected)return; const F=phTabbable(d), f=F.find(x=>x.matches('.ph-acts .btn,.phc-acts .primary'))||F[0]; try{ (f||d.querySelector('.ph-box')||d).focus({preventScroll:true}); }catch(e){} },0); }
Object.assign(A,{ phMenu(v){ phMenu(String(v)); }, phClose(){ phClose(); },
  phPick(v,el){ const d=document.getElementById('phdlg'), i=d&&d.querySelector('.ph-acts input[type=file]'); if(i)i.click(); }, /* 키보드(Enter·Space)·터치 모두 이 버튼으로 파일 고르기를 연다 */
  phRecrop(v){ const k=String(v), u=G.cimgO&&G.cimgO[k]; if(!u){ toast('원본이 남아 있지 않습니다. 사진을 다시 골라 주세요.'); return; } phCrop(u,{k,keep:false}); },
  phCropNo(){ if(PH.c&&PH.c.to&&PH.c.to.k&&PH.c.fromMenu)phMenu(PH.c.to.k); else phClose(); },
  phCropOk(){ phApply(); } });
/* Esc는 이 창만 닫는다. 창이 떠 있는 동안 다른 단축키(스페이스 진행 등)는 뒤 화면으로 보내지 않는다. Tab은 창 안에서만 돈다 */
if(typeof window!=='undefined')window.addEventListener('keydown',e=>{ const d=document.getElementById('phdlg'); if(!d)return; e.stopImmediatePropagation();
  if(e.key==='Escape'){ e.preventDefault(); if(PH.mode==='crop')A.phCropNo(); else phClose(); return; }
  if(e.key==='Tab'){ e.preventDefault(); const F=phTabbable(d); if(!F.length)return; const i=F.indexOf(document.activeElement), n=F.length, j=i<0?(e.shiftKey?n-1:0):(i+(e.shiftKey?-1:1)+n)%n; try{ F[j].focus({preventScroll:true}); }catch(err){} return; } /* 다음 칸은 직접 고른다: 브라우저 기본 Tab은 창 밖(뒤 화면·body)으로 나갔다 */
  if(PH.mode==='crop'&&e.target&&e.target.closest&&e.target.closest('.phc-stage')){ const c=PH.c; if(!c)return; const st=12; if(/^Arrow/.test(e.key)||'+=-'.includes(e.key))lgcManual(); if(/^Arrow/.test(e.key)){ e.preventDefault(); c.x+=e.key==='ArrowLeft'?st:e.key==='ArrowRight'?-st:0; c.y+=e.key==='ArrowUp'?st:e.key==='ArrowDown'?-st:0; phClamp(); phDraw(); } else if(e.key==='+'||e.key==='='||e.key==='-'){ e.preventDefault(); phZoomAt(c.s*(e.key==='-'?1/1.1:1.1),c.V/2,c.V/2); } }
  if(!d.contains(e.target))e.preventDefault(); },true);
/* 마우스 등으로 초점이 창 밖(뒤 화면)으로 가면 창 안으로 되돌린다 */
if(typeof document!=='undefined')document.addEventListener('focusin',e=>{ const d=document.getElementById('phdlg'); if(!d)return; if(d.contains(e.target)){ PH.lastEl=e.target; return; } const L=PH.lastEl, F=phTabbable(d); try{ (L&&L.isConnected&&d.contains(L)?L:F[0]||d).focus({preventScroll:true}); }catch(err){} }); /* 뒤 화면을 다시 그리며(render) 초점을 가져가도 창 안 마지막 자리로 */
const phBadType=f=>!/^image\//.test(f.type)&&!/\.(jpe?g|jfif|png|webp|gif|bmp|avif|heic|heif)$/i.test(f.name||''); /* PC에서 종류를 비워 넘기는 파일도 확장자로 받는다(카페 11-14) */
const phReadErr=f=>toast(f&&/\.(heic|heif)$/i.test(f.name||'')?'이 브라우저는 HEIC 사진을 읽지 못합니다. JPG나 PNG로 바꿔 넣어 주세요.':'사진을 읽지 못했습니다. JPG나 PNG로 다시 넣어 주세요.');
/* 자르기 단계 열기. src: File 또는 data URL. to: {k}(인물·선수 사진) | {me:1}(단장 프로필) | {gp:1}(새 단장 만들기) */
function phCrop(src,to){ const isF=typeof src!=='string', url=isF?URL.createObjectURL(src):src, im=new Image(), fromMenu=PH.mode==='menu', sid=++PH.sid, wasOpen=!!document.getElementById('phdlg');
  const gone=()=>PH.sid!==sid||wasOpen&&!document.getElementById('phdlg')||(to.active&&!to.active()); /* 읽는 사이 창을 닫았거나 다른 사진·창으로 넘어감 → 버린다 */
  im.onload=()=>{ if(gone()){ if(isF)URL.revokeObjectURL(url); return; } try{
      // ViewBox-only SVGs can report a 150px fallback. Render the vector at
      // working resolution so the raster no-upscaling limit does not blur it.
      const vector=to.logo&&isF&&(src.type==='image/svg+xml'||!src.type&&/\.svg$/i.test(src.name||''));
      const svg0=to.logo&&(vector||!im.naturalWidth), iw=im.naturalWidth||(svg0?512:0), ih=im.naturalHeight||(svg0?512:0);
      if(!iw||!ih)throw Error('size');
      const L=to.logo?LOGO_WORK:1600, r=vector?L/Math.max(iw,ih):Math.min(1,L/Math.max(iw,ih));
      const w=Math.max(1,Math.round(iw*r)), h=Math.max(1,Math.round(ih*r)), W0=vector?w:iw,H0=vector?h:ih;
      const wc=document.createElement('canvas'); wc.width=w; wc.height=h; { const g=wc.getContext('2d',{willReadFrequently:!!to.logo}); g.imageSmoothingQuality='high'; if(svg0)g.drawImage(im,0,0,w,h); else { const d=imgDown(im,0,0,W0,H0,Math.max(w,h)); g.drawImage(d.src,d.x,d.y,d.w,d.h,0,0,w,h); } }
      let keep=null; if(to.k&&to.keep!==false){ try{ const kr=Math.min(1,PH_KEEP/Math.max(W0,H0)), kc=document.createElement('canvas'); kc.width=Math.max(1,Math.round(W0*kr)); kc.height=Math.max(1,Math.round(H0*kr)); const d=imgDown(im,0,0,W0,H0,Math.max(kc.width,kc.height)), g=kc.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(d.src,d.x,d.y,d.w,d.h,0,0,kc.width,kc.height); let u=''; try{ u=kc.toDataURL('image/webp',.82); }catch(e){} if(!/^data:image\/webp/.test(u))u=kc.toDataURL('image/jpeg',.82); if(u.length<=PH_KEEP_MAX)keep=u; }catch(e){} }
      phCropOpen({im,wc,w,h,W0,H0,to,keep,fromMenu}); }catch(err){ phReadErr(isF?src:null); } if(isF)URL.revokeObjectURL(url); };
  im.onerror=()=>{ if(isF)URL.revokeObjectURL(url); if(!gone())phReadErr(isF?src:null); }; try{ im.src=url; }catch(err){ im.onerror(); } }
function phCropOpen(o){ const d=phEl(), lg=o.to.logo; PH.mode='crop'; if(o.to.k)PH.k=o.to.k;
  const stage=`<div class="phc-stage${lg?' lgc-stage':''}" tabindex="0" aria-label="자를 자리. 화살표로 옮기고 +, -로 크기를 바꿉니다"><canvas></canvas>${lg?'':'<span class="phc-ring" aria-hidden="true"></span>'}</div>
    <label class="phc-zoom"><span aria-hidden="true">−</span><input type="range" min="0" max="1000" step="1" aria-label="확대"><span aria-hidden="true">＋</span></label>`;
  d.innerHTML=lg?`<div class="ph-box ph-crop ph-logo" tabindex="-1" role="dialog" aria-modal="true" aria-label="로고 자르기"><div class="ph-head"><b>${esc(lg.title||'로고 자르기')}</b><button type="button" class="x" data-a="phCropNo" aria-label="취소">×</button></div>
    <p class="lgc-note">로고를 끌어서 옮기고, 두 손가락·마우스 휠·아래 막대로 크기를 바꿉니다. 네모 칸 전체가 256px 로고(목록용 64px 함께)로 저장됩니다.</p>
    <div class="lgc-body"><div class="lgc-l">${stage}</div>${lgcSide(o)}</div>
    <div class="phc-acts"><button type="button" class="btn" data-a="phCropNo">취소</button><button type="button" class="btn primary" data-a="phCropOk">적용</button></div></div>`
  :`<div class="ph-box ph-crop" tabindex="-1" role="dialog" aria-modal="true" aria-label="사진 자르기"><div class="ph-head"><b>사진 자르기</b><button type="button" class="x" data-a="phCropNo" aria-label="취소">×</button></div>
    <p class="small muted">사진을 끌어서 옮기고, 두 손가락·마우스 휠·아래 막대로 크기를 바꿉니다.</p>
    ${stage}
    <div class="phc-prev"><span><canvas class="phc-r" width="112" height="112"></canvas>둥근 자리</span><span><canvas class="phc-s" width="144" height="144"></canvas>네모 자리</span></div>
    <div class="phc-acts"><button type="button" class="btn" data-a="phCropNo">취소</button><button type="button" class="btn primary" data-a="phCropOk">적용</button></div></div>`;
  const st=d.querySelector('.phc-stage'), V=Math.round(st.getBoundingClientRect().width)||300, c=PH.c={...o,V,s:1,x:0,y:0,min:V/Math.max(o.w,o.h),cov:V/Math.min(o.w,o.h),P:new Map()};
  c.max=Math.max(c.cov*4,c.min*4); c.s=c.cov; c.x=(V-o.w*c.s)/2; c.y=o.h>o.w?-(o.h*c.s-V)*.3:(V-o.h*c.s)/2; /* 세로 사진은 얼굴이 있는 위쪽을 조금 더(예전 자동 자르기와 같게) */
  if(lg){ c.s=c.min; c.min*=.5; c.x=(V-o.w*c.s)/2; c.y=(V-o.h*c.s)/2; lgcInit(c,d); } /* logo: whole image visible (contain) first; may shrink below it to leave a margin */ phClamp();
  const cv=st.querySelector('canvas'), dpr=Math.min(3,window.devicePixelRatio||1); cv.width=cv.height=Math.round(V*dpr); c.dpr=dpr; c.cv=cv; c.rg=d.querySelector('.phc-zoom input'); phSync(); phDraw();
  c.rg.addEventListener('input',()=>{ lgcManual(); const t=+c.rg.value/1000; phZoomAt(c.min*Math.pow(c.max/c.min,t),V/2,V/2,true); });
  const pt=e=>{ const b=st.getBoundingClientRect(); return {x:(e.clientX-b.left)*V/b.width,y:(e.clientY-b.top)*V/b.height}; };
  st.addEventListener('pointerdown',e=>{ e.preventDefault(); try{ st.setPointerCapture(e.pointerId); }catch(err){} c.P.set(e.pointerId,pt(e)); st.focus({preventScroll:true}); });
  st.addEventListener('pointermove',e=>{ if(!c.P.has(e.pointerId))return; e.preventDefault(); const q=pt(e), P=c.P;
    lgcManual(); if(P.size===1){ const o0=P.get(e.pointerId); c.x+=q.x-o0.x; c.y+=q.y-o0.y; P.set(e.pointerId,q); phClamp(); phDraw(); return; }
    const ids=[...P.keys()].slice(0,2); if(!ids.includes(e.pointerId))return; const a=P.get(ids[0]), b=P.get(ids[1]), d0=Math.hypot(a.x-b.x,a.y-b.y), m0={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    P.set(e.pointerId,q); const a1=P.get(ids[0]), b1=P.get(ids[1]), d1=Math.hypot(a1.x-b1.x,a1.y-b1.y), m1={x:(a1.x+b1.x)/2,y:(a1.y+b1.y)/2};
    c.x+=m1.x-m0.x; c.y+=m1.y-m0.y; if(d0>4)phZoomAt(c.s*d1/d0,m1.x,m1.y); else { phClamp(); phDraw(); } });
  const up=e=>{ c.P.delete(e.pointerId); }; st.addEventListener('pointerup',up); st.addEventListener('pointercancel',up); st.addEventListener('lostpointercapture',up);
  st.addEventListener('wheel',e=>{ e.preventDefault(); lgcManual(); const q=pt(e); phZoomAt(c.s*Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.0018),q.x,q.y); },{passive:false});
  phFocus(d); }
/* 사진이 틀을 늘 덮게(틀보다 작게 줄이면 가운데에 두고 남는 자리는 어두운 배경) */
function phClamp(){ const c=PH.c; if(!c)return; const w=c.w*c.s, h=c.h*c.s, V=c.V; if(c.lg){ c.x=Math.min(V*.75,Math.max(V*.25-w,c.x)); c.y=Math.min(V*.75,Math.max(V*.25-h,c.y)); return; } c.x=w>=V?Math.min(0,Math.max(V-w,c.x)):(V-w)/2; c.y=h>=V?Math.min(0,Math.max(V-h,c.y)):(V-h)/2; }
function phZoomAt(ns,px,py,fromRange){ const c=PH.c; if(!c)return; ns=Math.min(c.max,Math.max(c.min,ns)); c.x=px-(px-c.x)*ns/c.s; c.y=py-(py-c.y)*ns/c.s; c.s=ns; phClamp(); if(!fromRange)phSync(); phDraw(); }
function phSync(){ const c=PH.c; if(c&&c.rg)c.rg.value=String(Math.round(1000*Math.log(c.s/c.min)/Math.log(c.max/c.min))); }
function phPaint(cv,src){ const g=cv.getContext('2d'), c=PH.c, S=cv.width, k=S/c.V; g.imageSmoothingQuality='high'; if(c.lg){ g.clearRect(0,0,S,S); if(!c.lg.alpha){ g.fillStyle='#ffffff'; g.fillRect(0,0,S,S); } src=c.pc; } else { g.fillStyle='#0d1217'; g.fillRect(0,0,S,S); } g.drawImage(src,c.x*k,c.y*k,c.w*c.s*k,c.h*c.s*k); }
function phDraw(){ const c=PH.c; if(!c||c.raf)return; c.raf=requestAnimationFrame(()=>{ c.raf=0; if(PH.c!==c)return; phPaint(c.cv,c.wc); const d=document.getElementById('phdlg'); if(!d)return; if(c.lg){ lgcPreview(d); return; } for(const q of d.querySelectorAll('.phc-prev canvas'))phPaint(q,c.wc); }); }
/* 적용: 원본(작업본 말고)에서 같은 자리를 384px로. 크게 줄일 때는 반씩 줄인다(imgDown) */
function phApply(){ const c=PH.c; if(!c)return; if(c.lg){ lgcApply(); return; } try{ const O=c.to.portrait?160:IMG_OUT, out=document.createElement('canvas'); out.width=out.height=O; const g=out.getContext('2d'); g.imageSmoothingQuality='high'; if(!c.to.portrait){ g.fillStyle='#0d1217'; g.fillRect(0,0,O,O); }
    const k=O/c.V, dw=c.w*c.s*k, dh=c.h*c.s*k, d=imgDown(c.im,0,0,c.W0,c.H0,Math.max(dw,dh)); g.drawImage(d.src,d.x,d.y,d.w,d.h,c.x*k,c.y*k,dw,dh); const to=c.to;
    // Pregame portraits use the existing cropper without ever writing a save.
    if(to.portrait){
      const src=logoEncode(out,.82,PATCH_IMAGE_MAX);
      if(!src){ toast('사진 용량을 줄이지 못했습니다. 더 작은 사진을 골라 주세요.'); return; }
      phClose(); if(!to.active||to.active())to.portrait(src); return;
    }
    const u=imgEnc(out);
    if(to.k){ patchImageSet(to.k,null); (G.cimg=G.cimg||{})[to.k]=u; if(c.keep){ const M=G.cimgO=G.cimgO||{}; delete M[to.k]; M[to.k]=c.keep; const ks=Object.keys(M); for(const x of ks.slice(0,Math.max(0,ks.length-PH_KEEP_N)))delete M[x]; } else if(to.keep!==false&&G.cimgO)delete G.cimgO[to.k]; save(); }
    else if(to.me){ if(G&&G.gmP){ G.gmP.img=u; save(); } } else if(to.gp){ const gp=gpSync(); gp.img=u; }
    phClose(); render(); try{ renderSheet(); }catch(err){} if(!to.gp)toast('사진을 바꿨습니다.'); }catch(err){ phClose(); toast('사진을 읽지 못했습니다.'); } }
/* 파일을 고르면 자르기로: 소식함·인물·선수 사진(data-cimg), 단장 프로필(data-meimg), 새 단장 만들기(data-gpimg) */
document.addEventListener('change',e=>{ const el=e.target; if(!el||!el.matches||!el.matches('[data-cimg],[data-meimg],[data-gpimg]')||!el.files||!el.files[0]||!G&&!el.hasAttribute('data-gpimg'))return; const f=el.files[0];
  const to=el.hasAttribute('data-cimg')?{k:el.dataset.cimg}:el.hasAttribute('data-meimg')?{me:1}:{gp:1}; try{ el.value=''; }catch(err){} /* 같은 파일을 다시 골라도 바뀌게 */
  if(phBadType(f)){ toast('사진 파일만 넣을 수 있습니다.'); return; } phCrop(f,to); });

/* ===== 구단 로고 자르기(12-12): 사진과 같은 창·끌기·두 손가락 확대를 쓰고, 로고 손질(투명 유지·여백 맞춤·단색 배경 지우기)과 실제 크기 미리보기를 더한다
 - logoCrop(file,{title,pair,done}): 설정 로고 편집(lgImgFile), 에디터 구단·리그 로고(data-patch-image), 로스터 에디터 구단 로고(data-rse-img)가 함께 쓴다
 - 결과는 logo-hd 형식 그대로: 256px WebP(투명 유지, 못 만들면 PNG; JPEG로 바꾸지 않는다) + 목록용 64px. 원본은 남기지 않는다(G.cimgO는 인물 사진용)
 - 작업본은 긴 변 1024px. 픽셀 처리는 아래 순수 함수(logoBg·logoClearBg·logoBox·logoFit·logoEncode)로 하고 규칙 점검이 직접 부른다 */
const LOGO_WORK=1024, LOGO_MARGIN=.06, LOGO_TOL=32;
function logoCrop(file,o){ if(!file)return; if(file.size>PATCH_IMAGE_INPUT_MAX){ toast('이미지 원본은 20MB까지 올릴 수 있습니다.'); return; }
  if(file.type?!/^image\/(png|webp|jpeg|gif|svg\+xml)$/.test(file.type):phBadType(file)){ toast('그림은 PNG·JPG·WebP·GIF·SVG로 올려 주세요.'); return; } phCrop(file,{logo:o||{}}); }
/* 네 모서리 색: 3곳 이상 투명이면 투명 배경, 3곳 이상 비슷한 불투명 색이면 그 색(평균), 아니면 null */
function logoBg(px,w,h){ const at=(x,y)=>{ const i=(y*w+x)*4; return [px[i],px[i+1],px[i+2],px[i+3]]; }, C=[at(0,0),at(w-1,0),at(0,h-1),at(w-1,h-1)];
  if(C.filter(p=>p[3]<16).length>=3)return {r:0,g:0,b:0,a:0};
  const near=(p,q)=>p[3]>=240&&q[3]>=240&&Math.max(Math.abs(p[0]-q[0]),Math.abs(p[1]-q[1]),Math.abs(p[2]-q[2]))<=24;
  for(const p of C){ const m=C.filter(q=>near(p,q)); if(m.length>=3){ const s=i=>Math.round(m.reduce((a,q)=>a+q[i],0)/m.length); return {r:s(0),g:s(1),b:s(2),a:255}; } }
  return null; }
/* 단색 배경 지우기: 가장자리에서 이어진, 배경색과 tol 안쪽인 곳만 투명(가운데 같은 색 글자는 남는다). tol~1.6tol은 반투명으로 가장자리를 부드럽게 */
function logoClearBg(px,w,h,bg,tol){ if(!bg||!bg.a)return 0; const n=w*h, seen=new Uint8Array(n), st=[], soft=tol*1.6; let k=0;
  const dif=i=>{ const j=i*4; return px[j+3]<16?0:Math.max(Math.abs(px[j]-bg.r),Math.abs(px[j+1]-bg.g),Math.abs(px[j+2]-bg.b)); };
  const push=i=>{ if(!seen[i]){ seen[i]=1; st.push(i); } };
  for(let x=0;x<w;x++){ push(x); push((h-1)*w+x); } for(let y=0;y<h;y++){ push(y*w); push(y*w+w-1); }
  while(st.length){ const i=st.pop(), e=dif(i); if(e>tol){ if(e<soft){ const j=i*4+3; px[j]=Math.round(px[j]*(e-tol)/(soft-tol)); } continue; }
    px[i*4+3]=0; k++; const x=i%w; if(x>0)push(i-1); if(x<w-1)push(i+1); if(i>=w)push(i-w); if(i<n-w)push(i+w); }
  return k; }
/* 내용이 있는 네모: 투명(알파<24)이거나 불투명 배경색과 tol 안쪽인 곳은 빈 테두리로 본다 */
function logoBox(px,w,h,bg,tol){ let x0=w,y0=h,x1=-1,y1=-1; const op=bg&&bg.a;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){ const j=(y*w+x)*4; if(px[j+3]<24)continue; if(op&&Math.max(Math.abs(px[j]-bg.r),Math.abs(px[j+1]-bg.g),Math.abs(px[j+2]-bg.b))<=tol)continue;
    if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
  return x1<0?null:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1}; }
/* 내용 네모를 V 칸 가운데에, 긴 변 양쪽에 m(비율) 여백을 두고 맞춘다 → {s 배율, x, y 그림 왼쪽 위} */
function logoFit(b,V,m){ const s=V*(1-2*m)/Math.max(b.w,b.h); return {s,x:V/2-(b.x+b.w/2)*s,y:V/2-(b.y+b.h/2)*s}; }
/* 저장 인코딩: WebP(투명 유지) → 못 만들면 PNG. JPEG는 쓰지 않는다. 한도를 넘으면 WebP 품질을 낮춰 한 번 더, 그래도 넘으면 '' */
function logoEncode(cv,q,max){ for(const k of [q,.68]){ let u=''; try{ u=cv.toDataURL('image/webp',k); }catch(e){} if(!/^data:image\/webp/.test(u))u=cv.toDataURL('image/png'); if(u.length<=max)return u; } return ''; }
/* Logo parts (cafe 12-18): a wordmark or symbol keeps only its drawn area (transparent or plain corner background around it, 3% margin),
   so a wide wordmark fills the chest band instead of floating in a square. Long side up to 256, same encoder and 64KB limit as logos.
   Resolves to the input when there is nothing to cut or the image cannot be read. */
function logoPartTrim(src){ return new Promise(res=>{ if(typeof document==='undefined'||!/^data:image\//.test(src||''))return res(src);
  const im=new Image(); im.onerror=()=>res(src);
  im.onload=()=>{ try{ const w=im.naturalWidth, h=im.naturalHeight; if(!w||!h)return res(src);
      const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0);
      const px=g.getImageData(0,0,w,h).data, bg=logoBg(px,w,h), b=logoBox(px,w,h,bg&&bg.a?bg:null,LOGO_TOL); if(!b)return res(src);
      const m=Math.round(Math.max(b.w,b.h)*.03), x0=Math.max(0,b.x-m), y0=Math.max(0,b.y-m), cw=Math.min(w,b.x+b.w+m)-x0, ch=Math.min(h,b.y+b.h+m)-y0;
      const k=Math.min(1,256/Math.max(cw,ch)), ow=Math.max(1,Math.round(cw*k)), oh=Math.max(1,Math.round(ch*k));
      if(ow===w&&oh===h)return res(src);
      const out=document.createElement('canvas'); out.width=ow; out.height=oh; const q=out.getContext('2d'); q.imageSmoothingQuality='high'; q.drawImage(c,x0,y0,cw,ch,0,0,ow,oh);
      res(logoEncode(out,.88,PATCH_IMAGE_MAX)||src); }catch(e){ res(src); } };
  im.src=src; }); }
function lgcSide(o){ const b=logoBgFrom(o), hex=b&&b.a?'#'+[b.r,b.g,b.b].map(v=>v.toString(16).padStart(2,'0')).join(''):'';
  const why=!b?'모서리 색이 서로 달라 지울 배경색을 찾지 못했습니다.':!b.a?'모서리가 이미 투명합니다.':`모서리 색 <i class="lgc-sw" style="background:${hex}"></i> ${hex}와 비슷하고 바깥에서 이어진 부분을 투명하게 합니다.`;
  const pv=(cls,name)=>`<div class="lgc-pv ${cls}" role="group" aria-label="${name} 미리보기"><span><canvas data-lgp="104"></canvas>구단 정보 104</span><div class="lgc-sm"><span><canvas data-lgp="32"></canvas>목록 32</span><span><canvas data-lgp="24"></canvas>24</span><span><i class="lgc-sb"><canvas data-lgp="22"></canvas><b>3</b></i>점수판 22</span></div></div>`;
  return `<div class="lgc-r"><fieldset class="lgc-opt"><legend>로고 손질</legend>
    <label class="chk"><input type="checkbox" data-lgc="alpha" checked> 투명 배경 유지</label><span class="lgc-note">끄면 투명한 곳을 흰색으로 채웁니다.</span>
    <label class="chk"><input type="checkbox" data-lgc="fit"> 여백 자동 맞춤</label><span class="lgc-note">빈 테두리를 잘라 내고 네 변에 같은 여백(6%)을 둡니다.</span>
    <label class="chk"><input type="checkbox" data-lgc="bg"${b&&b.a?'':' disabled'}> 배경 지우기 (단색)</label><span class="lgc-note">${why}</span>
    <label class="lgc-tol">허용 범위 <input type="range" min="2" max="120" step="1" value="${LOGO_TOL}" data-lgc="tol" aria-label="배경 지우기 허용 범위"${b&&b.a?'':' disabled'}><output>${LOGO_TOL}</output></label></fieldset>
    <div class="lgc-prev"><p class="lgc-note">실제 표시 크기(어두운 카드·밝은 카드)</p>${pv('lgc-dark','어두운 카드')}${pv('lgc-light','밝은 카드')}</div></div>`; }
function logoBgFrom(o){ if(o.bgc!==undefined)return o.bgc; let b=null; try{ const id=o.wc.getContext('2d',{willReadFrequently:true}).getImageData(0,0,o.w,o.h); o.base=id; b=logoBg(id.data,o.w,o.h); }catch(e){} return o.bgc=b; }
function lgcInit(c,d){ c.lg={alpha:true,fit:false,bg:false,tol:LOGO_TOL,bgc:c.bgc,base:c.base,px:c.base&&c.base.data};
  c.pc=document.createElement('canvas'); c.pc.width=c.w; c.pc.height=c.h; c.pc.getContext('2d').drawImage(c.wc,0,0);
  c.o256=document.createElement('canvas'); c.o256.width=c.o256.height=256; c.o64=document.createElement('canvas'); c.o64.width=c.o64.height=64;
  const dpr=c.dpr||Math.min(3,window.devicePixelRatio||1); for(const q of d.querySelectorAll('[data-lgp]')){ const z=+q.dataset.lgp; q.width=q.height=Math.round(z*dpr); q.style.width=q.style.height=z+'px'; }
  const box=d.querySelector('.lgc-opt'); if(!box)return;
  box.addEventListener('change',e=>{ const t=e.target, k=t&&t.dataset&&t.dataset.lgc, L=c.lg; if(!k||PH.c!==c)return;
    if(k==='alpha'){ L.alpha=t.checked; phDraw(); } else if(k==='fit'){ L.fit=t.checked; if(L.fit)lgcFit(); phDraw(); } else if(k==='bg'){ L.bg=t.checked; lgcProcess(); } });
  box.addEventListener('input',e=>{ const t=e.target; if(!t||!t.dataset||t.dataset.lgc!=='tol'||PH.c!==c)return; c.lg.tol=+t.value; const out=t.parentNode.querySelector('output'); if(out)out.textContent=t.value; if(c.lg.bg||c.lg.fit)lgcProcess(); }); }
function lgcProcess(){ const c=PH.c, L=c&&c.lg; if(!L||!L.base)return; const id=new ImageData(new Uint8ClampedArray(L.base.data),c.w,c.h); if(L.bg&&L.bgc&&L.bgc.a)logoClearBg(id.data,c.w,c.h,L.bgc,L.tol);
  c.pc.getContext('2d').putImageData(id,0,0); L.px=id.data; if(L.fit)lgcFit(); phDraw(); }
function lgcFit(){ const c=PH.c, L=c&&c.lg; if(!L||!L.px)return; const b=logoBox(L.px,c.w,c.h,L.bgc,L.tol); if(!b)return; const f=logoFit(b,c.V,LOGO_MARGIN); c.max=Math.max(c.max,f.s); c.min=Math.min(c.min,f.s); c.s=f.s; c.x=f.x; c.y=f.y; phClamp(); phSync(); }
/* 손으로 옮기거나 크기를 바꾸면 '여백 자동 맞춤'은 꺼진다 */
function lgcManual(){ const c=PH.c; if(!c||!c.lg||!c.lg.fit)return; c.lg.fit=false; const i=document.querySelector('#phdlg [data-lgc="fit"]'); if(i)i.checked=false; }
/* 저장과 같은 그림: O px 칸에 지금 자리 그대로. hq면 크게 줄일 때 반씩 줄인다(imgDown) */
function lgcRender(cv,O,hq){ const c=PH.c, g=cv.getContext('2d'); g.clearRect(0,0,O,O); if(!c.lg.alpha){ g.fillStyle='#ffffff'; g.fillRect(0,0,O,O); } g.imageSmoothingQuality='high';
  const k=O/c.V, dw=c.w*c.s*k, dh=c.h*c.s*k; if(hq){ const d=imgDown(c.pc,0,0,c.w,c.h,Math.max(dw,dh)); g.drawImage(d.src,d.x,d.y,d.w,d.h,c.x*k,c.y*k,dw,dh); } else g.drawImage(c.pc,c.x*k,c.y*k,dw,dh); }
function lgcShrink(src,cv,O){ const g=cv.getContext('2d'); g.clearRect(0,0,O,O); g.imageSmoothingQuality='high'; const d=imgDown(src,0,0,src.width,src.height,O); g.drawImage(d.src,d.x,d.y,d.w,d.h,0,0,O,O); }
/* 미리보기: 104px는 큰 로고(256), 32px 이하는 목록용 64px로(badge()와 같은 선택) */
function lgcPreview(d){ const c=PH.c; lgcRender(c.o256,256,false); lgcShrink(c.o256,c.o64,64);
  for(const q of d.querySelectorAll('[data-lgp]')){ const z=+q.dataset.lgp, g=q.getContext('2d'); g.clearRect(0,0,q.width,q.height); g.imageSmoothingQuality='high'; g.drawImage(z<=32?c.o64:c.o256,0,0,q.width,q.height); } }
/* 적용: 칸 안 원본 픽셀 수보다 크게 늘리지 않는다(작은 원본은 그 크기, 최대 256). 64px 이하면 소형본은 큰 것과 같다 */
function lgcApply(){ const c=PH.c, to=c.to.logo; try{ const span=c.V/c.s*(c.W0/c.w), O=Math.max(32,Math.min(256,Math.round(span)));
    const big=document.createElement('canvas'); big.width=big.height=O; lgcRender(big,O,true);
    const large=logoEncode(big,.88,PATCH_IMAGE_MAX); if(!large)throw Error('로고 용량이 너무 큽니다. 여백 자동 맞춤이나 배경 지우기를 써 보세요.');
    let small=large; if(O>64){ const sm=document.createElement('canvas'); sm.width=sm.height=64; lgcShrink(big,sm,64); small=logoEncode(sm,.84,PATCH_IMAGE_MAX)||large; }
    phClose(); if(typeof to.done==='function')to.done(to.pair?{large,small}:large); }
  catch(err){ toast(err&&err.message||'로고를 만들지 못했습니다.'); } }
