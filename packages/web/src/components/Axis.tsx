import type { Format } from '@mdconv/converter'
import { FORMAT_LABEL, FORMAT_VOICE, other } from '../lib/format'

interface AxisProps {
  driver: Format
  onFlip: () => void
}

/**
 * 変換の軸。2つのペインの間に立ち、向きを示すと同時に切り替えるコントロールでもある。
 * 押すと現在の変換結果が編集元にコミットされる（SPEC 2.5）。
 */
export function Axis({ driver, onFlip }: AxisProps) {
  const to = other(driver)

  return (
    <div className="relative flex shrink-0 items-center justify-center py-3 lg:w-16 lg:flex-col lg:py-0">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 h-px bg-rule lg:inset-x-auto lg:inset-y-0 lg:left-1/2 lg:h-auto lg:w-px"
      />

      <button
        type="button"
        onClick={onFlip}
        title={`${FORMAT_LABEL[to]}を編集元にする`}
        className="relative flex size-11 items-center justify-center rounded-full border border-rule bg-sheet transition-transform duration-300 ease-out hover:-translate-y-0.5 lg:hover:translate-x-0.5 lg:hover:translate-y-0"
      >
        <span className="sr-only">変換方向を入れ替えて{FORMAT_LABEL[to]}を編集元にする</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5 transition-transform duration-300 ease-out lg:rotate-90"
          style={{
            transform: driver === 'markdown' ? undefined : 'rotate(180deg)',
            color: FORMAT_VOICE[driver],
          }}
        >
          <path
            d="M4 12h15M13 6l6 6-6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
          />
        </svg>
      </button>
    </div>
  )
}
