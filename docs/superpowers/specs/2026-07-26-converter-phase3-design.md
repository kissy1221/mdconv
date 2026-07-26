# converter Phase 3 第1段 設計（ブロック要素の双方向変換）

- Status: Approved
- 作成日: 2026-07-26
- 位置づけ: `docs/SPEC.md` の下位文書。本書と SPEC.md が矛盾する場合は SPEC.md が優先する
- 変換の正誤判定基準: `docs/syntax-mapping.md`

---

## 1. 背景と前提

SPEC.md 11.5 は「フィクスチャ先行（Phase 0 の実機ペアを先に配置する）」を実装の規律としているが、Phase 0（V-1〜V-7 の実機検証）は未実施であり、実機由来のゴールデンフィクスチャは1件も存在しない。

この状態で Phase 3 に着手するため、本設計では次の2点を前提とする。

1. 実装対象は `syntax-mapping.md` で挙動が確定している要素（✅ / ⚠️）に限る。🔬 が付いた未検証項目は実装せず、警告付きパススルーに倒す
2. 暫定フィクスチャ（公式ヘルプの例文由来）と実機フィクスチャをディレクトリで分離し、出典を混同しない

`syntax-mapping.md` の「見出し4〜6」の行には 🔬 と併記で「追記：見出し６まで対応できていることを確認」とある。本設計はこの追記を実機確認済みの記述として扱い、見出しレベル1〜6を変換対象とする。同表の 🔬 マークは実態と合わないため、v1.0 更新時に除去する。

## 2. スコープ

第1段は **ブロック要素（表を除く）の双方向変換**とする。

ラウンドトリップ性質テスト（SPEC 5章1）は mdast → Backlog → mdast の往復を検証するため、両方向が揃わないと成立しない。したがって片方向ずつではなく、対象要素を絞ったうえで両方向を同時に完成させる。

第2段以降に送るもの:

- 表（`h` 行、`~` ヘッダーセル、GFM 列アライメントの警告仕様が複雑なため分離）
- インライン要素（太字・斜体・打ち消し・リンク・`&color` 等）
- 第1段では段落内のテキストはインライン解析を行わず、プレーンテキストとして保持する

## 3. モジュール境界

```
packages/converter/src/
├── index.ts                    # 公開API（convert + 型の再エクスポート）
├── convert.ts                  # ディスパッチのみ。from/to でパイプラインを選ぶ
├── types.ts                    # Format / ConvertWarning / ConvertResult（SPEC 2.4・変更禁止）
├── context.ts                  # ConvertContext
├── warnings.ts                 # reason 文字列の列挙定義
├── markdown/
│   ├── parse.ts                # remark-parse + remark-gfm → mdast
│   └── stringify.ts            # mdast → remark-stringify + remark-gfm
└── backlog/
    ├── serialize/
    │   ├── index.ts            # toBacklog(root, ctx): string
    │   └── handlers/           # mdast ノード種別ごとに1ファイル
    └── parse/
        ├── index.ts            # fromBacklog(source, ctx): Root
        ├── block.ts            # 行スキャナ（行頭パターン判定）
        └── inline.ts           # インライントークナイザ（第1段はテキスト素通し）
```

責務:

- `markdown/` は remark への薄いアダプタとし、自作の変換ロジックを置かない（SPEC 2.2）
- `backlog/serialize/handlers/` の各ハンドラはシグネチャを `(node, ctx) => string` に統一する。要素追加のコストを「ハンドラ1個 + 対応表1行 + フィクスチャ1組」に閉じるための制約である
- `backlog/parse/` は SPEC 2.3 が定める「ブロック判定 + インライン解析の2層」をそのままファイル分割に写す

公開 API は SPEC 2.4 の `convert(source, from, to): ConvertResult` のみとする。`toBacklog` / `fromBacklog` は非公開とし、テストからは相対パスで直接 import する。

## 4. データフローと ConvertContext

```
markdown → backlog:  source ─remark-parse─▶ mdast ─toBacklog(ctx)─▶ text
backlog → markdown:  source ─fromBacklog(ctx)─▶ mdast ─remark-stringify─▶ text
```

`ConvertContext` は `convert()` の呼び出しごとに新規生成し、外部に公開しない。保持するのは次の3つに限る。

| 項目 | 用途 |
|---|---|
| 元テキストの行配列（読み取り専用） | 警告パススルー時の原文取得、`ConvertWarning.source` の生成 |
| 警告配列 | `ConvertResult.warnings` の蓄積 |
| 行カーソル | 警告に付与する行番号（1-origin） |

行番号の取得元は方向によって異なる。

- md → blg: `node.position.start.line` を使う。**position が欠落しているノード（fast-check が生成する合成 mdast など）では、直近に判明している行番号を引き継ぐ。初期値は 1 とする**
- blg → md: 行スキャナのカーソルをそのまま使う

## 5. 変換規則（第1段の対象要素）

| 要素 | md → blg | blg → md | 警告 |
|---|---|---|---|
| 見出し1〜6 | `#`×n → `*`×n | `*`×n → `#`×n | なし |
| Setext見出し | mdast 上 heading に吸収され `*` 形式で出力 | 該当なし | なし |
| 箇条書き | インデント深さ n → `-`×n | `-`×n → 深さ n | なし |
| 番号付きリスト | 深さ n → `+`×n | `+`×n → `1.` | `start` 属性が 1 以外のとき |
| チェックリスト | `- [x]` → `-`×n + ` [x]` | 逆変換 | なし |
| 引用（1段） | `>` → `>` | `>` → `>` | なし |
| 引用（2段以上） | 原文パススルー | 原文パススルー | あり |
| 引用ブロック | 生成しない（`>` を出力） | `{quote}` → `>` | なし |
| コードブロック | ` ```lang ` → `{code:lang}` | `{code:lang}` → ` ```lang ` | 言語が java / cs 以外のとき |
| インデントコード | 4スペース → `{code}` | 該当なし | なし |
| 水平線 | 原文パススルー | 変換しない（下記参照） | あり（md → blg のみ） |
| 目次 | 該当なし | `#contents` を原文パススルー | あり |

### 5.1 推測を避けた判断

ネスト引用（`>>`）と水平線は、`syntax-mapping.md` で 🔬 / ⚠️🔬 が付いた未検証項目である。CLAUDE.md の規定に従い、いずれも警告付きパススルーとする。

### 5.2 `---` の解釈衝突

Backlog 記法の `---` は「3階層目の箇条書き」であり、水平線ではない。

- blg → md のパーサは `---` を水平線として解釈してはならない。箇条書きの深さ3として扱う
- md → blg では、水平線 `---` を原文のまま出力すると Backlog 側で箇条書きとして解釈される。パススルーであっても意味は保存されない。この非対称を警告の `reason` に明記する

### 5.3 ネスト深度

リストのネスト深度に上限を設けない。V-2（深度上限）が未検証のため、深いネストも機械的に `-`×n を出力し、Backlog 側の限界には踏み込まない。

### 5.4 警告 reason の定義

`reason` 文字列は `warnings.ts` に定数として列挙し、実装側で即席の文字列を書かない。CLI の dry-run レポート（SPEC 2.4）で警告種別を機械的に集計できるようにするためである。

第1段で定義するもの:

- 番号付きリストの開始番号（`start` 属性）が失われた
- コードブロックの言語情報が失われた（Backlog が明記する言語は java / cs のみ）
- 2段以上のネスト引用は Backlog 側の挙動が未確定のため原文のまま出力した
- 水平線は Backlog に対応記法がなく、`---` は箇条書きとして解釈されるため原文のまま出力した
- `#contents`（目次）は Markdown に対応記法がないため原文のまま出力した
- 閉じタグのないブロック（`{code}` に対する `{/code}` 等）を文書末まで当該ブロックとして扱った（6章）
- 第1段の変換対象外の要素（表、生 HTML など）を原文のまま出力した

## 6. エラー処理

`convert()` は例外を投げない。解釈不能な行はプレーンテキストとして通す（SPEC 2.3 の理由2）。

未閉じブロック（`{code}` に対応する `{/code}` が無い等）は、**文書末までを当該ブロックとして扱い、警告を1件出す**。remark の未閉じフェンスと同じ挙動であり、参照実装が存在する（SPEC 2.3 の理由3）。原文パススルーに倒しても `{code}` という文字列が Markdown 側に残るだけで意図は失われるため、この扱いを採る。

空入力は空出力・警告なしとする。同一行に複数の警告が出ることは許容する。

## 7. テスト戦略

| 層 | 内容 | 置き場所 |
|---|---|---|
| 性質（ラウンドトリップ） | 第1段の対象要素のみを生成する mdast arbitrary を自作し、`toBacklog` → `fromBacklog` → mdast 一致を検証 | `test/roundtrip.property.test.ts` |
| 性質（頑健性） | 任意文字列で throw しない / 非空入力で output が非空 | `test/robustness.property.test.ts` |
| ゴールデン（暫定） | 公式ヘルプ由来の例文ペア。ファイル先頭に出典を明記 | `test/fixtures/provisional/` |
| ゴールデン（実機） | Phase 0 の実機ペア専用。第1段では空 + README のみ | `test/fixtures/golden/` |
| 単体 | ハンドラ単位・ブロックスキャナ単位 | `test/` 配下に対応配置 |

ラウンドトリップ比較は `position` を除去した構造比較で行う。テキスト起点ではなく mdast 起点とすることで、`-` と `*` のような表現揺れを吸収する（SPEC 5章1）。

フィクスチャのローダは `provisional/` と `golden/` を同じ仕組みで読み、`golden/` が空でもテストが green になる形とする。実機検証後は `provisional/` から `golden/` へファイルを移動するだけで昇格が完了する。

## 8. 完了条件

1. `pnpm lint` / `pnpm typecheck` / `pnpm test` の3コマンドが通る（SPEC 11.5.3）
2. 5章の変換規則表の全行に対応する暫定フィクスチャが存在し、通過する
3. ラウンドトリップ性質テストが第1段の対象要素で green
4. 頑健性の性質テストが green
5. 5.4 で列挙した警告が、それぞれ対応する入力で発火することをテストで確認できる

## 9. 本設計が触れないもの

- 表、インライン要素（第2段以降）
- UI（Phase 4）
- CLI、npm 公開（v2 以降）
- 🔬 が付いた未検証項目の確定（Phase 0 の実機検証が前提）
