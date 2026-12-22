# PM2 原版 ISO 檔案總對照表（純文字索引）

> 本檔僅記錄原版 ISO 目錄結構、檔名規則與經視覺及腳本交叉核對之編號對照，**不含任何版權二進位檔或圖片**，並依安全規範永久排除 51 號服裝資源。

- 總索引檔案數：`3178`

## 1. ISO 目錄結構總覽
| 目錄 | 檔案數 | 起始檔名 | 結束檔名 |
|---|---:|---|---|
| `(root)` | 9 | `CFGPM2.EXE` | `UNINST.EXE` |
| `BGM` | 92 | `B01.WAV` | `SE17.WAV` |
| `DATA/BATTLE` | 46 | `B001A.DAT` | `B018M.DAT` |
| `DATA/DANCE` | 34 | `S001A.DAT` | `S013M.DAT` |
| `DATA/DRESS` | 205 | `D001.DAT` | `D113M.DAT` |
| `DATA/ENDING` | 8 | `END1.DAT` | `Z075.DAT` |
| `DATA/EVENT` | 40 | `E001.DAT` | `Z072.DAT` |
| `DATA/FACE` | 196 | `F001.DAT` | `F204.DAT` |
| `DATA/FESTIVAL` | 68 | `C001A1.DAT` | `WSS4M.DAT` |
| `DATA/GIRL` | 134 | `A001.DAT` | `A059M.DAT` |
| `DATA/JOB` | 49 | `J001.DAT` | `J015M.DAT` |
| `DATA/LAST` | 120 | `Z001.DAT` | `Z063M.DAT` |
| `DATA/MONSTER` | 52 | `M001.DAT` | `M026M.DAT` |
| `DATA/NAME_IN` | 17 | `FRMNAME0.DAT` | `WEEKNUM1.DAT` |
| `DATA/OPENING` | 12 | `O001.DAT` | `PM2TITL.DAT` |
| `DATA/PATTERN` | 20 | `BAR0.DAT` | `PM2ICON.DAT` |
| `DATA/ROOM` | 41 | `BLOOD.DAT` | `U001.DAT` |
| `DATA/RPG` | 25 | `CIPBAK.DAT` | `NIGHTRPG.DAT` |
| `DATA/SCHOOL` | 31 | `T001.DAT` | `T010M.DAT` |
| `DATA/VACANCE` | 32 | `V001.DAT` | `V032.DAT` |
| `DATA/WIN` | 3 | `EUDC.EUF` | `PM2.FON` |
| `MDATA/BATTLE` | 46 | `B001A.DAT` | `B018M.DAT` |
| `MDATA/DANCE` | 34 | `S001A.DAT` | `S013M.DAT` |
| `MDATA/DRESS` | 205 | `D001.DAT` | `D113M.DAT` |
| `MDATA/ENDING` | 8 | `END1.DAT` | `Z075.DAT` |
| `MDATA/EVENT` | 40 | `E001.DAT` | `Z072.DAT` |
| `MDATA/FACE` | 196 | `F001.DAT` | `F204.DAT` |
| `MDATA/FESTIVAL` | 68 | `C001A1.DAT` | `WSS4M.DAT` |
| `MDATA/GIRL` | 134 | `A001.DAT` | `A059M.DAT` |
| `MDATA/JOB` | 49 | `J001.DAT` | `J015M.DAT` |
| `MDATA/LAST` | 120 | `Z001.DAT` | `Z063M.DAT` |
| `MDATA/MONSTER` | 52 | `M001.DAT` | `M026M.DAT` |
| `MDATA/NAME_IN` | 17 | `FRMNAME0.DAT` | `WEEKNUM1.DAT` |
| `MDATA/OPENING` | 13 | `O001.DAT` | `SLCTBG.DAT` |
| `MDATA/PATTERN` | 20 | `BAR0.DAT` | `PM2ICON.DAT` |
| `MDATA/RES` | 62 | `CHANGJEI.TAB` | `SEA_WI.CLT` |
| `MDATA/ROOM` | 41 | `BLOOD.DAT` | `U001.DAT` |
| `MDATA/RPG` | 25 | `CIPBAK.DAT` | `NIGHTRPG.DAT` |
| `MDATA/SCHOOL` | 31 | `T001.DAT` | `T010M.DAT` |
| `MDATA/VACANCE` | 32 | `V001.DAT` | `V032.DAT` |
| `PMWIN` | 2 | `PMWIN.EXE` | `UNINST.EXE` |
| `PMWIN/DATA` | 370 | `BIGNUM.PT1` | `XOPENNAM.PT1` |
| `PMWIN/SND` | 30 | `PM01.MID` | `PM15.WAV` |
| `VOICE` | 349 | `T001.WAV` | `T349.WAV` |

## 2. 已核對 NPC 頭像對照表（`MDATA/FACE/Fxxx.DAT`）
| 檔案路徑 | 編號 | 角色 |
|---|---:|---|
| `MDATA/FACE/F039.DAT` | 39 | 吉普 (管家 Cube，日常預設) |
| `MDATA/FACE/F053.DAT` | 53 | 麗修女 (教堂修女) |
| `MDATA/FACE/F054.DAT` | 54 | 將軍 (王城) |
| `MDATA/FACE/F064.DAT` | 64 | 餐廳巴魯布 (餐廳老闆) |
| `MDATA/FACE/F074.DAT` | 74 | 武器屋傑諾 (武器屋老闆) |
| `MDATA/FACE/F075.DAT` | 75 | 服裝店瑪露 (服裝店老闆娘) |
| `MDATA/FACE/F076.DAT` | 76 | 雜貨店夏樂姆 (雜貨店老闆) |
| `MDATA/FACE/F077.DAT` | 77 | 隆巴魯迪尼醫生 (醫院醫師) |
| `MDATA/FACE/F080.DAT` | 80 | 王城守衛 (戴頭盔) |
| `MDATA/FACE/F081.DAT` | 81 | 近衛騎士 (王城) |
| `MDATA/FACE/F082.DAT` | 82 | 大臣 (王城) |
| `MDATA/FACE/F083.DAT` | 83 | 主教 (王城) |
| `MDATA/FACE/F084.DAT` | 84 | 寵妃 (王城) |
| `MDATA/FACE/F085.DAT` | 85 | 王妃 (王城) |
| `MDATA/FACE/F086.DAT` | 86 | 國王 (王城) |
| `MDATA/FACE/F087.DAT` | 87 | 宮廷小丑 (王城) |
| `MDATA/FACE/F088.DAT` | 88 | 青年武官 / 王子 (王城，F088-F092) |
| `MDATA/FACE/F131.DAT` | 131 | 神秘商店店主 |

## 3. 已核對場景框圖（`MDATA/EVENT/Exxx.DAT`，200×128）
| 檔案路徑 | 尺寸 | 用途 |
|---|---|---|
| `MDATA/EVENT/E005.DAT` | 200x128 | 生日禮物盒插圖 |
| `MDATA/EVENT/E009.DAT` | 200x128 | 王都街景 (上街與各商店左上角框圖) |
| `MDATA/EVENT/E011A.DAT` | 200x128 | 餐廳料理插圖 A |
| `MDATA/EVENT/E011B.DAT` | 200x128 | 餐廳料理插圖 B |
| `MDATA/EVENT/E011C.DAT` | 200x128 | 餐廳料理插圖 C |
| `MDATA/EVENT/E012.DAT` | 200x128 | 王城外觀 (進城左上角框圖) |

## 4. `PM2ICON.DAT` 圖示座標對照（每格 32×32）
### 商店按鈕（上街 2×3 格）
| 商店 | 座標 [col, row] |
|---|---|
| `arms` | `[8, 5]` |
| `clothes` | `[9, 5]` |
| `restaurant` | `[7, 4]` |
| `market` | `[10, 5]` |
| `church` | `[10, 3]` |
| `hospital` | `[11, 5]` |
| `mystery` | `[10, 5]` |

### 休息／外出旅遊／照料圖示
| 項目 | 座標 [col, row] |
|---|---|
| `free` | `[3, 5]` |
| `vacation-mountain` | `[4, 5]` |
| `vacation-coast` | `[5, 5]` |
| `surveillance` | `[6, 5]` |
| `care-steward` | `[11, 5]` |
| `care-hospital` | `[11, 5]` |

### 武者修行四方圖示
| 地區 | 座標 [col, row] |
|---|---|
| `expedition-east` | `[2, 5]` |
| `expedition-west` | `[7, 6]` |
| `expedition-south` | `[8, 6]` |
| `expedition-north` | `[9, 6]` |
