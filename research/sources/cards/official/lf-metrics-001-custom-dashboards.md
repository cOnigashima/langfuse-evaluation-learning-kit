---
source_id: LF-METRICS-001
title: "Custom Dashboards"
kind: official-docs
status: reviewed
last_verified_at: 2026-07-25
topics: [dashboard, metrics, monitoring, segmentation]
---

# 30秒要約

Langfuse の Metrics 配下にあるカスタムダッシュボード。**Widget**（個別の可視化部品）を作り、**Dashboard**（Widget を並べたもの）に配置する二層構造。Widget は Data Source / Metrics / Dimensions / Filters / Chart Type の5つで構成する。プロジェクトの Home ページ自体がダッシュボードで、既定を差し替えられる。

# この資料が答える問い

- 何をどう集計・分割して見られるのか（05章の教材が成立するか）
- セグメント（`case_type` 別など）で割れるのか
- ダッシュボードを版管理・再現できるのか

# 重要な主張

- `[SOURCE]` Widget の構成: **Data Source**（traces / observations / **evaluation scores**）/ **Metrics**（count、latency、cost、scores 等）/ **Dimensions**（グループ化: user、model、time、trace name 等）/ **Filters** / **Chart Type**。
- `[SOURCE]` フィルタは豊富。**Metadata Filters** / 時間 / User Properties / Model Parameters / **Tags and Labels** / **Score Thresholds**。
- `[SOURCE]` チャート種: line / bar / time series / pie。
- `[SOURCE]` Widget と Dashboard は **versioned JSON** で import / export できる（`$langfuseWidget` / `$langfuseDashboard`、version 1）。DB の ID を含まないためプロジェクト・インスタンス間で可搬。
- `[SOURCE]` Public API（`/api/public/unstable`）・**Langfuse CLI**・**MCP server** からダッシュボードを管理できる。CLI 経由ならダッシュボード定義をバージョン管理に置ける。ただしこれらのエンドポイントは **unstable** と明記されている。
- `[SOURCE]` Widget 単位で environment フィルタを持て、その場合ダッシュボードの environment セレクタを上書きする。
- `[SOURCE]` Langfuse キュレーション済みダッシュボード（Latency / Cost / Usage）がある。編集すると複製が作られ、元には触れない。
- `[SOURCE]` Langfuse v4 では一部のダッシュボード挙動が変わる（別FAQあり）。

# ★本書に効く制約（最重要）

**metadata はフィルタには使えるが、breakdown 次元（Dimension）には使えない。**

- 公式ドキュメントの Advanced Filtering に metadata は**フィルタ**として明記されているが、Dimensions の例示は `user, model, time, trace name` であり metadata は含まれない `[SOURCE]`
- コミュニティでは「Dimension に選べるのは標準フィールド（`name` / `user` / `session` / `release` / `version`）とタグ」とされ、metadata を次元にする要望が継続中 `[SOURCE]` GitHub discussions #9043 / #10833 / #12614 / #6675（`LF-DISCUSS-002`）

## 影響と対処

05章の中心教材は「`case_type` でセグメントを切ると、全体が改善しているのに危険なケースだけ動いていないのが見える」こと。metadata に `case_type` を入れる設計では**成立しない**。

| 切りたい軸 | 持たせ方 | 根拠 |
|---|---|---|
| `case_type` | **trace の tag** | タグはカテゴリ次元として使える |
| 採点器の世代 | **`version`** | 標準次元。世代は文字どおりバージョン |
| 類似度の実数値・matched keywords・プロンプト版 | metadata | 「後で読みたい詳細」はこちら |

**03章の Trace 設計に前倒しで反映済み**（tag と version は trace 作成時に付けるため、後から足すには送り直しが要る）。

# 制約・変更されやすい点

- `[TODO-VERIFY]` 実UIでの確認は未。Dimension の選択肢が実際に何かは、03章の疎通時に目視すること。
- metadata 次元の制約はコミュニティ情報が主。**公式ドキュメントは「使えない」と明言してはいない**ため、解消済みの可能性もある。
- API / CLI / MCP のエンドポイントは公式に unstable と書かれている。原稿で手順として書くのは避ける。
- v4 での挙動変更あり。

# 実践・原稿への適用

- 05章の操作: Widget を作る → Data Source に scores → Dimension に version（世代）→ さらに tag で割る
- ダッシュボードの JSON export は、読者が同じ画面を再現する手段として使える `[TODO-VERIFY]` 実際に配布して動くか未確認
- Monitors and Alerts は05では扱わない（「何を異常と呼ぶか」が決まる前にアラートは設定できない、が05の主張のため）

# 原典

- URL: https://langfuse.com/docs/metrics/features/custom-dashboards
- 取得日: 2026-07-25（本文を直接取得して確認）
- 関連: `LF-DISCUSS-002`（metadata 次元の制約）/ `LF-CHANGELOG-001`

# 未解決の問い

- Dimension に実際に選べる項目の正確な一覧 `[TODO-VERIFY]`
- score の CATEGORICAL 値を次元として使えるか（使えるなら `case_type` を score として持たせる案も成立する）
- セルフホスト環境での差異
