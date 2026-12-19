/* 12-19 overseas managers (engine 89f): one line on a manager candidate card, the agency button that asks for candidates,
   and the adaptation stage on the current manager. Adaptation is shown as a stage word only. */
function ovmLine(m){
  const o=typeof ovmInfo==='function'?ovmInfo(m):null;
  if(!o)return '';
  return `<p class="ovm-line"><span class="pill acc">해외</span> ${esc(o.nat)} · ${esc(o.agc)} 소개${o.ask?` · 함께 올 코치 ${o.ask}명(${esc(o.clan.join(', '))})`:''} ${hiI('해외 출신 감독은 첫 시즌에 언어·문화 적응 기간이 있어 운영 능력이 조금 덜 나옵니다. 단계: 적응 준비 → 적응 중 → 거의 적응 → 적응 완료. 함께 온 코치도 첫 시즌에는 지도가 조금 덜 나오고, 감독이 떠나면 대부분 같이 떠납니다. 사단 없이 선임하면 감독이 서운해해 단장과의 관계가 조금 나빠집니다.')}</p>`;
}
function ovmAgcBtn(k){
  const why=ovmAskWhy(k);
  return `<button class="btn small" data-a="ovmAsk" data-v="${k}"${why?` disabled title="${esc(why)}"`:''}>감독 후보 소개</button>`;
}
/* the condition stays visible on the card (UI rule 2), in a few words */
function ovmAgcNote(k){
  const why=ovmAskWhy(k);
  if(!why)return ' · 감독 후보 소개 가능(시즌 1번)';
  if(/관계/.test(why))return ` · 감독 후보 소개는 관계 ${OVM.rel}부터`;
  if(/이미/.test(why))return ' · 감독 후보 소개는 다음 시즌';
  if(/자금/.test(why))return ' · 감독 후보 소개 자금 부족';
  return '';
}
Object.assign(A,{
  ovmAsk(k){ const r=ovmAsk(k); toast(r.msg); save(); render(); }
});
