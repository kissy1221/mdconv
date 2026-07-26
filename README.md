# mdconv（仮称）

Markdown 記法と Backlog 記法を双方向に変換する、ブラウザ完結型の Web アプリケーション。
入力テキストはサーバに送信しない。

> プロダクト名・ドメインは未確定です（SPEC.md Q-3）。`mdconv` はパッケージ名の仮称です。

## ドキュメント

- [docs/SPEC.md](docs/SPEC.md) — 仕様の単一真実
- [packages/converter/src/mapping.ts](packages/converter/src/mapping.ts) — 記法対応表データ（変換の正誤判定基準）
- [docs/syntax-mapping.md](docs/syntax-mapping.md) — 上記データへの案内

## 構成

| パッケージ | 内容 |
|---|---|
| `packages/converter` | 変換エンジン。DOM 非依存の純粋 TypeScript |
| `packages/web` | Vite + React SPA |

## 開発

前提: [mise](https://mise.jdx.dev/) と corepack（Node は `.mise.toml` で固定）

```sh
mise install          # Node 24.18.0
corepack enable       # pnpm を packageManager 指定のバージョンで有効化
pnpm install

pnpm dev              # http://localhost:5173
pnpm lint             # Biome
pnpm typecheck        # 全パッケージ
pnpm test             # Vitest + fast-check
pnpm build            # converter → web の順にビルド
```

## デプロイ

Cloudflare Workers static assets。`wrangler.toml` をインフラ定義の単一真実とする。
main へのマージで本番デプロイが自動実行される（手動デプロイ禁止）。

## ライセンス

MIT。本サービスは株式会社ヌーラボとは無関係の非公式ツールです。
