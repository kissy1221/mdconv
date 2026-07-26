import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { convert } from '../src/index.js'

/** Markdown / Backlog どちらでも意味を持つ記号を含む、荒い入力の生成器 */
const messyLine = fc.string({
  unit: fc.constantFrom('a', 'あ', '*', '-', '+', '>', '{', '}', '#', '[', ']', '|', ' ', '\\'),
  maxLength: 24,
})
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
      { numRuns: 1000 },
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
      { numRuns: 1000 },
    )
  })
})
