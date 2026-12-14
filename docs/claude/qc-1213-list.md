# 프런트야구 QC 수정 목록

## 저장·복구

- [여러 탭에서 이어하기를 누르면 다른 슬롯이 열리는 오류](https://github.com/kkhkkh20-bit/front-office/commit/611e9bcc2b493b18e74003d4760ea5e6726c9985)
- [첫 화면에서 선택한 슬롯이 로딩·재시도 중 바뀌는 오류](https://github.com/kkhkkh20-bit/front-office/commit/dc3d03e6e4115940d3052a5040b1d8a1991ce7b8)
- [저장 목록을 읽지 못할 때 정상 세이브의 이어하기가 사라지는 오류](https://github.com/kkhkkh20-bit/front-office/commit/13f1c8837606eeddf47000e758ffb04875a7fb2d)
- [다른 탭을 열면 진행 중인 저장이 취소되는 오류](https://github.com/kkhkkh20-bit/front-office/commit/a97525da660ce0e042f26eceb07dc59397297777)
- [새 게임·불러오기·가져오기 중 미저장 진행 상황 보호](https://github.com/kkhkkh20-bit/front-office/commit/1d02bfe3a86329b78d9e590c06e3f30b9a7cdf32)
- [슬롯별 삭제·덮어쓰기 확인창 위치와 만료 처리](https://github.com/kkhkkh20-bit/front-office/commit/3799e5ca8524418bf71ff59afe68d6d562fe045b)
- [백업 메뉴 대신 다음 슬롯이 눌리는 오류](https://github.com/kkhkkh20-bit/front-office/commit/70859221706f97da02c15bd50b130aa65fbb1b49)
- [저장 실패 시 잘못된 성공 알림](https://github.com/kkhkkh20-bit/front-office/commit/120891f7669b77b667df680daf925a6e7540e328)
- [저장 공간 부족 시 진행 상황 파일 백업](https://github.com/kkhkkh20-bit/front-office/commit/751424f2e3d3ea7d82d64262af012c68338a5edd)
- [저장 확인 중 다른 슬롯에 재저장되거나 복원 시점이 바뀌는 오류](https://github.com/kkhkkh20-bit/front-office/commit/f268ccff5539a466bd0069715ed40569462678c8)
- [첫 겨울 세이브를 불러올 때 전년도 신인이 중복 생성되는 오류](https://github.com/kkhkkh20-bit/front-office/commit/38365fccfc9a17280edc39a9c4c6c05b2698daab)
- [구버전 저장 복구 시 이후 경기의 난수 순서가 바뀌는 오류](https://github.com/kkhkkh20-bit/front-office/commit/ce97d646d31b97a9345ca191d30a17eca0043fcc)
- [창단·구단명 변경 후 이어하기의 구단명 표시](https://github.com/kkhkkh20-bit/front-office/commit/1cc918d47f46dd74ee69bb270be81616594eea32)

## 선수·스카우트·구종

- [투타 겸업 선수의 보조 포지션·결정 메일에서 실제 능력치 노출](https://github.com/kkhkkh20-bit/front-office/commit/5284aa03cea0d5d2e1eb0ac4488fab7b10ecb975)
- [아시아쿼터 선수의 시장 복귀 시 능력치·잠재력 이중 하락](https://github.com/kkhkkh20-bit/front-office/commit/e5e42171c0bb88deb44792c602f5500672c6e0cb)
- [미사용·상실 구종이 경기 결과에 영향을 주는 오류](https://github.com/kkhkkh20-bit/front-office/commit/c241831f2abaa37414f9dce2a7a2aeb9d3eafc92)
- [캠프 구종 습득 후 구사율 합계와 구종 수 제한](https://github.com/kkhkkh20-bit/front-office/commit/c241831f2abaa37414f9dce2a7a2aeb9d3eafc92)
- [기존 세이브의 초과 구종 보존·편집 안내](https://github.com/kkhkkh20-bit/front-office/commit/48d903ec460a0b591f899c0070ad209413f72f41)
- [선수 상세·요약 카드·중계의 스카우트 평가 불일치](https://github.com/kkhkkh20-bit/front-office/commit/d64079b5c4977e5e16585a2ed843250ce30da842)
- [던지지 않는 구종이 결정구로 표시되는 오류](https://github.com/kkhkkh20-bit/front-office/commit/d64079b5c4977e5e16585a2ed843250ce30da842)
- [구속 차트에서 실제 구위가 드러나는 오류와 구속 반올림](https://github.com/kkhkkh20-bit/front-office/commit/d64079b5c4977e5e16585a2ed843250ce30da842)
- [구속 단위 혼동으로 느린 공이 강점으로 표시되는 오류](https://github.com/kkhkkh20-bit/front-office/commit/822cbc72aa71157549f48b251bb74f5f93c2266d)
- [선수 조회만으로 리더십·성격이 저장되는 오류](https://github.com/kkhkkh20-bit/front-office/commit/efb59c7e0ed2c6940832513260298fea53e5f25b)
- [이적 당시 평가에 선수의 현재 능력치가 섞이는 오류](https://github.com/kkhkkh20-bit/front-office/commit/209bd6a0f8a53c788e88c20e6e74b11f2121198c)
- [미관찰 투수의 선수 비교·명단·트레이드 검색 구속 노출](https://github.com/kkhkkh20-bit/front-office/commit/209bd6a0f8a53c788e88c20e6e74b11f2121198c)
- [숨은 종합 능력치로 팀 내 순위와 비슷한 선수를 제시하는 오류](https://github.com/kkhkkh20-bit/front-office/commit/209bd6a0f8a53c788e88c20e6e74b11f2121198c)
- [선수 비교·명단·경기 전 화면에서 능력치가 두 번 반올림되는 오류](https://github.com/kkhkkh20-bit/front-office/commit/209bd6a0f8a53c788e88c20e6e74b11f2121198c)
- [20~80점 선수 비교에서 동점인데도 우위를 표시하는 오류](https://github.com/kkhkkh20-bit/front-office/commit/209bd6a0f8a53c788e88c20e6e74b11f2121198c)
- [보직 미배정 투수의 숨은 체력으로 보직·리그 평균을 표시하는 오류](https://github.com/kkhkkh20-bit/front-office/commit/7e5da9e9841bc3ac06f049591ff23d3f68664c6e)

## 선수단·인사·계약

- [불러오기·긴급 콜업 시 불필요한 엔트리 변경과 1군 정원 초과](https://github.com/kkhkkh20-bit/front-office/commit/6b67e6acf64e8ba213bc7867e2fa4fb453a1a174)
- [내부 승격 대상 코치가 감독 후보에 중복 노출되는 오류](https://github.com/kkhkkh20-bit/front-office/commit/5e1e53c88993e9861525eaee19351f892334f1af)
- [감독 승격·사전 계약 후 다른 구단의 중복 영입](https://github.com/kkhkkh20-bit/front-office/commit/5e1e53c88993e9861525eaee19351f892334f1af)
- [은퇴 선수의 프런트 초청 자격과 후보 목록 누락](https://github.com/kkhkkh20-bit/front-office/commit/7f8bce5960563561d5cd7c15709f3ed392dc353f)
- [베테랑 연장 계약의 잘못된 협상 불가 사유](https://github.com/kkhkkh20-bit/front-office/commit/f1f3363447469328c0b9206885c0539f30b49a2d)
- [기한이 지난 연장 계약 요청의 무응답](https://github.com/kkhkkh20-bit/front-office/commit/df12a1f6c05b9f565962657401c3812d9b5dabf5)
- [삼각 트레이드의 시즌 내 재트레이드 제한 안내](https://github.com/kkhkkh20-bit/front-office/commit/993e97f35740c1fb09c3f8896bfe5852ea69cc40)
- [트레이드 승인 결과의 언론 평가·팬 반응 누락과 제목 중복](https://github.com/kkhkkh20-bit/front-office/commit/26a3a1957041421d5342a5d03ba11885f51d4847)
- [만료된 스폰서 필터와 관중 목표·특약 표시](https://github.com/kkhkkh20-bit/front-office/commit/874de4716f1f8781bdaf59981c0611d9b0f2eb7e)
- [스폰서 제안 표 잘림과 중복 문구](https://github.com/kkhkkh20-bit/front-office/commit/1aa00a4e74b233fe78a33a4b59c364a87c579ea7)

## 경기·일정·기록

- [서스펜디드 경기 재개 후 투타 겸업 지명타자의 타격 기록 누락·중복](https://github.com/kkhkkh20-bit/front-office/commit/e8d3e67eb2b3857ec5b9caeb0368bfc26c2734d6)
- [양대 리그의 구단별 홈·원정 경기 수 불균형](https://github.com/kkhkkh20-bit/front-office/commit/f29a62c9c94da3e6e496027eecd7563756e7419e)
- [20구단 지구 내 맞대결의 홈 경기 편중과 공용 구장 배정](https://github.com/kkhkkh20-bit/front-office/commit/f836de69b7dc05030a95833bc8cf75223d033544)
- [확장 리그의 장기 연속 원정·홈 일정 완화](https://github.com/kkhkkh20-bit/front-office/commit/62a73fb54ae9cfb36038e729d85876d53e363296)
- [최종전 중계가 끝나기 전 순위 결정전 대진 노출](https://github.com/kkhkkh20-bit/front-office/commit/c6f760b8e852b822a389c5cf9990111d8ce820ac)

## 메일·학교·팬

- [비서 이름 변경 후 새 메일·환영 문구에 이전 이름이 남는 오류](https://github.com/kkhkkh20-bit/front-office/commit/1bafa236ab363cf8b537b3dc97b3c298350b7284)
- [받은편지함 필터별 날짜 접기와 읽은 메일 삭제](https://github.com/kkhkkh20-bit/front-office/commit/8bcc85d06fd759cce9ce9c1226e610cb10ac3325)
- [메일 메뉴를 닫은 뒤 남는 동작과 선택지](https://github.com/kkhkkh20-bit/front-office/commit/1a42b5bf367614f7d053c700bb6b2f6da929331c)
- [지난 학교 요청 메일로 새 안건이 처리되는 오류](https://github.com/kkhkkh20-bit/front-office/commit/dc7529b0f4473e312ea17eebdba015b661ba44ea)
- [시즌 중 구단을 옮긴 뒤 팬 증감 수와 원인별 합계 불일치](https://github.com/kkhkkh20-bit/front-office/commit/084048e6ad70e6e5a6ee268fe7727b84fbf1b13b)
- [모바일 팬 순위표의 구단명·관중·팬 수 겹침](https://github.com/kkhkkh20-bit/front-office/commit/c37b5affb756dc716a104abd961e64cf43cd5521)
- [만료된 팬 투표 메일 연결과 화면 회전 후 투표 링크](https://github.com/kkhkkh20-bit/front-office/commit/12afcaca8ec7bdcf0f60a22a19ed3aa838b82087)
- [고교 신입생 영입 확률의 학교 명성 반영 안내](https://github.com/kkhkkh20-bit/front-office/commit/bdc2a56814b4312e4cc364fac4ac3e8e2c220f25)

## 조작·화면·에디터

- [다른 세이브로 넘어가는 미적용 에디터 입력값](https://github.com/kkhkkh20-bit/front-office/commit/72f34fef206959b0d58269414786e1cbca744edc)
- [등번호·구단 색상 수정 후 남는 오류 경고](https://github.com/kkhkkh20-bit/front-office/commit/7cad9f8f9848fcba547a6e210723383b55a6f85c)
- [창단 드래프트 터치 영역과 FA·감독·구단주 화면의 빈 공간](https://github.com/kkhkkh20-bit/front-office/commit/7156284db36830c170f2e0d3024cbffadd215230)
- [PC 트레이드 이력 메뉴 잘림](https://github.com/kkhkkh20-bit/front-office/commit/156020c9b049c40ce25962faf1210857b0ec5d5e)
- [좁은 휴대폰에서 트레이드 탭 네 개의 글자 잘림](https://github.com/kkhkkh20-bit/front-office/commit/25770ee2523cd7990e49067105c69d2588febed1)
- [모바일 상단의 구단명·날짜·예산 겹침](https://github.com/kkhkkh20-bit/front-office/commit/5446732c0a329b0d1697d2d354422cf5426191c8)
- [모바일 하위 탭과 팬 보고서 필터 잘림](https://github.com/kkhkkh20-bit/front-office/commit/51c07c29d9f96a4df185caf06df19fd02189fb3b)
- [라인업 탭·기록 범위·화면 회전 후 숨은 열 기준 정렬](https://github.com/kkhkkh20-bit/front-office/commit/88e69ae62c79589b1faa4ffc538874a4d84a50bc)
- [경기 계획 표의 정렬 버튼 연속 입력 누락](https://github.com/kkhkkh20-bit/front-office/commit/9a369ade1fed01e7c864dd064cbb50c37695c121)
- [모바일 라인업 이동 중 자동 스크롤과 놓을 위치 불일치](https://github.com/kkhkkh20-bit/front-office/commit/a0dfa05b1656aa7f185bec72718d52baa3496343)
- [빠르게 선수를 놓을 때 다른 행으로 이동하는 오류](https://github.com/kkhkkh20-bit/front-office/commit/4282d0bfca26c690ea3b8acb27c1d3ec47326b79)
- [훈련 지도 범례·인원 표시와 스크롤 영역](https://github.com/kkhkkh20-bit/front-office/commit/6629ee21b82f0bd131eb0de9cbd88c2f2b080ffb)
- [훈련 지도 확대 후 버스가 화면 밖으로 사라지는 오류](https://github.com/kkhkkh20-bit/front-office/commit/6030f77dde38933fcaf08f1da2d36690ce60a637)
- [가로 화면에서 투자 시설의 선택 위치가 초기화되는 오류](https://github.com/kkhkkh20-bit/front-office/commit/2486cbeb88c89ff3d1620ed11a81bed246275bdf)

## 검사 도구·회귀 검사

- [병합 중 누락된 게임 규칙 검사 실행기 복구](https://github.com/kkhkkh20-bit/front-office/commit/0ece02f490f01f1a5ebc23eb32adb061c90ea5a4)
- [긴 검사 목록을 파일로 저장할 때 뒷부분이 잘리는 오류](https://github.com/kkhkkh20-bit/front-office/commit/3652e8855fd0be6b85ce4030603d6a61f3b0b634)
- [시나리오 병합 오류로 전체 규칙 검사가 멈추는 문제](https://github.com/kkhkkh20-bit/front-office/commit/dc0826ba98c999042c9d36e14d30b0431833608f)
- [드래프트 보드 조작 검사와 화면 의존성 복구](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7)
- [긴급 등록 이후 경기 연기·재편성 검사](https://github.com/kkhkkh20-bit/front-office/commit/89d57db264ce83ce68d9061bb96812123dd9a66b)
- [AI 구단 야수 부족과 다음 날 대체 선수 등록 검사](https://github.com/kkhkkh20-bit/front-office/commit/1717e219b894886e48cb29f6926d1d1b2ad0965a)
- [최종전 대진 공개 시점과 포스트시즌 달력 검사](https://github.com/kkhkkh20-bit/front-office/commit/4a2323b6a76011f50a3ed4052780df1e32b14015)
- [겨울 FA 협상·트라이아웃 보류·선수 방출 검사](https://github.com/kkhkkh20-bit/front-office/commit/bb79df38697a38f032175299f9ac19639d959e8b)
- [양 구단 트레이드 제한과 협상 위임 검사](https://github.com/kkhkkh20-bit/front-office/commit/5e95c1d7f686b123f57e813b86e962f12e58b9c8)
- [현금 트레이드 양 구단 정산 검사](https://github.com/kkhkkh20-bit/front-office/commit/9d79d256c8757e917d7d2fe6f16236f88378e0a1)
- [포스트시즌 끝내기와 경기 복구 검사](https://github.com/kkhkkh20-bit/front-office/commit/fa96f7b616fb59b5ad30a0f2643a233e8efcedc0)
- [구형·상세 능력치 모드별 2군 경기 기록과 난수 검사](https://github.com/kkhkkh20-bit/front-office/commit/9543d03606c5c6af12f6d26e0a60989172d2d6a0)
- [표시 능력치와 삼진 회피 상관관계 검사](https://github.com/kkhkkh20-bit/front-office/commit/e54bbd57daf385c2650bfcb185486e552ec0e899)
- [새 게임 인구 추세 선택·첫 저장·이어하기 검사](https://github.com/kkhkkh20-bit/front-office/commit/2cfa3f6b7ed2a72366699034d422b7071dc30cbd)
- [신인 카드의 현재 능력·잠재력 별점 표시와 겹침 검사 복구](https://github.com/kkhkkh20-bit/front-office/commit/e64239239b78e425e1146850ed56e8d93431f658)
- [은퇴 행사 위임 완료 메일의 실제 지출액 표시 검사 복구](https://github.com/kkhkkh20-bit/front-office/commit/fe295e0de3e05f92a85f17a1812cb080a96b1cc3)
- [미관찰·이적·관찰 완료 선수와 에디터 공개 모드의 평가·정렬 검사](https://github.com/kkhkkh20-bit/front-office/commit/7e5da9e9841bc3ac06f049591ff23d3f68664c6e)
