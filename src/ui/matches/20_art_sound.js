/* ---------- 그림 에셋: 트로피·메달·사건 아이콘 (직접 그린 SVG) ---------- */
let ARTN=0;
const ART={
  trophy:(sz)=>{ const id='tg'+(++ARTN); return `<svg class="art" width="${sz}" height="${sz}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#b8862b"/><stop offset=".45" stop-color="#ffe08a"/><stop offset="1" stop-color="#c8922e"/></linearGradient></defs><path d="M20 8h24v14c0 8-5.4 14-12 14s-12-6-12-14Z" fill="url(#${id})"/><path d="M20 12h-7c0 7 3 11 8 12M44 12h7c0 7-3 11-8 12" fill="none" stroke="url(#${id})" stroke-width="3"/><path d="M28 36h8v8h-8Z" fill="url(#${id})"/><path d="M21 44h22l2 6H19Z" fill="url(#${id})"/><rect x="16" y="50" width="32" height="7" rx="1.5" fill="#3a2a12"/><rect x="22" y="52" width="20" height="3" rx=".8" fill="#c8922e"/><path d="M27 14l-2 12" stroke="#fff6cf" stroke-width="2" opacity=".6" stroke-linecap="round"/><path d="m32 15 1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z" fill="#fff6cf"/></svg>`; },
  medal:(sz,c)=>{ const m={gold:['#ffe08a','#c8922e'],silver:['#eef2f5','#9aa6b2'],bronze:['#f2b47a','#9a5a2a'],green:['#9be7b0','#2f8a52']}[c||'gold']; return `<svg class="art" width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true"><path d="M10 2h5l3 9h-5ZM22 2h-5l-3 9h5Z" fill="#c43a31"/><path d="M12 2h2l2.5 8h-2ZM20 2h-2l-2.5 8h2Z" fill="#2b5b8a"/><circle cx="16" cy="20" r="9" fill="${m[1]}"/><circle cx="16" cy="20" r="7" fill="${m[0]}"/><path d="m16 15 1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5Z" fill="${m[1]}"/></svg>`; },
  glove:(sz)=>`<svg class="art" width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 27c-3-4-4-9-3-14l1-6c.3-1.6 2.6-1.4 2.6.2V13l1-9c.2-1.7 2.7-1.6 2.7.1V12l1.2-8.4c.3-1.7 2.8-1.4 2.7.3L16 13l1.6-6.6c.4-1.6 2.8-1.1 2.6.5L19.4 15l2.4-2.6c1.3-1.4 3.5.2 2.4 1.8L20 21c-1.4 2.3-1.6 4-1.6 6Z" fill="#d9a441" stroke="#7a5418" stroke-width="1"/><path d="M8.6 13.4h3.6M12.8 12h3M17 13.6h2.6" stroke="#7a5418" stroke-width=".9" stroke-linecap="round"/><circle cx="23.5" cy="23.5" r="4.5" fill="#f4f6f8" stroke="#c43a31" stroke-width=".8"/><path d="M20.6 21.4q2.4 2 0 4.4M26.4 21.4q-2.4 2 0 4.4" fill="none" stroke="#c43a31" stroke-width=".7"/></svg>`,
  plaque:(sz)=>`<svg class="art" width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="3" width="22" height="26" rx="2" fill="#5a3a1c"/><rect x="8" y="6" width="16" height="20" rx="1" fill="#c8922e"/><circle cx="16" cy="12" r="3.2" fill="#7a5418"/><path d="M11 18h10M12 21h8M13 23.6h6" stroke="#7a5418" stroke-width="1" stroke-linecap="round"/></svg>`
};
const EVI={pt:'<path d="M4 15h16M6 15v4M18 15v4M8 11h8v4H8Z"/>',call:'<path d="M12 19V5M6 11l6-6 6 6"/>',reinf:'<path d="M12 5v14M5 12h14"/>',clash:'<path d="M13 3 6 13h5l-1 8 7-10h-5Z"/>',press:'<path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',slump:'<path d="M4 6l6 6 4-4 6 8M20 10v6h-6"/>',fx:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.8 2.5 13.2 0 16M12 4c-2.5 2.8-2.5 13.2 0 16"/>',inj:'<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6Z"/>',agent:'<path d="M7 3h7l4 4v14H7Z"/><path d="M14 3v4h4M10 12h5M10 15h5M10 18h3"/>',vet:'<path d="m12 4 2.3 4.7 5.2.8-3.8 3.6.9 5.1L12 15.8 7.4 18.2l.9-5.1-3.8-3.6 5.2-.8Z"/>',fan:'<path d="M4 10v4l10 4V6Z"/><path d="M14 8a4 4 0 0 1 0 8M7 15l1 5h3l-1-4"/>'};
const evIcon=k=>`<svg class="evi" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EVI[k]||EVI.vet}</svg>`;
/* 수상 그림: 에셋 v3 트로피(타이틀 상패는 부문 글자를 겹침), 없으면 직접 그린 SVG */
function awArt(a,sz){ if(a.includes('우승 반지')){ const r=tro16('ring',sz,'우승 반지'); if(r)return r; } const [id,dep]=typeof awV3==='function'?awV3(a):[]; const v=id&&v3Img(id,sz,'aw-v3','',dep); if(v)return v; return a.includes('우승 반지')?trophyImg(sz):a.includes('골든글러브')?ART.glove(sz):a.includes('명예의 전당')?ART.plaque(sz):a.includes('MVP')?ART.medal(sz,'gold'):a.includes('신인')?ART.medal(sz,'green'):a.includes('우승')?ART.trophy(sz):ART.medal(sz,'silver'); }
function cardTier(o){ return o==null?'':o>=64?'t-gold':o>=57?'t-silver':o>=50?'t-bronze':''; }

/* ---------- 효과음 ---------- */
const SND={ctx:null,buf:{},loops:{},shots:new Set()};
/* 중계 화면에서만 소리를 낸다(메뉴·버튼 효과음은 계속 없음). 끄고 켜기는 중계 화면 '소리' 버튼, 이 브라우저에 기억 */
function sndPref(){ try{ return localStorage.getItem('fo_snd')!=='0'; }catch(e){ return true; } }
function sndOn(){ return sndPref()&&typeof UI!=='undefined'&&!!UI.cast; }
function sndInit(){ if(SND.ctx||!sndOn())return; const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
  try{ SND.ctx=new AC(); }catch(e){ return; } SND.master=SND.ctx.createGain(); SND.master.gain.value=.85; SND.master.connect(SND.ctx.destination);
  try{ sndSynth(SND.ctx); }catch(e){} }
/* 효과음은 파일 없이 직접 합성한다(사용자 요청 11-08: 함성·투구·스윙·타구음) */
const matchFxRandom=FrontOfficeCore.createSeededRandom(0x4658); // Presentation effects must not advance the simulation RNG.
function sndSynth(c){ const soundRandom=FrontOfficeCore.createSeededRandom(0x534e44), sr=c.sampleRate, mk=(sec,fn,ch=1)=>{ const n=Math.floor(sec*sr), b=c.createBuffer(ch,n,sr); for(let k=0;k<ch;k++){ const d=b.getChannelData(k); fn(d,n,k); } return b; };
  const lp=(d,a)=>{ let y=0; for(let i=0;i<d.length;i++){ y+=a*(d[i]-y); d[i]=y; } }, hp=(d,a)=>{ let y=0,x0=0; for(let i=0;i<d.length;i++){ const x=d[i]; y=a*(y+x-x0); x0=x; d[i]=y; } };
  const norm=(d,v)=>{ let m=0; for(let i=0;i<d.length;i++)m=Math.max(m,Math.abs(d[i])); if(m)for(let i=0;i<d.length;i++)d[i]*=v/m; };
  /* 타구음 '땅': 나무 배트의 짧은 충격 + 높은 공명 몇 개가 빠르게 사라진다 */
  /* 정타의 묵직한 몸통 소리(사용자 11-13: 타구음이 빗맞은 소리 같다): 낮은 음이 빠르게 내려가는 짧은 '퍽' + 둔한 충격. 타구음에 겹쳐 낸다 */
  SND.buf.thud=mk(.12,(d,n)=>{ for(let i=0;i<n;i++){ const t=i/sr; d[i]=(soundRandom()*2-1)*Math.exp(-t*55); } lp(d,.06); lp(d,.12); norm(d,.9); }); /* '퍽': 음정 없는 짧은 둔탁음(잡음을 낮은 대역으로 거름). 사인파 음정이 들어가면 북·알루미늄처럼 '통' 울린다 */
  SND.buf.crack=mk(.22,(d,n)=>{ for(let i=0;i<n;i++){ const t=i/sr; d[i]=(soundRandom()*2-1)*Math.exp(-t*700)*1.0+Math.sin(2*Math.PI*2600*t)*Math.exp(-t*140)*.35+Math.sin(2*Math.PI*3700*t)*Math.exp(-t*180)*.25+Math.sin(2*Math.PI*1700*t)*Math.exp(-t*160)*.2; } hp(d,.92); norm(d,.95); }); /* 녹음을 못 받을 때의 합성음도 나무 배트처럼: 짧은 충격 + 높은 공명이 금방 사라진다(낮은 울림 없음) */
  SND.buf.wood=sndBatTakes(c,SND.buf.crack);
  /* 포수 미트 '퍽' */
  SND.buf.bounce=mk(.18,(d,n)=>{ for(let i=0;i<n;i++){ const t=i/sr; d[i]=Math.sin(2*Math.PI*(120+90*Math.exp(-t*60))*t)*Math.exp(-t*34)*.9+(soundRandom()*2-1)*Math.exp(-t*220)*.35; } lp(d,.3); norm(d,.7); }); /* 공이 잔디·흙에 튀는 둔한 소리 */
  SND.buf.mitt=mk(.25,(d,n)=>{ for(let i=0;i<n;i++){ const t=i/sr; d[i]=(soundRandom()*2-1)*Math.exp(-t*160)+Math.sin(2*Math.PI*190*t)*Math.exp(-t*45)*.8; } lp(d,.25); norm(d,.8); });
  /* 바람 가르는 소리: 투구(길고 낮게), 스윙(짧고 날카롭게) */
  const whoosh=(sec,peak,a1,a2,v)=>mk(sec,(d,n)=>{ for(let i=0;i<n;i++)d[i]=soundRandom()*2-1; let y=0,z=0; for(let i=0;i<n;i++){ const f=i/n, a=a1+(a2-a1)*Math.sin(Math.PI*f); y+=a*(d[i]-y); z+=a*(y-z); const env=Math.pow(Math.sin(Math.PI*Math.pow(f,peak)),2); d[i]=(y-z)*env; } norm(d,v); });
  SND.buf.pitch=whoosh(.32,.7,.05,.32,.45); SND.buf.swing=whoosh(.22,.45,.08,.55,.7);
  /* 관중: 여러 겹 잡음을 사람 목소리 대역으로 거르고 크기를 천천히 흔든다 */
  const crowd=(sec,shape,v)=>mk(sec,(d,n,ch)=>{ const L=[[.02,.9],[.05,.6],[.12,.35]]; const tmp=new Float32Array(n); for(const [a,w] of L){ for(let i=0;i<n;i++)tmp[i]=soundRandom()*2-1; lp(tmp,a); hp(tmp,.995); let m=0, ph=soundRandom()*9; for(let i=0;i<n;i++){ if(i%2400===0)m=.6+soundRandom()*.4; d[i]+=tmp[i]*w*(m+.15*Math.sin(ph+i/sr*3)); } } for(let i=0;i<n;i++)d[i]*=shape(i/n); norm(d,v); },2);
  SND.buf.cheer_hit=crowd(2.6,f=>Math.min(1,f/.1)*Math.pow(1-f,1.4),.7);
  SND.buf.cheer_big=crowd(4.5,f=>Math.min(1,f/.08)*(f<.5?1:Math.pow((1-f)/.5,1.2)),.9);
  // Short wood-and-air transition at a cut. No menu or button audio.
  SND.buf.bong=mk(.25,(d,n)=>{
    let low=0;
    for(let i=0;i<n;i++){
      const t=i/sr;
      low+=.19*(soundRandom()*2-1-low);
      const knock=.45*Math.sin(2*Math.PI*184*t)*Math.exp(-31*t);
      d[i]=knock+low*(1.2*Math.exp(-96*t)+.34*Math.sin(Math.PI*i/n)**2);
    }
    norm(d,.44);
  });
  // Original ballpark organ accent. Bake both early reflections once, not
  // a new oscillator graph or a downloaded audio file on every home run.
  SND.buf.homer=mk(1.28,(d,n,ch)=>{
    const stops=[[0,293.66,.16],[.107,440,.17],[.216,587.33,.56],[.216,369.99,.51],[.216,220,.44]];
    const delay=Math.round(sr*(ch?.091:.068));
    for(const [at,f,dur] of stops){
      const start=Math.round(at*sr),end=Math.min(n,start+Math.round((dur+.2)*sr));
      const step=2*Math.PI*f*(ch?1.001:.999)/sr;
      for(let i=start;i<end;i++){
        const t=(i-start)/sr,p=step*(i-start),env=Math.min(1,t/.009)*Math.exp(-2.5*t-24*Math.max(0,t-dur));
        d[i]+=env*(Math.sin(p)+.37*Math.sin(2*p)+.22*Math.sin(3*p)+.09*Math.sin(5*p));
      }
    }
    for(let i=delay;i<n;i++)d[i]+=.23*d[i-delay];
    norm(d,.46);
  },2);
  // The above crowd layers serve as a fallback until recordings decode.
  // Swinging strike (cafe 12-17, last so the earlier buffers keep their noise): no wood at all, a falling 'fwip' of air into the mitt, so it never sounds like a foul tip.
  SND.buf.whiff=mk(.2,(d,n)=>{ let y=0,z=0; for(let i=0;i<n;i++){ const t=i/sr,f=i/n,a=.42*Math.exp(-3.2*f)+.03; y+=a*((soundRandom()*2-1)-y); z+=a*(y-z); d[i]=z*Math.pow(Math.sin(Math.PI*Math.min(1,f*1.6)),2)+Math.sin(2*Math.PI*(900-600*f)*t)*.12*Math.exp(-t*30); } norm(d,.7); });
}
/* 실제 녹음 효과음(CC0, Freesound. 출처는 assets/match3d/audio/README.md): 경기 화면 3D 묶음에 들어 있어 받아지면 합성음을 대신한다. 못 받으면 합성음 그대로 */
function sndFiles(c){
  if(SND.files||typeof Match3D==='undefined'||typeof Match3D.audioData!=='function')return;
  SND.files=Promise.resolve(Match3D.audioData()).then(async raw=>{
    const decoded={};
    await Promise.all(Object.entries(raw||{}).map(async([k,buf])=>{
      try{decoded[k]=await c.decodeAudioData(buf.slice(0));}catch(e){}
    }));
    if(decoded.crack)decoded.wood=sndBatTakes(c,decoded.crack);
    if(decoded.ooh&&decoded.amb1&&decoded.amb2)sndAudience(c,decoded);
    else{delete decoded.ooh;delete decoded.sigh;}
    Object.assign(SND.buf,decoded);
    if(SND.buf.amb1){
      SND.buf.amb=SND.buf.amb1;
      if(UI.cast?.play&&!SND.loops.amb)sndLoop('amb','amb',.33,1.2);
    }
  }).catch(()=>{SND.files=null;});
}
function sndReady(){ if(!sndOn())return null; sndInit(); const c=SND.ctx; if(!c)return null; if(c.state==='suspended')c.resume(); sndFiles(c); return c; }
function sndOne(c,buf,vol,rate=1,pan=0,group=''){
  const s=c.createBufferSource(),g=c.createGain();
  s.buffer=buf;s.playbackRate.value=rate;g.gain.value=vol;
  const p=pan&&c.createStereoPanner?c.createStereoPanner():null;
  s.connect(g);
  if(p){p.pan.value=pan;g.connect(p);p.connect(SND.master);}else g.connect(SND.master);
  const entry={s,g,p,group};
  SND.shots.add(entry);
  s.onended=()=>{SND.shots.delete(entry);s.disconnect();g.disconnect();p?.disconnect();};
  s.start();return entry;
}
function sndCut(){
  SND.rally=null;
  const c=SND.ctx;if(!c)return;
  // A seek, pause or mute must not carry a previous crowd swell into the next play.
  for(const {s,g} of SND.shots){
    try{
      g.gain.cancelScheduledValues(c.currentTime);
      g.gain.setValueAtTime(g.gain.value,c.currentTime);
      g.gain.linearRampToValueAtTime(0,c.currentTime+.03);
      s.stop(c.currentTime+.035);
    }catch(e){}
  }
  SND.shots.clear();
}
// Shape the actual wooden bat recording (or the portable synthesized take).
// A short pressure wave under the initial crack, then scattered reflections
// from the two stands. Bake at decode time, no effect nodes on the pitch path.
function sndBatTakes(c,recording){
  const sr=c.sampleRate,src=recording.getChannelData(0),body=SND.buf.thud.getChannelData(0);
  const n=src.length,low=new Float32Array(n),edge=new Float32Array(n),dry=new Float32Array(n);
  const coef=f=>1-Math.exp(-Math.PI*2*f/sr);
  const a=coef(96),b=coef(490),e=coef(1730),f=coef(5940);
  let sub=0,chest=0,mid=0,top=0;
  for(let i=0;i<n;i++){
    const x=src[i],t=i/sr;
    sub+=a*(x-sub);chest+=b*(x-chest);
    mid+=e*(x-mid);top+=f*(x-top);
    dry[i]=x-.88*sub;
    low[i]=(chest-sub)*Math.exp(-t*19);
    edge[i]=(top-mid)*Math.exp(-t*44);
  }
  return [0,.25,.5,.75,1].map(power=>{
    const size=n+Math.ceil(.235*sr),buffer=c.createBuffer(2,size,sr);
    const direct=buffer.getChannelData(0);
    for(let i=0;i<n;i++){
      // A hard line drive keeps both the woody snap and its lower body on
      // phone speakers. No sine-wave "ping" and no full-volume bunt.
      const t=i/sr;
      const hit=dry[i]*(.83+.46*power)+(.23+power*1.96)*edge[i];
      const punch=power*(1.28*low[i]+.55*(body[i]||0));
      direct[i]=.96*Math.tanh((hit+punch)*1.55)*Math.min(1,(n-i)/(sr*.012))*Math.exp(-t*(1-power)*14);
    }
    buffer.getChannelData(1).set(direct);
    const first=direct.slice(0,n);
    for(let ch=0;ch<2;ch++){
      const dest=buffer.getChannelData(ch);
      for(const [delay,pan,volume] of [[.039,.007,.19],[.071,-.009,.14],[.124,.013,.105],[.197,-.017,.069]]){
        const start=Math.round((delay+pan*ch)*sr),amount=volume*(.24+.76*power);
        let wall=0;
        for(let i=0;i<n;i++){
          wall+=.52*(first[i]-wall);
          dest[i+start]+=amount*wall;
        }
      }
    }
    let peak=1;
    for(let ch=0;ch<2;ch++)for(const x of buffer.getChannelData(ch))peak=Math.max(peak,Math.abs(x));
    if(peak>1)for(let ch=0;ch<2;ch++){
      const d=buffer.getChannelData(ch);for(let i=0;i<size;i++)d[i]/=peak;
    }
    return buffer;
  });
}
function sndBatMix(row){
  if(row&&gamePA(row).bunt)return {gain:.31,take:0,rate:1.12};
  const speed=row?.[20]?.[0];
  const energy=Number.isFinite(speed)?Math.max(0,Math.min(1,(speed-80)/88)):.72;
  return {gain:.45+.55*energy,take:Math.round(4*energy),rate:1.07-.12*energy};
}
function sfx(k,vol=1,rate=1,row=null){
  const c=sndReady();if(!c)return null;
  if(k==='pitch')sndFadeGroup('band',.116);
  if(k==='mitt')sndFadeGroup('anticipate',.15);
  if(k==='cheer_run'&&!SND.buf.cheer_run)k='cheer_hit';
  // Foul (cafe 12-17): a clear but lighter wood take than a fair ball, never the mitt.
  if(k==='foul'){const wood=SND.buf.wood?.[1]||SND.buf.crack;return wood?sndOne(c,wood,vol,rate*1.14):null;}
  if(k==='mitt'&&SND.buf.mitt1)k=SND.buf.mitt2&&matchFxRandom()<.5?'mitt2':'mitt1';
  if(!SND.buf[k])return null;
  // Sound follows measured contact, never the future result of a deep fly.
  if(k==='crack'&&vol>=.6){
    const mix=sndBatMix(row);
    return sndOne(c,SND.buf.wood?.[mix.take]||SND.buf.crack,vol*mix.gain,rate*mix.rate);
  }
  if(k.startsWith('cheer_')||k==='ooh'||k==='sigh'){
    const home=typeof row==='boolean'?row:row==null?null:row[0]%2===1;
    const group=k==='ooh'?'anticipate':'fans';
    sndFadeGroup('anticipate',.115);
    if(group==='fans')sndFadeGroup('fans',.24);
    const buf=k==='ooh'&&row&&SND.buf.drive||SND.buf[k];
    return sndOne(c,buf,vol,rate,home==null?0:home?.18:-.33,group);
  }
  return sndOne(c,SND.buf[k],vol,rate);
}
function sndLoop(name,k,vol,fade){ if(SND.loops[name]&&SND.loops[name].k===k)return; sndStop(name,.2); const c=sndReady(); if(!c||!SND.buf[k])return; const s=c.createBufferSource(); s.buffer=SND.buf[k]; s.loop=true; if(s.buffer.duration>4){ s.loopStart=.06; s.loopEnd=s.buffer.duration-.06; } /* mp3 앞뒤 인코더 여백을 건너뛰어 이음매 없이 반복 */
  const g=c.createGain(); g.gain.setValueAtTime(0,c.currentTime); g.gain.linearRampToValueAtTime(vol,c.currentTime+(fade??.8)); s.connect(g); g.connect(SND.master); s.start(); SND.loops[name]={s,g,k}; }
function sndStop(name,fade){ const L=SND.loops[name]; if(!L||!SND.ctx)return; const c=SND.ctx; const f=fade??.6; try{ L.g.gain.cancelScheduledValues(c.currentTime); L.g.gain.setValueAtTime(L.g.gain.value,c.currentTime); L.g.gain.linearRampToValueAtTime(0,c.currentTime+f); L.s.stop(c.currentTime+f+.05); }catch(e){} delete SND.loops[name]; }
function sndStopAll(){ sndCut(); for(const k in SND.loops)sndStop(k,.04); try{ window.speechSynthesis&&speechSynthesis.cancel(); }catch(e){} }
/* 심판 콜: 음성은 없고(녹음 에셋 없음), 3D 중계에서는 주심이 오른팔을 들어 올린다. 세이프는 동작 없음 */
function umpCall(t){ if(typeof Match3D==='undefined'||typeof Match3D.umpireCall!=='function')return; if(/스트라이크|아웃|세이프|파울/.test(t||''))Match3D.umpireCall(/스트라이크 아웃/.test(t)?'strikeout':/스트라이크/.test(t)?'strike':/세이프/.test(t)?'safe':/파울/.test(t)?'foul':'out'); }
function buzz(ms){ try{ if(navigator.vibrate)navigator.vibrate(ms); }catch(e){} }
addEventListener('pointerdown',()=>{ if(sndOn())sndInit(); if(SND.ctx&&SND.ctx.state==='suspended')SND.ctx.resume(); },{passive:true});

