// ==UserScript==
// @name         皮皮經典天堂 自動重整＋登入＋ATS掛機（含24小時紀錄）
// @namespace    xsos32
// @version      3.2.1
// @icon         https://raw.githubusercontent.com/xsos32-design/pipi-script/main/img/app-icon-64.png
// @icon64       https://raw.githubusercontent.com/xsos32-design/pipi-script/main/img/app-icon-180.png
// @description  載入器：先用存好的主程式立刻開始（不用等下載），同時在背景檢查 GitHub 有沒有新版
// @match        https://pipilineage.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        GM_info
// @grant        GM_openInTab
// @connect      ntfy.sh
// @connect      raw.githubusercontent.com
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/xsos32-design/pipi-script/main/pipi-autologin.user.js
// @downloadURL  https://raw.githubusercontent.com/xsos32-design/pipi-script/main/pipi-autologin.user.js
// ==/UserScript==

// 主程式放在 GitHub 的 pipi-core.js。
// 3.2.0 加速：有存好的版本就立刻執行，不等下載；背景下載到新版就存起來，並通知各視窗（中控會出現「有新版」按鈕，遊戲視窗會自己重整換上）。
(function () {
  const BASE = 'https://raw.githubusercontent.com/xsos32-design/pipi-script/main/pipi-core.js';
  const verOf = t => ((t || '').match(/CORE_VERSION = '([\d.]+)'/) || [])[1] || '0.0.0';
  const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
  let ran = false, runVer = '0.0.0';
  const run = code => {
    if (ran || !code) return; ran = true; runVer = verOf(code);
    try { eval(code); } catch (e) { console.error('[pipi] 主程式錯誤', e); }
  };
  const got = code => {   // 下載到一份主程式
    if (!/CORE_VERSION/.test(code)) return;
    const v = verOf(code), old = verOf(GM_getValue('coreCache', ''));
    if (cmp(v, old) > 0 || !GM_getValue('coreCache', '')) GM_setValue('coreCache', code);   // 只有變新才寫（每次寫 30 多萬字很慢）
    if (!ran) run(code);
    else if (cmp(v, runVer) > 0 && cmp(v, GM_getValue('latestVer', '0.0.0')) > 0) GM_setValue('latestVer', v);   // 通知：有新版
  };
  const download = () => {
    try {
      GM_xmlhttpRequest({ method: 'GET', url: BASE + '?t=' + Math.floor(Date.now() / 60000), timeout: 15000,
        onload: r => { if (r.status === 200) got(r.responseText); else if (!ran) run(GM_getValue('coreCache', '')); },
        onerror: () => { if (!ran) run(GM_getValue('coreCache', '')); }, ontimeout: () => { if (!ran) run(GM_getValue('coreCache', '')); } });
    } catch (e) { if (!ran) run(GM_getValue('coreCache', '')); }
  };
  const cached = GM_getValue('coreCache', '');
  if (cached && /CORE_VERSION/.test(cached)) run(cached);   // 有存好的就馬上跑
  download();   // 同時背景下載最新版
  setTimeout(() => { if (!ran) run(GM_getValue('coreCache', '')); }, 20000);
  // 之後每 10 分鐘只抓檔案開頭幾百字看版本號，有新版才整份下載
  setInterval(() => {
    try {
      GM_xmlhttpRequest({ method: 'GET', url: BASE + '?v=' + Math.floor(Date.now() / 60000), headers: { Range: 'bytes=0-400' }, timeout: 15000,
        onload: r => { const v = verOf(r.responseText); if (cmp(v, runVer) > 0 && cmp(v, verOf(GM_getValue('coreCache', ''))) > 0) download(); } });
    } catch (e) {}
  }, 10 * 60000);
})();
