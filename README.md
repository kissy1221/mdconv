# mdconv / Markdown ⇔ Backlog 記法変換サービス

[![CI](https://github.com/kissy1221/markdown-backlog-converter/actions/workflows/ci.yml/badge.svg)](https://github.com/kissy1221/markdown-backlog-converter/actions/workflows/ci.yml)
[![Deploy](https://github.com/kissy1221/markdown-backlog-converter/actions/workflows/deploy.yml/badge.svg)](https://github.com/kissy1221/markdown-backlog-converter/actions/workflows/deploy.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-v6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-v19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-v8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-v4-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?logo=cloudflareworkers&logoColor=white)](https://workers.cloudflare.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

![mdconv の変換画面。左ペインの Markdown が右ペインで Backlog 記法にリアルタイム変換され、下部に変換警告パネルが表示されている](docs/images/use_image.png)

## サービス概要

mdconv は、Markdown 記法と Backlog 記法を双方向にリアルタイム変換できる Web アプリです。
変換処理はすべてブラウザ内で完結し、入力テキストは一切サーバに送信されません。

Backlog はプロジェクトごとに記法を1つしか選べないため、途中で記法を切り替えると既存の Wiki や課題の表示が崩れてしまい、多くのプロジェクトが最初に選んだ記法に固定され続けます。
既存の変換ツールは正規表現ベースの片方向変換が中心で、往復変換（Markdown → Backlog → Markdown）すると原文が壊れてしまうため、AST を介した「往復しても壊れない」変換を実現するために開発しました。

▼ サービス URL

[https://mdconv.app](https://mdconv.app)

## メイン機能の使い方

わずか 3 ステップでMarkdownとBacklog記法間を変換できます。

1. **テキストを入力**：変換したい記法のペインに、テキストを貼り付けるかファイルをドラッグ&ドロップします
2. **結果と警告を確認**：反対側のペインに変換結果がリアルタイムに表示されます。変換しきれなかった箇所は警告一覧に表示され、クリックすると原文の該当行にジャンプします
3. **コピーまたは共有**：変換結果をコピー・ダウンロードするか、共有 URL を発行します（本文は URL フラグメントに圧縮されるため、サーバには送信されません）

## 使用技術一覧

| カテゴリ                 | 技術                                | 備考                                                                                                           |
| ------------------------ | ----------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 言語                     | TypeScript 6（strict）              | 全パッケージ共通                                                                                               |
| フロントエンド           | React 19                            |                                                                                                                |
| エディタ                 | CodeMirror 6                        | Backlog 記法のシンタックスハイライトはカスタム言語モードを自作                                                 |
| スタイリング             | Tailwind CSS v4                     |                                                                                                                |
| 変換エンジン             | unified / remark / mdast            | mdast を中間表現とし、Backlog 記法のパーサとシリアライザを自作                                                 |
| テスト                   | Vitest 4 / fast-check 4             | 性質テスト（ラウンドトリップ 300 ケース、頑健性 1000 ケース）が品質ゲートの中心                                |
| E2E テスト               | Playwright                          | スモークテスト 2 本                                                                                            |
| コード解析・フォーマット | Biome                               |                                                                                                                |
| ビルド                   | Vite 8                              |                                                                                                                |
| パッケージ管理           | pnpm workspace                      | モノレポ構成                                                                                                   |
| バージョン管理           | mise + corepack                     | Node と pnpm のバージョンを固定                                                                                |
| CI/CD                    | GitHub Actions                      | PR ごとに lint / typecheck / test / build と E2E を実行し、main マージで wrangler による本番デプロイまで自動化 |
| インフラ                 | Cloudflare Workers（static assets） | サーバ・データベース・認証なしの静的配信のみで構成                                                             |
| ライブラリ               | lz-string                           | 共有 URL のフラグメント圧縮                                                                                    |

## 主な機能の対応一覧

### ユーザー向け

#### 機能

- 2 ペインのリアルタイム双方向変換（編集元のペインだけが編集可能、反対側は派生表示）
- 変換できなかった箇所の警告一覧と、原文該当行へのジャンプ
- 両記法のプレビュー表示と Backlog 記法のシンタックスハイライト
- 往復変換（md → backlog → md）と原文との差分表示
- 変換結果のコピー、ダウンロード、ファイルのドラッグ&ドロップ入力
- 共有 URL の発行と、直近 1 件の入力内容の復元
- 記法対応表の公開ページと、変換画面を離れずに参照できるアプリ内パネル

### 非ユーザー向け

#### システム

- mdast を中間表現に固定したハブ&スポーク構成（記法追加時の組み合わせ爆発を回避）
- エラー回復を重視した手書きの再帰下降パーサ（壊れた入力もプレーンテキストとして通す）
- 変換できない要素は黙って落とさず、元テキストのまま出力して警告に記録
- 記法対応表を型付きデータで一元管理し、公開ページ・アプリ内パネル・エディタのハイライトを同じデータから生成
- 対応表ページをビルド時に静的 HTML 化し、SEO に対応

#### テスト

- 単体・性質・ゴールデンテスト合計 195 件 + E2E スモークテスト 2 本
- ラウンドトリップ性質テスト：ランダムな mdast を Backlog 記法へ往復変換し、AST が一致することを検証（300 ケース）
- 頑健性の性質テスト：両記法の記号を混ぜた入力でも出力が空にならないことを検証（1000 ケース）
- 対応表データと実装の整合性を CI で機械判定

#### セキュリティ

- CSP の `connect-src 'none'` で外部への通信経路を遮断（「送信しない」をブラウザが強制する設定として検証可能）
- プレビューは `rehype-sanitize` を通して XSS を防止
- HSTS、`X-Content-Type-Options`、`Referrer-Policy: no-referrer` などのセキュリティヘッダを設定
- アクセス解析・広告などの第三者スクリプトは不使用

## 変換アーキテクチャ図

mdast をハブとし、Markdown 側の解析・出力は remark に委譲、Backlog 側のパーサとシリアライザのみを自作しています。

```mermaid
flowchart LR
    MD[Markdown] -- "remark-parse" --> AST([mdast])
    AST -- "remark-stringify" --> MD
    AST -- "自作 serializer" --> BL[Backlog 記法]
    BL -- "自作 parser" --> AST
```

## インフラ構成図

```mermaid
flowchart LR
    PR[Pull Request] -- "CI green 必須" --> Main[main ブランチ]
    Main -- "GitHub Actions / wrangler" --> CF["Cloudflare Workers<br/>static assets"]
    CF -- "静的配信のみ" --> Browser["ブラウザ<br/>（変換処理はすべてここで実行）"]
```

## リポジトリ構成

| パッケージ             | 内容                                             |
| ---------------------- | ------------------------------------------------ |
| `packages/converter` | 変換エンジン。DOM 非依存の純粋 TypeScript        |
| `packages/web`       | Vite + React の SPA。converter に依存する UI 層 |

## 開発環境のセットアップ

前提として [mise](https://mise.jdx.dev/) と corepack が必要です（Node のバージョンは `.mise.toml` で固定）。

```sh
mise install          # Node 24.18.0
corepack enable       # pnpm を packageManager 指定のバージョンで有効化
pnpm install

pnpm dev              # http://localhost:5173
pnpm lint             # Biome
pnpm typecheck        # 全パッケージ
pnpm test             # Vitest + fast-check
pnpm e2e              # Playwright スモーク
pnpm build            # converter → web の順にビルド
```

## ライセンス

MIT License です。本サービスは株式会社ヌーラボとは無関係の非公式ツールです。
