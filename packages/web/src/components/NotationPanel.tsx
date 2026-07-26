import { MAPPINGS, type NotationMapping, type Support } from '@mdconv/converter/mapping'
import { useRef } from 'react'

const SUPPORT_LABEL: Record<Support, string> = {
  both: '双方向',
  oneway: '片方向',
  unsupported: '変換しない',
}

const SUPPORT_STYLE: Record<Support, string> = {
  both: 'bg-md text-sheet border-md',
  oneway: 'bg-sheet text-ink border-ink',
  unsupported: 'bg-signal text-sheet border-signal',
}

function Entry({ mapping }: { mapping: NotationMapping }) {
  return (
    <li className="border-b border-rule px-4 py-3 last:border-b-0">
      <div className="mb-1.5 flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold">{mapping.name}</span>
        <span className={`stamp rounded-full border px-2 py-0.5 ${SUPPORT_STYLE[mapping.support]}`}>
          {SUPPORT_LABEL[mapping.support]}
        </span>
        {mapping.verified ? null : (
          <span className="stamp rounded-full border border-signal px-2 py-0.5 text-signal">
            未検証
          </span>
        )}
      </div>
      <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="text-ink-faint">Markdown</dt>
        <dd className="font-mono break-all">{mapping.markdown}</dd>
        <dt className="text-ink-faint">Backlog記法</dt>
        <dd className="font-mono break-all">{mapping.backlog}</dd>
      </dl>
      {mapping.note === '' ? null : (
        <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{mapping.note}</p>
      )}
    </li>
  )
}

/**
 * 変換画面を離れずに記法を引けるパネル（SPEC 4.2）。
 * dialog 要素を使い、Esc での閉じとフォーカスの閉じ込みをブラウザに任せる。
 */
export function NotationPanel() {
  const dialog = useRef<HTMLDialogElement>(null)

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="stamp rounded-full border border-ink bg-sheet px-2.5 py-1 shadow-pop-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
      >
        記法対応表
      </button>

      <dialog
        ref={dialog}
        aria-label="記法対応表"
        className="m-0 max-h-svh min-h-svh w-full max-w-xl border border-ink bg-sheet p-0 text-ink backdrop:bg-ink/30 sm:ml-auto"
      >
        <div className="flex max-h-svh min-h-svh flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-rule px-4 py-3">
            <h2 className="text-sm font-bold">記法対応表</h2>
            <form method="dialog">
              <button
                type="submit"
                className="stamp rounded-chip border border-ink bg-sheet px-2.5 py-1 shadow-pop-sm transition-all duration-150 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                閉じる
              </button>
            </form>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {(['block', 'inline'] as const).map((category) => (
              <section key={category}>
                <h3 className="stamp sticky top-0 border-b border-rule bg-ground px-4 py-2 text-ink-soft">
                  {category === 'block' ? 'ブロック要素' : '文中の記法'}
                </h3>
                <ul>
                  {MAPPINGS.filter((mapping) => mapping.category === category).map((mapping) => (
                    <Entry key={mapping.id} mapping={mapping} />
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <footer className="border-t border-rule px-4 py-2 text-xs text-ink-faint">
            <a href="/docs/syntax-mapping.html" className="font-bold text-ink underline">
              対応表のページを開く
            </a>
          </footer>
        </div>
      </dialog>
    </>
  )
}
