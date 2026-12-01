/* ===== 해외 에이전시 (owner 12-01 "해외 대형 에이전시 만들고 에이전시 소개 선수 목록도 별도로") =====
   가상의 해외 에이전시 6곳(실제 회사 이름 아님). 해외 리그 공개 선수(wps·구단 선수단)마다 소속 에이전시가 해시로 정해진다: 그 나라 주력 에이전시가 먼저, 능력이 높을수록 대형 에이전시.
   - 소개: 매달 1일 에이전시마다 고객 몇 명을 우리 구단에 소개한다(1 + 관계/35, 대형 +1). 소개받은 선수는 스카우트가 못 찾았어도 영입 집중 목록에 '에이전시 소개'로 오른다(rfFound).
   - 미팅: 한 달에 한 번, 비용(대형 5천만·중형 3천만·소형 2천만)을 내고 관계 +8, 그 자리에서 고객 2명 소개.
   - 관계: 처음 15~35(해시). 소개받은 선수와 계약하면 +10(agcSigned).
   우리 구단만(AI는 외국인 후보 모형 그대로). 난수 없음. 세계 생성 중에는 하지 않는다 */
const AGC=[
  {k:'ns',n:'노스스타 스포츠 매니지먼트',reg:'us',tier:3,d:'미국 최대 규모. 빅리그와 트리플A 상위 선수를 많이 맡는다'},
  {k:'bl',n:'블루라인 베이스볼',reg:'us',tier:2,d:'미국 중형. 트리플A·더블A 유망주와 베테랑'},
  {k:'cb',n:'카리브 베이스볼 그룹',reg:'la',tier:2,d:'도미니카·베네수엘라·멕시코 출신과 멕시코리그 선수'},
  {k:'pb',n:'퍼시픽 브리지 에이전시',reg:'jp',tier:2,d:'일본 리그 선수와 일본 진출 외국인'},
  {k:'fm',n:'포모사 스포츠',reg:'tw',tier:1,d:'대만 리그 선수'},
  {k:'sc',n:'사우던크로스 스포츠',reg:'au',tier:1,d:'호주 리그와 아시아 각지 선수'}];
const AGC_COST={3:50,2:30,1:20};
const agcDef=k=>AGC.find(a=>a.k===k)||null;
function agcState(k){ G.agc=G.agc||{}; return G.agc[k]=G.agc[k]||{rel:15+Math.floor(u01('agcrel',k+':'+G.user)*21),intro:{},met:-99}; }
function agcOf(e){ if(!e)return null; const reg=WK.reg[e.lg]||'us', r=e.r||{}, v=e.P?((+r.stf||40)+(+r.ctl||40))/2:((+r.con||40)+(+r.pow||40)+(+r.eye||40))/3, h=u01('agcof',String(e.i));
  if(/호주/.test(String(e.na||''))&&h<.85)return 'sc'; /* 호주 국적은 사우던크로스(호주 리그가 해외 리그 목록에 없다) */
  const home=AGC.filter(a=>a.reg===reg), big=AGC.filter(a=>a.tier===3);
  if(v>=58&&h<.5)return big[0].k; if(home.length)return home[Math.floor(u01('agch',String(e.i))*home.length)].k; return h<.6?'ns':'bl'; }
function agcClients(k){ return rfRowsAll().filter(e=>agcOf(e)===k); }
function agcIntroduced(id){ for(const k in (G.agc||{}))if(G.agc[k].intro&&G.agc[k].intro[id]!=null)return k; return null; }
/* 소개: 아직 소개하지 않은 고객 중 해시 순서로 n명(같은 날 같은 결과) */
function agcIntro(k,n){ const st=agcState(k), L=agcClients(k).filter(e=>st.intro[e.i]==null&&!agcIntroduced(e.i)).sort((a,b)=>u01('agci',a.i+':'+G.year)-u01('agci',b.i+':'+G.year)).slice(0,n); for(const e of L)st.intro[e.i]=G.day; return L; }
function agcMonthly(){ if(WORLD_BUILD>0||G.unemp)return; const o=dobj(G.day); if(o.d!==1)return; const out=[]; for(const k in (G.agc||{})){ const I=G.agc[k]&&G.agc[k].intro; if(I)for(const id in I)if(G.day-I[id]>730)delete I[id]; } /* keep the save small: introductions older than two years drop off */
  for(const a of AGC){ const st=agcState(a.k), n=1+Math.floor(st.rel/35)+(a.tier===3?1:0); const L=agcIntro(a.k,n); if(L.length)out.push(`${a.n}: ${L.map(e=>`${e.n}(${OVL_LBL[e.lg]||e.lg} · ${typeof wpsPos==='function'?wpsPos(e):''} · ${e.a}세)`).join(', ')}`); }
  if(out.length)mail('스카우트팀',`해외 에이전시 소개 선수 ${out.length}곳`,`이번 달 해외 에이전시들이 소개한 선수입니다.\n\n${out.map(x=>'· '+x).join('\n')}\n\n스카우트 > 영입 집중에 '에이전시 소개'로 올렸습니다. 관계가 좋을수록 더 많이 소개합니다.`,{kind:'스카우트',acts:[{l:'에이전시 보기',a:'agcOpen',v:'1'}]}); }
function agcMeetWhy(k){ const a=agcDef(k); if(!a)return '없는 에이전시입니다.'; if(G.unemp)return '구단이 없습니다.'; const st=agcState(k), c0=AGC_COST[a.tier]; if(typeof spendable==='function'&&spendable(G.user)<c0)return `자금이 부족합니다. 미팅 비용 ${money(c0)}.`; if(G.day-st.met<30)return `${wpsJ(a.n,'과','와')}는 ${30-(G.day-st.met)}일 뒤에 다시 만날 수 있습니다.`; return ''; }
function agcMeet(k){ const why=agcMeetWhy(k); if(why)return {msg:why}; const a=agcDef(k), st=agcState(k), c=AGC_COST[a.tier]; ledgerMe('etc',c); st.met=G.day; st.rel=Math.min(100,st.rel+8); const L=agcIntro(k,2);
  addLog(`${wpsJ(a.n,'과','와')} 미팅(${money(c)}): 관계 ${st.rel}, 소개 ${L.length}명`); return {msg:`${wpsJ(a.n,'과','와')} 미팅했습니다(${money(c)}). 관계 ${st.rel}.${L.length?` ${L.map(e=>e.n).join(', ')}을(를) 소개받았습니다.`:' 더 소개할 고객이 없습니다.'}`}; }
/* 소개받은 선수와 계약하면 그 에이전시와 관계가 좋아진다(외국인 계약 경로에서 부른다) */
function agcSigned(id){ const k=agcIntroduced(id); if(!k)return; const st=agcState(k); st.rel=Math.min(100,st.rel+10); }
