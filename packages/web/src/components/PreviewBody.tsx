interface PreviewBodyProps {
  html: string
}

/**
 * 変換結果のプレビュー（SPEC 4.2）。
 *
 * innerHTML に渡す文字列は rehype-sanitize を通したものに限る（SPEC 7章 S-3）。
 * 生成は src/lib/preview.ts に閉じており、ここで組み立てない。
 */
export function PreviewBody({ html }: PreviewBodyProps) {
  return (
    <div className="preview min-h-0 flex-1 overflow-y-auto px-4 py-3 text-left text-sm">
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: sanitize 済みの HTML のみを渡す（SPEC 7章 S-3） */}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  )
}
