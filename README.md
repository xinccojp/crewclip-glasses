# CrewClip for Meta Ray-Ban Display（グラス用デモ）

Meta Ray-Ban Display（MRBD）の **Web アプリ** として動く CrewClip のデモ。2026-12-01、クリスチャンさんにグラスが届き、
米倉さんの「作って」で作った。手順を 1 ステップずつレンズのカードに出し、つまむと「できた」、済ませた時刻を残す。最後に 1 問の確かめ。

- 公開先: https://xinccojp.github.io/crewclip-glasses/ （GitHub Pages・main の直下）
- グラスに追加する QR の中身: `fb-viewapp://web_app_deep_link?appName=CrewClip&appUrl=https%3A%2F%2Fxinccojp.github.io%2Fcrewclip-glasses%2F`
  （ふつうの https の QR はグラスが拾わない。Meta の決まり）。`qr.png` がその QR
- 手順の中身（2026-12-01 から 2 つ。はじめの画面で ↑↓ で選ぶ）: ①保守＝「Pump P-3 を整備する前のロックアウト」6 ステップ（1 つ目は 8 秒の動画＝CrewClip の見本 Corvane のロックアウト。元は 12 秒だが、8 秒目からの場面で南京錠に鍵が刺さったままだったので外した）②建設現場＝「Tie off before roof edge work」6 ステップ（作業場所の確認→ハーネス点検→はしご 4:1・上端 3 ft→定格アンカー（手すり不可）→ランヤード→声かけ）。それぞれ確かめ 1 問。架空の設備・現場。安全の見せ方は ../crewclip-安全表現チェック表.md。言葉は 12/1 から保守と建設の両方（crew・jobsite も可）
  架空の設備。言葉はグラス＝保守の決まり（team・techs。crew・jobsite は使わない）

## グラスに入れる（初回）

1. Meta AI アプリでグラスと Neural Band を設定し、どちらも最新に（グラス v125 以上・アプリ v272 以上）
2. Meta AI アプリ → 設定 → アプリ情報 → **バージョンを 5 回タップ** → 開発者モード ON
3. グラスで `qr.png` の QR を見る → 「追加」（未確認のアプリと出る）→ グラスのアプリ一覧のいちばん下に **CrewClip**
   - QR で出ないとき: Meta AI アプリ → Apps → Web Apps → Connect Web App に `https://xinccojp.github.io/crewclip-glasses/` を入れる
   - Web Apps 自体が出ないとき: Meta アカウントの国・誕生日（年齢）の条件

公開先の URL は変わらないので、中身を直しても入れ直しは要らない（グラスで開き直すだけ）。

## 操作（Neural Band・つるのタッチ）

| 画面 | つまむ（Enter） | → / ↓ | ← / ↑ | 戻る |
|---|---|---|---|---|
| はじめ | 選んだ手順を始める（途中なら続きから） | ↓ 次の手順 | ↑ 前の手順 | アプリを閉じる |
| ステップ | できた → 次へ（時刻を残す） | 同じ | 前のステップ | はじめへ |
| 確かめ | 答える | ↓ 次の選択肢 | ↑ 前の選択肢・← 最後のステップへ | はじめへ |
| 記録 | 最初から | 同じ | — | — |

パソコンで開くと 600×600 の枠で見られる（Enter＝つまむ・矢印＝スワイプ）。

## 決めたこと

- 表示は 600×600 の「光を足す」画面。背景は黒（透ける）で、カードだけを光らせる。色・字・角丸は Meta の部品集
  `@wearables-ui-toolkit/mrbd` に合わせた（面 #30333a・文字 #fff/#cfd3d9・青 #2694fe・緑 #26a756・角丸 32・Noto Sans・見出し 40/48・本文 28/36）
- 動画はレンズ全面に貼らず、カードの中の角丸の窓で流す（音なし・くり返し）
- Web アプリはグラスのマイク・カメラを使えない → 値の入力・写真はしない。記録はグラスの localStorage（`crewclip.glasses.v2`）だけ。
  上長への送信・報告書は無い（試作）
- 名前とアイコン: `.well-known/meta-wearables-manifest.json`（アイコンは白 1 色の PNG。グラスが色を付ける）。Jekyll が `.well-known` を
  落とさないよう `.nojekyll`
- 外のライブラリなし（Google Fonts の Noto Sans だけ）

## まだ確かめていないこと（実機）

- QR での追加・アイコンと名前の出方・Neural Band の操作がキーとして届くか（TranslateX の MRBD 版と同じ作りなので届くはず）
- 動画がグラスで流れるか（流れなくてもステップは進められる）
- 画面を消さない頼み（wakeLock）が効くか
