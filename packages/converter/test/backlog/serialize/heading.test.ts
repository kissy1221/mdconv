import { describe, expect, it } from 'vitest'
import { toBacklog } from '../../../src/backlog/serialize/index.js'
import { createContext } from '../../../src/context.js'
import { parseMarkdown } from '../../../src/markdown/parse.js'

function serialize(markdown: string) {
  const ctx = createContext(markdown)
  return { output: toBacklog(parseMarkdown(markdown), ctx), warnings: ctx.warnings }
}

describe('見出しと段落のシリアライズ', () => {
  it('レベル1〜6の見出しをアスタリスクに変換する', () => {
    const { output } = serialize('# a\n\n## b\n\n###### f\n')

    expect(output).toBe('* a\n\n** b\n\n****** f\n')
  })

  it('Setext 見出しも ATX 相当として出力する', () => {
    const { output } = serialize('a\n=\n')

    expect(output).toBe('* a\n')
  })

  it('段落はそのまま出力する', () => {
    const { output } = serialize('あいう\n')

    expect(output).toBe('あいう\n')
  })

  it('段落内のインライン記法を Backlog の囲み記号に変換する', () => {
    const { output, warnings } = serialize('**bold** text\n')

    expect(output).toBe("''bold'' text\n")
    expect(warnings).toEqual([])
  })

  it('未実装のインライン記法は Markdown のまま残す', () => {
    const { output } = serialize('`code` は未対応\n')

    expect(output).toContain('`code`')
  })

  it('リンクを Backlog 記法に変換する', () => {
    const { output } = serialize('[例](https://example.com)\n')

    expect(output).toBe('[[例>https://example.com]]\n')
  })

  it('ブロックの区切りに空行を挟む', () => {
    const { output } = serialize('# a\n\nb\n')

    expect(output).toBe('* a\n\nb\n')
  })
})
