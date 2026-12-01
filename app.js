/* 하루국대 — 시제품 로직 (의존성 없음, 정적 파일만으로 동작) */
'use strict';
(() => {
const D = window.DATA, G = window.GEN;
/* 공공 API 수집본(tools/fetch_api.py → data_api.js). 비어 있으면 ◆ 예시값으로 돌아간다 */
const API = Object.assign({ fetchedAt: {}, counts: {}, src: {} }, window.API || {});
const apiHas = k => !!(API.counts && API.counts[k]);
const apiFuture = ['perf', 'rental'].some(k => (API[k] || []).length > 0); // 앞으로의 공연·대관 일정(날짜 포함)을 받았는지
const apiTo = k => (API[k] || []).reduce((m, e) => (e.d2 > m ? e.d2 : m), '');
const apiSrc = k => `${API.src[k] || ''} · API 수집 ${API.fetchedAt[k] || ''}`;
const apiOn = (k, ds) => (API[k] || []).filter(e => e.d1 <= ds && ds <= e.d2);
const HOL = Object.assign({}, D.holidays, API.holiday || {});
const app = document.getElementById('app');

/* ───────────── 유틸 ───────────── */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const won = n => fmt(n) + '원';
const man = n => (Math.round(n / 1000) / 10).toLocaleString('ko-KR');   // 원 → 만 원(소수 첫째 자리)
const S = id => D.sessions[id];
const DOW = '일월화수목금토';
const pad = n => String(n).padStart(2, '0');
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtD = dt => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return fmtD(d); };
const korDate = s => { const d = parseD(s); return `${d.getMonth() + 1}월 ${d.getDate()}일(${DOW[d.getDay()]})`; };
const korFull = s => { const d = parseD(s); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일(${DOW[d.getDay()]})`; };
const hm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const sum = (a, f = x => x) => a.reduce((s, x) => s + f(x), 0);
const real = t => `<span class="chip real">${esc(t)}</span>`;
const fake = t => `<span class="chip fake">${esc(t)}</span>`;

/* ───────────── 상태 ───────────── */
const KEY = 'olp-proto-v2';
const fresh = () => ({
  view: 'home', step: 1, tour: null, s5: 'tt', s5set: false, ag: 'pool',
  school: { name: '시연초등학교', level: '초', grade: 5, classes: [25, 25, 24, 26], region: '송파', month: '2027-05', wheel: 1, allergy: 3, split: true },
  code: 'OLP-5S27',
  responses: [], offer: null, stations: null, blocks: 4,
  date: null, calMonth: '2027-05', pick: null,
  joint: false, rainAlt: '', approved: {}, minN: 10,
  log: [], pre: {}, dayTime: 10 * 60 + 5, dayClass: 1,
  sv: { stage: 'start', cls: 1, i: 0, a: {}, shoe: null },
  nx: { sid: null, like: null }, fb: null,
  parent: { cls: 1, lang: 'ko', sub: false }
});
let st;
try { st = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { st = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 저장 불가 환경 */ } };

/* ───────────── 데이터 도우미 ───────────── */
const sportsOf = r => Object.keys(D.sessions).filter(id => S(id).kind === 'sport' && S(id).region === r);
const stat = id => (S(id).stat ? G.stats[S(id).stat] : null);
const unitPrice = id => (stat(id) ? stat(id).per_median : 0);
const descOf = id => (S(id).desc && G.desc[S(id).desc]) || null;
const videoOf = id => (S(id).video ? G.videos.find(v => v.no === S(id).video) : null);
const stName = id => (id === 'choice' ? '종목 체험(학생 선택)' : id === 'free' ? '휴식 · 자유 활동' : S(id).short || S(id).name);
const stIcon = id => (id === 'choice' ? '🏅' : id === 'free' ? '🌳' : S(id).icon);
const stdKey = () => (st.school.level === '중' ? 'm' : st.school.grade >= 5 ? 'e5' : 'e3');
const totalStudents = () => sum(st.school.classes);

function agg() {
  const sp = sportsOf(st.school.region), o = {};
  sp.forEach(id => { o[id] = { want: 0, maybe: 0, scared: 0, by: {} }; });
  st.responses.forEach(r => sp.forEach(id => {
    const v = r.a[id]; if (v == null) return;
    const k = v === 2 ? 'want' : v === 1 ? 'maybe' : 'scared';
    o[id][k]++;
    const b = o[id].by[r.cls] || (o[id].by[r.cls] = { want: 0, maybe: 0, scared: 0 });
    b[k]++;
  }));
  return o;
}
const SHOES = ['200 이하', '205~220', '225~240', '245 이상'];
function shoeDist() { const c = {}; SHOES.forEach(s => { c[s] = 0; }); st.responses.forEach(r => { if (r.shoe) c[r.shoe]++; }); return c; }

function offered() {
  const sp = sportsOf(st.school.region);
  if (st.offer) { const f = st.offer.filter(id => sp.includes(id)); if (f.length) return f; }
  const a = agg();
  return sp.map((id, i) => ({ id, i })).sort((x, y) => (a[y.id].want - a[x.id].want) || (x.i - y.i)).slice(0, 4).map(x => x.id);
}
const allStations = () => { const r = D.regions[st.school.region]; return [...r.stations, ...r.optional]; };
const stations = () => (st.stations ? st.stations.filter(x => allStations().includes(x)) : D.regions[st.school.region].stations.slice());

function groups() {
  const out = [];
  st.school.classes.forEach((n, i) => {
    if (st.school.split && n >= 10) {
      const a = Math.ceil(n / 2);
      out.push({ cls: i + 1, sub: '가', size: a, adults: 1, label: `${i + 1}반-가` });
      out.push({ cls: i + 1, sub: '나', size: n - a, adults: 1, label: `${i + 1}반-나` });
    } else out.push({ cls: i + 1, sub: '', size: n, adults: 2, label: `${i + 1}반` });
  });
  return out;
}

/* ───────────── 시연 응답 ───────────── */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const POP = { horse: [.6, .27], drone: [.56, .3], inline: [.42, .38], futsal: [.4, .4], kendo: [.28, .46], jump: [.48, .4], artistic: [.3, .4], basket: [.36, .44], kpop: [.5, .34], bdbasket: [.4, .42], squash: [.46, .4], tramp: [.5, .38], ilbasket: [.4, .42] };
function fillResponses() {
  const r = rng(20270520 + st.responses.length);
  const sp = sportsOf(st.school.region);
  const shoeP = st.school.level === '중' ? [.03, .17, .5, .3] : st.school.grade <= 4 ? [.35, .5, .13, .02] : [.1, .38, .42, .1];
  const stationShoe = stations().some(id => id !== 'choice' && S(id).equipSize);
  st.school.classes.forEach((n, i) => {
    const have = st.responses.filter(x => x.cls === i + 1).length;
    for (let k = have; k < n; k++) {
      const a = {}, tilt = (r() - 0.5) * 0.16;
      sp.forEach(id => { const [w, m] = POP[id] || [.4, .4]; const x = r(); a[id] = x < w + tilt ? 2 : x < w + tilt + m ? 1 : 0; });
      let shoe = null;
      if (stationShoe || sp.some(id => S(id).equipSize && a[id] === 2)) {
        const y = r(); let c = 0;
        for (let j = 0; j < 4; j++) { c += shoeP[j]; if (y < c) { shoe = SHOES[j]; break; } }
        shoe = shoe || SHOES[3];
      }
      st.responses.push({ cls: i + 1, a, shoe, demo: true });
    }
  });
}

/* ───────────── 엔진 ①: 하루 시간표 ───────────── */
function timeline(T) {
  const segs = []; let t = 9 * 60 + 30;
  segs.push({ type: 'arrive', s: t, e: t + 20, label: '도착 · 인원 확인 · 안전 안내' }); t += 20;
  for (let i = 0; i < T; i++) {
    if (i === 2) {
      segs.push({ type: 'move', s: t, e: t + 10, label: '점심 장소로 이동' }); t += 10;
      segs.push({ type: 'lunch', s: t, e: t + 50, label: '점심' }); t += 50;
      segs.push({ type: 'move', s: t, e: t + 10, label: '이동' }); t += 10;
    } else if (i > 0) { segs.push({ type: 'move', s: t, e: t + 15, label: '이동 · 화장실' }); t += 15; }
    segs.push({ type: 'block', i, s: t, e: t + 50, label: `${i + 1}교시` }); t += 50;
  }
  segs.push({ type: 'gather', s: t, e: t + 15, label: '집결 · 인원 확인' }); t += 15;
  segs.push({ type: 'depart', s: t, e: t + 1, label: '출발(귀교)' });
  return segs;
}

/* ───────────── 엔진 ②: 정거장 순환 배치(수용 인원 검사) ───────────── */
function choiceCap(adults, off) {
  const caps = off.map(id => S(id).unitCap * S(id).parallel).sort((x, y) => y - x);
  return sum(caps.slice(0, Math.max(1, adults)));
}
function fits(sid, n, a, k, gsize, off) {
  if (sid === 'free') return true;
  if (sid === 'choice') return n <= choiceCap(a, off);
  const s = S(sid);
  if (s.team) return k <= s.parallel && gsize <= s.unitCap;
  return n <= s.unitCap * s.parallel;
}
function uniquePerms(arr) {
  const out = [], seen = new Set();
  const go = (rest, cur) => {
    if (!rest.length) { const k = cur.join('|'); if (!seen.has(k)) { seen.add(k); out.push(cur.slice()); } return; }
    rest.forEach((x, i) => { cur.push(x); go(rest.filter((_, j) => j !== i), cur); cur.pop(); });
  };
  go(arr, []);
  return out;
}
function solve(Gs, slots, off) {
  const T = slots.length;
  const cyc = slots.map((_, r) => slots.map((__, t) => slots[(t + r) % T]));
  const ck = new Set(cyc.map(p => p.join('|')));
  const rest = uniquePerms(slots).filter(p => !ck.has(p.join('|')));
  const load = slots.map(() => ({}));
  const res = new Array(Gs.length); let nodes = 0;
  const L = (t, sid) => load[t][sid] || (load[t][sid] = { n: 0, a: 0, k: 0 });
  const can = (g, p) => p.every((sid, t) => { const x = L(t, sid); return fits(sid, x.n + Gs[g].size, x.a + Gs[g].adults, x.k + 1, Gs[g].size, off); });
  const put = (g, p, sg) => p.forEach((sid, t) => { const x = L(t, sid); x.n += sg * Gs[g].size; x.a += sg * Gs[g].adults; x.k += sg; });
  const dfs = g => {
    if (g === Gs.length) return true;
    if (++nodes > 120000) return false;
    const r = g % T;
    for (const p of [...cyc.slice(r), ...cyc.slice(0, r), ...rest]) {
      if (can(g, p)) { put(g, p, 1); res[g] = p; if (dfs(g + 1)) return true; put(g, p, -1); }
    }
    return false;
  };
  return dfs(0) ? { ok: true, assign: res } : { ok: false };
}
function diagnose(Gs, slots, off) {
  const N = sum(Gs, g => g.size), T = slots.length, out = [];
  [...new Set(slots)].forEach(sid => {
    if (sid === 'free') return;
    if (sid === 'choice') {
      if (!off.length) out.push('종목 체험에 운영할 종목이 없어요 — 4단계에서 종목을 골라 주세요.');
      return;
    }
    const s = S(sid);
    if (s.team && Gs.some(g => g.size > s.unitCap)) out.push(`${s.short}: 한 팀 ${s.unitCap}명까지인데 모둠 인원이 더 많아요 → 학급을 모둠 2개로 나누세요.`);
    const per = s.unitCap * s.parallel;
    if (!s.team && Gs.some(g => g.size > per)) out.push(`${s.short}: 회당 ${per}명까지인데 모둠 인원(${Math.max(...Gs.map(g => g.size))}명)이 더 많아요.`);
    if (per * T < N) out.push(`${s.short}: 한 교시 최대 ${per}명 × ${T}교시 = ${per * T}명으로 전체 ${N}명이 모두 참여할 수 없어요 → 정거장에서 빼고 희망 모둠만 따로 신청하거나, 다른 날로 나누세요.`);
  });
  if (!out.length) out.push('정거장별 정원 조합으로 순환표를 만들 수 없어요 → 정거장을 하나 빼거나 교시를 늘려 보세요.');
  return out;
}

/* ───────────── 엔진 ③: 종목 체험 — 무기명 선호로 학생 배정 ───────────── */
function respOfGroup(g) {
  const rs = st.responses.filter(r => r.cls === g.cls);
  return g.sub ? rs.filter((_, i) => (i % 2 === 0) === (g.sub === '가')) : rs;
}
function greedy(students, sub) {
  const rem = {}, per = {};
  sub.forEach(id => { rem[id] = S(id).unitCap * S(id).parallel; per[id] = { total: 0, by: {} }; });
  let want = 0, maybe = 0, scared = 0, unknown = 0;
  // 선택지가 적은 학생부터 배정: ‘무서워요’가 아닌 종목 수(적을수록 먼저) → ‘해 보고 싶어요’ 수 순서
  const order = students.map(s => {
    if (!s.a) return { s, k: 999 };
    const acc = sub.filter(id => s.a[id] !== 0).length, w = sub.filter(id => s.a[id] === 2).length;
    return { s, k: acc === 0 ? 900 : acc * 10 + (w || 5) };
  }).sort((x, y) => x.k - y.k);
  const most = ids => ids.sort((x, y) => rem[y] - rem[x])[0];
  for (const { s } of order) {
    let pick = null, kind = 'unknown';
    if (s.a) {
      pick = most(sub.filter(id => rem[id] > 0 && s.a[id] === 2)); kind = 'want';
      if (!pick) { pick = most(sub.filter(id => rem[id] > 0 && s.a[id] !== 0)); kind = 'maybe'; }
      if (!pick) { pick = most(sub.filter(id => rem[id] > 0)); kind = 'scared'; }
    } else pick = most(sub.filter(id => rem[id] > 0));
    if (!pick) continue;
    rem[pick]--; per[pick].total++; per[pick].by[s.g] = (per[pick].by[s.g] || 0) + 1;
    if (kind === 'want') want++; else if (kind === 'maybe') maybe++; else if (kind === 'scared') scared++; else unknown++;
  }
  return { per, want, maybe, scared, unknown, n: students.length };
}
function allocBlock(gs, off, seen = new Set()) {
  const students = [];
  gs.forEach(g => {
    const rs = respOfGroup(g).slice(0, g.size);
    rs.forEach(r => students.push({ g: g.label, a: r.a }));
    for (let i = rs.length; i < g.size; i++) students.push({ g: g.label, a: null });
  });
  const A = sum(gs, g => g.adults), N = students.length;
  let best = null;
  for (let mask = 1; mask < (1 << off.length); mask++) {
    const sub = off.filter((_, i) => mask & (1 << i));
    if (sub.length > A) continue;
    if (sum(sub, id => S(id).unitCap * S(id).parallel) < N) continue;
    const r = greedy(students, sub);
    // 하루 동안 여러 종목이 고르게 열리도록, 아직 안 연 종목에 가산점
    const score = r.want * 3 + r.maybe - r.scared * 6 - sub.length * 0.5 + sub.filter(id => !seen.has(id)).length * 6;
    if (!best || score > best.score) best = { ...r, sub, score, adults: A };
  }
  return best;
}

/* ───────────── 엔진 ④: 계획 전체(시간표·배정·비용·확인할 점) ───────────── */
let memo = { key: '', val: null };
function plan() {
  const key = JSON.stringify([st.school, st.offer, st.stations, st.blocks, st.responses.length, st.date, st.rainAlt]);
  if (memo.key === key) return memo.val;
  const Gs = groups(), sl = stations(), T = st.blocks, off = offered(), tl = timeline(T);
  let P;
  if (sl.length > T) P = { ok: false, reasons: [`정거장 ${sl.length}곳이 교시 ${T}개보다 많아요 → 정거장을 줄이거나 교시를 늘리세요.`], Gs, sl, T, tl, off };
  else {
    const slots = sl.concat(Array(T - sl.length).fill('free'));
    const sol = solve(Gs, slots, off);
    if (!sol.ok) P = { ok: false, reasons: diagnose(Gs, slots, off), Gs, sl, T, tl, off };
    else {
      const blocks = Array.from({ length: T }, (_, t) => { const by = {}; Gs.forEach((g, gi) => { const sid = sol.assign[gi][t]; (by[sid] = by[sid] || []).push(g); }); return by; });
      const seen = new Set();
      const choice = blocks.map(by => { if (!by.choice) return null; const c = allocBlock(by.choice, off, seen); if (c) c.sub.forEach(id => seen.add(id)); return c; });
      P = { ok: true, Gs, sl, T, tl, off, assign: sol.assign, blocks, choice };
      P.ran = {}; choice.forEach(c => { if (c) c.sub.forEach(id => { P.ran[id] = (P.ran[id] || 0) + c.per[id].total; }); });
      P.choiceBad = choice.some((c, t) => blocks[t].choice && !c);
      P.cost = costOf(P);
      P.lunch = lunchSpot();
      P.warn = warnings(P);
    }
  }
  memo = { key, val: P };
  return P;
}
const blockSegs = P => P.tl.filter(s => s.type === 'block');
function costOf(P) {
  const items = [], N = sum(P.Gs, g => g.size), adults = sum(P.Gs, g => g.adults);
  Object.entries(P.ran).forEach(([id, n]) => {
    const u = unitPrice(id);
    items.push({ name: `${S(id).name} 1회 체험반`, qty: `${n}명`, unit: u, amount: u * n, note: '회원 강좌 수강료를 1회로 환산한 참고가', real: true });
  });
  P.sl.forEach(sid => {
    if (sid === 'choice') return;
    const s = S(sid);
    if (s.fee.type === 'free') { items.push({ name: s.name, qty: '—', unit: 0, amount: 0, note: '무료', real: true }); return; }
    let units = 0;
    P.blocks.forEach(by => { if (by[sid]) { const n = sum(by[sid], g => g.size); units += s.fee.perUnit ? Math.ceil(n / s.unitCap) : 1; } });
    items.push({ name: `${s.name}`, qty: s.fee.perUnit ? `${units}레인·시간` : `${units}시간`, unit: s.fee.perHour, amount: s.fee.perHour * units, note: s.fee.range, real: true });
  });
  const tl = P.tl, stay = tl[tl.length - 1].s - tl[0].s + 20;
  const buses = Math.ceil((N + adults) / 45), p = D.parking.park;
  const perBus = Math.min(p.dayMax, Math.ceil(stay / 10) * p.per10);
  const perBusMuseum = Math.min(D.parking.museum.dayMax, Math.ceil(stay / 10) * D.parking.museum.per10);
  items.push({ name: '대형버스 주차', qty: `${buses}대 × ${Math.round(stay / 60 * 10) / 10}시간`, unit: perBus, amount: perBus * buses, note: `10분당 1,200원·일 최대 24,000원${perBus === perBusMuseum ? ' — 박물관 안내(2,500원)로 계산해도 일 최대에 걸려 같음' : ` — 박물관 안내(2,500원) 기준이면 대당 ${won(perBusMuseum)}`}`, real: true });
  const total = sum(items, x => x.amount);
  return { items, total, per: N ? total / N : 0, buses, N, adults };
}
function lunchSpot() {
  const r = D.regions[st.school.region];
  const m = Number((st.date || st.school.month + '-01').slice(5, 7));
  const rain = st.rainAlt || '';
  if (r.lunch !== 'olympic') return { main: '센터 안 지정 공간', open: [], closed: [], note: '◆ 기관이 공간을 배정해야 확정됩니다', src: '', rain, demo: true };
  const open = G.lawns.filter(l => l.kind === '개방시간');
  const always = [...new Set(open.filter(l => l.period.includes('상시')).map(l => l.place))];
  const seasonal = [...new Set(open.filter(l => /06-01/.test(l.period)).map(l => l.place))];
  const inSeason = m >= 6 && m <= 10;
  return {
    main: '피크닉장', open: inSeason ? [...always, ...seasonal] : always, closed: inSeason ? [] : seasonal,
    note: inSeason ? '6~10월이라 88마당·지구촌공원·전시마당 잔디도 열려 있어요.' : '11-01~05-31은 잔디 통제기라 88마당·지구촌공원·전시마당 출입이 금지돼요 → 연중 개방인 피크닉장(주변 음수대 3곳)으로 잡았어요.',
    src: '잔디시설정보(15143220) · 자주 묻는 질문(15089962)', rain
  };
}
function highRiskUsed(P) {
  const out = [];
  P.sl.forEach(sid => { if (sid !== 'choice' && S(sid).risk === 'high') out.push(S(sid).name); });
  Object.keys(P.ran || {}).forEach(id => { if (S(id).risk === 'high' && P.ran[id] > 0) out.push(S(id).name); });
  return out;
}
function warnings(P) {
  const w = [];
  P.sl.forEach(sid => { if (sid !== 'choice' && S(sid).risk === 'high') w.push({ lv: 'warn', t: `${S(sid).name}: ${S(sid).riskNote}`, tag: '보험·답사' }); });
  Object.keys(P.ran).forEach(id => {
    const s = S(id);
    if (s.risk === 'high') w.push({ lv: 'warn', t: `${s.name}: ${s.riskNote}`, tag: '보험·답사' });
    else if (s.risk === 'check') w.push({ lv: 'info', t: `${s.name}: ${s.riskNote}`, tag: '보험 확인' });
    if (s.riskNote && !s.risk) w.push({ lv: 'info', t: `${s.name}: ${s.riskNote}`, tag: '참고' });
  });
  const st2 = Object.keys(P.ran).filter(id => S(id).stage === 2);
  if (st2.length) w.push({ lv: 'info', t: `1회 체험반(${st2.map(id => S(id).name).join(', ')})은 ${st.date ? korFull(addDays(st.date, -30)) : '체험일 30일 전'}에 개설을 판정해요(같은 날 신청한 다른 학교 수요와 함께 셈). 미달이면 ① 같은 날 다른 종목 ② 다른 운영일 ③ 위약금 없는 취소 중에서 고릅니다.`, tag: '개설' });
  P.sl.forEach(sid => { if (sid !== 'choice' && S(sid).assumedCap) w.push({ lv: 'info', t: `${S(sid).name}: 정원은 가정값이에요(기관 협의 후 확정).`, tag: '◆ 가정' }); });
  if (P.choiceBad) w.push({ lv: 'block', t: '어떤 교시는 인솔자 수만큼만 종목을 열 수 있어 정원이 모자라요 → 정원이 큰 종목을 하나 넣어 주세요.', tag: '정원' });
  const scared = sum(P.choice.filter(Boolean), c => c.scared);
  if (scared) w.push({ lv: 'warn', t: `‘무서워요’라고 답한 종목에 배정될 수밖에 없는 학생 ${scared}명 — 정원 때문에 피할 수 없어요. 기관 지도자의 안심 설명이나 대체 활동(관찰·기록 도우미)을 미리 요청해요. 설문이 무기명이라 누구인지는 교사가 교실에서 종목을 나눌 때 확인합니다.`, tag: '안심' });
  if (st.school.wheel > 0) w.push({ lv: 'info', t: `휠체어 이용 학생 ${st.school.wheel}명 — 기관에 무장애 동선·대체 활동을 요청해요. 각 주차장에 장애인 이용구역 안내문이 있어요(FAQ).`, tag: '배려' });
  if (st.school.allergy > 0) w.push({ lv: 'info', t: `식품 알레르기 학생 ${st.school.allergy}명 — 점심 전 인솔교사 확인 항목에 넣었어요.`, tag: '배려' });
  if (!P.lunch.rain) w.push({ lv: 'warn', t: '비 올 때 점심을 먹을 실내 공간이 아직 정해지지 않았어요 → 기관 화면에서 배정하면 여기 반영돼요.', tag: '점심' });
  return w;
}

/* ───────────── 엔진 ⑤: 날짜 확인 ───────────── */
// 입출차·공연 연계 API(2025년 시간대별 공연 기록): 요일별 공연일 → 운영일·귀교 시각 근거
const KDOW = '월화수목금토일';
function trafficFlag(dow) {
  const T = API.traffic, i = KDOW.indexOf(dow); if (!T || !T.dow || i < 0 || i > 4) return null;
  const n = T.dow[i], yr = T.from.slice(0, 4);
  const t = n <= 3
    ? `${yr}년 올림픽공원 공연 ${T.perfDays}일 중 ${dow}요일은 ${n}일 · 공연 시간의 ${T.after16}%가 16시 이후 → 평일 낮 체험(09:30~15:05)과 거의 겹치지 않아요`
    : `${dow}요일은 ${yr}년 공원 공연이 ${n}일(전체 ${T.perfDays}일) — 공연은 주로 16시 이후라 귀교 버스는 15시대에 출발해요`;
  return { lv: 'info', t, src: apiSrc('traffic') };
}
const OPDAYS = ['화', '목']; // 기관이 학기 전에 공개하는 1회 체험반 운영일(제안)
function dateCheck(ds) {
  const d = parseD(ds), dow = DOW[d.getDay()], f = [], sl = stations();
  if (dow === '토' || dow === '일') return { status: 'no', dow, short: '주말', flags: [{ lv: 'block', t: '주말 — 1일형은 평일 기준으로 봐요', src: '' }] };
  if (HOL[ds]) f.push({ lv: 'block', t: `공휴일 · ${HOL[ds]}`, src: API.holiday && API.holiday[ds] ? apiSrc('holiday') : '특일정보(공휴일)', short: '공휴일' });
  sl.forEach(sid => { if (sid === 'choice') return; const s = S(sid); if (s.closed && s.closed.includes(dow)) f.push({ lv: 'block', t: `${s.name} 휴관(${dow}요일)`, src: s.src, short: '휴관' }); });
  const evKey = kind => kind === '공연' ? 'perf' : kind === '대관' ? 'rental' : '';
  D.demoEvents.filter(e => e.date === ds && !(evKey(e.kind) && apiHas(evKey(e.kind)) && ds <= apiTo(evKey(e.kind)))).forEach(e => {
    const hit = e.blocks && e.blocks.some(b => sl.includes(b)), k = evKey(e.kind);
    f.push({ lv: hit ? 'block' : e.level, t: e.text, demo: true, short: e.kind, src: '◆ 시연용 예시 · 실서비스: ' + (e.kind === '학사' ? 'NEIS 학사일정' : e.kind === '대관' ? '올림픽공원 대관정보(15015212)' : '올림픽공원 공연정보(3037877)') + (k && apiHas(k) && !apiFuture ? ' (API 응답에 앞으로의 일정 날짜가 없어 예시로 둠 · 기관 화면 ‘데이터 품질’)' : '') });
  });
  ['perf', 'rental'].forEach(k => apiOn(k, ds).slice(0, 3).forEach(e => f.push({ lv: k === 'perf' ? 'warn' : 'info', short: e.kind,
    t: `${e.kind} ‘${e.title}’${e.place ? ` · ${e.place}` : ''} — ${k === 'perf' ? '공원 주변·주차장이 붐빌 수 있어 버스 승하차 위치·시각을 미리 정해요' : '행사장 주변 일부가 통제될 수 있어요'}`, src: apiSrc(k) })));
  (API.notice || []).filter(n => n.d1 && ['휴관', '통제', '공사'].includes(n.kind) && n.d1 <= ds && ds <= (n.d2 || n.d1)).slice(0, 3)
    .forEach(n => f.push({ lv: 'warn', short: n.kind, t: `공지 · ${n.title}`, src: apiSrc('notice') }));
  const tf = trafficFlag(dow); if (tf) f.push(tf);
  const stage2 = offered().some(id => S(id).stage === 2) && sl.includes('choice');
  if (stage2 && !OPDAYS.includes(dow) && !f.some(x => x.lv === 'block')) f.push({ lv: 'warn', t: `기관 1회 체험반 운영일(${OPDAYS.join('·')})이 아니에요 — 체험반은 기관과 따로 협의해야 해요. 박물관·체력 측정·공원은 그대로 갈 수 있어요.`, src: '운영 규칙(기관이 학기 전에 운영일 공개 · 서울 학급소풍DAY 방식)', short: '운영일 외' });
  if (st.school.region === '송파') {
    const m = d.getMonth() + 1;
    if (m >= 11 || m <= 5) f.push({ lv: 'info', t: '잔디 통제기(11-01~05-31): 88마당·지구촌공원·전시마당 출입 금지 → 점심은 피크닉장', src: '잔디시설정보(15143220)' });
    if ([5, 6, 9, 10].includes(m)) f.push({ lv: 'info', t: '장미광장 개화기라 공원 방문객이 늘 수 있어요', src: '자주 묻는 질문(15089962)' });
  }
  sl.forEach(sid => {
    if (sid === 'choice') return;
    (S(sid).booking || []).forEach(b => {
      const open = addDays(ds, -b.days);
      f.push({ lv: open > D.today ? 'info' : 'ok', t: `${S(sid).short}: ${b.what} → ${open > D.today ? korFull(open) + '부터' : '지금 예약 가능'}`, src: S(sid).src || '', book: true });
    });
  });
  if (offered().some(id => S(id).stage === 2)) f.push({ lv: 'info', t: `1회 체험반 개설 판정: ${korFull(addDays(ds, -30))} (D-30, 학운위 심의·계약 전)`, src: '기관 운영 규칙(판정일·최소 인원은 기관이 정함)', book: true });
  const status = f.some(x => x.lv === 'block') ? 'no' : f.some(x => x.lv === 'warn') ? 'check' : 'ok';
  const top = f.find(x => x.lv === 'block') || f.find(x => x.lv === 'warn');
  return { status, dow, flags: f, short: top ? top.short || '확인' : (OPDAYS.includes(dow) ? '운영일' : '가능') };
}

/* ───────────── 엔진 ⑥: 여러 학교 수요 합치기(합반) ───────────── */
// 개설 최소 인원은 기관이 정한다(시연값 10명, 기관 화면에서 조정). 회당 정원이 그보다 작은 종목은 정원의 75%
// 참고: 호주 Sporting Schools는 지원 회기당 최소 10명
const MIN_DEFAULT = 10;
const minN = () => Math.max(2, Math.min(40, Math.round(Number(st.minN)) || MIN_DEFAULT));
const minOf = sid => Math.min(minN(), Math.ceil(S(sid).unitCap * 0.75));
function poolRows() {
  const rows = {};
  const add = (date, sid, school, n, alone) => {
    const k = date + '|' + sid;
    const r = rows[k] || (rows[k] = { key: k, date, sid, total: 0, schools: [] });
    r.total += n; r.schools.push({ name: school, n, alone });
  };
  D.demoSchools.forEach(s => Object.entries(s.want).forEach(([sid, n]) => add(s.date, sid, s.name, n, false)));
  const P = plan();
  if (st.date && P.ok) Object.entries(P.ran).forEach(([sid, n]) => { if (S(sid).stage === 2 && n > 0) add(st.date, sid, st.school.name, n, true); });
  return Object.values(rows).map(r => {
    const s = S(r.sid), dayCap = s.unitCap * s.parallel * 4;
    const min = minOf(r.sid);
    const small = r.schools.filter(x => x.n < min).length;
    const status = r.total < min ? 'short' : r.total > dayCap ? 'over' : 'ok';
    return { ...r, min, dayCap, judge: addDays(r.date, -30), small, status, sessions: Math.ceil(Math.min(r.total, dayCap) / s.unitCap) };
  }).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.total - a.total));
}
function jointDays() {
  const items = [], P = plan();
  if (st.date && P.ok) highRiskUsed(P).forEach(w => items.push({ date: st.date, school: st.school.name, what: w }));
  poolRows().filter(r => r.status !== 'short' && S(r.sid).risk === 'high').forEach(r => r.schools.forEach(x => { if (x.name !== st.school.name) items.push({ date: r.date, school: x.name, what: S(r.sid).name }); }));
  const by = {};
  items.forEach(x => { const k = x.date.slice(0, 7); (by[k] = by[k] || []).push(x); });
  return Object.entries(by).sort().map(([m, xs]) => {
    const first = xs.map(x => x.date).sort()[0];
    const dd = parseD(addDays(first, -21));
    while (dd.getDay() !== 3) dd.setDate(dd.getDate() - 1);
    return { month: m, date: fmtD(dd), items: xs, schools: [...new Set(xs.map(x => x.school))] };
  });
}

/* ───────────── 공통 조각 ───────────── */
const VIEWS = [['home', '한눈에'], ['teacher', '교사'], ['student', '학생'], ['agency', '기관'], ['parent', '학부모'], ['today', '당일'], ['next', '체험 후'], ['data', '데이터']];
function renderNav() {
  document.getElementById('nav').innerHTML = VIEWS.map(([id, label]) =>
    `<button data-act="view" data-v="${id}" ${st.view === id ? 'aria-current="page"' : ''}>${label}</button>`).join('');
}

/* ───────────── 한눈에(첫 화면) ───────────── */
function viewHome() {
  const C = Object.values(G.centers), pc = C.map(c => c.weekday_day_pct);
  const role = (v, s, ico, who, tm, d) => `<button class="role" data-act="${s ? 'go-step' : 'view'}" ${s ? `data-s="${s}"` : `data-v="${v}"`}><span style="font-size:24px">${ico}</span><b>${who}</b><span class="tm">${tm}</span><span class="small muted">${d}</span></button>`;
  return `<div data-shot="homefig">
  <section class="hero" data-shot="hero">
    <div class="eyebrow">하루국대 — 우리 반이 고른 종목으로 국가대표가 되어 보는 하루 · KSPO&amp;CO가 직접 공급하는 현장체험학습 꾸러미</div>
    <h1>평일 낮 <em>비어 있는 공공 체육시설</em>과<br>멈춰 선 <em>현장체험학습</em>을 잇습니다</h1>
    <p>교사는 기관 운영일 중 날짜를 고르고, 학생은 해 보고 싶은 종목을 고릅니다. 수요가 확인된 종목만 KSPO&amp;CO 시설이 평일 낮 체험반으로 열고, 체험 구간의 운영·안전관리는 기관이 맡습니다. 교사는 인솔에 집중합니다.</p>
    <div class="cta"><button class="btn big light" data-act="tour-start">▶ 3분 시연 시작</button><button class="btn big line" data-act="view" data-v="agency">기관 화면 바로 보기</button></div>
  </section>
  <div class="twin" data-shot="twin">
    <div class="card"><div class="small muted"><b>학교</b> — 갈 곳·맡길 곳이 없다</div><div class="stat-big">74% → 31%</div><div class="small">서울 1일형 현장체험학습 실시·계획 비율(2024 → 2026). 교사가 꺼리는 이유 1·2위는 <b>법적 책임(49.8%)</b>과 <b>학부모 민원(37.0%)</b>입니다.</div><div class="ans"><span class="k">하루국대가 덜어 주는 방법</span><div><b>법적 책임</b> → 체험 구간 운영·안전관리는 기관 지도자가 맡고, 인원 점검은 시각과 함께 기록합니다.</div><div><b>학부모 민원</b> → 일정·지도자·준비물을 한 페이지로 미리 알립니다.</div></div><div class="src">서울신문(2026-11) · 초등교사노조 21,918명 조사(2026-05)</div></div>
    <div class="x">×</div>
    <div class="card"><div class="small muted"><b>기관</b> — 학교 시간대가 비어 있다</div><div class="stat-big">${Math.min(...pc)}~${Math.max(...pc)}%</div><div class="small">KSPO&amp;CO 4개 센터 강좌 ${fmt(sum(C, c => c.courses))}개 중 <b>평일 9~15시</b>에 편성된 비중. 학교가 움직이는 시간에 시설 여유가 있습니다.</div><div class="ans"><span class="k">하루국대가 채우는 방법</span><div>학생 수요가 확인된 종목만 이 시간대에 체험반으로 엽니다.</div></div><div class="src">강좌정보 4종(15101610·15110953·15114776·15118652) 2026-11 · 실데이터</div></div>
  </div>
  <div class="callout policy" style="margin-top:14px"><b>정책도 같은 방향:</b> 교육부는 업체가 운영·안전관리까지 맡는 ‘현장체험학습 꾸러미 상품’을 확대하고(2026-05), 국회 교육위는 교원 면책 강화와 ‘학교 밖 교육활동 지원센터’ 근거를 의결했습니다(2026-11-27). 하루국대는 <b>공공기관이 직접 공급하는 꾸러미</b>입니다.<div class="src">교육부 현장체험학습 지원 방안(2026-05-28) · 한국교육신문(2026-11-27)</div></div>
  <h2 style="margin-top:26px">핵심은 한 가지 흐름입니다</h2>
  <div class="loop" data-shot="loop">
    <div class="loopc"><span class="no">① 고르기 · 교사</span><span class="tt2">운영일 중 날짜 고르기</span><span class="who">기관이 학기 전에 운영일 공개</span><ul><li>휴관·공휴일·행사와 겹치는 날만 이유를 보여 줌</li><li>박물관·체육시설·공원 하루 꾸러미와 예약 기한</li></ul><div class="go"><button class="btn sm" data-act="go-step" data-s="2">날짜 화면</button></div></div>
    <div class="arr">→</div>
    <div class="loopc core"><span class="no">② 모으기·열기 · 학생 → 기관 — 핵심</span><span class="tt2">수요가 모이면 반이 열린다</span><span class="who">30초 무기명 설문 · 체험일 30일 전 판정</span><ul><li>학생이 종목 카드 8장에 ‘해 보고 싶어요 / 글쎄 / 무서워요’</li><li>기관이 정한 최소 인원(시연값 10명)을 넘는 종목만 평일 낮 ‘1회 체험반’ 개설 — 기관은 취소 손실 없음</li><li>체험 구간의 운영·안전관리는 기관 지도자</li></ul><div class="go"><button class="btn sm" data-act="view" data-v="student">학생 화면</button><button class="btn sm" data-act="view" data-v="agency">기관 화면</button></div></div>
    <div class="arr">→</div>
    <div class="loopc"><span class="no">③ 준비하기 · 교사</span><span class="tt2">우리 반 하루·서류</span><span class="who">교사는 인솔에 집중</span><ul><li>우리 반 하루 일정·1인 비용</li><li>안전관리 역할표, 학운위·동의·정산 서류 초안</li></ul><div class="go"><button class="btn sm" data-act="go-step" data-s="5">교사 화면</button></div></div>
  </div></div>
  <div class="card flat" style="margin-top:14px"><div class="row between"><b>흐름을 받쳐 주는 기능</b><span class="small muted">핵심 흐름이 학교 현장에서 실제로 굴러가게 하는 장치</span></div>
    <div class="support" style="margin-top:8px"><span>🗂️ 학교 절차 일정 — 연간계획·학운위 심의·계약·동의·정산 서류 초안</span><span>🛡️ 당일 인원 점검 기록 — 안전조치 이행</span><span>👪 학부모 한 페이지 안내 — 민원 예방</span><span>🎟️ 체험 후 공공 강좌·스포츠강좌이용권 연결</span><span>⚠️ 데이터 품질 경고 → 추가 개방 제안</span></div></div>
  <h2 style="margin-top:26px">누가, 얼마나 쓰나요</h2>
  <div class="roles">
    ${role('student', 0, '🧒', '학생', '30초', '이름 없이 종목 카드만 고르기')}
    ${role('teacher', 1, '🧑‍🏫', '교사', '10분 목표', '학급 정보 → 날짜 → 설문 → 코스 → 서류')}
    ${role('agency', 0, '🏟️', '기관 담당자', '한 화면', '수요 확인 · 개설 확정 · 빈 시간대 채우기')}
    ${role('parent', 0, '👪', '학부모', '1페이지', '회원가입 없이 일정·준비물·지도자 확인')}
  </div>
  <p class="tiny muted" style="margin-top:14px">실데이터로 작동: 강좌정보 4종 · 스포츠센터 강좌 설명 · 온라인 강습 동영상 · 잔디시설정보 · 자주 묻는 질문(KSPO&amp;CO 8종) + 특일정보 · 2022 개정 교육과정 성취기준. ${apiNames().length ? `공공 API 연동: ${apiNames().join(' · ')}(수집 ${esc(Object.values(API.fetchedAt)[0])}). ${apiFuture ? '학사일정·날씨는 ◆ 예시값입니다.' : '공연·대관 API에는 앞으로의 일정 날짜가 없어, 날짜 화면의 공연·대관·학사일정·날씨는 ◆ 예시값입니다.'}` : '공연·대관·학사일정·날씨는 ◆ 예시값이며 실서비스에서 API로 연동합니다.'}</p>`;
}

/* ───────────── 3분 시연 안내 ───────────── */
const TOUR = [
  { v: 'teacher', s: 2, title: '운영일 중 날짜 고르기', when: '2월(연간계획) · 교사', see: '기관이 공개한 체험반 운영일(화·목)이 초록으로 보여요. 문제없는 날은 한 줄로 끝나고, 휴관·공휴일·행사와 겹치는 날만 이유를 보여 줍니다. 해야 할 예약은 기한과 함께, 근거는 접어 두었어요.' },
  { v: 'student', title: '학생 30초 설문', when: 'D-60 · 학생', see: '이름·로그인 없이 종목 카드에 ‘해 보고 싶어요 / 글쎄 / 무서워요’만 고릅니다. 카드 문장과 영상은 KSPO&CO 강좌 설명·온라인 강습 동영상 데이터예요. 버튼을 몇 번 눌러 보세요.' },
  { v: 'teacher', s: 4, title: '반 아이들이 고른 종목', when: 'D-55 · 교사', see: '응답이 모이면 종목 순위가 나옵니다. 아래 카드에는 그 종목의 실제 운영 강좌 수·평일 낮 편성·1회 환산가가 붙어요(기관 강좌정보 4종).' },
  { v: 'agency', ag: 'pool', core: true, title: '수요가 모이면 반이 열린다', when: 'D-30 · 기관', see: '이 서비스의 핵심입니다. 학생 수요가 기관이 정한 최소 인원(시연값 10명)을 넘는 종목만 평일 낮 체험반으로 열어 기관은 취소 손실이 없어요. 성립 12건 중 11건은 학교 한 곳 수요만으로 열리고, 같은 운영일에 온 학교끼리는 반을 섞지 않고 회차를 나눠 씁니다.' },
  { v: 'teacher', s: 5, sub: 'tt', title: '우리 반 하루', when: 'D-29 · 교사', see: '정원이 다른 체험(박물관 팀당 30명, 승마 8명…)을 모둠이 겹치지 않게 도는 일정이 자동으로 나와요. 교사는 우리 반 일정만 보면 되고, 학년 전체 순환표는 펼쳐서 봅니다. 위 띠에서 원한 종목 배정률·1인 비용을 확인하세요.' },
  { v: 'teacher', s: 5, sub: 'resp', title: '안전관리 역할표', when: 'D-29 · 교사', see: '체험 구간의 프로그램 운영과 안전관리는 기관 지도자가 맡는 꾸러미예요. 이동·식사·대기는 인솔교사와 보조인력 — 구간마다 누가 무엇을 챙기고 무엇을 기록하는지 학운위 심의용 계획서에 그대로 붙습니다.' },
  { v: 'teacher', s: 6, title: '학교 절차는 그대로, 서류는 자동', when: '연간계획 ~ D+10 · 교사', see: '연간계획·학운위 심의·계약·사전답사·참가 동의·보험·안전교육·정산까지 지금 학교가 하는 절차를 체험일에 맞춰 거꾸로 계산하고, 단계마다 필요한 서류 초안을 붙입니다. 새로 생기는 단계는 D-30 개설 판정 하나뿐이에요.' },
  { v: 'today', title: '당일 인원 점검 기록', when: 'D-day · 인솔교사', see: '시각 막대를 움직여 보세요. 반별 지금 위치·다음 이동이 나오고, 인원 점검 버튼을 누르면 시각과 함께 기록돼 안전조치 이행 기록이 됩니다.' },
  { v: 'next', title: '체험 후 → 공공 강좌로', when: 'D+1 · 학생·가정', see: '해 본 종목을 가까운 KSPO&CO 강좌·방학특강·스포츠강좌이용권·영상으로 잇습니다. 학생에겐 다음 단계, 기관에겐 미래 회원이 생깁니다.' }
];
/* 짚어주기: 시연 단계마다 '어디를 보면 되는지' 한 곳만 표시 — [대상, 설명, (선택) 스크롤 기준] */
const TOUR_FOCUS = [
  ['[data-shot="calendar"] .cal', '초록 칸 = 기관이 공개한 운영일. 하나 누르면 확인할 점이 나와요'],
  ['.phone .s-btns', '세 버튼 중 하나만 누르면 끝(이름·로그인 없음)'],
  ['[data-shot="survey"] .bars', '우리 반이 가장 해 보고 싶은 종목 순위'],
  ['[data-shot="pool"] .tbl-wrap', '‘상태’ 열: 최소 인원을 넘으면 성립 → 개설 확정', '[data-shot="gain"]'],
  ['[data-shot="timetable"] .tbl-wrap', '모둠이 겹치지 않게 도는 우리 반 하루'],
  ['[data-shot="resp"] .tbl-wrap', '구간마다 누가 맡는지: 체험은 기관 지도자, 이동·식사는 교사'],
  ['[data-shot="proc"] .tbl-wrap', '가운데 열은 지금 학교 절차 그대로, 오른쪽 열은 서비스가 대신 하는 일'],
  ['.today .act', '버튼을 누르면 시각과 인원이 함께 기록돼요'],
  ['.phone .s-btns', '해 본 종목을 누르면 가까운 공공 강좌로 이어져요'],
];
let focusShown = null;
function tourFocus() {
  if (st.tour == null || !document.body.classList.contains('touring')) { focusShown = null; return; }
  const f = TOUR_FOCUS[st.tour], el = f && document.querySelector(f[0]);
  if (!el) return;
  el.classList.add('tour-focus');
  const tag = document.createElement('div'); tag.className = 'tour-look'; tag.textContent = f[1];
  el.parentNode.insertBefore(tag, el);
  if (focusShown === st.tour) return;
  focusShown = st.tour;
  const anchor = f[2] && document.querySelector(f[2]);
  if (anchor) { anchor.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  const r = tag.getBoundingClientRect(), e = el.getBoundingClientRect();
  let clipped = false;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) { const pr = p.getBoundingClientRect(); if (e.bottom > pr.bottom || r.top < pr.top) clipped = true; }
  }
  if (clipped || r.top < 90 || r.top > innerHeight * 0.45) tag.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function tourApply(i) {
  const t = TOUR[i]; st.tour = i; st.view = t.v;
  if (t.s) st.step = t.s;
  if (t.sub) st.s5 = t.sub;
  if (t.ag) st.ag = t.ag;
  if (t.v === 'student') st.sv = { stage: 'card', cls: 1, i: 0, a: {}, shoe: null };
  if (t.v === 'next') st.nx = { sid: null, like: null };
  if (t.v === 'today') st.dayTime = 10 * 60 + 5;
  history.replaceState(null, '', '#' + st.view); window.scrollTo(0, 0);
}
function renderTour() {
  const root = document.getElementById('tour-root');
  document.body.classList.toggle('touring', st.tour != null);
  if (st.tour == null) { root.innerHTML = ''; return; }
  const i = st.tour, t = TOUR[i], last = i === TOUR.length - 1;
  const here = st.view === t.v && (!t.s || st.step === t.s);
  if (!here) {
    document.body.classList.remove('touring');
    root.innerHTML = `<div class="tourbar" style="grid-template-columns:minmax(0,1fr) auto;max-width:520px" role="region" aria-label="3분 시연 안내"><div class="small">시연 안내에서 잠시 벗어났어요 · <b>${i + 1}/${TOUR.length} ${esc(t.title)}</b></div><div class="btns"><button class="btn sm pri" data-act="tour-go" data-i="${i}">시연으로 돌아가기</button><button class="btn sm" data-act="tour-end" title="안내 닫기">✕</button></div></div>`;
    return;
  }
  root.innerHTML = `<div class="tourbar" role="region" aria-label="3분 시연 안내">
    <div><div class="k">3분 시연 ${i + 1} / ${TOUR.length}</div><div class="dots">${TOUR.map((_, j) => `<i class="${j === i ? 'on' : j < i ? 'done' : ''}" data-act="tour-go" data-i="${j}" title="${esc(TOUR[j].title)}"></i>`).join('')}</div></div>
    <div><div class="ttl">${esc(t.title)}<span class="when">${esc(t.when)}</span>${t.core ? '<span class="core-tag">핵심</span>' : ''}</div><div class="see">${esc(t.see)}</div></div>
    <div class="btns">${i > 0 ? '<button class="btn sm" data-act="tour-prev">← 이전</button>' : ''}<button class="btn sm pri" data-act="tour-next">${last ? '시연 마치기' : '다음 →'}</button><button class="btn sm" data-act="tour-end" title="안내 닫기">✕</button></div></div>`;
}
// 시연 데이터가 필요한 화면에 바로 들어오면 예시로 채움(심사위원이 빈 화면을 만나지 않도록)
function ensureDemo() {
  if (st.date && st.responses.length) return false;
  const keep = { view: st.view, step: st.step, tour: st.tour };
  seedDemo(); Object.assign(st, keep);
  toast('시연용 예시 데이터(응답 100명, 체험일 2027-05-20)로 채웠어요');
  return true;
}
function flagRow(f) {
  const ico = { block: '✕', warn: '!', info: 'i', ok: '✓' }[f.lv];
  return `<div class="flag lv-${f.lv}"><span class="ico">${ico}</span><div><div>${f.tag ? `<span class="badge" style="margin-right:4px">${esc(f.tag)}</span>` : ''}${esc(f.t)}</div>${f.src ? `<div class="src">${esc(f.src)}</div>` : ''}</div></div>`;
}
function phone(inner, title = '') {
  return `<div class="phone" data-shot="phone"><div class="screen"><div class="bar"><span>9:41</span><span>${esc(title)}</span><span>●●●</span></div><div class="body">${inner}</div></div></div>`;
}
const riskBadge = s => (s.risk === 'high' ? '<span class="badge b-red">고위험 활동</span>' : s.risk === 'check' ? '<span class="badge b-amber">보험 확인</span>' : '');
const stageBadge = s => (s.stage === 2 ? '<span class="badge b-violet">수요 모이면 개설</span>' : '<span class="badge b-green">지금 있는 상품</span>');

/* ───────────── 교사 화면 ───────────── */
const STEPS = [['학급 정보', '학년·인원·권역'], ['날짜 고르기', '기관 운영일 중에서'], ['학생 설문', '무기명 링크 배포'], ['설문 결과', '열 종목 고르기'], ['하루 코스', '우리 반 일정·비용'], ['절차·서류', '학운위·동의·정산']];
function stepDone(i) {
  if (i === 1) return true;
  if (i === 2) return !!st.date;
  if (i === 3) return st.responses.length > 0;
  if (i === 4) return st.responses.length > 0;
  if (i === 5) return !!st.date && plan().ok;
  return false;
}
function viewTeacher() {
  const body = [step1, step4, step2, step3, step5, step6][st.step - 1]();
  const pct = Math.round(((st.step - 1) / 5) * 100);
  return `<div class="teacher">
    <aside class="steps" aria-label="교사 단계">${STEPS.map(([a, b], i) => `<button data-act="step" data-s="${i + 1}" class="${stepDone(i + 1) && st.step !== i + 1 ? 'done' : ''}" ${st.step === i + 1 ? 'aria-current="step"' : ''}><span class="dot">${stepDone(i + 1) && st.step !== i + 1 ? '✓' : i + 1}</span><span style="min-width:0"><b>${a}</b><span>${b}</span></span></button>`).join('')}
      <div class="card flat small" style="margin-top:10px;padding:12px 14px"><b>목표: 10분 안에 초안</b><div class="progress" style="margin:8px 0 4px"><i style="width:${pct}%"></i></div><span class="muted tiny">${st.step}/6 단계 · 한 화면에 질문 하나</span></div>
    </aside>
    <section>${body}
      <div class="foot-nav">${st.step > 1 ? `<button class="btn" data-act="step" data-s="${st.step - 1}">← 이전</button>` : '<span></span>'}${st.step < 6 ? `<button class="btn pri" data-act="step" data-s="${st.step + 1}">다음 →</button>` : ''}</div>
    </section></div>`;
}
function step1() {
  const s = st.school, Gs = groups(), N = totalStudents();
  const grades = s.level === '중' ? [1, 2, 3] : [3, 4, 5, 6];
  return `<div class="card">
    <p class="q">어느 학급이 가나요?</p><p class="lead">학교 정보는 NEIS 학교 기본정보로 채울 수 있어요. 학생 이름은 받지 않습니다.</p>
    <div class="grid g3">
      <div class="field"><label>학교</label><input data-bind="school.name" value="${esc(s.name)}"></div>
      <div class="field"><label>학교급</label><div class="seg">${['초', '중'].map(x => `<button data-act="set" data-k="school.level" data-v="${x}" aria-pressed="${s.level === x}">${x === '초' ? '초등학교' : '중학교'}</button>`).join('')}</div></div>
      <div class="field"><label>학년</label><select data-bind="school.grade" data-num="1">${grades.map(g => `<option value="${g}" ${s.grade === g ? 'selected' : ''}>${g}학년</option>`).join('')}</select></div>
    </div>
    <div class="hr"></div>
    <div class="field"><label>학급별 학생 수 (학급 ${s.classes.length}개)</label>
      <div class="row">${s.classes.map((n, i) => `<span class="row" style="gap:4px"><span class="small muted">${i + 1}반</span><input style="width:70px" type="number" min="5" max="40" data-bind="cls.${i}" value="${n}"></span>`).join('')}
      <button class="btn sm" data-act="cls-add">+ 학급</button>${s.classes.length > 1 ? '<button class="btn sm" data-act="cls-del">− 학급</button>' : ''}</div></div>
    <div class="hr"></div>
    <div class="grid g3">
      <div class="field"><label>가까운 권역</label><div class="seg">${Object.keys(D.regions).map(r => `<button data-act="region" data-v="${r}" aria-pressed="${s.region === r}">${r}</button>`).join('')}</div><span class="tiny muted">${esc(D.regions[s.region].label)}</span></div>
      <div class="field"><label>희망 시기</label><select data-bind="school.month">${['2027-04', '2027-05', '2027-06', '2027-07', '2027-09', '2027-10', '2027-11'].map(m => `<option value="${m}" ${s.month === m ? 'selected' : ''}>${m.replace('-', '년 ')}월</option>`).join('')}</select></div>
      <div class="field"><label>배려가 필요한 학생 수(인원만)</label><div class="row" style="gap:6px;flex-wrap:nowrap"><span class="small">휠체어</span><input style="width:52px" type="number" min="0" data-bind="school.wheel" data-num="1" value="${s.wheel}"><span class="small">알레르기</span><input style="width:52px" type="number" min="0" data-bind="school.allergy" data-num="1" value="${s.allergy}"></div></div>
    </div>
    <div class="hr"></div>
    <label class="toggle ${s.split ? 'on' : ''}"><input type="checkbox" data-act="toggle-split" ${s.split ? 'checked' : ''}><span><b>학급을 모둠 2개로 나눠 움직이기</b><br><span class="small muted">담임교사와 보조인력이 모둠 하나씩 맡아요. 교육부 지원 방안(2026-05)은 보조인력을 학급당 1명으로 늘리는 방향입니다. 정원이 작은 체험(투어 20명, 승마 8명)도 이렇게 해야 순환이 됩니다.</span></span></label>
  </div>
  <div class="card flat"><div class="row" style="gap:22px">
    <div class="kpi"><span class="v">${N}명</span><span class="l">학생</span></div>
    <div class="kpi"><span class="v">${sum(Gs, g => g.adults)}명</span><span class="l">인솔(교사 ${s.classes.length} + 보조인력 ${s.classes.length})</span></div>
    <div class="kpi"><span class="v">${Gs.length}개</span><span class="l">움직이는 모둠</span></div>
    <div class="kpi"><span class="v">${sportsOf(s.region).length}장</span><span class="l">설문 종목 카드(${esc(s.region)})</span></div>
  </div></div>`;
}
function step2() {
  const s = st.school, n = st.responses.length, N = totalStudents();
  return `<div class="card">
    <p class="q">학생들에게 설문 링크를 보내세요</p><p class="lead">종목 카드 ${sportsOf(s.region).length}장을 넘기며 “해 보고 싶어요 / 글쎄 / 무서워요”만 고릅니다. 30초면 끝나요.</p>
    <div class="grid g2">
      <div class="card flat" style="text-align:center">
        <div class="small muted">학급 코드</div><div class="s-big num" style="font-size:34px">${esc(st.code)}</div>
        <div class="small">링크: <a href="#student" data-act="view" data-v="student">harugukdae/s/${esc(st.code)}</a></div>
        <div style="margin:12px auto 4px;width:120px;height:120px;border:2px dashed var(--line);border-radius:12px;display:grid;place-items:center;color:var(--muted);font-size:12px">QR 코드<br>(실서비스에서 생성)</div>
        <div class="row" style="justify-content:center;margin-top:10px"><button class="btn pri" data-act="view" data-v="student">학생 화면 열기</button><button class="btn" data-act="fill">나머지 응답 채우기(시연)</button></div>
      </div>
      <div>
        <h3>응답 현황 <span class="muted small">${n} / ${N}명</span></h3>
        ${s.classes.map((c, i) => { const k = st.responses.filter(r => r.cls === i + 1).length; return `<div class="row between small" style="margin:6px 0"><span style="width:44px">${i + 1}반</span><div class="progress" style="flex:1"><i style="width:${Math.min(100, Math.round(k / c * 100))}%"></i></div><span class="num" style="width:58px;text-align:right">${k}/${c}</span></div>`; }).join('')}
        <div class="card flat small" style="margin-top:12px;background:#f7faf8">
          <b>학생 개인정보를 받지 않아요</b>
          <ul style="margin:6px 0 0;padding-left:18px"><li>학급 코드 + 무기명 응답만 저장</li><li>응답이 5명 미만인 칸은 결과에서 숨김</li><li>배려 학생은 교사가 인원수만 입력</li><li>기관에는 학교·학년 단위 집계만 전달</li><li>참가 동의는 학교 앱·가정통신문으로 따로 받아요(서울은 2026-09 동의율 조사 폐지, 다른 시·도는 유지)</li></ul>
        </div>
      </div>
    </div></div>`;
}
function step3() {
  const a = agg(), sp = sportsOf(st.school.region), off = offered(), n = st.responses.length;
  if (!n) return `<div class="card"><p class="q">아직 응답이 없어요</p><p class="lead">학생 화면에서 직접 응답해 보거나, 시연용 응답을 채워 보세요.</p><div class="row"><button class="btn pri" data-act="fill">나머지 응답 채우기(시연)</button><button class="btn" data-act="view" data-v="student">학생 화면 열기</button></div></div>`;
  const rank = sp.slice().sort((x, y) => a[y].want - a[x].want);
  const sd = shoeDist(), shoeN = sum(Object.values(sd));
  return `<div class="card" data-shot="survey">
    <p class="q">반 아이들이 가장 해 보고 싶은 종목은?</p><p class="lead">응답 ${n}명 기준입니다. 체크한 종목이 ‘종목 체험’ 정거장에서 열려요(위에서부터 4개 자동 선택).</p>
    <div class="legend"><span><i class="w"></i>해 보고 싶어요</span><span><i class="m"></i>글쎄</span><span><i class="s"></i>무서워요</span></div>
    <div class="bars" style="margin-top:6px">${rank.map(id => {
      const x = a[id], t = x.want + x.maybe + x.scared || 1, s = S(id), on = off.includes(id);
      const scaredHigh = x.scared / t >= 0.2;
      return `<div class="b"><label class="nm"><input type="checkbox" data-act="offer" data-id="${id}" ${on ? 'checked' : ''}><span>${s.icon} <b>${esc(s.name)}</b></span></label>
        <div><div class="track"><i class="w" style="width:${x.want / t * 100}%"></i><i class="m" style="width:${x.maybe / t * 100}%"></i><i class="s" style="width:${x.scared / t * 100}%"></i></div>
        <div class="row tiny" style="margin-top:3px;gap:6px">${stageBadge(s)}${riskBadge(s)}${scaredHigh ? '<span class="badge b-coral">안심 설명 필요</span>' : ''}<span class="muted">정원 ${s.unitCap}명/회</span></div></div>
        <span class="num small" style="text-align:right"><b>${x.want}</b>명 원함</span></div>`;
    }).join('')}</div>
  </div>
  <div class="grid g2">
    <div class="card"><h3>반별 ‘해 보고 싶어요’ <span class="muted small">(5명 미만은 숨김)</span></h3>
      <div class="tbl-wrap"><table><thead><tr><th>종목</th>${st.school.classes.map((_, i) => `<th class="r">${i + 1}반</th>`).join('')}</tr></thead><tbody>
      ${rank.slice(0, 6).map(id => `<tr><td>${S(id).icon} ${esc(S(id).name)}</td>${st.school.classes.map((_, i) => { const v = (a[id].by[i + 1] || {}).want || 0; return `<td class="r num">${v < 5 ? '<span class="muted tiny">5명 미만</span>' : v}</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div></div>
    <div class="card"><h3>장비 사이즈 분포</h3>${shoeN ? `<p class="small muted">인라인·스케이트처럼 신발을 빌리는 종목용. 기관이 미리 준비해요(WinSport 사전 정보서 방식).</p>${SHOES.map(k => `<div class="row small" style="margin:5px 0"><span style="width:80px">${k}</span><div class="meter" style="flex:1"><i style="width:${sd[k] / shoeN * 100}%"></i></div><span class="num" style="width:40px;text-align:right">${sd[k]}</span></div>`).join('')}` : '<p class="small muted">신발을 빌리는 종목을 고른 학생이 없어요.</p>'}</div>
  </div>
  <div class="card"><h3>종목 카드 뒤의 기관 데이터</h3><div class="grid g2">${off.map(id => sportData(id)).join('')}</div></div>`;
}
function sportData(id) {
  const s = S(id), x = stat(id), d = descOf(id), v = videoOf(id);
  return `<div class="card flat small"><div class="row between"><b>${s.icon} ${esc(s.name)}</b>${stageBadge(s)}</div>
    ${x ? `<div style="margin:6px 0">${esc(x.center)} · 2026-11 운영 강좌 <b>${x.n}개</b>, 평일 9~15시 <b>${x.weekday_day}개</b> · 회당 정원 중앙값 ${x.cap_median}명 · 1회 환산 ${won(x.per_median)}</div><div class="src">${esc(x.center)} 강좌정보(${x.dataset})</div>` : ''}
    ${d ? `<details style="margin-top:6px"><summary>원문 설명 → 학생용 쉬운 말</summary><p class="muted" style="margin:6px 0">${esc(d.text.slice(0, 180))}${d.text.length > 180 ? '…' : ''}</p><p style="margin:4px 0">→ “${esc(s.easy)}”</p><div class="src">스포츠센터 강좌 정보(15147992) · 실서비스는 LLM 변환 후 교사 검수</div></details>` : `<p style="margin:6px 0">“${esc(s.easy)}”</p>`}
    ${v ? `<div style="margin-top:6px">영상: <a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a> <span class="src">온라인 강습 동영상(15119388)</span></div>` : ''}
    ${s.extra ? `<div class="small" style="margin-top:6px">💡 ${esc(s.extra)}</div>` : ''}</div>`;
}
function step4() {
  const [y, m] = st.calMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate();
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push('<div class="empty"></div>');
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${pad(m)}-${pad(d)}`, c = dateCheck(ds);
    cells.push(`<button class="${c.status} ${st.pick === ds ? 'sel' : ''} ${st.date === ds ? 'sel' : ''}" data-act="pick" data-d="${ds}"><span class="d">${d}${st.date === ds ? ' ✓' : ''}</span><span class="t">${esc(c.short)}</span></button>`);
  }
  const pick = st.pick || st.date, pc = pick ? dateCheck(pick) : null;
  return `<div class="card" data-shot="calendar">
    <p class="q">언제 갈까요?</p><p class="lead">기관이 공개한 <b>체험반 운영일(${OPDAYS.join('·')})</b> 중에서 고르세요. 문제가 있는 날만 이유를 보여 드리고, 판단은 선생님이 합니다.</p>
    <div class="grid" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)">
      <div>
        <div class="row between" style="margin-bottom:8px"><button class="btn sm" data-act="cal" data-d="-1">‹</button><b>${y}년 ${m}월</b><button class="btn sm" data-act="cal" data-d="1">›</button></div>
        <div class="cal">${[...DOW].map(x => `<div class="h">${x}</div>`).join('')}${cells.join('')}</div>
        <div class="legend" style="margin-top:8px"><span><i style="background:#cfe8dc"></i>운영일 · 확인할 점 없음</span><span><i style="background:#f6e2b4"></i>확인 필요(운영일 외 포함)</span><span><i style="background:#ddd8cc"></i>어려움</span></div>
      </div>
      <div>${pc ? datePanel(pick, pc)
        : '<div class="card flat"><p class="muted">날짜를 누르면 확인할 점이 보여요. 시연 추천: 5월 20일(목) — 기관 체험반 운영일이고 다른 학교도 신청한 날입니다.</p></div>'}</div>
    </div></div>`;
}
function datePanel(pick, pc) {
  const issues = pc.flags.filter(f => !f.book && (f.lv === 'block' || f.lv === 'warn'));
  const infos = pc.flags.filter(f => !f.book && !(f.lv === 'block' || f.lv === 'warn'));
  const books = pc.flags.filter(f => f.book);
  const badge = pc.status === 'ok' ? '<span class="badge b-green">확인할 점 없음</span>' : pc.status === 'check' ? '<span class="badge b-amber">확인 필요</span>' : '<span class="badge b-red">어려움</span>';
  const head = issues.length ? issues.map(flagRow).join('') : `<div class="flag lv-ok"><span class="ico">✓</span><div>${OPDAYS.includes(pc.dow) ? '기관 체험반 운영일 · ' : ''}휴관·공휴일·공연·학교 행사와 겹치지 않아요</div></div>`;
  const todo = books.length ? `<h3 style="margin-top:14px">해야 할 예약·기한</h3><ul class="todo">${books.map(f => `<li class="${f.lv === 'ok' ? 'now' : ''}">${esc(f.t)}</li>`).join('')}</ul>` : '';
  const more = [...infos, ...books];
  return `<div class="card flat"><div class="row between"><h3 style="margin:0">${korFull(pick)}</h3>${badge}</div>
    <div style="margin-top:8px">${head}</div>${todo}
    ${more.length ? `<details class="more"><summary>근거·참고 정보 ${more.length}건 보기</summary>${more.map(flagRow).join('')}<p class="tiny muted">${apiFuture ? `공연·대관은 올림픽공원 공공 API로 받은 일정입니다(수집 ${esc(API.fetchedAt.perf || API.fetchedAt.rental)}). 학사일정은 시연용 예시(◆)입니다.` : apiHas('perf') ? '공연·대관·학사일정은 시연용 예시(◆)입니다. 공연·대관 API 응답에는 앞으로의 일정 날짜가 없어요(기관 화면 ‘데이터 품질’).' : '공연·대관·학사일정은 시연용 예시(◆)입니다.'} 날씨·대기질은 체험 3일 전 기상청 예보·에어코리아로 다시 확인합니다.</p></details>` : ''}
    ${pc.status !== 'no' ? `<button class="btn pri" style="margin-top:12px" data-act="setdate" data-d="${pick}">${st.date === pick ? '✓ 이 날로 정했어요' : '이 날로 정하기'}</button>` : ''}</div>`;
}
function fitStat(P) {
  const cs = P.choice.filter(Boolean);
  const n = sum(cs, c => c.n), want = sum(cs, c => c.want), maybe = sum(cs, c => c.maybe), scared = sum(cs, c => c.scared);
  return { n, want, maybe, scared, wantPct: n ? Math.round(want / n * 100) : 0, okPct: n ? Math.round((want + maybe) / n * 100) : 0 };
}
function step5() {
  const P = plan(), rg = D.regions[st.school.region];
  const stationPick = `<div class="sport-pick" style="margin-top:12px">${allStations().map(sid => { const on = stations().includes(sid); return `<label class="toggle ${on ? 'on' : ''}"><input type="checkbox" data-act="station" data-id="${sid}" ${on ? 'checked' : ''}><span>${stIcon(sid)} <b>${esc(stName(sid))}</b><br><span class="tiny muted">${sid === 'choice' ? `종목 ${P.off.length}개 · 인솔자 수만큼 동시 운영` : `${S(sid).team ? `팀당 ${S(sid).unitCap}명 × 최대 ${S(sid).parallel}팀` : S(sid).unitCap >= 999 ? '인원 제한 없음' : `회당 ${S(sid).unitCap * S(sid).parallel}명`} · ${S(sid).fee.type === 'free' ? '무료' : esc(S(sid).fee.range)}`}</span></span></label>`; }).join('')}</div>
    <div class="row" style="margin-top:10px"><span class="small"><b>교시</b></span><div class="seg">${[3, 4].map(n => `<button data-act="blocks" data-v="${n}" aria-pressed="${st.blocks === n}">${n}교시</button>`).join('')}</div></div>
    <p class="tiny muted" style="margin:8px 0 0">‘종목 체험’을 끄면 지금 있는 무료 상품(박물관·체력 측정·공원)만으로 하루가 짜여요 — 신규 상품이 없는 1단계 운영입니다. 이때도 설문 수요는 기관에 쌓여 2단계 개설 근거가 됩니다.</p>`;
  const head = (extra = '') => `<div class="card"><div class="row between" style="align-items:flex-start"><div><p class="q">하루 코스</p><p class="lead" style="margin:0">${st.date ? korFull(st.date) : '<b style="color:var(--coral)">2단계에서 날짜를 먼저 정하세요</b>'} · ${esc(rg.label)}${P.ok ? ` · ${hm(P.tl[0].s)} 도착 → ${hm(P.tl[P.tl.length - 1].s)} 출발` : ''}</p></div><button class="btn sm" data-act="s5set" aria-expanded="${st.s5set || !P.ok}">⚙ 코스 구성 바꾸기</button></div>${extra}${st.s5set || !P.ok ? stationPick : ''}</div>`;
  if (!P.ok) return head() + `<div class="card" style="border-color:#efc7c1"><h3>이 조합으로는 순환표를 만들 수 없어요</h3>${P.reasons.map(r => flagRow({ lv: 'block', t: r })).join('')}</div>`;
  const fs = fitStat(P), warnN = P.warn.filter(w => w.lv !== 'ok').length;
  const strip = `<div class="sumstrip" style="margin-top:14px" data-shot="sum5">
    <div class="s good"><div class="v">${P.Gs.length}모둠 × ${P.T}교시</div><div class="l">정원을 넘지 않는 순환 시간표 자동 생성</div></div>
    <div class="s good"><div class="v">${fs.n ? fs.wantPct + '%' : '—'}</div><div class="l">원한 종목에 배정${fs.n ? ` · ‘글쎄’까지 ${fs.okPct}% · ‘무서워요’ 배정 ${fs.scared}명` : ''}</div></div>
    <div class="s"><div class="v">1인 ${won(P.cost.per)}</div><div class="l">합계 ${won(P.cost.total)} · 버스 임차료 제외</div></div>
    <div class="s ${warnN ? 'warn' : 'good'}"><div class="v">${warnN}건</div><div class="l">확인할 점(보험·개설 판정·우천 점심 등)</div></div></div>`;
  const tabs = [['tt', '우리 반 하루'], ['resp', '안전관리 역할'], ['cost', '비용·계약'], ['chk', '확인할 점', warnN]];
  const tabBar = `<div class="subtabs" role="tablist">${tabs.map(([k, l, c]) => `<button role="tab" data-act="s5tab" data-k="${k}" aria-selected="${st.s5 === k}">${l}${c ? `<span class="cnt">${c}</span>` : ''}</button>`).join('')}</div>`;
  const body = { tt: s5Timetable, resp: s5Resp, cost: s5Cost, chk: s5Check }[st.s5] || s5Timetable;
  return `<div data-shot="s5fig">${head(strip)}<div class="card">${tabBar}${body(P)}</div></div>`;
}
function s5Timetable(P) {
  const bs = blockSegs(P);
  const tt = `<div class="tbl-wrap" style="padding:6px"><table class="tt"><thead><tr><th>모둠</th>${bs.map((b, i) => `<th>${hm(b.s)}–${hm(b.e)}${i === 2 ? '' : ''}</th>${i === 1 ? `<th>${hm(P.tl.find(s => s.type === 'lunch').s)} 점심</th>` : ''}`).join('')}</tr></thead><tbody>
    ${P.Gs.map((g, gi) => `<tr><th scope="row">${g.label}<div class="tiny muted">${g.size}명</div></th>${P.assign[gi].map((sid, t) => {
      let extra = '';
      if (sid === 'choice' && P.choice[t]) { const c = P.choice[t]; extra = c.sub.map(id => (c.per[id].by[g.label] ? `${S(id).icon}${c.per[id].by[g.label]}` : '')).filter(Boolean).join(' '); }
      return `<td><div class="cell st-${sid}"><b>${stIcon(sid)} ${esc(stName(sid))}</b>${extra ? `<span class="tiny">${extra}</span>` : sid !== 'free' && sid !== 'choice' ? `<span class="tiny">${esc(S(sid).place)}</span>` : ''}</div></td>${t === 1 ? `<td><div class="cell st-lunch"><b>🍙 ${esc(P.lunch.main)}</b></div></td>` : ''}`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`;
  const choiceDetail = P.choice.map((c, t) => {
    if (!c) return P.blocks[t].choice ? `<div class="flag lv-block"><span class="ico">✕</span><div>${t + 1}교시: 인솔자 ${sum(P.blocks[t].choice, g => g.adults)}명으로는 정원이 모자라요.</div></div>` : '';
    const hit = c.n ? Math.round(c.want / c.n * 100) : 0;
    return `<tr><td class="num nowrap">${hm(bs[t].s)}</td><td>${P.blocks[t].choice.map(g => g.label).join(', ')}<div class="tiny muted">인솔 ${c.adults}명 → 종목 ${c.sub.length}개 동시</div></td><td>${c.sub.map(id => `${S(id).icon} ${esc(S(id).name)} <b>${c.per[id].total}</b>/${S(id).unitCap}명`).join('<br>')}</td><td class="r"><b>${hit}%</b><div class="tiny muted">원한 종목</div></td></tr>`;
  }).join('');
  const L = P.lunch;
  const ncls = st.school.classes.length, ci = Math.min(st.ttCls || 1, ncls);
  return `<div data-shot="timetable"><div class="row between"><h3 style="margin:0">우리 반 하루</h3><div class="seg">${st.school.classes.map((_, i) => `<button data-act="ttcls" data-v="${i + 1}" aria-pressed="${ci === i + 1}">${i + 1}반</button>`).join('')}</div></div>
    ${classDay(P, ci)}
    <p class="small muted" style="margin:8px 0 0">가·나 모둠은 담임과 보조인력이 하나씩 맡아요. 종목 체험 칸은 무기명 설문으로 배정한 인원수이고, 이름은 선생님이 교실에서 정합니다. 이동 15분 반영.</p></div>
  <details class="more"><summary>학년 전체 순환표·종목 배정 보기 (${P.Gs.length}모둠 × ${P.T}교시)</summary>${tt}
  <div class="grid g2" data-shot="choice" style="margin-top:14px">
    <div class="card flat"><h3>종목 체험 배정</h3><div class="tbl-wrap"><table><thead><tr><th>시각</th><th>모둠</th><th>여는 종목 · 인원</th><th class="r">희망 반영</th></tr></thead><tbody>${choiceDetail}</tbody></table></div>
      <p class="tiny muted">한 교시에 여는 종목 수 = 그 교시 인솔자 수(체험 구간은 기관 지도자가 지도하고, 학생 관찰은 인솔자 1명 이상). 선택지가 적은 학생부터 배정해 ‘무서워요’ 종목을 피하고, 정원 때문에 피할 수 없는 학생은 ‘확인할 점’에 인원수로 알려 안심 설명·대체 활동을 준비하게 합니다.</p></div></div></details>
  <div class="grid g2" style="margin-top:14px">
    <div class="card flat"><h3>점심 장소 <span class="badge b-coral">필수 항목</span></h3>
      <div class="flag lv-ok"><span class="ico">✓</span><div><b>${esc(L.main)}</b> · ${esc(L.note)}${L.src ? `<div class="src">${esc(L.src)}</div>` : ''}</div></div>
      ${L.closed.length ? `<div class="flag lv-info"><span class="ico">i</span><div>이 시기 출입 금지: ${L.closed.map(esc).join(', ')}</div></div>` : ''}
      <div class="flag ${L.rain ? 'lv-ok' : 'lv-warn'}"><span class="ico">${L.rain ? '✓' : '!'}</span><div>비 올 때: ${L.rain ? `<b>${esc(L.rain)}</b> (기관 배정)` : '<b>아직 미정</b> — 박물관은 “별도 식사 공간 없음”. 기관이 실내 공간을 배정하면 확정돼요.'}</div></div>
    </div>
  </div>`;
}
function classDay(P, ci) {
  const bs = blockSegs(P), lunch = P.tl.find(x => x.type === 'lunch');
  const gs = P.Gs.map((g, gi) => ({ g, gi })).filter(x => parseInt(x.g.label, 10) === ci);
  const slots = [];
  bs.forEach((b, t) => { slots.push({ t, s: b.s, e: b.e }); if (t === 1 && lunch) slots.push({ lunch: true, s: lunch.s }); });
  const what = (gi, t, g) => {
    const sid = P.assign[gi][t];
    let sub = sid !== 'free' && sid !== 'choice' ? esc(S(sid).place) : '';
    if (sid === 'choice' && P.choice[t]) { const c = P.choice[t]; sub = c.sub.filter(id => c.per[id].by[g.label]).map(id => `${S(id).icon} ${esc(S(id).name)} ${c.per[id].by[g.label]}명`).join(' · '); }
    return `<div class="cell st-${sid}"><b>${stIcon(sid)} ${esc(stName(sid))}</b>${sub ? `<span class="tiny">${sub}</span>` : ''}</div>`;
  };
  return `<div class="tbl-wrap" style="margin-top:10px"><table class="tt day"><thead><tr><th>시각</th>${gs.map(x => `<th>${esc(x.g.label)} <span class="tiny muted">${x.g.size}명</span></th>`).join('')}</tr></thead><tbody>
    <tr><td class="num nowrap">${hm(P.tl[0].s)}</td><td colspan="${gs.length}" class="small">🚌 도착 · 인원 점검</td></tr>
    ${slots.map(x => x.lunch ? `<tr><td class="num nowrap">${hm(x.s)}</td><td colspan="${gs.length}"><div class="cell st-lunch"><b>🍙 점심 — ${esc(P.lunch.main)}</b></div></td></tr>` : `<tr><td class="num nowrap">${hm(x.s)}–${hm(x.e)}</td>${gs.map(y => `<td>${what(y.gi, x.t, y.g)}</td>`).join('')}</tr>`).join('')}
    <tr><td class="num nowrap">${hm(P.tl[P.tl.length - 1].s)}</td><td colspan="${gs.length}" class="small">🚌 집결 · 출발</td></tr>
  </tbody></table></div>`;
}
function s5Resp(P) {
  return `<div data-shot="resp"><p class="small muted" style="margin-top:0">체험 구간의 프로그램 운영과 안전관리는 기관 전문 지도자가 맡는 꾸러미예요. 이동·식사·대기는 인솔교사와 보조인력이 챙깁니다. 구간마다 누가 무엇을 챙기고 어떤 기록을 남기는지 정리해 계획서에 붙여요(시드니 올림픽파크 방식). 기록 칸은 당일 모드 버튼으로 채워집니다.</p>${respTable(P)}
    <div class="row" style="margin-top:12px"><button class="btn pri" data-act="step" data-s="6">계획서·가정통신문으로 내보내기 →</button><button class="btn" data-act="view" data-v="parent">학부모 안내 페이지 보기</button></div></div>`;
}
function s5Cost(P) {
  return `<div class="grid g2" data-shot="cost"><div>${costTable(P.cost)}</div><div>
      <div class="flag lv-info"><span class="ico">i</span><div>추정가 2천만 원 이하 → <b>1인 견적 수의계약</b> 경로로 진행할 수 있어요(학교 회계 규정 확인). 학부모 부담이 없으면 학운위 심의 부담도 줄어요.<div class="src">충남교육청 현장체험학습 길라잡이(2025) p.22~28</div></div></div>
      ${st.school.region === '송파' ? flagRow({ lv: 'info', t: '서울은 2026년에 1일형 체험버스를 무상 지원했어요(추경 4.8억 원) — 2027년 지속 여부 확인. 한국관광공사 청소년 교육여행 지원(2026년 1인 약 4.5만 원)도 확인해 보세요.', src: '한국교육신문 2026-09-15 · 헤럴드경제 2026-02-12' }) : ''}
      ${flagRow({ lv: 'info', t: '1회 체험반 금액은 회원 강좌 수강료를 1회로 환산한 참고가예요. 실제 학교 단체 단가는 기관이 정합니다.', src: '강좌정보 4종 → 1회 환산 = 월 수강료 ÷ (주당 횟수 × 4.3)' })}
    </div></div>`;
}
function s5Check(P) {
  return `<div class="grid g2"><div>${P.warn.map(w => flagRow({ lv: w.lv, t: w.t, tag: w.tag })).join('')}</div><div>${poolForPlan() || '<p class="small muted">이 날 개설 판정 대상 종목이 없어요.</p>'}</div></div>`;
}
function respRows(P) {
  const tl = P.tl, rows = [];
  rows.push(['학교 → 도착(버스)', '인솔교사 · 운송사업자(차량·운전)', '보조인력', '출발 인원, 음주감지·차량 안전점검 확인']);
  rows.push([`${hm(tl[0].s)} 도착·집결`, '인솔교사', '기관 안내 담당', '도착 인원, 안전 안내 실시']);
  const R = {
    museum: ['인솔교사(학생 관리)', '박물관 해설사(해설 진행)', '입장 인원'],
    fit100: ['측정 인력(측정 구간 안전)', '인솔교사', '측정 전 건강 상태 확인'],
    tour: ['투어 직원(시설 안 동선)', '인솔교사', '입장·퇴장 인원'],
    park: ['인솔교사 · 보조인력', '—', '활동 전후 인원'],
    skate: ['기관 지도자(체험 구간 지도·안전)', '인솔교사(대기 학생)', '인계·인수 인원, 장비 착용, 시설 안전점검 확인'],
    lane: ['기관 지도자(체험 구간 지도·안전)', '인솔교사(대기 학생)', '인계·인수 인원, 시설 안전점검 확인'],
    bdgym: ['인솔교사(기관 지도자 배정 시 지도자)', '—', '활동 전후 인원'],
    ilgym: ['인솔교사(기관 지도자 배정 시 지도자)', '—', '활동 전후 인원'],
    choice: ['기관 지도자(체험 구간 지도·안전)', '인솔교사(관찰·대기 학생)', '인계·인수 인원, 시설 안전점검 확인(기관)']
  };
  P.sl.forEach(sid => { const r = R[sid] || ['인솔교사', '—', '활동 전후 인원']; rows.push([`${stIcon(sid)} ${stName(sid)}`, ...r]); });
  rows.push(['이동 · 화장실', '인솔교사 · 보조인력', '—', '모둠별 인원 확인']);
  rows.push([`🍙 점심(${P.lunch.main})`, '인솔교사 · 보조인력', '—', `알레르기 학생 ${st.school.allergy}명 확인, 점심 후 인원`]);
  rows.push([`${hm(tl[tl.length - 1].s)} 집결·귀교`, '인솔교사 · 운송사업자', '보조인력', '출발 인원, 귀교 인원']);
  return rows;
}
function respTable(P) {
  return `<div class="tbl-wrap"><table><thead><tr><th>구간</th><th>안전관리 담당</th><th>함께하는 사람</th><th>남길 기록</th></tr></thead><tbody>${respRows(P).map(r => `<tr>${r.map((c, i) => `<td>${i === 1 && /기관 지도자/.test(c) ? `<b style="color:var(--green-d)">${esc(c)}</b>` : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="tiny muted">(제안) 체험 구간의 운영·안전관리 범위는 기관과의 운영 협약에 적습니다. 기록은 안전사고관리 지침에 따른 안전조치 이행을 남기는 용도예요.</p>`;
}
function costTable(c) {
  return `<div class="tbl-wrap"><table><thead><tr><th>항목</th><th>수량</th><th class="r">금액</th></tr></thead><tbody>${c.items.map(x => `<tr><td>${esc(x.name)}<div class="tiny muted">${esc(x.note)}</div></td><td class="num">${esc(x.qty)}</td><td class="r num">${x.amount ? won(x.amount) : '무료'}</td></tr>`).join('')}
  <tr><td><b>합계</b><div class="tiny muted">버스 임차료 제외 · 학생 ${c.N}명</div></td><td></td><td class="r num"><b>${won(c.total)}</b><div class="tiny muted">1인 ${won(c.per)}</div></td></tr></tbody></table></div>`;
}
function poolForPlan() {
  if (!st.date) return '';
  const rows = poolRows().filter(r => r.date === st.date && S(r.sid).region === st.school.region);
  if (!rows.length) return '';
  return `<h3 style="margin-top:14px">이 날 개설 판정(같은 날 신청한 학교 포함)</h3>${rows.map(r => `<div class="flag ${r.status === 'short' ? 'lv-warn' : 'lv-ok'}"><span class="ico">${r.status === 'short' ? '!' : '✓'}</span><div>${S(r.sid).icon} ${esc(S(r.sid).name)}: ${r.schools.length}개교 ${r.total}명 ${r.status === 'short' ? `— 최소 ${r.min}명 미달` : r.status === 'over' ? `— 하루 정원 ${r.dayCap}명 초과(회차 추가 협의)` : '— 성립 기준 충족'}${st.approved[r.key] ? ' <span class="badge b-green">기관 개설 확정</span>' : ''}<div class="src">판정일 ${korFull(r.judge)}</div></div></div>`).join('')}`;
}
function step6() {
  const P = plan();
  if (!st.date || !P.ok) return `<div class="card"><p class="q">날짜와 하루 코스를 먼저 정해 주세요</p><div class="row"><button class="btn pri" data-act="step" data-s="${st.date ? 5 : 2}">${st.date ? '5단계로' : '2단계로'}</button></div></div>`;
  const hi = highRiskUsed(P), jd = jointDays().find(j => j.month === st.date.slice(0, 7));
  const pr = procRows(P);
  return `<div class="card" data-shot="proc"><div class="row between" style="align-items:flex-start"><div><p class="q">학교 절차는 그대로, 서류는 자동</p>
    <p class="lead" style="margin:0">현행 현장체험학습 절차(연간계획 → 의견수렴 → 학교운영위원회 심의 → 계약 → 사전답사 → 동의 → 보험·안전교육 → 당일 → 정산)를 체험일 ${korFull(st.date)}에 맞춰 거꾸로 계산했어요. <b>새로 생기는 단계는 <span class="nowrap">D-30</span> 개설 판정 하나뿐</b>이고, 나머지는 원래 하던 절차에 필요한 서류 초안을 서비스가 만듭니다.</p></div></div>
    <div class="tbl-wrap" style="margin-top:12px"><table class="proc"><thead><tr><th>언제</th><th>학교 절차(현행)</th><th>이 서비스가 하는 일</th><th>바로가기</th></tr></thead><tbody>
    ${pr.map(r => `<tr class="${r.isNew ? 'new' : ''}"><td class="num nowrap">${r.when}</td><td><b>${r.step}</b></td><td class="small">${r.what}</td><td class="nowrap">${r.go}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="src" style="margin-top:6px">충남교육청 「2025 현장체험학습 운영 길라잡이」, 경기도교육청 「학교안전 업무매뉴얼」(2025.11), 초·중등교육법 제32조. 학교·교육청 지침이 다르면 그에 따릅니다.</p></div>
  <div class="card" data-shot="docs"><h3 style="margin-top:0">서류 초안 내보내기</h3><p class="small muted" style="margin-top:0">시간표·안전관리 역할·비용과 이어져 자동으로 채워져요. Word(.doc)로 받아 학교 양식에 맞게 고치거나, 바로 인쇄·PDF로 저장합니다.</p>
    <div class="grid g2">
      ${docCard('📄', '현장체험학습 운영계획서(초안)', '학운위 심의용 · 일정·안전관리 역할·보험·경비·계약 방법', 'plan')}
      ${docCard('✉️', '가정통신문', '참가 동의 안내 · 일정·준비물·점심 + 학부모 안내 페이지 링크', 'letter')}
      ${docCard('🔍', '사전답사 결과보고서(초안)', hi.length ? `고위험 활동(${hi.join(', ')})은 답사를 생략할 수 없어요` : '답사 체크 항목·확인 결과 칸(학운위 심의로 생략 가능)', 'survey')}
      ${docCard('🛡️', '안전조치 이행 기록', `출발 전 점검 ${Object.keys(st.pre).length}건 + 당일 기록 ${st.log.length}건`, 'safety')}
      ${docCard('🧾', '경비 정산서(초안)', `체험 후 10일 안에 정산 · ${korDate(addDays(st.date, 20))}까지 결과 공개`, 'settle')}
      <div class="card flat"><div class="row" style="align-items:flex-start"><span style="font-size:26px">👪</span><div style="flex:1"><b>학부모 안내 페이지</b><div class="small muted">회원가입 없이 일정·동선·지도자·준비물·FAQ, 당일 도착·출발 알림</div><div class="row" style="margin-top:8px"><button class="btn sm" data-act="view" data-v="parent">학부모 화면 보기</button></div></div></div></div>
    </div></div>
  <div class="card"><h3>공동 사전답사의 날</h3>${jd ? `<p>${korFull(jd.date)} 15:30 · 기관이 진행 · 같은 달 참가 학교 ${jd.schools.length}곳의 인솔교사가 함께 둘러봐요.</p><div class="pill-list">${jd.schools.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn ${st.joint ? '' : 'pri'}" data-act="joint">${st.joint ? '✓ 신청했어요' : '함께 답사 신청'}</button><span class="small muted">${hi.length ? '고위험 활동이 있어 답사 필수' : '선택 사항'}</span></div>` : '<p class="small muted">이 달에는 고위험 활동이 있는 학교가 없어 공동 답사를 열지 않아요. 답사는 학교 일정에 맞춰 개별로 하거나, 학운위 심의로 생략할 수 있어요.</p>'}
      <p class="tiny muted">충남 길라잡이: 고위험 활동(수상·익스트림·동계스포츠·항공)은 사전답사 생략 불가, 여행자보험 의무.</p></div>`;
}
// 현행 절차(충남 길라잡이·경기 매뉴얼 10단계)를 체험일 기준으로 배치
function procRows(P) {
  const d = st.date, A = n => korDate(addDays(d, n)), hi = highRiskUsed(P);
  // 학교가 움직이는 날짜(설문·가정통신문)는 주말이면 다음 월요일로 옮김
  const AW = n => { const x = parseD(addDays(d, n)); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() + 1); return korDate(fmtD(x)); };
  const AY = n => { const x = addDays(d, n); return x.slice(0, 4) === d.slice(0, 4) ? korDate(x) : korFull(x); };
  const y = Number(d.slice(0, 4)), m = Number(d.slice(5, 7));
  const museum = P.sl.includes('museum');
  const stage2 = Object.keys(P.ran).some(id => S(id).stage === 2);
  const jd = jointDays().find(j => j.month === d.slice(0, 7));
  const docBtn = (k, l) => `<button class="btn sm" data-act="doc" data-k="${k}">${l}</button>`;
  const viewBtn = (v, l) => `<button class="btn sm" data-act="view" data-v="${v}">${l}</button>`;
  const stepBtn = (s, l) => `<button class="btn sm" data-act="step" data-s="${s}">${l}</button>`;
  const school = '<span class="badge">학교에서</span>';
  const helpers = st.school.split ? st.school.classes.length : 0;
  return [
    { when: m >= 3 ? `${y}년 2월` : `${y - 1}년 12월~${y}년 2월`, step: '① 연간계획 반영', what: `학년 교육과정에 시기 기재 → 기관 운영일 중 날짜 확인(휴관·공휴일·학교 행사)${museum ? ` · 박물관 단체관람 ${AY(-180)}·단체해설 ${AY(-90)}부터 예약` : ''}`, go: stepBtn(2, '날짜') },
    { when: `${AW(-60)} 무렵`, step: '②-1 의견수렴(선호도 조사)', what: `30초 무기명 설문이 선호도 조사를 대신합니다 — ${st.responses.length}명 응답, 학급 편성 뒤 실시`, go: stepBtn(4, '설문 결과') },
    { when: A(-30), step: '새 단계: 개설 판정', isNew: true, what: stage2 ? '학생 수요가 기준 인원을 넘은 종목을 기관이 1회 체험반으로 개설 확정 → 확정 견적. 미달이면 다른 종목·다른 운영일·위약금 없는 취소' : '1단계 상품만 써서 판정이 필요 없어요', go: viewBtn('agency', '기관 화면') },
    { when: `${A(-29)}~${A(-22)}`, step: '③ 학교운영위원회 심의', what: '운영계획서 초안: 일정·장소·경비·안전관리 역할·보험·답사 여부·계약 방법(서면 심의 가능)', go: docBtn('plan', '계획서') },
    { when: '심의 직후', step: '④ 계약', what: `추정가 ${won(P.cost.total)} → 2천만 원 이하라 1인 견적 수의계약(기관 견적서). 버스 계약서에 음주측정·차량점검 명시`, go: school },
    { when: hi.length && jd ? korDate(jd.date) : A(-21), step: '⑤ 사전답사', what: hi.length ? `고위험 활동(${esc(hi.join(', '))}) — 생략 불가 → 기관이 여는 공동 사전답사의 날` : '답사 결과보고서 초안(고위험 활동이 없으면 학운위 심의로 생략 가능)', go: docBtn('survey', '답사 보고서') },
    { when: AW(-14), step: '②-2 가정통신문·참가 동의', what: '가정통신문 + 학부모 안내 링크. 동의서는 학교 앱으로 회신', go: docBtn('letter', '가정통신문') },
    { when: `${A(-3)}~${A(-1)}`, step: '⑥ 인솔 ⑦ 보험 ⑧ 안전교육', what: `모둠별 인솔(교사 ${st.school.classes.length}명·보조인력 ${helpers}명), 출발 전 점검 기록: 학생 안전교육·보험·차량 점검·음주감지·기상`, go: viewBtn('today', '출발 전 점검') },
    { when: A(0), step: '⑨ 당일 운영', what: '반별 위치·다음 이동, 인원 점검·인계·인수 시각 기록 → 안전조치 이행 기록', go: viewBtn('today', '당일') },
    { when: `~${A(10)}`, step: '⑩ 정산·결과 공개·만족도', what: `경비 정산서 초안(체험 후 10일 안), 결과 공개 ${A(20)}까지, 교사·학생 만족도`, go: docBtn('settle', '정산서') }
  ];
}
const docCard = (ico, t, d, k) => `<div class="card flat"><div class="row" style="align-items:flex-start"><span style="font-size:26px">${ico}</span><div style="flex:1"><b>${t}</b><div class="small muted">${d}</div><div class="row" style="margin-top:8px"><button class="btn sm pri" data-act="doc" data-k="${k}">미리보기</button><button class="btn sm" data-act="dl" data-k="${k}">Word(.doc) 받기</button></div></div></div></div>`;

/* ───────────── 학생 설문 ───────────── */
function viewStudent() {
  const sv = st.sv, sp = sportsOf(st.school.region);
  let inner;
  if (sv.stage === 'start') {
    inner = `<div style="text-align:center;margin-top:30px"><div style="font-size:64px">🏟️</div><div class="s-big">올림픽공원에서<br>뭘 해 보고 싶어?</div><p class="muted">${esc(st.school.name)} ${st.school.grade}학년 · 코드 ${esc(st.code)}</p></div>
      <p class="small" style="text-align:center;margin:10px 0 6px"><b>우리 반을 골라 줘</b></p>
      <div class="row" style="justify-content:center">${st.school.classes.map((_, i) => `<button class="btn ${sv.cls === i + 1 ? 'pri' : ''}" data-act="sv-cls" data-v="${i + 1}">${i + 1}반</button>`).join('')}</div>
      <div class="s-btns" style="margin-top:30px"><button class="s-btn s-yes" data-act="sv-start">시작하기 (30초)</button><p class="tiny muted" style="text-align:center">이름은 묻지 않아요. 고른 것만 선생님께 모아서 보여 줘요.</p></div>`;
  } else if (sv.stage === 'card') {
    const id = sp[sv.i], s = S(id), v = videoOf(id);
    inner = `<div class="row between small"><span class="muted">${sv.i + 1} / ${sp.length}</span><span class="muted">${sv.cls}반</span></div><div class="progress" style="margin:6px 0"><i style="width:${(sv.i / sp.length) * 100}%"></i></div>
      <div class="s-card"><div class="s-ico">${s.icon}</div><div class="s-name">${esc(s.name)}</div><div class="s-easy">${esc(s.easy)}</div>
      <div class="tiny muted" style="margin-top:6px">📍 ${esc(s.place)}</div>${v ? `<a class="small" href="${esc(v.url)}" target="_blank" rel="noopener">▶ 영상으로 보기</a>` : ''}</div>
      <div class="s-btns"><button class="s-btn s-yes" data-act="sv-ans" data-v="2">😀 해 보고 싶어요</button><button class="s-btn s-maybe" data-act="sv-ans" data-v="1">🤔 글쎄</button><button class="s-btn s-no" data-act="sv-ans" data-v="0">😨 무서워요</button></div>`;
  } else if (sv.stage === 'shoe') {
    inner = `<div style="text-align:center;margin-top:30px"><div style="font-size:64px">👟</div><div class="s-big">신발 사이즈는?</div><p class="muted">인라인·스케이트를 빌릴 때 써요.</p></div>
      <div class="s-btns">${SHOES.map(x => `<button class="s-btn s-maybe" data-act="sv-shoe" data-v="${x}">${x}</button>`).join('')}<button class="s-btn s-maybe" data-act="sv-shoe" data-v="">잘 몰라요</button></div>`;
  } else {
    const liked = sp.filter(id => sv.a[id] === 2);
    inner = `<div style="text-align:center;margin-top:40px"><div style="font-size:70px">🎉</div><div class="s-big">고마워!</div><p>선생님이 반 친구들 결과를 보고<br>그날 하루를 준비할 거예요.</p>
      ${liked.length ? `<p class="small muted">네가 고른 종목</p><div style="font-size:34px">${liked.map(id => S(id).icon).join(' ')}</div>` : ''}</div>
      <div class="s-btns"><button class="s-btn s-yes" data-act="sv-again">다음 친구 차례 (시연)</button><button class="s-btn s-maybe" data-act="view" data-v="teacher">교사 화면으로</button></div>`;
  }
  return `<div class="split">${phone(inner, '학생 설문')}
    <div class="explain card"><h2>학생: 30초 무기명 설문</h2>
      <ul><li>교실 QR로 들어와 학급 코드가 자동 입력돼요. <b>로그인·이름 없음.</b></li><li>종목 카드 한 장에 질문 하나. 큰 그림과 쉬운 말이라 저학년도 그림만 보고 고를 수 있어요.</li><li>‘무서워요’가 많은 종목은 교사 화면에 <b>안심 설명 필요</b>로 표시돼요.</li><li>신발을 빌리는 종목을 고르면 사이즈를 물어 기관이 장비를 미리 준비해요.</li></ul>
      <div class="pill-list">${real('강좌 설명 15147992')}${real('온라인 강습 동영상 15119388')}${real('강좌정보 4종')}${fake('응답은 시연 입력')}</div>
      <div class="hr"></div><p class="small">지금까지 응답 <b>${st.responses.length}</b>명 (직접 입력 ${st.responses.filter(r => !r.demo).length}명)</p>
      <button class="btn" data-act="fill">나머지 응답 채우기(시연)</button></div></div>`;
}

/* ───────────── 학부모 ───────────── */
const T_EN = {
  title: g => `Grade ${g} Field Trip Guide`, when: 'Date', where: 'Place', sched: 'Our class schedule', who: 'Who leads each part', prep: 'What to bring', lunch: 'Lunch', park: 'In the park', museum: 'Museum manners', safety: 'Safety', privacy: 'Privacy', sub: 'Get arrival/departure alerts', faq: 'FAQ (Korean original)'
};
const T_KO = {
  title: g => `${g}학년 현장체험학습 안내`, when: '언제', where: '어디서', sched: '우리 반 일정', who: '누가 지도하나요', prep: '준비물', lunch: '점심', park: '공원 편의시설', museum: '박물관 관람 예절', safety: '안전', privacy: '개인정보', sub: '도착·출발 알림 받기', faq: '자주 묻는 질문'
};
function viewParent() {
  const P = plan(), L = st.parent.lang === 'en' ? T_EN : T_KO, cls = st.parent.cls;
  if (!st.date || !P.ok) return `<div class="card"><p class="q">교사가 날짜와 코스를 정하면 학부모 안내가 만들어져요</p><button class="btn pri" data-act="go-step" data-s="${st.date ? 5 : 4}">교사 화면으로</button></div>`;
  const faq = G.faq.filter(f => ['27', '33', '4', '41', '37', '17'].includes(f.no));
  const ran = Object.keys(P.ran);
  const prep = [...new Set(['도시락', '물', '모자', ...ran.map(id => S(id).prep).join(', ').split(', ').filter(x => x && x !== '없음')])];
  const myG = P.Gs.map((g, gi) => ({ g, gi })).filter(x => x.g.cls === cls);
  const bs = blockSegs(P);
  const sched = `<div class="timeline">${P.tl.filter(s => s.type !== 'move').map(s => {
    if (s.type !== 'block') return `<div class="tl"><span class="t">${hm(s.s)}</span><span>${s.type === 'lunch' ? `🍙 점심 · ${esc(P.lunch.main)}` : esc(s.label)}</span></div>`;
    return `<div class="tl"><span class="t">${hm(s.s)}</span><span>${myG.map(({ g, gi }) => `${g.sub ? g.sub + ' 모둠: ' : ''}${stIcon(P.assign[gi][s.i])} ${esc(stName(P.assign[gi][s.i]))}`).join('<br>')}</span></div>`;
  }).join('')}</div>`;
  const inner = `<div class="row between"><div class="seg">${['ko', 'en'].map(x => `<button data-act="p-lang" data-v="${x}" aria-pressed="${st.parent.lang === x}">${x === 'ko' ? '한국어' : 'English'}</button>`).join('')}</div><select data-bind="parent.cls" data-num="1">${st.school.classes.map((_, i) => `<option value="${i + 1}" ${cls === i + 1 ? 'selected' : ''}>${i + 1}반</option>`).join('')}</select></div>
    <h2 style="margin-top:12px">${L.title(st.school.grade)}</h2><p class="small muted">${esc(st.school.name)} · 회원가입 없이 보는 안내</p>
    <div class="card flat" style="padding:12px"><b>${L.when}</b> ${korFull(st.date)} ${hm(P.tl[0].s)}~${hm(P.tl[P.tl.length - 1].s)}<br><b>${L.where}</b> ${esc(D.regions[st.school.region].label)}</div>
    <h3 style="margin-top:14px">${L.sched} · ${cls}반</h3>${sched}
    <h3 style="margin-top:14px">${L.who}</h3><p class="small">체험 구간: <b>KSPO&amp;CO 전문 지도자</b>(안전점검을 마친 시설)<br>박물관: 해설사 / 이동·점심·대기: 담임교사와 보조인력<br>구간별 안전조치를 기록으로 남겨요.</p>
    <h3>${L.prep}</h3><div class="pill-list">${prep.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div><p class="tiny muted">어떤 종목을 할지는 설문을 바탕으로 담임 선생님이 따로 알려 드려요.</p>
    <h3 style="margin-top:12px">${L.lunch}</h3><p class="small">${esc(P.lunch.main)}${st.school.region === '송파' ? ' (연중 개방, 주변 음수대 3곳)' : ''}. 비가 오면 ${P.lunch.rain ? `<b>${esc(P.lunch.rain)}</b>` : '실내 공간으로 바꾸고 알림을 보내요'}.</p>
    ${st.school.region === '송파' ? `<h3>${L.park}</h3><ul class="small" style="padding-left:18px;margin:4px 0"><li>야외 화장실 13곳, 음수대 18곳</li><li>옥외 매점 10~18시</li><li>편의점에서 밴드·반창고 판매(처방약 없음)</li><li>공원 전체 금연</li></ul><p class="src">올림픽공원 자주 묻는 질문(15089962)</p>
    <h3>${L.museum}</h3><p class="small">뛰거나 큰 소리 내지 않기, 3명 이하로 함께 다니기. 박물관에는 식사 공간이 없어요.</p>` : ''}
    ${highRiskUsed(P).length ? `<h3>${L.safety}</h3><p class="small">고위험 활동(${highRiskUsed(P).join(', ')})이 있어 여행자보험에 가입하고 사전답사를 해요.</p>` : ''}
    <h3>${L.privacy}</h3><p class="small">학생 설문은 이름 없이 받았고, 기관에는 학년 단위 집계만 전달돼요.</p>
    <button class="s-btn ${st.parent.sub ? 's-maybe' : 's-yes'}" style="width:100%;margin:12px 0" data-act="p-sub">${st.parent.sub ? '✓ 알림 받는 중' : '🔔 ' + L.sub}</button>
    <h3>${L.faq}</h3>${faq.map(f => `<details style="margin:6px 0"><summary class="small">${esc(f.q)}</summary><p class="small muted">${esc(f.a)}</p></details>`).join('')}`;
  return `<div class="split">${phone(inner, '학부모 안내')}
    <div class="explain card"><h2>학부모: 한 페이지 안내</h2><p class="small">교사가 꼽는 부담 2위가 학부모 민원이에요. 민원의 상당수는 정보가 없어서 생깁니다(도시락·좌석·사고 대응). 일정·동선·지도자·준비물·점심 규정을 미리 한 페이지로 공개해요.</p>
    <ul class="small"><li>반을 고르면 그 반 모둠의 시간표가 보여요.</li><li>점심 장소는 잔디 개방 데이터로 자동 결정돼요.</li><li>공원 편의시설·FAQ는 기관 FAQ 데이터 원문이에요.</li><li>다국어: 시제품은 영어 머리말만, 실서비스는 다문화 가정 언어로 확장.</li></ul>
    <div class="pill-list">${real('자주 묻는 질문 15089962')}${real('잔디시설정보 15143220')}${fake('알림 발송은 시연')}</div></div></div>`;
}

/* ───────────── 당일 모드 ───────────── */
const PRE = [['edu', '사전 안전교육 실시(학생)'], ['ins', '보험 가입 확인'], ['bus', '차량 안전점검·음주감지 확인'], ['wx', '기상·대기질 확인 ◆ 예시: 맑음, 미세먼지 보통']];
const ACTS = [['dep', '학교 출발 인원'], ['arr', '도착 인원'], ['hand', '체험 인계 → 기관 지도자'], ['fac', '시설 안전점검 확인(기관)'], ['back', '체험 인수 ← 기관 지도자'], ['lunch', '점심 후 인원'], ['go', '공원 출발 인원'], ['home', '귀교 인원']];
function viewToday() {
  const P = plan();
  if (!st.date || !P.ok) return `<div class="card"><p class="q">교사가 날짜와 코스를 정하면 당일 모드가 열려요</p><button class="btn pri" data-act="go-step" data-s="${st.date ? 5 : 4}">교사 화면으로</button></div>`;
  const cls = st.dayClass, t = st.dayTime, size = st.school.classes[cls - 1] || 0;
  const myG = P.Gs.map((g, gi) => ({ g, gi })).filter(x => x.g.cls === cls);
  const seg = P.tl.find(s => t >= s.s && t < s.e);
  const nextSeg = P.tl.find(s => s.s > t && s.type !== 'move');
  const where = s => !s ? (t < P.tl[0].s ? '버스로 이동 중' : '귀교') : s.type === 'block' ? myG.map(({ g, gi }) => `${g.sub ? g.sub + ' ' : ''}${stIcon(P.assign[gi][s.i])} ${stName(P.assign[gi][s.i])}`).join(' · ') : s.type === 'lunch' ? `🍙 점심 · ${P.lunch.main}` : s.label;
  const done = k => st.log.some(l => l.k === k && l.cls === cls);
  const alerts = [];
  if (st.school.region === '송파' && t >= 11 * 60 + 15) alerts.push(`◆ 예보(예시): 12시 30분부터 비 → 점심 장소를 ${P.lunch.rain ? `‘${P.lunch.rain}’` : '기관이 배정할 실내 공간'}으로 바꿔요.`);
  const nowSportBlock = seg && seg.type === 'block' && myG.some(({ gi }) => P.assign[gi][seg.i] === 'choice');
  if (nowSportBlock) alerts.push('지금 종목 체험 시간 — 인계할 때 인원을 세고, 끝나면 인수해 주세요.');
  const inner = `<div class="today">
    <div class="row between"><select data-bind="dayClass" data-num="1">${st.school.classes.map((_, i) => `<option value="${i + 1}" ${cls === i + 1 ? 'selected' : ''}>${i + 1}반 (${st.school.classes[i]}명)</option>`).join('')}</select><span class="small muted">${korDate(st.date)}</span></div>
    <div class="now" style="margin-top:10px"><div class="k">지금 ${hm(t)}</div><div class="v">${esc(where(seg))}</div>${nextSeg ? `<div class="k" style="margin-top:6px">다음 ${hm(nextSeg.s)} · ${esc(where(nextSeg))}</div>` : ''}</div>
    <input type="range" min="${8 * 60 + 40}" max="${15 * 60 + 30}" step="5" value="${t}" data-bind="dayTime" data-num="1" style="width:100%;margin:10px 0 2px" aria-label="시뮬레이션 시각"><div class="tiny muted" style="text-align:center">시각을 움직여 하루를 따라가 보세요(시연)</div>
    ${alerts.map(a => `<div class="alert" style="margin-top:8px">${esc(a)}</div>`).join('')}
    <h3 style="margin-top:14px">출발 전 점검</h3>${PRE.map(([k, l]) => `<label class="toggle ${st.pre[k] ? 'on' : ''}" style="margin:6px 0;padding:8px 10px"><input type="checkbox" data-act="pre" data-k="${k}" ${st.pre[k] ? 'checked' : ''}><span class="small">${esc(l)}${st.pre[k] ? `<br><span class="tiny muted">${esc(st.pre[k])} 확인</span>` : ''}</span></label>`).join('')}
    <h3 style="margin-top:14px">인원 점검 · 안전조치 기록</h3>
    <div class="act">${ACTS.map(([k, l]) => `<button class="${done(k) ? 'done' : ''}" data-act="log" data-k="${k}">${done(k) ? '✓ ' : ''}${esc(l)}<br><span class="tiny">${done(k) ? st.log.find(x => x.k === k && x.cls === cls).t + ' · ' + size + '명' : size + '명'}</span></button>`).join('')}</div>
    <h3 style="margin-top:14px">연락처</h3><p class="small">국립스포츠박물관 02-410-1503 · 공연장 투어 02-2180-3518 · 긴급 119<br><span class="tiny muted">가까운 응급의료기관은 실서비스에서 국립중앙의료원 데이터로 표시</span></p>
    <button class="btn" style="width:100%;margin-top:8px" data-act="doc" data-k="safety">안전조치 이행 기록 보기</button></div>`;
  return `<div class="split">${phone(inner, '오늘 모드')}
    <div class="explain card"><h2>당일: 버튼 한 번으로 기록</h2><ul class="small"><li>반을 고르면 모둠별 지금 위치와 다음 이동 시각이 보여요.</li><li>인원 점검·인계·인수·시설 점검 확인을 누르면 <b>시각과 인원이 기록</b>돼요. 학교안전법 제10조 제5항의 ‘안전조치의무 이행’을 증빙하는 자료가 됩니다.</li><li>날씨·운영 변경 알림이 오면 점심 장소처럼 바뀐 정보가 바로 반영돼요.</li><li>PWA라 데이터가 끊겨도 열려요. 큰 글씨, 한 손 조작.</li></ul>
    <div class="pill-list">${real('시간표·점심 장소(계획 연동)')}${fake('예보·알림은 예시')}${fake('시각은 시뮬레이션')}</div>
    <div class="hr"></div><h3>기록 ${st.log.length}건</h3>${st.log.slice(-8).reverse().map(l => `<div class="small">${l.t} · ${l.cls}반 · ${esc(l.what)} · ${l.n}명</div>`).join('') || '<p class="small muted">아직 기록이 없어요.</p>'}</div></div>`;
}

/* ───────────── 이어가기 ───────────── */
function viewNext() {
  const P = plan();
  const pool = P.ok ? Object.keys(P.ran) : offered();
  const nx = st.nx, sid = nx.sid;
  let inner;
  if (!sid) {
    inner = `<div style="text-align:center;margin-top:24px"><div style="font-size:60px">🏅</div><div class="s-big">오늘 해 본 종목은?</div></div><div class="s-btns" style="margin-top:20px">${pool.map(id => `<button class="s-btn s-maybe" data-act="nx-sid" data-v="${id}">${S(id).icon} ${esc(S(id).name)}</button>`).join('')}</div>`;
  } else if (nx.like == null) {
    inner = `<div style="text-align:center;margin-top:30px"><div style="font-size:70px">${S(sid).icon}</div><div class="s-big">${esc(S(sid).name)}<br>또 해 보고 싶어?</div></div><div class="s-btns" style="margin-top:20px"><button class="s-btn s-yes" data-act="nx-like" data-v="2">😀 또 하고 싶어요</button><button class="s-btn s-maybe" data-act="nx-like" data-v="1">🙂 그럭저럭</button><button class="s-btn s-no" data-act="nx-like" data-v="0">😐 별로예요</button></div>`;
  } else {
    const s = S(sid), x = stat(sid), v = videoOf(sid) || G.videos.find(y => y.title.includes(s.name.slice(0, 2)));
    const camp = G.stats[`${s.center}|방학특강`];
    const d = descOf(sid);
    inner = `<div style="text-align:center"><div style="font-size:46px">${s.icon}</div><h2 style="margin:0">다음 단계 카드</h2><p class="small muted">${esc(s.name)} · ${nx.like === 2 ? '또 하고 싶은 친구에게' : '관심이 생기면'}</p></div>
      <div class="card flat" style="padding:12px"><b>📍 가까운 공공 강좌</b>${x ? `<p class="small" style="margin:6px 0">${esc(x.center)}에서 지금 <b>${x.n}개</b> 강좌 운영 중</p>${x.samples.filter(c => !/일시중지|폐강/.test(c.name)).slice(0, 3).map(c => `<div class="small" style="padding:5px 0;border-top:1px dashed var(--line-2)">${esc(c.name)}<br><span class="muted">${esc(c.days)} ${esc(c.time)} · 월 ${won(c.fee)}${c.cap ? ` · 정원 ${c.cap}` : ''}</span></div>`).join('')}<div class="src">${esc(x.center)} 강좌정보(${x.dataset}) 2026-11</div>` : '<p class="small muted">강좌 정보 없음</p>'}
      ${d ? `<a class="small" href="${esc(d.url)}" target="_blank" rel="noopener">KSPO&amp;CO 강좌 안내 보기</a>` : ''}</div>
      ${camp && camp.n ? `<div class="card flat" style="padding:12px"><b>🏕️ 방학특강</b><p class="small" style="margin:6px 0">${esc(s.center)} 방학특강 ${camp.n}개(2026-11 기준). 방학 전에 알림을 받아요.</p></div>` : ''}
      <div class="card flat" style="padding:12px"><b>🎟️ 스포츠강좌이용권</b><p class="small" style="margin:6px 0">만 5~18세, 기초생활수급·차상위·한부모 가정 등은 2026년 기준 <b>월 10만 5천 원</b>까지 강좌비를 지원받아요(장애인스포츠강좌이용권 월 11만 원).</p><a class="small" href="https://svoucher.kspo.or.kr" target="_blank" rel="noopener">스포츠강좌이용권 누리집</a></div>
      ${v ? `<div class="card flat" style="padding:12px"><b>▶ 집에서 보는 영상</b><p class="small" style="margin:6px 0"><a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a></p><div class="src">KSPO&amp;CO 온라인 강습 동영상(15119388)</div></div>` : ''}
      <button class="btn" style="width:100%" data-act="nx-reset">다른 종목 보기</button>`;
  }
  const fb = st.fb;
  return `<div class="split">${phone(inner, '이어가기')}
    <div class="explain"><div class="card"><h2>체험 → 지역 생활체육으로</h2><p class="small">한 번 해 본 종목을 가까운 공공 강좌·방학특강·이용권·영상으로 잇는 카드예요(캐나다 WinSport ‘진도 카드’ 방식). 성취기준 <b>[6체02-12]</b> “주변 스포츠 시설 탐색, 지역사회 스포츠 복지 이해”와 바로 연결됩니다.</p>
      <div class="pill-list">${real('강좌정보 4종')}${real('온라인 강습 동영상 15119388')}${real('스포츠강좌이용권 2026 기준')}</div></div>
      <div class="card"><h3>교사 만족도 (기관으로 전달)</h3>${fb ? `<p class="small">✓ 보냈어요 — 준비 시간 ${fb.prep}, 재이용 의향 ${fb.again}/5, 직접 쓴 서류 ${fb.docs}건</p>` : `
        <div class="field"><label>준비에 든 시간</label><select id="fb-prep"><option>10분 이내</option><option>30분 이내</option><option>1시간 이상</option></select></div>
        <div class="field" style="margin-top:8px"><label>다시 이용할 생각(1~5)</label><input id="fb-again" type="range" min="1" max="5" value="5"></div>
        <div class="field" style="margin-top:8px"><label>직접 작성한 서류 수</label><input id="fb-docs" type="number" min="0" value="1" style="width:80px"></div>
        <button class="btn pri" style="margin-top:10px" data-act="fb">기관에 보내기(시연)</button>`}</div></div></div>`;
}

/* ───────────── 기관 대시보드 ───────────── */
function viewAgency() {
  const rows = poolRows(), jd = jointDays(), P = plan();
  const joined = st.date && P.ok;
  const schools = D.demoSchools.length + (joined ? 1 : 0);
  const students = sum(D.demoSchools, s => s.students) + (joined ? totalStudents() : 0);
  const ok = rows.filter(r => r.status !== 'short'), saved = sum(ok, r => r.schools.filter(x => x.n < r.min).length);
  const dates = [...new Set(rows.map(r => r.date))].sort();
  const sids = [...new Set(rows.map(r => r.sid))];
  const maxT = Math.max(1, ...rows.map(r => r.total));
  const cell = (d, sid) => { const r = rows.find(x => x.date === d && x.sid === sid); if (!r) return '<td></td>'; const a = 0.12 + 0.75 * r.total / maxT; return `<td style="background:rgba(29,107,87,${a.toFixed(2)});color:${a > .5 ? '#fff' : 'inherit'}">${r.total}</td>`; };
  const gain = agencyGain(rows), pending = ok.filter(r => !st.approved[r.key]).length;
  const tabs = [['pool', '개설 판정', pending], ['map', '수요 지도'], ['supply', '평일 낮 공급 여력'], ['ops', '운영 입력 · 공동 답사'], ['dq', '데이터 품질', quality().length]];
  const T = {
    pool: () => `<div data-shot="pool"><div class="minset"><label for="min-n"><b>개설 최소 인원</b></label><span class="mgrp"><span class="stepper"><button class="btn sm" data-act="min-n" data-d="-1" aria-label="최소 인원 줄이기">−</button><input id="min-n" type="number" min="2" max="40" data-bind="minN" data-num="1" value="${minN()}"><button class="btn sm" data-act="min-n" data-d="1" aria-label="최소 인원 늘리기">+</button></span><span class="small">명 이상이면 개설</span></span>${minN() !== MIN_DEFAULT ? `<button class="btn sm ghost" data-act="min-n" data-d="0">시연값 ${MIN_DEFAULT}명으로</button>` : ''}<span class="small muted">기관이 종목별로 정합니다. 시연에서는 전 종목에 같은 값을 넣어 바로 다시 판정해 볼 수 있어요.</span></div>
    <div class="row between" style="margin-top:8px"><p class="small muted" style="margin:0;flex:1;min-width:260px">회당 정원이 최소 인원보다 작은 종목은 정원의 75%. 판정일은 체험일 30일 전(학운위 심의·계약 전). 같은 운영일에 신청한 학교끼리는 반을 섞지 않고 회차를 나눠 쓰며, 수요는 함께 셉니다. 미달이면 ① 같은 날 다른 종목 ② 다른 운영일 ③ 위약금 없는 취소를 안내합니다. 참고: 호주 Sporting Schools는 지원 회기당 최소 10명.</p>${fake('가상 학교 7곳 + 시연초')}</div>
    <div class="tbl-wrap" style="margin-top:10px"><table><thead><tr><th>체험일</th><th>종목</th><th>참여 학교</th><th class="r">인원 / 하루 정원</th><th>판정일</th><th>상태</th><th>개설</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td class="num">${korDate(r.date)}</td><td>${S(r.sid).icon} ${esc(S(r.sid).name)}<div class="tiny muted">${esc(S(r.sid).region)}</div></td><td class="small">${r.schools.map(x => `${esc(x.name)} ${x.n}${x.n < r.min && r.status !== 'short' ? '<span class="badge b-amber" style="margin-left:3px">함께 열기</span>' : ''}`).join('<br>')}</td><td class="r num"><b>${r.total}</b> / ${r.dayCap}<div class="tiny muted">최소 ${r.min} · ${r.sessions}회차${r.status !== 'short' && unitPrice(r.sid) ? ` · 회당 약 ${man(Math.min(r.total, r.dayCap) * unitPrice(r.sid) / r.sessions)}만 원` : ''}</div>${r.status === 'over' ? `<div class="tiny" style="color:var(--amber)">${r.total - r.dayCap}명 초과 → 회차 추가 협의 또는 다른 운영일 안내</div>` : ''}${r.status !== 'short' && gain.sessions && unitPrice(r.sid) && Math.min(r.total, r.dayCap) * unitPrice(r.sid) / r.sessions < gain.revenue / gain.sessions / 2 ? '<div class="tiny" style="color:var(--amber)">회당 수입이 시즌 평균의 절반 미만 → 회차 합치기·학교 단체 단가 검토</div>' : ''}</td><td class="num small">${korDate(r.judge)}</td>
      <td>${r.status === 'ok' ? '<span class="badge b-green">성립</span>' : r.status === 'over' ? '<span class="badge b-amber">정원 초과</span>' : '<span class="badge b-red">미달</span>'}</td>
      <td>${r.status !== 'short' ? `<button class="btn sm ${st.approved[r.key] ? '' : 'pri'}" data-act="approve" data-k="${esc(r.key)}">${st.approved[r.key] ? '✓ 확정' : '개설 확정'}</button>` : '<span class="tiny muted">대안 안내</span>'}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="small" style="margin-top:10px">✓ 성립한 ${ok.length}건 중 <b>${ok.filter(r => Math.max(...r.schools.map(x => x.n)) >= r.min).length}건은 학교 한 곳의 수요만으로</b> 기준을 넘었어요. 여러 학교가 같은 날을 고르지 않아도 굴러가고, ‘함께 열기’는 작은 수요를 끼워 넣는 보조 규칙입니다.</p>
    <p class="small muted" style="margin-top:4px">회당 수입은 회원 월 수강료를 1회로 나눈 값(1회 환산가)으로 셈해 낮게 잡힌 쪽입니다. 실서비스에서는 기관이 정한 학교 단체 단가로 셈합니다. 평균의 절반에 못 미치는 회차는 따로 표시해 회차 합치기나 단가 조정을 먼저 검토하게 합니다.</p>
    <div class="callout" style="margin-top:12px"><b>도입은 1단계부터:</b> 첫해에는 지금 있는 무료 상품(박물관·체력 측정·공연장 투어·공원)으로 운영하면서 이 수요 데이터만 쌓습니다. 수요가 확인된 종목·날짜부터 2단계 ‘1회 체험반’을 엽니다. 반을 먼저 만들고 학생을 모으는 방식이 아니어서 강사 배정 뒤 취소 손실이 없습니다.</div></div>`,
    map: () => `<div class="tbl-wrap"><table class="heat"><thead><tr><th>종목</th>${dates.map(d => `<th style="text-align:center">${korDate(d).replace(/\(.\)/, '')}</th>`).join('')}</tr></thead><tbody>${sids.map(sid => `<tr><td style="text-align:left">${S(sid).icon} ${esc(S(sid).name)} <span class="tiny muted">${esc(S(sid).region)}</span></td>${dates.map(d => cell(d, sid)).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="tiny muted">시연초는 ‘하루 코스’에서 실제 배정된 인원, 가상 학교는 ‘해 보고 싶어요’ 인원. 어떤 종목을 어느 달에 열지 정하는 근거가 됩니다.</p>`,
    supply: () => `<div data-shot="supply"><p class="small muted" style="margin-top:0">2026-11 운영 강좌 중 평일 9~15시에 편성된 비중. 낮을수록 학교 시간대에 새 반을 열 여지가 있다는 정황이에요(실제 가동률은 기관 확인 필요).</p>
      ${(() => { const C = Object.values(G.centers); if (C[0].group_weekday_day_pct == null) return ''; const g = C.map(c => c.group_weekday_day_pct); return `<p class="small" style="margin:0 0 6px">검증: 정원 1명인 1:1 강습·학교 단위 계약 ${fmt(sum(C, c => c.one_to_one))}개를 빼고 단체 강좌만 세어도 <b>${Math.min(...g)}~${Math.max(...g)}%</b>로 같은 범위예요.</p>`; })()}
      ${Object.entries(G.centers).map(([c, v]) => `<div style="margin:9px 0"><div class="row between small"><span>${esc(c)}</span><span class="num"><b>${v.weekday_day_pct}%</b> · ${v.weekday_day}/${v.courses}개</span></div><div class="meter"><i style="width:${v.weekday_day_pct}%"></i></div></div>`).join('')}
      <p class="src">강좌정보 15101610·15110953·15114776·15118652 (2026-11)</p>
      <div class="flag lv-ok"><span class="ico">✓</span><div>선례: 분당스포츠센터는 학교단체 생존수영 강좌 ${G.stats['분당스포츠센터|생존수영'].school_group}건을 이미 학교 단위 계약(건당 ${fmt(G.stats['분당스포츠센터|생존수영'].fee_min / 10000)}만~${fmt(G.stats['분당스포츠센터|생존수영'].fee_max / 10000)}만 원)으로 운영 중이고, 올림픽공원스포츠센터는 2026-11 무료 원데이클래스(농구·요가 각 20명)를 열었어요.<div class="src">분당스포츠센터 강좌정보(15118652) · KSPO&amp;CO 공지</div></div></div></div>`,
    ops: () => `<div class="grid g2"><div><h3>공동 사전답사의 날</h3><p class="small muted">고위험 활동이 있는 학교의 인솔교사를 한 번에 모아 기관이 답사를 진행해요. 첫 체험일 3주 전 수요일 15:30.</p>
      ${jd.map(j => `<div class="flag lv-info"><span class="ico">i</span><div><b>${korFull(j.date)} 15:30</b> · ${j.month.replace('-', '년 ')}월 체험 학교 ${j.schools.length}곳<div class="small">${[...new Set(j.items.map(x => x.what))].map(esc).join(', ')} · ${j.schools.map(esc).join(', ')}</div></div></div>`).join('') || '<p class="small muted">고위험 활동 신청 없음</p>'}</div>
    <div><h3>운영 입력</h3>
      <div class="field"><label>비 올 때 점심 공간(송파)</label><select data-bind="rainAlt"><option value="">미배정</option>${['올림픽공원스포츠센터 다목적 공간 ◆ 예시', '올림픽수영장 1층 휴게 공간 ◆ 예시'].map(x => `<option ${st.rainAlt === x ? 'selected' : ''}>${x}</option>`).join('')}</select><span class="tiny muted">배정하면 교사 시간표·학부모 안내·당일 알림에 바로 반영돼요.</span></div>
      <div class="hr"></div><h3>교사 만족도</h3>${st.fb ? `<p class="small">준비 시간 ${esc(st.fb.prep)} · 재이용 의향 ${st.fb.again}/5 · 직접 쓴 서류 ${st.fb.docs}건</p>` : '<p class="small muted">아직 없음(체험 후 화면에서 전송)</p>'}</div></div>`,
    dq: () => `<p class="small muted" style="margin-top:0">시제품을 만들며 실제로 찾은 문제입니다. 공공데이터 품질을 높이기 위한 제안입니다.</p><div class="grid g2">${quality().map(q => `<div class="flag lv-warn"><span class="ico">!</span><div><b>${esc(q.title)}</b><div class="small">${esc(q.detail)}</div><div class="small" style="color:var(--green-d)">→ ${esc(q.ask)}</div></div></div>`).join('')}</div>`
  };
  return `<h1>기관 대시보드</h1><p class="lead">KSPO&amp;CO 담당자와 교육지원청 전담인력이 함께 보는 화면(제안). 학생 수요를 먼저 모아 기준을 넘는 종목만 평일 낮 ‘1회 체험반’으로 열고, 체험 구간의 운영·안전관리를 맡습니다.</p>
  <div data-shot="agfig"><div class="card gain" data-shot="gain"><div class="row between"><h2 style="margin:0">이번 시즌 기관이 얻는 것</h2><span class="row" style="gap:6px">${fake('시연 수요 기준 추정')}<span class="small muted">체험반 운영일 ${OPDAYS.join('·')} 공개 기준</span></span></div>
    <div class="grid g4" style="margin-top:12px">
      <div class="kpi"><span class="v">${gain.sessions}회차</span><span class="l">평일 낮에 새로 여는 체험반(성립 ${ok.length}/${rows.length}건)</span></div>
      <div class="kpi"><span class="v">${fmt(gain.revenue / 10000)}만 원</span><span class="l">예상 수입(1회 환산가 × 인원, 참고값) · 회차당 평균 약 ${gain.sessions ? man(gain.revenue / gain.sessions) : 0}만 원</span></div>
      <div class="kpi"><span class="v">${fmt(gain.seats)}명</span><span class="l">체험반에서 만나는 학생 → 강좌·이용권 안내 대상</span></div>
      <div class="kpi"><span class="v">${schools}곳 · ${fmt(students)}명</span><span class="l">참가 신청 학교·학생 수요 → 다음 학기 개설 근거</span></div>
    </div></div>
  <div class="card"><div class="subtabs" role="tablist">${tabs.map(([k, l, c]) => `<button role="tab" data-act="agtab" data-k="${k}" aria-selected="${st.ag === k}">${l}${c ? `<span class="cnt">${c}</span>` : ''}</button>`).join('')}</div>${(T[st.ag] || T.pool)()}</div></div>`;
}
function agencyGain(rows) {
  const ok = rows.filter(r => r.status !== 'short');
  return {
    sessions: sum(ok, r => r.sessions),
    seats: sum(ok, r => Math.min(r.total, r.dayCap)),
    revenue: sum(ok, r => Math.min(r.total, r.dayCap) * unitPrice(r.sid))
  };
}

/* ───────────── 데이터 ───────────── */
const API_NAME = { perf: '올림픽공원 공연정보', rental: '대관정보', notice: '공지사항', traffic: '입출차·공연 연계', holiday: '특일정보' };
const apiNames = () => Object.keys(API_NAME).filter(apiHas).map(k => API_NAME[k]);
function apiCard() {
  if (!apiNames().length) return '';
  const up = [...(API.perf || []), ...(API.rental || [])].filter(e => e.d2 >= D.today).sort((a, b) => a.d1 < b.d1 ? -1 : 1).slice(0, 8);
  const T = API.traffic, mx = T && T.dow ? Math.max(...T.dow) : 1, P = API.perfSum, R = API.rentalSum, N = API.noticeSum;
  return `<div class="card" style="margin-top:14px"><h2>공공 API로 받은 정보</h2><p class="small muted">tools/fetch_api.py가 문화공공데이터광장·공공데이터포털 API를 불러 data_api.js로 저장합니다(수집 ${esc(Object.values(API.fetchedAt)[0] || '')}). 인증키는 저장소에 넣지 않습니다.</p>
    <div class="grid g2">${T && T.dow ? `<div><h3>${esc(T.from.slice(0, 4))}년 올림픽공원 공연이 열린 날 · 요일별</h3><div class="dowbars">${KDOW.split('').map((d, i) => `<div class="${i === 1 || i === 3 ? 'op' : ''}"><b>${T.dow[i]}</b><span class="bar" style="height:${Math.round(64 * T.dow[i] / mx) + 2}px"></span><span>${d}</span></div>`).join('')}</div>
      <p class="small">공연 ${T.perfDays}일 중 <b>화·목은 ${T.dow[1] + T.dow[3]}일</b>, 공연 시간의 ${T.after16}%가 16시 이후예요. 체험반 운영일을 화·목 낮으로 둔 근거입니다.</p><p class="src">${esc(apiSrc('traffic'))} · 시간대별 ${fmt(T.records)}건</p></div>` : ''}
    ${apiHas('holiday') ? `<div><h3>공휴일(특일정보)</h3><p class="small">${Object.entries(API.holiday).filter(([d]) => d >= D.today).slice(0, 8).map(([d, n]) => `${esc(d.slice(2).replace(/-/g, '.'))} ${esc(n)}`).join(' · ')} …</p><p class="src">${esc(apiSrc('holiday'))} · ${Object.keys(API.holiday).length}일</p></div>` : ''}
    ${up.length ? `<div><h3>다가오는 공원 일정</h3><ul class="small">${up.map(e => `<li>${esc(e.d1.slice(5).replace('-', '/'))}${e.d2 !== e.d1 ? '~' + esc(e.d2.slice(5).replace('-', '/')) : ''} · ${esc(e.kind)} · ${esc(e.title)}${e.place ? ` <span class="muted">(${esc(e.place)})</span>` : ''}</li>`).join('')}</ul></div>` : ''}
    ${P || R || N ? `<div><h3>공연·대관·공지 API — 날짜 확인에 쓸 수 있나</h3><ul class="small">
      ${P ? `<li><b>공연정보</b> ${fmt(P.n)}건 중 공연 날짜가 있는 건 ${fmt(P.dated)}건, 마지막 날짜 ${esc(P.to)} → 앞으로의 공연은 날짜로 판단할 수 없음</li>` : ''}
      ${R ? `<li><b>대관정보</b> ${fmt(R.n)}건(${esc(R.reg[0] || '')} 갱신) · 기간 칸이 ${fmt(R.emptyPeriod)}건 모두 비어 있음 → 행사명·장소만</li>` : ''}
      ${N ? `<li><b>공지사항</b> ${fmt(N.n)}건 · 통제·휴관·공사 ${fmt(N.ctl)}건 · 기간·장소 칸 비어 있음, 등록일이 ${fmt(N.regDays)}개 날짜에 몰림(일괄 적재)</li>` : ''}</ul>
      <p class="small">그래서 날짜 화면의 공연·대관은 ◆ 예시값으로 두고, 실측 결과를 기관 화면 ‘데이터 품질’에 개방 제안으로 넣었어요.</p></div>` : ''}</div></div>`;
}
function quality() {
  const P = API.perfSum, R = API.rentalSum, N = API.noticeSum, T = API.traffic, at = d => `API 실측 ${d || ''}`;
  return [...D.quality,
    ...(P ? [{ title: '공연정보 API(3037877): 공연 날짜 칸 없음', detail: `${fmt(P.n)}건 중 공연 날짜를 읽을 수 있는 건 ${fmt(P.dated)}건(기간 칸 ${fmt(P.tcDates)} · 본문 ${fmt(P.descDates)})이고 마지막이 ${P.to}. 기간 칸에는 대부분 ‘20:00’ 같은 시각만 있고, 본문 HTML의 이미지 파일명(업로드 시각)이 날짜처럼 보여 잘못 읽히기 쉬움. ${at(API.fetchedAt.perf)}`, ask: '공연 시작·종료일과 시작 시각을 별도 칸으로, 앞으로의 공연까지 갱신' }] : []),
    ...(R ? [{ title: '대관정보 API(15015212): 기간 칸이 모두 비어 있음', detail: `${fmt(R.n)}건이 ${R.reg[0] || ''}에 갱신됐지만 기간·설명 칸이 비어 있어 행사명·장소만 알 수 있음. ${at(API.fetchedAt.rental)}`, ask: '대관 시작·종료일과 설치·철거일 칸 추가' }] : []),
    ...(N ? [{ title: '공지사항 API(15100882): 게시일·적용 기간 없음', detail: `${fmt(N.n)}건의 등록일이 ${fmt(N.regDays)}개 날짜에 몰려 있어(일괄 적재일) 실제 게시일과 다르고, 기간·장소 칸이 모두 비어 있음. 통제·휴관·공사 공지 ${fmt(N.ctl)}건 중 날짜를 읽을 수 있는 건 ${fmt(N.ctlDated)}건. ${at(API.fetchedAt.notice)}`, ask: '게시일·적용 기간·시설·변경 유형 칸 정형화' }] : []),
    ...(T ? [{ title: '입출차 연계 API(15164822): 차량·날씨 항목이 응답에 없음', detail: `소개에는 차량 입출차·기상 정보가 함께 있다고 되어 있으나 응답 ${fmt(T.records)}건에는 시간대별 공연명·관람객 수만 있음(공연 기록은 운영일 근거로 활용). ${at(API.fetchedAt.traffic)}`, ask: '시간대별 입차·출차 대수와 기상 항목 제공' }] : [])];
}
function viewData() {
  return `<h1>이 시제품이 쓰는 데이터</h1><p class="lead">공공데이터포털 파일데이터를 <code>tools/build_data.py</code>로 변환했어요(기준월 ${esc(G.month)}, 내려받은 날 ${esc(G.asof)}). 세 엔진(종목 카탈로그·날짜 확인·하루 코스)이 모두 기관 데이터로 돌아갑니다.</p>
  <div class="tbl-wrap"><table><thead><tr><th>번호</th><th>데이터</th><th>시제품에서의 쓰임</th><th>상태</th></tr></thead><tbody>${D.datasets.map(d => `<tr><td class="num">${esc(d.no)}</td><td>${esc(d.name)}</td><td class="small">${esc(d.api && apiHas(d.api) ? d.useApi : d.use)}</td><td>${d.api && apiHas(d.api) ? `<span class="badge ${d.apiDq ? 'b-amber' : 'b-green'}">${d.apiDq ? 'API 수집 · 품질 점검' : 'API 연동'}</span><div class="tiny muted">${fmt(API.counts[d.api] || 0)}건 · ${esc(API.fetchedAt[d.api])}</div>` : d.real ? '<span class="badge b-green">실데이터 반영</span>' : '<span class="badge b-amber">◆ 예시 · 실서비스 연동</span>'}</td></tr>`).join('')}</tbody></table></div>${apiCard()}
  <div class="grid g2" style="margin-top:14px">
    <div class="card"><h2>종목 카드 원자료</h2><div class="tbl-wrap"><table><thead><tr><th>센터 | 종목</th><th class="r">강좌</th><th class="r">평일 낮</th><th class="r">정원 중앙값</th><th class="r">1회 환산</th></tr></thead><tbody>${Object.entries(G.stats).filter(([, v]) => v.n).map(([k, v]) => `<tr><td class="small">${esc(k.replace('|', ' | '))}</td><td class="r num">${v.n}</td><td class="r num">${v.weekday_day}</td><td class="r num">${v.cap_median}</td><td class="r num">${v.school_group && v.cap_median <= 1 ? `<span class="tiny">학교 단위 계약<br>${fmt(v.fee_min / 10000)}만~${fmt(v.fee_max / 10000)}만 원</span>` : v.per_median ? fmt(v.per_median) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <p class="tiny muted">1회 환산 = 월 수강료 ÷ (주당 횟수 × 4.3). 학교 단체 단가가 아니라 비교용 참고값이고, 회원 월 수강료를 1회로 나눈 값이라 1회 체험반 단가로는 낮게 잡힌 쪽입니다. 학교단체 생존수영은 학교마다 한 건으로 계약해 1인 1회로 나눌 수 없어 계약액 범위만 적었어요.</p></div>
    <div class="card"><h2>직접 확인한 사실(누리집·법령)</h2><ul class="small">
      <li>국립스포츠박물관: 무료, 09:30~17:30, 월요일 휴관. 단체관람 180일 전·단체해설 90일 전 예약, 해설 30명 내외·1회 최대 3팀, 역사관 50분.</li>
      <li>KSPO DOME 공연장 투어: 초등 이상, 회당 10~20명, 무료, 60분, 메일 신청.</li>
      <li>분당 스케이트장 대관: 학교 신청 가능, 최대 50명, 시간당 14만~17만 원.</li>
      <li>일산 대체육관 6만 원/시간(70명), 수영 레인 10만 원/레인/시간(15명), 스쿼시 3만 원/면/시간.</li>
      <li>대형버스 주차: 10분당 1,200원(공원·센터) vs 2,500원(박물관 안내), 일 최대 24,000원.</li>
      <li>학교안전법 제10조 제5항(2025-12-02 개정): 보조인력 포함, 안전조치의무를 다하면 민·형사 책임 없음.</li>
      <li>2022 개정 체육과 성취기준 코드: NCIC 원문.</li>
      <li>2027 공휴일: 5/5 어린이날, 5/13 부처님오신날.</li></ul>
      <p class="src">상세: 현장체험학습_현황조사_v4.md</p></div>
  </div>`;
}

/* ───────────── 문서(초안) ───────────── */
function docShell(title, body) {
  return `<div class="doc"><h1>${esc(title)}</h1><div class="meta">${esc(st.school.name)} · ${st.school.grade}학년 · 작성 ${korFull(D.today)}</div>${body}<p class="note" style="margin-top:24px">이 문서는 ‘하루국대’ 시제품이 만든 초안입니다. 학교·교육청 지침과 양식에 맞게 고쳐 쓰세요. ◆ 표시는 시연용 예시값입니다.</p></div>`;
}
const tbl = (head, rows) => `<table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
function docPlan() {
  const P = plan(), k = stdKey(), bs = blockSegs(P);
  const used = [...P.sl.filter(x => x !== 'choice'), ...Object.keys(P.ran)];
  const stds = [...new Set(used.flatMap(id => (S(id).std && S(id).std[k]) || []))];
  const N = totalStudents(), c = P.cost;
  const sched = tbl(['모둠', ...bs.map((b, i) => `${i + 1}교시 ${hm(b.s)}–${hm(b.e)}`)], P.Gs.map((g, gi) => [`${g.label}(${g.size}명)`, ...P.assign[gi].map((sid, t) => {
    let x = esc(stName(sid));
    if (sid === 'choice' && P.choice[t]) x += '<br><small>' + P.choice[t].sub.map(id => (P.choice[t].per[id].by[g.label] ? `${esc(S(id).name)} ${P.choice[t].per[id].by[g.label]}명` : '')).filter(Boolean).join(', ') + '</small>';
    return x;
  })]));
  const body = `
  <h2>1. 개요</h2>${tbl(['항목', '내용'], [
    ['일시', `${korFull(st.date)} ${hm(P.tl[0].s)}~${hm(P.tl[P.tl.length - 1].s)}`],
    ['장소', esc(D.regions[st.school.region].label) + ' — ' + esc([...new Set(used.map(id => S(id).place))].join(', '))],
    ['대상', `${st.school.grade}학년 ${st.school.classes.length}학급 ${N}명 (휠체어 ${st.school.wheel}명, 식품 알레르기 ${st.school.allergy}명)`],
    ['인솔', `교사 ${st.school.classes.length}명, 보조인력 ${st.school.split ? st.school.classes.length : 0}명 (모둠 ${P.Gs.length}개)`],
    ['운영 방식', '공공 체육시설이 직접 운영하는 현장체험학습 꾸러미 — 체험 구간은 기관 전문 지도자, 이동·식사·대기는 인솔교사'],
    ['학생 의견수렴', `무기명 종목 선호 설문 ${st.responses.length}명 응답(학급 코드, 개인정보 미수집)`],
    ['학교운영위원회 심의', '____년 __월 __일 — 일정·장소·경비·안전·보험·답사 여부·계약 방법(서면 심의 가능)']
  ])}
  <h2>2. 목적과 교육과정 연계</h2><p>평소 접하기 어려운 종목을 전문 지도자에게 체험하고, 주변 공공 스포츠 시설과 지역사회 스포츠 복지를 이해한다.</p>
  ${tbl(['성취기준', '내용'], stds.map(x => [esc(x), esc(D.std[x] || '')]))}<p class="note">종목을 스포츠 유형에 배정한 부분은 예시이며 교사가 수정할 수 있습니다.</p>
  <h2>3. 일정</h2>${tbl(['시각', '활동'], P.tl.filter(s => s.type !== 'move').map(s => [`${hm(s.s)}`, s.type === 'block' ? `${s.i + 1}교시 — 모둠별 순환(아래 표)` : s.type === 'lunch' ? `점심 — ${esc(P.lunch.main)} (우천 시 ${esc(P.lunch.rain || '기관 배정 실내 공간')})` : esc(s.label)]))}
  ${sched}
  <h2>4. 안전관리 역할</h2>${tbl(['구간', '안전관리 담당', '함께하는 사람', '남길 기록'], respRows(P).map(r => r.map(esc)))}
  <p class="note">체험 구간의 프로그램 운영·안전관리는 기관(꾸러미)이 맡고, 그 범위는 기관과의 운영 협약에 적습니다. 안전사고관리 지침에 따른 안전조치 이행을 구간별로 기록합니다.</p>
  <h2>5. 안전 계획</h2><ul>
    <li>사전 안전교육, 보험 가입, 차량 안전점검·음주감지, 기상·대기질 확인을 출발 전에 기록한다.</li>
    <li>도착·체험 인계·인수·점심 후·출발·귀교 시 인원을 점검하고 시각을 기록한다(당일 모드).</li>
    ${highRiskUsed(P).length ? `<li><b>고위험 활동(${esc(highRiskUsed(P).join(', '))})</b>: 여행자보험 가입, 사전답사 실시${st.joint ? ' — 공동 사전답사의 날 참여 신청' : ''}.</li>` : ''}
    ${st.school.region === '송파' ? '<li>공원 편의: 야외 화장실 13개소, 음수대 18개소(피크닉장 주변 3개소), 옥외 매점 10~18시, 편의점 밴드류 판매(자주 묻는 질문 15089962).</li><li>박물관: 뛰거나 큰 소리 내지 않기, 3명 이하 조별 이동 지도.</li>' : ''}
    <li>배려 학생: 휠체어 ${st.school.wheel}명 — 기관에 무장애 동선·대체 활동 요청, 알레르기 ${st.school.allergy}명 — 점심 전 확인.</li>
    <li>가까운 응급의료기관: (실서비스에서 국립중앙의료원 데이터로 표시)</li></ul>
  <h2>6. 경비(추정)</h2>${tbl(['항목', '수량', '금액', '비고'], c.items.map(x => [esc(x.name), esc(x.qty), x.amount ? won(x.amount) : '무료', esc(x.note)]).concat([['<b>합계</b>', `학생 ${c.N}명`, `<b>${won(c.total)}</b>`, `1인 ${won(c.per)} · 버스 임차료 별도`]]))}
  <p>계약: 추정가 2천만 원 이하 — 1인 견적 수의계약 가능(학교 회계 규정 확인).</p>
  <h2>7. 학부모 안내</h2><p>가정통신문과 학부모 안내 페이지(회원가입 없음)로 일정·동선·지도자·준비물·점심·FAQ를 안내하고, 당일 도착·출발 알림을 보낸다.</p>
  <h2>8. 근거 데이터</h2><ul>${D.datasets.filter(d => d.real).map(d => `<li>${esc(d.name)}(${esc(d.no)})</li>`).join('')}<li>국립스포츠박물관·KSPO&amp;CO 누리집 안내(2026-11-29 확인)</li></ul>`;
  return docShell('현장체험학습 운영계획서(초안)', body);
}
function docLetter() {
  const P = plan(), ran = Object.keys(P.ran);
  const prep = [...new Set(['도시락', '물', '모자', ...ran.map(id => S(id).prep).join(', ').split(', ').filter(x => x && x !== '없음')])];
  return docShell('가정통신문 — 현장체험학습 안내', `
  <p>학부모님 안녕하십니까. ${st.school.grade}학년은 아래와 같이 공공 체육시설에서 현장체험학습을 진행합니다. 학생들이 무기명 설문으로 고른 종목을 기관 전문 지도자에게 체험합니다.</p>
  ${tbl(['항목', '내용'], [['일시', `${korFull(st.date)} ${hm(P.tl[0].s)}~${hm(P.tl[P.tl.length - 1].s)}`], ['장소', esc(D.regions[st.school.region].label)], ['활동', esc([...P.sl.filter(x => x !== 'choice').map(stName), ...ran.map(id => S(id).name)].join(', '))], ['지도', '체험 구간: 기관 전문 지도자 / 이동·점심: 담임교사와 보조인력'], ['점심', `${esc(P.lunch.main)} (우천 시 ${esc(P.lunch.rain || '실내 공간 — 당일 알림')})`], ['준비물', esc(prep.join(', '))], ['비용', '학교 예산(학부모 부담 없음) ◆ 예시']])}
  ${highRiskUsed(P).length ? `<p>고위험 활동(${esc(highRiskUsed(P).join(', '))})이 포함되어 여행자보험에 가입하고 사전답사를 실시합니다.</p>` : ''}
  <p>자세한 일정과 자주 묻는 질문은 학부모 안내 페이지(링크·QR)에서 회원가입 없이 보실 수 있고, 당일 도착·출발 알림도 받으실 수 있습니다.</p>
  <p style="margin-top:20px">참가 동의서 회신(학교 앱) · 담임 ____________ (인)</p>`);
}
function docSurvey() {
  const P = plan(), hi = highRiskUsed(P), jd = jointDays().find(j => j.month === st.date.slice(0, 7));
  const used = [...P.sl.filter(x => x !== 'choice'), ...Object.keys(P.ran)];
  return docShell('사전답사 결과보고서(초안)', `
  ${tbl(['항목', '내용'], [['답사 일시', jd && st.joint ? `${korFull(jd.date)} 15:30 (공동 사전답사의 날, 기관 진행)` : '____년 __월 __일'], ['답사자', '인솔교사 ____, 보조인력 ____'], ['체험 예정일', korFull(st.date)], ['고위험 활동', hi.length ? esc(hi.join(', ')) + ' — 답사 생략 불가' : '없음']])}
  <h2>장소별 확인</h2>${tbl(['장소', '확인 항목', '결과'], used.map(id => [esc(S(id).place), esc(['동선·대기 공간', '화장실·음수대 거리', S(id).risk === 'high' ? '안전요원·구명장비·장비 사이즈' : '장비·보호구', '비상 연락·대피로'].join(' / ')), '□ 적합 □ 보완']))}
  <h2>점심·우천 대체</h2><p>${esc(P.lunch.main)} — □ 적합 □ 보완 / 우천 시: ${esc(P.lunch.rain || '기관 배정 필요')}</p>
  <h2>종합 의견</h2><p style="min-height:60px">&nbsp;</p>`);
}
function docSafety() {
  const rows = [
    ...PRE.map(([k, l]) => [esc(l), st.pre[k] ? esc(st.pre[k]) : '—', '전체', st.pre[k] ? '확인' : '미확인']),
    ...st.log.map(l => [esc(l.what), l.t, `${l.cls}반 ${l.n}명`, '기록'])
  ];
  return docShell('안전조치 이행 기록', `<p>체험일 ${st.date ? korFull(st.date) : '—'} · 학교안전법 제10조 제5항에 따른 안전조치의무 이행 기록(시각은 시연용 시뮬레이션).</p>
  ${tbl(['항목', '시각', '대상', '상태'], rows.length ? rows : [['기록 없음', '', '', '']])}`);
}
function docSettle() {
  const P = plan(), c = P.cost, N = totalStudents();
  const dep = st.log.filter(l => l.k === 'dep'), depN = sum(dep, l => l.n);
  return docShell('현장체험학습 경비 정산서(초안)', `
  ${tbl(['항목', '내용'], [
    ['체험일', korFull(st.date)],
    ['계획 인원', `${st.school.grade}학년 ${st.school.classes.length}학급 ${N}명`],
    ['실제 참가 인원', dep.length ? `${depN}명 (당일 출발 인원 기록 ${dep.length}개 학급 기준) + 나머지 학급 ____명` : '____명 (당일 모드 ‘학교 출발 인원’ 기록에서 자동 입력)'],
    ['정산 기한', `${korFull(addDays(st.date, 10))}까지(체험 후 10일 이내)`],
    ['결과 공개', `${korFull(addDays(st.date, 20))}까지(정산 후 10일 이내, 학교 누리집)`]
  ])}
  <h2>경비 내역</h2>${tbl(['항목', '계획 수량', '계획 금액', '실제 집행', '차액'], c.items.map(x => [esc(x.name), esc(x.qty), x.amount ? won(x.amount) : '무료', '', '']).concat([['<b>합계</b>', `학생 ${c.N}명`, `<b>${won(c.total)}</b>`, '', '']]))}
  <p class="note">1회 체험반은 실제 참가 인원 × 기관 확정 단가로 다시 계산합니다(계획 금액은 회원 강좌 수강료를 1회로 환산한 참고가). 버스 임차료는 별도 계약으로 정산합니다.</p>
  <h2>학부모 부담금이 있는 경우</h2><p>1인 정산액 = 실제 집행액 ÷ 실제 참가 인원. 미리 받은 금액과의 차액은 반환합니다. (이 예시는 학교 예산으로 운영 ◆)</p>
  <h2>만족도</h2>${tbl(['대상', '결과'], [['교사', st.fb ? `준비 시간 ${esc(st.fb.prep)} · 재이용 의향 ${st.fb.again}/5 · 직접 쓴 서류 ${st.fb.docs}건` : '‘체험 후’ 화면에서 응답'], ['학생', '‘체험 후’ 화면의 ‘또 하고 싶어요’ 응답(무기명)']])}
  <p class="note">근거: 충남교육청 현장체험학습 운영 길라잡이, 경기도교육청 학교안전 업무매뉴얼 — 10일 이내 정산, 정산 후 10일 이내 공개</p>`);
}
const DOCS = { plan: ['현장체험학습_운영계획서_초안', docPlan], letter: ['가정통신문', docLetter], survey: ['사전답사_결과보고서_초안', docSurvey], safety: ['안전조치_이행기록', docSafety], settle: ['경비_정산서_초안', docSettle] };
const docReady = () => !!st.date && plan().ok;
function openDoc(k) {
  const [name, f0] = DOCS[k];
  const fn = () => (docReady() || k === 'safety' ? f0() : docShell(name.replace(/_/g, ' '), '<p>교사 화면에서 날짜와 하루 코스를 먼저 정해 주세요.</p>'));
  document.getElementById('modal-root').innerHTML = `<div class="modal" data-act="close-bg"><div class="sheet"><div class="sheet-head"><b>${esc(name.replace(/_/g, ' '))}</b><div class="row"><button class="btn sm" data-act="dl" data-k="${k}">Word(.doc)</button><button class="btn sm" data-act="print">인쇄 · PDF</button><button class="btn sm pri" data-act="close">닫기</button></div></div>${fn()}</div></div>`;
}
function download(k) {
  const [name, f0] = DOCS[k];
  if (!docReady() && k !== 'safety') { toast('날짜와 하루 코스를 먼저 정해 주세요'); return; }
  const fn = f0;
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(name)}</title><style>body{font-family:'맑은 고딕',sans-serif;font-size:10.5pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 6px;font-size:10pt}th{background:#eee}h1{text-align:center;font-size:16pt}h2{font-size:12pt;margin-top:14pt}.meta,.note{color:#555;font-size:9pt}</style></head><body>${fn()}</body></html>`;
  const blob = new Blob(['﻿' + html], { type: 'application/msword' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `${name}_${st.date || ''}.doc`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Word 파일로 내려받았어요');
}

/* ───────────── 렌더 · 이벤트 ───────────── */
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2200); }
function render() {
  renderNav();
  const v = { home: viewHome, teacher: viewTeacher, student: viewStudent, parent: viewParent, today: viewToday, next: viewNext, agency: viewAgency, data: viewData }[st.view] || viewHome;
  app.innerHTML = v();
  renderTour();
  tourFocus();
  save();
}
const NEEDS_DEMO = ['parent', 'today', 'next'];
function setPath(path, val) {
  if (path.startsWith('cls.')) { st.school.classes[Number(path.slice(4))] = Math.max(5, Math.min(40, Number(val) || 0)); return; }
  const ks = path.split('.'); let o = st;
  for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]];
  o[ks[ks.length - 1]] = val;
}
function seedDemo() {
  st = fresh(); memo = { key: '', val: null };
  fillResponses();
  st.date = '2027-05-20'; st.pick = st.date; st.calMonth = '2027-05'; st.joint = true;
}
const A = {
  demo: () => { seedDemo(); st.view = 'teacher'; st.step = 5; history.replaceState(null, '', '#teacher'); toast('예시 응답 100명, 체험일 5월 20일로 채웠어요'); window.scrollTo(0, 0); },
  'tour-start': () => { seedDemo(); tourApply(0); toast('예시 데이터를 채웠어요 — 아래 안내를 따라 넘겨 보세요'); },
  'tour-next': () => { if (st.tour == null) return; if (st.tour >= TOUR.length - 1) { st.tour = null; st.view = 'home'; history.replaceState(null, '', '#home'); window.scrollTo(0, 0); toast('시연을 마쳤어요. 위 탭에서 화면을 자유롭게 둘러보세요'); return; } tourApply(st.tour + 1); },
  'tour-prev': () => { if (st.tour > 0) tourApply(st.tour - 1); },
  'tour-go': el => { tourApply(Number(el.dataset.i)); },
  'tour-end': () => { st.tour = null; },
  s5tab: el => { st.s5 = el.dataset.k; },
  ttcls: el => { st.ttCls = Number(el.dataset.v); },
  s5set: () => { st.s5set = !st.s5set; },
  agtab: el => { st.ag = el.dataset.k; },
  view: el => { st.view = el.dataset.v; if (NEEDS_DEMO.includes(st.view)) ensureDemo(); history.replaceState(null, '', '#' + st.view); window.scrollTo(0, 0); },
  step: el => { st.step = Number(el.dataset.s); window.scrollTo(0, 0); },
  'go-step': el => { st.view = 'teacher'; st.step = Number(el.dataset.s); if (st.step >= 3) ensureDemo(); history.replaceState(null, '', '#teacher'); window.scrollTo(0, 0); },
  set: el => { setPath(el.dataset.k, el.dataset.v); if (el.dataset.k === 'school.level') st.school.grade = el.dataset.v === '중' ? 1 : 5; },
  region: el => { if (st.school.region === el.dataset.v) return; st.school.region = el.dataset.v; st.blocks = Math.max(3, Math.min(4, D.regions[el.dataset.v].stations.length)); st.responses = []; st.offer = null; st.stations = null; st.sv = fresh().sv; st.nx = fresh().nx; toast('권역을 바꿔 설문 응답을 비웠어요'); },
  'cls-add': () => { if (st.school.classes.length < 8) st.school.classes.push(25); },
  'cls-del': () => { const n = st.school.classes.length; st.school.classes.pop(); st.responses = st.responses.filter(r => r.cls < n); },
  'toggle-split': () => { st.school.split = !st.school.split; },
  fill: () => { fillResponses(); toast('시연용 무기명 응답을 채웠어요'); if (st.view === 'teacher' && st.step === 3) st.step = 4; },
  offer: el => { const id = el.dataset.id, cur = offered().slice(); const i = cur.indexOf(id); if (i >= 0) cur.splice(i, 1); else cur.push(id); st.offer = cur; },
  cal: el => { const [y, m] = st.calMonth.split('-').map(Number); const d = new Date(y, m - 1 + Number(el.dataset.d), 1); st.calMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; },
  pick: el => { st.pick = el.dataset.d; },
  setdate: el => { st.date = el.dataset.d; st.school.month = st.date.slice(0, 7); toast(`${korFull(st.date)}로 정했어요`); },
  station: el => { const id = el.dataset.id, cur = stations().slice(); const i = cur.indexOf(id); if (i >= 0) cur.splice(i, 1); else cur.push(id); st.stations = allStations().filter(x => cur.includes(x)); },
  blocks: el => { st.blocks = Number(el.dataset.v); },
  joint: () => { st.joint = !st.joint; },
  doc: el => { openDoc(el.dataset.k); return 'norender'; },
  dl: el => { download(el.dataset.k); return 'norender'; },
  print: () => { document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); return 'norender'; },
  close: () => { document.getElementById('modal-root').innerHTML = ''; return 'norender'; },
  'close-bg': (el, e) => { if (e.target === el) document.getElementById('modal-root').innerHTML = ''; return 'norender'; },
  'sv-cls': el => { st.sv.cls = Number(el.dataset.v); },
  'sv-start': () => { st.sv = { ...st.sv, stage: 'card', i: 0, a: {}, shoe: null }; },
  'sv-ans': el => {
    const sp = sportsOf(st.school.region); st.sv.a[sp[st.sv.i]] = Number(el.dataset.v);
    if (st.sv.i < sp.length - 1) st.sv.i++;
    else st.sv.stage = (sp.some(id => S(id).equipSize && st.sv.a[id] === 2) || stations().some(id => id !== 'choice' && S(id).equipSize)) ? 'shoe' : 'done';
    if (st.sv.stage === 'done') st.responses.push({ cls: st.sv.cls, a: { ...st.sv.a }, shoe: null, demo: false });
  },
  'sv-shoe': el => { st.sv.shoe = el.dataset.v || null; st.sv.stage = 'done'; st.responses.push({ cls: st.sv.cls, a: { ...st.sv.a }, shoe: st.sv.shoe, demo: false }); },
  'sv-again': () => { st.sv = { ...st.sv, stage: 'start', i: 0, a: {}, shoe: null }; },
  'p-lang': el => { st.parent.lang = el.dataset.v; },
  'p-sub': () => { st.parent.sub = !st.parent.sub; toast(st.parent.sub ? '당일 알림을 구독했어요(시연)' : '알림을 껐어요'); },
  pre: el => { const k = el.dataset.k; if (st.pre[k]) delete st.pre[k]; else st.pre[k] = `${korDate(st.date || D.today)} ${hm(st.dayTime)}`; },
  log: el => {
    const k = el.dataset.k, cls = st.dayClass, i = st.log.findIndex(l => l.k === k && l.cls === cls);
    if (i >= 0) st.log.splice(i, 1);
    else st.log.push({ k, cls, what: ACTS.find(x => x[0] === k)[1], t: hm(st.dayTime), n: st.school.classes[cls - 1] });
  },
  'nx-sid': el => { st.nx = { sid: el.dataset.v, like: null }; },
  'nx-like': el => { st.nx.like = Number(el.dataset.v); },
  'nx-reset': () => { st.nx = { sid: null, like: null }; },
  fb: () => { st.fb = { prep: document.getElementById('fb-prep').value, again: Number(document.getElementById('fb-again').value), docs: Number(document.getElementById('fb-docs').value) }; toast('기관 대시보드로 보냈어요(시연)'); },
  approve: el => { const k = el.dataset.k; st.approved[k] = !st.approved[k]; },
  'min-n': el => { const d = Number(el.dataset.d); st.minN = d ? minN() + d : MIN_DEFAULT; st.minN = minN(); },
  reset: () => { if (!confirm('시연 데이터를 처음 상태로 돌릴까요?')) return 'norender'; st = fresh(); memo = { key: '', val: null }; }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = A[el.dataset.act];
  if (!fn) return;
  if (el.tagName === 'A') e.preventDefault();
  if (fn(el, e) !== 'norender') render();
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-bind]');
  if (!el) return;
  setPath(el.dataset.bind, el.dataset.num ? Number(el.value) : el.value);
  if (el.dataset.bind === 'school.month') st.calMonth = el.value;
  if (el.dataset.bind === 'minN') st.minN = minN();
  render();
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.type === 'range' && el.dataset.bind) { setPath(el.dataset.bind, Number(el.value)); render(); const r = document.querySelector(`input[type=range][data-bind="${el.dataset.bind}"]`); if (r) r.focus(); }
});
window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS.some(x => x[0] === v)) { st.view = v; render(); } });
const h0 = location.hash.slice(1);
if (VIEWS.some(x => x[0] === h0)) st.view = h0;
const qs = new URLSearchParams(location.search);
if (qs.has('demo')) {
  seedDemo();
  if (qs.has('rain')) st.rainAlt = '올림픽공원스포츠센터 다목적 공간 ◆ 예시';
  if (qs.has('log')) {
    st.pre = { edu: '5월 18일(화) 14:10', ins: '5월 17일(월) 10:00', bus: '5월 20일(목) 08:40' };
    st.log = [['dep', '08:52'], ['arr', '09:31'], ['hand', '10:56'], ['fac', '10:58']].map(([k, t]) => ({ k, cls: 1, what: ACTS.find(x => x[0] === k)[1], t, n: 25 }));
  }
}
if (qs.get('v')) st.view = qs.get('v');
if (qs.get('s')) st.step = Number(qs.get('s'));
if (qs.get('t')) st.dayTime = Number(qs.get('t'));
if (qs.get('sv')) st.sv = { stage: 'card', cls: 2, i: Number(qs.get('sv')), a: {}, shoe: null };
if (qs.get('nx')) st.nx = { sid: qs.get('nx'), like: 2 };
render();
const shot = qs.get('shot');
if (shot) {
  const el = document.querySelector(`[data-shot="${shot}"]`);
  if (el) { document.body.classList.add('shot'); app.innerHTML = `<div class="shot-wrap">${el.outerHTML}</div>`; }
}
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
// 디버그·검증용
window.__olp = { plan, poolRows, jointDays, dateCheck, agg, offered, A, render, views: { viewTeacher, viewStudent, viewParent, viewToday, viewNext, viewAgency, viewData }, docs: DOCS, get st() { return st; } };
})();
