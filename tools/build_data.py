"""공공데이터 CSV → 시제품 데이터(data_gen.js) 변환.

사용법 (prototype 폴더에서):
    python3 tools/build_data.py

입력: tools/raw/ 의 공공데이터포털 파일데이터 (2026-11-29 내려받음)
  15101610 올림픽수영장 강좌정보 / 15110953 올림픽스포츠센터 강좌정보
  15114776 일산스포츠센터 강좌정보 / 15118652 분당스포츠센터 강좌정보
  15147992 스포츠센터 강좌 정보(설명) / 15119388 온라인 강습 동영상
  15143220 잔디시설정보 / 15089962 자주 묻는 질문 (이상 8종을 변환에 사용)
  15098997 스포츠센터 이벤트 정보는 확장 후보로 raw/에 보관만 하고 읽지 않음
출력: data_gen.js (window.GEN = {...})
"""
import csv, io, json, re, os, collections

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'raw')
OUT = os.path.join(HERE, '..', 'data_gen.js')
MONTH_FROM, MONTH_TO = '2026-11-01', '2026-11-30'   # 기준월: 2026-11 운영 강좌
WD = set('월화수목금')


def load(name):
    raw = open(os.path.join(RAW, name), 'rb').read()
    for enc in ('utf-8-sig', 'cp949'):
        try:
            t = raw.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    rows = list(csv.reader(io.StringIO(t)))
    return rows[0], rows[1:]


def num(s):
    d = re.sub(r'\D', '', s or '')
    return int(d) if d else 0


# 센터별 컬럼 이름: (파일, 종목, 강좌명, 시간, 정원, 요일, 대상, 금액, 시작, 종료(없으면 시작에 '~'))
SPECS = {
    '올림픽수영장': ('15101610.csv', '강좌코드명', '강좌명', '시작종료시간', '정원', '요일', '강습반', '강좌금액', '시작종료일자', None),
    '올림픽공원스포츠센터': ('15110953.csv', '종목', '강좌명', '수강시간', '정원', '수강요일', '수강대상', '수강금액', '수강시작일', '수강종료일'),
    '일산스포츠센터': ('15114776.csv', '강좌코드명', '강좌명', '시작종료시간', '정원', '요일', '강습반', '강좌금액', '시작종료일자', None),
    '분당스포츠센터': ('15118652.csv', '종목', '강좌명', '시작종료시간', '정원', '요일', '강습반', '금액', '시작일', '종료일'),
}
DATASET = {'올림픽수영장': '15101610', '올림픽공원스포츠센터': '15110953',
           '일산스포츠센터': '15114776', '분당스포츠센터': '15118652'}

# 시제품 세션 카드가 참조하는 종목 (센터, 데이터상 종목명)
TARGETS = {
    '올림픽공원스포츠센터': ['실내승마교실', '스포드론', '인라인롤러', '실내축구', '검도', '농구', '테니스'],
    '올림픽수영장': ['아티스틱 스위밍', '점핑트램폴린', '수구', '수영', '방학특강'],
    '분당스포츠센터': ['스케이트', '생존수영', '방송댄스', '농구', '방학특강'],
    '일산스포츠센터': ['스쿼시', '트램폴린', '농구', '수영'],
}
KID = re.compile(r'어린이|유아|아동|초등|청소년|키즈|주니어|쥬니어|\d{2}년생')


def current_courses(center):
    f, sp, nm, tm, cap, dy, tg, pr, st, en = SPECS[center]
    h, rows = load(f)
    ix = {k: i for i, k in enumerate(h)}

    def period(r):
        if en is None:
            a, _, b = r[ix[st]].partition('~')
            return a.strip()[:10], b.strip()[:10]
        return r[ix[st]][:10], r[ix[en]][:10]

    cur = {}
    for r in rows:
        a, b = period(r)
        if a <= MONTH_TO and b >= MONTH_FROM:
            key = (r[ix[sp]].strip(), r[ix[nm]].strip(), r[ix[tm]].strip(), r[ix[dy]].strip())
            cur[key] = r
    out = []
    for r in cur.values():
        m = re.search(r'(\d{1,2}):?(\d{2})\s*[~-]\s*(\d{1,2}):?(\d{2})', r[ix[tm]])
        days = re.findall(r'[월화수목금토일]', r[ix[dy]].replace('(토)', ''))
        day = False
        if m and set(days) & WD:
            s0 = int(m.group(1)) * 60 + int(m.group(2))
            e0 = int(m.group(3)) * 60 + int(m.group(4))
            day = s0 >= 540 and e0 <= 900
        fee = num(r[ix[pr]])
        out.append(dict(sport=r[ix[sp]].strip(), name=r[ix[nm]].strip(), time=r[ix[tm]].strip(),
                        days=''.join(days), target=r[ix[tg]].strip(), fee=fee, cap=num(r[ix[cap]]),
                        per=round(fee / (max(1, len(days)) * 4.3)) if fee else 0, weekday_day=day))
    return out


def median(v):
    v = sorted(x for x in v if x)
    return v[len(v) // 2] if v else 0


centers, stats = {}, {}
for c in SPECS:
    cs = current_courses(c)
    grp = [x for x in cs if x['cap'] >= 2]   # 정원 1명(1:1 강습·학교 단위 계약)을 뺀 단체 강좌
    centers[c] = dict(dataset=DATASET[c], courses=len(cs), sports=len({x['sport'] for x in cs}),
                      weekday_day=sum(x['weekday_day'] for x in cs),
                      weekday_day_pct=round(100 * sum(x['weekday_day'] for x in cs) / max(1, len(cs))),
                      one_to_one=len(cs) - len(grp),
                      group_weekday_day_pct=round(100 * sum(x['weekday_day'] for x in grp) / max(1, len(grp))))
    for s in TARGETS[c]:
        items = [x for x in cs if x['sport'] == s]
        kid = [x for x in items if KID.search(x['target'] + ' ' + x['name'])]
        samples = (kid or items)[:4]
        # 학교 이름이 들어간 학교단체 강좌는 이름을 지우고 건수만 남김
        for x in samples:
            if '학교단체' in x['name']:
                x['name'] = '생존수영(학교단체) ○○초'
        stats[f'{c}|{s}'] = dict(center=c, sport=s, dataset=DATASET[c], n=len(items),
                                 weekday_day=sum(x['weekday_day'] for x in items), kid=len(kid),
                                 fee_min=min([x['fee'] for x in items if x['fee']] or [0]),
                                 fee_max=max([x['fee'] for x in items if x['fee']] or [0]),
                                 per_median=median([x['per'] for x in items]),
                                 cap_median=median([x['cap'] for x in items]),
                                 school_group=sum('학교단체' in x['name'] for x in items),
                                 samples=samples)

# 강좌 설명 (15147992)
h, rows = load('15147992.csv')
desc = {f"{r[0].strip()}|{r[1].strip()}": dict(text=re.sub(r'\s+', ' ', r[2]).strip(), url=r[3], updated=r[5])
        for r in rows}

# 온라인 강습 동영상 (15119388)
h, rows = load('15119388.csv')
videos = [dict(no=r[0], title=r[1].strip(), date=r[2], views=num(r[3]), url=r[4]) for r in rows]

# 잔디시설정보 (15143220)
h, rows = load('15143220.csv')
lawns = [dict(place=r[1].strip(), kind=r[2].strip(), period=r[3].strip(), url=r[4]) for r in rows]

# 자주 묻는 질문 (15089962) — 학교 단체 방문과 관련된 항목만
h, rows = load('15089962.csv')
FAQ_KEEP = {'7', '37', '27', '33', '41', '4', '38', '36', '42', '46', '14', '17', '11', '29'}
faq = [dict(no=r[0], q=r[3].strip(), a=re.sub(r'\s+', ' ', r[4]).strip(), date=r[5])
       for r in rows if r[0] in FAQ_KEEP]

gen = dict(asof='2026-11-29', month='2026-11', centers=centers, stats=stats, desc=desc,
           videos=videos, lawns=lawns, faq=faq)
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('// 자동 생성: tools/build_data.py — 직접 고치지 마세요\n')
    f.write('window.GEN = ' + json.dumps(gen, ensure_ascii=False) + ';\n')
print('wrote', os.path.normpath(OUT), 'stats', len(stats), 'faq', len(faq), 'videos', len(videos))
for c, v in centers.items():
    print(c, v)
