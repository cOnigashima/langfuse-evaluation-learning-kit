# Langfuse 自前ホスト（ローカル）

このリポジトリの `npm run lab:langfuse` を、ローカルの Langfuse へ向けて実行するための手順。
すべて 2026-07-24 に公式ドキュメントで確認（`LF-SELFHOST-001`〜`004`, `LF-SDK-TS-002`）。

- Self-hosting Overview: https://langfuse.com/self-hosting
- Docker Compose: https://langfuse.com/self-hosting/deployment/docker-compose
- Configuration: https://langfuse.com/self-hosting/configuration
- Headless Initialization: https://langfuse.com/self-hosting/headless-initialization
- TS SDK Setup (v5): https://langfuse.com/docs/observability/sdk/typescript/setup

## 構成

- Langfuse 本体は**このリポジトリ外**の clone で動かす: `~/Documents/GitHub/langfuse`
- スタックは6コンテナ: `langfuse-web` / `langfuse-worker` / `postgres` / `clickhouse` / `redis` / `minio`
- 公式推奨リソースは 4 core / 16 GiB。ローカル eval なら既定でも起動する

### このマシンの clone 固有の点

`~/Documents/GitHub/langfuse/docker-compose.yml` はポートが既定から変更されている:

| サービス | ホスト:コンテナ |
|---|---|
| langfuse-web | **48721**:3000 |
| minio (API) | 53847:9000 |

そのため **web UI と SDK 接続先はどちらも `http://localhost:48721`**（既定の 3000 ではない）。

## 秘密情報の扱い

`.env` はこのリポジトリの安全フックにより Claude が作成・閲覧しない。**利用者が管理する。**

- サーバー側: `~/Documents/GitHub/langfuse/.env`（secret と headless init）
- クライアント側: このリポジトリの `.env`（`.env.example` からコピー、SDK 接続キー）

いずれも Git 追跡外。値の雛形は `.env.example` と本 README を参照。

### サーバー側 `~/Documents/GitHub/langfuse/.env`

```
ENCRYPTION_KEY=<openssl rand -hex 32>
NEXTAUTH_SECRET=<openssl rand -base64 32>
SALT=<openssl rand -base64 32>

# 初回起動時に org/project/user/key を自動作成（DB が空のときのみ有効）
LANGFUSE_INIT_ORG_ID=learning-kit
LANGFUSE_INIT_PROJECT_ID=grading-assistant
LANGFUSE_INIT_PROJECT_PUBLIC_KEY=pk-lf-...
LANGFUSE_INIT_PROJECT_SECRET_KEY=sk-lf-...
LANGFUSE_INIT_USER_EMAIL=admin@local.test
LANGFUSE_INIT_USER_PASSWORD=<任意>
```

### クライアント側（このリポジトリ）`.env`

`LANGFUSE_INIT_PROJECT_*` と同じキー値を入れる。

```
LANGFUSE_PUBLIC_KEY=pk-lf-...   # INIT_PROJECT_PUBLIC_KEY と同一
LANGFUSE_SECRET_KEY=sk-lf-...   # INIT_PROJECT_SECRET_KEY と同一
LANGFUSE_BASE_URL=http://localhost:48721
```

## 起動

```bash
cd ~/Documents/GitHub/langfuse
docker compose up -d          # 初回起動時に headless init が走る
# langfuse-web が Ready になるまで 2-3 分
open http://localhost:48721   # admin@local.test でログイン
```

停止 / 完全初期化:

```bash
docker compose stop           # 停止（データは残る）
docker compose down -v        # ボリューム削除（org/project/key も消える → 再 init）
```

`down -v` すると headless init が再度シードするため、キーは `.env` の固定値のまま再現できる。

## 実験を送る

```bash
cd <このリポジトリ>
npm install                   # @langfuse/* など devDependencies を導入
npm run lab:langfuse          # regression set をキーワード baseline で採点し Trace/Score を送信
```

現段階の task は LLM を呼ばないため、OpenAI 等の API キーは不要。

## 注意

- ポートや必須 secret の集合は langfuse リリースで変わりうる。公開前に上記公式ページを再確認する（`[TODO-VERIFY]`）。
- ローカル eval 向けの最小 RAM は公式に明記がない（VM 推奨 16 GiB が安全側）。
