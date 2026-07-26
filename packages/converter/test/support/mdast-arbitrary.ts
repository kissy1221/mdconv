import fc from 'fast-check'
import type {
  Blockquote,
  Code,
  Heading,
  List,
  Paragraph,
  PhrasingContent,
  RootContent,
} from 'mdast'

/**
 * 第1段の対象要素のみを生成する。
 * - テキストは Markdown / Backlog どちらでも特別な意味を持たない文字に限定する。
 *   記号（* - + > { } ' %）はインライン記法または行頭記法として再解釈されうるため含めない。
 *   空白も、行末の連続空白が強制改行として解釈されるため含めない
 * - 囲み記号で表せるインライン記法（太字・斜体・打ち消し）は生成する。入れ子は
 *   Backlog 側の挙動が未検証で警告パススルーになるため生成しない（mapping の strong-emphasis）
 * - 水平線は Backlog 側に対応記法がなく非可逆のため生成しない（設計 5.2）
 * - コードブロックの言語は Backlog が保持できる java / cs と指定なしに限定する
 */
const safeText = fc.string({
  unit: fc.constantFrom('a', 'b', 'c', 'x', 'y', 'z', 'あ', 'い', 'う'),
  minLength: 1,
  maxLength: 16,
})

/** 囲み記号1つ分。入れ子は作らない */
const decorated: fc.Arbitrary<PhrasingContent> = fc
  .tuple(fc.constantFrom('strong', 'emphasis', 'delete') as fc.Arbitrary<'strong'>, safeText)
  .map(([type, value]) => ({ type, children: [{ type: 'text', value }] }))

/**
 * 地の文と囲み記法が交互に並ぶ列。text が隣り合うと往復後に1つへ連結されるため、
 * 必ず間に囲み記法を挟む
 */
const phrasing: fc.Arbitrary<PhrasingContent[]> = fc
  .tuple(safeText, fc.array(fc.tuple(decorated, safeText), { maxLength: 2 }))
  .map(([lead, rest]) => [
    { type: 'text' as const, value: lead },
    ...rest.flatMap(([node, tail]) => [node, { type: 'text' as const, value: tail }]),
  ])

const heading: fc.Arbitrary<Heading> = fc
  .tuple(fc.integer({ min: 1, max: 6 }), phrasing)
  .map(([depth, children]) => ({
    type: 'heading',
    depth: depth as Heading['depth'],
    children,
  }))

const paragraph: fc.Arbitrary<Paragraph> = phrasing.map((children) => ({
  type: 'paragraph',
  children,
}))

// Code values are multi-line to exercise the {code}…{/code} body-accumulation loop
// in src/backlog/parse/matchers/code.ts across multiple lines during round-trip tests.
const codeValue = fc
  .array(safeText, { minLength: 1, maxLength: 3 })
  .map((lines) => lines.join('\n'))

const code: fc.Arbitrary<Code> = fc
  .tuple(fc.constantFrom<string | null>(null, 'java', 'cs'), codeValue)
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
