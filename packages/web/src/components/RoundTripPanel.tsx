import type { Format } from '@mdconv/converter'
import { useMemo, useRef, useState } from 'react'
import { type DiffKind, roundTrip } from '../lib/diff'
import { FORMAT_LABEL, other } from '../lib/format'

interface RoundTripPanelProps {
  source: string
  driver: Format
  disabled: boolean
}

const MARK: Record<DiffKind, string> = { same: ' ', removed: '−', added: '＋' }

const STYLE: Record<DiffKind, string> = {
  same: 'text-ink-faint',
  removed: 'bg-signal/10 text-ink',
  added: 'bg-md/10 text-ink',
}

/**
 * 原文を相手の記法へ送って戻し、原文と比べる（SPEC 4.3）。
 * 変換の精度を自分から開示するための機能。
 */
export function RoundTripPanel({ source, driver, disabled }: RoundTripPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [result, setResult] = useState<ReturnType<typeof roundTrip> | null>(null)

  // 同じ内容の行が並ぶため、出現順の通し番号を足して一意な key にする
  const rows = useMemo(() => {
    const seen = new Map<string, number>()
    return (result?.diff ?? []).map((line) => {
      const base = `${line.kind}:${line.text}`
      const nth = (seen.get(base) ?? 0) + 1
      seen.set(base, nth)
      return { line, key: `${base}#${nth}` }
    })
  }, [result])

  const open = (): void => {
    setResult(roundTrip(source, driver))
    dialog.current?.showModal()
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={disabled}
        className="stamp rounded-full border border-ink bg-sheet px-2.5 py-1 shadow-pop-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:border-rule disabled:text-ink-faint disabled:shadow-none"
      >
        往復チェック
      </button>

      <dialog
        ref={dialog}
        aria-label="往復チェック"
        className="m-0 max-h-svh min-h-svh w-full max-w-3xl border border-ink bg-sheet p-0 text-ink backdrop:bg-ink/30 sm:ml-auto"
      >
        <div className="flex max-h-svh min-h-svh flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-rule px-4 py-3">
            <div>
              <h2 className="text-sm font-bold">往復チェック</h2>
              <p className="text-xs text-ink-soft">
                {FORMAT_LABEL[driver]} → {FORMAT_LABEL[other(driver)]} → {FORMAT_LABEL[driver]}{' '}
                と戻したものを原文と比べます
              </p>
            </div>
            <form method="dialog">
              <button
                type="submit"
                className="stamp rounded-chip border border-ink bg-sheet px-2.5 py-1 shadow-pop-sm transition-all duration-150 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                閉じる
              </button>
            </form>
          </header>

          {result?.lossless === true ? (
            <p className="px-4 py-4 text-sm text-ink-soft">
              往復しても原文と一致しました。この文書は記法をまたいでも情報が失われません。
            </p>
          ) : (
            <ol className="min-h-0 flex-1 overflow-y-auto py-2 font-mono text-xs">
              {rows.map(({ line, key }) => (
                <li key={key} className={`flex gap-2 px-4 py-0.5 ${STYLE[line.kind]}`}>
                  <span aria-hidden="true" className="w-3 shrink-0 text-center">
                    {MARK[line.kind]}
                  </span>
                  <span className="whitespace-pre-wrap break-all">{line.text || ' '}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </dialog>
    </>
  )
}
