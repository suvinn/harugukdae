/* 하루국대 — 시제품 데이터 (직접 정리한 값)
 * 실데이터: 누리집·공공데이터에서 2026-11-29 확인한 값. src 필드에 근거를 적었습니다.
 * ◆ 가정/예시: 실서비스에서는 기관 협의·API로 채울 값입니다. demo:true 또는 assumed:true 로 표시합니다.
 */
window.DATA = {
  today: '2026-11-30',

  // 2022 개정 체육과 성취기준 (NCIC 원문, 2026-11-29 확인)
  std: {
    '[4체01-02]': '기본 체력운동의 방법과 절차를 익히며 자신의 수준에 맞는 운동을 시도한다.',
    '[4체02-05]': '기술형 스포츠에 적합한 기본 움직임 기술을 파악하고 시도한다.',
    '[4체02-06]': '전략형 스포츠에 적합한 기본 움직임 기술을 파악하고 시도한다.',
    '[4체02-07]': '생태형 스포츠에 적합한 기본 움직임 기술을 파악하고 시도한다.',
    '[4체02-10]': '다양한 스포츠 환경에 개방적인 태도를 갖고 적극적이고 안전하게 스포츠 활동에 참여한다.',
    '[6체01-02]': '건강 체력과 운동 체력을 측정하고 자신의 체력 수준에 맞는 운동을 시도한다.',
    '[6체01-04]': '운동 및 생활 속 위험 상황 예방 및 대처 방법을 익혀 안전하게 활동한다(지상·수상·빙상 환경).',
    '[6체02-01]': '기술형 스포츠의 의미와 유형(기록형·동작형·투기형)을 파악한다.',
    '[6체02-02]': '기술형 스포츠 유형별로 기본 움직임 기술을 응용한 기본 기능을 파악하고 수행한다.',
    '[6체02-04]': '전략형 스포츠의 의미와 유형(영역형·필드형·네트형)을 파악한다.',
    '[6체02-05]': '전략형 스포츠 유형별로 기본 움직임 기술을 응용한 기본 기능을 파악하고 수행한다.',
    '[6체02-07]': '생태형 스포츠의 의미와 유형(생활환경형·자연환경형)을 파악한다.',
    '[6체02-08]': '생태형 스포츠 유형별 기본 기능을 수행한다(해설: 자전거 타기, 롤러스케이팅, 클라이밍 등).',
    '[6체02-12]': '스포츠 활동에 참여하며 환경을 아끼고 감사하는 태도를 실천한다(해설: 주변 스포츠 시설 탐색, 지역사회 스포츠 복지 이해).',
    '[9체01-04]': '자신의 체력을 진단하고 적합한 체력 관리 방법을 실천한다.',
    '[9체02-01]': '동작형 스포츠의 역사와 특성을 탐색하고 비교한다.',
    '[9체02-04]': '기록형 스포츠의 역사와 특성을 탐색하고 비교한다.',
    '[9체02-16]': '네트형 스포츠의 역사와 특성을 탐색하고 비교한다.',
    '[9체02-19]': '생활환경형 스포츠의 역사와 특성을 탐색하고 비교한다.',
    '[9체02-25]': '스포츠의 연습과 경기 과정에서 인내심을 발휘하여 적극적으로 도전한다.',
    '[9체02-27]': '지속가능한 스포츠 환경을 만들기 위한 공동체 의식을 발휘한다.'
  },

  regions: {
    '송파': { label: '송파 · 올림픽공원', lunch: 'olympic', stations: ['museum', 'choice', 'fit100', 'park'], optional: ['tour'] },
    '분당': { label: '분당 · 분당스포츠센터', lunch: 'center', stations: ['skate', 'choice', 'bdgym'], optional: [] },
    '일산': { label: '일산 · 일산스포츠센터', lunch: 'center', stations: ['ilgym', 'choice', 'lane'], optional: [] }
  },

  /* 세션 카드 — 모든 체험을 같은 형식으로 표준화 (VeloPark 방식)
   * kind: group = 모둠 단위로 함께 참여 / sport = '종목 체험' 정거장에서 학생 선호로 나눠 참여
   * stage: 1 = 지금 있는 상품 / 2 = 수요가 모이면 여는 1회 체험반
   * unitCap: 회당 정원, parallel: 동시에 운영 가능한 회차 수
   */
  sessions: {
    museum: {
      kind: 'group', region: '송파', name: '국립스포츠박물관 단체해설', short: '박물관 해설', icon: '🏛️',
      place: '국립스포츠박물관', operator: '국민체육진흥공단', leader: '박물관 해설사', stage: 1,
      unitCap: 30, parallel: 3, team: true, minutes: 50, fee: { type: 'free' }, indoor: true,
      closed: ['월'], booking: [{ days: 180, what: '단체관람 예약 열림(20명 이상)' }, { days: 90, what: '단체해설 예약 열림(30명 내외, 1회 최대 3팀)' }],
      notes: ['역사관 해설 50분, 초등학생 이상', '관람 중 뛰거나 큰 소리 내지 않기, 조별(3명 이하) 이동 안내', '별도 식사 공간 없음'],
      std: { e3: ['[4체02-10]'], e5: ['[6체02-12]'], m: ['[9체02-01]', '[9체02-04]', '[9체02-16]', '[9체02-19]'] },
      src: '국립스포츠박물관 누리집 단체관람·전시해설 안내(2026-11-29 확인)'
    },
    fit100: {
      kind: 'group', region: '송파', name: '국민체력100 체력 측정', short: '체력 측정', icon: '📏',
      place: '국민체력100 대표센터(평화의광장)', operator: '국민체육진흥공단', leader: '체력 측정 인력', stage: 1,
      unitCap: 30, parallel: 1, minutes: 50, fee: { type: 'free' }, indoor: true, assumedCap: true,
      closed: ['월', '일'], booking: [{ days: 30, what: '체력 측정 예약(무료 예약제) — 열림 시점 확인 필요' }],
      notes: ['화~토 운영, 무료 예약제', '◆ 회당 정원 30명은 가정값(기관 협의 필요)'],
      std: { e3: ['[4체01-02]'], e5: ['[6체01-02]'], m: ['[9체01-04]'] },
      src: '국민체력100 대표센터 안내 · 정원은 가정값'
    },
    tour: {
      kind: 'group', region: '송파', name: 'KSPO DOME 공연장 투어', short: '공연장 투어', icon: '🎤',
      place: 'KSPO DOME', operator: 'KSPO&CO', leader: '투어 진행 직원', stage: 1,
      unitCap: 20, parallel: 1, minutes: 60, fee: { type: 'free' }, indoor: true,
      booking: [{ days: 30, what: '메일 신청(ppure1@ksponco.or.kr) — 고정 회차 없음' }],
      notes: ['초등학교 이상, 회당 10~20명, 무료, 60분', '무대 분야 직업군 안내 40분 + 무대기술 시연 10분 + 시설 견학 10분', '5명 미만이면 취소될 수 있음', '공연·설치일에는 운영하지 않을 수 있음'],
      std: { e3: ['[4체02-10]'], e5: ['[6체02-12]'], m: ['[9체02-27]'] },
      src: 'KSPO&CO 올림픽공원 공연장 투어 안내(2026-11-29 확인)'
    },
    park: {
      kind: 'group', region: '송파', name: '올림픽공원 탐방 미션', short: '공원 탐방', icon: '🗺️',
      place: '평화의광장 · 몽촌토성 일대', operator: '학교(교사 진행)', leader: '인솔교사', stage: 1,
      unitCap: 999, parallel: 1, minutes: 50, fee: { type: 'free' }, indoor: false,
      notes: ['교사가 진행하는 야외 활동 — 학습지 제공', '올림픽 유산 시설 찾기, 음수대·화장실 위치 확인'],
      std: { e3: ['[4체02-10]'], e5: ['[6체02-12]'], m: ['[9체02-27]'] },
      src: '올림픽공원 자주 묻는 질문(15089962): 화장실 13개소·음수대 18개소'
    },

    /* ── 송파: 종목 체험 (학생 설문 카드) ── */
    horse: {
      kind: 'sport', region: '송파', name: '실내승마', icon: '🐴', place: '올림픽공원스포츠센터 실내승마장',
      center: '올림픽공원스포츠센터', stat: '올림픽공원스포츠센터|실내승마교실', desc: '올림픽공원스포츠센터|실내승마교실',
      easy: '말 위에서 바른 자세로 균형을 잡아 봐요. 전문 지도자와 천천히 걸어요.',
      stage: 2, unitCap: 8, parallel: 1, minutes: 50, risk: 'check', riskNote: '낙마 위험 — 보호장구·보험 범위를 기관과 확인',
      prep: '긴바지, 운동화', equipSize: false,
      std: { e3: ['[4체02-10]'], e5: ['[6체02-12]'], m: ['[9체02-25]'] }, stdExample: true
    },
    drone: {
      kind: 'sport', region: '송파', name: '드론 스포츠(스포드론)', icon: '🚁', place: '올림픽공원스포츠센터 실내',
      center: '올림픽공원스포츠센터', stat: '올림픽공원스포츠센터|스포드론',
      easy: '작은 드론을 조종해서 고리를 통과해요. 실내에서만 날려요.',
      stage: 2, unitCap: 8, parallel: 1, minutes: 50, risk: null,
      riskNote: '공원 안 개인 드론 비행은 금지(공원 FAQ) → 실내 강습장에서만 운영',
      prep: '없음', equipSize: false,
      std: { e3: ['[4체02-10]'], e5: ['[6체02-12]'], m: ['[9체02-25]'] }, stdExample: true
    },
    inline: {
      kind: 'sport', region: '송파', name: '인라인롤러', icon: '🛼', place: '올림픽공원스포츠센터',
      center: '올림픽공원스포츠센터', stat: '올림픽공원스포츠센터|인라인롤러',
      easy: '바퀴 달린 신발을 신고 넘어지지 않고 서는 법부터 배워요.',
      stage: 2, unitCap: 40, parallel: 1, minutes: 50, risk: null, prep: '긴바지, 장갑', equipSize: true,
      std: { e3: ['[4체02-07]'], e5: ['[6체02-07]', '[6체02-08]'], m: ['[9체02-19]'] }
    },
    futsal: {
      kind: 'sport', region: '송파', name: '실내축구', icon: '⚽', place: '올림픽공원스포츠센터 실내축구장',
      center: '올림픽공원스포츠센터', stat: '올림픽공원스포츠센터|실내축구',
      easy: '실내 구장에서 패스와 슛을 해 보고 짧은 경기를 해요.',
      stage: 2, unitCap: 15, parallel: 1, minutes: 50, risk: null, prep: '운동화',
      extra: '올팍축구교실 단체반(같은 학교 9명 이상 개설) 운영 중 — 1회 체험반으로 응용 가능',
      std: { e3: ['[4체02-06]'], e5: ['[6체02-04]', '[6체02-05]'], m: ['[9체02-25]'] }
    },
    kendo: {
      kind: 'sport', region: '송파', name: '검도', icon: '🥋', place: '올림픽공원스포츠센터',
      center: '올림픽공원스포츠센터', stat: '올림픽공원스포츠센터|검도', desc: '올림픽공원스포츠센터|검도',
      easy: '죽도를 잡고 바른 자세와 기합을 배워요. 서로 때리지는 않아요.',
      stage: 2, unitCap: 10, parallel: 1, minutes: 50, risk: null, prep: '운동복',
      riskNote: '강좌는 개인 장비 지참 — 체험용 장비 대여 협의 필요',
      std: { e3: ['[4체02-05]'], e5: ['[6체02-01]', '[6체02-02]'], m: ['[9체02-25]'] }
    },
    jump: {
      kind: 'sport', region: '송파', name: '점핑트램폴린', icon: '🤸', place: '올림픽수영장',
      center: '올림픽수영장', stat: '올림픽수영장|점핑트램폴린', desc: '올림픽수영장|점핑트램폴린', video: '292',
      easy: '작은 트램폴린 위에서 음악에 맞춰 뛰어요.',
      stage: 2, unitCap: 25, parallel: 1, minutes: 50, risk: null, prep: '운동화, 물',
      std: { e3: ['[4체02-05]'], e5: ['[6체02-01]', '[6체02-02]'], m: ['[9체02-25]'] }, stdExample: true
    },
    artistic: {
      kind: 'sport', region: '송파', name: '아티스틱스위밍(물과 친해지기)', icon: '🏊', place: '올림픽수영장',
      center: '올림픽수영장', stat: '올림픽수영장|아티스틱 스위밍', desc: '올림픽수영장|아티스틱 스위밍', video: '263',
      easy: '물속에서 음악에 맞춰 떠 보고 간단한 동작을 해 봐요.',
      stage: 2, unitCap: 30, parallel: 1, minutes: 50, risk: 'high', riskNote: '수상 활동 — 여행자보험 의무, 사전답사 생략 불가(충남 길라잡이)',
      prep: '수영복, 수모, 수경, 수건', equipSize: false,
      std: { e3: ['[4체02-05]'], e5: ['[6체01-04]', '[6체02-01]', '[6체02-02]'], m: ['[9체02-01]'] }
    },
    basket: {
      kind: 'sport', region: '송파', name: '농구', icon: '🏀', place: '올림픽공원스포츠센터 체육관',
      center: '올림픽공원스포츠센터', stat: '올림픽공원스포츠센터|농구', desc: '올림픽공원스포츠센터|농구',
      easy: '드리블과 슛을 배우고 팀을 나눠 짧게 경기해요.',
      stage: 2, unitCap: 50, parallel: 1, minutes: 50, risk: null, prep: '운동화',
      std: { e3: ['[4체02-06]'], e5: ['[6체02-04]', '[6체02-05]'], m: ['[9체02-25]'] }
    },

    /* ── 분당 ── */
    skate: {
      kind: 'group', region: '분당', name: '분당 스케이트장 학교 대관', short: '스케이트장', icon: '⛸️',
      place: '분당스포츠센터 스케이트장', operator: 'KSPO&CO', leader: '기관 지도자', stage: 1,
      unitCap: 50, parallel: 1, minutes: 50, fee: { type: 'rent', perHour: 155000, range: '14만~17만 원/시간(시간·요일별)' },
      indoor: true, risk: 'high', riskNote: '동계스포츠 — 여행자보험 의무, 사전답사 생략 불가(충남 길라잡이)', equipSize: true,
      booking: [{ days: 30, what: '스케이트장 대관 신청(신청자격에 학교 명시)' }],
      notes: ['최대 50명, 정원 초과 시 1인 1,000원 추가', '스케이트 신발 사이즈별 인원을 미리 전달'],
      std: { e3: ['[4체02-05]'], e5: ['[6체01-04]', '[6체02-01]', '[6체02-02]'], m: ['[9체02-04]'] },
      src: 'KSPO&CO 분당 스케이트장 대관 안내(2026-11-29 확인)'
    },
    bdgym: {
      kind: 'group', region: '분당', name: '다목적체육관 뉴스포츠', short: '다목적체육관', icon: '🏐',
      place: '분당스포츠센터 다목적체육관', operator: 'KSPO&CO', leader: '인솔교사(기관 지도자 협의)', stage: 1,
      unitCap: 60, parallel: 1, minutes: 50, fee: { type: 'rent', perHour: 60000, range: '6만 원/시간' }, indoor: true, assumedCap: true,
      booking: [{ days: 7, what: '이용일 7일 전까지 결제' }],
      notes: ['◆ 정원 60명은 가정값'],
      std: { e3: ['[4체02-06]'], e5: ['[6체02-04]', '[6체02-05]'], m: ['[9체02-27]'] },
      src: 'KSPO&CO 분당 시설대여 안내(2026-11-29 확인)'
    },
    kpop: {
      kind: 'sport', region: '분당', name: '방송댄스', icon: '💃', place: '분당스포츠센터',
      center: '분당스포츠센터', stat: '분당스포츠센터|방송댄스', desc: '분당올림픽스포츠센터|방송댄스',
      easy: '요즘 노래에 맞춰 친구들과 짧은 안무를 배워요.',
      stage: 2, unitCap: 20, parallel: 1, minutes: 50, risk: null, prep: '운동화',
      std: { e3: ['[4체02-05]'], e5: ['[6체02-01]', '[6체02-02]'], m: ['[9체02-01]'] }, stdExample: true
    },
    bdbasket: {
      kind: 'sport', region: '분당', name: '농구', icon: '🏀', place: '분당스포츠센터',
      center: '분당스포츠센터', stat: '분당스포츠센터|농구',
      easy: '드리블과 슛을 배우고 팀을 나눠 짧게 경기해요.',
      stage: 2, unitCap: 40, parallel: 1, minutes: 50, risk: null, prep: '운동화',
      std: { e3: ['[4체02-06]'], e5: ['[6체02-04]', '[6체02-05]'], m: ['[9체02-25]'] }
    },

    /* ── 일산 ── */
    ilgym: {
      kind: 'group', region: '일산', name: '대체육관 뉴스포츠', short: '대체육관', icon: '🏐',
      place: '일산스포츠센터 8층 대체육관', operator: 'KSPO&CO', leader: '인솔교사(기관 지도자 협의)', stage: 1,
      unitCap: 70, parallel: 1, minutes: 50, fee: { type: 'rent', perHour: 60000, range: '6만 원/시간' }, indoor: true,
      booking: [{ days: 10, what: '유선 예약 후 신청서(10일 전까지)' }],
      notes: ['정원 70명'],
      std: { e3: ['[4체02-06]'], e5: ['[6체02-04]', '[6체02-05]'], m: ['[9체02-27]'] },
      src: 'KSPO&CO 일산 시설대여 안내(2026-11-29 확인)'
    },
    lane: {
      kind: 'group', region: '일산', name: '수영장 레인 대관(물놀이 안전)', short: '수영장', icon: '🛟',
      place: '일산스포츠센터 수영장', operator: 'KSPO&CO', leader: '기관 지도자', stage: 1,
      unitCap: 15, parallel: 3, minutes: 50, fee: { type: 'rent', perHour: 100000, perUnit: true, range: '10만 원/1레인/1시간' }, indoor: true, assumedCap: true,
      risk: 'high', riskNote: '수상 활동 — 여행자보험 의무, 사전답사 생략 불가(충남 길라잡이)',
      booking: [{ days: 10, what: '유선 예약 후 신청서(10일 전까지)' }],
      notes: ['레인당 정원 15명', '◆ 동시 3레인은 가정값'],
      std: { e3: ['[4체02-05]'], e5: ['[6체01-04]'], m: ['[9체02-25]'] },
      src: 'KSPO&CO 일산 시설대여 안내(2026-11-29 확인)'
    },
    squash: {
      kind: 'sport', region: '일산', name: '스쿼시', icon: '🎾', place: '일산스포츠센터 스쿼시장',
      center: '일산스포츠센터', stat: '일산스포츠센터|스쿼시', desc: '일산올림픽스포츠센터|스쿼시',
      easy: '사방이 벽인 방에서 공을 벽에 튕겨 받아쳐요.',
      stage: 2, unitCap: 16, parallel: 1, minutes: 50, risk: null, prep: '실내화, 운동복', assumedCap: true,
      riskNote: '◆ 1면 정원 4명(최대 6) × 4면 동시 운영은 가정값',
      std: { e3: ['[4체02-06]'], e5: ['[6체02-04]', '[6체02-05]'], m: ['[9체02-16]'] }, stdExample: true
    },
    tramp: {
      kind: 'sport', region: '일산', name: '트램폴린', icon: '🤸', place: '일산스포츠센터',
      center: '일산스포츠센터', stat: '일산스포츠센터|트램폴린', desc: '일산올림픽스포츠센터|트렘폴린',
      easy: '그물망 위에서 음악에 맞춰 뛰어요.',
      stage: 2, unitCap: 25, parallel: 1, minutes: 50, risk: null, prep: '운동화, 물',
      std: { e3: ['[4체02-05]'], e5: ['[6체02-01]', '[6체02-02]'], m: ['[9체02-25]'] }, stdExample: true
    },
    ilbasket: {
      kind: 'sport', region: '일산', name: '농구', icon: '🏀', place: '일산스포츠센터',
      center: '일산스포츠센터', stat: '일산스포츠센터|농구',
      easy: '드리블과 슛을 배우고 팀을 나눠 짧게 경기해요.',
      stage: 2, unitCap: 20, parallel: 1, minutes: 50, risk: null, prep: '운동화',
      std: { e3: ['[4체02-06]'], e5: ['[6체02-04]', '[6체02-05]'], m: ['[9체02-25]'] }
    }
  },

  // 공휴일(특일정보 API로 대체 예정) — 2027년 5~6월
  holidays: { '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-06-06': '현충일' },

  /* ◆ 시연용 예시 — 실서비스에서는 올림픽공원 공연정보(3037877)·대관정보(15015212)·NEIS 학사일정으로 채웁니다 */
  demoEvents: [
    { date: '2027-05-14', kind: '공연', text: 'KSPO DOME 공연 19:00 시작 — 오후 하교 시간대 공원 주변 혼잡 가능', level: 'warn' },
    { date: '2027-05-15', kind: '공연', text: 'KSPO DOME 공연(토)', level: 'info' },
    { date: '2027-05-21', kind: '대관', text: '평화의광장 대형 행사 설치 — 광장 일부 통제', level: 'warn' },
    { date: '2027-05-27', kind: '공연', text: '핸드볼경기장 공연 18:00 시작 — 대형버스 출차 혼잡 가능', level: 'warn' },
    { date: '2027-06-03', kind: '공연', text: 'KSPO DOME 공연 설치일 — 공연장 투어 운영 안 함', level: 'warn', blocks: ['tour'] },
    { date: '2027-05-24', kind: '학사', text: '학교 체육대회(학사일정)', level: 'block' },
    { date: '2027-05-25', kind: '학사', text: '학교 체육대회 예비일(학사일정)', level: 'warn' },
    { date: '2027-06-08', kind: '학사', text: '1학기 수행평가 주간 시작(학사일정)', level: 'info' }
  ],

  // 대형버스 주차 (24인승·2.5톤 이상)
  parking: {
    park: { per10: 1200, dayMax: 24000, src: '올림픽공원 주차요금 안내·자주 묻는 질문(15089962)' },
    museum: { per10: 2500, dayMax: 24000, src: '국립스포츠박물관 오시는 길' }
  },

  /* ◆ 시연용 가상 학교 — 합반(여러 학교 수요 합치기) 시연을 위한 예시 수요 */
  demoSchools: [
    { id: 'A', name: '가상학교 A', region: '송파', level: '초', grade: 6, classes: 1, students: 18, date: '2027-05-20', want: { horse: 6, drone: 7, inline: 5, artistic: 3, jump: 6, futsal: 5 } },
    { id: 'B', name: '가상학교 B', region: '송파', level: '초', grade: 5, classes: 2, students: 46, date: '2027-05-20', want: { horse: 15, drone: 12, inline: 14, jump: 18, futsal: 10, basket: 9 } },
    { id: 'C', name: '가상학교 C', region: '송파', level: '초', grade: 6, classes: 1, students: 14, date: '2027-05-20', want: { horse: 3, drone: 2, artistic: 4, kendo: 3 } },
    { id: 'D', name: '가상학교 D', region: '송파', level: '중', grade: 1, classes: 3, students: 81, date: '2027-06-10', want: { drone: 30, kendo: 12, basket: 25, futsal: 20, artistic: 6 } },
    { id: 'E', name: '가상학교 E', region: '송파', level: '초', grade: 4, classes: 1, students: 12, date: '2027-06-10', want: { artistic: 4, horse: 5 } },
    { id: 'F', name: '가상학교 F', region: '분당', level: '초', grade: 5, classes: 2, students: 50, date: '2027-05-27', want: { kpop: 22, bdbasket: 15 } },
    { id: 'G', name: '가상학교 G', region: '일산', level: '초', grade: 6, classes: 1, students: 20, date: '2027-06-03', want: { squash: 8, tramp: 9, ilbasket: 6 } }
  ],

  // 데이터 품질·개방 제안 (실제 확인 결과)
  quality: [
    { title: '대형버스 주차요금 표기 불일치', detail: '올림픽공원 주차 안내·FAQ: 10분당 1,200원 / 국립스포츠박물관 오시는 길: 10분당 2,500원(일 최대 24,000원은 같음). 대형버스 주차장 위치도 정형 데이터에 없음.', ask: '단체 방문 주차 정보를 정형 데이터로 개방' },
    { title: '학교 단체 체험 상품·단가 데이터 없음', detail: '강좌정보에는 회원 강좌만 있음. 분당 학교단체 생존수영 강좌 14건처럼 학교 상품이 이미 있으나 별도 구분 컬럼이 없음.', ask: "'단체 체험 가능 시설·시간·단가' 데이터셋 신설" },
    { title: '강좌정보에 잔여 정원·대상 학년·1회 체험 가능 여부 없음', detail: '수강대상 칸이 비어 있는 강좌가 많음(올림픽공원스포츠센터 1,337개 중 1,209개).', ask: '잔여 정원·대상 학년·체험 가능 컬럼 추가' },
    { title: '시설 명칭 불일치', detail: "공공데이터 '올림픽스포츠센터' ↔ 누리집 '올림픽공원스포츠센터', 강좌 설명의 '일산올림픽스포츠센터' ↔ 강좌정보 '일산스포츠센터'.", ask: '시설 코드·표준 명칭 병기' },
    { title: '온라인 강습 동영상 최신화', detail: '56편 중 가장 최근 등록이 2022-06. 영상별 설명·재생시간 없음.', ask: '2022년 이후 영상 반영, 설명·재생시간 컬럼 추가' },
    { title: '국립스포츠박물관 단체예약·교육 일정 미개방', detail: '휴관일·단체 조건·교육 일정이 누리집에만 있음. 2027년 교육 일정은 아직 공지 전.', ask: '(모기관 협업) 단체예약 가능 여부·교육 일정 개방' }
  ],

  // 시제품이 쓰는 데이터 목록 (data view)
  datasets: [
    { no: '15110953', name: '올림픽스포츠센터 강좌정보', use: '종목 카드의 운영 강좌 수·평일 낮 편성·정원·1회 환산 단가', real: true },
    { no: '15101610', name: '올림픽수영장 강좌정보', use: '점핑트램폴린·아티스틱스위밍 카드, 평일 낮 편성 비중', real: true },
    { no: '15118652', name: '분당스포츠센터 강좌정보', use: '방송댄스·농구 카드, 학교단체 생존수영 선례 14건', real: true },
    { no: '15114776', name: '일산스포츠센터 강좌정보', use: '스쿼시·트램폴린·농구 카드', real: true },
    { no: '15147992', name: '스포츠센터 강좌 정보(설명)', use: '종목 카드의 원문 설명 → 학생용 쉬운 말', real: true },
    { no: '15119388', name: '온라인 강습 동영상', use: '설문 카드 영상 미리보기, 사후 다음 단계 카드', real: true },
    { no: '15143220', name: '잔디시설정보', use: '점심 장소 자동 선택(잔디 통제 11-01~05-31)', real: true },
    { no: '15089962', name: '자주 묻는 질문', use: '학부모 안내(화장실·음수대·매점·구급), 대형버스 주차요금, 드론 금지', real: true },
    { no: '3037877', name: '올림픽공원 공연정보', use: '날짜 확인: 공연일·시작 시각 (시제품은 ◆ 예시)', real: false, api: 'perf', apiDq: true, useApi: '공연 기록 — 앞으로의 공연 날짜가 응답에 없어 날짜 확인은 ◆ 예시, 실측 결과는 기관 화면 ‘데이터 품질’' },
    { no: '15015212', name: '올림픽공원 대관정보', use: '날짜 확인: 대형 행사·설치일 (시제품은 ◆ 예시)', real: false, api: 'rental', apiDq: true, useApi: '현재 대관 목록(행사명·장소) — 기간 칸이 비어 있어 날짜 확인에는 못 씀, 실측 결과는 ‘데이터 품질’' },
    { no: '15164822', name: '입출차·공연·날씨 연계 데이터', use: '요일·시간대 혼잡 패턴 (확장)', real: false, api: 'traffic', useApi: '2025년 시간대별 공연 기록 → 요일별 공연일·공연 시간대 → 체험반 운영일(화·목)·귀교 시각 근거' },
    { no: '15100882', name: '올림픽공원 공지사항', use: '공사·통제·휴관 정형화 (확장)', real: false, api: 'notice', apiDq: true, useApi: '통제·휴관·공사 공지 분류 — 기간·장소 칸이 비어 있어 날짜 확인에는 못 씀, 실측 결과는 ‘데이터 품질’' },
    { no: '15012690', name: '특일정보(한국천문연구원)', use: '날짜 확인: 공휴일', real: true, api: 'holiday', useApi: '날짜 확인: 공휴일' },
    { no: '—', name: 'NEIS 학사일정 · 기상청 예보 · 에어코리아', use: '학교 행사·날씨·대기질 (시제품은 ◆ 예시)', real: false }
  ]
};
