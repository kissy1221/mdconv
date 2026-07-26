import { describe, expect, it } from 'vitest'
import { convert } from '../../src/index.js'

describe('強制改行', () => {
  it('Markdown の行末の強制改行を &br; にする', () => {
    const { output } = convert('前\\\n後\n', 'markdown', 'backlog')

    expect(output).toBe('前&br;後\n')
  })

  it('&br; を Markdown の強制改行にする', () => {
    const { output } = convert('前&br;後\n', 'backlog', 'markdown')

    expect(output).toContain('前')
    expect(output).toContain('後')
    expect(output).not.toContain('&br;')
  })
})

describe('エスケープの付け直し', () => {
  it('地の文の記号が Backlog 側で記法として読まれないようにする', () => {
    const { output } = convert("これは ''記法ではない'' 文字です\n", 'markdown', 'backlog')

    expect(output).toContain("\\'\\'")
  })

  it('エスケープされた記号は記法として読まない', () => {
    const { output } = convert("\\'\\'ただの文字\\'\\'\n", 'backlog', 'markdown')

    expect(output).toContain("''ただの文字''")
  })

  it('記号を含む地の文が往復しても崩れない', () => {
    const source = "これは ''記法ではない'' 文字です\n"
    const backlog = convert(source, 'markdown', 'backlog').output
    const back = convert(backlog, 'backlog', 'markdown').output

    expect(back).toContain("''記法ではない''")
  })
})
