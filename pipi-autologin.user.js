// ==UserScript==
// @name         皮皮經典天堂 自動重整＋登入＋ATS掛機（含24小時紀錄）
// @namespace    xsos32
// @version      3.1.0
// @description  載入器：每次開頁自動從 GitHub 下載最新主程式執行，之後改版不用再按更新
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

// 主程式放在 GitHub 的 pipi-core.js。每次開頁先下載最新版；下載失敗就用上次存下來的版本。
(function () {
  const URL = 'https://raw.githubusercontent.com/xsos32-design/pipi-script/main/pipi-core.js?t=' + Math.floor(Date.now() / 60000);
  let ran = false;
  const run = code => {
    if (ran || !code) return; ran = true;
    try { eval(code); } catch (e) { console.error('[pipi] 主程式錯誤', e); }
  };
  const fallback = () => run(GM_getValue('coreCache', ''));
  try {
    GM_xmlhttpRequest({
      method: 'GET', url: URL, timeout: 15000,
      onload: r => {
        if (r.status === 200 && /CORE_VERSION/.test(r.responseText)) { GM_setValue('coreCache', r.responseText); run(r.responseText); }
        else fallback();
      },
      onerror: fallback, ontimeout: fallback,
    });
  } catch (e) { fallback(); }
  setTimeout(fallback, 20000);
})();
