import { describe, expect, it } from 'vitest'
import { renderDocsPage } from './render-docs'
import { slugify } from './row-anchors'

const TABLE = `| 要素 | Markdown | Backlog記法 |
| --- | --- | --- |
| 見出し1〜3 | \`# 見出し\` | \`* 見出し\` |
| コードブロック | フェンス | \`{code}\` |
`

describe('対応表の行アンカー', () => {
  it('行の先頭セルから id を作る', () => {
    const html = renderDocsPage(TABLE)

    expect(html).toContain('id="見出し1〜3"')
    expect(html).toContain('id="コードブロック"')
  })

  it('ヘッダー行にはアンカーを振らない', () => {
    const html = renderDocsPage(TABLE)

    expect(html).not.toContain('id="要素"')
  })

  it('同じ見出しの行が複数あっても id が衝突しない', () => {
    const html = renderDocsPage(`| a | b |
| --- | --- |
| 引用 | 1つ目 |
| 引用 | 2つ目 |
`)

    expect(html).toContain('id="引用"')
    expect(html).toContain('id="引用-2"')
  })
})

describe('slugify', () => {
  // 記号だけを落として語は残す。見出しアンカーを作る rehype-slug と同じ規則にし、
  // 同一ページ内でアンカーの作られ方が揃うようにする
  it('空白を繋ぎ、記号を落とす（括弧内の語は残る）', () => {
    expect(slugify('  番号付き リスト（GFM）  ')).toBe('番号付き-リストgfm')
  })

  it('記号だけなら空文字', () => {
    expect(slugify('（）')).toBe('')
  })
})
