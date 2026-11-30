// Pulse (Market) — 지수·환율·관심 종목 (지연 시세 · 정보용, 매수·매도 추천 없음)
// 시세는 Supabase 함수 ai(mode: "market")가 Yahoo Finance 차트에서 가져와요. 관심 종목은 계정(user_metadata)에 저장돼 모든 기기에서 같아요.
(() => {
"use strict";
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const CFG = window.MONEYBOOK_CONFIG || {};
const sb = CFG.supabaseUrl && window.supabase ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

// ---------- 종목 정보 ----------
const INDICES = [
  ["^KS11", "코스피", "KOSPI", true], ["^KQ11", "코스닥", "KOSDAQ", true], ["^IXIC", "나스닥", "NASDAQ", true], ["^GSPC", "S&P 500", "S&P 500", true],
  ["^DJI", "다우존스", "DOW"], ["^SOX", "필라델피아 반도체", "SOX"], ["^VIX", "VIX 공포지수", "VIX"],
  ["KRW=X", "원/달러", "USD/KRW"], ["JPYKRW=X", "원/100엔", "JPY/KRW"], ["GC=F", "금", "GOLD"], ["CL=F", "WTI 원유", "WTI"], ["BTC-USD", "비트코인", "BTC"],
];
const KR = { "005930": "삼성전자", "000660": "SK하이닉스", "373220": "LG에너지솔루션", "207940": "삼성바이오로직스", "005380": "현대차", "000270": "기아", "068270": "셀트리온", "035420": "NAVER", "035720": "카카오", "005490": "POSCO홀딩스", "051910": "LG화학", "006400": "삼성SDI", "105560": "KB금융", "055550": "신한지주", "012330": "현대모비스", "028260": "삼성물산", "066570": "LG전자", "003550": "LG", "034730": "SK", "017670": "SK텔레콤", "030200": "KT", "015760": "한국전력", "032830": "삼성생명", "009150": "삼성전기", "018260": "삼성에스디에스", "011200": "HMM", "259960": "크래프톤", "352820": "하이브", "036570": "엔씨소프트", "251270": "넷마블", "323410": "카카오뱅크", "377300": "카카오페이", "086520": "에코프로", "247540": "에코프로비엠", "042700": "한미반도체", "012450": "한화에어로스페이스", "329180": "HD현대중공업", "010140": "삼성중공업", "096770": "SK이노베이션", "003670": "포스코퓨처엠", "196170": "알테오젠", "000810": "삼성화재", "086790": "하나금융지주", "316140": "우리금융지주", "033780": "KT&G", "090430": "아모레퍼시픽", "051900": "LG생활건강", "097950": "CJ제일제당", "282330": "BGF리테일", "007070": "GS리테일", "139480": "이마트", "069500": "KODEX 200", "229200": "KODEX 코스닥150", "122630": "KODEX 레버리지", "114800": "KODEX 인버스", "360750": "TIGER 미국S&P500", "133690": "TIGER 미국나스닥100", "381170": "TIGER 미국테크TOP10", "458730": "TIGER 미국배당다우존스" };
const US = { AAPL: "애플", MSFT: "마이크로소프트", NVDA: "엔비디아", TSLA: "테슬라", AMZN: "아마존", GOOGL: "알파벳(구글)", META: "메타", NFLX: "넷플릭스", AMD: "AMD", AVGO: "브로드컴", TSM: "TSMC", PLTR: "팔란티어", COIN: "코인베이스", QQQ: "나스닥100 ETF(QQQ)", SPY: "S&P500 ETF(SPY)", VOO: "S&P500 ETF(VOO)", SCHD: "배당 ETF(SCHD)", SOXL: "반도체 3배(SOXL)", TQQQ: "나스닥 3배(TQQQ)", IONQ: "아이온큐", O: "리얼티인컴", KO: "코카콜라", DIS: "디즈니", NKE: "나이키", SBUX: "스타벅스", INTC: "인텔", MU: "마이크론", ARM: "ARM", ORCL: "오라클", CRM: "세일즈포스", ADBE: "어도비", UBER: "우버", JPM: "JP모건", V: "비자", MA: "마스터카드", BRK_B: "버크셔", LLY: "일라이릴리", NVO: "노보노디스크", COST: "코스트코", WMT: "월마트", MSTR: "마이크로스트래티지", SMCI: "슈퍼마이크로", RKLB: "로켓랩", SOFI: "소파이" };
const NAMES = {}; INDICES.forEach(([s, n]) => NAMES[s] = n);
const code6 = s => (s.match(/^(\d{6})\.(KS|KQ)$/) || [])[1];
// 한국거래소 상장 종목 전체(코스피·코스닥 약 2,700개, krx.json: [코드, 이름, KS|KQ])
const KRX = new Map();
fetch("krx.json?v=1").then(r => r.json()).then(L => { L.forEach(([c, n, m]) => KRX.set(c, [n, m])); if (S.search) onSearch(S.search); if (S.user) { if (S.view === "home") paintHome(); if (S.view === "pf") paintPf(); } }).catch(() => {});
const krName = s => { const c = code6(s) || (/^\d{6}$/.test(s) ? s : null); return KR[c || s] || (c && KRX.has(c) ? KRX.get(c)[0] : undefined); };
function nameOf(sym, q){ return NAMES[sym] || krName(sym) || US[sym] || (q && (q.short || q.name)) || sym; }
const SUGGEST = ["005930", "000660", "NVDA", "AAPL", "TSLA", "QQQ", "035420", "MSFT"];

// ---------- 상태 ----------
const S = { user: null, Q: {}, at: 0, watch: [], pf: [], alerts: [], alEdit: false, alSym: "", brief: null, briefBusy: false, pfEdit: null, pfSym: "", pfSug: [], view: "home", sym: null, range: "1d", type: "line", D: {}, search: "", sres: [], sel: 0, busy: false, authErr: "" };

// ---------- 서버 ----------
async function token(force){
  if (force) { const { data } = await sb.auth.refreshSession(); if (data && data.session) return data.session.access_token; }
  const { data } = await sb.auth.getSession(); return data.session && data.session.access_token;
}
async function api(body){
  const go = t => fetch(CFG.supabaseUrl + "/functions/v1/ai", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t, apikey: CFG.supabaseAnonKey }, body: JSON.stringify({ mode: "market", ...body }) });
  let r = await go(await token());
  if (r.status === 401) { const t = await token(true).catch(() => null); if (t) r = await go(t); }
  if (r.status === 401) { S.user = null; render(); throw new Error("로그인이 필요해요"); }
  const j = await r.json(); if (!r.ok) throw new Error(j.error || "시세를 못 불러왔어요"); return j;
}
const keyOf = (q) => q.req || q.sym;
async function loadQuotes(){
  if (!S.user || S.busy) return; S.busy = true;
  try {
    const j = await api({ symbols: [...new Set([...INDICES.map(x => x[0]), ...S.watch, ...S.pf.map(h => h.sym), ...S.alerts.filter(a => a.on).map(a => a.sym)])] });
    (j.quotes || []).forEach(q => { S.Q[keyOf(q)] = q; if (q.sym) S.Q[q.sym] = q; });
    S.at = Date.now();
  } catch (e) { toast(e.message); }
  S.busy = false;
  checkAlerts();
  if (S.view === "home") paintHome();
  if (S.view === "alerts") paintAlerts();
  if (S.view === "pf") { paintPf(); pfSnapshot(); }
}
async function loadDetail(sym, range){
  const k = sym + "|" + range;
  if (S.D[k] && Date.now() - S.D[k].at < 60e3) return S.D[k];
  const j = await api({ symbols: [sym], range, full: true });
  const q = (j.quotes || [])[0];
  if (!q || q.error) throw new Error("종목을 찾지 못했어요");
  S.D[k] = { at: Date.now(), q };
  if (range === "1d") S.Q[sym] = { ...q, candles: undefined }; // 머리글의 '오늘 등락'은 항상 1일 기준
  return S.D[k];
}

// ---------- 관심 종목 (계정에 저장) ----------
// ---------- 포트폴리오 (계정 user_metadata.market_pf에 저장 · Money '내 자산'에 평가금액이 자동으로 보여요) ----------
function readPf(){ const m = S.user && S.user.user_metadata && S.user.user_metadata.market_pf; return Array.isArray(m) ? m : []; }
async function savePf(extra = {}){
  try { const { data } = await sb.auth.updateUser({ data: { market_pf: S.pf, ...extra } }); if (data && data.user) S.user = data.user; } catch (e) { toast("저장하지 못했어요. 다시 시도해 주세요"); }
}
let snapAt = 0;
function pfSnapshot(){ // Money가 읽어 가는 평가금액 요약 (10분에 한 번만)
  const c = pfCalc(); if (!c.ready || Date.now() - snapAt < 10 * 60e3) return; snapAt = Date.now();
  sb.auth.updateUser({ data: { market_pf_value: { krw: Math.round(c.value), cost: Math.round(c.cost), n: S.pf.length, at: new Date().toISOString() } } }).then(({ data }) => { if (data && data.user) S.user = data.user; }).catch(() => {});
}
function fxOf(cur){ if (cur === "KRW") return 1; if (cur === "USD") { const u = S.Q["KRW=X"]; return u && u.price ? u.price : null; } if (cur === "JPY") { const j = S.Q["JPYKRW=X"]; return j && j.price ? j.price / 100 : null; } return null; }
function pfCalc(){
  let value = 0, cost = 0, today = 0, ready = S.pf.length > 0;
  const rows = S.pf.map(h => {
    const q = S.Q[h.sym]; if (!q || q.error || q.price == null) { ready = false; return { h, q: null }; }
    const fx = fxOf(q.cur); if (fx == null) { ready = false; return { h, q }; }
    const v = h.qty * q.price * fx, c = h.qty * h.avg * fx, td = h.qty * (q.price - q.prev) * fx;
    value += v; cost += c; today += td;
    return { h, q, fx, v, c, pl: v - c, r: c ? (v - c) / c : 0, td };
  });
  rows.forEach(x => x.w = value && x.v ? x.v / value : 0);
  return { rows, value, cost, pl: value - cost, r: cost ? (value - cost) / cost : 0, today, todayR: value - today ? today / (value - today) : 0, ready };
}
// ---------- 가격 알림 (계정 user_metadata.market_alerts · Pulse나 Life Hub가 열려 있을 때 확인해요) ----------
function readAlerts(){ const m = S.user && S.user.user_metadata && S.user.user_metadata.market_alerts; return Array.isArray(m) ? m : []; }
async function saveAlerts(){ try { const { data } = await sb.auth.updateUser({ data: { market_alerts: S.alerts } }); if (data && data.user) S.user = data.user; } catch (e) { toast("저장하지 못했어요"); } }
function notify(title, body){
  toast(`🔔 ${title} · ${body}`);
  try { if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body, icon: "icons/icon-192.png", tag: "pulse-" + title }); } catch (e) {}
}
function checkAlerts(){
  let hit = false;
  for (const a of S.alerts) {
    if (!a.on) continue;
    const q = S.Q[a.sym]; if (!q || q.error || q.price == null) continue;
    if (a.op === ">=" ? q.price >= a.price : q.price <= a.price) {
      a.on = false; a.hitAt = new Date().toISOString(); a.hitPrice = q.price; hit = true;
      notify(`${nameOf(a.sym, q)} ${a.op === ">=" ? "목표가 도달" : "하한가 도달"}`, `지금 ${curSym(q)}${fmtP(q, a.sym)} (알림 ${a.op === ">=" ? "≥" : "≤"} ${fmtN(a.price, decK(q, a.sym))})`);
    }
  }
  if (hit) { saveAlerts(); const tb = $("#tabs"); if (tb) tb.outerHTML = tabsHtml(); }
}
function readWatch(){
  const m = S.user && S.user.user_metadata && S.user.user_metadata.market_watch;
  if (Array.isArray(m)) return m;
  try { return JSON.parse(localStorage.getItem("hub:mkt:watch") || "[]"); } catch (e) { return []; }
}
async function saveWatch(){
  localStorage.setItem("hub:mkt:watch", JSON.stringify(S.watch)); // Life Hub 시장 위젯도 같이 따라가요
  try { const { data } = await sb.auth.updateUser({ data: { market_watch: S.watch } }); if (data && data.user) S.user = data.user; } catch (e) {}
}
function toggleWatch(sym){
  const has = S.watch.includes(sym);
  S.watch = has ? S.watch.filter(x => x !== sym) : [...S.watch, sym].slice(0, 30);
  saveWatch(); toast(has ? `${nameOf(sym, S.Q[sym])} 관심 종목에서 뺐어요` : `${nameOf(sym, S.Q[sym])} 관심 종목에 담았어요`);
  if (!has) loadQuotes();
}

// ---------- 형식 ----------
function fmtP(q, sym = q && q.sym){
  if (!q || q.price == null) return "—";
  const krw = q.cur === "KRW" && !String(sym).startsWith("^") && !String(sym).endsWith("=X");
  const d = krw ? 0 : Math.abs(q.price) >= 1000 ? 2 : Math.abs(q.price) >= 1 ? 2 : 4;
  return q.price.toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d });
}
// 원화 개별 종목만 정수, 지수·환율·달러는 소수 둘째 자리
const decK = (q, sym) => q && q.cur === "KRW" && !String(sym).startsWith("^") && !String(sym).endsWith("=X") ? 0 : 2;
const fmtN = (v, d = 2) => v == null ? "—" : Number(v).toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d });
const cls = c => c > 0.00005 ? "up" : c < -0.00005 ? "dn" : "flat";
const arrow = c => c > 0.00005 ? "▲" : c < -0.00005 ? "▼" : "–";
const pct = c => `${arrow(c)} ${Math.abs(c * 100).toFixed(2)}%`;
// 지수·환율·원자재 앞에는 통화 기호를 붙이지 않아요
function curSym(q){ const s = String(q.sym || ""); if (s.startsWith("^") || s.endsWith("=X") || s.endsWith("=F")) return ""; return q.cur === "KRW" ? "₩" : q.cur === "USD" ? "$" : q.cur === "JPY" ? "¥" : ""; }
function bigNum(v){ if (v == null) return "—"; const a = Math.abs(v); return a >= 1e12 ? (v / 1e12).toFixed(2) + "조" : a >= 1e8 ? (v / 1e8).toFixed(1) + "억" : a >= 1e4 ? (v / 1e4).toFixed(1) + "만" : v.toLocaleString("ko-KR"); }
function toast(t){ const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2200); }

// ---------- 장 상태 (공휴일은 반영하지 않아요) ----------
function zoned(tz){ const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour12: false, weekday: "short", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date()); const g = t => (p.find(x => x.type === t) || {}).value; return { wd: g("weekday"), m: (+g("hour") % 24) * 60 + +g("minute") }; }
function sessions(){
  const k = zoned("Asia/Seoul"), u = zoned("America/New_York"), kw = !["Sat", "Sun"].includes(k.wd), uw = !["Sat", "Sun"].includes(u.wd);
  const kr = !kw ? ["", "휴장 (주말)"] : k.m >= 540 && k.m < 930 ? ["open", "장중"] : k.m >= 480 && k.m < 540 ? ["pre", "장 시작 전"] : ["", "장 마감"];
  const us = !uw ? ["", "휴장 (주말)"] : u.m >= 570 && u.m < 960 ? ["open", "장중"] : u.m >= 240 && u.m < 570 ? ["pre", "프리마켓"] : u.m >= 960 && u.m < 1200 ? ["pre", "애프터마켓"] : ["", "장 마감"];
  return `<span class="pill ${kr[0]}"><i></i>🇰🇷 한국 ${kr[1]}</span><span class="pill ${us[0]}"><i></i>🇺🇸 미국 ${us[1]}</span>`;
}

// ---------- 미니 차트 ----------
function spark(a, c, h = 54){
  if (!a || a.length < 2) return `<svg viewBox="0 0 100 ${h}" preserveAspectRatio="none"></svg>`;
  const lo = Math.min(...a), hi = Math.max(...a), k = hi - lo || 1, W = 100;
  const pts = a.map((v, i) => [i / (a.length - 1) * W, h - 6 - (v - lo) / k * (h - 14)]);
  const col = c > 0.00005 ? "var(--up)" : c < -0.00005 ? "var(--dn)" : "var(--flat)", id = "g" + Math.random().toString(36).slice(2, 8);
  const line = pts.map(p => p.map(n => n.toFixed(2)).join(",")).join(" ");
  return `<svg viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".35"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
    <polygon points="0,${h} ${line} ${W},${h}" fill="url(#${id})"/><polyline points="${line}" fill="none" stroke="${col}" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}

// ---------- 화면: 홈 ----------
function tabsHtml(){ return `<nav class="tabs" id="tabs" aria-label="메뉴"><a href="#/" aria-current="${S.view === "home" || S.view === "detail"}">마켓</a><a href="#/pf" aria-current="${S.view === "pf"}">포트폴리오</a><a href="#/alerts" aria-current="${S.view === "alerts"}">알림${S.alerts.filter(a => a.on).length ? ` <b class="badge">${S.alerts.filter(a => a.on).length}</b>` : ""}</a></nav>`; }
function topHtml(){
  return `<header class="glass top">
    <a class="brand" href="#/" aria-label="Pulse 홈"><img src="icons/icon-192.png" alt=""><span><b class="word">Pulse<i aria-hidden="true"></i></b><span class="hud">KR · US MARKETS</span></span></a>
    <div class="mid">${tabsHtml()}<div class="sess" id="sess">${sessions()}</div></div>
    <div class="search"><span aria-hidden="true">⌕</span><input id="q" placeholder="종목 검색: 삼성전자, NVDA, 005930…" autocomplete="off" value="${esc(S.search)}"><div id="sres"></div></div>
  </header>`;
}
function tileHtml([sym, name, short, big]){
  const q = S.Q[sym];
  if (!q) return `<button class="glass tile${big ? " big" : ""}" data-go="${esc(sym)}"><div class="t-h"><span class="t-n">${esc(name)}</span><span class="t-s">${esc(short)}</span></div><div class="t-p num skel">00,000.00</div><div class="t-c num skel">▲ 0.00%</div>${spark([])}</button>`;
  if (q.error) return `<div class="glass tile"><div class="t-h"><span class="t-n">${esc(name)}</span></div><span class="note">불러오지 못했어요</span></div>`;
  const c = cls(q.chg), diff = q.price - q.prev;
  return `<button class="glass tile ${c}${big ? " big" : ""}" data-go="${esc(sym)}"><div class="t-h"><span class="t-n">${esc(name)}</span><span class="t-s">${esc(short)}</span></div>
    <div class="t-p num">${fmtP(q, sym)}</div><div class="t-c num ${c}">${pct(q.chg)} <span style="opacity:.75">${diff >= 0 ? "+" : ""}${fmtN(diff, decK(q, sym))}</span></div>${spark(q.spark, q.chg)}</button>`;
}
function heatColor(c){
  const a = Math.min(1, Math.abs(c) / 0.04); // ±4%에서 가장 진하게
  return c >= 0 ? `rgba(255,92,122,${0.08 + a * 0.55})` : `rgba(77,155,255,${0.08 + a * 0.55})`;
}
function watchHtml(){
  if (!S.watch.length) return `<div class="glass empty"><p>관심 종목을 담으면 오늘 오른 만큼 빨갛게, 내린 만큼 파랗게 보여 줘요.</p>
    <div class="chips">${SUGGEST.map(s => `<button class="chip" data-add="${s}">＋ ${esc(nameOf(s))}</button>`).join("")}</div></div>`;
  return `<div class="heat">${S.watch.map(sym => {
    const q = S.Q[sym];
    if (!q) return `<button class="cell glass" data-go="${esc(sym)}"><b>${esc(nameOf(sym))}</b><span class="c-pct skel">+0.00%</span></button>`;
    if (q.error) return `<div class="cell glass"><b>${esc(sym)}</b><span class="note">코드를 찾지 못했어요</span><button class="rm" data-rm="${esc(sym)}" aria-label="빼기">✕</button></div>`;
    return `<button class="cell" data-go="${esc(sym)}" style="background:${heatColor(q.chg)}"><b>${esc(nameOf(sym, q))}</b><span><span class="c-pct">${q.chg >= 0 ? "+" : ""}${(q.chg * 100).toFixed(2)}%</span><br><span class="c-p">${curSym(q)}${fmtP(q, sym)}</span></span><span class="rm" data-rm="${esc(sym)}" role="button" aria-label="관심 종목에서 빼기">✕</span></button>`;
  }).join("")}</div>`;
}
function homeHtml(){
  const t = S.at ? new Date(S.at) : null;
  return `${topHtml()}
  <section class="glass brief" id="brief"></section>
  <div class="sec-h"><h2>주요 지수</h2><span class="note">${t ? `<b class="num">${pad(t.getHours())}:${pad(t.getMinutes())}</b> 기준 · ` : ""}15~20분 지연</span></div>
  <div class="tiles" id="idx1">${INDICES.filter(x => x[3]).map(tileHtml).join("")}</div>
  <div class="sec-h"><h2>환율 · 원자재 · 기타</h2></div>
  <div class="tiles" id="idx2">${INDICES.filter(x => !x[3]).map(tileHtml).join("")}</div>
  <div class="sec-h"><h2>관심 종목 히트맵</h2><span class="note">${S.watch.length ? `${S.watch.length}개 · 눌러서 차트 보기` : "검색해서 ☆ 를 누르면 담겨요"}</span></div>
  <div id="watch">${watchHtml()}</div>
  <p class="foot">시세는 Yahoo Finance의 지연 데이터예요. 정보용이며 매수·매도 추천이 아니에요. 공휴일은 장 상태에 반영되지 않아요.<br><a href="../life-hub/">← Life Hub</a></p>`;
}
function paintHome(){
  if (S.view !== "home" || !$("#idx1")) return;
  $("#idx1").innerHTML = INDICES.filter(x => x[3]).map(tileHtml).join("");
  $("#idx2").innerHTML = INDICES.filter(x => !x[3]).map(tileHtml).join("");
  $("#watch").innerHTML = watchHtml();
  const n = document.querySelector(".sec-h .note"); if (n && S.at) { const t = new Date(S.at); n.innerHTML = `<b class="num">${pad(t.getHours())}:${pad(t.getMinutes())}</b> 기준 · 15~20분 지연`; }
}

// ---------- 화면: 종목 상세 ----------
const RANGES = [["1d", "1일"], ["5d", "1주"], ["1mo", "1개월"], ["6mo", "6개월"], ["1y", "1년"], ["5y", "5년"]];
function headHtml(){
  const sym = S.sym, q = S.Q[sym];
  return q && !q.error ? `<div class="d-price"><span class="p num">${curSym(q)}${fmtP(q, sym)}</span><span class="c num ${cls(q.chg)}">${pct(q.chg)} (${q.price - q.prev >= 0 ? "+" : ""}${fmtN(q.price - q.prev, decK(q, sym))})</span></div>
    <div class="note">${q.time ? new Date(q.time * 1000).toLocaleString("ko-KR", { year: new Date(q.time * 1000).getFullYear() !== new Date().getFullYear() ? "numeric" : undefined, month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) + " 기준 · " : ""}${esc(q.ex || "")} · ${esc(q.cur || "")} · 지연 시세</div>${q.time && Date.now() / 1000 - q.time > 10 * 86400 ? `<div class="stale">⚠ 마지막 거래 기록이 ${Math.floor((Date.now() / 1000 - q.time) / 86400)}일 전이에요. 거래가 멈췄거나 시세가 갱신되지 않는 종목일 수 있어요.</div>` : ""}` : `<div class="d-price"><span class="p num skel">000,000</span></div>`;
}
function detailHtml(){
  const sym = S.sym, q = S.Q[sym], on = S.watch.includes(sym);
  return `${topHtml()}
  <button class="back" data-go="">‹ 홈</button>
  <div class="d-head"><div><h1 class="d-name">${esc(nameOf(sym, q))}</h1><div class="d-sub">${esc(sym)}${q && q.name && nameOf(sym, q) !== q.name ? " · " + esc(q.name) : ""}</div></div>
    <div class="row-btns"><a class="star" href="#/alerts?add=${encodeURIComponent(sym)}">🔔 가격 알림</a><a class="star" href="#/pf?add=${encodeURIComponent(sym)}">＋ 보유 종목에 추가</a><button class="star${on ? " on" : ""}" data-star="${esc(sym)}">${on ? "★ 관심 종목" : "☆ 관심 종목 담기"}</button></div></div>
  <div id="dhead">${headHtml()}</div>
  <section class="glass chart-box">
    <div class="ctrl"><div class="seg" role="group" aria-label="기간">${RANGES.map(([k, l]) => `<button data-range="${k}" aria-pressed="${S.range === k}">${l}</button>`).join("")}</div>
      <div class="seg" role="group" aria-label="차트 종류"><button data-type="line" aria-pressed="${S.type === "line"}">선</button><button data-type="candle" aria-pressed="${S.type === "candle"}">캔들</button></div></div>
    <div class="chart" id="chart"><div class="loading">차트를 불러오는 중…</div></div>
  </section>
  <div class="stats" id="stats"></div>
  <p class="foot">지연 시세 · 정보용이에요. 매수·매도 추천이 아니에요.</p>`;
}
async function paintDetail(){
  const sym = S.sym, range = S.range;
  let d;
  try { d = await loadDetail(sym, range); } catch (e) { if ($("#chart")) $("#chart").innerHTML = `<div class="loading">${esc(e.message)}</div>`; return; }
  if (S.view !== "detail" || S.sym !== sym || S.range !== range) return;
  if (range !== "1d" && !S.D[sym + "|1d"]) { try { await loadDetail(sym, "1d"); } catch (e) {} }
  const q = d.q;
  // 헤더 가격도 최신으로
  const dh = $("#dhead"); if (dh) dh.innerHTML = headHtml();
  const dn = document.querySelector(".d-name"); if (dn) dn.textContent = nameOf(sym, q);
  document.title = `${nameOf(sym, q)} · Pulse`;
  drawChart(q);
  // 오늘 통계(전일 종가·고가·저가·거래량)는 항상 1일 데이터로
  const T = range === "1d" ? q : ((S.D[sym + "|1d"] || {}).q || S.Q[sym] || q);
  const c0 = T.candles || [], first = c0[0];
  // 한국 종목은 고가·저가·거래량·52주 값이 0으로 오는 경우가 있어서, 차트 데이터로 채워요
  const z = v => v == null || v === 0;
  if (c0.length) {
    if (z(T.dayHi)) T.dayHi = Math.max(...c0.map(c => c[2] ?? c[4]));
    if (z(T.dayLo)) T.dayLo = Math.min(...c0.map(c => c[3] ?? c[4]));
    if (z(T.vol)) T.vol = c0.reduce((a, c) => a + (c[5] || 0), 0) || null;
  }
  const y1 = S.D[sym + "|1y"];
  if ((z(q.hi52) || z(q.lo52)) && y1) { const cc = y1.q.candles || []; if (cc.length) { q.hi52 = Math.max(...cc.map(c => c[2] ?? c[4]), q.price); q.lo52 = Math.min(...cc.map(c => c[3] ?? c[4]), q.price); } }
  else if (z(q.hi52) || z(q.lo52)) { q.hi52 = q.lo52 = null; if (range !== "1y") loadDetail(sym, "1y").then(() => { if (S.sym === sym && S.range === range) paintDetail(); }).catch(() => {}); }
  const rng = q.hi52 != null && q.lo52 != null && q.hi52 > q.lo52 ? (q.price - q.lo52) / (q.hi52 - q.lo52) : null;
  const K = decK(q, sym);
  $("#stats").innerHTML = [
    ["전일 종가", fmtN(T.prev, K)], ["시가", first ? fmtN(first[1], K) : "—"], ["오늘 고가", fmtN(T.dayHi, K)], ["오늘 저가", fmtN(T.dayLo, K)],
    ["거래량", bigNum(T.vol)], ["통화 · 거래소", `${esc(q.cur)} · ${esc(q.ex)}`],
  ].map(([k, v]) => `<div class="glass stat"><span>${k}</span><b>${v}</b></div>`).join("")
    + (rng != null ? `<div class="glass r52"><span class="note">52주 범위 · 지금 위치 ${Math.round(rng * 100)}%</span><div class="bar"><i style="left:${Math.max(0, Math.min(100, rng * 100))}%"></i></div><div class="ends"><span>최저 ${fmtN(q.lo52, K)}</span><span>최고 ${fmtN(q.hi52, K)}</span></div></div>` : "");
}

// 큰 차트: 선/캔들 + 거래량 + 십자선
function drawChart(q){
  const box = $("#chart"); if (!box) return;
  const C = (q.candles || []).filter(c => c[4] != null);
  if (C.length < 2) { box.innerHTML = `<div class="loading">이 기간의 데이터가 없어요</div>`; return; }
  const W = 1000, H = 400, PH = H * 0.78, VH = H * 0.18, R = 56; // 가격 영역, 거래량 영역, 오른쪽 축 여백
  const pw = W - R, n = C.length;
  const lows = C.map(c => S.type === "candle" ? (c[3] ?? c[4]) : c[4]), highs = C.map(c => S.type === "candle" ? (c[2] ?? c[4]) : c[4]);
  if (S.range === "1d" && q.prev) { lows.push(q.prev); highs.push(q.prev); }
  let lo = Math.min(...lows), hi = Math.max(...highs); const padY = (hi - lo) * 0.08 || hi * 0.01 || 1; lo -= padY; hi += padY;
  const x = i => n === 1 ? pw / 2 : i / (n - 1) * pw, y = v => (1 - (v - lo) / (hi - lo)) * PH;
  const vmax = Math.max(1, ...C.map(c => c[5] || 0));
  const base = S.range === "1d" ? q.prev : C[0][4], last = C[n - 1][4], up = last >= base;
  const col = up ? "var(--up)" : "var(--dn)";
  let body = "";
  if (S.type === "candle") {
    const bw = Math.max(1.2, pw / n * 0.62);
    body = C.map((c, i) => { const [, o, h, l, cl] = c, op = o ?? cl, u = cl >= op, cc = u ? "var(--up)" : "var(--dn)", X = x(i);
      return `<line x1="${X}" x2="${X}" y1="${y(h ?? cl)}" y2="${y(l ?? cl)}" stroke="${cc}" stroke-width="1" vector-effect="non-scaling-stroke"/><rect x="${X - bw / 2}" y="${Math.min(y(op), y(cl))}" width="${bw}" height="${Math.max(0.8, Math.abs(y(op) - y(cl)))}" fill="${cc}" ${u ? "" : ""}/>`; }).join("");
  } else {
    const pts = C.map((c, i) => `${x(i).toFixed(2)},${y(c[4]).toFixed(2)}`).join(" ");
    body = `<defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".32"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient>
      <filter id="gl" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="4"/></filter></defs>
      <polygon points="0,${PH} ${pts} ${x(n - 1)},${PH}" fill="url(#ga)"/>
      <polyline points="${pts}" fill="none" stroke="${col}" stroke-width="5" opacity=".35" filter="url(#gl)" vector-effect="non-scaling-stroke"/>
      <polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  }
  const vol = C.map((c, i) => { const v = c[5] || 0, hgt = v / vmax * VH, u = i === 0 ? true : c[4] >= C[i - 1][4]; return v ? `<rect x="${x(i) - Math.max(0.6, pw / n * 0.3)}" y="${H - hgt}" width="${Math.max(1.2, pw / n * 0.6)}" height="${hgt}" fill="${u ? "rgba(255,92,122,.35)" : "rgba(77,155,255,.35)"}"/>` : ""; }).join("");
  const grid = [0, .25, .5, .75, 1].map(f => `<line x1="0" x2="${pw}" y1="${f * PH}" y2="${f * PH}" stroke="rgba(255,255,255,.06)" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join("");
  const prevLine = S.range === "1d" && q.prev ? `<line x1="0" x2="${pw}" y1="${y(q.prev)}" y2="${y(q.prev)}" stroke="rgba(234,246,255,.35)" stroke-dasharray="4 5" stroke-width="1" vector-effect="non-scaling-stroke"/>` : "";
  const lastDot = `<circle cx="${x(n - 1)}" cy="${y(last)}" r="4" fill="${col}"/>`;
  const K = decK(q, S.sym);
  const ticks = [0, .25, .5, .75, 1].map(f => hi - f * (hi - lo));
  const tf = ts => { const d = new Date(ts * 1000); return ["1d", "5d"].includes(S.range) ? (S.range === "5d" ? `${d.getMonth() + 1}/${d.getDate()} ` : "") + `${pad(d.getHours())}:${pad(d.getMinutes())}` : S.range === "5y" ? `${d.getFullYear()}.${pad(d.getMonth() + 1)}` : `${d.getMonth() + 1}/${d.getDate()}`; };
  const xl = [0, .25, .5, .75, 1].map(f => { const i = Math.round(f * (n - 1)); return `<span style="left:${f * 100}%">${tf(C[i][0])}</span>`; }).join("");
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="${esc(nameOf(S.sym, q))} 가격 차트">${grid}${prevLine}${vol}${body}${S.type === "line" ? lastDot : ""}</svg>
    <div class="yax" style="height:78%;bottom:auto">${ticks.map(v => `<span>${fmtN(v, K)}</span>`).join("")}</div>
    <div class="xax">${xl}</div>
    <div class="xh" hidden></div><div class="xdot" hidden></div><div class="tip" hidden></div>`;
  // 십자선
  const xh = box.querySelector(".xh"), dot = box.querySelector(".xdot"), tip = box.querySelector(".tip");
  const move = ev => {
    // 비율로 계산해서 큰 화면 확대(zoom)에도 십자선 위치가 맞아요
    const r = box.getBoundingClientRect(), f = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width, bw = box.clientWidth, bh = box.clientHeight;
    const fx = Math.max(0, Math.min(1, f / (pw / W))), i = Math.round(fx * (n - 1)), c = C[i];
    const px = x(i) / W * bw, py = y(c[4]) / H * bh;
    xh.hidden = dot.hidden = tip.hidden = false;
    xh.style.left = px + "px"; dot.style.left = px + "px"; dot.style.top = py + "px";
    const ch = base ? (c[4] - base) / base : 0; dot.style.background = ch >= 0 ? "var(--up)" : "var(--dn)";
    const d = new Date(c[0] * 1000);
    tip.innerHTML = `${fmtN(c[4], K)} <span class="${cls(ch)}">${pct(ch)}</span>${S.type === "candle" ? `<small>시 ${fmtN(c[1], K)} · 고 ${fmtN(c[2], K)} · 저 ${fmtN(c[3], K)}</small>` : ""}<small>${d.toLocaleString("ko-KR", { year: S.range === "5y" ? "numeric" : undefined, month: "numeric", day: "numeric", hour: ["1d", "5d"].includes(S.range) ? "2-digit" : undefined, minute: ["1d", "5d"].includes(S.range) ? "2-digit" : undefined })}${c[5] ? ` · 거래량 ${bigNum(c[5])}` : ""}</small>`;
    tip.style.left = Math.max(70, Math.min(bw - 90, px)) + "px";
  };
  const leave = () => { xh.hidden = dot.hidden = tip.hidden = true; };
  box.onmousemove = move; box.onmouseleave = leave; box.ontouchstart = move; box.ontouchmove = move; box.ontouchend = leave;
}

// ---------- 화면: 포트폴리오 ----------
const PF_COL = ["#00F0FF", "#FF5C7A", "#A26BFF", "#4D9BFF", "#FFC24D", "#B6FF5C", "#FF8FD0", "#5EEAD4", "#F97316", "#94A3B8"];
const won = v => v == null || isNaN(v) ? "—" : Math.round(v).toLocaleString("ko-KR") + "원";
const sgn = v => v > 0 ? "+" : v < 0 ? "−" : "";
function donut(rows){
  const R = 70, C = 2 * Math.PI * R; let acc = 0;
  const top = rows.filter(x => x.v).sort((a, b) => b.v - a.v);
  const segs = top.slice(0, 9).concat(top.length > 9 ? [{ h: { sym: "기타" }, w: top.slice(9).reduce((a, x) => a + x.w, 0) }] : []);
  return `<svg viewBox="0 0 180 180" class="donut" aria-hidden="true"><circle cx="90" cy="90" r="${R}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="22"/>${segs.map((x, i) => { const len = x.w * C; const el = `<circle cx="90" cy="90" r="${R}" fill="none" stroke="${PF_COL[i % 10]}" stroke-width="22" stroke-dasharray="${Math.max(0, len - 1.5)} ${C}" stroke-dashoffset="${-acc}" transform="rotate(-90 90 90)" style="filter:drop-shadow(0 0 6px ${PF_COL[i % 10]}55)"/>`; acc += len; return el; }).join("")}</svg>
    <div class="legend">${segs.map((x, i) => `<span><i style="background:${PF_COL[i % 10]}"></i>${esc(x.h.sym === "기타" ? "기타" : nameOf(x.h.sym, x.q))}<b class="num">${(x.w * 100).toFixed(1)}%</b></span>`).join("")}</div>`;
}
function pfFormHtml(){
  const h = S.pfEdit && S.pfEdit !== "new" ? S.pf.find(x => x.id === S.pfEdit) : null;
  const sym = h ? h.sym : S.pfSym, q = S.Q[sym];
  return `<section class="glass pf-form" id="pf-form"><h3>${h ? "보유 종목 수정" : "보유 종목 추가"}</h3>
    <div class="pf-grid">
      <label class="fld pf-symf"><span>종목</span><input id="pf-sym" placeholder="삼성전자, 005930, AAPL…" value="${esc(sym ? nameOf(sym, q) + " · " + sym : "")}" data-sym="${esc(sym)}" autocomplete="off" ${h ? "disabled" : ""}><div id="pf-sug"></div></label>
      <label class="fld"><span>수량 (주)</span><input id="pf-qty" inputmode="decimal" placeholder="10" value="${h ? h.qty : ""}"></label>
      <label class="fld"><span>평균 매수가 <small id="pf-cur">${q && q.cur ? "(" + esc(q.cur) + ")" : ""}</small></span><input id="pf-avg" inputmode="decimal" placeholder="${q && q.price ? fmtP(q, sym).replace(/,/g, "") : "70000"}" value="${h ? h.avg : ""}"></label>
      <label class="fld"><span>계좌 (선택)</span><input id="pf-acct" placeholder="예: 토스증권, ISA" value="${esc(h && h.acct || "")}"></label>
    </div>
    <p class="note" style="margin:8px 0 0">미국 주식은 달러 평균 단가를 적으면, 원/달러 환율로 원화 평가금액을 계산해요.</p>
    <div class="pf-actions">${h ? `<button class="btn danger" data-pf-del="${esc(h.id)}">삭제</button>` : "<span></span>"}<span><button class="btn" data-pf-cancel>취소</button> <button class="btn primary" data-pf-save>저장</button></span></div>
  </section>`;
}
function pfHtml(){
  return `${topHtml()}
  <div class="sec-h"><h2>내 포트폴리오</h2><span class="note">평가금액은 지연 시세 · 원화 환산 기준</span></div>
  <div id="pf-body"></div>`;
}
function paintPf(){
  const el = $("#pf-body"); if (!el || S.view !== "pf") return;
  const keepFocus = document.activeElement && document.activeElement.closest && document.activeElement.closest("#pf-form");
  if (keepFocus) return; // 입력 중에는 다시 그리지 않아요
  const c = pfCalc();
  const form = S.pfEdit ? pfFormHtml() : "";
  if (!S.pf.length) { el.innerHTML = `${form}<div class="glass empty"><p>가지고 있는 주식을 적으면 평가금액·수익률·비중을 보여 줘요.<br>총 평가금액은 Money의 '내 자산'에도 자동으로 들어가요.</p><button class="btn primary" data-pf-new>＋ 보유 종목 추가</button></div>`; return; }
  const cls2 = v => v > 0 ? "up" : v < 0 ? "dn" : "flat";
  el.innerHTML = `
  <div class="pf-top">
    <section class="glass pf-sum">
      <span class="note">총 평가금액</span>
      <div class="pf-total num">${c.ready ? won(c.value) : `<span class="skel">000,000,000원</span>`}</div>
      <div class="pf-line num ${cls2(c.pl)}">${c.ready ? `${sgn(c.pl)}${won(Math.abs(c.pl))} (${sgn(c.r)}${Math.abs(c.r * 100).toFixed(2)}%)` : ""}</div>
      <div class="pf-kv">
        <div><span>투자 원금</span><b class="num">${c.ready ? won(c.cost) : "—"}</b></div>
        <div><span>오늘 손익</span><b class="num ${cls2(c.today)}">${c.ready ? `${sgn(c.today)}${won(Math.abs(c.today))}` : "—"}</b></div>
        <div><span>오늘 등락</span><b class="num ${cls2(c.today)}">${c.ready ? `${sgn(c.todayR)}${Math.abs(c.todayR * 100).toFixed(2)}%` : "—"}</b></div>
        <div><span>종목 수</span><b class="num">${S.pf.length}개</b></div>
      </div>
      <button class="btn primary" data-pf-new style="margin-top:14px">＋ 보유 종목 추가</button>
    </section>
    <section class="glass pf-mix"><span class="note">비중</span>${c.ready ? donut(c.rows) : `<div class="loading" style="position:static;padding:40px">시세를 불러오는 중…</div>`}</section>
  </div>
  ${form}
  <section class="glass pf-list">
    <div class="pf-row pf-head"><span>종목</span><span>수량 · 평균가</span><span>현재가</span><span>평가금액</span><span>손익</span><span>오늘</span></div>
    ${c.rows.sort((a, b) => (b.v || 0) - (a.v || 0)).map(x => { const h = x.h, q = x.q;
      return `<div class="pf-row" data-pf-edit="${esc(h.id)}" title="눌러서 수정">
        <span class="pf-n"><b>${esc(nameOf(h.sym, q))}</b><small class="num">${esc(h.sym)}${h.acct ? " · " + esc(h.acct) : ""}</small></span>
        <span class="num">${fmtN(h.qty, h.qty % 1 ? 4 : 0)}주<small>${q ? curSym(q) : ""}${fmtN(h.avg, q ? decK(q, h.sym) : 2)}</small></span>
        <span class="num">${q ? curSym(q) + fmtP(q, h.sym) : "—"}</span>
        <span class="num">${x.v != null ? won(x.v) : "—"}<small>${x.w ? (x.w * 100).toFixed(1) + "%" : ""}</small></span>
        <span class="num ${cls2(x.pl)}">${x.pl != null ? `${sgn(x.pl)}${won(Math.abs(x.pl))}` : "—"}<small>${x.r != null ? `${sgn(x.r)}${Math.abs(x.r * 100).toFixed(2)}%` : ""}</small></span>
        <span class="num ${q ? cls(q.chg) : ""}">${q ? pct(q.chg) : "—"}<small>${x.td != null ? `${sgn(x.td)}${won(Math.abs(x.td))}` : ""}</small></span>
      </div>`; }).join("")}
  </section>
  <p class="foot">평가금액·수익률은 지연 시세로 계산한 참고값이에요. 수수료·세금은 빠져 있어요. 매수·매도 추천이 아니에요.</p>`;
}
function pfSuggest(v){
  const el = $("#pf-sug"); if (!el) return;
  S.pfSug = v.trim() ? localSearch(v) : [];
  el.className = S.pfSug.length ? "glass sres" : "";
  el.innerHTML = S.pfSug.map(r => `<button type="button" data-pf-pick="${esc(r.sym)}"><span><b>${esc(r.name)}</b> <small class="num">${esc(r.sym)}</small></span><small>${esc(r.ex)}</small></button>`).join("");
}
async function pfPick(sym){
  const i = $("#pf-sym"); if (i) { i.value = nameOf(sym) + " · " + sym; i.dataset.sym = sym; }
  pfSuggest("");
  if (!S.Q[sym]) { try { const j = await api({ symbols: [sym] }); (j.quotes || []).forEach(q => { S.Q[keyOf(q)] = q; if (q.sym) S.Q[q.sym] = q; }); } catch (e) {} }
  const q = S.Q[sym]; const c = $("#pf-cur"); if (c && q) c.textContent = q.error ? "(코드를 찾지 못했어요)" : `(${q.cur})`;
  const a = $("#pf-avg"); if (a && q && q.price) a.placeholder = String(q.price);
}
async function pfSave(){
  const editing = S.pfEdit && S.pfEdit !== "new" ? S.pf.find(x => x.id === S.pfEdit) : null;
  const symIn = $("#pf-sym"); let sym = editing ? editing.sym : (symIn.dataset.sym || symIn.value.trim().toUpperCase());
  if (!editing && !symIn.dataset.sym && sym && !/^[\^A-Z0-9.=-]{1,20}$/.test(sym)) { const hit = localSearch(symIn.value)[0]; sym = hit ? hit.sym : ""; } // 이름만 적고 고르지 않은 경우
  const qty = parseFloat(String($("#pf-qty").value).replace(/,/g, "")), avg = parseFloat(String($("#pf-avg").value).replace(/,/g, ""));
  if (!sym) { toast("종목을 골라 주세요"); return; }
  if (!(qty > 0) || !(avg > 0)) { toast("수량과 평균 매수가를 적어 주세요"); return; }
  const acct = $("#pf-acct").value.trim().slice(0, 20);
  if (editing) Object.assign(editing, { qty, avg, acct });
  else S.pf.push({ id: Math.random().toString(36).slice(2, 10), sym, qty, avg, acct });
  S.pfEdit = null; S.pfSym = ""; document.activeElement && document.activeElement.blur();
  snapAt = 0; await savePf(); toast("저장했어요"); paintPf(); loadQuotes();
}

// ---------- 화면: 가격 알림 ----------
function alertsHtml(){ return `${topHtml()}<div class="sec-h"><h2>가격 알림</h2><span class="note">조건에 닿으면 한 번 알리고 꺼져요</span></div><div id="al-body"></div>`; }
function paintAlerts(){
  const el = $("#al-body"); if (!el || S.view !== "alerts") return;
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest("#al-form")) return;
  const perm = "Notification" in window ? Notification.permission : "unsupported";
  const permRow = perm === "default" ? `<div class="glass al-perm"><span>🔔 맥·아이폰 알림으로도 받으려면 알림을 허용해 주세요.</span><button class="btn primary" data-al-perm>알림 허용</button></div>` : perm === "denied" ? `<div class="glass al-perm"><span class="note">브라우저 알림이 꺼져 있어서 앱 안에서만 알려 드려요. (시스템 설정 → 알림에서 켤 수 있어요)</span></div>` : "";
  const form = S.alEdit ? `<section class="glass pf-form" id="al-form"><h3>새 가격 알림</h3>
    <div class="pf-grid al-grid">
      <label class="fld pf-symf"><span>종목</span><input id="al-sym" placeholder="삼성전자, NVDA, 코스피…" autocomplete="off" value="${esc(S.alSym ? nameOf(S.alSym, S.Q[S.alSym]) + " · " + S.alSym : "")}" data-sym="${esc(S.alSym)}"><div id="al-sug"></div></label>
      <label class="fld"><span>조건</span><select id="al-op"><option value=">=">이상 (오르면)</option><option value="<=">이하 (내리면)</option></select></label>
      <label class="fld"><span>가격 <small id="al-cur"></small></span><input id="al-price" inputmode="decimal" placeholder="예: 200000"></label>
      <label class="fld"><span>메모 (선택)</span><input id="al-note" placeholder="예: 목표가" maxlength="30"></label>
    </div>
    <p class="note" id="al-hint" style="margin:8px 0 0"></p>
    <div class="pf-actions"><span></span><span><button class="btn" data-al-cancel>취소</button> <button class="btn primary" data-al-save>알림 만들기</button></span></div></section>` : "";
  const rows = [...S.alerts].sort((a, b) => (b.on - a.on) || String(b.hitAt || b.at).localeCompare(String(a.hitAt || a.at)));
  el.innerHTML = `${permRow}${form}
    ${!S.alEdit ? `<button class="btn primary" data-al-new style="margin-bottom:12px">＋ 새 알림</button>` : ""}
    ${rows.length ? `<section class="glass pf-list">${rows.map(a => { const q = S.Q[a.sym], K = q ? decK(q, a.sym) : 2, dist = q && q.price ? (a.price - q.price) / q.price : null;
      return `<div class="pf-row al-row${a.on ? "" : " off"}">
        <span class="pf-n"><b>${esc(nameOf(a.sym, q))}</b><small class="num">${esc(a.sym)}${a.note ? " · " + esc(a.note) : ""}</small></span>
        <span class="num">${a.op === ">=" ? "▲ 이상" : "▼ 이하"}<small>${fmtN(a.price, K)}</small></span>
        <span class="num">${q ? curSym(q) + fmtP(q, a.sym) : "—"}<small>${dist != null && a.on ? `${dist >= 0 ? "+" : ""}${(dist * 100).toFixed(2)}% 남음` : ""}</small></span>
        <span>${a.on ? `<span class="al-st on">대기 중</span>` : `<span class="al-st">도달 ${a.hitAt ? new Date(a.hitAt).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}</span>`}</span>
        <span class="al-act">${a.on ? "" : `<button class="btn sm" data-al-re="${esc(a.id)}">다시 켜기</button>`}<button class="btn sm danger" data-al-del="${esc(a.id)}">삭제</button></span>
      </div>`; }).join("")}</section>` : !S.alEdit ? `<div class="glass empty"><p>"삼성전자가 20만원을 넘으면", "환율이 1,300원 아래로 내려가면"처럼 조건을 걸어 두면 알려 드려요.<br>Pulse나 Life Hub가 열려 있을 때(아이맥처럼 켜 둔 기기 포함) 1분마다 확인해요.</p></div>` : ""}`;
}
function alSuggest(v){
  const el = $("#al-sug"); if (!el) return;
  const L = v.trim() ? localSearch(v) : [];
  el.className = L.length ? "glass sres" : "";
  el.innerHTML = L.map(r => `<button type="button" data-al-pick="${esc(r.sym)}"><span><b>${esc(r.name)}</b> <small class="num">${esc(r.sym)}</small></span><small>${esc(r.ex)}</small></button>`).join("");
}
async function alPick(sym){
  const i = $("#al-sym"); if (i) { i.value = nameOf(sym) + " · " + sym; i.dataset.sym = sym; }
  alSuggest("");
  if (!S.Q[sym]) { try { const j = await api({ symbols: [sym] }); (j.quotes || []).forEach(q => { S.Q[keyOf(q)] = q; if (q.sym) S.Q[q.sym] = q; }); } catch (e) {} }
  const q = S.Q[sym], h = $("#al-hint"), c = $("#al-cur"), p = $("#al-price");
  if (q && !q.error) { if (c) c.textContent = `(${q.cur})`; if (h) h.textContent = `지금 ${curSym(q)}${fmtP(q, sym)} · 오늘 ${pct(q.chg)}`; if (p && !p.value) p.placeholder = String(q.price); }
  else if (h) h.textContent = "코드를 찾지 못했어요";
}
async function alSave(){
  const i = $("#al-sym"); let sym = i.dataset.sym || i.value.trim().toUpperCase();
  if (!i.dataset.sym && sym && !/^[\^A-Z0-9.=-]{1,20}$/.test(sym)) { const hit = localSearch(i.value)[0]; sym = hit ? hit.sym : ""; }
  const price = parseFloat(String($("#al-price").value).replace(/,/g, ""));
  if (!sym) { toast("종목을 골라 주세요"); return; }
  if (!(price > 0)) { toast("가격을 적어 주세요"); return; }
  S.alerts.push({ id: Math.random().toString(36).slice(2, 10), sym, op: $("#al-op").value, price, note: $("#al-note").value.trim(), on: true, at: new Date().toISOString() });
  S.alEdit = false; S.alSym = ""; document.activeElement && document.activeElement.blur();
  await saveAlerts(); toast("알림을 만들었어요"); render(); loadQuotes();
}

// ---------- AI 시장 브리핑 ----------
function briefCache(){ try { return JSON.parse(localStorage.getItem("mkt:brief") || "null"); } catch (e) { return null; } }
function paintBrief(){
  const el = $("#brief"); if (!el) return;
  if (document.activeElement && document.activeElement.id === "brief-q") return; // 입력 중엔 그대로
  const b = S.brief || briefCache(), r = b && b.result;
  const t = b ? new Date(b.at) : null;
  const ask = `<form class="brief-ask" onsubmit="return false"><input id="brief-q" placeholder="궁금한 걸 물어보세요: 오늘 나스닥 왜 올랐어? 반도체 흐름은?" maxlength="200" autocomplete="off"><button class="btn primary" data-brief ${S.briefBusy ? "disabled" : ""}>${S.briefBusy ? "만드는 중…" : r ? "✦ 새로 받기" : "✦ 브리핑 받기"}</button></form>`;
  if (!r) { el.innerHTML = `<div class="brief-h"><span class="hud">AI MARKET BRIEF</span><b>오늘 시장을 한 번에 정리해 드려요</b><span class="note">지수·환율·내 종목의 움직임과 최근 헤드라인을 근거로 설명해요.</span></div>${ask}`; return; }
  const mood = { up: ["▲", "up"], down: ["▼", "dn"], mixed: ["◆", "flat"] }[r.mood] || ["◆", "flat"];
  el.innerHTML = `<div class="brief-h"><span class="hud">AI MARKET BRIEF · ${t ? `${t.getMonth() + 1}/${t.getDate()} ${pad(t.getHours())}:${pad(t.getMinutes())}` : ""}</span><b><span class="${mood[1]}">${mood[0]}</span> ${esc(r.headline)}</b></div>
    ${r.answer ? `<div class="brief-ans"><span class="note">💬 ${esc(b.q || "질문")}</span><p>${esc(r.answer)}</p></div>` : ""}
    <div class="brief-grid">${(r.sections || []).map(x => `<div class="brief-sec"><b>${esc(x.title)}</b><p>${esc(x.body)}</p></div>`).join("")}</div>
    ${(r.mine || []).length ? `<div class="brief-sec brief-mine"><b>⭐ 내 종목</b>${r.mine.map(m => `<p><b>${esc(m.name)}</b> · ${esc(m.note)}</p>`).join("")}</div>` : ""}
    ${(r.headlines || []).length ? `<details class="brief-news"><summary>참고한 헤드라인 ${r.headlines.length}개</summary>${r.headlines.map(h => `<p>· ${esc(h.ko)} <span class="note">${esc(h.src || "")}</span></p>`).join("")}</details>` : ""}
    ${ask}
    <p class="note" style="margin:8px 0 0;font-size:11.5px">AI가 지연 시세와 헤드라인만 보고 쓴 설명이에요. 틀릴 수 있고, 매수·매도 추천이 아니에요.</p>`;
}
async function getBrief(){
  if (S.briefBusy) return;
  const q = (($("#brief-q") || {}).value || "").trim();
  if (document.activeElement) document.activeElement.blur();
  S.briefBusy = true; paintBrief();
  try {
    const syms = [...new Set([...S.watch, ...S.pf.map(h => h.sym)])].slice(0, 15);
    const names = {}; syms.forEach(s => names[s] = nameOf(s, S.Q[s]));
    const go = t => fetch(CFG.supabaseUrl + "/functions/v1/ai", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t, apikey: CFG.supabaseAnonKey }, body: JSON.stringify({ mode: "market_brief", symbols: syms, names, q }) });
    let r = await go(await token()); if (r.status === 401) { const t = await token(true).catch(() => null); if (t) r = await go(t); }
    const j = await r.json(); if (!r.ok) throw new Error(j.error || "브리핑을 만들지 못했어요");
    S.brief = { result: j.result, at: j.at || new Date().toISOString(), q };
    localStorage.setItem("mkt:brief", JSON.stringify(S.brief));
  } catch (e) { toast(e.message); }
  S.briefBusy = false; paintBrief();
}

// ---------- 검색 ----------
let sT = 0;
function localSearch(q){
  const s = q.trim().toLowerCase(); if (!s) return [];
  const out = [];
  Object.entries(KR).forEach(([c, n]) => { if (n.toLowerCase().includes(s) || c.startsWith(s)) out.push({ sym: c, name: n, ex: KRX.has(c) ? (KRX.get(c)[1] === "KQ" ? "코스닥" : "코스피") : "한국 ETF" }); });
  // 전체 상장 종목: 이름이 검색어로 시작하는 것 먼저, 그다음 포함하는 것
  if (KRX.size) { const a = [], b = [], seen = new Set(out.map(x => x.sym));
    KRX.forEach(([n, m], c) => { if (seen.has(c)) return; const ln = n.toLowerCase(); if (ln.startsWith(s) || c.startsWith(s)) a.push({ sym: c, name: n, ex: m === "KQ" ? "코스닥" : "코스피" }); else if (ln.includes(s)) b.push({ sym: c, name: n, ex: m === "KQ" ? "코스닥" : "코스피" }); });
    out.push(...a.sort((x, y) => x.name.length - y.name.length), ...b.slice(0, 20)); }
  Object.entries(US).forEach(([c, n]) => { if (n.toLowerCase().includes(s) || c.toLowerCase().startsWith(s)) out.push({ sym: c.replace("_", "-"), name: n, ex: "미국" }); });
  INDICES.forEach(([c, n, sh]) => { if (n.toLowerCase().includes(s) || sh.toLowerCase().includes(s)) out.push({ sym: c, name: n, ex: "지수·기타" }); });
  if (/^\d{6}$/.test(s) && !out.some(x => x.sym === s)) out.unshift({ sym: s, name: KRX.has(s) ? KRX.get(s)[0] : "종목코드 " + s, ex: "한국" });
  return out.slice(0, 10);
}
function paintSearch(){
  const el = $("#sres"); if (!el) return;
  if (!S.search.trim()) { el.innerHTML = ""; el.className = ""; return; }
  const L = S.sres;
  el.className = "glass sres";
  el.innerHTML = L.length ? L.map((r, i) => `<button class="${i === S.sel ? "on" : ""}" data-go="${esc(r.sym)}"><span><b>${esc(r.name)}</b> <small class="num">${esc(r.sym)}</small></span><small>${esc(r.ex)}</small></button>`).join("") : `<div class="note" style="padding:10px">찾는 중… 영문 이름이나 코드로도 찾아보세요</div>`;
}
function onSearch(v){
  S.search = v; S.sel = 0; S.sres = localSearch(v); paintSearch();
  clearTimeout(sT);
  if (/[a-z]/i.test(v) && v.trim().length >= 2) sT = setTimeout(async () => {
    try { const j = await api({ op: "search", q: v }); if (S.search !== v) return;
      const seen = new Set(S.sres.map(x => x.sym)); S.sres = [...S.sres, ...(j.results || []).filter(r => !seen.has(r.sym)).map(r => ({ ...r, name: nameOf(r.sym, { name: r.name }) }))].slice(0, 10); paintSearch(); } catch (e) {}
  }, 350);
}

// ---------- 로그인 ----------
function authHtml(){
  return `<form class="glass auth" id="auth" onsubmit="return false"><img src="icons/icon-192.png" alt="" width="56" height="56" style="border-radius:16px"><h1>Pulse</h1>
    <p class="note" style="margin:0">Life Hub·Money와 같은 계정으로 로그인하세요.</p>
    <input id="em" type="email" placeholder="이메일" autocomplete="email" autocapitalize="off"><input id="pw" type="password" placeholder="비밀번호" autocomplete="current-password">
    ${S.authErr ? `<p class="err">${esc(S.authErr)}</p>` : ""}<button class="btn primary" data-login>로그인</button></form>`;
}

// ---------- 렌더 · 라우팅 ----------
function route(){
  const m = location.hash.match(/^#\/s\/(.+)$/);
  const p = location.hash.match(/^#\/pf(?:\?add=(.+))?$/);
  if (m) { S.view = "detail"; const s = decodeURIComponent(m[1]); if (S.sym !== s) { S.sym = s; } }
  else if (location.hash.startsWith("#/alerts")) { S.view = "alerts"; const am = location.hash.match(/\?add=(.+)$/); if (am) { S.alEdit = true; S.alSym = decodeURIComponent(am[1]); history.replaceState(null, "", "#/alerts"); } }
  else if (p) { S.view = "pf"; if (p[1]) { S.pfEdit = "new"; S.pfSym = decodeURIComponent(p[1]); history.replaceState(null, "", "#/pf"); } }
  else S.view = "home";
}
function render(){
  const app = $("#app");
  if (!sb) { app.innerHTML = `<div class="wrap"><p class="note">설정(config.js)이 없어요.</p></div>`; return; }
  if (!S.user) { app.innerHTML = `<div class="wrap">${authHtml()}</div>`; return; }
  route();
  app.innerHTML = `<div class="wrap">${S.view === "detail" ? detailHtml() : S.view === "pf" ? pfHtml() : S.view === "alerts" ? alertsHtml() : homeHtml()}</div>`;
  if (S.view === "pf") paintPf();
  if (S.view === "alerts") { paintAlerts(); if (S.alSym) alPick(S.alSym); }
  if (S.view === "home") paintBrief();
  paintSearch();
  if (S.view === "detail") paintDetail();
  document.title = S.view === "detail" ? `${nameOf(S.sym, S.Q[S.sym])} · Pulse` : S.view === "pf" ? "포트폴리오 · Pulse" : S.view === "alerts" ? "가격 알림 · Pulse" : "Pulse";
}
function go(sym){ S.search = ""; S.sres = []; location.hash = sym ? "#/s/" + encodeURIComponent(sym) : "#/"; window.scrollTo(0, 0); }

document.addEventListener("click", async e => {
  const t = e.target;
  const rm = t.closest("[data-rm]"); if (rm) { e.preventDefault(); e.stopPropagation(); toggleWatch(rm.dataset.rm); paintHome(); return; }
  const add = t.closest("[data-add]"); if (add) { toggleWatch(add.dataset.add); paintHome(); return; }
  const g = t.closest("[data-go]"); if (g) { go(g.dataset.go); return; }
  const st = t.closest("[data-star]"); if (st) { toggleWatch(st.dataset.star); const on = S.watch.includes(st.dataset.star); st.classList.toggle("on", on); st.textContent = on ? "★ 관심 종목" : "☆ 관심 종목 담기"; return; }
  const r = t.closest("[data-range]"); if (r) { S.range = r.dataset.range; document.querySelectorAll("[data-range]").forEach(b => b.setAttribute("aria-pressed", b === r)); $("#chart").innerHTML = `<div class="loading">차트를 불러오는 중…</div>`; paintDetail(); return; }
  const ty = t.closest("[data-type]"); if (ty) { S.type = ty.dataset.type; localStorage.setItem("mkt:type", S.type); document.querySelectorAll("[data-type]").forEach(b => b.setAttribute("aria-pressed", b === ty)); const d = S.D[S.sym + "|" + S.range]; if (d) drawChart(d.q); return; }
  if (t.closest("[data-brief]")) { getBrief(); return; }
  if (t.closest("[data-al-new]")) { S.alEdit = true; S.alSym = ""; paintAlerts(); setTimeout(() => $("#al-sym")?.focus(), 30); return; }
  if (t.closest("[data-al-cancel]")) { S.alEdit = false; S.alSym = ""; document.activeElement && document.activeElement.blur(); paintAlerts(); return; }
  if (t.closest("[data-al-save]")) { alSave(); return; }
  const ap = t.closest("[data-al-pick]"); if (ap) { alPick(ap.dataset.alPick); return; }
  const ad = t.closest("[data-al-del]"); if (ad) { S.alerts = S.alerts.filter(a => a.id !== ad.dataset.alDel); await saveAlerts(); render(); return; }
  const ar = t.closest("[data-al-re]"); if (ar) { const a = S.alerts.find(x => x.id === ar.dataset.alRe); if (a) { a.on = true; a.hitAt = null; await saveAlerts(); render(); loadQuotes(); } return; }
  if (t.closest("[data-al-perm]")) { try { await Notification.requestPermission(); } catch (e) {} paintAlerts(); return; }
  if (t.closest("[data-pf-new]")) { S.pfEdit = "new"; S.pfSym = ""; paintPf(); setTimeout(() => { $("#pf-form")?.scrollIntoView({ behavior: "smooth", block: "center" }); $("#pf-sym")?.focus(); }, 30); return; }
  const pe = t.closest("[data-pf-edit]"); if (pe) { S.pfEdit = pe.dataset.pfEdit; paintPf(); setTimeout(() => $("#pf-form")?.scrollIntoView({ behavior: "smooth", block: "center" }), 30); return; }
  const pk = t.closest("[data-pf-pick]"); if (pk) { pfPick(pk.dataset.pfPick); return; }
  if (t.closest("[data-pf-cancel]")) { S.pfEdit = null; S.pfSym = ""; document.activeElement && document.activeElement.blur(); paintPf(); return; }
  if (t.closest("[data-pf-save]")) { pfSave(); return; }
  const pd = t.closest("[data-pf-del]"); if (pd) { const h = S.pf.find(x => x.id === pd.dataset.pfDel); if (h && confirm(`${nameOf(h.sym, S.Q[h.sym])}을(를) 포트폴리오에서 지울까요?`)) { S.pf = S.pf.filter(x => x !== h); S.pfEdit = null; document.activeElement && document.activeElement.blur(); snapAt = 0; await savePf(); pfSnapshot(); paintPf(); } return; }
  if (t.closest("[data-login]")) {
    const { data, error } = await sb.auth.signInWithPassword({ email: $("#em").value.trim(), password: $("#pw").value });
    if (error) { S.authErr = "이메일이나 비밀번호를 확인해 주세요"; render(); return; }
    S.user = data.user; S.authErr = ""; S.watch = readWatch(); S.pf = readPf(); S.alerts = readAlerts(); render(); loadQuotes(); return;
  }
  if (!t.closest(".search")) { if (S.search) { S.search = ""; S.sres = []; const q = $("#q"); if (q) q.value = ""; paintSearch(); } }
});
document.addEventListener("input", e => { if (e.target.id === "q") onSearch(e.target.value); if (e.target.id === "pf-sym") { e.target.dataset.sym = ""; pfSuggest(e.target.value); } if (e.target.id === "al-sym") { e.target.dataset.sym = ""; alSuggest(e.target.value); } });
document.addEventListener("keydown", e => {
  if (e.target.id === "q") {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); S.sel = Math.max(0, Math.min(S.sres.length - 1, S.sel + (e.key === "ArrowDown" ? 1 : -1))); paintSearch(); }
    else if (e.key === "Enter") { const r = S.sres[S.sel]; if (r) go(r.sym); else if (/^[\w.^=-]{1,20}$/.test(S.search.trim())) go(S.search.trim().toUpperCase()); }
    else if (e.key === "Escape") { S.search = ""; e.target.value = ""; paintSearch(); }
    return;
  }
  if (e.target.id === "brief-q" && e.key === "Enter") { e.preventDefault(); getBrief(); return; }
  if (e.key === "/" && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); $("#q")?.focus(); }
});
window.addEventListener("hashchange", () => { render(); if (S.view === "pf" && S.pfSym) pfPick(S.pfSym); });
window.addEventListener("resize", () => { if (S.view === "detail") { const d = S.D[S.sym + "|" + S.range]; if (d) drawChart(d.q); } });

// ---------- 홀로그램 배경: 흐릿한 시세 선 몇 개가 천천히 오른쪽에서 왼쪽으로 흘러가요 (초당 30번, 화면이 안 보이면 멈춤) ----------
function holo(){
  const cv = document.getElementById("holo"); if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = cv.getContext("2d"), dpr = Math.min(1.5, devicePixelRatio || 1);
  let W = 0, H = 0;
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener("resize", size);
  const mk = (y, col, amp, speed) => { const pts = []; let v = 0; for (let i = 0; i < 122; i++) { v += (Math.random() - .48) * amp; v *= .985; pts.push(v); } return { y, col, amp, speed, pts, off: 0 }; };
  const L = [mk(.28, "0,240,255", 9, 18), mk(.52, "255,92,122", 7, 12), mk(.7, "162,107,255", 6, 8), mk(.4, "77,155,255", 5, 24)];
  let last = performance.now(), acc = 0;
  const frame = t => {
    requestAnimationFrame(frame);
    if (document.visibilityState !== "visible") { last = t; return; }
    const dt = Math.min(.1, (t - last) / 1000); last = t; acc += dt; if (acc < 1 / 30) return; const step = acc; acc = 0;
    ctx.clearRect(0, 0, W, H);
    const gap = W / 120;
    for (const l of L) {
      l.off += l.speed * step;
      while (l.off >= gap) { l.off -= gap; l.pts.shift(); const v = l.pts[l.pts.length - 1] + (Math.random() - .48) * l.amp; l.pts.push(v * .985); }
      const base = l.y * H, pulse = .55 + .45 * Math.sin(t / 2400 + l.y * 9);
      ctx.beginPath(); l.pts.forEach((v, i) => { const x = i * gap - l.off, y = base + v; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.strokeStyle = `rgba(${l.col},${.14 * pulse})`; ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = `rgba(${l.col},${.45 * pulse})`; ctx.lineWidth = 1.4; ctx.stroke();
      const lx = (l.pts.length - 1) * gap - l.off, ly = base + l.pts[l.pts.length - 1];
      ctx.fillStyle = `rgba(${l.col},${.55 * pulse})`; ctx.beginPath(); ctx.arc(lx, ly, 2.2, 0, 6.283); ctx.fill();
    }
  };
  requestAnimationFrame(frame);
}
async function boot(){
  holo();
  S.type = localStorage.getItem("mkt:type") || "line";
  if (!sb) return render();
  const { data } = await sb.auth.getSession();
  S.user = data.session ? data.session.user : null;
  S.watch = readWatch(); S.pf = readPf(); S.alerts = readAlerts();
  render();
  if (S.user) loadQuotes();
  setInterval(() => { if (document.visibilityState === "visible" && S.user) { loadQuotes(); const s = $("#sess"); if (s) s.innerHTML = sessions(); if (S.view === "detail" && S.range === "1d") { delete S.D[S.sym + "|1d"]; paintDetail(); } } }, 60e3);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.user && Date.now() - S.at > 60e3) loadQuotes(); });
}
boot();
})();
