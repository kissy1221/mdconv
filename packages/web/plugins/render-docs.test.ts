import { describe, expect, it } from 'vitest'
import { countUnverified, renderDocsPage } from './render-docs'

describe('renderDocsPage', () => {
  it('見出しに id を振る（記法別アンカーのため。SPEC 8章）', () => {
    const html = renderDocsPage('## ブロック要素\n')

    expect(html).toContain('id="ブロック要素"')
    expect(html).not.toContain('user-content-')
  })

  it('GFM の表を変換する', () => {
    const html = renderDocsPage('| a | b |\n| --- | --- |\n| 1 | 2 |\n')

    expect(html).toContain('<table>')
    expect(html).toContain('<th>a</th>')
  })

  it('生 HTML を除去する（SPEC 7章 S-3）', () => {
    const html = renderDocsPage(
      '段落\n\n<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">\n',
    )

    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).not.toContain('onerror')
  })

  it('javascript: リンクを除去する（SPEC 7章 S-3）', () => {
    const html = renderDocsPage('[踏むな](javascript:alert(1))\n')

    expect(html).not.toContain('javascript:alert')
  })

  it('未検証項目があればその件数を冒頭に明示する', () => {
    const html = renderDocsPage('| # | 項目 |\n| --- | --- |\n| V-1 | あ |\n| V-2 | い |\n')

    expect(html).toContain('この表の検証状況')
    expect(html).toContain('2 項目')
    expect(html).toContain('実機で未検証')
  })

  it('未検証項目が無ければ実機確認済みとして書く', () => {
    const html = renderDocsPage('# 対応表\n\n未検証の項目はありません。\n')

    expect(html).toContain('この表の検証状況')
    expect(html).toContain('実機で確認')
    expect(html).not.toContain('実機で未検証')
  })

  it('非公式である旨を載せる（SPEC 9章）', () => {
    expect(renderDocsPage('# 表\n')).toContain('株式会社ヌーラボとは無関係の非公式ツール')
  })
})

describe('countUnverified', () => {
  it('V-n を重複なく数える', () => {
    expect(countUnverified('V-1 と V-2、再掲の V-1')).toBe(2)
  })

  it('V-n が無ければ 0', () => {
    expect(countUnverified('検証項目なし')).toBe(0)
  })
})
