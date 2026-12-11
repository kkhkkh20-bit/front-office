/* Café416: actual expansion takeover + amateur pick + GM succession, then native
   portrait selection. No fake kit variants, pixels, player IDs, or world RNG.
   PORTRAIT_UI_SOURCE can point at an old selector for the failing control. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const engine=require('./build.cjs').build({root,write:false,embedded3d:false}).engine;
// Embedded image bytes are irrelevant to selector proof; keep real sheet metadata.
const data=['00a2_badges_exp_data.js','00d_faces_data.js','00h_more_faces2_data.js','00i_foreign17_data.js','00j_faces_v18_data.js','00l_faces_v23_data.js','00m_faces_v21_data.js']
  .map(f=>read('src/ui/assets/'+f).replace(/"data:image\/[^"]*"/g,'"data:image/webp;base64,AA=="')).join('\n');
const selector=process.env.PORTRAIT_UI_SOURCE?fs.readFileSync(process.env.PORTRAIT_UI_SOURCE,'utf8'):read('src/ui/assets/77_assets_ui.js');
const av=read('src/ui/shell/02_work_tabs.js').split('\n').find(l=>l.startsWith('function avImg('));
const result=new Function('assert','assetExists',engine+'\nconst A={},UI={cast:null}; const document={addEventListener(){}};\n'+data+'\n'+selector+'\n'+read('src/ui/assets/77a_face_life.js')+'\n'+read('src/ui/assets/78_portraits27.js')+'\n'+av+'\n'+read('src/ui/players/72_cosmetic.js')+String.raw`
return (()=>{
 let checks=0; const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;},ok=(v,msg)=>{assert.ok(v,msg);checks++;};
 const pure=(label,fn)=>{const before=JSON.stringify(G),rng=FO_RNG;FO_RNG=()=>{throw Error(label+': engine RNG read');};let v;
   try{v=fn();}finally{FO_RNG=rng;}eq(JSON.stringify(G),before,label+': whole save unchanged');return v;};
 withRng(1124416,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(0);hireMgr(G.mmarket[0].id,3);});
 eq(G.teams.length,10,'native initial ten clubs');
 G.gmP={name:'전임단장',age:61,face:'p8:0',bg:'corp',bgDone:true,y0:2026,d0:G.day};
 G.year=2051;G.startY=2026;G.cal=buildCalendar(G.year);G.day=dnum(2051,11,20);
 G.exp={stage:'approved',ay:2051,city:'청주',nick:'팰컨스',region:'충청',market:.88,parent:'청주그룹',userGm:true,hist:[]};
 withRng(1124417,()=>expDraft());eq(G.teams.length,11,'real expansion draft');eq(G.user,10,'real takeover');
 // Old save faceT borrowed Daegu even after the dedicated green kit migration.
 G.teams[10].hue=Math.round(u01('expHue',10)*360);delete G.faceT[10];const borrowed=faceTeamOf(10);expKitMigrate();
 eq(borrowed,7,'native legacy blue fallback');eq(G.teams[10].hue,155,'actual green kit');
 withRng(1124418,()=>makeDraftClass());
 const ids=G.draftClass.filter(id=>G.players[id].college&&!G.players[id].ovsRet).slice(0,2);
 eq(ids.length,2,'native new college rookies');for(const id of ids)amIdx(G.players[id]);
 G.draft={y:G.year,cur:0,done:false,cls:ids,picks:[{rd:1,no:1,tid:10,pid:null},{rd:1,no:2,tid:0,pid:null}]};
 ok(doPick(ids[0]),'real expansion rookie pick');ok(doPick(ids[1]),'real original-club pick');
 G.year=2052;G.cal=buildCalendar(G.year);G.day=dnum(2052,2,1);worldReset();
 const target=G.players[ids[0]],other=G.players[ids[1]],fam=JSON.stringify(G.fam[target.id]);
 // Capture exactly what the native renderer would crop; real file URLs checked below.
 const originalCut=faceCut,originalSheets=faceSheets,originalCutRenderer=face6Cut;faceCut=(a,b)=>a?{...a,...(b?{b:true}:{})}:null;
 faceImg=(key,src,o)=>src?{key,src,...o,ok:true}:null;
 const before=pure('first expansion list/profile read',()=>{
   const a=face6Src(target);eq(a.s,'am','expansion uses the same amateur identity');
   eq(a.t,'expansion_a','uniform comes from actual affiliation');eq(a.c,G.fam[target.id].c,'same source identity');eq(face6Idx(target),null,'profile preflight does not allocate another face');
   return a;});
 eq(JSON.stringify(G.fam[target.id]),fam,'amateur identity retained');
 ok(!Object.hasOwn(G.f6||{},target.id),'no new persistent allocation required');
 const sheets=(p,b)=>faceSheets(face6Src(p),b).map(x=>x.im.src);
 for(const big of [false,true]){const urls=pure('real expansion sheet '+big,()=>sheets(target,big));
   ok(urls.length>0,'real sheet exists');for(const u of urls){ok(u.startsWith('data:')||u.includes('/hs_home.webp'),'existing neutral FACE21 source, recolored at render time');ok(assetExists(u),'physical asset exists');}}
 const formerAddress={s:'am',t:FACE21.teams[String(borrowed)],c:JSON.parse(fam).c};
 ok(faceKeyOf(before)!==faceKeyOf(formerAddress),'old blue cache key cannot mask new green sprite');
 eq(pure('repeat/bust/profile read',()=>Array.from({length:6},()=>[face6Src(target),face6Idx(target),face6Bust(before)])),
   Array.from({length:6},()=>[before,null,{...before,b:true}]),'small/large/profile stable');
 const portraitMaps=JSON.stringify([G.fam,G.f6,G.faceT]);
 eq(withRng(1124419,()=>gmSucceed({name:'후임단장',age:40,face:'p8:1',bg:'corp'},'사용자')),'','actual GM succession');
 eq(G.gmLine.length,1,'succession really occurred');eq(JSON.stringify([G.fam,G.f6,G.faceT]),portraitMaps,'succession leaves face maps alone');
 eq(pure('after succession',()=>face6Src(target)),before,'no predecessor club uniform after succession');
 const saved=JSON.stringify(G);G=JSON.parse(saved);worldReset();
 eq(pure('save reload',()=>face6Src(G.players[target.id])),before,'fallback survives reload');
 const p=G.players[target.id];
 G.gmP.name='다른 단장';G.gmP.face='p8:20';G.teams[10].nick='새이름';G.teams[10].hue=2;
 eq(pure('GM/cosmetic rename',()=>face6Src(p)),before,'stable ID and actual kit, independent of lineage/name/hue');
 const unchangedKit=a=>{const {life,...identity}=a;return identity;};
 const oldAge=p.age,oldWeight=p.wtE,hadWeight=Object.hasOwn(p,'wtE');
 p.age=38;const aged=pure('aging',()=>face6Src(p));
 eq(unchangedKit(aged),unchangedKit(before),'aging preserves slot and kit');
 eq(aged.life>>2,2,'38-year-old uses third age stage');
 p.wtE=120;const heavier=pure('weight change',()=>face6Src(p));
 eq(unchangedKit(heavier),unchangedKit(aged),'weight preserves slot and kit');
 eq(heavier.life&3,3,'heavier player uses fourth weight stage');
 ok(faceKeyOf(heavier)!==faceKeyOf(aged),'different build regenerates cached crop');
 p.age=oldAge;if(hadWeight)p.wtE=oldWeight;else delete p.wtE;
 const amAddress=(q,tid,c=G.fam[q.id].c,colorTid=tid)=>{
   const a={s:'am',t:FACE21.teams[String(tid)],c,life:faceLifeStage(q)};
   const r=faceCapHex(colorTid);if(r)a.r=r;
   return a;
 };
 // Every original club keeps the same amateur identity and actual original kit.
 for(let tid=0;tid<10;tid++){
   const q={...G.players[other.id],team:tid};const a=pure('original club '+tid,()=>face6Src(q));
   eq(a,amAddress(q,tid),'original FACE21 route '+tid);
 }
 // Existing professional identity has priority over deterministic fallback (including an old map version).
 const persisted=face6Pool(p).find(i=>i!==before.c);G.f6=G.f6||{};G.f6r=G.f6r||{};G.f6s=G.f6s||{};G.f6cd=G.f6cd||{};G.f6[p.id]=persisted;G.f6v=2;
 eq(pure('persisted professional ref',()=>[face6Src(p),face6Idx(p)]),[before,null],'valid amateur identity wins over stale professional allocation');
 G.f6v=3;
 // Uploaded photos and legacy player images are still first in real display helpers.
 G.cimg=G.cimg||{};G.cimg['p:'+p.id]='data:image/png;base64,USER_UPLOAD';
 eq(pure('uploaded custom photo',()=>faceSVG(p)),G.cimg['p:'+p.id],'upload first');
 ok(pure('uploaded avatar',()=>avImg(p,true)).includes('USER_UPLOAD'),'big upload avatar unchanged');
 p.img='data:image/png;base64,LEGACY_UPLOAD';ok(pure('legacy image',()=>avImg(p)).includes('LEGACY_UPLOAD'),'legacy gallery image first');delete p.img;
 eq(pure('public template photo',()=>face6Src(p)),before,'template route does not export upload');
 delete G.cimg['p:'+p.id];
 // The pre-existing FA previous-club drawing contract keeps actual affiliation null.
 const fa={...G.players[other.id],team:null,prospect:false,faFrom:0};G.players[fa.id]=fa;G.fa=G.fa||{};G.fa.pool=[fa.id];
 eq(pure('FA former original club',()=>face6Src(fa)),amAddress(fa,0),'FA keeps former original kit');eq(fa.team,null,'FA affiliation never rewritten');
 p.team=null;p.faFrom=10;G.fa.pool.push(p.id);
 eq(pure('FA former expansion club',()=>face6Src(p)),before,'FA uses former expansion kit and same amateur identity');eq(p.team,null,'expansion FA remains unsigned');p.team=10;delete p.faFrom;
 // A historical card is outside the active-affiliation fallback, even if it has no retY.
 const oldFam={...G.fam[p.id]};p.hist=[{y:2051,t:10,lvl:'1군',pa:10,ab:8,h:2,g:3}];archPlayer(p);
 const archived=G.arch[p.id];ok(archived&&!Object.hasOwn(archived,'retY'),'real archive without retY');delete G.players[p.id];
 const historical={...archived,team:10};
 eq(pure('historical amateur portrait',()=>face6Src(historical)),amAddress(historical,borrowed,oldFam.c,10),'archive remains on previous family/uniform route');
 G.players[p.id]=p;
 p.retired=true;eq(pure('retired portrait',()=>face6Src(p)),amAddress(p,borrowed,oldFam.c,10),'retired family preserved');delete p.retired;

 // Affiliation and rendering cache do not follow the user's club or GM lineage.
 const keepUser=G.user;G.user=0;eq(pure('different user club',()=>face6Src(p)),before,'current player affiliation still determines uniform');G.user=keepUser;
 p.team=11;const purple={...before,t:'expansion_b'};eq(pure('move to twelfth club',()=>face6Src(p)),purple,'same face and second kit');
 p.team=0;eq(pure('move to original club',()=>face6Src(p)),amAddress(p,0,oldFam.c),'original club uses its original photo variant');p.team=10;
 const savedFam=G.fam[p.id];G.fam[p.id]={k:'21',c:9999};ok(face6Idx(p)!=null,'malformed out-of-range family does not disable ordinary allocation');G.fam[p.id]=savedFam;
 // Real faceCut cache/load/error paths, with only the final canvas encoder mocked.
 faceCut=originalCut;const frame={ok:false,bad:false},mark={ok:false,bad:false};let draws=0;
 faceSheets=a=>[{im:frame,cs:384,cell:a.c%100,cr:[6,0,372,576,0],photo:{key:a.t,id:a.c,mark}}];
 face6Cut=(im,cs,cell,...args)=>{draws++;const v=args.at(-2);return 'data:photo/'+v.key+'/'+v.id;};F6C.clear();F6B.clear();
 eq(pure('both images loading',()=>face6Src(p)),F6WAIT,'loading stays on same identity placeholder');
 mark.ok=true;eq(pure('neutral source loading',()=>face6Src(p)),F6WAIT,'mark alone cannot select a different face');
 frame.ok=true;const aURL=pure('neutral source ready',()=>face6Src(p));eq(aURL,'data:photo/expansion_a/'+oldFam.c,'painted source ready');
 p.team=11;const bURL=pure('second kit cache',()=>face6Src(p));ok(aURL!==bURL,'kit is part of the actual faceCut cache key');p.team=10;const nDraws=draws;
 eq(pure('return kit cache',()=>face6Src(p)),aURL,'return to first kit reuses its correct cache');eq(draws,nDraws,'cache reuse does not repaint');
 F6C.clear();F6B.clear();frame.ok=false;frame.bad=true;eq(pure('source load error',()=>face6Src(p)),null,'error never uses a different FACE6 person');
 frame.bad=false;frame.ok=true;eq(pure('source retry recovered',()=>face6Src(p)),aURL,'retry returns same face/kit');
 F6C.clear();F6B.clear();mark.ok=false;mark.bad=true;eq(pure('mark load error',()=>face6Src(p)),null,'mark error never changes identity');mark.ok=true;mark.bad=false;
 eq(pure('mark retry recovered',()=>face6Src(p)),aURL,'mark retry paints same person');
 const oldTimer=globalThis.setTimeout,q=[];globalThis.setTimeout=(fn,ms)=>{q.push([fn,ms]);return q.length;};
 try{const im={src:'asset.webp',getAttribute:()=> 'asset.webp'};f6Retry(im);for(let n=1;n<=3;n++){im.onerror();const [fn,ms]=q.shift();eq(ms,n*1200,'existing retry backoff '+n);fn();ok(im.src.includes('r='+n),'existing retry URL '+n);}im.onerror();ok(im.bad,'existing retry limit preserves failure fallback');}finally{globalThis.setTimeout=oldTimer;}
 faceSheets=originalSheets;face6Cut=originalCutRenderer;faceCut=(a,b)=>a?{...a,...(b?{b:true}:{})}:null;
 // Actual manual selection continues to remove fam and use the requested pro face.
 const n=cosmFace(p).L.find(i=>i!==persisted);ok(cosmSetFace(p,n),'real manual selection');
 eq(G.fam[p.id],undefined,'explicit manual override clears amateur family');
 eq(pure('manual portrait',()=>face6Src(p)),{s:'p',t:10,c:n,life:faceLifeStage(p),...(faceCapHex(10)?{r:faceCapHex(10)}:{})},'manual professional choice wins');
 // Previously foreign portraits had only {s,c}; the new cap adds current-club kit data while preserving the same identity slot.
 const foreign=Object.values(G.players).find(q=>q.foreign&&q.team!=null);G.f17=G.f17||{};G.f17[foreign.id]=FACE17.ids.findIndex(x=>x.q===(foreign.foreign==='아시아'?1:0));
 const foreignAddress=pure('foreign identity with current club cap',()=>face6Src(foreign));eq({s:foreignAddress.s,c:foreignAddress.c},{s:'f17',c:G.f17[foreign.id]},'foreign identity unchanged');eq(foreignAddress.t,FACE21.teams[String(foreign.team)],'foreign cap follows the actual current club');ok(/^photo-kit26:\d+,\d+,\d+$/.test(foreignAddress.v),'foreign photo kit version is explicit');
 G.f6off=true;eq(pure('photos disabled',()=>face6Src(p)),null,'no-photo setting unchanged');
 return {checks,year:G.year,teams:G.teams.length,user:G.user,gmLine:G.gmLine.length,rookie:ids[0],old:formerAddress,new:before,preservedAmateur:oldFam};
})();
`)(assert,u=>u.startsWith('data:')||fs.existsSync(path.join(root,u.split('?')[0])));
console.log('FACE21 same-photo resolver/cache native PASS '+JSON.stringify(result));
