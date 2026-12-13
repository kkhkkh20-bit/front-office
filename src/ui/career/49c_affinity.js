/* Club affinity and club rivals (84e). Words only in profiles; exact numbers only in the editor. */
const AFF_TIP='오래 뛴 구단, 우승을 함께한 구단, 지명받거나 키워 준 구단, 고향 구단은 좋아하고, 방출하거나 원치 않게 보낸 구단, 기회를 주지 않은 구단은 싫어합니다. 해가 지나면 옅어집니다.\n좋아하는 구단과는 연봉을 조금 덜 부르고 FA 때 더 끌립니다. 충성심과 프로 의식이 아주 높은 선수는 연봉 한도에 걸린 좋아하는 구단에 연봉을 깎고 남기도 합니다. 싫어하는 구단에는 더 부르고, 야망이 큰 선수는 시장가보다 더 부르기도 합니다.';
const RIV_TIP='같은 연고 도시·권역, 이어 온 맞대결, 막판 순위 경쟁, 가을야구 맞대결, 벤치 클리어링, 스타 선수의 이적, 한쪽이 크게 손해 본 트레이드가 쌓여 정해집니다. 오래된 일은 옅어집니다.\n라이벌 구단끼리는 트레이드 때 웃돈을 요구하고, 사이가 아주 뜨거우면 주전급이 오가지 않는 작은 거래는 하지 않습니다. 우리 구단과 AI 구단 모두 같은 규칙입니다.';
function affTeamsTxt(L){ return L.map(x=>esc(tshort(x.tid))).join(', '); }
/* one line for a person card / player sheet: 좋아하는 구단 · 싫어하는 구단 */
function affLineH(key){ if(!key||typeof affLikes!=='function')return ''; let A; try{ A=affLikes(key,2); }catch(e){ return ''; } if(!A.like.length&&!A.dis.length)return '';
  const s=[]; if(A.like.length)s.push(`좋아하는 구단: <b>${affTeamsTxt(A.like)}</b>`); if(A.dis.length)s.push(`싫어하는 구단: <b>${affTeamsTxt(A.dis)}</b>`);
  return `<div class="ps-s aff-line"><div class="eyebrow">구단 호감${hiI(AFF_TIP)}</div><p class="aff-l">${s.join(' · ')}</p></div>`; }
/* club page fact */
function rivFactH(tid){ if(typeof rivalsOf!=='function')return ''; let L=[]; try{ L=rivalsOf(tid,2); }catch(e){} const v=L.length?L.map(x=>`<button class="lnk" data-a="lteamGo" data-v="${x.tid}">${esc(tshort(x.tid))}</button>${x.sc>=RIV_HOT?' <small>숙적</small>':''}`).join(', '):'아직 없음';
  return fxFact(`라이벌${hiI(RIV_TIP)}`,v); }
/* club info (non-FM layout): the same rivals with the reasons */
function rivCardH(tid){ if(typeof rivalsOf!=='function'||tid==null)return ''; let L=[]; try{ L=rivalsOf(tid,2); }catch(e){}
  const body=L.length?`<ul class="riv-list">${L.map(x=>`<li><button class="lnk" data-a="lteamGo" data-v="${x.tid}">${esc(tshort(x.tid))}</button>${x.sc>=RIV_HOT?' <b>숙적</b>':''} <span>${esc(rivWhy(tid,x.tid).join(' · '))}</span></li>`).join('')}</ul>`:'<p>아직 라이벌 구단이 없습니다. 같은 연고, 막판 순위 경쟁, 가을야구 맞대결이 쌓이면 생깁니다.</p>';
  return csec(`라이벌 구단${hiI(RIV_TIP)}`,body); }
/* standings: a mark next to our rivals */
function rivMarkH(tid){ if(G.unemp||G.user==null||tid===G.user||typeof rivalsOf!=='function')return ''; let L=[]; try{ L=rivalsOf(G.user,2); }catch(e){ return ''; } const x=L.find(r=>r.tid===tid); if(!x)return '';
  let why=''; try{ why=rivWhy(G.user,tid).join(' · '); }catch(e){} return `<span class="riv-mk" title="${esc(why)}">라이벌</span>`; }
/* editor: exact hidden numbers (read-only) */
function affEditorH(p){ if(!p||typeof affOf!=='function')return ''; let m={}; try{ m=affOf('pl:'+p.id).m; }catch(e){} const C=Object.keys(m).map(k=>[+k,m[k]]).filter(x=>team(x[0])).sort((a,b)=>b[1]-a[1]);
  let R=[]; try{ const k='pl:'+p.id; R=Object.entries(G.rels||{}).filter(([pk])=>pk.split('|').includes(k)).map(([pk,e])=>{ const o=pk.split('|').find(x=>x!==k); let n=o; try{ const W=relWho().get(o); if(W&&W.n)n=W.n; }catch(x){} return [n,e.v]; }).sort((a,b)=>b[1]-a[1]).slice(0,12); }catch(e){}
  const cut=(()=>{ try{ const k=affPayCutK(p,p.team??p.faFrom); return k?`연봉 양보 가능 ${Math.round(k*100)}%`:''; }catch(e){ return ''; } })();
  return `<h3 class="edr-h">숨은 관계 값 <span class="small muted">(보기 전용, -100~100)</span></h3><div class="edr-aff"><p><b>구단 호감</b> ${C.length?C.map(([t,v])=>`${esc(tshort(t))} ${v>0?'+':''}${v}`).join(' · '):'없음'}${cut?` · ${cut}`:''}</p><p><b>인물 관계</b> ${R.length?R.map(([n,v])=>`${esc(n)} ${v>0?'+':''}${v}`).join(' · '):'없음'}</p></div>`; }
