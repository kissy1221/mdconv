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
