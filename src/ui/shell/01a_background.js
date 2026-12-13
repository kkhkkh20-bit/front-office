/* Device-only display settings, independent of the current career. The website
   extracts the embedded WebPs into versioned assets. Only the five thumbnails
   are needed to open settings. Never insert a stored string as a CSS URL. */
const foBackground=(()=>{
  const KEY='fronttime-ui-background';
  const pictures=['park','gate','office','dugout','glove'];
  const options=[['base','스킨 기본'],['solid','단색'],['gradient','그라데이션'],
    ['park','야구장'],['gate','경기 전'],['office','단장실'],['dugout','더그아웃'],['glove','글러브'],['photo','내 사진']];
  const defaults={mode:'base',solid:'#000000',top:'#454952',bottom:'#101114',light:55,blur:4,fit:'cover',photo:0};
  const safe=(o={})=>{
    const x={...defaults};
    if(!o||typeof o!=='object')return x;
    if(options.some(([id])=>id===o.mode))x.mode=o.mode;
    for(const k of ['top','bottom','solid'])if(typeof o[k]==='string'&&/^#[0-9a-f]{6}$/i.test(o[k]))x[k]=o[k].toLowerCase();
    for(const [k,max] of [['light',100],['blur',16]])if(Number.isInteger(o[k]))x[k]=Math.min(max,Math.max(0,o[k]));
    if(o.fit==='contain')x.fit='contain';
    if(Number.isSafeInteger(o.photo)&&o.photo>0)x.photo=o.photo;
    if(!x.photo&&x.mode==='photo')x.mode='base';
    return x;
  };
  let s=safe(),url='',busy=false,session=false,localPhoto=false,message='',serial=0;
  const note=()=>busy?'사진 불러오는 중…':message||(session||localPhoto?'이 창에서만 적용':'이 기기에 저장');
  const isImage=()=>pictures.includes(s.mode)||s.mode==='photo';
  let viewer=null;
  const fileSrc=()=>s.mode==='photo'?url:(pictures.includes(s.mode)?FO_WALL_ART[s.mode][0]:'');
  const replaceURL=blob=>{
    const old=url;
    url=blob?URL.createObjectURL(blob):'';
    if(old)URL.revokeObjectURL(old);
  };
  // A single downscaled, metadata-free raster in a separate database. A large
  // photograph must never compete for the localStorage quota used by saves.
  function photoDB(action,data,beforeCommit){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('fronttime-display',1);
      let blocked=false;
      req.onupgradeneeded=()=>req.result.createObjectStore('photos');
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>{blocked=true;reject(new Error('blocked'));};
      req.onsuccess=()=>{
        const db=req.result;
        if(blocked){db.close();return;}
        try{
          const tx=db.transaction('photos',action==='get'?'readonly':'readwrite'),store=tx.objectStore('photos');
          const q=action==='put'?store.put(data,'background'):store[action]('background');
          // Abort the replacement if its local pointer cannot be written.
          // This keeps the previous photograph accessible on quota errors.
          if(beforeCommit)q.onsuccess=()=>{
            try{beforeCommit();}catch(e){tx.abort();}
          };
          tx.oncomplete=()=>resolve(q.result);
          tx.onabort=()=>reject(tx.error);
        }catch(e){reject(e);}
        finally{db.close();}
      };
    });
  }
  const loadImage=src=>new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(new Error('decode'));
    image.src=src;
  });
  async function raster(file){
    if(!file||!/^image\/(?:jpeg|png|webp|avif|gif|heic|heif)$/i.test(file.type))throw new Error('type');
    if(file.size>25*1024*1024)throw new Error('size');
    const raw=URL.createObjectURL(file);
    try{
      const image=await loadImage(raw),w=image.naturalWidth,h=image.naturalHeight;
      if(!w||!h||w*h>64000000)throw new Error('size');
      const scale=Math.min(1,1920/Math.max(w,h)),canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#10131b';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.87));
      if(!blob)throw new Error('decode');
      return blob;
    }finally{URL.revokeObjectURL(raw);}
  }
  const save=()=>{
    if(localPhoto&&s.mode==='photo')return;
    try{
      localStorage.setItem(KEY,JSON.stringify(localPhoto?{...s,photo:0}:s));
      session=false;
    }catch(e){session=true;}
  };
  function closePreview(){
    if(!viewer)return false;
    const dialog=viewer;
    viewer=null;
    if(dialog.open&&dialog.close)dialog.close();
    window.removeEventListener('keydown',previewKey,true);
    dialog.remove();return true;
  }
  function previewKey(e){
    if(e.key==='Escape'){e.preventDefault();closePreview();}
    e.stopImmediatePropagation();
  }
  // A dense table can cover most of a photo. Preview the exact fill, opacity
  // and blur across the viewport, with a separate unfiltered reference.
  function preview(){
    const src=fileSrc();
    if(!src||viewer)return;
    const d=document.createElement('dialog');
    d.className='fo-wall-preview';d.setAttribute('aria-label','배경 미리보기');
    d.innerHTML=`<img alt=""><div class="fo-preview-tools">
      <div class="fo-wall-fields">${setting('밝기','light',100)}${setting('흐림','blur',16)}</div>
      <div class="fo-wall-actions">
        <strong>${options.find(([key])=>key===s.mode)[1]}</strong>
        <button type="button" class="btn" aria-pressed="false" data-compare>원본 보기</button>
        <button type="button" class="btn primary" data-dismiss autofocus>닫기</button>
      </div></div>`;
    d.querySelector('img').src=src;
    const original=d.querySelector('[data-compare]');
    original.onclick=()=>{
      const active=d.classList.toggle('fo-original');
      original.setAttribute('aria-pressed',String(active));
      original.textContent=active?'적용 모습':'원본 보기';
      d.querySelector('.fo-wall-fields').hidden=active;
    };
    d.querySelector('[data-dismiss]').onclick=closePreview;
    d.oncancel=e=>{e.preventDefault();closePreview();};
    d.onclose=()=>{if(viewer===d)closePreview();};
    document.body.append(d);viewer=d;
    window.addEventListener('keydown',previewKey,true);
    if(d.showModal)d.showModal();
    else{d.setAttribute('open','');d.querySelector('[data-dismiss]').focus();}
  }
  function paint(){
    const root=document.documentElement,src=fileSrc(),style=root.style;
    style.setProperty('--fo-solid',s.solid);
    style.setProperty('--fo-start',s.top);
    style.setProperty('--fo-end',s.bottom);
    style.setProperty('--fo-light',String(s.light/100));
    style.setProperty('--fo-blur',s.blur+'px');
    style.setProperty('--fo-fit',s.fit);
    let layer=document.getElementById('fo-bg');
    if(s.mode==='base'||(isImage()&&!src)){
      delete root.dataset.foBg;
      if(layer)layer.remove();
    }else{
      root.dataset.foBg=s.mode;
      if(!layer){
        layer=document.createElement('div');layer.id='fo-bg';layer.setAttribute('aria-hidden','true');
        document.body.prepend(layer);
      }
      if(src){
        let img=layer.firstElementChild;
        if(!img){
          img=new Image();img.alt='';img.draggable=false;
          img.onerror=()=>{
            if(!img.isConnected||img.getAttribute('src')!==fileSrc())return;
            message='사진을 열지 못했습니다. 다시 선택해 주세요.';
            s.mode='base';paint();
          };
          layer.appendChild(img);
        }
        if(img.getAttribute('src')!==src)img.src=src;
      }else if(layer.firstChild)layer.replaceChildren();
    }
    if(viewer&&viewer.querySelector('img').getAttribute('src')!==src)closePreview();
    for(const el of document.querySelectorAll('.fo-wall-card [data-wall-set],.fo-wall-preview [data-wall-set]')){
      const k=el.dataset.wallSet;
      if(el.value!==String(s[k]))el.value=s[k];
      if(el.nextElementSibling)el.nextElementSibling.textContent=valueText(k);
    }
    for(const card of document.querySelectorAll('.fo-wall-card')){
      card.querySelector('.fo-wall-note').textContent=note();
      for(const button of card.querySelectorAll('[data-a="foWallChoose"]')){
        button.setAttribute('aria-pressed',String(button.dataset.v===s.mode));
        button.disabled=busy&&button.dataset.v==='photo';
      }
      for(const part of card.querySelectorAll('[data-wall-part]'))part.hidden=!visible(part.dataset.wallPart);
      for(const b of card.querySelectorAll('[data-a="foWallFit"]'))b.setAttribute('aria-pressed',String(b.dataset.v===s.fit));
      for(const b of card.querySelectorAll('[data-a="foWallPick"],[data-a="foWallDelete"]'))b.disabled=busy;
      const photo=card.querySelector('.fo-wall-photo');
      if(url){if(photo.getAttribute('src')!==url)photo.src=url;}
      else photo.removeAttribute('src');
      photo.hidden=!url;
      card.querySelector('.fo-wall-upload').hidden=!!url;
      const sample=card.querySelector('.fo-wall-sample img');
      if(src){if(sample.getAttribute('src')!==sampleSrc())sample.src=sampleSrc();}
      else sample.removeAttribute('src');
    }
  }
  async function restore(){
    const token=++serial;
    let settings={};session=false;message='';busy=false;localPhoto=false;
    try{settings=JSON.parse(localStorage.getItem(KEY)||'{}');}catch(e){session=true;}
    s=safe(settings);replaceURL(null);
    if(!s.photo){paint();return;}
    busy=true;paint();
    try{
      const record=await photoDB('get');
      if(serial!==token)return;
      if(record?.id!==s.photo||!(record.blob instanceof Blob)||record.blob.type!=='image/jpeg')throw new Error('missing');
      replaceURL(record.blob);
    }catch(e){
      if(serial!==token)return;
      s.photo=0;
      if(s.mode==='photo'){s.mode='base';message='사진을 다시 선택해 주세요.';}
    }
    busy=false;paint();
  }
  async function upload(file){
    if(busy||!file)return;
    const token=++serial,selected=s.mode;
    busy=true;message='';paint();
    try{
      const blob=await raster(file);
      if(token!==serial)return;
      const id=Date.now();
      let persisted=true,marker=null;
      try{
        await photoDB('put',{id,blob},()=>{
          if(token!==serial)throw new Error('stale');
          const next={...s,photo:id,mode:s.mode===selected?'photo':s.mode};
          const value=JSON.stringify(next);
          localStorage.setItem(KEY,value);
          marker=value;
        });
      }catch(e){
        if(token!==serial)return;
        // A storage transaction can abort at commit time as well.
        if(marker)try{if(localStorage.getItem(KEY)===marker)save();}catch(ignore){}
        if(s.photo&&!localPhoto){
          message='저장 공간을 확인해 주세요. 기존 사진은 유지됩니다.';
          return;
        }
        persisted=false;
      }
      if(token!==serial)return;
      replaceURL(blob);s.photo=id;localPhoto=!persisted;
      if(s.mode===selected)s.mode='photo';
      save();
    }catch(e){
      message=e.message==='size'?'25MB 이하의 작은 사진을 선택해 주세요.':'다른 사진을 선택해 주세요. JPG, PNG, WebP 권장';
    }finally{if(token===serial){busy=false;paint();}}
  }
  async function remove(){
    if(busy||!s.photo||!window.confirm('이 기기에 저장한 배경 사진을 지울까요? 원본 파일은 그대로 남습니다.'))return;
    const token=++serial;
    busy=true;message='';paint();
    try{
      if(!localPhoto)await photoDB('delete');
      if(token!==serial)return;
      replaceURL(null);s.photo=0;localPhoto=false;
      if(s.mode==='photo')s.mode='base';
      save();
    }catch(e){message='삭제하지 못했습니다. 다시 시도해 주세요.';}
    finally{if(token===serial){busy=false;paint();}}
  }
  function pick(_,button){
    if(!busy)button.closest('.fo-wall-card').querySelector('input[type=file]').click();
  }
  function choose(mode,button){
    if(!options.some(([id])=>id===mode))return;
    if(mode==='photo'&&!url){pick(null,button);return;}
    s.mode=mode;message='';save();paint();
  }
  function fit(value){
    if(value!=='cover'&&value!=='contain')return;
    s.fit=value;save();paint();
  }
  function reset(){
    if(isImage()){s.light=defaults.light;s.blur=defaults.blur;s.fit=defaults.fit;}
    else if(s.mode==='gradient'){s.top=defaults.top;s.bottom=defaults.bottom;}
    else if(s.mode==='solid')s.solid=defaults.solid;
    message='';save();paint();
  }
  const visible=k=>k==='file'?!!s.photo:k==='image'?isImage():k==='active'?s.mode!=='base':k===s.mode;
  const hidden=k=>visible(k)?'':' hidden';
  const valueText=k=>k==='light'?s.light+'%':k==='blur'?s.blur+'px':s[k].toUpperCase();
  const sampleSrc=()=>pictures.includes(s.mode)?FO_WALL_ART[s.mode][1]:fileSrc();
  const srcAttr=src=>src?' src="'+src+'"':'';
  const setting=(name,k,max)=>`<label><span>${name}</span><input data-wall-set="${k}" type="${max?'range':'color'}"${max?' min="0" max="'+max+'" step="1"':''} value="${s[k]}" aria-label="${k==='solid'?name:'배경 '+name}"><output>${valueText(k)}</output></label>`;
  function card(){
    const chip=([id,label])=>{
      const bg=pictures.includes(id)?`<img src="${FO_WALL_ART[id][1]}" loading="lazy" alt="">`:
        id==='photo'?`<img class="fo-wall-photo"${srcAttr(url)}${url?'':' hidden'} alt=""><span class="fo-wall-upload"${url?' hidden':''}>＋</span>`:'';
      return `<button type="button" data-a="foWallChoose" data-v="${id}" class="fo-wall-swatch" aria-pressed="${s.mode===id}"${busy&&id==='photo'?' disabled':''}>
        <span class="fo-wall-chip" aria-hidden="true">${bg}${foChoiceMark()}</span><span>${label}</span></button>`;
    };
    return `<section class="card fo-wall-card">
      <header class="ui-bar"><h2>화면 배경</h2><span class="fo-wall-note" role="status">${note()}</span></header>
      <div class="fo-wall-choices" role="group" aria-label="화면 배경">${options.map(chip).join('')}</div>
      <div class="fo-wall-fields">
        <div class="fo-wall-colors" data-wall-part="solid"${hidden('solid')}>${setting('배경색','solid')}</div>
        <div class="fo-wall-colors" data-wall-part="gradient"${hidden('gradient')}>${setting('위쪽 색','top')}${setting('아래쪽 색','bottom')}</div>
        <div class="fo-wall-picture" data-wall-part="image"${hidden('image')}>
          <button type="button" class="fo-wall-sample" aria-label="배경 크게 보기" title="배경 크게 보기" aria-haspopup="dialog" data-a="foWallPreview"><img${srcAttr(sampleSrc())} alt=""><svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5m4 0h5v5M3 12v5h5m4 0h5v-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
          <div>${setting('밝기','light',100)}${setting('흐림','blur',16)}</div>
        </div>
        <div class="fo-wall-actions" data-wall-part="active"${hidden('active')}>
          <div class="seg" role="group" aria-label="사진 맞춤" data-wall-part="image"${hidden('image')}>${[['cover','화면 채우기'],['contain','전체 보기']].map(([fit,label])=>`<button type="button" data-a="foWallFit" data-v="${fit}" aria-pressed="${s.fit===fit}">${label}</button>`).join('')}</div>
          <button class="btn small" type="button" data-a="foWallReset">기본값</button>
        </div>
        <div class="fo-wall-actions" data-wall-part="file"${hidden('file')}>
          <button type="button" class="btn small" data-a="foWallPick">사진 바꾸기</button>
          <button type="button" class="btn small danger" data-a="foWallDelete">내 사진 삭제</button>
        </div>
        <input type="file" class="fo-wall-file" accept="image/jpeg,image/png,image/webp,image/avif,image/heif,image/heic,image/gif" hidden>
        <p>‘내 사진’에서 직관 사진 등 원하는 배경을 고르세요. 사진은 이 기기에만 저장됩니다.</p>
      </div></section>`;
  }
  if(typeof window!=='undefined'&&typeof document!=='undefined'&&document.body){
    restore();
    window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){closePreview();restore();}});
    const update=e=>{
      const input=e.target,k=input.dataset?.wallSet;
      if(!k||!input.closest('.fo-wall-card,.fo-wall-preview'))return;
      s=safe({...s,[k]:input.type==='range'?Number(input.value):input.value});
      message='';
      if(e.type==='change')save();
      paint();
    };
    document.addEventListener('input',update);
    document.addEventListener('change',e=>{
      if(e.target.matches?.('.fo-wall-file')){
        const f=e.target.files[0];e.target.value='';upload(f);
      }else update(e);
    });
  }
  return {card,choose,fit,pick,remove,reset,preview,closePreview};
})();
