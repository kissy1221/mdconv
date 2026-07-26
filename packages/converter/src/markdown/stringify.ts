import type { Root } from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkStringify from 'remark-stringify'
import { unified } from 'unified'

const processor = unified()
  .use(remarkStringify, { bullet: '-', listItemIndent: 'one', fences: true, rule: '-' })
  .use(remarkGfm)

/** mdast を Markdown に出力する */
export function stringifyMarkdown(root: Root): string {
  return processor.stringify(root)
}
