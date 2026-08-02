# registry.json 追記案 — 後続動向4件（2026-07-31 裏取り済み）

journeys/ch07.md の指定（「07を実際に書く前に、この4つの後続動向を公式リポジトリ・論文で裏取りしてから registry へ正式追加する」）に基づく追記案。**裏取りは 2026-07-31 に Cowork が一次ソースで実施済み**（各カードの verified 欄参照）。**採否・ID・kind の確定は著者。** 確定したら `registry.json` の `sources` 配列へ追加し、`updated_at` を更新する。

## 判断が要る点（先に）

1. **`TOOL-` プレフィックスと `oss-tool` kind は新設の提案**。既存 registry に OSS ツールの枠が無い（Langfuse 自身のリポジトリは `official-github`）。代替案: DeepEval を `EXPERT-` 系に寄せる / kind を `oss-framework` にする
2. **llm-jp-judge は JP- と PAPER- のどちらに置くか**。実体はツール＋国内会議論文。ここでは JP-LLMJP-JUDGE-001（oss-tool）を提案
3. CheckEval / HD-Eval は素直に PAPER-JUDGE-008 / 009（既存系列の次番。006=Judging the Judges, 007=Survey と競合しないことを registry で確認済み）

## 追記エントリ案（既存スキーマに合わせた形）

```json
{
  "id": "PAPER-JUDGE-008",
  "title": "CheckEval: A reliable LLM-as-a-Judge framework for evaluating text generation using checklists",
  "url": "https://arxiv.org/abs/2403.18771",
  "kind": "paper",
  "publisher": "arXiv / EMNLP 2025",
  "language": "en",
  "authority": "primary-research",
  "status": "indexed",
  "topics": ["llm-as-a-judge", "checklist", "evaluation-stability"],
  "retrieved_at": "2026-07-31",
  "last_verified_at": "2026-07-31",
  "notes": "EMNLP 2025 Main 採録（aclanthology.org/2025.emnlp-main.796）。初版(2024-03)と採録版で実験構成が大きく異なる点に注意。カード: cards/inbox/paper-judge-008-checkeval.md"
}
```

```json
{
  "id": "PAPER-JUDGE-009",
  "title": "HD-Eval: Aligning Large Language Model Evaluators Through Hierarchical Criteria Decomposition",
  "url": "https://arxiv.org/abs/2402.15754",
  "kind": "paper",
  "publisher": "arXiv / ACL 2024",
  "language": "en",
  "authority": "primary-research",
  "status": "indexed",
  "topics": ["llm-as-a-judge", "criteria-decomposition", "human-alignment"],
  "retrieved_at": "2026-07-31",
  "last_verified_at": "2026-07-31",
  "notes": "ACL 2024 Long（aclanthology.org/2024.acl-long.413）。公式実装なし。分解＋選好学習した集約器が本体。カード: cards/inbox/paper-judge-009-hd-eval.md"
}
```

```json
{
  "id": "TOOL-DEEPEVAL-001",
  "title": "DeepEval — The LLM Evaluation Framework",
  "url": "https://github.com/confident-ai/deepeval",
  "kind": "oss-tool",
  "publisher": "Confident AI",
  "language": "en",
  "authority": "primary",
  "status": "indexed",
  "topics": ["llm-as-a-judge", "evaluation-framework", "g-eval"],
  "retrieved_at": "2026-07-31",
  "last_verified_at": "2026-07-31",
  "notes": "Apache-2.0。docs は 50+ metrics / README は 30+ と表記揺れ。2026-07-31 時点 v4.1.5 で活発。カード: cards/inbox/tool-deepeval-001.md"
}
```

```json
{
  "id": "JP-LLMJP-JUDGE-001",
  "title": "llm-jp-judge: 日本語LLM-as-a-Judge評価ツール",
  "url": "https://github.com/llm-jp/llm-jp-judge",
  "kind": "oss-tool",
  "publisher": "LLM-jp / NII LLMC",
  "language": "ja",
  "authority": "primary",
  "status": "indexed",
  "topics": ["llm-as-a-judge", "japanese", "safety-evaluation"],
  "retrieved_at": "2026-07-31",
  "last_verified_at": "2026-07-31",
  "notes": "NLP2025 Q2-4（anlp.jp/proceedings/annual_meeting/2025/pdf_dir/Q2-4.pdf）。v2.0.0 は 2026-07-15。帰属は「NII LLMC の研究者が開発・LLM-jp org で公開」。カード: cards/inbox/jp-llmjp-judge-001.md"
}
```

## 反映後にやること

- `BLOG-EUGENE-EVAL-002` カードの「原典未確認・一次ソース未特定」注記を更新（4件とも一次ソース特定済みへ）
- `research/topics/llm-as-a-judge/source-map.md` に4行追加（読む深さ: いずれも overview / 1行言及用）
- 07本文の「この分野は動いている」節の source_id 表記を、確定した ID に合わせる
