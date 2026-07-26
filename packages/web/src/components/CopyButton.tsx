import { useCallback, useEffect, useRef, useState } from 'react'

interface CopyButtonProps {
  value: string
  onCopied?: () => void
}

const FEEDBACK_MS = 1800

/** 変換結果のコピー。利用フローの終点（SPEC 4.1 F-3） */
export function CopyButton({ value, onCopied }: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = useCallback(async () => {
    window.clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(value)
      setState('copied')
      onCopied?.()
    } catch {
      setState('failed')
    }
    timer.current = window.setTimeout(() => setState('idle'), FEEDBACK_MS)
  }, [value, onCopied])

  const label =
    state === 'copied' ? 'コピーしました' : state === 'failed' ? 'コピーできません' : 'コピー'

  return (
    <button
      type="button"
      onClick={copy}
      disabled={value.length === 0}
      className="stamp flex items-center gap-1.5 rounded-chip border-2 border-ink bg-sheet px-2.5 py-1 text-ink shadow-pop-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:translate-none disabled:border-rule disabled:text-ink-faint disabled:shadow-none"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5">
        {state === 'copied' ? (
          <path
            d="M3 8.5l3.5 3.5L13 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M5.5 2.5h8v10M2.5 5.5h8v8h-8z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span aria-live="polite">{label}</span>
    </button>
  )
}
