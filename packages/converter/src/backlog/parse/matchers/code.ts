import type { Code } from 'mdast'
import { warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'

const CODE_OPEN = /^\{code(?::([^}]*))?\}[ \t]*$/
const CODE_CLOSE = /^\{\/code\}[ \t]*$/

export const matchCodeBlock: BlockMatcher = (lines, index, ctx, baseLine) => {
  const opened = CODE_OPEN.exec(lines[index] ?? '')
  if (opened === null) {
    return null
  }

  const lang = opened[1] ?? ''
  const body: string[] = []
  let cursor = index + 1
  let closed = false

  while (cursor < lines.length) {
    if (CODE_CLOSE.test(lines[cursor] ?? '')) {
      closed = true
      cursor += 1
      break
    }
    body.push(lines[cursor] ?? '')
    cursor += 1
  }

  if (!closed) {
    warn(ctx, WARNING_REASONS.unclosedBlock, lines[index] ?? '', baseLine + index)
  }

  const code: Code = {
    type: 'code',
    lang: lang === '' ? null : lang,
    meta: null,
    value: body.join('\n'),
  }
  return { nodes: [code], next: cursor }
}
