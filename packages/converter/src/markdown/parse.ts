import type { Root } from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'

const processor = unified().use(remarkParse).use(remarkGfm)

/** Markdown を mdast に解析する。解析は remark に委譲し、自作ロジックを置かない（SPEC 2.2） */
export function parseMarkdown(source: string): Root {
  return processor.parse(source)
}
