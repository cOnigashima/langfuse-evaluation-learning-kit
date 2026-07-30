# LLM-as-a-Judge: Source map

| Source ID | 役割 | 読む深さ | 状態 |
|---|---|---|---|
| `LF-EVAL-003` | Langfuse上のJudge設定とonline/offline適用 | important sections | reviewed |
| `PAPER-JUDGE-001` | Judgeの有効性とposition/verbosity/self-bias | abstract + limitations | reviewed |
| `PAPER-JUDGE-002` | rubricとstructured scoringの研究例 | abstract + limitations | reviewed |
| `PAPER-JUDGE-003` | position biasとcalibration/human fallback | abstract + limitations | reviewed |
| `LF-YT-003` | Dataset ExperimentへJudgeを付ける操作例 | targeted viewing | indexed |
| `LF-SCORE-003` | 人間・Judge間のmatched比較と統計指標 | important sections | reviewed |
| `BLOG-EUGENE-EVAL-001` | Judge方式、meta-evaluation、prompting、bias研究の横断地図 | important sections + references | reviewed |
| `BLOG-HAMEL-JUDGE-001` | expert critiqueからJudgeを反復構築する実務workflow | important sections | reviewed |
| `PAPER-JUDGE-004` | pairwise/listwiseにおけるposition biasのsystematic study | abstract + experiments | indexed |
| `PAPER-JUDGE-005` | context付き実務scenarioでJudgeをmeta-evaluateするbenchmark | abstract + limitations | indexed |
| `PAPER-JUDGE-007` | Judge設計・改善・bias・meta-evaluationの中核Survey | framework + experiments + figures | reviewed |
| `JP-GAUDIY-JUDGE-001` | code evaluator、LLM judge、judge自体の評価をつなぐ実装例 | important sections + code | reviewed |
| `JP-QIITA-METAEVAL-001` | human label・混同行列・kappaによるmeta-evaluation例 | important sections + code | reviewed |
| `JP-CLOUDACE-JUDGE-001` | Langfuse上でhuman/judge一致度を測る再現候補 | workflow + code caveats | reviewed |
| `JP-TSURUBEE-JUDGE-001` | 日本語の研究案内。個別claimは一次論文へ戻す | overview + references | reviewed |
| `JP-AISHIFT-BIAS-001` | judge biasの日本語taxonomyと論文索引 | taxonomy + references | reviewed |
| `JP-PHARMAX-JUDGE-001` | judge prompt改善の実務仮説 | techniques + limitations | reviewed |
| `JP-DXC-JUDGE-001` | Langfuse UI導線と小標本比較のanti-example | UI sections | reviewed |

## 使うときの注意

- 公式 Docs を仕様の根拠にする。
- Blog / YouTube はワークフローと具体例の補助に使う。
- 日本語のSurvey記事は探索用の索引として使い、研究claimは `PAPER-JUDGE-007` または個別一次論文へ戻す。
- 論文の数値を今回のケースへそのまま外挿しない。
