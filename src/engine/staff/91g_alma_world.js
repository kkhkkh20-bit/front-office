/* ===== Living world stage 2 (owner 12-14 "출신학교 채워야지"): alma-mater data, second careers, alumni-coach ties =====
   1. Home school (schHomeFill): every domestic pro/retired player without p.school gets the school the profile already showed
      (12_scout_area homeSchool: area hash + school hash), marked p.schH. Initial OB legends get a hashed area (their club's
      home area 60%, else weighted) and school, marked schH/areaH. Run after world build (newGame0), on load/save (migrateDraft)
      and each winter. Idempotent, hash-only (no main R()). The new-game world differs from main only in these school fields;
      first-world HS seeding (schNewCoach0 seed) ignores hashed fields, so the seeded coaches stay as before.
   2. Fired managers (G.exMgr, 45-62) not hired for 2 winters: hashed 45% enter the coach pool (src 'm', stint kind 'm') and can
      take an HS head job by the shared pool rule (alma first, cpCands); else 35% take a club or league advisor post (history only).
      Coaches leaving the game at 64+ become a school's part-time advisor at 40% (alma, else a school near their last club;
      history only, no ability effect). S.adv keeps the last 4.
   3. Alumni-coach floor: a club whose manager or coach is an alum of a school keeps its relation with that school at
      '안면 있음' (ALMA_FLOOR) or more. Checked on the 1st of each month with the AI school-tie pass, same rule for every club.
   Nothing runs in world build or HS replay (cpOn). */
const ALMA_FLOOR=40, ALMA_XM_AGE=[45,62], ALMA_XM_WAIT=2, ALMA_XM_HS=.45, ALMA_XM_ADV=.35, ALMA_ADV_P=.4, ALMA_ADV_N=4, ALMA_ADV_SHOW=4;
const almaU=(...a)=>(rngHash('alma',...a.map(String))>>>0)/4294967296;
function almaArea(key,hint){ if(hint&&areaDef(hint)&&almaU('ah',key)<.6)return hint;
  const tot=AREA.reduce((s,a)=>s+a.w,0); let x=almaU('aw',key)*tot; for(const a of AREA){ x-=a.w; if(x<=0)return a.k; } return AREA[AREA.length-1].k; }
function almaSchoolIn(k,key){ const a=areaDef(k); return a&&a.hs.length?a.hs[Math.floor(almaU('as',key)*a.hs.length)]:null; }
const almaNeed=p=>!!p&&!p.foreign&&!p.school&&!p.prospect&&!p.am&&!p.amSim&&!p.amDep&&!p.fdPool&&p.id!=null;
/* 1. fill. Returns the number of fields written (0 on a second run) */
function schHomeFill(){ if(!G||!G.players||typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)return 0; let n=0; const K=G.schDonK||null; /* contracts and retirements from before the fill already happened: no backlog of alumni gifts (91b schDonScan) */
  for(const p of Object.values(G.players)){ if(!almaNeed(p))continue; const s=homeSchool(p); if(!s)continue; p.school=s; p.schH=1; n++; if(K&&p.faC&&p.lastFA!=null)K['fa'+p.id+':'+p.lastFA]=1; }
  for(const o of G.ob||[]){ if(!o||o.school)continue; const p=o.fid!=null?G.players[o.fid]:null;
    if(p&&p.school&&(!p.college||p.schH)){ o.school=p.school; o.schH=1; if(K)K['ob'+o.id]=1; if(!o.area){ o.area=areaOf(p); o.areaH=1; } n++; continue; }
    if(p&&p.school)continue; /* college graduate: his recorded school is a university, keep as main */
    if(K)K['ob'+o.id]=1; const key=String(o.fid??o.id); if(!o.area){ o.area=almaArea(key,teamArea(o.team)); o.areaH=1; } const s=almaSchoolIn(o.area,key); if(s){ o.school=s; o.schH=1; n++; } }
  return n; }
/* hashed home for a person who is not a player (manager, generated coach) */
function almaHome(key,tid){ const a=almaArea(key,tid!=null?teamArea(tid):null); return {a,s:almaSchoolIn(a,key)}; }
/* 2a. fired managers */
function almaExMgrYear(){ if(!cpOn()||!Array.isArray(G.exMgr))return {hs:0,adv:0}; const P=cpList(), out={hs:0,adv:0};
  const busy=new Set([...(G.mmarket||[]),...Object.values(G.mgr||{})].filter(Boolean).map(m=>m.id));
  for(const m of [...G.exMgr]){ if(!m||m.ob||m.interim||busy.has(m.id))continue; const a=m.age||0;
    if(a<ALMA_XM_AGE[0]||a>ALMA_XM_AGE[1]||m.exY==null||G.year-m.exY<ALMA_XM_WAIT)continue;
    const id='xm'+m.id; if(P.some(x=>x.id===id))continue; const u=almaU('xm',m.id,G.year);
    if(u<ALMA_XM_HS){ const H=almaHome('m'+m.id,m.exT); const y0=Math.min(m.cs??m.exY,m.exY);
      P.push({id,nm:m.name,a,sk:Math.round(clamp(40+(m.tac||50)*.3,40,72)),dv:Math.round(clamp(36+(m.youth||50)*.35,36,72)),r:null,y:G.year,ch:[[y0,m.exY,'m',m.exT,null]],src:'m',s:H.s,ar:H.a});
      G.exMgr.splice(G.exMgr.indexOf(m),1); out.hs++; }
    else if(!m.adv&&u<ALMA_XM_HS+ALMA_XM_ADV){ const t=almaU('xmt',m.id)<.5&&team(m.exT)?`${tshort(m.exT)} 구단 자문`:'리그 경기운영 자문';
      m.adv={y:G.year,t}; m.career=(m.career?m.career+' · ':'')+`${t}(${G.year})`; out.adv++; } }
  cpTrim(); return out; }
/* 2b. coach leaving the game at 64+: part-time school advisor (history only) */
function almaAdvisor(c){ if(!cpOn()||!c||c.ob||c.hs||!c.name||(c.age||0)<CP_AGE)return false;
  if(!(c.from!=null||c.ch||c.cp||c.cs!=null))return false; const id=String(c.cp||c.id); if(almaU('adv',id)>=ALMA_ADV_P)return false;
  const n=hwAlma(c)||almaHome('c'+id,c.from).s, S=n&&G.schools?G.schools[n]:null; if(!S)return false;
  const L=Array.isArray(S.adv)?S.adv:(S.adv=[]); if(L.some(x=>x.id===id))return false;
  L.unshift({id,nm:c.name,y:G.year,t:c.from??null,r:c.role||null,al:hwAlma(c)===n?1:0}); if(L.length>ALMA_ADV_N)L.length=ALMA_ADV_N;
  if(c.ch||c.cp)c.ch=cpChAdd(c.ch,[G.year,G.year,'v',S.n,null]); return true; }
/* 3. alumni-coach floor */
function almaClubAlums(tid){ const out=new Set(); const m=G.mgr&&G.mgr[tid]; const a=hwAlma(m); if(a)out.add(a);
  for(const c of Object.values((G.coach&&G.coach[tid])||{})){ const s=hwAlma(c); if(s)out.add(s); } return out; }
function almaFloorAll(){ if(!cpOn()||!G.schools)return 0; let n=0;
  for(const t of G.teams||[]){ if(t.indie)continue; for(const s of almaClubAlums(t.id)){ const S=G.schools[s]; if(!S)continue;
    if(schRelPeek(S,t.id)<ALMA_FLOOR){ S.rel[t.id]=ALMA_FLOOR; n++; } } }
  return n; }
/* screen/tooltip: does this club have an alumni coach at school n */
const almaTie=(n,tid)=>!!n&&tid!=null&&almaClubAlums(tid).has(n);
/* winter hook (cpYear) */
function almaYear(){ if(!cpOn())return null; const r=almaExMgrYear(); schHomeFill(); return r; }
