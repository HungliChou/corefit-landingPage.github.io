// 官網流量分析：Google Analytics 4（網站資料串流「CoreFit 官網」，和 App 同一個 GA4 資源）。
// 每一頁的 <head> 只放一行 <script src="/ga.js" async></script>，評估 ID 只改這裡。
// - 不開 Google 信號、不開廣告個人化。
// - 歐洲經濟區、英國、瑞士的訪客預設不設定分析 Cookie（Consent Mode：analytics_storage denied），
//   官網目前沒有同意橫幅；其他地區照常統計。隱私權政策第七節有寫。
(function () {
  var ID = 'G-SS70YG1FJT';
  if (!/(^|\.)corefit-ai\.com$/.test(location.hostname)) return; // 本機預覽、build 預渲染都不送
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  var EEA = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IS', 'IE', 'IT', 'LV', 'LI',
    'LT', 'LU', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'GB', 'CH'];
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', region: EEA });
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('js', new Date());
  gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);
})();
