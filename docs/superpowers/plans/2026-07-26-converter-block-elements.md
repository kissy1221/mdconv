# converter 第1段（ブロック要素の双方向変換）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Markdown と Backlog 記法のブロック要素（表を除く）を双方向に変換できるようにする。

**Architecture:** mdast をハブとし、Markdown 側の解析・出力は remark に委譲する。自作するのは「mdast → Backlog シリアライザ」と「Backlog → mdast パーサ」の2モジュールのみ。シリアライザは mdast ノード種別ごとのハンドラ関数、パーサは行頭パターンごとのマッチャ関数に分割し、どちらも `ConvertContext` に警告と行番号を集約する。

**Tech Stack:** TypeScript 6 (strict) / unified + remark-parse + remark-stringify + remark-gfm / Vitest 4 + fast-check 4 / Biome

## Global Constraints

- 設計の単一真実は `docs/superpowers/specs/2026-07-26-converter-phase3-design.md`。上位仕様は `docs/SPEC.md`
- 変換の正誤判定は `docs/syntax-mapping.md` に従う。表にない挙動は推測せず、警告付きパススルーに倒す
- 公開 API は `convert(source, from, to): ConvertResult` のみ。`Format` / `ConvertWarning` / `ConvertResult` の型定義は変更禁止（SPEC 2.4）
- `convert()` は例外を投げない。解釈不能な入力もプレーンテキストとして通す
- 変換不能要素は黙って落とさない。原文を output に残し、warnings に記録する
- 警告の `reason` 文字列は `src/warnings.ts` の定数のみを使う。実装側で文字列リテラルを書かない
- 対象は `syntax-mapping.md` の確定項目のみ。表とインライン要素は本計画のスコープ外
- 全タスクで `pnpm lint` / `pnpm typecheck` / `pnpm --filter @mdconv/converter test` が通ること
- 作業ディレクトリはリポジトリルート `/Users/yuto/develop/private/markdown-backlog-converter`

## File Structure

| ファイル | 責務 |
|---|---|
| `src/types.ts` | 公開型（変更禁止・既存） |
| `src/context.ts` | `ConvertContext` の生成・警告追加・原文切り出し |
| `src/warnings.ts` | 警告 reason の定数定義 |
| `src/markdown/parse.ts` | remark-parse + gfm への薄いアダプタ |
| `src/markdown/stringify.ts` | remark-stringify + gfm への薄いアダプタ |
| `src/backlog/serialize/index.ts` | ノード種別ディスパッチ + `toBacklog` |
| `src/backlog/serialize/inline.ts` | 第1段のインライン処理（Markdown 記法のまま保持） |
| `src/backlog/serialize/original.ts` | 警告パススルー用の原文取り出し（position 切り出し / Markdown 復元） |
| `src/backlog/serialize/handlers/*.ts` | ノード種別ごとのハンドラ |
| `src/backlog/parse/index.ts` | `fromBacklog` + マッチャ登録 |
| `src/backlog/parse/block.ts` | 行スキャナのループとマッチャ型 |
| `src/backlog/parse/matchers/*.ts` | 行頭パターンごとのマッチャ（設計3章の `block.ts` を、走査ループと行頭判定に分割したもの） |
| `src/backlog/parse/inline.ts` | 第1段のインライン処理（Markdown として再解析） |
| `src/convert.ts` | パイプラインのディスパッチのみ |

---

### Task 1: Markdown アダプタ

**Files:**
- Modify: `packages/converter/package.json`（依存追加）
- Modify: `packages/converter/tsconfig.json`（node 型の有効化）
- Create: `packages/converter/src/markdown/parse.ts`
- Create: `packages/converter/src/markdown/stringify.ts`
- Test: `packages/converter/test/markdown/adapter.test.ts`

**Interfaces:**
- Consumes: なし
- Produces: `parseMarkdown(source: string): Root` / `stringifyMarkdown(root: Root): string`

- [ ] **Step 1: 依存を追加する**

```bash
pnpm --filter @mdconv/converter add unified remark-parse remark-stringify remark-gfm
pnpm --filter @mdconv/converter add -D @types/mdast @types/node
```

- [ ] **Step 2: tsconfig で node 型を有効にする**

`packages/converter/tsconfig.json` の `"types": []` を `"types": ["node"]` に変更する（フィクスチャローダが `node:fs` を使うため）。`tsconfig.build.json` は `"types": []` のまま変更しない。

- [ ] **Step 3: 失敗するテストを書く**

`packages/converter/test/markdown/adapter.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { parseMarkdown } from '../../src/markdown/parse.js'
import { stringifyMarkdown } from '../../src/markdown/stringify.js'

describe('markdown アダプタ', () => {
  it('見出しを mdast に解析する', () => {
    const root = parseMarkdown('# 見出し')

    expect(root.type).toBe('root')
    expect(root.children[0]).toMatchObject({ type: 'heading', depth: 1 })
  })

  it('GFM のチェックリストを解析する', () => {
    const root = parseMarkdown('- [x] done')
    const list = root.children[0]

    expect(list).toMatchObject({ type: 'list' })
    expect((list as { children: { checked: boolean }[] }).children[0]?.checked).toBe(true)
  })

  it('mdast を Markdown に戻す', () => {
    const output = stringifyMarkdown(parseMarkdown('# 見出し\n'))

    expect(output).toBe('# 見出し\n')
  })

  it('箇条書きはハイフン・インデント1で出力する', () => {
    const output = stringifyMarkdown(parseMarkdown('* a\n  * b\n'))

    expect(output).toBe('- a\n  - b\n')
  })
})
```

- [ ] **Step 4: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/markdown/adapter.test.ts`
Expected: FAIL（`Failed to resolve import "../../src/markdown/parse.js"`）

- [ ] **Step 5: 実装する**

`packages/converter/src/markdown/parse.ts`:

```ts
import type { Root } from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'

const processor = unified().use(remarkParse).use(remarkGfm)

/** Markdown を mdast に解析する。解析は remark に委譲し、自作ロジックを置かない（SPEC 2.2） */
export function parseMarkdown(source: string): Root {
  return processor.parse(source)
}
```

`packages/converter/src/markdown/stringify.ts`:

```ts
import type { Root } from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkStringify from 'remark-stringify'
import { unified } from 'unified'

const processor = unified()
  .use(remarkStringify, { bullet: '-', listItemIndent: 'one', fences: true, rule: '-' })
  .use(remarkGfm)

/** mdast を Markdown に出力する */
export function stringifyMarkdown(root: Root): string {
  return processor.stringify(root)
}
```

- [ ] **Step 6: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/markdown/adapter.test.ts`
Expected: PASS（4 tests）

- [ ] **Step 7: コミットする**

```bash
git add packages/converter/package.json packages/converter/tsconfig.json packages/converter/src/markdown packages/converter/test/markdown pnpm-lock.yaml
git commit -m "feat(converter): remark アダプタを追加する"
```

---

### Task 2: ConvertContext と警告定義

**Files:**
- Create: `packages/converter/src/context.ts`
- Create: `packages/converter/src/warnings.ts`
- Test: `packages/converter/test/context.test.ts`

**Interfaces:**
- Consumes: `ConvertWarning`（`src/types.ts`）
- Produces:
  - `interface ConvertContext { readonly lines: readonly string[]; readonly warnings: ConvertWarning[]; line: number }`
  - `createContext(source: string): ConvertContext`
  - `warn(ctx: ConvertContext, reason: string, source: string, line?: number): void`
  - `sliceLines(ctx: ConvertContext, startLine: number, endLine: number): string`
  - `trackLine(ctx: ConvertContext, node: { position?: { start: { line: number } } }): number`
  - `WARNING_REASONS`（定数オブジェクト）

- [ ] **Step 1: 失敗するテストを書く**

`packages/converter/test/context.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { createContext, sliceLines, trackLine, warn } from '../src/context.js'
import { WARNING_REASONS } from '../src/warnings.js'

describe('ConvertContext', () => {
  it('元テキストを行配列として保持する', () => {
    const ctx = createContext('a\nb\nc')

    expect(ctx.lines).toEqual(['a', 'b', 'c'])
    expect(ctx.line).toBe(1)
    expect(ctx.warnings).toEqual([])
  })

  it('警告に現在の行番号を付与する', () => {
    const ctx = createContext('a\nb')
    ctx.line = 2

    warn(ctx, WARNING_REASONS.thematicBreak, '---')

    expect(ctx.warnings).toEqual([
      { line: 2, reason: WARNING_REASONS.thematicBreak, source: '---' },
    ])
  })

  it('行番号を明示できる', () => {
    const ctx = createContext('a\nb')

    warn(ctx, WARNING_REASONS.contents, '#contents', 5)

    expect(ctx.warnings[0]?.line).toBe(5)
  })

  it('1-origin の行範囲で原文を切り出す', () => {
    const ctx = createContext('a\nb\nc')

    expect(sliceLines(ctx, 2, 3)).toBe('b\nc')
  })

  it('position を持つノードで行カーソルを更新する', () => {
    const ctx = createContext('a\nb\nc')

    expect(trackLine(ctx, { position: { start: { line: 3 } } })).toBe(3)
    expect(ctx.line).toBe(3)
  })

  it('position を持たないノードでは直近の行番号を引き継ぐ', () => {
    const ctx = createContext('a\nb\nc')
    trackLine(ctx, { position: { start: { line: 2 } } })

    expect(trackLine(ctx, {})).toBe(2)
    expect(ctx.line).toBe(2)
  })
})
```

- [ ] **Step 2: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/context.test.ts`
Expected: FAIL（`Failed to resolve import "../src/context.js"`）

- [ ] **Step 3: 警告定数を実装する**

`packages/converter/src/warnings.ts`:

```ts
/**
 * 警告の reason 文字列。実装側で文字列リテラルを書かず、必ず本定数を使う。
 * CLI の dry-run レポート（SPEC 2.4）で警告種別を機械的に集計できるようにするため、
 * 値に可変部分（言語名など）を埋め込まない。可変部分は ConvertWarning.source に現れる。
 */
export const WARNING_REASONS = {
  orderedListStart:
    '番号付きリストの開始番号は Backlog 記法で指定できないため失われました',
  codeLanguage:
    'コードブロックの言語指定は Backlog 記法で表現できないため失われました（Backlog が明記する言語は java / cs のみ）',
  nestedBlockquote:
    '2段以上のネスト引用は Backlog 側の挙動が未確定のため、原文のまま出力しました',
  thematicBreak:
    '水平線に対応する Backlog 記法がありません。Backlog では「---」が3階層目の箇条書きとして解釈されるため、意味は保存されません',
  contents:
    '#contents（目次）に対応する Markdown 記法がないため、原文のまま出力しました',
  unclosedBlock:
    '閉じタグがないため、文書末までを同一ブロックとして扱いました',
  unsupportedNode:
    'この要素は第1段の変換対象外のため、原文のまま出力しました',
} as const
```

- [ ] **Step 4: ConvertContext を実装する**

`packages/converter/src/context.ts`:

```ts
import type { ConvertWarning } from './types.js'

export interface ConvertContext {
  /** 元テキストの行配列（読み取り専用）。警告パススルー時の原文取得に使う */
  readonly lines: readonly string[]
  /** 蓄積した警告。ConvertResult.warnings にそのまま渡す */
  readonly warnings: ConvertWarning[]
  /** 現在処理中の行番号 (1-origin) */
  line: number
}

export function createContext(source: string): ConvertContext {
  return { lines: source.split('\n'), warnings: [], line: 1 }
}

export function warn(
  ctx: ConvertContext,
  reason: string,
  source: string,
  line?: number,
): void {
  ctx.warnings.push({ line: line ?? ctx.line, reason, source })
}

/** 1-origin・両端を含む行範囲で原文を切り出す */
export function sliceLines(ctx: ConvertContext, startLine: number, endLine: number): string {
  return ctx.lines.slice(startLine - 1, endLine).join('\n')
}

/**
 * ノードの position から行カーソルを更新する。
 * position が欠落しているノード（合成 mdast など）では直近の行番号を引き継ぐ。
 */
export function trackLine(
  ctx: ConvertContext,
  node: { position?: { start: { line: number } } | undefined },
): number {
  const line = node.position?.start.line
  if (typeof line === 'number') {
    ctx.line = line
  }
  return ctx.line
}
```

- [ ] **Step 5: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/context.test.ts`
Expected: PASS（6 tests）

- [ ] **Step 6: コミットする**

```bash
git add packages/converter/src/context.ts packages/converter/src/warnings.ts packages/converter/test/context.test.ts
git commit -m "feat(converter): ConvertContext と警告定数を追加する"
```

---

### Task 3: シリアライザ骨格・見出し・段落

**Files:**
- Create: `packages/converter/src/backlog/serialize/index.ts`
- Create: `packages/converter/src/backlog/serialize/inline.ts`
- Create: `packages/converter/src/backlog/serialize/original.ts`
- Create: `packages/converter/src/backlog/serialize/handlers/heading.ts`
- Create: `packages/converter/src/backlog/serialize/handlers/paragraph.ts`
- Test: `packages/converter/test/backlog/serialize/heading.test.ts`

**Interfaces:**
- Consumes: `ConvertContext` / `trackLine` / `warn` / `WARNING_REASONS` / `stringifyMarkdown`
- Produces:
  - `toBacklog(root: Root, ctx: ConvertContext): string`
  - `serializeNode(node: RootContent, ctx: ConvertContext): string`
  - `serializeInline(children: PhrasingContent[]): string`
  - `originalText(node: RootContent, ctx: ConvertContext): string`
  - `serializeHeading(node: Heading): string`
  - `serializeParagraph(node: Paragraph): string`
  - `passthrough(node: RootContent, ctx: ConvertContext): string`

- [ ] **Step 1: 失敗するテストを書く**

`packages/converter/test/backlog/serialize/heading.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { createContext } from '../../../src/context.js'
import { toBacklog } from '../../../src/backlog/serialize/index.js'
import { parseMarkdown } from '../../../src/markdown/parse.js'

function serialize(markdown: string) {
  const ctx = createContext(markdown)
  return { output: toBacklog(parseMarkdown(markdown), ctx), warnings: ctx.warnings }
}

describe('見出しと段落のシリアライズ', () => {
  it('レベル1〜6の見出しをアスタリスクに変換する', () => {
    const { output } = serialize('# a\n\n## b\n\n###### f\n')

    expect(output).toBe('* a\n\n** b\n\n****** f\n')
  })

  it('Setext 見出しも ATX 相当として出力する', () => {
    const { output } = serialize('a\n=\n')

    expect(output).toBe('* a\n')
  })

  it('段落はそのまま出力する', () => {
    const { output } = serialize('あいう\n')

    expect(output).toBe('あいう\n')
  })

  it('段落内のインライン記法は第1段では変換せず保持する', () => {
    const { output, warnings } = serialize('**bold** text\n')

    expect(output).toBe('**bold** text\n')
    expect(warnings).toEqual([])
  })

  it('ブロックの区切りに空行を挟む', () => {
    const { output } = serialize('# a\n\nb\n')

    expect(output).toBe('* a\n\nb\n')
  })
})
```

- [ ] **Step 2: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/serialize/heading.test.ts`
Expected: FAIL（`Failed to resolve import "../../../src/backlog/serialize/index.js"`）

- [ ] **Step 3: インライン処理と原文取り出しを実装する**

`packages/converter/src/backlog/serialize/inline.ts`:

```ts
import type { PhrasingContent } from 'mdast'
import { stringifyMarkdown } from '../../markdown/stringify.js'

/**
 * 第1段のインライン処理。Backlog のインライン記法は第2段で実装するため、
 * ここでは Markdown 記法のまま保持する（情報を落とさないことを優先する）。
 */
export function serializeInline(children: PhrasingContent[]): string {
  return stringifyMarkdown({
    type: 'root',
    children: [{ type: 'paragraph', children }],
  }).trimEnd()
}
```

`packages/converter/src/backlog/serialize/original.ts`:

```ts
import type { RootContent } from 'mdast'
import { type ConvertContext, sliceLines } from '../../context.js'
import { stringifyMarkdown } from '../../markdown/stringify.js'

/**
 * 警告パススルー（SPEC 2.4）で output と ConvertWarning.source に載せる原文を取り出す。
 * position があれば元テキストを切り出し、無ければ Markdown として復元する。
 */
export function originalText(node: RootContent, ctx: ConvertContext): string {
  return node.position
    ? sliceLines(ctx, node.position.start.line, node.position.end.line)
    : stringifyMarkdown({ type: 'root', children: [node] }).trimEnd()
}
```

- [ ] **Step 4: ハンドラを実装する**

`packages/converter/src/backlog/serialize/handlers/heading.ts`:

```ts
import type { Heading } from 'mdast'
import { serializeInline } from '../inline.js'

export function serializeHeading(node: Heading): string {
  return `${'*'.repeat(node.depth)} ${serializeInline(node.children)}`
}
```

`packages/converter/src/backlog/serialize/handlers/paragraph.ts`:

```ts
import type { Paragraph } from 'mdast'
import { serializeInline } from '../inline.js'

export function serializeParagraph(node: Paragraph): string {
  return serializeInline(node.children)
}
```

- [ ] **Step 5: ディスパッチを実装する**

`packages/converter/src/backlog/serialize/index.ts`:

```ts
import type { Root, RootContent } from 'mdast'
import { type ConvertContext, trackLine, warn } from '../../context.js'
import { WARNING_REASONS } from '../../warnings.js'
import { serializeHeading } from './handlers/heading.js'
import { serializeParagraph } from './handlers/paragraph.js'
import { originalText } from './original.js'

/** mdast を Backlog 記法に変換する */
export function toBacklog(root: Root, ctx: ConvertContext): string {
  const blocks = root.children
    .map((node) => serializeNode(node, ctx))
    .filter((block) => block !== '')
  return blocks.length === 0 ? '' : `${blocks.join('\n\n')}\n`
}

export function serializeNode(node: RootContent, ctx: ConvertContext): string {
  trackLine(ctx, node)
  switch (node.type) {
    case 'heading':
      return serializeHeading(node)
    case 'paragraph':
      return serializeParagraph(node)
    default:
      return passthrough(node, ctx)
  }
}

/** 変換対象外のノードを原文のまま残す（SPEC 2.4 警告付きパススルー） */
export function passthrough(node: RootContent, ctx: ConvertContext): string {
  const original = originalText(node, ctx)
  warn(ctx, WARNING_REASONS.unsupportedNode, original)
  return original
}
```

- [ ] **Step 6: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/serialize/heading.test.ts`
Expected: PASS（5 tests）

- [ ] **Step 7: コミットする**

```bash
git add packages/converter/src/backlog packages/converter/test/backlog
git commit -m "feat(converter): 見出しと段落のシリアライザを追加する"
```

---

### Task 4: コードブロックのシリアライズ

**Files:**
- Create: `packages/converter/src/backlog/serialize/handlers/code.ts`
- Modify: `packages/converter/src/backlog/serialize/index.ts`（`case 'code'` を追加）
- Test: `packages/converter/test/backlog/serialize/code.test.ts`

**Interfaces:**
- Consumes: `serializeNode` のディスパッチ
- Produces: `serializeCode(node: Code, ctx: ConvertContext): string`

- [ ] **Step 1: 失敗するテストを書く**

`packages/converter/test/backlog/serialize/code.test.ts`:

````ts
import { describe, expect, it } from 'vitest'
import { toBacklog } from '../../../src/backlog/serialize/index.js'
import { createContext } from '../../../src/context.js'
import { parseMarkdown } from '../../../src/markdown/parse.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function serialize(markdown: string) {
  const ctx = createContext(markdown)
  return { output: toBacklog(parseMarkdown(markdown), ctx), warnings: ctx.warnings }
}

describe('コードブロックのシリアライズ', () => {
  it('java は言語付きで出力する', () => {
    const { output, warnings } = serialize('```java\nint a;\n```\n')

    expect(output).toBe('{code:java}\nint a;\n{/code}\n')
    expect(warnings).toEqual([])
  })

  it('言語指定なしは {code} で出力する', () => {
    const { output, warnings } = serialize('```\nplain\n```\n')

    expect(output).toBe('{code}\nplain\n{/code}\n')
    expect(warnings).toEqual([])
  })

  it('java / cs 以外の言語は情報が落ちるため警告する', () => {
    const { output, warnings } = serialize('```python\nprint(1)\n```\n')

    expect(output).toBe('{code}\nprint(1)\n{/code}\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.codeLanguage)
    expect(warnings[0]?.source).toBe('python')
  })

  it('インデントコードも {code} に変換する', () => {
    const { output } = serialize('    indented\n')

    expect(output).toBe('{code}\nindented\n{/code}\n')
  })
})
````

- [ ] **Step 2: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/serialize/code.test.ts`
Expected: FAIL（`{code}` ではなく原文パススルーになり、`unsupportedNode` の警告が出る）

- [ ] **Step 3: ハンドラを実装する**

`packages/converter/src/backlog/serialize/handlers/code.ts`:

```ts
import type { Code } from 'mdast'
import { type ConvertContext, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'

/** Backlog ヘルプが明記する言語。これ以外は言語情報を保持できない */
const SUPPORTED_LANGUAGES = new Set(['java', 'cs'])

export function serializeCode(node: Code, ctx: ConvertContext): string {
  const lang = node.lang ?? ''
  if (lang !== '' && !SUPPORTED_LANGUAGES.has(lang)) {
    warn(ctx, WARNING_REASONS.codeLanguage, lang)
    return `{code}\n${node.value}\n{/code}`
  }
  const open = lang === '' ? '{code}' : `{code:${lang}}`
  return `${open}\n${node.value}\n{/code}`
}
```

- [ ] **Step 4: ディスパッチに登録する**

`packages/converter/src/backlog/serialize/index.ts` の import 群に追加:

```ts
import { serializeCode } from './handlers/code.js'
```

`switch` の `case 'paragraph'` の直後に追加:

```ts
    case 'code':
      return serializeCode(node, ctx)
```

- [ ] **Step 5: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/serialize/code.test.ts`
Expected: PASS（4 tests）

- [ ] **Step 6: コミットする**

```bash
git add packages/converter/src/backlog packages/converter/test/backlog
git commit -m "feat(converter): コードブロックのシリアライザを追加する"
```

---

### Task 5: リストのシリアライズ

**Files:**
- Create: `packages/converter/src/backlog/serialize/handlers/list.ts`
- Modify: `packages/converter/src/backlog/serialize/index.ts`（`case 'list'` を追加）
- Test: `packages/converter/test/backlog/serialize/list.test.ts`

**Interfaces:**
- Consumes: `serializeNode` / `serializeInline`
- Produces: `serializeList(node: List, ctx: ConvertContext, depth: number): string`（`depth` は 1-origin）

- [ ] **Step 1: 失敗するテストを書く**

`packages/converter/test/backlog/serialize/list.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { toBacklog } from '../../../src/backlog/serialize/index.js'
import { createContext } from '../../../src/context.js'
import { parseMarkdown } from '../../../src/markdown/parse.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function serialize(markdown: string) {
  const ctx = createContext(markdown)
  return { output: toBacklog(parseMarkdown(markdown), ctx), warnings: ctx.warnings }
}

describe('リストのシリアライズ', () => {
  it('箇条書きのネストをハイフンの個数で表す', () => {
    const { output } = serialize('- a\n  - b\n    - c\n')

    expect(output).toBe('- a\n-- b\n--- c\n')
  })

  it('番号付きリストはプラスで表す', () => {
    const { output } = serialize('1. a\n2. b\n')

    expect(output).toBe('+ a\n+ b\n')
  })

  it('番号付きリストのネストもプラスの個数で表す', () => {
    const { output } = serialize('1. a\n   1. b\n')

    expect(output).toBe('+ a\n++ b\n')
  })

  it('開始番号が1以外なら警告する', () => {
    const { output, warnings } = serialize('3. a\n')

    expect(output).toBe('+ a\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.orderedListStart)
    expect(warnings[0]?.source).toBe('3')
  })

  it('チェックリストを変換する', () => {
    const { output, warnings } = serialize('- [x] done\n- [ ] todo\n')

    expect(output).toBe('- [x] done\n- [ ] todo\n')
    expect(warnings).toEqual([])
  })

  it('チェックリストのネストもハイフンの個数で表す', () => {
    const { output } = serialize('- [ ] a\n  - [x] b\n')

    expect(output).toBe('- [ ] a\n-- [x] b\n')
  })
})
```

- [ ] **Step 2: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/serialize/list.test.ts`
Expected: FAIL（原文パススルーになる）

- [ ] **Step 3: ハンドラを実装する**

`packages/converter/src/backlog/serialize/handlers/list.ts`:

```ts
import type { List, ListItem } from 'mdast'
import { type ConvertContext, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import { serializeInline } from '../inline.js'
import { serializeNode } from '../index.js'

export function serializeList(node: List, ctx: ConvertContext, depth: number): string {
  const marker = node.ordered === true ? '+' : '-'
  if (node.ordered === true && typeof node.start === 'number' && node.start !== 1) {
    warn(ctx, WARNING_REASONS.orderedListStart, String(node.start))
  }
  return node.children
    .map((item) => serializeListItem(item, ctx, depth, marker))
    .join('\n')
}

function serializeListItem(
  item: ListItem,
  ctx: ConvertContext,
  depth: number,
  marker: string,
): string {
  const prefix = marker.repeat(depth)
  const checkbox =
    typeof item.checked === 'boolean' ? (item.checked ? ' [x]' : ' [ ]') : ''
  const lines: string[] = []

  const [first, ...rest] = item.children
  const head = first !== undefined && first.type === 'paragraph' ? serializeInline(first.children) : ''
  lines.push(`${prefix}${checkbox} ${head}`.trimEnd())

  const tail = first !== undefined && first.type === 'paragraph' ? rest : item.children
  for (const child of tail) {
    lines.push(
      child.type === 'list' ? serializeList(child, ctx, depth + 1) : serializeNode(child, ctx),
    )
  }
  return lines.join('\n')
}
```

- [ ] **Step 4: ディスパッチに登録する**

`packages/converter/src/backlog/serialize/index.ts` の import 群に追加:

```ts
import { serializeList } from './handlers/list.js'
```

`switch` の `case 'code'` の直後に追加:

```ts
    case 'list':
      return serializeList(node, ctx, 1)
```

- [ ] **Step 5: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/serialize/list.test.ts`
Expected: PASS（6 tests）

- [ ] **Step 6: コミットする**

```bash
git add packages/converter/src/backlog packages/converter/test/backlog
git commit -m "feat(converter): リストのシリアライザを追加する"
```

---

### Task 6: 引用と水平線のシリアライズ

**Files:**
- Create: `packages/converter/src/backlog/serialize/handlers/blockquote.ts`
- Create: `packages/converter/src/backlog/serialize/handlers/thematic-break.ts`
- Modify: `packages/converter/src/backlog/serialize/index.ts`（2 case を追加）
- Test: `packages/converter/test/backlog/serialize/blockquote.test.ts`

**Interfaces:**
- Consumes: `serializeNode` / `passthrough`
- Produces:
  - `serializeBlockquote(node: Blockquote, ctx: ConvertContext): string`
  - `serializeThematicBreak(node: ThematicBreak, ctx: ConvertContext): string`

- [ ] **Step 1: 失敗するテストを書く**

`packages/converter/test/backlog/serialize/blockquote.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { toBacklog } from '../../../src/backlog/serialize/index.js'
import { createContext } from '../../../src/context.js'
import { parseMarkdown } from '../../../src/markdown/parse.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function serialize(markdown: string) {
  const ctx = createContext(markdown)
  return { output: toBacklog(parseMarkdown(markdown), ctx), warnings: ctx.warnings }
}

describe('引用と水平線のシリアライズ', () => {
  it('1段の引用はそのまま > で出力する', () => {
    const { output, warnings } = serialize('> quoted\n')

    expect(output).toBe('> quoted\n')
    expect(warnings).toEqual([])
  })

  it('引用内の複数段落を行ごとに > で出力する', () => {
    const { output } = serialize('> a\n>\n> b\n')

    expect(output).toBe('> a\n>\n> b\n')
  })

  it('2段以上のネスト引用は原文のまま出力して警告する', () => {
    const { output, warnings } = serialize('> > nested\n')

    expect(output).toBe('> > nested\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.nestedBlockquote)
  })

  it('水平線は原文のまま出力して警告する', () => {
    const { output, warnings } = serialize('---\n')

    expect(output).toBe('---\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.thematicBreak)
    expect(warnings[0]?.line).toBe(1)
  })
})
```

- [ ] **Step 2: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/serialize/blockquote.test.ts`
Expected: FAIL（`unsupportedNode` の警告が出る）

- [ ] **Step 3: ハンドラを実装する**

`packages/converter/src/backlog/serialize/handlers/blockquote.ts`:

```ts
import type { Blockquote } from 'mdast'
import { type ConvertContext, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import { serializeNode } from '../index.js'
import { originalText } from '../original.js'

export function serializeBlockquote(node: Blockquote, ctx: ConvertContext): string {
  if (node.children.some((child) => child.type === 'blockquote')) {
    const original = originalText(node, ctx)
    warn(ctx, WARNING_REASONS.nestedBlockquote, original)
    return original
  }

  const body = node.children.map((child) => serializeNode(child, ctx)).join('\n\n')
  return body
    .split('\n')
    .map((line) => (line === '' ? '>' : `> ${line}`))
    .join('\n')
}
```

`packages/converter/src/backlog/serialize/handlers/thematic-break.ts`:

```ts
import type { ThematicBreak } from 'mdast'
import { type ConvertContext, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import { originalText } from '../original.js'

export function serializeThematicBreak(node: ThematicBreak, ctx: ConvertContext): string {
  const original = originalText(node, ctx)
  warn(ctx, WARNING_REASONS.thematicBreak, original)
  return original
}
```

- [ ] **Step 4: ディスパッチに登録する**

`packages/converter/src/backlog/serialize/index.ts` の import 群に追加:

```ts
import { serializeBlockquote } from './handlers/blockquote.js'
import { serializeThematicBreak } from './handlers/thematic-break.js'
```

`switch` の `case 'list'` の直後に追加:

```ts
    case 'blockquote':
      return serializeBlockquote(node, ctx)
    case 'thematicBreak':
      return serializeThematicBreak(node, ctx)
```

- [ ] **Step 5: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/serialize`
Expected: PASS（4ファイル・19 tests）

- [ ] **Step 6: コミットする**

```bash
git add packages/converter/src/backlog packages/converter/test/backlog
git commit -m "feat(converter): 引用と水平線のシリアライザを追加する"
```

---

### Task 7: パーサ骨格・見出し・段落

**Files:**
- Create: `packages/converter/src/backlog/parse/block.ts`
- Create: `packages/converter/src/backlog/parse/inline.ts`
- Create: `packages/converter/src/backlog/parse/matchers/heading.ts`
- Create: `packages/converter/src/backlog/parse/matchers/paragraph.ts`
- Create: `packages/converter/src/backlog/parse/index.ts`
- Test: `packages/converter/test/backlog/parse/heading.test.ts`

**Interfaces:**
- Consumes: `ConvertContext` / `parseMarkdown`
- Produces:
  - `type BlockMatcher = (lines: readonly string[], index: number, ctx: ConvertContext, baseLine: number) => MatchResult | null`
  - `interface MatchResult { nodes: RootContent[]; next: number }`（`next` は次に処理する行の添字）
  - `parseBlocks(lines: readonly string[], ctx: ConvertContext, baseLine: number, matchers: readonly BlockMatcher[]): RootContent[]`
  - `fromBacklog(source: string, ctx: ConvertContext): Root`
  - `parseInline(text: string): PhrasingContent[]`
  - `matchHeading` / `matchParagraph`

- [ ] **Step 1: 失敗するテストを書く**

`packages/converter/test/backlog/parse/heading.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../../../src/backlog/parse/index.js'
import { createContext } from '../../../src/context.js'
import { stringifyMarkdown } from '../../../src/markdown/stringify.js'

function parse(backlog: string) {
  const ctx = createContext(backlog)
  return { markdown: stringifyMarkdown(fromBacklog(backlog, ctx)), warnings: ctx.warnings }
}

describe('見出しと段落のパース', () => {
  it('アスタリスクの個数を見出しレベルにする', () => {
    const { markdown } = parse('* a\n\n** b\n\n****** f\n')

    expect(markdown).toBe('# a\n\n## b\n\n###### f\n')
  })

  it('7個以上のアスタリスクは見出しにしない', () => {
    const ctx = createContext('******* g\n')

    expect(fromBacklog('******* g\n', ctx).children[0]?.type).toBe('paragraph')
  })

  it('連続する行を1つの段落にまとめる', () => {
    const { markdown } = parse('あい\nうえ\n')

    expect(markdown).toBe('あい\nうえ\n')
  })

  it('空行で段落を分ける', () => {
    const { markdown } = parse('a\n\nb\n')

    expect(markdown).toBe('a\n\nb\n')
  })

  it('空文字列は空の Root になる', () => {
    const ctx = createContext('')

    expect(fromBacklog('', ctx).children).toEqual([])
  })
})
```

- [ ] **Step 2: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/parse/heading.test.ts`
Expected: FAIL（`Failed to resolve import "../../../src/backlog/parse/index.js"`）

- [ ] **Step 3: インライン処理と行スキャナを実装する**

`packages/converter/src/backlog/parse/inline.ts`:

```ts
import type { Paragraph, PhrasingContent } from 'mdast'
import { parseMarkdown } from '../../markdown/parse.js'

/**
 * 第1段のインライン処理。Backlog のインライン記法は第2段で実装するため、
 * ここでは Markdown として再解析し、Markdown 記法の情報を保持する。
 */
export function parseInline(text: string): PhrasingContent[] {
  const root = parseMarkdown(text)
  const first = root.children[0]
  if (first === undefined || first.type !== 'paragraph') {
    return [{ type: 'text', value: text }]
  }
  return (first as Paragraph).children
}
```

`packages/converter/src/backlog/parse/block.ts`:

```ts
import type { RootContent } from 'mdast'
import type { ConvertContext } from '../../context.js'

export interface MatchResult {
  nodes: RootContent[]
  /** 次に処理する行の添字 */
  next: number
}

export type BlockMatcher = (
  lines: readonly string[],
  index: number,
  ctx: ConvertContext,
  baseLine: number,
) => MatchResult | null

/**
 * 行スキャナ。登録順にマッチャを試し、最初に成立したものを採用する。
 * どのマッチャも成立しない行は呼び出し側の最終マッチャ（段落）が引き取る。
 */
export function parseBlocks(
  lines: readonly string[],
  ctx: ConvertContext,
  baseLine: number,
  matchers: readonly BlockMatcher[],
): RootContent[] {
  const nodes: RootContent[] = []
  let index = 0

  while (index < lines.length) {
    ctx.line = baseLine + index
    if ((lines[index] ?? '').trim() === '') {
      index += 1
      continue
    }

    let matched = false
    for (const matcher of matchers) {
      const result = matcher(lines, index, ctx, baseLine)
      if (result !== null) {
        nodes.push(...result.nodes)
        index = result.next
        matched = true
        break
      }
    }

    if (!matched) {
      index += 1
    }
  }

  return nodes
}
```

- [ ] **Step 4: マッチャを実装する**

`packages/converter/src/backlog/parse/matchers/heading.ts`:

```ts
import type { Heading } from 'mdast'
import type { BlockMatcher } from '../block.js'
import { parseInline } from '../inline.js'

const HEADING = /^(\*{1,6})[ \t]+(.*)$/

export const matchHeading: BlockMatcher = (lines, index) => {
  const line = lines[index] ?? ''
  const matched = HEADING.exec(line)
  if (matched === null) {
    return null
  }
  const marker = matched[1] ?? ''
  const text = matched[2] ?? ''
  const heading: Heading = {
    type: 'heading',
    depth: marker.length as Heading['depth'],
    children: parseInline(text),
  }
  return { nodes: [heading], next: index + 1 }
}
```

`packages/converter/src/backlog/parse/matchers/paragraph.ts`:

```ts
import type { Paragraph } from 'mdast'
import type { BlockMatcher } from '../block.js'
import { parseInline } from '../inline.js'

/** 他のどのマッチャにも該当しない連続行を1つの段落にまとめる。必ず最後に登録する */
export const matchParagraph: BlockMatcher = (lines, index) => {
  const collected: string[] = []
  let cursor = index

  while (cursor < lines.length && (lines[cursor] ?? '').trim() !== '') {
    collected.push(lines[cursor] ?? '')
    cursor += 1
  }

  if (collected.length === 0) {
    return null
  }

  const paragraph: Paragraph = { type: 'paragraph', children: parseInline(collected.join('\n')) }
  return { nodes: [paragraph], next: cursor }
}
```

- [ ] **Step 5: fromBacklog を実装する**

`packages/converter/src/backlog/parse/index.ts`:

```ts
import type { Root } from 'mdast'
import type { ConvertContext } from '../../context.js'
import { type BlockMatcher, parseBlocks } from './block.js'
import { matchHeading } from './matchers/heading.js'
import { matchParagraph } from './matchers/paragraph.js'

/** 判定順。段落は必ず最後に置く */
const MATCHERS: readonly BlockMatcher[] = [matchHeading, matchParagraph]

/** Backlog 記法を mdast に解析する */
export function fromBacklog(source: string, ctx: ConvertContext): Root {
  const lines = source === '' ? [] : source.split('\n')
  // 末尾の改行は行の終端であって空行ではない。空要素として拾わないよう落とす
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop()
  }
  return { type: 'root', children: parseBlocks(lines, ctx, 1, MATCHERS) }
}
```

- [ ] **Step 6: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/parse/heading.test.ts`
Expected: PASS（5 tests）

- [ ] **Step 7: コミットする**

```bash
git add packages/converter/src/backlog packages/converter/test/backlog
git commit -m "feat(converter): Backlog パーサの骨格と見出し・段落を追加する"
```

---

### Task 8: コードブロック・引用ブロック・目次のパース

**Files:**
- Create: `packages/converter/src/backlog/parse/matchers/code.ts`
- Create: `packages/converter/src/backlog/parse/matchers/quote-block.ts`
- Create: `packages/converter/src/backlog/parse/matchers/contents.ts`
- Modify: `packages/converter/src/backlog/parse/index.ts`（`MATCHERS` を更新）
- Test: `packages/converter/test/backlog/parse/code.test.ts`

**Interfaces:**
- Consumes: `BlockMatcher` / `parseInline` / `warn` / `WARNING_REASONS`
- Produces: `matchCodeBlock` / `matchQuoteBlock` / `matchContents`

- [ ] **Step 1: 失敗するテストを書く**

`packages/converter/test/backlog/parse/code.test.ts`:

````ts
import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../../../src/backlog/parse/index.js'
import { createContext } from '../../../src/context.js'
import { stringifyMarkdown } from '../../../src/markdown/stringify.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function parse(backlog: string) {
  const ctx = createContext(backlog)
  return { markdown: stringifyMarkdown(fromBacklog(backlog, ctx)), warnings: ctx.warnings }
}

describe('コードブロック・引用ブロック・目次のパース', () => {
  it('{code:java} をフェンスに変換する', () => {
    const { markdown, warnings } = parse('{code:java}\nint a;\n{/code}\n')

    expect(markdown).toBe('```java\nint a;\n```\n')
    expect(warnings).toEqual([])
  })

  it('{code} を言語なしフェンスに変換する', () => {
    const { markdown } = parse('{code}\nplain\n{/code}\n')

    expect(markdown).toBe('```\nplain\n```\n')
  })

  it('閉じタグがない場合は文書末までをコードとして扱い警告する', () => {
    const { markdown, warnings } = parse('{code}\na\nb\n')

    expect(markdown).toBe('```\na\nb\n```\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.unclosedBlock)
    expect(warnings[0]?.source).toBe('{code}')
  })

  it('{quote} を > 形式の引用に変換する', () => {
    const { markdown, warnings } = parse('{quote}\nquoted\n{/quote}\n')

    expect(markdown).toBe('> quoted\n')
    expect(warnings).toEqual([])
  })

  it('閉じない {quote} は文書末までを引用として扱い警告する', () => {
    const { markdown, warnings } = parse('{quote}\nquoted\n')

    expect(markdown).toBe('> quoted\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.unclosedBlock)
  })

  it('#contents は原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('#contents\n')

    expect(markdown).toBe('#contents\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.contents)
  })
})
````

- [ ] **Step 2: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/parse/code.test.ts`
Expected: FAIL（すべて段落として解析される）

- [ ] **Step 3: コードブロックのマッチャを実装する**

`packages/converter/src/backlog/parse/matchers/code.ts`:

```ts
import type { Code } from 'mdast'
import { warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'

const CODE_OPEN = /^\{code(?::([^}]*))?\}[ \t]*$/
const CODE_CLOSE = /^\{\/code\}[ \t]*$/

export const matchCodeBlock: BlockMatcher = (lines, index, ctx, baseLine) => {
  const opened = CODE_OPEN.exec(lines[index] ?? '')
  if (opened === null) {
    return null
  }

  const lang = opened[1] ?? ''
  const body: string[] = []
  let cursor = index + 1
  let closed = false

  while (cursor < lines.length) {
    if (CODE_CLOSE.test(lines[cursor] ?? '')) {
      closed = true
      cursor += 1
      break
    }
    body.push(lines[cursor] ?? '')
    cursor += 1
  }

  if (!closed) {
    warn(ctx, WARNING_REASONS.unclosedBlock, lines[index] ?? '', baseLine + index)
  }

  const code: Code = {
    type: 'code',
    lang: lang === '' ? null : lang,
    meta: null,
    value: body.join('\n'),
  }
  return { nodes: [code], next: cursor }
}
```

- [ ] **Step 4: 引用ブロックと目次のマッチャを実装する**

`packages/converter/src/backlog/parse/matchers/quote-block.ts`:

```ts
import type { Blockquote, BlockContent } from 'mdast'
import { warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'
import { parseInline } from '../inline.js'

const QUOTE_OPEN = /^\{quote\}[ \t]*$/
const QUOTE_CLOSE = /^\{\/quote\}[ \t]*$/

export const matchQuoteBlock: BlockMatcher = (lines, index, ctx, baseLine) => {
  if (!QUOTE_OPEN.test(lines[index] ?? '')) {
    return null
  }

  const body: string[] = []
  let cursor = index + 1
  let closed = false

  while (cursor < lines.length) {
    if (QUOTE_CLOSE.test(lines[cursor] ?? '')) {
      closed = true
      cursor += 1
      break
    }
    body.push(lines[cursor] ?? '')
    cursor += 1
  }

  if (!closed) {
    warn(ctx, WARNING_REASONS.unclosedBlock, lines[index] ?? '', baseLine + index)
  }

  const children: BlockContent[] = body
    .join('\n')
    .split(/\n{2,}/)
    .filter((chunk) => chunk.trim() !== '')
    .map((chunk) => ({ type: 'paragraph', children: parseInline(chunk) }))

  const blockquote: Blockquote = { type: 'blockquote', children }
  return { nodes: [blockquote], next: cursor }
}
```

`packages/converter/src/backlog/parse/matchers/contents.ts`:

```ts
import type { Paragraph } from 'mdast'
import { warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'

const CONTENTS = /^#contents[ \t]*$/

export const matchContents: BlockMatcher = (lines, index, ctx, baseLine) => {
  const line = lines[index] ?? ''
  if (!CONTENTS.test(line)) {
    return null
  }
  warn(ctx, WARNING_REASONS.contents, line, baseLine + index)
  const paragraph: Paragraph = { type: 'paragraph', children: [{ type: 'text', value: line }] }
  return { nodes: [paragraph], next: index + 1 }
}
```

- [ ] **Step 5: マッチャを登録する**

`packages/converter/src/backlog/parse/index.ts` の import 群と `MATCHERS` を次に置き換える:

```ts
import { matchCodeBlock } from './matchers/code.js'
import { matchContents } from './matchers/contents.js'
import { matchHeading } from './matchers/heading.js'
import { matchParagraph } from './matchers/paragraph.js'
import { matchQuoteBlock } from './matchers/quote-block.js'

/** 判定順。囲みブロックを先に、段落は必ず最後に置く */
const MATCHERS: readonly BlockMatcher[] = [
  matchCodeBlock,
  matchQuoteBlock,
  matchContents,
  matchHeading,
  matchParagraph,
]
```

- [ ] **Step 6: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/parse`
Expected: PASS（2ファイル・11 tests）

- [ ] **Step 7: コミットする**

```bash
git add packages/converter/src/backlog packages/converter/test/backlog
git commit -m "feat(converter): コードブロック・引用ブロック・目次のパーサを追加する"
```

---

### Task 9: リストのパース

**Files:**
- Create: `packages/converter/src/backlog/parse/matchers/list.ts`
- Modify: `packages/converter/src/backlog/parse/index.ts`（`MATCHERS` に追加）
- Test: `packages/converter/test/backlog/parse/list.test.ts`

**Interfaces:**
- Consumes: `BlockMatcher` / `parseInline`
- Produces: `matchList`

- [ ] **Step 1: 失敗するテストを書く**

`packages/converter/test/backlog/parse/list.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../../../src/backlog/parse/index.js'
import { createContext } from '../../../src/context.js'
import { stringifyMarkdown } from '../../../src/markdown/stringify.js'

function parse(backlog: string) {
  const ctx = createContext(backlog)
  return { markdown: stringifyMarkdown(fromBacklog(backlog, ctx)), warnings: ctx.warnings }
}

describe('リストのパース', () => {
  it('ハイフンの個数をネスト深さにする', () => {
    const { markdown } = parse('- a\n-- b\n--- c\n')

    expect(markdown).toBe('- a\n  - b\n    - c\n')
  })

  it('--- を水平線として解釈しない（3階層目の箇条書きである）', () => {
    const ctx = createContext('--- c\n')

    expect(fromBacklog('--- c\n', ctx).children[0]?.type).toBe('list')
  })

  it('プラスを番号付きリストにする', () => {
    const { markdown } = parse('+ a\n+ b\n')

    expect(markdown).toBe('1. a\n2. b\n')
  })

  it('チェックリストを復元する', () => {
    const { markdown } = parse('- [x] done\n- [ ] todo\n')

    expect(markdown).toBe('* [x] done\n* [ ] todo\n')
  })

  it('ネストしたチェックリストを復元する', () => {
    const { markdown } = parse('- [ ] a\n-- [x] b\n')

    expect(markdown).toBe('* [ ] a\n  * [x] b\n')
  })

  it('リストの直後の空行で終端する', () => {
    const { markdown } = parse('- a\n\nb\n')

    expect(markdown).toBe('- a\n\nb\n')
  })
})
```

> 注: チェックリストを含むリストは remark-gfm が `*` を bullet に選ぶため、期待値が `*` になる。チェックボックスを含まないリストは `-` になる。この差は mdast 上では同一であり、ラウンドトリップ性質テスト（Task 12）は mdast 起点で比較するため影響しない。

- [ ] **Step 2: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/parse/list.test.ts`
Expected: FAIL（段落として解析される）

- [ ] **Step 3: マッチャを実装する**

`packages/converter/src/backlog/parse/matchers/list.ts`:

```ts
import type { List, ListItem } from 'mdast'
import type { BlockMatcher } from '../block.js'
import { parseInline } from '../inline.js'

const BULLET = /^(-+)[ \t]*(\[[ xX]\])?[ \t]+(.*)$/
const ORDERED = /^(\++)[ \t]*(\[[ xX]\])?[ \t]+(.*)$/

interface FlatItem {
  depth: number
  ordered: boolean
  checked: boolean | null
  text: string
}

function readItem(line: string): FlatItem | null {
  for (const [pattern, ordered] of [
    [BULLET, false],
    [ORDERED, true],
  ] as const) {
    const matched = pattern.exec(line)
    if (matched === null) {
      continue
    }
    const marker = matched[1] ?? ''
    const box = matched[2]
    const checked = box === undefined ? null : box.toLowerCase() === '[x]'
    return { depth: marker.length, ordered, checked, text: matched[3] ?? '' }
  }
  return null
}

function createItem(item: FlatItem): ListItem {
  return {
    type: 'listItem',
    checked: item.checked,
    spread: false,
    children: [{ type: 'paragraph', children: parseInline(item.text) }],
  }
}

function createList(item: FlatItem): List {
  return { type: 'list', ordered: item.ordered, start: item.ordered ? 1 : null, spread: false, children: [] }
}

/** 深さ付きのフラットな項目列を入れ子の mdast list に組み上げる */
function buildList(items: readonly FlatItem[]): List {
  const root = createList(items[0] as FlatItem)
  const stack: List[] = [root]

  for (const item of items) {
    while (stack.length > item.depth) {
      stack.pop()
    }

    while (stack.length < item.depth) {
      const parent = stack[stack.length - 1] as List
      const lastItem = parent.children[parent.children.length - 1]
      const nested = createList(item)
      if (lastItem === undefined) {
        // 深さが飛んでいる場合は空の親項目を補って構造を保つ
        parent.children.push({ type: 'listItem', checked: null, spread: false, children: [nested] })
      } else {
        lastItem.children.push(nested)
      }
      stack.push(nested)
    }

    const current = stack[stack.length - 1] as List
    current.children.push(createItem(item))
  }

  return root
}

export const matchList: BlockMatcher = (lines, index) => {
  if (readItem(lines[index] ?? '') === null) {
    return null
  }

  const items: FlatItem[] = []
  let cursor = index

  while (cursor < lines.length) {
    const item = readItem(lines[cursor] ?? '')
    if (item === null) {
      break
    }
    items.push(item)
    cursor += 1
  }

  return { nodes: [buildList(items)], next: cursor }
}
```

- [ ] **Step 4: マッチャを登録する**

`packages/converter/src/backlog/parse/index.ts` に import を追加:

```ts
import { matchList } from './matchers/list.js'
```

`MATCHERS` を次に置き換える:

```ts
const MATCHERS: readonly BlockMatcher[] = [
  matchCodeBlock,
  matchQuoteBlock,
  matchContents,
  matchHeading,
  matchList,
  matchParagraph,
]
```

- [ ] **Step 5: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/parse/list.test.ts`
Expected: PASS（6 tests）

- [ ] **Step 6: コミットする**

```bash
git add packages/converter/src/backlog packages/converter/test/backlog
git commit -m "feat(converter): リストのパーサを追加する"
```

---

### Task 10: 引用行のパース

**Files:**
- Create: `packages/converter/src/backlog/parse/matchers/quote-line.ts`
- Modify: `packages/converter/src/backlog/parse/index.ts`（`MATCHERS` に追加）
- Test: `packages/converter/test/backlog/parse/quote.test.ts`

**Interfaces:**
- Consumes: `BlockMatcher` / `parseInline` / `warn`
- Produces: `matchQuoteLine`

- [ ] **Step 1: 失敗するテストを書く**

`packages/converter/test/backlog/parse/quote.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../../../src/backlog/parse/index.js'
import { createContext } from '../../../src/context.js'
import { stringifyMarkdown } from '../../../src/markdown/stringify.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function parse(backlog: string) {
  const ctx = createContext(backlog)
  return { markdown: stringifyMarkdown(fromBacklog(backlog, ctx)), warnings: ctx.warnings }
}

describe('引用行のパース', () => {
  it('> 行を引用に変換する', () => {
    const { markdown, warnings } = parse('> quoted\n')

    expect(markdown).toBe('> quoted\n')
    expect(warnings).toEqual([])
  })

  it('連続する > 行を1つの引用にまとめる', () => {
    const { markdown } = parse('> a\n> b\n')

    expect(markdown).toBe('> a\n> b\n')
  })

  it('引用内の空行で段落を分ける', () => {
    const { markdown } = parse('> a\n>\n> b\n')

    expect(markdown).toBe('> a\n>\n> b\n')
  })

  it('>> は挙動未確定のため原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('>> nested\n')

    expect(markdown).toBe('>> nested\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.nestedBlockquote)
    expect(warnings[0]?.source).toBe('>> nested')
  })
})
```

- [ ] **Step 2: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/parse/quote.test.ts`
Expected: FAIL（`> quoted` が段落として解析され、`\> quoted` にエスケープされる）

- [ ] **Step 3: マッチャを実装する**

`packages/converter/src/backlog/parse/matchers/quote-line.ts`:

```ts
import type { Blockquote, BlockContent, Paragraph } from 'mdast'
import { warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'
import { parseInline } from '../inline.js'

const NESTED = /^>{2,}/
const QUOTE_LINE = /^>[ \t]?(.*)$/

export const matchQuoteLine: BlockMatcher = (lines, index, ctx, baseLine) => {
  const line = lines[index] ?? ''

  if (NESTED.test(line)) {
    warn(ctx, WARNING_REASONS.nestedBlockquote, line, baseLine + index)
    const paragraph: Paragraph = { type: 'paragraph', children: [{ type: 'text', value: line }] }
    return { nodes: [paragraph], next: index + 1 }
  }

  if (!QUOTE_LINE.test(line)) {
    return null
  }

  const body: string[] = []
  let cursor = index

  while (cursor < lines.length) {
    const current = lines[cursor] ?? ''
    if (NESTED.test(current)) {
      break
    }
    const matched = QUOTE_LINE.exec(current)
    if (matched === null) {
      break
    }
    body.push(matched[1] ?? '')
    cursor += 1
  }

  const children: BlockContent[] = body
    .join('\n')
    .split(/\n{2,}/)
    .filter((chunk) => chunk.trim() !== '')
    .map((chunk) => ({ type: 'paragraph', children: parseInline(chunk) }))

  const blockquote: Blockquote = { type: 'blockquote', children }
  return { nodes: [blockquote], next: cursor }
}
```

- [ ] **Step 4: マッチャを登録する**

`packages/converter/src/backlog/parse/index.ts` に import を追加:

```ts
import { matchQuoteLine } from './matchers/quote-line.js'
```

`MATCHERS` を次に置き換える:

```ts
const MATCHERS: readonly BlockMatcher[] = [
  matchCodeBlock,
  matchQuoteBlock,
  matchContents,
  matchQuoteLine,
  matchHeading,
  matchList,
  matchParagraph,
]
```

- [ ] **Step 5: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/backlog/parse`
Expected: PASS（4ファイル・21 tests）

- [ ] **Step 6: コミットする**

```bash
git add packages/converter/src/backlog packages/converter/test/backlog
git commit -m "feat(converter): 引用行のパーサを追加する"
```

---

### Task 11: convert() の結線と頑健性テスト

**Files:**
- Modify: `packages/converter/src/convert.ts`（ダミー実装を置き換え）
- Modify: `packages/converter/test/convert.test.ts`（ダミー前提のテストを置き換え）
- Create: `packages/converter/test/robustness.property.test.ts`

**Interfaces:**
- Consumes: `parseMarkdown` / `stringifyMarkdown` / `toBacklog` / `fromBacklog` / `createContext`
- Produces: `convert(source: string, from: Format, to: Format): ConvertResult`（既存シグネチャのまま）

- [ ] **Step 1: 失敗するテストを書く**

`packages/converter/test/convert.test.ts` の内容を次に置き換える:

```ts
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { convert } from '../src/index.js'

describe('convert', () => {
  it('同一記法への変換は原文をそのまま返し、警告を出さない', () => {
    const result = convert('# 見出し', 'markdown', 'markdown')

    expect(result.output).toBe('# 見出し')
    expect(result.warnings).toEqual([])
  })

  it('Markdown から Backlog 記法へ変換する', () => {
    const result = convert('# 見出し\n', 'markdown', 'backlog')

    expect(result.output).toBe('* 見出し\n')
    expect(result.warnings).toEqual([])
  })

  it('Backlog 記法から Markdown へ変換する', () => {
    const result = convert('* 見出し\n', 'backlog', 'markdown')

    expect(result.output).toBe('# 見出し\n')
    expect(result.warnings).toEqual([])
  })

  it('空入力は空出力・警告なしを返す', () => {
    expect(convert('', 'markdown', 'backlog')).toEqual({ output: '', warnings: [] })
    expect(convert('', 'backlog', 'markdown')).toEqual({ output: '', warnings: [] })
  })

  it('変換不能要素は原文を残して警告する', () => {
    const result = convert('---\n', 'markdown', 'backlog')

    expect(result.output).toContain('---')
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]?.line).toBe(1)
  })
})

describe('convert の頑健性', () => {
  it('任意の入力で例外を投げない', () => {
    fc.assert(
      fc.property(fc.string(), fc.constantFrom('markdown' as const, 'backlog' as const), (source, from) => {
        const to = from === 'markdown' ? ('backlog' as const) : ('markdown' as const)
        convert(source, from, to)
        return true
      }),
    )
  })
})
```

`packages/converter/test/robustness.property.test.ts`:

```ts
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { convert } from '../src/index.js'

/** Markdown / Backlog どちらでも意味を持つ記号を含む、荒い入力の生成器 */
const messyLine = fc.stringOf(
  fc.constantFrom('a', 'あ', '*', '-', '+', '>', '{', '}', '#', '[', ']', '|', ' ', '\\'),
  { maxLength: 24 },
)
const messySource = fc.array(messyLine, { maxLength: 12 }).map((lines) => lines.join('\n'))

describe('頑健性の性質', () => {
  it('非空入力なら output も非空になる（黙って落とさない）', () => {
    fc.assert(
      fc.property(messySource, (source) => {
        fc.pre(source.trim() !== '')

        const toBacklog = convert(source, 'markdown', 'backlog')
        const toMarkdown = convert(source, 'backlog', 'markdown')

        expect(toBacklog.output.trim()).not.toBe('')
        expect(toMarkdown.output.trim()).not.toBe('')
      }),
    )
  })

  it('警告の行番号は 1 以上、かつ元テキストの行数以内である', () => {
    fc.assert(
      fc.property(messySource, (source) => {
        const lineCount = source.split('\n').length

        for (const direction of ['markdown', 'backlog'] as const) {
          const to = direction === 'markdown' ? ('backlog' as const) : ('markdown' as const)
          for (const warning of convert(source, direction, to).warnings) {
            expect(warning.line).toBeGreaterThanOrEqual(1)
            expect(warning.line).toBeLessThanOrEqual(lineCount)
          }
        }
      }),
    )
  })
})
```

- [ ] **Step 2: 失敗を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/convert.test.ts test/robustness.property.test.ts`
Expected: FAIL（ダミー実装が原文をそのまま返すため `* 見出し` にならない）

- [ ] **Step 3: convert を実装する**

`packages/converter/src/convert.ts` の内容を次に置き換える:

```ts
import { fromBacklog } from './backlog/parse/index.js'
import { toBacklog } from './backlog/serialize/index.js'
import { createContext } from './context.js'
import { parseMarkdown } from './markdown/parse.js'
import { stringifyMarkdown } from './markdown/stringify.js'
import type { ConvertResult, Format } from './types.js'

/**
 * Markdown / Backlog記法 を双方向に変換する。SPEC 2.4
 *
 * 変換不能な要素は黙って落とさず、原文を output に残して warnings に記録する。
 * 例外は投げない。
 */
export function convert(source: string, from: Format, to: Format): ConvertResult {
  if (from === to) {
    return { output: source, warnings: [] }
  }

  const ctx = createContext(source)

  if (from === 'markdown') {
    return { output: toBacklog(parseMarkdown(source), ctx), warnings: ctx.warnings }
  }

  const root = fromBacklog(source, ctx)
  const output = root.children.length === 0 ? '' : stringifyMarkdown(root)
  return { output, warnings: ctx.warnings }
}
```

- [ ] **Step 4: 通ることを確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run`
Expected: PASS（全ファイル）

- [ ] **Step 5: 3コマンドで検収する**

Run: `pnpm lint && pnpm typecheck && pnpm test`
Expected: すべて成功

- [ ] **Step 6: コミットする**

```bash
git add packages/converter/src/convert.ts packages/converter/test
git commit -m "feat(converter): convert をシリアライザ・パーサに結線する"
```

---

### Task 12: ラウンドトリップ性質テスト

**Files:**
- Create: `packages/converter/test/support/mdast-arbitrary.ts`
- Create: `packages/converter/test/support/simplify.ts`
- Create: `packages/converter/test/roundtrip.property.test.ts`

**Interfaces:**
- Consumes: `toBacklog` / `fromBacklog` / `createContext`
- Produces: `blockArbitrary`（fast-check の mdast 生成器）/ `simplify(root: Root): unknown`

- [ ] **Step 1: 比較用の正規化を書く**

`packages/converter/test/support/simplify.ts`:

```ts
import type { Root, RootContent } from 'mdast'

/**
 * position や spread など、変換で保存する必要のない情報を落として比較可能にする。
 * ラウンドトリップはテキストではなく mdast 構造の一致で判定する（SPEC 5章1）。
 */
export function simplify(root: Root): unknown {
  return root.children.map(simplifyNode)
}

function simplifyNode(node: RootContent): unknown {
  switch (node.type) {
    case 'heading':
      return { type: 'heading', depth: node.depth, text: textOf(node.children) }
    case 'paragraph':
      return { type: 'paragraph', text: textOf(node.children) }
    case 'code':
      return { type: 'code', lang: node.lang ?? null, value: node.value }
    case 'list':
      return {
        type: 'list',
        ordered: node.ordered === true,
        children: node.children.map((item) => ({
          checked: item.checked ?? null,
          children: item.children.map(simplifyNode),
        })),
      }
    case 'blockquote':
      return { type: 'blockquote', children: node.children.map(simplifyNode) }
    default:
      return { type: node.type }
  }
}

function textOf(children: { type: string; value?: string }[]): string {
  return children.map((child) => child.value ?? '').join('')
}
```

- [ ] **Step 2: mdast 生成器を書く**

`packages/converter/test/support/mdast-arbitrary.ts`:

```ts
import fc from 'fast-check'
import type { Blockquote, Code, Heading, List, Paragraph, RootContent } from 'mdast'

/**
 * 第1段の対象要素のみを生成する。
 * - テキストは Markdown / Backlog どちらでも特別な意味を持たない文字に限定する。
 *   記号（* - + > { }）はインライン記法または行頭記法として再解釈されうるため含めない。
 *   空白も、行末の連続空白が強制改行として解釈されるため含めない
 *   （インライン記法の変換は第2段のスコープ）
 * - 水平線は Backlog 側に対応記法がなく非可逆のため生成しない（設計 5.2）
 * - コードブロックの言語は Backlog が保持できる java / cs と指定なしに限定する
 */
const safeText = fc.stringOf(
  fc.constantFrom('a', 'b', 'c', 'x', 'y', 'z', 'あ', 'い', 'う'),
  { minLength: 1, maxLength: 16 },
)

const heading: fc.Arbitrary<Heading> = fc
  .tuple(fc.integer({ min: 1, max: 6 }), safeText)
  .map(([depth, value]) => ({
    type: 'heading',
    depth: depth as Heading['depth'],
    children: [{ type: 'text', value }],
  }))

const paragraph: fc.Arbitrary<Paragraph> = safeText.map((value) => ({
  type: 'paragraph',
  children: [{ type: 'text', value }],
}))

const code: fc.Arbitrary<Code> = fc
  .tuple(fc.constantFrom<string | null>(null, 'java', 'cs'), safeText)
  .map(([lang, value]) => ({ type: 'code', lang, meta: null, value }))

const blockquote: fc.Arbitrary<Blockquote> = fc
  .array(paragraph, { minLength: 1, maxLength: 2 })
  .map((children) => ({ type: 'blockquote', children }))

function listOfDepth(depth: number): fc.Arbitrary<List> {
  const item = fc
    .tuple(paragraph, fc.constantFrom<boolean | null>(null, true, false))
    .map(([content, checked]) => ({
      type: 'listItem' as const,
      checked,
      spread: false,
      children: [content],
    }))

  const nestedItem =
    depth <= 1
      ? item
      : fc.tuple(item, listOfDepth(depth - 1)).map(([base, nested]) => ({
          ...base,
          children: [...base.children, nested],
        }))

  return fc
    .tuple(fc.boolean(), fc.array(nestedItem, { minLength: 1, maxLength: 3 }))
    .map(([ordered, children]) => ({
      type: 'list',
      ordered,
      start: ordered ? 1 : null,
      spread: false,
      children,
    }))
}

export const blockArbitrary: fc.Arbitrary<RootContent> = fc.oneof(
  heading,
  paragraph,
  code,
  blockquote,
  listOfDepth(3),
)
```

> 注: チェックボックスの有無は同一リスト内で混在しうるが、mdast 上も Backlog 記法上も項目単位の属性であり、往復で保存される。

- [ ] **Step 3: 失敗するテストを書く**

`packages/converter/test/roundtrip.property.test.ts`:

```ts
import fc from 'fast-check'
import type { Root } from 'mdast'
import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../src/backlog/parse/index.js'
import { toBacklog } from '../src/backlog/serialize/index.js'
import { createContext } from '../src/context.js'
import { blockArbitrary } from './support/mdast-arbitrary.js'
import { simplify } from './support/simplify.js'

describe('ラウンドトリップの性質（mdast 起点）', () => {
  it('mdast → Backlog → mdast で構造が一致する', () => {
    fc.assert(
      fc.property(fc.array(blockArbitrary, { minLength: 1, maxLength: 5 }), (children) => {
        const original: Root = { type: 'root', children }

        const serializeCtx = createContext('')
        const backlog = toBacklog(original, serializeCtx)

        const parseCtx = createContext(backlog)
        const restored = fromBacklog(backlog, parseCtx)

        expect(simplify(restored)).toEqual(simplify(original))
        expect(serializeCtx.warnings).toEqual([])
        expect(parseCtx.warnings).toEqual([])
      }),
      { numRuns: 300 },
    )
  })
})
```

- [ ] **Step 4: 実行して差分を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/roundtrip.property.test.ts`
Expected: 失敗する場合、fast-check が最小の反例を出力する。反例ごとに次の順で切り分ける。

1. `toBacklog` の出力が `syntax-mapping.md` の記法どおりか
2. 記法が正しければ、対応するマッチャ（`src/backlog/parse/matchers/`）の判定順・正規表現を修正する
3. どちらも正しく、なお往復しない場合は非可逆な組み合わせであるため、`blockArbitrary` の生成対象から除外し、除外理由をコメントに明記する（推測で実装を変えない）

- [ ] **Step 5: PASS まで修正する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/roundtrip.property.test.ts`
Expected: PASS（1 test / 300 runs）

- [ ] **Step 6: コミットする**

```bash
git add packages/converter/test
git commit -m "test(converter): mdast 起点のラウンドトリップ性質テストを追加する"
```

---

### Task 13: ゴールデンフィクスチャの仕組み

**Files:**
- Create: `packages/converter/test/fixtures/provisional/heading.md` / `.backlog`
- Create: `packages/converter/test/fixtures/provisional/list.md` / `.backlog`
- Create: `packages/converter/test/fixtures/provisional/code.md` / `.backlog`
- Create: `packages/converter/test/fixtures/provisional/blockquote.md` / `.backlog`
- Create: `packages/converter/test/fixtures/provisional/README.md`
- Create: `packages/converter/test/fixtures/golden/README.md`
- Create: `packages/converter/test/support/fixtures.ts`
- Create: `packages/converter/test/golden.test.ts`

**Interfaces:**
- Consumes: `convert`
- Produces: `loadFixtures(set: 'provisional' | 'golden'): FixturePair[]`

- [ ] **Step 1: フィクスチャの出典を明記する**

`packages/converter/test/fixtures/provisional/README.md`:

```markdown
# 暫定フィクスチャ

出典: Backlog ヘルプセンター「テキスト整形ルール（Backlog記法）」および docs/syntax-mapping.md（公式ヘルプベース）。

**実機で確認したものではない。** Phase 0 の実機検証で入出力ペアが得られたら `../golden/` へ移動して昇格させる。
`<name>.md` と `<name>.backlog` のペアは双方向で一致することを期待する。非可逆な要素（水平線・目次・
ネスト引用）はここに置かず、単体テストで扱う。
```

`packages/converter/test/fixtures/golden/README.md`:

```markdown
# ゴールデンフィクスチャ（実機由来）

Backlog 実機（無料スペース）で入力し、レンダリング結果を確認した入出力ペアのみを置く。
推測に基づくペアを置いてはならない。Phase 0 完了までは空である。

`<name>.md` と `<name>.backlog` のペアは双方向で一致することを期待する。
```

- [ ] **Step 2: フィクスチャ本体を作る**

`packages/converter/test/fixtures/provisional/heading.md`:

```markdown
# 見出し1

## 見出し2

### 見出し3
```

`packages/converter/test/fixtures/provisional/heading.backlog`:

```
* 見出し1

** 見出し2

*** 見出し3
```

`packages/converter/test/fixtures/provisional/list.md`:

```markdown
- 項目1
  - 項目1-1
- 項目2
```

`packages/converter/test/fixtures/provisional/list.backlog`:

```
- 項目1
-- 項目1-1
- 項目2
```

`packages/converter/test/fixtures/provisional/code.md`:

````markdown
```java
int a = 1;
```
````

`packages/converter/test/fixtures/provisional/code.backlog`:

```
{code:java}
int a = 1;
{/code}
```

`packages/converter/test/fixtures/provisional/blockquote.md`:

```markdown
> 引用文
```

`packages/converter/test/fixtures/provisional/blockquote.backlog`:

```
> 引用文
```

- [ ] **Step 3: ローダとテストを書く**

`packages/converter/test/support/fixtures.ts`:

```ts
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export interface FixturePair {
  name: string
  markdown: string
  backlog: string
}

/** provisional / golden を同じ仕組みで読む。golden が空でもテストは成立する */
export function loadFixtures(set: 'provisional' | 'golden'): FixturePair[] {
  const dir = join(import.meta.dirname, '..', 'fixtures', set)
  return readdirSync(dir)
    .filter((file) => file.endsWith('.md') && file !== 'README.md')
    .sort()
    .map((file) => {
      const name = file.slice(0, -'.md'.length)
      return {
        name,
        markdown: readFileSync(join(dir, file), 'utf8'),
        backlog: readFileSync(join(dir, `${name}.backlog`), 'utf8'),
      }
    })
}
```

`packages/converter/test/golden.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { convert } from '../src/index.js'
import { loadFixtures } from './support/fixtures.js'

describe('フィクスチャの読み込み', () => {
  it('provisional セットを1件以上読み込む', () => {
    // ローダのパスを間違えると 0 件になり、以降のテストが「存在しないまま緑」になるため
    expect(loadFixtures('provisional').length).toBeGreaterThan(0)
  })
})

for (const set of ['provisional', 'golden'] as const) {
  const fixtures = loadFixtures(set)

  describe(`ゴールデンテスト (${set}): ${fixtures.length} 件`, () => {
    for (const fixture of fixtures) {
      it(`${fixture.name}: markdown → backlog`, () => {
        const result = convert(fixture.markdown, 'markdown', 'backlog')

        expect(result.output).toBe(fixture.backlog)
        expect(result.warnings).toEqual([])
      })

      it(`${fixture.name}: backlog → markdown`, () => {
        const result = convert(fixture.backlog, 'backlog', 'markdown')

        expect(result.output).toBe(fixture.markdown)
        expect(result.warnings).toEqual([])
      })
    }
  })
}
```

- [ ] **Step 4: 実行して PASS を確認する**

Run: `pnpm --filter @mdconv/converter exec vitest run test/golden.test.ts`
Expected: PASS（読み込み 1 件 + provisional 8 件 = 9 tests。golden は空のためテストが生成されない）

FAIL した場合は、**フィクスチャ側が `syntax-mapping.md` と食い違っていないかを先に確認する**。食い違っていなければ実装を直す。フィクスチャの期待値を実装に合わせて書き換えてよいのは、`syntax-mapping.md` と一致していることを確認できた場合に限る。

- [ ] **Step 5: 3コマンドで最終検収する**

Run: `pnpm lint && pnpm typecheck && pnpm test`
Expected: すべて成功

- [ ] **Step 6: コミットする**

```bash
git add packages/converter/test
git commit -m "test(converter): ゴールデンフィクスチャの仕組みを追加する"
```

---

## 完了条件（設計 8章の対応）

| 設計の完了条件 | 対応タスク |
|---|---|
| 3コマンドが通る | Task 11 Step 5 / Task 13 Step 6 |
| 変換規則表の全行に暫定フィクスチャまたは単体テストが存在する | Task 3〜6（md→blg）/ Task 7〜10（blg→md）/ Task 13 |
| ラウンドトリップ性質テストが green | Task 12 |
| 頑健性の性質テストが green | Task 11 |
| 5.4 の警告がそれぞれ発火することをテストで確認できる | `orderedListStart`: Task 5 / `codeLanguage`: Task 4 / `nestedBlockquote`: Task 6・Task 10 / `thematicBreak`: Task 6 / `contents`: Task 8 / `unclosedBlock`: Task 8 / `unsupportedNode`: Task 3 |
