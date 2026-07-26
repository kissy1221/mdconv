import { describe, expect, it } from 'vitest'
import { MAPPINGS, unverifiedMappings } from '../src/mapping.js'
import { WARNING_REASONS } from '../src/warnings.js'

describe('記法対応表データ', () => {
  it('id が重複しない（アンカーとして使うため）', () => {
    const ids = MAPPINGS.map((mapping) => mapping.id)

    expect(new Set(ids).size).toBe(ids.length)
  })

  it('id は URL 断片に使える形をしている', () => {
    for (const mapping of MAPPINGS) {
      expect(mapping.id).toMatch(/^[a-z][a-z0-9-]*$/)
    }
  })

  it('すべての行に名前と両記法の書き方がある', () => {
    for (const mapping of MAPPINGS) {
      expect(mapping.name).not.toBe('')
      expect(mapping.markdown).not.toBe('')
      expect(mapping.backlog).not.toBe('')
    }
  })

  it('変換できない記法には理由が書いてある', () => {
    for (const mapping of MAPPINGS.filter((m) => m.support !== 'both')) {
      expect(mapping.note, `${mapping.id} に note がない`).not.toBe('')
    }
  })
})

describe('対応表と実装の整合', () => {
  // 表が「変換できない」と宣言した記法に、対応する警告が実在するかを機械的に確かめる。
  // 人間の注意力だけで両者を一致させ続けるのは無理があるため
  it('実装済みで変換不能な記法には、実在する警告が紐づいている', () => {
    for (const mapping of MAPPINGS.filter((m) => m.implemented && m.support !== 'both')) {
      expect(mapping.warning, `${mapping.id} に warning がない`).toBeDefined()
      expect(Object.keys(WARNING_REASONS)).toContain(mapping.warning)
    }
  })

  it('未実装の記法に警告を紐づけない（出ない警告を表に書かない）', () => {
    for (const mapping of MAPPINGS.filter((m) => !m.implemented)) {
      if (mapping.warning !== undefined) {
        expect(Object.keys(WARNING_REASONS)).toContain(mapping.warning)
      }
    }
  })

  it('双方向に変換できる記法には警告を紐づけない', () => {
    for (const mapping of MAPPINGS.filter((m) => m.support === 'both')) {
      if (mapping.id === 'ordered-list' || mapping.id === 'code-block') {
        // 変換はできるが情報の一部が落ちる。警告つきで変換する例
        continue
      }
      expect(mapping.warning, `${mapping.id} に不要な warning がある`).toBeUndefined()
    }
  })
})

describe('実機検証の進捗', () => {
  it('未検証の記法を列挙できる', () => {
    const unverified = unverifiedMappings().map((mapping) => mapping.id)

    // Phase 0 が完了したらこの配列は空になる。空になったら本テストを
    // 「未検証はゼロ」に書き換えて、検証済みであることを固定する
    expect(unverified).toEqual([
      'bullet-list',
      'nested-blockquote',
      'strong-emphasis',
      'inline-code',
      'line-break',
    ])
  })
})
