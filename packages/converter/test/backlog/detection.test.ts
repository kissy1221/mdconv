import { describe, expect, it } from 'vitest'
import { convert } from '../../src/index.js'
import { WARNING_REASONS } from '../../src/warnings.js'

describe('Backlog にしかない記法の検出（blg → md）', () => {
  const cases = [
    ['#image(123)', WARNING_REASONS.attachmentReference],
    ['#thumbnail(123)', WARNING_REASONS.attachmentReference],
    ['#attach(design.pdf:123)', WARNING_REASONS.attachmentReference],
    ['#rev(4321)', WARNING_REASONS.backlogOnlyNotation],
    ['&color(red){ 注意 }', WARNING_REASONS.backlogOnlyNotation],
    ['[[BLG-87]]', WARNING_REASONS.backlogOnlyNotation],
  ] as const

  for (const [notation, reason] of cases) {
    it(`${notation} を原文のまま残して警告する`, () => {
      const { output, warnings } = convert(`前 ${notation} 後\n`, 'backlog', 'markdown')

      // Markdown 側で記号として解釈されないよう remark がエスケープを付け直す。
      // 表示される文字列は変わらないため、比較はエスケープを外して行う
      expect(output.replace(/\\/g, '')).toContain(notation)
      expect(warnings.map((w) => w.reason)).toContain(reason)
      expect(warnings[0]?.line).toBe(1)
    })
  }

  it('複数行のどの行で見つかったかを行番号で示す', () => {
    const { warnings } = convert('一行目\n二行目 #rev(1)\n', 'backlog', 'markdown')

    expect(warnings[0]?.line).toBe(2)
  })
})

describe('Markdown にしかない記法の検出（md → blg）', () => {
  it('URL 指定の画像を原文のまま残して警告する', () => {
    const { output, warnings } = convert(
      '![図](https://example.com/a.png)\n',
      'markdown',
      'backlog',
    )

    expect(output).toContain('![図](https://example.com/a.png)')
    expect(warnings.map((w) => w.reason)).toContain(WARNING_REASONS.imageUrl)
  })

  it('文中の HTML を原文のまま残して警告する', () => {
    const { output, warnings } = convert('これは <b>強調</b> です\n', 'markdown', 'backlog')

    expect(output).toContain('<b>')
    expect(warnings.map((w) => w.reason)).toContain(WARNING_REASONS.inlineHtml)
  })
})
