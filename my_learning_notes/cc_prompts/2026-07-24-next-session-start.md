# 次セッション開始プロンプト（2026-07-24 作成）

新しい Cowork/Claude Code セッションの最初に貼る。

---

langfuse-evaluation-learning-kit の続きです。まず以下を読んでから会話を始めてください。

1. `my_learning_notes/CONTEXT.md`（現在地・決定ログ）
2. `my_learning_notes/ONTOLOGY.md`（用語と、本書の核である「採点LLMと評価LLMの入れ子構造」）
3. `my_learning_notes/GUIDE.md`（8フェーズの学習ループと9章マップ）
4. `git status` と `git log --oneline -10`（並行セッションが同じリポジトリを触っているため、最新状態を必ず確認する）

今日（前回セッション）決めたことの要点:
- Zenn第1版は9章。舞台設定は「案Y」= IT研修採点は元々キーワード/正規表現のレガシー自動化で、誤採点が多くLLMへ置き換える。置き換えたLLMも別種の間違い方をする、という二段の不信。
- 03章でA-2（採点アプリを早期にLLM化）を実装する方針。
- 本書の核は「採点する側のLLM」と「評価する側のLLM(Judge)」の入れ子構造。
- 02章は地図に徹する（Langfuseセットアップは別回）。03章は「送る章」ではなく「LLMの隠れた失敗を目撃する章」。
- 06章は人間の不一致を1例だけ生で見せ、統計(κ)には踏み込まない。07章の合格ラインは「Judgeと人間評価の相関」でシンプルに保つ。
- 04章（Scores）は並行セッションがすでに journal/run を作って review-ready まで進めている。触る前に `my_learning_notes/journal/2026-07-24-scores.md` と `my_learning_notes/runs/2026-07-24-04-scores.md` を読むこと。

私（著者）はいま学習設計（各章で何を学ぶか・問いは何か）を詰めている段階です。実際にLangfuseを操作しながら理解し記事の材料を集めるのは、この設計が固まった後です。次は ch02（全体像）の学習設計を、ch02のjourney（`my_learning_notes/journeys/ch02.md`）をたたき台に詰めるところから始めてください。
