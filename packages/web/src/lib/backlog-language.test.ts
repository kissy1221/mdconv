import { StringStream } from '@codemirror/language'
import { describe, expect, it } from 'vitest'
import { backlogParser } from './backlog-language'

/** 1行を流して、付いたトークン名を集める */
function tokensOf(line: string, state = backlogParser.startState?.(2)): string[] {
  const stream = new StringStream(line, 2, 2)
  const found: string[] = []

  while (!stream.eol()) {
    const before = stream.pos
    const token = backlogParser.token(stream, state as never)
    if (token !== null) {
      found.push(token)
    }
    if (stream.pos === before) {
      stream.next()
    }
    stream.start = stream.pos
  }

  return found
}

describe('Backlog 記法のハイライト', () => {
  it('見出しを見出しとして色付けする', () => {
    expect(tokensOf('** 見出し')).toContain('heading')
  })

  it('リストのマーカーを色付けする', () => {
    expect(tokensOf('-- 項目')).toContain('keyword')
    expect(tokensOf('+ 項目')).toContain('keyword')
  })

  it('引用を色付けする', () => {
    expect(tokensOf('> 引用')).toContain('quote')
  })

  it('囲み記号をそれぞれの意味で色付けする', () => {
    expect(tokensOf("''太字''")).toContain('strong')
    expect(tokensOf("'''斜体'''")).toContain('emphasis')
    expect(tokensOf('%%打ち消し%%')).toContain('strikethrough')
  })

  it('リンクと URL を色付けする', () => {
    expect(tokensOf('[[例>https://example.com]]')).toContain('link')
    expect(tokensOf('https://example.com')).toContain('link')
  })

  it('Backlog にしかない記法をマクロとして色付けする', () => {
    expect(tokensOf('#image(12)')).toContain('meta')
    expect(tokensOf('#contents')).toContain('meta')
  })

  it('エスケープされた記号は記法として色付けしない', () => {
    expect(tokensOf("\\'\\'ただの文字")).not.toContain('strong')
  })

  it('コードブロックの中では記法を色付けしない', () => {
    const state = backlogParser.startState?.(2) as { inCode: boolean }
    tokensOf('{code}', state)

    expect(state.inCode).toBe(true)
    expect(tokensOf("''太字ではない''", state)).not.toContain('strong')
  })
})
