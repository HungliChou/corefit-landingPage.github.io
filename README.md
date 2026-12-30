# CoreFit 官網

CoreFit（iPhone AI 健身課表 App）的官網，網址 <https://www.corefit-ai.com/>（`/` 繁體中文、`/en/` 英文）。

- 技術：Vite + React 19，樣式用 Tailwind Play CDN（設定在 `public/tw-config.js`）＋ `index.css`。
- 文案全部集中在 `constants.tsx`（中英兩份），元件內不寫死文字。
- 法律頁面（`public/privacy`、`public/terms`、`public/delete-account` 與 `public/en/*`）是獨立的靜態 HTML，網址不可更動。
- `download/` 是 App 分享卡片與 QR code 使用的 `/download/` 導轉頁（部署時由 workflow 複製到 `dist/`），網址不可更動。

## 本機開發

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 輸出到 dist/（含預渲染，見下一節）
npm run preview  # 預覽 build 結果
```

本機預覽法律頁面與 `/download/` 前，要先手動做一次 workflow 的複製步驟（`vite build` 不會輸出這些檔案，少了會看到 logo 破圖、`/download/` 404；正式站由 CI 補上，不受影響）：

```bash
npm run build && cp -r download dist/ && cp logo.png logo-384.webp dist/ && npm run preview
```

## 預渲染與 AI 爬蟲（GEO）

GPTBot、OAI-SearchBot、ClaudeBot、PerplexityBot 等 AI 爬蟲不執行 JavaScript，所以 `npm run build` 會把整頁先渲染成 HTML：

1. `vite build`：一般的瀏覽器 build（`dist/`）。
2. `vite build --ssr entry-server.tsx`：把同一份 React 程式打包成 Node 模組到 `dist-ssr/`（不會部署、已 gitignore；設定在 `vite.config.ts` 的 `isSsrBuild` 分支，不複製 `public/`）。
3. `node scripts/prerender.mjs`：
   - 用 `react-dom/server` 的 `renderToString` 渲染中、英兩頁，取代 `dist/index.html`、`dist/en/index.html` 裡 `#root` 的靜態 fallback。原始 HTML 因此含有首屏、功能、方案與每一題 FAQ（問題與答案）的完整文字（中文頁約 5 KB → 約 100 KB、英文頁約 5 KB → 約 75 KB）。
   - 把 HTML `<head>` 裡的 `<!--app-head-->` 標記換成 JSON-LD（`seo.ts` 產生：`Organization`（含頁尾社群帳號的 `sameAs`）、`WebSite`、`MobileApplication`、`FAQPage`），以及一段 `<noscript>` 樣式（沒有 JS 時，把 framer-motion 寫在行內的進場起始狀態 `opacity:0` 蓋掉）。
   - 檢查 HTML 裡的 FAQ 與 JSON-LD 的 `FAQPage` 逐題一致、三個方案名稱都在 HTML 裡；任何一項對不上就讓 build 失敗（CI 不會部署）。

注意：

- **JSON-LD 不要手寫在 HTML 裡**，改 `seo.ts`；文字一律取自 `constants.tsx`／`config.ts`，所以文案與 `APP_STATUS` 一改就自動同步（FAQ 第一題依上架狀態切換；`downloadUrl` 只在 `IS_LIVE` 時才加）。
- **瀏覽器端不做 hydration**：`index.tsx` 仍用 `createRoot`，載入後重新渲染、取代預渲染的 HTML（畫面相同，使用者感覺不到）。原因是第一次渲染沒辦法保證和 build 時一致：中文斷行（`CjkText` 用 `Intl.Segmenter` 斷詞，Node 與各瀏覽器的 ICU 斷詞結果不同）、桌機／手機的功能區版面（`matchMedia`）、reduced-motion 都在瀏覽器端才決定；用 `hydrateRoot` 會出現 hydration mismatch 錯誤並整頁重繪。預渲染的 HTML 是給爬蟲與 JS 載入前看的快照。
- 元件的第一次 render 不能直接讀 `window`／`document`／`localStorage`（build 時在 Node 執行）；要讀就放在 `useEffect` 裡或先檢查 `typeof window`。
- 本機看預渲染結果：`npm run build && npx vite preview`，再 `curl -A GPTBot http://localhost:4173/`。

`public/llms.txt`（<https://www.corefit-ai.com/llms.txt>）是給 AI 工具讀的網站摘要（[llms.txt](https://llmstxt.org/) 慣例）：只寫網站上已經寫過的事實，文案、方案內容或上架狀態改了要一起改（不會自動同步）。

## 部署

推送到 `main` 後，GitHub Actions（`.github/workflows/deploy.yml`）會自動 build 並部署到 GitHub Pages（自訂網域 www.corefit-ai.com）。

## 媒體素材

`public/media/` 內的檔案由原始素材轉出：

| 檔案 | 來源 | 備註 |
|---|---|---|
| `ui-{zh,en}-<name>.webp`、`@2x`（1x 寬 400px、@2x 寬 800px）、`app-{zh,en}-{plan,demo}.webp`（只給分享圖 `tools/og.html` 用，640px）、`public/coach/media/c{1..9}-{zh,en}.webp`（教練頁） | 2026-12-30 全部換成新介面：Leo 的 Mac mini `~/uip/store1228/raw5/`（iPhone 18 Pro Max 模擬器原圖 1320×2868，App 為 corefit bb755ede；拍法 `~/uip/store1228/run6.sh`、`run7.sh`，全部是示範資料） | `python tools/build_shots.py <原圖資料夾>`（需要 Pillow）。裁切範圍都寫在腳本裡；跑完會印出 1x 高度，要和 `components/Story.tsx` 的 `UI_H` 一致。`ui-*-calendar`、`ui-*-matrix` 目前沒有頁面使用，仍是舊介面；`ui-*-demo` 也沒有頁面使用（改放 `demo-3d.mp4`） |
| 首頁教練版區塊（`#coach`，`components/Coach.tsx`）的兩張畫面 | 直接引用教練版介紹頁的裁圖 `public/coach/media/c3-{zh,en}.webp`（完成矩陣）與 `c9-{zh,en}.webp`（套票與收款紀錄），路徑寫在 `constants.tsx` 的 `coach.shots` | 重新裁 `public/coach/media/` 時首頁會一起變。2026-12-30 起是深灰底、手機畫面不傾斜（`tools/build_shots.py`） |
| `flow-{zh,en}.mp4`（H.264，只提供 MP4，720×1280，CRF 26） | `~/Desktop/CoreFit_上架素材/04_影片/05_官網版_智能填重新版_1113/FLOW_dark_v2_sf1113/instagram/`（2026-11-13 智能填重段 8.0–12.8 秒換新版 UI；2026-11-14 智能填重標籤改「雙重漸進超負荷」＋「讓有效強度帶你有效進步」、拿掉「已寫入今天的課表」、輪播標籤改「教練版 - 團隊分析」「教練版 - 學員完成日誌」，原始檔與重做流程 `~/.claude/projects/-Users-leochou-Documents-GitHub-trainflow/p5_work/web_videos_1113/flow/finish_1114.sh`；原母帶 `CoreFit_Launch_Videos/03_FLOW_dark_v2/instagram/`） | 首屏靜音循環：**只取 0–27.2 秒**（`-t 27.2`，輸出 816 格、最後一格約 27.17 秒；原片第 817 格＝27.23 秒起有 App Store 下載徽章），並移除音軌。開場 2.6–4.0 秒的底欄仍是舊名稱「社群」（原片如此，待重錄開場）。2026-12-28 起 25.6 秒後的 logo 卡是新 logo：母帶沒有重做，用 `~/fitness-3d/work/app_icon_1226/vid_2b.py` 逐格換掉舊方塊再轉檔，**從母帶重轉要再跑一次** |
| `demo-{squat,bench,deadlift,pullup,press,pushup}-{zh,en}.mp4`（H.264，1280×768，約 10–12 秒，無音軌）、同名 `-poster.webp`、`demo-*-thumb.webp`（按鈕縮圖，沒有標籤，480×288） | App 的 3D 動作（`assets/exercise_3d`），依序是 `barbell-high-bar-back-squat`、`barbell-flat-bench-press`、`barbell-conventional-deadlift`、`pull-up-overhand-wide-grip`、`dumbbell-standing-one-arm-overhead-press`、`bodyweight-push-up`；畫面上有部位標籤，所以中英文各一份 | 「動作示範」區塊（`components/Demos.tsx`）：原速做 3 下、鏡頭剛好轉一圈，頭尾相接。2026-12-30 錄，用審查後的動作和人物 1.4.0（短褲加長），取自 `~/fitness-3d/work/review_all_1222/`（`v2/exercises`、`character_next`），當時 App 還沒換上。重錄：`LABELS=zh-TW PAD=84 node tools/record_3d.mjs <App repo> <動作 id> <資料夾>`（英文 `LABELS=en`；臥推改 `PAD=90 TOP=40 BOTTOM=50`；伏地挺身改 `PAD=48 LABELS_TOP=1 TOP=84 BOTTOM=22`），再 `ffmpeg -framerate 30 -i <資料夾>/f%04d.png -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -vf "scale=1280:768:out_color_matrix=bt709" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -an public/media/demo-<名稱>-<語言>.mp4`；封面用第 1 格，cwebp -q 82 |
| `demo-wall-{1,2}.webp`（6228×264，每排 22 格） | 同上，44 個動作列在 `tools/demo_wall.txt` | 動作牆：`python tools/demo_wall.py <App repo> tools/demo_wall.txt <暫存資料夾>` |
| 動作數量（`constants.tsx` 的 `demos.count`、`demos.parts`） | App 的 `pack.json`＋動作清單 `muscleGroup`，2026-12-30 共 1,076 個，每個都有 3D、步驟、呼吸、注意事項、常見錯誤（中英文皆 100%） | 無條件捨去到十位：腿＝Leg 200＋Calf 22、腹 151、手臂＝二頭 70＋三頭 57＋前臂 21、肩 125、胸 103、背 103、熱身伸展＝93＋72、全身有氧＝43＋16。動作庫有增減時重算 |
| `flow-{zh,en}-poster.webp` | 舊版 `03_FLOW_dark/instagram/`，第 7.6 秒 | 首屏封面；這格在 v2 沒有改動的開場段（PSNR 約 41 dB），沿用 |
| `showcase-{zh,en}.mp4`（H.264＋AAC 128k，只提供 MP4，720×1560，CRF 26） | `~/Desktop/CoreFit_上架素材/04_影片/05_官網版_智能填重新版_1113/Showcase_v3_sf1113/appstore/`（2026-11-13 開場第 2 張卡與 13.6–18.4 秒智能填重段換新版 UI；2026-11-14 該段副標改「雙重漸進超負荷：讓有效強度帶你有效進步」，重做流程 `…/p5_work/web_videos_1113/sc/finish_sc_1114.sh`；原母帶 `CoreFit_Showcase_Video/v3_coach_update/appstore/`。App Store 版：網站版 `website/` 有 AI 生成運動員，不用） | 介紹影片（有聲）：**只取 0–28.7 秒**（`-t 28.7`，輸出 861 格、最後一格約 28.67 秒；原片第 862 格＝28.73 秒起有下載徽章），音訊 28.0 秒起淡出 0.7 秒。英文版第 22.5–25 秒的標題本身已是「Progress you can see.」，不需要再補丁。2026-12-28 起 3.0–4.0 秒和 28.0 秒後的 logo 是新 logo，做法同 `flow`（母帶的第 86–124、836–860 格） |
| `showcase-{zh,en}-poster.webp`（720×1560） | `tools/poster.html` | 影片封面：黑底新 logo，中間留給播放鈕。跑 `npm run dev`，開 `/tools/poster.html?l=zh`（或 `en`），用 720×1560 截圖後轉 WebP |
| `og-{zh,en}.jpg`（1200×630） | `tools/og.html`（畫面用 `app-*.webp`） | 社群分享圖：黑底、新 logo、兩支手機，**不放任何 AI 生成的人物**。跑 `npm run dev`，開 `/tools/og.html?l=zh`（或 `en`），用 1200×630 截圖後存 JPG |
| logo（2026-12-28 換成黑底、白＋藍）：`logo.png`、`logo-384.webp`、`media/logo-{192,512}.png`、`apple-touch-icon.png`、`favicon.ico`、`logo-mark.svg` | `~/fitness-3d/work/app_icon_1226/final_2b_site.py`，向量原稿 `~/Desktop/Air分享/logo_1228/2B.svg` | 導覽列、頁尾和各靜態頁的品牌列用 `logo-mark.svg`（只有圖樣、沒有底）：網站底色接近黑色，黑底方塊放上去會糊成一塊。它的左半是白色，**不能放在淺色底上**。代表 App 本身的地方（首頁下載區、`/download/`、favicon、PDF）用完整方塊；放在深色底上要加一條淡淡的邊線。分頁圖示、分享圖的網址都帶 `?v=2`：Safari、Google、LINE 會長期暫存舊圖，**下次換 logo 或分享圖時，全站一起改成 `?v=3`** |

上架前不可在影片或頁面上出現 App Store 徽章（Apple 只允許已上架的 App 使用）。

## 英文 email 名單（Kit）免費資源下載頁

- Kit 帳號：business@corefit-ai.com（寄件人 CoreFit，已驗證寄件網域 corefit-ai.com：GoDaddy DNS 的 `ckespa`、`cka._domainkey`、`cka2._domainkey` 三筆 CNAME；**不要加 Kit 建議的 `_dmarc` TXT**，網域已有 p=quarantine 的 DMARC，兩筆會互相作廢）。
- 表單：「Get notified」ID `10300585`（英文首頁首屏、收尾區，`components/NotifyForm.tsx`，ID 在 `config.ts` 的 `KIT_FORM_IDS`）；「Coach kit」ID `10300626`（`public/en/coach/index.html` 首屏，靜態頁，ID 寫在 form action）。兩個都用 fetch 送到 `https://app.kit.com/forms/<ID>/subscriptions`（Kit 允許跨網域），成功會送 GA4 事件 `generate_lead`（lead_source＝kit_trainee／kit_coach，不含 email）。
- 寄信時用「訂閱了哪個表單」分開一般訓練者和教練（沒有另外設標籤）。
- 表單卡片（2026-12-08 改版）：PDF 封面扇形疊放＋FREE 貼紙＋迎新優惠提示，封面小圖在 `public/media/free/cover-*.webp`（176×228，由 PDF 第 1 頁轉出；重產 PDF 要一起換）。迎新優惠數字依 `~/Desktop/CoreFit_Pricing/CoreFit_Pricing.md` 的 welcome 表：首頁寫 Pro 最深的 **38%**（美國月繳 $7.99 vs $12.99）、教練頁寫 Coach 最深的 **35%**（年繳 $64.99 vs $99.99），只限第一期，文案都寫 "first ... subscription"。**調價或改迎新方案時，`constants.tsx` 的 `notify.offer` 與 `public/en/coach/index.html` 的 `.kit-offer` 要一起改。** 迎新優惠是每個新用戶都有，不可寫成「訂閱名單才有」。
- `public/en/free/`（一般訓練者：重量卡住檢查表、雙重漸進紀錄表、RPE／RIR 對照表、8 週入門計畫）與 `public/en/free/coach/`（教練：每週學員回報套件＋上面四份）：Kit 兩個表單（「Get notified」標籤 trainee、「Coach kit」標籤 coach）的確認信（Incentive）連到這兩頁。
- 不給搜尋引擎收錄：兩頁都有 `<meta name="robots" content="noindex, nofollow">`、不放進 `sitemap.xml`；PDF 放在 `public/en/free/files/`，`robots.txt` 擋 `Disallow: /en/free/files/`。官網其他頁不要直接連 `/en/free/`（要經過 email 表單）。
- PDF 原檔：`~/Desktop/CoreFit_上架素材/05_社群/英文_免費資源/`、`英文_重量卡住檢查表/`（HTML 原稿在各自的 `source/`）。重產 PDF 後要重新複製到 `public/en/free/files/`，檔名不變（確認信裡的連結指向下載頁，不直接指 PDF，但頁面上的檔案大小／頁數要一起更新）。

## 上架當天切換清單

- 英文首頁的 email 表單（`NotifyForm`）在 `IS_LIVE` 後自動消失，改回 App Store 徽章；英文教練頁的 Coach kit 表單保留，但下方說明「We'll also email you when CoreFit Coach launches」與「Coming soon」那行要改。上架通知信由 Kit 手動寄（Broadcasts，收件人選兩個表單）。

1. `config.ts`：`APP_STATUS` 改成 `'live'`（React 頁面會改顯示 App Store 徽章與下載按鈕、FAQ 第一題換成「可以下載了嗎？」、頁尾顯示 Apple 商標聲明；中文頁的「加 LINE 參加公測」按鈕會自動消失）。
   - 公測按鈕連結集中在 `config.ts` 的 `BETA_LINE_URL`；`download/index.html` 的 `BETA_LINE_URL` 在填了 `IOS_APPSTORE_URL` 後就不會顯示。
   - `public/go/beta/index.html`（轉傳用短網址 corefit-ai.com/go/beta/）的兩處 LINE 網址改成 `https://apps.apple.com/app/id6757706921`，說明文字一起改。
   - `public/coach/index.html`、`public/en/coach/index.html`（教練版介紹）：hero 下方的公測／Coming soon 說明與行動按鈕改成 App Store 下載。中文頁的公測說明在 12/13 公測結束時就要先改成上架通知。
   - `public/join/index.html`（教練轉給學員的加入說明 corefit-ai.com/join/）：步驟 1 從 TestFlight 改成 App Store 下載（按鈕連 `https://apps.apple.com/app/id6757706921`、拿掉 TestFlight 說明與「Beta 版已額滿」那題 FAQ）、頁首「公開測試版」字樣改掉。
2. `index.html` 與 `en/index.html` 的 `<head>`，把「公開測試中」（中文頁，2026-12 起）／「Coming soon」（英文頁）改掉：
   - `<meta name="description">`
   - `og:description`、`twitter:description`
   - `<main>` 裡靜態 fallback 的 `<p>`（build 後會被預渲染的完整頁面取代，實際上只在 `npm run dev` 看得到；仍一併改掉）
3. JSON-LD：由 `seo.ts` 在 build 時產生，不用手改——`APP_STATUS` 改成 `'live'` 後，`MobileApplication` 會自動加上 `downloadUrl`（App Store），`FAQPage` 第一題也會換成上架版。評分（`aggregateRating`）只能用 App Store 的真實資料，不可自行填寫。
4. `download/index.html`：`IOS_APPSTORE_URL` 填 `https://apps.apple.com/app/id6757706921`。
5. （可選）首屏與介紹影片換回含下載徽章的完整版：依上表來源重新轉檔，不再截尾。
6. `public/sitemap.xml`：首頁兩筆的 `<lastmod>` 改成上架日期。
7. `public/llms.txt`：開頭摘要與「Platform and availability」的「public beta／coming soon to the App Store」改成已上架，加上 App Store 連結 `https://apps.apple.com/app/id6757706921`。

## 流量分析（GA4）

- 每一頁 `<head>` 都有一行 `<script src="/ga.js" async></script>`；評估 ID（`G-SS70YG1FJT`，GA4 資源裡的「CoreFit 官網」網站串流，和 App 同一個資源）只寫在 `public/ga.js`。新增頁面時要加這一行。
- 只有在 corefit-ai.com 網域才會送；本機預覽與 build 預渲染不送。
- 不開 Google 信號與廣告個人化；歐洲經濟區、英國、瑞士訪客預設 `analytics_storage: denied`（沒有同意橫幅）。隱私權政策第七節有對應說明，改設定要一起改政策。

## 已知取捨

- **Tailwind Play CDN**：瀏覽器端即時產生 CSS，會在 console 出現 “should not be used in production” 警告，且是 `<head>` 裡的同步腳本（約 123 KB gzip／407 KB），會延後首次繪製，是目前頁面最大的效能成本。改成 build 時編譯需要新增 `tailwindcss@3`／`postcss`／`autoprefixer` 三個 devDependencies（不會增加送到瀏覽器的程式）：把 `public/tw-config.js` 搬成 `tailwind.config.js`（content 含 `./index.html`、`./en/index.html`、`./**/*.tsx`），在 `index.css` 開頭加 `@tailwind base/components/utilities`，再刪掉兩個 HTML 的 CDN `<script>` 與 `public/tw-config.js`。待決定後再改。
- **Google Fonts**：字型 CSS 以 `preload` + `onload` 非阻塞載入（附 `<noscript>` 後備），首屏會先用系統字型、字型到位後替換（`display=swap`）。英文頁只載入 Mona Sans，Noto Sans TC 用 `text=` 只取「繁體中文」四個字。
- **法律頁面**仍有 Google Play／Android 相關描述，但目前沒有 Android 版；需另外做法律審閱，本次改版未更動法律內文。
