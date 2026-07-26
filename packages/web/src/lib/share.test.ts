import { describe, expect, it } from 'vitest'
import { buildShareUrl, decodeShare, encodeShare, MAX_URL_LENGTH } from './share'

describe('共有URL', () => {
  it('入力と編集元の記法を往復できる', () => {
    const state = { driver: 'backlog' as const, source: '* 見出し\n\n本文' }

    expect(decodeShare(encodeShare(state))).toEqual(state)
  })

  it('先頭の # が付いていても読める', () => {
    const fragment = `#${encodeShare({ driver: 'markdown', source: 'a' })}`

    expect(decodeShare(fragment)?.source).toBe('a')
  })

  it('圧縮して短くする', () => {
    const source = 'あいうえお\n'.repeat(200)

    expect(encodeShare({ driver: 'markdown', source }).length).toBeLessThan(source.length)
  })

  it('読めないフラグメントは null', () => {
    expect(decodeShare('')).toBeNull()
    expect(decodeShare('#')).toBeNull()
    expect(decodeShare('#9m....')).toBeNull()
    expect(decodeShare('#1x....')).toBeNull()
  })

  it('壊れた本文でも例外にしない', () => {
    expect(() => decodeShare('#1m@@@@@@')).not.toThrow()
  })

  it('既存のフラグメントを置き換える', () => {
    const { url } = buildShareUrl('https://example.com/#old', { driver: 'markdown', source: 'a' })

    expect(url.startsWith('https://example.com/#1m')).toBe(true)
  })

  it('上限を超えたことを判定できる', () => {
    // 同じ文字の繰り返しは圧縮が効きすぎるため、字種の散らばった入力で確かめる
    const varied = Array.from({ length: 120_000 }, (_, index) =>
      String.fromCharCode(0x3040 + ((index * 7919) % 96)),
    ).join('')
    const long = buildShareUrl('https://example.com/', { driver: 'markdown', source: varied })

    expect(long.url.length).toBeGreaterThan(MAX_URL_LENGTH)
    expect(long.withinLimit).toBe(false)
  })

  it('短い入力は上限内', () => {
    expect(
      buildShareUrl('https://example.com/', { driver: 'markdown', source: 'a' }).withinLimit,
    ).toBe(true)
  })
})
