(() => {
'use strict';
const P = window.PAGES, $ = id => document.getElementById(id);
const view = $('view'), stage = $('stage'), sizer = $('sizer'), bar = $('bar'), body = document.body;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = () => matchMedia('(hover:none)').matches;

// 页码 → 网址里的名字（#insight 等），可以直接分享某一页
const NAMES = ['cover','contents','about','insight','insight-highlight','kol','kol-highlight-1','kol-highlight-2','content-chinese','content-english','ai-creative','ai-highlight-1','ai-highlight-2','photography','contact'];
const LABEL = ['封面','目录','关于我','洞察与分析','洞察与分析·亮点','达人营销','达人营销·亮点①','达人营销·亮点②','内容创作·中文笔触','内容创作·英文笔触','AI创意生产','AI创意生产·亮点①','AI创意生产·亮点②','摄影作品','联系我'];
// 每一章里的案例页签
const CASES = [[[4,'案例'],[5,'亮点']], [[6,'案例'],[7,'亮点①'],[8,'亮点②']], [[9,'中文笔触'],[10,'英文笔触']], [[11,'案例'],[12,'亮点①'],[13,'亮点②']]];
const TAB = {4:'洞察与分析',6:'达人营销',9:'内容创作',11:'AI创意生产'};
const TOPTABS = P.flatMap((p, i) => p.s.filter(s => s.k === 'ttab').map(s => ({...s, go: i + 1})));
let cur = 0, scale = 1, big = false;
const built = {};

const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.append(e); return e; };
const box = (e, s) => { e.style.cssText += `left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;`; };
const paint = (i, n, s) => { const p = P[n - 1]; i.style.background = `url(img/a${n}.webp) -${s.ax}px -${s.ay}px / ${p.aw}px ${p.ah}px no-repeat`; };
const click = (e, name, fn) => {           // 让元素能点、也能用键盘操作
  e.classList.add('act'); e.setAttribute('role', 'button'); e.tabIndex = 0; e.setAttribute('aria-label', name);
  e.addEventListener('click', fn);
  e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fn(ev); } });
};

/* ---------- 生成一页 ---------- */
const ENTER = new Set(['card','step','scene','pill','brand','funnel','cell','row','phone','frame','screen','browser','zoom','film','note','pola','sketch','contact','btn','stick','line2','flow','down','badge','fphoto','ffront','link','jump','dot']);
function build(n) {
  if (built[n]) return built[n];
  const page = P[n - 1], pg = el('section', 'pg ' + (n > cur ? 'after' : 'before'), stage);
  pg.setAttribute('aria-label', LABEL[n - 1]); built[n] = pg;
  const sr = el('p', 'sr', pg); sr.textContent = page.t;
  if (n === 1) buildCover(pg);
  else { const m = el('img', 'main', pg); m.src = `img/m${n}.webp`; m.alt = ''; }
  let head;
  page.s.forEach(s => {
    if (s.k === 'ttab' || (n === 1 && s.k !== 'photo1')) return;
    const link = s.u !== undefined, e = el(link ? 'a' : 'div', `s k-${s.k}`, pg);
    box(e, s); e.data = s;
    const i = s.k === 'screen' ? null : el('i', '', e);
    if (i) paint(i, n, s);
    if (link) { e.href = page.u[s.u]; e.target = '_blank'; e.rel = 'noopener'; e.setAttribute('aria-label', s.k === 'link' || s.k === 'btn' ? '打开链接（新窗口）' : '查看原作品（新窗口）'); if (s.k === 'jump') { e.tabIndex = -1; e.setAttribute('aria-hidden', 'true'); } }
    e.style.setProperty('--d', Math.round(250 + (s.x * .35 + s.y * .7)));
    if (ENTER.has(s.k)) e.classList.add('in');
    if (s.k === 'head') { head = s; }
    if (head && ['head','caret','mouse'].includes(s.k)) {
      e.style.setProperty('--w', head.w - 20); e.style.setProperty('--n', Math.round(head.w / 24)); e.style.setProperty('--t', head.w * 2.6 + 'ms');
      if (s.k !== 'head') { e.classList.add('t'); if (s.k === 'mouse') head = null; }
    }
    if (s.a) e.style.setProperty('--a', s.a);
    if (s.go) click(e, s.k === 'rtab' ? TAB[s.go] : LABEL[s.go - 1], () => go(s.go));
    if (s.k === 'tag') click(e, n === 2 ? '回到封面' : '返回目录', () => go(n === 2 ? 1 : 2));
    if (s.k === 'tag') e.title = n === 2 ? '回到封面' : '返回目录';
    if (s.k === 'zoom') click(e, '放大查看', () => zoom(n, s, 0));
    if (s.k === 'contact' && s.c) click(e, '复制 ' + s.c, () => copy(s.c));
    if (s.k === 'screen') tablet(e);
    if (s.k === 'phone') hearts(pg, e, s);
    if (s.k === 'stick') drag(e);
    if (s.k === 'pola') { drag(e, () => zoom(n, s, s.a)); e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', '放大照片'); e.addEventListener('keydown', v => v.key === 'Enter' && zoom(n, s, s.a)); }
    if (s.k === 'badge') badge(e);
  });
  if (n > 2) TOPTABS.forEach(s => {        // 顶部三大板块页签
    if (n === s.go || (s.go === 4 && n > 3 && n < 14)) { const e = el('div', 's k-now', pg); box(e, s); e.style.zIndex = 1; paintTab(el('i', '', e), s); return; }
    const e = el('div', 's k-ttab', pg); box(e, s); paintTab(el('i', '', e), s); click(e, LABEL[s.go === 4 ? 3 : s.go - 1], () => go(s.go));
  });
  folders(pg); linkGroups(pg, 'brand', 'scene', (a, b) => b.b.includes(a.b)); linkGroups(pg, 'scene', 'brand', (a, b) => a.b.includes(b.b)); linkGroups(pg, 'sketch', 'pola', (a, b) => a.p === b.p); rows(pg);
  return pg;
}
const paintTab = (i, s) => { const k = {3:0,4:1,14:2}[s.go]; i.style.background = `url(img/tabs.webp) 0 -${k * 100}px / 200px 300px no-repeat`; };

/* ---------- 封面文件夹 ---------- */
function buildCover(pg) {
  const top = el('div', 'top', pg); [14, 33, 51].forEach((x, i) => { const b = el('b', '', top); b.style.left = 2000 + x + 'px'; b.style.animationDelay = i * .25 + 's'; });
  const back = d => `M49 ${137+d}Q49 ${124+d} 57 ${112+d}L94 ${60+d}Q106 ${42+d} 130 ${42+d}H905Q925 ${42+d} 936 ${58+d}L999 ${134+d}H1404Q1432 ${134+d} 1432 ${162+d}V1228Q1432 1240 1420 1240H61Q49 1240 49 1228Z`;
  const svg = (c, d, a, b, id) => `<svg class="${c}" viewBox="0 0 1481 1280"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="${d}" fill="url(#${id})"/></svg>`;
  const f = el('div', '', pg); f.id = 'folder';
  f.innerHTML = svg('f1', back(0), '#c4d1d5', '#aabbbf', 'g1')
    + svg('f2', 'M49 246Q49 214 81 214H131Q163 214 163 182V139Q163 107 195 107H788Q820 107 820 139V182Q820 214 852 214H1400Q1432 214 1432 246V1238H49Z', '#eee9e5', '#d9d3ce', 'g2')
    + svg('f3', 'M49 284Q49 252 81 252H878Q909 252 909 220V193Q909 161 941 161H1310Q1342 161 1342 193V220Q1342 252 1374 252H1400Q1432 252 1432 284V1238H49Z', '#a79e8a', '#857c69', 'g3')
    + '<div id="front">' + svg('f4', back(237), '#c4d1d5', '#aabbbf', 'g4') + '</div>';
  const front = f.querySelector('#front');
  P[0].s.forEach(s => { if (s.k === 'photo1') return; const e = el('div', 's k-' + s.k, front); box(e, {...s, x: s.x - 304, y: s.y - 64.7}); paint(el('i', '', e), 1, s); });
  click(f, '打开作品集', () => { if (pg.classList.contains('open')) return; music(true); pg.classList.add('open'); setTimeout(() => go(2), calm ? 0 : 620); });
}

/* ---------- 各种小互动 ---------- */
function folders(pg) {
  const f = {}; pg.querySelectorAll('.k-fphoto,.k-ffront').forEach(e => (f[e.data.f] ||= []).push(e));
  Object.values(f).forEach(g => {
    const set = v => g.forEach(e => e.classList.toggle('open', v)); g[0].classList.add('peek');
    let t; g.forEach(e => {
      e.addEventListener('pointerenter', v => { if (v.pointerType === 'mouse') { clearTimeout(t); set(true); } });
      e.addEventListener('pointerleave', v => { if (v.pointerType === 'mouse') t = setTimeout(() => set(false), 260); });
    });
    g[0].addEventListener('focus', () => { if (!touch()) set(true); }); g[0].addEventListener('blur', () => set(false));
    g[0].addEventListener('click', v => { if (touch() && !g[0].classList.contains('open')) { v.preventDefault(); set(true); } });   // 手机：先拉出，再点开
    click(g[1], '拉出照片', () => set(touch() ? !g[0].classList.contains('open') : true));
  });
}
function linkGroups(pg, from, to, match) {
  const A = [...pg.querySelectorAll('.k-' + from)], B = [...pg.querySelectorAll('.k-' + to)];
  if (!A.length || !B.length) return;
  A.forEach(a => {
    const on = () => { if (a.data.k === 'scene' && touch()) return; a.classList.add('lit'); B.forEach(b => b.classList.add(match(a.data, b.data) ? 'lit' : 'dim')); };
    const off = () => { a.classList.remove('lit'); B.forEach(b => b.classList.remove('lit', 'dim')); };
    a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off);
    if (from !== 'scene') { a.tabIndex = 0; a.addEventListener('focus', on); a.addEventListener('blur', off); }
  });
}
function rows(pg) {
  const c = [...pg.querySelectorAll('.k-cell')];
  c.forEach(a => { a.addEventListener('pointerenter', () => c.forEach(b => b.classList.add(b.data.r === a.data.r ? 'lit' : 'dim'))); a.addEventListener('pointerleave', () => c.forEach(b => b.classList.remove('lit', 'dim'))); });
}
function drag(e, tap) {                     // 拖动贴纸 / 照片；没移动就算点击
  let ox = 0, oy = 0, st = null;
  e.addEventListener('pointerdown', v => { v.stopPropagation(); st = {x: v.clientX, y: v.clientY, m: 0}; e.setPointerCapture(v.pointerId); e.classList.add('drag'); });
  e.addEventListener('pointermove', v => { if (!st) return; const dx = v.clientX - st.x, dy = v.clientY - st.y; if (Math.hypot(dx, dy) > 5) st.m = 1; if (st.m) e.style.translate = `${ox + dx / scale}px ${oy + dy / scale}px`; });
  const end = v => { if (!st) return; if (st.m) { ox += (v.clientX - st.x) / scale; oy += (v.clientY - st.y) / scale; } else if (v.type === 'pointerup' && tap) tap(); st = null; e.classList.remove('drag'); };
  e.addEventListener('pointerup', end); e.addEventListener('pointercancel', end);
}
function badge(e) {                         // 工牌：拖一下会像真的一样晃
  const i = e.firstChild; let a = 5, v = 0, held = null, run = false;
  const tick = () => { if (!held) { v += -a * .02; v *= .975; a += v; } i.style.transform = `rotate(${a}deg)`; if (held || Math.abs(a) + Math.abs(v) > .03) requestAnimationFrame(tick); else { run = false; i.style.transform = ''; } };
  const start = () => { if (!run && !calm) { run = true; tick(); } };
  e.kick = () => { a = 5; v = 0; start(); };
  e.addEventListener('pointerenter', () => { if (!held && Math.abs(v) < .1) { v += .55; start(); } });
  e.addEventListener('pointerdown', p => { p.stopPropagation(); held = {x: p.clientX, a}; e.setPointerCapture(p.pointerId); start(); });
  e.addEventListener('pointermove', p => { if (held) a = Math.max(-14, Math.min(14, held.a - (p.clientX - held.x) / scale / 9)); });
  ['pointerup', 'pointercancel'].forEach(t => e.addEventListener(t, () => { held = null; }));
}
function tablet(e) {                        // 平板：推文长图可滚动
  const im = el('img', '', e); im.src = 'img/tweet.jpg'; im.alt = 'USC.LIVE 142周年校庆推文长图'; e.tabIndex = 0;
  let auto = !calm, y = 189, dir = 1; ['wheel', 'pointerdown', 'keydown', 'touchstart'].forEach(t => e.addEventListener(t, () => { auto = false; }, {passive: true}));
  im.onload = () => { e.scrollTop = y; };
  let wait = 0; setInterval(() => { if (!auto || cur !== 9 || ++wait < 60) return; y += dir * .5; const max = e.scrollHeight - e.clientHeight; if (y >= max || y <= 0) { dir *= -1; wait = 0; } e.scrollTop = y; }, 33);
}
function hearts(pg, e, s) {
  const x = s.u === 0 ? 1069 : 1294, y = s.u === 0 ? 484 : 424; let t;
  const one = () => { const h = el('div', 'heart', pg); h.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-3 7-10 13z"/></svg>'; h.style.cssText = `left:${x - 10}px;top:${y - 10}px;--x:${Math.random() * 60 - 40}px;--r:${Math.random() * 50 - 25}deg`; setTimeout(() => h.remove(), 1400); };
  if (calm) return;
  e.addEventListener('pointerenter', () => { one(); clearInterval(t); t = setInterval(one, 260); }); e.addEventListener('pointerleave', () => clearInterval(t));
}
function zoom(n, s, rot) {
  const d = $('light').lastElementChild, k = Math.min(innerWidth * .9 / s.w, innerHeight * .86 / s.h, 3.2), p = P[n - 1];
  d.innerHTML = ''; d.style.cssText = `width:${s.w * k}px;height:${s.h * k}px`;
  const i = el('div', '', d); i.style.cssText = `width:100%;height:100%;rotate:${-(rot || 0)}deg;background:url(img/a${n}.webp) -${s.ax * k}px -${s.ay * k}px / ${p.aw * k}px ${p.ah * k}px no-repeat`;
  $('light').hidden = false; $('light').firstElementChild.focus({preventScroll: true});
}
$('light').addEventListener('click', () => { $('light').hidden = true; });
let tt; const toast = m => { $('toast').textContent = m; $('toast').classList.add('show'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('show'), 1800); };
async function copy(t) {
  try { await navigator.clipboard.writeText(t); toast('已复制：' + t); } catch {
    const a = el('textarea', 'sr', body); a.value = t; a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); toast(ok ? '已复制：' + t : t);
  }
}

/* ---------- 翻页 ---------- */
const load = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(r); i.src = src; });
const ready = {}; const fetchPage = n => ready[n] ||= Promise.all([load(`img/a${n}.webp`), n > 1 && load(`img/m${n}.webp`), n > 2 && load('img/tabs.webp')]);
let want = 0;
async function go(n) {
  if (n < 1 || n > 15 || n === want) return; want = n;
  if (location.hash.slice(1) !== NAMES[n - 1]) location.hash = NAMES[n - 1];
  await fetchPage(n); if (want !== n) return;
  const old = built[cur], pg = build(n); pg.classList.remove('before', 'after', 'open'); pg.classList.add(n > cur ? 'after' : 'before'); pg.offsetWidth;
  if (old) { old.classList.remove('on'); old.classList.add(n > cur ? 'before' : 'after'); }
  cur = n; pg.classList.remove('before', 'after'); pg.classList.add('on');
  view.style.backgroundColor = P[n - 1].bg; body.classList.toggle('cover', n === 1); body.dataset.page = n;
  const ch = CASES.find(c => c.some(x => x[0] === n)); $('cases').replaceChildren(...(ch || []).map(([k, t]) => { const b = el('button'); b.type = 'button'; b.textContent = t; if (k === n) b.setAttribute('aria-current', 'page'); b.onclick = () => go(k); return b; }));
  $('home').disabled = n === 2; $('next').disabled = n === 15; if (big) view.scrollTo(0, 0);
  const bd = pg.querySelector('.k-badge'); if (bd) setTimeout(bd.kick, 500);
  document.title = n === 1 ? '路宇同 Sarah 个人作品集 2027' : LABEL[n - 1] + ' · 路宇同 Sarah 个人作品集';
  [n + 1, n - 1].forEach(k => k > 0 && k < 16 && fetchPage(k)); layout();
}
function layout() {
  const w = innerWidth, h = innerHeight; const fit = Math.min(w / 1440, h / 810), small = fit < .62;
  const k = small && big ? fit * 2.4 : fit; scale = k; const W = 1440 * k, H = 810 * k;
  sizer.style.cssText = `width:${W}px;height:${H}px;left:${Math.max(0, (w - W) / 2)}px;top:${Math.max(0, (h - H) / (small ? 2.6 : 2))}px`;
  stage.style.transform = `scale(${k})`; body.classList.toggle('small', small); view.classList.toggle('big', small && big);
  if (!small) { bar.style.left = (w - W) / 2 + 80 * k + 'px'; bar.style.top = (h - H) / 2 + 770 * k - 17 + 'px'; }
  document.documentElement.style.setProperty('--sh', H + 'px');
}
addEventListener('resize', layout);
addEventListener('hashchange', () => { const i = NAMES.indexOf(location.hash.slice(1)); if (i >= 0) go(i + 1); });
$('home').onclick = () => go(2); $('prev').onclick = () => go(cur - 1); $('next').onclick = () => go(cur + 1);
$('big').onclick = () => { big = !big; $('big').textContent = big ? '缩小' : '放大'; layout(); };
addEventListener('keydown', e => {
  if (!$('light').hidden) { if (e.key === 'Escape') $('light').hidden = true; return; }
  if (e.target.closest?.('.k-screen') && e.key.startsWith('Arrow')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') cur === 1 ? $('folder').click() : go(cur + 1);
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(cur - 1);
  if (e.key === 'Escape' && cur > 2) go(2);
});
let sx = null; view.addEventListener('touchstart', e => { sx = e.touches.length === 1 && !big ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, {passive: true});
view.addEventListener('touchend', e => { if (!sx || cur === 1 || e.target.closest('.k-pola,.k-stick,.k-badge,.k-screen')) return; const t = e.changedTouches[0], dx = t.clientX - sx[0], dy = t.clientY - sx[1]; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) go(cur + (dx < 0 ? 1 : -1)); }, {passive: true});

/* ---------- 背景音乐（浏览器要求先点一下才能出声） ---------- */
const au = $('bgm'); let fade, touched = false;
function music(on) {
  clearInterval(fade); touched = true;
  if (on) { if (au.paused) au.volume = 0; au.play().then(() => { fade = setInterval(() => { au.volume = Math.min(.4, au.volume + .02); if (au.volume >= .4) clearInterval(fade); }, 60); }).catch(() => {}); }
  else au.pause();
}
const sync = () => { const p = !au.paused; body.classList.toggle('playing', p); $('play').setAttribute('aria-pressed', p); $('play').setAttribute('aria-label', p ? '暂停背景音乐' : '播放背景音乐'); };
au.addEventListener('play', sync); au.addEventListener('pause', sync);
$('play').onclick = () => music(au.paused);
addEventListener('click', e => { if (!touched && !e.target.closest('#music,a')) music(true); });   // 从分享链接直接进内页时，第一次点击开始播放

layout(); go(Math.max(1, NAMES.indexOf(location.hash.slice(1)) + 1));
})();
