import { StreamLanguage, type StreamParser } from '@codemirror/language'
import { INLINE_DELIMITERS, MAPPINGS } from '@mdconv/converter/mapping'

/** Backlog にしかない記法（#image など）。データから引く */
const MACROS = MAPPINGS.flatMap((mapping) =>
  mapping.backlogPattern !== undefined ? [mapping.backlogPattern] : [],
)

interface BacklogState {
  /** コードブロックの中か。中では記法を色付けしない */
  inCode: boolean
}

/**
 * Backlog 記法のハイライト（SPEC 4.2）。
 *
 * 囲み記号とマクロは mapping データから引くため、記法が増えても
 * ここを触らずに追随する。記号の長い順に試す点も同じ理由で重要で、
 * 短い方を先に見ると '''斜体''' を ''太字'' 2つとして塗ってしまう。
 */
export const backlogParser: StreamParser<BacklogState> = {
  name: 'backlog',

  startState: () => ({ inCode: false }),

  token(stream, state) {
    // コードブロックの内側は素のまま見せる
    if (state.inCode) {
      if (stream.match(/^\{\/code\}/)) {
        state.inCode = false
        return 'meta'
      }
      stream.skipToEnd()
      return null
    }

    if (stream.sol()) {
      if (stream.match(/^\{code(?::[^}]*)?\}/)) {
        state.inCode = true
        return 'meta'
      }
      if (stream.match(/^\{\/?quote\}/) || stream.match(/^#contents\b/)) {
        return 'meta'
      }
      if (stream.match(/^\*{1,6}[ \t]/)) {
        return 'heading'
      }
      if (stream.match(/^(?:-+|\++)[ \t]*(?:\[[ xX]\])?[ \t]/)) {
        return 'keyword'
      }
      if (stream.match(/^>+[ \t]?/)) {
        return 'quote'
      }
    }

    if (stream.match(/^\\./)) {
      return 'escape'
    }

    for (const macro of MACROS) {
      if (stream.match(macro)) {
        return 'meta'
      }
    }

    if (stream.match(/^\[\[[^\]\n]+\]\]/) || stream.match(/^https?:\/\/[^\s<>[\]|]+/)) {
      return 'link'
    }

    if (stream.match(/^&br;/)) {
      return 'meta'
    }

    for (const delimiter of INLINE_DELIMITERS) {
      if (stream.match(delimiter.backlog)) {
        return delimiter.mdastType === 'strong'
          ? 'strong'
          : delimiter.mdastType === 'emphasis'
            ? 'emphasis'
            : 'strikethrough'
      }
    }

    if (stream.sol() && stream.match(/^\|/)) {
      return 'meta'
    }

    stream.next()
    return null
  },
}

export const backlogLanguage = StreamLanguage.define(backlogParser)
