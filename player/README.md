# 簡報播放器（純播放）

複製整個 `player/` 資料夾到課程網站的 `slides/`，就是那個課程的播放器。

```
slides/
├─ index.html     書架（讀 decks.json）
├─ deck.html      播放器：deck.html?d=<id>
├─ decks.json     這個課程有哪些簡報 [{id,title,group,rev,updated}]
├─ decks/<id>/    從草稿庫取來的簡報包
│   ├─ deck.json + img/            （不加密）
│   └─ deck.enc.json + img/*.enc   （加密，用 ../tools/encrypt_deck.py 產生）
├─ fonts/  lib/
└─ RULES.md       這個課程的取件規則（由 Agent 撰寫）
```

- 不加密的簡報：直接播放。
- 加密的簡報：開啟時要求觀看密碼；同一個分頁內記住密碼（sessionStorage `slides_view_pw`）。
- 播放器沒有編輯功能；編輯請用 https://eleaxxl.github.io/slides-editor/ 。
- 更新播放器程式時，只覆蓋 `deck.html`、`index.html`、`lib/`、`fonts/`，不要動 `decks/`、`decks.json`、`RULES.md`。
