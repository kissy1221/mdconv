import { MAPPINGS } from '@mdconv/converter/mapping'
import { describe, expect, it } from 'vitest'
import { renderDocsPage } from './render-docs'

const html = renderDocsPage()

describe('対応表ページ', () => {
  it('すべての記法を載せる', () => {
    for (const mapping of MAPPINGS) {
      expect(html, `${mapping.id} が出ていない`).toContain(`id="${mapping.id}"`)
      expect(html).toContain(mapping.name)
    }
  })

  it('記法ごとにアンカーを振る（SPEC 8章のロングテール向け）', () => {
    expect(html).toContain('id="code-block"')
    expect(html).toContain('href="#code-block"')
  })

  it('実装者向けの注記は出さない', () => {
    for (const mapping of MAPPINGS) {
      if (mapping.devNote !== undefined) {
        expect(html, `${mapping.id} の devNote が漏れている`).not.toContain(mapping.devNote)
      }
    }
  })

  it('内部の型名や出典メモを出さない', () => {
    expect(html).not.toContain('ConvertResult')
    expect(html).not.toContain('mdast')
    expect(html).not.toContain('SPEC')
  })

  it('未検証の記法にはその印を付ける', () => {
    const hasUnverified = MAPPINGS.some((mapping) => !mapping.verified)

    expect(html.includes('未検証')).toBe(hasUnverified)
  })

  it('記法に含まれる山かっこをエスケープする', () => {
    // `<b>` や `<url>` をそのまま書くとタグとして解釈される
    expect(html).not.toContain('<b> などのタグ')
    expect(html).toContain('&lt;b&gt;')
  })

  it('非公式である旨を載せる（SPEC 9章）', () => {
    expect(html).toContain('株式会社ヌーラボとは無関係の非公式ツール')
  })

  it('変換ツールへ戻る導線がある', () => {
    expect(html).toContain('href="/"')
  })
})

describe('公開URL', () => {
  // Workers の static assets は拡張子なしを正規とし、.html 付きは 307 で転送する。
  // canonical が転送されるURLを指していると SEO 上の評価が分散する
  it('canonical は転送されない正規のパスを指す', () => {
    expect(html).toContain('href="https://mdconv.app/docs/syntax-mapping"')
    expect(html).not.toContain('syntax-mapping.html')
  })
})
