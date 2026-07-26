/** 変換対象の記法。SPEC 2.4 */
export type Format = 'markdown' | 'backlog'

/** 変換不能要素の警告。SPEC 2.4 */
export interface ConvertWarning {
  /** 元テキストでの行番号 (1-origin) */
  line: number
  /** 人間可読の理由 */
  reason: string
  /** 該当元テキスト */
  source: string
}

/** 変換結果。SPEC 2.4 */
export interface ConvertResult {
  output: string
  warnings: ConvertWarning[]
}
