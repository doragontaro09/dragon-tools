# SFC ローカル2人プレイの確認済みデータ（試験版）

2026-12-31、任天堂公式説明書・ソフト紹介を11本について確認。既存の全1,447件のID、作品名、SFC版発売日を突合した。協力8本、対戦5本（重複あり）。同時操作が可能なモードあり9本、交互・交代操作2本。未掲載1436本は未確認であって非対応とは判定しない。最大人数や専用機器要否は今回未調査。

|ID|作品|タイプ|操作|
|---|---|---|---|
|sfc-0205|[がんばれゴエモン ゆき姫救出絵巻](https://www.nintendo.co.jp/wii/vc/vc_ggy/vc_ggy_03.html)|協力|同時操作可|
|sfc-0206|[がんばれゴエモン2](https://www.nintendo.co.jp/wii/vc/vc_ggm2/vc_ggm2_01.html)|協力・対戦|同時操作可|
|sfc-0207|[がんばれゴエモン3](https://www.nintendo.co.jp/wii/vc/vc_gg3/vc_gg3_01.html)|協力|同時操作可|
|sfc-0560|[スーパーストリートファイターII](https://www.nintendo.co.jp/wii/vc/vc_sfnc/vc_sfnc_03.html)|対戦|同時操作可|
|sfc-0589|[スーパードンキーコング](https://www.nintendo.co.jp/clvs/manuals/ja/pdf/CLV-P-VAALJ.pdf#page=9)|協力・対戦|交互・交代|
|sfc-0673|[スーパーマリオカート](https://www.nintendo.co.jp/clvs/soft/mario_kart.html)|対戦|同時操作可|
|sfc-0676|[スーパーマリオワールド](https://www.nintendo.co.jp/wii/vc/vc_smw/vc_smw_13.html)|協力|交互・交代|
|sfc-1068|[パネルでポン](https://www.nintendo.co.jp/wii/vc/vc_pa/vc_pa_03.html)|対戦|同時操作可|
|sfc-1152|[ファイナルファイト タフ](https://www.nintendo.co.jp/wii/vc/vc_fit/vc_fit_01.html)|協力|同時操作可|
|sfc-1235|[星のカービィ3](https://www.nintendo.co.jp/wii/vc/vc_ka3/vc_ka3_01.html)|協力|同時操作可|
|sfc-1236|[星のカービィ スーパーデラックス](https://www.nintendo.co.jp/wii/vc/vc_kadx/vc_kadx_06.html)|協力|同時操作可|

補足：ドンキーコングのクラシックミニ紹介ページは同時プレイと記載するが、元のSFC説明書のプレイモード詳細では協力も対戦も交代操作と説明されるため詳細を優先。ゴエモン3は一人で進む場面も存在。localTiming は作品全体の単一保証ではなく、確認できたモードの代表的な操作形態。

## 次の実装受入条件
- 通常の16タイプ診断の挙動・全1,447発見候補は保持。「みんな派」とプレイ人数の意味は別。
- 任意フィルタ「実際に2人で遊べる作品（確認済みのみ）」は、明示的に選んだ場合のみ適用。所持/未所持との積集合。0件なら説明して未確認作品で穴埋めしない。
- 協力/対戦と同時/交互を区別し、公式出典、確認日を表示。未確認は未確認。今後の個別推薦スコアには別途作品特性の根拠を加える。
- 既存の所持/wishlistのデータ変更なし、価格や在庫は販売先で確認、プレビューnoindex/CSPを維持。
- 現在の確認済み件数を表示。現時点ではデータのみ、診断UIへの組み込みなし。検証済みプレビューは変更しない。
