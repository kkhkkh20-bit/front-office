/* Editor bulk photos (owner 12-13): 엑셀로 고치기 > 사진 여러 장. Many files / a folder / a zip -> name matching (engine pbMatch) ->
   preview table (thumbnail, matched player, status) -> one apply. Each picture is cut to a 160px square (portraits keep the top) and
   stored like the editor zip photos (patchImageSet 'p:id', 64KB per picture, 8MB total). Files stay in this page's memory only.
   Undo (this page only): the previous picture of every player in the last batch is put back. Cosmetic: no edited flag, no RNG. */
const PB_MAX=1200, PB_EDGE=160, PB_PIC=/\.(png|jpe?g|webp|gif|bmp|avif)$/i;
function pbSt(S){ const B=S.pb??={tid:G.user,only:true}; if(!G.teams[B.tid])B.tid=G.user; return B; }
function pbClear(B){ for(const u of B.urls||[])try{ URL.revokeObjectURL(u); }catch(e){} B.list=null; B.rows=null; B.urls=null; B.pick={}; B.skip=[]; }
function pbRematch(B){ if(!B.list)return; B.rows=pbMatch(B.list.map(x=>x.name),{scope:B.only?B.tid:'all',pref:B.tid}); B.pick={}; }
const pbWho=id=>{ const p=G.players[id]; return p?`${p.name} (${p.team!=null?tnick(p.team):'자유계약'} · ${p.pos||''}${p.no!=null&&p.no!==''?' · #'+p.no:''})`:''; };
const pbKb=n=>n>=1e6?(n/1e6).toFixed(1)+'MB':Math.max(1,Math.round(n/1e3))+'KB';
/* rows that will be applied: matched ones and the duplicates the user picked a player for (one picture per player) */
function pbTargets(B){ const out=[], used=new Set(); (B.rows||[]).forEach((r,i)=>{ if(B.list[i].big)return; const id=r.st==='ok'?r.pid:B.pick[i]!=null?+B.pick[i]:null; if(id==null||used.has(id)||!G.players[id])return; used.add(id); out.push({i,id}); }); return out; }
function pbView(S){
  const B=pbSt(S), undo=UI.pbUndo&&UI.pbUndo.g===G?UI.pbUndo:null, dir=typeof document!=='undefined'&&'webkitdirectory' in document.createElement('input');
  const help='파일 이름으로 선수를 찾습니다. 이름(최주진.png), 이름_생년월일(최주진_20010406.png), 등번호_이름(17_최주진.png), 선수 ID(id2481.png 또는 2481.png)를 쓸 수 있습니다. ‘이 구단 선수만’을 켜면 숫자만 적은 파일(17.png)은 그 구단 등번호로 찾습니다. 폴더나 zip 안에 구단 이름 폴더(LG/최주진.png)가 있으면 그 구단에서 찾습니다. 리그에 같은 이름이 여럿이면 고른 구단 선수를 먼저 보고, 그래도 여럿이면 표에서 직접 고릅니다. 사진은 160px 정사각형(세로 사진은 위쪽 기준)으로 줄여 이 기기 저장에만 넣고, 한 장에 20MB, 한 번에 '+PB_MAX+'장까지 고를 수 있습니다.';
  const clubs=G.teams.map(t=>`<option value="${t.id}"${t.id===B.tid?' selected':''}>${esc(tfull(t))}${t.id===G.user?' (우리 구단)':''}</option>`).join('');
  let pv='';
  if(B.rows){ const T=pbTargets(B), n={ok:0,dup:0,none:0,big:0}; B.rows.forEach((r,i)=>{ n[B.list[i].big?'big':r.st]++; });
    const st=(r,i)=>B.list[i].big?tpill('제외','20MB를 넘거나 읽을 수 없는 파일입니다','bad'):r.st==='ok'?tpill('매칭','','good'):r.st==='dup'?tpill('중복',r.same?`${r.same} 파일이 같은 선수에 먼저 연결됐습니다`:'같은 이름 선수가 여럿입니다. 오른쪽에서 고르세요','warn'):tpill('없음','이 이름·번호의 선수가 없습니다','');
    const who=(r,i)=>r.st==='ok'?esc(pbWho(r.pid)):r.st==='dup'&&r.cands.length>1?`<select data-pb-sel="${i}" aria-label="${esc(B.list[i].name)} 연결할 선수"><option value="">건너뜀</option>${r.cands.map(id=>`<option value="${id}"${String(B.pick[i])===String(id)?' selected':''}>${esc(pbWho(id))}</option>`).join('')}</select>`:r.st==='dup'&&r.cands.length===1?esc(pbWho(r.cands[0])):'-';
    pv=`<div class="pb-sum row"><b>${B.list.length}장</b><span>매칭 ${n.ok} · 중복 ${n.dup} · 없음 ${n.none}${n.big?' · 제외 '+n.big:''}${B.skip.length?' · 사진 아님 '+B.skip.length:''}</span><button class="btn primary" data-a="pbApply"${T.length&&!B.busy?'':' disabled'}>${T.length}명에게 적용</button><button class="btn" data-a="pbCancel"${B.busy?' disabled':''}>취소</button></div>
      <div class="tw pb-tw" data-tw-scroll><table class="sqt pb-t nolink"><thead><tr><th>사진</th><th>파일</th><th>선수</th><th>상태</th></tr></thead><tbody>${B.rows.map((r,i)=>`<tr><td class="pb-im">${B.urls[i]?`<img src="${B.urls[i]}" alt="" loading="lazy" width="28" height="28">`:''}</td><td class="pb-f" title="${esc(B.list[i].name)}">${esc(B.list[i].name)}</td><td class="pb-p">${who(r,i)}</td><td>${st(r,i)}</td></tr>`).join('')}</tbody></table></div>`; }
  return `<section class="pb">
    <div class="row pb-bar"><label class="edr-xls">구단 <select data-pb="tid" aria-label="구단">${clubs}</select></label><label class="pb-ck"><input type="checkbox" data-pb="only"${B.only?' checked':''}> 이 구단 선수만</label><button class="btn" data-a="pbNames">이름 목록 CSV</button>${hiI(help)}</div>
    <div class="row pb-bar"><button class="btn" data-a="pbPick" data-v="files"${B.busy?' disabled':''}>사진 고르기</button>${dir?`<button class="btn" data-a="pbPick" data-v="dir"${B.busy?' disabled':''}>폴더 고르기</button>`:''}<button class="btn" data-a="pbPick" data-v="zip"${B.busy?' disabled':''}>zip 고르기</button>${undo?`<button class="btn" data-a="pbUndo"${B.busy?' disabled':''}>방금 넣은 사진 되돌리기 (${undo.list.length}명)</button>`:''}</div>
    ${B.say?`<p class="pb-say${B.sayBad?' bad':''}" data-pb-say role="status">${esc(B.say)}</p>`:'<p class="pb-say" data-pb-say role="status" hidden></p>'}
    ${pv}${exlImageNote()}</section>`;
}
function pbSay(B,t,bad){ B.say=t; B.sayBad=!!bad; const el=typeof document!=='undefined'&&document.querySelector('#sheet [data-pb-say]'); if(el){ el.hidden=!t; el.textContent=t; el.classList.toggle('bad',!!bad); } }
const pbLive=(S,g)=>G===g&&UI.edr===S&&S.v==='photo'&&!edrWhy();
/* list: [{name, blob}] -> preview */
function pbLoad(S,list){ const B=pbSt(S); pbClear(B);
  const pics=[]; for(const x of list){ if(PB_PIC.test(x.name)&&!/(^|\/)(__MACOSX|\.)/.test(x.name))pics.push(x); else B.skip.push(x.name); }
  if(!pics.length){ pbSay(B,'사진 파일(PNG·JPG·WebP·GIF)이 없습니다.',true); edrRedraw(); return; }
  if(pics.length>PB_MAX){ B.skip.push(...pics.slice(PB_MAX).map(x=>x.name)); pics.length=PB_MAX; }
  for(const x of pics)x.big=x.blob.size>PATCH_IMAGE_INPUT_MAX;
  B.list=pics; B.urls=pics.map(x=>x.big?'':URL.createObjectURL(x.blob)); pbRematch(B);
  pbSay(B,pics.length<list.length?`사진이 아닌 파일 ${list.length-pics.length}개는 건너뜁니다.`:''); edrRedraw(); }
async function pbFromZip(S,file){ const B=pbSt(S), g=G;
  if(file.size>EXL_ZIP_MAX)throw Error('zip 파일은 200MB까지 고를 수 있습니다.');
  pbSay(B,'zip 파일을 여는 중입니다.');
  const files=await exlUnzip(new Uint8Array(await file.arrayBuffer()),n=>PB_PIC.test(n));
  if(!pbLive(S,g))return;
  pbLoad(S,Object.keys(files).map(n=>({name:n,blob:new Blob([files[n]],{type:/\.png$/i.test(n)?'image/png':/\.webp$/i.test(n)?'image/webp':/\.gif$/i.test(n)?'image/gif':'image/jpeg'})}))); }
/* 160px square, the same encoder ladder as the editor pictures; portraits keep the top 30% like the cosmetic bulk photos */
function pbEncode(blob){ return new Promise((res,rej)=>{ const url=URL.createObjectURL(blob), im=new Image();
  const end=(e,v)=>{ URL.revokeObjectURL(url); e?rej(e):res(v); };
  im.onload=()=>{ try{ const W0=im.naturalWidth, H0=im.naturalHeight; if(!W0||!H0)throw Error('size'); if(W0*H0>40e6)throw Error('해상도가 너무 큽니다.');
      for(const [O,q] of [[PB_EDGE,.82],[PB_EDGE,.68],[128,.68],[96,.6]]){ const side=Math.min(W0,H0), k=O/side, dw=W0*k, dh=H0*k, dx=-(dw-O)/2, dy=H0>W0?-(dh-O)*.3:-(dh-O)/2;
        const out=document.createElement('canvas'); out.width=out.height=O; const g=out.getContext('2d'); g.imageSmoothingQuality='high'; g.fillStyle='#0d1217'; g.fillRect(0,0,O,O);
        const d=imgDown(im,0,0,W0,H0,Math.max(dw,dh)); g.drawImage(d.src,d.x,d.y,d.w,d.h,dx,dy,dw,dh);
        let u=''; try{ u=out.toDataURL('image/webp',q); }catch(e){} if(!/^data:image\/webp/.test(u))u=out.toDataURL('image/png');
        if(u.length<=PATCH_IMAGE_MAX)return end(null,u); }
      throw Error('용량을 줄이지 못했습니다.'); }catch(e){ end(e); } };
  im.onerror=()=>end(Error('사진을 읽지 못했습니다.')); im.src=url; }); }
function pbPickFile(S,kind){ const i=document.createElement('input'); i.type='file'; i.hidden=true;
  if(kind==='zip')i.accept='.zip,application/zip'; else { i.accept='image/*'; i.multiple=true; if(kind==='dir'){ i.webkitdirectory=true; i.setAttribute('webkitdirectory',''); } }
  i.addEventListener('change',async()=>{ const fs=[...(i.files||[])]; i.remove(); if(!fs.length)return; const g=G; if(!pbLive(S,g))return;
    try{ if(kind==='zip')await pbFromZip(S,fs[0]); else pbLoad(S,fs.map(f=>({name:f.webkitRelativePath||f.name,blob:f}))); }
    catch(e){ if(pbLive(S,g)){ pbSay(pbSt(S),e.message||'파일을 읽지 못했습니다.',true); edrRedraw(); } } });
  document.body.appendChild(i); i.click(); }
Object.assign(A,{
  pbPick(v){ const S=UI.edr; if(!S||S.v!=='photo'||edrWhy()||pbSt(S).busy)return; pbPickFile(S,v==='zip'?'zip':v==='dir'?'dir':'files'); },
  pbNames(){ const S=UI.edr; if(!S||edrWhy())return; const B=pbSt(S); exlDownload(exlCsv(pbNameRows(B.tid)),'프런트야구-사진이름-'+(G.teams[B.tid]?.nick||B.tid)+'.csv','text/csv;charset=utf-8'); },
  pbCancel(){ const S=UI.edr; if(!S)return; const B=pbSt(S); if(B.busy)return; pbClear(B); B.say=''; edrRedraw(); },
  async pbApply(){ const S=UI.edr, g=G; if(!S||S.v!=='photo'||edrWhy())return; const B=pbSt(S); if(B.busy||!B.rows)return;
    const T=pbTargets(B); if(!T.length)return; B.busy=true; edrRedraw();
    const undo=[], fail=[]; let add=0, n=0;
    for(const [j,t] of T.entries()){ if(!pbLive(S,g))break; pbSay(B,`사진을 줄여 넣는 중입니다 (${j+1}/${T.length})`);
      const x=B.list[t.i], k='p:'+t.id;
      try{ const src=await pbEncode(x.blob); if(!pbLive(S,g))break;
        const prev={k,patch:patchImage(k)||null,cimg:G.cimg?.[k],cimgO:G.cimgO?.[k]}, e=patchImageSet(k,src);
        if(e){ fail.push(x.name+': '+e); if(/한도/.test(e))break; continue; }
        if(G.cimg)delete G.cimg[k]; if(G.cimgO)delete G.cimgO[k]; undo.push(prev); add+=src.length-(prev.patch?.length||0); n++; }
      catch(e){ fail.push(x.name+': '+(e.message||'읽지 못했습니다')); } }
    B.busy=false;
    if(G!==g)return;
    if(n){ UI.pbUndo={g,list:undo}; save(); render(); }
    if(UI.edr===S){ pbClear(B); pbSay(B,n?`${n}명에게 사진을 넣었습니다. 저장 파일 ${add>=0?'+':''}${pbKb(Math.abs(add))}${add<0?' 줄어듦':''}`+(fail.length?` · 넣지 못한 사진 ${fail.length}장: ${fail.slice(0,5).join(' / ')}${fail.length>5?' …':''}`:''):'사진을 넣지 못했습니다. '+fail.slice(0,5).join(' / '),!n||fail.length>0); edrRedraw(); } },
  pbUndo(){ const S=UI.edr, U=UI.pbUndo; if(!S||!U||U.g!==G)return; const B=pbSt(S); if(B.busy)return;
    for(const o of U.list.slice().reverse()){ patchImageSet(o.k,o.patch); if(o.cimg!=null)(G.cimg=G.cimg||{})[o.k]=o.cimg; if(o.cimgO!=null)(G.cimgO=G.cimgO||{})[o.k]=o.cimgO; }
    const n=U.list.length; UI.pbUndo=null; save(); render(); pbSay(B,`${n}명의 사진을 넣기 전으로 되돌렸습니다.`); edrRedraw(); }
});
if(typeof document!=='undefined')document.addEventListener('change',e=>{ const el=e.target, S=UI.edr; if(!S||S.v!=='photo'||!el?.closest?.('#sheet'))return; const B=pbSt(S); if(B.busy)return;
  if(el.matches('[data-pb-sel]')){ const i=+el.dataset.pbSel; if(el.value)B.pick[i]=+el.value; else delete B.pick[i]; edrRedraw(); return; }
  if(el.dataset.pb==='tid'){ B.tid=+el.value; pbRematch(B); edrRedraw(); }
  else if(el.dataset.pb==='only'){ B.only=el.checked; pbRematch(B); edrRedraw(); } });
