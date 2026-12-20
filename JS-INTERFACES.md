# 原版遊戲移植：JS 接口與資料流

這份文件說明如何把遊戲規則、原版資料與手機觸控介面分開。原版資料不在 Git 裡；不要從發行包抓圖或抽取他人的存檔當測試資料。原生指令位置、解析程式、版型、資源鍵和自行建立的回歸資料可分開分享。

## 三個邊界

| 邊界 | 入口 | 責任 |
|---|---|---|
| 遊戲核心 | `Journey.fresh(name,blood,month,day)`；`Journey.act(state,action,presentation?)` | 版本標記、日曆、選項、決策亂數、結算與事件分流。前端只提交動作，不直接改金錢或屬性。 |
| 重播存檔 | `Journey.save(state)`／`Journey.load(json)` | JSON 含起點和動作序列；讀檔重新演算並比對。新預設與舊序列分開，勿改掉已發布標記的語義。 |
| 原盤與演出 | `DiscMedia.openGoldenISO(file)`、`openGoldenPack(pack)`、`openGoldenFolder(url)` | 以同一組資源鍵取繪圖、字幕和音訊；只讀、無網路上傳，不改存檔和決策亂數。 |

`rng/journey.cjs` 是面對前端的入口；`webtest/journey.js` 負責畫布、觸控、對話、場景和存檔 UI；`webtest/build-nursery.cjs` 把 CommonJS 模組組成離線網頁。`rng/iso-media.cjs` 是媒體共用層，`rng/adventure-map.cjs` 讀原版六張地圖；適合從小功能逐步擴展，不需要模擬整個 Win16 作業系統。

## 把自己的素材接進來

1. 以檔案讀取層提供有界限的原檔 Blob 或片段。不直接執行 EXE；對原程式的字幕區段與內嵌圖資只讀指定位置。獨立對比原盤讀取跟打包讀取是否產生同樣的文字與像素。
2. 對外使用 `portraitArt(id,age,form)`、`activityAnimation(job,variant)`、`adventureMap(region,flags)`、`adventureView(...)`、`occupationArt(state)`、`marriageArt(planet)`、`fatherTalkLine({segment,text})` 與 `fatherTalkVoice(id)`。這些為非同步查詢；支援的回傳含尺寸與 RGBA、原盤文字或 WAV Blob。找不到素材不要靜默替換成別版的圖。
3. 顯示層用 `Journey.sceneTrack(state, cues)` 取得曲目代碼。同源資料夾能力 `streamMusic()` 只回傳網址清單；HTML/ISO 能力則用 `musicArchive()`。把聲音播放與回放狀態分開；暫停、略過、切換演出都不應重播入帳。
4. 薄殼只做按鍵、視區、檔案選擇與音訊生命週期。Android 製作方式見 [android/README.md](android/README.md)；一般瀏覽器仍能自行選 ISO，不綁 Android。

## 驗證邊界

記錄哪些是原版程式內的分支對照、哪些是原版視窗實跑、哪些是現代瀏覽器／Android 真機。存檔重播與數值一致不能證明逐格演出完整；也不能從 Edge 觸控尺寸推論 iPad Safari。每次改規則保留舊重播，新增新局的真實輸入案例。公開回歸只留動作、條件、檔名索引、長度、像素比對摘要與可重製工具，不放實際素材。

桌面基線、百分比與仍待驗收項目見 [PROGRESS.md](PROGRESS.md) 及 [HANDOFF.md](HANDOFF.md)。


## 100% 的驗收門檻

1. 原版最後總評：先找齊原始輸入與來源，以原版輸出反驗；未證實的欄位不填推估值。
2. 演出缺口：現有職業、婚姻和稀有劇情不以別版替代；原版可確認的台詞、時序與畫面逐項證明，無法證實的保留在清單。
3. 手機驗收：iPad Safari 需用真機分測原版 ISO 與自用單檔。Android 的模擬器結果獨立列出；手機離線長玩、峰值記憶體、觸控、前背景及存讀另測。沒有真機不把觸控 Edge 或模擬器寫成通過。
