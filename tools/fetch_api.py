"""공공 API → 시제품 데이터(data_api.js) 수집.

사용법 (prototype 폴더에서):
    python3 tools/fetch_api.py              # 키 파일: ../.api_keys (시제품 폴더 밖, 저장소·zip에 안 올라감)
    python3 tools/fetch_api.py --keys 경로    # 다른 키 파일
    키 이름: CULTURE_KEY_PER(공연)·_BOR(대관)·_CAR(입출차)·_NOT(공지) — 문화공공데이터광장은 API마다 키가 따로 나옴,
             DATA_GO_KEY(공공데이터포털). 같은 이름의 환경변수가 있으면 그 값을 먼저 씁니다.

수집 대상
  문화공공데이터광장(api.kcisa.kr) — 한국체육산업개발(주) 제공
    올림픽공원 공연정보(공공데이터포털 3037877)  meta/KSCperf
    올림픽공원 대관정보(15015212)               meta12/getKSCD0803
    올림픽공원 차량입출차·공연·날씨 연계(15164822) API_CPM_009
    공지사항(15100882)                          meta/KSCnoti
  공공데이터포털(apis.data.go.kr)
    한국천문연구원 특일정보(15012690)            getRestDeInfo (공휴일)

출력
  data_api.js          window.API = {...}  화면에서 쓰는 정리본(인증키는 절대 넣지 않음)
  tools/api_raw/*.json 응답 원자료(항목 그대로, 재현용)
"""
import argparse, collections, datetime as dt, json, os, re, sys, time
import urllib.parse, urllib.request, urllib.error
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RAW = os.path.join(HERE, 'api_raw')
OUT = os.path.join(ROOT, 'data_api.js')
KST = dt.timezone(dt.timedelta(hours=9))
TODAY = dt.datetime.now(KST).date().isoformat()

CULTURE = {
    'perf':    ('https://api.kcisa.kr/openapi/service/rest/meta/KSCperf', '올림픽공원 공연정보(3037877)'),
    'rental':  ('https://api.kcisa.kr/openapi/service/rest/meta12/getKSCD0803', '올림픽공원 대관정보(15015212)'),
    'traffic': ('https://api.kcisa.kr/openapi/API_CPM_009/request', '올림픽공원 차량입출차·공연·날씨 연계(15164822)'),
    'notice':  ('https://api.kcisa.kr/openapi/service/rest/meta/KSCnoti', '한국체육산업개발 공지사항(15100882)'),
}
# 문화공공데이터광장은 API마다 인증키가 따로 나온다(없으면 CULTURE_KEY 공용 키)
CULTURE_KEYS = {'perf': 'CULTURE_KEY_PER', 'rental': 'CULTURE_KEY_BOR', 'traffic': 'CULTURE_KEY_CAR', 'notice': 'CULTURE_KEY_NOT'}
HOLIDAY_URL = 'https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo'


# ───────── 키 ─────────
def load_keys(path):
    keys = {}
    if path and os.path.exists(path):
        for line in open(path, encoding='utf-8'):
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                k, v = line.split('=', 1)
                keys[k.strip()] = v.strip().strip('"\'')
    for k in ('CULTURE_KEY', 'DATA_GO_KEY', *CULTURE_KEYS.values()):
        if os.environ.get(k):
            keys[k] = os.environ[k].strip()
    # 공공데이터포털 Encoding 키(%2B 등)를 넣었어도 되도록 한 번 풀어 둔다
    return {k: urllib.parse.unquote(v) for k, v in keys.items() if v}


def safe(url):  # 로그·오류에 키가 찍히지 않게
    return re.sub(r'(serviceKey|ServiceKey)=[^&]+', r'\1=***', url)


# ───────── 호출 ─────────
_last = {}


def get(url, params, key, key_name='serviceKey'):
    q = urllib.parse.urlencode({key_name: key, **params})
    full = f'{url}?{q}'
    req = urllib.request.Request(full, headers={'Accept': 'application/json', 'User-Agent': 'harugukdae-prototype/1.0'})
    host = urllib.parse.urlparse(url).netloc
    gap = 5.3 if 'kcisa' in host else 0.3  # 문화공공데이터광장: 5초에 1번
    for attempt in range(4):
        wait = _last.get(host, 0) + gap - time.time()
        if wait > 0:
            time.sleep(wait)
        _last[host] = time.time()
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read().decode('utf-8', errors='replace')
        except urllib.error.HTTPError as e:
            body = e.read().decode('utf-8', errors='replace')[:300]
            if e.code == 429 and attempt < 3:
                time.sleep(6); continue
            raise RuntimeError(f'HTTP {e.code} {safe(full)} {body}')
        except Exception as e:
            if attempt == 2:
                raise RuntimeError(f'{type(e).__name__} {safe(full)}')
            time.sleep(1.5)


def find_items(o):
    """JSON 응답 어디에 있든 item 목록과 totalCount를 찾는다."""
    items, total = None, None
    stack = [o]
    while stack:
        x = stack.pop()
        if isinstance(x, dict):
            for k, v in x.items():
                lk = k.lower()
                if lk == 'totalcount' and total is None:
                    try: total = int(v)
                    except (TypeError, ValueError): pass
                if lk == 'item' and items is None:
                    items = v if isinstance(v, list) else [v]
                else:
                    stack.append(v)
        elif isinstance(x, list):
            if items is None and x and all(isinstance(i, dict) for i in x) and any(
                    k.lower() in ('title', 'locdate', 'local_id') for i in x[:3] for k in i):
                items = x
            stack.extend(x)
    return items or [], total


def parse(text):
    t = text.lstrip()
    if t.startswith('{') or t.startswith('['):
        o = json.loads(t)
        hdr = json.dumps(o, ensure_ascii=False)[:400]
        items, total = find_items(o)
        return items, total, hdr
    root = ET.fromstring(t)
    hdr = ' '.join(f'{e.tag}={(e.text or "").strip()}' for e in root.iter() if e.tag in ('resultCode', 'resultMsg', 'returnAuthMsg', 'errMsg'))
    items = [{c.tag: (c.text or '').strip() for c in it} for it in root.iter('item')]
    tc = root.find('.//totalCount')
    return items, (int(tc.text) if tc is not None and (tc.text or '').strip().isdigit() else None), hdr


def fetch_all(url, key, rows=500, max_pages=60, key_name='serviceKey', extra=None):
    out, page, total = [], 1, None
    while page <= max_pages:
        items, tot, hdr = parse(get(url, {'numOfRows': rows, 'pageNo': page, **(extra or {})}, key, key_name))
        total = total if total is not None else tot
        if not items:
            if page == 1:
                print(f'    (빈 응답) {hdr[:200]}')
            break
        out += items
        if total is not None and len(out) >= total:
            break
        if len(items) < rows and total is None:
            break
        page += 1
    return out, total


# ───────── 정리 ─────────
DATE_RE = re.compile(r'(20\d\d)\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})|(20\d\d)(\d\d)(\d\d)')


TAIL_RE = re.compile(r'\s*[~∼\-]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})(?!\d)')


def dates_in(s):
    out = []
    for m in DATE_RE.finditer(s or ''):
        y, mo, d = (m.group(1), m.group(2), m.group(3)) if m.group(1) else (m.group(4), m.group(5), m.group(6))
        try:
            out.append(dt.date(int(y), int(mo), int(d)).isoformat())
        except ValueError:
            continue
        t = TAIL_RE.match(s, m.end())  # '2026.12.10~12.12' 처럼 끝 날짜에 연도가 없는 경우
        if t:
            try: out.append(dt.date(int(y), int(t.group(1)), int(t.group(2))).isoformat())
            except ValueError: pass
    return out


def pick(it, *names):
    low = {k.lower(): v for k, v in it.items()}
    for n in names:
        v = low.get(n.lower())
        if v not in (None, ''):
            return str(v).strip()
    return ''


def clean(s, n=120):
    s = re.sub(r'<(style|script)[^>]*>.*?</\1>', ' ', s or '', flags=re.S | re.I)
    s = re.sub(r'<[^>]+>', ' ', s)  # 태그 안 이미지 파일명(업로드 시각 20140724…)이 날짜로 잡히지 않게 먼저 걷어낸다
    s = re.sub(r'&nbsp;|&#160;', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s[:n]


def norm_events(items, kind):
    ev = []
    for it in items:
        title = clean(pick(it, 'title', 'alternativeTitle'), 80)
        period = ' '.join(pick(it, f) for f in ('temporalCoverage', 'temporal', 'period', 'eventPeriod'))
        ds = dates_in(period) or dates_in(clean(pick(it, 'description'), 5000))
        if not title or not ds:
            continue
        d1, d2 = min(ds), max(ds)
        if (dt.date.fromisoformat(d2) - dt.date.fromisoformat(d1)).days > 200:  # 상설 전시 등 긴 기간은 날짜 판단에서 뺀다
            continue
        place = clean(pick(it, 'spatial', 'spatialCoverage', 'venue', 'place'), 40)
        ev.append({'d1': d1, 'd2': d2, 'kind': kind, 'title': title, 'place': place})
    ev.sort(key=lambda e: (e['d1'], e['title']))
    uniq, seen = [], set()
    for e in ev:
        k = (e['d1'], e['d2'], e['title'])
        if k not in seen:
            seen.add(k); uniq.append(e)
    return uniq


NOTICE_KIND = [('휴관', r'휴관|휴장|운영\s*중단|운영\s*중지|임시\s*폐'), ('통제', r'통제|폐쇄|출입\s*제한|우회'),
               ('공사', r'(?<!제)공사|보수|정비|점검'), ('변경', r'변경|조정|단축')]


def norm_notices(items):
    out = []
    for it in items:
        title = clean(pick(it, 'title'), 90)
        if not title:
            continue
        desc = clean(pick(it, 'description'), 400)
        reg = (dates_in(pick(it, 'regDate', 'issued_date', 'reg_dt')) or [''])[0]
        kind = next((k for k, rx in NOTICE_KIND if re.search(rx, title)), '')
        ds = [d for d in dates_in(title + ' ' + desc) if d >= (reg or '2000')]
        url = pick(it, 'url', 'sourceTitle', 'identifier')
        out.append({'date': reg, 'title': title, 'kind': kind, 'd1': min(ds) if ds else '', 'd2': max(ds) if ds else '',
                    'url': url if url.startswith('http') else ''})
    out.sort(key=lambda n: n['date'], reverse=True)
    return out


def norm_traffic(items):
    """입출차·공연·날씨 연계(API_CPM_009). 실제 응답은 시간대마다 TITLE='공연명:…,공연관람객수:N', ISSUED_DATE='YYYY-MM-DD HH:00:00'.
    (2026-12-01 기준 차량 대수·날씨 항목은 응답에 없음) → 공연이 열린 날·요일·시간대를 정리한다."""
    rows = []
    for it in items:
        m = re.match(r'\s*공연명:(.*),\s*공연관람객수:\s*(\d*)\s*$', pick(it, 'TITLE'), re.S)
        t = pick(it, 'ISSUED_DATE')
        if not m or len(t) < 13:
            continue
        rows.append((t[:10], int(t[11:13]), clean(m.group(1).strip(' ,'), 200), int(m.group(2) or 0)))
    if not rows:
        return None
    perf = [r for r in rows if r[1] is not None and r[2]]
    days = sorted({r[0] for r in perf})
    dow = [0] * 7
    for day in days:
        dow[dt.date.fromisoformat(day).weekday()] += 1
    aud = {}
    for day, h, name, n in perf:
        aud[day] = max(aud.get(day, 0), n)
    wk_day = sorted({r[0] for r in perf if 9 <= r[1] < 15 and dt.date.fromisoformat(r[0]).weekday() < 5})
    hours = collections.Counter(r[1] for r in perf)
    auds = sorted(aud.values())
    return {
        'from': min(r[0] for r in rows), 'to': max(r[0] for r in rows), 'records': len(rows),
        'perfDays': len(days), 'perfHours': len(perf),
        'dow': dow,                                   # 월~일 공연 있는 날 수
        'after16': round(100 * sum(v for h, v in hours.items() if h >= 16) / len(perf)) if perf else 0,
        'weekdayDayDays': wk_day,                     # 평일 9~15시에 공연이 걸린 날
        'audMedian': auds[len(auds) // 2] if auds else 0,
        'hours': [hours.get(h, 0) for h in range(24)],
    }


def top(c, n=5):
    return [[k, v] for k, v in collections.Counter(c).most_common(n) if k]


def sum_events(items, ev):
    """일정 API가 날짜 판단에 쓸 수 있는 형태인지 실측 요약."""
    tc = sum(1 for it in items if dates_in(pick(it, 'temporalCoverage')))
    desc = sum(1 for it in items if not dates_in(pick(it, 'temporalCoverage')) and dates_in(clean(pick(it, 'description'), 5000)))
    return {'n': len(items), 'dated': len(ev), 'tcDates': tc, 'descDates': desc, 'noDate': len(items) - tc - desc,
            'emptyPeriod': sum(1 for it in items if not pick(it, 'temporalCoverage', 'temporal')),
            'from': min((e['d1'] for e in ev), default=''), 'to': max((e['d2'] for e in ev), default=''),
            'reg': sorted({pick(it, 'regDate')[:10] for it in items})[-1:] ,
            'venues': top(clean(pick(it, 'spatial', 'spatialCoverage'), 30) for it in items)}


def sum_notices(items, nn):
    regs = collections.Counter(n['date'][:4] for n in nn)
    return {'n': len(items), 'kinds': top((n['kind'] for n in nn), 6), 'ctl': sum(1 for n in nn if n['kind'] in ('휴관', '통제', '공사')),
            'ctlDated': sum(1 for n in nn if n['kind'] in ('휴관', '통제', '공사') and n['d1']),
            'emptyPeriod': sum(1 for it in items if not pick(it, 'temporal', 'temporalCoverage')),
            'emptyPlace': sum(1 for it in items if not pick(it, 'spatialCoverage', 'spatial')),
            'regYears': sorted([k, v] for k, v in regs.items() if k), 'regDays': len({n['date'] for n in nn})}


def trim_raw(items, n=1500):
    """원자료 저장용: 빈 항목은 빼고, 본문은 HTML 태그를 걷어 앞 n자만(정리에 쓰는 범위와 같게)."""
    out = []
    for it in items:
        o = {}
        for k, v in it.items():
            if v in (None, ''):
                continue
            if k.lower() == 'description' and isinstance(v, str):
                v = clean(v, n)
            o[k] = v
        out.append(o)
    return out


def norm_holidays(items):
    out = {}
    for it in items:
        d = pick(it, 'locdate')
        if len(d) == 8 and pick(it, 'isHoliday') in ('Y', ''):
            out[f'{d[:4]}-{d[4:6]}-{d[6:]}'] = pick(it, 'dateName')
    return dict(sorted(out.items()))


# ───────── 실행 ─────────
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--keys', default=os.path.join(ROOT, '..', '.api_keys'))
    ap.add_argument('--only', default='', help='perf,rental,traffic,notice,holiday 중 일부만')
    ap.add_argument('--offline', action='store_true', help='API를 부르지 않고 tools/api_raw 원자료로 다시 정리만')
    a = ap.parse_args()
    keys = load_keys(a.keys)
    only = set(filter(None, a.only.split(',')))
    os.makedirs(RAW, exist_ok=True)
    prev = {}
    if os.path.exists(OUT):  # 일부만 다시 받을 때 나머지는 이전 값 유지
        m = re.search(r'window\.API = (\{.*\});', open(OUT, encoding='utf-8').read(), re.S)
        if m:
            try: prev = json.loads(m.group(1))
            except ValueError: prev = {}
    api = {'fetchedAt': {}, 'counts': {}, 'src': {}, **{k: v for k, v in prev.items() if k not in ('note',)}}
    for k in ('fetchedAt', 'counts', 'src'):
        api[k] = dict(prev.get(k) or {})
    now = dt.datetime.now(KST).strftime('%Y-%m-%d %H:%M')
    ok = []

    for name, (url, label) in CULTURE.items():
        if only and name not in only:
            continue
        rawp = os.path.join(RAW, f'{name}.json')
        if a.offline:
            if not os.path.exists(rawp):
                continue
            items, total = json.load(open(rawp, encoding='utf-8')), None
            print(f'- {label}: 원자료로 다시 정리')
        else:
            ckey = keys.get(CULTURE_KEYS[name]) or keys.get('CULTURE_KEY')
            if not ckey:
                print(f'- {label}: {CULTURE_KEYS[name]} 없음 → 건너뜀'); continue
            print(f'- {label} 받는 중…')
            try:
                items, total = fetch_all(url, ckey)
            except Exception as e:
                print(f'    실패: {e}'); continue
            json.dump(trim_raw(items, 400 if name == 'notice' else 1500), open(rawp, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        print(f'    {len(items)}건 (totalCount {total}) · 첫 항목 필드: {sorted(items[0].keys()) if items else "-"}')
        if name in ('perf', 'rental'):
            ev = norm_events(items, '공연' if name == 'perf' else '대관')
            api[name + 'Sum'] = sum_events(items, ev)
            api[name] = [e for e in ev if e['d2'] >= TODAY]  # 날짜 확인에는 앞으로의 일정만 쓴다
            rng = f' · {ev[0]["d1"]} ~ {max(e["d2"] for e in ev)}' if ev else ''
            print(f'    날짜를 읽은 행사 {len(ev)}건{rng} · 앞으로의 일정 {len(api[name])}건')
        elif name == 'notice':
            nn = norm_notices(items)
            api['noticeSum'] = sum_notices(items, nn)
            api[name] = ([n for n in nn if n['kind'] in ('휴관', '통제', '공사')][:30] + [n for n in nn if not n['kind']][:5])
            print(f"    통제·휴관·공사 공지 {api['noticeSum']['ctl']}건(날짜 읽힘 {api['noticeSum']['ctlDated']}건)")
        else:
            api[name] = norm_traffic(items)
            print('    시간대 정리:', 'OK' if api[name] else '필드를 찾지 못함 — tools/api_raw/traffic.json 확인 필요')
        if not a.offline:
            api['fetchedAt'][name] = now
        api['counts'][name] = len(items); api['src'][name] = label
        ok.append(name)

    if (not only or 'holiday' in only) and not a.offline:
        if not keys.get('DATA_GO_KEY'):
            print('- 특일정보: DATA_GO_KEY 없음 → 건너뜀')
        else:
            print('- 특일정보 받는 중…')
            try:
                items = []
                for y in (2026, 2027):
                    its, _ = fetch_all(HOLIDAY_URL, keys['DATA_GO_KEY'], rows=100, max_pages=1, key_name='serviceKey',
                                       extra={'solYear': y, '_type': 'json'})
                    items += its
                json.dump(items, open(os.path.join(RAW, 'holiday.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
                api['holiday'] = norm_holidays(items)
                api['fetchedAt']['holiday'] = now; api['counts']['holiday'] = len(items)
                api['src']['holiday'] = '한국천문연구원 특일정보(15012690)'
                print(f'    공휴일 {len(api["holiday"])}일')
                ok.append('holiday')
            except Exception as e:
                print(f'    실패: {e}')

    body = json.dumps(api, ensure_ascii=False, separators=(',', ':'))
    for v in keys.values():  # 혹시라도 키가 섞이지 않았는지 마지막으로 확인
        if v and v in body:
            sys.exit('인증키가 출력에 섞였습니다 — 저장하지 않습니다.')
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('/* tools/fetch_api.py 가 공공 API 응답으로 만든 파일입니다(직접 고치지 마세요). 인증키는 들어 있지 않습니다. */\n')
        f.write(f'window.API = {body};\n')
    print(f'\n저장: data_api.js ({os.path.getsize(OUT) // 1024}KB) · 이번에 받은 것: {", ".join(ok) or "없음"}')


if __name__ == '__main__':
    main()
