# 成年職業與婚姻結局：區塊 4 證據及交接

## 分流與資料
- `rng/career-ending.cjs`：86:0174 優先處理低道德＋罪孽，再處理藝術技能最高與評價均衡（差 <50）、最後單項評價優勢。86:0279 高均衡依職業評價級距、氣質、智力／道德／信仰與工作加權挑職業；舊低均衡 24–38 沿用共同規則。86:06FF 比較藝術職業、交談與背包道具、智力、已結算的繪畫／舞蹈期數。86:0752 依罪孽、戰士／魔法評價及其他屬性選 68–74。86:0D57、13EF 為變體和職業分。38 原版職業分 50，v1 存檔保留既有省略欄位的形狀；不是「總評」。
- 餐廳 28 看烹飪 7D51，不是清掃。重播舊 v1 時容許舊的衍生變體；錢、日期、行動與任何其他欄位仍完整比對。舊 `code:null` 結果也只在重播同一行動時換成真實結果。宮廷／商店／賞金可能影響月評價；目前重播仍是既有 JS 欄位投影，不是完整的原版月評價暫存復原。
- `rng/extended-career-scenes.json` 是 89／90／96／97／99 段的偏移、資源 ID 與校驗資料，不是台詞或素材。少數 Big5 原文的姓名佔位與呼叫傳參不一致，缺的姓名由實際女兒名填補，不讓介面留下百分號標記。74 的 F7 分支不改職業或分數，可在 86:00E9 的高罪孽＋戰士／魔法評價條件下覆蓋一般敘事；99:0271 的 15 段場景、10 次人物切換、最後的 Z071 由本機 ISO 讀。瀏覽器證據是原始圖塊像素，不宣稱整個 Win16 畫框、位置或聲音完全一致。原版一般結局入場為 G30；F7 不主動換曲，本區塊沒有做新音樂銜接。
- 婚姻仍獨立計候選優先序與分數；普通職業 6 是合法職業，不再誤判為不顯示婚姻的「分流 6」。F7 走特殊演出而不顯示一般婚姻畫面。

## 自然成年與原盤畫面
`webtest/final-career-route.cjs` 的 20 條從普通新局開始，所有經驗、服裝、評價與道具都經遊戲行動取得。以測試政策選行程，不改數值，也不以隔離存檔當自然證據。每一條另以原指令核對已養成的終點欄位。

| 分類 | 自然跑過的代碼／變體 |
| --- | --- |
| 均衡 | 2v3、3v2、4v3、5v1、6v2、7v3、8v3、11v1、14v1 |
| 藝術 | 64v1、65v3、66v3、67v2 |
| 罪孽 | 68v2、69v3、70v3、71v3、72v3、73v2、74v3 |

以下命令使用玩家自備的本機光碟映像；光碟、公私存檔、圖片與敘事本文都不進 Git。

```text
npm run build
npm test
python -B rng/check-final-careers-local.py
python -B rng/check-extended-career-media-local.py
node webtest/check-final-careers.cjs <ISO> --visible
node webtest/check-final-careers.cjs <ISO>
node webtest/check-dominant-careers.cjs <ISO> --visible
node webtest/check-dominant-careers.cjs <ISO>
node webtest/check-marriage-campaign.cjs <ISO> --visible
node webtest/check-marriage-campaign.cjs <ISO>
node webtest/check-career38.cjs <ISO> --restaurant
```

`--visible` 走實體 Windows 4K Edge；省略時使用同台的 390px 觸控 Edge。兩者都不是 iPad Safari。成年匯入會重新跑行動而非信任可編輯的 JSON 數字。全 222 組素材的讀取是隔離覆蓋：包含代碼 74 的三個媒體索引（實際只會選第 3 版）、不同職業可能共用立繪，均不另算自然通關。

## 下一步
- 自然矩陣仍缺均衡 1、9–10、12–13、15–23，以及已跑過代碼的其他變體。高評價均衡尤其要同時控制資金、四評價差及工作經驗權重。藝術達 80 的部分變體要確保更早的另一技能不低於藝術，避免被藝術優先分流帶走。
- 要完善 74 及所有結局演出，驗原版畫框、入場音樂／字幕時間、成年總評／回顧。先區分「已接職業分」與「所有總評組件齊全」，不要互相代替。
