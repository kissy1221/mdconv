interface PreviewToggleProps {
  showPreview: boolean
  onToggle: () => void
}

/** 変換結果の見せ方を、記法そのものと描画結果で切り替える（SPEC 4.2） */
export function PreviewToggle({ showPreview, onToggle }: PreviewToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={showPreview}
      className="stamp rounded-chip border border-ink bg-sheet px-2.5 py-1 text-ink shadow-pop-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
    >
      {showPreview ? '記法を見る' : 'プレビュー'}
    </button>
  )
}
