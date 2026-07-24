# Lab fixtures

ローカルgrader、parser、evaluatorの境界条件を固定する小さなfixtureを置きます。Dataset本体のケースは `datasets/` が正本です。

想定例:

- 不正なJSON出力
- 必須フィールド欠落
- 点数が上限を超える出力
- criterion IDがルーブリックと一致しない出力

実験データとテスト用fixtureを混同しないでください。
