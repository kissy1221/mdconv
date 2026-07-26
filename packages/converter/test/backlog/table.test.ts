import { describe, expect, it } from 'vitest'
import { convert } from '../../src/index.js'
import { WARNING_REASONS } from '../../src/warnings.js'

describe('表（md → blg）', () => {
  it('先頭行に h を付けてヘッダーを示す', () => {
    const { output, warnings } = convert(
      '| a | b |\n| --- | --- |\n| 1 | 2 |\n',
      'markdown',
      'backlog',
    )

    expect(output).toBe('|a|b|h\n|1|2|\n')
    expect(warnings).toEqual([])
  })

  it('列そろえは失われるため警告する', () => {
    const { warnings } = convert('| a |\n| :-: |\n| 1 |\n', 'markdown', 'backlog')

    expect(warnings.map((w) => w.reason)).toContain(WARNING_REASONS.tableAlignment)
  })
})

describe('表（blg → md）', () => {
  it('h 付きの先頭行をヘッダーにする', () => {
    const { output, warnings } = convert('|a|b|h\n|1|2|\n', 'backlog', 'markdown')

    expect(output).toContain('| a | b |')
    expect(output).toContain('| 1 | 2 |')
    expect(warnings).toEqual([])
  })

  it('~ で始まるセルだけの行もヘッダーとして読む', () => {
    const { output, warnings } = convert('|~a|~b|\n|1|2|\n', 'backlog', 'markdown')

    expect(output).toContain('| a | b |')
    expect(warnings).toEqual([])
  })

  it('ヘッダーが先頭以外にあると表現できないため警告する', () => {
    const { warnings } = convert('|1|2|\n|a|b|h\n', 'backlog', 'markdown')

    expect(warnings.map((w) => w.reason)).toContain(WARNING_REASONS.tableHeader)
  })

  it('ヘッダー指定がなければ先頭行をヘッダーとして警告する', () => {
    const { output, warnings } = convert('|1|2|\n|3|4|\n', 'backlog', 'markdown')

    expect(output).toContain('| 1 | 2 |')
    expect(warnings.map((w) => w.reason)).toContain(WARNING_REASONS.tableHeader)
  })

  it('セル内のインライン記法も変換する', () => {
    const { output } = convert("|''太字''|h\n|a|\n", 'backlog', 'markdown')

    expect(output).toContain('**太字**')
  })
})
