/* Optional Google identity. GIS is requested only after an explicit user action. */
const GAUTH={seq:0,busy:false,ready:false,msg:'',bad:false,attempt:null,script:null};
const GAUTH_LINK='fo-google-linked-player';
/* 12-16 owner (save screen simplified): one "다른 기기에서 이어하기" card. Guest: [Google로 로그인] + [기기 옮기기 코드]. Google sign-in turns cloud saves on by itself (clAutoOn);
   signed in or cloud on: one status line + 로그아웃/끄기, plus only the cloud rows that need action (not on this device or newer there). Link codes, recovery, full cloud list and
   manual upload sit under 고급 (saveAdvCard → clAdvHtml). Devices linked earlier with a link code keep working; they just see the same status line. */
const DV_TIP='로그인하면 클라우드 저장이 켜지고, 저장 본문(단장 이름·메모 포함)·게임 날짜·구단 이름·기기 이름이 게임 서버에 올라갑니다. 로그인하지 않아도 이 기기에서 계속 플레이할 수 있습니다.';
function dvSignedIn(){ try{ const p=ulNet().player(); return !!(p&&clLs(GAUTH_LINK)===p.id); }catch(e){ return false; } }
function dvCloudOn(){ return xfAvail()&&CL.st==='ok'&&clOn()&&!!clTok(); }
function dvXfOpen(){ const v=UI.svOpen&&UI.svOpen.xf; return v===false?false:!!v||!!(XF.out||XF.inData||XF.msg); } /* closed by default; opens itself while a code, a received save or a message is showing */
function dvXfInAdv(){ return dvSignedIn()||dvCloudOn(); } /* signed in: the transfer code moves under 고급 */
function clLastUp(){ const B=clBase(); let at=0; if(G&&!UI.title&&G.wid&&B[G.wid])at=+B[G.wid].at||0; else for(const k in B)at=Math.max(at,+(B[k]&&B[k].at)||0); return at; }
function deviceCard(){ const web=xfAvail(); if(web){ clProbe(); xfProbe(); }
  const head=`<h2 class="sec">다른 기기에서 이어하기${hq(DV_TIP,'다른 기기에서 이어하기')}</h2>`, note=(m,b)=>m?`<div class="note${b?' bad':''}" role="status">${esc(m)}</div>`:'';
  const msgs=note(GAUTH.msg,GAUTH.bad)+note(CL.msg,CL.bad);
  if(!web)return `<section class="card dvc">${head}<p class="small muted">웹판(게임 주소)에서 쓸 수 있습니다. 슬롯 ⋯ › 파일로 내보내기로 옮기세요.</p>${msgs}</section>`;
  const linked=dvSignedIn(), cloud=CL.st==='ok', on=dvCloudOn(), inGame=!!G&&!UI.title;
  const gis=GAUTH.ready?'<div id="google-signin-button" style="max-width:100%;min-height:44px"></div>':'';
  const gBtn=gis||`<button class="btn${linked?'':' primary'}" data-a="accountGoogle"${GAUTH.busy?' disabled':''}>Google로 로그인</button>`;
  const cancel=GAUTH.busy?'<button class="lnk" data-a="accountCancel">취소</button>':'';
  const off=CL.st==='off'?'<p class="small muted cl-off">클라우드 저장은 준비 중입니다.</p>':'';
  if(!linked&&!on){ const xo=dvXfOpen();
    return `<section class="card dvc${cloud?' cld':''}">${head}<div class="row dv-act">${gBtn}<button class="btn${xo?' on':''}" data-a="dvXf" aria-expanded="${xo}">기기 옮기기 코드</button>${cancel}</div>${off}${msgs}<div class="dv-xf"${xo?'':' hidden'}>${transferCard()}</div></section>`; }
  if(on&&!CL.list&&!CL.listBusy&&Date.now()-CL.listAt>60e3){ CL.listAt=Date.now(); clList(true); }
  const wid=inGame?G.wid:null, cf=wid&&CL.confl[wid], k=CL.ask&&CL.ask.c?CL.ask:null, last=clLastUp();
  const stat=on?`<b>클라우드 저장 켜짐</b>${cf?' · <b class="bad">다른 기기가 더 최근에 저장함</b>':last?` · 마지막 올림 ${xfT(last)}`:''}`:`<b>클라우드 저장 꺼짐</b>`;
  const tip=on?'게임 날짜가 바뀌고 10분이 지났을 때와 탭을 떠날 때 올립니다. 휴대폰은 탭을 닫을 때 마지막 몇 분이 빠질 수 있으니 기기를 옮기기 전에 고급 › 지금 올리기를 눌러 주세요. 끄면 더 올리지 않고, 이미 올린 저장은 클라우드에 남습니다.':cloud?'켜면 이 기기 저장을 클라우드에 올리고 다른 기기에서 받을 수 있습니다.':'';
  const acts=`${linked?'<button class="btn small" data-a="accountLogout">로그아웃</button>':gBtn}${on?'<button class="btn small" data-a="clOff">끄기</button>':cloud?`<button class="btn small primary" data-a="clOn"${CL.busy?' disabled':''}>켜기</button>`:''}${cancel}`;
  const rows=on||CL.choice?clRowsHtml(false):'';
  return `<section class="card dvc${cloud?' cld':''}">${head}<div class="small dv-st">${stat}${hq(tip,'클라우드 저장')}</div><div class="row dv-act">${acts}</div>${cf&&!k?`<div class="row"><button class="btn small primary" data-a="clAsk" data-v="${esc(wid)}">어느 쪽으로 이어 할지 고르기</button></div>`:''}${k?clAskHtml(k):''}${rows}${off}${msgs}</section>`; }
function accountAttemptValid(a){return GAUTH.attempt===a&&GAUTH.seq===a.seq&&ulNet().current(a.current);}
/* Keep a freshly created anonymous device if forgetting it would orphan its queued or acknowledged guest results. */
function accountStop(msg,bad,restore){const a=GAUTH.attempt;GAUTH.seq++;GAUTH.attempt=null;GAUTH.busy=false;GAUTH.ready=false;if(restore&&(a?.created||a?.creating)&&ulNet().current(a.current)){const N=ulNet(),current=N.account();if(!current.pid)N.cancelAnonymousCreation(current);else if(!N.hasOwnedResults(current))N.forget();clScope();}try{globalThis.google?.accounts?.id?.cancel();}catch(e){}GAUTH.msg=msg||'';GAUTH.bad=!!bad;render();}
function accountGis(){if(globalThis.google?.accounts?.id)return Promise.resolve();if(GAUTH.script)return GAUTH.script;const p=GAUTH.script=new Promise((resolve,reject)=>{const s=document.createElement('script');let timer;const done=err=>{clearTimeout(timer);s.onload=s.onerror=null;if(err){s.remove();reject(Error('gis_load'));}else resolve();};s.src='https://accounts.google.com/gsi/client';s.async=true;s.defer=true;s.onload=()=>globalThis.google?.accounts?.id?done():done(true);s.onerror=()=>done(true);timer=setTimeout(()=>done(true),10000);document.head.appendChild(s);});p.catch(()=>{if(GAUTH.script===p)GAUTH.script=null;});return p;}
function accountGisMount(){const a=GAUTH.attempt,host=document.getElementById('google-signin-button');if(!GAUTH.ready||!host||host.firstChild||!accountAttemptValid(a)||!globalThis.google?.accounts?.id)return;google.accounts.id.renderButton(host,{theme:'outline',size:'large',text:'continue_with',width:Math.min(320,host.clientWidth||280)});}
async function accountCredential(a,result){if(!accountAttemptValid(a)||a.submitted)return;if(!result?.credential)return accountStop('로그인을 완료하지 않았습니다.',false,true);a.submitted=true;GAUTH.msg='로그인 확인 중';render();const r=await ulNet().call('POST','/auth/google/login',{credential:result.credential},{retries:0});if(!accountAttemptValid(a))return;if(!r.ok||!r.data?.token||!r.data?.player)return accountStop(r.data?.error==='linked_other'?'이미 다른 Google 계정에 연결되어 있습니다.':r.offline?'서버에 연결하지 못했습니다. 다시 로그인해 주세요.':'로그인하지 못했습니다. 다시 시도해 주세요.',true,true);if(!ulNet().setAccount(r.data.player,r.data.token))return accountStop('이 브라우저에 로그인 정보를 저장하지 못했습니다.',true,true);clScope();clAccountReset(true);clLs(GAUTH_LINK,r.data.player.id);if(typeof UL!=='undefined'){UL.v1sync='';Object.assign(UL.sv,{me:null,meSt:'',rv:null,near:null,h2h:{}});}accountStop(xfAvail()&&CL.st!=='off'?'':'로그인했습니다.',false,false);clAutoOn();} /* 12-16 owner: sign-in turns cloud saves on (no separate step) */
Object.assign(A,{
  accountOpen(){GAUTH.msg='';GAUTH.bad=false;UI.sstep='account';UI.title=true;closeSheets();render();},
  dvXf(){const o=dvXfOpen();UI.svOpen=UI.svOpen||{};UI.svOpen.xf=!o;if(o){XF.msg='';XF.bad=false;}render();},
  async accountGoogle(){if(GAUTH.busy)return;if(!xfAvail())return accountStop('게임 웹 주소에서 Google 로그인을 사용할 수 있습니다.',true,false);const N=ulNet(),a={seq:++GAUTH.seq,initial:N.account(),current:N.account(),created:false,submitted:false};GAUTH.attempt=a;GAUTH.busy=true;GAUTH.ready=false;GAUTH.msg='Google 로그인 준비 중';GAUTH.bad=false;render();try{const meta=await N.call('GET','/auth/google',null,{auth:false,retries:0});if(!accountAttemptValid(a))return;if(!meta.ok||!meta.data?.enabled||!meta.data.client_id)return accountStop('Google 로그인은 아직 준비 중입니다. 게스트로 계속 플레이할 수 있습니다.',false,true);if(!N.signedIn()){a.creating=true;const r=await N.ensurePlayer('게스트단장');if(GAUTH.attempt!==a||GAUTH.seq!==a.seq)return;if(r.stale)return accountStop('다른 탭에서 계정이 바뀌었습니다.',false,false);if(!r.ok)return accountStop('서버에 연결하지 못했습니다.',true,true);a.current=N.account();a.created=true;a.creating=false;}if(!accountAttemptValid(a))return;const nonce=await N.call('POST','/auth/google/nonce',{}, {retries:0});if(!accountAttemptValid(a))return;if(!nonce.ok||!nonce.data?.nonce)return accountStop('로그인을 준비하지 못했습니다. 다시 시도해 주세요.',true,true);await accountGis();if(!accountAttemptValid(a))return;google.accounts.id.initialize({client_id:meta.data.client_id,nonce:nonce.data.nonce,auto_select:false,callback:r=>accountCredential(a,r)});GAUTH.ready=true;GAUTH.msg='';render();accountGisMount();}catch(e){if(accountAttemptValid(a))accountStop('Google 로그인 화면을 열지 못했습니다. 다시 시도해 주세요.',true,true);}},
  accountCancel(){accountStop('로그인을 취소했습니다.',false,true);},
  accountLogout(){accountStop('',false,false);ulNet().forget();clScope();clAccountReset(false);clLs(GAUTH_LINK,null);GAUTH.msg='로그아웃했습니다. 이 기기 저장은 그대로입니다.';render();},
});
try{addEventListener('storage',e=>{if(e.key===FrontOfficeCore.NET_TOKEN||e.key===FrontOfficeCore.NET_PLAYER||e.key===FrontOfficeCore.NET_PENDING||e.key===null){if(GAUTH.attempt&&!accountAttemptValid(GAUTH.attempt))accountStop('다른 탭에서 계정이 바뀌었습니다. 다시 로그인해 주세요.',false,false);}});}catch(e){}
