import type { Format } from '@mdconv/converter'
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror'
import type { ReactNode, Ref } from 'react'
import { backlogLanguage } from '../lib/backlog-language'
import { editorExtensions } from '../lib/editor'
import { FORMAT_GLYPH, FORMAT_LABEL, FORMAT_VOICE } from '../lib/format'

interface EditorPaneProps {
  format: Format
  value: string
  /** 編集元か。false のペインは変換結果の読み取り専用表示 */
  isDriver: boolean
  onChange?: (value: string) => void
  /** 読み取り専用ペインにフォーカスが入ったら編集元を移す（SPEC 2.5） */
  onTakeOver?: () => void
  editorRef?: Ref<ReactCodeMirrorRef>
  actions?: ReactNode
  /** 記法の代わりに描画結果を出す（SPEC 4.2 プレビュー） */
  preview?: ReactNode
}

export function EditorPane({
  format,
  value,
  isDriver,
  onChange,
  onTakeOver,
  editorRef,
  actions,
  preview,
}: EditorPaneProps) {
  const voice = FORMAT_VOICE[format]

  return (
    <section
      data-format={format}
      data-driver={isDriver}
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-card border border-ink bg-sheet"
    >
      <header
        className="flex items-center justify-between gap-3 border-b border-rule px-3 py-2"
        style={{ backgroundColor: isDriver ? voice : 'transparent' }}
      >
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex size-6 items-center justify-center rounded-md border border-ink font-mono text-sm font-bold leading-none"
            style={{
              backgroundColor: isDriver ? 'var(--color-sheet)' : voice,
              color: isDriver ? voice : 'var(--color-sheet)',
            }}
          >
            {FORMAT_GLYPH[format]}
          </span>
          <span
            className="text-sm font-bold"
            style={{ color: isDriver ? 'var(--color-sheet)' : 'var(--color-ink)' }}
          >
            {FORMAT_LABEL[format]}
          </span>
          <span
            className="stamp rounded-full px-2 py-0.5"
            style={
              isDriver
                ? { backgroundColor: 'var(--color-sheet)', color: voice }
                : { color: 'var(--color-ink-faint)' }
            }
          >
            {isDriver ? '編集中' : '変換結果'}
          </span>
        </div>
        {actions}
      </header>

      {preview ?? (
        <div className="min-h-0 flex-1 text-left">
          <CodeMirror
            ref={editorRef}
            value={value}
            height="100%"
            editable={isDriver}
            onChange={onChange}
            onFocus={isDriver ? undefined : onTakeOver}
            extensions={
              format === 'backlog' ? [...editorExtensions, backlogLanguage] : editorExtensions
            }
            basicSetup={{ highlightActiveLine: isDriver, highlightActiveLineGutter: isDriver }}
            placeholder={isDriver ? `${FORMAT_LABEL[format]}を貼り付けるか、入力してください` : ''}
          />
        </div>
      )}
    </section>
  )
}
