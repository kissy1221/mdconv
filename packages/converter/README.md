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

Phase 2（足場）時点ではダミー実装。記法対応は [docs/syntax-mapping.md](../../docs/syntax-mapping.md) に従い Phase 3 で実装する。

## ライセンス

MIT
