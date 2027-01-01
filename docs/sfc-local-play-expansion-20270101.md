# SFC ローカル2人プレイの公式資料確認（2027-01-01）

対象：`c1931bb3bfa8f826e17b21ca332572d2480ee79d` の全1,447件と既存の11件のタグを照合。追加6件・保留3件。公式任天堂の原版SFCソフトに関する配信時の操作説明・クラシックミニ紹介文の**テキスト部分のみ**を参照した。別機種版・オンライン追加仕様・ゲームジャンルからの推測は使用していない。原版実機では未検証、全モード・最大人数の網羅を保証しない。タグ未登録は未確認であり1人専用ではない。直接操作の並行性が分かる記述は「同時」扱いとし、交互操作や先攻後攻を明示する場合は「交互」とした。

## 追加6件

| DB ID・タイトル（発売日） | 確認した事実 | 採用タグ | 公式出典 |
|---|---|---|---|
| sfc-0175 カービィのきらきらきっず（1999-06-25） | SFCカセット版とNP版を確認。各プレイヤーが別盤面を持ち、連鎖で相手を攻撃、先に相手をゲームオーバーにする。 | 対戦・同時 | [原版情報](https://www.nintendo.co.jp/wii/vc/vc_kak/vc_kak_01.html) / [対戦操作](https://www.nintendo.co.jp/wii/vc/vc_kak/vc_kak_07.html) |
| sfc-0176 カービィボウル（1994-09-21） | 1打ごと交代し、星から得た得点を8ホールで競う。 | 対戦・交互 | [原版情報](https://www.nintendo.co.jp/wii/vc/vc_kb/vc_kb_01.html) / [対戦操作](https://www.nintendo.co.jp/wii/vc/vc_kb/vc_kb_06.html) |
| sfc-0296 豪血寺一族（1994-10-14） | 2人が別コントローラーで対戦。途中参加もできる。格闘戦の攻撃・防御の駆け引きも説明あり。 | 対戦・同時 | [原版情報](https://www.nintendo.co.jp/wii/vc/vc_gkt/vc_gkt_01.html) / [対戦操作](https://www.nintendo.co.jp/wii/vc/vc_gkt/vc_gkt_04.html) |
| sfc-0643 スーパーフォーメーションサッカー（1991-12-13） | 2人同時プレイ、対戦及びヒューマンカップの協力が説明に明示される。 | 協力・対戦・同時 | [原版SFC紹介](https://www.nintendo.co.jp/clvs/soft/sf_soccer.html) |
| sfc-0725 ストリートファイターIIターボ（1993-07-11） | 別コントローラー、各自キャラクター選択、同じ格闘試合での操作。原版紹介には対戦速度の設定もある。スーパーストリートファイターIIと区別。 | 対戦・同時 | [原版情報](https://www.nintendo.co.jp/wii/vc/vc_sft/vc_sft_01.html) / [対戦操作](https://www.nintendo.co.jp/wii/vc/vc_sft/vc_sft_05.html) |
| sfc-1299 マリオのスーパーピクロス（1995-09-14） | 2人が異なる色のカーソルを動かし、一つの問題を解く。 | 協力・同時 | [原版情報](https://www.nintendo.co.jp/wii/vc/vc_msp/vc_msp_01.html) / [操作](https://www.nintendo.co.jp/wii/vc/vc_msp/vc_msp_03.html) |

## 保留（今回データに入れない）
- sfc-0324 魂斗羅スピリッツ：[原版SFC紹介](https://www.nintendo.co.jp/clvs/soft/contora.html) は2人同時対応を明示。協力モードを直接説明する抽出可能な公式文字情報までは確認できなかった。
- sfc-0743 聖剣伝説2：[原版SFC紹介](https://www.nintendo.co.jp/clvs/soft/seiken.html) の2人同時対応は確認。人間プレイヤー同士の共同操作・人数の具体的な原版仕様は今回の確認では不足。
- sfc-0829 ダライアス・ツイン：[原版情報](https://www.nintendo.co.jp/wii/vc/vc_dt/vc_dt_01.html) で2人協力を確認。 [操作記述](https://www.nintendo.co.jp/wii/vc/vc_dt/vc_dt_04.html) だけでは同時操作の明示が不足。追加資料確認後に再判断。

## 回帰試験
`node qa/sfc-local-play-expansion-test.cjs`。追加6件の存在・タイトル照合・出典・各フィルター、保留3件が未確認扱い、全1,447件表示継続、既存11件の保持、不正レコード拒否。候補データに対するロジック試験まで。ブラウザー・実機・配信版確認は含まない。既存の検証済みタグは変更せず、スキーマ、UI、診断スコア、価格データは変更しない。
