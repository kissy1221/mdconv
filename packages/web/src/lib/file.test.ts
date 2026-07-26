import { describe, expect, it } from 'vitest'
import { downloadName, isTextFile } from './file'

describe('保存名', () => {
  it('記法ごとに拡張子を変える', () => {
    expect(downloadName('markdown')).toBe('converted.md')
    expect(downloadName('backlog')).toBe('converted.txt')
  })
})

describe('受け取れるファイルの判定', () => {
  const file = (name: string, type = ''): File => new File(['a'], name, { type })

  it('テキストとして読めるものを受け取る', () => {
    expect(isTextFile(file('a.md'))).toBe(true)
    expect(isTextFile(file('a.markdown'))).toBe(true)
    expect(isTextFile(file('a.txt'))).toBe(true)
    expect(isTextFile(file('a.backlog'))).toBe(true)
    expect(isTextFile(file('noext', 'text/plain'))).toBe(true)
  })

  it('それ以外は受け取らない', () => {
    expect(isTextFile(file('a.png', 'image/png'))).toBe(false)
    expect(isTextFile(file('a.pdf', 'application/pdf'))).toBe(false)
  })
})
