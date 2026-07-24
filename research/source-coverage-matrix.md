# Source Coverage Matrix

これはtopicごとに「何を根拠にでき、何が不足しているか」を見る表です。公式サイト・GitHub・YouTubeから何件取得したかは `research/sources/COVERAGE.md`、引用可能なSource IDは `research/sources/registry.json` を正本にします。

| Topic | Definition / current behavior | Hands-on / video | Research / critique | Japanese / practice | Main gap |
|---|---|---|---|---|---|
| why-evaluation | `LF-EVAL-001`, `LF-EVAL-002`, `LF-BLOG-001` | local baseline | evaluation literature to expand | `JP-TECHDOCTOR-001` | business/product examples |
| overview | `LF-DOC-001`, `LF-OBS-001`, `LF-PROMPT-001` | `LF-YT-002` pending review | - | `LF-ACADEMY-JP-001` pending review | current video timestamps |
| tracing | `LF-OBS-002`, `LF-OBS-003` | local Langfuse run not yet measured | - | `JP-ZOZO-001` indexed | actual UI screenshots/report |
| scores | `LF-SCORE-001`, `LF-SCORE-002`, `LF-EVAL-006` | `LF-YT-005` pending review | metric references to expand | `JP-CLOUDACE-001` indexed | Score Config UI measurement |
| human-evaluation | `LF-EVAL-005` | synthetic annotation round | `PAPER-IAA-001` indexed | practical annotation source needed | IAA metric selection and UI run |
| llm-as-a-judge | `LF-EVAL-003` | `LF-YT-003` indexed | `PAPER-JUDGE-001..003` | Japanese calibration case needed | reproduce judge vs human comparison |
| datasets-experiments | `LF-DATA-001`, `LF-EXP-001..004` | local baseline, `LF-YT-004` pending | experiment design sources to expand | `JP-TECHDOCTOR-001` | hosted Dataset Run measurement |
| prompt-management | `LF-PROMPT-001` | Prompt v1/v2 files | - | practical source needed | sync and label behavior measurement |
| code-evaluators | `LF-EVAL-004` | local format evaluator | - | practical source needed | UI execution environment test |
| agents/multi-turn | Cookbook and `LF-DISCUSS-001` indexed | `LF-YT-007` pending | agent-evaluation papers needed | - | later-phase scope |

この表は「資料がある」ことと「確認済み」を分けます。`indexed` や `pending review` は公開根拠として未完了です。
