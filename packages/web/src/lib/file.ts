import type { Format } from '@mdconv/converter'

/** 変換結果の保存名。Backlog 記法に決まった拡張子はないため .txt にする */
export function downloadName(format: Format): string {
  return format === 'markdown' ? 'converted.md' : 'converted.txt'
}

/** 受け取れるファイルか。テキストとして読めるものだけを対象にする */
export function isTextFile(file: File): boolean {
  if (file.type.startsWith('text/')) {
    return true
  }
  return /\.(md|markdown|txt|backlog)$/i.test(file.name)
}

/** 変換結果をファイルとして保存する */
export function download(text: string, format: Format): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = downloadName(format)
  anchor.click()

  URL.revokeObjectURL(url)
}
