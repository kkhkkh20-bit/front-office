/* 3D broadcast adapter. Rendering only: game simulation and pitch records stay authoritative.
 * Models / field look: Copyright (c) 2026 Taylor Beeston, MIT; see assets/match3d/LICENSE.txt. */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {indexStands,cullStands,styleStands,cheerStands,resetStandReaction} from './visibility.mjs';
import {createBench,syncBench,showBench,disposeBench,benchInfo,cheerBench,tickBench,hideBenchSide} from './bench.mjs';
import {idleClip,playPose,advanceActor,retimeBaseballClips,updatePose} from './motion.mjs';
import {athleticClips,CATCHER_PREP,THROW_RELEASE} from './athletic-motion.mjs';
import {createScoreboard} from './scoreboard.mjs';
import {makeLabel,updateLabel,layoutLabels} from './labels.mjs';
import {tuneParkMaterial} from '../../assets/match3d/field-look.ts';
const pack=FO3D_PACK;
let active=null,loaded=null,pendingData=null,rawModels=null,clipEvents=pack.events,shared=null;
const v=(x,y,z)=>new T.Vector3(x,y,z),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function decode(s){const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}
/* fail: 실패 정보({kind,stage,status,mb,msg}). 제보용 정보(__fo3d.fail)에 남기고, 업데이트 직후로 보이면 새로고침 버튼을 띄운다(사용자 11-17) */
function fallback(host,text,fail){host.dataset.state='fallback';delete host.dataset.bg;if(host.parentElement)host.parentElement.dataset.renderer='fallback';host.parentElement?.classList.remove('has-3d');const el=host.querySelector('.cs-3d-status');if(el)el.textContent=text;fail=fail||{kind:'unknown'};host.dataset.fail=fail.kind;if(fail.reload)host.dataset.reload='1';else delete host.dataset.reload;try{const o=globalThis.__fo3d||{};globalThis.__fo3d={...o,t:'기본 중계: '+fail.kind,fail:{...fail,at:Math.round(performance.now()/1000)}};}catch(e){}}
let stage='',dlAbort=null,shaderBad=null;const LOAD_MS=()=>+globalThis.__FO3D_LOAD_MS||45000; /* __FO3D_LOAD_MS: 점검용(시간 초과 재현) */
function status(text,p){try{const o=globalThis.__fo3d||{};globalThis.__fo3d={...o,t:text,p:p??o.p,at:Math.round(performance.now()/1000),stage};}catch(e){} /* 제보용 정보: 3D가 어느 단계에서 멈췄는지 */if(active?.host&&(active.host.dataset.state!=='fallback'||active.host.dataset.bg)){const el=active.host.querySelector('.cs-3d-status');if(el)el.textContent=text;}if(p!=null)document.dispatchEvent(new CustomEvent('fo3d-progress',{detail:p}));}
// 경기 전 화면 진행 막대(fo3d-progress, 0~1): 사이트판은 모델 받기 0~.6, 모델 해석 ~.85, 배치·그래픽 준비 ~1
const remote=typeof pack.field!=='string',got={},total=['field','stadium','player','bat','ball'].reduce((n,k)=>n+(pack[k].bytes||0),0);
const failTag=(e,kind,extra)=>{e=e instanceof Error?e:new Error(String(e));e.fo3d={...e.fo3d,kind,...extra};return e;},MB=n=>(n/1048576).toFixed(1);
/* 받은 양(사이트판만): 실패 안내·제보용 정보에 '6.1/18.3MB' */function received(){const n=Object.values(got).reduce((a,b)=>a+b,0);return remote&&total?`${MB(n)}/${MB(total)}MB`:'';}
async function modelBuffer(source,key,signal){if(typeof source==='string')return decode(source).buffer;let response;const net=e=>signal?.aborted?failTag(e,'abort'):failTag(e,navigator.onLine===false?'offline':'network',{file:key});try{response=await fetch(new URL(source.url,document.baseURI),{signal});}catch(e){throw net(e);}if(!response.ok)throw failTag(new Error('경기장 파일 응답 '+response.status),'http',{status:response.status,file:key});if(!response.body||!total)return response.arrayBuffer();const reader=response.body.getReader(),parts=[];got[key]=0;let shown=0;for(;;){let r;try{r=await reader.read();}catch(e){throw net(e);}const {done,value}=r;if(done)break;parts.push(value);got[key]+=value.length;const n=Object.values(got).reduce((a,b)=>a+b,0);document.dispatchEvent(new CustomEvent('fo3d-progress',{detail:.6*Math.min(1,n/total)}));const now=performance.now();if(now-shown>250){shown=now;status(`선수들이 준비하고 있습니다 · 경기장 파일 ${Math.min(99,Math.round(100*n/total))}% (${received()})`);try{globalThis.__fo3d.mb=received();}catch(e){}}}return new Blob(parts).arrayBuffer();}
/* 중계 효과음 원본 바이트(단일 HTML은 내장, 사이트는 같은 출처 파일). 소리 쪽(20_art_sound.js)이 해석한다 */
let audioBytes=null;function audioData(){if(!audioBytes)audioBytes=Promise.all(Object.entries(pack.audio||{}).map(async([key,src])=>{try{if(typeof src==='string')return [key,decode(src).buffer];const r=await fetch(new URL(src.url,document.baseURI));return r.ok?[key,await r.arrayBuffer()]:null;}catch(e){return null;}})).then(x=>Object.fromEntries(x.filter(Boolean)));return audioBytes;}
function prefetch(){if(rawModels)return rawModels;const ac=typeof AbortController==='function'?new AbortController():null;dlAbort=ac;for(const k in got)delete got[k];const p=Promise.all(['field','stadium','player','bat','ball'].map(async key=>[key,await modelBuffer(pack[key],key,ac?.signal)])).then(Object.fromEntries);rawModels=p;p.catch(()=>{if(rawModels===p)rawModels=null;});return p;}
/* 받다 실패·시간 초과면 받던 것을 끊고 다시 받게 비운다(다시 시도가 진짜로 새로 받는다) */function resetLoad(){try{dlAbort?.abort();}catch(e){}dlAbort=null;rawModels=null;loaded=null;}
async function load(renderer){
 if(loaded)return loaded;
 const p=(async()=>{const urls=[];const blob=(b,type)=>{const u=URL.createObjectURL(new Blob([b],{type}));urls.push(u);return u;};
 const manager=new T.LoadingManager(),js=blob(pack.basisJS,'text/javascript'),wasm=blob(decode(pack.basisWasm),'application/wasm');manager.setURLModifier(u=>u.endsWith('basis_transcoder.js')?js:u.endsWith('basis_transcoder.wasm')?wasm:u);
 const ktx=new KTX2Loader(manager).setTranscoderPath('fo3d-basis/').setWorkerLimit(2).detectSupport(renderer),loader=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx);
 try{const result={};stage='download';const buffers=await prefetch();stage='parse';const keys=['field','stadium','player','bat','ball'];let count=0;const results=await Promise.allSettled(keys.map(async key=>{const buffer=buffers[key];try{result[key]=await loader.parseAsync(buffer,'');}catch(e){throw failTag(e,e instanceof RangeError||/out of memory|allocation failed|memory/i.test(String(e?.message))?'memory':'parse',{file:key});}status(`선수들이 준비하고 있습니다 · ${++count}/${keys.length}`,(remote?.6:.1)+.25*count/keys.length);}));const failed=results.find(r=>r.status==='rejected');if(failed)throw failed.reason;const tuned=globalThis.FO3D_RAW_CLIPS?{clips:result.player.animations,events:pack.events}:retimeBaseballClips(athleticClips(result.player.animations,pack.events),pack.events); /* FO3D_RAW_CLIPS: 점검용. 원본 클립 그대로(우리 보정 끔) */result.player.animations=tuned.clips;clipEvents=tuned.events;for(const c of pack.clips||[]){const clip=T.AnimationClip.parse(c),ev=c.events||{contact:c.contact};if(!c.uuid)clip.uuid=T.MathUtils.generateUUID(); /* JSON 클립에는 uuid가 없어 믹서가 여러 클립을 한 동작으로 묶었다(번트·포수·심판이 모두 같은 클립으로 재생) */if(c.replace&&!globalThis.FO3D_RAW_CLIPS&&!globalThis.FO3D_NO_MIXAMO){const r=retimeBaseballClips([clip],{...clipEvents,[c.name]:ev});r.clips.forEach(x=>{x.userData={...(x.userData||{}),mx:1};});result.player.animations=result.player.animations.filter(x=>x.name!==c.name).concat(r.clips);clipEvents={...clipEvents,[c.name]:r.events[c.name]};continue;}if(c.replace)continue;result.player.animations.push(clip);clipEvents={...clipEvents,[c.name]:ev};} /* CMU 모션캡처 클립(번트). replace: Mixamo 클립(owner 11-30)이 같은 이름의 원본 클립을 대신하고 원본과 같은 리듬 보정(retimeBaseballClips)을 거친다. FO3D_NO_MIXAMO: 점검용 원본 */return result;}finally{ktx.dispose();urls.forEach(u=>URL.revokeObjectURL(u));}
 })();loaded=p;p.catch(()=>{if(loaded===p)loaded=null;});return p;
}
// Shared virtual board coordinates map to the same measured 3D diamond (metres).
const controls=[[[50,89],[0,0]],[[68,73],[-19.3975,19.3975]],[[50,56],[0,38.795]],[[32,73],[19.3975,19.3975]],[[50,72],[0,18.44]],[[50,97],[0,-1.45]],[[40,89],[.95,0]],[[60,89],[-.95,0]],[[74,66],[-25,25]],[[62,50],[-12,38]],[[38,50],[12,38]],[[26,66],[25,25]],[[18,31],[48,75]],[[50,17],[0,98]],[[82,31],[-48,75]]];
function point(pt,y=0){const exact=controls.find(([a])=>Math.hypot(a[0]-pt[0],a[1]-pt[1])<.02);if(exact)return v(exact[1][0],y,exact[1][1]);const z=(89-pt[1])*(pt[1]>56?38.795/33:98/72);return v(-(pt[0]-50)*(pt[1]>56?19.3975/18:1.5),y,z);}
// point()의 역변환(외야는 z>45m, 내야는 그 안쪽 비율).
function board(p){const py=89-p.z*72/98;return py<56?[50-p.x/1.5,py]:[50-p.x*18/19.3975,89-p.z*33/38.795];}
function wallAt(p){const s=active,bin=clamp(Math.round(Math.atan2(p.x,p.z)*180/Math.PI)+45,0,90);return s?.wallRadii[bin]||100;}
// 장타 연출: 기록된 낙하 방향은 그대로 두고, 펜스 안쪽 첫 낙하점과 공이 멈추는 곳(펜스 맞고 튀어나오거나 펜스 쪽으로 굴러감)을 정한다.
/* owner 11-30: a recorded fly out is caught inside the park. The batted-ball landing comes from the physics line (its own park size), so a deep fly could land past this model's wall and the outfielder ran through the fence to catch it. Pull the catch point inside the wall. */
function wallGap(pt){const p=point(pt);return wallAt(p)-Math.hypot(p.x,p.z);}
function inPark(pt,margin=2.5){const s=active;if(!s||!s.wallRadii.length||!pt)return pt;const p=point(pt),r=Math.hypot(p.x,p.z)||1,wall=wallAt(p)-margin;return r>wall?board(p.clone().multiplyScalar(wall/r)):pt;}
function carom(pt,result='2B'){const p=point(pt),r=Math.hypot(p.x,p.z)||1,wall=wallAt(p)-1.2,hit=r>wall,land=hit?p.clone().multiplyScalar(wall/r):p,stop=hit?wall-(result==='3B'?5:8):Math.min(wall-2,r+(result==='3B'?16:11));return {land:board(land),roll:board(p.clone().multiplyScalar(stop/r)),wall:hit};}
function sky(day){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,day?'#397aaa':'#050b19');g.addColorStop(.65,day?'#9cbfd3':'#172b49');g.addColorStop(1,day?'#dae0cd':'#40566b');x.fillStyle=g;x.fillRect(0,0,512,512);if(!day){x.fillStyle='#cdd9e9';for(let i=0;i<28;i++){x.globalAlpha=.08+((i*37)%20)/100;x.fillRect((i*193)%512,(i*73)%150,1,1);}}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function idle(a){return idleClip(a);}
function pose(a,name,freeze=false,options={}){if(name!==idle(a))a.faceYaw=null;return playPose(a,name,{freeze,fade:freeze?0:.12,...options});}
function roleOf(t){return /ctch/.test(t.cls)?'catcher':/bat/.test(t.cls)?'batter':/of run/.test(t.cls)?'runner':'field';}
/* 심판(사용자 11-13): 주심은 포수 뒤 타자 쪽 안쪽에서 무릎에 손을 얹고, 누심 셋은 각 베이스 뒤. 선수 목록(s.actors)과 따로 두어 점수판·이름표·점검에 섞이지 않는다 */
const UMPIRES=[{k:'home',pos:[0,0,-2.75]},{k:'first',pos:[-25.8,0,23.2]},{k:'second',pos:[4.5,0,44.5]},{k:'third',pos:[25.8,0,23.2]}]; /* 1·3루심은 베이스 뒤 파울 지역(선에서 약 1.8m 바깥). 선 위에 서면 선상 수비와 겹쳤다 */
/* 심판 동작은 모델에 들어 있는 전용 클립을 쓴다: 준비 자세에서 일어나 신호하고 다시 준비 자세로 */
const UMP_CLIP={ready:'ump_ready',strike:'ump_strike',strikeout:'ump_out_strikeout',out:'ump_out',safe:'ump_safe',foul:'ump_foul',homerun:'ump_homerun'};
const UMP_COLOR={jersey:'#1d2430',dark:'#12161d',pants:'#565c66'};
function makeUmpire(u){const s=active,o=cloneSkeleton(s.assets.player.scene),allowed=new Set(pack.gear.field.filter(n=>!/Glove|Decal|CapLogo|Ball_Grip|Bat_Grip/.test(n))),materials=new Map();if(u.k==='home'){allowed.add('Gear_CatcherMask');allowed.add('Gear_ChestProtector');} /* 주심 보호구: 마스크·가슴 보호대 */
 o.traverse(n=>{if(n.userData.cb_group)n.visible=allowed.has(n.name);if(n.isMesh){n.castShadow=false;n.receiveShadow=true;const paint=m=>{if(materials.has(m))return materials.get(m);const q=m.clone();if(q.name==='uniform_jersey')q.color.set(UMP_COLOR.jersey);else if(/pants/i.test(q.name))q.color.set(UMP_COLOR.pants);else if(['uniform_socks','cap','uniform_undershirt','piping'].includes(q.name))q.color.set(UMP_COLOR.dark);else if(/Gear_CatcherMask|Gear_ChestProtector/.test(n.name)&&q.color)q.color.multiplyScalar(.45);if(/jersey_decal|cap_logo/.test(q.name)||/Teeth/.test(n.name))n.visible=false;materials.set(m,q);return q;};n.material=Array.isArray(n.material)?n.material.map(paint):paint(n.material);}});
 const group=new T.Group();group.add(o);s.scene.add(group);group.position.set(...u.pos);const a={key:'ump_'+u.k,role:'umpire',root:group,model:o,mixer:new T.AnimationMixer(o),materials:[...materials.values()],motion:'',move:null,clips:s.assets.player.animations,updatedAt:performance.now(),ump:u};
 a.post=umpireMechanics;placeUmpire(a);return a;}
function placeUmpire(a){const s=active,u=a.ump;if(u.k==='home'){const b=[...s.actors.values()].find(x=>x.role==='batter');a.root.position.x=b?Math.sign(b.root.position.x||1)*.3:0;if(!s.incident?.party){a.root.position.z=u.pos[2];a.avoiding=false;}a.root.rotation.y=0;}else if(!a.avoiding)a.root.rotation.y=Math.atan2(-a.root.position.x,-a.root.position.z);if(!a.avoiding)a.yaw0=a.root.rotation.y;
 if(!a.call&&!a.avoiding)playPose(a,UMP_CLIP.ready,{freeze:true,fade:0});}
/* 심판 자세: 고개는 주심이면 투수(공이 오면 공), 누심이면 홈. 콜이 있으면 오른팔을 들어 올린다 */
function umpireMechanics(a){const s=active;if(!s)return;const home=a.ump.k==='home',fly=home&&s.ballMotion?.pitch&&s.ball.visible,c=a.call,x=c?(performance.now()-c.at)/c.ms:0,w=c?smooth(x/.18)*(1-smooth((x-.7)/.3)):0;
 /* 판정할 때는 플레이 쪽으로 몸을 돌린다(누심·주심의 루상 판정). 끝나면 원래 방향으로 */
 if(c?.yaw!=null&&a.yaw0!=null){let d=c.yaw-a.yaw0;d=Math.atan2(Math.sin(d),Math.cos(d));a.root.rotation.y=a.yaw0+d*smooth(x/.12)*(1-smooth((x-.8)/.2));}
 headLook(a,toModel(a,c?.at3&&w>0?c.at3.clone():fly?s.ball.position.clone():home?new T.Vector3(0,1.7,17):new T.Vector3(0,1.2,0)),1);
}
/* 누심은 선수 동선과 공이 떨어질 자리를 비켜 준다: 선수(지금 위치와 가는 곳)·타구 도착 지점이 반경 안에 들어오면 반대쪽으로 물러났다가, 지나가면 제자리로 돌아온다 */
const UMP_AVOID={radius:3.6,max:4.5,speed:4.2,arrive:.06,start:.9}; /* start: 이만큼 어긋나야 움직이기 시작(조금씩 까딱거리지 않게) */
function umpireAvoid(s,now,dt){const party=!!s.incident?.party;for(const u of [...(s.umps||[]),...(s.coaches||[])]){ /* 주루 코치도 심판처럼 공·선수를 비켜 준다(악송구를 주우러 온 1루수와 겹쳤다, 11-13) */if(u.ump.k==='home'&&!party)continue;const h=u.home||(u.home=new T.Vector3(...u.ump.pos)),P=UMP_AVOID,pos=u.root.position;let px=0,pz=0;
  const near=p=>{let dx=h.x-p.x,dz=h.z-p.z,d=Math.hypot(dx,dz);if(d>=P.radius)return;if(d<.05){d=Math.hypot(h.x,h.z)||1;dx=h.x/d;dz=h.z/d;d=0;}else{dx/=d;dz/=d;}px+=dx*(P.radius-d);pz+=dz*(P.radius-d);};
  for(const a of s.actors.values()){if(!a.root.visible)continue;near(a.root.position);if(a.move)near(a.move.to);}if(s.ballMotion&&!s.ballMotion.pitch)near(s.ballMotion.to);
  const pl=Math.hypot(px,pz),k=pl>P.max?P.max/pl:1;let tx=h.x+px*k,tz=h.z+pz*k;if(party){const hl=Math.hypot(h.x,h.z)||1;if(u.ump.k==='home'){tx=-9.5;tz=-5.5;}else{tx=h.x/hl*(hl+9);tz=h.z/hl*(hl+9);}} /* 세리머니: 심판은 모이는 자리에서 물러난다(주심은 1루 쪽 뒤로, 누심은 바깥으로) */const dx=tx-pos.x,dz=tz-pos.z,d=Math.hypot(dx,dz);
  if(u.call){if(u.avoiding)u.avoiding=false;continue;} /* 판정 중에는 그 자리에서 */
  if(d>(u.avoiding?P.arrive:P.start)){const step=Math.min(d,P.speed*dt);pos.x+=dx/d*step;pos.z+=dz/d*step;u.root.rotation.y=Math.atan2(dx,dz);if(!u.avoiding){u.avoiding=true;u.updatedAt=now;playPose(u,'jog',{loop:true,fade:.12});}advanceActor(u,now);s.dirty=true;}
  else if(u.avoiding){u.avoiding=false;u.root.rotation.y=u.yaw0=Math.atan2(-pos.x,-pos.z);u.updatedAt=now;playPose(u,u.readyClip||UMP_CLIP.ready,{freeze:true,fade:.18});s.dirty=true;}
  else if(u.blendUntil){advanceActor(u,now);s.dirty=true;}}}
function umpireRest(u){u.call=null;if(u.yaw0!=null)u.root.rotation.y=u.yaw0;playPose(u,UMP_CLIP.ready,{freeze:true,fade:0});}
/* 심판 판정 동작. 스트라이크는 주심, 아웃·세이프는 플레이(at: 월드 좌표, 없으면 지금 주목받는 야수)에 가장 가까운 심판이 그쪽으로 돌아서서 한다. 같은 판정이 잇달아 불려도 한 번만 */
function umpireCall(kind='strike',ms=0,at=null){const s=active;if(!s?.umps?.length||!UMP_CLIP[kind])return;const now=performance.now();if(kind!=='strike'&&s.umpLast&&now-s.umpLast.at<700&&s.umpLast.kind===kind)return;
 let a=s.umps.find(x=>x.ump.k==='home'),at3=null;
 if(kind==='out'||kind==='safe'||kind==='homerun'){const f=at?null:s.actors.get(s.focusKey);at3=at?new T.Vector3(at.x,1.2,at.z):f?f.root.position.clone().setY(1.2):null;if(at3){let best=1e9;for(const u of s.umps){if(kind==='homerun'&&u.ump.k==='home')continue;const d=Math.hypot(u.root.position.x-at3.x,u.root.position.z-at3.z);if(d<best){best=d;a=u;}}}}
 if(!a)return;for(const u of s.umps)if(u!==a&&u.call)umpireRest(u);
 if(a.avoiding){a.avoiding=false;a.yaw0=a.root.rotation.y;}a.yaw0=a.yaw0??a.root.rotation.y;a.updatedAt=now;const act=playPose(a,UMP_CLIP[kind],{fade:.08});ms=ms||(act?act.getClip().duration*1000:900);a.call={kind,at:now,ms,at3,yaw:at3&&Math.hypot(at3.x-a.root.position.x,at3.z-a.root.position.z)>1?Math.atan2(at3.x-a.root.position.x,at3.z-a.root.position.z):null};s.umpLast={kind,at:now};s.umpCallUntil=now+ms;s.dirty=true;}
/* 등번호(사용자 11-14): 모델의 등·가슴 번호 데칼(원래 '27' 그림)에 선수 번호를 그려 넣는다. 같은 번호·색은 한 장을 나눠 쓴다 */
function numberTexture(s,no,fill,stroke){const key=no+'|'+fill+'|'+stroke,cache=s.numberTextures||(s.numberTextures=new Map());if(cache.has(key))return cache.get(key);const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.clearRect(0,0,256,256);g.font='900 '+(String(no).length>1?150:170)+'px "Arial Black",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=16;g.strokeStyle=stroke;g.strokeText(String(no),128,134);g.fillStyle=fill;g.fillText(String(no),128,134);const tex=new T.CanvasTexture(c);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;cache.set(key,tex);s.ownedTextures.push(tex);return tex;}
/* 등 이름(사용자 11-14): 이름 데칼(원래 'PLAYER' 그림, 4:1)에 선수 이름을 그린다. 외국인 선수는 성(마지막 낱말)만 */
function nameTexture(s,name,fill,stroke){const text=String(name||'').trim();if(!text)return null;const key='n|'+text+'|'+fill+'|'+stroke,cache=s.numberTextures||(s.numberTextures=new Map());if(cache.has(key))return cache.get(key);const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');let size=84;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';do{g.font='900 '+size+'px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",Arial,sans-serif';size-=6;}while(g.measureText(text).width>440&&size>30);g.lineWidth=12;g.strokeStyle=stroke;g.strokeText(text,256,68);g.lineWidth=4;g.strokeStyle=fill;g.strokeText(text,256,68);g.fillStyle=fill;g.fillText(text,256,68); /* 글꼴이 가늘게 잡혀도 읽히도록 같은 색으로 한 번 더 두껍게 */const tex=new T.CanvasTexture(c);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;cache.set(key,tex);s.ownedTextures.push(tex);return tex;}
const lum=h=>{const c=new T.Color(h);return .2126*c.r+.7152*c.g+.0722*c.b;},hid=(id,salt)=>{const x=Math.sin((+id||0)*12.9898+salt*78.233)*43758.5453;return x-Math.floor(x);};
/* 외모(사용자 11-14): 출신 지역에 따라 피부 밝기 범위와 머리색 후보만 달리하고, 그 안에서는 선수마다 다르게 고른다(같은 선수는 늘 같다) */
function lookOf(t){const r=t.orig||'kr',a=hid(t.id,1),b=hid(t.id,2),range={kr:[.9,1.06],jp:[.9,1.06],tw:[.84,1.02],la:[.42,.86],us:[.36,1.06],au:[.8,1.08]}[r]||[.9,1.06],tone=range[0]+(range[1]-range[0])*a,light=(r==='us'||r==='au')&&tone>.85;return {tone,hair:light?['#16110c','#3b2616','#6b4a2a','#a8843f'][Math.floor(b*4)]:tone<.6?'#0c0a08':['#120e0a','#16110c','#1c140d'][Math.floor(b*3)]};}
/* 유니폼(owner 11-30: "쫄쫄이 같다·이름 번호가 이상하다·흰 바지에 긴 막대"):
   ① 좌투·좌타는 모델을 좌우 반전(scale.x=-1)해서 이름·번호 그림도 거울처럼 뒤집혔다 → 반전 선수는 그림을 미리 한 번 더 뒤집는다.
   ② 바지 옆 두꺼운 띠(Gear_Piping)는 숨긴다.
   ③ 상의·바지를 몸에서 조금 띄워(1.2·1.5cm) 헐렁하게, 움직일 때 바지 아랫단이 살짝 펄럭인다(상의는 바지에 넣은 옷이라 밑단이 바지 밖으로 비치지 않게 펄럭이지 않는다)(정점 셰이더, 화면이 다시 그려질 때만 움직인다). 데칼·허리띠·단추는 그보다 더 띄워 가려지지 않게 */
const CLOTH_T={value:0};
const CLOTH={uniform_jersey:{inf:.008,flap:0,w:'0.'},uniform_pants:{inf:.014,flap:.004,w:'clamp((.62-position.y)/.5,0.,1.)'},jersey_decal_name:{inf:.019,flap:0,w:'0.'},jersey_decal_backnum:{inf:.019,flap:0,w:'0.'},jersey_decal_frontnum:{inf:.019,flap:0,w:'0.'},jersey_decal_sleevenum:{inf:.019,flap:0,w:'0.'},belt:{inf:.024,flap:0,w:'0.'},buckle:{inf:.027,flap:0,w:'0.'},button:{inf:.016,flap:0,w:'0.'}}; /* 데칼·허리띠·단추는 상의·바지보다 충분히 더 띄운다(곡면에서 상의가 덮어 글자가 찢어져 보였다) */
function clothPatch(q){const C=CLOTH[q.name];if(!C)return;q.onBeforeCompile=sh=>{sh.uniforms.uClothT=CLOTH_T;sh.vertexShader='uniform float uClothT;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ float cw='+C.w+'; transformed+=objectNormal*('+C.inf.toFixed(4)+'+'+C.flap.toFixed(4)+'*cw*sin(uClothT*9.0+position.y*14.0+position.x*6.0)); }');};q.customProgramCacheKey=()=>'cloth:'+q.name;}
function flipTex(s,tex){if(!tex)return tex;const M=s.flipTextures||(s.flipTextures=new Map());if(M.has(tex))return M.get(tex);const c=tex.clone();c.repeat.x=-1;c.offset.x=1;c.needsUpdate=true;M.set(tex,c);(s.ownedTextures||(s.ownedTextures=[])).push(c);return c;}
function makeActor(t){const s=active,role=roleOf(t),o=cloneSkeleton(s.assets.player.scene),allowed=new Set(pack.gear[role==='runner'?'batter':role]),materials=new Map(),look=lookOf(t),mir=role==='batter'?/lhb/.test(t.cls):/lhp/.test(t.cls)||t.u?.glove==='R',fl=tex=>mir?flipTex(s,tex):tex;if(/pit/.test(t.cls)){allowed.delete('Hand_R');allowed.add('Hand_R_Ball');}allowed.delete('Gear_Piping'); /* mir: actorSide와 같은 반전 조건 */
 o.traverse(n=>{if(n.userData.cb_group)n.visible=allowed.has(n.name);if(n.isMesh){n.castShadow=role==='batter'||role==='catcher'||/pit/.test(t.cls);n.receiveShadow=true;const paint=m=>{if(materials.has(m))return materials.get(m);const q=m.clone();if(q.name==='uniform_jersey')q.color.set(t.u?.S||'#eeeeee');if(['uniform_socks','cap','helmet','uniform_undershirt','piping','batting_glove'].includes(q.name))q.color.set(t.u?.H||t.col||'#273650');if(q.name==='skin'&&t.id!=null)q.color.multiplyScalar(look.tone);if(/^hair|^stubble/.test(q.name)&&t.id!=null)q.color.set(look.hair);const light=lum(t.u?.S||'#eeeeee')>.45,ink=light?(t.u?.H||'#273650'):'#ffffff',edge=light?'#ffffff':(t.u?.H||'#10151f');let numbered=t.no!=null&&/jersey_decal_(backnum|frontnum)/.test(q.name);if(numbered){q.map=fl(numberTexture(s,t.no,ink,edge));q.needsUpdate=true;}else if(q.name==='jersey_decal_name'&&t.back){const map=nameTexture(s,t.back,ink,edge);if(map){q.map=fl(map);q.needsUpdate=true;numbered=true;}}if((/jersey_decal|cap_logo|helmet_logo/.test(q.name)&&!numbered)||/Teeth/.test(n.name))n.visible=false;clothPatch(q);materials.set(m,q);return q;};n.material=Array.isArray(n.material)?n.material.map(paint):paint(n.material);}});
 const group=new T.Group();group.add(o);/* 신장 반영(사용자 11-13): 182cm를 기준으로 몸 전체 비율만 바꾼다. 166~198cm → 0.93~1.07배 */if(t.ht)group.scale.setScalar(clamp(t.ht/182,.93,1.07));s.scene.add(group);const a={key:t.k,id:t.id,role,pitcher:/pit/.test(t.cls),root:group,model:o,mixer:new T.AnimationMixer(o),materials:[...materials.values()],uniform:JSON.stringify(t.u),motion:'',move:null,clips:s.assets.player.animations,updatedAt:performance.now(),positionLabel:t.position||t.lab||''};
 if(role==='runner')a.post=runnerMechanics;
 if(role==='batter'){
  a.post=swingMechanics;
  const right=o.getObjectByName('Bat_Grip'),left=boneByName(a,'LeftHand');
  if(right&&left){
   const leadGrip=new T.Object3D(),leadAxis=v(.73,0,-.68).normalize();
   leadGrip.quaternion.setFromUnitVectors(v(0,1,0),leadAxis);
   // The asset origin is the knob. Put the handle inside the lead glove, 7.8 cm above the knob.
   leadGrip.position.set(-.009,.084,-.009).addScaledVector(leadAxis,-.078);
   left.add(leadGrip);
   right.position.copy(RIGHT_BAT_PALM).addScaledVector(v(0,1,0).applyQuaternion(right.quaternion),-.078);
   a.leadBatGrip=leadGrip;a.buntBatGrip=right;
   a.bat=s.assets.bat.scene.clone();leadGrip.add(a.bat);
  }
  /* swing_hit_1/2 dropped from swing choices too (owner 12-02 '등 뒤를 볼 때가 있다'): measured shoulders 80-90 deg off the plain swing. */ /* batting_stance_alt disabled (owner 12-02): measured shoulders/hips about 100 deg off the plain stance, so the batter faced the catcher instead of the pitcher. Re-enable only after the clip is re-aimed */
 }
 if(role==='field'&&!a.pitcher||role==='catcher')a.post=fieldMechanics;
 if(a.pitcher){a.post=pitchMechanics;a.releaseGrip=o.getObjectByName('Ball_Grip');if(a.releaseGrip){a.heldBall=s.assets.ball.scene.clone();a.releaseGrip.add(a.heldBall);}}
 o.traverse(n=>{if(n.isBone&&/Head$/.test(n.name))a.head=n;if(n.isBone&&/LeftShoulder$/.test(n.name))a.shoulderL=n;if(n.isBone&&/RightShoulder$/.test(n.name))a.shoulderR=n;});a.gloveGrip=o.getObjectByName('Glove_Pocket');a.throwGrip=o.getObjectByName('Ball_Grip');makeLabel(s,a,t);
 a.zone=zoneOf(t);actorSide(a,t);pose(a,idle(a),true);return a;
}
// The source stance looks over the model's LEFT shoulder. Turn the chest toward
// home plate: RHB at +X faces -X; mirrored LHB at -X faces +X. Both look toward +Z.
/* 외야(보드 y<56)·내야: 준비 자세 클립을 나눈다 */
function zoneOf(t){return t.pt&&t.pt[1]<56?'of':'if';}
function actorSide(a,t){a.left=a.role==='batter'?/lhb/.test(t.cls):/lhp/.test(t.cls)||t.u?.glove==='R';a.model.scale.x=a.left?-1:1;}
function actorFacing(a){if(a.role==='batter')return a.left?Math.PI/2:-Math.PI/2;if(a.pitcher)return Math.PI;if(a.role==='catcher')return 0;return Math.atan2(-a.root.position.x,-a.root.position.z);}

/* 투구 역학 보정(교본 docs/asset-research/2026-11-12-mechanics): 클립 자세 위에 매 프레임 덧붙인다.
   - 디딤발 착지~공 놓기: 골반을 낮추고 두 다리를 2관절 IK로 원래 발 위치에 붙여 디딤 무릎을 굽힌다(착지 40~49°, 놓을 때 30~40°)
   - 착지→놓기 사이 몸통을 앞(30~33°)·글러브 쪽(21~32°)으로 기울이고, 던지는 팔 벌림을 몸통 기준 약 90°로 낮춘다
   계산은 모델 공간(좌투는 모델 좌우 반전이라 같은 식). 값은 measure로 잰 목표에 맞춘 것 */
export const PITCH_MECH={kneeFC:45,kneeRel:35,kneeBlock:20,kneeReady:25,stance:.32,stepBack:.22,fwd:28,lat:35,arm:0,stride:.07};
/* 던지는 팔 핵심 자세(교본): 몸통(Spine2) 기준. hAbd=어깨선 기준 앞(+)/뒤(-) 각도, flex=팔꿈치 굽힘, er=바깥돌림(0 팔뚝 앞, 90 위, 180 뒤).
   s=0 디딤발 착지, .81 최대 바깥돌림(MER), 1 공 놓기. 어깨 벌림은 몸통 기준 90° 유지 */
export const ARM_KEYS=[{s:0,hAbd:-20,flex:85,er:60},{s:.81,hAbd:0,flex:95,er:170},{s:1,hAbd:10,flex:25,er:100}]; /* fwd·lat는 척추 세 마디에 나눠 주므로 골반→가슴 기울기는 그보다 작게 나온다(측정으로 맞춤) */
const _q=new T.Quaternion(),_q2=new T.Quaternion(),_v=new T.Vector3(),_v2=new T.Vector3(),_m=new T.Matrix4(),AX={x:new T.Vector3(1,0,0),y:new T.Vector3(0,1,0),z:new T.Vector3(0,0,1)};
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function boneByName(a,n){a.bones=a.bones||{};return a.bones[n]||(a.bones[n]=a.model.getObjectByName('mixamorig'+n));}
function modelQ(a,b,out){out.identity();const chain=[];for(let n=b;n&&n!==a.model;n=n.parent)chain.push(n);for(let i=chain.length-1;i>=0;i--)out.multiply(chain[i].quaternion);return out;}
/* 월드 좌표→모델 좌표: 선수를 막 배치·회전한 첫 프레임에도 맞도록 부모(위치·방향) 행렬부터 갱신한다 */
function toModel(a,v){a.root.updateWorldMatrix(true,false);a.model.updateMatrixWorld(true);return a.model.worldToLocal(v);}
function modelPos(a,b,out){a.model.updateMatrixWorld(true);b.getWorldPosition(out);return a.model.worldToLocal(out);}
function rotModel(a,b,axis,deg){if(!deg)return;const P=modelQ(a,b.parent,_q2),r=_q.setFromAxisAngle(axis,deg*Math.PI/180);b.quaternion.premultiply(P.clone().invert().multiply(r).multiply(P));}
function rotModelQ(a,b,r){const P=modelQ(a,b.parent,_q2);b.quaternion.premultiply(P.clone().invert().multiply(r).multiply(P));}
function legIK(a,side,target){limbIK(a,[side+'UpLeg',side+'Leg',side+'Foot'],target);}
function limbIK(a,names,target,minIn=0){const [up,kn,ft]=names.map(n=>boneByName(a,n));if(!up||!kn||!ft)return;
 const H=modelPos(a,up,new T.Vector3()),K=modelPos(a,kn,new T.Vector3()),F=modelPos(a,ft,new T.Vector3()),l1=H.distanceTo(K),l2=K.distanceTo(F),d=clamp(H.distanceTo(target),Math.abs(l1-l2)+1e-3,l1+l2-1e-3);
 const cur=_v.copy(H).sub(K).angleTo(_v2.copy(F).sub(K)),want=Math.max(minIn,Math.acos(clamp((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1))),n=new T.Vector3().crossVectors(_v.copy(H).sub(K),_v2.copy(F).sub(K));
 if(n.lengthSq()<1e-8)n.set(1,0,0);n.normalize();rotModelQ(a,kn,new T.Quaternion().setFromAxisAngle(n,want-cur));
 const F2=modelPos(a,ft,new T.Vector3());rotModelQ(a,up,new T.Quaternion().setFromUnitVectors(F2.sub(H).normalize(),target.clone().sub(H).normalize()));}

function armKey(sv){const K=ARM_KEYS;if(sv<=K[0].s)return K[0];for(let i=1;i<K.length;i++)if(sv<=K[i].s){const A=K[i-1],B=K[i],f=smooth((sv-A.s)/(B.s-A.s));return {hAbd:A.hAbd+(B.hAbd-A.hAbd)*f,flex:A.flex+(B.flex-A.flex)*f,er:A.er+(B.er-A.er)*f};}return K[K.length-1];}
function aimBone(a,b,c,dir,w){const B=modelPos(a,b,new T.Vector3()),C=modelPos(a,c,new T.Vector3()),d=C.sub(B).normalize(),D=d.clone().lerp(dir,w).normalize();rotModelQ(a,b,new T.Quaternion().setFromUnitVectors(d,D));}
/* 투구폼별 팔 높이(몸통 기준 위팔 벌림): 다른 동작은 같고 팔 위치만 다르다(사용자 11-12) */
export const ARM_SLOT={overhand:90,three_quarter:75,sidearm:55,submarine:30};
function throwingArm(a,sv,w,style='overhand'){if(w<=0)return;const sp=boneByName(a,'Spine2'),ua=boneByName(a,'RightArm'),fa=boneByName(a,'RightForeArm'),hd=boneByName(a,'RightHand');if(!sp||!ua||!fa||!hd)return;
 const q=modelQ(a,sp,new T.Quaternion()),tX=new T.Vector3(1,0,0).applyQuaternion(q),tY=new T.Vector3(0,1,0).applyQuaternion(q),tZ=new T.Vector3(0,0,1).applyQuaternion(q),k=armKey(sv),h=k.hAbd*Math.PI/180;
 const ab=(ARM_SLOT[style]??90)*Math.PI/180,u=tX.clone().multiplyScalar(-Math.cos(h)).addScaledVector(tZ,Math.sin(h)).normalize().multiplyScalar(Math.sin(ab)).addScaledVector(tY,-Math.cos(ab)).normalize(); /* 몸통 오른쪽(-X)으로 투구폼별 각도만큼 벌림(90°=어깨 높이), 앞뒤로 hAbd */
 aimBone(a,ua,fa,u,w);
 const f0=tZ.clone().addScaledVector(u,-tZ.dot(u)).normalize(),f90=tY.clone().addScaledVector(u,-tY.dot(u)).normalize(),er=k.er*Math.PI/180,perp=f0.multiplyScalar(Math.cos(er)).addScaledVector(f90,Math.sin(er)).normalize(),fl=k.flex*Math.PI/180;
 const U=modelPos(a,fa,new T.Vector3()).sub(modelPos(a,ua,new T.Vector3())).normalize(),fd=U.multiplyScalar(Math.cos(fl)).addScaledVector(perp,Math.sin(fl)).normalize();
 aimBone(a,fa,hd,fd,w);}

function gloveTuck(a,w){if(w<=0)return;const sp=boneByName(a,'Spine2'),ua=boneByName(a,'LeftArm'),fa=boneByName(a,'LeftForeArm'),hd=boneByName(a,'LeftHand');if(!sp||!ua||!fa||!hd)return;
 const q=modelQ(a,sp,new T.Quaternion()),tX=new T.Vector3(1,0,0).applyQuaternion(q),tY=new T.Vector3(0,1,0).applyQuaternion(q),tZ=new T.Vector3(0,0,1).applyQuaternion(q);
 aimBone(a,ua,fa,tY.clone().multiplyScalar(-.75).addScaledVector(tX,.35).addScaledVector(tZ,.45).normalize(),w); /* 위팔: 몸통 옆 아래·앞으로 */
 aimBone(a,fa,hd,tX.clone().multiplyScalar(-.7).addScaledVector(tY,.45).addScaledVector(tZ,.45).normalize(),w);} /* 팔뚝: 가슴 앞으로 */
/* 세트 포지션(사용자 11-12 참고 사진): 투구판에 옆으로 서서 무릎은 살짝만 굽히고(축발 15°·앞발 12°), 두 발은 0.42m, 글러브와 공은 가슴 앞에 모으고 고개는 홈을 본다.
   투구 사이 대기 자세(pitcher_set)는 그대로, 세트 투구(stretch)는 다리를 들기 시작하면서 원래 동작으로 넘긴다 */
export const SET_POS={kneePivot:15,kneeLead:12,stance:.42,hipShare:.4,handUp:-.33,handFwd:.2,legOut:[.1,.3],handOut:[.14,.26]};
function pitcherSet(a,wl,wh){const F=bodyFrame(a),hips=boneByName(a,'Hips'),lf=boneByName(a,'LeftFoot'),rf=boneByName(a,'RightFoot');if(!F||!hips||!lf||!rf)return;const P=SET_POS,k=F.k;
 if(wl>0){const L=modelPos(a,lf,new T.Vector3()),R=modelPos(a,rf,new T.Vector3()),dir=L.clone().sub(R).setY(0),dist=dir.length();dir.normalize();const Lt=L.clone().lerp(R.clone().addScaledVector(dir,P.stance*k).setY(L.y),wl);
  {const Hm=modelPos(a,hips,new T.Vector3()),tg=R.clone().addScaledVector(dir,P.hipShare*P.stance*k),dx=(tg.x-Hm.x)*wl,dz=(tg.z-Hm.z)*wl;hips.position.x+=dx;hips.position.z+=dz;} /* 골반은 축발에서 앞발 쪽 40% 위(체중이 뒤에 조금 더) */
  let lift=Infinity;for(const [side,foot,knee] of [['Right',R,P.kneePivot],['Left',Lt,P.kneeLead]]){const up=boneByName(a,side+'UpLeg'),kn=boneByName(a,side+'Leg'),ft=boneByName(a,side+'Foot'),H=modelPos(a,up,new T.Vector3()),K=modelPos(a,kn,new T.Vector3()),Fp=modelPos(a,ft,new T.Vector3()),l1=H.distanceTo(K),l2=K.distanceTo(Fp),d=Math.sqrt(l1*l1+l2*l2+2*l1*l2*Math.cos(knee*Math.PI/180)),hz=Math.hypot(H.x-foot.x,H.z-foot.z);if(d>hz)lift=Math.min(lift,foot.y+Math.sqrt(d*d-hz*hz)-H.y);}
  if(Number.isFinite(lift)&&lift>0)hips.position.y+=lift*wl;legIK(a,'Right',R);legIK(a,'Left',Lt);}
 if(wh>0){const F2=bodyFrame(a),Ht=F2.M.clone().addScaledVector(F2.up,P.handUp*k).addScaledVector(F2.fwd,P.handFwd*k);
  for(const side of ['Left','Right']){const H0=modelPos(a,boneByName(a,side+'Hand'),new T.Vector3()),tg=Ht.clone().addScaledVector(F2.lead,(side==='Left'?.02:-.02)*k);limbIK(a,[side+'Arm',side+'ForeArm',side+'Hand'],H0.lerp(tg,wh),ELBOW_MIN_IN);armPole(a,side,F2.up.clone().multiplyScalar(-1).addScaledVector(F2.lead,side==='Left'?.35:-.35),wh);}
  const hd=boneByName(a,'Head');if(hd){const tgt=toModel(a,new T.Vector3(0,1,0));for(const [n,share] of [['Neck',.5],['Head',1]]){const b=boneByName(a,n);if(!b)continue;const Fw=new T.Vector3(0,0,1).applyQuaternion(modelQ(a,hd,new T.Quaternion())).normalize(),D=tgt.clone().sub(modelPos(a,hd,new T.Vector3())).normalize();rotModelQ(a,b,new T.Quaternion().slerpQuaternions(new T.Quaternion(),new T.Quaternion().setFromUnitVectors(Fw,Fw.clone().lerp(D,wh*.9).normalize()),share));}}}}
/* 수비 보정(사용자 11-12): 고개는 공(홈·글러브·던질 곳)을 보고, 땅볼은 글러브를 땅까지 내려 두 손으로, 뜬공도 맨손을 글러브 옆에 댄다 */
export const FIELD_MECH={groundY:.07,reach:.42,backhandSide:.3,down:[.12,.36],up:[.5,.72],bareGap:.11,flyGap:.16,bend:48,hipMin:.4,stretchUp:.12,stretchLean:22,runUp:.9,runFwd:.45,tagY:.2,tagBend:40};
function headLook(a,tgt,w,limit=true){const hd=boneByName(a,'Head');if(!hd||w<=0)return;const F=limit?bodyFrame(a):null,hp=modelPos(a,hd,new T.Vector3());let D=tgt.clone().sub(hp).normalize();
 if(F){const soft=(x,L)=>L*Math.tanh(x/L),hz=D.dot(F.fwd),hx=D.dot(F.lead),hy=D.dot(F.up),yaw=soft(Math.atan2(hx,hz),HEAD_TRACK.yaw),py=Math.atan2(hy,Math.hypot(hx,hz)),pit=py>0?soft(py,HEAD_TRACK.up):-soft(-py,HEAD_TRACK.down);D=F.fwd.clone().multiplyScalar(Math.cos(yaw)*Math.cos(pit)).addScaledVector(F.lead,Math.sin(yaw)*Math.cos(pit)).addScaledVector(F.up,Math.sin(pit)).normalize();}
 for(const [n,share] of [['Neck',.5],['Head',1]]){const b=boneByName(a,n);if(!b)continue;const Fw=new T.Vector3(0,0,1).applyQuaternion(modelQ(a,hd,new T.Quaternion())).normalize();rotModelQ(a,b,new T.Quaternion().slerpQuaternions(new T.Quaternion(),new T.Quaternion().setFromUnitVectors(Fw,Fw.clone().lerp(D,w).normalize()),share));}}
/* 주루(사용자 11-13): 달릴 때 상체를 앞으로 기울이고 고개는 진행 방향 수평. 달리는 동작이면 true */
export const RUN_MECH={lean:{run:10,run_sprint:16},leadDrop:.1,leadLean:26};
function runLean(a){if(globalThis.FO3D_RAW_CLIPS||!a.action)return false;const deg=RUN_MECH.lean[a.motion];if(!deg)return false;for(const n of ['Spine','Spine1','Spine2']){const b=boneByName(a,n);if(b)rotModel(a,b,AX.x,deg/3);}const hd=boneByName(a,'Head');if(hd)headLook(a,modelPos(a,hd,new T.Vector3()).add(new T.Vector3(0,0,10)),1);return true;}
/* 베이스 위 주자: 차렷 자세 대신 리드 자세(무릎을 굽혀 엉덩이를 낮추고 상체를 숙이며 두 팔은 앞으로 늘어뜨린다) */
function runnerMechanics(a){if(runLean(a)||globalThis.FO3D_RAW_CLIPS||!a.action||a.motion!=='idle')return;const hips=boneByName(a,'Hips'),lf=boneByName(a,'LeftFoot'),rf=boneByName(a,'RightFoot');if(!hips||!lf||!rf)return;const P=RUN_MECH,F=bodyFrame(a),k=F?.k||1,L=modelPos(a,lf,new T.Vector3()),R=modelPos(a,rf,new T.Vector3());
 hips.position.y-=P.leadDrop*k*(hips.position.y/Math.max(1e-6,modelPos(a,hips,new T.Vector3()).y)); /* 뼈 좌표 단위로 환산 */legIK(a,'Left',L);legIK(a,'Right',R);
 for(const n of ['Spine','Spine1','Spine2']){const b=boneByName(a,n);if(b)rotModel(a,b,AX.x,P.leadLean/3);}
 for(const side of ['Left','Right']){const ua=boneByName(a,side+'Arm'),fa=boneByName(a,side+'ForeArm'),hd=boneByName(a,side+'Hand');if(ua&&fa&&hd){const out=side==='Left'?.18:-.18;aimBone(a,ua,fa,new T.Vector3(out,-.9,.3).normalize(),1);aimBone(a,fa,hd,new T.Vector3(out*.5,-.85,.5).normalize(),1);}}
 const hd=boneByName(a,'Head');if(hd)headLook(a,modelPos(a,hd,new T.Vector3()).add(new T.Vector3(0,-.5,10)),1);}
function fieldMechanics(a){if(runLean(a))return;if(globalThis.FO3D_RAW_CLIPS||!a.action)return;const m=a.motion||'',t=a.action.time,P=FIELD_MECH,gh=boneByName(a,'LeftHand'),bh=boneByName(a,'RightHand'),hips=boneByName(a,'Hips'),lf=boneByName(a,'LeftFoot'),rf=boneByName(a,'RightFoot');if(!gh||!bh||!hips||!lf||!rf)return;
 const homeM=()=>toModel(a,new T.Vector3(0,1.1,0)),glove=()=>modelPos(a,gh,new T.Vector3());
 if(m==='field_slide_ground'||m==='field_slide_catch'||m==='field_dive_ground'){
  const w=smooth((t-.12)/.42),reach=new T.Vector3(.25,m==='field_slide_catch'?.75:.18,.62);
  limbIK(a,['LeftArm','LeftForeArm','LeftHand'],glove().lerp(reach,w),ELBOW_MIN_IN);
  headLook(a,reach.clone().add(new T.Vector3(0,.06,.35)),w);
  return;
 }
 if(m.startsWith('field_ready')){headLook(a,homeM(),1);return;}
 /* 포수(사용자 11-13): 고개는 투수→날아오는 공을 보고, 미트는 실제 공이 도착하는 자리로 간다(팔이 닿는 범위 안에서). 공이 없을 때(미리보기)는 클립 그대로 */
 if(a.role==='catcher'&&(m==='catcher_crouch'||m.startsWith('catch_pitch'))){const s=active,bm=s?.ballMotion,fly=bm?.pitch&&s.ball.visible;
  if(m.startsWith('catch_pitch')){if(a._mittAction!==a.action||t<(a._mittT??0)){a._mittTo=null;a._mittAction=a.action;}a._mittT=t;if(fly&&bm.to)a._mittTo=bm.to.clone();
   const sh=boneByName(a,'LeftArm'),fa=boneByName(a,'LeftForeArm');if(a._mittTo&&sh&&fa){const d=a.action.getClip().duration,ph=t/d,w=smooth(ph/CATCH_MITT.in)*(1-smooth((ph-CATCH_MITT.hold)/CATCH_MITT.out)),S=modelPos(a,sh,new T.Vector3()),arm=S.distanceTo(modelPos(a,fa,new T.Vector3()))+modelPos(a,fa,new T.Vector3()).distanceTo(glove()),tg=toModel(a,a._mittTo.clone()),g0=glove();
    tg.z=Math.max(tg.z,g0.z-.05);const r=tg.clone().sub(S);if(r.length()>arm*.94)tg.copy(S).addScaledVector(r.normalize(),arm*.94); /* 몸 앞쪽에서, 팔 길이 안에서 */
    if(w>0)limbIK(a,['LeftArm','LeftForeArm','LeftHand'],g0.lerp(tg,w),ELBOW_MIN_IN);}}
  headLook(a,toModel(a,fly?s.ball.position.clone():a._mittTo&&m.startsWith('catch_pitch')?a._mittTo.clone():new T.Vector3(0,1.7,17)),1);return;}
 if(m.startsWith('field_grounder')){const back=m.endsWith('backhand'),w=smooth((t-P.down[0])/(P.down[1]-P.down[0]))*(1-smooth((t-P.up[0])/(P.up[1]-P.up[0]))),L=modelPos(a,lf,new T.Vector3()),R=modelPos(a,rf,new T.Vector3());
  if(w>0){const F=bodyFrame(a),k=F?.k||1,lead=modelPos(a,boneByName(a,'LeftUpLeg'),new T.Vector3()).sub(modelPos(a,boneByName(a,'RightUpLeg'),new T.Vector3())).setY(0).normalize() /* 골반 좌우 축(발이 앞뒤로 엇갈려도 몸이 틀어지지 않게) */,fwd=new T.Vector3().crossVectors(lead,new T.Vector3(0,1,0)).normalize(),ground=Math.min(L.y,R.y)-.08*k,mid=L.clone().add(R).multiplyScalar(.5);
   const tg=mid.clone().addScaledVector(fwd,P.reach*k).addScaledVector(lead,back?-P.backhandSide*k:.04*k);tg.y=ground+P.groundY*k;
   /* 상체를 앞으로 숙이고(척추 3마디에 나눠), 그래도 모자라면 엉덩이를 낮추되 땅에서 0.42m 아래로는 내려가지 않는다(발은 그대로) */
   for(const n of ['Spine','Spine1','Spine2']){const b=boneByName(a,n);if(b)rotModelQ(a,b,new T.Quaternion().setFromAxisAngle(lead,P.bend/3*w*Math.PI/180));}
   const sh=boneByName(a,'LeftArm'),fa=boneByName(a,'LeftForeArm');if(sh&&fa){const S=modelPos(a,sh,new T.Vector3()),arm=S.distanceTo(modelPos(a,fa,new T.Vector3()))+modelPos(a,fa,new T.Vector3()).distanceTo(glove()),hz=Math.hypot(S.x-tg.x,S.z-tg.z),need=hz<arm*.96?tg.y+Math.sqrt((arm*.96)**2-hz*hz):tg.y+.05;if(S.y>need){const Hy=modelPos(a,hips,new T.Vector3()).y,drop=Math.min((S.y-need)*w,Math.max(0,Hy-(ground+P.hipMin*k)));hips.position.y-=drop;legIK(a,'Left',L);legIK(a,'Right',R);}}
   limbIK(a,['LeftArm','LeftForeArm','LeftHand'],glove().lerp(tg,w),ELBOW_MIN_IN);
   if(!back){const bt=tg.clone().addScaledVector(lead,-P.bareGap*k).add(new T.Vector3(0,.05*k,0));limbIK(a,['RightArm','RightForeArm','RightHand'],modelPos(a,bh,new T.Vector3()).lerp(bt,w),ELBOW_MIN_IN);}}
  /* 잡은 뒤: 두 손을 모아 가슴으로 끌어올린다 */
  const wu=smooth((t-P.up[0])/(P.up[1]-P.up[0]));if(wu>0){const g=glove(),bt=g.clone().add(new T.Vector3(0,.04,0));limbIK(a,['RightArm','RightForeArm','RightHand'],modelPos(a,bh,new T.Vector3()).lerp(bt,wu*.9),ELBOW_MIN_IN);}
  const wl=1-smooth((t-P.up[1])/.25),wi=smooth(t/P.down[1]),ahead=a.model.worldToLocal(a.model.localToWorld(modelPos(a,hips,new T.Vector3())).add(new T.Vector3(0,0,0)));{const L2=modelPos(a,lf,new T.Vector3()),R2=modelPos(a,rf,new T.Vector3()),ld=L2.clone().sub(R2).setY(0).normalize(),fw=new T.Vector3().crossVectors(ld,new T.Vector3(0,1,0)).normalize();ahead.copy(L2.add(R2).multiplyScalar(.5)).addScaledVector(fw,3);}{const g=glove(),fw2=ahead.clone().sub(g).setY(0).normalize();g.addScaledVector(fw2,.45);headLook(a,ahead.lerp(g,wi).lerp(homeM(),1-wl),1);}return;} /* 시선: 굴러오는 공(3m 앞 땅)→글러브→잡은 뒤 앞 */
 if(m==='catch_fly'||m==='catch_fly_run'||m==='catch_line_drive'||m==='catch_backhand'||m==='catch_throw'||m==='catch_stretch'){const d=a.action.getClip().duration,ph=t/d,w=smooth(ph/.25)*(1-smooth((ph-.6)/.3));
  if(w>0&&m!=='catch_stretch'&&m!=='catch_fly_run'&&m!=='catch_backhand'){const F=bodyFrame(a),k=F?.k||1,g=glove(),bt=g.clone().addScaledVector(F?F.lead:new T.Vector3(1,0,0),-P.flyGap*k).add(new T.Vector3(0,-.03*k,0));limbIK(a,['RightArm','RightForeArm','RightHand'],modelPos(a,bh,new T.Vector3()).lerp(bt,w),ELBOW_MIN_IN);}
  const sh=boneByName(a,'LeftArm'),fa=boneByName(a,'LeftForeArm');
  if(w>0&&m==='catch_stretch')for(const n of ['Spine','Spine1','Spine2']){const b=boneByName(a,n);if(b)rotModel(a,b,AX.x,P.stretchLean/3*w);} /* 상체도 송구 쪽으로 기울여 더 멀리 */
  if(w>0&&sh&&fa){const F=bodyFrame(a),k=F?.k||1,S=modelPos(a,sh,new T.Vector3()),arm=S.distanceTo(modelPos(a,fa,new T.Vector3()))+modelPos(a,fa,new T.Vector3()).distanceTo(glove());
   /* 1루수 뻗어 잡기: 글러브 팔을 송구 쪽(앞)으로 끝까지 편다 */
   if(m==='catch_stretch')limbIK(a,['LeftArm','LeftForeArm','LeftHand'],glove().lerp(S.clone().add(new T.Vector3(0,P.stretchUp,1).normalize().multiplyScalar(arm*.98)),w),ELBOW_MIN_IN);
   /* 달려가며 잡기: 글러브를 머리 위 앞으로 올린다 */
   if(m==='catch_fly_run')limbIK(a,['LeftArm','LeftForeArm','LeftHand'],glove().lerp(S.clone().add(new T.Vector3(0,P.runUp,P.runFwd).normalize().multiplyScalar(arm*.95)),w),ELBOW_MIN_IN);}
  headLook(a,glove().add(new T.Vector3(0,m==='catch_stretch'?.05:.25,m==='catch_stretch'?.4:0)),Math.max(w,.0));return;}
 /* 태그: 상체를 숙이고 글러브를 주자가 들어오는 땅 높이까지 내린다. 고개는 글러브를 본다 */
 if(m==='tag_glove'){const d=a.action.getClip().duration,ph=t/d,w=smooth(ph/.45)*(1-smooth((ph-.68)/.3)),L=modelPos(a,lf,new T.Vector3()),R=modelPos(a,rf,new T.Vector3());
  if(w>0){const F=bodyFrame(a),k=F?.k||1,lead=modelPos(a,boneByName(a,'LeftUpLeg'),new T.Vector3()).sub(modelPos(a,boneByName(a,'RightUpLeg'),new T.Vector3())).setY(0).normalize(),ground=Math.min(L.y,R.y)-.08*k,tg=glove();tg.y=ground+P.tagY*k;
   for(const n of ['Spine','Spine1','Spine2']){const b=boneByName(a,n);if(b)rotModelQ(a,b,new T.Quaternion().setFromAxisAngle(lead,P.tagBend/3*w*Math.PI/180));}
   const sh=boneByName(a,'LeftArm'),fa=boneByName(a,'LeftForeArm');if(sh&&fa){const S=modelPos(a,sh,new T.Vector3()),arm=S.distanceTo(modelPos(a,fa,new T.Vector3()))+modelPos(a,fa,new T.Vector3()).distanceTo(glove()),hz=Math.hypot(S.x-tg.x,S.z-tg.z),need=hz<arm*.96?tg.y+Math.sqrt((arm*.96)**2-hz*hz):tg.y+.05;if(S.y>need){const Hy=modelPos(a,hips,new T.Vector3()).y,drop=Math.min((S.y-need)*w,Math.max(0,Hy-(ground+P.hipMin*k)));hips.position.y-=drop;legIK(a,'Left',L);legIK(a,'Right',R);}}
   limbIK(a,['LeftArm','LeftForeArm','LeftHand'],glove().lerp(tg,w),ELBOW_MIN_IN);}
  headLook(a,glove(),1);return;}
 if(m==='throw'||m==='catcher_throw'||m==='throw_backhand_run'){const P=THROW_MECH,off=m==='catcher_throw'?CATCHER_PREP:0 /* 포수는 일어서는 0.24초 뒤부터 같은 송구 */,rel=clipEvents.throw?.release||THROW_RELEASE,fc=rel-P.stride,L=modelPos(a,lf,new T.Vector3()),R=modelPos(a,rf,new T.Vector3()),tt=t-off;
  /* 몸 회전: 내딛는 동안 옆으로 서도록 더 닫았다가(coil) 놓을 때까지 풀고, 던진 뒤엔 던지는 어깨가 앞으로 넘어간다(over). 발은 원래 자리에 둔다 */
  const yaw=-P.coil*smooth(tt/(fc*.7))*(1-smooth((tt-(fc-.04))/(rel-fc+.02)))+P.over*smooth((tt-rel)/.2)*(1-smooth((tt-rel-.45)/.3));
  if(yaw){rotModel(a,hips,AX.y,yaw);legIK(a,'Left',L);legIK(a,'Right',R);}
  /* 상체: 착지부터 던질 곳으로 숙이고 던진 뒤 절반쯤 세운다 */
  const tilt=P.fwd*smooth((tt-fc)/(rel-fc))*(1-.5*smooth((tt-rel-.3)/.4));if(tilt)for(const n of ['Spine','Spine1','Spine2']){const b=boneByName(a,n);if(b)rotModel(a,b,AX.x,tilt/3);}
  /* 던지는 팔: 투수와 같은 핵심 자세(코킹→최대 외회전→릴리스) */
  const sv=(tt-fc)/(rel-fc),w=tt<fc?smooth((tt-(fc-.15))/.15):tt<=rel+.04?1:1-smooth((tt-rel-.04)/.25);throwingArm(a,clamp(sv,0,1),w,'three_quarter');
  const hd=boneByName(a,'Head');if(hd)headLook(a,modelPos(a,hd,new T.Vector3()).add(new T.Vector3(0,0,10)),1);}}
/* 포수 미트가 공 자리로 가는 구간(동작 길이 대비): 들어감 0~30%, 72%까지 유지, 이후 25% 동안 돌아옴 */
export const CATCH_MITT={in:.3,hold:.72,out:.25};
/* 야수 송구(사용자 11-12): 착지→릴리스 0.14초, 옆으로 서는 추가 회전 50°, 던진 뒤 넘어가는 회전 20°, 상체 숙임 22° */
export const THROW_MECH={stride:.14,coil:50,over:20,fwd:22};
function pitchMechanics(a){if(!globalThis.FO3D_RAW_CLIPS&&a.action&&a.motion==='pitcher_set'){pitcherSet(a,1,1);return;}
 if(a.action&&!/^pitch/.test(a.motion||'')){fieldMechanics(a);return;}
 if(!globalThis.FO3D_RAW_CLIPS&&a.action&&/^pitch_\w+_stretch$/.test(a.motion)){const t=a.action.time,P=SET_POS;pitcherSet(a,1-smooth((t-P.legOut[0])/(P.legOut[1]-P.legOut[0])),1-smooth((t-P.handOut[0])/(P.handOut[1]-P.handOut[0])));}
 if(globalThis.FO3D_RAW_CLIPS||!a.action||!/^pitch_(overhand|three_quarter|sidearm|submarine)_(windup|stretch)$/.test(a.motion))return;if(a.action.getClip().userData?.mx)return; /* Mixamo 클립(owner 11-30)은 실제 동작이라 몸 보정을 얹지 않는다(겹치면 상체가 두 번 숙여짐) */const e=clipEvents[a.motion];if(!e?.foot_plant)return;
 const t=a.action.time,fc=e.foot_plant,rel=e.release,P=PITCH_MECH,
  leg=t<fc?smooth((t-(fc-.1))/.1):1,knee=t<rel?P.kneeFC+(P.kneeRel-P.kneeFC)*smooth((t-fc)/(rel-fc)):t<rel+.12?P.kneeRel+(P.kneeBlock-P.kneeRel)*smooth((t-rel)/.12):P.kneeBlock+(P.kneeReady-P.kneeBlock)*smooth((t-rel-.12)/.35), /* 놓은 뒤: 디딤 무릎을 펴며 버티고(20°) 수비 준비 자세(25°)로 선다 */
  tilt=t<fc?0:t<rel?smooth((t-fc)/(rel-fc)):1-smooth((t-rel)/.3), /* 놓은 뒤는 클립 자체의 팔로스루 숙임이 이어받으므로 빨리 푼다(겹치면 머리가 무릎까지 숙여짐) */arm=t<fc?0:t<rel?smooth((t-fc)/(rel-fc)):t<rel+.12?1:1-smooth((t-rel-.12)/.3);
 if(!leg&&!tilt&&!arm)return;const hips=boneByName(a,'Hips');if(!hips)return;
 const feet=['Left','Right'].map(s=>{const f=boneByName(a,s+'Foot');return f?modelPos(a,f,new T.Vector3()):null;});
 const sp=['Spine','Spine1','Spine2'].map(n=>boneByName(a,n));for(const b of sp)if(b){rotModel(a,b,AX.x,P.fwd*tilt/3);rotModel(a,b,AX.z,-P.lat*tilt/3);}
 const ra=boneByName(a,'RightArm');if(ra)rotModel(a,ra,AX.z,P.arm*arm);
 gloveTuck(a,t<fc?0:t<rel?smooth((t-fc)/(rel-fc)):1); /* 글러브 팔: 착지→놓기 사이 가슴으로 당기고 그대로 수비 준비 */
 {const sv=(t-fc)/(rel-fc),w=t<fc?smooth((t-(fc-.15))/.15):t<=rel+.04?1:1-smooth((t-rel-.04)/.25);throwingArm(a,clamp(sv,0,1),w,a.motion.match(/^pitch_(\w+?)_(windup|stretch)$/)?.[1]);} /* 던지는 팔: 착지 전 0.15초부터 핵심 자세로, 놓은 뒤 0.25초에 걸쳐 원래 팔로스루로 */
 if(feet[0]&&feet[1]&&t>=rel){ /* 마무리 발놀림(사용자 11-12: 두 발이 제자리에 있으면 안 됨): ① 뒷발이 크게 넘어와 디딤발 옆 앞에 내려서고 ② 디딤발이 뒤로 물러나 홈을 보는 수비 자세 */
  if(a._rfAction!==a.action||a._rfT==null||t<a._rfT){a._rf=[feet[0].clone(),feet[1].clone()];a._rfAction=a.action;}a._rfT=t;
  const [L0,R0]=a._rf,p=smooth((t-rel-.04)/.3),q=smooth((t-rel-.36)/.26),Rend=L0.clone().add(new T.Vector3(-P.stance,0,.12)),Lend=L0.clone().add(new T.Vector3(.04,0,-P.stepBack));
  feet[1].copy(R0).lerp(Rend,p);feet[1].y=R0.y+(Rend.y-R0.y)*p+.24*Math.sin(Math.PI*p);
  feet[0].copy(L0).lerp(Lend,q);feet[0].y=L0.y+.07*Math.sin(Math.PI*q);
  const mid=feet[0].clone().add(feet[1]).multiplyScalar(.5),wH=smooth((t-rel)/.45)*.8;hips.position.x+=(mid.x-hips.position.x)*wH;hips.position.z+=(mid.z-.05-hips.position.z)*wH;} /* 골반은 두 발 사이로 따라간다 */
 if(feet[0])feet[0].z+=P.stride*leg; /* 디딤발을 홈 쪽으로 조금 더(보폭 키의 77~85%) */
 if(leg&&feet[0]){ /* 디딤 무릎이 목표 각도가 되도록 골반 높이를 계산해 낮춘다(올리지는 않음) */const up=boneByName(a,'LeftUpLeg'),kn=boneByName(a,'LeftLeg'),ft=boneByName(a,'LeftFoot'),H=modelPos(a,up,new T.Vector3()),K=modelPos(a,kn,new T.Vector3()),F=modelPos(a,ft,new T.Vector3()),l1=H.distanceTo(K),l2=K.distanceTo(F),d=Math.sqrt(l1*l1+l2*l2+2*l1*l2*Math.cos(knee*Math.PI/180)),hz=Math.hypot(H.x-feet[0].x,H.z-feet[0].z);
  if(d>hz){const y=feet[0].y+Math.sqrt(d*d-hz*hz),drop=(t<rel?Math.max(0,H.y-y):H.y-y)*leg;hips.position.y-=drop;}} /* 놓은 뒤에는 골반을 올려(음수 drop) 쪼그려 앉지 않게 */
 if(leg)['Left','Right'].forEach((s,i)=>{if(feet[i])legIK(a,s,feet[i]);});
}

/* 타격 역학 보정(교본: 앞발 착지→임팩트 약 211ms, 앞무릎을 펴며 버팀, 머리 고정). 클립 자세 위에 매 프레임 덧붙인다 */
/* 사람 관절 가동범위: 팔꿈치는 135°까지만 굽힌다(끼인각 45° 이상) */
/* 임팩트 뒤 손 경로·배트 방향(어깨 중앙 기준 [리드, 위, 앞], 시각=임팩트 뒤 초) */
const RIGHT_BAT_PALM=v(.008,.084,-.010);
const FINISH_HANDS=[[0,[.05,-.34,.52]],[.09,[.12,-.27,.6]],[.19,[.42,-.16,.52]],[.27,[.38,.08,.4]],[.4,[.2,.3,.3]]];
const FINISH_BAT=[[0,[.3,-.05,.95]],[.09,[.75,0,.65]],[.19,[.95,.2,.1]],[.27,[.4,.85,-.2]],[.33,[.15,.85,-.45]],[.46,[-.45,-.42,-.79]]];
/* 팔꿈치 방향: 어깨-손 축을 중심으로 위팔을 돌려 팔꿈치가 pole 쪽을 향하게(손 위치는 그대로) */
function armPole(a,side,pole,w){const ua=boneByName(a,side+'Arm'),fa=boneByName(a,side+'ForeArm'),hd=boneByName(a,side+'Hand');if(!ua||!fa||!hd||w<=0)return;const S=modelPos(a,ua,new T.Vector3()),E=modelPos(a,fa,new T.Vector3()),H=modelPos(a,hd,new T.Vector3()),ax=H.sub(S).normalize(),e=E.sub(S),pe=e.addScaledVector(ax,-e.dot(ax)),pp=pole.clone().addScaledVector(ax,-pole.dot(ax));if(pe.lengthSq()<1e-8||pp.lengthSq()<1e-8)return;pe.normalize();pp.normalize();const an=Math.atan2(new T.Vector3().crossVectors(pe,pp).dot(ax),pe.dot(pp));rotModelQ(a,ua,new T.Quaternion().setFromAxisAngle(ax,an*w));}
/* 몸 좌표: 어깨선 기준 리드(앞어깨 쪽)·위·앞(가슴), 어깨 중앙 M, 체격 배율 k(어깨 너비 0.37m 기준) */
function bodyFrame(a){const lsB=boneByName(a,'LeftArm'),rsB=boneByName(a,'RightArm'),hp=boneByName(a,'Hips'),sp=boneByName(a,'Spine2');if(!lsB||!rsB||!hp||!sp)return null;const LS=modelPos(a,lsB,new T.Vector3()),RS=modelPos(a,rsB,new T.Vector3()),H=modelPos(a,hp,new T.Vector3()),S2=modelPos(a,sp,new T.Vector3()),up=S2.clone().sub(H).normalize(),lead=LS.clone().sub(RS);lead.addScaledVector(up,-lead.dot(up)).normalize();return {k:LS.distanceTo(RS)/.37,lead,up,fwd:new T.Vector3().crossVectors(lead,up).normalize(),M:LS.clone().add(RS).multiplyScalar(.5),H,S2};}
/* 몸통 단면(메시 실측: 척추 앞 0.18·뒤 0.15·옆 0.17m)+팔 두께 0.045m 타원 안으로 들어간 깊이(위팔 아래쪽·팔꿈치·아래팔·손) */
const TORSO={front:.18,back:.15,half:.17,arm:.045};
function armInBody(a,side,F){if(!F)return 0;const ua=boneByName(a,side+'Arm'),fa=boneByName(a,side+'ForeArm'),hd=boneByName(a,side+'Hand');if(!ua||!fa||!hd)return 0;const S=modelPos(a,ua,new T.Vector3()),E=modelPos(a,fa,new T.Vector3()),Hd=modelPos(a,hd,new T.Vector3()),top=F.M.clone().sub(F.H).dot(F.up);let worst=0;
 for(const P of [S.clone().lerp(E,.5),S.clone().lerp(E,.75),E,E.clone().lerp(Hd,.5),Hd]){const r=P.clone().sub(F.H),h=r.dot(F.up);if(h<0||h>top*.92)continue;const x=r.dot(F.lead),z=r.dot(F.fwd),ax=(TORSO.half+TORSO.arm)*F.k,az=((z>=0?TORSO.front:TORSO.back)+TORSO.arm)*F.k,q=Math.hypot(x/ax,z/az);if(q<1)worst=Math.max(worst,(1-q)*Math.min(ax,az));}return worst;}
/* 타자 시선(사용자 11-12): 공을 쳐다본다 — 대기 중엔 투수 릴리스 지점, 공이 오는 0.45초 동안 공 경로를 따라 임팩트 지점까지, 친 뒤엔 날아가는 공(목 가동범위 안에서) */
const HEAD_TRACK={from:new T.Vector3(0,1.85,16.8),to:new T.Vector3(0,.95,.35),flight:.45,drop:.25,stance:.6,batDir:new T.Vector3(0,0,40),batRise:9,batFlight:1.2,follow:.3,smooth:.05,maxRate:360*Math.PI/180,yaw:75*Math.PI/180,up:45*Math.PI/180,down:50*Math.PI/180};
const ELBOW_MIN_IN=45*Math.PI/180,WRIST_MIN=30*Math.PI/180,WRIST_MAX=125*Math.PI/180;
/* 배트가 몸통·머리·어깨·허벅지를 뚫지 않게: 몸을 캡슐로 보고, 겹치면 손잡이를 축으로 배트를 몸 밖으로 민다 */
function segClosest(P,A,B,out){const d=_v.copy(B).sub(A),f=clamp(_v2.copy(P).sub(A).dot(d)/Math.max(1e-9,d.lengthSq()),0,1);return out.copy(A).addScaledVector(d,f);}
function batBodyClear(a,hand,forearm){if(!a.bat||!hand)return;const P=n=>{const b=boneByName(a,n);return b?modelPos(a,b,new T.Vector3()):null;};
 const ls=P('LeftArm'),rs=P('RightArm');if(!ls||!rs)return;const k=ls.distanceTo(rs)/.33,caps=[['Hips','Spine2',.15],['Spine2','Neck',.16],['Neck','Head',.14],['LeftArm','RightArm',.08],['LeftUpLeg','LeftLeg',.09],['RightUpLeg','RightLeg',.09],['LeftArm','LeftForeArm',.055],['RightArm','RightForeArm',.055]].map(([x,y,r])=>[P(x),P(y),(r+.042)*k]).filter(c=>c[0]&&c[1]);
 const head=P('Head'),neck=P('Neck');
 if(head&&neck)caps.push([head,head.clone().addScaledVector(head.clone().sub(neck).normalize(),.14*k),.18*k]);
 const Q=new T.Vector3(),S=new T.Vector3(),fa=forearm&&boneByName(a,forearm);for(let it=0;it<12;it++){
  /* 손목 가동범위: 배트와 아래팔 사이 각은 30~125° 안에서만 */
  if(fa){const fd=modelPos(a,hand,new T.Vector3()).sub(modelPos(a,fa,new T.Vector3())).normalize(),bd=batDir(a),an=bd.angleTo(fd),lim=clamp(an,WRIST_MIN,WRIST_MAX);if(Math.abs(lim-an)>1e-3){const ax=new T.Vector3().crossVectors(fd,bd);if(ax.lengthSq()>1e-9){ax.normalize();rotModelQ(a,hand,new T.Quaternion().setFromAxisAngle(ax,lim-an));}}}
  const g=modelPos(a,a.bat,new T.Vector3()),dir=batDir(a);let worst=0,n=null,lp=0;
  for(let i=0;i<=24;i++){const l=.15+.714*i/24;S.copy(g).addScaledVector(dir,l);for(const [A,B,r] of caps){segClosest(S,A,B,Q);const dd=S.distanceTo(Q);if(r-dd>worst){worst=r-dd;n=S.clone().sub(Q).normalize();lp=l;}}}
  if(!n)return;const nd=dir.clone().multiplyScalar(lp).addScaledVector(n,worst+.01*k).normalize();rotModelQ(a,hand,new T.Quaternion().setFromUnitVectors(dir,nd));}}
function batDir(a){return v(0,1,0).applyQuaternion(modelQ(a,a.bat,new T.Quaternion()));}
export const SWING_MECH={kneeFD:30,kneeContact:12,kneeAfter:6,drift:.4,kick:.22,gather:.12,kickPeak:.5,hipLead:16,release:.06,lag:90,extendTurn:30,finishStart:.06,finishLen:.25,finishBat:.34,finishHandUp:.2}; /* kick: 레그킥 높이(m), gather: 포수 쪽으로 당기기(m), hipLead: 착지 뒤 골반이 어깨보다 먼저 더 도는 각도(°) */
/* 시선 시간 필터: 같은 시각에 여러 번 불려도 결과가 같도록 직전 '다른 시각'의 값을 기준으로 삼는다(시간이 거꾸로 가거나 0.2초 넘게 건너뛰면 새로 시작) */
function gazeFilter(a,key,t,v,step){let st=a[key];if(!st||t<st.t0||t-st.t>.2&&t!==st.t)st=a[key]={t0:t,t:t,base:null,baseT:null,d:v.clone()};if(t!==st.t){st.base=st.d;st.baseT=st.t;st.t=t;}const out=st.base&&t>st.baseT&&t-st.baseT<.2?step(st.base,t-st.baseT):v;st.d=out.clone();return out;}
/* 타자 시선은 스윙 보정과 따로 매 프레임(레그킥 중 일찍 빠져나가도 끊기지 않게) */
function batterGaze(a){if(globalThis.FO3D_RAW_CLIPS||!a.action||!a.motion.startsWith('swing'))return;const e=clipEvents[a.motion];if(!e?.contact)return;const t=a.action.time,c=e.contact,fd=e.foot_down??c-.211;
 const wh=HEAD_TRACK.stance+(1-HEAD_TRACK.stance)*smooth(t/fd);if(wh>0){/* 시선 방향은 스윙 진행에 맞춰 부드럽게: 착지→임팩트 동안 투수 쪽에서 임팩트 지점으로, 친 뒤 0.3초에 걸쳐 타구 쪽으로(실제 타구가 있으면 그 공) */
  const hw=a.model.localToWorld(modelPos(a,boneByName(a,'Head')||a.model,new T.Vector3())),dirTo=p=>p.clone().sub(hw).normalize(),sl=(A,B,f)=>A.clone().applyQuaternion(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(A,B),f));
  const Dp=dirTo(HEAD_TRACK.from),Dc=dirTo(HEAD_TRACK.to),m=active?.ballMotion,Db=m?.batted&&active.ball.visible?dirTo(active.ball.position):dirTo(HEAD_TRACK.to.clone().add(HEAD_TRACK.batDir).add(new T.Vector3(0,HEAD_TRACK.batRise,0)));
  const T1=c+HEAD_TRACK.follow,tau=fd+smooth((t-fd)/(T1-fd))*(T1-fd);let D=t<fd?Dp:tau<c?sl(Dp,Dc,(tau-fd)/(c-fd)):sl(Dc,Db,clamp((tau-c)/HEAD_TRACK.follow,0,1)); /* 착지~임팩트~타구를 한 번의 동작으로: 처음과 끝만 감속하고 임팩트에서 멈추지 않는다 */
  /* 프레임 사이 급회전 방지: 초당 HEAD_TRACK.maxRate도까지만 돈다(시간이 거꾸로 가거나 0.2초 넘게 건너뛰면 새로 시작) */
  D=gazeFilter(a,'_gaze',t,D,(p,dt)=>{const an=p.angleTo(D),lim=HEAD_TRACK.maxRate*dt;return an>lim?sl(p,D,lim/an):D;});
  const bw=hw.clone().add(D);
  /* 목 가동범위: 가슴 앞 방향에서 좌우 75°·위 45°·아래 50°까지(한계에 가까울수록 부드럽게 덜 돌아 갑자기 멈추거나 끌려가지 않게) */
  const Fb=bodyFrame(a),hdp=modelPos(a,boneByName(a,'Head')||a.model,new T.Vector3());let tgt=toModel(a,bw);if(Fb){const d=tgt.clone().sub(hdp),hz=d.dot(Fb.fwd),hx=d.dot(Fb.lead),hy=d.dot(Fb.up),soft=(x,L)=>L*Math.tanh(x/L),yaw=soft(Math.atan2(hx,hz),HEAD_TRACK.yaw),hl=Math.hypot(hx,hz),py=Math.atan2(hy,hl),pit=py>0?soft(py,HEAD_TRACK.up):-soft(-py,HEAD_TRACK.down);let dd=Fb.fwd.clone().multiplyScalar(Math.cos(yaw)*Math.cos(pit)).addScaledVector(Fb.lead,Math.sin(yaw)*Math.cos(pit)).addScaledVector(Fb.up,Math.sin(pit)).normalize();
   /* 마지막으로 0.05초 시간 평활: 임팩트 때 어깨가 홱 돌아도 고개는 끊기지 않게 */dd=gazeFilter(a,'_gaze2',t,dd,(p,dt)=>p.clone().lerp(dd,1-Math.exp(-dt/HEAD_TRACK.smooth)).normalize());
   tgt=hdp.clone().add(dd);}for(const [n,share] of [['Neck',.5],['Head',1]]){const b=boneByName(a,n),hd=boneByName(a,'Head');if(!b||!hd)continue;const F=new T.Vector3(0,0,1).applyQuaternion(modelQ(a,hd,new T.Quaternion())).normalize(),D=tgt.clone().sub(modelPos(a,hd,new T.Vector3())).normalize();rotModelQ(a,b,new T.Quaternion().slerpQuaternions(new T.Quaternion(),new T.Quaternion().setFromUnitVectors(F,F.clone().lerp(D,wh).normalize()),share));}}}
/* 번트(사용자 11-13): 배트를 가슴 아래 높이에서 홈플레이트 위로 수평에 가깝게 내밀고 두 손으로 잡는다. 고개는 투수·공을 본다 */
export const BUNT_MECH={in:[.3,.6],out:[1.3,1.6],knob:[.3,-.3,.12],dir:[.12,.1,1],grip:.42};
/* 어깨 높이 맞추기: 모션캡처에서 옮긴 클립은 쇄골을 들어 올려 어깨가 귀 쪽으로 솟는다(번트는 목 위 5cm, 다른 클립은 목 아래 8cm). 어깨 관절을 목 아래 SHOULDER_DROP으로 내린다 */
const SHOULDER_DROP=.083;
function relaxShoulders(a){const sp=boneByName(a,'Spine2'),nk=boneByName(a,'Neck');if(!sp||!nk)return;const N=modelPos(a,nk,new T.Vector3()),u=N.clone().sub(modelPos(a,sp,new T.Vector3())).normalize(),ls=boneByName(a,'LeftArm'),rs=boneByName(a,'RightArm');if(!ls||!rs)return;const k=modelPos(a,ls,new T.Vector3()).distanceTo(modelPos(a,rs,new T.Vector3()))/.37;
 for(const side of ['Left','Right']){const cl=boneByName(a,side+'Shoulder'),ar=boneByName(a,side+'Arm');if(!cl||!ar)continue;const C=modelPos(a,cl,new T.Vector3()),A=modelPos(a,ar,new T.Vector3()),h=A.clone().sub(N).dot(u),tg=A.addScaledVector(u,-SHOULDER_DROP*k-h);aimBone(a,cl,ar,tg.sub(C).normalize(),1);}}
function buntMechanics(a){if(globalThis.FO3D_RAW_CLIPS||!a.action||a.motion!=='bunt')return false;if(a.action.getClip().userData?.mx)return true; /* Mixamo 번트(owner 11-30): 몸 보정 없이 그대로 */relaxShoulders(a);const P=BUNT_MECH,t=a.action.time,w=smooth((t-P.in[0])/(P.in[1]-P.in[0]))*(1-smooth((t-P.out[0])/(P.out[1]-P.out[0]))),hand=boneByName(a,'RightHand'),F=bodyFrame(a);
 if(w>0&&hand&&F&&a.bat){const k=F.k,K=F.M.clone().add(new T.Vector3(...P.knob).multiplyScalar(k));limbIK(a,['RightArm','RightForeArm','RightHand'],modelPos(a,hand,new T.Vector3()).lerp(K,w),ELBOW_MIN_IN);
  const bd=batDir(a),want=new T.Vector3(...P.dir).normalize();rotModelQ(a,hand,new T.Quaternion().setFromUnitVectors(bd,bd.clone().lerp(want,w).normalize()));
  const lh=boneByName(a,'LeftHand');if(lh){const g=modelPos(a,a.bat,new T.Vector3()),tg=g.addScaledVector(batDir(a),P.grip*k);limbIK(a,['LeftArm','LeftForeArm','LeftHand'],modelPos(a,lh,new T.Vector3()).lerp(tg,w),ELBOW_MIN_IN);}} /* 왼손이 배트를 잡으므로 배트–몸 충돌 밀어내기는 쓰지 않는다(잡은 팔을 장애물로 보고 배트를 세워 버림) */
 const s=active,fly=s?.ballMotion?.pitch&&s.ball.visible;headLook(a,toModel(a,fly?s.ball.position.clone():new T.Vector3(0,1.7,17)),1);return true;}
function batterReady(a){
 if(globalThis.FO3D_RAW_CLIPS||!a.action)return;
 const stance=a.motion.startsWith('batting_stance'),e=clipEvents[a.motion];
 if(!stance&&(!a.motion.startsWith('swing')||!e?.contact))return;
 const plant=stance?0:(e.foot_down??e.contact-.211);
 const w=stance?1:1-smooth((a.action.time-(plant-.15))/.28);
 if(!w)return;
 const hips=boneByName(a,'Hips'),spine=boneByName(a,'Spine'),neck=boneByName(a,'Neck');
 if(hips&&spine&&neck){
  const up=modelPos(a,neck,new T.Vector3()).sub(modelPos(a,hips,new T.Vector3())).normalize(),vertical=v(0,1,0);
  const tilt=up.angleTo(vertical),limit=18*Math.PI/180;
  if(tilt>limit){
   const lift=new T.Quaternion().setFromUnitVectors(up,vertical);
   rotModelQ(a,spine,new T.Quaternion().slerp(lift,w*(1-limit/tilt)));
  }
 }
 // These clips have different authored head directions. Aim at the same mound early in each motion.
 headLook(a,toModel(a,HEAD_TRACK.from.clone()),w,false);
}
function swingMechanics(a){
 if(runLean(a))return;
 if(a.bat){
  const grip=a.motion==='bunt'?a.buntBatGrip:a.leadBatGrip;
  if(a.bat.parent!==grip)grip.add(a.bat);
 }
 if(buntMechanics(a))return;
 swingBody(a);batterGaze(a);
 batterReady(a);
 if(!a.bat||globalThis.FO3D_RAW_CLIPS)return;
 const contact=clipEvents[a.motion]?.contact;
 const support=a.motion.startsWith('batting_stance')?1:contact==null?0:1-smooth((a.action.time-contact)/.08);
 if(a.motion.startsWith('batting_stance')||a.motion.startsWith('swing')){
  const hand=boneByName(a,'LeftHand');
  if(support>0)supportBat(a,support);
  batBodyClear(a,hand,a.motion.startsWith('swing')&&!a.action.getClip().userData?.mx?'LeftForeArm':null);
 }
 if(support>0)supportBat(a,support);
}
function supportBat(a,weight){
 const hand=boneByName(a,'RightHand');
 const batQ=modelQ(a,a.bat,new T.Quaternion()),handQ=modelQ(a,hand,new T.Quaternion());
 const axis=v(0,1,0).applyQuaternion(batQ),rightAxis=v(0,1,0).applyQuaternion(a.buntBatGrip.quaternion).applyQuaternion(handQ);
 const gripQ=new T.Quaternion().setFromUnitVectors(rightAxis,axis).multiply(handQ);
 const wrist=modelPos(a,a.bat,new T.Vector3()).addScaledVector(axis,.145).sub(RIGHT_BAT_PALM.clone().applyQuaternion(gripQ));
 const current=modelPos(a,hand,new T.Vector3());
 limbIK(a,['RightArm','RightForeArm','RightHand'],current.lerp(wrist,weight),ELBOW_MIN_IN);
 // Keep the trail elbow on the outside of the handle when both hands share the bat.
 const shoulder=modelPos(a,boneByName(a,'RightArm'),new T.Vector3());
 const elbow=modelPos(a,boneByName(a,'RightForeArm'),new T.Vector3());
 const knob=modelPos(a,a.bat,new T.Vector3()),barrel=knob.clone().addScaledVector(axis,.864);
 const lower=knob.clone().addScaledVector(axis,.16),near=new T.Vector3();
 let gap=Infinity;
 for(let i=0;i<=6;i++){
  const point=elbow.clone().lerp(shoulder,i/6);
  gap=Math.min(gap,point.distanceTo(segClosest(point,lower,barrel,near)));
 }
 if(gap<.12)armPole(a,'Right',axis.clone().negate(),weight*smooth((.12-gap)/.04));
 const localQ=modelQ(a,hand.parent,new T.Quaternion()).invert().multiply(gripQ);
 hand.quaternion.slerp(localQ,weight);
}
function swingBody(a){if(globalThis.FO3D_RAW_CLIPS||!a.action||!a.motion.startsWith('swing')||a.action.getClip().userData?.mx)return;const e=clipEvents[a.motion];if(!e?.contact)return;
 const t=a.action.time,c=e.contact,fd=e.foot_down??c-.211,P=SWING_MECH,w=smooth((t-(fd-.06))/.06),k0=.22,kick=t>k0&&t<fd?Math.sin(Math.PI*(t-k0)/(fd-k0)):0;if(!w&&!kick)return;
 const hips=boneByName(a,'Hips');if(!hips)return;const feet=['Left','Right'].map(s=>{const f=boneByName(a,s+'Foot');return f?modelPos(a,f,new T.Vector3()):null;});
 if(kick&&feet[0]){const pk=Math.sin(Math.PI*clamp((t-k0)/((fd-k0)*2*P.kickPeak),0,1)/1);feet[0].y+=P.kick*kick;feet[0].x-=P.gather*Math.sin(Math.PI*clamp((t-k0)/(fd-k0),0,1));legIK(a,'Left',feet[0]);if(!w)return;} /* 레그킥: 앞무릎을 끌어올리며 포수 쪽으로 당겼다가 투수 쪽으로 내딛는다(사용자 11-12) */
 {const h=t<fd?0:t<c?P.hipLead*Math.sin(Math.PI*clamp((t-fd)/(c-fd),0,1)*.5+0):P.hipLead*(1-smooth((t-c)/.12));if(h){rotModel(a,hips,AX.y,h);const sp=boneByName(a,'Spine');if(sp)rotModel(a,sp,AX.y,-h);}} /* 골반 먼저: 착지 뒤 골반만 더 열고 위 몸통은 남겨 꼬임을 키웠다가, 임팩트 무렵 풀며 어깨·팔·배트가 따라 돈다 */
 if(t>=fd){const hd=boneByName(a,'Head'),hp=hd?modelPos(a,hd,new T.Vector3()):null;if(a._sfAction!==a.action||a._sfT==null||t<a._sfT){a._sfHead=hp?.x;a._sfAction=a.action;}a._sfT=t;if(hp&&a._sfHead!=null)hips.position.x-=(hp.x-a._sfHead)*(1-P.drift);} /* 머리 고정: 착지 순간 머리 위치에서 투수 쪽(모델 +X)으로 쏠린 만큼의 60%를 몸 전체로 되돌린다 */
 const knee=t<c?P.kneeFD+(P.kneeContact-P.kneeFD)*smooth((t-fd)/(c-fd)):P.kneeContact+(P.kneeAfter-P.kneeContact)*smooth((t-c)/.15);
 if(feet[0]){const up=boneByName(a,'LeftUpLeg'),kn=boneByName(a,'LeftLeg'),ft=boneByName(a,'LeftFoot'),H=modelPos(a,up,new T.Vector3()),K=modelPos(a,kn,new T.Vector3()),F=modelPos(a,ft,new T.Vector3()),l1=H.distanceTo(K),l2=K.distanceTo(F),d=Math.sqrt(l1*l1+l2*l2+2*l1*l2*Math.cos(knee*Math.PI/180)),hz=Math.hypot(H.x-feet[0].x,H.z-feet[0].z);
  if(d>hz){const y=feet[0].y+Math.sqrt(d*d-hz*hz);hips.position.y-=(H.y-y)*w;}}
 ['Left','Right'].forEach((s,i)=>{if(feet[i])legIK(a,s,feet[i]);});
 /* 배트 늦게 따라오기(사용자 11-12): 착지 순간 배트 방향(뒤로 눕힌 상태)을 잡아 두어 골반·몸통이 도는 동안 배트가 약 90° 뒤에 남고, 임팩트 0.06초 전부터 0.05초 사이에 풀려 한 번에 돈다 */
 const hand=boneByName(a,'LeftHand');if(a.bat&&hand&&t>=fd){const bd=batDir(a);if(a._sbAction!==a.action||a._sbT==null||t<a._sbT){a._sbDir=bd.clone();a._sbAction=a.action;}a._sbT=t;
  const wl=smooth((t-fd)/.05)*(1-smooth((t-(c-P.release))/(P.release-.01)));if(wl>0){/* 배트는 골반선보다 약 90° 뒤에 남는다(사용자 11-12): 착지 때의 눕힌 높이는 유지하고, 수평 방향만 골반선 기준 P.lag도 뒤로 */
   const lu=boneByName(a,'LeftUpLeg'),ru=boneByName(a,'RightUpLeg');let want=a._sbDir;if(lu&&ru){const hl=modelPos(a,lu,new T.Vector3()).sub(modelPos(a,ru,new T.Vector3())),hy=Math.atan2(hl.x,hl.z),sy=Math.atan2(a._sbDir.x,a._sbDir.z);let rel=sy-hy;rel=Math.atan2(Math.sin(rel),Math.cos(rel));const lim=P.lag*Math.PI/180,ry=hy+Math.sign(rel||1)*Math.min(Math.abs(rel),lim),h=Math.hypot(a._sbDir.x,a._sbDir.z);want=new T.Vector3(Math.sin(ry)*h,a._sbDir.y,Math.cos(ry)*h).normalize();}
   rotModelQ(a,hand,new T.Quaternion().setFromUnitVectors(bd,bd.clone().lerp(want,wl).normalize()));}}
 /* 임팩트 뒤(사용자 11-12): 팔꿈치만 접히지 않고 두 팔을 쭉 뻗어 투수 쪽(반대편)으로 끌고 나간 뒤 앞어깨 위로 올라가 마무리.
    뻗는 동안 가슴이 손 쪽을 보도록 윗몸을 더 돌리고(팔이 가슴을 가로지르지 않게), 손 경로·배트 방향은 몸 좌표로 정한다 */
 const fs=t-c;if(fs>0){const tw=P.extendTurn*smooth(fs/.12),s1=boneByName(a,'Spine1');if(s1&&tw>0){const f0=bodyFrame(a);if(f0)rotModelQ(a,s1,new T.Quaternion().setFromAxisAngle(new T.Vector3().crossVectors(f0.fwd,f0.lead).normalize(),tw*Math.PI/180));}
  const F=bodyFrame(a);if(F){const {k,lead,up,fwd,M}=F,V=(l,u,f)=>lead.clone().multiplyScalar(l).addScaledVector(up,u).addScaledVector(fwd,f);
   const key=(K,x)=>{if(x<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(x<=K[i][0]){const f=smooth((x-K[i-1][0])/(K[i][0]-K[i-1][0]));return K[i-1][1].map((v,m)=>v+(K[i][1][m]-v)*f);}return K[K.length-1][1];};
   const Ht=M.clone().add(V(...key(FINISH_HANDS,fs)).multiplyScalar(k)),wf=smooth(fs/.04);
   for(let it=0;it<6;it++){let push=0;
    for(const side of ['Right','Left']){const H0=modelPos(a,boneByName(a,side+'Hand'),new T.Vector3());limbIK(a,[side+'Arm',side+'ForeArm',side+'Hand'],H0.lerp(Ht,wf),ELBOW_MIN_IN);armPole(a,side,side==='Right'?V(0,-.5,1):V(.5,-1,.2),wf);push=Math.max(push,armInBody(a,side,bodyFrame(a)));}
    if(push<=.005*k)break;Ht.addScaledVector(fwd,push+.01*k);}
   if(a.bat&&hand){const bd=batDir(a),want=V(...key(FINISH_BAT,fs)).normalize(),wb=smooth((fs-.01)/.05);if(wb>0)rotModelQ(a,hand,new T.Quaternion().setFromUnitVectors(bd,bd.clone().lerp(want,wb).normalize()));}}}
 /* 스윙 전체: 팔꿈치·아래팔이 몸통 안으로 들어가면 어깨-손 축으로 팔꿈치를 바깥으로 돌린다(손·그립은 그대로) */
 for(const side of ['Left','Right'])for(let it=0;it<5;it++){const Fb=bodyFrame(a);if(!Fb||armInBody(a,side,Fb)<=.003*Fb.k)break;armPole(a,side,Fb.fwd.clone().addScaledVector(Fb.lead,side==='Left'?.6:-.6).addScaledVector(Fb.up,-.4),.4);}
 /* 시선: 착지부터 임팩트 지점을 보고, 친 뒤 0.2초까지 그 자리를 본다 */
}
// Pitch clips already contain the sideways set, hip rotation and head tracking.
// A fixed root aims their +Z delivery toward home; rotating it again twists the form.
function poseWorld(a,now){if(a.pitcher&&a.motion.startsWith('pitch_'))a.root.rotation.y=Math.PI;}
function clearActor(a){a.label?.remove();a.labelLine?.remove();a.mixer.stopAllAction();a.mixer.uncacheRoot(a.model);const skeletons=new Set();a.model.traverse(n=>{if(n.isSkinnedMesh)skeletons.add(n.skeleton);});skeletons.forEach(s=>s.dispose());a.root.removeFromParent();a.materials.forEach(m=>m.dispose());}
function scoreboard(data){const s=active;if(!s?.screen)return;s.boardData=s.screen.update(data);s.dirty=true;}
function cancelMotion(){const s=active;if(!s)return;resetStandReaction(s.visibility);if(s.bench?.cheer){const side=s.bench.cheer.side;s.bench.cheer=null;s.bench.place(side);}for(const p of s.props||[])p.object.removeFromParent();s.props=[];s.incident=null;s.ballMotion=null;s.contactPoint=null;s.receiver=null;s.thrower=null;s.ball.visible=false;s.cameraMode='pitch';s.follow=null;s.followRunner=null;s.followDelay=0;s.cameraHoldUntil=0;s.focusKey=null;if(s.ring)s.ring.visible=false;s.landing=null;s.nextBatted=null;if(s.landingRing)s.landingRing.visible=false;if(s.landingLabel)s.landingLabel.hidden=true;for(const a of s.actors.values()){a.move=null;a.leaveAt=0;a.leaveThen=null;a.noLabel=false;a.root.visible=true;a.highlight=null;if(a.labelRole)a.labelRole.textContent=a.positionLabel;if(a.bat)a.bat.visible=true;if(a.heldBall)a.heldBall.visible=true;if(a.caughtBall)a.caughtBall.visible=false;pose(a,idle(a),true,{fade:0});}}
function resize(){const s=active;if(!s)return;const r=s.host.getBoundingClientRect();if(!r.width||!r.height)return;s.renderer.setSize(r.width,r.height,false);s.camera.aspect=r.width/r.height;s.camera.fov=r.width/r.height<1?65:46;s.camera.updateProjectionMatrix();s.dirty=true;}
/* 걸리면 끝없이 기다리지 않는다(카페 제보 11-06: 안드로이드·PC에서 로딩 막대가 중간에 멈춤). hard는 실패로 기본 중계, soft는 그냥 넘어간다 */
/* 3D를 못 띄운 이유를 한 줄로(사용자 11-17): 예전엔 무엇이든 '파일을 불러오지 못해'로만 보였다 */
const SUFFIX=' 지금은 기본 중계로 표시 중입니다.';
function reasonText(f){const sec=Math.round((f.ms||LOAD_MS())/1000),mb=f.mb?` · ${f.mb} 받음`:'',st=f.status?` · 응답 ${f.status}`:'';
 switch(f.kind){
 case 'timeout':return f.stage==='download'?`3D 파일 받기가 오래 걸려(${sec}초) 멈췄습니다 — 느린 연결${mb}.`:`3D 준비가 오래 걸려(${sec}초) 멈췄습니다 — 기기가 느리거나 바쁩니다.`;
 case 'offline':return `3D 파일을 받지 못했습니다(인터넷 연결 끊김)${mb}.`;
 case 'stale':return `게임이 새 버전으로 업데이트되어 이 화면이 찾는 3D 파일이 없습니다${st}. 새로고침하면 3D로 볼 수 있습니다.`;
 case 'http':case 'network':return `3D 파일을 받지 못했습니다(연결 끊김 또는 업데이트 직후 — 새로고침 권장)${st}${mb}.`;
 case 'memory':return '기기 그래픽 오류: 메모리가 부족해 3D 경기장을 열지 못했습니다. 다른 탭·앱을 닫고 다시 시도해 보세요.';
 case 'context':case 'webgl':return '기기 그래픽 오류: 그래픽 메모리가 부족하거나 그래픽 연결(WebGL)이 끊겨 3D를 멈췄습니다.';
 case 'shader':return '기기 그래픽 오류: 이 기기에서 3D 그림 프로그램(셰이더)을 만들지 못했습니다.';
 case 'parse':return '3D 파일을 열지 못했습니다(파일 손상 또는 기기 메모리 부족).';
 default:return `3D 경기장을 준비하다 오류가 났습니다(${(f.msg||'원인 모름').slice(0,60)}).`;}}
async function failed(host,e,renderer){const f={...(e?.fo3d||{}),stage,msg:String(e?.message||e||'').slice(0,100)};let kind=f.kind;
 if(!kind||kind==='abort'){try{if(renderer?.getContext().isContextLost())kind='context';}catch(x){}if(!kind||kind==='abort')kind=shaderBad?'shader':e instanceof RangeError||/out of memory|allocation failed/i.test(f.msg)?'memory':/webgl|context/i.test(f.msg)?'webgl':'unknown';}
 f.kind=kind;if(stage==='download'&&Object.values(got).some(n=>n>0))f.mb=received();if(kind==='http'&&f.status===404)f.reload=true;
 if(stage==='download'||stage==='parse')resetLoad();
 fallback(host,reasonText(f)+SUFFIX,f);
 /* 해시 붙은 파일이 404·연결 실패면 배포가 바뀌었는지 release.json으로 확인(사이트판만, 같은 함수를 3D 지연 로더가 둔다) */
 if(kind==='http'&&f.status===404||kind==='network'){const stale=await waitMax(Promise.resolve(globalThis.fo3dStale?.()).catch(()=>false),4000,true);if(stale&&host.dataset.fail===kind&&host.dataset.state==='fallback'&&!active?.ready){const g={...f,kind:'stale',reload:true};fallback(host,reasonText(g)+SUFFIX,g);}}}
const waitMax=(p,ms,soft)=>Promise.race([p,new Promise((ok,no)=>setTimeout(()=>soft?ok():no(failTag(new Error('3D 준비 시간 초과'),'timeout',{ms})),ms))]);
async function mount(host,options={}){
 if(active?.host===host&&active.ready)return true;
 const initial=pendingData;dispose();shaderBad=null;stage='renderer';const bg=!!(options.background||host.dataset.bg)&&host.dataset.state==='fallback'; /* bg: 기본 중계를 계속 보여 주며 뒤에서 3D를 준비(다시 시도·12초 뒤 2D 시작) */ /* 렌더러(WebGL 캔버스)는 한 번 만들어 경기마다 다시 쓴다: 아이패드 사파리는 경기마다 새 컨텍스트를 만들면 메모리가 쌓여 선수가 검게 깨진다(사용자 11-09) */let renderer=shared?.renderer;const reused=!!renderer;if(!renderer){try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});}catch(e){fallback(host,'기기 그래픽 오류: 브라우저에서 3D 그래픽(WebGL)을 시작하지 못했습니다.'+SUFFIX,{kind:'webgl',stage,msg:String(e?.message||e).slice(0,100)});return false;}}
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');try{globalThis.__fo3dGpu=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)).slice(0,60):'unknown';}catch(e){}const _gl=0,software=debug&&/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
 if(!reused&&software&&!navigator.webdriver){try{renderer.dispose();renderer.forceContextLoss?.();}catch(e){}fallback(host,/basic render/i.test(globalThis.__fo3dGpu||'')?'윈도우가 그래픽 카드 대신 기본 화면 드라이버(Microsoft Basic Render Driver)를 쓰고 있어 3D 대신 기본 중계로 봅니다. 그래픽 카드 드라이버(NVIDIA·AMD·인텔)를 설치·업데이트하거나, 원격 데스크톱·가상 PC가 아닌 곳에서 열면 3D로 볼 수 있습니다.':'그래픽 가속이 꺼져 있어(소프트웨어 렌더링) 3D 대신 기본 중계로 봅니다. 브라우저 설정에서 하드웨어 가속을 켜면 3D로 볼 수 있습니다.',{kind:'software',stage,msg:globalThis.__fo3dGpu});return false;} /* 사용자 제보 11-06: Microsoft Basic Render Driver에서 3D가 화면을 붙잡아 나가기도 안 됨. 점검 자동화(webdriver)는 소프트웨어로도 3D를 돈다 */if(!reused){shared={renderer};const c=renderer.domElement;c.addEventListener('webglcontextlost',()=>{if(shared?.renderer===renderer)shared=null;const h=active?.renderer===renderer?active.host:null;if(h){dispose();fallback(h,reasonText({kind:'context'})+' 3D 다시 시도를 누르면 새로 엽니다.'+SUFFIX,{kind:'context',stage});}try{renderer.dispose();}catch(e){}});renderer.debug.onShaderError=(g,program,vs,fs)=>{const log=[g.getProgramInfoLog(program),g.getShaderInfoLog(vs),g.getShaderInfoLog(fs)].map(x=>String(x||'').trim()).filter(Boolean).join(' | ').slice(0,200);shaderBad=log||'link';console.error('THREE.WebGLProgram: Shader Error',log);};} /* 셰이더 실패는 원인(기기 그래픽 오류)으로 남긴다 */ /* 컨텍스트를 잃으면 이 렌더러는 버리고, 다음 중계·다시 시도에서 새로 만든다 */renderer.setPixelRatio(Math.min(devicePixelRatio||1,1));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=options.day?1:.95;renderer.shadowMap.enabled=innerWidth>700&&!software;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.3,700),s={host,renderer,scene,camera,actors:new Map(),ready:false,frame:0,last:performance.now(),day:!!options.day,ballMotion:null,cameraMode:'pitch',software:!!software,follow:null,fieldShots:0,dirty:true,cameraFrames:0,desired:initial,props:[],incident:null,nextBatted:null,landing:null,landingSurfaces:[],wallRadii:[],thrower:null,receiver:null,labels:null,labelAt:0,renderFrames:0,events:[],customMaterials:[],ownedTextures:[]};active=s;host.appendChild(renderer.domElement);delete host.dataset.fail;delete host.dataset.reload;if(bg){host.dataset.bg='1';status('3D 경기장을 다시 불러오고 있습니다 · 그동안 기본 중계로 봅니다');}else{host.dataset.state='loading';host.parentElement.dataset.renderer='loading';}const labels=document.createElement('div');labels.className='cs-3d-labels';host.append(labels);s.labels=labels;const labelLines=document.createElementNS('http://www.w3.org/2000/svg','svg');labelLines.classList.add('cs-name-leaders');labels.append(labelLines);s.labelLines=labelLines;resize();s.resizeObserver=new ResizeObserver(resize);s.resizeObserver.observe(host);
 const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer),env=pmrem.fromScene(room,.04);scene.environment=env.texture;pmrem.dispose();room.dispose();s.env=env;scene.environmentIntensity=s.day?.65:.35;scene.background=sky(s.day);s.ownedTextures.push(scene.background);scene.fog=new T.Fog(s.day?0xa6becd:0x1c3048,170,430);
 scene.add(new T.HemisphereLight(s.day?0xd9ebff:0xc6d8ff,0x4b4a35,s.day?1.1:.65));const light=new T.DirectionalLight(s.day?0xfff3d9:0xf4f5ff,s.day?2:2.6);light.position.set(-35,70,-40);light.castShadow=true;Object.assign(light.shadow.camera,{left:-42,right:42,top:52,bottom:-35,near:1,far:200});light.shadow.mapSize.set(1024,1024);light.shadow.bias=-.00025;light.shadow.normalBias=.035;scene.add(light);s.light=light;
 if(!s.day){for(const [x,z]of [[-70,45],[70,45],[0,120]]){const l=new T.DirectionalLight(0xc5d8ff,1.25);l.position.set(x,60,z);l.target.position.set(0,0,30);scene.add(l,l.target);}}
 try{s.assets=await waitMax(load(renderer),LOAD_MS());if(active!==s)return false;stage='build';const scenery=[];
 for(const name of ['field','stadium']){const o=s.assets[name].scene.clone();const tuned=new Map();o.traverse(n=>{if(!n.isMesh)return;n.receiveShadow=true;n.castShadow=/Dugout|Mound/.test(n.name);if(/Dugout/.test(n.name))(s.dugouts=s.dugouts||[]).push(n);const apply=m=>{if(tuned.has(m))return tuned.get(m);const q=m.clone();const patch=tuneParkMaterial(q);if(patch)q.onBeforeCompile=patch;s.customMaterials.push(q);tuned.set(m,q);return q;};n.material=Array.isArray(n.material)?n.material.map(apply):apply(n.material);
 // Keep the infield layers separated even at the broadcast camera's far plane.
 if(name==='field'&&['Dirt','Dirt_Cutouts','WarningTrack'].includes(n.name))n.position.y+=.018;if(n.name==='Grass_Infield')n.position.y+=.04;if(n.name==='Chalk')n.position.y+=.06;
 if(n.name==='Bowl')s.landingSurfaces.push(n);
 if(n.name==='Wall_Padding'){n.updateWorldMatrix(true,false);const a=n.geometry.attributes.position,p=new T.Vector3();for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld);const angle=Math.atan2(p.x,p.z);if(p.z>35&&Math.abs(angle)<Math.PI/4){const bin=Math.round(angle*180/Math.PI)+45;s.wallRadii[bin]=Math.max(s.wallRadii[bin]||0,Math.hypot(p.x,p.z));}}}
 if(n.name==='BackstopNetting')n.visible=false;
 if(/^LightTower_/.test(n.name)){n.position.y*=.55;n.scale.y*=.55;}
 if(n.name==='Scoreboard_Screen'){n.updateWorldMatrix(true,false);s.boardCenter=n.getWorldPosition(new T.Vector3());s.boardNormal=new T.Vector3().fromBufferAttribute(n.geometry.attributes.normal,0).transformDirection(n.matrixWorld);if(s.boardNormal.dot(v(-s.boardCenter.x,0,-s.boardCenter.z))<0)s.boardNormal.negate();s.screen=createScoreboard(()=>{s.dirty=true;});const tx=s.screen.texture;s.board=tx;s.boardCanvas=s.screen.canvas;s.ownedTextures.push(tx);const m=new T.MeshBasicMaterial({map:tx});s.customMaterials.push(m);n.material=m;}
 });scene.add(o);scenery.push(o);}
 s.visibility=indexStands(scenery);try{s.bench=createBench(scene,s.assets.player);}catch(e){s.bench=null;console.warn('bench',e);}
 s.ball=new T.Group();const real=s.assets.ball.scene.clone();s.ball.add(real);s.ball.scale.setScalar(1.8);s.ball.visible=false;scene.add(s.ball);s.ring=new T.Mesh(new T.RingGeometry(.65,.86,36),new T.MeshBasicMaterial({color:0xffd979,side:T.DoubleSide,transparent:true,opacity:.85}));s.ring.rotation.x=-Math.PI/2;s.ring.visible=false;scene.add(s.ring);const geometry=new T.BufferGeometry();s.trailPoints=new Float32Array(48);geometry.setAttribute('position',new T.BufferAttribute(s.trailPoints,3));geometry.setDrawRange(0,0);s.trail=new T.Line(geometry,new T.LineBasicMaterial({color:0xffe2a2,transparent:true,opacity:.8}));s.trail.frustumCulled=false;s.trail.visible=false;scene.add(s.trail);{const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(new Float32Array(STREAK_N*3),3));sg.setAttribute('color',new T.BufferAttribute(new Float32Array(STREAK_N*3),3));sg.setDrawRange(0,0);s.streak=new T.Line(sg,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.streak.frustumCulled=false;s.streak.visible=false;s.streak.renderOrder=5;/* 점(3px)을 겹치면 꼬리 위로 공이 여러 개 날아가는 것처럼 보여 뺐다(사용자 11-17). 흐려지는 선만 */scene.add(s.streak);s.streakHist=[];} /* 짧은 꼬리(사용자 11-17): 공이 잘 안 보일 때 어디로 가는지 알 수 있게. 길면 선이 날아가는 것처럼 보여(11-13) 0.1초 남짓만, 뒤로 갈수록 어두워진다 *//* 선(1px)만으로는 투구가 2~3px 공과 함께 거의 안 보인다: 같은 점들에 화면 크기 고정 점을 겹친다 */s.trailDots=new T.Points(geometry,new T.PointsMaterial({color:0xfff4cf,size:4,sizeAttenuation:false,transparent:true,opacity:.7,depthWrite:false}));s.trailDots.frustumCulled=false;s.trail.add(s.trailDots);s.landingRing=new T.Mesh(new T.RingGeometry(1.2,1.6,40),new T.MeshBasicMaterial({color:0xffe1a0,side:T.DoubleSide,depthTest:false,transparent:true,opacity:.9}));s.landingRing.rotation.x=-Math.PI/2;s.landingRing.renderOrder=9;s.landingRing.visible=false;scene.add(s.landingRing);s.landingLabel=document.createElement('div');s.landingLabel.className='cs-landing-label';s.landingLabel.hidden=true;s.labels.append(s.landingLabel);
 const floor=new T.Mesh(new T.PlaneGeometry(1500,1500),new T.MeshStandardMaterial({color:0x344c3b,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.2;scene.add(floor);s.floor=floor;
 s.cardObserver=new MutationObserver(rows=>{for(const row of rows){const el=row.target;if(el.classList?.contains('gone')&&el.dataset.k&&!active?.actors.get(el.dataset.k)?.leaveAt)hide(el.dataset.k); /* 뛰어 나가는 중인 주자(leave)는 카드가 지워져도 바로 숨기지 않는다 */}});s.cardObserver.observe(host.parentElement,{subtree:true,attributes:true,attributeFilter:['class']});

 // Build players before shader compilation, yielding between models so the loading UI can paint.
 status('선수와 경기 화면을 준비하고 있습니다');
 if(s.desired){const data=s.desired;for(const t of data.targets){if(active!==s)return false;const a=makeActor(t);s.actors.set(t.k,a);a.root.position.copy(point(t.pt));if(a.pitcher)a.root.position.y=.26;a.root.rotation.y=actorFacing(a);await new Promise(requestAnimationFrame);}scoreboard(data.board||data);}
 setCamera(true);stage='compile';status('그래픽을 준비하고 있습니다',.92);if(renderer.compileAsync)await waitMax(renderer.compileAsync(scene,camera),8000,true);if(shaderBad)throw failTag(new Error('셰이더 '+shaderBad),'shader'); /* 일부 기기는 병렬 셰이더 컴파일 완료 신호가 오지 않는다: 첫 렌더에서 컴파일된다 */
 if(active!==s)return false;s.ready=true;if(s.desired)sync(s.desired);s.umps=UMPIRES.map(makeUmpire);setCamera(true);renderer.render(scene,camera);if(shaderBad){s.ready=false;throw failTag(new Error('셰이더 '+shaderBad),'shader');}layoutLabels(s);stage='ready';
 delete host.dataset.bg;host.dataset.state='ready';host.parentElement.dataset.renderer='ready';host.parentElement.classList.add('has-3d');status('',1);tick(performance.now());return true;
 }catch(e){if(active===s){console.error('3D 경기장 로드 실패',e);await failed(host,e,renderer);}return false;}
}
/* 타구 카메라 줌: 화면 세로에 담는 높이(m), 뜬공일 때 공 높이 1m당 더하는 높이, 세로 화면 배율, 최소 화각(도), 따라가는 속도 */
/* 타구 카메라 안전 영역: 화면을 세로의 이 비율만큼 위로 민다(플레이가 자막·점수판 위로 올라온다) */
const FIELD_SAFE={up:.12};
const FIELD_ZOOM={frame:8.5,air:1.3,portrait:1.7,min:4.5,rate:3,receiver:.42,spread:.9,maxSpread:16,runner:.3,runnerReach:26,runnerNear:13,homer:34}; /* homer: 홈런은 확대하지 않고 담장·관중석이 넓게 보이는 화면으로 둔다(사용자 11-13) */ /* 실제 중계의 내야 화면처럼(사용자 11-13): 송구·주루가 있으면 공·받는 야수·뛰어오는 주자가 한 화면에 들어오게 넓힌다(spread: 벌어진 거리 1m당 더하는 세로 m, maxSpread: 거리 상한) */ /* runner: 플레이가 벌어지는 베이스로 뛰어오는 주자 쪽으로 화면을 옮기는 정도, runnerReach: 이 거리(m) 안의 주자만 */
/* 화면 고정(사용자 11-14, 휴대폰에서 정신없다는 의견): 타구 장면은 홈 뒤 높은 곳에서 구장 전체를 잡는 한 화면으로 바로 바꾸고(컷), 공을 따라 돌거나 당겨 잡지 않는다 */
const FIXED_VIEW={pos:[0,30,-34],look:[0,0,42],fov:44,portraitPos:[0,40,-30],portraitLook:[0,0,38],portraitFov:62};let camFixed=false;
function cameraStyle(style){camFixed=style==='fixed';const s=active;if(s?.ready){setCamera(true);s.dirty=true;s.cameraFrames=Math.max(s.cameraFrames,1);}return camFixed?'fixed':'move';}
function setCamera(snap=false,dt=1/60){const s=active;if(!s)return;let pos,look;if(s.dugouts){ /* 타구를 따라가는 카메라에서 더그아웃이 화면을 가리지 않게(플레이테스트 4 #5). 예전에는 타구 화면 내내 양쪽을 다 숨겨, 벤치 인원이 맨바닥에 앉은 것처럼 보였다(사용자 11-14). 이제 실제로 시야를 막는 쪽만 숨기고, 숨길 때는 그 안의 사람도 함께 숨긴다 */
  const cp=s.camera.position,tp=s.follow||cp,blocks=x=>{if(s.cameraMode!=='field'||camFixed)return false;const dx=tp.x-cp.x,dz=tp.z-cp.z,len=dx*dx+dz*dz,t=len>1e-6?clamp(((x-cp.x)*dx+(7.1-cp.z)*dz)/len,0,1):0;return Math.hypot(cp.x+dx*t-x,cp.z+dz*t-7.1)<10||Math.hypot(cp.x-x,cp.z-7.1)<13;},hide={h:blocks(-22.6),a:blocks(22.6)};
  for(const d of s.dugouts){const off=hide[/3B/.test(d.name)?'a':'h'];if(d.visible===off)d.visible=!off;}hideBenchSide(s.bench,hide);}if(s.cameraMode==='defense'){ /* 수비 배치 보기(사용자 11-16, OOTP 참고): 홈 뒤 높은 곳에서 내야·외야 전체를 내려다본다 */const tall=s.camera.aspect<1;pos=v(0,tall?44:34,tall?-30:-24);look=v(0,0,tall?44:40);s.camera.fov=tall?70:50;s.camera.updateProjectionMatrix();}else if(s.cameraMode==='incident'){if(s.incident?.party&&s.incident.center){const c=s.incident.center;pos=v(c.x,6.4,c.z-16);look=v(c.x,1.1,c.z+.5);s.camera.fov=s.camera.aspect<1?62:42;} /* 세리머니: 모이는 곳을 가까이서 */else{pos=v(0,7.5,-13);look=v(0,1,9);s.camera.fov=s.camera.aspect<1?65:50;}s.camera.updateProjectionMatrix();}else if(s.cameraMode==='scoreboard'&&s.boardCenter){look=s.boardCenter.clone();pos=look.clone().addScaledVector(s.boardNormal,29);s.camera.fov=34;s.camera.updateProjectionMatrix();}else if(!camFixed&&s.cameraMode==='hero'&&s.heroKey&&s.actors.get(s.heroKey)){const a=s.actors.get(s.heroKey),c=a.root.position,dir=v(-c.x,0,-c.z);if(dir.lengthSq()<1)dir.set(0,0,-1);dir.normalize();const side=v(dir.z,0,-dir.x);pos=c.clone().addScaledVector(dir,5.2).addScaledVector(side,1.6).setY(1.9);look=v(c.x,1.15,c.z);s.camera.fov=34;s.camera.updateProjectionMatrix(); /* 하이라이트(사용자 11-17: 멋진 수비는 멋지게): 홈 쪽 비스듬한 앞에서 그 선수를 가까이 */ }else if(s.cameraMode==='pitcherSide'){const p=[...s.actors.values()].find(a=>a.pitcher);const c=p?p.root.position:v(0,0,18.4);pos=s.pitcherView==='front'?v(c.x,1.7,c.z-8.5):v(c.x-7.5,1.6,c.z);look=v(c.x,1.0,c.z-.6);s.camera.fov=s.pitcherView==='front'?34:30;s.camera.updateProjectionMatrix(); /* 점검용: 투수 옆모습 */ }else if(s.cameraMode==='batterSide'){const b=[...s.actors.values()].find(a=>a.role==='batter'),c=b?b.root.position:v(.9,0,0);pos=s.batterView==='front'?v(c.x*.3,1.6,c.z+5.5):v(c.x*4,1.5,c.z+1.2);look=v(c.x,1.0,c.z);s.camera.fov=34;s.camera.updateProjectionMatrix(); /* 점검용: 타자 앞 대각선 */}else if(s.cameraMode==='field'&&s.follow&&camFixed){{const tall=s.camera.aspect<1;pos=v(...(tall?FIXED_VIEW.portraitPos:FIXED_VIEW.pos));look=v(...(tall?FIXED_VIEW.portraitLook:FIXED_VIEW.look));}s.camera.fov=s.camera.aspect<1?FIXED_VIEW.portraitFov:FIXED_VIEW.fov;s.camera.updateProjectionMatrix();}else if(s.cameraMode==='field'&&s.follow){
  // 타구 카메라: 내야 플레이는 홈 뒤 그대로. 깊은 타구일수록 카메라를 타구 쪽으로 높여 당기고, 공 높이는 일부만 따라가 화면이 하늘로만 차지 않게 한다(뜬공·홈런 때 외야수가 몇 픽셀로만 보이던 문제).
  const target=s.follow,r=Math.hypot(target.x,target.z),depth=clamp((r-30)/60,0,1)*.8;/* 카메라는 언제나 홈→공 방향 선 위(홈 뒤 10m에서 시작). 예전처럼 공 쪽 옆으로 비키면 선상 타구·송구 때 덕아웃 지붕·관중석이 화면을 가렸다. 깊은 타구일수록 선을 따라 앞으로·위로 나간다 */
  const w=clamp(r/10,0,1),dx=r?target.x/r*w:0,dz=r?target.z/r*w+(1-w):1,dl=Math.hypot(dx,dz)||1,d=-10*(1-depth)+depth*r*.4;pos=v(dx/dl*d,8.5+depth*6,dz/dl*d);look=target.clone();look.y=clamp(Math.min(target.y,3+target.y*.35),1.5,12);
  /* 송구 중에는 받는 야수 쪽을 미리 잡는다(공만 따라가면 선수가 없는 잔디만 보이던 문제). 공과 받는 야수가 함께 들어오도록 아래에서 화면도 조금 넓힌다 */
  let spread=0;{const m=s.ballMotion,thrown=m&&!m.batted&&!m.pitch&&!m.roll,rc=thrown&&s.receiver?s.actors.get(s.receiver):null;if(thrown){const rp=rc?rc.root.position.clone():m.to.clone();rp.y=1.2;spread=Math.min(FIELD_ZOOM.maxSpread,rp.distanceTo(target));look.lerp(rp,FIELD_ZOOM.receiver);}} /* 받는 야수가 아직 정해지지 않은 송구는 공이 가는 자리를 미리 잡는다(11-13 플레이 리뷰: 중계 송구 도중 선수가 화면 가장자리에 걸림) */
  /* 그 베이스로 뛰어오는 주자도 함께 잡는다(11-13 플레이 리뷰: 땅볼 아웃 순간 타자 주자가 화면에 없음) */
  {const m=s.ballMotion;let best=null,bd=FIELD_ZOOM.runnerReach;for(const a of s.actors.values()){if(!a.root.visible||!a.move||!(a.role==='runner'||a.role==='batter'))continue;const to=a.move.to,near=Math.min(Math.hypot(to.x-target.x,to.z-target.z),m&&!m.pitch?Math.hypot(to.x-m.to.x,to.z-m.to.z):99);if(near>FIELD_ZOOM.runnerNear)continue;const d=Math.hypot(a.root.position.x-look.x,a.root.position.z-look.z);if(d<bd){bd=d;best=a;}}
   if(best){const rp=best.root.position.clone();rp.y=1.2;spread=Math.max(spread,Math.min(FIELD_ZOOM.maxSpread,bd));look.lerp(rp,FIELD_ZOOM.runner);}}
  /* 줌(사용자 11-13 '제대로 된 야구 시청'): 실제 중계처럼 카메라 자리는 두고 화각을 좁혀 플레이를 당겨 잡는다. 수비수가 처리하는 장면은 화면 세로가 약 11m, 뜬 타구는 공 높이만큼 넓혀 공과 야수가 함께 보이게 */
  {const dist=Math.max(8,pos.distanceTo(look)),air=s.ballMotion?.batted&&!s.ballMotion.ground?clamp(target.y,0,25):0,H=(s.landing?.result==='HR'||s.ballMotion?.result==='HR'?FIELD_ZOOM.homer:FIELD_ZOOM.frame)+air*FIELD_ZOOM.air+spread*FIELD_ZOOM.spread,portrait=s.camera.aspect<1?FIELD_ZOOM.portrait:1,want=clamp(2*Math.atan(H*portrait/2/dist)*180/Math.PI,FIELD_ZOOM.min,s.camera.aspect<1?65:46),k=snap?1:1-Math.exp(-FIELD_ZOOM.rate*dt);s.camera.fov+=(want-s.camera.fov)*k;s.camera.updateProjectionMatrix();if(Math.abs(want-s.camera.fov)>.05)s.cameraFrames=Math.max(s.cameraFrames,2);}} /* 공·선수가 멈춰 화면 갱신이 끊겨도 줌이 목표 화각에 닿을 때까지는 계속 그린다 */else{ /* 기본: 포수 뒤. 조금 높고 멀게 두어 포수 몸이 화면 아래 가운데를 덜 가리고 타자·존이 위로 올라오게 한다(예전 0,3.4,-8.8) */pos=v(0,4.4,-9.8);look=v(0,1.3,24);s.camera.fov=s.camera.aspect<1?65:46;s.camera.updateProjectionMatrix();}
 if(camFixed&&s.cameraMode!=='scoreboard')snap=true; /* 화면 고정: 장면이 바뀌면 컷으로 넘기고 이동·줌 보간을 하지 않는다 */
 if(snap){s.camera.position.copy(pos);s.look=look;}else{const calm=s.cameraMode==='field'&&!!s.ballMotion&&!s.ballMotion.batted&&!s.ballMotion.pitch||s.cameraMode==='field'&&!!s.followRunner,pr=calm?2.2:5,lr=calm?2.6:7; /* 송구·주자 따라가기(사용자 11-16): 받는 야수·1루 쪽으로 0.1초 남짓 만에 휙 돌아 정신없었다. 타구를 쫓는 동안은 그대로 빠르게, 송구가 날아가거나 주자를 따라갈 때만 천천히 돈다 */s.camera.position.lerp(pos,1-Math.exp(-pr*dt));s.look.lerp(look,1-Math.exp(-lr*dt));}s.camera.lookAt(s.look);
 /* 타구 카메라는 화면을 위로 밀어 그린다: 플레이가 화면 한가운데에 오면 아래 자막과 오른쪽 아래 점수판·투구판에 가려졌다(11-13 플레이 리뷰: 1루 아웃 장면이 점수판 밑으로 들어감) */
 {const want=s.cameraMode==='field'&&s.follow&&!camFixed?FIELD_SAFE.up:0;s.viewShift=snap?want:(s.viewShift||0)+(want-(s.viewShift||0))*(1-Math.exp(-5*dt));if(s.viewShift>.002)s.camera.setViewOffset(s.camera.aspect*1000,1000,0,s.viewShift*1000,s.camera.aspect*1000,1000);else if(s.camera.view){s.camera.clearViewOffset();}if(Math.abs(want-s.viewShift)>.003)s.cameraFrames=Math.max(s.cameraFrames,2);}
}
function sync(data){pendingData=data;const s=active;if(globalThis.__FO3D_DEBUG)globalThis.__s=s; /* 검수 촬영용 */if(!s)return;s.dirty=true;s.desired=data;if(!s.ready)return;if(data.crowd)styleStands(s.visibility,data.crowd);syncCoaches(s,data);syncBench(s.bench,data,{tex:(no,u)=>{const light=lum(u?.S||'#eeeeee')>.45;return numberTexture(s,no,light?(u?.H||'#273650'):'#ffffff',light?'#ffffff':(u?.H||'#10151f'));},tone:p=>lookOf(p).tone});cancelMotion();const keep=new Set();for(const t of data.targets){keep.add(t.k);let a=s.actors.get(t.k);if(a&&(a.role!==roleOf(t)||a.uniform!==JSON.stringify(t.u))){clearActor(a);s.actors.delete(t.k);a=null;}if(!a){a=makeActor(t);s.actors.set(t.k,a);}a.zone=zoneOf(t);actorSide(a,t);a.delivery=t.delivery||'overhand';updateLabel(a,t);a.root.position.copy(point(t.pt));if(a.pitcher)a.root.position.y=.26;a.root.rotation.y=actorFacing(a);if(a.post)pose(a,idle(a),true,{fade:0}); /* 좌우 반전·위치·방향이 정해진 뒤 대기 자세 보정(시선 등)을 다시 계산 */poseWorld(a,performance.now());}
 if(s.umps)for(const u of s.umps)placeUmpire(u); /* 타자가 바뀌면 주심이 그 타자 쪽 안쪽으로 선다 */
 for(const [key,a]of s.actors)if(!keep.has(key)){clearActor(a);s.actors.delete(key);}scoreboard(data.board||data);setCamera(true);
}
// 클립 1배속일 때 디딘 발이 뒤로 미는 속도(m/s, player.glb 측정: run 4.5, run_sprint 6.2). 이 값으로 나눠야 발이 땅에서 미끄러지지 않는다(예전 5.2·7은 보폭이 모자라 11~13% 미끄러짐)
const RUN_SPEED={run:4.5,sprint:6.2};
/* 이동 진행률: 정지 상태에서 출발하면 ta(ms) 동안 가속하고 그 뒤 일정 속도. 도착 시각(아웃·세이프 판정에 맞춘 값)은 그대로 */
function moveF(m,now){const t=clamp((now-m.start)/m.duration,0,1);if(m.slideTs!=null){const tt=t*m.duration,ts=m.slideTs,td=m.slideTd,d=tt<ts?tt:ts+(tt-ts)-(tt-ts)*(tt-ts)/(2*td);return clamp(d/(ts+td/2),0,1);}if(!m.ta)return t;const T=m.duration,tt=t*T;return tt<m.ta?tt*tt/(2*m.ta)/(T-m.ta/2):(tt-m.ta/2)/(T-m.ta/2);}
function move(key,pt,ms){const s=active,a=s?.actors.get(key);if(!a)return;a.root.visible=true;if(a.move){const m=a.move,f=moveF(m,performance.now());a.root.position.lerpVectors(m.from,m.to,f);}const to=point(pt);if(!ms){a.root.position.copy(to);a.move=null;if(/^slide/.test(a.motion))pose(a,a.motion==='slide_head'?'pop_up_head':'pop_up',false,{fade:.12,returnIdle:true}); /* 슬라이딩 뒤 바로 선 자세로 튀지 않고 일어난다 */else if(/^(run|jog|trot)/.test(a.motion))pose(a,a.role==='batter'?'idle':idle(a),true,{fade:.16});s.dirty=true;return;}
 const now=performance.now(),running=a.move||now-(a.lastMoveEnd||0)<150||/^run/.test(a.motion)&&a.action&&!a.action.paused,dist=a.root.position.distanceTo(to),ta=running?0:Math.min(450,ms*.3) /* 서 있다가 출발하면 0.45초까지 가속(예전에는 첫 프레임부터 최고 속도) */,vmax=dist/((ms-ta/2)/1000);
 a.move={from:a.root.position.clone(),to,start:now,duration:ms,ta,yaw:Math.atan2(to.x-a.root.position.x,to.z-a.root.position.z)};if(a.bat)a.bat.visible=false;const sprint=vmax>=6.4,rate=Math.max(.7,vmax/(sprint?RUN_SPEED.sprint:RUN_SPEED.run));a.move.rate=rate;pose(a,sprint?'run_sprint':'run',false,{loop:true,rate:ta?Math.max(.3,rate*.15):rate,fade:.14});}
/* 아웃된 주자는 그 자리에서 사라지지 않는다(사용자 11-13): 뛰던 방향으로 몇 걸음 더 나간 뒤 가까운 파울 지역(더그아웃 쪽)으로 천천히 뛰어 나가고, ms 뒤에 화면에서 뺀다 */
function leave(key,ms=3200){const s=active,a=s?.actors.get(key);if(!a||!a.root.visible)return;const now=performance.now();let dir=null,rest=0;if(a.move){const m=a.move,f=moveF(m,now);a.root.position.lerpVectors(m.from,m.to,f);dir=m.to.clone().sub(m.from).setY(0);rest=Math.min(12,a.root.position.distanceTo(m.to));if(dir.lengthSq()>.01)dir.normalize();else dir=null;} /* rest: 가던 베이스까지 남은 거리. 베이스를 밟고 지나간 뒤에 빠진다(1루로 뛰던 타자가 베이스 앞에서 꺾지 않게) */
 const p=a.root.position,side=p.x<=0?-1:1,off=v(side*3.5,0,-1.5);let to=p.clone(),then=null;
 if(/^slide/.test(a.motion)){a.move=null;a.leaveThen={to:p.clone().add(v(side*5,0,-3)),ms:ms*.6};a.leaveAt=now+ms*.4;a.highlight=null;if(a.label)a.label.hidden=true;if(a.labelLine)a.labelLine.style.display='none';a.noLabel=true;pose(a,a.motion==='slide_head'?'pop_up_head':'pop_up',false,{fade:.12});s.dirty=true;return;} /* 슬라이딩으로 들어온 주자: 먼저 일어난 다음에 걸어 나간다 */
 if(dir){const base=p.clone().addScaledVector(dir,rest);to=base.clone().addScaledVector(dir,3.5);if(Math.abs(base.x)>10&&base.z<30){const perp=v(dir.z,0,-dir.x);if(perp.z>0)perp.negate();to.addScaledVector(perp,.55);} /* 1·3루: 베이스 바깥쪽 모서리를 밟고 선을 따라 지나간다(베이스 위 야수와 겹치지 않게) */
  const d1=p.distanceTo(to),d2=off.length(),t1=ms*d1/(d1+d2);then={to:to.clone().add(off),ms:ms-t1};ms=t1;}else to.add(off); /* 가던 베이스를 똑바로 밟고 지나간 다음에야 파울 지역으로 꺾는다(곧장 비껴 가면 베이스를 안 밟는 것처럼 보였다, 사용자 11-13) */
 a.leaveThen=then;const dist=p.distanceTo(to),vmax=dist/(ms/1000);
 a.move={from:p.clone(),to,start:now,duration:ms,ta:0,yaw:Math.atan2(to.x-p.x,to.z-p.z),rate:Math.max(.7,vmax/RUN_SPEED.run)};a.leaveAt=now+ms;a.highlight=null;if(a.label)a.label.hidden=true;if(a.labelLine)a.labelLine.style.display='none';a.noLabel=true;if(/^slide/.test(a.motion))pose(a,a.motion==='slide_head'?'pop_up_head':'pop_up',false,{fade:.12});else pose(a,'run',false,{loop:true,rate:a.move.rate,fade:.2});s.dirty=true;}
// Finish the slide at the same deadline as the recorded base arrival, at every playback speed.
function slide(key,pt,ms,style=false){
 const s=active,a=s?.actors.get(key);if(!a)return;
 const now=performance.now(),m=a.move,to=point(pt);
 if(m)a.root.position.lerpVectors(m.from,m.to,moveF(m,now));
 const from=a.root.position.clone(),d=from.distanceTo(to),yaw=d>.02?Math.atan2(to.x-from.x,to.z-from.z):a.root.rotation.y;
 const clip=style==='hook_left'||style==='hook_right'?'slide_'+style:style?'slide_head':'slide_feet';
 const event=pack.events[clip]||{},start=event.slide_start??event.dive_start??.25,rest=event.rest??1;
 const lead=ms*clamp((d-3.4)/Math.max(1,d),0,.52),duration=Math.max(1,ms-lead);
 const begin=()=>{
  const now=performance.now();
  a.move={from:a.root.position.clone(),to,start:now,duration,slideTs:duration*.18,slideTd:duration*.82,yaw,keepPose:true};
  const action=pose(a,clip,false,{rate:(rest-start*.54)/(duration/1000),fade:Math.min(.08,duration/2400)});
  if(action)action.time=start*.54;
  s.dirty=true;
 };
 if(lead>1){
  a.move={from,to:from.clone().lerp(to,lead/ms),start:now,duration:lead,ta:0,yaw,keepPose:true,then:begin};
 }else begin();
}
function fieldSlide(key,pt,ms,kind){
 const s=active,a=s?.actors.get(key),name=kind==='dive'?'field_dive_ground':kind==='ground'?'field_slide_ground':'field_slide_catch';
 if(!a?.root.visible||!a.clips.some(c=>c.name===name))return false;
 const now=performance.now(),m=a.move;
 if(m)a.root.position.lerpVectors(m.from,m.to,moveF(m,now));
 const from=a.root.position.clone(),to=point(pt),yaw=Math.atan2(to.x-from.x,to.z-from.z);
 a.move={from,to,start:now,duration:ms,slideTs:0,slideTd:ms,yaw,keepPose:true};
 const action=pose(a,name,false,{rate:.84/(ms/1000),fade:Math.min(.10,ms/2500)});
 if(action)action.time=.16;
 s.receiver=key;
 if(kind==='fly'&&s.ballMotion)s.ballMotion.receiver=key;
 focus(key,kind==='dive'?'다이빙 스톱':kind==='ground'?'슬라이딩 수비':'슬라이딩 포구');
 return true;
}
function tag(key,from,ms){const a=active?.actors.get(key);if(!a)return;const p=point(from);a.root.rotation.y=Math.atan2(p.x-a.root.position.x,p.z-a.root.position.z);pose(a,'tag_glove',false,{rate:(pack.events.tag_glove?.contact||.3333)/(ms/1000),fade:.1});}
function hide(key){const a=active?.actors.get(key);if(a){a.root.visible=false;if(a.label)a.label.hidden=true;a.move=null;a.mixer.stopAllAction();if(a.action)a.action.paused=true;active.dirty=true;}}
function pitchReleaseMs(style='overhand',stretch=false){return (clipEvents[`pitch_${style}_${stretch?'stretch':'windup'}`]?.release||.8)*1000;}
function swingContactMs(){return (clipEvents.swing?.contact||.9)*1000;}
function swingFollowRemainingMs(){
 const s=active,a=s&&[...s.actors.values()].find(a=>a.role==='batter');
 if(!a?.motion.startsWith('swing')||!a.action||a.action.paused)return 0;
 advanceActor(a,performance.now());
 const action=a.action,rate=action.getEffectiveTimeScale();
 return rate>0?Math.max(0,action.getClip().duration-action.time)*1000/rate:0;
}
/* 투구 사이 동작(사용자 11-14): 다음 투구 전 짧게 사인을 받는다(끄덕임·고개 젓기·1루 주자 견제 시선). 끝나면 세트 자세로 돌아간다 */
function pitcherBeat(kind='nod'){const s=active;if(!s?.ready)return false;const a=[...s.actors.values()].find(a=>a.pitcher);if(!a||a.move)return false;const name={nod:'pitcher_nod',shake:'pitcher_shake_off',look:'pitcher_look_runner'}[kind];if(!name||!a.clips.some(c=>c.name===name))return false;a.root.rotation.y=Math.PI;pose(a,name,false,{fade:.2,returnIdle:true});s.dirty=true;return true;}
function windup(ms,style='overhand',stretch=false){const s=active;if(!s?.ready)return;const a=[...s.actors.values()].find(a=>a.pitcher);if(!a)return;s.contactPoint=null;a.root.rotation.y=Math.PI;for(const c of s.actors.values())if(c.role==='catcher'){if(c.caughtBall)c.caughtBall.visible=false;pose(c,'catcher_crouch',true);}s.receiver=null;const name=`pitch_${style}_${stretch?'stretch':'windup'}`,action=pose(a,name,false,{fade:.18});if(action){a.release=clipEvents[name]?.release||.5833;action.setEffectiveTimeScale(a.release/(ms/1000));a.returnAt=performance.now()+action.getClip().duration/action.getEffectiveTimeScale()*1000;}if(a.heldBall)a.heldBall.visible=true;const bat=[...s.actors.values()].find(a=>a.role==='batter');if(bat)pose(bat,idle(bat),false,{loop:true,fade:.12});for(const f of s.actors.values())if(f.role==='field'&&!f.pitcher&&!f.move&&f.root.visible)pose(f,idle(f),false,{fade:.2,rate:1.667/Math.max(.8,(ms+450)/1000)}); /* 투구에 맞춰 야수가 준비 자세로 들어간다(예전에는 경기 내내 굳은 자세). 한 번 재생 뒤 멈추므로 정지 장면은 다시 그리지 않는다 */s.dirty=true;}
function batterWalkIn(ms){
 const s=active,a=s&&[...s.actors.values()].find(a=>a.role==='batter'),clip=a?.clips.find(clip=>clip.name==='batter_walk_in');
 if(!clip)return false;
 pose(a,clip.name,false,{rate:clip.duration/(ms/1000),fade:0,returnIdle:true});
 s.dirty=true;return true;
}
function swing(ms=800,kind='swing',variant=0){const a=[...(active?.actors.values()||[])].find(a=>a.role==='batter');if(!a)return;
 const choices=['swing'].filter(name=>a.clips.some(clip=>clip.name===name));
 const name=kind!=='swing'&&clipEvents[kind]?kind:choices[Math.floor(clamp(variant,0,.999)*choices.length)]||'swing';
 const action=pose(a,name,false,{fade:name==='bunt'?.2:.1});if(action)action.setEffectiveTimeScale((clipEvents[name]?.contact||.9167)/(ms/1000));if(active)active.dirty=true;} /* kind 'bunt': 투수 와인드업 때 자세를 잡고 공이 올 때 갖다 댄다 */
function focus(key,phase=''){const s=active;if(!s)return;for(const a of s.actors.values()){a.highlight=a.key===key?phase||'수비':null;if(a.labelRole)a.labelRole.textContent=a.highlight||a.positionLabel;}s.focusKey=key;s.dirty=true;if(key)s.events.push({key,phase,at:performance.now()});if(key&&/아웃/.test(phase))umpireCall('out');else if(key&&/세이프/.test(phase))umpireCall('safe'); /* 루상·포구 판정은 가까운 심판이 */s.events=s.events.slice(-24);}
function receive(key,kind,ms,from){const s=active,a=s?.actors.get(key);if(!a)return;advanceActor(a,performance.now());if(a.move){const m=a.move,f=moveF(m,performance.now());a.root.position.lerpVectors(m.from,m.to,f);if(f>=1)a.move=null;else m.keepPose=true;}if(from){const source=point(from);a.root.rotation.y=Math.atan2(source.x-a.root.position.x,source.z-a.root.position.z);}const moving=!!a.move,side=moving?backhandSide(a):0,leap=(kind==='line'||kind==='fly')&&!!s.ballMotion?.leap,name=leap?'catch_jump':kind==='ground'?(side>.45?'field_grounder_backhand':'field_grounder'):kind==='fly'?(moving?'catch_fly_run':'catch_fly'):kind==='line'?(side>.45?'catch_backhand':'catch_line_drive'):kind==='low'?'catch_throw_low':kind==='stretch'?'catch_stretch':kind==='pitch_high'?'catch_pitch_high':kind==='pitch_low'?'catch_pitch_low':/^pitch/.test(kind)?'catch_pitch':'catch_throw', /* 투구 높이별 포수 포구, 역모션 땅볼(글러브 반대쪽으로 뛰며 잡음), 달려가며 잡는 뜬공 */at=leap?LEAP_CATCH.apex:pack.events[name]?.catch||.3;pose(a,name,false,{rate:at/(ms/1000),fade:.12});s.receiver=key;if(s.ballMotion&&!s.ballMotion.pitch)s.ballMotion.receiver=key;focus(key,kind==='ground'?'땅볼 처리':kind==='fly'?'뜬공 포구':'포구 준비');}
/* 지금 뛰는 방향이 몸의 어느 쪽인가: 공 오는 쪽(홈)을 볼 때 던지는 손 쪽으로 뛰면 역모션(1에 가까움) */
function backhandSide(a){const m=a.move;if(!m)return 0;const dx=m.to.x-m.from.x,dz=m.to.z-m.from.z,l=Math.hypot(dx,dz);if(l<1)return 0;const face=Math.atan2(-a.root.position.x,-a.root.position.z),rx=-Math.cos(face),rz=Math.sin(face),right=(dx*rx+dz*rz)/l;return a.left?-right:right;}
function hitByPitch(){const s=active,a=[...(s?.actors.values()||[])].find(a=>a.role==='batter');if(!a)return;pose(a,'batter_step_out',false,{fade:.12});focus(a.key,'사구 · 몸에 맞는 공');s.dirty=true;}
function caught(key,phase='포구'){const s=active,a=s?.actors.get(key);if(!a)return;hideBall();if(a.gloveGrip){if(!a.caughtBall){a.caughtBall=s.assets.ball.scene.clone();a.gloveGrip.add(a.caughtBall);}a.caughtBall.visible=true;}focus(key,phase);}
function throwing(key,to,ms,runFrom=null){
 const s=active;if(s)s.followRunner=null;const a=s?.actors.get(key);if(!a)return;
 const now=performance.now(),m=a.move;
 if(m){a.root.position.lerpVectors(m.from,m.to,moveF(m,now));a.move=null;}
 const pt=point(to),from=a.root.position.clone(),yaw=Math.atan2(pt.x-from.x,pt.z-from.z);
 const catcher=a.role==='catcher',reverse=!!runFrom&&!catcher&&a.clips.some(c=>c.name==='throw_backhand_run');
 if(reverse){
  const momentum=from.clone().sub(point(runFrom)).setY(0).normalize();
  a.root.rotation.y=Math.atan2(momentum.x,momentum.z);
  a.move={from,to:from.clone().addScaledVector(momentum,1.15),start:now,duration:ms,yaw,keepPose:true,snapYaw:true};
 }else a.root.rotation.y=yaw;
 const release=(pack.events.throw?.release||THROW_RELEASE)+(catcher?CATCHER_PREP:0);
 pose(a,catcher?'catcher_throw':reverse?'throw_backhand_run':'throw',false,{rate:release/(ms/1000),fade:.12,returnIdle:catcher});
 s.thrower=key;s.receiver=null;focus(key,reverse?'역방향 송구':'송구');
}
/* 점프 캐치(catch_jump 클립): 공 도착 높이(m, 클립에서 글러브 손이 가장 높이 오르는 2.26m에 맞춤)와 그 시점(초) */
const LEAP_CATCH={height:2.3,apex:.6};
function flight(from,to,ms,arc=false,ground=false,pitch=null){const s=active;if(!s?.ready)return false;const isPitch=from[0]===50&&from[1]===72&&to[1]>85;const scoop=ground==='scoop';if(scoop)ground=false;let a=point(from,isPitch?1.7:1),b=point(to,scoop?.22:ground?.08:arc?1.4:1);if(isPitch){const pitcher=[...s.actors.values()].find(a=>a.pitcher);if(pitcher?.releaseGrip){
  // Anchor release to the recorded clip event, including the mirrored throwing arm.
  advanceActor(pitcher,performance.now());poseWorld(pitcher,performance.now());
  pitcher.root.updateMatrixWorld(true);a=pitcher.releaseGrip.getWorldPosition(new T.Vector3());if(pitcher.heldBall)pitcher.heldBall.visible=false;
 }else a=v(0,1.85,17.8);b=v(pitch?(.5-pitch.x)*.432:b.x,pitch?1.34-pitch.y*.82:1,pitch&&/타격|파울|번트/.test(pitch.res)?.3:-.9);if(pitch?.res==='몸에 맞는 공'){const batter=[...s.actors.values()].find(a=>a.role==='batter');if(batter)b=batter.root.position.clone().add(v(0,1.12,0));}s.contactPoint=pitch&&/타격|파울|번트/.test(pitch.res)?b.clone():null;}
 if(!isPitch&&s.thrower){const actor=s.actors.get(s.thrower);if(actor?.throwGrip){const m=actor.move;if(m?.snapYaw){actor.root.position.copy(m.to);actor.root.rotation.y=m.yaw;actor.move=null;}advanceActor(actor,performance.now());actor.root.updateMatrixWorld(true);a=actor.throwGrip.getWorldPosition(new T.Vector3());if(actor.caughtBall)actor.caughtBall.visible=false;}}
 s.dirty=true;s.cameraFrames=isPitch?0:14;const result=!isPitch&&from[1]>85?s.nextBatted:null;s.nextBatted=null;if(result&&s.contactPoint&&!s.thrower)a=s.contactPoint.clone();if(!isPitch)s.contactPoint=null;if(result==='HR'){const bin=clamp(Math.round(Math.atan2(b.x,b.z)*180/Math.PI)+45,0,90),radius=s.wallRadii[bin]||112,direction=v(b.x,0,b.z).normalize();b=direction.multiplyScalar(radius+7);const ray=new T.Raycaster(v(b.x,80,b.z),v(0,-1,0));const hit=ray.intersectObjects(s.landingSurfaces,true)[0];b.y=hit?hit.point.y+.12:5;}else if(['1B','2B','3B'].includes(result))b.y=Math.hypot(b.x,b.z)>=wallAt(b)-1.5?1.6:.08;
 if(s.trail){s.trail.visible=false;s.trail.geometry.setDrawRange(0,0);}if(s.streak){s.streak.visible=false;s.streakHist.length=0;} /* 궤적 선은 쓰지 않는다: 타구도 투구도 공이 아니라 흰 선이 날아가는 것처럼 보였다(사용자 11-13) */ /* 투구에도 궤적(실제 중계의 투구 추적선처럼) */const batted=!isPitch&&from[1]>85;const leap=batted&&!ground&&(s.nextLeap==='wall'||!arc&&!!s.nextLeap);s.nextLeap=false;if(leap)b.y=LEAP_CATCH.height; /* 뛰어올라 잡는 직선타: 공이 머리 위 높이로 온다 *//* 타구 높이(사용자 11-13: 모든 뜬 타구가 거리의 28%까지 솟아 안타·홈런도 높이 뜬 플라이처럼 보였다). 결과와 거리에 따라 정점을 달리하고, 같은 방향·거리의 타구라도 조금씩 다르게 */
 const flat=Math.hypot(b.x-a.x,b.z-a.z),hv=(Math.sin(b.x*12.9898+b.z*78.233)*43758.5453)%1,h=hv<0?hv+1:hv,apex=!batted||!arc?0:result==='HR'?flat*(.15+.09*h):result==='1B'?flat*(.05+.07*h):result==='2B'||result==='3B'?flat*(.08+.09*h):flat<40?flat*(.35+.3*h):flat*(.2+.14*h),lineApex=Math.min(5,flat*(.025+.04*h));
 const gkind=!ground?null:!batted?'ground':h<.22?'chop':h<.62?'ground':h<.8?'short':'skip', hops=ground?hopPlan(gkind,(h*7.31)%1):null, sink=batted&&!arc&&!ground&&!leap&&((h*3.7)%1)<.45; /* 땅볼 4종(찍힌 타구·땅볼·숏바운드·깔리는 땅볼), 직선타 2종(뻗는·떨어지는) */
 s.ballMotion={from:a,to:b,start:performance.now(),duration:ms,arc,ground,hops,scoop,sink,batted,leap,line:batted&&!arc&&!ground,apex,lineApex,pitch:isPitch,brk:isPitch?pitchBreak(pitch,b):null,result,receiver:isPitch?null:s.receiver};s.thrower=null;s.ball.position.copy(a);s.ball.visible=true;s.ball.scale.setScalar(isPitch?1.45:2);if(!isPitch&&from[1]>85){s.cameraHoldUntil=performance.now()+(result?s.followDelay||0:0);s.cameraMode=s.cameraHoldUntil>performance.now()?'pitch':'field';s.fieldShots++;s.follow=a.clone();}
 return true;
}
function hideBall(){if(active?.ready){active.ball.visible=false;active.ballMotion=null;if(active.trail)active.trail.visible=false;if(active.streak){active.streak.visible=false;active.streakHist.length=0;}active.dirty=true;}}
const tmp=new T.Vector3();
const STREAK_N=14,STREAK_MS=160,STREAK_PITCH_MS=150;
/* 구종별 투구 궤적(사용자 11-17: 투수의 멋진 궤적). 투수 팔 쪽(+)·아래(-) 방향 꺾임(m). 화면에서 보이게 실제보다 조금 크게. 같은 공은 늘 같은 궤적 */
const PITCH_BRK={'직구':[.12,.12],'투심':[.32,-.14],'커터':[-.16,-.04],'슬라이더':[-.34,-.22],'스위퍼':[-.55,-.08],'커브':[-.2,-.62],'체인지업':[.28,-.34],'포크':[.05,-.5]};
function pitchBreak(q,b){const B=PITCH_BRK[q?.t]||[.05,0],arm=q?.th==='좌'?-1:1,hv=Math.abs(Math.sin((b.x+3.1)*91.7+(b.y+1.3)*47.3))%1,k=1.35*(.85+.3*hv);return {x:B[0]*arm*k,y:B[1]*k};} /* 오른손 투수의 팔 쪽은 3루 쪽(+x) */
/* 바운드 계획(사용자 11-17: 땅볼·짧은 바운드 등 다양하게): 첫 높이 h0, 감쇠 r, 횟수 n, 첫 바운드 길이 비중 first */
function hopPlan(kind,h){const K={chop:{pre:.07,h0:2.4+1.6*h,r:.3,n:3,first:.46},ground:{pre:0,h0:.35+.4*h,r:.55,n:4+Math.round(h),first:.24},short:{pre:0,h0:.9+.4*h,r:.22,n:2,first:.78},skip:{pre:0,h0:.12+.08*h,r:.7,n:6,first:.14}}[kind];
 const segs=[];if(K.pre)segs.push({len:K.pre,h:0});let hh=K.h0;const tail=[];for(let i=0;i<K.n;i++){if(i===0)segs.push({len:K.first,h:hh});else tail.push({w:Math.sqrt(hh),h:hh});hh*=K.r;}const left=1-K.pre-K.first,sw=tail.reduce((a,x)=>a+x.w,0)||1;for(const x of tail)segs.push({len:x.w/sw*left,h:x.h});return {kind,segs};} /* 찍힌 타구는 먼저 타자 앞 땅에 꽂힌(pre) 뒤 높이 튄다 */
function hopY(pl,e,y0,y1){if(!pl)return y1;let acc=0;const S=pl.segs;for(let i=0;i<S.length;i++){const g=S[i];if(e<=acc+g.len||i===S.length-1){const t=Math.min(1,(e-acc)/(g.len||1));const base=i===0?y0*(1-t)+.08*t:.08;return Math.max(.06,base+4*g.h*t*(1-t));}acc+=g.len;}return y1;}
function ballAt(m,f,p){if(m.roll){const e=1.45*f-.45*f*f; /* 구르는 공: 떨어질 때 빠르게 출발해 야수에게 닿을 때도 처음 속도의 40% 가까이 남는다(사용자 11-17: 잔디에서 금방 멈춤) */p.lerpVectors(m.from,m.to,e);p.y=m.to.y+Math.max(0,m.from.y-m.to.y)*Math.pow(1-Math.min(1,f/.35),2)+Math.abs(Math.sin(e*Math.PI*3))*(1-e)*.3;return p;}
 p.lerpVectors(m.from,m.to,f);const d=m.from.distanceTo(m.to);if(m.arc){const g=Math.pow(f,1.12);p.y+=4*g*(1-g)*(m.apex||Math.min(32,d*.28));} /* 정점이 중간보다 조금 뒤(올라갈 때보다 떨어질 때 가파르게) */else if(m.line){const k=m.sink?Math.min(1,f/.8):f;p.y+=Math.sin(Math.PI*(m.sink?Math.pow(k,.7):k))*(m.lineApex||Math.min(5,d*.06))*(m.sink&&f>.8?Math.max(0,1-(f-.8)/.2*.6):1);} /* 직선타: 평평하게 뻗는 것과, 일찍 정점을 찍고 떨어지는 것 */
 if(m.ground){const e=1-Math.pow(1-f,1.25);p.lerpVectors(m.from,m.to,e);p.y=hopY(m.hops,e,m.from.y,m.to.y);} /* 땅볼: 바운드마다 높이가 줄어드는 포물선(종류는 flight에서 고른다), 굴러가며 조금씩 느려진다 */
 if(m.scoop){const bounce=.82;p.y=f<bounce?m.from.y*(1-f/bounce)+.06*(f/bounce):.06+(m.to.y-.06)*(f-bounce)/(1-bounce)+.14*Math.sin(Math.PI*(f-bounce)/(1-bounce));}
 if(m.pitch){const w=f-f*f*f;if(m.brk){p.x-=m.brk.x*w;p.y-=m.brk.y*w;}p.y+=Math.sin(Math.PI*f)*.06;} /* 구종별 꺾임: 처음엔 꺾이는 반대쪽을 향하다가 홈 근처에서 크게 꺾여 목표 지점에 닿는다(f-f³: 끝으로 갈수록 꺾임이 몰린다) */return p;}
// 낙하 뒤 굴러가기: 지금 공 위치에서 멈출 곳까지 감속하며 구른다.
function roll(to,ms){const s=active;if(!s?.ready)return false;const from=s.ball.position.clone();s.ballMotion={from,to:point(to,.08),start:performance.now(),duration:ms,roll:true};s.ball.visible=true;if(s.trail)s.trail.visible=false;s.follow=from.clone();s.cameraMode='field';s.dirty=true;return true;}
function tick(now){const s=active;if(!s?.ready)return;if(!s.host.isConnected){dispose();return;}if(s.software&&s.rafFn!==requestAnimationFrame){s.rafFn=requestAnimationFrame;const nat=f=>typeof f==='function'&&/\[native code\]/.test(Function.prototype.toString.call(f));s.realClock=nat(requestAnimationFrame)&&nat(performance.now);} /* 점검 스크립트가 시계·프레임을 직접 돌리면(가짜 시계) 쉬지 않는다: 그 프레임 간격은 실제 그리기 시간이 아니다 */
 if(s.software&&s.realClock){const gap=now-(s.tickAt||now);s.tickAt=now;if(now<(s.holdUntil||0)||(s.rendered&&gap>120&&(s.holdUntil=now+Math.min(gap,2000)))){s.rendered=false;s.frame=requestAnimationFrame(tick);return;}} /* 소프트웨어 WebGL(점검 자동화의 SwiftShader)은 한 장에 2초 안팎 걸려, 쉬지 않고 그리면 메인 스레드가 GPU 대기에 묶여 클릭·키 입력이 수십 초 밀렸다(check-site '일시정지' 클릭 30초 초과). 그린 시간만큼 쉬어 입력이 처리될 틈을 둔다 */const dt=Math.max(0,(now-s.last)/1000);s.last=now;
 if(s.host.getBoundingClientRect().width){const moving=!!s.ballMotion||(s.props||[]).some(p=>!p.landed)||[...s.actors.values()].some(a=>a.move||a.faceYaw!=null||a.blendUntil||(a.action&&!a.action.paused));for(const a of s.actors.values()){if(a.leaveAt&&now>=a.leaveAt){if(a.leaveThen){const n=a.leaveThen,q=a.root.position;a.leaveThen=null;a.move={from:q.clone(),to:n.to,start:now,duration:n.ms,ta:0,yaw:Math.atan2(n.to.x-q.x,n.to.z-q.z),rate:.8};a.leaveAt=now+n.ms;pose(a,'jog',false,{loop:true,rate:1,fade:.25});}else{a.leaveAt=0;hide(a.key);continue;}}if(a.move){const m=a.move,f=moveF(m,now);a.root.position.lerpVectors(m.from,m.to,f);const delta=Math.atan2(Math.sin(m.yaw-a.root.rotation.y),Math.cos(m.yaw-a.root.rotation.y));a.root.rotation.y+=m.snapYaw&&f>=1?delta:delta*(1-Math.exp(-(m.snapYaw?24:12)*dt));if(m.ta&&m.rate&&a.action&&/^run/.test(a.motion)){const tt=now-m.start;if(tt<m.ta+50)a.action.setEffectiveTimeScale(Math.max(.3,m.rate*Math.min(1,tt/m.ta)));} /* 가속 중에는 발 구르는 속도도 함께 올린다(발 미끄러짐 방지) */
  if(f>=1){a.move=null;a.lastMoveEnd=now;if(m.then)m.then();else if(!m.keepPose){pose(a,a.role==='batter'?'idle':idle(a),true,{fade:.16});if(a.role==='field'||a.role==='runner')a.faceYaw=Math.atan2(-a.root.position.x,-a.root.position.z);}}} /* 멈춘 뒤 달려온 방향(예: 펜스 쪽)을 보고 굳지 않게 홈 쪽으로 천천히 돈다 */
  else if(a.faceYaw!=null){const delta=Math.atan2(Math.sin(a.faceYaw-a.root.rotation.y),Math.cos(a.faceYaw-a.root.rotation.y));if(Math.abs(delta)<.02){a.root.rotation.y=a.faceYaw;a.faceYaw=null;}else a.root.rotation.y+=delta*(1-Math.exp(-5*dt));}advanceActor(a,now);poseWorld(a,now);}
 for(const p of s.props||[]){const age=Math.max(0,(now-p.start)/1000)*p.rate,time=Math.min(age,p.duration);if(!p.landed){p.object.position.copy(p.from).addScaledVector(p.velocity,time);p.object.position.y-=4.9*time*time;p.object.rotateX(dt*11*p.rate);p.object.rotateZ(dt*7*p.rate);if(p.object.position.y<=.06||age>=p.duration){p.object.position.y=.06;p.object.rotation.set(Math.PI/2,0,p.side*.4);p.landed=true;}}}
 const m=s.ballMotion;if(m){const f=clamp((now-m.start)/m.duration,0,1);if(m.receiver&&!['1B','2B','3B','HR'].includes(m.result)&&f>.65){const receiver=s.actors.get(m.receiver);if(receiver?.gloveGrip){receiver.root.updateMatrixWorld(true);const pocket=receiver.gloveGrip.getWorldPosition(new T.Vector3());m.to.lerp(pocket,.5);}}ballAt(m,f,s.ball.position);s.ball.rotation.x+=dt*30;if(s.streak){if(m.roll){s.streakHist.length=0;s.streak.visible=false;}else{const H=s.streakHist,win=m.pitch?STREAK_PITCH_MS:STREAK_MS;H.push({t:now,p:s.ball.position.clone()});while(H.length&&now-H[0].t>win)H.shift();if(H.length>STREAK_N)H.splice(0,H.length-STREAK_N);const pos=s.streak.geometry.attributes.position,col=s.streak.geometry.attributes.color;for(let n=0;n<H.length;n++){const q=H[H.length-1-n],c=Math.pow(1-n/Math.max(1,H.length-1),1.4);q.p.toArray(pos.array,n*3);col.setXYZ(n,c,c*.93,c*.75);}pos.needsUpdate=true;col.needsUpdate=true;s.streak.geometry.setDrawRange(0,H.length);s.streak.visible=H.length>1;}}if(!m.pitch&&s.follow){s.follow.copy(s.ball.position);if(now>=s.cameraHoldUntil&&s.cameraMode!=='hero')s.cameraMode='field';}if(!m.pitch){const k=clamp(s.camera.position.distanceTo(s.ball.position)*Math.tan(s.camera.fov*Math.PI/360)*.26,2,9);s.ball.scale.setScalar(k);s.ball.position.y=Math.max(s.ball.position.y,.037*k);} /* 화면에 보이는 크기 기준(줌으로 당겨 잡으면 키우지 않는다). 키운 만큼 들어 올려 땅에 박히지 않게(사용자 11-13) */ /* 타구·송구는 멀어질수록 공을 키워 점으로라도 보이게(궤적 선 대신) */if(false&&m.pitch&&s.trail){const back=160/m.duration;for(let n=0;n<16;n++)ballAt(m,Math.max(0,f-back*n/15),tmp).toArray(s.trailPoints,n*3);s.trail.geometry.attributes.position.needsUpdate=true;s.trail.geometry.setDrawRange(0,16);}}
 if(!s.ballMotion&&s.streak?.visible){s.streak.visible=false;s.streakHist.length=0;}
 umpireAvoid(s,now,dt);
 if(s.umpCallUntil){if(now<s.umpCallUntil){for(const u of s.umps||[])if(u.call)advanceActor(u,now);s.dirty=true;}else{for(const u of s.umps||[])if(u.call)umpireRest(u);s.umpCallUntil=0;s.dirty=true;}}
 if(s.followRunner){const runner=s.actors.get(s.followRunner);if(runner?.root.visible){s.follow=runner.root.position.clone().add(v(0,1,0));if(s.cameraMode!=='hero')s.cameraMode='field';s.cameraFrames=Math.max(s.cameraFrames,2);}}
 if(s.ring){const a=s.actors.get(s.focusKey);s.ring.visible=false; /* 야수 발밑 원은 그리지 않는다: 실제 중계에 없는 표시(사용자 11-13). 누가 처리하는지는 이름표 강조로만 */if(a){s.ring.position.copy(a.root.position);s.ring.position.y=.05;s.ring.material.color.set(a.highlight?.includes('아웃')?0xffab84:0xffd979);}}
 if(s.dirty||moving||s.cameraFrames>0||s.visibility?.cheer||s.bench?.cheer){CLOTH_T.value=now/1000;setCamera(false,dt);cullStands(s.visibility,s.camera,now);if(tickBench(s.bench,now))s.dirty=true;(()=>{ try{ s.renderer.render(s.scene,s.camera); }catch(e){ s.renderErr=(s.renderErr||0)+1; s.dirty=true; if(s.renderErr===1)console.warn('3D frame skipped',e&&e.message); } })() /* a shader program not ready yet (three.js currentProgram.isReady, GA4 12-02: 206 people) skips one frame instead of throwing every frame */;s.renderFrames++;s.rendered=true;if(now-s.labelAt>32||s.dirty){layoutLabels(s);s.labelAt=now;}if(s.landing&&s.landingLabel){const p=new T.Vector3(...s.landing.position);p.y+=1.2;p.project(s.camera);s.landingLabel.style.transform=`translate(${((p.x+1)*s.host.clientWidth/2).toFixed(1)}px,${((1-p.y)*s.host.clientHeight/2).toFixed(1)}px) translate(-50%,-100%)`;}s.dirty=false;if(s.cameraFrames>0)s.cameraFrames--;}}
 s.frame=requestAnimationFrame(tick);
}
function dispose(){const s=active;if(!s)return;active=null;pendingData=null;cancelAnimationFrame(s.frame);s.resizeObserver?.disconnect();s.cardObserver?.disconnect();for(const a of s.actors.values())clearActor(a);for(const u of s.umps||[])clearActor(u);for(const c of s.coaches||[])clearActor(c);disposeBench(s.bench);s.customMaterials.forEach(m=>m.dispose());s.ownedTextures.forEach(t=>t.dispose());s.landingRing?.geometry.dispose();s.landingRing?.material.dispose();s.ring?.geometry.dispose();s.ring?.material.dispose();s.trail?.geometry.dispose();s.trail?.material.dispose();s.trailDots?.material.dispose();s.floor?.geometry.dispose();s.floor?.material.dispose();s.env.dispose();s.light.shadow.dispose();s.ownedTextures.forEach(t=>{if(t.image instanceof HTMLCanvasElement){t.image.width=0;t.image.height=0;}}); /* 사파리는 2D 캔버스 메모리를 늦게 돌려준다: 바로 비운다 */s.renderer.renderLists.dispose();s.renderer.domElement.remove();s.labels?.remove();}
function viewPitcher(on=true,angle='side'){const s=active;if(!s?.ready)return;s.pitcherView=angle;s.cameraMode=on?'pitcherSide':'pitch';setCamera(true);s.dirty=true;s.cameraFrames=1;}
function viewBatter(on=true,angle='side'){const s=active;if(!s?.ready)return;s.batterView=angle;s.cameraMode=on?'batterSide':'pitch';setCamera(true);s.dirty=true;s.cameraFrames=1;}
/* 점검용: 역할(batter/pitcher/catcher)의 선수를 클립의 정확한 시각 자세로 멈춘다(느린 그래픽에서도 프레임별 비교) */
function posePreview(role,name,t){const s=active,a=role.startsWith('ump_')?s?.umps?.find(u=>u.key===role):[...(s?.actors.values()||[])].find(x=>role==='pitcher'?x.pitcher:x.role===role);if(!a)return null;const keep={_gaze:a._gaze,_gaze2:a._gaze2};const action=playPose(a,name,{freeze:true,fade:0});if(!action)return null;Object.assign(a,keep); /* 프레임 넘기기 미리보기도 연속 재생처럼: 시작 자세(0.04초)가 시선 필터를 초기화하지 않게 */action.paused=false;action.time=Math.min(t,action.getClip().duration);updatePose(a,0);action.paused=true;if(a.pitcher)a.root.rotation.y=name.startsWith('pitch_')?Math.PI:actorFacing(a);s.dirty=true;return action.getClip().duration;}
/* 점검용: 역할별 선수의 관절·배트 위치(월드) */
function bonesOf(role){const s=active,a=role==='umpire'?s?.umps?.[0]:[...(s?.actors.values()||[])].find(x=>role==='pitcher'?x.pitcher:x.role===role);if(!a)return null;s.scene.updateMatrixWorld(true);const r={yaw:a.root.rotation.y,left:a.left};for(const n of BONES)r[n]=a.model.getObjectByName('mixamorig'+n)?.getWorldPosition(new T.Vector3()).toArray();{const h=a.model.getObjectByName('mixamorigHead');if(h)r.headFwd=new T.Vector3(0,0,1).applyQuaternion(h.getWorldQuaternion(new T.Quaternion())).toArray();}if(a.bat){const bb=new T.Box3().setFromObject(a.bat),g=a.bat.getWorldPosition(new T.Vector3());r.batGrip=g.toArray();const c=bb.getCenter(new T.Vector3());r.batTip=g.clone().add(c.sub(g).multiplyScalar(2)).toArray();}return r;}
/* 디버그: 몸통 두께 측정용 — 뼈별 지배 정점(월드) 일부 */
function meshProbe(role,step=3){const s=active,a=[...(s?.actors.values()||[])].find(x=>role==='pitcher'?x.pitcher:x.role===role);if(!a)return null;s.scene.updateMatrixWorld(true);const out=[];a.model.traverse(o=>{if(!o.isSkinnedMesh)return;const P=o.geometry.attributes.position,SI=o.geometry.attributes.skinIndex,SW=o.geometry.attributes.skinWeight,v=new T.Vector3();for(let i=0;i<P.count;i+=step){o.getVertexPosition(i,v);o.localToWorld(v);let bi=0,bw=-1;for(let k=0;k<4;k++){const w=SW.getComponent(i,k);if(w>bw){bw=w;bi=SI.getComponent(i,k);}}out.push([v.x,v.y,v.z,o.skeleton.bones[bi]?.name.replace('mixamorig','')]);}});return out;}
/* 수비 배치 보기: 이닝 시작 때 수비수마다 '#번호 이름 / 포지션 · 수비 · 어깨' 카드. 끝나면 원래 이름표·투구 화면으로 돌아간다 */
function defenseView(cards,ms=2600){const s=active;if(!s?.ready)return false;s.defense={cards:cards||{},until:performance.now()+ms};for(const a of s.actors.values()){const c=s.defense.cards[a.key];if(!a.labelName||!c)continue;a.labelName.textContent=c.title;a.labelRole.textContent=c.line;a.label.classList.add('card');}s.cameraMode='defense';setCamera(true);s.dirty=true;s.cameraFrames=2;return true;}
function endDefenseView(){const s=active;if(!s?.defense)return;s.defense=null;for(const a of s.actors.values())if(a.label?.classList.contains('card')){a.label.classList.remove('card');const t=s.desired?.targets?.find(t=>t.k===a.key);if(t)updateLabel(a,t);}if(s.cameraMode==='defense'){s.cameraMode='pitch';setCamera(true);}s.dirty=true;s.cameraFrames=2;}
function hero(key,ms=1400){const s=active;if(camFixed||!s?.ready||!s.actors.get(key))return false;const prev=s.cameraMode;s.heroKey=key;s.cameraMode='hero';setCamera(false);s.dirty=true;s.cameraFrames=Math.max(s.cameraFrames||0,Math.ceil(ms/16));clearTimeout(s.heroT);s.heroT=setTimeout(()=>{if(active===s&&s.cameraMode==='hero'){s.cameraMode=prev==='hero'?'field':prev;s.heroKey=null;s.dirty=true;}},ms);return true;}
function viewBoard(on=true){const s=active;if(!s?.ready)return;s.cameraMode=on?'scoreboard':'pitch';setCamera(true);s.dirty=true;s.cameraFrames=1;}
/* 주루 코치: 공격 팀 유니폼으로 1·3루 코치 박스에 한 명씩(선 바깥 약 4m). 멈춘 자세라 매 프레임 계산이 없다. 공수가 바뀌면 유니폼이 바뀐다 */
const COACH_BOX=[[-23.6,0,13.2],[23.6,0,13.2]];
function syncCoaches(s,data){const t=data.targets?.find(t=>/(^| )of( |$)/.test(t.cls||''));if(!t)return;const u={...t.u};delete u.bat;delete u.pose;const key=JSON.stringify(u);if(s.coachKey===key)return;s.coachKey=key;for(const c of s.coaches||[])clearActor(c);
 s.coaches=COACH_BOX.map((pos,i)=>{const a=makeActor({k:'coach_'+i,cls:'of run',u,lab:''});a.label?.remove();a.labelLine?.remove();a.label=a.labelLine=null;a.noLabel=true;a.post=null;a.role='coach';a.root.position.set(...pos);a.root.rotation.y=Math.atan2(-pos[0],-pos[2]);a.ump={k:'coach',pos};a.readyClip='coach_ready';playPose(a,'coach_ready',{freeze:true,fade:0});return a;});}
/* 홈 승부를 기다리는 포수: 송구가 오기 전부터 무릎을 굽히고 미트를 낮춰 선다(사용자 11-13) */
function brace(key,from){const s=active,a=s?.actors.get(key);if(!a||!a.root.visible)return;a.move=null;if(from){const p=point(from);a.root.rotation.y=Math.atan2(p.x-a.root.position.x,p.z-a.root.position.z);}playPose(a,'catcher_block',{freeze:true,fade:.25});s.dirty=true;}
function cheer(level=.6,home=true,phase='result'){const s=active;if(!s?.ready)return;cheerStands(s.visibility,level,home,phase);if(phase!=='anticipate'&&level>=.85)cheerBench(s.bench,home);s.dirty=true;}
function batted(result,hold=0,leap=false){const s=active;if(!s)return;s.nextBatted=result;s.nextLeap=leap;s.followDelay=hold;s.receiver=null;s.thrower=null;s.landing=null;if(s.landingRing)s.landingRing.visible=false;if(s.landingLabel)s.landingLabel.hidden=true;}
function trackRunner(key){if(active){active.followRunner=key;active.dirty=true;}}
/* back to the broadcast's home view after a play the camera followed (rundown, owner 12-03): eases back instead of cutting */
function viewHome(){const s=active;if(!s?.ready)return;s.followRunner=null;s.follow=null;if(s.cameraMode==='field')s.cameraMode='pitch';s.dirty=true;s.cameraFrames=Math.max(s.cameraFrames,90);}
function reactToPlay(key,clip,lookAt){
 const s=active,a=s?.actors.get(key);
 if(!s?.ready||!a?.root.visible||a.leaveAt||!a.clips.some(c=>c.name===clip))return false;
 if(a.move){
  if(moveF(a.move,performance.now())<1)return false;
  a.root.position.copy(a.move.to);a.move=null;
 }
 if(lookAt){
  const p=point(lookAt);
  a.root.rotation.y=Math.atan2(p.x-a.root.position.x,p.z-a.root.position.z);
 }
 pose(a,clip);
 hero(key,1000);
 s.dirty=true;
 return true;
}
function confirmLanding(){const s=active;if(!s?.landing)return '';s.landing.text=s.landing.fullText;s.landingLabel.textContent=s.landing.text;s.dirty=true;return s.landing.text;}
function landed(pending=false){const s=active,m=s?.ballMotion;if(!s||!m)return '';const p=m.to.clone(),angle=Math.atan2(p.x,p.z)*180/Math.PI,direction=angle>28?'좌익선상':angle>10?'좌중간':angle< -28?'우익선상':angle< -10?'우중간':'중앙',kind={HR:'홈런','1B':'안타','2B':'2루타','3B':'3루타'}[m.result]||'타구';s.ball.position.copy(p);s.ballMotion=null;if(s.trail)s.trail.visible=false;s.follow=p.clone();if(m.result==='HR')umpireCall('homerun',0,p); /* 홈런: 타구 쪽에 가까운 누심이 신호 */s.landing={position:p.toArray(),result:m.result,fullText:direction+' '+(m.result==='HR'?'관중석':'그라운드')+' · '+kind,text:direction+' '+(m.result==='HR'?'관중석':'그라운드')+' · '+(pending?(m.ground?'내야를 빠져나가는 타구 · 주자 진루 중':'타구 낙하 · 주자 진루 중'):kind)};s.landingRing.position.copy(p);s.landingRing.position.y+=.03;s.landingRing.visible=false;s.landingLabel.textContent=s.landing.text;s.landingLabel.hidden=true; /* 낙하 지점 원·이름표는 그리지 않는다: 실제 중계에 없는 표시(사용자 11-13). 낙하 위치 문구는 아래 자막으로만 */s.dirty=true;s.cameraFrames=24;return s.landing.text;}
function batFlip(key,ms=1200){const s=active,a=s?.actors.get(key);if(!a?.bat||!s.ready)return false;advanceActor(a,performance.now());a.root.updateMatrixWorld(true);const object=a.bat.clone();a.bat.matrixWorld.decompose(object.position,object.quaternion,object.scale);object.visible=true;s.scene.add(object);a.bat.visible=false;const side=a.left?-1:1;s.props.push({kind:'bat',object,from:object.position.clone(),velocity:v(side*3.6,4.2,-2),side,start:performance.now(),duration:1.2,rate:1200/ms,landed:false});pose(a,'celebrate',false,{fade:.12,rate:1.4});s.events.push({key,phase:'홈런 빠던',at:performance.now()});s.dirty=true;return true;}
function benchClear(targets,ms=1800){const s=active;if(!s?.ready)return false;showBench(s.bench,false);cancelMotion();s.cameraMode='incident';s.incident={phase:'모여드는 중',extras:targets.map(t=>t.k),origins:targets.map(t=>({k:t.k,pt:t.from}))};let index=0;for(const a of s.actors.values()){if(a.pitcher||a.role==='batter'||a.role==='catcher'){move(a.key,[47+(index%3)*3,82-index],ms);index++;}}for(let i=0;i<targets.length;i++){const t=targets[i],a=makeActor(t);s.actors.set(t.k,a);a.root.position.copy(point(t.from));a.root.rotation.y=actorFacing(a);move(t.k,t.pt,ms);}s.dirty=true;s.events.push({key:'bench',phase:'벤치 클리어링 시작',at:performance.now()});return true;}
/* 끝내기·우승 세리머니: 더그아웃에서 선수들이 뛰어나와 한곳에 모여 환호한다. 벤치 클리어링과 같은 방식으로 임시 선수를 만들고, 다음 sync 때 치워진다 */
function celebrate(targets,ms=1800,center=null){const s=active;if(!s?.ready||!targets?.length)return false;showBench(s.bench,false);for(const a of s.actors.values()){if(a.leaveAt){a.leaveAt=0;a.leaveThen=null;}}s.cameraMode='incident';s.follow=null;s.incident={phase:'세리머니',extras:targets.map(t=>t.k),origins:[],party:true,center:point(center||[50,89])};for(const t of targets){let a=s.actors.get(t.k);if(!a){a=makeActor(t);s.actors.set(t.k,a);a.root.position.copy(point(t.from));}a.noLabel=true;if(a.label)a.label.hidden=true;if(a.labelLine)a.labelLine.style.display='none';move(t.k,t.pt,ms);}s.dirty=true;s.events.push({key:'party',phase:'세리머니 시작',at:performance.now()});return true;}
function celebrateCheer(center){const s=active;if(!s?.incident?.party)return;const c=point(center||[50,89]);let n=0;for(const k of s.incident.extras){const a=s.actors.get(k);if(!a)continue;if(a.move){a.root.position.copy(a.move.to);a.move=null;}a.root.rotation.y=Math.atan2(c.x-a.root.position.x,c.z-a.root.position.z)+(((n*53)%11)/11-.5)*1.1;pose(a,'celebrate',false,{loop:true,rate:.8+.45*((n++*37)%10)/10,fade:.2});const act=a.action;if(act)act.time=((n*29)%13)/13*(act.getClip().duration||1); /* 몸 방향·박자·시작 시점을 사람마다 달리(한 동작을 다 같이 하는 군무처럼 보이지 않게) */}s.incident.phase='환호';s.dirty=true;}
function benchGather(separate=false){const s=active;if(!s?.incident)return;s.incident.phase=separate?'진정 중':'언쟁';let n=0;for(const a of s.actors.values()){if(!a.move&&!s.incident.extras.includes(a.key)&&!a.pitcher&&a.role!=='batter'&&a.role!=='catcher')continue;if(a.move){a.root.position.copy(a.move.to);a.move=null;}a.root.rotation.y=a.root.position.x>0?-Math.PI/2:Math.PI/2;pose(a,separate||a.role==='catcher'?'coach_stop':n++%2?'mound_talk':'mound_talk_cover',false,{fade:.2});}s.dirty=true;}
function benchReturn(ms=1800){const s=active;if(!s?.incident)return;s.incident.phase='벤치 복귀';for(const t of [...(s.desired?.targets||[]),...s.incident.origins]){const a=s.actors.get(t.k);if(a&&a.root.position.distanceTo(point(t.pt))>.2)move(t.k,t.pt,ms);}s.dirty=true;}
function actorDistance(key,to){const a=active?.actors.get(key);if(!a)return null;if(a.move){const m=a.move,f=moveF(m,performance.now());a.root.position.lerpVectors(m.from,m.to,f);}return a.root.position.distanceTo(point(to));}
function distance(from,to){return point(from).distanceTo(point(to));}
function ready(){return !!active?.ready;}
// 투구폼 점검용 관절 위치(골반·척추·머리·팔다리).
const BONES=['Hips','Spine2','Neck','Head','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand'];
function info(details=false){const s=active;if(!s)return null;const r={bench:benchInfo(s.bench),crowd:{cheer:!!s.visibility?.cheer,phase:s.visibility?.cheer?.phase||null,home:s.visibility?.cheer?.home??null,level:s.visibility?.cheer?.level??0,raised:s.visibility?.raised||0,keep:s.visibility?.keep,colored:(s.visibility?.batches||[]).filter(b=>b.colors).length,coaches:(s.coaches||[]).length},umps:(s.umps||[]).map(u=>({k:u.ump.k,x:u.root.position.x,z:u.root.position.z,clip:u.motion,call:u.call?.kind||null,yaw:u.root.rotation.y,rh:boneByName(u,'RightHand')?.getWorldPosition(new T.Vector3()).y,lh:boneByName(u,'LeftHand')?.getWorldPosition(new T.Vector3()).y})),ball:s.ball?.visible?s.ball.position.toArray():null,ballTo:s.ballMotion?.to?.toArray()||null,ballPitch:!!s.ballMotion?.pitch,ready:s.ready,actors:s.actors.size,camera:s.cameraMode,cameraStyle:camFixed?"fixed":"move",fieldShots:s.fieldShots,position:s.camera.position.toArray(),calls:s.renderer.info.render.calls,triangles:s.renderer.info.render.triangles,renderFrames:s.renderFrames,standInstances:s.visibility?{total:s.visibility.total,visible:s.visibility.visible}:null,pixelRatio:s.renderer.getPixelRatio(),memory:{textures:s.renderer.info.memory.textures,geometries:s.renderer.info.memory.geometries},board:s.boardData,events:s.events,incident:s.incident,props:(s.props||[]).map(p=>({kind:p.kind,position:p.object.position.toArray(),landed:p.landed})),landing:s.landing};
 if(details&&s.ready){s.scene.updateMatrixWorld(true);r.players=[...s.actors.values()].map(a=>({leaveIn:a.leaveAt?Math.round(a.leaveAt-performance.now()):0,tickLag:Math.round(performance.now()-s.last),key:a.key,id:a.id,role:a.role,pitcher:a.pitcher,left:a.left,visible:a.root.visible,moving:!!a.move,playing:!!a.action&&!a.action.paused&&a.action.isRunning(),delivery:a.delivery,actionTime:a.action?.time,actionDuration:a.action?.getClip().duration,actualClip:a.action?.getClip().name,actionRate:a.action?.getEffectiveTimeScale(),motionHistory:a.motionHistory,motion:a.motion,highlight:a.highlight,label:a.labelName?.textContent,yaw:a.root.rotation.y,position:a.root.position.toArray(),headForward:a.head?v(0,0,1).transformDirection(a.head.matrixWorld).toArray():null,headPosition:a.head?.getWorldPosition(new T.Vector3()).toArray(),chestForward:a.shoulderL&&a.shoulderR?a.shoulderL.getWorldPosition(new T.Vector3()).sub(a.shoulderR.getWorldPosition(new T.Vector3())).cross(v(0,1,0)).normalize().toArray():null,batVisible:a.bat?.visible,heldBallVisible:a.heldBall?.visible,grip:a.releaseGrip?.getWorldPosition(new T.Vector3()).toArray()}));const pitcher=[...s.actors.values()].find(a=>a.pitcher);if(pitcher)r.pitcherBones=Object.fromEntries(BONES.map(n=>[n,pitcher.model.getObjectByName('mixamorig'+n)?.getWorldPosition(new T.Vector3()).toArray()]));r.ball=s.ball.position.toArray();r.flight=s.ballMotion?{from:s.ballMotion.from.toArray(),to:s.ballMotion.to.toArray(),pitch:s.ballMotion.pitch}:null;r.look=s.look.toArray();}
 return r;}

export {inPark,wallGap,hero,cameraStyle,celebrate,celebrateCheer,brace,cheer,leave,umpireCall,meshProbe,bonesOf,posePreview,audioData,viewPitcher,viewBatter,carom,roll,mount,sync,hitByPitch,move,slide,fieldSlide,tag,hide,windup,swing,pitchReleaseMs,swingContactMs,swingFollowRemainingMs,batterWalkIn,distance,actorDistance,batFlip,pitcherBeat,benchClear,benchGather,benchReturn,flight,hideBall,cancelMotion,dispose,ready,info,scoreboard,focus,receive,caught,throwing,prefetch,viewBoard,defenseView,endDefenseView,batted,trackRunner,viewHome,reactToPlay,confirmLanding,landed};
