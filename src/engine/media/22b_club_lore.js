/* Historical inspiration is documented internally in docs/data/club-lore-sources-1124.json.
   Product identities and player names are fictional. This immutable reference data never enters simulated records. */
const CLUB_LORE_CUTOFF=2025;
/* First season buildWorld simulates (the 2025 regular season, no postseason: history champ stays null).
   Its results belong to the sim, so the lore never claims a title or a series result for it or later (bug 12-04). */
const CLUB_LORE_SIM_FROM=2025;
const CLUB_LORE={
  0:{since:1982,root:'1982년 원년 구단에서 출발 · 1990년 코메츠로 새 출발',region:'서울·수도권',identity:'서울의 원년 구단으로, 긴 기다림 끝에 다시 우승 시대를 연 팀.',fans:'잠실을 가득 채우는 응원과 세대를 잇는 서울 팬층.',
    titles:[{y:1990,kind:'ks'},{y:1994,kind:'ks'},{y:2023,kind:'ks'}],
    events:[{y:1982,text:'서울을 연고로 원년 리그 참가.'},{y:1990,text:'코메츠로 새 출발한 해 첫 한국시리즈 우승.'},{y:1994,text:'두 번째 우승으로 서울의 전성기 완성.'},{y:2023,text:'29년의 기다림 끝에 한국시리즈 정상 복귀.'}],
    legends:[
      {id:'lore:SC:41',retiredNo:true,name:'장태림',no:41,pos:'투수',career:'서울 1985–2000 · 2000년 은퇴',summary:'선발과 마무리를 오가며 두 번의 우승을 지킨 베테랑.',events:[{y:1990,text:'선발 2승으로 한국시리즈 MVP.'},{y:1994,text:'1승 2세이브로 두 번째 한국시리즈 MVP.'},{y:1999,text:'현역 선수로 영구결번 지정.'}]},
      {id:'lore:SC:33',retiredNo:true,name:'서민율',no:33,pos:'외야수·지명타자',career:'코메츠 2002–2020 · 2020년 은퇴',summary:'한 구단에서 2,504안타를 쌓은 꾸준함의 상징.',events:[{y:2002,text:'코메츠에서 프로 생활 시작.'},{y:2020,text:'2,504안타를 남기고 선수 생활 마감.'},{y:2022,text:'은퇴식과 함께 33번 영구결번.'}]}
    ]},
  1:{since:1982,root:'1982년 창단 · 1985년 서울 이전 · 1999년 하운즈 출범',region:'서울·수도권',identity:'원년 우승의 뿌리 위에 끈질긴 승부와 야수 육성을 이어 온 팀.',fans:'서울 더비와 가을 승부에 강한 자부심을 가진 팬층.',
    titles:[{y:1982,kind:'ks'},{y:1995,kind:'ks'},{y:2001,kind:'ks'},{y:2015,kind:'ks'},{y:2016,kind:'ks'},{y:2019,kind:'ks'}],
    events:[{y:1982,text:'창단 첫해 원년 한국시리즈 우승.'},{y:1985,text:'대전에서 서울로 연고 이전.'},{y:1999,text:'하운즈 이름으로 새 출발.'},{y:2001,text:'강타선을 앞세워 세 번째 우승.'},{y:2019,text:'2015·2016년에 이어 통산 여섯 번째 우승.'}],
    legends:[
      {id:'lore:SH:21',name:'윤도겸',no:21,pos:'투수',career:'하운즈 전신 1982–1996 · 1996년 은퇴',summary:'원년 22연승과 부상 뒤 재기로 기억되는 에이스.',events:[{y:1982,text:'22연승을 기록하며 원년 우승과 정규시즌 MVP.'},{y:1996,text:'15년 프로 생활을 마치고 은퇴.'}]},
      {id:'lore:SH:18',name:'강태원',no:18,pos:'3루수',career:'하운즈 계보 1998–2014 · 2015년 은퇴',summary:'장타력과 중심 타선의 무게감으로 전성기를 이끈 타자.',events:[{y:1998,text:'프로 데뷔 경기에서 연타석 홈런.'},{y:2000,text:'3루수 골든글러브 수상.'},{y:2001,text:'중심 타자로 한국시리즈 우승 기여.'},{y:2015,text:'프로 선수 생활 마감.'}]}
    ]},
  2:{since:2000,root:'2000년 인천 구단 창단 · 2021년 시걸스로 새 출발',region:'인천·수도권',identity:'인천의 왕조와 새 운영 시대의 우승을 함께 잇는 팀.',fans:'문학의 장타와 가을야구를 사랑하는 항구 도시 팬층.',
    titles:[{y:2007,kind:'ks'},{y:2008,kind:'ks'},{y:2010,kind:'ks'},{y:2018,kind:'ks'},{y:2022,kind:'ks'}],
    events:[{y:2000,text:'인천을 연고로 프로 리그 참가.'},{y:2007,text:'첫 한국시리즈 우승, 이듬해에도 정상 수성.'},{y:2010,text:'4년 동안 세 차례 우승하며 왕조 구축.'},{y:2018,text:'통산 네 번째 한국시리즈 우승.'},{y:2021,text:'시걸스 이름으로 새 운영 시대 시작.'},{y:2022,text:'새 이름으로 첫 우승, 계보 통산 다섯 번째 우승.'}],
    legends:[
      {id:'lore:IS:36',name:'문재혁',no:36,pos:'1루수·외야수',career:'인천 2004–2019 · 2019년 은퇴',summary:'큰 경기의 한 방으로 가을의 상징이 된 중심 타자.',events:[{y:2004,text:'인천 구단 입단.'},{y:2010,text:'한국시리즈 MVP로 왕조의 우승 기여.'},{y:2019,text:'인천에서만 뛴 선수 생활 마감.'},{y:2021,text:'팬들 앞에서 은퇴식 개최.'}]},
      {id:'lore:IS:0',name:'오시헌',no:0,pos:'중견수',career:'인천 2001–2023 · 대전 2024 · 2025년 은퇴식',summary:'다섯 차례 우승을 함께한 인천의 수비와 가을 승부 상징.',events:[{y:2001,text:'인천에서 프로 생활 시작.'},{y:2022,text:'한국시리즈 최고령 MVP 수상.'},{y:2025,text:'인천으로 돌아와 팬들과 은퇴 인사.'}]}
    ]},
  3:{since:2013,root:'2013년 창단 · 2015년 1군 리그 참가',region:'수원·경기',identity:'막내 구단의 시행착오를 딛고 첫 우승까지 올라선 팀.',fans:'수원에서 구단의 첫걸음부터 함께한 팬들이 버팀목.',
    titles:[{y:2021,kind:'ks'}],
    events:[{y:2013,text:'수원을 연고로 신생 구단 창단.'},{y:2015,text:'1군 리그에 첫 발을 내딛다.'},{y:2020,text:'창단 첫 포스트시즌 진출.'},{y:2021,text:'한국시리즈 4전 전승으로 첫 통합우승.'}],
    legends:[
      {id:'lore:SS:6',name:'윤기찬',no:6,pos:'2루수',career:'서울 2003–2014 · 수원 2015–2024 · 2024년 은퇴',summary:'수비와 리더십으로 신생 구단의 성장을 이끈 주장.',events:[{y:2015,text:'자유계약으로 수원에 합류.'},{y:2021,text:'첫 우승의 주역으로 한국시리즈 MVP.'},{y:2024,text:'선수 생활 마감.'},{y:2025,text:'수원 홈팬 앞에서 은퇴식.'}]},
      {id:'lore:SS:61',name:'문태섭',no:61,pos:'외야수·지명타자',career:'수원 2016–2021 · 2021년 은퇴',summary:'첫 가을야구와 첫 우승을 함께한 타선의 정신적 지주.',events:[{y:2020,text:'구단 첫 포스트시즌 진출에 기여.'},{y:2021,text:'첫 통합우승 직후 은퇴 선언.'},{y:2022,text:'수원에서 은퇴식 개최.'}]}
    ]},
  4:{since:2008,root:'2008년 창단 · 고양을 연고로 독립 운영',region:'고양·경기',identity:'모기업 없이 선수 육성과 유연한 운영으로 도전하는 독립 구단.',fans:'선수의 성장을 지켜보며 강팀에 맞서는 승부를 응원하는 팬층.',
    titles:[],
    events:[{y:2008,text:'독립 운영 구단 스톰의 출발.'},{y:2013,text:'첫 포스트시즌 진출로 육성의 결실 확인.'},{y:2014,text:'창단 첫 한국시리즈 진출, 준우승.'},{y:2019,text:'다시 한국시리즈에 올라 준우승.'},{y:2022,text:'세 번째 한국시리즈 도전도 준우승으로 마감.'}],
    legends:[
      {id:'lore:GS:29',name:'서태오',no:29,pos:'외야수',career:'스톰 2008–2009·2012–2020 · 2020년 은퇴',summary:'돌아온 베테랑으로 젊은 타선과 구단의 도약을 함께한 주장.',events:[{y:2008,text:'스톰 출범을 함께한 외야수.'},{y:2012,text:'자유계약으로 복귀.'},{y:2014,text:'주장으로 첫 한국시리즈 진출 기여.'},{y:2020,text:'프로 선수 생활 마감.'}]},
      {id:'lore:GS:1',name:'류지완',no:1,pos:'마무리투수',career:'스톰 2008–2015 · 부산 2016–2019 · 2020년 은퇴',summary:'팀의 첫 가을 도전을 뒷문에서 지킨 마무리.',events:[{y:2013,text:'46세이브로 세이브 부문 1위.'},{y:2014,text:'2년 연속 세이브 부문 1위.'},{y:2020,text:'마무리투수로 쌓은 프로 생활 마감.'}]}
    ]},
  5:{since:1986,root:'1986년 대전 구단 창단 · 1994년 레드폭스 이름 사용',region:'대전·충청',identity:'강타자와 긴 이닝을 책임진 투수들의 전통을 가진 충청 구단.',fans:'성적이 어려운 해에도 대전의 야구를 지켜 온 끈질긴 응원.',
    titles:[{y:1999,kind:'ks'}],
    events:[{y:1986,text:'대전을 연고로 리그 참가.'},{y:1988,text:'첫 한국시리즈 진출.'},{y:1994,text:'레드폭스 이름으로 새 시즌 시작.'},{y:1999,text:'구단 첫 한국시리즈 우승.'}],
    legends:[
      {id:'lore:DR:35',retiredNo:true,name:'염규백',no:35,pos:'유격수·1루수',career:'대전 1986–2005 · 2005년 은퇴',summary:'연습생에서 리그를 대표하는 거포로 성장한 노력의 상징.',events:[{y:1986,text:'연습생 신분으로 구단 입단.'},{y:1992,text:'3년 연속 홈런왕과 2년 연속 정규시즌 MVP.'},{y:1999,text:'구단 첫 한국시리즈 우승 기여.'},{y:2005,text:'은퇴와 함께 구단 첫 영구결번 지정.'}]},
      {id:'lore:DR:21',name:'허태겸',no:21,pos:'투수',career:'대전 1989–2009 · 2009년 은퇴',summary:'한 구단에서 210승을 쌓고 선발과 구원을 책임진 베테랑.',events:[{y:1999,text:'구단 첫 우승의 마운드 지탱.'},{y:2000,text:'노히트노런 달성.'},{y:2009,text:'통산 210승을 남기고 은퇴.'}]}
    ]},
  6:{since:1982,root:'1982년 광주 원년 구단 창단 · 2001년 블레이즈로 계승',region:'광주·호남',identity:'원년 구단의 왕조와 새 시대의 우승을 이어 온 전통의 강호.',fans:'광주를 넘어 전국 원정석까지 채우는 폭넓은 팬층.',
    titles:[{y:1983,kind:'ks'},{y:1986,kind:'ks'},{y:1987,kind:'ks'},{y:1988,kind:'ks'},{y:1989,kind:'ks'},{y:1991,kind:'ks'},{y:1993,kind:'ks'},{y:1996,kind:'ks'},{y:1997,kind:'ks'},{y:2009,kind:'ks'},{y:2017,kind:'ks'},{y:2024,kind:'ks'}],
    events:[{y:1983,text:'창단 두 번째 시즌에 첫 한국시리즈 우승.'},{y:1989,text:'한국시리즈 4연패 달성.'},{y:1997,text:'원년 구단 계보에서 아홉 번째 우승.'},{y:2001,text:'블레이즈로 이름을 바꾸고 전통 계승.'},{y:2009,text:'새 이름으로 첫 우승, 계보 통산 열 번째 우승.'},{y:2024,text:'2017년에 이어 우승을 더해 통산 열두 번째 정상.'}],
    legends:[
      {id:'lore:GB:18',name:'구민혁',no:18,pos:'투수',career:'광주 1985–1995 · 일본 1996–1999 · 1999년 은퇴',summary:'압도적인 구위로 왕조의 여섯 차례 우승을 함께한 에이스.',events:[{y:1985,text:'광주에서 프로 데뷔.'},{y:1993,text:'시즌 평균자책점 0.78 기록.'},{y:1996,text:'국내 무대를 떠나 일본 진출.'},{y:1999,text:'한·일 프로 선수 생활 마감.'}]},
      {id:'lore:GB:7',name:'윤서광',no:7,pos:'유격수·외야수',career:'광주 1993–1997·2001–2011 · 2012년 은퇴',summary:'타격·수비·주루를 아우르며 세대를 잇는 우승을 이끈 야수.',events:[{y:1993,text:'데뷔 첫해 한국시리즈 MVP.'},{y:1994,text:'타율 .393·84도루로 정규시즌 MVP.'},{y:1997,text:'두 번째 한국시리즈 MVP.'},{y:2009,text:'일본에서 복귀한 뒤 광주의 열 번째 우승 기여.'}]}
    ]},
  7:{since:1982,root:'1982년 창단 · 대구를 지켜 온 원년 구단',region:'대구·경북',identity:'장타자의 계보와 2010년대 연속 우승으로 기억되는 팀.',fans:'대구의 푸른 응원석과 거포의 한 방을 사랑하는 팬층.',
    titles:[{y:1985,kind:'league'},{y:2002,kind:'ks'},{y:2005,kind:'ks'},{y:2006,kind:'ks'},{y:2011,kind:'ks'},{y:2012,kind:'ks'},{y:2013,kind:'ks'},{y:2014,kind:'ks'}],
    events:[{y:1982,text:'대구를 연고로 원년 리그 참가.'},{y:1985,text:'전·후기 모두 1위로 통합우승, 한국시리즈는 미개최.'},{y:2002,text:'구단 첫 한국시리즈 우승.'},{y:2006,text:'2년 연속 한국시리즈 우승.'},{y:2014,text:'2011년부터 4년 연속 통합우승 달성.'}],
    legends:[
      {id:'lore:DT:36',retiredNo:true,name:'백두환',no:36,pos:'1루수',career:'대구 1995–2003·2012–2017 · 2017년 은퇴',summary:'대구의 장타 계보를 대표하며 해외 도전 뒤 우승을 더한 타자.',events:[{y:2003,text:'한 시즌 56홈런 기록.'},{y:2012,text:'일본에서 복귀해 한국시리즈 MVP.'},{y:2017,text:'은퇴와 함께 36번 영구결번.'}]},
      {id:'lore:DT:10',retiredNo:true,name:'오재명',no:10,pos:'외야수·지명타자',career:'대구 1993–1998·2002–2010 · 2010년 은퇴',summary:'네 차례 타격왕과 2,318안타를 남긴 꾸준한 강타자.',events:[{y:1993,text:'프로 첫해 신인왕과 타격왕 수상.'},{y:2001,text:'네 번째 타격왕 등극.'},{y:2010,text:'은퇴식과 함께 10번 영구결번.'}]}
    ]},
  8:{since:1982,root:'1975년 실업팀의 뿌리 · 1982년 프로 구단 창단',region:'부산·동남권',identity:'항구 도시의 야구 열기와 두 차례 우승의 기억을 품은 원년 구단.',fans:'사직의 큰 함성과 원정 응원을 세대마다 이어 온 부산 팬층.',
    titles:[{y:1984,kind:'ks'},{y:1992,kind:'ks'}],
    events:[{y:1982,text:'부산을 연고로 원년 프로 리그 참가.'},{y:1984,text:'김윤배가 한국시리즈에서 홀로 4승, 창단 첫 우승.'},{y:1991,text:'한 시즌 홈 관중 100만 명 돌파.'},{y:1992,text:'두 번째 한국시리즈 우승.'},{y:2011,text:'김윤배의 11번을 구단 첫 영구결번으로 지정.'},{y:2022,text:'박무열 은퇴와 함께 10번도 사직에 영구히 남다.'}],
    legends:[
      {id:'lore:BW:10',retiredNo:true,name:'박무열',no:10,pos:'1루수·지명타자',career:'부산 2001–2011·2017–2022 · 일본·미국 2012–2016',summary:'부산에서 자라 해외를 거쳐 돌아온 중심 타자. 2022년 은퇴.',events:[{y:2001,text:'부산에서 프로 생활 시작.'},{y:2010,text:'타격 7관왕·9경기 연속 홈런·정규시즌 MVP.'},{y:2017,text:'일본과 미국에서의 도전을 마치고 부산 복귀.'},{y:2022,text:'선수 생활을 마감하고 10번 영구결번.'}]},
      {id:'lore:BW:11',retiredNo:true,name:'김윤배',no:11,pos:'투수',career:'부산 1983–1988 · 대구 1989–1990 · 1990년 은퇴',summary:'1984년 한국시리즈의 네 승리를 모두 책임진 부산의 에이스.',events:[{y:1983,text:'부산 구단 입단.'},{y:1984,text:'정규시즌 MVP, 한국시리즈 4승으로 첫 우승 견인.'},{y:1990,text:'프로 선수 생활 마감.'},{y:2011,text:'11번이 구단 첫 영구결번으로 지정.'}]}
    ]},
  9:{since:2011,root:'2011년 창단 · 2013년 1군 리그 참가',region:'창원·경남',identity:'지역의 오랜 야구 열기를 바탕으로 빠르게 정상에 오른 신생 구단.',fans:'마산에서 이어진 야구 사랑을 창원의 새 구장으로 잇는 팬층.',
    titles:[{y:2020,kind:'ks'}],
    events:[{y:2011,text:'창원을 연고로 신생 구단 창단.'},{y:2013,text:'1군 리그 참가, 베테랑과 신예가 함께 출발.'},{y:2014,text:'1군 진입 두 번째 해 첫 포스트시즌 진출.'},{y:2016,text:'구단 첫 한국시리즈 진출.'},{y:2020,text:'창단 첫 정규시즌·한국시리즈 통합우승.'}],
    legends:[
      {id:'lore:CA:27',name:'남궁찬',no:27,pos:'1루수·지명타자',career:'창원 2013–2017 · 2017년 은퇴',summary:'신생 구단의 젊은 타선에 경험과 중심을 더한 베테랑.',events:[{y:2013,text:'1군 리그 출발을 앞둔 창원에 합류.'},{y:2015,text:'창원에서 개인 통산 300홈런 달성.'},{y:2017,text:'창원에서 선수 생활 마감.'}]},
      {id:'lore:CA:54',name:'표상률',no:54,pos:'투수',career:'창원 2013–2015 · 2015년 은퇴',summary:'새 기회를 얻어 재기에 성공하고 신생 마운드의 버팀목이 된 투수.',events:[{y:2013,text:'창원에 합류해 1군 무대 복귀.'},{y:2015,text:'40세 시즌에 11승을 거두고 은퇴.'}]}
    ]}
};
/* Club figures (owner 12-03, FM club profile): three tiers per club, in FM's Korean words and order.
   leg 전설적인 선수 (players and managers at the very top) · sym 상징적인 인물 · fav 좋아하는 인물 (fan favourite, big moments).
   {ref} reuses a CLUB_LORE legends entry (same id, same sheet). All names are fictional; careers are fictionalized.
   Static reference data: never copied into G, never reserves shirt numbers (only CLUB_LORE legends retiredNo do). */
const CLUB_LORE_FIGS={
  0:[{ref:'lore:SC:41',tier:'leg'},{ref:'lore:SC:33',tier:'leg'},
    {id:'lore:SC:f1',tier:'leg',name:'석주완',role:'선수',pos:'투수',career:'서울 1993–1997·2002–2004',summary:'1994년 우승을 이끈 좌완 에이스. 마운드 위 기백으로 세대를 사로잡았다.'},
    {id:'lore:SC:m1',tier:'leg',name:'도명환',role:'감독',pos:'감독',career:'코메츠 2023–2025',summary:'29년의 기다림을 끝내고 2023년 한국시리즈 우승을 안긴 감독.'},
    {id:'lore:SC:f2',tier:'sym',name:'구명환',role:'선수',pos:'외야수',career:'서울 1997–2016',summary:'빠른 발과 정교한 타격으로 20년 가까이 외야를 지킨 프랜차이즈 스타.'},
    {id:'lore:SC:f3',tier:'sym',name:'나경수',role:'선수',pos:'유격수',career:'서울 1994–2004',summary:'1994년 신인 돌풍의 중심에 섰던 리드오프 유격수.'},
    {id:'lore:SC:f4',tier:'sym',name:'윤채성',role:'선수',pos:'외야수',career:'서울 1994–2004',summary:'고졸 신인으로 우승 타선에 합류한 호쾌한 왼손 타자.'},
    {id:'lore:SC:f5',tier:'sym',name:'하도겸',role:'선수',pos:'1루수',career:'서울 1993–2007',summary:'신인 트리오의 한 축으로 오래 1루를 지킨 성실한 타자.'},
    {id:'lore:SC:m2',tier:'sym',name:'고석진',role:'감독',pos:'감독',career:'서울 1990',summary:'새 이름으로 출발한 첫해에 우승을 일군 감독.'},
    {id:'lore:SC:f6',tier:'fav',name:'권태풍',role:'선수',pos:'외야수',career:'코메츠 2015–2024',summary:'2023년 한국시리즈 결승 홈런 한 방으로 잠실의 영웅이 된 외야수.'},
    {id:'lore:SC:f7',tier:'fav',name:'채윤기',role:'선수',pos:'불펜투수',career:'서울 2003–2015',summary:'수술을 여러 번 이겨 내고 마운드로 돌아온 불펜의 근성.'},
    {id:'lore:SC:f8',tier:'fav',name:'민경택',role:'선수',pos:'포수',career:'서울 1990–1999',summary:'1990년 신인으로 우승 안방을 지킨 포수.'}],
  1:[{ref:'lore:SH:21',tier:'leg'},{ref:'lore:SH:18',tier:'leg'},
    {id:'lore:SH:m1',tier:'leg',name:'위상훈',role:'감독',pos:'감독',career:'하운즈 2015–2022',summary:'일곱 시즌 연속 한국시리즈에 오르며 세 번 정상에 선 감독.'},
    {id:'lore:SH:m2',tier:'leg',name:'연석주',role:'감독',pos:'감독',career:'서울 1995–2003',summary:'1995년과 2001년 두 번의 우승을 이끈 덕장.'},
    {id:'lore:SH:f1',tier:'sym',name:'소윤겸',role:'선수',pos:'유격수',career:'하운즈 2004–2024',summary:'세 번의 우승 내야를 책임진 수비의 달인.'},
    {id:'lore:SH:f2',tier:'sym',name:'금보현',role:'선수',pos:'포수·지명타자',career:'서울 1999–2012',summary:'밝은 성격과 장타로 더그아웃 분위기를 이끈 포수.'},
    {id:'lore:SH:f3',tier:'sym',name:'데릭 홀스턴',role:'선수',pos:'투수',career:'하운즈 2011–2017',summary:'일곱 시즌을 뛰며 두 번의 우승을 함께한 외국인 에이스.'},
    {id:'lore:SH:f4',tier:'sym',name:'노은찬',role:'선수',pos:'외야수',career:'서울 1995–2003',summary:'도루와 넓은 수비 범위로 1990년대 후반을 수놓은 리드오프.'},
    {id:'lore:SH:f5',tier:'sym',name:'탁영길',role:'선수',pos:'투수',career:'대전·서울 1983–1995',summary:'노히트노런을 남긴 기교파 선발.'},
    {id:'lore:SH:f6',tier:'fav',name:'방석구',role:'선수',pos:'외야수',career:'대전 1982–1984',summary:'원년 한국시리즈에서 만루 홈런을 터뜨린 사나이.'},
    {id:'lore:SH:f7',tier:'fav',name:'서준혁',role:'선수',pos:'외야수',career:'하운즈 2006–2013',summary:'몸을 날리는 수비와 도루로 사랑받은 테이블세터.'},
    {id:'lore:SH:f8',tier:'fav',name:'함동민',role:'선수',pos:'불펜투수',career:'서울 1997–2006',summary:'2001년 가을 연투로 우승 불펜을 버틴 투수.'}],
  2:[{ref:'lore:IS:0',tier:'leg'},
    {id:'lore:IS:m1',tier:'leg',name:'허진목',role:'감독',pos:'감독',career:'인천 2007–2011',summary:'4년 동안 세 번의 우승으로 인천 왕조를 세운 감독.'},
    {id:'lore:IS:f1',tier:'leg',name:'남기혁',role:'선수',pos:'포수',career:'인천 2003–2013',summary:'투수를 이끄는 볼 배합으로 왕조의 안방을 지킨 포수.'},
    {ref:'lore:IS:36',tier:'sym'},
    {id:'lore:IS:f2',tier:'sym',name:'조태율',role:'선수',pos:'2루수',career:'인천 2005–2013',summary:'악착같은 주루와 근성으로 왕조 타선의 첫머리를 맡은 2루수.'},
    {id:'lore:IS:f3',tier:'sym',name:'길소원',role:'선수',pos:'불펜투수',career:'인천 2001–2011',summary:'잠수함 투구로 왕조의 뒷문을 잠근 불펜.'},
    {id:'lore:IS:m2',tier:'sym',name:'브라이언 콜트',role:'감독',pos:'감독',career:'인천 2017–2018',summary:'두 시즌 만에 네 번째 우승을 안기고 떠난 외국인 감독.'},
    {id:'lore:IS:m3',tier:'sym',name:'표진하',role:'감독',pos:'감독',career:'시걸스 2021–2022',summary:'새 이름의 첫 우승을 지휘한 투수 출신 감독.'},
    {id:'lore:IS:f4',tier:'fav',name:'차윤오',role:'선수',pos:'외야수',career:'인천 2012–2022',summary:'2018년 한국시리즈 연장 결승 홈런으로 기억되는 외야수.'},
    {id:'lore:IS:f5',tier:'fav',name:'전하람',role:'선수',pos:'투수',career:'인천 2006–2014',summary:'2007년 한국시리즈 깜짝 선발 호투로 흐름을 바꾼 신인.'},
    {id:'lore:IS:f6',tier:'fav',name:'송은재',role:'선수',pos:'불펜투수',career:'인천 2000–2012',summary:'창단 첫해부터 궂은일을 도맡은 불펜 맏형.'}],
  3:[{ref:'lore:SS:6',tier:'leg'},
    {id:'lore:SS:m1',tier:'leg',name:'마도균',role:'감독',pos:'감독',career:'수원 2019–2025',summary:'막내 구단을 첫 가을야구와 첫 통합우승으로 이끈 감독.'},
    {ref:'lore:SS:61',tier:'sym'},
    {id:'lore:SS:f1',tier:'sym',name:'염태하',role:'선수',pos:'투수',career:'수원 2015–2023',summary:'잠수함 토종 에이스로 우승 선발진의 중심이 된 투수.'},
    {id:'lore:SS:f2',tier:'sym',name:'라몬 에스피노',role:'선수',pos:'외야수',career:'수원 2017–2020',summary:'정규시즌 MVP에 오른 장타력의 외국인 타자.'},
    {id:'lore:SS:f3',tier:'sym',name:'유태석',role:'선수',pos:'포수',career:'수원 2015–2024',summary:'창단 초기부터 투수진을 다독인 안방마님.'},
    {id:'lore:SS:f4',tier:'fav',name:'한빛나',role:'선수',pos:'투수',career:'수원 2018–2023',summary:'2021년 한국시리즈 선발승으로 첫 우승에 힘을 보탠 투수.'},
    {id:'lore:SS:f5',tier:'fav',name:'배지운',role:'선수',pos:'외야수',career:'수원 2015–2020',summary:'1군 첫 승리 경기에서 결승타를 친 창단 멤버.'},
    {id:'lore:SS:f6',tier:'fav',name:'석하준',role:'선수',pos:'내야수',career:'수원 2015–2022',summary:'어느 자리든 메운 유틸리티로 팬들의 응원가를 얻은 선수.'}],
  4:[{id:'lore:GS:f1',tier:'leg',name:'임하솔',role:'선수',pos:'2루수',career:'스톰 2008–2021',summary:'한 시즌 200안타를 넘기고 MVP에 오른 육성 신화.'},
    {id:'lore:GS:f2',tier:'leg',name:'모태준',role:'선수',pos:'1루수',career:'스톰 2011–2021',summary:'4년 연속 홈런왕으로 독립 구단의 간판이 된 거포.'},
    {ref:'lore:GS:29',tier:'sym'},{ref:'lore:GS:1',tier:'sym'},
    {id:'lore:GS:f3',tier:'sym',name:'곽도윤',role:'선수',pos:'유격수',career:'스톰 2008–2014',summary:'유격수로 40홈런을 넘긴 공격형 내야수.'},
    {id:'lore:GS:m1',tier:'sym',name:'송현기',role:'감독',pos:'감독',career:'스톰 2013–2016',summary:'첫 가을야구와 첫 한국시리즈 진출을 이끈 감독.'},
    {id:'lore:GS:f4',tier:'fav',name:'정대한',role:'선수',pos:'투수',career:'스톰 2010–2020',summary:'신고선수에서 선발 로테이션까지 올라선 노력파.'},
    {id:'lore:GS:f5',tier:'fav',name:'김하윤',role:'선수',pos:'외야수',career:'스톰 2012–2019',summary:'2014년 플레이오프 결승 홈런으로 첫 한국시리즈 문을 연 외야수.'},
    {id:'lore:GS:f6',tier:'fav',name:'오세림',role:'선수',pos:'포수',career:'스톰 2009–2018',summary:'젊은 투수들을 키워 낸 묵묵한 안방.'}],
  5:[{ref:'lore:DR:35',tier:'leg'},{ref:'lore:DR:21',tier:'leg'},
    {id:'lore:DR:f1',tier:'leg',name:'엄기태',role:'선수',pos:'투수',career:'대전 1992–2009',summary:'161승을 쌓으며 1999년 우승 선발진을 이끈 에이스.'},
    {id:'lore:DR:f2',tier:'leg',name:'도건우',role:'선수',pos:'1루수',career:'대전 2001–2020',summary:'정교함과 장타를 겸비하고 대전에서 선수 생활을 마친 4번 타자.'},
    {id:'lore:DR:f3',tier:'sym',name:'주한결',role:'선수',pos:'마무리투수',career:'대전 1993–2010',summary:'1999년 한국시리즈 MVP. 대전 마운드의 철벽 마무리.'},
    {id:'lore:DR:m1',tier:'sym',name:'문재석',role:'감독',pos:'감독',career:'대전 1998–2000',summary:'구단 첫 한국시리즈 우승을 지휘한 감독.'},
    {id:'lore:DR:f4',tier:'sym',name:'로이 브랜튼',role:'선수',pos:'외야수',career:'대전 1999–2006',summary:'우승 해에 합류해 여덟 시즌을 함께한 외국인 타자.'},
    {id:'lore:DR:m2',tier:'sym',name:'피정목',role:'감독',pos:'감독',career:'레드폭스 2005–2009',summary:'노장들을 다독여 가을야구로 돌아온 감독.'},
    {id:'lore:DR:f5',tier:'fav',name:'맹지훈',role:'선수',pos:'3루수',career:'대전 2000–2009',summary:'꽃처럼 화려한 3루 수비로 사랑받은 내야수.'},
    {id:'lore:DR:f6',tier:'fav',name:'홍준기',role:'선수',pos:'포수',career:'대전 1986–1997',summary:'창단 첫해부터 안방을 지킨 원년 멤버.'},
    {id:'lore:DR:f7',tier:'fav',name:'나동철',role:'선수',pos:'불펜투수',career:'레드폭스 2015–2024',summary:'긴 암흑기에도 마운드를 지켜 팬들의 박수를 받은 불펜.'}],
  6:[{ref:'lore:GB:18',tier:'leg'},{ref:'lore:GB:7',tier:'leg'},
    {id:'lore:GB:m1',tier:'leg',name:'마철웅',role:'감독',pos:'감독',career:'광주 1983–2000',summary:'열여덟 시즌 동안 아홉 번 정상에 오른 왕조의 사령탑.'},
    {id:'lore:GB:f1',tier:'leg',name:'변주옥',role:'선수',pos:'1루수·투수',career:'광주 1982–1995',summary:'원년 투타를 겸하고 홈런왕에 오른 왕조의 첫 주포.'},
    {id:'lore:GB:f2',tier:'leg',name:'육태민',role:'선수',pos:'투수',career:'광주 1989–2005',summary:'열 시즌 연속 두 자릿수 승리를 거둔 잠수함 에이스.'},
    {id:'lore:GB:f3',tier:'sym',name:'전우석',role:'선수',pos:'포수',career:'광주 1986–1997',summary:'왕조 투수들의 공을 받아 낸 안방.'},
    {id:'lore:GB:f4',tier:'sym',name:'국현모',role:'선수',pos:'3루수',career:'광주 1986–1993',summary:'큰 경기에 강한 해결사로 한국시리즈마다 결정타를 날렸다.'},
    {id:'lore:GB:f5',tier:'sym',name:'설진표',role:'선수',pos:'외야수',career:'광주 1983–1995',summary:'왕조 초기 타선을 이끈 교타자.'},
    {id:'lore:GB:m2',tier:'sym',name:'한기욱',role:'감독',pos:'감독',career:'블레이즈 2008–2011',summary:'새 이름으로 첫 우승을 일군 감독.'},
    {id:'lore:GB:m3',tier:'sym',name:'염승도',role:'감독',pos:'감독',career:'블레이즈 2015–2019',summary:'형님 리더십으로 2017년 통합우승을 이끈 감독.'},
    {id:'lore:GB:f6',tier:'sym',name:'마커스 벨린',role:'선수',pos:'투수',career:'블레이즈 2016–2018',summary:'20승 시즌으로 2017년 우승을 이끈 외국인 에이스.'},
    {id:'lore:GB:m4',tier:'sym',name:'계도형',role:'감독',pos:'감독',career:'블레이즈 2010–2019 선수 · 2024–2025 감독',summary:'선수로 뛴 팀에서 감독 첫해 열두 번째 우승을 안겼다.'},
    {id:'lore:GB:f7',tier:'fav',name:'문기훈',role:'선수',pos:'외야수',career:'블레이즈 2008–2019',summary:'2009년 한국시리즈 7차전 끝내기 홈런의 주인공.'},
    {id:'lore:GB:f8',tier:'fav',name:'봉재민',role:'선수',pos:'포수',career:'광주 2000–2016',summary:'2009년 우승 주장으로 안방을 지킨 포수.'},
    {id:'lore:GB:f9',tier:'fav',name:'백시온',role:'선수',pos:'2루수',career:'블레이즈 2009–2019',summary:'신인으로 한국시리즈 무대에서 홈런을 친 2루수.'},
    {id:'lore:GB:f10',tier:'fav',name:'주원석',role:'선수',pos:'투수',career:'광주 1987–1996',summary:'선발과 불펜을 가리지 않고 던진 왕조의 살림꾼.'}],
  7:[{ref:'lore:DT:36',tier:'leg'},{ref:'lore:DT:10',tier:'leg'},
    {id:'lore:DT:m1',tier:'leg',name:'성낙준',role:'감독',pos:'감독',career:'대구 2011–2016',summary:'4년 연속 통합우승을 이끈 대구 왕조의 감독.'},
    {id:'lore:DT:f1',tier:'leg',name:'반석훈',role:'선수',pos:'마무리투수',career:'대구 2005–2013·2016–2024',summary:'흔들림 없는 돌직구로 여러 우승의 마지막 아웃을 잡은 마무리.'},
    {id:'lore:DT:f2',tier:'leg',name:'도윤재',role:'선수',pos:'외야수',career:'대구 1983–1988',summary:'통산 타율 3할 3푼을 넘긴 타격의 장인.'},
    {id:'lore:DT:f3',tier:'sym',name:'엄주혁',role:'선수',pos:'포수',career:'대구 1982–1997',summary:'원년 1호 홈런과 타격 3관왕을 남긴 공격형 포수.'},
    {id:'lore:DT:f4',tier:'sym',name:'황보선',role:'선수',pos:'유격수',career:'대구 2005–2010',summary:'2005·2006년 연속 우승 내야를 이끈 유격수.'},
    {id:'lore:DT:f5',tier:'sym',name:'탁민규',role:'선수',pos:'투수',career:'대구 2000–2014',summary:'2006년 한국시리즈 선발과 불펜을 오간 투혼의 에이스.'},
    {id:'lore:DT:m2',tier:'sym',name:'구석현',role:'감독',pos:'감독',career:'대구 2005–2010',summary:'지키는 야구로 두 번의 우승을 거둔 투수 출신 감독.'},
    {id:'lore:DT:f6',tier:'sym',name:'은재곤',role:'선수',pos:'3루수',career:'대구 1994–2007',summary:'골든글러브 여섯 번의 3루 수비 장인.'},
    {id:'lore:DT:f7',tier:'fav',name:'고정한',role:'선수',pos:'1루수',career:'대구 2001–2003',summary:'2002년 한국시리즈 6차전 끝내기 홈런으로 첫 우승을 확정했다.'},
    {id:'lore:DT:f8',tier:'fav',name:'왕찬수',role:'선수',pos:'3루수',career:'대구 2004–2015',summary:'유쾌한 세리머니와 클러치 장타로 팬들의 웃음을 책임진 선수.'},
    {id:'lore:DT:f9',tier:'fav',name:'채윤성',role:'선수',pos:'불펜투수',career:'대구 2009–2016',summary:'4연패 왕조의 필승조 셋업맨.'}],
  8:[{ref:'lore:BW:11',tier:'leg'},{ref:'lore:BW:10',tier:'leg'},
    {id:'lore:BW:f1',tier:'leg',name:'신기철',role:'선수',pos:'투수',career:'부산 1986–1997',summary:'완투를 밥 먹듯 하며 사직 마운드를 지킨 고독한 에이스.'},
    {id:'lore:BW:f2',tier:'sym',name:'하동규',role:'선수',pos:'투수',career:'부산 1992–2008',summary:'신인 해 한국시리즈 2승으로 두 번째 우승을 안긴 투수.'},
    {id:'lore:BW:f3',tier:'sym',name:'옥재훈',role:'선수',pos:'2루수',career:'부산 1991–2004',summary:'근성의 상징. 부상을 안고도 뛰던 부산의 2루수.'},
    {id:'lore:BW:m1',tier:'sym',name:'명기수',role:'감독',pos:'감독',career:'부산 1984 · 1991–1993',summary:'1984년과 1992년 두 번의 우승을 모두 지휘한 감독.'},
    {id:'lore:BW:m2',tier:'sym',name:'데니스 홀랜드',role:'감독',pos:'감독',career:'부산 2008–2010',summary:'두려움 없는 야구로 사직에 가을야구를 되살린 외국인 감독.'},
    {id:'lore:BW:f4',tier:'sym',name:'마누엘 로사',role:'선수',pos:'1루수·지명타자',career:'부산 1999–2007',summary:'괴력의 장타로 사직을 들썩이게 한 외국인 타자.'},
    {id:'lore:BW:f5',tier:'sym',name:'노준표',role:'선수',pos:'2루수',career:'부산 1999–2014',summary:'오랜 세월 주장을 맡아 팀의 중심을 잡은 내야수.'},
    {id:'lore:BW:f6',tier:'fav',name:'권태산',role:'선수',pos:'외야수',career:'부산 1983–1991',summary:'1984년 한국시리즈 7차전 역전 3점 홈런의 주인공.'},
    {id:'lore:BW:f7',tier:'fav',name:'오대근',role:'선수',pos:'투수',career:'부산 1994–2004',summary:'1999년 플레이오프 마지막 경기 역투로 기억되는 투수.'},
    {id:'lore:BW:f8',tier:'fav',name:'박우람',role:'선수',pos:'외야수',career:'부산 2008–2015',summary:'응원가 떼창이 가장 컸던 사직의 인기 외야수.'}],
  9:[{id:'lore:CA:m1',tier:'leg',name:'남도율',role:'감독',pos:'감독',career:'창원 2019–2021',summary:'창단 첫 정규시즌·한국시리즈 통합우승을 이끈 감독.'},
    {id:'lore:CA:f1',tier:'leg',name:'연태경',role:'선수',pos:'외야수',career:'창원 2013–2021',summary:'1군 첫해부터 함께한 창단 멤버 프랜차이즈 스타.'},
    {ref:'lore:CA:27',tier:'sym'},
    {id:'lore:CA:f2',tier:'sym',name:'하준석',role:'선수',pos:'포수',career:'창원 2019–2022',summary:'2020년 한국시리즈 MVP로 첫 우승을 확정한 포수.'},
    {id:'lore:CA:f3',tier:'sym',name:'조던 브라이스',role:'선수',pos:'1루수',career:'창원 2014–2016',summary:'40홈런·40도루와 MVP를 남긴 외국인 타자.'},
    {id:'lore:CA:m2',tier:'sym',name:'고창훈',role:'감독',pos:'감독',career:'창원 2012–2018',summary:'신생 구단을 2년 만에 가을야구로 올린 창단 감독.'},
    {ref:'lore:CA:54',tier:'fav'},
    {id:'lore:CA:f4',tier:'fav',name:'어진태',role:'선수',pos:'내야수',career:'창원 2013–2020',summary:'첫 우승 시리즈에서 깜짝 활약한 베테랑 내야수.'},
    {id:'lore:CA:f5',tier:'fav',name:'진하늘',role:'선수',pos:'불펜투수',career:'창원 2014–2019',summary:'마산 시절 불펜의 막내로 응원받은 투수.'}]
};
/* 싫어하는 인물 (dis): mild, invented episodes with no single real counterpart (left for the rival, public feud). */
for(const [k,f] of [
  [0,{id:'lore:SC:d1',tier:'dis',name:'탁무성',role:'선수',pos:'투수',career:'서울 1996–2001',summary:'FA 직후 같은 구장을 쓰는 라이벌로 떠나 더비 때마다 야유를 받았다.'}],
  [1,{id:'lore:SH:d1',tier:'dis',name:'편재웅',role:'감독',pos:'감독',career:'하운즈 2012',summary:'부임 첫해 선수단과 공개 갈등을 빚고 시즌 도중 물러났다.'}],
  [6,{id:'lore:GB:d1',tier:'dis',name:'권오찬',role:'선수',pos:'외야수',career:'광주 2003–2010',summary:'FA로 대구에 가며 남긴 말 한마디로 팬들의 원성을 샀다.'}],
  [7,{id:'lore:DT:d1',tier:'dis',name:'제갈윤',role:'선수',pos:'투수',career:'대구 1998–2004',summary:'연봉 분쟁 끝에 훈련을 거부하다 트레이드됐다.'}],
  [8,{id:'lore:BW:d1',tier:'dis',name:'노경탁',role:'선수',pos:'내야수',career:'부산 2005–2012',summary:'주장 완장을 내려놓자마자 라이벌로 이적해 사직의 야유를 받았다.'}]
])CLUB_LORE_FIGS[k].push(f);
