import { describe, expect, it } from 'vitest'
import { renderPreview } from './preview'

describe('プレビュー', () => {
  it('Markdown を HTML にする', () => {
    expect(renderPreview('# 見出し\n', 'markdown')).toContain('<h1>見出し</h1>')
  })

  it('Backlog 記法は Markdown に直してから描画する', () => {
    expect(renderPreview('* 見出し\n', 'backlog')).toContain('<h1>見出し</h1>')
    expect(renderPreview("''太字''\n", 'backlog')).toContain('<strong>太字</strong>')
  })

  it('生 HTML を除去する（SPEC 7章 S-3）', () => {
    const html = renderPreview(
      '<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">\n',
      'markdown',
    )

    expect(html).not.toContain('<script>')
    expect(html).not.toContain('onerror')
  })

  it('javascript: リンクを除去する（SPEC 7章 S-3）', () => {
    expect(renderPreview('[踏むな](javascript:alert(1))\n', 'markdown')).not.toContain(
      'javascript:alert',
    )
  })

  it('表を描画する', () => {
    expect(renderPreview('| a |\n| --- |\n| 1 |\n', 'markdown')).toContain('<table>')
  })
})
