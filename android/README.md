# PM2 Android 自用測試版（不散布原盤素材）

Android 殼使用系統 WebView，同一份 Journey HTML、JS 遊戲核心與同一套原版解碼器。它不是在手機模擬 Win16，也不把 276 MiB 的自用 HTML 放進 App。登入、網路權限及 Play 商店都不是必要條件；這是以玩家自備黃金合輯產生的側載測試版，請勿發布內含原盤素材的 APK。

## 本機建置

在 Windows 準備 Node 20+、Python 3、JDK 17、Android SDK Platform 35 和 Build-Tools 35。專案不需要 Android Studio、Gradle、第三方 Android 元件或後端。下列參數指定本機工具根目錄，腳本會在 `java`、`platform`、`build` 各自找第一層包含對應工具的子目錄：

```powershell
.\android\build-personal-android.ps1 -Iso "D:\OwnDisc\Gold12.iso" -Output "D:\Private\PM2-personal.apk" -Tools "D:\AndroidToolchain"
```

腳本重建網頁，再讀原盤素材白名單、編譯殼、對齊及簽名 APK。輸出資料夾須已存在，成品不可在 Git 工作樹內或覆蓋已有工件。APK 使用只存本機的測試簽名；替同一部手機更新時應保留同一把簽名。安裝後可以離線遊玩，不再選 ISO；另用「匯出 JSON」備份。若原本在 Edge 玩，先匯出舊局 JSON，再用 App 的「匯入 JSON」接續，不需要轉換格式。

Android 8（API 26）是安裝下限，不代表所有 Android 8 的舊 WebView 已驗證。測試時請記 Android 版本、WebView 版本、裝置、是否使用「減少動態」，以及在飛航模式能不能起動。手機上的驗收仍需真機，不用模擬器數字代表 Pixel 或其他型號。

## 本輪驗證

Android 15 x86_64 模擬器、系統 WebView 124，飛航模式冷開啟原版標題與 OP。用觸控略過進入一般新局，確認 PCM 播放器以 22,050 Hz 運行；完成農場一期，以系統文件選擇器匯出 JSON，重開 App 匯入後日期 1210/1/12、470 G 與操作序列一致。東部遠征地圖與角色觸控移動另核對；0.3 用單次點地圖讓角色從東部的 (4, 60) 走到 (9, 60)，沒有瞬移，移動時日夜照常切換。0.4 同步桌面北部階梯關閉事件修正。0.2 更新同樣用原版媒體與正常養成的成年存檔，開啟回顧後顯示原版總評及評語。模擬器關閉主機喇叭輸出，驗證的是播放狀態，不是主觀聽測。

原包 1,489 項、簽名 APK 約 204 MiB，啟動畫面 HTML 約 651 KiB。遠征一次截點 App 與 WebView renderer 約 161 MiB PSS 合計，**不是峰值，也沒有同機以巨型 HTML 做對照**；實際手機的冷開時間、遊玩尖峰、背景切回和音訊聽感仍待測。桌面與 Android 進度分開記錄。

## 媒體與存檔怎麼接

* Android 和能提供同源靜態檔的殼使用 `DiscMedia.openGoldenFolder(base)`。`index.json` 僅是路徑與位元組數，不放內容；白名單、大小限制和原版對話區段校驗與原盤入口共用。這個 JS 函式不需要 Android 專用 API。
* 原盤媒體被打包成個別 `.DAT`、`.WAV`、`.BMP`。`media/` 下的程式區段由 `start-end` 定位，只含要用的原版區段，不含完整 EXE。圖像、對話、動畫和地圖依場景查索引。音樂只在啟動時登記 URL，不把 31 首 WAV 同時複製成 JavaScript Blob。
* WebView 將固定 HTTPS 本機來源映射到 APK 資源。WAV 以不壓縮項目存放，殼可支援位元組範圍讀取和播放位置切換。沒有遠端伺服器，也沒有 INTERNET 權限；外部導覽與其他來源均拒絕。原版 WAV 未重新編碼。
* 保存與網頁共用 `Journey.save`／`Journey.load`。App 自動進度仍用自己的 WebView localStorage；匯出使用系統文件選擇器，匯入回到原本的檔案選擇流程。兩邊瀏覽器資料互不覆蓋。
* 瀏覽器本身的 ISO／自用 HTML 保持原用法。若未選 Android 或本機資料夾入口，不會出現原生匯出橋接，也不需要改正常網頁的新局或 UI。

## 不上傳的項目

不提交 PM2 ISO、原版執行檔、原版圖像、字幕或語音轉儲、包含素材的 APK／HTML、測試角色存檔、簽名金鑰或 Android SDK。公開材料只說明如何把自己的合法媒體接進遊戲或自製離線殼。
