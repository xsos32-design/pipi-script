// ==UserScript==
// @name         皮皮經典天堂 自動重整＋登入＋ATS掛機（含24小時紀錄）
// @namespace    xsos32
// @version      2.4.0
// @description  每小時重整、自動登入選角色、按 ATS 開始掛機；全程寫紀錄，每 6 小時自動匯出到「下載」資料夾
// @match        https://pipilineage.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/xsos32-design/pipi-script/main/pipi-autologin.user.js
// @downloadURL  https://raw.githubusercontent.com/xsos32-design/pipi-script/main/pipi-autologin.user.js
// ==/UserScript==

(function () {
  'use strict';

  // 密碼不寫在腳本裡：請用 Tampermonkey 選單「🔑 設定共用密碼」輸入一次（存在你自己的瀏覽器，更新腳本不會洗掉）
  const PASSWORD = GM_getValue('pw', '');

  const RELOAD_HOURS = 1;          // 幾小時重整一次
  const SLOTS = 5;                 // 幾組帳號
  const EXPORT_HOURS = 6;          // 每幾小時自動匯出一次紀錄（由第 1 組分頁負責）
  const RETRY_MIN = 3;             // 流程卡住時，幾分鐘後提早重整再試
  const MAX_RETRY = 3;             // 同一小時內最多提早重試幾次
  const HUNT_MAP = '眠龍洞穴3樓';    // 角色被送回村莊時，找傳送師傳回這張地圖

  const DEFAULTS = [
    ['xsos32', '大嶼山龍家俊'],
    ['xsos33', '大嶼山大陸雞'],
    ['xsos34', '大嶼山陳月光'],
    ['xsos35', '大嶼山十一姑'],
    ['xsos36', '大嶼山柳丁'],
  ];

  // ════════ 紀錄（5 個分頁共用，保留 24 小時）════════
  const LOG_KEY = 'pipiLog';
  const pad = n => String(n).padStart(2, '0');
  const ts = d => `${d.getMonth() + 1}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  let slot = '?';
  function log(msg) {
    try {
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
  slot = sessionStorage.getItem('pipiSlot');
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
  let acc = GM_getValue('acc' + slot, null);
  if ((!acc || !acc.p) && PASSWORD) {
    const d = DEFAULTS[+slot - 1];
    acc = { u: d[0], p: PASSWORD, c: d[1] };
  }
  if (!acc || !acc.u || !acc.p) {
    log('❌ 密碼沒設定，停止');
    const w = document.createElement('div');
    w.textContent = '⚠ 皮皮腳本：請點 Tampermonkey 圖示 →「🔑 設定共用密碼」，設定後重新整理';
    w.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483647;background:#b00020;color:#fff;font:bold 16px sans-serif;padding:10px;text-align:center';
    document.documentElement.appendChild(w);
    return;
  }

  const tag = `[${slot}] `;
  setInterval(() => { if (!document.title.startsWith(tag)) document.title = tag + document.title; }, 3000);

  // ════════ 工具 ════════
  function setVal(el, v) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function visible(el) { return el && el.offsetParent !== null; }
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
  let step = 'login', charClicked = 0, lastStep = '';
  const started = Date.now();
  const retry = +(sessionStorage.getItem('pipiRetry') || 0);
  log(`🔄 頁面載入（${retry ? '第' + retry + '次重試' : '定時重整'}）`);

  // 除錯小框
  const dbg = document.createElement('div');
  dbg.style.cssText = 'position:fixed;left:4px;top:120px;z-index:2147483647;background:rgba(0,0,0,.8);color:#0f0;font:12px monospace;padding:4px 6px;white-space:pre;pointer-events:none;border:1px solid #0f0';
  document.documentElement.appendChild(dbg);
  setInterval(() => {
    const a = [...document.querySelectorAll('button.mobile-ats')];
    dbg.textContent =
      `腳本第${slot}組  步驟:${step}  重試:${retry}\n` +
      `狩獵待機:${leaf(/狩獵待機/) ? '有' : '無'}  自動狩獵中:${leaf(/自動狩獵中/) ? '有' : '無'}\n` +
      `ATS按鈕:${a.map(b => `${visible(b) ? '顯示' : '隱藏'}:${norm(b)}:running=${b.dataset.running}`).join(' | ') || '找不到'}\n` +
      `戰報:${contTries} 離線提醒:${offTries} ATS:${atsTries}  下次重整:${new Date(due).toLocaleTimeString()}`;
    if (step !== lastStep) { log(`➡ 步驟 ${lastStep || '開始'} → ${step}`); lastStep = step; }
  }, 1000);

  function finishOk(why) {
    step = 'done'; clearInterval(timer);
    sessionStorage.setItem('pipiRetry', '0');
    log(`✅ 掛機中（${why}），花了 ${Math.round((Date.now() - started) / 1000)} 秒`);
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

  const timer = setInterval(() => {
    try {
      if (Date.now() - started > 15 * 60 * 1000) { giveUp('15 分鐘內沒完成'); return; }
      const sel = document.getElementById('selectScreen');

      // 「已因閒置登出」→ 按「返回帳號登入」，回到登入流程
      const backLogin = [...document.querySelectorAll('button,a')].find(b => visible(b) && /^返回帳號登入/.test(norm(b)));
      if (backLogin) { press(backLogin); step = 'login'; charClicked = 0; log('💤 被閒置登出，按「返回帳號登入」重新登入'); return; }
      // 連線中斷超過 2 分鐘 → 重整
      if (leaf(/連線中斷/)) {
        if (!discAt) { discAt = Date.now(); log('📡 連線中斷，等待重新連線'); }
        else if (Date.now() - discAt > 2 * 60 * 1000) { log('📡 連線中斷超過 2 分鐘，重整'); location.reload(); }
        return;
      } else discAt = 0;
      // 在村莊（安全區），ATS 按鈕不會出現 → 記下來並在標題標示
      if (step === 'game' && leaf(/安全區休息中/) && Date.now() - gameAt > 15000) {
        if (!townLogged) { townLogged = true; log('🏠 角色在村莊（安全區休息中），找傳送師回「' + HUNT_MAP + '」'); }
        if (!document.title.includes('村莊')) document.title = `[${slot}] ⚠村莊 ` + document.title.replace(/^\[\d\] /, '');
        if (Date.now() - townAt < 2500) return;          // 每步之間等一下
        townAt = Date.now();
        if (townTries >= 12) { giveUp('在村莊找不到傳送到「' + HUNT_MAP + '」的選項'); return; }
        townTries++;
        const inChat = e => !!e.closest('[class*=chat],[class*=log],[class*=Chat],[class*=Log]');
        const mapRe = new RegExp(HUNT_MAP.replace(/\s+/g, '').split('').join('\\s*'));
        // ① 傳送師的目的地清單裡有眠龍洞穴 3 樓 → 點它
        const dest = [...document.querySelectorAll('button,a,li,div,span,[role=button]')]
          .find(e => visible(e) && !inChat(e) && mapRe.test(norm(e)) && norm(e).length < 40 && ![...e.children].some(c => visible(c) && mapRe.test(norm(c))));
        if (dest) { press(dest); destAt = Date.now(); log('🧭 點傳送目的地：' + norm(dest).slice(0, 30)); return; }
        // ② 點完目的地後的確認鈕
        if (destAt && Date.now() - destAt < 15000) {
          const ok = [...document.querySelectorAll('button,[role=button]')].find(b => visible(b) && !inChat(b) && /^(確定|傳送|是|前往|確認傳送|確定傳送)$/.test(norm(b)));
          if (ok) { press(ok); log('🧭 按確認「' + norm(ok) + '」'); }
          return;
        }
        // ③ 「找尋NPC」面板已開 → 依序點傳送師
        const tps = [...document.querySelectorAll('button,li,div,[role=button]')]
          .filter(e => visible(e) && !inChat(e) && /傳送師/.test(norm(e)) && norm(e).length < 30 && ![...e.children].some(c => visible(c) && /傳送師/.test(norm(c))));
        const rows = tps.filter(e => !/傳送師・/.test(norm(e)) || e.closest('[class*=panel],[class*=modal],[class*=dialog],[class*=list]'));
        if (rows.length) { const r = rows[tpIdx % rows.length]; tpIdx++; press(r); log('🧭 找傳送師：' + norm(r).slice(0, 20)); return; }
        // ④ 打開「找尋NPC」
        const find = document.querySelector('button.mobile-find-npc') || btnByText('找尋NPC');
        if (find && visible(find)) { press(find); log('🧭 打開「找尋NPC」'); }
        else log('⚠ 村莊：找不到「找尋NPC」按鈕｜' + snapshot());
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
        return;
      }

      if (step === 'char') {
        if (!visible(sel)) { if (inGame()) { step = 'game'; gameAt = Date.now() - 8000; } return; }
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
        const cont = contTries < 2 && leaf(/繼續我的冒險/);
        if (cont) { press(cont); contTries++; gameAt = Date.now(); log('📜 按「繼續我的冒險」'); return; }
        if (Date.now() - gameAt < 8000) return;

        const idle = !!leaf(/狩獵待機/);
        const running = !idle && !!leaf(/自動狩獵中/);

        // 離線掛機提醒
        const offTitle = leaf(/^離線掛機提醒$/);
        if (offTitle) {
          const box = offTitle.closest('[class*=modal],[class*=dialog],[class*=popup],[class*=panel]') || document;
          const lbl = [...box.querySelectorAll('label,span,div')].find(e => visible(e) && norm(e) === '今日不再提醒');
          const cb = (lbl && (lbl.querySelector('input[type=checkbox]') ||
            (lbl.parentElement && lbl.parentElement.querySelector('input[type=checkbox]')))) || box.querySelector('input[type=checkbox]');
          if (cb && !cb.checked) { cb.click(); log('☑ 勾「今日不再提醒」'); return; }
          const okBtn = [...box.querySelectorAll('button,[role=button]')].find(b => visible(b) && norm(b) === '確定');
          if (okBtn) { press(okBtn); offTries++; atsTries = 0; atsAt = Date.now(); log('🔔 關掉「離線掛機提醒」'); return; }
          const x = box !== document && [...box.querySelectorAll('button,[role=button]')].find(b => visible(b) && /^[×✕xX]?$/.test((b.innerText || '').trim()));
          if (x) { press(x); offTries++; atsTries = 0; atsAt = Date.now(); log('🔔 按 × 關掉「離線掛機提醒」'); }
          else log('⚠ 看到「離線掛機提醒」但找不到確定／×');
          return;
        }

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
          if (!ats) { if (Date.now() - gameAt > 60000) giveUp('找不到 ATS 按鈕'); return; }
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

  // 每 10 分鐘記一次狀態（確認掛機有沒有被中斷）
  setInterval(() => {
    if ([...document.querySelectorAll('button,a')].some(b => visible(b) && /^返回帳號登入/.test(norm(b)))) { log('💤 巡檢：發現閒置登出，重整重新登入'); sessionStorage.setItem('pipiRetry', '0'); location.reload(); return; }
    if (step !== 'done' && step !== 'fail') return;
    const idle = !!leaf(/狩獵待機/);
    log(idle ? '⚠ 巡檢：變成「狩獵待機」（掛機中斷了）' : '🟢 巡檢：仍在掛機');
    if (idle) { sessionStorage.setItem('pipiRetry', '0'); location.reload(); }
  }, 3 * 60 * 1000);

  // ════════ 定時重整 ════════
  const jitter = (+slot - 1) * 60 * 1000;
  const due = started + RELOAD_HOURS * 3600 * 1000 + jitter;
  const checkReload = () => {
    if (Date.now() >= due) { sessionStorage.setItem('pipiRetry', '0'); log('⏰ 時間到，定時重整'); location.reload(); }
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
})();
