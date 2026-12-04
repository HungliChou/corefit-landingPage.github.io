import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

// #root 裡是 build 時預渲染的 HTML（給爬蟲看，見 scripts/prerender.mjs）。刻意用 createRoot 重新渲染、取代它，
// 而不是 hydrateRoot：中文斷行（Intl.Segmenter）、matchMedia 版面與 reduced-motion 在瀏覽器端才決定，
// 和 build 時的輸出不保證一致，hydrate 會出現 mismatch 錯誤。原因見 README「預渲染與 AI 爬蟲」。
const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
