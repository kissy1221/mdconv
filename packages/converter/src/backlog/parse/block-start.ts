/**
 * 行がブロックの開始行かどうかを判定する。
 *
 * 対象は Backlog 記法でブロックを開くもの（`{code}` / `{quote}` / `#contents` /
 * 見出し・箇条書き・番号付きリストのマーカー / 引用行 `>`）。
 * 各マッチャの行頭パターンと重複するが、マッチャは「そのブロックを構築する」責務、
 * 本関数は「他のブロックが始まるか」を外から問う責務であり、用途が異なる。
 */
const BLOCK_STARTS: readonly RegExp[] = [
  /^\{code(?::[^}]*)?\}[ \t]*$/,
  /^\{quote\}[ \t]*$/,
  /^#contents[ \t]*$/,
  // 見出し（* 〜 ******）
  /^\*{1,6}[ \t]+/,
  // 箇条書き / 番号付きリスト（チェックボックス付きを含む）
  /^-+[ \t]*(?:\[[ xX]\])?[ \t]+/,
  /^\++[ \t]*(?:\[[ xX]\])?[ \t]+/,
  // 引用行（1段 `>` / ネスト `>>` を区別せず、matchQuoteLine の担当範囲を丸ごと拾う）
  /^>/,
]

export function opensBlock(line: string): boolean {
  return BLOCK_STARTS.some((pattern) => pattern.test(line))
}
