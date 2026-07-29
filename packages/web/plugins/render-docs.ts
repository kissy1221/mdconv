import { MAPPINGS, type NotationMapping, type Support } from '@mdconv/converter/mapping'

/**
 * 記法対応表の公開ページ（SPEC 4.2 / 8章）。
 *
 * mapping データから組み立てる。実装者向けの devNote は出さない。
 * 大画面は一覧性のために表、小画面は横スクロールを避けて1記法1カードに組み替える。
 */

const SUPPORT_LABEL: Record<Support, string> = {
  both: '双方向',
  oneway: '片方向',
  unsupported: '変換しない',
}

const CATEGORY_LABEL = {
  block: 'ブロック要素',
  inline: '文中の記法',
} as const

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function row(mapping: NotationMapping): string {
  const status = `<span class="badge badge--${mapping.support}">${SUPPORT_LABEL[mapping.support]}</span>`
  const pending = mapping.verified ? '' : '<span class="badge badge--pending">未検証</span>'

  return `
    <article class="entry" id="${escapeHtml(mapping.id)}">
      <h3 class="entry__name">
        <a href="#${escapeHtml(mapping.id)}">${escapeHtml(mapping.name)}</a>
        ${status}${pending}
      </h3>
      <dl class="entry__pair">
        <dt>Markdown</dt><dd><code>${escapeHtml(mapping.markdown)}</code></dd>
        <dt>Backlog記法</dt><dd><code>${escapeHtml(mapping.backlog)}</code></dd>
      </dl>
      ${mapping.note === '' ? '' : `<p class="entry__note">${escapeHtml(mapping.note)}</p>`}
    </article>`
}

function section(category: keyof typeof CATEGORY_LABEL): string {
  const entries = MAPPINGS.filter((mapping) => mapping.category === category)
  const id = category === 'block' ? 'block-elements' : 'inline-elements'

  return `
  <section class="group">
    <h2 id="${id}"><a href="#${id}">${CATEGORY_LABEL[category]}</a></h2>
    ${entries.map(row).join('\n')}
  </section>`
}

const STYLE = `
:root { color-scheme: light; --ink:#1a1235; --ink-soft:#5b5379; --ink-faint:#8f88a8; --ground:#f2efff;
  --sheet:#fff; --md:#3538cd; --blg:#c2246b; --signal:#d2600a; --rule:rgb(26 18 53 / .14); }
* { box-sizing: border-box; }
body { margin:0; background:var(--ground); color:var(--ink); line-height:1.75;
  font-family: system-ui, -apple-system, 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', sans-serif; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size:.8125rem;
  background:var(--ground); padding:.125em .375em; border-radius:.25rem; word-break:break-all; }
a { color:inherit; }
.shell { max-width:60rem; margin:0 auto; padding:1.5rem 1rem 4rem; }
.masthead { display:flex; flex-wrap:wrap; align-items:baseline; gap:.75rem; margin-bottom:1.25rem; }
.masthead a { font-weight:800; font-size:1.125rem; text-decoration:none; }
.masthead a:hover { text-decoration:underline; }
h1 { font-size:1.5rem; margin:0 0 .5rem; }
.lede { margin:0 0 1.25rem; color:var(--ink-soft); }
.notice { border:1px solid var(--ink); border-radius:.875rem; background:var(--sheet);
  padding:.875rem 1rem; margin-bottom:1.5rem; }
.notice h2 { margin:0 0 .375rem; font-size:.75rem; letter-spacing:.08em; color:var(--signal); }
.notice p { margin:0; font-size:.875rem; color:var(--ink-soft); }
.group { margin-bottom:2.5rem; }
.group > h2 { font-size:1.125rem; margin:0 0 .75rem; }
.group > h2 a { text-decoration:none; }
.entry { background:var(--sheet); border:1px solid var(--ink); border-radius:.875rem;
  padding:.875rem 1rem; margin-bottom:.75rem; }
.entry:target { box-shadow: inset 4px 0 0 var(--signal); }
.entry__name { display:flex; flex-wrap:wrap; align-items:center; gap:.5rem; margin:0 0 .5rem; font-size:1rem; }
.entry__name a { text-decoration:none; }
.entry__name a:hover { text-decoration:underline; }
.entry__pair { display:grid; grid-template-columns:7rem 1fr; gap:.25rem .75rem; margin:0; font-size:.875rem; }
.entry__pair dt { color:var(--ink-faint); font-size:.75rem; letter-spacing:.04em; padding-top:.125rem; }
.entry__pair dd { margin:0; }
.entry__note { margin:.625rem 0 0; font-size:.875rem; color:var(--ink-soft); }
.badge { font-size:.6875rem; font-weight:700; letter-spacing:.04em; border:1px solid var(--ink);
  border-radius:999px; padding:.0625rem .5rem; white-space:nowrap; }
.badge--both { background:var(--md); color:#fff; border-color:var(--md); }
.badge--oneway { background:var(--sheet); color:var(--ink); }
.badge--unsupported { background:var(--signal); color:#fff; border-color:var(--signal); }
.badge--pending { background:var(--sheet); color:var(--signal); border-color:var(--signal); }
footer { margin-top:2rem; font-size:.75rem; color:var(--ink-soft); }
@media (min-width: 48rem) {
  .entry { display:grid; grid-template-columns:14rem 1fr; gap:0 1.5rem; align-items:start; }
  .entry__name { margin:0; }
  .entry__note { grid-column:2; margin-top:.5rem; }
}
@media (max-width: 26rem) {
  .entry__pair { grid-template-columns:1fr; gap:0 0; }
  .entry__pair dt { padding-top:.375rem; }
}
`

/** 対応表ページの静的HTMLを生成する */
export function renderDocsPage(): string {
  const unverified = MAPPINGS.filter((mapping) => !mapping.verified).length

  const notice =
    unverified > 0
      ? `Backlog ヘルプセンターの公開情報をもとに作成し、記載のない挙動は実機で確認しています。
         うち ${unverified} 件は確認が済んでおらず「未検証」と表示しています。変換ツールはこれらを
         推測で変換せず、原文のまま残して警告を出します。`
      : `Backlog ヘルプセンターの公開情報をもとに作成し、記載のない挙動は実機で確認しています。
         変換できない記法は推測で変換せず、原文のまま残して警告を出します。`

  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Markdown ⇔ Backlog記法 対応表 - mdconv</title>
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/mdconv-icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-512.png">
<link rel="canonical" href="https://mdconv.app/docs/syntax-mapping">
<meta name="description" content="Markdown 記法と Backlog 記法の対応表。見出し・箇条書き・引用・コードブロック・表・太字・リンクなど、記法ごとの書き方の違いと、変換できない場合にどうなるかをまとめています。">
<style>${STYLE}</style>
</head>
<body>
<div class="shell">
  <div class="masthead">
    <a href="/">Markdown ⇔ Backlog記法 変換</a>
    <span>mdconv</span>
  </div>

  <h1>記法対応表</h1>
  <p class="lede">Markdown と Backlog 記法で、同じ意味をどう書くかの対応です。変換できない記法は、変換ツールが原文のまま残して警告を出します。</p>

  <div class="notice">
    <h2>この表について</h2>
    <p>${notice}</p>
  </div>
${section('block')}
${section('inline')}
  <footer>
    本サービスは株式会社ヌーラボとは無関係の非公式ツールです。
  </footer>
</div>
</body>
</html>
`
}
