import rehypeSanitize from 'rehype-sanitize'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { rehypeRowAnchors } from './row-anchors'

/**
 * sanitize は SPEC 7章 S-3 の必須要件。共有URL機能より先にこの経路へ入れておく。
 * slug と行アンカーは sanitize の後に置く。先に置くと hast-util-sanitize が id を
 * user-content- 付きに書き換えてしまい、アンカーが汚れるため。
 */
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize)
  .use(rehypeSlug)
  .use(rehypeRowAnchors)
  .use(rehypeStringify)

/** 実機検証待ちの項目数。対応表4章の V-n 行を数える */
export function countUnverified(markdown: string): number {
  return new Set(markdown.match(/\bV-\d+\b/g) ?? []).size
}

const STYLE = `
:root { color-scheme: light; --ink:#1a1235; --ink-soft:#5b5379; --ground:#f2efff; --sheet:#fff;
  --md:#3538cd; --blg:#c2246b; --signal:#d2600a; --rule:rgb(26 18 53 / .14); }
* { box-sizing: border-box; }
body { margin:0; background:var(--ground); color:var(--ink); line-height:1.8;
  font-family: system-ui, -apple-system, 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', sans-serif; }
.shell { max-width: 60rem; margin: 0 auto; padding: 1.5rem 1rem 4rem; }
.masthead { display:flex; flex-wrap:wrap; align-items:baseline; gap:.75rem; margin-bottom:1.5rem; }
.masthead a { font-weight:800; font-size:1.125rem; color:var(--ink); text-decoration:none; }
.masthead a:hover { text-decoration:underline; }
.notice { border:1px solid var(--ink); border-radius:.875rem; background:var(--sheet);
  padding:.875rem 1rem; margin-bottom:1.5rem; }
.notice h2 { margin:0 0 .375rem; font-size:.8125rem; letter-spacing:.08em; color:var(--signal); }
.notice p { margin:0; font-size:.875rem; color:var(--ink-soft); }
main { background:var(--sheet); border:1px solid var(--ink); border-radius:.875rem; padding:1.25rem 1.5rem; }
h1 { font-size:1.5rem; margin:.5rem 0 1rem; }
h2 { font-size:1.125rem; margin:2rem 0 .75rem; padding-bottom:.375rem; border-bottom:1px solid var(--rule); }
h1:target, h2:target, h3:target, tr:target { background:rgb(210 96 10 / .12); }
tr:target td:first-child { box-shadow: inset 3px 0 0 var(--signal); }
table { border-collapse:collapse; width:100%; margin:1rem 0; font-size:.875rem; display:block; overflow-x:auto; }
th, td { border:1px solid var(--rule); padding:.5rem .625rem; text-align:left; vertical-align:top; }
th { background:var(--ground); white-space:nowrap; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size:.8125em;
  background:var(--ground); padding:.125em .375em; border-radius:.25rem; }
hr { border:0; border-top:1px solid var(--rule); margin:2rem 0; }
ul { padding-left:1.25rem; }
footer { margin-top:2rem; font-size:.75rem; color:var(--ink-soft); }
@media (max-width: 640px) { .shell { padding:1rem .75rem 3rem; } main { padding:1rem; } }
`

/** 対応表の Markdown から公開用の静的HTMLを生成する */
export function renderDocsPage(markdown: string): string {
  const body = String(processor.processSync(markdown))
  const unverified = countUnverified(markdown)

  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Markdown ⇔ Backlog記法 対応表 | mdconv</title>
<meta name="description" content="Markdown 記法と Backlog 記法の対応表。見出し・リスト・引用・コードブロック・表・インライン記法それぞれの変換可否と、変換できない場合の扱いをまとめています。">
<style>${STYLE}</style>
</head>
<body>
<div class="shell">
  <div class="masthead">
    <a href="/">mdconv</a>
    <span>Markdown ⇔ Backlog記法 変換</span>
  </div>

  <div class="notice">
    <h2>この表の検証状況</h2>
    <p>${
      unverified > 0
        ? `本表は Backlog ヘルプセンターの公開情報をもとに作成しています。うち ${unverified} 項目（🔬 印）は
      公式ドキュメントに記載がなく、実機で未検証です。変換ツールはこれらの項目を推測で変換せず、
      原文のまま出力して警告を出します。`
        : `本表は Backlog ヘルプセンターの公開情報をもとに作成し、記載のない挙動は実機で確認しています。
      変換できない記法は推測で変換せず、原文のまま出力して警告を出します。`
    }</p>
  </div>

  <main>
${body}
  </main>

  <footer>
    本サービスは株式会社ヌーラボとは無関係の非公式ツールです。
  </footer>
</div>
</body>
</html>
`
}
