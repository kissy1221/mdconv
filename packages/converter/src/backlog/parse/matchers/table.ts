import type { Table, TableCell, TableRow } from 'mdast'
import { warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'
import { parseInline } from '../inline.js'

const ROW = /^\|(.*)\|(h?)[ \t]*$/

interface ParsedRow {
  cells: string[]
  /** 行末の h、または全セルが ~ 始まりならヘッダー行 */
  header: boolean
}

function readRow(line: string): ParsedRow | null {
  const matched = ROW.exec(line)
  if (matched === null) {
    return null
  }

  const raw = (matched[1] as string).split('|')
  const marked = raw.every((cell) => cell.trim().startsWith('~'))

  return {
    cells: raw.map((cell) => cell.trim().replace(/^~\s*/, '')),
    header: matched[2] === 'h' || marked,
  }
}

function toRow(cells: string[], ctx: Parameters<BlockMatcher>[2], line: number): TableRow {
  return {
    type: 'tableRow',
    children: cells.map(
      (cell): TableCell => ({ type: 'tableCell', children: parseInline(cell, ctx, line) }),
    ),
  }
}

/**
 * 表を mdast にする。
 *
 * Markdown の表は先頭行が必ずヘッダーである。Backlog はヘッダーを行末の `h` や
 * セル先頭の `~` で任意の位置に置けるため、先頭以外にあるヘッダーは表現できない。
 * その場合は先頭行をヘッダーとして出力し、失われた指定を警告する（推測で行を
 * 並べ替えたりしない）。
 */
export const matchTable: BlockMatcher = (lines, index, ctx, baseLine) => {
  const rows: ParsedRow[] = []
  let cursor = index

  while (cursor < lines.length) {
    const row = readRow(lines[cursor] ?? '')
    if (row === null) {
      break
    }
    rows.push(row)
    cursor += 1
  }

  const first = rows[0]
  if (first === undefined) {
    return null
  }

  const headerElsewhere = rows.slice(1).some((row) => row.header)
  if (headerElsewhere || !first.header) {
    warn(ctx, WARNING_REASONS.tableHeader, lines[index] ?? '', baseLine + index)
  }

  const table: Table = {
    type: 'table',
    align: first.cells.map(() => null),
    children: rows.map((row, offset) => toRow(row.cells, ctx, baseLine + index + offset)),
  }

  return { nodes: [table], next: cursor }
}
