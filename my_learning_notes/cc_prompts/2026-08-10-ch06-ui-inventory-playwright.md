# ch06 UI 棚卸し（後半）— Playwright で残り6項目＋スクショ確定版素材（Claude Code 用）

作成 2026-08-10。`cc_prompts/2026-08-10-ch06-ui-inventory.md` の後継。前半（閲覧のみで確認できた8項目）は `runs/2026-08-10-ch06-ui-inventory.md` に記録済み。**このセッションは Playwright でブラウザを自動操作し、クリックが必要だった残りを消化して、同じ runs ファイルに「後半」として追記する。**

- 実行環境: 著者 Mac のローカル（Langfuse v4.1.0 = `http://localhost:3000`・project `grading-assistant`）
- スクリプトの置き場: **eval-lab の `scripts/ui-inventory.mjs`**（読者向け labs/ には置かない。使い捨ての執筆用ツール）。`npm i -D playwright && npx playwright install chromium` はeval-lab 側で
- スクショ出力先: 執筆リポの `my_learning_notes/assets/ch06/`（ファイル名は内容で。例 `dataset-empty-state-4options.png`）
- **認証情報の扱い**: ログインは docker の `.env`（`LANGFUSE_INIT_USER_EMAIL` / `LANGFUSE_INIT_USER_PASSWORD`）を **process.env 経由で読む**。コード・記録・スクショに直書き/写り込みさせない。1回ログインしたら `storageState` を保存して再利用
- 撮影規約: viewport 1600×1000・deviceScaleFactor 2。ページ全体でなく**主張が写る範囲**で。ダイアログは開いた状態で撮る

## スクリプトの骨格（selectors はセッションが実物に合わせて調整）

```js
// eval-lab: scripts/ui-inventory.mjs
import { chromium } from "playwright";
const BASE = process.env.LANGFUSE_BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch({ headless: false, slowMo: 100 });
const ctx = await browser.newContext({
  viewport: { width: 1600, height: 1000 },
  deviceScaleFactor: 2,
});
const page = await ctx.newPage();
// 1) ログイン → storageState 保存（2回目以降は storageState で起動）
// 2) 各項目ごとに page.goto → 操作 → page.screenshot({ path: ASSETS + "/<名前>.png" })
```

## 消化する項目（この順で。各項目: 操作→スクショ→記録1行）

1. **New dataset ダイアログ**: Datasets → New dataset。フォーム項目名を全部記録（Name / Description / Metadata / input・expected の schema 欄があるか）。`sandbox-empty` を作成して確定
2. **空状態の4択**: 作成直後の item 0件画面。**4つの選択肢の正確なラベルと説明文**を記録（前回「Add Manually 他」までしか見ていない。CSV・Trace からの取り込み・API の案内がどれかを確定）。スクショ=ch06 スクショ候補
3. **New item ダイアログ**: 項目名（Input / Expected output / Metadata の形式）。1件だけ手入力して作る（中身は sandbox-qa と同じで可）
4. **Trace → Dataset の導線**: Tracing → `grade_submission:` の Trace を1件開く → Observation 選択状態で「Add to dataset」相当の操作を探す（ボタン/⋮メニュー）。**あれば `sandbox-empty` に実際に積み、できた item の input / expected に何が入ったかを確認**（本番の答案を正解列候補に積む導線の実物。ch06「組み込むなら」の目玉候補）
5. **run 比較画面**: regression v0.1 → Experiments タブ → gen1-keyword / gen2-composite / v003 / v004-r1 をチェック → 比較を開く。**run 級の集計と case 級の並びが1画面に出る構図を撮る（ch06 山場スクショ①の確定版候補）**。1件の不一致行を開いた状態も1枚
6. **Select evaluators**: ドロップダウンを開いて中身を記録（何が並ぶか・LLM connection を要求されるか）
7. **Run experiment ダイアログ**: 開いて必須項目を記録（プロンプト選択・モデル・LLM connection の要否）。**実行はしない**（弾かれる想定の確認が目的）
8. **LLM connection の SSRF 確認**: Settings → LLM Connections で LM Studio（`http://localhost:1234/v1`・ダミーキー）を登録試行 → **エラーメッセージを文言ごと記録**（ch08 実測の再現。読者環境で UI 実験が使えない根拠）。登録が通ってしまった場合はその事実を記録して**接続を削除して原状回復**

## やらないこと

- 既存 Dataset・run・Trace の削除や編集（作ってよいのは `sandbox-empty` とその item だけ）
- 実験の実行（Run experiment は開くだけ）
- スクショへの認証情報・個人情報の写り込み（撮影前に画面を確認）

## 出口

1. `runs/2026-08-10-ch06-ui-inventory.md` に「## 後半（Playwright・2026-08-10）」として追記（項目ごとに `[MEASURED]`＋ch06 のどこに効くか1行）
2. CONTEXT 二周目トラッカー ch06 行の「UI 棚卸し残り6項目」を消し込み（**書き戻し前に現物を再読**）
3. スクリプトは eval-lab に残す（`scripts/ui-inventory.mjs`。次章 ch07 の Evaluators 棚卸しで再利用する）
4. `sandbox-empty` は消さずに残す（ch06 本文の「素の使い方」検証で再利用の可能性）。作った旨だけ記録
5. 結果の要約を著者へ（著者が Cowork の ch06 セッションへ貼る → v4 再構成に着手）
