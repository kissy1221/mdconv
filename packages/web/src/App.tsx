import { convert, type Format } from '@mdconv/converter'
import type { ReactCodeMirrorRef } from '@uiw/react-codemirror'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Apparatus } from './components/Apparatus'
import { Axis } from './components/Axis'
import { CopyButton } from './components/CopyButton'
import { DownloadButton } from './components/DownloadButton'
import { EditorPane } from './components/EditorPane'
import { NotationPanel } from './components/NotationPanel'
import { PreviewBody } from './components/PreviewBody'
import { PreviewToggle } from './components/PreviewToggle'
import { RoundTripPanel } from './components/RoundTripPanel'
import { SampleButton } from './components/SampleButton'
import { ShareButton } from './components/ShareButton'
import { revealLine } from './lib/editor'
import { isTextFile } from './lib/file'
import { other } from './lib/format'
import { renderPreview } from './lib/preview'
import { SAMPLES } from './lib/samples'
import { buildShareUrl, decodeShare } from './lib/share'
import { loadState, saveState } from './lib/storage'

/**
 * 初期状態は、共有URL → 直近の保存 → 空 の順に採る。
 * 共有URL を開いた人には、その中身が最優先で見えるべきだから。
 */
function initialState(): { driver: Format; source: string } {
  const shared = decodeShare(window.location.hash)
  if (shared !== null) {
    return shared
  }
  return loadState() ?? { driver: 'markdown', source: '' }
}

export default function App() {
  const [initial] = useState(initialState)
  // 真実の状態はこの2つだけ（SPEC 2.5）
  const [driver, setDriver] = useState<Format>(initial.driver)
  const [source, setSource] = useState(initial.source)

  // 直近の1件だけを持つ（SPEC 4.3）
  useEffect(() => {
    saveState({ driver, source })
  }, [driver, source])

  const result = useMemo(() => convert(source, driver, other(driver)), [source, driver])

  const markdownRef = useRef<ReactCodeMirrorRef>(null)
  const backlogRef = useRef<ReactCodeMirrorRef>(null)

  // 反対ペインへ移るときに現在の出力を原文としてコミットする。
  // 非可逆変換によるユーザー原文の破壊を、この1回に限定する（SPEC 2.5）
  const flip = useCallback(() => {
    setSource(result.output)
    setDriver(other(driver))
  }, [result.output, driver])

  const jump = useCallback(
    (line: number) => {
      const view = (driver === 'markdown' ? markdownRef : backlogRef).current?.view
      if (view) {
        revealLine(view, line)
      }
    },
    [driver],
  )

  const insertSample = useCallback(() => setSource(SAMPLES[driver]), [driver])

  const [showPreview, setShowPreview] = useState(false)
  const [dropping, setDropping] = useState(false)

  // 落としたファイルの中身を編集元に読み込む（SPEC 4.3）。
  // JSX のハンドラではなく実要素に張る。ドロップ領域は画面全体であり、
  // クリックできる部品ではないため
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = container.current
    if (element === null) {
      return
    }

    const onDragOver = (event: DragEvent): void => {
      event.preventDefault()
      setDropping(true)
    }
    const onDragLeave = (): void => setDropping(false)
    const onDrop = (event: DragEvent): void => {
      event.preventDefault()
      setDropping(false)

      const file = event.dataTransfer?.files[0]
      if (file === undefined || !isTextFile(file)) {
        return
      }
      void file.text().then(setSource)
    }

    element.addEventListener('dragover', onDragOver)
    element.addEventListener('dragleave', onDragLeave)
    element.addEventListener('drop', onDrop)
    return () => {
      element.removeEventListener('dragover', onDragOver)
      element.removeEventListener('dragleave', onDragLeave)
      element.removeEventListener('drop', onDrop)
    }
  }, [])

  const previewHtml = useMemo(
    () => (showPreview ? renderPreview(result.output, other(driver)) : ''),
    [showPreview, result.output, driver],
  )

  // サンプルは空のエディタに対する誘導なので、入力があるときは出さない。
  // 書いたものを黙って置き換えないため
  const isEmpty = source.trim() === ''

  const panes = (['markdown', 'backlog'] as const).map((format) => {
    const isDriver = driver === format
    return (
      <EditorPane
        key={format}
        format={format}
        value={isDriver ? source : result.output}
        isDriver={isDriver}
        onChange={isDriver ? setSource : undefined}
        onTakeOver={flip}
        editorRef={format === 'markdown' ? markdownRef : backlogRef}
        preview={isDriver || !showPreview ? undefined : <PreviewBody html={previewHtml} />}
        actions={
          isDriver ? (
            isEmpty ? (
              <SampleButton onInsert={insertSample} />
            ) : undefined
          ) : (
            <div className="flex items-center gap-1.5">
              <PreviewToggle
                showPreview={showPreview}
                onToggle={() => setShowPreview((shown) => !shown)}
              />
              <CopyButton value={result.output} />
              <DownloadButton value={result.output} format={other(driver)} />
            </div>
          )
        }
      />
    )
  })

  return (
    <div
      ref={container}
      className="flex h-full flex-col gap-3 p-3 lg:gap-4 lg:p-4"
      style={
        dropping ? { outline: '2px dashed var(--color-md)', outlineOffset: '-6px' } : undefined
      }
    >
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="flex flex-wrap items-baseline gap-x-2 text-lg font-extrabold tracking-tight">
          Markdown ⇔ Backlog記法 変換
          <span className="text-sm font-bold text-ink-faint">mdconv</span>
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <ShareButton
            build={() => buildShareUrl(window.location.href, { driver, source })}
            disabled={isEmpty}
          />
          <RoundTripPanel source={source} driver={driver} disabled={isEmpty} />
          <NotationPanel />
          <p className="stamp rounded-full border border-ink bg-sheet px-2.5 py-1">
            サーバーに送信しません
          </p>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {panes[0]}
        <Axis driver={driver} onFlip={flip} />
        {panes[1]}
      </main>

      <Apparatus warnings={result.warnings} driver={driver} onJump={jump} />

      <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-faint">
        <a href="/docs/syntax-mapping.html" className="font-bold text-ink underline">
          記法対応表
        </a>
        <span>本サービスは株式会社ヌーラボとは無関係の非公式ツールです。</span>
      </footer>
    </div>
  )
}
