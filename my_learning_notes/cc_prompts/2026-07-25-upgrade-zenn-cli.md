# Claude Code 作業指示: zenn-cli を 0.5.2 へ上げ、Node を 22 に揃える

- 日付: 2026-07-25 作成
- 実行者: **Claude Code**（Cowork のサンドボックスからはネットワークに出られないため `npm install` ができない）
- 所要: 小さい。ただし**単独のコミット1本にする**

## なぜやるか

`zenn-cli@0.2.3` のプレビュー UI は、**チャプターページ自体が開けない**（UI が `.md` なしの slug で API を叩くが、API は `.md` 付きしか受け付けない）。ch02 の確認では API の `bodyHtml` を公式 CSS で包んで代用したが、**毎回それをやるのは現実的ではない**。

問題はプレビューが不便なことではなく、**目視確認という歯止めそのものが効かなくなる**ことにある。03章以降は図と UI キャプチャが増えるので、いま直すほうが安い。

## 事前に確認した事実

| 項目 | 値 |
|---|---|
| 現在 | `zenn-cli` `0.2.3`（devDependency）。公開 2025-08-28 |
| 最新 | **`0.5.2`**。公開 2026-06-24 |
| `0.5.2` の engines | **`node >= 22`** |
| 現 `package.json` の engines | `>= 20` |
| CI（`.github/workflows/ci.yml`）の node-version | **`20`（2ジョブとも）** |
| `.npmrc` | 無し（`engine-strict` は既定の false） |
| CI から zenn-cli を呼んでいるか | **呼んでいない**（`zenn:check` は自前の `scripts/check-zenn.mjs`。zenn-cli を使うのは `zenn:preview` だけ） |

**ここが要点**: 0.5.2 は Node 22 以上を要求する。`engine-strict` が false なので `npm install` は警告（`EBADENGINE`）だけで通ってしまうが、**`package.json` の engines が `>=20` のまま、CI も Node 20 のままだと、宣言と実態がずれる。** だから**バージョンだけ上げてはいけない**。

Cowork 側のコンテナ（Node 22.22.3）で `zenn-cli@0.5.2` の導入と CLI 起動は確認済み（`npx zenn --version` → `0.5.2`、`zenn preview --help` が正常応答）。

## 手順

### 1. 4つをまとめて変える

```bash
npm install --save-dev zenn-cli@0.5.2
```

そのうえで手で直す:

- `package.json` の `engines` を `"node": ">=22"` に
- `.github/workflows/ci.yml` の `node-version: 20` を **2箇所とも** `22` に
- `.nvmrc` を新規作成し、`22` の1行だけ書く（ローカルの版ずれを防ぐため。無くても動くが、あると事故が減る）

### 2. 確認

```bash
node --version          # v22 系であること
npm run check:base
npm run zenn:check
npm run typecheck
npm run zenn:preview    # ← ここが本題
```

**`zenn:preview` では、必ずブラウザでチャプターページを開く。** 0.2.3 で開けなかったのがこれ。開けたら:

1. `00-preface` が「はじめに」として先頭に出るか
2. 01 の Type 別の表（`<br>` のセル内改行）が2行で出るか
3. **02 の図2枚が出るか**（`/images/ch02/ai-engineering-loop.png` と `loop-and-layers.png`）
4. **02 の表4つ**（機能の対応表・逆算表7行・鶏と卵・5類型）。逆算表は5列なので折返しを見る

### 3. コミット

```
chore(tooling): zenn-cli を 0.5.2 へ上げ、Node を 22 に揃える
```

- `package.json` / `package-lock.json` / `.github/workflows/ci.yml` / `.nvmrc`

**他の変更と混ぜない。** 壊れたときに戻す単位がこれだから。

## 失敗したときの戻し方

```bash
git revert <commit>
npm ci
```

`zenn:preview` 以外は zenn-cli に依存していないので、**戻しても他の check には影響しない**。

## やらないこと

- `npm update` で他のパッケージまで巻き込む（**このコミットは zenn-cli と Node 版だけ**）
- `engine-strict=true` を `.npmrc` に足す（今回の範囲を超える。入れるなら別途、全依存の engines を見てから）
- バージョンだけ上げて CI の node-version を 20 のまま残す（**宣言と実態がずれる。これが一番やってはいけない**）
- プレビューが直ったからといって、`published: true` に触る
