/* Club-level facts (founding, relocation, title years) are documented in docs/data/club-lore-sources-1124.json.
   People (legends, figures) are original fiction since the 12-04 legal-safety rework: never reuse a real player's number + years + totals, nickname or signature record. This immutable reference data never enters simulated records. */
const CLUB_LORE_CUTOFF=2025;
/* First season buildWorld simulates (the 2025 regular season, no postseason: history champ stays null).
   Its results belong to the sim, so the lore never claims a title or a series result for it or later (bug 12-04). */
const CLUB_LORE_SIM_FROM=2025;
const CLUB_LORE={
  0:{since:1982,root:'1982년 원년 구단에서 출발 · 1990년 코메츠로 새 출발',region:'서울·수도권',identity:'서울의 원년 구단으로, 긴 기다림 끝에 다시 우승 시대를 연 팀.',fans:'잠실을 가득 채우는 응원과 세대를 잇는 서울 팬층.',
    titles:[{y:1990,kind:'ks'},{y:1994,kind:'ks'},{y:2023,kind:'ks'}],
    events:[{y:1982,text:'서울을 연고로 원년 리그 참가.'},{y:1990,text:'코메츠로 새 출발한 해 첫 한국시리즈 우승.'},{y:1994,text:'두 번째 우승으로 서울의 전성기 완성.'},{y:2023,text:'29년의 기다림 끝에 한국시리즈 정상 복귀.'}],
    legends:[
      {id:'lore:SC:41',retiredNo:true,name:'하진묵',no:26,pos:'투수',career:'서울 1987–2002 · 2002년 은퇴',summary:'선발과 불펜을 가리지 않고 두 번의 우승 마운드를 지킨 베테랑.',events:[{y:1990,text:'선발 로테이션의 한 축으로 첫 우승에 힘을 보탬.'},{y:1994,text:'불펜 맏형으로 두 번째 우승의 뒷문을 맡음.'},{y:2003,text:'은퇴 이듬해 26번 영구결번 지정.'}]},
      {id:'lore:SC:33',retiredNo:true,name:'권도해',no:27,pos:'외야수',career:'코메츠 2005–2021 · 2021년 은퇴',summary:'한 구단에서만 2,000안타를 넘긴 꾸준함의 상징.',events:[{y:2005,text:'코메츠에서 프로 생활 시작.'},{y:2014,text:'외야수 골든글러브 수상.'},{y:2021,text:'열일곱 시즌을 한 구단에서 마치고 은퇴.'},{y:2023,text:'은퇴식과 함께 27번 영구결번.'}]}
    ]},
  1:{since:1982,root:'1982년 창단 · 1985년 서울 이전 · 1999년 하운즈 출범',region:'서울·수도권',identity:'원년 우승의 뿌리 위에 끈질긴 승부와 야수 육성을 이어 온 팀.',fans:'서울 더비와 가을 승부에 강한 자부심을 가진 팬층.',
    titles:[{y:1982,kind:'ks'},{y:1995,kind:'ks'},{y:2001,kind:'ks'},{y:2015,kind:'ks'},{y:2016,kind:'ks'},{y:2019,kind:'ks'}],
    events:[{y:1982,text:'창단 첫해 원년 한국시리즈 우승.'},{y:1985,text:'대전에서 서울로 연고 이전.'},{y:1999,text:'하운즈 이름으로 새 출발.'},{y:2001,text:'강타선을 앞세워 세 번째 우승.'},{y:2019,text:'2015·2016년에 이어 통산 여섯 번째 우승.'}],
    legends:[
      {id:'lore:SH:21',name:'반태호',no:17,pos:'투수',career:'하운즈 전신 1982–1992 · 1992년 은퇴',summary:'원년 우승 마운드의 에이스이자 긴 재활을 딛고 돌아온 투수.',events:[{y:1982,text:'원년 선발진을 이끌며 첫 우승에 기여.'},{y:1988,text:'두 시즌의 재활 끝에 마운드 복귀.'},{y:1992,text:'열한 시즌의 프로 생활 마감.'}]},
      {id:'lore:SH:18',name:'마성진',no:25,pos:'3루수',career:'하운즈 계보 1996–2011 · 2012년 은퇴',summary:'장타력과 중심 타선의 무게감으로 전성기를 이끈 타자.',events:[{y:1996,text:'입단 첫해부터 중심 타선에 합류.'},{y:2001,text:'4번 타자로 세 번째 우승에 기여.'},{y:2004,text:'3루수 골든글러브 수상.'},{y:2012,text:'프로 선수 생활 마감.'}]}
    ]},
  2:{since:2000,root:'2000년 인천 구단 창단 · 2021년 시걸스로 새 출발',region:'인천·수도권',identity:'인천의 왕조와 새 운영 시대의 우승을 함께 잇는 팀.',fans:'문학의 장타와 가을야구를 사랑하는 항구 도시 팬층.',
    titles:[{y:2007,kind:'ks'},{y:2008,kind:'ks'},{y:2010,kind:'ks'},{y:2018,kind:'ks'},{y:2022,kind:'ks'}],
    events:[{y:2000,text:'인천을 연고로 프로 리그 참가.'},{y:2007,text:'첫 한국시리즈 우승, 이듬해에도 정상 수성.'},{y:2010,text:'4년 동안 세 차례 우승하며 왕조 구축.'},{y:2018,text:'통산 네 번째 한국시리즈 우승.'},{y:2021,text:'시걸스 이름으로 새 운영 시대 시작.'},{y:2022,text:'새 이름으로 첫 우승, 계보 통산 다섯 번째 우승.'}],
    legends:[
      {id:'lore:IS:36',name:'여상민',no:44,pos:'1루수·외야수',career:'인천 2003–2017 · 2017년 은퇴',summary:'큰 경기의 한 방으로 가을의 상징이 된 중심 타자.',events:[{y:2003,text:'인천 구단 입단.'},{y:2008,text:'한국시리즈 결승 적시타로 2연패에 기여.'},{y:2017,text:'인천에서만 뛴 선수 생활 마감.'},{y:2018,text:'팬들 앞에서 은퇴식 개최.'}]},
      {id:'lore:IS:0',name:'도은결',no:9,pos:'중견수',career:'인천 2003–2022 · 2022년 은퇴',summary:'넓은 수비 범위로 왕조와 새 시대의 우승을 함께한 인천의 중견수.',events:[{y:2003,text:'인천에서 프로 생활 시작.'},{y:2010,text:'중견수 골든글러브 수상.'},{y:2022,text:'새 이름의 첫 우승을 끝으로 은퇴 선언.'},{y:2023,text:'인천 홈팬 앞에서 은퇴식.'}]}
    ]},
  3:{since:2013,root:'2013년 창단 · 2015년 1군 리그 참가',region:'수원·경기',identity:'막내 구단의 시행착오를 딛고 첫 우승까지 올라선 팀.',fans:'수원에서 구단의 첫걸음부터 함께한 팬들이 버팀목.',
    titles:[{y:2021,kind:'ks'}],
    events:[{y:2013,text:'수원을 연고로 신생 구단 창단.'},{y:2015,text:'1군 리그에 첫 발을 내딛다.'},{y:2020,text:'창단 첫 포스트시즌 진출.'},{y:2021,text:'한국시리즈 4전 전승으로 첫 통합우승.'}],
    legends:[
      {id:'lore:SS:6',name:'곽민재',no:4,pos:'2루수',career:'서울 2005–2014 · 수원 2015–2023 · 2023년 은퇴',summary:'수비와 리더십으로 신생 구단의 성장을 이끈 주장.',events:[{y:2015,text:'자유계약으로 수원에 합류.'},{y:2017,text:'주장 완장을 이어받음.'},{y:2021,text:'첫 통합우승 내야의 중심.'},{y:2023,text:'선수 생활 마감.'},{y:2024,text:'수원 홈팬 앞에서 은퇴식.'}]},
      {id:'lore:SS:61',name:'탁상우',no:38,pos:'외야수·지명타자',career:'수원 2017–2022 · 2022년 은퇴',summary:'첫 가을야구와 첫 우승을 함께한 타선의 정신적 지주.',events:[{y:2020,text:'구단 첫 포스트시즌 진출에 기여.'},{y:2021,text:'베테랑 지명타자로 첫 통합우승 합작.'},{y:2022,text:'한 시즌을 더 뛰고 은퇴.'},{y:2023,text:'수원에서 은퇴식 개최.'}]}
    ]},
  4:{since:2008,root:'2008년 창단 · 고양을 연고로 독립 운영',region:'고양·경기',identity:'모기업 없이 선수 육성과 유연한 운영으로 도전하는 독립 구단.',fans:'선수의 성장을 지켜보며 강팀에 맞서는 승부를 응원하는 팬층.',
    titles:[],
    events:[{y:2008,text:'독립 운영 구단 스톰의 출발.'},{y:2013,text:'첫 포스트시즌 진출로 육성의 결실 확인.'},{y:2014,text:'창단 첫 한국시리즈 진출, 준우승.'},{y:2019,text:'다시 한국시리즈에 올라 준우승.'},{y:2022,text:'세 번째 한국시리즈 도전도 준우승으로 마감.'}],
    legends:[
      {id:'lore:GS:29',name:'편우진',no:51,pos:'외야수',career:'스톰 2008–2010·2013–2019 · 2019년 은퇴',summary:'돌아온 베테랑으로 젊은 타선과 구단의 도약을 함께한 주장.',events:[{y:2008,text:'스톰 출범을 함께한 외야수.'},{y:2013,text:'자유계약으로 복귀.'},{y:2014,text:'주장으로 첫 한국시리즈 진출 기여.'},{y:2019,text:'프로 선수 생활 마감.'}]},
      {id:'lore:GS:1',name:'진석호',no:47,pos:'마무리투수',career:'스톰 2009–2016 · 창원 2017–2020 · 2021년 은퇴',summary:'팀의 첫 가을 도전을 뒷문에서 지킨 마무리.',events:[{y:2013,text:'풀타임 마무리로 첫 포스트시즌 뒷문 책임.'},{y:2015,text:'세이브 부문 1위.'},{y:2021,text:'마무리투수로 쌓은 프로 생활 마감.'}]}
    ]},
  5:{since:1986,root:'1986년 대전 구단 창단 · 1994년 레드폭스 이름 사용',region:'대전·충청',identity:'강타자와 긴 이닝을 책임진 투수들의 전통을 가진 충청 구단.',fans:'성적이 어려운 해에도 대전의 야구를 지켜 온 끈질긴 응원.',
    titles:[{y:1999,kind:'ks'}],
    events:[{y:1986,text:'대전을 연고로 리그 참가.'},{y:1988,text:'첫 한국시리즈 진출.'},{y:1994,text:'레드폭스 이름으로 새 시즌 시작.'},{y:1999,text:'구단 첫 한국시리즈 우승.'}],
    legends:[
      {id:'lore:DR:35',retiredNo:true,name:'모강철',no:32,pos:'유격수·1루수',career:'대전 1987–2004 · 2004년 은퇴',summary:'하위 순번 지명에서 리그를 대표하는 거포로 성장한 노력의 상징.',events:[{y:1987,text:'하위 순번으로 지명돼 구단 입단.'},{y:1994,text:'홈런왕에 오르며 리그 대표 거포로 성장.'},{y:1999,text:'구단 첫 한국시리즈 우승 기여.'},{y:2005,text:'은퇴 이듬해 32번 영구결번 지정.'}]},
      {id:'lore:DR:21',name:'변상규',no:29,pos:'투수',career:'대전 1991–2008 · 2008년 은퇴',summary:'한 구단에서 150승을 넘기고 선발과 구원을 책임진 베테랑.',events:[{y:1999,text:'구단 첫 우승의 마운드 지탱.'},{y:2003,text:'통산 100승 달성.'},{y:2008,text:'열여덟 시즌을 한 구단에서 마치고 은퇴.'}]}
    ]},
  6:{since:1982,root:'1982년 광주 원년 구단 창단 · 2001년 블레이즈로 계승',region:'광주·호남',identity:'원년 구단의 왕조와 새 시대의 우승을 이어 온 전통의 강호.',fans:'광주를 넘어 전국 원정석까지 채우는 폭넓은 팬층.',
    titles:[{y:1983,kind:'ks'},{y:1986,kind:'ks'},{y:1987,kind:'ks'},{y:1988,kind:'ks'},{y:1989,kind:'ks'},{y:1991,kind:'ks'},{y:1993,kind:'ks'},{y:1996,kind:'ks'},{y:1997,kind:'ks'},{y:2009,kind:'ks'},{y:2017,kind:'ks'},{y:2024,kind:'ks'}],
    events:[{y:1983,text:'창단 두 번째 시즌에 첫 한국시리즈 우승.'},{y:1989,text:'한국시리즈 4연패 달성.'},{y:1997,text:'원년 구단 계보에서 아홉 번째 우승.'},{y:2001,text:'블레이즈로 이름을 바꾸고 전통 계승.'},{y:2009,text:'새 이름으로 첫 우승, 계보 통산 열 번째 우승.'},{y:2024,text:'2017년에 이어 우승을 더해 통산 열두 번째 정상.'}],
    legends:[
      {id:'lore:GB:18',name:'도현강',no:28,pos:'투수',career:'광주 1986–1997 · 1997년 은퇴',summary:'압도적인 구위로 왕조의 우승을 여러 번 함께한 에이스.',events:[{y:1986,text:'광주에서 프로 데뷔.'},{y:1987,text:'2년 차에 선발진의 중심으로 자리 잡음.'},{y:1997,text:'열두 시즌 동안 왕조 마운드를 지키고 은퇴.'}]},
      {id:'lore:GB:7',name:'방준서',no:13,pos:'유격수·외야수',career:'광주 1995–2000·2003–2010 · 2011년 은퇴',summary:'타격·수비·주루를 아우르며 세대를 잇는 우승을 이끈 야수.',events:[{y:1996,text:'2년 차 주전 유격수로 우승 경험.'},{y:1998,text:'외야로 자리를 옮겨 첫 골든글러브.'},{y:2003,text:'군 복무를 마치고 광주 복귀.'},{y:2009,text:'베테랑으로 열 번째 우승에 기여.'}]}
    ]},
  7:{since:1982,root:'1982년 창단 · 대구를 지켜 온 원년 구단',region:'대구·경북',identity:'장타자의 계보와 2010년대 연속 우승으로 기억되는 팀.',fans:'대구의 푸른 응원석과 거포의 한 방을 사랑하는 팬층.',
    titles:[{y:1985,kind:'league'},{y:2002,kind:'ks'},{y:2005,kind:'ks'},{y:2006,kind:'ks'},{y:2011,kind:'ks'},{y:2012,kind:'ks'},{y:2013,kind:'ks'},{y:2014,kind:'ks'}],
    events:[{y:1982,text:'대구를 연고로 원년 리그 참가.'},{y:1985,text:'전·후기 모두 1위로 통합우승, 한국시리즈는 미개최.'},{y:2002,text:'구단 첫 한국시리즈 우승.'},{y:2006,text:'2년 연속 한국시리즈 우승.'},{y:2014,text:'2011년부터 4년 연속 통합우승 달성.'}],
    legends:[
      {id:'lore:DT:36',retiredNo:true,name:'주태산',no:23,pos:'1루수',career:'대구 1997–2004·2011–2016 · 서울 2005–2010 · 2016년 은퇴',summary:'대구의 장타 계보를 대표하며 돌아와 우승을 더한 타자.',events:[{y:2001,text:'한 시즌 40홈런 돌파.'},{y:2002,text:'구단 첫 한국시리즈 우승 기여.'},{y:2011,text:'고향 팀으로 돌아와 다시 우승 반지.'},{y:2017,text:'은퇴 이듬해 23번 영구결번.'}]},
      {id:'lore:DT:10',retiredNo:true,name:'강도율',no:19,pos:'외야수·지명타자',career:'대구 1995–2009 · 2009년 은퇴',summary:'세 차례 타격왕과 2,000안타를 넘긴 꾸준한 강타자.',events:[{y:1995,text:'데뷔 첫해부터 3할 타자.'},{y:2006,text:'통산 2,000안타 달성.'},{y:2010,text:'은퇴식과 함께 19번 영구결번.'}]}
    ]},
  8:{since:1982,root:'1975년 실업팀의 뿌리 · 1982년 프로 구단 창단',region:'부산·동남권',identity:'항구 도시의 야구 열기와 두 차례 우승의 기억을 품은 원년 구단.',fans:'사직의 큰 함성과 원정 응원을 세대마다 이어 온 부산 팬층.',
    titles:[{y:1984,kind:'ks'},{y:1992,kind:'ks'}],
    events:[{y:1982,text:'부산을 연고로 원년 프로 리그 참가.'},{y:1984,text:'한국시리즈 7차전 끝에 창단 첫 우승.'},{y:1991,text:'한 시즌 홈 관중 100만 명 돌파.'},{y:1992,text:'두 번째 한국시리즈 우승.'},{y:2009,text:'천명수의 16번을 구단 첫 영구결번으로 지정.'},{y:2021,text:'하석준 은퇴와 함께 44번도 사직에 영구히 남다.'}],
    legends:[
      {id:'lore:BW:10',retiredNo:true,name:'하석준',no:44,pos:'1루수·지명타자',career:'부산 2003–2012·2016–2021 · 서울 2013–2015',summary:'부산에서 자라 다른 구단을 거쳐 돌아온 중심 타자. 2021년 은퇴.',events:[{y:2003,text:'부산에서 프로 생활 시작.'},{y:2009,text:'홈런왕과 정규시즌 MVP.'},{y:2016,text:'서울에서의 세 시즌을 마치고 부산 복귀.'},{y:2021,text:'선수 생활을 마감하고 44번 영구결번.'}]},
      {id:'lore:BW:11',retiredNo:true,name:'천명수',no:16,pos:'투수',career:'부산 1982–1993 · 1993년 은퇴',summary:'첫 우승 마운드를 지킨 부산의 원조 에이스.',events:[{y:1982,text:'원년 부산 마운드의 막내로 프로 데뷔.'},{y:1984,text:'선발진의 기둥으로 창단 첫 우승 견인.'},{y:1993,text:'열두 시즌을 한 구단에서 마치고 은퇴.'},{y:2009,text:'16번이 구단 첫 영구결번으로 지정.'}]}
    ]},
  9:{since:2011,root:'2011년 창단 · 2013년 1군 리그 참가',region:'창원·경남',identity:'지역의 오랜 야구 열기를 바탕으로 빠르게 정상에 오른 신생 구단.',fans:'마산에서 이어진 야구 사랑을 창원의 새 구장으로 잇는 팬층.',
    titles:[{y:2020,kind:'ks'}],
    events:[{y:2011,text:'창원을 연고로 신생 구단 창단.'},{y:2013,text:'1군 리그 참가, 베테랑과 신예가 함께 출발.'},{y:2014,text:'1군 진입 두 번째 해 첫 포스트시즌 진출.'},{y:2016,text:'구단 첫 한국시리즈 진출.'},{y:2020,text:'창단 첫 정규시즌·한국시리즈 통합우승.'}],
    legends:[
      {id:'lore:CA:27',name:'석재웅',no:34,pos:'1루수·지명타자',career:'창원 2013–2018 · 2018년 은퇴',summary:'신생 구단의 젊은 타선에 경험과 중심을 더한 베테랑.',events:[{y:2013,text:'1군 리그 출발을 앞둔 창원에 합류.'},{y:2016,text:'창원에서 개인 통산 250홈런 달성.'},{y:2018,text:'창원에서 선수 생활 마감.'}]},
      {id:'lore:CA:54',name:'길윤호',no:59,pos:'투수',career:'창원 2013–2016 · 2016년 은퇴',summary:'새 기회를 얻어 재기에 성공하고 신생 마운드의 버팀목이 된 투수.',events:[{y:2013,text:'창원에 합류해 1군 무대 복귀.'},{y:2014,text:'선발 로테이션을 지키며 첫 가을야구 마운드.'},{y:2016,text:'창원에서 선수 생활 마감.'}]}
    ]}
};
/* Club figures (owner 12-03, FM club profile): three tiers per club, in FM's Korean words and order.
   leg 전설적인 선수 (players and managers at the very top) · sym 상징적인 인물 · fav 좋아하는 인물 (fan favourite, big moments).
   {ref} reuses a CLUB_LORE legends entry (same id, same sheet). All names are fictional; careers are fictionalized.
   Static reference data: never copied into G, never reserves shirt numbers (only CLUB_LORE legends retiredNo do). */
const CLUB_LORE_FIGS={
  0:[{ref:'lore:SC:41',tier:'leg'},{ref:'lore:SC:33',tier:'leg'},
    {id:'lore:SC:f1',tier:'leg',name:'석주완',role:'선수',pos:'투수',career:'서울 1991–1999',summary:'빠른 공과 기백으로 서울 마운드를 이끈 에이스.'},
    {id:'lore:SC:m1',tier:'leg',name:'도명환',role:'감독',pos:'감독',career:'코메츠 2022–2024',summary:'긴 기다림을 끝내고 정상 복귀를 이끈 감독.'},
    {id:'lore:SC:f2',tier:'sym',name:'구명환',role:'선수',pos:'외야수',career:'서울 1998–2013',summary:'빠른 발과 정교한 타격으로 오래 외야를 지킨 프랜차이즈 스타.'},
    {id:'lore:SC:f3',tier:'sym',name:'나경수',role:'선수',pos:'유격수',career:'서울 1993–2002',summary:'발 빠른 리드오프 유격수로 우승 내야를 이끌었다.'},
    {id:'lore:SC:f4',tier:'sym',name:'윤채성',role:'선수',pos:'외야수',career:'서울 1995–2006',summary:'호쾌한 스윙으로 사랑받은 왼손 외야수.'},
    {id:'lore:SC:f5',tier:'sym',name:'하도겸',role:'선수',pos:'1루수',career:'서울 1992–2005',summary:'오래 1루를 지킨 성실한 타자.'},
    {id:'lore:SC:m2',tier:'sym',name:'고석진',role:'감독',pos:'감독',career:'서울 1989–1991',summary:'새 이름으로 출발한 팀을 단단하게 다진 감독.'},
    {id:'lore:SC:f6',tier:'fav',name:'권태풍',role:'선수',pos:'외야수',career:'코메츠 2016–2024',summary:'승부처의 한 방으로 잠실의 영웅이 된 외야수.'},
    {id:'lore:SC:f7',tier:'fav',name:'채윤기',role:'선수',pos:'불펜투수',career:'서울 2004–2016',summary:'수술을 여러 번 이겨 내고 마운드로 돌아온 불펜의 근성.'},
    {id:'lore:SC:f8',tier:'fav',name:'민경택',role:'선수',pos:'포수',career:'서울 1991–2001',summary:'두 번째 우승의 안방을 지킨 포수.'}],
  1:[{ref:'lore:SH:21',tier:'leg'},{ref:'lore:SH:18',tier:'leg'},
    {id:'lore:SH:m1',tier:'leg',name:'위상훈',role:'감독',pos:'감독',career:'하운즈 2014–2021',summary:'여러 해 연속 한국시리즈에 오르며 왕조를 이끈 감독.'},
    {id:'lore:SH:m2',tier:'leg',name:'연석주',role:'감독',pos:'감독',career:'서울 1994–2002',summary:'두 번의 우승을 이끈 덕장.'},
    {id:'lore:SH:f1',tier:'sym',name:'소윤겸',role:'선수',pos:'유격수',career:'하운즈 2006–2023',summary:'우승 내야를 오래 책임진 수비의 달인.'},
    {id:'lore:SH:f2',tier:'sym',name:'금보현',role:'선수',pos:'포수·지명타자',career:'서울 2000–2010',summary:'밝은 성격과 장타로 더그아웃 분위기를 이끈 포수.'},
    {id:'lore:SH:f3',tier:'sym',name:'데릭 홀스턴',role:'선수',pos:'투수',career:'하운즈 2012–2017',summary:'여섯 시즌을 뛰며 우승을 함께한 외국인 에이스.'},
    {id:'lore:SH:f4',tier:'sym',name:'노은찬',role:'선수',pos:'외야수',career:'서울 1996–2004',summary:'빠른 발과 넓은 수비 범위로 사랑받은 리드오프.'},
    {id:'lore:SH:f5',tier:'sym',name:'탁영길',role:'선수',pos:'투수',career:'대전·서울 1984–1994',summary:'정교한 제구로 오래 선발진을 지킨 기교파.'},
    {id:'lore:SH:f6',tier:'fav',name:'방석구',role:'선수',pos:'외야수',career:'대전 1982–1986',summary:'원년 우승 타선의 해결사로 기억되는 외야수.'},
    {id:'lore:SH:f7',tier:'fav',name:'서준혁',role:'선수',pos:'외야수',career:'하운즈 2007–2015',summary:'몸을 날리는 수비와 도루로 사랑받은 테이블세터.'},
    {id:'lore:SH:f8',tier:'fav',name:'함동민',role:'선수',pos:'불펜투수',career:'서울 1998–2008',summary:'가을마다 연투를 마다하지 않은 우승 불펜.'}],
  2:[{ref:'lore:IS:0',tier:'leg'},
    {id:'lore:IS:m1',tier:'leg',name:'허진목',role:'감독',pos:'감독',career:'인천 2006–2011',summary:'짧은 기간 여러 번의 우승으로 인천 왕조를 세운 감독.'},
    {id:'lore:IS:f1',tier:'leg',name:'남기혁',role:'선수',pos:'포수',career:'인천 2002–2012',summary:'투수를 이끄는 볼 배합으로 왕조의 안방을 지킨 포수.'},
    {ref:'lore:IS:36',tier:'sym'},
    {id:'lore:IS:f2',tier:'sym',name:'조태율',role:'선수',pos:'2루수',career:'인천 2004–2014',summary:'악착같은 주루와 근성으로 왕조 타선의 첫머리를 맡은 2루수.'},
    {id:'lore:IS:f3',tier:'sym',name:'길소원',role:'선수',pos:'불펜투수',career:'인천 2002–2012',summary:'낮은 팔 각도의 투구로 왕조의 뒷문을 잠근 불펜.'},
    {id:'lore:IS:m2',tier:'sym',name:'브라이언 콜트',role:'감독',pos:'감독',career:'인천 2016–2018',summary:'짧게 머물며 네 번째 우승을 안긴 외국인 감독.'},
    {id:'lore:IS:m3',tier:'sym',name:'표진하',role:'감독',pos:'감독',career:'시걸스 2021–2023',summary:'새 이름의 첫 우승을 지휘한 감독.'},
    {id:'lore:IS:f4',tier:'fav',name:'차윤오',role:'선수',pos:'외야수',career:'인천 2013–2021',summary:'가을마다 장타를 터뜨린 외야수.'},
    {id:'lore:IS:f5',tier:'fav',name:'전하람',role:'선수',pos:'투수',career:'인천 2008–2016',summary:'신인 시절 가을 무대에서 이름을 알린 투수.'},
    {id:'lore:IS:f6',tier:'fav',name:'송은재',role:'선수',pos:'불펜투수',career:'인천 2000–2010',summary:'창단 첫해부터 궂은일을 도맡은 불펜 맏형.'}],
  3:[{ref:'lore:SS:6',tier:'leg'},
    {id:'lore:SS:m1',tier:'leg',name:'마도균',role:'감독',pos:'감독',career:'수원 2018–2024',summary:'막내 구단을 첫 가을야구와 첫 통합우승으로 이끈 감독.'},
    {ref:'lore:SS:61',tier:'sym'},
    {id:'lore:SS:f1',tier:'sym',name:'염태하',role:'선수',pos:'투수',career:'수원 2016–2024',summary:'토종 에이스로 우승 선발진의 중심이 된 투수.'},
    {id:'lore:SS:f2',tier:'sym',name:'라몬 에스피노',role:'선수',pos:'외야수',career:'수원 2018–2021',summary:'장타력으로 구단 첫 가을야구를 이끈 외국인 타자.'},
    {id:'lore:SS:f3',tier:'sym',name:'유태석',role:'선수',pos:'포수',career:'수원 2016–2024',summary:'창단 초기부터 투수진을 다독인 안방마님.'},
    {id:'lore:SS:f4',tier:'fav',name:'한빛나',role:'선수',pos:'투수',career:'수원 2019–2024',summary:'첫 우승 시리즈에서 선발로 힘을 보탠 젊은 투수.'},
    {id:'lore:SS:f5',tier:'fav',name:'배지운',role:'선수',pos:'외야수',career:'수원 2015–2019',summary:'1군 첫 승리 경기에서 결승타를 친 창단 멤버.'},
    {id:'lore:SS:f6',tier:'fav',name:'석하준',role:'선수',pos:'내야수',career:'수원 2015–2021',summary:'어느 자리든 메운 유틸리티로 팬들의 응원가를 얻은 선수.'}],
  4:[{id:'lore:GS:f1',tier:'leg',name:'임하솔',role:'선수',pos:'2루수',career:'스톰 2009–2020',summary:'하위 순번 지명에서 리그 정상급 2루수로 올라선 육성 신화.'},
    {id:'lore:GS:f2',tier:'leg',name:'모태준',role:'선수',pos:'1루수',career:'스톰 2012–2022',summary:'여러 차례 홈런왕에 오르며 독립 구단의 간판이 된 거포.'},
    {ref:'lore:GS:29',tier:'sym'},{ref:'lore:GS:1',tier:'sym'},
    {id:'lore:GS:f3',tier:'sym',name:'곽도윤',role:'선수',pos:'유격수',career:'스톰 2009–2015',summary:'장타력을 갖춘 공격형 유격수.'},
    {id:'lore:GS:m1',tier:'sym',name:'송현기',role:'감독',pos:'감독',career:'스톰 2012–2016',summary:'첫 가을야구와 첫 한국시리즈 진출을 이끈 감독.'},
    {id:'lore:GS:f4',tier:'fav',name:'정대한',role:'선수',pos:'투수',career:'스톰 2011–2021',summary:'신고선수에서 선발 로테이션까지 올라선 노력파.'},
    {id:'lore:GS:f5',tier:'fav',name:'김하윤',role:'선수',pos:'외야수',career:'스톰 2013–2020',summary:'플레이오프 승부를 가른 한 방으로 기억되는 외야수.'},
    {id:'lore:GS:f6',tier:'fav',name:'오세림',role:'선수',pos:'포수',career:'스톰 2010–2019',summary:'젊은 투수들을 키워 낸 묵묵한 안방.'}],
  5:[{ref:'lore:DR:35',tier:'leg'},{ref:'lore:DR:21',tier:'leg'},
    {id:'lore:DR:f1',tier:'leg',name:'엄기태',role:'선수',pos:'투수',career:'대전 1993–2008',summary:'젊은 나이에 우승 선발진의 기둥이 된 에이스.'},
    {id:'lore:DR:f2',tier:'leg',name:'도건우',role:'선수',pos:'1루수',career:'대전 2002–2019',summary:'정교함과 장타를 겸비하고 대전에서 선수 생활을 마친 4번 타자.'},
    {id:'lore:DR:f3',tier:'sym',name:'주한결',role:'선수',pos:'마무리투수',career:'대전 1994–2008',summary:'대전 마운드의 철벽 마무리.'},
    {id:'lore:DR:m1',tier:'sym',name:'문재석',role:'감독',pos:'감독',career:'대전 1997–2000',summary:'구단 첫 한국시리즈 우승을 지휘한 감독.'},
    {id:'lore:DR:f4',tier:'sym',name:'로이 브랜튼',role:'선수',pos:'외야수',career:'대전 1999–2004',summary:'우승 해에 합류해 여러 시즌을 함께한 외국인 타자.'},
    {id:'lore:DR:m2',tier:'sym',name:'피정목',role:'감독',pos:'감독',career:'레드폭스 2004–2008',summary:'노장들을 다독여 가을야구로 돌아온 감독.'},
    {id:'lore:DR:f5',tier:'fav',name:'맹지훈',role:'선수',pos:'3루수',career:'대전 2001–2010',summary:'화려한 3루 수비로 사랑받은 내야수.'},
    {id:'lore:DR:f6',tier:'fav',name:'홍준기',role:'선수',pos:'포수',career:'대전 1986–1995',summary:'창단 첫해부터 안방을 지킨 원년 멤버.'},
    {id:'lore:DR:f7',tier:'fav',name:'나동철',role:'선수',pos:'불펜투수',career:'레드폭스 2014–2023',summary:'긴 암흑기에도 마운드를 지켜 팬들의 박수를 받은 불펜.'}],
  6:[{ref:'lore:GB:18',tier:'leg'},{ref:'lore:GB:7',tier:'leg'},
    {id:'lore:GB:m1',tier:'leg',name:'마철웅',role:'감독',pos:'감독',career:'광주 1983–1999',summary:'왕조 시절 아홉 번 정상에 오른 사령탑.'},
    {id:'lore:GB:f1',tier:'leg',name:'변주옥',role:'선수',pos:'1루수·투수',career:'광주 1982–1993',summary:'원년부터 투타를 오가며 왕조의 첫 주포가 된 선수.'},
    {id:'lore:GB:f2',tier:'leg',name:'육태민',role:'선수',pos:'투수',career:'광주 1990–2003',summary:'여러 해 연속 두 자릿수 승리를 거둔 왕조의 선발.'},
    {id:'lore:GB:f3',tier:'sym',name:'전우석',role:'선수',pos:'포수',career:'광주 1987–1998',summary:'왕조 투수들의 공을 받아 낸 안방.'},
    {id:'lore:GB:f4',tier:'sym',name:'국현모',role:'선수',pos:'3루수',career:'광주 1985–1994',summary:'큰 경기에 강한 해결사로 한국시리즈마다 결정타를 날렸다.'},
    {id:'lore:GB:f5',tier:'sym',name:'설진표',role:'선수',pos:'외야수',career:'광주 1983–1993',summary:'왕조 초기 타선을 이끈 교타자.'},
    {id:'lore:GB:m2',tier:'sym',name:'한기욱',role:'감독',pos:'감독',career:'블레이즈 2008–2012',summary:'새 이름으로 첫 우승을 일군 감독.'},
    {id:'lore:GB:m3',tier:'sym',name:'염승도',role:'감독',pos:'감독',career:'블레이즈 2015–2020',summary:'선수단을 하나로 묶어 통합우승을 이끈 감독.'},
    {id:'lore:GB:f6',tier:'sym',name:'마커스 벨린',role:'선수',pos:'투수',career:'블레이즈 2016–2019',summary:'외국인 에이스로 우승 마운드를 이끌었다.'},
    {id:'lore:GB:m4',tier:'sym',name:'계도형',role:'감독',pos:'감독',career:'블레이즈 2011–2018 선수 · 2023–2025 감독',summary:'선수로 뛴 팀으로 돌아와 열두 번째 우승을 안긴 감독.'},
    {id:'lore:GB:f7',tier:'fav',name:'문기훈',role:'선수',pos:'외야수',career:'블레이즈 2009–2020',summary:'큰 경기마다 한 방을 터뜨려 사랑받은 외야수.'},
    {id:'lore:GB:f8',tier:'fav',name:'봉재민',role:'선수',pos:'포수',career:'광주 2001–2015',summary:'긴 세월 안방을 지킨 우승 포수.'},
    {id:'lore:GB:f9',tier:'fav',name:'백시온',role:'선수',pos:'2루수',career:'블레이즈 2010–2020',summary:'어린 나이에 주전 2루수를 꿰찬 내야수.'},
    {id:'lore:GB:f10',tier:'fav',name:'주원석',role:'선수',pos:'투수',career:'광주 1988–1997',summary:'선발과 불펜을 가리지 않고 던진 왕조의 살림꾼.'}],
  7:[{ref:'lore:DT:36',tier:'leg'},{ref:'lore:DT:10',tier:'leg'},
    {id:'lore:DT:m1',tier:'leg',name:'성낙준',role:'감독',pos:'감독',career:'대구 2010–2016',summary:'연속 통합우승 시대를 이끈 대구 왕조의 감독.'},
    {id:'lore:DT:f1',tier:'leg',name:'반석훈',role:'선수',pos:'마무리투수',career:'대구 2006–2015·2018–2023',summary:'흔들림 없는 직구로 여러 우승의 마지막 아웃을 잡은 마무리.'},
    {id:'lore:DT:f2',tier:'leg',name:'도윤재',role:'선수',pos:'외야수',career:'대구 1984–1991',summary:'정교한 타격으로 해마다 3할을 넘긴 타격의 장인.'},
    {id:'lore:DT:f3',tier:'sym',name:'엄주혁',role:'선수',pos:'포수',career:'대구 1982–1995',summary:'원년부터 장타를 뽐낸 공격형 포수.'},
    {id:'lore:DT:f4',tier:'sym',name:'황보선',role:'선수',pos:'유격수',career:'대구 2004–2011',summary:'연속 우승 내야를 이끈 유격수.'},
    {id:'lore:DT:f5',tier:'sym',name:'탁민규',role:'선수',pos:'투수',career:'대구 2001–2013',summary:'선발과 불펜을 가리지 않은 투혼의 에이스.'},
    {id:'lore:DT:m2',tier:'sym',name:'구석현',role:'감독',pos:'감독',career:'대구 2004–2010',summary:'탄탄한 불펜으로 두 번의 우승을 거둔 감독.'},
    {id:'lore:DT:f6',tier:'sym',name:'은재곤',role:'선수',pos:'3루수',career:'대구 1995–2006',summary:'골든글러브를 여러 번 받은 3루 수비 장인.'},
    {id:'lore:DT:f7',tier:'fav',name:'고정한',role:'선수',pos:'1루수',career:'대구 2001–2004',summary:'첫 우승 시리즈에서 결정적인 장타를 날린 1루수.'},
    {id:'lore:DT:f8',tier:'fav',name:'왕찬수',role:'선수',pos:'3루수',career:'대구 2005–2016',summary:'유쾌한 세리머니와 클러치 장타로 팬들의 웃음을 책임진 선수.'},
    {id:'lore:DT:f9',tier:'fav',name:'채윤성',role:'선수',pos:'불펜투수',career:'대구 2010–2016',summary:'왕조 불펜의 필승조 셋업맨.'}],
  8:[{ref:'lore:BW:11',tier:'leg'},{ref:'lore:BW:10',tier:'leg'},
    {id:'lore:BW:f1',tier:'leg',name:'신기철',role:'선수',pos:'투수',career:'부산 1987–1999',summary:'긴 이닝을 홀로 책임지며 사직 마운드를 지킨 에이스.'},
    {id:'lore:BW:f2',tier:'sym',name:'하동규',role:'선수',pos:'투수',career:'부산 1991–2005',summary:'두 번째 우승 시즌 선발진에 힘을 보탠 젊은 투수.'},
    {id:'lore:BW:f3',tier:'sym',name:'옥재훈',role:'선수',pos:'2루수',career:'부산 1990–2002',summary:'근성의 상징으로 사랑받은 부산의 2루수.'},
    {id:'lore:BW:m1',tier:'sym',name:'명기수',role:'감독',pos:'감독',career:'부산 1983–1985 · 1990–1994',summary:'두 번의 우승을 모두 지휘한 감독.'},
    {id:'lore:BW:m2',tier:'sym',name:'데니스 홀랜드',role:'감독',pos:'감독',career:'부산 2008–2011',summary:'활기찬 야구로 사직에 가을야구를 되살린 외국인 감독.'},
    {id:'lore:BW:f4',tier:'sym',name:'마누엘 로사',role:'선수',pos:'1루수·지명타자',career:'부산 2000–2005',summary:'괴력의 장타로 사직을 들썩이게 한 외국인 타자.'},
    {id:'lore:BW:f5',tier:'sym',name:'노준표',role:'선수',pos:'2루수',career:'부산 2000–2013',summary:'오랜 세월 주장을 맡아 팀의 중심을 잡은 내야수.'},
    {id:'lore:BW:f6',tier:'fav',name:'권태산',role:'선수',pos:'외야수',career:'부산 1983–1992',summary:'부산 원년 타선의 해결사로 기억되는 외야수.'},
    {id:'lore:BW:f7',tier:'fav',name:'오대근',role:'선수',pos:'투수',career:'부산 1995–2005',summary:'가을 승부의 역투로 기억되는 투수.'},
    {id:'lore:BW:f8',tier:'fav',name:'박우람',role:'선수',pos:'외야수',career:'부산 2009–2016',summary:'응원가 떼창이 가장 컸던 사직의 인기 외야수.'}],
  9:[{id:'lore:CA:m1',tier:'leg',name:'남도율',role:'감독',pos:'감독',career:'창원 2018–2022',summary:'창단 첫 정규시즌·한국시리즈 통합우승을 이끈 감독.'},
    {id:'lore:CA:f1',tier:'leg',name:'연태경',role:'선수',pos:'외야수',career:'창원 2014–2022',summary:'창단 초기부터 함께한 프랜차이즈 스타.'},
    {ref:'lore:CA:27',tier:'sym'},
    {id:'lore:CA:f2',tier:'sym',name:'하준석',role:'선수',pos:'포수',career:'창원 2018–2023',summary:'첫 우승 시리즈에서 안방을 지킨 포수.'},
    {id:'lore:CA:f3',tier:'sym',name:'조던 브라이스',role:'선수',pos:'1루수',career:'창원 2014–2017',summary:'압도적인 장타와 주루로 리그를 흔든 외국인 타자.'},
    {id:'lore:CA:m2',tier:'sym',name:'고창훈',role:'감독',pos:'감독',career:'창원 2011–2017',summary:'신생 구단을 2년 만에 가을야구로 올린 창단 감독.'},
    {ref:'lore:CA:54',tier:'fav'},
    {id:'lore:CA:f4',tier:'fav',name:'어진태',role:'선수',pos:'내야수',career:'창원 2014–2021',summary:'첫 우승 시리즈에서 깜짝 활약한 베테랑 내야수.'},
    {id:'lore:CA:f5',tier:'fav',name:'진하늘',role:'선수',pos:'불펜투수',career:'창원 2015–2020',summary:'마산 시절 불펜의 막내로 응원받은 투수.'}]
};
/* 싫어하는 인물 (dis): mild, invented episodes with no single real counterpart (left for the rival, public feud). */
for(const [k,f] of [
  [0,{id:'lore:SC:d1',tier:'dis',name:'탁무성',role:'선수',pos:'투수',career:'서울 1996–2001',summary:'FA 직후 같은 구장을 쓰는 라이벌로 떠나 더비 때마다 야유를 받았다.'}],
  [1,{id:'lore:SH:d1',tier:'dis',name:'편재웅',role:'감독',pos:'감독',career:'하운즈 2012',summary:'부임 첫해 선수단과 공개 갈등을 빚고 시즌 도중 물러났다.'}],
  [6,{id:'lore:GB:d1',tier:'dis',name:'권오찬',role:'선수',pos:'외야수',career:'광주 2003–2010',summary:'FA로 대구에 가며 남긴 말 한마디로 팬들의 원성을 샀다.'}],
  [7,{id:'lore:DT:d1',tier:'dis',name:'제갈윤',role:'선수',pos:'투수',career:'대구 1998–2004',summary:'연봉 분쟁 끝에 훈련을 거부하다 트레이드됐다.'}],
  [8,{id:'lore:BW:d1',tier:'dis',name:'노경탁',role:'선수',pos:'내야수',career:'부산 2005–2012',summary:'주장 완장을 내려놓자마자 라이벌로 이적해 사직의 야유를 받았다.'}]
])CLUB_LORE_FIGS[k].push(f);
