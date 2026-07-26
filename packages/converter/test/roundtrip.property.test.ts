import fc from 'fast-check'
import type { Root } from 'mdast'
import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../src/backlog/parse/index.js'
import { toBacklog } from '../src/backlog/serialize/index.js'
import { createContext } from '../src/context.js'
import { blockArbitrary } from './support/mdast-arbitrary.js'
import { simplify } from './support/simplify.js'

describe('ラウンドトリップの性質（mdast 起点）', () => {
  it('mdast → Backlog → mdast で構造が一致する', () => {
    fc.assert(
      fc.property(fc.array(blockArbitrary, { minLength: 1, maxLength: 5 }), (children) => {
        const original: Root = { type: 'root', children }

        const serializeCtx = createContext('')
        const backlog = toBacklog(original, serializeCtx)

        const parseCtx = createContext(backlog)
        const restored = fromBacklog(backlog, parseCtx)

        expect(simplify(restored)).toEqual(simplify(original))
        expect(serializeCtx.warnings).toEqual([])
        expect(parseCtx.warnings).toEqual([])
      }),
      { numRuns: 300 },
    )
  })
})
