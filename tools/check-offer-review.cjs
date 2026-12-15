const fs=require('node:fs'),path=require('node:path');const engine=fs.readFileSync(path.join(__dirname,'../dist/engine.js'),'utf8');
let rng=+(process.env.OFFER_REVIEW_SEED||7);const originalRandom=Math.random;Math.random=()=>{rng|=0;rng=rng+0x6D2B79F5|0;let t=Math.imul(rng^rng>>>15,1|rng);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
try{new Function(engine+`\nconst ok=(v,s)=>{if(!v)throw Error(s);};DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.day=G.cal.open+10;
const U=team(G.user),T=G.teams.find(t=>t.id!==G.user),own=domestic(G.user),other=domestic(T.id),target=own.find(p=>startersOf(G.user).has(p.id)&&!hasNtc(p))||own[0],a=other[5],b=other[6],protectedIds=new Set(other.slice(0,3).map(p=>p.id)),old=tval;
try{let targetValue=10,incoming=new Map([[a.id,6],[b.id,6]]);tval=function(t,p,dir){if(p.team===G.user)return p.id===target.id?targetValue:0;if(protectedIds.has(p.id))return 100;if(incoming.has(p.id))return t.id===G.user?incoming.get(p.id):2;return 0;};
 ok(!incomingOfferFair([a.id,b.id],[target.id]),'약한 두 명의 합으로 핵심 선수 한 명을 요구하면 안 됨');incoming=new Map([[a.id,9],[b.id,2]]);ok(incomingOfferFair([a.id,b.id],[target.id]),'가치와 핵심 대체 수준을 충족하는 2대1은 허용');incoming=new Map([[a.id,9.6]]);ok(!incomingOfferFair([a.id],[target.id]),'받는 쪽 평가의 과도한 손해 제안 차단');incoming=new Map([[a.id,10.5]]);
 /* 실제 전력 교환도 동급인 두 선수를 준비한다. tval 숫자만 같게 해서는 현재 전력 보완 규칙에서 정상 거절될 수 있다. */a.r={...target.r};a.isP=target.isP;a.pos=target.pos;a.role=target.role;a.age=target.age;G.history=[];worldReset();
 target.sal=a.sal;/* 무작위 월드에서 상대 구단 샐러리캡 여유보다 연봉이 크면 정당하게 제안을 못 만든다(캡 판정은 별도 점검) */G.offers=[];G.offSeen={};G.offerContact={};
 // Equal role, rating, age and pay give the AI no reason to swap even when the value test passes.
 ok(aiTradeReason(T,U,[a],[target])===null,'이유 없는 동급 교환');ok(!aiOfferFrom(T)&&!G.offers.length,'동급 교환 제안 금지');
 // Keep ratings and pay fixed, and ask for a younger asset outside the two-year lateral band.
 a.age=target.age+3;
 // The offer has to pass the other club's evaluation as well as the initial fairness check.
 targetValue=80;incoming.set(a.id,86.65);
 const reason=aiTradeReason(T,U,[a],[target]);
 ok(!!reason,'보강 근거 확인');
 if(!aiOfferFrom(T))throw Error('공정한 실제 제안 생성 '+JSON.stringify({aH:healthy(a),aYs:a.ys,aNtc:hasNtc(a),tH:healthy(target),tNtc:hasNtc(target),tJ:target.joinY,blk:offerBlockMsg({from:T.id,give:[a.id],get:[target.id]}),fair:incomingOfferFair([a.id],[target.id]),c1:offerContactOk(T.id),c2:offerContactOk(T.id,target.id)}));ok(G.offers.length===1,'양쪽 구단이 수락할 거래만 발송 '+JSON.stringify(aiTradePackage(T,U,[a.id],[target.id],0)));const offer=G.offers[0],message=G.mail.find(m=>m.oid===offer.id);ok(message&&JSON.stringify(message.pids)===JSON.stringify([...offer.give,...offer.get]),'제안 메일의 대상 ID 보존');ok(offer.reason===reason,'트레이드 제안 사유 보존');ok(offer.give.length===1&&offer.give[0]===a.id&&offer.get[0]===target.id,'단순하고 공정한 안');ok(!aiOfferFrom(T),'진행 중인 같은 구단 제안 중복 금지');answerOffer(offer.id,false);ok(JSON.stringify(message.pids)===JSON.stringify([...offer.give,...offer.get]),'종료 제안 메일의 대상 ID 유실');ok(!aiOfferFrom(T),'거절 직후 반복 금지');
 G.day+=21;
 ok(offerContactOk(T.id)&&!offerContactOk(T.id,target.id),'구단 21일·선수 45일 제한 구분');
 ok(!aiOfferFrom(T),'같은 선수 재요구 금지');
 G.day+=23;
 ok(!offerContactOk(T.id,target.id)&&!aiOfferFrom(T),'44일째 재접촉 금지');
 G.day++;
 ok(offerContactOk(T.id,target.id),'45일째 다른 조합 제안 가능');
 ok(offRejSeen(offer)&&!aiOfferFrom(T),'45일이 지나도 거절한 조합은 반복 금지');
 Object.assign(b,{r:{...a.r},isP:a.isP,pos:a.pos,role:a.role,age:a.age,sal:a.sal});
 incoming=new Map([[b.id,86.65]]);
 worldReset();
 ok(aiOfferFrom(T),'45일 뒤 다른 선수로 재접촉 허용');
 const again=G.offers[0];
 ok(again&&again.give[0]===b.id&&again.get[0]===target.id&&!offRejSeen(again),'새 조합의 실제 발송');

 const seed=JSON.stringify(target);const f=pitchDelivery(target);ok(f===pitchDelivery(target)&&JSON.stringify(target)===seed,'폼 조회는 선수 원본을 변경하지 않음');for(const delivery of Object.keys(DELIVERY_LABEL)){const p={...target,delivery};ok(pitchDelivery(p)===delivery,'저장된 폼 유지');}
 const counts={};for(let id=1;id<=1000;id++){const f=pitchDelivery({id});counts[f]=(counts[f]||0)+1;}ok(counts.submarine>=20&&counts.sidearm>=80,'사이드암·언더핸드의 고정 배정 다양성');
 console.log('트레이드·폼: 저가 2대1 차단·정당한 묶음 허용·이유 없는 동급 교환 차단·공정한 제안 생성·구단/대상 쿨다운·폼 복원 통과');
}finally{tval=old;}
`)();}finally{Math.random=originalRandom;}
