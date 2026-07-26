import { convert, type Format } from '@mdconv/converter'
import rehypeSanitize from 'rehype-sanitize'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'

/**
 * プレビュー用の HTML を作る。
 *
 * rehype-sanitize は必須（SPEC 7章 S-3）。共有URL で細工したテキストを踏ませても、
 * 生 HTML や javascript: がプレビューに流れないようにするための遮断である。
 */
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize)
  .use(rehypeStringify)

/**
 * Backlog 記法のプレビューは Markdown に直してから描画する近似とする（SPEC 4.2）。
 * Backlog のレンダラを再現することが目的ではなく、変換結果の見当をつけるための表示である。
 */
export function renderPreview(text: string, format: Format): string {
  const markdown = format === 'markdown' ? text : convert(text, 'backlog', 'markdown').output
  return String(processor.processSync(markdown))
}
