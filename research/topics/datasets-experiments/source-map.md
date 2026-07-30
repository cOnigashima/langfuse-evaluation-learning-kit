# Dataset と Experiment: Source map

| Source ID | 役割 | 読む深さ | 状態 |
|---|---|---|---|
| `LF-DATA-001` | Dataset item、expected output、運用機能の現行仕様 | important sections | reviewed |
| `LF-EXP-001` | Dataset・Run・Trace・Scoreの関係 | important sections | reviewed |
| `LF-EXP-002` | JS/TS runner、local/hosted差、evaluator API | important sections | reviewed |
| `LF-EXP-003` | UI実験の対象範囲と操作候補 | important sections | reviewed |
| `LF-EXP-004` | CI/CDへ品質条件を組み込む公式パターン | important sections | reviewed |
| `LF-RESOURCE-001` | 評価セットを継続保守する考え方 | important sections | reviewed |
| `LF-YT-004` | Experimentの画面と説明順を把握 | targeted viewing | metadata-needs-review |
| `BLOG-HAMEL-JUDGE-001` | expert critiqueからdatasetとJudgeを反復する実務workflow | important sections | reviewed |
| `BLOG-SHREYA-FLYWHEEL-001` | production dataを評価と継続改善へ戻す設計 | important sections | reviewed |
| `PAPER-EVAL-002` | capability×test typeでfailure caseを設計するbehavioral testing | abstract + method | indexed |
| `PAPER-EVAL-003` | 人間とmodelをloopに入れたdynamic dataset creation | abstract + method | indexed |
| `JP-SEYA-EVAL-001` | 独自基準・Datasetを探索と本番feedbackで育てる実務者の考察 | important sections | reviewed |
| `JP-LAYERX-DATASET-001` | synthetic sampleとproduction traceからDatasetを育てる本番case | important sections | reviewed |
| `JP-LAYERX-EXPERIMENT-001` | Experiment Runner SDKでtask・evaluator・run比較をつなぐ実装case | important sections + code | reviewed |
| `JP-TECHDOCTOR-001` | Trace・feedback・Dataset・Prompt Experimentの運用case | important sections | reviewed |

## 使うときの注意

- 公式 Docs を仕様の根拠にする。
- Blog / YouTube はワークフローと具体例の補助に使う。
- 論文の数値を今回のケースへそのまま外挿しない。
