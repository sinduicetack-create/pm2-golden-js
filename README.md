# 美少女夢工場 2｜精訊黃金合輯版 JavaScript 重製

以 **2002 年精訊黃金合輯的正體中文版**（`pm2win.exe`）與其 ISO 素材為唯一基準，不混用 DOS、PC-98、綺麗版或 Steam 版。獨立研發專案，與 PM123 Windows 攜帶版分開維護。長期目標是在 **iPad Safari** 以觸控完整遊玩 PM2，保留原版數值、事件、版面與語音。

> **本專案未開源**，未授予對外使用、重發布或轉授權；是否公開及採用何種授權由 Joy 決定。Repo 不含原版執行檔、ISO、圖片、影音、語音、字型或原版存檔，所需素材由玩家自備並只在本機讀取。本專案不代表原廠。

---

## 目前里程碑（2026-12-23，分支 `ui/original-layout`，提交 `3bf3e01`）

**第一階段核心養成與原版事件已補齊，可進入第一階段完整實機驗收。**

| 項目 | 現況 |
| --- | --- |
| `npm test` | ✅ **129/129 通過，0 失敗** |
| 116 項原版事件 | ✅ **115 完整**／🟡 1 部分／⬜ **0 待實裝**（唯一 🟡：武者修行路邊拾物的實時步行時鐘 D14，仍由 `webtest/journey.js` 推進） |
| 事件調度器 | ✅ D1–D13 已收斂至統一的 `rng/event-dispatcher.cjs`；僅 D14 待處理 |
| 飲食方針 | ✅ 四種方針已連動月費、體力、體重／體型與存讀檔 |
| 51 號原創替代服裝 | ✅ 本機像素版已經 `/local-outfit51/` 掛載，穿戴氣質 +100；原版 51 號零存取 |

## 兩階段路線（嚴格順序）

| 階段 | 定位 | 內容 | 進入下一階段的條件 |
| --- | --- | --- | --- |
| **第一階段（現行）** | 以原版 PM2 為**唯一基準** | 640×480 原版介面、核心養成數值、美術素材對照、全部 116 項原版事件與統一事件啟動器 | 第一階段驗收標準全部通過，並經 Joy 實機驗收確認 |
| **第二階段（尚未啟動）** | 在原版之上的原創改進 | 原創機制、現代化 UX、4x 高清畫質升級、51 號原創服裝 4x 高清版正式接入 | 第一階段驗收前**不開始** |

第一階段未達標前，任何與原版不一致的行為都視為落差；唯一經 Joy 指定的自訂規則是 51 號服裝改用原創「星辰織錦『國王的新衣』」（氣質 +100）。

## 嚴格三層架構

1. **Layer 1 — `rng/` 純狀態引擎（零 DOM）**：不依賴瀏覽器與系統時間，亂數由狀態內種子推進，存檔以操作紀錄重播，確保 `npm test` 快速且可重現。
2. **Layer 2 — 資料表與統一分派器**：結局資料表（`rng/data/career-endings-table.json` 74 種職業、`rng/data/marriage-endings-table.json` 5 種婚姻）與 `rng/ending-resolver.cjs`；事件表 `rng/data/special-events-table.json` 與 `rng/event-dispatcher.cjs`、月末優先序 `MONTH_END_PRIORITY`。
3. **Layer 3 — `webtest/pm2-classic-640.js` 純 UI**：固定 640×480 等比縮放舞台，從玩家自備 ISO 即時解碼原版框圖、頭像、圖示；UI 只顯示引擎回傳的狀態與待處理事件。

## 本機執行與測試

- 將自備的 `PM1&2_v10_repaired.iso` 放在 `webtest/local-iso/`（已被 `.gitignore` 排除）。
- 雙擊根目錄的 **`Start-PM2-HTML.cmd`**（或執行 `npm run serve`）啟動只綁定 `127.0.0.1` 的本機伺服器，會自動開啟瀏覽器並載入原版素材。
- 開發時在專案根目錄執行：

```sh
npm run build
npm test
```

需要 Node.js 20 以上，無 npm 套件相依。測試只用精簡數值資料或人工合成存檔，不會開啟真實存檔。

**免重選 ISO 的自用單檔**（含素材，只留本機，輸出到工作樹之外）：

```text
npm run build
node webtest/build-personal.cjs "<自備黃金合輯 ISO>" "<工作樹外的新 HTML 路徑>"
```

## 51 號服裝與版權界線

- 原版 51 號服裝資源**永不解碼、永不檢視、永不顯示、永不提交**。
- 51 號改用原創「星辰織錦『國王的新衣』」：本機伺服器只透過白名單路由 `/local-outfit51/<檔名>` 讀取本地素材夾（`C:\Users\wuzha\pm2-hd-outfits\outfit51-stage1-orig\`），非白名單路徑回 403；圖檔不進 Git。
- `.gitignore` 已排除 `*.iso`、`*.exe`、`*.bmp`、`*.png`、`*.webp`、`*.jpg`、`*.dat`、`*.fon`、各類音訊與本地素材目錄。

## 文件地圖

| 文件 | 用途 |
| --- | --- |
| [docs/stage1-progress-and-open-source.md](docs/stage1-progress-and-open-source.md) | **唯一的進度、驗收、路線與可開源清冊**：兩階段原則、最新進度總表、51 號專章、剩餘工作、第一階段驗收標準、版權界線、iPad Safari 真機驗收清單 |
| [docs/pm2-events-guide.md](docs/pm2-events-guide.md) | 復古攻略版《PM2 原版事件條件手冊》：116 項事件的觸發條件、效果、原版依據與實裝狀態，附 D1–D14 收斂表 |
| [docs/iso-master-index.md](docs/iso-master-index.md) | PM2 原版 ISO 檔案總對照表（純文字索引） |
| [rng/EVIDENCE-INDEX.md](rng/EVIDENCE-INDEX.md) | `rng/` 逆向查證證據索引，連到 `rng/*.md` 各主題規格 |
| [docs/archive/](docs/archive/) | 早期里程碑的歷史進度、交接與驗收筆記（僅供追溯；事件手冊以「檔名:行號」引用其中的原版指令證據） |
