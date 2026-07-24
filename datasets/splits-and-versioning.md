# Split と Version の運用

## split の役割

### candidates

評価候補です。簡単なケースだけでなく、次を意図的に集めます。

- 本番で失敗したケース
- 境界ケース
- 危険な誤答
- 意味は正しいが表現が異なるケース
- 長文・短文・空欄
- ルーブリックを揺さぶるケース

### regression

日常的に何度も実行し、既知の能力を壊していないか確認します。開発者が内容を知っていて構いません。ただし regression だけへ最適化すると過学習するため、新規ケースを継続追加します。

### holdout

最終候補の比較にだけ使い、Prompt 改良中には見ません。公開リポジトリに入れた時点で真の holdout ではありません。このリポジトリの `holdout/` は空にしています。

## version の考え方

データセットは `MAJOR.MINOR.PATCH` で管理します。

- MAJOR: スキーマ非互換、ID体系変更、評価目的の大幅変更
- MINOR: ケース追加、ラベルやルーブリックの意味のある変更
- PATCH: 誤字や説明文など、評価意味を変えない修正

例:

```text
0.1.0  初期の合成ケース
0.2.0  ネットワーク分野を追加、SQL問題の部分点ルールを改訂
1.0.0  運用手順と品質基準を満たした最初の安定版
```

## ID は不変にする

ケース ID を使って、Trace、Annotation、Experiment、記事中の説明を結びます。入力を大きく変える場合は、古い ID を再利用せず新しいケースとして追加します。

## ラベル変更の記録

ラベルを変更した場合は、最低限次を残します。

```json
{
  "case_id": "it-sql-003",
  "from_dataset_version": "0.1.0",
  "to_dataset_version": "0.2.0",
  "old_score": 3,
  "new_score": 5,
  "reason": "専門用語の明示を必須とする誤った解釈を修正",
  "decision_record": "reports/decisions/..."
}
```

## Experiment の比較可能性

結果を比較するときは、少なくとも次を固定・記録します。

- dataset version
- split
- rubric version
- prompt version
- model/provider/version
- temperature 等の生成条件
- evaluator version
- 実行日時

Dataset が違う Experiment の平均値を、そのままプロンプト改善の証拠にしないでください。
