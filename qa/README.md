# 修正後QA用スクリプト（配信対象外）

起点 9f3c966。合成データのみを使い、localhost 以外への通信は遮断する（GA/AdSense を含む）。

## 実行
`public/` と `wrangler.toml` を一時フォルダへコピーし、そこで `npx wrangler@4 dev --local --ip 127.0.0.1 --port 8787` を起動してから:

    node qa/fixes.js                    # 修正5項目
    (cd qa && node csv.js)              # CSV 129項目（export-*.csv を出力）
    (cd qa && node ux.js)               # 検索・画面・URL・404（csv.js の後に実行）
    (cd qa && node crawl.js && python3 report.py)   # 全ページ巡回

`before-fixes.log` は修正前（9f3c966）に `fixes.js` を実行した記録。
