// 皮皮天堂 掛機腳本主程式（由 pipi-autologin.user.js 載入器每次開頁自動從 GitHub 下載執行）
const CORE_VERSION = '8.3.7';
(function () {
  'use strict';
  // 手機中控：大資料（統計、紀錄）在中轉站是分段存的，讀的時候自動拼回完整一份
  try { if (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version === 'phone' && typeof window.GM_getValue === 'function' && !window.__pipiPart) {
    const raw = window.GM_getValue, pc = {}; window.__pipiPart = 1;
    window.GM_getValue = (k, d) => { const v = raw(k, d); if (!v || typeof v !== 'object' || !v.__parts) return v;
      const c = pc[k]; if (c && c.id === v.id) return JSON.parse(c.s);
      let t = ''; for (let i = 0; i < v.__parts; i++) { const p = raw(k + '~' + i, null); if (typeof p !== 'string' || !p.startsWith(v.id + '|')) return c ? JSON.parse(c.s) : d; t += p.slice(v.id.length + 1); }
      if (t.length !== v.len) return c ? JSON.parse(c.s) : d; pc[k] = { id: v.id, s: t }; return JSON.parse(t); };
  } } catch (e) {}

  // ════════ 全部停止／開啟（5 個視窗共用）════════
  // paused: false＝正常｜'script'＝停止腳本（遊戲 ATS 照跑）｜'hunt'＝停止掛機（連遊戲 ATS 也停，方便手動調整角色）
  // 背景視窗也照常跑畫面：Chrome 對被蓋住的視窗會停掉畫面更新(requestAnimationFrame)並回報「隱藏」，
  // 遊戲因此在背景載入不完（找不到 ATS 按鈕）。這裡讓遊戲以為視窗一直看得到，並用 Worker 代替畫面更新的節拍。
  try {
    if (!/pipiConsole=1/.test(location.search) && !document.getElementById('pipiBgFix')) {
      const sc = document.createElement('script'); sc.id = 'pipiBgFix';
      sc.textContent = '(' + function () {
        if (window.__pipiBg) return; window.__pipiBg = 1;
        var d = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState'), real = function () { try { return d.get.call(document); } catch (e) { return 'visible'; } };
        try { Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'visible'; } }); Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return false; } }); } catch (e) {}
        var stop = function (e) { e.stopImmediatePropagation(); };
        document.addEventListener('visibilitychange', stop, true); window.addEventListener('visibilitychange', stop, true);
        var nraf = window.requestAnimationFrame.bind(window), ncaf = window.cancelAnimationFrame.bind(window), q = new Map(), id = 1;
        window.requestAnimationFrame = function (cb) { var my = id++, nid = nraf(function (t) { if (q.delete(my)) cb(t); }); q.set(my, [cb, nid]); return my; };
        window.cancelAnimationFrame = function (my) { var e = q.get(my); if (e) { q.delete(my); ncaf(e[1]); } };
        try {
          var w = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},50)'], { type: 'text/javascript' })));
          w.onmessage = function () { if (window.__pipiT) window.__pipiT(); if (real() === 'visible' || !q.size) return; var run = Array.from(q); q.clear(); var t = performance.now(); run.forEach(function (e) { ncaf(e[1][1]); try { e[1][0](t); } catch (err) { console.error(err); } }); };
        } catch (e) {}
        try {   // 被蓋住的視窗不會收到「大小改變／看得到了」的通知，遊戲的地圖就一直停在「正在載入地形」。叫醒時代為通知
          var hid = function () { return real() !== 'visible'; }, H = document.documentElement, all = [], D = { ro: 0, io: 0, dec: 0, decP: 0, bmp: 0, bmpP: 0, syn: 0, err: '' };
          var box = function (t) { var r = t.getBoundingClientRect ? t.getBoundingClientRect() : { width: 0, height: 0 }; return [t.clientWidth || Math.round(r.width) || 0, t.clientHeight || Math.round(r.height) || 0, r]; };
          var mk = function (N, kind) { var S = class extends N { constructor(cb, o) { super(cb, o); this.__c = cb; this.__t = new Map(); D[kind]++; all.push(new WeakRef(this)); } observe(t, o) { this.__t.set(t, ''); return super.observe(t, o); } unobserve(t) { this.__t.delete(t); return super.unobserve(t); } disconnect() { this.__t.clear(); return super.disconnect(); } }; S.prototype.__k = kind; return S; };
          if (window.ResizeObserver) window.ResizeObserver = mk(window.ResizeObserver, 'ro');
          if (window.IntersectionObserver) window.IntersectionObserver = mk(window.IntersectionObserver, 'io');
          var wake = function () { all = all.filter(function (w) { return w.deref(); }); all.forEach(function (w) { var o = w.deref(); if (!o || !o.__t.size) return; var E = []; o.__t.forEach(function (last, t) { if (!t.isConnected) return; var b = box(t), k = b[0] + 'x' + b[1]; if (k === last) return; o.__t.set(t, k); var sz = [{ inlineSize: b[0], blockSize: b[1] }]; E.push(o.__k === 'ro' ? { target: t, contentRect: new DOMRect(0, 0, b[0], b[1]), contentBoxSize: sz, borderBoxSize: [{ inlineSize: b[2].width, blockSize: b[2].height }], devicePixelContentBoxSize: [{ inlineSize: Math.round(b[0] * devicePixelRatio), blockSize: Math.round(b[1] * devicePixelRatio) }] } : { target: t, isIntersecting: b[0] > 0 && b[1] > 0, intersectionRatio: b[0] > 0 ? 1 : 0, boundingClientRect: b[2], intersectionRect: b[2], rootBounds: null, time: performance.now() }); }); if (E.length) { D.syn += E.length; try { o.__c.call(o, E, o); } catch (e) { D.err = String(e).slice(0, 120); } } }); };
          var nd = HTMLImageElement.prototype.decode; HTMLImageElement.prototype.decode = function () { var im = this; D.dec++; if (!hid()) return nd.call(im); D.decP++; return new Promise(function (ok, no) { var n = 0, f = function () { if (im.complete) { D.decP--; im.naturalWidth ? ok() : no(new DOMException('decode', 'EncodingError')); } else if (++n > 300) { D.decP--; no(new DOMException('decode', 'EncodingError')); } else setTimeout(f, 60); }; f(); }); };
          var nb = window.createImageBitmap; if (nb) window.createImageBitmap = function () { D.bmp++; D.bmpP++; var p = nb.apply(window, arguments); p.then(function () { D.bmpP--; }, function () { D.bmpP--; }); return p; };
          var tm = new Map(), ic = new Map(), nST = window.setTimeout.bind(window), nCT = window.clearTimeout.bind(window), nSI = window.setInterval.bind(window), nCI = window.clearInterval.bind(window); D.tm = 0;
          var fire = function (id, by) { var e = tm.get(id); if (!e) return; if (e.iv == null) { tm.delete(id); if (by) nCT(id); } else e.t = performance.now() + Math.max(e.iv, 10); if (by) D.tm++; e.f.apply(window, e.a); };
          window.setTimeout = function (f, ms) { if (typeof f !== 'function') return nST.apply(window, arguments); var id = nST(function () { fire(id, 0); }, ms); tm.set(id, { t: performance.now() + (+ms || 0), f: f, a: [].slice.call(arguments, 2) }); return id; };
          window.setInterval = function (f, ms) { if (typeof f !== 'function') return nSI.apply(window, arguments); var id = nSI(function () { fire(id, 0); }, ms); tm.set(id, { t: performance.now() + (+ms || 0), f: f, a: [].slice.call(arguments, 2), iv: +ms || 0 }); return id; };
          window.clearTimeout = function (id) { tm.delete(id); nCT(id); }; window.clearInterval = function (id) { tm.delete(id); nCI(id); };
          if (window.requestIdleCallback) { var nR = window.requestIdleCallback.bind(window), nK = window.cancelIdleCallback.bind(window); window.requestIdleCallback = function (f, o) { var id = nR(function (d) { if (ic.delete(id)) f(d); }, o); ic.set(id, f); return id; }; window.cancelIdleCallback = function (id) { ic.delete(id); nK(id); }; }
          var tk = 0; window.__pipiT = function () { if (H.getAttribute('data-pipi-wake') !== '1') return; tk++; if (hid()) { var now = performance.now(); Array.from(tm).forEach(function (x) { if (x[1].t <= now && tm.has(x[0])) try { fire(x[0], 1); } catch (e) { console.error(e); } }); Array.from(ic).forEach(function (x) { if (!ic.delete(x[0])) return; nK(x[0]); var t1 = performance.now(); try { x[1]({ didTimeout: false, timeRemaining: function () { return Math.max(0, 20 - (performance.now() - t1)); } }); } catch (e) { console.error(e); } }); if (tk % 8 === 0) wake(); if (tk % 2 === 0) try { var T = window.ER_NATIVE_TERRAIN, P = window.erWorldProjection, fd = document.querySelector('.battlefield'), wd = P && P.world && P.world(); if (window.erRenderCompanionMotion) window.erRenderCompanionMotion(); if (T && fd && wd && wd.kind === 'native') { var ns = (H.classList.contains('er-mobile') ? 54 * (window.erDpvS || 1) : 90) * 1.2 / 64, cam = P.camera(), ge = { width: fd.clientWidth, height: fd.clientHeight, nativeScale: ns, pitch: 24 * ns }; if (ge.width && ge.height) { if (T.setWorld) T.setWorld(wd); if (window.erRenderWorldNpcs) window.erRenderWorldNpcs(cam, ge); T.paint(cam, ge, [], false); D.pt = (D.pt || 0) + 1; D.rd = T.ready && T.ready() ? 1 : 0; } } } catch (e) { D.err = String(e).slice(0, 160); } } if (tk % 8 === 0) H.setAttribute('data-pipi-bg', JSON.stringify(Object.assign({ hid: hid() ? 1 : 0, raf: q.size, tmq: tm.size, icq: ic.size }, D))); };
        } catch (e) { document.documentElement.setAttribute('data-pipi-bg', 'ERR ' + e); }
      } + ')();';
      (document.head || document.documentElement).appendChild(sc);
    }
  } catch (e) {}
  // 計時器改由 Worker 代打：Chrome 會把被蓋住／背景視窗的計時器壓到一分鐘才醒一次，Worker 不受這個限制
  const _wsi = window.setInterval.bind(window), _wst = window.setTimeout.bind(window);
  const _wcb = new Map(); let _wid = 1e9, _wk = null;
  const _wkDown = () => { if (!_wk) return; _wk = null; for (const [, c] of _wcb) c[1] ? _wst(c[0], c[2]) : _wsi(c[0], c[2]); _wcb.clear(); };
  try {
    const src = 'const T={};onmessage=e=>{const[c,id,ms]=e.data;if(c==="t")T[id]=setTimeout(()=>{delete T[id];postMessage(id)},ms);else if(c==="i")T[id]=setInterval(()=>postMessage(id),ms);else{clearTimeout(T[id]);clearInterval(T[id]);delete T[id]}}';
    _wk = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    _wk.onmessage = e => { const c = _wcb.get(e.data); if (!c) return; if (c[1]) _wcb.delete(e.data); try { c[0](); } catch (err) { console.error('[pipi]', err); } };
    _wk.onerror = _wkDown;
  } catch (e) { _wk = null; }
  const _reg = (fn, ms, once) => { const id = _wid++; _wcb.set(id, [fn, once, ms || 0]); _wk.postMessage([once ? 't' : 'i', id, ms || 0]); return id; };
  // 手指／滑鼠按著的時候先不重畫：畫面在按下和放開之間被換掉，那一下點擊會不見（手機上最明顯）
  let _pd = 0; try { const dn = () => { _pd = Date.now(); }, up = () => { _pd = 0; }; ['pointerdown', 'touchstart', 'mousedown'].forEach(t => window.addEventListener(t, dn, { capture: true, passive: true })); ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'mouseup'].forEach(t => window.addEventListener(t, up, { capture: true, passive: true })); } catch (e) {}
  const _held = () => _pd && Date.now() - _pd < 3000;
  const _si = (fn, ms) => { const g = () => { if (_held()) return; return fn(); }; return _wk ? _reg(g, ms, false) : _wsi(g, ms); }, _st = (fn, ms) => _wk ? _reg(fn, ms, true) : _wst(fn, ms);
  const _clr = id => { if (id >= 1e9) { _wcb.delete(id); if (_wk) _wk.postMessage(['c', id]); } else { window.clearInterval(id); window.clearTimeout(id); } };
  const clearInterval = _clr, clearTimeout = _clr;
  // 保險：Worker 如果沒在跳（被瀏覽器停掉），改回一般計時器，免得整個腳本停擺
  if (_wk) { let _wkBeat = Date.now(); _reg(() => { _wkBeat = Date.now(); }, 1000, false); _wsi(() => { if (_wk && Date.now() - _wkBeat > 8000) _wkDown(); }, 4000); }
  let PAUSE = GM_getValue('paused', false) || false; if (PAUSE === true) PAUSE = 'script';
  // 有任何一個視窗載到更新的版本 → 其他視窗 1 分鐘內自動重整換新版（不用等每小時重整）
  {
    const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
    const latest = GM_getValue('latestVer', '0.0.0');
    if (cmp(CORE_VERSION, latest) > 0) GM_setValue('latestVer', CORE_VERSION);
    const ISCON = /[?&]pipiConsole=1/.test(location.search), PHONE = typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version === 'phone';
    let lastAct = Date.now(); if (ISCON) ['pointerdown', 'keydown', 'wheel', 'touchmove', 'input'].forEach(e => window.addEventListener(e, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
    if (PHONE) _si(async () => {   // 手機：自己每 5 分鐘看一次 GitHub 有沒有新版（只抓檔頭幾百字）
      try { const t = await fetch('https://raw.githubusercontent.com/xsos32-design/pipi-script/main/pipi-core.js?v=' + Math.floor(Date.now() / 60000), { headers: { Range: 'bytes=0-400' } }).then(r => r.text()); const v = (t.match(/CORE_VERSION = '([\d.]+)'/) || [])[1]; if (v && cmp(v, GM_getValue('latestVer', '0.0.0')) > 0) GM_setValue('latestVer', v); } catch (e) {} }, 5 * 60000);
    const doUpdate = async l => {   // 自動更新：記住目前在看哪一頁，更新後回到同一個地方
      if (Date.now() - (+sessionStorage.getItem('pipiVerReload') || 0) < 10 * 60000) return; sessionStorage.setItem('pipiVerReload', Date.now());
      try { if (ISCON) sessionStorage.setItem('pipiRestore', JSON.stringify(window.__pipiState ? window.__pipiState() : { y: window.scrollY })); } catch (e) {}
      if (PHONE) { try { const t = await fetch('https://raw.githubusercontent.com/xsos32-design/pipi-script/main/pipi-core.js?t=' + Date.now()).then(r => r.text()); const v = (t.match(/CORE_VERSION = '([\d.]+)'/) || [])[1]; if (!v || cmp(v, CORE_VERSION) <= 0) return; const C = await caches.open('pipi'); await C.put('/_c/core', new Response(t)); } catch (e) { return; } }
      location.reload(); };
    _si(() => { if (PAUSE && !ISCON) return; const l = GM_getValue('latestVer', '0.0.0'); if (!(cmp(l, CORE_VERSION) > 0)) return;
      if (ISCON && !document.hidden) {   // 中控正在看：等你停手 15 秒、沒有開著視窗或打字時，自己更新（不用按）
        const busy = Date.now() - lastAct < 15000 || ['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement || {}).tagName) || document.getElementById('pcBag') || document.querySelector('.ru-wrap') || document.getElementById('v3Guide') || (document.getElementById('v3Db') || { style: { display: 'none' } }).style.display !== 'none';
        let b = document.getElementById('pipiNewVer'); if (!b) { b = document.createElement('div'); b.id = 'pipiNewVer'; b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(78px + env(safe-area-inset-bottom,0px));z-index:2147483647;background:#261b13;color:#ffe9c4;border:1px solid #c98a3b;padding:9px 16px;font-weight:600;border-radius:20px;box-shadow:0 4px 14px rgba(0,0,0,.5);font-size:13.5px;font-family:-apple-system,"PingFang TC",sans-serif;cursor:pointer;white-space:nowrap'; b.onclick = () => { sessionStorage.removeItem('pipiVerReload'); doUpdate(l); }; document.documentElement.appendChild(b); }
        b.textContent = busy ? '有新版 v' + l + '，停手 15 秒後自動更新' : '正在更新到 v' + l + '…';
        if (!busy) doUpdate(l); return; }
      doUpdate(l); }, ISCON ? 5000 : 60000);
  }
  const CONSOLE_ONLY = /[?&]pipiConsole=1/.test(location.search);
  if (!CONSOLE_ONLY && location.hostname === 'pipilineage.com' && location.pathname !== '/') return;   // 只有遊戲首頁才當遊戲視窗（開 robots.txt 之類的頁面不要搶角色）   // 中控分頁：只顯示控制台，不登入、不跑遊戲流程
  let DEAD = false;   // 同一組被另一個比較晚開的視窗接手了：這個視窗停手，不再互踢
  let ruiUntil = 0;   // 中控「遠端操作」進行中：自動化先安靜，免得把你開的視窗關掉
  const setInterval = (fn, ms) => _si(() => { if (!PAUSE && !CONSOLE_ONLY && !DEAD && Date.now() > ruiUntil) return fn(); }, ms);   // 停止時所有定時工作都不做事（不用重整頁面）
  const setTimeout = (fn, ms) => _st(() => { if (!PAUSE && !CONSOLE_ONLY && !DEAD && Date.now() > ruiUntil) return fn(); }, ms);
  {
    const root = document.body || document.documentElement;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap';
    // 所有按鈕收進一顆小小的「☰」，平常不擋遊戲畫面
    const mb = document.createElement('button'); mb.id = 'pipiMB'; mb.textContent = '☰';
    if (location.hostname !== 'pipilineage.com' || /[?&]pipiConsole=1/.test(location.search)) { const hs = document.createElement('style'); hs.textContent = '#pipiMB,#pipiMenu{display:none!important}'; document.documentElement.appendChild(hs); }   // 手機中控頁不需要這顆選單鈕，會擋到標題
    mb.style.cssText = 'position:fixed;left:2px;top:calc(2px + env(safe-area-inset-top,0px));z-index:2147483647;padding:3px 8px;border-radius:8px;border:0;font:bold 12px sans-serif;cursor:pointer;color:#fff;background:#333;opacity:.8';
    const menu = document.createElement('div'); menu.id = 'pipiMenu';
    menu.style.cssText = 'position:fixed;left:2px;top:calc(28px + env(safe-area-inset-top,0px));z-index:2147483647;display:none;flex-direction:column;align-items:flex-start;gap:6px;padding:8px;border-radius:10px;background:rgba(11,15,20,.95);border:1px solid #1b3554;max-width:92vw';
    // 選單不要擋遊戲：點選單以外的地方就收起來、15 秒沒動也自己收、右上有 ✕
    let menuT = 0; const menuHide = () => { menu.style.display = 'none'; };
    mb.onclick = () => { const open = menu.style.display === 'none'; menu.style.display = open ? 'flex' : 'none'; clearTimeout(menuT); if (open) menuT = _st(menuHide, 15000); };
    document.addEventListener('pointerdown', e => { if (menu.style.display === 'none') return; if (menu.contains(e.target)) { clearTimeout(menuT); menuT = _st(menuHide, 15000); return; } if (e.target !== mb) menuHide(); }, true);
    const mx = document.createElement('button'); mx.textContent = '✕ 收起選單'; mx.style.cssText = 'align-self:flex-end;padding:4px 10px;border:1px solid #1b3554;border-radius:6px;background:#101a2e;color:#d9f7ff;font:bold 12px sans-serif;cursor:pointer'; mx.onclick = menuHide;
    root.appendChild(mb); root.appendChild(menu); menu.appendChild(mx); menu.appendChild(wrap);
    _si(() => {   // ☰ 上直接顯示幾組在掛機
      try { const hb = GM_getValue('hb', {}) || {}, now = Date.now(); const ok = Object.keys(hb).filter(k => now - hb[k][0] < 60000 && /✅/.test(hb[k][1])).length;
        mb.textContent = PAUSE ? '☰ ⏸' : `☰ ${ok}/5`; mb.style.background = PAUSE ? '#9b1c1c' : ok >= 5 ? '#0a8f62' : '#b35c00'; } catch (e) {}
    }, 4000);
    const tag = document.createElement('div');
    tag.style.cssText = 'position:fixed;left:0;right:0;top:0;padding-top:env(safe-area-inset-top,0px);z-index:2147483646;background:rgba(155,28,28,.9);color:#fff;font:bold 13px sans-serif;text-align:center;pointer-events:none;display:none';
    root.appendChild(tag);
    const mk = (txt, bg, fn) => { const b = document.createElement('button'); b.textContent = txt; b.style.cssText = 'padding:6px 10px;border-radius:8px;border:0;font:bold 13px sans-serif;cursor:pointer;color:#fff;background:' + bg; b.onclick = fn; wrap.appendChild(b); };
    const stopAts = () => { let n = 0; const t = _si(() => {   // 按遊戲右下的「停止」把 ATS 停掉
      const b = [...document.querySelectorAll('button.mobile-ats')].find(x => x.getClientRects().length && (/^停止$/.test((x.innerText || '').trim()) || x.dataset.running === 'true'));
      if (b) { b.click(); clearInterval(t); } else if (++n > 5) clearInterval(t);
    }, 1000); };
    const paint = () => {
      wrap.innerHTML = '';
      if (PAUSE) {
        mk('▶ 全部開啟（腳本＋掛機）', '#0a8f62', () => { GM_setValue('paused', false); });
        tag.textContent = PAUSE === 'hunt' ? '⏹ 已全部停止掛機（ATS 已停、腳本不動作，可以手動調整角色）' : '⏸ 已全部停止腳本（遊戲 ATS 照常，腳本不動作）';
        tag.style.display = CONSOLE_ONLY || location.hostname !== 'pipilineage.com' ? 'none' : '';   // 中控不顯示紅條（會蓋住標題），改寫在標題下面
      } else {
        const sure = (b, txt, fn) => { if (b.dataset.sure) { fn(); return; } b.dataset.sure = 1; const o = b.textContent; b.textContent = txt; _st(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = o; } }, 4000); };   // 按兩次才生效，避免誤觸
        mk('⏸ 停止腳本', '#9b1c1c', e => sure(e.currentTarget, '再按一次：5 組都停止腳本', () => GM_setValue('paused', 'script')));
        mk('⏹ 停止掛機', '#5a1a3a', e => sure(e.currentTarget, '再按一次：5 組都停止掛機', () => GM_setValue('paused', 'hunt')));
        tag.style.display = 'none';
      }
    };
    paint();
    const loadedPaused = !!PAUSE;
    // 任何一個視窗按了 → 全部視窗 2 秒內跟著切換
    _si(() => {
      let v = GM_getValue('paused', false) || false; if (v === true) v = 'script';
      if (v === PAUSE) return;
      const was = PAUSE; PAUSE = v;
      if (!v) { sessionStorage.setItem('pipiRetry', '0'); location.reload(); return; }   // 開啟：重整，從頭跑登入／ATS／寵物流程
      if (v === 'hunt' && was !== 'hunt') stopAts();
      paint();
    }, 2000);
    if (loadedPaused && !CONSOLE_ONLY) return;   // 停止狀態下開的頁面：腳本完全不啟動
  }

  // 密碼不寫在腳本裡：請用 Tampermonkey 選單「🔑 設定共用密碼」輸入一次（存在你自己的瀏覽器，更新腳本不會洗掉）
  const PASSWORD = GM_getValue('pw', '');

  const RELOAD_HOURS = 1;          // 幾小時重整一次
  const SLOTS = 5;                 // 幾組帳號
  const EXPORT_HOURS = 6;          // 每幾小時自動匯出一次紀錄（由第 1 組分頁負責）
  const RETRY_MIN = 3;             // 流程卡住時，幾分鐘後提早重整再試
  const MAX_RETRY = 3;             // 同一小時內最多提早重試幾次
  // 回到村莊／死亡時自動傳送：依角色等級挑「適合等級降兩階」的地圖（怪物平均等級 ≈ 角色等級 −10～−15，且角色防禦達到地圖建議防禦）
  const AVOID = { test: n => /伊娃王國/.test(n) || tpWalk(n) };   // 不要自動傳送去的地圖（含傳送清單沒有、只能走路去的）
  // 遊戲傳送清單上的「建議防禦」（2026-12-14 抄下）
  const ZONE_AC = {"隱藏之谷": -13, "妖精森林（狩獵區）": -9, "說話的成長之島": -14, "說話之島－北島": -16, "說話之島（狩獵區）": -21, "風木": -26, "古魯丁": -28, "正義神殿": -28, "邪惡神殿": -28, "肯特": -28, "食屍地": -28, "伊娃王國": -29, "污染的祝福之地": -30, "妖魔森林": -32, "海音（狩獵區）": -32, "銀騎士地區": -32, "鏡子森林": -32, "龍之谷": -33, "艾爾摩激戰地": -35, "國境要塞": -35, "歐瑞": -35, "風木沙漠": -36, "被遺棄者之地": -39, "奇岩（狩獵區）": -40, "帕塔拉希村莊": -40, "夢幻之島": -42, "亞丁原野": -43, "火龍窟": -47, "黃昏山脈": -48, "遺忘之島": -49, "風龍窟": -50, "眠龍洞穴1樓": -10, "眠龍洞穴2樓": -15, "眠龍洞穴3樓": -21, "沙漠地監1樓": -14, "沙漠地監2樓": -22, "沙漠地監3樓": -22, "沙漠地監4樓": -30, "古魯丁地監1樓": -16, "古魯丁地監2樓": -22, "古魯丁地監3樓": -22, "古魯丁地監4樓": -23, "古魯丁地監5樓": -23, "古魯丁地監6樓": -30, "古魯丁地監7樓": -30, "奇岩地監1樓": -16, "奇岩地監2樓": -17, "奇岩地監3樓": -21, "奇岩地監4樓": -27, "說話之島地監1樓": -21, "說話之島地監2樓": -16, "螞蟻洞窟地監1樓": -20, "螞蟻洞窟地監2樓": -20, "海音地監1樓": -22, "海音地監2樓": -22, "海音地監3樓": -22, "龍之谷地監1樓": -29, "龍之谷地監2樓": -30, "龍之谷地監3樓": -35, "龍之谷地監4樓": -37, "龍之谷地監5樓": -41, "龍之谷地監6樓": -41, "水晶洞穴1樓": -35, "水晶洞穴2樓": -35, "水晶洞穴3樓": -32, "象牙塔4樓": -35};
  // 數字＝該地圖怪物平均等級（遊戲內掉落查詢資料）
  const ZONE_LV = {"龍之谷": 26, "遺忘之島": 44, "傲慢之塔5樓": 56, "傲慢之塔7樓": 56, "傲慢之塔8樓": 56, "傲慢之塔9樓": 56, "傲慢之塔10樓": 57, "團結地監 : 深淵": 54, "龍之谷地監2樓": 28, "龍之谷地監3樓": 29, "龍之谷地監4樓": 30, "龍之谷地監5樓": 36, "火龍窟": 41, "古魯丁地監3樓": 24, "古魯丁地監7樓": 22, "污染的祝福之地": 10, "國境要塞": 26, "艾爾摩激戰地": 16, "說話之島（狩獵區）": 8, "說話之島地監1樓": 10, "沙漠地監1樓": 9, "銀騎士地區": 12, "古魯丁地監1樓": 9, "風木": 13, "說話之島－北島": 7, "風木沙漠": 14, "眠龍洞穴1樓": 6, "眠龍洞穴2樓": 9, "肯特": 12, "奇岩（狩獵區）": 19, "歐瑞": 14, "邪惡神殿": 13, "隱藏之谷": 6, "古魯丁": 12, "食屍地": 12, "亞丁原野": 40, "龍之谷地監1樓": 24, "古魯丁地監6樓": 21, "說話之島地監2樓": 14, "沙漠地監3樓": 15, "古魯丁地監5樓": 16, "古魯丁地監2樓": 14, "古魯丁地監4樓": 15, "水晶洞穴3樓": 28, "海音（狩獵區）": 20, "鏡子森林": 24, "伊娃王國": 11, "夢幻之島": 39, "妖魔森林": 18, "奇岩地監4樓": 22, "眠龍洞穴3樓": 12, "奇岩地監1樓": 14, "奇岩地監2樓": 14, "奇岩地監3樓": 15, "被遺棄者之地": 37, "象牙塔8樓": 46, "象牙塔6樓": 43, "象牙塔7樓": 43, "象牙塔4樓": 31, "象牙塔5樓": 31, "沙漠地監2樓": 15, "龍之谷地監6樓": 38, "沙漠地監4樓": 25, "正義神殿": 21, "風龍窟": 44, "風龍區": 44, "妖精森林（狩獵區）": 6, "水晶洞穴1樓": 28, "水晶洞穴2樓": 28, "說話之島": 51, "螞蟻洞窟地監1樓": 16, "螞蟻洞窟地監2樓": 16, "黃昏山脈": 49, "傲慢之塔3樓": 55, "傲慢之塔4樓": 55, "海音地監1樓": 17, "海音地監2樓": 17, "海音地監3樓": 17, "傲慢之塔2樓": 55};
  Object.assign(ZONE_LV, { '暗影神殿1樓': 43, '暗影神殿2樓': 46 }); Object.assign(ZONE_AC, { '象牙塔8樓': -45, '傲慢之塔10樓': -58 });
  // 遊戲傳送清單（2026-12-30 從遊戲讀的）：[名稱, 建議防禦, 天幣, 地區, 1＝還沒開放, 限時幾分鐘, 線上人數, 離線人數]；之後每 6 小時和改版後自動重讀，存在 tpAll
  const TP0 = [["新人修練場",null,20,"新手區",0,0],["隱藏之谷",-13,260,"新手區",0,0],["說話之島－北島",-16,320,"說話之島區",0,0],["說話之島（狩獵區）",-21,420,"說話之島區",0,0],["說話之島地監1樓",-21,420,"說話之島區",0,0],["正義神殿",-28,560,"銀騎士區",0,0],["眠龍洞穴1樓",-10,200,"銀騎士區",0,0],["眠龍洞穴2樓",-15,300,"銀騎士區",0,0],["眠龍洞穴3樓",-21,420,"銀騎士區",0,0],["銀騎士地區",-32,990,"銀騎士區",0,0],["古魯丁",-28,560,"古魯丁區",0,0],["古魯丁地監1樓",-16,320,"古魯丁區",0,0],["古魯丁地監2樓",-22,440,"古魯丁區",0,0],["古魯丁地監5樓",-23,480,"古魯丁區",0,0],["邪惡神殿",-28,560,"古魯丁區",0,0],["食屍地",-28,560,"古魯丁區",0,0],["妖精森林（狩獵區）",-9,180,"妖精森林區",0,0],["妖魔森林",-32,990,"肯特區",0,0],["肯特",-28,560,"肯特區",0,0],["沙漠地監1樓",-14,280,"風木區",0,0],["沙漠地監2樓",-22,440,"風木區",0,0],["沙漠地監3樓",-22,440,"風木區",0,0],["沙漠地監4樓",-30,600,"風木區",0,0],["風木",-26,520,"風木區",0,0],["風木沙漠",-36,1080,"風木區",0,0],["風木城地監1樓",-30,600,"風木區",1,0],["風木城地監2樓",-30,600,"風木區",1,0],["螞蟻洞窟地監1樓",-20,400,"風木區",0,0],["螞蟻洞窟地監2樓",-20,400,"風木區",0,0],["奇岩（狩獵區）",-40,1200,"奇岩區",0,0],["奇岩地監1樓",-16,320,"奇岩區",0,0],["奇岩地監2樓",-17,340,"奇岩區",0,0],["奇岩地監3樓",-21,420,"奇岩區",0,0],["奇岩地監4樓",-27,540,"奇岩區",0,0],["伊娃王國",-29,580,"海音區",0,0],["法利昂巢穴",null,0,"海音區",1,0],["海音（狩獵區）",-32,990,"海音區",0,0],["海音地監1樓",-22,440,"海音區",0,0],["海音地監2樓",-22,440,"海音區",0,0],["海音地監3樓",-22,440,"海音區",0,0],["水晶洞穴1樓",-35,1050,"歐瑞區",0,0],["水晶洞穴2樓",-35,1050,"歐瑞區",0,0],["水晶洞穴3樓",-32,990,"歐瑞區",0,0],["艾爾摩激戰地",-35,1050,"歐瑞區",0,0],["國境要塞",-35,1050,"歐瑞區",0,0],["歐瑞",-35,1050,"歐瑞區",0,0],["象牙塔4樓",-35,1050,"象牙塔區",0,0],["象牙塔5樓",-35,1050,"象牙塔區",0,0],["象牙塔6樓",-45,1350,"象牙塔區",0,0],["象牙塔7樓",-45,1350,"象牙塔區",0,0],["龍之谷",-33,1020,"龍之谷區",0,0],["龍之谷地監1樓",-29,580,"龍之谷區",0,0],["龍之谷地監2樓",-30,600,"龍之谷區",0,0],["龍之谷地監3樓",-35,1050,"龍之谷區",0,0],["龍之谷地監4樓",-37,1110,"龍之谷區",0,0],["龍之谷地監5樓",-41,1230,"龍之谷區",0,0],["龍之谷地監6樓",-41,1230,"龍之谷區",0,0],["龍之谷地監7樓",null,0,"龍之谷區",1,0],["火龍窟",-47,1410,"火山區",0,0],["亞丁原野",-43,1320,"亞丁區",0,0],["黃昏山脈",-48,1440,"黃昏區",0,0],["風龍窟",-50,1500,"風龍窟",0,0],["傲慢之塔2樓",-56,1680,"傲慢之塔區",0,0],["傲慢之塔3樓",-56,1680,"傲慢之塔區",0,0],["傲慢之塔4樓",-56,1680,"傲慢之塔區",0,0],["傲慢之塔5樓",-58,1740,"傲慢之塔區",0,0],["傲慢之塔7樓",-58,1740,"傲慢之塔區",0,0],["傲慢之塔8樓",-58,1740,"傲慢之塔區",0,0],["傲慢之塔9樓",-58,1740,"傲慢之塔區",0,0],["夢幻之島",-42,1290,"夢幻之島區",0,0],["遺忘之島",-49,0,"遺忘之島區",0,0],["暗影神殿1樓",-43,1320,"暗影神殿區",0,0],["暗影神殿2樓",-47,1410,"暗影神殿區",0,0],["地下通道",-30,600,"拉斯塔巴德區",1,0],["地下通道1樓",-22,440,"拉斯塔巴德區",1,0],["地下通道2樓",-32,990,"拉斯塔巴德區",1,0],["地下通道3樓",-32,990,"拉斯塔巴德區",1,0],["污染的祝福之地",-30,600,"特殊區",0,180],["被遺棄者之地",-39,1170,"特殊區",0,180],["被遺棄者之地 : 深淵",-41,1260,"特殊區",1,0],["團結地監 : 烈焰",-45,1350,"特殊區",1,0],["團結地監 : 黑暗",-40,1200,"特殊區",1,0],["墮落的祝福之地 - 夏",-50,1500,"特殊區",1,0],["鏡子森林",-32,990,"特殊區",0,0]];
  let TPM = {}, TPT = 0;
  // 官方 V3.4.806：01/05 19:00 起部分地圖建議防禦調高
  const AC_UP = { '龍之谷地監3樓': 5, '龍之谷地監4樓': 5, '龍之谷地監5樓': 5, '龍之谷地監6樓': 5, '夢幻之島': 8, '火龍窟': 5, '遺忘之島': 6, '象牙塔4樓': 6, '象牙塔5樓': 6, '象牙塔6樓': 6, '象牙塔7樓': 6, '象牙塔8樓': 6 }, AC_UP_T = Date.parse('2027-01-05T19:00:00+08:00'), AC_OLD = {};
  Object.keys(AC_UP).forEach(n => { if (ZONE_AC[n] != null) AC_OLD[n] = ZONE_AC[n]; });
  const acUpApply = () => { if (Date.now() >= AC_UP_T && !(TPT > AC_UP_T)) Object.keys(AC_OLD).forEach(n => { ZONE_AC[n] = AC_OLD[n] - AC_UP[n]; if (TPM[n]) TPM[n][1] = ZONE_AC[n]; }); };
  function tpApply() { const T = GM_getValue('tpAll', null), rows = T && Array.isArray(T.rows) && T.rows.length > 40 ? T.rows.map(r => { const n = String(r[0]).replace(/^🔒\s*/, '').replace(/\s*[（(]$/, ''), o = TP0.find(x => x[0] === n); return [n, r[1], r[2], r[3] === '新地區' && o ? o[3] : r[3], ...r.slice(4)]; }) : TP0; TPT = T && T.t || 0; TPM = {}; rows.forEach(r => { TPM[r[0]] = r; if (!r[4] && r[1] != null) { ZONE_AC[r[0]] = r[1]; if (ZONE_LV[r[0]] == null) ZONE_LV[r[0]] = -r[1]; } }); }
  function tpWalk(n) { return ZONE_AC[n] != null && (!TPM[n] || !!TPM[n][4]); }   // 傳送清單上沒有或還沒開放
  tpApply();

  const DEFAULTS = [
    ['xsos32', '大嶼山龍家俊'],
    ['xsos33', '大嶼山大陸雞'],
    ['xsos34', '大嶼山陳月光'],
    ['xsos35', '大嶼山十一姑'],
    ['xsos36', '大嶼山柳丁'],
  ];
  // 組隊計畫：最大的那一隊當主隊（隊長照舊），不在主隊的：在別隊的先退隊再接受邀請，沒隊伍的直接接受
  const ptyPlan = live => {
    const teams = {};
    live.forEach(i => { const st = GM_getValue('st' + i, null); if (st && st.ptm && st.ptm.mem && st.ptm.mem.length > 1) { const k = st.ptm.mem.slice().sort().join(','); if (!teams[k]) teams[k] = { mem: st.ptm.mem.filter(x => live.includes(x)), lead: st.ptm.lead }; } });
    const want = +GM_getValue('ptyLead', 0), main = Object.values(teams).sort((a, b) => b.mem.length - a.mem.length || (b.mem.includes(want) - a.mem.includes(want)) || a.lead - b.lead)[0];
    const rl = GM_getValue('ptyLeadReal', null), lead = main ? (rl && Date.now() - rl.t < 180000 && main.mem.includes(rl.slot) ? rl.slot : main.lead && live.includes(main.lead) ? main.lead : main.mem[0]) : (live.includes(want) ? want : live[0]);
    const inMain = new Set(main ? main.mem : [lead]), ops = { [lead]: 'form' };
    // 隊伍人數（畫面上的「隊伍 N/…」）全部一樣、而且等於在線隻數，就算讀不到名字也當作同一隊，不再拆隊
    const pts = live.map(i => +((GM_getValue('st' + i, null) || {}).pt || 0)), sameFull = live.length > 1 && pts.every(n => n === live.length);
    if (sameFull) return { lead, ops: {}, main: { mem: live.slice(), lead }, together: true };
    live.forEach(i => { if (inMain.has(i)) return; const st = GM_getValue('st' + i, null), known = st && st.ptm && st.ptm.mem && st.ptm.mem.length > 1;
      ops[i] = st && st.pt && known ? 'rejoin' : 'accept'; });   // 只有「確定在別隊」才退隊；名字讀不到的一律只接受邀請，不拆現有的隊
    return { lead, ops, main, together: !!main && live.every(i => inMain.has(i)) };
  };

  // ════════ 紀錄（5 個分頁共用，保留 24 小時）════════
  const LOG_KEY = 'pipiLog';
  const pad = n => String(n).padStart(2, '0');
  const hm24 = t => { const d = new Date(t); return (d.toDateString() === new Date().toDateString() ? '今天 ' : (d.getMonth() + 1) + '/' + d.getDate() + ' ') + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const ts = d => `${d.getMonth() + 1}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  let slot = '?';
  // ════════ 一組只留一個視窗：同一組開了兩個視窗會互相把對方踢下線、輪流重登。比較晚開的那個接手，早開的停手；接手的視窗關掉後，停手的那個 90 秒內自己重整接回來 ════════
  // 心跳另外寫一份在網站自己的儲存（lsOwn）：外掛的共用資料有時候會在某個視窗停住不更新，只看它會誤判別組死掉
  const WIN_ID = Math.random().toString(36).slice(2), WIN_T0 = Date.now();
  const lsOwn = i => { try { return JSON.parse(localStorage.getItem('pipiOwn' + i) || 'null'); } catch (e) { return null; } };
  const ownOf = i => { const a = GM_getValue('own' + i, null), b = lsOwn(i); return !a ? b : !b ? a : (b.hb || 0) >= (a.hb || 0) ? b : a; };
  const deadBar = () => { const bn = document.createElement('div'); bn.id = 'pipiDead'; bn.textContent = '這一組已經在另一個視窗掛機，這個視窗是多的，可以直接關掉'; bn.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483647;background:#5a1a3a;color:#fff;font:14px "Microsoft JhengHei",sans-serif;padding:8px 12px;text-align:center'; document.documentElement.appendChild(bn); };
  let reviving = false, tickAt = Date.now(), wokeAt = Date.now();   // 這個視窗上次停頓（電腦睡著、被凍結）後醒來的時間
  { _si(() => {
      { const n = Date.now(); if (n - tickAt > 30000) wokeAt = n; tickAt = n; }
      if (CONSOLE_ONLY || slot === '?') return;
      const o = ownOf(slot);
      if (!DEAD) {
        if (o && o.id !== WIN_ID && o.t0 > WIN_T0 && Date.now() - o.hb < 30000) {
          DEAD = true; try { sessionStorage.setItem('pipiDead', '1'); } catch (e) {} try { log('🪟 這一組已由另一個視窗接手，這個視窗停手'); } catch (e) {}
          deadBar();
        } else { const me = { id: WIN_ID, t0: WIN_T0, hb: Date.now() }; GM_setValue('own' + slot, me); try { localStorage.setItem('pipiOwn' + slot, JSON.stringify(me)); } catch (e) {} }
      } else if (Date.now() - wokeAt > 60000 && (!o || Date.now() - o.hb > 90000) && !reviving) { reviving = true;   // 接回來前錯開時間再確認一次，免得好幾個多的視窗同時搶登入；沒網路就先不動
        _st(() => { const q = ownOf(slot); if (q && Date.now() - q.hb < 90000) { reviving = false; return; } fetch('/robots.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; location.reload(); }).catch(() => { reviving = false; }); }, 1000 + Math.random() * 30000); }
    }, 5000);
  }
  function log(msg) {
    try {
      if (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version === 'phone') return;   // 手機上的紀錄是舊的副本，寫回去會蓋掉電腦的巡檢紀錄
      const now = Date.now();
      const arr = GM_getValue(LOG_KEY, []).filter(e => now - e[0] < 24 * 3600 * 1000);
      arr.push([now, slot, msg]);
      if (arr.length > 6000) arr.splice(0, arr.length - 6000);
      GM_setValue(LOG_KEY, arr);
      console.log(`[pipi ${slot}] ${msg}`);
    } catch (e) { console.warn('[pipi] 寫紀錄失敗', e); }
  }
  function exportLog(tagName) {
    const arr = GM_getValue(LOG_KEY, []);
    const lines = arr.map(e => `${ts(new Date(e[0]))} [第${e[1]}組] ${e[2]}`);
    // 統計：每組成功次數／卡住次數
    const sum = {};
    arr.forEach(e => {
      const s = sum[e[1]] || (sum[e[1]] = { ok: 0, fail: 0, reload: 0 });
      if (/^✅/.test(e[2])) s.ok++;
      if (/^❌/.test(e[2])) s.fail++;
      if (/^🔄/.test(e[2])) s.reload++;
    });
    const head = ['皮皮天堂 24 小時紀錄　匯出時間 ' + ts(new Date()), '',
      ...Object.keys(sum).sort().map(k => `第${k}組：重整 ${sum[k].reload} 次｜掛機成功 ${sum[k].ok} 次｜卡住 ${sum[k].fail} 次`), '', '──── 明細 ────'];
    const stl = []; for (let i = 1; i <= SLOTS; i++) { try { const r = sumUp(i, Date.now() - 864e5); stl.push(`第${i}組 ${r.name}：線上經驗 ${Math.round(r.expOn)}｜離線經驗 ${r.expOff}｜獲得金幣 ${r.goldPick}｜離線天幣 ${r.offGold}｜死亡 ${r.deaths}｜5秒最多掉血 ${r.dmg ? r.dmg.max5 + '/' + r.dmg.maxHP : '—'}｜最低HP ${r.dmg ? r.dmg.low + '%' : '—'}｜最低MP ${r.dmg ? r.dmg.lowMP + '%' : '—'}｜戰利品 ${Object.entries(r.loot).map(([k, v]) => k + '×' + v).join('、') || '無'}`); } catch (e) {} }
    head.push('──── 24 小時掛機統計 ────', ...stl, '');
    const blob = new Blob(['\ufeff' + head.concat(lines).join('\r\n')], { type: 'text/plain;charset=utf-8' });
    const d = new Date();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pipi-log-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${tagName || ''}.txt`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ════════ 選單 ════════
  for (let i = 1; i <= SLOTS; i++) {
    GM_registerMenuCommand(`設定第 ${i} 組帳號`, () => {
      const old = GM_getValue('acc' + i, {});
      const u = prompt(`第 ${i} 組帳號`, old.u || DEFAULTS[i - 1][0]);
      if (u === null) return;
      const p = prompt(`第 ${i} 組密碼`, '');
      if (p === null) return;
      const c = prompt(`第 ${i} 組角色名稱`, old.c || DEFAULTS[i - 1][1]);
      GM_setValue('acc' + i, { u, p, c: c || '' });
      alert(`第 ${i} 組已儲存`);
    });
  }
  GM_registerMenuCommand('🔑 設定共用密碼（5 組共用）', () => {
    const p = prompt('輸入 5 組帳號共用的密碼（只存在這台電腦的 Tampermonkey 裡）', '');
    if (p) { GM_setValue('pw', p); alert('已儲存，重新整理後生效'); }
  });
  GM_registerMenuCommand('📄 匯出 24 小時紀錄（存到下載資料夾）', () => exportLog());
  GM_registerMenuCommand('🗑 清空紀錄', () => { if (confirm('確定清空紀錄？')) GM_setValue(LOG_KEY, []); });
  GM_registerMenuCommand('▶ 立即重跑一次（重整＋登入＋選角色）', () => { log('🔄 手動重跑'); location.reload(); });
  GM_registerMenuCommand('這個分頁使用第幾組？', pickSlot);

  function pickSlot() {
    const s = prompt(`這個分頁要用第幾組帳號？（1～${SLOTS}）`, sessionStorage.getItem('pipiSlot') || '1');
    if (s && +s >= 1 && +s <= SLOTS) { sessionStorage.setItem('pipiSlot', s); location.reload(); }
  }

  // ════════ 這個分頁是第幾組 ════════
  const URL_SLOT = {
    '1796919171503': '1',
    '1796919168631': '2',
    '1796919484533': '3',
    '1796919563782': '4',
    '1796919740993': '5',
  };
  slot = CONSOLE_ONLY ? '0' : sessionStorage.getItem('pipiSlot');
  if (!slot) {
    const r = new URLSearchParams(location.search).get('reload');
    if (r && URL_SLOT[r]) slot = URL_SLOT[r];
    else {
      const n = (GM_getValue('lastSlot', 0) % SLOTS) + 1;
      GM_setValue('lastSlot', n);
      slot = String(n);
    }
    sessionStorage.setItem('pipiSlot', slot);
  }
  let acc = CONSOLE_ONLY ? { u: '-', p: '-', c: '中控' } : GM_getValue('acc' + slot, null);
  if ((!acc || !acc.p) && PASSWORD) {
    const d = DEFAULTS[+slot - 1];
    acc = { u: d[0], p: PASSWORD, c: d[1] };
  }
  if (!acc || !acc.u || !acc.p) {
    log('❌ 密碼沒設定，停止');
    const w = document.createElement('div');
    w.textContent = '⚠ 皮皮腳本：請點 Tampermonkey 圖示 →「🔑 設定共用密碼」，設定後重新整理';
    w.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483647;background:#c4124a;color:#fff;font:bold 16px sans-serif;padding:10px;text-align:center';
    document.documentElement.appendChild(w);
    return;
  }

  // 自動補開的視窗：先確認這一組是不是其實還活著，活著就不登入、把自己關掉
  if (!CONSOLE_ONLY && (sessionStorage.getItem('pipiDead') || (/pipiAuto/.test(location.hash) && !sessionStorage.getItem('pipiAutoOk')))) { const o = ownOf(slot);
    if (o && o.id !== WIN_ID && Date.now() - o.hb < 30000) { DEAD = true;  document.title = '多的視窗，可以關掉'; deadBar(); try { window.close(); } catch (e) {} return; }
    try { sessionStorage.setItem('pipiAutoOk', '1'); sessionStorage.removeItem('pipiDead'); } catch (e) {} }

  // 分頁標題顯示狀態：✅掛機中 ⏳登入中 🏠村莊 ❌卡住
  let stepRef = () => 'login', aliveAt = Date.now();   // aliveAt：最後一次看到新訊息、或血量魔力天幣有變
  const stateOf = () => {
    const st = stepRef();
    if (st === 'done' && visible(document.getElementById('username'))) return '❌被登出';
    if (leaf && leaf(/安全區休息中/)) return '🏠村莊';
    if (st === 'done' && Date.now() - aliveAt > 6 * 60000) return '⚠沒動靜';
    if (typeof atsRunning === 'function' && document.querySelector('button.mobile-ats')) {
      if (atsRunning() || leaf(/自動狩獵中/)) return resting() ? '✅回魔' : '✅掛機';
      if (leaf(/狩獵待機/)) return '⚠待機';
    }
    if (st === 'done') return '✅掛機';
    if (st === 'fail') return '❌卡住';
    return '⏳登入';
  };
  setInterval(() => {
    const s0 = stateOf();
    const base = document.title.replace(/^\[\d\][^\s]*\s+(?:⚠村莊\s+)?/, '');
    const want = `[${slot}]${s0} `;
    if (!document.title.startsWith(want)) document.title = want + base;
    // 心跳：寫進共用儲存，任何一個視窗的統計面板都看得到 5 組狀態
    try { const hb = GM_getValue('hb', {}); hb[slot] = [Date.now(), s0]; GM_setValue('hb', hb); } catch (e) {}
    try { const lv = (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version) || '?', L = GM_getValue('loaderVer', {}) || {}; if (L[slot] !== lv) { L[slot] = lv; GM_setValue('loaderVer', L); } } catch (e) {}
  }, 5000);

  // ════════ 工具 ════════
  function setVal(el, v) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  // 看得到嗎？（position:fixed 的彈窗 offsetParent 會是 null，要另外判斷）
  function visible(el) { return !!el && (el.offsetParent !== null || (el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden')); }
  // ATS 還在跑嗎？（魔力不足原地休息時不會顯示「自動狩獵中」，但 ATS 仍在運作）
  function atsRunning() { return [...document.querySelectorAll('button.mobile-ats')].some(b => visible(b) && (b.dataset.running === 'true' || /^停止$/.test((b.innerText || '').trim()))); }
  const resting = () => !!(typeof leaf === 'function' && leaf(/^(?!安全區).*休息中/));
  const norm = e => (e.innerText || e.textContent || '').replace(/\s+/g, '');
  function leaf(re) {
    return [...document.querySelectorAll('button,a,div,span,b,p,li,h1,h2,h3,strong,[role=button]')]
      .find(e => visible(e) && re.test(norm(e)) && ![...e.children].some(c => visible(c) && re.test(norm(c))));
  }
  const btnByText = t => [...document.querySelectorAll('button,[role=button]')].find(b => visible(b) && norm(b) === t);
  function press(el) {
    const t = el.closest('button,a,[role=button]') || el;
    try {
      ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach(ty =>
        t.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true })));
    } catch (e) { /* 忽略 */ }
    t.click();
  }
  // 卡住時拍「畫面快照」：目前看得到的彈窗標題／按鈕文字
  function snapshot() {
    const pops = [...document.querySelectorAll('body *')].filter(e => {
      if (!visible(e)) return false;
      const cs = getComputedStyle(e);
      return (cs.position === 'fixed' || cs.position === 'absolute') && +cs.zIndex >= 50 && norm(e).length > 2 && e !== dbg;
    }).slice(0, 6).map(e => norm(e).slice(0, 60));
    const btns = [...document.querySelectorAll('button')].filter(visible).map(norm).filter(t => t && t.length < 10);
    const ats = [...document.querySelectorAll('button.mobile-ats')].map(b => `${visible(b) ? '顯示' : '隱藏'}/${norm(b)}/running=${b.dataset.running}`).join(',');
    return `步驟=${step}｜狩獵待機=${!!leaf(/狩獵待機/)}｜自動狩獵中=${!!leaf(/自動狩獵中/)}｜ATS=${ats || '無'}｜彈窗=${pops.join(' ／ ') || '無'}｜可見按鈕=${[...new Set(btns)].slice(0, 25).join('、')}`;
  }

  // 遊戲畫面已經出來了嗎？（重整後常常直接進遊戲，不會經過登入／選角色）
  const inGame = () => [...document.querySelectorAll('button.mobile-ats')].some(visible) || !!leaf(/繼續我的冒險/);

  // ════════ 流程 ════════
  let gameAt = 0, atsAt = 0, startAt = 0, atsTries = 0, contTries = 0, offTries = 0, discAt = 0, townLogged = false, townAt = 0, townTries = 0, destAt = 0, tpIdx = 0;
  let step = 'login', charClicked = 0, lastStep = '', loginBlankAt = 0;
  // 保險絲：登入流程超過 4 分鐘還沒進到掛機（不管卡在哪一步、為什麼），就自己重整重來；用不受暫停影響的計時器，但暫停／被別的視窗接手時不動
  { let notDoneAt = Date.now();
    _si(() => { if (CONSOLE_ONLY || PAUSE || DEAD || step === 'done') { notDoneAt = Date.now(); return; }
      if (Date.now() - notDoneAt > 4 * 60000) { notDoneAt = Date.now(); try { const seenTxt = [...document.querySelectorAll('dialog[open], [role=dialog], .modal, button')].filter(visible).map(e => (e.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 12).join('｜').slice(0, 220); log('🧯 登入流程卡超過 4 分鐘（步驟=' + step + '），自動重整。當時畫面上有：' + seenTxt); } catch (e) {} location.reload(); } }, 15000); }
  stepRef = () => step;
  let started = Date.now();
  const retry = +(sessionStorage.getItem('pipiRetry') || 0);
  log(`🔄 頁面載入（${retry ? '第' + retry + '次重試' : '定時重整'}）`);

  // 除錯小框
  const dbg = document.createElement('div');
  dbg.style.cssText = 'position:fixed;left:4px;top:120px;z-index:2147483647;background:rgba(0,0,0,.8);color:#0f0;font:12px monospace;padding:4px 6px;white-space:pre;pointer-events:none;border:1px solid #0f0';
  document.documentElement.appendChild(dbg);
  setInterval(() => {
    const a = [...document.querySelectorAll('button.mobile-ats')];
    dbg.textContent =
      `腳本 v${CORE_VERSION} 第${slot}組  步驟:${step}  重試:${retry}\n` +
      `狩獵待機:${leaf(/狩獵待機/) ? '有' : '無'}  自動狩獵中:${leaf(/自動狩獵中/) ? '有' : '無'}\n` +
      `ATS按鈕:${a.map(b => `${visible(b) ? '顯示' : '隱藏'}:${norm(b)}:running=${b.dataset.running}`).join(' | ') || '找不到'}\n` +
      `戰報:${contTries} 離線提醒:${offTries} ATS:${atsTries}  下次重整:${new Date(due).toLocaleTimeString()}`;
    if (step !== lastStep) { log(`➡ 步驟 ${lastStep || '開始'} → ${step}`); lastStep = step; }
  }, 1000);

  function finishOk(why) {
    step = 'done'; clearInterval(timer);
    sessionStorage.setItem('pipiRetry', '0');
    log(`✅ 掛機中（${why}），花了 ${Math.round((Date.now() - started) / 1000)} 秒`);
    // 登入後：以目前掛機地點為固定地圖（等 40 秒讓位置穩定；在村莊、或不是練功地圖就不改）
    _st(() => { try { if (DEAD || PAUSE) return; const z = curZone(), hm = GM_getValue('home' + slot, ''); if (z && ZONE_AC[z] != null && z !== hm && /掛機/.test(stateOf() || '')) { GM_setValue('home' + slot, z); log(`📌 登入後以目前掛機地點為固定地圖：${z}${hm ? '（原本 ' + hm + '）' : ''}`); } } catch (e) {} }, 40000);
  }
  function giveUp(why) {
    if (step === 'fail') return;
    step = 'fail'; clearInterval(timer);
    log(`❌ 卡住：${why}｜${snapshot()}`);
    if (retry < MAX_RETRY) {
      log(`⏳ ${RETRY_MIN} 分鐘後提早重整再試（第 ${retry + 1} 次）`);
      sessionStorage.setItem('pipiRetry', String(retry + 1));
      setTimeout(() => location.reload(), RETRY_MIN * 60 * 1000);
    } else {
      log('⏸ 已重試 ' + MAX_RETRY + ' 次，等下一次定時重整');
      sessionStorage.setItem('pipiRetry', '0');
    }
  }

  // 腳本自己叫角色去村莊辦事（買沙漏箱、讀倉庫）時會先標「停在村莊」；辦到一半被踢或重整，標記會留著 → 開頁時收掉，不然會一直站在村莊
  { const ha = GM_getValue('holdAuto' + slot, 0); if (ha) { GM_setValue('hold' + slot, ha.prev ? 1 : 0); GM_setValue('holdAuto' + slot, 0); log('🧹 上次去村莊辦事（買沙漏箱／讀倉庫）途中斷線，已取消「停在村莊」，回去掛機'); } }
  const timer = setInterval(() => {
    try {
      if (step === 'done' && GM_getValue('hold' + slot, 0)) started = Date.now();   // 你叫它停在村莊的時候不算卡住
      if (Date.now() - started > 15 * 60 * 1000) { giveUp('15 分鐘內沒完成'); return; }
      const sel = document.getElementById('selectScreen');

      // 遊戲改版後跳出的「改版說明」→ 按「我知道了」
      { const ack = [...document.querySelectorAll('button,[role=button]')].find(b => visible(b) && /^我知道了$/.test(norm(b))); if (ack) { saveNews(popRoot(ack), true); log('📰 關掉「改版說明」（內容已存到中控的遊戲公告）'); press(ack); return; } }
      // 「已因閒置登出」→ 按「返回帳號登入」，回到登入流程
      const backLogin = [...document.querySelectorAll('button,a')].find(b => visible(b) && /^返回帳號登入/.test(norm(b)));
      if (backLogin) { press(backLogin); step = 'login'; charClicked = 0; log('💤 被閒置登出，按「返回帳號登入」重新登入'); return; }
      // 連線中斷超過 2 分鐘 → 重整
      if (leaf(/連線中斷/)) {
        if (!discAt) { discAt = Date.now(); log('📡 連線中斷，等待重新連線'); }
        else if (Date.now() - discAt > 2 * 60 * 1000) relogin('📡 連線中斷超過 2 分鐘，重整');
        return;
      } else discAt = 0;
      if (step === 'game' && Date.now() - gameAt > 15000 && GM_getValue('hold' + slot, 0) && leaf(/安全區休息中/)) { step = 'done'; log('🏠 照指令停在村莊（中控按「▶ 繼續掛機」才會回去打）'); return; }
      // 在村莊（安全區）或死亡 → 自動傳送到適合等級降一階的地圖
      if (step === 'game' && emgWait()) { started = Date.now(); return; }   // 低血量回村後剛好重整：一樣等血回來
      if (step === 'game' && Date.now() - gameAt > 15000 && !GM_getValue('hold' + slot, 0) && (leaf(/安全區休息中/) || visible(document.getElementById('er-revive-town')))) {
        if (goHunt() === 'fail') giveUp('在村莊傳送失敗');
        return;
      }

      if (step === 'login') {
        const u = document.getElementById('username');
        const p = document.getElementById('password');
        const btn = document.getElementById('login');
        if (visible(u) && visible(p) && visible(btn)) {
          setVal(u, acc.u); setVal(p, acc.p);
          setTimeout(() => btn.click(), 500);
          log('🔑 已填帳號並按「進入遊戲」');
          step = 'char';
        } else if (visible(sel)) step = 'char';
        else if (inGame()) { step = 'game'; gameAt = Date.now() - 8000; log('🎮 重整後直接進遊戲（免登入）'); }
        else if (!loginBlankAt) loginBlankAt = Date.now();   /* 登入欄位、選角畫面、遊戲畫面都沒有：多半是遊戲剛改版、頁面沒載好 */
        else if (Date.now() - loginBlankAt > 90000) { loginBlankAt = Date.now(); log('🧯 登入畫面 90 秒都沒出現（可能遊戲剛改版），自動重整'); location.reload(); }
        return;
      }

      if (step === 'char') {
        if (!visible(sel)) { if (inGame()) { step = 'game'; gameAt = Date.now() - 8000; } return; }
        { const m = (sel.innerText || '').match(/防禦\s*(-?\d+)/); if (m) GM_setValue('ac' + slot, +m[1]); }
        if (!charClicked) {
          const card = [...sel.querySelectorAll('button.slot')].find(b => acc.c && norm(b).includes(acc.c))
            || sel.querySelector('button.slot.selected');
          if (card) { card.click(); charClicked = Date.now(); log('👤 點角色 ' + norm(card).slice(0, 12)); }
          return;
        }
        if (Date.now() - charClicked < 1000) return;
        const ok = [...sel.querySelectorAll('button')].find(b => visible(b) && norm(b) === '〔確定〕');
        if (ok) { ok.click(); step = 'game'; gameAt = Date.now(); log('🎮 按〔確定〕進遊戲'); }
        return;
      }

      if (step === 'game') {
        const cont = contTries < 2 && (reportDone || Date.now() - gameAt > 4000) && leaf(/繼續我的冒險/);
        if (cont) { press(cont); contTries++; gameAt = Date.now(); log('📜 按「繼續我的冒險」'); return; }
        if (Date.now() - gameAt < 8000) return;

        const idle = !!leaf(/狩獵待機/) && !atsRunning();
        const running = !idle && (!!leaf(/自動狩獵中/) || atsRunning());

        // 離線掛機提醒
        const off = dismissOffline();
        if (off) { offTries++; atsTries = 0; atsAt = Date.now(); return; }

        // 掛機設定提醒
        const start = btnByText('開始掛機');
        if (start) {
          if (atsAt) { press(start); startAt = Date.now(); log('▶ 按「開始掛機」'); }
          else { const c = btnByText('取消'); if (c) { press(c); log('✖ 登入時自動跳出的掛機提醒，先按取消'); } }
          return;
        }
        if (startAt && Date.now() - startAt < 6000) return;

        if (running) { finishOk('右下顯示自動狩獵中'); return; }

        if (atsTries >= 5 || offTries >= 6) { giveUp(`ATS 按了 ${atsTries} 次仍沒開始`); return; }
        if (!atsAt || Date.now() - atsAt > 8000) {
          const ats = [...document.querySelectorAll('button.mobile-ats')].find(visible) || btnByText('ATS掛機') || leaf(/^ATS掛機$/);
          if (!ats) {
            // 視窗在背景時遊戲畫面可能載不完、ATS 按鈕不出現，但倒數旁寫「掛機中登入補滿3小時」＝伺服器端其實正在掛機 → 不算卡住
            if (Date.now() - gameAt > 25000 && leaf(/掛機中登入補滿/)) { finishOk('伺服器顯示掛機中（畫面在背景未完全載入）'); return; }
            if (Date.now() - gameAt > 60000) giveUp('找不到 ATS 按鈕'); return;
          }
          const t = norm(ats);
          if (!idle && (t === '停止' || ats.dataset.running === 'true')) { finishOk('ATS 按鈕顯示停止'); return; }
          press(ats); atsAt = Date.now(); startAt = 0; atsTries++;
          log(`⚔ 按 ATS（第 ${atsTries} 次，按鈕原本寫「${t}」）`);
        }
      }
    } catch (e) {
      log('💥 腳本錯誤：' + (e && e.message));
    }
  }, 1500);

  // 重整前先確認連得到遊戲網站：沒網路時重整會變成瀏覽器的錯誤頁，這一組就回不來了；連不到就每 10 秒再試
  let relogBusy = false, noNetAt = 0, relogN = 0;
  const relogin = (why, kick) => { if (relogBusy) return; relogBusy = true; const ac = new AbortController(), tm = _st(() => ac.abort(), 8000);
    fetch('/robots.txt?t=' + Date.now(), { cache: 'no-store', signal: ac.signal }).then(r => { if (!r.ok) throw 0; if (PAUSE || DEAD) { relogBusy = false; return; }
      if (noNetAt) log(`📶 連得上遊戲了（斷了約 ${Math.max(1, Math.round((Date.now() - noNetAt) / 60000))} 分鐘），重新登入`); noNetAt = 0;
      if (kick) { const now = Date.now(); let K = []; try { K = JSON.parse(sessionStorage.getItem('pipiKicks') || '[]'); } catch (e) {} sessionStorage.setItem('pipiKicks', JSON.stringify([...K.filter(t => now - t < 10 * 60000), now])); }
      log(why); sessionStorage.setItem('pipiRetry', '0'); _st(() => { relogBusy = false; relogN++; log('🧯 30 秒了還沒重整成功，再試一次'); }, 30000);   /* 重整真的成功的話，這一頁早就不在了 */
      if (relogN) location.assign(location.href.split('#')[0]); else location.reload();
    }).catch(() => { if (!noNetAt) { noNetAt = Date.now(); log('📶 連不到遊戲網站，等網路恢復再登入'); } _st(() => { relogBusy = false; }, 10000); }).finally(() => clearTimeout(tm)); };
  const kickedOut = () => (step === 'done' || step === 'fail' || step === 'hunt') && visible(document.getElementById('username'));
  // 每 5 秒看一次有沒有被踢回登入畫面，連續兩次都是就重新登入；10 分鐘內被踢超過 4 次就放慢，交給 3 分鐘一次的巡檢
  let kickN = 0;
  setInterval(() => { if (!kickedOut()) { kickN = 0; return; } { const o = ownOf(slot); if (o && o.id !== WIN_ID && o.t0 > WIN_T0 && Date.now() - o.hb < 30000) return; } if (++kickN < 2) return;
    let K = []; try { K = JSON.parse(sessionStorage.getItem('pipiKicks') || '[]'); } catch (e) {} if (K.filter(t => Date.now() - t < 10 * 60000).length >= 4) return;
    relogin('🔌 被踢回登入畫面（10 秒內發現），重新登入', true); }, 5000);
  // 每 3 分鐘記一次狀態（確認掛機有沒有被中斷）
  setInterval(() => {
    if ([...document.querySelectorAll('button,a')].some(b => visible(b) && /^返回帳號登入/.test(norm(b)))) { relogin('💤 巡檢：發現閒置登出，重整重新登入'); return; }
    if (kickedOut()) { relogin('🔌 巡檢：被踢回登入畫面（伺服器斷線等），重整重新登入'); return; }
    if (step !== 'done' && step !== 'fail') return;
    const idle = !!leaf(/狩獵待機/) && !atsRunning();
    log(idle ? '⚠ 巡檢：變成「狩獵待機」（掛機中斷了）' : (resting() ? '🟢 巡檢：魔力不足原地休息中（ATS 仍在跑）' : '🟢 巡檢：仍在掛機'));
    if (idle) relogin('🔄 狩獵待機，重新登入恢復掛機');
  }, 3 * 60 * 1000);

  // ════════ 掛機統計（每組各存一份，保留 7 天）════════
  const SKEY = 'stats' + slot, WEEK = 7 * 24 * 3600 * 1000;
  const S0 = () => ({ ev: [], samples: [] });   // ev: [時間, 類型, 名稱, 數量]
  let ST = GM_getValue(SKEY, null) || S0();
  let stDirty = false, dayAcc = { mg: 0, sp: 0, sl: 0, of: 0 };
  const num = t => +String(t || '').replace(/[,\s]/g, '').replace('−', '-') || 0;
  const BADLOOT = /種物品|戰利品|^[\s\d]|^共/;
  // 物品估價（唯一一套，全部頁面共用）。同一個名字在交易所會混著一般的、祝福的、詛咒的，開價也常亂掛，所以：
  //  1. 有人收購 → 用「收購量過半的那個價」（少數幾件的天價收購不算），再跟最低賣價取低的
  //  2. 只有人賣、沒人收購 → 至少 10 件在賣才採用最低賣價
  //  3. 比前幾天的中間價高超過 3 倍 → 用中間價  4. 商店買得到的 → 不會高於商店價
  const mktParse = t => { const re = /\n([^\n]+)\nⓘ 說明\n+委託人：[^\n]*\n+(?:收購條件：[^\n]*\n+)?剩餘\s*([\d,]+)\s*(?:件\s*·\s*單價\s*([\d,]+)\s*天幣|組（共\s*([\d,]+)\s*個）[^\n]*?平均每個\s*([\d,.]+)\s*天幣)/g; const o = {}; let m;
    while ((m = re.exec(t))) { const n = m[1].trim(), q = m[3] ? num(m[2]) : num(m[4]), pr = Math.round(m[3] ? num(m[3]) : num(m[5])); if (!(q > 0 && pr > 0)) continue; (o[n] || (o[n] = [])).push([pr, q]); } return o; };
  const mktMid = L => { const a = L.slice().sort((x, y) => x[0] - y[0]), tot = a.reduce((s, r) => s + r[1], 0); let c = 0; for (const r of a) { c += r[1]; if (c * 2 >= tot) return r[0]; } return a.length ? a[a.length - 1][0] : 0; };   // 件數過半的那個價
  const mktPack = (S, B) => { const sell = {}, buy = {}, list = {}, blist = {};
    for (const n in S) { const a = S[n].slice().sort((x, y) => x[0] - y[0]); sell[n] = [a[0][0], a.reduce((s, r) => s + r[1], 0)]; list[n] = a.slice(0, 5); }
    for (const n in B) { const a = B[n].slice().sort((x, y) => y[0] - x[0]); buy[n] = [mktMid(a), a.reduce((s, r) => s + r[1], 0), a[0][0]]; blist[n] = a.slice().sort((x, y) => y[1] - x[1]).slice(0, 5).sort((x, y) => y[0] - x[0]); }
    return { sell, buy, list, blist }; };
  // 價格高低：跟這 14 天「每天最低賣價」比。先取中間值，離中間值 4 倍以上的（天價單、祝福詛咒混到的）不算
  function dealOf(n, M, H) { const d0 = new Date(M.t), td = (d0.getMonth() + 1) + '/' + d0.getDate(), sl = (M.sell || {})[n], bu = (M.buy || {})[n];
    const cl = c => { let a = (H[n] || []).filter(r => r[0] !== td && +r[c] > 0).map(r => +r[c]).sort((x, y) => x - y); if (a.length < 4) return null; const m0 = a[(a.length - 1) >> 1]; a = a.filter(x => x >= m0 / 4 && x <= m0 * 4); if (a.length < 4) return null; const k = a.length, md = k % 2 ? a[k >> 1] : (a[k / 2 - 1] + a[k / 2]) / 2; return { n: k, lo: a[0], hi: a[k - 1], md: Math.round(md) }; };
    const o = { n, p: sl ? sl[0] : 0, q: sl ? sl[1] : 0, bp: bu ? bu[2] || bu[0] : 0, bq: bu ? bu[1] : 0, A: cl(1), B: cl(2), tag: '', off: null, f: null }; if (!o.p) return o; const A = o.A; if (!A) { o.tag = 'new'; } else { o.off = Math.round((1 - o.p / A.md) * 100);
      o.tag = o.p > A.md * 4 ? 'odd' : o.p < A.md * .4 ? 'crash' : o.p <= A.lo * 1.02 && o.p <= A.md * .92 ? 'low' : o.p <= A.md * .8 ? 'cheap' : o.p >= A.hi * .98 && o.p >= A.md * 1.1 ? 'high' : o.p >= A.md * 1.25 ? 'dear' : 'same'; }
    // 賺差價：①比收購價便宜 → 買來直接賣給收購的人 ②比平常便宜 → 買下最便宜那幾筆，用「平常價」和「下一個賣家的價」比較低的那個掛賣
    const L = ((M.list || {})[n] || []).slice().sort((x, y) => x[0] - y[0]), BL = (M.blist || {})[n] || []; if (!L.length) return o; const sum = L.reduce((s, r) => s + r[1], 0);
    { let c = 0, g = 0, k = 0; const bb = BL.slice().sort((x, y) => y[0] - x[0]).map(r => r.slice()), ll = L.map(r => r.slice()); while (ll.length && bb.length && bb[0][0] * .9 > ll[0][0]) { const u = Math.min(ll[0][1], bb[0][1]); c += u * ll[0][0]; g += u * bb[0][0] * .9; k += u; if (!(ll[0][1] -= u)) ll.shift(); if (!(bb[0][1] -= u)) bb.shift(); } if (k && g - c > 0) { o.f = { sure: 1, lv: 3, q: k, c: Math.round(c), t: BL[0][0], pf: Math.round(g - c) }; return o; } }
    if (!A || A.n < 5 || o.tag === 'odd' || /high|dear|same/.test(o.tag)) return o;
    const mv = ((GM_getValue('mktMove', {}) || {})[n] || []).reduce((s, r) => s + r[1], 0); let c = 0, k = 0, best = null;
    for (let j = 0; j < L.length; j++) { c += L[j][0] * L[j][1]; k += L[j][1]; if (k > 30 && !(o.bp >= o.p * .6 || mv >= 2)) break; const nx = j + 1 < L.length ? L[j + 1][0] : o.q > sum ? L[L.length - 1][0] : Infinity, t = Math.floor(Math.min(o.tag === 'crash' ? A.lo : A.md, nx - 1)), pf = t * .89 * k - c; if (pf > 0 && pf / c >= .08 && (!best || pf > best.pf)) best = { q: k, c: Math.round(c), t, pf: Math.round(pf) }; }
    if (best) o.f = { ...best, lv: o.bp >= o.p * .6 || mv >= 2 ? 2 : 1 }; return o; }
  // 每次讀完交易所：跟上一次比，少掉的件數記成「被買走或下架」；出現好差價就通知
  function dealAfter(M0, M) { try { const d = new Date(M.t), dk = (d.getMonth() + 1) + '/' + d.getDate(), MV = GM_getValue('mktMove', {}) || {};
      if (M0 && M0.list && M.t - M0.t < 8 * 3600e3) for (const n in M0.list) { const now = {}, N = M.list[n] || []; N.forEach(r => now[r[0]] = (now[r[0]] || 0) + r[1]); const mx = N.length >= 5 ? N[N.length - 1][0] : Infinity, old = {}; M0.list[n].forEach(r => old[r[0]] = (old[r[0]] || 0) + r[1]); let g = 0; for (const p in old) if (+p <= mx) g += Math.max(0, old[p] - (now[p] || 0)); if (g > 0) { const a = MV[n] || (MV[n] = []); if (a.length && a[a.length - 1][0] === dk) a[a.length - 1][1] += g; else a.push([dk, g]); if (a.length > 5) a.shift(); } }
      for (const n in MV) { const [m, x] = MV[n][MV[n].length - 1][0].split('/').map(Number), t = new Date(d.getFullYear(), m - 1, x); if (t > d) t.setFullYear(t.getFullYear() - 1); if (d - t > 6 * 864e5) delete MV[n]; } GM_setValue('mktMove', MV);
      if (GM_getValue('dealNote', true) === false) return; const H = GM_getValue('mktHist', {}) || {}, K = GM_getValue('dealHit', {}) || {}, now = Date.now(); let mg = 0; for (let i = 1; i <= SLOTS; i++) mg = Math.max(mg, (+String((GM_getValue('st' + i, {}) || {}).gold || '').replace(/[^\d]/g, '') || 0) - 200000);
      const F = Object.keys(M.sell || {}).map(n => dealOf(n, M, H)).filter(o => o.f && o.f.c <= mg && (o.f.sure ? o.f.pf >= 20000 : o.f.lv > 1 ? o.f.pf >= 50000 : o.f.pf >= 200000 && o.tag === 'low') && !(K[o.n] && now - K[o.n] < 3 * 864e5)).sort((a, b) => b.f.lv - a.f.lv || b.f.pf - a.f.pf).slice(0, 3); if (!F.length) return; F.forEach(o => K[o.n] = now); for (const n in K) if (now - K[n] > 4 * 864e5) delete K[n]; GM_setValue('dealHit', K);
      const w = v => v >= 1e4 ? (Math.round(v / 1000) / 10).toLocaleString() + ' 萬' : v.toLocaleString(); log(`💹 好差價：${F.map(o => o.n + ' 約賺 ' + w(o.f.pf)).join('、')}`);
      notify('💹 交易所有差價可以賺', F.map(o => `${o.n}：買 ${o.f.q} 個花 ${w(o.f.c)}，${o.f.sure ? '直接賣給收購的人' : `用 ${w(o.f.t)} 掛賣`}，約賺 ${w(o.f.pf)}${o.f.lv < 2 ? '（沒看到有人收，不一定賣得掉）' : ''}`).join('\n'), 3); } catch (e) { log('⚠ 差價計算失敗：' + e.message); } }
  let _mvC = null, _mvT = 0;
  function mktWhy(n) { try {
    if (!_mvC || Date.now() - _mvT > 10000) { const shop = {}; for (let i = 1; i <= 5; i++) { const it = (GM_getValue('supCfg' + i, null) || {}).items || {}; for (const k in it) { const c = +it[k][2]; if (c > 0) shop[k] = shop[k] ? Math.min(shop[k], c) : c; } } _mvC = { M: GM_getValue('market', null), H: GM_getValue('mktHist', {}) || {}, shop, r: {} }; _mvT = Date.now(); }
    const C = _mvC, M = C.M; if (n in C.r) return C.r[n]; if (!M) return { p: 0, why: '還沒讀過交易所' };
    const mix = (a, b) => a && b ? Math.min(a, b) : a || b || 0, b = M.buy && M.buy[n], sl = M.sell && M.sell[n], v2 = M.v >= 2;
    let p = 0, why = '交易所沒有人賣也沒有人收';
    if (b) { const s0 = sl ? sl[0] : 0; p = mix(b[0], s0); why = s0 && s0 < b[0] ? '最低賣價比收購價低，用最低賣價' : '用收購價（有人照這個價收，馬上賣得掉）';
      if (!v2 && s0 && b[0] > s0) { const hb = (C.H[n] || []).map(d => +d[2]).filter(x => x > 0).sort((x, y) => x - y); if (hb.length && hb[0] * 3 < p) { p = hb[0]; why = '今天的收購價混到天價單，先用前幾天最低的收購價'; } } }
    else if (sl) { if ((+sl[1] || 0) >= 10) { p = sl[0]; why = '沒有人收購，用最低賣價（不一定賣得掉）'; } else why = '沒有人收購，在賣的也不到 10 件，不估價'; }
    // 交易所的名字不分一般／祝福／詛咒：便宜的那種（一般的，平常打到的就是這種）當天沒人掛時，最低價會突然跳成貴的那種 → 跟最近幾天的低價比，高出 3 倍就用低價
    const h = (C.H[n] || []).map(d => mix(+d[1], +d[2])).filter(x => x > 0).sort((x, y) => x - y); if (p && h.length > 1) { const lo = h[Math.floor((h.length - 1) / 4)]; if (p > lo * 3) { p = lo; why = '今天的價格比前幾天的低價高太多，照前幾天的價格算'; } }
    if (p && C.shop[n] && C.shop[n] < p) { p = C.shop[n]; why = '商店就買得到，不會比商店價高'; }
    return (C.r[n] = { p, why }); } catch (e) { return { p: 0, why: '' }; } }
  function mktGross(n) { return mktWhy(n).p; }
  const mktNet = n => mktGross(n) * 0.9;
  // 到價通知：你選物品和價格；每次讀完交易所比一次，「剛到價」才通知一次，價格離開後再到價會再通知
  const pxKey = w => w.n + '|' + w.dir + '|' + w.p;
  const pxCur = (M, w) => { const r = M && (w.dir === 'buyGe' ? (M.buy || {})[w.n] : (M.sell || {})[w.n]); return r ? +r[0] || 0 : 0; };
  const pxIs = (M, w) => { const c = pxCur(M, w); return !!c && (w.dir === 'buyGe' ? c >= w.p : c <= w.p); };
  const pxTxt = w => w.dir === 'buyGe' ? `收購價 ${(+w.p).toLocaleString()} 以上` : `最低賣價 ${(+w.p).toLocaleString()} 以下`;
  function pxCheck(M) { try { const W = GM_getValue('pxWatch', []) || [], H = GM_getValue('pxHit', {}) || {}, N = {}; let ch = 0;
      W.forEach(w => { const k = pxKey(w), c = pxCur(M, w); if (pxIs(M, w)) { N[k] = H[k] || { t: Date.now(), p: c }; N[k].p = c; if (!H[k]) { ch = 1; log(`🔔 到價：${w.n} 現在${w.dir === 'buyGe' ? '有人用 ' + c.toLocaleString() + ' 收購' : '最低賣 ' + c.toLocaleString()}（你設${pxTxt(w)}）`); notify(`🔔 到價：${w.n}`, `交易所現在${w.dir === 'buyGe' ? '有人用 ' + c.toLocaleString() + ' 收購' : '最低賣價 ' + c.toLocaleString()}，你設的是${pxTxt(w)}。`, 4); } } else if (H[k]) ch = 1; });
      if (ch || Object.keys(N).length !== Object.keys(H).length) GM_setValue('pxHit', N); } catch (e) {} }
  // 每一隻「血量太低就回村」的門檻＝牠掛機設定裡的緊急返回；還沒讀過設定用 20%
  function emgPct(i, raw) { if (raw !== 'raw') return Math.max(emgPct(i, 'raw'), +GM_getValue('emgMin', 0) || 0); const c = GM_getValue('cfg' + i, null), t = c && c.tabs && c.tabs.find(t => t.name === '補血 / 補血'), x = t && (t.items || []).find(x => x.sec === '緊急返回' && x.k === 'N' && /HP 低於/.test(x.label)); return x ? Math.max(0, Math.min(90, +x.v || 0)) : 20; }
  // 設定健檢：拿每隻最近一次讀到的掛機設定、補給清單、背包，檢查明顯不合理的地方（只檢查、不改設定）
  function cfgLint(i) { const c = GM_getValue('cfg' + i, null), out = []; if (!c || !c.tabs || !c.tabs.length) return { t: 0, out: [['warn', '還沒讀過這一隻的掛機設定，按下面「重新讀五隻的設定」']] };
    try { const sec = (n, sc) => ((c.tabs.find(t => t.name === n) || {}).items || []).filter(x => x.sec === sc);
      const sup = GM_getValue('supCfg' + i, null) || {}, sIt = sup.items || {}, bg = GM_getValue('bag' + i, null), bag = (bg && bg.items) || {}, has = re => Object.keys(bag).filter(k => re.test(k)).reduce((a, k) => a + (+bag[k] || 0), 0);
      const rows = []; let cur = []; sec('補血 / 補血', '藥水補血').forEach(x => { if (x.k === 'N') { rows.push({ hp: +x.v || 0, pots: cur }); cur = []; } else if (x.v === true) cur.push(x.label); });
      const act = rows.filter(r => r.pots.length && r.hp > 0), STR = { '紅色藥水': 1, '橙色藥水': 2, '白色藥水': 3 }, pw = r => Math.max(...r.pots.map(p => STR[p] || 1));
      if (rows.length && !act.length) out.push(['bad', '藥水補血一格都沒開，血少的時候不會喝藥水']);
      { let done = 0; act.forEach(a => act.forEach(b => { if (!done && a.hp < b.hp && pw(a) < pw(b)) { done = 1; out.push(['warn', `血越少應該喝越強的藥水：現在 HP 低於 ${a.hp}% 喝${a.pots.join('、')}，HP 低於 ${b.hp}% 卻喝${b.pots.join('、')}，建議對調`]); } })); }
      const used = [...new Set(act.flatMap(r => r.pots))];
      if (used.length && sup.on === false) out.push(['bad', '有開藥水補血，但自動補給沒開，喝完不會自己買']);
      else if (sup.t) used.forEach(pn => { if (!sIt[pn]) out.push(['bad', `有開「${pn}」補血，但自動補給清單沒有${pn}，喝完就沒了${bg ? `（身上剩 ${fmtN(bag[pn] || 0)} 瓶）` : ''}`]); });
      Object.keys(sIt).forEach(n => { const v = sIt[n]; if (+v[1] < +v[0]) out.push(['warn', `補給「${n}」設成低於 ${v[0]} 補到 ${v[1]}，補到的數量比觸發的數量還小，不會補`]); });
      const eh = sec('補血 / 補血', '緊急返回').find(x => x.k === 'N' && /HP 低於/.test(x.label)), minPot = act.length ? Math.min(...act.map(r => r.hp)) : 0;
      if (eh) { const v = +eh.v || 0; if (!v) out.push(['warn', '緊急返回設成 HP 低於 0%，等於沒開，腳本也不會自動按回村']); else { if (minPot && v >= minPot) out.push(['bad', `緊急返回（HP 低於 ${v}%）比最低的藥水補血（HP 低於 ${minPot}%）還早，會還沒喝藥水就回村`]);
          { const hz = GM_getValue('home' + i, '') || (GM_getValue('st' + i, null) || {}).zone, a = GM_getValue('ac' + i, null); if (hz && AC_UP[hz] && a != null && Date.now() < AC_UP_T && a > AC_OLD[hz] - AC_UP[hz]) out.push(['bad', `1/5 晚上 7 點起「${hz}」建議防禦從 ${AC_OLD[hz]} 變成 ${AC_OLD[hz] - AC_UP[hz]}，這隻現在 ${a}，還差 ${a - (AC_OLD[hz] - AC_UP[hz])}`]); }
          if (GM_getValue('emgOn', true) === false) { if (bg && !has(/^(祝福的)?返回卷軸$/) && !sIt['返回卷軸']) out.push(['warn', `「血量太低就回村」現在是關的，背包也沒有返回卷軸，HP 低於 ${v}% 時不會回村`]); }
          else { const st = GM_getValue('st' + i, null); if (st && Date.now() - st.t < 120000 && /掛機|回魔/.test(st.state || '') && !/\d+\s*\/\s*[1-9]/.test(st.hp || '')) out.push(['bad', '讀不到這一隻的血量，危急時沒辦法自動按回村']); } } }
      const tp = sec('狩獵設定 / 狩獵設定', '怪物過多自動瞬移').find(x => x.k === 'C' && /怪物過多/.test(x.label));
      if (tp && tp.v === true && bg) { const n = has(/^(祝福的)?瞬間移動卷軸$/); if (n < 5 && !sIt['瞬間移動卷軸']) out.push(['warn', `怪太多就瞬移有開，但瞬間移動卷軸只剩 ${n} 張，補給清單也沒有`]); }
      const H = sec('高寵設定 / 連線與補血', '高寵設定：補血'), h1 = H.find(x => /危急搶救/.test(x.label)), h2 = H.find(x => /一般補血/.test(x.label));
      if (h1 && h2 && +h1.v >= +h2.v) out.push(['warn', `高寵補血：危急搶救（HP ≦ ${h1.v}%）要比一般補血（HP ≦ ${h2.v}%）低才有意義`]);
    } catch (e) { out.push(['warn', '這一隻的設定格式讀不懂，沒辦法檢查']); }
    return { t: c.t || 0, out }; }
  const fmtN = v => (+v || 0).toLocaleString();
   // 扣掉交易所 10% 稅
  function rareChk(name, n) { try { if (!GM_getValue('rareOn', true)) return; const p = mktNet(name), v = p * (+n || 1), min = +GM_getValue('rareMin', 100000) || 100000, W = GM_getValue('rareWatch', []) || [];
    if (v >= min || W.includes(name)) { const msg = `${acc.c} 打到 ${name} ×${n}${v ? `（交易所約 ${Math.round(v).toLocaleString()} 天幣，推估）` : ''}`; log('💎 稀有掉落：' + msg); notify('💎 稀有掉落', msg, 4); const R = GM_getValue('rareLog', []) || []; R.push([Date.now(), +slot, name, +n || 1, Math.round(v)]); GM_setValue('rareLog', R.slice(-100)); } } catch (e) {} }
  function ev(type, name, n) { if (type === 'loot' && BADLOOT.test(String(name))) return; if (type === 'loot') rareChk(String(name), n);
    { const t = Date.now(); let merged = false;   // 經驗、金幣每打一隻就一筆，太多會把掉落紀錄擠掉：同一分鐘的併成一筆（數字照加）
      if (type === 'exp' || type === 'gold') for (let k = ST.ev.length - 1; k >= 0 && k >= ST.ev.length - 6; k--) { const e = ST.ev[k]; if (e[1] === type && e[2] === name && Math.floor(e[0] / 60000) === Math.floor(t / 60000)) { e[3] = (+e[3] || 0) + (+n || 0); merged = true; break; } }
      if (!merged) ST.ev.push([t, type, name, n]); } stDirty = true;
    if (type === 'gold') dayAcc.mg += +n || 0; else if (type === 'spend') dayAcc.sp += +n || 0; else if (type === 'sell') dayAcc.sl += +n || 0; else if (type === 'netgold') dayAcc.of += +n || 0;
    if (type === 'death' && slot !== '?') { try { const d = new Date(), dk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), D = GM_getValue('day' + slot, {}) || {}; if (D[dk]) { D[dk].d = (D[dk].d || 0) + 1; GM_setValue('day' + slot, D); } } catch (e) {} } }
  setInterval(() => {
    if (!stDirty) return;
    const cut = Date.now() - WEEK;
    if (!ST._evPack) { const o = [], last = {}; for (const e of ST.ev) { if (e[1] === 'exp' || e[1] === 'gold') { const kk = e[1] + '|' + e[2] + '|' + Math.floor(e[0] / 60000), x = last[kk]; if (x) { x[3] = (+x[3] || 0) + (+e[3] || 0); continue; } const c = e.slice(); last[kk] = c; o.push(c); } else o.push(e); } ST.ev = o; ST._evPack = 1; }   // 舊紀錄也併一次
    ST.ev = ST.ev.filter(e => e[0] > cut).slice(-40000);
    ST.samples = ST.samples.filter(e => e[0] > cut);
    GM_setValue(SKEY, ST); stDirty = false;
  }, 15000);
  const CHAT = (GM_getValue('chat' + slot, []) || []).slice(-600); let chatDirty = false;
  setInterval(() => { if (chatDirty) { GM_setValue('chat' + slot, CHAT); chatDirty = false; } }, 10000);
  // 線上：撿到的東西、金幣、經驗、死亡（看聊天框的新訊息和經驗飄字）
  const LN11 = [], ln11 = (from, k) => { const a = LN11.filter(x => x[0] >= from).map(x => x[1]); return a.filter((x, n) => a.indexOf(x) === n).slice(-k); };
  function handleLine(n) {
      const t = (n.title || n.innerText || n.textContent || '').replace(/^\d{1,2}:\d{2}:\d{2}\s*/, '').trim();
      const cat = n.dataset.category; aliveAt = Date.now();
      try { if (/^(\[系統\]\s*)?你?受到玩家/.test(t)) pkHit(t); } catch (e) {}
      if (cat === '系統' && !petBusy && Date.now() - petMine > 5000 && /^(\[系統\]\s*)?[^\s：:]{1,8}(出戰|已收回)$/.test(t)) petHand = Date.now();
      if (t && cat !== '聊天' && !/伺服器|金幣\s*[(（]\d|^隊員|命中 \d+ 隻怪物|^你覺得舒服多了|^販售/.test(t)) { LN11.push([Date.now(), t.slice(0, 60)]); if (LN11.length > 30) LN11.shift(); }
      try { if (t && typeof wswLine === 'function') wswLine(cat, t); } catch (e) {}
      if ((cat === '戰鬥' || cat === '掉落') && !/^隊員\s/.test(t) && typeof feedPush === 'function') feedPush(cat, t);
      if (t && slot !== '?') { const now = Date.now(), last = CHAT[CHAT.length - 1]; if (!(last && last[2] === t && now - last[0] < 3000)) { CHAT.push([now, cat || '', t.slice(0, 200)]); if (CHAT.length > 600) CHAT.splice(0, CHAT.length - 600); chatDirty = true; } }   // 對話紀錄：每一行都留（最近 600 行）
      { const sp = t.match(/支付\s*([\d,]+)\s*天幣/); if (sp) { const isSup = /補給/.test(t); ev('spend', isSup ? '自動補給' : t.split(/[：:，,\s]/)[0].slice(0, 10), num(sp[1]));
          if (isSup) { const pm = t.match(/補給[：:]\s*(.+?)\s*[×x]\s*(\d[\d,]*)/); ST.ev[ST.ev.length - 1][4] = pm ? pm[1].trim() + '×' + num(pm[2]) : ''; if (typeof supGuard === 'function') supGuard(pm ? pm[1].trim() : '', pm ? num(pm[2]) : 0, num(sp[1])); } } }
      { const sm = t.match(/^販售\s*(.+?)\s*[x×]\s*(\d[\d,]*)\s*[，,]\s*獲得\s*([\d,]+)\s*(?:金幣|天幣)/); if (sm) { ev('sell', sm[1], num(sm[3])); ST.ev[ST.ev.length - 1][4] = num(sm[2]); } }   // 「販售 歐西斯環甲 x1，獲得 55 金幣」
      let g;
      // 掉落：「布拉伯 給你 元素石」「給你 金幣 (10)」是直接進背包；「你撿起／獲得 X」是撿到的，兩種都算
      if (cat === '掉落' && ((g = t.match(/^(.+?)\s+給你\s+(.+?)(?:\s*[(（]\s*(\d[\d,]*)\s*[)）])?$/)) ||
          (g = t.match(/^()(?:你)?(?:撿起|撿到|獲得|得到)了?\s*[「【]?(.+?)[」】]?(?:\s*[(（×x]\s*(\d[\d,]*)\s*[)）]?)?$/)))) {
        if (!/金幣|天幣/.test(g[2])) { try { const te = n.querySelector('[data-er-tone],[data-er-icon-tone]'), tv = te ? te.getAttribute('data-er-tone') || te.getAttribute('data-er-icon-tone') || '' : '', im = n.querySelector('img'), u = im ? String(im.currentSrc || im.src || '') : '', tn = tv === 'blessed' || /item-tone\/b-|erBlessed=1/.test(u) ? 'b' : tv === 'cursed' || /item-tone\/c-|erCursed=1/.test(u) ? 'c' : ''; if (tn === 'b' && !/祝福/.test(g[2])) g[2] = '祝福的' + g[2]; else if (tn === 'c' && !/詛咒/.test(g[2])) g[2] = '詛咒的' + g[2];   // 遊戲訊息那一行有帶祝福／詛咒記號才補得上；沒帶就只能記成一般
            if (/施法的卷軸/.test(g[2])) { const a = GM_getValue('lootDbg' + slot, []) || []; a.push([Date.now(), g[2], tn, String(n.outerHTML || '').replace(/\s+/g, ' ').slice(0, 420)]); GM_setValue('lootDbg' + slot, a.slice(-4)); } } catch (e) {} }
        if (/金幣|天幣/.test(g[2])) ev('gold', g[2], num(g[3]) || 1); else if (!/種物品|^\d/.test(g[2])) { ev('loot', g[2], num(g[3]) || 1); try { if ((GM_getValue('protect', []) || []).includes(g[2]) && Date.now() - (handleLine._p || 0) > 60000) { handleLine._p = Date.now(); log('🛡 保護名單物品入手：' + g[2]); notify(`🛡 第${slot}組 ${acc.c} 拿到「${g[2]}」`, '這是你放在保護名單裡的東西，不會被自動賣掉或存倉。', 4); } } catch (e) {} }
      } else if (cat !== '聊天' && !/伺服器|噴裝|隊員|怪物|寵物/.test(t) && /^(\[系統\]\s*)?你(已經)?(死了|死亡|被.+(殺死|擊殺|擊倒))/.test(t)) markDeath('chat');   // 只認「你」；「伺服器：【噴裝】某某 被 某怪 擊殺」是別的玩家
  }
  const seen = new WeakSet();
  // 訊息列改成「數畫面上每一句出現幾次」來記，不靠節點：遊戲會把同一句重畫成新節點、也可能同時畫在兩個清單裡，舊做法會把金幣和戰利品重複計算
  const lineCnt = new Map(); let lineT = 0, lineFirst = true;
  function scanLines() {
    const boxes = [...document.querySelectorAll('.mobile-log-lines')]; if (!boxes.length) return;
    const boxEl = boxes.find(visible) || boxes[0], cur = new Map(), nodes = new Map();
    boxEl.querySelectorAll('.mobile-work-line[data-category]').forEach(n => { const k = (n.textContent || '').replace(/\s+/g, ' ').trim(); if (!k) return; cur.set(k, (cur.get(k) || 0) + 1); if (!nodes.has(k)) nodes.set(k, n); });
    for (const [k, c] of cur) { const done = lineCnt.get(k) || 0; if (c > done) { if (!lineFirst) for (let i = done; i < c; i++) { try { handleLine(nodes.get(k)); } catch (e) {} } lineCnt.set(k, c); } }
    lineFirst = false;
    if (lineCnt.size > 3000) for (const k of [...lineCnt.keys()]) { if (lineCnt.size <= 1500) break; if (!cur.has(k)) lineCnt.delete(k); }
  }
  new MutationObserver(ms => {
    for (const m of ms) for (const n of m.addedNodes) {
      if (!(n instanceof HTMLElement) || seen.has(n)) continue;
      seen.add(n);
      if (n.classList.contains('er-exp-float')) { const v = parseFloat((n.textContent || '').replace(/[^\d.]/g, '')); if (v) ev('exp', '線上', v); continue; }
      if (!n.classList.contains('mobile-work-line')) continue;
      if (!lineT) lineT = _st(() => { lineT = 0; try { scanLines(); } catch (e) {} }, 300);   // 遊戲先插入空白列再填字，晚一點再讀
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
  // 死亡只從這裡記（血量歸 0、出現復活鈕、按復活鈕、聊天框寫「你死了」都會叫它，2 分鐘內只算一次），並記下死前 30 秒的狀況
  let _dAt = 0; const vit = [], mobSeen = {};
  function markDeath(src) { try { const now = Date.now(); if (now - _dAt < 120000) return; _dAt = now; ev('death', '角色死亡', 1);
    const V = vit.filter(x => now - x[0] < 30000), mx = V.length ? V[V.length - 1][2] : 0, al = V.filter(x => x[1] > 0), peak = al.length ? Math.max(...al.map(x => x[1])) : 0, pt = al.filter(x => x[1] === peak).pop();
    const zero = V.find(x => x[1] === 0), secs = pt ? Math.max(1, Math.round(((zero ? zero[0] : now) - pt[0]) / 1000)) : null, lastMp = al.length && al[al.length - 1][3] != null ? al[al.length - 1][3] : null;
    const mobs = Object.entries(mobSeen).filter(([, t]) => now - t < 30000).map(x => x[0]).slice(0, 8);
    const why = []; if (pt && peak >= mx * .5 && secs <= 6) why.push('短時間被打太多血'); else if (pt) why.push('血慢慢被磨光'); if (lastMp != null && lastMp < 10) why.push('魔力用完，補不了血'); if (mobs.length >= 4) why.push('同時被很多怪圍');
    let z = ''; try { z = curZone() || ''; } catch (e) {}
    const L = GM_getValue('deathLog' + slot, []) || []; L.push({ t: now, z, why: why.join('、') || '沒抓到死前的血量', peak, mx, secs, mp: lastMp, mobs, ln: ln11(now - 40000, 6), tr: V.filter((x, k) => k % 3 === 0 || x[1] === 0).slice(-10).map(x => x[1]) }); GM_setValue('deathLog' + slot, L.slice(-40));
    try { onDeath(); } catch (e) {} } catch (e) {} }
  // 舊紀錄修正（只做一次）：拿掉別的玩家的死亡廣播，改用「經驗突然倒退 3% 以上」找出真的死亡
  setTimeout(() => { try { if (ST._dFix || slot === '?') return;
    const real = []; let p = null; for (const x of ST.samples) { if (p && ((x[1] === p[1] && x[2] < p[2] - 3) || x[1] < p[1])) real.push([x[0], p, x]); p = x; }
    ST.ev = ST.ev.filter(e => e[1] !== 'death').concat(real.map(r => [r[0], 'death', '角色死亡', 1])).sort((a, b) => a[0] - b[0]);
    const D = GM_getValue('day' + slot, {}) || {}, key = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    for (const k in D) if (D[k].d) D[k].d = 0; real.forEach(r => { const k = key(r[0]); if (D[k]) D[k].d = (D[k].d || 0) + 1; }); GM_setValue('day' + slot, D);
    const L = GM_getValue('deathLog' + slot, []) || []; real.forEach(r => { if (!L.some(o => Math.abs(o.t - r[0]) < 180000)) L.push({ t: r[0], z: r[1][4] || '', why: '舊的紀錄，那時還沒記原因', lost: r[1][1] === r[2][1] ? +(r[1][2] - r[2][2]).toFixed(1) : null }); }); L.sort((a, b) => a.t - b.t); GM_setValue('deathLog' + slot, L.slice(-40));
    ST._dFix = 1; stDirty = true; } catch (e) {} }, 20000);
  // 死亡時會出現「死亡返回村莊」
  let deadShown = false;
  setInterval(() => {
    const d = visible(document.getElementById('er-revive-town'));
    if (d && !deadShown) markDeath('revive');
    deadShown = d;
  }, 5000);
  // 離線戰報：在按「繼續我的冒險」之前先把內容記下來
  let reportDone = false;
  setInterval(() => {
    if (reportDone || !leaf(/繼續我的冒險/)) return;
    const box = [...document.querySelectorAll('body *')].find(e => visible(e) && /你離開的這段時間/.test(e.innerText || '') && /繼續我的冒險/.test(e.innerText || '') && (e.innerText || '').length < 3000 && ![...e.children].some(c => /你離開的這段時間/.test(c.innerText || '') && /繼續我的冒險/.test(c.innerText || '')));
    if (!box) return;
    reportDone = true;
    const tx = (box.innerText || '').replace(/\r/g, '');
    let g;
    if ((g = tx.match(/累積經驗\s*\+?\s*([\d,]+)/))) ev('exp', '離線', num(g[1]));
    if ((g = tx.match(/獲得天幣\s*\+?\s*([\d,]+)/))) ev('offgold', '離線', num(g[1]));
    if ((g = tx.match(/實際天幣變化\s*([+\-−]?[\d,]+)/))) ev('netgold', '離線', num(g[1]));
    if ((g = tx.match(/ATS 累計運作時間\s*(\d+)\s*小時\s*(\d+)\s*分/))) ev('atsmin', '離線', +g[1] * 60 + +g[2]);
    for (const m of tx.matchAll(/(角色|寵物)(?:用掉|喝掉|使用)\s*(\S+)\s+(\d[\d,]*)\s*(支|瓶|個|張|顆)/g)) ev('used', m[1] + '・' + m[2], num(m[3]));
    const li = tx.indexOf('本次戰利品');
    if (li >= 0) for (const m of tx.slice(li).matchAll(/([^\n\d×x]{2,20})\s*[×x]\s*(\d+)/g)) ev('loot', m[1].trim(), +m[2]);
    log('📊 記下離線戰報：' + tx.replace(/\s+/g, ' ').slice(0, 120));
  }, 1000);
  // 每 3 分鐘記一次等級／經驗%／天幣
  setInterval(() => {
    const lvT = (document.querySelector('.mobile-id-stack small') || {}).textContent || '';
    const xp = (document.querySelector('.mobile-xp span') || {}).textContent || '';
    const gd = (document.querySelector('.mobile-gold b') || {}).textContent || '';
    const lv = +(lvT.match(/Lv\.(\d+)/) || [])[1], xpc = parseFloat((xp.match(/([\d.]+)%/) || [])[1]);
    if (lv) { ST.samples.push([Date.now(), lv, xpc || 0, num(gd), (typeof curZone === 'function' ? curZone() : '') || '']); stDirty = true; }
    // 每日結算帳本：每天一筆（當天第一次看到的天幣／等級，和最後一次的），留 90 天，不會跟著 7 天的明細一起被清掉
    if (lv && step === 'done' && slot !== '?') { try {
      const d = new Date(), dk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), D = GM_getValue('day' + slot, {}) || {}, g = num(gd);
      let r = D[dk]; if (!r) { const prev = Object.keys(D).sort().pop(), pr = prev && D[prev]; r = D[dk] = { g0: pr && Date.now() - pr.t < 36 * 3600000 ? pr.g1 : g, lv0: pr ? pr.lv1 : lv, e0: pr ? pr.e1 : (xpc || 0), d: 0, m: 0 }; }
      { const pp = GM_getValue('pets' + slot, null); if (pp && pp.list && pp.list.length) { const pl = pp.list.map(x => String(x[0])); if (!r.p0) r.p0 = pl; r.p1 = pl; } }
      if (r.mg == null) { r.mg = 0; r.sp = 0; r.sl = 0; r.of = 0; r.gm0 = g; } else { r.mg += dayAcc.mg; r.sp += dayAcc.sp; r.sl = (r.sl || 0) + dayAcc.sl; r.of = (r.of || 0) + dayAcc.of; } dayAcc = { mg: 0, sp: 0, sl: 0, of: 0 };
      { const sx = stateOf(); if (/回魔/.test(sx)) r.rs = (r.rs || 0) + 1; else if (/村莊/.test(sx)) r.tw = (r.tw || 0) + 1; r.fx = (r.fx || 0) + 1;
        if (r.fx >= 120 && r.rs / r.fx > 0.25 && !r.rsN) { r.rsN = 1; notify(`💤 第${slot}組 ${acc.c} 回魔時間太長`, `今天有 ${Math.round(r.rs / r.fx * 100)}% 的時間在原地回魔。可以調低「回到 __% 再打」，或開冥想術。`, 3); } }   // 這一分鐘在回魔／在村莊／在打
      if (r.g1 != null && g - r.g1 <= -MANUAL_DROP) r.man = (r.man || 0) + (r.g1 - g);
      r.g1 = g; r.lv1 = lv; r.e1 = xpc || 0; r.t = Date.now(); r.m = (r.m || 0) + 1; r.z = (typeof curZone === 'function' ? curZone() : '') || r.z || '';
      const ks = Object.keys(D).sort(); while (ks.length > 90) delete D[ks.shift()];
      GM_setValue('day' + slot, D);
    } catch (e) {} }
  }, 60 * 1000);

  // ════════ 血量太低 → 按遊戲的「回村」（不用返回卷軸）；血回到八成再交給「在村莊 → 傳送回固定地圖」 ════════
  // 門檻用每一隻自己掛機設定裡的「緊急返回 HP 低於 __%」（只讀不改）；還沒讀過設定就用 20%，設 0 就不動作
  const EMG_BACK = 80, EMG_MAXWAIT = 5 * 60000, EMG_REST = 10 * 60000;
  const emg = { busy: false, at: 0, trip: +sessionStorage.getItem('pipiEmgT') || 0, rest: +sessionStorage.getItem('pipiEmgR') || 0, pct: 0, pctAt: 0 };
  const emgTrip = (t, r) => { emg.trip = t; emg.rest = r; try { sessionStorage.setItem('pipiEmgT', t); sessionStorage.setItem('pipiEmgR', r); } catch (e) {} };
  function emgCheck(hp, mx) {
    if (emg.busy || PAUSE || DEAD || CONSOLE_ONLY || step !== 'done' || !(hp > 0) || !(mx > 0)) return;
    if (Date.now() - emg.pctAt > 60000) { emg.pct = emgPct(slot); emg.pctAt = Date.now(); }
    const pkF = pkGo && Date.now() - pkGo < 20000;   /* 被玩家打，而且你有開「先回村躲」 */
    if (pkF ? Date.now() - emg.at < 10000 : !emg.pct || hp / mx * 100 >= emg.pct || Date.now() - emg.at < 30000 || GM_getValue('emgOn', true) === false) return;
    if (whBusy || cmdBusy || craftBusy || sandBusy || GM_getValue('hold' + slot, 0)) return;   // 正在回村辦事或傳送途中
    if (leaf(/安全區休息中/) || !(atsRunning() || leaf(/自動狩獵中/))) return;   // 只管自動狩獵中的角色，你自己手動玩的時候不插手
    emg.busy = true; emg.at = Date.now(); emgGo(Math.round(hp / mx * 100)).catch(e => log('⚠ 低血量回村出錯：' + e.message)).finally(() => { emg.busy = false; emg.at = Date.now(); });
  }
  async function emgGo(p) {
    const wait = ms => new Promise(r => _st(r, ms)), dead = () => visible(document.getElementById('er-revive-town')), t0 = Date.now(); let z = '', ok = false, no = '';
    try { z = curZone() || ''; } catch (e) {}
    const pkF = !!(pkGo && Date.now() - pkGo < 20000), pkN = pkName; pkGo = 0; log(pkF ? `🩸 血量剩 ${p}%，被玩家「${pkN}」打，先按「回村」躲開` : `🩸 血量剩 ${p}%（低於 ${emg.pct}%），按「回村」`);
    for (let k = 0; k < 3 && !ok && !dead(); k++) {
      const rb = [...document.querySelectorAll('button.mobile-return-town')].find(visible) || [...document.querySelectorAll('button')].find(b => visible(b) && /^回村$/.test((b.innerText || '').trim()));
      if (!rb) { no = '找不到「回村」按鈕'; await wait(1000); continue; }
      rb.click(); no = '按了「回村」但沒有回到村莊';
      for (let j = 0; j < 12 && !ok && !dead(); j++) { await wait(400); ok = !!leaf(/安全區休息中/); }
      const v = vit[vit.length - 1]; if (!ok && !pkF && v && v[1] / v[2] * 100 >= Math.max(50, emg.pct + 20)) { no = '還沒回到村莊，血量已經補回來，不用回了'; break; }
    }
    const now = Date.now(), L = (GM_getValue('emgLog' + slot, []) || []).filter(x => now - x[0] < 7 * 864e5); L.push([now, z, p, ok ? 1 : 0]); GM_setValue('emgLog' + slot, L.slice(-60));
    if (!ok) { log(dead() ? '🩸 還沒回到村莊就倒下了' : '🩸 ' + no); if (!dead() && !/不用回了/.test(no) && now - GM_getValue('emgNo' + slot, 0) > 30 * 60000) { GM_setValue('emgNo' + slot, now); notify(`🩸 第${slot}組 ${acc.c} 低血量回村失敗`, `血量剩 ${p}%，${no}。`, 5); } return; }
    const n = L.filter(x => x[3] && now - x[0] < 30 * 60000).length; emgTrip(now, n >= 3 || pkF ? EMG_REST : 0); if (pkF) { log(`🩸 已回到村莊，先躲 10 分鐘再回去`); return; }
    log(`🩸 已回到村莊（花 ${((now - t0) / 1000).toFixed(1)} 秒），${n >= 3 ? '30 分鐘內第 ' + n + ' 次，先休息 10 分鐘' : '血量回到八成再傳送回去'}`);
    if (n >= 3 && now - GM_getValue('emgN' + slot, 0) > 30 * 60000) { GM_setValue('emgN' + slot, now); notify(`🩸 第${slot}組 ${acc.c} 30 分鐘內 ${n} 次血量太低`, `地點：${z || '不明'}。先在村莊休息 10 分鐘再回去，建議到中控換一張簡單一點的地圖。`, 5); }
  }
  // 低血量回村後還要不要在村莊等：血回到八成（最多等 5 分鐘）；太常發生就先休息滿 10 分鐘
  function emgWait() {
    if (!emg.trip) return false; const w = Date.now() - emg.trip;
    if (w > EMG_REST + 60000 || (w > 10000 && !leaf(/安全區休息中/))) { emgTrip(0, 0); return false; }
    const m = hudText('hp', /^HP\s*\d+\s*\/\s*\d+$/).match(/(\d+)\s*\/\s*(\d+)/), p = m && +m[2] ? +m[1] / +m[2] * 100 : 0;
    if (w < emg.rest || (p < EMG_BACK && w < EMG_MAXWAIT)) return true;
    log(`🩸 血量 ${Math.round(p)}%，傳送回去繼續掛機`); emgTrip(0, 0); emg.go = 1; return false;
  }
  // 受傷速度：每秒讀一次 HP／MP，算「5 秒內最多掉多少血」，用來算補血門檻
  const hpq = [];
  setInterval(() => {
    const rd = re => { const e = [...document.querySelectorAll('.mobile-hp,.mobile-mp,[class*=hp],[class*=mp],body *')].find(x => visible(x) && re.test((x.innerText || '').trim())); const m = e && e.innerText.match(/(\d+)\s*\/\s*(\d+)/); return m ? [+m[1], +m[2]] : null; };
    if (step !== 'done') return;
    const h = rd(/^HP\s*\d+\s*\/\s*\d+$/), m = rd(/^MP\s*\d+\s*\/\s*\d+$/);
    if (!h) return;
    const now = Date.now(); vit.push([now, h[0], h[1], m && m[1] ? Math.round(m[0] / m[1] * 100) : null]); while (vit.length && now - vit[0][0] > 40000) vit.shift();
    try { emgCheck(h[0], h[1]); } catch (e) {}
    if (h[0] < h[1] * .45) { try { document.querySelectorAll('.battlefield .monster-card:not(.er-companion-card)').forEach(c => { if (!visible(c)) return; const n = ((c.getAttribute('aria-label') || c.innerText || '').trim().split('\n')[0] || '').slice(0, 14); if (n && !/^[\d\s\-+]+$/.test(n)) mobSeen[n] = now; }); } catch (e) {} }
    if (h[0] === 0 && h[1] > 0) markDeath('hp0');
    hpq.push([now, h[0]]); while (hpq.length && now - hpq[0][0] > 5000) hpq.shift();
    const drop5 = Math.max(0, Math.max(...hpq.map(x => x[1])) - h[0]);
    const k = new Date().getHours();
    ST.dmg = ST.dmg || {}; const d = ST.dmg[k] || (ST.dmg[k] = { max5: 0, low: 100, n: 0, maxHP: h[1], maxMP: m ? m[1] : 0, lowMP: 100 });
    d.max5 = Math.max(d.max5, drop5); d.low = Math.min(d.low, Math.round(h[0] / h[1] * 100)); d.n++; d.maxHP = h[1];
    if (m) { d.maxMP = m[1]; d.lowMP = Math.min(d.lowMP, Math.round(m[0] / m[1] * 100)); }
    stDirty = true;
  }, 1000);

  // ════════ 統計面板（Tampermonkey 選單「📊 掛機統計」）════════
  // 收益分析：把相鄰兩次取樣（同一張地圖、間隔 ≤5 分鐘）的天幣變化和經驗加總，算每張地圖每小時賺多少
  // 加速：stats 每組約 1MB，每次 GM_getValue 都會整份複製一次；15 秒內重複讀就用同一份
  const _stC = {};
  function statsGet(n) { if (typeof slot !== 'undefined' && String(n) === String(slot) && typeof ST !== 'undefined') return ST;
    const c = _stC[n], now = Date.now(); if (c && now - c.t < 15000) return c.v;
    const v = GM_getValue('stats' + n, null); _stC[n] = { t: now, v }; return v; }
  const MANUAL_DROP = 20000;
  function manualOf(slotN, from, to) {   // 這段期間你自己花掉的天幣（從每分鐘的天幣紀錄找「一次少超過 2 萬」的）
    const sm = ((statsGet(slotN) || {}).samples || []).filter(e => e[0] >= from && e[0] < to); let m = 0;
    for (let i = 1; i < sm.length; i++) { const d = sm[i][3] - sm[i - 1][3]; if (d <= -MANUAL_DROP) m += -d; } return m; }
  const dayRange = k => { const t = new Date(k + 'T00:00:00').getTime(); return [t, t + 864e5]; };
  function earnBy(slotN, since) {
    const st = statsGet(slotN) || S0(), sm = st.samples.filter(e => e[0] >= since && e[4]), ex = st.ev.filter(e => e[0] >= since && e[1] === 'exp' && e[2] === '線上');
    const out = {}; let k = 0;
    for (let i = 1; i < sm.length; i++) {
      const a = sm[i - 1], b = sm[i], dt = b[0] - a[0]; if (b[4] !== a[4] || dt <= 0 || dt > 5 * 60000) continue;
      const o = out[b[4]] || (out[b[4]] = { ms: 0, gold: 0, exp: 0 });
      o.ms += dt; if (b[3] - a[3] > -MANUAL_DROP) o.gold += b[3] - a[3];   // 一次少超過 2 萬是你自己買東西，不算進掛機收益
      while (k < ex.length && ex[k][0] <= a[0]) k++;
      for (let j = k; j < ex.length && ex[j][0] <= b[0]; j++) o.exp += ex[j][3];
    }
    return out;
  }
  // ── 最賺地圖：同職業 5 組最近 7 天的實測（每張圖至少 2 小時資料），只挑防禦打得動的 ──
  let _mapPool = null;
  function mapPool() { if (_mapPool && Date.now() - _mapPool.t < 120000) return _mapPool.d; const d = {};
    for (let j = 1; j <= SLOTS; j++) { const sj = GM_getValue('st' + j, null), cls = ((sj && sj.lv || '').match(/Lv\.?\s*\d+\s*(\S+)/) || [])[1]; if (!cls) continue; const M = d[cls] || (d[cls] = {}); const e = earnBy(j, Date.now() - 7 * 864e5);
      for (const z in e) { const o = M[z] || (M[z] = { ms: 0, g: 0, x: 0, who: {} }); o.ms += e[z].ms; o.g += e[z].gold; o.x += e[z].exp; o.who[j] = 1; } }
    _mapPool = { t: Date.now(), d }; return d; }
  function bestFor(i, minGain) { const st = GM_getValue('st' + i, null) || {}, cz = st.zone, cls = ((st.lv || '').match(/Lv\.?\s*\d+\s*(\S+)/) || [])[1], ac = GM_getValue('ac' + i, null); if (!cz || !cls) return null;
    const M = mapPool()[cls] || {}, rate = z => M[z] && M[z].ms >= 2 * 3600e3 ? { g: M[z].g / (M[z].ms / 3600e3), x: M[z].x / (M[z].ms / 3600e3), h: M[z].ms / 3600e3 } : null, cur = rate(cz);
    const L = Object.keys(M).filter(z => ZONE_AC[z] != null && !AVOID.test(z) && (ac == null || ac <= ZONE_AC[z])).map(z => [z, rate(z)]).filter(x => x[1]).sort((a, b) => b[1].g - a[1].g);
    const top = L.find(x => x[0] !== cz); if (!top || !cur) return { cz, cur, top: top || null, gain: null, list: L };
    const gain = cur.g > 0 ? (top[1].g - cur.g) / cur.g : top[1].g > 0 ? 1 : 0; return { cz, cur, top, gain, ok: gain >= (minGain || 0.15) && top[1].x >= cur.x * 0.7, list: L }; }
  function sumUp(slotN, since) {
    const st = String(slotN) === slot ? ST : (statsGet(slotN) || S0());
    const E = st.ev.filter(e => e[0] >= since), sm = st.samples.filter(e => e[0] >= since);
    const agg = (type) => { const o = {}; E.filter(e => e[1] === type && !(type === 'loot' && BADLOOT.test(String(e[2])))).forEach(e => o[e[2]] = (o[e[2]] || 0) + e[3]); return o; };
    const tot = (type) => E.filter(e => e[1] === type).reduce((a, e) => a + e[3], 0);
    return { name: DEFAULTS[slotN - 1][1], first: sm[0], last: sm[sm.length - 1], expOn: Math.round(E.filter(e => e[1] === 'exp' && e[2] === '線上').reduce((a, e) => a + e[3], 0)),
      expOff: tot('exp') - Math.round(E.filter(e => e[1] === 'exp' && e[2] === '線上').reduce((a, e) => a + e[3], 0)),
      goldPick: tot('gold'), offGold: tot('offgold'), netGold: tot('netgold'), deaths: tot('death'), ats: tot('atsmin'), dmg: (() => { const v = Object.values(st.dmg || {}); return v.length ? { max5: Math.max(...v.map(x => x.max5)), low: Math.min(...v.map(x => x.low)), lowMP: Math.min(...v.map(x => x.lowMP)), maxHP: v[v.length - 1].maxHP } : null; })(), loot: agg('loot'), used: agg('used') };
  }
  function showStats() {
    const old = document.getElementById('pipiStats'); if (old) { old.remove(); return; }
    const P = [['今天', new Date(new Date().setHours(0, 0, 0, 0)).getTime()], ['24 小時', Date.now() - 864e5], ['7 天', Date.now() - WEEK]];
    let pi = 0;
    const box = document.createElement('div'); box.id = 'pipiStats';
    box.style.cssText = 'position:fixed;inset:5% 4%;z-index:2147483647;background:#0b1019;color:#d9f7ff;border:2px solid #fcee0a;font:14px/1.5 "Microsoft JhengHei",sans-serif;overflow:auto;padding:12px';
    const f = n => Math.round(n).toLocaleString();
    const draw = () => {
      const R = [1, 2, 3, 4, 5].map(i => sumUp(i, P[pi][1]));
      const all = {}; R.forEach(r => Object.entries(r.loot).forEach(([k, v]) => all[k] = (all[k] || 0) + v));
      const cell = 'padding:4px 8px;border-bottom:1px solid #101a2e;text-align:right';
      box.innerHTML = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="color:#fcee0a;font-size:18px">📊 掛機統計</b>${P.map((p, i) => `<button data-p="${i}" style="padding:4px 10px;background:${i === pi ? '#fcee0a' : '#101a2e'};color:${i === pi ? '#000' : '#d9f7ff'};border:0;cursor:pointer">${p[0]}</button>`).join('')}<button id="pipiX" style="margin-left:auto;padding:4px 12px;background:#c4124a;color:#fff;border:0;cursor:pointer">關閉</button></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${[1, 2, 3, 4, 5].map(i => { const h = (GM_getValue('hb', {}) || {})[i]; const age = h ? Math.round((Date.now() - h[0]) / 60000) : null; const st = !h ? '無資料' : age > 5 ? '❓' + age + '分鐘沒回報' : h[1]; const ok = h && age <= 5 && /✅/.test(h[1]); return `<div style="padding:6px 10px;border:1px solid ${ok ? '#05ffa1' : '#ff4d7d'};color:${ok ? '#05ffa1' : '#ff4d7d'}">${i}. ${DEFAULTS[i - 1][1]}<br><b>${st}</b></div>`; }).join('')}</div>
      <table style="width:100%;border-collapse:collapse;margin-top:8px"><tr style="color:#6f8aa6"><td style="padding:4px 8px">角色</td><td style="${cell}">等級（期間）</td><td style="${cell}">線上經驗</td><td style="${cell}">離線經驗</td><td style="${cell}">獲得金幣</td><td style="${cell}">離線天幣</td><td style="${cell}">天幣餘額變化</td><td style="${cell}">離線ATS</td><td style="${cell}">死亡</td><td style="${cell}">5秒最多掉血</td><td style="${cell}">最低HP%</td><td style="${cell}">最低MP%</td></tr>
      ${R.map(r => `<tr><td style="padding:4px 8px;border-bottom:1px solid #101a2e">${r.name}</td><td style="${cell}">${r.first ? `Lv.${r.first[1]} ${r.first[2]}% → Lv.${r.last[1]} ${r.last[2]}%` : '—'}</td><td style="${cell}">${f(r.expOn)}</td><td style="${cell}">${f(r.expOff)}</td><td style="${cell}">${f(r.goldPick)}</td><td style="${cell}">${f(r.offGold)}</td><td style="${cell};color:${r.first && r.last[3] - r.first[3] < 0 ? '#ff4d7d' : '#05ffa1'}">${r.first ? (r.last[3] - r.first[3] >= 0 ? '+' : '') + f(r.last[3] - r.first[3]) : '—'}</td><td style="${cell}">${Math.floor(r.ats / 60)}h${r.ats % 60}m</td><td style="${cell};color:${r.deaths ? '#ff4d7d' : 'inherit'}">${r.deaths}</td><td style="${cell}">${r.dmg ? r.dmg.max5 + ' / ' + r.dmg.maxHP : '—'}</td><td style="${cell}">${r.dmg ? r.dmg.low + '%' : '—'}</td><td style="${cell}">${r.dmg ? r.dmg.lowMP + '%' : '—'}</td></tr>`).join('')}
      <tr style="color:#fcee0a"><td style="padding:4px 8px">合計</td><td style="${cell}"></td><td style="${cell}">${f(R.reduce((a, r) => a + r.expOn, 0))}</td><td style="${cell}">${f(R.reduce((a, r) => a + r.expOff, 0))}</td><td style="${cell}">${f(R.reduce((a, r) => a + r.goldPick, 0))}</td><td style="${cell}">${f(R.reduce((a, r) => a + r.offGold, 0))}</td><td style="${cell}"></td><td style="${cell}"></td><td style="${cell}">${R.reduce((a, r) => a + r.deaths, 0)}</td></tr></table>
      <h3 style="color:#fcee0a;margin:14px 0 4px">🎁 戰利品（5 組合計，數量多→少）</h3><div style="columns:3 180px">${Object.entries(all).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div>${k} <b style="color:#05ffa1">×${f(v)}</b></div>`).join('') || '（還沒有資料）'}</div>
      <h3 style="color:#fcee0a;margin:14px 0 4px">🧪 用掉的消耗品（離線戰報）</h3>${R.map(r => Object.keys(r.used).length ? `<div><b>${r.name}</b>：${Object.entries(r.used).map(([k, v]) => k + ' ' + f(v)).join('、')}</div>` : '').join('') || '（還沒有資料）'}
      <p style="color:#fcee0a">📱 手機通知：手機裝 ntfy App，訂閱主題 <b style="user-select:all">${TOPIC}</b>（或手機瀏覽器開 https://ntfy.sh/${TOPIC} ）。某一組異常超過 10 分鐘、以及恢復時都會通知。</p><p style="color:#6f8aa6;font-size:12px">線上經驗＝畫面飄出的 +EXP 加總；離線經驗／天幣／消耗品＝每次重新登入時「你離開的這段時間」戰報；獲得金幣、戰利品＝聊天框「掉落」訊息（直接進背包的「給你 X」和撿起來的都算）。等級和天幣每 3 分鐘記一次。統計從安裝 v2.5.0 之後開始累積。</p>`;
      box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { pi = +b.dataset.p; draw(); });
      box.querySelector('#pipiX').onclick = () => box.remove();
    };
    draw(); document.documentElement.appendChild(box);
  }
  GM_registerMenuCommand('📊 掛機統計', showStats);
  // 畫面左上直接放一顆「📊 統計」按鈕（不用找 Tampermonkey 選單）
  const sb = document.createElement('button');
  sb.textContent = '📊 統計';
  sb.style.cssText = 'position:fixed;left:4px;top:92px;z-index:2147483647;padding:4px 10px;background:#fcee0a;color:#000;border:0;font:bold 13px "Microsoft JhengHei",sans-serif;cursor:pointer';
  sb.onclick = showStats;
  setInterval(() => {
    const hb = GM_getValue('hb', {}) || {}; let ok = 0;
    for (let i = 1; i <= SLOTS; i++) { const h = hb[i]; if (h && Date.now() - h[0] < 5 * 60000 && /✅/.test(h[1])) ok++; }
    sb.textContent = `📊 ${ok}/${SLOTS} 掛機中`; sb.style.background = ok === SLOTS ? '#05ffa1' : '#ff4d7d';
  }, 5000);
  document.documentElement.appendChild(sb);

  // ════════ 自動關「小提醒」（開通帳號廣告）════════
  setInterval(() => {
    const leafs = [...document.querySelectorAll('body *')].filter(e => visible(e) && /開通帳號後可獲得/.test(e.textContent || '') && ![...e.children].some(c => /開通帳號後可獲得/.test(c.textContent || '')));
    for (const t of leafs) {
      // 往上找到同時包含「小提醒」標題的那一層，就是彈窗本體
      let box = t; for (let i = 0; i < 6 && box && !/小提醒/.test(box.textContent || ''); i++) box = box.parentElement;
      if (!box) continue;
      saveNews(box, true);
      const x = [...box.querySelectorAll('*')].find(b => visible(b) && (/^[×✕✖xX]$/.test((b.textContent || '').trim()) || /關閉|close/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '') + ' ' + (b.getAttribute('class') || ''))));
      if (x) press(x);
      box.style.display = 'none';            // 按不到就直接藏起來
    }
  }, 2000);

  // ════════ 村莊／死亡 → 自動傳送練功 ════════
  let hunt = { n: 0, at: 0, picked: 0 };
  function myLevel() { const m = (document.querySelector('.mobile-id-stack') || document.body).innerText.match(/Lv\.?\s*(\d+)/); return m ? +m[1] : 0; }
  // 傳送視窗（點地圖面板任一張地圖就會打開）裡可去的地圖：「海音地監1樓（440 天幣）建議防禦 -22」
  function tpRows() {
    const d = [...document.querySelectorAll('.er3412-teleports')].find(visible); if (!d) return null;
    const out = [];
    d.querySelectorAll('button').forEach(b => {
      const tx = (b.innerText || '').replace(/\s+/g, ' ').trim();
      const m = tx.match(/^(.+?)（\s*(\d[\d,]*)\s*天幣\s*）/) || (/附近（/.test(tx) ? null : tx.match(/^(.+?)\s*建議防禦\s*-?\d+\s+(\d[\d,]*)\s*天幣/)); if (!m || /尚未開放|剩\s*\d+\s*分/.test(tx) || AVOID.test(m[1])) return;
      const name = m[1].trim(), ac = (tx.match(/建議防禦\s*(-?\d+)/) || [])[1];
      out.push({ b, name, cost: num(m[2]), ac: ac == null ? (ZONE_AC[name] ?? null) : +ac, lv: ZONE_LV[name] ?? ZONE_LV[name.replace('說話之島北島', '說話之島－北島')] ?? null });
    });
    return out;
  }
  // 傳送視窗開著的時候把整份清單抄下來（新地圖、開放狀態、費用、人數），給中控用
  const tpNameOf = b => (b.innerText || b.textContent || '').replace(/\s+/g, ' ').trim().replace(/（\s*[\d,]+\s*天幣\s*）.*$/, '').split(/\s*(?:建議防禦|[\d,]+\s*天幣|尚未開放|目前位置|當前)/)[0].trim().replace(/^🔒\s*/, '').replace(/\s*[（(]$/, '');
  function tpSave(d) { try { if (!d) return 0; const rows = []; let area = '';
      const w = document.createTreeWalker(d, NodeFilter.SHOW_ELEMENT); for (let e = w.nextNode(); e; e = w.nextNode()) {
        if (e.tagName !== 'BUTTON') { if (e.children.length <= 1 && !e.closest('button')) { const h = (e.textContent || '').replace(/[【】\s]/g, '').match(/^([^·・]{2,9}(?:區|窟))(?:[·・].*)?$/); if (h && h[1].length < 10) area = h[1]; } continue; }
        const x = (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim(); if (/附近（|安全樓層|安全區|回到分區/.test(x)) continue;
        const co = x.match(/([\d,]+)\s*天幣/), ac = x.match(/建議防禦\s*(-?\d+)/), off = /尚未開放/.test(x); if (!co && !ac && !off) continue;
        const n = tpNameOf(e); if (!n || n.length > 22 || rows.some(r => r[0] === n)) continue;
        const on = x.match(/當前\s*(\d+)\s*人/), of = x.match(/離線\s*(\d+)\s*人/), lim = x.match(/剩\s*(\d+)\s*分/), old = TP0.find(r => r[0] === n);
        rows.push([n, ac ? +ac[1] : old ? old[1] : null, co ? num(co[1]) : 0, old ? old[3] : area || '新地區', off ? 1 : 0, lim ? +lim[1] : 0, on ? +on[1] : null, of ? +of[1] : null]); }
      if (rows.length < 40) return rows.length;
      const was = TPM, fresh = rows.filter(r => !r[4] && (!was[r[0]] || was[r[0]][4])).map(r => r[0]); GM_setValue('tpAll', { t: Date.now(), by: slot, v: (GM_getValue('gameVer', null) || {}).v || '', rows }); tpApply();
      if (fresh.length) log('🗺 傳送清單有新開放的地圖：' + fresh.join('、')); return rows.length; } catch (e) { log('⚠ 讀傳送清單失敗：' + e.message); return 0; } }
  function pickZone(rows) {
    const lv = myLevel(), ac = GM_getValue('ac' + slot, null), zs = rows.filter(z => z.lv != null);
    const home = GM_getValue('home' + slot, '');   // 你在中控指定的固定地圖：回村後一律回這裡
    if (home) { const h = rows.find(z => z.name.replace('－', '') === home.replace('－', '')); if (h) { log(`🧭 回固定地圖「${h.name}」`); return h; } log(`⚠ 傳送清單找不到固定地圖「${home}」，改用自動挑選`); }
    const ok = z => z.ac != null && (ac == null || ac <= z.ac);          // 角色防禦（越負越好）有達到地圖建議防禦
    const best = arr => arr.sort((a, b) => b.lv - a.lv || a.cost - b.cost)[0];
    const z = best(zs.filter(z => z.lv >= lv - 15 && z.lv <= lv - 10 && ok(z)))
      || best(zs.filter(z => z.lv <= lv - 10 && ok(z)))
      || best(zs.filter(z => z.lv <= lv - 10))
      || zs.sort((a, b) => a.lv - b.lv)[0];
    if (z) log(`🧭 角色 Lv.${lv} 防禦 ${ac ?? '?'} → 選「${z.name}」（怪物平均 Lv.${z.lv}，建議防禦 ${z.ac ?? '?'}，${z.cost} 天幣）`);
    return z;
  }
  // 回傳 'busy' 進行中 / 'fail' 失敗
  function goHunt() {
    if (Date.now() - hunt.at < 2500) return 'busy';
    hunt.at = Date.now();
    if (hunt.n >= 15) { hunt = { n: 0, at: 0, picked: 0 }; return 'fail'; }
    hunt.n++;
    const rv = document.getElementById('er-revive-town');
    if (visible(rv)) { markDeath('press'); press(rv); log('💀 角色死亡，按「死亡返回村莊」'); hunt.at = Date.now() + 3000; return 'busy'; }
    const inTown = leaf(/安全區休息中/);
    // 已傳送 → 離開村莊後重整，讓重整流程按 ATS 開始掛機
    if (hunt.picked) {
      if (!inTown) { log('✅ 已傳送離開村莊，重整後開始掛機'); sessionStorage.setItem('pipiRetry', '0'); hunt.at = Date.now() + 60000; setTimeout(() => location.reload(), 3000); return 'busy'; }
      const ok = [...document.querySelectorAll('button,[role=button]')].find(b => visible(b) && /^(確定|確認|傳送|是|前往|確定傳送|確認傳送)$/.test(norm(b)));
      if (ok) { const dg = ok.closest('[role=dialog],dialog,[class*=modal],[class*=dialog],[class*=popup]'), dt = dg ? norm(dg).slice(0, 60) : ''; press(ok); log('🧭 按確認「' + norm(ok) + '」' + (dt && dt !== norm(ok) ? '：' + dt : '')); }
      if (Date.now() - hunt.picked > 12000) { const l = ln11(hunt.picked - 1000, 3); if (l.length) log('🧭 這次沒有傳成功，遊戲寫：' + l.join('／')); hunt.picked = 0; }
      return 'busy';
    }
    const rows = tpRows();
    if (rows && rows.length) {
      tpSave([...document.querySelectorAll('.er3412-teleports')].find(visible));
      const z = pickZone(rows);
      if (!z) { log('⚠ 傳送清單裡沒有可選的地圖｜' + snapshot()); return 'busy'; }
      press(z.b); hunt.picked = Date.now(); log('🧭 傳送到：' + z.name); ev('spend', '傳送', z.cost || 0);
      return 'busy';
    }
    // 打開傳送視窗：點地圖面板裡任一張地圖
    const panel = document.querySelector('section.zone-panel');
    const tab = panel && panel.querySelector('[data-zone-tab=dungeon]'); if (tab) tab.click();
    const item = panel && [...panel.querySelectorAll('.zone-item')].find(b => !/安全區|尚未開放/.test(b.textContent || ''));
    if (item) { item.click(); log('🧭 打開傳送清單'); }
    else log('⚠ 找不到地圖面板，無法打開傳送清單｜' + snapshot());
    return 'busy';
  }
  // 掛機後：在村莊發呆／死亡超過 30 秒 → 自動傳送
  let townSeen = 0;
  setInterval(() => {
    if (step !== 'done' && step !== 'hunt' && step !== 'fail') return;
    if (GM_getValue('hold' + slot, 0)) { townSeen = 0; if (step === 'hunt') step = 'done'; return; }
    if (typeof whBusy !== 'undefined' && whBusy) { townSeen = 0; return; }   // 正在回村販售／存倉：等它做完
    if (emg.busy || emgWait()) { townSeen = 0; return; }   // 低血量回村：等血回來
    if (emg.go) { emg.go = 0; townSeen = Date.now() - 31000; }   // 血回好了：馬上傳回去，不用再等 30 秒
    const town = leaf(/安全區休息中/) || visible(document.getElementById('er-revive-town'));
    if (!town && step !== 'hunt') { townSeen = 0; return; }
    if (step === 'done' || step === 'fail') { if (!townSeen) { townSeen = Date.now(); return; } if (Date.now() - townSeen < 30000) return; step = 'hunt'; log('🏠 掛機中發現角色在村莊／死亡，開始自動傳送'); }
    if (goHunt() === 'fail') { log('❌ 傳送失敗，重整再試'); location.reload(); }
  }, 3000);

  setInterval(() => { const ack = [...document.querySelectorAll('button,[role=button]')].find(b => visible(b) && /^我知道了$/.test(norm(b))); if (ack) { saveNews(popRoot(ack), true); press(ack); log('📰 關掉「改版說明」（內容已存到中控的遊戲公告）'); } }, 5000);

  // 「離線掛機提醒」：勾今日不再提醒 → 按確定（找不到就按紅色 ×）
  function dismissOffline() {
    const title = leaf(/^離線掛機提醒$/); if (!title) return false;
    let box = title;
    for (let i = 0; i < 8 && box && ![...box.querySelectorAll('button')].some(b => visible(b) && norm(b) === '確定'); i++) box = box.parentElement;
    if (!box) box = document;
    const cb = [...box.querySelectorAll('input[type=checkbox]')].find(c => !c.checked);
    if (cb) { cb.click(); log('☑ 勾「今日不再提醒」'); }
    const ok = [...box.querySelectorAll('button')].find(b => visible(b) && norm(b) === '確定');
    if (ok) { press(ok); log('🔔 關掉「離線掛機提醒」'); return true; }
    const x = [...box.querySelectorAll('button[aria-label="關閉此視窗"], button.er3411-close, button')].find(b => visible(b) && /^[×✕]?$/.test((b.innerText || '').trim()));
    if (x) { press(x); log('🔔 按 × 關掉「離線掛機提醒」'); return true; }
    log('⚠ 看到「離線掛機提醒」但找不到確定／×'); return true;
  }
  setInterval(() => { if (step === 'done' || step === 'fail' || step === 'hunt') dismissOffline(); }, 5000);

  // 關掉所有開著的視窗（右上角紅色 ×）
  // 遊戲跳出來的公告／活動／改版說明：腳本關掉之前先把內容存起來，中控「📢 遊戲公告」可以看
  function saveNews(el, force) { try {
    const tx = ((el && (el.innerText || el.textContent)) || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim().replace(/(\n\s*(我知道了|確定|關閉|×|✕))+$/, ''); if (tx.length < 12 || tx.length > 6000) return;
    const title = tx.split('\n')[0].slice(0, 40); if (!force && !/活動|公告|改版|更新|維護|獎勵|限時|通知|補償|福利|小提醒/.test(title)) return;
    const N = GM_getValue('news', []) || [], key = tx.slice(0, 300); if (N.some(x => x.text.slice(0, 300) === key)) return;
    N.unshift({ t: Date.now(), by: (typeof acc === 'object' && acc && acc.c) || '', title, text: tx.slice(0, 4000) }); GM_setValue('news', N.slice(0, 20)); log('📢 存下一則遊戲公告：' + title);
    const bm = tx.match(/[^\n。]{0,30}(經驗|掉寶|掉落|金幣|天幣)[^\n。]{0,12}(加倍|雙倍|翻倍|[2-9](?:\.\d)?\s*倍|提升\s*\d+\s*%|增加\s*\d+\s*%)[^\n。]{0,30}/);
    if (bm) { const E = GM_getValue('evtBoost', null); if (!E || E.key !== key) { GM_setValue('evtBoost', { t: Date.now(), key, title, line: bm[0].trim().slice(0, 90), st: 'ask' }); log('🎉 公告有加成活動：' + bm[0].trim().slice(0, 60) + '（等你在中控同意才換圖）'); try { notify('🎉 加成活動：' + title, bm[0].trim().slice(0, 90) + '\n要換到最賺的圖嗎？到中控按「同意換圖」', 4); } catch (e) {} } }
  } catch (e) {} }
  // 登入畫面／遊戲中跳出來、有「關閉」鈕的活動公告（例：聖誕活動）：每 1.5 秒看一眼，內容先存起來
  _si(() => { try { if (CONSOLE_ONLY) return;
    for (const b of document.querySelectorAll('button')) { if (!/^(關閉|我知道了)$/.test((b.innerText || '').trim()) || !visible(b)) continue;
      let r = b.parentElement; for (let k = 0; k < 7 && r && r !== document.body && (r.innerText || '').trim().length < 60; k++) r = r.parentElement;
      if (!r || r === document.body || r === document.documentElement) continue;
      const rt = r.innerText || ''; if (!/今天不再顯示|今日不再顯示|不再提示/.test(rt) && !/^我知道了$/.test((b.innerText || '').trim())) continue;   // 只收活動／公告彈窗，遊戲自己的功能視窗（掛機設定、角色資訊…）不算
      if (/掛機設定|角色資訊|能力資訊|離線掛機提醒/.test(rt.slice(0, 80))) continue;
      const cp = r.cloneNode(true); cp.querySelectorAll('button,label,input').forEach(x => { if (/^(關閉|我知道了|今天不再顯示|×|✕)?$/.test((x.innerText || x.textContent || '').trim())) x.remove(); });
      cp.style.cssText = 'position:fixed;left:-9999px;top:0;width:480px'; document.body.appendChild(cp); try { saveNews(cp, true); } finally { cp.remove(); } }
  } catch (e) {} }, 1500);
  try { if (GM_getValue('newsV', 0) !== 2) { GM_setValue('newsV', 2); GM_setValue('news', []); } } catch (e) {}   // 清掉舊版誤收的功能視窗
  const popRoot = b => b.closest('dialog,section,[role=dialog],.modal') || (b.parentElement && b.parentElement.parentElement) || b.parentElement;
  function closePopups() {
    try { document.querySelectorAll('button[aria-label="關閉此視窗"], button.er3411-close').forEach(b => { if (visible(b)) saveNews(popRoot(b)); }); } catch (e) {}
    document.querySelectorAll('button[aria-label="關閉此視窗"], button.er3411-close').forEach(b => { if (visible(b)) try { b.click(); } catch (e) {} });
  }

  // ════════ 飽食度：低於 50% 就吃背包裡的食物，吃到 80% ════════
  // 飽食度低於 19% 自然回復會停止；食物靠「掛機設定 → 自動補給」補（肉 1 天幣）
  const FOODS = ['肉', '麵包', '熊肉', '山豬肉', '漂浮之眼肉', '蛋', '烤薄餅'];
  let foodBusy = 0, foodWarnAt = 0;
  async function checkFood() {
    if (foodBusy || (step !== 'done' && step !== 'hunt')) return;
    const el = document.querySelector('.mobile-hud-stat.food'); if (!el) return;
    const pct = () => parseInt(el.innerText, 10);
    if (!(pct() < 50)) return;
    foodBusy = 1;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    try {
      const start = pct(); let ate = 0, opened = false;
      const tile = () => [...document.querySelectorAll('button.bag-tile')].find(b => FOODS.includes(b.dataset.itemKey));
      if (!tile()) { const bag = [...document.querySelectorAll('button,a,div')].find(b => visible(b) && b.children.length < 4 && (b.innerText || '').trim() === '背包'); if (bag) { bag.click(); opened = true; await wait(1200); } }
      for (let k = 0; k < 20 && pct() < 80; k++) {
        const t = tile(); if (!t) break;
        t.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); ate++; await wait(800);
      }
      if (opened) closePopups();
      if (ate) log(`🍖 飽食度 ${start}% → ${pct()}%（吃了 ${ate} 個食物）`);
      if (pct() < 50 && Date.now() - foodWarnAt > 30 * 60000) { foodWarnAt = Date.now(); log(`⚠ 飽食度 ${pct()}%，身上沒有食物了（請確認自動補給有「肉」）`); }
    } catch (e) { log('💥 吃東西錯誤：' + e.message); }
    foodBusy = 0;
  }
  setInterval(checkFood, 60 * 1000);
  setTimeout(checkFood, 25 * 1000);

  // ════════ 寵物：少了才補，而且只補「你最後自己放的那種」裡等級最高的；別種寧可空著也不放，你正在換的時候不插手 ════════
  let petBusy = 0, petFailAt = 0, petLow = 0, petHand = 0, petMine = 0; const petSkip = {};
  const petRows = () => [...document.querySelectorAll('.pet-row')].map(r => { const t = (r.innerText || '').replace(/\s+/g, ' ').trim(), m = t.match(/^(\S+)\s*Lv\.\s*(\d+)/) || [], b = r.querySelector('.er-pcu-act'); return { r, t, b, bt: b ? norm(b) : '', k: m[1] || '', lv: +m[2] || 0, out: /出戰中/.test(t), dead: /HP\s*0\s*\//.test(t) }; }).filter(o => o.k);
  const petWant = () => { const w = GM_getValue('petWant' + slot, null); return w && w.length ? w : ['貓']; };
  const petPick = L => { const w = petWant(); return L.filter(o => !o.out && !o.dead && o.b && o.bt === '出戰' && w.includes(o.k) && (petSkip[o.k + o.lv] || 0) < 3).sort((a, b) => b.lv - a.lv)[0]; };
  const petSaw = L => { const out = L.filter(o => o.out); if (petHand > petMine && Date.now() - petHand > 60000 && out.length) { const w = [...new Set(out.map(o => o.k))]; if (w.join() !== petWant().join()) { GM_setValue('petWant' + slot, w); log('🐾 記住你放的寵物：' + w.join('、') + '，以後只補這種'); } } };
  async function checkPets() {
    if (step !== 'done' || petBusy || whBusy || supplyBusy || cmdBusy || petWant().includes('不補') || Date.now() - petFailAt < 10 * 60000) return;
    if (Date.now() - GM_getValue('noPet' + slot, 0) < 6 * 3600 * 1000 || Date.now() - petHand < 180000) return;
    const entry = document.getElementById('er-pet-entry'); if (!visible(entry)) return;
    const cnt = () => { const m = norm(entry).match(/(\d+)\/(\d+)/); return m ? [+m[1], +m[2]] : null; };
    // 12/30 被舊版換掉的（大陸雞 1 隻、柳丁 2 隻）只還原這一次
    const fix = (slot === '2' || slot === '5') && !GM_getValue('petFix' + slot, 0);
    let c = cnt(); if (!c) return; const full = c[0] >= c[1]; if (full) petLow = 0; if (full && !fix) return;
    if (!full && !petLow) { petLow = Date.now(); return; }   // 先等一分鐘，確定不是你正在換
    if ([...document.querySelectorAll('button[aria-label="關閉此視窗"], button.er3411-close, .pet-row')].some(visible) && (full || Date.now() - petLow < 10 * 60000)) return;   // 你開著視窗就不動
    petBusy = 1; const wait = ms => new Promise(r => _st(r, ms));
    try {
      const before = c[0]; if (!document.querySelector('.pet-row')) { entry.click(); await wait(1500); for (let k = 0; k < 8 && !document.querySelector('.pet-row'); k++) await wait(700); }
      const put = async o => { const n0 = (cnt() || [0])[0]; o.b.click(); for (let k = 0; k < 4; k++) { await wait(1000); if ((cnt() || [0])[0] > n0) break; } const ok = (cnt() || [0])[0] > n0; if (ok) log(`🐾 放出寵物：${o.k} Lv.${o.lv}`); else petSkip[o.k + o.lv] = (petSkip[o.k + o.lv] || 0) + 1; return ok; };
      if (fix && full) { for (let k = 0; k < 2; k++) { const L = petRows(), bad = L.filter(o => o.out && o.k !== '貓').sort((a, b) => a.lv - b.lv)[0], cat = L.filter(o => !o.out && !o.dead && o.k === '貓' && o.lv > 5 && o.bt === '出戰').sort((a, b) => b.lv - a.lv)[0];
          if (!L.length) break; if (!bad || !cat) { GM_setValue('petFix' + slot, Date.now()); break; } if (!/^(收回|召回|休息|取消出戰)$/.test(bad.bt)) { log(`⚠ 想把${bad.k}換回貓，但按鈕寫的是「${bad.bt}」，沒有動`); GM_setValue('petFix' + slot, Date.now()); break; }
          const n0 = cnt()[0]; bad.b.click(); for (let j = 0; j < 5 && cnt()[0] >= n0; j++) await wait(1000); if (cnt()[0] >= n0) break; log(`🐾 收回 ${bad.k} Lv.${bad.lv}`); const again = petRows().filter(o => !o.out && !o.dead && o.k === '貓' && o.bt === '出戰').sort((a, b) => b.lv - a.lv)[0]; if (!again || !(await put(again))) break; }
        if (petRows().filter(o => o.out).every(o => o.k === '貓')) { GM_setValue('petFix' + slot, Date.now()); GM_setValue('petWant' + slot, ['貓']); log('🐾 昨天被腳本換掉的寵物已經換回貓'); } }
      else for (let k = 0; k < 6 && (c = cnt()) && c[0] < c[1]; k++) { const o = petPick(petRows()); if (!o || !(await put(o))) break; }
      const L = petRows(); if (L.length) GM_setValue('pets' + slot, { t: Date.now(), list: L.filter(o => o.out).map(o => [`${o.k} Lv.${o.lv}`, (o.t.match(/HP\s*(\d+\s*\/\s*\d+)/) || [])[1] || '']), own: L.length, all: L.map(o => [o.k, o.lv, o.out ? 1 : 0, o.dead ? 1 : 0]) });
      const more = petPick(L); c = cnt(); if (!document.querySelector('.pet-row') && c && !c[0]) { GM_setValue('noPet' + slot, Date.now()); log('🐾 這個角色沒有寵物，6 小時內不再檢查'); } closePopups();
      if (c && c[0] < c[1]) { if (more) petFailAt = Date.now() - 8.5 * 60000; else { petFailAt = Date.now() + 20 * 60000; log(`⚠ 寵物只有 ${c[0]}/${c[1]} 隻出戰，沒有可以放的${petWant().join('、')}了，別種不會自己放，30 分鐘後再看`); } } else { for (const k in petSkip) delete petSkip[k]; if (c && c[0] > before) log(`🐾 寵物出戰 ${c[0]}/${c[1]}`); }
    } catch (e) { log('💥 寵物檢查錯誤：' + e.message); petFailAt = Date.now(); }
    petMine = Date.now(); petBusy = 0;
  }
  setInterval(checkPets, 60 * 1000);
  setTimeout(checkPets, 20 * 1000);

  // ════════ 控制台：5 組狀態、戰鬥／掉落紀錄、下拉選地圖傳送 ════════
  const FEED = [];
  function feedPush(cat, t) { const d = new Date(); FEED.push([`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`, cat, t.slice(0, 60), Date.now()]); if (FEED.length > 14) FEED.shift(); }
  const hudCache = {};
  function hudText(key, re) {
    let e = hudCache[key];
    if (!e || !e.isConnected || !re.test((e.textContent || '').trim())) e = hudCache[key] = [...document.querySelectorAll('#gameScreen *, .game-wrap *')].find(x => x.children.length === 0 && re.test((x.textContent || '').trim()));
    return e ? e.textContent.trim() : '';
  }
  function curZone() {
    const e = document.querySelector('.arena-top strong') || document.querySelector('.tlg-r1 span');
    const z = e ? (e.textContent || '').trim() : '';
    if (z && !/安全區|村$|村莊/.test(z)) GM_setValue('zone' + slot, z);
    return z || GM_getValue('zone' + slot, '');
  }
  // 每 4 秒回報自己的狀態給共用儲存
  setInterval(() => {
    try {
      if (!document.querySelector('button.mobile-ats')) { GM_setValue('st' + slot, { t: Date.now(), state: stateOf(), name: acc.c, feed: FEED }); return; }
      const w = (document.querySelector('.mobile-hud-stat.weight') || document.querySelector('[data-weight-state]')), pe = document.getElementById('er-pet-entry');
      GM_setValue('st' + slot, {
        t: Date.now(), state: stateOf(), name: acc.c,
        lv: (document.querySelector('.mobile-id-stack small') || document.querySelector('.mobile-id-stack') || {}).innerText?.split('\n')[0] || '',
        hp: hudText('hp', /^HP\s*\d+\s*\/\s*\d+$/), mp: hudText('mp', /^MP\s*\d+\s*\/\s*\d+$/), exp: hudText('exp', /^EXP\s*[\d.]+%$/),
        food: (document.querySelector('.mobile-hud-stat.food') || {}).innerText || '', weight: w ? w.innerText.trim() : '',
        gold: (document.querySelector('.mobile-gold b') || {}).innerText || '', pets: pe ? norm(pe).replace('寵物', '') : '',
        zone: curZone(), feed: FEED, pt: (typeof ptyN === 'number' ? ptyN : 0), ptm: (typeof ptyM !== 'undefined' ? ptyM : null),
      });
    } catch (e) {}
  }, 4000);
  // 接收控制台的指令：傳送到指定地圖
  let cmdBusy = false;
  setInterval(async () => {
    const c = GM_getValue('cmd' + slot, null);
    if (c && c.done === 'ok' && c.map && !GM_getValue('home' + slot, '') && !c.homed) { GM_setValue('home' + slot, c.map); GM_setValue('cmd' + slot, { ...c, homed: 1 }); }   // 中控傳送過的地圖＝固定地圖
    if (!c || cmdBusy || c.done || Date.now() - c.t > 30 * 60000 || !document.querySelector('button.mobile-ats')) return;
    cmdBusy = true; GM_setValue('cmd' + slot, { ...c, got: Date.now() });   // 告訴中控：遊戲收到了
    const wait = ms => new Promise(r => setTimeout(r, ms));
    try {
      if (c.type === 'wh') { GM_setValue('cmd' + slot, { ...c, done: 'ok' }); cmdBusy = false; goWarehouse('中控指令'); return; }
      if (c.type === 'town') { GM_setValue('cmd' + slot, { ...c, done: 'ok' }); GM_setValue('hold' + slot, 1); log('🎮 控制台指令：回村並停在村莊'); closePopups(); await wait(400); if (!leaf(/安全區休息中/)) { const rb = [...document.querySelectorAll('button.mobile-return-town')].find(visible) || [...document.querySelectorAll('button')].find(b => visible(b) && /^回村$/.test((b.innerText || '').trim())); if (rb) rb.click(); else log('⚠ 找不到「回村」按鈕'); } cmdBusy = false; return; }
      if (c.type === 'reload') { GM_setValue('cmd' + slot, { ...c, done: 'ok' }); log('🎮 控制台指令：重整這一組'); sessionStorage.setItem('pipiRetry', '0'); location.reload(); return; }
      GM_setValue('hold' + slot, 0); log('🎮 控制台指令：傳送到「' + c.map + '」');
      closePopups(); await wait(500);
      const rv = document.getElementById('er-revive-town'); if (visible(rv)) { markDeath('press'); press(rv); await wait(3500); }
      const panel = document.querySelector('section.zone-panel');
      const tab = panel && panel.querySelector('[data-zone-tab=dungeon]'); if (tab) tab.click();
      const item = panel && [...panel.querySelectorAll('.zone-item')].find(b => !/安全區|尚未開放/.test(b.textContent || ''));
      if (item) item.click(); await wait(1800);
      const d = [...document.querySelectorAll('.er3412-teleports')].find(visible);
      tpSave(d); const key = c.map.replace(/\s+/g, '').replace('－', '');
      const row = d && [...d.querySelectorAll('button')].find(b => tpNameOf(b).replace(/\s+/g, '').replace('－', '') === key && /天幣|建議防禦/.test(norm(b)) && !/尚未開放|安全樓層/.test(norm(b)));
      if (!row) { log('⚠ 控制台：傳送清單裡找不到「' + c.map + '」'); GM_setValue('cmd' + slot, { ...c, done: 'fail' }); closePopups(); cmdBusy = false; return; }
      { const cm = (row.innerText || '').match(/(\d[\d,]*)\s*天幣/); if (cm) ev('spend', '傳送', num(cm[1])); }
      press(row); GM_setValue('zone' + slot, c.map); GM_setValue('cmd' + slot, { ...c, done: 'ok' });
      await wait(4000);
      log('🎮 已傳送到「' + c.map + '」，重整後開始掛機'); sessionStorage.setItem('pipiRetry', '0'); location.reload();
    } catch (e) { log('💥 控制台指令錯誤：' + e.message); GM_setValue('cmd' + slot, { ...c, done: 'fail' }); cmdBusy = false; }
  }, 1000);
  // 每 6 小時、遊戲改版後、或中控按「更新地圖清單」：由活著且編號最小的視窗打開傳送清單看一眼就關掉（只看，不傳送）
  let tpLast = 0;
  setInterval(async () => { if (CONSOLE_ONLY || DEAD || PAUSE || step !== 'done' || cmdBusy || cfgBusy || mktBusy || whBusy || supplyBusy || petBusy || ruiBusy || craftBusy || sandBusy || emg.busy) return;
    const hb = GM_getValue('hb', {}) || {}, now = Date.now(), al = Object.keys(hb).filter(k => now - hb[k][0] < 2 * 60000).map(Number).sort((a, b) => a - b); if (al[0] !== +slot) return;
    const T = GM_getValue('tpAll', null), q = +GM_getValue('tpq', 0) || 0, gv = (GM_getValue('gameVer', null) || {}).v || ''; if (T && T.t > q && now - T.t < 6 * 3600e3 && (!gv || T.v === gv)) return;
    if (now - tpLast < 10 * 60000 && !(q > tpLast)) return; tpLast = now;
    if ([...document.querySelectorAll('button[aria-label="關閉此視窗"], button.er3411-close, section.er-ats-window, dialog[open]')].some(visible)) { tpLast = now - 9 * 60000; return; }
    cmdBusy = true; const wait = ms => new Promise(r => setTimeout(r, ms));
    try { const p = document.querySelector('section.zone-panel'), tb = p && p.querySelector('[data-zone-tab=dungeon]'); if (tb) tb.click(); const it = p && [...p.querySelectorAll('.zone-item')].find(b => !/安全區|尚未開放/.test(b.textContent || '')); if (it) it.click(); await wait(1800);
      const n = tpSave([...document.querySelectorAll('.er3412-teleports')].find(visible)); log(n >= 40 ? `🗺 更新傳送清單：${n} 張地圖` : `⚠ 傳送清單只讀到 ${n} 張`); } catch (e) {}
    closePopups(); cmdBusy = false; }, 20000);
  // 排程：到了設定的時間（10 分鐘內）就自動下「傳送到那張地圖」的指令，每天一次
  setInterval(() => {
    const d = new Date(), nowM = d.getHours() * 60 + d.getMinutes(), day = d.toDateString();
    for (const e of (GM_getValue('sched' + slot, []) || [])) {
      const [h, m] = e.hm.split(':').map(Number), at = h * 60 + m, key = day + ' ' + e.hm;
      if (nowM >= at && nowM < at + 10 && GM_getValue('schedDone' + slot, '') !== key) { GM_setValue('schedDone' + slot, key); GM_setValue('cmd' + slot, { t: Date.now(), map: e.map }); log(`⏰ 排程 ${e.hm}：傳送到「${e.map}」`); }
    }
  }, 30000);
  // 負重到 45% → 手機通知（每 3 小時最多一次），賣或存由你決定
  setInterval(() => {
    const w = (document.querySelector('.mobile-hud-stat.weight') || document.querySelector('[data-weight-state]')), pc = w ? parseInt(w.innerText, 10) : 0;
    if (pc >= 45 && Date.now() - GM_getValue('wAlert' + slot, 0) > 3 * 3600e3) { GM_setValue('wAlert' + slot, Date.now()); log(`🎒 負重 ${pc}%，發通知`); notify(`🎒 第${slot}組 ${acc.c} 負重 ${pc}%`, '到 50% 回血回魔會停止。請整理背包（賣掉或存倉庫）。', 4); }
  }, 5 * 60000);
  // 死亡保護：同一張地圖 30 分鐘內死 2 次 → 通知並建議低一階的地圖（換不換由使用者決定）
  function onDeath() {
    const z = curZone(), now = Date.now();
    const d = (GM_getValue('deaths' + slot, []) || []).filter(e => now - e[0] < 30 * 60000); d.push([now, z]); GM_setValue('deaths' + slot, d);
    log(`💀 死亡（${z || '地圖不明'}），30 分鐘內第 ${d.filter(e => e[1] === z).length} 次`);
    if (now - GM_getValue('deathN' + slot, 0) > 10 * 60000) { GM_setValue('deathN' + slot, now); notify(`💀 第${slot}組 ${acc.c} 死亡`, `地點：${z || '不明'}。腳本會自動傳回去繼續掛。`, 4); }
    if (!z || d.filter(e => e[1] === z).length < 2) return;
    const cur = ZONE_LV[z], ac = GM_getValue('ac' + slot, null); if (cur == null) return;
    const lower = Object.keys(ZONE_AC).filter(n => ZONE_LV[n] != null && ZONE_LV[n] <= cur - 3 && !AVOID.test(n) && (ac == null || ac <= ZONE_AC[n])).sort((a, b) => ZONE_LV[b] - ZONE_LV[a])[0];
    if (!lower) { notify(`💀 第${slot}組 ${acc.c} 在「${z}」連死 2 次`, '找不到更低階的地圖，請手動處理。', 5); return; }
    GM_setValue('deaths' + slot, []);
    log(`🛡 「${z}」連死 2 次，建議改掛「${lower}」（等你決定，不會自動換）`);
    notify(`💀 第${slot}組 ${acc.c} 在「${z}」連死 2 次`, `建議改掛「${lower}」（怪物平均 Lv.${ZONE_LV[lower]}）。要換請到中控按「換地圖」。`, 5);
  }
  // ════════ 自動存倉庫：負重到門檻 → 回村 → 把「必備品以外」的東西全部存進倉庫（存入免費、帳號共用，領出每種 30 天幣）→ 傳回固定地圖 ════════
  const WH_KEEP = /天幣|藥水|卷軸|箭$|肉$|胡蘿蔔|水果|骨頭碎片|^蛋$|糖果|烤薄餅|餅乾|項圈|精靈玉|魔法寶石|新手指南|燈籠|召喚石|磨刀石|惡魔之血|伊娃的祝福|安特的樹枝|水晶|通行證|口哨|娃娃/;
  const whKeepExtra = () => String(GM_getValue('whKeep', '') || '').split(/[,，、\s]+/).filter(Boolean);
  const hudWeight = () => { const w = document.querySelector('.mobile-hud-stat.weight') || document.querySelector('[data-weight-state]'); return w ? +(((w.innerText || w.textContent || '').match(/(\d+)\s*%/) || [])[1] || 0) : 0; };
  // 存倉規則：你在中控「🎒 背包」逐項勾選的優先；沒勾過的照內建必備品清單
  const whIsKeep = n => /^天幣$/.test(n) || (GM_getValue('protect', []) || []).includes(n) || (GM_getValue('whRule', {}) || {})[n] !== 'put';   // 預設全部留在身上；只有你在中控「背包」打勾的才存倉庫
  const whAnyPut = () => Object.values(GM_getValue('whRule', {}) || {}).includes('put');
  let whBusy = false;
  // 負重到門檻：先回村等自動販售把清單上的東西賣掉；賣完還是重，才把打勾的存倉
  async function sellThenStore(th) {
    if (whBusy || PAUSE || craftBusy) return; whBusy = true; GM_setValue('whLast' + slot, Date.now());
    const wait = ms => new Promise(r => _st(r, ms)), w0 = hudWeight(), n0 = ST.ev.filter(e => e[1] === 'sell').length;
    try {
      log(`🛒 負重 ${w0}%：先回村，看自動販售能不能清掉`); closePopups(); await wait(500);
      if (!leaf(/安全區休息中/)) { const rb = [...document.querySelectorAll('button.mobile-return-town')].find(visible) || [...document.querySelectorAll('button')].find(b => visible(b) && /^回村$/.test((b.innerText || '').trim())); if (!rb) throw new Error('找不到「回村」'); rb.click(); await wait(4500); }
      for (let k = 0; k < 8 && hudWeight() >= th; k++) await wait(2500);
    } catch (e) { log('⚠ 回村販售失敗：' + e.message); }
    const w1 = hudWeight(), sold = ST.ev.filter(e => e[1] === 'sell').length - n0; whBusy = false;
    log(`🛒 回村後負重 ${w0}% → ${w1}%，這趟記到 ${sold} 筆販售`);
    GM_setValue('sellTripMiss' + slot, sold || w1 < w0 ? 0 : +GM_getValue('sellTripMiss' + slot, 0) + 1);
    if (w1 >= th && whAnyPut()) { await goWarehouse('販售後負重還有 ' + w1 + '%'); return; }
    if (w1 >= th) notify(`🎒 第${slot}組 ${acc.c} 負重 ${w1}%`, '回村販售後還是太重，而且沒有勾任何要存倉的東西。請到中控的背包勾選，或把東西加進販售清單。', 4);
    if (leaf(/安全區休息中/)) step = 'hunt';
  }
  async function goWarehouse(reason) {
    if (whBusy || PAUSE || craftBusy) return; whBusy = true; GM_setValue('whLast' + slot, Date.now());
    const wait = ms => new Promise(r => _st(r, ms)), btn = re => [...document.querySelectorAll('button')].find(b => visible(b) && re.test((b.innerText || '').trim()));
    const w0 = hudWeight();
    try {
      log(`📦 存倉庫開始（${reason}，負重 ${w0}%）`);
      closePopups(); await wait(500);
      if (!leaf(/安全區休息中/)) { const rb = [...document.querySelectorAll('button.mobile-return-town')].find(visible) || btn(/^回村$/); if (!rb) throw new Error('找不到「回村」'); rb.click(); await wait(4500); }
      { const c = btn(/繼續我的冒險/); if (c) { c.click(); await wait(1200); } }
      if (!leaf(/安全區休息中/)) throw new Error('沒有回到村莊');
      const nb = document.querySelector('button.mobile-find-npc'); if (nb) nb.click(); await wait(1500);
      const row = [...document.querySelectorAll('button.er-rs-npc-row')].find(b => /倉庫/.test(b.innerText || '') && !/旅館|血盟/.test(b.innerText || '')); if (!row) throw new Error('這個村莊找不到倉庫 NPC');
      row.click(); await wait(2500);
      const main = [...document.querySelectorAll('.er-whs-main')].find(visible); if (!main) throw new Error('倉庫對話沒打開');
      [...main.querySelectorAll('button')].find(b => (b.innerText || '').trim() === '存放物品').click(); await wait(2000);
      const d = [...document.querySelectorAll('section.er-wh2')].find(visible); if (!d) throw new Error('存入畫面沒打開');
      const all = [...d.querySelectorAll('button')].find(b => (b.innerText || '').trim() === '全部'); if (all) { all.click(); await wait(600); }
      const inv = {};   // 先看「領出」頁，記下共用倉庫現在有什麼
      try {
        const out = [...d.querySelectorAll('button')].find(b => (b.innerText || '').trim() === '領出');
        if (out) { out.click(); await wait(1200);
          [...d.querySelectorAll('.er-wh2-item')].forEach(b => { const n = (b.querySelector('.er-wh2-name') || b).textContent.trim(), c = num(((b.querySelector('.er-wh2-count') || {}).textContent || '').replace(/[^\d,]/g, '')); if (n) inv[n] = (inv[n] || 0) + c; });
          const inb = [...d.querySelectorAll('button')].find(b => (b.innerText || '').trim() === '存入'); if (inb) { inb.click(); await wait(900); }
          const all2 = [...d.querySelectorAll('button')].find(b => (b.innerText || '').trim() === '全部'); if (all2) { all2.click(); await wait(500); } }
      } catch (e) {}
      const extra = whKeepExtra(), put = [];
      for (const b of [...d.querySelectorAll('.er-wh2-item')].filter(visible)) {
        const n = (b.querySelector('.er-wh2-name') || b).textContent.trim();
        if (whIsKeep(n)) continue;
        if (b.getAttribute('aria-pressed') !== 'true') { b.click(); await wait(150); }
        put.push(n + ((b.querySelector('.er-wh2-count') || {}).textContent || '').replace('持有 ', '×'));
        inv[n] = (inv[n] || 0) + num(((b.querySelector('.er-wh2-count') || {}).textContent || '').replace(/[^\d,]/g, ''));
      }
      if (put.length) { [...d.querySelectorAll('button')].find(b => visible(b) && (b.innerText || '').trim() === '確認存入').click(); await wait(3000); }
      closePopups(); await wait(800);
      if (Object.keys(inv).length) GM_setValue('whInv' + slot, { t: Date.now(), by: acc.c, items: inv });
      const w1 = hudWeight();
      log(put.length ? `📦 已存入倉庫 ${put.length} 種：${put.join('、')}｜負重 ${w0}% → ${w1}%` : '📦 沒有可以存的東西（剩下的都是必備品）');
      const th = +GM_getValue('whAt', 40);
      if (th && w1 >= th) notify(`🎒 第${slot}組 ${acc.c} 存倉後負重還有 ${w1}%`, '剩下的都是必備品（藥水、卷軸、箭、食物）。請手動整理，或調整中控的保留清單。', 4);
    } catch (e) { log('⚠ 存倉庫失敗：' + e.message); closePopups(); }
    whBusy = false;
    if (leaf(/安全區休息中/)) { step = 'hunt'; }   // 交給「在村莊 → 傳送回固定地圖」接手
  }
  setInterval(() => {
    const th = +GM_getValue('whAt', 40); if (!th || step !== 'done' || whBusy) return;
    const miss = +GM_getValue('sellTripMiss' + slot, 0);
    if (!whAnyPut()) return;   // 沒有勾任何要存的東西就不用白跑一趟（負重 45% 另有手機通知）
    if (hudWeight() >= th && Date.now() - GM_getValue('whLast' + slot, 0) > 20 * 60000) goWarehouse('負重達 ' + th + '%');   // 遊戲的自動販售是原地賣的（不用回村），所以到門檻還這麼重＝身上都是沒在販售清單裡的東西，直接存倉
  }, 60000);

  // ════════ 寵物狀態：每 30 分鐘打開寵物視窗看一眼出戰中的寵物（等級、血量），給中控顯示 ════════
  setInterval(async () => {
    if (step !== 'done' || petBusy || whBusy || supplyBusy || cmdBusy || Date.now() - GM_getValue('petsAt' + slot, 0) < (petHand > petMine && Date.now() - petHand > 90000 && GM_getValue('petsAt' + slot, 0) < petHand + 60000 ? 0 : 30 * 60000)) return;
    if ([...document.querySelectorAll('button[aria-label="關閉此視窗"], button.er3411-close')].some(visible)) return;   // 你正在開別的視窗就不打擾
    const entry = document.getElementById('er-pet-entry'); if (!visible(entry)) return;
    GM_setValue('petsAt' + slot, Date.now()); petBusy = 1;
    try {
      entry.click(); await new Promise(r => _st(r, 1500));
      for (let k = 0; k < 8 && !document.querySelector('.pet-row'); k++) await new Promise(r => _st(r, 700));   // 背景視窗畫得慢，多等一下
      if (!document.querySelector('.pet-row') && /寵物\s*[1-9]/.test(entry.innerText || '')) { closePopups(); petBusy = 0; GM_setValue('petsAt' + slot, Date.now() - 25 * 60000); return; }   // 明明有出戰卻讀不到：不要蓋掉舊資料，5 分鐘後再試
      const list = [...document.querySelectorAll('.pet-row')].filter(r => /出戰中/.test(r.innerText || '')).map(r => { const t = (r.innerText || '').replace(/\s+/g, ' '); return [(t.match(/^(\S+)\s*Lv\.(\d+)/) || []).slice(1, 3).join(' Lv.'), (t.match(/HP\s*(\d+\s*\/\s*\d+)/) || [])[1] || '']; });
      { const L = petRows(); petSaw(L); GM_setValue('pets' + slot, { t: Date.now(), list, own: L.length, all: L.map(o => [o.k, o.lv, o.out ? 1 : 0, o.dead ? 1 : 0]) }); }
      closePopups();
    } catch (e) {}
    petBusy = 0;
  }, 60000);

  // ════════ 自動找最賺的地圖：候選地圖輪流各掛一段時間，結束後固定掛每小時天幣最高的那張 ════════
  setInterval(() => {
    const ab = GM_getValue('ab' + slot, null); if (!ab || !ab.maps || step !== 'done') return;
    const now = Date.now(); if (now - ab.start < ab.dur) return;
    if (ab.idx + 1 < ab.maps.length) {
      const m = ab.maps[ab.idx + 1]; GM_setValue('ab' + slot, { ...ab, idx: ab.idx + 1, start: now }); GM_setValue('home' + slot, m); GM_setValue('cmd' + slot, { t: now, map: m });
      log(`🔍 找最賺地圖：換到第 ${ab.idx + 2}/${ab.maps.length} 張「${m}」`); return;
    }
    const e = earnBy(slot, ab.t0), rank = ab.maps.filter(m => e[m] && e[m].ms >= 30 * 60000).map(m => [m, e[m].gold / (e[m].ms / 3600e3)]).sort((a, b) => b[1] - a[1]);
    GM_setValue('ab' + slot, null);
    if (!rank.length) { log('🔍 找最賺地圖：資料不足，沒有結論'); return; }
    GM_setValue('home' + slot, rank[0][0]); GM_setValue('cmd' + slot, { t: now, map: rank[0][0] });
    const txt = rank.map(r => `${r[0]} ${r[1] >= 0 ? '+' : ''}${Math.round(r[1]).toLocaleString()}／時`).join('、');
    log(`🔍 找最賺地圖結果：${txt} → 固定掛「${rank[0][0]}」`);
    notify(`🔍 第${slot}組 ${acc.c} 最賺的是「${rank[0][0]}」`, txt, 3);
  }, 60000);

  // ════════ 遠端掛機設定：把遊戲「掛機設定」每一頁的選項抄給中控，中控改了再回來代按 ════════
  const CFG_SKIP = /^自動販賣|新增物品$/;   // 自動販賣（賣了收不回）留在遊戲裡由你決定；「新增物品」是挑選清單不是設定
  const cfgWait = ms => new Promise(r => _st(r, ms));
  const cfgTxt = e => ((e && (e.innerText || e.textContent)) || '').replace(/\s+/g, ' ').trim();
  // 祝福／詛咒的物品：背包格的圖會帶 erBlessed=1（遊戲畫黃色光框）或 em.blessed；名稱補上「祝福的」才不會跟一般的混在一起
  const toneOf = t => { const im = t.querySelector('img'), u = (im && (im.currentSrc || im.src || '')) || '', a = (t.getAttribute('aria-label') || '') + ' ' + (t.title || ''), te = t.querySelector('[data-er-icon-tone],[data-er-tone]'), tn = te ? te.getAttribute('data-er-icon-tone') || te.getAttribute('data-er-tone') || '' : '';   // 交易所：圖是 /assets/item-tone/b-467.png、c-467.png，標題帶 data-er-tone="blessed|cursed"
    if (/erBlessed=1|\/item-tone\/b-/.test(u) || tn === 'blessed' || t.querySelector('em.blessed,.blessed') || /祝福/.test(a)) return 'b'; if (/erCursed=1|\/item-tone\/c-/.test(u) || tn === 'cursed' || t.querySelector('em.cursed,.cursed') || /詛咒/.test(a)) return 'c'; return ''; };
  const tileName = t => { const n = t.dataset.itemKey || t.title || ''; if (!n) return ''; const tn = toneOf(t); if (tn === 'b' && !/祝福/.test(n)) return '祝福的' + n; if (tn === 'c' && !/詛咒/.test(n)) return '詛咒的' + n; return n; };
  const CFG_CT = 'input:not([type=hidden]),select,button[aria-pressed]';
  function cfgItems(R) {
    const body = R.querySelector('.er-ats-body'), out = []; if (!body) return out; let sec = '', i = 0; const rows = new Map();
    const sib = (x, d) => { let s = d < 0 ? x.previousSibling : x.nextSibling; while (s && s.nodeType === 3 && !s.textContent.trim()) s = d < 0 ? s.previousSibling : s.nextSibling; if (!s) return ''; if (s.nodeType === 3) return s.textContent.trim().slice(0, 20); if (s.matches && (s.matches(CFG_CT) || s.querySelector(CFG_CT))) return ''; const t = cfgTxt(s); return t.length <= 20 ? t : ''; };
    body.querySelectorAll('h2,h3,h4,legend,b,strong,[class*=title],' + CFG_CT).forEach(e => {
      if (!visible(e)) return;
      if (!e.matches(CFG_CT)) { if (e.querySelector(CFG_CT) || e.closest('button,label,select')) return; const t = cfgTxt(e); if (t && t.length < 24) sec = t; return; }
      const it = { i: i++, sec }, tg = e.tagName; if (e.disabled) it.dis = 1;
      const row = e.closest('[class*="row"],label,li,tr') || e.parentElement; if (!rows.has(row)) rows.set(row, rows.size); it.r = rows.get(row);
      const first = [...row.children].find(c => !c.matches(CFG_CT) && !c.querySelector(CFG_CT) && cfgTxt(c)); it.rl = first ? cfgTxt(first).slice(0, 30) : '';
      it.pre = sib(e, -1); it.post = sib(e, 1); if (it.pre === it.rl) it.pre = '';
      const prev = out[out.length - 1]; if (prev && prev.r === it.r && prev.post && prev.post === it.pre) it.pre = '';
      if (tg === 'SELECT') { it.k = 'S'; it.v = (e.options[e.selectedIndex] || {}).text || ''; it.opts = [...e.options].map(o => o.text); it.label = it.pre || it.rl; }
      else if (tg === 'BUTTON') { it.k = 'T'; it.v = e.getAttribute('aria-pressed') === 'true'; it.label = cfgTxt(e) || e.title || e.getAttribute('aria-label') || ((e.querySelector('img') || {}).alt) || '（圖示）'; it.pre = it.post = ''; }
      else if (e.type === 'checkbox') { it.k = 'C'; it.v = e.checked; it.label = cfgTxt(e.closest('label') || e.parentElement).slice(0, 60); it.pre = it.post = ''; if (it.rl === it.label) it.rl = ''; }
      else if (e.type === 'number' || e.type === 'text' || e.type === 'tel') { it.k = 'N'; it.v = e.value; it.label = it.pre || it.rl; }
      else return;
      out.push(it);
    });
    return out;
  }
  const cfgCtl = R => [...R.querySelector('.er-ats-body').querySelectorAll('input:not([type=hidden]),select,button[aria-pressed]')].filter(visible);
  async function cfgOpen() {
    let R = [...document.querySelectorAll('section.er-ats-window')].find(visible);
    if (!R) { closePopups(); await cfgWait(400); const b = [...document.querySelectorAll('button')].find(x => visible(x) && /掛機設定/.test(x.innerText || '')); if (!b) return null; b.click(); await cfgWait(1300); R = [...document.querySelectorAll('section.er-ats-window')].find(visible); }
    return R || null;
  }
  async function cfgGo(R, name) {
    const [c, sub] = name.split(' / ');
    const cb = [...R.querySelectorAll('.er-rs-cats button')].find(b => cfgTxt(b) === c); if (!cb) return false; cb.click(); await cfgWait(650);
    if (sub) { const sb = [...R.querySelectorAll('.er-rs-subs button')].find(b => visible(b) && cfgTxt(b) === sub); if (!sb) return false; sb.click(); await cfgWait(650); }
    return true;
  }
  let cfgBusy = false;
  _si(async () => {
    const q = GM_getValue('cfgq' + slot, []) || []; if (!q.length || cfgBusy || CONSOLE_ONLY || DEAD) return;
    if (!document.querySelector('button.mobile-ats')) {   // 遊戲畫面沒載入：回報原因，不要讓中控一直空等
      if (document.querySelector('#username') || document.querySelector('#selectScreen')) return;   // 還在登入，等一下
      GM_setValue('cfgq' + slot, []); const c0 = GM_getValue('cfg' + slot, null) || { tabs: [] }; c0.t = Date.now(); c0.res = ['✗ 這一組的遊戲畫面在背景沒有載入完，沒辦法代按；已叫它重整，約 1 分鐘後再按一次重新讀取']; GM_setValue('cfg' + slot, c0);
      if (q.some(c => c.bag)) GM_setValue('bag' + slot, { t: Date.now(), items: {}, err: '這一組的遊戲畫面在背景沒有載入完，已叫它重整，約 1 分鐘後再按重新讀取' });
      if (Date.now() - (+sessionStorage.getItem('pipiBgReload') || 0) > 5 * 60000) { sessionStorage.setItem('pipiBgReload', Date.now()); log('🔄 背景畫面沒載入完，重整'); location.reload(); }
      return;
    }
    if (whBusy || supplyBusy || cmdBusy || petBusy) return;
    cfgBusy = true; GM_setValue('cfgq' + slot, []);
    if (q.some(c => c.bag)) {   // 讀背包給中控
      try {
        closePopups(); await cfgWait(400);
        const bb = [...document.querySelectorAll('button,a,div')].find(b => visible(b) && b.children.length < 4 && cfgTxt(b) === '背包'); if (bb) { bb.click(); await cfgWait(1400); }
        try { await bagLoadAll(); } catch (e) {}
        const items = {}, eq = {}; let dbg = '';
        document.querySelectorAll('button.bag-tile').forEach(t => { const n = tileName(t); if (!n) return; const c = num(((t.getAttribute('aria-label') || '').match(/數量\s*([\d,]+)/) || [])[1] || cfgTxt(t)) || 1; items[n] = (items[n] || 0) + c; if (/equip|worn|wearing|is-on|裝備中|使用中|已裝備/i.test(t.className + ' ' + (t.getAttribute('aria-label') || '') + ' ' + cfgTxt(t))) eq[n] = 1; if (/(^|\s)ON(\s|$)/.test(cfgTxt(t))) eq[n] = 1; if (!dbg && /^象牙塔/.test(n)) dbg = t.outerHTML.slice(0, 600); });
        try { const I = GM_getValue('icons', {}) || {}; let add = 0; document.querySelectorAll('button.bag-tile').forEach(t => { const n = String(tileName(t)).replace(/^\+\d+\s*/, '').trim(), im = t.querySelector('img'), u = im && (im.currentSrc || im.src); if (n && u && /^https?:/.test(u) && I[n] !== u) { I[n] = u; add++; } }); if (add) GM_setValue('icons', I); } catch (e) {}
        let C = {}; try { C = await bagCats(); } catch (e) {} try { await bagLoadAll(); } catch (e) {}
        const L = bagList(C);
        GM_setValue('bag' + slot, { t: Date.now(), items, eq, dbg, L, weight: hudWeight() });
        closePopups(); await cfgWait(400);
      } catch (e) { log('⚠ 讀背包失敗：' + e.message); }
      if (!q.some(c => !c.bag)) { cfgBusy = false; return; }
    }
    try {
      const R = await cfgOpen(); if (!R) throw new Error('打不開掛機設定');
      const cfg = GM_getValue('cfg' + slot, null) || { t: 0, tabs: [] }, touched = new Set(), res = [];
      for (const c of q) {
        if (c.scan || c.bag) continue;
        if (!(await cfgGo(R, c.tab))) { res.push(`✗ ${c.tab} 找不到`); continue; }
        const e = cfgCtl(R)[c.i], now = cfgItems(R).find(x => x.i === c.i);
        if (!e || !now || now.k !== c.k || (now.label || '').slice(0, 8) !== (c.label || '').slice(0, 8)) { res.push(`✗ ${c.tab}「${c.label}」位置變了，請按重新讀取`); touched.add(c.tab); continue; }
        if (c.k === 'N') setVal(e, String(c.v)), e.dispatchEvent(new Event('blur', { bubbles: true }));
        else if (c.k === 'C') { if (e.checked !== !!c.v) e.click(); }
        else if (c.k === 'T') { if ((e.getAttribute('aria-pressed') === 'true') !== !!c.v) e.click(); }
        else if (c.k === 'S') { const o = [...e.options].find(o => o.text === c.v); if (o) { e.value = o.value; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } }
        await cfgWait(500); touched.add(c.tab); res.push(`✓ ${c.tab}「${(c.label || '').slice(0, 16)}」→ ${c.v}`);
      }
      if (q.some(c => c.scan)) {
        const tabs = [];
        for (const cb of [...R.querySelectorAll('.er-rs-cats button')]) {
          const cn = cfgTxt(cb); cb.click(); await cfgWait(650);
          const subs = [...R.querySelectorAll('.er-rs-subs button')].filter(visible).map(cfgTxt);
          for (const sn of (subs.length ? subs : [''])) { const name = sn ? cn + ' / ' + sn : cn; if (CFG_SKIP.test(name) || /新增物品$/.test(sn)) continue; if (!(await cfgGo(R, name))) continue; tabs.push({ name, items: cfgItems(R) }); }
        }
        cfg.tabs = tabs;
      } else for (const name of touched) { if (await cfgGo(R, name)) { const t = cfg.tabs.find(x => x.name === name); if (t) t.items = cfgItems(R); } }
      cfg.t = Date.now(); cfg.res = res; GM_setValue('cfg' + slot, cfg);
      if (res.length) log('⚙ 中控改掛機設定：' + res.join('、'));
      const cl = [...R.querySelectorAll('footer button')].find(b => cfgTxt(b) === '關閉'); if (cl) cl.click(); else closePopups();
    } catch (e) { log('⚠ 遠端設定失敗：' + e.message); const c0 = GM_getValue('cfg' + slot, null) || { tabs: [] }; c0.t = Date.now(); c0.res = ['✗ ' + e.message]; GM_setValue('cfg' + slot, c0); }
    cfgBusy = false;
  }, 3000);

  // ════════ 統一販售清單：5 組共用一份（中控設定），每組自己把清單對齊：身上有、清單沒有的就加；清單有、共用清單沒有的就移除 ════════
  let sellBusy = false, sellAt = 0, sellSeen = -1;
  setInterval(async () => {
    if (step !== 'done' || sellBusy || whBusy || supplyBusy || cmdBusy || cfgBusy || ruiBusy || petBusy) return;
    const cfgS = GM_getValue('sellAll', null), ver = cfgS ? cfgS.t : 0;
    if (Date.now() - sellAt < (ver !== sellSeen ? 20000 : 15 * 60000)) return;
    if ([...document.querySelectorAll('button[aria-label="關閉此視窗"], button.er3411-close, section.er-ats-window, dialog[open]')].some(visible)) return;   // 你正在開別的視窗就不打擾
    const sb = [...document.querySelectorAll('button.mobile-ats-settings')].find(visible); if (!sb) return;
    sellBusy = true; sellAt = Date.now(); const w = ms => new Promise(r => _st(r, ms)), did = [];
    try {
      { const stale = document.getElementById('er-sdc-confirm'); if (stale && !stale.open) stale.remove(); }
      sb.click(); await w(1500);
      const R = [...document.querySelectorAll('section.er-ats-window')].find(visible); if (!R) throw new Error('打不開掛機設定');
      const cat = [...R.querySelectorAll('.er-rs-cats button')].find(b => cfgTxt(b) === '自動販賣'); if (!cat) throw new Error('找不到自動販賣'); cat.click(); await w(800);
      const sub = n => [...R.querySelectorAll('.er-rs-subs button')].filter(visible).find(b => cfgTxt(b) === n);
      const cur = () => [...R.querySelectorAll('.er-sell-list.er-ask-on .er-sell-item')].map(b => b.dataset.saleName).filter(Boolean);
      const bagItems = () => [...R.querySelectorAll('.er-sell-list:not(.er-ask-on) .er-sell-item')].filter(visible);
      if (sub('販售清單')) { sub('販售清單').click(); await w(700); }
      const want = cfgS && Array.isArray(cfgS.list) ? cfgS.list.filter(n => !(GM_getValue('protect', []) || []).includes(n)) : null;
      if (want) {
        // 移除共用清單裡沒有的
        for (const n of cur().filter(x => !want.includes(x))) {
          const it = [...R.querySelectorAll('.er-sell-list.er-ask-on .er-sell-item')].find(b => b.dataset.saleName === n); if (!it) continue;
          if (R.querySelectorAll('.er-sell-list.er-ask-on .er-sell-item[aria-selected="true"]').length) break;   // 有別的東西被選著：這輪不刪，免得刪錯
          it.click(); await w(500); const rm = [...R.querySelectorAll('.er-sell-remove')].find(b => visible(b) && !b.disabled);
          if (rm && R.querySelectorAll('.er-sell-list.er-ask-on .er-sell-item[aria-selected="true"]').length === 1) { rm.click(); await w(900); if (!cur().includes(n)) did.push('－' + n); }
        }
        // 加入身上有、清單還沒有的
        if (sub('新增物品')) { sub('新增物品').click(); await w(900); }
        const have = cur(), bag = bagItems(), need = want.filter(n => !have.includes(n) && bag.some(b => b.dataset.saleName === n));
        const stray = bag.filter(b => b.getAttribute('aria-selected') === 'true' && !need.includes(b.dataset.saleName)).map(b => b.dataset.saleName);
        if (need.length && !stray.length) {
          for (const n of need) { const it = bag.find(b => b.dataset.saleName === n); if (it && it.getAttribute('aria-selected') !== 'true') { it.click(); await w(350); } }
          const addB = [...R.querySelectorAll('.er-sell-add')].find(visible);
          if (addB) { addB.click(); await w(1300);
            const d = document.getElementById('er-sdc-confirm');
            if (d && d.open) { const asked = [...(d.innerText || '').matchAll(/〔([^〕]+)〕/g)].map(m => m[1]).filter(x => x !== '取消' && x !== '確定');
              if (asked.length && asked.every(x => want.includes(x))) { const y = d.querySelector('.er-sdc-yes'); if (y) { y.click(); await w(1300); } }
              else { const no = d.querySelector('.er-sdc-no'); if (no) no.click(); await w(500); log('⚠ 統一販售：確認框問的東西不在共用清單裡，已取消（' + asked.join('、') + '）'); } }
            await w(500); cur().filter(x => need.includes(x)).forEach(x => did.push('＋' + x));
          }
        } else if (stray.length) log('⚠ 統一販售：有別的物品被選著（' + stray.join('、') + '），這輪先不加');
        if (sub('販售清單')) { sub('販售清單').click(); await w(700); }
      }
      if (!sub('新增物品')) throw new Error('找不到新增物品分頁');
      const list = cur(); sub('新增物品').click(); await w(800);
      GM_setValue('sell' + slot, { t: Date.now(), list, bag: bagItems().map(b => b.dataset.saleName).filter(Boolean), on: !!(R.querySelector('.er-sell-toolbar input[type=checkbox]') || {}).checked });
      sellSeen = ver; if (did.length) log('🛒 統一販售清單：' + did.join('、'));
      const cl = R.querySelector('.er-rs-close') || [...R.querySelectorAll('footer button')].find(b => cfgTxt(b) === '關閉'); if (cl) cl.click(); else closePopups();
    } catch (e) { log('⚠ 統一販售清單失敗：' + e.message); try { const d = document.getElementById('er-sdc-confirm'); if (d && d.open) { const no = d.querySelector('.er-sdc-no'); if (no) no.click(); } closePopups(); } catch (e2) {} }
    sellBusy = false;
  }, 10000);

  // ════════ 遠端操作：把遊戲目前開著的視窗（文字＋所有按鈕／欄位）抄給中控，中控按了這邊代按 ════════
  const RUI_BLOCK = /銷毀|封印|PVP|與玩家交易|確認分配|離開遊戲/;   // 做了收不回的，先鎖住
  const RUI_CT = 'button,select,input:not([type=hidden]),textarea,[role=button]';
  const RUI_SKIP = '#pipiMenu,#pipiMB,#pipiStats,#pipiCon,.mobile-log-lines';
  // ════════ 職業標準設定：指定一隻當某職業的標準（存一份快照），同職業的其他隻自動照它改（自動販賣、自動補給不抄） ════════
  const STD_SKIP = /^自動(販賣|販售|補給)/;
  const myCls = () => { const st = GM_getValue('st' + slot, null), m = st && st.lv && String(st.lv).match(/Lv\.?\s*\d+\s*(\S+)/); return (m && m[1]) || ''; };
  // 用「區塊＋列名＋名稱＋前後文字＋第幾個」對應，不能只看第幾格：每隻學會的魔法不同，按鈕數量不一樣，位置會錯開
  const stdKeys = t => { const n = {}, m = new Map(); t.items.forEach(x => { const k = [x.sec || '', x.rl || '', x.label || '', x.k, x.pre || '', x.post || ''].join('|'); n[k] = (n[k] || 0) + 1; m.set(k + '#' + n[k], x); }); return m; };
  const stdDiff = (A, B) => { const L = []; A.tabs.forEach(ta => { if (STD_SKIP.test(ta.name)) return; const tb = B.tabs.find(x => x.name === ta.name); if (!tb) return; const mb = stdKeys(tb);
    stdKeys(ta).forEach((a, k) => { const b = mb.get(k); if (!b || b.dis || a.dis || String(b.v) === String(a.v)) return; if (a.k === 'S' && !(b.opts || []).includes(a.v)) return;
      L.push({ tab: ta.name, i: b.i, k: b.k, label: b.label, v: a.v }); }); }); return L; };
  let stdAsk = 0, stdPhase = '', stdAt = 0;
  setInterval(() => {
    if (!GM_getValue('clsStdSeed1', 0)) { GM_setValue('clsStdSeed1', 1); if (!(GM_getValue('clsStdMeta', {}) || {})['法師']) { const R0 = GM_getValue('clsStdReq', {}) || {}; R0['法師'] = { src: 2, t: Date.now() }; GM_setValue('clsStdReq', R0); } }   // 2026/12/20 Wei 指定：大陸雞現在的設定＝法師標準
    if (CONSOLE_ONLY || DEAD || step !== 'done' || cfgBusy) return; const c = myCls(); if (!c) return; const now = Date.now();
    const pend = (GM_getValue('cfgq' + slot, []) || []).length; if (pend) return;
    const cfg = GM_getValue('cfg' + slot, null), req = GM_getValue('clsStdReq', {}) || {};
    if (req[c] && +req[c].src === +slot) {   // 我被指定為這個職業的標準：讀一次最新設定，存成快照
      if (!stdAsk || stdPhase !== 'save') { stdAsk = now; stdPhase = 'save'; GM_setValue('cfgq' + slot, [{ scan: 1 }]); return; }
      if (cfg && cfg.t > stdAsk && cfg.tabs && cfg.tabs.some(t => t.items.length)) {
        const STD = GM_getValue('clsStd', {}) || {}; STD[c] = { src: slot, t: now, tabs: cfg.tabs.filter(t => !STD_SKIP.test(t.name)) }; GM_setValue('clsStd', STD);
        const M = GM_getValue('clsStdMeta', {}) || {}; M[c] = { src: slot, t: now, n: STD[c].tabs.reduce((a, t) => a + t.items.length, 0) }; GM_setValue('clsStdMeta', M);
        const R2 = GM_getValue('clsStdReq', {}) || {}; delete R2[c]; GM_setValue('clsStdReq', R2); stdAsk = 0; stdPhase = ''; log(`📌 已把這隻的掛機設定存成「${c}」標準（${M[c].n} 項），同職業的會自動照它改`); }
      else if (now - stdAsk > 5 * 60000) { stdAsk = 0; stdPhase = ''; }
      return; }
    const std = (GM_getValue('clsStd', {}) || {})[c]; if (!std || +std.src === +slot) return;
    const ok = GM_getValue('stdOk' + slot, null);
    if (ok && ok.ok && ok.v === std.t && now - ok.t < 6 * 3600e3) return;   // 已經一樣：6 小時再比一次
    if (now - stdAt < 2 * 60000 && stdPhase !== 'cmp') return;
    if (stdPhase !== 'cmp') { stdAt = now; stdAsk = now; stdPhase = 'cmp'; GM_setValue('cfgq' + slot, [{ scan: 1 }]); return; }   // 先讀自己現在的設定
    if (!cfg || !(cfg.t > stdAsk)) { if (now - stdAsk > 5 * 60000) stdPhase = ''; return; }
    const L = stdDiff(std, cfg); stdPhase = ''; stdAt = now;
    if (!L.length) { GM_setValue('stdOk' + slot, { t: now, v: std.t, ok: true, n: 0 }); return; }
    if (ok && ok.v === std.t && (ok.ok || ok.hand)) {   // 之前已經對齊過、現在不一樣＝Wei 自己改的：以他改的為準，不要蓋回舊標準
      GM_setValue('stdOk' + slot, { t: now, v: std.t, ok: true, hand: 1, n: 0, left: L.length }); if (!ok.hand) log(`📌 這隻有 ${L.length} 項設定跟「${c}」標準不同，是你後來改的，保留不動`); return; }
    if (ok && ok.v === std.t && (ok.tries || 0) >= 3) { GM_setValue('stdOk' + slot, { ...ok, t: now, ok: false, left: L.length }); return; }   // 改了 3 次還對不上的就不再硬改
    GM_setValue('cfgq' + slot, L.map(x => ({ tab: x.tab, i: x.i, k: x.k, label: x.label, v: x.v })).concat([{ scan: 1 }]));
    GM_setValue('stdOk' + slot, { t: now, v: std.t, ok: false, n: L.length, tries: (ok && ok.v === std.t ? ok.tries || 0 : 0) + 1 });
    log(`📌 照「${c}」標準（${DEFAULTS[std.src - 1][1].replace(/^大嶼山/, '')}）改了 ${L.length} 項掛機設定`);
  }, 30000);

  // ════════ 材料自動加工：中控勾「材料夠就自動做」的配方，身上材料夠就自己做（只用背包、不領倉庫） ════════
  let acAt = 0;
  setInterval(() => {
    if (CONSOLE_ONLY || DEAD || step !== 'done') return; const A = (GM_getValue('autoCraft', {}) || {})[slot]; if (!A || !Object.keys(A).length) return;
    if (Date.now() - acAt < 2 * 3600e3 || GM_getValue('craftq' + slot, null) && !(GM_getValue('craftq' + slot, null) || {}).st) return; const J0 = GM_getValue('craftq' + slot, null); if (J0 && J0.st === 'run') return;
    const b = GM_getValue('bag' + slot, null); if (!b || !b.items || Date.now() - b.t > 45 * 60000) return; acAt = Date.now();
    const st = GM_getValue('st' + slot, null) || {}, elf = /妖精/.test(st.lv || '') && !/黑暗妖精/.test(st.lv || ''), money = num(st.gold) || 0, bag = {}; for (const k in b.items) if (!(b.eq || {})[k]) bag[k] = num(b.items[k]);
    for (const name of Object.keys(A)) { const r = CRAFTS.find(x => x[2] === name && (elf || x[0] !== '妖精森林')); if (!r) continue; const n = Math.min(100, craftMax(r, bag, {}, elf, money)); if (n < 1) continue;
      const P = craftPlan(r, n * r[3], bag, {}, elf); if (!P.ok) continue;
      GM_setValue('craftq' + slot, { t: Date.now(), name: r[2], qty: n * r[3], take: {}, auto: 1, steps: P.steps.map(x => [x.r[0], x.r[1], x.r[2], x.b, x.r[7]]) });
      log(`⚙ 材料自動加工：${r[2]} ×${n * r[3]}（材料夠了）`); break; }
  }, 60000);

  // ════════ 手機主畫面小工具用的摘要（5 隻狀態、今天淨賺、每小時），由第一組負責算 ════════
  setInterval(() => {
    if (CONSOLE_ONLY || DEAD) return; const hb = GM_getValue('hb', {}) || {}, now = Date.now(), alive = Object.keys(hb).filter(k => now - hb[k][0] < 2 * 60000).map(Number).sort((a, b) => a - b); if (alive[0] !== +slot) return;
    const d = new Date(), dk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), C = []; let tot = 0, net = 0, ok = 0, gh = 0, ghn = 0;
    for (let i = 1; i <= SLOTS; i++) { const st = GM_getValue('st' + i, null) || {}, on = st.t && now - st.t < 120000, good = on && /✅/.test(st.state || ''), m = String(st.lv || '').match(/Lv\.?\s*(\d+)\s*(\S*)/) || [], g = num(st.gold) || 0; tot += g; if (good) ok++;
      const r = (GM_getValue('day' + i, {}) || {})[dk]; if (r) net += (r.g1 || 0) - (r.g0 || 0);
      let h = null; try { const e = earnBy(i, now - 3600e3); let ms = 0, gg = 0; for (const z in e) { ms += e[z].ms; gg += e[z].gold; } if (ms >= 900e3) { h = Math.round(gg / (ms / 3600e3)); gh += h; ghn++; } } catch (e) {}
      C.push({ n: DEFAULTS[i - 1][1].replace(/^大嶼山/, ''), lv: +m[1] || 0, cls: m[2] || '', z: st.zone || '', ok: good, on: !!on, gh: h }); }
    GM_setValue('wsum', { t: now, tot, net, ok, n: SLOTS, gh: ghn ? gh : null, c: C });
  }, 120000);


  // ════════ 能力值（力量、敏捷…）讀取：只看不改，用來比較哪種配點收益好；6 小時讀一次 ════════
  const ABN = [['str', '力量', 'STR'], ['dex', '敏捷', 'DEX'], ['con', '體質', 'CON'], ['int', '智力', 'INT'], ['wis', '精神', 'WIS'], ['cha', '魅力', 'CHA']];
  function abilParse() {
    let best = null;
    const dbg = [];
    document.querySelectorAll('div,section,table,ul,dl,dialog,aside').forEach(e => { if (e.closest('#pipiCon,#pipiStats,#selectScreen,#createScreen,[id*="create" i],[class*="create" i]')) return; const t = e.textContent || ''; if (t.length > 4000 || /[▾▴]/.test(t)) return;
      if (t.includes('力量') && dbg.length < 6 && t.length < 1500) dbg.push(((e.id ? '#' + e.id : '') + '.' + String(e.className || '').slice(0, 40) + ' ' + (visible(e) ? 'V ' : 'H ') + t.replace(/\s+/g, ' ').slice(0, 220)));
      if (ABN.filter(a => t.includes(a[1]) || t.includes(a[2])).length >= 5 && (!best || t.length < best.textContent.length)) best = e; });
    GM_setValue('abilDbg' + slot, dbg);
    if (!best) return null; const t = best.textContent.replace(/\s+/g, ' '), o = { t: Date.now() };
    for (const [k, zh, en] of ABN) { const m = t.match(new RegExp('(?:' + zh + '|' + en + ')[^\\d\\-]{0,6}(\\d{1,3})')); if (m) o[k] = +m[1];
      const m2 = t.match(new RegExp(en + '\\d{1,3}.{0,40}?狀態\\s*(\\d{1,3})')); if (m2) (o.tot = o.tot || {})[k] = +m2[1]; }   // 純點數＋道具＋裝備後的總值
    const ex = (re) => { const m = t.match(re); return m ? +m[1] : null; };
    o.mr = ex(/(?:魔防|MR)[^\d\-]{0,6}(\d{1,3})/); o.bonus = ex(/(?:剩餘|可分配|未分配)[^\d]{0,8}(\d{1,3})/); { const sh = best.closest('.mobile-sheet') || best.parentElement; const m = sh && (sh.textContent || '').match(/可分配\s*(\d{1,3})\s*點/); if (m) o.bonus = +m[1]; } o.raw = t.slice(0, 600);
    return ABN.filter(a => o[a[0]] != null).length >= 5 ? o : { t: o.t, fail: 1, raw: o.raw }; }
  let abAt = 0;
  setInterval(async () => {
    if (CONSOLE_ONLY || DEAD || step !== 'done' || cfgBusy || sellBusy || whBusy || supplyBusy || cmdBusy || ruiBusy || petBusy || craftBusy) return;
    const old = GM_getValue('abil' + slot, null), want = GM_getValue('abilq', 0);
    if (old && !old.fail && old.v === 2 && Date.now() - old.t < 6 * 3600e3 && !(want > old.t)) return;
    if (Date.now() - abAt < 5 * 60000 && !(want > abAt)) return; abAt = Date.now();
    let o = abilParse();
    if (!o || o.fail) {
      const b = [...document.querySelectorAll('button')].filter(x => visible(x) && !x.closest('#pipiCon,#pipiStats') && /^(角色|查看角色與裝備)$/.test(cfgTxt(x) || x.getAttribute('aria-label') || ''));
      for (const x of b) { x.click(); await cfgWait(1500); o = abilParse(); if (o && !o.fail) break; }
    }
    // 同一個角色面板裡的「裝備資訊」「怪物圖鑑」：只讀文字（給中控比較裝備、地圖用）
    try { const sh = [...document.querySelectorAll('section.mobile-sheet')].find(x => /能力資訊|裝備資訊/.test(x.textContent || ''));
      if (sh) { const grab = async lab => { const tb = [...sh.querySelectorAll('button,[role=tab],a,div')].find(x => x.children.length < 3 && (x.textContent || '').trim() === lab); if (!tb) return null; tb.click(); await cfgWait(1400);
          const body = sh.querySelector('.mobile-sheet-body') || sh; return { t: Date.now(), raw: (body.innerText || body.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').slice(0, 6000),
            html: [...body.querySelectorAll('*')].slice(0, 60).map(e => e.tagName + '.' + String(e.className || '').slice(0, 30)).join(' ') }; };
        const eq = await grab('裝備資訊'); if (eq) GM_setValue('eqRaw' + slot, eq);
        if (eq) try { // 一格一格點開看裝備的詳細資料（只看不改），存成「物品名稱 → 能力」給中控比較裝備
          const body = sh.querySelector('.mobile-sheet-body') || sh, info = GM_getValue('eqInfo' + slot, {}) || {}, worn = [], dbg = [];
          const slots = [...body.querySelectorAll('button.mobile-paperdoll-slot.equipped')];
          dbg.push('slots ' + slots.length + ' ' + slots.slice(0, 3).map(b => b.outerHTML.slice(0, 200)).join(' || '));
          for (const b of slots.slice(0, 16)) {
            const nm0 = String(b.title || (b.getAttribute('aria-label') || '').replace(/^[^：]*：/, '') || '').replace(/^\+\d+\s*/, '').trim(), sl0 = b.dataset.equipmentSlot || ''; if (!nm0) continue;
            const pin = () => [...document.querySelectorAll('.er-pinned,.er-tf,[role="tooltip"],div,section,dialog,aside')].filter(e => !e.closest('#pipiCon,#pipiStats') && !e.classList.contains('mobile-paperdoll'))
              .map(e => [e, (e.innerText || e.textContent || '').trim()]).filter(([e, t]) => t.length > 8 && t.length < 1500 && t.includes(nm0) && /重量|防禦|傷害|材質/.test(t) && !/點裝備查看/.test(t)).sort((a, c) => a[1].length - c[1].length)[0];
            const old = pin(); if (old && old[0].isConnected) { const c0 = [...old[0].querySelectorAll('button')].find(x => /^(關閉|×|✕)$/.test(cfgTxt(x)) || /關閉/.test(x.getAttribute('aria-label') || '')); if (c0) { c0.click(); await cfgWait(300); } }
            b.click(); await cfgWait(1000); let pop = pin(); if (!pop) { await cfgWait(800); pop = pin(); }
            const how = 'click';
            if (pop) { const t = pop[1].replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n');
              info[nm0] = { t: Date.now(), raw: t.slice(0, 1200), who: +slot, sl: sl0 }; worn.push(nm0);
              if (dbg.length < 3) dbg.push('pop ' + pop[0].tagName + '.' + String(pop[0].className || '').slice(0, 40) + ' ' + t.slice(0, 200));
              const cl = [...pop[0].querySelectorAll('button')].find(x => /^(關閉|×|✕|返回)$/.test(cfgTxt(x)) || /關閉/.test(x.getAttribute('aria-label') || ''));
              if (dbg.length < 8) dbg.push('ok ' + how + ' ' + nm0);
              if (cl) { cl.click(); await cfgWait(400); }
              if (pop[0].isConnected && visible(pop[0])) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await cfgWait(300); } }
            else if (dbg.length < 8) dbg.push('nopop ' + nm0 + ' hits ' + [...document.querySelectorAll('div,section,dialog,aside')].filter(e => (e.textContent || '').includes(nm0) && (e.textContent || '').length < 3000).map(e => String(e.className || e.tagName).slice(0, 30) + ':' + (e.textContent || '').length).slice(0, 6).join(','));
          }
          if (worn.length) { GM_setValue('eqInfo' + slot, info); GM_setValue('eqWorn' + slot, { t: Date.now(), items: worn }); }
          GM_setValue('eqDbg' + slot, dbg); await grab('裝備資訊'); } catch (e) { GM_setValue('eqDbg' + slot, ['err ' + e.message + ' ' + String(e.stack || '').slice(0, 300)]); }
        const mb = await grab('怪物圖鑑'); if (mb) GM_setValue('mobRaw' + slot, mb);
        await grab('能力資訊'); } } catch (e) {}
    try { closePopups(); } catch (e) {}
    if (o && ['str', 'dex', 'con', 'int', 'wis', 'cha'].every(k => !(o[k] > 3))) return;   /* 讀到的是裝備加成（力量 +1…），不是能力值：不要蓋掉原本讀對的 */
    if (o) o.v = 11; GM_setValue('abil' + slot, o || { t: Date.now(), fail: 1, v: 11 });
  }, 30000);

  // ════════ 怪物過多自動瞬移：5 組統一（中控設定「怪物超過幾隻」，預設 6），每組自己對齊 ════════
  let tpAt = 0;
  setInterval(async () => {
    if (CONSOLE_ONLY || DEAD || step !== 'done' || cfgBusy || sellBusy || whBusy || supplyBusy || cmdBusy || ruiBusy || petBusy || craftBusy) return;
    const want = Math.max(1, Math.min(30, Math.round(+GM_getValue('tpMob', 6) || 6))), ok = GM_getValue('tpMobOk' + slot, null);
    if (ok && ok.ok && ok.v === want && Date.now() - ok.t < 6 * 3600e3) return;   // 已經對齊：6 小時再確認一次
    if (Date.now() - tpAt < 3 * 60000) return; tpAt = Date.now();
    if ([...document.querySelectorAll('button[aria-label="關閉此視窗"], button.er3411-close, section.er-ats-window, dialog[open]')].some(visible)) return;
    cfgBusy = true; const res = [];
    try {
      const R = await cfgOpen(); if (!R) throw new Error('打不開掛機設定');
      if (!(await cfgGo(R, '狩獵設定 / 狩獵設定'))) throw new Error('找不到狩獵設定');
      const find = () => { const its = cfgItems(R), ctl = cfgCtl(R); const en = its.find(x => x.sec === '怪物過多自動瞬移' && x.k === 'C' && /^啟用怪物過多/.test(x.label || '')), cn = its.find(x => x.sec === '怪物過多自動瞬移' && x.k === 'N' && /^隻/.test((x.post || '').trim())); return { its, en, cn, eE: en && ctl[en.i], cE: cn && ctl[cn.i] }; };
      let f = find(); if (!f.eE || !f.cE) throw new Error('找不到「怪物過多自動瞬移」');
      if (!f.eE.checked) { f.eE.click(); await cfgWait(500); res.push('開啟怪物過多自動瞬移'); }
      f = find(); if (String(f.cE.value) !== String(want)) { setVal(f.cE, String(want)); f.cE.dispatchEvent(new Event('blur', { bubbles: true })); await cfgWait(600); res.push('怪物超過 ' + want + ' 隻就瞬移'); }
      f = find(); const good = f.eE && f.eE.checked && String(f.cE.value) === String(want);
      GM_setValue('tpMobOk' + slot, { t: Date.now(), v: want, ok: good, got: f.cE ? +f.cE.value : null });
      const cfg = GM_getValue('cfg' + slot, null); if (cfg && cfg.tabs) { const t = cfg.tabs.find(x => x.name === '狩獵設定 / 狩獵設定'); if (t) { t.items = cfgItems(R); GM_setValue('cfg' + slot, cfg); } }
      if (res.length) log((good ? '⚔ ' : '⚠ ') + '怪物過多自動瞬移：' + res.join('、') + (good ? '' : '（沒有成功，3 分鐘後再試）'));
      const cl = [...R.querySelectorAll('footer button')].find(b => cfgTxt(b) === '關閉'); if (cl) cl.click(); else closePopups();
    } catch (e) { GM_setValue('tpMobOk' + slot, { t: Date.now(), v: want, ok: false, err: e.message }); log('⚠ 怪物過多自動瞬移設定失敗：' + e.message); try { closePopups(); } catch (e2) {} }
    cfgBusy = false;
  }, 20000);

  const sceneTap = (e, x, y) => { const b = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: 0 }, p = { ...b, pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1 }; for (const [t, C, o] of [['pointermove', PointerEvent, { ...p, buttons: 0 }], ['mousemove', MouseEvent, { ...b, buttons: 0 }], ['pointerdown', PointerEvent, { ...p, buttons: 1, pressure: .5 }], ['mousedown', MouseEvent, { ...b, buttons: 1, detail: 1 }], ['pointerup', PointerEvent, { ...p, buttons: 0 }], ['mouseup', MouseEvent, { ...b, buttons: 0, detail: 1 }], ['click', MouseEvent, { ...b, buttons: 0, detail: 1 }]]) { try { e.dispatchEvent(new C(t, o)); } catch (x2) { delete o.view; try { e.dispatchEvent(new C(t, o)); } catch (x3) {} } } };
  // ════════ 聖誕樹增益：奇岩的大聖誕樹點一下，防禦多 2、魔防 +5%，60 分鐘。沒有增益就回奇岩點，五隻輪流去 ════════
  _st(acUpApply, 3000); _si(acUpApply, 60000);
  const TREE_ON = () => GM_getValue('treeOn', true) !== false, buffEl = n => [...document.querySelectorAll('.er-status-icon')].find(e => (e.getAttribute('data-status-name') || '').startsWith(n));
  const buffEnd = e => e ? +e.getAttribute('data-expires-at') || Date.now() + 60000 : 0;
  _si(() => { if (CONSOLE_ONLY || DEAD || !document.querySelector('button.mobile-ats') || !document.querySelector('.er-status-icon')) return; const d = [...document.querySelectorAll('.er-doll-status-icon')].map(e => [(e.getAttribute('aria-label') || '').split(/[|｜\n]/)[0].slice(0, 30), +e.getAttribute('data-expires-at') || 0]), t = buffEl('聖誕老人的祝福'); GM_setValue('buf' + slot, { t: Date.now(), doll: d, tree: buffEnd(t) }); }, 30000);
  let treeBusy = false;
  async function treeRun() {
    if (whBusy || craftBusy || sandBusy || PAUSE || DEAD) return; craftBusy = treeBusy = true; const T0 = Date.now(), S = GM_getValue('tree' + slot, null) || {}, wait = ms => new Promise(q => _st(q, ms)), btn = re => [...document.querySelectorAll('button')].find(b => visible(b) && re.test((b.innerText || '').trim()));
    const wf = async (f, s) => { for (let z = 0; z < s * 2; z++) { const v = f(); if (v) return v; await wait(500); } return null; }, got = () => buffEl('聖誕老人的祝福');
    const pos = () => { const e = document.querySelector('.tlg-mcd'), m = e && (e.textContent || '').match(/(\d{4,5})\D+(\d{4,5})/); return m ? [+m[1], +m[2]] : null; }, bf = () => document.querySelector('.battlefield');
    const ctr = () => { const b = bf().getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.width, b.height]; }, inG = () => { const p = pos(); return p && Math.abs(p[0] - 33437) < 70 && Math.abs(p[1] - 32809) < 70; };
    const tapT = async (X, Y, up) => { const p = pos(), c = ctr(); let sx = 24 * (X - p[0] + Y - p[1]), sy = 12 * (Y - p[1] - X + p[0]) - (up || 0); const m = Math.max(Math.abs(sx) / (c[2] * .4), Math.abs(sy) / (c[3] * .28), 1); sceneTap(bf(), Math.round(c[0] + sx / m), Math.round(c[1] + sy / m)); };
    const walk = async (X, Y, near) => { let bad = 0; for (let k = 0; k < 14; k++) { const p = pos(); if (!p) return false; if (Math.max(Math.abs(X - p[0]), Math.abs(Y - p[1])) <= near) return true; const j = bad ? (bad % 2 ? 4 : -4) * Math.ceil(bad / 2) : 0; await tapT(X + j, Y + j); let q = p, s = 0; for (let z = 0; z < 14; z++) { await wait(400); const n = pos() || q; if (n[0] === q[0] && n[1] === q[1]) { if (++s >= 3) break; } else s = 0; q = n; } if (q[0] === p[0] && q[1] === p[1]) { if (++bad > 6) return false; } else bad = 0; } return false; };
    let ok = false, err = '', TC = { x: 33431, y: 32807, range: 3 };
    try { const r = await fetch('/api/xmas-tree-buff', { cache: 'no-store' }), j = r.ok ? await r.json() : null; if (j && typeof j === 'object') { GM_setValue('treeCfg', { t: Date.now(), j }); if (j.on === false) { S.next = Date.now() + 6 * 3600e3; S.err = '遊戲已經把聖誕樹增益關掉'; GM_setValue('tree' + slot, S); log('🎄 遊戲已經把聖誕樹增益關掉，不再去點（6 小時後再確認一次）'); craftBusy = treeBusy = false; return; } if (+j.x && +j.y) TC = { x: +j.x, y: +j.y, range: +j.range || 3 }; } } catch (e) {}
    try {
      GM_setValue('holdAuto' + slot, { t: Date.now(), prev: 0 }); GM_setValue('hold' + slot, 1); log('🎄 去奇岩點聖誕樹'); closePopups(); await wait(400);
      if (!leaf(/安全區休息中/)) { const rb = [...document.querySelectorAll('button.mobile-return-town')].find(visible) || btn(/^回村$/); if (rb) { rb.click(); await wait(4000); } const c = btn(/繼續我的冒險/); if (c) { c.click(); await wait(1000); } }
      document.documentElement.setAttribute('data-pipi-wake', '1'); closePopups(); await wf(inG, 5);
      if (!inG()) { const pn = document.querySelector('section.zone-panel'), tb = pn && pn.querySelector('[data-zone-tab=village]'); if (tb) { tb.click(); await wait(600); } const it = await wf(() => pn && pn.querySelector('.zone-item'), 6); if (!it) throw new Error('打不開傳送清單'); it.click(); await wait(1800); const tw = await wf(() => [...document.querySelectorAll('button')].find(x => visible(x) && /^奇岩村/.test((x.innerText || '').trim())), 15); if (!tw) throw new Error('傳送清單裡沒有奇岩村'); tw.click(); await wait(4500); const c = btn(/繼續我的冒險/); if (c) { c.click(); await wait(1000); } closePopups(); if (!await wf(inG, 8)) throw new Error('沒有到奇岩'); }
      const terr = () => { const e = document.querySelector('.er-terrain-status'); return !e || e.hidden || !visible(e); }; if (!await wf(terr, 15)) throw new Error('這個視窗被蓋住，地圖載不進來 ' + (document.documentElement.getAttribute('data-pipi-bg') || ''));
      const p0 = pos(), wk = await walk(TC.x + 1, TC.y + 1, Math.max(1, TC.range - 1)), p1 = pos();
      for (let k = 0; k < 8 && !got(); k++) {
        const im = [...document.querySelectorAll('img.er-xmas-deco')].find(e => /giranTree/.test(e.src) && visible(e)), c = ctr();
        if (im) { const r = im.getBoundingClientRect(), y = [.6, .8, .4, .7][k % 4], x = [.5, .5, .5, .35][k % 4]; sceneTap(bf(), Math.round(r.left + r.width * x), Math.round(r.top + r.height * y)); } else await tapT(TC.x, TC.y, [60, 20, 100, 0][k % 4]);
        await wf(got, 4); if (got()) break;
        const ds = [...document.querySelectorAll('dialog[open],[role=dialog]')].find(d => visible(d) && /聖誕/.test(d.innerText || '')); if (ds) { const b = [...ds.querySelectorAll('button')].find(x => /^(確定|確認|領取|接受)$/.test((x.innerText || '').trim())); if (b) { b.click(); await wf(got, 4); } }
        if (k === 3) await walk(TC.x, TC.y + 2, 1);
      }
      ok = !!got(); if (!ok) err = `點了樹但沒拿到增益（到達 ${(pos() || []).join(',')}，從 ${(p0 || []).join(',')} 走${wk ? '到' : '不到'}，${document.querySelector('img.er-xmas-deco') ? '看得到樹' : '畫面上沒有樹'}）`;
    } catch (e) { err = e.message; }
    const end = buffEnd(got()), sec = Math.round((Date.now() - T0) / 1000);
    if (ok) { S.n = 0; S.err = ''; S.until = end; S.cnt = (S.cnt || 0) + 1; S.next = 0; log(`🎄 點到聖誕樹了：防禦多 2、魔防 +5%，到 ${new Date(end).toTimeString().slice(0, 5)}（花 ${sec} 秒）`); }
    else { S.n = (S.n || 0) + 1; S.err = err; S.next = Date.now() + (S.n < 3 ? 10 : 360) * 60000; log(`⚠ 聖誕樹：${err}${S.n < 3 ? '，10 分鐘後再試' : '，6 小時後再試'}`); if (S.n === 3) notify(`🎄 ${acc.c} 點不到聖誕樹`, '試了 3 次都沒拿到增益，活動可能結束了。6 小時後再試一次，也可以到中控把它關掉。', 2); }
    S.t = Date.now(); S.sec = sec; GM_setValue('tree' + slot, S);
    document.documentElement.setAttribute('data-pipi-wake', '0'); closePopups(); await wait(300); GM_setValue('hold' + slot, 0); GM_setValue('holdAuto' + slot, 0); craftBusy = treeBusy = false; if (leaf(/安全區休息中/)) step = 'hunt';
  }
  _si(async () => {
    if (CONSOLE_ONLY || DEAD || PAUSE || treeBusy || step !== 'done' || !document.querySelector('button.mobile-ats') || !document.querySelector('.er-status-icon')) return;
    const ask = GM_getValue('treeTry' + slot, 0); if (!ask && (!TREE_ON() || performance.now() < 120000)) return;
    if (GM_getValue('hold' + slot, 0) || craftBusy || whBusy || sandBusy || supplyBusy || cmdBusy || cfgBusy || itemBusy || petBusy || sellBusy || ruiBusy || leaf(/安全區休息中/)) return;
    if (buffEnd(buffEl('聖誕老人的祝福')) > Date.now() + 20000) { if (ask) GM_setValue('treeTry' + slot, 0); return; }
    const d = new Date(), hm = d.getHours() * 60 + d.getMinutes(); if (!ask && (hm >= 1435 || hm < 20)) return;
    const S = GM_getValue('tree' + slot, null) || {}; if (!ask && S.next && Date.now() < S.next) return;
    const lk = GM_getValue('sandLock', null), now = Date.now(); if (lk && lk.i !== +slot && now - lk.t < 180000) return;   // 五隻輪流，不要同一時間都不在
    GM_setValue('sandLock', { i: +slot, t: now }); await new Promise(q => _st(q, 1200 + slot * 200)); if ((GM_getValue('sandLock', null) || {}).i !== +slot) return;
    GM_setValue('treeTry' + slot, 0); try { await treeRun(); } finally { if ((GM_getValue('sandLock', null) || {}).i === +slot) GM_setValue('sandLock', null); }
  }, 10000);
  let ruiBase = null, ruiSig = null, ruiEls = [], ruiBusy = false;
  const ruiSigOf = e => e.tagName + '|' + (e.className || '') + '|' + (cfgTxt(e) || e.getAttribute('aria-label') || '').replace(/[\d,]+/g, '#');
  const ruiAll = () => [...document.querySelectorAll(RUI_CT)].filter(e => visible(e) && !e.closest(RUI_SKIP));
  function ruiLabel(e) {
    if (e.classList.contains('bag-tile')) { const n = e.dataset.itemKey || e.title || ''; const al = e.getAttribute('aria-label') || '', tx = cfgTxt(e); const c = (al.match(/數量\s*([\d,]+)/) || tx.match(/([\d,]+)\s*$/) || [])[1]; return n ? n + (c && c !== '1' ? ' ×' + c : '') + (/(^|\s)ON(\s|$)/.test(tx) ? '（穿著）' : '') : (tx || al || '物品'); }
    return (cfgTxt(e) || e.getAttribute('aria-label') || e.title || e.placeholder || ((e.querySelector && e.querySelector('img') || {}).alt) || '（圖示）').slice(0, 60);
  }
  // 登入頁一律不抄：帳號密碼絕對不能進中繼站
  const ruiLogin = () => { const s = document.getElementById('selectScreen'); return [...document.querySelectorAll('input[type=password],#username,#password')].some(visible) || visible(s) || /已登出|返回帳號登入/.test([...document.querySelectorAll('dialog[open]')].map(d => d.textContent).join('')); };
  const ruiTone = e => { const te = e.matches && e.matches('[data-er-icon-tone],[data-er-tone]') ? e : e.querySelector && e.querySelector('[data-er-icon-tone],[data-er-tone]'), v = te ? te.getAttribute('data-er-icon-tone') || te.getAttribute('data-er-tone') || '' : '', im = e.querySelector && e.querySelector('img'), u = im ? String(im.currentSrc || im.src || '') : ''; return v === 'blessed' || /item-tone\/b-|erBlessed=1/.test(u) ? 'b' : v === 'cursed' || /item-tone\/c-|erCursed=1/.test(u) ? 'c' : ''; };
  function ruiCtl(e, out) {
    if (e.type === 'password' || /密碼|password/i.test((e.placeholder || '') + (e.name || '') + (e.id || '') + (e.tagName === 'INPUT' ? e.getAttribute('aria-label') || '' : '')) || /^(username|account)$/i.test(e.id || e.name || '')) return;
    const tg = e.tagName, it = { c: ruiEls.length, label: ruiLabel(e) }; ruiEls.push(e);
    try { const tn = ruiTone(e); if (tn) it.tone = tn; } catch (x) {}
    if (e.closest('footer')) it.ft = 1;   // 視窗最下面那排動作鈕（新增→、重置、關閉）：中控固定顯示在底部，不用滑到最下面找
    if (e.disabled) it.dis = 1; if (RUI_BLOCK.test(it.label)) it.lock = 1;
    if (tg === 'SELECT') { it.k = 'S'; it.v = (e.options[e.selectedIndex] || {}).text || ''; it.opts = [...e.options].map(o => o.text); }
    else if (tg === 'INPUT' && e.type === 'checkbox') { it.k = 'C'; it.v = e.checked; it.label = cfgTxt(e.closest('label') || e.parentElement).slice(0, 60); }
    else if (tg === 'INPUT' && e.type === 'radio') { it.k = 'B'; it.on = e.checked ? 1 : 0; it.label = cfgTxt(e.closest('label') || e.parentElement).slice(0, 60) || it.label; }
    else if (tg === 'INPUT' || tg === 'TEXTAREA') { it.k = e.type === 'number' ? 'N' : 'X'; it.v = e.value; it.label = e.placeholder || e.getAttribute('aria-label') || ''; }
    else { it.k = 'B'; if (e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-selected') === 'true' || /(^|\s)(on|active|selected|is-active)(\s|$)/.test(e.className || '')) it.on = 1; }
    out.push(it);
  }
  let ruiLen = false;   // 抄確認框時放寬「看不看得到」的判斷
  function ruiWalk(node, out) {
    if (out.length > 900) return;
    if (node.nodeType === 3) { let t = node.textContent.replace(/\s+/g, ' ').trim(); if (t && node.parentElement && (ruiLen || visible(node.parentElement) || getComputedStyle(node.parentElement).display === 'contents')) { try { const pe = node.parentElement, h3 = pe.closest('h3,[data-er-tone]'), card = h3 && (h3.closest('.pipi-market-card') || h3), v = card ? ruiTone(card) : ''; if (v === 'b' && !/祝福/.test(t)) t = '【祝福的】' + t; else if (v === 'c' && !/詛咒/.test(t)) t = '【詛咒的】' + t; } catch (x) {} /* 交易所每一筆的名稱：照那一筆的圖示補上祝福／詛咒 */ out.push({ t: t.slice(0, 300) }); } return; }
    if (node.nodeType !== 1 || (node.closest && node.closest(RUI_SKIP))) return;
    if (node.matches(RUI_CT)) { if (ruiLen ? getComputedStyle(node).display !== 'none' : visible(node)) ruiCtl(node, out); return; }
    { const cs = getComputedStyle(node); if (cs.display === 'none' || cs.visibility === 'hidden' || node.hidden) return; }   // 外框只看有沒有被隱藏，不看大小：確認框的外層常常是 0×0，裡面才是浮在畫面上的內容   // display:contents 的外框沒有大小但裡面的按鈕看得到（「新增 →」就包在這種框裡）
    if (/^(SCRIPT|STYLE|SVG|IMG|CANVAS)$/i.test(node.tagName)) return;
    const blk = /^(DIV|P|LI|UL|OL|SECTION|ARTICLE|HEADER|FOOTER|H[1-6]|TR|TABLE|FORM|LABEL|DL|DT|DD|FIELDSET|NAV)$/.test(node.tagName), hd = /^(H[1-6]|B|STRONG|LEGEND|TH)$/.test(node.tagName);
    if (blk && out.length && !out[out.length - 1].br) out.push({ br: 1 });
    const n0 = out.length; node.childNodes.forEach(ch => ruiWalk(ch, out));
    if (hd) for (let k = n0; k < out.length; k++) if (out[k].t) out[k].b = 1;
    if (blk && out.length && !out[out.length - 1].br) out.push({ br: 1 });
  }
  function ruiSnap(msg) {
    if (ruiLogin()) { ruiEls = []; ruiBase = null; GM_setValue('rui' + slot, { t: Date.now(), title: '', items: [], msg: '✗ 這一組已經登出，等它重新登入後再試' }); return; }
    ruiEls = []; const out = []; let title = '主畫面';
    const all = ruiAll(), news = ruiBase ? all.filter(e => !ruiBase.has(e) && !ruiSig.has(ruiSigOf(e)) && !/^靠近 /.test(e.getAttribute('aria-label') || cfgTxt(e)) && !/er-drop-monster-link|er-announcement-monster|monster-card/.test(e.className || '')) : [];
    const modal = [...document.querySelectorAll('dialog[open]')].filter(d => !d.closest(RUI_SKIP) && getComputedStyle(d).display !== 'none' && d.querySelector(RUI_CT)).pop();   // 不看大小：背景視窗裡確認框量不到尺寸
    if (modal && ruiBase) {   // 遊戲跳出確認框：底下的東西這時都按不到，只顯示這個框
      out.push({ t: '⚠ 遊戲跳出的確認視窗', b: 1 }, { br: 1 }); ruiLen = true; try { ruiWalk(modal, out); } finally { ruiLen = false; }
      GM_setValue('rui' + slot, { t: Date.now(), title: '確認視窗', items: out, msg: msg || '', home: false }); return;
    }
    { const sh = [...document.querySelectorAll('section.mobile-sheet')].filter(x => getComputedStyle(x).display !== 'none' && !x.closest(RUI_SKIP) && x.querySelector(RUI_CT)).pop();   // 角色／背包／技能這種底部面板：背景視窗量不到尺寸，直接整塊抄
      if (sh && ruiBase && !news.some(e => sh.contains(e)) && !news.length) { ruiLen = true; try { ruiWalk(sh, out); } finally { ruiLen = false; }
        GM_setValue('rui' + slot, { t: Date.now(), title: ((sh.querySelector('h2,h3,header') || {}).innerText || '已開啟的視窗').trim().slice(0, 20), items: out, msg: msg || '', home: false }); return; } }
    if (!news.length) { ruiBase = new Set(all); ruiSig = new Set(all.map(ruiSigOf)); all.forEach(e => { if (!e.closest('.er-companion-card') && !/er-drop-monster-link|er-announcement-monster|monster-card/.test(e.className || '')) ruiCtl(e, out); }); }
    else {
      let root = news[0].parentElement; while (root && !news.every(e => root.contains(e))) root = root.parentElement;
      const big = !root || root === document.body || root === document.documentElement || [...root.querySelectorAll(RUI_CT)].filter(visible).length > news.length * 2 + 40;
      if (!big) ruiWalk(root, out);
      else {   // 同時開了好幾層（例如設定視窗上面又跳出確認框）：一層一層抄，最上面那層排最前面，文字才不會不見
        const base = root || document.body, layers = [];
        news.forEach(e => { let x = e; while (x.parentElement && x.parentElement !== base) x = x.parentElement; if (x.parentElement === base && !layers.includes(x)) layers.push(x); });
        if (layers.length && layers.length <= 8) layers.reverse().forEach((l, n) => { if (l.matches(RUI_CT)) { ruiCtl(l, out); return; } ruiWalk(l, out); if (n < layers.length - 1) out.push({ br: 1 }); });
        else news.forEach(e => ruiCtl(e, out));
      }
      title = '已開啟的視窗';
    }
    GM_setValue('rui' + slot, { t: Date.now(), title, items: out, msg: msg || '', home: !news.length });
  }
  _si(async () => {
    const q = GM_getValue('ruiq' + slot, []) || []; if (!q.length || ruiBusy || CONSOLE_ONLY || DEAD) return;
    if (!document.querySelector('button.mobile-ats')) { if (document.querySelector('#username') || document.querySelector('#selectScreen')) return; GM_setValue('ruiq' + slot, []); GM_setValue('rui' + slot, { t: Date.now(), title: '', items: [], msg: '✗ 這一組的遊戲畫面還沒載入完，請 1 分鐘後再試' }); return; }
    if (whBusy || supplyBusy || cmdBusy || cfgBusy || sellBusy) return;
    ruiBusy = true; GM_setValue('ruiq' + slot, []); let msg = '';
    try {
      for (const c of q) {
        ruiUntil = Date.now() + 40000;
        if (c.op === 'home') { for (let k = 0; k < 4; k++) { const b = [...document.querySelectorAll('button[aria-label="關閉此視窗"],button.er3411-close,button[class*="close"]')].filter(x => visible(x) && !x.closest(RUI_SKIP)).pop() || [...document.querySelectorAll('button')].filter(x => visible(x) && !x.closest(RUI_SKIP) && /^(關閉|×|✕)$/.test(cfgTxt(x))).pop(); if (!b) break; b.click(); await cfgWait(450); } ruiBase = null; if (c.quiet) ruiUntil = 0; }
        else if (c.op === 'back') { const b = [...document.querySelectorAll('button[aria-label="關閉此視窗"],button.er3411-close,button[class*="close"]')].filter(x => visible(x) && !x.closest(RUI_SKIP) && !(ruiBase && ruiBase.has(x))).pop() || [...document.querySelectorAll('button')].filter(x => visible(x) && !x.closest(RUI_SKIP) && !(ruiBase && ruiBase.has(x)) && /^(關閉|×|✕|取消|返回)$/.test(cfgTxt(x))).pop(); if (b) { b.click(); await cfgWait(700); } else msg = '沒有可以關的視窗'; }
        else if (c.op === 'snap') { /* 只重讀 */ }
        else if (c.op === 'grep') { if (ruiLogin()) { msg = '✗ 登入畫面不看'; continue; } const re = new RegExp(c.re, 'g'), F = [...new Set([...[...document.scripts].map(s => s.src), ...performance.getEntriesByType('resource').map(e => e.name)].filter(u => u.startsWith(location.origin + '/') && /\.m?js(\?|$)/.test(u)))], out = [], n = c.ctx || 300;
          for (const u of F) { if (c.f && !new RegExp(c.f).test(u)) continue; if (out.length >= (c.max || 12)) break; let t = ''; try { t = await (await fetch(u, { cache: 'force-cache' })).text(); } catch (e) { continue; } let m; re.lastIndex = 0; while ((m = re.exec(t)) && out.length < (c.max || 12)) { out.push([u.replace(location.origin, '').slice(-60), m.index, t.slice(Math.max(0, m.index - n), m.index + n)]); re.lastIndex = m.index + Math.max(n, 1); } }
          const inl = [...document.scripts].filter(s => !s.src && !/pipi/.test(s.id)); inl.forEach((s, k) => { const t = s.textContent || ''; let m; re.lastIndex = 0; while ((m = re.exec(t)) && out.length < (c.max || 12)) { out.push(['inline' + k, m.index, t.slice(Math.max(0, m.index - n), m.index + n)]); re.lastIndex = m.index + n; } });
          GM_setValue('rui' + slot, { t: Date.now(), title: 'grep', items: [], msg: JSON.stringify({ files: c.list ? F.map(u => u.replace(location.origin, '')).slice(0, 200) : F.length, out }) }); ruiBusy = false; return; }
        else if (c.op === 'res') { msg = JSON.stringify(performance.getEntriesByType('resource').filter(e => new RegExp(c.re).test(e.name)).slice(-(c.max || 40)).map(e => [e.name.replace(location.origin, '').slice(0, 110), Math.round(e.startTime), Math.round(e.responseEnd)])); }
        else if (c.op === 'wake') { document.documentElement.setAttribute('data-pipi-wake', c.v === 0 ? '0' : '1'); await cfgWait(c.w || 5000); msg = document.documentElement.getAttribute('data-pipi-bg') || '沒有'; }
        else if (c.op === 'scene') { if (ruiLogin()) { msg = '✗ 登入畫面不看'; continue; } const rc = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }, o = { bg: document.documentElement.getAttribute('data-pipi-bg'), vw: [innerWidth, innerHeight], hid: document.hidden ? 1 : 0, cv: [...document.querySelectorAll('canvas')].map(e => ({ id: e.id, c: String(e.className).slice(0, 60), r: rc(e), w: e.width, h: e.height, v: visible(e) ? 1 : 0, p: e.parentElement ? e.parentElement.tagName + '.' + String(e.parentElement.className).slice(0, 60) : '' })), tx: [] };
          if (c.re) { const re = new RegExp(c.re); for (const e of document.querySelectorAll('body *')) { if (o.tx.length >= 25) break; if (e.closest(RUI_SKIP) || /^(SCRIPT|STYLE)$/.test(e.tagName)) continue; const own = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim(), at = [...e.attributes].filter(a => !/^(value)$/.test(a.name)).map(a => a.name + '=' + a.value.slice(0, 90)).join(' '); if (re.test(own) || re.test(at)) o.tx.push({ g: e.tagName, t: own.slice(0, 80), a: at.slice(0, 300), r: rc(e), up: [e.parentElement, e.parentElement && e.parentElement.parentElement].filter(Boolean).map(p => p.tagName + '.' + String(p.className).slice(0, 50)).join(' < ') }); } }
          if (c.at) { const e = document.elementFromPoint(c.at[0], c.at[1]); o.at = e ? [e.tagName, e.id, String(e.className).slice(0, 80)] : null; }
          if (c.img != null) { const e = document.querySelectorAll('canvas')[c.img]; try { const W = c.w || 420, k = document.createElement('canvas'); k.width = W; k.height = Math.round(W * e.height / e.width); k.getContext('2d').drawImage(e, 0, 0, k.width, k.height); o.img = k.toDataURL('image/jpeg', .55); } catch (x) { o.img = 'ERR ' + x.message; } }
          GM_setValue('rui' + slot, { t: Date.now(), title: 'scene', items: [], msg: JSON.stringify(o) }); ruiBusy = false; return; }
        else if (c.op === 'tap') { const e = document.elementFromPoint(+c.x, +c.y); if (ruiLogin() || document.querySelector('dialog[open]') || !e || e.closest('button,a,input,select,textarea,[role=button],dialog') || e.closest(RUI_SKIP)) { msg = '✗ 這個位置不是遊戲地圖，不點（' + (e ? e.tagName + '.' + String(e.className).slice(0, 50) : '無') + '）'; continue; }
          sceneTap(e, +c.x, +c.y); log(`🖥 遠端操作：點地圖 ${Math.round(c.x)}, ${Math.round(c.y)}`); await cfgWait(c.w || 1500); msg = '點了 ' + e.tagName + '#' + e.id + '.' + String(e.className).slice(0, 50); }
        else if (c.op === 'exsell' || c.op === 'exbuy') { try {   // 只負責打開、填好；「確認上架」「供貨」一律留給你自己按
            const want = String(c.n || ''), tone = /^祝福的/.test(want) ? 'b' : /^詛咒的/.test(want) ? 'c' : '', base = want.replace(/^(祝福的|詛咒的)/, '');
            closePopups(); await cfgWait(400); if (!ruiBase) { const all0 = ruiAll(); ruiBase = new Set(all0); ruiSig = new Set(all0.map(ruiSigOf)); }
            const more = [...document.querySelectorAll('button')].find(b => visible(b) && (b.innerText || '').replace(/\s+/g, '') === '更多'); if (!more) throw new Error('找不到「更多」');
            more.click(); await cfgWait(800);
            const ex = [...document.querySelectorAll('button,a,div,li')].find(b => visible(b) && b.children.length < 3 && (b.innerText || '').trim() === '交易所'); if (!ex) throw new Error('找不到「交易所」');
            ex.click(); await cfgWait(2200);
            const tabB = t => [...document.querySelectorAll('dialog[open] button')].find(b => visible(b) && cfgTxt(b) === t);
            if (c.op === 'exbuy') { const tb = tabB('其他玩家的收購委託'); if (!tb) throw new Error('找不到「其他玩家的收購委託」'); tb.click(); await cfgWait(1200);
              const sb = ruiAll().find(e => e.tagName === 'INPUT' && /搜尋/.test(ruiLabel(e))); if (sb) { setVal(sb, base); sb.dispatchEvent(new Event('blur', { bubbles: true })); await cfgWait(900); }
              msg = `這些是要收購「${base}」的人，名稱前面有【祝福的】【詛咒的】的是另外一種、價格不同。要賣給誰，就自己按那一筆的「供貨」；賣出要扣 10% 稅`; }
            else { const tb = tabB('出售上架'); if (!tb) throw new Error('找不到「出售上架」'); tb.click(); await cfgWait(1300);
              const cand = ruiAll().filter(e => e.tagName === 'BUTTON' && ruiLabel(e).replace(/\s*×\s*[\d,]+.*$/, '') === base), bg = (GM_getValue('bag' + slot, null) || {}).items || {}, vars = ['', '祝福的', '詛咒的'].filter(pp => +bg[pp + base] > 0).length;
              if (!cand.length) throw new Error(`上架清單裡找不到「${base}」（可能在倉庫，要先領出來）`);
              const tones = cand.map(e => toneOf(e)), hit = cand.filter((e, k) => tones[k] === tone);
              let it = null;
              if (cand.length === 1) { if (tones[0] === tone || (!tones[0] && vars <= 1 && +bg[want] > 0)) it = cand[0]; }   // 只有一格：記號對得上，或背包確定只有這一種
              else if (hit.length === 1 && tones.some(t => t)) it = hit[0];   // 好幾格：一定要靠圖示記號分得出來才選
              if (!it) msg = `上架清單裡同名的「${base}」有 ${cand.length} 格${vars > 1 ? '（一般、祝福、詛咒混在一起）' : ''}，我沒把握是哪一格，請自己點要賣的那一格，再填數量和價格（建議每件 ${(+c.p).toLocaleString()}）`;
              else { it.click(); await cfgWait(1000);
                const qi = ruiAll().find(e => e.tagName === 'INPUT' && /上架數量/.test(ruiLabel(e))), pi = ruiAll().find(e => e.tagName === 'INPUT' && /每件開價/.test(ruiLabel(e)));
                if (!qi || !pi) throw new Error('找不到數量或開價的欄位');
                setVal(qi, String(Math.max(1, Math.round(+c.q || 1)))); qi.dispatchEvent(new Event('blur', { bubbles: true })); await cfgWait(300);
                setVal(pi, String(Math.max(1, Math.round(+c.p || 0)))); pi.dispatchEvent(new Event('blur', { bubbles: true })); await cfgWait(500);
                log(`🖥 交易所上架單已填好（還沒送出）：${want} × ${c.q}，每件 ${(+c.p).toLocaleString()}`);
                msg = `已填好「${want}」× ${c.q}，每件 ${(+c.p).toLocaleString()}。往下看「總額、上架費、實際可得」，沒問題就自己按「確認上架」；不要賣就按「取消」`; } }
          } catch (e) { msg = '✗ ' + e.message; } }
        else if (c.op === 'open') { const b = c.sel === 'button.mobile-ats-settings' ? [...document.querySelectorAll(c.sel)].find(visible) : null; if (b) { if (!ruiBase) ruiSnap(''); b.click(); await cfgWait(1300); } else msg = '✗ 找不到這個功能的按鈕'; }
        else {
          let e = ruiEls[c.c];
          // 遊戲常常把按鈕整顆重畫：原本那顆不在了就用名稱再找一次
          if (!e || !e.isConnected || (c.k === 'B' && ruiLabel(e) !== c.label)) { const want = String(c.label || ''), all = ruiAll(); e = c.k === 'B' ? (all.find(x => ruiLabel(x) === want) || all.find(x => want.length > 1 && ruiLabel(x).replace(/[\d,]+/g, '#') === want.replace(/[\d,]+/g, '#'))) : null; }
          if (!e) { msg = '✗ 畫面已經變了，已重新讀取，請再按一次'; continue; }
          if (RUI_BLOCK.test(ruiLabel(e))) { msg = '🔒 這個功能先鎖住（做了收不回）'; continue; }
          { const stale = document.getElementById('er-sdc-confirm'); if (stale && !stale.open) stale.remove(); }   // 遊戲的確認框如果殘留一個關掉的，之後按「新增 →」會完全沒反應，先清掉
          if (c.op === 'click') { if (c.dbl) e.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); else e.click(); log(`🖥 遠端操作：按「${ruiLabel(e).slice(0, 20)}」`); }
          else if (c.op === 'set') { if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.text === c.v); if (o) { e.value = o.value; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } } else if (e.type === 'checkbox') { if (e.checked !== !!c.v) e.click(); } else { setVal(e, String(c.v)); e.dispatchEvent(new Event('blur', { bubbles: true })); if (c.enter) e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true })); } }
          await cfgWait(1100);
          if (c.op === 'click') { const dn = document.querySelectorAll('dialog[open]').length; if (dn) msg = msg || `遊戲跳出了確認視窗（${dn}）`; }
        }
      }
      ruiSnap(msg);
    } catch (e) { GM_setValue('rui' + slot, { t: Date.now(), title: '', items: [], msg: '✗ ' + e.message }); }
    ruiBusy = false;
  }, 1500);

  // ════════ 手機中控：把中控用到的資料經中繼站給手機，手機按的指令再拿回來（帳號密碼不上傳） ════════
  const RELAY = 'https://pipi-relay.xsos32.workers.dev';
  const RELAY_DENY = /^(pw|acc|coreCache|relayKey|relayLead|lastSlot|ntfyTopic)/;
  const bytesOf = t => { try { return new TextEncoder().encode(t).length; } catch (e) { return t.length * 3; } };
  function slimBig(v) {   // 中轉站一筆最多約 90 萬字：統計留最近的紀錄、紀錄清單留最新的，越舊的先丟
    const fits = o => { const t = JSON.stringify(o); return t.length < 2800000 && bytesOf(t) < 7000000; };
    if (v && Array.isArray(v.ev) && Array.isArray(v.samples)) { const o = { ...v }; let ne = o.ev.length, ns = o.samples.length;
      const cut = Date.now() - 7 * 864e5; o.samples = o.samples.filter(e => e[0] >= cut); ns = o.samples.length;
      for (let n = 0; n < 40 && !fits(o); n++) { ne = Math.floor(ne * 0.85); o.ev = v.ev.slice(-ne); if (n > 6) { ns = Math.floor(ns * 0.9); o.samples = o.samples.slice(-ns); } }
      return o; }
    if (Array.isArray(v)) { let n = v.length, o = v; for (let k = 0; k < 40 && !fits(o); k++) { n = Math.floor(n * 0.85); o = v.slice(-n); } return o; }
    return v; }
  if (location.hostname === 'pipilineage.com') {
    const RID = Math.random().toString(36).slice(2), sent = {}; let watch = false, bigAt = 0, busy = false, lastAt = 0;
    const RG = ['tipFav', 'myTips', 'abilq', 'wsum', 'wid', 'autoCraft', 'rareOn', 'rareMin', 'rareWatch', 'rareLog', 'mktHist', 'clsStdReq', 'clsStdMeta', 'loaderVer', 'tpMob', 'icons', 'itemCat', 'supBad', 'market', 'mktDbg', 'pxWatch', 'pxHit', 'mktq', 'evtBoost', 'evtPrev', 'tpAll', 'tpq', 'potAuto', 'weekSent', 'monthSent', 'smartRl', 'ptyLeadReal', 'ptyReal', 'ptyChk', 'ptyBad', 'reloadH', 'goal', 'goalHit', 'morningSent', 'ptySame', 'ptyLead', 'ptyAuto', 'news', 'autoOpen', 'protect', 'gameVer', 'sellAll', 'paused', 'hb', 'latestVer', 'lootFrom', 'whAt', 'whKeep', 'whRule', 'alerts', 'netLog', 'sandCfg', 'autoCap', 'emgOn', 'undoLog', 'teamSets', 'teamPrev', 'cashNo', 'emgMin', 'pkNote', 'pkHome', 'mktMove', 'dealNote', 'treeOn', 'treeCfg', LOG_KEY], RS = ['tree', 'treeTry', 'buf', 'petWant', 'petFix', 'pk', 'trial', 'wsw', 'wswLog', 'wswSamp', 'emgLog', 'sand', 'chat', 'huntRec', 'eqInfo', 'abil', 'abilDbg', 'eqRaw', 'mobRaw', 'eqWorn', 'deathLog', 'eqDbg', 'ptyDbg', 'stdOk', 'tpMobOk', 'itemq', 'tips', 'itemRes', 'whReadq', 'craftq', 'supCfg', 'supOn', 'pot', 'potAdj', 'friends', 'ptyq', 'hold', 'lvmap', 'day', 'own', 'sell', 'whInv', 'st', 'cmd', 'sandAl', 'lootDbg', 'home', 'zone', 'ac', 'sched', 'schedDone', 'ab', 'stats', 'whLast', 'pets', 'petsAt', 'deaths', 'wAlert', 'supply', 'noPet', 'cfg', 'cfgq', 'bag', 'rui', 'ruiq'];
    // 斷網紀錄：上次成功回報之後，這個視窗實際醒著多久。醒著＝斷網；沒醒＝電腦睡著或視窗被凍結
    let awake = 0, awT = Date.now(), awK = 0;
    _si(() => { const n = Date.now(), k = +GM_getValue('relayOk', 0); if (k !== awK) { awK = k; awake = 0; } awake += Math.min(n - awT, 10000); awT = n; }, 5000);
    const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    const linkBack = (a, b, aw) => { const m = Math.round((b - a) / 60000), L = GM_getValue(LOG_KEY, []) || [], ok = [];
      for (let i = 1; i <= SLOTS; i++) if (L.filter(e => String(e[1]) === String(i) && e[0] >= a - 60000 && e[0] <= b && /仍在掛機|原地休息中|✅ 掛機中/.test(e[2])).length >= Math.max(1, Math.floor((b - a) / 180000 * 0.6))) ok.push(i);
      const net = aw > (b - a) * 0.6 || ok.length > 0;   // 有巡檢紀錄就代表電腦醒著
      GM_setValue('netLog', [...(GM_getValue('netLog', []) || []).filter(x => b - x[0] < 7 * 864e5), [a, b, net ? 1 : 0, ok]].slice(-60));
      log(net ? `📶 電腦斷網 ${hm(a)}～${hm(b)}（${m} 分鐘）已恢復，這段時間 ${ok.length === SLOTS ? '5 隻都有在掛機' : `有 ${ok.length} 隻確定在掛機`}` : `😴 電腦睡著或視窗被暫停 ${hm(a)}～${hm(b)}（${m} 分鐘），已恢復`); };
    _si(async () => {
      const key = GM_getValue('relayKey', ''); if (!key || busy) return;
      if (!watch && Date.now() - lastAt < 5000) return;   // 手機沒在看：5 秒問一次（很小的請求），不上傳資料；手機一打開 5 秒內就開始傳
      const lead = GM_getValue('relayLead', null); if (lead && lead.id !== RID && Date.now() - lead.t < 15000) return;
      GM_setValue('relayLead', { id: RID, t: Date.now() }); busy = true; lastAt = Date.now();
      const set = {};
      { let wid = GM_getValue('wid', ''); if (!wid) { wid = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''); GM_setValue('wid', wid); } }   // 手機小工具的只讀編號
      if (!watch) { for (const k of ['wsum', 'wid']) { const v = GM_getValue(k, null), j = JSON.stringify(v); if (v && sent[k] !== j && (k === 'wid' || Date.now() - (sent._wsAt || 0) > 3 * 60000)) { set[k] = v; sent[k] = j; if (k === 'wsum') sent._wsAt = Date.now(); } } }   // 手機小工具用的摘要：沒開中控也 3 分鐘傳一次
      if (watch && Date.now() - (sent._pcT || 0) > 9000) { set.pcT = sent._pcT = Date.now(); }   // 電腦心跳：手機用來分辨「電腦斷網」和「某一組停掛」
      if (watch) {
        const big = Date.now() - bigAt > (bigAt ? 180000 : 0); if (big) bigAt = Date.now();   // 大資料（統計、紀錄、倉庫）：手機剛打開先傳一次，之後 3 分鐘一次
        const keys = [...RG]; for (let i = 1; i <= SLOTS; i++) RS.forEach(p => keys.push(p + i));
        for (const k of keys) { if (/^chat\d$/.test(k) && Date.now() - (sent['_' + k] || 0) < 20000) continue; if (/^chat\d$/.test(k)) sent['_' + k] = Date.now(); if (!big && (/^stats\d$/.test(k) || k === LOG_KEY || /^whInv\d$/.test(k))) continue; let v = GM_getValue(k, null), j = JSON.stringify(v);
          if (j && j.length > 300000) {   // 中轉站一筆最多約 90 萬字：大資料切成每段 25 萬字分開存，手機再拼回來（完整 7 天都看得到）
            if (j.length > 250000 * 12) { v = slimBig(v); j = JSON.stringify(v); }   // 真的大到離譜才丟最舊的
            if (sent[k] === j) continue; const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n = Math.ceil(j.length / 250000);
            for (let i = 0; i < n; i++) set[k + '~' + i] = id + '|' + j.slice(i * 250000, (i + 1) * 250000);
            set[k] = { __parts: n, id, len: j.length }; sent[k] = j; continue; }
          if (sent[k] !== j) { set[k] = JSON.parse(j); sent[k] = j; } }
      }
      try {
        const ab = new AbortController(), abT = _st(() => ab.abort(), 20000), aw0 = awake; const r = await fetch(RELAY + '/pc/' + key, { method: 'POST', body: JSON.stringify({ set }), signal: ab.signal }).then(r => r.json()).finally(() => clearTimeout(abT));
        watch = !!r.watch; if (!watch) bigAt = 0; { const pk = +GM_getValue('relayOk', 0), nk = Date.now(); GM_setValue('relayOk', nk); if (pk && nk - pk > 3 * 60000 && nk - pk < 24 * 3600e3) try { linkBack(pk, nk, aw0); } catch (e) {} }
        (r.cmds || []).forEach(c => { if (!RELAY_DENY.test(c.k) && !(c.k === LOG_KEY && Array.isArray(c.v) && c.v.length)) { GM_setValue(c.k, c.v); sent[c.k] = JSON.stringify(c.v); } });
      } catch (e) { for (const k in set) delete sent[k]; sent._pcT = 0; }
      busy = false;
    }, 2000);
  }

  // 面板
  // ════════ 製作配方（2026/12/16 奇岩村、妖精森林；12/19 補亞丁、海音、說話之島、銀騎士、歐瑞）：[村莊, NPC, 成品, 每批產出, 類別, [[材料, 數量]], 每批金幣, 是否精靈工坊] ════════
  const CRAFTS = [["奇岩村","哈巴特","抗魔法斗篷",1,"",[["紅色布料",10],["藍色布料",2],["白色布料",1]],1000,0],["奇岩村","哈巴特","保護者斗篷",1,"",[["紅色布料",5],["藍色布料",5],["白色布料",10]],20000,0],["奇岩村","哈巴特","T恤",1,"",[["紅色布料",3],["藍色布料",2],["白色布料",10]],30000,0],["奇岩村","賽巴斯","力量項鍊",1,"",[["光明的鱗片",20],["老舊的力量項鍊",2],["魔法寶石",200],["品質紅寶石",20],["品質藍寶石",20],["品質綠寶石",20],["品質鑽石",20]],3000000,0],["奇岩村","賽巴斯","敏捷項鍊",1,"",[["光明的鱗片",20],["老舊的敏捷項鍊",2],["魔法寶石",200],["品質紅寶石",20],["品質藍寶石",20],["品質綠寶石",20],["品質鑽石",20]],3000000,0],["奇岩村","賽巴斯","精神項鍊",1,"",[["光明的鱗片",20],["老舊的精神項鍊",2],["魔法寶石",200],["品質紅寶石",20],["品質藍寶石",20],["品質綠寶石",20],["品質鑽石",20]],3000000,0],["奇岩村","賽巴斯","智力項鍊",1,"",[["光明的鱗片",20],["老舊的智力項鍊",2],["魔法寶石",200],["品質紅寶石",20],["品質藍寶石",20],["品質綠寶石",20],["品質鑽石",20]],3000000,0],["奇岩村","賽巴斯","魅力項鍊",1,"",[["光明的鱗片",20],["老舊的魅力項鍊",2],["魔法寶石",200],["品質紅寶石",20],["品質藍寶石",20],["品質綠寶石",20],["品質鑽石",20]],3000000,0],["奇岩村","賽巴斯","體質項鍊",1,"",[["光明的鱗片",20],["老舊的體質項鍊",2],["魔法寶石",200],["品質紅寶石",20],["品質藍寶石",20],["品質綠寶石",20],["品質鑽石",20]],3000000,0],["奇岩村","賽巴斯","力量戒指",1,"",[["粗糙的米索莉塊",50],["高品質紅寶石",10],["高品質藍寶石",10],["高品質綠寶石",10],["高品質鑽石",10],["品質紅寶石",15],["品質藍寶石",15],["品質綠寶石",15],["品質鑽石",15],["神聖獨角獸之角",5],["月光之氣息",1]],3000000,0],["奇岩村","賽巴斯","敏捷戒指",1,"",[["粗糙的米索莉塊",50],["高品質紅寶石",10],["高品質藍寶石",10],["高品質綠寶石",10],["高品質鑽石",10],["精靈玉",50],["神聖獨角獸之角",5],["月光之氣息",1]],3000000,0],["奇岩村","賽巴斯","智力戒指",1,"",[["粗糙的米索莉塊",50],["高品質紅寶石",10],["高品質藍寶石",10],["高品質綠寶石",10],["高品質鑽石",10],["魔法寶石",30],["神聖獨角獸之角",5],["月光之氣息",1]],3000000,0],["奇岩村","賽巴斯","魔力戒指",1,"",[["光明的鱗片",1],["品質紅寶石",15],["品質藍寶石",15],["品質綠寶石",15],["品質鑽石",15],["人魚之鱗",50]],3000000,0],["奇岩村","賽巴斯","地精靈的皮帶",1,"",[["地龍鱗",3],["皮帶",1],["元素石",5]],0,0],["奇岩村","賽巴斯","水精靈的皮帶",1,"",[["水龍鱗",3],["皮帶",1],["元素石",5]],0,0],["奇岩村","賽巴斯","風精靈的皮帶",1,"",[["風龍鱗",3],["皮帶",1],["元素石",5]],0,0],["奇岩村","賽巴斯","火精靈的皮帶",1,"",[["火龍鱗",3],["皮帶",1],["元素石",5]],0,0],["奇岩村","賽巴斯","滅魔戒指",1,"",[["抗魔戒指",4],["高品質紅寶石",3],["高品質綠寶石",3],["高品質藍寶石",3],["高品質鑽石",3],["鋼鐵原石",20],["黑色血痕",20],["月光之氣息",1]],1500000,0],["奇岩村","賽巴斯","滅魔耳環",1,"",[["抗魔耳環",4],["高品質紅寶石",3],["高品質綠寶石",3],["高品質藍寶石",3],["高品質鑽石",3],["鋼鐵原石",20],["黑色血痕",20],["月光之氣息",1]],1500000,0],["奇岩村","賽巴斯","滅魔項鍊",1,"",[["抗魔項鍊",4],["高品質紅寶石",3],["高品質綠寶石",3],["高品質藍寶石",3],["高品質鑽石",3],["鋼鐵原石",20],["黑色血痕",20],["月光之氣息",1]],1500000,0],["奇岩村","賽巴斯","滅魔皮帶",1,"",[["抗魔皮帶",4],["高品質紅寶石",3],["高品質綠寶石",3],["高品質藍寶石",3],["高品質鑽石",3],["鋼鐵原石",20],["黑色血痕",20],["月光之氣息",1]],1500000,0],["奇岩村","莫麗雅","法師之帽",1,"",[["魔法寶石",20],["品質綠寶石",2],["白色布料",1],["藍色布料",1],["紅色布料",1]],0,0],["奇岩村","莫麗雅","法師長袍",1,"",[["魔法寶石",25],["高品質藍寶石",1],["白色布料",2],["藍色布料",4]],0,0],["奇岩村","海克特","鋼鐵頭盔",1,"",[["騎士面甲",1],["金屬塊",120]],16500,0],["奇岩村","海克特","鋼鐵盾牌",1,"",[["塔盾",1],["金屬塊",200]],16000,0],["奇岩村","海克特","鋼鐵長靴",1,"",[["長靴",1],["金屬塊",160]],8000,0],["奇岩村","海克特","鋼鐵手套",1,"",[["手套",1],["金屬塊",150]],25000,0],["奇岩村","海克特","鋼鐵金屬盔甲",1,"",[["金屬盔甲",1],["金屬塊",450]],30000,0],["奇岩村","雷德斯","進化果實",1,"",[["光明的鱗片",100],["綠寶石",20]],20000,0],["奇岩村","伊貝爾賓","瑟魯基之劍",1,"",[["阿西塔基奧的灰燼",300],["奧里哈魯根",500],["高品質紅寶石",5],["高品質綠寶石",5],["高品質藍寶石",5],["高品質鑽石",5],["火龍鱗",3]],0,0],["奇岩村","伊貝爾賓","火龍鱗盔甲",1,"",[["阿西塔基奧的灰燼",150],["奧里哈魯根",1000],["高品質紅寶石",3],["高品質綠寶石",3],["高品質藍寶石",3],["高品質鑽石",3],["火龍鱗",15],["米索莉線",500]],0,0],["奇岩村","伊貝爾賓","水龍鱗盔甲",1,"",[["阿西塔基奧的灰燼",150],["奧里哈魯根",1000],["高品質紅寶石",3],["高品質綠寶石",3],["高品質藍寶石",3],["高品質鑽石",3],["水龍鱗",15],["米索莉線",500]],0,0],["奇岩村","伊貝爾賓","地龍鱗盔甲",1,"",[["阿西塔基奧的灰燼",150],["奧里哈魯根",1000],["高品質紅寶石",3],["高品質綠寶石",3],["高品質藍寶石",3],["高品質鑽石",3],["地龍鱗",15],["米索莉線",500]],0,0],["奇岩村","伊貝爾賓","風龍鱗盔甲",1,"",[["阿西塔基奧的灰燼",150],["奧里哈魯根",1000],["高品質紅寶石",3],["高品質綠寶石",3],["高品質藍寶石",3],["高品質鑽石",3],["風龍鱗",15],["米索莉線",500]],0,0],["奇岩村","文森","高級皮革",1,"",[["皮革",20]],0,0],["奇岩村","文森","皮帶",1,"",[["高級皮革",5],["金屬塊",2]],0,0],["奇岩村","文森","硬皮背心",1,"",[["銀釘皮背心",1],["高級皮革",15],["金屬塊",15]],0,0],["奇岩村","文森","皮帽子",1,"",[["皮革",5],["金屬塊",1]],0,0],["奇岩村","文森","皮盾牌",1,"",[["皮革",7]],0,0],["奇岩村","文森","皮長靴",1,"",[["銀釘皮涼鞋",1],["金屬塊",10],["高級皮革",10]],300,0],["奇岩村","文森","皮涼鞋",1,"",[["皮革",6],["金屬塊",2]],0,0],["奇岩村","文森","皮背心",1,"",[["皮革",10]],0,0],["奇岩村","文森","皮頭盔",1,"",[["頭盔",1],["皮帽子",1],["金屬塊",5],["高級皮革",5]],0,0],["奇岩村","文森","皮盔甲",1,"",[["皮背心",1],["皮帶",1]],0,0],["妖精森林","娜魯帕","精靈粉末",20,"材料合成",[["元素石",1]],0,1],["妖精森林","娜魯帕","安特的樹皮",1,"材料合成",[["蘑菇汁",1]],0,1],["妖精森林","娜魯帕","箭",10,"材料合成",[["安特的樹枝",1]],0,1],["妖精森林","娜魯帕","純粹的米索莉塊",20,"材料合成",[["粗糙的米索莉塊",1]],0,1],["妖精森林","娜魯帕","米索莉箭",10,"材料合成",[["安特的樹枝",1],["純粹的米索莉塊",1]],0,1],["妖精森林","娜魯帕","奧里哈魯根",1,"材料合成",[["純粹的米索莉塊",10]],0,1],["妖精森林","娜魯帕","弓",1,"武器鍛造",[["安特的樹枝",1],["線",5]],0,1],["妖精森林","娜魯帕","精靈羽翼",1,"材料合成",[["精靈粉末",40],["米索莉線",5]],0,1],["妖精森林","娜魯帕","精靈弓",1,"武器鍛造",[["安特的樹枝",10],["純粹的米索莉塊",20],["芮克妮的蛻皮",2],["線",2]],0,1],["妖精森林","娜魯帕","芮克妮的網",1,"材料合成",[["安特的樹枝",2]],0,1],["妖精森林","娜魯帕","十字弓",1,"武器鍛造",[["精靈羽翼",8],["芮克妮的網",30],["米索莉線",20],["奧里哈魯根金屬板",3]],0,1],["妖精森林","娜魯帕","芮克妮的蛻皮",1,"材料合成",[["安特的樹皮",3]],0,1],["妖精森林","娜魯帕","尤米弓",1,"武器鍛造",[["芮克妮的蛻皮",5],["米索莉線",40],["奧里哈魯根金屬板",6],["覆上奧里哈魯根的角",1],["品質綠寶石",2],["品質鑽石",1]],0,1],["妖精森林","娜魯帕","線",1,"材料合成",[["潘的鬃毛",1]],0,1],["妖精森林","娜魯帕","精靈匕首",1,"武器鍛造",[["安特的樹枝",5],["純粹的米索莉塊",20]],0,1],["妖精森林","娜魯帕","米索莉線",1,"材料合成",[["純粹的米索莉塊",5],["線",1]],0,1],["妖精森林","娜魯帕","鎖子甲破壞者",1,"武器鍛造",[["安特的樹枝",10],["芮克妮的網",50],["覆上米索莉的角",1],["短劍的劍身",1],["鑽石",1]],0,1],["妖精森林","娜魯帕","潘的角",1,"材料合成",[["魔法笛子",1]],0,1],["妖精森林","娜魯帕","精靈短劍",1,"武器鍛造",[["安特的樹枝",5],["純粹的米索莉塊",150],["芮克妮的網",50],["長劍的劍身",1]],0,1],["妖精森林","娜魯帕","米索莉金屬板",1,"材料合成",[["純粹的米索莉塊",50],["芮克妮的蛻皮",1]],0,1],["妖精森林","娜魯帕","細劍",1,"武器鍛造",[["奧里哈魯根",50],["精靈羽翼",2],["芮克妮的網",25],["奧里哈魯根的劍身",1],["品質紅寶石",1]],0,1],["妖精森林","娜魯帕","奧里哈魯根金屬板",1,"材料合成",[["奧里哈魯根",30],["芮克妮的蛻皮",1]],0,1],["妖精森林","娜魯帕","木棒",1,"武器鍛造",[["安特的樹枝",10],["芮克妮的網",5]],0,1],["妖精森林","娜魯帕","戰斧",1,"武器鍛造",[["安特的樹枝",10],["純粹的米索莉塊",60],["芮克妮的網",5],["短劍的劍身",1]],0,1],["妖精森林","娜魯帕","吉薩",1,"武器鍛造",[["安特的樹枝",10],["純粹的米索莉塊",90],["芮克妮的網",10],["短劍的劍身",1]],0,1],["妖精森林","娜魯帕","魔法笛子",1,"材料合成",[["安特的樹皮",1],["奧里哈魯根",10]],0,1],["妖精森林","娜魯帕","精靈之矛",1,"武器鍛造",[["安特的樹枝",10],["芮克妮的網",30],["覆上米索莉的角",1]],0,1],["妖精森林","娜魯帕","法丘",1,"武器鍛造",[["奧里哈魯根",60],["芮克妮的網",50],["覆上奧里哈魯根的角",1],["品質紅寶石",1],["精靈之矛",1]],0,1],["妖精森林","娜魯帕","精靈餅乾",1,"材料合成",[["精靈粉末",5],["安特的水果",1]],0,1],["妖精森林","娜魯帕","木製的夾克",1,"防具製作",[["安特的樹枝",10],["線",6]],0,1],["妖精森林","娜魯帕","木甲",1,"防具製作",[["安特的樹皮",2],["潘的鬃毛",5]],0,1],["妖精森林","娜魯帕","覆上米索莉的角",1,"材料合成",[["純粹的米索莉塊",80],["潘的角",2]],0,1],["妖精森林","娜魯帕","精靈護胸金屬板",1,"防具製作",[["芮克妮的蛻皮",2],["線",10]],0,1],["妖精森林","娜魯帕","覆上奧里哈魯根的角",1,"材料合成",[["奧里哈魯根",80],["潘的角",4],["紅寶石",3]],0,1],["妖精森林","娜魯帕","精靈鏈甲",1,"防具製作",[["米索莉線",80],["米索莉金屬板",4]],0,1],["妖精森林","娜魯帕","短劍的劍身",1,"材料合成",[["純粹的米索莉塊",50],["精靈羽翼",1]],0,1],["妖精森林","娜魯帕","精靈金屬盔甲",1,"防具製作",[["米索莉線",20],["奧里哈魯根金屬板",8],["高品質鑽石",1]],0,1],["妖精森林","娜魯帕","長劍的劍身",1,"材料合成",[["純粹的米索莉塊",150],["精靈羽翼",3]],0,1],["妖精森林","娜魯帕","木盾",1,"防具製作",[["安特的樹枝",5],["安特的樹皮",1],["芮克妮的網",5]],0,1],["妖精森林","娜魯帕","奧里哈魯根的劍身",1,"材料合成",[["奧里哈魯根",150],["精靈羽翼",3],["紅寶石",3]],0,1],["妖精森林","娜魯帕","精靈盾牌",1,"防具製作",[["芮克妮的網",5],["米索莉金屬板",2],["木盾",1]],0,1],["妖精森林","娜魯帕","精靈皮盔",1,"防具製作",[["安特的樹皮",2],["精靈羽翼",1],["芮克妮的網",20],["潘的鬃毛",10]],0,1],["妖精森林","娜魯帕","沙哈之弓",1,"武器鍛造",[["格利芬羽毛",30],["風之淚",50],["風龍鱗",15],["尤米弓",1]],0,1],["妖精森林","娜魯帕","艾爾穆的祝福",1,"防具製作",[["米索莉線",150],["奧里哈魯根金屬板",3],["品質綠寶石",1],["品質藍寶石",1],["品質鑽石",1],["魔法寶石",5],["精靈皮盔",1]],0,1],["妖精森林","娜魯帕","腕甲",1,"防具製作",[["安特的樹皮",3],["米索莉線",20]],0,1],["妖精森林","娜魯帕","力量手套",1,"防具製作",[["芮克妮的蛻皮",5],["米索莉線",20],["食人巨魔的血",1],["品質鑽石",1]],0,1],["妖精森林","娜魯帕","精靈斗篷",1,"防具製作",[["精靈粉末",120],["米索莉線",10],["魔法寶石",2]],0,1],["妖精森林","娜魯帕","短統靴",1,"防具製作",[["安特的樹皮",2],["線",4]],0,1],["妖精森林","娜魯帕","長靴",1,"防具製作",[["芮克妮的蛻皮",2],["線",10]],0,1],["妖精森林","娜魯帕","對飾品施法的卷軸",1,"材料合成",[["對飾品施法的卷軸",100]],0,1],["妖精森林","羅賓烏德","熾炎天使弓",1,"",[["高品質紅寶石",5],["高品質綠寶石",5],["高品質藍寶石",5],["高品質鑽石",5],["神聖獨角獸之角",300],["月光之氣息",3]],0,0],["妖精森林","里迪","精靈餅乾",1,"",[["精靈粉末",5],["安特的水果",1]],0,0],["妖精森林","安特","安特的樹皮",1,"",[["蘑菇汁",1]],0,0],["妖精森林","潘","米索莉金屬板",1,"",[["純粹的米索莉塊",50],["芮克妮的蛻皮",1]],0,0],["妖精森林","潘","奧里哈魯根金屬板",1,"",[["奧里哈魯根",30],["芮克妮的蛻皮",1]],0,0],["妖精森林","潘","潘的角",1,"",[["魔法笛子",1]],0,0],["妖精森林","那翰","魔法笛子",1,"",[["安特的樹皮",1],["奧里哈魯根",10]],0,0],["妖精森林","精靈女皇","純粹的米索莉塊",20,"",[["粗糙的米索莉塊",1]],0,0],["妖精森林","精靈女皇","奧里哈魯根",1,"",[["純粹的米索莉塊",10]],0,0],["妖精森林","精靈女皇","精靈羽翼",1,"",[["米索莉線",5],["元素石",2]],0,0],["妖精森林","芮克妮","米索莉線",1,"",[["線",1],["純粹的米索莉塊",5]],0,0],["妖精森林","芮克妮","線",1,"",[["潘的鬃毛",1]],0,0],["妖精森林","芮克妮","芮克妮的蛻皮",1,"",[["安特的樹皮",3]],0,0],["妖精森林","羅賓孫","熾炎天使弓",1,"",[["高品質紅寶石",5],["高品質藍寶石",5],["高品質綠寶石",5],["高品質鑽石",5],["神聖獨角獸之角",300],["月光之氣息",3]],0,0],["妖精森林","小妖精","純粹的米索莉塊",20,"",[["粗糙的米索莉塊",1]],0,0],["妖精森林","小妖精","精靈羽翼",1,"",[["米索莉線",5],["元素石",2]],0,0],["亞丁村","陸米爾","身體腰帶",1,"防具製作",[["老舊的身體皮帶",1],["光明的鱗片",20],["鑽石",30],["綠寶石",30],["紅寶石",30],["藍寶石",30]],50000,0],["亞丁村","陸米爾","靈魂腰帶",1,"防具製作",[["老舊的靈魂皮帶",1],["光明的鱗片",20],["鑽石",30],["綠寶石",30],["紅寶石",30],["藍寶石",30]],50000,0],["亞丁村","陸米爾","精神腰帶",1,"防具製作",[["老舊的精神腰帶",1],["光明的鱗片",20],["鑽石",30],["綠寶石",30],["紅寶石",30],["藍寶石",30]],50000,0],["亞丁村","陸米爾","光明身體腰帶",1,"防具製作",[["身體腰帶",1],["光明的鱗片",50],["品質鑽石",20],["品質綠寶石",20],["品質紅寶石",20],["品質藍寶石",20]],100000,0],["亞丁村","陸米爾","光明靈魂腰帶",1,"防具製作",[["靈魂腰帶",1],["光明的鱗片",50],["品質鑽石",20],["品質綠寶石",20],["品質紅寶石",20],["品質藍寶石",20]],100000,0],["亞丁村","陸米爾","光明精神腰帶",1,"防具製作",[["精神腰帶",1],["光明的鱗片",50],["品質鑽石",20],["品質綠寶石",20],["品質紅寶石",20],["品質藍寶石",20]],100000,0],["海音","艾布羅","伊娃的祝福",1,"道具",[],330,0],["海音","艾布羅","復活卷軸",1,"道具",[["兒子的信",1],["兒子的肖像畫",1],["兒子的遺骸",1]],0,0],["海音","艾布羅","對武器施法的卷軸",1,"道具",[["萊斯塔的戒指",1]],0,0],["海音","伊芙洛爾","伊娃之盾",1,"防具製作",[["人魚之鱗",100],["水龍鱗",10],["塔盾",1]],0,0],["海音","伊芙洛爾","深水長靴",1,"防具製作",[["光明的鱗片",30],["人魚之鱗",30],["長靴",1]],0,0],["海音","保烏羅","古老的金屬盔甲",1,"防具製作",[["被遺忘的金屬盔甲",1],["古代的卷軸",1]],0,0],["海音","保烏羅","古老的皮盔甲",1,"防具製作",[["被遺忘的皮盔甲",1],["古代的卷軸",1]],0,0],["海音","保烏羅","古老的長袍",1,"防具製作",[["被遺忘的長袍",1],["古代的卷軸",1]],0,0],["海音","保烏羅","古老的鱗甲",1,"防具製作",[["被遺忘的鱗甲",1],["古代的卷軸",1]],0,0],["海音","保烏羅","古老的巨劍",1,"武器製作",[["被遺忘的巨劍",1],["古代的卷軸",1]],0,0],["海音","保烏羅","古老的劍",1,"武器製作",[["被遺忘的劍",1],["古代的卷軸",1]],0,0],["海音","保烏羅","古老的弩槍",1,"武器製作",[["被遺忘的弩槍",1],["古代的卷軸",1]],0,0],["說話之島","連","骷髏盔甲",1,"防具製作",[["硬皮背心",1],["骨頭碎片",20]],500,0],["說話之島","連","骷髏盾牌",1,"防具製作",[["銀釘皮盾",1],["骨頭碎片",15]],800,0],["說話之島","連","骷髏頭盔",1,"防具製作",[["皮頭盔",1],["骨頭碎片",10]],800,0],["說話之島","拉達","高級皮革",1,"材料合成",[["皮革",20]],0,0],["說話之島","拉達","皮帶",1,"防具製作",[["高級皮革",5],["金屬塊",2]],0,0],["說話之島","拉達","硬皮背心",1,"防具製作",[["銀釘皮背心",1],["高級皮革",15],["金屬塊",15]],0,0],["說話之島","拉達","皮帽子",1,"防具製作",[["皮革",5],["金屬塊",1]],0,0],["說話之島","拉達","皮盾牌",1,"防具製作",[["皮革",7]],0,0],["說話之島","拉達","皮長靴",1,"防具製作",[["銀釘皮涼鞋",1],["金屬塊",10],["高級皮革",10]],300,0],["說話之島","拉達","皮涼鞋",1,"防具製作",[["皮革",6],["金屬塊",2]],0,0],["說話之島","拉達","皮背心",1,"防具製作",[["皮革",10]],0,0],["說話之島","拉達","皮頭盔",1,"防具製作",[["頭盔",1],["皮帽子",1],["金屬塊",5],["高級皮革",5]],0,0],["說話之島","拉達","皮盔甲",1,"防具製作",[["皮背心",1],["皮帶",1]],0,0],["說話之島","法林","銀釘皮帽",1,"防具製作",[["皮帽子",1],["金屬塊",10],["高級皮革",2]],0,0],["說話之島","法林","銀釘皮盾",1,"防具製作",[["皮盾牌",1],["金屬塊",20],["高級皮革",5]],0,0],["說話之島","法林","銀釘皮涼鞋",1,"防具製作",[["皮涼鞋",1],["金屬塊",12],["高級皮革",3]],0,0],["說話之島","法林","銀釘皮背心",1,"防具製作",[["皮背心",1],["金屬塊",10],["高級皮革",2]],0,0],["銀騎士村","朱利","高級皮革",1,"材料合成",[["皮革",20]],0,0],["銀騎士村","朱利","皮帶",1,"防具製作",[["高級皮革",5],["金屬塊",2]],0,0],["銀騎士村","朱利","硬皮背心",1,"防具製作",[["銀釘皮背心",1],["高級皮革",15],["金屬塊",15]],0,0],["銀騎士村","朱利","皮帽子",1,"防具製作",[["皮革",5],["金屬塊",1]],0,0],["銀騎士村","朱利","皮盾牌",1,"防具製作",[["皮革",7]],0,0],["銀騎士村","朱利","皮長靴",1,"防具製作",[["銀釘皮涼鞋",1],["金屬塊",10],["高級皮革",10]],300,0],["銀騎士村","朱利","皮涼鞋",1,"防具製作",[["皮革",6],["金屬塊",2]],0,0],["銀騎士村","朱利","皮背心",1,"防具製作",[["皮革",10]],0,0],["銀騎士村","朱利","皮頭盔",1,"防具製作",[["頭盔",1],["皮帽子",1],["金屬塊",5],["高級皮革",5]],0,0],["銀騎士村","朱利","皮盔甲",1,"防具製作",[["皮背心",1],["皮帶",1]],0,0],["銀騎士村","平","銀釘皮帽",1,"防具製作",[["皮帽子",1],["金屬塊",10],["高級皮革",2]],0,0],["銀騎士村","平","銀釘皮盾",1,"防具製作",[["皮盾牌",1],["金屬塊",20],["高級皮革",5]],0,0],["銀騎士村","平","銀釘皮涼鞋",1,"防具製作",[["皮涼鞋",1],["金屬塊",12],["高級皮革",3]],0,0],["銀騎士村","平","銀釘皮背心",1,"防具製作",[["皮背心",1],["金屬塊",10],["高級皮革",2]],0,0],["銀騎士村","喬治","骷髏盔甲",1,"防具製作",[["硬皮背心",1],["骨頭碎片",20]],500,0],["銀騎士村","喬治","骷髏盾牌",1,"防具製作",[["銀釘皮盾",1],["骨頭碎片",15]],800,0],["銀騎士村","喬治","骷髏頭盔",1,"防具製作",[["皮頭盔",1],["骨頭碎片",10]],800,0],["歐瑞村莊","沙米德","水晶盔甲",1,"防具製作",[["光明的鱗片",1],["金屬塊",400],["高品質藍寶石",1]],100000,0],["歐瑞村莊","沙米德","對盔甲施法的卷軸",1,"道具",[["破損的調查簿碎片(1)",1],["破損的調查簿碎片(2)",1],["破損的調查簿碎片(3)",1]],0,0],["威頓村","宙斯的石頭高崙","雷雨之劍",1,"魔法武器",[["+9 武士刀",2]],10000000,0],["威頓村","宙斯的石頭高崙","雷雨之劍",1,"魔法武器",[["+9 銀長劍",2]],10000000,0],["威頓村","宙斯的石頭高崙","雷雨之劍",1,"魔法武器",[["+9 鎖子甲破壞者",2]],10000000,0],["威頓村","宙斯的石頭高崙","雷雨之劍",1,"魔法武器",[["+9 大馬士革刀",2]],10000000,0],["威頓村","宙斯的石頭高崙","雷雨之劍",1,"魔法武器",[["+9 細劍",2]],10000000,0],["威頓村","宙斯的石頭高崙","酷寒之矛",1,"魔法武器",[["+9 武士刀",2]],10000000,0],["威頓村","宙斯的石頭高崙","酷寒之矛",1,"魔法武器",[["+9 銀長劍",2]],10000000,0],["威頓村","宙斯的石頭高崙","酷寒之矛",1,"魔法武器",[["+9 鎖子甲破壞者",2]],10000000,0],["威頓村","宙斯的石頭高崙","酷寒之矛",1,"魔法武器",[["+9 大馬士革刀",2]],10000000,0],["威頓村","宙斯的石頭高崙","酷寒之矛",1,"魔法武器",[["+9 細劍",2]],10000000,0],["威頓村","宙斯的石頭高崙","赤焰之弓",1,"魔法武器",[["+9 十字弓",2]],10000000,0],["威頓村","宙斯的石頭高崙","赤焰之弓",1,"魔法武器",[["+9 尤米弓",2]],10000000,0],["威頓村","宙斯的石頭高崙","天使魔杖",1,"魔法武器",[["+9 力量魔法杖",2]],10000000,0]];
  // 規劃：要做 qty 個 target（指定那一條配方 top），背包先用、不夠用倉庫，中間材料缺多少就先做多少
  function craftPlan(top, qty, bag, wh, elf) {
    const B = { ...bag }, H = { ...wh }, steps = [], take = {}, short = {}; let gold = 0;
    const pick = (name, par) => { const L = CRAFTS.filter(r => r[2] === name && (elf || r[0] !== '妖精森林')); return L.find(r => par && r[1] === par[1]) || L.find(r => par && r[0] === par[0]) || L[0]; };
    const need = (name, n, par, depth) => {
      let a = Math.min(B[name] || 0, n); B[name] = (B[name] || 0) - a; n -= a; if (n <= 0) return;
      a = Math.min(H[name] || 0, n); if (a > 0) { H[name] -= a; take[name] = (take[name] || 0) + a; n -= a; } if (n <= 0) return;
      const r = depth < 8 && pick(name, par); if (!r) { short[name] = (short[name] || 0) + n; return; }
      make(r, Math.ceil(n / r[3]), depth); B[name] = (B[name] || 0) + Math.ceil(n / r[3]) * r[3] - n; };
    const make = (r, b, depth) => { r[5].forEach(([m, q]) => need(m, q * b, r, depth + 1)); gold += (r[6] || 0) * b; const st = steps.find(x => x.r === r); if (st) st.b += b; else steps.push({ r, b }); };
    make(top, Math.ceil(qty / top[3]), 0);
    return { steps, take, short, gold, ok: !Object.keys(short).length };
  }
  function craftMax(top, bag, wh, elf, money) { const ok = q => { const p = craftPlan(top, q * top[3], bag, wh, elf); return p.ok && p.gold + Object.keys(p.take).length * 30 <= money; };
    if (!ok(1)) return 0; let lo = 1, hi = 2; while (hi <= 9999 && ok(hi)) { lo = hi; hi *= 2; } hi = Math.min(hi, 10000); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ok(m)) lo = m; else hi = m; } return lo; }
  // 威頓村 卡立普 寶石研究：交出研究材料換袋子（隨機開出）
  const GEMBAGS = [["一般研究","卡立普的紅色袋子",[["安特的樹枝","10%"],["安特的水果","10%"],["金屬塊","10%"],["粗糙的米索莉塊","10%"],["變形卷軸","10%"],["綠寶石","11%"],["紅寶石","11%"],["藍寶石","11%"],["鑽石","11%"],["品質綠寶石","1%"],["品質紅寶石","1%"],["品質藍寶石","1%"],["品質鑽石","1%"],["元素石","1%"],["光明的鱗片","0.5%"],["阿西塔基奧的灰燼","0.3%"],["精靈水晶(暴風之眼)","0.04%"],["魔法書(烈炎術)","0.04%"],["魔法書(狂暴術)","0.04%"],["魔法書(震裂術)","0.04%"],["魔法書(強力加速術)","0.04%"]]],["一般研究","卡立普的藍色袋子",[["安特的樹枝","10%"],["安特的水果","10%"],["金屬塊","10%"],["粗糙的米索莉塊","10%"],["變形卷軸","10%"],["綠寶石","11%"],["紅寶石","11%"],["藍寶石","11%"],["鑽石","11%"],["品質綠寶石","1%"],["品質紅寶石","1%"],["品質藍寶石","1%"],["品質鑽石","1%"],["元素石","1%"],["光明的鱗片","0.5%"],["阿西塔基奧的灰燼","0.3%"],["魔法書(龍捲風)","0.04%"],["魔法書(地裂術)","0.04%"],["精靈水晶(風之疾走)","0.04%"],["魔法書(極道落雷)","0.04%"],["魔法書(魔力奪取)","0.04%"]]],["高級研究","卡立普的高級紅色袋子",[["橙色藥水 [3]","6.5%"],["安特的水果 [3]","6.5%"],["金屬塊 [3]","6.5%"],["粗糙的米索莉塊 [3]","6.5%"],["變形卷軸 [3]","6.5%"],["品質綠寶石","10%"],["品質紅寶石","10%"],["品質藍寶石","10%"],["品質鑽石","10%"],["高品質綠寶石","5%"],["高品質紅寶石","5%"],["高品質藍寶石","5%"],["高品質鑽石","5%"],["阿西塔基奧的灰燼","0.8%"],["神聖獨角獸之角","1%"],["火龍鱗","0.25%"],["地龍鱗","0.25%"],["魔法書(召喚術)","1.05%"],["魔法書(祝福魔法武器)","1.05%"],["魔法書(冰矛圍籬)","1.05%"],["魔法書(沉睡之霧)","1.05%"],["卡立普的最高級藍色袋子","0.5%"],["卡立普的最高級紅色袋子","0.5%"]]],["高級研究","卡立普的高級藍色袋子",[["橙色藥水 [3]","6.5%"],["安特的水果 [3]","6.5%"],["金屬塊 [3]","6.5%"],["粗糙的米索莉塊 [3]","6.5%"],["變形卷軸 [3]","6.5%"],["品質綠寶石","10%"],["品質紅寶石","10%"],["品質藍寶石","10%"],["品質鑽石","10%"],["高品質綠寶石","5%"],["高品質紅寶石","5%"],["高品質藍寶石","5%"],["高品質鑽石","5%"],["阿西塔基奧的灰燼","0.8%"],["神聖獨角獸之角","1%"],["水龍鱗","0.25%"],["風龍鱗","0.25%"],["精靈水晶(封印禁地)","1.05%"],["魔法書(集體傳送術)","1.05%"],["魔法書(體力回復術)","1.05%"],["魔法書(神聖疾走)","1.05%"],["卡立普的最高級藍色袋子","0.5%"],["卡立普的最高級紅色袋子","0.5%"]]],["最高級研究","卡立普的最高級紅色袋子",[["高品質綠寶石","10%"],["高品質紅寶石","10%"],["高品質藍寶石","10%"],["高品質鑽石","10%"],["對盔甲施法的卷軸","25%"],["對武器施法的卷軸","25%"],["對盔甲施法的卷軸（另一種，可能是祝福的）","0.2%"],["對武器施法的卷軸（另一種，可能是祝福的）","0.2%"],["阿西塔基奧的灰燼","7.1%"],["神聖獨角獸之角","1%"],["技術書(衝擊之暈)","0.3%"],["魔法書(火風暴)","0.3%"],["技術書(堅固防護)","0.3%"],["魔法書(雷霆風暴)","0.3%"],["魔法書(冰雪暴)","0.3%"]]],["最高級研究","卡立普的最高級藍色袋子",[["高品質綠寶石","10%"],["高品質紅寶石","10%"],["高品質藍寶石","10%"],["高品質鑽石","10%"],["對盔甲施法的卷軸","25%"],["對武器施法的卷軸","25%"],["對盔甲施法的卷軸（另一種，可能是祝福的）","0.2%"],["對武器施法的卷軸（另一種，可能是祝福的）","0.2%"],["阿西塔基奧的灰燼","7.1%"],["神聖獨角獸之角","1%"],["技術書(尖刺盔甲)","0.3%"],["魔法書(魔法相消術)","0.3%"],["精靈水晶(三重矢)","0.3%"],["技術書(增幅防禦)","0.3%"],["精靈水晶(魂體轉換)","0.3%"]]]];
  const GEMMAT = {"一般研究":[["綠寶石",1],["紅寶石",1],["藍寶石",1],["鑽石",1]],"一般研究$":5000,"高級研究":[["品質綠寶石",1],["品質紅寶石",1],["品質藍寶石",1],["品質鑽石",1]],"高級研究$":50000,"最高級研究":[["高品質綠寶石",1],["高品質紅寶石",1],["高品質藍寶石",1],["高品質鑽石",1]],"最高級研究$":500000};
  // 每個村莊 NPC 賣的東西（12/26 進遊戲逐一讀取）：[村莊,NPC,身分,[[物品,價錢,一組幾個,限購]]]
  const SHOPS = [["威頓村","瑞福","武器防具商",[["箭",1,10],["銀箭",5,5],["米索莉箭",150,100],["弓",55],["斧",22],["亞連",17],["巴迪須",39],["矛",88],["釘錘",99],["彎刀",1320],["戰斧",770],["戰錘",1100],["流星錘",3850],["露西錘",11000],["巨斧",14300],["闊劍",33],["短劍",110],["長劍",3300],["侵略者之劍",2750],["大馬士革刀",5500],["武士刀",22000],["橡木魔法杖",330],["美基魔法杖",2500],["小盾牌",60],["大盾牌",1200],["塔盾",7000],["騎士面甲",5000],["小藤甲",100],["銀釘皮甲",300],["綿質長袍",1000],["環甲",500],["鱗甲",2000],["鏈甲",6000],["青銅盔甲",18000],["金屬盔甲",37000],["藤甲",20000]]],["威頓村","蓓莉","雜貨商",[["肉",1],["信紙",83],["磨刀石",150],["紅色藥水",37],["橙色藥水",200],["白色藥水",600],["翡翠藥水",70],["自我加速藥水",200],["強化綠色藥水",1500],["勇敢藥水",800],["慎重藥水",600],["鑑定卷軸",50],["瞬間移動卷軸",70],["返回卷軸",120],["血盟返回卷軸",280],["解除詛咒的卷軸",100],["復活卷軸",1000],["變形卷軸",1300],["祝福的瞬間移動卷軸",2000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["解除封印卷軸",30000],["血盟信紙",3120]]],["妖精森林","琳達","精靈水晶商",[["精靈水晶(魔法防禦)",2000],["精靈水晶(心靈轉換)",2000],["精靈水晶(世界樹的呼喚)",2000],["精靈水晶(淨化精神)",5000],["精靈水晶(屬性防禦)",5000],["解除封印卷軸",30000],["精靈玉",500],["精靈水晶(單屬性防禦)",10000],["精靈水晶(召喚強力屬性精靈)",18000],["精靈水晶(火焰武器)",10000],["精靈水晶(風之神射)",10000],["精靈水晶(大地防護)",10000]]],["古魯丁村","凱蒂","武器防具商",[["藤甲",22000],["長劍",3300],["鱗甲",2200],["大盾牌",1452],["戰斧",770],["銀釘皮甲",330],["斧",22],["弓",55],["柴刀",198],["戰錘",1100],["闊劍",33],["短劍",110],["露西錘",11000],["武士刀",22000],["小盾牌",66],["頭盔",220],["小藤甲",110],["環甲",550],["鏈甲",6600],["皮甲",27500],["箭",1,10],["銀箭",20,100],["米索莉箭",150,100]]],["古魯丁村","羅克","武器防具商",[["青銅盔甲",74000],["金屬盔甲",98000],["藤甲",78000],["抗魔法鏈甲",64000]]],["古魯丁村","露西","雜貨商",[["變形卷軸",1430],["復活卷軸",1100],["勇敢藥水",880],["短統靴",330],["自我加速藥水",220],["燈籠",110],["鑑定卷軸",55],["紅色藥水",40],["燈",11],["肉",1],["糖果",5],["燈油",33],["磨刀石",165],["橙色藥水",220],["白色藥水",660],["惡魔之血",880],["精靈餅乾",1980],["慎重藥水",660],["藍色藥水",660],["解除詛咒的卷軸",110],["回憶蠟燭",150000],["解除封印卷軸",30000],["祝福的瞬間移動卷軸",2000],["返回卷軸",132],["翡翠藥水",77],["瞬間移動卷軸",77],["血盟返回卷軸",280],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["血盟信紙",3120],["信紙",83]]],["古魯丁村","歐林","雜貨商人",[["惡魔之血",800],["復活卷軸",1000],["鑑定卷軸",50],["解除詛咒的卷軸",100],["翡翠藥水",70],["精靈餅乾",1800],["慎重藥水",600],["瞬間移動卷軸",80],["勇敢藥水",800],["白色藥水",600],["自我加速藥水",250],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["解除封印卷軸",30000],["血盟信紙",3120],["信紙",83]]],["亞丁村","拉溫","雜貨商",[["短統靴",330],["長靴",2200],["肉",1],["糖果",5],["燈",11],["燈籠",110],["燈油",33],["磨刀石",165],["紅色藥水",40],["橙色藥水",220],["白色藥水",660],["翡翠藥水",77],["自我加速藥水",220],["勇敢藥水",880],["惡魔之血",880],["精靈餅乾",1980],["慎重藥水",660],["藍色藥水",660],["鑑定卷軸",55],["瞬間移動卷軸",77],["返回卷軸",132],["血盟返回卷軸",280],["解除詛咒的卷軸",110],["復活卷軸",1100],["變形卷軸",1430],["回憶蠟燭",150000],["解除封印卷軸",30000],["祝福的瞬間移動卷軸",2000],["對飾品施法的卷軸",60000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["血盟信紙",3120],["信紙",83]]],["亞丁村","羅傑","藥水商",[["紅色藥水",37],["橙色藥水",200],["白色藥水",600],["翡翠藥水",70],["強化綠色藥水",1500]]],["肯特村","安迪","武器防具商",[["箭",1,10],["銀箭",5,5],["米索莉箭",150,100],["弓",55],["斧",22],["戰斧",770],["戰錘",1100],["流星錘",3850],["露西錘",11000],["巨斧",14300],["闊劍",33],["短劍",110],["長劍",3300],["侵略者之劍",2750],["武士刀",22000],["橡木魔法杖",330],["美基魔法杖",2500],["小盾牌",60],["大盾牌",1200],["塔盾",7000],["騎士面甲",5000],["小藤甲",100],["銀釘皮甲",300],["綿質長袍",1000],["環甲",500],["鱗甲",2000],["鏈甲",6000],["青銅盔甲",18000],["藤甲",20000]]],["肯特村","索拉雅","雜貨商",[["肉",1],["短統靴",300],["長靴",2000],["燈",10],["燈籠",100],["燈油",30],["信紙",83],["磨刀石",150],["紅色藥水",37],["橙色藥水",200],["白色藥水",600],["翡翠藥水",70],["自我加速藥水",200],["強化綠色藥水",1500],["鑑定卷軸",50],["瞬間移動卷軸",70],["返回卷軸",120],["血盟返回卷軸",280],["解除詛咒的卷軸",100],["復活卷軸",1000],["祝福的瞬間移動卷軸",2000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["解除封印卷軸",30000],["血盟信紙",3120]]],["風木村","艾米娜","雜貨商",[["肉",1],["短統靴",300],["燈",10],["燈籠",100],["燈油",30],["信紙",83],["磨刀石",150],["紅色藥水",37],["橙色藥水",200],["翡翠藥水",70],["自我加速藥水",200],["強化綠色藥水",1500],["鑑定卷軸",50],["瞬間移動卷軸",70],["解除詛咒的卷軸",100],["復活卷軸",1000],["返回卷軸",120],["血盟返回卷軸",280],["祝福的瞬間移動卷軸",2000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["解除封印卷軸",30000],["血盟信紙",3120]]],["風木村","亞修","雜貨商人",[["箭",1],["變形卷軸",1430],["燈",11],["惡魔之血",880],["返回卷軸",132],["鑑定卷軸",55],["解除詛咒的卷軸",110],["翡翠藥水",77],["精靈餅乾",1980],["磨刀石",165],["橙色藥水",220],["肉",1],["慎重藥水",660],["瞬間移動卷軸",77],["糖果",5],["信紙",83],["血盟返回卷軸",280],["勇敢藥水",880],["紅色藥水",40],["自我加速藥水",220],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["解除封印卷軸",30000],["血盟信紙",3120]]],["海音","須凡","武器防具商",[["弓",60],["戰斧",847],["戰錘",1210],["闊劍",36],["短劍",121],["小盾牌",72],["大盾牌",1452],["頭盔",242],["小藤甲",121],["銀釘皮甲",363],["環甲",605],["鱗甲",2420],["解除封印卷軸",30000]]],["海音","巴克休","雜貨商人",[["變形卷軸",1300],["返回卷軸",130],["復活卷軸",1100],["鑑定卷軸",55],["解除詛咒的卷軸",110],["翡翠藥水",77],["磨刀石",165],["橙色藥水",220],["瞬間移動卷軸",77],["血盟返回卷軸",280],["伊娃的祝福",330],["紅色藥水",40],["白色藥水",660],["自我加速藥水",220],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["解除封印卷軸",30000],["血盟信紙",3120],["信紙",83]]],["海音","比特","雜貨商",[["短統靴",330],["長靴",2200],["肉",1],["糖果",5],["燈",11],["燈籠",110],["燈油",33],["磨刀石",165],["紅色藥水",40],["橙色藥水",220],["白色藥水",660],["翡翠藥水",77],["自我加速藥水",220],["勇敢藥水",880],["惡魔之血",880],["精靈餅乾",1980],["慎重藥水",660],["藍色藥水",660],["鑑定卷軸",55],["瞬間移動卷軸",77],["返回卷軸",132],["血盟返回卷軸",280],["解除詛咒的卷軸",110],["復活卷軸",1100],["變形卷軸",1430],["回憶蠟燭",150000],["解除封印卷軸",30000],["祝福的瞬間移動卷軸",2000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["血盟信紙",3120],["信紙",83]]],["象牙塔","帕羅","雜貨商",[["漂浮之眼肉",550],["紅色藥水",40],["橙色藥水",220],["黑色藥水",1100],["自我加速藥水",220],["鑑定卷軸",55],["瞬間移動卷軸",77],["解除詛咒的卷軸",110],["復活卷軸",1100],["翡翠藥水",77],["白色藥水",650],["返回卷軸",132],["橡木魔法杖",330],["美基魔法杖",2750],["巫術魔法杖",9900],["綿質長袍",1100],["慎重藥水",650],["藍色藥水",660],["變形卷軸",1430],["空的魔法卷軸(等級1)",550],["空的魔法卷軸(等級2)",1100],["空的魔法卷軸(等級3)",2750],["回憶蠟燭",150000],["磨刀石",165],["解除封印卷軸",30000],["祝福的瞬間移動卷軸",2000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["血盟信紙",3120],["信紙",83]]],["奇岩村","溫諾","武器商人",[["武士刀",22000],["長劍",3300],["雙手劍",19800],["戰斧",770],["箭",1,10],["巴迪須",44],["柴刀",198],["貝卡合金",17600],["法丘",8800],["闊矛",385],["吉薩",220],["戟",2200],["槍",66],["露西錘",11000],["流星錘",4180],["帕提森",550],["銀箭",20,100],["米索莉箭",150,100],["三叉戟",24],["巨斧",14300],["侵略者之劍",2750],["橡木魔法杖",330],["美基魔法杖",2750],["巫術魔法杖",9900],["力量魔法杖",71500],["大馬士革刀",22000],["十字弓",59400],["鎖子甲破壞者",52800],["銀長劍",14300],["銀斧",8800],["獵人之弓",11000]]],["奇岩村","范吉爾","防具商人",[["頭盔",220],["金屬盔甲",40700],["青銅盔甲",17600],["藤甲",22000],["皮甲",25300],["鏈甲",6600],["T恤",38500],["精靈斗篷",11000],["保護者斗篷",38500],["抗魔法斗篷",11000],["小盾牌",66],["大盾牌",1320],["反射之盾",22000],["騎士面甲",5500],["塔盾",7700],["綿質長袍",1100],["腕甲",38500],["治癒魔法頭盔",16500],["敏捷魔法頭盔",24200],["力量魔法頭盔",19800],["鋼鐵手套",38500],["鋼鐵頭盔",27500],["鋼鐵盾牌",55000],["鋼鐵長靴",55000],["鋼鐵金屬盔甲",66000],["抗魔法頭盔",8000],["抗魔法鏈甲",8800]]],["奇岩村","戴芮克","弓箭商",[["箭",1,11],["銀箭",5,6],["弓",55],["獵人之弓",5000]]],["奇岩村","邁爾","雜貨商",[["短統靴",330],["長靴",2200],["肉",1],["糖果",5],["燈",11],["燈籠",110],["燈油",33],["磨刀石",165],["紅色藥水",40],["橙色藥水",220],["白色藥水",660],["翡翠藥水",77],["自我加速藥水",220],["勇敢藥水",880],["惡魔之血",880],["精靈餅乾",1980],["慎重藥水",660],["藍色藥水",660],["鑑定卷軸",55],["瞬間移動卷軸",77],["返回卷軸",132],["血盟返回卷軸",280],["解除詛咒的卷軸",110],["復活卷軸",1100],["變形卷軸",1430],["回憶蠟燭",150000],["解除封印卷軸",30000],["祝福的瞬間移動卷軸",2000],["對飾品施法的卷軸",60000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["血盟信紙",3120],["信紙",83]]],["奇岩村","莫瑞塔","藥水與卷軸商",[["紅色藥水",37],["橙色藥水",200],["白色藥水",600],["翡翠藥水",70],["自我加速藥水",200],["強化綠色藥水",1500],["勇敢藥水",800],["慎重藥水",600],["鑑定卷軸",50],["瞬間移動卷軸",70],["解除詛咒的卷軸",100],["復活卷軸",1000],["返回卷軸",120],["血盟返回卷軸",280],["變形卷軸",1300],["對盔甲施法的卷軸",31000],["對武器施法的卷軸",75000]]],["奇岩村","蘭道","藥水與強化卷軸商",[["紅色藥水",40],["橙色藥水",220],["白色藥水",660],["翡翠藥水",77],["自我加速藥水",220],["勇敢藥水",880],["惡魔之血",880],["精靈餅乾",1980],["慎重藥水",660],["藍色藥水",660],["對武器施法的卷軸",79500],["對盔甲施法的卷軸",39500],["對飾品施法的卷軸",60000],["解除封印卷軸",30000],["魔法寶石",300],["更名卡",10000000],["自殺藥水",1000000],["矮人的齒輪(1小時)",220000],["時空碎片：被遺棄者之地",220000],["時空碎片：暗影神殿",330000,1,"每天有限購，12/27 半夜看還能買 3 個"]]],["奇岩村","迪歐","寶石商",[["鑽石",1000],["紅寶石",1000],["藍寶石",1000],["綠寶石",1000],["品質鑽石",3000],["品質紅寶石",3000],["品質藍寶石",3000],["品質綠寶石",3000]]],["奇岩村","阿羅卡","魔法娃娃商人",[["阿羅卡的魔法娃娃袋子",220000],["召喚石",1000]]],["奇岩村","愛弗特","衣料商",[["藍色布料",220],["紅色布料",220],["白色布料",220],["解除封印卷軸",30000]]],["奇岩村","瑪格瑞特","商人",[["蛋",4],["胡蘿蔔",8],["烤薄餅",22],["解除封印卷軸",30000]]],["奇岩村","菲力浦","商人",[["皮革",4],["解除封印卷軸",30000]]],["奇岩村","幸運箱子","聖誕活動幸運箱子",[["梅莉的幸運箱子",718200,2],["梅莉的幸運箱子",1077300,3],["梅莉的幸運箱子",1795500,5],["最高級寶石煉金溶液",476000,2],["最高級寶石煉金溶液",714000,3],["最高級寶石煉金溶液",1190000,5]]],["說話之島","巴辛","武器防具商",[["斧",24],["燈",11],["釘錘",99],["肉",1],["紅色藥水",44],["自我加速藥水",275],["箭",1,10],["歐西斯弓",33],["歐西斯匕首",5],["歐西斯之矛",55],["歐西斯短劍",11],["精靈餅乾",1980],["歐西斯頭盔",165],["歐西斯鏈甲",880],["歐西斯環甲",220],["歐西斯斗篷",55],["阿克海盾牌",99],["勇敢藥水",880],["慎重藥水",660],["惡魔之血",880],["解除封印卷軸",30000]]],["說話之島","潘朵拉","雜貨商",[["亞連",18],["長劍",3630],["斧",24],["燈",12],["釘錘",108],["肉",1],["弓",60],["矛",96],["紅色藥水",44],["橙色藥水",242],["自我加速藥水",242],["鑑定卷軸",55],["瞬間移動卷軸",77],["解除詛咒的卷軸",121],["箭",1,10],["巴迪須",42],["闊劍",36],["匕首",8],["彎刀",1452],["短劍",121],["精靈餅乾",1980],["鏈甲",7260],["鱗甲",2420],["銀釘皮甲",363],["環甲",605],["小藤甲",121],["皮夾克",24],["小盾牌",72],["大盾牌",1452],["翡翠藥水",84],["返回卷軸",132],["綿質長袍",1210],["勇敢藥水",880],["慎重藥水",660],["藍色藥水",660],["變形卷軸",1430],["磨刀石",165],["糖果",6],["血盟返回卷軸",280],["惡魔之血",880],["回憶蠟燭",150000],["解除封印卷軸",30000],["祝福的瞬間移動卷軸",2000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["血盟信紙",3120],["信紙",83]]],["銀騎士村","格林","武器防具商人",[["弓",60],["戰斧",847],["戰錘",1210],["闊劍",36],["短劍",121],["小盾牌",72],["大盾牌",1452],["頭盔",242],["小藤甲",121],["銀釘皮甲",363],["環甲",605],["鱗甲",2420],["魔法書(灼熱靈氣)",2000],["魔法書(勇敢靈氣)",2000],["魔法書(援護盟友)",2000]]],["銀騎士村","梅林","雜貨商人",[["紅色藥水",44],["橙色藥水",242],["翡翠藥水",84],["自我加速藥水",242],["勇敢藥水",880],["慎重藥水",660],["藍色藥水",660],["短統靴",363],["肉",1],["糖果",5],["燈",12],["燈籠",121],["燈油",36],["磨刀石",170],["惡魔之血",880],["精靈餅乾",1980],["鑑定卷軸",60],["瞬間移動卷軸",84],["返回卷軸",145],["血盟返回卷軸",280],["解除詛咒的卷軸",121],["變形卷軸",1430],["復活卷軸",1210],["回憶蠟燭",150000],["解除封印卷軸",30000],["祝福的瞬間移動卷軸",2000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["血盟信紙",3120],["信紙",83]]],["歐瑞村莊","曼德拉","武器商",[["箭",1,10],["銀箭",5,5],["米索莉箭",150,100],["弓",55],["斧",22],["戰斧",770],["銀斧",8800],["巨斧",14300],["木棒",33],["弗萊爾",44],["戰錘",1100],["流星錘",3850],["露西錘",11000],["闊劍",33],["短劍",110],["銀劍",1800],["彎刀",1320],["侵略者之劍",2750],["長劍",3300],["銀長劍",13000],["大馬士革刀",5500],["雙手劍",19800],["武士刀",22000],["巴迪須",39],["柴刀",198],["三叉戟",27],["帕提森",550],["吉薩",220],["槍",66],["闊矛",385],["戟",2200],["法丘",8800],["貝卡合金",17600],["橡木魔法杖",330],["巫術魔法杖",9000],["美基魔法杖",2500]]],["歐瑞村莊","福朗克","武器防具商",[["武士刀",95000],["巨斧",88000],["銀斧",83000],["銀長劍",88000],["美基魔法杖",77000],["巫術魔法杖",84000],["鏈甲",63000],["抗魔法頭盔",58000],["敏捷魔法頭盔",81000],["治癒魔法頭盔",73000],["力量魔法頭盔",76000]]],["歐瑞村莊","比烏斯","雜貨商",[["藍色藥水",660],["回憶蠟燭",150000],["磨刀石",165],["解除封印卷軸",30000],["祝福的瞬間移動卷軸",2000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["血盟信紙",3120],["信紙",83]]],["燃柳村","傑克森","雜貨商",[["勇敢藥水",880],["弓",55],["鑑定卷軸",55],["紅色藥水",44],["斧",22],["匕首",7],["頭盔",220],["皮夾克",22],["箭",1,10],["燈",11],["肉",1],["糖果",5],["磨刀石",165],["自我加速藥水",242],["惡魔之血",880],["精靈餅乾",1980],["慎重藥水",660],["藍色藥水",660],["回憶蠟燭",150000],["解除封印卷軸",30000],["祝福的瞬間移動卷軸",2000],["翡翠藥水",77],["瞬間移動卷軸",110],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["血盟信紙",3120],["信紙",83]]],["象牙塔1樓","帕羅","雜貨商",[["漂浮之眼肉",550],["紅色藥水",40],["橙色藥水",220],["黑色藥水",1100],["自我加速藥水",220],["鑑定卷軸",55],["瞬間移動卷軸",77],["解除詛咒的卷軸",110],["復活卷軸",1100],["翡翠藥水",77],["白色藥水",650],["返回卷軸",132],["橡木魔法杖",330],["美基魔法杖",2750],["巫術魔法杖",9900],["綿質長袍",1100],["慎重藥水",650],["藍色藥水",660],["變形卷軸",1430],["空的魔法卷軸(等級1)",550],["空的魔法卷軸(等級2)",1100],["空的魔法卷軸(等級3)",2750],["回憶蠟燭",150000],["磨刀石",165],["解除封印卷軸",30000],["祝福的瞬間移動卷軸",2000],["巧克力蛋糕",10000,1,"每個帳號每週限購 70 個"],["血盟信紙",3120],["信紙",83]]],["象牙塔2樓","克里斯特","魔法書商",[["魔法書(通暢氣脈術)",3300],["魔法書(冥想術)",3300],["魔法書(高級治癒術)",8250],["魔法書(聖潔之光)",8250],["魔法書(體魄強健術)",16500],["魔法書(加速術)",16500],["魔法書(體力回復術)",29700]]],["象牙塔2樓","巴耶斯","魔法書商",[["魔法書(燃燒的火球)",3300],["魔法書(吸血鬼之吻)",3300],["魔法書(岩牢)",3300],["魔法書(極道落雷)",8250],["魔法書(冰錐)",8250],["魔法書(祝福魔法武器)",16500]]]];
  const SHOPCAT = {"箭":"武器","銀箭":"武器","米索莉箭":"武器","弓":"武器","斧":"武器","亞連":"武器","巴迪須":"武器","矛":"武器","釘錘":"武器","彎刀":"武器","戰斧":"武器","戰錘":"武器","流星錘":"武器","露西錘":"武器","巨斧":"武器","闊劍":"武器","短劍":"武器","長劍":"武器","侵略者之劍":"武器","大馬士革刀":"武器","武士刀":"武器","橡木魔法杖":"武器","美基魔法杖":"武器","小盾牌":"防具","大盾牌":"防具","塔盾":"防具","騎士面甲":"防具","小藤甲":"防具","銀釘皮甲":"防具","綿質長袍":"防具","環甲":"防具","鱗甲":"防具","鏈甲":"防具","青銅盔甲":"防具","金屬盔甲":"防具","藤甲":"防具","肉":"藥水食物","信紙":"卷軸","磨刀石":"材料寶石","紅色藥水":"藥水食物","橙色藥水":"藥水食物","白色藥水":"藥水食物","翡翠藥水":"藥水食物","自我加速藥水":"藥水食物","強化綠色藥水":"藥水食物","勇敢藥水":"藥水食物","慎重藥水":"藥水食物","鑑定卷軸":"卷軸","瞬間移動卷軸":"卷軸","返回卷軸":"卷軸","血盟返回卷軸":"卷軸","解除詛咒的卷軸":"卷軸","復活卷軸":"卷軸","變形卷軸":"卷軸","祝福的瞬間移動卷軸":"卷軸","巧克力蛋糕":"藥水食物","解除封印卷軸":"卷軸","血盟信紙":"卷軸","精靈水晶(魔法防禦)":"魔法書","精靈水晶(心靈轉換)":"魔法書","精靈水晶(世界樹的呼喚)":"魔法書","精靈水晶(淨化精神)":"魔法書","精靈水晶(屬性防禦)":"魔法書","精靈玉":"材料寶石","精靈水晶(單屬性防禦)":"魔法書","精靈水晶(召喚強力屬性精靈)":"魔法書","精靈水晶(火焰武器)":"魔法書","精靈水晶(風之神射)":"魔法書","精靈水晶(大地防護)":"魔法書","柴刀":"武器","頭盔":"防具","皮甲":"防具","抗魔法鏈甲":"防具","短統靴":"防具","燈籠":"其他","燈":"其他","糖果":"藥水食物","燈油":"材料寶石","惡魔之血":"材料寶石","精靈餅乾":"藥水食物","藍色藥水":"藥水食物","回憶蠟燭":"其他","長靴":"防具","對飾品施法的卷軸":"卷軸","伊娃的祝福":"藥水食物","漂浮之眼肉":"藥水食物","黑色藥水":"藥水食物","巫術魔法杖":"武器","空的魔法卷軸(等級1)":"魔法書","空的魔法卷軸(等級2)":"魔法書","空的魔法卷軸(等級3)":"魔法書","雙手劍":"武器","貝卡合金":"材料寶石","法丘":"武器","闊矛":"武器","吉薩":"武器","戟":"武器","槍":"武器","帕提森":"武器","三叉戟":"武器","力量魔法杖":"武器","十字弓":"武器","鎖子甲破壞者":"武器","銀長劍":"武器","銀斧":"武器","獵人之弓":"武器","T恤":"防具","精靈斗篷":"防具","保護者斗篷":"防具","抗魔法斗篷":"防具","反射之盾":"防具","腕甲":"防具","治癒魔法頭盔":"防具","敏捷魔法頭盔":"防具","力量魔法頭盔":"防具","鋼鐵手套":"防具","鋼鐵頭盔":"防具","鋼鐵盾牌":"防具","鋼鐵長靴":"防具","鋼鐵金屬盔甲":"防具","抗魔法頭盔":"防具","對盔甲施法的卷軸":"卷軸","對武器施法的卷軸":"卷軸","魔法寶石":"材料寶石","更名卡":"其他","自殺藥水":"藥水食物","矮人的齒輪(1小時)":"其他","時空碎片：被遺棄者之地":"其他","時空碎片：暗影神殿":"其他","鑽石":"材料寶石","紅寶石":"材料寶石","藍寶石":"材料寶石","綠寶石":"材料寶石","品質鑽石":"材料寶石","品質紅寶石":"材料寶石","品質藍寶石":"材料寶石","品質綠寶石":"材料寶石","阿羅卡的魔法娃娃袋子":"其他","召喚石":"材料寶石","藍色布料":"材料寶石","紅色布料":"材料寶石","白色布料":"材料寶石","蛋":"藥水食物","胡蘿蔔":"藥水食物","烤薄餅":"藥水食物","皮革":"材料寶石","梅莉的幸運箱子":"其他","最高級寶石煉金溶液":"其他","歐西斯弓":"武器","歐西斯匕首":"武器","歐西斯之矛":"武器","歐西斯短劍":"武器","歐西斯頭盔":"防具","歐西斯鏈甲":"防具","歐西斯環甲":"防具","歐西斯斗篷":"防具","阿克海盾牌":"防具","匕首":"武器","皮夾克":"防具","魔法書(灼熱靈氣)":"魔法書","魔法書(勇敢靈氣)":"魔法書","魔法書(援護盟友)":"魔法書","木棒":"武器","弗萊爾":"武器","銀劍":"武器","魔法書(通暢氣脈術)":"魔法書","魔法書(冥想術)":"魔法書","魔法書(高級治癒術)":"魔法書","魔法書(聖潔之光)":"魔法書","魔法書(體魄強健術)":"魔法書","魔法書(加速術)":"魔法書","魔法書(體力回復術)":"魔法書","魔法書(燃燒的火球)":"魔法書","魔法書(吸血鬼之吻)":"魔法書","魔法書(岩牢)":"魔法書","魔法書(極道落雷)":"魔法書","魔法書(冰錐)":"魔法書","魔法書(祝福魔法武器)":"魔法書"};
  const NPCSVC = [["奇岩村","皮賽爾","網咖商人","羽毛、精髓、沙漏都綁帳號不能交易，帳號最多存 6,000 個。用「畢克斯的沙漏」後，沙漏時間內不管線上、離線或登出都會累積：每 6 分鐘 1 根羽毛（每天最多 108 根）、每 10 分鐘 1 個精髓（每天最多 144 個）。\n【羽毛換，每樣每天限 1 件】守護戒指 210、守護項鍊 270、守護皮帶 320、守護耳環 380、抗魔戒指 320、抗魔項鍊 350、抗魔皮帶 320、抗魔耳環 380、多羅皮帶 160、精神腰帶 160\n【精髓換】矮人的齒輪(1小時) 15（每帳號每天 3 個）、特里亞的回憶 500、說話之島的回憶 300、遺忘之島的回憶 300（各限每帳號 1 個）、體力戒指 480、體力皮帶 550\n【天幣買】畢克斯的沙漏箱 1,300,000，要開通包月才能買"],["奇岩村","外觀商人","外觀珠子","午夜兔、鋼鐵阿頓（拿劍、匕首、魔杖才顯示）、警衛隊長(弓)、警衛隊長(槍)，每顆 1,490,000 天幣，用了維持 7 天。\n只有開通包月的人能買，每個帳號每週限購 1 顆，週一 00:00 重算。只改變樣子，能力不變。"],["奇岩村","推廣商人","推廣幣商店","只收推廣幣：神聖獨角獸之角 20、月光之氣息 20、光明的鱗片 3、鋼鐵原石 2、畢克斯的沙漏箱 10、四種外觀珠子各 40\n推廣幣由推廣活動拿到，綁帳號，不能交易、不能放盟倉。買到的東西照原本規則，可交易的一樣能交易。"],["奇岩村","愛麗莎","萬能藥選擇箱製作","一次要交：純白的萬能藥 35 個，高品質紅、藍、綠寶石、鑽石各 10 顆。\n成功機率 10%，失敗退還純白的萬能藥 30 個（寶石不退）。"],["奇岩村","梅莉","聖誕活動商人（到 1/2）","【只要 100,000 天幣】冰涼之對武器施法的卷軸、冰涼雙手劍、冰涼魔杖、冰涼劍、冰涼弓\n【軟軟的聖誕餅乾 7 個＋10,000 天幣】四種蛋糕，效果都是 15 分鐘：\n草莓蛋糕(龍之護鎧)：傷害減免 +5\n番茄蛋糕(靈魂昇華)：最大體力、魔力各多 2 成\n鮮奶油蛋糕(戰鬥強化)：近、遠距離攻擊和命中 +3，魔攻 +3\n起士蛋糕(鋼鐵防護)：防禦 -10\n【最高級寶石箱子】最高級寶石煉金溶液 1 個＋高品質紅、藍或綠寶石 1 顆（三選一）"],["奇岩村","聖誕老人的孫子","去帕塔拉希（到 1/2 23:59）","費用 4,900 天幣，30 級以上，每天可待 180 分鐘，可以離線掛機（也會扣時間）。"],["奇岩村","神使","網咖地監引導人","要有畢克斯的沙漏效果才能進：說話之島地監 1、2 樓，古魯丁地監 1 到 7 樓，沙漠地監 1 到 4 樓。沙漏時間到就送回奇岩。"],["奇岩村","里歐艾爾","恢復神女","付天幣可以拿回最近 3 次死亡失去的部分經驗，等級越高越貴，每次死亡只能恢復一次。"],["奇岩村","奈里爾","贖罪神女","有殺人紀錄（PK 值）才用得到，朗讀一次 1,000,000 天幣。"],["威頓村","卡立普","寶石研究","拿四種寶石換袋子，內容看「製作」頁的寶石研究袋。"],["說話之島","吉倫","教一般魔法","教一到五階一般魔法，十一姑（39 級妖精）還沒學的，一個 900 到 3,600 天幣。能不能學看職業和等級。"],["妖精森林","艾利溫","精靈屬性選擇","第一次選免費，之後改屬性要 500,000 天幣。已經學會的技能會保留，但只能用目前屬性的精靈魔法。"],["燃柳村","萊拉","收妖魔圖騰","簽契約後收圖騰換天幣：阿吐巴 200、那魯加 100、羅孚 50、都達瑪拉 50、甘地 30，有多少收多少。"],["妖精森林","迷幻森林之母（世界樹）","妖精 30、45 級任務","30 級「達克馬勒的威脅」：給精靈T恤、精靈水晶(召喚屬性精靈)。\n45 級「精靈的訓練」：給保護者手套、精靈水晶(召喚強力屬性精靈)。"],["說話之島","詹姆","法師 15、45 級任務","15 級「詹姆的請求」：給魔法能量之書。\n45 級「魔力恢復研究」：給瑪那斗篷。\n45 級「瑪那魔法杖」：給瑪那魔杖，思克巴女皇在龍之谷地監 5、6 樓。"],["銀騎士村","瑞奇","騎士 15 級任務","給紅騎士頭巾，只有騎士能接。"],["象牙塔3樓","迪泰特","解封古老裝備","一件被遺忘的裝備＋1 張古代的卷軸，換成同名的古老裝備，不用天幣。\n能解封：劍、巨劍、弩槍、金屬盔甲、皮盔甲、長袍。穿著、強化過、壞掉或封印保護的不會被拿去用。"],["象牙塔3樓","塔拉斯","騎士 50 級、法師 30 級任務","騎士 50 級「失蹤的調查員」：找威頓村馬沙接，收三塊破損的調查簿碎片，給勇氣長靴。\n法師 30 級「不死族的叛徒」：找說話之島吉倫接。"],["象牙塔3樓","白魔法師皮爾塔","王族 50 級任務","「王族的信念」：找威頓村馬沙接，打象牙塔 4 樓的靈魂的獵食者。給魔法書(勇敢靈氣)、神意長靴，血盟人數上限變 1.2 倍。"],["全部村莊","旅館","租房間","一次 2,000 天幣，住到自己離開為止。沒在戰鬥時每次自然恢復多 15 HP、10 MP。古魯丁村、海音、奇岩村、說話之島、銀騎士村、歐瑞村莊都有。"]];
  const PASS = {"rows":[[20,"阿羅卡的魔法娃娃袋子",1],[30,"阿羅卡的魔法娃娃袋子",5],[40,"二階娃娃箱",1],[45,"二階娃娃箱",2],[50,"二階娃娃箱",3],[55,"三階娃娃箱",1],[60,"三階娃娃箱",2]],"npc":{"紅色藥水":37,"藍色藥水":660,"精靈餅乾":1350,"阿羅卡的魔法娃娃袋子":135000,"二階娃娃箱":720000},"perk":[["打怪天幣不會被砍到 1/10","12/28 00:00 起，沒包月的帳號打怪天幣只剩 1/10，經驗不變。包月的完全不變（皮皮 12/26 公告）。","o"],["可以交易、用交易所","12/28 起沒包月就不能交易，38 級以上也一樣。交易所、丟地上、盟倉都算（皮皮 12/26 公告）。要賣要轉的東西得在這之前處理。","o"],["包月滿 3 次，送黑暗死亡騎士外觀","同一個帳號累計 3 次送一顆，永久使用，同帳號角色共用。皮皮說最慢週一中午開放，弓的造型是自製的，建議先看別人變再決定。","o"],["離線掛機 16 小時","沒包月只有 3 小時。電腦一直開著掛的話用不到。","o"],["每一級都有獎勵可領","1 到 60 級，已經過的等級開通後可以一次補領。內容看下面。","g"],["續約再領一次","提前續約是直接加 30 天，等級獎勵和魔關羽都能再領一次。","o"],["送一階魔關羽娃娃 1 隻","開通時給。交易群行情約 350萬～450萬。","p"],["15 級就能用帳號倉庫、血盟功能","沒包月，血盟和盟倉要 38 級。","p"]],"buy":[["畢克斯的沙漏箱，1,300,000 天幣","奇岩村皮賽爾賣，寫明「需開通 ATS 通行證才能購買」。\n沙漏用了可以進網咖地監，還會累積羽毛和精髓，去換守護、抗魔飾品、體力戒指、體力皮帶。\n推廣商人也能用 10 個推廣幣換，那邊沒有寫要包月。","g"],["外觀珠子，1,490,000 天幣","奇岩村外觀商人賣，只有開通包月的人能買，每個帳號每週限購 1 顆。\n有午夜兔、鋼鐵阿頓、警衛隊長(弓)、警衛隊長(槍)，用了維持 7 天，只改變樣子、不加能力。\n推廣商人也能用 40 個推廣幣換，那邊沒有寫要包月。","g"]],"note":"12/26 在遊戲的通行證頁面和 NPC 對話讀到的，綠字是遊戲寫的，藍字是官方說的，黃字是群組玩家說的、沒有官方文字可以對。除了這兩樣，沒有看到其他包月才能買的東西。同一帳號的不同角色能不能各領一次獎勵，玩家說法不一樣，開通前先問客服。群友說買 4 送 1，5 個帳號是 1,400 元。"};
  const mapsAll = () => Object.keys(ZONE_AC).filter(n => ZONE_LV[n] != null).sort((a, b) => Math.abs(ZONE_AC[a]) - Math.abs(ZONE_AC[b]) || ZONE_LV[a] - ZONE_LV[b] || a.localeCompare(b, 'zh-Hant'));   // 建議防禦小→大，同防禦再看怪物等級
  const MAPS = mapsAll(), tpArea = n => tpWalk(n) ? '傳送不到的' : TPM[n] ? TPM[n][3] : '其他';
  const ICP = { bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>', home: '<path d="M3 11 12 4l9 7v9H3z"/><path d="M9.5 20v-6h5v6"/>', items: '<path d="M4 8 12 4l8 4v8l-8 4-8-4z"/><path d="m4 8 8 4 8-4M12 12v8"/>', craft: '<path d="m14 7 3-3 3 3-3 3z"/><path d="M15.5 8.5 5 19M4 6l4-2 4 4-2 4z"/>', earn: '<path d="M4 20V4M4 20h16"/><path d="m7 15 4-5 3 3 5-7"/>', more: '<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>', tp: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>', bag: '<path d="M5 9h14l-1 11H6z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>', screen: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6M12 17v4"/>', wh: '<path d="M3 9 12 4l9 5v11H3z"/><path d="M7 20v-7h10v7M7 16.500h10"/>', town: '<path d="M4 20V10l5-4 5 4v10z"/><path d="M14 12h6v8h-6M8 20v-4h2v4"/>', reload: '<path d="M20 12a8 8 0 1 1-2.400-5.700"/><path d="M20 3v4.500h-4.500"/>', find: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>', stat: '<path d="M4 6h16M4 12h16M4 18h10"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.600 2.200c-.8.400-1.100.9-1.100 1.800"/><path d="M12 16.800v.2"/>' };
  const IC = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICP[String(n).replace(/^i_/, '')] || ''}</svg>`;
  // 手機中控專用：分辨「連不到電腦」和「某一組真的停了」。回傳 null＝正常
  const isPhone = typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version === 'phone';
  const LIVE_MS = isPhone ? 100000 : 45000, LIVE_OV = isPhone ? 100000 : 60000;   // 手機資料要經過中轉站，大資料上傳時實測會晚到 47 秒，門檻放寬才不會誤報
  let lkFrom = Date.now(), lkNet = null, lkAt = 0;
  if (isPhone) document.addEventListener('visibilitychange', () => { if (!document.hidden) lkFrom = Date.now(); });
  let lkTick = Date.now();
  function linkState() { if (!isPhone) return null; const now = Date.now(); if (now - lkTick > 20000 || PAUSE) lkFrom = now; lkTick = now; if (PAUSE) return null; let t = +GM_getValue('pcT', 0) || 0; for (let i = 1; i <= SLOTS; i++) t = Math.max(t, (GM_getValue('st' + i, null) || {}).t || 0);
    if (now - t < 75000) { lkNet = null; return null; }
    if (now - lkFrom < 90000) return { k: 'wait', t, s: '讀取中', d: '手機沒開的時候電腦不會傳資料，現在正在重新拿，通常 10 到 30 秒。' };   // 舊資料的時間不能當成斷線時間：要手機開著等滿 90 秒都沒收到，才算連不到
    if (now - lkAt > 10000) { lkAt = now; const key = (location.hash.match(/[a-f0-9]{32}/) || [])[0] || localStorage.getItem('pipiKey') || ''; fetch(RELAY + '/ph/' + key + '?since=' + (now + 1e9), { cache: 'no-store' }).then(r => { lkNet = r.ok; }).catch(() => { lkNet = false; }); }
    const m = Math.max(1, Math.round((now - t) / 60000)), dt = m < 60 ? m + ' 分鐘' : Math.floor(m / 60) + ' 小時 ' + m % 60 + ' 分';
    return lkNet === false ? { k: 'me', t, m, s: '手機沒連上', d: `手機連不到中控主機，請看一下手機網路。畫面停在 ${dt}前。` }
      : { k: 'pc', t, m, s: '連不到電腦', d: `已經 ${dt}沒收到電腦的消息，可能是電腦斷網、關機或睡著。只是斷網的話，角色通常還在掛機，恢復後會自動補上紀錄。` }; }
  function showConsole() {
    let box = document.getElementById('pipiCon'); if (box) { box.remove(); return; }
    box = document.createElement('div'); box.id = 'pipiCon';
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483645;background:#0b0f14;color:#f0e4cf;font:13px/1.5 "Microsoft JhengHei",sans-serif;overflow:auto;padding:calc(10px + env(safe-area-inset-top,0px)) max(10px,env(safe-area-inset-right,0px)) calc(10px + env(safe-area-inset-bottom,0px)) max(10px,env(safe-area-inset-left,0px))';
    { const cs = document.getElementById('pipiConCss') || document.createElement('style'); cs.id = 'pipiConCss'; cs.textContent = '\n#pipiCon .sg-bar{overflow-x:auto!important;scrollbar-width:none;position:relative}#pipiCon .sg-bar::-webkit-scrollbar{display:none}#pipiCon .sg-bar button{flex:1 0 auto!important;padding-left:12px!important;padding-right:12px!important;white-space:nowrap}\n#pipiCon{--bg:#090507;--sf:#0c0709;--sf2:#241318;--bd:#3a2028;--tx:#f0e4cf;--mu:#b39d7e;--ac:#f2b04a;--cy:#3ff0dc;--mg:#ff5f48;--ok:#9be65c;--bad:#ff5f48;--info:#3ff0dc;--cut:9px;background-color:var(--bg)!important;background-image:linear-gradient(rgba(63,240,220,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(63,240,220,.04) 1px,transparent 1px),radial-gradient(900px 420px at 85% -10%,rgba(255,61,139,.13),transparent 70%),radial-gradient(800px 420px at 0% 0%,rgba(63,240,220,.10),transparent 70%)!important;background-size:26px 26px,26px 26px,auto,auto!important;background-attachment:local!important;color:var(--tx)!important;font:14px/1.55 "Rajdhani","Share Tech Mono",ui-monospace,"SF Mono",Menlo,Consolas,"PingFang TC","Microsoft JhengHei",monospace!important;padding:0!important;-webkit-text-size-adjust:100%}\n#pipiCon *{box-sizing:border-box}\n#pipiCon:before{content:"";position:fixed;inset:0;pointer-events:none;z-index:9;background:repeating-linear-gradient(0deg,rgba(0,0,0,.13) 0 1px,transparent 1px 3px)}\n#pipiCon .pc-bar{position:sticky;top:0;z-index:5;background:rgba(11,9,8,.93);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-bottom:1px solid var(--cy);box-shadow:0 0 18px rgba(63,240,220,.25),0 1px 0 rgba(255,61,139,.6);padding:calc(10px + env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) 0 max(12px,env(safe-area-inset-left,0px))}\n#pipiCon .pc-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}\n#pipiCon .pc-title{font-size:19px;font-weight:800;letter-spacing:3px;color:#fff;text-shadow:2px 0 var(--mg),-2px 0 var(--cy),0 0 14px rgba(63,240,220,.6)}\n#pipiCon .pc-title i{font-style:normal;color:var(--ac);text-shadow:0 0 12px rgba(242,176,74,.7)}\n#pipiCon .pc-title:after{content:" //";color:var(--mg);text-shadow:none;letter-spacing:0}\n#pipiCon .pc-sp{flex:1}\n#pipiCon .pc-mu{color:var(--mu);font-size:12px}\n#pipiCon .pc-h{display:inline-block;color:var(--ac);font-size:15px;font-weight:800;letter-spacing:1px;text-shadow:0 0 10px rgba(242,176,74,.35)}\n#pipiCon .pc-main{padding:14px max(12px,env(safe-area-inset-right,0px)) calc(28px + env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));max-width:1500px;margin:0 auto}\n#pipiCon .pb,#pcBag .pb,#pcPh .pb{appearance:none;-webkit-appearance:none;min-height:38px;padding:0 14px;border-radius:0;border:1px solid var(--cy);background:linear-gradient(135deg,rgba(63,240,220,.16),rgba(63,240,220,.04));color:var(--cy);font:inherit;font-weight:700;letter-spacing:.5px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;transition:filter .12s,transform .05s;clip-path:polygon(0 0,calc(100% - var(--cut)) 0,100% var(--cut),100% 100%,var(--cut) 100%,0 calc(100% - var(--cut)));text-shadow:0 0 8px rgba(63,240,220,.45)}\n#pipiCon .pb:hover,#pcBag .pb:hover,#pcPh .pb:hover{filter:brightness(1.35)}#pipiCon .pb:active,#pcBag .pb:active,#pcPh .pb:active{transform:scale(.97)}\n#pipiCon .pb.pri,#pcBag .pb.pri,#pcPh .pb.pri{background:var(--ac);border-color:var(--ac);color:#0a0a00;text-shadow:none;font-weight:800}\n#pipiCon .pb.dan,#pcBag .pb.dan,#pcPh .pb.dan{background:linear-gradient(135deg,rgba(255,61,139,.26),rgba(255,61,139,.06));border-color:var(--mg);color:#ff9a85;text-shadow:0 0 8px rgba(255,61,139,.5)}\n#pipiCon .pb.sm,#pcBag .pb.sm,#pcPh .pb.sm{min-height:30px;padding:0 10px;font-size:13px;font-weight:600;--cut:6px}\n#pipiCon .pc-sel,#pipiCon .pc-in,#pcBag .pc-in,#pcPh .pc-in{min-height:38px;padding:0 10px;border-radius:0;border:1px solid var(--bd);border-left:3px solid var(--cy);background:#170d10;color:var(--tx);font:inherit;min-width:0}\n#pipiCon .pc-sel:focus,#pipiCon .pc-in:focus{outline:0;border-color:var(--cy);box-shadow:0 0 10px rgba(63,240,220,.4)}\n#pipiCon .pc-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:2px;margin-top:10px}\n#pipiCon .pc-tabs::-webkit-scrollbar{display:none}\n#pipiCon .pc-tab{appearance:none;-webkit-appearance:none;background:none;border:0;border-bottom:3px solid transparent;color:var(--mu);font:inherit;font-weight:700;letter-spacing:0;padding:9px 2px;text-align:center;cursor:pointer;white-space:nowrap}\n#pipiCon .pc-tab.on{color:var(--cy);border-bottom-color:var(--cy);background:linear-gradient(0deg,rgba(63,240,220,.16),transparent);text-shadow:0 0 10px rgba(63,240,220,.7)}\n#pipiCon .pc-card,#pipiCon .pc-sec,#pipiCon #pcSum{position:relative;background:linear-gradient(160deg,rgba(16,26,46,.92),rgba(9,13,24,.96))!important;border:1px solid var(--bd)!important;border-radius:0!important;padding:14px!important}\n#pipiCon .pc-card:before,#pipiCon .pc-sec:before,#pipiCon #pcSum:before{content:"";position:absolute;left:-1px;top:-1px;width:22px;height:22px;border-left:2px solid var(--cy);border-top:2px solid var(--cy);pointer-events:none;filter:drop-shadow(0 0 4px var(--cy))}\n#pipiCon .pc-card:after,#pipiCon .pc-sec:after,#pipiCon #pcSum:after{content:"";position:absolute;right:-1px;bottom:-1px;width:22px;height:22px;border-right:2px solid var(--mg);border-bottom:2px solid var(--mg);pointer-events:none;filter:drop-shadow(0 0 4px var(--mg))}\n#pipiCon .pc-sec{margin-top:0!important;margin-bottom:14px}\n#pipiCon #pcSum{margin-bottom:14px!important}\n#pipiCon #pcGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:14px}#pipiCon .pc-card{min-width:0}#pipiCon .pc-go .pc-sel{width:0}\n#pipiCon .pc-card[style*="border-color"]{border-color:var(--mg)!important;box-shadow:0 0 16px rgba(255,61,139,.35)}\n#pipiCon .pc-card [data-top]{cursor:pointer}\n#pipiCon .pc-card.mini>*:not([data-top]):not([data-now]):not(.pc-go):not(.pc-act):not([data-home]):not(.pc-mode){display:none!important}#pipiCon .pc-card.mini:after{content:"▸ 已收起（動態、排程、建議都藏起來）・點名字展開";position:static;display:block;width:auto;height:auto;border:0;filter:none;margin-top:8px;padding:6px 8px;background:rgba(63,240,220,.06);color:#3ff0dc;font-size:12px;text-align:center}#pipiCon .pc-card [data-top] .pc-nm:after{content:" ▾";color:#b39d7e;font-size:12px}#pipiCon .pc-card.mini [data-top] .pc-nm:after{content:" ▸"}\n#pipiCon .pc-hd{display:flex;align-items:center;gap:8px}\n#pipiCon .pc-no{width:28px;height:28px;background:var(--cy);color:#001318;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;flex:none;clip-path:polygon(0 0,100% 0,100% 70%,70% 100%,0 100%)}\n#pipiCon .pc-nm{font-size:16px;font-weight:800;letter-spacing:1px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}\n#pipiCon .pc-pill{margin-left:auto;padding:2px 10px;border:1px solid var(--mg);font-size:12px;font-weight:700;white-space:nowrap;background:rgba(255,61,139,.12);color:#ff9a85;text-shadow:0 0 8px rgba(255,61,139,.6)}\n#pipiCon .pc-pill.ok{border-color:var(--ok);background:rgba(5,255,161,.10);color:var(--ok);text-shadow:0 0 8px rgba(5,255,161,.6)}\n#pipiCon .pc-meta{color:var(--mu);font-size:13px;margin:5px 0 8px}\n#pipiCon .pc-g{position:relative;height:20px;background:#170d10;border:1px solid var(--bd);overflow:hidden;margin:5px 0;transform:skewX(-12deg)}\n#pipiCon .pc-g>div{height:100%;background-blend-mode:multiply;box-shadow:0 0 10px currentColor}\n#pipiCon .pc-g:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 9px,rgba(11,9,8,.75) 9px 11px);pointer-events:none}\n#pipiCon .pc-g>span{position:absolute;inset:0;z-index:1;text-align:center;font-size:12px;line-height:18px;font-weight:700;text-shadow:0 1px 3px #000,0 0 4px #000;transform:skewX(12deg)}\n#pipiCon .pc-st{display:grid;grid-template-columns:1.5fr 1.15fr repeat(3,1fr);gap:6px;margin-top:9px}\n#pipiCon .pc-st>div{background:#170d10;border:1px solid var(--bd);border-bottom:2px solid var(--cy);padding:5px 4px;text-align:center;font-weight:700;font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}\n#pipiCon .pc-st small{display:block;color:var(--cy);font-weight:600;font-size:11px;letter-spacing:1px;opacity:.8}\n#pipiCon .pc-warn{margin-top:6px;color:#ff9a85;font-weight:700;font-size:13px}\n#pipiCon [data-extra]{font-size:12px!important;color:var(--mu)!important;margin-top:8px!important;line-height:1.6}\n#pipiCon [data-now]{margin-top:9px!important;padding:8px 10px!important;background:rgba(242,176,74,.07)!important;border-radius:0!important;font-weight:700!important;font-size:13px;border-left:3px solid var(--ac);color:#fff7a8}\n#pipiCon .pc-go{display:flex;gap:6px;margin-top:10px}\n#pipiCon .pc-go .pc-sel{flex:1}\n#pipiCon .pc-act{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-top:8px}\n#pipiCon .pc-act .pb{padding:0 2px;font-size:12px;font-weight:700;flex-direction:column;min-height:52px;gap:1px;white-space:normal;line-height:1.15;text-align:center;--cut:6px}\n#pipiCon .pc-act .pb b{font-size:17px;font-weight:400;line-height:1.1}\n#pipiCon details.pc-more{margin-top:9px;border-top:1px dashed var(--bd);padding-top:6px}\n#pipiCon details.pc-more>summary{cursor:pointer;color:var(--cy);font-size:13px;padding:4px 0;list-style:none;opacity:.85}\n#pipiCon details.pc-more>summary::-webkit-details-marker{display:none}\n#pipiCon details.pc-more>summary:before{content:"▸ "}#pipiCon details.pc-more[open]>summary:before{content:"▾ "}\n#pipiCon .pc-mrow{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:13px;color:var(--mu);margin-top:6px}\n#pipiCon [data-home],#pipiCon [data-cmd],#pipiCon [data-ab-st]{font-size:12px!important;margin-top:6px}\n#pipiCon [data-feed]{margin-top:6px!important;font-size:12px!important;max-height:170px!important;overflow:auto;line-height:1.7}\n#pipiCon table{font-size:13px}\n#pipiCon .pc-tb{width:100%;border-collapse:collapse;margin-top:6px}#pipiCon .pc-tb td{padding:4px 8px;border-bottom:1px solid #132238;vertical-align:top}#pipiCon .pc-tb tr:first-child td{color:var(--cy);font-size:12px;letter-spacing:1px;border-bottom-color:var(--cy)}#pipiCon .pc-tb td.r{text-align:right;white-space:nowrap}\n#pipiCon .pc-svg{width:100%;height:auto;display:block;background:#170d10;border:1px solid var(--bd);margin-top:4px}#pipiCon .pc-svg .ax{fill:#b39d7e;font-size:10px}#pipiCon .pc-svg .gl{stroke:#3a2028;stroke-width:1}\n#pipiCon .pc-chip{display:inline-flex;align-items:center;gap:6px;background:#170d10;border:1px solid var(--bd);border-left:3px solid var(--cy);padding:4px 6px 4px 10px;margin:3px 6px 3px 0;font-weight:700}\n#pipiCon input[type=checkbox],#pcBag input[type=checkbox]{accent-color:#3ff0dc;width:18px;height:18px}\n#pipiCon ::-webkit-scrollbar{width:8px;height:8px}#pipiCon ::-webkit-scrollbar-thumb{background:var(--bd)}\n#pcRui,#pcBag,#pcPh,#pcCfg{--bg:#090507;--sf:#0c0709;--sf2:#241318;--bd:#3a2028;--tx:#f0e4cf;--mu:#b39d7e;--ac:#f2b04a;--cy:#3ff0dc;--mg:#ff5f48;--ok:#9be65c;--bad:#ff5f48;--cut:9px;font:14px/1.55 "Rajdhani","Share Tech Mono",ui-monospace,"SF Mono",Menlo,Consolas,"PingFang TC","Microsoft JhengHei",monospace;color:var(--tx);background:rgba(2,3,8,.8)!important;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}\n#pcRui *,#pcBag *,#pcPh *{box-sizing:border-box}\n#pcRui>div,#pcBag>div,#pcPh>div,#pcCfg>div{background:linear-gradient(160deg,#241318,#0c0709)!important;border:1px solid var(--cy)!important;border-radius:0!important;box-shadow:0 0 28px rgba(63,240,220,.28),6px 6px 0 rgba(255,61,139,.35)}\n#pcRui .ru-wrap{padding:0!important;display:flex;flex-direction:column;max-height:calc(100dvh - 24px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));overflow:hidden}\n#pcRui .ru-head{padding:12px 14px;border-bottom:1px solid var(--cy);background:rgba(63,240,220,.06)}\n#pcRui .ru-ttl{font-size:16px;font-weight:800;letter-spacing:1px;color:#fff;text-shadow:0 0 10px rgba(63,240,220,.6)}\n#pcRui .ru-tools{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center}\n#pcRui .ru-body{padding:12px 14px;overflow:auto;flex:1;line-height:1.5;-webkit-overflow-scrolling:touch}\n#pcRui .ru-foot{padding:10px 14px;border-top:1px solid var(--bd);display:flex;gap:8px;flex-wrap:wrap;background:var(--sf)}\n#pcRui .ru-foot:empty{display:none}\n#pcRui .ru-foot .ru-b{flex:1;min-height:44px;justify-content:center;margin:0}\n#pcRui .ru-b,#pcRui .ru-tb{appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;gap:5px;min-height:40px;padding:0 13px;margin:3px 6px 3px 0;border-radius:0;border:1px solid var(--bd);border-left:3px solid var(--cy);background:#241318;color:var(--tx);font:inherit;font-weight:700;cursor:pointer;vertical-align:middle;text-align:left;transition:filter .12s,transform .05s}\n#pcRui .ru-b:active,#pcRui .ru-tb:active{transform:scale(.97)}#pcRui .ru-b:hover{filter:brightness(1.3)}\n#pcRui .ru-b.on{border-color:var(--ac);border-left-color:var(--ac);background:rgba(242,176,74,.14);color:#fff36b;box-shadow:0 0 10px rgba(242,176,74,.35)}\n#pcRui .ru-b.pri{background:var(--ac);border-color:var(--ac);color:#0a0a00;font-weight:800}\n#pcRui .ru-b.gho{background:transparent;color:var(--mu);font-weight:500;border-left-color:var(--bd)}\n#pcRui .ru-b:disabled{opacity:.4;cursor:default}\n#pcRui .ru-tb{margin:0;min-height:34px;font-size:13px;font-weight:600}#pcRui .ru-tb.dan{background:rgba(255,61,139,.14);border-color:var(--mg);color:#ff9a85}\n#pcRui .ru-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;margin:6px 0}#pcRui .ru-grid.g2{grid-template-columns:repeat(2,minmax(0,1fr))}#pcRui .ru-grid.g3{grid-template-columns:repeat(3,minmax(0,1fr))}#pcRui .ru-grid.g4{grid-template-columns:repeat(4,minmax(0,1fr))}#pcRui .ru-grid .ru-b{margin:0;width:100%;min-height:46px;justify-content:center;text-align:center;white-space:normal;line-height:1.25;padding:6px 8px;overflow-wrap:anywhere}#pcRui .ru-grid.g2 .ru-b{justify-content:flex-start;text-align:left}\n#pcRui .ru-t{color:#cdbda4;margin-right:6px;vertical-align:middle}\n#pcRui .ru-h{display:block;color:var(--ac);font-weight:800;font-size:15px;letter-spacing:1px;margin:12px 0 4px;text-shadow:0 0 10px rgba(242,176,74,.35)}\n#pcRui .ru-br{height:4px}\n#pcRui .ru-in{min-height:40px;padding:0 10px;margin:3px 6px 3px 0;border-radius:0;border:1px solid var(--bd);border-left:3px solid var(--cy);background:#170d10;color:var(--tx);font:inherit;vertical-align:middle}\n#pcRui .ru-ck{display:inline-flex;align-items:center;gap:6px;min-height:38px;margin-right:10px;color:var(--tx);vertical-align:middle}\n#pcRui .ru-ck input{width:20px;height:20px;accent-color:#3ff0dc}\n#pcRui .ru-note{color:#b39d7e;font-size:12px;padding:0 14px 10px}\n#pipiCon .pc-sec{scroll-margin-top:120px}\n#pipiCon .pc-jump{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:0 0 12px}#pipiCon .pc-jump .pb{width:100%;white-space:normal;line-height:1.2;min-height:40px}\n#pipiCon .pc-quick{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px}#pipiCon .pc-quick:empty{display:none}\n#pipiCon .pc-tip{margin:-6px 0 14px;line-height:1.7}\n#pcToast{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translate(-50%,30px);opacity:0;pointer-events:none;z-index:20;max-width:92vw;padding:10px 16px;background:#f2b04a;color:#0a0a00;font-weight:800;border:1px solid #f2b04a;box-shadow:0 0 22px rgba(242,176,74,.5),5px 5px 0 rgba(255,61,139,.6);transition:transform .18s,opacity .18s}#pcToast.on{transform:translate(-50%,0);opacity:1}\n#pipiCon #pcNews.pc-sec{margin-bottom:14px;border-color:#ff5f48!important}\n@media (max-width:520px){#pipiCon #pcGrid{grid-template-columns:minmax(0,1fr)}#pipiCon #pcAllMap{max-width:none!important;flex:1 1 60%;min-width:55%}#pipiCon .pc-top .pb{flex:1 1 40%}#pipiCon .pc-hide-s{display:none}}\n'; document.documentElement.appendChild(cs); }
    { const cx = document.getElementById('pipiConCss2') || document.createElement('style'); cx.id = 'pipiConCss2'; cx.textContent = `
      #pipiCon .pc-bnav{position:fixed;left:0;right:0;bottom:0;z-index:7;margin:0!important;display:grid;grid-template-columns:repeat(4,1fr);background:rgba(11,9,8,.97);border-top:1px solid var(--cy);box-shadow:0 -6px 18px rgba(0,0,0,.6);padding:0 max(4px,env(safe-area-inset-right,0px)) env(safe-area-inset-bottom,0px) max(4px,env(safe-area-inset-left,0px))}
      #pipiCon .pc-bnav .pc-tab{border-bottom:0!important;border-top:3px solid transparent;padding:9px 2px 8px;font-size:13px;display:flex;flex-direction:column;align-items:center;gap:1px;line-height:1.2}
      #pipiCon .pc-bnav .pc-tab.on{border-top-color:var(--cy)}
      #pipiCon.pc-has-bnav{padding-bottom:calc(74px + env(safe-area-inset-bottom,0px))!important}
      #pipiCon .pc-top-btn{position:fixed;right:max(12px,env(safe-area-inset-right,0px));bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:7;width:42px;height:42px;border-radius:50%;border:1px solid var(--cy);background:rgba(11,9,8,.9);color:var(--cy);font-size:18px;cursor:pointer;display:none;box-shadow:0 0 12px rgba(63,240,220,.4)}
      #pipiCon .pc-top-btn.show{display:block}
      #pipiCon .pc-act button,#pipiCon .pc-go button{min-height:44px}
      #pipiCon .pc-card{scroll-margin-top:120px}
      @media (min-width:761px){#pipiCon .pc-top-btn{bottom:24px}}`; document.documentElement.appendChild(cx); }
    box.innerHTML = '<div class="pc-bar"><div class="pc-row"><span class="pc-title"><i>皮皮</i>中控</span><span id="pcClock" class="pc-hide-s" style="color:var(--mu);font-size:12px"></span><b id="pcGold" style="color:var(--ac);font-size:13px"></b><span class="pc-sp"></span><button id="pcPhone" class="pb sm" title="手機中控網址">📱</button><button id="pcX" class="pb sm" title="關閉">✕</button></div><div class="pc-tabs"><button class="pc-tab" data-tab="chars">🎮 角色</button><button class="pc-tab" data-tab="earn">💹 收益</button><button class="pc-tab" data-tab="wh">📦 倉庫設定</button><button class="pc-tab" data-tab="log">📜 紀錄</button></div></div><div class="pc-main"><div id="pcNews"></div><details id="pcOff" class="pc-sec" style="margin-bottom:14px"><summary style="cursor:pointer"><b class="pc-h">📰 官方最新消息・狩獵攻略</b>　<span class="pc-mu">點開直接看官方網頁（每次點開都是最新的）</span></summary><div class="pc-row" style="margin:8px 0"><button data-offu="https://db.pipilineage.com/news/index.html" class="pb sm">📰 最新消息</button><button data-offu="https://db.pipilineage.com/hunt/index.html" class="pb sm">🗺 狩獵攻略</button><button id="pcOffR" class="pb sm">🔄 重新載入</button><a id="pcOffA" href="https://db.pipilineage.com/news/index.html" target="_blank" rel="noopener" class="pb sm" style="text-decoration:none">↗ 用新分頁開</a></div><iframe id="pcOffF" title="官方最新消息" style="width:100%;height:70vh;border:1px solid var(--bd);background:#fff" loading="lazy" referrerpolicy="no-referrer"></iframe><div class="pc-mu" style="margin-top:4px">如果這一格是空白的，代表官方網站不允許被嵌在別的頁面裡，請按「用新分頁開」。</div></details><div id="pcSum"></div><div data-pane="chars"><div class="pc-row pc-top" style="margin-bottom:8px"><select id="pcAllMap" class="pc-sel" style="flex:1;max-width:340px"><option value="">5 隻全部去…</option></select><button id="pcAllGo" class="pb pri">全部傳送</button><span class="pc-sp"></span><button id="pcMini" class="pb">▤ 展開／收起</button></div><div class="pc-row pc-top" style="margin-bottom:14px"><button id="pcAllWh" class="pb">全部存倉</button><button id="pcAllTown" class="pb">全部回村</button><span class="pc-sp"></span><button id="pcS2" class="pb dan">停止掛機</button><button id="pcS1" class="pb dan">停止腳本</button></div><div id="pcPty" class="pc-sec" style="margin-bottom:14px"><div class="pc-row"><h3>隊伍</h3><span class="pc-sp"></span><button id="pcPtyOn" class="pb sm">組隊</button><button id="pcFr" class="pb sm">互加好友</button><button id="pcPtyOff" class="pb sm">全部退隊</button></div><div id="pcPtyList" style="margin-top:8px"></div><div class="pc-row" style="margin-top:8px;font-size:13px">隊長 <select id="pcPtyLead" class="pc-sel" style="min-height:32px"></select><label style="cursor:pointer"><input type="checkbox" id="pcPtyAuto" style="vertical-align:middle"> 自動維持隊伍</label><label style="cursor:pointer"><input type="checkbox" id="pcPtySame" style="vertical-align:middle"> 組隊時全隊移到隊長的地圖</label></div><div id="pcFrSt" class="pc-mu" style="margin-top:6px"></div><details class="pc-more"><summary>說明</summary><div class="pc-mu" style="line-height:1.7">按「組隊」：隊長從好友名單邀請其他在線的角色，其他角色自動接受（只接受自己這 5 隻的邀請）。勾「自動維持隊伍」：有人重整、斷線掉出隊伍，隊長會自己重新邀請。經驗加成要隊員在同一個畫面才有（每多 1 人 +3%），各打各的時候是 +0%；寶物是各自依傷害抽籤，組隊不影響掉寶。<br>停止掛機＝角色停手，可以進遊戲手動操作｜停止腳本＝遊戲自己的掛機照跑，腳本不插手。點角色名字可以收起／展開那張卡，有狀況的角色會排到最前面。</div></details></div><div id="pcGrid"></div></div><div data-pane="earn"><div class="pc-jump" data-jump="pcEarn:💹 收益・結算・戰利品,pcTrend:📈 趨勢・時段・地圖・寵物"></div><div id="pcEarn" class="pc-sec"></div><div id="pcTrend" class="pc-sec"></div></div><div data-pane="wh"><div class="pc-jump" data-jump="pcCraft:🛠 批次製作,pcGem:💎 寶石研究,pcFind:🔎 物品・販售建議・保護,pcSell:🛒 販售清單,pcWh:🏦 倉庫,pcSet:⚙ 自動存倉,pcCopy:📋 職業統一設定,pcBatch:🔧 一起改開關,pcPush:🔔 推播・補開視窗"></div><div id="pcCraft" class="pc-sec"></div><details id="pcGem" class="pc-sec"></details><div id="pcFind" class="pc-sec"></div><div id="pcSell" class="pc-sec"></div><div id="pcWh" class="pc-sec"></div><div id="pcSet" class="pc-sec"></div><div id="pcCopy" class="pc-sec"></div><div id="pcBatch" class="pc-sec"></div><div id="pcPush" class="pc-sec"></div></div><div data-pane="log"><div id="pcLog" class="pc-sec"></div></div></div>';
    { const showTab = t => { box.querySelectorAll('[data-pane]').forEach(p => p.style.display = p.dataset.pane === t ? '' : 'none'); box.querySelectorAll('.pc-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); try { localStorage.setItem('pipiTab', t); } catch (e) {} };
      box.querySelectorAll('.pc-tab').forEach(b => b.onclick = () => showTab(b.dataset.tab)); let t0 = 'chars'; try { t0 = localStorage.getItem('pipiTab') || 'chars'; } catch (e) {} showTab(/^(chars|earn|wh|log)$/.test(t0) ? t0 : 'chars'); }
    document.documentElement.appendChild(box);
    const _fp = {}, _pg = {}, lim = (k, sig, st = 20) => { const o = _pg[k] || (_pg[k] = { n: st, s: sig, st }); if (o.s !== sig) { o.s = sig; o.n = st; } return o.n; },
      moreB = (k, tot) => { const o = _pg[k]; return o && tot > o.n ? `<button class="pb more" data-more="${k}">${tot - o.n <= o.st ? '看剩下的 ' + (tot - o.n) + ' 個' : '再看 ' + o.st + ' 個（還有 ' + (tot - o.n) + ' 個）'}</button>` : ''; };
    box.addEventListener('click', e => { const m = e.target.closest && e.target.closest('[data-more]'); if (m) { const k = m.dataset.more; _pg[k].n += _pg[k].st; _st(() => _fp[k] && _fp[k](), 30); } });
    // 圖片抓不到：隔 2 秒再試一次，還是不行就藏起來，不留破圖
    box.addEventListener('error', e => { const m = e.target; if (!m || m.tagName !== 'IMG' || !/raw\.githubusercontent/.test(m.src)) return; if (!m.dataset.rt) { m.dataset.rt = 1; const u = m.src.split('?')[0]; m.style.visibility = 'hidden'; _st(() => { m.onload = () => m.style.visibility = ''; m.src = u + '?r=' + Date.now(); }, 2000); } }, true);
    // 重畫時：內容一樣就不動；不一樣就保留你展開／收起的區塊和捲動位置，不會跳回頁首
    // 逐格比對：只改有變的文字和屬性，沒變的元件（尤其圖片）完全不碰，才不會閃
    const _iset = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML').set, _bad = new Set();
    box.addEventListener('error', e => { const m = e.target; if (m && m.tagName === 'IMG') _bad.add(m.getAttribute('src')); }, true);
    const _dn = e => { let r = e.id || ''; for (const a of e.attributes) if (a.name.startsWith('data-') && a.name !== 'data-rt') r += '|' + a.name; return r; };
    const _same = (a, b) => a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.nodeName === b.nodeName && _dn(a) === _dn(b)));
    const _mAttr = (a, b) => { const img = a.nodeName === 'IMG', det = a.nodeName === 'DETAILS';
      for (const x of [...a.attributes]) if (!b.hasAttribute(x.name) && !(det && x.name === 'open') && !(img && x.name === 'data-rt') && !(x.name === 'style' && img)) a.removeAttribute(x.name);
      for (const x of b.attributes) { if (det && x.name === 'open') continue; if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value); }
      if (det) { const o = b.hasAttribute('open'); if (a._to !== undefined ? a._to !== o : o && !a.open) a.open = o; a._to = o; }
      if (a.nodeName === 'INPUT' && a !== document.activeElement) { if (a.type === 'checkbox' || a.type === 'radio') { const c = b.hasAttribute('checked'); if (a.checked !== c) a.checked = c; } else { const v = b.getAttribute('value') || ''; if (a._tv !== v) { a.value = v; a._tv = v; } } }
      if (a.nodeName === 'OPTION') { const c = b.hasAttribute('selected'); if (c && !a.selected && a.parentNode !== document.activeElement) a.selected = true; } };
    const _mKids = (A, B) => { let a = A.firstChild; for (let b = B.firstChild; b;) { const nb = b.nextSibling;
        if (a && _same(a, b)) { if (a.nodeType === 1) { _mAttr(a, b); if (a.nodeName !== 'IMG') _mKids(a, b); } else if (a.data !== b.data) a.data = b.data; a = a.nextSibling; }
        else if (a && a.nodeName === 'SPAN' && b.nodeName === 'IMG' && _bad.has(b.getAttribute('src')) && /v3-ico/.test(a.className)) a = a.nextSibling;
        else if (a && a.nextSibling && _same(a.nextSibling, b) && !(nb && _same(a, nb))) { const x = a; a = a.nextSibling; x.remove(); continue; }
        else { A.insertBefore(b, a); if (a && nb && !_same(a, nb)) { const x = a; a = a.nextSibling; x.remove(); } }
        b = nb; }
      while (a) { const x = a; a = a.nextSibling; x.remove(); } };
    // 注音、拼音還在拼字時：不觸發搜尋、不重畫那個搜尋框所在的區塊；選好字才搜尋一次
    let _cmp = null; const _cmpIn = e => !!(_cmp && _cmp.isConnected && e.contains(_cmp));
    window.addEventListener('compositionstart', e => { _cmp = e.target; }, true);
    window.addEventListener('compositionend', e => { const t = e.target; _cmp = null; _st(() => { if (!_cmp && t.isConnected) t.dispatchEvent(new Event('input', { bubbles: true })); }, 0); }, true);
    window.addEventListener('blur', e => { if (e.target === _cmp) _cmp = null; }, true);
    window.addEventListener('input', e => { if (e.isComposing || e.inputType === 'insertCompositionText') e.stopImmediatePropagation(); else if (_cmp === e.target) _cmp = null; }, true);
    const morph = (e, h) => { if (_cmpIn(e)) return; if (!e.firstChild) return _iset.call(e, h); const t = document.createElement('template'); t.innerHTML = h; _mKids(e, t.content); };
    const mh = e => { if (e && !e._kh) { e._kh = 1; Object.defineProperty(e, 'innerHTML', { configurable: true, get() { return Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML').get.call(this); }, set(h) { morph(this, String(h)); } }); } return e; };
    const keepHTML = e => { if (!e || e._kh) return; e._kh = 1; const d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); let last = null;
      Object.defineProperty(e, 'innerHTML', { configurable: true, get() { return d.get.call(this); }, set(h) { h = String(h); if (h === last) return; if (_held() && this.firstChild) return; last = h;
        const sc = box.scrollTop, wy = window.scrollY, ae = document.activeElement && this.contains(document.activeElement) ? document.activeElement.id : '';
        morph(this, h);
        if (box.scrollTop !== sc) box.scrollTop = sc; if (window.scrollY !== wy) window.scrollTo(0, wy); if (ae) { const n = document.getElementById(ae); if (n && n !== document.activeElement) try { n.focus({ preventScroll: true }); } catch (x) {} } } }); };
    ['#pcSum', '#pcGold', '#pcEarn', '#pcTrend', '#pcWh', '#pcFind', '#pcCraft', '#pcLog', '#pcPtyList', '#pcNews'].forEach(q => keepHTML(box.querySelector(q)));
    const grid = box.querySelector('#pcGrid'), sel = {};
    // 流暢度：同一塊內容沒變就不重畫（不閃、不跳、捲動位置不會被重設）；統計／每日帳本這種大資料 20 秒才重讀一次
    const ihDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    const lazyH = el => { if (!el || el._lz) return el; el._lz = 1; let last = null; Object.defineProperty(el, 'innerHTML', { configurable: true, get() { return ihDesc.get.call(this); }, set(h) { h = String(h); if (h === last) return; if (_held() && this.firstChild) return; last = h; ihDesc.set.call(this, h); } }); return el; };
    const cacheG = (pre, ms) => { const C = {}; return i => { const c = C[i]; if (c && Date.now() - c.t < ms) return c.v; const v = GM_getValue(pre + i, null); C[i] = { t: Date.now(), v }; return v; }; };
    const statsC = cacheG('stats', 20000), dayC = cacheG('day', 20000);
    // 按了有回應：畫面下方跳一行「已送出…」
    let toastT = 0, toastN = [];
    const toast = msg => { let t = document.getElementById('pcToast'); if (!t) { t = document.createElement('div'); t.id = 'pcToast'; box.appendChild(t); } toastN.push(msg); t.textContent = toastN.length > 1 ? `✔ 已送出 ${toastN.length} 個指令：${toastN[0].replace(/^\[\d\][^：]*：/, '')}` : '✔ ' + msg; t.classList.add('on'); clearTimeout(toastT); toastT = _st(() => { t.classList.remove('on'); toastN = []; }, 2600); };
    const sendCmd = (i, o) => { GM_setValue('cmd' + i, o); if (o.map) { try { const h = JSON.parse(localStorage.getItem('pipiMapHist') || '[]').filter(m => m !== o.map); h.unshift(o.map); localStorage.setItem('pipiMapHist', JSON.stringify(h.slice(0, 5))); } catch (e) {} } toast(`[${i}] ${DEFAULTS[i - 1][1].replace(/^大嶼山/, '')}：${o.type === 'wh' ? '回村存倉庫' : o.type === 'town' ? '回村並停住' : o.type === 'reload' ? '重新整理' : '傳送到「' + o.map + '」'}（約 10 秒內開始）`); };
    if (CONSOLE_ONLY && !document.getElementById('pipiIcon')) { try { const hd = document.head || document.documentElement, mk = (tag, at) => { const e = document.createElement(tag); for (const k in at) e.setAttribute(k, at[k]); hd.appendChild(e); return e; };   // 手機「加入主畫面」：全螢幕、有名稱和圖示
      mk('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }); mk('meta', { name: 'mobile-web-app-capable', content: 'yes' }); mk('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' }); mk('meta', { name: 'apple-mobile-web-app-title', content: '皮皮中控' }); mk('meta', { name: 'theme-color', content: '#090507' });
      mk('link', { rel: 'apple-touch-icon', href: 'https://raw.githubusercontent.com/xsos32-design/pipi-script/main/img/app-icon-180.png', id: 'pipiIcon' }); } catch (e) {} }
    const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const bar = (txt, color) => { const m = (txt || '').match(/(\d+)\s*\/\s*(\d+)/); const pc = m ? Math.round(m[1] / m[2] * 100) : 0; return `<div class="pc-g"><div style="width:${pc}%;background:${color}"></div><span>${esc(txt || '—')}</span></div>`; };
    for (let i = 1; i <= SLOTS; i++) {
      const c = document.createElement('div'); c.style.cssText = 'background:#121922;border:1px solid #3a2028;border-radius:10px;padding:10px';
      c.className = 'pc-card'; c.style.cssText = '';
      c.innerHTML = `<div data-top></div><div data-now></div><div class="pc-mode" style="display:flex;gap:6px;margin:6px 0 4px"><button data-mmode="sug" class="pb sm" style="flex:1">💡 建議地圖<small style="display:block;font-weight:400;opacity:.75">依防禦／等級</small></button><button data-mmode="all" class="pb sm" style="flex:1">📌 自選地圖<small style="display:block;font-weight:400;opacity:.75">全部都能選</small></button></div><div class="pc-go"><select data-map class="pc-sel"></select><button data-go class="pb pri">傳送</button><button data-rl class="pb" title="這一組重新整理、重新登入掛機">🔄</button></div><div data-quick class="pc-quick"></div><div class="pc-act"><button data-rui class="pb"><b>🖥</b>遊戲畫面</button><button data-cfg class="pb"><b>🛠</b>製作</button><button data-bag class="pb"><b>🎒</b>背包</button><button data-wh class="pb"><b>📦</b>存倉庫</button><button data-town class="pb"><b>🏠</b>回村停住</button></div><div data-home></div><div data-cmd style="color:var(--mu)"></div><div data-ab-st style="color:var(--ac)"></div><div data-extra></div><details class="pc-more"><summary>排程・升級換圖・找最賺地圖</summary><div class="pc-mrow"><button data-ab class="pb sm">🔍 自動找最賺地圖</button></div><div class="pc-mrow">⏰ 每天 <input data-hm type="time" class="pc-in" style="min-height:30px"> 去上面選的地圖 <button data-add class="pb sm">＋排程</button></div><div data-sched style="font-size:12px;margin-top:4px"></div><div class="pc-mrow">⏫ 升到 Lv <input data-lvn type="number" min="1" max="99" class="pc-in" style="min-height:30px;width:64px"> 就改去上面選的地圖 <button data-lvadd class="pb sm">＋規則</button></div><div data-lvl style="font-size:12px;margin-top:4px"></div></details><details class="pc-more"><summary>最近動態</summary><div data-feed></div></details>`;
      grid.appendChild(c); sel[i] = c; c.querySelectorAll('[data-top],[data-now],[data-home],[data-cmd],[data-ab-st],[data-extra],[data-sched],[data-lvl],[data-feed],[data-quick]').forEach(lazyH);
      c.querySelector('[data-go]').onclick = () => {
        const m = c.querySelector('[data-map]').value; if (!m) { toast('先從左邊下拉選單選一張地圖，再按傳送'); return; }
        const st = GM_getValue('st' + i, {}), ac = GM_getValue('ac' + i, null);
        if (ac != null && ZONE_AC[m] != null && ac > ZONE_AC[m] && !confirm(`${st.name || '第' + i + '組'} 防禦 ${ac}，沒達到「${m}」的建議防禦 ${ZONE_AC[m]}，還是要去？`)) return;
        sendCmd(i, { t: Date.now(), map: m }); GM_setValue('home' + i, m); toast('🚀 傳送到「' + m + '」，並設為固定地圖'); paint();
      };
      const mmode = () => { try { return localStorage.getItem('pipiMapMode' + i) === 'all' ? 'all' : 'sug'; } catch (e) { return 'sug'; } };
      const fillMaps = () => { const ac = GM_getValue('ac' + i, null), all = mmode() === 'all', sel0 = c.querySelector('[data-map]'), cur = sel0.value;
        c.querySelectorAll('[data-mmode]').forEach(b => b.classList.toggle('pri', b.dataset.mmode === mmode()));
        const list = MAPS.filter(n => !tpWalk(n) && (all || ac == null || ac <= ZONE_AC[n])), bad = list.filter(n => ac != null && ac > ZONE_AC[n]).length;
        sel0.innerHTML = `<option value="">— ${all ? '自選：全部 ' + list.length + ' 張' + (bad ? '（⚠ ' + bad + ' 張防禦不夠）' : '') : '建議：' + (ac == null ? '還沒讀到防禦，先列全部' : '防禦 ' + ac + ' 打得動的 ' + list.length + ' 張')} —</option>` + list.map(n => `<option value="${esc(n)}">${ac != null && ac > ZONE_AC[n] ? '⚠ ' : ''}防 ${ZONE_AC[n]}｜Lv.${ZONE_LV[n]}　${esc(n)}</option>`).join('');
        if ([...sel0.options].some(o => o.value === cur)) sel0.value = cur; c.dataset.ac = String(ac); };
      c._fill = fillMaps; fillMaps(); c.querySelector('[data-map]').addEventListener('change', () => _st(paint, 50));
      c.querySelectorAll('[data-mmode]').forEach(b => b.onclick = () => { try { localStorage.setItem('pipiMapMode' + i, b.dataset.mmode); } catch (e) {} fillMaps(); });
      c.querySelector('[data-extra]').addEventListener('click', e => { const m = e.target.dataset && e.target.dataset.qm; if (m) c.querySelector('[data-quick]').onclick({ target: e.target }); });
      c.querySelector('[data-quick]').onclick = e => { const m = e.target.dataset && e.target.dataset.qm; if (!m) return; const sl = c.querySelector('[data-map]'); if (![...sl.options].some(o => o.value === m)) { try { localStorage.setItem('pipiMapMode' + i, 'all'); } catch (x) {} c._fill(); } sl.value = m; c.querySelector('[data-go]').click(); };
      c.querySelector('[data-cfg]').onclick = () => { localStorage.setItem('pipiCrWho', i); const t = box.querySelector('[data-tab=wh]'); if (t) t.click(); _st(() => { const s = box.querySelector('#pcCrWho'); if (s && +s.value !== i) { s.value = String(i); s.dispatchEvent(new Event('change')); } const el = box.querySelector('#pcCraft'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 250); };
      c.querySelector('[data-rui]').onclick = () => openRui(i);
      c.querySelector('[data-bag]').onclick = () => openBag(i);
      c.querySelector('[data-wh]').onclick = () => sendCmd(i, { t: Date.now(), type: 'wh' });
      c.querySelector('[data-town]').onclick = () => { if (GM_getValue('hold' + i, 0)) { GM_setValue('hold' + i, 0); toast('繼續掛機'); return; } sendCmd(i, { t: Date.now(), type: 'town' }); };
      c.querySelector('[data-ab]').onclick = () => {
        const st = GM_getValue('st' + i, {}) || {}, ac = GM_getValue('ac' + i, null), lv = +((st.lv || '').match(/(\d+)/) || [0, 0])[1];
        if (ac == null || !lv) { alert('還讀不到這一組的等級或防禦，等它登入掛機後再按'); return; }
        const cand = MAPS.filter(n => ac <= ZONE_AC[n] && !AVOID.test(n) && ZONE_LV[n] <= lv).sort((a, b) => ZONE_LV[b] - ZONE_LV[a]).slice(0, 4).sort((a, b) => Math.abs(ZONE_AC[a]) - Math.abs(ZONE_AC[b]) || ZONE_LV[a] - ZONE_LV[b]);
        const pick = prompt(`自動找最賺地圖（${st.name || ''} Lv.${lv} 防禦 ${ac}）\n下面是防禦夠、怪物等級不超過你的前幾張，每張掛 2 小時後比較每小時天幣，最後固定掛最賺的。\n\n可以直接改這份清單（用「、」分隔，地圖名稱要跟下拉選單一樣）：`, cand.join('、'));
        if (pick == null) return;
        const maps = pick.split(/[、,，]+/).map(x => x.trim()).filter(n => ZONE_AC[n] != null);
        if (maps.length < 2) { alert('至少要 2 張有效的地圖'); return; }
        GM_setValue('ab' + i, { maps, idx: 0, t0: Date.now(), start: Date.now(), dur: 2 * 3600e3 }); GM_setValue('home' + i, maps[0]); sendCmd(i, { t: Date.now(), map: maps[0] }); paint();
      };
      c.querySelector('[data-ab-st]').onclick = e => { if (e.target.dataset && 'abx' in e.target.dataset) { GM_setValue('ab' + i, null); paint(); } };
      c.querySelector('[data-rl]').onclick = () => sendCmd(i, { t: Date.now(), type: 'reload' });
      c.querySelector('[data-home]').onclick = e => { if (e.target.dataset && e.target.dataset.sethome) { GM_setValue('home' + i, e.target.dataset.sethome); toast('📌 固定地圖設為：' + e.target.dataset.sethome); paint(); return; } if (e.target.dataset && 'unhome' in e.target.dataset) { GM_setValue('home' + i, ''); paint(); } if (e.target.dataset && 'unhold' in e.target.dataset) { GM_setValue('hold' + i, 0); paint(); } };
      c.querySelector('[data-add]').onclick = () => {
        const m = c.querySelector('[data-map]').value, hm = c.querySelector('[data-hm]').value; if (!m || !hm) { alert('先選地圖和時間'); return; }
        const a = (GM_getValue('sched' + i, []) || []).filter(e => e.hm !== hm); a.push({ hm, map: m }); a.sort((x, y) => x.hm.localeCompare(y.hm)); GM_setValue('sched' + i, a); paint();
      };
      c.querySelector('[data-lvadd]').onclick = () => { const m = c.querySelector('[data-map]').value, lv = +c.querySelector('[data-lvn]').value; if (!m || !lv) { alert('先選地圖、填等級'); return; }
        const a = (GM_getValue('lvmap' + i, []) || []).filter(e => e.lv !== lv); a.push({ lv, map: m }); a.sort((x, y) => x.lv - y.lv); GM_setValue('lvmap' + i, a); paint(); };
      c.querySelector('[data-lvl]').onclick = e => { const lv = e.target.dataset && e.target.dataset.dellv; if (lv) { GM_setValue('lvmap' + i, (GM_getValue('lvmap' + i, []) || []).filter(x => String(x.lv) !== lv)); paint(); } };
      { let mini = false; try { const sv = JSON.parse(localStorage.getItem('pipiMini2') || '{}'); if (i in sv) mini = !!sv[i]; } catch (e) {} c.classList.toggle('mini', mini);
        c.querySelector('[data-top]').onclick = () => { c.classList.toggle('mini'); try { const sv = JSON.parse(localStorage.getItem('pipiMini2') || '{}'); sv[i] = c.classList.contains('mini'); localStorage.setItem('pipiMini2', JSON.stringify(sv)); } catch (e) {} }; }
      c.querySelector('[data-sched]').onclick = e => { const hm = e.target.dataset && e.target.dataset.del; if (hm) { GM_setValue('sched' + i, (GM_getValue('sched' + i, []) || []).filter(x => x.hm !== hm)); paint(); } };
    }
    box.querySelectorAll('.pc-jump').forEach(j => { j.innerHTML = j.dataset.jump.split(',').map(x => { const [id, lb] = x.split(':'); return `<button class="pb sm" data-to="${id}">${lb}</button>`; }).join(''); j.querySelectorAll('[data-to]').forEach(b => b.onclick = () => { const e = box.querySelector('#' + b.dataset.to); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); });
    { const od = box.querySelector('#pcOff'), fr = box.querySelector('#pcOffF'); let U = 'https://db.pipilineage.com/news/index.html'; const ld = () => { fr.src = U + '?t=' + Math.floor(Date.now() / 60000); box.querySelector('#pcOffA').href = U; }; od.querySelectorAll('[data-offu]').forEach(b => b.onclick = () => { U = b.dataset.offu; ld(); }); od.addEventListener('toggle', () => { if (od.open) ld(); }); box.querySelector('#pcOffR').onclick = ld; }
    {   // 📢 遊戲公告／活動：腳本關掉的彈窗內容都存在這裡，點開看
      let sig = '';
      const pn = () => { if (!box.isConnected) return; const N = (GM_getValue('news', []) || []).filter((x, k, A) => A.findIndex(y => y.text.slice(0, 300) === x.text.slice(0, 300)) === k), sg = N.length + ':' + (N[0] ? N[0].t : 0); if (sg === sig) return; sig = sg; const el = box.querySelector('#pcNews');
        if (!N.length) { el.innerHTML = ''; el.className = ''; return; } el.className = 'pc-sec';
        let seen = 0; try { seen = +localStorage.getItem('pipiNewsSeen') || 0; } catch (e) {} const nu = N.filter(x => x.t > seen).length, d0 = new Date(N[0].t);
        el.innerHTML = `<details><summary style="cursor:pointer"><b class="pc-h">📢 遊戲公告／活動</b>　${N.length} 則${nu ? `　<b style="color:#ff5f48">● ${nu} 則沒看過</b>` : ''}　<span class="pc-mu">最新：${d0.getMonth() + 1}/${d0.getDate()} ${esc(N[0].title)}</span></summary>${N.map(x => { const d = new Date(x.t); return `<details style="margin-top:6px;border-top:1px dashed var(--bd);padding-top:6px"${x.t > seen ? ' open' : ''}><summary style="cursor:pointer"><b>${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}</b>　${esc(x.title)}${x.t > seen ? '　<span style="color:#ff5f48">新</span>' : ''}</summary><div style="white-space:pre-wrap;margin-top:4px;color:#cdbda4;font-size:13px">${esc(x.text)}</div><div class="pc-mu">在 ${esc(x.by || '?')} 的視窗看到的</div></details>`; }).join('')}<div class="pc-mu" style="margin-top:6px">遊戲跳出來的公告、活動、改版說明，腳本關掉之前會先存一份在這裡（留最近 20 則）。</div></details>`;
        el.querySelector('details').addEventListener('toggle', e => { if (e.target.open) { try { localStorage.setItem('pipiNewsSeen', String(Date.now())); } catch (er) {} } }); };
      _si(pn, 5000); pn();
    }
    // 手機中控的網址（含密鑰）
    const ph = box.querySelector('#pcPhone');
    if (ph) { if (location.hostname !== 'pipilineage.com') ph.remove(); else ph.onclick = () => {
      let key = GM_getValue('relayKey', '');
      if (!key) { key = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); GM_setValue('relayKey', key); }
      const url = RELAY + '/?pipiConsole=1#' + key;
      const old = document.getElementById('pcPh'); if (old) old.remove();
      const m = document.createElement('div'); m.id = 'pcPh';
      m.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.6);display:flex;justify-content:center;align-items:flex-start;padding:60px 8px';
      m.innerHTML = `<div style="background:#0c0709;border:1px solid #3a2028;border-radius:12px;width:min(640px,100%);padding:14px"><b style="color:#f2b04a;font-size:16px">📱 手機中控</b><div style="margin:8px 0;color:#cdbda4">用手機瀏覽器開下面這個網址，就是同一個中控。電腦要開著、遊戲視窗要開著。這個網址等於鑰匙，不要給別人。</div><input id="pcPhUrl" class="pc-in" readonly value="${esc(url)}" style="width:100%"><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button data-cp class="pb pri">複製網址</button><button data-new class="pb dan">換一把新鑰匙（舊網址失效）</button><button data-x class="pb" style="margin-left:auto">✕ 關閉</button></div><div data-st style="margin-top:8px;color:#b39d7e;font-size:12px"></div></div>`;
      document.documentElement.appendChild(m);
      const ok = GM_getValue('relayOk', 0); m.querySelector('[data-st]').textContent = ok && Date.now() - ok < 30000 ? '✓ 中繼站連線正常' : '中繼站連線中…（第一次約 10 秒）';
      m.querySelector('[data-x]').onclick = () => m.remove();
      m.querySelector('[data-cp]').onclick = () => { const i = m.querySelector('#pcPhUrl'); i.select(); try { navigator.clipboard.writeText(url); } catch (e) { document.execCommand('copy'); } m.querySelector('[data-st]').textContent = '已複製'; };
      m.querySelector('[data-new]').onclick = () => { GM_setValue('relayKey', ''); m.remove(); ph.click(); };
    }; }
    // 遠端操作視窗：遊戲裡開著什麼就顯示什麼，按鈕／欄位都能直接按
    const openRui = (i, startSel, extra) => {
      const old = document.getElementById('pcRui'); if (old) old.remove();
      const m = document.createElement('div'); m.id = 'pcRui';
      m.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.6);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:calc(12px + env(safe-area-inset-top,0px)) 8px calc(12px + env(safe-area-inset-bottom,0px))';
      const tb = 'padding:6px 10px;background:#3a2028;color:#fff;border:0;border-radius:6px;cursor:pointer';
      m.innerHTML = `<div class="ru-wrap" style="width:min(820px,100%)"><div class="ru-head"><div style="display:flex;gap:8px;align-items:center"><span class="ru-ttl">${esc(DEFAULTS[i - 1][1])}</span><span data-t style="color:var(--mu);font-size:12px"></span><button data-x class="ru-tb x11">關閉</button></div><div class="ru-tools"><button data-home class="ru-tb">主畫面</button><button data-back class="ru-tb">關掉這層</button><button data-snap class="ru-tb">重讀</button><label class="ru-ck" style="min-height:34px;font-size:13px;color:var(--mu)"><input data-dbl type="checkbox">雙擊（用背包物品）</label></div><div data-msg style="margin-top:6px;font-size:13px"></div></div><div data-body class="ru-body"></div><div data-foot class="ru-foot"></div><details class="ru-note"><summary style="cursor:pointer">說明</summary>這裡顯示的是那一組遊戲視窗「現在開著的東西」，按了由那一組代按，約 2 秒後更新。亮黃框＝已選取／已開啟。操作期間那一組的自動檢查會先暫停 40 秒（掛機照常）；按「結束」會把視窗都關掉、恢復自動。🔒 是先鎖住的功能（銷毀、封印、PVP、與玩家交易、配點確認、離開遊戲）。</details></div>`;
      document.documentElement.appendChild(m);
      let seenT = -1;
      let sentAt = 0;
      const push = o => { const q = GM_getValue('ruiq' + i, []) || []; q.push(o); GM_setValue('ruiq' + i, q); sentAt = Date.now(); m.querySelector('[data-msg]').innerHTML = '<span style="color:#f2b04a">已送出，等遊戲回應…</span>'; m.querySelector('.ru-wrap').style.opacity = '.75'; };
      const waitT = _si(() => { if (!m.isConnected) { clearInterval(waitT); return; } if (!sentAt) return; const r = GM_getValue('rui' + i, null), el = m.querySelector('[data-msg]'), w = m.querySelector('.ru-wrap');
        if (r && r.t >= sentAt - 500) { sentAt = 0; w.style.opacity = ''; return; }
        const s = Math.round((Date.now() - sentAt) / 1000); el.innerHTML = `<span style="color:#f2b04a">已送出，等遊戲回應 ${s} 秒…</span>${s >= 8 ? '<span style="color:#b39d7e;font-size:12px">　遊戲視窗在電腦背景時比較慢，通常 5～30 秒</span>' : ''}${s >= 45 ? '　<button class="pb sm" data-rre>再送一次</button>' : ''}`;
        const rr = el.querySelector('[data-rre]'); if (rr) rr.onclick = () => push({ op: 'snap' }); }, 1000);
      const inp = 'padding:4px 6px;background:#241318;color:#f0e4cf;border:1px solid #3a2028;border-radius:6px';
      const draw = () => {
        if (!m.isConnected) return;
        const r = GM_getValue('rui' + i, null); if (!r || r.t === seenT) return;
        if (m.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.dataset.c) return;
        seenT = r.t;
        m.querySelector('[data-t]').textContent = `${r.title || ''}　${hm24(r.t)}`;
        m.querySelector('[data-msg]').innerHTML = r.msg ? `<span style="color:${r.msg[0] === '✗' ? '#ff5f48' : '#f2b04a'}">${esc(r.msg)}</span>` : '';
        const one = it => {
          if (it.br) return '<div class="ru-br"></div>';
          if (it.t) return it.b ? `<span class="ru-h">${esc(it.t)}</span>` : `<span class="ru-t">${esc(it.t)}</span>`;
          const dis = it.dis || it.lock ? 'disabled' : '';
          if (it.k === 'N' || it.k === 'X') return `<input data-c="${it.c}" class="ru-in" ${it.k === 'N' ? 'type="number" inputmode="numeric"' : ''} value="${esc(it.v)}" placeholder="${esc(it.label)}" ${dis} style="width:${it.k === 'N' ? 84 : 180}px">`;
          if (it.k === 'C') return `<label class="ru-ck"><input data-c="${it.c}" type="checkbox" ${it.v ? 'checked' : ''} ${dis}>${esc(it.label)}</label>`;
          if (it.k === 'S') return `<select data-c="${it.c}" class="ru-in" ${dis}>${(it.opts || []).map(o => `<option ${o === it.v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
          const cls = it.ft ? (/^(關閉|〔關閉〕|取消|返回|重置設定)$/.test(it.label) ? ' gho' : ' pri') : /^(〔關閉〕|關閉)$/.test(it.label) ? ' gho' : '';
          return `<button data-c="${it.c}" class="ru-b${it.on ? ' on' : ''}${cls}" ${dis}>${it.lock ? '🔒 ' : ''}${it.on ? '✓ ' : ''}${it.tone === 'b' ? '【祝福的】' : it.tone === 'c' ? '【詛咒的】' : ''}${esc(it.label)}</button>`;
        };
        const its = r.items || [], sc = m.querySelector('[data-body]').scrollTop;
        // 排版：連續的按鈕排成等寬格子；主畫面另外照用途分組
        const flow = list => { let h = '', run = []; const flush = () => { if (!run.length) return; h += run.length > 1 ? `<div class="ru-grid">${run.map(one).join('')}</div>` : one(run[0]); run = []; };
          list.forEach(it => { if (it.k === 'B' && !it.br && !it.t) run.push(it); else { flush(); h += one(it); } }); flush(); return h; };
        let body = '';
        if (r.home) {
          const B = its.filter(it => it.k === 'B'), used = new Set(), pick = re => B.filter(it => !used.has(it) && re.test(it.label)).map(it => (used.add(it), it));
          const noise = pick(/^靠近 |^收起|^展開|^[＋+－−\-]$|^▼$|^▲$/);
          const main = pick(/^(角色|背包|技能|社交|更多|掛機設定)$/), act = pick(/^(停止|ATS掛機|回村|拾取|更換 ?目標|找尋NPC|PVP)$|^寵物/), fk = pick(/^F\d+/), ch = pick(/^(全部|一般|隊伍|血盟|世界|掉落|戰鬥|系統)$/), send = pick(/^送出$/), misc = pick(/^(清空|確定|音效)/);
          const bagT = its.filter(it => it.k === 'B' && !used.has(it) && / ×\d|（穿著）|^金幣 \[/.test(it.label)); bagT.forEach(it => used.add(it));
          const chat = its.find(it => it.k === 'X'), rest = its.filter(it => !used.has(it) && it !== chat && !it.br);
          const sec = (t, list, cls) => list.length ? `<span class="ru-h">${t}</span><div class="ru-grid ${cls || ''}">${list.map(one).join('')}</div>` : '';
          body = sec('功能', main, 'g3') + sec('動作', act, 'g3') + sec('快捷鍵', fk, 'g4') +
            (chat || ch.length ? `<span class="ru-h">聊天</span><div class="ru-grid g4">${ch.map(one).join('')}</div>${chat ? `<div style="display:flex;gap:6px;margin-top:6px">${one(chat).replace('class="ru-in"', 'class="ru-in" style="flex:1;width:auto;margin:0"').replace(/style="width:\d+px"/, '')}${send.map(one).join('')}</div>` : ''}` : '') +
            sec('背包', bagT, 'g2') +
            (rest.length || misc.length || noise.length ? `<details style="margin-top:12px"><summary style="cursor:pointer;color:var(--mu)">其他（${rest.length + misc.length + noise.length}）</summary><div class="ru-grid g2" style="margin-top:6px">${[...misc, ...rest.filter(it => it.k === 'B'), ...noise].map(one).join('')}</div>${rest.filter(it => it.k !== 'B').map(one).join('')}</details>` : '');
        } else body = flow(its.filter(it => !it.ft));
        m.querySelector('[data-body]').innerHTML = body || '<div style="color:#b39d7e">（沒有內容）</div>';
        m.querySelector('[data-foot]').innerHTML = its.filter(it => it.ft && it.k === 'B').map(one).join('');
        m.querySelector('[data-body]').scrollTop = sc;   // 按了之後留在原本滑到的位置
        m.querySelectorAll('[data-body] [data-c],[data-foot] [data-c]').forEach(el => { const it = r.items.find(x => x.c === +el.dataset.c); if (!it) return;
          if (it.k === 'B') el.onclick = () => push({ op: 'click', c: it.c, k: 'B', label: it.label, dbl: m.querySelector('[data-dbl]').checked });
          else if (it.k === 'C') el.onchange = () => push({ op: 'set', c: it.c, v: el.checked });
          else { el.onchange = () => push({ op: 'set', c: it.c, v: el.value }); if (it.k === 'X') el.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); el.onchange = null; push({ op: 'set', c: it.c, v: el.value, enter: 1 }); el.blur(); } }; } });
      };
      m.querySelector('[data-x]').onclick = () => { const q = GM_getValue('ruiq' + i, []) || []; q.push({ op: 'home', quiet: 1 }); GM_setValue('ruiq' + i, q); m.remove(); };
      m.querySelector('[data-home]').onclick = () => push({ op: 'home' });
      m.querySelector('[data-back]').onclick = () => push({ op: 'back' });
      m.querySelector('[data-snap]').onclick = () => push({ op: 'snap' });
      const tmr = _si(() => { if (!m.isConnected) { clearInterval(tmr); return; } draw(); }, 800);
      m.querySelector('[data-body]').innerHTML = '<div style="color:#b39d7e">正在讀取這一組的畫面…</div>'; push({ op: 'home' }); if (startSel) push({ op: 'open', sel: startSel }); if (extra) push(extra);
    };
    window.__pipiRui = openRui;
    // 背包視窗：看這一組身上有什麼，逐項勾「要存倉」，可以馬上叫它回村存
    const openBag = i => {
      const old = document.getElementById('pcBag'); if (old) old.remove();
      const m = document.createElement('div'); m.id = 'pcBag'; m.dataset.slot = i;
      m.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.6);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:calc(12px + env(safe-area-inset-top,0px)) 8px calc(12px + env(safe-area-inset-bottom,0px))';
      m.innerHTML = `<div style="background:#0c0709;border:1px solid #3a2028;border-radius:12px;width:min(720px,100%);padding:12px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="color:#f2b04a;font-size:16px">${esc(DEFAULTS[i - 1][1])}</b><span data-t style="color:#b39d7e;font-size:12px"></span><button data-x class="pb x11">關閉</button></div><div class="two11"><button data-scan class="pb">重新讀取</button><button data-go class="pb pri">回村存倉庫</button></div><span data-msg style="color:#9be65c"></span><div data-items style="margin-top:8px"></div><div data-body style="margin-top:8px"></div><div style="color:#b39d7e;font-size:12px;margin-top:8px">打勾的會存進倉庫，沒打勾的留在身上。五隻共用同一份勾選，自動存倉也照這份。存入免費，領出每種 30 天幣。</div></div>`;
      document.documentElement.appendChild(m);
      let seenT = -1, asked = 0;
      const ask = () => { const q = GM_getValue('cfgq' + i, []) || []; q.push({ bag: 1 }); GM_setValue('cfgq' + i, q); asked = Date.now(); };
      const draw = force => {
        if (!m.isConnected) return;
        const bag = GM_getValue('bag' + i, null);
        if (!bag || !bag.items) { m.querySelector('[data-body]').innerHTML = '<div style="color:#b39d7e">正在讀取這一組的背包…（約 10 秒）</div>'; if (!asked) ask(); return; }
        if (!force && bag.t === seenT) return; seenT = bag.t;
        if (bag.err) { m.querySelector('[data-t]').textContent = ''; m.querySelector('[data-body]').innerHTML = `<div style="color:#ff5f48">${esc(bag.err)}</div>`; return; }
        m.querySelector('[data-t]').textContent = `${hm24(bag.t)} 讀的，負重 ${bag.weight}%`;
        const eqs = bag.eq || {}, worn = Object.keys(bag.items).filter(n => eqs[n]), names = Object.keys(bag.items).filter(n => n !== '天幣' && !eqs[n]), put = names.filter(n => !whIsKeep(n)), keep = names.filter(n => whIsKeep(n));
        const row = (n, on) => `<label style="display:flex;gap:8px;align-items:center;padding:3px 0;border-bottom:1px solid #241318"><input type="checkbox" data-n="${esc(n)}" ${on ? 'checked' : ''} style="width:18px;height:18px"><span>${esc(n)}</span><b style="color:#9be65c;margin-left:auto">×${Number(bag.items[n]).toLocaleString()}</b></label>`;
        m.querySelector('[data-body]').innerHTML = `<div style="color:#f2b04a;font-weight:bold;margin:6px 0 2px">會存進倉庫（${put.length} 種）</div>${put.map(n => row(n, true)).join('') || '<div style="color:#b39d7e">沒有</div>'}<div style="color:#f2b04a;font-weight:bold;margin:12px 0 2px">留在身上（${keep.length} 種）</div>${keep.map(n => row(n, false)).join('')}` + (worn.length ? `<div style="color:#f2b04a;font-weight:bold;margin:12px 0 2px">穿在身上（不會存）</div><div style="color:#b39d7e">${worn.map(esc).join('、')}</div>` : '');
        m.dataset.dbg = bag.dbg || '';
        m.querySelectorAll('[data-n]').forEach(cb => cb.onchange = () => { const r = GM_getValue('whRule', {}) || {}; r[cb.dataset.n] = cb.checked ? 'put' : 'keep'; GM_setValue('whRule', r); draw(true); });
      };
      m.querySelector('[data-x]').onclick = () => m.remove();
      m.querySelector('[data-scan]').onclick = () => { ask(); m.querySelector('[data-msg]').textContent = '重新讀取中…'; };
      m.querySelector('[data-go]').onclick = () => { sendCmd(i, { t: Date.now(), type: 'wh' }); m.querySelector('[data-msg]').textContent = '已送出：這一組會回村存倉，再傳回固定地圖（約 1 分鐘），之後按「重新讀取」看結果'; };
      // 🧰 穿脫裝備・使用物品・看詳細
      let openTip = null, sureU = null, sureS = null, lastSig = '', cat = localStorage.getItem('pipiBagCat') || '全部', srt = localStorage.getItem('pipiBagSort') || 'def';
      const iq = o => { const q = GM_getValue('itemq' + i, []) || []; q.push(o); GM_setValue('itemq' + i, q); };
      { const M = GM_getValue('itemCat', {}) || {}; let add = 0; for (let j = 1; j <= SLOTS; j++) ((GM_getValue('bag' + j, null) || {}).L || []).forEach(x => { if (/^(裝備|消耗|材料)$/.test(x[5] || '') && M[x[1]] !== x[5]) { M[x[1]] = x[5]; add++; } }); if (add) GM_setValue('itemCat', M); }
      const drawItems = () => { if (!m.isConnected) return; const bag = GM_getValue('bag' + i, null), T = GM_getValue('tips' + i, {}) || {}, R = GM_getValue('itemRes' + i, []) || [], pend = (GM_getValue('itemq' + i, []) || []).length;
        const SC = GM_getValue('sellAll', null), PL = GM_getValue('protect', []) || [], sig = JSON.stringify([bag && bag.t, Object.keys(T).length, R[0] && R[0][0], openTip, sureU, sureS, pend, cat, srt, SC && SC.t, PL.length]); if (sig === lastSig) return; lastSig = sig;
        const box2 = m.querySelector('[data-items]'); if (!bag || !bag.L) { box2.innerHTML = '<div style="color:#b39d7e;font-size:13px">按上面「重新讀取」後，就會列出可以穿脫、使用的物品</div>'; return; }
        const tipOf = x => T[x[0]] || T[x[1]], lvOf = x => { const tp = tipOf(x); return tp ? ((tp.tx.match(/等級限制[：:]\s*(\d+)/) || [])[1] || '') : ''; }, isEq = x => { const tp = tipOf(x); if (x[4]) return true; const kc = (x[5] && x[5] !== '其他') ? x[5] : (GM_getValue('itemCat', {}) || {})[x[1]]; if (kc) return kc === '裝備'; if (/^(魔法書|魔法水晶|精靈水晶|卷軸)|藥水$|卷軸$/.test(x[1])) return false; return !!(tp && /(^|\n)(防禦|攻擊力)[：:]/.test(tp.tx)); };
        const row = x => { const tp = tipOf(x), lv = lvOf(x), dl = tp && ((tp.tx.match(/剩餘期限[：:]\s*([^\n]+)/) || tp.tx.match(/[（(]剩\s*([^）)\n]+)[）)]/) || [])[1]);
          return `<div style="border-bottom:1px solid #241318;padding:4px 0"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:120px">${x[4] && cat !== '穿著中' && srt !== 'def' ? '<b style="color:#9be65c">穿著 </b>' : ''}${esc(x[2])}${x[3] > 1 ? ` <b style="color:#9be65c">×${Number(x[3]).toLocaleString()}</b>` : ''}${lv ? `<span style="color:#f2b04a;font-size:12px">　Lv.${lv} 可用</span>` : ''}${dl ? `<span style="color:#ff5f48;font-size:12px">　剩 ${esc(dl)}</span>` : ''}</span>
            <button class="pb sm" data-tip="${esc(x[0] || x[1])}">詳細</button>${(() => { if (x[4]) return ''; const nm = nmOf(x); if (PL.includes(nm)) return '<span style="font-size:12px;color:#b39d7e">保護中</span>'; if (SC && SC.list.includes(nm)) return `<button class="pb sm" data-unsell="${esc(nm)}" title="從販售清單拿掉">販售中 ✕</button>`; return `<button class="pb sm ${sureS === nm ? 'dan' : ''}" data-addsell="${esc(nm)}">${sureS === nm ? '確定？會被自動賣掉' : '加入販售'}</button>`; })()}${catOf(x) === '材料' && !x[4] ? '' : `<button class="pb sm ${sureU === (x[0] || x[1]) ? 'dan' : ''}" data-use="${esc(x[0] || x[1])}">${sureU === (x[0] || x[1]) ? '再按一次確定' : x[4] ? '脫下' : isEq(x) ? '穿上' : catOf(x) === '消耗' || tipOf(x) ? '使用' : '穿上／使用'}</button>`}</div>
            ${openTip === (x[0] || x[1]) ? `<div style="white-space:pre-wrap;font-size:12px;color:#cdbda4;background:#090507;border:1px solid #3a2028;padding:6px;margin-top:4px">${tp ? esc(tp.tx) + `<div style="color:#b39d7e">${hm24(tp.t)} 讀的</div>` : '讀取中…（約 5 秒）'}</div>` : ''}</div>`; };
        const nmOf = x => String(x[2] || x[1] || '').replace(/^\+\d+\s*/, '').trim(), IC = GM_getValue('itemCat', {}) || {}, catOf = x => x[5] && x[5] !== '其他' ? x[5] : IC[x[1]] || (isEq(x) ? '裝備' : '其他'), cats = ['全部', '穿著中', '裝備', '消耗', '材料', '其他'];
        const cnt = c => c === '全部' ? bag.L.length : c === '穿著中' ? bag.L.filter(x => x[4]).length : bag.L.filter(x => catOf(x) === c).length;
        const daysOf = x => { const tp = tipOf(x); if (!tp) return 1e9; const m = tp.tx.match(/(\d+)\s*天\s*(\d+)\s*時/); return m ? +m[1] * 24 + +m[2] : 1e9; };
        const SORT = { def: ['遊戲順序', null], name: ['名稱', (a, b) => a[1].localeCompare(b[1], 'zh-Hant')], many: ['數量多→少', (a, b) => b[3] - a[3]], few: ['數量少→多', (a, b) => a[3] - b[3]], lv: ['等級限制低→高', (a, b) => (+lvOf(a) || 999) - (+lvOf(b) || 999)], exp: ['快到期的先', (a, b) => daysOf(a) - daysOf(b)] };
        let L = bag.L.slice(); if (cat === '穿著中') L = L.filter(x => x[4]); else if (cat !== '全部') L = L.filter(x => catOf(x) === cat); if (SORT[srt] && SORT[srt][1]) L.sort(SORT[srt][1]);
        const worn = L.filter(x => x[4]), gear = L.filter(x => !x[4] && isEq(x)), other = L.filter(x => !x[4] && !isEq(x));
        const bar = `<div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0">${cats.map(c => `<button class="pb sm ${c === cat ? 'pri' : ''}" data-cat="${c}">${c} ${cnt(c)}</button>`).join('')}</div><div style="display:flex;gap:6px;align-items:center;margin-bottom:4px"><span style="font-size:12px;color:var(--mu)">排序</span><select data-srt class="pc-sel" style="max-width:170px;min-height:30px">${Object.entries(SORT).map(([k, v]) => `<option value="${k}" ${k === srt ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div>`;
        box2.innerHTML = `<details open class="d11"><summary>穿脫裝備、使用物品</summary><div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><button class="pb sm" data-tipall>讀全部詳細資料（約 1 分鐘）</button>${pend ? '<span style="color:#f2b04a;font-size:13px">執行中…</span>' : ''}</div>${R.filter(r => Date.now() - r[0] < 36e5).slice(0, 2).map(r => `<div style="font-size:13px;color:${/^✗|沒有變化/.test(r[1]) ? '#ff5f48' : '#9be65c'}">${hm24(r[0])}　${esc(r[1])}</div>`).join('')}${bar}
          ${srt !== 'def' || cat !== '全部' ? (L.map(row).join('') || '<div style="color:#b39d7e">這一類沒有東西</div>') : `<div style="color:#f2b04a;margin-top:6px">穿在身上（${worn.length}）</div>${worn.map(row).join('') || '<div style="color:#b39d7e">沒有</div>'}<div style="color:#f2b04a;margin-top:8px">裝備（沒穿）（${gear.length}）</div>${gear.map(row).join('') || '<div style="color:#b39d7e;font-size:12px">（沒有）</div>'}<div style="color:#f2b04a;margin-top:8px">其他物品（${other.length}）</div>${other.map(row).join('')}`}${bag.L.some(x => x[5]) ? '' : '<div style="color:#b39d7e;font-size:12px">（分類要按上面「重新讀取」一次才會有）</div>'}<div style="color:#b39d7e;font-size:12px;margin-top:6px">「穿上／脫下／使用」都是在遊戲裡對那樣物品點兩下，按一次會先問，再按一次才做。穿上同部位的裝備會自動換下原本那件。</div></details>`;
        box2.querySelectorAll('[data-tip]').forEach(b => b.onclick = () => { const k = b.dataset.tip; if (openTip === k) { openTip = null; drawItems(); return; } openTip = k; const x = bag.L.find(y => (y[0] || y[1]) === k); if (!tipOf(x)) iq({ op: 'tip', id: x[0], key: x[1] }); lastSig = ''; drawItems(); });
        box2.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { const k = b.dataset.use, x = bag.L.find(y => (y[0] || y[1]) === k); if (sureU !== k) { sureU = k; lastSig = ''; drawItems(); _st(() => { if (sureU === k) { sureU = null; lastSig = ''; drawItems(); } }, 6000); return; } sureU = null; iq({ op: 'use', id: x[0], key: x[1] }); lastSig = ''; drawItems(); });
        box2.querySelectorAll('[data-addsell]').forEach(b => b.onclick = () => { const nm = b.dataset.addsell, c = GM_getValue('sellAll', null);
          if (!c) { alert('統一販售清單還沒啟用：先到「倉庫設定」分頁的「🛒 統一販售清單」按一次啟用'); return; }
          if (sureS !== nm) { sureS = nm; lastSig = ''; drawItems(); _st(() => { if (sureS === nm) { sureS = null; lastSig = ''; drawItems(); } }, 6000); return; }
          sureS = null; if (!c.list.includes(nm)) GM_setValue('sellAll', { t: Date.now(), list: [...c.list, nm] }); toast('🛒 已加入販售清單：' + nm + '（5 組約 1 分鐘內開始對齊）'); lastSig = ''; drawItems(); });
        box2.querySelectorAll('[data-unsell]').forEach(b => b.onclick = () => { const nm = b.dataset.unsell, c = GM_getValue('sellAll', null); if (c) GM_setValue('sellAll', { t: Date.now(), list: c.list.filter(n => n !== nm) }); toast('已從販售清單拿掉：' + nm); lastSig = ''; drawItems(); });
        box2.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { cat = b.dataset.cat; localStorage.setItem('pipiBagCat', cat); drawItems(); });
        box2.querySelector('[data-srt]').onchange = e => { srt = e.target.value; localStorage.setItem('pipiBagSort', srt); drawItems(); };
        const ta = box2.querySelector('[data-tipall]'); if (ta) ta.onclick = () => { iq({ op: 'tipAll' }); lastSig = ''; drawItems(); };
      };
      const tmb = _si(() => { if (!m.isConnected) { clearInterval(tmb); return; } draw(false); drawItems(); }, 1500); draw(true); drawItems();
    };
    // 掛機設定視窗（照遊戲的分頁排，改了就送指令給那一組代按）
    const openCfg = i => {
      const old = document.getElementById('pcCfg'); if (old) old.remove();
      const m = document.createElement('div'); m.id = 'pcCfg';
      m.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.6);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:calc(12px + env(safe-area-inset-top,0px)) 8px calc(12px + env(safe-area-inset-bottom,0px))';
      m.innerHTML = `<div style="background:#0c0709;border:1px solid #3a2028;border-radius:12px;width:min(760px,100%);padding:12px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="color:#f2b04a;font-size:16px">${esc(DEFAULTS[i - 1][1].replace(/^大嶼山/, ''))}的掛機設定</b><span data-t style="color:#b39d7e;font-size:12px"></span><button data-x class="pb x11">關閉</button></div><div data-res style="font-size:12px;margin-top:4px"></div><div data-tabs></div><div data-body style="margin-top:8px"></div><div style="color:#b39d7e;font-size:12px;margin-top:8px">改了之後，遊戲視窗會自動代你按，約 5～10 秒後這裡會變成遊戲裡實際的值。灰色的是遊戲現在不能改的。</div><button data-scan class="pb wide" style="width:100%;margin-top:10px">重新讀取設定</button></div>`;
      document.documentElement.appendChild(m);
      let tab = 0, seenT = -1, pending = 0;
      const push = o => { const q = GM_getValue('cfgq' + i, []) || []; q.push(o); GM_setValue('cfgq' + i, q); pending = Date.now(); m.querySelector('[data-res]').innerHTML = '<span style="color:#f2b04a">已送出，等遊戲套用…</span>'; };
      const inp = 'padding:4px 6px;background:#241318;color:#f0e4cf;border:1px solid #3a2028;border-radius:6px';
      const draw = force => {
        if (!m.isConnected) return;
        const cfg = GM_getValue('cfg' + i, null);
        if (!cfg || !cfg.tabs || !cfg.tabs.length) { m.querySelector('[data-body]').innerHTML = '<div style="color:#b39d7e">正在向那一組讀取設定…（那一組要在遊戲畫面裡；約 20 秒）</div>'; if (!pending) push({ scan: 1 }); return; }
        if (!force && cfg.t === seenT) return;
        if (!force && m.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return;   // 你正在輸入就先不重畫
        seenT = cfg.t; pending = 0; if (tab >= cfg.tabs.length) tab = 0;
        m.querySelector('[data-t]').textContent = hm24(cfg.t) + ' 讀的';
        m.querySelector('[data-res]').innerHTML = (cfg.res || []).map(r => `<div style="color:${r[0] === '✓' ? '#9be65c' : '#ff5f48'}">${esc(r)}</div>`).join('');
        { const sp = n => String(n).split(/\s*\/\s*/), g0 = sp(cfg.tabs[tab].name)[0], GR = [...new Set(cfg.tabs.map(t => sp(t.name)[0]))], sub = cfg.tabs.map((t, n) => [n, sp(t.name)]).filter(x => x[1][0] === g0); m.querySelector('[data-tabs]').innerHTML = `<div class="g11" style="--c:${GR.length}">${GR.map(g => `<button class="pb ${g === g0 ? 'pri' : ''}" data-tab="${cfg.tabs.findIndex(t => sp(t.name)[0] === g)}">${esc(g.replace(/設定$/, ''))}</button>`).join('')}</div>${sub.length > 1 ? `<div class="g11 s" style="--c:${Math.min(3, sub.length)}">${sub.map(([n, a]) => `<button class="pb sm ${n === tab ? 'pri' : ''}" data-tab="${n}">${esc(a[1] || a[0])}</button>`).join('')}</div>` : ''}`; }
        let sec = null, row = null, html = '';
        cfg.tabs[tab].items.forEach(it => {
          if (it.sec !== sec) { if (row !== null) html += '</div>'; row = null; sec = it.sec; html += `<h3>${esc(sec || '')}</h3>`; }
          if (it.r !== row) { if (row !== null) html += '</div>'; row = it.r; html += `<div class="cr11">` + (it.rl ? `<b>${esc(it.rl)}</b>` : ''); }
          const dis = it.dis ? 'disabled' : '', tx = t => t ? `<span style="color:${it.dis ? '#b39d7e' : '#cdbda4'}">${esc(t)}</span>` : '';
          html += it.k === 'N' ? `${tx(it.pre)}<input data-i="${it.i}" type="number" value="${esc(it.v)}" ${dis} inputmode="numeric" class="in11" style="width:72px">${tx(it.post)}`
            : it.k === 'C' ? `<label class="ck11"><input data-i="${it.i}" type="checkbox" ${it.v ? 'checked' : ''} ${dis}>${tx(it.label)}</label>`
            : it.k === 'S' ? `${tx(it.pre)}<select data-i="${it.i}" ${dis} class="in11">${(it.opts || []).map(o => `<option ${o === it.v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>${tx(it.post)}`
            : `<button class="pb sm ${it.v ? 'pri' : ''}" data-i="${it.i}" ${dis}>${esc(it.label)}</button>`;
        });
        m.querySelector('[data-body]').innerHTML = (html ? html + '</div>' : '') || '<div style="color:#b39d7e">這一頁沒有可以改的選項</div>';
        m.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = +b.dataset.tab; draw(true); });
        m.querySelectorAll('[data-body] [data-i]').forEach(el => { const it = cfg.tabs[tab].items.find(x => x.i === +el.dataset.i), send = v => push({ tab: cfg.tabs[tab].name, i: it.i, k: it.k, label: it.label, v });
          if (it.k === 'T') el.onclick = () => send(!it.v); else if (it.k === 'C') el.onchange = () => send(el.checked); else el.onchange = () => send(el.value); });
      };
      m.querySelector('[data-x]').onclick = () => m.remove();
      m.querySelector('[data-scan]').onclick = () => push({ scan: 1 });
      const tmc = _si(() => { if (!m.isConnected) { clearInterval(tmc); return; } draw(false); }, 1500); draw(true);
    };
    let lastPaint = 0;
    const evtMaps = () => { const out = {};   // 每隻的建議地圖：同職業最近 7 天實測經驗／時最高、防禦夠、掛滿 1 小時
      const clsOf = i => (((GM_getValue('st' + i, null) || {}).lv || '').match(/Lv\.\d+\s*(\S+)/) || [])[1];
      const pool = {}; for (let j = 1; j <= SLOTS; j++) { const c = clsOf(j); if (!c) continue; const e = earnBy(j, Date.now() - 7 * 864e5), M = pool[c] || (pool[c] = {}); for (const z in e) { const o = M[z] || (M[z] = { ms: 0, x: 0, g: 0 }); o.ms += e[z].ms; o.x += e[z].exp; o.g += e[z].gold; } }
      for (let i = 1; i <= SLOTS; i++) { const M = pool[clsOf(i)] || {}, ac = GM_getValue('ac' + i, null), cur = (GM_getValue('st' + i, null) || {}).zone;
        const b = Object.keys(M).filter(z => M[z].ms >= 3600e3 && ZONE_AC[z] != null && !AVOID.test(z) && (ac == null || ac <= ZONE_AC[z])).sort((a, c) => M[c].x / M[c].ms - M[a].x / M[a].ms)[0];
        out[i] = { cur, best: b || cur }; } return out; };
    const paintEvt = () => { const el = box.querySelector('#pcEvt'); if (!el) return; const E = GM_getValue('evtBoost', null), P = GM_getValue('evtPrev', null);
      if (E && E.st === 'ask' && Date.now() - E.t < 48 * 3600e3) { const M = evtMaps();
        el.innerHTML = `<div class="pc-card" style="border-color:#f2b04a;margin:8px 0"><b style="color:#f2b04a">🎉 加成活動：${esc(E.title)}</b><div style="font-size:12px;color:var(--mu);margin:4px 0">${esc(E.line)}</div>${Object.entries(M).map(([i, m]) => `<div style="font-size:13px">${esc(DEFAULTS[i - 1][1].replace(/^大嶼山/, ''))}：${esc(m.cur || '？')} ${m.best && m.best !== m.cur ? `→ <b style="color:#9be65c">${esc(m.best)}</b>` : '（維持，已經是最好的圖）'}</div>`).join('')}<div style="display:flex;gap:8px;margin-top:8px"><button class="pb pri" data-evt="ok">✅ 同意換圖</button><button class="pb" data-evt="no">✕ 不用</button></div><div style="font-size:12px;color:var(--mu);margin-top:4px">依同職業最近 7 天實測「經驗／小時」挑圖，只挑防禦夠的。換過去後這裡會出現「換回原本的圖」。</div></div>`; }
      else if (P && P.maps) el.innerHTML = `<div class="pc-card" style="margin:8px 0"><b style="color:#f2b04a">🎉 活動換圖中</b>（${new Date(P.t).toLocaleString()} 換的）<div style="margin-top:6px"><button class="pb" data-evt="back">↩ 活動結束，換回原本的圖</button> <button class="pb sm" data-evt="keep">不用換回</button></div></div>`;
      else el.innerHTML = '';
      el.querySelectorAll('[data-evt]').forEach(b => b.onclick = () => { const a = b.dataset.evt, E2 = GM_getValue('evtBoost', null);
        if (a === 'ok') { const M = evtMaps(), prev = {}; for (const i in M) { if (M[i].best && M[i].best !== M[i].cur) { prev[i] = GM_getValue('home' + i, '') || M[i].cur; sendCmd(+i, { t: Date.now(), map: M[i].best }); GM_setValue('home' + i, M[i].best); } } GM_setValue('evtPrev', { t: Date.now(), maps: prev }); if (E2) { E2.st = 'done'; GM_setValue('evtBoost', E2); } toast(Object.keys(prev).length ? `已送出：${Object.keys(prev).length} 隻換圖` : '每隻都已經在最好的圖'); }
        if (a === 'no' && E2) { E2.st = 'no'; GM_setValue('evtBoost', E2); }
        if (a === 'back') { const P2 = GM_getValue('evtPrev', null) || {}; for (const i in P2.maps || {}) { if (P2.maps[i]) { sendCmd(+i, { t: Date.now(), map: P2.maps[i] }); GM_setValue('home' + i, P2.maps[i]); } } GM_setValue('evtPrev', null); toast('已送出：換回原本的圖'); }
        if (a === 'keep') GM_setValue('evtPrev', null);
        paintEvt(); }); };
    // 「要你處理」：一件一張卡，右邊直接有按鈕；按「知道了」今天就不再提醒
    const todoOff = () => { try { const o = JSON.parse(localStorage.getItem('pipiTodoOff') || '{}'); return o.d === new Date().toDateString() ? o.k || [] : []; } catch (e) { return []; } };
    const todoKey = t => t.replace(/[\d,.%]+/g, '').slice(0, 24);
    const todoCards = todo => { const off = todoOff(), L0 = todo.filter(t => !off.includes(todoKey(t))), G = [];
      L0.forEach(t => { const m = t.match(/^\[([^\]]+)\]\s*([^：]*)：([\s\S]*)$/) || [0, '', '', t], who = (m[2] || '').replace(/^大嶼山/, '') || m[1], g = G.find(x => x.msg === m[3]); if (g) { g.who.push(who); g.keys.push(todoKey(t)); } else G.push({ i: /^\d$/.test(m[1]) ? m[1] : '', tag: m[1], who: [who], msg: m[3], keys: [todoKey(t)] }); });
      G.forEach(g => { const i = g.who.length > 1 ? '' : g.i, m = g.msg; g.act = i && /待機|卡住|沒在回報/.test(m) ? ['rl:' + i, '重整這一組'] : i && /負重/.test(m) ? ['bag:' + i, '看背包'] : /到價/.test(g.tag) ? ['mkt:0', '看行情'] : /掛機設定要看一下/.test(m) ? ['set:0', '看設定'] : /沙漏/.test(m) ? ['sand:0', '看沙漏'] : /補給/.test(m) ? ['cost:0', '看補給'] : /隊/.test(g.tag) ? ['team:0', '看隊伍'] : null; }); window.__pipiTodoL = G; window.__pipiOff = todoOff; window.__pipiOffAdd = k => { try { const o = todoOff(); k.split('\u0001').forEach(x => o.push(x)); localStorage.setItem('pipiTodoOff', JSON.stringify({ d: new Date().toDateString(), k: o })); } catch (e) {} lastPaint = 0; paint(); }; window.__pipiFix = f => { const k = f.split(':')[0], n = f.split(':')[1], go = window.__pipiGo; if (k === 'rl') sendCmd(+n, { t: Date.now(), type: 'reload' }); else if (k === 'bag') openBag(+n); else if (k === 'sand') go('auto', 'sand'); else if (k === 'cost') go('earn', 'cost'); else if (k === 'mkt') go('log', 'mkt'); else if (k === 'set') go('auto', 'set'); else if (k === 'team') go('chars', 'team'); }; return '';
      const card = g => { const i = g.who.length > 1 ? '' : g.i, msg = g.msg, k = esc(g.keys.join('\u0001'));
        const a = i && /待機|卡住|沒在回報/.test(msg) ? ['rl:' + i, '重整這一組'] : i && /負重/.test(msg) ? ['bag:' + i, '看背包'] : /到價/.test(g.tag) ? ['mkt:0', '看行情'] : /掛機設定要看一下/.test(msg) ? ['set:0', '看設定'] : /沙漏/.test(msg) ? ['sand:0', '看沙漏'] : /補給/.test(msg) ? ['cost:0', '看補給'] : /隊/.test(g.tag) ? ['team:0', '看隊伍'] : null;
        return `<div class="v5t"><div class="m"><b>${esc(g.who.join('、'))}</b><small>${esc(msg)}</small></div>${a ? `<button class="pb pri" data-fix="${a[0]}">${a[1]}</button><button class="pb x" data-fix="off:${k}" aria-label="今天不再提醒這一件">✕</button>` : `<button class="pb" data-fix="off:${k}">知道了</button>`}</div>`; };
      return `<div class="v5tw"><div class="v5th"><b>要你處理　${G.length} 件</b></div>${(window.__pipiTodoAll ? G : G.slice(0, 2)).map(card).join('')}${G.length > 2 ? `<button class="v5tm" data-fix="more:0">${window.__pipiTodoAll ? '收起來' : `還有 ${G.length - 2} 件　›`}</button>` : ''}</div>`; };
    const paint = () => {
      if (!box.isConnected) { clearInterval(tm); return; }
      if (document.hidden && Date.now() - lastPaint < 30000) return;   // 省電：沒在看就 30 秒才更新一次
      lastPaint = Date.now(); paintEvt();
      const now = Date.now(); box.querySelector('#pcClock').textContent = new Date().toLocaleTimeString();
      { let g = 0; for (let i = 1; i <= SLOTS; i++) g += num((GM_getValue('st' + i, {}) || {}).gold); box.querySelector('#pcGold').textContent = '💰 5 隻合計 ' + g.toLocaleString(); }
      {   // 總覽：幾組在掛、今天淨賺、需要你處理的事
        let ok = 0, net = 0, manual = 0; const lk = linkState(), todo = [], t0 = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
        for (let i = 1; i <= SLOTS; i++) {
          const st = GM_getValue('st' + i, null), nm = (st && st.name) || DEFAULTS[i - 1][1], live = st && now - st.t < LIVE_MS;
          if (live && /✅/.test(st.state)) ok++;
          const sm = ((statsC(i) || {}).samples || []).filter(e => e[0] >= t0); for (let k = 1; k < sm.length; k++) { const d = sm[k][3] - sm[k - 1][3]; if (d < -20000) manual += -d; else net += d; }
          { const t6 = now - 6 * 3600000, E = ((statsC(i) || {}).ev || []).filter(e => e[0] >= t6); let sp = 0, gd = 0; E.forEach(e => { if (e[1] === 'spend') sp += e[3]; else if (e[1] === 'gold') gd += e[3]; });
            { const dk = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })(), r = (dayC(i) || {})[dk];
              if (r && r.fx >= 60 && (r.rs || 0) / r.fx > 0.25) todo.push(`[${i}] ${nm}：今天有 ${Math.round(r.rs / r.fx * 100)}% 的時間在原地回魔。可以把「補血 → 魔力不足時原地休息」的「回到 __% 再打」調低一點，法師可以開冥想術（用「🔧 全部角色一起改一個開關」搜「冥想術」）`); }
            if (i === 1 && GM_getValue('ptyAuto', false)) { const bd = +GM_getValue('ptyBad', 0); if (bd && Date.now() - bd > 10 * 60000) todo.push(`[隊伍] 已經 ${Math.round((Date.now() - bd) / 60000)} 分鐘沒有全員同一隊，自動修正沒成功。按隊伍區的「組隊」再試一次，或看「📜 紀錄」裡 👥 開頭的訊息`); }
            if (gd > 5000 && sp > gd * 0.4) todo.push(`[${i}] ${nm}：最近 6 小時補給／傳送花了 ${sp.toLocaleString()}，是打怪金幣 ${gd.toLocaleString()} 的 ${Math.round(sp / gd * 100)}%，這張圖對它可能太吃藥水`); }
          if (!live && (PAUSE || lk)) { /* 停止狀態、或整台電腦連不到：不是這一組的問題 */ } else if (!live) todo.push(`[${i}] ${nm}：視窗沒在回報（按卡片上的 🔄，或到那個視窗看一下）`);
          else {
            if (/待機|卡住/.test(st.state)) todo.push(`[${i}] ${nm}：${st.state}（按 🔄 重整這一組）`);
            if (parseInt(st.weight, 10) >= 45) todo.push(`[${i}] ${nm}：負重 ${st.weight}，要賣東西或存倉庫`);
            if (parseInt(st.food, 10) < 20) todo.push(`[${i}] ${nm}：飽食度 ${st.food}，身上沒食物`);
            { const pm = (st.pets || '').match(/(\d+)\/(\d+)/); if (pm && +pm[1] < +pm[2]) todo.push(`[${i}] ${nm}：寵物只出戰 ${pm[1]}/${pm[2]}（可能死掉了，腳本會自動補放；放不出來就是沒有可用的寵物）`); }
          }
        }
        { const tdS = new Date().toDateString(), SCF = GM_getValue('sandCfg', null) || {};   // 沙漏、天幣太少、補給異常也列進「要你處理」
          for (let i = 1; i <= SLOTS; i++) { const st = GM_getValue('st' + i, null), nm = (st && st.name) || DEFAULTS[i - 1][1], r = GM_getValue('sand' + i, null) || {}, sc = SCF[i] || {};
            const be = /^買箱子：/.test(r.err || ''), sp = sc.on && sc.buy !== false && r.stop === tdS;
            if (sc.on && r.d === tdS && r.err) todo.push(`[${i}] ${nm}：${be ? `沙漏箱沒買成（${r.err.replace(/^買箱子：/, '')}），${sp ? '今天先停止自動買，明天恢復' : `${r.nx > Date.now() ? new Date(r.nx).toTimeString().slice(0, 5) + ' ' : '等一下'}會自己再試`}` : `沙漏沒吃成（${r.err}），30 分鐘後會自己再試`}`);
            else if (sp) todo.push(`[${i}] ${nm}：今天買沙漏箱出了狀況，先停止自動買，明天恢復`);
            const g = st && now - st.t < LIVE_MS ? num(st.gold) : null; if (g != null && g < 300000) todo.push(`[${i}] ${nm}：天幣只剩 ${Math.round(g / 10000)} 萬，補藥水還夠，只是暫時買不了沙漏箱`); }
          { const PH = GM_getValue('pxHit', {}) || {}; (GM_getValue('pxWatch', []) || []).forEach(w => { const h = PH[pxKey(w)]; if (h && now - h.t < 864e5) todo.push(`[到價] ${w.n}：交易所現在${w.dir === 'buyGe' ? '有人用 ' + fmtN(h.p) + ' 收購' : '最低賣 ' + fmtN(h.p)}，你設的是${pxTxt(w)}`); }); }
          for (let i = 1; i <= SLOTS; i++) { const st = GM_getValue('st' + i, null), nm = (st && st.name) || DEFAULTS[i - 1][1]; cfgLint(i).out.filter(o => o[0] === 'bad').slice(0, 1).forEach(o => todo.push(`[${i}] ${nm}：掛機設定要看一下：${o[1]}`)); }
          (GM_getValue('supBad', []) || []).filter(x => x[3] && now - x[0] < 864e5).slice(0, 2).forEach(x => todo.push(`[${x[1]}] ${DEFAULTS[x[1] - 1][1]}：補給異常，已停掉自動補給。${String(x[2]).split('｜')[1] || ''}`)); }
        box.querySelector('#pcSum').innerHTML = (window.__pipiVer = `腳本 v${CORE_VERSION}${manual ? `｜今天你自己花掉 ${manual.toLocaleString()}（不算進淨賺）` : ''}`, '') +
          (PAUSE ? `<div style="margin-top:8px;padding:10px;border:1px solid #ff5f48;background:rgba(255,61,139,.10)"><b style="color:#ff5f48">⏸ 目前是「${PAUSE === 'hunt' ? '停止掛機' : '停止腳本'}」</b>　<span style="color:#cdbda4">${PAUSE === 'hunt' ? '角色都停手了，你可以進遊戲手動操作。' : '遊戲自己的掛機照跑，腳本不插手。'}</span><button id="pcResume" class="pb pri" style="display:flex;width:100%;margin-top:8px;min-height:46px;font-size:16px">▶ 全部開啟（5 組重新登入、繼續掛機）</button></div>` : '') +
          (lk ? `<div class="pc-lk"><b>${lk.s}</b><span>${esc(lk.d)}</span></div>` : '') +
          (() => { const d0 = new Date(new Date().setHours(0, 0, 0, 0)).getTime(), N = (GM_getValue('netLog', []) || []).filter(x => x[1] > d0); if (!N.length) return ''; const h = t => new Date(t).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }), sm = z => Math.round(N.filter(x => x[2] === z).reduce((a, x) => a + x[1] - Math.max(x[0], d0), 0) / 60000), n1 = N.filter(x => x[2] === 1).length, n0 = N.length - n1;
            return `<details class="pc-lkh"><summary>今天${n1 ? `斷網 ${n1} 次共 ${sm(1)} 分` : ''}${n1 && n0 ? '，' : ''}${n0 ? `睡著 ${n0} 次共 ${sm(0)} 分` : ''}</summary>${N.slice().reverse().map(x => `<div><b>${h(x[0])}～${h(x[1])}</b><span>${x[2] ? '斷網' : '電腦睡著或視窗暫停'}，${x[3].length === SLOTS ? '5 隻都有在掛機' : x[3].length ? '有在掛機：' + x[3].map(i => esc(DEFAULTS[i - 1][1].replace(/^大嶼山/, ''))).join('、') : '沒有掛機紀錄'}</span></div>`).join('')}</details>`; })() +
          todoCards(todo);
        const rs = box.querySelector('#pcResume'); if (rs) rs.onclick = () => GM_setValue('paused', false);
        box.querySelectorAll('#pcSum [data-fix]').forEach(b => b.onclick = () => { const f = b.dataset.fix, k = f.slice(0, f.indexOf(':')), n = f.slice(f.indexOf(':') + 1), go = window.__pipiGo || (() => {});
          if (k === 'rl') sendCmd(+n, { t: Date.now(), type: 'reload' }); else if (k === 'bag') openBag(+n); else if (k === 'sand') go('auto', 'sand'); else if (k === 'cost') go('earn', 'cost'); else if (k === 'mkt') go('log', 'mkt'); else if (k === 'set') go('auto', 'set'); else if (k === 'team') go('chars', 'team');
          else if (k === 'more') { window.__pipiTodoAll = !window.__pipiTodoAll; lastPaint = 0; paint(); }
          else if (k === 'off') { try { const o = todoOff(); n.split('\u0001').forEach(x => o.push(x)); localStorage.setItem('pipiTodoOff', JSON.stringify({ d: new Date().toDateString(), k: o })); } catch (e) {} lastPaint = 0; paint(); } });
      }
      for (let i = 1; i <= SLOTS; i++) {
        const st = GM_getValue('st' + i, null), c = sel[i], age = st ? now - st.t : Infinity, live = age < LIVE_MS, lk = live ? null : linkState();
        const state = !st ? '無資料' : !live ? (PAUSE ? '⏸ 已停止' : lk ? lk.s : `⚫ ${Math.round(age / 60000)} 分鐘沒回報`) : st.state;
        const warn = [parseInt(st && st.food, 10) < 20 ? '飽食過低' : '', parseInt(st && st.weight, 10) >= 50 ? '負重過高' : ''].filter(Boolean).join('、');
        c.style.borderColor = (!live && !lk) || /待機|卡住/.test(state) || warn ? '#ff5f48' : '';
        c.style.order = !live ? 0 : /待機|卡住/.test(state) ? 1 : warn || parseInt(st && st.weight, 10) >= 45 ? 2 : /✅/.test(state) ? 9 : 4;
        c.querySelector('[data-top]').innerHTML = `<div class="pc-hd"><span class="pc-no">${i}</span><span class="pc-nm">${esc(st && st.name || DEFAULTS[i - 1][1])}<span style="font-size:.7em;color:var(--mu);font-weight:400">（${esc(DEFAULTS[i - 1][0])}）</span></span><span class="pc-pill ${/✅/.test(state) ? 'ok' : ''}">${esc(state)}</span></div>` +
          `<div class="pc-meta">${esc(st && st.lv || '')}　📍 ${esc(st && st.zone || '？')}　${esc(st && st.exp || '')}</div>` + bar(st && st.hp, 'linear-gradient(90deg,#ff5f48,#ff7a3d)') + bar(st && st.mp, 'linear-gradient(90deg,#0066ff,#3ff0dc)') +
          `<div class="pc-st"><div><small>天幣</small>${esc(st && st.gold || '—')}</div>${(() => { const ac = GM_getValue('ac' + i, null), need = st && ZONE_AC[st.zone]; const bad = ac != null && need != null && ac > need; return `<div title="${need != null ? '這張圖建議防禦 ' + need : ''}"${bad ? ' style="border-bottom-color:#ff5f48;color:#ff5f48"' : ''}><small>防禦</small>${ac == null ? '—' : ac}${need != null ? `<span style="font-size:10px;color:${bad ? '#ff5f48' : '#b39d7e'}">／${need}</span>` : ''}</div>`; })()}<div><small>飽食</small>${esc(st && st.food || '—')}</div><div><small>負重</small>${esc(st && st.weight || '—')}</div><div><small>寵物</small>${esc(st && st.pets || '—')}</div></div>` + (warn ? `<div class="pc-warn">⚠ ${warn}（回血回魔停止）</div>` : parseInt(st && st.weight, 10) >= 45 ? '<div class="pc-warn" style="color:var(--ac)">⚠ 負重快到 50%，該整理背包了</div>' : '');
        { const pp = GM_getValue('pets' + i, null), et = (box._eta || {})[i];
          const dkT = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })(), rT = (dayC(i) || {})[dkT], use = rT && rT.fx >= 10 ? `⏱ 今天的時間：打怪 <b style="color:#9be65c">${Math.round((rT.fx - (rT.rs || 0) - (rT.tw || 0)) / rT.fx * 100)}%</b>｜回魔 <b style="color:${(rT.rs || 0) / rT.fx > .25 ? '#ff5f48' : '#f0e4cf'}">${Math.round((rT.rs || 0) / rT.fx * 100)}%</b>｜村莊 ${Math.round((rT.tw || 0) / rT.fx * 100)}%<br>` : '';
          const sug = (() => {   // 換圖建議：同職業 5 組最近 7 天的實測，換過去經驗多 15% 以上、天幣不少於 85% 才建議
            const st0 = st || {}, cz = st0.zone, cls = ((st0.lv || '').match(/Lv\.\d+\s*(\S+)/) || [])[1], ac = GM_getValue('ac' + i, null); if (!cz || !cls) return '';
            const P = box._sugP && Date.now() - box._sugP.t < 60000 ? box._sugP : (box._sugP = { t: Date.now(), d: {} }); let M = P.d[cls];
            if (!M) { M = P.d[cls] = {}; for (let j = 1; j <= SLOTS; j++) { const sj = GM_getValue('st' + j, null); if (!sj || ((sj.lv || '').match(/Lv\.\d+\s*(\S+)/) || [])[1] !== cls) continue; const e = earnBy(j, Date.now() - 7 * 864e5); for (const z in e) { const o = M[z] || (M[z] = { ms: 0, g: 0, x: 0 }); o.ms += e[z].ms; o.g += e[z].gold; o.x += e[z].exp; } } }
            const rate = z => M[z] && M[z].ms >= 2 * 3600e3 ? { x: M[z].x / (M[z].ms / 3600e3), g: M[z].g / (M[z].ms / 3600e3) } : null, cur = rate(cz); if (!cur || cur.x <= 0) return '';
            const best = Object.keys(M).filter(z => z !== cz && ZONE_AC[z] != null && !AVOID.test(z) && (ac == null || ac <= ZONE_AC[z])).map(z => [z, rate(z)]).filter(([, r]) => r && r.x > cur.x * 1.15 && r.g >= cur.g * 0.85).sort((a, b) => b[1].x - a[1].x)[0];
            if (!best) return ''; const [bz, br] = best, gd = cur.g ? Math.round((br.g - cur.g) / Math.abs(cur.g) * 100) : 0;
            return `💡 建議換到 <b style="color:#f2b04a">${esc(bz)}</b>：同職業實測經驗／時 <b style="color:#9be65c">+${Math.round((br.x - cur.x) / cur.x * 100)}%</b>，天幣／時 ${gd >= 0 ? '+' : ''}${gd}% <button class="pb sm pri" data-qm="${esc(bz)}" style="min-height:26px">換過去</button><br>`; })();
          c.querySelector('[data-extra]').innerHTML = sug + use + (et ? `⏫ ${esc(et)}` : '') + (pp && pp.list ? `${et ? '<br>' : ''}🐾 ${pp.list.length ? pp.list.map(x => esc(x[0]) + (x[1] ? ' ' + esc(x[1]) : '')).join('、') : '沒有寵物出戰'}（擁有 ${pp.own} 隻，${Math.round((now - pp.t) / 60000)} 分鐘前）` : ''); }
        // 一句話說明現在在做什麼
        const fd = st && st.feed || [], lastB = fd.filter(f => f[1] === '戰鬥').pop(), lastD = fd.filter(f => f[1] === '掉落').pop();
        let doing = '';
        if ((!st || !live) && PAUSE) doing = '⏸ 你按了停止，這一組現在由你手動操作；按上面的「▶ 全部開啟」恢復';
        else if (!live && lk) doing = lk.d;
        else if (!st || !live) { const ow = GM_getValue('own' + i, null), hbAge = ow ? Date.now() - ow.hb : 1e12; doing = hbAge < 60000 ? '🟠 視窗還開著、腳本活著，但流程卡住（4 分鐘內會自己重整）' : '⚫ 視窗沒有心跳：被關掉，或被瀏覽器凍結／休眠（要到電腦上點一下那個視窗）'; }
        else if (/回魔/.test(st.state)) doing = '💤 魔力不足，原地休息回魔中（ATS 還在跑，回滿會繼續打）';
        else if (/村莊/.test(st.state)) doing = '🏠 在村莊安全區，等待自動傳送回練功地圖';
        else if (/待機/.test(st.state)) doing = '⚠ 狩獵待機：ATS 沒在跑';
        else if (/卡住/.test(st.state)) doing = '❌ 流程卡住，等待自動重試';
        else if (/登入/.test(st.state)) doing = '⏳ 登入／選角色／啟動 ATS 中';
        else if (lastB && now - (lastB[3] || 0) < 15000) doing = '⚔ 戰鬥中：' + lastB[2];
        else if (lastD && now - (lastD[3] || 0) < 20000) { const k = lastD[2].match(/^(.+?)\s+給你\s+(.+)$/); doing = k ? `⚔ 戰鬥中，剛打倒「${k[1]}」拿到 ${k[2]}` : '⚔ 戰鬥中：' + lastD[2]; }
        else doing = '🚶 移動／找怪中';
        c.querySelector('[data-now]').textContent = doing;
        const cmd = GM_getValue('cmd' + i, null);
        if (c.dataset.ac !== String(GM_getValue('ac' + i, null)) && document.activeElement !== c.querySelector('[data-map]')) c._fill();
        { const ab = GM_getValue('ab' + i, null); c.querySelector('[data-ab-st]').innerHTML = ab && ab.maps ? `🔍 找最賺地圖中 ${ab.idx + 1}/${ab.maps.length}：${esc(ab.maps[ab.idx])}（這張還剩 ${Math.max(0, Math.round((ab.dur - (now - ab.start)) / 60000))} 分）　清單：${esc(ab.maps.join('、'))} <b data-abx style="color:#ff5f48;cursor:pointer">✕ 取消</b>` : ''; }
        { let h = []; try { h = JSON.parse(localStorage.getItem('pipiMapHist') || '[]'); } catch (e) {} const zc = (st && st.zone) || ''; h = h.filter(m => m !== zc && ZONE_AC[m] != null).slice(0, 3); c.querySelector('[data-quick]').innerHTML = h.length ? '<span class="pc-mu">最近去過：</span>' + h.map(m => `<button class="pb sm" data-qm="${esc(m)}">${esc(m)}</button>`).join('') : ''; }
        const hm0 = GM_getValue('home' + i, '');
        c.querySelector('[data-lvl]').innerHTML = (GM_getValue('lvmap' + i, []) || []).map(e => `<span style="display:inline-block;margin:2px 4px 0 0;padding:2px 6px;background:#241318">Lv.${e.lv} → ${esc(e.map)}${e.done ? ' ✓已換' : ''} <b data-dellv="${e.lv}" style="color:#ff5f48;cursor:pointer">✕</b></span>`).join('');
        c.querySelector('[data-home]').innerHTML = (GM_getValue('hold' + i, 0) ? '<div style="color:#f2b04a">🏠 已叫它停在村莊，不會自己傳回去 <b data-unhold style="color:#9be65c;cursor:pointer">▶ 繼續掛機</b></div>' : '') + (() => { const z = (st && st.zone) || '', okZ = z && ZONE_AC[z] != null && z !== hm0, sv = c.querySelector('[data-map]').value;
          const b1 = okZ ? ` <button data-sethome="${esc(z)}" class="pb sm" style="min-height:28px">📌 固定在目前地圖（${esc(z)}）</button>` : '', b2 = sv && sv !== hm0 && sv !== z ? ` <button data-sethome="${esc(sv)}" class="pb sm" style="min-height:28px">📌 只把「${esc(sv)}」設為固定（不傳送）</button>` : '';
          return (hm0 ? `📌 固定地圖：<b style="color:#f2b04a">${esc(hm0)}</b>（回村後自動回這裡） <b data-unhome style="color:#ff5f48;cursor:pointer">✕ 取消固定</b>` : '📌 沒有固定地圖：回村後依等級自動挑（降兩階）') + b1 + b2; })();
        c.querySelector('[data-cmd]').textContent = cmd && now - cmd.t < 10 * 60000 ? `指令：${cmd.type === 'reload' ? '重整這一組' : cmd.type === 'wh' ? '回村存倉庫' : cmd.type === 'town' ? '回村並停住' : '傳送到「' + cmd.map + '」'} — ${cmd.done === 'ok' ? '已完成' : cmd.done === 'fail' ? '失敗（清單找不到這張地圖）' : '等待執行…'}` : '';
        c.querySelector('[data-sched]').innerHTML = (GM_getValue('sched' + i, []) || []).map(e => `<span style="display:inline-block;margin:2px 4px 0 0;padding:2px 6px;background:#241318;border-radius:6px">${esc(e.hm)} → ${esc(e.map)} <b data-del="${esc(e.hm)}" style="color:#ff5f48;cursor:pointer">✕</b></span>`).join('');
        c.querySelector('[data-feed]').innerHTML = (st && st.feed || []).slice().reverse().map(f => `<div style="color:${f[1] === '掉落' ? '#f2b04a' : '#cdbda4'}"><span style="color:#b39d7e">${f[0]}</span> ${f[1] === '掉落' ? '🎁' : '⚔'} ${esc(f[2])}</div>`).join('') || '<span style="color:#b39d7e">（還沒有戰鬥／掉落訊息）</span>';
      }
    };
    let lootC = localStorage.getItem('pipiLootC') || '全部', lootS = localStorage.getItem('pipiLootS') || 'many';
    let earnH = 24, whQ = '', whS = localStorage.getItem('pipiWhS') || 'many', whC = localStorage.getItem('pipiWhC') || '全部';
    const MATS = new Set(CRAFTS.flatMap(r => r[5].map(m => m[0])));
    const paintEarn = () => {
      if (!box.isConnected) return;
      const since = Date.now() - earnH * 3600e3, rows = [], f = n => Math.round(n).toLocaleString();
      {   // 升級預估：用最近 60 分鐘的經驗% 變化推算
        box._eta = {}; const t1 = Date.now() - 3600e3;
        for (let i = 1; i <= SLOTS; i++) { const sm = ((statsGet(i) || {}).samples || []).filter(e => e[0] >= t1); if (sm.length < 5) continue;
          const a = sm[0], b = sm[sm.length - 1], hrs = (b[0] - a[0]) / 3600e3, gain = (b[1] - a[1]) * 100 + (b[2] - a[2]); if (hrs < 0.15 || gain <= 0) continue;
          const rate = gain / hrs, left = (100 - b[2]) / rate; box._eta[i] = `每小時 +${rate.toFixed(2)}% 經驗，照這個速度約 ${left < 1 ? Math.round(left * 60) + ' 分鐘' : left.toFixed(1) + ' 小時'}後升 Lv.${b[1] + 1}（推估）`; }
      }
      const pgN = box.dataset.pg || ''; if (!/^(who-day|who-cost|auto-auto)$/.test(pgN)) return;   /* 只畫正在看的那一頁 */
      if (pgN === 'auto-auto') whb: {   // 共用倉庫
        const el = box.querySelector('#pcWh'); if (el.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') break whb;
        const WS = { many: ['數量多→少', (a, b, it) => it[b] - it[a]], few: ['數量少→多', (a, b, it) => it[a] - it[b]], name: ['名稱', (a, b) => a.localeCompare(b, 'zh-Hant')] };
        let h = `<div class="fl"><input id="pcWhQ" class="pc-in" placeholder="找倉庫裡的物品" value="${esc(whQ)}"><select id="pcWhS" class="pc-sel">${Object.entries(WS).map(([k, v]) => `<option value="${k}" ${k === whS ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div><div class="v3-seg">${['全部', '製作材料', '其他'].map(c => `<button class="pb sm ${c === whC ? 'pri' : ''}" data-whc="${c}">${c}</button>`).join('')}</div>`;
        for (let i = 1; i <= SLOTS; i++) { const wi = GM_getValue('whInv' + i, null), ks = wi && wi.items ? Object.keys(wi.items).filter(k => (!whQ || k.includes(whQ)) && (whC === '全部' || (whC === '製作材料') === MATS.has(k))).sort((x, y) => WS[whS][1](x, y, wi.items)) : [];
          h += `<details class="lr" ${whQ && ks.length ? 'open' : ''}><summary class="lr-h"><div class="m"><b>${esc(DEFAULTS[i - 1][1].replace(/^大嶼山/, ''))}的倉庫</b><small>${wi ? new Date(wi.t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' 讀的' : '還沒讀過'}</small></div><div class="r"><b>${ks.length}</b><small>種</small></div></summary><div class="lr-d"><dl>${ks.map(k => `<dt data-whi="${esc(k)}">${esc(k)}${MATS.has(k) ? '<span class="v3-tag">製作材料</span>' : ''}</dt><dd>${f(wi.items[k])}</dd>`).join('') || '<dt>沒有符合的東西</dt><dd></dd>'}</dl></div></details>`; }
        el.innerHTML = h + '<button class="pb wide" id="pcWhR">重新讀 5 隻的倉庫</button><div class="hint">每個帳號的倉庫各自獨立，領出每種 30 天幣。點物品名稱可以看能拿去做什麼。</div>';
        el.querySelectorAll('[data-whc]').forEach(b => b.onclick = () => { whC = b.dataset.whc; localStorage.setItem('pipiWhC', whC); paintEarn(); });
        el.querySelector('#pcWhQ').oninput = e => { whQ = e.target.value.trim(); clearTimeout(el._t); el._t = _st(() => { if (!_cmpIn(el)) paintEarn(); }, 500); };
        el.querySelector('#pcWhS').onchange = e => { whS = e.target.value; localStorage.setItem('pipiWhS', whS); e.target.blur(); paintEarn(); };
        el.querySelector('#pcWhR').onclick = () => { for (let i = 1; i <= SLOTS; i++) GM_setValue('whReadq' + i, Date.now()); toast('已送出：5 隻會回村讀倉庫（約 1 分鐘）再回去掛機'); };
        el.querySelectorAll('[data-whi]').forEach(d => d.onclick = () => { const n = d.dataset.whi, use = CRAFTS.filter(r => r[5].some(m => m[0] === n)).map(r => `${r[2]}（${r[1]}，每批 ${r[5].find(m => m[0] === n)[1]}）`); toast(use.length ? `${n} 可以拿去做：` + use.slice(0, 8).join('、') + (use.length > 8 ? '…' : '') : `${n}：目前的配方都用不到`); });
      }
      if (pgN === 'auto-auto') return; const td = '';
      box.querySelector('#pcEarn').innerHTML = `<div data-es="cost"><div class="v3-seg">${[24, 168].map(h => `<button data-eh="${h}" class="pb sm ${h === earnH ? 'pri' : ''}">${h === 168 ? '最近 7 天' : '最近 24 小時'}</button>`).join('')}</div>` +
        (() => {   // 補給檢查：每隻現在的補給清單＋最近 24 小時每一筆自動購買
          const B = (GM_getValue('supBad', []) || []).filter(x => Date.now() - x[0] < 3 * 864e5); let h = '';
          for (let i = 1; i <= SLOTS; i++) { const C = GM_getValue('supCfg' + i, null), buys = ((statsGet(i) || {}).ev || []).filter(e => e[1] === 'spend' && e[2] === '自動補給' && Date.now() - e[0] < 864e5);
            const agg = {}; let tot = 0; buys.forEach(e => { const k = String(e[4] || '').replace(/×\d+$/, '') || '（沒記到品名）', q = +(String(e[4] || '').match(/×(\d+)$/) || [])[1] || 0; const a = agg[k] || (agg[k] = [0, 0, 0]); a[0] += q; a[1] += e[3]; a[2]++; tot += e[3]; });
            h += `<details class="lr"><summary class="lr-h"><div class="m"><b>${esc(DEFAULTS[i - 1][1].replace(/^大嶼山/, ''))}</b><small>${C ? (C.on === false ? '<span style="color:#ff5f48">自動補給已關閉</span>' : `清單有 ${Object.keys(C.items || {}).length} 樣`) : '清單還沒讀到'}</small></div><div class="r"><b style="color:${tot > 100000 ? '#ff5f48' : '#fff'}">${f(tot)}</b><small>天幣</small></div></summary><div class="lr-d"><dl>${C ? Object.entries(C.items || {}).map(([n, v]) => `<dt>${esc(n)}</dt><dd>少於 ${v[0]} 補到 ${v[1]}${v[2] ? `，一個 ${f(v[2])}` : ''}</dd>`).join('') : ''}${Object.entries(agg).sort((a, b) => b[1][1] - a[1][1]).map(([n, a]) => `<dt>買了 ${esc(n)}</dt><dd>${a[0] ? f(a[0]) + ' 個，' : ''}${f(a[1])}</dd>`).join('')}</dl>${C ? `<button class="pb" data-supon="${i}">重新打開自動補給</button>` : ''}</div></details>`; }
          return `<h3>有沒有亂買</h3>${B.length ? B.slice(0, 8).map(x => `<div class="lr"><div class="lr-h"><div class="m"><b style="color:${x[3] ? '#ff5f48' : '#f2b04a'}">${esc(x[2])}</b><small>${new Date(x[0]).toLocaleString('zh-TW')}　${x[3] ? '已停掉自動補給' : '已自動修正'}</small></div></div></div>`).join('') : '<div class="good">最近 3 天沒有異常購買</div>'}<h3>每隻的補給清單（最近 24 小時花費）</h3>${h}<details class="pc-more"><summary>檢查規則</summary><div class="hint">強化綠色藥水只能補到 5 個，會加速術的不准買。買超過清單或買清單外的東西，會自動修正並通知手機。單筆超過 20,000、或 1 小時合計超過 100,000 天幣，會直接停掉自動補給，你確認後再按「重新打開」。</div></details>`; })() +
        (() => {   // 補給成本排行：每小時花多少、占打怪收入幾 %
          const R = []; for (let i = 1; i <= SLOTS; i++) { const e = earnBy(i, since); let ms = 0, gd = 0; for (const z in e) { ms += e[z].ms; } if (ms < 1800e3) continue; const ev = ((statsGet(i) || {}).ev || []).filter(x => x[0] >= since);
            let sup = 0, tp = 0, mg = 0; ev.forEach(x => { if (x[1] === 'spend') { if (x[2] === '自動補給') sup += x[3]; else tp += x[3]; } else if (x[1] === 'gold') mg += x[3]; }); gd = mg;
            const h = ms / 3600e3, A = GM_getValue('potAdj' + i, null); R.push({ i, h, sup: sup / h, tp: tp / h, pct: gd > 0 ? (sup + tp) / gd * 100 : null, A }); }
          if (!R.length) return '';
          R.sort((a, b) => (b.sup + b.tp) - (a.sup + a.tp));
          return `<h3>補給和傳送占收入多少</h3>${R.map(r => `<details class="lr"><summary class="lr-h"><div class="m"><b>${esc(DEFAULTS[r.i - 1][1].replace(/^大嶼山/, ''))}</b><small>每小時補給 ${f(r.sup)}・傳送 ${f(r.tp)}</small></div><div class="r"><b style="color:${r.pct == null ? '#b39d7e' : r.pct > 30 ? '#ff5f48' : r.pct > 15 ? '#f2b04a' : '#9be65c'}">${r.pct == null ? '—' : Math.round(r.pct) + '%'}</b><small>占打怪收入</small></div></summary><div class="lr-d"><dl>${r.A && r.A.a && r.A.a.length ? r.A.a.map(a => `<dt>${esc(a[0])}</dt><dd>每小時用 ${f(a[3])}，少於 ${f(a[1])} 補到 ${f(a[2])}</dd>`).join('') : '<dt>還沒有用量資料</dt><dd></dd>'}</dl></div></details>`).join('')}<div class="ck"><label style="margin-left:6px;cursor:pointer"><input type="checkbox" id="pcPotAuto" ${GM_getValue('potAuto', true) !== false ? 'checked' : ''}> 依實際用量自動調整紅色藥水、銀箭的補給量</label></div><div class="hint">超過 30% 代表這張圖太吃藥或常傳送，可以考慮換低一階的圖。</div>`; })() +
        (pgN === 'who-cost' ? () => '</div>' : () => {   // 戰利品：這段期間合計＋每天一筆；「清除」只是從現在重新算起（lootFrom），不動各視窗的原始資料
          const from0 = GM_getValue('lootFrom', 0) || 0;
          const range = (fromT, toT) => { const all = {}, per = []; let gold = 0;
            for (let i = 1; i <= SLOTS; i++) { const ev = ((statsGet(i) || {}).ev || []).filter(e => e[0] >= Math.max(fromT, from0) && e[0] < toT); const lo = {}; let g = 0; ev.forEach(e => { if (e[1] === 'loot' && !BADLOOT.test(String(e[2]))) lo[e[2]] = (lo[e[2]] || 0) + e[3]; else if (e[1] === 'gold') g += e[3]; }); gold += g; const ks = Object.keys(lo).sort((x, y) => lo[y] - lo[x]); ks.forEach(k => all[k] = (all[k] || 0) + lo[k]); per.push(`<div style="margin-top:3px"><b style="color:#cdbda4">${esc(DEFAULTS[i - 1][1])}</b>　金幣 <b style="color:#9be65c">${f(g)}</b>${ks.length ? '　' + ks.map(k => `${esc(k)}×${f(lo[k])}`).join('、') : ''}</div>`); }
            return { all, gold, per, ak: Object.keys(all).sort((x, y) => all[y] - all[x]) }; };
          const items = r => { if (!r.ak.length) return '<div style="color:#b39d7e">沒有記到物品</div>';
            const M = GM_getValue('market', null), val = mktNet;
            const LS = { many: ['數量多→少', (a, b) => r.all[b] - r.all[a]], val: ['估價高→低', (a, b) => val(b) * r.all[b] - val(a) * r.all[a]], name: ['名稱', (a, b) => a.localeCompare(b, 'zh-Hant')] };
            let ks = r.ak.filter(k => !BADLOOT.test(k)); if (lootC === '製作材料') ks = ks.filter(k => MATS.has(k)); else if (lootC === '其他') ks = ks.filter(k => !MATS.has(k)); ks.sort((LS[lootS] || LS.many)[1]);
            return `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">${['全部', '製作材料', '其他'].map(c => `<button class="pb sm ${c === lootC ? 'pri' : ''}" data-lootc="${c}">${c}</button>`).join('')}<select id="pcLootS" class="pc-sel" style="max-width:130px;min-height:30px">${Object.entries(LS).map(([k, v]) => `<option value="${k}" ${k === lootS ? 'selected' : ''}>${v[0]}</option>`).join('')}</select><span style="font-size:12px;color:#b39d7e">點物品看行情和用途</span></div><div style="columns:3 150px;margin-top:4px">${ks.map(k => `<div data-lootk="${esc(k)}" style="cursor:pointer">${esc(k)} <b style="color:#9be65c">×${f(r.all[k])}</b>${val(k) ? `<span style="color:#b39d7e;font-size:11px"> ≈${f(val(k) * r.all[k])}</span>` : ''}</div>`).join('')}</div>`; };
          const now = Date.now(), R = range(since, now + 1), wk = '日一二三四五六', days = [];
          for (let d = 0; d < 7; d++) { const st = new Date(); st.setHours(0, 0, 0, 0); st.setDate(st.getDate() - d); const t0 = st.getTime(), r = range(t0, t0 + 864e5); if (!r.gold && !r.ak.length) continue;
            days.push(`<details style="margin-top:4px;border-top:1px solid #241318;padding-top:4px"><summary style="cursor:pointer"><b>${st.getMonth() + 1}/${st.getDate()}（${wk[st.getDay()]}）${d === 0 ? ' 今天' : ''}</b>　金幣 <b style="color:#9be65c">${f(r.gold)}</b>　物品 ${r.ak.length} 種 ${f(r.ak.reduce((x, k) => x + r.all[k], 0))} 個</summary>${items(r)}<div style="margin-top:4px;color:#b39d7e">各角色：</div>${r.per.join('')}</details>`); }
          const led = (() => {   // 每日結算
            const days = new Set(), P = []; for (let i = 1; i <= SLOTS; i++) { const D = GM_getValue('day' + i, {}) || {}; P.push(D); Object.keys(D).forEach(k => days.add(k)); }
            const ks = [...days].sort().reverse().slice(0, 30); if (!ks.length) return '<div style="margin-top:12px"><b style="color:#f2b04a">🧾 每日結算</b><div style="color:#b39d7e">從今天開始記，明天起這裡會一天一筆</div></div>';
            const wkd = '日一二三四五六', sg = v => `<b style="color:${v >= 0 ? '#9be65c' : '#ff5f48'}">${v >= 0 ? '+' : ''}${f(v)}</b>`;
            const rows = ks.map(k => { let net = 0, dth = 0, mins = 0, mgT = 0, slT = 0, spT = 0, ofT = 0, oT = 0, has = 0, manT = 0; const ups = [], per = [];
              P.forEach((D, n) => { const r = D[k]; if (!r) return; const mn = r.man != null ? r.man : manualOf(n + 1, ...dayRange(k)); manT += mn; const g = (r.g1 || 0) - (r.g0 || 0) + mn; net += g; dth += r.d || 0; mins += r.m || 0; const oth = r.mg != null ? (r.g1 - r.gm0) + mn - r.mg - (r.sl || 0) - (r.of || 0) + (r.sp || 0) : 0; if (r.mg != null) { has = 1; mgT += r.mg; slT += r.sl || 0; spT += r.sp || 0; ofT += r.of || 0; oT += oth; } if (r.lv1 > r.lv0) ups.push(`${esc(DEFAULTS[n][1].replace(/^大嶼山/, ''))} ${r.lv0}→${r.lv1}`);
                per.push(`<div class="pr"><div><b>${esc(DEFAULTS[n][1].replace(/^大嶼山/, ''))}</b>${sg(g)}</div><small>Lv.${r.lv0}（${(+r.e0).toFixed(1)}%）→ Lv.${r.lv1}（${(+r.e1).toFixed(1)}%）${r.d ? `・<span style="color:#ff5f48">死亡 ${r.d} 次</span>` : ''}</small>${r.fx ? `<small>時間：打怪 ${Math.round((r.fx - (r.rs || 0) - (r.tw || 0)) / r.fx * 100)}%・回魔 ${Math.round((r.rs || 0) / r.fx * 100)}%・村莊 ${Math.round((r.tw || 0) / r.fx * 100)}%</small>` : ''}${r.z ? `<small>${esc(r.z)}</small>` : ''}</div>`); });
              const dt = new Date(k + 'T00:00:00');
              return `<details class="lr"><summary class="lr-h"><div class="m"><b>${dt.getMonth() + 1}/${dt.getDate()}（${wkd[dt.getDay()]}）</b><small>${ups.length ? ups.length + ' 隻升級' : '沒有升級'}${dth ? `・<span style="color:#ff5f48">死亡 ${dth} 次</span>` : ''}</small></div><div class="r">${sg(net)}<small>淨賺</small></div></summary><div class="lr-d"><dl>${has ? `<dt>打怪金幣</dt><dd>+${f(mgT)}</dd><dt>自動賣東西</dt><dd>+${f(slT)}</dd><dt>補給和傳送</dt><dd>−${f(spT)}</dd><dt>對不上的差額</dt><dd>${oT >= 0 ? '+' : ''}${f(oT)}</dd>` : ''}${manT ? `<dt>你自己花掉（不算進淨賺）</dt><dd>${f(manT)}</dd>` : ''}<dt>5 隻共掛</dt><dd>${(mins / 60).toFixed(1)} 小時</dd></dl>${per.join('')}</div></details>`; }).slice(0, lim('pcEarn', 'd', 7)).join('') + moreB('pcEarn', ks.length);
            return `<h3>每天淨賺（點一天看明細）</h3>${rows}<details class="pc-more"><summary>這些數字怎麼算</summary><div class="hint">淨賺＝當天最後的天幣減掉一開始的天幣，再把你自己買東西花掉的錢（一分鐘內少超過 2 萬的）加回去，只看掛機本身賺多少。「對不上的差額」照理接近 0：一直是很大的負數，代表打怪金幣被多算；很大的正數，代表有收入沒記到。只算遊戲視窗開著時的數字。</div></details>`;
          })();
          const sold = (() => { const o = {}; let tot = 0; for (let i = 1; i <= SLOTS; i++) ((statsGet(i) || {}).ev || []).forEach(e => { if (e[1] !== 'sell' || e[0] < since) return; const r = o[e[2]] || (o[e[2]] = [0, 0]); r[0] += e[4] || 1; r[1] += e[3]; tot += e[3]; });
            const ks = Object.keys(o).sort((x, y) => o[y][1] - o[x][1]);
            return `<h3>自動賣掉的東西</h3><div class="v3-seg">${[24, 168].map(h => `<button data-eh="${h}" class="pb sm ${h === earnH ? 'pri' : ''}">${h === 168 ? '最近 7 天' : '最近 24 小時'}</button>`).join('')}</div>${ks.length ? `<div class="good">一共賣了 ${f(tot)} 天幣</div>` + ks.slice(0, lim('sold', earnH, 8)).map(k => `<div class="lr"><div class="lr-h"><div class="m"><b>${esc(k)}</b><small>${f(o[k][0])} 個，一個 ${f(o[k][1] / o[k][0])}</small></div><div class="r"><b style="color:#9be65c">+${f(o[k][1])}</b></div></div></div>`).join('') + moreB('sold', ks.length) : '<div class="none">這段期間沒有賣東西</div>'}`; })();
          return `</div><div data-es="day">${led}${sold}</div>`;
        })();
      box.querySelectorAll('[data-eh]').forEach(b => b.onclick = () => { earnH = +b.dataset.eh; paintEarn(); });
      box.querySelectorAll('[data-lootc]').forEach(b => b.onclick = () => { lootC = b.dataset.lootc; localStorage.setItem('pipiLootC', lootC); paintEarn(); });
      { const ls = box.querySelector('#pcLootS'); if (ls) ls.onchange = e => { lootS = e.target.value; localStorage.setItem('pipiLootS', lootS); paintEarn(); }; }
      box.querySelectorAll('[data-lootk]').forEach(d => d.onclick = () => { const n = d.dataset.lootk, M = GM_getValue('market', null), b = M && M.buy[n], sl = M && M.sell[n], use = [...new Set(CRAFTS.filter(r => r[5].some(m => m[0] === n)).map(r => r[2]))];
        toast(`${n}｜${b ? '有人收購 ' + f(b[0]) + '（實拿 ' + f(b[0] * 0.9) + '）' : '沒人收購'}｜${sl ? '別人賣 ' + f(sl[0]) : '沒人在賣'}｜${use.length ? '可以做：' + use.slice(0, 6).join('、') + (use.length > 6 ? '…' : '') : '配方用不到'}`); });
      { const q = box.querySelector('#pcMktQ'); if (q) q.onclick = () => { GM_setValue('mktq', Date.now()); toast('已送出：1～2 分鐘內會由一隻角色去讀交易所（只看不買賣）'); _st(paintEarn, 300); };
        box.querySelectorAll('[data-supon]').forEach(b => b.onclick = () => { GM_setValue('supOn' + b.dataset.supon, Date.now()); toast('已送出：重新打開這一組的原地自動補給'); });
        const pa = box.querySelector('#pcPotAuto'); if (pa) pa.onchange = e => { GM_setValue('potAuto', e.target.checked); toast(e.target.checked ? '自動調整補給量：開' : '自動調整補給量：關（照固定值）'); }; }
      const lc = box.querySelector('#pcLootClr'); if (lc) lc.onclick = () => { if (lc.dataset.sure) { GM_setValue('lootFrom', Date.now()); paintEarn(); } else { lc.dataset.sure = 1; lc.textContent = '再按一次確定清除'; lc.style.background = '#c4124a'; } };
    };
    _si(() => { if ((box.querySelector('#pcLootClr') || {dataset:{}}).dataset.sure) return; paintEarn(); }, 30000); paintEarn();
    // 設定：自動存倉庫
    let incSup = false;
    // 掛機設定依職業統一：同職業的角色選一隻當標準，其他隻照抄（只抄「同一個位置、同一個名稱」的選項，對不上的跳過）
    { const el = box.querySelector('#pcCopy'), SKIPT = { test: n => /^自動(販賣|販售|補給)/.test(n) }, CLS0 = ['妖精', '法師', '法師', '妖精', '法師'], S = {};
      const clsOf = i => { const st = GM_getValue('st' + i, null), m = st && st.lv && String(st.lv).match(/Lv\.\d+\s*(\S+)/); return (m && m[1]) || CLS0[i - 1] || '其他'; };
      const vtx = v => v === true ? '開' : v === false ? '關' : (v === '' ? '（空）' : v);
      const calc = g => { const A = GM_getValue('cfg' + g.src, null); if (!A || !A.tabs || A.t < g.askT) return null; const out = {};
        for (const j of g.mem.filter(x => x !== g.src)) { const B = GM_getValue('cfg' + j, null); if (!B || !B.tabs || B.t < g.askT) return null; const L = [];
          A.tabs.forEach(ta => { if (SKIPT.test(ta.name)) return; const tb = B.tabs.find(x => x.name === ta.name); if (!tb) return;
            ta.items.forEach(a => { const b = tb.items.find(x => x.i === a.i); if (!b || b.k !== a.k || b.dis || a.dis || (b.label || '') !== (a.label || '') || (b.rl || '') !== (a.rl || '') || String(b.v) === String(a.v)) return; if (a.k === 'S' && !(b.opts || []).includes(a.v)) return;
              const nm = [a.sec, a.rl && a.rl.length < 16 ? a.rl : '', (a.pre || '') + (a.k === 'N' || a.k === 'S' ? '＿' : (a.label || '').slice(0, 20)) + (a.post || '')].filter(Boolean).join('｜');
              L.push({ tab: ta.name, i: a.i, k: a.k, label: a.label, v: a.v, show: `${ta.name}｜${nm}：${vtx(b.v)} → ${vtx(a.v)}` }); }); });
          out[j] = L; } return out; };
      const paintCopy = () => {
        if (el.contains(document.activeElement) && /SELECT|INPUT/.test(document.activeElement.tagName)) return;
        const groups = {}; for (let i = 1; i <= SLOTS; i++) { const c = clsOf(i); (groups[c] = groups[c] || []).push(i); }
        let h = '<div style="color:var(--mu);font-size:12px;margin-top:4px">同職業選一隻當標準，其他隻的補血、戰鬥、狩獵、寵物、高寵設定照它的改。只抄兩邊「同一個位置、同一個名稱」的選項，對不上的（例如沒學那個魔法）會跳過。販售清單不在這裡（那個 5 組本來就共用）。</div><div style="color:var(--mu);font-size:12px;margin-top:4px">自動補給清單不會跟著抄（以前是照位置抄，清單順序不同會把數字抄到別的物品上）；強化綠色藥水由腳本自己管：每隻補到 5 個，學會加速術就移除。</div>';
        Object.keys(groups).forEach(c => { const mem = groups[c], g = S[c] = S[c] || { src: mem[0], askT: 0, diffs: null, msg: '' }; g.mem = mem; if (!mem.includes(g.src)) g.src = mem[0];
          if (g.askT && !g.diffs) { g.diffs = calc(g); if (!g.diffs && Date.now() - g.askT > 150000) { g.msg = '✗ 等太久沒讀到（那幾組要在遊戲畫面裡），請再按一次'; g.askT = 0; } }
          h += `<div style="margin-top:12px;border-top:1px solid var(--bd);padding-top:10px"><b style="font-size:15px">${esc(c)}</b>　<span style="color:var(--mu)">${mem.map(i => esc(DEFAULTS[i - 1][1].replace(/^大嶼山/, ''))).join('、')}</span>`;
          if (mem.length < 2) { h += '<div style="color:var(--mu);margin-top:4px">這個職業只有一隻，不用統一</div></div>'; return; }
          h += `<div class="pc-row" style="margin-top:6px">以 <select data-src="${esc(c)}" class="pc-sel" style="min-height:32px">${mem.map(i => `<option value="${i}" ${g.src === i ? 'selected' : ''}>${esc(DEFAULTS[i - 1][1])}</option>`).join('')}</select> 為準　<button data-go="${esc(c)}" class="pb">① 讀取並比較</button></div><div style="color:var(--ac);margin-top:4px">${g.askT && !g.diffs ? '⏳ 正在讀取這幾隻的設定（每隻約 20 秒）…' : esc(g.msg)}</div>`;
          if (g.diffs) for (const j of Object.keys(g.diffs)) { const L = g.diffs[j]; h += `<details style="margin-top:6px" open><summary style="cursor:pointer"><b>${esc(DEFAULTS[j - 1][1])}</b>　${L.length ? `有 ${L.length} 項跟標準不一樣` : '<span style="color:#9be65c">✓ 已經一樣</span>'}</summary>${L.map(x => `<div style="font-size:12px;color:#cdbda4;padding:1px 0">${esc(x.show)}</div>`).join('')}${L.length ? `<button data-apply="${esc(c)}|${j}" class="pb pri sm" style="margin-top:6px">② 把這 ${L.length} 項改成跟標準一樣</button>` : ''}</details>`; }
          h += '</div>'; });
        el.innerHTML = h;
        (el.querySelector('#pcIncSup') || {}).onchange = e => { incSup = e.target.checked; Object.values(S).forEach(g => { g.diffs = null; g.askT = 0; g.msg = ''; }); paintCopy(); };
        el.querySelectorAll('[data-src]').forEach(se => se.onchange = () => { const g = S[se.dataset.src]; g.src = +se.value; g.diffs = null; g.askT = 0; g.msg = ''; paintCopy(); });
        el.querySelectorAll('[data-go]').forEach(bn => bn.onclick = () => { const g = S[bn.dataset.go]; g.msg = ''; g.diffs = null; g.askT = Date.now(); g.mem.forEach(j => { const q = GM_getValue('cfgq' + j, []) || []; q.push({ scan: 1 }); GM_setValue('cfgq' + j, q); }); paintCopy(); });
        el.querySelectorAll('[data-apply]').forEach(bn => bn.onclick = () => { const [c, js] = bn.dataset.apply.split('|'), j = +js, g = S[c], L = g.diffs[j]; if (!bn.dataset.sure) { bn.dataset.sure = 1; bn.textContent = '再按一次確定套用'; return; }
          const q = GM_getValue('cfgq' + j, []) || []; L.forEach(x => q.push({ tab: x.tab, i: x.i, k: x.k, label: x.label, v: x.v })); q.push({ scan: 1 }); GM_setValue('cfgq' + j, q); g.msg = `已送出 ${L.length} 項到 ${DEFAULTS[j - 1][1]}，約 ${Math.ceil(L.length * 1.5 + 25)} 秒後再按「① 讀取並比較」確認有沒有都改到`; delete g.diffs[j]; paintCopy(); });
      };
      _si(() => { if (!box.isConnected || el.querySelector('[data-sure]')) return; if (Object.values(S).some(g => g.askT && !g.diffs)) paintCopy(); }, 3000); paintCopy();
    }
    // 統一販售清單
    const paintSell = () => {
      const el = box.querySelector('#pcSell'); if (!el || (el.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) return;
      const cfgS = GM_getValue('sellAll', null), per = []; const union = new Set(); let got = 0;
      for (let i = 1; i <= SLOTS; i++) { const r = GM_getValue('sell' + i, null); per.push(r); if (r && r.list) { got++; r.list.forEach(n => union.add(n)); } }
      const chip = (n, x) => `<span class="pc-chip">${esc(n)}${x ? `<button data-del="${esc(n)}" class="pb sm" style="min-height:26px">✕</button>` : ''}</span>`;
      let h = '<h3>自動賣掉的東西（5 隻共用）</h3>';
      if (!cfgS) h += `<div style="color:var(--mu);margin-top:6px">還沒啟用。目前 5 組各自的清單合起來是：</div><div style="margin-top:4px">${[...union].map(n => chip(n)).join('') || '<span style="color:var(--mu)">（各組還在回報中，約 1 分鐘）</span>'}</div>${got ? `<button id="pcSellInit" class="pb pri" style="margin-top:8px">用這份當共用清單（${got}/${SLOTS} 組已回報）</button>` : ''}`;
      else {
        h += `<button class="pb wide" data-gol="sell">看會賣掉的 ${cfgS.list.length} 樣東西</button><div class="fl" style="margin-top:12px"><input id="pcSellNew" class="pc-in" placeholder="手動加，名稱要跟遊戲一樣"><button id="pcSellAdd" class="pb">加入</button></div><h3>每隻的販賣清單對齊了沒</h3>` +
          per.map((r, k) => { const nm = esc(DEFAULTS[k][1].replace(/^大嶼山/, '')); if (!r || !r.list) return `<div class="lr"><div class="lr-h"><div class="m"><b>${nm}</b><small>還沒回報</small></div></div></div>`; const miss = cfgS.list.filter(n => !r.list.includes(n)), extra = r.list.filter(n => !cfgS.list.includes(n));
            return `<details class="lr"><summary class="lr-h"><div class="m"><b>${nm}</b><small>${r.on ? new Date(r.t).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }) + ' 對過' : '<span style="color:#ff5f48">遊戲裡的自動販售沒啟動</span>'}</small></div><div class="r"><b style="color:${miss.length || extra.length ? '#f2b04a' : '#9be65c'}">${miss.length || extra.length ? '差 ' + (miss.length + extra.length) + ' 樣' : '一致'}</b></div></summary><div class="lr-d">${miss.length ? `<p>還沒加：${miss.map(n => esc(n) + (r.bag && r.bag.includes(n) ? '' : '（身上沒有）')).join('、')}</p>` : ''}${extra.length ? `<p>待移除：${extra.map(esc).join('、')}</p>` : ''}${miss.length || extra.length ? '' : '<p>跟共用清單一樣。</p>'}</div></details>`; }).join('') +
          '<div class="hint">每組約 15 分鐘自己對齊一次。身上要先有那樣東西，遊戲才讓它加進清單，所以「身上沒有」的會等撿到才加。</div>';
      }
      el.innerHTML = h;
      const save = list => { GM_setValue('sellAll', { t: Date.now(), list }); paintSell(); };
      const ini = el.querySelector('#pcSellInit'); if (ini) ini.onclick = () => save([...union]);
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (b.dataset.sure) save(cfgS.list.filter(n => n !== b.dataset.del)); else { b.dataset.sure = 1; b.textContent = '確定移除？'; } });
      const ad = el.querySelector('#pcSellAdd'); if (ad) ad.onclick = () => { const v = el.querySelector('#pcSellNew').value.trim(); if (v && !cfgS.list.includes(v)) save([...cfgS.list, v]); };
    };
    _si(() => { if (!box.isConnected) return; if (box.querySelector('#pcSell [data-sure]')) return; paintSell(); }, 5000); paintSell();
    const paintSet = () => {
      const el = box.querySelector('#pcSet'); if (el.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
      const rule = GM_getValue('whRule', {}) || {}, puts = Object.keys(rule).filter(k => rule[k] === 'put');
      el.innerHTML = `<h3>自動存倉庫</h3>
        <div style="margin-top:6px">負重到 <select id="pcWhAt" class="pc-sel" style="min-height:32px">${[0, 30, 35, 40, 45].map(v => `<option value="${v}">${v ? v + '%' : '關閉（不自動存）'}</option>`).join('')}</select> 就自動回村，把下面這些存進倉庫，再傳回固定地圖。</div>
        <button class="pb wide" data-gol="put">看會存倉的 ${puts.length} 樣東西</button><div class="hint">沒選過的一律留在身上。存入免費，領出每種 30 天幣。</div>`;
      el.querySelector('#pcWhAt').value = String(+GM_getValue('whAt', 40));
      el.querySelector('#pcWhAt').onchange = e => GM_setValue('whAt', +e.target.value);
      el.querySelectorAll('[data-unput]').forEach(bn => bn.onclick = () => { const r = GM_getValue('whRule', {}) || {}; delete r[bn.dataset.unput]; GM_setValue('whRule', r); paintSet(); });
    };
    _si(() => { if (box.isConnected) paintSet(); }, 8000); paintSet();
    // ════════ v2.50：趨勢／時段／地圖總表／寵物總表／物品總表／販售建議／保護名單／批次開關／推播／補開 ════════
    const fN = n => Math.round(n).toLocaleString(), shortN = i => DEFAULTS[i - 1][1].replace(/^大嶼山/, ''), COLS = ['#3ff0dc', '#ff5f48', '#f2b04a', '#9be65c', '#ff6fb0'], Hd = t => `<h3>${t.replace(/^[^\u4e00-\u9fff0-9A-Za-z]+/, '')}</h3>`;
    const agoT = t => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? m + ' 分鐘前' : m < 1440 ? (m / 60).toFixed(1) + ' 小時前' : Math.round(m / 1440) + ' 天前'; };
    const paintTrend = () => {
      const el = box.querySelector('#pcTrend'); if (!el || !box.isConnected || el.offsetParent === null) return;
      const P = [], ds = new Set(); for (let i = 1; i <= SLOTS; i++) { const D = GM_getValue('day' + i, {}) || {}; P.push(D); Object.keys(D).forEach(k => ds.add(k)); }
      const ks = [...ds].sort().slice(-14), W = 360, HH = 150, L = 34, R = 4, T = 12, B = 22; const ab = box.dataset.pg === 'who-abil'; let h = ab ? '' : '<div data-es="day"><h3>最近 14 天走勢</h3>';
      if (ab) ; else if (ks.length < 2) h += `<div class="pc-mu" style="margin-top:4px">要累積 2 天以上的每日結算才畫得出來（目前 ${ks.length} 天）</div>`;
      else {
        const xw = (W - L - R) / ks.length, lab = ks.map((k, n) => ks.length > 7 && (ks.length - 1 - n) % 2 ? '' : `<text x="${L + xw * (n + .5)}" y="${HH - 6}" text-anchor="middle" class="ax">${+k.slice(5, 7)}/${+k.slice(8)}</text>`).join('');
        const net = ks.map(k => P.reduce((a, D) => a + (D[k] ? (D[k].g1 || 0) - (D[k].g0 || 0) + (D[k].man != null ? D[k].man : manualOf(P.indexOf(D) + 1, ...dayRange(k))) : 0), 0)), mx = Math.max(1, ...net.map(Math.abs)), neg = net.some(v => v < 0), y0 = neg ? T + (HH - T - B) / 2 : HH - B, sc = (neg ? (HH - T - B) / 2 : HH - T - B) / mx;
        h += `<div class="pc-mu" style="margin-top:8px">每天淨賺（5 隻合計，天幣）</div><svg viewBox="0 0 ${W} ${HH}" class="pc-svg"><line x1="${L}" x2="${W - R}" y1="${y0}" y2="${y0}" class="gl"/><text x="${L - 4}" y="${T + 8}" text-anchor="end" class="ax">${mx >= 1e4 ? Math.round(mx / 1e4) + "萬" : fN(mx)}</text>${net.map((v, n) => { const hh = Math.abs(v) * sc; return `<rect x="${L + xw * n + xw * .18}" y="${v >= 0 ? y0 - hh : y0}" width="${xw * .64}" height="${Math.max(1, hh)}" fill="${v >= 0 ? '#9be65c' : '#ff5f48'}"><title>${ks[n]}：${v >= 0 ? '+' : ''}${fN(v)}</title></rect>`; }).join('')}${lab}</svg>`;
        const lv = P.map(D => ks.map(k => D[k] && D[k].lv1 ? D[k].lv1 + (D[k].e1 || 0) / 100 : null)), all = lv.flat().filter(v => v != null);
        if (all.length) { const lo = Math.floor(Math.min(...all)), hi = Math.max(lo + 1, Math.ceil(Math.max(...all) + .001)), ys = v => T + (HH - T - B) * (1 - (v - lo) / (hi - lo)); let g = '';
          for (let v = lo; v <= hi; v += Math.max(1, Math.ceil((hi - lo) / 6))) g += `<line x1="${L}" x2="${W - R}" y1="${ys(v)}" y2="${ys(v)}" class="gl"/><text x="${L - 4}" y="${ys(v) + 3}" text-anchor="end" class="ax">Lv.${v}</text>`;
          h += `<div class="pc-mu" style="margin-top:10px">等級　${P.map((D, n) => `<span style="color:${COLS[n]}">■ ${esc(shortN(n + 1))}</span>`).join('　')}</div><svg viewBox="0 0 ${W} ${HH}" class="pc-svg">${g}${lv.map((a, n) => { const pts = a.map((v, k) => v == null ? null : [L + xw * (k + .5), ys(v)]).filter(Boolean); return `<polyline fill="none" stroke="${COLS[n]}" stroke-width="2" points="${pts.map(p => p.join(',')).join(' ')}"/>` + pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="${COLS[n]}"/>`).join(''); }).join('')}${lab}</svg>`; }
      }
      if (!ab) {   // 每個時段的效率
        const hb = Array.from({ length: 24 }, () => [0, 0]), t7 = Date.now() - 7 * 864e5, M = {};
        for (let i = 1; i <= SLOTS; i++) { const sm = ((statsGet(i) || {}).samples || []).filter(e => e[0] >= t7 && e[4]);
          for (let k = 1; k < sm.length; k++) { const a = sm[k - 1], b = sm[k], dt = b[0] - a[0]; if (b[4] !== a[4] || dt <= 0 || dt > 5 * 60000) continue; const hr = new Date(b[0]).getHours(); hb[hr][0] += dt; hb[hr][1] += b[3] - a[3]; }
          const e = earnBy(i, t7); for (const z in e) { const o = M[z] || (M[z] = { ms: 0, gold: 0, exp: 0, who: [] }); o.ms += e[z].ms; o.gold += e[z].gold; o.exp += e[z].exp; if (e[z].ms >= 10 * 60000) o.who.push(shortN(i)); } }
        const rate = hb.map(x => x[0] >= 30 * 60000 ? x[1] / (x[0] / 3600e3) : null), have = rate.filter(v => v != null);
        h += '<h3>哪個時段最賺（最近 7 天）</h3>';
        if (have.length < 3) h += '<div class="pc-mu" style="margin-top:4px">資料還不夠（每個時段至少要累積 30 分鐘）</div>';
        else { const mx = Math.max(1, ...have.map(Math.abs)), bw = (W - L - R) / 24, y0 = have.some(v => v < 0) ? T + (HH - T - B) / 2 : HH - B, sc = (have.some(v => v < 0) ? (HH - T - B) / 2 : HH - T - B) / mx, best = rate.indexOf(Math.max(...have)), worst = rate.indexOf(Math.min(...have));
          h += `<div class="pc-mu" style="margin-top:4px">一隻角色在這個小時平均淨賺多少天幣。最好 <b style="color:#9be65c">${best} 點（${fN(rate[best])}／時）</b>，最差 <b style="color:#ff5f48">${worst} 點（${fN(rate[worst])}／時）</b></div><svg viewBox="0 0 ${W} ${HH}" class="pc-svg"><line x1="${L}" x2="${W - R}" y1="${y0}" y2="${y0}" class="gl"/><text x="${L - 4}" y="${T + 8}" text-anchor="end" class="ax">${mx >= 1e4 ? Math.round(mx / 1e4) + "萬" : fN(mx)}</text>${rate.map((v, n) => (v == null ? '' : `<rect x="${L + bw * n + 2}" y="${v >= 0 ? y0 - Math.abs(v) * sc : y0}" width="${bw - 4}" height="${Math.max(1, Math.abs(v) * sc)}" fill="${n === best ? '#9be65c' : n === worst ? '#ff5f48' : '#3ff0dc'}"><title>${n} 點：${fN(v)}／時</title></rect>`) + (n % 3 ? '' : `<text x="${L + bw * (n + .5)}" y="${HH - 6}" text-anchor="middle" class="ax">${n}</text>`)).join('')}</svg>`; }
        h += '</div>';
      }
      {   // 寵物總表
        const dk = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })(); let rows = '';
        for (let i = 1; i <= SLOTS; i++) { const pp = GM_getValue('pets' + i, null), r = (P[i - 1] || {})[dk], st = GM_getValue('st' + i, null) || {};
          rows += `<div class="lr"><div class="lr-h"><div class="m"><b>${esc(shortN(i))}</b><small>${pp && pp.list ? (pp.list.length ? pp.list.map(x => esc(x[0]) + (x[1] ? '（血量 ' + esc(x[1]) + '）' : '')).join('、') : '<span style="color:#ff5f48">沒有寵物出戰</span>') : '還沒讀到'}</small></div><div class="r"><b>${esc(st.pets || '—')}</b><small>出戰／上限</small></div></div></div>`; }
        h += `<div data-es="abil"><h3>寵物</h3>${rows}<div class="hint">每 30 分鐘讀一次。</div></div>`;
      }
      el.innerHTML = h;
    };
    _si(() => { if (!document.hidden) paintTrend(); }, 60000); _st(paintTrend, 300); box.querySelectorAll('.pc-tab').forEach(b => b.addEventListener('click', () => _st(paintTrend, 50)));
    {   // 物品總表＋販售建議＋保護名單
      const el = box.querySelector('#pcFind');
      el.innerHTML = Hd('🔎 物品總表（5 組身上＋倉庫）') + '<div class="pc-row" style="margin-top:8px"><input id="pcFindQ" class="pc-in" placeholder="輸入物品名稱，找在誰身上" style="flex:1;max-width:320px"><button id="pcFindR" class="pb sm">🔄 重新讀 5 組背包</button></div><div id="pcFindOut" style="margin-top:8px"></div><div id="pcSug" style="margin-top:16px"></div><div id="pcProt" style="margin-top:16px"></div>';
      const q = el.querySelector('#pcFindQ'), out = el.querySelector('#pcFindOut'), sug = el.querySelector('#pcSug'), prot = el.querySelector('#pcProt'); let msg = '';
      const bags = () => { const a = []; for (let i = 1; i <= SLOTS; i++) { const b = GM_getValue('bag' + i, null); a.push(b && b.items && !b.err && Object.keys(b.items).length ? b : null); } return a; };
      const drawFind = () => { const idx = {}, B = bags(), got = B.filter(Boolean); 
        B.forEach((b, k) => { if (b) for (const n in b.items) { if (n === '天幣') continue; (idx[n] = idx[n] || []).push([k + 1, (b.eq || {})[n] ? '穿著' : '身上', b.items[n]]); }
          const wi = GM_getValue('whInv' + (k + 1), null); if (wi && wi.items) for (const n in wi.items) (idx[n] = idx[n] || []).push([k + 1, '倉庫', wi.items[n]]); });
        const tot = n => idx[n].reduce((a, x) => a + (+x[2] || 0), 0), kw = q.value.trim(), all = Object.keys(idx).filter(n => !kw || n.includes(kw)).sort((a, b) => tot(b) - tot(a)), ks = all.slice(0, kw ? 100 : 40);
        out.innerHTML = `<div class="pc-mu">讀到 ${got.length}/${SLOTS} 組背包${got.length ? '，最舊的是 ' + agoT(Math.min(...got.map(b => b.t))) : ''}。每 2 小時自動重讀一次；倉庫是上次存倉時看到的。${esc(msg)}</div>` + (ks.length ? `<table class="pc-tb"><tr><td>物品</td><td class="r">合計</td><td>在哪裡</td></tr>${ks.map(n => `<tr><td>${esc(n)}</td><td class="r" style="color:#9be65c">${fN(tot(n))}</td><td>${idx[n].map(x => `<span style="color:${COLS[x[0] - 1]}">${esc(shortN(x[0]))}</span> ${x[1]}×${fN(x[2])}`).join('　')}</td></tr>`).join('')}</table>${all.length > ks.length ? `<div class="pc-mu">還有 ${all.length - ks.length} 種沒列出來，打字縮小範圍</div>` : ''}` : `<div class="pc-mu" style="margin-top:4px">${kw ? '找不到「' + esc(kw) + '」' : '還沒有資料，按「重新讀 5 組背包」'}</div>`); };
      const drawSug = () => { if (sug.querySelector('[data-sure]')) return; const cfgS = GM_getValue('sellAll', null), pl = GM_getValue('protect', []) || [], cnt = {};
        bags().forEach(b => { if (b) for (const n in b.items) { if (n === '天幣' || (b.eq || {})[n] || WH_KEEP.test(n) || pl.includes(n) || (cfgS && cfgS.list.includes(n))) continue; cnt[n] = (cnt[n] || 0) + (+b.items[n] || 0); } });
        const up = {}; { const t7 = Date.now() - 7 * 864e5, acc0 = {}; for (let i = 1; i <= SLOTS; i++) ((statsGet(i) || {}).ev || []).forEach(e => { if (e[1] === 'sell' && e[0] >= t7) { const a = acc0[e[2]] || (acc0[e[2]] = [0, 0]); a[0] += e[3]; a[1] += e[4] || 1; } }); for (const k in acc0) up[k] = acc0[k][0] / acc0[k][1]; }
        const val = n => up[n] ? up[n] * cnt[n] : -1, ks = Object.keys(cnt).sort((a, b) => (val(b) - val(a)) || (cnt[b] - cnt[a])).slice(0, 14);
        sug.innerHTML = Hd('💡 販售建議') + '<div class="pc-mu" style="margin-top:4px">身上堆最多、還不在統一販售清單裡的東西（已排除藥水、卷軸、箭、食物這類消耗品，和穿在身上的）。有賣過的東西會用實際賣價估算「這堆值多少」並排在前面；沒賣過的只能照數量排。值不值得賣由你決定。</div>' + (!cfgS ? '<div style="margin-top:6px;color:#ff5f48">統一販售清單還沒啟用，先到下面「🛒 統一販售清單」啟用</div>' : ks.length ? `<div style="margin-top:6px">${ks.map(n => `<span class="pc-chip">${esc(n)} <b style="color:#9be65c">×${fN(cnt[n])}</b>${up[n] ? `<span class="pc-mu">≈ ${fN(val(n))} 天幣</span>` : ''}<button data-sell="${esc(n)}" class="pb sm pri" style="min-height:26px">賣</button><button data-prot="${esc(n)}" class="pb sm" style="min-height:26px">🛡 保護</button></span>`).join('')}</div>` : '<div class="pc-mu" style="margin-top:6px">目前沒有可以建議的</div>');
        sug.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '確定賣？'; return; } const c = GM_getValue('sellAll', null); if (c && !c.list.includes(b.dataset.sell)) GM_setValue('sellAll', { t: Date.now(), list: [...c.list, b.dataset.sell] }); delete b.dataset.sure; drawSug(); try { paintSell(); } catch (e) {} });
        sug.querySelectorAll('[data-prot]').forEach(b => b.onclick = () => { const p = GM_getValue('protect', []) || []; if (!p.includes(b.dataset.prot)) GM_setValue('protect', [...p, b.dataset.prot]); drawSug(); drawProt(); }); };
      const drawProt = () => { if (prot.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; const pl = GM_getValue('protect', []) || [];
        prot.innerHTML = Hd('🛡 保護名單（5 組共用）') + '<div class="pc-mu" style="margin-top:4px">名單裡的東西：不會被加進自動販售（已經在販售清單裡的會被拿掉）、不會自動存倉，撿到的時候推播到手機。適合放你在等的寶物。</div>' + `<div style="margin-top:6px">${pl.map(n => `<span class="pc-chip">${esc(n)}<button data-del="${esc(n)}" class="pb sm" style="min-height:26px">✕</button></span>`).join('') || '<span class="pc-mu">（空的）</span>'}</div><div class="pc-row" style="margin-top:8px"><input id="pcProtNew" class="pc-in" placeholder="物品名稱（要跟遊戲裡一模一樣）" style="flex:1;max-width:280px"><button id="pcProtAdd" class="pb pri">加入</button></div>`;
        prot.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { GM_setValue('protect', (GM_getValue('protect', []) || []).filter(n => n !== b.dataset.del)); drawProt(); });
        prot.querySelector('#pcProtAdd').onclick = () => { const v = prot.querySelector('#pcProtNew').value.trim(), p = GM_getValue('protect', []) || []; if (v && !p.includes(v)) GM_setValue('protect', [...p, v]); prot.querySelector('#pcProtNew').value = ''; prot.querySelector('#pcProtNew').blur(); drawProt(); drawSug(); }; };
      q.oninput = drawFind;
      el.querySelector('#pcFindR').onclick = () => { for (let i = 1; i <= SLOTS; i++) { const c = GM_getValue('cfgq' + i, []) || []; if (!c.some(x => x.bag)) { c.push({ bag: 1 }); GM_setValue('cfgq' + i, c); } } msg = '已叫 5 組重讀，約 30 秒後更新。'; drawFind(); _st(() => { msg = ''; }, 40000); };
      _si(() => { if (!box.isConnected || el.offsetParent === null) return; drawFind(); drawSug(); drawProt(); }, 10000); drawFind(); drawSug(); drawProt();
      box.querySelectorAll('.pc-tab').forEach(b => b.addEventListener('click', () => _st(() => { drawFind(); drawSug(); drawProt(); }, 60)));
    }
    {   // 全部角色一起改一個開關（例如：取消使用翡翠藥水）
      const el = box.querySelector('#pcBatch'), B = { kw: '翡翠藥水', v: false, askT: 0, hits: null, msg: '' };
      const calc = () => { const o = {}; for (let j = 1; j <= SLOTS; j++) { const C = GM_getValue('cfg' + j, null); if (!C || !C.tabs || C.t < B.askT) { o[j] = null; continue; } const L = [];
        C.tabs.forEach(ta => { if (/^自動販賣/.test(ta.name)) return; ta.items.forEach(a => { if (a.k === 'T' && !a.dis && String(a.label || '').includes(B.kw) && a.v !== B.v) L.push({ tab: ta.name, i: a.i, k: 'T', label: a.label, v: B.v, show: [ta.name, a.sec, a.rl && a.rl.length < 16 ? a.rl : '', a.label].filter(Boolean).join('｜') }); }); }); o[j] = L; } return o; };
      const pb = () => { if (el.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return;
        if (B.askT) B.hits = calc(); const wait = B.askT && Object.values(B.hits).some(x => x === null) && Date.now() - B.askT < 150000, n = B.hits ? Object.values(B.hits).reduce((a, x) => a + (x ? x.length : 0), 0) : 0;
        el.innerHTML = Hd('🔧 全部角色一起改一個開關') + '<div class="pc-mu" style="margin-top:4px">在 5 組的掛機設定裡找名稱含這幾個字的開關，一次全部打開或關掉。例：販售清單已經在賣翡翠藥水，就把「使用翡翠藥水」一次全關。</div>' + `<div class="pc-row" style="margin-top:8px">名稱含 <input id="pcBkw" class="pc-in" value="${esc(B.kw)}" style="width:150px"> 的開關，全部 <select id="pcBv" class="pc-sel"><option value="0" ${B.v ? '' : 'selected'}>關掉</option><option value="1" ${B.v ? 'selected' : ''}>打開</option></select><button id="pcBgo" class="pb">① 找出來</button></div><div style="color:var(--ac);margin-top:4px">${wait ? '⏳ 正在讀 5 組的設定（每組約 20 秒）…' : esc(B.msg)}</div>` +
          (B.hits ? Object.keys(B.hits).map(j => { const L = B.hits[j]; return `<div style="margin-top:4px"><b>${esc(DEFAULTS[j - 1][1])}</b>　${L === null ? (wait ? '<span class="pc-mu">讀取中…</span>' : '<span style="color:#ff5f48">沒讀到（那一組要在遊戲畫面裡）</span>') : L.length ? L.map(x => `<div class="pc-mu" style="margin-left:8px">${esc(x.show)} → ${B.v ? '開' : '關'}</div>`).join('') : '<span style="color:#9be65c">✓ 沒有要改的</span>'}</div>`; }).join('') + (n && !wait ? `<button id="pcBap" class="pb pri" style="margin-top:8px">② 把這 ${n} 個開關全部${B.v ? '打開' : '關掉'}</button>` : '') : '');
        el.querySelector('#pcBkw').onchange = e => { B.kw = e.target.value.trim(); B.hits = null; B.askT = 0; }; el.querySelector('#pcBv').onchange = e => { B.v = e.target.value === '1'; B.hits = null; B.askT = 0; pb(); };
        el.querySelector('#pcBgo').onclick = () => { B.kw = el.querySelector('#pcBkw').value.trim(); if (!B.kw) return; B.msg = ''; B.askT = Date.now(); for (let j = 1; j <= SLOTS; j++) { const c = GM_getValue('cfgq' + j, []) || []; c.push({ scan: 1 }); GM_setValue('cfgq' + j, c); } el.querySelector('#pcBkw').blur(); pb(); };
        const ap = el.querySelector('#pcBap'); if (ap) ap.onclick = () => { if (!ap.dataset.sure) { ap.dataset.sure = 1; ap.textContent = '再按一次確定'; return; } let k = 0;
          for (const j of Object.keys(B.hits)) { const L = B.hits[j]; if (!L || !L.length) continue; const c = GM_getValue('cfgq' + j, []) || []; L.forEach(x => c.push({ tab: x.tab, i: x.i, k: x.k, label: x.label, v: x.v })); c.push({ scan: 1 }); GM_setValue('cfgq' + j, c); k += L.length; }
          B.msg = `已送出 ${k} 個，約 1 分鐘後按「① 找出來」再確認一次（應該會變成都沒有要改的）`; B.hits = null; B.askT = 0; pb(); }; };
      _si(() => { if (!box.isConnected || !B.askT || el.querySelector('[data-sure]')) return; pb(); }, 3000); pb();
    }
    {   // 手機推播＋視窗補開
      const el = box.querySelector('#pcPush'), pc = location.hostname === 'pipilineage.com';
      const pp = () => { const tp = pc ? GM_getValue('ntfyTopic', '') : '', ao = !!GM_getValue('autoOpen', false), canOpen = typeof GM_openInTab === 'function';
        el.innerHTML = Hd('🔔 手機推播') + '<div class="pc-mu" style="margin-top:4px">會推播的事：角色死亡、連死 2 次（附建議地圖）、某一組異常超過 10 分鐘／恢復、負重到 45%、保護名單的東西入手、升級自動換圖、遊戲改版、找最賺地圖的結果。不用開中控也收得到。</div>' +
          (pc ? `<div class="pc-row" style="margin-top:8px">手機裝「ntfy」App，訂閱這個主題：<input id="pcTp" class="pc-in" readonly value="${esc(tp)}" style="flex:1;max-width:260px"><button id="pcTpC" class="pb sm">複製</button><button id="pcTpT" class="pb sm pri">發一則測試</button></div><div id="pcTpM" class="pc-mu" style="margin-top:4px"></div>` : '<div class="pc-mu" style="margin-top:6px">訂閱用的主題名稱只在電腦的中控顯示（不經過中繼站）。</div>') +
          `<div style="margin-top:16px">${Hd('每日目標和重整間隔')}</div><div class="pc-row" style="margin-top:6px">每天 5 隻合計淨賺目標 <input id="pcGoal" type="number" step="10000" min="0" class="pc-in" style="width:140px" value="${+GM_getValue('goal', 0) || ''}" placeholder="例：300000"> 天幣（達成時推播，0＝不設）</div><div class="pc-row" style="margin-top:6px">每 <select id="pcRh" class="pc-sel">${[1, 2, 3, 6].map(h => `<option value="${h}" ${(+GM_getValue('reloadH', 0) || (GM_getValue('ptyAuto', false) ? 3 : RELOAD_HOURS)) === h ? 'selected' : ''}>${h}</option>`).join('')}</select> 小時自動重整一次（重整約花 1 分鐘、會暫時掉出隊伍；下次重整後生效）</div><label class="pc-row" style="margin-top:6px;cursor:pointer"><input type="checkbox" id="pcSmart" ${GM_getValue('smartRl', true) !== false ? 'checked' : ''}> 聰明重整：時間到時如果掛機正常就先不重整（每小時再看一次，最多連續 12 小時），卡住或異常才重整</label><div class="pc-mu" style="margin-top:4px">每天早上 8 點推播昨天的結算；每週一推播上週報表，每月 1 號推播上個月報表（淨賺、升級、最賺的圖，都已扣掉你自己買東西的錢）。</div>` + `<div style="margin-top:16px">${Hd('🪟 視窗不見自動補開')}</div><label class="pc-row" style="margin-top:6px;cursor:pointer"><input type="checkbox" id="pcAO" ${ao ? 'checked' : ''}> 某一組的視窗超過 5 分鐘沒心跳（被關掉、被瀏覽器凍結），就由其他還活著的視窗自動補開一個新的</label><div class="pc-mu" style="margin-top:4px">每組每 15 分鐘最多補開一次；按了「停止腳本／停止掛機」時不會補開。你自己故意關掉某一組的話，開著這個選項它會被開回來。${pc && !canOpen ? '<br><b style="color:#ff5f48">⚠ 這個功能要先把外掛的安裝檔更新到 3.1.0 才會動（Tampermonkey 會跳出更新頁，按「更新」）。</b>' : ''}</div>`;
        el.querySelector('#pcAO').onchange = e => GM_setValue('autoOpen', e.target.checked);
        el.querySelector('#pcGoal').onchange = e => { GM_setValue('goal', Math.max(0, +e.target.value || 0)); toast('每日目標已設定'); };
        el.querySelector('#pcSmart').onchange = e => { GM_setValue('smartRl', e.target.checked); toast(e.target.checked ? '聰明重整：開' : '聰明重整：關（照時間重整）'); };
        el.querySelector('#pcRh').onchange = e => { GM_setValue('reloadH', +e.target.value); toast(`改成每 ${e.target.value} 小時重整一次（下次重整後生效）`); };
        if (pc) { const m = el.querySelector('#pcTpM');
          el.querySelector('#pcTpC').onclick = () => { const i = el.querySelector('#pcTp'); i.select(); try { navigator.clipboard.writeText(tp); } catch (e) { document.execCommand('copy'); } m.textContent = '已複製'; };
          el.querySelector('#pcTpT').onclick = () => { try { GM_xmlhttpRequest({ method: 'POST', url: 'https://ntfy.sh/', headers: { 'Content-Type': 'application/json' }, data: JSON.stringify({ topic: tp, title: '皮皮中控 測試推播', message: '收到這則就代表手機推播是通的', priority: 3 }) }); m.textContent = '已送出，看手機有沒有收到'; } catch (e) { m.textContent = '送出失敗：' + e.message; } }; } };
      pp();
    }
    // 事件紀錄
    box.querySelector('#pcLog').innerHTML = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><select id="pcLogSlot" style="padding:4px;background:#241318;color:#f0e4cf;border:1px solid #3a2028;border-radius:6px"><option value="">5 隻全部</option>${DEFAULTS.map((d, n) => `<option value="${n + 1}">${esc(d[1].replace(/^大嶼山/, ''))}</option>`).join('')}</select><label style="color:#b39d7e"><input type="checkbox" id="pcLogImp" checked> 只看重要的</label></div><div id="pcLogList" style="margin-top:6px;font-size:13px"></div>`;
    const paintLog = () => {
      if (!box.isConnected) return;
      const sl = box.querySelector('#pcLogSlot').value, imp = box.querySelector('#pcLogImp').checked;
      const rows = (GM_getValue(LOG_KEY, []) || []).filter(e => (!sl || String(e[1]) === sl) && (!imp || !/巡檢|➡ 步驟|頁面載入|已填帳號|點角色|按〔確定〕|🟢/.test(e[2]))).slice(-400).reverse(); _fp.pcLog = paintLog;
      box.querySelector('#pcLogList').innerHTML = (rows.slice(0, lim('pcLog', sl + imp, 30)).map(e => { const d = new Date(e[0]); return `<div style="border-bottom:1px solid #3a2028;padding:8px 0;line-height:1.5;overflow-wrap:anywhere;color:${/❌|⚠|💀|💥/.test(e[2]) ? '#ff5f48' : '#cdbda4'}"><span style="color:#b39d7e">${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}</span> ${e[1] >= 1 && e[1] <= SLOTS ? '<b>' + esc(DEFAULTS[e[1] - 1][1].replace(/^大嶼山/, '')) + '</b>' : ''} ${esc(e[2]).slice(0, 220)}</div>`; }).join('') || '<div class="none">沒有紀錄</div>') + moreB('pcLog', rows.length);
    };
    box.querySelector('#pcLogSlot').onchange = paintLog; box.querySelector('#pcLogImp').onchange = paintLog; _si(() => { if (!document.hidden) paintLog(); }, 15000); paintLog();
    { // 🛠 批次製作
      const f = n => Math.round(+n || 0).toLocaleString(), el = box.querySelector('#pcCraft'); let who = Math.min(5, Math.max(1, Math.round(+localStorage.getItem('pipiCrWho')) || 1)), pickI = -1, qty = 1, flt = '', sure = 0, ccat = localStorage.getItem('pipiCrCat') || '全部', csrt = localStorage.getItem('pipiCrSrt2') || 'earn';
      const clsOf = i => (((GM_getValue('st' + i, null) || {}).lv || '').match(/Lv\.\d+\s*(\S+)/) || [])[1] || ['妖精', '法師', '法師', '妖精', '法師'][i - 1] || '';
      const ago = t => !t ? '沒讀過' : Date.now() - t < 3600e3 ? Math.round((Date.now() - t) / 60000) + ' 分鐘前' : Math.round((Date.now() - t) / 3600e3) + ' 小時前';
      const data = () => { const b = GM_getValue('bag' + who, null), w = GM_getValue('whInv' + who, null), bag = {}, wh = {}; if (b && b.items) for (const k in b.items) bag[k] = num(b.items[k]); if (w && w.items) for (const k in w.items) wh[k] = num(w.items[k]);
        return { b, w, bag, wh, elf: clsOf(who) === '妖精', money: num((GM_getValue('st' + who, null) || {}).gold) }; };
      const paintCraft = () => {
        if (!(who >= 1 && who <= 5)) { who = 1; localStorage.setItem('pipiCrWho', 1); }   // 記錯的角色編號：回到第 1 隻，不然會變成「沒讀過、天幣 0、不是妖精」
        if (!paintCraft._f && el.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return; paintCraft._f = 0;
        const D = data(), J = GM_getValue('craftq' + who, null), list = CRAFTS.map((r, k) => ({ r, k })).filter(x => (D.elf || x.r[0] !== '妖精森林') && (!flt || x.r[2].includes(flt) || x.r[1].includes(flt)));
        const gain = (() => { const M = {}, Mk = GM_getValue('market', null) || {}, B = Mk.buy || {}, S0 = Mk.sell || {}, by = {}; CRAFTS.forEach(r => { by[r[2]] = by[r[2]] || r; }); const cost = (n, d) => { const p = Math.round(mktNet(n) || 0); if (p) return p; const r = by[n]; if (!r || d > 3) return null; let c = +r[6] || 0; for (const [m, q] of r[5]) { const x = cost(m, d + 1); if (x == null) return null; c += x * q; } return c / r[3]; }; return r => { const k = r[1] + r[2]; if (k in M) return M[k]; const b = (B[r[2]] || [])[0] || 0, u = b ? Math.round(b * .9) : Math.round(mktNet(r[2]) || 0); if (!u) return M[k] = null; let c = +r[6] || 0, no = 0; r[5].forEach(([m, q]) => { const x = cost(m, 0); if (x == null) no++; else c += x * q; }); return M[k] = { g: Math.round(u * r[3] - c), no, b: b ? 1 : 0, q: +(S0[r[2]] || [])[1] || 0 }; }; })(), gk = r => { const g = gain(r); return !g ? -3e12 : g.no ? -2e12 + g.g : g.g > 0 && g.b ? 1e12 + g.g : g.g; }, catR = r => r[4] || '其他', CS = { earn: ['現在能做、最賺的先', (a, c) => (c.n > 0) - (a.n > 0) || gk(c.r) - gk(a.r)], can: ['能做的在前', (a, c) => (c.n > 0) - (a.n > 0) || a.r[0].localeCompare(c.r[0]) || a.r[1].localeCompare(c.r[1]) || a.r[2].localeCompare(c.r[2], 'zh-Hant')], most: ['可做批數多→少', (a, c) => c.n - a.n], name: ['名稱', (a, c) => a.r[2].localeCompare(c.r[2], 'zh-Hant')], npc: ['NPC', (a, c) => a.r[1].localeCompare(c.r[1]) || a.r[2].localeCompare(c.r[2], 'zh-Hant')], gold: ['製作費低→高', (a, c) => (a.r[6] || 0) - (c.r[6] || 0)] };
        const all = list.map(x => ({ ...x, n: craftMax(x.r, D.bag, D.wh, D.elf, D.money), nb: craftMax(x.r, D.bag, {}, D.elf, D.money) })), cats = ['全部', '可以做的', ...new Set(all.map(x => catR(x.r)))];
        const same = {}; all.forEach(x => { const k = x.r[2] + JSON.stringify(x.r[5]) + x.r[6] + '|' + x.r[3]; (same[k] = same[k] || []).push(x); x.sk = k; });
        const rows = all.filter(x => same[x.sk][0] === x).filter(x => ccat === '全部' || (ccat === '可以做的' ? x.n > 0 : catR(x.r) === ccat)).sort(CS[csrt] ? CS[csrt][1] : CS.can[1]);
        let h = `<div class="fl"><select id="pcCrWho" class="pc-sel">${[1, 2, 3, 4, 5].map(i => `<option value="${i}" ${i === who ? 'selected' : ''}>${esc(DEFAULTS[i - 1][1].replace(/^大嶼山/, ''))}（${esc(clsOf(i) || '?')}）</option>`).join('')}</select><input id="pcCrF" class="pc-in" placeholder="找物品或 NPC" value="${esc(flt)}"></div>
          <div class="fl"><select id="pcCrC" class="pc-sel" aria-label="分類">${cats.map(c => `<option value="${esc(c)}" ${c === ccat ? 'selected' : ''}>${c === '全部' ? '全部分類' : esc(c)}</option>`).join('')}</select><select id="pcCrS" class="pc-sel">${Object.entries(CS).map(([k, v]) => `<option value="${k}" ${k === csrt ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div>
          <div class="hint">背包 ${ago(D.b && D.b.t)}讀的，倉庫 ${ago(D.w && D.w.t)}讀的，身上 ${f(D.money)} 天幣。${D.elf ? '' : '不是妖精，妖精森林的配方不列。'}賺多少＝交易所行情扣稅，再減掉材料直接賣能拿的錢，是估計。沒人收購的要上架等人買。</div><div class="fl"><button class="pb" id="pcCrBag" style="flex:1">重讀這一隻</button><button class="pb" id="pcCrAll" style="flex:1">重讀五隻</button></div>`;
        if (J && (J.st === 'run' || !J.st || Date.now() - (J.end || J.t) < 3 * 3600e3)) h += `<div class="pc-card" style="margin:6px 0;border-color:${J.st === 'fail' ? '#ff5f48' : J.st === 'done' ? '#9be65c' : '#f2b04a'}"><b>${J.st === 'run' ? '製作中' : J.st === 'done' ? '做好了' : J.st === 'fail' ? '中途停了' : '排隊中，約 5 秒內開始'}：${esc(J.name)} ×${J.qty}</b>${(J.res || []).map(x => `<div style="font-size:12px">${esc(x)}</div>`).join('')}${!J.st ? '<button class="pb sm" id="pcCrCancel" style="margin-top:4px">取消</button>' : ''}</div>`;
        if (pickI >= 0) { const r = CRAFTS[pickI], mx = craftMax(r, D.bag, D.wh, D.elf, D.money), P = craftPlan(r, qty * r[3], D.bag, D.wh, D.elf), wf = Object.keys(P.take).length * 30;
          h += `<div class="pc-card" style="margin:8px 0;border-color:#3ff0dc"><b style="color:#3ff0dc">${esc(r[2])}</b>　<span style="color:#b39d7e;font-size:12px">${esc(r[0])}・${esc(r[1])}・每批產出 ${r[3]}</span>
            <div class="pc-row" style="gap:6px;margin-top:6px">做幾批 <input id="pcCrQ" type="number" min="1" max="9999" value="${qty}" class="pc-in" style="width:80px;min-height:32px"><button class="pb sm" id="pcCrMax">最多 ${mx}</button></div>
            <div style="font-size:13px;margin-top:6px">每批材料：${r[5].map(([m, q]) => `${esc(m)}×${q}（背包 ${f(D.bag[m] || 0)}／倉庫 ${f(D.wh[m] || 0)}）`).join('、')}${r[6] ? `、天幣 ${f(r[6])}` : ''}</div>
            <div style="font-size:13px;margin-top:4px">要做的步驟：${P.steps.map(st => `${esc(st.r[2])} ×${st.b} 批<span style="color:#b39d7e">（${esc(st.r[1])}）</span>`).join(' → ')}</div>
            ${Object.keys(P.take).length ? `<div style="font-size:13px">從倉庫領：${Object.entries(P.take).map(([n, q]) => `${esc(n)} ×${f(q)}`).join('、')}（${f(wf)} 天幣）</div>` : '<div style="font-size:13px;color:#9be65c">背包的材料就夠，不用領倉庫</div>'}
            ${P.gold ? `<div style="font-size:13px">製作費 ${f(P.gold)} 天幣</div>` : ''}
            ${P.ok ? '' : `<div style="color:#ff5f48;font-size:13px">材料不夠：${Object.entries(P.short).map(([n, q]) => `${esc(n)} 還缺 ${f(q)}`).join('、')}</div>`}
            <div class="pc-row" style="gap:6px;margin-top:8px"><button class="pb pri" id="pcCrGo" ${P.ok && !(J && (J.st === 'run' || (J && !J.st))) ? '' : 'disabled'}>${sure ? '再按一次：確定開始' : '開始製作'}</button><button class="pb sm" id="pcCrX">收起</button></div><div style="margin-top:8px">${(() => { const A = GM_getValue('autoCraft', {}) || {}, on = !!((A[who] || {})[r[2]]); return `<button class="pb ${on ? 'pri' : ''}" id="pcCrAuto" style="min-height:40px">${on ? '材料夠就自動做：開著' : '材料夠就自動做：沒開'}</button><div style="font-size:11.5px;color:#b39d7e;margin-top:4px">開著的話，這一隻身上的材料夠做時，每 2 小時檢查一次、自己回村做好再回去掛機（只用身上的材料、不動倉庫，一次最多 100 個）。</div>`; })()}</div></div>`; }
        _fp.pcCraft = () => paintCraft();
        h += rows.slice(0, lim('pcCraft', [who, ccat, csrt, flt].join('|'))).map(x => `<div class="lr${x.k === pickI ? ' op' : ''}" data-cr="${x.k}"><div class="lr-h">${window.__pipiIco ? window.__pipiIco(x.r[2]) : ''}<div class="m"><b>${esc(x.r[2])}</b><small>${esc(x.r[0])} ${esc(x.r[1])}${same[x.sk].length > 1 ? `（${same[x.sk].slice(1).map(y => (y.r[0] === x.r[0] ? '' : y.r[0]) + y.r[1]).map(esc).join('、')}也能做）` : ''}${x.r[3] > 1 ? `・一批做 ${x.r[3]} 個` : ''}</small>${(g => !g ? '<small>交易所沒有行情</small>' : g.no ? '<small>有材料沒行情，算不出賺不賺</small>' : `<small style="color:${g.g > 0 ? '#a8ec70' : '#ff9a85'}">一批${g.g > 0 ? '約賺' : '會虧'} ${fmtN(Math.abs(g.g))}，${g.b ? '有人收購' : `沒人收購${g.q ? `、${fmtN(g.q)} 個在賣` : ''}`}</small>`)(gain(x.r))}</div><div class="r"><b style="color:${x.n ? '#9be65c' : '#b39d7e'}">${x.n ? '可做 ' + f(x.n) + ' 批' : '材料不夠'}</b>${x.n && x.n !== x.nb ? `<small>只用背包 ${f(x.nb)} 批</small>` : ''}</div></div>${window.__pipiStrip ? window.__pipiStrip(x.r[2]) : ''}</div>`).join('') + moreB('pcCraft', rows.length) + '<div class="hint">點一樣東西，填數量就能開始。背包先用，不夠的從倉庫領（每種 30 天幣），做完自動回去掛機。</div>';
        el.innerHTML = h;
        el.querySelector('#pcCrC').onchange = e => { ccat = e.target.value; localStorage.setItem('pipiCrCat', ccat); e.target.blur(); paintCraft(); };
        el.querySelector('#pcCrS').onchange = e => { csrt = e.target.value; localStorage.setItem('pipiCrSrt2', csrt); e.target.blur(); paintCraft(); };
        el.querySelector('#pcCrWho').onchange = e => { who = Math.min(5, Math.max(1, +e.target.value || 1)); localStorage.setItem('pipiCrWho', who); pickI = -1; paintCraft(); };
        el.querySelector('#pcCrF').oninput = e => { flt = e.target.value.trim(); clearTimeout(el._ft); el._ft = _st(() => { if (_cmpIn(el)) return; paintCraft._f = 1; paintCraft(); }, 400); };
        el.querySelector('#pcCrBag').onclick = () => { GM_setValue('whReadq' + who, Date.now()); toast('已送出：這一隻會回村讀倉庫和背包（約 1 分鐘），讀完自動回去掛機'); };
        el.querySelector('#pcCrAll').onclick = () => { for (let i = 1; i <= SLOTS; i++) GM_setValue('whReadq' + i, Date.now()); toast('已送出：5 隻都會回村讀倉庫和背包（約 1 分鐘），讀完自動回去掛機'); };
        el.querySelectorAll('[data-cr]').forEach(tr => tr.onclick = () => { pickI = +tr.dataset.cr; qty = 1; sure = 0; paintCraft(); const pk = el.querySelector('#pcCrQ'); if (pk) pk.closest('.pc-card').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
        const cx = el.querySelector('#pcCrCancel'); if (cx) cx.onclick = () => { GM_setValue('craftq' + who, null); toast('已取消'); paintCraft(); };
        if (pickI >= 0) { const r = CRAFTS[pickI];
          el.querySelector('#pcCrQ').onchange = e => { qty = Math.max(1, Math.min(9999, +e.target.value || 1)); sure = 0; paintCraft(); };
          el.querySelector('#pcCrMax').onclick = () => { qty = Math.max(1, craftMax(r, data().bag, data().wh, data().elf, data().money)); sure = 0; paintCraft(); };
          el.querySelector('#pcCrX').onclick = () => { pickI = -1; paintCraft(); };
          { const ab = el.querySelector('#pcCrAuto'); if (ab) ab.onclick = () => { const A = GM_getValue('autoCraft', {}) || {}, m = A[who] || (A[who] = {}); if (m[r[2]]) delete m[r[2]]; else m[r[2]] = 1; GM_setValue('autoCraft', A); toast(m[r[2]] ? `⚙ ${shortN(who)}：${r[2]} 材料夠就會自動做` : '已關掉自動做'); paintCraft(); }; }
          el.querySelector('#pcCrGo').onclick = () => { if (!sure) { sure = 1; paintCraft(); _st(() => { sure = 0; }, 8000); return; } sure = 0;
            const D2 = data(), P = craftPlan(r, qty * r[3], D2.bag, D2.wh, D2.elf); if (!P.ok) { toast('材料不夠'); return; }
            GM_setValue('craftq' + who, { t: Date.now(), name: r[2], qty: qty * r[3], take: P.take, steps: P.steps.map(st => [st.r[0], st.r[1], st.r[2], st.b, st.r[7]]) });
            toast('已送出：這一組會去做 ' + r[2] + ' ×' + qty * r[3]); paintCraft(); }; }
      };
      const pc0 = paintCraft; const safe = () => { try { pc0(); } catch (e) { el.innerHTML = '<div style="color:#ff5f48">製作面板出錯：' + esc(e.message) + '</div>'; } };
      safe(); _si(() => { if (!document.hidden && el.offsetParent) safe(); }, 10000);
    }
    { // ════ 手機：分頁移到螢幕底部（大拇指按得到）、回到頂端按鈕、公告移到最下面 ════
      const tabs = box.querySelector('.pc-tabs'), narrow = () => (window.innerWidth || 999) <= 760;
      const place = () => { if (!tabs) return; if (narrow()) { if (tabs.parentElement !== box) { box.appendChild(tabs); } tabs.classList.add('pc-bnav'); box.classList.add('pc-has-bnav'); } else { const bar = box.querySelector('.pc-bar'); if (bar && tabs.parentElement !== bar) bar.appendChild(tabs); tabs.classList.remove('pc-bnav'); box.classList.remove('pc-has-bnav'); } };
      place(); window.addEventListener('resize', place);
      const up = document.createElement('button'); up.className = 'pc-top-btn'; up.textContent = '⬆'; up.title = '回到頂端'; box.appendChild(up);
      const sc = box.scrollHeight > box.clientHeight ? box : (document.scrollingElement || document.documentElement);
      const onS = () => up.classList.toggle('show', (box.scrollTop || (document.scrollingElement || {}).scrollTop || 0) > 600); box.addEventListener('scroll', onS, { passive: true }); window.addEventListener('scroll', onS, { passive: true });
      up.onclick = () => { box.scrollTo ? box.scrollTo({ top: 0, behavior: 'smooth' }) : 0; window.scrollTo({ top: 0, behavior: 'smooth' }); };
      const cp = box.querySelector('[data-pane="chars"]'); ['#pcNews', '#pcOff'].forEach(q => { const e = box.querySelector(q); if (e && cp) { e.style.marginTop = '14px'; cp.appendChild(e); } });
    }
    { // ════ 版面整理：上方改成「戰況總覽」，全體操作和隊伍設定收進摺疊 ════
      const pane = box.querySelector('[data-pane="chars"]'), tops = [...pane.querySelectorAll(':scope > .pc-top')];
      const ops = document.createElement('details'); ops.className = 'pc-sec'; ops.id = 'pcOps'; ops.style.marginBottom = '12px'; ops.open = localStorage.getItem('pipiOpsOpen') === '1';
      ops.innerHTML = '<summary style="cursor:pointer;font-weight:700;color:var(--ac)">⚡ 全體操作 <span class="pc-mu" style="font-weight:400">5 隻一起傳送・回村・存倉・停止</span></summary>'; tops.forEach(t => { t.style.margin = '8px 0 0'; ops.appendChild(t); });
      ops.addEventListener('toggle', () => localStorage.setItem('pipiOpsOpen', ops.open ? '1' : '0'));
      const dash = document.createElement('div'); keepHTML(dash); dash.id = 'pcDash'; dash.className = 'pc-sec'; dash.style.marginBottom = '12px';
      pane.insertBefore(ops, pane.firstChild); pane.insertBefore(dash, ops);
      const pty = pane.querySelector('#pcPty'); if (pty) { const set = document.createElement('details'); set.className = 'pc-more'; set.innerHTML = '<summary>⚙ 隊伍設定・好友</summary>';
        [...pty.children].filter(c => c !== pty.firstElementChild && c.id !== 'pcPtyList').forEach(c => set.appendChild(c)); pty.appendChild(set); }
      const COLD = ['#3ff0dc', '#ff5f48', '#f2b04a', '#9be65c', '#ff6fb0'];
      let dashT = 0;
      const paintDash = force => { if (!dash.isConnected || (!force && Date.now() - dashT < 15000)) return; dashT = Date.now();
        const now = Date.now(), t1 = now - 3600e3, d0 = new Date(); d0.setHours(0, 0, 0, 0); const M = GM_getValue('market', null);
        const val = mktNet;
        let tGold = 0, tNet = 0, tGh = 0, live = 0; const rows = [], drops = {};
        for (let i = 1; i <= SLOTS; i++) { const st = GM_getValue('st' + i, null) || {}, S = statsGet(i) || {}, sm = (S.samples || []), ac = GM_getValue('ac' + i, null), on = st.t && now - st.t < 60000;
          if (on && /✅/.test(st.state || '')) live++; tGold += num(st.gold);
          const h = sm.filter(e => e[0] >= t1); let gh = null, xh = null, eta = '', etaH = null;
          if (h.length >= 5) { const a = h[0], b = h[h.length - 1], hr = (b[0] - a[0]) / 3600e3; if (hr > 0.15) { let g = 0; for (let k = 1; k < h.length; k++) { const d = h[k][3] - h[k - 1][3]; if (d > -20000) g += d; } gh = g / hr; const gain = (b[1] - a[1]) * 100 + (b[2] - a[2]); if (gain > 0) { xh = gain / hr; const left = (100 - b[2]) / xh; etaH = left; eta = left < 1 ? Math.round(left * 60) + '分' : left < 48 ? left.toFixed(1) + '時' : Math.round(left / 24) + '天'; } } }
          const td = sm.filter(e => e[0] >= d0.getTime()); let net = 0; for (let k = 1; k < td.length; k++) { const d = td[k][3] - td[k - 1][3]; if (d > -20000) net += d; } tNet += net; if (gh) tGh += gh;
          (S.ev || []).forEach(e => { if (e[1] === 'loot' && e[0] >= d0.getTime() && !BADLOOT.test(String(e[2]))) drops[e[2]] = (drops[e[2]] || 0) + e[3]; });
          rows.push({ i, st, on, ac, need: ZONE_AC[st.zone], gh, xh, eta, etaH, net }); }
        const goal = +GM_getValue('goal', 0), best = rows.filter(r => r.gh != null).sort((a, b) => b.gh - a.gh)[0], fast = rows.filter(r => r.etaH != null).sort((a, b) => a.etaH - b.etaH)[0];
        const topDrop = Object.entries(drops).map(([k, n]) => [k, n, val(k) * n]).sort((a, b) => b[2] - a[2] || b[1] - a[1]).slice(0, 3);
        const chip = (l, v, c) => `<div><small>${l}</small><b style="color:${c}">${v}</b></div>`;
        const boss = (() => { const d = new Date(), h = d.getHours(), nx = h < 8 ? 8 : h < 16 ? 16 : 24, ms = new Date(d.getFullYear(), d.getMonth(), d.getDate(), nx).getTime() - d.getTime(), m = Math.ceil(ms / 60000); return { at: (nx % 24 + ':00').padStart(5, '0'), left: (m >= 60 ? Math.floor(m / 60) + ' 小時 ' : '') + (m % 60) + ' 分', soon: m <= 15 }; })();
        const sg = v => (v >= 0 ? '+' : '') + Math.round(v).toLocaleString();
        dash.innerHTML = `<div class="kp">${chip('今天淨賺', sg(tNet), tNet >= 0 ? '#9be65c' : '#ff5f48')}${chip('現在每小時', sg(tGh), '#fff')}${chip('5 隻總天幣', Math.round(tGold).toLocaleString(), '#f2b04a')}</div>
          ${goal > 0 ? `<div class="ln">今日目標 ${goal.toLocaleString()}：<b>${Math.max(0, Math.min(100, Math.round(tNet / goal * 100)))}%</b>${tGh > 0 && tNet < goal ? `，照現在速度約 ${((goal - tNet) / tGh).toFixed(1)} 小時後達成（推估）` : tNet >= goal ? '，已達成' : ''}<div class="v3-bar" style="margin-top:6px"><b style="width:${Math.max(0, Math.min(100, tNet / goal * 100))}%;background:#9be65c"></b></div></div>` : ''}
          <div class="ln${boss.soon ? ' hot' : ''}"><span>冰之女王（水晶洞穴 3 樓）</span><span><b>${boss.at}</b> 出現，還有 ${boss.left}</span></div>`;
        dash.querySelectorAll('[data-dj]').forEach(tr => tr.onclick = () => { const c = [...box.querySelectorAll('.pc-card')].find(x => ((x.querySelector('.pc-no') || {}).textContent || '').trim() === tr.dataset.dj); if (c) { if (c.classList.contains('mini')) { const t = c.querySelector('[data-top]'); if (t) t.click(); } c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.style.outline = '2px solid #f2b04a'; _st(() => c.style.outline = '', 1500); } });
      };
      paintDash(true); _si(() => { if (!document.hidden) paintDash(); }, 5000);
    }
    { // 💎 寶石研究（威頓村 卡立普）
      const el = box.querySelector('#pcGem'); let gf = '';
      let gw = localStorage.getItem('pipiGemLv') || '全部';
      const draw = () => { if (_cmpIn(el)) return; const M = GGM(), val = mktNet, LV = ['全部', ...new Set(GEMBAGS.map(b => b[0]))]; if (!LV.includes(gw)) gw = '全部';
        const cut = n => { const m = String(n).match(/^(.*?)\s*\[(\d+)\]$/); return m ? [m[1], +m[2]] : [n, 1]; };
        const ev = L => L.reduce((a, d) => { const [n, q] = cut(d[0]); return a + val(n) * q * parseFloat(d[1]) / 100; }, 0);
        const have = {}; for (let i = 1; i <= SLOTS; i++) [GM_getValue('bag' + i, null), GM_getValue('whInv' + i, null)].forEach(b => { if (b && b.items) for (const n in b.items) have[n] = (have[n] || 0) + (+b.items[n] || 0); });
        const ff = n => Math.round(n).toLocaleString();
        el.innerHTML = `<summary>寶石研究袋</summary>
          <div class="fl"><input id="pcGemF" class="pc-in" placeholder="找想要的東西，例如 狂暴術、龍鱗" value="${esc(gf)}"></div>
          <div class="v3-seg">${LV.map(l => `<button class="pb sm ${l === gw ? 'pri' : ''}" data-gw="${esc(l)}">${esc(l)}</button>`).join('')}</div>
          ${GEMBAGS.map(([lv, bag, L]) => { if (gw !== '全部' && lv !== gw) return ''; const hit = gf ? L.filter(d => d[0].includes(gf)) : L; if (gf && !hit.length) return ''; const e = ev(L), T = GEMMAT[lv] || [], gd = GEMMAT[lv + '$'] || 0, co = gd + T.reduce((a, m) => a + (val(m[0]) || 0) * m[1], 0), ok = T.every(m => val(m[0])), cn = T.length ? Math.min(...T.map(m => Math.floor((have[m[0]] || 0) / m[1]))) : 0;
            return `<details class="lr" ${gf ? 'open' : ''}><summary class="lr-h"><div class="m"><b>${esc(bag.replace('卡立普的', ''))}</b><small>${esc(lv)}${T.length ? `，交四種${T[0][0].replace('綠寶石', '')}寶石各 1 顆＋${ff(gd)}` : ''}</small></div><div class="r"><b style="color:#f2b04a">${e ? ff(e) : '—'}</b><small>一袋約值</small></div></summary><div class="lr-d">${T.length ? `<div class="v3-h" style="margin-top:0">要交的材料</div><dl>${T.map(m => `<dt>${esc(m[0])} ${m[1]} 個</dt><dd style="color:${(have[m[0]] || 0) >= m[1] ? '#9be65c' : '#ff9a85'}">5 隻共有 ${ff(have[m[0]] || 0)}</dd>`).join('')}<dt>天幣</dt><dd>${ff(gd)}</dd><dt>一袋總成本約</dt><dd>${ff(co)}${ok ? '' : '（有寶石沒行情，沒算進去）'}</dd>${e && ok ? `<dt>平均划不划算</dt><dd style="color:${e > co ? '#9be65c' : '#ff9a85'}">${e > co ? '賺 ' : '賠 '}${ff(Math.abs(e - co))}</dd>` : ''}<dt>5 隻合起來可換</dt><dd>${ff(cn)} 袋</dd></dl>` : ''}<div class="v3-h">會開出什麼（${L.length} 種）</div><dl>${hit.map(d => `<dt${parseFloat(d[1]) < 1 ? ' style="color:#f2b04a"' : ''}>${esc(cut(d[0])[0])}${cut(d[0])[1] > 1 ? ` ${cut(d[0])[1]} 個` : ''}</dt><dd>${esc(d[1])}</dd>`).join('')}</dl></div></details>`; }).join('') || '<div class="none">沒有找到</div>'}
          <div class="hint">威頓村的卡立普：天幣也要付，交出材料後自己選紅色或藍色袋子，每次隨機開出一種。約值是用交易所行情推估，黃色是機率不到 1% 的稀有物。</div>`;
        el.querySelectorAll('[data-gw]').forEach(b => b.onclick = () => { gw = b.dataset.gw; localStorage.setItem('pipiGemLv', gw); draw(); });
        const f = el.querySelector('#pcGemF'); f.oninput = e => { gf = e.target.value.trim(); clearTimeout(el._t); el._t = _st(() => { const pos = f.selectionStart; draw(); const n = el.querySelector('#pcGemF'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} }, 400); }; };
      const GGM = () => GM_getValue('market', null);
      el.addEventListener('toggle', () => { if (el.open && !el._d) { el._d = 1; draw(); } }); el.innerHTML = '<summary style="cursor:pointer;font-weight:700;color:#f2b04a">💎 寶石研究袋（威頓村 卡立普）</summary>';
    }
    { // ════════ v3 整合版面（2026/12/19）：統一字體、5 個分頁（總覽／物品／製作／收益／更多）、角色詳細頁、地圖清單、物品管理、戰利品圖示 ════════
      const IMG = 'https://raw.githubusercontent.com/xsos32-design/pipi-script/main/img/x/';
      // 頭像、地圖：每張只下載一次，存在手機裡，之後重畫都用同一份
      const IMC = {}, IMP = {}, BLK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      const imSet = (n, u) => { IMC[n] = u; document.querySelectorAll('img[data-im="' + n + '"]').forEach(m => { m.src = u; }); };
      const imGet = async (n, k) => { let C = null; try { C = await caches.open('pipi'); const r = await C.match('/_c/img6_' + n); if (r) { const t = await r.text(); if (/^data:image/.test(t)) return imSet(n, t); } } catch (e) {}
        try { const r = await fetch(IMG + n + '.webp'); if (!r.ok) throw 0; const b = await r.blob(), u = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(new Blob([b], { type: 'image/webp' })); }); imSet(n, u); try { C && C.put('/_c/img6_' + n, new Response(u)); } catch (e) {} }
        catch (e) { if (k < 3) _st(() => imGet(n, k + 1), 4000 * (k + 1)); else imSet(n, IMG + n + '.webp'); } };
      const IM = n => { if (IMC[n]) return IMC[n]; if (!IMP[n]) { IMP[n] = 1; imGet(n, 0); } return BLK; };
      // iPhone 加到主畫面開的：補回少算的高度，標題往下避開系統的模糊區
      if (navigator.standalone) { document.documentElement.classList.add('ios-app'); const cs = document.createElement('style'); cs.textContent = 'html.ios-app{min-height:calc(100% + env(safe-area-inset-top,0px));background:#0f080a!important}html.ios-app body{background:#0f080a!important}html.ios-app #pipiCon .pc-bar{padding-top:calc(env(safe-area-inset-top,0px) + 30px)!important}html.ios-app #pcSheet .sh-hd,html.ios-app #pcRui .ru-head{padding-top:calc(env(safe-area-inset-top,0px) + 36px)!important}html.ios-app #pcBag>div>div:first-child{padding-top:calc(env(safe-area-inset-top,0px) + 36px)!important}'; document.documentElement.appendChild(cs); }
      const FF = '-apple-system,BlinkMacSystemFont,"PingFang TC","Heiti TC","Microsoft JhengHei","Noto Sans TC","Segoe UI",sans-serif';
      { const cs = document.getElementById('pipiConCss3') || document.createElement('style'); cs.id = 'pipiConCss3'; cs.textContent = `
        #pipiCon,#pipiCon *,#pcBag,#pcBag *,#pcSheet,#pcSheet *,.ru-wrap,.ru-wrap *{font-family:${FF}!important;letter-spacing:0!important}
        #pipiCon,#pcBag,#pcSheet{font-variant-numeric:tabular-nums}
        #pipiCon{font-size:14px!important;line-height:1.5!important}
        #pipiCon .pc-bar{padding:0!important;background:none!important}
        #pipiCon .v3-hero{position:relative;margin:0 0 10px;min-height:96px;border:1px solid var(--bd);background:#090507 url(${IMG}banner.webp) center/cover no-repeat;display:flex;align-items:flex-end;padding:10px 12px;overflow:hidden}
        #pipiCon .v3-hero:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(11,9,8,.15),rgba(11,9,8,.55) 55%,rgba(11,9,8,.9))}
        #pipiCon .v3-hero>*{position:relative}
        #pipiCon .v3-ttl{font-size:22px;font-weight:900;color:#fff;text-shadow:0 0 10px #3ff0dc,0 0 2px #000}
        #pipiCon .v3-ttl i{font-style:normal;color:#f2b04a}
        #pipiCon .v3-sub{font-size:12px;color:#ffe9c4}
        #pipiCon .v3-gold{font-size:17px;font-weight:800;color:#f2b04a;text-shadow:0 0 6px rgba(0,0,0,.9)}
        #pipiCon .pc-tabs:not(.pc-bnav){display:flex;gap:4px;flex-wrap:wrap}
        #pipiCon .pc-bnav{display:grid!important}
        #pipiCon .pc-bnav .pc-tab{width:auto!important;min-width:0!important}
        .v3-mrow .bt .pb,.v3-irow .st4 .pb{min-height:30px!important;padding:0 8px!important;font-size:12.5px!important;--cut:5px;flex:0 0 auto}
        .v3-irow .st4{display:grid!important;grid-template-columns:repeat(4,1fr)}
        .v3-irow .st4 .pb{padding:0 2px!important;white-space:nowrap}
        #v3HdB .pb{min-height:30px!important;padding:0 10px!important}
        #pipiCon .pc-tab .v3i{width:26px;height:26px;border-radius:6px;display:block;margin:0 auto 2px}
        #pipiCon .pc-tabs:not(.pc-bnav) .pc-tab{display:flex;align-items:center;gap:6px;padding:6px 12px}
        #pipiCon .pc-tabs:not(.pc-bnav) .pc-tab .v3i{margin:0;width:22px;height:22px}
        #pipiCon .pc-bnav{grid-template-columns:repeat(5,1fr)!important}
        #pipiCon .pc-bnav .pc-tab{font-size:12px!important}
        #pipiCon #pcGrid{display:none!important}
        #pipiCon #pcDash table,#pipiCon #pcDash>.pc-mu:last-child{display:none}
        #pipiCon .pc-bnav .pc-tab{min-height:62px!important;font-size:13px!important;padding:4px 0 calc(4px + env(safe-area-inset-bottom,0px))!important}
        #pipiCon .pc-bnav .pc-tab .v3i{width:30px;height:30px}
        #pcSheet .sh-tabs button{min-height:52px;font-size:15px}
        #pcSheet .sh-tabs button img{width:24px;height:24px}
        #pcSheet .sh-hd [data-x]{min-height:44px;font-size:15px}
        .v3-ops{grid-template-columns:repeat(3,1fr)!important;gap:8px!important}
        .v3-ops button{min-height:72px!important;font-size:14px!important}
        .v3-ops button img{width:34px!important;height:34px!important}
        .v3-mrow{grid-template-columns:84px 1fr!important;padding:10px 0!important}
        .v3-mrow img{width:84px!important;height:56px!important}
        .v3-mrow .bt{display:grid!important;grid-template-columns:1.4fr 1fr;gap:8px!important}
        .v3-mrow .bt .pb{min-height:44px!important;font-size:14px!important;padding:0 6px!important;justify-content:center}
        .v3-mrow .bt .v3-sch{grid-column:1/-1;background:none!important;border:0!important;min-height:28px!important;color:#b39d7e!important;font-size:12.5px!important;justify-content:flex-start;padding:0!important}
        .v3-irow{padding:10px 0!important}
        .v3-irow .st4{grid-template-columns:repeat(2,1fr)!important;gap:6px!important}
        .v3-irow .st4 .pb{min-height:42px!important;font-size:14px!important;opacity:.5}
        .v3-irow .st4 .pb.on{opacity:1}
        @media (min-width:700px){.v3-irow .st4{grid-template-columns:repeat(4,1fr)!important}}
        .v3-seg .pb{min-height:40px!important;font-size:14px!important}
        .v3-in{min-height:44px!important;font-size:16px!important}
        .v3-card{grid-template-columns:64px 1fr!important}
        .v3-card .pt{width:64px!important;height:64px!important}
        .v3-q{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}
        .v3-q button{min-height:44px;font-size:14px;display:flex;align-items:center;justify-content:center;gap:4px}
        .v3-q button img{width:22px;height:22px;border-radius:4px}
        .v3-card .more{font-size:12px;color:#3ff0dc;margin-top:6px}
        #pipiCon button,#pcSheet button,#pcBag button,.ru-wrap button,#pipiCon select,#pipiCon input{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
        #pipiCon button:active,#pcSheet button:active,#pcBag button:active,.v3-card:active{transform:scale(.95);filter:brightness(1.35)}
        #pipiCon button,#pcSheet button,#pcBag button{transition:transform .08s,filter .08s}
        @keyframes v3tap{0%{box-shadow:0 0 0 0 rgba(63,240,220,.9)}100%{box-shadow:0 0 0 14px rgba(63,240,220,0)}}
        .v3-tapd{animation:v3tap .45s ease-out}
        .v3-pend{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:10px;font-size:12px;font-weight:700;margin-top:4px}
        @keyframes v3spin{to{transform:rotate(360deg)}}
        .v3-pend i{display:inline-block;width:10px;height:10px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:v3spin .8s linear infinite}
        #v3Guide{position:fixed;inset:0;z-index:2147483647;background:rgba(2,3,8,.88);display:flex;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top,0px)) 16px max(16px,env(safe-area-inset-bottom,0px))}
        #v3Guide .gc{background:#170d10;border:1px solid #3ff0dc;max-width:420px;width:100%;padding:18px;border-radius:10px;color:#f0e4cf}
        #v3Guide .gc img{width:72px;height:72px;border-radius:12px;display:block;margin:0 auto 10px}
        #v3Guide h3{margin:0 0 8px;color:#f2b04a;font-size:19px;text-align:center}
        #v3Guide p{font-size:15px;line-height:1.7;margin:0 0 6px}
        #v3Guide .dots{display:flex;gap:6px;justify-content:center;margin:12px 0}
        #v3Guide .dots b{width:8px;height:8px;border-radius:50%;background:#3a2028}
        #v3Guide .dots b.on{background:#3ff0dc}
        #v3Guide .gb{display:flex;gap:8px}
        #v3Guide .gb button{flex:1;min-height:48px;font-size:16px;font-weight:700;border-radius:8px;background:#241318;color:#3ff0dc;border:1px solid #3ff0dc;cursor:pointer;touch-action:manipulation}
        #v3Guide .gb button.pri{background:#f2b04a;color:#05060a;border-color:#f2b04a}
        #v3Help{min-height:30px!important;padding:0 10px!important}
        #pipiCon .pc-jump{display:none!important}
        #v3Ov{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:8px;margin-bottom:10px}
        #v3Ov .v3-card{margin:0}
        @media (min-width:900px){#pcSheet .sh-bd>*{max-width:860px;margin-left:auto;margin-right:auto}}
        .v3-card{background:#170d10;border:1px solid #3a2028;border-left:3px solid var(--c,#3ff0dc);margin:0 0 8px;padding:8px;display:grid;grid-template-columns:56px 1fr;gap:8px;cursor:pointer}
        .v3-card:active{background:#241318}
        .v3-card .pt{width:56px;height:56px;border-radius:8px;object-fit:cover;border:1px solid #3a2028;background:#241318}
        .v3-card .nm{font-weight:800;font-size:15px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .v3-card .ac{font-size:11px;color:#b39d7e;font-weight:400}
        .v3-card .ln{display:flex;gap:6px;align-items:center;font-size:12.5px;color:#cdbda4;flex-wrap:wrap}
        .v3-card .mp{display:flex;gap:6px;align-items:center;margin-top:4px;font-size:12.5px}
        .v3-card .mp img{width:54px;height:36px;object-fit:cover;border-radius:4px;border:1px solid #3a2028}
        .v3-bar{height:6px;background:#241318;border-radius:3px;overflow:hidden;flex:1;min-width:50px}
        .v3-bar b{display:block;height:100%}
        .v3-st{font-size:12.5px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .v3-tag{display:inline-block;padding:0 6px;border-radius:4px;font-size:11px;line-height:18px;background:#241318;color:#cdbda4}
        .v3-btns{display:flex;gap:6px;margin-top:6px}
        .v3-btns button{flex:1;min-height:38px;display:flex;align-items:center;justify-content:center;gap:4px;font-size:13px}
        .v3-btns button img{width:20px;height:20px;border-radius:4px}
        #pcSheet{position:fixed;inset:0;z-index:2147483646;background:#090507;color:#f0e4cf;display:flex;flex-direction:column}
        #pcSheet .sh-hd{display:flex;gap:10px;align-items:center;padding:calc(8px + env(safe-area-inset-top,0px)) max(10px,env(safe-area-inset-right,0px)) 8px max(10px,env(safe-area-inset-left,0px));border-bottom:1px solid #3a2028;background:#170d10}
        #pcSheet .sh-hd img{width:44px;height:44px;border-radius:8px;object-fit:cover}
        #pcSheet .sh-tabs{display:flex;overflow-x:auto;border-bottom:1px solid #3a2028;background:#170d10;padding:0 max(6px,env(safe-area-inset-left,0px))}
        #pcSheet .sh-tabs button{flex:1 0 auto;background:none;border:0;border-bottom:3px solid transparent;color:#cdbda4;padding:9px 10px;font-size:14px;display:flex;align-items:center;gap:4px;cursor:pointer}
        #pcSheet .sh-tabs button img{width:20px;height:20px;border-radius:4px}
        #pcSheet .sh-tabs button.on{color:#fff;border-bottom-color:#3ff0dc;font-weight:700}
        #pcSheet .sh-bd{flex:1;overflow:auto;padding:10px max(10px,env(safe-area-inset-right,0px)) calc(16px + env(safe-area-inset-bottom,0px)) max(10px,env(safe-area-inset-left,0px));-webkit-overflow-scrolling:touch}
        #pcSheet .pc-card{display:block!important;border:0!important;background:none!important;padding:0!important;margin:0!important;box-shadow:none!important}
        #pcSheet .pc-card:after,#pcSheet .pc-card:before{display:none!important}
        #pcSheet .pc-card>*{display:none!important}
        #pcSheet[data-sub=st] .pc-card>[data-top],#pcSheet[data-sub=st] .pc-card>[data-now],#pcSheet[data-sub=st] .pc-card>[data-extra],#pcSheet[data-sub=st] .pc-card>[data-cmd],#pcSheet[data-sub=st] .pc-card>[data-ab-st],#pcSheet[data-sub=st] .pc-card>details.pc-feed{display:block!important}
        #pcSheet[data-sub=map] .pc-card>[data-home],#pcSheet[data-sub=map] .pc-card>[data-quick],#pcSheet[data-sub=map] .pc-card>details.pc-sch{display:block!important}
        #pcSheet .pc-card [data-top]{pointer-events:none}
        #pcSheet .v3-ml{display:none}
        #pcSheet[data-sub=map] .v3-ml{display:block}
        #pcSheet .v3-ops{display:none}
        #pcSheet[data-sub=st] .v3-ops{display:grid}
        .v3-ops{grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0}
        .v3-ops button{min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:12.5px}
        .v3-ops button img{width:28px;height:28px;border-radius:6px}
        .v3-mrow{display:grid;grid-template-columns:72px 1fr;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid #241318}
        .v3-mrow img{width:72px;height:48px;object-fit:cover;border-radius:5px;border:1px solid #3a2028}
        .v3-mrow .nm{font-weight:700;color:#fff}
        .v3-mrow .bt{display:flex;gap:6px;margin-top:4px;flex-wrap:wrap}
        .v3-mrow .bt button{min-height:32px;font-size:12.5px}
        .v3-seg{display:flex;gap:4px;flex-wrap:wrap;margin:6px 0}
        .v3-seg button{min-height:32px;font-size:12.5px}
        .v3-in{background:#090507;border:1px solid #3a2028;color:#fff;padding:6px 8px;min-height:36px;font-size:14px;border-radius:4px}
        .v3-bless{box-shadow:0 0 0 2px #f2b04a,0 0 10px 2px rgba(255,215,106,.85)!important;border-color:#f2b04a!important}
        .v3-curse{box-shadow:0 0 0 2px #ff6fb0,0 0 8px 2px rgba(185,103,255,.7)!important}
        .v3-irow{display:grid;grid-template-columns:36px 1fr;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid #241318}
        .v3-ico{width:36px;height:36px;border-radius:6px;background:#241318;border:1px solid #3a2028;object-fit:contain;display:flex;align-items:center;justify-content:center;font-weight:800;color:#3ff0dc;font-size:15px;overflow:hidden;image-rendering:pixelated}
        .v3-irow .st4{display:flex;gap:3px;margin-top:4px;flex-wrap:wrap}
        .v3-irow .st4 button{min-height:30px;padding:0 8px;font-size:12px;opacity:.55}
        .v3-irow .st4 button.on{opacity:1;outline:2px solid currentColor}
        .v3-lg{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px}
        .v3-lt{background:#170d10;border:1px solid #3a2028;padding:6px 4px;text-align:center;font-size:12px;cursor:pointer}
        .v3-lt .v3-ico{margin:0 auto 3px;width:40px;height:40px}
        .v3-lt b{display:block;color:#9be65c;font-size:13px}
        .v3-lt .n{color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .v3-h{font-size:16px;font-weight:800;color:#f2b04a;margin:4px 0 6px;display:flex;align-items:center;gap:8px}
        .v3-h img{width:26px;height:26px;border-radius:6px}
        /* ── 3.6.0 手指好按、不切字 ── */
        #pipiCon .pb.sm,#pcSheet .pb.sm,#v3HdB .pb{min-height:38px!important;padding:0 12px!important;font-size:13.5px!important}
        #pipiCon .v3-seg .pb.sm,#pcSheet .v3-seg .pb.sm{min-height:40px!important}
        #pipiCon select,#pcSheet select,#pipiCon input:not([type=checkbox]):not([type=radio]):not([type=range]),#pcSheet input:not([type=checkbox]):not([type=radio]):not([type=range]){min-height:42px!important;font-size:16px!important}
        #pipiCon input[type=checkbox],#pcSheet input[type=checkbox]{width:22px;height:22px;vertical-align:middle;margin-right:6px}
        #pipiCon label.pc-row,#pcSheet label.pc-row{min-height:38px;align-items:center}
        .v3-mrow .bt .v3-sch{min-height:38px!important;font-size:13px!important}
        .v3-card .nm,.v3-st,.v3-lt .n,.v3-card .mp div{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere}
        .v3-irow .st4 .pb{opacity:.72}
        #pcSheet .sh-tabs{display:grid!important;grid-template-columns:repeat(var(--n,5),1fr);overflow:visible!important}
        #pcSheet .sh-tabs button{flex-direction:column;justify-content:center;gap:2px!important;padding:6px 2px!important;font-size:12.5px!important;min-height:58px!important;min-width:0;white-space:nowrap}
        #pcSheet .sh-tabs button img{width:26px!important;height:26px!important}
        @media (min-width:700px){#pcSheet .sh-tabs button{flex-direction:row;font-size:15px!important;gap:6px!important}}
        #pcSheet .sh-hd [data-sb] span{white-space:nowrap;display:inline-block;margin-right:8px}
        .v3-hc{border-top:1px solid #3a2028;padding:10px 0;cursor:pointer}
        .v3-hc .g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px}
        .v3-hc .g div{background:#170d10;border:1px solid #3a2028;padding:5px 4px;text-align:center;font-size:11.5px;color:#cdbda4}
        .v3-hc .g b{display:block;font-size:14.5px;color:#fff;font-variant-numeric:tabular-nums}
        .v3-tw table{min-width:560px}
        .v3-card.v4{display:block!important;padding:12px;margin:0 0 12px;border-left-width:4px}
        .v4 .c-hd{display:flex;align-items:center;gap:10px}
        .v4 .c-hd .pt{width:52px!important;height:52px!important;flex:none}
        .v4 .c-id{flex:1;min-width:0}
        .v4 .nm{font-size:18px!important;line-height:1.2}
        .v4 .c-sub{font-size:12.5px;color:#b39d7e;margin-top:2px}
        .v4 .c-state{flex:none;max-width:46%;display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;padding:5px 10px;border:1px solid;border-radius:999px;line-height:1.25;overflow-wrap:anywhere}
        .v4 .c-state i{width:8px;height:8px;border-radius:50%;flex:none}
        .v4 .c-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}
        .v4 .c-kpi div{background:#170d10;border:1px solid #3a2028;padding:7px 4px;text-align:center;min-width:0}
        .v4 .c-kpi small{display:block;font-size:11.5px;color:#b39d7e;line-height:1.3}
        .v4 .c-kpi b{display:block;font-size:16px;margin-top:2px;font-variant-numeric:tabular-nums;white-space:nowrap}
        .v4 .c-bars{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
        .v4 .c-bl{display:flex;justify-content:space-between;font-size:12px;color:#cdbda4;margin-bottom:3px;font-variant-numeric:tabular-nums}
        .v4 .v3-bar{height:8px;border-radius:4px;min-width:0}
        .v4 .c-map{display:flex;align-items:center;gap:10px;margin-top:10px}
        .v4 .c-map img{width:64px;height:42px;object-fit:cover;border-radius:6px;border:1px solid #3a2028;flex:none}
        .v4 .c-zn{font-size:14.5px;color:#fff;font-weight:700}
        .v4 .c-hm{font-size:12px;margin-top:2px}
        .v4 .c-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
        .v4 .c-chips span{font-size:12.5px;color:#f0e4cf;border:1px solid #3a2028;background:#170d10;padding:4px 8px;border-radius:6px}
        .v4 .c-warn{margin-top:8px;font-size:13px;color:#ff5f48;background:#2a0812;padding:6px 8px;border-left:3px solid #ff5f48}
        .v4 .c-tip{margin-top:10px;padding:8px 10px;font-size:13px;line-height:1.5;color:#f0e4cf;background:#141203;border-left:3px solid #f2b04a;cursor:pointer;position:relative;padding-right:22px}
        .v4 .c-tip b{color:#f2b04a}.v4 .c-tip span{position:absolute;right:8px;top:50%;transform:translateY(-50%);color:#f2b04a;font-size:16px}
        .v4 .v3-pend{margin-top:8px}
        .v4q{grid-template-columns:repeat(4,1fr)!important;margin-top:12px!important}
        .v4q button{flex-direction:column!important;gap:3px!important;min-height:58px!important;font-size:12.5px!important;padding:6px 2px!important;white-space:nowrap}
        .v4q button img{width:24px!important;height:24px!important}
        .v3-sum{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}
        .v3-sum div{background:#170d10;border:1px solid #3a2028;border-left:3px solid var(--k,#3ff0dc);padding:6px 8px;min-width:0}
        .v3-sum small{display:block;font-size:11.5px;color:#b39d7e}
        .v3-sum b{display:block;font-size:13.5px;color:#fff;overflow-wrap:anywhere;line-height:1.35}
        .v3-sum em{font-style:normal;color:var(--k,#3ff0dc);font-variant-numeric:tabular-nums}
        `; document.documentElement.appendChild(cs); }
      { const cs = document.getElementById('pipiConCss4') || document.createElement('style'); cs.id = 'pipiConCss4'; cs.textContent = `
/* ════ 4.0：全部重排。一套間距、一套列表、一套按鈕 ════ */
#pipiCon,#pcSheet{--ln:#3a2028;--s1:#170d10;--s2:#241318;--mu:#b39d7e;--tx:#f0e4cf;--ac:#3ff0dc;--cy:#3ff0dc;--bd:#3a2028}
#pipiCon{background:#090507!important;font-size:15px!important;color:var(--tx)!important}
#pipiCon:before{display:none!important}
#pipiCon .sg-off,#pipiCon #pcFind,#pipiCon .pc-jump,#pipiCon [data-pane]>.v3-h{display:none!important}
#pipiCon h3,#pcSheet h3{font-size:16px;font-weight:700;color:#fff;margin:22px 0 8px;line-height:1.35}
#pipiCon .pc-sec>h3:first-child,#pipiCon .pc-sec>div:first-child>h3:first-child,#pipiCon [data-es]>h3:first-child{margin-top:0}
#pipiCon .pc-bar{position:sticky!important;top:0;z-index:8;padding:env(safe-area-inset-top,0px) 0 0!important;background:#0f080a!important;border:0!important;border-bottom:1px solid var(--ln)!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
#pipiCon .pc-bar:after,#pipiCon .pc-bar:before,#pipiCon .v3-hero:before{display:none!important}
#pipiCon .v3-hero{background:none!important;border:0!important;min-height:0!important;margin:0!important;padding:8px max(16px,env(safe-area-inset-right,0px)) 6px max(16px,env(safe-area-inset-left,0px))!important;display:flex!important;align-items:center!important;gap:10px}
.hd-t{flex:1;min-width:0;line-height:1.25}.hd-t b{display:block;font-size:18px;font-weight:800;color:#fff}.hd-t span{font-size:12.5px;color:#9be65c}.hd-t span.bad{color:#f2b04a}
.hd-b{display:flex;gap:8px}
#pipiCon .hd-b .pb{min-height:40px!important;padding:0 12px!important;font-size:14px!important;gap:6px}
#pipiCon .hd-b .ic{width:18px;height:18px}
#pipiCon .sg-bar{display:flex;padding:0 max(8px,env(safe-area-inset-right,0px)) 0 max(8px,env(safe-area-inset-left,0px))}
#pipiCon .sg-bar button{flex:1 1 0;min-width:0;min-height:42px;padding:0 1px;background:none;border:0;border-bottom:2px solid transparent;color:var(--mu);font-size:13.5px;font-weight:600;white-space:nowrap;cursor:pointer}
#pipiCon .sg-bar button.on{color:#fff;border-bottom-color:var(--cy)}
#pipiCon .pc-main{padding:14px max(16px,env(safe-area-inset-right,0px)) 24px max(16px,env(safe-area-inset-left,0px))!important;max-width:760px;margin:0 auto!important}
/* 區塊：不再每塊都框起來，靠留白分段 */
#pipiCon .pc-sec{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0 0 22px!important;clip-path:none!important;border-radius:0!important}
#pipiCon .pc-sec:before,#pipiCon .pc-sec:after,#pipiCon .pc-card:before,#pipiCon .pc-card:after,#pipiCon .v3-card:before,#pipiCon .v3-card:after{display:none!important}
#pipiCon .pc-card,#pcSheet .pc-more{clip-path:none!important;box-shadow:none!important}
#pipiCon #pcCraft .pc-card{background:var(--s1)!important;border:1px solid var(--ln)!important;border-radius:14px!important;padding:14px!important;margin:0 0 12px!important}
#pipiCon #pcGem>summary,#pipiCon #pcAdv>summary,#pipiCon #pcOps>summary,#pipiCon #pcMoreSet>summary{display:none!important}
#pipiCon #pcSum{padding:0 0 12px!important;display:flex;flex-direction:column-reverse;gap:2px;font-size:14px}
#pipiCon #pcSum:before,#pipiCon #pcSum:after{display:none!important}
#pipiCon [data-pane=earn][data-sub=day] [data-es]:not([data-es=day]),#pipiCon [data-pane=earn][data-sub=cost] [data-es]:not([data-es=cost]),#pipiCon [data-pane=earn][data-sub=abil] [data-es]:not([data-es=abil]){display:none!important}
#pipiCon [data-pane=earn]{display:flex;flex-direction:column}#pipiCon [data-pane=earn][data-sub=day] #pcTrend{order:-1}#pipiCon [data-pane=earn][style*="none"]{display:none!important}
/* 按鈕 */
#pipiCon .pb,#pcSheet .pb{clip-path:none!important;border-radius:10px!important;background:var(--s2)!important;border:1px solid #6b3a3a!important;color:#f0e4cf!important;text-shadow:none!important;box-shadow:none!important;font-weight:600!important;font-size:14.5px!important;min-height:44px!important;padding:0 14px!important;letter-spacing:0;display:inline-flex;align-items:center;justify-content:center;gap:6px;line-height:1.25;background-image:none!important}
#pipiCon .pb:before,#pipiCon .pb:after,#pcSheet .pb:before,#pcSheet .pb:after{display:none!important}
#pipiCon .pb.sm,#pcSheet .pb.sm{min-height:38px!important;font-size:14px!important;padding:0 12px!important}
#pipiCon .pb.sm.pri,#pcSheet .v3-seg .pb.pri{background:rgba(63,240,220,.16)!important;border-color:#3ff0dc!important;color:#fff!important}
#pipiCon .pb.pri:not(.sm),#pcSheet .pb.pri:not(.sm){background:#3ff0dc!important;border-color:#3ff0dc!important;color:#03211d!important}
#pcSheet .v3-seg .pb.pri{background:rgba(63,240,220,.16)!important;color:#fff!important}
#pipiCon .pb.dan,#pcSheet .pb.dan{background:rgba(255,95,72,.12)!important;border-color:#a8402e!important;color:#ff9a85!important}
#pipiCon .pb:disabled{opacity:.4}
#pipiCon .pb.wide,#pipiCon .pb.more{display:flex;width:100%;margin:12px 0 0}
#pipiCon .pb.more{background:none!important;color:var(--cy)!important}
#pipiCon .ic,#pcSheet .ic{width:20px;height:20px;flex:none;display:block}
#pipiCon input:not([type=checkbox]),#pipiCon select,#pipiCon textarea,#pcSheet input:not([type=checkbox]),#pcSheet select{background-color:var(--s1)!important;border:1px solid #6b3a3a!important;border-radius:10px!important;color:#fff!important;min-height:44px!important;font-size:16px!important;padding:0 12px!important;box-shadow:none!important;min-width:0}
#pipiCon textarea{padding:10px 12px!important}
#pipiCon .fl{display:flex;gap:8px;margin:0 0 10px}#pipiCon .fl>*{flex:1 1 0;min-width:0}#pipiCon .fl>.pb{flex:0 0 auto}#pipiCon .fl>input+select{flex:0 0 42%}
#pipiCon .v3-seg,#pcSheet .v3-seg{display:flex!important;flex-wrap:nowrap!important;gap:8px!important;overflow-x:auto;margin:0 -16px 12px!important;padding:0 16px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
#pipiCon .v3-seg::-webkit-scrollbar{display:none}
#pipiCon .v3-seg .pb,#pcSheet .v3-seg .pb{flex:0 0 auto;white-space:nowrap;border-radius:999px!important}
#pipiCon .hint{font-size:12.5px;line-height:1.6;color:var(--mu);margin:10px 0}
#pipiCon .fl+.hint{margin-top:0}
#pipiCon .none{padding:28px 0;text-align:center;color:var(--mu);font-size:14px}
#pipiCon .good{color:#9be65c;font-size:14px;margin:0 0 10px}
#pipiCon .ck{margin:14px 0 0;font-size:14px;line-height:1.6}
#pipiCon .two{display:flex;gap:8px;margin-top:10px}#pipiCon .two>*{flex:1}
/* 大數字 */
#pipiCon .kp{display:grid;grid-template-columns:repeat(3,1fr);gap:0;margin:0 0 14px}
#pipiCon .kp.two{grid-template-columns:repeat(2,1fr);display:grid;background:var(--s1);border-radius:12px;padding:12px 14px}
#pipiCon .kp>div{min-width:0;padding-left:12px;border-left:1px solid var(--ln)}#pipiCon .kp>div:first-child{padding-left:0;border:0}
#pipiCon .kp small{display:block;font-size:12px;color:var(--mu);line-height:1.4}
#pipiCon .kp b{display:block;font-size:17px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1.4}
/* 列表：左圖示、中間名稱、右邊數字 */
#pipiCon .lr{border-bottom:1px solid var(--ln)}
#pipiCon .lr-h{display:flex;align-items:center;gap:12px;min-height:60px;padding:9px 0;cursor:pointer;list-style:none}
#pipiCon .lr-h::-webkit-details-marker{display:none}#pipiCon .lr-h.top{min-height:0;padding-bottom:4px}
#pipiCon .lr-h .m{flex:1 1 0;min-width:0}
#pipiCon .lr-h .m b{display:block;font-size:15.5px;font-weight:600;color:#fff;line-height:1.35;overflow-wrap:anywhere}
#pipiCon .lr-h small{display:block;font-size:12.5px;color:var(--mu);line-height:1.45}
#pipiCon .lr-h small.mi{color:#d8c9b0;font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#pipiCon .lr-d .mi2{margin-bottom:14px}#pipiCon .lr-d .mi2 dl{grid-template-columns:5.5em minmax(0,1fr)}#pipiCon .lr-d .mi2 dd{text-align:left;overflow-wrap:anywhere;white-space:pre-line}
#pipiCon .lr-h .r{flex:0 0 auto;max-width:48%;text-align:right;font-variant-numeric:tabular-nums}
#pipiCon .lr-h .r b{display:block;font-size:15.5px;font-weight:700;line-height:1.35;white-space:nowrap}
#pipiCon .lr-h .no{flex:0 0 22px;font-size:17px;font-weight:700;color:var(--mu);text-align:center}
#pipiCon .lr-h .ar{flex:0 0 20px;color:var(--mu);font-size:18px;text-align:center}
#pipiCon .lr-h .mp{width:54px;height:38px;object-fit:cover;border-radius:8px;flex:none}
#pipiCon .lr.op{background:var(--s1);margin:0 -16px;padding:0 16px}
#pipiCon details.lr>summary:after{content:"";width:8px;height:8px;border-right:2px solid var(--mu);border-bottom:2px solid var(--mu);transform:rotate(45deg);flex:none;margin:-4px 2px 0 0}
#pipiCon details.lr[open]>summary:after{transform:rotate(-135deg);margin-top:4px}
#pipiCon .lr-d{padding:2px 0 14px;font-size:14px}
#pipiCon .lr-d p{margin:0 0 8px;line-height:1.7;color:#ddd0b8;overflow-wrap:anywhere;font-size:14.5px}
#pipiCon .lr-d dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:7px 14px;margin:0 0 10px;font-size:14px;line-height:1.45}
#pipiCon .lr-d dt{color:var(--mu);overflow-wrap:anywhere}#pipiCon .lr-d dd{margin:0;text-align:right;color:var(--tx);font-variant-numeric:tabular-nums}
#pipiCon .lr-d .st4{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important;margin:0 0 12px!important}
#pipiCon .lr-d .st4 .pb.on{background:rgba(63,240,220,.16)!important;border-color:#3ff0dc!important;color:#fff!important}
#pipiCon .lr .px{padding:0 0 11px;font-size:14px;line-height:1.55}#pipiCon .lr .px>div{display:flex;gap:10px}#pipiCon .lr .px i{font-style:normal;font-weight:700;flex:none}
#pipiCon .lr .pr{border-top:1px solid var(--ln);padding:9px 0}#pipiCon .lr .pr>div{display:flex;justify-content:space-between;font-size:14.5px}#pipiCon .lr .pr small{display:block;color:var(--mu);font-size:12.5px;line-height:1.5}
#pipiCon .sug{background:rgba(242,176,74,.08);border:1px solid #6b5c25;border-radius:12px;padding:12px;margin:0 0 12px}#pipiCon .sug p{margin:4px 0 0;font-size:13.5px;line-height:1.6;color:#ddd0b8}
#pipiCon .v3-ico{width:38px;height:38px;border-radius:9px;background:var(--s2);border:0;flex:none}
#pipiCon .v3-tag{background:var(--s2);color:var(--mu);font-size:11.5px;border-radius:5px;margin-left:6px;padding:0 6px;font-weight:500}
/* 總覽 */
#pipiCon #pcDash .kp{margin-bottom:12px}#pipiCon #pcDash{margin-bottom:14px!important}
#pipiCon #pcDash .ln{border-top:1px solid var(--ln);padding:9px 0;font-size:13.5px;color:var(--mu);display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 10px}#pipiCon #pcDash .ln b{color:#fff}#pipiCon #pcDash .ln .v3-bar{flex:1 0 100%}#pipiCon #pcDash .ln.hot{color:#ff5f48}
#pipiCon #v3Ov{display:grid;grid-template-columns:1fr;gap:12px;margin:0}
#pipiCon #v3Sub.wait{color:#f2b04a}
#pipiCon .pc-lk{order:99;margin:0 0 12px;padding:12px 14px;border:1px solid #6b5a1e;background:#1f1a0b;border-radius:12px;display:flex;flex-direction:column;gap:4px}#pipiCon .pc-lk b{color:#f2b04a;font-size:16px}#pipiCon .pc-lk span{color:#ddd0b8;font-size:14px;line-height:1.6}
#pipiCon .pc-lkh{margin:8px 0;color:#cdbda4;font-size:14px}#pipiCon .pc-lkh summary{min-height:44px;display:flex;align-items:center;cursor:pointer}#pipiCon .pc-lkh summary:after{content:'＋';margin-left:auto;color:#b39d7e}#pipiCon .pc-lkh[open] summary:after{content:'－'}#pipiCon .pc-lkh>div{padding:8px 0;border-top:1px solid #241318;display:flex;flex-direction:column;gap:2px}#pipiCon .pc-lkh>div b{color:#f0e4cf}
#pipiCon .v3-card.v4{background:var(--s1)!important;border:1px solid var(--ln)!important;border-radius:14px!important;padding:13px 14px!important;margin:0!important;clip-path:none!important;box-shadow:none!important}
.v4 .c-hd .pt{width:46px!important;height:46px!important;border-radius:12px;border:0}
.v4 .nm{font-size:17px!important}.v4 .c-sub{font-size:13px;color:var(--mu);margin:0}
.v4 .c-state{border:0!important;padding:0!important;font-size:13.5px}
#pipiCon .v4 .kp{margin:12px 0 10px}#pipiCon .v4 .kp b{font-size:16px}
.v4 .c-bars{gap:16px;margin-top:0}.v4 .c-bl{font-size:12px;color:var(--mu);margin-bottom:4px}.v3-bar{background:#3a2028}.v4 .v3-bar{height:5px}
.v4 .c-map{margin-top:12px;gap:11px}.v4 .c-map img{width:54px;height:38px;border:0;border-radius:8px}
.v4 .c-zn{font-size:14.5px;font-weight:600}.v4 .c-hm{font-size:12.5px;color:var(--mu);line-height:1.5;margin:0}
#pipiCon .v4 .v4q{display:grid!important;grid-template-columns:repeat(4,1fr)!important;gap:0!important;margin:12px -14px -13px!important;border-top:1px solid var(--ln)}
#pipiCon .v4 .v4q .pb{flex-direction:column!important;gap:3px!important;min-height:56px!important;font-size:12.5px!important;padding:6px 0!important;border:0!important;border-radius:0!important;background:none!important;color:#ddd0b8!important}
#pipiCon .v4 .v4q .pb+.pb{border-left:1px solid var(--ln)!important}#pipiCon .v4 .v4q .ic{color:#3ff0dc;width:22px;height:22px}
#pipiCon .c-tip{position:relative;padding:11px 34px 11px 14px;border:1px solid var(--ln);border-radius:14px;cursor:pointer;background:none}#pipiCon .c-tip small{display:block;font-size:12px;color:var(--mu)}#pipiCon .c-tip b{font-size:14.5px;color:#fff;font-weight:600}#pipiCon .c-tip i{position:absolute;right:14px;top:50%;transform:translateY(-50%);font-style:normal;font-size:22px;color:var(--mu)}
/* 能力 */
#pipiCon .abc{border-bottom:1px solid var(--ln);padding-bottom:10px}#pipiCon .abc .lr-h{cursor:default;min-height:52px}
#pipiCon .ab6{display:grid;grid-template-columns:repeat(6,1fr);text-align:center}#pipiCon .ab6 small{display:block;font-size:12px;color:var(--mu);line-height:1.35}#pipiCon .ab6 b{display:block;font-size:16px;color:#fff;line-height:1.3}#pipiCon .ab6 i{font-style:normal;color:#9be65c}
/* 收合 */
#pipiCon details.pc-more,#pcSheet details.pc-more{border:0!important;border-top:1px solid var(--ln)!important;margin:12px 0 0!important;padding:0!important;background:none!important}
#pipiCon details.pc-more>summary,#pcSheet details.pc-more>summary{min-height:46px;display:flex;align-items:center;color:var(--cy)!important;font-size:14.5px;font-weight:600;cursor:pointer;list-style:none}
#pipiCon details.pc-more>summary::-webkit-details-marker{display:none}#pipiCon details.pc-more>summary:after{content:"＋";margin-left:auto;color:var(--mu)}#pipiCon details.pc-more[open]>summary:after{content:"−"}
#pipiCon .pc-chip{display:flex!important;align-items:center;justify-content:space-between;gap:10px;border:0!important;border-bottom:1px solid var(--ln)!important;background:none!important;border-radius:0!important;margin:0!important;padding:7px 0!important;font-size:15px;clip-path:none!important}
#pipiCon .pc-chip .pb{min-height:36px!important}
#pipiCon .pc-mu{color:var(--mu)}
#pipiCon .v3-tw table{min-width:0}
/* 底部導覽 */
#pipiCon .pc-bnav{background:#0f080a!important;border-top:1px solid var(--ln)!important;box-shadow:none!important;padding:0 max(4px,env(safe-area-inset-right,0px)) max(0px,calc(env(safe-area-inset-bottom,0px) - 12px)) max(4px,env(safe-area-inset-left,0px))!important}
#pipiCon .pc-bnav .pc-tab{min-height:54px!important;padding:6px 0 4px!important;border:0!important;background:none!important;box-shadow:none!important;clip-path:none!important;color:var(--mu)!important;font-size:12px!important;font-weight:600;gap:3px!important;justify-content:center;text-shadow:none!important}
#pipiCon .pc-bnav .pc-tab.on{color:#3ff0dc!important}#pipiCon .pc-bnav .pc-tab .ic{width:24px;height:24px}
#pipiCon.pc-has-bnav{padding-bottom:calc(66px + env(safe-area-inset-bottom,0px))!important}
#pipiCon .pc-top-btn{bottom:calc(68px + env(safe-area-inset-bottom,0px))!important;right:max(14px,env(safe-area-inset-right,0px))!important;width:44px!important;height:44px!important;background:#241318!important;border:1px solid #6b3a3a!important;color:#f0e4cf!important;box-shadow:0 4px 14px rgba(0,0,0,.5)!important}
/* 電腦 */
#pipiCon .pc-tabs:not(.pc-bnav){display:flex!important;gap:4px;padding:0 16px;border:0!important}
#pipiCon .pc-tabs:not(.pc-bnav) .pc-tab{background:none!important;border:0!important;border-radius:10px;clip-path:none!important;box-shadow:none!important;text-shadow:none!important;color:var(--mu)!important;min-height:44px;font-size:15px;font-weight:600;display:flex;align-items:center;gap:8px;padding:0 14px}
#pipiCon .pc-tabs:not(.pc-bnav) .pc-tab.on{background:rgba(63,240,220,.14)!important;color:#fff!important}
@media (min-width:761px){#pipiCon .sg-bar{justify-content:flex-start;padding:0 20px}#pipiCon .sg-bar button{flex:0 0 auto;padding:0 16px;font-size:15px}#pipiCon .pc-main{max-width:820px;padding-top:20px!important}#pipiCon .pc-top-btn{bottom:24px!important}#pipiCon .v3-seg{flex-wrap:wrap!important}}
@media (min-width:1000px){#pipiCon .pc-main{max-width:1180px}#pipiCon #v3Ov{grid-template-columns:repeat(auto-fill,minmax(350px,1fr))}#pipiCon [data-pane]:not([data-pane=chars]){max-width:820px;margin:0 auto}}
@media (max-width:374px){#pipiCon .sg-bar button{font-size:12.5px}#pipiCon .kp b{font-size:15px}#pipiCon .hd-b .pb{padding:0 9px!important}}
/* 角色詳細頁 */
#pcSheet{background:#090507!important}#pcSheet .sh-hd{background:#0f080a!important;border:0!important;padding-left:16px!important;padding-right:16px!important}#pcSheet .sh-hd img{width:42px;height:42px;border-radius:12px}
#pcSheet .sh-tabs{background:#0f080a!important;border-bottom:1px solid var(--ln)!important;padding:0 6px!important}
#pcSheet .sh-tabs button{min-height:52px!important;font-size:12.5px!important;color:var(--mu)!important;border-bottom-width:2px!important;text-shadow:none!important}#pcSheet .sh-tabs button.on{color:#fff!important;border-bottom-color:#3ff0dc!important}
#pcSheet .sh-bd{padding:16px max(16px,env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))!important}
#pcSheet .v3-ops{gap:8px!important;margin:0 0 16px!important}#pcSheet .v3-ops .pb{flex-direction:column!important;min-height:66px!important;font-size:13.5px!important;padding:6px!important}#pcSheet .v3-ops .ic{width:24px;height:24px;color:#3ff0dc}
#pcSheet .v3-mrow{border-color:var(--ln)!important;gap:12px!important;padding:14px 0!important;align-items:start!important}#pcSheet .v3-mrow img{border:0!important;border-radius:10px!important}

#pipiCon #pcSum{border:0!important;background:none!important;box-shadow:none!important}
#pipiCon details>summary:before,#pcSheet details.pc-more>summary:before{content:none!important;display:none!important}
#pipiCon .pc-h{color:#fff!important;text-shadow:none!important;font-size:16px!important}
#pipiCon [data-pane=chars]{display:flex;flex-direction:column}#pipiCon [data-pane=chars][style*="none"]{display:none!important}#pipiCon #pcPty{order:-1}#pipiCon #pcSum,#pipiCon #pcEvt{order:-2}
#pipiCon #pcMini,#pipiCon #pcOps .pc-sp{display:none!important}
#pipiCon #pcOps:before{content:"5 隻一起操作"!important;display:block!important;position:static!important;font-size:16px;font-weight:700;color:#fff;border:0!important;background:none!important;width:auto!important;height:auto!important}
#pipiCon #pcOps .pc-row{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important;margin:10px 0 0!important}#pipiCon #pcOps .pc-row>*{width:100%!important;max-width:none!important}#pipiCon #pcOps .pc-row:first-of-type{grid-template-columns:1fr auto}
#pipiCon #pcPty>.pc-row{display:grid!important;grid-template-columns:repeat(3,1fr);gap:8px!important}#pipiCon #pcPty>.pc-row h3{grid-column:1/-1;margin:0}#pipiCon #pcPty>.pc-row .pc-sp{display:none}
#pipiCon label.pc-row{display:flex!important;flex-wrap:nowrap!important;align-items:flex-start!important;gap:10px;line-height:1.55}#pipiCon label.pc-row input{flex:none;margin-top:1px}
#pipiCon #pcPush div.pc-row{display:block!important;line-height:2.6}#pipiCon #pcPush div.pc-row select,#pipiCon #pcPush div.pc-row input{display:inline-block;vertical-align:middle;margin:0 4px}
#pipiCon .pc-sec>details.pc-more:first-child{border-top:0!important;margin-top:-8px!important}
#pipiCon .pc-svg{background:none!important;border:0!important;width:100%;height:auto;display:block}#pipiCon .pc-svg .ax{font-size:10.5px!important;fill:#b39d7e!important}#pipiCon .pc-svg .gl{stroke:#3a2028!important}
#pipiCon #pcNews>details>summary,#pipiCon #pcOff>summary{min-height:52px;display:flex!important;align-items:center;flex-wrap:wrap;gap:2px 8px;border-bottom:1px solid var(--ln);cursor:pointer;list-style:none;padding:8px 0}
#pipiCon #pcOff{margin:0!important}#pipiCon #pcNews{margin:0!important}
#pipiCon #pcLog label{display:inline-flex;align-items:center;min-height:44px;font-size:14px}

#pipiCon #pcOps:before{text-shadow:none!important}#pipiCon,#pipiCon *{text-shadow:none!important}
/* 角色狀態 */
#pcSheet [data-top] .pc-hd,#pcSheet [data-top] .pc-meta{display:none!important}
#pcSheet .pc-g{position:relative;height:26px!important;background:#241318!important;border:0!important;border-radius:8px!important;overflow:hidden;margin:0 0 8px!important;transform:none!important;clip-path:none!important}
#pcSheet .pc-g>div{height:100%!important;background-image:none!important;background-color:#c0392b!important;transform:none!important}#pcSheet .pc-g~.pc-g>div{background-color:#2f73c9!important}
#pcSheet .pc-g:before,#pcSheet .pc-g:after,#pcSheet .pc-g>div:before,#pcSheet .pc-g>div:after{display:none!important}
#pcSheet .pc-g>span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:13px!important;font-weight:700;color:#fff;text-shadow:none!important}
#pcSheet .pc-st{display:grid!important;grid-template-columns:repeat(5,auto)!important;gap:0!important;margin:14px 0!important}
#pcSheet .pc-st>div{background:none!important;border:0!important;border-left:1px solid var(--ln)!important;text-align:center;font-size:14.5px!important;padding:0 6px!important;font-variant-numeric:tabular-nums;overflow:visible!important}#pcSheet .pc-st>div:first-child{border-left:0!important}
#pcSheet .pc-st small{display:block;color:var(--mu)!important;font-size:12px!important;font-weight:400!important;letter-spacing:0!important;opacity:1!important}
#pcSheet [data-now]{background:var(--s1)!important;border:0!important;border-radius:10px!important;padding:11px 14px!important;color:var(--tx)!important;font-size:14px!important;margin:0 0 12px!important}
#pcSheet [data-extra]{font-size:13px!important;line-height:1.75!important;color:#cdbda4}
#pcSheet [data-feed]{max-height:none!important;overflow:visible!important;font-size:13.5px!important;line-height:1.5!important}#pcSheet [data-feed]>div{padding:7px 0;border-bottom:1px solid var(--ln)}
/* 背包、遊戲畫面：全螢幕，跟主畫面同一套 */
#pcBag,#pcRui{--ln:#3a2028;--s1:#170d10;--s2:#241318;--mu:#b39d7e;--tx:#f0e4cf;--ac:#f2b04a;--cy:#3ff0dc;padding:0!important;background:#090507!important;color:#f0e4cf!important;font-size:15px!important}
#pcBag *,#pcRui *{text-shadow:none!important;letter-spacing:0!important}
#pcBag>div,#pcRui>div{width:100%!important;max-width:820px;min-height:100%;background:#090507!important;border:0!important;box-shadow:none!important;clip-path:none!important;border-radius:0!important}
#pcBag>div{padding:0 max(16px,env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))!important}
#pcBag>div>div:first-child{position:sticky;top:0;z-index:3;background:#0f080a;margin:0 -16px;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 10px;border-bottom:1px solid var(--ln)}
#pcBag>div>div:first-child>b{flex:1 1 0;min-width:0;color:#fff!important;font-size:17px!important}#pcBag>div>div:first-child>[data-x]{order:1}#pcBag>div>div:first-child>[data-t]{order:2;flex:1 1 100%;margin-top:-6px}#pcBag>div>div:first-child>[data-scan]{order:3;margin:0!important}
#pcBag>div>div:first-child>[data-scan]{flex:1 1 100%}
#pcBag .pb{clip-path:none!important;border-radius:10px!important;background:#241318!important;border:1px solid #6b3a3a!important;color:#f0e4cf!important;box-shadow:none!important;font-weight:600!important;font-size:14px!important;min-height:40px!important;padding:0 12px!important}
#pcBag .pb:before,#pcBag .pb:after{display:none!important}#pcBag .pb.sm.pri{background:rgba(63,240,220,.16)!important;border-color:#3ff0dc!important;color:#fff!important}#pcBag .pb.pri:not(.sm){background:#3ff0dc!important;color:#03211d!important;border-color:#3ff0dc!important;width:100%;min-height:46px!important}
#pcBag .pb.dan{background:rgba(255,95,72,.12)!important;border-color:#a8402e!important;color:#ff9a85!important}#pcBag [data-x].pb{background:#241318!important;border-color:#6b3a3a!important;color:#f0e4cf!important}
#pcBag select,#pcBag input:not([type=checkbox]){background:#170d10!important;color:#fff!important;border:1px solid #6b3a3a!important;border-radius:10px!important;min-height:44px!important;font-size:16px!important;padding:0 12px!important;max-width:none!important;flex:1}
#pcBag input[type=checkbox]{width:22px;height:22px;accent-color:#3ff0dc;flex:none}
#pcBag details{border:0!important;border-top:1px solid var(--ln)!important;padding:0!important;margin:12px 0 0}#pcBag summary{min-height:46px;display:flex;align-items:center;color:#fff!important;font-size:15.5px;list-style:none}#pcBag summary::-webkit-details-marker{display:none}#pcBag summary:after{content:"＋";margin-left:auto;color:var(--mu)}#pcBag details[open]>summary:after{content:"−"}
#pcBag [data-items] [style*="border-bottom"]{padding:8px 0!important;border-color:var(--ln)!important}#pcBag table{width:100%}#pcBag td{padding:8px 4px!important;border-color:var(--ln)!important}
#pcRui .ru-wrap{max-height:none!important;height:100dvh}#pcRui{overflow:hidden!important}
#pcRui .ru-head{background:#0f080a!important;border-bottom:1px solid var(--ln)!important;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 10px!important}#pcRui .ru-ttl{font-size:17px!important}
#pcRui .ru-body{padding:6px 16px calc(24px + env(safe-area-inset-bottom,0px))!important}#pcRui .ru-foot:not(:empty){background:#0f080a!important;border-color:var(--ln)!important;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px))!important}
#pcRui .ru-b,#pcRui .ru-tb{border-radius:10px!important;background:#241318!important;border:1px solid #6b3a3a!important;color:#f0e4cf!important;box-shadow:none!important;clip-path:none!important}
#pcRui .ru-tb{min-height:42px!important;font-size:14px!important}#pcRui .ru-b.on{background:rgba(63,240,220,.16)!important;border-color:#3ff0dc!important;color:#fff!important}#pcRui .ru-b.pri{background:#3ff0dc!important;border-color:#3ff0dc!important;color:#03211d!important}#pcRui .ru-b.gho{background:none!important;color:var(--mu)!important}
#pcRui .ru-tb.dan{background:#241318!important;border-color:#6b3a3a!important;color:#f0e4cf!important}
#pcRui .ru-h{color:#fff!important;font-size:15.5px!important;font-weight:700!important;margin:18px 0 8px!important}
#pcRui .ru-in,#pcRui select{border-radius:10px!important;background:#170d10!important;border:1px solid #6b3a3a!important;color:#fff!important;min-height:44px!important;font-size:16px!important}
#pcRui .ru-note{padding:0 16px calc(12px + env(safe-area-inset-bottom,0px))!important}
#pcSheet .pc-g>span{transform:none!important;font-style:normal!important}#pcSheet .pc-g>div{box-shadow:none!important}
#pipiCon #pcOps:before{box-shadow:none!important;filter:none!important}
#pipiCon #v3Ov .c-tip{grid-column:1/-1}
#pcSheet .v3-mrow .bt .pb.pri{background:rgba(63,240,220,.16)!important;border-color:#3ff0dc!important;color:#fff!important}
#pcSheet .v3-mrow .bt .v3-sch{background:none!important;border:0!important;color:#b39d7e!important;justify-content:flex-start!important;padding:0!important;font-weight:500!important;min-height:36px!important}
#pipiCon .lr:not([data-cr]):not([data-to]):not([data-lo])>div.lr-h:not([data-iopen]):not([data-mo]):not([data-lo]){cursor:default}
.ic{width:20px;height:20px;flex:none}
#v3Guide .gc{background:#170d10!important;border:1px solid #3a2028!important;border-radius:16px!important}#v3Guide .gc .ic{width:44px;height:44px;display:block;margin:4px auto 12px;color:#3ff0dc}#v3Guide h3{color:#fff!important}
#v3Guide .gb button{border-radius:10px!important;background:#241318!important;border:1px solid #6b3a3a!important;color:#f0e4cf!important}#v3Guide .gb button.pri{background:#3ff0dc!important;border-color:#3ff0dc!important;color:#03211d!important}
#v3Guide,#v3Guide *{font-family:-apple-system,BlinkMacSystemFont,"PingFang TC","Microsoft JhengHei",sans-serif}
`; document.documentElement.appendChild(cs); }
      new MutationObserver(() => box.querySelectorAll('.v3-seg').forEach(g => { const p = g.querySelector('.pri'); if (p && g.scrollWidth > g.clientWidth + 4 && !g._s) { g._s = 1; g.scrollLeft = Math.max(0, p.offsetLeft - g.offsetLeft - 90); } })).observe(box, { childList: true, subtree: true });
      const CLS = s => { s = String(s || ''); return /黑暗妖精/.test(s) ? 'darkelf' : /妖精/.test(s) ? 'elf' : /法師/.test(s) ? 'mage' : /騎士/.test(s) ? 'knight' : /王族|君主/.test(s) ? 'royal' : 'knight'; };
      const MFAM = z => { z = String(z || ''); return /水晶/.test(z) ? 'crystal' : /火龍|龍之谷/.test(z) ? 'volcano' : /風龍|山脈/.test(z) ? 'mountain' : /沙漠/.test(z) ? 'desert' : /洞穴|洞窟|窟/.test(z) ? 'cave' : /地監/.test(z) ? 'dungeon' : /森林|之谷/.test(z) ? 'forest' : /島/.test(z) ? 'island' : /激戰|要塞|被遺棄/.test(z) ? 'battle' : /神殿|祝福|屍/.test(z) ? 'temple' : /塔/.test(z) ? 'tower' : 'field'; };
      const CLS0 = { 1: 'elf', 2: 'mage', 3: 'mage', 4: 'elf', 5: 'mage' };
      const clsOf = i => { const lv = (GM_getValue('st' + i, null) || {}).lv; if (lv && /妖精|法師|騎士|王族|君主/.test(lv)) { const c = CLS(lv); try { localStorage.setItem('pipiCls' + i, c); } catch (e) {} return c; } try { return localStorage.getItem('pipiCls' + i) || CLS0[i] || 'knight'; } catch (e) { return CLS0[i] || 'knight'; } };
      const faceN = i => 'g' + Math.max(1, Math.min(5, i)), arch = i => `<span class="v7a"><img data-im="${faceN(i)}" src="${IM(faceN(i))}" alt=""></span>`;   /* 每隻角色自己的畫像：g＝小頭像、p＝大圖 */
      const shortN3 = i => DEFAULTS[i - 1][1].replace(/^大嶼山/, ''), accN = i => DEFAULTS[i - 1][0] || ('xsos' + (31 + i));
      const fmt = n => Math.round(+n || 0).toLocaleString(), sg = v => (v >= 0 ? '+' : '') + fmt(v);
      const pct = s => { const m = String(s || '').match(/(\d+)\s*\/\s*(\d+)/); return m ? Math.max(0, Math.min(100, +m[1] / +m[2] * 100)) : 0; };
      // ── 物品圖示：遊戲官方公開的 item-catalog.json（跟遊戲同一套圖）＋遊戲視窗讀背包時抓到的圖 ──
      const ICON_BASE = 'https://pipilineage.com';
      let CAT = null;
      const loadCat = () => { if (CAT || location.hostname !== 'pipilineage.com') return; CAT = {}; const c0 = GM_getValue('iconCatT', 0); if (Date.now() - c0 < 24 * 3600e3) { CAT = GM_getValue('iconCat', {}) || {}; return; }
        fetch('/item-catalog.json').then(r => r.json()).then(j => { const m = {}; for (const k in j.icons || {}) m[k] = j.icons[k]; for (const k in j.aliases || {}) if (m[j.aliases[k]] && !m[k]) m[k] = m[j.aliases[k]]; CAT = m; GM_setValue('iconCat', m); GM_setValue('iconCatT', Date.now()); }).catch(() => {}); };
      loadCat();
      const iconSrc = n => { n = String(n || '').replace(/^\+\d+\s*/, '').trim(); const I = GM_getValue('icons', {}) || {}, bn = n.replace(/^(祝福的|受祝福的?|詛咒的)/, ''); let u = I[n] || (CAT && CAT[n]) || I[bn] || (CAT && CAT[bn]); if (!u) return ''; return /^https?:/.test(u) ? u : ICON_BASE + u; };
      const ico = (n, cls) => { const u = iconSrc(n); if (/^(祝福|受祝福)/.test(String(n).replace(/^\+\d+\s*/, ''))) cls = (cls || '') + ' v3-bless'; else if (/^詛咒/.test(String(n).replace(/^\+\d+\s*/, ''))) cls = (cls || '') + ' v3-curse'; return u ? `<img class="v3-ico ${cls || ''}" src="${esc(u)}" loading="lazy" alt="" onerror="this.outerHTML='<span class=&quot;v3-ico&quot;>${esc(String(n || '?').slice(0, 1))}</span>'">` : `<span class="v3-ico ${cls || ''}">${esc(String(n || '?').replace(/^\+\d+\s*/, '').slice(0, 1))}</span>`; };
      // 手機中控拿不到官方清單：電腦中控把「看得到的物品」的圖示存成小表 icons（會同步到手機）
      const syncIcons = () => { if (!CAT || !Object.keys(CAT).length) return; const I = GM_getValue('icons', {}) || {}, want = new Set(); let add = 0;
        for (let i = 1; i <= SLOTS; i++) { const b = GM_getValue('bag' + i, null); if (b && b.items) Object.keys(b.items).forEach(n => want.add(n)); const w = GM_getValue('whInv' + i, null); if (w && w.items) Object.keys(w.items).forEach(n => want.add(n)); ((statsGet(i) || {}).ev || []).forEach(e => { if (e[1] === 'loot') want.add(String(e[2])); }); }
        { const MK = GM_getValue('market', null) || {}; Object.keys(MK.sell || {}).concat(Object.keys(MK.buy || {})).forEach(n => want.add(n)); } ((GM_getValue('sellAll', null) || {}).list || []).forEach(n => want.add(n)); (GM_getValue('protect', []) || []).forEach(n => want.add(n));
        want.forEach(n => { const k = String(n).replace(/^\+\d+\s*/, '').trim(); if (!I[k] && CAT[k]) { I[k] = ICON_BASE + CAT[k]; add++; } }); if (add) GM_setValue('icons', I); };
      _st(syncIcons, 4000); _si(() => { if (!document.hidden) syncIcons(); }, 120000);
      const mkt = mktNet;
      const ghOf = i => { const sm = (statsGet(i) || {}).samples || [], t1 = Date.now() - 3600e3, h = sm.filter(e => e[0] >= t1); if (h.length < 5) return null; const hr = (h[h.length - 1][0] - h[0][0]) / 3600e3; if (hr < 0.15) return null; let g = 0; for (let k = 1; k < h.length; k++) { const d = h[k][3] - h[k - 1][3]; if (d > -20000) g += d; } return g / hr; };

      // ── 頁首：Gemini 主視覺 ──
      const bar = box.querySelector('.pc-bar'), row0 = bar.querySelector('.pc-row');
      const hero = document.createElement('div'); hero.className = 'v3-hero';
      hero.innerHTML = `<div class="hd-t"><b>皮皮中控</b><span id="v3Sub"></span></div><div class="hd-b" id="v3HdB"></div>`;
      bar.insertBefore(hero, bar.firstChild);
      ['#pcPhone', '#pcX'].forEach(q => { const b = row0.querySelector(q); if (b) hero.querySelector('#v3HdB').appendChild(b); });
      row0.style.display = 'none';
      const paintHero = () => { let on = 0; for (let i = 1; i <= SLOTS; i++) { const st = GM_getValue('st' + i, null) || {}; if (st.t && Date.now() - st.t < LIVE_OV && /✅/.test(st.state || '')) on++; } const e = hero.querySelector('#v3Sub'), lk = linkState(), t = PAUSE ? (PAUSE === 'hunt' ? '已停止掛機' : '腳本已停止') : lk ? (lk.k === 'pc' ? `連不到電腦 ${lk.m} 分鐘` : lk.s) : on === SLOTS ? '5 隻都在掛機' : `${on}／${SLOTS} 隻在掛機`; if (e.textContent !== t) e.textContent = t; e.className = PAUSE ? 'bad' : lk ? 'wait' : on === SLOTS ? 'ok' : 'bad'; };

      // ── 分頁：總覽／物品／製作／收益／更多 ──
      const tabs = box.querySelector('.pc-tabs'), main = box.querySelector('.pc-main');
      const mkPane = id => { let p = box.querySelector(`[data-pane="${id}"]`); if (!p) { p = document.createElement('div'); p.dataset.pane = id; main.appendChild(p); } return p; };
      const pHome = mkPane('chars');
      ['#pcSum'].forEach(q => { const e = box.querySelector(q); if (e && e.parentElement !== pHome) pHome.insertBefore(e, pHome.firstChild); });
      const pItems = mkPane('wh'), pCraft = mkPane('craft'), pEarn = mkPane('earn'), pMore = mkPane('log'), pAuto = mkPane('auto');
      // ── 6.0 選單：每一頁＝[代號, 短名, 要顯示的區塊, 收益區塊要看的那一段, 圖示, 完整名稱, 這頁在做什麼]；區塊留在原本的位置，只決定哪些要顯示 ──
      const pMap = mkPane('map'), pTrade = mkPane('trade'); mkPane('who');
const TABS = [['chars', '今天', 'i_home'], ['who', '角色', 'i_shield'], ['map', '狩獵', 'i_map'], ['wh', '寶庫', 'i_items'], ['auto', '規則情報', 'i_guide']];
      tabs.innerHTML = TABS.map(([k, t, ic]) => `<button class="pc-tab" data-tab="${k}"><img class="v5i" data-im="${ic}" src="${IM(ic)}" alt="">${t}</button>`).join('');
      /* 每一頁＝[代號, 短名, 要顯示的區塊, 收益區塊要看的那一段, 圖示, 完整名稱, 這頁在做什麼, 上面那排的哪一格]；同一格有好幾頁時，標題下面會多一排小按鈕 */
      const WHO5 = [1, 2, 3, 4, 5].map(i => ['c' + i, shortN3(i), '#v8Who', '', 'i_shield', shortN3(i), '狀態、目標、裝備、收益、設定都在這一頁', shortN3(i)]);
      const SUBN = { chars: [['card', '今天', '#v8Cmd,#pcSum,#pcEvt,#pcDash,#w1Yd,#w1Cmp,#v3Ov,#v9LootS,#v8Todo,#v5Act', '', 'i_home', '今天', '5 隻的狀態、今天打到的、現在可以做的事', '今天'], ['loot', '打到的', '#v9Loot', '', 'i_bag', '打到什麼', '打到幾個、值多少、是哪一隻打到的', '打到的']],
        who: [...WHO5, ['day', '收益', '#w1Sum,#w1Day', '', 'i_earn', '五隻收益比較', '每天、每週、每月賺多少，還有五隻身家', '五隻比'], ['cost', '花費', '#pcEarn', 'cost', 'i_potion', '五隻花費比較', '藥水、箭、傳送花了多少，有沒有亂買', '五隻比'], ['abil', '能力寵物', '#v3Abil,#pcTrend', 'abil', 'i_pet', '五隻能力和寵物', '5 隻的能力值、寵物血量放在一起比', '五隻比']],
        map: [['go', '地圖', '#v8Map', '', 'i_tp', '地圖', '實測收益、防禦、人數一起看，選一張就過去', '地圖'], ['mob', '怪物掉落', '#w1Mob,#v6Mob', '', 'i_mob', '怪物和掉落', '這張圖掉什麼最賺、機率多少', '怪物掉落'], ['team', '隊伍', '#w1Pty,#v8Team', '', 'i_party', '隊伍', '現在誰在同一隊、組隊開關、整隊組合', '隊伍']],
        wh: [['mng', '物品', '#v8Bag', '', 'i_bag', '全部物品', '背包和倉庫都在這裡，點一樣就能決定怎麼處理', '物品'], ['cash', '變現', '#v8Cash', '', 'i_earn', '變現清單', '用不到的東西能換多少天幣', '變現'], ['deal', '買賣時機', '#v14Find,#w1Deal', '', 'i_price', '買賣時機', '現在是高點還是低點、哪些能賺差價、該買給誰', '買賣'], ['mkt', '交易所', '#v3Mkt', '', 'i_trade', '交易所', '現在賣多少、物品能力、有誰在收購', '買賣'], ['shop', 'NPC 商店', '#v3Shop', '', 'i_shop', 'NPC 商店', '哪個村莊的誰在賣、多少錢', '買賣'], ['line', '玩家喊價', '#v3Line', '', 'i_chat', '玩家喊價', '攻略群組裡的買賣價格', '買賣'], ['gear', '升級建議', '#v8Gear', '', 'i_shield', '裝備升級', '哪個部位換什麼最划算', '裝備'], ['ench', '衝裝估價', '#v3Ench', '', 'i_price', '衝裝估價', '衝到 +幾 平均要花多少，現在的賣價合不合理', '裝備'], ['make', '製作', '#pcCraft,#v5hGem,#pcGem', '', 'i_craft', '製作', '配方、材料夠不夠、寶石研究袋', '製作']],
        auto: [['ov', '總開關', '#v5Auto', '', 'i_auto', '自動規則', '腳本會自己做的事，全部在這裡', '規則'], ['sand', '沙漏羽毛', '#v3Sand', '', 'i_sand', '沙漏羽毛', '自動吃沙漏、自動買箱、要存多少錢', '規則'], ['auto', '賣掉存倉', '#w1Sell', '', 'i_wh', '自動賣掉和存倉', '兩份清單、五隻同步了沒、多重就存倉', '規則'], ['set', '掛機設定', '#w1Set', '', 'i_shield', '掛機設定', '設定健檢、低血量回村、自動換杖、怪太多就瞬移', '規則'], ['push', '手機通知', '#w1Push', '', 'i_bell', '手機通知', '死亡、卡住、打到貴的東西就通知手機', '規則'], ['tips', '攻略', '#v5Help,#v3Tips', '', 'i_guide', '遊戲攻略', '官方規則和玩家經驗，可以搜尋和收藏', '情報'], ['news', '公告', '#w1News,#pcOff', '', 'i_chat', '官方公告', '改版說明和活動，最新的在最上面', '情報'], ['pass', '包月福利', '#v3Pass', '', 'i_key', '包月福利', '訂閱後多了什麼、可以多買什麼', '情報'], ['undo', '改過的設定', '#v8Undo', '', 'i_reload', '改過的設定', '你在中控改了什麼，按一下就改回去', '紀錄'], ['ev', '事件', '#w1Ev', '', 'i_log', '事件紀錄', '腳本做了什麼，按類別看', '紀錄'], ['chat', '對話', '#w1Chat', '', 'i_chat', '對話紀錄', '遊戲聊天框，5 隻合在一起看', '紀錄'], ['dead', '死亡', '#w1Dead', '', 'i_death', '死亡和危險', '什麼時候出事、為什麼、怎麼少死一點', '紀錄']] };
      const ALIAS = { 'chars/team': 'map/team', 'chars/pty': 'map/team', 'chars/day': 'who/day', 'chars/cost': 'who/cost', 'chars/abil': 'who/abil', 'earn/day': 'who/day', 'earn/loot': 'chars/loot', 'earn/cost': 'who/cost', 'earn/abil': 'who/abil', 'map/rank': 'map/go', 'wh/store': 'wh/mng', 'wh/loot': 'wh/mng', 'wh/ench': 'wh/ench', 'trade/mkt': 'wh/mkt', 'trade/ench': 'wh/ench', 'trade/shop': 'wh/shop', 'trade/line': 'wh/line', 'trade/gear': 'wh/gear', 'log/mkt': 'wh/mkt', 'log/shop': 'wh/shop', 'log/tips': 'auto/tips', 'log/news': 'auto/news', 'log/pass': 'auto/pass', 'log/dead': 'auto/dead', 'log/chat': 'auto/chat', 'log/ev': 'auto/ev' };
      const subBar = document.createElement('div'); subBar.className = 'sg-bar'; bar.appendChild(subBar); let curT = 'chars', subOf = {}; try { subOf = JSON.parse(localStorage.getItem('pipiSub') || '{}') || {}; } catch (e) {}
      const pgH = document.createElement('div'); pgH.id = 'v6Hd'; main.insertBefore(pgH, main.firstChild); const g2 = document.createElement('div'); g2.className = 'g2'; main.insertBefore(g2, pgH.nextSibling);
      const showSub = (t, k, keep) => { const G = SUBN[t]; if (!G) return; const g = G.find(x => x[0] === k) || G[0]; subOf[t] = g[0]; try { localStorage.setItem('pipiSub', JSON.stringify(subOf)); } catch (e) {}
        const on = [...box.querySelectorAll(g[2])]; box.querySelectorAll('[data-pane]').forEach(p => { let n = 0; [...p.children].forEach(c => { if (c.tagName === 'STYLE') return; const y = on.includes(c); if (y) n++; c.classList.toggle('sg-off', !y); }); p.style.display = n ? '' : 'none'; p.dataset.sub = g[3] || ''; });
        box.dataset.pg = t + '-' + g[0]; const sib = G.filter(x => x[7] === g[7]); pgH.style.display = g[0] === 'card' || g[2] === '#v8Who' ? 'none' : ''; pgH.innerHTML = `<img data-im="${g[4]}" src="${IM(g[4])}" alt=""><div><b>${g[5]}</b><small>${g[6]}</small></div>`; g2.style.display = sib.length > 1 ? '' : 'none'; g2.innerHTML = sib.map(x => `<button class="pb sm ${x === g ? 'pri' : ''}" data-sg="${x[0]}">${x[1]}</button>`).join(''); g2.querySelectorAll('[data-sg]').forEach(b => b.onclick = () => showSub(t, b.dataset.sg)); { const o = g2.querySelector('.pri'); if (o && g2.scrollWidth > g2.clientWidth) g2.scrollLeft = o.offsetLeft - 60; }
        const GR = G.filter((x, n) => G.findIndex(y => y[7] === x[7]) === n); subBar.style.setProperty('--n', GR.length); subBar.innerHTML = GR.map(x => `<button data-sg="${x[0]}" class="${x[7] === g[7] ? 'on' : ''}">${x[7]}</button>`).join(''); subBar.querySelectorAll('[data-sg]').forEach(b => b.onclick = () => showSub(t, b.dataset.sg));
        if (!keep) { box.scrollTop = 0; try { window.scrollTo(0, 0); } catch (e) {} }
        on.forEach(e => { if (e.tagName === 'DETAILS' && e.id !== 'pcOff') e.open = true; if (_fp[e.id]) try { _fp[e.id](); } catch (x) {} }); };
      box.addEventListener('click', e => { const g = e.target.closest && e.target.closest('[data-gol]'); if (g) window.__pipiBag({ have: 'bag', keep: 'all' }[g.dataset.gol] || g.dataset.gol); });
      const goSub = (t, k) => { const a = ALIAS[t + '/' + k]; if (t === 'wh' && k === 'loot') { window.__pipiBag('hit'); return; } if (a) [t, k] = a.split('/'); subOf[t] = k; showTab(t); };
      const showTab = t => { if (!SUBN[t]) t = 'chars'; curT = t; tabs.querySelectorAll('.pc-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); try { localStorage.setItem('pipiTab3', t); } catch (e) {} box.scrollTop = 0; try { window.scrollTo(0, 0); } catch (e) {} showSub(t, subOf[t]); };
      tabs.querySelectorAll('.pc-tab').forEach(b => b.onclick = () => showTab(b.dataset.tab));
      // 搬區塊：製作＋寶石研究 → 製作頁；倉庫設定 → 物品頁；設定、公告、官方消息 → 更多頁
      const mv = (q, p, before) => { const e = box.querySelector(q); if (e) { if (before) p.insertBefore(e, before); else p.appendChild(e); } return e; };
      const crH = document.createElement('div'); crH.className = 'v3-h'; crH.innerHTML = `${IC('craft')}製作・寶石研究`; pCraft.appendChild(crH);
      mv('#pcCraft', pCraft); const gem = mv('#pcGem', pCraft); if (gem) { gem.open = true; gem.dispatchEvent(new Event('toggle')); }
      const itH = document.createElement('div'); itH.className = 'v3-h'; itH.innerHTML = `${IC('items')}物品管理`; pItems.insertBefore(itH, pItems.firstChild);
      const itBox = document.createElement('div'); itBox.id = 'v3Items'; itBox.className = 'pc-sec'; pItems.insertBefore(itBox, itH.nextSibling);
      { const adv = document.createElement('details'); adv.className = 'pc-sec'; adv.id = 'pcAdv'; adv.innerHTML = '<summary style="cursor:pointer;font-weight:700;color:var(--ac)">🛒 各組販售同步狀態・自動存倉門檻</summary>'; pItems.appendChild(adv); ['#pcSet', '#pcSell'].forEach(q => mv(q, adv)); }
      ['#pcWh', '#pcFind'].forEach(q => mv(q, pItems));
      { const f = box.querySelector('#pcFind'); if (f) { const st = document.createElement('style'); st.textContent = '#pcFind #pcSug,#pcFind #pcProt{display:none!important}'; f.appendChild(st); } }
      const moH = document.createElement('div'); moH.className = 'v3-h'; moH.innerHTML = `${IC('more')}更多`; pMore.insertBefore(moH, pMore.firstChild);
      { const set = document.createElement('details'); set.className = 'pc-sec'; set.id = 'pcMoreSet'; set.innerHTML = '<summary style="cursor:pointer;font-weight:700;color:var(--ac)">⚙ 設定（職業統一、批次開關、推播、手機）</summary>'; pMore.insertBefore(set, moH.nextSibling); mv('#pcPush', set); mv('#pcBatch', set); const cd = document.createElement('details'); cd.className = 'pc-more'; cd.innerHTML = '<summary>手動比對同職業的設定差在哪</summary>'; set.appendChild(cd); mv('#pcCopy', cd); }
      ['#pcNews', '#pcOff'].forEach(q => mv(q, pMore));
      // ── 💬 對話紀錄（遊戲聊天框的每一行，5 隻合在一起看）──
      { const cv = document.createElement('div'); cv.id = 'v3Chat'; cv.className = 'pc-sec'; cv.style.marginBottom = '12px'; pMore.insertBefore(cv, moH.nextSibling);
        let cW = 0, cC = '全部', cQ = '', cN = 40, cT = 0, cSig = '';
        const CHS = ['全部', '一般', '隊伍', '血盟', '世界', '密語', '掉落', '戰鬥', '系統'];
        mh(cv).innerHTML = `<div class="v3-seg" data-cw></div><div class="v3-seg" data-cc></div>
          <input data-cq class="pc-in" placeholder="搜尋對話、人名、物品…" style="width:100%;min-height:38px;font-size:16px;margin:4px 0">
          <div data-cinfo style="font-size:12px;color:#b39d7e;margin:2px 0 6px"></div><div data-cl style="font-size:14px;line-height:1.55"></div>
          <button class="pb sm" data-cmore style="width:100%;margin-top:6px">再看更早的</button>`;
        const q = cv.querySelector('[data-cq]'); q.oninput = () => { cQ = q.value.trim(); cN = 40; paintC(true); };
        cv.querySelector('[data-cmore]').onclick = () => { cN += 60; paintC(true); };
        const chOf = r => { const c = r[1] || ''; if (/密/.test(c) || /^\[?密語/.test(r[2])) return '密語'; return CHS.includes(c) ? c : (c || '系統'); };
        const colC = { 一般: '#f0e4cf', 隊伍: '#9be65c', 血盟: '#b98cff', 世界: '#3ff0dc', 密語: '#ff7ad9', 掉落: '#f2b04a', 戰鬥: '#cdbda4', 系統: '#ff9f43' };
        const paintC = force => { if (!cv.isConnected || (!force && cv.offsetParent === null) || (!force && Date.now() - cT < 4000)) return; cT = Date.now();
          let all = []; for (let i = 1; i <= SLOTS; i++) { if (cW && cW !== i) continue; (GM_getValue('chat' + i, []) || []).forEach(r => all.push([r[0], chOf(r), r[2], i])); }
          // 同一句世界／一般話 5 隻都會看到：只留一筆，標出誰看到
          const seen = new Map(), L = []; all.sort((a, b) => a[0] - b[0]);
          for (const r of all) { const k = r[1] + '|' + r[2]; const o = seen.get(k); if (o && r[0] - o[0] < 8000 && (/一般|世界|隊伍|血盟|系統/.test(r[1]) || (r[1] === '掉落' && /^隊員/.test(r[2]) && !o[4].includes(r[3])))) { if (!o[4].includes(r[3])) o[4].push(r[3]); continue; } const x = [r[0], r[1], r[2], r[3], [r[3]]]; seen.set(k, x); L.push(x); }
          const cnt = {}; L.forEach(r => cnt[r[1]] = (cnt[r[1]] || 0) + 1);
          const F = L.filter(r => (cC === '全部' || r[1] === cC) && (!cQ || r[2].includes(cQ))).reverse();
          const sig = [cW, cC, cQ, cN, F.length, F[0] && F[0][0]].join('|'); if (!force && sig === cSig) return; cSig = sig;
          cv.querySelector('[data-cw]').innerHTML = [0, ...Array.from({ length: SLOTS }, (_, k) => k + 1)].map(i => `<button class="pb sm ${i === cW ? 'pri' : ''}" data-cwi="${i}">${i ? esc(shortN3(i)) : '5 隻'}</button>`).join('');
          cv.querySelector('[data-cc]').innerHTML = CHS.filter(c => c === '全部' || cnt[c]).map(c => `<button class="pb sm ${c === cC ? 'pri' : ''}" data-cci="${c}">${c}${c === '全部' ? '' : ' ' + cnt[c]}</button>`).join('');
          cv.querySelectorAll('[data-cwi]').forEach(b => b.onclick = () => { cW = +b.dataset.cwi; cN = 40; paintC(true); });
          cv.querySelectorAll('[data-cci]').forEach(b => b.onclick = () => { cC = b.dataset.cci; cN = 40; paintC(true); });
          const tm = t => { const d = new Date(t), td = new Date(); const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0'); return d.toDateString() === td.toDateString() ? hm : (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm; };
          const hl = t => { const e = esc(t); return cQ ? e.split(esc(cQ)).join(`<mark style="background:#f2b04a;color:#000">${esc(cQ)}</mark>`) : e; };
          cv.querySelector('[data-cinfo]').textContent = `共 ${F.length} 行${cQ ? `（搜尋「${cQ}」）` : ''}，新的在上面；每隻保留最近 600 行，約 20 秒更新一次`;
          cv.querySelector('[data-cl]').innerHTML = F.slice(0, cN).map(r => `<div style="padding:3px 0;border-bottom:1px solid #241318"><span style="color:#b39d7e;font-variant-numeric:tabular-nums">${tm(r[0])}</span> <span style="color:${colC[r[1]] || '#cdbda4'};font-size:11.5px">[${esc(r[1])}]</span> ${cW ? '' : `<span style="color:#b39d7e;font-size:11.5px">${r[4].length >= SLOTS ? '全部' : r[4].map(i => esc(shortN3(i))).join('、')}</span> `}<span style="color:${/密語|世界|隊伍|血盟/.test(r[1]) ? colC[r[1]] : '#f0e4cf'}">${hl(r[2])}</span></div>`).join('') || '<div style="color:#b39d7e;padding:8px 0">還沒有對話紀錄（新版剛開始收，之後聊天框出現的每一行都會留下來）</div>';
          cv.querySelector('[data-cmore]').style.display = F.length > cN ? '' : 'none'; };
        _fp.v3Chat = () => paintC(true); _si(() => { if (!document.hidden) paintC(); }, 4000); _st(() => paintC(true), 1500); }

      { const tp = document.createElement('div'); tp.className = 'pc-sec'; tp.id = 'v3Tp'; pMore.insertBefore(tp, moH.nextSibling); keepHTML(tp);
        const paintTp = () => { if (tp.contains(document.activeElement)) return; const want = Math.max(1, Math.min(30, Math.round(+GM_getValue('tpMob', 6) || 6)));
          tp.innerHTML = `<h3>怪物太多就瞬間移動（5 隻一起）</h3>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span>身邊怪物超過</span><button class="pb sm" data-tpd="-1">－</button><input class="v3-in" data-tpv type="number" min="1" max="30" value="${want}" style="width:64px;text-align:center"><button class="pb sm" data-tpd="1">＋</button><span>隻就瞬間移動</span><button class="pb sm pri" data-tps>套用到 5 隻</button></div>
            <div style="font-size:12.5px;margin-top:6px">${Array.from({ length: SLOTS }, (_, k) => { const o = GM_getValue('tpMobOk' + (k + 1), null); return `${esc(shortN3(k + 1))} ${!o ? '⏳ 還沒對齊' : o.ok && o.v === want ? '✅ ' + o.v + ' 隻' : o.v !== want ? '⏳ 套用中' : '⚠ ' + esc(o.err || ('遊戲裡是 ' + o.got + ' 隻'))}`; }).join('　')}</div>
            <div style="font-size:12.5px;margin-top:8px">🔧 載入器版本：${(() => { const L = GM_getValue('loaderVer', {}) || {}; return Array.from({ length: SLOTS }, (_, k) => `${esc(shortN3(k + 1))} ${L[k + 1] ? (L[k + 1] === '3.2.0' ? '✅ ' : '⚠ ') + esc(L[k + 1]) : '—'}`).join('　'); })()}</div>
            <div style="font-size:11.5px;color:#b39d7e;margin-top:4px">遊戲掛機設定 → 狩獵設定 → 怪物過多自動瞬移。各組約 3 分鐘內自己改好，之後每 6 小時確認一次；格數、血量瞬移等其他設定不動。</div>`;
          const inp = tp.querySelector('[data-tpv]'); tp.querySelectorAll('[data-tpd]').forEach(b => b.onclick = () => { inp.value = Math.max(1, Math.min(30, (+inp.value || 6) + +b.dataset.tpd)); });
          tp.querySelector('[data-tps]').onclick = () => { const v = Math.max(1, Math.min(30, Math.round(+inp.value || 6))); GM_setValue('tpMob', v); for (let i = 1; i <= SLOTS; i++) GM_setValue('tpMobOk' + i, null); toast('⚔ 5 隻改成：怪物超過 ' + v + ' 隻就瞬移（約 3 分鐘內套用）'); inp.blur(); paintTp(); }; };
        paintTp(); _fp.v3Tp = paintTp; _si(() => { if (!document.hidden && tp.offsetParent) paintTp(); }, 5000); }
      { const sd = document.createElement('div'); sd.className = 'pc-sec'; sd.id = 'v3Std'; pMore.insertBefore(sd, box.querySelector('#v3Tp').nextSibling); keepHTML(sd);
        const CL = { 1: '妖精', 2: '法師', 3: '法師', 4: '妖精', 5: '法師' }, clsN = i => { const m = String((GM_getValue('st' + i, null) || {}).lv || '').match(/Lv\.?\s*\d+\s*(\S+)/); return (m && m[1]) || CL[i]; };
        const paintStd = () => { if (sd.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return; const M = GM_getValue('clsStdMeta', {}) || {}, R = GM_getValue('clsStdReq', {}) || {}, G = {};
          for (let i = 1; i <= SLOTS; i++) (G[clsN(i)] = G[clsN(i)] || []).push(i);
          sd.innerHTML = `<h3>同職業用一樣的掛機設定</h3><div style="font-size:12px;color:#b39d7e">選一隻當標準，存下它現在全部的掛機設定；同職業其他隻會自動改成一樣，之後每 6 小時對一次。自動販賣（5 隻共用清單）和自動補給（每隻依用量自動調）不抄。</div>
            ${Object.keys(G).map(c => { const m = M[c], r = R[c], mem = G[c]; return `<div style="margin-top:10px;border-top:1px solid #3a2028;padding-top:8px"><b>${esc(c)}</b>　<span style="color:#cdbda4;font-size:12.5px">${mem.map(i => esc(shortN3(i))).join('、')}</span>
              <div style="font-size:13px;margin:4px 0">${r ? `⏳ 正在讀取 ${esc(shortN3(+r.src))} 的設定存成標準…` : m ? `標準：<b style="color:#9be65c">${esc(shortN3(+m.src))}</b>（${new Date(m.t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} 存的，${m.n} 項）` : '<span style="color:#b39d7e">還沒設定標準</span>'}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><select class="v3-in" data-sdsel="${esc(c)}">${mem.map(i => `<option value="${i}" ${(m ? +m.src : mem[0]) === i ? 'selected' : ''}>${esc(shortN3(i))}</option>`).join('')}</select><button class="pb sm pri" data-sdgo="${esc(c)}">用牠現在的設定當標準</button></div>
              ${m ? `<div style="font-size:12.5px;margin-top:6px">${mem.filter(i => i !== +m.src).map(i => { const o = GM_getValue('stdOk' + i, null); return `${esc(shortN3(i))} ${!o || o.v !== m.t ? '⏳ 等待比對' : o.ok ? '✅ 跟標準一樣' : o.left ? '⚠ 還有 ' + o.left + ' 項改不動（可能沒學那個技能）' : '🔧 改了 ' + o.n + ' 項，確認中'}`; }).join('　') || '這個職業只有標準這一隻'}</div>` : ''}</div>`; }).join('')}`;
          sd.querySelectorAll('[data-sdgo]').forEach(b => b.onclick = () => { const c = b.dataset.sdgo, src = +sd.querySelector(`[data-sdsel="${c}"]`).value; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `再按一次：${shortN3(src)} 當 ${c} 標準`; return; } const R2 = GM_getValue('clsStdReq', {}) || {}; R2[c] = { src, t: Date.now() }; GM_setValue('clsStdReq', R2); toast(`📌 ${shortN3(src)} 會讀一次自己的設定存成 ${c} 標準（約 1 分鐘）`); paintStd(); }); };
        paintStd(); _fp.v3Std = paintStd; _si(() => { if (!document.hidden && sd.offsetParent && !sd.querySelector('[data-sure]')) paintStd(); }, 5000); }
      // ── 💡 遊戲 Tips（整理自 LINE 攻略群 11/30–12/22；官方＝皮皮本人公告）──
      const PTIPS = [
        // [分類, 標題, 內容, 來源, 日期, 條件{cls,lv:[a,b],z:regex}]
        ['官方規則', '離線掛機不會被王打死', '會被打死的是剛上線又重新掛機、還沒轉成離線的那一段。手機切到背景 1 分鐘就轉離線（投票維持）。', '官方', '12/03', {}],
        ['官方規則', '離線成績本來就比線上差', '離線掛機成果沒辦法和線上完全一樣，這是設計，不是 BUG。月卡離線最長 16 小時、無課 3 小時。', '官方', '12/18', {}],
        ['官方規則', '衝裝成功率低於 10% 可領酋長變身卷', '衝裝率掉到 10% 以下可找官方領 10 張酋長變身卷軸；回到 10% 以上再掉下來可以再領。', '官方', '12/05', {}],
        ['官方規則', '合法多開 vs 會被封', '不同門號、不同裝置的真實 IP 多開不封；用虛擬 IP 多開會被封。', '官方', '12/17', {}],
        ['官方規則', '交易規矩', '不要喊假低價又不賣（破壞市場）；造謠一律封鎖。官方只賣月卡，不賣裝備。', '官方', '11/30', {}],
        ['官方規則', '紅人只能漂白', '紅人只能靠漂白洗掉；紅人離線掛機不加正義值、經驗減半。', '官方', '12/08', {}],
        ['官方規則', '米索莉箭不能自動買', '刻意設計成不能自動購買，不會改，要自己補。', '官方', '12/02', { cls: ['妖精'] }],
        ['傳送・地圖', '地監書已回收', '改用「說話的卷軸」付費傳送：低等區 1–2 百、高等區 1–2 千天幣；有王的樓層要用走的。', '官方', '12/04', {}],
        ['傳送・地圖', '樓梯 2 格內點水晶就傳送', '站在樓梯出入口 2 格內點水晶就能傳送，不用硬走到樓梯上。', '官方', '12/08', {}],
        ['傳送・地圖', '遺忘之島', '直飛 15 萬天幣；免費傳送要等 6 分鐘。', '官方', '12/04', { lv: [45, 99] }],
        ['傳送・地圖', 'BOSS 傳送費 15 萬', '投票結果維持 15 萬。', '官方', '12/08', {}],
        ['傳送・地圖', '冰之女王出現時間', '每天 00:00、08:00、16:00 在水晶洞穴 3 樓。', '官方', '12/19', {}],
        ['傳送・地圖', '城鎮周邊不再出怪', '村莊與城門口不再出怪，部分野外怪改回原版。', '官方', '11/30', {}],
        ['傳送・地圖', '夢島風精靈王很危險', '龍捲風很痛（一般 150–200、強化 250–300、必殺 400+），防 73、三重魂體的 55 妖精都怕；魔防 80–110、900 血的騎士也死過。', '玩家', '12 月', { z: /夢/ }],
        ['技能・設定', '治癒術可設 MP 門檻', '治癒魔法可設「MP 高於多少才施放」，避免把魔力用光打不出攻擊。', '官方', '11/30', {}],
        ['技能・設定', '體力回復術可補隊友', '手動施放可補同畫面的隊員、召喚物和寵物。', '官方', '12/19', {}],
        ['技能・設定', '帶寵物用中治補寵物', '帶寵物時用中治幫寵物補血，不要讓寵物喝水（省水錢）。', '玩家', '12 月', { cls: ['妖精'] }],
        ['技能・設定', '召喚物會被打了', '12/18 起召喚物不再無敵，會被打、會扣血，可用魔法或藥水補；12/19 魔狼、地獄束縛犬、巨大牛人血量提高。', '官方', '12/18', { cls: ['法師'] }],
        ['妖精', '關鍵是魂體＋三重矢', '沒有魂體轉換＋三重矢練功很慢；只有魂體建議學火，有魂體＋三重：敏妖學風、智妖學水。', '玩家', '12 月', { cls: ['妖精'] }],
        ['妖精', '弓的傷害排名', '織天使弓 > 赤焰弓 > 沙哈之弓 > 尤米弓。赤焰弓 CP 最高；沙哈普攻最好但要帶箭（不帶約少 8–10 點），官方也說沙哈不帶箭只是備用。', '玩家', '12/18', { cls: ['妖精'] }],
        ['妖精', '配點', '敏妖先點到 25 再點智；智妖拿弓適合放魔法。魅力基本 9＋隱藏 12＝21 可帶 3 隻寵物，帶 5 隻要魅 18。', '玩家', '12 月', { cls: ['妖精'] }],
        ['妖精', '15–30 級練功點', '古魯丁地監 1–2 樓、眠龍洞穴 1–2 樓；眠龍 1 樓有妖精裝備材料，可回妖精森林做裝。', '玩家', '12 月', { cls: ['妖精'], lv: [15, 30] }],
        ['妖精', '28–40 級練功點', '龍之谷地監 2 樓，32 學通暢後再往上；裝備穩了去火龍窟（帶貓或狗）、龍之谷 4–6 樓。', '玩家', '12 月', { cls: ['妖精'], lv: [28, 40] }],
        ['妖精', '40 級以上', '象牙塔 7–8 樓、遺忘之島、奧塔；48 級以後象牙塔才比較有感。50 級試煉可做賽菲亞靴 +5。', '玩家', '12 月', { cls: ['妖精'], lv: [40, 99] }],
        ['法師', '天使魔杖＝衝等關鍵', '有天使魔杖後去象牙塔 7–8 樓「爆爆樂」：40–43 級 Miss 多，43–44 級起穩刷到 60。', '玩家', '12/16', { cls: ['法師'], lv: [38, 99] }],
        ['法師', '天使法師配置', '起手精神 18、智力 18；50 級後升級全點智力。智力裝順序：老舊的智力項鍊／智力項鍊 > 智力戒指 ×2 > 馬庫爾之帽；解 100 個圖鑑成就選智力 +1。', '玩家', '12/16', { cls: ['法師'] }],
        ['法師', '20–40 級練功', '20 多級拿鎖破或長劍、變骷髏去龍之谷地監 1–2 樓；24 級可衝龍 2。有瑪那後龍之谷 2–6 樓、歐瑞都能待，防 45 可去龍洞。', '玩家', '12 月', { cls: ['法師'], lv: [20, 40] }],
        ['法師', '龍 2 打法', '龍 2 不要爆，用敲的：魔力 90% 以上丟火箭、以下用魔奪。', '玩家', '12 月', { cls: ['法師'], z: /龍之谷/ }],
        ['法師', '召喚與魅力', '召喚 2 隻點體力、召喚 3 隻魅力點到 12；法師初治就能補很多，寵物也用初治。', '玩家', '12 月', { cls: ['法師'] }],
        ['法師', '打王很難吸寶', '打王時召喚物的傷害不算吸寶，法師很難吸到寶。', '玩家', '12 月', { cls: ['法師'] }],
        ['騎士', '騎士重點', '防 32 帶 +0 銀長劍就能掛龍 2；體騎先打不死系，+6 精靈匕首約 40 萬就能去象牙塔；52 級變死騎才明顯加速。', '玩家', '12 月', { cls: ['騎士'] }],
        ['騎士', '防禦門檻', '防 60 被打約 140、防 63 被打約 50–60（玩家實測）；象牙塔 6 樓與火窟是 56 防常去的地方。', '玩家', '12 月', { cls: ['騎士'] }],
        ['王族', '血盟', '有包月或 38 級，王族要把盟員階級調到「一般」對方才能用血盟功能；45 級以上王族盟主才能攻城宣戰。', '玩家', '12 月', { cls: ['王族', '君主'] }],
        ['王族', '基本裝', '抗魔頭盔、精靈鏈甲、內衣、保護者斗篷、鋼鐵手套、鋼鐵長靴、反擊盾牌。王族力量上限 20。', '玩家', '12 月', { cls: ['王族', '君主'] }],
        ['官方規則', '強化前要先開啟強化功能', '用強化卷軸之前，先點背包上方的「開啟強化功能」，5 分鐘內可以強化，時間到自動關閉。', '官方', '12/29', {}],
        ['傳送・地圖', '沉默洞穴是村莊', '12/28 開放，在傳送清單的「村莊區」，是安全區、不能打怪；皮皮在群組說可以進去買黑妖的基本水晶。', '官方', '12/28', {}],
        ['技能・設定', '黑妖怎麼學一般魔法', '找說話之島的吉倫：12 級學 1 級魔法、24 級學 2 級魔法。', '官方', '12/29', { cls: ['黑暗妖精'] }],
        ['製作', '古代龍鱗盔甲', '奇岩村的庫普可以做古代地、水、風、火龍鱗盔甲，材料在遊戲裡找他看。', '官方', '12/28', {}],
        ['即將推出', '投票中', '召喚控制戒指是否放身上就生效（12/16）；變身是否有能力、每週買或永久、收集功能（12/17）。', '官方', '12/17', {}],
        ['市場', '價格參考（玩家喊價）', '三重矢 2,500–3,250；沙哈之弓 200–400T；天使魔杖 300T→1,500T 收不到；魔法書（召喚術）40→80 萬；回憶蠟燭商店 15 萬；老舊的力量項鍊 400 萬。T＝台幣，其他是天幣，只當參考。', '玩家', '12/20', {}],
      ];
      const tipLv = i => +(String((GM_getValue('st' + i, null) || {}).lv || '').match(/Lv\.?\s*(\d+)/) || [])[1] || 0;
      const tipCls = i => (String((GM_getValue('st' + i, null) || {}).lv || '').match(/Lv\.?\s*\d+\s*(\S+)/) || [])[1] || ['妖精', '法師', '法師', '妖精', '法師'][i - 1];
      const tipHit = (T, i) => { const c = T[5] || {}; if (!c.cls && !c.lv && !c.z) return false; const lv = tipLv(i), cl = tipCls(i), z = String((GM_getValue('st' + i, null) || {}).zone || ''); return (!c.cls || c.cls.includes(cl)) && (!c.lv || (lv >= c.lv[0] && lv <= c.lv[1])) && (!c.z || c.z.test(z)); };
      const tipsFor = i => PTIPS.filter(T => tipHit(T, i)).sort((a, b) => ((b[5].z ? 4 : 0) + (b[5].lv ? 2 : 0)) - ((a[5].z ? 4 : 0) + (a[5].lv ? 2 : 0)));
      { const tw = document.createElement('div'); tw.className = 'pc-sec'; tw.id = 'v3Tips'; tw.style.marginBottom = '12px'; pMore.insertBefore(tw, moH.nextSibling); keepHTML(tw);
        let tC = '全部', tQ = '', tS = 'cat', tOpen = -1, tW = 0, tPin = -1; try { tC = localStorage.getItem('pipiTipC') || '全部'; tS = localStorage.getItem('pipiTipS') || 'cat'; } catch (e) {}
        const dKey = d => { const m = String(d).match(/(\d+)\/(\d+)/); return m ? +m[1] * 100 + +m[2] : 1200; };
        let tAdd = false;
        const paintTips = () => { if (!paintTips._f && tw.contains(document.activeElement) && /TEXTAREA/.test(document.activeElement.tagName)) return; if (tw.querySelector('[data-ntt]') && (tw.querySelector('[data-ntt]').value || tw.querySelector('[data-ntb]').value) && tAdd && !paintTips._f) return; paintTips._f = 0;
          const foc = tw.contains(document.activeElement) && document.activeElement.hasAttribute('data-tq'); const fav = GM_getValue('tipFav', []) || [], mine = GM_getValue('myTips', []) || [];
          const ALL = PTIPS.concat(mine.map(m => ['我的筆記', m.title, m.body, '我', m.d || '', {}, m.t])); let L = ALL.map((T, n) => ({ T, n }));
          const CATS = ['全部', '⭐ 收藏', '我的角色', '我的筆記', ...[...new Set(PTIPS.map(T => T[0]))]];
          if (tC === '⭐ 收藏') L = L.filter(o => fav.includes(o.T[1])); else if (tC === '我的筆記') L = L.filter(o => o.T[6]); else
           if (tC === '我的角色') L = L.filter(o => Array.from({ length: SLOTS }, (_, k) => k + 1).some(i => tipHit(o.T, i))); else if (tC !== '全部') L = L.filter(o => o.T[0] === tC);
          if (tW) L = L.filter(o => tipHit(o.T, tW));
          if (tQ) L = L.filter(o => (o.T[0] + o.T[1] + o.T[2]).includes(tQ));
          if (tS === 'new') L.sort((a, b) => dKey(b.T[4]) - dKey(a.T[4])); else if (tS === 'off') L.sort((a, b) => (a.T[3] === '官方' ? 0 : 1) - (b.T[3] === '官方' ? 0 : 1));
          L.sort((a, b) => (fav.includes(b.T[1]) ? 1 : 0) - (fav.includes(a.T[1]) ? 1 : 0));
          const hl = s => { const e = esc(s); return tQ ? e.split(esc(tQ)).join(`<mark style="background:#f2b04a;color:#000">${esc(tQ)}</mark>`) : e; };
          const who = T => Array.from({ length: SLOTS }, (_, k) => k + 1).filter(i => tipHit(T, i)).map(i => esc(shortN3(i))).join('、');
          mh(tw).innerHTML = `
                        
            ${tAdd ? `<div style="border:1px solid #3a2028;padding:8px;margin-bottom:8px"><input class="v3-in" data-ntt placeholder="標題，例如：龍 4 要帶銀箭" style="width:100%;box-sizing:border-box;margin-bottom:6px"><textarea class="v3-in" data-ntb placeholder="內容" style="width:100%;box-sizing:border-box;min-height:80px;margin-bottom:6px;font-family:inherit"></textarea><button class="pb pri" data-nts style="width:100%;min-height:44px">儲存筆記</button></div>` : ''}
            <div class="fl"><input class="v3-in" data-tq placeholder="找技巧，例如 沙哈、夢島" value="${esc(tQ)}"><button class="pb ${tAdd ? 'pri' : ''}" data-tadd>${tAdd ? '收起' : '寫筆記'}</button></div>
            <div class="v3-seg">${CATS.map(c => `<button class="pb sm ${c === tC ? 'pri' : ''}" data-tc="${esc(c)}">${esc(c.replace('⭐ ', ''))}</button>`).join('')}</div>
            <div class="fl"><select class="v3-in" data-ts>${[['cat', '依分類排'], ['new', '新的在前'], ['off', '官方在前']].map(([k, t]) => `<option value="${k}" ${tS === k ? 'selected' : ''}>${t}</option>`).join('')}</select><select class="v3-in" data-tw><option value="0">全部角色適用</option>${Array.from({ length: SLOTS }, (_, k) => `<option value="${k + 1}" ${tW === k + 1 ? 'selected' : ''}>適合${esc(shortN3(k + 1))}</option>`).join('')}</select></div>
            <div>${(() => { if (tPin >= 0) L.sort((a, b) => (b.n === tPin) - (a.n === tPin)); return L; })().slice(0, lim('v3Tips', [tC, tQ, tS, tW].join('|'))).map(({ T, n }) => { const w = who(T), op = tOpen === n; return `<div class="lr${op ? ' op' : ''}" data-to="${n}"><div class="lr-h"><div class="m"><b>${fav.includes(T[1]) ? '★ ' : ''}${hl(T[1])}</b><small>${T[3] === '官方' ? '<span style="color:#f2b04a">官方公告</span>' : T[6] ? '我的筆記' : '玩家經驗'}・${esc(T[0])}・${esc(T[4])}</small></div><div class="ar">${op ? '−' : '＋'}</div></div>
              ${op ? `<div class="lr-d"><p>${hl(T[2])}</p>${w ? `<p style="color:#9be65c">適合：${w}</p>` : ''}<div class="two"><button class="pb" data-tfav="${esc(T[1])}">${fav.includes(T[1]) ? '取消收藏' : '收藏'}</button>${T[6] ? `<button class="pb dan" data-tdel="${T[6]}">刪除筆記</button>` : ''}</div></div>` : ''}</div>`; }).join('') || '<div class="none">沒有符合的技巧</div>'}</div>${moreB('v3Tips', L.length)}<div class="hint">共 ${ALL.length} 則，整理自 LINE 攻略群，每天更新。玩家經驗的數字只當參考。</div>`;
          tw.querySelectorAll('[data-tc]').forEach(b => b.onclick = () => { tC = b.dataset.tc; tOpen = -1; tPin = -1; try { localStorage.setItem('pipiTipC', tC); } catch (e) {} paintTips._f = 1; paintTips(); });
          tw.querySelectorAll('[data-to]').forEach(d => d.onclick = e => { if (e.target.closest('button')) return; const n = +d.dataset.to; tOpen = tOpen === n ? -1 : n; paintTips._f = 1; paintTips(); });
          tw.querySelectorAll('[data-tfav]').forEach(b => b.onclick = () => { const k = b.dataset.tfav; let F = GM_getValue('tipFav', []) || []; F = F.includes(k) ? F.filter(x => x !== k) : F.concat(k); GM_setValue('tipFav', F); toast(F.includes(k) ? '⭐ 已收藏' : '已取消收藏'); paintTips._f = 1; paintTips(); });
          tw.querySelectorAll('[data-tdel]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '再按一次確定刪除'; return; } GM_setValue('myTips', (GM_getValue('myTips', []) || []).filter(m => String(m.t) !== b.dataset.tdel)); tOpen = -1; toast('🗑 已刪除筆記'); paintTips._f = 1; paintTips(); });
          tw.querySelector('[data-tadd]').onclick = () => { tAdd = !tAdd; paintTips._f = 1; paintTips(); };
          { const sv = tw.querySelector('[data-nts]'); if (sv) sv.onclick = () => { const ti = tw.querySelector('[data-ntt]').value.trim(), bo = tw.querySelector('[data-ntb]').value.trim(); if (!ti) { toast('先寫標題'); return; } const d = new Date(); const M = GM_getValue('myTips', []) || []; M.push({ t: Date.now(), title: ti.slice(0, 60), body: bo.slice(0, 1000), d: (d.getMonth() + 1) + '/' + d.getDate() }); GM_setValue('myTips', M.slice(-100)); tAdd = false; tC = '我的筆記'; toast('📝 已存到「我的筆記」'); paintTips._f = 1; paintTips(); }; }
          const q = tw.querySelector('[data-tq]'); q.oninput = () => { tQ = q.value.trim(); paintTips(); const q2 = tw.querySelector('[data-tq]'); q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); };
          tw.querySelector('[data-ts]').onchange = e => { tS = e.target.value; try { localStorage.setItem('pipiTipS', tS); } catch (er) {} paintTips(); };
          tw.querySelector('[data-tw]').onchange = e => { tW = +e.target.value; paintTips(); };
          if (foc) { const q2 = tw.querySelector('[data-tq]'); q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); } };
        // ── LINE 群組情報：每天排程整理攻略群、交易群後更新 GitHub 的 line-digest.json，這裡讀進來（新 tips 併進上面的 Tips；交易群喊價另成一區）──
        { const DIG = 'https://raw.githubusercontent.com/xsos32-design/pipi-script/main/line-digest.json';
          const lw = document.createElement('div'); lw.className = 'pc-sec'; lw.id = 'v3Line'; lw.style.marginBottom = '12px'; pMore.insertBefore(lw, tw.nextSibling); keepHTML(lw);
          let lC = '全部', lQ = '', lS = 'cat', lF = '', lOpen = -1, LD = null; try { lC = localStorage.getItem('pipiLineC') || '全部'; lS = localStorage.getItem('pipiLineS') || 'cat'; } catch (e) {}
          // ── 玩家喊價的漲跌：把喊價文字變成數字，跟上一次整理的同一樣東西比 ──
          const lnN = s => String(s).replace(/[（(][^）)]*[）)]/g, '').replace(/[\s之]/g, ''), lnP = s => { const O = {}; String(s || '').replace(/[（(][^）)]*[）)]/g, m => /[TＴ萬元]/.test(m) ? '' : '').split(/[；;]/).forEach(g => { g = g.replace(/^.*→/, m => (m.match(/(\d+)\s*(張|個|隻|片|瓶|顆|件)/) || [''])[0] + ' '); if (/換|貼|\d\s*萬罐/.test(g)) return; const qm = g.match(/(\d+)\s*(張|個|隻|片|瓶|顆|件|根)/), q = qm ? +qm[1] : 1, R = /(\d[\d,.]*)\s*(T|元|萬)?\s*(?:[～~\-]\s*(\d[\d,.]*)\s*)?(T|元|萬)/g; let m; while (m = R.exec(g)) { const u = m[4] === '萬' ? 'W' : 'T', a = +m[1].replace(/,/g, ''), b = m[3] ? +m[3].replace(/,/g, '') : a; if (!(a > 0) || (O[u] && O[u].q !== q)) continue; if (O[u]) { O[u].l = Math.min(O[u].l, a); O[u].h = Math.max(O[u].h, b); } else O[u] = { l: Math.min(a, b), h: Math.max(a, b), q }; } }); return O; };
          const lnI = it => { const a = lnP(it[1]), b = lnP(it[2]); return { sT: a.T, sW: a.W, bT: b.T, bW: b.W }; }, LNK = [['sT', '賣價'], ['sW', '賣價'], ['bT', '收購價'], ['bW', '收購價']], lnF = (o, k) => (o.l === o.h ? fmt(o.l) : fmt(o.l) + '～' + fmt(o.h)) + (k.endsWith('T') ? ' 元' : ' 萬天幣');
          // 賣價比最便宜的、收購價比最高的；天幣匯率比中間值
          const lnC = (now, old, mid) => { for (const [k, t] of LNK) if (now[k] && old[k] && now[k].q === old[k].q) { const v = o => mid ? (o.l + o.h) / 2 : k[0] === 's' ? o.l : o.h, x = v(now[k]), y = v(old[k]); if (x > y * 5 || y > x * 5) continue; return { d: (x - y) / y, k, t, o: old[k], y }; } return null; };
          // 同一樣東西的舊價：先看之前幾次整理的檔案，沒有才看說明裡寫的「上次…」；說明有寫持平、漲、跌的以說明為準
          const lnT = it => { const now = lnI(it), nm = lnN(it[0]), inv = /^天幣/.test(it[0]), nt = String(it[3] || ''); let r = null, H = []; (LH || []).forEach(h => { const o = h.p[nm]; if (!o) return; const k = LNK.map(x => x[0]).find(k => now[k] && o[k] && now[k].q === o[k].q); if (k) H.push([h.d, (k[0] === 's' ? '賣 ' : '收 ') + (o[k].q > 1 ? o[k].q + ' 個 ' : '') + lnF(o[k], k)]); if (!r) r = lnC(now, o, inv); });
            if (!r) { const m = nt.match(/上次([^；。]*)/); if (m) { const s = m[1].replace(/^(多數|一隻)/, ''), p = lnP(s); r = lnC(now, /^(收|單顆收)/.test(s) ? { bT: p.T, bW: p.W } : { sT: p.T, sW: p.W }, inv); } } if (r && inv) r = { ...r, d: 1 / (1 + r.d) - 1 };
            let s = !r ? 'x' : Math.abs(r.d) < .05 ? 'e' : r.d > 0 ? 'u' : 'd', pc = 1; const nw = /持平|差不多/.test(nt) ? 'e' : /漲/.test(nt) ? 'u' : /降|跌/.test(nt) ? 'd' : ''; if (nw && nw !== s && (r || nw === 'e')) { s = nw; pc = 0; } return { r, H, s, pc: pc && r ? r.d : 0, has: LNK.some(x => now[x[0]]) }; };
          // 之前幾次整理的檔案：從網站的更新紀錄抓，抓過就存在這台裝置
          let LH = null, lhU = ''; const getLH = async D => { const rg = D && D.trade && D.trade.range; if (!rg || lhU === rg) return; lhU = rg; let C = {}; try { C = JSON.parse(localStorage.getItem('pipiLineH') || '{}') || {}; } catch (e) {} const put = K => { const seen = new Set([rg]); LH = K.map(h => C[h]).filter(x => x && !seen.has(x.r) && seen.add(x.r)).slice(0, 7); paintLine(); }; if (C._k) put(C._k);
            try { const K = (await fetch('https://api.github.com/repos/xsos32-design/pipi-script/commits?path=line-digest.json&per_page=14').then(r => r.ok ? r.json() : [])).map(x => x.sha); if (!K.length) return; const N = { _k: K }, seen = new Set([rg]); for (const h of K) { if (seen.size > 7) break; if (!C[h]) { const o = await fetch(`https://raw.githubusercontent.com/xsos32-design/pipi-script/${h}/line-digest.json`).then(r => r.ok ? r.json() : null).catch(() => null); if (!o || !o.trade) continue; const p = {}; (o.trade.groups || []).forEach(g => (g.items || []).forEach(it => { const n = lnN(it[0]), v = lnI(it); if (!p[n] && Object.values(v).some(Boolean)) p[n] = v; })); C[h] = { d: String(o.updated || ''), r: o.trade.range, p }; } N[h] = C[h]; seen.add(C[h].r); } C = N; try { localStorage.setItem('pipiLineH', JSON.stringify(N)); } catch (e) {} put(K); } catch (e) {} };
          const tr9 = (s, d, pre) => s === 'x' ? '' : `<span class="tr9 ${s}">${s === 'e' ? '＝' : s === 'u' ? '▲' : '▼'} ${pre || ''}${s === 'e' ? '持平' : s === 'u' ? '漲' : '跌'}${s !== 'e' && d ? ' ' + Math.max(1, Math.round(Math.abs(d) * 100)) + '%' : ''}</span>`;
          const paintLine = () => { const D = LD; if (!D || !D.trade) { mh(lw).innerHTML = '<div style="font-weight:700;color:#f2b04a">💬 LINE 交易群行情</div><div style="color:#b39d7e;font-size:12px;margin-top:4px">讀取中…（每天早上排程整理後更新）</div>'; return; }
            const foc = lw.contains(document.activeElement) && document.activeElement.hasAttribute('data-lq');
            const G = D.trade.groups || []; const CATS = ['全部', ...G.map(g => g.name)];
            let L = []; G.forEach(g => (g.items || []).forEach(it => L.push({ g: g.name, it })));
            if (lC !== '全部') L = L.filter(o => o.g === lC);
            if (lQ) L = L.filter(o => (o.g + o.it.join(' ')).includes(lQ));
            L = L.map(o => ({ ...o, tr: lnT(o.it), own: window.__pipiLnOwn ? window.__pipiLnOwn(o) : null })); window.__pipiLnF = () => { lC = '全部'; lQ = ''; lF = 'o'; lOpen = -1; paintLine(); }; const lN = { '': L.length, o: L.filter(o => o.own).length }; L.forEach(o => { lN[o.tr.s] = (lN[o.tr.s] || 0) + 1; }); if (lF) L = L.filter(o => lF === 'o' ? o.own : o.tr.s === lF); if (lS === 'up' || lS === 'down') L.sort((a, b) => (lS === 'up' ? 1 : -1) * ((b.tr.pc || 0) - (a.tr.pc || 0)));
            if (lS === 'name') L.sort((a, b) => String(a.it[0]).localeCompare(String(b.it[0]), 'zh-Hant'));
            const hl = x => { const e = esc(x || ''); return lQ ? e.split(esc(lQ)).join(`<mark style="background:#f2b04a;color:#000">${esc(lQ)}</mark>`) : e; };
            _fp.v3Line = () => paintLine();
            mh(lw).innerHTML = `${D.trade.rate ? `<details class="pc-more"><summary>天幣換台幣行情${(x => x ? tr9(x.s, x.pc, '天幣') : '')((it => it && lnT(it))(G.flatMap(g => g.items || []).find(it => /^天幣 ?1000/.test(it[0]))))}</summary><div class="lr-d"><p>${esc(D.trade.rate)}</p></div></details>` : ''}
              <div class="v3-seg">${CATS.map(c => `<button class="pb sm ${c === lC ? 'pri' : ''}" data-lc="${esc(c)}">${esc(c)}</button>`).join('')}</div>
              <div class="v3-seg w6" style="--c:5">${[['', '全部'], ['o', '我有'], ['u', '▲ 漲'], ['d', '▼ 跌'], ['e', '持平']].map(([k, t]) => `<button class="pb sm ${k === lF ? 'pri' : ''}" data-lf="${k}">${t} ${lN[k] || 0}</button>`).join('')}</div><div class="fl"><input class="v3-in" data-lq placeholder="找物品，例如 天使弓" value="${esc(lQ)}"><select class="v3-in" data-ls><option value="cat" ${lS === 'cat' ? 'selected' : ''}>依分類</option><option value="name" ${lS === 'name' ? 'selected' : ''}>依名稱</option><option value="up" ${lS === 'up' ? 'selected' : ''}>漲最多的先</option><option value="down" ${lS === 'down' ? 'selected' : ''}>跌最多的先</option></select></div>
              ${L.slice(0, lim('v3Line', [lC, lQ, lS, lF].join('|'))).map((o, n) => `<div class="lr${lOpen === n ? ' op' : ''}" data-lo="${n}"><div class="lr-h top"><div class="m"><b>${hl(o.it[0])}</b><small>${esc(o.g)}</small></div>${o.tr.s !== 'x' ? `<div class="r">${tr9(o.tr.s, o.tr.pc, /^天幣/.test(o.it[0]) ? '天幣' : '')}${o.tr.r && o.tr.s !== 'e' ? `<small>上次 ${lnF(o.tr.r.o, o.tr.r.k)}</small>` : ''}</div>` : o.tr.has ? '<div class="r"><small>沒有上次可比</small></div>' : ''}</div><div class="px">${o.it[1] ? `<div><i style="color:#ff5f48">賣</i>${window.__pipiLnS ? window.__pipiLnS(o.it[1]) : hl(o.it[1])}</div>` : ''}${o.it[2] ? `<div><i style="color:#9be65c">收</i>${window.__pipiLnS ? window.__pipiLnS(o.it[2]) : hl(o.it[2])}</div>` : ''}${o.own ? `<div class="own12">你有 ${fmt(o.own.q)} 個（${[...o.own.w].map(i => esc(shortN3(i))).join('、')}）・${esc(window.__pipiLnEx(o.own.n))}</div>` : ''}</div>${/^天幣/.test(o.it[0]) || !window.__pipiStrip ? '' : window.__pipiStrip(o.it[0], { ln: 1, noln: 1 })}${lOpen === n ? `<div class="lr-d"><p>${[o.it[1] && '賣：' + o.it[1], o.it[2] && '收：' + o.it[2]].filter(Boolean).map(z => hl(String(z).replace(/(\d)T/g, '$1 元'))).join('<br>')}</p>${o.it[3] ? `<p>${hl(String(o.it[3]).replace(/(\d)T/g, '$1 元'))}</p>` : ''}${o.tr.H.length ? `<dl>${o.tr.H.map(h => `<dt>${esc(h[0])}</dt><dd>${esc(h[1])}</dd>`).join('')}</dl>` : ''}</div>` : ''}</div>`).join('') || '<div class="none">沒有符合的項目</div>'}
              ${moreB('v3Line', L.length)}<div class="hint">「皮皮放置交易群」${esc(D.trade.range || '')} 的喊價，不是成交價。漲跌是跟上一次整理比：賣的比最便宜的價，收的比最高的價，差不到 5% 算持平。點一樣東西可以看說明和之前的價格。「你有」是照名稱對到的；綁定的東西不能交易，賣之前先在遊戲裡確認。更新：${esc(D.updated || '')}</div>`;
            lw.querySelectorAll('[data-lc]').forEach(b => b.onclick = () => { lC = b.dataset.lc; lOpen = -1; try { localStorage.setItem('pipiLineC', lC); } catch (e) {} paintLine(); });
            lw.querySelectorAll('[data-lf]').forEach(b => b.onclick = () => { lF = b.dataset.lf; lOpen = -1; paintLine(); });
            lw.querySelectorAll('[data-lo]').forEach(d => d.onclick = () => { const n = +d.dataset.lo; lOpen = lOpen === n ? -1 : n; paintLine(); });
            const q = lw.querySelector('[data-lq]'); q.oninput = () => { lQ = q.value.trim(); lOpen = -1; paintLine(); const q2 = lw.querySelector('[data-lq]'); q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); };
            lw.querySelector('[data-ls]').onchange = e => { lS = e.target.value; try { localStorage.setItem('pipiLineS', lS); } catch (er) {} paintLine(); };
            if (foc) { const q2 = lw.querySelector('[data-lq]'); q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); } };
          const useDig = D => { if (!D || typeof D !== 'object') return; LD = D; _st(() => getLH(D), 1500); let add = 0; (D.tips || []).forEach(T => { if (Array.isArray(T) && T[1] && !PTIPS.some(x => x[1] === T[1])) { PTIPS.push([String(T[0]), String(T[1]), String(T[2] || ''), String(T[3] || '玩家'), String(T[4] || ''), (T[5] && typeof T[5] === 'object') ? { cls: Array.isArray(T[5].cls) ? T[5].cls : undefined, lv: Array.isArray(T[5].lv) ? T[5].lv : undefined } : {}]); add++; } });
            if (add) { paintTips._f = 1; paintTips(); } paintLine(); };
          try { useDig(GM_getValue('lineDig', null)); } catch (e) {} paintLine();
          const getDig = () => fetch(DIG + '?t=' + Math.floor(Date.now() / 600e3)).then(r => r.ok ? r.json() : null).then(D => { if (D) { try { GM_setValue('lineDig', D); } catch (e) {} useDig(D); } }).catch(() => {});
          getDig(); setInterval(getDig, 3600e3); }
        _fp.v3Tips = () => { paintTips._f = 1; paintTips(); }; paintTips(); window.__pipiTipGo = n => { tC = '全部'; tQ = ''; tW = 0; tOpen = n; tPin = n; goSub('log', 'tips'); paintTips._f = 1; paintTips(); _st(() => { const el = tw.querySelector(`[data-to="${n}"]`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 200); }; }
      let t0 = 'chars'; try { t0 = localStorage.getItem('pipiTab3') || 'chars'; } catch (e) {}

      // ── 總覽：5 隻角色卡（點開＝角色詳細頁） ──
      const ov = document.createElement('div'); ov.id = 'v3Ov'; keepHTML(ov);
      { const dash = box.querySelector('#pcDash'); if (dash && dash.parentElement === pHome) pHome.insertBefore(ov, dash.nextSibling); else pHome.insertBefore(ov, pHome.firstChild); }
      const COLV = ['#3ff0dc', '#ff5f48', '#f2b04a', '#9be65c', '#ff6fb0'];
      const CMDN = c => c.type === 'wh' ? '回村存倉庫' : c.type === 'town' ? '回村停住' : c.type === 'reload' ? '重新整理' : c.map ? '傳送到 ' + c.map : '指令';
      const pendOf = i => { const c = GM_getValue('cmd' + i, null); if (!c || !c.t) return ''; const age = Date.now() - c.t;
        if (!c.done && age < 5 * 60000) return `<div class="v3-pend" style="background:#2a2408;color:#f2b04a"><i></i>${c.got ? '遊戲執行中' : '已送出，等遊戲接收'}：${esc(CMDN(c))}${c.got ? '' : '（' + Math.round(age / 1000) + ' 秒）'}</div>`;
        if (c.done === 'ok' && age < 90000) return `<div class="v3-pend" style="background:#06281c;color:#9be65c">✅ 完成：${esc(CMDN(c))}</div>`;
        if (c.done === 'fail' && age < 10 * 60000) return `<div class="v3-pend" style="background:#2a0812;color:#ff5f48">⚠ 沒成功：${esc(CMDN(c))}（再按一次或看紀錄）</div>`; return ''; };
      let ovOpen = 0;
      let paintOv = () => { if (!ov.isConnected) return; const now = Date.now(), lk = linkState();
        const ORD = Array.from({ length: SLOTS }, (_, k) => { const s0 = GM_getValue('st' + (k + 1), null) || {}; return [k + 1, lk || (s0.t && now - s0.t < LIVE_OV && /✅/.test(s0.state || '')) ? 1 : 0]; }).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(x => x[0]);   // 有問題的排最上面
        mh(ov).innerHTML = ORD.map(i => { const st = GM_getValue('st' + i, null) || {}, on = st.t && now - st.t < LIVE_OV, ok = on && /✅/.test(st.state || ''), home = GM_getValue('home' + i, ''), ac = GM_getValue('ac' + i, null), need = ZONE_AC[st.zone], gh = ghOf(i), lv = String(st.lv || '').match(/Lv\.?\s*(\d+)\s*(\S*)/) || [];
          const stc = !on ? (lk ? '#b39d7e' : '#ff5f48') : ok ? '#9be65c' : '#f2b04a', stt = !on ? (lk ? lk.s : '這隻停住了') : String(st.state || '').replace(/^[✅⚠⏳\s]+/, '');
          const rate = gh, A = GM_getValue('abil' + i, null);
          const acBad = ac != null && need != null && ac > need, hpT = String(st.hp || '').replace(/^HP\s*/, '') || '—', mpT = String(st.mp || '').replace(/^MP\s*/, '') || '—', expT = String(st.exp || '').replace(/^EXP\s*/, '') || '—';
          const eta = (() => { const h = ((statsGet(i) || {}).samples || []).filter(e => e[0] >= now - 3600e3); if (h.length < 5) return ''; const a = h[0], b = h[h.length - 1], hr = (b[0] - a[0]) / 3600e3, g = (b[1] - a[1]) * 100 + b[2] - a[2]; if (hr < .15 || g <= 0) return ''; const L = (100 - b[2]) / (g / hr); return L < 1 ? Math.max(1, Math.round(L * 60)) + ' 分鐘' : L < 48 ? L.toFixed(1) + ' 小時' : Math.round(L / 24) + ' 天'; })();
          const open = ovOpen === i;
          return `<div class="v5c${open ? ' open' : ''}" data-ov="${i}"><div class="v5r">${arch(i)}
            <div class="v5m"><div class="v5n"><b>${esc(shortN3(i))}</b><small>${lv[1] ? lv[1] + ' 級' : ''}${esc(lv[2] || '')}${expT !== '—' ? '・' + esc(expT) : ''}</small></div>
              <div class="v5b"><i><b style="width:${pct(st.hp)}%"></b><em>${esc(hpT)}</em></i><i class="mp"><b style="width:${pct(st.mp)}%"></b><em>${esc(mpT)}</em></i></div>
              <div class="v5s"${ok ? '' : ` style="color:${stc}"`}>${ok ? `<span>${esc(st.zone || '—')}</span>` : ''}${ok && stt === '掛機' ? '' : `<span>${esc(stt)}</span>`}${ok && eta ? `<span>約 ${eta}後升級</span>` : ''}${home && st.zone && home !== st.zone ? `<span style="color:#f2b04a">固定地圖是${esc(home)}</span>` : ''}</div></div>
            <div class="v5g"><b style="color:${rate == null ? '#fff' : rate >= 0 ? '#9be65c' : '#ff5f48'}">${rate != null ? sg(rate) : '—'}</b><small>每小時</small><u>操作 ${open ? '▴' : '▾'}</u></div></div>
            <div class="v5k">${[['防禦', ac != null ? ac : '—', ac != null && need != null ? (acBad ? `差 ${ac - need}` : '夠') : '', ac != null && need != null ? (acBad ? 'no' : 'ok') : ''], ['天幣', (g => g >= 1e4 ? (g / 1e4).toFixed(g >= 1e7 ? 0 : 1) + '萬' : g || '—')(+String(st.gold || '').replace(/[^\d]/g, '') || 0), '', 'gd'], ['飽食', st.food || '—', '', parseInt(st.food) < 30 ? 'no' : ''], ['負重', st.weight || '—', '', parseInt(st.weight) >= 50 ? 'no' : ''], ['寵物', st.pets || '—', '', (m => m && +m[1] < +m[2] ? 'no' : '')(String(st.pets || '').match(/(\d+)\s*\/\s*(\d+)/))]].map(([t, v, n, c]) => `<div><small>${t}</small><b class="${c}">${esc(v)}${n ? `<s>${n}</s>` : ''}</b></div>`).join('')}</div>
            ${pendOf(i)}${open ? `<div class="v5x">
              ${st.zone || home ? `<button class="pb wide v5mz" data-qk="mob" data-qi="${i}">看這張地圖的怪物和掉落機率 ›</button>` : ''}
              <div class="v4q">${[['map', '換地圖', 'i_tp'], ['bag', '背包', 'i_bag'], ['scr', '遊戲畫面', 'i_screen'], ['all', '最近動態', 'i_shield']].map(([k2, t, ic]) => `<button class="pb" data-qk="${k2}" data-qi="${i}"><img data-im="${ic}" src="${IM(ic)}" alt="">${t}</button>`).join('')}</div></div>` : ''}</div>`; }).join('') + (() => { const C = []; for (let i = 1; i <= SLOTS; i++) tipsFor(i).forEach(T => { if (!C.some(x => x[0] === T)) C.push([T, i]); }); if (!C.length) return ''; const [T, i] = C[Math.floor(now / 1800e3) % C.length]; return `<div class="c-tip" data-tipgo="${PTIPS.indexOf(T)}"><small>遊戲技巧・適合${esc(shortN3(i))}</small><b>${esc(T[1])}</b><i>›</i></div>`; })();
        ov.querySelectorAll('[data-tipgo]').forEach(b => b.onclick = () => { if (window.__pipiTipGo) window.__pipiTipGo(+b.dataset.tipgo); });
        ov.querySelectorAll('[data-ov]').forEach(d => d.onclick = e => { const tg = e.target.closest('[data-tipgo]'); if (tg) { e.stopPropagation(); if (window.__pipiTipGo) window.__pipiTipGo(+tg.dataset.tipgo); return; } const q = e.target.closest('[data-qk]'); if (q) { e.stopPropagation(); const i = +q.dataset.qi, k = q.dataset.qk; if (k === 'mob') { const z = (GM_getValue('st' + i, null) || {}).zone || GM_getValue('home' + i, ''); if (window.__pipiDb) window.__pipiDb(z); } else if (k === 'map') { shSub = 'map'; openSheet(i); } else if (k === 'all') { shSub = 'st'; openSheet(i); } else { const c = sel[i], b = c && c.querySelector(k === 'bag' ? '[data-bag]' : '[data-rui]'); if (b) b.click(); } return; } ovOpen = ovOpen === +d.dataset.ov ? 0 : +d.dataset.ov; paintOv(); }); };

      // ── 角色詳細頁 ──
      let shI = 0, shSub = 'st';
      const sheet = document.createElement('div'); sheet.id = 'pcSheet'; sheet.style.display = 'none';
      const SUBS = [['st', '狀態', 'i_shield'], ['map', '地圖', 'i_map'], ['bag', '背包', 'i_bag'], ['craft', '製作', 'i_craft'], ['scr', '遊戲畫面', 'i_screen']];
      sheet.innerHTML = `<div class="sh-hd"><span class="v7a"><img data-pt src="" alt=""></span><div style="flex:1;min-width:0"><div data-nm style="font-weight:800;font-size:17px;color:#fff"></div><div data-sb style="font-size:12px;color:#cdbda4"></div></div><button data-x class="pb">✕ 關閉</button></div>
        <div class="sh-tabs" style="--n:${SUBS.length}">${SUBS.map(([k, t, ic]) => `<button data-sub="${k}"><img class="x6" data-im="${ic}" src="${IM(ic)}" alt="">${t}</button>`).join('')}</div>
        <div class="sh-bd"><div class="v3-ops"></div><div class="v3-ml"></div><div data-slot></div></div>`;
      box.appendChild(sheet);
      const shBd = sheet.querySelector('.sh-bd'), shSlot = sheet.querySelector('[data-slot]'), shOps = sheet.querySelector('.v3-ops'), shMl = sheet.querySelector('.v3-ml');
      sheet.querySelector('.sh-hd [data-x]').onclick = () => closeSheet();
      // 把卡片上的「排程・升級換圖」和「最近動態」做記號，讓詳細頁分到對的分頁
      Object.values(sel).forEach(c => { const ds = c.querySelectorAll(':scope > details.pc-more'); if (ds[0]) ds[0].classList.add('pc-sch'); if (ds[1]) ds[1].classList.add('pc-feed'); });
      const setSub = s => { const c = sel[shI]; if (!c) return;
        if (s === 'bag') { const b = c.querySelector('[data-bag]'); if (b) b.click(); return; }
        if (s === 'craft') { const ci = shI; closeSheet(); goSub('wh', 'make'); const w = box.querySelector('#pcCrWho'); if (w) { w.value = String(ci); w.dispatchEvent(new Event('change')); } return; }
        if (s === 'scr') { const b = c.querySelector('[data-rui]'); if (b) b.click(); return; }
        shSub = s; sheet.dataset.sub = s; sheet.querySelectorAll('.sh-tabs button').forEach(b => b.classList.toggle('on', b.dataset.sub === s)); shBd.scrollTop = 0;
        if (s === 'map') { const d = c.querySelector('details.pc-sch'); if (d) d.open = true; paintMapList(true); }
        if (s === 'st') { const d = c.querySelector('details.pc-feed'); if (d) d.open = true; } };
      sheet.querySelectorAll('.sh-tabs button').forEach(b => b.onclick = () => setSub(b.dataset.sub));
      const paintSheetHd = () => { if (!shI) return; const st = GM_getValue('st' + shI, null) || {}; { const p = sheet.querySelector('[data-pt]'), n = faceN(shI), u = IM(n); p.dataset.im = n; if (p.getAttribute('src') !== u) p.src = u; } sheet.querySelector('[data-nm]').textContent = `${shortN3(shI)}（${accN(shI)}）`; sheet.querySelector('[data-sb]').innerHTML = `<span>${esc(st.lv || '')}</span><span>${esc(st.zone || '—')}</span><span>${esc(st.gold || '')} 天幣</span>${pendOf(shI)}`; };
      const opsHTML = () => [['wh', '存倉庫', 'i_wh'], ['town', '回村停住', 'i_town'], ['rl', '重新整理', 'i_reload']].map(([k, t, ic]) => `<button class="pb" data-op="${k}"><img class="x6" data-im="${ic}" src="${IM(ic)}" alt="">${t}</button>`).join('');
      shOps.innerHTML = opsHTML();
      shOps.onclick = e => { const b = e.target.closest('[data-op]'); if (!b) return; const c = sel[shI], k = b.dataset.op; if (k === 'map') return setSub('map'); const q = { wh: '[data-wh]', town: '[data-town]', rl: '[data-rl]', bag: '[data-bag]', rui: '[data-rui]' }[k]; const t = c && c.querySelector(q); if (t) t.click(); };
      const openSheet = i => { closeSheet(true); const c = sel[i]; if (!c) return; shI = i; c._wasMini = c.classList.contains('mini'); c.classList.remove('mini'); shSlot.appendChild(c); sheet.style.display = ''; document.documentElement.style.overflow = 'hidden'; paintSheetHd(); setSub(shSub === 'map' ? 'map' : 'st'); try { paint(); } catch (e) {} };
      const closeSheet = keep => { const c = sel[shI]; if (c && c.parentElement === shSlot) { if (c._wasMini) c.classList.add('mini'); grid.appendChild(c); } if (!keep) { sheet.style.display = 'none'; document.documentElement.style.overflow = ''; } shI = 0; };
      // 戰況總覽的角色列 → 開詳細頁
      { const dash = box.querySelector('#pcDash'); if (dash) dash.addEventListener('click', e => { const tr = e.target.closest('[data-dj]'); if (tr) { e.stopPropagation(); openSheet(+tr.dataset.dj); } }, true); }

      // ── 地圖清單（建議／自選，一頁搞定：傳送＋固定、只固定、排程） ──
      let mlQ = '', mlSort = 'ac', mlT = 0, mlA = '', mlO = '';
      const paintMapList = force => { if (!shI || shSub !== 'map' || (!force && Date.now() - mlT < 4000)) return; if (!force && shMl.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; mlT = Date.now();
        const i = shI, c = sel[i], mode = (() => { try { return localStorage.getItem('pipiMapMode' + i) === 'all' ? 'all' : 'sug'; } catch (e) { return 'sug'; } })(), ac = GM_getValue('ac' + i, null), st = GM_getValue('st' + i, null) || {}, home = GM_getValue('home' + i, '');
        const can = n => !tpWalk(n), has = n => can(n) && (ac == null || ac <= ZONE_AC[n]), nSug = MAPS.filter(has).length;
        let L = MAPS.filter(n => mode === 'all' || has(n)); const AR = []; Object.values(TPM).forEach(r => { if (!AR.includes(r[3]) && L.some(n => tpArea(n) === r[3])) AR.push(r[3]); }); if (L.some(n => !can(n))) AR.push('傳送不到的'); if (mlA && !AR.includes(mlA)) mlA = '';
        if (mlA) L = L.filter(n => tpArea(n) === mlA); if (mlQ) L = MAPS.filter(n => n.includes(mlQ));
        const ppl = n => TPM[n] && TPM[n][6] != null ? TPM[n][6] + (TPM[n][7] || 0) : -1, S = { ac: (a, b) => ZONE_AC[b] - ZONE_AC[a] || ZONE_LV[a] - ZONE_LV[b], acd: (a, b) => ZONE_AC[a] - ZONE_AC[b] || ZONE_LV[b] - ZONE_LV[a], lv: (a, b) => ZONE_LV[a] - ZONE_LV[b], ppl: (a, b) => ppl(b) - ppl(a), few: (a, b) => (ppl(a) < 0) - (ppl(b) < 0) || ppl(a) - ppl(b), name: (a, b) => a.localeCompare(b, 'zh-Hant') }; L.sort((a, b) => can(b) - can(a) || (S[mlSort] || S.ac)(a, b));
        const top = [home, st.zone].filter((n, k, a) => n && a.indexOf(n) === k && ZONE_AC[n] != null), hm = t => new Date(t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const row = n => { const bad = ac != null && ac > ZONE_AC[n], w = !can(n), r = TPM[n], on = mlO === n; return `<div class="v3-mrow v6r${on ? ' on' : ''}"><div class="hd" data-mop="${esc(n)}"><img data-im="${'m_' + MFAM(n)}" src="${IM('m_' + MFAM(n))}" alt=""><div class="mm"><div class="nm">${esc(n)}${n === st.zone ? '<span class="v3-tag" style="color:#9be65c">目前在這</span>' : ''}${n === home ? '<span class="v3-tag" style="color:#f2b04a">固定</span>' : ''}${r && r[5] ? `<span class="v3-tag" style="color:#f2b04a">限時，剩 ${r[5]} 分鐘</span>` : ''}</div><small style="color:${bad ? '#ff5f48' : '#cdbda4'}">建議防禦 ${ZONE_AC[n]}${bad ? '（你是 ' + ac + '，不夠）' : ''}・怪物約 ${ZONE_LV[n]} 級</small><small>${w ? (r ? '還沒開放' : '傳送清單沒有，要自己走路進去') : [r && r[2] ? '傳送 ' + fmt(r[2]) + ' 天幣' : '', r && r[6] != null ? `線上 ${r[6]} 人・離線 ${r[7] || 0} 人` : ''].filter(Boolean).map(x => `<span>${x}</span>`).join('')}</small></div>${w ? '' : `<button class="pb pri" data-mgo="${esc(n)}">去這裡</button>`}</div>
          ${on ? `<div class="bt">${w ? '' : n !== home ? `<button class="pb" data-mfix="${esc(n)}">只設成固定地圖，先不過去</button>` : '<button class="pb" data-munfix>取消固定地圖</button>'}<button class="pb v3-mob" data-mmob="${esc(n)}">看怪物和掉落機率 ›</button>${w ? '' : `<button class="pb" data-msel="${esc(n)}">用這張設排程／升級換圖 ›</button>`}</div>` : ''}</div>`; };
        const offs = Object.values(TPM).filter(r => r[4]).map(r => r[0]);
        mh(shMl).innerHTML = `          <div style="font-size:13px;margin-bottom:6px">${home ? `固定地圖：<b style="color:#f2b04a">${esc(home)}</b>（被送回村會自動回這裡）` : '目前沒有固定地圖：回村後依等級自動挑（降兩階）'}</div>
          <div class="v3-seg"><button class="pb ${mode === 'sug' ? 'pri' : ''}" data-mm="sug">防禦夠的 ${nSug} 張</button><button class="pb ${mode === 'all' ? 'pri' : ''}" data-mm="all">全部 ${MAPS.length} 張</button></div>
          <input class="v3-in" data-mq placeholder="找地圖，例如 象牙塔" value="${esc(mlQ)}" style="width:100%;margin-bottom:8px">
          <div style="display:flex;gap:8px;margin-bottom:6px"><select class="v3-in" data-ma style="flex:1 1 0;min-width:0"><option value="">全部地區</option>${AR.map(a => `<option ${a === mlA ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select><select class="v3-in" data-ms style="flex:1 1 0;min-width:0">${[['ac', '防禦要求低→高'], ['acd', '防禦要求高→低'], ['lv', '怪物等級低→高'], ['ppl', '人數多→少'], ['few', '人數少→多'], ['name', '名稱']].map(([k, t]) => `<option value="${k}" ${k === mlSort ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div class="hint" style="margin:4px 0 8px">按「去這裡」會傳送過去並設成固定地圖；點地圖名稱看更多。</div>
          ${top.length && !mlQ && !mlA ? `<div class="v3-h">目前／固定</div>${top.map(row).join('')}` : ''}<div class="v3-h">${mlQ ? '搜尋結果' : mlA ? esc(mlA) : mode === 'all' ? '全部地圖' : '防禦夠的地圖'}　${L.length} 張</div>
          ${L.filter(n => mlQ || mlA || !top.includes(n)).map(row).join('') || '<div style="color:#b39d7e;padding:8px 0">沒有符合的地圖</div>'}
          <div class="hint">${TPT ? `地圖和人數是 ${hm(TPT)} 從遊戲的傳送清單讀的，每 6 小時和改版後自動更新。` : '地圖是 12/30 從遊戲的傳送清單讀的。'}${offs.length ? '還沒開放：' + offs.map(esc).join('、') + '。' : ''}</div><button class="pb wide" data-mrf ${+GM_getValue('tpq', 0) > TPT && Date.now() - GM_getValue('tpq', 0) < 120000 ? 'disabled' : ''}>${+GM_getValue('tpq', 0) > TPT && Date.now() - GM_getValue('tpq', 0) < 120000 ? '更新中，約 1 分鐘…' : '現在更新地圖和人數'}</button>
          <div class="v3-h">排程和升級換圖</div>`;
        shMl.querySelectorAll('[data-mop]').forEach(b => b.onclick = e => { if (e.target.closest('button')) return; mlO = mlO === b.dataset.mop ? '' : b.dataset.mop; paintMapList(true); });
        shMl.querySelector('[data-ma]').onchange = e => { mlA = e.target.value; paintMapList(true); }; shMl.querySelector('[data-mrf]').onclick = () => { GM_setValue('tpq', Date.now()); toast('已送出：會打開傳送清單看一眼就關掉，不會傳送'); paintMapList(true); };
        shMl.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => { try { localStorage.setItem('pipiMapMode' + i, b.dataset.mm); } catch (e) {} if (c && c._fill) c._fill(); paintMapList(true); });
        const q = shMl.querySelector('[data-mq]'); q.oninput = () => { mlQ = q.value.trim(); clearTimeout(q._t); q._t = _st(() => { const p = q.selectionStart; paintMapList(true); const n = shMl.querySelector('[data-mq]'); if (n !== q) { n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} } }, 350); };
        shMl.querySelector('[data-ms]').onchange = e => { mlSort = e.target.value; paintMapList(true); };
        const pick = n => { const s = c.querySelector('[data-map]'); if (![...s.options].some(o => o.value === n)) { try { localStorage.setItem('pipiMapMode' + i, 'all'); } catch (e) {} c._fill(); } s.value = n; };
        shMl.querySelectorAll('[data-mgo]').forEach(b => b.onclick = () => { pick(b.dataset.mgo); c.querySelector('[data-go]').click(); _st(() => paintMapList(true), 300); });
        shMl.querySelectorAll('[data-mmob]').forEach(b => b.onclick = () => { if (window.__pipiDb) window.__pipiDb(b.dataset.mmob); });
        shMl.querySelectorAll('[data-mfix]').forEach(b => b.onclick = () => { GM_setValue('home' + i, b.dataset.mfix); toast('📌 固定地圖設為：' + b.dataset.mfix); paintMapList(true); paintOv(); });
        shMl.querySelectorAll('[data-munfix]').forEach(b => b.onclick = () => { GM_setValue('home' + i, ''); toast('已取消固定地圖'); paintMapList(true); paintOv(); });
        shMl.querySelectorAll('[data-msel]').forEach(b => b.onclick = () => { pick(b.dataset.msel); toast('排程／升級換圖會用：' + b.dataset.msel); const d = c.querySelector('details.pc-sch'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }); };
      { const s = document.createElement('style'); s.textContent = '#pcSheet[data-sub=map] .pc-card>[data-home]{display:none!important}'; sheet.appendChild(s); }

      // ── 物品管理：販售／存倉／留身上／保護 一個地方決定 ──
      let itCat = 'have', itQ = '', itSort = 'val', itSure = '', itOpen = '', itT = 0;
      const ST4 = [['sell', '🛒 自動賣掉', '#ff5f48'], ['put', '📦 存進倉庫', '#3ff0dc'], ['keep', '🎒 留在身上', '#cdbda4'], ['prot', '🛡 保護不動', '#9be65c']];
      const stateOf = (n, SL, PL, R) => PL.includes(n) ? 'prot' : SL.includes(n) ? 'sell' : R[n] === 'put' ? 'put' : 'keep';
      const setState = (n, s) => { const SC = GM_getValue('sellAll', null), PL = GM_getValue('protect', []) || [], R = GM_getValue('whRule', {}) || {};
        if (s === 'sell' && !SC) { alert('統一販售清單還沒啟用：到「自動 → 賣掉存倉」按一次啟用'); return; }
        if (SC) { const l = SC.list.filter(x => x !== n); if (s === 'sell') l.push(n); if (l.length !== SC.list.length || s === 'sell') GM_setValue('sellAll', { t: Date.now(), list: l }); }
        const p = PL.filter(x => x !== n); if (s === 'prot') p.push(n); GM_setValue('protect', p);
        if (s === 'put') R[n] = 'put'; else if (s === 'keep' || s === 'prot') R[n] = 'keep'; else delete R[n]; GM_setValue('whRule', R);
        toast({ sell: '🛒 加入販售：', put: '📦 會存倉：', keep: '🎒 留在身上：', prot: '🛡 保護：' }[s] + n); };
      const paintItems = force => { if (!itBox.isConnected || itBox.offsetParent === null && !force) return; if (!force && Date.now() - itT < 8000) return; if (!force && itBox.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; itT = Date.now();
        const SC = GM_getValue('sellAll', null), SL = (SC && SC.list) || [], PL = GM_getValue('protect', []) || [], R = GM_getValue('whRule', {}) || {};
        const A = {}, per = {};
        for (let i = 1; i <= SLOTS; i++) { const b = GM_getValue('bag' + i, null); if (b && b.items && !b.err) for (const n in b.items) { if (n === '天幣') continue; const a = A[n] || (A[n] = { bag: 0, wh: 0, eq: 0 }); if ((b.eq || {})[n]) a.eq = 1; else a.bag += +b.items[n] || 0; (per[n] || (per[n] = [])).push([i, 'bag', +b.items[n] || 0]); }
          const w = GM_getValue('whInv' + i, null); if (w && w.items) for (const n in w.items) { const q = +w.items[n] || 0; if (!q) continue; const a = A[n] || (A[n] = { bag: 0, wh: 0, eq: 0 }); a.wh += q; (per[n] || (per[n] = [])).push([i, 'wh', q]); } }
        [...SL, ...PL, ...Object.keys(R)].forEach(n => { if (!A[n]) A[n] = { bag: 0, wh: 0, eq: 0 }; });
        const GL = {}; for (let i = 1; i <= SLOTS; i++) { const sv = GM_getValue('sell' + i, null); if (sv && sv.list) sv.list.forEach(n => (GL[n] || (GL[n] = [])).push(i)); }
        let names = Object.keys(A).filter(n => !A[n].eq || A[n].bag || A[n].wh);
        const cnt = { have: 0, sell: 0, put: 0, keep: 0, prot: 0, sug: 0, all: names.length };
        const sugOK = n => stateOf(n, SL, PL, R) === 'keep' && !R[n] && A[n].bag > 0 && !WH_KEEP.test(n);
        names.forEach(n => { const s = stateOf(n, SL, PL, R); cnt[s]++; if (A[n].bag) cnt.have++; if (sugOK(n)) cnt.sug++; });
        if (itCat === 'have') names = names.filter(n => A[n].bag > 0); else if (itCat === 'sug') names = names.filter(sugOK); else if (itCat !== 'all') names = names.filter(n => stateOf(n, SL, PL, R) === itCat);
        if (itQ) names = names.filter(n => n.includes(itQ));
        const val = n => mkt(n) * (A[n].bag + A[n].wh);
        const SO = { val: (a, b) => val(b) - val(a) || A[b].bag - A[a].bag, many: (a, b) => (A[b].bag + A[b].wh) - (A[a].bag + A[a].wh), name: (a, b) => a.localeCompare(b, 'zh-Hant') }; names.sort(SO[itSort] || SO.val);
        const CATS = [['have', '身上有'], ['sug', '💡 建議處理'], ['sell', '販售中'], ['put', '存倉'], ['keep', '留身上'], ['prot', '保護'], ['all', '全部']];
        const cap = lim('v3Items', [itCat, itQ, itSort].join('|')), SN = { sell: ['自動賣掉', '#ff5f48'], put: ['存進倉庫', '#3ff0dc'], keep: ['留在身上', '#b39d7e'], prot: ['保護不動', '#9be65c'] };
        mh(itBox).innerHTML = `<div class="v3-seg">${CATS.map(([k, t]) => `<button class="pb sm ${k === itCat ? 'pri' : ''}" data-ic="${k}">${t.replace('💡 ', '')} ${cnt[k]}</button>`).join('')}</div>
          <div class="fl"><input class="v3-in" data-iq placeholder="找物品名稱" value="${esc(itQ)}"><select class="v3-in" data-is>${[['val', '總值高→低'], ['many', '數量多→少'], ['name', '名稱']].map(([k, t]) => `<option value="${k}" ${k === itSort ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div class="hint">${itCat === 'sug' ? '身上有、還沒決定怎麼處理的東西（藥水、卷軸這類消耗品不列）。' : ''}點一樣東西，選賣掉、存倉、留著或保護，5 隻一起套用。</div>
          ${names.slice(0, cap).map(n => { const s = stateOf(n, SL, PL, R), v = val(n), p = per[n] || [], op = itOpen === n, isB = /^(祝福|受祝福)/.test(n), baseN = n.replace(/^(祝福的|受祝福的?|詛咒的)/, '');
            return `<div class="lr${op ? ' op' : ''}"><div class="lr-h" data-iopen="${esc(n)}">${ico(n)}<div class="m"><b${isB ? ' style="color:#f2b04a"' : ''}>${esc(n)}</b><small>身上 ${fmt(A[n].bag)}${A[n].wh ? '・倉庫 ' + fmt(A[n].wh) : ''}</small></div><div class="r">${v ? `<b style="color:#f2b04a">${fmt(v)}</b>` : ''}<small style="color:${SN[s][1]}">${SN[s][0]}</small></div></div>
              ${op ? `<div class="lr-d"><div class="st4">${ST4.map(([k, t]) => `<button class="pb ${s === k ? 'on' : ''} ${itSure === n && k === 'sell' ? 'dan' : ''}" data-ist="${k}" data-in="${esc(n)}">${itSure === n && k === 'sell' ? '再按一次：確定賣' : t.replace(/^\S+\s/, '')}</button>`).join('')}</div>
                ${isB && SL.includes(baseN) && s !== 'sell' ? `<p style="color:#ff5f48">販售清單有「${esc(baseN)}」，遊戲可能連祝福的一起賣。</p>` : ''}
                <dl>${p.map(([i, k, q]) => `<dt>${esc(shortN3(i))}${k === 'wh' ? '的倉庫' : '身上'}</dt><dd>${fmt(q)}</dd>`).join('') || '<dt>5 隻身上和倉庫都沒有</dt><dd></dd>'}${mkt(n) ? `<dt>一個能賣（扣稅後）</dt><dd>${fmt(mkt(n))}</dd>` : ''}</dl>
                ${s === 'sell' ? `<p>遊戲的販賣清單已加 ${(GL[n] || []).length}／${SLOTS} 隻${(GL[n] || []).length < SLOTS ? `，還沒加：${Array.from({ length: SLOTS }, (_, k) => k + 1).filter(i => !(GL[n] || []).includes(i)).map(i => esc(shortN3(i))).join('、')}（身上要先有，撿到後 15 分鐘內自動加）` : ''}</p>` : ''}</div>` : ''}</div>`; }).join('') || '<div class="none">這一類沒有東西</div>'}
          ${moreB('v3Items', names.length)}
          <button class="pb wide" data-rebag>重新讀 5 隻的背包</button><div class="hint">背包每 30 分鐘自動讀一次。自動賣掉的收不回來；穿著的、強化過的裝備遊戲不會賣。</div>`;
        itBox.querySelector('[data-rebag]').onclick = () => { for (let i = 1; i <= SLOTS; i++) { const c = GM_getValue('cfgq' + i, []) || []; if (!c.some(x => x.bag)) { c.push({ bag: 1 }); GM_setValue('cfgq' + i, c); } } toast('已叫 5 隻重讀背包，約 30 秒後更新'); };
        itBox.querySelectorAll('[data-ic]').forEach(b => b.onclick = () => { itCat = b.dataset.ic; paintItems(true); });
        const q = itBox.querySelector('[data-iq]'); q.oninput = () => { itQ = q.value.trim(); clearTimeout(q._t); q._t = _st(() => { const p = q.selectionStart; paintItems(true); const nq = itBox.querySelector('[data-iq]'); if (nq !== q) { nq.focus(); try { nq.setSelectionRange(p, p); } catch (e) {} } }, 350); };
        itBox.querySelector('[data-is]').onchange = e => { itSort = e.target.value; paintItems(true); };
        itBox.querySelectorAll('[data-iopen]').forEach(d => d.onclick = () => { itOpen = itOpen === d.dataset.iopen ? '' : d.dataset.iopen; paintItems(true); });
        itBox.querySelectorAll('[data-ist]').forEach(b => b.onclick = () => { const n = b.dataset.in, s = b.dataset.ist; if (s === stateOf(n, SL, PL, R)) return; if (s === 'sell' && itSure !== n) { itSure = n; paintItems(true); _st(() => { if (itSure === n) { itSure = ''; paintItems(true); } }, 6000); return; } itSure = ''; itOpen = ''; setState(n, s); paintItems(true); }); };

      // ── 收益頁最上面：🎁 打到什麼（遊戲官方圖示） ──
      const lootBox = document.createElement('div'); lootBox.id = 'v3Loot'; lootBox.className = 'pc-sec'; lootBox.style.marginBottom = '12px'; pEarn.insertBefore(lootBox, pEarn.firstChild);
      _fp.v3Items = () => paintItems(true); _fp.v3Loot = () => paintLoot(true); _fp.pcEarn = _fp.sold = () => paintEarn(); _fp.pcTrend = () => paintTrend();
      let lgR = 'today', lgW = 0, lgT = 0, lgOpen = '', lgSure = '';
      const paintLoot = force => { if (!lootBox.isConnected || (lootBox.offsetParent === null && !force) || (!force && Date.now() - lgT < 20000)) return; lgT = Date.now();
        const d0 = new Date(); d0.setHours(0, 0, 0, 0); const since = lgR === 'today' ? d0.getTime() : lgR === '24h' ? Date.now() - 864e5 : Date.now() - 7 * 864e5;
        const T = {}; for (let i = 1; i <= SLOTS; i++) { if (lgW && lgW !== i) continue; ((statsGet(i) || {}).ev || []).forEach(e => { if (e[1] !== 'loot' || e[0] < since || BADLOOT.test(String(e[2]))) return; const t = T[e[2]] || (T[e[2]] = { n: 0, by: {} }); t.n += +e[3] || 0; t.by[i] = (t.by[i] || 0) + (+e[3] || 0); }); }
        const NP = {}; for (let i = 1; i <= SLOTS; i++) ((statsGet(i) || {}).ev || []).forEach(e => { if (e[1] === 'sell') { const r = NP[e[2]] || (NP[e[2]] = [0, 0]); r[0] += e[4] || 1; r[1] += e[3]; } });
        const npc = k => NP[k] && NP[k][0] ? Math.round(NP[k][1] / NP[k][0]) : 0, val = k => mkt(k) || npc(k);   // 交易所沒價格 → 用之前賣給商店的價
        const ks = Object.keys(T).sort((a, b) => val(b) * T[b].n - val(a) * T[a].n || T[b].n - T[a].n), tot = ks.reduce((s, k) => s + val(k) * T[k].n, 0);
        const cap = lim('v3Loot', lgR + '|' + lgW, 12);
        const SC = GM_getValue('sellAll', null), SL = (SC && SC.list) || [], PL = GM_getValue('protect', []) || [], R = GM_getValue('whRule', {}) || {}, MK = GM_getValue('market', null) || {}, SN = { sell: ['自動賣掉', '#ff5f48'], put: ['存進倉庫', '#3ff0dc'], keep: ['留在身上', '#b39d7e'], prot: ['保護不動', '#9be65c'] };
        const hm = t => { const d = new Date(t); return (d.toDateString() === new Date().toDateString() ? '今天 ' : (d.getMonth() + 1) + '/' + d.getDate() + ' ') + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
        const mq = +GM_getValue('mktq', 0) || 0, wait = mq && (!MK.t || MK.t < mq) && Date.now() - mq < 15 * 60000;
        mh(lootBox).innerHTML = `<div class="v3-seg">${[['today', '今天'], ['24h', '24 小時'], ['7d', '7 天']].map(([k, t]) => `<button class="pb sm ${k === lgR ? 'pri' : ''}" data-lr="${k}">${t}</button>`).join('')}</div>
          <div class="v3-seg"><button class="pb sm ${!lgW ? 'pri' : ''}" data-lw="0">全部</button>${Array.from({ length: SLOTS }, (_, k) => `<button class="pb sm ${lgW === k + 1 ? 'pri' : ''}" data-lw="${k + 1}">${esc(shortN3(k + 1))}</button>`).join('')}</div>
          <div class="kp two"><div><small>打到幾種</small><b>${ks.length}</b></div><div><small>約值天幣（推估）</small><b style="color:#f2b04a">${fmt(tot)}</b></div></div>
          <div class="v5pr"><div><b>價格是 ${MK.t ? hm(MK.t) : '還沒'}讀交易所的</b><small>每小時自動讀一次。有人收購就用收購價，沒人收購才用最低賣價，都扣 10% 稅；交易所沒有的用賣商店的價。</small></div><button class="pb sm" data-lscan ${wait ? 'disabled' : ''}>${wait ? '讀取中…' : '現在重讀'}</button></div>
          ${ks.slice(0, cap).map(k => { const mv = mkt(k), v = val(k), op = lgOpen === k, st = stateOf(k, SL, PL, R), W = mktWhy(k), sl = (MK.sell || {})[k], bu = (MK.buy || {})[k]; return `<div class="lr${op ? ' op' : ''}"><div class="lr-h" data-lo="${esc(k)}">${ico(k)}<div class="m"><b>${esc(k)}</b><small>打到 ${fmt(T[k].n)} 個・<span style="color:${SN[st][1]}">${SN[st][0]}</span></small></div><div class="r">${v ? `<b style="color:#f2b04a">${fmt(v * T[k].n)}</b><small>${mv ? '一個 ' + fmt(v) : '賣商店一個 ' + fmt(v)}</small>` : '<small>交易所沒價格</small>'}</div></div>${op ? `<div class="lr-d"><div class="v5h" style="margin:2px 0 6px">這樣東西以後怎麼處理（5 隻一起套用）</div><div class="st4 v5st">${ST4.map(([s, t]) => `<button class="pb ${st === s ? 'on' : ''} ${lgSure === k && s === 'sell' ? 'dan' : ''}" data-lst="${s}" data-ln="${esc(k)}">${lgSure === k && s === 'sell' ? '再按一次：確定賣' : t.replace(/^\S+\s/, '')}</button>`).join('')}</div>
            ${st === 'sell' ? '<p>已在販售名單，回村補給時會自動賣給商店。</p>' : '<p>按「自動賣掉」就加入販售名單，回村時賣給商店，賣掉收不回來。</p>'}
            <button class="pb wide" data-lmk="${esc(k)}" style="margin:0 0 8px">看建議賣價、拿去交易所賣　›</button>
            <dl>${Object.keys(T[k].by).map(i => `<dt>${esc(shortN3(+i))}打到</dt><dd>${fmt(T[k].by[i])}</dd>`).join('')}${(() => { const base = k.replace(/^(祝福的|詛咒的)/, ''), c = { '': 0, '祝福的': 0, '詛咒的': 0 }; for (let i = 1; i <= SLOTS; i++) [(GM_getValue('bag' + i, null) || {}).items, (GM_getValue('whInv' + i, null) || {}).items].forEach(o => { if (o) for (const pre in c) c[pre] += +o[pre + base] || 0; }); return `<dt>五隻身上和倉庫現在有</dt><dd>一般 ${fmt(c[''])}、祝福的 ${fmt(c['祝福的'])}、詛咒的 ${fmt(c['詛咒的'])}</dd>`; })()}<dt>交易所有人收購</dt><dd>${bu ? `${fmt(bu[0])}（共要收 ${fmt(bu[1])} 個）` : '沒有人收'}</dd><dt>交易所最低賣價</dt><dd>${sl ? `${fmt(sl[0])}（共 ${fmt(sl[1])} 個在賣）` : '沒有人賣'}</dd>${['祝福的', '詛咒的'].map(pre => { const x = (MK.sell || {})[pre + k], y = (MK.buy || {})[pre + k]; return x || y ? `<dt>${pre}（另外算）</dt><dd>${x ? `最低賣 ${fmt(x[0])}` : ''}${x && y ? '、' : ''}${y ? `有人收 ${fmt(y[0])}` : ''}</dd>` : ''; }).join('')}<dt>估價怎麼來的</dt><dd>${esc(W.why)}${mv ? `，扣稅後 ${fmt(mv)}` : ''}</dd>${(() => { const np = npc(k); return np ? `<dt>賣給商店（之前賣過）</dt><dd>一個 ${fmt(np)}${mv > np * 1.2 ? '，交易所比較划算' : ''}</dd>` : '<dt>賣給商店</dt><dd>還沒賣過，不知道商店收多少</dd>'; })()}${(() => { const u = [...new Set(CRAFTS.filter(r => r[5].some(m => m[0] === k)).map(r => r[2]))]; return u.length ? `<dt>可以拿去做</dt><dd>${u.slice(0, 6).map(esc).join('、')}${u.length > 6 ? '…' : ''}</dd>` : ''; })()}</dl></div>` : ''}</div>`; }).join('') || '<div class="none">這段時間還沒有掉落紀錄</div>'}
          ${moreB('v3Loot', ks.length)}`;
        { const b = lootBox.querySelector('[data-lscan]'); if (b) b.onclick = () => { GM_setValue('mktq', Date.now()); toast('已送出：1～2 分鐘內會有一隻角色去讀交易所（只看不買賣）'); paintLoot(true); }; }
        lootBox.querySelectorAll('[data-lmk]').forEach(b => b.onclick = e => { e.stopPropagation(); if (window.__pipiMkt) window.__pipiMkt(b.dataset.lmk); });
        lootBox.querySelectorAll('[data-lst]').forEach(b => b.onclick = e => { e.stopPropagation(); const n = b.dataset.ln, s2 = b.dataset.lst; if (s2 === stateOf(n, SL, PL, R)) return; if (s2 === 'sell' && lgSure !== n) { lgSure = n; paintLoot(true); _st(() => { if (lgSure === n) { lgSure = ''; paintLoot(true); } }, 6000); return; } lgSure = ''; setState(n, s2); paintLoot(true); try { paintItems(true); } catch (x) {} });
        lootBox.querySelectorAll('[data-lr]').forEach(b => b.onclick = () => { lgR = b.dataset.lr; paintLoot(true); });
        lootBox.querySelectorAll('[data-lw]').forEach(b => b.onclick = () => { lgW = +b.dataset.lw; paintLoot(true); });
        lootBox.querySelectorAll('[data-lo]').forEach(b => b.onclick = () => { lgOpen = lgOpen === b.dataset.lo ? '' : b.dataset.lo; paintLoot(true); }); };

      // ── 背包視窗：物品前面加圖示 ──
      new MutationObserver(() => { const m = document.getElementById('pcBag'); if (!m) return; m.querySelectorAll('[data-items] [data-tip]:not([data-v3i])').forEach(b => { b.dataset.v3i = 1; const row = b.parentElement, sp = row && row.querySelector('span'); if (sp && !sp.querySelector('.v3-ico')) { const L = ((GM_getValue('bag' + (m.dataset.slot || 0), null) || {}).L || []); const x = L.find(y => (y[0] || y[1]) === b.dataset.tip); if (x) sp.insertAdjacentHTML('afterbegin', ico(x[2] || x[1]).replace('class="v3-ico', 'style="width:28px;height:28px;display:inline-flex;vertical-align:middle;margin-right:6px" class="v3-ico')); } }); }).observe(document.documentElement, { childList: true, subtree: true });

      const tick = () => { paintHero(); paintOv(); if (shI) { paintSheetHd(); paintMapList(); } paintItems(); paintLoot(); };
      const tapFx = e => { const b = e.target.closest && e.target.closest('button,.v3-card,.v3-lt'); if (!b) return; b.classList.remove('v3-tapd'); void b.offsetWidth; b.classList.add('v3-tapd'); _st(() => { try { paintOv(); if (shI) { paintSheetHd(); paintMapList(true); } } catch (x) {} }, 120); _st(() => { try { paintOv(); if (shI) paintSheetHd(); } catch (x) {} }, 1200); };
      document.addEventListener('pointerdown', tapFx, true);
      _si(() => { if (document.hidden || !box.isConnected) return; for (let i = 1; i <= SLOTS; i++) { const c = GM_getValue('cmd' + i, null); if (c && c.t && Date.now() - c.t < 90000) { paintOv(); if (shI) paintSheetHd(); break; } } }, 1000);   // 有指令在跑時每秒更新進度
      // ── 快速上手導覽（第一次打開自動出現，頁首「❓ 怎麼用」可以再看） ──
      const GUIDE = [['i_home', '今天', '上面是五隻的狀態，下面是<b>現在可以做的事</b>，每一件都有按鈕。<br>最上面可以直接打一句話，例如「月光去象牙塔6」，看懂了會先問你再做。'],
        ['i_shield', '角色', '一隻一頁：目標、裝備、收益、背包、能力、死亡、設定都在同一頁。'],
        ['i_map', '狩獵', '實測收益、防禦、人數放在同一張地圖清單。<br>不確定的地圖可以<b>先試 30 分鐘</b>，太危險會自己回來。'],
        ['i_items', '寶庫', '背包和倉庫合在一起，點一樣東西就能決定怎麼處理。<br><b>變現</b>會列出用不到的東西能換多少天幣。'],
        ['i_guide', '規則情報', '自動規則、攻略公告、紀錄。<br>改錯設定可以到<b>紀錄 → 改過的設定</b>按一下改回去。']];
      const showGuide = () => { let k = 0; const g = document.createElement('div'); g.id = 'v3Guide';
        const draw = () => { const [ic, t, d] = GUIDE[k]; g.innerHTML = `<div class="gc">${IC(ic)}<h3>${t}</h3><p>${d}</p><div class="dots">${GUIDE.map((_, x) => `<b class="${x === k ? 'on' : ''}"></b>`).join('')}</div><div class="gb">${k ? '<button class="pb" data-gp>上一步</button>' : '<button class="pb" data-gx>略過</button>'}<button class="pb pri" data-gn>${k === GUIDE.length - 1 ? '開始使用' : '下一步'}</button></div></div>`;
          g.querySelector('[data-gn]').onclick = () => { if (k === GUIDE.length - 1) { g.remove(); try { localStorage.setItem('pipiGuide1', '1'); } catch (e) {} } else { k++; draw(); } };
          const gp = g.querySelector('[data-gp]'); if (gp) gp.onclick = () => { k--; draw(); }; const gx = g.querySelector('[data-gx]'); if (gx) gx.onclick = () => { g.remove(); try { localStorage.setItem('pipiGuide1', '1'); } catch (e) {} }; };
        draw(); document.documentElement.appendChild(g); };
      { const hb = document.createElement('button'); hb.className = 'pb sm'; hb.id = 'v3Help'; hb.innerHTML = IC('help') + '怎麼用'; hb.onclick = showGuide; hero.querySelector('#v3HdB').prepend(hb); }
      try { if (!localStorage.getItem('pipiGuide1')) _st(showGuide, 800); } catch (e) {}
      _si(() => { if (!document.hidden && box.isConnected) tick(); }, 3000);
      // ════════ v3.4：效率排行・推薦地圖（要你同意才換）、稀有掉落通知、交易所行情、掉落查詢 ════════
      { const rk = document.createElement('div'); rk.id = 'v3Rank'; rk.className = 'pc-sec'; rk.style.marginBottom = '12px'; pEarn.insertBefore(rk, lootBox.nextSibling);
        let rkR = 3, rkT = 0, rkOpen = '';
        const sendMap = (i, z) => { GM_setValue('home' + i, z); GM_setValue('cmd' + i, { t: Date.now(), map: z }); GM_setValue('hold' + i, 0); toast(`🚀 ${shortN3(i)} 傳送到 ${z}，並設為固定地圖`); };
        const paintRank = force => { if (!rk.isConnected || (rk.offsetParent === null && !force) || (!force && Date.now() - rkT < 30000)) return; if (rk.querySelector('[data-sure]')) return; rkT = Date.now();
          const since = Date.now() - rkR * 3600e3, R = [];
          for (let i = 1; i <= SLOTS; i++) { const e = earnBy(i, since); let ms = 0, g = 0, x = 0; for (const z in e) { ms += e[z].ms; g += e[z].gold; x += e[z].exp; } const dth = ((statsGet(i) || {}).ev || []).filter(v => v[0] >= since && v[1] === 'death').reduce((a, v) => a + (+v[3] || 1), 0); const st = GM_getValue('st' + i, null) || {}; R.push({ i, h: ms / 3600e3, g: ms >= 900e3 ? g / (ms / 3600e3) : null, x: ms >= 900e3 ? x / (ms / 3600e3) : null, dth, zone: st.zone || '—', b: window.__bestFor ? window.__bestFor(i, 0.15) : bestFor(i, 0.15) }); }
          const sorted = R.slice().sort((a, b) => (b.g == null ? -1e15 : b.g) - (a.g == null ? -1e15 : a.g)), MED = ['🥇', '🥈', '🥉', '4', '5'];
          const P = mapPool();
          mh(rk).innerHTML = `<div class="v3-seg">${[[1, '1 小時'], [3, '3 小時'], [24, '24 小時'], [168, '7 天']].map(([k, t]) => `<button class="pb sm ${k === rkR ? 'pri' : ''}" data-rr="${k}">${t}</button>`).join('')}</div>
            ${sorted.map((o, k) => { const zs = Object.entries(earnBy(o.i, since)).filter(([, e]) => e.ms >= 6e5).sort((a, b) => b[1].ms - a[1].ms); return `<div class="lr"><div class="lr-h"><div class="no">${k + 1}</div><div class="m"><b>${esc(shortN3(o.i))}</b><small>${esc(o.zone)}${o.dth ? `・<span style="color:#ff5f48">死亡 ${o.dth} 次</span>` : ''}</small></div><div class="r">${o.g == null ? '<small>掛不到 15 分鐘</small>' : `<b style="color:${o.g >= 0 ? '#9be65c' : '#ff5f48'}">${sg(o.g)}</b><small>經驗 ${fmt(o.x)}</small>`}</div></div>
              ${zs.length > 1 ? `<div class="lr-d"><dl>${zs.map(([z, e]) => `<dt>${esc(z)}（${(e.ms / 3600e3).toFixed(1)} 小時）</dt><dd>${sg(e.gold / (e.ms / 3600e3))}</dd>`).join('')}</dl></div>` : ''}
              ${o.b && o.b.ok ? `<div class="sug"><b>推薦換到 ${esc(o.b.top[0])}</b><p>每小時約 ${fmt(o.b.cur.g)} → <b style="color:#9be65c">${fmt(o.b.top[1].g)}</b>（多 ${Math.round(o.b.gain * 100)}%）。依同職業最近 7 天、共 ${o.b.top[1].h.toFixed(1)} 小時的實測推估，建議防禦 ${ZONE_AC[o.b.top[0]]}。</p><div class="two"><button class="pb pri" data-rgo="${o.i}" data-rz="${esc(o.b.top[0])}">同意，換過去</button><button class="pb" data-rno="${o.i}" data-rz="${esc(o.b.top[0])}">先不要</button></div></div>` : ''}</div>`; }).join('')}
            <div class="hint">金額和經驗都是每小時平均。推薦地圖要你按「同意」才會換；「先不要」24 小時內不再出現。</div>
            <details class="pc-more" ${rkOpen ? 'open' : ''} data-rmap><summary>各地圖實測收益（最近 7 天）</summary>
              ${Object.keys(P).map(c => { const L = Object.entries(P[c]).filter(([z, o]) => o.ms >= 3600e3 && ZONE_AC[z] != null).sort((a, b) => b[1].g / b[1].ms - a[1].g / a[1].ms); return `<h3>${esc(c)}</h3>${L.length ? L.slice(0, 10).map(([z, o]) => `<div class="lr"><div class="lr-h"><img class="mp" data-im="${'m_' + MFAM(z)}" src="${IM('m_' + MFAM(z))}" alt=""><div class="m"><b>${esc(z)}</b><small>防禦 ${ZONE_AC[z]}・${(o.ms / 3600e3).toFixed(1)} 小時資料</small></div><div class="r"><b style="color:#9be65c">${sg(o.g / (o.ms / 3600e3))}</b><small>經驗 ${fmt(o.x / (o.ms / 3600e3))}</small></div></div></div>`).join('') : '<div class="none">還沒有超過 1 小時的資料</div>'}`; }).join('')}
            </details>
`;
          rk.querySelectorAll('[data-rr]').forEach(b => b.onclick = () => { rkR = +b.dataset.rr; paintRank(true); });
          rk.querySelectorAll('[data-rgo]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '再按一次確定換'; _st(() => { delete b.dataset.sure; paintRank(true); }, 5000); return; } sendMap(+b.dataset.rgo, b.dataset.rz); rkT = 0; _st(() => paintRank(true), 300); });
          rk.querySelectorAll('[data-rno]').forEach(b => b.onclick = () => { const N = GM_getValue('bestNo', {}) || {}; N[b.dataset.rno + '|' + b.dataset.rz] = Date.now(); GM_setValue('bestNo', N); toast('好，24 小時內不再推薦這張'); paintRank(true); });
          const dm = rk.querySelector('[data-rmap]'); dm.ontoggle = () => { rkOpen = dm.open ? 1 : ''; }; };
        // 「先不要」過的推薦 24 小時內不顯示
        { const bf = bestFor; window.__bestFor = (i, g) => { const b = bf(i, g); if (b && b.ok) { const N = GM_getValue('bestNo', {}) || {}; if (Date.now() - (N[i + '|' + b.top[0]] || 0) < 864e5) b.ok = false; } return b; }; }
        _fp.v3Rank = () => paintRank(true); _si(() => { if (!document.hidden) paintRank(); }, 5000); _st(() => paintRank(true), 1500);
        // 總覽卡片上也提示有推薦地圖
        const ovP = paintOv; paintOv = () => { ovP(); try { for (let i = 1; i <= SLOTS; i++) { const card = ov.querySelector(`[data-ov="${i}"]`); if (!card || card.querySelector('.v3-rec')) continue; const b = window.__bestFor(i, 0.15); if (b && b.ok) { const d = document.createElement('div'); d.className = 'v3-rec v3-pend'; d.style.cssText = 'background:#1a1606;color:#f2b04a;grid-column:1/-1;cursor:pointer'; d.textContent = `💡 推薦換到 ${b.top[0]}（多賺約 ${Math.round(b.gain * 100)}%），點這裡看`; d.onclick = e => { e.stopPropagation(); goSub('map', 'rank'); }; card.appendChild(d); } } } catch (e) {} }; }



      // ── 💀 死亡紀錄（收益頁）──
      { const dl = document.createElement('div'); dl.id = 'v3Death'; dl.className = 'pc-sec'; dl.style.marginBottom = '12px'; const at = pEarn.querySelector('#v3Rank'); pEarn.insertBefore(dl, at ? at.nextSibling : null); keepHTML(dl);
        let who = 0, open = '';
        const paintDl = () => { if (dl.offsetParent === null) return; const A = []; for (let i = 1; i <= SLOTS; i++) (GM_getValue('deathLog' + i, []) || []).forEach(o => A.push(Object.assign({ i }, o))); A.sort((a, b) => b.t - a.t);
          const day0 = new Date(); day0.setHours(0, 0, 0, 0); const td = A.filter(o => o.t >= day0.getTime()).length, L = who ? A.filter(o => o.i === who) : A;
          mh(dl).innerHTML = `<div class="kp two"><div><small>今天死亡</small><b style="color:${td ? '#ff5f48' : '#9be65c'}">${td} 次</b></div><div><small>一共記到</small><b>${A.length} 次</b></div></div>
            <div class="v3-seg"><button class="pb sm ${!who ? 'pri' : ''}" data-dw="0">全部 ${A.length}</button>${Array.from({ length: SLOTS }, (_, k) => k + 1).map(i => `<button class="pb sm ${who === i ? 'pri' : ''}" data-dw="${i}">${esc(shortN3(i))} ${A.filter(o => o.i === i).length}</button>`).join('')}</div>
            ${L.slice(0, 40).map(o => { const k = o.i + '|' + o.t, on = open === k; return `<div data-dk="${k}" style="padding:10px 0;border-top:1px solid #3a2028;cursor:pointer"><div><b style="color:#fff">${esc(shortN3(o.i))}</b>　<span style="font-size:12.5px;color:#cdbda4">${new Date(o.t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}・${esc(o.z || '地圖不明')}</span> <span style="color:#b39d7e">${on ? '▴' : '▾'}</span></div><div style="font-size:13.5px;color:#ff9a85;margin-top:2px">${esc(o.why)}</div>
              ${on ? `<div style="font-size:13px;line-height:1.7;color:#f0e4cf;margin-top:4px">${o.peak ? `${o.secs} 秒內從 ${o.peak} 滴（最大 ${o.mx}）打到 0<br>` : ''}${o.mp != null ? `死前魔力剩 ${o.mp}%<br>` : ''}${o.mobs && o.mobs.length ? `旁邊的怪：${o.mobs.map(esc).join('、')}<br>` : ''}${o.tr && o.tr.length ? `血量變化：${o.tr.join(' → ')}<br>` : ''}${o.lost != null ? `經驗掉了 ${o.lost}%` : ''}</div>` : ''}</div>`; }).join('') || '<div style="color:#9be65c;padding:8px 0">沒有死亡紀錄</div>'}`;
          dl.querySelectorAll('[data-dw]').forEach(b => b.onclick = () => { who = +b.dataset.dw; paintDl(); });
          dl.querySelectorAll('[data-dk]').forEach(b => b.onclick = () => { open = open === b.dataset.dk ? '' : b.dataset.dk; paintDl(); }); };
        _fp.v3Death = paintDl; _si(() => { if (!document.hidden) paintDl(); }, 5000); _st(paintDl, 1500); }
      // ── 能力配點 vs 收益（收益頁）：5 隻的能力值擺在一起，看哪種配點的經驗／天幣比較划算 ──
      { const ab = document.createElement('div'); ab.id = 'v3Abil'; ab.className = 'pc-sec'; ab.style.marginBottom = '12px'; pEarn.insertBefore(ab, box.querySelector('#v3Rank').nextSibling);
        let abR = 24, abT = 0, abS = 'g';
        const paintAb = force => { if (!ab.isConnected || (ab.offsetParent === null && !force) || (!force && Date.now() - abT < 30000)) return; abT = Date.now();
          const since = Date.now() - abR * 3600e3, R = [];
          for (let i = 1; i <= SLOTS; i++) { const A = GM_getValue('abil' + i, null), st = GM_getValue('st' + i, null) || {}, sm = ((statsGet(i) || {}).samples || []).filter(e => e[0] >= since);
            let g = null, x = null, h = 0; if (sm.length >= 5) { h = (sm[sm.length - 1][0] - sm[0][0]) / 3600e3; if (h >= 0.25) { let gg = 0, xx = 0; for (let k = 1; k < sm.length; k++) { const d = sm[k][3] - sm[k - 1][3]; if (d > -20000) gg += d; const dl = (sm[k][1] - sm[k - 1][1]), dx = dl * 100 + (sm[k][2] - sm[k - 1][2]); if (dl >= 0 && dx > -1) xx += dx; } g = gg / h; x = xx / h; } }
            const m = String(st.lv || '').match(/Lv\.?\s*(\d+)\s*(\S*)/) || []; R.push({ i, A: A && !A.fail ? A : null, fail: A && A.fail, lv: +m[1] || 0, cls: m[2] || '', g, x, h, z: st.zone || '', ac: GM_getValue('ac' + i, null) }); }
          const key = { g: o => o.g, x: o => o.x, str: o => o.A && o.A.str, dex: o => o.A && o.A.dex, con: o => o.A && o.A.con, int: o => o.A && o.A.int, wis: o => o.A && o.A.wis, cha: o => o.A && o.A.cha }[abS];
          R.sort((a, b) => (key(b) ?? -1e15) - (key(a) ?? -1e15));
          const cls = [...new Set(R.map(o => o.cls))], bestIn = (c, f) => { const L = R.filter(o => o.cls === c && f(o) != null); return L.length > 1 ? Math.max(...L.map(f)) : null; };
          const got = R.filter(o => o.A).length;
          mh(ab).innerHTML = `<div class="v3-seg">${[[3, '3 小時'], [24, '24 小時'], [72, '3 天'], [168, '7 天']].map(([k, t]) => `<button class="pb sm ${k === abR ? 'pri' : ''}" data-abr="${k}">${t}</button>`).join('')}</div>
            <div class="fl"><select class="v3-in" data-abo>${[['g', '每小時天幣高→低'], ['x', '每小時經驗高→低'], ...ABN.map(([k, zh]) => [k, zh + '高→低'])].map(([k, t]) => `<option value="${k}" ${k === abS ? 'selected' : ''}>${t}</option>`).join('')}</select><button class="pb" data-abq>重讀能力值</button></div>
            ${got ? '' : `<div style="color:#f2b04a;font-size:13px;margin:6px 0">${R.some(o => o.fail) ? '⚠ 有的視窗讀不到能力值（遊戲角色面板的格式還沒對上），我會再修' : '⏳ 遊戲視窗正在讀能力值（每隻約 1 分鐘內），讀到後這裡就會出現'}</div>`}
            ${R.map(o => { const bg = bestIn(o.cls, q => q.g), bx = bestIn(o.cls, q => q.x), a = o.A || {}; return `<div class="abc"><div class="lr-h"><div class="m"><b>${esc(shortN3(o.i))}</b><small>Lv.${o.lv} ${esc(o.cls)}・${esc(o.z)}</small></div><div class="r"><b style="color:${o.g != null && o.g === bg ? '#9be65c' : '#fff'}">${o.g == null ? '—' : sg(o.g)}</b><small style="${o.x != null && o.x === bx ? 'color:#9be65c' : ''}">經驗 ${o.x == null ? '—' : o.x.toFixed(2) + '%'}</small></div></div>
              <div class="ab6">${ABN.map(([k, zh]) => { const t = a.tot && a.tot[k] != null ? a.tot[k] : null; return `<div><small>${esc(zh)}</small><b>${a[k] ?? '—'}</b><small>${t != null && t !== a[k] ? '<i>+' + (t - a[k]) + '</i>' : '&nbsp;'}</small></div>`; }).join('')}</div></div>`; }).join('')}
            ${cls.map(c => { const L = R.filter(o => o.cls === c && o.A && o.g != null); if (L.length < 2) return ''; const tg = L.slice().sort((a, b) => b.g - a.g)[0], tx = L.slice().sort((a, b) => b.x - a.x)[0];
              const diff = (w, o) => ABN.filter(([k]) => (o.A[k] || 0) !== (w.A[k] || 0)).map(([k, zh]) => `${zh}${o.A[k] - w.A[k] > 0 ? '+' : ''}${o.A[k] - w.A[k]}`).join('、');
              return `<div style="margin-top:8px;padding:8px;border:1px solid #3a2028;border-radius:6px;font-size:13px"><b style="color:#f2b04a">${esc(c)}</b>：天幣最高 <b>${esc(shortN3(tg.i))}</b>（${sg(tg.g)}/時），經驗最高 <b>${esc(shortN3(tx.i))}</b>（${tx.x.toFixed(2)}%/時）
                ${L.filter(o => o !== tg).map(o => `<div style="font-size:12px;color:#cdbda4">・${esc(shortN3(o.i))} 跟 ${esc(shortN3(tg.i))} 比：${diff(tg, o) || '能力值一樣'}，天幣/時 ${o.g >= tg.g ? '+' : ''}${Math.round((o.g - tg.g) / Math.max(1, Math.abs(tg.g)) * 100)}%${o.z !== tg.z ? `<span style="color:#ff9f43">（地圖不同：${esc(o.z)}，差距主要可能是地圖）</span>` : ''}</div>`).join('')}</div>`; }).join('')}
            ${R.some(o => o.A && o.A.bonus > 0) ? `<div style="color:#f2b04a;font-size:13px;margin-top:6px">⚠ 還有點數沒分配：${R.filter(o => o.A && o.A.bonus > 0).map(o => esc(shortN3(o.i)) + ' ' + o.A.bonus + ' 點').join('、')}</div>` : ''}<div class="hint">大數字是自己配的點，綠色 + 是裝備道具加的。右邊是每小時天幣和經驗，綠色＝同職業最高。等級、地圖、裝備不同都會影響，同職業同地圖掛滿 24 小時以上比較準。</div>`;
          ab.querySelectorAll('[data-abr]').forEach(b => b.onclick = () => { abR = +b.dataset.abr; paintAb(true); });
          ab.querySelector('[data-abo]').onchange = e => { abS = e.target.value; e.target.blur(); paintAb(true); };
          const q = ab.querySelector('[data-abq]'); q.onclick = () => { GM_setValue('abilq', Date.now()); toast('📈 已請 5 個視窗重讀能力值，約 1 分鐘'); }; };
        _fp.v3Abil = () => paintAb(true); _si(() => { if (!document.hidden) paintAb(); }, 5000); _st(() => paintAb(true), 1800); }
      // ── 稀有掉落通知設定（收益頁） ──
      { const rr = document.createElement('div'); rr.id = 'v3Rare'; rr.className = 'pc-sec'; rr.style.marginBottom = '12px'; pEarn.insertBefore(rr, box.querySelector('#v3Rank').nextSibling);
        const paintRare = () => { if (rr.contains(document.activeElement)) return; const on = GM_getValue('rareOn', true), min = +GM_getValue('rareMin', 100000) || 100000, W = GM_getValue('rareWatch', []) || [], R = (GM_getValue('rareLog', []) || []).slice(-20).reverse();
          mh(rr).innerHTML = `<h3>打到貴的東西就通知手機</h3>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="pb ${on ? 'pri' : ''}" data-ron>${on ? '通知開著' : '通知關著'}</button><span>一次掉落超過</span><input class="v3-in" data-rmin type="number" step="10000" min="10000" value="${min}" style="width:120px"><span>天幣就推播</span></div>
            <div style="margin-top:6px;font-size:13px">另外這些東西一掉就通知：${W.map(n => `<span class="v3-tag" style="color:#f2b04a">${esc(n)} <b data-rdel="${esc(n)}" style="cursor:pointer;color:#ff5f48">✕</b></span>`).join(' ') || '<span style="color:#b39d7e">（沒有）</span>'}</div>
            <div style="display:flex;gap:6px;margin-top:6px"><input class="v3-in" data-radd placeholder="輸入物品名稱，例如 魔法寶石" style="flex:1"><button class="pb sm" data-raddb>加入</button></div>
            <details style="margin-top:8px"><summary style="cursor:pointer;color:var(--ac)">最近的稀有掉落（${R.length}）</summary>${R.map(r => `<div style="display:flex;gap:8px;align-items:center;padding:3px 0;font-size:12.5px">${ico(r[2])}<div>${new Date(r[0]).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}　${esc(shortN3(r[1]))}　<b>${esc(r[2])}</b> ×${r[3]}${r[4] ? `　≈ ${fmt(r[4])}` : ''}</div></div>`).join('') || '<div style="color:#b39d7e">還沒有</div>'}</details>
            <div style="font-size:11.5px;color:#b39d7e;margin-top:4px">價值用交易所行情推估。手機要裝 ntfy 並訂閱（同一頁上面有主題名稱）。</div>`;
          rr.querySelector('[data-ron]').onclick = () => { GM_setValue('rareOn', !on); paintRare(); };
          rr.querySelector('[data-rmin]').onchange = e => { GM_setValue('rareMin', Math.max(10000, +e.target.value || 100000)); toast('💎 超過 ' + fmt(+e.target.value) + ' 天幣的掉落會推播'); e.target.blur(); paintRare(); };
          rr.querySelectorAll('[data-rdel]').forEach(b => b.onclick = () => { GM_setValue('rareWatch', W.filter(n => n !== b.dataset.rdel)); paintRare(); });
          rr.querySelector('[data-raddb]').onclick = () => { const v = rr.querySelector('[data-radd]').value.trim(); if (v && !W.includes(v)) GM_setValue('rareWatch', [...W, v]); rr.querySelector('[data-radd]').value = ''; rr.querySelector('[data-radd]').blur(); paintRare(); }; };
        _fp.v3Rare = paintRare; paintRare(); _si(() => { if (!document.hidden && rr.offsetParent) paintRare(); }, 15000); }

      // ── 交易所行情（物品頁） ──
      { const mk = document.createElement('div'); mk.id = 'v3Mkt'; mk.className = 'pc-sec'; mk.style.margin = '12px 0'; pItems.insertBefore(mk, itBox.nextSibling);
        let mq = '', mc = 'sell', ms = 'low', mT = 0, mo = '', mk2 = '全部', mu = '';
        /* 物品資料（能力、傷害、可用職業…）：讀大百科整理好的精簡檔，開頁讀一次；讀不到就 1 分鐘後再試，行情照常顯示 */
        let INF = null, infAt = 0, TIPS = null, tipAt = 0;
        const infLoad = () => { if (INF || Date.now() - infAt < 60000) return; infAt = Date.now(); fetch('https://raw.githubusercontent.com/xsos32-design/pipi-script/main/db/info.json?t=' + Math.floor(Date.now() / 3600e3)).then(r => r.json()).then(j => { if (j && j.I) { INF = j; paintMkt(true); } }).catch(() => {}); };
        window.__pipiInfo = () => (infLoad(), INF); window.__pipiMktBuy = n => { mh4 = ''; mk2 = '全部'; mu = ''; mc = 'sell'; ms = 'low'; mq = n; mo = n; goSub('wh', 'mkt'); _st(() => paintMkt(true), 60); };
        const tipsAll = () => { if (TIPS && Date.now() - tipAt < 120000) return TIPS; const o = {}; for (let k = 1; k <= SLOTS; k++) { const T = GM_getValue('tips' + k, {}) || {}; for (const id in T) { const ln = String((T[id] || {}).tx || '').split('\n'), n = ln[0].replace(/^\+\d+\s*/, '').trim(), t = ln.slice(1).filter(x => x && !/^(數量|重量|材質|剩餘期限|損壞度)：/.test(x)).join('\n'); if (n && n.length < 30 && t) o[n] = t; } } TIPS = o; tipAt = Date.now(); return o; };
        const PETK = '寵物項圈';
        /* 回傳 { c 分類, s 一行簡介, r 詳細欄位, k 可用職業, plus 是否強化過 } */
        const infOf = n => { if (!INF) return null; const plus = /^\+[1-9]/.test(n), b = n.replace(/^\+\d+\s*/, '').replace(/^(祝福的|詛咒的)/, '').replace(/^\+\d+\s*/, ''), x = INF.I[b]; if (x) return { c: x[0], s: x[1], r: x[2], k: x[3], plus };
          const pt = b.match(/^項圈\((.+?)\s*LV\s*(\d+)\)/i); if (pt) { const q = INF.P[pt[1]] || ['', []]; return { c: PETK, s: `${pt[1]} ${pt[2]} 級${q[0] ? '・' + q[0] : ''}`, r: [['寵物', `${pt[1]}，${pt[2]} 級`], ...q[1]], k: '', plus }; }
          const t = tipsAll()[b], cg = /^(魔法書|精靈水晶|黑暗精靈水晶|技術書)/.test(b) ? '魔法書' : /^魔法娃娃/.test(b) ? '魔法娃娃' : /卷軸/.test(b) ? '卷軸' : /藥水|蛋糕|餅乾/.test(b) ? '藥水食物' : '材料其他'; return { c: cg, s: t ? t.replace(/\n/g, '・').slice(0, 90) : '', r: t ? [['遊戲裡寫的', t]] : [], k: '', plus }; };
        const CATS = ['魔法娃娃', '武器', '防具', '飾品', '魔法書', '卷軸', '藥水食物', PETK, '材料其他'], TIER = ['一階', '二階', '三階', '四階', '五階'];
        const canUse = (o, cl) => !o || !o.k || o.k.split('、').includes(cl);
        const exP = {}, exQ = {}; let mh4 = '';
        window.__pipiMkt = n => { mh4 = ''; mk2 = '全部'; mu = ''; mc = 'have'; ms = 'gain'; mq = n; mo = n; goSub('log', 'mkt'); _st(() => paintMkt(true), 60); };
        const paintMkt = force => { if (!mk.isConnected || (mk.offsetParent === null && !force) || (!force && Date.now() - mT < 30000)) return; if (!force && mk.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; mT = Date.now();
          const M = GM_getValue('market', null), H = GM_getValue('mktHist', {}) || {}; if (!M) { mh(mk).innerHTML = '<div class="v3-h">📈 交易所行情</div><div style="color:#b39d7e">還沒有行情資料（每小時會自動看一次交易所）</div>'; return; }
          const have = {}; for (let i = 1; i <= SLOTS; i++) { const b = GM_getValue('bag' + i, null); if (b && b.items) for (const n in b.items) if (!(b.eq || {})[n]) have[n] = (have[n] || 0) + (+b.items[n] || 0); const w = GM_getValue('whInv' + i, null); if (w && w.items) for (const n in w.items) have[n] = (have[n] || 0) + (+w.items[n] || 0); }
          let N = [...new Set([...Object.keys(M.sell || {}), ...Object.keys(M.buy || {})])];
          const cnt = { sell: N.filter(n => (M.sell || {})[n]).length, have: N.filter(n => have[n]).length, buy: N.filter(n => M.buy[n]).length, all: N.length };
          if (mc === 'sell') N = N.filter(n => (M.sell || {})[n]); else if (mc === 'have') N = N.filter(n => have[n]); else if (mc === 'buy') N = N.filter(n => M.buy[n]); infLoad(); const IO = {}, inf = n => n in IO ? IO[n] : (IO[n] = infOf(n)), cc = {}; N.forEach(n => { const o = inf(n); if (o) cc[o.c] = (cc[o.c] || 0) + 1; }); if (mk2 !== '全部' && !cc[mk2]) mk2 = '全部'; const nAll = N.length;
          const MYC = [...new Set(Array.from({ length: SLOTS }, (_, k) => (String((GM_getValue('st' + (k + 1), null) || {}).lv || '').match(/黑暗妖精|妖精|法師|騎士|王族/) || [])[0]).filter(Boolean))], who = c => Array.from({ length: SLOTS }, (_, k) => k + 1).filter(k => (String((GM_getValue('st' + k, null) || {}).lv || '').match(/黑暗妖精|妖精|法師|騎士|王族/) || [])[0] === c).map(shortN3);
          if (mk2 !== '全部') N = N.filter(n => (inf(n) || {}).c === mk2); if (mu) N = N.filter(n => canUse(inf(n), mu));
          if (mq) N = N.filter(n => n.includes(mq) || String((inf(n) || {}).s || '').includes(mq));
          const tierN = n => { const t = String((inf(n) || {}).s || ''); return TIER.findIndex(x => t.includes(x)); };
          const unit = mktNet, gain = n => unit(n) * (have[n] || 0);
          const TR = {}, trO = n => { if (n in TR) return TR[n]; const a = H[n], c = mc === 'buy' ? 2 : 1; let r = null; if (a && a.length > 1) { const z = a[a.length - 1], d0 = new Date(M.t), today = (d0.getMonth() + 1) + '/' + d0.getDate(), now = +(((mc === 'buy' ? M.buy : M.sell) || {})[n] || [0])[0]; if (z[0] === today && now > 0) for (let k = a.length - 2; k >= Math.max(0, a.length - 4); k--) if (a[k][c] > 0) { const [m9, d9] = a[k][0].split('/'), D9 = new Date(d0.getFullYear(), +m9 - 1, +d9); if (D9 > d0) D9.setFullYear(D9.getFullYear() - 1); if (d0 - D9 > 4 * 864e5) break; r = { d: (now - a[k][c]) / a[k][c], p: a[k][c], day: a[k][0] }; break; } } return TR[n] = r; }, trend = n => { const r = trO(n); if (!r) return ''; const s = Math.abs(r.d) < .05 ? 'e' : r.d > 0 ? 'u' : 'd'; return `<span class="tr9 ${s}">${s === 'e' ? '＝ 持平' : (s === 'u' ? '▲ 漲' : '▼ 跌') + (r.d > 2 || r.d < -.67 ? '很多' : ' ' + Math.round(Math.abs(r.d) * 100) + '%')}</span>`; }, trP = n => { const r = trO(n); return r && Math.abs(r.d) >= .05 ? `<span style="white-space:nowrap">・${r.day} 是 ${fmt(r.p)}</span>` : ''; };
          const pv = n => mc === 'buy' ? (M.buy[n] || [0])[0] : mc === 'sell' ? (M.sell[n] || [0])[0] : unit(n), qv = n => mc === 'buy' ? (M.buy[n] || [0, 0])[1] : mc === 'sell' ? (M.sell[n] || [0, 0])[1] : have[n] || 0;
          const SOPT = mc === 'have' ? [['gain', '總值高→低'], ['price', '單價高→低'], ['many', '數量多→少'], ['name', '名稱']] : [['low', '單價低→高'], ['price', '單價高→低'], ['many', '數量多→少'], ['name', '名稱']]; SOPT.push(['ch', '比平常便宜的先'], ['de', '比平常貴的先'], ['up', '漲最多的先'], ['down', '跌最多的先']); if (mh4 && window.__pipiOf) N = N.filter(n => { const o = window.__pipiOf(n); return mh4 === 'l' ? o.ln : mh4 === 'd' ? /low|cheap|crash/.test(o.tag) : mh4 === 'u' ? /high|dear|odd/.test(o.tag) : o.tag === 'same'; }); if (mk2 === '魔法娃娃') SOPT.push(['tier', '娃娃階級高→低']); if (!SOPT.some(o => o[0] === ms)) ms = SOPT[0][0];
          const of4 = n => { const o = window.__pipiOf ? window.__pipiOf(n).off : null; return o; };
          const SO = { ch: (a, b) => (of4(b) == null ? -1e6 : of4(b)) - (of4(a) == null ? -1e6 : of4(a)), de: (a, b) => (of4(a) == null ? 1e6 : of4(a)) - (of4(b) == null ? 1e6 : of4(b)), up: (a, b) => { const v = n => { const r = trO(n); return !r ? -9 : r.d > 2 ? .049 : r.d; }; return v(b) - v(a); }, down: (a, b) => { const v = n => { const r = trO(n); return !r ? 9 : r.d < -.67 ? -.049 : r.d; }; return v(a) - v(b); }, tier: (a, b) => tierN(b) - tierN(a) || pv(a) - pv(b), low: (a, b) => pv(a) - pv(b), many: (a, b) => qv(b) - qv(a), gain: (a, b) => gain(b) - gain(a) || unit(b) - unit(a), price: (a, b) => pv(b) - pv(a), name: (a, b) => a.localeCompare(b, 'zh-Hant') }; N.sort(SO[ms]);
          const npc = {}; for (let i = 1; i <= SLOTS; i++) ((statsGet(i) || {}).ev || []).forEach(e => { if (e[1] === 'sell') { const r = npc[e[2]] || (npc[e[2]] = [0, 0]); r[0] += e[4] || 1; r[1] += e[3]; } });
          const cap = lim('v3Mkt', [mc, mq, ms, mk2, mu, mh4].join('|')), tot = Object.keys(have).reduce((a, n) => a + gain(n), 0), PW = GM_getValue('pxWatch', []) || [];
          const exAdv = n => { const sl = (M.sell || {})[n], bu = (M.buy || {})[n], hs = (H[n] || []).map(r => +r[1]).filter(x => x > 0).sort((a, b) => a - b), now = bu ? bu[0] : 0; let p = 0, why = '';
            if (sl) { p = sl[0] > 1 ? sl[0] - 1 : sl[0]; why = `比現在最低賣價 ${fmt(sl[0])} 少 1`; }
            else if (hs.length) { p = hs[Math.floor((hs.length - 1) / 4)]; why = '現在沒有人賣，照前幾天比較低的賣價'; if (now && p > now * 3) { p = 0; why = ''; } }
            if (p && now && p <= now) { p = 0; why = ''; } return { p, why, now }; };
          const exBlock = n => { const hold = []; for (let i = 1; i <= SLOTS; i++) { const b = GM_getValue('bag' + i, null), q = b && b.items && !(b.eq || {})[n] ? +b.items[n] || 0 : 0; if (q > 0) hold.push([i, q]); }
            const inBag = hold.reduce((a, r) => a + r[1], 0), inWh = (have[n] || 0) - inBag; if (!have[n]) return '';
            const A = exAdv(n), np = npc[n] ? Math.round(npc[n][1] / npc[n][0]) : 0, netNow = Math.round(A.now * 0.9), netList = Math.round(A.p * 0.89), pv2 = exP[n] != null ? exP[n] : (A.p || '');
            const tip = np && np >= Math.max(netNow, netList) ? `賣給商店一個 ${fmt(np)} 還比較多，不用上交易所` : A.now && A.p ? (netList > netNow * 1.15 ? `上架每個多拿約 ${fmt(netList - netNow)}，但要等人買；急著換錢就直接賣給收購的人` : '兩邊差不多，直接賣給收購的人比較省事，馬上拿到錢') : A.now ? '現在沒有可靠的上架參考價，可以直接賣給收購的人' : A.p ? '沒有人收購，只能上架等人買' : '交易所沒有人賣也沒有人收，沒有參考價，開價要你自己決定';
            return `<div class="v5pw"><b>拿去交易所賣（身上 ${fmt(inBag)} 個${inWh > 0 ? `，倉庫 ${fmt(inWh)} 個要先領出來` : ''}）</b><dl style="margin:0">
              <dt>馬上賣給收購的人</dt><dd>${A.now ? `一個 ${fmt(A.now)}，扣 10% 稅實拿 ${fmt(netNow)}` : '現在沒有人收購'}</dd>
              <dt>自己上架等人買</dt><dd>${A.p ? `建議開 ${fmt(A.p)}（${A.why}），賣掉實拿約 ${fmt(netList)}` : '沒有可靠的參考價'}</dd>
              <dt>我的建議</dt><dd>${tip}</dd></dl>
              ${hold.length ? `<div class="r"><span>上架每件開價</span><input class="v3-in" inputmode="numeric" data-exp="${esc(n)}" value="${pv2}" placeholder="輸入價格" aria-label="上架每件開價"></div>
              ${hold.map(([i, q]) => `<div class="r"><span>${esc(shortN3(i))}有 ${fmt(q)} 個，賣</span><input class="v3-in" inputmode="numeric" data-exq="${i}" data-exn="${esc(n)}" value="${exQ[n + '|' + i] != null ? exQ[n + '|' + i] : q}" aria-label="${esc(shortN3(i))}要上架幾個"><span>個</span><button class="pb sm pri" data-exs="${i}" data-exn="${esc(n)}">填好上架單</button>${A.now ? `<button class="pb sm" data-exb="${i}" data-exn="${esc(n)}">看收購單</button>` : ''}</div>`).join('')}
              <small style="display:block;margin-top:8px;font-size:12px;line-height:1.5;color:#b39d7e">按「填好上架單」會打開那一隻的遊戲交易所，把物品、數量、價格填好就停住；最後的「確認上架」要你自己按，我不會代按。上架費約總額 1%（不退），16 小時沒賣掉會退回，一個帳號最多同時掛 5 筆。</small>` : '<small style="display:block;margin-top:8px;font-size:12px;color:#b39d7e">這樣東西現在都在倉庫，要先領到身上才能上架。</small>'}</div>`; };
          mh(mk).innerHTML = `<div class="kp two"><div>${mc === 'have' ? `<small>我的全部約可賣（推估）</small><b style="color:#f2b04a">${fmt(tot)}</b>` : `<small>${mc === 'sell' ? '別人正在賣' : '有人要收購'}</small><b>${cnt[mc]} 種</b>`}</div><div><small>行情更新時間</small><b>${new Date(M.t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</b></div></div>
            ${PW.length ? `<div class="v5h" style="margin:10px 0 4px">到價通知　${PW.length} 項</div><div class="v5pwl">${PW.map((w, k) => { const c = pxCur(M, w), hit = pxIs(M, w); return `<div class="v5pwr"><div class="m"><b>${esc(w.n)}</b><small>${pxTxt(w)}就通知　現在 ${c ? fmt(c) : (w.dir === 'buyGe' ? '沒有人收' : '沒有人賣')}</small></div><span class="ch ${hit ? 'ok' : ''}">${hit ? '已到價' : '還沒到'}</span><button class="pb x" data-pwd="${k}" aria-label="刪掉這一項到價通知">✕</button></div>`; }).join('')}</div>` : ''}
            <div class="v3-seg">${[['sell', '別人在賣'], ['buy', '有人收購'], ['have', '我有的']].map(([k, t]) => `<button class="pb sm ${k === mc ? 'pri' : ''}" data-mc="${k}">${t} ${cnt[k]}</button>`).join('')}</div>
            <div class="fl"><input class="v3-in" data-mq placeholder="找名稱或能力" value="${esc(mq)}"><select class="v3-in" data-ms>${SOPT.map(([k, t]) => `<option value="${k}" ${k === ms ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="v3-seg w6" style="--c:5">${[['', '全部'], ['d', '便宜'], ['e', '正常'], ['u', '偏貴'], ['l', 'LINE']].map(([k, t]) => `<button class="pb sm ${k === mh4 ? 'pri' : ''}" data-mh4="${k}">${t}</button>`).join('')}</div>
            ${INF ? `<div class="fl"><select class="v3-in" data-mk aria-label="物品分類"><option value="全部">全部分類（${nAll}）</option>${CATS.filter(c => cc[c]).map(c => `<option value="${c}" ${c === mk2 ? 'selected' : ''}>${c}（${cc[c]}）</option>`).join('')}</select><select class="v3-in" data-mu aria-label="哪個職業能用"><option value="">不限職業</option>${MYC.map(c => `<option value="${c}" ${c === mu ? 'selected' : ''}>${c}能用的</option>`).join('')}</select></div>` : '<div class="hint" style="margin:0 0 8px">物品能力讀取中…</div>'}
            ${N.slice(0, cap).map(n => { const sl = M.sell[n], bu = M.buy[n], op = mo === n, u = unit(n), np = npc[n] ? npc[n][1] / npc[n][0] : 0; return `<div class="lr${op ? ' op' : ''}"><div class="lr-h" data-mo="${esc(n)}">${ico(n)}<div class="m"><b>${esc(n)}</b>${(o => o && o.s ? `<small class="mi">${esc(o.s)}</small>` : '')(inf(n))}<small>${have[n] ? `${mc === 'have' ? '有' : '我有'} ${fmt(have[n])} 個` : '我沒有'}</small></div><div class="r">${mc === 'have' ? `<b${u ? ' style="color:#f2b04a"' : ''}>${u ? fmt(gain(n)) : '—'}</b><small>${u ? '一個 ' + fmt(u) : '沒有可靠價格'}</small>` : `<b style="color:#f2b04a">${fmt(pv(n))}</b><small>${mc === 'sell' ? fmt(qv(n)) + ' 個在賣' : '要收 ' + fmt(qv(n)) + ' 個'}</small>`}</div></div>${window.__pipiStrip ? window.__pipiStrip(n, mc === 'have' ? { tot: gain(n) } : { p: pv(n) }) : ''}
              ${op ? `<div class="lr-d">${(o => o ? `<div class="v5pw mi2"><b>物品資料${o.plus ? '（下面是沒強化時的數值）' : ''}</b>${o.r.length ? `<dl>${o.r.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}${/武器|防具|飾品|魔法書/.test(o.c) ? `<dt>我的角色誰能用</dt><dd>${esc(MYC.filter(c => canUse(o, c)).map(c => who(c).join('、')).join('、') || '沒有人能用')}${o.c === '魔法書' ? '（還要等級夠）' : ''}</dd>` : ''}</dl>` : '<p>官方資料和遊戲裡都還沒有這一項的說明。</p>'}${/魔法娃娃|寵物/.test(o.c) || !INF.I[n.replace(/^\+\d+\s*/, '').replace(/^(祝福的|詛咒的)/, '')] ? '' : `<button class="pb wide" data-mdb="${esc(n)}" style="margin:0">看哪裡打、怎麼做　›</button>`}</div>` : '')(inf(n))}${exBlock(n)}<dl>${M.list && M.list[n] ? M.list[n].map(r => `<dt>有人賣 ${fmt(r[1])} 個</dt><dd>一個 ${fmt(r[0])}</dd>`).join('') : `<dt>別人賣，最低</dt><dd>${sl ? `${fmt(sl[0])}（${fmt(sl[1])} 個在賣）` : '沒人在賣'}</dd>`}${M.blist && M.blist[n] ? M.blist[n].map(r => `<dt>有人收 ${fmt(r[1])} 個</dt><dd>一個 ${fmt(r[0])}</dd>`).join('') : `<dt>有人收購</dt><dd>${bu ? `${fmt(bu[0])}（要收 ${fmt(bu[1])} 個）` : '沒人收購'}</dd>`}<dt>估價怎麼來的</dt><dd>${esc(mktWhy(n).why)}</dd>${np ? `<dt>賣給商店</dt><dd>${fmt(np)}</dd>` : ''}${u || np ? `<dt>哪邊划算</dt><dd>${u > np * 1.2 ? '交易所' : np ? '商店，馬上拿到錢' : '交易所'}</dd>` : ''}${(H[n] || []).slice(-6).map(r => `<dt>${r[0]} 的價格</dt><dd>${r[1] ? '賣 ' + fmt(r[1]) : ''}${r[2] ? '　收 ' + fmt(r[2]) : ''}</dd>`).join('')}</dl>
                <div class="v5pw"><b>到價通知（每小時讀交易所時比一次）</b><div class="r"><span>最低賣價跌到</span><input class="v3-in" inputmode="numeric" data-pwv="sellLe" placeholder="${sl ? fmt(sl[0]) : '輸入價格'}" aria-label="最低賣價跌到多少以下通知"><span>以下</span><button class="pb sm" data-pwa="sellLe" data-pwn="${esc(n)}">通知我</button></div><div class="r"><span>收購價漲到</span><input class="v3-in" inputmode="numeric" data-pwv="buyGe" placeholder="${bu ? fmt(bu[0]) : '輸入價格'}" aria-label="收購價漲到多少以上通知"><span>以上</span><button class="pb sm" data-pwa="buyGe" data-pwn="${esc(n)}">通知我</button></div></div></div>` : ''}</div>`; }).join('') || '<div class="none">這一類沒有東西</div>'}
            ${moreB('v3Mkt', N.length)}<button class="pb wide" data-mscan>現在重看交易所</button><div class="hint">${mc === 'sell' ? '右邊是最便宜的賣價，點開看每筆開價。' : mc === 'buy' ? '右邊是收購量過半的那個價（少數幾件的天價單不算），成交要扣 10% 稅。' : '右邊的金額已扣掉交易所 10% 稅，亂開的天價不算。'}每小時自動看一次，只看不買賣。</div>`;
          mk.querySelectorAll('[data-mh4]').forEach(b => b.onclick = () => { mh4 = b.dataset.mh4; mo = ''; paintMkt(true); });
          mk.querySelectorAll('[data-mc]').forEach(b => b.onclick = () => { mc = b.dataset.mc; ms = { sell: 'low', buy: 'price', have: 'gain' }[mc]; mo = ''; paintMkt(true); });
          const q = mk.querySelector('[data-mq]'); q.oninput = () => { mq = q.value.trim(); clearTimeout(q._t); q._t = _st(() => { const p = q.selectionStart; paintMkt(true); const n = mk.querySelector('[data-mq]'); if (n !== q) { n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} } }, 350); };
          mk.querySelector('[data-ms]').onchange = e => { ms = e.target.value; e.target.blur(); paintMkt(true); };
          { const a = mk.querySelector('[data-mk]'), b = mk.querySelector('[data-mu]'); if (a) a.onchange = () => { mk2 = a.value; if (mk2 === '魔法娃娃' && ms !== 'tier') ms = mc === 'have' ? ms : 'low'; mo = ''; a.blur(); paintMkt(true); }; if (b) b.onchange = () => { mu = b.value; mo = ''; b.blur(); paintMkt(true); }; }
          mk.querySelectorAll('[data-mdb]').forEach(b => b.onclick = e => { e.stopPropagation(); if (window.__pipiDb) window.__pipiDb('item:' + b.dataset.mdb); });
          mk.querySelector('[data-mscan]').onclick = () => { GM_setValue('mktq', Date.now()); toast('📈 下一個有空的角色會去看交易所（約 1～2 分鐘）'); };
          mk.querySelectorAll('[data-exp]').forEach(inp => { inp.onclick = e => e.stopPropagation(); inp.oninput = () => { exP[inp.dataset.exp] = inp.value; }; });
          mk.querySelectorAll('[data-exq]').forEach(inp => { inp.onclick = e => e.stopPropagation(); inp.oninput = () => { exQ[inp.dataset.exn + '|' + inp.dataset.exq] = inp.value; }; });
          const exNum = raw => Math.round((parseFloat(String(raw || '').replace(/[,\s]/g, '')) || 0) * (/萬/.test(String(raw)) ? 10000 : 1));
          mk.querySelectorAll('[data-exs]').forEach(b => b.onclick = e => { e.stopPropagation(); const n = b.dataset.exn, i = +b.dataset.exs, box2 = b.closest('.v5pw'), pr = exNum(box2.querySelector('[data-exp]').value), q = exNum(b.parentElement.querySelector('[data-exq]').value), bg = GM_getValue('bag' + i, null), mx = bg && bg.items ? +bg.items[n] || 0 : 0;
            if (!(pr > 0)) { toast('先填每件開價（可以打 30000 或 3萬）'); box2.querySelector('[data-exp]').focus(); return; } if (!(q > 0) || q > mx) { toast(`數量要在 1 到 ${mx} 之間`); return; }
            if (!window.__pipiRui) { toast('遠端操作視窗還沒準備好，重新整理中控再試'); return; } window.__pipiRui(i, null, { op: 'exsell', n, q, p: pr }); });
          mk.querySelectorAll('[data-exb]').forEach(b => b.onclick = e => { e.stopPropagation(); if (window.__pipiRui) window.__pipiRui(+b.dataset.exb, null, { op: 'exbuy', n: b.dataset.exn }); });
          mk.querySelectorAll('[data-pwd]').forEach(b => b.onclick = () => { const W = GM_getValue('pxWatch', []) || []; W.splice(+b.dataset.pwd, 1); GM_setValue('pxWatch', W); toast('已刪掉這一項到價通知'); paintMkt(true); });
          mk.querySelectorAll('[data-pwa]').forEach(b => { const inp = b.parentElement.querySelector('[data-pwv]'); inp.onclick = e => e.stopPropagation(); b.onclick = e => { e.stopPropagation(); const raw = String(inp.value || '').trim(), v = Math.round((parseFloat(raw.replace(/[,\s]/g, '')) || 0) * (/萬/.test(raw) ? 10000 : 1)); if (!(v > 0)) { toast('先輸入價格（可以打 30000 或 3萬）'); inp.focus(); return; }
            const W = GM_getValue('pxWatch', []) || [], w = { n: b.dataset.pwn, dir: b.dataset.pwa, p: v, t: Date.now() }; if (W.some(x => pxKey(x) === pxKey(w))) { toast('這一項已經設過了'); return; } if (W.length >= 30) { toast('最多 30 項，先刪掉用不到的'); return; } W.push(w); GM_setValue('pxWatch', W); toast(`已設定：${w.n} ${pxTxt(w)}就通知`); paintMkt(true); }; });
          mk.querySelectorAll('[data-mo]').forEach(d => d.onclick = () => { mo = mo === d.dataset.mo ? '' : d.dataset.mo; paintMkt(true); }); };
        _fp.v3Mkt = () => paintMkt(true); _si(() => { if (!document.hidden) paintMkt(); }, 5000); _st(() => paintMkt(true), 1500); }

      // ── NPC 商店（每個村莊賣什麼、多少錢）──
      { const sp = document.createElement('div'); sp.id = 'v3Shop'; sp.className = 'pc-sec'; sp.style.margin = '12px 0'; pItems.appendChild(sp);
        let sq = '', smd = 'item', sc = '全部', st2 = '全部村莊', ss = 'name', so2 = '';
        const IX = {}; SHOPS.forEach((S, si) => S[3].forEach(g => { (IX[g[0]] || (IX[g[0]] = [])).push({ si, v: S[0], n: S[1], p: g[1], k: g[2] || 1, lm: g[3] || '', u: g[1] / (g[2] || 1) }); })); Object.values(IX).forEach(a => a.sort((x, y) => x.u - y.u));
        window.__pipiShop = n => IX[n] && IX[n].find(x => !x.lm) || null;
        const catG = n => SHOPCAT[n] || '其他', fu = u => u >= 10 || Number.isInteger(u) ? fmt(u) : String(+u.toFixed(2)), VS = ['全部村莊', ...new Set([...SHOPS.map(S => S[0]), ...NPCSVC.map(S => S[0])])], CT = ['全部', '武器', '防具', '藥水食物', '卷軸', '魔法書', '材料寶石', '其他'];
        const paintShop = force => { if (!sp.isConnected || (sp.offsetParent === null && !force)) return; const M = GM_getValue('market', null) || {}, sell = M.sell || {};
          const have = {}; for (let i = 1; i <= SLOTS; i++) [GM_getValue('bag' + i, null), GM_getValue('whInv' + i, null)].forEach(b => { if (b && b.items) for (const n in b.items) have[n] = (have[n] || 0) + (+b.items[n] || 0); });
          let body = '', tot = 0;
          if (smd === 'item') {
            let N = Object.keys(IX).filter(n => (sc === '全部' || catG(n) === sc) && (!sq || n.includes(sq)) && (st2 === '全部村莊' || IX[n].some(x => x.v === st2)));
            const lo = n => (st2 === '全部村莊' ? IX[n] : IX[n].filter(x => x.v === st2))[0];
            N.sort({ name: (a, b) => a.localeCompare(b, 'zh-Hant'), low: (a, b) => lo(a).u - lo(b).u, high: (a, b) => lo(b).u - lo(a).u, many: (a, b) => IX[b].length - IX[a].length }[ss]); tot = N.length;
            body = N.slice(0, lim('v3Shop', ['i', sc, st2, sq, ss].join('|'))).map(n => { const A = IX[n], b = lo(n), op = so2 === n, mk = sell[n], mx = A[A.length - 1].u;
              return `<div class="lr${op ? ' op' : ''}"><div class="lr-h" data-so="${esc(n)}">${ico(n)}<div class="m"><b>${esc(n)}</b><small>${esc(b.v)} ${esc(b.n)}${A.length > 1 ? `，共 ${A.length} 處有賣` : ''}</small></div><div class="r"><b style="color:#f2b04a">${fmt(b.p)}</b><small>${b.k > 1 ? `一組 ${b.k} 個` : b.lm ? '每週限購' : mx > b.u ? '最便宜' : '一個'}</small></div></div>${window.__pipiStrip ? window.__pipiStrip(n, { p: b.u, pre: mk ? mk[0] < b.u * .95 ? `<span class="tr9 d">交易所只要 ${fmt(mk[0])}</span>` : mk[0] > b.u * 1.05 ? `<span class="tr9 e">比交易所便宜</span>` : '' : '' }) : ''}
                ${op ? `<div class="lr-d"><dl>${A.map(x => `<dt>${esc(x.v)} ${esc(x.n)}</dt><dd>${fmt(x.p)}${x.k > 1 ? `（${x.k} 個一組，一個 ${fu(x.u)}）` : ''}</dd>`).join('')}${b.lm ? `<dt>限購</dt><dd>${esc(b.lm)}</dd>` : ''}<dt>交易所最低</dt><dd>${mk ? `${fmt(mk[0])}${mk[0] < b.u ? '，比商店便宜' : mk[0] > b.u ? '，商店比較便宜' : ''}` : '沒人在賣'}</dd><dt>5 隻共有</dt><dd>${fmt(have[n] || 0)} 個</dd></dl></div>` : ''}</div>`; }).join('');
          } else {
            const L = SHOPS.map((S, i) => ({ k: 's' + i, v: S[0], n: S[1], r: S[2], g: S[3] })).concat(NPCSVC.map((S, i) => ({ k: 'v' + i, v: S[0], n: S[1], r: S[2], tx: S[3] }))).filter(x => (st2 === '全部村莊' || x.v === st2) && (!sq || (x.v + x.n + x.r + (x.tx || '')).includes(sq) || (x.g || []).some(g => g[0].includes(sq)))); tot = L.length;
            body = L.slice(0, lim('v3Shop', ['n', st2, sq].join('|'))).map(x => { const op = so2 === x.k, g = sq && x.g && x.g.some(y => y[0].includes(sq)) ? x.g.filter(y => y[0].includes(sq)) : x.g;
              return `<div class="lr${op ? ' op' : ''}"><div class="lr-h" data-so="${x.k}"><div class="m"><b>${esc(x.n)}</b><small>${esc(x.v)}，${esc(x.r)}</small></div><div class="r"><b>${x.g ? x.g.length + ' 種' : ''}</b><small>${op ? '收起' : '點開看'}</small></div></div>${op ? `<div class="lr-d">${x.tx ? `<div style="line-height:1.7">${esc(x.tx).replace(/\n/g, '<br>')}</div>` : ''}${g ? `<dl>${g.map(y => `<dt>${esc(y[0])}${y[3] ? `<br><small style="color:#b39d7e">${esc(y[3])}</small>` : ''}</dt><dd>${fmt(y[1])}${y[2] > 1 ? `／${y[2]} 個` : ''}</dd>`).join('')}</dl>` : ''}</div>` : ''}</div>`; }).join('');
          }
          mh(sp).innerHTML = `<div class="kp two"><div><small>商店有賣的東西</small><b>${Object.keys(IX).length} 種</b></div><div><small>有賣東西的 NPC</small><b>${SHOPS.length} 個</b></div></div>
            <div class="v3-seg">${[['item', '用物品找'], ['npc', '用村莊和 NPC 找']].map(([k, t]) => `<button class="pb sm ${k === smd ? 'pri' : ''}" data-smd="${k}">${t}</button>`).join('')}</div>
            <div class="fl"><input class="v3-in" data-sq placeholder="${smd === 'item' ? '找物品名稱' : '找 NPC 或物品'}" value="${esc(sq)}"></div>
            <div class="fl"><select class="v3-in" data-sv>${VS.map(v => `<option ${v === st2 ? 'selected' : ''}>${v}</option>`).join('')}</select>${smd === 'item' ? `<select class="v3-in" data-ss>${[['name', '依名稱'], ['low', '便宜→貴'], ['high', '貴→便宜'], ['many', '最多地方賣']].map(([k, t]) => `<option value="${k}" ${k === ss ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}</div>
            ${smd === 'item' ? `<div class="v3-seg">${CT.map(c => `<button class="pb sm ${c === sc ? 'pri' : ''}" data-sc="${c}">${c}</button>`).join('')}</div>` : ''}
            ${body || '<div class="none">沒有找到</div>'}${moreB('v3Shop', tot)}<div class="hint">12/26 用十一姑（妖精）走過每個村莊和象牙塔 1～3 樓讀下來的，改版 3.4.788 後抽查 15 位商人價錢都沒變。奇岩賭狗場的商人跟奇岩村一樣。用材料製作的東西在「製作」頁。</div>`;
          sp.querySelectorAll('[data-smd]').forEach(b => b.onclick = () => { smd = b.dataset.smd; so2 = ''; paintShop(true); });
          sp.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { sc = b.dataset.sc; so2 = ''; paintShop(true); });
          sp.querySelector('[data-sv]').onchange = e => { st2 = e.target.value; paintShop(true); };
          { const e = sp.querySelector('[data-ss]'); if (e) e.onchange = () => { ss = e.value; paintShop(true); }; }
          const q = sp.querySelector('[data-sq]'); q.oninput = () => { sq = q.value.trim(); clearTimeout(q._t); q._t = _st(() => { const p = q.selectionStart; paintShop(true); const n = sp.querySelector('[data-sq]'); if (n !== q) { n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} } }, 350); };
          sp.querySelectorAll('[data-so]').forEach(d => d.onclick = () => { so2 = so2 === d.dataset.so ? '' : d.dataset.so; paintShop(true); }); };
        _fp.v3Shop = () => paintShop(true); }
      // ── 包月（ATS 通行證）福利 ──
      { const pv = document.createElement('div'); pv.id = 'v3Pass'; pv.className = 'pc-sec'; pv.style.margin = '12px 0'; pItems.appendChild(pv); let po = '';
        const SRC = { g: ['遊戲裡寫的', '#9be65c'], o: ['官方說的', '#3ff0dc'], p: ['玩家說的', '#f2b04a'] };
        const paintPass = () => { const ro = PASS.rows, uv = n => mktNet(n) || PASS.npc[n] || 0;
          const who = []; for (let i = 1; i <= SLOTS; i++) { const m = String((GM_getValue('st' + i, null) || {}).lv || '').match(/Lv\.(\d+)\s*(\S+)/); if (!m) continue; const lv = +m[1], elf = m[2] === '妖精', sec = elf ? '精靈餅乾' : '藍色藥水', G = { 紅色藥水: 0, [sec]: 0 }; for (let l = 1; l <= Math.min(60, lv); l++) { G['紅色藥水'] += 100; const r = ro.find(x => x[0] === l); if (r) G[r[1]] = (G[r[1]] || 0) + r[2]; else G[sec] += 10; } who.push({ i, lv, cl: m[2], G, w: Object.entries(G).reduce((a, [n, q]) => a + uv(n) * q, 0) }); }
          const row = (k, t, d, x) => `<div class="lr${po === k ? ' op' : ''}"><div class="lr-h" data-po="${k}"><div class="m"><b>${esc(t)}</b><small style="color:${SRC[x][1]}">${SRC[x][0]}</small></div><div class="r"><small>${po === k ? '收起' : '點開看'}</small></div></div>${po === k ? `<div class="lr-d" style="line-height:1.7">${esc(d).replace(/\n/g, '<br>')}</div>` : ''}</div>`;
          mh(pv).innerHTML = `<div class="kp two"><div><small>包月價錢</small><b>350 元／30 天</b></div><div><small>怎麼買</small><b>找官方客服</b></div></div>
            ${(() => { const L = [], cut = 0.9; for (let i = 1; i <= SLOTS; i++) { const d = GM_getValue('day' + i, null) || {}, k = Object.keys(d).filter(x => d[x] && d[x].m >= 1200 && d[x].mg > 0).sort().pop(); if (k) L.push([i, d[k].mg, d[k].m, k]); } if (!L.length) return '';
              const gi = (((GM_getValue('lineDig', null) || {}).trade || {}).groups || []).reduce((a, g) => a || (g.items || []).find(x => /^天幣/.test(x[0])), null), gm = gi && String(gi[1]).match(/(\d+)萬～(\d+)萬/), rt = gm ? (+gm[1] + +gm[2]) / 2 * 1e4 : 0, dl = x => x[1] / x[2] * 1440 * cut, tot = L.reduce((a, x) => a + dl(x), 0);
              return `<div class="v3-h">不包月會少多少（12/28 起）</div><div class="kp two"><div><small>${L.length} 隻一天少</small><b style="color:#ff9a85">${fmt(Math.round(tot))}</b></div><div><small>一個月少</small><b style="color:#ff9a85">${fmt(Math.round(tot * 30))}</b></div></div>${L.map(x => `<div class="lr${po === 'z' + x[0] ? ' op' : ''}"><div class="lr-h" data-po="z${x[0]}"><div class="m"><b>${esc(shortN(x[0]))}</b><small>打怪一天約 ${fmt(Math.round(dl(x) / cut))}</small></div><div class="r"><b style="color:#ff9a85">一天少 ${fmt(Math.round(dl(x)))}</b><small>${rt ? `一個月約值 ${fmt(Math.round(dl(x) * 30 / rt * 1000))} 元` : ''}</small></div></div>${po === 'z' + x[0] ? `<div class="lr-d"><dl><dt>用哪一天的紀錄</dt><dd>${esc(x[3])}</dd><dt>一個月少</dt><dd>${fmt(Math.round(dl(x) * 30))}</dd>${rt ? `<dt>1,000 元換</dt><dd>${fmt(rt)} 天幣</dd><dt>包月一個月</dt><dd>350 元</dd>` : ''}</dl></div>` : ''}</div>`).join('')}<div class="hint">用最近一天的打怪天幣推估，換算用交易群的賣價。幣值每天在變，只當參考。</div>`; })()}
            <div class="v3-h">多了什麼好處</div>${PASS.perk.map((r, i) => row('a' + i, r[0], r[1], r[2])).join('')}
            <div class="v3-h">可以多買什麼</div>${PASS.buy.map((r, i) => row('b' + i, r[0], r[1], r[2])).join('')}
            <div class="v3-h">現在開通，馬上能領</div>${who.map(w => `<div class="lr${po === 'w' + w.i ? ' op' : ''}"><div class="lr-h" data-po="w${w.i}"><div class="m"><b>${esc(shortN(w.i))}</b><small>${w.lv} 級 ${esc(w.cl)}</small></div><div class="r"><b style="color:#f2b04a">${fmt(w.w)}</b><small>約值天幣</small></div></div>${po === 'w' + w.i ? `<div class="lr-d"><dl>${Object.entries(w.G).map(([n, q]) => `<dt>${esc(n)}</dt><dd>${fmt(q)} 個</dd>`).join('')}</dl></div>` : ''}</div>`).join('') || '<div class="none">還沒讀到角色等級</div>'}
            <div class="hint">依現在的等級把 1 級到目前等級的獎勵加起來，再乘上交易所行情（扣稅）或商店價，是推估值。</div>
            <div class="v3-h">每一級的獎勵</div><div class="lr"><div class="lr-d" style="display:block"><dl><dt>1 到 60 級，每一級</dt><dd>紅色藥水 100 個</dd><dt>妖精每一級再加</dt><dd>精靈餅乾 10 個</dd><dt>法師每一級再加</dt><dd>藍色藥水 10 個</dd>${ro.map(r => `<dt style="color:#f2b04a">${r[0]} 級改成</dt><dd>${esc(r[1])} ${r[2]} 個</dd>`).join('')}</dl></div></div>
            <div class="hint">${esc(PASS.note)}</div>`;
          pv.querySelectorAll('[data-po]').forEach(d => d.onclick = () => { po = po === d.dataset.po ? '' : d.dataset.po; paintPass(); }); };
        _fp.v3Pass = () => { if (pv.offsetParent) paintPass(); }; }
      // ── 沙漏羽毛：每天自動吃、存量、離想換的東西還差多少 ──
      { const sv = document.createElement('div'); sv.id = 'v3Sand'; sv.className = 'pc-sec'; sv.style.margin = '12px 0'; pItems.appendChild(sv); let sl = 0, sk = '羽毛', ss = 'low', sq = '';
        const FE = [['守護戒指', 210, '防禦 -1；和項鍊、皮帶湊滿 3 件再 -1'], ['守護項鍊', 270, '防禦 -1；和戒指、皮帶湊滿 3 件再 -1'], ['守護皮帶', 320, '負重 +400；和戒指、項鍊湊滿 3 件防禦 -1'], ['守護耳環', 380, '防禦 -1，沒有套裝'], ['抗魔戒指', 320, '魔法防禦 +5；和項鍊、皮帶湊滿 3 件再 +5'], ['抗魔項鍊', 350, '魔法防禦 +5；和戒指、皮帶湊滿 3 件再 +5'], ['抗魔皮帶', 320, '負重 +400；和戒指、項鍊湊滿 3 件魔法防禦 +5'], ['抗魔耳環', 380, '魔法防禦 +5，沒有套裝'], ['多羅皮帶', 160, '負重 +500'], ['精神腰帶', 160, '魔力上限 +50']], ES = [['矮人的齒輪(1小時)', 15, ''], ['說話之島的回憶', 300, ''], ['遺忘之島的回憶', 300, ''], ['體力戒指', 480, '防禦 -1、體力上限 +20'], ['特里亞的回憶', 500, ''], ['體力皮帶', 550, '體力上限 +10、負重 +500']];
        const hm = t => new Date(t).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }), tdy = () => new Date().toDateString(); let st0 = 'def';
        const paintSand = () => { const C = sandCfg(), B = sandBudget(C), now = Date.now(), I = i => { const g = GM_getValue('bag' + i, null) || {}, b = g.items || {}, r = GM_getValue('sand' + i, null) || {}, td = r.d === tdy(), c = C[i], h = b['畢克斯的沙漏'] || 0, x = b['畢克斯的沙漏箱'] || 0; return { ...c, i, m: B.max[i] || 0, cn: B.can[i] || 0, al: B.al[i], av: B.avg[i] || 0, ic: B.incs[i] || 0, n: td ? r.n || 0 : 0, bn: td ? r.buy || 0 : 0, u: r.until || 0, err: td && r.err, stop: r.stop === tdy(), stock: h + x * 3, f: b['畢克斯的羽毛'] || 0, e: b['畢克斯的精髓'] || 0, bt: g.t, gd: num((GM_getValue('st' + i, null) || {}).gold || '0') }; };
          const A = [1, 2, 3, 4, 5].map(I), say = a => !a.on ? '沒有開' : a.err ? '⚠ ' + a.err : a.u > now ? '累積中，到 ' + hm(a.u) + (new Date(a.u).toDateString() !== tdy() ? '（明天）' : '') : a.m > a.n ? (a.stock ? '等這一組掛機時就會吃' : !a.buy ? '沒有沙漏了，而且這一隻沒開自動買箱' : a.stop ? '沒有沙漏了；今天買箱子出過錯，不再自動買' : a.cn < 1 ? '沒有沙漏了；買箱額度還差 ' + fmt(Math.max(0, SAND_PRICE - (a.al || 0))) + '，半夜 12 點加額度後再買' : a.gd < SAND_PRICE + SAND_LEFT ? '沒有沙漏了；天幣要滿 ' + (SAND_PRICE + SAND_LEFT).toLocaleString() + ' 才會自動買 1 箱，現在 ' + a.gd.toLocaleString() : '沒有沙漏了，天幣夠，等一下會自動去買 1 箱') : a.n ? '今天吃完了' : '還沒吃：買箱額度還差 ' + fmt(Math.max(0, SAND_PRICE - (a.al || 0))) + '，半夜 12 點加額度後再買';
          const put = f => { const c = sandCfg(); f(c); GM_setValue('sandCfg', c); paintSand(); }, seg = (L, cur, at) => `<div class="v3-seg">${L.map(([k, t]) => `<button class="pb sm ${String(k) === String(cur) ? 'pri' : ''}" data-${at}="${k}">${t}</button>`).join('')}</div>`, same = k => { const v = A.map(a => String(a[k])); return v.every(x => x === v[0]) ? v[0] : ''; };
          const amt = a => a.auto ? 'auto' : String(a.max), AM = [['auto', '照收入自動算'], ['10', '固定吃 10 個'], ['11', '固定吃 11 個']], tg = (at, v, on, t) => `<button class="w1t ${on ? 'on' : ''}" data-${at}="${v}" role="switch" aria-checked="${!!on}" aria-label="${esc(t)}"><i></i></button>`, sw = (t, d, on, at) => `<div class="w1s"><div class="m"><b>${t}</b><small>${esc(d)}</small></div>${tg(at, '', on, t)}</div>`, cnt = k => A.filter(a => a[k]).length, five = n => n === 5 ? '五隻都開著' : n ? `${n} 隻開著` : '五隻都沒開';
          let h = `<div class="v3-seg w6" style="--c:6"><button class="pb sm ${sl === 0 ? 'pri' : ''}" data-sl="0">五隻</button>${A.map(x => `<button class="pb sm ${x.i === sl ? 'pri' : ''}" data-sl="${x.i}">${esc(shortN3(x.i))}</button>`).join('')}</div>`;
          if (!sl) {
            const R = A.slice().sort((a, b) => st0 === 'f' ? b.f - a.f : st0 === 's' ? b.stock - a.stock : st0 === 'g' ? b.gd - a.gd : a.i - b.i), am = A.every(a => amt(a) === amt(A[0])) ? amt(A[0]) : '';
            h += `<div class="kp two"><div><small>五隻一天賺</small><b>${fmt(B.inc)}</b></div><div><small>買箱子一天花</small><b>${fmt(B.cost)}</b></div><div><small>一天還能存</small><b style="color:${B.save > 0 ? '#9be65c' : '#ff9a85'}">${fmt(B.save)}</b></div><div><small>有開自動吃的</small><b>${B.on} 隻</b></div></div>
              <div class="v3-h">五隻一起改</div><div class="w1s"><div class="m"><b>自動吃沙漏</b><small>${five(cnt('on'))}</small></div>${tg('ao', cnt('on') === 5 ? 0 : 1, cnt('on') === 5, '五隻自動吃沙漏')}</div><div class="w1s"><div class="m"><b>沒有了就自動買箱</b><small>${five(cnt('buy'))}，一箱 ${fmt(SAND_PRICE)}</small></div>${tg('ab', cnt('buy') === 5 ? 0 : 1, cnt('buy') === 5, '五隻自動買箱')}</div>
              <div class="w1n"><span>一天吃多少</span><select class="v3-in" data-am2 style="width:164px">${am ? '' : '<option value="" selected>每隻不一樣</option>'}${AM.map(([k, t]) => `<option value="${k}" ${k === am ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
              <div class="v3-h">賺的錢至少存多少</div><div class="v3-seg w6" style="--c:3">${[[30, '三成'], [50, '一半'], [70, '七成']].map(([k, t]) => `<button class="pb sm ${k === +C.keep ? 'pri' : ''}" data-kp="${k}">${t}</button>`).join('')}</div>
              <div class="hint">每隻各算各的，剩下的才拿去買箱子，沒花完留到隔天。固定吃 10 或 11 個的不受這裡限制。</div>
              <div class="v3-h">每隻的狀況</div><div class="fl"><select class="v3-in" data-s0>${[['def', '依角色順序'], ['f', '羽毛多→少'], ['s', '存貨多→少'], ['g', '天幣多→少']].map(([k, t]) => `<option value="${k}" ${k === st0 ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
              ${R.map(a => `<div class="lr"><div class="lr-h" data-sl="${a.i}"><div class="m"><b>${esc(shortN(a.i))}</b><small>${esc(say(a))}<br>羽毛 ${fmt(a.f)} 根，存貨 ${a.stock} 個${a.on ? (a.auto ? `，今天還能買 ${a.cn} 箱` : `，固定吃 ${a.max} 個`) : ''}</small></div><div class="r">${tg('o1', a.i, a.on, shortN3(a.i) + '自動吃')}</div></div></div>`).join('')}<div class="hint">點角色可以看詳細和單獨設定。</div>`;
          } else {
            const a = A[sl - 1], per = Math.min(108, Math.round(a.av * 10)), G = (sk === '羽毛' ? FE : ES).filter(x => !sq || x[0].includes(sq)).sort((p, q) => ss === 'low' ? p[1] - q[1] : ss === 'high' ? q[1] - p[1] : p[0].localeCompare(q[0], 'zh-TW')), have = sk === '羽毛' ? a.f : a.e, rate = sk === '羽毛' ? 10 : 6;
            h += `<div class="kp two"><div><small>身上羽毛</small><b>${fmt(a.f)} 根</b></div><div><small>身上精髓</small><b>${fmt(a.e)} 個</b></div><div><small>今天吃了</small><b>${a.n} 個沙漏</b></div><div><small>還有存貨</small><b>${a.stock} 個沙漏</b></div></div>
              ${sw('每天自動吃沙漏', say(a), a.on, 'on')}${sw('不夠時自動去買', a.stop ? '今天買失敗，明天再試' : a.buy ? `今天自動買了 ${a.bn} 箱` : '只會通知你', a.buy, 'by')}
              <div class="v3-h">一天吃多少</div>${seg(AM, amt(a), 'md')}
              <div class="hint">${a.on ? (a.auto ? `今天最多吃到 ${a.m} 個（已吃 ${a.n}），還能買 ${a.cn} 箱。買箱額度現在 ${fmt(a.al || 0)}，每天加 ${fmt(Math.round(a.ic * (100 - C.keep) / 100))}（自己一天賺 ${fmt(a.ic)} 的 ${100 - C.keep}%），沒用完留到隔天。` : `固定每天吃 ${a.max} 個，約 ${+(a.max / 3).toFixed(1)} 箱 ${fmt(Math.round(a.max / 3 * SAND_PRICE))}，用自己身上的錢買。`) : ''}身上 ${fmt(a.gd)} 天幣，留 20 萬買補給後，買得起 ${Math.max(0, Math.floor((a.gd - SAND_LEFT) / SAND_PRICE))} 箱；不夠就等自己賺夠再買，每小時看一次。不用進網咖地監，在哪裡掛機都會累積。</div>
              <div class="v3-h">離想換的東西還差多少</div>${seg([['羽毛', '用羽毛換'], ['精髓', '用精髓換']], sk, 'sk')}
              <div class="fl"><input class="v3-in" data-sq placeholder="找物品名稱" value="${esc(sq)}"><select class="v3-in" data-ss>${[['low', '便宜→貴'], ['high', '貴→便宜'], ['name', '依名稱']].map(([k, t]) => `<option value="${k}" ${k === ss ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
              ${G.map(([n, q, ef]) => { const d = Math.max(0, q - have), day = sk === '羽毛' ? per : Math.round(a.av * 6), sg = Math.ceil(Math.max(0, d - Math.floor(Math.max(0, a.u - now) / (sk === '羽毛' ? 360000 : 600000))) / rate), bx = Math.max(0, Math.ceil((sg - a.stock) / 3)); return `<div class="lr"><div class="lr-h" style="cursor:default"><div class="m"><b>${esc(n)}</b><small>${ef ? esc(ef) + '<br>' : ''}要 ${q} ${sk === '羽毛' ? '根' : '個'}${d && day ? `，約 ${Math.ceil(d / day)} 天` : ''}</small></div><div class="r"><b style="color:${d ? '#f2b04a' : '#9be65c'}">${d ? '還差 ' + d : '可以換了'}</b><small>${d ? (bx ? `再買 ${bx} 箱` : '現有沙漏就夠') : '奇岩村皮賽爾'}</small></div></div></div>`; }).join('') || '<div class="none">沒有找到</div>'}
              <div class="hint">背包資料 ${a.bt ? hm(a.bt) + ' 讀的' : '還沒讀到'}，約 30 分鐘更新一次。羽毛換的東西每樣每天限 1 件。</div>`;
          }
          mh(sv).innerHTML = h; const on = (at, f) => sv.querySelectorAll(`[data-${at}]`).forEach(b => b.onclick = e => { e.stopPropagation(); f(b.getAttribute('data-' + at)); }), all = f => put(c => [1, 2, 3, 4, 5].forEach(i => f(c[i]))), setA = (x, v) => { x.auto = v === 'auto' ? 1 : 0; if (v !== 'auto') x.max = +v; };
          on('sl', v => { sl = +v; paintSand(); }); { const s = sv.querySelector('[data-am2]'); if (s) s.onchange = e => { const v = e.target.value; e.target.blur(); if (v) all(x => setA(x, v)); }; } on('kp', v => put(c => { c.keep = +v; })); on('ao', v => all(x => { x.on = v === '1'; })); on('ab', v => all(x => { x.buy = v === '1'; })); on('am', v => all(x => setA(x, v))); on('o1', v => put(c => { c[v].on = !c[v].on; }));
          on('on', () => put(c => { c[sl].on = !c[sl].on; })); on('by', () => put(c => { c[sl].buy = !c[sl].buy; })); on('md', v => put(c => setA(c[sl], v))); on('sk', v => { sk = v; paintSand(); });
          const s0 = sv.querySelector('[data-s0]'); if (s0) s0.onchange = e => { st0 = e.target.value; paintSand(); }; const s1 = sv.querySelector('[data-ss]'); if (s1) s1.onchange = e => { ss = e.target.value; paintSand(); };
          const q = sv.querySelector('[data-sq]'); if (q) q.oninput = () => { sq = q.value.trim(); clearTimeout(q._t); q._t = _st(paintSand, 350); }; };
        _fp.v3Sand = () => { if (sv.offsetParent) paintSand(); }; }
      // ── 衝裝試算：衝到 +N 平均要花多少、交易所開價合不合理 ──
      { const en = document.createElement('div'); en.id = 'v3Ench'; en.className = 'pc-sec'; en.style.margin = '12px 0'; pCraft.appendChild(en);
        let em = localStorage.getItem('pipiEnM') || 'mkt', eo = '', eq = '', es = 'cheap', C = Object.assign({ n: '大馬士革刀', k: 'w', base: '', to: 9 }, (() => { try { return JSON.parse(localStorage.getItem('pipiEnC') || '{}'); } catch (e) { return {}; } })());
        const UB = () => { try { return JSON.parse(localStorage.getItem('pipiEnB') || '{}') || {}; } catch (e) { return {}; } };
        const KIND = { w: ['武器，+6 以前不會爆', 6], a: ['防具，+4 以前不會爆', 4], e: ['防具，+6 以前不會爆', 6], w0: ['武器，+0 就會爆', 0], a0: ['防具，+0 就會爆', 0], j: ['飾品，+0 就會爆', 0] };
        // 官方資料站 3.4.790 的逐級機率。回傳 [跳 1 級, 跳 2 級, 跳 3 級, 沒變化]，其餘就是裝備消失
        const EA = [.25, .25, .25, .25, .25, .2, .1667, .125, .1111, .1, .0909, .0833], EJ = [.5, .4, .3, .2];
        const ER = (k, n, bl) => { const sf = KIND[k][1]; if (n >= (k === 'j' ? 10 : 12)) return null; if (k === 'j') { const p = EJ[n] || .1; return bl && n < 4 ? [p * 2 / 3, p / 3, 0, 0] : [p, 0, 0, 0]; }
          if (n < sf) { if (!bl) return [1, 0, 0, 0]; if (k === 'w') return n < 4 ? [1 / 3, 1 / 3, 1 / 3, 0] : n === 4 ? [1 / 3, 2 / 3, 0, 0] : [2 / 3, 1 / 3, 0, 0]; if (k === 'e') return n < 4 ? [1 / 3, 1 / 3, 1 / 3, 0] : [.5, .5, 0, 0]; return n < 2 ? [1 / 3, 1 / 3, 1 / 3, 0] : n === 2 ? [1 / 3, 2 / 3, 0, 0] : [.75, .25, 0, 0]; }
          if (k[0] === 'w') return n < 9 ? [.33, 0, 0, 0] : bl ? [.03, 0, 0, .47] : [.018, 0, 0, .412]; if (bl && k === 'a' && n === 4) return [.125, .125, 0, 0]; if (bl && k === 'a' && n === 5) return [.1, .1, 0, 0]; return [EA[n], 0, 0, 0]; };
        const JEWEL = /戒指|項鍊|耳環|皮帶|腰帶/, WEAP = /劍|刀|弓|魔法杖|魔杖|矛|斧|匕首|槍|戟|錘|木棒|吉薩|法丘|破壞者|亞連|巴迪須|帕提森|弗萊爾|歐西斯匕首|鋼爪|鐵手甲|暗殺軍王之痕|魔獸軍王之爪|死亡之指/;
        const kindOf = n => /冰涼|象牙塔/.test(n) ? '' : JEWEL.test(n) ? 'j' : /^(潘的角|惡魔魔杖|巴風特魔杖|巴列斯魔杖)$/.test(n) ? 'w0' : /^骷髏(頭盔|盾牌|盔甲)$|^[水地火風]龍鱗盔甲$/.test(n) ? 'a0' : /^(精靈(皮盔|斗篷|盾牌|護胸金屬板|金屬盔甲|鏈甲|敏捷頭盔|體質頭盔|T恤)|艾爾穆的祝福|紅騎士(頭巾|盾牌)|幻象眼魔的心眼)$/.test(n) ? 'e' : WEAP.test(n) && !/水晶球/.test(n) ? 'w' : 'a';
        const shopLo = n => { let b = 0; SHOPS.forEach(S => S[3].forEach(g => { if (g[0] === n) { const u = g[1] / (g[2] || 1); if (!b || u < b) b = u; } })); return b; };
        let _mk = null, _mkT = 0; const mkG = () => { if (!_mk || Date.now() - _mkT > 5000) { _mk = GM_getValue('market', null) || {}; _mkT = Date.now(); } return _mk; }, _sl = new Map();   /* 行情整份很大，5 秒內重複用同一份 */
        const buyLo = n => { const M = mkG(), a = shopLo(n), b = ((M.sell || {})[n] || [0])[0]; return a && b ? Math.min(a, b) : a || b; };
        const matCost = (n, d) => { let c = buyLo(n) || 0; if (d > 0) CRAFTS.filter(r => r[2] === n).forEach(r => { let t = r[6] || 0; for (const [m, q] of r[5]) { const p = matCost(m, d - 1); if (!p) return; t += p * q; } t /= r[3]; if (!c || t < c) c = t; }); return c; };
        const baseOf = n => { const u = +UB()[n]; if (u > 0) return [u, '你填的']; const M = mkG(), a = shopLo(n), b = ((M.sell || {})[n] || [0])[0], c = []; if (a) c.push([a, '商店價']); if (b) c.push([b, '交易所最低']);
          CRAFTS.filter(r => r[2] === n).forEach(r => { let t = r[6] || 0; for (const [m, q] of r[5]) { const p = matCost(m, 3); if (!p) return; t += p * q; } c.push([t / r[3], '自己製作的材料錢']); }); return c.sort((x, y) => x[0] - y[0])[0] || null; };
        const scr = (k, bl) => { const n = k[0] === 'w' ? '對武器施法的卷軸' : k === 'j' ? '對飾品施法的卷軸' : '對盔甲施法的卷軸'; return bl ? buyLo('祝福的' + n) || buyLo('祝福的 ' + n) : buyLo(n); };
        const rate = (k, n) => { const e = ER(k, n); return e ? e[0] + e[1] + e[2] : 0; };
        // 平均成本：失敗就爆掉重來，所以「做到 +n+1」＝（做到 +n 的成本＋一張卷軸）÷ 成功率
        // 從 +0 做到 +t 以上的平均花費：爆掉就再買一件重來；沒變化只多花一張卷軸；祝福卷軸可能一次跳好幾級
        const calc = (k, base, to, bl) => { const c = scr(k, bl), R = []; if (!c) return null; let K = base, P = 1; for (let t = 1; t <= to; t++) { const a = [], b = [], q = []; for (let n = t + 2; n >= t; n--) { a[n] = 0; b[n] = 0; q[n] = 1; }
            for (let n = t - 1; n >= 0; n--) { const e = ER(k, n, bl); if (!e) return null; const up = [n + 1, n + 2, n + 3], d = 1 - e[3], ko = Math.max(0, d - e[0] - e[1] - e[2]); a[n] = (c + ko * base + up.reduce((s, m, i) => s + e[i] * a[m], 0)) / d; b[n] = (ko + up.reduce((s, m, i) => s + e[i] * b[m], 0)) / d; q[n] = up.reduce((s, m, i) => s + e[i] * q[m], 0) / d; }
            K = base + a[0] / (1 - b[0]); P = q[0]; const e = ER(k, t - 1, bl); R.push([t, e[0] + e[1] + e[2], K, P]); } return { cost: K, P, R, c }; };
        const need = P => P >= 1 ? 1 : Math.ceil(Math.log(0.1) / Math.log(1 - P)), pc = p => p >= 1 ? '100%' : (p * 100 >= 10 ? (p * 100).toFixed(1).replace(/\.0$/, '') : (p * 100).toFixed(2)) + '%';
        const table = r => `<dl>${r.R.map(x => `<dt>衝到 +${x[0]}，這一下成功率 ${pc(x[1])}</dt><dd>平均共花 ${fmt(x[2])}</dd>`).join('')}<dt>從頭一次衝到底的機率</dt><dd>${pc(r.P)}</dd><dt>要有九成把握，準備</dt><dd>${need(r.P)} 件來衝</dd></dl>`;
        const paintEnch = force => { if (!en.isConnected || (en.offsetParent === null && !force)) return; const M = GM_getValue('market', null) || {}, sell = M.sell || {}, buy = M.buy || {}; let h = '', sum = 0;
          if (em === 'mkt') {
            let L = [...new Set([...Object.keys(sell), ...Object.keys(buy)])].map(n => { const m = n.match(/^\+(\d+) (.+)$/); if (!m || (eq && !n.includes(eq))) return null; const k = kindOf(m[2]), ask = (sell[n] || [0])[0], bid = (buy[n] || [0])[0], b = k ? baseOf(m[2]) : null, r = b ? calc(k, b[0], +m[1]) : null; return { n, b, k, nm: m[2], lv: +m[1], ask, bid, r, x: r && ask ? ask / r.cost : null }; }).filter(Boolean);
            const v = o => !o.k ? ['不能算', '#b39d7e', '機率不明'] : !o.b ? ['沒有底價', '#b39d7e', '點開填'] : !o.r ? ['不能算', '#b39d7e', '機率不明'] : !o.ask ? ['只有人收', '#3ff0dc', ''] : o.x < 0.85 ? ['便宜', '#9be65c', '自己衝要更多'] : o.x <= 1.2 ? ['合理', '#f2b04a', '跟自己衝差不多'] : ['偏貴', '#ff9a85', `是成本的 ${o.x >= 10 ? Math.round(o.x) : o.x.toFixed(1)} 倍`];
            const rk = o => o.x == null ? 1e9 : o.x; L.sort({ cheap: (a, b) => rk(a) - rk(b), dear: (a, b) => (b.x || 0) - (a.x || 0), low: (a, b) => (a.ask || 1e12) - (b.ask || 1e12), lv: (a, b) => b.lv - a.lv }[es]); sum = L.length;
            h = `<div class="fl"><input class="v3-in" data-eq placeholder="找裝備名稱" value="${esc(eq)}"><select class="v3-in" data-es2>${[['cheap', '最便宜在前'], ['dear', '最貴在前'], ['low', '開價低→高'], ['lv', '強化高→低']].map(([k, t]) => `<option value="${k}" ${k === es ? 'selected' : ''}>${t}</option>`).join('')}</select></div>` + (L.slice(0, lim('v3Ench', [em, eq, es].join('|'))).map(o => { const w = v(o), op = eo === o.n; return `<div class="lr${op ? ' op' : ''}"><div class="lr-h" data-eo="${esc(o.n)}">${ico(o.nm)}<div class="m"><b>${esc(o.n)}</b><small>${(w4 => (o.ask ? '開價 ' + w4(o.ask) : '有人收 ' + w4(o.bid)) + (o.r ? '<br>自己衝平均 ' + w4(o.r.cost) : ''))(v => v >= 1e8 ? Math.round(v / 1e6) / 100 + ' 億' : v >= 1e4 ? fmt(Math.round(v / 1e3) / 10) + ' 萬' : fmt(v))}</small></div><div class="r"><b style="color:${w[1]}">${w[0]}</b><small>${w[2]}</small></div></div>${window.__pipiStrip ? window.__pipiStrip(o.n, { p: o.ask || o.bid }) : ''}
              ${op ? `<div class="lr-d">${o.k ? `<div class="fl"><input class="v3-in" type="number" inputmode="numeric" data-eb="${esc(o.nm)}" placeholder="+0 的價錢" value="${o.b ? Math.round(o.b[0]) : ''}"><button class="pb" data-ebs>改底價</button></div><div class="hint">${o.b ? `+0 的底價用${o.b[1]} ${fmt(o.b[0])}` : '商店和交易所都沒有 +0 的價錢，填一個就能算'}，卷軸一張 ${fmt(scr(o.k))}，${KIND[o.k][0]}。</div>` : `<div class="hint">這件的強化規則不一樣，不亂算。</div>`}${o.r ? table(o.r) + `<dl>${o.ask ? `<dt>現在最低開價</dt><dd>${fmt(o.ask)}</dd>` : ''}${o.bid ? `<dt>有人收購</dt><dd>${fmt(o.bid)}，扣稅拿 ${fmt(o.bid * 0.9)}</dd><dt>自己衝來賣給他，平均</dt><dd style="color:${o.bid * 0.9 > o.r.cost ? '#9be65c' : '#ff9a85'}">${o.bid * 0.9 > o.r.cost ? '賺 ' : '賠 '}${fmt(Math.abs(o.bid * 0.9 - o.r.cost))}</dd>` : ''}<dt>合理價範圍</dt><dd>${fmt(o.r.cost * 0.85)} 到 ${fmt(o.r.cost * 1.2)}</dd></dl>` : ''}</div>` : ''}</div>`; }).join('') || '<div class="none">交易所現在沒有衝過的裝備</div>') + moreB('v3Ench', sum) + '<div class="hint">「便宜」是比自己衝的平均花費低 15% 以上，「偏貴」是高 20% 以上。開價是別人想賣的價錢，不代表真的有成交。</div>';
          } else if (em === 'mine') {
            const L = []; for (let i = 1; i <= SLOTS; i++) ((GM_getValue('bag' + i, null) || {}).L || []).forEach(x => { if (!x[4]) return; const t = String(x[2] || x[1]), m = t.match(/^\+(\d+) (.+)$/), lv = m ? +m[1] : 0, nm = m ? m[2] : t, k = kindOf(nm); if (!k || x[5] !== '裝備') return; const p = rate(k, lv), c = scr(k), b = baseOf(nm), now = b ? calc(k, b[0], lv) || (lv ? null : { cost: b[0] }) : null, nx = b && p ? calc(k, b[0], lv + 1) : null, mk = n => { const a = (sell[n] || [0])[0]; return a; }; L.push({ i, id: i + '_' + x[0], nm, lv, k, p, c, b, now, nx, ask: mk(`+${lv + 1} ${nm}`) }); });
            sum = L.length; L.sort((a, b) => b.p - a.p || a.i - b.i);
            h = (L.slice(0, lim('v3Ench', em, 30)).map(o => { const op = eo === o.id, sf = o.p >= 1, un = !o.p, lo = o.now ? o.now.cost : 0; return `<div class="lr${op ? ' op' : ''}"><div class="lr-h" data-eo="${o.id}">${ico(o.nm)}<div class="m"><b>+${o.lv} ${esc(o.nm)}</b><small>${esc(shortN(o.i))} 穿著</small></div><div class="r"><b style="color:${sf ? '#9be65c' : '#ff9a85'}">${un ? '不明' : pc(o.p)}</b><small>${sf ? '不會爆，可以衝' : `衝 +${o.lv + 1} 成功率`}</small></div></div>
              ${op ? `<div class="lr-d"><dl><dt>一張卷軸</dt><dd>${fmt(o.c)}</dd>${sf ? '' : `<dt>失敗會怎樣</dt><dd>裝備消失</dd><dt>爆掉重做一件 +${o.lv}</dt><dd>${lo ? '約 ' + fmt(lo) : '沒有底價，不能算'}</dd>`}${o.nx && !sf ? `<dt>衝到 +${o.lv + 1} 平均共花</dt><dd>${fmt(o.nx.cost)}</dd>` : ''}${o.ask ? `<dt>直接買 +${o.lv + 1}，最低</dt><dd>${fmt(o.ask)}</dd>${o.nx ? `<dt>哪個划算</dt><dd>${o.ask < o.nx.cost ? '直接買' : '備用品慢慢衝'}</dd>` : ''}` : sf ? '' : `<dt>交易所的 +${o.lv + 1}</dt><dd>現在沒人在賣</dd>`}</dl>${sf ? '' : '<div class="hint">不要拿身上這件去衝，另外準備一件，成功再換上。</div>'}</div>` : ''}</div>`; }).join('') || '<div class="none">還沒讀到身上的裝備</div>') + moreB('v3Ench', sum) + '<div class="hint">成功率是照遊戲「查詢」畫面的機率算的。</div>';
          } else {
            const b = +C.base > 0 ? [+C.base, '你填的'] : baseOf(C.n), r = b ? calc(C.k, b[0], +C.to, C.bl) : null, mx = C.k === 'j' ? 10 : 12, sp = scr(C.k, C.bl);
            h = `<div class="fl"><input class="v3-in" data-cn placeholder="裝備名稱" value="${esc(C.n)}"><input class="v3-in" type="number" inputmode="numeric" data-cb placeholder="${b ? '底價 ' + fmt(b[0]) : '+0 的價錢'}" value="${esc(C.base)}"></div><div class="fl"><select class="v3-in" data-ck>${Object.entries(KIND).map(([k, t]) => `<option value="${k}" ${k === C.k ? 'selected' : ''}>${t[0]}</option>`).join('')}</select></div><div class="fl"><select class="v3-in" data-cw><option value="">用普通卷軸</option><option value="1" ${C.bl ? 'selected' : ''}>用祝福卷軸（可能一次跳 2 到 3 級）</option></select></div><div class="fl"><select class="v3-in" data-ct>${Array.from({ length: mx }, (_, i) => i + 1).map(n => `<option value="${n}" ${n === +C.to ? 'selected' : ''}>要衝到 +${n}</option>`).join('')}</select></div>
              ${r ? `<div class="kp two"><div><small>平均總共要花</small><b style="color:#f2b04a">${fmt(r.cost)}</b></div><div><small>賣多少才不賠（扣稅後）</small><b>${fmt(r.cost / 0.9)}</b></div></div><div class="lr"><div class="lr-d" style="display:block">${table(r)}</div></div><div class="hint">+0 底價用${b[1]} ${fmt(b[0])}，卷軸一張 ${fmt(r.c)}。</div>` : `<div class="none">${!b ? '找不到這件的 +0 價錢，請自己填' : !sp ? '商店和交易所現在都沒有這種卷軸的價錢' : '這個等級不能衝'}</div>`}`;
          }
          mh(en).innerHTML = `<div class="v3-seg">${[['mkt', '開價合不合理'], ['mine', '我的裝備'], ['calc', '自己試算']].map(([k, t]) => `<button class="pb sm ${k === em ? 'pri' : ''}" data-em="${k}">${t}</button>`).join('')}</div>${h}
            <div class="hint">機率用官方資料站的逐級表：武器 +6 到 +8 每次 33%，+9 以上只有 1.8%（另外 41.2% 沒變化）；飾品從 +0 就會爆，依序是 50%、40%、30%、20%，之後 10%。「平均」是衝很多件才會接近的數字，只衝一兩件多半是賠光。開價比較用普通卷軸算；冰涼武器和象牙塔裝備規則不同，不列入。</div>`;
          const re = () => { eo = ''; paintEnch(true); }, on = (s, e, f) => en.querySelectorAll(s).forEach(x => x[e] = () => f(x)), sc = () => localStorage.setItem('pipiEnC', JSON.stringify(C));
          on('[data-em]', 'onclick', x => { em = x.dataset.em; localStorage.setItem('pipiEnM', em); re(); }); on('[data-eo]', 'onclick', x => { eo = eo === x.dataset.eo ? '' : x.dataset.eo; paintEnch(true); }); on('[data-es2]', 'onchange', x => { es = x.value; re(); });
          on('[data-ebs]', 'onclick', x => { const i = x.parentElement.querySelector('[data-eb]'), u = UB(), v = Math.round(+i.value); if (v > 0) u[i.dataset.eb] = v; else delete u[i.dataset.eb]; localStorage.setItem('pipiEnB', JSON.stringify(u)); toast('已改底價'); paintEnch(true); });
          on('[data-eq]', 'oninput', q => { eq = q.value.trim(); clearTimeout(q._t); q._t = _st(() => paintEnch(true), 350); });
          on('[data-cn]', 'onchange', x => { C.n = x.value.trim(); C.base = ''; const k = kindOf(C.n); if (k) C.k = k; sc(); paintEnch(true); }); on('[data-cb]', 'onchange', x => { C.base = x.value; sc(); paintEnch(true); }); on('[data-ck]', 'onchange', x => { C.k = x.value; if (C.k === 'j' && +C.to > 10) C.to = 10; sc(); paintEnch(true); }); on('[data-cw]', 'onchange', x => { C.bl = x.value; sc(); paintEnch(true); }); on('[data-ct]', 'onchange', x => { C.to = +x.value; sc(); paintEnch(true); }); };
        _fp.v3Ench = () => paintEnch(true); }

      // ── 掉落查詢（怪物／物品／地圖／製作，原本的查詢頁直接搬進來） ──
      { const DB = 'https://raw.githubusercontent.com/xsos32-design/pipi-script/main/db/';
        const dbChars = () => Array.from({ length: SLOTS }, (_, k) => { const st = GM_getValue('st' + (k + 1), null) || {}, cl = String(st.lv || '').match(/妖精|法師|騎士|王族|君主/); return { n: shortN3(k + 1), z: st.zone || '', home: GM_getValue('home' + (k + 1), ''), ac: GM_getValue('ac' + (k + 1), null), cls: cl ? cl[0] : '' }; });
        let dbOf = '';   // 打開查資料前原本的捲動設定，關掉時還原（從角色詳細頁打開時底下那頁還開著）
        const openDb = async zone => { zone = typeof zone === 'string' ? zone : null; let o = document.getElementById('v3Db'); if (o && o.dataset.bad) { o.remove(); o = null; } if (!o || o.style.display === 'none') dbOf = document.documentElement.style.overflow;
          if (o) { o.style.display = 'flex'; document.documentElement.style.overflow = 'hidden'; window.__pipiDbZ = zone; try { const w = o.querySelector('iframe').contentWindow; if (w.pipiOpen) w.pipiOpen(zone, dbChars()); } catch (e) {} return; }
          window.__pipiDbZ = zone;
          o = document.createElement('div'); o.id = 'v3Db'; o.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#090507;display:flex;flex-direction:column';
          o.innerHTML = `<div style="display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) max(10px,env(safe-area-inset-right,0px)) 8px max(10px,env(safe-area-inset-left,0px));border-bottom:1px solid #3a2028;background:#170d10"><b style="flex:1;color:#f3c27a;font-size:22px;font-weight:900;font-family:PipiS,'Songti TC','Noto Serif TC',serif!important">查資料</b><button class="pb" data-dbx style="min-height:44px;font-size:15px;font-weight:600;background:linear-gradient(180deg,#2d1a1d,#1a0e11);color:#f3e2c4;border:1px solid #7d4a43;border-radius:3px;padding:0 14px;font-family:${FF}">關閉</button></div><iframe style="flex:1;border:0;width:100%;background:#090507" title="掉落查詢"></iframe>`;
          document.documentElement.appendChild(o); o.querySelector('[data-dbx]').onclick = () => { o.style.display = 'none'; document.documentElement.style.overflow = dbOf; };
          const fr = o.querySelector('iframe'); fr.srcdoc = `<body style="background:#090507;color:#3ff0dc;font-family:sans-serif;padding:20px">讀取中…</body>`;
          try { let h = await fetch(DB + 'index.html?t=' + Math.floor(Date.now() / 600e3)).then(r => r.text()); h = h.replace(/fetch\("drops\.json"\)/g, `fetch("${DB}drops.json")`).replace(/fetch\("crafts\.json"\)/g, `fetch("${DB}crafts.json")`);
            try { const M = GM_getValue('market', null), px = { pool: mapPool(), mkt: M ? { buy: {}, sell: Object.fromEntries([...new Set([...Object.keys(M.buy || {}), ...Object.keys(M.sell || {})])].map(n => [n, [mktGross(n), 99]]).filter(x => x[1][0] > 0)) } : null, eq: Object.assign({}, GM_getValue('eqInfo', {}) || {}, ...Array.from({ length: SLOTS }, (_, k) => GM_getValue('eqInfo' + (k + 1), {}) || {})), worn: Array.from({ length: SLOTS }, (_, k) => ({ n: shortN3(k + 1), items: ((GM_getValue('eqWorn' + (k + 1), null) || {}).items) || [] })), chars: dbChars(), open: window.__pipiDbZ || '' };
              try { const info = {}; for (let k = 1; k <= SLOTS; k++) { const T = GM_getValue('tips' + k, {}) || {}; for (const id in T) { const tx = String((T[id] || {}).tx || ''), ln = tx.split('\n'); if (ln.length < 2) continue; const n = ln[0].replace(/^\+\d+\s*/, '').replace(/\s*[（(]\d+[)）]$/, '').trim(); if (n && n.length < 30) info[n] = ln.slice(1).join('\n'); } } px.info = info; } catch (e) {}
              h = h.replace('<script>', '<script>window.PIPI=' + JSON.stringify(px).replace(/</g, '\\u003c') + ';</script><script>'); } catch (e) {}   // 實測收益、交易所行情給查詢頁的比較用
            fr.srcdoc = h; } catch (e) { o.dataset.bad = 1; fr.srcdoc = '<body style="background:#090507;color:#ff5f48;padding:20px">讀不到查詢資料，請關掉再打開一次</body>'; }
          document.documentElement.style.overflow = 'hidden'; };
        { const b = document.createElement('button'); b.className = 'pb sm'; b.id = 'v3Find'; b.innerHTML = IC('find') + '查資料'; b.onclick = () => openDb(); window.__pipiDb = openDb; hero.querySelector('#v3HdB').prepend(b); } }
      // ════ 5.0 大改版：首頁精簡、底部選單＝首頁／自動化／物品／收益／資料、自動規則集中一頁（沿用原本的橫幅、頭像、霓虹圖示） ════
      { const Q = q => box.querySelector(q), S5 = [1, 2, 3, 4, 5];
        const hd = (id, t, pane, before) => { const e = document.createElement('div'); e.id = id; e.className = 'v5h'; e.textContent = t; if (before && before.parentElement === pane) pane.insertBefore(e, before); else pane.appendChild(e); return e; };
        window.__pipiGo = goSub;
        // 自動化
        const au = document.createElement('div'); au.id = 'v5Auto'; pAuto.appendChild(au);
        const lnt = document.createElement('div'); lnt.id = 'v5Lint'; lnt.className = 'pc-sec'; pAuto.appendChild(lnt);
        const wsb = document.createElement('div'); wsb.id = 'v5Wsw'; wsb.className = 'pc-sec'; pAuto.appendChild(wsb);
        ['#v3Tp', '#v3Std', '#pcMoreSet', '#v3Sand', '#pcAdv'].forEach(q => mv(q, pAuto));
        const WD = { on: false, main: '天使魔杖', mana: '瑪那魔杖', lo: 20, hi: 60 }, wsGet = i => ({ ...WD, ...(GM_getValue('wsw' + i, null) || {}) });
        const wsStat = i => { const L = (GM_getValue('wswLog' + i, []) || []).filter(x => Date.now() - x[0] < 3 * 3600e3), o = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]];   /* 每把杖：[分鐘, 打死, 觸發, 魔力變化合計, 算得出魔力變化的分鐘] */
          L.forEach((x, k) => { const a = o[x[1]]; if (!a || !x[7]) return; a[0]++; a[1] += +x[4] || 0; a[2] += +x[5] || 0; const p = L[k - 1]; if (p && p[1] === x[1] && p[7] && x[0] - p[0] < 90000) { a[3] += x[2] - p[2]; a[4]++; } }); return o; };
        const paintWsw = force => { try { if (!wsb.offsetParent) return; if (!force && wsb.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
          const mg = S5.filter(i => /法師/.test((GM_getValue('st' + i, null) || {}).lv || '')), f1 = n => (Math.round(n * 10) / 10).toString();
          const line = (nm, a) => a[0] ? `<p class="ok">${esc(nm)}：最近 3 小時用了 ${a[0]} 分鐘，每分鐘打死 ${f1(a[1] / a[0])} 隻、杖的特效觸發 ${f1(a[2] / a[0])} 次${a[4] ? `、魔力每分鐘 ${a[3] / a[4] >= 0 ? '增加' : '減少'} ${f1(Math.abs(a[3] / a[4]))}%` : ''}</p>` : `<p>${esc(nm)}：還沒有紀錄</p>`;
          mh(wsb).innerHTML = `<div class="v5h">法師自動換杖</div><div class="hint" style="margin:0 0 8px">魔力太低就換上回魔的杖，魔力回來再換回主力的杖。換杖是腳本在背包點那把杖，不會動其他裝備。開啟後每分鐘記一筆，下面的數字就是拿來調門檻的。</div>
            ${mg.length ? mg.map(i => { const C = wsGet(i), st = GM_getValue('st' + i, null) || {}, S = wsStat(i); return `<div class="v5ln"><div class="h"><b>${esc(String(st.name || DEFAULTS[i - 1][1]).replace(/^大嶼山/, ''))}</b><span class="ch ${C.on ? 'ok' : 'wn'}">${C.on ? '自動換杖開啟中' : '沒有開'}</span><small>${esc(st.mp || '')}</small></div>
              <div class="pc-row" style="flex-wrap:wrap;gap:6px;margin:6px 0">魔力低於 <input type="number" inputmode="numeric" min="1" max="95" class="pc-in" style="min-height:38px;width:64px;font-size:16px" value="${C.lo}" data-wl="${i}" aria-label="魔力低於幾 % 換上回魔的杖">% 換上${esc(C.mana)}，回到 <input type="number" inputmode="numeric" min="2" max="100" class="pc-in" style="min-height:38px;width:64px;font-size:16px" value="${C.hi}" data-wh="${i}" aria-label="魔力回到幾 % 換回主力的杖">% 換回${esc(C.main)}</div>
              ${line(C.main, S[0])}${line(C.mana, S[1])}<button class="pb wide ${C.on ? '' : 'pri'}" data-wo="${i}">${C.on ? '關掉這一隻的自動換杖' : '開啟這一隻的自動換杖'}</button></div>`; }).join('') : '<div class="hint">現在沒有讀到法師。</div>'}`;
          const save = (i, o) => { GM_setValue('wsw' + i, { ...wsGet(i), ...o }); };
          wsb.querySelectorAll('[data-wo]').forEach(b => b.onclick = () => { const i = +b.dataset.wo, C = wsGet(i); save(i, { on: !C.on }); toast(C.on ? '已關掉自動換杖' : '已開啟自動換杖：魔力低於 ' + C.lo + '% 換' + C.mana + '，回到 ' + C.hi + '% 換回' + C.main); paintWsw(true); });
          wsb.querySelectorAll('[data-wl],[data-wh]').forEach(e => e.onchange = () => { const i = +(e.dataset.wl || e.dataset.wh), C = wsGet(i); let lo = Math.round(+(wsb.querySelector(`[data-wl="${i}"]`) || {}).value) || C.lo, hi = Math.round(+(wsb.querySelector(`[data-wh="${i}"]`) || {}).value) || C.hi; lo = Math.max(1, Math.min(95, lo)); hi = Math.max(lo + 5, Math.min(100, hi)); save(i, { lo, hi }); toast('已改成：魔力低於 ' + lo + '% 換' + C.mana + '，回到 ' + hi + '% 換回' + C.main); paintWsw(true); });
        } catch (e) { wsb.innerHTML = '<div class="hint">讀取中…</div>'; } };
        _fp.v5Wsw = () => paintWsw(true); _si(() => { if (!document.hidden && wsb.offsetParent) paintWsw(); }, 5000);
        let lintAsk = 0;
        const paintLint = () => { try { if (!lnt.offsetParent) return; const R = S5.map(i => cfgLint(i)), hm = t => { const d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }, busy = Date.now() - lintAsk < 90000, eOn = GM_getValue('emgOn', true) !== false;
          const emT = i => { const st = GM_getValue('st' + i, null) || {}, m = String(st.hp || '').match(/(\d+)\s*\/\s*(\d+)/), P = emgPct(i), L = (GM_getValue('emgLog' + i, []) || []).filter(x => x[3]), l = L[L.length - 1]; if (!eOn || !P || !m || !+m[2]) return ''; return `<p class="ok">血量 ${Math.round(+m[1] / +m[2] * 100)}%，低於 ${P}% 腳本就按回村${l ? `。上次是 ${hm(l[0])}，血剩 ${l[2]}%` : ''}</p>`; };
          mh(lnt).innerHTML = `<div class="v5h">設定健檢</div><div class="hint" style="margin:0 0 8px">照每隻最近一次讀到的掛機設定、補給清單、背包來檢查，只檢查、不會改你的設定。</div>
            <div class="v5pr"><div><b>血量太低就按遊戲的「回村」</b><small>掛機時每秒看一次血量，低於每隻自己設的緊急返回數字就回村，血回到八成再傳送回去。不用返回卷軸。</small></div><button class="pb ${eOn ? 'pri' : ''}" data-emg>${eOn ? '開啟中' : '已關閉'}</button></div>
            ${S5.map((i, k) => { const r = R[k], st = GM_getValue('st' + i, null), nm = ((st && st.name) || DEFAULTS[i - 1][1]).replace(/^大嶼山/, ''), bad = r.out.filter(o => o[0] === 'bad').length; return `<div class="v5ln"><div class="h"><b>${esc(nm)}</b><span class="ch ${r.out.length ? (bad ? 'bad' : 'wn') : 'ok'}">${r.out.length ? r.out.length + ' 件要看' : '沒有問題'}</span><small>${r.t ? '設定是 ' + hm(r.t) + ' 讀的' : '還沒讀過'}</small></div>${r.out.map(o => `<p class="${o[0]}">${esc(o[1])}</p>`).join('')}${emT(i)}</div>`; }).join('')}
            <button class="pb wide" data-lrd ${busy ? 'disabled' : ''}>${busy ? '讀取中，約 1 分鐘…' : '重新讀五隻的設定'}</button>`;
          lnt.querySelector('[data-emg]').onclick = () => { GM_setValue('emgOn', !eOn); toast(eOn ? '已關閉：血量太低不會自動回村' : '已開啟：血量太低會自動按回村'); paintLint(); };
          lnt.querySelector('[data-lrd]').onclick = () => { lintAsk = Date.now(); S5.forEach(i => { const q = GM_getValue('cfgq' + i, []) || []; if (!q.some(x => x && x.scan)) { q.push({ scan: 1 }); GM_setValue('cfgq' + i, q); } }); toast('已送出：每隻會打開設定視窗讀一次（不改任何設定），約 1 分鐘'); paintLint(); };
        } catch (e) { lnt.innerHTML = '<div class="hint">讀取中…</div>'; } };
        _fp.v5Lint = paintLint; _si(() => { if (!document.hidden && lnt.offsetParent) paintLint(); }, 5000);
        // 物品：製作、寶石研究袋、衝裝試算搬過來
        mv('#pcCraft', pItems); hd('v5hGem', '寶石研究袋', pItems); mv('#pcGem', pItems); mv('#v3Ench', pItems);
        // 收益：合併的頁面加小標題
        hd('v5hRank', '效率排行', pEarn); hd('v5hCost', '補給花費', pEarn); hd('v5hDead', '死亡紀錄', pEarn);
        // 資料：行情、商店福利搬過來
        { const ln = Q('#v3Line'); hd('v5hMkt', '交易所', pMore, ln); mv('#v3Mkt', pMore, ln && ln.parentElement === pMore ? ln : null); hd('v5hLine', '玩家喊價', pMore, ln); }
        hd('v5hShop', 'NPC 商店', pMore); mv('#v3Shop', pMore); hd('v5hPass', '包月福利', pMore); mv('#v3Pass', pMore);
        { const tp = Q('#v3Tips'), hp = document.createElement('div'); hp.id = 'v5Help'; const hb = Q('#v3Help'); if (hb) { hb.innerHTML = IC('help') + '怎麼用中控（快速導覽）'; hp.appendChild(hb); } if (tp && tp.parentElement === pMore) pMore.insertBefore(hp, tp); else pMore.appendChild(hp);
          hd('v5hNews', '官方公告', pMore, Q('#pcNews')); hd('v5hChat', '對話紀錄', pMore, Q('#v3Chat')); hd('v5hLog', '事件紀錄', pMore, Q('#pcLog')); }
        // 頁首：通知鈴鐺（有要處理的事就顯示件數）
        const bell = document.createElement('button'); bell.className = 'pb sm'; bell.id = 'v5Bell'; bell.innerHTML = IC('bell') + '通知<i></i>'; hero.querySelector('#v3HdB').appendChild(bell);
        bell.onclick = () => { if (window.__pipiTodoN) { goSub('chars', 'card'); _st(() => { const e = box.querySelector('#v8Todo'); if (e) e.scrollIntoView({ block: 'start' }); }, 200); } else goSub('log', 'ev'); };
        const paintBell = () => { const n = window.__pipiTodoN || 0, i = bell.querySelector('i'); if (i.textContent !== String(n || '')) i.textContent = n || ''; i.style.display = n ? '' : 'none'; };
        // ════ 6.0：地圖頁、怪物掉落頁、全部功能、頁首圖示鈕、標題字型 ════
        { const kids = (p, id) => { const e = document.createElement('div'); e.id = id; p.appendChild(e); return e; };
          mv('#pcOps', pMap); const vm = kids(pMap, 'v6Map'), vb = kids(pMap, 'v6Mob'); mv('#pcPush', pAuto); mv('#v3Rare', pAuto);
          const paintMap = () => { if (!vm.offsetParent) return; const now = Date.now();
            mh(vm).innerHTML = `<div class="v3-h">一隻一隻換</div>` + S5.map(i => { const st = GM_getValue('st' + i, null) || {}, z = st.zone || '', home = GM_getValue('home' + i, ''), ac = GM_getValue('ac' + i, null), need = ZONE_AC[z], bad = ac != null && need != null && ac > need, fam = 'm_' + MFAM(z || home), b = window.__bestFor ? window.__bestFor(i, 0.15) : null;
              return `<div class="v6m"><img class="bg" data-im="${fam}" src="${IM(fam)}" alt=""><div class="in">${arch(i)}<div class="m"><b>${esc(shortN3(i))}</b><span>${esc(z || '還沒讀到地圖')}</span></div><span class="ch ${need == null || ac == null ? '' : bad ? 'bad' : 'ok'}">${ac == null ? '防禦讀取中' : `防禦 ${ac}` + (need == null ? '' : bad ? `，不夠` : `，夠`)}</span></div>
                <p>${home ? (home === z ? '固定在這張地圖' : `固定地圖是 ${esc(home)}，回村後會自動去那裡`) : '沒有固定地圖，回村後腳本照等級自己挑'}${bad ? `。這張建議防禦 ${need}` : ''}</p>
                ${b && b.ok ? `<p class="rec" data-mr>推薦換到 ${esc(b.top[0])}，每小時大約多 ${Math.round(b.gain * 100)}%　›</p>` : ''}
                <div class="two"><button class="pb pri" data-mc="${i}">換地圖</button><button class="pb" data-mz="${esc(z || home)}">看怪物和掉落</button></div></div>`; }).join(''); };
          vm.onclick = e => { const c = e.target.closest('[data-mc]'), z = e.target.closest('[data-mz]'), r = e.target.closest('[data-mr]'); if (c) { shSub = 'map'; openSheet(+c.dataset.mc); } else if (z && window.__pipiDb) window.__pipiDb(z.dataset.mz); else if (r) goSub('map', 'rank'); };
          _fp.v6Map = paintMap; _si(() => { if (!document.hidden) paintMap(); }, 5000);
          const DBK = [['zone', 'i_map', '找地圖', '有哪些怪、怕什麼屬性、建議防禦'], ['mon', 'i_mob', '找怪物', '等級、掉什麼、在哪裡出現'], ['item', 'i_items', '找物品', '誰會掉、機率多少、怎麼做'], ['guide', 'i_rank', '推薦去哪裡打', '照等級挑練功和打寶的地圖'], ['craft', 'i_craft', '製作配方', '材料要去哪裡拿'], ['cmp', 'i_trade', '兩張地圖或兩樣東西比較', '掉落、能力並排看'], ['wiki', 'i_guide', '官方大百科', '惡魔時間、安定值、娃娃等規則']];
          const paintMob = () => { const Z = [...new Set(S5.map(i => (GM_getValue('st' + i, null) || {}).zone).filter(Boolean))];
            mh(vb).innerHTML = `<div class="fl"><input class="v3-in" data-bq placeholder="輸入怪物、物品或地圖名稱" enterkeyhint="search"><button class="pb pri" data-bs>搜尋</button></div>
              ${0 ? `<div class="v3-h">你的角色現在在這裡</div>${Z.map(z => `<button class="v6z" data-bz="${esc(z)}"><img data-im="${'m_' + MFAM(z)}" src="${IM('m_' + MFAM(z))}" alt=""><span><b>${esc(z)}</b><small>${S5.filter(i => (GM_getValue('st' + i, null) || {}).zone === z).map(shortN3).join('、')}</small></span><i>›</i></button>`).join('')}` : ''}
              <div class="v3-h">想查什麼</div><div class="v5rl">${DBK.map(([k, ic, t, d]) => `<button class="v5ru" data-bk="${k}"><img data-im="${ic}" src="${IM(ic)}" alt=""><span class="m"><b>${t}</b><small>${d}</small></span><i>›</i></button>`).join('')}</div>`; };
          const find = () => { const s = vb.querySelector('[data-bq]').value.trim(); if (s && window.__pipiDb) window.__pipiDb('find:' + s); };
          vb.onclick = e => { const z = e.target.closest('[data-bz]'), k = e.target.closest('[data-bk]'); if (e.target.closest('[data-bs]')) find(); else if (z) window.__pipiDb(z.dataset.bz); else if (k) window.__pipiDb('kind:' + k.dataset.bk); };
          vb.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-bq]')) find(); });
          _fp.v6Mob = paintMob;
          // 全部功能：所有頁面列在一起，打字就能找
          const XT = [['停止掛機、五隻回村', '今天頁最下面三個按鈕', 'i_stop', 'chars', 'card', '停止 暫停 回村']];
          const openAll = () => { let o = document.getElementById('v6All'); if (o) return o.remove(); o = document.createElement('div'); o.id = 'v6All';
            const row = (n, d, ic, t, k, x) => `<button class="v5ru" data-g="${t}|${k}" data-s="${esc((n + d + (x || '')).toLowerCase())}"><img data-im="${ic}" src="${IM(ic)}" alt=""><span class="m"><b>${n}</b><small>${d}</small></span><i>›</i></button>`;
            o.innerHTML = `<div class="tp"><div class="r"><b>全部功能</b><button class="pb" data-x>關閉</button></div><input class="v3-in" data-q placeholder="想做什麼？例如 換地圖、賣、通知"></div><div class="bd">${TABS.map(([t, n]) => `<section><h3>${n}</h3>${t === 'who' ? `<div class="w1ty m">${[1, 2, 3, 4, 5].map(i => `<button data-g="who|c${i}" data-s="${esc(shortN3(i))}角色狀態裝備目標設定"><img data-im="${faceN(i)}" src="${IM(faceN(i))}" alt=""><b>${esc(shortN3(i))}</b></button>`).join('')}</div>` : ''}<div class="v5rl g">${SUBN[t].filter(g => g[2] !== '#v8Who').map(g => row(g[5], g[6], g[4], t, g[0], n)).join('')}${XT.filter(x => x[3] === t).map(x => row(x[0], x[1], x[2], x[3], x[4], x[5])).join('')}</div></section>`).join('')}<div class="none" style="display:none">找不到，換個說法試試</div></div>`;
            box.appendChild(o); o.onclick = e => { if (e.target.closest('[data-x]')) return o.remove(); const b = e.target.closest('[data-g]'); if (b) { o.remove(); goSub(...b.dataset.g.split('|')); } };
            const q = o.querySelector('[data-q]'); q.oninput = () => { const s = q.value.trim().toLowerCase(); let n = 0; o.querySelectorAll('section').forEach(c => { let m = 0; c.querySelectorAll('[data-s]').forEach(b => { const y = !s || b.dataset.s.includes(s); b.style.display = y ? '' : 'none'; if (y) m++; }); c.style.display = m ? '' : 'none'; n += m; }); o.querySelector('.none').style.display = n ? 'none' : ''; }; };
          window.__pipiAll = openAll;
          const hb2 = hero.querySelector('#v3HdB'), im = (b, ic, t) => { b.innerHTML = `<img data-im="${ic}" src="${IM(ic)}" alt=""><span>${t}</span>` + (b.id === 'v5Bell' ? '<i></i>' : ''); };
          { const f = hb2.querySelector('#v3Find'); if (f) im(f, 'i_find', '查資料'); const p = hb2.querySelector('#pcPhone'); if (p) im(p, 'i_screen', '手機網址'); im(bell, 'i_bell', '通知'); const a = document.createElement('button'); a.className = 'pb sm'; a.id = 'v6Menu'; im(a, 'i_key', '全部功能'); a.onclick = openAll; hb2.insertBefore(a, bell); }
          // 標題和數字的字型：下載一次存在手機裡
          const ft = async (n, fam) => { try { let C = null, b = null; try { C = await caches.open('pipi'); const r = await C.match('/_c/font6_' + n); if (r) b = await r.arrayBuffer(); } catch (e) {} if (!b) { const r = await fetch(IMG + n + '.woff2'); if (!r.ok) return; b = await r.arrayBuffer(); try { C && C.put('/_c/font6_' + n, new Response(b.slice(0))); } catch (e) {} } const f = new FontFace(fam, b); await f.load(); document.fonts.add(f); } catch (e) {} };
          ft('head', 'PipiH'); ft('num', 'PipiN'); }
        // ════ 6.2 大整合：今天／角色／狩獵／寶庫／規則情報 五大頁，加上變現清單、試圖、整隊組合、為什麼沒做、一句話操作、改設定可以反悔 ════
        { const now0 = () => Date.now(), J = (k, d) => { const v = GM_getValue(k, d); return v == null ? d : v; }, st9 = i => J('st' + i, {}), wan = v => { const a = Math.abs(v); return (v < 0 ? '-' : '') + (a >= 1e8 ? (a / 1e8).toFixed(1) + '億' : a >= 1e4 ? (a >= 1e6 ? Math.round(a / 1e4).toLocaleString() : (Math.round(a / 1e3) / 10).toLocaleString()) + '萬' : Math.round(a).toLocaleString()); };
          const cls9 = i => (String(st9(i).lv || '').match(/黑暗妖精|妖精|法師|騎士|王族/) || [])[0] || ['妖精', '法師', '法師', '妖精', '法師'][i - 1], lv9 = i => +(String(st9(i).lv || '').match(/Lv\.?\s*(\d+)/) || [])[1] || 0, gd9 = i => num(st9(i).gold || '0');
          const dt9 = t => { if (!t) return '還沒讀過'; const d = new Date(t), hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); return d.toDateString() === new Date().toDateString() ? '今天 ' + hm : (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm; };
          const dk9 = (off = 0) => { const d = new Date(Date.now() - off * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
          const inf9 = n => { const I = window.__pipiInfo && window.__pipiInfo(); if (!I) return null; const b = String(n).replace(/^\+\d+\s*/, '').replace(/^(祝福的|詛咒的)/, ''); return I.I[b] || null; }, fld = (x, k) => { const r = x && (x[2] || []).find(a => a[0] === k); return r ? String(r[1]) : ''; };
          const mkBox = (id, pane, before) => { const e = document.createElement('div'); e.id = id; e.className = 'v9'; if (before) pane.insertBefore(e, before); else pane.appendChild(e); return e; };
          const chips = (L, cur, at) => `<div class="v3-seg${at === 'w' ? ' w6' : ''}" style="--c:${L.length}">${L.map(([k, t]) => `<button class="pb sm ${String(k) === String(cur) ? 'pri' : ''}" data-${at}="${esc(k)}">${esc(t)}</button>`).join('')}</div>`;
          const opts = (L, cur) => L.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`).join('');
          const cardBtn = (i, q) => { const b = sel[i] && sel[i].querySelector(q); if (b) b.click(); };
          /* 要按兩次才動作的按鈕：第一次變成確認文字，6 秒沒按就還原 */
          const two9 = (b, t2, f) => { if (b.dataset.sure) { delete b.dataset.sure; f(); return; } const h = b.innerHTML; b.dataset.sure = 1; b.textContent = t2; b.classList.add('dan'); _st(() => { if (b.isConnected && b.dataset.sure) { delete b.dataset.sure; b.innerHTML = h; b.classList.remove('dan'); } }, 6000); };
          const typing = e => e.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
          const live9 = (id, el, f) => { const g = force => { if (!el.isConnected || !el.offsetParent) return; if (!force && (typing(el) || el.querySelector('[data-sure]'))) return; try { f(); } catch (e) { console.error('v9 ' + id, e); el.innerHTML = '<div class="hint">這一塊讀取失敗：' + esc(e.message) + '</div>'; } }; _fp[id] = () => g(true); _si(() => { if (!document.hidden) g(false); }, 6000); return g; };
          const moveTo = (i, z) => { GM_setValue('home' + i, z); GM_setValue('hold' + i, 0); sendCmd(i, { t: Date.now(), map: z }); };
          const npc9 = (() => { let C = null, T = 0; return n => { if (!C || Date.now() - T > 60000) { C = {}; T = Date.now(); S5.forEach(i => ((statsGet(i) || {}).ev || []).forEach(e => { if (e[1] === 'sell') { const r = C[e[2]] || (C[e[2]] = [0, 0]); r[0] += e[4] || 1; r[1] += e[3]; } })); } return C[n] ? Math.round(C[n][1] / C[n][0]) : 0; }; })();
          const rate9 = (() => { let C = {}, T = 0; return c => { if (Date.now() - T > 60000) { C = mapPool(); T = Date.now(); } return C[c] || {}; }; })(), rateOf = (c, z) => { const o = rate9(c)[z]; return o && o.ms >= 1800e3 ? { g: o.g / (o.ms / 3600e3), x: o.x / (o.ms / 3600e3), h: o.ms / 3600e3 } : null; };

          // ── 變現清單：不穿、不補給、沒說要留的東西，照交易所和商店的價格算能換多少 ──
          const WANDS = ['天使魔杖', '瑪那魔杖'];
          const cashAll = () => { const no = J('cashNo', []), PL = J('protect', []), SL = (J('sellAll', null) || {}).list || [], M = J('market', {}) || {}, A = {};
            S5.forEach(i => { const b = J('bag' + i, null) || {}, w = J('whInv' + i, null) || {}, sup = (J('supCfg' + i, null) || {}).items || {}, wiz = cls9(i) === '法師';
              const put = (n, q, k) => { if (q > 0) { const a = A[n] || (A[n] = { n, bag: 0, wh: 0, by: [] }); a[k] += q; a.by.push([i, k, q]); } };
              const ok = n => n !== '天幣' && !/^畢克斯|^新手|^象牙塔(單手|魔杖|弓|匕首|短|長|皮|銀|雙)|^項圈/.test(n) && !sup[n];
              const eqN = {}; (b.L || []).forEach(x => { if (x[4]) eqN[x[1]] = (eqN[x[1]] || 0) + 1; });
              for (const n in b.items || {}) if (ok(n)) { let q = +b.items[n] || 0, keep = Math.max(eqN[n] || 0, (b.eq || {})[n] ? 1 : 0); if (wiz && WANDS.includes(n)) keep = Math.max(1, keep); put(n, q - keep, 'bag'); }
              for (const n in w.items || {}) if (ok(n)) put(n, +w.items[n] || 0, 'wh'); });
            return Object.values(A).map(a => { const p = Math.round(mktNet(a.n)), np = npc9(a.n), bu = (M.buy || {})[a.n], q = a.bag + a.wh, u = Math.max(p, np); a.q = q; a.u = u; a.v = u * q; a.np = np; a.how = !u ? '' : np >= p ? 'npc' : bu ? 'buy' : 'list'; a.bu = bu; a.nowv = a.how === 'npc' ? a.v : a.how === 'buy' ? u * Math.min(q, +bu[1] || 0) : 0; a.no = no.includes(a.n) || PL.includes(a.n); a.auto = SL.includes(a.n); return a; }).filter(a => a.u > 0); };
          const HOW = { npc: '賣給商店', buy: '有人收購，馬上賣', list: '上架等人買' };
          const whOld = () => { const T = S5.map(i => (J('whInv' + i, null) || {}).t || 0); return Math.min(...T); };
          const readWh = () => { S5.forEach(i => GM_setValue('whReadq' + i, Date.now())); toast('已送出：5 隻會回村讀倉庫（約 1 分鐘）再回去掛機'); };
          { const el = mkBox('v8Cash', pItems); let f = 'all', q = '', so = 'now', small = false, op = '';
            const P = live9('v8Cash', el, () => { const A = cashAll(), on = A.filter(a => !a.no && !a.auto), big = on.filter(a => a.v >= 10000), tot = on.reduce((s, a) => s + a.v, 0), nowV = on.reduce((s, a) => s + a.nowv, 0);
              let L = f === 'keep' ? A.filter(a => a.no) : f === 'all' ? on : on.filter(a => a.how === f); if (f !== 'keep' && !small && !q) L = L.filter(a => a.v >= 10000); if (q) L = L.filter(a => a.n.includes(q));
              const S = { v: (a, b) => b.v - a.v, now: (a, b) => b.nowv - a.nowv || b.v - a.v, u: (a, b) => b.u - a.u, q: (a, b) => b.q - a.q, n: (a, b) => a.n.localeCompare(b.n, 'zh-Hant') }; L.sort(S[so]); const cap = lim('v8Cash', [f, q, so, small].join('|')), wt = whOld();
              mh(el).innerHTML = `<div class="kp two"><div><small>馬上就有人收的</small><b class="gold">${wan(nowV)}</b></div><div><small>要上架等人買的</small><b>${wan(tot - nowV)}</b></div></div>
                <div class="v5pr"><div><b>倉庫最舊是 ${dt9(wt)} 讀的</b><small>價格是 ${dt9((J('market', {}) || {}).t)} 讀的交易所，已扣 10% 稅；上架的不一定賣得完，賣太多價格也會掉。賣之前先重讀一次倉庫比較準。</small></div><button class="pb sm" data-rw>重讀倉庫</button></div>
                ${chips([['all', `全部 ${big.length}`], ['buy', '有人收購'], ['list', '要上架'], ['npc', '賣商店'], ['keep', `我要留的 ${A.filter(a => a.no).length}`]], f, 'f')}
                <div class="fl"><input class="v3-in" data-q placeholder="找物品" value="${esc(q)}"><select class="v3-in" data-so aria-label="排序">${opts([['now', '馬上能賣的先'], ['v', '總值高到低'], ['u', '單價高到低'], ['q', '數量多到少'], ['n', '名稱']], so)}</select></div>
                ${L.slice(0, cap).map(a => { const o = op === a.n; return `<div class="lr${o ? ' op' : ''}"><div class="lr-h" data-o="${esc(a.n)}">${ico(a.n)}<div class="m"><b>${esc(a.n)}</b><small>${a.bag ? '身上 ' + fmt(a.bag) : ''}${a.bag && a.wh ? '・' : ''}${a.wh ? '倉庫 ' + fmt(a.wh) : ''}</small><small style="color:${a.how === 'list' ? '#b39d7e' : '#a8ec70'}">${HOW[a.how]}${a.how === 'buy' && +a.bu[1] < a.q ? `（只收 ${fmt(a.bu[1])} 個）` : ''}</small></div><div class="r"><b class="gold">${wan(a.v)}</b><small>一個 ${a.u >= 1e4 ? wan(a.u) : fmt(a.u)}</small></div></div>${st14(a.n, { tot: a.v || 0 })}
                  ${o ? `<div class="lr-d"><dl>${a.by.map(([i, k, n]) => `<dt>${esc(shortN3(i))}${k === 'wh' ? '的倉庫' : '身上'}</dt><dd>${fmt(n)}</dd>`).join('')}<dt>交易所</dt><dd>${esc(mktWhy(a.n).why || '')}</dd>${a.np ? `<dt>賣給商店</dt><dd>一個 ${fmt(a.np)}</dd>` : ''}${a.bu ? `<dt>有人收購</dt><dd>${fmt(a.bu[0])}，共收 ${fmt(a.bu[1])} 個</dd>` : ''}${fld(inf9(a.n), '可以拿來做') ? `<dt>還能拿來做</dt><dd>${esc(fld(inf9(a.n), '可以拿來做').slice(0, 90))}</dd>` : ''}</dl>
                    <div class="two">${a.how === 'npc' ? `<button class="pb pri" data-sell="${esc(a.n)}">以後都賣給商店</button>` : `<button class="pb pri" data-ex="${esc(a.n)}">拿去交易所賣</button>`}<button class="pb" data-no="${esc(a.n)}">${a.no ? '改成可以賣' : '這個我要留'}</button></div></div>` : ''}</div>`; }).join('') || '<div class="none">這一類沒有東西</div>'}${moreB('v8Cash', L.length)}
                <button class="pb wide" data-sm>${small ? '只看 1 萬以上的' : `總值不到 1 萬的 ${on.length - big.length} 樣也列出來`}</button><div class="hint">穿著的、自動補給會買的、已經在自動賣清單的都不列。腳本不會自己賣，每一樣都要你按；交易所最後的「確認上架」也是你按。</div>`; });
            el.onclick = e => { const t = k => e.target.closest('[data-' + k + ']'); let b; if (t('rw')) readWh(); else if (b = t('f')) { f = b.dataset.f; P(true); } else if (b = t('sm')) { small = !small; P(true); } else if (b = t('sell')) two9(b, '再按一次：以後回村自動賣掉', () => { setState(b.dataset.sell, 'sell'); P(true); }); else if (b = t('ex')) window.__pipiMkt(b.dataset.ex); else if (b = t('no')) { const n = b.dataset.no, L = J('cashNo', []), PL = J('protect', []); if (L.includes(n)) GM_setValue('cashNo', L.filter(x => x !== n)); else if (PL.includes(n)) GM_setValue('protect', PL.filter(x => x !== n)); else GM_setValue('cashNo', L.concat(n)); P(true); } else if (b = t('o')) { op = op === b.dataset.o ? '' : b.dataset.o; P(true); } };
            el.oninput = e => { if (e.target.matches('[data-q]')) { q = e.target.value.trim(); P(true); } }; el.onchange = e => { if (e.target.matches('[data-so]')) { so = e.target.value; e.target.blur(); P(true); } }; }

          // ── 物品總表：背包、倉庫、今天打到、怎麼處理、價格、誰會掉、能做什麼，一樣東西一張卡 ──
          { const el = mkBox('v8Bag', pItems); let f = 'bag', q = '', so = 'v', op = '', kd = '';
            const P = live9('v8Bag', el, () => { const SL = (J('sellAll', null) || {}).list || [], PL = J('protect', []), R = J('whRule', {}), M = J('market', {}) || {}, A = {}, t0 = new Date().setHours(0, 0, 0, 0), g = n => A[n] || (A[n] = { n, bag: 0, wh: 0, eq: 0, hit: 0, by: [] });
              S5.forEach(i => { const b = J('bag' + i, null) || {}, w = J('whInv' + i, null) || {}; for (const n in b.items || {}) if (n !== '天幣') { const a = g(n), c = +b.items[n] || 0; if ((b.eq || {})[n]) a.eq++; a.bag += c; a.by.push([i, (b.eq || {})[n] && c === 1 ? 'eq' : 'bag', c]); } for (const n in w.items || {}) if (+w.items[n]) { g(n).wh += +w.items[n]; g(n).by.push([i, 'wh', +w.items[n]]); } ((statsGet(i) || {}).ev || []).forEach(e => { if (e[1] === 'loot' && e[0] >= t0 && !BADLOOT.test(String(e[2]))) g(e[2]).hit += +e[3] || 0; }); });
              [...SL, ...PL, ...Object.keys(R)].forEach(g); const KD = n => (inf9(n) || [])[0] || '其他';
              const V = Object.values(A); V.forEach(a => { a.s = stateOf(a.n, SL, PL, R); a.u = Math.round(mktNet(a.n)) || npc9(a.n); a.v = a.u * (f === 'wh' ? a.wh : a.bag + a.wh); });
              const F = { bag: a => a.bag, wh: a => a.wh, hit: a => a.hit, sug: a => a.s === 'keep' && !R[a.n] && a.bag > a.eq && !WH_KEEP.test(a.n), sell: a => a.s === 'sell', put: a => a.s === 'put', prot: a => a.s === 'prot', all: () => 1 }, C = {}; for (const k in F) C[k] = V.filter(F[k]).length;
              let L = V.filter(q ? a => a.n.includes(q) : F[f]); const KS = [...new Set(L.map(a => KD(a.n)))]; if (kd && KS.includes(kd)) L = L.filter(a => KD(a.n) === kd);
              const S = { v: (a, b) => b.v - a.v, u: (a, b) => b.u - a.u, q: (a, b) => (b.bag + b.wh) - (a.bag + a.wh), h: (a, b) => b.hit - a.hit, n: (a, b) => a.n.localeCompare(b.n, 'zh-Hant') }; L.sort(S[so]); const cap = lim('v8Bag', [f, q, so, kd].join('|'));
              const SN = { sell: ['自動賣掉', '#ff5f48'], put: ['存進倉庫', '#3ff0dc'], keep: ['留在身上', '#b39d7e'], prot: ['保護不動', '#9be65c'] }, W = J('pxWatch', []);
              mh(el).innerHTML = `${chips([['bag', `身上 ${C.bag}`], ['wh', `倉庫 ${C.wh}`], ['sug', `還沒決定 ${C.sug}`], ['sell', `自動賣 ${C.sell}`], ['put', `會存倉 ${C.put}`], ['prot', `保護 ${C.prot}`], ['all', '全部']], f, 'f')}
                <div class="fl"><input class="v3-in" data-q placeholder="找物品" value="${esc(q)}"></div><div class="fl"><select class="v3-in" data-kd aria-label="種類">${opts([['', '全部種類'], ...KS.map(k => [k, k])], kd)}</select><select class="v3-in" data-so aria-label="排序">${opts([['v', '總值高到低'], ['u', '單價高到低'], ['q', '數量多到少'], ['n', '名稱']], so)}</select></div>
                <div class="kp two"><div><small>這一類共</small><b>${L.length} 樣</b></div><div><small>約值（估）</small><b class="gold">${wan(L.reduce((s, a) => s + a.v, 0))}</b></div></div>
                ${L.slice(0, cap).map(a => { const o = op === a.n, x = o ? inf9(a.n) : null, se = (M.sell || {})[a.n], bu = (M.buy || {})[a.n]; return `<div class="lr${o ? ' op' : ''}"><div class="lr-h" data-o="${esc(a.n)}">${ico(a.n)}<div class="m"><b>${esc(a.n)}</b><small>${[a.bag ? '身上 ' + fmt(a.bag) + (a.eq ? `（${a.eq} 隻穿著）` : '') : '', a.wh ? '倉庫 ' + fmt(a.wh) : '', a.hit ? '今天打到 ' + fmt(a.hit) : ''].filter(Boolean).join('・') || '現在沒有'}</small></div><div class="r">${a.v ? `<b class="gold">${wan(a.v)}</b>` : ''}<small style="color:${SN[a.s][1]}">${SN[a.s][0]}</small></div></div>${st14(a.n, { tot: a.v || 0 })}
                  ${o ? `<div class="lr-d"><div class="v5h">以後怎麼處理（5 隻一起）</div><div class="st4 v5st">${ST4.map(([k, t]) => `<button class="pb ${a.s === k ? 'on' : ''}" data-s="${k}" data-n="${esc(a.n)}">${t.replace(/^\S+\s/, '')}</button>`).join('')}</div>
                    <dl>${x && x[1] ? `<dt>能力</dt><dd>${esc(x[1])}</dd>` : ''}${a.by.map(([i, k, n]) => `<dt>${esc(shortN3(i))}${k === 'wh' ? '的倉庫' : k === 'eq' ? '穿著' : '身上'}</dt><dd>${fmt(n)}</dd>`).join('')}<dt>交易所在賣</dt><dd>${se ? `最低 ${fmt(se[0])}（${fmt(se[1])} 個）` : '沒有人賣'}</dd><dt>有人收購</dt><dd>${bu ? `${fmt(bu[0])}（要 ${fmt(bu[1])} 個）` : '沒有'}</dd>${npc9(a.n) ? `<dt>賣給商店</dt><dd>一個 ${fmt(npc9(a.n))}</dd>` : ''}${['哪些怪會掉', '可以拿來做', '怎麼拿'].map(k => fld(x, k) ? `<dt>${k}</dt><dd>${esc(fld(x, k))}</dd>` : '').join('')}</dl>
                    <div class="two"><button class="pb pri" data-ex="${esc(a.n)}">建議賣價、上架</button><button class="pb" data-db="${esc(a.n)}">看完整資料</button></div>
                    <div class="v5pw"><b>到價就通知手機</b><div class="r"><select class="v3-in" data-pd aria-label="條件"><option value="sellLe">最低賣價低於</option><option value="buyGe">收購價高於</option></select><input class="v3-in" data-pp inputmode="numeric" placeholder="${se ? fmt(se[0]) : '價格'}" aria-label="通知價格"><button class="pb sm" data-pa="${esc(a.n)}">加入</button></div>${W.filter(w => w.n === a.n).map(w => `<small>已設：${esc(pxTxt(w))}</small>`).join('')}</div></div>` : ''}</div>`; }).join('') || '<div class="none">沒有符合的東西</div>'}${moreB('v8Bag', L.length)}
                <div class="two"><button class="pb" data-rb>重讀 5 隻背包</button><button class="pb" data-rw>重讀 5 隻倉庫</button></div><div class="hint">背包每 30 分鐘自動讀一次。倉庫要回村才讀得到，最舊是 ${dt9(whOld())}。</div>`; });
            window.__pipiBag = (k, s) => { if (k === 'hit') { window.__pipiLoot(''); return; } f = k || 'bag'; q = s || ''; op = s || ''; kd = ''; goSub('wh', 'mng'); };
            el.onclick = e => { const t = k => e.target.closest('[data-' + k + ']'); let b; if (b = t('f')) { f = b.dataset.f; q = ''; kd = ''; P(true); } else if (t('rw')) readWh(); else if (t('rb')) { S5.forEach(i => { const c = J('cfgq' + i, []); if (!c.some(x => x.bag)) { c.push({ bag: 1 }); GM_setValue('cfgq' + i, c); } }); toast('已叫 5 隻重讀背包，約 30 秒後更新'); }
              else if (b = t('s')) { const n = b.dataset.n, s = b.dataset.s; if (s === 'sell') two9(b, '再按一次：確定賣', () => { setState(n, s); P(true); }); else { setState(n, s); P(true); } } else if (b = t('ex')) window.__pipiMkt(b.dataset.ex); else if (b = t('db')) window.__pipiDb('item:' + b.dataset.db);
              else if (b = t('pa')) { const w = b.closest('.v5pw'), p = +String(w.querySelector('[data-pp]').value).replace(/[^\d]/g, ''); if (!p) { toast('先填價格'); return; } GM_setValue('pxWatch', J('pxWatch', []).concat({ n: b.dataset.pa, dir: w.querySelector('[data-pd]').value, p })); toast('到價會通知手機'); document.activeElement.blur(); P(true); } else if ((b = t('o')) && !e.target.closest('.lr-d')) { op = op === b.dataset.o ? '' : b.dataset.o; P(true); } };
            el.oninput = e => { if (e.target.matches('[data-q]')) { q = e.target.value.trim(); P(true); } }; el.onchange = e => { if (e.target.matches('[data-so]')) { so = e.target.value; e.target.blur(); P(true); } else if (e.target.matches('[data-kd]')) { kd = e.target.value; e.target.blur(); P(true); } }; }

          // ── 裝備升級：每個部位跟自己有的、交易所在賣的、羽毛換得到的比，照「多 1 點防禦要花多少」排 ──
          const FEA = [['守護戒指', 210], ['守護項鍊', 270], ['守護皮帶', 320], ['守護耳環', 380], ['多羅皮帶', 160], ['精神腰帶', 160]], slotOf = x => { const s = fld(x, '分類').replace(/・.*/, ''); return s === '鞋子' ? '長靴' : s; }, acOf = x => -(parseInt(fld(x, '防禦'), 10) || 0);
          const gear9 = i => { const b = J('bag' + i, null) || {}, M = J('market', {}) || {}, c = cls9(i), lv = lv9(i), worn = {}, out = []; let twoH = false; if (!inf9('T恤')) return null;
            (b.L || []).filter(x => x[4]).forEach(x => { const f = inf9(x[1]); if (!f) return; if (f[0] === '武器') { if (/弓|雙手|雙刀|鋼爪|矛/.test(fld(f, '分類')) || /雙手/.test(fld(f, '持握'))) twoH = true; return; } if (f[0] !== '防具' && f[0] !== '飾品') return; const s = slotOf(f), p = +(String(x[2]).match(/^\+(\d+)/) || [])[1] || 0; (worn[s] = worn[s] || []).push({ n: x[1], p, ac: acOf(f) + p, f }); });
            const all = Object.values(worn).flat().map(x => x.n), brk = c0 => { const t = fld(c0.f, '套裝效果'), m = t.match(/其中\s*(\d+)\s*件/g); if (!m) return false; const k = [...new Set((t.match(/與(.+?)組成/) || ['', ''])[1].split('、').concat(c0.n))].filter(n => all.includes(n)).length; return m.some(x => +x.match(/\d+/)[0] === k); };   /* 現在剛好湊滿件數，拿掉才會少掉套裝 */
            const sc = ((M.sell || {})['對盔甲施法的卷軸'] || [0])[0] || 27000, own = {}; (b.L || []).filter(x => !x[4]).forEach(x => { own[x[1]] = Math.max(own[x[1]] || 0, +(String(x[2]).match(/^\+(\d+)/) || [])[1] || 0); }); const w = (J('whInv' + i, null) || {}).items || {}; Object.keys(w).forEach(n => { if (!(n in own)) own[n] = 0; });
            const add = (n, price, src, p0) => { const f = inf9(n); if (!f || (f[0] !== '防具' && f[0] !== '飾品')) return; const job = fld(f, '可用職業'); if (job && !/全職業/.test(job) && !job.split('、').includes(c)) return; const need = parseInt((fld(f, '裝備等級').match(/\d+/) || [])[0], 10) || 0; if (need > lv) return;
              const s = slotOf(f); if (s === '盾牌' && twoH) return; const W = worn[s] || [], room = s === '戒指' ? 2 : 1; if (W.some(y => y.n === n) && room === 1) return; const cur = W.length < room ? null : W.slice().sort((x, y) => x.ac - y.ac)[0], saf = f[0] === '防具' ? parseInt(fld(f, '安定值').replace('+', ''), 10) || 0 : 0, up = Math.max(0, saf - (p0 || 0)), ac = acOf(f) + Math.max(saf, p0 || 0), gain = ac - (cur ? cur.ac : 0), cost = price + up * sc;
              if (gain <= 0 && (cur || !fld(f, '能力'))) return; out.push({ n, s, src, price, up, ac, gain, cost, cur, ab: fld(f, '能力'), setL: cur && brk(cur) ? 1 : 0, lose: cur && fld(cur.f, '能力') || '', fe: src === 'fe' ? price : 0 }); };
            Object.keys(own).forEach(n => add(n, 0, 'own', own[n])); for (const n in M.sell || {}) if (!/^(祝福的|詛咒的|\+)/.test(n) && !(n in own)) add(n, M.sell[n][0], 'mkt');
            const fe = +((b.items || {})['畢克斯的羽毛'] || 0); FEA.forEach(([n, p]) => { if (!(n in own)) { add(n, 0, 'fe'); const o = out[out.length - 1]; if (o && o.n === n) { o.fe = p; o.have = fe; } } });
            return { worn, sc, fe, twoH, L: out.filter(o => o.cost < 5e7).sort((x, y) => (x.lose ? 1 : 0) - (y.lose ? 1 : 0) || (x.src === 'own' ? 0 : 1) - (y.src === 'own' ? 0 : 1) || (x.gain > 0 ? x.cost / x.gain : 1e12) - (y.gain > 0 ? y.cost / y.gain : 1e12)) }; };
          const gearTx = o => o.src === 'own' ? '自己就有' : o.src === 'fe' ? `羽毛 ${o.fe} 根${o.have >= o.fe ? '，現在就換得起' : `，還差 ${o.fe - o.have} 根`}` : `交易所 ${wan(o.price)}`;
          const gearRow = (o, i) => `<div class="v9g">${ico(o.n)}<div class="m"><b>${esc(o.n)}</b><small>${o.gain > 0 ? `防禦多 ${o.gain}` : '防禦不變'}${o.ab ? '・' + esc(o.ab) : ''}</small><small>${o.cur ? `換掉 ${o.cur.p ? '+' + o.cur.p + ' ' : ''}${esc(o.cur.n)}${o.lose || o.setL ? `（會少掉${[o.lose, o.setL ? '套裝效果' : ''].filter(Boolean).map(esc).join('、')}）` : ''}` : `${esc(o.s)}現在是空的`}・${gearTx(o)}${o.up ? `＋強化到安定值 ${o.up} 張卷軸` : ''}</small></div><div class="r"><b>${o.src === 'fe' ? o.fe + ' 根' : o.cost ? wan(o.cost) : '免費'}</b>${o.src === 'mkt' ? nt13(o.cost) : ''}${o.src === 'mkt' ? `<button class="pb sm" data-gx="${esc(o.n)}">去看</button>` : ''}</div></div>${o.src === 'mkt' ? st14(o.n) : ''}`;
          { const el = mkBox('v8Gear', pItems); let w = 1; try { w = +localStorage.getItem('pipiGearW') || 1; } catch (e) {} let f = 'all', so = 'cp';
            const P = live9('v8Gear', el, () => { const G = gear9(w); if (!G) { el.innerHTML = '<div class="hint">物品資料讀取中…</div>'; return; } const ac = J('ac' + w, null), SL = ['頭盔', '盔甲', 'T恤', '斗篷', '手套', '長靴', '盾牌', '項鍊', '戒指', '耳環', '腰帶'];
              let L = G.L.filter(o => f === 'all' ? o.gain > 0 : f === 'fe' ? o.src === 'fe' : f === 'own' ? o.src === 'own' : o.s === f); L.sort(so === 'cp' ? () => 0 : so === 'gain' ? (a, b) => b.gain - a.gain || a.cost - b.cost : (a, b) => a.cost - b.cost); const cap = lim('v8Gear', [w, f, so].join('|'), 12);
              mh(el).innerHTML = `${chips(S5.map(i => [i, shortN3(i)]), w, 'w')}<div class="kp two"><div><small>現在防禦</small><b>${ac == null ? '讀取中' : ac}</b></div><div><small>羽毛</small><b>${G.fe} 根</b></div></div>
                <div class="v3-h">現在穿的</div><div class="v9w">${SL.map(s => { const W = G.worn[s] || []; return `<div class="${W.length ? '' : 'no'}"><small>${s}</small>${W.length ? W.map(x => `<b>${x.p ? '+' + x.p + ' ' : ''}${esc(x.n)}</b>`).join('') : `<b>${s === '盾牌' && G.twoH ? '雙手武器，不能拿' : '空的'}</b>`}</div>`; }).join('')}</div>
                <div class="v3-h">可以升級的</div><div class="fl"><select class="v3-in" data-f aria-label="部位">${opts([['all', '會增加防禦的全部'], ['own', '自己就有的'], ['fe', '羽毛換的'], ...SL.map(s => [s, s])], f)}</select><select class="v3-in" data-so aria-label="排序">${opts([['cp', '最划算的先'], ['gain', '防禦多的先'], ['cost', '便宜的先']], so)}</select></div>
                ${L.slice(0, cap).map(o => gearRow(o, w)).join('') || '<div class="none">這一類沒有更好的</div>'}${moreB('v8Gear', L.length)}<div class="hint">防具都算強化到安定值（不會爆），一張防具卷軸用交易所現價 ${fmt(G.sc)} 算。「去看」會打開交易所那一頁，要不要買由你決定。</div>`; });
            window.__pipiGear = i => { w = i; f = 'all'; goSub('trade', 'gear'); };
            el.onclick = e => { let b; if (b = e.target.closest('[data-w]')) { w = +b.dataset.w; try { localStorage.setItem('pipiGearW', w); } catch (x) {} P(true); } else if (b = e.target.closest('[data-gx]')) window.__pipiMktBuy(b.dataset.gx); }; el.onchange = e => { if (e.target.matches('[data-f]')) f = e.target.value; else so = e.target.value; e.target.blur(); P(true); }; }

          // ── 每條自動規則：做了沒、沒做是因為什麼、按哪裡解決 ──
          const why9 = () => { const now = Date.now(), t0 = new Date().setHours(0, 0, 0, 0), td = new Date().toDateString(), C = sandCfg(), B = sandBudget(C), R = [], tevs = S5.map(i => ((statsGet(i) || {}).ev || []).filter(e => e[0] >= t0)), whAt = +J('whAt', 40), SL = (J('sellAll', null) || {}).list || [], P = GM_getValue('paused', false);
            const row = (ic, t, go, f) => R.push({ ic, t, go, L: S5.map(i => { const r = P ? ['no', '現在是停止狀態'] : f(i); return { i, ok: r[0], tx: r[1] }; }) });
            row('i_sand', '吃沙漏、買沙漏箱', ['auto', 'sand'], i => { const r = J('sand' + i, null) || {}, t = r.d === td, n = t ? r.n || 0 : 0, b = (J('bag' + i, null) || {}).items || {}, stock = (b['畢克斯的沙漏'] || 0) + (b['畢克斯的沙漏箱'] || 0) * 3, short = Math.round(SAND_PRICE * 0.9 - (B.al[i] || 0)), g = gd9(i), did = `今天吃了 ${n} 個、買了 ${t ? r.buy || 0 : 0} 箱`;
              if (!C[i].on) return ['no', '沒有開自動吃沙漏']; if (t && r.err) return ['bad', did + '；上次失敗：' + r.err]; if (t && r.stop === td) return ['bad', did + '；買箱出過錯，今天不再買']; if (r.until > now) return ['ok', did + '；累積到 ' + dt9(r.until).replace('今天 ', '')]; if (stock) return ['ok', did + `；身上還有 ${stock} 個，等下會吃`];
              if (!C[i].buy) return ['no', did + '；沒開自動買箱']; if (C[i].auto && (B.can[i] || 0) < 1) return ['wait', did + (short > 0 ? `；買箱額度還差 ${fmt(short)}，半夜 12 點加額度` : '；今天的份買完了')]; if (g < SAND_PRICE + SAND_LEFT) return ['wait', did + `；天幣還差 ${fmt(SAND_PRICE + SAND_LEFT - g)}（要留 ${wan(SAND_LEFT)} 買藥水）`]; return ['ok', did + '；條件都夠，等下會自己去買']; });
            row('i_potion', '補藥水、箭、食物', ['who', 'cost'], i => { const s = J('supCfg' + i, null), b = (J('bag' + i, null) || {}).items || {}; if (!s || !s.on) return ['bad', '自動補給沒有開']; const lo = Object.entries(s.items || {}).filter(([n, v]) => (+b[n] || 0) < +v[0]); const sp = tevs[i - 1].filter(e => e[1] === 'spend').reduce((a, e) => a + e[3], 0); return lo.length ? ['wait', `${lo.slice(0, 3).map(([n, v]) => `${n}剩 ${+b[n] || 0}（低於 ${v[0]}）`).join('、')}，下次回村會補`] : ['ok', `存量都夠${sp ? `，今天補給花 ${fmt(sp)}` : ''}`]; });
            row('i_trade', '自動賣掉', ['auto', 'auto'], i => { const s = J('sell' + i, null) || {}, b = (J('bag' + i, null) || {}).items || {}, E = tevs[i - 1].filter(e => e[1] === 'sell'), sum = E.reduce((a, e) => a + e[3], 0), left = SL.filter(n => b[n]); if (!s.on) return ['bad', '遊戲裡的自動販賣沒有開']; const mis = left.filter(n => !(s.list || []).includes(n)); return mis.length ? ['wait', `今天賣了 ${wan(sum)}；${mis.slice(0, 3).join('、')} 還沒加進這一隻的清單，15 分鐘內會自己加`] : ['ok', `今天賣了 ${wan(sum)}${E.length ? '，最近一次 ' + dt9(E[E.length - 1][0]).replace('今天 ', '') : ''}`]; });
            row('i_wh', '存倉庫', ['auto', 'auto'], i => { const w = parseInt(st9(i).weight, 10) || 0, l = +J('whLast' + i, 0); if (!whAt) return ['no', '沒有開自動存倉']; return w >= whAt ? ['wait', `負重 ${w}%，已經到 ${whAt}%，等下會回村存`] : ['ok', `負重 ${w}%，到 ${whAt}% 才存；上次存是 ${l ? dt9(l) : '沒有紀錄'}`]; });
            row('i_party', '五隻組隊', ['map', 'team'], i => { if (!J('ptyAuto', false)) return ['no', '沒有開自動組隊']; const p = J('ptyReal', null) || {}, on = (p.mem || []).includes(i); return on ? ['ok', p.lead === i ? '是隊長' : '在隊伍裡'] : ['wait', '不在隊伍裡，腳本會自己補邀請']; });
            return R; };

          // ── 每隻的目標：離下一個還差多少、照現在的速度多久 ──
          const goal9 = i => { const L = [], now = Date.now(), B = sandBudget(sandCfg()), gh = ghOf(i), sm = ((statsGet(i) || {}).samples || []).filter(e => e[0] >= now - 6 * 3600e3), ac = J('ac' + i, null), hr = h => h < 1 ? Math.max(1, Math.round(h * 60)) + ' 分鐘' : h < 48 ? h.toFixed(1) + ' 小時' : Math.round(h / 24) + ' 天';
            if (sm.length > 10) { const a = sm[0], b = sm[sm.length - 1], h = (b[0] - a[0]) / 3600e3, g = (b[1] - a[1]) * 100 + b[2] - a[2]; if (h > .3 && g > 0) L.push(['i_rank', `升到 ${b[1] + 1} 級`, `還差 ${(100 - b[2]).toFixed(1)}% 經驗，照最近的速度約 ${hr((100 - b[2]) / (g / h))}`, b[2]]); }
            const G = gear9(i), t = G && G.L.filter(o => o.gain > 0 && o.src !== 'fe' && !o.lose)[0], fe = G && G.L.filter(o => o.src === 'fe').sort((a, b) => (b.gain > 0) - (a.gain > 0) || a.fe - b.fe)[0], gd = gd9(i);
            if (t) L.push(['i_shield', `${t.s}換成${t.n}`, t.cost <= gd ? `要 ${wan(t.cost)}，現在的錢就夠，防禦多 ${t.gain}` : `要 ${wan(t.cost)}，還差 ${wan(t.cost - gd)}${gh > 0 ? `，約再掛 ${hr((t.cost - gd) / gh)}` : ''}，防禦多 ${t.gain}`, Math.min(100, gd / Math.max(1, t.cost) * 100)]);
            if (fe) L.push(['i_sand', `羽毛換${fe.n}`, G.fe >= fe.fe ? `有 ${G.fe} 根，現在就能換${fe.gain > 0 ? `，防禦多 ${fe.gain}` : ''}` : `有 ${G.fe} 根，還差 ${fe.fe - G.fe} 根（約再吃 ${Math.ceil((fe.fe - G.fe) / 10)} 個沙漏）`, Math.min(100, G.fe / fe.fe * 100)]);
            const r0 = rateOf(cls9(i), st9(i).zone), nx = MAPS.filter(z => !tpWalk(z) && !AVOID.test(z) && ac != null && ac > ZONE_AC[z] && ac - ZONE_AC[z] <= 6).map(z => [z, rateOf(cls9(i), z)]).filter(x => x[1] && (!r0 || x[1].g > r0.g)).sort((a, b) => b[1].g - a[1].g)[0]; if (nx) L.push(['i_tp', `能去${nx[0]}`, `防禦還差 ${ac - ZONE_AC[nx[0]]} 點；實測每小時約 ${wan(nx[1].g)}`, 50]);
            return L; };

          // ── 早上戰報（也給今天頁看）、要做的事 ──
          const rep9 = off => { const k = dk9(off); let net = 0, die = 0, mins = 0, n = 0; const P = []; S5.forEach(i => { const r = (J('day' + i, {}))[k]; if (!r) return; n++; const g = (r.g1 || 0) - (r.g0 || 0) + (r.man || 0); net += g; die += r.d || 0; mins += r.m || 0; P.push({ i, g, lv: r.lv1 > r.lv0 ? r.lv1 : 0, d: r.d || 0, m: r.m || 0 }); }); const el = off ? 1440 : (Date.now() - new Date().setHours(0, 0, 0, 0)) / 60000, idle = Math.max(0, Math.round(el * n - mins)); return { k, net, die, idle, P: P.sort((a, b) => b.g - a.g), n }; };
          const todo9 = () => { const L = [], push = (k, c, t, d, b, f) => L.push({ k, c, t, d, b, f }), off = window.__pipiOff ? window.__pipiOff() : [];
            (window.__pipiTodoL || []).forEach(g => push(g.keys.join('\u0001'), 'bad', g.who.join('、'), g.msg, g.act ? g.act[1] : '', g.act ? () => window.__pipiFix(g.act[0]) : null));
            { const A = bad11().filter(x => Date.now() - x.t < 864e5), D = A.filter(x => x.d), g = grp11(A.filter(x => Date.now() - x.t < 432e5))[0]; if (D.length >= 3 || g) { const h = D.reduce((s, x) => { const v = x.lost ? xph11(x.i) : 0; return s + (v ? x.lost / v : 0); }, 0); push('dead' + dk9(0), 'do', D.length ? `一天內死了 ${D.length} 次${h >= 1 ? `，約白練 ${Math.round(h)} 小時` : ''}` : `${g.W.length} 隻接連差點死`, g ? `${dd11(g.a)} ${hm11(g.a)} 到 ${hm11(g.b)} 有 ${g.W.length} 隻一起出事。可以調高「血剩多少就回村」` : '可以調高「血剩多少就回村」', '看原因', () => goSub('auto', 'dead')); } } const T = S5.map(i => [i, J('trial' + i, null)]).filter(x => x[1]); T.forEach(([i, t]) => { if (t.st === 'go') push('trialgo' + i, 'do', `${shortN3(i)}正在試 ${t.to}`, t.tin ? `已經 ${Math.round((Date.now() - t.tin) / 60000)} 分鐘，試滿 ${t.mins} 分鐘或血量太低 ${t.max} 次就自動回 ${t.from}` : '傳送中', '看狀況', () => goSub('map', 'go')); else if (!t.seen) push('trialend' + i, 'do', `${shortN3(i)}試完 ${t.to}`, t.msg || '', '看結果', () => goSub('map', 'go')); });
            const cs = cashAll().filter(a => !a.no && !a.auto && a.v >= 10000), cv = cs.reduce((s, a) => s + a.nowv, 0), cl = cs.reduce((s, a) => s + a.v, 0) - cv; if (cv >= 3e5 || cl >= 1e6) push('cash', 'do', `用不到的東西能換 ${wan(cv)}`, `${cl > 1e5 ? `另外約 ${wan(cl)} 要上架等人買。` : ''}最好賣的是 ${cs.sort((a, b) => b.nowv - a.nowv || b.v - a.v).slice(0, 2).map(a => a.n).join('、')}`, '去變現', () => goSub('wh', 'cash'));
            S5.forEach(i => { const b = window.__bestFor && window.__bestFor(i, 0.15); if (b && b.ok) push('map' + i, 'do', `${shortN3(i)}換到 ${b.top[0]} 會更賺`, `每小時 ${wan(b.cur.g)} → ${wan(b.top[1].g)}`, '看地圖', () => window.__pipiHunt(i)); });
            const fe = [], up = []; S5.forEach(i => { const G = gear9(i); if (!G) return; const a = G.L.filter(o => o.src === 'fe' && o.have >= o.fe).sort((x, y) => y.gain - x.gain || y.fe - x.fe)[0]; if (a) fe.push([i, a]); const u = G.L.filter(o => o.gain > 0 && !o.lose && o.src === 'own')[0]; if (u) up.push([i, u, 0]); const m = G.L.filter(o => o.gain > 0 && !o.lose && o.src === 'mkt' && o.cost <= gd9(i) - SAND_LEFT)[0]; if (m && !u) up.push([i, m, 1]); });
            fe.forEach(([i, o]) => push('fe' + i + o.n, 'do', `${shortN3(i)}的羽毛可以換${o.n}`, `${o.have} 根，要 ${o.fe} 根；${o.gain > 0 ? `防禦多 ${o.gain}` : o.ab || '那個部位現在是空的'}。想存更貴的就先不換`, '看裝備', () => window.__pipiGear(i)));
            up.sort((a, b) => a[2] - b[2] || a[1].cost / a[1].gain - b[1].cost / b[1].gain).slice(0, 2).forEach(([i, o]) => push('up' + i + o.n, 'do', `${shortN3(i)}的${o.s}可以換${o.n}`, `防禦多 ${o.gain}，${o.src === 'own' ? '自己就有' : '約 ' + wan(o.cost)}`, '看裝備', () => window.__pipiGear(i)));
            const ab = S5.filter(i => (J('abil' + i, null) || {}).bonus > 0); if (ab.length) push('abil', 'do', '有能力點數還沒分配', ab.map(i => `${shortN3(i)} ${J('abil' + i, {}).bonus} 點`).join('、'), '看能力', () => goSub('who', 'abil'));
            if (Date.now() - whOld() > 3 * 864e5) push('whold', 'do', '倉庫資料太舊', `最舊是 ${dt9(whOld())}，重讀一次變現清單才準（5 隻回村約 1 分鐘）`, '重讀', readWh);
            (J('news', []) || []).forEach((x, n, A) => { const m = String(x.text).match(/活動期間[^\n]*?[～~至到-]\s*(\d{1,2})\/(\d{1,2})/); if (!m || A.findIndex(y => y.title === x.title) !== n) return; const d = new Date(), e = new Date(d.getFullYear(), m[1] - 1, +m[2], 23, 59); if (d.getMonth() - e.getMonth() > 6) e.setFullYear(e.getFullYear() + 1); if (e > d && e - d < 45 * 864e5) push('evt' + x.title, 'do', `${x.title}還在進行`, `到 ${+m[1]}/${+m[2]} 為止${/每[天日]/.test(x.text) ? '，每天都能領一次' : ''}`, '看內容', () => goSub('auto', 'news')); });
            { const B = S5.map(i => [i, (gear13(i) || []).find(o => o.good && o.ok)]).filter(x => x[1]); if (B.length) push('dg' + B.map(x => x[0] + x[1].n).join(), 'do', B.length === 1 ? `${shortN3(B[0][0])}現在買${B[0][1].n}正是時候` : `${B.length} 隻現在買裝備正是時候`, B.slice(0, 3).map(([i, o]) => `${shortN3(i)}：${o.n} ${wan(o.cost)}，防禦多 ${o.gain}`).join('；'), '看推薦', () => window.__pipiDeal('gear')); const D = deals(), mg = Math.max(...S5.map(dGold)), F = D ? D.L.filter(o => o.f && o.f.c <= mg && o.f.pf >= 100000).sort((a, b) => b.f.lv - a.f.lv || b.f.pf - a.f.pf) : []; if (F.length) push('df' + F.slice(0, 3).map(o => o.n).join(), 'do', `交易所有 ${F.length} 樣可以賺差價`, F.slice(0, 2).map(o => `${o.n}約賺 ${wan(o.f.pf)}`).join('；') + '（估計，不一定賣得掉）', '看差價', () => window.__pipiDeal('flip')); }
            { const D = deals(), mg = Math.max(...S5.map(dGold)), F = D ? D.L.map(lnFlip).filter(o => o && o.lf.c <= mg && o.lf.pf >= 100000).sort((a, b) => b.lf.pf - a.lf.pf) : []; if (F.length) push('lf' + F.slice(0, 3).map(o => o.n).join(), 'do', `交易所和 LINE 有 ${F.length} 樣價差`, F.slice(0, 2).map(o => `${o.n}一個約賺 ${wan(o.lf.pf)}`).join('；') + '，先問對方還要不要', '看差價', () => window.__pipiDeal('flip')); }
            { const M = lnMine(); if (M.length) push('ln' + M.map(x => x.it[0]).join(), 'do', `你有 ${M.length} 種東西玩家在喊價`, M.slice(0, 3).map(x => `${x.it[0]}（${lnTx(x.it)}）`).join('；'), '看喊價', () => window.__pipiLnGo()); }
            { const d = new Date(); if (d.getDate() <= 3) L.unshift({ k: 'mon' + d.getMonth(), c: 'do', t: `${d.getMonth() || 12} 月的結算出來了`, d: '一共賺多少、哪一隻最會賺、在哪張圖賺的', b: '看結算', f: () => window.__pipiSum('m', 1) }); }
            { const P0 = pk12().filter(x => x.t1 >= day0()), n = P0[0]; if (n) L.unshift({ k: 'pk' + n.t, c: 'bad', t: `${[...new Set(P0.map(x => shortN3(x.i)))].join('、')}今天被玩家打`, d: `${[...new Set(P0.map(x => x.n))].join('、')}，共 ${fmt(P0.reduce((a, x) => a + x.d, 0))} 傷害，最近一次 ${hm11(n.t1)}`, b: '看紀錄', f: () => goSub('auto', 'dead') }); }
            return L.filter(x => !x.k.split('\u0001').every(k => off.includes(k))); };
          { const el = mkBox('v8Todo', pHome); let all = false, op = -1, rp = new Date().getHours() < 6 ? 1 : 0;
            const P = live9('v8Todo', el, () => { const L = todo9(), W = why9(), y = rep9(1), t = rep9(0); el._L = L; el._W = W; window.__pipiTodoN = L.filter(x => x.c === 'bad').length; const r = rp ? y : t;
              mh(el).innerHTML = `<div class="v3-h">現在可以做的　${L.length} 件</div>${L.length ? `<div class="v9t">${L.slice(0, all ? 99 : 5).map((x, k) => `<div class="${x.c}"><div class="m"><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div>${x.b ? `<button class="pb ${x.c === 'bad' ? 'dan' : 'pri'} sm" data-go="${k}">${esc(x.b)}</button>` : ''}<button class="pb x sm" data-off="${k}" aria-label="今天不再提醒這一件">✕</button></div>`).join('')}</div>${L.length > 5 ? `<button class="pb wide" data-all>${all ? '收起來' : `還有 ${L.length - 5} 件`}</button>` : ''}` : '<div class="none">都處理完了</div>'}
                <div class="v3-h">自動的事做了沒</div>${W.every(w => w.L.every(x => x.ok !== 'bad' && x.ok !== 'no')) && !el._wa ? `<button class="w1a" data-wa><span class="m"><b>都正常</b><small>${W.map(w => w.t).join('、')}</small></span><i>＋</i></button><div style="display:none">` : '<div class="v5rl">'}${W.map((w, k) => { const b = w.L.filter(x => x.ok === 'bad').length, n = w.L.filter(x => x.ok === 'no').length, d = w.L.filter(x => x.ok === 'wait').length, o = op === k; return `<button class="v5ru" data-w="${k}"><img data-im="${w.ic}" src="${IM(w.ic)}" alt=""><span class="m"><b>${w.t}</b></span><span class="ch ${b || n ? 'bad' : d ? 'wn' : 'ok'}">${b ? b + ' 隻有問題' : n ? n + ' 隻沒開' : d ? d + ' 隻在等' : '正常'}</span><i>${o ? '−' : '＋'}</i></button>${o ? `<div class="v9y">${w.L.map(x => `<p class="${x.ok}"><b>${esc(shortN3(x.i))}</b>${esc(x.tx)}</p>`).join('')}<button class="pb wide" data-wg="${k}">去改這條規則</button></div>` : ''}`; }).join('')}</div>`; });
            el.onclick = e => { let b; if (b = e.target.closest('[data-go]')) { const x = el._L[+b.dataset.go]; if (x && x.f) x.f(); } else if (b = e.target.closest('[data-off]')) { const x = el._L[+b.dataset.off]; if (x) { window.__pipiOffAdd(x.k); if (/^trialend/.test(x.k)) { const i = +x.k.slice(8), t = J('trial' + i, null); if (t) GM_setValue('trial' + i, { ...t, seen: 1 }); } P(true); } } else if (e.target.closest('[data-all]')) { all = !all; P(true); } else if (e.target.closest('[data-wa]')) { el._wa = 1; P(true); } else if (b = e.target.closest('[data-wg]')) goSub(...el._W[+b.dataset.wg].go); else if (b = e.target.closest('[data-w]')) { op = op === +b.dataset.w ? -1 : +b.dataset.w; P(true); } else if (b = e.target.closest('[data-rp]')) { rp = +b.dataset.rp; P(true); } else if (b = e.target.closest('[data-p]')) goSub('who', 'c' + b.dataset.p); }; }

          // ── 今天打到什麼：今天頁先放最值錢的 8 樣，「打到的」分頁看全部 ──
          const loot9 = (from, to, who) => { const T = {}; let gold = 0; S5.forEach(i => { if (who && who !== i) return; const E = (statsGet(i) || {}).ev || []; for (let k = E.length - 1; k >= 0; k--) { const e = E[k]; if (e[0] < from - 3600e3) break; if (e[0] < from || e[0] >= to) continue; if (e[1] === 'gold') gold += +e[3] || 0; else if (e[1] === 'loot' && !BADLOOT.test(String(e[2]))) { const a = T[e[2]] || (T[e[2]] = { n: e[2], q: 0, by: {}, t: 0, w: 0 }); a.q += +e[3] || 0; a.by[i] = (a.by[i] || 0) + (+e[3] || 0); if (e[0] > a.t) { a.t = e[0]; a.w = i; } } } }); const L = Object.values(T); L.forEach(a => { a.u = Math.round(mktNet(a.n)) || npc9(a.n); a.v = a.u * a.q; }); return { L, gold, v: L.reduce((s, a) => s + a.v, 0), q: L.reduce((s, a) => s + a.q, 0) }; };
          const day0 = (off = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - off); return d.getTime(); };
          const cell9 = a => `<button data-lt="${esc(a.n)}">${ico(a.n)}<b>${esc(a.n)}</b><em>×${fmt(a.q)}</em><small>${a.v ? wan(a.v) : '沒有行情'}</small></button>`;
          { const el = mkBox('v9LootS', pHome, pHome.querySelector('#v8Todo').nextSibling);
            live9('v9LootS', el, () => { const R = loot9(day0(), Date.now() + 1, 0), L = R.L.sort((a, b) => b.v - a.v || b.q - a.q); mh(el).innerHTML = `<div class="v3-h">今天打到的</div><div class="kp two"><div><small>東西約值</small><b class="gold">${wan(R.v)}</b></div><div><small>撿到的天幣</small><b>${wan(R.gold)}</b></div></div>${L.length ? `<div class="v9lt">${L.slice(0, 8).map(cell9).join('')}</div><button class="pb wide" data-all>看全部 ${L.length} 種、哪隻打到的</button>` : '<div class="none">今天還沒打到東西</div>'}`; });
            el.onclick = e => { const b = e.target.closest('[data-lt]'); if (b) window.__pipiLoot(b.dataset.lt); else if (e.target.closest('[data-all]')) window.__pipiLoot(''); }; }
          { const el = mkBox('v9Loot', pHome); let rg = 'today', w = 0, so = 'v', q = '', kd = '', op = '', sf = ''; const RG = { today: ['今天', () => [day0(), Date.now() + 1]], h1: ['最近 1 小時', () => [Date.now() - 3600e3, Date.now() + 1]], yest: ['昨天', () => [day0(1), day0()]], d7: ['最近 7 天', () => [Date.now() - 7 * 864e5, Date.now() + 1]] };
            const P = live9('v9Loot', el, () => { const R = loot9(...RG[rg][1](), w), SL = (J('sellAll', null) || {}).list || [], PL = J('protect', []), WR = J('whRule', {}), KD = n => (inf9(n) || [])[0] || '其他', KS = [...new Set(R.L.map(a => KD(a.n)))].sort(); let L = q ? R.L.filter(a => a.n.includes(q)) : R.L; if (kd && KS.includes(kd)) L = L.filter(a => KD(a.n) === kd); if (sf) L = L.filter(a => stateOf(a.n, SL, PL, WR) === sf);
              L.sort({ v: (a, b) => b.v - a.v || b.q - a.q, q: (a, b) => b.q - a.q, t: (a, b) => b.t - a.t, u: (a, b) => b.u - a.u, n: (a, b) => a.n.localeCompare(b.n, 'zh-Hant') }[so]); const cap = lim('v9Loot', [rg, w, so, q, kd, sf].join('|')), SN = { sell: ['自動賣掉', '#ff9a85'], put: ['存進倉庫', '#3ff0dc'], keep: ['留在身上', '#e2d3b4'], prot: ['保護不動', '#9be65c'] };
              mh(el).innerHTML = `${chips(Object.keys(RG).map(k => [k, RG[k][0]]), rg, 'rg')}${chips([[0, '全部'], ...S5.map(i => [i, shortN3(i)])], w, 'w')}
                <div class="kp"><div><small>東西約值</small><b class="gold">${wan(R.v)}</b></div><div><small>撿到的天幣</small><b>${wan(R.gold)}</b></div><div><small>件數</small><b>${fmt(R.q)} 件</b></div></div>
                <div class="fl"><input class="v3-in" data-q placeholder="找物品" value="${esc(q)}"><select class="v3-in" data-sf aria-label="處理方式">${opts([['', '全部處理方式'], ...Object.keys(SN).map(k => [k, SN[k][0]])], sf)}</select></div><div class="fl"><select class="v3-in" data-so aria-label="排序">${opts([['v', '總值高的先'], ['t', '剛打到的先'], ['q', '數量多的先'], ['u', '單價高的先'], ['n', '名稱']], so)}</select><select class="v3-in" data-kd aria-label="種類">${opts([['', '全部種類'], ...KS.map(k => [k, k])], kd)}</select></div>
                ${L.slice(0, cap).map(a => { const o = op === a.n, s = stateOf(a.n, SL, PL, WR); return `<div class="lr${o ? ' op' : ''}"><div class="lr-h" data-o="${esc(a.n)}">${ico(a.n)}<div class="m"><b>${esc(a.n)}<i class="v9q2">×${fmt(a.q)}</i></b><small>最近 ${dt9(a.t).replace('今天 ', '')} ${esc(shortN3(a.w))}<span class="hs" style="--c:${SN[s][1]}">${SN[s][0]}</span></small></div><div class="r"><b class="gold">${a.v ? wan(a.v) : '—'}</b><small>${a.u ? '一個 ' + (a.u >= 1e4 ? wan(a.u) : fmt(a.u)) : '沒有行情'}</small></div></div>${st14(a.n, { tot: a.v || 0 })}
                  ${o ? `<div class="lr-d"><dl>${Object.entries(a.by).sort((x, y) => y[1] - x[1]).map(([i, n]) => `<dt>${esc(shortN3(+i))}打到</dt><dd>${fmt(n)}</dd>`).join('')}</dl><div class="v5h">以後怎麼處理（五隻一起）</div><div class="st4 v5st">${ST4.map(([k, t]) => `<button class="pb ${s === k ? 'on' : ''}" data-s="${k}" data-n="${esc(a.n)}">${t.replace(/^\S+\s/, '')}</button>`).join('')}</div><div class="two"><button class="pb" data-it="${esc(a.n)}">看行情、到價通知</button><button class="pb" data-db="${esc(a.n)}">看完整資料</button></div></div>` : ''}</div>`; }).join('') || '<div class="none">這段時間沒有打到東西</div>'}${moreB('v9Loot', L.length)}<div class="hint">約值是交易所行情扣掉 10% 稅，沒有行情的用賣給商店的價格。自動賣掉的東西也算在裡面。</div>`; });
            window.__pipiLoot = n => { sf = ''; rg = 'today'; w = 0; kd = ''; q = ''; so = 'v'; op = n || ''; if (n) { q = n; } goSub('chars', 'loot'); try { window.scrollTo(0, 0); box.scrollTop = 0; } catch (e) {} };
            el.onclick = e => { const t = k => e.target.closest('[data-' + k + ']'); let b; if (b = t('rg')) { rg = b.dataset.rg; P(true); } else if (b = t('w')) { w = +b.dataset.w; P(true); } else if (b = t('s')) { const n = b.dataset.n, s = b.dataset.s; if (b.classList.contains('on')) return; if (s === 'sell') two9(b, '再按一次：確定賣', () => { setState(n, s); P(true); }); else { setState(n, s); P(true); } } else if (b = t('it')) window.__pipiBag('all', b.dataset.it); else if (b = t('db')) window.__pipiDb('item:' + b.dataset.db); else if ((b = t('o')) && !e.target.closest('.lr-d')) { op = op === b.dataset.o ? '' : b.dataset.o; P(true); } };
            el.oninput = e => { if (e.target.matches('[data-q]')) { q = e.target.value.trim(); P(true); } }; el.onchange = e => { if (e.target.matches('[data-so]')) so = e.target.value; else if (e.target.matches('[data-kd]')) kd = e.target.value; else if (e.target.matches('[data-sf]')) sf = e.target.value; else return; e.target.blur(); P(true); }; }

          // ── 一句話操作：看懂了先給你看要做什麼，按「執行」才動 ──
          const cnNum = s => s.replace(/[一二三四五六七八九十]/g, c => '一二三四五六七八九十'.indexOf(c) + 1), mapFind = s => { s = cnNum(s.replace(/\s+/g, '')).replace(/[樓層Ff]$/, ''); if (!s) return []; const fold = n => cnNum(n.replace(/\s+/g, '')).replace(/樓$/, ''), hit = MAPS.filter(n => !tpWalk(n)); const ex = hit.filter(n => fold(n) === s); if (ex.length) return ex; const sub = n => { const f = fold(n); let k = 0; for (const c of f) if (c === s[k]) k++; return k === s.length; }; return [...new Set([...hit.filter(n => fold(n).startsWith(s)), ...hit.filter(n => fold(n).includes(s)), ...hit.filter(sub)])]; };
          const say9 = raw => { let s = raw.trim(); if (!s) return null; const nm = S5.map(shortN3); let W = []; const hitAll = /(全部|全員|五隻|5\s?隻|大家|所有人)/; if (hitAll.test(s)) { W = S5.slice(); s = s.replace(hitAll, ''); } else { nm.forEach((n, k) => { const c = [n, n.slice(1), n.slice(0, 2), n.slice(-1)].find(x => x.length && (x.length > 1 || /[雞]/.test(x)) && s.includes(x)); if (c) { W.push(k + 1); s = s.replace(c, ''); } }); } if (!W.length && /妖精/.test(s) && !/妖精森林/.test(s)) { W = S5.filter(i => cls9(i) === '妖精'); s = s.replace('妖精', ''); } if (!W.length && /法師/.test(s)) { W = S5.filter(i => cls9(i) === '法師'); s = s.replace('法師', ''); }
            s = s.replace(/^[\s和跟、，,把叫讓都]+/, '').replace(/[\s。，,]+$/, ''); const who = W.map(shortN3).join('、'), all = W.length ? W : S5; let m;
            if (/(今天|今日).*(打到|掉落|掉了|戰利品)|^(打到什麼|戰利品|掉落)$/.test(raw)) return { t: '看今天打到什麼', f: () => window.__pipiLoot(''), now: 1 }; if (/^(停止掛機|停手|全部停|停止)$/.test(s)) return { t: '5 隻都停止掛機', f: () => GM_setValue('paused', 'hunt') }; if (/^(開始掛機|繼續掛機|開始|全部開啟)$/.test(s)) return { t: '5 隻重新登入、繼續掛機', f: () => GM_setValue('paused', false) };
            if (/^(回村|回城|回家)$/.test(s)) return { t: `${W.length ? who : '5 隻'}回村並停住`, f: () => all.forEach(i => sendCmd(i, { t: Date.now(), type: 'town' })) }; if (/^(存倉|存倉庫|放倉庫)$/.test(s)) return { t: `${W.length ? who : '5 隻'}回村存倉庫，再回去掛機`, f: () => all.forEach(i => sendCmd(i, { t: Date.now(), type: 'wh' })) }; if (/^(重整|重新整理|重開)$/.test(s)) return { t: `${W.length ? who : '5 隻'}重新整理遊戲畫面`, f: () => all.forEach(i => sendCmd(i, { t: Date.now(), type: 'reload' })) }; if (/^(讀|重讀)(倉庫)$/.test(s)) return { t: '5 隻回村重讀倉庫', f: readWh };
            if (m = s.match(/^(賣掉|賣|存|留|保護)\s*(.+)$/)) { const st = { 賣掉: 'sell', 賣: 'sell', 存: 'put', 留: 'keep', 保護: 'prot' }[m[1]], H = [...new Set(S5.flatMap(i => Object.keys((J('bag' + i, null) || {}).items || {}).concat(Object.keys((J('whInv' + i, null) || {}).items || {}))))], h = H.filter(n => n.includes(m[2])).sort((a, b) => a.length - b.length); if (h.length) return { t: `「${h[0]}」${{ sell: '以後自動賣給商店', put: '以後存進倉庫', keep: '留在身上', prot: '保護不動' }[st]}（5 隻一起）`, f: () => setState(h[0], st), alt: h.slice(1, 4) }; return { e: `身上和倉庫沒有「${m[2]}」` }; }
            if (m = s.match(/^(.+?)\s*(低於|便宜過|高於|超過)\s*([\d,.]+)\s*(萬)?/)) { const p = Math.round(+m[3].replace(/,/g, '') * (m[4] ? 1e4 : 1)), M = J('market', {}) || {}, h = [...new Set([...Object.keys(M.sell || {}), ...Object.keys(M.buy || {})])].filter(n => n.includes(m[1])).sort((a, b) => a.length - b.length)[0], dir = /低於|便宜/.test(m[2]) ? 'sellLe' : 'buyGe'; if (h && p) return { t: `「${h}」${pxTxt({ dir, p })}就通知手機`, f: () => GM_setValue('pxWatch', J('pxWatch', []).concat({ n: h, dir, p })) }; }
            const tr = /試/.test(s); m = s.match(/^(?:先)?(?:試試|試|換到|換去|傳送到|傳送|去|到|換)\s*(.+?)(?:\s*(\d+)\s*(分鐘|分|小時))?$/); if (m && !/^(地圖|圖|裝備|裝|杖)$/.test(m[1])) { const h = mapFind(m[1]); if (!h.length) return { e: `找不到「${m[1]}」這張地圖（只找傳送得到的）` }; if (!W.length) return { e: `要哪一隻去${h[0]}？加上名字，例如「月光去${h[0]}」，或「全部去${h[0]}」` }; const z = h[0], bad = W.filter(i => J('ac' + i, null) != null && J('ac' + i, 0) > ZONE_AC[z]); if (tr) return W.length > 1 ? { e: '試地圖一次只能一隻' } : { t: `${who}去${z}試 ${m[2] ? +m[2] * (m[3] === '小時' ? 60 : 1) : 30} 分鐘，太危險就自動回來`, f: () => trial9(W[0], z, m[2] ? +m[2] * (m[3] === '小時' ? 60 : 1) : 30) }; return { t: `${who}換到${z}，並設成固定地圖${bad.length ? `（注意：${bad.map(shortN3).join('、')}防禦不夠，建議 ${ZONE_AC[z]}）` : ''}`, f: () => W.forEach(i => moveTo(i, z)), alt: h.slice(1, 5).map(x => `${who}去${x}`) }; }
            if (m = raw.trim().match(/^(?:查|問)?\s*(.+?)\s*(?:現在)?(?:多少錢|多少|價格|價錢|行情|貴不貴|貴嗎|值多少|漲跌|物價)[?？]?$/)) { const L = find14(m[1]); if (L.length) return { t: `看「${L[0]}」的物價`, f: () => open14(L[0]), now: 1 }; }
            if (m = s.match(/^(?:查|找|誰掉|哪裡有)\s*(.+)$/)) return { t: `查「${m[1]}」的資料`, f: () => window.__pipiDb('find:' + m[1]), now: 1 }; if (W.length === 1 && !s) return { t: `看${who}的角色頁`, f: () => goSub('who', 'c' + W[0]), now: 1 };
            return { t: `查「${raw.trim()}」的資料`, f: () => window.__pipiDb('find:' + raw.trim()), now: 1, fn: 1 }; };
          { const el = mkBox('v8Cmd', pHome, pHome.firstChild); let R = null; el.innerHTML = `<div class="fl"><input class="v3-in" data-c placeholder="直接打：月光去象牙塔6、全部回村、查米索莉" enterkeyhint="go" autocomplete="off" aria-label="一句話操作"><button class="pb pri" data-g>好</button></div><div data-r></div>`; const I = el.querySelector('[data-c]'), O = el.querySelector('[data-r]');
            const show = () => { R = say9(I.value); const funcs = I.value.trim().length > 1 ? Object.keys(SUBN).flatMap(t => SUBN[t].filter(g => g[2] !== '#v8Who' && (g[5] + g[6]).includes(I.value.trim())).map(g => [t, g[0], g[5]])).slice(0, 3) : []; O.innerHTML = !I.value.trim() ? '' : `${R ? R.e ? `<div class="v9c e">${esc(R.e)}</div>` : `<div class="v9c"><span>${esc(R.t)}</span><button class="pb pri sm" data-run>${R.now ? '打開' : '執行'}</button></div>` : ''}${R && R.alt && R.alt.length ? `<div class="v3-seg">${R.alt.map(a => `<button class="pb sm" data-alt="${esc(a)}">${esc(a)}</button>`).join('')}</div>` : ''}${funcs.map(f => `<button class="v9f" data-fg="${f[0]}|${f[1]}">打開「${esc(f[2])}」　›</button>`).join('')}`; };
            I.oninput = show; const run = () => { if (R && R.f) { const t = R.t; R.f(); if (!R.now) toast(t); I.value = ''; R = null; O.innerHTML = ''; I.blur(); } }; I.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { show(); if (R && R.now) run(); I.blur(); } }; el.onclick = e => { let b; if (e.target.closest('[data-run]')) run(); else if (e.target.closest('[data-g]')) { show(); if (R && R.now) run(); } else if (b = e.target.closest('[data-alt]')) { const m = I.value.match(/^(賣掉|賣|存|留|保護)/); I.value = m ? m[0] + b.dataset.alt : b.dataset.alt; show(); } else if (b = e.target.closest('[data-fg]')) { I.value = ''; O.innerHTML = ''; goSub(...b.dataset.fg.split('|')); } }; }

          // ── 狩獵：選角色、看地圖、實測收益、人數、試地圖，全部在一張清單 ──
          const trial9 = (i, z, mins) => { const from = GM_getValue('home' + i, '') || st9(i).zone; GM_setValue('trial' + i, { id: Date.now(), t0: Date.now(), from, to: z, mins, max: 3, st: 'go', tin: 0 }); moveTo(i, z); };
          { const el = mkBox('v8Map', pMap); let w = 1, q = '', so = 'g', ar = '', ok = true, op = '', set = false; try { w = +(localStorage.getItem('pipiHuntW') || 1); } catch (e) {}
            const P = live9('v8Map', el, () => { const W = w ? [w] : S5, c = w ? cls9(w) : '', acs = W.map(i => J('ac' + i, null)).filter(x => x != null), ac = acs.length ? Math.max(...acs) : null, cur = w ? st9(w).zone : '', home = w ? GM_getValue('home' + w, '') : '', r0 = w ? rateOf(c, cur) : null, T = w ? J('trial' + w, null) : null;
              const RT = z => { if (w) return rateOf(c, z); const a = rateOf('妖精', z), b = rateOf('法師', z); return a && b ? { g: (a.g * 2 + b.g * 3) / 5, h: a.h + b.h } : a || b; }, ppl = z => TPM[z] && TPM[z][6] != null ? TPM[z][6] + (TPM[z][7] || 0) : null;
              let L = MAPS.filter(z => !tpWalk(z)); const AR = [...new Set(L.map(tpArea))]; if (q) L = [...new Set([...mapFind(q), ...L.filter(z => z.includes(q))])]; else { if (ok) L = L.filter(z => ac == null || ac <= ZONE_AC[z] || z === cur); if (ar) L = L.filter(z => tpArea(z) === ar); }
              const rk = z => { const r = RT(z); return r ? r.g : -1e9; }, S = { g: (a, b) => rk(b) - rk(a) || ZONE_AC[a] - ZONE_AC[b], ac: (a, b) => ZONE_AC[a] - ZONE_AC[b], few: (a, b) => (ppl(a) == null) - (ppl(b) == null) || (ppl(a) || 0) - (ppl(b) || 0), lv: (a, b) => ZONE_LV[a] - ZONE_LV[b] }; if (!q) L.sort(S[so]); const cap = lim('v8Map', [w, q, so, ar, ok].join('|'), 12), b = w && window.__bestFor ? window.__bestFor(w, 0.15) : null;
              const rs = r => r ? `實測每小時 ${sg(r.g)}` : '還沒實測過';
              mh(el).innerHTML = `${chips([...S5.map(i => [i, shortN3(i)]), [0, '五隻']], w, 'w')}
                ${w ? `<div class="v6m"><img class="bg" data-im="${'m_' + MFAM(cur || home)}" src="${IM('m_' + MFAM(cur || home))}" alt=""><div class="in">${arch(w)}<div class="m"><b>${esc(shortN3(w))}</b><span>${esc(cur || '還沒讀到地圖')}</span></div><span class="ch ${ac == null || ZONE_AC[cur] == null ? '' : ac > ZONE_AC[cur] ? 'bad' : 'ok'}">防禦 ${ac == null ? '讀取中' : ac + (ZONE_AC[cur] == null ? '' : ac > ZONE_AC[cur] ? '，不夠' : '，夠')}</span></div><p>${rs(r0)}${r0 ? `（同職業 7 天共 ${r0.h.toFixed(0)} 小時）` : ''}。${home ? (home === cur ? '回村後會自動回這裡。' : `固定地圖是 ${esc(home)}。`) : '沒有固定地圖。'}</p></div>`
                : `<div class="v9b5">${S5.map(i => `<button data-w="${i}"><b>${esc(shortN3(i))}</b><span>${esc(st9(i).zone || '—')}</span><em>${ghOf(i) == null ? '—' : sg(ghOf(i))}／時</em></button>`).join('')}</div>`}
                ${T && T.st === 'go' ? `<div class="v9n"><b>正在試 ${esc(T.to)}</b><p>${T.tin ? `已經 ${Math.round((Date.now() - T.tin) / 60000)}／${T.mins} 分鐘，低血量回村 ${T.n || 0}／${T.max} 次` : '傳送中，到了才開始算時間'}。時間到或太危險會自動回 ${esc(T.from)}。</p><button class="pb wide" data-ts>不試了，現在回去</button></div>` : T && T.res && !T.seen ? `<div class="v9n"><b>試完 ${esc(T.to)}：${T.st === 'ok' ? '撐得住' : '太危險，已經回來'}</b><p>${esc(T.msg || '')}</p><div class="two">${T.st === 'ok' ? `<button class="pb pri" data-tk>換過去長期掛</button>` : ''}<button class="pb" data-td>知道了</button></div></div>` : ''}
                ${b && b.ok ? `<div class="v9n"><b>推薦換到 ${esc(b.top[0])}</b><p>每小時 ${wan(b.cur.g)} → ${wan(b.top[1].g)}，一天大約多 ${wan((b.top[1].g - b.cur.g) * 24)}。</p><button class="pb pri wide" data-go="${esc(b.top[0])}">換過去</button></div>` : ''}
                <div class="fl"><input class="v3-in" data-q placeholder="找地圖，例如 象牙塔6" value="${esc(q)}"><select class="v3-in" data-so aria-label="排序">${opts([['g', '最賺的先'], ['ac', '防禦要求高的先'], ['few', '人少的先'], ['lv', '怪物等級低的先']], so)}</select></div>
                <div class="fl"><select class="v3-in" data-ok aria-label="防禦">${opts([[1, '只看防禦夠的'], [0, '全部地圖']], ok ? 1 : 0)}</select><select class="v3-in" data-ar aria-label="地區">${opts([['', '全部地區'], ...AR.map(a => [a, a])], ar)}</select></div>
                <div class="v3-h">${q ? '搜尋結果' : '地圖'}　${L.length} 張</div>
                ${L.slice(0, cap).map(z => { const r = RT(z), o = op === z, need = ac == null ? 0 : ac - ZONE_AC[z], tp = TPM[z], n = ppl(z), more = r && r0 && z !== cur ? (r.g - r0.g) * 24 : null; return `<div class="v9m${o ? ' op' : ''}"><div class="h" data-o="${esc(z)}"><img data-im="${'m_' + MFAM(z)}" src="${IM('m_' + MFAM(z))}" alt=""><div class="m"><b>${esc(z)}</b>${z === cur ? '<i class="c1">現在在這</i>' : ''}${z === home && z !== cur ? '<i class="c2">固定</i>' : ''}<small class="${r ? 'g' : ''}">${rs(r)}</small><small${need > 0 ? ' class="no"' : ''}>要防禦 ${ZONE_AC[z]}${need > 0 ? `，差 ${need} 點` : ''}・怪約 ${ZONE_LV[z]} 級${n != null ? `・${n} 人` : ''}</small></div><em>${o ? '−' : '＋'}</em></div>
                  ${o ? `<div class="d">${more != null ? `<p>先試算：跟現在比，一天大約${more >= 0 ? '多' : '少'} <b style="color:${more >= 0 ? '#9be65c' : '#ff5f48'}">${wan(Math.abs(more))}</b>${r.h < 3 ? '（資料不到 3 小時，僅供參考）' : ''}。</p>` : !r ? '<p>沒有同職業的實測資料，建議先試 30 分鐘再決定。</p>' : ''}${need > 0 ? `<p class="no">防禦還差 ${need} 點，容易低血量回村。</p>` : ''}${tp && tp[2] ? `<p>傳送費 ${fmt(tp[2])}。</p>` : ''}<div class="two"><button class="pb pri" data-go="${esc(z)}">${w ? '換過去' : '五隻都過去'}</button>${w ? `<button class="pb" data-try="${esc(z)}">先試 30 分鐘</button>` : ''}<button class="pb" data-mob="${esc(z)}">怪物和掉落</button><button class="pb" data-fix="${esc(z)}">只設成固定地圖</button></div></div>` : ''}</div>`; }).join('') || '<div class="none">沒有符合的地圖</div>'}${moreB('v8Map', L.length)}
                <div class="two">${w ? '<button class="pb" data-sch>排程、升級自動換圖</button>' : ''}<button class="pb" data-rf>更新地圖和人數</button></div><div class="hint">換地圖都要你按才會動，換過去就設成固定地圖。人數是 ${TPT ? dt9(TPT) : '12/30'} 從遊戲傳送清單讀的，每 6 小時自動更新。</div>`; });
            window.__pipiHunt = i => { w = i; op = ''; goSub('map', 'go'); };
            const go = z => { (w ? [w] : S5).forEach(i => { const t = J('trial' + i, null); if (t && t.st === 'go') GM_setValue('trial' + i, { ...t, st: 'cancel', seen: 1 }); moveTo(i, z); }); };
            el.onclick = e => { const t = k => e.target.closest('[data-' + k + ']'); let b; if (b = t('w')) { w = +b.dataset.w; op = ''; try { localStorage.setItem('pipiHuntW', w); } catch (x) {} P(true); } else if (b = t('go')) two9(b, `再按一次：${w ? shortN3(w) : '五隻都'}去`, () => { go(b.dataset.go); P(true); }); else if (b = t('try')) two9(b, '再按一次開始試', () => { trial9(w, b.dataset.try, 30); toast('開始試：太危險會自動回來，試完手機會收到結果'); P(true); }); else if (b = t('mob')) window.__pipiDb(b.dataset.mob); else if (b = t('fix')) { (w ? [w] : S5).forEach(i => GM_setValue('home' + i, b.dataset.fix)); toast('固定地圖設為：' + b.dataset.fix); P(true); }
              else if (t('ts')) { const T = J('trial' + w, {}); GM_setValue('trial' + w, { ...T, st: 'cancel', seen: 1 }); moveTo(w, T.from); P(true); } else if (t('tk')) { const T = J('trial' + w, {}); GM_setValue('trial' + w, { ...T, seen: 1 }); moveTo(w, T.to); P(true); } else if (t('td')) { GM_setValue('trial' + w, { ...J('trial' + w, {}), seen: 1 }); P(true); } else if (t('sch')) { shSub = 'map'; openSheet(w); } else if (t('rf')) { GM_setValue('tpq', Date.now()); toast('已送出：會打開傳送清單看一眼就關掉，不會傳送'); } else if ((b = t('o')) && !e.target.closest('.d')) { op = op === b.dataset.o ? '' : b.dataset.o; P(true); } };
            el.oninput = e => { if (e.target.matches('[data-q]')) { q = e.target.value.trim(); P(true); } }; el.onchange = e => { const x = e.target; if (x.matches('[data-so]')) so = x.value; else if (x.matches('[data-ok]')) ok = x.value === '1'; else if (x.matches('[data-ar]')) ar = x.value; else return; x.blur(); P(true); }; }

          // ── 整隊組合：把五隻的地圖＋掛機設定存成一組，一次套用、一次還原 ──
          const snap9 = name => { const o = { n: name, t: Date.now(), maps: {}, cfg: {} }; S5.forEach(i => { o.maps[i] = GM_getValue('home' + i, '') || st9(i).zone || ''; const c = J('cfg' + i, null), C = o.cfg[i] = {}; ((c && c.tabs) || []).forEach(t => { if (/^自動(販賣|販售|補給)/.test(t.name)) return; C[t.name] = t.items.filter(x => !x.dis).map(x => [x.i, x.v === true ? 1 : x.v === false ? 0 : x.v, String(x.label || '').slice(0, 6), x.k]); }); }); return o; };
          const diff9 = o => { const D = {}; S5.forEach(i => { const c = J('cfg' + i, null), L = []; ((c && c.tabs) || []).forEach(t => ((o.cfg[i] || {})[t.name] || []).forEach(a => { const x = t.items.find(y => y.i === a[0]); if (!x || x.k !== a[3] || x.dis || String(x.label || '').slice(0, 6) !== a[2]) return; const v = x.k === 'N' || x.k === 'S' ? a[1] : !!a[1]; if (String(x.v) !== String(v)) L.push({ tab: t.name, i: x.i, k: x.k, label: x.label, v, was: x.v }); })); D[i] = { map: o.maps[i] && o.maps[i] !== (GM_getValue('home' + i, '') || st9(i).zone) ? o.maps[i] : '', L }; }); return D; };
          const use9 = o => { const D = diff9(o); GM_setValue('teamPrev', snap9('套用前的樣子')); S5.forEach(i => { if (D[i].L.length) { const q = J('cfgq' + i, []); D[i].L.forEach(x => q.push({ tab: x.tab, i: x.i, k: x.k, label: x.label, v: x.v })); q.push({ scan: 1 }); GM_setValue('cfgq' + i, q); } if (D[i].map) moveTo(i, D[i].map); }); };
          { const el = mkBox('v8Team', pMap); let op = -1; const vt = v => v === true ? '開' : v === false ? '關' : v;
            const P = live9('v8Team', el, () => { const T = J('teamSets', []), pv = J('teamPrev', null);
              mh(el).innerHTML = `<div class="v3-h">整隊組合</div><div class="hint">把五隻現在的地圖和掛機設定（補血、技能、狩獵、寵物）存成一組，之後一次套用。補給清單和販賣清單不會動。</div>
                <div class="fl"><input class="v3-in" data-nm maxlength="16" placeholder="取個名字，例如 龍谷6樓穩定" aria-label="組合名稱"><button class="pb pri" data-sv>存現在的</button></div>
                ${T.map((o, k) => { const D = diff9(o), n = S5.reduce((a, i) => a + D[i].L.length, 0), mv = S5.filter(i => D[i].map), on = op === k; return `<div class="lr${on ? ' op' : ''}"><div class="lr-h" data-o="${k}"><div class="m"><b>${esc(o.n)}</b><small>${dt9(o.t)} 存的・${[...new Set(Object.values(o.maps))].slice(0, 2).map(esc).join('、')}</small></div><div class="r"><small>${n || mv.length ? `跟現在差 ${mv.length ? mv.length + ' 隻地圖' : ''}${mv.length && n ? '、' : ''}${n ? n + ' 項設定' : ''}` : '<span style="color:#9be65c">就是現在這樣</span>'}</small></div></div>
                  ${on ? `<div class="lr-d">${S5.map(i => D[i].map || D[i].L.length ? `<p><b>${esc(shortN3(i))}</b>：${D[i].map ? `去 ${esc(D[i].map)}` : ''}${D[i].map && D[i].L.length ? '；' : ''}${D[i].L.slice(0, 6).map(x => `${esc(String(x.label || x.tab).slice(0, 14))} ${esc(vt(x.was))}→${esc(vt(x.v))}`).join('、')}${D[i].L.length > 6 ? `…等 ${D[i].L.length} 項` : ''}</p>` : '').join('') || '<p>五隻都已經是這個樣子。</p>'}<div class="two"><button class="pb pri" data-use="${k}" ${n || mv.length ? '' : 'disabled'}>套用這一組</button><button class="pb" data-ov="${k}">用現在的蓋掉</button><button class="pb dan" data-del="${k}">刪掉</button></div></div>` : ''}</div>`; }).join('') || '<div class="none">還沒有存過組合</div>'}
                ${pv ? `<div class="v9n"><b>上次套用前的樣子還留著</b><p>${dt9(pv.t)} 套用前自動存的，不滿意可以整組還原。</p><button class="pb wide" data-bk>還原成套用前</button></div>` : ''}`; });
            el.onclick = e => { const t = k => e.target.closest('[data-' + k + ']'); let b; const T = J('teamSets', []); if (t('sv')) { const I = el.querySelector('[data-nm]'), n = I.value.trim() || `組合 ${T.length + 1}`; if (T.length >= 8) { toast('最多存 8 組，先刪掉不用的'); return; } if (!S5.every(i => (J('cfg' + i, null) || {}).tabs)) { toast('還有角色沒讀過掛機設定，先到「掛機設定」按重新讀'); return; } T.push(snap9(n)); GM_setValue('teamSets', T); I.value = ''; I.blur(); toast('已存成「' + n + '」'); P(true); } else if (b = t('use')) two9(b, '再按一次：五隻一起套用', () => { use9(T[+b.dataset.use]); toast('已送出，改設定每隻約 1 分鐘'); P(true); }); else if (b = t('ov')) two9(b, '再按一次：蓋掉', () => { T[+b.dataset.ov] = snap9(T[+b.dataset.ov].n); GM_setValue('teamSets', T); P(true); }); else if (b = t('del')) two9(b, '再按一次：刪掉', () => { T.splice(+b.dataset.del, 1); GM_setValue('teamSets', T); op = -1; P(true); }); else if (b = t('bk')) two9(b, '再按一次：整組還原', () => { const o = J('teamPrev', null); if (o) use9(o); toast('已送出：還原成套用前'); P(true); }); else if ((b = t('o')) && !e.target.closest('.lr-d')) { op = op === +b.dataset.o ? -1 : +b.dataset.o; P(true); } }; mv('#pcPty', pMap); }

          // ── 一隻一頁：狀態、目標、裝備、收益、能力寵物、死亡、設定 ──
          { const el = mkBox('v8Who', mkPane('who')), who = () => +((box.dataset.pg || '').match(/^who-c(\d)/) || [])[1] || 1;
            const P = live9('v8Who', el, () => { const i = who(), s = st9(i), A = J('abil' + i, null) || {}, G = goal9(i), ac = J('ac' + i, null), pets = (J('pets' + i, null) || {}).list || [], D = J('day' + i, {}), dn = k => { const r = D[k]; return r ? (r.g1 || 0) - (r.g0 || 0) + (r.man || 0) : null; }, days = [6, 5, 4, 3, 2, 1, 0].map(o => [dk9(o), dn(dk9(o))]), mx = Math.max(1, ...days.map(d => d[1] || 0)), E = earnBy(i, Date.now() - 7 * 864e5), dl = J('deathLog' + i, []).slice(-3).reverse(), li = cfgLint(i), Gr = gear9(i), gh = ghOf(i), bag = J('bag' + i, null) || {}, top = Object.keys(bag.items || {}).filter(n => n !== '天幣' && !(bag.eq || {})[n]).map(n => [n, +bag.items[n], (Math.round(mktNet(n)) || npc9(n)) * +bag.items[n]]).sort((a, b) => b[2] - a[2]).slice(0, 5);
              const em = J('emgLog' + i, []).filter(x => x[3] && Date.now() - x[0] < 864e5).length;
              mh(el).innerHTML = `<div class="v7p"><img data-im="p${i}" src="${IM('p' + i)}" alt=""><div><div><b>${esc(shortN3(i))}</b><small>${esc(String(s.lv || '').replace(/^Lv\.?/, ''))}　${esc(String(s.exp || '').replace(/^EXP\s*/, ''))}</small></div><div class="st"><b class="gold">${esc(s.gold || '—')}</b> 天幣<br>${gh == null ? '' : `每小時 ${sg(gh)}<br>`}${esc(s.zone || '')}</div></div></div>
                <div class="kp"><div><small>血量</small><b>${esc(String(s.hp || '—').replace(/^HP\s*/, ''))}</b></div><div><small>魔力</small><b>${esc(String(s.mp || '—').replace(/^MP\s*/, ''))}</b></div><div><small>防禦</small><b>${ac == null ? '—' : ac}</b></div><div><small>負重</small><b>${esc(s.weight || '—')}</b></div><div><small>飽食</small><b>${esc(s.food || '—')}</b></div><div><small>寵物</small><b>${esc(s.pets || '—')}</b></div></div>
                <div class="v4q">${[['map', '換地圖', 'i_tp'], ['bag', '背包', 'i_bag'], ['scr', '遊戲畫面', 'i_screen'], ['town', '回村', 'i_town'], ['wh', '存倉庫', 'i_wh'], ['rl', '重整', 'i_reload']].map(([k, t, ic]) => `<button class="pb" data-a="${k}"><img data-im="${ic}" src="${IM(ic)}" alt="">${t}</button>`).join('')}</div>
                <div class="v3-h">目標</div>${G.map(g => `<div class="v9o"><img data-im="${g[0]}" src="${IM(g[0])}" alt=""><div><b>${esc(g[1])}</b><small>${esc(g[2])}</small><span><i style="width:${Math.max(2, Math.min(100, g[3]))}%"></i></span></div></div>`).join('') || '<div class="none">資料累積中</div>'}
                <div class="v3-h">裝備</div>${Gr ? `<div class="v9w">${Object.keys(Gr.worn).map(k => `<div><small>${esc(k)}</small>${Gr.worn[k].map(x => `<b>${x.p ? '+' + x.p + ' ' : ''}${esc(x.n)}</b>`).join('')}</div>`).join('')}</div>${Gr.L.filter(o => o.gain > 0).slice(0, 2).map(o => gearRow(o, i)).join('')}` : ''}<button class="pb wide" data-a="gear">看全部升級建議</button>
                <div class="v3-h">最近 7 天淨賺</div><div class="v9d">${days.map(([k, v]) => `<div><em>${v == null ? '' : wan(v)}</em><i style="height:${v == null ? 2 : Math.max(2, v / mx * 64)}px"></i><small>${+k.slice(5, 7)}/${+k.slice(8)}</small></div>`).join('')}</div>
                ${Object.entries(E).filter(([, o]) => o.ms > 1800e3).sort((a, b) => b[1].gold / b[1].ms - a[1].gold / a[1].ms).slice(0, 4).map(([z, o]) => `<div class="v9k"><b>${esc(z)}</b><span>${(o.ms / 3600e3).toFixed(0)} 小時</span><em>${sg(o.gold / (o.ms / 3600e3))}／時</em></div>`).join('')}
                <div class="v3-h">背包最值錢的</div>${top.map(([n, c, v]) => `<div class="v9k" data-it="${esc(n)}">${ico(n)}<b>${esc(n)}</b><span>${fmt(c)} 個</span><em>${v ? wan(v) : '—'}</em></div>`).join('')}
                <div class="v3-h">能力和寵物</div><div class="ab6">${ABN.map(([k, zh]) => `<div><small>${esc(zh)}</small><b>${A[k] ?? '—'}</b><small>${A.tot && A.tot[k] != null && A.tot[k] !== A[k] ? '<i>+' + (A.tot[k] - A[k]) + '</i>' : '&nbsp;'}</small></div>`).join('')}</div>${pets.map(p => `<div class="v9k"><b>${esc(p[0])}</b><em>血量 ${esc(p[1])}</em></div>`).join('')}${(() => { const pa = (J('pets' + i, null) || {}).all || [], w = (J('petWant' + i, null) || ['貓']), KS = [...new Set(['貓', ...w.filter(k => k !== '不補'), ...pa.map(x => x[0])])], v = w.includes('不補') ? '不補' : w.join('、'); return `<div class="w1n"><span>寵物少了要補哪種<small>只補這種裡等級最高的，別種不會自己放</small></span><select class="v3-in" data-pw style="width:126px">${opts([...(w.length > 1 ? [[v, v]] : []), ...KS.map(k => [k, k]), ['不補', '不要自動補']], v)}</select></div>`; })()}
                <div class="v3-h">安全</div><div class="v9k"><b>最近 24 小時低血量回村</b><em>${em} 次</em></div>${dl.map(o => `<div class="v9k t"><b>${dt9(o.t)} 死在 ${esc(o.z || '不明')}</b><span>${esc(o.why || '')}</span></div>`).join('') || '<div class="v9k"><b>死亡紀錄</b><em>沒有</em></div>'}
                <div class="v3-h">掛機設定</div>${li.out.length ? li.out.map(o => `<p class="v9q ${o[0]}">${esc(o[1])}</p>`).join('') : '<p class="v9q ok">檢查過，沒有問題</p>'}<button class="pb wide" data-a="cfg">改這一隻的掛機設定</button>`; });
            el.onclick = e => { const i = who(), a = e.target.closest('[data-a]'), it = e.target.closest('[data-it]'); if (it) { window.__pipiBag('bag', it.dataset.it); return; } if (!a) return; const k = a.dataset.a; if (k === 'map') window.__pipiHunt(i); else if (k === 'bag') cardBtn(i, '[data-bag]'); else if (k === 'scr') cardBtn(i, '[data-rui]'); else if (k === 'gear') window.__pipiGear(i); else if (k === 'cfg') openCfg(i); else two9(a, '再按一次', () => sendCmd(i, { t: Date.now(), type: { town: 'town', wh: 'wh', rl: 'reload' }[k] })); }; el.onchange = e => { if (e.target.matches('[data-pw]')) { GM_setValue('petWant' + who(), e.target.value.split('、')); e.target.blur(); toast('改好了'); P(true); } }; }

          // ── 改設定紀錄：每次在中控改了什麼都記下來，按一下改回去 ──
          { const NM = { sandCfg: '沙漏羽毛設定', autoCap: '每天最多自動買箱', sellAll: '自動賣清單', whRule: '存倉庫規則', whAt: '負重幾 % 存倉', whKeep: '身上要留的數量', protect: '保護清單', cashNo: '變現清單要留的', tpMob: '怪太多就瞬移', emgOn: '血量太低就回村', emgMin: '血剩多少就回村', pkHome: '被玩家打就先回村躲', pkNote: '被玩家打就通知', goal: '每日目標', rareOn: '打到貴的東西通知', rareMin: '通知的金額', rareWatch: '一掉就通知的東西', pxWatch: '到價通知', reloadH: '定時重整', smartRl: '聰明重整', ptyAuto: '自動組隊', ptyLead: '隊長', ptySame: '跟隊長同地圖', autoCraft: '自動加工' }, PER = { petWant: '補放寵物', home: '固定地圖', wsw: '自動換杖', sched: '時段排程' };
            const KEYS = [...Object.keys(NM), ...S5.flatMap(i => Object.keys(PER).map(k => k + i))], nameOf = k => NM[k] || (/^cfg/.test(k) ? `${shortN3(+k.slice(-1))}的掛機設定` : `${shortN3(+k.slice(-1))}的${PER[k.slice(0, -1)]}`); let S = {}, tap = 0;
            const strip = v => { if (v && typeof v === 'object' && !Array.isArray(v) && 't' in v) { const o = { ...v }; delete o.t; return o; } return v; }, take = () => { const o = {}; KEYS.forEach(k => { o[k] = JSON.stringify(strip(GM_getValue(k, null))); }); return o; };
            const brief = v => v == null ? '沒設定' : v === true ? '開' : v === false ? '關' : typeof v === 'object' ? '' : String(v), tx = (k, a, b) => { const la = a && a.list || (Array.isArray(a) ? a : null), lb = b && b.list || (Array.isArray(b) ? b : null), s = x => typeof x === 'string' ? x : x && x.n || ''; if (la || lb) { const A = (la || []).map(s), B = (lb || []).map(s), p = B.filter(x => !A.includes(x)), m = A.filter(x => !B.includes(x)); return [p.length ? '加入 ' + p.slice(0, 4).join('、') : '', m.length ? '移除 ' + m.slice(0, 4).join('、') : ''].filter(Boolean).join('；') || '順序改了'; } if (b && typeof b === 'object') { const c = Object.keys({ ...a, ...b }).filter(x => JSON.stringify((a || {})[x]) !== JSON.stringify(b[x])); return c.slice(0, 4).map(x => /^[1-5]$/.test(x) ? shortN3(+x) : x === 'keep' && k === 'sandCfg' ? `要存 ${(a || {}).keep || '—'}% → ${b.keep}%` : ({ put: '', on: '開關' }[x] ?? x)).filter(Boolean).join('、') || '內容改了'; } return `${brief(a) || '有設定'} → ${brief(b) || '有設定'}`; };
            _st(() => { S = take(); }, 3000); document.addEventListener('pointerdown', () => { tap = Date.now(); }, true); document.addEventListener('change', () => { tap = Date.now(); }, true);
            window.__pipiUndoSeen = {}; _si(() => { if (!Object.keys(S).length) return; const N = take(), hot = Date.now() - tap < 9000, L = []; KEYS.forEach(k => { if (N[k] !== S[k] && hot && !(k in window.__pipiUndoSeen)) L.push({ t: Date.now(), k, a: JSON.parse(S[k]), b: JSON.parse(N[k]) }); delete window.__pipiUndoSeen[k]; }); S = N;
              if (hot) S5.forEach(i => { const q = J('cfgq' + i, []).filter(x => 'v' in x), sig = JSON.stringify(q); if (!q.length || sig === window['__pq' + i]) return; window['__pq' + i] = sig; const c = J('cfg' + i, null), R = q.map(x => { const t = c && c.tabs && c.tabs.find(y => y.name === x.tab), y = t && t.items.find(z => z.i === x.i); return y ? { tab: x.tab, i: x.i, k: x.k, label: x.label, v: y.v, nv: x.v } : null; }).filter(x => x && String(x.v) !== String(x.nv)); if (R.length) L.push({ t: Date.now(), k: 'cfg' + i, q: R }); });
              if (L.length) GM_setValue('undoLog', J('undoLog', []).concat(L.map(x => JSON.stringify(x).length > 60000 ? { ...x, a: null, big: 1 } : x)).slice(-40)); }, 1200);
            const el = mkBox('v8Undo', pMore), vt = v => v === true ? '開' : v === false ? '關' : v; let f = 'all';
            const P = live9('v8Undo', el, () => { const A = J('undoLog', []), L = A.map((x, n) => ({ x, n })).reverse().filter(o => f === 'all' || (f === 'cfg' ? /^cfg/.test(o.x.k) : f === 'home' ? /^home/.test(o.x.k) : !/^(cfg|home)/.test(o.x.k))), cap = lim('v8Undo', f);
              mh(el).innerHTML = `${chips([['all', '全部'], ['home', '換地圖'], ['cfg', '掛機設定'], ['rule', '自動規則']], f, 'f')}${L.slice(0, cap).map(({ x, n }) => `<div class="v9u"><div class="m"><b>${esc(nameOf(x.k))}</b><small>${dt9(x.t)}・${esc(x.q ? x.q.slice(0, 3).map(y => `${String(y.label || y.tab).slice(0, 12)} ${vt(y.v)}→${vt(y.nv)}`).join('、') + (x.q.length > 3 ? `…共 ${x.q.length} 項` : '') : tx(x.k, x.a, x.b))}</small></div>${x.un ? '<span class="ch">已改回</span>' : x.big ? '' : `<button class="pb sm" data-u="${n}">改回去</button>`}</div>`).join('') || '<div class="none">還沒有紀錄，之後在中控改的設定都會記在這裡</div>'}${moreB('v8Undo', L.length)}<div class="hint">留最近 40 次。改回固定地圖時，角色也會傳送回去。</div>`; });
            el.onclick = e => { let b; if (b = e.target.closest('[data-f]')) { f = b.dataset.f; P(true); } else if (b = e.target.closest('[data-u]')) two9(b, '再按一次', () => { const A = J('undoLog', []), x = A[+b.dataset.u]; if (!x) return; if (x.q) { const i = x.k.slice(-1), q = J('cfgq' + i, []); x.q.forEach(y => q.push({ tab: y.tab, i: y.i, k: y.k, label: y.label, v: y.v })); q.push({ scan: 1 }); window['__pq' + i] = JSON.stringify(q.filter(y => 'v' in y)); GM_setValue('cfgq' + i, q); } else { window.__pipiUndoSeen[x.k] = 1; if (/^home/.test(x.k) && x.a) moveTo(+x.k.slice(-1), x.a); else GM_setValue(x.k, x.a && typeof x.a === 'object' && !Array.isArray(x.a) && x.k === 'sellAll' ? { ...x.a, t: Date.now() } : x.a); } x.un = 1; GM_setValue('undoLog', A); toast('已改回：' + nameOf(x.k)); P(true); }); }; }
          // ════ 7.0 第二輪：收益、事件、通知、賣掉存倉、掛機設定、公告、怪物掉落 重做；標題換清楚的字 ════
          const sw10 = (k, on, t, d) => `<div class="w1s"><div class="m"><b>${t}</b><small>${d}</small></div><button class="w1t ${on ? 'on' : ''}" data-tg="${k}" role="switch" aria-checked="${on}" aria-label="${esc(t)}"><i></i></button></div>`;
          const acc10 = (k, op, t, d, ch, c) => `<button class="w1a" data-ac="${k}"><span class="m"><b>${t}</b><small>${d}</small></span>${ch ? `<span class="ch ${c || 'ok'}">${ch}</span>` : ''}<i>${op ? '−' : '＋'}</i></button>`;
          const dayR = (i, k) => (J('day' + i, {}) || {})[k], netOf = r => r ? (r.g1 || 0) - (r.g0 || 0) + (r.man || 0) : 0;
          // 到「現在這個時間」為止淨賺多少（拿來跟昨天同一時間比）；自己花掉的加回去
          const till10 = off => { const a = day0(off), b = Date.now() - off * 864e5; let s = 0, n = 0; S5.forEach(i => { const sm = ((statsGet(i) || {}).samples || []).filter(e => e[0] >= a && e[0] <= b); if (sm.length < 5) return; n++; s += sm[sm.length - 1][3] - sm[0][3]; for (let k = 1; k < sm.length; k++) { const d = sm[k][3] - sm[k - 1][3]; if (d <= -20000) s -= d; } }); return n ? s : null; };
          { const el = mkBox('w1Cmp', pHome, pHome.querySelector('#v3Ov')); let T = 0, H = ''; live9('w1Cmp', el, () => { if (Date.now() - T > 60000) { T = Date.now(); const a = till10(0), b = till10(1), d = a != null && b ? a - b : null; H = d == null ? '' : `<div class="w1c">跟昨天這個時間比，<b style="color:${d >= 0 ? '#9be65c' : '#ff8a75'}">${d >= 0 ? '多賺' : '少賺'} ${wan(Math.abs(d))}（${Math.round(Math.abs(d) / Math.abs(b) * 100)}%）</b></div>`; } mh(el).innerHTML = H; }); }

          // ── 收益：點一天，下面整段換成那一天 ──
          { const el = mkBox('w1Day', mkPane('who')); let sel1 = '', hs = null, hT = 0, sr = 'd';
            const hours = () => { if (hs && Date.now() - hT < 300000) return hs; hT = Date.now(); const B = Array.from({ length: 24 }, () => [0, 0]), t7 = Date.now() - 7 * 864e5; S5.forEach(i => { const S = (statsGet(i) || {}).samples || []; for (let k = 1; k < S.length; k++) { const a = S[k - 1], b = S[k], dt = b[0] - a[0], g = b[3] - a[3]; if (b[0] < t7 || b[4] !== a[4] || dt <= 0 || dt > 300000 || g <= -20000) continue; const h = new Date(b[0]).getHours(); B[h][0] += dt; B[h][1] += g; } }); return hs = B.map(x => x[0] >= 18e5 ? x[1] / (x[0] / 36e5) : null); };
            const P = live9('w1Day', el, () => { const KS = [...new Set(S5.flatMap(i => Object.keys(J('day' + i, {}) || {})))].sort().slice(-14), k = KS.includes(sel1) ? sel1 : KS[KS.length - 1]; if (!k) { el.innerHTML = '<div class="none">還沒有每日紀錄</div>'; return; }
              const N = KS.map(x => S5.reduce((a, i) => a + netOf(dayR(i, x)), 0)), mx = Math.max(1, ...N), R = S5.map(i => [i, dayR(i, k)]).filter(x => x[1]), sum = f => R.reduce((a, [, r]) => a + (+r[f] || 0), 0), net = R.reduce((a, [, r]) => a + netOf(r), 0), mi = sum('m'), d = new Date(k + 'T00:00:00'), td = k === dk9(0), wk = '日一二三四五六'[d.getDay()];
              const full = td ? (Date.now() - day0()) / 60000 : 1440, fx = sum('fx') || mi, rs = sum('rs'), tw = sum('tw'), off = Math.max(0, full * R.length - mi), tt = fx + off || 1, seg = [['打怪', fx - rs - tw, '#9be65c'], ['回魔', rs, '#4a9df0'], ['在村莊', tw, '#f2b04a'], ['沒掛到', off, '#ff5f48']].filter(x => x[1] > 0.5);
              const flow = [['打怪撿到', sum('mg'), 1], ['自動賣東西', sum('sl'), 1], ['離線掛機', sum('of'), 1], ['補給、傳送', -sum('sp'), 0], ['買沙漏箱等', -sum('man'), 0]].filter(x => x[1]), fm = Math.max(1, ...flow.map(x => Math.abs(x[1]))), top = Math.max(1, ...R.map(([, r]) => netOf(r)));
              const HR = hours(), hv = HR.filter(v => v != null), hm = Math.max(1, ...hv), best = HR.indexOf(Math.max(...hv)), wst = HR.indexOf(Math.min(...hv));
              const t0 = sr === 'd' ? d.getTime() : Date.now() - 7 * 864e5, t1 = sr === 'd' ? t0 + 864e5 : Date.now() + 1, O = {}; let st = 0; S5.forEach(i => ((statsGet(i) || {}).ev || []).forEach(e => { if (e[1] !== 'sell' || e[0] < t0 || e[0] >= t1) return; const r = O[e[2]] || (O[e[2]] = [0, 0]); r[0] += e[4] || 1; r[1] += e[3]; st += e[3]; })); const SK = Object.keys(O).sort((a, b) => O[b][1] - O[a][1]);
              mh(el).innerHTML = `<div class="v3-h">每天淨賺，點一天看明細</div><div class="w1b" style="--n:${KS.length}">${KS.map((x, n) => `<button data-d="${x}" class="${x === k ? 'on' : ''}" aria-label="${x}"><em>${N[n] >= 1e6 ? Math.round(N[n] / 1e4) : ''}</em><i style="height:${Math.max(3, Math.max(0, N[n]) / mx * 96)}px"></i><small>${+x.slice(8)}</small></button>`).join('')}</div><div class="hint" style="margin:0 0 12px">柱子上的數字單位是萬。</div>
                <div class="w1h"><div><small>${d.getMonth() + 1}/${d.getDate()}（${wk}）${td ? '到現在' : ''}</small><b>${sg(net)}</b></div><div><small>每隻每小時</small><b>${mi ? sg(net / (mi / 60)) : '—'}</b></div><div><small>死亡</small><b class="${sum('d') ? 'no' : ''}">${sum('d')} 次</b></div></div>
                <div class="v3-h">錢從哪來、花到哪</div>${flow.map(([t, v, p]) => `<div class="w1f"><b>${t}</b><span><i class="${p ? '' : 'o'}" style="width:${Math.max(2, Math.abs(v) / fm * 100)}%"></i></span><em class="${p ? '' : 'no'}">${v >= 0 ? '+' : '−'}${wan(Math.abs(v))}</em></div>`).join('')}<div class="hint">淨賺沒有扣「買沙漏箱等」（一次花超過 2 萬的），只看掛機本身賺多少。</div>
                <div class="v3-h">五隻各賺多少</div>${R.slice().sort((a, b) => netOf(b[1]) - netOf(a[1])).map(([i, r]) => `<div class="w1f p" data-p="${i}"><b>${esc(shortN3(i))}</b><span><i style="width:${Math.max(2, netOf(r) / top * 100)}%"></i></span><em>${wan(netOf(r))}</em><small>${r.lv1 > r.lv0 ? `<u>${r.lv0} 升 ${r.lv1} 級</u>` : `${r.lv1 || '—'} 級，經驗 ${(+r.e1 || 0).toFixed(1)}%`}${r.d ? `・死 ${r.d} 次` : ''}${r.z ? '・' + esc(r.z) : ''}</small></div>`).join('')}
                <div class="v3-h">時間花在哪</div><div class="w1g">${seg.map(([t, v, c]) => `<i style="width:${v / tt * 100}%;background:${c}"></i>`).join('')}</div><div class="w1l">${seg.map(([t, v, c]) => `<span><i style="background:${c}"></i>${t} <b>${(v / tt * 100).toFixed(v / tt < .1 ? 1 : 0)}%</b>（每隻 ${v / R.length >= 90 ? (v / R.length / 60).toFixed(1) + ' 小時' : Math.round(v / R.length) + ' 分'}）</span>`).join('')}</div>
                ${hv.length > 3 ? `<div class="v3-h">一天裡哪幾點比較賺</div><div class="w1b h" style="--n:24">${HR.map((v, n) => `<div class="${n === best ? 'on' : ''}"><i style="height:${v == null ? 2 : Math.max(3, Math.max(0, v) / hm * 70)}px"></i><small>${n % 3 ? '' : n}</small></div>`).join('')}</div><div class="hint">最近 7 天平均，一隻每小時：最好 ${best} 點 ${wan(HR[best])}，最差 ${wst} 點 ${wan(HR[wst])}。買東西的錢不算。</div>` : ''}
                <div class="v3-h">自動賣掉的東西　${wan(st)}</div>${chips([['d', td ? '今天' : '這一天'], ['w', '最近 7 天']], sr, 'sr')}${SK.slice(0, lim('w1Day', k + sr, 8)).map(n => `<div class="v9k" data-it="${esc(n)}">${ico(n)}<b>${esc(n)}</b><span>${fmt(O[n][0])} 個</span><em>+${wan(O[n][1])}</em></div>`).join('') || '<div class="none">沒有賣東西</div>'}${moreB('w1Day', SK.length)}`; });
            el.onclick = e => { const t = q => e.target.closest('[data-' + q + ']'); let b; if (b = t('d')) { sel1 = b.dataset.d; P(true); } else if (b = t('sr')) { sr = b.dataset.sr; P(true); } else if (b = t('p')) goSub('who', 'c' + b.dataset.p); else if (b = t('it')) window.__pipiBag('all', b.dataset.it); }; }

          // ── 事件：同一次重新登入的十幾行併成一行，分類看 ──
          { const el = mkBox('w1Ev', pMore); let c = 'imp', w = 0, op = ''; const CT = { imp: '重要的', bad: '出問題', buy: '買賣沙漏', map: '換圖回村', set: '改設定', log: '登入', all: '全部' };
            const kind = t => /被玩家|受到玩家/.test(t) ? 'bad' : /補給檢查|隊伍檢查|行情更新|自動匯出/.test(t) ? 'misc' : /沙漏|🛒|📦|💸|賣/.test(t) && !/⚠|❌/.test(t) ? 'buy' : /⚠|❌|💀|💥|失敗|死亡/.test(t) ? 'bad' : /🔄|➡|🔑|👤|🎮 按|📜|⚔|✅ 掛機中|🔌|📊|💤|📡|▶/.test(t) ? 'log' : /⚙|🖥|📌/.test(t) ? 'set' : /🧭|🏠|🩸|🎮|🧪|已傳送/.test(t) ? 'map' : 'misc';
            const clean = t => String(t).replace(/^[^\u4e00-\u9fff0-9A-Za-z「〔]+/, '').replace(/^記下離線戰報.*?累積經驗 ([+\d,]+) 獲得天幣 ([+\d,]+).*/, '離線那段：經驗 $1，天幣 $2').slice(0, 160);
            const P = live9('w1Ev', el, () => { const A = (J(LOG_KEY, []) || []).filter(e => !/🟢/.test(e[2]) && (!w || e[1] === w)), G = [], last = {}, rt = {}, mg = {}; const t0 = day0();
              A.forEach(e => { const k = kind(e[2]), x = e[2], r = rt[e[1]]; if (/🩸 血量剩/.test(x)) { if (r && e[0] - r.t1 < 180000) { r.t1 = e[0]; r.s.push(e); r.ag++; r.dn = 0; return; } G.push(rt[e[1]] = { k: 'bad', rt: 1, ag: 1, dn: 0, t: e[0], t1: e[0], i: e[1], s: [e] }); return; }
                if (r && !/💀|💥|補給檢查|隊伍檢查|行情更新|組隊完成|🐾|飽食/.test(x) && (r.dn ? e[0] - r.t1 < 5000 && k === 'log' : e[0] - r.t < 900000)) { r.t1 = e[0]; r.s.push(e); if (/✅ 掛機中/.test(x)) { r.dn = 1; r.t2 = e[0]; } return; }
                const mk = /🐾/.test(x) ? 'p' : k === 'map' ? 'm' : ''; if (mk) { const g = mg[mk + e[1]]; if (g && e[0] - g.t1 < 60000) { g.t1 = e[0]; g.s.push(e); return; } const n = { k, mk, t: e[0], t1: e[0], i: e[1], s: [e] }; mg[mk + e[1]] = n; G.push(n); return; } if (k === 'log') { const g = last[e[1]]; if (g && e[0] - g.t1 < 90000) { g.t1 = e[0]; g.s.push(e); return; } const n = { k, t: e[0], t1: e[0], i: e[1], s: [e] }; last[e[1]] = n; G.push(n); } else G.push({ k, t: e[0], t1: e[0], i: e[1], s: [e] }); });
              G.forEach(g => { if (g.rt) { const j = g.s.map(e => e[2]).join('|'), y = (pk12().find(x => x.i === g.i && x.t1 >= g.t - 60000 && x.t <= g.t1 + 5000) || {}).n || '', p = (j.match(/血量剩 (\d+)%/) || [])[1], sc = g.dn ? Math.round((g.t2 - g.t) / 1000) : 0; g.x = `血剩 ${p}%${y ? `，被玩家 ${y} 打` : ''}，${/已回到村莊/.test(j) ? `回村補血${g.ag > 1 ? `（連續 ${g.ag} 次）` : ''}` : /就倒下/.test(j) ? '還沒回到村莊就倒下' : '沒有回成村莊'}${sc ? `，${sc < 90 ? sc + ' 秒' : Math.round(sc / 60) + ' 分鐘'}後恢復掛機` : ''}`; return; }
                if (g.mk && g.s.length > 1) { const X = g.s.map(e => e[2]), o = X.filter(s => /放出寵物/.test(s)), to = X.map(s => (s.match(/傳送到：(.+)/) || [])[1]).filter(Boolean).pop(); g.x = o.length ? `補放寵物 ${o.length} 隻：${o.map(s => s.replace(/^.*放出寵物：/, '')).join('、')}` : to ? `傳送到${to}` : clean(X[X.length - 1]); return; }
                if (g.k !== 'log') { g.x = clean(g.s[0][2]); return; } const j = g.s.map(e => e[2]).join('|'), sec = Math.round((g.t1 - g.t) / 1000), why = /被踢回/.test(j) ? '伺服器登出' : /閒置登出/.test(j) ? '閒置太久被登出' : /連線中斷/.test(j) ? '連線中斷' : /頁面載入/.test(j) ? '重新整理' : ''; g.sec = /掛機中/.test(j) ? sec : 0; g.kick = /被踢回/.test(j); g.x = /掛機中/.test(j) ? `${g.kick ? '伺服器登出，' : why ? why + '，' : ''}${sec} 秒後恢復掛機` : g.s.length === 1 ? clean(g.s[0][2]) : `${why || '登入'}（${g.s.length} 個步驟）`; });
              const pv = {}; G.forEach(g => { if (g.k !== 'log' || !g.sec) return; const p = pv[g.i]; g.odd = g.kick && p && g.t - p < 50 * 60000; pv[g.i] = g.t; }); const TK = G.filter(g => g.kick && g.t >= t0), TS = TK.filter(g => g.sec), avg = TS.length ? Math.round(TS.reduce((a, g) => a + g.sec, 0) / TS.length) : 0;
              const F = { imp: g => g.k === 'bad' || g.k === 'buy' && /買到|吃了|少了|不夠/.test(g.x) || g.k === 'map' && !/打開傳送清單/.test(g.x) || g.odd || g.k === 'log' && /閒置|中斷/.test(g.x), all: () => 1 }, L = G.filter(F[c] || (g => g.k === c)).reverse(), cap = lim('w1Ev', c + w, 30), CO = { bad: '#ff5f48', buy: '#f2b04a', map: '#3ff0dc', set: '#b98cff', log: '#8f7a5e', misc: '#8f7a5e' }; let day = '';
              mh(el).innerHTML = `<div class="kp two"><div><small>今天被登出又自動登回</small><b>${TK.length} 次</b></div><div><small>平均多久恢復</small><b>${avg ? avg + ' 秒' : '—'}</b></div></div><div class="hint" style="margin:0 0 12px">遊戲伺服器大約每 60 分鐘會把每隻登出一次，腳本會自己登回去，這種正常的只放在「登入」裡。</div>${chips(Object.entries(CT), c, 'c')}${chips([[0, '全部'], ...S5.map(i => [i, shortN3(i)])], w, 'w')}
                ${L.slice(0, cap).map(g => { const d = new Date(g.t), dl = (d.getMonth() + 1) + '/' + d.getDate(), id = g.t + '_' + g.i, o = op === id, hd = dl !== day ? `<div class="w1d">${d.toDateString() === new Date().toDateString() ? '今天' : dl}</div>` : ''; day = dl; return `${hd}<div class="w1e" style="--c:${CO[g.k]}" ${g.s.length > 1 ? `data-o="${id}"` : ''}><time>${pad(d.getHours())}:${pad(d.getMinutes())}</time><div><b>${g.i >= 1 && g.i <= 5 ? esc(shortN3(g.i)) : '中控'}</b>${esc(g.x)}${o ? `<p>${g.s.map(e => { const y = new Date(e[0]); return `${pad(y.getHours())}:${pad(y.getMinutes())}:${pad(y.getSeconds())}　${esc(clean(e[2]))}`; }).join('<br>')}</p>` : ''}</div>${g.s.length > 1 ? `<i>${o ? '−' : '＋'}</i>` : ''}</div>`; }).join('') || '<div class="none">沒有這一類的紀錄</div>'}${moreB('w1Ev', L.length)}`; });
            el.onclick = e => { let b; if (b = e.target.closest('[data-c]')) { c = b.dataset.c; P(true); } else if (b = e.target.closest('[data-w]')) { w = +b.dataset.w; P(true); } else if (b = e.target.closest('[data-o]')) { op = op === b.dataset.o ? '' : b.dataset.o; P(true); } }; }

          // ── 手機通知和重整：一行一個開關 ──
          { const el = mkBox('w1Push', pAuto), pc = location.hostname === 'pipilineage.com';
            const P = live9('w1Push', el, () => { const on = J('rareOn', true), min = +J('rareMin', 100000) || 100000, W = J('rareWatch', []) || [], R = (J('rareLog', []) || []).slice(-8).reverse(), gl = +J('goal', 0) || 0, rh = +J('reloadH', 0) || (J('ptyAuto', false) ? 3 : RELOAD_HOURS), X = J('pxWatch', []) || [], tp = pc ? J('ntfyTopic', '') : '';
              mh(el).innerHTML = `<div class="v3-h">一定會通知的</div><div class="hint" style="margin:0 0 12px">死亡、卡住超過 10 分鐘、負重到 45%、保護的東西入手、試地圖結果、遊戲改版，還有每天早上 8 點的戰報。</div>
                <div class="v3-h">你可以選的</div>${sw10('rareOn', on, '打到貴的東西', `一次掉落超過 ${wan(min)} 就通知`)}
                <div class="w1n"><span>金額門檻</span><button class="pb sm" data-mn="-1" aria-label="降低門檻">−</button><b>${wan(min)}</b><button class="pb sm" data-mn="1" aria-label="提高門檻">＋</button></div>
                <div class="w1n g"><span>每天五隻要賺到<small>${gl ? '賺到這個數字就通知' : '還沒設，不會通知'}</small></span><button class="pb sm" data-gl="-1" aria-label="減少目標">−</button><b>${gl ? wan(gl) : '不設'}</b><button class="pb sm" data-gl="1" aria-label="增加目標">＋</button></div>
                <div class="v3-h">一掉就通知的東西</div><div class="w1x">${W.map(n => `<span>${ico(n)}${esc(n)}<button data-dl="${esc(n)}" aria-label="移除 ${esc(n)}">✕</button></span>`).join('') || '<small>還沒有指定</small>'}</div><div class="fl"><input class="v3-in" data-ad placeholder="物品名稱，例如 魔法寶石" list="w1Items"><button class="pb" data-adb>加入</button></div><datalist id="w1Items">${[...new Set(S5.flatMap(i => Object.keys((J('bag' + i, null) || {}).items || {})))].slice(0, 200).map(n => `<option value="${esc(n)}">`).join('')}</datalist>
                <div class="v3-h">到價通知　${X.length} 項</div>${X.map((x, k) => `<div class="v9k">${ico(x.n)}<b>${esc(x.n)}</b><span>${esc(pxTxt(x))}</span><button class="pb sm" data-px="${k}">移除</button></div>`).join('') || '<div class="hint" style="margin:0 0 12px">在寶庫點一樣東西就能設。</div>'}
                <div class="v3-h">最近打到的貴東西</div>${R.map(r => `<div class="v9k">${ico(r[2])}<b>${esc(r[2])}${r[3] > 1 ? ' ×' + r[3] : ''}</b><span>${esc(shortN3(r[1]))} ${dt9(r[0])}</span><em>${r[4] ? wan(r[4]) : ''}</em></div>`).join('') || '<div class="none">還沒有</div>'}
                <div class="v3-h">自動重整和補開視窗</div><div class="w1n"><span>多久重整一次<small>一次約 20 秒</small></span><button class="pb sm" data-rh="-1" aria-label="縮短">−</button><b>${rh} 小時</b><button class="pb sm" data-rh="1" aria-label="拉長">＋</button></div>
                ${sw10('smartRl', J('smartRl', true) !== false, '掛機正常就先不重整', '時間到先看狀況，正常就延後，最多連續 12 小時')}${sw10('autoOpen', !!J('autoOpen', false), '視窗不見自動補開', '某一隻超過 5 分鐘沒回報，就由其他視窗補開一個')}
                ${pc ? `<div class="v3-h">手機怎麼收</div><div class="hint" style="margin:0 0 8px">手機裝「ntfy」，訂閱這個主題。</div><div class="fl"><input class="v3-in" data-tp readonly value="${esc(tp)}"><button class="pb" data-cp>複製</button><button class="pb pri" data-ts>發測試</button></div>` : '<div class="hint">手機要裝「ntfy」並訂閱主題，主題名稱只在電腦的中控顯示。</div>'}`; });
            const step = (L, v, d) => { let k = L.findIndex(x => x >= v); if (k < 0) k = L.length - 1; return L[Math.max(0, Math.min(L.length - 1, k + d))]; };
            el.onclick = e => { const t = q => e.target.closest('[data-' + q + ']'); let b; if (b = t('tg')) { const k = b.dataset.tg, now = k === 'autoOpen' ? !!J(k, false) : J(k, true) !== false; GM_setValue(k, !now); toast(now ? '已關閉' : '已開啟'); P(true); } else if (b = t('mn')) { GM_setValue('rareMin', step([1e4, 3e4, 5e4, 1e5, 2e5, 3e5, 5e5, 1e6, 3e6], +J('rareMin', 1e5) || 1e5, +b.dataset.mn)); P(true); } else if (b = t('gl')) { GM_setValue('goal', step([0, 3e6, 5e6, 6e6, 7e6, 8e6, 9e6, 1e7, 1.1e7, 1.2e7, 1.5e7, 2e7], +J('goal', 0) || 0, +b.dataset.gl)); P(true); } else if (b = t('rh')) { const rh = +J('reloadH', 0) || 3; GM_setValue('reloadH', step([1, 2, 3, 6], rh, +b.dataset.rh)); P(true); } else if (b = t('dl')) { GM_setValue('rareWatch', (J('rareWatch', []) || []).filter(n => n !== b.dataset.dl)); P(true); }
              else if (t('adb')) { const I = el.querySelector('[data-ad]'), v = I.value.trim(), W = J('rareWatch', []) || []; if (v && !W.includes(v)) GM_setValue('rareWatch', [...W, v]); I.value = ''; I.blur(); P(true); } else if (b = t('px')) { GM_setValue('pxWatch', (J('pxWatch', []) || []).filter((x, k) => k !== +b.dataset.px)); P(true); } else if (t('cp')) { try { navigator.clipboard.writeText(J('ntfyTopic', '')); } catch (x) {} toast('已複製'); } else if (t('ts')) { try { GM_xmlhttpRequest({ method: 'POST', url: 'https://ntfy.sh/', headers: { 'Content-Type': 'application/json' }, data: JSON.stringify({ topic: J('ntfyTopic', ''), title: '皮皮中控 測試推播', message: '收到這則就代表手機推播是通的', priority: 3 }) }); toast('已送出，看手機有沒有收到'); } catch (x) { toast('送出失敗'); } } }; }

          // ── 自動賣掉、存倉庫：兩份清單直接看得到，點 ✕ 就拿掉 ──
          { const el = mkBox('w1Sell', pAuto); let f = 'sell', q = '';
            const P = live9('w1Sell', el, () => { const SA = J('sellAll', null), SL = (SA && SA.list) || [], WR = J('whRule', {}) || {}, PU = Object.keys(WR).filter(k => WR[k] === 'put'), at = +J('whAt', 40), PER = S5.map(i => [i, J('sell' + i, null)]), L = (f === 'sell' ? SL : PU).filter(n => !q || n.includes(q)), have = n => S5.reduce((a, i) => a + (+(((J('bag' + i, null) || {}).items || {})[n]) || 0), 0), cap = lim('w1Sell', f + q, 24), v = n => (f === 'sell' ? npc9(n) || Math.round(mktNet(n)) : Math.round(mktNet(n)) || npc9(n)); L.sort((a, b) => v(b) - v(a) || have(b) - have(a));
              mh(el).innerHTML = `<div class="w1n"><span>負重到多少就回村存倉<small>存完自己傳回固定地圖</small></span><button class="pb sm" data-at="-1" aria-label="降低">−</button><b>${at ? at + '%' : '不存'}</b><button class="pb sm" data-at="1" aria-label="提高">＋</button></div>
                <div class="v3-h">五隻的販賣清單</div>${PER.map(([i, r]) => { if (!r || !r.list) return `<div class="v9k"><b>${esc(shortN3(i))}</b><span>還沒回報</span></div>`; const miss = SL.filter(n => !r.list.includes(n)), can = miss.filter(n => r.bag && r.bag.includes(n)), ex = r.list.filter(n => !SL.includes(n)); return `<div class="w1p ${!r.on || can.length ? 'wn' : ''}"><b>${esc(shortN3(i))}</b><span>${!r.on ? '遊戲裡的自動販賣沒有開' : can.length || ex.length ? `有 ${can.length + ex.length} 樣正在同步` : miss.length ? `已同步；另外 ${miss.length} 樣要等撿到才加得進去` : '全部同步好了'}</span></div>`; }).join('')}
                <div class="v3-h">清單</div>${chips([['sell', `自動賣掉 ${SL.length}`], ['put', `存進倉庫 ${PU.length}`]], f, 'f')}<div class="fl"><input class="v3-in" data-q placeholder="找物品，清單裡沒有的可以加進來" value="${esc(q)}"></div>
                ${q && !(f === 'sell' ? SL : PU).includes(q) ? (() => { const H = [...new Set(S5.flatMap(i => Object.keys((J('bag' + i, null) || {}).items || {}).concat(Object.keys((J('whInv' + i, null) || {}).items || {}))))].filter(n => n.includes(q) && !(f === 'sell' ? SL : PU).includes(n)).slice(0, 5); return H.map(n => `<div class="v9k">${ico(n)}<b>${esc(n)}</b><button class="pb sm pri" data-add="${esc(n)}">${f === 'sell' ? '加進自動賣' : '加進存倉'}</button></div>`).join(''); })() : ''}
                ${L.slice(0, cap).map(n => `<div class="v9k">${ico(n)}<b>${esc(n)}</b><span>${have(n) ? '身上 ' + fmt(have(n)) : ''}</span><em>${v(n) ? fmt(v(n)) : ''}</em><button class="pb sm" data-rm="${esc(n)}">拿掉</button></div>`).join('') || '<div class="none">沒有符合的</div>'}${moreB('w1Sell', L.length)}<div class="hint">${f === 'sell' ? '數字是一個賣給商店大約多少。' : '數字是交易所行情。存進去免費，領出來每種 30 天幣。'}拿掉之後那樣東西會留在身上。</div>`; });
            el.onclick = e => { const t = k => e.target.closest('[data-' + k + ']'); let b; if (b = t('f')) { f = b.dataset.f; P(true); } else if (b = t('at')) { const A = [0, 30, 35, 40, 45], k = Math.max(0, A.indexOf(+J('whAt', 40))); GM_setValue('whAt', A[Math.max(0, Math.min(4, k + +b.dataset.at))]); P(true); } else if (b = t('rm')) two9(b, '確定拿掉', () => { setState(b.dataset.rm, 'keep'); P(true); }); else if (b = t('add')) two9(b, '再按一次', () => { setState(b.dataset.add, f); q = ''; P(true); }); };
            el.oninput = e => { if (e.target.matches('[data-q]')) { q = e.target.value.trim(); P(true); } }; }

          // ── 掛機設定：一節一節收起來，標題就看得到現在的狀態 ──
          { const el = mkBox('w1Set', pAuto); el.innerHTML = ['lint', 'wsw', 'tp', 'std', 'more'].map(k => `<div data-h="${k}"></div><div data-b="${k}" class="w1bd" style="display:none"></div>`).join(''); const B = k => el.querySelector(`[data-b="${k}"]`), Q = { lint: '#v5Lint', wsw: '#v5Wsw', tp: '#v3Tp', std: '#v3Std' }; let op = '';
            for (const k in Q) { const x = box.querySelector(Q[k]); if (x) B(k).appendChild(x); } ['#pcBatch', '#pcCopy'].forEach(s => { const x = box.querySelector(s); if (x) { const d = x.closest('#pcCopy') ? x : x; B('more').appendChild(d); } });
            const P = () => { if (!el.offsetParent) return; const n = S5.reduce((a, i) => a + cfgLint(i).out.length, 0), ws = S5.filter(i => (J('wsw' + i, null) || {}).on).length, M = J('clsStdMeta', {}) || {}, bad = S5.filter(i => { const o = J('stdOk' + i, null); return o && o.ok === false; }).length, tm = Math.round(+J('tpMob', 6) || 6), em = J('emgOn', true) !== false;
              const H = { lint: ['設定健檢、血量太低就回村', '補血順序、補給清單有沒有問題', n ? n + ' 件要看' : em ? '沒有問題' : '低血量回村沒開', n || !em ? 'bad' : 'ok'], wsw: ['法師自動換杖', '魔力低換瑪那魔杖，回滿換回天使魔杖', ws ? ws + ' 隻開著' : '沒有開', ws ? 'ok' : 'wn'], tp: ['怪太多就瞬移', '五隻用同一個數字', `超過 ${tm} 隻`, 'ok'], std: ['同職業用一樣的設定', Object.keys(M).map(c => `${c}照${shortN3(+M[c].src)}`).join('、') || '還沒選標準', bad ? bad + ' 隻不一樣' : '一致', bad ? 'wn' : 'ok'], more: ['進階：一次改一個開關、比對差異', '找設定名稱，五隻一起開或關', '', '']};
              for (const k in H) { const h = acc10(k, op === k, ...H[k]), e = el.querySelector(`[data-h="${k}"]`); if (e._h !== h) { e._h = h; e.innerHTML = h; } B(k).style.display = op === k ? '' : 'none'; } };
            _fp.w1Set = P; _si(() => { if (!document.hidden) P(); }, 5000);
            el.addEventListener('click', e => { const b = e.target.closest('[data-ac]'); if (!b) return; op = op === b.dataset.ac ? '' : b.dataset.ac; P(); if (op && Q[op]) { const f = _fp[Q[op].slice(1)] || null; if (f) f(); } }); window.__pipiSet = k => { op = k; goSub('auto', 'set'); }; }

          // ── 公告：最新的直接攤開 ──
          { const el = mkBox('w1News', pMore, box.querySelector('#pcOff')), tx0 = t => String(t).split('\n').map(s => s.trim()).filter(s => s && !/^(✕|×|新|確定|關閉)$/.test(s)); let op = 0, first = true;
            const P = live9('w1News', el, () => { const vb = ([v, L], o) => { const d = /^\d+\/\d+$/.test(L[0] || '') ? L[0] : '', T = d ? L.slice(1) : L; return o ? `<h4>${esc(v)}</h4>${d ? `<em>${d}</em>` : ''}${T.map(s => `<p>${esc(s)}</p>`).join('')}` : `<details class="nw12"><summary>${esc(v)}　${d}　${esc(T[0] || '')}</summary>${T.map(s => `<p>${esc(s)}</p>`).join('')}</details>`; }; const N = (J('news', []) || []).filter((x, k, A) => A.findIndex(y => y.text.slice(0, 300) === x.text.slice(0, 300)) === k).map(x => /[\u4e00-\u9fff]/.test(x.title) ? x : { ...x, title: (tx0(x.text)[0] || '公告').slice(0, 24) }).filter(x => tx0(x.text).length > 1); { const V = N.filter(x => x.title === '改版說明'); if (V.length > 1) { const M = {}; V.forEach(x => { let c = null; tx0(x.text).forEach(s => { if (/^V\d/.test(s)) { c = []; (M[s] = M[s] || []).push(c); } else if (c) c.push(s); }); }); const num9 = v => v.slice(1).split('.').reduce((a, n) => a * 10000 + (+n || 0), 0), KS = Object.keys(M).sort((a, b) => num9(b) - num9(a)); if (KS.length) { N.splice(N.indexOf(V[0]), 1, { ...V[0], vs: KS.slice(0, 40).map(v => [v, M[v].sort((a, b) => b.join('').length - a.join('').length)[0]]) }); for (let k = N.length - 1; k >= 0; k--) if (N[k].title === '改版說明' && !N[k].vs) N.splice(k, 1); } } } let seen = 0; try { seen = +localStorage.getItem('pipiNewsSeen') || 0; } catch (e) {} if (first && N[0]) { first = false; op = N[0].t; }
              const tx = t => tx0(t).slice(0, 80), cap = lim('w1News', '', 8);
              mh(el).innerHTML = N.slice(0, cap).map(x => { const o = op === x.t, L = tx(x.text); return `<div class="w1w ${o ? 'op' : ''}"><button data-n="${x.t}"><span><b>${esc(x.title)}</b><small>${dt9(x.t)}${x.t > seen ? '・<u>新的</u>' : ''}　${o ? '' : esc(L.filter(s => s !== x.title && !/^V?\d[\d./]*$/.test(s))[0] || '').slice(0, 26)}</small></span><i>${o ? '−' : '＋'}</i></button>${o && x.vs ? `<div>${x.vs.slice(0, 9).map((v, k) => vb(v, !k)).join('')}${x.vs.length > 9 ? `<details class="nw12 mo"><summary>更早的 ${x.vs.length - 9} 版</summary>${x.vs.slice(9).map(v => vb(v, 0)).join('')}</details>` : ''}</div>` : o ? `<div>${L.filter((s, k) => k || s !== x.title).map(s => /^V\d/.test(s) ? `<h4>${esc(s)}</h4>` : /^\d+\/\d+$/.test(s) ? `<em>${s}</em>` : `<p>${esc(s)}</p>`).join('')}</div>` : ''}</div>`; }).join('') || '<div class="none">還沒有收到公告</div>' ; mh(el).insertAdjacentHTML('beforeend', moreB('w1News', N.length)); if (el.offsetParent && N[0] && seen < N[0].t) _st(() => { try { localStorage.setItem('pipiNewsSeen', String(Date.now())); } catch (e) {} }, 8000); });
            el.onclick = e => { const b = e.target.closest('[data-n]'); if (b) { op = op === +b.dataset.n ? 0 : +b.dataset.n; P(true); } }; }

          // ── 怪物掉落：先看現在這張圖最值錢的掉落，不用再點好幾層 ──
          { const el = mkBox('w1Mob', pMap, box.querySelector('#v6Mob')); let D = null, at = 0, z = '', md = 'it', op = '';
            const load = () => { if (D || Date.now() - at < 60000) return; at = Date.now(); fetch('https://raw.githubusercontent.com/xsos32-design/pipi-script/main/db/drops.json?t=' + Math.floor(Date.now() / 36e5)).then(r => r.json()).then(j => { D = (j && j.monsters) || null; P(true); }).catch(() => {}); };
            const P = live9('w1Mob', el, () => { load(); if (!D) { el.innerHTML = '<div class="none">掉落資料讀取中…</div>'; return; } const RG = [...new Set(D.flatMap(m => m.regions || []))].filter(r => !/尚未開放|未配置|強大怪物/.test(r)), my = [...new Set(S5.map(i => st9(i).zone).filter(Boolean))]; if (!z || !RG.includes(z)) z = my.find(x => RG.includes(x)) || RG[0];
              const MS = D.filter(m => (m.regions || []).includes(z)).sort((a, b) => (b.level || 0) - (a.level || 0)), I = {}; const av = d => ((d.minimum || 1) + (d.maximum || 1)) / 2, u = n => Math.round(mktNet(n)) || npc9(n); MS.forEach(m => (m.drops || []).forEach(d => { if (d.name === '金幣') return; const a = I[d.name] || (I[d.name] = { n: d.name, c: 0, w: [] }); a.c = Math.max(a.c, d.chance || 0); a.w.push([m.name, d.chance || 0, d.rateText]); }));
              const T = loot9(day0(), Date.now() + 1, 0).L.reduce((o, a) => (o[a.n] = a.q, o), {}), L = Object.values(I).map(a => ({ ...a, u: u(a.n) })).sort((a, b) => md === 'it' ? b.u * b.c - a.u * a.c || b.c - a.c : b.u - a.u), cap = lim('w1Mob', z + md, 12), pc = c => c >= .1 ? Math.round(c * 100) + '%' : c >= .001 ? +(c * 100).toFixed(2) + '%' : `約 ${fmt(1 / c)} 隻掉 1 個`;
              mh(el).innerHTML = `<div class="fl"><select class="v3-in" data-z aria-label="地圖">${my.filter(x => RG.includes(x)).length ? `<optgroup label="你的角色在這">${my.filter(x => RG.includes(x)).map(x => `<option ${x === z ? 'selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>` : ''}<optgroup label="全部地圖">${RG.filter(x => !my.includes(x)).sort((a, b) => a.localeCompare(b, 'zh-Hant')).map(x => `<option ${x === z ? 'selected' : ''}>${esc(x)}</option>`).join('')}</optgroup></select></div>
                ${chips([['it', '最常賺到的'], ['big', '單價最高的'], ['mob', `怪物 ${MS.length} 種`]], md, 'm')}
                ${md === 'mob' ? MS.map(m => { const g = (m.drops || []).find(d => d.name === '金幣'), b = (m.drops || []).filter(d => d.name !== '金幣').sort((x, y) => u(y.name) - u(x.name)).slice(0, 2); return `<button class="w1m" data-mb="${m.id}"><span class="m"><b>${esc(m.name)}</b><small>${b.length ? '最貴掉 ' + b.map(d => esc(d.name)).join('、') : '沒有特別掉落'}</small></span><span class="r"><b>${m.level || '?'} 級</b><small>${g ? `天幣 ${fmt(av(g))}` : ''}</small></span></button>`; }).join('') : L.slice(0, cap).map(a => { const o = op === a.n; return `<div class="lr${o ? ' op' : ''}"><div class="lr-h" data-o="${esc(a.n)}">${ico(a.n)}<div class="m"><b>${esc(a.n)}</b><small>${pc(a.c)}${T[a.n] ? `・<span style="color:#a8ec70">今天打到 ${fmt(T[a.n])}</span>` : ''}</small></div><div class="r"><b class="gold">${a.u ? wan(a.u) : '—'}</b><small>一個</small></div></div>${o ? `<div class="lr-d"><dl>${a.w.sort((x, y) => y[1] - x[1]).map(x => `<dt>${esc(x[0])}</dt><dd>${esc(x[2] || pc(x[1]))}</dd>`).join('')}</dl><div class="two"><button class="pb" data-it="${esc(a.n)}">看行情</button><button class="pb" data-db="${esc(a.n)}">還有哪裡會掉</button></div></div>` : ''}</div>`; }).join('') + moreB('w1Mob', L.length)}
                <button class="pb wide" data-fz>看這張圖的完整資料（怕什麼屬性、出沒）</button>`; });
            el.onclick = e => { const t = k => e.target.closest('[data-' + k + ']'); let b; if (b = t('m')) { md = b.dataset.m; P(true); } else if (b = t('mb')) { const m = D.find(x => x.id === +b.dataset.mb); window.__pipiDb('find:' + (m ? m.name : '')); } else if (b = t('it')) window.__pipiMkt(b.dataset.it); else if (b = t('db')) window.__pipiDb('item:' + b.dataset.db); else if (t('fz')) window.__pipiDb(z); else if ((b = t('o')) && !e.target.closest('.lr-d')) { op = op === b.dataset.o ? '' : b.dataset.o; P(true); } }; el.onchange = e => { if (e.target.matches('[data-z]')) { z = e.target.value; op = ''; e.target.blur(); P(true); } }; }
          { const f = (async () => { try { let C = null, b = null; try { C = await caches.open('pipi'); const r = await C.match('/_c/font8_serif'); if (r) b = await r.arrayBuffer(); } catch (e) {} if (!b) { const r = await fetch(IMG + 'serif.woff2'); if (!r.ok) return; b = await r.arrayBuffer(); try { C && C.put('/_c/font8_serif', new Response(b.slice(0))); } catch (e) {} } const x = new FontFace('PipiS', b); await x.load(); document.fonts.add(x); } catch (e) {} })(); }
          // ════ 8.1 被玩家打、玩家喊價對照、每週每月、身家 ════
          let _pkC = null, _pkT = 0; const pk12 = () => { if (_pkC && Date.now() - _pkT < 4000) return _pkC; _pkT = Date.now(); return _pkC = S5.flatMap(i => (J('pk' + i, []) || []).map(o => ({ i, ...o }))).sort((a, b) => b.t - a.t); };
          const pkOf = (i, t) => { const o = pk12().find(x => x.i === i && t >= x.t - 15000 && t <= x.t1 + 60000); return o ? o.n : ''; };
          const pkGrp = g => { const N = [...new Set(pk12().filter(x => g.W.includes(x.i) && x.t1 >= g.a - 60000 && x.t <= g.b + 60000).map(x => x.n))]; return N.length ? `這段時間有玩家在打你：${N.map(esc).join('、')}。這種要換地圖或先離開，不是設定有錯。` : '同一段時間一起發生，可能是那張圖怪突然變多，也可能是被別的玩家打（以前沒有記是誰打的，從 8.1 版開始會記名字）。'; };
          const pkH12 = () => { const A = pk12(), t7 = Date.now() - 7 * 864e5, N = {}; A.filter(x => x.t >= t7).forEach(x => { const o = N[x.n] || (N[x.n] = { n: x.n, c: 0, d: 0, h: 0, w: new Set(), t: 0, z: '', s: {} }); o.c++; o.d += x.d; o.h += x.h; o.w.add(x.i); if (x.t1 > o.t) { o.t = x.t1; o.z = x.z; } for (const k in x.s || {}) o.s[k] = (o.s[k] || 0) + x.s[k]; }); const L = Object.values(N).sort((a, b) => b.t - a.t);
            return `<div class="v3-h">誰在打你</div>${L.slice(0, 8).map(o => `<div class="w1e" style="--c:#ff5f48"><time>${dd11(o.t)}<br>${hm11(o.t)}</time><div><b>${esc(o.n)}</b>打了 ${o.c} 次，共 ${fmt(o.d)} 傷害<small>打${[...o.w].map(nm11).join('、')}${o.z ? '・' + esc(o.z) : ''}・用${Object.keys(o.s).map(esc).slice(0, 3).join('、')}</small></div></div>`).join('') || '<div class="none">最近 7 天沒有記到被玩家攻擊</div>'}
              ${sw10('pkNote', J('pkNote', true) !== false, '被玩家打就通知手機', '寫出是誰、在哪裡、打多少，10 分鐘最多通知一次')}${sw10('pkHome', !!J('pkHome', false), '被玩家打就先回村躲 10 分鐘', '等對方走掉再自動傳回原本的地圖；躲的時候沒有收益')}`; };

          // ── 我有的東西，玩家喊多少 ──
          const LNA = { 白武卷: '對武器施法的卷軸', 祝福武卷: '祝福的對武器施法的卷軸', 紅武卷: '詛咒的對武器施法的卷軸', 白防卷: '對盔甲施法的卷軸', 祝福防卷: '祝福的對盔甲施法的卷軸', 紅防卷: '詛咒的對盔甲施法的卷軸', 白飾品卷: '對飾品施法的卷軸', 祝福飾品卷: '祝福的對飾品施法的卷軸', 祝福橙水: '祝福的橙色藥水', 祝福白水: '祝福的白色藥水', 光明鱗片: '光明的鱗片' };
          let _ow = null, _owT = 0; const own12 = () => { if (_ow && Date.now() - _owT < 15000) return _ow; _owT = Date.now(); const O = {}, add = (n, q, i) => { if (!(q > 0)) return; [n, (n.match(/^(?:精靈水晶|黑暗精靈水晶|魔法書|技術書)\s*[（(](.+?)[)）]$/) || [])[1]].filter(Boolean).forEach(k => { k = k.replace(/[\s之]/g, ''); const o = O[k] || (O[k] = { n, q: 0, w: new Set() }); o.q += q; o.w.add(i); }); };
            S5.forEach(i => { const b = J('bag' + i, null) || {}, w = J('whInv' + i, null) || {}; if (b.L) b.L.forEach(x => { if (!x[4]) add(String(x[2] || x[1]), +x[3] || 1, i); }); else for (const n in b.items || {}) if (!(b.eq || {})[n]) add(n, +b.items[n] || 0, i); for (const n in w.items || {}) add(n, +w.items[n] || 0, i); }); return _ow = O; };
          const lnOwn = nm => { const k = String(nm).replace(/[（(][^）)]*[）)]/g, '').trim(); return own12()[(LNA[k] || k).replace(/[\s之]/g, '')] || null; };
          const lnAll = () => { const D = J('lineDig', null); return D && D.trade ? (D.trade.groups || []).flatMap(g => g.items || []) : []; };
          const lnRate = () => { const w13 = window.__pipiRate ? window.__pipiRate() : 0; if (w13) return w13; const it = lnAll().find(x => /^天幣 ?1000/.test(x[0])), m = it && (String(it[1]).match(/(\d{4,5})\s*萬?\s*[～~\-]\s*(\d{4,5})\s*萬/) || String(it[1]).match(/(\d{4,5})\s*萬/)); return m ? (+m[1] + +(m[2] || m[1])) / 2 : 0; };
          let _lm = null, _lmT = 0; const lnMine = () => _lm && Date.now() - _lmT < 10000 ? _lm : (_lmT = Date.now(), _lm = lnAll().map(it => ({ it, o: /^天幣/.test(it[0]) ? null : lnOwn(it[0]) })).filter(x => x.o));
          const ln2 = s => String(s || '').replace(/(\d)T/g, '$1 元').replace(/[（(][^）)]*[）)]/g, '').trim();
          const lnTx = it => [it[2] ? '收 ' + ln2(it[2]) : '', it[1] ? '賣 ' + ln2(it[1]) : ''].filter(Boolean).join('、');
          const lnFor = n => { const x = lnMine().find(x => x.o.n === n || x.o.n.replace(/^\+\d+\s*/, '') === n); return x ? lnTx(x.it) : ''; };
          const lnEx = n => { const r = lnRate(), u = Math.round(mktNet(n.replace(/^\+\d+\s*/, ''))) || Math.round(mktNet(n)); return u ? `交易所一個扣稅後約 ${wan(u)}${u < 1e4 ? ' 天幣' : ''}${r && u >= 1e6 ? `，照匯率約 ${fmt(Math.round(u / 1e4 / r * 1000))} 元` : ''}` : '交易所沒有行情'; };
          window.__pipiLnOwn = o => { const h = lnOwn(o.it[0]); return h && !/^天幣/.test(o.it[0]) ? h : null; }; window.__pipiLnEx = lnEx; window.__pipiLnGo = () => { window.__pipiLnF && window.__pipiLnF(); goSub('wh', 'line'); };

          // ── 收益：每週、每月合計，還有五隻身家 ──
          { const el = mkBox('w1Sum', mkPane('who'), box.querySelector('#w1Day')); let md = 'd', off = 0, _vis = '';
            const KD = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
            const span = (m, o) => { const d = new Date(); d.setHours(0, 0, 0, 0); let a, b; if (m === 'w') { a = new Date(d); a.setDate(d.getDate() - (d.getDay() + 6) % 7 - o * 7); b = new Date(a); b.setDate(a.getDate() + 6); } else { a = new Date(d.getFullYear(), d.getMonth() - o, 1); b = new Date(d.getFullYear(), d.getMonth() - o + 1, 0); } return [KD(a), KD(b), a, b]; };
            const sumR = (m, o) => { const [a, b, da, db] = span(m, o), D = {}, W = {}, Z = {}; const T = { net: 0, d: 0, m: 0, mg: 0, sl: 0, sp: 0, man: 0, of: 0 }; S5.forEach(i => { const R = J('day' + i, {}) || {}; Object.keys(R).filter(k => k >= a && k <= b).sort().forEach(k => { const r = R[k], n = netOf(r), w = W[i] || (W[i] = { n: 0, d: 0, l0: r.lv0, e0: r.e0 }); w.n += n; w.d += r.d || 0; w.l1 = r.lv1; w.e1 = r.e1; D[k] = (D[k] || 0) + n; T.net += n; ['d', 'm', 'mg', 'sl', 'sp', 'man', 'of'].forEach(f => T[f] += +r[f] || 0); if (r.z) { const z = Z[r.z] || (Z[r.z] = [0, 0]); z[0] += n; z[1] += r.m || 0; } }); }); return { D, W, Z, T, a: da, b: db, n: Object.keys(D).length }; };
            const P = live9('w1Sum', el, () => { if (_vis !== md) { box.dataset.md12 = md; _vis = md; if (md === 'd' && _fp.w1Day) _st(() => _fp.w1Day(), 0); }
              const top = `<div class="v3-seg w6" style="--c:4">${[['d', '每天'], ['w', '每週'], ['m', '每月'], ['v', '身家']].map(([k, t]) => `<button class="pb sm ${k === md ? 'pri' : ''}" data-md="${k}">${t}</button>`).join('')}</div>`;
              if (md === 'd') { mh(el).innerHTML = top; return; }
              if (md === 'v') { const G = {}; S5.forEach(i => { const R = J('day' + i, {}) || {}; for (const k in R) if (+R[k].g1 > 0) { const g = G[k] || (G[k] = [0, 0]); g[0] += +R[k].g1; g[1]++; } }); const KS = Object.keys(G).filter(k => G[k][1] === 5).sort().slice(-10), now = S5.reduce((a, i) => a + gd9(i), 0), cs = cashAll().filter(a => !a.no), nv = cs.reduce((s, a) => s + a.nowv, 0), lv = cs.reduce((s, a) => s + a.v, 0) - nv, r = lnRate(), mx = Math.max(1, ...KS.map(k => G[k][0]));
                mh(el).innerHTML = `${top}<div class="w1h e v"><div><small>五隻的天幣</small><b class="gold">${wan(now)}</b></div><div><small>馬上有人收的</small><b>${wan(nv)}</b></div><div><small>合計</small><b class="ok">${wan(now + nv)}</b></div></div><div class="hint">${lv > 1e5 ? `另外約 ${wan(lv)} 的東西要上架等人買，不一定賣得掉，所以沒算進合計。` : ''}${r ? `照 1,000 元換 ${fmt(Math.round(r))} 萬天幣算，合計大約等於 ${fmt(Math.round((now + nv) / 1e4 / r * 1000))} 元。幣值的依據在「寶庫 → 買賣 → 買賣時機」最上面。` : ''}</div>
                <div class="v3-h">每天結束時的天幣</div><div class="w1b" style="--n:${KS.length}">${KS.map((k, n) => `<div class="${n === KS.length - 1 ? 'on' : ''}"><em>${G[k][0] >= 1e6 ? Math.round(G[k][0] / 1e4) : ''}</em><i style="height:${Math.max(3, G[k][0] / mx * 96)}px"></i><small>${+k.slice(8)}</small></div>`).join('')}</div><div class="hint">柱子上的數字單位是萬。變少的那幾天是你自己花掉的（買箱子、買裝備）。</div>
                <div class="v3-h">五隻各有多少天幣</div>${S5.map(i => [i, gd9(i)]).sort((a, b) => b[1] - a[1]).map(([i, g]) => `<div class="w1f" data-p="${i}"><b>${esc(shortN3(i))}</b><span><i style="width:${Math.max(2, g / Math.max(1, ...S5.map(gd9)) * 100)}%"></i></span><em>${wan(g)}</em></div>`).join('')}<button class="pb wide" data-ca>看有哪些東西可以換錢</button>`; return; }
              const A = sumR(md, off), B = sumR(md, off + 1), KS = Object.keys(A.D).sort(), mx = Math.max(1, ...KS.map(k => A.D[k])), td = KD(new Date()), fin = KS.filter(k => k !== td), av = fin.length ? fin.reduce((a, k) => a + A.D[k], 0) / fin.length : A.T.net, bv = fin.length && B.n ? B.T.net / B.n : 0, best = KS.slice().sort((x, y) => A.D[y] - A.D[x])[0], tm = Math.max(1, ...S5.map(i => (A.W[i] || {}).n || 0)), dt = x => (x.getMonth() + 1) + '/' + x.getDate(), un = md === 'w' ? '週' : '個月', full = Math.round((A.b - A.a) / 864e5) + 1, more = sumR(md, off + 1).n > 0;
              const fl = [['打怪撿到', A.T.mg], ['自動賣東西', A.T.sl], ['補給、傳送', -A.T.sp], ['買沙漏箱等', -A.T.man]].filter(x => x[1]), fm = Math.max(1, ...fl.map(x => Math.abs(x[1])));
              mh(el).innerHTML = `${top}<div class="w1nv"><button class="pb sm" data-of="1" ${more ? '' : 'disabled'}>‹ 上一${un}</button><b>${md === 'w' ? `${dt(A.a)}～${dt(A.b)}` : `${A.a.getFullYear()} 年 ${A.a.getMonth() + 1} 月`}</b><button class="pb sm" data-of="-1" ${off ? '' : 'disabled'}>下一${un} ›</button></div>
                ${!A.n ? '<div class="none">這段時間沒有紀錄</div>' : `<div class="w1h e v"><div><small>一共賺</small><b class="gold">${wan(A.T.net)}</b></div><div><small>平均一天</small><b>${fin.length ? wan(av) : '—'}</b></div><div><small>死亡</small><b class="${A.T.d ? 'no' : 'ok'}">${A.T.d} 次</b></div></div>
                <div class="hint">${A.n < full ? `有 ${A.n} 天的紀錄${KS.includes(td) ? '，今天還沒過完，不算進平均' : ''}。` : ''}${bv ? `平均一天比前一${un}${av >= bv ? '多' : '少'} ${Math.round(Math.abs(av - bv) / Math.abs(bv) * 100)}%（前一${un}一天 ${wan(bv)}）。` : ''}${best && fin.length ? `賺最多的是 ${+best.slice(5, 7)}/${+best.slice(8)}，${wan(A.D[best])}。` : ''}</div>
                <div class="w1b" style="--n:${KS.length}">${KS.map(k => `<div class="${k === best ? 'on' : ''}"><em>${KS.length <= 14 && A.D[k] >= 1e6 ? Math.round(A.D[k] / 1e4) : ''}</em><i style="height:${Math.max(3, Math.max(0, A.D[k]) / mx * 96)}px"></i><small>${KS.length <= 16 || +k.slice(8) % 5 === 0 ? +k.slice(8) : ''}</small></div>`).join('')}</div>
                <div class="v3-h">五隻各賺多少</div>${S5.filter(i => A.W[i]).sort((x, y) => A.W[y].n - A.W[x].n).map(i => { const w = A.W[i]; return `<div class="w1f p" data-p="${i}"><b>${esc(shortN3(i))}</b><span><i style="width:${Math.max(2, w.n / tm * 100)}%"></i></span><em>${wan(w.n)}</em><small>${w.l1 > w.l0 ? `<u>${w.l0} 升 ${w.l1} 級</u>` : `${w.l1} 級，經驗 ${(+w.e0 || 0).toFixed(0)}% 到 ${(+w.e1 || 0).toFixed(0)}%`}${w.d ? `・死 ${w.d} 次` : ''}</small></div>`; }).join('')}
                <div class="v3-h">錢從哪來、花到哪</div>${fl.map(([t, v]) => `<div class="w1f"><b>${t}</b><span><i class="${v >= 0 ? '' : 'o'}" style="width:${Math.max(2, Math.abs(v) / fm * 100)}%"></i></span><em class="${v >= 0 ? '' : 'no'}">${v >= 0 ? '+' : '−'}${wan(Math.abs(v))}</em></div>`).join('')}<div class="hint">「一共賺」沒有扣買沙漏箱等自己花的錢。</div>
                <div class="v3-h">在哪裡賺的</div>${Object.entries(A.Z).filter(x => x[1][1] > 60).sort((x, y) => y[1][0] - x[1][0]).slice(0, 5).map(([z, v]) => `<div class="v9k"><b>${esc(z)}</b><span>每隻每小時 ${wan(Math.round(v[0] / (v[1] / 60)))}</span><em>${wan(v[0])}</em></div>`).join('')}<div class="hint">地圖用每天最後待的那一張算。</div>`}`; });
            el.onclick = e => { const t = k => e.target.closest('[data-' + k + ']'); let b; if (b = t('md')) { md = b.dataset.md; off = 0; P(true); } else if (b = t('of')) { off = Math.max(0, off + +b.dataset.of); P(true); } else if (b = t('p')) goSub('who', 'c' + b.dataset.p); else if (t('ca')) goSub('wh', 'cash'); }; window.__pipiSum = (k, o) => { md = k; off = o || 0; goSub('who', 'day'); _st(() => P(true), 60); }; }
          // ── 天幣換台幣：以「有人說真的成交」的那一筆當基準（db/coin.json），2 天內沒有才用喊價估 ──
          let _cn = {"updated":"2027/01/02 12:49","note":"每筆＝[日期, 時間, 1000 元換幾萬天幣, 誰說的, 原文, 哪一群]。只收「有人說真的成交」的，單純喊價不收。","deals":[["2027/01/02","11:23",10000,"抓最後一個","10萬了 成交5張了吧","攻略群"],["2027/01/02","01:57",8000,"米果","8千萬還賣的動","攻略群"],["2026/12/28","09:54",6000,"KOK","有成交6千萬，也有賣5千萬","攻略群"],["2026/12/27","",6000,"芮恩","昨天有收到1:6000的（應該是 1:60000）","攻略群"]]}, _cnT = 0; const coinLoad = () => { if (Date.now() - _cnT < 1800e3) return; _cnT = Date.now(); fetch('https://raw.githubusercontent.com/xsos32-design/pipi-script/main/db/coin.json?t=' + Math.floor(Date.now() / 1800e3)).then(r => r.json()).then(j => { if (j && Array.isArray(j.deals)) { _cn = j; _cb = null; } }).catch(() => {}); };
          let _cb = null, _cbT = 0; const coin13 = () => { coinLoad(); if (_cb && Date.now() - _cbT < 15000) return _cb; _cbT = Date.now(); const L = (_cn.deals || []).filter(x => +x[2] > 0).map(x => ({ t: new Date(x[0] + ' ' + (x[1] || '12:00')).getTime(), d: x[0].slice(5).replace(/^0/, '').replace('/0', '/') + (x[1] ? ' ' + x[1] : ''), w: +x[2], who: x[3], txt: x[4], g: x[5] })).sort((a, b) => b.t - a.t), ask = rate13(), ok = L[0] && Date.now() - L[0].t < 2 * 864e5; return _cb = { w: ok ? L[0].w : ask || (L[0] || {}).w || 0, real: !!ok, L, ask }; };
          // v 個天幣值多少元
          const ntd = v => { const w = coin13().w; if (!w || !(v > 0)) return ''; const t = v / (w * 10); return t < 1 ? '不到 1 元' : t < 10 ? `約 ${Math.round(t * 10) / 10} 元` : `約 ${fmt(Math.round(t))} 元`; }, nt13 = (v, all) => { const t = ntd(v); return t && (all || !/不到/.test(t)) ? `<small class="nt">${t}</small>` : ''; }; window.__pipiNtd = v => nt13(v); const wk = w => w >= 10000 ? String(Math.round(w / 100) / 100) + ' 億' : fmt(w) + ' 萬'; window.__pipiRate = () => coin13().w;
          // ════ 8.2 買賣時機：價格在這 14 天的高低、賺差價、該幫誰買 ════
          const dAll = () => { const M = J('market', null), H = J('mktHist', {}) || {}; if (!M || !M.sell) return null; return { M, H, L: [...new Set([...Object.keys(M.sell), ...Object.keys(M.buy || {})])].map(n => dealOf(n, M, H)) }; };
          let _dC = null, _dT = 0; const deals = () => _dC && Date.now() - _dT < 8000 ? _dC : (_dT = Date.now(), _dC = dAll());
          const dTag = o => { const T = { low: ['d', '近 14 天最低'], cheap: ['d', `比平常便宜 ${o.off}%`], crash: ['d', `只剩平常的 ${100 - o.off}%`], high: ['u', '近 14 天最高'], dear: ['u', `比平常貴 ${-o.off}%`], odd: ['u', '天價，別買'], same: ['e', '跟平常差不多'], new: ['e', '紀錄還不夠'] }[o.tag]; return T ? `<span class="tr9 ${T[0]}">${T[1]}</span>` : ''; };
          const dBar = (p, S) => { if (!S || !p) return ''; const lo = Math.min(S.lo, p), hi = Math.max(S.hi, p), x = v => hi > lo ? Math.round((v - lo) / (hi - lo) * 100) : 50; return `<div class="d13"><i><s style="left:${x(S.md)}%"></s><u style="left:${x(p)}%"></u></i><div><small>最低 ${wan(S.lo)}</small><small class="md">平常 ${wan(S.md)}</small><small>最高 ${wan(S.hi)}</small></div></div>`; };
          // ── LINE 交易群喊價對到交易所的同一樣東西：只認同名、同強化；喊天幣的拿來算差價，喊台幣的只換算給參考 ──
          const nk13 = n => { let s = String(n).replace(/[（(](?!.*LV).*?[）)]$/, m => /^(魔法書|精靈水晶|黑暗精靈水晶|技術書|魔法卷軸)/.test(n) ? m : '').trim(); const m = s.match(/^(?:魔法書|精靈水晶|黑暗精靈水晶|技術書|魔法卷軸)\s*[（(](.+?)[)）]$/); if (m) s = m[1]; s = s.replace(/^魔法娃娃\s*[:：]\s*(.+)$/, '$1娃娃').replace(/^\+0\s*/, '').replace(/[\s之的]/g, '').replace(/燄/g, '焰').replace(/捲軸$/, '卷軸'); return { 黑長老娃娃: '黑長者娃娃', 抗魔斗篷: '抗魔法斗篷', 鎧甲護持卷軸: '鎧甲護持', 變身卷: '變形卷軸', 飾品卷: '對飾品施法卷軸', 白武卷: '對武器施法卷軸', 白防卷: '對盔甲施法卷軸', 祝福武卷: '祝福對武器施法卷軸', 祝福防卷: '祝福對盔甲施法卷軸', 祝福飾品卷: '祝福對飾品施法卷軸', 祝福橙水: '祝福橙色藥水', 祝福白水: '祝福白色藥水', 力量魔杖: '力量魔法杖' }[s] || s; };
          // 一段喊價拆成數字：W＝萬天幣、T＝元；有寫別的強化、一次賣好幾個、拿東西換的都不算
          const lp13 = s => { const O = { W: [], T: [] }; String(s || '').replace(/[（(][^）)]*[）)]/g, ' ').split(/[；;]/).forEach(g => { g = g.trim().replace(/^(?:[+＋]?0|一階)\s*[：:]\s*/, '').replace(/^1\s*(張|個|顆)\s*/, ''); if (/^(?:[+＋]?\d+\s*[：:／\/]|[二三四五]階)/.test(g)) return; g = g.replace(/(\d+)\s*億\s*(\d*)\s*萬?/g, (m, a, b) => (+a * 10000 + (+b || 0)) + '萬'); if (/換|打包|全收|\+\d/.test(g) || /\d\s*(張|個|隻|片|瓶|顆|件|根|本|把|條)/.test(g)) return; g.split(/[、，,]/).forEach(p => { p = p.replace(/^.*→/, ''); const R = /(\d[\d.]*)\s*(T|元|萬)?\s*(?:[～~\-]\s*(\d[\d.]*)\s*)?(T|元|萬)/g; let m; while (m = R.exec(p)) { const k = m[4] === '萬' ? 'W' : 'T'; O[k].push(+m[1]); if (m[3]) O[k].push(+m[3]); } }); }); return O; };
          let _l13 = null, _l13T = 0; const ln13 = () => { if (_l13 && Date.now() - _l13T < 15000) return _l13; _l13T = Date.now(); const O = {}; lnAll().forEach(it => { if (/^天幣|[／\/]|一起收|原文|沒寫/.test(it[0])) return; const k = nk13(it[0]), a = lp13(it[1]), b = lp13(it[2]), mn = A => A.length ? Math.min(...A) : 0, mx = A => A.length ? Math.max(...A) : 0; if (!O[k]) O[k] = { it, sW: mn(a.W) * 1e4, bW: mx(b.W) * 1e4, sT: mn(a.T), bT: mx(b.T) }; }); return _l13 = O; };
          // 1000 元換幾萬天幣：整理寫「跌」就用喊得最多的（最新），寫「漲」用最少的，不然取中間
          const rate13 = () => { const it = lnAll().find(x => /^天幣 ?1000/.test(x[0])), A = it ? lp13(String(it[1]).replace(/[（(][^）)]*[）)]/g, ' ').replace(/[^；;、]*(?:[＝=]|1:)[^；;、]*/g, '').replace(/\d+\s*張/g, '')).W.filter(x => x >= 1000 && x <= 99999).sort((a, b) => a - b) : []; if (!A.length) return 0; const t = String(it[3] || ''); return /跌/.test(t) ? A[A.length - 1] : /漲/.test(t) ? A[0] : A[A.length >> 1]; };
          // 跟交易所的價差超過 5 倍，多半不是同一樣（強化不同、綁定），整筆不用
          const lnOf = o => { const x = ln13()[nk13(o.n)]; if (!x) return null; const p = o.p || o.bp, r = coin13().w * 10, f = v => v && p && (v > p * 5 || v < p / 5) ? 0 : v, y = { it: x.it, sW: f(x.sW), bW: f(x.bW), sT: f(x.sT * r) ? x.sT : 0, bT: f(x.bT * r) ? x.bT : 0, r }; return y.sW || y.bW || y.sT || y.bT ? y : null; };
          const fall13 = n => { const R = ((J('mktHist', {}) || {})[n] || []).map(r => +r[1]).filter(v => v > 0).slice(-4); return R.length > 2 && R[R.length - 1] < R[0] * .6; };
          const lnW = (w, t, r) => [w ? wan(w) + (t ? '' : `（${ntd(w)}）`) : '', t ? `${fmt(t)} 元（約 ${wan(Math.round(t * r))}）` : ''].filter(Boolean).join('或 ');
          const lnLine = y => y ? `<div class="d13s ln">LINE ${[y.sW || y.sT ? '有人賣 ' + lnW(y.sW, y.sT, y.r) : '', y.bW || y.bT ? '有人收 ' + lnW(y.bW, y.bT, y.r) : ''].filter(Boolean).join('・')}</div>` : '';
          // 交易所和 LINE 之間的差價：只用喊天幣的算；一次只算一個（喊價沒寫要幾個）
          const lnFlip = o => { const y = lnOf(o); if (!y) return null; const A = []; if (y.bW && o.p && y.bW - o.p >= Math.max(10000, o.p * .08)) A.push({ way: 1, c: o.p, t: y.bW, pf: y.bW - o.p }); if (y.sW) { const b = o.bp * .9, m = o.p && o.A ? Math.min(o.A.md, o.p - 1) * .89 : 0, v = Math.max(b, m); if (v - y.sW >= Math.max(10000, y.sW * .08)) A.push({ way: 2, c: y.sW, t: b >= m ? o.bp : Math.round(m / .89), pf: Math.round(v - y.sW), sure: b >= m }); } return A.length ? { ...o, y, lf: A.sort((a, b) => b.pf - a.pf)[0] } : null; };
          const dSure = { 3: '有人在收，馬上賣得掉', 2: '有人在收或最近有成交', 1: '沒看到有人收，不一定賣得掉' };
          const dGold = i => Math.max(0, gd9(i) - 200000), dWho = c => S5.filter(i => dGold(i) >= c).map(shortN3);
          // 幫每一隻挑：現在買得到、會變強、價錢又在低點的
          const gear13 = i => { const D = deals(), G = gear9(i); if (!D || !G) return null; return G.L.filter(o => o.src === 'mkt' && o.gain > 0 && !o.lose && !o.setL).map(o => { const d = dealOf(o.n, D.M, D.H), good = /low|cheap|crash/.test(d.tag), bad = /high|dear|odd/.test(d.tag); return { ...o, d, good, bad, ok: dGold(i) >= o.cost, lack: Math.max(0, o.cost - dGold(i)) }; }).sort((a, b) => (b.good && b.ok) - (a.good && a.ok) || a.bad - b.bad || b.ok - a.ok || a.cost / a.gain - b.cost / b.gain); };
          window.__pipiDTag = n => { const M = J('market', null), D = M && deals(), o = D && D.L.find(x => x.n === n); return o && !/same|new/.test(o.tag) && o.tag ? dTag(o) : ''; };
          // 還沒學會（遊戲設定裡寫「尚未學會」）、等級夠、交易所有賣的魔法；龍家俊的先不列（Wei 說暫時不要）
          const book13 = i => { const D = deals(), INFO = window.__pipiInfo && window.__pipiInfo(), c = J('cfg' + i, null); if (!D || !INFO || !c || i === 1) return []; const U = new Set(); (c.tabs || []).forEach(t => t.items.forEach(x => { const l = String(x.label || ''); if (l.includes('尚未學會')) U.add(l.replace('尚未學會', '').replace(/\s*MP.*/, '').trim()); })); const k = cls9(i), lv = +(String(st9(i).lv || '').match(/\d+/) || [0])[0];
            return D.L.filter(o => o.p && /^(魔法書|精靈水晶|技術書|黑暗精靈水晶)\(/.test(o.n) && U.has(o.n.replace(/^[^(]+\(|\)$/g, ''))).map(o => { const I = INFO.I[o.n], F = {}; ((I && I[2]) || []).forEach(x => F[x[0]] = x[1]); const m = String(F['可以學的職業'] || '').match(new RegExp(k + ' (\\d+) 級')), e = F['技能效果']; return m && +m[1] <= lv ? { n: o.n, d: o, cost: o.p, fx: e && !/還沒寫/.test(e) ? e : '', good: /low|cheap|crash/.test(o.tag), bad: /high|dear|odd/.test(o.tag), ok: dGold(i) >= o.p, lack: Math.max(0, o.p - dGold(i)) } : null; }).filter(x => x && !(k === '妖精' && /近距離/.test(x.fx) && !/遠距離/.test(x.fx))).sort((a, b) => !!b.fx - !!a.fx || b.good - a.good || a.cost - b.cost); };
          // 常用的補給品：交易所比商店便宜就提醒
          const supp13 = () => { const D = deals(), P = {}; if (!D) return []; S5.forEach(i => { const it = (J('supCfg' + i, null) || {}).items || {}; for (const n in it) { const c = +it[n][2]; if (c > 0) (P[n] = P[n] || { n, c, w: [] }).w.push(i); } }); return Object.values(P).map(x => ({ ...x, s: D.M.sell[x.n] })).filter(x => x.s && x.s[0] < x.c * .9 && (x.c - x.s[0]) * x.s[1] >= 5000).sort((a, b) => (b.c - b.s[0]) / b.c - (a.c - a.s[0]) / a.c); };
          const mine13 = () => { const O = {}; cashAll().filter(a => !a.no).forEach(a => O[a.n] = a); return O; };
          const sell13 = () => { const D = deals(); if (!D) return []; const O = mine13(), US = new Set(); S5.forEach(i => Object.keys((J('supCfg' + i, null) || {}).items || {}).forEach(n => US.add(n))); return D.L.filter(o => O[o.n] && !US.has(o.n)).map(o => { const a = O[o.n], q = a.by.reduce((s, x) => s + x[2], 0), bh = o.B && o.bp >= o.B.hi * .98 && o.bp >= o.B.md * 1.05, ah = o.A && /high|dear/.test(o.tag); return bh || ah ? { ...o, have: q, bh, ah, tot: Math.round((bh ? o.bp * .9 * Math.min(q, o.bq) : (o.p - 1) * .89 * q)) } : null; }).filter(x => x && x.tot >= 10000).sort((a, b) => b.bh - a.bh || b.tot - a.tot); };
          const sellLn = () => { const D = deals(), O = mine13(), out = []; if (!D) return out; for (const n in O) { const o = D.L.find(x => x.n === n) || dealOf(n, D.M, D.H), x = ln13()[nk13(n)]; if (!x || !(x.bW || x.bT)) continue; const y = o.p || o.bp ? lnOf(o) : { it: x.it, sW: x.sW, bW: x.bW, sT: x.sT, bT: x.bT, r: coin13().w * 10 }; if (!y || !(y.bW || y.bT)) continue; const ex = Math.round(Math.max(o.bp * .9, o.p ? (o.p - 1) * .89 : 0)), v = y.bW || y.bT * y.r; if (v > ex * 1.05 && v >= 10000) out.push({ ...o, y, ex, v, have: O[n].by.reduce((s, z) => s + z[2], 0) }); } return out.sort((a, b) => b.v - a.v); };
          { const el = (k => mkBox('w1Deal', k.parentNode, k))(box.querySelector('#v3Mkt')); let sg = 'flip', q = '', ft = '', so = 'pf', op = '', af = false, cnO = false;
            const head = (o, r, sub) => `<div class="lr-h" data-px14="${esc(o.n)}">${ico(o.n)}<div class="m"><b>${esc(o.n)}</b><small>${sub}</small></div><div class="r">${r}</div></div>`;
            const chart = (n, H) => { const R = (H[n] || []).filter(r => +r[1] > 0).slice(-14), md = R.map(r => +r[1]).sort((a, b) => a - b)[R.length >> 1] || 1, mx = Math.max(...R.map(r => Math.min(+r[1], md * 4)), 1); return R.length ? `<div class="v5h">每天的最低賣價</div><div class="w1b s13" style="--n:${R.length}">${R.map((r, k) => `<div class="${k === R.length - 1 ? 'on' : ''}"><em>${R.length <= 7 ? wan(+r[1]) : ''}</em><i style="height:${Math.max(3, Math.min(+r[1], md * 4) / mx * 64)}px"></i><small>${r[0].split('/')[1]}</small></div>`).join('')}</div>` : ''; };
            const more = () => '';
            const P = live9('w1Deal', el, () => { const D = deals(); if (!D) { mh(el).innerHTML = '<div class="none">還沒有交易所行情，按下面更新</div><button class="pb wide" data-scan>現在看交易所</button>'; return; }
              const ag = Math.round((Date.now() - D.M.t) / 60000), F = D.L.filter(o => o.f && o.f.pf >= 5000), SL = sell13(), SN = sellLn(), mg = Math.max(...S5.map(dGold));
              const LD = (J('lineDig', null) || {}).trade, LF = D.L.map(lnFlip).filter(Boolean).sort((a, b) => (b.lf.c <= mg) - (a.lf.c <= mg) || b.lf.pf - a.lf.pf);
              const cn = coin13(), one = w => String(Math.round(w / 100) / 10), tot = S5.reduce((a, i) => a + gd9(i), 0), card = cn.w ? `<div class="lr cn13${cnO ? ' op' : ''}"><div class="lr-h" data-cn><div class="m"><b>1 元＝${one(cn.w)} 萬天幣</b><small>${cn.real ? `${cn.L[0].d} 有人說成交的價` : '最近 2 天沒人提到成交，先用喊價估'}・1,000 元＝${wk(cn.w)}</small></div><div class="r"><b class="gold">${cnO ? '收起' : '換算'}</b></div></div>${cnO ? `<div class="lr-d"><div class="cn2"><label><input class="v3-in" data-cw inputmode="decimal" aria-label="幾萬天幣"><span>萬天幣</span></label><b>＝</b><label><input class="v3-in" data-ct inputmode="decimal" aria-label="幾元"><span>元</span></label></div><div class="hint">填其中一格，另一格自動算出來。</div><dl>${S5.map(i => `<dt>${esc(shortN3(i))}身上</dt><dd>${wan(gd9(i))}，${ntd(gd9(i))}</dd>`).join('')}<dt>五隻合計</dt><dd>${wan(tot)}，${ntd(tot)}</dd></dl><div class="v5h">用哪幾筆成交</div>${cn.L.slice(0, 6).map(x => `<p>${esc(x.d)}　1,000 元＝${wk(x.w)}<br>${esc(x.who)}（${esc(x.g)}）：「${esc(x.txt)}」</p>`).join('')}<p>這些是玩家在群裡自己講的，遊戲和 LINE 都沒有正式的成交紀錄。${cn.ask ? `現在最新的喊價是 1,000 元＝${wk(cn.ask)}${Math.abs(cn.ask / cn.w - 1) > .15 ? '，跟成交價差不少，以喊價看幣值可能又變了' : '，跟成交價接近'}。` : ''}</p></div>` : ''}</div>` : '';
              const top = card + `<div class="d13t"><span>交易所 ${ag < 60 ? ag + ' 分鐘' : Math.round(ag / 60) + ' 小時'}前${LD && LD.range ? `<br>LINE 喊價到 ${esc(String(LD.range).split(/[～~]/).pop())}` : ''}</span><button class="pb sm" data-scan>現在重看</button></div><div class="v3-seg w6" style="--c:3">${[['flip', `賺差價 ${F.length + LF.length}`], ['gear', '該買給誰'], ['sell', `該賣了 ${SL.length + SN.length}`]].map(([k, t]) => `<button class="pb sm ${k === sg ? 'pri' : ''}" data-sg="${k}">${t}</button>`).join('')}</div>`; let h = '';
              if (sg === 'flip') { let L = F.filter(o => !af || o.f.c <= mg); L = L.slice().sort(so === 'pf' ? (a, b) => (b.f.c <= mg) - (a.f.c <= mg) || b.f.lv - a.f.lv || b.f.pf - a.f.pf : so === 'big' ? (a, b) => b.f.pf - a.f.pf : so === 'rt' ? (a, b) => b.f.pf / b.f.c - a.f.pf / a.f.c : (a, b) => a.f.c - b.f.c); const cap = lim('w1Deal', sg + so + af, 12);
                h = `<div class="fl"><select class="v3-in" data-so aria-label="排序">${opts([['pf', '最好賺的先'], ['big', '賺最多的先'], ['rt', '賺比例高的先'], ['lo', '本錢少的先']], so)}</select><select class="v3-in" data-af aria-label="本錢">${opts([['', '全部'], ['1', '只看買得起的']], af ? '1' : '')}</select></div>
                  ${LF.length ? `<div class="v3-h">交易所和 LINE 的價差</div>${LF.map(o => { const w = dWho(o.lf.c); return `<div class="lr${op === 'ln' + o.n ? ' op' : ''}">${head({ n: o.n, k: 'ln' + o.n }, `<b class="ok">一個約賺 ${wan(o.lf.pf)}</b>${nt13(o.lf.pf, 1)}`, o.lf.way === 1 ? `交易所買 ${wan(o.lf.c)}，賣給 LINE 收 ${wan(o.lf.t)} 的人` : `跟 LINE 的人買 ${wan(o.lf.c)}，${o.lf.sure ? `賣給交易所收 ${wan(o.lf.t)} 的人` : `到交易所用 ${wan(o.lf.t)} 掛賣`}`)}${st14(o.n, { noln: 1 })}${lnLine(o.y)}${o.lf.way === 1 && fall13(o.n) ? '<div class="d13s l1">這幾天一直在跌，對方的出價可能已經舊了</div>' : ''}<div class="d13s l2">先在 LINE 問對方還要不要、要幾個，再買${w.length ? `・${w.length === 5 ? '五隻都' : w.map(esc).join('、') + ' '}買得起` : '・現在都買不起'}</div>${op === 'ln' + o.n ? more(o, D) : ''}</div>`; }).join('')}<div class="v3-h">只在交易所買賣</div>` : ''}${L.slice(0, cap).map(o => { const w = dWho(o.f.c); return `<div class="lr${op === o.n ? ' op' : ''}">${head(o, `<b class="ok">約賺 ${wan(o.f.pf)}</b>${nt13(o.f.pf, 1)}`, `買 ${fmt(o.f.q)} 個花 ${wan(o.f.c)}，${o.f.sure ? `直接賣給收購的人` : `用 ${wan(o.f.t)} 掛賣`}`)}${st14(o.n)}<div class="d13s l${o.f.lv}">${dSure[o.f.lv]}${o.f.q > 50 ? '・量很多，先買一點試' : ''}${w.length ? `・${w.length === 5 ? '五隻都' : w.map(esc).join('、') + ' '}買得起` : '・現在都買不起'}</div>${lnLine(lnOf(o))}${op === o.n ? more(o, D) : ''}</div>`; }).join('') || '<div class="none">現在沒有划算的差價，價格變了會再算</div>'}${moreB('w1Deal', L.length)}
                  <div class="hint">「約賺」是假設能用「平常的價格」或「下一個賣家的價格」賣掉（取比較低的），已扣 10% 稅和 1% 上架費。這是估計，不保證有人買；上架 16 小時沒賣掉會退回，上架費不退。LINE 的是喊價，不是成交價，寫「元」的照最上面的幣值換算，只給你參考、不算進「約賺」。要不要買由你決定，腳本不會自己買。</div>`; }
              else if (sg === 'gear') { const sp = supp13(); h = S5.map(i => { const G = gear13(i); if (!G) return ''; const L = G.slice(0, 3), B = book13(i).slice(0, 2); return `<div class="v3-h">${esc(shortN3(i))}<small class="d13h">${cls9(i)}・能花 ${wan(dGold(i))}</small></div>${L.concat(B).map(o => `<div class="lr${op === i + o.n ? ' op' : ''}"><div class="lr-h" data-px14="${esc(o.n)}">${ico(o.n)}<div class="m"><b>${esc(o.n)}</b><small>${o.s ? `防禦多 ${o.gain}${o.ab ? '・' + esc(o.ab) : ''}・${o.cur ? `換掉 ${o.cur.p ? '+' + o.cur.p + ' ' : ''}${esc(o.cur.n)}` : esc(o.s) + '是空的'}` : `還沒學會・${o.fx ? esc(o.fx) : '官方還沒寫效果'}`}</small></div><div class="r"><b class="gold">${wan(o.cost)}</b>${nt13(o.cost)}</div></div>${st14(o.n)}<div class="d13s ${o.good && o.ok && (o.s || o.fx) ? 'l3' : o.bad ? 'l1' : 'l2'}">${o.good ? o.ok ? o.s || o.fx ? '現在買正是時候' : '價錢很低，先確認用得到再買' : `價錢很低，還差 ${wan(o.lack)}` : o.bad ? '現在偏貴，再等等' : o.d.tag === 'new' ? '價格紀錄不夠，沒辦法判斷' : o.ok ? '價錢正常，需要就可以買' : `價錢正常，還差 ${wan(o.lack)}`}${o.up ? `・含 ${o.up} 張防具卷軸` : ''}</div>${lnLine(lnOf(o.d))}${op === i + o.n ? dBar(o.d.p, o.d.A) + more(o.d, D) : ''}</div>`).join('') || '<div class="none">交易所現在沒有適合牠的裝備或魔法</div>'}`; }).join('') + (sp.length ? `<div class="v3-h">常用的，交易所比商店便宜</div>${sp.slice(0, 6).map(x => `<div class="lr"><div class="lr-h" data-go="${esc(x.n)}">${ico(x.n)}<div class="m"><b>${esc(x.n)}</b><small>${x.w.map(i => esc(shortN3(i))).join('、')}會用到・${fmt(x.s[1])} 個在賣</small></div><div class="r"><b class="gold">${fmt(x.s[0])}</b><span class="tr9 d">商店 ${fmt(x.c)}</span></div></div></div>`).join('')}` : '') + `<div class="hint">只列會讓防禦變高、不會少掉原本能力或套裝效果的。價錢含強化到安定值的卷軸；「能花」是身上天幣扣掉要留的 20 萬。想看全部部位，到「升級建議」。妖精的屬性魔法要選對屬性才能學，買之前先看遊戲裡的說明。</div>`; }
              else if (sg === 'sell') { h = SN.length ? `<div class="v3-h">LINE 有人收，出價比交易所好</div>${SN.map(o => `<div class="lr${op === 'ls' + o.n ? ' op' : ''}">${head({ n: o.n, k: 'ls' + o.n }, `<b class="gold">一個 ${o.y.bW ? wan(o.y.bW) : fmt(o.y.bT) + ' 元'}</b>${o.y.bW ? nt13(o.y.bW) : `<small>約 ${wan(Math.round(o.y.bT * o.y.r))}</small>`}`, `你有 ${fmt(o.have)} 個・${o.ex ? `交易所一個約拿 ${wan(o.ex)}` : '交易所沒有行情'}`)}${st14(o.n, { noln: 1 })}<div class="d13s l2">先在 LINE 問對方還收不收</div>${op === 'ls' + o.n ? more(o, D) : ''}</div>`).join('')}${SL.length ? '<div class="v3-h">交易所價錢特別好</div>' : ''}` : ''; h += SL.map(o => `<div class="lr${op === o.n ? ' op' : ''}">${head(o, `<b class="gold">約 ${wan(o.tot)}</b>${nt13(o.tot)}`, `你有 ${fmt(o.have)} 個・${o.bh ? `有人用 ${wan(o.bp)} 收` : `現在最低賣 ${wan(o.p)}`}`)}${st14(o.n)}<div class="d13s ${o.bh ? 'l3' : 'l2'}">${o.bh ? '直接賣給收購的人，馬上拿到錢' : '現在上架價錢比平常好，要等人買'}</div>${op === o.n ? more(o, D) : ''}</div>`).join('') || (SN.length ? '' : '<div class="none">你有的東西，現在都沒有特別好的價錢</div>'); h += '<div class="hint">只看你沒標「要留著」的東西。金額已扣稅。要賣的時候到交易所那一頁按「填好上架單」，最後確認由你按。</div>'; }
              mh(el).innerHTML = top + h + (sg === 'flip' ? sw10('dealNote', J('dealNote', true) !== false, '出現好差價就通知手機', '有一隻買得起、比較賣得掉（或賺 20 萬以上）才通知，同一樣 3 天最多一次') : ''); });
            el.onclick = e => { const t = k => e.target.closest('[data-' + k + ']'); let b; if (t('cn')) { cnO = !cnO; P(true); } else if (b = t('sg')) { sg = b.dataset.sg; op = ''; so = sg === 'all' ? 'dn' : 'pf'; P(true); } else if (b = t('ft')) { ft = b.dataset.ft; P(true); } else if (b = t('go')) window.__pipiMktBuy(b.dataset.go); else if (b = t('pw')) { const W = J('pxWatch', []) || []; if (W.length >= 30) { toast('到價通知最多 30 項'); return; } const w = { n: b.dataset.pw, dir: 'sellLe', p: +b.dataset.p, t: Date.now() }; W.push(w); GM_setValue('pxWatch', W); toast(`已設定：${w.n} 跌到 ${wan(w.p)} 就通知`); P(true); } else if (t('scan')) { GM_setValue('mktq', Date.now()); toast('下一個有空的角色會去看交易所（約 1～2 分鐘）'); } else if (b = t('tg')) { const k = b.dataset.tg; GM_setValue(k, J(k, true) === false); P(true); } else if (b = t('op')) { op = op === b.dataset.op ? '' : b.dataset.op; P(true); } };
            el.onchange = e => { if (e.target.matches('[data-so]')) so = e.target.value; else if (e.target.matches('[data-af]')) af = !!e.target.value; else return; e.target.blur(); P(true); };
            el.oninput = e => { const w = coin13().w; if (e.target.matches('[data-cw]')) { const v = parseFloat(e.target.value.replace(/,/g, '')); el.querySelector('[data-ct]').value = v > 0 && w ? Math.round(v * 1000 / w * 10) / 10 : ''; return; } if (e.target.matches('[data-ct]')) { const v = parseFloat(e.target.value.replace(/,/g, '')); el.querySelector('[data-cw]').value = v > 0 && w ? Math.round(v * w / 1000) : ''; return; } if (!e.target.matches('[data-q]')) return; q = e.target.value.trim(); clearTimeout(el._q); el._q = _st(() => { P(true); const n = el.querySelector('[data-q]'); if (n) { n.focus(); n.setSelectionRange(q.length, q.length); } }, 350); };
            window.__pipiDeal = k => { if (k === 'all') { goSub('wh', 'mkt'); return; } sg = k; op = ''; so = 'pf'; goSub('wh', 'deal'); _st(() => P(true), 60); }; }
          // ════ 8.3 每一樣東西同一種寫法：天幣＋台幣、貴不貴、最近漲跌；點一下跳出物價卡 ════
          const nx14 = s => String(s).replace(/^\+0\s*/, '');
          let _x14 = null, _x14D = null; const of14 = n => { const D = deals(); if (!D) return null; if (_x14D !== D) { _x14D = D; _x14 = {}; D.L.forEach(o => _x14[o.n] = o); } return _x14[n] || (_x14[n] = dealOf(n, D.M, D.H)); };
          // 幾天前的價：把混到祝福、天價的那幾天丟掉，再跟現在比
          const tr14 = (n, c, now) => { const D = deals(), R = D && D.H[n]; if (!R || !(now > 0)) return null; const t0 = new Date(D.M.t), td = (t0.getMonth() + 1) + '/' + t0.getDate(); let A = R.filter(r => r[0] !== td && +r[c] > 0).map(r => { const [m, d] = r[0].split('/'), x = new Date(t0.getFullYear(), +m - 1, +d); if (x > t0) x.setFullYear(x.getFullYear() - 1); return { a: Math.round((new Date(t0).setHours(0, 0, 0, 0) - x) / 864e5), v: +r[c], d: r[0] }; });
            if (!A.length) return null; const V = A.map(x => x.v).sort((a, b) => a - b), m0 = V[(V.length - 1) >> 1]; A = A.filter(x => x.v >= m0 / 4 && x.v <= m0 * 4); const at = (lo, hi) => { const q = A.filter(x => x.a >= lo && x.a <= hi).map(x => x.v).sort((a, b) => a - b); return q.length ? q[(q.length - 1) >> 1] : 0; }, mk = v => v ? { v, p: (now - v) / v } : null, o = { d1: mk(at(1, 1)), d3: mk(at(2, 4)), d7: mk(at(6, 8)), d12: mk(at(11, 14)) };
            o.m = o.d7 ? { ...o.d7, k: 7 } : o.d3 ? { ...o.d3, k: 3 } : o.d1 ? { ...o.d1, k: 1 } : o.d12 ? { ...o.d12, k: 12 } : null; return o.m ? o : null; };
          const tt14 = (x, k) => { if (!x) return ''; const a = Math.abs(x.p), s = a < .05 ? 'e' : x.p > 0 ? 'u' : 'd'; return `<span class="tr9 ${s}">${k ? (k === 1 ? '比昨天' : k + ' 天') : ''}${s === 'e' ? '持平' : (s === 'u' ? '漲' : '跌') + (x.p > 2 ? '很多' : ' ' + Math.round(a * 100) + '%')}</span>`; };
          // 貴不貴：有人賣就看賣價，沒人賣就看收購價
          const vd14 = o => { if (!o) return null; const T = { low: ['d', '14 天最便宜'], cheap: ['d', `便宜 ${o.off}%`], crash: ['d', `暴跌，剩 ${100 - o.off}%`], high: ['u', '14 天最貴'], dear: ['u', `偏貴 ${-o.off}%`], odd: ['u', '天價'], same: o.off >= 10 ? ['d', `便宜 ${o.off}%`] : o.off <= -10 ? ['u', `偏貴 ${-o.off}%`] : ['e', '價錢正常'], new: ['e', '紀錄不夠'] }[o.tag]; if (T) return T; if (o.bp && o.B) { const f = Math.round((o.bp / o.B.md - 1) * 100); return f >= 10 ? ['u', `收購價高 ${f > 300 ? '很多' : f + '%'}`] : f <= -10 ? ['d', `收購價低 ${-f}%`] : ['e', '收購價正常']; } return null; };
          // 太便宜的東西一個不到 1 元，改寫「幾個約 1 元」
          const nu14 = p => { const w = coin13().w * 10; if (!w || !(p > 0)) return ''; if (p >= w) return ntd(p); let k = 10; while (p * k < w) k *= 10; const v = p * k / w; return `${k >= 1e4 ? k / 1e4 + ' 萬個' : fmt(k) + ' 個'}約 ${v < 10 ? Math.round(v * 10) / 10 : Math.round(v)} 元`; };
          const st14 = (n, x = {}) => { const o = of14(n), p = x.p || (o && (o.p || o.bp)) || 0, y = o && lnOf(o), v = vd14(o), t = o && (o.p ? tr14(n, 1, o.p) : tr14(n, 2, o.bp)), m = x.tot ? ntd(x.tot) : '', a = [m && !/不到/.test(m) ? `<i>共${m}</i>` : x.tot != null ? '' : `<i>${nu14(p)}</i>`, x.pre || '', !p && !x.pre && npc9(n) ? '<span class="tr9 e">只能賣商店</span>' : '', v ? `<span class="tr9 ${v[0]}">${v[1]}</span>` : '', t ? tt14(t.m, t.m.k) : '', y && (y.bW || y.bT) && !x.noln ? `<span class="tr9 l">LINE 有人收</span>` : ''].filter(z => z && z !== '<i></i>').join(''); return `<div class="p14" role="button" data-px14="${esc(n)}">${a || '<i>沒有行情</i>'}<em>物價 ›</em></div>`; };
          window.__pipiStrip = (n, x) => { if (x && x.ln) { const k = nk13(n), D = deals(), h = D && D.L.find(o => nk13(o.n) === k); if (h) return st14(h.n, { p: h.p || h.bp, noln: 1, pre: `<span class="tr9 e">交易所 ${h.p ? wan(h.p) : '收 ' + wan(h.bp)}</span>` }); return `<div class="p14" role="button" data-px14="${esc(n)}"><i>交易所沒有</i><em>物價 ›</em></div>`; } return st14(n, x); };
          window.__pipiOf = n => { const o = of14(n); return { tag: !o ? '' : o.tag !== 'same' ? o.tag : o.off >= 10 ? 'cheap' : o.off <= -10 ? 'dear' : 'same', off: o ? o.off : null, ln: !!(o && lnOf(o)) }; };
          // LINE 喊價整理成「500～700 元（約 5,000萬～7,000萬）」
          window.__pipiLnS = s => { const a = lp13(s), r = coin13().w * 10, rg = A => { const l = Math.min(...A), h = Math.max(...A); return [l, h]; }, out = []; if (a.T.length) { const [l, h] = rg(a.T); out.push(`<b>${l === h ? fmt(l) : fmt(l) + '～' + fmt(h)} 元</b>（約 ${wan(l * r)}${l === h ? '' : '～' + wan(h * r)}）`); } if (a.W.length) { const [l, h] = rg(a.W); out.push(`<b>${wan(l * 1e4)}${l === h ? '' : '～' + wan(h * 1e4)}</b>天幣（${ntd(l * 1e4)}${l === h ? '' : '～' + ntd(h * 1e4).replace('約 ', '')}）`); } return out.join('、') || esc(String(s).replace(/(\d)T/g, '$1 元').replace(/[（(][^）)]*[）)]/g, '').slice(0, 60)); };
          // 買、賣各給一句話
          const ad14 = (o, t, y) => { const dn = t && ((t.d3 && t.d3.p < -.08) || (t.d1 && t.d1.p < -.08)), up = t && ((t.d3 && t.d3.p > .08) || (t.d1 && t.d1.p > .08)); let b = '', s = '';
            if (!o.p) b = y && (y.sW || y.sT) ? '交易所沒人賣，LINE 有人在賣' : '現在沒人賣'; else b = { odd: '開價太誇張，別買', high: '現在是 14 天最貴，不急就等', dear: dn ? '偏貴，但正在跌，再等等' : '偏貴，不急就等', same: o.off >= 10 ? '比平常便宜一點，需要就買' : o.off <= -10 ? '比平常貴一點，不急就等' : dn ? '價錢正常，不過正在跌，可以再等等' : '價錢正常，需要就買', low: dn ? '很便宜，但還在跌，可以再等一兩天' : '14 天最便宜，想買就現在', cheap: dn ? '便宜，但還在跌，可以再等一兩天' : '比平常便宜，想買可以買', crash: '價格在崩，先別急著買', new: '價格紀錄不夠，看不出貴不貴' }[o.tag] || '';
            const hb = o.bp && o.B && o.bp >= o.B.md * 1.1; s = hb ? '有人用比平常高的價在收，想賣現在賣' : /high|dear|odd/.test(o.tag) ? '價錢比平常好，想賣可以上架' : /low|cheap|crash/.test(o.tag) ? (up ? '還偏低，但在漲，可以再等' : '現在賣不划算，不急就留著') : o.tag === 'same' ? '價錢正常，想賣就賣' : o.bp ? '只有人收、沒人賣，可以自己上架開高一點' : '沒有參考價';
            if (y && y.bW && y.bW > Math.max(o.bp * .9, o.p * .89) * 1.05) s = `LINE 有人喊收 ${wan(y.bW)}，比交易所好，先去問`; return [b, s]; };
          // ── 物價卡 ──
          const cd = document.createElement('div'); cd.id = 'pxCard'; cd.hidden = true; box.appendChild(cd); let cN = '', cM = 'buy', cU = 0, cQ = 1, cS = '', cB = '';
          const all14 = () => { const D = deals(), S = new Set(); if (D) D.L.forEach(o => S.add(o.n)); Object.keys((D && D.H) || {}).forEach(n => S.add(n)); Object.keys(mine13()).forEach(n => S.add(n)); const K = new Set([...S].map(nk13)); lnAll().forEach(it => { if (!/^天幣/.test(it[0]) && !K.has(nk13(it[0]))) S.add(it[0]); }); return [...S]; };
          const find14 = q => { const k = q.replace(/[\s的之]/g, ''), f = n => n.replace(/[\s的之]/g, ''); return all14().filter(n => f(n).includes(k) || nk13(n).includes(k)).sort((a, b) => (nk13(b) === k) - (nk13(a) === k) || (nk13(a).indexOf(k) ? 1 : 0) - (nk13(b).indexOf(k) ? 1 : 0) || a.length - b.length); };
          const rows14 = n => { const o = of14(n) || { n, p: 0, bp: 0 }, lr = ln13()[nk13(n)], r = coin13().w * 10, y = o.p || o.bp ? lnOf(o) : lr && { it: lr.it, sW: lr.sW, bW: lr.bW, sT: lr.sT, bT: lr.bT, r }, sh = window.__pipiShop && window.__pipiShop(n), np = npc9(n), B = [], S = [];
            if (o.p) B.push(['交易所最便宜', o.p, `${fmt(o.q)} 個在賣`]); if (y && y.sW) B.push(['LINE 有人賣', y.sW, '喊天幣']); if (y && y.sT) B.push(['LINE 有人賣', y.sT * r, `喊 ${fmt(y.sT)} 元`]); if (sh) B.push([`商店（${sh.v}）`, sh.u, sh.n]);
            if (o.bp) S.push(['交易所有人收', o.bp * .9, `開 ${fmt(o.bp)}，收 ${fmt(o.bq)} 個，已扣稅`]); if (o.p > 1) S.push(['自己上架', (o.p - 1) * .89, '比最便宜少 1，已扣稅和上架費，要等人買']); if (y && y.bW) S.push(['LINE 有人收', y.bW, '喊天幣']); if (y && y.bT) S.push(['LINE 有人收', y.bT * r, `喊 ${fmt(y.bT)} 元`]); if (np) S.push(['賣給商店', np, '之前賣過的價']);
            B.sort((a, b) => a[1] - b[1]); S.sort((a, b) => b[1] - a[1]); return { o, y, B, S, lr }; };
          const money = v => v >= 1e4 ? wan(v) : fmt(Math.round(v * 10) / 10);
          // 輸入的開價跟平常比
          const judge = (o, y, u) => { const r = coin13().w * 10, sh = window.__pipiShop && window.__pipiShop(cN); let m = o.A ? o.A.md : 0, w = '平常'; if (!m && sh) { m = sh.u; w = '商店賣的'; } if (!m && o.B && !(y && (y.sW || y.sT))) m = o.B.md; if (!m && y) { m = y.sW || y.bW || (y.sT || y.bT) * r; w = 'LINE 喊的價'; } if (!m) { m = o.p || o.bp; w = '現在的價'; } if (!m || !u) return ''; const f = u / m - 1, a = Math.round(Math.abs(f) * 100); return f > 3 ? `<b class="u">天價，是${w}的 ${Math.round(u / m * 10) / 10} 倍</b>` : f >= .1 ? `<b class="u">偏貴，比${w}高 ${a}%</b>` : f <= -.1 ? `<b class="d">便宜，比${w}低 ${a}%</b>` : `<b>跟${w}差不多</b>`; };
          const calc14 = () => { const { o, y } = rows14(cN), u = cU, q = Math.max(1, cQ || 1), t = u * q, el = cd.querySelector('[data-out]'); if (!el) return; const ok = S5.filter(i => gd9(i) >= t).map(shortN3), r = coin13().w * 10; el.innerHTML = !u ? '<p>填一個價錢就幫你看貴不貴</p>' : `<p>這個價錢：${judge(o, y, u)}</p>` + (cM === 'buy' ? `<p>買 ${fmt(q)} 個要 <b>${money(t)}</b>${r ? `，${ntd(t)}` : ''}</p><p>${ok.length === 5 ? '五隻都買得起' : ok.length ? ok.map(esc).join('、') + ' 買得起' : `都買不起，最有錢的還差 ${money(t - Math.max(...S5.map(gd9)))}`}</p>` : `<p>在交易所賣給收購的人，實拿 <b>${money(t * .9)}</b>${r ? `，${ntd(t * .9)}` : ''}</p><p>自己上架賣掉，實拿約 <b>${money(t * .89)}</b>${r ? `，${ntd(t * .89)}` : ''}</p><p>跟玩家直接交易，拿 <b>${money(t)}</b>${r ? `，${ntd(t)}` : ''}</p>`); };
          const card14 = () => { const n = cN, X = rows14(n), { o, y, B, S, lr } = X, D = deals(), side = o.p ? 1 : 2, now = o.p || o.bp, t = now ? tr14(n, side, now) : null, v = vd14(o), [ab, as] = now ? ad14(o, t, y) : ['交易所現在沒有行情', '交易所現在沒有行情'], nf = inf9(n), mine = mine13()[n], H = ((D && D.H[n]) || []).filter(r => +r[side] > 0).slice(-14), md = H.map(r => +r[side]).sort((a, b) => a - b)[H.length >> 1] || 1, mx = Math.max(1, ...H.map(r => Math.min(+r[side], md * 4))), r = coin13().w * 10, big = now || (y && (y.sW || y.bW || (y.sT || y.bT) * r)) || 0, W = J('pxWatch', []) || [], row = (a, i, k) => `<div class="c-r${i ? '' : ' on'}"><div><b>${esc(a[0])}</b><small>${esc(a[2])}</small></div><div><b>${money(a[1])}</b><small>${nu14(a[1])}</small></div></div>`;
            const last = !now && H.length ? H[H.length - 1] : null, wp = o.A && o.A.lo < o.p * .97 ? o.A.lo : Math.round(o.p * .9);
            cd.innerHTML = `<div class="c-bg" data-x></div><section role="dialog" aria-label="${esc(n)}的物價"><header>${ico(n)}<div><b>${esc(n)}</b><small>${nf && nf[1] ? esc(nf[1]) : mine ? '' : '　'}</small></div><button class="pb" data-x aria-label="關閉">✕</button></header><div class="c-b">
              <div class="c-p"><div><b>${big ? money(big) : '沒有行情'}</b><small>${o.p ? '交易所最便宜' : o.bp ? '交易所有人收' : big ? 'LINE 喊的' : last ? `上次 ${last[0]} 是 ${money(+last[side])}` : ''}</small></div><div><b class="n">${big ? nu14(big) : ''}</b><small>${r ? `1 元＝${Math.round(r / 1e3) / 10} 萬` : ''}</small></div></div>
              <div class="c-t">${v ? `<span class="tr9 ${v[0]}">${v[1]}</span>` : ''}${t ? [['比昨天', t.d1], ['3 天', t.d3], ['7 天', t.d7], ['12 天', t.d12]].filter(z => z[1]).map(z => `<span class="tr9 ${Math.abs(z[1].p) < .05 ? 'e' : z[1].p > 0 ? 'u' : 'd'}">${z[0]}${Math.abs(z[1].p) < .05 ? '持平' : (z[1].p > 0 ? '漲' : '跌') + (z[1].p > 2 ? '很多' : ' ' + Math.round(Math.abs(z[1].p) * 100) + '%')}</span>`).join('') : ''}</div>
              ${now ? `<dl class="c-a"><dt>想買</dt><dd>${esc(ab)}</dd><dt>想賣</dt><dd>${esc(as)}${mine ? `（你有 ${fmt(mine.by.reduce((s, z) => s + z[2], 0))} 個）` : ''}</dd></dl>` : ''}
              ${dBar(now, side === 1 ? o.A : o.B)}${H.length > 1 ? `<div class="w1b s13" style="--n:${H.length}">${H.map((z, k) => `<div class="${k === H.length - 1 ? 'on' : ''}"><em>${H.length <= 7 ? wan(+z[side]) : ''}</em><i style="height:${Math.max(3, Math.min(+z[side], md * 4) / mx * 64)}px"></i><small>${z[0].split('/')[1]}</small></div>`).join('')}</div><small class="c-n">每天的${side === 1 ? '最低賣價' : '收購價'}，下面是幾號</small>` : ''}
              ${B.length ? `<div class="v5h">要買，哪裡便宜</div>${B.map(row).join('')}` : ''}${S.length ? `<div class="v5h">要賣，哪裡拿得多</div>${S.map(row).join('')}` : ''}
              ${lr ? `<details class="pc-more"><summary>LINE 是誰在喊</summary><p>${[lr.it[1] && '賣：' + lr.it[1], lr.it[2] && '收：' + lr.it[2], lr.it[3] && '備註：' + lr.it[3]].filter(Boolean).map(z => esc(String(z).replace(/(\d)T/g, '$1 元'))).join('<br>')}</p></details>` : ''}
              <div class="v5h">算一下</div><div class="v3-seg w6" style="--c:2"><button class="pb sm ${cM === 'buy' ? 'pri' : ''}" data-cm="buy">我要買</button><button class="pb sm ${cM === 'sell' ? 'pri' : ''}" data-cm="sell">我要賣</button></div>
              <div class="cn2"><label><input class="v3-in" data-uw inputmode="decimal" aria-label="一個幾萬天幣"><span>萬天幣</span></label><b>＝</b><label><input class="v3-in" data-ut inputmode="decimal" aria-label="一個幾元"><span>元</span></label></div><div class="cn2"><label><span>買賣幾個</span><input class="v3-in" data-uq inputmode="numeric" value="${cQ}" aria-label="幾個"></label></div><div class="c-o" data-out></div>
              <div class="two">${o.p || o.bp ? `<button class="pb pri" data-gm>${mine ? '去上架或買' : '去交易所看'}</button>` : ''}${o.p ? W.some(w => w.n === n && w.dir === 'sellLe') ? '<button class="pb" disabled>已設到價通知</button>' : `<button class="pb" data-wt="${wp}">跌到 ${wan(wp)} 通知我</button>` : ''}</div>
              <button class="pb wide" data-db>看能力、哪裡打、怎麼做</button><div class="cn2 c-f"><label><input class="v3-in" data-cq placeholder="查別的東西多少錢" aria-label="查別的東西"></label></div><div data-cr></div></div></section>`;
            setU(cU, ''); calc14(); };
          const r2 = v => v >= 100 ? Math.round(v) : Math.round(v * 1e4) / 1e4, setU = (u, skip) => { const a = cd.querySelector('[data-uw]'), b = cd.querySelector('[data-ut]'), r = coin13().w * 10; if (a && skip !== 'w') a.value = u ? r2(u / 1e4) : ''; if (b && skip !== 't') b.value = u && r ? r2(u / r) : ''; };
          const open14 = n => { cN = nx14(n); const X = rows14(cN); cQ = 1; cM = 'buy'; cU = Math.round((X.B[0] || X.S[0] || [0, 0])[1]); cd.hidden = false; card14(); cd.querySelector('.c-b').scrollTop = 0; }; window.__pipiPx = open14;
          const list14 = q => { if (!q) return ''; const L = find14(q).slice(0, 8); return L.map(n => { const X = rows14(n), p = (X.B[0] || X.S[0] || [0, 0])[1]; return `<button class="c-s" data-px14="${esc(n)}">${ico(n)}<b>${esc(n)}</b><span>${p ? money(p) + `<small>${nu14(p)}</small>` : '沒有行情'}</span></button>`; }).join('') || '<div class="none">找不到這樣東西</div>'; };
          const shut14 = () => { cd.hidden = true; cd.innerHTML = ''; };
          cd.onclick = e => { const t = k => e.target.closest('[data-' + k + ']'); let b; if (t('x')) shut14(); else if (b = t('cm')) { cM = b.dataset.cm; const X = rows14(cN), z = cM === 'buy' ? X.B[0] : X.o.bp ? [0, X.o.bp] : X.S[0]; if (z) cU = Math.round(z[1]); const s = cd.querySelector('.c-b').scrollTop; card14(); cd.querySelector('.c-b').scrollTop = s; } else if (t('gm')) { const n = cN, m = mine13()[n]; shut14(); m ? window.__pipiMkt(n) : window.__pipiMktBuy(n); } else if (b = t('wt')) { const W = J('pxWatch', []) || []; if (W.length >= 30) { toast('到價通知最多 30 項'); return; } W.push({ n: cN, dir: 'sellLe', p: +b.dataset.wt, t: Date.now() }); GM_setValue('pxWatch', W); toast(`已設定：${cN} 跌到 ${wan(+b.dataset.wt)} 就通知`); b.disabled = true; b.textContent = '已設到價通知'; } else if (t('db')) { const n = cN; shut14(); window.__pipiDb('item:' + n.replace(/^\+\d+\s*/, '')); } };
          cd.oninput = e => { const v = parseFloat(String(e.target.value).replace(/,/g, '')) || 0, r = coin13().w * 10; if (e.target.matches('[data-uw]')) { cU = v * 1e4; setU(cU, 'w'); } else if (e.target.matches('[data-ut]')) { cU = v * r; setU(cU, 't'); } else if (e.target.matches('[data-uq]')) cQ = Math.round(v); else if (e.target.matches('[data-cq]')) { cd.querySelector('[data-cr]').innerHTML = list14(e.target.value.trim()); return; } else return; calc14(); };
          document.addEventListener('keydown', e => { if (e.key === 'Escape' && !cd.hidden) shut14(); });
          // 任何一頁點「物價」都開這張卡，不觸發那一列原本的展開
          box.addEventListener('click', e => { const b = e.target.closest('[data-px14]'); if (!b) return; e.stopPropagation(); e.preventDefault(); open14(b.dataset.px14); }, true);
          // 買賣的四個分頁共用一個「查價錢」
          { const sb = document.createElement('div'); sb.id = 'v14Find'; sb.innerHTML = '<input class="v3-in" placeholder="查一樣東西多少錢、貴不貴" aria-label="查價錢"><div></div>'; const d1 = box.querySelector('#w1Deal'); d1.parentNode.insertBefore(sb, d1); const inp = sb.firstChild, ls = sb.lastChild; let tm = 0; inp.oninput = () => { clearTimeout(tm); tm = _st(() => { ls.innerHTML = list14(inp.value.trim()); }, 250); }; }
          // ════ 8.0 第三輪：危險紀錄、對話、隊伍 重做 ════
          window.__pipiIco = ico;
          const nm11 = i => esc(shortN3(i)), hm11 = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }, dd11 = t => { const d = new Date(t); return d.toDateString() === new Date().toDateString() ? '今天' : d.toDateString() === new Date(Date.now() - 864e5).toDateString() ? '昨天' : (d.getMonth() + 1) + '/' + d.getDate(); };
          const who11 = (cur, at, all) => `<div class="v3-seg w6" style="--c:6">${[[0, all || '全部'], ...S5.map(i => [i, shortN3(i)])].map(([k, t]) => `<button class="pb sm ${k === cur ? 'pri' : ''}" data-${at}="${k}">${esc(t)}</button>`).join('')}</div>`;
          // 所有「死掉」和「血太低回村」，合成一條時間線
          const bad11 = () => { const A = []; S5.forEach(i => { (J('deathLog' + i, []) || []).forEach(o => A.push({ i, d: 1, ...o })); (J('emgLog' + i, []) || []).forEach(o => A.push({ i, d: 0, t: o[0], z: o[1], p: o[2], ok: o[3] })); }); return A.sort((a, b) => b.t - a.t); };
          // 最近三天每小時漲幾 % 經驗（只看沒死的分鐘）
          const xph11 = i => { const S = ((statsGet(i) || {}).samples || []), t0 = Date.now() - 3 * 864e5; let ms = 0, x = 0; for (let k = 1; k < S.length; k++) { const a = S[k - 1], b = S[k], dt = b[0] - a[0]; if (b[0] < t0 || dt <= 0 || dt > 300000 || a[1] !== b[1] || b[2] < a[2]) continue; ms += dt; x += b[2] - a[2]; } return ms > 36e5 && x ? x / (ms / 36e5) : 0; };
          // 一群一群出事：20 分鐘內、3 隻以上
          const grp11 = A => { const G = [], B = A.slice().reverse(); for (let k = 0; k < B.length; k++) { const L = [B[k]]; let m = k + 1; while (m < B.length && B[m].t - L[L.length - 1].t < 12 * 6e4) L.push(B[m++]); const W = [...new Set(L.map(x => x.i))]; if (W.length >= 3) G.push({ a: L[0].t, b: L[L.length - 1].t, W, d: L.filter(x => x.d).length, e: L.filter(x => !x.d).length, z: L[0].z }); k = m - 1; } return G.reverse(); };
          { const el = mkBox('w1Dead', pMore); let w = 0, f = 'all', op = '';
            const P = live9('w1Dead', el, () => { const A = bad11(), t7 = Date.now() - 7 * 864e5, D = A.filter(x => x.d && x.t >= t7), td = D.filter(x => x.t >= day0()).length, yd = D.filter(x => x.t >= day0(1) && x.t < day0()).length, X = {}; S5.forEach(i => X[i] = xph11(i)); const hrs = D.reduce((s, x) => s + (x.lost && X[x.i] ? x.lost / X[x.i] : 0), 0), G = grp11(A.filter(x => x.t >= t7)).slice(0, 2), mn = +J('emgMin', 0) || 0, on = J('emgOn', true) !== false, base = Math.max(...S5.map(i => emgPct(i, 1)));
              const fast = D.filter(x => x.tr && x.tr.length > 1 && x.mx).map(x => Math.round(x.tr[x.tr.length - 2] / x.mx * 100)).filter(v => v > 0), hi = fast.length ? Math.max(...fast) : 0, lo = fast.length ? Math.min(...fast) : 0;
              const L = A.filter(x => (!w || x.i === w) && (f === 'all' || (f === 'd') === !!x.d)); let day = '';
              mh(el).innerHTML = `<div class="w1h e"><div><small>今天死亡</small><b class="${td ? 'no' : 'ok'}">${td} 次</b></div><div><small>昨天死亡</small><b class="${yd ? 'no' : 'ok'}">${yd} 次</b></div><div><small>這 7 天白練</small><b>${hrs ? '約 ' + (hrs >= 10 ? Math.round(hrs) : hrs.toFixed(1)) + ' 小時' : '0'}</b></div></div>
                ${G.map(g => `<div class="v9n"><b>${dd11(g.a)} ${hm11(g.a)} 到 ${hm11(g.b)}，${g.W.length} 隻接連出事</b><p>${g.W.map(nm11).join('、')}：死 ${g.d} 次、血太低回村 ${g.e} 次，在${esc(g.z || '同一張圖')}。${pkGrp(g)}</p></div>`).join('')}
                ${pkH12()}
                <div class="v3-h">怎麼少死一點</div>
                ${sw10('emgOn', on, '血量太低就自動回村', '回村不用卷軸，血回到八成自動傳回原本的地圖')}
                <div class="w1n"><span>血剩多少就回村<small>${mn ? `五隻都用 ${Math.max(mn, base)}%` : `照遊戲裡的設定，現在是 ${base}%`}</small></span><button class="pb sm" data-em="-1" aria-label="降低">−</button><b>${mn ? mn + '%' : '照遊戲'}</b><button class="pb sm" data-em="1" aria-label="提高">＋</button></div>
                <div class="hint">${fast.length ? `這 7 天有記到過程的 ${fast.length} 次死亡，倒下前 3 秒血量還有 ${lo === hi ? hi : lo + '～' + hi}%。用 ${Math.max(mn, base)}% 的話，其中 ${fast.filter(v => v < Math.max(mn, base)).length} 次會提早按回村${Math.max(mn, base) < 40 ? `；用 40% 是 ${fast.filter(v => v < 40).length} 次` : ''}。` : ''}調高會比較安全，但回村會變多，每次少打約 1 分鐘。只改腳本的判斷，遊戲裡的設定不動。</div>
                <div class="v3-h">什麼時候出事</div>${chips([['all', '全部'], ['d', '死掉'], ['e', '差點死，有回村']], f, 'f')}${who11(w, 'w')}
                ${L.slice(0, lim('w1Dead', f + w, 15)).map(x => { const k = x.i + '_' + x.t, o = op === k, h = dd11(x.t) !== day ? `<div class="w1d">${day = dd11(x.t)}</div>` : ''; const bars = x.tr && x.tr.length && x.mx ? `<div class="w1hp">${x.tr.map(v => `<span><i style="height:${Math.max(2, v / x.mx * 54)}px"></i><small>${v}</small></span>`).join('')}</div>` : '';
                  return `${h}<div class="w1e" style="--c:${x.d ? '#ff5f48' : '#f2b04a'}" ${x.d ? `data-o="${k}"` : ''}><time>${hm11(x.t)}</time><div><b>${nm11(x.i)}</b>${x.d ? `死掉${x.lost ? `，經驗少 ${x.lost}%` : ''}` : `血剩 ${x.p}%，${x.ok ? '有回到村莊' : '沒有回成'}`}${(y => y ? `<span style="color:#ff8a75">，被玩家 ${esc(y)} 打</span>` : '')(pkOf(x.i, x.t))}<small>${esc(x.z || '地圖不明')}${x.d ? '・' + esc(x.why || '') : ''}</small>${o ? `<div class="w1x2">${bars ? '最後 30 秒的血量' + bars : ''}${x.mp != null ? `<p>死前魔力剩 ${x.mp}%${x.mp < 15 ? '，補血魔法放不出來' : ''}</p>` : ''}${x.mobs && x.mobs.length ? `<p>旁邊的怪：${x.mobs.map(esc).join('、')}</p>` : ''}${x.ln && x.ln.length ? `<p>死前遊戲寫了：<br>${x.ln.map(esc).join('<br>')}</p>` : ''}${x.lost && X[x.i] ? `<p>照平常的速度，約 ${(x.lost / X[x.i]).toFixed(1)} 小時練回來</p>` : ''}${!bars && x.mp == null ? '<p>這一次沒有記到過程。</p>' : ''}</div>` : ''}</div>${x.d ? `<i>${o ? '−' : '＋'}</i>` : ''}</div>`; }).join('') || '<div class="none">沒有紀錄</div>'}${moreB('w1Dead', L.length)}`; });
            el.onclick = e => { const t = q => e.target.closest('[data-' + q + ']'); let b; if (b = t('tg')) { const k = b.dataset.tg, on = k === 'pkHome' ? !!J(k, false) : J(k, true) !== false; GM_setValue(k, !on); toast(on ? '已關閉' : '已開啟'); P(true); } else if (b = t('em')) { const S = [0, 25, 30, 35, 40, 45, 50], k = Math.max(0, S.indexOf(+J('emgMin', 0) || 0)); GM_setValue('emgMin', S[Math.max(0, Math.min(S.length - 1, k + +b.dataset.em))]); P(true); } else if (b = t('f')) { f = b.dataset.f; P(true); } else if (b = t('w')) { w = +b.dataset.w; P(true); } else if (b = t('o')) { op = op === b.dataset.o ? '' : b.dataset.o; P(true); } }; }

          // ── 對話：預設只看有用的，撿金幣、打幾點傷害那些收起來 ──
          { const el = mkBox('w1Chat', pMore); let c = 'use', w = 0, q = '';
            const NO = /金幣\s*[(（]\d|命中 \d+ 隻怪物|^你覺得舒服多了|^在極大的痛苦中|^感覺到魔力的轉移|^施咒失敗|自動瞬移|施放 |^狀態(結束|生效)|^變身為|^你(的動作|變得|感覺)|離線掛機期間|^販售 /, TK = /一般|隊伍|血盟|世界|密語|聊天/;
            const CT = [['use', '有用的'], ['talk', '玩家說的'], ['loot', '掉寶'], ['boss', '首領'], ['all', '全部']], COL = { 被打: '#ff5f48', 玩家: '#3ff0dc', 掉寶: '#f2b04a', 公告: '#ff8a75', 遊戲: '#c9b591', 戰鬥: '#8f7a5e' };
            const kd = r => /受到玩家/.test(r[2]) ? '被打' : TK.test(r[1]) || /^\[(世界|血盟|隊伍|密語|一般)\]/.test(r[2]) ? '玩家' : /伺服器/.test(r[2]) ? '公告' : r[1] === '掉落' ? '掉寶' : r[1] === '戰鬥' ? '戰鬥' : '遊戲';
            const P = live9('w1Chat', el, () => { const A = []; S5.forEach(i => { if (!w || w === i) (J('chat' + i, []) || []).forEach(r => A.push([r[0], r[1] || '', String(r[2]), i])); }); A.sort((a, b) => a[0] - b[0]);
              const seen = new Map(), L = []; A.forEach(r => { const o = seen.get(r[2]); if (o && r[0] - o.t < 8000 && !o.w.includes(r[3])) { o.w.push(r[3]); return; } const x = { t: r[0], k: kd(r), x: r[2], w: [r[3]] }; seen.set(r[2], x); L.push(x); });
              const dear = x => { const g = x.x.match(/給你\s*(.+?)(?:\s*[(（]\d+[)）])?$/); return !!g && (Math.round(mktNet(g[1])) || npc9(g[1])) >= 3000; }, boss = x => /強大怪物|首領|BOSS/i.test(x.x), F = L.filter(x => (c === 'all' || (c === 'talk' ? x.k === '玩家' : c === 'boss' ? boss(x) : c === 'loot' ? x.k === '掉寶' && !NO.test(x.x) && !/^隊員/.test(x.x) : !NO.test(x.x) && !/^隊員|強化失敗|撿起/.test(x.x) && (x.k !== '掉寶' || dear(x)) && (x.k !== '玩家' || /密語/.test(x.x)))) && (!q || x.x.includes(q))).reverse(), n = lim('w1Chat', c + w + q, 40), hi = L.length - F.length;
              const cl = t => esc(t.replace(/^\[系統\]\s*/, '').replace(/^伺服器[：:]\s*/, '').replace(/^\[(世界|血盟|隊伍|一般|密語)\]\s*/, '')), mk = t => q ? cl(t).split(esc(q)).join(`<mark>${esc(q)}</mark>`) : cl(t), ch = t => (t.match(/^\[(世界|血盟|隊伍|一般|密語)\]/) || [])[1];
              mh(el).innerHTML = `<div class="v3-seg w6" style="--c:5">${CT.map(([k, t]) => `<button class="pb sm ${k === c ? 'pri' : ''}" data-c="${k}">${t}</button>`).join('')}</div>${who11(w, 'w')}<input style="width:100%" class="v3-in" data-q placeholder="搜尋對話、人名、物品" value="${esc(q)}" aria-label="搜尋對話">
                <div class="hint" style="margin:8px 0 4px">${L.length ? `從 ${dd11(L[0].t)} ${hm11(L[0].t)} 開始，${F.length} 行${c === 'use' && hi ? `；撿金幣、傷害數字、別人聊天共 ${hi} 行收在「全部」` : ''}。` : '還沒有對話紀錄。'}</div>
                ${F.slice(0, n).map(x => `<div class="w1e s" style="--c:${COL[x.k]}"><time>${hm11(x.t)}</time><div><b style="color:${COL[x.k]}">${ch(x.x) || x.k}</b>${mk(x.x)}${w || x.w.length >= 5 ? '' : `<small>${x.w.map(nm11).join('、')}</small>`}</div></div>`).join('') || '<div class="none">沒有這一類的對話</div>'}${moreB('w1Chat', F.length)}`; });
            el.onclick = e => { let b; if (b = e.target.closest('[data-c]')) { c = b.dataset.c; P(true); } else if (b = e.target.closest('[data-w]')) { w = +b.dataset.w; P(true); } };
            el.oninput = e => { if (!e.target.matches('[data-q]')) return; q = e.target.value.trim(); clearTimeout(el._q); el._q = _st(() => { if (_cmpIn(el)) return; P(true); const I = el.querySelector('[data-q]'); I.focus(); try { I.setSelectionRange(I.value.length, I.value.length); } catch (x) {} }, 400); }; }

          // ── 隊伍：現在誰跟誰同隊、開關、好友 ──
          { const el = mkBox('w1Pty', mkPane('map'), box.querySelector('#v8Team')), ck = id => box.querySelector(id), hit = id => { const b = ck(id); if (b) b.click(); };
            const P = live9('w1Pty', el, () => { const now = Date.now(), live = S5.filter(i => now - (st9(i).t || 0) < 45000), T = {}; live.forEach(i => { const p = st9(i).ptm; if (p && p.mem && p.mem.length) { const k = p.mem.slice().sort().join(); T[k] = T[k] || p; } }); let L = Object.values(T); if (!L.length && live.length > 1 && live.every(i => +st9(i).pt === live.length)) { const r = J('ptyReal', null); L = [{ mem: live, lead: r && live.includes(r.lead) ? r.lead : live[0] }]; }
              const main = L.sort((a, b) => b.mem.length - a.mem.length)[0], n = main ? main.mem.length : 0, c = J('ptyChk', null), au = !!J('ptyAuto', false), sm = J('ptySame', true) !== false, ld = +J('ptyLead', 0) || 0;
              mh(el).innerHTML = `<div class="v3-h">現在的隊伍</div><div class="w1ty">${S5.map(i => { const inn = main && main.mem.includes(i), on = live.includes(i); return `<div class="${inn ? 'on' : ''}"><img data-im="${faceN(i)}" src="${IM(faceN(i))}" alt=""><b>${nm11(i)}</b><small>${!on ? '沒在線上' : inn ? (main.lead === i ? '隊長' : '在隊伍') : '沒在隊伍'}</small></div>`; }).join('')}</div>
                <div class="hint">${n === 5 ? '五隻都在同一隊。' : n ? `隊伍裡有 ${n} 隻。` : '現在沒有組隊。'}${au && c ? `${Math.max(0, Math.round((now - c.t) / 60000))} 分鐘前檢查過${c.ok ? '，正常' : '，正在自動補邀請'}。` : ''}</div>
                <div class="two"><button class="pb pri" data-p="#pcPtyOn">${n === 5 ? '重新組隊' : '五隻組隊'}</button><button class="pb" data-off>全部退隊</button></div>
                ${sw10('ptyAuto', au, '自動維持隊伍', '有人重整或斷線掉出去，隊長會自己重新邀請')}${sw10('ptySame', sm, '組隊時一起換到隊長的地圖', '關掉的話，組隊只邀請、不換地圖')}
                <div class="w1n"><span>誰當隊長<small>下次組隊生效</small></span><select class="v3-in" data-ld style="width:150px">${opts([[0, '自動'], ...S5.map(i => [i, shortN3(i)])], ld)}</select></div>
                <div class="w1n"><span>互加好友<small>${S5.map(i => { const f = J('friends' + i, null); return `${shortN3(i)} ${f && f.list ? f.list.length + '/4' : '還沒讀'}`; }).join('、')}</small></span><button class="pb" style="width:auto;padding:0 14px!important;font-size:14.5px!important" data-p="#pcFr">重新加</button></div>
                <div class="hint">隊友在同一個畫面時，每多一人經驗多 3%；寶物是各自依傷害抽，組隊不影響。</div>`; });
            el.onclick = e => { let b; if (b = e.target.closest('[data-tg]')) { const k = b.dataset.tg; GM_setValue(k, k === 'ptySame' ? J(k, true) === false : !J(k, false)); P(true); } else if (b = e.target.closest('[data-p]')) hit(b.dataset.p); else if (b = e.target.closest('[data-off]')) two9(b, '再按一次：全部退隊', () => { hit('#pcPtyOff'); hit('#pcPtyOff'); P(true); }); };
            el.onchange = e => { if (e.target.matches('[data-ld]')) { GM_setValue('ptyLead', +e.target.value); e.target.blur(); toast('隊長改好了，下次組隊生效'); P(true); } }; }

          // ── 今天：半夜剛跨日，數字都還很小，先放昨天的成績 ──
          { const el = mkBox('w1Yd', pHome, pHome.querySelector('#v3Ov')); let T = 0, H = '';
            live9('w1Yd', el, () => { if (Date.now() - T > 60000) { T = Date.now(); H = ''; { const y = rep9(1), N = [2, 3, 4, 5, 6, 7].map(o => rep9(o).net).filter(v => v), av = N.length ? N.reduce((a, b) => a + b, 0) / N.length : 0, top = N.length > 2 && y.net > Math.max(...N); if (y.n) H = `<button class="w1yd" data-y><span><small>昨天五隻一共賺</small><b>${wan(y.net)}</b></span><span class="m">${top ? '這 7 天最高' : av ? `比前幾天平均${y.net >= av ? '多' : '少'} ${Math.round(Math.abs(y.net - av) / av * 100)}%` : ''}<br><u class="${y.die ? 'no' : ''}">死 ${y.die} 次</u>，每隻 ${Math.round(y.idle / y.n)} 分鐘沒掛到</span><i>›</i></button>`; } } mh(el).innerHTML = H; });
            el.onclick = e => { if (e.target.closest('[data-y]')) goSub('who', 'day'); }; }
          mv('#v3Death', pMore); _st(() => { try { showTab(curT); } catch (e) {} }, 0);
        }
        // 首頁最下面：五隻一起操作
        const act = document.createElement('div'); act.id = 'v5Act'; pHome.appendChild(act); let actSig = '';
        const paintAct = () => { const P = GM_getValue('paused', false), sig = String(P) + '|' + (window.__pipiVer || ''); if (sig === actSig) return; actSig = sig;
          act.innerHTML = `<div class="v5ab"><button class="pb" data-a="map"><img data-im="i_tp" src="${IM('i_tp')}" alt="">五隻換地圖</button><button class="pb" data-a="town"><img data-im="i_town" src="${IM('i_town')}" alt="">五隻回村</button><button class="pb ${P ? 'pri' : 'dan'}" data-a="stop"><img data-im="i_stop" src="${IM('i_stop')}" alt="">${P ? '全部開啟' : '停止掛機'}</button></div><div class="v5v">${esc(window.__pipiVer || '')}</div>`;
          const two = (b, t2, f) => { if (!b.dataset.sure) { const t1 = b.innerHTML; b.dataset.sure = 1; b.textContent = t2; _st(() => { if (b.isConnected && b.dataset.sure) { delete b.dataset.sure; b.innerHTML = t1; } }, 5000); return; } delete b.dataset.sure; f(); actSig = ''; paintAct(); };
          act.querySelector('[data-a=map]').onclick = () => goSub('map', 'go');
          act.querySelector('[data-a=town]').onclick = e => two(e.currentTarget, '再按一次：5 隻都回村', () => { for (let i = 1; i <= SLOTS; i++) sendCmd(i, { t: Date.now(), type: 'town' }); });
          act.querySelector('[data-a=stop]').onclick = e => P ? (GM_setValue('paused', false), actSig = '', _st(paintAct, 300)) : two(e.currentTarget, '再按一次：5 隻都停手', () => { GM_setValue('paused', 'hunt'); toast('已停止掛機：角色停手，可以進遊戲手動操作'); }); };
        // 自動化：所有自動規則一頁看完
        const KEEPT = { 30: '三成', 50: '一半', 70: '七成' };
        const paintAuto = () => { try { if (!au.offsetParent) return;
          const C = sandCfg(), td = new Date().toDateString(), t0 = new Date().setHours(0, 0, 0, 0), sd = S5.map(i => GM_getValue('sand' + i, null) || {}); let bx = 0, sup = 0;
          sd.forEach(r => { if (r.d === td) bx += r.buy || 0; }); S5.forEach(i => ((statsGet(i) || {}).ev || []).forEach(e => { if (e[0] >= t0 && e[1] === 'spend' && e[2] === '自動補給') sup += e[3]; }));
          const cap = +GM_getValue('autoCap', AUTO_CAP), onN = S5.filter(i => C[i].on).length, buyN = S5.filter(i => C[i].on && C[i].buy).length, stopN = S5.filter(i => C[i].on && C[i].buy && sd[i - 1].stop === td).length;
          const sc = S5.map(i => GM_getValue('supCfg' + i, null)), supOn = sc.filter(x => x && x.on).length, it = Object.entries((sc.find(x => x && x.on && Object.keys(x.items || {}).length) || {}).items || {}).slice(0, 2).map(([n, v]) => `${n}低於 ${v[0]} 補到 ${v[1]}`).join('、');
          const SA = GM_getValue('sellAll', null), sellOn = S5.filter(i => (GM_getValue('sell' + i, null) || {}).on).length, put = Object.values(GM_getValue('whRule', {}) || {}).filter(v => v === 'put').length, whAt = +GM_getValue('whAt', 40);
          const M = GM_getValue('clsStdMeta', {}) || {}, stdT = Object.keys(M).map(c => `${c}照${shortN3(+M[c].src)}`).join('、'), bad = S5.filter(i => { const o = GM_getValue('stdOk' + i, null); return o && o.ok === false; }).length;
          const lintN = S5.reduce((a, i) => a + cfgLint(i).out.length, 0);
          const tm = Math.max(1, Math.min(30, Math.round(+GM_getValue('tpMob', 6) || 6))), rh = +GM_getValue('reloadH', 0) || (GM_getValue('ptyAuto', false) ? 3 : RELOAD_HOURS);
          const R = [['i_sand', '沙漏羽毛', onN ? `自動吃${buyN ? '、額度夠就自己買箱' : ''}，至少存${KEEPT[C.keep] || C.keep + '%'}` : '現在沒有開', stopN ? `${stopN} 隻今天暫停買` : onN ? `${onN} 隻開啟` : '沒有開', !stopN && onN > 0, 'auto', 'sand'],
            ['i_potion', '自動補給', it || '藥水、箭、食物快用完就自己補', supOn === SLOTS ? '5 隻開啟' : `${SLOTS - supOn} 隻沒開`, supOn === SLOTS, 'chars', 'cost'],
            ['i_trade', '自動販賣', `五隻共用一份清單，共 ${((SA && SA.list) || []).length} 樣`, sellOn === SLOTS ? '5 隻開啟' : `${SLOTS - sellOn} 隻沒開`, sellOn === SLOTS, 'auto', 'auto'],
            ['i_wh', '自動存倉庫', whAt ? `負重到 ${whAt}% 就回村，存你勾的 ${put} 樣` : '現在沒有開', whAt ? '開啟' : '沒有開', !!whAt, 'auto', 'auto'],
            ['i_shield', '掛機設定', stdT || '還沒有指定各職業的標準', bad ? `${bad} 隻有差異` : '同職業一致', !bad, 'auto', 'set'],
            ['i_find', '設定健檢', lintN ? '補血順序、補給清單、低血量回村有地方要看' : '補血順序、補給清單、低血量回村都檢查過', lintN ? `${lintN} 件要看` : '沒有問題', !lintN, 'auto', 'set'],
            ['i_town', '血量太低就回村', `血量低於 ${[...new Set(S5.map(i => emgPct(i)))].join('%、')}% 就按回村，血回到八成再回去`, GM_getValue('emgOn', true) !== false ? '開啟' : '沒有開', GM_getValue('emgOn', true) !== false, 'auto', 'set'],
            ['i_tp', '怪太多就瞬移', `身邊怪物超過 ${tm} 隻就換位置`, '開啟', true, 'auto', 'set'],
            ['i_shield', '聖誕樹增益', (S5.map(i => { const b = GM_getValue('buf' + i, null) || {}, t = GM_getValue('tree' + i, null) || {}, lf = Math.round(((b.tree || 0) - Date.now()) / 60000); return `${shortN3(i)} ${lf > 0 ? '剩 ' + lf + ' 分' : t.n ? '沒點到' : '沒有'}`; }).join('、')) + '。沒有就回奇岩點，防禦多 2、魔防 +5%', GM_getValue('treeOn', true) !== false ? '開啟' : '沒有開', GM_getValue('treeOn', true) !== false, 'auto', 'tree'],
            ['i_pet', '魔法娃娃', S5.map(i => { const b = (GM_getValue('buf' + i, null) || {}).doll || [], d = b.filter(x => !/^觀賞/.test(x[0]))[0], lf = d && d[1] ? Math.round((d[1] - Date.now()) / 60000) : 0; return `${shortN3(i)} ${d ? d[0].replace(/^.*?[:：]\s*/, '').replace(/^魔法娃娃\s*[:：]?\s*/, '') + (d[1] ? lf > 0 ? ' 剩 ' + lf + ' 分' : ' 到期' : '') : '沒帶'}`; }).join('、'), `${S5.filter(i => ((GM_getValue('buf' + i, null) || {}).doll || []).some(x => !/^觀賞/.test(x[0]))).length} 隻有帶`, S5.every(i => ((GM_getValue('buf' + i, null) || {}).doll || []).some(x => !/^觀賞/.test(x[0]))), 'who', 'abil'],
            ['i_reload', '自動重整登入', `每 ${rh} 小時重整，被踢下線會自己重新登入`, '開啟', true, 'auto', 'set'],
            ['i_bell', '手機推播', '死亡、卡住、補給異常才通知', '看設定', true, 'auto', 'push']];
          const wan = v => v >= 10000 ? (Math.round(v / 1000) / 10).toLocaleString() + ' 萬' : fmt(v);
          au.innerHTML = `<div class="v5sp"><div class="t"><div class="m"><small>今天自動花掉</small><b>${wan(bx * SAND_PRICE + sup)}</b><span>沙漏箱 ${bx} 箱${sup ? '、補給 ' + fmt(sup) : ''}</span></div><button class="pb ${buyN ? 'pri' : ''}" data-ab>${buyN ? `自動買箱：${buyN} 隻開著` : '自動買箱：全關'}</button></div>
            <div class="c"><div class="m">每天最多自動買箱<small>五隻合計，超過就停下來通知你</small></div><button class="pb" data-cp="-1" aria-label="減少上限">−</button><b>${cap ? wan(cap) : '不限制'}</b><button class="pb" data-cp="1" aria-label="增加上限">＋</button></div></div>
            <div class="v3-h">自動規則　${R.length} 項</div><div class="v5rl">${R.map((r, k) => `<button class="v5ru" data-r="${k}"><img data-im="${r[0]}" src="${IM(r[0])}" alt=""><span class="m"><b>${r[1]}</b><small${/聖誕樹|魔法娃娃/.test(r[1]) ? ' style="-webkit-line-clamp:5;max-height:none"' : ''}>${esc(r[2])}</small></span><span class="ch ${r[4] ? 'ok' : 'bad'}">${esc(r[3])}</span><i>›</i></button>`).join('')}</div>
            <div class="hint">點任何一項進去改。買沙漏箱的錢每隻各算各的，詳細在「沙漏羽毛」。</div>`;
          au.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = R[+b.dataset.r]; if (r[6] === 'tree') { const v = GM_getValue('treeOn', true) === false; GM_setValue('treeOn', v); toast(v ? '聖誕樹增益：打開，沒有增益就去點' : '聖誕樹增益：關掉，不會再特地跑'); paintAuto(); } else if (r[0] === 'i_reload') goSub('auto', 'push'); else if (r[6] === 'set') window.__pipiSet({ i_shield: 'std', i_find: 'lint', i_town: 'lint', i_tp: 'tp' }[r[0]] || ''); else goSub(r[5], r[6]); });
          au.querySelector('[data-ab]').onclick = () => { const c = sandCfg(), v = !buyN; S5.forEach(i => { c[i].buy = v; }); GM_setValue('sandCfg', c); toast(v ? '五隻都打開自動買箱' : '五隻都不自動買箱'); paintAuto(); };
          au.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => { const d = +b.dataset.cp, c0 = +GM_getValue('autoCap', AUTO_CAP); let v = c0 ? c0 + d * SAND_PRICE : d < 0 ? 10 * SAND_PRICE : 0; if (v < SAND_PRICE) v = SAND_PRICE; if (v > 10 * SAND_PRICE) v = 0; GM_setValue('autoCap', v); paintAuto(); });
        } catch (e) { au.innerHTML = '<div class="hint">讀取中…</div>'; _st(paintAuto, 800); } };
        _fp.v5Auto = paintAuto; _fp.v5Act = () => { actSig = ''; paintAct(); };
        _si(() => { if (document.hidden || !box.isConnected) return; paintBell(); paintAct(); if (au.offsetParent && !au.contains(document.activeElement)) paintAuto(); }, 3000);
        const css = document.createElement('style'); css.id = 'pipiV5Css'; css.textContent = `
        .v5pw{margin:10px 0 2px;padding:10px;border:1px solid #3a2028;background:#140b0e}.v5pw>b{display:block;font-size:13px;color:#f0e4cf;margin-bottom:6px}
        .v5pw .r{display:flex;align-items:center;gap:6px;margin-top:6px;font-size:13px;color:#cdbda4}.v5pw .r span{flex:0 0 auto;white-space:nowrap}.v5pw .r input{flex:1 1 60px;min-width:0;width:auto!important;min-height:38px}.v5pw .r .pb{flex:0 0 auto;min-height:38px!important;white-space:nowrap}
        .v5pwr{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #2c171c}.v5pwr .m{flex:1 1 auto;min-width:0}.v5pwr b{display:block;font-size:14px;color:#f0e4cf;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.v5pwr small{display:block;font-size:12px;color:#b39d7e;margin-top:2px}
        .v5pwr .ch,.v5ln .ch{flex:0 0 auto;font-size:12px;padding:3px 8px;border:1px solid #5a2c33;color:#b39d7e;white-space:nowrap}.v5pwr .ch.ok,.v5ln .ch.ok{border-color:#9be65c;color:#9be65c}.v5ln .ch.bad{border-color:#ff5f48;color:#ff5f48}.v5ln .ch.wn{border-color:#f2b04a;color:#f2b04a}
        .v5pwr .pb.x{flex:0 0 auto;width:38px!important;min-width:38px;min-height:38px!important;padding:0!important}
        .v5ln{padding:10px 0;border-bottom:1px solid #2c171c}.v5ln .h{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.v5ln .h b{font-size:15px;color:#f0e4cf}.v5ln .h small{font-size:12px;color:#a08b6d;margin-left:auto}
        .v5ln p{margin:6px 0 0;padding-left:10px;border-left:3px solid #f2b04a;font-size:13px;line-height:1.5;color:#ddd0b8}.v5ln p.bad{border-left-color:#ff5f48}.v5ln p.ok{border-left-color:#9be65c}
        .v5pr{display:flex;align-items:center;gap:10px;margin:10px 0 4px;padding:10px 12px;border:1px solid #3a2028;background:#140b0e}
        .v5pr>div{flex:1 1 auto;min-width:0}.v5pr b{display:block;font-size:13.5px;color:#f0e4cf}.v5pr small{display:block;font-size:12px;color:#b39d7e;line-height:1.45;margin-top:2px}
        .v5pr .pb{flex:0 0 auto;min-height:38px!important;white-space:nowrap}
        .v5st{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin:0 0 8px}
        .v5st .pb{min-height:42px!important;font-size:14px!important;opacity:.5;white-space:nowrap}.v5st .pb.on{opacity:1}
        @media (min-width:700px){.v5st{grid-template-columns:repeat(4,1fr)}}
#pipiCon .v3-hero{background:linear-gradient(180deg,rgba(11,9,8,.2),rgba(11,9,8,.9)),url(${IMG}banner.webp) center/cover no-repeat!important;padding:26px max(16px,env(safe-area-inset-right,0px)) 10px max(16px,env(safe-area-inset-left,0px))!important;align-items:flex-end!important}
#pipiCon .pc-bar{background:#090507!important;border-bottom:1px solid #3a2028!important}
#pipiCon .hd-t b{font-size:22px!important;font-weight:900!important;text-shadow:0 0 10px #3ff0dc,0 0 2px #000}#pipiCon .hd-t span{font-weight:700;text-shadow:0 0 4px #000}
#pipiCon .hd-b .pb{background:rgba(11,9,8,.78)!important;border:1px solid #3ff0dc!important;border-radius:0!important;clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);min-height:44px!important}
#pipiCon #v5Bell{position:relative;overflow:visible}#pipiCon #v5Bell i{font-style:normal;min-width:18px;height:18px;border-radius:9px;background:#ff5f48;color:#090507;font-size:12px;font-weight:700;line-height:18px;text-align:center;margin-left:2px;padding:0 4px;box-sizing:border-box}
#pipiCon .pc-bnav{background:#0c0709!important;border-top:1px solid #3a2028!important}
#pipiCon .pc-tab .v5i{width:30px;height:30px;border-radius:7px;opacity:.6;display:block}#pipiCon .pc-tab.on .v5i{opacity:1}
#pipiCon .pc-bnav .pc-tab{border-top:2px solid transparent!important;min-height:58px!important}#pipiCon .pc-bnav .pc-tab.on{border-top-color:#3ff0dc!important;font-weight:700!important}
#pipiCon .pc-tabs:not(.pc-bnav) .pc-tab .v5i{width:24px;height:24px}
#pipiCon .sg-bar button{flex:1 1 0!important;padding-left:4px!important;padding-right:4px!important;font-size:14px}
#pipiCon #pcSum:empty{display:none}#pipiCon #pcSum{margin:0 0 12px}
#pipiCon .v5th{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 8px}#pipiCon .v5th b{color:#ff9a85;font-size:15px}
#pipiCon .v5t{display:flex;align-items:center;gap:8px;background:#230f0a;border:1px solid #86331f;padding:8px 12px;min-height:56px;margin:0 0 8px}
#pipiCon .v5t .m{flex:1;min-width:0}#pipiCon .v5t .m b{display:block;font-size:14.5px;color:#fff;line-height:1.4}#pipiCon .v5t .m small{display:block;font-size:12.5px;color:#d8bcae;line-height:1.45}
#pipiCon .v5t .pb{min-height:44px!important;min-width:64px;border-radius:0!important;clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);font-weight:700}
#pipiCon .v5t .pb.pri{background:#ff5f48!important;border-color:#ff5f48!important;color:#090507!important}#pipiCon .v5t .pb:not(.pri){background:transparent!important;border:1px solid #86331f!important;color:#ff9a85!important}#pipiCon .v5t .pb.x{min-width:44px;padding:0!important}
#pipiCon .v5tm{display:block;width:100%;text-align:left;background:none;border:0;color:#ff9a85;font-size:13.5px;min-height:36px;padding:0;cursor:pointer}
#pipiCon #pcDash .kp{gap:8px!important}#pipiCon #pcDash .kp>div{background:#170d10;border:1px solid #3a2028;padding:8px 10px!important;clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}
#pipiCon #v3Ov{gap:0!important;background:#170d10;border:1px solid #3a2028;grid-template-columns:minmax(0,1fr)!important}#pipiCon .v5c{min-width:0}
#pipiCon .v5c{border-bottom:1px solid #241318;cursor:pointer}#pipiCon .v5c:last-of-type{border-bottom:0}#pipiCon .v5c.open{background:#180d11}
#pipiCon .v5r{display:flex;align-items:center;gap:10px;padding:0 12px;min-height:70px}
#pipiCon .v5r .pt{width:46px;height:46px;object-fit:cover;border:1px solid #3ff0dc;border-radius:6px;flex:none}
#pipiCon .v5m{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
#pipiCon .v5n{display:flex;align-items:baseline;gap:6px;white-space:nowrap;overflow:hidden}#pipiCon .v5n b{font-size:16px;color:#fff;line-height:1.3}#pipiCon .v5n small{font-size:12px;color:#b39d7e;overflow:hidden;text-overflow:ellipsis}
#pipiCon .v5b{display:flex;gap:4px}#pipiCon .v5b i{flex:1;height:5px;border-radius:3px;background:#2b0e0a;overflow:hidden}#pipiCon .v5b i b{display:block;height:5px;background:#ff5f48}#pipiCon .v5b i.mp{background:#14233a}#pipiCon .v5b i.mp b{background:#4f9dff}
#pipiCon .v5s{font-size:12px;color:#b39d7e;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#pipiCon .v5g{text-align:right;flex:none}#pipiCon .v5g b{display:block;font-size:15px;font-weight:700;line-height:1.4;font-variant-numeric:tabular-nums}#pipiCon .v5g small{display:block;font-size:12px;color:#b39d7e}
#pipiCon .v5c>.v3-pend{margin:0 12px 8px}
#pipiCon .v5x{padding:0 12px 12px;cursor:default}#pipiCon .v5x .kp{margin:4px 0 10px}#pipiCon .v5x .kp b{font-size:15px}
#pipiCon .v5x .c-map{display:flex;align-items:center;gap:10px;margin:0 0 10px}#pipiCon .v5x .c-map img{width:64px;height:42px;object-fit:cover;border-radius:6px;border:1px solid #3a2028;flex:none}#pipiCon .v5x .c-zn{font-size:14px;color:#fff}#pipiCon .v5x .c-hm{font-size:12.5px;color:#b39d7e;line-height:1.5}
#pipiCon .v5x .v5mz{width:100%;min-height:46px;margin:0 0 10px;font-size:14px;color:#3ff0dc}#pcSheet .v3-mrow .bt .v3-mob{grid-column:1/-1;color:#3ff0dc!important}#pipiCon .v5x .v4q{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0!important}#pipiCon .v5x .v4q button{flex-direction:column;gap:2px;min-height:58px;font-size:12.5px;padding:4px 0;border-radius:0;clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}#pipiCon .v5x .v4q button img{width:26px;height:26px;border-radius:5px}
#pipiCon .v5ab{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0 6px}#pipiCon .v5ab .pb{min-height:46px;font-size:13px;font-weight:700;gap:6px;padding:0 4px;border-radius:0;clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}#pipiCon .v5ab .pb img{width:24px;height:24px;border-radius:5px}
#pipiCon .v5ab .pb.dan{background:#230f0a!important;border:1px solid #86331f!important;color:#ff9a85!important}
#pipiCon .v5v{font-size:12px;color:#b39d7e;margin:0 0 8px}
#pipiCon .v5sp{background:#170d10;border:1px solid #3a2028;padding:12px;margin:0 0 14px}#pipiCon .v5sp .t,#pipiCon .v5sp .c{display:flex;align-items:center;gap:8px}#pipiCon .v5sp .c{border-top:1px solid #241318;margin-top:10px;padding-top:10px}
#pipiCon .v5sp .m{flex:1;min-width:0;font-size:13.5px;line-height:1.4}#pipiCon .v5sp small{display:block;font-size:12px;color:#b39d7e}#pipiCon .v5sp .t b{font-size:22px;color:#f2b04a;line-height:1.35;margin-right:6px}#pipiCon .v5sp .t span{font-size:13px;color:#b39d7e}
#pipiCon .v5sp .c b{min-width:76px;text-align:center;color:#f2b04a;font-size:15px}#pipiCon .v5sp .pb{min-height:44px;min-width:44px;border-radius:0;clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);font-weight:700}
#pipiCon .v5rl{background:#170d10;border:1px solid #3a2028}
#pipiCon .v5ru{display:flex;align-items:center;gap:10px;width:100%;min-height:62px;padding:0 12px;background:none;border:0;border-bottom:1px solid #241318;color:#f0e4cf;text-align:left;cursor:pointer;font:inherit}#pipiCon .v5ru:last-child{border-bottom:0}
#pipiCon .v5ru img{width:38px;height:38px;border-radius:8px;flex:none}#pipiCon .v5ru .m{flex:1;min-width:0}#pipiCon .v5ru .m b{display:block;font-size:15px;line-height:1.4}#pipiCon .v5ru .m small{display:block;font-size:12px;color:#b39d7e;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#pipiCon .v5ru .ch{font-size:12px;font-weight:700;padding:3px 7px;flex:none}#pipiCon .v5ru .ch.ok{color:#9be65c;background:#18200c;border:1px solid #4a6a22}#pipiCon .v5ru .ch.bad{color:#ff9a85;background:#230f0a;border:1px solid #86331f}#pipiCon .v5ru i{font-style:normal;color:#3ff0dc;font-size:18px}
#pipiCon .v5h{font-size:16px;font-weight:800;color:#f2b04a;margin:18px 0 8px}#pipiCon .v5h:first-child,#pipiCon .sg-off+.v5h{margin-top:4px}#pipiCon #v5Help{margin:0 0 12px}#pipiCon #v5Help .pb{width:100%;min-height:46px;justify-content:center;gap:8px}
#pipiCon [data-pane=earn][data-sub=cost] #v5hRank{order:-4}#pipiCon [data-pane=earn][data-sub=cost] #v3Rank{order:-3}#pipiCon [data-pane=earn][data-sub=cost] #v5hCost{order:-2}#pipiCon [data-pane=earn][data-sub=abil] #v5hDead{order:5}#pipiCon [data-pane=earn][data-sub=abil] #v3Death{order:6}
@media (min-width:761px){#pipiCon .sg-bar button{flex:0 0 auto!important;padding:0 16px!important}}`; document.documentElement.appendChild(css);
        { const c6 = document.createElement('style'); c6.id = 'pipiV6Css'; c6.textContent = `
#pipiCon,#pcSheet,#pcBag,#pcRui,#v6All{--ir:linear-gradient(180deg,#2d1a1d,#1a0e11);--ln:#3a2028;--s1:#140b0e;--s2:#241318;--mu:#b39d7e;--tx:#f0e4cf;--ac:#f2b04a;--cy:#3ff0dc;--rim:#7d4a43;--h:"PipiH","PingFang TC","Microsoft JhengHei",sans-serif;--n:"PipiN",-apple-system,"PingFang TC",sans-serif}
#pipiCon{background:#090507 url(${IMG}tex.webp) 0 0/300px!important}
#pcSheet,#pcBag,#pcRui,#pcBag>div,#pcRui>div{background:#090507 url(${IMG}tex.webp) 0 0/300px!important}
/* 頁首 */
#pipiCon .pc-bar{background:#090507!important;border-bottom:0!important}
#pipiCon .v3-hero{background:linear-gradient(90deg,rgba(11,9,8,.72),rgba(11,9,8,.1) 45%,rgba(11,9,8,.55)),linear-gradient(180deg,rgba(11,9,8,0) 55%,#090507),url(${IMG}banner.webp) 100% 22%/cover no-repeat!important;padding-top:20px!important;padding-bottom:8px!important;min-height:96px!important}
#pipiCon .hd-t b{font-family:var(--h)!important;font-size:29px!important;font-weight:400!important;letter-spacing:1px!important;color:#ffe9c4;text-shadow:0 1px 0 #5a3412,0 0 14px rgba(255,150,60,.55)!important;line-height:1.1}
#pipiCon .hd-t span{font-size:13px;text-shadow:0 0 4px #000,0 0 2px #000!important;color:#a8ec70}
#pipiCon .hd-b{gap:6px}
#pipiCon .hd-b .pb{flex-direction:column!important;gap:1px!important;min-width:58px;min-height:58px!important;padding:4px 5px!important;font-size:12px!important;clip-path:none!important;border:1px solid var(--rim)!important;background:rgba(18,12,8,.82)!important;color:#ffe9c4!important;position:relative;overflow:visible}
#pipiCon .hd-b .pb img{width:32px;height:32px;display:block}
#pipiCon #v5Bell i{position:absolute;top:-6px;right:-5px;margin:0;background:#ff3d8b;color:#fff}
#pipiCon[data-pg=chars-card] .v3-hero{min-height:164px!important;background-position:0 0,0 0,78% 30%!important}
#pipiCon #pcPty>.pc-row h3{display:none}
/* 子選單：鐵牌 */
#pipiCon .sg-bar{display:grid!important;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:0;padding:0 max(6px,env(safe-area-inset-right,0px)) 0 max(6px,env(safe-area-inset-left,0px))!important;background:var(--ir);border-top:1px solid #5a2c33;border-bottom:1px solid #000;box-shadow:0 1px 0 #5a2c33,0 6px 14px rgba(0,0,0,.55);overflow:visible!important}
#pipiCon .sg-bar button{position:relative;min-height:46px;padding:0 1px!important;font-family:var(--h)!important;font-weight:400;font-size:16.5px;color:#bfa685;border:0;white-space:nowrap}
#pipiCon .sg-bar button.on{color:#eafffb;border:0;text-shadow:0 0 10px rgba(63,240,220,.8)!important;background:radial-gradient(60% 90% at 50% 100%,rgba(63,240,220,.24),transparent)}
#pipiCon .sg-bar button.on:after{content:"";position:absolute;left:50%;bottom:-5px;width:9px;height:9px;margin-left:-5px;transform:rotate(45deg);background:#3ff0dc;border:1px solid #c98a3b;box-shadow:0 0 10px #3ff0dc;z-index:2}
/* 每頁的標題 */
#v6Hd{display:flex;align-items:center;gap:12px;margin:2px 0 16px}#v6Hd img{width:52px;height:52px;flex:none}#v6Hd>div{min-width:0}
#pipiCon #v6Hd b{display:block;font-family:var(--h)!important;font-size:25px;font-weight:400;line-height:1.15;color:#f6c878;text-shadow:0 1px 0 #3a1f08!important}#v6Hd small{display:block;font-size:13px;color:var(--mu);line-height:1.45}
/* 段落標題 */
#pipiCon .v5h,#pipiCon .v3-h,#pipiCon .pc-sec h3,#pipiCon .pc-h,#v6All h3,#pcSheet h3,#pipiCon #pcOps:before{font-family:var(--h)!important;font-weight:400!important;font-size:19px!important;color:#e0a552!important;letter-spacing:.5px!important}
#pipiCon .v5h,#pipiCon .v3-h,#v6All h3{display:flex;align-items:center;gap:10px;margin:20px 0 10px}
#pipiCon .v5h:after,#pipiCon .v3-h:after,#v6All h3:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,#7d4a43,transparent)}
/* 鐵框 */
#pipiCon #v3Ov,#pipiCon .v5rl,#pipiCon .v5sp,#pipiCon .v6m,#v6All .v5rl,#pipiCon .kp.two,#pipiCon #pcCraft .pc-card,#pcSheet [data-now],#v3Guide .gc,#pipiCon .v5pr,#pipiCon .v5pw{background:linear-gradient(180deg,rgba(38,26,18,.94),rgba(20,14,10,.94))!important;border:1px solid transparent!important;border-radius:0!important;border-image:url(${IMG}frame.webp) 130/34px/3px round!important;padding:12px!important}
#pipiCon #v3Ov,#pipiCon .v5rl,#v6All .v5rl{padding:8px 9px!important}
#pipiCon .kp.two,#pipiCon .v5pr,#pcSheet [data-now]{border-image-width:22px!important;padding:14px 18px!important}#pipiCon .v5sp{padding:16px 18px!important}
#pipiCon .kp.two{gap:10px 0}#pipiCon .kp.two>div:nth-child(odd){padding-left:0;border:0}#pipiCon .kp.two>div:nth-child(even){padding-left:14px;border-left:1px solid #5a2c33}
/* 數字牌 */
#pipiCon #pcDash .kp>div,#pipiCon .v5x .kp>div{clip-path:none!important;background:linear-gradient(180deg,#2a1d13,#150e09)!important;border:1px solid #5a2c33!important;box-shadow:inset 0 1px 0 rgba(255,214,150,.12),inset 0 0 14px rgba(0,0,0,.6)!important;padding:7px 9px!important}
#pipiCon .v5x .kp{gap:6px!important}
#pipiCon .kp b,#pipiCon .v5g b,#pipiCon .lr-h .r b,#pipiCon .v5sp .t b,#pipiCon .v5sp .c b,#pipiCon .ab6 b{font-family:var(--n)!important;font-weight:700}
#pipiCon #pcDash .kp b{font-size:16.5px}
/* 按鈕：鐵板；主要動作是發光的魔晶 */
#pipiCon .pb,#pcSheet .pb,#pcBag .pb,#v6All .pb,#pcRui .ru-b,#pcRui .ru-tb,#v3Guide .gb button{border-radius:3px!important;background:var(--ir)!important;border:1px solid var(--rim)!important;color:#f3e2c4!important;box-shadow:inset 0 1px 0 rgba(255,214,150,.16),0 2px 0 #000!important}
#pipiCon .pb:active,#pcSheet .pb:active,#v6All .pb:active,#pcBag .pb:active{transform:translateY(1px);filter:brightness(1.25)}
#pipiCon .pb.pri:not(.sm),#pcSheet .pb.pri:not(.sm),#pcBag .pb.pri:not(.sm),#pcRui .ru-b.pri,#v3Guide .gb button.pri{background:linear-gradient(180deg,#7ffaec,#1fc4b3)!important;border-color:#c9fff7!important;color:#03211d!important;box-shadow:0 0 14px rgba(63,240,220,.35),0 2px 0 #063b35!important;font-weight:700!important}
#pipiCon .pb.sm.pri,#pcSheet .v3-seg .pb.pri,#pcBag .pb.sm.pri,#pcSheet .v3-mrow .bt .pb.pri,#pipiCon .lr-d .st4 .pb.on,#pcRui .ru-b.on{background:linear-gradient(180deg,#0f4a44,#0a2b28)!important;border-color:#3ff0dc!important;color:#eafffb!important;box-shadow:0 0 10px rgba(63,240,220,.25)!important}
#pipiCon .pb.dan,#pcSheet .pb.dan,#pcBag .pb.dan,#pipiCon .v5ab .pb.dan{background:linear-gradient(180deg,#4a1a12,#260c08)!important;border-color:#b3452f!important;color:#ffb3a0!important}
#pipiCon .pb.more{background:none!important;box-shadow:none!important}
#pipiCon .v3-seg .pb,#pcSheet .v3-seg .pb{border-radius:3px!important}
#pipiCon .v5ab .pb,#pipiCon .v5x .v4q button,#pipiCon .v5sp .pb,#pipiCon .v5t .pb{clip-path:none!important}
#pipiCon .v5ab .pb{flex-direction:column;min-height:70px;font-size:13.5px;gap:2px}#pipiCon .v5ab .pb img{width:36px;height:36px;border-radius:0}
#pipiCon .v5x .v4q button{min-height:70px}#pipiCon .v5x .v4q button img{width:36px;height:36px;border-radius:0}
#pipiCon .v3-seg:not(:has(>:nth-child(9))),#pcSheet .v3-seg:not(:has(>:nth-child(9))){flex-wrap:wrap!important;overflow:visible}#pipiCon .v3-seg .pb.sm,#pcSheet .v3-seg .pb.sm{padding:0 11px!important}
#pcSheet .v3-ml .v3-seg .pb{flex:1 1 0!important}
#pcSheet .x6{width:30px;height:30px;display:block}#pcSheet .sh-tabs button{min-height:62px!important}#pcSheet .sh-tabs button:not(.on) .x6{opacity:.6;filter:saturate(.55)}#pcSheet .v3-ops .x6{width:38px;height:38px}
/* 輸入框：凹下去的石槽 */
#pipiCon input:not([type=checkbox]),#pipiCon select,#pipiCon textarea,#pcSheet input:not([type=checkbox]),#pcSheet select,#pcBag select,#pcBag input:not([type=checkbox]),#pcRui .ru-in,#pcRui select,#v6All input{border-radius:3px!important;background-color:#0c0608!important;border:1px solid #5a2c33!important;color:#fff3dc!important;box-shadow:inset 0 2px 6px #000!important}
#pipiCon input::placeholder,#pcSheet input::placeholder,#v6All input::placeholder{color:#8f7a5e}
#pipiCon input:focus,#pipiCon select:focus,#pcSheet input:focus,#v6All input:focus{outline:0;border-color:#3ff0dc!important}
#pipiCon input[type=checkbox],#pcBag input[type=checkbox]{accent-color:#3ff0dc}
/* 角色列 */
#pipiCon .v5c{border-bottom-color:#3a2028}#pipiCon .v5c.open{background:rgba(63,240,220,.05)}
#pipiCon .v5r{padding:0 6px;min-height:80px;gap:11px}
#pipiCon .v5r .pt{width:58px;height:58px;border:2px solid #8f5a4a;border-radius:4px;box-shadow:0 0 0 1px #000,0 0 10px rgba(63,240,220,.22)}
#pipiCon .v5n b{font-weight:800;font-size:17.5px;color:#ffedcd}
#pipiCon .v5b i{height:7px;border-radius:0;background:#2b0e0a;box-shadow:inset 0 0 0 1px #000}#pipiCon .v5b i b{height:7px;background:linear-gradient(180deg,#ff7a5c,#c22a1c)}#pipiCon .v5b i.mp{background:#0a1a2c}#pipiCon .v5b i.mp b{background:linear-gradient(180deg,#63b4ff,#1f62c9)}
#pipiCon .v5n{flex-wrap:wrap;overflow:visible;gap:0 7px}#pipiCon .v5n small{overflow:visible;font-size:12.5px}#pipiCon .v5s{white-space:normal;overflow:visible;font-size:12.5px;display:flex;flex-wrap:wrap;gap:0 10px}#pipiCon .v5r{padding-top:8px!important;padding-bottom:8px!important}
#pipiCon .v5x{padding:0 6px 12px}#pipiCon .v5x .v4q{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:6px!important}#pipiCon .v5x .v4q button{padding:4px 0!important;font-size:13px!important}
#pipiCon .v5x .c-map img{width:84px;height:54px;border-color:#7d4a43;border-radius:3px}
#pipiCon .c-tip{border:0;border-top:1px solid #3a2028;border-radius:0}
#pipiCon .v5ru{padding:0 6px;min-height:66px;border-bottom-color:#3a2028}#pipiCon .v5ru img,#v6All .v5ru img{width:44px;height:44px;border-radius:0}
#pipiCon .v5ru .m b,#v6All .v5ru .m b{font-weight:700;font-size:16px;color:#ffedcd}
#pipiCon .v5ru .m small{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#pipiCon .ch,#pipiCon .v5ru .ch{border-radius:2px}
#pipiCon .v3-ico{border-radius:3px;background:#1a0e11;border:1px solid #5a2c33}
#pipiCon .lr-h .mp{border-radius:3px;border:1px solid #5a2c33}
#pipiCon .sug,#pipiCon .pc-lk{border-radius:3px}
/* 地圖頁 */
#pipiCon .v6m{position:relative;margin:0 0 14px;padding:0 12px 12px!important}
#pipiCon .v6m .bg{position:absolute;left:3px;right:3px;top:3px;width:calc(100% - 6px);height:104px;object-fit:cover;object-position:50% 45%;-webkit-mask-image:linear-gradient(180deg,#000 45%,transparent);mask-image:linear-gradient(180deg,#000 45%,transparent);opacity:.85;z-index:0}
#pipiCon .v6m>*:not(.bg){position:relative;z-index:1}
#pipiCon .v6m .in{display:flex;align-items:flex-end;gap:10px;padding-top:42px}
#pipiCon .v6m .pt{width:56px;height:56px;border:2px solid #8f5a4a;border-radius:4px;flex:none;box-shadow:0 0 0 1px #000}
#pipiCon .v6m .m{flex:1;min-width:0}#pipiCon .v6m .m b{display:block;font-weight:800;font-size:18px;line-height:1.2;color:#ffedcd;text-shadow:0 0 6px #000,0 0 3px #000!important}#pipiCon .v6m .m span{display:block;font-size:14.5px;color:#fff;line-height:1.35;text-shadow:0 0 5px #000,0 0 3px #000!important}
#pipiCon .v6m .ch{flex:none;font-size:12.5px;padding:4px 8px;border:1px solid #7d4a43;background:#0f080a;color:var(--mu)}#pipiCon .v6m .ch.ok{border-color:#5d8a30;color:#a8ec70}#pipiCon .v6m .ch.bad{border-color:#b3452f;color:#ff9a85}
#pipiCon .v6m p{margin:9px 0 0;font-size:13px;line-height:1.5;color:#cdbda4}#pipiCon .v6m p.rec{color:#f2b04a;cursor:pointer;min-height:32px;display:flex;align-items:center}
#pipiCon .v6z{display:flex;align-items:center;gap:12px;width:100%;min-height:72px;padding:6px 12px 6px 6px;margin:0 0 8px;background:var(--ir);border:1px solid var(--rim);text-align:left;color:var(--tx);cursor:pointer}#pipiCon .v6z img{width:92px;height:58px;object-fit:cover;flex:none;border:1px solid #000}#pipiCon .v6z span{flex:1;min-width:0}#pipiCon .v6z b{display:block;font-weight:700;font-size:16.5px;color:#ffedcd}#pipiCon .v6z small{display:block;font-size:12.5px;color:var(--mu);line-height:1.4}#pipiCon .v6z i{font-style:normal;color:#3ff0dc;font-size:22px}
/* 全部功能 */
#v6All{position:fixed;inset:0;z-index:60;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#090507 url(${IMG}tex.webp) 0 0/300px}
#v6All .tp{position:sticky;top:0;z-index:2;background:#0f080a;border-bottom:1px solid #5a2c33;padding:calc(10px + env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) 10px max(16px,env(safe-area-inset-left,0px))}html.ios-app #v6All .tp{padding-top:calc(env(safe-area-inset-top,0px) + 36px)}
#v6All .tp .r{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px}#pipiCon #v6All .tp b{font-family:var(--h)!important;font-weight:400;font-size:25px;color:#f6c878}#v6All .tp input{width:100%}
#v6All .bd{max-width:760px;margin:0 auto;padding:0 max(16px,env(safe-area-inset-right,0px)) calc(28px + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}
/* 底部選單 */
#pipiCon .pc-bnav{background:linear-gradient(180deg,#2c1f15,#0f080a)!important;border-top:1px solid #8f5a4a!important;box-shadow:0 -1px 0 #000,0 -8px 20px rgba(0,0,0,.6)!important}
#pipiCon .pc-bnav .pc-tab{min-height:64px!important;font-weight:700!important;font-size:13px!important;color:#c9b08d!important;gap:0!important;padding:5px 0 3px!important;position:relative;border:0!important}
#pipiCon .pc-tab .v5i{border-radius:0;opacity:.62;filter:saturate(.55);width:35px;height:35px}#pipiCon .pc-tab.on .v5i{opacity:1;filter:drop-shadow(0 0 7px rgba(63,240,220,.65))}
#pipiCon .pc-bnav .pc-tab.on{color:#eafffb!important;background:radial-gradient(65% 70% at 50% 0,rgba(63,240,220,.24),transparent)!important}
#pipiCon .pc-bnav .pc-tab.on:before{content:"";position:absolute;top:-6px;left:50%;width:9px;height:9px;margin-left:-5px;transform:rotate(45deg);background:#3ff0dc;border:1px solid #c98a3b;box-shadow:0 0 10px #3ff0dc}
#pipiCon.pc-has-bnav{padding-bottom:calc(78px + env(safe-area-inset-bottom,0px))!important}#pipiCon .pc-top-btn{bottom:calc(80px + env(safe-area-inset-bottom,0px))!important;border-radius:3px!important;background:#241318!important;border-color:#7d4a43!important}
#pipiCon .pc-tabs:not(.pc-bnav) .pc-tab{font-family:var(--h)!important;font-weight:400!important;font-size:18px;color:#bfa685!important}#pipiCon .pc-tabs:not(.pc-bnav) .pc-tab.on{background:rgba(63,240,220,.12)!important;color:#eafffb!important}
#pcSheet .v6r{display:block!important;padding:10px 0!important}#pcSheet .v6r .hd{display:flex;align-items:center;gap:10px;cursor:pointer}#pcSheet .v6r img{width:68px!important;height:48px!important;object-fit:cover;flex:none}#pcSheet .v6r .mm{flex:1;min-width:0}#pcSheet .v6r .nm{font-size:16px!important;font-weight:700;color:#ffedcd;line-height:1.35}#pcSheet .v6r small{display:block;font-size:12.5px;line-height:1.45;color:#b39d7e}#pcSheet .v6r small span{display:inline-block;margin-right:10px}#pcSheet .v6r .nm .v3-tag{display:inline-block;margin:0 0 0 6px}#pcSheet .v6r .hd .pb{flex:none;min-width:70px;padding:0 10px!important}#pcSheet .v6r .bt{display:grid!important;grid-template-columns:1fr!important;gap:8px;margin:10px 0 4px}#pcSheet .v6r.on{background:rgba(63,240,220,.05)}#pcSheet .v3-ml .v3-h{display:flex;align-items:center;gap:10px;font-family:var(--h)!important;font-weight:400;font-size:19px;color:#e0a552;margin:18px 0 6px}#pcSheet .v3-ml .v3-h:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,#7d4a43,transparent)}#pcSheet .v3-ml .hint{font-size:12.5px;line-height:1.6;color:#b39d7e;margin:10px 0}#pcSheet .pb.wide{display:flex;width:100%}
#pcSheet [data-quick]{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}
/* 角色詳細頁 */
#pcSheet .sh-hd{background:#0f080a!important;border-bottom:1px solid #5a2c33!important}#pcSheet .sh-hd img{border:2px solid #8f5a4a;border-radius:4px;width:48px;height:48px}#pcSheet .sh-hd [data-nm]{font-size:18px!important;color:#ffedcd!important}
#pcSheet .sh-tabs{background:var(--ir)!important}#pcSheet .sh-tabs button.on{color:#eafffb!important}
#pcSheet .v3-mrow img{border:1px solid #7d4a43!important;border-radius:3px!important}
#pcSheet .pc-g{border-radius:2px!important}
#pcRui .ru-head,#pcBag>div>div:first-child{background:#0f080a!important}
@media (max-width:374px){#pipiCon .sg-bar button{font-size:15px}#pipiCon .hd-b .pb{min-width:50px}#pipiCon .hd-t b{font-size:25px!important}}
@media (min-width:761px){#pipiCon .sg-bar{display:flex!important;justify-content:center}#pipiCon .sg-bar button{padding:0 20px!important}#pipiCon .v3-hero{min-height:150px!important;background-position:0 0,0 0,50% 30%!important}#pipiCon .pc-tabs:not(.pc-bnav){justify-content:center;background:#0f080a}#pipiCon .v3-hero{padding-left:max(24px,calc((100% - 1180px)/2))!important;padding-right:max(24px,calc((100% - 1180px)/2))!important}#v6Hd{max-width:820px;margin-left:auto;margin-right:auto}}
#v3Db>div>b{font-family:var(--h,"PipiH"),"PipiH","PingFang TC",sans-serif}
/* ── 6.1 暗黑哥德 ── */
#pipiCon,#pcSheet,#pcBag,#pcRui,#v6All{--ir:linear-gradient(180deg,#2d1a1d,#140b0e);--ln:#3a2028;--s1:#140b0e;--s2:#241318;--rim:#7d4a43;--mu:#b5a094}
#pipiCon .v3-hero{background:linear-gradient(90deg,rgba(8,4,6,.66),rgba(8,4,6,.05) 48%,rgba(8,4,6,.3)),linear-gradient(180deg,rgba(8,4,6,0) 60%,#090507),url(${IMG}banner2.webp) 100% 30%/cover no-repeat!important}
#pipiCon[data-pg=chars-card] .v3-hero{min-height:214px!important;background-position:0 0,0 0,88% 50%!important}
#pipiCon .hd-t b{color:#f6e6d8;text-shadow:0 1px 0 #3a0a10,0 0 16px rgba(214,30,56,.75)!important}
#pipiCon #v6Hd{position:relative;margin-bottom:34px}#pipiCon #v6Hd:after{content:"";position:absolute;left:0;right:0;bottom:-30px;height:28px;background:url(${IMG}div.webp) center/contain no-repeat}
#pipiCon #v6Hd b{color:#f0dccb;text-shadow:0 0 12px rgba(190,24,48,.6)!important}
#pipiCon .v5h,#pipiCon .v3-h,#pipiCon .pc-sec h3,#pipiCon .pc-h,#v6All h3,#pcSheet h3,#pipiCon #pcOps:before,#pcSheet .v3-ml .v3-h{color:#e3c4ae!important}
#pipiCon .v5h:before,#pipiCon .v3-h:before,#v6All h3:before,#pcSheet .v3-ml .v3-h:before{content:"";flex:none;width:9px;height:9px;transform:rotate(45deg);background:radial-gradient(circle at 35% 35%,#ff7a86,#a30f28 60%,#4a0612);box-shadow:0 0 8px rgba(220,30,60,.7)}
#pipiCon .v5h:after,#pipiCon .v3-h:after,#v6All h3:after,#pcSheet .v3-ml .v3-h:after{background:linear-gradient(90deg,#8e1b2c,transparent)}
#pipiCon #v3Ov,#pipiCon .v5rl,#pipiCon .v5sp,#pipiCon .v6m,#v6All .v5rl,#pipiCon .kp.two,#pipiCon #pcCraft .pc-card,#pcSheet [data-now],#v3Guide .gc,#pipiCon .v5pr,#pipiCon .v5pw{background:linear-gradient(180deg,rgba(32,17,21,.95),rgba(14,8,10,.95))!important;border-image:url(${IMG}frame2.webp) 120/29px/4px round!important}
#pipiCon #pcDash .kp>div,#pipiCon .v5x .kp>div{background:linear-gradient(180deg,#26151a,#100a0c)!important;border-color:#5a2c33!important}
#pipiCon .sg-bar{border-top-color:#6b3037;border-bottom-color:#000;box-shadow:0 1px 0 #6b3037,0 6px 14px rgba(0,0,0,.6)}
#pipiCon .sg-bar button.on:after,#pipiCon .pc-bnav .pc-tab.on:before{background:radial-gradient(circle at 35% 35%,#ff7a86,#c0142f 60%,#5a0716);border-color:#d8b08c;box-shadow:0 0 12px rgba(230,30,64,.95)}
#pipiCon .sg-bar button.on{background:radial-gradient(60% 90% at 50% 100%,rgba(190,20,48,.42),transparent);color:#fff0ea;text-shadow:0 0 10px rgba(255,70,96,.8)!important}
#pipiCon .pc-bnav{background:linear-gradient(180deg,#26151a,#0d0709)!important;border-top-color:#7d4a43!important}#pipiCon .pc-bnav .pc-tab.on{background:radial-gradient(65% 70% at 50% 0,rgba(190,20,48,.42),transparent)!important}#pipiCon .pc-tab.on .v5i{filter:drop-shadow(0 0 7px rgba(255,60,90,.7))}
/* 尖拱窗頭像 */
.v7a{position:relative;flex:none;display:block;background:linear-gradient(180deg,#e2bd92,#7a3b34 55%,#3f1b1f);clip-path:polygon(0 100%,0 40%,4% 29%,13% 17%,29% 7%,50% 0,71% 7%,87% 17%,96% 29%,100% 40%,100% 100%)}
.v7a img{position:absolute;left:2px;top:2.5px;width:calc(100% - 4px)!important;height:calc(100% - 4.5px)!important;object-fit:cover;object-position:50% 12%;border:0!important;border-radius:0!important;box-shadow:none!important;clip-path:polygon(0 100%,0 40%,4% 29%,13% 17%,29% 7%,50% 0,71% 7%,87% 17%,96% 29%,100% 40%,100% 100%)}
#pipiCon .v5r .v7a{width:62px;height:82px}#pipiCon .v6m .v7a{width:66px;height:88px}#pcSheet .sh-hd .v7a{width:52px;height:68px}
#pipiCon .v5r{min-height:98px}#pipiCon .v6m .in{padding-top:18px}#pipiCon .v6m .bg{height:112px}
/* 展開後的大圖 */
#pipiCon .v7p{position:relative;height:236px;margin:0 0 10px;overflow:hidden;background:linear-gradient(90deg,rgba(9,5,7,.45),rgba(9,5,7,.8)),url(${IMG}banner2.webp) 57% 40%/auto 190% #090507;border:1px solid #5a2c33}
#pipiCon .v7p img{position:absolute;right:0;top:0;width:64%;height:100%;object-fit:cover;object-position:50% 10%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 34%);mask-image:linear-gradient(90deg,transparent,#000 34%)}
#pipiCon .v7p:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,5,7,0) 66%,rgba(9,5,7,.75)),radial-gradient(120% 100% at 100% 0,transparent 55%,rgba(9,5,7,.5));pointer-events:none}
#pipiCon .v7p>div{position:absolute;left:14px;top:14px;bottom:12px;width:54%;z-index:1;display:flex;flex-direction:column;justify-content:space-between}
#pipiCon .v7p b{display:block;font-family:var(--h)!important;font-weight:400;font-size:31px;line-height:1.1;color:#f7e6da;text-shadow:0 0 12px rgba(200,24,50,.8),0 0 4px #000!important}#pipiCon .v7p small{display:block;font-size:13px;line-height:1.5;color:#d9c3b6;text-shadow:0 0 5px #000!important}
#pipiCon .v7p .st{font-size:13px;color:#d9c3b6;line-height:1.55;text-shadow:0 0 5px #000,0 0 3px #000!important}
#pcSheet .sh-hd{background:linear-gradient(180deg,#26151a,#0d0709)!important}
#v3Guide .gc img{border-radius:0!important}
/* 6.2 五大頁 */
#pipiCon .pc-bnav{grid-template-columns:repeat(5,1fr)!important}
#pipiCon .v9 .gold{color:#f2b04a!important}#pipiCon .v9 .fl{display:flex;gap:8px;margin:0 0 8px}#pipiCon .v9 .fl>*{flex:1 1 0;min-width:0}#pipiCon .v9 .fl>input{flex:1.5 1 0}#pipiCon .v9 .fl>.pb{flex:0 0 auto}
#pipiCon [data-pane=chars]>*{order:0!important}
#pipiCon #v8Cmd{margin:0 0 12px}#pipiCon #v8Cmd .fl{margin:0}#pipiCon #v8Cmd input{min-height:46px;font-size:16px}
#pipiCon .v9c{display:flex;align-items:center;gap:10px;margin:8px 0 0;padding:10px 12px;border:1px solid #3ff0dc;background:#0a2b28;font-size:14.5px;line-height:1.5}#pipiCon .v9c span{flex:1;min-width:0}#pipiCon .v9c .pb{flex:none;min-height:40px}#pipiCon .v9c.e{border-color:#b3452f;background:#260c08;color:#ffb3a0}#pipiCon #v8Cmd .v3-seg{margin:8px 0 0}
#pipiCon .v9f{display:block;width:100%;min-height:42px;margin:6px 0 0;background:none;border:0;border-bottom:1px solid #3a2028;color:#f2b04a;font:inherit;font-size:14px;text-align:left;cursor:pointer}
#pipiCon .v9t>div{display:flex;align-items:center;gap:8px;margin:0 0 8px;padding:9px 10px 9px 12px;border:1px solid #5a2c33;border-left:4px solid #3ff0dc;background:linear-gradient(180deg,rgba(38,26,18,.94),rgba(20,14,10,.94))}#pipiCon .v9t>div.bad{border-left-color:#ff5f48}
#pipiCon .v9t .m{flex:1;min-width:0}#pipiCon .v9t b{display:block;font-size:15.5px;line-height:1.4;color:#ffedcd}#pipiCon .v9t small{display:block;font-size:12.5px;line-height:1.45;color:var(--mu)}#pipiCon .v9t .pb{flex:none;min-height:42px!important;white-space:nowrap}#pipiCon .v9t .pb.x{width:36px;padding:0!important;background:none!important;border-color:transparent!important;box-shadow:none!important;color:#8f7a5e!important}
#pipiCon .v5ru .ch.wn{color:#f2b04a;background:#241a08;border:1px solid #7a5a1c}
#pipiCon .v9y{padding:4px 8px 12px;border-bottom:1px solid #3a2028}#pipiCon .v9y p{margin:0 0 6px;padding-left:10px;border-left:3px solid #9be65c;font-size:13.5px;line-height:1.5;color:#ddd0b8}#pipiCon .v9y p b{color:#ffedcd;margin-right:8px}#pipiCon .v9y p.wait{border-left-color:#f2b04a}#pipiCon .v9y p.bad,#pipiCon .v9y p.no{border-left-color:#ff5f48}
#pipiCon .v9b{display:flex;align-items:center;gap:10px;min-height:36px;cursor:pointer}#pipiCon .v9b b{flex:0 0 56px;font-size:14.5px;color:#ffedcd}#pipiCon .v9b span{flex:1;height:10px;background:#0c0608;box-shadow:inset 0 0 0 1px #3a2028}#pipiCon .v9b span i{display:block;height:10px;background:linear-gradient(90deg,#7d4a43,#f2b04a)}#pipiCon .v9b em{flex:0 0 auto;min-width:104px;text-align:right;font-style:normal;font-family:var(--n);font-size:14px;color:#f0e4cf}
#pipiCon .v9g{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #3a2028}#pipiCon .v9g .m{flex:1;min-width:0}#pipiCon .v9g b{font-size:15px;color:#ffedcd}#pipiCon .v9g small{display:block;font-size:12.5px;line-height:1.5;color:var(--mu)}#pipiCon .v9g .m small:nth-child(2){color:#a8ec70}#pipiCon .v9g .r{flex:none;text-align:right}#pipiCon .v9g .r b{display:block;font-family:var(--n);color:#f2b04a}#pipiCon .v9g .r .pb{margin-top:4px;min-height:36px}
#pipiCon .v9w{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:0 0 6px}#pipiCon .v9w>div{padding:7px 9px;border:1px solid #5a2c33;background:linear-gradient(180deg,#2a1d13,#150e09)}#pipiCon .v9w small{display:block;font-size:12px;color:var(--mu)}#pipiCon .v9w b{display:block;font-size:14px;line-height:1.4;color:#ffedcd}#pipiCon .v9w .no{border-style:dashed;background:none}#pipiCon .v9w .no b{color:#8f7a5e;font-weight:400}@media (min-width:700px){#pipiCon .v9w{grid-template-columns:repeat(4,minmax(0,1fr))}}
#pipiCon .v9b5{margin:0 0 12px;border:1px solid #5a2c33;background:rgba(20,14,10,.94)}#pipiCon .v9b5 button{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;padding:0 12px;border:0;border-bottom:1px solid #3a2028;background:none;color:#f0e4cf;font:inherit;text-align:left;cursor:pointer}#pipiCon .v9b5 button:last-child{border:0}#pipiCon .v9b5 b{flex:0 0 56px}#pipiCon .v9b5 span{flex:1;font-size:13.5px;color:var(--mu)}#pipiCon .v9b5 em{font-style:normal;font-family:var(--n);font-size:13.5px;color:#9be65c}
#pipiCon .v9n{margin:0 0 12px;padding:12px;border:1px solid #c98a3b;background:linear-gradient(180deg,#33230f,#1a1208)}#pipiCon .v9n b{font-size:16px;color:#ffd591}#pipiCon .v9n p{margin:4px 0 10px;font-size:13.5px;line-height:1.55;color:#ddd0b8}
#pipiCon .v9m{border-bottom:1px solid #3a2028}#pipiCon .v9m.op{background:rgba(63,240,220,.05)}#pipiCon .v9m .h{display:flex;align-items:center;gap:11px;padding:9px 0;cursor:pointer}#pipiCon .v9m .h img{width:78px;height:54px;object-fit:cover;flex:none;border:1px solid #7d4a43}#pipiCon .v9m .m{flex:1;min-width:0}#pipiCon .v9m b{font-size:16px;color:#ffedcd}#pipiCon .v9m .m i{font-style:normal;font-size:12px;margin-left:7px;color:#9be65c}#pipiCon .v9m .m i.c2{color:#f2b04a}#pipiCon .v9m small{display:block;font-size:12.5px;line-height:1.5;color:var(--mu)}#pipiCon .v9m small.g{color:#a8ec70}#pipiCon .v9 .no{color:#ff9a85}#pipiCon .v9m em{flex:none;font-style:normal;font-size:20px;color:#3ff0dc;width:22px;text-align:center}#pipiCon .v9m .d{padding:0 0 12px}#pipiCon .v9m .d p{margin:0 0 8px;font-size:13.5px;line-height:1.5}
#pipiCon .v9 .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0 0}#pipiCon .v9 .two .pb{min-height:44px;white-space:normal;line-height:1.3}
#pipiCon .v9o{display:flex;align-items:center;gap:11px;padding:8px 0;border-bottom:1px solid #3a2028}#pipiCon .v9o img{width:40px;height:40px;flex:none}#pipiCon .v9o>div{flex:1;min-width:0}#pipiCon .v9o b{display:block;font-size:15px;color:#ffedcd}#pipiCon .v9o small{display:block;font-size:12.5px;line-height:1.5;color:var(--mu)}#pipiCon .v9o span{display:block;height:6px;margin-top:5px;background:#0c0608;box-shadow:inset 0 0 0 1px #3a2028}#pipiCon .v9o span i{display:block;height:6px;background:linear-gradient(90deg,#1fc4b3,#7ffaec)}
#pipiCon .v9d{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;align-items:end;margin:0 0 10px}#pipiCon .v9d div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-height:104px}#pipiCon .v9d em{font-style:normal;font-family:var(--n);font-size:11.5px;color:#f0e4cf;white-space:nowrap}#pipiCon .v9d i{display:block;width:70%;margin:3px 0;background:linear-gradient(180deg,#f2b04a,#7d4a43)}#pipiCon .v9d small{font-size:12px;color:var(--mu)}
#pipiCon .v9k{display:flex;align-items:center;gap:9px;min-height:42px;border-bottom:1px solid #3a2028;font-size:14px}#pipiCon .v9k b{flex:1;min-width:0;font-weight:600;color:#f0e4cf}#pipiCon .v9k span{color:var(--mu);font-size:13px}#pipiCon .v9k em{font-style:normal;font-family:var(--n);color:#f2b04a}#pipiCon .v9k[data-it]{cursor:pointer}#pipiCon .v9k.t{display:block;padding:8px 0}#pipiCon .v9k.t b,#pipiCon .v9k.t span{display:block;line-height:1.5}
#pipiCon .v9q{margin:0 0 6px;padding-left:10px;border-left:3px solid #f2b04a;font-size:13.5px;line-height:1.5;color:#ddd0b8}#pipiCon .v9q.bad{border-left-color:#ff5f48}#pipiCon .v9q.ok{border-left-color:#9be65c}
#pipiCon #v8Who .v4q{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:8px;margin:10px 0}#pipiCon #v8Who .v4q .pb{flex-direction:column;min-height:70px;font-size:13.5px;gap:2px}#pipiCon #v8Who .v4q img{width:36px;height:36px}#pipiCon #v8Who .kp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}#pipiCon #v8Who .kp>div{padding:7px 9px!important;border:1px solid #5a2c33;background:linear-gradient(180deg,#2a1d13,#150e09)}
#pipiCon .v9u{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #3a2028}#pipiCon .v9u .m{flex:1;min-width:0}#pipiCon .v9u b{display:block;font-size:15px;color:#ffedcd}#pipiCon .v9u small{display:block;font-size:12.5px;line-height:1.5;color:var(--mu)}#pipiCon .v9u .pb{flex:none;min-height:40px}#pipiCon .v9u .ch{font-size:12px;color:#9be65c}
#pipiCon .g2{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px;margin:0 0 12px}#pipiCon .g2 .pb{min-height:44px;padding:0 1px!important;font-size:13.5px;white-space:nowrap}
#pipiCon .sg-bar:has(>:only-child){display:none!important}
#pipiCon .v9 .v3-seg.w6{display:grid!important;grid-template-columns:repeat(var(--c),minmax(0,1fr));gap:5px}#pipiCon .v9 .v3-seg.w6 .pb{padding:0!important;min-height:44px;font-size:13.5px;white-space:nowrap}
#pipiCon .v9 .two .pb:last-child:nth-child(odd){grid-column:1/-1}
@media (max-width:760px){#pipiCon[data-pg=chars-card] .pc-bar{position:relative!important}}
#pipiCon .v9 .kp.two,#pipiCon .v9 .v5pr{margin:0 0 14px!important}#pipiCon #pcPty{margin-top:22px}
#pipiCon .v9lt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0 0 10px}#pipiCon .v9lt button{display:flex;flex-direction:column;align-items:center;min-width:0;min-height:128px;padding:8px 3px 7px;border:1px solid #5a2c33;background:linear-gradient(180deg,#2a1d13,#150e09);color:#f0e4cf;font:inherit;text-align:center;cursor:pointer}#pipiCon .v9lt img,#pipiCon .v9lt .ico{flex:none}#pipiCon .v9lt b{flex:1;margin:5px 0 2px;font-size:12.5px;line-height:1.3;font-weight:600;overflow-wrap:anywhere}#pipiCon .v9lt em{font-style:normal;font-family:var(--n);font-size:18px;line-height:1.2;color:#fff}#pipiCon .v9lt small{font-size:12.5px;color:#f2b04a}
#pipiCon .v9q2{font-style:normal;font-family:var(--n);font-size:17px;margin-left:8px;color:#fff}#pipiCon #v9Loot .kp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:0 0 12px}
@media (min-width:761px){#pipiCon .v9lt{grid-template-columns:repeat(8,minmax(0,1fr))}}
/* ════ 7.0 標題換清楚的字、頂端變矮 ════ */
#pipiCon,#pcSheet,#pcBag,#pcRui,#v6All{--s:"PipiS","Songti TC","Noto Serif TC","PMingLiU",serif;--mu:#c9b591}
#pipiCon .sg-bar button,#pipiCon #v6Hd b,#pipiCon .v5h,#pipiCon .v3-h,#pipiCon .pc-sec h3,#pipiCon .pc-h,#v6All h3,#pcSheet h3,#pipiCon #pcOps:before,#pipiCon #v6All .tp b,#pipiCon .pc-tabs:not(.pc-bnav) .pc-tab,#pcSheet .tp b,#pipiCon .v7p b{font-family:var(--s)!important;font-weight:900!important;letter-spacing:.5px!important}
#pipiCon .sg-bar button{font-size:16px!important;min-height:44px!important;color:#cdb594}#pipiCon .sg-bar button.on{color:#fff}
#pipiCon .v5h,#pipiCon .v3-h,#pipiCon .pc-sec h3,#pcSheet h3,#v6All h3{font-size:18px!important;color:#f3c27a!important}#pipiCon .v3-h,#pipiCon .v5h{margin-top:22px}
@media (max-width:760px){#pipiCon .v3-hero{padding-top:9px!important;padding-bottom:9px!important;min-height:0!important;height:auto!important;align-items:center!important}#pipiCon .hd-t b{font-size:25px!important}#pipiCon .hd-b .pb{min-height:48px!important;height:48px!important;padding:3px 4px!important}#pipiCon .hd-b .pb img{width:26px!important;height:26px!important}#pipiCon .hd-b .pb span{font-size:12px!important;line-height:1.1!important}
#pipiCon[data-pg=chars-card] .v3-hero{padding-top:58px!important}
#pipiCon #v6Hd{margin:0 0 10px!important;padding:0!important;min-height:0!important;background:none!important}#pipiCon #v6Hd img{width:40px!important;height:40px!important}#pipiCon #v6Hd b{font-size:21px!important}#pipiCon #v6Hd small{line-height:1.4}#pipiCon #v6Hd:after,#pipiCon #v6Hd:before{display:none!important}
#pipiCon .v5r{min-height:66px!important;padding-top:6px!important;padding-bottom:6px!important}#pipiCon .v5r .v7a{width:50px!important;height:60px!important;flex:none}#pipiCon .v5r .v7a img{width:100%!important;height:100%!important;object-fit:cover}#pipiCon .v5s{gap:0 8px;line-height:1.35}#pipiCon .v5s span:nth-child(2){color:#c9b591}}
#pipiCon .w1c{margin:0 0 12px;font-size:14px;color:#ddd0b8}
#pipiCon .w1b{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:3px;align-items:end;margin:4px 0 6px}#pipiCon .w1b>*{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-height:134px;padding:0;border:0;background:none;font:inherit;color:#c9b591;cursor:pointer}#pipiCon .w1b.h>*{min-height:92px;cursor:default}#pipiCon .w1b i{display:block;width:78%;background:linear-gradient(180deg,#b0823f,#6b3f36)}#pipiCon .w1b .on i{background:linear-gradient(180deg,#7ffaec,#1fc4b3)}#pipiCon .w1b em{font-style:normal;font-family:var(--n);font-size:11.5px}#pipiCon .w1b small{height:16px;font-size:12px;margin-top:3px}#pipiCon .w1b .on small,#pipiCon .w1b .on em{color:#fff;font-weight:700}
#pipiCon .w1h{display:grid;grid-template-columns:1.35fr 1fr .8fr;gap:10px;padding:12px;border:1px solid #7d4a43;background:linear-gradient(180deg,#2d1a1d,#150b0e)}#pipiCon .w1h small{display:block;font-size:12.5px;color:var(--mu)}#pipiCon .w1h b{font-family:var(--n);font-size:21px;color:#f0e4cf}#pipiCon .w1h>div:first-child b{color:#9be65c}
#pipiCon .w1f{display:grid;grid-template-columns:112px minmax(0,1fr) 78px;gap:0 10px;align-items:center;min-height:36px}#pipiCon .w1f.p{grid-template-columns:60px minmax(0,1fr) 78px;padding:6px 0;border-bottom:1px solid #3a2028;cursor:pointer}#pipiCon .w1f b{font-size:14.5px;color:#ffedcd}#pipiCon .w1f span{height:11px;background:#0c0608;box-shadow:inset 0 0 0 1px #3a2028}#pipiCon .w1f span i{display:block;height:11px;background:linear-gradient(90deg,#4c7d2c,#9be65c)}#pipiCon .w1f span i.o{background:linear-gradient(90deg,#7d2c22,#ff7a5c)}#pipiCon .w1f em{text-align:right;font-style:normal;font-family:var(--n);font-size:15px;color:#f0e4cf}#pipiCon .w1f em.no{color:#ff9a85}#pipiCon .w1f small{grid-column:1/-1;font-size:13px;color:var(--mu)}#pipiCon .w1f u{text-decoration:none;color:#9be65c}
#pipiCon .w1g{display:flex;height:16px;overflow:hidden;border:1px solid #000;margin:2px 0 8px}#pipiCon .w1l{display:grid;gap:5px}#pipiCon .w1l span{font-size:14px;color:#ddd0b8}#pipiCon .w1l i{display:inline-block;width:11px;height:11px;margin-right:7px}
#pipiCon .w1d{margin:14px 0 2px;font-family:var(--s);font-weight:900;font-size:16px;color:#f3c27a}#pipiCon .w1e{display:flex;gap:10px;align-items:flex-start;padding:10px 0 10px 10px;border-left:3px solid var(--c);border-bottom:1px solid #2c181e;font-size:14.5px;line-height:1.5;color:#ddd0b8}#pipiCon .w1e[data-o]{cursor:pointer}#pipiCon .w1e time{flex:none;width:42px;font-family:var(--n);color:var(--mu)}#pipiCon .w1e>div{flex:1;min-width:0;overflow-wrap:anywhere}#pipiCon .w1e b{margin-right:7px;color:#ffedcd}#pipiCon .w1e p{margin:6px 0 0;font-size:13px;color:var(--mu)}#pipiCon .w1e>i{flex:none;font-style:normal;font-size:18px;color:#3ff0dc}
#pipiCon .w1s,#pipiCon .w1n{display:flex;align-items:center;gap:10px;min-height:60px;padding:6px 0;border-bottom:1px solid #3a2028}#pipiCon .w1s .m,#pipiCon .w1n>span{flex:1;min-width:0;font-size:15.5px;font-weight:700;color:#ffedcd}#pipiCon .w1s b{font-size:15.5px;color:#ffedcd}#pipiCon .w1s small,#pipiCon .w1n small{display:block;font-size:13px;font-weight:400;line-height:1.45;color:var(--mu)}#pipiCon .w1n>b{flex:none;min-width:76px;text-align:center;font-family:var(--n);font-size:17px;color:#f2b04a}#pipiCon .w1n .pb{flex:none;width:46px;min-height:44px!important;font-size:19px!important;padding:0!important}
#pipiCon .w1t{flex:none;width:58px;height:34px;padding:3px;border:1px solid #7d4a43;border-radius:17px;background:#1a0e11;cursor:pointer}#pipiCon .w1t i{display:block;width:26px;height:26px;border-radius:50%;background:#8f7a5e;transition:transform .15s}#pipiCon .w1t.on{background:#0f4a44;border-color:#3ff0dc}#pipiCon .w1t.on i{background:#7ffaec;transform:translateX(24px)}
#pipiCon .w1x{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 10px}#pipiCon .w1x span{display:flex;align-items:center;gap:6px;padding:4px 4px 4px 8px;border:1px solid #5a2c33;background:#1d1013;font-size:14px}#pipiCon .w1x img{width:24px;height:24px}#pipiCon .w1x button{width:36px;height:36px;border:0;background:none;color:#ff8a75;font-size:15px}
#pipiCon .w1p{display:flex;gap:10px;padding:10px 0 10px 10px;border-left:3px solid #9be65c;border-bottom:1px solid #2c181e;font-size:14px;line-height:1.5}#pipiCon .w1p.wn{border-left-color:#f2b04a}#pipiCon .w1p b{flex:0 0 56px;color:#ffedcd}#pipiCon .w1p span{color:#ddd0b8}
#pipiCon .w1a{display:flex;align-items:center;gap:10px;width:100%;min-height:66px;padding:8px 4px;border:0;border-bottom:1px solid #3a2028;background:none;color:#f0e4cf;font:inherit;text-align:left;cursor:pointer}#pipiCon .w1a .m{flex:1;min-width:0}#pipiCon .w1a b{display:block;font-size:16px;color:#ffedcd}#pipiCon .w1a small{display:block;font-size:13px;line-height:1.45;color:var(--mu)}#pipiCon .w1a>i{flex:none;width:20px;font-style:normal;font-size:20px;color:#3ff0dc;text-align:center}#pipiCon .w1a .ch{flex:none;padding:3px 8px;font-size:12.5px;border:1px solid #4c7d2c;color:#a8ec70;background:#12200a}#pipiCon .w1a .ch.wn{border-color:#7a5a1c;color:#f2b04a;background:#241a08}#pipiCon .w1a .ch.bad{border-color:#b3452f;color:#ffb3a0;background:#260c08}#pipiCon .w1bd{padding:4px 0 18px;border-bottom:1px solid #3a2028}#pipiCon .w1bd .v5h{display:none}
#pipiCon .w1w{margin:0 0 8px;border:1px solid #5a2c33;background:linear-gradient(180deg,rgba(38,20,24,.95),rgba(18,10,12,.95))}#pipiCon .w1w>button{display:flex;align-items:center;gap:10px;width:100%;min-height:58px;padding:8px 12px;border:0;background:none;color:#f0e4cf;font:inherit;text-align:left;cursor:pointer}#pipiCon .w1w>button span{flex:1;min-width:0}#pipiCon .w1w>button b{display:block;font-size:16px;color:#ffedcd}#pipiCon .w1w small{display:block;font-size:13px;color:var(--mu)}#pipiCon .w1w u{text-decoration:none;color:#ff8a75}#pipiCon .w1w i{font-style:normal;font-size:20px;color:#3ff0dc}#pipiCon .w1w>div{padding:0 14px 14px}#pipiCon .w1w h4{margin:12px 0 0;font-size:16px;color:#f2b04a}#pipiCon .w1w em{font-style:normal;font-size:13px;color:var(--mu)}#pipiCon .w1w p{margin:6px 0;padding-left:12px;border-left:2px solid #5a2c33;font-size:14.5px;line-height:1.65;color:#e8dcc4}
#pipiCon .w1m{display:flex;align-items:center;gap:10px;width:100%;min-height:58px;padding:6px 0;border:0;border-bottom:1px solid #3a2028;background:none;color:#f0e4cf;font:inherit;text-align:left;cursor:pointer}#pipiCon .w1m .m{flex:1;min-width:0}#pipiCon .w1m b{font-size:15.5px;color:#ffedcd}#pipiCon .w1m small{display:block;font-size:13px;color:var(--mu)}#pipiCon .w1m .r{text-align:right}
#pipiCon .v9k .pb{flex:none;min-height:40px!important}#pipiCon .v9k{min-height:48px;font-size:14.5px}
#pipiCon #v6Mob{margin-top:24px}
@media (min-width:761px){#pipiCon .g2{width:100%;max-width:820px;margin-left:auto;margin-right:auto}}
/* ════ 8.0 第三輪 ════ */
#pipiCon .v3-seg.w6{display:grid!important;grid-template-columns:repeat(var(--c),minmax(0,1fr));gap:5px}#pipiCon .v3-seg.w6 .pb{padding:0!important;min-height:44px;font-size:13.5px;white-space:nowrap}
#pipiCon .w1h.e{grid-template-columns:.8fr .8fr 1.25fr;margin:0 0 12px}#pipiCon .w1h.e b,#pipiCon .w1h.e>div:first-child b{font-size:20px;color:#f0e4cf;white-space:nowrap}#pipiCon .w1h.e b.no,#pipiCon .w1h.e>div:first-child b.no{color:#ff8a75}#pipiCon .w1h.e b.ok,#pipiCon .w1h.e>div:first-child b.ok{color:#9be65c}
#pipiCon .v9n p:last-child{margin-bottom:0}#pipiCon .w1e small{display:block;font-size:13px;color:var(--mu)}#pipiCon .w1e.s{padding:7px 0 7px 10px;font-size:14.5px}#pipiCon .w1e.s b{font-size:12.5px}#pipiCon .w1e mark{background:#f2b04a;color:#000}
#pipiCon .w1x2{margin-top:8px;font-size:13px;color:var(--mu)}#pipiCon .w1hp{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;align-items:end;margin:6px 0 8px}#pipiCon .w1hp span{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:74px}#pipiCon .w1hp i{display:block;width:80%;background:linear-gradient(180deg,#ff7a5c,#7d2c22)}#pipiCon .w1hp small{font-family:var(--n);font-size:11.5px;color:#ddd0b8}
#pipiCon .w1ty{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:0 0 10px}#pipiCon .w1ty>*{display:flex;flex-direction:column;align-items:center;min-width:0;padding:7px 2px;border:1px solid #3a2028;background:linear-gradient(180deg,#22141a,#120a0d);color:#f0e4cf;font:inherit;opacity:.75}#pipiCon .w1ty>.on,#pipiCon .w1ty.m>*{opacity:1;border-color:#7d4a43}#pipiCon .w1ty img{width:52px;height:62px;object-fit:cover}#pipiCon .w1ty b{margin-top:5px;font-size:14px;color:#ffedcd}#pipiCon .w1ty small{font-size:12px;color:var(--mu)}#pipiCon .w1ty .on small{color:#9be65c}#pipiCon .w1ty button{cursor:pointer}
#pipiCon .w1yd{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 12px;padding:11px 12px;border:1px solid #7d4a43;background:linear-gradient(180deg,#2d1a1d,#150b0e);color:#f0e4cf;font:inherit;text-align:left;cursor:pointer}#pipiCon .w1yd small{display:block;font-size:12.5px;color:var(--mu)}#pipiCon .w1yd b{font-family:var(--n);font-size:24px;line-height:1.2;color:#9be65c}#pipiCon .w1yd .m{flex:1;min-width:0;font-size:13px;line-height:1.5;color:#ddd0b8;text-align:right}#pipiCon .w1yd u{text-decoration:none}#pipiCon .w1yd u.no{color:#ff8a75}#pipiCon .w1yd i{font-style:normal;font-size:20px;color:#3ff0dc}
#pipiCon #pcCraft .lr-h img,#pipiCon #pcCraft .lr-h .ico{flex:none}
#v6All .v5rl.g{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:0!important;border:0!important;background:none!important}#v6All .v5rl.g:before,#v6All .v5rl.g:after{display:none!important}#v6All .v5rl.g .v5ru{min-height:72px;padding:7px 8px!important;gap:8px;border:1px solid #5a2c33!important;background:linear-gradient(180deg,#26161a,#140b0e)!important}#v6All .v5rl.g .v5ru img{width:34px!important;height:34px!important}#v6All .v5rl.g .v5ru>i{display:none}#v6All .v5rl.g .v5ru b{font-size:15px}#v6All .v5rl.g .v5ru small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;line-height:1.35}
@media (min-width:761px){#v6All .v5rl.g{grid-template-columns:repeat(4,minmax(0,1fr))}}
/* 彈出視窗：背包、掛機設定、遊戲畫面 */
#pcCfg{--ir:linear-gradient(180deg,#2d1a1d,#1a0e11);--ln:#3a2028;--mu:#c9b591;--tx:#f0e4cf;--ac:#f2b04a;--s:"PipiS","Songti TC","Noto Serif TC",serif;--n:"PipiN","Rajdhani",sans-serif}
#pcBag,#pcCfg,#pcRui{background:#0a0607!important;padding:0!important;font-family:-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif!important;color:#f0e4cf;font-size:15px;line-height:1.5}
#pcBag>div,#pcCfg>div,#pcRui>.ru-wrap{width:min(760px,100%)!important;min-height:100%;box-sizing:border-box;border:0!important;border-radius:0!important;background:linear-gradient(180deg,#170d10,#0a0607 220px)!important;padding:0 max(14px,env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(14px,env(safe-area-inset-left,0px))!important}
#pcBag>div>div:first-child,#pcCfg>div>div:first-child{position:sticky;top:0;z-index:3;margin:0 -14px;padding:calc(9px + env(safe-area-inset-top,0px)) 14px 9px;background:#170d10;border-bottom:1px solid #7d4a43}#pcRui .ru-head{padding-top:calc(9px + env(safe-area-inset-top,0px))!important}
#pcBag>div>div:first-child>b,#pcCfg>div>div:first-child>b,#pcRui .ru-ttl{font-family:var(--s)!important;font-weight:900!important;font-size:20px!important;color:#f3c27a!important}
#pcBag .x11,#pcCfg .x11,#pcRui .x11{margin-left:auto!important;min-width:72px;min-height:44px!important}
#pcBag .two11{display:grid;grid-template-columns:1fr 1.4fr;gap:8px;margin:12px 0 8px}#pcBag .two11 .pb,#pcCfg .pb.wide{min-height:46px!important;font-size:15.5px}
#pcCfg .pb{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 12px;border-radius:3px;border:1px solid #7d4a43;background:var(--ir);color:#f3e2c4;font:inherit;font-weight:700;cursor:pointer}#pcCfg .pb.pri{background:linear-gradient(180deg,#0f4a44,#0a2b28);border-color:#3ff0dc;color:#eafffb}#pcCfg .pb.sm{font-size:14px}#pcCfg .pb:disabled{opacity:.4}
#pcCfg .g11{display:grid;grid-template-columns:repeat(var(--c),minmax(0,1fr));gap:5px;margin:12px 0 0}#pcCfg .g11.s{margin-top:6px}#pcCfg .g11 .pb{padding:4px 2px;min-height:44px;font-size:14px;line-height:1.25}#pcCfg .g11.s .pb{font-size:13px}
#pcCfg h3{display:flex;align-items:center;gap:10px;margin:22px 0 6px;font-family:var(--s);font-weight:900;font-size:18px;color:#f3c27a}#pcCfg h3:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,#7d4a43,transparent)}
#pcCfg .cr11{display:flex;flex-wrap:wrap;align-items:center;gap:7px;padding:9px 0;border-bottom:1px solid #2c181e;font-size:15px}#pcCfg .cr11 b{min-width:56px;color:#ffedcd}#pcCfg .cr11 span{color:#ddd0b8!important}
#pcCfg .in11{min-height:42px;padding:0 8px;box-sizing:border-box;border:1px solid #5a2c33;border-radius:3px;background:#0c0608;color:#fff;font:inherit;font-size:16px;font-family:var(--n)}#pcCfg .ck11{display:flex;align-items:center;gap:9px;min-height:42px}#pcCfg .ck11 input,#pcBag input[type=checkbox]{width:22px!important;height:22px!important;accent-color:#3ff0dc;flex:none}
#pcBag .d11{margin-top:4px}#pcBag summary{min-height:44px;display:flex;align-items:center;gap:10px;font-family:var(--s);font-weight:900;font-size:18px;color:#f3c27a;cursor:pointer;list-style:none}#pcBag summary::-webkit-details-marker{display:none}#pcBag summary:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,#7d4a43,transparent)}#pcBag [data-items] [data-cat]{min-height:42px}#pcBag [data-items] select{max-width:none!important;flex:1;min-height:44px!important;font-size:16px}
#pcBag [data-items] .pb.sm{min-height:42px}#pcRui .ru-b,#pcRui .ru-tb{min-height:46px}#pcRui .ru-h{font-family:var(--s)!important;font-weight:900!important;font-size:17px!important;color:#f3c27a!important}
#pcSheet{--h:var(--s)}#pcSheet h3,#pcSheet .v5h,#pcSheet .v3-h,#pcSheet h4{font-weight:900!important}
#pcBag summary:after{content:""!important}#pcBag summary:before{display:none!important}
#pipiCon .hs{display:inline-block;margin-left:9px;padding:0 7px;white-space:nowrap;border:1px solid var(--c);color:var(--c);background:rgba(0,0,0,.35);font-size:12.5px;line-height:1.5}
html.ios-app #pcCfg>div>div:first-child{padding-top:calc(env(safe-area-inset-top,0px) + 36px)!important}
#pipiCon .tr9{display:inline-block;padding:1px 7px;border:1px solid;font-size:13px;font-weight:700;line-height:1.5;white-space:nowrap}#pipiCon .tr9.u{color:#ff8a75;background:rgba(255,95,72,.12)}#pipiCon .tr9.d{color:#8fe06a;background:rgba(120,220,90,.1)}#pipiCon .tr9.e{color:#cdbda4;background:rgba(205,189,164,.08)}#pipiCon summary .tr9{margin-left:10px;font-family:-apple-system,"PingFang TC",sans-serif}
#pipiCon #v3Line .lr-h .r{text-align:right;flex:none}#pipiCon #v3Line .lr-h .r small{display:block;margin-top:3px;font-size:12.5px;color:var(--mu)}
#pipiCon #v3Mkt .lr-h .r .tr9{margin-top:4px}
#pipiCon .w1nv{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;margin:10px 0 12px}#pipiCon .w1nv b{text-align:center;font-size:16px;color:#f0e4cf;white-space:nowrap}#pipiCon .w1nv .pb{width:auto;padding:0 12px!important}#pipiCon .w1nv .pb[disabled]{opacity:.35}
#pipiCon .w1h.e.v{grid-template-columns:repeat(3,minmax(0,1fr))}
#pipiCon .own12{display:inline-block;margin:6px 0 0;padding:3px 8px;border:1px solid #3ff0dc;color:#3ff0dc;font-size:13px;line-height:1.45}
#pipiCon .nw12>summary{display:block;list-style:none;height:44px;line-height:44px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#f2b04a;font-size:14.5px;cursor:pointer;border-top:1px solid #3a2028}
#pipiCon[data-md12=w] #w1Day,#pipiCon[data-md12=m] #w1Day,#pipiCon[data-md12=v] #w1Day{display:none!important}
@media (max-width:760px){#pipiCon #v9LootS .v9lt button:nth-child(n+5){display:none}}
#pipiCon .nw12>summary::-webkit-details-marker{display:none}#pipiCon .nw12.mo>summary{color:#3ff0dc}
#pipiCon .v5c.open .v5r{display:flex!important}#pipiCon .v5c .v5r{padding-bottom:4px!important}
#pipiCon .v5b i{position:relative;height:18px!important}#pipiCon .v5b i b{height:18px!important}#pipiCon .v5b i em{position:absolute;inset:0;font:700 12.5px/18px var(--n);text-align:center;color:#fff;text-shadow:0 0 3px #000,0 1px 2px #000}
#pipiCon .v5g u{display:block;text-decoration:none;font-size:12.5px;color:#3ff0dc;line-height:1.5;white-space:nowrap}
#pipiCon .v5k{display:grid;grid-template-columns:1.25fr 1.15fr 1fr 1fr .9fr;margin:0 3px 10px;border:1px solid #4a252c;background:rgba(9,5,7,.55)}#pipiCon .v5k>div{padding:5px 4px 6px;text-align:center;min-width:0}#pipiCon .v5k>div+div{border-left:1px solid #3a2028}
#pipiCon .v5k small{display:block;font-size:12px;line-height:1.35;color:#b39d7e}#pipiCon .v5k b{display:block;font:700 15px/1.35 var(--n);color:#fff;white-space:nowrap}#pipiCon .v5k b.ok{color:#9be65c}#pipiCon .v5k b.no{color:#ff7a66}#pipiCon .v5k b.gd{color:#f2b04a}#pipiCon .v5k s{text-decoration:none;font-size:12px;font-weight:600;margin-left:4px}
@media (min-width:761px){#pipiCon .v5k{margin:0 3px 12px 79px;max-width:none}#pipiCon .v5k>div{display:flex;justify-content:center;align-items:baseline;gap:8px;padding:6px}#pipiCon .v5k small{font-size:13px}}
#pipiCon .d13t{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 10px;color:#b39d7e;font-size:14px}#pipiCon .d13t .pb{width:auto;padding:0 14px!important}
#pipiCon .d13{padding:0 4px 4px}#pipiCon .d13>i{display:block;position:relative;height:6px;margin:6px 7px 5px;border-radius:3px;background:linear-gradient(90deg,#4f9e3f,#6b5b46 50%,#b5402f)}#pipiCon .d13 i u{position:absolute;top:-5px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#fff;border:3px solid #1b0d11;box-shadow:0 0 0 1.5px #fff}#pipiCon .d13 i s{position:absolute;top:-3px;width:2px;height:12px;margin-left:-1px;background:#f2b04a}
#pipiCon .d13>div{display:flex;justify-content:space-between;gap:6px}#pipiCon .d13 small{font-size:12.5px;color:#b39d7e;white-space:nowrap}
#pipiCon .d13s{padding:2px 4px 10px;font-size:13.5px;line-height:1.5;color:#cdbda4}#pipiCon .d13s.l3{color:#9be65c}#pipiCon .d13s.l2{color:#f2c879}#pipiCon .d13s.l1{color:#c79a8c}
#pipiCon .d13h{margin-left:10px;font:500 13.5px/1.4 -apple-system,"PingFang TC","Microsoft JhengHei",sans-serif;color:#b39d7e;text-shadow:none}
#pipiCon #w1Deal .lr-h .r .tr9{margin-top:4px}#pipiCon #w1Deal .lr-h .r b.ok{color:#9be65c}#pipiCon #w1Deal .lr-h .r b.gold{color:#f2b04a}#pipiCon #w1Deal .lr-h{padding-bottom:4px!important}#pipiCon .w1b.s13{height:auto!important;min-height:104px;margin-bottom:16px}#pipiCon .d13 small.md{color:#f2b04a}#pipiCon #v3Mkt .lr-h .r .tr9+.tr9,#pipiCon .v9g .r .tr9{display:table;margin:4px 0 0 auto}
#pipiCon .d13s.ln{color:#8fd0e6}#pipiCon .d13s.ln+.d13s{padding-top:0}
#pipiCon .lr .r small.nt,#pipiCon small.nt{display:block;color:#8fd0e6;font-size:13px;white-space:nowrap}#pipiCon .cn13{margin-bottom:10px;border:1px solid #6a4a35;padding:0 10px;background:rgba(40,20,16,.45)}#pipiCon .cn13 .m b{font-size:18px;color:#f2c879}#pipiCon .cn13 p{margin:0 0 8px}
#pipiCon .cn2{display:flex;align-items:center;gap:8px;margin:4px 0 8px}#pipiCon .cn2 label{flex:1;min-width:0;display:flex;align-items:center;gap:6px}#pipiCon .cn2 input{flex:1;min-width:0;width:100%;margin:0}#pipiCon .cn2 span{white-space:nowrap;font-size:14px;color:#cdbda4}
#pipiCon .p14{display:flex;flex-wrap:wrap;align-items:center;gap:5px 6px;margin:-6px 0 9px;padding:0;cursor:pointer;font-size:13.5px;line-height:1.4}#pipiCon .p14 i{font-style:normal;color:#8fd0e6;white-space:nowrap}#pipiCon .p14 em{margin-left:auto;font-style:normal;color:#f2b04a;font-weight:700;white-space:nowrap;padding:3px 0 3px 8px}#pipiCon .p14 .tr9{margin:0!important;display:inline-block!important;white-space:nowrap}#pipiCon .tr9.l{color:#8fd0e6;border-color:#3b7c90;background:rgba(40,110,130,.18)}
#pipiCon .v9g:has(+.p14){border-bottom:0}#pipiCon .v9g+.p14{margin:-6px 0 0;padding-bottom:9px;border-bottom:1px solid #4a2a2a}#pipiCon .px+.p14{margin-top:4px}
#pipiCon #pxCard[hidden]{display:none}#pipiCon #pxCard{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center}#pipiCon #pxCard .c-bg{position:absolute;inset:0;background:rgba(0,0,0,.72)}
#pipiCon #pxCard section{position:relative;display:flex;flex-direction:column;width:100%;max-width:560px;max-height:calc(100% - 46px - env(safe-area-inset-top,0px));background:#170c10;border:1px solid #7d4a43;border-bottom:0;border-radius:14px 14px 0 0;box-shadow:0 -12px 40px #000}@media(min-width:900px){#pipiCon #pxCard{align-items:center}#pipiCon #pxCard section{max-height:88%;border-bottom:1px solid #7d4a43;border-radius:12px}}
#pipiCon #pxCard header{display:flex;align-items:center;gap:12px;padding:12px 14px 10px;border-bottom:1px solid #4a2a2a}#pipiCon #pxCard header>div{flex:1;min-width:0}#pipiCon #pxCard header b{display:block;font-size:18px;color:#f6e7cb;line-height:1.3}#pipiCon #pxCard header small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13px;color:#b39d7e;line-height:1.4}#pipiCon #pxCard header .pb{width:46px!important;min-width:46px;min-height:46px;padding:0!important;font-size:18px}
#pipiCon #pxCard .c-b{overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:12px 14px calc(18px + env(safe-area-inset-bottom,0px))}
#pipiCon #pxCard .c-p{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}#pipiCon #pxCard .c-p>div:last-child{text-align:right}#pipiCon #pxCard .c-p b{display:block;font-size:27px;line-height:1.2;color:#f2b04a}#pipiCon #pxCard .c-p b.n{font-size:19px;color:#8fd0e6}#pipiCon #pxCard .c-p small{font-size:13px;color:#b39d7e}
#pipiCon #pxCard .c-t{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}#pipiCon #pxCard .c-t .tr9{margin:0;font-size:13.5px;white-space:nowrap}
#pipiCon #pxCard .c-a{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:0 0 12px;padding:10px 12px;background:rgba(60,28,24,.5);border-left:3px solid #f2b04a;font-size:15px;line-height:1.5}#pipiCon #pxCard .c-a dt{color:#b39d7e;border:0;padding:0}#pipiCon #pxCard .c-a dd{margin:0;color:#f6e7cb;border:0;padding:0;text-align:left}
#pipiCon #pxCard .c-n{display:block;margin:-8px 0 6px;font-size:12.5px;color:#b39d7e}
#pipiCon #pxCard .c-r{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid #3a2022;font-size:15px}#pipiCon #pxCard .c-r>div:last-child{text-align:right;white-space:nowrap}#pipiCon #pxCard .c-r b{display:block;font-weight:600;color:#e2d3b4}#pipiCon #pxCard .c-r.on b{color:#9be65c}#pipiCon #pxCard .c-r small{font-size:13px;color:#b39d7e}#pipiCon #pxCard .c-r>div:last-child small{color:#8fd0e6}
#pipiCon #pxCard .c-o{margin:4px 0 12px;font-size:15px;line-height:1.5}#pipiCon #pxCard .c-o p{margin:0 0 4px}#pipiCon #pxCard .c-o b{color:#f6e7cb}#pipiCon #pxCard .c-o b.u{color:#ff9a85}#pipiCon #pxCard .c-o b.d{color:#9be65c}#pipiCon #pxCard .wide{margin:10px 0}
#pipiCon .c-s{display:flex;align-items:center;gap:10px;width:100%;min-height:54px;padding:6px 4px;background:none;border:0;border-bottom:1px solid #3a2022;color:#f0e4cf;font:inherit;text-align:left;cursor:pointer}#pipiCon .c-s b{flex:1;min-width:0;font-size:15px}#pipiCon .c-s span:last-child{text-align:right;color:#f2b04a;font-weight:700;white-space:nowrap}#pipiCon .c-s small{display:block;font-weight:400;color:#8fd0e6;font-size:13px}
#pipiCon #v14Find{margin:0 0 12px}#pipiCon #v14Find input{width:100%;margin:0}
#pipiCon #w1Deal .p14{margin-top:4px}
@media (min-width:761px){#pipiCon[data-pg=chars-card] .v3-hero{min-height:260px!important}#pipiCon .v7p{height:340px}#pipiCon .v7p img{width:50%}}
#pipiCon .kp.two,#pipiCon .v5pr,#pcSheet [data-now]{border-image-width:22px!important}
#pipiCon #v3Ov,#pipiCon .v5rl,#v6All .v5rl{padding:12px 13px!important}#pipiCon .v5sp{padding:18px 20px!important}#pipiCon .v6m{padding:0 16px 16px!important}#pipiCon .v5r,#pipiCon .v5ru,#pipiCon .v5x{padding-left:3px;padding-right:3px}
#pipiCon .v5c.open{background:none}#pipiCon .v5c.open .v5r{display:none}#pipiCon .v5c.open .v5x{padding-top:8px}
#pipiCon .v7p .st b{display:inline;font-family:var(--n)!important;font-weight:700;font-size:20px;text-shadow:0 0 5px #000!important}#pipiCon .v7p .cl{position:absolute;right:8px;bottom:8px;z-index:2;font-style:normal;font-size:12.5px;color:#f0dccb;background:rgba(9,5,7,.78);border:1px solid #7d4a43;padding:5px 10px}
`; document.documentElement.appendChild(c6); }
      }
      window.__pipiState = () => ({ tab: curT, y: window.scrollY || box.scrollTop || 0, sh: shI, sub: shSub, by: shBd.scrollTop });
      let RST = null; try { RST = JSON.parse(sessionStorage.getItem('pipiRestore') || 'null'); sessionStorage.removeItem('pipiRestore'); } catch (e) {}
      showTab(RST && RST.tab ? RST.tab : SUBN[t0] ? t0 : 'chars'); tick();
      if (RST) _st(() => { try { window.scrollTo(0, RST.y || 0); box.scrollTop = RST.y || 0; if (RST.sh) { shSub = RST.sub || 'st'; openSheet(RST.sh); _st(() => { shBd.scrollTop = RST.by || 0; }, 300); } toast('✅ 已自動更新到 v' + CORE_VERSION); } catch (e) {} }, 600);
    }
    const tm = _si(paint, 2000); paint();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastPaint = 0; paint(); } });
    { const sm = box.querySelector('#pcSum'); if (sm && !box.querySelector('#pcEvt')) sm.insertAdjacentHTML('afterend', '<div id="pcEvt"></div>'); paintEvt(); }
    box.querySelector('#pcX').onclick = () => box.remove();
    const allMapFill = () => { const s = box.querySelector('#pcAllMap'), v = s.value; s.innerHTML = '<option value="">5 隻全部去…</option>' + MAPS.filter(n => !tpWalk(n)).map(n => `<option value="${n}">防 ${ZONE_AC[n]}｜${ZONE_LV[n]} 級　${n}</option>`).join(''); if (v) s.value = v; }; allMapFill();
    _si(() => { const T = GM_getValue('tpAll', null); if (!T || T.t === TPT) return; tpApply(); MAPS.splice(0, MAPS.length, ...mapsAll()); if (document.activeElement !== box.querySelector('#pcAllMap')) allMapFill(); Object.values(sel).forEach(c => { if (c._fill && document.activeElement !== c.querySelector('[data-map]')) c._fill(); }); }, 5000);
    box.querySelector('#pcAllGo').onclick = () => { const m = box.querySelector('#pcAllMap').value; if (!m) return; for (let i = 1; i <= SLOTS; i++) { sendCmd(i, { t: Date.now(), map: m }); GM_setValue('home' + i, m); } paint(); };
    box.querySelector('#pcAllWh').onclick = e => { const b = e.currentTarget; if (!Object.values(GM_getValue('whRule', {}) || {}).includes('put')) { alert('還沒有勾任何要存倉的東西。先到角色卡的「🎒 背包」把要存的打勾。'); return; } if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '再按一次：5 組都回村存倉'; _st(() => { delete b.dataset.sure; b.textContent = '全部存倉'; }, 5000); return; } delete b.dataset.sure; b.textContent = '全部存倉'; for (let i = 1; i <= SLOTS; i++) sendCmd(i, { t: Date.now(), type: 'wh' }); paint(); };
    box.querySelector('#pcAllTown').onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '再按一次：5 組都回村停住'; _st(() => { delete b.dataset.sure; b.textContent = '全部回村'; }, 5000); return; } delete b.dataset.sure; b.textContent = '全部回村'; for (let i = 1; i <= SLOTS; i++) sendCmd(i, { t: Date.now(), type: 'town' }); paint(); };
    box.querySelector('#pcPtyOn').onclick = () => { const now = Date.now(), live = []; for (let i = 1; i <= SLOTS; i++) { const st = GM_getValue('st' + i, null); if (st && now - st.t < 45000 && /✅/.test(st.state)) live.push(i); }
      if (live.length < 2) { toast('至少要 2 組在掛機才能組隊'); return; }
      const P = ptyPlan(live); if (P.together) { toast(`${live.length} 隻已經在同一隊了`); return; }
      let moved = []; if (GM_getValue('ptySame', true)) { const z = (GM_getValue('st' + P.lead, null) || {}).zone; if (z && ZONE_AC[z] != null) Object.keys(P.ops).forEach(i => { if (+i === P.lead) return; const st = GM_getValue('st' + i, null); const hm = GM_getValue('home' + i, ''); if (st && st.zone !== z && (!hm || hm === z)) { GM_setValue('cmd' + i, { t: now, map: z }); moved.push(DEFAULTS[i - 1][1].replace(/^大嶼山/, '')); } }); }   // 有自己固定地圖的隊員不跟、也不改它的固定地圖
      Object.keys(P.ops).forEach(i => GM_setValue('ptyq' + i, { op: P.ops[i], t: now })); GM_setValue('ptyTry', now);
      const rj = Object.keys(P.ops).filter(i => P.ops[i] === 'rejoin').map(i => DEFAULTS[i - 1][1].replace(/^大嶼山/, ''));
      toast(`組隊中：${DEFAULTS[P.lead - 1][1].replace(/^大嶼山/, '')} 當隊長${rj.length ? '；' + rj.join('、') + ' 先退出別隊' : ''}${moved.length ? '；' + moved.join('、') + ' 先傳到隊長的地圖' : ''}（約 1～2 分鐘）`); };
    box.querySelector('#pcPtyOff').onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '再按一次確定'; _st(() => { delete b.dataset.sure; b.textContent = '全部退隊'; }, 4000); return; } delete b.dataset.sure; b.textContent = '全部退隊'; GM_setValue('ptyAuto', false); for (let i = 1; i <= SLOTS; i++) GM_setValue('ptyq' + i, { op: 'leave', t: Date.now() }); toast('已叫 5 組退出隊伍（自動維持隊伍也一起關掉）'); };
    { const COLS2 = ['#3ff0dc', '#ff5f48', '#f2b04a', '#9be65c', '#ff6fb0'], pa = box.querySelector('#pcPtyAuto'), ps = box.querySelector('#pcPtySame');
      ps.checked = GM_getValue('ptySame', true) !== false; ps.onchange = () => GM_setValue('ptySame', ps.checked);
      box.querySelector('#pcFr').onclick = () => { for (let i = 1; i <= SLOTS; i++) GM_setValue('ptyq' + i, { op: 'friends', t: Date.now() }); toast('5 隻互加好友中（每隻約 15 秒）'); };
      _si(() => { if (!box.isConnected) return; const a = []; for (let i = 1; i <= SLOTS; i++) { const f = GM_getValue('friends' + i, null); a.push(`${DEFAULTS[i - 1][1].replace(/^大嶼山/, '')} ${f && f.list ? f.list.length + '/4' : '？'}`); } const el = box.querySelector('#pcFrSt'), tx = '🤝 好友名單：' + a.join('　'); if (el.textContent !== tx) el.textContent = tx; }, 5000); pa.checked = !!GM_getValue('ptyAuto', false); pa.onchange = () => GM_setValue('ptyAuto', pa.checked);
      const ld = box.querySelector('#pcPtyLead'); ld.innerHTML = '<option value="0">自動（編號最小的在線角色）</option>' + DEFAULTS.map((d, k) => `<option value="${k + 1}">${esc(d[1].replace(/^大嶼山/, ''))}</option>`).join(''); ld.value = String(+GM_getValue('ptyLead', 0)); ld.onchange = () => { GM_setValue('ptyLead', +ld.value); toast('隊長改成：' + ld.options[ld.selectedIndex].text + '（下次組隊生效）'); };
      const pl = box.querySelector('#pcPtyList');
      const drawP = () => { if (!box.isConnected) return; if (document.activeElement !== pa) pa.checked = !!GM_getValue('ptyAuto', false); if (document.activeElement !== ld) ld.value = String(+GM_getValue('ptyLead', 0));
        const now = Date.now(), live = {}, teams = {}; for (let i = 1; i <= SLOTS; i++) { const st = GM_getValue('st' + i, null); if (!st || now - st.t > 45000) continue; live[i] = st; if (st.ptm && st.ptm.mem && st.ptm.mem.length) { const k = st.ptm.mem.slice().sort().join(','); teams[k] = teams[k] || st.ptm; } }
        { const L = Object.keys(live).map(Number); if (!Object.keys(teams).length && L.length > 1 && L.every(i => +live[i].pt === L.length)) { const r = GM_getValue('ptyReal', null); teams.all = { mem: L, lead: r && L.includes(r.lead) ? r.lead : L[0] }; } }   // 遊戲畫面收起來讀不到名字：人數一樣就當同一隊
        const nm = i => esc(DEFAULTS[i - 1][1].replace(/^大嶼山/, '')), inT = new Set(); let h = '';
        Object.values(teams).forEach(t => { t.mem.forEach(i => inT.add(i)); h += `<div style="padding:6px 8px;background:#170d10;border-left:3px solid #9be65c;margin-bottom:6px"><b style="color:#9be65c">隊伍 ${t.mem.length} 人</b>　${t.mem.map(i => (i === t.lead ? '♛ ' : '') + `<span style="color:${COLS2[i - 1]}">${nm(i)}</span>`).join('　')}</div>`; });
        const solo = Object.keys(live).map(Number).filter(i => !inT.has(i)), off = DEFAULTS.map((d, k) => k + 1).filter(i => !live[i]);
        h += `<div class="pc-mu">${solo.length ? '沒在隊伍：' + solo.map(nm).join('、') : ''}${off.length ? `${solo.length ? '　' : ''}沒在線上：${off.map(nm).join('、')}` : ''}${!Object.keys(teams).length && !solo.length && !off.length ? '' : ''}</div>`;
        const ck = GM_getValue('ptyChk', null); if (GM_getValue('ptyAuto', false) && ck) h += `<div class="pc-mu" style="margin-top:4px">🔎 隊伍檢查（每分鐘）：${Math.max(0, Math.round((now - ck.t) / 60000))} 分鐘前　${ck.ok ? '<b style="color:#9be65c">✓ 全員同一隊</b>' : `<b style="color:#f2b04a">主隊 ${ck.n}/${ck.of}，正在自動修正</b>`}</div>`;
        if (!Object.keys(live).length) h = '<div class="pc-mu">讀不到角色狀態</div>'; pl.innerHTML = h; };
      _si(drawP, 4000); drawP(); }
    box.querySelector('#pcMini').onclick = () => { const cs = Object.values(sel), to = !cs.every(c => c.classList.contains('mini')), sv = {}; cs.forEach((c, k) => { c.classList.toggle('mini', to); sv[k + 1] = to; }); try { localStorage.setItem('pipiMini2', JSON.stringify(sv)); } catch (e) {} };
    const twoTap = (id, label, sure, fn) => { const b = box.querySelector(id); b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = sure; _st(() => { delete b.dataset.sure; b.textContent = label; }, 4000); return; } delete b.dataset.sure; b.textContent = label; fn(); }; };
    twoTap('#pcS1', '停止腳本', '再按一次：5 組都停止腳本', () => { GM_setValue('paused', 'script'); toast('已停止腳本：遊戲自己的掛機照跑，腳本不再插手'); });
    twoTap('#pcS2', '停止掛機', '再按一次：5 組都停止掛機', () => { GM_setValue('paused', 'hunt'); toast('已停止掛機：角色停手，可以進遊戲手動操作'); });
  }
  GM_registerMenuCommand('🎮 掛機控制台', () => window.open('https://pipilineage.com/robots.txt?pipiConsole=1', 'pipiConsole'));
  {
    const cb = document.createElement('button'); cb.id = 'pipiConBtn'; cb.textContent = '🎮 控制台';
    cb.style.cssText = 'position:fixed;left:4px;top:calc(30px + env(safe-area-inset-top,0px));z-index:2147483644;padding:6px 10px;border-radius:8px;border:0;font:bold 13px sans-serif;cursor:pointer;color:#000;background:#f2b04a';
    cb.onclick = showConsole; document.documentElement.appendChild(cb);
  }

  // ════════ 手機通知（ntfy，免費、免註冊）════════
  let TOPIC = GM_getValue('ntfyTopic', '');
  if (!TOPIC) { TOPIC = 'pipi-' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8); GM_setValue('ntfyTopic', TOPIC); }
  function notify(title, msg, prio) {
    try {
      GM_xmlhttpRequest({ method: 'POST', url: 'https://ntfy.sh/', headers: { 'Content-Type': 'application/json' },
        data: JSON.stringify({ topic: TOPIC, title, message: msg, priority: prio || 3, tags: [prio >= 4 ? 'warning' : 'white_check_mark'] }) });
    } catch (e) { console.warn('[pipi] 通知失敗', e); }
  }
  GM_registerMenuCommand('📱 測試手機通知', () => { notify('皮皮天堂 測試通知', '收到這則就代表手機通知設定成功', 3); alert('已送出，請看手機'); });
  // 由「目前還活著、編號最小」的視窗負責檢查並發通知，避免 5 個視窗重複發
  setInterval(() => {
    const hb = GM_getValue('hb', {}) || {}, now = Date.now();
    const alive = Object.keys(hb).filter(k => now - hb[k][0] < 2 * 60000).map(Number).sort((a, b) => a - b);
    if (alive[0] !== +slot) return;
    const al = GM_getValue('alerts', {}) || {};
    for (let i = 1; i <= SLOTS; i++) {
      const h = hb[i], age = h ? now - h[0] : Infinity;
      const st = !h ? '無資料' : age > 5 * 60000 ? `${Math.round(age / 60000)} 分鐘沒回報` : h[1];
      const ok = h && age <= 5 * 60000 && /✅/.test(h[1]);
      if (GM_getValue('hold' + i, 0)) { al[i] = { badSince: 0, sent: false }; continue; }
      const a = al[i] || (al[i] = { badSince: 0, sent: false });
      if (ok) {
        if (a.sent) notify(`✅ 第${i}組 ${DEFAULTS[i - 1][1]} 恢復掛機`, '已自動恢復正常', 3);
        al[i] = { badSince: 0, sent: false };
      } else {
        if (!a.badSince) a.badSince = now;
        if (!a.sent && now - a.badSince > 10 * 60000) {
          notify(`⚠ 第${i}組 ${DEFAULTS[i - 1][1]} 異常`, `狀態：${st}，已持續 ${Math.round((now - a.badSince) / 60000)} 分鐘。腳本會繼續自動重試；如果一直沒恢復，回到電腦點那個視窗的 ⟳。`, 4);
          a.sent = true;
        }
      }
    }
    GM_setValue('alerts', al);
  }, 60 * 1000);

  // ════════ v2.50：升級自動換圖／定期讀背包／遊戲改版偵測／視窗不見自動補開 ════════
  setInterval(() => {   // 升級自動換圖：等級到了你設的門檻，就把固定地圖改成指定的那張
    if (step !== 'done') return; const rules = GM_getValue('lvmap' + slot, []) || []; if (!rules.length) return;
    const lv = +(((document.querySelector('.mobile-id-stack small') || {}).textContent || '').match(/Lv\.(\d+)/) || [])[1]; if (!lv) return;
    const hit = rules.filter(r => !r.done && lv >= r.lv).sort((a, b) => b.lv - a.lv)[0]; if (!hit) return;
    GM_setValue('lvmap' + slot, rules.map(r => r.lv <= hit.lv ? { ...r, done: Date.now() } : r));
    const ac = GM_getValue('ac' + slot, null);
    if (ac != null && ZONE_AC[hit.map] != null && ac > ZONE_AC[hit.map]) { log(`⏫ 升到 Lv.${lv}，但防禦 ${ac} 沒達到「${hit.map}」的建議防禦 ${ZONE_AC[hit.map]}，沒有換圖`); notify(`⏫ 第${slot}組 ${acc.c} 升到 Lv.${lv}`, `原本要改掛「${hit.map}」，但防禦 ${ac} 不夠（建議 ${ZONE_AC[hit.map]}），所以沒換。`, 3); return; }
    GM_setValue('ab' + slot, null); GM_setValue('home' + slot, hit.map); GM_setValue('cmd' + slot, { t: Date.now(), map: hit.map });
    log(`⏫ 升到 Lv.${lv}，照規則改掛「${hit.map}」`); notify(`⏫ 第${slot}組 ${acc.c} 升到 Lv.${lv}`, `已照你設的規則改掛「${hit.map}」。`, 3);
  }, 60000);
  setInterval(() => {   // 每 2 小時重讀一次背包，給中控的物品總表／販售建議用
    if (step !== 'done') return; const b = GM_getValue('bag' + slot, null); if (b && Date.now() - b.t < 2 * 3600e3) return;
    const q = GM_getValue('cfgq' + slot, []) || []; if (!q.some(c => c.bag)) { q.push({ bag: 1 }); GM_setValue('cfgq' + slot, q); }
  }, 5 * 60000);
  _st(() => { try {   // 遊戲改版偵測：版本號變大就記一筆並推播，之後出問題好對照
    if (CONSOLE_ONLY || DEAD) return;
    const src = [...document.querySelectorAll('script[src],link[href]')].map(e => e.src || e.href).join(' ') + ' ' + (((document.body || {}).innerText || '').match(/(?:版本|ver(?:sion)?|v)\s*[.:：]?\s*\d+\.\d+\.\d+/gi) || []).join(' ');
    const vs = [...new Set(src.match(/\b\d+\.\d+\.\d{2,4}\b/g) || [])], cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
    const cand = vs.filter(v => /^3\./.test(v)).sort(cmp).pop(), prev = GM_getValue('gameVer', null);
    if (!cand) { if (!sessionStorage.getItem('pipiVerMiss')) { sessionStorage.setItem('pipiVerMiss', '1'); log('🆕 讀不到遊戲版本號（頁面上找到的數字：' + vs.slice(0, 6).join('、') + '）'); } return; }
    if (!prev) { GM_setValue('gameVer', { v: cand, t: Date.now() }); log('🆕 遊戲版本：' + cand); return; }
    if (cmp(cand, prev.v) > 0) { GM_setValue('gameVer', { v: cand, t: Date.now(), from: prev.v }); log(`🆕 遊戲改版：${prev.v} → ${cand}`); notify('🆕 皮皮天堂改版了', `${prev.v} → ${cand}。如果之後有哪一組卡住或按鈕按不到，跟這次改版有關的機會很高。`, 3); }
  } catch (e) {} }, 90000);
  let reSus = {};
  _si(() => { try {   // 視窗不見自動補開（要外掛安裝檔 3.1.0 以上才有 GM_openInTab）
    if (typeof GM_openInTab !== 'function' || !GM_getValue('autoOpen', false) || GM_getValue('paused', false) || DEAD) return;
    if (Date.now() - wokeAt < 4 * 60000) { reSus = {}; return; }   // 剛開、剛醒：先等別組回報，不急著補開
    const now = Date.now(), inv = {}; for (const k in URL_SLOT) inv[URL_SLOT[k]] = k;
    for (let i = 1; i <= SLOTS; i++) { if (String(i) === String(slot) || !inv[i]) continue;
      const ow = ownOf(i), st = GM_getValue('st' + i, null), seen = Math.max(ow ? ow.hb || 0 : 0, st ? st.t || 0 : 0);
      if (!seen || now - seen < 5 * 60000) { reSus[i] = 0; continue; }
      let lr = 0; try { lr = +localStorage.getItem('pipiReopen' + i) || 0; } catch (e) {}
      if (now - lr < 15 * 60000 || now - seen > 24 * 3600e3 || now - GM_getValue('reopen' + i, 0) < 15 * 60000) continue;
      if (!reSus[i]) { reSus[i] = now; continue; }   // 連續兩次都沒心跳才補開
      GM_setValue('reopen' + i, now); try { localStorage.setItem('pipiReopen' + i, now); } catch (e) {}
      GM_openInTab(`https://pipilineage.com/?clientVersion=3.4.766&reload=${inv[i]}#pipiAuto`, { active: false, insert: true });
      log(`🪟 第 ${i} 組的視窗 ${Math.round((now - seen) / 60000)} 分鐘沒心跳，自動補開一個新的`);
    } } catch (e) {} }, 60000 + Math.floor(Math.random() * 15000));

  // 外掛共用資料在這個視窗停住了（別組明明有心跳，這裡卻一直讀到舊的）：重整就會恢復，不然會用舊資料蓋掉紀錄、誤判別組
  let staleAt = 0;
  setInterval(() => { const now = Date.now(); let bad = false; for (let i = 1; i <= SLOTS; i++) { if (String(i) === String(slot)) continue; const a = GM_getValue('own' + i, null), b = lsOwn(i); if (b && now - b.hb < 15000 && (!a || now - a.hb > 90000)) bad = true; }
    if (!bad) { staleAt = 0; return; } if (!staleAt) { staleAt = now; return; } if (now - staleAt < 2 * 60000 || step !== 'done') return;
    if (now - (+sessionStorage.getItem('pipiStaleRl') || 0) < 30 * 60000) return; sessionStorage.setItem('pipiStaleRl', now); relogin('🔧 這個視窗讀不到別組的最新資料，重整恢復'); }, 10000);

  // ════════ 組隊：隊長到「社交 → 隊伍設定」按好友名單邀請其他 4 隻；隊員到同一個視窗按「接受邀請」；全部退出＝各自按「離開目前隊伍」 ════════
  let partyBusy = false, ptyN = 0, ptyM = null;
  const ptyBtn = re => [...document.querySelectorAll('button')].find(b => visible(b) && re.test((b.innerText || '').trim()));
  const ptyMem = () => { try { const e = [...document.querySelectorAll('#gameScreen *, .game-wrap *')].find(x => x.children.length === 0 && /隊伍\s*\d+\s*\/\s*\d+/.test(x.textContent || '')); if (!e) return null;
      let r = e; for (let k = 0; k < 4 && r.parentElement && !/[♛➶]/.test(r.innerText || ''); k++) r = r.parentElement;
      const tx = r.innerText || '', mem = [], lines = tx.split('\n').map(l => l.trim()).filter(Boolean); let lead = 0;
      lines.forEach((ln, j) => { const nm = ln.replace(/[♛➶✧★☆\s]/g, ''); if (!nm) return; const k = DEFAULTS.findIndex(d => nm.startsWith(d[1].slice(0, 4)) || nm.startsWith(d[1].replace(/^大嶼山/, ''))); if (k < 0 || mem.includes(k + 1)) return; mem.push(k + 1); if (/♛/.test(ln) || /^♛$/.test(lines[j - 1] || '')) lead = k + 1; });
      if (!mem.length) GM_setValue('ptyDbg' + slot, { t: Date.now(), tx: tx.slice(0, 300) });   // 讀不到隊員名字：留一份畫面文字給我查
      return { mem, lead }; } catch (e) { return null; } };
  const ptyHud = () => { const e = [...document.querySelectorAll('#gameScreen *, .game-wrap *')].find(x => x.children.length === 0 && /隊伍\s*\d+\s*\/\s*\d+/.test(x.textContent || '')); const m = e && e.textContent.match(/(\d+)\s*\/\s*\d+/); return m ? +m[1] : 0; };
  _si(() => { try { if (!CONSOLE_ONLY && !DEAD && document.querySelector('button.mobile-ats')) { ptyN = ptyHud(); ptyM = ptyN ? ptyMem() : null; } } catch (e) {} }, 8000);
  async function ptyOpen(which) { const w = ms => new Promise(r => _st(r, ms)); closePopups(); await w(500);
    const re = which === 'friend' ? /^好友設定$/ : /^隊伍設定$/, ok = () => (which === 'friend' ? /好友名單/ : /隊伍管理/).test(document.body.innerText || '');
    if (ok()) return true;
    for (let k = 0; k < 3; k++) {   // 「社交」是開關：選單開著再按會關掉，所以先看選單項目在不在
      let pb = ptyBtn(re);
      if (!pb) { const sb = [...document.querySelectorAll('button,a,div')].find(b => visible(b) && b.children.length < 4 && (b.innerText || '').trim() === '社交'); if (!sb) return false; sb.click(); await w(1400); pb = ptyBtn(re); }
      if (pb) { pb.click(); await w(1600); if (ok()) return true; }
    }
    return ok(); }
  const ptyClose = () => { closePopups(); const b = ptyBtn(/^〔?關閉〕?$/); if (b) b.click(); };
  async function ptyDo(op) {
    if (partyBusy) return; partyBusy = true; const w = ms => new Promise(r => _st(r, ms)), mine = DEFAULTS.map(d => d[1]);
    const acceptLoop = async () => { for (let k = 0; k < 18 && !ptyHud(); k++) {
        if (await ptyOpen()) { const ab = ptyBtn(/接受邀請/), who = ((document.body.innerText || '').match(/「(.+?)\s*[（(]Lv/) || [])[1] || '';
          if (ab && mine.includes(who.trim())) { ab.click(); await w(1200); log('👥 已接受「' + who + '」的組隊邀請'); ptyClose(); return; }
          if (ab) log('👥 收到不是自己角色的組隊邀請（' + who + '），沒有接受'); }
        ptyClose(); await w(6000); } };
    const leaveNow = async () => { if (!await ptyOpen()) { log('⚠ 組隊：打不開隊伍視窗'); return; } const lb = ptyBtn(/離開目前隊伍/); if (!lb) { log('👥 本來就不在隊伍裡'); return; } lb.click(); await w(1300); const y = ptyBtn(/^(確定|確認|是)$/); if (y) { y.click(); await w(1000); } log('👥 已離開隊伍'); };
    try {
      if (op === 'friends') {
        if (!await ptyOpen('friend')) log('⚠ 加好友：打不開好友視窗');
        else { const T0 = document.body.innerText || '', li = T0.indexOf('好友名單 ('), have = li >= 0 ? T0.slice(li, li + 1200) : '', need = mine.filter(n => n !== acc.c && !have.includes(n)), done = [];
          for (const n of need) { const inp = [...document.querySelectorAll('input')].find(x => visible(x) && /角色名稱/.test(x.placeholder || '')), go = ptyBtn(/^加入好友$/); if (!inp || !go) break;
            const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(inp, n); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); await w(300); go.click(); await w(1500); done.push(n); }
          const T1 = document.body.innerText || '', l1 = T1.indexOf('好友名單 ('), now = l1 >= 0 ? T1.slice(l1, l1 + 1200) : '', ok = mine.filter(n => n !== acc.c && now.includes(n));
          GM_setValue('friends' + slot, { t: Date.now(), list: ok }); log(need.length ? `🤝 加好友：送出 ${done.length} 個，名單裡現在有 ${ok.length}/4 隻（${ok.map(x => x.replace(/^大嶼山/, '')).join('、')}）` : '🤝 其他 4 隻本來就都是好友'); }
      } else if (op === 'leave') { await leaveNow();
      } else if (op === 'rejoin') { log('👥 我在別的隊伍，先退出再加入主隊'); await leaveNow(); ptyClose(); await w(1500); await acceptLoop();
      } else if (op === 'form') {
        for (let round = 0; round < 5; round++) {
          if (!await ptyOpen()) { log('⚠ 組隊：打不開隊伍視窗'); break; }
          { const Tl = document.body.innerText || '', mL = Tl.match(/隊長[：:]\s*♛?\s*(大嶼山\S+)/), realL = mL ? DEFAULTS.findIndex(d => d[1] === mL[1].trim()) + 1 : 0;
            if (realL && realL !== +slot) { log(`👥 真正的隊長是 ${DEFAULTS[realL - 1][1]}（我不是隊長，不能邀請），改請它邀請`); GM_setValue('ptyLeadReal', { slot: realL, t: Date.now() }); GM_setValue('ptyq' + realL, { op: 'form', t: Date.now() }); break; } }
          const T = document.body.innerText || '', li = T.indexOf('目前隊員名單'), lj = ['隊友自動補血', '離開目前隊伍', '【邀請'].map(k => T.indexOf(k, li)).filter(x => x > li).sort((a, b) => a - b)[0], mem = li >= 0 ? T.slice(li, lj || li + 400) : '', need = mine.filter(n => n !== acc.c && !mem.includes(n));
          if (!need.length) { GM_setValue('ptyReal', { t: Date.now(), lead: +slot, mem: [1, 2, 3, 4, 5] }); log('👥 組隊完成：5 隻都在隊伍裡'); break; }
          let sent = 0; for (const n of need) { const b = [...document.querySelectorAll('button,[role=button],a,div,span')].filter(x => visible(x) && x.children.length < 3).find(x => (x.innerText || x.textContent || '').replace(/[\s+＋]/g, '') === n); if (b) { b.click(); sent++; await w(1500); continue; }
            const inp = [...document.querySelectorAll('input')].find(x => visible(x) && /角色名稱/.test(x.placeholder || '')), go = ptyBtn(/^發送邀請$/);   // 不在好友名單：用名字邀請
            if (inp && go) { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(inp, n); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); await w(300); go.click(); sent++; await w(1500); } }
          log(`👥 組隊第 ${round + 1} 輪：還缺 ${need.join('、')}，送出 ${sent} 個邀請`); ptyClose(); if (round < 4) await w(20000);
        }
      } else if (op === 'accept') { await acceptLoop();
      }
    } catch (e) { log('⚠ 組隊失敗：' + e.message); }
    ptyClose(); ptyN = ptyHud(); partyBusy = false;
  }
  setInterval(() => {   // 好友名單少於 4 隻：每天自動補加一次
    if (step !== 'done' || partyBusy) return; const f = GM_getValue('friends' + slot, null);
    if ((f && f.list && f.list.length >= 4) || Date.now() - GM_getValue('friendTry' + slot, 0) < 24 * 3600e3 || GM_getValue('ptyq' + slot, null)) return;
    GM_setValue('friendTry' + slot, Date.now()); GM_setValue('ptyq' + slot, { op: 'friends', t: Date.now() });
  }, 5 * 60000);
  _si(() => { try {   // 隨時自動接受「自己這 5 隻」發來的組隊邀請（遊戲畫面上的彈窗或隊伍視窗都算）
    if (CONSOLE_ONLY || DEAD || PAUSE === 'script') return;
    const mine = DEFAULTS.map(d => d[1]).filter(n => n !== acc.c);
    for (const b of document.querySelectorAll('button')) { const t = (b.innerText || '').trim(); if (!/^(✓\s*)?接受(邀請)?$/.test(t) || !visible(b)) continue;
      let r = b.parentElement, tx = ''; for (let k = 0; k < 6 && r; k++, r = r.parentElement) { tx = r.innerText || ''; if (/邀請/.test(tx) && mine.some(n => tx.includes(n))) break; }
      if (!/組隊|隊伍/.test(tx) || !/邀請/.test(tx)) continue;
      const who = mine.find(n => tx.includes(n)); if (!who) continue;
      if (Date.now() - (window.__pipiAcc || 0) < 4000) return; window.__pipiAcc = Date.now();
      b.click(); log('👥 自動接受「' + who + '」的組隊邀請'); return; }
  } catch (e) {} }, 2000);
  setInterval(() => {   // 中控下的組隊／退隊指令
    const q = GM_getValue('ptyq' + slot, null); if (!q || partyBusy || step !== 'done') return;
    if (Date.now() - q.t > 5 * 60000) { GM_setValue('ptyq' + slot, null); return; }
    if (whBusy || cfgBusy || supplyBusy || petBusy || cmdBusy || (typeof sellBusy !== 'undefined' && sellBusy)) return;
    GM_setValue('ptyq' + slot, null); ptyDo(q.op);
  }, 3000);
  setInterval(() => {   // 隊伍檢查：在線、編號最小的那組負責，每分鐘看一次 5 隻是不是在「同一隊」，不是就修
    if (!GM_getValue('ptyAuto', false) || step !== 'done') return;
    const hb = GM_getValue('hb', {}) || {}, now = Date.now(), alive = Object.keys(hb).filter(k => now - hb[k][0] < 2 * 60000 && /✅/.test(hb[k][1])).map(Number).sort((a, b) => a - b);
    if (alive[0] !== +slot || alive.length < 2) return;
    if (alive.some(i => { const st = GM_getValue('st' + i, null); return !st || now - st.t > 40000; })) return;   // 資料不新就先不判斷
    const P = ptyPlan(alive), bad = GM_getValue('ptyBad', 0);
    GM_setValue('ptyChk', { t: now, ok: P.together, n: P.main ? P.main.mem.length : 0, of: alive.length });
    if (P.together) { if (bad) GM_setValue('ptyBad', 0); return; }
    if (!bad) GM_setValue('ptyBad', now);
    if (Object.keys(P.ops).some(i => GM_getValue('ptyq' + i, null)) || now - GM_getValue('ptyTry', 0) < 3 * 60000) return;
    GM_setValue('ptyTry', now);
    log(`👥 隊伍檢查：主隊 ${P.main ? P.main.mem.length : 0}/${alive.length} 人，隊長 ${DEFAULTS[P.lead - 1][1]}；${Object.keys(P.ops).filter(i => +i !== P.lead).map(i => DEFAULTS[i - 1][1].replace(/^大嶼山/, '') + (P.ops[i] === 'rejoin' ? '（先退別隊）' : '')).join('、')} 要加入`);
    if (GM_getValue('ptySame', true)) { const z = (GM_getValue('st' + P.lead, null) || {}).zone; if (z && ZONE_AC[z] != null) Object.keys(P.ops).forEach(i => { if (+i === P.lead) return; const st = GM_getValue('st' + i, null); const hm = GM_getValue('home' + i, ''); if (st && st.zone !== z && (!hm || hm === z)) GM_setValue('cmd' + i, { t: now, map: z }); }); }   // 有自己固定地圖的隊員不跟、也不改它的固定地圖
    Object.keys(P.ops).forEach(i => GM_setValue('ptyq' + i, { op: P.ops[i], t: now }));
  }, 60000);

  { let g0 = -1, t0 = 0;
    _si(() => { try { if (CONSOLE_ONLY || DEAD) return; const e = document.querySelector('.mobile-gold b'); if (!e) return; const g = num(e.textContent); if (!g && g !== 0) return;
      if (g0 >= 0 && g0 - g >= 50000 && Date.now() - t0 < 120000 && Date.now() - sandBoughtAt > 90000) { const d = g0 - g; log(`💸 天幣一次少了 ${d.toLocaleString()}（${g0.toLocaleString()} → ${g.toLocaleString()}）`); notify(`💸 第${slot}組 ${acc.c} 天幣一次少了 ${d.toLocaleString()}`, `${g0.toLocaleString()} → ${g.toLocaleString()}。如果不是你自己買的東西，請馬上檢查帳號。`, 5); }
      g0 = g; t0 = Date.now(); } catch (e) {} }, 20000); }

  setInterval(() => {
    const hb = GM_getValue('hb', {}) || {}, now = Date.now(), alive = Object.keys(hb).filter(k => now - hb[k][0] < 2 * 60000).map(Number).sort((a, b) => a - b); if (alive[0] !== +slot) return;
    const dkOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), d = new Date(), today = dkOf(d), yd = dkOf(new Date(now - 864e5));
    const sumDay = k => { let net = 0, dth = 0; const ups = []; for (let i = 1; i <= SLOTS; i++) { const r = (GM_getValue('day' + i, {}) || {})[k]; if (!r) continue; net += (r.g1 || 0) - (r.g0 || 0) + (r.man != null ? r.man : manualOf(i, ...dayRange(k))); dth += r.d || 0; if (r.lv1 > r.lv0) ups.push(`${DEFAULTS[i - 1][1].replace(/^大嶼山/, '')} ${r.lv0}→${r.lv1}`); } return { net, dth, ups }; };
    if (d.getHours() >= 8 && GM_getValue('morningSent', '') !== today) { GM_setValue('morningSent', today); const y = sumDay(yd);
      notify(`🧾 昨天（${+yd.slice(5, 7)}/${+yd.slice(8)}）淨賺 ${y.net >= 0 ? '+' : ''}${y.net.toLocaleString()} 天幣`, `${y.ups.length ? '升級：' + y.ups.join('、') + '。' : '沒有角色升級。'}${y.dth ? '死亡 ' + y.dth + ' 次。' : '沒有死亡。'}${(() => { const t1 = new Date(new Date().setHours(0, 0, 0, 0)).getTime(), R = (GM_getValue('rareLog', []) || []).filter(r => r[0] >= t1 - 864e5 && r[0] < t1); return R.length ? '稀有掉落：' + R.slice(-5).map(r => DEFAULTS[r[1] - 1][1].replace(/^大嶼山/, '') + ' ' + r[2] + '×' + r[3]).join('、') + '。' : ''; })()}${(() => { let bi = 0, bg = -1e15; for (let i = 1; i <= SLOTS; i++) { const r = (GM_getValue('day' + i, {}) || {})[yd]; if (!r) continue; const g = (r.g1 || 0) - (r.g0 || 0); if (g > bg) { bg = g; bi = i; } } return bi ? '最會賺：' + DEFAULTS[bi - 1][1].replace(/^大嶼山/, '') + '（' + (bg >= 0 ? '+' : '') + bg.toLocaleString() + '）。' : ''; })()}${morn9(yd)}詳細看中控「今天」。`, 4); }
    if (d.getHours() >= 8) {
      const span = (from, to) => { let net = 0, dth = 0, mins = 0; const ups = {}, zs = {}; for (let t = from; t < to; t += 864e5) { const kk = dkOf(new Date(t)); for (let i = 1; i <= SLOTS; i++) { const r = (GM_getValue('day' + i, {}) || {})[kk]; if (!r) continue; net += (r.g1 || 0) - (r.g0 || 0) + (r.man != null ? r.man : manualOf(i, ...dayRange(kk))); dth += r.d || 0; mins += r.m || 0; const nm = DEFAULTS[i - 1][1].replace(/^大嶼山/, ''); if (!ups[nm]) ups[nm] = [r.lv0, r.lv1]; else ups[nm][1] = r.lv1; } }
        for (let i = 1; i <= SLOTS; i++) { const e = earnBy(i, from); for (const z in e) { const o = zs[z] || (zs[z] = { ms: 0, g: 0 }); o.ms += e[z].ms; o.g += e[z].gold; } }
        const best = Object.entries(zs).filter(([, o]) => o.ms >= 3600e3).sort((a, b) => b[1].g / b[1].ms - a[1].g / a[1].ms)[0];
        const up = Object.entries(ups).filter(([, v]) => v[1] > v[0]).map(([n, v]) => `${n} ${v[0]}→${v[1]}`);
        return `淨賺 ${net >= 0 ? '+' : ''}${net.toLocaleString()}，共掛 ${Math.round(mins / 60)} 小時。${up.length ? '升級：' + up.join('、') + '。' : '沒有角色升級。'}${dth ? '死亡 ' + dth + ' 次。' : ''}${best ? '最賺的圖：' + best[0] + '（每隻每小時約 ' + Math.round(best[1].g / (best[1].ms / 3600e3)).toLocaleString() + '）。' : ''}`; };
      const t0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      if (d.getDay() === 1 && GM_getValue('weekSent', '') !== today) { GM_setValue('weekSent', today); notify('📊 上週報表（' + dkOf(new Date(t0 - 7 * 864e5)).slice(5) + '～' + dkOf(new Date(t0 - 864e5)).slice(5) + '）', span(t0 - 7 * 864e5, t0), 3); }
      if (d.getDate() === 1 && GM_getValue('monthSent', '') !== today) { GM_setValue('monthSent', today); const m0 = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(); notify('📅 上個月報表（' + (new Date(m0).getMonth() + 1) + ' 月）', span(m0, t0) + '（90 天內的每日結算才算得到）', 3); }
    }
    const goal = +GM_getValue('goal', 0); if (goal > 0 && GM_getValue('goalHit', '') !== today) { const t = sumDay(today); if (t.net >= goal) { GM_setValue('goalHit', today); notify(`🎯 今天的目標達成了`, `5 組合計淨賺 ${t.net.toLocaleString()}，目標 ${goal.toLocaleString()}。`, 3); } }
  }, 5 * 60000);

  // ════════ 定時重整 ════════
  const jitter = (+slot - 1) * 60 * 1000;
  const due = started + (+GM_getValue('reloadH', 0) || (GM_getValue('ptyAuto', false) ? 3 : RELOAD_HOURS)) * 3600 * 1000 + jitter;
  let dueAt = due, postponed = 0;
  const checkReload = () => {
    const now = Date.now(); if (now < dueAt) return;
    if (GM_getValue('smartRl', true) !== false && now - started < 12 * 3600e3 && step === 'done' && !PAUSE && !DEAD && /✅/.test(stateOf()) && ST.ev.some(e => now - e[0] < 5 * 60000 && /^(gold|loot|exp)$/.test(e[1]))) {
      dueAt = now + 3600e3; postponed++; if (postponed === 1) log('⏰ 重整時間到，但掛機正常，先不重整（之後每小時再看一次，最多撐 12 小時）'); return; }
    relogin(postponed ? `⏰ 延後 ${postponed} 次後重整${now - started >= 12 * 3600e3 ? '（已經連續 12 小時）' : '（掛機看起來不正常）'}` : '⏰ 時間到，定時重整');
  };
  setInterval(checkReload, 20000);
  document.addEventListener('visibilitychange', checkReload);

  // ════════ 自動匯出紀錄（只有第 1 組分頁負責，避免重複下載）════════
  if (slot === '1') {
    setInterval(() => {
      const last = GM_getValue('lastExport', 0);
      if (Date.now() - last >= EXPORT_HOURS * 3600 * 1000) {
        GM_setValue('lastExport', Date.now());
        exportLog();
        log('📄 自動匯出紀錄');
      }
    }, 60 * 1000);
  }
  // ════════ 快速打開「自動販賣」清單（賣出無法恢復，所以加入／刪除的最後確認仍由你在遊戲畫面上按）════════
  async function openSell() {
    const wait = ms => new Promise(r => _st(r, ms));
    closePopups(); await wait(400);
    const b = [...document.querySelectorAll('button')].find(x => visible(x) && /掛機設定/.test(x.innerText || '')); if (!b) return;
    b.click(); await wait(1200);
    const cats = document.querySelector('.er-rs-cats'); if (!cats) return;
    const t = [...cats.querySelectorAll('button')].find(x => (x.innerText || '').trim() === '自動販賣'); if (t) t.click();
    document.getElementById('pipiMenu').style.display = 'none';
  }
  // ════════ 交易所行情（只看不買賣）：由活著、編號最小的視窗每 3 小時讀一次，或中控按「立即更新」 ════════
  let mktBusy = false;
  async function scanMarket() {
    if (mktBusy) return; mktBusy = true; const wait = ms => new Promise(r => _st(r, ms));
    try {
      closePopups(); await wait(400);
      const more = [...document.querySelectorAll('button')].find(b => visible(b) && (b.innerText || '').replace(/\s+/g, '') === '更多'); if (!more) throw new Error('找不到「更多」');
      more.click(); await wait(800);
      const ex = [...document.querySelectorAll('button,a,div,li')].find(b => visible(b) && b.children.length < 3 && (b.innerText || '').trim() === '交易所'); if (!ex) throw new Error('找不到「交易所」');
      ex.click(); await wait(2200);
      const h = [...document.querySelectorAll('*')].find(x => x.children.length === 0 && (x.textContent || '').trim() === '皮皮交易所'); let d = h; while (d && d.tagName !== 'DIALOG') d = d.parentElement; if (!d) throw new Error('交易所沒打開');
      // 交易所的名稱不寫祝福／詛咒，但圖示跟背包一樣會帶記號 → 一筆一筆看圖示，名稱前面補「祝福的／詛咒的」；看不出一筆一筆的框就退回整頁文字（不分種類）
      let toned = 0;
      const parse = t => { const all = mktParse(t), nAll = Object.values(all).reduce((s, a) => s + a.length, 0), o = {}; let got = 0, nb = 0, nc = 0;
        try { d.querySelectorAll('button').forEach(b => { if ((b.innerText || '').trim() !== 'ⓘ 說明') return; let c = b.parentElement, r = null;
            for (let k = 0; k < 6 && c && c !== d; k++, c = c.parentElement) { const x = mktParse('\n' + (c.innerText || '') + '\n'), m = Object.values(x).reduce((s, a) => s + a.length, 0); if (m === 1) { r = x; break; } if (m > 1) break; }
            if (!r) return; for (let k = 0, q = c.parentElement; k < 4 && q && q !== d; k++, q = q.parentElement) { const m = Object.values(mktParse('\n' + (q.innerText || '') + '\n')).reduce((s, a) => s + a.length, 0); if (m === 1) c = q; else break; }   // 往外擴到「還是只有這一筆」的最大框，圖示才會包進來
            const n = Object.keys(r)[0], tn = toneOf(c); if (tn === 'b') nb++; else if (tn === 'c') nc++;
            const nn = (tn === 'b' && !/祝福/.test(n) ? '祝福的' : tn === 'c' && !/詛咒/.test(n) ? '詛咒的' : '') + n; (o[nn] || (o[nn] = [])).push(r[n][0]); got++;
}); } catch (e) {}
        if (nAll && got >= nAll * 0.9) { toned += nb + nc; return o; } return all; };
      const tab = n => [...d.querySelectorAll('button')].find(b => (b.innerText || '').trim() === n);
      const sort = v => { const sl = [...d.querySelectorAll('select')].find(s => [...s.options].some(o => /單價/.test(o.text))); if (sl) { const o = [...sl.options].find(o => o.text.includes(v)); if (o && sl.value !== o.value) { sl.value = o.value; sl.dispatchEvent(new Event('change', { bubbles: true })); } } };
      tab('其他玩家的出售商品') && tab('其他玩家的出售商品').click(); await wait(1500); sort('低到高'); await wait(1200);
      const S = parse(d.innerText);
      tab('其他玩家的收購委託') && tab('其他玩家的收購委託').click(); await wait(1500); sort('高到低'); await wait(1200);
      const B = parse(d.innerText);
      const { sell, buy, list, blist } = mktPack(S, B);
      if (!Object.keys(sell).length && !Object.keys(buy).length) throw new Error('沒讀到任何商品');
      GM_setValue('mktDbg', { t: Date.now(), toned });
      _st(() => pxCheck(GM_getValue('market', null)), 500);
      const M0 = GM_getValue('market', null);
      GM_setValue('market', { t: Date.now(), by: acc.c, v: 2, tone: toned, sell, buy, list, blist, ns: Object.keys(sell).length, nb: Object.keys(buy).length });
      try { const H = GM_getValue('mktHist', {}) || {}, d = new Date(), dk = (d.getMonth() + 1) + '/' + d.getDate(); new Set([...Object.keys(sell), ...Object.keys(buy)]).forEach(n => { const a = H[n] || (H[n] = []), row = [dk, sell[n] ? sell[n][0] : 0, buy[n] ? buy[n][0] : 0], lo = (x, y) => x && y ? Math.min(x, y) : x || y || 0; if (a.length && a[a.length - 1][0] === dk) a[a.length - 1] = [dk, lo(a[a.length - 1][1], row[1]), lo(a[a.length - 1][2], row[2])]; else a.push(row); /* 同一天讀好幾次：留當天最低的 */ if (a.length > 14) a.splice(0, a.length - 14); }); GM_setValue('mktHist', H); } catch (e) {}
      dealAfter(M0, GM_getValue('market', null));
      log(`🏪 交易所行情更新：出售 ${Object.keys(sell).length} 種、收購 ${Object.keys(buy).length} 種`);
      const x = [...d.querySelectorAll('button')].find(b => (b.innerText || '').trim() === '×'); if (x) x.click(); else closePopups();
    } catch (e) { log('⚠ 交易所行情沒讀到：' + e.message); closePopups(); }
    mktBusy = false;
  }
  setInterval(() => { if (CONSOLE_ONLY || DEAD || PAUSE || step !== 'done' || mktBusy || whBusy || supplyBusy || cmdBusy || cfgBusy || petBusy) return;
    const hb = GM_getValue('hb', {}) || {}, now = Date.now(), alive = Object.keys(hb).filter(k => now - hb[k][0] < 2 * 60000).map(Number).sort((a, b) => a - b); if (alive[0] !== +slot) return;
    const M = GM_getValue('market', null), q = GM_getValue('mktq', 0);
    if ((q && (!M || M.t < q)) || !M || now - M.t > 3600e3) { if (now - (scanMarket.last || 0) < 10 * 60000) return; scanMarket.last = now; scanMarket(); } }, 60000);
  // ════════ 藥水／箭用量：每 30 分鐘數一次背包裡的紅色藥水和銀箭，算每小時用多少，拿來自動調補給量 ════════
  const POT = ['紅色藥水', '銀箭'];
  async function samplePot() {
    const wait = ms => new Promise(r => _st(r, ms)); let tiles = document.querySelectorAll('button.bag-tile'), opened = false;
    if (!tiles.length) { closePopups(); await wait(300); const bb = [...document.querySelectorAll('button,a,div')].find(b => visible(b) && b.children.length < 4 && (b.innerText || '').trim() === '背包'); if (!bb) return; bb.click(); opened = true; await wait(1300); tiles = document.querySelectorAll('button.bag-tile'); }
    const c = {}; tiles.forEach(t => { const n = t.dataset.itemKey || t.title; if (!POT.includes(n)) return; c[n] = (c[n] || 0) + (num(((t.getAttribute('aria-label') || '').match(/數量\s*([\d,]+)/) || [])[1]) || 1); });
    if (opened) closePopups();
    if (!tiles.length) return;
    const P = GM_getValue('pot' + slot, []) || []; P.push([Date.now(), c[POT[0]] || 0, c[POT[1]] || 0]); GM_setValue('pot' + slot, P.filter(x => Date.now() - x[0] < 2 * 864e5));
  }
  setInterval(() => { if (CONSOLE_ONLY || DEAD || PAUSE || step !== 'done' || mktBusy || whBusy || supplyBusy || cmdBusy || cfgBusy || petBusy || (typeof ruiBusy !== 'undefined' && ruiBusy)) return;
    const P = GM_getValue('pot' + slot, []) || []; if (P.length && Date.now() - P[P.length - 1][0] < 30 * 60000) return; samplePot().catch(() => {}); }, 90000);
  function potRate(sl, k) {   // 每小時用掉幾個（只算減少的部分；補貨造成的增加不算），至少要 3 小時的資料
    const P = (GM_getValue('pot' + sl, []) || []).filter(x => Date.now() - x[0] < 864e5); if (P.length < 4 || P[P.length - 1][0] - P[0][0] < 3 * 3600e3) return null;
    let used = 0; for (let j = 1; j < P.length; j++) { const d = P[j - 1][k] - P[j][k]; if (d > 0) used += d; } return used / ((P[P.length - 1][0] - P[0][0]) / 3600e3); }
  // ════════ 批次製作：中控排好的工作（craftq<n>）：倉庫領材料 → 去村莊找 NPC → 中間材料先做 → 做成品 → 回去掛機 ════════
  let craftBusy = false;
  async function craftRun(J) {
    const wait = ms => new Promise(r => _st(r, ms)), btn = (re, root) => [...(root || document).querySelectorAll('button')].find(b => visible(b) && re.test((b.innerText || '').trim()));
    const leafIs = (el, t) => [...el.querySelectorAll('*')].some(e => e.children.length === 0 && (e.textContent || '').trim() === t) || (el.innerText || '').trim().split('\n')[0].trim() === t;
    const res = []; const toTown = async town => {
      closePopups(); await wait(400);
      if (!leaf(/安全區休息中/)) { const rb = [...document.querySelectorAll('button.mobile-return-town')].find(visible) || btn(/^回村$/); if (rb) { rb.click(); await wait(4500); } const c = btn(/繼續我的冒險/); if (c) { c.click(); await wait(1200); } }
      const p = document.querySelector('section.zone-panel'); const tb = p && p.querySelector('[data-zone-tab=village]'); if (tb) { tb.click(); await wait(600); }
      const it = p && [...p.querySelectorAll('.zone-item')][0]; if (!it) throw new Error('打不開傳送清單'); it.click(); await wait(1800);
      const b = [...document.querySelectorAll('button')].find(x => visible(x) && (x.innerText || '').trim() === town); if (!b) throw new Error('傳送清單裡沒有「' + town + '」');
      b.click(); await wait(4500); const c = btn(/繼續我的冒險/); if (c) { c.click(); await wait(1000); } closePopups(); await wait(500); };
    const openNpc = async npc => { closePopups(); await wait(400); const nb = document.querySelector('button.mobile-find-npc'); if (!nb) throw new Error('找不到「找尋NPC」'); nb.click(); await wait(1500);
      const row = [...document.querySelectorAll('button.er-rs-npc-row')].find(b => (b.getAttribute('aria-label') || b.innerText || '').trim().startsWith(npc + ' ·') || (b.getAttribute('aria-label') || '').trim() === npc); if (!row) throw new Error('這個村莊找不到 NPC「' + npc + '」'); row.click(); await wait(2600); };
    try {
      GM_setValue('hold' + slot, 1); log(`🛠 批次製作開始：${J.name} ×${J.qty}`);
      // 1) 倉庫領材料
      const W = Object.entries(J.take || {}).filter(([, n]) => n > 0);
      if (W.length) {
        await toTown(J.steps[0][0]); closePopups(); await wait(400); { const nb = document.querySelector('button.mobile-find-npc'); if (nb) nb.click(); await wait(1500); const row = [...document.querySelectorAll('button.er-rs-npc-row')].find(b => /倉庫/.test(b.innerText || b.getAttribute('aria-label') || '') && !/旅館|血盟/.test(b.innerText || b.getAttribute('aria-label') || '')); if (!row) throw new Error('這個村莊找不到倉庫 NPC'); row.click(); await wait(2500); }
        
        const main = [...document.querySelectorAll('.er-whs-main')].find(visible); if (!main) throw new Error('倉庫對話沒打開');
        const tk = btn(/^取回物品$/, main); if (!tk) throw new Error('找不到「取回物品」'); tk.click(); await wait(2000);
        const d = [...document.querySelectorAll('section.er-wh2')].find(visible); if (!d) throw new Error('領出畫面沒打開');
        const lt = btn(/^領出$/, d); if (lt && lt.getAttribute('aria-pressed') !== 'true') { lt.click(); await wait(1000); } const al = btn(/^全部$/, d); if (al) { al.click(); await wait(600); }
        const got = [];
        for (const [n, q] of W) { const item = [...d.querySelectorAll('.er-wh2-item')].find(b => ((b.querySelector('.er-wh2-name') || b).textContent || '').trim().split('\n')[0].trim() === n); if (!item) throw new Error('倉庫裡找不到「' + n + '」');
          const before = new Set(d.querySelectorAll('input[type=number]')); if (item.getAttribute('aria-pressed') !== 'true') { item.click(); await wait(600); }
          const inp = [...d.querySelectorAll('input[type=number]')].find(x => !before.has(x) && visible(x)) || (item.parentElement && item.parentElement.querySelector('input[type=number]')); if (!inp) throw new Error('「' + n + '」沒有數量欄');
          const v = Math.min(q, +inp.max || q); setVal(inp, String(v)); inp.dispatchEvent(new Event('blur', { bubbles: true })); await wait(300); got.push(n + ' ×' + v); }
        const ok = [...d.querySelectorAll('button.er-wh2-ok')].find(visible) || btn(/^確認領出$/, d); if (!ok) throw new Error('找不到「確認領出」'); ok.click(); await wait(3000); closePopups(); await wait(600);
        ev('spend', '倉庫領出', W.length * 30); res.push('倉庫領出：' + got.join('、')); log('📦 製作用材料領出：' + got.join('、'));
        const wi = GM_getValue('whInv' + slot, null); if (wi && wi.items) { for (const [n, q] of W) wi.items[n] = Math.max(0, num(wi.items[n]) - q); GM_setValue('whInv' + slot, wi); }
      }
      // 2) 依序做（中間材料先）
      let here = '';
      for (const [town, npc, name, b, ws] of J.steps) {
        if (town !== here) { await toTown(town); here = town; }
        await openNpc(npc);
        if (ws) {
          const r = [...document.querySelectorAll('button.nf-recipe')].find(x => visible(x) && leafIs(x, name)); if (!r) throw new Error(npc + ' 的工坊裡找不到「' + name + '」'); r.click(); await wait(1500);
          const box = [...document.querySelectorAll('*')].filter(x => visible(x) && /返回製作清單/.test(x.innerText || '') && /本次製作/.test(x.innerText || '')).sort((a, c) => a.innerText.length - c.innerText.length)[0]; if (!box) throw new Error('工坊沒打開「' + name + '」');
          const inp = [...box.querySelectorAll('input[type=number],input')].find(x => visible(x) && x.type !== 'checkbox' && /^\d+$/.test(x.value)); if (inp) { setVal(inp, String(b)); inp.dispatchEvent(new Event('blur', { bubbles: true })); await wait(500); }
          const sub = [...box.querySelectorAll('button.nf-submit')].find(visible) || btn(/^製作/, box); if (!sub || sub.disabled) throw new Error(`「${name}」材料不夠（${(box.innerText.match(/本次製作[^\n]*/) || [''])[0]}）`);
          if (!new RegExp(name + '\\s*×\\s*' + b * 1).test(box.innerText) && inp) log(`⚠ 工坊批量可能沒設成 ${b}：${(box.innerText.match(/本次製作[^\n]*/) || [''])[0]}`);
          sub.click(); await wait(3000);
          const m = (box.innerText.match(/(鍛造成功|製作成功|失敗)[^\n]*/) || [''])[0]; res.push(m || `${name} ×${b}（沒看到結果訊息）`); log('🛠 ' + (m || `已送出 ${name} ×${b}`));
          const bk = btn(/返回製作清單/); if (bk) { bk.click(); await wait(800); }
        } else {
          const it = [...document.querySelectorAll('button.bg-craft-item')].find(x => visible(x) && leafIs(x, name)); if (!it) throw new Error(npc + ' 這裡找不到「' + name + '」'); it.click(); await wait(1500);
          const sec = [...document.querySelectorAll('section.er3420-craft')].find(visible); const inp = sec && sec.querySelector('input.cbt-input');
          if (inp) { setVal(inp, String(b)); inp.dispatchEvent(new Event('blur', { bubbles: true })); await wait(500); }
          const sub = sec && sec.querySelector('.cbt-submit'); if (!sub || sub.disabled) throw new Error(`「${name}」材料不夠：${sec ? [...sec.querySelectorAll('li.cbt-short')].map(l => l.innerText.replace(/\s+/g, ' ')).join('、') : ''}`);
          sub.click(); await wait(3000); res.push(`${name} ×${b}`); log(`🛠 已製作 ${name} ×${b}`);
          const bk = sec && [...sec.querySelectorAll('button.er3420-craft')].find(x => (x.innerText || '').trim() === '返回'); if (bk) { bk.click(); await wait(700); }
        }
        closePopups(); await wait(500);
      }
      J.st = 'done'; J.res = res; J.end = Date.now(); log(`✅ 批次製作完成：${J.name} ×${J.qty}`); notify('🛠 製作完成：' + acc.c, `${J.name} ×${J.qty}\n` + res.join('\n'), 3);
    } catch (e) { J.st = 'fail'; J.res = res.concat(['✗ ' + e.message]); J.end = Date.now(); log('⚠ 批次製作中止：' + e.message); notify('⚠ 製作中止：' + acc.c, `${J.name} ×${J.qty}\n${e.message}`, 4); closePopups(); }
    GM_setValue('craftq' + slot, J); GM_setValue('hold' + slot, 0);
    const q = GM_getValue('cfgq' + slot, []) || []; if (!q.some(c => c.bag)) { q.push({ bag: 1 }); GM_setValue('cfgq' + slot, q); }   // 做完重讀背包
  }
  // 背包格子是捲動時才畫出來的（背景視窗尤其），讀之前先捲到底讓全部格子出現
  async function bagLoadAll() {
    const wait = ms => new Promise(r => _st(r, ms)), t0 = document.querySelector('button.bag-tile'); if (!t0) return;
    let sc = t0.parentElement; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement; if (!sc || sc === document.body) return;
    let n = -1; for (let k = 0; k < 10; k++) { sc.scrollTop = sc.scrollHeight; sc.dispatchEvent(new Event('scroll')); await wait(350); const m = document.querySelectorAll('button.bag-tile').length; if (m === n && k > 1) break; n = m; }
    sc.scrollTop = 0; sc.dispatchEvent(new Event('scroll')); await wait(200); }
  // 背包分類：點遊戲背包的「裝備／消耗／材料」分頁，記下每格屬於哪一類，最後切回「全部」
  async function bagCats() {
    const wait = ms => new Promise(r => _st(r, ms)), C = {}; const t0 = document.querySelector('button.bag-tile'); if (!t0) return C;
    const tab = n => [...document.querySelectorAll('button.er-br-tab')].find(b => (b.innerText || '').trim() === n);
    const sig = () => [...document.querySelectorAll('button.bag-tile')].map(t => t.dataset.inventoryId).join(','); let prev = sig(); const all0 = document.querySelectorAll('button.bag-tile').length;
    for (const n of ['裝備', '消耗', '材料']) { const b = tab(n); if (!b) continue; b.click(); let cur = prev; for (let k = 0; k < 16; k++) { await wait(250); cur = sig(); if (cur !== prev) break; } await wait(300); cur = sig();
      if (cur === prev) continue; prev = cur; [...document.querySelectorAll('button.bag-tile')].forEach(t => { if (t.dataset.inventoryId && !C[t.dataset.inventoryId]) C[t.dataset.inventoryId] = n; }); }
    const a = tab('全部'); if (a) { a.click(); for (let k = 0; k < 20; k++) { await wait(300); if (document.querySelectorAll('button.bag-tile').length >= all0) break; } await wait(300); }
    const M = GM_getValue('itemCat', {}) || {}; let add = 0; document.querySelectorAll('button.bag-tile').forEach(t => { const c = C[t.dataset.inventoryId], n = t.dataset.itemKey; if (c && n && M[n] !== c) { M[n] = c; add++; } }); if (add) GM_setValue('itemCat', M);   // 5 隻共用：物品名稱→分類
    return C; }
  const bagList = C => [...document.querySelectorAll('button.bag-tile')].map(t => [t.dataset.inventoryId || '', t.dataset.itemKey || '', (toneOf(t) === 'b' && !/祝福/.test(t.title || t.dataset.itemKey || '') ? (t.title || t.dataset.itemKey || '').replace(/^(\+\d+\s*)?/, '$1祝福的') : t.title || t.dataset.itemKey || ''), num(((t.getAttribute('aria-label') || '').match(/數量\s*([\d,]+)/) || [])[1]) || 1, /ON/.test(cfgTxt(t)) ? 1 : 0, (C || {})[t.dataset.inventoryId] || (GM_getValue('itemCat', {}) || {})[t.dataset.itemKey] || '其他']).filter(x => x[1] && x[1] !== '天幣');
  const bagShown = () => [...document.querySelectorAll('button.bag-tile')].some(visible);
  const bagOpen = async () => { if (bagShown()) return true; const w = ms => new Promise(r => _st(r, ms)), bb = [...document.querySelectorAll('button,a,div')].find(b => visible(b) && b.children.length < 4 && cfgTxt(b) === '背包'); if (bb) { bb.click(); await w(1400); } for (let k = 0; k < 4 && !bagShown(); k++) await w(500); return bagShown(); };
  const bagTile = k => { const L = [...document.querySelectorAll('button.bag-tile')].filter(t => t.dataset.itemKey === k); return L.find(visible) || L[0]; };
  // ════════ 背包物品操作（中控）：看詳細、穿／脫、使用 ════════
  let itemBusy = false;
  _si(async () => {
    const q = GM_getValue('itemq' + slot, []) || []; if (!q.length || itemBusy || CONSOLE_ONLY || DEAD || craftBusy || whBusy || supplyBusy || cmdBusy || cfgBusy) return;
    if (!document.querySelector('button.mobile-ats')) return;
    itemBusy = true; GM_setValue('itemq' + slot, []); const wait = ms => new Promise(r => _st(r, ms));
    try {
      const tile = (id, key) => { const A = [...document.querySelectorAll('button.bag-tile')], L = A.filter(t => id && t.dataset.inventoryId === String(id)); return L.find(visible) || L[0] || bagTile(key); };
      if (!bagShown()) { closePopups(); await wait(300); await bagOpen(); }
      try { await bagLoadAll(); } catch (e) {}
      const T = GM_getValue('tips' + slot, {}) || {}, R = GM_getValue('itemRes' + slot, []) || [];
      const readTip = async t => { t.click(); await wait(650); const tp = document.getElementById('er-item-tooltip'); const tx = tp ? (tp.innerText || '').trim() : ''; if (tx) T[t.dataset.inventoryId || t.dataset.itemKey] = { t: Date.now(), tx: tx.slice(0, 800) }; return tx; };
      for (const c of q) {
        if (c.op === 'tipAll') { let n = 0; for (const t of [...document.querySelectorAll('button.bag-tile')]) { if (!t.dataset.itemKey || t.dataset.itemKey === '天幣') continue; await readTip(t); n++; } R.unshift([Date.now(), `讀了 ${n} 樣物品的詳細資料`]); continue; }
        const t = tile(c.id, c.key); if (!t) { R.unshift([Date.now(), `✗ 背包裡找不到「${c.key}」`]); continue; }
        if (c.op === 'tip') { const tx = await readTip(t); if (!tx) R.unshift([Date.now(), `✗ 「${c.key}」讀不到詳細資料`]); continue; }
        if (c.op === 'equip') {   /* 自動換杖用：同名的挑強化最高的那把；已經裝著就不動（雙擊裝著的武器會脫下來） */
          const cand = [...document.querySelectorAll('button.bag-tile')].filter(x => x.dataset.itemKey === c.key), plus = x => +((String(x.title || '').match(/\+(\d+)/) || [])[1] || 0);
          const onT = cand.find(x => /ON/.test(cfgTxt(x))), pick = onT || cand.filter(visible).sort((a, b) => plus(b) - plus(a))[0] || t, nm = pick.title || c.key;
          if (onT) { wsw.cur = c.key; wsw.sure = Date.now(); continue; }
          pick.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); await wait(1600);
          const ok = [...document.querySelectorAll('button.bag-tile')].some(x => x.dataset.itemKey === c.key && /ON/.test(cfgTxt(x)));
          if (ok) { wsw.cur = c.key; wsw.sure = Date.now(); }
          R.unshift([Date.now(), ok ? `自動換杖：換上 ${nm}` : `✗ 自動換杖：${nm} 換不上去`]); log('🎒 ' + (ok ? `自動換杖：魔力 ${c.mp == null ? '?' : c.mp}%，換上 ${nm}` : `自動換杖：${nm} 換不上去`)); continue;
        }
        if (c.op === 'use') {
          const nm = t.title || c.key, on0 = /ON/.test(cfgTxt(t)), n0 = num(((t.getAttribute('aria-label') || '').match(/數量\s*([\d,]+)/) || [])[1]) || 1;
          t.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); await wait(1600);
          const t2 = tile(c.id, c.key), on1 = t2 ? /ON/.test(cfgTxt(t2)) : false, n1 = t2 ? num(((t2.getAttribute('aria-label') || '').match(/數量\s*([\d,]+)/) || [])[1]) || 1 : 0;
          const chat = [...document.querySelectorAll('[data-category]')].slice(-3).map(n => (n.title || n.innerText || '').trim()).filter(x => x.includes(c.key) || /裝備|脫下|使用|無法|不能|等級/.test(x)).pop() || '';
          const msg = on0 && !on1 ? `已脫下 ${nm}` : !on0 && on1 ? `已穿上 ${nm}` : n1 < n0 ? `已使用 ${nm}（剩 ${n1}）` : `${nm}：沒有變化${chat ? '（' + chat + '）' : '（可能等級或職業不符）'}`;
          R.unshift([Date.now(), msg]); log('🎒 ' + msg);
        }
      }
      GM_setValue('tips' + slot, T); GM_setValue('itemRes' + slot, R.slice(0, 20)); try { await bagLoadAll(); } catch (e) {}
      const items = {}, eq = {}; document.querySelectorAll('button.bag-tile').forEach(t => { const n = tileName(t); if (!n) return; const c = num(((t.getAttribute('aria-label') || '').match(/數量\s*([\d,]+)/) || [])[1]) || 1; items[n] = (items[n] || 0) + c; if (/ON/.test(cfgTxt(t))) eq[n] = 1; });
      const C0 = {}; ((GM_getValue('bag' + slot, null) || {}).L || []).forEach(x => { if (x[5]) C0[x[0]] = x[5]; }); const L = bagList(C0);
      if (L.length) GM_setValue('bag' + slot, { t: Date.now(), items, eq, L, weight: hudWeight() });
      closePopups();
    } catch (e) { log('⚠ 物品操作失敗：' + e.message); closePopups(); }
    itemBusy = false;
  }, 2500);
  // ════════ 自動換杖（法師）：魔力低換「回魔的杖」，魔力回來換回「主力的杖」；每分鐘記一筆，之後用數字調門檻 ════════
  // wsw<slot> = { on, main, mana, lo, hi }（中控「自動化 → 掛機設定」可以改）。換杖＝在背包雙擊那把杖，已經裝著就不動
  // wswLog<slot> 每分鐘一筆：[時間, 0主力杖/1回魔杖/2不知道, 魔力%, 血量%, 這分鐘自己打死幾隻, 杖觸發幾次, 經驗%, 地圖]
  const WSW_DEF = { on: false, main: '天使魔杖', mana: '瑪那魔杖', lo: 20, hi: 60 };
  const wsw = { cur: '', at: 0, sure: 0, kills: 0, procs: 0 };
  function wswCfg() { const c = GM_getValue('wsw' + slot, null); return c && typeof c === 'object' ? { ...WSW_DEF, ...c } : WSW_DEF; }
  function wswLine(cat, t) {
    if (cat === '掉落' && /^\S+ 給你 金幣/.test(t)) wsw.kills++;
    else if (/觸發\s*起死回生術/.test(t)) wsw.procs++;
    else if (/起死回生術/.test(t)) { const k = t.replace(/\d+/g, '#').slice(0, 40), a = GM_getValue('wswSamp' + slot, []) || []; if (!a.some(x => x[3] === k)) { a.push([Date.now(), t.slice(0, 120), cat || '', k]); GM_setValue('wswSamp' + slot, a.slice(-12)); } }   /* 施法那種的訊息長什麼樣先留樣本 */
  }
  _si(() => { try {
    const C = wswCfg(); if (!C.on || CONSOLE_ONLY || DEAD || PAUSE || step !== 'done') return;
    const v = vit[vit.length - 1]; if (!v || Date.now() - v[0] > 5000 || v[3] == null) return;
    if (!wsw.cur) { const eq = (GM_getValue('bag' + slot, null) || {}).eq || {}; wsw.cur = eq[C.mana] ? C.mana : eq[C.main] ? C.main : ''; }
    const want = v[3] < C.lo ? C.mana : v[3] >= C.hi ? C.main : (wsw.cur || C.main);
    if (want === wsw.cur && Date.now() - wsw.sure < 10 * 60000) return;   /* 每 10 分鐘再確認一次（你手動換過杖也拉得回來） */
    if (Date.now() - wsw.at < 20000) return;
    if (!(atsRunning() || leaf(/自動狩獵中/)) || leaf(/安全區休息中/)) return;
    if (itemBusy || cfgBusy || whBusy || supplyBusy || cmdBusy || craftBusy || sellBusy || emg.busy || GM_getValue('hold' + slot, 0)) return;
    if ((GM_getValue('itemq' + slot, []) || []).length) return;
    wsw.at = Date.now(); GM_setValue('itemq' + slot, [{ op: 'equip', id: '', key: want, mp: v[3] }]);
  } catch (e) {} }, 3000);
  _si(() => { try {
    const C = wswCfg(); if (!C.on || CONSOLE_ONLY || step !== 'done') { wsw.kills = wsw.procs = 0; return; }
    const v = vit[vit.length - 1]; if (!v || Date.now() - v[0] > 10000 || !v[2]) return;
    const L = GM_getValue('wswLog' + slot, []) || [], ex = parseFloat(String(hudText('exp', /^EXP\s*[\d.]+%$/) || '').replace(/[^\d.]/g, '')) || 0;
    L.push([Date.now(), wsw.cur === C.main ? 0 : wsw.cur === C.mana ? 1 : 2, v[3], Math.round(v[1] / v[2] * 100), wsw.kills, wsw.procs, ex, /掛機/.test(stateOf() || '') ? curZone() : '']);
    wsw.kills = wsw.procs = 0; GM_setValue('wswLog' + slot, L.slice(-360));
  } catch (e) {} }, 60000);
  // ════════ 每天自動吃沙漏（中控「物品 → 沙漏羽毛」開關）：只用背包裡現有的沙漏和沙漏箱，不會自己買 ════════
  // 每個沙漏 60 分鐘、每 6 分鐘 1 根羽毛、每天上限 108 根（648 分鐘）、半夜 12 點重算；時間會疊加，跨過半夜的時間算明天的
  // 沙漏設定：keep＝至少存幾成；mode＝even 平均分／focus 集中給羽毛最多的那隻；1～5＝各角色 {on 自動吃, buy 自動買, auto 照收入算, max 固定吃幾個}
  const SAND_PRICE = 1300000, SAND_LEFT = 200000, AUTO_CAP = 10400000;   // AUTO_CAP：五隻一天自動買箱最多花多少（中控「自動化」可以改，0＝不限）   // 買箱子時身上固定留 20 萬，買藥水和箭用
  const sandCfg = () => { const c = JSON.parse(JSON.stringify(GM_getValue('sandCfg', null) || { 4: { on: true, auto: 1, max: 10 } })); let k0 = 0; for (let i = 1; i <= SLOTS; i++) { const x = c[i] || {}; k0 = k0 || (x.on && +x.keep) || 0; c[i] = { on: !!x.on, buy: x.buy !== false, auto: x.auto === undefined ? 1 : x.auto ? 1 : 0, max: +x.max >= 11 ? 11 : 10 }; } c.keep = +c.keep || k0 || 50; c.mode = c.mode === 'even' ? 'even' : 'focus'; return c; };
  // 買箱子的額度每隻各算各的（天幣不能在角色之間搬）：每天加上「自己一天淨賺 ×（1 − 要存的比例）」，買一箱扣一箱的錢，沒用完留到隔天（最多留 4 箱的額度）
  // 背包裡已經有的沙漏和沙漏箱照吃，不受額度限制；固定吃 10／11 個的角色不看額度，用自己身上的錢買到夠
  const sandKd = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const sandInc = i => { const D = GM_getValue('day' + i, {}) || {}, a = D[sandKd(Date.now())], b = D[sandKd(Date.now() - 864e5)], r = a && a.m >= 360 ? a : b && b.m >= 360 ? b : null; return r ? Math.max(0, (r.g1 || 0) - (r.g0 || 0) + (r.man || 0)) / r.m * 1440 : 0; };
  const sandAlOf = (i, c) => { const al = GM_getValue('sandAl' + i, null), td = new Date().toDateString(), add = sandInc(i) * (100 - c.keep) / 100, r = GM_getValue('sand' + i, null) || {}, cl = v => Math.max(-SAND_PRICE, Math.min(4 * SAND_PRICE, Math.round(v)));
    /* 額度差不到一成就先買，差的從隔天的額度扣，長期存的比例不變 */
    if (!al) return cl(add - (r.d === td ? r.buy || 0 : 0) * SAND_PRICE);   // 第一次算：今天已經買的先扣掉
    return al.d === td ? al.a : cl(al.a + add); };
  const sandBudget = c => { let inc = 0, cost = 0; const max = {}, can = {}, al = {}, avg = {}, incs = {}, td = new Date().toDateString(), on = [1, 2, 3, 4, 5].filter(i => c[i].on);
    for (let i = 1; i <= SLOTS; i++) { incs[i] = Math.round(sandInc(i)); inc += incs[i]; }
    on.forEach(i => { const r = GM_getValue('sand' + i, null) || {}, t = r.d === td, n = t ? r.n || 0 : 0, by = t ? r.buy || 0 : 0, b = (GM_getValue('bag' + i, null) || {}).items || {}, stock = (b['畢克斯的沙漏'] || 0) + (b['畢克斯的沙漏箱'] || 0) * 3;
      if (!c[i].auto) { max[i] = c[i].max; can[i] = Math.max(0, Math.ceil(c[i].max / 3) - by); avg[i] = c[i].max; cost += c[i].max / 3 * SAND_PRICE; return; }
      al[i] = sandAlOf(i, c); can[i] = Math.max(0, Math.min(3 - by, Math.floor((al[i] + SAND_PRICE * 0.1) / SAND_PRICE))); max[i] = Math.min(c[i].max, n + stock + can[i] * 3);
      const d = Math.min(3 * SAND_PRICE, incs[i] * (100 - c.keep) / 100); avg[i] = d / SAND_PRICE * 3; cost += d; });
    return { inc: Math.round(inc), max, can, al, avg, incs, cost: Math.round(cost), save: Math.round(inc - cost), on: on.length }; };
  let sandBusy = false, sandWait = 0;
  const sandLeft = () => { try { const f = x => { const a = x.split(':').map(Number); return a.length === 3 ? a[0] * 60 + a[1] + a[2] / 60 : a[0] + a[1] / 60; };
      for (const e of document.querySelectorAll('span,small,b,i,em,strong,div,p,time')) { if (e.children.length > 3 || !e.textContent || e.textContent.length > 40 || e.closest('#pipiMenu')) continue; const x = e.textContent.replace(/\s+/g, '');
        const m = x.match(/^網咖地監剩餘(\d+:\d\d:\d\d)$/) || x.match(/^PC(\d{1,4}:\d\d(?::\d\d)?)$/); if (m) return f(m[1]); } } catch (e) {} return null; };
  const sandPlan = (r, now, max) => {   // 回傳今天還要再吃幾個
    const mid = new Date(now).setHours(24, 0, 0, 0), lim = max >= 11 ? 660 : 648; let u = Math.max(r.until || 0, now), n = r.n || 0, k = 0, T = (r.lost || 0) + (r.carry || 0) + 60 * n - Math.max(0, u - mid) / 60000;
    while (n < max && u < mid - 10 * 60000 && T + Math.min(60, (mid - u) / 60000) <= lim + 0.01) { T += Math.min(60, (mid - u) / 60000); u += 3600e3; n++; k++; } return k; };
  const sandDay = (r, now) => { const d0 = new Date(now).setHours(0, 0, 0, 0), d = new Date(d0).toDateString(); if (r.d !== d) { r.carry = Math.max(0, Math.min((r.until || 0) - d0, 864e5)) / 60000; r.n = 0; r.d = d; r.warn = 0; r.buy = 0; r.err = ''; r.tn = 0; } return r; };
  const sandGold = () => num((document.querySelector('.mobile-gold b') || {}).textContent || '0');
  let sandBoughtAt = 0;
  const SAND_SOFT = /打不開傳送清單|傳送清單裡沒有|找不到|天幣變化是 0，|購買沒有反應/;   // 還沒按購買就沒走到：不算出狀況，等一下再試
  // 去奇岩村找皮賽爾買沙漏箱：一次買 1 箱，價錢不是 130 萬就不買，買完核對天幣，對不上就停。n=0 只試走一趟、不買
  async function sandBuy(n, r) {
    if (whBusy || craftBusy || PAUSE || DEAD) return 0; craftBusy = true; const wait = ms => new Promise(q => _st(q, ms)), btn = re => [...document.querySelectorAll('button')].find(b => visible(b) && re.test((b.innerText || '').trim())); let got = 0;
    const wf = async (f, s) => { for (let z = 0; z < s * 2; z++) { const v = f(); if (v) return v; await wait(500); } return null; };   /* 遊戲慢的時候多等，出來就馬上繼續 */
    try {
      GM_setValue('holdAuto' + slot, { t: Date.now(), prev: 0 }); GM_setValue('hold' + slot, 1); log(n ? `🛒 去奇岩村買 ${n} 個沙漏箱` : '🛒 試走一趟奇岩村（不買東西）'); closePopups(); await wait(400);
      if (!leaf(/安全區休息中/)) { const rb = [...document.querySelectorAll('button.mobile-return-town')].find(visible) || btn(/^回村$/); if (rb) { rb.click(); await wait(4500); } const c = btn(/繼續我的冒險/); if (c) { c.click(); await wait(1200); } }
      const pn = document.querySelector('section.zone-panel'), tb = pn && pn.querySelector('[data-zone-tab=village]'); if (tb) { tb.click(); await wait(600); }
      const it = await wf(() => pn && pn.querySelector('.zone-item'), 6); if (!it) throw new Error('打不開傳送清單'); it.click(); await wait(1800);
      const fT = () => [...document.querySelectorAll('button')].find(x => visible(x) && /^奇岩村/.test((x.innerText || '').trim())); let tw = await wf(fT, 12); if (!tw) { closePopups(); await wait(600); const i2 = (document.querySelector('section.zone-panel') || document).querySelector('.zone-item'); if (i2) i2.click(); tw = await wf(fT, 15); } if (!tw) throw new Error('傳送清單裡沒有奇岩村（等了 30 秒，遊戲太慢）'); tw.click(); await wait(4500); { const c = btn(/繼續我的冒險/); if (c) { c.click(); await wait(1000); } } closePopups(); await wait(500);
      const goP = async () => { const nb = await wf(() => document.querySelector('button.mobile-find-npc'), 8); if (!nb) throw new Error('找不到「找尋NPC」'); nb.click(); await wait(1500);
        const row = await wf(() => [...document.querySelectorAll('button.er-rs-npc-row')].find(b => /皮賽爾/.test((b.getAttribute('aria-label') || '') + (b.innerText || ''))), 12); if (!row) throw new Error('找不到皮賽爾'); row.click(); await wait(2600); }; await goP();
      const find = () => { const a = [...document.querySelectorAll('button,[aria-label]')].filter(x => visible(x) && !x.closest('#pipiMenu') && /畢克斯的沙漏箱/.test((x.getAttribute('aria-label') || '') + (x.innerText || '').slice(0, 40))).pop(); let c = a; const B = () => [...c.querySelectorAll('button')].filter(b => visible(b) && /^購買$/.test((b.innerText || '').trim()));
        while (c && c !== document.body && !B().length) c = c.parentElement; if (!c || c === document.body) return null; const b = B(); return b.length === 1 ? { box: c, b: b[0], inp: [...c.querySelectorAll('input')].find(visible), tx: (c.innerText || '').replace(/持有天幣[^\n]*/g, '').replace(/共需[^\n]*/g, '') } : null; };
      let F = await wf(find, 12); if (!F) { closePopups(); await wait(600); await goP(); F = await wf(find, 20); } if (!F) throw new Error('皮賽爾的視窗裡找不到沙漏箱（等了 30 秒，遊戲太慢）');
      { const m = (document.body.innerText || '').match(/沙漏剩餘\s*([\d,]+)\s*分鐘/); if (m && r.d) { r.until = Date.now() + num(m[1]) * 60000; GM_setValue('sand' + slot, r); log(`⏳ 遊戲顯示沙漏還有 ${m[1]} 分鐘`); } }
const pr = num((F.tx.match(/天幣\s*([\d,]{5,})/) || [])[1] || '0'); log(`🛒 沙漏箱標價 ${pr.toLocaleString()}，購買按鈕${F.b.disabled ? '不能按' : '可以按'}`);
      if (n && r.g0) { const gone = r.g0 - sandGold(); r.g0 = 0; GM_setValue('sand' + slot, r); if (gone > SAND_PRICE * .7) throw new Error('上次按購買後天幣少了 ' + gone.toLocaleString() + '，可能其實買到了，請看一下背包'); }
      if (n && pr !== SAND_PRICE) throw new Error(`價錢變成 ${pr.toLocaleString()}，先不買`);
      for (let k = 0; k < n && !PAUSE && !DEAD; k++) {
        { const capA = +GM_getValue('autoCap', AUTO_CAP), tdA = new Date().toDateString(); let sp = 0; for (let z = 1; z <= SLOTS; z++) { const rz = z === +slot ? r : GM_getValue('sand' + z, null) || {}; if (rz.d === tdA) sp += (rz.buy || 0) * SAND_PRICE; }
          if (capA && sp + SAND_PRICE > capA) throw new Error(`今天五隻自動買箱已經花 ${sp.toLocaleString()}，再買會超過你設的每天上限 ${capA.toLocaleString()}`); }
        F = find(); if (!F || F.b.disabled) throw new Error('購買按鈕不能按（天幣不夠或沒有包月）'); if (F.inp && num(F.inp.value) !== 1) throw new Error('購買數量不是 1，先不買');
        const g0 = sandGold(), seen = new Set([...document.querySelectorAll('button')].filter(visible)); r.buy = (r.buy || 0) + 1; r.buyAt = Date.now(); GM_setValue('sand' + slot, r); sandBoughtAt = Date.now();
        F.b.click(); await wait(1300);
        const ok = [...document.querySelectorAll('button')].find(b => visible(b) && !seen.has(b) && /^(確定|確認|確認購買|確定購買)$/.test((b.innerText || '').trim()) && b.closest('dialog[open],[role=dialog]') && /沙漏箱/.test(b.closest('dialog[open],[role=dialog]').innerText || '')); if (ok && g0 - sandGold() < SAND_PRICE * 0.9) { ok.click(); await wait(1300); }
        for (let z = 0; z < 6 && g0 - sandGold() < SAND_PRICE * 0.9; z++) await wait(1000);
        if (Math.abs(g0 - sandGold()) < 20000) await wait(5000);
        if (Math.abs(g0 - sandGold()) < 20000) { r.buy = Math.max(0, (r.buy || 1) - 1); r.g0 = g0; GM_setValue('sand' + slot, r); throw new Error('按了購買沒有反應，天幣沒有少'); }
        const d = g0 - sandGold(); if (d < SAND_PRICE * 0.9 || d > SAND_PRICE * 1.05) { const nw = [...document.querySelectorAll('button')].filter(b => visible(b) && !seen.has(b)).map(b => (b.innerText || '').trim().slice(0, 12)).slice(0, 6).join('、'); throw new Error(`按了購買但天幣變化是 ${d.toLocaleString()}，先停手${nw ? '（畫面多了：' + nw + '）' : ''}`); }
        got++; { const a1 = GM_getValue('sandAl' + slot, null); if (a1 && sandCfg()[slot].auto) GM_setValue('sandAl' + slot, { ...a1, a: a1.a - SAND_PRICE }); const sb = GM_getValue('bag' + slot, null) || { t: 0, items: {} }; sb.items = sb.items || {}; sb.items['畢克斯的沙漏箱'] = (sb.items['畢克斯的沙漏箱'] || 0) + 1; GM_setValue('bag' + slot, sb); } log(`🛒 買到 1 個沙漏箱，花 ${SAND_PRICE.toLocaleString()} 天幣（今天第 ${r.buy} 箱）`); r.tn = 0; if (/^買箱子/.test(r.err || '')) { r.err = ''; GM_setValue('sand' + slot, r); }
      }
    } catch (e) { const soft = n && SAND_SOFT.test(e.message); log('⚠ 買沙漏箱：' + e.message + (soft ? '。還沒付錢，等一下再試' : ''));
      if (soft) { r.tn = (r.tn || 0) + 1; const m = r.tn < 4 ? 10 : 60; sandWait = Date.now() + m * 60000; r.err = '買箱子：' + e.message; r.nx = sandWait; GM_setValue('sand' + slot, r); if (r.tn === 4) notify(`⚠ ${acc.c} 沙漏箱還沒買成`, `試了 4 次都沒走到：${e.message}。之後每小時再試一次。`, 3); }
      else if (n) { r.err = '買箱子：' + e.message; r.stop = new Date().toDateString(); GM_setValue('sand' + slot, r); notify(`⚠ ${acc.c} 買沙漏箱沒成功`, e.message + '。今天不再自動買，請到中控看一下。', 4); } }
    closePopups(); await wait(500); GM_setValue('hold' + slot, 0); GM_setValue('holdAuto' + slot, 0); craftBusy = false; if (leaf(/安全區休息中/)) step = 'hunt'; return got;
  }
  setInterval(() => { if (!GM_getValue('sandTry' + slot, 0) || step !== 'done' || sandBusy || whBusy || craftBusy || supplyBusy || cmdBusy || cfgBusy || itemBusy) return; GM_setValue('sandTry' + slot, 0); sandBusy = true; sandBuy(0, {}).finally(() => { sandBusy = false; }); }, 5000);
  setInterval(async () => {
    const SC = sandCfg(), C = SC[slot]; if (!C.on || sandBusy || Date.now() < sandWait || step !== 'done' || craftBusy || whBusy || supplyBusy || cmdBusy || cfgBusy || itemBusy || petBusy || sellBusy || ruiBusy || leaf(/安全區休息中/)) return;
    { const d = new Date(), hm = d.getHours() * 60 + d.getMinutes(); if (hm >= 1435 || hm < 8) return; }   // 23:55～00:08 不動：遊戲半夜 12 點會把人踢回登入畫面，這時去買箱子會半路斷掉
    if (!document.querySelector('button.mobile-ats') || performance.now() < 180000) return;   // 剛登入 3 分鐘內不動：遊戲的背包還沒同步完，吃了畫面也不會變
    { const a0 = GM_getValue('sandAl' + slot, null), td = new Date().toDateString(); if (C.auto && (!a0 || a0.d !== td)) GM_setValue('sandAl' + slot, { d: td, a: sandAlOf(slot, SC) }); }
    const BG = sandBudget(SC), max = BG.max[slot] || 0, now = Date.now(), r = sandDay(GM_getValue('sand' + slot, null) || {}, now), lf = sandLeft();
    if (r.stop && SAND_SOFT.test(r.err || '')) { if (/天幣變化是 0，/.test(r.err)) r.buy = Math.max(0, (r.buy || 1) - 1); r.stop = ''; r.tn = 0; r.err = ''; }   // 之前只是沒走到就被停一整天的：放行，照常再試
    if (lf != null) r.until = now + lf * 60000;   // 畫面上看得到剩餘時間就以畫面為準
    { const b = GM_getValue('bag' + slot, null), F = r.fh || []; if (b && b.items && (!F.length || b.t > F[0][0])) { F.unshift([b.t, b.items['畢克斯的羽毛'] || 0, b.items['畢克斯的精髓'] || 0]); r.fh = F.slice(0, 120); } }
    const need = sandPlan(r, now, max); r.t = now; GM_setValue('sand' + slot, r); if (!need) return;
    sandBusy = true; itemBusy = true; const wait = ms => new Promise(q => _st(q, ms)); let ate = 0, want = 0;
    try {
      closePopups(); await wait(300);
      if (!(await bagOpen())) throw new Error('背包打不開');
      await bagLoadAll();
      const settle = async ok => { for (let z = 0; z < 7; z++) { await wait(2000); if (z === 2 || z === 5) { closePopups(); await wait(400); await bagOpen(); } await bagLoadAll(); if (ok()) return true; } return false; };   // 用掉以後背包畫面有時不會馬上更新：等一下、重開背包再看，最多約 20 秒
      const T = k => bagTile(k), N = k => { const t = T(k); return t ? num(((t.getAttribute('aria-label') || '').match(/數量\s*([\d,]+)/) || [])[1]) || 1 : 0; }, H = '畢克斯的沙漏', X = '畢克斯的沙漏箱';
      for (let k = 0; k < need && !PAUSE && !DEAD; k++) {
        if (!N(H)) { const x0 = N(X); if (!x0) { want = Math.ceil((need - k) / 3); if (C.buy) break; if (!r.warn) { r.warn = 1; const bx = Math.ceil((need - k) / 3); log(`⏳ 沙漏用完了，今天還差 ${need - k} 個（要買 ${bx} 箱）`); notify(`⏳ ${acc.c} 沙漏用完了`, `今天還差 ${need - k} 個，要到奇岩村皮賽爾買 ${bx} 箱。`, 3); } break; }
          T(X).dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); if (!(await settle(() => N(H) > 0))) throw new Error('沙漏箱打不開'); log(`📦 打開 1 個沙漏箱（剩 ${N(X)} 箱）`); }
        const n0 = N(H); T(H).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        if (!(await settle(() => N(H) < n0))) throw new Error('沙漏吃不下去');
        r.n = (r.n || 0) + 1; r.until = Math.max(r.until || 0, Date.now()) + 3600e3; r.err = ''; ate++; GM_setValue('sand' + slot, r);
      }
      { const sb = GM_getValue('bag' + slot, null) || { t: 0, items: {} }; sb.items = sb.items || {}; [H, X].forEach(k => { const v = N(k); if (v) sb.items[k] = v; else delete sb.items[k]; }); GM_setValue('bag' + slot, sb); }   // 存貨數字馬上更新，額度才算得準
      if (ate) log(`⏳ 吃了 ${ate} 個沙漏，今天共 ${r.n} 個，羽毛累積到 ${new Date(r.until).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })}`);
      sandWait = Date.now() + (want ? 60 : 2) * 60000;
      if (r.err && !/^買箱子/.test(r.err)) { r.err = ''; GM_setValue('sand' + slot, r); }   /* 以前留下的錯誤訊息不要一直掛著 */
    } catch (e) { r.err = e.message; sandWait = Date.now() + 30 * 60000; GM_setValue('sand' + slot, r); log('⚠ 自動吃沙漏：' + e.message + '，30 分鐘後再試'); }
    closePopups(); itemBusy = false;
    if (want && C.buy && r.stop !== new Date().toDateString()) { const cap = Math.min(want, BG.can[slot] || 0), gold = sandGold(), n = Math.min(cap, Math.max(0, Math.floor((gold - SAND_LEFT) / SAND_PRICE)));
      if (cap > 0 && n < cap && !r.warn) { r.warn = 1; GM_setValue('sand' + slot, r); log(`⏳ 今天還想買 ${cap} 箱沙漏，天幣先夠買 ${n} 箱，其他等自己賺夠再買`); }
      if (n > 0) { const lk = GM_getValue('sandLock', null), t0 = Date.now(); if (lk && lk.i !== +slot && t0 - lk.t < 240000) sandWait = t0 + 60000;   /* 五隻輪流去：四隻同一秒擠去奇岩村，遊戲會慢到讀不出清單 */
        else { GM_setValue('sandLock', { i: +slot, t: t0 }); await wait(1500 + slot * 200); if ((GM_getValue('sandLock', null) || {}).i !== +slot) sandWait = Date.now() + 60000; else { const got = await sandBuy(n, r); if ((GM_getValue('sandLock', null) || {}).i === +slot) GM_setValue('sandLock', null); if (got) sandWait = 0; } } } }
    sandBusy = false; const q = GM_getValue('cfgq' + slot, []) || []; if (ate && !q.some(c => c.bag)) { q.push({ bag: 1 }); GM_setValue('cfgq' + slot, q); }
  }, 30000);
  // 每隻自動更新：背包 30 分鐘一次、物品詳細（等級、期限）12 小時一次，中控 5 隻都有資料
  setInterval(() => { if (CONSOLE_ONLY || DEAD || PAUSE || step !== 'done' || craftBusy || whBusy || supplyBusy || cmdBusy || cfgBusy || itemBusy) return;
    const b = GM_getValue('bag' + slot, null); if ((!b || !b.L || !b.L.some(x => x[5] === '消耗' || x[5] === '材料') || Date.now() - b.t > 30 * 60000) && Date.now() - GM_getValue('bagTry' + slot, 0) > 15 * 60000) { GM_setValue('bagTry' + slot, Date.now()); const q = GM_getValue('cfgq' + slot, []) || []; if (!q.some(c => c.bag)) { q.push({ bag: 1 }); GM_setValue('cfgq' + slot, q); } return; }
    if (Date.now() - GM_getValue('tipsAt' + slot, 0) > 12 * 3600e3) { GM_setValue('tipsAt' + slot, Date.now()); const q = GM_getValue('itemq' + slot, []) || []; if (!q.some(c => c.op === 'tipAll')) { q.push({ op: 'tipAll' }); GM_setValue('itemq' + slot, q); } } }, 3 * 60000);
  // ════════ 試地圖：中控按「先試 30 分鐘」才會跑。血量太低回村滿次數、死一次、或時間到，就回原本的地圖，並把試的結果跟原本的比 ════════
  setInterval(() => {
    if (CONSOLE_ONLY || DEAD || PAUSE) return; const T = GM_getValue('trial' + slot, null); if (!T || T.st !== 'go') return; const now = Date.now(), z = curZone() || '', nm = acc.c.replace(/^大嶼山/, '');
    const end = (st, msg, back) => { GM_setValue('trial' + slot, { ...T, st, msg, res: 1, tend: now, seen: 0 }); if (back) { GM_setValue('home' + slot, T.from); GM_setValue('hold' + slot, 0); GM_setValue('cmd' + slot, { t: now, map: T.from }); } log(`🧪 試地圖 ${T.to}：${msg}`); notify(`🧪 ${nm}試完 ${T.to}`, msg, 4); };
    if (GM_getValue('home' + slot, '') !== T.to) { GM_setValue('trial' + slot, { ...T, st: 'cancel', seen: 1 }); log('🧪 固定地圖被改了，不再試 ' + T.to); return; }
    if (!T.tin) { if (z === T.to && step === 'done') GM_setValue('trial' + slot, { ...T, tin: now }); else if (now - T.t0 > 15 * 60000) end('fail', `15 分鐘內沒有到 ${T.to}，回 ${T.from}`, true); return; }
    const n = (GM_getValue('emgLog' + slot, []) || []).filter(x => x[3] && x[0] >= T.tin).length, die = (GM_getValue('deathLog' + slot, []) || []).filter(x => x.t >= T.tin).length;
    if (n !== (T.n || 0)) GM_setValue('trial' + slot, { ...T, n });
    if (die) return end('bail', `死了 ${die} 次，已經回 ${T.from}`, true); if (n >= T.max) return end('bail', `${Math.round((now - T.tin) / 60000)} 分鐘內血量太低回村 ${n} 次，已經回 ${T.from}`, true);
    if (now - T.tin >= T.mins * 60000) { const a = earnBy(slot, T.tin)[T.to], b = earnBy(slot, T.tin - 24 * 3600e3)[T.from], h = o => o && o.ms > 300e3 ? Math.round(o.gold / (o.ms / 3600e3)) : null, ga = h(a), gb = h(b);
      end('ok', `${T.mins} 分鐘低血量回村 ${n} 次、沒有死。每小時${ga == null ? '資料不夠' : ` ${ga.toLocaleString()}`}${ga != null && gb ? `，${T.from}是 ${gb.toLocaleString()}（${ga >= gb ? '多' : '少'} ${Math.round(Math.abs(ga - gb) / Math.abs(gb) * 100)}%）` : ''}。先回 ${T.from}，要不要換由你決定`, true); }
  }, 20000);
  // 早上推播多附：每隻沒掛到的時間、三件今天可以做的事
  const morn9 = yd => { try { const nm = i => DEFAULTS[i - 1][1].replace(/^大嶼山/, ''), S = []; let idle = 0, k = 0; for (let i = 1; i <= SLOTS; i++) { const r = (GM_getValue('day' + i, {}) || {})[yd]; if (r) { idle += Math.max(0, 1440 - (r.m || 0)); k++; } }
      for (let i = 1; i <= SLOTS; i++) { const b = bestFor(i, 0.15); if (b && b.ok) S.push(`${nm(i)}換到${b.top[0]}每小時約多 ${Math.round(b.top[1].g - b.cur.g).toLocaleString()}`); const ab = GM_getValue('abil' + i, null); if (ab && ab.bonus > 0) S.push(`${nm(i)}有 ${ab.bonus} 點能力沒分配`); const f = +(((GM_getValue('bag' + i, null) || {}).items || {})['畢克斯的羽毛'] || 0); if (f >= 160) S.push(`${nm(i)}有 ${f} 根羽毛可以換裝備`); }
      { const no = GM_getValue('cashNo', []) || [], SL = (GM_getValue('sellAll', null) || {}).list || []; let v = 0; const U = {}; for (let i = 1; i <= SLOTS; i++) { const b = GM_getValue('bag' + i, null) || {}, sup = (GM_getValue('supCfg' + i, null) || {}).items || {}, w = (GM_getValue('whInv' + i, null) || {}).items || {}; for (const n in b.items || {}) if (n !== '天幣' && !/^畢克斯/.test(n) && !(b.eq || {})[n] && !sup[n] && !no.includes(n) && !SL.includes(n)) U[n] = (U[n] || 0) + (+b.items[n] || 0); for (const n in w) if (!no.includes(n) && !SL.includes(n)) U[n] = (U[n] || 0) + (+w[n] || 0); } for (const n in U) { const x = mktNet(n) * U[n]; if (x >= 10000) v += x; } if (v > 5e5) S.push(`用不到的東西大約能賣 ${Math.round(v / 1e4).toLocaleString()} 萬，看「變現」`); }
      return (k ? `平均每隻有 ${Math.round(idle / k)} 分鐘沒掛到。` : '') + (S.length ? '今天可以做：' + S.slice(0, 3).map((x, n) => (n + 1) + '. ' + x).join('；') + '。' : ''); } catch (e) { return ''; } };
  // ════════ 經驗突然少一截＝死過：有些死亡畫面一閃就過，沒被記到。拿每分鐘的紀錄回頭補，也把掉多少經驗寫進去 ════════
  setInterval(() => { try { if (CONSOLE_ONLY || DEAD || slot === '?' || step !== 'done') return;
    const S = ST.samples, L = GM_getValue('deathLog' + slot, []) || []; let ch = 0, add = 0;
    for (let k = 1; k < S.length; k++) { const p = S[k - 1], x = S[k]; if (!((x[1] === p[1] && x[2] < p[2] - 3) || x[1] < p[1])) continue;
      const lost = x[1] === p[1] ? +(p[2] - x[2]).toFixed(1) : null, o = L.filter(o => o.t >= p[0] - 150000 && o.t <= x[0] + 60000).sort((a, b) => Math.abs(a.t - x[0]) - Math.abs(b.t - x[0]))[0];
      if (o) { if (o.lost == null && lost != null) { o.lost = lost; ch = 1; } } else { L.push({ t: x[0], z: p[4] || '', why: '死亡畫面沒拍到，從經驗突然變少發現的', lost, late: 1 }); ch = 1; add++; } }
    if (!ch) return; L.sort((a, b) => a.t - b.t); GM_setValue('deathLog' + slot, L.slice(-40));
    if (add) { const D = GM_getValue('day' + slot, {}) || {}, key = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, C = {}; L.forEach(o => { C[key(o.t)] = (C[key(o.t)] || 0) + 1; }); for (const k in D) if ((C[k] || 0) > (D[k].d || 0)) D[k].d = C[k]; GM_setValue('day' + slot, D); log(`💀 補記 ${add} 次之前沒記到的死亡（從經驗突然變少看出來的）`); }
  } catch (e) {} }, 45000);
  // ════════ 好幾隻接連出事：15 分鐘內 3 隻以上死掉或血量太低回村 → 推播一次（只通知，不換地圖） ════════
  setInterval(() => { try { if (CONSOLE_ONLY || DEAD || PAUSE || slot === '?') return; const now = Date.now(); if (now - (GM_getValue('grpAt', 0) || 0) < 3600e3) return;
    const W = new Set(), Z = {}; let d = 0, e = 0; for (let i = 1; i <= SLOTS; i++) { (GM_getValue('deathLog' + i, []) || []).forEach(o => { if (now - o.t < 9e5) { W.add(i); d++; Z[o.z] = (Z[o.z] || 0) + 1; } }); (GM_getValue('emgLog' + i, []) || []).forEach(o => { if (now - o[0] < 9e5) { W.add(i); e++; Z[o[1]] = (Z[o[1]] || 0) + 1; } }); }
    if (W.size < 3) return; GM_setValue('grpAt', now); const z = Object.keys(Z).sort((a, b) => Z[b] - Z[a])[0] || '同一張圖', nm = [...W].map(i => DEFAULTS[i - 1][1].replace(/^大嶼山/, '')).join('、');
    log(`🚨 15 分鐘內 ${W.size} 隻接連出事（${nm}）：死 ${d} 次、血太低回村 ${e} 次，在${z}`); notify(`🚨 ${z} 突然變危險`, `15 分鐘內 ${nm} 接連出事：死 ${d} 次、血太低回村 ${e} 次。地圖不會自動換，要不要先換由你決定。`, 5); } catch (e) {} }, 30000);
  // ════════ 被玩家打：遊戲會寫「受到玩家 某某 的三重矢，傷害 76」，照攻擊者記下來 ════════
  let PK = null, pkDirty = 0, pkLast = 0, pkName = '', pkGo = 0;
  const pkHit = t => { const m = String(t).match(/受到玩家\s*(.+?)\s*的\s*(.+?)\s*[，,]\s*傷害\s*([\d,]+)/) || String(t).match(/受到玩家\s*(.+?)\s*的\s*(寵物.*?|召喚.*?)\s*攻擊\s*[，,]\s*共\s*([\d,]+)\s*傷害/); if (!m || slot === '?') return; const now = Date.now(), n = m[1].slice(0, 20), sk = m[2].slice(0, 12), d = +m[3].replace(/,/g, '') || 0;
    if (DEFAULTS.some(x => x[1] === n)) return; PK = PK || GM_getValue('pk' + slot, []) || []; let o = PK.length && PK.slice().reverse().find(x => x.n === n && now - x.t1 < 180000);
    if (!o) { o = { t: now, t1: now, n, z: '', h: 0, d: 0, s: {} }; try { o.z = curZone() || ''; } catch (e) {} PK.push(o); if (PK.length > 40) PK.splice(0, PK.length - 40); log(`⚔️ 被玩家「${n}」用${sk}攻擊，傷害 ${d}${o.z ? '（' + o.z + '）' : ''}`);
      if (GM_getValue('pkNote', true) !== false && now - (GM_getValue('pkAt', 0) || 0) > 600000) { GM_setValue('pkAt', now); notify(`⚔️ ${acc.c.replace(/^大嶼山/, '')}被玩家攻擊`, `「${n}」在${o.z || '不明地點'}用${sk}打你，傷害 ${d}。${GM_getValue('pkHome', false) ? '已設定先回村躲 10 分鐘。' : ''}`, 5); } }
    o.t1 = now; o.h++; o.d += d; o.s[sk] = (o.s[sk] || 0) + 1; pkLast = now; pkName = n; pkDirty = 1; if (GM_getValue('pkHome', false)) pkGo = now; };
  setInterval(() => { if (pkDirty && PK) { pkDirty = 0; GM_setValue('pk' + slot, PK); } }, 3000);
  // 開始記之前就抓到的那幾次（寫在巡檢紀錄裡）：補進來，只做一次
  _st(() => { try { if (slot === '?' || GM_getValue('pk' + slot, null)) return; const A = []; (GM_getValue(LOG_KEY, []) || []).forEach(e => { if (+e[1] !== +slot || /⚔️/.test(e[2])) return; const m = String(e[2]).match(/受到玩家\s*(.+?)\s*的\s*(.+?)\s*[，,]\s*傷害\s*([\d,]+)/); if (m) A.push({ t: e[0], t1: e[0], n: m[1], z: (String(e[2]).match(/回村：(.+?)\s*→/) || [])[1] || '', h: 1, d: +m[3].replace(/,/g, '') || 0, s: { [m[2]]: 1 } }); }); PK = A; GM_setValue('pk' + slot, A); } catch (e) {} }, 8000);
  // ════════ 人已經在村莊補血休息時，順路讀倉庫（只看不存不領）：資料超過一天才讀 ════════
  let whSide = 0;
  setInterval(() => { try { if (CONSOLE_ONLY || DEAD || PAUSE || slot === '?' || step !== 'done' || !emg.trip || whBusy || craftBusy || supplyBusy || cmdBusy || cfgBusy || sandBusy || petBusy || ruiBusy || GM_getValue('whReadq' + slot, 0)) return; const now = Date.now(); if (now - whSide < 1800000 || now - emg.trip < 6000 || !leaf(/安全區休息中/)) return; if (now - ((GM_getValue('whInv' + slot, null) || {}).t || 0) < 864e5) return; whSide = now; log('📦 正好在村莊補血，順路讀一下倉庫'); craftBusy = true; whRead().finally(() => { craftBusy = false; }); } catch (e) {} }, 4000);
  // 看門狗：應該在掛機，卻 12 分鐘沒有任何新訊息、血量魔力天幣也都沒變 → 重新登入
  { let k0 = ''; setInterval(() => { try { const k = hudText('hp', /^HP\s*\d+\s*\/\s*\d+/) + hudText('mp', /^MP\s*\d+\s*\/\s*\d+/) + '|' + ((document.querySelector('.mobile-gold') || {}).innerText || ''); if (k !== k0) { if (k0) aliveAt = Date.now(); k0 = k; }
      if (CONSOLE_ONLY || DEAD || PAUSE || slot === '?' || step !== 'done' || GM_getValue('hold' + slot, 0) || whBusy || craftBusy || supplyBusy || cmdBusy || cfgBusy || sandBusy || petBusy || ruiBusy || leaf(/安全區休息中/)) return;
      if (Date.now() - aliveAt > 12 * 60000) relogin('🧊 12 分鐘沒有任何動靜，重新登入'); } catch (e) {} }, 20000); }
  // 只讀倉庫（不存不領）：中控按「讀倉庫」
  async function whRead() {
    const wait = ms => new Promise(r => _st(r, ms)), wasTown = !!leaf(/安全區休息中/), held = GM_getValue('hold' + slot, 0);
    try { GM_setValue('holdAuto' + slot, { t: Date.now(), prev: held }); GM_setValue('hold' + slot, 1); closePopups(); await wait(400);
      if (!wasTown) { const rb = [...document.querySelectorAll('button.mobile-return-town')].find(visible) || [...document.querySelectorAll('button')].find(b => visible(b) && /^回村$/.test((b.innerText || '').trim())); if (!rb) throw new Error('找不到「回村」'); rb.click(); await wait(4500); const c = [...document.querySelectorAll('button')].find(b => visible(b) && /繼續我的冒險/.test(b.innerText || '')); if (c) { c.click(); await wait(1200); } }
      const nb = document.querySelector('button.mobile-find-npc'); if (nb) nb.click(); await wait(1500);
      const row = [...document.querySelectorAll('button.er-rs-npc-row')].find(b => /倉庫/.test(b.innerText || b.getAttribute('aria-label') || '') && !/旅館|血盟/.test(b.innerText || b.getAttribute('aria-label') || '')); if (!row) throw new Error('找不到倉庫 NPC'); row.click(); await wait(2500); const whm = () => [...document.querySelectorAll('.er-whs-main')].find(visible);
      for (let k = 0; k < 3 && !whm(); k++) { await wait(1500); if (whm()) break; let rw = [...document.querySelectorAll('button.er-rs-npc-row')].find(b => visible(b) && /倉庫/.test(b.innerText || b.getAttribute('aria-label') || '') && !/旅館|血盟/.test(b.innerText || b.getAttribute('aria-label') || '')); if (!rw) { closePopups(); await wait(400); const n2 = document.querySelector('button.mobile-find-npc'); if (n2) n2.click(); await wait(1500); rw = [...document.querySelectorAll('button.er-rs-npc-row')].find(b => /倉庫/.test(b.innerText || b.getAttribute('aria-label') || '') && !/旅館|血盟/.test(b.innerText || b.getAttribute('aria-label') || '')); } if (rw) { rw.click(); await wait(2500); } }
      const main = whm(); if (!main) throw new Error('倉庫對話沒打開');
      const tk = [...main.querySelectorAll('button')].find(b => /^取回物品$/.test((b.innerText || '').trim())); if (!tk) throw new Error('找不到「取回物品」'); tk.click(); await wait(2000);
      const d = [...document.querySelectorAll('section.er-wh2')].find(visible); if (!d) throw new Error('領出畫面沒打開');
      const al = [...d.querySelectorAll('button')].find(b => (b.innerText || '').trim() === '全部'); if (al) { al.click(); await wait(700); }
      const inv = {}; [...d.querySelectorAll('.er-wh2-item')].forEach(b => { const tx = (b.innerText || '').trim(), n = ((b.querySelector('.er-wh2-name') || {}).textContent || tx.split('\n')[0]).trim(), c = num((tx.match(/庫存\s*([\d,]+)/) || [])[1] || ((b.querySelector('.er-wh2-count') || {}).textContent || '').replace(/[^\d,]/g, '')); if (n) inv[n] = (inv[n] || 0) + (c || 1); });
      const cx = [...d.querySelectorAll('button')].find(b => (b.innerText || '').trim() === '取消'); if (cx) { cx.click(); await wait(500); } closePopups(); await wait(500);
      GM_setValue('whInv' + slot, { t: Date.now(), by: acc.c, items: inv }); log(`📦 讀倉庫：${Object.keys(inv).length} 種`);
    } catch (e) { log('⚠ 讀倉庫失敗：' + e.message); closePopups(); }
    GM_setValue('hold' + slot, held); GM_setValue('holdAuto' + slot, 0);
  }
  setInterval(() => { const q = GM_getValue('whReadq' + slot, 0); if (!q || craftBusy || whBusy || supplyBusy || cmdBusy || cfgBusy || CONSOLE_ONLY || DEAD || step !== 'done') return; GM_setValue('whReadq' + slot, 0); craftBusy = true; whRead().finally(() => { craftBusy = false; const c = GM_getValue('cfgq' + slot, []) || []; if (!c.some(x => x.bag)) { c.push({ bag: 1 }); GM_setValue('cfgq' + slot, c); } }); }, 5000);
  setInterval(() => { const J = GM_getValue('craftq' + slot, null); if (!J || J.st || craftBusy || CONSOLE_ONLY || DEAD || step !== 'done' || whBusy || supplyBusy || cmdBusy || cfgBusy || mktBusy || (typeof ruiBusy !== 'undefined' && ruiBusy) || (typeof sellBusy !== 'undefined' && sellBusy)) return;
    if (Date.now() - J.t > 30 * 60000) { J.st = 'fail'; J.res = ['✗ 排了超過 30 分鐘沒開始，取消']; GM_setValue('craftq' + slot, J); return; }
    craftBusy = true; J.st = 'run'; J.start = Date.now(); GM_setValue('craftq' + slot, J); craftRun(J).finally(() => { craftBusy = false; }); }, 5000);
  // ════════ 補給守門員：每一筆自動購買都檢查，不對就馬上修正／停掉並推播 ════════
  const SUP_ONE = 20000, SUP_HOUR = 100000;   // 清單外／超量的單筆超過 2 萬、或 1 小時內自動補給超過 10 萬 → 停掉原地自動補給
  let supFixAt = 0;
  async function supMaster(on) { try { closePopups(); await new Promise(r => _st(r, 400));
      const b = [...document.querySelectorAll('button')].find(x => visible(x) && /掛機設定/.test(x.innerText || '')); if (!b) return false; b.click(); await new Promise(r => _st(r, 1200));
      const cats = document.querySelector('.er-rs-cats'); if (!cats) return false; [...cats.querySelectorAll('button')].find(x => (x.innerText || '').trim() === '自動補給').click(); await new Promise(r => _st(r, 900));
      let R = cats; while (R && !/剩餘時間/.test(R.innerText || '')) R = R.parentElement; const m = R && [...R.querySelectorAll('input[type=checkbox]')].find(visible);
      if (m && m.checked !== on) { m.click(); await new Promise(r => _st(r, 500)); } const ok = !!m && m.checked === on; closePopups(); return ok; } catch (e) { return false; } }
  function supGuard(item, qty, amt) {
    try {
      const why = [], C = (GM_getValue('supCfg' + slot, null) || {}).items || {}, haste = GM_getValue('haste' + slot, false) === true;
      if (item === GREEN && haste) why.push(`已學會加速術卻買了${GREEN}`);
      if (item === GREEN && qty > 5) why.push(`${GREEN}只該補到 5 個，這次買了 ${qty} 個`);
      if (item && C[item] && qty > C[item][1]) why.push(`${item} 設定補到 ${C[item][1]}，這次買了 ${qty}`);
      if (item && Object.keys(C).length && !C[item]) why.push(`${item} 不在補給清單上`);
      const legit = item && C[item] && qty <= C[item][1] && item !== GREEN;   // 清單上本來就設定好的（例如你自己設的變形卷軸）不算異常
      if (amt >= SUP_ONE && !legit) why.push(`單筆花了 ${amt.toLocaleString()} 天幣`);
      const hr = ST.ev.filter(e => e[1] === 'spend' && e[2] === '自動補給' && Date.now() - e[0] < 3600e3).reduce((a, e) => a + e[3], 0);
      const stop = (amt >= SUP_ONE && !legit) || hr > SUP_HOUR; if (hr > SUP_HOUR) why.push(`1 小時內自動補給已花 ${hr.toLocaleString()} 天幣`);
      if (!why.length) return;
      const msg = `${acc.c}：${item || '某物品'}×${qty || '?'} 花 ${amt.toLocaleString()}｜${why.join('；')}`;
      log('🚨 補給異常：' + msg); const A = GM_getValue('supBad', []) || []; A.unshift([Date.now(), +slot, msg, stop]); GM_setValue('supBad', A.slice(0, 30));
      if (Date.now() - supFixAt < 60000) return; supFixAt = Date.now();
      _st(async () => {
        while (supplyBusy || whBusy || cfgBusy || cmdBusy) await new Promise(r => _st(r, 1500));
        if (stop) { const ok = await supMaster(false); log(ok ? '🛑 已關掉原地自動補給（避免繼續扣錢），請到中控確認後再打開' : '⚠ 關不掉原地自動補給，請手動處理'); notify('🚨 補給異常，已停掉自動補給', msg + '\n到中控檢查後按「重新打開自動補給」', 5); }
        else { await applySupply(false, true); notify('⚠ 補給異常，已自動修正', msg, 4); }
      }, 1500);
    } catch (e) {}
  }
  // 中控按「重新打開自動補給」
  setInterval(() => { const q = GM_getValue('supOn' + slot, 0); if (!q || CONSOLE_ONLY || DEAD || supplyBusy) return; GM_setValue('supOn' + slot, 0); supMaster(true).then(ok => log(ok ? '✅ 已重新打開原地自動補給' : '⚠ 打不開原地自動補給')); }, 5000);
  // ════════ 標準自動補給（每個帳號都一樣）：[物品, 低於, 補到] ════════
  const SUPPLY = [['紅色藥水', 5, 20], ['銀箭', 100, 500], ['肉', 5, 20], ['強化綠色藥水', 5, 5]];
  const SUPPLY_VER = 'v3:' + JSON.stringify(SUPPLY);
  const supNm = s => { s = String(s).trim(); const m = s.match(/^(.+?)\s*[\d,]+\s*天幣／/); return m ? m[1].trim() : s; };
  _st(() => { try { if (slot === '?') return; const c = GM_getValue('supCfg' + slot, null); if (c && c.items && Object.keys(c.items).some(n => /天幣／/.test(n))) { const o = {}; for (const n in c.items) o[supNm(n)] = c.items[n]; c.items = o; GM_setValue('supCfg' + slot, c); } const h = GM_getValue('supHi' + slot, null); if (h && Object.keys(h).some(n => /天幣／/.test(n))) { const o = {}; for (const n in h) o[supNm(n)] = h[n]; GM_setValue('supHi' + slot, o); } } catch (e) {} }, 6000);
  const GREEN = '強化綠色藥水';   // 每隻都只補到 5 個；學會加速術的（法師／妖精）從清單移除，每 3 小時檢查一次
  let supplyBusy = false;
  async function applySupply(manual, greenOnly) {
    if (supplyBusy || craftBusy) return; supplyBusy = true;
    const wait = ms => new Promise(r => _st(r, ms)), out = [];
    try {
      closePopups(); await wait(400);
      const b = [...document.querySelectorAll('button')].find(x => visible(x) && /掛機設定/.test(x.innerText || '')); if (!b) throw new Error('找不到「掛機設定」');
      b.click(); await wait(1200);
      const cats = document.querySelector('.er-rs-cats'); if (!cats) throw new Error('掛機設定沒打開');
      { const hb = [...cats.querySelectorAll('button')].find(x => (x.innerText || '').trim() === '補血'); if (hb) { hb.click(); await wait(900); }
        let H = cats; while (H && !/剩餘時間/.test(H.innerText || '')) H = H.parentElement;
        const hs = H && [...H.querySelectorAll('button,label,div,span')].find(x => /^加速術(尚未學會)?$/.test((x.innerText || '').trim()));
        if (hs) GM_setValue('haste' + slot, (hs.innerText || '').trim() === '加速術'); }
      const haste = GM_getValue('haste' + slot, false) === true;
      if (haste) {   // 會加速術：自動替寵物、召喚物上加速術，不喝綠水（省藥水錢）
        const hb = [...cats.querySelectorAll('button')].find(x => (x.innerText || '').trim() === '狩獵設定'); if (hb) { hb.click(); await wait(900); }
        let H = cats; while (H && !/剩餘時間/.test(H.innerText || '')) H = H.parentElement;
        const sub = H && [...H.querySelectorAll('button')].find(x => (x.innerText || '').trim() === '寵物與召喚'); if (sub) { sub.click(); await wait(900); }
        const cb = re => { for (const c of H.querySelectorAll('input[type=checkbox]')) { let q = c, t = ''; for (let k = 0; k < 4 && q; k++, q = q.parentElement) { t = (q.innerText || '').trim(); if (t.length > 4) break; } if (re.test(t)) return c; } return null; };
        for (const [re, want, nm] of [[/^替已召出的寵物施放加速魔法/, true, '寵物加速術'], [/^替召喚物施放加速魔法/, true, '召喚物加速術'], [/^寵物、召喚物身上沒有加速時自動喝綠水/, false, '寵物喝綠水']]) {
          const c = cb(re); if (!c) { out.push(`✗ 找不到「${nm}」`); continue; }
          if (c.checked !== want) { c.click(); await wait(400); out.push(`${c.checked === want ? '✓' : '✗'} ${nm}${want ? '開' : '關'}`); } }
      }
      [...cats.querySelectorAll('button')].find(x => (x.innerText || '').trim() === '自動補給').click(); await wait(900);
      let R = cats; while (R && !/剩餘時間/.test(R.innerText || '')) R = R.parentElement; if (!R) throw new Error('找不到補給面板');
      const rows = () => { const m = {}; [...R.querySelectorAll('button')].filter(x => (x.innerText || '').trim() === '移除').forEach(rm => {
        let r = rm; for (let i = 0; i < 6 && r && r.querySelectorAll('input:not([type=checkbox])').length < 2; i++) r = r.parentElement;
        if (!r || r.querySelectorAll('input:not([type=checkbox])').length !== 2) return;
        for (const name of SUPPLY.map(x => x[0]).concat([GREEN])) if ([...r.querySelectorAll('*')].some(e => e.children.length === 0 && (e.textContent || '').trim() === name)) m[name] = r; }); return m; };
      const master = [...R.querySelectorAll('input[type=checkbox]')].find(visible); if (master && !master.checked) { master.click(); out.push('開啟原地自動補給'); await wait(300); }
      const auto = GM_getValue('potAuto', true) !== false, adj = [];
      if (auto) POT.forEach((nm, k) => { const r = potRate(slot, k + 1); if (r == null) return; const base = SUPPLY.find(x => x[0] === nm); if (!base) return;
        let lo = Math.ceil(r * 0.25), hi = Math.ceil(r * 0.75); if (nm === '銀箭') { lo = Math.max(100, Math.ceil(lo / 100) * 100); hi = Math.max(lo + 100, Math.ceil(hi / 100) * 100); hi = Math.min(hi, 3000); } else { lo = Math.min(Math.max(lo, 5), 200); hi = Math.min(Math.max(hi, lo + 10), 400); }
        adj.push([nm, lo, hi, r]); });
      GM_setValue('potAdj' + slot, { t: Date.now(), a: adj.map(x => [x[0], x[1], x[2], Math.round(x[3])]) });
      const LIST = (greenOnly ? adj.map(x => [x[0], x[1], x[2]]) : SUPPLY.filter(x => x[0] !== GREEN).map(x => adj.find(a => a[0] === x[0]) ? adj.find(a => a[0] === x[0]).slice(0, 3) : x)).concat(haste ? [] : [[GREEN, 5, 5]]);
      if (haste && rows()[GREEN]) { const rm = [...rows()[GREEN].querySelectorAll('button')].find(x => (x.innerText || '').trim() === '移除'); if (rm) { rm.click(); await wait(700); } out.push(rows()[GREEN] ? `✗ 有加速術，但${GREEN}移除失敗` : `已學會加速術 → 移除${GREEN}`); }
      for (const [name, lo, hi] of LIST) {
        let r = rows()[name];
        if (!r) {   // 清單裡沒有 → 從「新增物品」加進來。遊戲一加進來就用預設「補到 20」立刻買，所以先關掉原地自動補給，設好數量再打開
          const mst = [...R.querySelectorAll('input[type=checkbox]')].find(visible); if (mst && mst.checked) { mst.click(); await wait(500); }
          const add = [...R.querySelectorAll('button')].find(x => visible(x) && /^(新增物品|＋新增)$/.test((x.innerText || '').trim())); if (add) { add.click(); await wait(900); }
          const pick = [...R.querySelectorAll('button,li,div')].find(x => visible(x) && new RegExp('^' + name + '\\s*｜').test((x.innerText || '').trim()) && ![...x.children].some(c => new RegExp('^' + name + '\\s*｜').test((c.innerText || '').trim())));
          if (pick) { pick.click(); await wait(1200); }
          if (!rows()[name]) { const back = [...R.querySelectorAll('button')].find(x => visible(x) && (x.innerText || '').trim() === '補貨清單'); if (back) { back.click(); await wait(1000); } }
          for (let k = 0; k < 6 && !rows()[name]; k++) await wait(500);
          r = rows()[name];
          if (r) { const [a0, z0] = r.querySelectorAll('input:not([type=checkbox])'); setVal(a0, String(lo)); a0.dispatchEvent(new Event('blur', { bubbles: true })); await wait(300); setVal(z0, String(hi)); z0.dispatchEvent(new Event('blur', { bubbles: true })); await wait(400); }
          const mst2 = [...R.querySelectorAll('input[type=checkbox]')].find(visible); if (mst2 && !mst2.checked) { mst2.click(); await wait(400); }
          if (!r) { out.push(`✗ ${name}：加不進清單`); continue; }
        }
        const [a, z] = r.querySelectorAll('input:not([type=checkbox])');
        if (+a.value !== lo) { setVal(a, String(lo)); a.dispatchEvent(new Event('blur', { bubbles: true })); await wait(250); }
        if (+z.value !== hi) { setVal(z, String(hi)); z.dispatchEvent(new Event('blur', { bubbles: true })); await wait(250); }
        out.push(`${+a.value === lo && +z.value === hi ? '✓' : '✗'} ${name} ${a.value}→${z.value}`);
      }
      { const C = {}; [...R.querySelectorAll('button')].filter(x => (x.innerText || '').trim() === '移除').forEach(rm => { let r = rm; for (let i = 0; i < 6 && r && r.querySelectorAll('input:not([type=checkbox])').length < 2; i++) r = r.parentElement;
          if (!r) return; const ins = r.querySelectorAll('input:not([type=checkbox])'); if (ins.length !== 2) return; const tx = (r.innerText || '').trim(), nm = supNm(tx.split('\n')[0]), pm = tx.match(/([\d,]+)\s*天幣／(\d*)/); C[nm] = [+ins[0].value, +ins[1].value, pm ? num(pm[1]) / (+pm[2] || 1) : 0]; });
        GM_setValue('supCfg' + slot, { t: Date.now(), on: !![...R.querySelectorAll('input[type=checkbox]')].find(x => visible(x) && x.checked), items: C });
        const sh = GM_getValue('supHi' + slot, {}) || {}; for (const nm in C) { const [lo2, hi2, pr] = C[nm]; if (pr * hi2 >= SUP_ONE && nm !== GREEN && sh[nm] !== hi2) { sh[nm] = hi2; GM_setValue('supHi' + slot, sh); out.push(`⚠ ${nm} 補到 ${hi2} 個一次最多要花 ${Math.round(pr * hi2).toLocaleString()} 天幣，確認是你要的`); } } }
      const ok = out.every(t => !t.startsWith('✗'));
      if (!greenOnly) GM_setValue('supply' + slot, SUPPLY_VER);   // 有項目加不進去也不再重試（會寫在紀錄）
      GM_setValue('greenAt' + slot, Date.now());
      if (out.some(t => /^⚠/.test(t)) && Date.now() - GM_getValue('supWarn' + slot, 0) > 864e5) { GM_setValue('supWarn' + slot, Date.now()); notify('⚠ 補給清單有高價項目：' + acc.c, out.filter(t => /^⚠/.test(t)).join('\n'), 3); }
      if (!greenOnly || out.some(t => !/^✓/.test(t)) || adj.length) log('🧺 ' + (greenOnly ? '補給檢查' : '標準補給') + '：' + out.join('、') + (adj.length ? `（依實際用量：${adj.map(x => x[0] + ' 每小時約 ' + Math.round(x[3])).join('、')}）` : ''));
      if (manual) alert('標準補給\n' + out.join('\n')); else closePopups();
    } catch (e) { log('⚠ 標準補給沒套用：' + e.message); if (manual) alert('沒套用：' + e.message); }
    supplyBusy = false;
  }
  // 每個帳號開始掛機後自動套用一次（設定改過版本才會再套）
  setInterval(() => { if (step !== 'done' || Date.now() - (applySupply.last || 0) < 30 * 60000) return;
    if (GM_getValue('supply' + slot, '') !== SUPPLY_VER) { applySupply.last = Date.now(); applySupply(false); }
    else if (Date.now() - GM_getValue('greenAt' + slot, 0) > 3 * 3600e3) { applySupply.last = Date.now(); applySupply(false, true); } }, 45000);

  // 把散在畫面上的按鈕全部收進 ☰ 選單
  {
    const menu = document.getElementById('pipiMenu');
    const sellBtn = document.createElement('button'); sellBtn.textContent = '🛒 販賣清單（增加／刪除）';
    sellBtn.style.cssText = 'padding:6px 10px;border-radius:8px;border:0;font:bold 13px sans-serif;cursor:pointer;color:#fff;background:#375a9e';
    sellBtn.onclick = openSell;
    const cbtn = document.getElementById('pipiConBtn');
    const tabBtn = document.createElement('button'); tabBtn.textContent = '🖥 中控開成獨立分頁';
    tabBtn.style.cssText = sellBtn.style.cssText; tabBtn.onclick = () => window.open('https://pipilineage.com/robots.txt?pipiConsole=1', 'pipiConsole');
    const supBtn = document.createElement('button'); supBtn.textContent = '🧺 套用標準補給（這個帳號）'; supBtn.style.cssText = sellBtn.style.cssText; supBtn.onclick = () => { menu.style.display = 'none'; applySupply(true); };
    for (const el of [cbtn, sb, sellBtn, supBtn, dbg]) { if (!el) continue; el.style.position = 'static'; el.style.borderRadius = '8px'; menu.appendChild(el); }
    if (cbtn) cbtn.onclick = () => { menu.style.display = 'none'; window.open('https://pipilineage.com/robots.txt?pipiConsole=1', 'pipiConsole'); };   // 中控一律開成新分頁，不蓋住遊戲畫面
  }
  if (CONSOLE_ONLY) { document.title = '🎮 皮皮中控'; _si(() => { if (document.title !== '🎮 皮皮中控') document.title = '🎮 皮皮中控'; }, 3000); showConsole(); const x = document.querySelector('#pcX'); if (x) x.style.display = 'none'; }
})();
