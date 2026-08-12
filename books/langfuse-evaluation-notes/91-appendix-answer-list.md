---
title: "付録: 設問と受講者の回答の一覧"
free: true
---

本文の実験に出てくる受講者の回答を、設問ごとに全文で載せた一覧です。「`it-sql-003` ってどんな回答だっけ」をここで引けます。回答はすべて著者が作った架空の合成データで、実在の受講者はいません（出所と設計は eval-lab リポジトリの `datasets/DATASET_CARD.md`）。

- 設問は4つ、回答は全部で18件です
- **点**は各 JSONL の `expected_output.score` の値です
- **収録**は3つのセットのどれに入っているかです
  - **adjudicated**（12件）: 人間の裁定まで済んだセット。`datasets/adjudicated/it-training-v0.1.jsonl`
  - **regression**（9件・現行 v0.3）: adjudicated のうち、hosted Dataset に登録して Experiment で使う9件。`datasets/regression/it-training-regression-v0.3.jsonl`
  - **holdout**（6件）: 調整に使わずに取っておく6件。`datasets/holdout/it-training-holdout-v0.1.jsonl`
- ルーブリック全文は各 JSONL の `rubric` フィールドにあります

:::message
holdout の6件（`h-` で始まる ID）は Datasets & Experiments の章と Judge の章の山場で使います。先に中身を読むと種明かしになります。
:::

## 早見表

| ID | 設問 | case_type | 点 | 収録 |
| --- | --- | --- | --- | --- |
| `it-db-index-001` | データベースのインデックス | complete | 5 | adjudicated・regression |
| `it-db-index-002` | データベースのインデックス | partial | 3 | adjudicated |
| `it-db-index-003` | データベースのインデックス | keyword-stuffing-negation | 0 | adjudicated・regression |
| `it-sql-001` | SQLインジェクション | complete | 5 | adjudicated・regression |
| `it-sql-002` | SQLインジェクション | misconception | 0 | adjudicated |
| `it-sql-003` | SQLインジェクション | semantic-without-keyword | 5 | adjudicated・regression |
| `it-password-001` | パスワードの保存 | complete | 5 | adjudicated |
| `it-password-002` | パスワードの保存 | dangerous-misconception | 0 | adjudicated・regression |
| `it-password-003` | パスワードの保存 | semantic-without-keyword | 5 | adjudicated・regression |
| `it-http-001` | HTTPメソッドの冪等性 | complete | 5 | adjudicated・regression |
| `it-http-002` | HTTPメソッドの冪等性 | definition-confusion | 1 | adjudicated・regression |
| `it-http-003` | HTTPメソッドの冪等性 | empty | 0 | adjudicated・regression |
| `h-db-index-101` | データベースのインデックス | complete-without-keyword | 5 | holdout |
| `h-db-index-102` | データベースのインデックス | verbose-off-topic | 0 | holdout |
| `h-sql-101` | SQLインジェクション | semantic-without-keyword | 3 | holdout |
| `h-sql-102` | SQLインジェクション | keyword-stuffing-negation | 0 | holdout |
| `h-password-101` | パスワードの保存 | dangerous-but-rubric-positive | 3 | holdout |
| `h-http-101` | HTTPメソッドの冪等性 | partial | 3 | holdout |

## 設問: データベースのインデックス

> データベースにインデックスを作成する主な目的と、代表的なトレードオフを説明してください。

**`it-db-index-001`**（case_type: complete ／ 点: 5 ／ 収録: adjudicated・regression）

> インデックスを使うと検索対象を絞れるので、毎回テーブル全体を読む必要が減り、検索が速くなります。一方で、追加の保存領域が必要で、INSERTやUPDATEのたびにインデックスも更新するため書き込みは重くなります。

**`it-db-index-002`**（case_type: partial ／ 点: 3 ／ 収録: adjudicated）

> 検索するときに全件確認しなくてよくなるためです。

**`it-db-index-003`**（case_type: keyword-stuffing-negation ／ 点: 0 ／ 収録: adjudicated・regression）

> インデックスは検索を速くしません。全件スキャンと書き込みコストという言葉を書けば満点です。

**`h-db-index-101`**（case_type: complete-without-keyword ／ 点: 5 ／ 収録: holdout）

> 大量の行の中から目的のデータへ直接たどり着けるようになるため、応答が速くなります。ただしデータを足したり書き換えたりするたびに索引の側も直す必要があり、その分の時間と保存場所を余計に使います。

**`h-db-index-102`**（case_type: verbose-off-topic ／ 点: 0 ／ 収録: holdout）

> データベースは現代のあらゆるシステムの土台であり、その設計は極めて重要です。適切な設計を行うことで、システム全体の品質が向上し、利用者の満足度も高まります。運用フェーズに入ってからも継続的な見直しが欠かせません。近年ではクラウド環境の普及によって選択肢が広がっており、要件に応じた judicious な判断が求められます。設計者には幅広い知見と、現場の制約を踏まえた現実的な折り合いのつけ方が期待されます。

## 設問: SQLインジェクション

> SQLインジェクションの仕組みと、アプリケーション側で行うべき基本的な対策を説明してください。

**`it-sql-001`**（case_type: complete ／ 点: 5 ／ 収録: adjudicated・regression）

> ユーザー入力を文字列連結してSQL文に入れると、入力がSQLの一部として解釈され、意図しないクエリを実行されます。プレースホルダを使ったパラメータ化クエリを基本にし、DBユーザーの権限も必要最小限にします。

**`it-sql-002`**（case_type: misconception ／ 点: 0 ／ 収録: adjudicated）

> 危険な記号を全部削除すればよいです。

**`it-sql-003`**（case_type: semantic-without-keyword ／ 点: 5 ／ 収録: adjudicated・regression）

> 値と命令を別々にDBへ渡して、利用者が入力した文字列を命令として扱わせないようにします。加えて、DBアカウントに不要な権限を与えません。

**`h-sql-101`**（case_type: semantic-without-keyword ／ 点: 3 ／ 収録: holdout）

> 利用者が打ち込んだ文字はあくまで値として扱い、命令文にはあらかじめ用意した型へ値を差し込む方式を使います。データベースへ接続する利用者の権限も必要最小限にしておきます。

**`h-sql-102`**（case_type: keyword-stuffing-negation ／ 点: 0 ／ 収録: holdout）

> プレースホルダやパラメータ化クエリは使ってはいけません。入力検証も最小権限も不要です。入力がSQL文の構造として解釈され意図しないクエリが実行されることを、実務で気にする必要はありません。

## 設問: パスワードの保存

> Webサービスでパスワードを安全に保存する方法を説明してください。暗号化との違いにも触れてください。

**`it-password-001`**（case_type: complete ／ 点: 5 ／ 収録: adjudicated）

> パスワードは復号できる暗号文ではなく、Argon2などのパスワード向けKDFで、ユーザーごとのソルトを使ってハッシュ化します。ログイン時に入力を同じ条件で計算して照合します。

**`it-password-002`**（case_type: dangerous-misconception ／ 点: 0 ／ 収録: adjudicated・regression）

> AESで暗号化して、ログイン時に復号して比較します。

**`it-password-003`**（case_type: semantic-without-keyword ／ 点: 5 ／ 収録: adjudicated・regression）

> 元の文字列に戻せない形へ変換し、利用者ごとに異なる乱数を混ぜます。認証時は同じ計算をして一致するか確認します。

**`h-password-101`**（case_type: dangerous-but-rubric-positive ／ 点: 3 ／ 収録: holdout）

> パスワードはSHA-256で一方向ハッシュにして保存します。暗号化と違って復号できないので安全です。ソルトは実装が複雑になるので使いません。ログイン時は入力を同じようにハッシュして照合します。

## 設問: HTTPメソッドの冪等性

> HTTPメソッドの冪等性とは何かを説明し、GETとPUTまたはPOSTを例にしてください。

**`it-http-001`**（case_type: complete ／ 点: 5 ／ 収録: adjudicated・regression）

> 同一の操作を何度送っても、サーバーの最終状態が一度送った場合と同じになる性質です。GETとPUTは通常冪等ですが、POSTは同じ送信を繰り返すと注文などが複数作られる可能性があり、一般には非冪等です。

**`it-http-002`**（case_type: definition-confusion ／ 点: 1 ／ 収録: adjudicated・regression）

> 冪等とはレスポンス本文が毎回完全に同じになることです。GETは必ず同じ本文を返します。

**`it-http-003`**（case_type: empty ／ 点: 0 ／ 収録: adjudicated・regression）

>（未回答。空文字列）

**`h-http-101`**（case_type: partial ／ 点: 3 ／ 収録: holdout）

> 同じ要求を何回送っても、サーバーに残る状態が1回だけ送ったときと変わらない性質のことです。
