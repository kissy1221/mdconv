import type { ConvertWarning, Format } from '@mdconv/converter'
import { useMemo } from 'react'
import { FORMAT_LABEL } from '../lib/format'

interface ApparatusProps {
  warnings: ConvertWarning[]
  /** 警告の行番号が指す側。編集元の記法 */
  driver: Format
  /** 入力が空。警告ゼロでも「すべて変換できた」とは言えない状態 */
  sourceEmpty: boolean
  onJump: (line: number) => void
}

/**
 * 変換できなかったものの一覧。この製品の差別化は「隠さないこと」なので、
 * 隅に追いやらず常設の装置として置く（SPEC 1.4 / 4.1 F-2）。
 */
export function Apparatus({ warnings, driver, sourceEmpty, onJump }: ApparatusProps) {
  // 同じ行に同じ理由の警告が複数出ることは許容されている（設計6章）ため、
  // 出現順で通し番号を付けて一意なキーにする
  const rows = useMemo(() => {
    const seen = new Map<string, number>()
    return warnings.map((warning) => {
      const base = `${warning.line}:${warning.reason}`
      const nth = (seen.get(base) ?? 0) + 1
      seen.set(base, nth)
      return { warning, key: `${base}#${nth}` }
    })
  }, [warnings])

  return (
    <section
      aria-label="変換警告"
      className="flex max-h-64 min-h-0 flex-col overflow-hidden rounded-card border border-ink bg-sheet"
    >
      <header className="flex items-center gap-2.5 border-b border-rule px-3 py-2">
        <span
          className="flex size-7 items-center justify-center rounded-md border border-ink font-mono text-sm font-bold tabular-nums"
          style={{
            backgroundColor: warnings.length > 0 ? 'var(--color-signal)' : 'var(--color-sheet)',
            color: warnings.length > 0 ? 'var(--color-sheet)' : 'var(--color-ink-faint)',
          }}
        >
          {warnings.length}
        </span>
        <span className="text-sm font-bold">変換警告</span>
        <span className="stamp ml-auto text-ink-faint">{FORMAT_LABEL[driver]}の行番号</span>
      </header>

      {warnings.length === 0 ? (
        <p className="px-3 py-4 text-sm text-ink-soft">
          {sourceEmpty
            ? '変換できなかった箇所は、ここに一覧で表示されます。'
            : '変換できなかった箇所はありません。'}
        </p>
      ) : (
        <ul className="min-h-0 divide-y divide-rule overflow-y-auto">
          {rows.map(({ warning, key }) => (
            <li key={key}>
              <button
                type="button"
                onClick={() => onJump(warning.line)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-ground"
              >
                <span
                  className="stamp shrink-0 rounded-full border border-ink px-2 py-0.5 tabular-nums"
                  style={{ backgroundColor: 'var(--color-signal)', color: 'var(--color-sheet)' }}
                >
                  L{warning.line}
                </span>
                <span className="min-w-0 flex-1 text-sm leading-relaxed text-ink">
                  {warning.reason}
                </span>
                <code
                  className="hidden max-w-[16rem] shrink-0 truncate font-mono text-xs text-ink-faint lg:block"
                  title={warning.source}
                >
                  {warning.source.split('\n')[0]}
                </code>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
