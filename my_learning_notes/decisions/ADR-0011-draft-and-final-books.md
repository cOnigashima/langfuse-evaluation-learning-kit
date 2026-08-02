# ADR-0011: draft と本稿をブックで分け、二周目の出力先を本稿にする

- 日付: 2026-08-02
- 状態: **採用**（著者決定 2026-08-02。旧決定「draft と本稿はファイルを分けない」を**廃止**）
- 関連: AUTHORING §5（本文読者テスト）/ REVISIONS R-01・R-09・R-16 / ADR-0008（読者リポ）/ ADR-0010（16GB・新モデル）
- 起点: 著者FB 2026-08-02「たぶん今あるbooksはdraft扱いになり、本稿を書くところがさらに別でできること。書き直しとそれを一章ずつ追うみたいなのが、Zennのプレビューでやりつつできること」

## 問い

一周目の rough-draft（books/langfuse-evaluation-notes-draft/、約230KB）に対し、二周目では本文読者テストの発見・新モデル（ADR-0010）・Langfuse v4（後述）を反映した全面的な書き直しが入る。同一ファイルを直し続けると、①draft のどこを直したか追えない ②書き直し前後を並べて読めない ③「本稿を書く場所」が存在しない。

## 決定

1. **現行ブックは draft として凍結する**（`books/langfuse-evaluation-notes-draft/`）。以後、本文の編集はしない（読者テストの入力・参照専用）。`TODO(rewrite)` マーカーの追記もしない——発見は本稿かREVISIONSへ
2. **本稿が正式 slug を最初から持つ**（2026-08-02 著者FB「本番前提じゃダメなの？」で初案の仮名 `-r2` を同日廃止し、命名を反転）: 本稿=`books/langfuse-evaluation-notes/`、draft は `books/langfuse-evaluation-notes-draft/` へ改名。章構成・ファイル名は同一に保つ（章対応が1対1）。draft 側 config の title に【draft・凍結】を付け、Zenn プレビュー（`npm run zenn:preview`）で**draft と本稿が並んで見える**——「書き直しを一章ずつプレビューで追う」はこれで実現する。改名に伴い `my_learning_notes/` `reports/` の歴史参照41ファイルを `-draft` パスへ機械置換済み（意味は不変: 当時指していたのは draft の本文）
3. **二周目セッションの出力は本稿の章ファイル**。draft 章を読者としてテストし、その場で本稿章を書き起こす（AUTHORING §6.6 の6点セット・R-14「素の使い方」・新モデル/新バージョンの実測値で）
4. **公開時の rename は不要**（本稿が最初から正式 slug）。公開は本稿 config の `published` を切り替えるだけ。draft 側は公開前に `archive/` へ移す
5. 数値・スクショの正本は本稿。draft の数値（旧モデル・v3）は歴史記録として `runs/` と共に残る

## 廃止する旧決定

「**draft と本稿はファイルを分けない**」（CONTEXT 押さえておく決定・2026-07 時点）。当時の理由は zenn:check による内部語検出と published ガードで足りるだったが、**書き直しの規模**（モデル・Langfuse バージョン・型の全面適用）が前提を超えた。zenn:check・revisions:list は両ブックに効くので検査体制は変わらない。

## 帰結

1. 章の相互参照（「03章で見たように」等）は本稿側では**本稿の章**を指す。draft への参照は本稿に書かない
2. `/images/chXX/` は本稿用に撮り直す（v4 UI・ADR-0010）。draft が参照する旧スクショはそのまま残す（上書きしない。ファイル名衝突時は `chXX/v4-` 接頭辞など本稿側の新名で回避）
3. REVISIONS の章別項目・本文マーカーは draft を指したまま凍結される。二周目の各章セッションが消化し、本稿に反映したら「済（本稿反映）」と追記する
4. 読者リポ（ADR-0008）に載る最終文面は本稿のみ

## 却下した案

- **同一ファイル + git ブランチ**: 差分は追えるが、プレビューで新旧を同時に見られない（著者要件に反する）
- **従来決定のまま書き直し**: 「本稿を書く場所が別」の要件を満たさない
- **本稿を仮名（`-r2`）で作り公開時に rename**（初案・同日差し替え）: 本番前提に反し、rename 時に参照の付け替えがもう一度発生する

## Langfuse バージョンの扱い（同日決定・ADR-0010 に追記事項）

二周目は **Langfuse v4 を基準にする**（著者決定 2026-08-02）。v4 セルフホスト GA は 2026-07-29 で、draft の実測（v3.224.1）の直後に出た。読者が公式手順で立てれば v4 になるため、v3 で書いた本稿は出た瞬間に画面が合わない。影響（要再検証 `[TODO-VERIFY]`）:

- **observations-first モデル**: Trace は仮想 root span になり、UI は単一 Observations ビューへ（03章の画面説明・スクショに直撃）`[SOURCE: langfuse.com/docs/v4]`
- **trace-level evaluator は v4 既定で停止**（07章の hosted Judge 設定に影響）`[SOURCE: v3→v4 upgrade guide]`
- **Monitors & Alerts・全文検索・Filter search bar がネイティブ搭載**（08章の題材に追い風。SCOPE §5 の「未カバー」リスト要更新）
- **ClickHouse 最低 25.12+**: v3 時代の「25.8 にピン」対策は v4 では成立しない。eval-lab `docs/langfuse-setup.md` の罠リストを v4 用に書き直す
- **旧 SDK は v4 既定（events_only）で拒否**: labs の JS SDK の対応確認が必要。legacy/dual モードの существование（移行期モード）も確認する
- 付録 Score 仕様ノートの v1/v2 API の癖（run 級 Score の取得経路など）は v4 の Observations/Metrics API v2 で変わる可能性が高い

導入は**移行ではなくフレッシュインストール**（ch03 kickoff ステップ0）。まっさらな v4 に読者と同じ手順で入ることが、setup 文書と 00 章の検証を兼ねる。旧 v3 環境は歴史データごと残す。
