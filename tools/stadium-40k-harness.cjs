/* 메가 구장(4만 석) 균형 측정: 같은 리그에서 한 구단 홈 관중을 시즌 단위로 돌려 초대형(3만)·메가(4만)·대형(2만5천)을 비교한다.
   팬층 큰 구단(시장 1.25·인기 1.35)과 작은 구단(시장 1.05·인기 1.0), 인기가 식는 경우(-0.15)를 본다. 승률 .500 고정, 시설 4단계, 표값 '보통'.
   수입 = 표값(1만4천원/명) + 매점(시설 단계) - 구장 유지비 차이. 분담금 차이를 연 순수입 차이로 나눠 회수 연수를 낸다(게임 금액 단위: 백만원).
   사용: node tools/stadium-40k-harness.cjs [시즌 수=12] (dist/engine.js 필요) */
const fs=require('fs'), path=require('path');
const ENGINE=path.join(__dirname,'..','dist','engine.js'); if(!fs.existsSync(ENGINE)){ console.error('bash build.sh --engine-out dist/engine.js 먼저'); process.exit(2); }
let seed=7; Math.random=()=>{ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const NY=+process.argv[2]||12; const oe=console.error; console.error=()=>{};
const run=new Function('NY','log','process',fs.readFileSync(ENGINE,'utf8')+`
G=null; buildWorld(); claimTeam(0,5); G.tut={done:true,step:99};
if(process.env.MX)NEWSTAD_GIGA.mx=+process.env.MX; if(process.env.UP)NEWSTAD_GIGA.up=+process.env.UP; if(process.env.CG)NEWSTAD.find(x=>x.k==='giga').cost=+process.env.CG; if(process.env.EK)NEWSTAD_GIGA.emptyK=+process.env.EK;
const c=G.cal, tid=1; /* AI 구단 하나를 측정(단장 이벤트 영향 없음) */
const Y0=G.year;
function sim(k,market,pop,fade){ const t=team(tid), S=stadOf(tid); t.market=market; t.pop=pop; S.lv={seat:4,fnb:4,prem:4,vis:4,turf:4}; S.price=1; S.proj=null; S.build=[]; stadXpReset(S); S.xdh=[]; S.xd=null; delete S.attStart;
  const o=NEWSTAD.find(x=>x.k===k); S.dome=false; newStadMegaSet(S,k); S.nk=k; S.ncap=o.cap; S.cap=o.cap+(stadPower(4)-2)*300; S.built=Y0;
  const out=[]; for(let y=0;y<NY;y++){ G.year=Y0+y; if(fade&&y===3)t.pop=pop-.15; G.sea.att={}; G.sea.hg={}; for(const x of G.teams)G.sea.rec[x.id]={w:0,l:0};
    const L=homeGames(tid,c.open,c.end); let i=0; for(const [d,a] of L){ G.sea.rec[tid]={w:Math.round(i/2)+5,l:Math.round(i/2)+5}; G.sea.rec[a]={w:20,l:20}; stadGame(d,tid,a); i++; }
    const A=G.sea.att[tid]; const occ=A.sum/A.cap; const rev=A.sum*TICKET*PRICE[1].m+A.sum*.0003*(stadPower(4)-2); const up=stadYr(S).up;
    out.push({y,avg:A.sum/A.n,occ,so:A.so/A.n,rev,up,emp:stadEmptyM(tid)});
    S.xd={y:G.year,occ:Math.floor(occ*1000)/1000,so:A.so,n:A.n}; S.xdh=(S.xdh||[]).concat(S.xd).slice(-5); }
  G.year=Y0; return out; }
const av=(L,f)=>L.reduce((s,x)=>s+f(x),0)/L.length;
const COST={big:NEWSTAD.find(x=>x.k==='big').cost,mega:NEWSTAD.find(x=>x.k==='mega').cost,giga:NEWSTAD.find(x=>x.k==='giga').cost};
const CASES=[['팬층 큰 구단(시장1.25·인기1.35)',1.25,1.35,0],['팬층 큰 구단, 4년차부터 인기 -0.15',1.25,1.35,1],['조건 겨우 채운 구단(시장1.05·인기1.15)',1.05,1.15,0],['팬층 작은 구단(시장1.05·인기1.0)',1.05,1.0,0]];
for(const [nm,mk,pp,fd] of CASES){ log('== '+nm+' · '+NY+'시즌');
  const R={}; for(const k of ['big','mega','giga']){ R[k]=sim(k,mk,pp,fd); const L=R[k], L3=L.slice(3);
    log('  '+k.padEnd(5)+' 경기당 '+Math.round(av(L,x=>x.avg)).toLocaleString()+'명 · 점유율 '+(av(L,x=>x.occ)*100).toFixed(1)+'% (개장효과 뒤 4년차~ '+(av(L3,x=>x.occ)*100).toFixed(1)+'%) · 매진 '+(av(L,x=>x.so)*100).toFixed(0)+'% · 분위기 '+av(L3,x=>x.emp).toFixed(3)+' · 연 입장+매점 '+Math.round(av(L,x=>x.rev))+' · 유지비 '+Math.round(av(L,x=>x.up))); }
  const pb=(a,b)=>{ const net=av(R[a],x=>x.rev-x.up)-av(R[b],x=>x.rev-x.up), dc=COST[a]-COST[b]; return '분담금 차 '+dc+' / 연 순수입 차 '+Math.round(net)+' → '+(net>0?(dc/net).toFixed(1)+'년(구단 실부담 30%면 '+(dc*.3/net).toFixed(1)+'년)':'회수 불가(적자)'); };
  log('  4만 vs 3만: '+pb('giga','mega')); log('  4만 vs 2만5천: '+pb('giga','big')); log('  3만 vs 2만5천: '+pb('mega','big')); }
`);
try{ run(NY,(...a)=>console.log(...a),process); }catch(e){ console.error=oe; console.log('실패: '+(e.stack||e).toString().slice(0,800)); process.exit(1); }
