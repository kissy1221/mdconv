import { useCallback, useEffect, useRef, useState } from 'react'

interface ShareButtonProps {
  /** 共有URL を作る。長すぎる場合は withinLimit が false */
  build: () => { url: string; withinLimit: boolean }
  disabled: boolean
}

const FEEDBACK_MS = 2400

/** 共有URL をコピーする（SPEC 4.3） */
export function ShareButton({ build, disabled }: ShareButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'tooLong' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const share = useCallback(async () => {
    window.clearTimeout(timer.current)
    const { url, withinLimit } = build()

    if (!withinLimit) {
      setState('tooLong')
    } else {
      try {
        await navigator.clipboard.writeText(url)
        setState('copied')
      } catch {
        setState('failed')
      }
    }
    timer.current = window.setTimeout(() => setState('idle'), FEEDBACK_MS)
  }, [build])

  const label =
    state === 'copied'
      ? 'リンクをコピーしました'
      : state === 'tooLong'
        ? '長すぎて共有できません'
        : state === 'failed'
          ? 'コピーできません'
          : '共有リンク'

  return (
    <button
      type="button"
      onClick={share}
      disabled={disabled}
      className="stamp rounded-full border border-ink bg-sheet px-2.5 py-1 shadow-pop-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:border-rule disabled:text-ink-faint disabled:shadow-none"
      style={state === 'tooLong' ? { color: 'var(--color-signal)' } : undefined}
    >
      <span aria-live="polite">{label}</span>
    </button>
  )
}
