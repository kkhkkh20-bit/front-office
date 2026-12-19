/* ===== 12-19 unified ids, stage c1 (cafe 1168, docs/claude/UNIFIED-ID-PLAN.md section 2) =====
   One notation for every person and club: 'P<n>' and 'C<n>' (plus fixed 'L<n>' league and 'T<n>' competition tables).
   Stored ids never change (p.id, tid, 'MLB:3', staff id strings, G.rels / G.plog keys). This file only adds
     - uidOf(kind, old id)  old id or object -> 'P123' / 'C1003' / 'L10' / 'T2' (pure read, null when unknown),
     - personOf(x)          one person wherever he is stored now (active, abroad, retired, OB, coach, manager, staff, overseas league),
     - clubOf(x, y)         domestic, overseas, school and college clubs in one shape (departments through 96_club_common clubDepts),
     - the registry G.uid   numbers for what had none: people without a player career (20,000,000~) and schools (5000~ / 7000~).
   Person number: a player career keeps the player id (player 123 -> OB ob45 (fid 123) -> coach cob45 -> manager: all P123, the same
     person key 84_person_network already uses). Everyone else is registered under his person key ('staff:c812…', 'ob:ob1', 'agent:3').
   Club number: domestic tid; MLB 1000+i, Triple-A 1100+i, Double-A 1200+i, NPB 1300+i, CPBL 1400+i, LMB 1500+i (i = OVL_C index);
     high schools 5000~ and colleges 7000~ by name (registry); national team 9000; 20000~ is kept for clubs from roster files (stage d).
   uidSync() registers new people and schools in sorted key order: no RNG, no G.nextId, idempotent. It runs after a new game, on load
     (migrateDraft) and once a day, so the result is the same however often it runs. Nothing else is written; readers never write.
   Derived people that are not stored (overseas staff made from hashes, 96_club_common) get no number until a contract stores them.
   Number bands: main player ids (G.nextId) skip the band ovsNid owns (uidMainId), and ovsNid no longer reuses a retired id. */
const UID_V=1, UID_P0=20000000, /* UID_OLD0 20000~: former clubs from roster files (stage d, 22w) */ UID_HS0=5000, UID_UNI0=7000, UID_NT=9000, UID_OLD0=20000;
const UID_LG_BASE={MLB:1000,AAA:1100,AA:1200,NPB:1300,CPBL:1400,LMB:1500};
/* league labels as stored today (season lines h.lvl / h.lg, 96_club_common ids, overseas keys) -> league number */
const UID_L={'kr':1,'KBO':1,'1군':1,'퓨처스':2,'2군':2,'3군':3,'MLB':10,'AAA':11,'트리플A':11,'AA':12,'더블A':12,'NPB':20,'NPB 1군':20,'NPB 2군':21,'JF':21,
  'CPBL':30,'LMB':40,'멕시코리그':40,'hs':50,'고교':50,'대학':51,'독립리그':60};
/* competitions: regular season, postseason, All-Star, cup, the five school tournaments (AM_TOURS t0~t4), college (ct), national team events (NT_EV) */
const UID_T={reg:1,post:2,allstar:3,cup:4,t0:10,t1:11,t2:12,t3:13,t4:14,ct:15,wbc:20,oly:21,ag:22,p12:23};
/* Main player ids (G.nextId growing one by one) may not walk into 800001~ where ovsNid numbers overseas-made people: they continue at 1000000.
   Only that band is guarded. The ladder (900001~, its own world), early foreign offers (7000000~, 73b), school-program players (9000000~, 13b)
   and roster imports set G.nextId inside their own band on purpose and call newPlayer, so those values must pass unchanged.
   3000001~ (overseas rosters) is two million ids further and is left alone; 20000000~ is this registry. */
const UID_MAIN_HOLE=[800001,900000,1000000];
function uidMainId(n){ return n>=UID_MAIN_HOLE[0]&&n<=UID_MAIN_HOLE[1]?UID_MAIN_HOLE[2]:n; }

const uidRegOk=U=>!!U&&typeof U==='object'&&U.v===UID_V&&U.p&&typeof U.p==='object'&&U.c&&typeof U.c==='object';
function uidReg(){ const U=G.uid; if(uidRegOk(U))return U;
  return G.uid={v:UID_V,p:(U&&U.p&&typeof U.p==='object'&&!Array.isArray(U.p))?U.p:{},pn:Math.max(UID_P0,+(U&&U.pn)||0),c:(U&&U.c&&typeof U.c==='object'&&!Array.isArray(U.c))?U.c:{},hn:Math.max(UID_HS0,+(U&&U.hn)||0),un:Math.max(UID_UNI0,+(U&&U.un)||0)}; }

/* Person key: a number (player career) or the registry key string. kind as in personNetworkKey, plus 'agent' (agents have small numeric ids
   of their own) and 'ovr' (overseas league rows {i}). Strings: 'P123', 'pl:123', ledger keys 'mgr:g1' / 'gm:m1', or a raw staff id. */
function uidPersonKey(s,kind){
  if(s==null||s==='')return null;
  if(typeof s==='number')return Number.isInteger(s)&&s>=0?s:null;
  if(typeof s==='string'){
    let m=/^(?:P|pl:)?(\d+)$/.exec(s); if(m)return +m[1];
    if(/^(staff|ob|agent|me|lore|rs|pre):/.test(s)||s==='me')return s;
    m=/^(?:mgr|gm):(.+)$/.exec(s); if(m)return 'staff:'+m[1];
    if(/^ob\d+$/.test(s)){ const ob=(G.ob||[]).find(o=>o.id===s); return ob&&typeof ob.fid==='number'?ob.fid:'ob:'+s; }
    return 'staff:'+s;
  }
  if(typeof s!=='object')return null;
  if(kind==='agent')return s.id!=null?'agent:'+s.id:null;
  if(kind==='ovr'||(s.id==null&&Number.isInteger(s.i)))return Number.isInteger(s.i)?s.i:null;
  if(s.id==null)return null;
  const k=personNetworkKey(s,kind); if(!k)return null;
  const m=/^pl:(\d+)$/.exec(k); return m?+m[1]:k;
}
/* Every stored person who is not (only) a player row: [object, kind, where]. Explicit stores, in a fixed order. */
function uidStoredPeople(){
  const out=[], add=(s,kind,w)=>{ if(s&&typeof s==='object'&&!Array.isArray(s)&&s.id!=null)out.push([s,kind,w||{}]); }, each=(L,kind,w)=>{ if(Array.isArray(L))for(const s of L)add(s,kind,w); };
  for(const t of G.teams||[]){ const tid=t.id, mine=tid===G.user;
    const m=G.mgr&&G.mgr[tid]; add(m,'mgr',{tid}); each(m&&m.clan,'coach',{tid,clan:true});
    const C=G.coach&&G.coach[tid]; if(C&&typeof C==='object')for(const r in C)add(C[r],'coach',{tid,seat:r});
    each(mine?null:G.orgT?.[tid]?.coachX,'coach',{tid,extra:true});
    const S=G.lgStaff&&G.lgStaff[tid]; if(S){ each(S.sc,'scout',{tid}); each(S.an,'analyst',{tid}); }
    const M=G.medSt?.t?.[tid]; if(M&&typeof M==='object')for(const r in M)add(M[r],'med',{tid,seat:r});
    const B=G.boss&&G.boss[tid]; if(B){ add(B.own,'owner',{tid}); add(B.ceo,'ceo',{tid}); }
    add(t.gm,'gm',{tid});
    const F=G.frt&&G.frt.t&&G.frt.t[tid]; if(F&&typeof F==='object')for(const d in F){ const x=F[d]; if(x&&typeof x==='object'){ add(x.h,'front',{tid,seat:d+':h'}); add(x.s,'front',{tid,seat:d+':s'}); } } /* stage e: front-office department staff (95_front_office) */
  }
  each(G.coachX,'coach',{tid:G.user,extra:true}); each(G.scouts,'scout',{tid:G.user}); each(G.analysts,'analyst',{tid:G.user});
  each(G.mmarket,'mgr',{market:true}); each(G.cmarket,'coach',{market:true}); each(G.scoutMarket,'scout',{market:true}); each(G.amarket,'analyst',{market:true}); each(G.medSt?.mkt,'med',{market:true}); each(G.frt?.mkt,'front',{market:true});
  each(G.ob,'ob',{}); each(G.reporters,'reporter',{}); each(G.agents,'agent',{});
  for(const n in G.schools||{})add(G.schools[n]&&G.schools[n].coach,'school',{school:n});
  for(const n in G.col?.P||{})add(G.col.P[n]&&G.col.P[n].coach,'college',{school:n});
  const O=G.ovgm&&G.ovgm.clubs; if(O&&typeof O==='object')for(const lg in O)if(Array.isArray(O[lg]))O[lg].forEach((c,i)=>{ const D=c&&c.dept; if(D&&typeof D==='object')for(const k in D)add(D[k],'ovsStaff',{lg,c:i,seat:k}); });
  return out;
}
/* Register what has no number yet. New keys are numbered in sorted order, so the result does not depend on store order. Returns how many were added. */
function uidSync(){
  if(typeof G==='undefined'||!G||!Array.isArray(G.teams))return 0;
  const U=uidReg(); let n=0;
  const keys=new Set(); for(const [s,kind] of uidStoredPeople()){ const k=uidPersonKey(s,kind); if(typeof k==='string'&&!Object.hasOwn(U.p,k))keys.add(k); }
  for(const k of [...keys].sort()){ U.p[k]=U.pn++; n++; }
  const hs=Object.keys(G.schools||{}).filter(k=>!Object.hasOwn(U.c,'hs:'+k)).sort(); for(const k of hs){ U.c['hs:'+k]=U.hn++; n++; }
  const un=Object.keys(G.col?.P||{}).filter(k=>!Object.hasOwn(U.c,'uni:'+k)).sort(); for(const k of un){ U.c['uni:'+k]=U.un++; n++; }
  /* stage d (22w_roster_past): pre-start people and former clubs of the roster file, by file number */
  const Z=typeof rsPast==='function'?rsPast(G):null;
  if(Z){ for(const k of Z.people.map(p=>'pre:'+p.no).filter(k=>!Object.hasOwn(U.p,k)).sort()){ U.p[k]=U.pn++; n++; }
    for(const k of Z.clubs.map(c=>'old:'+c.no).filter(k=>!Object.hasOwn(U.c,k)).sort()){ U.c[k]=U.on=Math.max(UID_OLD0,+U.on||0); U.on++; n++; } }
  /* stage e (96v_uid_tables): history people of the clubs, then cities, nations and stadiums */
  try{ if(typeof clubLoreFor==='function'){ const ks=new Set(); for(const t of G.teams||[]){ const D=clubLoreFor(t.id); for(const p of (D&&D.legends)||[])if(p&&typeof p.id==='string'&&p.id.startsWith('lore:')&&!Object.hasOwn(U.p,p.id))ks.add(p.id); } for(const k of [...ks].sort()){ U.p[k]=U.pn++; n++; } } }catch(e){}
  n+=uidSyncTables(U);
  return n;
}
function uidPersonN(x,kind){ const k=uidPersonKey(x,kind); if(k==null)return null; if(typeof k==='number')return k; const P=G.uid&&G.uid.p; return P&&Object.hasOwn(P,k)?P[k]:null; }
/* Club number. x: tid, 'C12', 'MLB:3', {lg,c}, a team object, or a school / college name (lg 'hs' / 'uni' picks one when both exist). */
function uidClubN(x,lg){
  if(x==null||x==='')return null;
  if(typeof x==='object'){ if(x.lg!=null&&x.c!=null)return uidClubN(x.c,x.lg); if(Number.isInteger(x.id)&&Array.isArray(G.teams)&&G.teams[x.id]===x)return x.id; return null; }
  if(lg&&Object.hasOwn(UID_LG_BASE,lg)){ const i=+x; return Number.isInteger(i)&&i>=0&&i<100?UID_LG_BASE[lg]+i:null; }
  const C=(G.uid&&G.uid.c)||{};
  if(lg==='hs'||lg==='uni')return Object.hasOwn(C,lg+':'+x)?C[lg+':'+x]:null;
  if(lg==='nt')return UID_NT;
  if(typeof x==='number')return Number.isInteger(x)&&x>=0?x:null;
  let m=/^C?(\d+)$/.exec(x); if(m)return +m[1];
  m=/^([A-Za-z]+):(\d+)$/.exec(x); if(m&&Object.hasOwn(UID_LG_BASE,m[1]))return UID_LG_BASE[m[1]]+(+m[2]);
  if(Object.hasOwn(C,'hs:'+x))return C['hs:'+x];
  if(Object.hasOwn(C,'uni:'+x))return C['uni:'+x];
  if(typeof x==='string'&&Object.hasOwn(C,x))return C[x]; /* a full registry key such as 'old:7' */
  return null;
}
/* uidOf('P', player | id | staff object | person key [, kind]) · uidOf('C', tid | 'MLB:3' | {lg,c} | school name [, lg]) · uidOf('L', label) · uidOf('T', key) */
function uidOf(kind,x,hint){
  if(kind==='P'){ const n=uidPersonN(x,hint); return n==null?null:'P'+n; }
  if(kind==='C'){ const n=uidClubN(x,hint); return n==null?null:'C'+n; }
  if(kind==='L')return x!=null&&Object.hasOwn(UID_L,x)?'L'+UID_L[x]:null;
  if(kind==='T')return x!=null&&Object.hasOwn(UID_T,x)?'T'+UID_T[x]:null;
  if(kind==='N'){ const c=uidNatCode(x); return c?'N'+c:null; } /* stage e (96v) */
  if(kind==='Y'){ const n=uidCityN(x); return n==null?null:'Y'+n; }
  if(kind==='S'){ const n=uidStadN(x,hint); return n==null?null:'S'+n; }
  return null;
}
/* number -> stored people. Build once and pass to personOf when resolving many people. */
function uidPeopleIndex(){
  const M=new Map(), put=(n,row)=>{ if(n==null)return; const L=M.get(n); if(L)L.push(row); else M.set(n,[row]); };
  for(const [s,kind,w] of uidStoredPeople())put(uidPersonN(s,kind),{kind,ref:s,name:s.name||null,...w});
  for(const a of G.abroad||[])if(a&&Number.isInteger(a.id))put(a.id,{kind:'abroad',ref:a,name:a.name||null,lg:a.lg});
  return M;
}
const UID_ROLE_ORDER=['pre','lore','player','abroad','mgr','coach','gm','scout','analyst','med','owner','ceo','front','ovsStaff','school','college','reporter','agent','ob','ovr','retired'];
/* One person. x as in uidOf('P'). Returns null when nothing stored carries that number.
   {uid,n,name,kind (where he is now),ref,roles:[{kind,ref,name,tid?,seat?,market?,lg?,c?,school?}]}; roles are ordered current job first. */
function personOf(x,kind,index){
  const n=uidPersonN(x,kind); if(n==null)return null;
  const roles=[];
  if(n<UID_P0){
    const p=G.players&&G.players[n]; if(p)roles.push({kind:'player',ref:p,name:p.name,tid:p.team??null});
    const a=G.arch&&G.arch[n]; if(a)roles.push({kind:'retired',ref:a,name:a.name||null});
    const o=!p&&!a&&typeof ovrGet==='function'?ovrGet(n):null; if(o)roles.push({kind:'ovr',ref:o,name:o.n||null,lg:o.lg,c:o.c});
  }
  const L=(index||uidPeopleIndex()).get(n); if(L)for(const r of L)roles.push(r);
  if(n>=UID_P0&&!roles.length&&typeof rsPast==='function'){ const P=(G.uid&&G.uid.p)||{}, key=typeof x==='string'&&x.startsWith('pre:')?x:Object.keys(P).find(k=>P[k]===n&&k.startsWith('pre:')), pp=key?rsPastPerson(key.slice(4)):null; if(pp)roles.push({kind:'pre',ref:pp,name:pp.name,lv:rsPastLv(pp)}); }
  if(n>=UID_P0&&!roles.length&&typeof clubLorePerson==='function'){ const P=(G.uid&&G.uid.p)||{}, key=typeof x==='string'&&x.startsWith('lore:')?x:Object.keys(P).find(k=>P[k]===n&&k.startsWith('lore:')), lp=key?clubLorePerson(key):null; if(lp)roles.push({kind:'lore',ref:lp,name:lp.name,tid:lp.tid??null}); } /* stage e: a club's history person */ /* stage d: retired before the start (roster file) */
  if(!roles.length)return null;
  roles.sort((a,b)=>UID_ROLE_ORDER.indexOf(a.kind)-UID_ROLE_ORDER.indexOf(b.kind)||(a.market?1:0)-(b.market?1:0));
  const top=roles[0];
  return {uid:'P'+n,n,name:top.name||(roles.find(r=>r.name)||{}).name||null,kind:top.kind,ref:top.ref,roles};
}
/* One club in a common shape. x as in uidOf('C'); y = season for names that changed (domestic tshort(id,y)).
   {uid,n,kind:'kr'|'ovs'|'hs'|'uni'|'nt',lg,id,key,name,short,ref,depts()} — depts() is clubDepts(lg,id,y) or null where that league has none.
   Domestic clubs also carry era(y) and eras() (stage c2). */
function clubOf(x,lg,y){
  const n=uidClubN(x,lg); if(n==null)return null;
  const base={uid:'C'+n,n};
  if(n<1000){ const t=G.teams&&G.teams[n]; if(!t)return null;
    return {...base,kind:'kr',lg:'kr',id:n,key:String(n),name:tfull(t),short:tshort(n,y),ref:t,depts:()=>clubDepts('kr',n,y),era:yy=>clubEraAt(n,yy??y),eras:()=>clubEras(n)}; } /* c2 (87u_club_eras): the club in a season, and its periods */
  if(n<UID_HS0){ const k=Object.keys(UID_LG_BASE).find(g=>n>=UID_LG_BASE[g]&&n<UID_LG_BASE[g]+100), i=k?n-UID_LG_BASE[k]:-1, src=k==='AA'?'MLB':k; /* Double-A shares the organization index of MLB */
    const row=k&&typeof OVL_C!=='undefined'&&OVL_C[src]?OVL_C[src][i]:null; if(!row)return null;
    const nm=k==='AA'?row[0]+' '+row[1]+' 더블A':ovlNm(k,i);
    return {...base,kind:'ovs',lg:k,id:i,key:k+':'+i,name:nm,short:nm,ref:row,depts:()=>(typeof clubParLeague==='function'&&clubParLeague(k)?clubDepts(k,i,y):null)}; }
  if(n===UID_NT)return {...base,kind:'nt',lg:'nt',id:0,key:'nt',name:'국가대표',short:'대표팀',ref:null,depts:()=>null};
  const C=(G.uid&&G.uid.c)||{}, key=Object.keys(C).find(k=>C[k]===n); if(!key)return null;
  if(key.startsWith('old:')){ const oc=typeof rsPastClub==='function'?rsPastClub(key.slice(4)):null; if(!oc)return null; /* stage d: a former club from the roster file, read-only */
    return {...base,kind:'old',lg:'kr',id:oc.no,key,name:oc.name,short:oc.name,ref:oc,depts:()=>null}; }
  const hs=key.startsWith('hs:'), name=key.slice(hs?3:4), ref=hs?G.schools&&G.schools[name]:G.col&&G.col.P&&G.col.P[name]; if(!ref)return null;
  const nm=hs&&typeof schNm==='function'?schNm(name):name;
  return {...base,kind:hs?'hs':'uni',lg:hs?'hs':'uni',id:name,key,name:nm,short:nm,ref,depts:()=>(hs?clubDepts('hs',name,y):null)};
}
