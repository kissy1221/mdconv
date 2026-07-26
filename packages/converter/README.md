# @mdconv/converter

Markdown 記法と Backlog 記法を双方向に変換するエンジン。DOM 非依存の純粋 TypeScript。

> パッケージ名 `@mdconv` は仮称です（SPEC.md Q-3 未解消）。

## 使い方

```ts
import { convert } from '@mdconv/converter'

const { output, warnings } = convert('# 見出し', 'markdown', 'backlog')
```

## API

SPEC.md 2.4 を単一の真実とする。

```ts
type Format = 'markdown' | 'backlog'

interface ConvertWarning {
  line: number // 元テキストでの行番号 (1-origin)
  reason: string // 人間可読の理由
  source: string // 該当元テキスト
}

interface ConvertResult {
  output: string
  warnings: ConvertWarning[]
}

function convert(source: string, from: Format, to: Format): ConvertResult
```

変換不能な要素は黙って落とさず、原文を `output` に残したうえで `warnings` に記録する（警告付きパススルー）。

## 状態

第1段として、表を除くブロック要素（見出し・箇条書き・番号付きリスト・チェックリスト・引用・コードブロック・水平線・`#contents`）を双方向に変換する。

未実装のもの:

- インライン要素（太字・斜体・打ち消し・リンク・`&color` など）と表は第2段に送っている。段落内のテキストは Markdown 記法のまま保持する
- [docs/syntax-mapping.md](../../docs/syntax-mapping.md) で 🔬（実機未検証）が付いた項目は挙動を推測せず、警告付きパススルーに倒す

## ライセンス

MIT
