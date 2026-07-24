# Decision: keyword baseline を negative control として残す

- Date: 2026-07-24
- Evidence: `my_learning_notes/runs/examples/local-baseline-v0.1.md`
- Status: accepted-for-learning-only

## Context

単純なキーワード採点は重大ケース合格率 0% で、製品用途には不適切だった。一方、失敗理由が説明しやすく、以降の改善を比較する基準になる。

## Decision

`keyword-baseline-v0.1` を本番候補ではなく、**negative control と教材**として固定する。

## Consequences

- Prompt / model の実験は、この baseline より良いだけでは採用しない
- 重大ケースは 100% を guardrail 候補とする
- baseline の既知の失敗を regression set から削除しない
- 本文では「決定論的だから信頼できる」と単純化せず、決定論的でも評価規則が粗ければ失敗する例として扱う
