import type { Paragraph } from 'mdast'
import { describe, expect, it } from 'vitest'
import { parseBlocks } from '../../../src/backlog/parse/block.js'
import { createContext } from '../../../src/context.js'

describe('parseBlocks の前進保証', () => {
  it('常に next を進めないマッチャがあっても停止し、行を失わない', () => {
    const ctx = createContext('a\nb\n')
    const lines = ['a', 'b']

    const neverAdvances = (_lines: readonly string[], index: number) => ({
      nodes: [],
      next: index,
    })

    const nodes = parseBlocks(lines, ctx, 1, [neverAdvances])

    // どのマッチャも実質的にマッチしなかった扱いになり、
    // 2行とも保留バッファ経由で1つの段落に確定する（行は失われない）
    expect(nodes).toHaveLength(1)
    expect(nodes[0]?.type).toBe('paragraph')
    expect((nodes[0] as Paragraph).children[0]).toMatchObject({ type: 'text', value: 'a\nb' })
    expect(ctx.line).toBe(2)
  }, 1000)

  it('前進しないマッチャの次に正しく前進するマッチャがあれば、そちらの結果を採用する', () => {
    const ctx = createContext('a\nb\n')
    const lines = ['a', 'b']

    const neverAdvances = (_lines: readonly string[], index: number) => ({
      nodes: [],
      next: index,
    })

    const paragraph = (_lines: readonly string[], index: number) => ({
      nodes: [
        {
          type: 'paragraph',
          children: [{ type: 'text', value: _lines[index] ?? '' }],
        } as Paragraph,
      ],
      next: index + 1,
    })

    const nodes = parseBlocks(lines, ctx, 1, [neverAdvances, paragraph])

    expect(nodes).toHaveLength(2)
    expect(nodes[0]?.type).toBe('paragraph')
    expect(nodes[1]?.type).toBe('paragraph')
  }, 1000)
})
