# 人間評価: Source map

| Source ID | 役割 | 読む深さ | 状態 |
|---|---|---|---|
| `LF-EVAL-005` | Annotation Queueの対象、Score、corrected output | important sections | reviewed |
| `LF-SCORE-003` | 人間・Judge間のmatched比較と統計指標 | important sections | reviewed |
| `PAPER-IAA-001` | タスクに応じた評価者間一致指標の選択 | abstract + limitations | indexed |
| `LF-YT-008` | 自由記述から失敗分類を作るワークフロー | targeted viewing | metadata-needs-review |
| `BLOG-HAMEL-EVAL-FAQ-001` | annotation、error analysis、人間とLLMの役割分担に関する実務FAQ | targeted questions | reviewed |
| `BLOG-HAMEL-JUDGE-001` | domain expertのpass/failとcritiqueをJudgeへ接続するworkflow | important sections | reviewed |
| `PAPER-HUMAN-001` | 生成文の人間評価を設計・報告するbest practices | abstract + recommendations | indexed |
| `PAPER-HUMAN-002` | human rating studyのstatistical powerとsample設計 | abstract + experiments | indexed |
| `JP-QIITA-METAEVAL-001` | human labelと複数judgeを混同行列・kappaで比較する実装例 | important sections + code | reviewed |
| `JP-CLOUDACE-JUDGE-001` | Langfuse上のjudge scoreとhuman annotationを突合する再現候補 | workflow + code caveats | reviewed |
| `JP-LAYERX-DATASET-001` | explicit/implicit feedbackからreview対象を集める本番case | important sections | reviewed |

## 使うときの注意

- 公式 Docs を仕様の根拠にする。
- Blog / YouTube はワークフローと具体例の補助に使う。
- 論文の数値を今回のケースへそのまま外挿しない。
