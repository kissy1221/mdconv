import type { Format } from '@mdconv/converter'
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror'
import type { ReactNode, Ref } from 'react'
import { editorExtensions } from '../lib/editor'
import { FORMAT_LABEL, FORMAT_VOICE } from '../lib/format'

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
}

export function EditorPane({
  format,
  value,
  isDriver,
  onChange,
  onTakeOver,
  editorRef,
  actions,
}: EditorPaneProps) {
  const voice = FORMAT_VOICE[format]

  return (
    <section
      className="flex min-h-0 min-w-0 flex-1 flex-col border border-rule bg-sheet"
      style={{ borderTopColor: isDriver ? voice : undefined, borderTopWidth: isDriver ? 2 : 1 }}
    >
      <header className="flex items-center justify-between gap-3 border-b border-rule px-3 py-2">
        <div className="flex items-baseline gap-2">
          <span className="stamp" style={{ color: voice }}>
            {FORMAT_LABEL[format]}
          </span>
          <span className="stamp text-ink-faint">{isDriver ? '編集中' : '変換結果'}</span>
        </div>
        {actions}
      </header>

      <div className="min-h-0 flex-1 text-left">
        <CodeMirror
          ref={editorRef}
          value={value}
          height="100%"
          editable={isDriver}
          onChange={onChange}
          onFocus={isDriver ? undefined : onTakeOver}
          extensions={editorExtensions}
          basicSetup={{ highlightActiveLine: isDriver, highlightActiveLineGutter: isDriver }}
          placeholder={isDriver ? `${FORMAT_LABEL[format]}を貼り付けるか、入力してください` : ''}
        />
      </div>
    </section>
  )
}
