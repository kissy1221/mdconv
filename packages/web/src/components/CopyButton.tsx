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
      className="stamp flex items-center gap-1.5 border border-ink bg-ink px-2.5 py-1 text-sheet transition-colors hover:bg-ink-soft hover:border-ink-soft disabled:border-rule disabled:bg-transparent disabled:text-ink-faint"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5">
        {state === 'copied' ? (
          <path
            d="M3 8.5l3.5 3.5L13 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="square"
          />
        ) : (
          <path
            d="M5.5 2.5h8v10M2.5 5.5h8v8h-8z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="square"
          />
        )}
      </svg>
      <span aria-live="polite">{label}</span>
    </button>
  )
}
