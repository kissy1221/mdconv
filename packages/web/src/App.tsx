import { convert } from '@mdconv/converter'
import CodeMirror from '@uiw/react-codemirror'
import { useMemo, useState } from 'react'

/**
 * Phase 2（足場）の骨格。
 * driver 切替コミット・警告リスト・コピーボタン（SPEC 2.5 / 4.1）は Phase 4 で実装する。
 */
export default function App() {
  const [source, setSource] = useState('')
  const result = useMemo(() => convert(source, 'markdown', 'backlog'), [source])

  return (
    <div className="flex min-h-svh flex-col gap-4 p-6">
      <header>
        <h1 className="text-xl font-semibold">Markdown ⇔ Backlog記法 変換</h1>
        <p className="text-sm text-gray-500">
          足場（Phase 2）。変換エンジンは未実装のため入力がそのまま出力されます。
        </p>
      </header>

      <main className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">Markdown</h2>
          <CodeMirror
            className="flex-1 overflow-hidden rounded border border-gray-300 text-left"
            height="100%"
            value={source}
            onChange={setSource}
          />
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">Backlog記法</h2>
          <CodeMirror
            className="flex-1 overflow-hidden rounded border border-gray-300 text-left"
            height="100%"
            value={result.output}
            readOnly
          />
        </section>
      </main>

      <section aria-label="警告" className="text-sm text-amber-700">
        {result.warnings.map((warning) => (
          <p key={`${warning.line}:${warning.reason}`}>
            L{warning.line}: {warning.reason}
          </p>
        ))}
      </section>

      <footer className="text-xs text-gray-500">
        本サービスは株式会社ヌーラボとは無関係の非公式ツールです。
      </footer>
    </div>
  )
}
