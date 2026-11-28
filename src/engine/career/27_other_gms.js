/* ===== 다른 구단 단장: 인물·성격·친분 ===== */
const GMT={hard:{l:'강경 협상가',d:'쉽게 양보하지 않고 조건을 높게 부릅니다.'},prospect:{l:'유망주 수집가',d:'젊은 선수를 아끼고, 받을 때도 유망주를 원합니다.'},data:{l:'데이터 신봉자',d:'요즘 컨디션보다 계약과 기록을 봅니다. 싼 계약을 좋아합니다.'},
  loyal:{l:'의리파',d:'친한 단장에게는 조건을 너그럽게 봐줍니다.'},gambler:{l:'승부사',d:'스타라면 비싸도 데려가려 합니다.'},miser:{l:'짠돌이',d:'연봉 부담을 가장 싫어합니다.'}};
const GMCAR=['스카우트 출신','전력분석원 출신','구단 프런트 공채','선수 출신','모기업 기획실 출신','에이전트 출신'];
const GMTALK=['요즘 어떻게 지내십니까. 시즌 길게 보고 갑시다.','좋은 선수 있으면 저희 먼저 생각해 주십시오.','다음에 식사 한번 하시죠.','우리 감독이 요즘 불펜 걱정이 많습니다.','시장 분위기가 조용하네요. 큰 거래 하나 나올 때가 됐는데.','작년 트레이드 얘기는 이제 그만합시다. 하하.'];
function gmAppoint(tid,g){ if(!g)return g; g.tid=tid; g.since=G.year; g.sinceD=G.day; g.recordY=G.year+((G.ps?.done&&G.ps.finDay!=null&&dobj(G.ps.finDay).y>=G.year&&(G.sea?.y??G.year)===G.year||G.last?.y===G.year||(G.history||[]).some(h=>h.y===G.year))?1:0); return g; }
function mkGM(tid){ return gmAppoint(tid,{id:'m'+Math.floor(R()*1e9),name:genName(),age:ri(38,60),trait:pick(Object.keys(GMT)),car:pick(GMCAR),since:G.year,tid,f:R()<.12}); }
/* 다른 구단 단장 계약: 연봉·계약 기간. 능력·재임·구단 규모로 정하고 예전 저장은 단장 id로 같은 값을 만든다(난수 흐름을 건드리지 않는다).
   재계약은 시즌 뒤 단장 교체 판정(gmTurnover)에서 성적에 따라 인상한다. 결산에서는 구단 운영비 안의 '단장 연봉'으로 따로 적는다 */
function gmCon(g,tid){ if(!g||g.interim)return null; if(!g.c){ const id=tid??g.tid, t=id!=null?team(id):null; const A=gmAbil(g)||{eye:50,neg:50,plan:50,money:50}; const ab=(A.eye+A.neg+A.plan+A.money)/4;
    let s=(180+(ab-55)*3+Math.min(10,Math.max(0,G.year-g.since))*8)*clamp(t&&t.market||1,.8,1.25); if(t&&t.indie)s*=.75; const yrs=2+Math.floor(u01('gmcy',g.id)*2); let y1=g.since+yrs-1; while(y1<G.year)y1+=yrs;
    g.c={sal:Math.round(clamp(s,150,450)/10)*10,y1}; } return g.c; }
function gmConRenew(g,rk,champ){ const c=gmCon(g); if(!c||c.y1>G.year)return; const up=(champ?.15:0)+(rk<=1?.12:rk<=3?.08:rk<=5?.04:0); c.sal=Math.round(clamp(c.sal*(1+up),150,500)/10)*10; c.y1=G.year+(champ||rk<=3?3:2); if(g.tid!=null)chron('gm',`${g.name} 단장 재계약 · 연봉 ${money(c.sal)} · ${c.y1}년까지 (${G.year}시즌 ${rk}위${champ?' · 한국시리즈 우승':''})`,null,g.tid); }
/* ===== 단장 말투: 내 단장(G.gmP.voice)과 다른 구단 단장(g.v)이 말할 때의 색깔 =====
   말투는 효과 없이 대사만 바꾼다. 다른 구단 단장은 성향(GMT)에 맞춘 말투가 기본이고 셋 중 하나꼴로 성향과 다른 말투를 쓴다(단장 id로 고정) */
const GMV={ana:{l:'냉철한 분석가',d:'숫자로 말하고 감정은 뺍니다.'},bro:{l:'정 많은 맏형',d:'사람부터 챙기고 말끝이 따뜻합니다.'},gam:{l:'승부사',d:'판을 키우고 지는 걸 못 참습니다.'},fox:{l:'능구렁이 협상가',d:'웃으며 돌려 말하고 끝까지 계산합니다.'},blunt:{l:'직설파',d:'돌려 말하지 않습니다. 짧고 셉니다.'}};
const GMVL={
  ana:{hello:['요즘 리그 득실차 보셨습니까. 재미있는 숫자가 많더군요.','감보다 표본입니다. 이번 달도 표본을 쌓는 중입니다.','우리 불펜 피OPS가 좀 거슬려서요. 그쪽은 어떻습니까.'],
    pitch:['기대 승리로 따지면 양쪽 다 남는 거래입니다. 계산서는 붙여 두었습니다.','감정은 빼고 숫자만 보시면 답이 나올 겁니다.'],
    yes:['계산이 맞습니다. 도장 찍죠.','기대값이 플러스입니다. 진행하겠습니다.'],short:['격차가 아직 남습니다. 조금만 좁혀 주시죠.','모형상 저희가 손해입니다. 몇 점만 더 얹어 주십시오.'],no:['이건 계산이 안 나옵니다. 다시 뽑아 오시죠.','표준편차 밖의 제안입니다.'],
    up:['근거는 이미 숫자에 있습니다.','확률은 저희 편입니다.'],flat:['표본이 더 쌓이면 분명해질 겁니다.','데이터가 말해 줄 겁니다.'],down:['감정 섞인 해석은 사양하겠습니다.','숫자 밖의 이야기는 하지 않겠습니다.'],
    ask:'회장님, 근거 자료부터 보시죠.',renew:'조건 확인했습니다. 합리적입니다.',raise:'시장 가격으로 보면 15%가 맞습니다.',leave:'제 계산으로는 여기까지가 최선입니다.',treat:'오늘은 기록 얘기 금지입니다. 저도 노력해 보겠습니다.'},
  bro:{hello:['밥은 잘 챙겨 드시죠? 시즌 길어요, 몸부터 챙깁시다.','우리 애들이 요즘 고생이 많습니다. 그쪽 애들도 그렇죠?','언제 소주 한잔해요. 이번엔 제가 사겠습니다.'],
    pitch:['우리 애 하나 보내는 거라 마음이 쓰입니다. 그쪽에서 잘 좀 써 주세요.','서로 좋자고 하는 얘기입니다. 한번 봐 주십시오.'],
    yes:['좋습니다. 보내는 녀석 잘 부탁드립니다.','하하, 이렇게 또 한 식구가 됐네요.'],short:['마음은 알겠는데 조금만 더 써 주시죠. 저도 애들 볼 면목은 있어야죠.','형님 동생 하는 사이에 조금만 더 봐 주십시오.'],no:['이건 좀 서운합니다. 우리 애들 그렇게 싸지 않아요.','정으로 넘어가기엔 차이가 너무 큽니다.'],
    up:['선수들이 다 해 준 겁니다.','우리 애들 믿고 갑니다.'],flat:['다 같이 가는 겁니다.','선수들한테 먼저 고맙다고 하고 싶습니다.'],down:['선수들 탓은 아닙니다. 제 몫입니다.','애들 마음 다치지 않게 따로 얘기하겠습니다.'],
    ask:'회장님, 선수들 생각해서 한 번만 도와주십시오.',renew:'믿어 주셔서 감사합니다. 애들이랑 더 해 보겠습니다.',raise:'저보다 식구들 생각해서 조금만 더 써 주십시오.',leave:'정들었는데 여기까지인가 봅니다.',treat:'오늘은 다 내려놓고 먹자. 고기는 내가 굽는다.'},
  gam:{hello:['요즘 판이 너무 조용하네요. 하나 크게 터뜨릴 때가 됐는데.','올해는 무조건 위에서 끝냅니다. 그쪽은 어떠세요?','마감 전에 한 판 붙어 보시겠습니까?'],
    pitch:['지금 타이밍 놓치면 후회합니다. 크게 한번 갑시다.','판을 키워 보죠. 이 정도는 걸어야 재미있지 않습니까.'],
    yes:['좋습니다, 질러 봅시다!','콜. 승부는 지금입니다.'],short:['배팅이 조금 짭니다. 한 장만 더 올리시죠.','이 판에 그 정도로는 안 됩니다. 조금 더 거시죠.'],no:['이걸로 판을 엎자는 겁니까? 다음엔 제대로 들고 오시죠.','패가 너무 약합니다.'],
    up:['지는 건 계획에 없습니다.','이번엔 판을 끝까지 갑니다.'],flat:['승부는 9회 말부터입니다.','끝날 때까지 끝난 게 아닙니다.'],down:['진 경기는 갚아 주면 됩니다.','다음 판에서 돌려받겠습니다.'],
    ask:'회장님, 지금이 승부처입니다.',renew:'좋습니다. 이번엔 반지까지 갑니다.',raise:'우승할 단장 값은 따로 있습니다.',leave:'새 판에서 다시 붙어 보겠습니다.',treat:'오늘 먹고 내일부터 연승이다. 알겠지?'},
  fox:{hello:['아이고 단장님, 마침 생각나서 연락드렸습니다. 별일은 아니고요, 허허.','요즘 그쪽 불펜이 고생한다던데, 혹시 도와드릴 일 없나 해서요.','바쁘시죠? 저야 늘 한가합니다, 허허.'],
    pitch:['단장님이니까 먼저 말씀드리는 겁니다. 다른 데는 아직 모릅니다, 허허.','서로 웃자고 하는 거래입니다. 천천히 보시죠.'],
    yes:['허허, 역시 말이 통하십니다.','좋습니다. 이건 우리끼리 얘기로 해 두죠.'],short:['아이고, 거의 다 왔는데 말입니다. 요만큼만 더 보태 주시면…','제가 위에 보고하기가 좀 그렇네요. 조금만 더 얹어 주시죠.'],no:['허허, 농담이시죠? 차 한잔하고 다시 얘기합시다.','이건 제가 못 들은 걸로 하겠습니다.'],
    up:['자세한 건 결과를 보시면 아실 겁니다, 허허.','좋은 일은 조용히 오는 법입니다.'],flat:['뭐, 두고 보시면 압니다.','말씀드릴 수 있는 건 여기까지입니다, 허허.'],down:['그 부분은 다들 사정이 있으니까요.','오해가 있으신 것 같은데, 천천히 풀겠습니다.'],
    ask:'회장님, 요즘 안색이 좋으십니다. 다름이 아니라…',renew:'허허, 회장님 마음 다 압니다. 잘 부탁드립니다.',raise:'다른 데서도 연락이 오긴 하던데요, 허허.',leave:'좋은 인연이었습니다. 또 뵙겠죠, 허허.',treat:'자, 오늘은 제가 쏩니다. 대신 내일 훈련은 아시죠? 허허.'},
  blunt:{hello:['용건만 하죠. 지금 내놓을 선수 있습니까?','돌려 말 안 합니다. 우리 내야가 급합니다.','통화 짧게 합시다. 시장에 뭐 있습니까?'],
    pitch:['이 조건입니다. 길게 말 안 하겠습니다.','필요한 거 주고 필요한 거 받읍시다. 끝.'],
    yes:['됐습니다. 진행하죠.','좋습니다. 끝.'],short:['모자랍니다. 하나 더.','거의 됐습니다. 조금만 더 얹으세요.'],no:['안 됩니다. 다음.','이건 제안이 아닙니다.'],
    up:['이상입니다.','결과로 보여 드리겠습니다.'],flat:['할 말은 다 했습니다.','그게 답니다.'],down:['변명 안 하겠습니다.','못한 건 못한 겁니다.'],
    ask:'회장님, 돈이 필요합니다.',renew:'하겠습니다.',raise:'15% 올려 주십시오.',leave:'여기까지 하겠습니다.',treat:'먹어. 잘했다. 이상.'}};
const GMV_TRAIT={data:'ana',loyal:'bro',gambler:'gam',miser:'fox',hard:'blunt',prospect:'ana'};
function gmVoice(g){ if(!g||g.interim)return null; if(!g.v){ const K=Object.keys(GMV), u=u01('gmv',g.id); g.v=u<.33?K[Math.floor(u/.33*K.length)%K.length]:(GMV_TRAIT[g.trait]||'fox'); } return g.v; }
/* 내 단장 말투(정하지 않은 예전 저장은 null: 대사를 바꾸지 않는다) */
function myVoice(){ const v=G&&G.gmP&&G.gmP.voice; return GMV[v]?v:null; }
/* 상황별 한 줄: 같은 날 같은 상황이면 같은 대사(난수 흐름을 건드리지 않는다) */
function vLine(v,k,salt){ const L=GMVL[v]&&GMVL[v][k]; if(!L)return ''; if(typeof L==='string')return L; return L[Math.floor(u01('gv'+k+(salt??''),G.day)*L.length)]; }
function aiSay(tid,k){ const g=tid===G.user?null:team(tid).gm; const v=gmVoice(g); return v?vLine(v,k,tid):''; }
function mySay(k,salt){ const v=myVoice(); return v?vLine(v,k,salt):''; }
const aiQ=(tid,k)=>{ const x=aiSay(tid,k); return x?` "${x}"`:''; }; /* 다른 구단 단장 대사 끝에 붙이는 말투 한마디 */
const myQ=k=>{ const x=mySay(k); return x?` · "${x}"`:''; }; /* 선택 버튼에 붙이는 내 한마디 */
/* 인터뷰 답변 끝에 내 말투 한마디: 답의 결(자신감·담담·방어)에 맞춰 따옴표 안에 붙인다 */
const VTONE_UP=['자신감','고수','영입','기대','지지','감사','육성'], VTONE_DN=['비판','냉정','압박','정면','회피','노코멘트','한발 물러섬','공 넘기기'];
function mySayTail(t,tone){ const k=VTONE_UP.includes(tone)?'up':VTONE_DN.includes(tone)?'down':'flat'; const x=mySay(k,tone); if(!x||typeof t!=='string'||!t.endsWith('"'))return t; return t.slice(0,-1)+' '+x+'"'; }
/* 단장 능력(20~95): 선수 보는 눈(성적 운에 덜 속음), 협상력(트레이드 요구 수준), 구단 설계(감독 야구에 맞는 역할을 얼마나 일관되게 찾나), 재정 운영(노장 FA에 덜 씀).
   성향(GMT)과 따로 정해지고, 성향이 한쪽을 조금 끌어올린다. 예전 저장은 단장 id로 같은 값을 만든다 */
function gmAbil(g){ if(!g||g.interim)return null; if(!g.ab){ const u=k=>u01('gma'+k,g.id); const v=x=>Math.round(clamp(30+x*60,25,92)); g.ab={eye:v(u('e')),neg:v(u('n')),plan:v(u('p')),money:v(u('m'))};
    const up=(k,d)=>{ g.ab[k]=Math.min(95,g.ab[k]+d); }; if(g.trait==='data')up('eye',10); if(g.trait==='hard')up('neg',12); if(g.trait==='miser')up('money',12); if(g.trait==='prospect')up('plan',6); if(g.trait==='gambler')g.ab.money=Math.max(25,g.ab.money-8); } return g.ab; }
const gmAbOf=tid=>{ if(tid==null||tid===ME())return null; const t=team(tid),g=t&&t.gm; return g?gmAbil(g.ab?g:{...g}):null; };
/* 재임 성적: 이 단장이 맡은 뒤 시즌별 순위(지난 시즌까지) */
function gmRecord(tid){ const g=team(tid).gm; if(!g||g.interim)return null; const H=(G.history||[]).filter(h=>h.y>=(g.recordY??g.since)&&h.order); const rk=H.map(h=>h.order.findIndex(o=>o.tid===tid)+1).filter(x=>x>0); return {n:rk.length,avg:rk.length?rk.reduce((a,x)=>a+x,0)/rk.length:null,best:rk.length?Math.min(...rk):null,ch:H.filter(h=>h.champ===tid).length,ps:rk.filter(x=>x<=5).length}; }
function gmOf(tid){ if(tid===ME())return null; /* 야인이면 전 구단도 그 구단 단장(검수 11-07) */ const t=team(tid); if(!t.gm)t.gm=mkGM(tid); return t.gm; }
function gmTrait(tid){ const g=tid===ME()?null:team(tid).gm; return g&&!g.interim?g.trait:null; }
function gmInit(){ for(const t of G.teams){ if(t.id!==G.user&&!t.gm)t.gm=mkGM(t.id); } if(G.rep==null)G.rep=50; G.gmc=G.gmc||{}; G.jobs=G.jobs||[]; G.lgTrades=G.lgTrades||[]; try{ aiPlanEnsure(); }catch(e){} }
function relLabel(r){ return r>=80?'막역한 사이':r>=65?'친한 편':r>=45?'무난한 사이':r>=30?'서먹한 사이':'껄끄러운 사이'; }
function teamNeeds(tid){ return viewMemo('tn'+tid,()=>teamNeeds0(tid)); } /* perf: once per team per screen draw (01_rules viewMemo) */
function teamNeeds0(tid){ const rk=slotRanks(tid); const weak=PSLOTS.filter(k=>k!=='DH').map(k=>({k,r:rk[k].rank})).sort((a,b)=>b.r-a.r).filter(x=>x.r>=6).slice(0,2).map(x=>x.k);
  const t=team(tid); const c=teamCtx(t); const ci=capInfo(tid); const money=t.indie||ci.over>0||t.owner==='profit'?'tight':ci.cap-ci.pay>2500?'rich':'normal';
  return {weak,contend:c.contend,money,rk}; }
function needText(tid){ const n=teamNeeds(tid); const pt=planTalk(team(tid)); return `${pt||(n.contend?'우승 경쟁':'리빌딩')} · ${n.weak.length?n.weak.map(k=>SLOTK[k]).join('·')+' 보강 원함':'급한 자리 없음'} · 연봉 ${n.money==='tight'?'여유 없음':n.money==='rich'?'여유 많음':'보통'}`; }
/* 친분은 높을수록 더 쌓기 어렵고(60 넘으면 줄어듦), 해마다 50 쪽으로 조금씩 돌아간다(gmRelYear) */
function gmRelDim(t){ return t.rel>60?Math.max(.25,1-(t.rel-60)/40):1; }
/* 연락·식사로는 친분이 60 언저리까지만 오른다(공략 방지: 공짜 일괄 연락으로 85를 유지). 그 위는 성사된 거래·오래 함께한 세월로 */
const GM_TALK_CAP=60;
function gmTalkRel(r0,d){ return d<=0?clamp(r0+d,0,100):r0>=GM_TALK_CAP?r0:Math.min(GM_TALK_CAP,r0+d); }
/* 해마다 되돌림은 마지막 교류가 얼마나 지났는지에 따른다(커뮤니티 11-17): 두 달 안에 만났으면 5%만, 여덟 달 넘게 안 봤으면 예전처럼 25%. 스프링캠프·출장 기간은 세지 않는다. AI 단장끼리(relsYear)도 같은 식 */
function relYearK(idle){ return .75+.2*clamp(1-(idle-60)/180,0,1); }
/* 연락 간격은 구단의 협상 횟수와 달리 두 단장 개인의 기록이다. 구형 구단 키는 인물이 일치할 때만 읽는다. */
function gmContactOwner(c){if(c.contactOwner!=null)return c.contactOwner;const n=(G.gmLine||[]).length;if(!n)return 'u0';const start=G.gmP&&G.gmP.d0,last=Math.max(c.call??-Infinity,c.meal??-Infinity);return Number.isFinite(start)&&last>start?'u'+n:null;}
function gmContactView(tid){ const g=tid===ME()?null:team(tid)?.gm; if(!g)return {}; const k='u'+(G.gmLine||[]).length, c=G.gmc?.[tid]||{}, p=G.gmcPeople?.[k]?.[g.id]||{}, pc=G.personal?.contacts?.['gm:'+tid], same=gmContactOwner(c)===k&&(c.person??pc?.person)===g.id, out={}; for(const a of ['call','meal']){ const d=Math.max(p[a]??-Infinity,same?(c[a]??-Infinity):-Infinity); if(Number.isFinite(d))out[a]=d; } return out; }
function gmContactStamp(tid,kind){ const g=gmOf(tid), k='u'+(G.gmLine||[]).length, prev=gmContactView(tid); G.gmcPeople=G.gmcPeople||{}; const P=G.gmcPeople[k]=G.gmcPeople[k]||{}; P[g.id]={...prev,[kind]:G.day}; G.gmc=G.gmc||{}; const c=G.gmc[tid]=G.gmc[tid]||{}; delete c.call;delete c.meal;Object.assign(c,P[g.id],{person:g.id,contactOwner:k}); }
function gmContactMigrate(){if(!G?.gmc)return;for(const [tid,c] of Object.entries(G.gmc)){if(!c||c.call==null&&c.meal==null)continue;const id=c.person??G.personal?.contacts?.['gm:'+tid]?.person;if(id==null)continue;const owner=gmContactOwner(c);if(owner==null)continue;G.gmcPeople=G.gmcPeople||{};const P=G.gmcPeople[owner]=G.gmcPeople[owner]||{},p=P[id]=P[id]||{};for(const a of ['call','meal'])if(c[a]!=null)p[a]=Math.max(p[a]??-Infinity,c[a]);c.person=id;c.contactOwner=owner;}}
function gmLastContact(t){ const c=gmContactView(t.id); let d=Math.max(c.call??-1e9,c.meal??-1e9); const pc=G.personal&&G.personal.contacts&&G.personal.contacts['gm:'+t.id]; if(pc&&t.gm&&pc.person===t.gm.id)d=Math.max(d,plContactLast(pc)); return d; }
function gmRelYear(){ const uLong=G.gmSinceD!=null&&G.day-G.gmSinceD>=3*365; for(const t of G.teams){ if(t.id===G.user||t.rel==null)continue; t.rel=Math.round(50+(t.rel-50)*relYearK(plIdle(gmLastContact(t)))); const g=t.gm; if(uLong&&g&&!g.interim&&G.year-(g.since??G.year)>=3&&t.rel>=45)t.rel=Math.max(t.rel,Math.min(80,t.rel+3)); } } /* 세 해 넘게 마주한 두 단장은 조금씩 가까워진다 */
/* 연락 자격 조회는 인물·개인 지갑·예산을 생성하지 않는다. */
/* 식사비(1천만 원)를 낼 수 있는 돈. AI 구단은 현금. 우리 구단은 다른 구단 운영 지출과 같은 기준(spendable: 보유 현금 + 구단주 지원 예산 여유).
   모기업 구단의 단장 결정 지출(etc)은 결산 때 구단주 지원이 메우므로 현금에서 빼지 않는다(카페 11-19 국사왕: 예산 여유 191억인데 '식사 운영비 부족'. 현금−etc가 10 미만이면 막히던 문제, 검수 11-18 #921에서 생김).
   독립구단은 모기업이 없어 현금에서 아직 정산 안 된 etc를 뺀다(예전 식 그대로). 조회는 저장·난수를 바꾸지 않는다 */
function gmMealFunds(tid){const t=team(tid);if(!t)return 0;if(tid!==ME())return t.cash||0;if(t.indie)return (t.cash||0)-(G.spend?.etc||0);return spendable(tid);}
function gmContactWhy(tid,kind){const t=team(tid),g=t&&t.gm;if(G.unemp)return '구단을 맡고 있지 않습니다.';if(!t||tid===G.user||!g||g.interim||!relKeyOf(g,'gm'))return '다른 구단의 현재 정식 단장을 선택하세요.';if(kind!=='call'&&kind!=='meal')return '연락 방법을 다시 선택하세요.';const away=personalAway();if(away)return away;const c=gmContactView(tid);if(kind==='call'&&c.call!=null&&c.call>G.day-14)return `${g.name} 단장과는 ${dmd(c.call+14)}부터 다시 연락할 수 있습니다.`;if(kind==='meal'&&c.meal!=null&&c.meal>G.day-30)return `식사 자리는 한 달에 한 번입니다(${dmd(c.meal+30)}부터).`;if(kind==='meal'&&gmMealFunds(G.user)<10)return '식사 운영비 1천만 원이 부족합니다.';return '';}
function gmContact(tid,kind){const why=gmContactWhy(tid,kind);if(why)return {ok:false,msg:why};const t=team(tid),g=t.gm,r0=t.rel??50,c=gmContactView(tid);
  if(kind==='call'){ if(c.call!=null&&c.call>G.day-14)return {msg:`${g.name} 단장과는 ${dmd(c.call+14)}부터 다시 연락할 수 있습니다.`};
    gmContactStamp(tid,'call'); const d=Math.round(Math.max(0,(g.trait==='loyal'?2:1)*ri(1,2)-(g.trait==='hard'?1:0))*gmRelDim(t)); t.rel=gmTalkRel(t.rel,d);
    return {msg:`${g.name} 단장: "${aiSay(tid,'hello')||pick(GMTALK)}" ${t.rel>r0?'친분 상승':'친분 변화 없음'}. 들어 보니 ${needText(tid)}입니다.`,ok:true}; }
  if(kind==='meal'){ if(c.meal!=null&&c.meal>G.day-30)return {msg:`식사 자리는 한 달에 한 번입니다(${dmd(c.meal+30)}부터).`};
    gmContactStamp(tid,'meal'); ledgerMe('etc',10); const d=Math.round(ri(3,5)*(g.trait==='loyal'?1.5:g.trait==='hard'?.6:1)*gmRelDim(t)); t.rel=gmTalkRel(t.rel,d);
    return {msg:`${g.name} 단장과 저녁 식사를 했습니다(1천만 원). ${t.rel>r0?'친분 상승':'친분 변화 없음'}. ${g.trait==='hard'?'식사는 즐겁게 했지만 협상은 별개라고 선을 긋습니다.':'다음 거래 때 잘 봐 달라는 말이 오갔습니다.'}${(()=>{ /* 식사 자리에서 속내를 조금 듣는다: 우리 선수 중 누구를 탐내는지 */ try{ const L=aiInterest(tid).map(x=>typeof x==='object'?x:G.players[x]).filter(Boolean); return L.length?` 술잔이 돌자 ${pidName(L[0])}(${posLabel(L[0])}) 이야기를 슬쩍 꺼냈습니다.`:' 지금은 우리 선수에게 특별히 눈독 들이는 사람은 없어 보입니다.'; }catch(e){ return ''; } })()}`,ok:true}; }
  return {msg:''}; }
/* 역제안: 조금 모자랄 때 상대가 조건을 바꿔 다시 제시 */
/* 상대 단장의 역제안(사용자 거래 전용, AI끼리 거래는 쓰지 않는다): 우리 선수 더 얹기 · 자기 선수 하나 빼기 · 같은 자리 다른 선수 · 현금 · 지명권.
   보여 주는 안은 모두 그대로 수락하면 성사된다(tradeCtrOk: proposeTrade와 같은 검사와 evalTrade, 점검 11-17) */
function counterOffer(tid,give,get,cash,pk){ cash=Math.round(cash||0); pk=pkNorm(pk); const ev=(g,t,c,k)=>evalTrade(tid,g,t,c??cash,k||pk); /* 지명권도 넣어 계산(검수 11-06) */ const e=ev(give,get); const gap=e.need-e.gain; if(e.pkGate||gap<=0||gap>9)return []; /* 상위 지명권 관문은 값으로 풀 수 없다 */
  const U=team(G.user), T=team(tid), L=[]; const yng=['build','tight'].includes(planOf(T)); /* 유망주 수집·긴축 구단은 지명권·어린 선수를 먼저 부른다 */
  const mk=(c,why)=>({give:[...c.give],get:[...c.get],cash:c.cash??cash,pk:c.pk||pk,why});
  const okC=c=>tradeCtrOk(tid,c);
  /* 지명권: 우리가 가진 지명권 중 상대가 가장 덜 치는 한 장부터 */
  const pkC=()=>{ if(!get.length||(G.draft&&!G.draft.done))return null; try{ if(pk.y!==pkYear())return null; const H=pkHeldF(G.user).filter(k=>!pk.give.includes(k)).map(k=>({k,v:pkVal(T,k)})) /* 그다음 드래프트 지명권도(카페 11-18). 한도는 아래 pkCheck */.sort((a,b)=>a.v-b.v);
      for(const x of H){ const c=mk({give,get,pk:{give:[...pk.give,x.k],get:[...pk.get],y:pk.y}},`${pkName(x.k)} 지명권을 얹어 주시면 하겠습니다.`); if(!pkCheck(tid,give,get,c.pk)&&okC(c))return c; } }catch(e){} return null; };
  let P=null; if(yng){ P=pkC(); if(P)L.push(P); }
  /* 우리 선수 더 얹기: 우리에게 가장 덜 아까운 선수부터(거부권·육성·부상·값 없는 선수는 부르지 않는다) */
  { const A=domestic(G.user).filter(p=>tradeAddable(tid,give,p)&&tval(T,p,'in')>TRADE_ADD_MIN).map(p=>({p,c:tval(U,p,'out')})).sort((a,b)=>(yng?(a.p.age<=25?0:1)-(b.p.age<=25?0:1):0)||a.c-b.c);
    for(const x of A){ const c=mk({give:give.concat(x.p.id),get},`${x.p.name}(${posLabel(x.p)})도 함께 보내 주시면 받겠습니다.`); if(okC(c)){ L.push(c); break; } } }
  /* 자기 선수 하나 빼기: 가장 아끼는 선수부터 */
  if(get.length>1){ for(const id of [...get].sort((a,b)=>tval(T,G.players[b],'out')-tval(T,G.players[a],'out'))){ const ng=get.filter(x=>x!==id); const rest=ng.map(x=>G.players[x].name).join(', '); const c=mk({give,get:ng},`${G.players[id].name}은(는) 못 드립니다. ${rest}(이)라면 하겠습니다.`); if(okC(c)){ L.push(c); break; } } }
  /* 같은 자리 다른 선수 */
  if(get.length===1){ const p=G.players[get[0]]; const k=pSlot(p); const alt=domestic(tid).filter(q=>q.id!==p.id&&tradeEligible(q,{foreign:false,joinY:false,faLock:false,recent:false})&&pSlot(q)===k&&ovr(q)>=ovr(p)-8).sort((a,b)=>ovr(b)-ovr(a)).slice(0,6).map(q=>({q,c:mk({give,get:[q.id]},`${p.name} 대신 ${q.name}(${posLabel(q)})이면 됩니다.`)})).find(x=>okC(x.c)); if(alt)L.push(alt.c); }
  /* 현금은 기존 제시액을 포함한 총액으로 다시 평가한다. 5억·15억의 환율 경계와 받을 현금 감액도 같은 판정을 쓴다.
     경제성은 총액에 단조이므로 백만 원 정수 이분 탐색 후 최소 성사액에만 구단주·예산 검사를 한다. */
  { let lo=Math.max(cash+1,-Math.max(0,Math.floor(T.cash||0))), hi=get.length?Math.min(3000,Math.max(0,Math.floor(spendable(G.user)))):0;
    if(lo<=hi&&ev(give,get,hi).ok){ while(lo<hi){ const mid=Math.floor((lo+hi)/2); if(ev(give,get,mid).ok)hi=mid; else lo=mid+1; }
      for(const tot of lo<0?[lo,0]:[lo]){ const add=tot-cash, c=mk({give,get,cash:tot},tot>0?`현금 ${money(cash>0?add:tot)}을(를) ${cash>0?'더 ':''}얹어 주시면 하겠습니다.`:`받으실 현금을 ${tot<0?money(-tot)+'(으)로 줄여':'없애'} 주시면 하겠습니다.`); if(okC(c)){ L.push(c); break; } }
    } }
  if(!yng){ P=pkC(); if(P)L.push(P); }
  const S=new Set(), out=L.filter(c=>{ const k=tsig(c.give,c.get,c.cash||0)+pkSig(c.pk); if(S.has(k))return false; S.add(k); return true; });
  return gmTrait(tid)==='hard'?out.slice(0,1):out.slice(0,3); }
const NEG_MONTH=4;
function negTurn(tid){ G.gmc=G.gmc||{}; const c=G.gmc[tid]||(G.gmc[tid]={}); const o=dobj(G.day); const mk=o.y*100+o.m; if(c.negM!==mk){ c.negM=mk; c.neg=0; } delete c.negDay; c.seen=c.seen||{}; for(const k in c.seen)if(c.seen[k]<G.day-30)delete c.seen[k]; return c; }
/* 맞대결: 오늘(쉬는 날이면 내일) 우리와 경기하는 구단은 경기장에서 만나므로 협상을 두 번 더 할 수 있다 */
function seriesOpp(){ return seriesOppOf(G.user); }
/* 그 구단의 맞대결 상대(오늘·다음 경기일, 연기 경기 포함). 우리 구단과 AI끼리 트레이드 간격 예외(tradeCool)가 같은 함수를 쓴다(AI 규칙 동등 11-19) */
function seriesOppOf(tid){ const c=G.cal; if(!c||!c.sched)return null; for(const d of [G.day,G.day+1]){ const m=(c.sched[d]||[]).find(x=>x.includes(tid)); if(m)return m[0]===tid?m[1]:m[0]; if(d===G.day){ const k=(G.makeup||[]).find(x=>x.y===G.year&&(x.h===tid||x.a===tid)); if(k)return k.h===tid?k.a:k.h; } } return null; } /* 다음 경기일에 치를 우리 연기 경기 상대도 맞대결(검수 11-09w) */ /* 오늘 다른 구단만 경기해도 우리 일정 기준으로 내일을 본다(검수 11-08c) */
function negInfo(tid){ const c=negTurn(tid); const free=seriesOpp()===tid; const o=dobj(G.day); const nx=o.m===12?1:o.m+1; const cap=negCap(tid); return {used:c.neg,cap:cap+(free?NEG_H2H:0),left:Math.max(0,cap+(free?NEG_H2H:0)-c.neg),free,next:`${nx}월 1일`}; } /* 맞대결 기간에는 경기장에서 만나 두 번 더(예전 무제한, 공략 방지) */
const NEG_H2H=2;
const tsig=(give,get,cash)=>[...give].sort((a,b)=>a-b).join(',')+'|'+[...get].sort((a,b)=>a-b).join(',')+(cash?'|c'+cash:''); /* 받는 현금(음수)도 조건으로 구분(검수 11-06) */
/* 트레이드 기록과 성적표 */
const warSoFar=(p,y)=>{ const h=seasonTotal(p,y,'1군'); return h?warOf(h,p):0; };
/* 우리 구단 기여: 그 구단 소속으로 낸 1군 기록만(시즌 중 이적하면 이전 구단 기록은 빼고) */
function clubWar(p,tid,y0){ const ys=[...new Set(p.hist.filter(h=>h.lvl==='1군'&&!h.y2&&h.t===tid&&h.y>=(y0||0)).map(h=>h.y))]; let w=0; for(const y of ys){ const h=seasonTotalT(p,y,'1군',tid); if(h)w+=warOf(h,p); } return {ys,w}; }
function tradeSnap(ids){ const o={byTeam:{},ages:{}}; for(const id of ids){ const p=G.players[id]; if(!p)continue; if(Number.isFinite(p.age))o.ages[id]=p.age; o[id]=warSoFar(p,G.year); const T=o.byTeam[id]={}; for(const h of p.hist)if(h.y===G.year&&h.lvl==='1군'&&!h.y2&&h.t!=null){ const r=seasonTotalT(p,G.year,'1군',h.t); T[h.t]=r?warOf(r,p):0; } } return o; }
/* 트레이드 이후 WAR: 은퇴 등으로 목록에서 빠진 선수는 보관 기록(G.arch)으로 계속 센다(은퇴했다고 지난 거래 평가가 바뀌지 않게) */
/* tid가 있으면 그 구단 소속으로 낸 기록만(거래 뒤 제3 구단으로 옮겨 낸 성적은 그 거래 몫이 아니다, 검수 11-09w) */
function warSince(id,y,snap,tid,end){ const yE=end!=null?Math.min(G.year,end):G.year; const p=G.players[id]; if(!p){ const a=G.arch&&G.arch[id]; if(!a)return 0; let w=0; for(const r of a.rows)if(r.y>=y&&r.y<=yE&&(tid==null||r.t===tid))w+=r.war||0; return w-(tid==null?(snap&&snap[id]||0):(snap&&snap.byTeam&&snap.byTeam[id]&&snap.byTeam[id][tid]||0)); } if(tid!=null){ let w=0; for(let yy=y;yy<=yE;yy++){ const h=seasonTotalT(p,yy,'1군',tid); if(h)w+=warOf(h,p); } return w-(snap&&snap.byTeam&&snap.byTeam[id]&&snap.byTeam[id][tid]||0); } let w=0; for(let yy=y;yy<=yE;yy++)w+=warSoFar(p,yy); return w-(snap&&snap[id]||0); }
/* 트레이드 성과는 그 거래로 시작한 소속 기간만 센다(외부 검수 11-17 #197): 거래 뒤 선수가 처음 그 구단을 떠나면(트레이드·방출·FA로 다른 구단·해외) 그해까지만.
   다른 구단을 거쳐 FA 등으로 돌아와 낸 성적은 그 거래 몫이 아니다. tr.end[선수ID]=마지막으로 셀 시즌(1~2월에 떠나면 지난 시즌) */
function trTo(tr,id){ return tr.to&&tr.to[id]!=null?tr.to[id]:tr.with; } /* where our given player went (a three-way deal can send him to the second club) */
function trClub(tr,id){ return (tr.gi||[]).includes(id)?(tr.me??G.user):(tr.go||[]).includes(id)?trTo(tr,id):null; }
const trLeft=(f,t,club)=>f!==t&&(f===club||t!==club); /* 그 구단에서 나가거나, 이미 그 구단 밖에서 다른 곳으로 옮겼다 */
function trEndY(tr,y,d){ let e=y; if(d!=null){ const o=dobj(d); if(o.y===y&&o.m<=2)e=y-1; } return Math.max(tr.y,e); }
function trStintMove(p,from,to){ if(!p||from===to)return; for(const tr of G.trades||[]){ if(!tr.gi||(tr.end&&tr.end[p.id]!=null))continue; const c=trClub(tr,p.id); if(c==null||!trLeft(from??null,to??null,c))continue; if(tr.y>G.year||(tr.y===G.year&&tr.d!=null&&tr.d>G.day))continue; (tr.end=tr.end||{})[p.id]=trEndY(tr,G.year,G.day); } }
/* 예전 저장 수리: 인물 이력부(G.plog)·이동 기록(G.moves)에서 거래 뒤 첫 이탈을 찾고, 없으면 시즌 기록 줄의 소속으로 찾는다. 찾은 것만 적어 두 번 불러도 같다(난수 없음) */
function trStintFix(){ let n=0; for(const tr of G.trades||[]){ if(!tr.gi)continue; for(const id of [...tr.gi,...(tr.go||[])]){ if(tr.end&&tr.end[id]!=null)continue; const c=trClub(tr,id); if(c==null)continue;
    const aft=e=>e.y>tr.y||(e.y===tr.y&&tr.d!=null&&e.d!=null&&e.d>=tr.d);
    const M=[...((G.plog&&G.plog.p&&G.plog.p['pl:'+id])||[]).filter(e=>e.k==='move').map(e=>({y:e.y,d:e.d,f:e.f??null,t:e.t??null})),...(G.moves||[]).filter(m=>m.pid===id).map(m=>({y:m.y,d:m.d,f:m.from??null,t:m.to??null}))].filter(aft).sort((a,b)=>a.y-b.y||(a.d??0)-(b.d??0));
    const mv=M.find(e=>trLeft(e.f,e.t,c)); let e=mv?trEndY(tr,mv.y,mv.d):null;
    if(e==null){ const p=G.players[id], a=G.arch&&G.arch[id]; const rows=p?(p.hist||[]).filter(h=>!h.y2&&h.t!=null):a?(a.rows||[]).filter(r=>r.t!=null):[]; const Y=[...new Set(rows.map(h=>h.y).filter(y=>y>=tr.y))].sort((a,b)=>a-b);
      for(const y of Y){ const R=rows.filter(h=>h.y===y); if(y===tr.y){ const i=R.findIndex(h=>h.t===c); if(i>=0&&R.slice(i+1).some(h=>h.t!==c)){ e=y; break; } continue; } if(R.some(h=>h.t!==c)){ e=R[0].t===c?y:Math.max(tr.y,y-1); break; } } }
    if(e!=null){ (tr.end=tr.end||{})[id]=e; n++; } } } return n; }
/* 지명권 원구단은 당시 명시된 메타만 쓴다. 옛 저장에 원구단이 없으면 추정 연결하지 않는다. */
function pkDrafted(y,k){ const [rd,o,ky]=k.split(':').map(Number); if(Number.isFinite(ky))y=ky; /* 그다음 드래프트 지명권은 열쇠에 연도가 있다 */ const picks=G.draft&&G.draft.y===y?G.draft.picks||[]:[], rows=(G.dlog||{})[y]||[];
  const ids=new Map(); for(const p of Object.values(G.players).concat(Object.values(G.arch||{})))if(p&&p.draft&&p.draft.y===y)ids.set(p.id,{id:p.id,rd:p.draft.rd,from:p.draft.from,tid:p.draft.tid,meta:true});
  for(const r of rows){ const old=ids.get(r.id); ids.set(r.id,{...(old||{}),id:r.id,rd:r.rd,from:r.from??(old&&old.from),tid:r.t,meta:!!(old&&old.meta)}); }
  for(const p of picks)if(p.pid>0){ const old=ids.get(p.pid)||{}; ids.set(p.pid,{...old,id:p.pid,rd:p.rd,from:p.from??old.from,tid:p.tid,meta:true}); }
  /* 원구단이 비면 지명 구단으로 보는 건 선수 draft 메타·진행 중 지명 행이 있을 때만. 원구단 없는 옛 dlog 행만으로는 연결하지 않는다(검수 11-10 회귀 방지) */
  const hit=[...ids.values()].find(d=>d.rd===rd&&(d.from!=null?d.from:d.meta?d.tid:undefined)===o); return hit?hit.id:null; }
function tradeReport(tr){ if(!tr.gi)return null; const me=tr.me??G.user; const K=tr.pkk||{}; const dp=L=>(L||[]).map(k=>pkDrafted(K.y,k)).filter(id=>id!=null);
  const E=id=>tr.end&&tr.end[id]!=null?tr.end[id]:null; const got=sum([...tr.gi,...dp(K.get)].map(id=>warSince(id,tr.y,tr.snap,me,E(id)))), gave=sum([...tr.go,...dp(K.give)].map(id=>warSince(id,tr.y,tr.snap,trTo(tr,id),E(id)))); return {got,gave,net:got-gave}; } /* 받은·준 지명권으로 뽑은 신인도 성과에(검수 11-09w) */
function tradeGrade(tid,give,get,cash,pk){ const U=team(G.user); pk=pkNorm(pk); const d=stackIn(get.map(id=>tval(U,G.players[id],'in')))-sum(give.map(id=>tval(U,G.players[id],'out')))-(cash||0)/250+sum(pk.get.map(k=>pkVal(U,k)))-sum(pk.give.map(k=>pkVal(U,k))); /* 지명권도 등급에(검수 11-06) */ /* cash: 우리가 낸 현금(+) 받은 현금(-). 10억이면 4점 */ return d>=8?'A':d>=3?'B':d>=-3?'C':d>=-8?'D':'F'; }
/* Trade re-evaluation (cafe 11-28 단비동: "trade opinion is mostly negative; re-judge successful trades later").
   The press grade above is a value comparison at signing. One season later (settlement of the season after the trade year)
   the press re-judges with what actually happened: 1st-team WAR the players we got produced for us vs what the players we gave
   produced for the other club, over the trade year (after the deal: team-filtered lines) and the following season.
   Deterministic, no RNG; only the GM's own trades (G.trades), so AI parity is unaffected. Stored as tr.re = {y, g, wi, wo}. */
function tradeWarFor(id,tid,ys){ const p=G.players[id]; let w=0; for(const y of ys){ let h=null; if(p)h=seasonTotalT(p,y,'1군',tid); else { const a=(G.arch||{})[id]; try{ const x=a&&archSeason(a,y); if(x&&(x.t==null||x.t===tid))h=x; }catch(e){} } if(h)w+=warOf(h,p||{id,arch:(G.arch||{})[id],isP:(G.arch||{})[id]?.isP,r:{}})||0; } return w; }
const reGrade=d=>d>=3?'A':d>=1?'B':d>=-1?'C':d>=-3?'D':'F';
function tradeReeval(tr,y){ if(!tr||tr.re||tr.y!==y-1)return null; const U=tr.me??G.user, ys=[y-1,y];
  const wi=Math.round(sum((tr.gi||[]).map(id=>tradeWarFor(id,U,ys)))*10)/10, wo=Math.round(sum((tr.go||[]).map(id=>tradeWarFor(id,tr.with,ys)))*10)/10;
  tr.re={y,d:G.day,g:reGrade(wi-wo),wi,wo}; return tr.re; }
function tradeReevalNews(tr){ const R0=tr.re; if(!R0||(tr.me??G.user)!==ME())return; const g0=tr.grade||'C', up='AB'.includes(R0.g)&&!'AB'.includes(g0), dn='DF'.includes(R0.g)&&!'DF'.includes(g0);
  const gets=(tr.get||[]).join('·'), gives=(tr.give||[]).join('·');
  news('구단',up?`1년 뒤 다시 본 트레이드: "${gets} 영입은 성공작"`:dn?`1년 뒤 다시 본 트레이드: "${gives}을(를) 너무 쉽게 내줬다"`:`1년 뒤 다시 본 트레이드: ${gets} ↔ ${gives}`,
    `${tr.y}년 ${tname(tr.with)}와(과)의 트레이드를 지난 두 시즌 실제 기록으로 다시 평가했습니다. 데려온 선수 WAR ${R0.wi.toFixed(1)}(우리 팀에서), 내준 선수 WAR ${R0.wo.toFixed(1)}(상대 팀에서). 당시 평점 ${g0} → 재평가 ${R0.g}.`,0,{tid:G.user}); }
/* 다른 구단끼리 트레이드 */
/* AI가 얹을 현금: 받는 쪽(B) 눈에 모자란 값(gap)을 메울 만큼, 한 거래 20억·쓸 수 있는 현금 안에서(cashFor·cashVal과 같은 식) */
function aiCashTop(A,B,gap,outV,bench){ if(!(gap>0))return 0; const c=cashFor(B,gap,outV!=null?trCashCap(outV,bench):null); /* 우리와 같은 현금 한도: 내주는 값의 22%까지 */ if(!c)return 0; if(c>2000||c>(A.cash||0)-AI_CASH_BUF)return 0; return c; }
/* 그 자리 현재 기준값(가장 약한 주전/선발 5번째/불펜 4번째) */
function slotBase(tid,k){ const L=leagueSlots()[tid]; return k==='SP'?(L.SP.ps.length<5?30:Math.min(...L.SP.ps.map(spV))):k==='RP'?(L.RP.ps.length<4?30:Math.min(...L.RP.ps.map(penV))):L[k].v; }
const slotFits=(p,k)=>(k==='SP'||k==='RP')?pSlot(p)===k:(!p.isP&&(p.pos===k||subsOf(p).includes(k)));
/* AI 거래도 실제로 이동할 전체 묶음을 양쪽 구단의 공통 가치·자격 규칙으로 확인한다. 맞트레이드는 후보 선택만 달라진다. */
function aiTradePackage(A,B,give,get,cash,pk){ cash=Math.round(cash||0); pk=pkNorm(pk); return tradeLegal({from:A.id,to:B.id,give,get,cash,pk},{path:'ai',ntcAsk:true}); } /* 검사 목록은 16b_trade_rules(TRADE_RULES.ai). 후보 고르기: 거부권 선수는 아직 물어볼 수 있으면 통과 */
/* 최종 확인: 거부권 선수에게 동의를 먼저 묻고(우리가 동의를 받아 오는 것과 같은 절차, ntcAskAI) 모든 관문을 다시 본다 */
function aiTradeFinal(A,B,give,get,cash,pk){ for(const id of give)if(!ntcAskAI(G.players[id],B.id))return {ok:false}; for(const id of get)if(!ntcAskAI(G.players[id],A.id))return {ok:false}; cash=Math.round(cash||0); pk=pkNorm(pk); return tradeLegal({from:A.id,to:B.id,give,get,cash,pk},{path:'ai'}); }
/* 모자란 현금은 현재 거래 전체를 다시 계산해 찾는다. 현금 가치는 구간별로 달라지며 추가 한도를 넘겨서는 채울 수 없다. */
function aiTradeCash(A,B,give,get){ const top=Math.min(2000,Math.floor((A.cash||0)-AI_CASH_BUF)); if(top<=0)return null; const at=c=>aiTradePackage(A,B,give,get,c); let lo=0,hi=top, e=at(hi); if(!e.b||!e.b.ok)return null; while(lo+1<hi){ const m=Math.floor((lo+hi)/2),q=at(m); if(q.b&&q.b.ok)hi=m;else lo=m; } e=at(hi); return e.ok?{cash:hi,e}:null; }
/* AI끼리 거래에서 파는 쪽(B)이 더 받으려는 몫: 우리 구단과의 거래(evalTrade)와 같은 규칙. needBf는 주전을 내주고 빈 자리를 메우는 선수를 받을 때 */
function aiNeedB(B,p,vOut,bchB,relB,DX){ const nB0=trNeedAs(B,vOut,bchB,relB,bchB&&trMidOnly(B.id,[p.id])), dB=trDomBase(vOut,bchB)*DX.k; const lstB=!!p.aiListed, nBl=lstB?Math.min(nB0,p.aiUrg?-Math.min(.9,Math.max(0,vOut)*.3):-Math.min(.3,Math.max(0,vOut)*.12)):nB0;
  return {needB:nBl+(lstB?0:dB),needBf:(nBl>0?nBl*TR_TUNE.fitNeed:nBl)+(lstB?0:dB*TR_TUNE.fitDom)}; }
function aiTradeTry(aid,o){ return slotsHold(()=>aiTradeTryRun(aid,o)); } /* 리그 자리표 열쇠는 한 번만(26_trade_ai slotsHold) */
function aiTradeTryRun(aid,o){ o=o||{}; const tc={}; (G.lgTrades||[]).filter(t=>t.y===G.year).forEach(t=>{ tc[t.a]=(tc[t.a]||0)+1; tc[t.b]=(tc[t.b]||0)+1; }); let teams=G.teams.filter(t=>t.id!==ME()&&(tc[t.id]||0)<5);
  /* 맞트레이드는 전력 상위 3개 구단을 빼고 한다: 중하위 구단끼리 빈자리를 메워 격차가 벌어지지 않게 */
  if(o.swap){ const TR=new Map(G.teams.map(t=>[t.id,teamRating(t.id)])); const top=new Set([...G.teams].sort((a,b)=>TR.get(b.id)-TR.get(a.id)).slice(0,3).map(t=>t.id)); teams=teams.filter(t=>!top.has(t.id)); } const buyers=teams.filter(t=>teamCtx(t).contend); const A=aid!=null?teams.find(t=>t.id===aid):pick(buyers.length?buyers:teams); if(!A)return null;
  const rk=slotRanks(A.id); const nd=PSLOTS.filter(k=>k!=='DH').map(k=>({k,r:rk[k].rank})).sort((a,b)=>b.r-a.r)[0]; if(!nd||nd.r<(o.swap?4:(gmHeat(A.id)>=.4?5:6)))return null;
  const k=nd.k; const base=slotBase(A.id,k); const bNeed={};
  if(o.swap)for(const B of teams){ if(B.id===A.id)continue; const rB=slotRanks(B.id); const w=PSLOTS.filter(x=>x!=='DH'&&x!==k&&rB[x].rank>=3).sort((a,b)=>rB[b].rank-rB[a].rank)[0]; if(w)bNeed[B.id]={k:w,base:slotBase(B.id,w)}; }
  const cands=[]; for(const B of teams){ if(B.id===A.id||(o.swap&&!bNeed[B.id]))continue; for(const p of domestic(B.id)){ if(!tradeEligible(p,{foreign:false,joinY:false,ntc:false})||!ntcAskable(p,A.id))continue; if(k==='SP'||k==='RP'){ if(pSlot(p)!==k)continue; } else if(p.isP||(p.pos!==k&&!subsOf(p).includes(k)))continue;
      const up=slotGain(k,p)-base+(p.aiListed?(p.aiUrg?4:2.5):0); if(up>=(o.swap?2:3))cands.push({B,p,up}); } }
  cands.sort((a,b)=>b.up-a.up);
  try{ for(const c of cands.slice(0,8)){ rosterMemoOn(); if(_rosM)_rosM.set('tvOK',1); /* 후보 평가(이적 전)는 명단이 바뀌지 않는다: 명단 거르기를 한 번만(성능 11-18). 실제 이적 직전에 끈다 */ const B=c.B, p=c.p; const vOut=tval(B,p,'out'), vInA=tval(A,p,'in'); if(vInA<=0)continue;
    const DX=domTradeTax(B,A.id,startersOf(B.id).has(p.id)&&!p.aiListed,trBenchOnly(B.id,[p.id])); /* 비주전만 내주면 견제 웃돈 1/4(우리 구단과의 거래와 같은 식, 11-18) */ if(DX.refuse){ domLog('ref',B.id+':'+p.id); domRumor(B.id,A.id); continue; } if(DX.k>=.1)domLog('over',B.id+':'+p.id); /* 독주 견제(86b_dynasty) */
    if(relTradeRefuse(B.id,A.id))continue; /* 사이가 아주 나쁜 단장과는 거래하지 않는다(84b_person_rels) */ const relB=relAsRel(B.id,A.id), relA=relAsRel(A.id,B.id);
    /* 2대2: B의 블록 선수 한 명을 끼워 함께 받는 경우 */
    const extra=!o.swap&&R()<.3?domestic(B.id).find(q=>q.aiListed&&q.id!==p.id&&tradeEligible(q,{foreign:false,joinY:false,ntc:false})&&ntcAskable(q,A.id)):null; const gets=extra?[p,extra]:[p];
    const getIds=gets.map(q=>q.id);
    const pool=corePool(A.id,B.id).filter(q=>tradeEligible(q,{foreign:false,joinY:false,ntc:false})).map(q=>({q,b:tval(B,q,'in'),a:tval(A,q,'out')})).filter(x=>x.b>.3&&(!o.swap||(slotFits(x.q,bNeed[B.id].k)&&slotGain(bNeed[B.id].k,x.q)-bNeed[B.id].base>=1))).sort((x,y)=>x.b-y.b).slice(0,22);
    let best=null,bo=1e9; const tryS=arr=>{ if(arr.length*.5>=bo)return; const e=aiTradePackage(A,B,arr.map(x=>x.q.id),getIds,0); if(!e.ok)return; const ob=e.b.gain-e.b.need+arr.length*.5; if(ob<bo){bo=ob;best=arr;} };
    for(let i=0;i<pool.length;i++){ tryS([pool[i]]); for(let j=i+1;j<pool.length;j++)tryS([pool[i],pool[j]]); }
    let cashC=0; if(!best&&!o.swap&&aiCashRich(A)){ for(const x of pool){ const z=aiTradeCash(A,B,[x.q.id],getIds); if(z&&(!best||z.cash<cashC)){best=[x];cashC=z.cash;} } }
    if(!best)continue;
    rosterMemoOff(); /* 동의 질문은 선수 상태(기분·동의)를 바꾸므로 명단 기억을 끄고 한다 */ const fe=aiTradeFinal(A,B,best.map(x=>x.q.id),getIds,cashC); if(!fe.ok)continue;
    tradeApproveAI(fe,A.id,B.id); const give=best.map(x=>x.q.id); const snap=tradeSnap([...gets.map(q=>q.id),...give]); tradeCashPay(A.id,B.id,cashC);
    gets.forEach(q=>{ tradeTerms(q,A.id); q.team=A.id; story(q,`트레이드로 ${tname(A.id)} 이적`,'move'); delete q.aiListed; delete q.aiWhy; delete q.aiUrg; }); give.forEach(id=>{ tradeTerms(G.players[id],B.id); /* 달성한 옵션은 원소속 구단이 지급(양쪽 같게, 검수 11-09v) */ G.players[id].team=B.id; story(G.players[id],`트레이드로 ${tname(B.id)} 이적`,'move'); delete G.players[id].aiListed; });
    G.lgTrades.unshift({y:G.year,d:G.day,a:A.id,b:B.id,ga:(A.gm||{}).id,gb:(B.gm||{}).id,ag:gets.map(q=>q.id),bg:give,an:gets.map(q=>q.name),bn:give.map(id=>G.players[id].name).concat(cashC?['현금 '+money(cashC)]:[]),snap,...(o.swap?{sw:1}:{}),...(cashC?{cash:cashC}:{})}); /* an·bn: 은퇴 뒤에도 이름을 보이게(검수 11-08d) */ { const tr=mvTr(); gets.forEach(q=>mvLog('트레이드',q,B.id,A.id,'',0,tr)); give.forEach(id=>mvLog('트레이드',G.players[id],A.id,B.id,'',0,tr)); } try{ relTradeLog(G.lgTrades[0]); }catch(e){} if(G.lgTrades.length>60)G.lgTrades.length=60;
    wire('트레이드',`${tshort(A.id)}–${tshort(B.id)} ${gets.length}대${give.length} 트레이드. ${tshort(A.id)}은(는) ${gets.map(q=>`${q.name}(${posLabel(q)})`).join(', ')}을(를) 얻고 ${give.map(id=>G.players[id].name).join(', ')}을(를) 내줬습니다.${o.swap?' 서로 약한 자리를 메우는 맞트레이드입니다.':gets.some(q=>q.aiWhy)?' 매물로 나와 있던 선수입니다.':''}`,{tid:A.id,ref:p.id});
    return true; } } finally { rosterMemoOff(); }
  return null; }
/* 창단 직후 보강 시장(AI끼리): 우승을 노리는 상위 4개 구단이 리빌딩 구단의 베테랑(29세 이상, 1군 주전감)을 유망주로 사 온다.
   창단 드래프트로 전력이 고르게 나뉜 리그에 실제처럼 강팀·약팀 차이를 만든다. 구단당 두 건까지 */
/* 운영 방향별 보강(o 없으면 창단 직후): 우승 도전 구단은 상한 95%까지 리빌딩 구단의 29세 이상 베테랑을, 내년 도전 구단은 26~30세 주전급을 사 온다.
   해마다 겨울(1월)과 트레이드 마감 전(6~7월)에 aiStanceBuy가 부른다. o.per: 구단당 건수, o.wantF: 파는 쪽이 받으려는 남은 가치 비율 */
function fdStrengthen(o){ o=o||{}; gmInit(); const U=ME(); const ai=G.teams.filter(t=>t.id!==U); const Rb=o.sellers||ai.filter(t=>t.mode==='rebuild'); if(!Rb.length)return 0;
  const C=o.buyers||(()=>{ const L=ai.filter(t=>t.mode!=='rebuild'), TR=new Map(L.map(t=>[t.id,teamRating(t.id)])); return L.sort((a,b)=>TR.get(b.id)-TR.get(a.id)).slice(0,4); })(); /* 정렬 전에 전력을 한 번씩만 */ let n=0;
  for(const A of C)for(let k=0;k<(o.per||2);k++){ const base=teamRating(A.id); const cands=[]; const nx=stanceOf(A)==='next'&&o.buyers;
    const hotA=A.allIn===sponSeason()||despOf(A)>=.5; /* 올인·벼랑 끝: 상한을 넘기고, 1라운드 지명권도 내준다(86b_dynasty) */
    if(o.buyers&&(capPay(A.id)>capOf(sponSeason())*(hotA?1.06:.98)||lgTradeN(A.id)>=5||lgTradeN()>=20))break; /* 일반 AI 거래와 같은 한도: 구단당 5건, 리그 20건(검수 11-09w) */
    for(const B of Rb)for(const p of domestic(B.id)){ if(o.buyers&&lgTradeN(B.id)>=5)break; if(!tradeEligible(p,{foreign:false,joinY:false,ntc:false})||!ntcAskable(p,A.id)||(nx?p.age<26||p.age>30||ovr(p)<56:p.age<29||ovr(p)<54))continue; p.team=A.id; const d=teamRating(A.id)-base; p.team=B.id; if(d>=.15)cands.push({B,p,d}); }
    cands.sort((x,y)=>y.d-x.d); let done=false;
    for(const best of cands.slice(0,6)){ /* 가장 도움 되는 선수부터, 값이 안 맞으면 다음 후보 */
    const B=best.B, p=best.p; const preFA=!!o.buyers&&!WORLD_BUILD&&!p.extNext&&faSvc(p)-(p.svc||0)<=1; /* owner 11-26 (real cases): a pre-FA veteran walks next winter, so a rebuilding seller lets him go 20% cheaper (Kiwoom sold pre-FA players for picks), and only a true contender (win plan) pays full price for the rental; others value him 15% lower (KIA's 2022 Park Dong-won trade was judged an overpay for a pre-FA catcher) */ const vOut=tval(B,p,'out')*(preFA&&planOf(B)==='build'?.8:1), vin=tval(A,p,'in')*(preFA&&planOf(A)!=='win'?.85:1); const core=new Set(domestic(A.id).filter(q=>!q.ys).sort((a,b)=>ovr(b)-ovr(a)).slice(0,6).map(q=>q.id));
    /* 보강 후보는 운영 방향에 맞춰 찾되, 실제 이동은 아래 공통 최종 심사를 통과해야 한다. */
    if(relTradeRefuse(B.id,A.id))continue; /* 사이가 아주 나쁜 단장과는 거래하지 않는다(aiTradeTry와 같게, 84b_person_rels) */
    const bchB=trBenchOnly(B.id,[p.id]); const DX=domTradeTax(B,A.id,false,bchB); if(DX.k>=.1)domLog('over',B.id+':'+p.id); const want0=vOut*(nx?.6:o.wantF||.3)+1+trDomBase(vOut,bchB)*DX.k; /* 독주 구단에는 리빌딩 구단도 비싸게 판다 */
    const want=Math.max(want0*.5,want0+relNeedAdj(B.id,A.id)), needA=Math.max(0,relNeedAdj(A.id,B.id)); /* 두 단장 사이 친분(tradeNeed와 같은 몫): 친하면 덜, 나쁘면 더 받으려 한다. 사는 쪽도 사이가 나쁘면 남는 거래만 */ const pool=domestic(A.id).filter(q=>tradeEligible(q,{foreign:false,joinY:false,ntc:false})&&ntcAskable(q,B.id)&&q.age<=27&&!core.has(q.id)).map(q=>({q,b:tval(B,q,'in'),a:tval(A,q,'out')})).filter(x=>x.b>.3).sort((x,y)=>x.b-y.b);
    let pay=null, pkGive=null; const okP=(gv,pk,c)=>aiTradePackage(A,B,gv,[p.id],c||0,{y:pkYear(),give:pk?[pk]:[],get:[]}).ok;
    /* 유망주 수집 구단에 파는 쪽이면 지명권으로 값을 치른다(지명권만, 또는 어린 선수 한 명 + 지명권). 사는 쪽이 우승 도전이면 지명권을 싸게 보고 파는 쪽은 비싸게 봐서 거래가 선다. 1라운드는 특급(종합 60 이상)을 살 때만 */
    if(o.buyers&&planOf(B)==='build'&&!(G.draft&&!G.draft.done)&&R()<.7){ try{ const r1=L=>L.filter(k=>+k.split(':')[0]===1).length; const HB=pkHeld(B.id); const H=pkHeldF(A.id).filter(k=>{ const rd=+k.split(':')[0]; return rd<=4&&(rd>1||(ovr(p)>=(hotA?56:60)))&&!pkFutWhy(A.id,[k]); }).map(k=>({k,b:pkVal(B,k),a:pkVal(A,k)*pkKeep(A,k)*pkHoard(B.id,k)})) /* 그다음 드래프트 지명권도 같은 값·한도로(카페 11-18, 우리와 같은 pkFutWhy) */.sort((x,y)=>x.b-y.b);
        for(const x of H){ if(x.b>=want&&vin-x.a>=needA&&okP([],x.k)){ pay=[]; pkGive=x.k; break; } }
        if(!pkGive)for(const q of pool.slice(0,8)){ const x=H.find(x=>stackIn([q.b])+x.b>=want&&vin-q.a-x.a>=needA&&okP([q.q.id],x.k)); if(x){ pay=[q]; pkGive=x.k; break; } } }catch(e){ pay=null; pkGive=null; } }
    { let tries=0; for(let i=0;i<pool.length&&!pay&&tries<40;i++)for(const arr of [[pool[i]],...pool.slice(i+1).map(y=>[pool[i],y])]){ if(stackIn(arr.map(x=>x.b))<want)continue; if(vin-sum(arr.map(x=>x.a))<needA)continue; if(++tries>40)break; if(!okP(arr.map(x=>x.q.id)))continue; pay=arr; break; } } /* 대가는 파는 쪽이 실제로 받아들이는지(evalTrade, 최종 관문과 같은 aiTradePackage)로 고른다: want는 거르기용 하한일 뿐(#204 뒤 want만 맞춘 묶음이 최종 확인에서 늘 떨어져 보강이 0건이 됐다) */
    let cashC=0; if(!pay&&o.buyers&&aiCashRich(A)){ for(const q of [null,...pool.slice(0,8)]){ const qa=q?q.a:0; const z=aiTradeCash(A,B,q?[q.q.id]:[],[p.id]); const c=z&&z.cash; if(!c)continue; const ca=c/100*teamCtx(A).money*.9; if(vin-qa-ca<needA)continue; pay=q?[q]:[]; cashC=c; break; } /* 모자란 현금도 파는 쪽 실제 판정으로(aiTradeCash 이분 탐색) */ } /* 현금 트레이드: 돈 많은 구단은 모자란 값을 현금으로 */
    if(!pay||(!pay.length&&!pkGive&&!cashC))continue; const give=pay.map(x=>x.q.id); const pkNm=pkGive?pkName(pkGive):null; if(!tradeRosterFits(B.id,1,give.length)||capPayAs(A.id,[p.id],give)>capOf(G.year)*(hotA&&o.buyers?1.06:1))continue;
    const fe=aiTradeFinal(A,B,give,[p.id],cashC,{y:pkYear(),give:pkGive?[pkGive]:[],get:[]}); if(!fe.ok)continue; tradeApproveAI(fe,A.id,B.id);
    if(hotA&&o.buyers&&(pkGive||pay.some(x=>x.q.age<=24)))try{ domLog('allinBuy'); if(pkGive&&+pkGive.split(':')[0]===1)domLog('allinR1'); }catch(e){}
    const snap=tradeSnap([p.id,...give]); tradeCashPay(A.id,B.id,cashC); tradeTerms(p,A.id); p.team=A.id; story(p,`트레이드로 ${tname(A.id)} 이적`,'move'); delete p.aiListed; delete p.aiWhy; delete p.aiUrg;
    give.forEach(id=>{ const q=G.players[id]; tradeTerms(q,B.id); q.team=B.id; story(q,`트레이드로 ${tname(B.id)} 이적`,'move'); delete q.aiListed; });
    G.lgTrades.unshift({y:G.year,d:G.day,a:A.id,b:B.id,ga:(A.gm||{}).id,gb:(B.gm||{}).id,ag:[p.id],bg:give,an:[p.name],bn:give.map(id=>G.players[id].name).concat(pkNm?['지명권 '+pkNm]:[]).concat(cashC?['현금 '+money(cashC)]:[]),snap,...(cashC?{cash:cashC}:{}),...(pkGive?{pk:[pkGive],pky:pkYear()}:{}),...(o.buyers?{}:{fd:1})}); if(pkGive)pkSet(pkGive,B.id); { const tr=mvTr(); mvLog('트레이드',p,B.id,A.id,'',0,tr); give.forEach(id=>mvLog('트레이드',G.players[id],A.id,B.id,'',0,tr)); } try{ relTradeLog(G.lgTrades[0]); }catch(e){} if(G.lgTrades.length>60)G.lgTrades.length=60;
    wire('트레이드',`${tshort(A.id)}, 리빌딩 ${tshort(B.id)}에서 ${p.name}(${posLabel(p)}, ${p.age}세) 영입: ${[...give.map(id=>G.players[id].name),...(pkNm?[pkNm+' 지명권']:[])].join(', ')} 내줌`,{tid:A.id,ref:p.id}); n++; done=true; break; }
    if(!done)break; }
  return n; }
/* 해마다 한 번씩(겨울 1월, 시즌 6월 15일~마감): 상한 여유가 있는 우승 도전·내년 도전 구단이 리빌딩 구단에서 전력을 사 온다. 리그 트레이드 한도(20건) 안에서 */
/* 유망주 수집·긴축 구단이 먼저 움직여 베테랑을 판다(여름 6월 15일~마감, 겨울 11월 중순~1월). 사 가는 쪽은 우승 도전·내년 도전·흥행 구단이고 값은 지명권이나 어린 선수로 받는다.
   한 주에 구단마다 22% 확률로 한 번, 리그 트레이드 한도(20건·구단당 5건) 안에서 */
function aiBuilderSell(){ const per=period(), o=dobj(G.day); const win=per==='season'?G.day>=KD(6,15)&&G.day<=tradeDL():(per==='off'||per==='pre')&&(o.m===1||o.m===12||(o.m===11&&o.d>=15)); if(!win||(G.draft&&!G.draft.done))return 0; let n=0, TR=null, mean=0;
  for(const B of G.teams){ if(B.id===ME()||!['build','tight'].includes(planOf(B))||lgTradeN(B.id)>=4||lgTradeN()>=18)continue; if(R()>=.22)continue;
    const cap=capOf(sponSeason()); if(!TR){ TR={}; for(const t of G.teams)TR[t.id]=teamRating(t.id); mean=avg(Object.values(TR)); } /* aiStanceBuy와 같은 평준화: 이미 리그 평균보다 크게 센 구단(+1.0)은 사 가지 않는다(검증 리그에서 한 구단이 12시즌 중 8번 1위) */
    const A=G.teams.filter(t=>t.id!==ME()&&t.id!==B.id&&['win','next','star'].includes(planOf(t))&&(t.cash||0)>-2000&&capPay(t.id)<cap*.96&&lgTradeN(t.id)<5&&TR[t.id]<mean+1).sort((a,b)=>(planOf(a)==='win'?0:1)-(planOf(b)==='win'?0:1)||capPay(a.id)-capPay(b.id)).slice(0,2);
    for(const a of A){ if(fdStrengthen({buyers:[a],sellers:[B],per:1,wantF:.4})){ n++; break; } } }
  return n; }
function aiStanceBuy(){ const per=period(), o=dobj(G.day); const win=per==='season'?G.day>=KD(6,15)&&G.day<=tradeDL():(per==='off'||per==='pre')&&o.m===1; if(!win)return 0;
  const key=G.year+(per==='season'?'s':'w'); if(G.aiBuyK===key)return 0; if((G.lgTrades||[]).filter(t=>t.y===G.year).length>=18)return 0; G.aiBuyK=key;
  const cap=capOf(sponSeason()); const TR={}; for(const t of G.teams)TR[t.id]=teamRating(t.id); const mean=avg(Object.values(TR)); /* 평준화(사용자 11-12): 이미 리그 평균보다 크게 센 구단(+1.0 이상)은 베테랑을 더 사 오지 않는다. 강팀이 해마다 더 강해져 승률 .700 시즌이 나오던 것 */
  /* 올인·벼랑 끝 구단(86b_dynasty)은 상한을 넘겨서라도 산다(대가는 세금·빚). 독주 구단은 여기서 더 사 오지 않는다 */
  const sy=sponSeason(), L=domLead(), hot=t=>t.allIn===sy||despOf(t)>=.5, wn=t=>aiWinLv(t)===2&&!(L&&L.tid===t.id); /* owner 11-26: a club in its title window (86_ai_plan) buys like it means it, still under the cap unless all-in */
  const B=G.teams.filter(t=>t.id!==ME()&&t.mode!=='rebuild'&&(t.cash||0)>(hot(t)?-5000:-3000)&&capPay(t.id)<cap*(hot(t)?1.06:wn(t)?.98:.96)&&TR[t.id]<mean+(hot(t)&&!(L&&L.tid===t.id)?1.6:wn(t)?1.4:1)).sort((a,b)=>(hot(a)?0:1)-(hot(b)?0:1)||(wn(a)?0:1)-(wn(b)?0:1)||(stanceOf(a)==='win'?0:1)-(stanceOf(b)==='win'?0:1)||capPay(a.id)-capPay(b.id)).slice(0,3);
  let n=0; for(const b of B)n+=fdStrengthen({buyers:[b],per:hot(b)||wn(b)?2:1,wantF:.45})||0; return n; }
/* 올해 AI끼리 거래 건수(tid 없으면 리그 전체) */
const lgTradeN=tid=>(G.lgTrades||[]).filter(t=>t.y===G.year&&(tid==null||t.a===tid||t.b===tid)).length;
function marketWeek(){ if(!tradeOpen()||G.gameOver)return; gmInit(); const per=period(); const dl=per==='season'&&G.day>=KD(7,1);
  /* 다른 구단끼리 트레이드: 단장 게임답게 시장이 살아 있도록 한 해 15건 안팎(상한 20건, 구단당 5건). 필요한 구단, 압박받는 단장이 먼저 움직이고 마감 직전에 몰린다.
     한 구단이 몰아서 빨아들이지 않게 구단당 횟수는 묶어 둔다. 사용자와의 트레이드(aiOffer)는 따로 돈다 */
  const LGC=WORLD_BUILD?20:32, SWC=WORLD_BUILD?4:6, PB=WORLD_BUILD?.07:.10; /* owner 11-26: livelier AI-AI market outside world build (league cap 20->32, swaps per club 4->6, base weekly try 7%->10%) */
  { const n=(G.lgTrades||[]).filter(t=>t.y===G.year).length; if(n<LGC){ for(const t of G.teams){ if(t.id===ME())continue; if(lgTradeN()>=LGC)break; /* 한 주에 여러 건이 나도 리그 상한을 넘지 않게(검수 11-09w) */ const rk=slotRanks(t.id); const weak=PSLOTS.filter(k=>k!=='DH'&&rk[k].rank>=8).length;
      let pr=PB+gmHeat(t.id)*.1+Math.min(2,weak)*.03+(dl?.16:0); if(per!=='season')pr*=.75; if(R()<pr&&!aiTradeTry(t.id)&&R()<.06){ const B=pick(G.teams.filter(x=>x.id!==ME()&&x.id!==t.id)); wire('루머',`${tshort(t.id)}, ${tshort(B.id)}에 트레이드를 제안했지만 조건이 맞지 않았다는 소식입니다.`,{tid:t.id}); } }
    /* 맞트레이드: 서로 약한 자리를 남는 자원으로 바꾼다(AI끼리 밀어주기). 가치가 비슷한 선수끼리라 전력 쏠림 없이 시장만 활발해진다 */
    let swN=0; for(const t of G.teams){ if(lgTradeN()>=LGC)break; if(t.id===ME()||lgTradeN(t.id)>=SWC)continue; if(swN>=3)break; if(R()<(per==='season'?(dl?.2:.09):.06)){ swN++; aiTradeTry(t.id,{swap:1}); } /* 한 주 맞트레이드 시도 3번까지(코드 리뷰 11-13: 시도 한 번이 무겁다) */ } } }
  try{ aiStanceBuy(); }catch(e){} try{ aiBuilderSell(); }catch(e){} try{ aiSalaryDump(); }catch(e){} /* owner 11-26: rebuilding clubs buy draft picks with cap room */
  if(G.unemp)return;
  const teams=G.teams.filter(t=>t.id!==ME()); const t=pick(teams); const n=teamNeeds(t.id);
  if(n.weak.length&&R()<.6)wire('루머',`${tfull(t)} ${gmOf(t.id).name} 단장, ${SLOTK[n.weak[0]]} 보강을 추진 중이라는 소문입니다.`,{tid:t.id});
  /* 운영 전략 소문: 다른 구단이 무엇을 모으는지 귀띔(난수 흐름을 건드리지 않게 날짜·구단 고정값) */
  { const t2=teams[Math.floor(u01('plr'+G.year,G.day)*teams.length)], pl=planOf(t2); const L={build:`${tshort(t2.id)} 단장이 "베테랑은 값만 맞으면 내준다. 지명권과 어린 선수를 달라"고 했다는 이야기가 돕니다.`,tight:`${tshort(t2.id)}이(가) 연봉 큰 선수를 받아 줄 구단을 찾는다는 소문입니다.`,win:`${tshort(t2.id)}이(가) 유망주를 내주더라도 주전급을 데려오려 한다는 소문입니다.`,star:`${tshort(t2.id)} 구단주가 이름값 있는 선수를 원한다는 이야기가 돕니다.`}[pl]; if(L&&u01('plq'+G.year,G.day+t2.id)<.3)wire('루머',L,{tid:t2.id}); }
  if(R()<.25)slotsHold(()=>{ let best=null; for(const T of teams){ for(const p of domestic(G.user)){ if(p.ys||(p.joinY>G.year))continue; const v=tval(T,p,'in')-tradeNeed(T,0); if(v>=3&&(!best||v>best.v))best={T,p,v}; } }
    if(best)mail('운영팀',`${tfull(best.T)}, ${best.p.name}에 관심`,`${tfull(best.T)} ${gmOf(best.T.id).name} 단장이 ${best.p.name}(${posLabel(best.p)})에 관심을 보인다는 이야기가 들립니다. 시장 가치를 확인해 보세요.`,{kind:'트레이드',ref:best.p.id,face:best.p.id,acts:[{l:'시장 가치 보기',a:'findMine',v:best.p.id}]}); }); /* 읽기만 하는 평가 묶음: 리그 자리표를 한 번만(성능) */
}
function marketDaily(){ if(G.gameOver)return; gmInit(); const per=period(); try{ stOverCheck(); }catch(e){} try{ foDaily(); }catch(err){} try{ aiForeignDaily(); }catch(err){} /* 기다려 준 기한이 지난 선수를 먼저 정리해야 약속(가장 적극적인 구단)과 결과가 맞는다 */
  if(per==='season'&&G.day===tradeDL()){ for(let i=0;i<2;i++){ try{ if((G.offers||[]).length<4)aiOffer(); }catch(e){} } for(let i=0;i<3;i++)if((G.lgTrades||[]).filter(t=>t.y===G.year).length<(WORLD_BUILD?20:32))aiTradeTry(); /* 마감일 막판 거래 */  }
  jobsDaily(); }
/* ===== 단장 경력: 명성과 다른 구단 제의 ===== */
function repSeason(y,rank,champ,runner,trustD){ G.rep=G.rep??50; { const J=G.gmJoin; if(J&&J.y===y&&J.tid===G.user&&J.psDone)return 0; } /* 시즌이 끝난 뒤 부임: 그해 성적은 전임 몫(검수 11-09zb) */ let d=0; if(champ)d+=10; else if(runner)d+=6; else if(rank<=5)d+=3; else if(rank>=8)d-=4; d+=clamp(trustD/3,-3,3);
  const net=sum((G.trades||[]).filter(t=>t.y===y&&t.gi&&(t.me==null||t.me===G.user)).map(t=>{ const r=tradeReport(t); return r?r.net:0; })); d+=clamp(net,-4,4);
  G.rep=clamp(Math.round(G.rep+d),0,100); return d; }
function repLabel(r){ return r>=80?'리그 최고의 단장':r>=65?'유능한 단장':r>=45?'평범한 단장':r>=30?'흔들리는 단장':'평판이 나쁜 단장'; }
function gmTurnover(){ gmInit(); const st=G.last&&G.last.order?G.last.order:null;
  for(const t of G.teams){ if(t.id===ME())continue; /* 야인일 때 전 소속 구단도 새 단장이 성적으로 평가받는다 */ const g=gmOf(t.id); if(!g)continue; g.age++; const rk=st?st.findIndex(o=>o.tid===t.id)+1:5; const ten=G.year-g.since;
    const fx=gmFireCheck(t,g,ten); const fire=!!fx; /* 구단주 인내심·기대치로 판정(86b_dynasty). 창단 유예 중인 신생 구단 단장은 성적으로 경질하지 않는다(89_league_expansion) */ if(!fire){ gmConRenew(g,rk,!!(G.last&&G.last.ps&&G.last.ps.champ===t.id)); continue; }
    gmReplace(t,g,{fx,rk,ten,chron:`${g.name} 단장 경질 · ${G.year}시즌 ${rk}위 · 재임 ${ten}년 · ${g.age}세`}); } }
/* AI 구단 단장 교체 공통(성적 경질 gmTurnover·구단주 신뢰 경질 aiOwnerYear): 물러난 단장 후보 명단(gmExAdd), OB·내부 승격·개혁 단장, 사용자 단장직 제의까지 같은 길로(검수 11-14).
   o: fx(gmFireCheck 결과), rk·ten(기사용), chron(연표 문구), why(기사 사유, 없으면 성적 기사) */
function gmReplace(t,g,o){ o=o||{}; const fx=o.fx||{}, old=g.name, rk=o.rk??5, ten=o.ten??(G.year-(g.since??G.year)); try{ gmLoyalAI(t.id,g,fx.age?'retire':'fire'); }catch(e){} /* 단장을 좋아하던 직원 동반 사임(89b_staff_loyalty) */
  const fn=(succ)=>{ try{ if(o.why)news('리그',`${tshort(t.id)}, ${old} 단장 경질${succ?` · 후임 ${succ.name}`:''}`,`${tname(t.id)}이(가) ${old} 단장과 결별했습니다. ${o.why}. ${succ?`새 단장은 ${succ.name}(${succ.car||'프런트 출신'}, ${GMT[succ.trait]?GMT[succ.trait].l:''})입니다.`:'후임을 물색 중이며, 다른 구단 출신이나 야인 단장에게도 연락하고 있다는 이야기가 나옵니다.'}`,0); else gmFireNews(t,old,rk,ten,g.age,succ); }catch(e){} };
  chron('fired',o.chron||`${old} 단장 경질`,null,t.id); gmExAdd(g,t.id); const want=G.unemp?R()<clamp((G.rep+5)/60,.3,.95):(G.rep>=45&&R()<clamp((G.rep-35)/50,.2,.7)); /* 현직이어도 명성 45부터 다른 구단이 빼 오려 한다. 야인 확률은 구단주 11-26에 올렸다(15~85% → 30~95%, 같은 R() 한 번) */
  if(want&&!G.gameOver&&!(G.unemp&&G.unemp.from===t.id)&&!(G.jobs||[]).some(j=>!j.done)){ t.gm={...mkGM(t.id),name:'단장대행',interim:true};chron('join','단장대행 취임 · 정식 후임 물색',null,t.id); jobOffer(t.id,false); wire('단장',`${tfull(t)}, ${old} 단장 경질. 후임을 물색 중입니다.`,{tid:t.id}); fn(null); return null; }
  const og=fx.run?null:(()=>{ try{ return obAiGM(t.id); }catch(e){ return null; } })(); t.gm=gmAppoint(t.id,og||(fx.run?gmReformPick(t,fx.run):typeof ipGM==='function'?ipGM(t,mkGM(t.id)):mkGM(t.id))); /* 성적 경질이면 능력을 따져 개혁 단장을 데려온다 */chron('join',`${t.gm.name} 단장 취임${t.gm.inner?' · 내부 승격':''} · 전임 ${old} · ${GMT[t.gm.trait].l}`,null,t.id); if(!og)t.rel=clamp(Math.round(N(50,6)),35,65); if(t.plan)t.plan.free=1; /* 새 단장은 전임의 계획에 묶이지 않고 다음 점검 때 새로 짠다 */ wire('단장',`${tfull(t)}, ${old} 단장 후임으로 ${t.gm.inner?'내부 승격한 ':''}${t.gm.name} 단장 선임`,{tid:t.id}); fn(t.gm); try{ gmLoyalJoin(t.id,t.gm); }catch(e){} /* 새 단장을 따라오는 직원 */ if(fx.run){ t.reformY=G.year; try{ domLog('gmFire'); gmReformStaff(t,fx.run); }catch(e){} } return t.gm; }
/* 제의는 구단이 아니라 당시 조건 한 건에 연결한다. 옛 숫자 버튼은 과거 제의와 구분할 수 있을 때만 호환한다. */
function jobRef(j){return j?.id??j?.tid;}
function jobGet(ref,auto){const L=G.jobs||[];if(String(ref).startsWith('job:'))return L.find(j=>j.id===ref)||null;const A=L.filter(j=>j.tid===+ref),live=A.filter(j=>!j.done);if(live.length!==1)return null;if(!auto&&A.length>1&&A.some(j=>j.legacyRef||!j.id))return null;return live[0];}
function jobMailOffer(m,a){a=a||(m.acts||[]).find(x=>x.a==='jobYes'||x.a==='jobNo');if(!a)return null;const ref=m.ctx?.jobId??a.v;if(String(ref).startsWith('job:'))return (G.jobs||[]).find(j=>j.id===ref)||null;const d=m.day0??m.day,ex=m.ctx?.job,L=(G.jobs||[]).filter(j=>j.tid===+ref&&(ex!=null?j.exp===ex:j.exp===d+(j.fired||j.exp0?20:12)));return L.length===1?L[0]:null;}
function jobClose(j,text){j.done=true;const ids=new Set();for(const m of G.mail||[])if(m.id===j.mid||jobMailOffer(m)===j){m.acts=(m.acts||[]).filter(a=>a.a!=='jobYes'&&a.a!=='jobNo');m.read=true;m.imp=false;m.closed={label:'제의 종료',text:text||'이미 답했거나 끝난 단장직 제의입니다.',expired:true};ids.add(m.id);}G.stops=(G.stops||[]).filter(m=>!ids.has(m.id));}
function jobMigrate(){
  let seq=G.jobSeq||0;
  for(const j of G.jobs||[]){const n=Number(String(j.id||'').split(':')[1]);if(Number.isFinite(n))seq=Math.max(seq,n);}
  for(const j of G.jobs||[])if(!j.id){j.id='job:'+(++seq);j.legacyRef=1;}
  if(seq)G.jobSeq=seq;
  const closed=new Set();
  for(const m of G.mail||[]){
    const acts=(m.acts||[]).filter(a=>a.a==='jobYes'||a.a==='jobNo');if(!acts.length)continue;
    const j=jobMailOffer(m,acts[0]);
    if(j){
      m.ctx={...(m.ctx||{}),jobId:j.id,job:j.exp};for(const a of acts)a.v=j.id;if(!j.mid)j.mid=m.id;
      if(!j.done&&G.day<j.exp)continue;
      m.closed={label:'제의 종료',text:'이미 답했거나 끝난 단장직 제의입니다.',expired:true};
    }else m.closed={label:'제의 종료',text:'당시 조건을 확인할 수 없어 제의를 종료했습니다. 새 제의가 오면 그 소식에서 답해 주세요.',expired:true};
    m.acts=(m.acts||[]).filter(a=>a.a!=='jobYes'&&a.a!=='jobNo');m.imp=false;closed.add(m.id);
  }
  if(closed.size)G.stops=(G.stops||[]).filter(m=>!closed.has(m.id));
  try{myCStartMigrate();}catch(e){}
}
function jobOffer(tid,fired,terms,exp0){ jobMigrate();const t=team(tid); terms={...(terms||myCOffer(tid,fired))}; if(personalBroke()){ const s=Math.max(GMC_MIN,Math.round(terms.sal*.9/10)*10); if(s<terms.sal)terms={...terms,sal:s,broke:terms.sal}; } /* 하한에 걸려 그대로면 낮췄다고 하지 않는다(검수 11-09zc). broke=원래 금액 */ /* 야인 생활비가 바닥나면 구단이 사정을 알고 10% 낮춰 부른다(11-09) */for(const old of G.jobs||[])if(old.tid===tid&&!old.done)jobClose(old,'새 조건의 제의가 와 이전 제의는 종료됐습니다.');const j={id:'job:'+(G.jobSeq=(G.jobSeq||0)+1),tid,day:G.day,exp:G.day+(fired?20:exp0?20:12),fired:!!fired,done:false,terms,exp0:!!exp0,who:legMeK()};G.jobs.push(j);
  mail(`${tfull(t)} 구단주실`,`${tfull(t)} 단장직 제의`,`${tfull(t)} 구단주실입니다. 단장님의 운영을 지켜봐 왔습니다. 저희 구단의 새 단장을 맡아 주실 수 있겠습니까?${exp0?' 계약이 끝나는 때라 미리 연락드립니다.':''}\n제시 조건: 연봉 ${money(terms.sal)}, ${terms.yrs}년${terms.broke?` (생활비가 바닥난 사정을 알고 평소 ${money(terms.broke)}보다 낮게 불렀습니다)`:''}${!G.unemp&&G.myC&&G.myC.tid!=null&&G.myC.sal?` (지금 연봉 ${money(G.myC.sal)})`:''}\n${tname(tid)} · 지난 시즌 ${G.last&&G.last.order?G.last.order.findIndex(o=>o.tid===tid)+1:'-'}위 · ${needText(tid)}\n${G.unemp?`수락하면 바로 ${tfull(t)}를 맡아 단장 경력을 다시 시작합니다.`:`수락하면 바로 ${tfull(t)}를 맡게 되고, 지금 구단과는 작별합니다.`}\n${jobBrief(tid).join(' · ')}`,
    {imp:true,kind:'경력',acts:[{l:`수락: ${tfull(t)}(으)로 이동`,a:'jobYes',v:j.id},{l:'거절',a:'jobNo',v:j.id}]});const m=G.mail.find(m=>m.ctx?.jobId===j.id);if(m)j.mid=m.id;return j; }
function jobsDaily(){ jobMigrate();for(const j of G.jobs||[]){ if(j.done||G.day<j.exp)continue; jobAnswer(jobRef(j),false,true); } }
function jobAnswer(ref,yes,auto){ jobMigrate();const j=jobGet(ref,auto); if(!j||j.done)return '제의가 없습니다.';if(j.who!=null&&j.who!==legMeK()&&(yes||!auto))return '전임 단장에게 온 제의라 답할 수 없습니다.';const tid=j.tid;if(yes&&G.day>=j.exp){ jobAnswer(jobRef(j),false,true); return '제의 기한이 지났습니다.'; }if(yes&&typeof gmRetired==='function'&&gmRetired())return '정년이 지난 단장은 새로 취임할 수 없습니다. 후임 단장으로 이어 가세요.'; /* 일일 처리 전에 눌러도 만료 제의는 받지 않는다(검수 11-06) */jobClose(j); const t=team(tid);
  if(yes){ const wasU=!!G.unemp, old=G.user; let loyL=[]; if(!wasU)try{ loyL=meLoyalLeave(old,'move'); }catch(e){} /* 단장을 좋아하던 직원은 따라 나온다(89b_staff_loyalty) */ if(!G.unemp&&G.myC&&G.myC.tid!=null){ myCEnd('이직'); myCRenewClose(); }
    G.gmSince=G.year; G.gmSinceD=G.day; switchTeam(tid); if(loyL.length)try{ aiCoachFill(old,'단장을 따라 떠난 코치 후임',loyRoles(loyL)); }catch(e){} try{ meLoyalOffer(tid); }catch(e){} try{ myCStart(tid,j.terms,wasU?'':'이직'); }catch(e){}if(G.gmP?.bgOnJoin)try{gmBgApply();delete G.gmP.bgOnJoin;}catch(e){} for(const o of [...G.jobs])if(!o.done&&o.tid!==tid)jobAnswer(jobRef(o),false,true); return `${tname(tid)} 단장으로 취임했습니다. 연봉 ${money(G.myC.sal)}, ${G.myC.y0}~${G.myC.y1}년.`; }
  if(t.gm&&t.gm.interim){ t.gm=mkGM(tid); t.rel=50;chron('join',`${t.gm.name} 단장 취임 · 정식 후임 선임`,null,tid); wire('단장',`${tfull(t)}, ${t.gm.name} 단장 선임 (${GMT[t.gm.trait].l})`,{tid}); }
  return auto?'':`${tfull(t)}의 제의를 거절했습니다.`; }
/* 경질되면 야인이 된다. 시간은 계속 흐르고, 다른 구단에서 단장이 바뀔 때 명성에 따라 제의가 온다 */
/* 단장이 구단을 떠날 때(이직·경질·사임): 단장 개인에게 걸린 진행 중인 일은 끝내고, 그 구단 선수에게 단장이 건 표시는 지운다.
   구단에 남는 것(시설·신구장·계약)은 그 구단 몫으로 둔다 */
/* 캠프 부상 효과도 그 구단 것: 떠나는 구단에 남기고(AI가 이어받음), 새 구단은 그 구단 캠프 효과를 이어받는다 */
/* 실전 감각 효과(G.form→t.form)·감독이 미는 선수(G.mpick→t.mpick)도 같은 구단 효과: AI 구단은 t.form·t.mpick을 같은 값으로 쓴다(99_ai_parity, 검수 11-14) */
function campInjLeave(old){ const t=team(old); if(!t)return; if(G.campInj>0)t.campInj=G.campInj; else delete t.campInj;
  if(G.form&&G.day<=G.form.until)t.form=G.form; else delete t.form; if(G.mpick)t.mpick=G.mpick; else delete t.mpick; }
/* 새 구단의 시즌 효과를 이어받는다 */
function campInjJoin(nt){ G.campInj=nt.campInj>0?nt.campInj:null; G.form=nt.form&&G.day<=nt.form.until?nt.form:null; G.mpick=nt.mpick&&nt.mpick.y===G.year?nt.mpick:null; }
/* rehire: 야인에서 부임할 때 다시 부른다. 경질 때 남긴 그 구단 몫(훈련 방침 등)을 기본값으로 덮어쓰지 않는다 */
function leaveTeamState(old,rehire){playPromiseFix();champGiftHandOff(old);
  fovsHandOff(old);
  if(G.unemp)trainingLeave(old);
  ciDecisionLeave(old);
  gmPlanLeave(old); draftClubLeave(old,rehire);
  for(const m of (G.mail||[]))if(m.acts)m.acts=m.acts.filter(a=>a.a!=='renewMgr'); /* 소속을 떠나면 옛 재계약 요청의 실행 권한도 끝난다 */
  if(G.fa){ G.fa.offers={}; G.fa.neg={}; G.fa.warned={}; } /* 옛 구단 이름으로 낸 FA 제안·협상 */
  if(G.faFund&&!G.faFund.done)G.faFund.tid=G.faFund.tid??old; else G.faFund=null; /* 우승 FA 특별자금 상환 의무는 구단에 남는다(검수 11-09zn) */ for(const g of (G.grants||[]))if(g.st==='open'){ g.st='void'; g.vd=1; } /* vd: 이직으로 멈춘 건. 같은 시즌 복귀하면 다시 연다(검수 11-09zzd) */ for(const r of (G.mreq||[]))if(r.st==='open'||r.st==='ask'){ r.st='void'; }
  G.ownOrder=null; G.watchPlanned=null; G.simPlanned=null; G.matchAwait=null; G.pitchCommit=[]; G.ivNewsQ=[]; G.ivFollowQ=[]; G.evf=(G.evf||[]).filter(f=>f.k==='inj'||f.k==='scandal'&&f.data&&f.data.c>=2||f.k==='owncut'); for(const f of G.evf)if(f.tid==null)f.tid=old; /* 부상 경과는 원 결정 기록에 남기고(검수 430-463), 후원사 복귀는 구단 몫이라 남긴다(검수 11-09za). 구단주 비용 절감 재확인도 그 구단 회장이 같은 기준으로 본다(검수 11-17 #254) */ G.cwS=null; for(const g of (G.pledges||[]))if(!g.done){ g.done=true; g.void=true; }
  if(!rehire){ const T=G.trnT=G.trnT||{}; T[old]={pol:G.trnPol||'bal',I:G.trnI||{},y:G.year}; } /* 육성 방침·선수별 강도 건의는 그 구단 것: 같은 해 돌아오면 이어받는다(PR #4 검수) */
  G.trn={}; G.trnI={}; G.trnPol='bal'; G.trnIS={}; /* 훈련 지시는 그 구단 선수에게 내린 것 */
  { const T=G.trnT, B=T&&!G.unemp&&G.user!==old?T[G.user]:null; if(B&&B.y===G.year){ G.trnPol=B.pol; G.trnI=Object.fromEntries(Object.entries(B.I).filter(([id])=>G.players[id]&&G.players[id].team===G.user)); } if(B)delete T[G.user]; }
  for(const c of Object.values(G.gmc||{}))c.neg=0; if(G.fa&&G.fa.mk)for(const mk of Object.values(G.fa.mk))if(mk&&mk.ll){ delete mk.ll; mk.done=true; } /* 전 구단 라스트 룩은 새 구단에서 쓸 수 없다(검수 11-08) */ /* 월 협상 횟수는 구단끼리의 것: 새 구단 이름으로는 다시 센다(검수 11-08) */ for(const id of (G.fmarket||[])){ const q=G.players[id]; if(q&&q.team==null)delete q.fneg; } /* 전 구단의 외국인 협상 횟수·대기 기한·경쟁 보류도 끝(검수 11-08) */
  G.supPlan=null; if(G.fanOps){ (G.fanYrT=G.fanYrT||{})[old]=G.fanOps; } /* 팬 운영 상태 전체(응원단·채널·쿨다운·미청구 요금)를 그 구단에 남긴다(검수 11-09j) */ G.fanOps=null; /* 응원단·채널·이벤트는 그 구단 것 */ G.campInj=null; G.form=null;leadAdjLeave(old);G.pact=null;G.mpick=null;
  if(!rehire){ const t=team(old); if(t){ delete t.plan; try{ const k=planOf(t); if(k){ aiPlanSet(t,k==='next'&&t.owner==='pr'?'star':k,'',true); if(t.plan)t.plan.free=1; } }catch(e){} } } /* 떠난 구단은 단장이 바뀐다: 사람 단장 이전의 오래된 계획(시작 시즌 y)으로 '몇 년째 리빌딩'을 세지 않고, 다음 계획 때 새로 짠다(검수 11-14) */
  for(const p of Object.values(G.players)){ if(p.team!==old)continue; delete p.listed; delete p.urgent; delete p.treq; } } /* 출전 약속과 포지션 전환 훈련은 선수·구단에 남는다 */
/* 떠난 구단이 걸려 있는 FA 보상 절차는 그 구단(이제 AI)이 마무리한다 */
/* old를 직접 받는다: 경질 때는 G.user가 아직 old라 'G.user가 아닌 쪽'으로 가리면 옛 구단 절차가 멈춘 채 남았다(검수 11-14) */
function compHandOff(old){ for(const c of [...(G.comp||[])]){ if(c.stage==='done')continue; if(c.to!==old&&c.from!==old)continue; compAiStep(c,old); } }
/* 떠나는 구단의 일회성 지출·수입(FA 보상금·계약금·방출 정산금·단장 결정 지출, 보상금 수령)은 그 구단 현금에서 바로 정산한다.
   스태프 연봉·프로그램 비용은 AI 구단처럼 운영비 안에서 처리한다 */
/* 그 구단 팬·언론 여론: 맡은 구단(야인이면 전 구단)은 G.pr, 이직으로 떠난 구단은 그 시즌 남긴 여론(돌아오면 이어받는 것과 같은 기준, 검수 11-09zza) */
function prOf(tid){ if(tid===G.user)return G.pr||null; const K=G.clubT&&G.clubT[tid]; return K&&K.pr||null; }
function spendHandOff(old){ const S=G.spend||{}; const t=team(old); try{ const fy=fyNow(); let sm=0; for(const e of (G.smkL||[]))if(e.fy===fy&&e.tid===old){ const end=e.end??G.day; sm+=Math.round((e.a||0)*Math.max(0,end-e.d)/365); if(e.end==null){ e.end=G.day; const p=G.players[e.pid]; if(p&&p.smk&&p.smk.d===e.d)delete p.smk; } e.paid=1; } G.smkL=(G.smkL||[]).filter(e=>!e.paid); if(t&&sm>0){ t.cash+=sm; hoBook(old,[['스타 마케팅',sm]],[]); } }catch(e){} /* 이미 진행한 스타 마케팅 몫은 옛 구단 수입으로(검수 11-08: 이직하면 사라짐) */ if(t){ const out=(S.comp||0)+(S.rel||0)+(S.faB||0)+(S.etc||0)+(S.dev||0)+(S.fan||0)+(S.sev||0)+(S.coach||0), /* 감독 경질 정산금(sev)·코치 해지 정산금(coach)도 옛 구단 몫(검수 11-08) */ inn=(S.compIn||0)+(S.coachCompIn||0)+(S.tradeIn||0)+(S.postIn||0)+(S.devRef||0)+(S.fanIn||0); /* 연수는 옛 구단 소속으로 계속되므로 연수비·환급도 옛 구단 몫 */ t.cash+=Math.round(inn-out);  hoBook(old,[['보상금·양도금 수령',S.compIn],['코치 보상금',S.coachCompIn],['트레이드 현금 수령',S.tradeIn],['포스팅 수입',S.postIn],['연수비 환급',S.devRef],...fanInRows(S)],[['FA 보상금·양도금',S.comp],['방출 정산금',S.rel],['FA·다년 계약금',S.faB],['단장 결정 지출',S.etc],['해외 연수',S.dev],['팬 마케팅·구단 이벤트',S.fan],['감독 경질 정산금',S.sev],['코치진 연봉',S.coach]]);
    if(!G.unemp0){ const st=[['감독 연봉',(S.mgr||0)-(S.sev||0)],['부상 방지 프로그램',S.med],['병원 제휴',S.hosp],['해외 스카우트망',S.intl],['전력분석원 연봉',S.data],['훈련 시설 유지비',S.fac],['스카우트 운영',scoutSpent()]]; t.cash-=Math.round(sum(st.map(x=>Math.max(0,x[1]||0)))); hoBook(old,[],st); if(G.fac)G.fac.hoD=G.day; /* 이날까지 시설 유지비는 냈다: AI 결산 증설분은 이 뒤부터(검수 11-09zza) */ } } /* 이미 쌓인 감독·스태프·시설 비용도 옛 구단 몫(검수 11-09x: 떠났다 돌아오면 결산에서 빠짐). 야인 기간에 쌓인 몫은 AI 운영비 안이라 넣지 않는다 */
  if(Object.keys(SPEND_PAID).some(k=>(S[k]||0)>0)){ const I=G.invT=G.invT||{}, fy=fyNow(), o=I[old]&&I[old].fy===fy?I[old]:{fy}; for(const k of Object.keys(SPEND_PAID))o[k]=(o[k]||0)+(S[k]||0); I[old]=o; } /* 현금에서 바로 낸 운영 지출(opsP)도 같은 길 */ /* 보유 현금으로 낸 시설·구장 공사비는 그 구단의 그해 투자: 같은 해 돌아오면 다시 보인다(검수 152) */
  G.spend={mgr:0,coach:0,med:0,hosp:0,dev:0,intl:0,fac:0,etc:0,faB:0,scout:0}; G.spEp=(G.spEp||0)+1; /* 장부 회차: 웨이버 환급이 넘긴 장부 몫이면 현금으로(검수 11-09g) */ }
/* 이직 때 현금으로 먼저 정산한 항목도 그해 그 구단 결산 명세에 총액으로 남긴다(검수 11-09h). net은 이미 현금에 넣은 몫: 결산이 되돌린 뒤 명세대로 다시 넣는다 */
function hoBook(tid,inc,exp){ const k=fyNow()+':'+tid, H=G.hoL=G.hoL||{}, E=H[k]=H[k]||{inc:{},exp:{},net:0}; for(const [l,v] of inc)if(v>0){ E.inc[l]=(E.inc[l]||0)+Math.round(v); E.net+=Math.round(v); } for(const [l,v] of exp)if(v>0||(l==='팬 마케팅·구단 이벤트'||l==='단장 결정 지출')&&v<0){ E.exp[l]=(E.exp[l]||0)+Math.round(v); E.net-=Math.round(v); } }
function firedFlow(y,msg,kind){ draftClubInit(); rchkInit(); try{ if(typeof teleEv==='function')teleEv('gm_out',{kind:kind||'fired',rep:G.rep}); }catch(e){} gmInit(); const old=G.user; const ot=team(old); let loyL=[]; try{ loyL=meLoyalLeave(old,kind||'fire'); }catch(e){} /* 단장을 좋아하던 직원 동반 사임(89b_staff_loyalty) */
  let pay=''; try{ if(kind){ if(G.myC&&G.myC.tid!=null)myCEnd(kind==='leave'?'재계약 고사':kind==='resign'?'자진 사임':'계약 만료',y); } else pay=myCFired(y); }catch(e){}
  chron('fired',`${meName()||'단장'} 단장 · ${kind==='leave'?'재계약 고사':kind==='expire'?'계약 만료':kind==='resign'?'자진 사임':'단장 경질'}: ${msg}`,null,old); G.unemp={y,msg,since:G.day,from:old,k:kind||'fired'}; mentorLeave(old); (G.mktT=G.mktT||{})[old]={fy:sponSeason(),v:G.marketing}; /* 시즌 중 물러나도 그해 마케팅 설정은 그 구단 결산에(검수 11-09h). 결산 뒤면 다음 시즌 설정으로 남긴다(검수 11-09x) */ { const O=G.orgT=G.orgT||{}; O[old]=Object.assign(O[old]||{},{coachX:G.coachX||[]}); G.coachX=[]; } try{ const L=stInit(); L[old]={sc:G.scouts||[],an:anaList()}; stSync(old); G.scouts=[]; G.analysts=[]; }catch(e){} { const W=G.fwatchT=G.fwatchT||{}; W[old]=G.fwatch||[]; G.fwatch=[]; const X=G.fwNoT=G.fwNoT||{}; X[old]=G.fwNo||[]; G.fwNo=[]; } /* 스카우트·분석원도 구단에 남겨 후임 AI가 운영 */ /* 보조 코치는 구단 계약: 구단에 남긴다(돌아오면 이어받음, 새해엔 나이·계약이 흐름). 이직 때 새 구단 코치를 풀어 버리던 순서 문제도 없앤다(검수 11-08) */ ot.gm=mkGM(old); ot.rel=55;chron('join',`${ot.gm.name} 단장 취임 · 전임 ${meName()||'단장'} 퇴임 후 선임`,null,old); try{ contractHandOff(old); }catch(e){} try{ if(G.franSel&&G.franSel[old]){ delete G.franSel[old]; _franC={k:null}; } }catch(e){} /* 떠난 구단은 AI가 맡아 프랜차이즈 지정이 자동으로(검수 11-17 #189) */ /* 합의한 연봉은 후임이 바로 반영(이직과 같게, 검수 11-09zzb) */ try{ spendHandOff(old); }catch(e){} campInjLeave(old); try{ leaveTeamState(old); compHandOff(old); }catch(e){}
  if(loyL.length)try{ aiCoachFill(old,'단장을 따라 떠난 코치 후임',loyRoles(loyL)); }catch(e){}
  wire('단장',`${tname(old)}, ${kind==='leave'?'단장 재계약 불발':kind==='expire'?'단장과 계약 만료로 결별':kind==='resign'?`${meName()?meName()+' ':''}단장 자진 사임`:'단장 경질'}. 후임에 ${ot.gm.name} 단장`,{tid:old});
  mail('야인','단장직에서 물러났습니다',`${msg}${pay}\n\n이제 야인입니다. 시간은 그대로 흐르고, 다른 구단이 단장을 바꿀 때 단장 명성(${G.rep})을 보고 제의가 올 수 있습니다. 명성이 높을수록 제의가 자주 옵니다. 제의는 소식함과 홈에 뜹니다.\n\n그동안 리그 탭에서 판도를 지켜보세요. 단장 경력을 끝내려면 홈의 '단장 경력 마치기'를 누르면 됩니다.`,{imp:true,kind:'경력'});
  /* 명성이 높으면 곧바로 연락이 오기도 한다 */
  const cands=G.teams.filter(t=>t.id!==old&&!(G.jobs||[]).some(j=>!j.done&&j.tid===t.id)).map(t=>({t,rk:G.last&&G.last.order?G.last.order.findIndex(o=>o.tid===t.id)+1:5})).sort((a,b)=>b.rk-a.rk);
  const n=G.rep>=70?2:G.rep>=55?1:0; for(const c of cands.slice(0,n)){ const og0=gmOf(c.t.id), og=og0.name; gmExAdd(og0,c.t.id); try{ gmLoyalAI(c.t.id,og0,'fire'); }catch(e){} c.t.gm={...mkGM(c.t.id),name:'단장대행',interim:true};chron('fired',`${og} 단장과 결별 · 후임 물색`,null,c.t.id);chron('join','단장대행 취임 · 정식 후임 물색',null,c.t.id); wire('단장',`${tfull(c.t)}, ${og} 단장과 결별`,{tid:c.t.id}); jobOffer(c.t.id,true); } }
/* 야인 기간: 전 소속 구단은 새 단장(AI)이 운영한다 */
function unempAuto(){ if(!G.unemp)return; G.res=null;G.live=null; if(G._unD===G.day)return; G._unD=G.day; /* 하루 한 번. 옛 결과·중계는 같은 날 재호출에도 먼저 비운다. */ const u=G.user;
  for(const e of (G.evs||[]))if(!e.done){ try{ evPick(e.id,e.def,true); }catch(x){ e.done=true; } }
  if(G.offers&&G.offers.length){ for(const o of [...G.offers])try{ answerOffer(o.id,false); }catch(x){} }
  if(!G.mgr[u])try{ const n=mgrNew(u,false); wire('감독',`${tname(u)}이(가) ${n.name} 감독을 새로 선임했습니다.`,{tid:u,x:{mid:n.id,hire:1}}); }catch(x){} /* 야인은 hireMgr을 쓸 수 없다: 전 구단(AI)이 직접 선임(검수 11-09z) */
  if(G.contract&&!G.contract.done&&G.day>=KD(12,10))try{ { let g=0; while(fReCapInfo().over>0&&g++<4){ const C=G.contract; const k=C.foreignEnd.map(id=>G.players[id]).filter(p=>p&&p.foreign==='용병'&&!C.foreignDrop.includes(p.id)).sort((a,b)=>b.newSal-a.newSal)[0]; if(!k)break; C.foreignDrop.push(k.id); } } confirmContracts(true); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} });
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  if(G.camp&&!G.camp.done&&!G.camp.focus)G.camp.focus='balance';
  if(foreignOpen()&&foreignOf(u).length<4&&dobj(G.day).w===2)try{ aiForeignFill(u); }catch(x){}
  if(rosterN(u)>ROSTER_MAX)try{ trimRoster(u,ROSTER_MAX); }catch(x){}
  G.medSet=true;
  const o=dobj(G.day); if(o.d===1){ G.rep=clamp((G.rep??40)+(G.rep<50?1:0),0,100); }
  /* 7월 1일: 하위권 구단이 단장을 바꾸며 연락해 오기도 한다 */
  if(o.m===7&&o.d===1&&!(G.jobs||[]).some(j=>!j.done)){ const st=standingsNow(); const t=team(st[st.length-1-ri(0,2)].tid); if(t.id!==u&&R()<clamp((G.rep-15)/80,.08,.6)){ const og0=gmOf(t.id), og=og0.name; gmExAdd(og0,t.id); try{ gmLoyalAI(t.id,og0,'fire'); }catch(e){} t.gm={...mkGM(t.id),name:'단장대행',interim:true};chron('fired',`${og} 단장 시즌 중 경질 · 하위권 성적`,null,t.id);chron('join','단장대행 취임 · 정식 후임 물색',null,t.id); wire('단장',`${tfull(t)}, ${og} 단장 시즌 중 경질`,{tid:t.id}); try{ news('리그',`${tshort(t.id)}, ${og} 단장 시즌 중 경질`,`최하위권으로 처진 ${tname(t.id)}이(가) 시즌 도중 ${og} 단장을 경질했습니다. 후임을 물색 중입니다.`,0); }catch(e){} jobOffer(t.id,true); } }
  /* 구단주 11-26 (카페 불꽃남자정대만): 야인 30일 이상이고 열린 제의가 없으면 매달 15일 하위권 구단이 쇄신을 이유로 연락한다. 확률은 명성 따라 20~70%.
     새 난수는 고정 씨앗(withRng)만 써서 주 R() 흐름은 그대로. 7월 1일 경로와 같은 날이 겹치지 않는다 */
  if(o.d===15&&G.day-(G.unemp.since??G.day)>=30&&!(G.jobs||[]).some(j=>!j.done)){ const ex=G.unemp.from;
    const ord=(period()==='season'||period()==='post')?standingsNow().map(x=>x.tid):(G.last&&G.last.order?G.last.order.map(x=>x.tid):G.teams.map(t=>t.id));
    const pool=ord.filter(tid=>tid!==u&&tid!==ex&&team(tid)&&!(gmOf(tid)||{}).interim).slice(-4);
    const [hit,pick]=withRng(rngHash('unempJob',G.year,o.m,G.rep),()=>[R()<clamp((G.rep-5)/80,.2,.7),R()]);
    if(hit&&pool.length)withRng(rngHash('unempJobGo',G.year,o.m),()=>{ const t=team(pool[Math.min(pool.length-1,Math.floor(pick*pool.length))]); const og0=gmOf(t.id), og=og0.name; gmExAdd(og0,t.id); try{ gmLoyalAI(t.id,og0,'fire'); }catch(e){} t.gm={...mkGM(t.id),name:'단장대행',interim:true};chron('fired',`${og} 단장과 결별 · 구단 쇄신`,null,t.id);chron('join','단장대행 취임 · 정식 후임 물색',null,t.id); wire('단장',`${tfull(t)}, ${og} 단장과 결별 · 쇄신`,{tid:t.id}); try{ news('리그',`${tshort(t.id)}, ${og} 단장과 결별`,`하위권에 머문 ${tname(t.id)}이(가) 구단 쇄신을 이유로 ${og} 단장과 결별했습니다. 야인 단장들에게도 연락하고 있다는 이야기가 나옵니다.`,0); }catch(e){} jobOffer(t.id,true); }); } } /* the whole hit branch (mkGM, jobOffer terms) draws from the seeded stream, never the main R() */
/* 자진 사임: 남은 계약 연봉은 받지 않는다. 계약 기간 중이면 명성이 조금 깎인다(시즌 중이면 더). 야인이 되어 다른 구단 제의를 기다린다 */
function resignGM(){ if(G.unemp)return '지금은 맡은 구단이 없습니다.'; const C=myCInit(); if(!C||C.tid==null)return '지금은 맡은 구단이 없습니다.'; const left=Math.max(0,C.y1-G.year); const mid=period()==='season'||period()==='post';
  const pen=(left>0?2:0)+(mid?3:0); G.rep=clamp((G.rep??50)-pen,0,100); try{ meInc('resign'); }catch(e){}
  const t=team(G.user); news('언론',`${tshort(G.user)} ${meName()?meName()+' ':''}단장 자진 사임`,`${mid?'시즌 도중 ':''}${tname(G.user)} 단장이 스스로 물러났습니다.${left>0?` 계약은 ${left}년 남아 있었습니다.`:''}`,-1);
  firedFlow(G.year,`${tname(G.user)} 단장직에서 스스로 물러났습니다.${left>0?` 남은 계약 ${left}년 치 연봉은 받지 않습니다.`:''}${pen?` 명성 하락${mid?'(시즌 도중 사임)':''}.`:''}`,'resign'); void t; return ''; }
function retireGM(){ if(!G.unemp)return; G.gameOver={y:G.year,msg:`${G.unemp.y}시즌 뒤 야인으로 지내다 단장 경력을 마쳤습니다.`}; }
/* 구단을 옮기면 '우리 경기' 기록(최근 경기·월별 성적·상세 경기)을 새 구단 것으로 다시 만든다. 리그 경기 기록(tl)에서 새 구단 경기만 꺼낸다(옛 구단 경기가 섞여 '승 1:2'처럼 보이던 문제) */
function userLogMetaFix(tid=G.user){ const S=G.sea; if(!S||!S.ulog)return; const pool=new Map(),seen=new Set();
  const key=(d,h,a,hs,as)=>[d,h,a,hs,as].join(':');
  const all=[...(G.games||[]),...(G.gamesOff||[])].filter(g=>g.home===tid||g.away===tid).sort((a,b)=>a.day-b.day||(a.gid!=null&&b.gid!=null?a.gid-b.gid:(a.dh||0)-(b.dh||0)));
  for(const g of all){ if(g.gid!=null&&seen.has(g.gid))continue; if(g.gid!=null)seen.add(g.gid); const k=key(g.day,g.home,g.away,g.hs,g.as),L=pool.get(k)||[];L.push(g);pool.set(k,L); }
  for(const x of S.ulog){ const L=pool.get(key(x.d,x.h,x.a,x.hs,x.as));if(!L||!L.length)continue;const i=x.gid==null?0:L.findIndex(g=>g.gid===x.gid);if(i<0)continue;const g=L.splice(i,1)[0];if(g.gid!=null)x.gid=g.gid;if(g.dh)x.dh=g.dh;if(g.rmk!=null)x.rmk=g.rmk;if(g.kind)x.k=g.kind; }
}
function userMonthRebuild(log){ const S=G.sea; if(!S)return;const cm=dobj(G.day).m,closed=G.day>=G.cal.end,by={};
  for(const x of log||S.ulog||[]){const o=dobj(x.d);if(/차전|결정전|시범|친선|연습|올스타/.test(x.k||'')||o.y!==S.y||!closed&&o.m>=cm)continue;const b=by[o.m]=by[o.m]||{w:0,l:0,t:0};b[x.res==='승'?'w':x.res==='패'?'l':'t']++;}
  S.months=Object.keys(by).map(Number).sort((a,b)=>a-b).map(m=>({m:m+'월',...by[m]}));S.mark={w:sum(S.months.map(x=>x.w)),l:sum(S.months.map(x=>x.l)),t:sum(S.months.map(x=>x.t))};
}
function userLogMigrate(){if(!G.sea)return;userLogMetaFix();const L=G.sea.tl?.[G.user],r=G.sea.rec?.[G.user],n=r?(r.w||0)+(r.l||0)+(r.t||0):0,old=sum((G.sea.months||[]).map(x=>(x.w||0)+(x.l||0)+(x.t||0)));
  if(G.cal&&G.day>=G.cal.end&&Array.isArray(L)&&L.length&&L.length>=Math.max(n,old)&&L.every(x=>Number.isFinite(x[5])))userMonthRebuild(L.map(x=>({d:x[5],res:x[0]>0?'승':x[0]<0?'패':'무'})));} /* 날짜가 없거나 일부만 남은 옛 로그로 이미 마감한 합계를 지우지 않는다. */
function userLogRebuild(tid){ const S=G.sea; if(!S)return; const L=((S.tl||[])[tid])||[];
  const seenBox=new Set(),boxes=[...(G.games||[]),...(G.gamesOff||[])].filter(g=>{const k=g.gid??JSON.stringify([g.day,g.home,g.away,g.hs,g.as,g.dh]);if(seenBox.has(k))return false;seenBox.add(k);return true;}).sort((a,b)=>(a.day??0)-(b.day??0)||(a.dh??0)-(b.dh??0)||(a.gid??0)-(b.gid??0)),usedBox=new Set();
  S.ulog=L.filter(z=>z[5]!=null).map(z=>{const r={d:z[5],h:z[3]?tid:z[4],a:z[3]?z[4]:tid,hs:z[3]?z[1]:z[2],as:z[3]?z[2]:z[1],res:z[0]>0?'승':z[0]<0?'패':'무',k:''},b=boxes.find(b=>!usedBox.has(b)&&b.day===r.d&&b.home===r.h&&b.away===r.a&&b.hs===r.hs&&b.as===r.as&&(z[8]==null||b.gid===z[8]));if(b)usedBox.add(b);const gid=z[8]??b?.gid,dh=z[9]??b?.dh;if(gid!=null){r.gid=gid;z[8]=gid;}if(dh){r.dh=dh;z[9]=dh;}return r;});
  { const P=G.ps; if(P&&P.order&&dobj((P.cur&&P.cur.days[0])||Object.values(P.resD||{})[0]||G.day).y===G.year){ const add=(k,hi,lo,v)=>{ if(!v||!v.p||(hi!==tid&&lo!==tid))return; v.d.forEach((d,i)=>{ const sc=v.p[i]; if(!sc||i>=v.p.length)return; const h=v.h[i], a=h===hi?lo:hi, hs=sc[0], as=sc[1], my=h===tid?hs-as:as-hs; S.ulog.push({d,h,a,hs,as,res:my>0?'승':my<0?'패':'무',k:`${ROUNDK[k.replace(/\d+$/,'')]||ROUNDK[k]} ${i+1}차전`}); }); };
    for(const [k,r] of Object.entries(P.res||{}))if(r)add(k,r[0],r[1],(P.days||{})[k]); for(const T of (P.tbRes||[]))add('tb',T.w,T.l,(P.days||{})['tb'+(T.pos-1)]); /* 순위 결정전도(검수 11-08) */ if(P.cur&&P.cur.pts)add(P.cur.round,P.cur.hi,P.cur.lo,{d:P.cur.days,h:P.cur.homes,p:P.cur.pts}); S.ulog.sort((x,y)=>x.d-y.d); } } /* 새 구단이 이미 치른 포스트시즌 경기도 달력·최근 경기에(검수 11-07) */
  userLogMetaFix(tid);userMonthRebuild(); /* 시즌 종료 때 이미 마감한 당월도 유지하고 실제 경기 ID·DH 차전을 복원한다(검수 11-18 #582·583). */
  { const mine=g=>g.home===tid||g.away===tid; const all=(G.games||[]).concat(G.gamesOff||[]); const seen=new Set(); const uniq=all.filter(g=>{ const k=g.gid??(g.day+':'+g.home+':'+g.away); /* 같은 날 같은 상대 두 경기(밀린 경기·더블헤더)는 경기 번호로 가른다(검수 11-09zs) */ if(seen.has(k))return false; seen.add(k); return true; }); G.games=uniq.filter(mine).sort((a,b)=>(b.day??0)-(a.day??0)).slice(0,25); G.gamesOff=uniq.filter(g=>!mine(g)&&g.day!=null&&dobj(g.day).y>=G.year-1).sort((a,b)=>a.day-b.day).slice(-300); /* 최근 경기 목록에 남은 지난 시즌 경기도 보관(검수 11-09zs) */ } /* 다른 구단 경기 상세는 버리지 않고 보관: 돌아오면 박스스코어가 되살아난다(검수 11-08) */ for(const g of G.games){ if(g.hs==null||g.as==null)continue; const my=g.home===tid?g.hs-g.as:g.as-g.hs; g.res=my>0?'승':my<0?'패':'무'; } /* 승패를 새 구단 기준으로(검수 11-07) */ G.res=null; }
/* 단장직 제의 요약: 맡기 전에 얼마나 어려운 팀인지(지금 순위·연봉 상한 대비·장기 부상·내년 연봉·구단주 성향) */
function jobBrief(tid){ const t=team(tid); const L=[]; const per=period(); const r=G.sea&&G.sea.rec&&G.sea.rec[tid];
  if((per==='season'||per==='post')&&r&&r.w+r.l>0){ const st=standingsNow(); L.push(`지금 ${tieRank(st,tid)}위(${r.w}승 ${r.l}패${r.t?` ${r.t}무`:''})`); } else L.push(`지난 시즌 ${G.last&&G.last.order?G.last.order.findIndex(o=>o.tid===tid)+1:'-'}위`);
  try{ const cap=capOf(sponSeason()), pay=capPay(tid); L.push(`선수 연봉 ${money(pay)} / 상한 ${money(cap)}(${pay>cap?'초과 '+money(pay-cap):'여유 '+money(cap-pay)})`); }catch(e){}
  const inj=playersOf(tid).filter(p=>(p.injOut||0)>=30).sort((a,b)=>b.injOut-a.injOut); L.push(inj.length?`장기 부상 ${inj.length}명(${inj.slice(0,3).map(p=>`${p.name} ${p.injOut}일`).join(', ')})`:'장기 부상 없음');
  try{ L.push(`내년 예상 연봉 총액 ${money(capPayNext(tid))}`); }catch(e){}
  L.push(`구단주 ${OWNER[t.owner]?OWNER[t.owner].label:''}${t.indie?' · 모기업 없음':''}`); return L; }
/* FA 기간에 구단을 옮기면: 전 구단 FA는 이제 '우리 FA'가 아니다. 다른 구단과 계약하면 보상은 전 구단이 받는다. 남은 명단과 효력이 끝난 제안을 알린다(사용자 제보 11-14: 보상 창 없이 '우리 제안은 밀렸습니다'만 떴다) */
function faSwitchNote(old,cancel){ const F=G.fa; if(!F||F.closed)return; F.prevU=old;
  const L=(F.pool||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null&&p.faFrom===old), C=(cancel||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null);
  if(!L.length&&!C.length)return;
  const a=L.length?`${tname(old)}에서 FA를 신청해 아직 계약하지 않은 선수 ${L.length}명:\n${L.map(p=>`· ${p.name}(${posLabel(p)}, ${p.age}세, ${p.faGrade}등급${p.ask?`, 요구 연 ${money(p.ask.annual)} ${p.ask.years}년`:''})`).join('\n')}\n\n이 선수들은 이제 우리 구단 FA가 아닙니다. 다른 구단과 계약하면 등급 보상(보상선수·보상금)은 원소속 ${tname(old)}이(가) 받습니다. 우리 구단이 영입하면 외부 FA 영입이 되어 ${tname(old)}에 보상해야 합니다.`:'';
  const b=C.length?`${tname(old)} 이름으로 낸 FA 제안 ${C.length}건은 이직으로 효력이 끝나 거둬들였습니다: ${C.map(p=>p.name).join(', ')}. 새 구단 조건으로 다시 제안하려면 FA 시장을 여세요.`:'';
  mail('운영팀',L.length?`전 소속 구단 FA ${L.length}명: 보상은 ${tshort(old)} 몫`:`FA 제안 ${C.length}건 효력 종료`,[a,b].filter(Boolean).join('\n\n'),{imp:true,kind:'FA',acts:[{l:'FA 시장',a:'goWork',v:'FA시장'}]}); }
function switchTeam(tid){ try{ gmClubMigrate(); }catch(e){} draftClubInit(); rchkInit(); champEventsInit(); const old=G.user,oldActive=!G.unemp,oldName=meName()||'단장';let oldNewGM=null; G.unemp0=!!G.unemp; /* 야인에서 부임: 사임 때 옛 구단에 남긴 스태프를 덮어쓰지 않는다 */ const faW=G.fa&&!G.fa.closed?{cancel:oldActive?Object.keys(G.fa.offers||{}).map(Number).filter(id=>G.players[id]&&G.players[id].team==null):[]}:null; /* FA 기간 이직: 거둬지는 제안을 먼저 적어 둔다(검수 11-14) */ if(G.spon)G.spon.press=G.pr?G.pr.press:50; /* 떠나는 구단 언론 지수를 초기화 전에 계약서에 남긴다(검수 11-07) */ const ot=team(old), nt=team(tid),previousGM=nt.gm; if(myCOver()){gmSeasonPayCapture(old,oldActive?null:ot.gm);gmSeasonPayCapture(tid,previousGM);} sponBeforeJoin(tid); if(oldActive)campInjLeave(old); try{ contractHandOff(old); }catch(e){} try{ if(G.franSel&&G.franSel[old]){ delete G.franSel[old]; _franC={k:null}; } }catch(e){} /* 떠난 구단은 AI가 맡아 프랜차이즈 지정이 자동으로(검수 11-17 #189) */ spendHandOff(old); /* 옛 구단에서 쓴 돈은 옛 구단이 내고, 새 구단 결산에 섞이지 않게 */ { const I=G.invT&&G.invT[tid]; if(I){ if(I.fy===fyNow()){ for(const k of Object.keys(SPEND_PAID))if(I[k]!=null)G.spend[k]=I[k]; } delete G.invT[tid]; } }
  champGiftHandOff(old);
  facMoveTeam(old,tid); /* 시설·공사·버스는 구단에 남는다: 떠나는 구단은 그대로 갖고, 가는 구단 것을 그대로 이어받는다 */
  /* 부상 방지 프로그램·병원 제휴·해외 스카우트망·전력분석 수준·영구결번도 구단 것이다: 옛 구단에 두고, 새 구단 것(처음이면 기본 수준)을 이어받는다 */
  { const O=G.orgT=G.orgT||{}; O[old]={med:G.med,intl:G.intl,data:G.data,acad:G.acad||null,retNos:G.retNos||[],capex:G.capex||null,truck:G.truck||null,coachX:G.unemp&&O[old]&&O[old].coachX?O[old].coachX:(G.coachX||[])}; /* 야인이면 사임 때 남겨 둔 보조 코치 */ const n=O[tid]; delete O[tid]; G.coachX=n&&n.coachX?n.coachX:[]; /* 보조 코치도 구단 것(검수 11-07) */ G.retNos=n&&n.retNos?n.retNos:[]; G._capexN=n?n.capex:null; G.truck=n&&n.truck?n.truck:null; /* 시설 투자 요청 제한·트럭 시위 이력도 구단 것 */ /* 영구결번도 그 구단 것 */
    { const W=G.fwatchT=G.fwatchT||{}; if(!(G.unemp&&W[old]))W[old]=G.fwatch||[]; G.fwatch=fwatchTeam(tid).map(w=>({...w})); delete W[tid]; if(G.fwAI)delete G.fwAI[tid]; const X=G.fwNoT=G.fwNoT||{}; if(!(G.unemp&&X[old]))X[old]=G.fwNo||[]; G.fwNo=X[tid]||[]; delete X[tid]; } /* 자동 관찰 제외 기록도 구단별(검수 11-09b) */ /* 외국인 관찰 명단·파악도는 구단 스카우트의 것(검수 11-08) */ G.med=n&&n.med?n.med:{prev:1,hosp:'none'}; G.acad=n&&n.acad?n.acad:null; /* 아카데미 제휴도 비용을 낸 구단 것(검수 11-09zza) */ G.intl=n&&n.intl?n.intl:{us:1,la:0,jp:0,tw:0,au:0}; G.data=n&&n.data?n.data:{lv:1}; }
  { const m=G.mgr[tid]; if(m&&m.act){ m.interim=true; m.sal=m.sal||150; } } /* AI 구단 감독대행은 부임하면 우리 대행과 같은 대행으로(정식 감독처럼 면담·경질되지 않게, 검수 11-07) */
  if(!G.unemp||!ot.gm||ot.gm.interim){ ot.gm=mkGM(old); ot.rel=60;oldNewGM=ot.gm; } /* 야인이던 때 전 구단은 이미 후임이 있다(검수 11-07) */ try{ stRaidSettle(); }catch(e){} /* 다른 구단이 낸 우리 스태프 영입 제안은 아직 옛 구단 단장일 때 정리: 그 구단으로 이직해도 스태프가 시장으로 새지 않게(검수 11-08) */ gmExAdd(previousGM,tid); nt.gm=null; const tr0=nt.trust; G.user=tid; try{ gmClubMigrate(); }catch(e){} try{ rmSnap(true); }catch(e){} /* 새 구단 선수 능력치 기록 시작 */ champAdopt(tid); nt.trust=55; nt.rel=50;
  { const K=G.clubT=G.clubT||{}; K[old]={goals:G.goals,mentor:oldActive?G.mentor:K[old]?.mentor,pr:G.pr,fy:sponSeason()}; } /* 구단주 시즌 목표·멘토 지정·팬/언론 여론은 그 구단 것: 같은 시즌에 돌아오면 이어받는다(검수 11-09zs) */ G.goals=null; G.policy=null; G.devProg=[]; try{ ovsHandOff(old,tid); }catch(e){ G.ovs=[]; } G.lineup={}; G.offers=[]; G.offerContact={}; /* 제안 연락 제한도 전 구단 것(검수 11-08c). 보드는 아래 draftClubLeave가 원구단에 남기고 새 구단 것을 복원합니다. */ G.tsug=null; const KB=G.clubT[tid]; delete G.clubT[tid]; const back=KB&&KB.fy===sponSeason()?KB:null; if(back&&!back.ai&&tr0!=null)nt.trust=tr0; /* ai: AI 구단 멘토만 적힌 기록(사람 단장이 떠나며 남긴 것이 아님) */ /* 같은 시즌에 돌아오면 그 구단 구단주 신뢰도 그대로(진행 중인 신구장 협상 결과가 바뀌지 않게, 검수 11-09zza) */ G.mentor=back&&back.mentor&&back.mentor.y===G.year?back.mentor:null;
  /* 캠프: 옛 구단 훈련 방향·시작 기록은 두고, 새 구단 캠프를 합류 시점 기준으로 이어받는다(방향은 기본 '균형', 결산 비교는 합류일부터) */
  G.camp=G.camp&&!G.camp.done?(B=>{ const f=B[tid]||'balance'; delete B[tid]; const S=Object.assign({},G.camp.snT||{},{[old]:{snap:G.camp.snap,join:G.camp.join}}), r=S[tid]; delete S[tid]; return {focus:f,done:false,snap:r?r.snap:campSnap(),join:r?r.join:G.day,byT:B,snT:S}; })(Object.assign({},G.camp.byT||{},G.camp.focus?{[old]:G.camp.focus}:{})):null; /* 같은 캠프 중 돌아온 구단은 그 구단에 남긴 방향을 되살린다(검수 11-09o) */
  /* 마무리캠프도 같은 방식: 옛 구단은 정해 둔 방향으로 캠프를 마치고(byT), 새 구단은 기본 방향·합류일 기준 시작 기록으로 이어받는다 */
  if(G.fcamp&&!G.fcamp.done&&G.fcamp.y===G.year){ const F=G.fcamp; const B=Object.assign({},F.byT||{},{[old]:F.focus}), fk=FCAMP[B[tid]]?B[tid]:'skill'; delete B[tid]; const S=Object.assign({},F.snT||{},{[old]:{snap:F.snap,join:F.join}}), r=S[tid]; delete S[tid]; G.fcamp={y:F.y,focus:fk,done:false,snap:r?r.snap:campSnap(),join:r?r.join:G.day,byT:B,snT:S}; /* 캠프 중 돌아오면 비교 기준은 처음 캠프 시작 기록(검수 11-09zs) */
    mail('코칭스태프',`마무리캠프 합류 (${dmd(KD(11,25))}까지)`,`${tname(tid)} 마무리캠프는 이미 진행 중입니다. 훈련 방향은 ${fk==='skill'?'기본(기술 훈련)으로':`전에 정해 둔 ${FCAMP[fk]}(으)로`} 이어지며, 성장 결산은 오늘(${dmd(G.day)}) 기준으로 비교합니다. 방향을 바꾸려면 아래에서 고르세요.`,{kind:'캠프',acts:Object.entries(FCAMP).map(([k,l])=>({l,a:'fcampSet',v:k}))}); }
  for(const e of (G.evs||[]))if(!e.done){ if(e.k==='fineFund')try{ fineFundAway(e.data||{}); }catch(x){} /* old club's players' fund: the new GM decides (review 11-24) */ if(e.k==='ovsback'){ const q=G.players[e.data&&e.data.pid]; if(q&&q.retAsk)try{ ovsBackAI(q); }catch(x){} } if(e.k==='sd2back'){ const q=G.players[e.data&&e.data.pid], o=e.data&&e.data.o; if(q&&o&&q.team===o.to)try{ sdBackDo(q,o,sdBackAI(q,o)); }catch(x){} } /* 2차 드래프트 복귀 결정 대기 중 이직: 옛 구단(이제 AI)이 한 번 정한다(검수 11-06) */ e.done=true; } /* 미결 해외 복귀 협상은 옛 구단(이제 AI)이 계약하거나 거절하고 닫는다 */ { const MK=G.mktT=G.mktT||{}, fy=sponSeason(); if(!G.unemp)MK[old]={fy,v:G.marketing}; const n=MK[tid]; G.marketing=n&&n.fy===fy?n.v:2000; delete MK[tid]; } /* 결산 뒤 겨울에 떠났다 돌아와도 다음 시즌 마케팅 설정을 이어받는다(검수 11-09x) */ /* 마케팅 예산도 그 구단 그해 설정: 떠난 구단 결산에 남고, 같은 해 돌아오면 이어받는다(검수 11-09h) */ G.pr=KB&&KB.pr?KB.pr:{fan:55,press:50,hist:[]};
  for(const p of Object.values(G.players)){ if(p.team===old)delete p.listed; }
  G.unemp=null; G.gameOver=null; G.stops=[]; champGiftAdopt(tid); if(G.contract&&G.contract.done)G.contract.tid=tid; if(G.day>G.cal.end&&G.rolled!==G.year)try{ cOptAsk(); }catch(e){} /* 정규시즌 뒤 부임: 새 구단(돌아온 구단 포함)의 아직 안 정한 구단 옵션을 다시 묻는다(검수 11-09zzb) */
  { const r=G.sea&&G.sea.rec&&G.sea.rec[tid], per=period(); G.gmJoin=r&&(per==='season'||per==='post'||G.rolled!==G.year)?{y:G.year,tid,w:r.w||0,l:r.l||0,t:r.t||0,psDone:!!(G.ps&&G.ps.done&&G.ps.finDay!=null&&dobj(G.ps.finDay).y===G.year)}:null; } /* 결산 전이면(한국시리즈 뒤 포함) 부임 시점 승패를 빼고, 가을야구가 끝난 뒤 부임했으면 그해 우승·준우승도 남의 것(검수 11-08) */ /* 부임 시점 승패: 단장 통산에서 뺀다 */
  /* 스태프는 구단에 남는다: 우리 스카우트·분석원은 옛 구단 몫으로, 새 구단의 스태프를 이어받는다 */
  try{ const L=stInit(); if(!(G.unemp0&&L[old]))L[old]={sc:G.scouts||[],an:anaList()}; stSync(old); const nl=L[tid]||stMakeTeam(nt); delete L[tid]; G.scouts=nl.sc; G.analysts=nl.an; }catch(e){} delete G.unemp0;
  /* 옛 구단에 묶인 계약·약속·진행 중인 일은 넘어오지 않는다 */
  { const O=G.sponT=G.sponT||{}; /* shortcut: 떠날 때 언론 지수로 이미지 조항 판단(AI 구단엔 언론 지수가 없음) */ O[old]=G.spon||null; G.spon=O[tid]||null; delete O[tid]; if(G.spon){ if(!(back&&back.pr)&&G.spon.press!=null&&G.pr)G.pr.press=G.spon.press; /* 돌아온 구단은 떠날 때 언론 논조를 이어받는다(이미지 조항 회피 방지, 검수 11-09i) */ G.spon.off=(G.spon.off||[]).filter(x=>x.exp>=G.day); /* 떠난 사이 만료된 제안은 버린다(검수 11-09i) */ } } /* 스폰서 계약도 구단 것: 떠나도 금액·기간·만료일 그대로 두고, 돌아오면 이어받는다 */
  G.capex=G._capexN||null; delete G._capexN; G.ivProm=[]; G.iv=null; G.stRaid=[]; G.stPo=null; gmPlanLeave(old); G.gmPlan={}; if(G.fa&&G.fa.pitch)G.fa.pitch={}; /* 전 구단에 온 FA 우선 제안은 이직하면 끝 */
  try{ leaveTeamState(old,!oldActive); compHandOff(old); }catch(e){ console.error(e); } campInjJoin(nt); if(G.fa&&G.fa.tgt)delete G.fa.tgt[tid]; /* 전임 구단주가 찍은 FA 웃돈(faTgt)은 사람 단장에게 넘어오지 않는다 */ if(faW)try{ faSwitchNote(old,faW.cancel); }catch(e){ console.error(e); } if(back&&!back.ai)for(const g of (G.grants||[]))if(g.vd&&g.st==='void'&&g.tid===tid){ g.st='open'; delete g.vd; } /* 지원금과 그 목적은 구단에 남는다: 같은 시즌 돌아오면 점검을 이어 간다(검수 11-09zzd) */ if((G.fanYrT||{})[tid])try{ fanOps(); }catch(e){} /* 돌아온 구단 팬 운영은 바로 이어서 청구·효과(검수 11-09j) */ /* 인터뷰 기사 대기열·동석 관람 건의 기회·공개 약속도 옛 구단 몫이다 */
  { const keep=G.bLocks&&G.bLocks[tid]; if(back&&back.goals&&back.goals.y===G.year)G.goals=back.goals; else try{ const per=period(); if(per==='pre'){ if(G.day>=G.cal.exh)goalsPreseason(`${tname(tid)} 부임에 맞춰 구단주께서 올 시즌 목표를 제시하셨습니다.`); } else if(per!=='off')setGoals(); }catch(e){} /* 개막 전 부임: 지난 개막 때 예상(G.proj)으로 정하지 않고 지금 예상으로, 개막 전 상의도 가능하게. 시범경기 전이면 시범경기 첫날 다른 단장처럼 받는다(검수 11-14) */ if(keep&&keep.fy===sponSeason())G.bLocks[tid]=keep; } /* 같은 시즌 같은 구단에 돌아오면 그때 확정한 예산 기준 그대로(검수 11-09h) */
  try{ userLogRebuild(tid); }catch(e){} try{ tbTakeSnap(); }catch(e){} G.relHist=[]; try{ relSnap(); }catch(e){} /* 최근 관계 변화는 새 구단 기준에서 다시 잰다(검수 11-09zs) */
  if(previousGM)chron('gm',`${previousGM.name}${previousGM.interim?' 임무 종료':' 단장 퇴임'} · ${oldName} 단장에게 업무 인계`,null,tid);if(oldActive)chron('gm',`${oldName} 단장 이직 · ${tname(tid)}으로 이동`,null,old);if(oldNewGM)chron('join',`${oldNewGM.name} 단장 취임 · 전임 ${oldName} 퇴임 후 선임`,null,old);addLog(`${tname(old)}을(를) 떠나 ${tname(tid)} 단장으로 취임했습니다.`); chron('join',`${oldName} 단장 취임${oldActive?' · '+tname(old)+'에서 이직':''}`,null,tid); try{ G.tgrow=[]; ovrSnap(); growSnap(); }catch(e){}
  mail('구단주실',`${tfull(nt)} 단장 취임`,`${tname(tid)} 단장으로 취임하셨습니다. 선수단과 코치진, 감독은 그대로 이어받습니다. 재정과 목표는 이 구단 기준으로 새로 시작합니다.\n${needText(tid)}`,{kind:'경력'}); }


/* ===== Salary-dump trades for draft picks (owner 11-26) =====
   A contending club squeezed against the cap (win/next plan, payroll >= 93% of the cap) sends an overpaid veteran (salary >= 5억, age >= 29, under contract,
   overpay x years >= 5억) plus its own next-draft pick to a rebuilding club with room (build plan, payroll + salary <= 88% of the cap, cash covers half the
   overpay) for a cheap depth player. Overpay x years >= 15억 brings a 1st-round pick, otherwise a 2nd. One dump per club per season, three per league
   season, weekly chance 20% per pair, seeded per club/day (never the main R()). Normal/hard only, never in world build; the user's club is not involved. */
function aiSalaryDump(){ if(WORLD_BUILD||SOFT()||!G.aiTruth)return 0; const y=G.year, cap=capOf(sponSeason()), L=G.lgTrades=G.lgTrades||[];
  if(L.filter(t=>t.y===y&&t.dump).length>=3)return 0; const done=new Set(L.filter(t=>t.y===y&&t.dump).flatMap(t=>[t.a,t.b])); let n=0;
  const AI=G.teams.filter(t=>t.id!==ME()&&!t.indie&&!done.has(t.id));
  for(const A of AI){ const pa=planOf(A); if(!(pa==='win'||pa==='next')||capPay(A.id)<cap*.93)continue;
    const Q=domestic(A.id).filter(q=>!q.ys&&!q.foreign&&!hasNtc(q)&&!mvRecent(q)&&q.sal>=500&&q.age>=29&&(q.yrs||0)>=1&&!(q.injOut>30)).map(q=>({q,over:Math.round((q.sal-marketSal(ovr(q)+pvShift(q)))*(q.yrs||1))})).filter(x=>x.over>=500).sort((a,b)=>b.over-a.over);
    if(!Q.length)continue; const {q,over}=Q[0], rd=over>=1500?1:2, pk=pkKey(rd,A.id,pkYear()); if(pkOwner(pkYear(),rd,A.id)!==A.id)continue;
    for(const B of AI){ if(B.id===A.id||done.has(B.id)||planOf(B)!=='build'||capPay(B.id)+q.sal>cap*.88||B.cash<over*.5)continue;
      if(!withRng(rngHash('salDump',G.day,A.id,B.id),()=>R()<.2))continue;
      const back=domestic(B.id).filter(r=>!r.ys&&!r.foreign&&!hasNtc(r)&&!mvRecent(r)&&r.sal<=150&&r.age>=24&&!r.prospect&&ovr(r)<52).sort((a,b)=>ovr(a)-ovr(b))[0]; if(!back)continue;
      tradeTerms(q,B.id); q.team=B.id; story(q,`트레이드로 ${tname(B.id)} 이적`,'move'); tradeTerms(back,A.id); back.team=A.id; story(back,`트레이드로 ${tname(A.id)} 이적`,'move'); delete q.aiListed; delete back.aiListed;
      pkSet(pk,B.id); const tr=mvTr(); mvLog('트레이드',q,A.id,B.id,'',0,tr); mvLog('트레이드',back,B.id,A.id,'',0,tr);
      L.unshift({y,d:G.day,a:B.id,b:A.id,ga:(B.gm||{}).id,gb:(A.gm||{}).id,ag:[q.id],bg:[back.id],an:[q.name,pkName(pk)+' 지명권'],bn:[back.name],dump:1}); if(L.length>60)L.length=60; try{ relTradeLog(L[0]); }catch(e){}
      wire('트레이드',`${tshort(B.id)}, ${tshort(A.id)}의 ${q.name}(연봉 ${money(q.sal)}, ${q.yrs}년 남음)을 받고 ${pkName(pk)} 지명권까지 얻었습니다. ${tshort(A.id)}은(는) ${back.name}을(를) 받고 연봉 부담을 덜었습니다.`,{tid:B.id,ref:q.id});
      done.add(A.id); done.add(B.id); n++; break; }
    if(L.filter(t=>t.y===y&&t.dump).length>=3)break; }
  return n; }
