import type { Format } from '@mdconv/converter'
import { download } from '../lib/file'

interface DownloadButtonProps {
  value: string
  format: Format
}

/** 変換結果をファイルとして保存する（SPEC 4.3） */
export function DownloadButton({ value, format }: DownloadButtonProps) {
  return (
    <button
      type="button"
      onClick={() => download(value, format)}
      disabled={value.length === 0}
      className="stamp rounded-chip border border-ink bg-sheet px-2.5 py-1 text-ink shadow-pop-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:border-rule disabled:text-ink-faint disabled:shadow-none"
    >
      保存
    </button>
  )
}
