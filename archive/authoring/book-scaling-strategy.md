# Zenn から実践書へスケールする方針

## Zenn 第1版

- 概念と機能を理解するための体系的な資料集
- 7章を起点に不足論点を追加
- 公式資料と動画の索引を重視
- 一つの架空ケースを薄く通す

## 次の Zenn 拡張

- Score Analytics
- Code Evaluators
- Prompt Management
- Online Evaluation
- CI/CD
- RAG / Agent / Multi-turn
- 評価器の評価と統計

## 商業書候補

機能順ではなく、問題が発生する順に再構成する。

```text
動くが品質が分からない
→ Trace
→ 人間評価
→ Score とルーブリック
→ Dataset を育てる
→ Prompt を管理する
→ Experiment
→ Judge を校正する
→ 本番監視と回帰防止
```

Zenn の文章をそのまま束ねず、実験記録・失敗・意思決定を物語の材料として再編集する。
