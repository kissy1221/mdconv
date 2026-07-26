import type { Format } from '@mdconv/converter'

/** 反対側の記法。SPEC 2.5 の other(driver) */
export function other(format: Format): Format {
  return format === 'markdown' ? 'backlog' : 'markdown'
}

export const FORMAT_LABEL: Record<Format, string> = {
  markdown: 'Markdown',
  backlog: 'Backlog記法',
}

/** 2つの記法は2つの声。どちらが話しているかを色で示す */
export const FORMAT_VOICE: Record<Format, string> = {
  markdown: 'var(--color-md)',
  backlog: 'var(--color-blg)',
}
