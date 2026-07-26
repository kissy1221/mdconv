import { describe, expect, it } from 'vitest'
import { diffLines, roundTrip } from './diff'

describe('行差分', () => {
  it('同じなら全行 same', () => {
    expect(diffLines(['a', 'b'], ['a', 'b']).map((line) => line.kind)).toEqual(['same', 'same'])
  })

  it('追加を検出する', () => {
    expect(diffLines(['a'], ['a', 'b']).map((line) => line.kind)).toEqual(['same', 'added'])
  })

  it('削除を検出する', () => {
    expect(diffLines(['a', 'b'], ['a']).map((line) => line.kind)).toEqual(['same', 'removed'])
  })

  it('変更は削除と追加の組で表す', () => {
    const kinds = diffLines(['a', 'b', 'c'], ['a', 'x', 'c']).map((line) => line.kind)

    expect(kinds).toContain('removed')
    expect(kinds).toContain('added')
  })

  it('原文側の行番号を持つ', () => {
    const removed = diffLines(['a', 'b'], ['a']).find((line) => line.kind === 'removed')

    expect(removed?.line).toBe(2)
  })
})

describe('往復チェック', () => {
  it('往復しても変わらない記法は一致する', () => {
    expect(roundTrip('# 見出し\n\n本文\n', 'markdown').lossless).toBe(true)
  })

  it('往復で変わる箇所を差分として示す', () => {
    // 水平線は Backlog に対応記法がないため往復で保たれない
    const result = roundTrip('本文\n\n---\n', 'markdown')

    expect(result.lossless).toBe(false)
    expect(result.diff.some((line) => line.kind !== 'same')).toBe(true)
  })
})
