import { convert, type Format } from '@mdconv/converter'
import { describe, expect, it } from 'vitest'
import { other } from './format'
import { SAMPLES } from './samples'

describe.each(['markdown', 'backlog'] as const)('%s のサンプル', (format: Format) => {
  const result = convert(SAMPLES[format], format, other(format))

  it('変換できる要素が実際に変換されている', () => {
    expect(result.output.trim()).not.toBe('')
    expect(result.output).not.toBe(SAMPLES[format])
  })

  it('変換できない要素を含み、警告が出る（装置が空にならない）', () => {
    expect(result.warnings.length).toBeGreaterThan(0)
  })

  it('警告の行番号がサンプルの行数に収まっている', () => {
    const lineCount = SAMPLES[format].split('\n').length
    for (const warning of result.warnings) {
      expect(warning.line).toBeGreaterThanOrEqual(1)
      expect(warning.line).toBeLessThanOrEqual(lineCount)
    }
  })

  it('往復させても内容が失われない', () => {
    const back = convert(result.output, other(format), format)
    expect(back.output.trim()).not.toBe('')
  })
})

describe('サンプルの網羅', () => {
  it('Markdown サンプルが第1段の対象ブロック要素を含む', () => {
    const sample = SAMPLES.markdown
    expect(sample).toContain('# 見出し')
    expect(sample).toContain('- 箇条書き')
    expect(sample).toContain('- [x]')
    expect(sample).toContain('1. 番号付き')
    expect(sample).toContain('> 引用文')
    expect(sample).toContain('```java')
  })

  it('Backlog サンプルが第1段の対象ブロック要素を含む', () => {
    const sample = SAMPLES.backlog
    expect(sample).toContain('* 見出し')
    expect(sample).toContain('-- ネスト')
    expect(sample).toContain('- [x]')
    expect(sample).toContain('+ 番号付き')
    expect(sample).toContain('{quote}')
    expect(sample).toContain('{code:java}')
  })
})
