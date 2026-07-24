# Content state machine

```text
idea
  → collecting
  → source-reviewed
  → lab-ready
  → measured
  → rough-draft
  → evidence-reviewed
  → author-rewrite
  → publish-ready
  → published
  → stale / revise
```

## ルール

- `source-reviewed` 前に断定的な記事へしない
- `measured` は実行ログまたは画面確認がある場合だけ
- `author-rewrite` は著者が AI 出力を読んだだけではなく、自分で再構成した状態
- 公開後も `last_verified_at` を見て `stale` 判定する
