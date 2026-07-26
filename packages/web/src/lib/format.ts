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

/** その記法を一文字で表す記号。見出しの記法は対応表の1行目でもある */
export const FORMAT_GLYPH: Record<Format, string> = {
  markdown: '#',
  backlog: '*',
}
