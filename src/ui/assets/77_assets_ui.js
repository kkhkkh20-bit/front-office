/* ===== 에셋 패키지 v2.1·v3 화면 연결(00b_assets_data.js의 ASSET) =====
 - 유니폼·모자(v3, 번호 없는 앞면): 구단 소개(구단 선택 자세히·구단 연대기)·국가대표 화면에만. 선수 얼굴 위에 합성하지 않는다(기존 얼굴 그대로)
 - 대회 마크·트로피: 포스트시즌·한국시리즈·우승 화면에만. 리그 이름(가칭 '프런트리그')과 리그 마크는 쓰지 않는다(기존 이름 유지)
 - 구장 배경: 공용 분위기 이미지. 특정 구장 외형·구장 효과와 연결하지 않고, 글자 뒤에는 어두운 겹침
 - 모든 숫자(진출 순위·시리즈 전적·우승 팀)는 엔진 상태(G.ps)에서 읽는다 */
function hasAsset(){ return typeof ASSET!=='undefined'&&ASSET; }
function uniRow(tid,opt){
  const t=tid!=='kr'&&G?.teams?.[tid];
  if(t&&(clubVectorTeam(t,tid)||clubLogoSrc(tid)||clubWordSrc(tid)||kitDomestic(+tid)?.sym)){ /* an uploaded logo also uses the drawn kit, which carries it on the chest (cafe 12-13) */
    return kitRow(kitDomestic(+tid),opt?.sz||84);
  }
  if(!hasAsset())return ''; const U=tid==='kr'?ASSET.nat:ASSET.uni[tid]; if(!U)return ''; const sz=(opt&&opt.sz)||84; const nm=tid==='kr'?'국가대표':(G&&G.teams&&G.teams[tid]?tname(tid):U.n); /* 구단 선택(게임 전)은 G가 없다 */
  // Retain the two original illustrated shirts, including before a new game.
  const initial=tid!=='kr'&&(kitCapMode==='initial'||!!kitDomestic(+tid)?.stitch?.own);
  const figure=([key,label])=>{
    const art=initial&&key==='c'?kitCapArt(kitClothView(kitDomestic(+tid)),sz):
      `<img src="${U[key]}" width="${sz}" height="${sz}" alt="" loading="lazy" decoding="async">`;
    return `<figure>${art}<figcaption>${label}</figcaption></figure>`;
  };
  return `<div class="uni-row${initial?' kit-row':''}" aria-label="${esc(nm)} 유니폼과 모자">${[['h','홈 유니폼'],['a','원정 유니폼'],['c','모자']].map(figure).join('')}</div>`; }
function compMark(k,sz){ if(!hasAsset()||!ASSET.comp[k])return ''; return `<img class="cmark" src="${ASSET.comp[k]}" width="${sz}" height="${sz}" alt="" decoding="async">`; }
/* 에셋 v3(ASSET.v3): 시상식 무대·대진표 배경. v4(ASSET.v4): 트로피·상·대기록 실사 렌더(v3와 같은 manifest ID). 없으면 '' 또는 예전 그림으로 */
/* CSS variables resolve relative URLs against the consuming stylesheet on the split site. */
const v3=k=>hasAsset()&&ASSET.v3?.[k]?new URL(ASSET.v3[k],document.baseURI).href:null, v4=k=>hasAsset()&&ASSET.v4?ASSET.v4[k]:null;
/* 트로피·대기록 그림 한 장(v4). txt가 있으면 manifest text_slots 자리(512 기준 비율)에 HTML 글자를 겹치고, 명판의 3/4 투시 기울기만큼 세로로 민다. 글자가 너무 작아지는 크기에서는 생략 */
function v3Img(id,sz,cls,alt,txt,slot){ const S=v4('img'), u=S&&S[id]; if(!u)return '';
  const img=`<img class="v3 ${cls||''}" src="${u}" width="${sz}" height="${sz}" alt="${esc(alt||'')}" decoding="async">`;
  const R=txt!=null&&(v4('slot')||{})[id], r=R&&R[slot||Object.keys(R)[0]]; if(!r)return img;
  const [x,y,w,h,f,c,vb,sk]=r, k=sz/vb, t=String(txt), em=[...t].reduce((a,ch)=>a+(/[가-힣]/.test(ch)?1:.6),0), fs=Math.min(f*k,h*k*.95,w*k/Math.max(1,em));
  if(fs<5)return img;
  return `<span class="v3w" style="width:${sz}px;height:${sz}px">${img}<b class="v3t" style="left:${x/vb*100}%;top:${y/vb*100}%;width:${w/vb*100}%;height:${h/vb*100}%;font-size:${fs.toFixed(1)}px;color:${c}${sk?`;transform:skewY(${sk}deg);transform-origin:0 0`:''}">${esc(t)}</b></span>`; }
/* v16 트로피(11-09): 우승 series·정규 1위 season·우승 반지 ring. 128px은 한 파일 앱에도 들어 있고(TRO16), 큰 자리는 사이트에서 256px을 받는다 */
function tro16(k,sz,alt){ if(typeof TRO16==='undefined'||!TRO16[k])return ''; sceneProbe(); const src=sz>100&&SCENE_OK===true?`assets/v16/champ/trophy/app/trophy_${k}_256.webp`:TRO16[k]; return `<img class="trophy-img tro16" src="${src}" width="${sz}" height="${sz}" alt="${alt||''}" decoding="async">`; }
function trophyImg(sz){ return tro16('series',sz,'우승 트로피')||v3Img('championship_trophy',sz,'trophy-img','우승 트로피')||(hasAsset()?`<img class="trophy-img" src="${ASSET.comp.trophy}" width="${sz}" height="${sz}" alt="우승 트로피" decoding="async">`:trophySvg()); }
const champTrophyImg=trophyImg;
function ggTrophyImg(sz){ return v3Img('golden_glove',sz,'gg-tro-img')||ART.glove(sz); }
/* 진열장 트로피: c 한국시리즈 우승 · r 준우승 · f 정규시즌 1위(v16 정규시즌 트로피). 없으면 예전 그림 */
function cupImg(k,sz){ return k==='c'?trophyImg(sz):(k==='f'&&tro16('season',sz,'정규시즌 1위 트로피'))||v3Img(k==='r'?'runner_up_trophy':'regular_season_pennant',sz,'trophy-img',k==='r'?'준우승 트로피':'정규시즌 1위 페넌트')||ART.trophy(sz); }
/* 수상 이름 → v3 트로피 ID와 상패 글자(부문). 선수 수상(p.aw)·우승 반지·명예의 전당 문구 기준 */
function awV3(l){ const t=typeof TITLES!=='undefined'&&TITLES.find(t=>l===t[0]);
  if(t)return [t[2]?'pitching_title_blank':'batting_title_blank',t[0]];
  return [l.includes('골든글러브')?'golden_glove':l.includes('명예의 전당')?'hall_of_fame_plaque':l.includes('우승 반지')?'championship_ring':l.includes('감독상')?'manager_trophy'
    :l.includes('올스타')?(l.includes('MVP')?'all_star_mvp':l.includes('드림')?'all_star_dream_badge':'all_star_nanum_badge')
    :/WBC|올림픽|아시안게임|프리미어12/.test(l)?(/금메달|우승/.test(l)&&!l.includes('준우승')?'national_gold_medal':/은메달|준우승/.test(l)?'national_silver_medal':/동메달|4강/.test(l)?'national_bronze_medal':l.includes('영웅')?'mvp_trophy':null)
    :/(^|\s)MVP|최우수선수/.test(l)?'mvp_trophy':l.includes('신인')?'rookie_trophy':l.includes('준우승')?'runner_up_trophy':l.includes('우승')?'championship_trophy':null]; }
/* 대기록 배지: 경기 대기록은 전용 그림, 통산 이정표·시즌 기록은 공용 틀에 실제 기록값(문구 속 숫자). 전용 그림이 없는 기록은 예전 글자 아이콘 */
const FEAT_V3={cyc:'cycling_hit',nh:'no_hitter',tnh:'no_hitter',pg:'perfect_game',hr4:'four_home_runs',hrc:'consecutive_home_runs',wohr:'walk_off_home_run',gs:'grand_slam',k15:'fifteen_strikeouts',hs:'hitting_streak'};
const FEAT_SEASON=new Set(['s3030','s4040','hr40','hr50','h200','avg400','w20','sv40','k200','era0','era1','srec']);
function featIcon(x,sz){ const old=`<span class="ft-i k-${x.k}">${FEATI[x.k]||'·'}</span>`; sz=sz||40;
  const num=(String(x.txt||'').match(/\d*\.\d+|\d+/)||[])[0], v=x.k==='s3030'?'30-30':x.k==='s4040'?'40-40':['s5050','s6060','s7070'].includes(x.k)?x.k.slice(1,3)+'-'+x.k.slice(3):num;
  const im=FEAT_V3[x.k]?v3Img(FEAT_V3[x.k],sz,'ft-v3',FEATK[x.k]):x.k==='mile'&&num?v3Img('career_milestone_frame',sz,'ft-v3',FEATK[x.k],num):FEAT_SEASON.has(x.k)&&v?v3Img('season_record_frame',sz,'ft-v3',FEATK[x.k],v):'';
  return im?`<span class="ft-i ft-im k-${x.k}">${im}</span>`:old; }
function bgHero(k,inner,cls){ const u=hasAsset()&&ASSET.stad[k]; if(!u)return inner; return `<div class="bg-hero ${cls||''}" style="background-image:linear-gradient(180deg,rgba(8,12,16,.55),rgba(8,12,16,.86)),url(${u})">${inner}</div>`; }
function natHead(){ if(!hasAsset())return ''; return `<div class="nt-id"><img src="${ASSET.nat.b128}" width="56" height="56" alt="" decoding="async"><div><b>대한민국 야구 국가대표</b><span class="small muted">국제대회 소집 명단·차출 현황</span></div>${uniRow('kr',{sz:64})}</div>`; }
/* ===== 실사 얼굴(00d_faces_data.js의 FACE6: v6c 완성본 100명, 예전 v6b 시범판과 같은 방식으로 씀) =====
 사용자 결정(2026-11-05): 검수 미통과지만 품질이 좋으니 먼저 연결. 처음엔 우리 구단만, 이후 모든 구단 선수(구단 안에서는 겹치지 않게). 무소속 선수는 그림 얼굴.
 - 국내 선수는 한국인 얼굴, 외국인은 출신에 맞춰(아시아쿼터: 일본·대만, 용병: 그 밖) 나이가 가까운 얼굴을 하나 정해 저장(G.f6 선수→칸, G.f6r 칸→선수)
 - 시트는 구단 홈 유니폼으로 미리 합성돼 있다(tools/gen-faces-v6b.py). 화면에서는 칸 하나를 잘라 작은 그림으로 캐시한다
 - 설정에서 끌 수 있다(G.f6off) */
const F6IMG={}, F6C=new Map(), F6B=new Map(); const F6WAIT='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2b3442"/><circle cx="32" cy="25" r="11" fill="#4d5a6c"/><path d="M11 64c2-14 10-22 21-22s19 8 21 22z" fill="#4d5a6c"/></svg>'); /* 사진을 받는 동안: 빈 칸 대신 실루엣(UI 3단계 3-6). 다른 얼굴이 잠깐 보였다 바뀌지 않게 그림 얼굴은 쓰지 않는다 */
/* 사진 시트를 받다가 실패하면(통신 끊김·배포 순간) 세 번까지 다시 받고, 그래도 안 되면 빈 칸 대신 그림 얼굴로 보여 준다(펨코 11-13: 선수 사진이 전부 빈 화면).
   예전에는 한 번 실패하면 새로 고칠 때까지 계속 빈 칸이었다 */
/* 중계 화면은 render()로 다시 그려지지 않는다(renderSheet가 재생을 끊지 않으려고 열린 중계 DOM을 그대로 둔다). 그래서 시트가 늦게 오면 실루엣이 남았다(11-19).
   시트가 도착하면(여러 장은 faceImg의 30ms 묶음으로 한 번) 중계 화면의 얼굴 그림만 바꾼다: castFaceRefresh(23_match_dashboard.js) */
function faceCastRefresh(){ try{ if(typeof castFaceRefresh==='function')castFaceRefresh(); }catch(e){} }
function f6Retry(im){ im.onerror=()=>{ im._n=(im._n||0)+1; if(im._n<=3){ const base=im._src||(im._src=im.getAttribute('src')); setTimeout(()=>{ try{ im.src=!base||base.startsWith('data:')?base:base+(base.includes('?')?'&':'?')+'r='+im._n; }catch(e){} },1200*im._n); } else { im.bad=true; faceCastRefresh(); /* 중계 화면은 얼굴만 바꾸므로 재생 중에도 바로(대신 그릴 시트·그림 얼굴로) */ const redraw=()=>{ if(typeof CT!=='undefined'&&CT.run&&UI.cast){ setTimeout(redraw,1500); return; } /* 중계가 재생 중이면 끝난 뒤에 다시 그린다: 사진 한 장이 안 읽혔다고 화면 전체를 다시 그리면 재생 중인 장면이 끊겼다(11-13) */ try{ faceRefreshSoon(); }catch(e){} }; redraw(); } }; return im; }
function face6Pool(p){ return FACE6.ids.map((x,i)=>i).filter(i=>{ const x=FACE6.ids[i]; if(f6Out(i))return false; /* x: 새 배정에서 뺀 얼굴(v18 흰 배경 4명, tools/gen-faces-v18.py SKIP) */ if(!p.foreign)return !x.f; if(!x.f)return false; const asia=/Japanese|Taiwanese|Filipino|Australian/.test(x.e); /* 아시아쿼터: 아시아 국가·호주(v13 필리핀·호주 포함) */ return p.foreign==='아시아'?asia:!asia; }); }
/* cafe 12-20 (명단 얼굴 그림체): two families have a light gray studio background, unlike the dark-background cap portraits of v6c, v13
   and v29 (468 of the 888 club cells): v18 (cells 160-359) and the v27 pro photos (360-419). One roster showed both looks. They leave the
   club pool: no new assignment, and a player holding one (not picked by the user) gets a club face the next time he is drawn (face6Idx,
   same lazy no-RNG slot as the age rule). 628 cells per club remain. */
const f6Gray=i=>{ const V=FACE6.v18; return !!V&&i>=V.o&&i<V.o+V.ids.length; };
const f6Out=i=>{ const x=FACE6.ids[i]; return !x||!!x.x||x.v==='27'||f6Gray(i); };
/* 모든 구단 선수(사용자 11-05): 얼굴 100명을 구단마다 겹치지 않게 나눠 쓴다(리그 전체에서는 같은 얼굴이 여러 구단에 있을 수 있음). G.f6 선수→칸, G.f6r '구단:칸'→선수 */
/* 얼굴 재사용 쉬는 기간(사용자 11-17): 은퇴하거나 KBO를 떠난 선수의 얼굴(구단:칸)은 그 구단 새 선수에게 20시즌 동안 주지 않는다.
   G.f6cd['구단:칸']=떠난 해. 떠날 때 dropP가 f6Gone을 부르고, 그 전 저장(기록 없이 주인이 사라진 칸)은 처음 볼 때 그해를 떠난 해로 적는다(지금 배정은 그대로).
   새 얼굴을 고를 때 쉬는 칸을 빼고, 남은 칸이 없으면 가장 오래 쉰 칸부터. 같은 조건이면 리그 전체에서 가장 오래전에 놓인 얼굴부터.
   선수 출신 지도자가 쓰는 얼굴(G.f6s)은 리그에 있는 동안 잡아 둔다: 화면에 나온 해(G.f6sY)를 적고, F6OB시즌 넘게 안 보이면 떠난 것으로 보고 그 해부터 쉰다 */
const F6CD=20, F6OB=3;
function f6Gone(id){ if(typeof G==='undefined'||!G||!G.f6r)return; const R=G.f6r; let cd=null; for(const k in R)if(R[k]===id){ (cd=cd||(G.f6cd=G.f6cd||{}))[k]=G.year; delete R[k]; } }
/* 신생 구단(11·12구단) 얼굴 사진(카페 11-19).
   - 그림: v23 전용 유니폼 시트(FACE23, 00l_faces_v23_data.js)가 있으면 자기 시트(11구단 expansion_a·12구단 expansion_b). f6T: 구단 → 그릴 시트 열쇠(없으면 null).
     전용 시트가 없거나 못 받으면(내려받은 HTML의 256·v18 등) 예전처럼 원년 구단 시트를 빌린다(faceTeamOf: 89_league_expansion.js, faceSheets 대체 경로).
   - 배정: f6A(빌린 시트 기준, PR #249 그대로)로 정한다. 칸 번호가 곧 사람이라 전용 시트로 바뀌어도 같은 사람이 옷만 바뀐다.
     f6Mates: 배정 시트가 같은 다른 구단들. 새 얼굴을 고를 때 이 구단들이 쓰는 칸은 피한다(대체 경로로 빌린 시트를 그려도 같은 유니폼·같은 얼굴이 두 구단에 보이지 않게) */
function f23Key(tid){ return tid==null||typeof FACE23==='undefined'?null:FACE23.teams[String(tid)]||null; }
function f23Img(set,cs,tid){ const k=f23Key(tid); if(!k)return null; const F=FACE23, e=cs===128&&F.s128[set], h=F.h[set+'/'+cs+'/'+k], src=e&&e[k]?e[k]:h?F.base+set+'/'+cs+'/'+k+'.webp?v='+h:null;
  const im=src?faceImg('23'+set+cs+':'+k,src,{f6:1,pitch:F.pitch[cs],big:cs>128}):null;
  // Kit B has a different cap crop. Bind the guide to the actual sheet so
  // borrowed photos and failed loads never inherit another kit's coordinates.
  if(im&&set!=='staff')im.capKit={key:set+'/'+cs,kit:k};
  return im; } /* set: v6c|v13|v18A|v18B|staff. 128 v6c·v13·staff는 HTML 안, 나머지는 파일 */
function f6A(tid){ if(tid==null||typeof FACE6==='undefined')return null; const t=typeof faceTeamOf==='function'?faceTeamOf(tid):tid; return t!=null&&FACE6.sheet[String(t)]?t:null; }
function domesticBadgeData(tid,world=G){
  const b=typeof expBadge==='function'?expBadge(tid,world?.teams?.[tid]?.nick):null;
  return b||(typeof BADGE_IMG!=='undefined'?BADGE_IMG[tid]:null);
}
function expPhotoKit(tid){ return +tid>=TEAM_DEF.length+2?expKit(tid):null; }
function expPhotoTeam(key){
  const index=EXP_KIT.findIndex(kit=>kit.key===key);
  return index>=2?TEAM_DEF.length+index:null;
}
function photoTeamKey(tid){ return FACE21.teams?.[String(tid)]||expPhotoKit(tid)?.key||null; }
function expPhotoVersion(tid){
  return expPhotoKit(tid)?':'+(domesticBadgeData(tid)?.n||''):'';
}
function f6T(tid){ if(tid!=null&&typeof FACE6!=='undefined'&&(f23Key(tid)||expPhotoKit(tid)))return +tid; return f6A(tid); }
function f6Mates(tid){ const st=f6A(tid); if(st==null||!G||!G.teams||G.teams.length<=TEAM_DEF.length)return []; const L=[]; for(let i=0;i<G.teams.length;i++)if(i!==+tid&&f6A(i)===st)L.push(i); return L; }
/* cafe 12-04 ("37세에 백발은 좀 빡세다"): how old a player photo LOOKS. Most cells look their listed age; the v27 cells below were reviewed by eye
   (395 white hair, 401 gray, 407 gray temples, 389/383 graying, 419/377 a little). Active players under 40 get no visibly gray photo, noticeable gray
   only from 40, white hair from 45; the age match aims a little younger for 33-39 (a 37-year-old veteran reads as mid-30s). Assignment is the same
   lazy UI-side face slot as before (no RNG); a player already holding a too-old photo for his age gets a fitting one the next time he is drawn. */
const F6LOOK={395:55,401:50,407:46,389:44,383:42,419:41,377:38};
const f6Look=i=>F6LOOK[i]??FACE6.ids[i].a, f6Max=a=>a==null?99:a<40?39:a<45?44:99, f6Tgt=a=>a==null?27:a<=32?a:a<40?32+(a-32)*.6:a;
function face6Idx(p){ if(!G||G.f6off||!p||p.persona||p.id==null||p.team==null||typeof FACE6==='undefined'||f6T(p.team)==null)return null;
  if(G.f6u?.[p.id]&&FACE6.ids[G.f6?.[p.id]]){
    const c=G.f6[p.id],key=p.team+':'+c,rv=G.f6r??={};
    if(G.players[rv[key]]?.team!==p.team){
      rv[key]=p.id;
      if(G.f6cd)delete G.f6cd[key];
    }
    return c;
  }
  if(face17SignedDefault(p))return null; /* An unseen overseas signing keeps its ID-derived face instead of allocating a new club face. */
  if(typeof FACE21!=='undefined'&&G.fam&&G.fam[p.id]&&G.fam[p.id].k==='21'&&FACE21.ids&&FACE21.ids[G.fam[p.id].c]&&(amPhotoKit(photoTeamKey(p.team))||['27','29'].includes(FACE21.ids[G.fam[p.id].c].v)))return null; /* FACE21 identity must not allocate a different professional face during profile preflight. */
  const fv=FACE6.v==='6c'?3:2; if(G.f6v!==fv){ G.f6={}; G.f6r={}; G.f6s={}; G.f6cd={}; G.f6v=fv; } /* 얼굴 세트가 바뀌면(v6b→v6c) 배정을 새로 */
  const M=G.f6, Rv=G.f6r, t=p.team, key=i=>t+':'+i; let cur=M[p.id]; if(cur!=null&&(f6Look(cur)>f6Max(p.age)||f6Out(cur))){ if(Rv[key(cur)]===p.id)delete Rv[key(cur)]; delete M[p.id]; cur=null; } if(cur!=null&&Rv[key(cur)]===p.id)return cur;
  const Y=G.year||0;
  const free=i=>{ if(G.f6s&&G.f6s[key(i)]){ const sy=G.f6sY=G.f6sY||{}, y=sy[key(i)]; if(y==null)sy[key(i)]=Y; if(y==null||Y-y<=F6OB)return false; (G.f6cd=G.f6cd||{})[key(i)]=y; delete G.f6s[key(i)]; delete sy[key(i)]; return true; } /* 선수 출신 지도자가 쓰는 얼굴: 화면에 나온 지 F6OB시즌 안이면 잡아 두고, 그보다 오래 안 보이면(리그를 떠남) 그때부터 쉰다 */ const o=Rv[key(i)]; if(o==null||o===p.id)return true; const q=G.players[o]; if(!q||q.team==null&&q.retY!=null){ (G.f6cd=G.f6cd||{})[key(i)]=q?Math.min(q.retY,Y):Y; delete Rv[key(i)]; return true; } /* 기록 없이 떠난 선수(예전 저장)는 지금을, 은퇴했지만 기록만 남은 선수(외국인 은퇴)는 은퇴한 해를 떠난 해로 적고 쉬게 한다 */ return q.team!==t; };
  const own=k=>{ Rv[k]=p.id; if(G.f6cd)delete G.f6cd[k]; };
  if(cur!=null&&face6Pool(p).includes(cur)){ if(free(cur))own(key(cur)); return cur; } /* 이적해도 같은 얼굴(유니폼만 바뀜). 새 구단에 같은 얼굴이 있어도 바꾸지 않는다(사용자 11-14: 트레이드되면 얼굴이 바뀜) */
  const mt=f6Mates(t), clash=i=>mt.some(g=>{ const o=Rv[g+':'+i], q=o!=null&&o!==p.id&&G.players[o]; return !!q&&q.team===g; });
  const B0=face6Pool(p).filter(i=>free(i)&&!clash(i)), B1=B0.filter(i=>f6Look(i)<=f6Max(p.age)), B=B1.length?B1:B0; if(!B.length)return null;
  const cdY=i=>{ const y=G.f6cd&&G.f6cd[key(i)]; return y!=null&&Y-y<F6CD?y:-Infinity; };
  let C=B.filter(i=>cdY(i)===-Infinity); if(!C.length){ const m=Math.min(...B.map(cdY)); C=B.filter(i=>cdY(i)===m); } /* 모두 쉬는 중이면 가장 오래 쉰 칸 */
  /* 리그 전체에서 덜 쓰인 얼굴부터(사용자 11-08: 외국인 얼굴이 늘 같다) — 같은 구단 안 중복은 위 free가 막는다 */
  // The club index releases a free agent and can lag behind a trade.
  // Count living owners from the person index, including unsigned ones.
  const U={};
  for(const id in M){
    const q=G.players[id];
    if(q&&q.id!==p.id&&q.retY==null&&!q.retired)U[M[id]]=(U[M[id]]||0)+1;
  }
  const L={}; for(const k in (G.f6cd||{})){ const i=+k.split(':')[1]; L[i]=Math.max(L[i]??-Infinity,G.f6cd[k]); } const ly=i=>L[i]??-Infinity; /* 리그 어디서든 가장 최근에 놓인 해(놓인 적 없으면 가장 오래) */
  const fu=p.foreign?1:0,tg=f6Tgt(p.age),ad=i=>Math.floor(Math.abs(f6Look(i)-tg)/7);
  if(!fu&&typeof rosterPhotoPlan==='function'){
    const mates=new Set(playersOf(t).map(q=>M[q.id]));
    const distinct=C.filter(i=>!mates.has(i)&&!portraitLookalike('p',i,mates));
    if(distinct.length)C=distinct;
    const c=rosterPhotoPlan().pro.get(p.id);
    if(c!=null&&!U[c]&&C.includes(c)){M[p.id]=c;own(key(c));rememberProLook(p.id,c);return c;}
  }
  if(fu&&typeof portraitPreset==='function'&&typeof cBaseRace==='function'){
    const preferred=cBaseRace(p),matching=C.filter(i=>portraitPreset(i)===preferred);
    if(matching.length)C=matching;
  }
  C.sort((a,b)=>fu*((U[a]||0)-(U[b]||0))||ad(a)-ad(b)||(U[a]||0)-(U[b]||0)||(ly(a)-ly(b)||0)||Math.abs(f6Look(a)-tg)-Math.abs(f6Look(b)-tg)||hn('f6'+a,p.id)-hn('f6'+b,p.id)); const i=C[0]; M[p.id]=i; own(key(i));
  if(typeof rememberProLook==='function')rememberProLook(p.id,i);
  return i; }
/* 얼굴 칸별 머리 가로 중심(00j2_face_centers_data.js, 칸 너비 비율). 원본 그림에서 사람이 한쪽으로 밀린 칸만 있다(v18 4명 묶음 자르기 밀림 등) */
function fcAt(set,key,c){ const v=typeof FACECTR!=='undefined'&&FACECTR[set]&&FACECTR[set][key], q=v&&v[c]; return q?q/1000:null; }
/* 자르는 창(칸 안 x,y,w)을 머리 중심 fc 쪽으로 옮긴다. 칸 밖(검은 테두리·옆 칸)으로 나가야 하면 창을 줄여(최대 1.39배 확대) 칸 안에서 최대한 가운데로. 위가 0이면(모자 끝 맞춤) 위는 그대로 */
function fcWin(cs,x,y,w,fc){ if(fc==null)return [x,y,w]; const c0=fc*cs; if(c0-w/2<0||c0-w/2>cs-w){ const w2=Math.max(w*.72,Math.min(w,2*Math.min(c0,cs-c0))); if(w2<w){ if(y>0)y+=(w-w2)/2; w=w2; } } return [Math.min(Math.max(c0-w/2,0),cs-w),y,w]; }
function face6Cut(im,cs,i,x,y,w,o,pad,big,fc,photo,address){ [x,y,w]=fcWin(cs,x,y,w,fc);
  const c=document.createElement('canvas'); c.width=c.height=o; const g=c.getContext('2d'); g.imageSmoothingQuality='high'; const P=im.pitch||(im.f6&&FACE6.pitch?FACE6.pitch[cs]:0), O=P?(im.off??FACE6.off):0, sx=(i%10)*(P||cs)+O, sy=Math.floor(i/10)*(P||cs)+O; /* v6c 시트는 칸 사이 여백이 있다. im.pitch: 시트마다 칸 간격을 따로 가진 경우(v18 384·v19 비서) */
  const painted=photo?amPhotoCanvas(im,cs,i,photo):null,source=painted||im,dx=painted?0:sx,dy=painted?0:sy;
  // Small portraits normally trim the cap. For an uploaded crest, enlarge
  // the crop upwards and keep the chin and the horizontal centre in view.
  if(painted?.crestTop!=null&&painted.crestTop<y){
    const extra=y-painted.crestTop;
    w+=extra;y=painted.crestTop;
    x=Math.max(0,Math.min(cs-w,x-extra/2));
  }
  /* 머리 위 여백: 원본 칸에는 모자 위가 거의 없어서, 배경(칸 위 양쪽 모서리 평균색, 왼→오 그라데이션)으로 채운 뒤 사진을 pad 비율만큼 내려 그린다(사용자 11-05) */
  const pd=Math.round(o*(pad||0)), sh=w*(o-pd)/o; if(pd){ const px=(ax)=>{ const t=document.createElement('canvas'); t.width=t.height=1; const tg=t.getContext('2d'); tg.drawImage(im,ax,sy+2,Math.round(cs*.08),Math.round(cs*.08),0,0,1,1); const d=tg.getImageData(0,0,1,1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; };
    const gr=g.createLinearGradient(0,0,o,0); gr.addColorStop(0,px(sx+2)); gr.addColorStop(1,px(sx+cs-2-Math.round(cs*.08))); g.fillStyle=gr; g.fillRect(0,0,o,pd+2);
    g.drawImage(source,dx+x,dy+y,w,sh,0,pd,o,o-pd); const fd=g.createLinearGradient(0,pd,0,pd+Math.round(o*.05)); fd.addColorStop(0,'rgba(0,0,0,1)'); fd.addColorStop(1,'rgba(0,0,0,0)'); /* 이음새를 부드럽게: 배경색 띠를 사진 위쪽으로 살짝 번지게 */
    const m=document.createElement('canvas'); m.width=o; m.height=Math.round(o*.05)+1; const mg=m.getContext('2d'); mg.fillStyle=gr; mg.fillRect(0,0,o,m.height); mg.globalCompositeOperation='destination-in'; const f2=mg.createLinearGradient(0,0,0,m.height); f2.addColorStop(0,'rgba(0,0,0,1)'); f2.addColorStop(1,'rgba(0,0,0,0)'); mg.fillStyle=f2; mg.fillRect(0,0,o,m.height); g.drawImage(m,0,pd); void fd; }
  else g.drawImage(source,dx+x,dy+y,w,w,0,0,o,o);
  if(address?.ageStage||address?.shape)portraitRenderDetails(g,o,address,cs,x,y,w,pd,photo);
  return photo?c.toDataURL('image/png'):big?c.toDataURL('image/webp',.92):c.toDataURL('image/jpeg',.9); }
/* Foreign portraits retain saved identities; new candidates share a pure ID-based default with compact overseas reports. */
const F17N={'미국':['US','CA','DE','IT','ZA','NL-CW'],'도미니카공화국':['DO','PR','CU','MX'],'베네수엘라':['VE','CU','MX','PR'],'일본':['JP','TW'],'대만':['TW','JP'],'대한민국':['JP','TW'],'한국':['JP','TW'],'호주':['AU','PH'],'필리핀':['PH','TW']};
/* A compact overseas report must not mutate the save. Stable ID-based defaults
   also survive ageing, a different browsing order, reload and materialization.
   Keep this v24 default set fixed; later catalogs must version selection separately. */
function face17LegacyChoice(p){
  if(typeof FACE17==='undefined'||!p||!p.foreign||p.id==null)return null;
  const q=p.foreign==='아시아'||p.fAsia||['jp','tw','kr','au','ph'].includes(p.orig)||/^(일본|대만|대한민국|한국|호주|필리핀)$/.test(p.nat||'')?1:0,N=F17N[p.nat]||[],all=FACE17.ids.slice(0,180).map((x,i)=>i).filter(i=>FACE17.ids[i].q===q),match=all.filter(i=>N.includes(FACE17.ids[i].n)),C=match.length?match:all;
  if(!C.length)return null;const id=Number(p.id),n=Number.isSafeInteger(id)?((id%C.length)+C.length)%C.length:Math.floor(Math.abs(hn('f17',p.id))*1000003)%C.length;return C[n];
}
/* Catalog growth must not reinterpret the ID-modulo portraits of old saves.
   Freeze those defaults once at the save lifecycle boundary, never on a read. */
function foreign26Prepare(g,fresh=false){
  if(!g||typeof FOREIGN26==='undefined')return;
  if(typeof faceRacePrepare==='function')faceRacePrepare(g,fresh);
  if(g.f26?.v===1){
    if(typeof portrait27Prepare==='function')portrait27Prepare(g,fresh);
    if(typeof worldPhotoInit==='function')worldPhotoInit(g,fresh);
    return;
  }
  const portraits={...(g.f17||{})};
  if(!fresh){
    const add=(id,nat,orig,foreign)=>{
      if(id==null||portraits[id]!=null||g.f6?.[id]!=null||g.fam?.[id])return;
      const p=g.players?.[id];
      if(p?.team!=null&&p.fjD==null&&!p.ovRecruit)return;
      const asia=['jp','tw','kr','au','ph'].includes(orig)||/^(일본|대만|대한민국|한국|호주|필리핀)$/.test(nat||'');
      const c=face17LegacyChoice({id,nat,orig,foreign:foreign||(asia?'아시아':'용병')});
      if(c!=null)portraits[id]=c;
    };
    for(const p of Object.values(g.players||{}))if(p?.foreign)add(p.id,p.nat,p.orig,p.foreign);
    for(const L of [g.ovp?.L,g.wps?.L,g.ovr?.L,g.ovr?.A])for(const e of Array.isArray(L)?L:[])add(e.i,e.na,e.o,e.k?'아시아':null);
    for(const a of g.abroad||[]){let p=a.fr||g.players?.[a.id];if(!p&&a.pj)try{p=JSON.parse(a.pj);}catch(e){}add(a.id,p?.nat||a.nat,p?.orig||(!a.foreign?'kr':null),p?.foreign);}
  }
  g.f17=portraits;g.f26={v:1};if(typeof portrait27Prepare==='function')portrait27Prepare(g,fresh);
  if(typeof worldPhotoInit==='function')worldPhotoInit(g,fresh);
}
const FOREIGN26_NATIONS={'미국':['US','CA'],'캐나다':['CA','US'],'도미니카공화국':['DO'],'베네수엘라':['VE'],'멕시코':['MX'],'쿠바':['CU'],'푸에르토리코':['PR'],'퀴라소':['NL-CW'],'네덜란드':['NL-CW'],'일본':['JP'],'대만':['TW'],'호주':['AU'],'필리핀':['PH'],'대한민국':['JP','TW'],'한국':['JP','TW']};
function face17Choice(p){
  if(typeof FOREIGN26==='undefined'||!G?.f26||G.f26.v!==1)return face17LegacyChoice(p);
  if(!p||!p.foreign||p.id==null)return null;
  const saved=G.f17?.[p.id]??G.f29?.book?.[p.id];if(saved!=null&&FACE17.ids[saved])return saved;
  return G.f29&&typeof worldMarketPhoto==='function'?worldMarketPhoto(G,p):face17CatalogChoice(p);
}
function face17CatalogPool(p,limit=FACE17.ids.length){
  const q=p.foreign==='아시아'||p.fAsia||['jp','tw','kr','au','ph'].includes(p.orig)||/^(일본|대만|대한민국|한국|호주|필리핀)$/.test(p.nat||'')?1:0;
  const all=FACE17.ids.slice(0,limit).map((x,i)=>i).filter(i=>FACE17.ids[i].q===q),N=FOREIGN26_NATIONS[p.nat]||({us:['US','CA'],la:['DO','PR','CU'],ve:['VE'],mx:['MX'],jp:['JP'],tw:['TW'],au:['AU'],ph:['PH']}[p.orig]||[]),exact=all.filter(i=>FACE17.ids[i].n===N[0]),match=exact.length?exact:all.filter(i=>N.includes(FACE17.ids[i].n)),C=match.length?match:all;
  // Cafe 12-17: a person created after the race tags arrived gets a photo of
  // the same race: nationality first, then the same quota group, then all.
  if(typeof faceRaceNew!=='function'||!faceRaceNew(p.id))return C;
  return faceRacePool(p,[C,all,FACE17.ids.slice(0,limit).map((x,i)=>i)])??C;
}
function face17CatalogChoice(p,limit=FACE17.ids.length){
  if(!p||!p.foreign||p.id==null)return null;
  const C=face17CatalogPool(p,limit);
  if(!C.length)return null;const id=Number(p.id),n=Number.isSafeInteger(id)?((id%C.length)+C.length)%C.length:Math.floor(Math.abs(hn('f17',p.id))*1000003)%C.length;return C[n];
}
function face17SignedDefault(p){ return !!(G&&p&&p.foreign&&!p.persona&&p.id!=null&&p.team!=null&&(p.fjD!=null||!!p.ovRecruit)&&G.f6?.[p.id]==null&&G.f17?.[p.id]==null); }
/* The portrait identity stays fixed; only the photographed cloth follows the current club. */
/* Measured photographed home-cap midtones, rather than flat brand palette values. */
const FOREIGN_CAP_PHOTO={"seoul_comets":[105,33,48],"seoul_hounds":[38,36,54],"incheon_seagulls":[150,21,35],"suwon_sparks":[40,38,40],"goyang_storm":[86,21,31],"daejeon_redfox":[220,97,41],"gwangju_blazes":[182,12,40],"daegu_thunders":[12,63,137],"busan_waves":[37,42,61],"changwon_anchors":[31,56,96],"expansion_a":[21,57,48],"expansion_b":[63,35,85]};
function foreignPhotoKit(key){const ov=typeof BADGE_OV!=='undefined'&&BADGE_OV[key];if(ov){ const c0=ovColMix(key,ov.col)[0]; return {tid:null,rgb:[1,3,5].map(i=>parseInt(c0.slice(i,i+2),16))}; }const expansion=amPhotoKit(key);
  if(expansion&&expPhotoKit(expansion.tid))return expansion;
  if(typeof FACE21==='undefined'||!FACE21.teams||!FOREIGN_CAP_PHOTO[key])return null;const id=Object.keys(FACE21.teams).find(k=>FACE21.teams[k]===key);if(id==null)return null;const custom=G&&G.teams&&G.teams[id]&&G.teams[id].logo&&G.teams[id].logo.c1,rgb=/^#[0-9a-f]{6}$/i.test(custom||'')?[1,3,5].map(i=>parseInt(custom.slice(i,i+2),16)):FOREIGN_CAP_PHOTO[key];return {tid:+id,rgb};}
/* cafe 12-13: a club's uploaded logo (editor image or patch image) replaces its built-in crest on portrait caps and the uniform drawing.
 clubLogoTag goes into portrait addresses (a.l), so a logo change never reuses a crop with the old crest. UI-only, nothing saved, no RNG. */
function clubLogoSrc(tid){ const t=tid!=null&&typeof G!=='undefined'&&G&&G.teams?G.teams[tid]:null; if(!t)return ''; const u=(typeof patchImage==='function'&&patchImage('club:'+tid))||t.logo?.img||''; return typeof u==='string'&&clubLogoTok(u)?u:''; }
const CLUB_LOGO_TOK=new Map();
function clubLogoTok(src){ if(!src)return ''; let k=CLUB_LOGO_TOK.get(src); if(k!=null)return k; if(!/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(src)){ CLUB_LOGO_TOK.set(src,''); return ''; } let h=2166136261; for(let i=0;i<src.length;i++){ h^=src.charCodeAt(i); h=Math.imul(h,16777619); } k=src.length.toString(36)+(h>>>0).toString(36); if(CLUB_LOGO_TOK.size>32)CLUB_LOGO_TOK.clear(); CLUB_LOGO_TOK.set(src,k); return k; }
function clubLogoTag(tid){ const u=clubLogoSrc(tid); return u?tid+'~'+clubLogoTok(u):''; }
/* cafe 12-18: optional wordmark (uniform chest) and symbol (cap). '' when missing, so every caller keeps its old drawing. */
function clubPartSrc(tid,part){ if(typeof tid==='string'&&/^[A-Z]+:\d+$/.test(tid)){ const u=typeof ovlPartOf==='function'&&typeof G!=='undefined'?ovlPartOf(G,tid,part):''; return u&&clubLogoTok(u)?u:''; } /* overseas club 'lg:i' (owner QC 12-18) */ const t=tid!=null&&typeof G!=='undefined'&&G&&G.teams?G.teams[tid]:null; if(!t||typeof teamLogoPart!=='function')return ''; const u=teamLogoPart(tid,part); return typeof u==='string'&&clubLogoTok(u)?u:''; }
function clubWordSrc(tid){ return clubPartSrc(tid,'word'); }
function clubSymSrc(tid){ return clubPartSrc(tid,'sym'); }
function clubSymMark(tid){ const u=clubSymSrc(tid); if(!u)return null; const im=faceImg('clubSym:'+tid+':'+clubLogoTok(u),u); if(im)im.fit=1; return im; }
function clubLogoMark(tid){ const u=clubLogoSrc(tid); if(!u)return null; const im=faceImg('clubLogo:'+tid+':'+clubLogoTok(u),u); if(im)im.fit=1; return im; }
/* draw a mark inside a box keeping its aspect ratio (uploaded logos are not always square) */
function drawContain(g,im,x,y,w,h){ const iw=im.naturalWidth||im.width||1, ih=im.naturalHeight||im.height||1, k=Math.min(w/iw,h/ih), dw=iw*k, dh=ih*k; g.drawImage(im,x+(w-dw)/2,y+(h-dh)/2,dw,dh); }
function markPixels(mark){
  if(!mark.amPixels){
    const m=document.createElement('canvas');m.width=m.height=128;
    const mg=m.getContext('2d');mg.imageSmoothingQuality='high';
    if(mark.fit)drawContain(mg,mark,0,0,128,128);
    else mg.drawImage(mark,0,0,128,128);
    mark.amPixels=mg.getImageData(0,0,128,128).data;
  }
  return mark.amPixels;
}
function foreignPhotoMark(key){const k=foreignPhotoKit(key),cm=k&&clubLogoMark(k.tid);if(cm)return cm;const b=(typeof BADGE_OV!=='undefined'&&BADGE_OV[key])||k&&domesticBadgeData(k.tid);return b?faceImg('foreignPhotoMark:'+key+(b.n?':'+b.n:''),b.l||b.s):null;}
function face17Address(p,c){const a={s:'f17',c},t=p&&p.team!=null&&typeof FACE21!=='undefined'&&photoTeamKey(p.team),kit=t&&foreignPhotoKit(t);if(kit){a.t=t;a.v='photo-kit26:'+kit.rgb.join(',')+expPhotoVersion(kit.tid);const l=clubLogoTag(kit.tid);if(l)a.l=l;}return a;}
function face17Idx(p){ if(typeof FACE17==='undefined'||typeof FACE6==='undefined'||!G||G.f6off||!p||p.persona||!p.foreign||p.id==null)return null;
  const old=G.f17?.[p.id];if(old!=null&&FACE17.ids[old])return old; /* Every previously saved identity keeps its original slot, including signed and archived players. */
  if(p.team!=null&&!face17SignedDefault(p))return null;
  const c=G.f29&&typeof worldMarketPhoto==='function'?worldMarketPhoto(G,p,true):face17Choice(p);
  if(p.team==null&&c!=null)(G.f17??={})[p.id]=c;
  return c;
}
/* ===== 고교·대학 선수(드래프트 대상) 사진 연결부: v21 납품을 기다린다(사용자 결정 11-17) =====
 - 선수 사진 시트는 모두 프로 구단 유니폼이라 소속 없는 국내 아마추어는 예전 그림 얼굴로 보인다. 임시 사진은 쓰지 않는다
 - FACE21 번호표 모듈(v21 아마추어 200명, docs/asset-requests/2026-11-17-codex-v21-amateur-faces.md: base·pitch·h·ids[{a,g}])을 더하면 아래가 켜진다. 그 전에는 아무것도 하지 않는다
 - 배정 G.fam[선수]={k:'21',c:칸}: 같은 아마추어는 늘 같은 얼굴. 지금 드래프트 대상끼리 덜 쓰인 얼굴부터, 나이 가까운 얼굴. 고교 hs_home·대학 univ
 - 지명되면 같은 신원의 구단 홈 유니폼 시트(FACE21 팀 변형, 구단 열쇠는 FACE21.teams 또는 v18과 같은 표)로 잇는다 */
// Visual review of the complete amateur catalog, 2026-12-03. Source indexes never move.
const AM_PORTRAIT_AGE_EXCLUDED=new Set([0,3,5,7,8,9,10,12,13,14,17,18,20,21,22,25,27,28,37,39,42,43,44,45,46,47,48,51,55,58,59,61,62,63,64,65,68,73,77,80,83,87,88,93,94,95,97,98,101,108,110,115,117,118,119,123,128,134,138,139,141,143,147,152,156,158,165,168,169,171,172,173,174,177,178,181,182,183,185,186,187,188,189,191,195,197]);
function amFaceOn(p){ return !!p&&!!p.prospect&&!p.foreign&&p.team==null&&p.id!=null&&!p.persona; }
function amIdx(p){ if(typeof FACE21==='undefined'||!FACE21.ids||!FACE21.ids.length||!G||G.f6off||!p||p.id==null)return null; if(typeof collegeFaceBook==='function')collegeFaceBook(p);
  const M=G.fam||(G.fam={}), cur=M[p.id]??M[p.amDep];
  if(cur&&cur.k==='21'&&FACE21.ids[cur.c]){
    if(!AM_PORTRAIT_AGE_EXCLUDED.has(cur.c)||G.patchEdits?.players?.[p.id]?.values?.face!=null)return cur;
    // Repair this player only, including drafted alumni. Independent of browsing order and main RNG.
    let c=rngHash('am-portrait-age-1203',p.id)%FACE21.ids.length;
    while(AM_PORTRAIT_AGE_EXCLUDED.has(c))c=(c+1)%FACE21.ids.length;
    return M[p.id]={...cur,c};
  } if(!amFaceOn(p))return null; /* 지명된 선수는 받은 얼굴 그대로, 아마추어 때 배정이 없으면 새로 주지 않는다 */
  const U={}; let linked;
  for(const id of Object.keys(M)){
    const q=G.players[id]||G.amU?.L?.[id];
    if(!q){
      // A career can temporarily live outside both the roster and the draft.
      if(id.startsWith('f')||G.arch?.[id]||G.hs4?.campus?.[id])continue;
      linked??=new Set([...(G.abroad||[]).filter(a=>!a.back&&a.end==null).map(a=>String(a.id)),
        ...(G.ob||[]).map(x=>String(x.fid)),...(G.fob||[]).map(x=>String(x.p))]);
      if(!linked.has(id))delete M[id];
      continue;
    }
    if((q.prospect||q.gy)&&M[id].k==='21')U[M[id].c]=(U[M[id].c]||0)+1;
  }
  const ad=c=>Math.round(Math.abs(FACE21.ids[c].a-(p.age||19))/3); const C=FACE21.ids.map((x,i)=>i).filter(c=>!AM_PORTRAIT_AGE_EXCLUDED.has(c)).sort((a,b)=>(U[a]||0)-(U[b]||0)||ad(a)-ad(b)||hn('fam'+a,p.id)-hn('fam'+b,p.id));
  return M[p.id]={k:'21',c:C[0]}; }
/* 시트 한 장: A·B × 128·256·384 × 변형(고교 hs_home, 대학 univ, 구단 열쇠) */
function amVar(p){ if(p.team==null)return p.college?'univ':'hs_home'; const T=FACE21.teams||FACE6.v18&&FACE6.v18.teams||{}, direct=photoTeamKey(p.team);
  if(direct&&(!amPhotoKit(direct)||G&&G.players&&G.players[p.id]&&!p.retired&&p.retY==null))return direct;
  return T[String(typeof faceTeamOf==='function'?faceTeamOf(p.team)??p.team:p.team)]||null; } /* Archived portraits retain their previous family/uniform route. */
/* Reuse a photographed neutral uniform. Only its cloth pixels and a small official
   crest change; player identity, facial pixels, cap fit and cloth folds stay put. */
function amPhotoKit(key){
  const original=typeof FACE21!=='undefined'&&FACE21.photo?.kits[key];
  if(original)return original;
  const tid=expPhotoTeam(key), kit=expPhotoKit(tid);
  return kit?{tid,rgb:photoRGB(kit.pal[0])}:null;
}
function photoRGB(hex){ return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)); }
function amPhotoSkin(r,g,b){ return r>g*1.045+4&&r>b*1.06+4; }
function amPhotoMatte(r,g,b,x,y,cap,bg){
  const L=.2126*r+.7152*g+.0722*b,hi=Math.max(r,g,b),lo=Math.min(r,g,b);if(hi<=16||(L<=24&&hi-lo<9)||amPhotoSkin(r,g,b))return 0;
  const navy=Math.min(b-1.5*r-4,b-1.22*g-3), ink=clamp(navy/8,0,1);
  if(y>=245)return ink; /* Neutral jersey has only photographed navy piping/undershirt. */
  const [cx,cy,cw,ch]=cap;if(x<cx||x>=cx+cw||y<cy||y>=cy+ch)return 0;
  const delta=Math.max(Math.abs(r-bg[0]),Math.abs(g-bg[1]),Math.abs(b-bg[2]));if(delta<12)return 0;
  const grey=b>=r-2&&b>=g-2&&L<(.2126*bg[0]+.7152*bg[1]+.0722*bg[2])-18?clamp(Math.min((105-L)/20,(delta-18)/10),0,1):0;
  return Math.max(ink,grey);
}
/* Trace only source cloth connected to the reviewed cap-front patch. This keeps
   neutral cap panels together without growing into skin or disconnected hair. */
function amPhotoCapMatte(data,cs,anchor,bright=false){
  const cap=anchor.slice(0,4),scale=384/cs,mask=new Float32Array(cs*cs),seen=new Uint8Array(cs*cs),queue=new Int32Array(cs*cs);
  const x0=Math.max(0,Math.floor((cap[0]-cap[2]*.2)/scale)),x1=Math.min(cs,Math.ceil((cap[0]+cap[2]*1.2)/scale)),y1=Math.min(cs,Math.ceil((cap[1]+cap[3])/scale));
  /* A slight horizontal allowance handles antialiased cloth edges. Background
     rejection remains tied to the original photograph, not a generic hat shape. */
  const broad=[x0*scale,0,(x1-x0)*scale,y1*scale];
  for(let y=0;y<y1;y++){const l=y*cs*4,r=(y*cs+cs-1)*4;
    const lower=y*scale>=cap[1]+cap[3]*.6;
    for(let x=x0;x<x1;x++){
      const i=(y*cs+x)*4,R=data[i],G=data[i+1],B=data[i+2];
      // Lit navy stitches on the lower bill lose saturation. A bright dye
      // exposes the untouched dark dots. Keep the cap box, hair check and
      // connection to the crown even when the blue channel is distinctive.
      const stitch=bright&&lower?clamp((B-Math.max(R,G)-11)/9,0,1):0;
      if(lower&&!stitch&&!(B>1.5*R+4&&B>1.22*G+3))continue;
      const f=x/Math.max(1,cs-1),bg=[data[l]+(data[r]-data[l])*f,data[l+1]+(data[r+1]-data[l+1])*f,data[l+2]+(data[r+2]-data[l+2])*f];
      const alpha=amPhotoMatte(R,G,B,x*scale,y*scale,broad,bg);
      mask[y*cs+x]=alpha?Math.max(alpha,stitch):0;
    }
  }
  let head=0,tail=0;const [ax,ay,aw]=anchor.slice(4);
  for(let y=Math.max(0,Math.floor(ay/scale));y<Math.min(y1,Math.ceil((ay+aw)/scale));y++)for(let x=Math.max(x0,Math.floor(ax/scale));x<Math.min(x1,Math.ceil((ax+aw)/scale));x++){const n=y*cs+x;if(mask[n]>0&&!seen[n]){seen[n]=1;queue[tail++]=n;}}
  while(head<tail){const n=queue[head++],x=n%cs,y=Math.floor(n/cs);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<x0||xx>=x1||yy<0||yy>=y1)continue;const k=yy*cs+xx;if(!seen[k]&&mask[k]>0){seen[k]=1;queue[tail++]=k;}}}
  for(let i=0;i<mask.length;i++){const x=(i%cs)*scale,y=Math.floor(i/cs)*scale;if(!seen[i]||x<cap[0]||x>=cap[0]+cap[2]||y<cap[1]||y>=cap[1]+cap[3])mask[i]=0;}return mask;
}
function capMidtone(data,mask){
  const levels=[];
  for(let k=0;k<mask.length;k++)if(mask[k]>.9){
    const i=k*4;
    levels.push(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2]);
  }
  levels.sort((a,b)=>a-b);
  return levels.length?Math.max(12,levels[levels.length>>1]):40;
}
function amPhotoPaint(data,cs,rgb,anchor,mark,mw,mh,uniform){
  const den=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2],cap=anchor.slice(0,4),scale=384/cs;
  // This source is a navy cap. Keeping its absolute luminance makes a
  // yellow cap nearly black. Re-expose only the connected cap pixels.
  const dye=kitGold(rgb),capMask=amPhotoCapMatte(data,cs,anchor,!!dye||!!uniform&&rgb[0]>185);
  const fitted=uniform&&kitStudioCap(data,cs,capMask,uniform,mark,anchor);
  const gold=!fitted&&dye&&capGoldRamp(dye,capMidtone(data,capMask));
  for(let y=fitted?Math.ceil(245/scale):0;y<cs;y++){const l=y*cs*4,r=(y*cs+cs-1)*4;
    for(let x=0;x<cs;x++){const i=(y*cs+x)*4,R=data[i],G=data[i+1],B=data[i+2],f=x/Math.max(1,cs-1),bg=[data[l]+(data[r]-data[l])*f,data[l+1]+(data[r+1]-data[l+1])*f,data[l+2]+(data[r+2]-data[l+2])*f],a=y*scale<245?capMask[y*cs+x]:amPhotoMatte(R,G,B,x*scale,y*scale,cap,bg);
      if(!a)continue;
      const Y=.2126*R+.7152*G+.0722*B;
      if(gold&&y*scale<245){capDyeGold(data,i,Y,a,gold);continue;}
      let t=1;for(let k=0;k<3;k++){const v=Y*rgb[k]/den;if(v>255)t=Math.min(t,(255-Y)/(v-Y));}for(let k=0;k<3;k++){const v=Y+(Y*rgb[k]/den-Y)*t;data[i+k]=Math.round(clamp(data[i+k]*(1-a)+v*a,0,255));}
    }
  }
  return fitted?data:amPhotoCrest(data,cs,anchor,mark,mw,mh);
}
// Average the entire source footprint of each cap pixel in premultiplied
// alpha. A single sample can turn fine white outlines into scattered dots.
function amPhotoCrest(data,cs,anchor,mark,mw,mh,mask){
  if(!mark||!mw||!mh)return data;
  const scale=384/cs;
  const [ax,ay,aw]=anchor.slice(4),ox=ax/scale,oy=ay/scale,w=aw/scale;
  if(!(w>0))return data;
  const x0=Math.max(0,Math.floor(ox)),x1=Math.min(cs,Math.ceil(ox+w));
  const y0=Math.max(0,Math.floor(oy)),y1=Math.min(cs,Math.ceil(oy+w));
  const du=mw/w,dv=mh/w;
  const light=i=>.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
  let mean=0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)mean+=light((y*cs+x)*4);
  mean=Math.max(1,mean/Math.max(1,(y1-y0)*(x1-x0)));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const pixel=y*cs+x,cloth=mask?mask[pixel]:1;
    if(!cloth)continue;
    const u0=Math.max(0,(x-ox)*du),u1=Math.min(mw,(x+1-ox)*du);
    const v0=Math.max(0,(y-oy)*dv),v1=Math.min(mh,(y+1-oy)*dv);
    let r=0,g=0,b=0,coverage=0;
    for(let v=Math.floor(v0);v<v1;v++){
      const h=Math.min(v+1,v1)-Math.max(v,v0);
      for(let u=Math.floor(u0);u<u1;u++){
        const j=(v*mw+u)*4;
        const a=mark[j+3]*h*(Math.min(u+1,u1)-Math.max(u,u0));
        coverage+=a;r+=mark[j]*a;g+=mark[j+1]*a;b+=mark[j+2]*a;
      }
    }
    if(!coverage)continue;
    const i=pixel*4,opacity=.94*cloth/(255*du*dv),base=1-coverage*opacity;
    const dye=opacity*clamp(.65+.35*light(i)/mean,.65,1.12);
    data[i]=Math.min(255,Math.round(data[i]*base+r*dye));
    data[i+1]=Math.min(255,Math.round(data[i+1]*base+g*dye));
    data[i+2]=Math.min(255,Math.round(data[i+2]*base+b*dye));
  }
  return data;
}
/* Per-person, source-derived cap boundaries are frozen with the photo hashes.
   Sampling this matte preserves photographed contours without runtime skin guesses. */
const FOREIGN_CAP_DECODED=new Map();
function foreignPhotoCapMask(data,cs,anchor,id){
  const out=new Float32Array(cs*cs);if(typeof FOREIGN_CAP_MASK_DATA==='undefined'||!Number.isInteger(id)||FOREIGN_CAP_MASK_DATA.h[id]!==FOREIGN24.h[id])return out;
  let m=FOREIGN_CAP_DECODED.get(id);if(!m){const [x,y,w,rows]=FOREIGN_CAP_MASK_DATA.m[id],pixels=new Uint8Array(w*rows.length);for(let yy=0;yy<rows.length;yy++)for(let k=0;k<rows[yy].length;k+=2)pixels.fill(1,yy*w+rows[yy][k],yy*w+rows[yy][k+1]);m={x,y,w,h:rows.length,pixels};FOREIGN_CAP_DECODED.set(id,m);}
  const scale=FOREIGN_CAP_MASK_DATA.size/cs,at=(x,y)=>x>=0&&x<m.w&&y>=0&&y<m.h?m.pixels[y*m.w+x]:0;
  for(let y=Math.max(0,Math.floor((m.y-1)/scale));y<Math.min(cs,Math.ceil((m.y+m.h+1)/scale));y++)for(let x=Math.max(0,Math.floor((m.x-1)/scale));x<Math.min(cs,Math.ceil((m.x+m.w+1)/scale));x++){const xx=(x+.5)*scale-.5-m.x,yy=(y+.5)*scale-.5-m.y,x0=Math.floor(xx),y0=Math.floor(yy),fx=xx-x0,fy=yy-y0;out[y*cs+x]=(at(x0,y0)*(1-fx)+at(x0+1,y0)*fx)*(1-fy)+(at(x0,y0+1)*(1-fx)+at(x0+1,y0+1)*fx)*fy;}
  return out;
}
/* Keep warm antialiased ear edges outside new cap recolors; preserve source white jerseys. */
function foreignPhotoPaint(data,cs,rgb,anchor,mark,mw,mh,id,maskOverride,uniform){
  const mask=maskOverride||foreignPhotoCapMask(data,cs,anchor,id);
  const fitted=uniform&&kitStudioCap(data,cs,mask,uniform,mark,anchor);
  if(fitted&&id>=180)return data;
  const base=fitted?1:capMidtone(data,mask),scale=384/cs,gold=!fitted&&capGoldRamp(kitGold(rgb),base);
  for(let y=fitted?Math.ceil(245/scale):0;y<cs;y++){
    const l=y*cs*4,r=(y*cs+cs-1)*4,cap=y*scale<245;
    let clothLeft=cs,clothRight=-1;
    if(!cap)for(let x=0;x<cs;x++){
      const i=(y*cs+x)*4,R=data[i],G=data[i+1],B=data[i+2];
      if(Math.min(R,G,B)>140&&Math.max(R,G,B)-Math.min(R,G,B)<36){
        clothLeft=Math.min(clothLeft,x);clothRight=Math.max(clothRight,x);
      }
    }
    for(let x=0;x<cs;x++){
      const i=(y*cs+x)*4,R=data[i],G=data[i+1],B=data[i+2];
      let a;
      if(cap)a=id>=180&&R>=G&&R>B?0:mask[y*cs+x];
      else{
        if(id>=180||x<clothLeft||x>clothRight)continue;
        const f=x/Math.max(1,cs-1);
        const bg=[data[l]+(data[r]-data[l])*f,data[l+1]+(data[r+1]-data[l+1])*f,data[l+2]+(data[r+2]-data[l+2])*f];
        a=amPhotoMatte(R,G,B,x*scale,y*scale,anchor,bg);
      }
      if(!a)continue;
      const Y=.2126*R+.7152*G+.0722*B;
      if(gold&&cap){capDyeGold(data,i,Y,a,gold);continue;}
      const shade=1+.6*Math.tanh(Math.log(Math.max(1,Y)/base));
      for(let k=0;k<3;k++)data[i+k]=Math.round(clamp(data[i+k]*(1-a)+rgb[k]*shade*a,0,255));
    }
  }
  return fitted?data:amPhotoCrest(data,cs,anchor,mark,mw,mh);
}
function amPhotoMark(key){const k=amPhotoKit(key),cm=k&&clubLogoMark(k.tid);if(cm)return cm;const b=k&&domesticBadgeData(k.tid);return b?faceImg('amPhotoMark:'+key+(b.n?':'+b.n:''),b.l||b.s):null;}
/* The delivered green sheet is a shared photograph source for the new kits.
   Replace embroidery locally, then transfer dye through the source lighting. */
function expPortraitHeal(data,cs,patch,mask){
  const [x,y,w,h]=patch;
  for(let row=y;row<y+h;row++){
    let left=(row*cs+Math.max(0,x-1))*4,right=(row*cs+Math.min(cs-1,x+w))*4;
    if(mask){
      // On angled caps an upper corner of the repair can be sky. Follow
      // each side down to the nearest cloth before interpolating the row.
      const end=(y+h)*cs*4;
      while(left<end&&(mask[left/4]<.9||mask[left/4-1]<.9))left+=cs*4;
      while(right<end&&(mask[right/4]<.9||mask[right/4+1]<.9))right+=cs*4;
      if(left>=end)left=right;
      if(right>=end)right=left;
      if(left>=end)continue;
    }
    for(let col=x;col<x+w;col++){
      if(mask&&mask[row*cs+col]<.9)continue;
      const j=(row*cs+col)*4, mix=(col-x+1)/(w+1);
      for(let k=0;k<3;k++)data[j+k]=data[left+k]*(1-mix)+data[right+k]*mix;
    }
  }
}
function expPortraitCanvas(im,cs,cell,photo){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=cs;
  const ctx=canvas.getContext('2d'), pitch=im.pitch, off=im.off??8;
  ctx.drawImage(im,(cell%10)*pitch+off,Math.floor(cell/10)*pitch+off,cs,cs,0,0,cs,cs);
  const pixels=ctx.getImageData(0,0,cs,cs), data=pixels.data, [cap,chest]=photo.patches;
  expPortraitHeal(data,cs,cap);
  if(chest)expPortraitHeal(data,cs,chest);
  const primary=photoRGB(photo.expansion.pal[0]), trim=photoRGB(photo.expansion.pal[1]);
  // The staff sheet has a brighter green crown than the player sheets.
  const fabric=kitGold(primary),capDye=capGoldRamp(fabric,photo.coach?63:51);
  const jacket=photo.coach&&photo.uniform?photoRGB(kitJacket(kitClothView(photo.uniform))):fabric||primary;
  const source=new Uint8ClampedArray(data);
  // Test the original fabric before the green sleeves are recoloured.
  // Otherwise a light sleeve could be mistaken for the white shirt front.
  if(photo.uniform&&!photo.coach)kitJersey(data,cs,photo);
  // Compression moves blue within a few levels of green, especially at
  // the bill and shoulder. Red separation still excludes skin and walls.
  const greenAt=i=>{
    const r=source[i],g=source[i+1],b=source[i+2];
    // Blue-grey studio walls have weak green/red separation after compression.
    return clamp(Math.min((g-r-7-Math.max(0,b-g))/12,(g-b+5)/7),0,1);
  };
  // The v23 staff photo includes the entire torso. Its brim ends much
  // higher and some jacket collars start before the middle of the cell.
  const step=cs/128,brim=cs*(photo.coach ? .33 : .49),collar=cs*(photo.coach ? .43 : .6);
  for(let y=0;y<cs;y++)for(let x=0;x<cs;x++){
    const capBand=y<brim;
    if(!capBand&&y<collar)continue;
    const i=(y*cs+x)*4, r=source[i],g=source[i+1],b=source[i+2];
    const green=greenAt(i);
    let gold=capBand?0:clamp(Math.min((g-b-23)/14,(g-b-.92*Math.max(0,r-g)-8)/14),0,1);
    if(gold){
      // Piping borders the green sleeves or collar. Warm skin can match the
      // source trim in isolation, so require adjacent source cloth as well.
      let seam=0;
      for(let dy=-2*step;dy<=2*step;dy+=step)for(let dx=-2*step;dx<=2*step;dx+=step){
        const yy=y+dy,xx=x+dx;
        if(yy>=0&&yy<cs&&xx>=0&&xx<cs)seam=Math.max(seam,greenAt((yy*cs+xx)*4));
      }
      gold=Math.min(gold,seam);
    }
    const alpha=Math.max(green,gold);
    if(!alpha)continue;
    const lum=.2126*r+.7152*g+.0722*b, shade=lum/(gold>green?150:47);
    if(capBand&&capDye){capDyeGold(data,i,lum,alpha,capDye);continue;}
    const rgb=gold>green?trim:capBand?primary:jacket;
    for(let k=0;k<3;k++){
      const target=rgb[k]*Math.min(1,shade)+(255-rgb[k])*clamp((shade-1)*.34,0,.65);
      data[i+k]=data[i+k]*(1-alpha)+target*alpha;
    }
  }
  ctx.putImageData(pixels,0,0);
  ctx.imageSmoothingQuality='high';
  if(photo.mark?.ok)for(const patch of photo.patches){
    if(!patch)continue;
    // The player's custom upload is a cap mark. Do not stamp it twice.
    if((photo.uniform?.upload||photo.uniform?.sym)&&patch===chest&&!photo.coach)continue;
    const [x,y,w,h]=patch,head=photo.uniform&&patch===cap;
    const art=head?kitEmbroidery(photo.uniform,photo.mark):photo.mark;
    const frame=head&&kitPhotoStamp(cs,patch,k=>greenAt(k*4)>.65);
    const size=frame?frame.size:Math.max(w,h)*1.14;
    if(art.fit){
      if(patch===cap)canvas.crestTop=frame?frame.cropTop:Math.max(0,Math.floor(y+(h-size)/2-cs/128));
      drawContain(ctx,art,frame?frame.left:x+(w-size)/2,frame?frame.top:y+(h-size)/2,size,size);
    } else ctx.drawImage(art,x+(w-size)/2,y+(h-size)/2,size,size);
  }
  return canvas;
}
/* Newer neutral portraits have a white jersey. Dye its light fabric below
   the collar and preserve the existing source shadows and face. */
function expNeutralJersey(data,cs,rgb){
  for(let y=Math.ceil(cs*.72);y<cs;y++)for(let x=0;x<cs;x++){
    const i=(y*cs+x)*4, r=data[i],g=data[i+1],b=data[i+2];
    const level=(r+g+b)/3, spread=Math.max(r,g,b)-Math.min(r,g,b);
    const alpha=.44*clamp((y/cs-.72)/.08,0,1)*clamp((level-145)/45,0,1)*clamp((31-spread)/18,0,1);
    if(!alpha)continue;
    for(let k=0;k<3;k++)data[i+k]=data[i+k]*(1-alpha)+rgb[k]*level/225*alpha;
  }
}
function amPhotoCanvas(im,cs,cell,photo){
  if(photo.uniform)return kitPhotoCanvas(im,cs,cell,photo);
  if(photo.grid)return kitGridCell(im,cs,cell,photo.grid);
  if(photo.recap)return capRecolorCanvas(im,cs,cell,photo);
  if(photo.school)return paintSchoolPortrait(im,cs,photo);
  if(photo.p27)return portrait27Canvas(im,cs,photo);
  if(photo.expansion)return expPortraitCanvas(im,cs,cell,photo);
  const p=FACE21.photo,kit=photo.foreign?foreignPhotoKit(photo.key):amPhotoKit(photo.key),anchor=photo.foreign?FOREIGN_CAP_MASK_DATA.a[photo.id]:p.anchors[photo.id];if(!kit||!anchor||!photo.mark||!photo.mark.ok)return null;
  const c=document.createElement('canvas');c.width=c.height=cs;const g=c.getContext('2d'),pitch=im.pitch||FACE21.pitch[cs],off=im.off??8;if(photo.foreign)g.drawImage(im,0,0,cs,cs);else g.drawImage(im,(cell%10)*pitch+off,Math.floor(cell/10)*pitch+off,cs,cs,0,0,cs,cs);
  const d=g.getImageData(0,0,cs,cs),mark=photo.mark;markPixels(mark);
  (photo.foreign?foreignPhotoPaint:amPhotoPaint)(d.data,cs,photo.rgb||kit.rgb,anchor,mark.amPixels,128,128,photo.id);if(photo.foreign&&expPhotoKit(kit.tid))expNeutralJersey(d.data,cs,photoRGB(expPhotoKit(kit.tid).pal[1]));g.putImageData(d,0,0);return c;
}

/* ===== v7 감독·코치·단장·구단주·직원 실사 얼굴(시범 126명, 00e_staff_faces_data.js의 FACE7) =====
 - 감독·코치(mgr·coach): 같은 구단 안에서는 되도록 겹치지 않게 배정한다. 여성 지도자는 v10 staff 사진을 쓴다.
 - 다른 구단 단장(gm)·구단주(own)·직원(staff): 성별 맞춰 리그 전체에서 겹치지 않게. 우리 단장이 고른 사진(G.gmP.face='p7:칸')은 다른 단장에게 쓰지 않는다
 - 에이전트·팬은 그림 얼굴 */
/* v8(남은 인물 120명): 역할을 o.role로 받거나 pid로 알아낸다. 단장 소개 사진(p7:)·그림 단장 후보(gm)·감독·코치·단장·구단주는 v7 그대로 */
function face8Role(o){ if(typeof FACE8==='undefined'||!o)return null; if(o.role)return o.role==='sc'?'scout':o.role; const pid=String(o.pid??''), P=o.persona;
  if(P==='agent')return /^press/.test(pid)?'press':/^agt/.test(pid)?'agent':'press'; /* 에이전트 외 agent 얼굴은 기자 */
  if(P!=='staff'||/^(p7:|gm)/.test(pid))return null; if(/^st:비서:/.test(pid))return 'sec'; if(/^doc/.test(pid))return 'doc'; if(/^fan/.test(pid))return 'fan'; if(/^ceo/.test(pid))return 'ceo'; return null; }
/* v9 젊은 단장·v10 여성 스태프(FACE8 뒤에 붙음): 단장은 52세 아래면 v9·v10, 여성 코치·분석원은 v10 staff, 여성 직원은 v10 front까지 */
const F8L=(r,f)=>typeof FACE8==='undefined'?[]:FACE8.ids.map((x,i)=>Object.assign({},x,{c:i})) /* c = FACE8 목록 번호(칸 번호 x.c가 덮지 않게, 11-07) */.filter(x=>x.r===r&&(f==null||!!x.f===f));
function face7Pool(o){ if(typeof FACE7==='undefined')return null; const P=o.persona, f=!!o.female; { const r8=face8Role(o); if(r8){ const L=FACE8.ids.map((x,i)=>Object.assign({},x,{c:i})) /* c = FACE8 목록 번호(칸 번호 x.c가 덮지 않게, 11-07) */.filter(x=>x.r===r8||(r8==='ana'&&f&&x.r==='staff')); const Lf=L.filter(x=>!!x.f===f); return {k:'8',ids:Lf.length?Lf:L}; } }
  if(P==='mgr'||P==='coach'){ if(!f)return {k:'c',ids:FACE7.coach.ids}; const L=F8L('staff',true); return L.length?{k:'8',ids:L}:null; }
  // The age cut-offs apply only at first assignment. A birthday must not
  // replace a saved civilian with an unrelated older model.
  const previous=G?.f7?.[P+':'+o.pid],role=typeof FACE8==='undefined'?null:FACE8.ids[previous]?.r;
  if(P==='gm'&&(role==='gm'||(o.age||50)<52)){ const L=F8L('gm',f); if(L.length)return {k:'8',ids:L}; }
  if(P==='staff'&&!/^(p7:|p8:|gm)/.test(String(o.pid??''))&&(role==='front'||f||(o.age||50)<40)){ const L=F8L('front',f).filter(x=>x.v!=='29'); if(L.length)return {k:'8',ids:L}; }
  const r=P==='gm'?'gm':P==='own'?'owner':P==='staff'?'front':null; if(!r)return null; return {k:'v',ids:FACE7.civ.ids.filter(x=>x.r===r&&!!x.f===f)}; }
function face7Idx(o){ if(!o||o.pid==null||(G&&G.f6off))return null; const pid=String(o.pid);
  if(o.persona==='staff'&&pid.startsWith('p7:'))return typeof FACE7==='undefined'?null:{k:'v',c:+pid.slice(3)};
  if(o.persona==='staff'&&pid.startsWith('p8:'))return typeof FACE8==='undefined'||!FACE8.ids[+pid.slice(3)]?null:{k:'8',c:+pid.slice(3)}; /* v9·v10 단장 사진을 고른 경우 */ /* 우리 단장이 고른 사진(새 게임 전 단장 소개 화면에서도) */
  if(!G)return null;
  if(o.persona==='staff'&&/^gm/.test(pid))return null; /* 그림 얼굴 후보 */
  if(o.persona==='staff'&&o.role==='front')return officeFaceIndex(o);
  const pl=face7Pool(o); if(!pl||!pl.ids.length)return null; const team=pl.k==='c'?(()=>{ const t0=o.team, ft=typeof faceTeamOf==='function'?faceTeamOf(t0):t0; return ft??t0??"free"; })():'L'; /* 감독·코치 사진도 구단 유니폼 시트: 신생 구단은 빌린 시트(그 구단 코치와 겹치지 않게 같은 범위) */ const scope=pl.k+team+(pl.k==='8'?face8Role(o):''); const t1=o.team, rt=pl.k==='c'&&(typeof f23Key==='function'&&f23Key(t1)||typeof expKit==='function'&&expKit(t1))?+t1:team; /* 배정 범위는 빌린 시트 그대로(같은 사람), 그림은 신생 구단 전용 시트(v23) */
  // The report can be the first place the user sees this person.
  // Preview the same choice without reserving or releasing a photo.
  const read=!!o.portraitReadOnly;
  const M=read?(G.f7||{}):(G.f7=G.f7||{}), Rv=read?(G.f7r||{}):(G.f7r=G.f7r||{}), key=o.persona+':'+pid; const mf=String((G.gmP&&G.gmP.face)||''), mine=/^p[78]:/.test(mf)?+mf.slice(3):-1, mk=mf.startsWith('p8:')?'8':'v';
  // The reverse map records only one holder. A shared slot can have more
  // than one after a move or after the field staff pool fills up.
  const cur=M[key];
  if(cur!=null&&!(pl.k===mk&&cur===mine)&&(Rv[scope+':'+cur]===key||pl.ids.some(x=>x.c===cur))){
    if(!read&&Rv[scope+':'+cur]==null)Rv[scope+':'+cur]=key;
    return {k:pl.k,c:cur,team:rt};
  }
  if(pl.k==='c'&&typeof fieldPhotoChoice==='function'){
    const c=fieldPhotoChoice(o,pl.ids,scope);
    if(c==null)return null;
    if(!read){
      M[key]=c;Rv[scope+':'+c]=key;
      rememberCoachSource(key,c,false);
    }
    return {k:'c',c,team:rt};
  }
  const free=x=>{ const h=Rv[scope+':'+x.c]; return (h==null||h===key)&&!(pl.k===mk&&x.c===mine); };
  let C=pl.ids.filter(free); if(!C.length)C=pl.ids.filter(x=>!(pl.k===mk&&x.c===mine)); if(!C.length)return null; /* 다 쓰면 겹치는 것을 허용 */
  const age=o.age||50; C=[...C].sort((a,b)=>Math.abs(a.a-age)-Math.abs(b.a-age)||hn('f7'+a.c,pid)-hn('f7'+b.c,pid)); const c=C[0].c; if(!read){ M[key]=c; Rv[scope+':'+c]=key; } return {k:pl.k,c,team:rt}; }
/* 단장 나이 변화(v14): v9 단장 사진 20명은 사진 나이보다 8살 이상 많아지면 +10, 18살 이상이면 +20 사진(요청서 기준). 사진이 없는 사람은 그대로 */
function gmAgeC(c,age){ if(typeof FACE8==='undefined'||age==null)return c; const b=FACE8.ids[c]; if(!b||b.r!=='gm'||b.v!=='9')return c; const d=age-b.a, s=d>=18?20:d>=8?10:0; if(!s)return c; const j=FACE8.ids.findIndex(x=>x.r==='gmage'&&x.b===c&&x.s===s); return j<0?c:j; }
/* ===== v19 비서 20명(00k_people_v19_data.js, 여 16·남 4): 비서 사진은 v19에서 배정한다(사용자 요청 11-16) =====
 - 배정 G.f19s['staff:st:비서:구단']={c:칸,t:구단}: 한 구단 안에서는 겹치지 않게, 리그 전체에서는 덜 쓰인 사진부터. 비서 이름(서하린)이 여성이라 자동 배정은 성별을 맞춘다
 - 소식함 발신자의 사진 버튼 옆 '템플릿'에서 v19 20명 + 예전 v8 비서 8명 중 고를 수 있다(G.secPh[같은 열쇠]='19:칸'|'8:FACE8 번호'). 고른 사진은 그대로 둔다
 - 옛 저장의 v8 비서 배정(G.f7)은 쓰지 않고 v19로 바꾼다(사용자가 새 사진을 원함). 갤러리 사진(G.cimg)은 faceSVG가 먼저 쓴다
 - 파일을 못 받으면(내려받은 HTML) 예전 v8 비서 사진으로 돌아간다(face7Src 아래 경로) */
const SEC8=()=>typeof FACE8==='undefined'?[]:FACE8.ids.map((x,i)=>x.r==='sec'?i:-1).filter(i=>i>=0);
function secCands(){ return [...(typeof FACE19==='undefined'?[]:FACE19.ids.map((x,i)=>'19:'+i)),...SEC8().map(i=>'8:'+i)]; }
function secIdx(o){ if(typeof FACE19==='undefined'||!G||G.f6off||!o||o.pid==null)return null; const key=o.persona+':'+o.pid, P=G.secPh&&G.secPh[key];
  if(P&&secCands().includes(P)){ const [k,c]=P.split(':'); return {k,c:+c,pick:true}; }
  const M=G.f19s=G.f19s||{}, cur=M[key]; if(cur&&FACE19.ids[cur.c])return {k:'19',c:cur.c};
  const t=String(o.team??G.user), U={}, T=new Set(); for(const k in M){ if(k===key||!M[k])continue; const c=M[k].c; U[c]=(U[c]||0)+1; if(String(M[k].t)===t)T.add(c); }
  for(const k in (G.secPh||{})){ const v=String(G.secPh[k]); if(v.startsWith('19:')&&M[k]&&String(M[k].t)===t)T.add(+v.slice(3)); } /* 같은 구단 비서가 고른 사진도 겹치지 않게 */
  const f=o.female==null?1:o.female?1:0, all=FACE19.ids.map((x,i)=>i); let C=all.filter(i=>FACE19.ids[i].f===f&&!T.has(i)); if(!C.length)C=all.filter(i=>!T.has(i)); if(!C.length)C=all;
  C.sort((a,b)=>(U[a]||0)-(U[b]||0)||hn('f19'+a,key)-hn('f19'+b,key)); const c=C[0]; M[key]={c,t}; return {k:'19',c}; }
/* 소식함·인물 화면 사진 버튼 옆 '템플릿': v19 20명 + v8 비서 8명. k = cimgKey('P:staff:st:비서:구단') */
function secPickHtml(k){ if(typeof FACE19==='undefined'||!G||G.f6off||!/^P:staff:st:비서:/.test(String(k)))return ''; const key=String(k).slice(2), cur=(G.secPh&&G.secPh[key])||(G.f19s&&G.f19s[key]?'19:'+G.f19s[key].c:'');
  const th=v=>{ const [g,c]=v.split(':'), u=g==='8'?face8Src(+c):face19Src(+c); return u&&u!==F6WAIT?`<img src="${u}" alt="">`:'<span class="av ini">?</span>'; };
  return `<details class="pe-sec sec-pick"><summary>템플릿 사진 <span class="muted">(${secCands().length}장)</span></summary><div class="pe-faces">${secCands().map(v=>`<button class="pe-face${v===cur?' on':''}" data-a="secPh" data-v="${esc(key+'|'+v)}" title="${v.startsWith('8:')?'예전 비서 사진':'비서 사진'}">${th(v)}</button>`).join('')}</div>${G.secPh&&G.secPh[key]?`<button class="btn small" data-a="secPh" data-v="${esc(key+'|')}">자동 배정으로</button>`:''}</details>`; }
Object.assign(A,{ secPh(v){ if(!G)return; const s=String(v), i=s.lastIndexOf('|'), key=s.slice(0,i), val=s.slice(i+1); if(!/^staff:st:비서:/.test(key))return; G.secPh=G.secPh||{}; if(!val)delete G.secPh[key]; else if(secCands().includes(val))G.secPh[key]=val; else return; save(); render(); try{ renderSheet(); }catch(e){} if(typeof phRefresh==='function')phRefresh(); } });
/* ===== 얼굴 사진 한 길: 주소 → 시트 → 자르기 → 캐시 (사용자 11-17 얼굴 처리 통합) =====
 - 얼굴 주소 {s:묶음, t:시트 열쇠(구단·변형), c:묶음 안 번호, v:'a' 원정 유니폼}. 배정(누가 어느 얼굴)은 위 함수들(G.f6·G.f7·G.f17·G.f19s·G.fam·G.obFace·G.f6s)이 정하고, 여기서는 그림만 만든다
   p: 선수 FACE6(t 구단, c 0~99 v6c·100~159 v13·160~ v18) · f17: 소속 없는 외국인 · am: 고교·대학(t 유니폼 변형) · f7v: v7 단장·구단주·직원 · f7c: v7 감독·코치(t 구단) · f8: FACE8 인물 · f19: v19 비서
 - faceSheets(주소, 큰 자리)가 쓸 수 있는 시트를 선명한 순서로(칸 번호·자르는 창 포함) 주고, faceCut이 받아진 시트 중 가장 선명한 것으로 자른다.
   더 선명한 시트를 아직 받는 중이면 결과를 캐시하지 않고, 받으면 다시 그린다(소식함 큰 사진이 128px를 늘린 채로 남지 않게). 아무 시트도 아직 없으면 작은 자리는 실루엣(F6WAIT), 큰 자리는 null(작은 사진을 그대로)
 - 작은 자리 결과는 F6B(그림 → 주소)에 남겨, 큰 자리(faceBust: 32_people.js)가 같은 주소의 흉상을 찾는다 */
/* Avatar bindings stay in UI memory, never in a save or a DOM player-data payload.
   A late coach photograph must not replace the row a user is scrolling or pressing. */
const FACE_VIEWS=new Map(),FACE_VIEW_KEYS=new Map();let FACE_VIEW_G=null,FACE_VIEW_SEQ=0;
function faceViewAttrs(o,big){
  if(!o||typeof G==='undefined'||!G)return '';
  if(FACE_VIEW_G!==G){FACE_VIEWS.clear();FACE_VIEW_KEYS.clear();FACE_VIEW_G=G;}
  /* Fresh metadata objects for the same portrait must produce identical markup.
     Keep the identity tuple private; the DOM receives only the reusable token. */
  const identity=JSON.stringify([faceKey(o),o.role,o.age,o.foreign,o.race,o.school,o.amDep,o.u,!!o.portraitReadOnly,!!o.previewFace,!!big]);
  let key=FACE_VIEW_KEYS.get(identity);if(!key){key=String(++FACE_VIEW_SEQ);FACE_VIEW_KEYS.set(identity,key);}
  FACE_VIEWS.set(key,{o,big:!!big,identity});
  if(FACE_VIEWS.size>2000){const first=FACE_VIEWS.keys().next().value;FACE_VIEW_KEYS.delete(FACE_VIEWS.get(first).identity);FACE_VIEWS.delete(first);}
  return ` data-face-view="${key}"`;
}
function faceViewRefresh(){
  if(FACE_VIEW_G!==G)return 0;let changed=0;
  for(const el of document.querySelectorAll('[data-face-view]')){
    const view=FACE_VIEWS.get(el.dataset.faceView);if(!view)continue;
    const src=view.o.img||(view.big?faceBust(faceSVG(view.o)):faceSVG(view.o));if(!src)continue;if(src===F6WAIT&&el.dataset.faceAlt)continue; /* a generated face stands in while the photo loads (46_game_plan): keep it, never swap back to the silhouette */
    if(el.tagName==='IMG'){if(el.getAttribute('src')!==src){el.setAttribute('src',src);changed++;}}
    else{const im=document.createElement('img');im.className=el.className.replace(/\bini\b/g,'').trim();im.dataset.faceView=el.dataset.faceView;im.alt='';im.src=src;el.replaceWith(im);changed++;}
  }
  return changed;
}
function faceImageRefresh(){
  try{
    // Late portraits must not detach the scroller, cancel a pressed action
    // or clear a locally previewed venue. These screens use registered avatars.
    // The gallery uses club badges. A late portrait from the article must leave
    // the selected inning, keyboard focus and the open post chooser in place.
    const stableView=!UI.person&&!UI.meet&&(UI.tab==='roster'||document.querySelector(
      '#app main.inbox-workspace,#app .trade-workspace,#app .campc,#app .pdir,#app .ggc,#app .gg-board,#app .award-pitch,#app figure[data-venue],#app .fin-cash,#app .fin-lab,#app .fin-league,#app .fin-fa-line,#app .fo-cash,#app [data-renew-orders],#app .gal-x,#app .gal-m'));
    // Unapplied editor fields can live only in the DOM. A portrait can
    // arrive between two edits or after blur but before the Apply click.
    const editing=(UI.edr||UI.rse)&&document.querySelector('.edr-sheet,.edr-pp,.rse-wrap');
    // The player sheet also uses bound avatars. Rebuilding it on image load
    // detaches the focused control and interrupts reading expanded details.
    const profile=UI.sheet!=null&&document.querySelector('#sheet .pf-screen [data-face-view]');
    // A portrait can arrive mid-keystroke, before the amount is committed.
    const negotiating=(UI.ngt||UI.negWin)&&document.querySelector('#sheet :is(.ngt,.negw) [data-face-view]');
    // The championship poster lives outside #app. A normal redraw keeps its old portraits.
    const award=(G?.champScene&&!G.champScene.seen||UI.cer)&&document.querySelector('#champScene [data-face-view],.cer [data-face-view]');
    const offer=(UI.ngt||UI.fo)&&document.querySelector('#sheet [data-money]');
    // An open hover card (53b): swap portraits in place so the list under the pointer and keyboard focus stay put.
    const hover=document.querySelector('#hcard.on');
    if(hover||offer||editing||profile||negotiating||award||UI.sheet==null&&(UI.tab==='staff'||stableView||document.querySelector('#app .st-list,#app [data-roster-mode="entry"]')))faceViewRefresh();
    else render(); /* perf 12-07: render() already redraws an open sheet (render0 -> renderSheet); the second renderSheet here drew it twice */
  }catch(e){}
  faceCastRefresh();
}
/* perf 12-07: face sheets arrive one by one over the network (and an offline copy fails each one after its retries). Each arrival redrew the whole
   screen (0.2~1s on big screens), several times right after a page opened. Arrivals are now batched: one redraw 150ms after the last one, and at
   least every 600ms during a long burst so faces still fill in */
let _faceRfT=0,_faceRfFirst=0;
function faceRefreshSoon(){ const now=Date.now(); if(!_faceRfFirst)_faceRfFirst=now; clearTimeout(_faceRfT); _faceRfT=setTimeout(()=>{ _faceRfT=0; _faceRfFirst=0; faceImageRefresh(); },Math.max(0,Math.min(150,_faceRfFirst+600-now))); }
function faceImg(k,src,o){ if(F6IMG[k])return F6IMG[k]; if(!src)return null; const im=new Image(); F6IMG[k]=im; f6Retry(im); if(o&&o.f6)im.f6=true; if(o&&o.pitch){ im.pitch=o.pitch; im.off=8; }
  im.onload=()=>{ im.ok=true; faceRefreshSoon(); }; im.src=src; return im; }
/* Existing 256px staff photographs, fetched per person only for a large portrait.
   The assigned face and the lightweight list image keep their original identity. */
function staffPhotoHdPath(a){
  if(!a||!Number.isInteger(a.c)||a.c<0)return null;
  const base='assets/staff-photo-hd/v1/';
  if(a.s==='f7c'){ const t=+a.t; return Number.isInteger(t)&&t>=0&&t<10&&a.c<60?base+'coach/'+t+'/'+a.c+'.webp':null; }
  if(a.s!=='f8'||typeof FACE8==='undefined')return null;
  const e=FACE8.ids[a.c]; if(!e||(e.z||128)!==128)return null;
  const family=e.v==='9'?'gm':e.v==='10'?'women':e.v==='12'?(e.r==='gmage'?'gm-age':e.r==='cheer'?'cheer':'front'):!e.v&&(e.p===0||e.p===1)?'v8-'+e.p:null;
  return family&&Number.isInteger(e.c)&&e.c>=0&&e.c<100?base+family+'/'+e.c+'.webp':null;
}
function staffPhotoHd(a){ const src=staffPhotoHdPath(a); return src?faceImg('staff-hd:'+src,src,{big:1}):null; }
function faceSheets(a,b){ const L=[], add=(im,cs,cell,x,y,w,o,pad,fc)=>{ if(!im)return null; const item={im,cs,cell,cr:[x,y,w,o,pad||0],fc:fc??null}; L.push(item); return item; }, s=a.s, c=a.c;
  const grid=typeof portrait29Sheets==='function'&&portrait29Sheets(a,b);
  if(grid)return grid;
  if(s==='hsPortrait')return schoolPortraitSheets(a,b,add,L);
  if(s==='f17'&&FACE17.ids[c]?.v==='28')return foreignAddedPortraitSheets(a,b,add,L);
  const p27=typeof portrait27Entry==='function'?portrait27Entry(a):null;if(p27)return portrait27Sheets(a,b,p27,add,L);
  if(s==='p'){ const tid=a.t, T=String(tid);
    if(f23Key(tid)||expPhotoKit(tid)){ f23P(a,b,add); return L.length&&!L.every(x=>x.im.bad)?L:f23Fb(a,b,L); } /* 신생 구단 전용 시트(v23) */
    if(c>=160){ const V=FACE6.v18; if(!V||!V.teams[T])return L; const r=c-V.o, sh=r<100?'A':'B', cc=r%100, fc=fcAt('v18',sh+tid,cc), ld=cs=>{ const h=V.h&&V.h[sh+cs]; return faceImg('18'+sh+cs+':'+tid,V.base+sh+'/'+cs+'/'+V.teams[T]+'.webp'+(h?'?v='+h:''),{f6:1,pitch:V.pitch&&V.pitch[cs],big:cs>128}); };
      /* v18: 머리가 칸 위쪽까지 차 있어 작은 자리는 모자~턱을 넓게, 큰 자리는 칸 위부터 거의 전부(모자 끝이 칸 가장자리에 붙어 있음). 큰 자리는 384(v18b) → 256 → 128 */
      if(b){ if(V.pitch&&V.pitch['384'])add(ld(384),384,cc,6,0,372,576,0,fc); add(ld(256),256,cc,4,0,248,464,0,fc); add(ld(128),128,cc,2,0,124,232,0,fc); } else add(ld(128),128,cc,19,9,90,128,0,fc); return L; }
    if(c>=100){ const S2=FACE6.sheet2, cc=c-100, fc=fcAt('v13',tid,cc), hd=S2&&S2[T]?faceImg('2b'+tid,`assets/v13/face256/${tid}.webp`,{f6:1,big:1}):null, lo=S2?faceImg('2'+tid,S2[T],{f6:1,big:1}):null; /* v13 60명: 256px는 사이트에만(내려받은 HTML은 128px) */
      if(b){ add(hd,256,cc,14,14,228,464,0,fc); add(lo,128,cc,7,7,114,232,0,fc); } else { add(hd,256,cc,52,50,152,256,0,fc); add(lo,128,cc,26,25,76,128,0,fc); } return L; }
    const c6=FACE6.v==='6c', hd=FACE6.big&&FACE6.big[T]?faceImg('b'+tid,FACE6.big[T],{f6:1,big:1}):null; /* v6c: 완성 사진이라 머리 위 여백을 덧대지 않는다(v6b는 pad .1) */
    if(b){ if(c6){ add(hd,256,c,14,14,228,464,0); add(faceImg(T,FACE6.sheet[T],{f6:1}),128,c,7,7,114,232,0); } else { add(hd,256,c,40,0,176,464,.1); add(faceImg(T,FACE6.sheet[T],{f6:1}),128,c,20,0,88,232,.1); } return L; }
    const aw=a.v==='a'; if(!aw&&c6)add(hd,256,c,52,50,152,256,0); /* 256px 시트가 있으면 작은 자리도 선명하게(사용자 11-06) */
    const lo=aw?faceImg('a'+tid,FACE6.away&&FACE6.away[T],{f6:1,big:1}):faceImg(T,FACE6.sheet[T],{f6:1}); if(c6)add(lo,128,c,26,25,76,128,0); else add(lo,128,c,26,0,76,128,.1); /* 작은 자리는 모자~턱 확대(턱이 잘리지 않게 모자 위쪽을 조금 자른다, 11-08) */ return L; }
  if(s==='f17'&&typeof FOREIGN24!=='undefined'&&(['24','26','27'].includes(FACE17.ids[c]?.v)||c<60&&FOREIGN24.legacyOffset!=null)){
    const n=c<60?FOREIGN24.legacyOffset+c:FACE17.ids[c].c,lo=faceImg('f24-small:'+n,FOREIGN24.small[n]),start=L.length;
    const url=FACE17.ids[c]?.v==='27'?PORTRAITS27.base+'foreign/'+String(n-PORTRAITS27.foreign.offset).padStart(3,'0'):FACE17.ids[c]?.v==='26'?FOREIGN26.base+String(n-FOREIGN26.offset).padStart(3,'0'):FOREIGN24.base+String(n).padStart(3,'0');
    if(b)add(faceImg('f24-large:'+n,url+'.webp?v='+FOREIGN24.h[n],{big:1}),384,0,0,0,384,464,0);
    add(lo,128,0,0,0,128,b?232:128,0);if(a.t&&foreignPhotoKit(a.t))for(const x of L.slice(start))x.photo={key:a.t,id:n,mark:foreignPhotoMark(a.t),foreign:1};return L;
  }
  if(s==='f17'){ const im=typeof FACE17==='undefined'?null:faceImg('f17',FACE17.s256,{f6:1}); if(b)add(im,256,c,14,14,228,464,0); else add(im,256,c,52,50,152,256,0); return L; }
  if(s==='am'){ if(typeof FACE21==='undefined')return L; const sh=c<100?'A':'B', cc=c%100, ld=cs=>{ if(!FACE21.pitch||!FACE21.pitch[cs])return null; const variant=amPhotoKit(a.t)?FACE21.photo.source:a.t,h=FACE21.h&&FACE21.h[sh+cs+'/'+variant]; return faceImg('am21'+sh+cs+variant,FACE21.base+sh+'/'+cs+'/'+variant+'.webp'+(h?'?v='+h:''),{f6:1,pitch:FACE21.pitch[cs],big:cs>128}); };
    if(b){ add(ld(384),384,cc,6,0,372,576,0); add(ld(256),256,cc,4,0,248,464,0); } else add(ld(256),256,cc,38,18,180,128,0); /* 작은 자리 이마~턱, 큰 자리 머리~가슴 */ if(amPhotoKit(a.t)){const mark=amPhotoMark(a.t),rgb=a.r?capRgb(a.r):null;for(const x of L)x.photo={key:a.t,id:c,mark,...(rgb?{rgb}:{})};}return L; }
  if(s==='f7v'){ if(typeof FACE7==='undefined')return L; const hd=faceImg('v7b',FACE7.civ.s256,{big:1}), lo=faceImg('v7s',FACE7.civ.s128);
    if(b){ add(hd,256,c,36,0,184,464,0); add(lo,128,c,18,0,92,232,0); } else { add(hd,256,c,52,0,152,256,0); add(lo,128,c,26,0,76,128,0); } return L; }
  if(s==='f7c'){ if(typeof FACE7==='undefined')return L;
    if(typeof COACH25!=='undefined'&&Number.isInteger(c)&&c>=COACH25.offset&&c<COACH25.offset+COACH25.ids.length){ const n=c-COACH25.offset,lo=faceImg('coach25-small:'+n,COACH25.small[n]); if(b)add(faceImg('coach25-large:'+n,COACH25.base+String(n).padStart(2,'0')+'.webp?v='+COACH25.h[n],{big:1}),384,0,0,0,384,464,0); add(lo,128,0,0,0,128,b?232:128,0); return L; }
    if(f23Key(a.t)){ const hd=f23Img('staff',256,a.t), lo=f23Img('staff',128,a.t); /* 신생 구단 감독·코치(v23 전용 상의, 256이 있으면 더 선명하게) */
      if(b){ add(hd,256,c,36,0,184,464,0); add(lo,128,c,18,0,92,232,0); } else { add(hd,256,c,52,0,152,256,0); add(lo,128,c,26,0,76,128,0); } return L.length&&!L.every(x=>x.im.bad)?L:f23Fb(a,b,L); }
    const im=faceImg('c7'+a.t,FACE7.coach.sheet[String(a.t)]); if(b){ add(staffPhotoHd(a),256,0,36,0,184,464,0); add(im,128,c,18,0,92,232,0); } else add(im,128,c,26,0,76,128,0); return L; }
  if(s==='f8'){ const e=typeof FACE8!=='undefined'&&FACE8.ids[c]; if(!e)return L; const im=faceImg('v8_'+e.p,FACE8.s128[e.p]), z=e.z||128; /* z: 칸 크기(v15 단원은 256px, 얼굴이 커서 어깨까지 넓게) */
    if(b){ add(staffPhotoHd(a),256,0,36,0,184,464,0); add(im,z,e.c,18*z/128,0,92*z/128,232,0); } else if(e.v==='15')add(im,z,e.c,z/16,0,z*7/8,z,0); else add(im,128,e.c,26,0,76,128,0); return L; }
  if(s==='f19'){ if(typeof FACE19==='undefined')return L; const ld=cs=>faceImg('19s'+cs,FACE19.base+cs+'.webp?v='+FACE19.h[cs],{f6:1,pitch:FACE19.pitch[cs],big:cs>128});
    if(b){ add(ld(256),256,c,8,0,240,464,0); add(ld(128),128,c,4,0,120,232,0); } else add(ld(128),128,c,20,2,88,128,0); /* 작은 자리 머리~어깨 위, 큰 자리 거의 칸 전체 */ return L; }
  return L; }
/* v23 신생 구단 선수 시트: 원년 구단 시트와 같은 자르기(v6c·v13·v18 칸 번호 그대로, 머리 중심표 FACECTR의 구단 번호 10·11). v18은 384가 없어 큰 자리는 256 → 128 */
function f23P(a,b,add){ const tid=a.t, c=a.c, kit=expPhotoKit(tid), source=kit?TEAM_DEF.length:tid;
  const ld=(set,cs)=>f23Img(set,cs,source);
  if(kit){
    const addSource=add, mark=amPhotoMark(kit.key);
    add=(im,cs,cell,x,y,w,o,pad,fc)=>{
      const item=addSource(im,cs,cell,x,y,w,o,pad,fc);
      if(!item)return;
      const set=c<100?'v6c':c<160?'v13':c<260?'v18A':'v18B';
      item.photo={expansion:kit,patches:EXP_PORTRAIT_PATCHES[set+'/'+cs][cell],mark};
    };
  }
  if(c>=160){ const r=c-(FACE6.v18?FACE6.v18.o:160), sh=r<100?'A':'B', S='v18'+sh, cc=r%100, fc=fcAt('v18',sh+source,cc); if(b){ add(ld(S,256),256,cc,4,0,248,464,0,fc); add(ld(S,128),128,cc,2,0,124,232,0,fc); } else add(ld(S,128),128,cc,19,9,90,128,0,fc); return; }
  if(c>=100){ const cc=c-100, fc=fcAt('v13',source,cc), hd=ld('v13',256), lo=ld('v13',128); if(b){ add(hd,256,cc,14,14,228,464,0,fc); add(lo,128,cc,7,7,114,232,0,fc); } else { add(hd,256,cc,52,50,152,256,0,fc); add(lo,128,cc,26,25,76,128,0,fc); } return; }
  const hd=ld('v6c',256), lo=ld('v6c',128); if(b){ add(hd,256,c,14,14,228,464,0); add(lo,128,c,7,7,114,232,0); } else { add(hd,256,c,52,50,152,256,0); add(lo,128,c,26,25,76,128,0); } }
/* 전용 시트를 하나도 못 받았을 때(못 받는 중이면 기다린다): 예전처럼 빌린 원년 구단 시트의 같은 칸(같은 사람) */
function f23Fb(a,b,L){ const bt=typeof faceTeamOf==='function'?faceTeamOf(a.t):null; return bt!=null&&bt!==+a.t&&!f23Key(bt)?faceSheets(Object.assign({},a,{t:bt}),b):L; }
const faceKeyOf=(a,kit=typeof kitForPhoto==='function'?kitForPhoto(a):null)=>a.s+(a.v||'')+':'+(a.t??'')+':'+a.c+(a.r?':'+a.r:'')+(a.l?':L'+a.l:'')+(kit?'@'+kitVersion(kit):'')+(a.shape?'~shape'+a.shape:'')+(a.ageStage?'~age'+a.ageStage:''); /* a.l: uploaded club logo (cafe 12-13) */ /* a.r: club main color (cafe 12-12), so a color change never reuses a crop painted in the old color */
/* 자른 얼굴 캐시: {u: 그림, im: 자른 시트}. 지금 받아진 가장 선명한 시트가 그대로면 다시 자르지 않는다(더 선명한 시트를 받는 중이어도). 더 선명한 시트가 오면 그 얼굴만 다시 자른다.
   예전에는 받는 중이면 캐시하지 않아 화면을 그릴 때마다 보이는 얼굴 전부를 캔버스로 다시 잘랐고(toDataURL), 큰 시트가 올 때마다 캐시를 통째로 비웠다(성능 11-18). 오래 안 쓴 것부터 F6_MAX개까지만 둔다 */
const F6_MAX=2000; function f6Put(M,k,v){ if(M.has(k))M.delete(k); M.set(k,v); if(M.size>F6_MAX)M.delete(M.keys().next().value); }
function faceCut(a,b,age){ if(!a)return null;
  if(age!=null&&typeof portraitAgeAddress==='function')a=portraitAgeAddress(a,age);
  b=!!b; const kit=typeof kitForPhoto==='function'?kitForPhoto(a):null,k=(b?'B':'S')+faceKeyOf(a,kit); const c=F6C.get(k); if(c&&c.done){ if(!b&&!F6B.has(c.u))f6Put(F6B,c.u,a); return c.u; } let L; try{ L=kit?kitPhotoSheets(a,b,kit):faceSheets(a,b); if((a.r||a.l)&&!L[0]?.photo)capTag(a,b,L,kit); }catch(e){ return null; }
  let wait=false; for(const x of L){ const im=x.im;
    if(x.photo?.uniform){
      const {mark,cap,jacket}=x.photo;
      if(mark&&!mark.ok&&!mark.bad||cap&&!cap.ok&&!cap.bad||jacket&&!jacket.ok&&!jacket.bad){wait=true;continue;}
    }else if(x.photo&&!x.photo.grid&&(!x.photo.school||x.photo.mark)&&(!x.photo.mark||!x.photo.mark.ok)){if(x.photo.mark&&!x.photo.mark.bad){wait=true;continue;}if(!x.photo.school&&!x.photo.expansion)continue;}if(!im.ok){ if(!im.bad)wait=true; continue; }
    if(c&&c.im===im){ if(!wait)c.done=1; if(!b&&!F6B.has(c.u))f6Put(F6B,c.u,a); return c.u; }
    try{ const u=face6Cut(im,x.cs,x.cell,...x.cr,b,x.fc,x.photo,a); f6Put(F6C,k,{u,im,done:wait?0:1}); if(!b)f6Put(F6B,u,a); return u; }catch(e){ return null; } }
  return wait&&!b?F6WAIT:null; }
/* 큰 자리(흉상): 작은 자리에서 만든 그림의 주소로 같은 사람을 다시 자른다(32_people.js faceBust) */
function face6Bust(a){ return faceCut(a,true); }
/* 선수: 소속 없는 외국인은 v17 무지 훈련복, 고교·대학 선수는 v21(FACE21이 있을 때만, 지명 뒤에도 같은 신원의 구단 유니폼), 나머지는 구단 유니폼 FACE6 */
function face6Src(o){
  const a=portraitPlayerAddress(o);
  return a&&faceCut(a,false,portraitPicked(o)?null:o.age);
}
function face6At(tid,i){ return faceCut(portraitProAddress(tid,i)); }
/* ===== cafe 12-12: club main color -> cap color on every club photo =====
 Only the v27 portraits and foreign photos repainted the cap from the club's main color (logo.c1); the club uniform sheets (v6c, v13, v18, v23,
 cells 0-359) have the cap baked in, so a color change recolored some players' caps and not others. The address now carries the club color (a.r)
 and those sheet cells are repainted at crop time:
 - v6c / v13 / v23 sheets show the same people in the same pose for every club, so the cap mask comes from the blue-cap club's sheet (CAP_REF_T)
   at the same cell (blue separates cleanly from skin, hair and background), its logo hole filled row by row.
 - v18 sheets are cropped differently per club, so the cap is found in the photo itself: flood fill from the crown over pixels near the club's
   photographed cap color (FOREIGN_CAP_PHOTO), cut below the brim (last row at least 45% as wide as the widest cap row).
 Shading is kept (luminance transfer, as foreignPhotoPaint); the club's own crest stays. UI-only memory caches; nothing is saved, no RNG. */
const CAP_REF_T=7;
// Translate saturated yellow swatches to a warm cloth midtone. The team
// palette, UI, uploaded art and embroidery still use the original swatch.
// Fade out on either side of yellow so that orange, cream and lime stay put.
function kitGold(rgb){
  const [r,g,b]=rgb,span=r-b;
  if(r<=150||span<=98||g<=b||b>=122)return null;
  const u=(g-b)/span;
  const fade=t=>Math.max(0,Math.min(1,t));
  const w=fade((r-150)/62)*fade((span-98)/52)*fade((122-b)/44)*
    fade((u-.55)/.10)*fade((1.12-u)/.12);
  if(!w)return null;
  const red=245+.42*(r-240),blue=18+.27*b;
  const green=blue+(red-blue)*(.65+.115*(u-.65));
  return [red,green,blue].map((v,k)=>Math.round(rgb[k]+(v-rgb[k])*w));
}
// Make one exposure curve per cap. Multiplying a bright yellow by source
// luminance clips red first and turns the lit panels lemon yellow. Roll
// highlights towards light amber and deepen the shaded side of the brim.
function capGoldRamp(gold,base){
  if(!gold)return null;
  const ramp=new Uint8ClampedArray(256*3);
  // Light custom yellow swatches can already be paler than the standard
  // highlight. Preserve the direction of the gradient on every channel.
  const green=Math.max(208,gold[1]+.32*(255-gold[1]));
  const blue=Math.max(86,gold[2]+.2*(255-gold[2]));
  for(let i=0;i<256;i++){
    const x=i/Math.max(12,base);
    if(x<1){
      const shade=x*(1+.23*(1-x));
      ramp[i*3]=gold[0]*shade;
      ramp[i*3+1]=gold[1]*shade*(.87+.13*shade);
      ramp[i*3+2]=gold[2]*shade*(.78+.22*shade);
    }else{
      const light=1-Math.exp(-1.5*(x-1));
      ramp[i*3]=gold[0]+(255-gold[0])*light;
      ramp[i*3+1]=gold[1]+(green-gold[1])*light;
      ramp[i*3+2]=gold[2]+(blue-gold[2])*light;
    }
  }
  return ramp;
}
function capDyeGold(data,i,light,alpha,ramp){
  const offset=Math.round(light)*3;
  for(let k=0;k<3;k++)data[i+k]+=alpha*(ramp[offset+k]-data[i+k]);
}
function faceCapHex(tid){ const t=tid!=null&&typeof G!=='undefined'&&G&&G.teams?G.teams[tid]:null, c=t&&t.logo&&t.logo.c1; return typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)?c.toLowerCase():null; }
const capRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function capSrcRgb(t){ const T=typeof FACE21!=='undefined'&&FACE21.teams||FACE6.v18&&FACE6.v18.teams||{}, k=T[String(t)]||(typeof FACE23!=='undefined'&&FACE23.teams[String(t)]); return k&&FOREIGN_CAP_PHOTO[k]||null; }
function capTag(a,b,L,kit){ if(a.s!=='p'||!(a.r||a.l||kit?.custom)||!L.length)return; if(typeof portrait27Entry==='function'&&portrait27Entry(a))return; /* v27 portraits repaint from the club color already */
  const rgb=a.r?capRgb(a.r):null, src=capSrcRgb(a.t);
  const logo=kit?.custom?kitCapMark(kit):a.l?clubLogoMark(+String(a.l).split('~')[0]):null;
  const eyes=rgb&&portraitAgeGuide(a);
  let R=null;
  if(a.c<160&&+a.t!==CAP_REF_T){ try{ R=faceSheets({s:'p',t:CAP_REF_T,c:a.c,...(a.v?{v:a.v}:{})},b); }catch(e){ R=null; } }
  /* mark gates the crop: the reference sheet must be there, and the uploaded logo decoded (a logo that fails to decode is skipped) */
  const gate=ref=>({get ok(){ return (!ref||ref.ok)&&(!logo||logo.ok||logo.bad); }, get bad(){ return !!(ref&&ref.bad); }});
  for(const x of L){ if(x.photo)continue; const ref=a.c<160?(+a.t===CAP_REF_T?{im:x.im,cs:x.cs,cell:x.cell}:(R||[]).find(y=>y.cs===x.cs&&y.cell===x.cell&&y.im&&!y.im.bad)):null;
    if(ref){ x.photo={recap:1,rgb,logo,eyes,capKit:kit,ref:ref.im,rcs:ref.cs,rcell:ref.cell,mark:gate(ref.im===x.im?null:ref.im)}; continue; }
    if(src)x.photo={recap:1,rgb,logo,eyes,capKit:kit,src,mark:gate(null),
      panel:kit&&x.cs===128?KIT_SMALL_PANELS[a.t+':'+a.c]:null}; } }
const capCellXY=(im,cs,i)=>{ const P=im.pitch||(im.f6&&FACE6.pitch?FACE6.pitch[cs]:0), O=P?(im.off??FACE6.off):0; return [(i%10)*(P||cs)+O,Math.floor(i/10)*(P||cs)+O]; }
function capCell(im,cs,i){ const c=document.createElement('canvas'); c.width=c.height=cs; const g=c.getContext('2d'); const [x,y]=capCellXY(im,cs,i); g.drawImage(im,x,y,cs,cs,0,0,cs,cs); return {c,g,d:g.getImageData(0,0,cs,cs)}; }
/* reference mask: blue cap pixels of the reference club, logo hole filled per row, top 50% of the cell */
function capRefMask(D,n){ const m=new Float32Array(n*n), H=Math.floor(n*.5); for(let y=0;y<H;y++){ let lo=-1,hi=-1; for(let x=0;x<n;x++){ const i=(y*n+x)*4, v=Math.min(1,Math.max(0,(D[i+2]-Math.max(D[i],D[i+1])-15)/30)); m[y*n+x]=v; if(v>.5){ if(lo<0)lo=x; hi=x; } } if(hi-lo>2)for(let x=lo;x<=hi;x++)m[y*n+x]=1; } return m; }
/* self mask: flood fill from the crown over pixels near the photographed cap color, cut below the brim.
 cafe 12-13: a navy cap's chroma is close to a grey backdrop, so the fill ran into the background on some v18 photos (busan B sheet) and the
 per-row fill then covered the whole face. A fill that reaches the cell's side edges is retried with the row's backdrop rejected; if it still
 reaches them, or covers an implausible share of the cell, the cell is left as photographed (null). */
function capSelfMask(D,n,C,hue=0){ return capSelfFill(D,n,C,0,hue)||capSelfFill(D,n,C,1,hue); }
// Red and blue cloth can be much more saturated in a fold or at the bill
// than at the centre. Only admit the same hue to the existing flood fill.
function capSourceHue(r,g,b){
  if(b>r+24&&b>g+20)return 2;
  if(r>g+29&&r>b+23&&(b>=g+1||g<24&&b>g-8))return 1;
  return 0;
}
function capSelfFill(D,n,C,bgCut,hue){ const H=Math.floor(n*.55), lum=(r,g,b)=>.2126*r+.7152*g+.0722*b, Lc=lum(C[0],C[1],C[2]), cs0=Math.max(1,C[0]+C[1]+C[2]), cc=C.map(v=>v/cs0), sat=(Math.max(...C)-Math.min(...C))/Math.max(1,Math.max(...C));
  // The side strips are background probes. Extra matches in that region
  // would reject a correctly detected cap on an off-centre portrait.
  const e=Math.max(1,Math.round(n*.03));
  const ok=new Uint8Array(n*n); for(let y=0;y<H;y++){ const l=y*n*4, rr=(y*n+n-1)*4; for(let x=0;x<n;x++){ const i=(y*n+x)*4, r=D[i],g=D[i+1],b=D[i+2], L=lum(r,g,b), s=Math.max(1,r+g+b), cd=Math.abs(r/s-cc[0])+Math.abs(g/s-cc[1])+Math.abs(b/s-cc[2]);
    let k=L>=Lc*.3-6&&L<=Lc*2.1+40; if(k)k=sat>.35?cd<.22:cd<.10+.25*(1-sat)&&L<=Lc*1.7+28;
    if(!k&&hue&&x>=e&&x<n-e&&L<=Lc*2.1+58&&capSourceHue(r,g,b)===hue)k=true;
    if(k&&bgCut){ const f=x/Math.max(1,n-1); let dl=0; for(let c=0;c<3;c++)dl=Math.max(dl,Math.abs(D[i+c]-(D[l+c]+(D[rr+c]-D[l+c])*f))); k=dl>=22; }
    ok[y*n+x]=k?1:0; } }
  const seen=new Uint8Array(n*n), q=[]; for(let y=Math.floor(n*.12);y<Math.floor(n*.32);y++)for(let x=Math.floor(n*.3);x<Math.floor(n*.7);x++){ const j=y*n+x; if(ok[j]){ seen[j]=1; q.push(j); } }
  for(let h=0;h<q.length;h++){ const j=q[h], y=(j/n)|0, x=j-y*n; for(const [dy,dx] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=y+dy, b=x+dx; if(a<0||a>=H||b<0||b>=n)continue; const t=a*n+b; if(!seen[t]&&ok[t]){ seen[t]=1; q.push(t); } } }
  let side=0; for(let y=0;y<H;y++)for(let x=0;x<e;x++)side+=seen[y*n+x]+seen[y*n+n-1-x]; if(side>n*.04)return null; /* ran into the backdrop */
  const cnt=new Array(H).fill(0); for(let y=0;y<H;y++)for(let x=0;x<n;x++)cnt[y]+=seen[y*n+x]; const mx=Math.max(1,...cnt); let cut=0; for(let y=0;y<H;y++)if(cnt[y]>=.45*mx)cut=y+1;
  const m=new Float32Array(n*n); let area=0; for(let y=0;y<cut;y++){ let lo=-1,hi=-1; for(let x=0;x<n;x++)if(seen[y*n+x]){ if(lo<0)lo=x; hi=x; } if(hi-lo>2)for(let x=lo;x<=hi;x++){ m[y*n+x]=1; area++; } }
  if(!area||area>n*n*.3||mx>n*.85)return null;
  if(sat>.35)for(let y=cut;y<Math.min(H,cut+Math.floor(n*.07));y++)for(let x=0;x<n;x++)if(ok[y*n+x]&&y>0&&m[(y-1)*n+x]>0)m[y*n+x]=1; /* brim lip */
  return m; }
/* repaint: luminance transfer to the new color over the mask; pixels far from the cap's own color (crest, skin) keep theirs */
function capPaint(D,n,m,rgb,ct){ const lum=i=>.2126*D[i]+.7152*D[i+1]+.0722*D[i+2], Ls=[], ch=[[],[],[]];
  for(let j=0;j<n*n;j++)if(m[j]>.9){ const i=j*4; Ls.push(lum(i)); ch[0].push(D[i]); ch[1].push(D[i+1]); ch[2].push(D[i+2]); } if(!Ls.length)return; const med=a=>a.sort((x,y)=>x-y)[a.length>>1]; /* medians: the crest inside the filled mask must not pull the cap color */
  const base=Math.max(12,med(Ls)), sr=ch.map(med), ms=Math.max(1,sr[0]+sr[1]+sr[2]), mc=sr.map(v=>v/ms), tone=(r,g,b)=>r>g*1.045+4&&r>b*1.06+4, skin=!tone(sr[0],sr[1],sr[2]); /* a non-red cap never repaints skin-toned pixels (cafe 12-13; amPhotoSkin test, inline for the rule-test slice) */
  const gold=capGoldRamp(kitGold(rgb),base),hue=gold&&capSourceHue(...sr);
  for(let j=0;j<n*n;j++){ if(!(m[j]>0))continue; const i=j*4; if(skin&&tone(D[i],D[i+1],D[i+2]))continue; const L=lum(i), s=Math.max(1,D[i]+D[i+1]+D[i+2]), d=Math.abs(D[i]/s-mc[0])+Math.abs(D[i+1]/s-mc[1])+Math.abs(D[i+2]/s-mc[2]);
    const band=hue&&capSourceHue(D[i],D[i+1],D[i+2])===hue ? .65 : ct;
    const w=m[j]*Math.min(1,Math.max(0,(band-d)/.1))*Math.min(1,Math.max(0,(base*2.2+50-L)/30));
    if(!(w>0))continue;
    if(gold){capDyeGold(D,i,L,w,gold);continue;}
    const sh=L/base,hl=Math.min(.42,Math.max(0,(sh-1)*.36));
    for(let c=0;c<3;c++){ const dy=Math.min(255,Math.max(0,rgb[c]*Math.min(1,sh)+(255-rgb[c])*hl)); D[i+c]=D[i+c]*(1-w)+dy*w; } } }
/* A long, high-contrast line at the brim can outscore the photographed crest.
   Validate each candidate before ranking, including the final square used for
   transparent uploads. A rejected brim must not rule out a smaller real crest. */
function capCrestSize(w,h){return Math.min(Math.max(w,h)*1.1,Math.min(w,h)*1.4);}
function capCrownFits(m,n,box,top,height){
  const [x,y,w,h]=box, cx=x+w/2, cy=y+h/2, size=capCrestSize(w,h);
  const center=(cy-top)/height;
  if(center<.16||center>.57||w>h*1.85||h>w*1.55)return false;
  const left=Math.floor(cx-Math.max(w,size)/2), right=Math.ceil(cx+Math.max(w,size)/2)-1;
  const bottom=Math.ceil(cy+Math.max(h,size)/2)-1;
  if(left<0||right>=n||bottom>=top+height*.83)return false;
  // The sides of the crown and the space immediately below the replacement
  // must be fabric. Mask holes at the curved top are clipped during painting.
  for(const row of [Math.floor(cy),bottom]){
    if(m[row*n+left]<.9||m[row*n+right]<.9||m[row*n+Math.floor(cx)]<.9)return false;
  }
  return true;
}
function capGuide(im,cell){
  if(!im.capKit)return null;
  const {key,kit}=im.capKit;
  if(kit==='expansion_a')return EXP_PORTRAIT_PATCHES[key]?.[cell]?.[0];
  if(kit==='expansion_b')return EXP_PORTRAIT_CAPS_B[key]?.[cell];
  return null;
}
function capCrestBox(D,n,m,ct,guide){ const lum=i=>.2126*D[i]+.7152*D[i+1]+.0722*D[i+2], ch=[[],[],[]]; let x0=n,x1=-1,y0=n,y1=-1;
  for(let j=0;j<n*n;j++)if(m[j]>.9){ const i=j*4,x=j%n,y=(j/n)|0; ch[0].push(D[i]); ch[1].push(D[i+1]); ch[2].push(D[i+2]); if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
  if(ch[0].length<n*n*.02)return null;
  // These tiny marks are too small for general contrast detection. The
  // checked-in rectangles come from the two original garment deliveries.
  if(guide)return capCrownFits(m,n,guide,y0,y1-y0+1)?guide:null;
  const med=a=>a.sort((p,q)=>p-q)[a.length>>1], sr=ch.map(med), ms=Math.max(1,sr[0]+sr[1]+sr[2]), mc=sr.map(v=>v/ms), Lb=Math.max(12,lum2(sr));
  function lum2(c){ return .2126*c[0]+.7152*c[1]+.0722*c[2]; }
  const off=new Uint8Array(n*n), cw=x1-x0+1, chh=y1-y0+1, lx=x0+cw*.22, hx=x1-cw*.22, hy=y0+chh*.8;
  for(let j=0;j<n*n;j++){ if(!(m[j]>.9))continue; const x=j%n,y=(j/n)|0; if(x<lx||x>hx||y>hy)continue; const i=j*4, s=Math.max(1,D[i]+D[i+1]+D[i+2]), d=Math.abs(D[i]/s-mc[0])+Math.abs(D[i+1]/s-mc[1])+Math.abs(D[i+2]/s-mc[2]);
    if(d>=ct+.12||Math.abs(lum(i)-Lb)>55)off[j]=1; } /* clear contrast only: cap shading and highlights stay cap */
  // Thin light embroidery can be split into a letter, dots and fine lines.
  // Look for them together in the upper crown before ranking connected shapes.
  let ax=n,bx=-1,ay=n,by=-1,count=0;
  const light=Math.max(142,Lb+65);
  for(let y=y0;y<=y0+chh*.6;y++)for(let x=Math.ceil(lx);x<=hx;x++){
    const j=y*n+x;
    if(!off[j]||lum(j*4)<light)continue;
    ax=Math.min(ax,x);bx=Math.max(bx,x);ay=Math.min(ay,y);by=Math.max(by,y);count++;
  }
  if(count>=n*n*.00155&&bx-ax>=n*.05&&by-ay>=n*.04&&bx-ax<n*.165&&by-ay<n*.158){
    const pad=Math.max(1,Math.round(n/92)),y=Math.max(0,ay-pad);
    const box=[ax-pad,y,bx-ax+1+2*pad,by-y+1+pad];
    if(capCrownFits(m,n,box,y0,chh))return box;
  }
  const rr=Math.max(1,Math.round(n/96)), lab=new Uint8Array(n*n); let best=null; /* thin crest strokes (bolt, letters) join within rr pixels */
  for(let j=0;j<n*n;j++){ if(!off[j]||lab[j])continue; const q=[j]; lab[j]=1; let bx0=n,bx1=-1,by0=n,by1=-1;
    for(let h=0;h<q.length;h++){ const k=q[h],x=k%n,y=(k/n)|0; if(x<bx0)bx0=x; if(x>bx1)bx1=x; if(y<by0)by0=y; if(y>by1)by1=y;
      for(let dy=-rr-1;dy<=rr+1;dy++)for(let dx=-rr-1;dx<=rr+1;dx++){ const a=y+dy,b=x+dx; if(a<0||a>=n||b<0||b>=n)continue; const t=a*n+b; if(off[t]&&!lab[t]){ lab[t]=1; q.push(t); } } }
    const bw=bx1-bx0+1, bh=by1-by0+1; if(q.length<n*n*.0025||bw>cw*.6||bh>chh*.75||bw<n*.04||bh<n*.04||by1>=y1-1)continue; /* skin under the brim or a sliver is not the crest */
    const x=Math.max(0,bx0-1), y=Math.max(0,by0-1);
    const box=[x,y,Math.min(n,bx1+2)-x,Math.min(n,by1+2)-y];
    if((!best||q.length>best.n)&&capCrownFits(m,n,box,y0,chh))best={n:q.length,b:box};
  }
  return best?best.b:null;
}
function capDrawCrest(g,logo,m,n,box,frame){
  const [x,y,w,h]=box,size=frame?.size??capCrestSize(w,h);
  const left=frame?.left??x+(w-size)/2,top=frame?.top??y+(h-size)/2;
  const lo=Math.max(0,Math.floor(left)), hi=Math.min(n,Math.ceil(left+size));
  // Clip the upload to the very same mask used to remove the old mark. This
  // also protects the background with opaque square or extreme-aspect logos.
  g.save();g.beginPath();
  for(let row=Math.max(0,Math.floor(top));row<Math.min(n,Math.ceil(top+size));row++){
    let start=-1;
    for(let col=lo;col<=hi;col++){
      if(col<hi&&m[row*n+col]>.9){if(start<0)start=col;}
      else if(start>=0){g.rect(start,row,col-start,1);start=-1;}
    }
  }
  g.clip();g.imageSmoothingQuality='high';drawContain(g,logo,left,top,size,size);g.restore();
  g.canvas.crestTop=frame?.cropTop??Math.max(0,Math.floor(top-n/128));
}
// A black cap and a pair of glasses can pass the same colour test.
// End the dye above the brows, following the eye line and the curved
// bill. Guides are per photo and measured in thousandths of the raw cell.
function capProtectEyes(m,n,[lx,ly,rx,ry],saturated){
  const gap=rx-lx;
  if(gap<70)return;
  for(let x=0;x<n;x++){
    const u=((x+.5)*1000/n-lx)/gap;
    // The saturated red and blue brims can be followed farther down the
    // sides. Dark caps need more clearance over brows and black frames.
    const d=(u-.5)**2;
    const curve=Math.max(.16,saturated ? .48-.25*d : .5-.19*d);
    const bottom=(ly+(ry-ly)*u-gap*curve)*n/1000;
    for(let y=Math.max(0,Math.floor(bottom));y<n*.55;y++)m[y*n+x]*=Math.max(0,bottom-y);
  }
}
function capRecolorCanvas(im,cs,cell,photo){ const {c,g,d}=capCell(im,cs,cell); let m=null, ct=.22;
  const hue=photo.src&&(photo.panel?.patch||photo.rgb&&kitGold(photo.rgb))?capSourceHue(...photo.src):0;
  if(photo.ref){ const r=photo.ref===im&&photo.rcell===cell?d:capCell(photo.ref,photo.rcs,photo.rcell).d; m=capRefMask(r.data||r,cs); }
  else if(photo.src){
    m=capSelfMask(d.data,cs,photo.src,hue);ct=.35;
  }
  if(!m)return null; const logo=photo.logo&&photo.logo.ok?photo.logo:null, box=logo?capCrestBox(d.data,cs,m,ct,photo.panel?.patch||capGuide(im,cell)):null;
  if(photo.eyes)capProtectEyes(m,cs,photo.eyes,hue);
  if(photo.rgb)capPaint(d.data,cs,m,photo.rgb,ct); else if(!box)return null;
  if(box)expPortraitHeal(d.data,cs,box,m); /* cover the club's own crest with the cap cloth around it */
  g.putImageData(d,0,0);
  if(box){
    const frame=photo.capKit&&kitPhotoStamp(cs,box,k=>m[k]>.9,photo.panel?.width);
    capDrawCrest(g,photo.capKit?kitEmbroidery(photo.capKit,logo):logo,m,cs,box,frame);
  }
  return c; }
function face8Src(c){ return faceCut({s:'f8',c}); }
/* 비서 v19 작은 자리. undefined = 시트를 못 받음(v8 비서 사진으로 돌아감) */
function face19Src(c){ if(typeof FACE19==='undefined')return undefined; const u=faceCut({s:'f19',c}); return u==null?undefined:u; }
function secSrc(o){ const x=secIdx(o); if(!x)return undefined; if(x.k==='8')return face8Src(x.c); return face19Src(x.c); }
/* 인물: 선수 출신이면 선수 시절 사진, 비서는 v19(못 받으면 v8), 나머지는 v7·v8 배정 */
function obPhotoSrc(o){
  // Linked alumni retain the face the user remembers when they take an
  // office job, without wearing any club's playing uniform.
  if(!G||G.f6off||!['staff','gm','agent'].includes(o?.persona)||o.fid==null&&G.obFace?.[o.pid]==null)return null;
  return portraitFormerPlayer(o,o,'free',o.pid);
}
function face7Src(o){
  const alumnus=obPhotoSrc(o);if(alumnus)return alumnus;
  if(o?.persona==='coach'||o?.persona==='mgr')return portraitCoachSrc(o);
  if(o?.portraitReadOnly&&!o.previewFace&&G?.f7?.[o.persona+':'+o.pid]==null)return null;
  if(face8Role(o)==='sec'){ const u=secSrc(o); if(u!==undefined)return u; }
  let x=face7Idx(o); if(!x)return null; if(x.k==='8'&&(o.persona==='gm'||String(o.pid??'').startsWith('p8:')))x={...x,c:gmAgeC(x.c,o.age)};
  return faceCut(x.k==='8'?{s:'f8',c:x.c}:x.k==='c'?{s:'f7c',t:x.team,c:x.c}:{s:'f7v',c:x.c},false,o.age); }
Object.assign(A,{ f6Tog(){ G.f6off=!G.f6off; try{ FACEC.clear(); }catch(e){} save(); render(); } });
/* 카페 버그 제보용 게임 정보(이름·저장 내용은 넣지 않는다) */
/* 버전 숫자(0.9)만으로는 어느 배포인지 몰랐다: 사이트 빌드가 문서에 넣는 빌드 ID·커밋을 같이 싣는다(검수 11-17 #19) */
function fbBuildText(){ let b='',c=''; try{ b=document.querySelector('meta[name="fronttime-build"]')?.content||''; c=document.querySelector('meta[name="fronttime-commit"]')?.content||''; }catch(e){} return b?`빌드 ${b}${c?` · 커밋 ${c.slice(0,7)}`:''}`:'빌드 정보 없음(단독 파일)'; }
function fbInfoText(){ let d=''; try{ if(G)d=`${G.year}년 ${dmd(G.day)} · ${period()} · ${tname(G.user)}`; }catch(e){} return `[게임 정보] 버전 ${GAME_VER} · ${fbBuildText()} · ${d||'게임 시작 전'} · 화면 ${UI.tab||''}${UI.tab&&UI.sub&&UI.sub[UI.tab]?'/'+UI.sub[UI.tab]:''} · ${innerWidth<=1000?'휴대폰':'PC'} ${innerWidth}x${innerHeight} · ${(navigator.userAgent.match(/(Edg|Chrome|Firefox|Safari)\/[\d.]+/)||[''])[0]}${/iPhone|iPad/.test(navigator.userAgent)?' · iOS':/Android/.test(navigator.userAgent)?' · Android':''}${(()=>{ const f=globalThis.__fo3d; const x=f&&f.fail; /* 3D를 못 띄운 마지막 이유·단계(사용자 11-17) */ return f||globalThis.__fo3dGpu?` · 3D ${f?`${f.t||'-'} ${f.p!=null?Math.round(f.p*100)+'%':''} (${f.at}초)`:'-'}${x?` · 3D 실패 ${x.kind}/${x.stage||'-'}${x.status?' '+x.status:''}${x.mb?' '+x.mb:''}${x.msg?' '+String(x.msg).slice(0,80):''} (${x.at}초)${f.tries?` · 다시 시도 ${f.tries}번`:''}`:''} ${f?.q?` · 화질 ${f.q}`:''} · GPU ${globalThis.__fo3dGpu||'-'}`:''; })()}`; }
Object.assign(A,{ fbInfo(){ const t=fbInfoText(); const ok=()=>{ try{ toast('게임 정보를 복사했습니다. 카페 글에 붙여 넣어 주세요.'); }catch(e){} UI.fbOk=1; try{ render(); }catch(e){} }; /* 복사 뒤 설정 카드에 '카페에 붙여 넣기' 버튼을 띄운다 */ try{ navigator.clipboard.writeText(t).then(ok,()=>{ prompt('아래 내용을 복사해 카페 글에 붙여 넣어 주세요.',t); }); }catch(e){ prompt('아래 내용을 복사해 카페 글에 붙여 넣어 주세요.',t); } } });
/* 마우스로 끌 때 글자가 선택되거나 사진이 끌려 나오지 않게(사용자 11-05, 전체화면 포함). 입력칸은 그대로 */
try{ document.addEventListener('dragstart',e=>{ const t=e.target; if(t&&(t.tagName==='IMG'||t.tagName==='A'||(t.closest&&t.closest('img,a'))))e.preventDefault(); },true); }catch(e){}
/* 단장 소개: 성별·나이에 맞는 단장 사진 6장(가까운 나이 12명 중 무작위). '다른 사진 6명'은 방금 본 사진을 빼고 다시 */
/* 단장 소개 후보는 v9·v10 단장 사진만(옛 v7 중년 사진·외국인 얼굴 제외, 사용자 요청 11-09) */
const GP_SKIP=[123,124,133,137,140,152,144,145,148,179,208,212,218];
function gp7Seeds(g,re){ if(typeof FACE7==='undefined')return []; const f=!!g.female, prev=UI.gp7&&UI.gp7.f===f?UI.gp7.L:[];
  if(!re&&UI.gp7&&UI.gp7.f===f&&UI.gp7.a===g.age)return UI.gp7.L;
  let P=F8L('gm',f).filter(x=>!GP_SKIP.includes(x.c)).map(x=>({a:x.a,k:'p8:'+x.c})).sort((a,b)=>Math.abs(a.a-g.age)-Math.abs(b.a-g.age)); /* v7 단장 + v9·v10 젊은 단장 */ if(re&&P.length>6){ const q=P.filter(x=>!prev.includes(x.k)); if(q.length>=6)P=q; }
  const W=withRng(gpPreviewSeed(),()=>shuffle(P.slice(0,18).map(x=>x.k)).slice(0,12)); /* 그림 얼굴을 없앤 대신 사진 후보 12장 */ UI.gp7={f,a:g.age,L:W}; return W; }
Object.assign(A,{ gpFace7(){ gp7Seeds(gpSync(),true); render(); } });
/* ===== v14 장면 사진(응원 무대·팬 행사·스카우트 출장, 1280x720 WebP 22장) =====
 - 장면은 HTML에 넣지 않는다(용량). 사이트는 tools/build-site.cjs가 assets/v14/를 함께 올리고, 저장소에서 연 index.html도 옆 폴더에서 읽는다
 - 처음 한 장을 시험으로 받아 보고 되면 그린다. 못 받으면(아티팩트·파일 하나만 받은 경우) 그림 자리를 아예 만들지 않는다 */
const SCENE_N={cheer_basic:3,cheer_expanded:3,cheer_large:3,scout_weekend:3,scout_tournament:2,scout_dugout:2,scout_winter:2};
const scenePath=id=>'assets/v14/'+(id.startsWith('event_')?'cheer/events/':id.startsWith('cheer_')?'cheer/stage/':'scout/scenes/')+id+'.webp';
let SCENE_OK=null; /* null 아직 · 'wait' 시험 중 · true 됨 · false 안 됨 */
function sceneProbe(){ if(SCENE_OK!==null||typeof Image==='undefined')return; SCENE_OK='wait'; const im=new Image(); im.onload=()=>{ SCENE_OK=true; try{ render(); }catch(e){} }; im.onerror=()=>{ SCENE_OK=false; }; im.src=scenePath('event_first_pitch'); }
const sceneOf=(g,seed)=>SCENE_N[g]?g+'_'+(1+shash(seed)%SCENE_N[g]):g; /* shash: 44b_cheer_squad.js */
function sceneImg(id,alt,cls){ if(!decorPhotosOn())return ''; sceneProbe(); if(SCENE_OK!==true)return ''; return `<img class="scene-im ${cls||''}" src="${scenePath(id)}" width="1280" height="720" alt="${esc(alt||'')}" loading="lazy" decoding="async">`; }
/* 스카우트 소식: 내용에 맞는 출장 장면(드래프트 회의·겨울 전훈·전국대회·더그아웃 면담·주말리그) */
function mailScene(m){ if(!/스카우트/.test(m.from||''))return ''; const t=(m.subj||'')+' '+(m.body||'').slice(0,120), mo=dobj(m.day).m;
  const g=/드래프트|지명 회의|지명 순위/.test(t)?'scout_draft_meeting':/감독|면담|귀띔/.test(t)?'scout_dugout':mo===12||mo<=2?'scout_winter':/대회|봉황|청룡|황금사자|대통령배|협회장기/.test(t)?'scout_tournament':'scout_weekend';
  return sceneImg(sceneOf(g,m.id),'스카우트 출장','ibm-scene'); }

/* 운영·육성 실사 장면: 같은 경로를 사이트 패키지에 포함한다. 단일 HTML에 폴더가 없으면 사진만 생략한다. */
const OPS_ART={"ovs_abl_game":{"title":"호주리그 실전 파견","v":{"480":"f2bb83fc1f9c","960":"0b76f5d573dc"}},"ovs_us_lab":{"title":"미국 피칭·타격 랩","v":{"480":"c9a98fa9ce3e","960":"04e2e427487c"}},"ovs_jpl_mechanics":{"title":"일본 대학·연구소 메커니즘","v":{"480":"e8a25d415f68","960":"885e611aaba6"}},"ovs_cnd_performance":{"title":"미국 컨디셔닝 센터","v":{"480":"6c675551ec92","960":"5f0b4cf8330e"}},"ovs_kac_academy":{"title":"국내 피칭·타격 아카데미","v":{"480":"c716a423f8fe","960":"c705d3f20517"}},"med_screening":{"title":"상태 평가·부하 점검","v":{"480":"70973390416b","960":"e393c6cc7738"}},"med_rehab":{"title":"재활·회복 훈련","v":{"480":"be535b329237","960":"c46aac7f473a"}},"med_return_bullpen":{"title":"복귀 전 실전 점검","v":{"480":"96ce02d839ed","960":"b5707ed8d6b8"}}};
const OPS_OVS_ART={abl:'ovs_abl_game',us:'ovs_us_lab',jpl:'ovs_jpl_mechanics',cnd:'ovs_cnd_performance',kac:'ovs_kac_academy'};
function opsPhoto(id,cls,small){ if(!decorPhotosOn())return ''; const a=OPS_ART[id]; if(!a)return ''; const n=small?480:960, path=w=>`assets/design-review/2026-11-10/photos/${w}/${id}.webp?v=${a.v[w]}`;
  return `<img class="ops-photo ${cls||''}" src="${path(n)}" ${small?'':`srcset="${path(480)} 480w, ${path(960)} 960w" sizes="(max-width:699px) calc(100vw - 50px), (max-width:1099px) 45vw, 38vw"`} width="${n}" height="${n*9/16}" alt="${esc(a.title)} 설명용 사진" loading="${small?'eager':'lazy'}" decoding="async" onerror="this.hidden=true">`; }
