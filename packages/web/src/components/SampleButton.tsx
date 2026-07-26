interface SampleButtonProps {
  onInsert: () => void
}

/** 空のエディタに何を入れればよいかを示す（SPEC 4.2） */
export function SampleButton({ onInsert }: SampleButtonProps) {
  return (
    <button
      type="button"
      onClick={onInsert}
      className="stamp flex items-center gap-1.5 rounded-chip border border-ink bg-sheet px-2.5 py-1 text-ink shadow-pop-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5">
        <path
          d="M8 3v10M3 8h10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      サンプルを入れる
    </button>
  )
}
