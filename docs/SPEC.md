# Markdown ⇔ Backlog記法 双方向変換アプリ 仕様書

- Status: Draft v1.5（8章改訂: トップページにも静的な説明テキストを置く）
- 最終更新: 2026-07-28
- 開発手法: SDD（本書を単一の真実とし、実装・テスト・ドキュメントは本書から導出する）

---

## 1. プロダクト定義

### 1.1 概要

Markdown記法とBacklog記法を双方向に変換する、ブラウザ完結型のWebアプリケーション。入力テキストは一切サーバに送信されない。

### 1.2 解決する課題

- Backlogのプロジェクト設定は記法を1つしか選べず、後から変更すると既存文書の表示が崩れる（記法ロックイン）
- 既存の変換ツールは片方向・個人スクリプト品質が中心で、双方向の決定版が存在しない

### 1.3 ターゲットユースケース

| ユース | 内容 | 特性 | 対応形態 |
|---|---|---|---|
| 日常運用 | Backlog記法縛りのプロジェクトへ、Markdownで書いたメモを都度変換して貼る | リピート利用・双方向 | Webエディタ（v1） |
| 移行 | プロジェクト全体を Backlog記法 → Markdown へ一括変換 | 1回きり・片方向・大量 | CLI（v2以降） |

### 1.4 価値の核

1. **正確性**: AST経由の変換。正規表現置換ツールとの品質差
2. **誠実性**: 変換不能要素を隠さず警告として提示
3. **プライバシー**: テキスト非送信をCSPで構造的に証明

### 1.5 マネタイズ

しない。広告は禁止（プライバシー訴求と矛盾）。寄付リンク（GitHub Sponsors等）のみ可。

---

## 2. アーキテクチャ

### 2.1 リポジトリ構成

pnpm workspace によるモノレポ。

```
.
├── .mise.toml                  # Node バージョン固定
├── package.json                # packageManager: pnpm@x.y.z (corepack)
├── pnpm-workspace.yaml
├── wrangler.toml               # インフラ定義（実質IaC）
├── packages/
│   ├── converter/              # 変換エンジン。DOM非依存の純粋TS
│   ├── web/                    # Vite + React SPA
│   └── cli/                    # v2以降。移行ユース向け一括変換
└── docs/
    └── syntax-mapping.md       # 記法対応表（converter の mapping データからの生成物）
```

原則: `converter` は npm 公開可能な体裁（README / 型定義 / exports / semver / MIT or Apache-2.0）で最初から作る。`web` は `converter` に依存する薄い層に留める。

### 2.1.1 記法対応表の管理（2026-07-26 改訂）

対応表は**データであり文書ではない**。読者が3種類（実装者・エンドユーザー・検索エンジン）いるため、1つの Markdown で兼ねると開発向け記述がユーザーに漏れる。

**単一の真実は `packages/converter/src/mapping.ts` の型付きデータとする。** 各面はその別のビューである。

| 面 | 生成元 | 出さないもの |
|---|---|---|
| 公開ページ（`/docs/*`） | mapping データ | 実装者向け注記・出典メモ・内部型名 |
| アプリ内の記法パネル | mapping データ | 同上 |
| `docs/syntax-mapping.md` | データへの案内のみ（対応表の実体を持たない） | — |

データ化の利点は、対応表と実装の整合を機械判定できることにある。「変換不能と宣言した記法に対応する警告が実在するか」「実機未検証の項目が残っていないか」がテストで落ちる。

### 2.2 変換方式: ハブ&スポーク

mdast（Markdown AST）を中間表現のハブとする。

```
Markdown ──remark-parse──▶ mdast ──自作serializer──▶ Backlog記法
Backlog記法 ──自作parser──▶ mdast ──remark-stringify──▶ Markdown
```

- Markdown側の解析/出力は remark/unified に委譲する（自作しない）
- 自作範囲は「mdast→Backlog シリアライザ」「Backlog→mdast パーサ」の2モジュールのみ
- 将来の他記法対応はスポーク追加で実現する（v1スコープ外）

### 2.3 Backlogパーサの実装方針

**手書き再帰下降**。パーサジェネレータ（chevrotain / peggy 等）は不採用。

- 理由1: Backlog記法は行指向の浅い文法。ブロック判定（行頭パターン）+ インライン解析の2層で足りる
- 理由2: 実世界入力は文法的に不正なものを含む。解釈不能な行をプレーンテキストとして通すエラー回復が本質要件であり、パーサジェネレータはこれが不得意
- 理由3: remark 自体が手書きパーサであり参照実装になる

### 2.4 converter パブリックAPI

```ts
type Format = 'markdown' | 'backlog'

interface ConvertWarning {
  line: number        // 元テキストでの行番号 (1-origin)
  reason: string      // 人間可読の理由
  source: string      // 該当元テキスト
}

interface ConvertResult {
  output: string
  warnings: ConvertWarning[]
}

function convert(source: string, from: Format, to: Format): ConvertResult
```

- 変換不能要素の扱いは **警告付きパススルー**: 元テキストをそのまま output に残し、warnings に記録する。黙って落とす・壊すことを禁止する
- warnings は移行ユース（CLI）の dry-run レポートに流用する前提で設計する

主エントリ（`.`）はこの4つに凍結する。記法対応表のデータは**サブパス `@mdconv/converter/mapping` として別に公開する**（2026-07-26 追記）。主APIを変えずにデータを供給するための分離であり、変換処理は対応表データに依存しない。

### 2.5 UI状態設計

真実の状態は2変数のみ。状態管理ライブラリは導入禁止。

```ts
const [driver, setDriver] = useState<Format>('markdown')  // どちらのペインが真実か
const [source, setSource] = useState('')                   // driver側の原文
const result = useMemo(() => convert(source, driver, other(driver)), [source, driver])
```

- driver 側エディタのみ編集可能（controlled）。反対ペインは読み取り専用の派生表示
- 反対ペインへのフォーカス移動時に driver を切り替え、現 output を source にコミットする
- 目的: 非可逆変換によるユーザー原文の破壊を「ペイン切替時の1回」に限定する。キーストロークごとの往復変換は禁止

### 2.6 UI構造の認識

CodeMirror 6 は自前で DOM / EditorState を持つ非Reactコンポーネントである。React が管理するのはツールバー・警告リスト・設定のみ。「2つの命令的エディタを薄いReact層が調停する」構造として実装する。

---

## 3. 技術スタック

| 領域 | 採用 | 備考 |
|---|---|---|
| 言語 | TypeScript (strict) | 全パッケージ共通 |
| ランタイム管理 | mise + corepack | `.mise.toml` で Node 固定、`packageManager` で pnpm 固定 |
| パッケージ管理 | pnpm workspace | モノレポ。Nx等の上位ツールは不要 |
| ビルド | Vite | |
| UI | React 19 | メタフレームワーク（Next.js等）不採用。create-vite react-ts テンプレートの既定に従う（2026-07-26 改訂: 18固定はRenovate自動追従方針と矛盾し、2.5/2.6の状態設計は19でも無変更のため） |
| エディタ | CodeMirror 6 (`@uiw/react-codemirror`) | Backlog記法ハイライトはカスタム言語モード自作 |
| 変換基盤 | unified / remark / mdast-util-* | |
| スタイリング | Tailwind CSS v4 (`@tailwindcss/vite`) | エディタ内部はCodeMirrorテーマAPIで制御 |
| テスト | Vitest + fast-check | E2EはPlaywrightでスモーク2本のみ |
| Lint/Format | Biome | |
| VCS | GitHub | main直push禁止、PR + CI green 必須 |
| CI/CD | GitHub Actions + wrangler | |
| ホスティング | Cloudflare Workers static assets | Pages ではなく Workers（新規推奨に従う） |
| ドメイン | Cloudflare Registrar | 原価販売。`.jp` は非対応な点に注意 |
| 依存更新 | Renovate | converterのテスト充実を前提に自動追従 |
| Docker | **不採用** | 依存はNodeのみであり、mise/corepack/lockfileの3段固定で再現性は充足。HMR劣化等のコストのみ発生するため |

### 3.1 不採用リスト（再検討禁止事項）

- バックエンドAPIサーバ / ECS / ALB / VPC / DB — コンピュート・永続化の要件が存在しない
- Next.js / ルーター — ルートが実質1つ
- Redux等の状態管理 — 状態が2変数
- Web Worker — 実測で性能問題が出た場合のみ再検討
- Sentry / GA4 等のスクリプト注入型計測 — プライバシー訴求と矛盾。計測はCloudflare Web Analytics（ダッシュボード側）まで

---

## 4. 機能仕様

### 4.1 v1 必須（リリースライン）

| ID | 機能 | 要件 |
|---|---|---|
| F-1 | 2ペインエディタ | driver/source設計に従う。リアルタイム変換（useMemo派生） |
| F-2 | 警告リスト | ConvertResult.warnings を一覧表示。クリックで該当行にジャンプ |
| F-3 | コピーボタン | 変換結果のワンクリックコピー。成功フィードバック必須。利用フローの終点として最優先で磨く |
| F-4 | driver方向の明示 | どちらが編集元かを視覚的に常時明示。フォーカス切替コミットの誤解防止 |

### 4.2 v1.x 優先度高

- Backlog記法シンタックスハイライト（CodeMirrorカスタム言語モード）
- プレビューペイン（レンダリング表示。Backlog側レンダリングは近似で可）
- サンプル挿入ボタン（全記法網羅の1クリック投入）
- 記法対応表ページ（mapping データから生成。実装者向け記述は出さない。小画面では1記法1カードへ組み替える）
- アプリ内の記法パネル（変換画面を離れずに対応表を引ける）

### 4.3 v1.x 優先度中

- lz-string による URLフラグメント共有（サーバ非送信を維持。URL長超過時の挙動を定義すること）
- ファイルD&D + 変換結果ダウンロード
- localStorage による設定永続化（driver方向、インデント幅）と直近1件の復元
- diffモード（往復変換 md→backlog→md と原文の差分表示。精度の自己開示）

### 4.4 v2 以降

- CLI（Backlog API連携含む一括変換、dry-runレポート）
- converter の npm 公開

### 4.5 やらない

- アカウント / サーバ側履歴保存
- Web版での Backlog API 連携（APIキーをブラウザに入れさせない）
- 他記法対応（Redmine / Textile 等）
- AI/LLM を用いた変換

---

## 5. テスト戦略

品質リスクの本体は環境差分ではなく**変換ロジックの退行**。ゲートはCIに置く。

1. **ラウンドトリップ性質テスト（fast-check）**: ランダムな mdast を生成 → Backlogへシリアライズ → パース → mdast の一致を検証。テキスト起点ではなく mdast 起点とする（表現揺れの吸収のため）
2. **ゴールデンテスト**: 実際のBacklog Wiki / 課題からコピーした現物フィクスチャ。文法仕様書に書かれない実挙動はここでのみ捕捉できる
3. **E2Eスモーク（Playwright、2本のみ）**: コピーボタン動作 / driver切替コミット動作
4. CI必須チェック: lint / typecheck / vitest（fast-check含む）/ E2Eスモーク

---

## 6. インフラ・環境・CI/CD

### 6.1 環境構成

常設ステージングは**設けない**。静的成果物はローカルビルドと本番でバイト同一であり、環境差分バグが構造的に発生しないため。

| 環境 | 実体 | 用途 |
|---|---|---|
| ローカル | `vite dev` | 日常開発の99% |
| CI | GitHub Actions | 品質ゲート（5章） |
| プレビュー | `wrangler versions upload` によるPRごとの一時URL | 実CDN挙動確認・レビュー共有。マージで破棄 |
| 本番 | `wrangler deploy` | mainマージに完全自動連動。手動デプロイ禁止 |

### 6.2 wrangler.toml 要件

- `assets.not_found_handling = "single-page-application"`（SPAフォールバック）
- 本ファイルを配信構成（バインディング・ルーティング・assets設定）の単一真実とする
- セキュリティヘッダ（7章のCSP）は Workers static assets の仕様上 wrangler.toml では表現できないため、`assets.directory` 配下に配信される `_headers`（実体: `packages/web/public/_headers`）で定義する。wrangler.toml には参照先をコメントで明記する（2026-07-26 追記）

---

## 7. セキュリティ・プライバシー

| ID | 要件 |
|---|---|
| S-1 | 入力テキストを外部に送信するコードを一切含めない |
| S-2 | CSP で外部接続を構造的に遮断する（`default-src 'self'` 基調、`connect-src` を最小化）。「送信しません」を検証可能な主張にする |
| S-3 | プレビュー機能には `rehype-sanitize` を必須で挟む。共有URL機能導入時のXSS経路（細工URL経由の生HTML/`javascript:`）を遮断する。**共有URL実装より先に導入すること** |
| S-4 | スクリプト注入型のトラッキング・広告を導入しない |
| S-5 | HSTS を返す（2026-07-28 追記）。`.app` はプリロード済み TLD でブラウザは常に HTTPS を使うが、ヘッダを自分で返すことで配信側の設定に依存しない |

---

## 8. SEO

- **コンテンツページ（`/docs/*`: 対応表・移行ガイド）はビルド時に静的HTML化する**
- **ツール本体（`/`）にも静的な説明テキストを含める**（2026-07-28 改訂）。当初は「SPAのままでよい」としていたが、`/` は「backlog記法 markdown 変換」の主要な着地点であり、本文が0文字の HTML では新規ドメインの発見が遅れる。アプリ画面の下に、何をするツールか・使い方・記法の対応例・対応表への導線を静的HTMLとして置く。アプリ自体の SPA 構成は変えない
- 構造化データ（JSON-LD / SoftwareApplication）をトップページに置く
- 主戦場は「backlog記法 markdown 変換」「backlog記法 移行」および記法別ロングテール。対応表ページの各記法にアンカーを設ける
- 戦術: 記事メディア（Qiita等）と検索順位で競わず、「記事から被リンクされるツール」ポジションを取る

---

## 9. 命名・法務

- 「Backlog」は株式会社ヌーラボの登録商標。**プロダクト名・ドメイン名の主要部分に `backlog` を使用しない**。機能説明としての言及（「Backlog記法に対応」）は可
- サイトに非公式ツールである旨を明記する: 「本サービスは株式会社ヌーラボとは無関係の非公式ツールです」
- プロダクト名は **mdconv** とする（2026-07-27 決定）。`backlog` を名前に含めないため商標制約に抵触しない
- 表示上のタイトルは説明形式の「Markdown ⇔ Backlog記法 変換 - mdconv」とする。`Backlog記法` は名前ではなく機能説明として用いる
- ドメインは **mdconv.app**（2026-07-27 取得、Cloudflare Registrar）。`mdconv.com` は第三者が登録済み（実体のあるサービスではない）。`.app` は HSTS プリロード済みで平文接続を許さず、CSP による非送信の証明（1.4）と方向が一致する
- converter の LICENSE は MIT または Apache-2.0

---

## 10. 未確認事項（実装前に解消）

| ID | 事項 | 影響範囲 | 状態 |
|---|---|---|---|
| Q-1 | Backlog記法の正式な全仕様（公式ドキュメントから対応表を起こす。記憶で書かない） | converter全体・docs | **大枠解消**: `docs/syntax-mapping.md` v0.1 作成済（公式ヘルプベース）。残タスクは同書 V-1〜V-7 の実機検証のみ |
| Q-2 | Backlog API のブラウザからのCORS可否 | CLI設計（v2） | **解消**: CLIはNodeプロセスからAPIを叩くためCORSの概念が適用されない。Web版API連携は4.5で「やらない」確定済みのため本件はクローズ |
| Q-3 | プロダクト名・ドメイン名 | 9章の制約下で決定 | **解消**: 名称は mdconv、ドメインは mdconv.app（2026-07-27 取得済み）。9章に記録 |

---

## 11. 開発手順

### 11.1 フェーズ構成

| Phase | 内容 | 主体 | 完了条件 |
|---|---|---|---|
| 0 | 準備（人間限定タスク） | 人間 | Q-3解消、V-1〜V-7実機検証完了 |
| 1 | 最小 CLAUDE.md 作成 | 人間 | 11.3 の初期版がコミットされている |
| 2 | 足場（scaffolding） | 人間主導 + AI解説役 | 「ダミーのconvert関数が PR → CI → 本番URL まで自動で流れる」 |
| 3 | converter 実装 | AI駆動（フィクスチャ先行） | ゴールデン + fast-check 全通過 |
| 4 | UI 実装 | AI駆動 | v1必須4機能（4.1章）動作 + E2Eスモーク2本 |
| 5 | 公開 | 人間 | 本番公開、対応表ページ公開 |

### 11.2 Phase 0: 準備（AIに委任禁止）

1. 命名・ドメイン取得（Q-3。9章の商標制約に従う）
2. Backlog無料スペースを取得し、`docs/syntax-mapping.md` の V-1〜V-7 を実機検証。結果を同書に反映し v1.0 へ更新
3. 実機検証時の入力/出力ペアをそのままゴールデンテストのフィクスチャとして保存する

実機挙動の確認は原理的にAIに不可能なタスクであり、AIへの照会は推測混入により対応表を汚染するため禁止する。

### 11.3 Phase 1: 最小 CLAUDE.md

CLAUDE.md は規約集ではなく **SPEC.md へのポインタ + 停止条件** のみで開始し、実装過程で育てる（同種の誤りが2回発生した時点で1行追記する運用）。初期版の内容:

- 仕様の単一真実は docs/SPEC.md。矛盾する実装判断が必要になったら実装せず、SPEC.md の改訂案を提示して停止すること
- 記法変換の正誤判定は docs/syntax-mapping.md に従う。表にない挙動は推測せず、警告パススルー（SPEC 2.4）に倒すこと
- SPEC.md 3.1「不採用リスト」の技術・手法を提案しないこと
- パッケージ構成・API型・状態設計は SPEC.md 2章から変更しないこと

Skills は初期整備しない。定型フロー（例: 記法要素追加の一連手順）が確立した後半に、必要が生じた場合のみ作成する。

### 11.4 Phase 2: 足場（実行順）

| # | 作業 | ゴール判定 |
|---|---|---|
| 1 | mise（`.mise.toml`）+ corepack（`packageManager`）+ git init | Mac / WSL2 両環境で `node -v` が一致 |
| 2 | pnpm workspace 骨格（converter: 空の`convert()`+型のみ / web: Viteテンプレート） | web から `import { convert } from 'converter'` が通り `vite dev` でダミー出力表示 |
| 3 | tsconfig（ルート `tsconfig.base.json` strict、converterは `declaration: true`） | `pnpm typecheck` 全パッケージ通過 |
| 4 | Biome + Vitest + fast-check 導入、ダミーテスト1本 | ルートから `pnpm lint` / `pnpm test` / `pnpm typecheck` が全走 |
| 5 | Tailwind v4 疎通 + CodeMirror 6 で空の2ペイン表示（機能実装はしない） | 片ペインの入力が onChange で取得できる |
| 6 | CI（mise-action + install + lint/typecheck/test/build）+ branch protection | **わざと入れた lint エラーで PR が赤くなる** |
| 7 | wrangler.toml（SPAフォールバック + CSPヘッダ）+ 手動 deploy → Actions 自動 deploy | mainマージで本番URLが更新される |

規律: 足場段階での設定の作り込み（lintルール調整・tsconfig研究・CI高速化）を禁止する。初期値はデフォルト + strict とし、必要が生じた時点で改める。CI/デプロイ（#6, #7）を機能実装後に後回しすることを禁止する。

### 11.5 Phase 3-4: AI駆動実装の規律

1. **フィクスチャ先行**: ゴールデンテスト（Phase 0 の実機ペア）を先に配置し、AIへの指示は「このフィクスチャを通す実装」の形式とする
2. fast-check の性質テスト（mdast起点ラウンドトリップ、5章）も実装より先に書かせる
3. AI出力の検収は `pnpm lint` / `pnpm typecheck` / `pnpm test` の3コマンドで機械判定する。テスト不在のままパーサ実装をAIに委任することを禁止する
4. 実装順: `ConvertResult` 型凍結 → mdast→Backlog シリアライザ → Backlog→mdast パーサ → UI（v1必須4機能のみ）

---

## 12. 改訂ルール（SDD運用)

- 実装中に本書と矛盾する判断が必要になった場合、コードではなく**先に本書を改訂**し、根拠を追記する
- 「3.1 不採用リスト」の再検討には、本書に新しい根拠を書けることを条件とする
- 機能追加は 4章のスコープ表を更新してから着手する
