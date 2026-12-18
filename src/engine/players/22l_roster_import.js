/* Clipboard / other-game tables. Only canonical workbook columns leave this adapter.
   Row IDs from another game are never player IDs here. No save / RNG / DOM access. */
// A file key is temporary draft metadata. It never identifies a player in a save.
const RS_PICTURE_KEY='사진 파일명';
const RS_IN_ALIAS={
  '현 구단 1군 시즌':'현구단등록시즌|현구단1군등록시즌|프랜차이즈시즌|래리버드시즌|franchiseseasons|clubseasons',
  '상대 타자 수':'타자수|상대타자|타자상대수|tbf|bf|battersfaced', '투수 사구':'피사구|pitcherhbp', '시즌 구종':'구종별 구사율|구종표|pitchmix|arsenal',
  '전역 월':'전역예정월|소집해제월|dischargemonth',
  '현 구단 입단 연도':'입단연도|현구단입단연도|현구단입단년도|입단년도|joinyear|clubjoinyear', '구단 상징':'상징|상징선수|구단상징선수|간판|간판선수|clubicon|faceoffranchise',
  '사진 파일명':'사진이름|사진번호|얼굴파일명|사진코드|선수사진코드|파일명|photoid|portraitfile|photofile|imagefile|filename|faceid',
  이름:'성명|선수|선수명|선수이름|name|player|playername|fullname',구단:'팀|구단명|팀명|소속|소속구단|소속팀|team|club|teamname|franchise',
  생년월일:'생일|생년일|출생일|birth|dob|birthdate|dateofbirth|birthday',포지션:'위치|주포지션|pos|position|primaryposition',
  투타:'투타유형|hand|tb|throwsbats',투구손:'투|투구|throw|throws|throwinghand',타격손:'타|타격|bat|bats|battinghand',
  등번호:'백넘버|배번|uniform|jersey|jerseynumber|jerseyno|number|no|uniformnumber|#',
  키:'신장|키cm|신장cm|height|heightcm|ht',몸무게:'체중|체중kg|몸무게kg|weight|weightkg|wt',
  국적:'국가|nat|nation|nationality|country',외국인:'외국인구분|foreign',등록:'등록구분|등록상태|선수구분|registration',학력:'edu|education',병역:'군복무|군필여부|병역상태|military','전역 연도':'전역년도|전역예정연도|제대연도|dischargeyear',
  '출신 학교':'학교|학교명|출신교|school',고향:'고향권역|출신지|출신지역|hometown',연봉:'연봉백만원|연봉만원|연봉만|연봉억원|연봉억|연봉원|salary|salarykrw|annualsalary|sal',잠재력:'pot|potential',
  컨택:'컨택트|contact|con',파워:'장타력|power|pow',선구안:'eye|discipline',주력:'speed|spd',수비:'defense|fielding|def',체력:'durability|vit',
  구위:'stuff|stf',제구:'제구력|control|ctl',스태미나:'스테미너|스태미너|stamina|sta',
  프로의식:'professionalism',야망:'ambition',충성심:'loyalty',다혈질:'temper',사기:'morale','평균 구속':'평균구속kmh|직구평균구속|velocity|fbvelocity|velocitykmh',
  구분:'시즌|시즌연도|연도|년도|연도별|year|season',경기:'경기수|출장|출장경기|출장경기수|등판|등판수|g|games|gp',타석:'pa',타수:'ab',안타:'h|hits','2루타':'2b','3루타':'3b',
  홈런:'hr',볼넷:'bb',삼진:'so|k|탈삼진',타점:'rbi',득점:'r',도루:'sb',도루실패:'cs',사구:'hbp',희생플라이:'sf',
  이닝:'ip|투구이닝',선발:'선발등판|선발경기|gs',승:'승리|w|wins',패:'패전|l|losses',세이브:'세|sv|saves',홀드:'홀|hld|hd|holds',피안타:'ha',피홈런:'hra',실점:'ra',자책점:'자책|er'
};
const RS_IN_NATIONS={
  USA:'미국',US:'미국','UNITED STATES':'미국',JPN:'일본',JP:'일본',JAPAN:'일본',TWN:'대만',TPE:'대만',TAIWAN:'대만',
  DOM:'도미니카공화국','DOMINICAN REPUBLIC':'도미니카공화국',VEN:'베네수엘라',CUB:'쿠바',MEX:'멕시코',
  CAN:'캐나다',AUS:'호주',PUR:'푸에르토리코',CHN:'중국',PAN:'파나마',COL:'콜롬비아',NED:'네덜란드'
};
const rsInNorm=v=>exlText(v).normalize('NFKC').replace(/[\s._()/\-]/g,'').toLowerCase();
const rsInColumns=()=>[...exlPlayerCols().filter(([k])=>!['id','del','photo','twpot'].includes(k)&&!k.startsWith('twr.')).map(c=>c[1]),
  '투구손','타격손',RS_PICTURE_KEY,'등록',...RS_MIL_COLS.map(c=>c[1]),RS_MONTH_COL[1],RS_FRAN_COL[1],RS_LEG_COL[1],RS_JOIN_COL[1],RS_ICON_COL[1],'특성',RS_STYLE_MODE[1],...rsStatCols().slice(3).map(c=>c[1]).filter(l=>l!=='역할')];
function rsInMap(header){
  const dict=new Map();
  for(const k of rsInColumns())for(const v of [k,...(RS_IN_ALIAS[k]||'').split('|')])if(v)dict.set(rsInNorm(v),k);
  for(const [s,n] of Object.entries(EXL_VS_LABEL))for(const [k,l] of Object.entries(EXL_VS_KEYS)){
    const short=({d:'2B',tr:'3B'})[k]||k, label=n+' 상대 '+l;
    for(const key of [n+'투수 상대 '+l,n+'투 '+l,n+'타자 상대 '+l,n+' 상대 피'+l,'vs'+s+short,short+'vs'+s,'vs'+s+'hp'+short,short+'vs'+s+'hp'])dict.set(rsInNorm(key),label);
  }
  return Array.from(header,h=>dict.get(rsInNorm(h))||'');
}
function rsInClubs(book){
  const C=book['구단'], h=C[0].map(exlText), clubs=[], byName=new Map();
  for(const row of C.slice(1)){
    const name=exlText(row[h.indexOf('구단명')]); if(!name)continue;
    clubs.push(name);
    for(const v of [name,row[h.indexOf('약칭')]])if(exlText(v)){
      const key=exlNameKey(v);
      byName.set(key,byName.has(key)&&byName.get(key)!==name?'':name);
    }
  }
  return {clubs,byName};
}
const rsInKey=(name,club,birth)=>JSON.stringify([exlNameKey(name),exlNameKey(club),exlDate(exlText(birth))]);
const rsRowKey=(h,r)=>rsInKey(r[h.indexOf('이름')],r[h.indexOf('구단')],r[h.indexOf('생년월일')]);
const rsInDate=v=>exlDate(exlText(v).replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3').replace(/년\s*|월\s*/g,'-').replace(/일$|\.$/,'').replace(/\s/g,''));
function rsInPos(v){
  const s=exlText(v).replace(/\s/g,'').toUpperCase();
  if(s==='CP'||s==='CL'||s==='마무리'||s==='마무리투수')return 'RP';
  if(Object.hasOwn(EXL_PIT_POS,s))return EXL_PIT_POS[s]||'P';
  return EDR_POS.find(k=>k===s||POSK[k]===s)||'';
}
function rsInHand(o){
  const v=(o.투타||'').toUpperCase().replace(/\s/g,'');
  if(/^[우좌]투[우좌양]타$/.test(v))return v;
  const pair=/^([RL우좌])[\/\-]?([RLSB우좌양])$/.exec(v);
  if(!pair&&v)return v;
  const side=x=>({R:'우',L:'좌',S:'양',B:'양'})[exlText(x).toUpperCase()]||exlText(x).replace(/[투타]$/,'');
  const th=side(pair?.[1]||o.투구손), bt=side(pair?.[2]||o.타격손);
  return th||bt?th+'투'+bt+'타':'';
}
/* Selective updates always match existing players. Never promote a typo to a
   new entry or trust an external numeric id. Keep unmapped fields untouched. */
const RS_IN_IDENTITY=['이름','구단','생년월일'];
function rsInPartialFields(mode){
  if(mode==='records')return rsStatCols().slice(3).map(c=>c[1]).filter(k=>k!=='역할');
  if(mode==='photos')return [RS_PICTURE_KEY];
  if(mode==='tenure')return [RS_FRAN_COL[1]];
  if(mode==='status')return ['등록','병역','전역 연도','전역 월','현 구단 1군 시즌'];
  if(mode==='pitch')return EXL_PITCH_COLS.map(c=>c[1]);
  if(mode==='mind')return EXL_PERSON_COLS.map(c=>c[1]);
  if(mode==='details')return [...EXL_PERSON_COLS,...EXL_PITCH_COLS,...exlRxCols(),...exlPxCols()].map(c=>c[1]);
  return null;
}
function rsInSuggestedMode(map){
  if(map.includes('포지션')&&map.includes('생년월일'))return 'merge';
  if(map.includes('경기')&&(map.includes('타석')||map.includes('이닝')))return 'records';
  for(const mode of ['status','details','photos'])if(rsInPartialFields(mode).some(k=>map.includes(k)))return mode;
  return 'merge';
}
function rsInFindPlayers(rows,h){
  const byName=new Map(), at=(r,k)=>exlText(r?.[h.indexOf(k)]);
  for(const r of rows.slice(1)){
    const name=at(r,'이름'), key=exlNameKey(name);
    if(!name)continue;
    if(!byName.has(key))byName.set(key,[]);
    byName.get(key).push({name,club:at(r,'구단'),birth:rsInDate(at(r,'생년월일')),pos:rsInPos(at(r,'포지션'))});
  }
  return byName;
}
function rsInSalaryUnit(label){
  const text=rsInNorm(label);
  return text.endsWith('백만원')?'million':/만(원)?$/.test(text)?'man':/억(원)?$/.test(text)?'eok':/(원|krw)$/.test(text)?'won':'';
}
function rsInSalary(v,unit){
  const clean=exlText(v).replace(/\s/g,'');
  const mix=/^(\d+)억(?:원)?((?:\d{1,3}(?:,\d{3})+|\d+))만(?:원)?$/.exec(clean);
  if(mix){
    const man=+mix[2].replace(/,/g,'');
    return man<10000?+mix[1]*100+man*.01:NaN;
  }
  const m=/^((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(백만원|만(?:원)?|억(?:원)?|원|KRW)?$/i.exec(clean);
  if(!m)return NaN;
  return +m[1].replace(/,/g,'')*({won:.000001,man:.01,eok:100}[rsInSalaryUnit(m[2])||unit]||1);
}
function rsInStatus(o){
  if(o.등록){
    const label=o.등록.replace(/\s/g,'').replace(/선수$/,'');
    o.등록=label==='정규'?'정식':label;
    if(!['육성','정식'].includes(o.등록))return '등록에는 정식 또는 육성을 적어 주세요.';
  }
  if(o.병역){
    const v=o.병역.replace(/\s/g,'');
    o.병역=({'상무':'상무 복무 중','현역':'현역 복무 중','상무복무중':'상무 복무 중','현역복무중':'현역 복무 중','사회복무':'사회복무 중','사회복무중':'사회복무 중','사회복무요원':'사회복무 중','사회복무요원복무중':'사회복무 중','복무완료':'군필'})[v]||o.병역;
    if(!RS_MIL.includes(o.병역))return '병역에는 '+RS_MIL.join(', ')+' 중 하나를 적어 주세요.';
    if((o['전역 연도']||o['전역 월'])&&!o.병역.endsWith('복무 중'))return '전역 연도와 월은 복무 중인 선수만 적어 주세요.';
  }
  if(o['전역 월'])o['전역 월']=o['전역 월'].replace(/월$/,'');
  if(o['현 구단 1군 시즌'])o['현 구단 1군 시즌']=o['현 구단 1군 시즌'].replace(/(?:시즌|년)$/,'').trim();
  if(o['전역 연도'])o['전역 연도']=o['전역 연도'].replace(/년$/,'');
  if(o['현 구단 입단 연도'])o['현 구단 입단 연도']=o['현 구단 입단 연도'].replace(/년$/,'').trim();
  return '';
}
/* Merge by club, name and full birthday, or replace exactly the listed clubs. Multiple
   distinct season lines for one player are legitimate. Reject conflicting player cells. */
function rsInPlan(book,rows,opt={}){
  const partial=rsInPartialFields(opt.mode), records=opt.mode==='records', enabled=new Set([...RS_IN_IDENTITY,...(partial||[])]);
  const map=(opt.map||rsInMap(rows[0]||[])).map(k=>!partial||enabled.has(k)?k:''), {clubs,byName}=rsInClubs(book), y=rsSettings(book).y;
  const P=book['선수'], H=P[0].map(exlText), S=book['기록'], SH=S[0].map(exlText), replace=!partial&&!!opt.replace;
  // Older drafts may lack optional roster columns. Extend the copy only
  // when the incoming table actually provides a value.
  for(const k of [RS_MONTH_COL[1],RS_FRAN_COL[1],RS_LEG_COL[1],RS_JOIN_COL[1],RS_ICON_COL[1]]){
    const at=map.indexOf(k);
    if(at>=0&&!H.includes(k)&&rows.some((r,i)=>i&&exlText(r[at])))H.push(k);
  }
  const seasonFields=[...EXL_VS_INPUT,EXL_SEASON_MIX];
  for(const [,k] of seasonFields)if(map.includes(k)&&!SH.includes(k))SH.push(k);
  const result={errors:[],items:[],add:0,edit:0,removed:0,records:0,clubs:[],warnings:[],empty:0,skipped:0}, error=(i,msg)=>result.errors.push((i?i+'행 · ':'')+msg);
  const keys=new Set();
  for(const k of map)if(k){
    if(keys.has(k))error(0,k+' 열이 두 번 연결됐습니다.');
    keys.add(k);
  }
  for(const k of partial?['이름']:['이름','생년월일','포지션'])if(!keys.has(k))error(0,k+' 열을 연결해 주세요.');
  if(partial&&!partial.some(k=>keys.has(k)))error(0,'선택한 방식으로 반영할 열을 하나 이상 연결해 주세요.');
  if(!partial&&!keys.has('구단')&&!opt.club)error(0,'구단 열을 연결하거나 한 구단을 선택해 주세요.');
  if(keys.has('투타')&&(keys.has('투구손')||keys.has('타격손')))error(0,'투타 또는 투구손·타격손 한 가지만 연결해 주세요.');
  if(rows.length<2||rows.length>10001)error(0,'첫 줄은 열 이름, 나머지는 1~10,000행으로 넣어 주세요.');
  if(result.errors.length)return result;
  const playersByName=partial?rsInFindPlayers(P,H):null;
  const source=map.indexOf('구단');
  if(opt.sourceClub&&source<0){ error(0,'원본의 구단 열을 먼저 연결해 주세요.'); return result; }
  const people=new Map(), touched=new Set(), ratings=[...Object.values(EDR_RL),'잠재력',...exlRxCols().map(c=>c[1])];
  const statKeys=SH.slice(3), statFields=statKeys.filter(k=>!['그해 구단','구분','역할','리그'].includes(k));
  for(let i=1;i<rows.length;i++){
    const r=rows[i]; if(!r?.some(exlText))continue;
    if(opt.sourceClub&&exlNameKey(exlText(r[source]))!==opt.sourceClub)continue;
    const line=i+1, fail=msg=>error(line,msg);
    if(r.slice(map.length).some(exlText)){ fail('열 이름보다 값이 많습니다. 구분 기호를 확인해 주세요.'); continue; }
    const o=Object.fromEntries(map.flatMap((k,n)=>k&&exlText(r[n])?[[k,exlText(r[n])]]:[]));
    if(partial&&!(records?statFields:partial).some(k=>o[k])){ result.empty++; continue; }
    const raw=o.구단||'';
    let name=cosmNameClean(o.이름), club=opt.club||(opt.teams?.get(exlNameKey(raw))??byName.get(exlNameKey(raw))), pos=rsInPos(o.포지션), birth=rsInDate(o.생년월일);
    if((!partial||raw||opt.club)&&!clubs.includes(club)){ fail('구단 ‘'+raw+'’을 연결해 주세요.'); continue; }
    // A selective update uses the name only to locate an existing row.
    // The name itself cannot be changed, even for autogenerated homonyms.
    if(!name||(!partial&&cosmNameErr(name))||name!==o.이름?.replace(/\s+/g,' ')){ fail(cosmNameErr(name)||'선수 이름을 확인해 주세요.'); continue; }
    if(partial){
      const found=(playersByName.get(exlNameKey(name))||[]).filter(x=>(!club||x.club===club)&&(!birth||x.birth===birth));
      if(found.length!==1){
        if(!found.length&&opt.onlyMatched){
          result.skipped++;
          if(result.skipped<=10)result.warnings.push(line+'행 · '+name+' 선수가 없어 건너뛰었습니다.');
          continue;
        }
        fail(found.length?name+' 동명이인이 있습니다. 구단이나 생년월일을 더 적어 주세요.':name+' 선수와 일치하는 행이 없습니다. 이름·구단·생년월일을 확인해 주세요.');
        continue;
      }
      ({name,club,birth,pos}=found[0]);
    }
    if(o[RS_PICTURE_KEY]){
      const file=o[RS_PICTURE_KEY];
      if(!H.includes(RS_PICTURE_KEY)||/[\\/:<>|]/.test(file)||file.length>180||!exlImageKey(file)){
        fail('사진 파일명에는 주소나 폴더 없이 파일 이름 또는 사진 번호만 적어 주세요.'); continue;
      }
    }
    const statusError=rsInStatus(o);
    if(statusError){ fail(statusError); continue; }
    if(!pos){ fail('포지션 ‘'+(o.포지션||'')+'’을 확인해 주세요.'); continue; }
    const d=/^(\d{4})-(\d\d)-(\d\d)$/.exec(birth), age=d?y-Number(d[1]):NaN;
    if(!d||age<16||age>45||+d[2]<1||+d[2]>12||+d[3]<1||+d[3]>new Date(Date.UTC(+d[1],+d[2],0)).getUTCDate()){
      fail('생년월일은 '+(y-45)+'~'+(y-16)+'년의 날짜로 적어 주세요.'); continue;
    }
    const hand=rsInHand(o);
    if(hand&&!/^[우좌]투[우좌양]타$/.test(hand)){ fail('투타를 확인해 주세요. 예) 우투좌타, R/L'); continue; }
    const isP=['P','SP','RP'].includes(pos);
    if(o.등번호)o.등번호=o.등번호.replace(/^#/,'').replace(/번$/,'');
    if(o.키)o.키=prfNorm('ht',o.키);
    if(o.몸무게)o.몸무게=prfNorm('wt',o.몸무게);
    if(o.외국인==='국내'||o.외국인==='내국인')delete o.외국인;
    if(o.외국인==='외국인')o.외국인='용병';
    if(o.외국인==='아시아쿼터')o.외국인='아시아';
    if(!o.외국인&&/^(대한민국|한국|KOR|KR|South Korea|Korea|Republic of Korea)$/i.test(o.국적))delete o.국적;
    if(o.국적){
      const nat=o.국적.toUpperCase();
      if(Object.hasOwn(RS_IN_NATIONS,nat))o.국적=RS_IN_NATIONS[nat];
    }
    if(o['그해 구단']){
      const original=exlNameKey(o['그해 구단']);
      o['그해 구단']=opt.teams?.get(original)||byName.get(original)||o['그해 구단'];
    }
    if(o.연봉){
      const val=rsInSalary(o.연봉,opt.salary||rsInSalaryUnit(rows[0][map.indexOf('연봉')]));
      if(!Number.isFinite(val)||val<0||val>EDR_SAL_MAX)fail('연봉과 금액 단위를 확인해 주세요.');
      o.연봉=String(Math.round(val));
    }
    for(const k of ratings)if(o[k]){
      const v=+o[k], hundred=opt.scale==='100';
      if(!Number.isFinite(v)||v<(hundred?0:20)||v>(hundred?100:80))fail(k+' 값이 '+(hundred?'0~100':'20~80')+' 범위를 벗어납니다.');
      else if(hundred)o[k]=String(edrR1(20+v*.6));
    }
    const fields=partial?Object.fromEntries(partial.map(k=>[k,o[k]])):{...o,이름:name,구단:club,생년월일:birth,포지션:pos,투타:hand};
    const key=rsInKey(name,club,birth), had=people.get(key), t=had||{name,club,birth,pos,line,fields:{},stats:new Map()};
    for(const k of H)if(fields[k]&&!['id','번호','사진'].includes(k)){
      if(t.fields[k]&&t.fields[k]!==fields[k])fail(name+'의 '+k+' 값이 '+t.line+'행과 다릅니다.');
      t.fields[k]=fields[k];
    }
    if(statFields.some(k=>o[k])){
      const st={...o,이름:name,구단:club,생년월일:birth,역할:isP?'투수':'타자',구분:o.구분||(records?opt.period||'통산':String(y-1)),리그:o.리그||'1군'};
      if(isP&&st.이닝)st.이닝=st.이닝.replace(/^([\d,]+)\s+([12])[\/⁄]3$/,'$1.$2').replace(/\s*⅓$/,'.1').replace(/\s*⅔$/,'.2').replace(/^([12])[\/⁄]3$/,'0.$1').replace(/^\./,'0.');
      for(const k of statFields)if(/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(st[k]))st[k]=st[k].replace(/,/g,'');
      if(/^(career|total|누계|합계|통산성적|통산기록)$/i.test(st.구분))st.구분='통산';
      st.구분=String(st.구분).replace(/\s*(?:년|시즌)$/,'');
      if(st.구분==='통산')st['그해 구단']='';
      else{
        // An exported season may contain a league total as well as each
        // club's split. Counting both would inflate the entire career.
        const total=/^(합계|소계|총계|총합|전체|TOT|TOTAL|\d+(?:개)?팀|\d+TM)$/i.test(exlText(st['그해 구단']).replace(/\s/g,''));
        const yr=rsInStatSeason(st,y);
        t.seasons??=new Map();
        if(t.seasons.has(yr)&&(total||t.seasons.get(yr)))fail(name+'의 '+st.구분+' 합계와 구단별 기록이 겹칩니다. 한쪽만 남겨 주세요.');
        t.seasons.set(yr,total);
        if(total)st['그해 구단']='';
      }
      if(isP){
        for(const [a,b] of [['안타','피안타'],['홈런','피홈런'],['득점','실점']])if(st[a]&&!st[b]){ st[b]=st[a]; delete st[a]; }
      }
      if(!st.경기||!(isP?st.이닝:st.타석))fail('기록을 넣을 때 경기와 '+(isP?'이닝':'타석')+'을 함께 적어 주세요.');
      if(opt.assist)for(const issue of rsAiStatIssues(st,isP))fail(name+' · '+st.구분+' · '+issue);
      const slot=rsInStatSlot(st,y);
      if(t.stats.has(slot))fail('같은 선수의 시즌·리그·구단 기록이 겹칩니다.');
      t.stats.set(slot,SH.map(k=>st[k]??''));
    }else if(records)fail('경기와 '+(isP?'이닝':'타석')+'을 넣어 주세요.');
    else if(had)fail(name+' 선수가 '+t.line+'행과 겹칩니다.');
    people.set(key,t); touched.add(club);
  }
  // A second preview may narrow an overlay to individual players. Keep every
  // seasonal line of a chosen player, and remove nobody outside the selection.
  if(partial&&opt.onlyKeys){
    touched.clear();
    for(const [key,t] of people){
      if(!opt.onlyKeys.has(key))people.delete(key); else touched.add(t.club);
    }
  }
  if(!people.size&&!result.errors.length&&!opt.allowEmpty)error(0,partial?'반영할 선수가 없습니다. 값이 비어 있는 행은 건너뜁니다.':'가져올 선수가 없습니다.');
  result.clubs=[...touched];
  if(result.errors.length)return result;
  const keep=(h,r)=>!replace||!touched.has(exlText(r[h.indexOf('구단')]));
  const players=[H.length===P[0].length?P[0]:H,...P.slice(1).filter(r=>keep(H,r))], index=new Map(), num=H.indexOf('번호');
  result.removed=P.length-players.length;
  let next=0;
  players.forEach((r,i)=>{
    if(!i)return;
    const key=rsRowKey(H,r);
    index.set(key,index.has(key)?null:i);
    if(/^\d{1,8}$/.test(exlText(r[num])))next=Math.max(next,+r[num]);
  });
  const stats=[SH,...S.slice(1).filter(r=>{
    if(!keep(SH,r))return false;
    const t=people.get(rsRowKey(SH,r));
    if(!t?.stats.size)return true;
    const old=Object.fromEntries(SH.map((k,j)=>[k,exlText(r[j])]));
    const changes=t.stats.get(rsInStatSlot(old,y));
    if(!changes){
      // A tagged total also conflicts with split lines entered in an earlier edit.
      if(t.seasons?.get(rsInStatSeason(old,y)))error(t.line,t.name+'의 '+old.구분+' 합계와 기존 구단별 기록이 겹칩니다. 구단별로 넣거나 기존 시즌 기록을 먼저 지워 주세요.');
      // A season line saved without its club (an earlier league total loses its tag on save) also conflicts with new split lines (QC 12-17).
      else if(old.구분!=='통산'&&!old['그해 구단']&&t.seasons?.get(rsInStatSeason(old,y))===false&&(old.역할||'')===(t.stats.size?[...t.stats.values()][0][SH.indexOf('역할')]:old.역할))error(t.line,t.name+'의 '+old.구분+' 구단별 기록이 이미 넣은 그해 합계와 겹칩니다. 기존 시즌 기록에 그해 구단을 적거나 먼저 지워 주세요.');
      return true;
    }
    if(opt.showHistory||opt.assist)(t.previous??=new Map()).set(changes,r);
    if(records)for(const k of statFields){
      const c=SH.indexOf(k);
      if(!exlText(changes[c]))changes[c]=r[c]??'';
    }
    return false;
  })];
  for(const [key,t] of people){
    const i=index.get(key);
    if(i===null){ error(t.line,'이름·구단·생년월일이 같은 선수가 여럿입니다.'); continue; }
    if(!i&&partial){ error(t.line,'기존 명단에 없는 선수입니다.'); continue; }
    const row=i?players[i].slice():H.map(()=>'');
    if(!i){ result.add++; row[num]=++next; row[H.indexOf('등록')]='정식'; }
    // An explicit pitch list from another complete snapshot is one unit. A
    // worksheet with just one correction still edits that single cell.
    if(opt.snapshot&&t.fields['구종 1']&&[...EXL_PITCH_HEADERS].every(k=>keys.has(k))){
      for(const k of EXL_PITCH_HEADERS)if(k!=='평균 구속'&&H.includes(k))row[H.indexOf(k)]='';
    }
    for(const [k,v] of Object.entries(t.fields))row[H.indexOf(k)]=v;
    // Only clear the previous pitch set on an explicit reset. Reject conflicting
    // instructions on the same input row rather than silently losing the edits.
    if(t.fields['구종 1']==='자동'){
      for(const k of EXL_PITCH_HEADERS)if(!['구종 1','평균 구속'].includes(k)&&H.includes(k)){
        if(t.fields[k]){ error(t.line,'구종 1이 자동이면 나머지 구종과 완성도·비율을 비워 주세요.'); break; }
        row[H.indexOf(k)]='';
      }
    }else if(row[H.indexOf('구종 1')]==='자동'&&Object.keys(t.fields).some(k=>k!=='평균 구속'&&EXL_PITCH_HEADERS.has(k))){
      row[H.indexOf('구종 1')]='';
    }
    for(const k of ['전역 연도','전역 월']){
      if(t.fields.병역&&!t.fields.병역.endsWith('복무 중')&&H.includes(k))row[H.indexOf(k)]='';
      if(t.fields[k]&&!exlText(row[H.indexOf('병역')]).endsWith('복무 중'))error(t.line,'복무 중인 선수만 '+k+'을 적어 주세요.');
    }
    const changes=[];
    if(i&&(partial&&!records||opt.assist))for(let c=0;c<H.length;c++){
      const before=exlText(players[i][c]), after=exlText(row[c]);
      if(before!==after)changes.push({field:H[c],before,after});
    }
    if(!i&&opt.assist)for(const [field,after] of Object.entries(t.fields)){
      if(!RS_IN_IDENTITY.includes(field)&&field!=='포지션')changes.push({field:field==='연봉'?'연봉(백만원)':field,after});
    }
    if(opt.assist)for(const stat of t.stats.values()){
      const get=k=>exlText(stat[SH.indexOf(k)]);
      const old=t.previous?.get(stat), field=[get('구분'),get('리그')==='1군'?'':get('리그'),get('그해 구단')].filter(Boolean).join(' ');
      const summary=statFields.filter(k=>get(k)).map(k=>{
        const v=old&&exlText(old[SH.indexOf(k)]);
        return k+' '+(v&&v!==get(k)?v+' → ':'')+get(k);
      });
      changes.push({field,after:summary.join(' · ')});
    }
    if(i&&opt.snapshot&&partial&&!records&&!changes.length){
      result.unchanged=(result.unchanged||0)+1;
      continue;
    }
    if(i){ result.edit++; players[i]=row; }else players.push(row);
    stats.push(...t.stats.values()); result.records+=t.stats.size;
    if(opt.showHistory){
      result.history=[SH,...t.stats.values()];
      result.previous=[...t.stats.values()].map(r=>t.previous?.get(r)||null);
    }
    result.items.push({line:t.line,name:t.name,club:t.club,birth:t.birth,pos:t.pos,update:!!i,n:t.stats.size,changes});
  }
  if(result.unchanged)result.clubs=[...new Set(result.items.map(t=>t.club))];
  if(!result.items.length&&result.unchanged&&!result.errors.length)error(0,'선택한 항목이 기존 명단과 모두 같습니다. 다른 항목이나 시트를 선택해 주세요.');
  // Check the merged season, including retained cells and earlier club stints,
  // before offering a CSV or research result as an applicable edit.
  if(!result.errors.length&&people.size&&map.some(k=>seasonFields.some(c=>c[1]===k))){
    const groups=new Map(), cols=rsStatCols().map(([k,label])=>[k,SH.indexOf(label)]);
    const obs=cols.filter(([k,i])=>i>=0&&seasonFields.some(c=>c[0]===k));
    for(const row of stats.slice(1)){
      const key=rsRowKey(SH,row), t=people.get(key);
      if(!t?.stats.size)continue;
      const has=obs.some(([,i])=>exlText(row[i]));
      const values=Object.fromEntries(cols.flatMap(([k,i])=>i<0||!exlText(row[i])?[]:[[k,exlText(row[i])]]));
      const isP=values.role==='투수', total=values.kind==='통산';
      const label=t.name+' '+values.kind, h={y:values.kind==='올해'?y-1:+values.kind,lvl:['2군','퓨처스'].includes(values.lvl)?'퓨처스':'1군'};
      for(const [k,v] of Object.entries(values))if(/^\d+$/.test(v))h[exlStatKey(k)]=+v;
      if(has){
        const report=msg=>error(t.line,label+' · '+msg);
        h.impMatch=exlMatchData(values,isP,total,report);
        h.impMix=exlSeasonMix(values.mix,isP,total,report);
      }
      if(total)continue;
      if(!groups.has(key))groups.set(key,{isP,rows:[],line:t.line,check:false});
      const group=groups.get(key);
      group.rows.push({h,v:values,label}); if(has)group.check=true;
    }
    for(const g of groups.values())if(g.check){
      const msg=exlCheckMatches(g.rows,g.isP);
      if(msg)error(g.line,msg);
    }
  }
  if(!result.errors.length){
    result.sheets={...book,'선수':players,'기록':stats};
    if(opt.patch&&!rsSettings(book).origin)rsMarkOrigin(result.sheets);
  }
  return result;
}
/* A career table copied from a player profile usually contains no name, and
   its team column describes the season. Only the selected row supplies identity.
   Reject an explicit identity mismatch before constructing any changes. */
function rsHistorySubject(book,index){
  const P=book.선수,h=P[0],get=k=>exlText(P[index]?.[h.indexOf(k)]);
  const name=get('이름'),club=get('구단'),birth=rsInDate(get('생년월일')),pos=rsInPos(get('포지션'));
  if(!name||!club||!birth||!pos)return null;
  return {index,name,club,birth,pos,pitch:['P','SP','RP'].includes(pos)};
}
function rsHistoryMap(header){
  const map=rsInMap(header);
  return map.includes('그해 구단')?map:map.map(k=>k==='구단'?'그해 구단':k);
}
function rsHistoryPlan(book,index,rows,opt={}){
  const who=rsHistorySubject(book,index), map=opt.map||rsHistoryMap(rows[0]||[]);
  if(!who)throw Error('선수의 이름·구단·생년월일·포지션을 먼저 채워 주세요.');
  const data=[[...RS_IN_IDENTITY,...(rows[0]||[])]];
  for(let i=1;i<rows.length;i++){
    const row=rows[i];
    if(!row?.some(exlText)){ data.push([]); continue; }
    for(const [j,k] of map.entries()){
      const v=exlText(row[j]);
      if(!v)continue;
      if(k==='이름'&&exlNameKey(v)!==exlNameKey(who.name)||k==='생년월일'&&rsInDate(v)!==who.birth||k==='구단'&&exlNameKey(v)!==exlNameKey(who.club))
        throw Error((i+1)+'행 · '+k+' 정보가 '+who.name+' 선수와 다릅니다. 다른 선수의 행을 확인해 주세요.');
    }
    data.push([who.name,who.club,who.birth,...row]);
  }
  return rsInPlan(book,data,{mode:'records',period:opt.period,showHistory:true,map:[...RS_IN_IDENTITY,...map.map(k=>RS_IN_IDENTITY.includes(k)?'':k)]});
}
function rsInStatSeason(o,y){
  return (o.구분==='올해'?y-1:o.구분)+'|'+(o.리그==='2군'?'퓨처스':o.리그||'1군');
}
function rsInStatSlot(o,y){
  if(o.구분==='통산')return '통산';
  return JSON.stringify([o.구분==='올해'?String(y-1):o.구분,o.리그==='2군'?'퓨처스':o.리그||'1군',o['그해 구단']||o.구단]);
}
/* Roster numbers identify rows within a workbook. They are neither engine IDs nor
   jersey numbers. Folder hints and explicit jersey numbers must agree with the name. */
function rsPictureTargets(book){
  const targets=new Map();
  for(const [sheet,kind] of [['선수','p'],['스태프','f'],['구단','c'],[RS_SHEET,'m']]){
    const rows=book?.[sheet]||[], h=rows[0]?.map(exlText)||[];
    const c=h.indexOf(kind==='m'?'값':kind==='c'?'로고':'사진');
    if(c<0)continue;
    for(let i=1;i<rows.length;i++){
      const row=rows[i], get=k=>exlText(row?.[h.indexOf(k)]), key=kind+i;
      if(kind==='m'&&get('항목')!==RS_KEYS.logo)continue;
      const name=kind==='m'?'리그 로고':kind==='c'?get('구단명'):get('이름');
      if(!name)continue;
      const club=kind==='c'?name:get('구단'), num=get('번호'),no=get('등번호'),birth=get('생년월일');
      const label=[name,kind==='c'?'구단 로고':club,kind==='f'?get('보직'):get('포지션'),birth,no?'#'+no:'',num?'번호 '+num:''].filter(Boolean).join(' · ');
      const file=exlText(row[c]), alias=kind==='p'?exlImageKey(get(RS_PICTURE_KEY)):'';
      targets.set(key,{key,kind,sheet,i,c,name,birth:rsInDate(birth),abbr:kind==='c'?get('약칭'):'',label,club,num,no,file,alias,has:!!file&&!EXL_IMAGE_OFF.includes(file)});
      // Wordmark and symbol (owner QC 12-18): optional club targets. A missing
      // column is added when a picture is applied (rsPictureColumn).
      if(kind==='c')for(const [part,col] of LOGO_PARTS){
        const pc=h.indexOf(col), pf=pc<0?'':exlText(row?.[pc]);
        targets.set(key+part,{key:key+part,kind,part,col,sheet,i,c:pc,name,birth:'',abbr:get('약칭'),label:name+' · '+col,club,num:'',no:'',file:pf,alias:'',has:!!pf&&!EXL_IMAGE_OFF.includes(pf)});
      }
    }
  }
  // Overseas clubs (owner QC 12-18): emblem, wordmark and symbol of each 해외구단 row.
  const O=book?.해외구단||[], oh=O[0]?.map(exlText)||[];
  for(let i=1;i<O.length;i++){
    const row=O[i], get=k=>exlText(row?.[oh.indexOf(k)]), name=get('구단명')||get('기본 이름');
    if(!name)continue;
    for(const [part,col] of [['','로고'],...LOGO_PARTS]){
      const pc=oh.indexOf(col), pf=pc<0?'':exlText(row?.[pc]), key='o'+i+part;
      targets.set(key,{key,kind:'c',ov:true,part,col,sheet:'해외구단',i,c:pc,name,base:get('기본 이름'),birth:'',abbr:get('약칭'),
        label:name+' · '+(part?'해외 '+col:'해외 구단 로고'),club:name,num:'',no:'',file:pf,alias:'',has:!!pf&&!EXL_IMAGE_OFF.includes(pf)});
    }
  }
  return targets;
}
/* The sheet column a picture target writes to; a logo-part column is added on first use. */
function rsPictureColumn(book,t){
  if(t.c>=0)return t.c;
  const H=book[t.sheet][0], at=H.map(exlText).indexOf(t.col);
  if(at>=0)return at;
  H.push(t.col);
  return H.length-1;
}
function rsPicturePlan(book,paths,opt={}){
  const targets=rsPictureTargets(book), {byName}=rsInClubs(book), all=[...targets.values()];
  const aliases=new Set(all.map(x=>x.alias).filter(Boolean));
  const items=paths.map((path,index)=>{
    const q=pbParse(path), {dirs,base}=exlFileParts(path), k=exlNameKey(base), lf=exlLogoFile(base);
    const folder=dirs.slice().reverse().find(d=>byName.has(d));
    const hinted=folder!==undefined?byName.get(folder):'';
    // Flat file pickers lose folder names. Accept an exact, unique staff
    // or club name too, but leave cross-kind names for a manual choice.
    const kind=opt.kind||(dirs.some(d=>EXL_LOGO_DIR.test(d))?'c':dirs.some(d=>EXL_STAFF_DIR.test(d))?'f':
      dirs.some(d=>/^(사진|선수\s*사진|선수|players?|photos?)$/i.test(d))||q.bare!=null||q.no!=null?'p':'');
    const list=all.filter(t=>t.kind!=='m'&&(!kind||t.kind===kind)&&(!opt.club||t.club===opt.club)&&(folder===undefined||t.club===hinted));
    const exact=list.filter(t=>t.has&&exlImageRef(t.file)===exlImageRef(path));
    const fileKey=exlImageKey(path), named=(!kind||kind==='p')&&aliases.has(fileKey);
    const cands=named?list.filter(t=>t.alias===fileKey):exact.length?exact:list.filter(t=>{
      if(t.kind==='c'){
        const nk=lf.part?exlNameKey(lf.name):k;
        return (t.part||'')===lf.part&&(t.ov?[t.name,t.base,t.abbr].some(v=>v&&exlNameKey(v)===nk):t.club===byName.get(nk));
      }
      if(q.birth)return t.kind==='p'&&t.birth===q.birth&&exlNameKey(t.name)===exlNameKey(q.name);
      if(t.kind==='p'&&q.bare!=null)return /^\d+$/.test(t.num)&&+t.num===q.bare;
      if(t.kind==='p'&&q.no!=null)return t.no!==''&&+t.no===q.no&&exlNameKey(t.name)===exlNameKey(q.name);
      return exlNameKey(t.name)===k;
    });
    return {path,index,kind,named,choices:cands.map(t=>t.key),key:cands.length===1?cands[0].key:''};
  });
  // Do not select either of two competing files until the maker chooses one.
  const seen=new Map();
  for(const it of items)if(it.key){
    if(seen.has(it.key)){ const prev=seen.get(it.key); prev.conflict=it.conflict=true; prev.key=it.key=''; }
    else seen.set(it.key,it);
  }
  return {targets,items};
}
function rsPictureStatus(plan,replace=false){
  const seen=new Set(), conflicts=new Set(), rows=[];
  for(const it of plan.items)if(it.key&&!it.skip&&!it.error){
    if(seen.has(it.key))conflicts.add(it.key);
    seen.add(it.key);
  }
  const counts={ok:0,kept:0,choose:0,none:0,duplicate:0,error:0,skip:0};
  for(const it of plan.items){
    const target=plan.targets.get(it.key);
    const status=it.skip?'skip':it.error?'error':!target?(it.choices.length||it.conflict?'choose':'none'):
      conflicts.has(it.key)?'duplicate':!replace&&target.has?'kept':'ok';
    counts[status]++;
    rows.push({it,target,status});
  }
  return {counts,rows};
}

/* Creator worksheets are partial overlays, never complete rosters. Names, teams
   and birthdays are prefilled. A row with no edits is safe to leave in place. */
const RS_IN_TASKS=[['선수 추가','merge'],['타자 기록','records'],['투수 기록','records'],['등록·병역','status'],['구종·성격','details'],['사진 연결','photos']];
function rsInWorkBook(book,club=''){
  const P=book.선수, h=P[0], pos=h.indexOf('포지션'), cols=RS_IN_IDENTITY.map(k=>h.indexOf(k));
  const ids=[],bat=[],pit=[];
  for(const row of P.slice(1)){
    if(!exlText(row?.[cols[0]])||(club&&exlText(row[cols[1]])!==club))continue;
    const key=cols.map(i=>row[i]??'');
    ids.push(key);
    (['P','SP','RP'].includes(rsInPos(row[pos]))?pit:bat).push(key);
  }
  const base=[...RS_IN_IDENTITY,'구분','경기'], copy=rows=>rows.map(r=>r.slice());
  const stat=(L,a,pitch=false)=>[[...base,...a.map(c=>c[1]),'볼넷','삼진','WAR','리그','그해 구단',
    ...EXL_VS_INPUT.filter(([k])=>pitch?!k.startsWith('vU'):k.startsWith('v')&&!k.endsWith('avg')).map(c=>c[1])],...copy(L)];
  return {
    '타자 기록':stat(bat,[...EXL_STAT_B,EXL_STAT_CS]),
    '투수 기록':stat(pit,[EXL_STAT_P[5],...EXL_STAT_P.filter(c=>c[0]!=='outs')],true),
    '등록·병역':[[...RS_IN_IDENTITY,...rsInPartialFields('status')],...copy(ids)],
    '사진 연결':[[...RS_IN_IDENTITY,RS_PICTURE_KEY],...copy(ids)],
    '구종·성격':[[...RS_IN_IDENTITY,...EXL_PERSON_COLS.map(c=>c[1]),...EXL_PITCH_COLS.map(c=>c[1])],...copy(ids)],
    '선수 추가':[[...RS_IN_IDENTITY,'포지션','투타','등번호','등록','병역','전역 연도','전역 월','현 구단 1군 시즌','학력','출신 학교','고향','키','몸무게','연봉','외국인','국적']],
    '사용법':[
      ['작업할 곳','사용 방법'],
      ['불러오기','작업하던 로스터에서 표 가져오기 → 표 파일 열기 → 작업한 시트 모두 → 변경 확인.'],
      ['대상',(club||'전체 구단')+' · '+rsSettings(book).y+'시즌. 이름·구단·생년월일은 그대로 두고 고칠 칸만 채우세요.'],
      ['기록','구분이 빈칸이면 1군 통산입니다. 경기와 타석 또는 이닝이 필요합니다. 이닝은 152.1, 152.2처럼 적으세요.'],
      ['좌우 상대',EXL_VS_HELP],
      ['시즌별 기록','한 선수의 줄을 복사해 구분에 시즌 연도를 씁니다. 통산에는 시즌별로 적은 1군 기록도 포함하세요.'],
      ['현 구단 1군 시즌',RS_FRAN_COL[2]],
      ['등록·병역','육성은 국내 단년 계약 및 연봉 1억 원 이하. 복무 중에는 전역 연도와 월을 적습니다. 전역 월을 비우면 6월입니다.'],
      ['사진 연결','사진 파일명에 735001 또는 735001.jpg처럼 적고 표를 적용한 뒤 사진 한꺼번에에서 원본 사진을 열어 주세요.'],
      ['구종·성격','성격은 3~20, 평균 구속은 km/h. 직구 외 구종은 최대 6개입니다. 완성도는 구위에서 ±20 이내입니다.'],
      ['선수 추가','이름·구단·생년월일·포지션이 필요합니다. 연봉 단위는 백만 원입니다. 1억 원은 100입니다.'],
      ['저장','작업용 표에는 원본과 사진이 들어 있지 않습니다. 새 게임용 파일은 로스터 편집 화면에서 따로 저장하세요.']
    ]
  };
}
function rsInWorkPlan(book,work){
  const result={errors:[],warnings:[],clubs:[],items:[],removed:0,add:0,edit:0,records:0,empty:0,skipped:0,parts:[]};
  const items=new Map(), clubs=new Set();
  let current=book;
  if(RS_IN_TASKS.reduce((n,[label])=>n+(work[label]?.length||1)-1,0)>10000){
    result.errors.push('한 번에 10,000행까지 처리합니다. 시트를 하나씩 선택해 주세요.'); return result;
  }
  for(const [label,mode] of RS_IN_TASKS){
    const rows=work[label];
    if(!(rows?.length>1))continue;
    const part=rsInPlan(current,rows,{mode,allowEmpty:true});
    for(const k of ['errors','warnings'])result[k].push(...part[k].map(msg=>label+' · '+msg));
    if(!part.sheets)continue;
    current=part.sheets;
    for(const t of part.items){
      const key=rsInKey(t.name,t.club,t.birth), before=items.get(key);
      if(before){ before.n+=t.n; before.changes.push(...t.changes); }
      else items.set(key,t);
      clubs.add(t.club);
    }
    if(part.items.length)result.parts.push(label+' '+part.items.length+'명');
    result.records+=part.records; result.empty+=part.empty;
  }
  result.items=[...items.values()]; result.clubs=[...clubs];
  result.add=result.items.filter(t=>!t.update).length; result.edit=result.items.length-result.add;
  if(!items.size&&!result.errors.length)result.errors.push('작성한 행이 없습니다. 이름·구단·생년월일 옆에 바꿀 값만 적어 주세요.');
  if(!result.errors.length)result.sheets=current;
  return result;
}
