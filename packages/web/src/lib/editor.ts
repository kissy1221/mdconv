import { StateEffect, StateField } from '@codemirror/state'
import { Decoration, type DecorationSet, EditorView } from '@codemirror/view'

/** ジャンプ先の行を示す残像を消すまでの時間 */
const FLAG_DURATION_MS = 2000

const SELECTION = 'rgb(31 79 143 / 0.18)'
const ACTIVE_LINE = 'rgb(14 27 36 / 0.035)'
const FLAGGED_LINE = 'rgb(154 91 0 / 0.12)'

/**
 * エディタ内部のスタイル。CodeMirror は自前で DOM を持つ非React部品なので、
 * Tailwind のユーティリティではなくテーマ API で制御する（SPEC 3章）。
 * 値は Tailwind の @theme が :root に出力する変数を参照する。
 */
export const editorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: 'var(--color-sheet)',
      color: 'var(--color-ink)',
      fontSize: '0.8125rem',
    },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.7' },
    '.cm-content': { padding: '0.75rem 0' },
    '.cm-gutters': {
      backgroundColor: 'var(--color-sheet)',
      borderRight: '1px solid var(--color-rule)',
      color: 'var(--color-ink-faint)',
    },
    '.cm-activeLine': { backgroundColor: ACTIVE_LINE },
    '.cm-activeLineGutter': { backgroundColor: ACTIVE_LINE, color: 'var(--color-ink-soft)' },
    '.cm-cursor': { borderLeftColor: 'var(--color-ink)' },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': {
      backgroundColor: SELECTION,
    },
    '.cm-placeholder': { color: 'var(--color-ink-faint)' },
    // 警告からジャンプした行の残像。装置と本文をつなぐ唯一の視覚的リンク
    '.cm-flagged': {
      backgroundColor: FLAGGED_LINE,
      boxShadow: 'inset 2px 0 0 var(--color-signal)',
    },
  },
  { dark: false },
)

const setFlaggedLine = StateEffect.define<number | null>()
const flaggedLine = Decoration.line({ class: 'cm-flagged' })

/** ジャンプ先の行装飾。DOM を直接触らず CodeMirror の状態として持つ */
const flaggedLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    let next = decorations.map(transaction.changes)
    for (const effect of transaction.effects) {
      if (!effect.is(setFlaggedLine)) {
        continue
      }
      if (effect.value === null) {
        next = Decoration.none
        continue
      }
      const line = transaction.state.doc.line(effect.value)
      next = Decoration.set([flaggedLine.range(line.from)])
    }
    return next
  },
  provide: (field) => EditorView.decorations.from(field),
})

export const editorExtensions = [editorTheme, flaggedLineField]

/**
 * 指定行へスクロールし、カーソルを置いて一時的にハイライトする。
 * 警告リストから該当行へ飛ぶための操作（SPEC 4.1 F-2）。
 */
export function revealLine(view: EditorView, line: number): void {
  const clamped = Math.min(Math.max(line, 1), view.state.doc.lines)
  const target = view.state.doc.line(clamped)

  view.dispatch({
    selection: { anchor: target.from },
    effects: [EditorView.scrollIntoView(target.from, { y: 'center' }), setFlaggedLine.of(clamped)],
  })
  view.focus()

  window.setTimeout(() => {
    if (view.dom.isConnected) {
      view.dispatch({ effects: setFlaggedLine.of(null) })
    }
  }, FLAG_DURATION_MS)
}
