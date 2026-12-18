# 簡報編輯器（簡報系統）備忘錄

給接手的 Agent。2026-12-18 整理（同日改版為「編輯器／草稿庫／課程播放器」三分架構）。

## 0. 一句話（2026-12-18 改版後的架構）

Elea 自用的網頁簡報系統，已從「練習愛自己」課程網站獨立出來，**分成「編輯」與「播放」兩邊**：

```
【編輯器】（她自己編）──存到──▶【草稿庫】（私人）──Agent 取件──▶【各課程網站的播放器】
```

- 她在編輯器裡編好、按「儲存」，草稿就存進私人草稿庫。編輯器裡**沒有發布按鈕**。
- 她會說「把〇〇簡報放進〇〇課程」，**由 Agent 去草稿庫取件**，放進那個課程網站的播放器。
- 加不加密、放哪裡、要不要更新選單，**由各課程自己決定**，寫在課程 repo 的 `slides/RULES.md`。
- 好處是她在編輯器裡怎麼改都不影響課程網站，台上播的永遠是上次取件的那一版。

| 項目 | 位置 |
|---|---|
| 編輯器網址 | https://eleaxxl.github.io/slides-editor/ （書架；點一份進入編輯） |
| 編輯器程式 | `eleaxxl/slides-editor`（**公開**，只有程式碼，沒有內容） |
| 草稿庫 | `eleaxxl/slides-drafts`（**私人**）；根目錄有 `FORMAT.md`（簡報包格式）、`PUBLISH.md`（Agent 取件工作清單），**取件前必讀** |
| 課程播放器 | 各課程網站 repo 的 `slides/`；目前只有「練習愛自己」（`eleaxxl/loveurself`），仍是改版前的舊版（播放＋編輯合一），待改造（見 §10） |

## 1. 使用者是誰、她要什麼

### 要做和不要做的

- 使用者是 Elea，課程設計者兼講者。**編輯器只給她自己用**（要密碼）；課程網站上的播放器才給觀眾看，要不要密碼由課程決定。
- 她要的是**簡易的 PPT 式編輯**。以下她明確說過不要：
  - Canva 式的大量範本、素材庫、圖表、對齊參考線
  - 多人共編
  - 套索工具
- 形狀工具只放在編輯模式。播放時不需要形狀。

### 怎麼播放

- 她常在 **iPad 上用繪圖筆**播放、邊講邊畫，平常習慣用 GoodNotes。
- 播放工具的方向是「接近 GoodNotes」：筆壓、螢光筆、橡皮擦、打字物件可以拖移、快照。

### 怎麼跟她溝通

- 說中文，用白話，不要術語轟炸。
- 帶她設定 GitHub 時，**一次只給一步**，等她截圖確認再給下一步。
- 她自己改簡報內容，**不需要講者備註**，不要替她寫。

### 會一直用到

- 一個系統要能掛所有課程的簡報（第五、六堂之後的，甚至別的課程）。
- 要有書架或目錄。
- 前進後退要有快捷鍵。
- 要有光筆。

---

## 2. 檔案結構

```
slides-editor/（公開，GitHub Pages）
├─ index.html      書架：登入後從草稿庫讀 decks.json；「＋ 新簡報」可選沿用哪一份的版面
├─ deck.html       編輯器（開啟即進入編輯；▶ 播放可預覽，播放功能齊全）
├─ auth.js         共用：登入、讀寫 GitHub（SA.token / raw / json / list / commit）
├─ auth.json       以編輯密碼加密的權杖 {salt, iv, ct}
├─ fonts/          可網頁使用的開源字型（lubrifont.woff2 + 授權 README）
└─ lib/            html-to-image、jsPDF、pptxgen（本地化，不走 CDN）

slides-drafts/（私人）
├─ FORMAT.md  PUBLISH.md  README.md
├─ decks.json      [{id,title,group,rev,updated}]
└─ decks/<id>/deck.json + img/
```

- 草稿庫是私人 repo，圖片不能直接用 `<img src>`。編輯器開啟時用 API 把 `img/` 的圖下載成 blob 網址（`REMOTE` 對照表），`fixSrc()` 優先用它。
- 每存一次 `rev` 加 1，`decks.json` 同步更新。Agent 取件時用 `rev` 判斷課程上的是不是最新版。

## 3. deck.json 格式（完整規格以草稿庫的 FORMAT.md 為準；另有 id、rev、updated、fontsLocal 欄位）

```json
{
  "title": "練習愛自己 4 外求",
  "faces": [ {"family":"LXGW WenKai TC","href":"https://fonts.googleapis.com/css2?family=..."}, ... ],
  "css": ":root{ --bg:#EDF1EF; --paper:#FBFCFB; --ink:#22303A; --teal:#2F6F73; ... } section{...} section.paper{...} ...",
  "slides": [ {"id":"cover","html":"<section id=\"cover\" class=\"dark\">...</section>"}, ... ]
}
```

### 欄位說明

- **畫布固定 1920×1080**。播放時整體等比縮放。
- **每頁是一個 `<section>`**。底色由 class 決定：`paper`、`dark`、`mid`，或不加 class（預設 `--bg`）。頁面樣式全寫在 `css` 欄位。
- **頁內物件**：編輯器新增的文字、圖片、形狀，都是 section 的直接子元素，用 `position:absolute; left; top; width; height` 定位。拖移時用 CSS `translate`。
  - 文字：`<p style="position:absolute;...;font-family:...">`
  - 圖片：`<img src="img/xxx.jpg" style="position:absolute;...;object-fit:cover">`
  - 形狀：`<div class="shp">`、`<div class="shp shp-line">`、`<div class="shp shp-arrow">`（箭頭頭用 `::after` 畫）
- **背景圖**存在 `data-bgrel`，例如 `<section data-bgrel="img/x.jpg">`。
- **圖片路徑一律寫相對路徑**（`img/xxx.jpg`），存的時候也還原成相對路徑：
  - 播放時，`fixSrc()` 會把相對路徑補成 `decks/<id>/img/...`，原值放在 `data-rel`。
  - 存檔時，`serialize()` 會把它還原回相對路徑。
- **`id`** 是頁面的穩定識別碼。快照、標註都靠它對應，新增頁面時要給唯一值。

---

## 4. 播放功能（編輯器的 ▶ 預覽與課程播放器共用）

### 快捷鍵

| 按鍵 | 功能 |
|---|---|
| → ↓ 空白 PageDown Enter N | 下一頁 |
| ← ↑ PageUp Backspace | 上一頁 |
| Home / End | 第一頁 / 最後一頁 |
| 數字 + Enter | 跳到第 N 頁 |
| G 或 O | 目錄總覽，快照也會列在裡面 |
| L | 光筆（有淡出的軌跡） |
| P | 畫筆（支援筆壓；粗細 1/2/3） |
| H | 螢光筆（半透明，畫在獨立圖層） |
| X | 橡皮擦（整筆刪除，用碰撞判斷） |
| T | 打字（文字物件可拖移，點一下可改字） |
| Z / Y，Ctrl+Z / Ctrl+Shift+Z | 標註的復原 / 重做 |
| S | 快照：把目前這頁連同標註存成一張快照，插在原頁後面 |
| C | 全部清除：會先自動快照；如果在快照頁上按，則詢問是否刪除這張快照 |
| B 或 . | 黑畫面 |
| F | 全螢幕 |
| E | 進入編輯（會要求密碼） |
| Esc | 關閉總覽或工具 |

### 介面

- **筆工具列在畫面上方**：工具、三種粗細、六種顏色、↶ ↷、📷 快照、全部清除、✕。
- **右下角控制鈕**：目錄、光筆、畫筆、打字、全螢幕、編輯、書架。

### 觸控與 iPad

- **翻頁靠 pointer 事件**（點按或左右滑）。只要光筆、畫筆、打字任一工具開著，就**停用翻頁手勢**，避免繪圖筆一碰就跳頁。
- **防手掌誤觸**：偵測到觸控筆之後，就忽略手指觸控。
- 觸控裝置上，控制鈕一直顯示；viewport 禁止縮放。

### 標註儲存

- 標註只存在**這台裝置的瀏覽器**：`localStorage['slides_anno_<DID>']`，內容是 `{annos, snaps}`，都是向量筆畫。
- **不會上傳 GitHub**，換台電腦就看不到。這是刻意的設計。
- 除錯用：`window.__anno` 會暴露內部狀態給 Playwright 測試。

---

## 5. 編輯權限與安全（重要）

### 機制

- 編輯 = 用 GitHub fine-grained token，透過 Git Data API 直接 commit。
- **新權杖「簡報編輯器」**：只開放 `slides-editor` 與 `slides-drafts` 兩個 repo 的 Contents 讀寫，永不過期，是 Elea 自己建的。它**碰不到任何課程網站**。
- **舊權杖「簡報系統」**（只開放 loveurself）：舊版播放＋編輯還在用，等 loveurself 改成純播放器後，請 Elea 刪掉。
- **第一次設定**：`auth.json` 不存在時，跳出設定框。
  1. 貼上權杖、設定編輯密碼。
  2. 系統確認權杖對兩個 repo 都有 push 權限。
  3. 用 PBKDF2-SHA256 250,000 次派生金鑰，AES-GCM 加密權杖，commit 成 `slides-editor/auth.json`。
  - `auth.json` 直接用 API 讀取，不必等網站部署。
- **登入後**權杖存在 `localStorage['slides_editor_tok']`（不勾「記住」則存 sessionStorage）。
  - **注意**：舊系統用 `slides_tok`，兩邊同在 eleaxxl.github.io 底下共用 storage。曾經因為用了同一個名字，誤拿舊權杖。不要改回去。
  - 遇到 401，或讀不到草稿庫時，自動清掉權杖，請她重新登入。
- 改了 `auth.js` 要把 HTML 裡的 `auth.js?v=` 版本號加 1，並同步書架上的版本字樣，否則瀏覽器會用快取的舊版（GitHub Pages 快取約 10 分鐘）。

### 鐵則

- **絕對不要請 Elea 把權杖貼給你或截圖給你**。她只能把權杖貼進系統自己的設定對話框。
- **編輯密碼只有她知道**，不要問。
- 你（Agent）要改簡報內容時，直接改草稿庫 repo（見 §7），不經過這套密碼機制。
- 觀看密碼（課程加密）的明文不要寫進任何文件；需要時從課程 repo 的建置腳本取得。

---

## 6. 編輯功能（開啟編輯器、輸入密碼即進入）

### 版面

- **左側頁面清單**：
  - 新頁：四種範本 paper / dark / mid / blank
  - 複製、上移、下移、刪除
- **上方工具列**：
  - 新增：復原、＋文字、＋圖片、＋形狀（方形、圓角方形、圓形、直線、箭頭）
  - 文字：字型選單、A− / A＋、粗體、字色、靠左 / 置中 / 靠右
  - 外框與填色：填色 / 無填色、框線顏色 + 粗細
  - 物件：⟳ 旋轉 15°、置頂 / 置底、刪除物件
  - 頁面：背景色、背景圖
  - 檔案：匯出、儲存（Ctrl+S）、▶ 播放

### 操作方式

- **點一下**選取物件，**雙擊**編輯文字。
- **✥ 把手**移動，**右下角把手**縮放：
  - 圖片：維持比例
  - 形狀：自由縮放
  - 文字：只改寬度
- **Delete** 刪除，**Esc** 取消選取。
- 復原堆疊最多 80 步。
- 有未存的變更時，關閉頁面會跳出警告。
- 下方有備註框（aside）。Elea 不用，但功能還在。

### 圖片

- 上傳時先用 canvas 縮到長邊 2000px，轉成 JPEG（品質 0.86）。
- 存檔時才上傳，而且**只上傳還有被引用的新圖**。

### 儲存流程（`save()` → `commit()`）

1. 讀取 `refs/heads/main` 和 base tree。
2. 每個檔案 POST 一個 blob。
3. POST 一個 tree，再 POST 一個 commit。
4. PATCH ref。

**一次存檔 = 一個 commit**（寫進草稿庫），訊息格式是「簡報「標題」第 N 版」。內容一律從 GitHub API 讀，沒有部署延遲的問題。

### 匯出（PDF / PPTX）

- 用 html-to-image 把每頁轉成圖。
- PDF 用 jsPDF，960×540 pt。
- PPTX 用 pptxgen，每頁一張圖，並帶上講者備註。
- 字型嵌入用的 CSS 只計算一次。字型的 `<link>` 都設了 `crossOrigin='anonymous'`，否則讀不到 cssRules。

### 新簡報（在書架按「＋ 新簡報」）

- 建立 `d<base36 時間戳>`，沿用她選的那一份簡報的 `faces` 和 `css`，內含一頁封面，建立後直接開啟。
- 一次 commit 兩個檔案：新的 `deck.json`，以及更新後的 `decks.json`。

---

## 7. 你（Agent）的工作方式

### 三個 repo

| repo | 本地路徑 | 用途 |
|---|---|---|
| `eleaxxl/slides-editor` | `/home/claude/slides-editor` | 改編輯器功能 |
| `eleaxxl/slides-drafts` | `/home/claude/slides-drafts` | 草稿；除非 Elea 要你代改內容，否則只讀 |
| `eleaxxl/loveurself` | `/home/claude/loveurself` | 練習愛自己課程網站（播放器、學員手冊、練習頁） |

- 新的對話要先用 add_repo 把需要的 repo 加進來再 clone。草稿庫是私人的，要 push 權限才能代改。
- **push**：`git pull -q --rebase && git -c push.negotiate=true push -q origin HEAD`；commit 結尾照 session 規定加 attribution trailer。
- **確認部署**：`gh run list -R eleaxxl/<repo> -L 1`，大約一分鐘上線。部署卡住時，推一個空 commit 重觸發。

### 取件（放進課程）

照草稿庫 `PUBLISH.md` 做，課程規則看課程 repo 的 `slides/RULES.md`。

### 代改草稿內容

- 保留 `title`、`faces`、`css`，只改 `slides`；新頁給唯一 `id`。
- 圖片放 `decks/<id>/img/`，HTML 裡寫相對路徑。
- **記得 `rev` 加 1、更新 `updated` 與 `decks.json`**。

### 搬舊簡報

例如第一到三堂的 Claude 簡報 artifact 或 Google 簡報：每頁轉成一個 `<section>`，樣式用既有 css 的 class，物件用絕對定位，存進草稿庫。

### 測試

- Playwright 在 `/opt/npm-tools/node_modules/playwright`。本地 `python3 -m http.server`，用 `context.route('https://api.github.com/**')` 模擬 API，從本地草稿庫回檔案，攔截 git/blobs、trees、commits 檢查存檔內容。
- 用 `addInitScript` 在 sessionStorage 放假的 `slides_editor_tok` 跳過登入。
- 沙盒擋 Google Fonts，字型不對是正常的。
- 改 `deck.html` 前先備份（不要 commit 備份檔）。改完跑冒煙測試、確認沒有 pageerror，才 push。

## 8. 字型（有授權地雷）

字型選單在 `deck.html` 的 `FONTS` 陣列與 `setupFonts()`，分三組：

### ① 開源字型（任何裝置都看得到）

| 字型 | 來源 |
|---|---|
| 霞鶩文楷（LXGW WenKai TC） | Google Fonts |
| 思源黑體（Noto Sans TC） | Google Fonts |
| 思源宋體（Noto Serif TC） | Google Fonts |
| 粉圓（Huninn） | Google Fonts |
| 芫荽（Iansui） | Google Fonts |
| 滑油字（WD-XL Lubrifont TC） | 自架 `fonts/lubrifont.woff2` |

滑油字的自架檔是常用繁體字子集：Big5 常用字 A440–C67E，加符號、ASCII 和既有簡報用到的字，用 pyftsubset 轉成 woff2，約 1.8MB。

### ② 本機字型（只在已安裝的電腦上顯示，請用 Chrome）

娉婷 木蘭、娉婷 飛燕、兮宋、豐宋體、源雲明體、源泉圓體。

- 用 `@font-face{src:local(...)}` 叫用 Elea 電腦裡**已安裝**的字型。**不上傳任何字型檔**。
- 沒裝的裝置會退回思源宋體或粉圓。
- Safari 不讓網頁讀取使用者自裝的字型，所以要用 Chrome。
- 源雲明體、源泉圓體的 local() 名稱是推測的，尚未確認。

### ③ 系統字型

襯線、黑體。

### 授權鐵則（2026-12-16 讀過授權檔確認）

- **ET 娉婷**（意諾字型）、**兮宋**、**豐宋體**（Fonttype）：商用授權，**明文排除 Webfont**，也禁止放在任何連網的伺服器或雲端，Google Drive 也算。**不得**把字型檔放進 repo 或從 Drive 載入，只能用 local()。
- **柑仔蜜、淚體、日花**（justfont 商店版）：限兩台裝置，不得分享。不能用在系統裡。
- **源雲明體、源泉圓體**是 OFL 開源，可以自架。但 Drive 上的 .ttc 超過連接器 10MB 的下載上限。若 Elea 把檔案傳進對話，可以瘦身後放進 `fonts/`，再移到開源組。
- 授權檔在她的 Google Drive「字型」資料夾（id `13vKLhMUG7xoiEd9j2WaeWF1AOqLMz1gK`）。

---

## 9. 曾踩過的坑（別再踩）

- **在主文件裡序列化圖片會觸發 404**（相對路徑被錯誤解析）。要在 inert 的 template 文件裡處理：`importNode`。
- **CSS 命名衝突**：deck 的 css 會套用到編輯器 UI。編輯器自己的元素避開 `.frame`、`.card` 這類常見名稱。
- **打字物件的 focus 會有競態**，要同步 focus，並加備援。
- **iPad 繪圖筆與翻頁打架**：靠 pointer 事件、工具開著時停用翻頁、防手掌誤觸來解。
- **筆工具列曾擋住右下控制鈕**，所以移到上方。
- **總覽頁背景要不透明**，工具列要能換行。
- **GitHub Pages 偶爾部署卡住**，推空 commit 重觸發。
- **剛存檔後網站約一分鐘才更新**。所以進入編輯時一律從 API 讀最新版，不讀 Pages 上的舊檔。

---

## 10. 待辦與可能的下一步

1. **把 loveurself 的 `slides/` 改成純播放器**：拿掉編輯，加上「觀看密碼／解密」支援（`deck.enc.json` 與加密圖片，見 PUBLISH.md）。寫 `slides/RULES.md`：放置位置、是否加密（練習愛自己的簡報是否加密，**先問 Elea**）、是否更新課程選單。然後從草稿庫重新取第四堂一次，驗證整條流程。
2. 完成後請 Elea 刪掉舊權杖「簡報系統」，並移除 loveurself 的 `slides/auth.json`。
3. 其他課程（金剛經讀書會、HSG 等）需要時，複製一份播放器到該課程網站，並寫該課程的 `RULES.md`。
4. 第一到三堂的簡報還沒搬進草稿庫。要搬之前先問她。
5. 源雲明體、源泉圓體：等她提供字型檔，瘦身後放進 `slides-editor/fonts/`，改成自架。
6. Elea 的偏好是「先做出來讓她玩，再依她的回饋修改」。功能討論時不要自作主張加她沒要的東西，例如範本庫、套索、雲端同步標註。
