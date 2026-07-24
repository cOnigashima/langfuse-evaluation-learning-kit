# Source Coverage Matrix

これはtopicごとに「何を根拠にでき、何が不足しているか」を見る表です。公式サイト・GitHub・YouTubeから何件取得したかは `research/sources/COVERAGE.md`、引用可能なSource IDは `research/sources/registry.json` を正本にします。

| Topic | Definition / current behavior | Hands-on / video | Research / critique | Japanese / practice | Main gap |
|---|---|---|---|---|---|
| why-evaluation | `LF-EVAL-001`, `LF-EVAL-002`, `LF-BLOG-001` | local baseline, `BLOG-HAMEL-EVALS-001` | `PAPER-EVAL-001` indexed | `JP-TECHDOCTOR-001` | connect research framework to product measurement |
| overview | `LF-DOC-001`, `LF-OBS-001`, `LF-PROMPT-001` | `LF-YT-002` pending review | - | `LF-ACADEMY-JP-001` pending review | current video timestamps |
| tracing | `LF-OBS-002`, `LF-OBS-003` | local Langfuse run not yet measured | - | `JP-ZOZO-001` indexed | actual UI screenshots/report |
| scores | `LF-SCORE-001`, `LF-SCORE-002`, `LF-EVAL-006` | `LF-YT-005` pending review | metric references to expand | `JP-CLOUDACE-001` indexed | Score Config UI measurement |
| human-evaluation | `LF-EVAL-005` | synthetic annotation round, `BLOG-HAMEL-JUDGE-001` | `PAPER-IAA-001`, `PAPER-HUMAN-001..002` indexed | practical annotation source needed | read papers, choose IAA/power method, run UI workflow |
| llm-as-a-judge | `LF-EVAL-003` | `LF-YT-003`, `BLOG-EUGENE-EVAL-001`, `BLOG-HAMEL-JUDGE-001` | `PAPER-JUDGE-001..005` | Japanese calibration case needed | reproduce judge vs human comparison |
| datasets-experiments | `LF-DATA-001`, `LF-EXP-001..004` | local baseline, `LF-YT-004`, `BLOG-SHREYA-FLYWHEEL-001` | `PAPER-EVAL-002..003` indexed | `JP-TECHDOCTOR-001` | hosted Dataset Run and dynamic failure-set measurement |
| prompt-management | `LF-PROMPT-001` | Prompt v1/v2 files | - | practical source needed | sync and label behavior measurement |
| code-evaluators | `LF-EVAL-004` | local format evaluator | - | practical source needed | UI execution environment test |
| RAG | Guides/Cookbook catalog | `BLOG-HAMEL-EVAL-FAQ-001` | `PAPER-RAG-001..002` indexed | - | compare component metrics against labeled failure cases |
| agents/multi-turn | Cookbook and `LF-DISCUSS-001` indexed | `LF-YT-007`, `COURSE-HF-AGENT-EVAL-001` | `PAPER-AGENT-001..002` indexed | - | reproduce trace-level and repeated-run reliability eval |

この表は「資料がある」ことと「確認済み」を分けます。`indexed` や `pending review` は公開根拠として未完了です。
