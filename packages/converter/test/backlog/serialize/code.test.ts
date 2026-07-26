import { describe, expect, it } from 'vitest'
import { toBacklog } from '../../../src/backlog/serialize/index.js'
import { createContext } from '../../../src/context.js'
import { parseMarkdown } from '../../../src/markdown/parse.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function serialize(markdown: string) {
  const ctx = createContext(markdown)
  return { output: toBacklog(parseMarkdown(markdown), ctx), warnings: ctx.warnings }
}

describe('コードブロックのシリアライズ', () => {
  it('java は言語付きで出力する', () => {
    const { output, warnings } = serialize('```java\nint a;\n```\n')

    expect(output).toBe('{code:java}\nint a;\n{/code}\n')
    expect(warnings).toEqual([])
  })

  it('言語指定なしは {code} で出力する', () => {
    const { output, warnings } = serialize('```\nplain\n```\n')

    expect(output).toBe('{code}\nplain\n{/code}\n')
    expect(warnings).toEqual([])
  })

  it('java / cs 以外の言語は情報が落ちるため警告する', () => {
    const { output, warnings } = serialize('```python\nprint(1)\n```\n')

    expect(output).toBe('{code}\nprint(1)\n{/code}\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.codeLanguage)
    // source は該当元テキスト（SPEC 2.4）。失われた言語名は原文の中に見える
    expect(warnings[0]?.source).toBe('```python\nprint(1)\n```')
  })

  it('インデントコードも {code} に変換する', () => {
    const { output } = serialize('    indented\n')

    expect(output).toBe('{code}\nindented\n{/code}\n')
  })
})
