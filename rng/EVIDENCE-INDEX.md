# PM2 黃金版網頁重製：驗證總表

先跑 `node rng/run-regression.cjs`（在專案根目錄）。它會逐一執行 `rng` 內所有 `*-test.cjs`，最後列出失敗與非零退出碼。不啟動遊戲、不上傳、不修改 GNX。有些回歸讀取既存原版視窗日誌；跑過不等於剛實跑一次視窗。原版實跑材料與隔離工具留在本機，均不隨網站發行。

證據分類：**視窗**＝原版完整到達該觀測點；**原指令**＝隔離執行原版指令，UI 等呼叫可能替代；**靜態**＝指令／交叉引用推導，尚無對應差分；**JS**＝用已凍結的資料回歸。結論只覆蓋描述的欄位與情境。

| 系統 | 已確認規則 | 最高證據 | JS 回歸／本機紀錄 | 未驗證或不在本輪範圍 |
|---|---|---|---|---|
| 新局、日曆、生日 | 生日決定開局型態；原版特例日曆與 1/2 年齡更新保留 | 視窗抽樣＋原指令 | [NEW-GAME-WEB](NEW-GAME-WEB.md)、[MONTH-ORDER](MONTH-ORDER.md)；`startup-zodiac-test.cjs`、`calendar-test.cjs`、`month-order-test.cjs` | 非所有開局組合、稀有跨年事件 |
| 打工與上課 | 日薪、全成功加給、學費與疲勞、切期 | 視窗抽樣＋原指令 | [CALENDAR-WAGES-EXTENDED](CALENDAR-WAGES-EXTENDED.md)、[COURSE-NATIVE-WALLET](COURSE-NATIVE-WALLET.md)；`settlement-test.cjs`、`nightclub-test.cjs`、`course-test.cjs` | 剩餘稀有課堂、事件及全年度收入來源 |
| 月末、天氣、血型 | 行程結算→季節事件→血型→身體負擔／狀態；月底短期與空白月 | 視窗＋原指令 | [MONTH-ORDER](MONTH-ORDER.md)、[MONTH-WEATHER](MONTH-WEATHER.md)、[PREPARED-BODY-BURDEN](PREPARED-BODY-BURDEN.md)；`month-weather-test.cjs`、`prepared-body-burden-test.cjs` | 不是所有季節條件的完整原版視窗組合 |
| GNX 存檔匯入 | 指定欄位唯讀；身體負擔保留原始 16 位元，不在載入時重算 | 原指令＋血型等欄位視窗驗證 | `golden-save-read-test.cjs`、`golden-save-rivals-test.cjs`、`prepared-body-burden-test.cjs` | 未知欄位保留原始位元組；無 GNX 覆寫或完整可玩匯入 |
| 月末對手 | 十筆百分比覆寫，10/31 另九筆累加，十二欄固定加值 | 視窗種子與選定欄位＋原指令 | [RIVAL-LIFECYCLE](RIVAL-LIFECYCLE.md)、[OCTOBER-RIVAL-RNG-AUDIT](OCTOBER-RIVAL-RNG-AUDIT.md)；`october-rival-rng-audit-test.cjs` | 主線尚未接獨立的完整年增量模組 |
| 武鬥大會初始化 | 讀 9/30 更新後對手欄位；面板顯示和工作值分開 | 視窗＋原指令 | [BATTLE-PANEL](BATTLE-PANEL.md)；`battle-panel-native-test.cjs`、`battle-panel-test.cjs` | 視窗不是每位對手的全項掃描 |
| 武鬥大會回合 | 玩家先行、命中／傷害、MP、HP／意志終止、十回合判決 | 原指令＋原版視窗勝／負、首回合重播、十回合平手／落後 | [MARTIAL-BATTLE](MARTIAL-BATTLE.md)；`martial-battle-test.cjs`、`martial-battle-native-test.cjs` | 外出與路遇不是同一套驗收 |
| 武鬥大會籤表與獎勵 | 16 人四輪；首輪可換成安妮塔／溫蒂；逐場獎金按四項評價最高值封頂；冠亞軍額外獎勵 | 原版視窗四輪冠軍與表彰式＋原指令 30 組完整籤表 | [MARTIAL-FULL-BRACKET](MARTIAL-FULL-BRACKET.md)；`martial-full-bracket-test.cjs`、`martial-native-champion-test.cjs` | 原本籤表單測使用記錄的 NPC 賽果；獨立 NPC 引擎已另有端到端回歸，其他祭典另查 |
| 武鬥極值與魔法 | 16 位元中間積回繞；無敵的戒指不耗 MP、仍需 10 MP；對手 MP 不足也抽行動值 | 原指令 163 場與 105 個道具 ID | [MARTIAL-EXTREMES](MARTIAL-EXTREMES.md)；`martial-extreme-test.cjs` | 遊戲傷害 163 組不代表所有人為存檔數值都支援 |
| 勝場下游 | 當屆入場歸零、單勝加一；GNX 保留；零勝與至少一勝在賽後分流 | 視窗單勝＋原指令與直接交叉引用 | [FESTIVAL-WIN-COUNTER](FESTIVAL-WIN-COUNTER.md)；`festival-win-counter-test.cjs` | 沒有證據支持持久敗場計數；尚未完成跨年、終局、未參賽三條線 |
| 武鬥大會 NPC 引擎 | 左右側、最低傷害、意志、持續必殺暫存與 4 輪推進，JS 不再依賴預填 NPC 勝負 | 原指令 1,000 屆／12,200 場配對＋本機 Edge 數值 UI 完整冠軍 | [MARTIAL-NPC-BATTLE](MARTIAL-NPC-BATTLE.md)；`martial-npc-tournament-test.cjs`、`martial-tournament-test.cjs` | 無原版演出 RNG 或 iPad Safari；未接育成主線 |
| 勝場 A/B 與執事關係 | 原版已讀兩個只差勝場的測試 GNX；10/31 無直接讀勝場，執事關係卻可間接影響吉普婚姻候選 | 原指令 5 對、126 組門檻案例 | [OCTOBER-WINS-BUTLER](OCTOBER-WINS-BUTLER.md)；`october-gnx-wincount-ab-test.cjs`、`butler-ending-test.cjs` | 尚未跑原版完整跨年結局視窗 |
| 數值寬度 | 武鬥／薪級先取低 16 位；全成功加給／對手百分比先留完整乘積；已核對農場、科學、評價 | 原指令 448 組 | [WIN16-WIDTH-AUDIT](WIN16-WIDTH-AUDIT.md)；`win16-width-test.cjs` | 體格數學有邊界診斷、未改網頁；未宣稱盤清原版所有乘法 |
| 錢包 | 入帳只封頂 99,999，扣款另有兩種；22 個已列直接寫指令有隔離證據；76 次原版直接呼叫入口 | 原指令 780 組 | [WALLET-BOUNDARIES](WALLET-BOUNDARIES.md)；`wallet-test.cjs` | 尚未逐一驗完事件與間接存讀寫入 |
| RNG 與逐日重播 | 分開決策、演出、待機；指定開局與混合行程逐日驗證 | 視窗抽樣＋原指令 | [RAND-CLASSIFICATION](RAND-CLASSIFICATION.md)、[MIXED-QUARTER](MIXED-QUARTER.md)；`rng-call-categories-test.cjs`、`trace-compare-test.cjs` | 還不是全遊戲的亂數覆蓋 |

瀏覽器：本機 Edge 的早期育成試作可驗；不把 JS 原理回歸當成 iPad Safari 可玩、整個賽事已接 UI 或已部署。
