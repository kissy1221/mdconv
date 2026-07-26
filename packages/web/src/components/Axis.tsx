import type { Format } from '@mdconv/converter'
import { FORMAT_GLYPH, FORMAT_LABEL, FORMAT_VOICE, other } from '../lib/format'

interface AxisProps {
  driver: Format
  onFlip: () => void
}

/**
 * 変換の軸。この製品が何をするのかを記号の対応そのもので示し、
 * 押すと向きが反転して現在の変換結果が編集元にコミットされる（SPEC 2.5）。
 */
export function Axis({ driver, onFlip }: AxisProps) {
  const to = other(driver)

  return (
    <div className="flex shrink-0 items-center justify-center py-2 lg:w-24 lg:py-0">
      <button
        type="button"
        onClick={onFlip}
        title={`${FORMAT_LABEL[to]}を編集元にする`}
        className="flex items-center gap-2 rounded-chip border-2 border-ink bg-sheet px-3 py-2 shadow-pop transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--color-ink)] active:translate-x-1 active:translate-y-1 active:shadow-none"
      >
        <span className="sr-only">変換方向を入れ替えて{FORMAT_LABEL[to]}を編集元にする</span>
        <span
          aria-hidden="true"
          className="font-mono text-lg leading-none font-bold"
          style={{ color: FORMAT_VOICE[driver] }}
        >
          {FORMAT_GLYPH[driver]}
        </span>
        <svg aria-hidden="true" viewBox="0 0 20 12" className="w-5 shrink-0">
          <path
            d="M1 6h15M12 1.5L17 6l-5 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          aria-hidden="true"
          className="font-mono text-lg leading-none font-bold"
          style={{ color: FORMAT_VOICE[to] }}
        >
          {FORMAT_GLYPH[to]}
        </span>
      </button>
    </div>
  )
}
