import type { WARNING_REASONS } from './warnings.js'

/** 対応の度合い */
export type Support =
  /** 双方向で意味を保存できる */
  | 'both'
  /** 片方向のみ意味を保存できる。逆方向は警告パススルー */
  | 'oneway'
  /** 変換不能。原文のまま出力して警告する */
  | 'unsupported'

/**
 * 囲み記号だけで表せるインライン記法の定義。
 *
 * mdast をハブにしているため、Markdown 側の記号は remark が担当する。
 * データが持つ必要があるのは Backlog 側の記号と、対応する mdast のノード種別だけ。
 * この2つが分かれば1つの汎用処理で双方向に変換できるので、記法の追加が
 * データ1行で済む。
 */
export interface InlineDelimiter {
  /** 対応する mdast のノード種別 */
  mdastType: 'strong' | 'emphasis' | 'delete'
  /** Backlog 側の囲み記号 */
  backlog: string
}

export interface NotationMapping {
  /** アンカーとテストの参照キー */
  id: string
  category: 'block' | 'inline'
  /** 記法の名前 */
  name: string
  /** Markdown 側の書き方 */
  markdown: string
  /** Backlog 側の書き方 */
  backlog: string
  support: Support
  /** ユーザーに見せる一言。変換されない場合は「なぜ」を書く */
  note: string
  /** 実装者向けの注意。公開ページには出さない */
  devNote?: string
  /** 実機で確認済みか。false は人間の実機検証でしか true にできない（SPEC 11.2） */
  verified: boolean
  /** 現在の converter が扱えるか。false は第2段以降 */
  implemented: boolean
  /** unsupported かつ implemented のとき、どの警告が出るか */
  warning?: keyof typeof WARNING_REASONS
  /** 囲み記号だけで表せるインライン記法のとき、その定義 */
  delimiter?: InlineDelimiter
  /**
   * Backlog にしかない記法を見つけるパターン。
   * 一致した箇所は変換せず、原文のまま残して warning を出す。
   * 行頭からの一致を見るため ^ で始めること。
   */
  backlogPattern?: RegExp
}

/**
 * 記法対応表の単一の真実（SPEC 2.1.1）。
 *
 * 公開ページ・アプリ内パネル・docs/syntax-mapping.md はすべてこのデータのビューである。
 * 変換処理はこのデータに依存しない（SPEC 2.4）。
 */
export const MAPPINGS: readonly NotationMapping[] = [
  // ---------------- ブロック要素 ----------------
  {
    id: 'heading',
    category: 'block',
    name: '見出し',
    markdown: '# 見出し 〜 ###### 見出し',
    backlog: '* 見出し 〜 ****** 見出し',
    support: 'both',
    note: '記号の個数がそのままレベルになります。1〜6 まで対応します。',
    devNote: '公式例は3レベルまでだが、実機でレベル6まで有効であることを確認済み',
    verified: true,
    implemented: true,
  },
  {
    id: 'setext-heading',
    category: 'block',
    name: '下線形式の見出し',
    markdown: '見出し の次行に === または ---',
    backlog: '（対応記法なし）',
    support: 'both',
    note: 'Backlog 側では記号形式の見出しになります。意味は保たれます。',
    devNote: 'mdast 上はレベル1/2の heading になるため吸収される',
    verified: true,
    implemented: true,
  },
  {
    id: 'bullet-list',
    category: 'block',
    name: '箇条書き',
    markdown: '- 項目（ネストは字下げ）',
    backlog: '- 項目（ネストは -- --- とハイフンを増やす）',
    support: 'both',
    note: 'ネストの表し方が違います。Markdown は字下げ、Backlog はハイフンの数です。',
    devNote: '深度上限は未検証（V-2）。上限を設けず機械的にマーカーを繰り返す',
    verified: false,
    implemented: true,
  },
  {
    id: 'ordered-list',
    category: 'block',
    name: '番号付きリスト',
    markdown: '1. 項目',
    backlog: '+ 項目',
    support: 'both',
    note: 'Backlog では開始番号を指定できないため、1 以外から始まるリストは番号が失われます。',
    verified: true,
    implemented: true,
    warning: 'orderedListStart',
  },
  {
    id: 'checklist',
    category: 'block',
    name: 'チェックリスト',
    markdown: '- [ ] 項目 / - [x] 項目',
    backlog: '- [ ] 項目 / - [x] 項目（ネストは -- [ ]）',
    support: 'both',
    note: 'Backlog 側では課題の詳細欄でのみ機能します。Wiki に貼ると素の文字列になります。',
    verified: true,
    implemented: true,
  },
  {
    id: 'blockquote',
    category: 'block',
    name: '引用',
    markdown: '> 引用文',
    backlog: '> 引用文',
    support: 'both',
    note: '書き方は同じです。',
    verified: true,
    implemented: true,
  },
  {
    id: 'nested-blockquote',
    category: 'block',
    name: '入れ子の引用',
    markdown: '> > 引用の中の引用',
    backlog: '>> 引用の中の引用',
    support: 'unsupported',
    note: 'Backlog 側の挙動を確認できていないため、変換せず原文のまま残します。',
    devNote: 'V-3。実機検証で挙動が分かれば変換に切り替える',
    verified: false,
    implemented: true,
    warning: 'nestedBlockquote',
  },
  {
    id: 'quote-block',
    category: 'block',
    name: '引用ブロック',
    markdown: '（対応記法なし。> に統合されます）',
    backlog: '{quote} 〜 {/quote}',
    support: 'both',
    note: 'Backlog → Markdown では > 形式になります。逆方向で {quote} は生成しません。',
    verified: true,
    implemented: true,
  },
  {
    id: 'code-block',
    category: 'block',
    name: 'コードブロック',
    markdown: '``` で囲む（言語名を付けられます）',
    backlog: '{code:言語} 〜 {/code}',
    support: 'both',
    note: 'Backlog が明記している言語は java と cs だけです。それ以外の言語名は失われます。',
    verified: true,
    implemented: true,
    warning: 'codeLanguage',
  },
  {
    id: 'indented-code',
    category: 'block',
    name: '字下げによるコード',
    markdown: '4スペースの字下げ',
    backlog: '（対応記法なし）',
    support: 'both',
    note: 'Backlog 側では {code} になります。',
    verified: true,
    implemented: true,
  },
  {
    id: 'table',
    category: 'block',
    name: '表',
    markdown: '| a | b | と区切り行',
    backlog: '| a | b |（行末の h でヘッダー行、セル先頭の ~ でヘッダーセル）',
    support: 'oneway',
    note: '先頭行をヘッダーとして変換します。Markdown の列そろえは Backlog にないため失われ、Backlog の途中行のヘッダー指定は Markdown で表現できません。',
    devNote:
      'blg→md: ~ による列ヘッダー・任意位置のヘッダーセルは GFM で表現不能。GFM の列アライメントは Backlog 側に対応なし',
    verified: true,
    implemented: true,
    warning: 'tableHeader',
  },
  {
    id: 'thematic-break',
    category: 'block',
    name: '水平線',
    markdown: '--- または ***',
    backlog: '（対応記法なし）',
    support: 'unsupported',
    note: 'Backlog に水平線はありません。さらに Backlog では --- が3階層目の箇条書きになるため、そのまま貼ると意味が変わります。',
    devNote: '実機検証で該当記法なしを確認（V-6）',
    verified: true,
    implemented: true,
    warning: 'thematicBreak',
  },
  {
    id: 'contents',
    category: 'block',
    name: '目次',
    markdown: '（対応記法なし）',
    backlog: '#contents',
    support: 'unsupported',
    note: 'Markdown に目次記法はありません。原文のまま残します。',
    verified: true,
    implemented: true,
    warning: 'contents',
  },

  // ---------------- インライン要素 ----------------
  {
    id: 'strong',
    category: 'inline',
    name: '太字',
    markdown: '**太字**',
    backlog: "''太字''",
    support: 'both',
    note: 'Backlog はシングルクォート2つです。',
    devNote: "''=太字、'''=斜体 と記号長が逆転している。パーサは最長一致で ''' を先に判定する",
    verified: true,
    implemented: true,
    delimiter: { mdastType: 'strong', backlog: "''" },
  },
  {
    id: 'emphasis',
    category: 'inline',
    name: '斜体',
    markdown: '*斜体* または _斜体_',
    backlog: "'''斜体'''",
    support: 'both',
    note: 'Backlog はシングルクォート3つです。太字より記号が多い点に注意してください。',
    verified: true,
    implemented: true,
    delimiter: { mdastType: 'emphasis', backlog: "'''" },
  },
  {
    id: 'strong-emphasis',
    category: 'inline',
    name: '太字と斜体の併用',
    markdown: '***両方***',
    backlog: "'''''両方'''''",
    support: 'unsupported',
    note: '重ねた場合の Backlog 側の挙動を確認できていないため、変換せず原文のまま残します。',
    devNote: 'V-4。実機で有効と分かれば、囲み記号の入れ子として変換に切り替える',
    verified: false,
    implemented: true,
    warning: 'inlineDelimiterNest',
  },
  {
    id: 'strikethrough',
    category: 'inline',
    name: '打ち消し線',
    markdown: '~~打ち消し~~',
    backlog: '%%打ち消し%%',
    support: 'both',
    note: '',
    verified: true,
    implemented: true,
    delimiter: { mdastType: 'delete', backlog: '%%' },
  },
  {
    id: 'inline-code',
    category: 'inline',
    name: 'インラインコード',
    markdown: '`コード`',
    backlog: '（対応記法なしと推定）',
    support: 'oneway',
    note: 'Backlog 側に等価な記法を確認できていません。',
    devNote: 'V-5。バッククォート除去+警告か、そのまま残すか未決定',
    verified: false,
    implemented: false,
  },
  {
    id: 'link',
    category: 'inline',
    name: 'リンク',
    markdown: '[表示文字](URL)',
    backlog: '[[表示文字>URL]]',
    support: 'both',
    note: 'Backlog は [[表示文字:URL]] 形式でも書けます。変換すると > 形式になります。Markdown のリンクタイトルは Backlog に持てないため失われます。',
    verified: true,
    implemented: true,
    warning: 'linkTitle',
  },
  {
    id: 'autolink',
    category: 'inline',
    name: '自動リンク',
    markdown: '<URL> または URL そのまま',
    backlog: '[[URL]] または URL そのまま',
    support: 'both',
    note: '表示文字が URL と同じリンクは、記号を付けずそのまま出力します。',
    verified: true,
    implemented: true,
  },
  {
    id: 'image-url',
    category: 'inline',
    name: '画像（URL 指定）',
    markdown: '![代替文字](URL)',
    backlog: '（URL 指定の画像記法なし）',
    support: 'unsupported',
    note: 'Backlog の画像は添付ファイルの参照だけです。URL 指定の画像は変換できません。',
    verified: true,
    implemented: true,
    warning: 'imageUrl',
  },
  {
    id: 'image-attachment',
    category: 'inline',
    name: '画像（添付ファイル参照）',
    markdown: '（対応記法なし）',
    backlog: '#image(ID) / #thumbnail(ID)',
    support: 'unsupported',
    note: '添付ファイルの ID は移行先で無効になるため、原文のまま残します。',
    devNote: 'thumbnail は 200KB 未満の制限あり',
    verified: true,
    implemented: true,
    warning: 'attachmentReference',
    backlogPattern: /^#(?:image|thumbnail)\([^)]*\)/,
  },
  {
    id: 'attachment',
    category: 'inline',
    name: '添付ファイルへのリンク',
    markdown: '（対応記法なし）',
    backlog: '#attach(ファイル名:ID)',
    support: 'unsupported',
    note: '添付ファイルの ID は移行先で無効になるため、原文のまま残します。',
    verified: true,
    implemented: true,
    warning: 'attachmentReference',
    backlogPattern: /^#attach\([^)]*\)/,
  },
  {
    id: 'issue-key',
    category: 'inline',
    name: '課題キーへのリンク',
    markdown: '（対応記法なし）',
    backlog: 'BLG-104 / [[BLG-87]]',
    support: 'unsupported',
    note: '二重かっこ形式は Markdown では素の文字列になります。かっこなしの課題キーは文字列として同じなので、そのままです。',
    verified: true,
    implemented: true,
    warning: 'backlogOnlyNotation',
    backlogPattern: /^\[\[[A-Z][A-Z0-9_]*-\d+\]\]/,
  },
  {
    id: 'color',
    category: 'inline',
    name: '文字色・背景色',
    markdown: '（対応記法なし）',
    backlog: '&color(red){ 文字 }',
    support: 'unsupported',
    note: 'Markdown に色の記法はありません。原文のまま残します。',
    devNote: 'Backlog の Markdown モードは HTML 無効なので <span style> への変換は無意味',
    verified: true,
    implemented: true,
    warning: 'backlogOnlyNotation',
    backlogPattern: /^&color\([^)]*\)\s*\{[^}]*\}/,
  },
  {
    id: 'line-break',
    category: 'inline',
    name: '強制改行',
    markdown: '行末に半角スペース2つ、または \\',
    backlog: '&br;',
    support: 'both',
    note: '表のセルの中で改行できるのは Backlog では &br; だけです。',
    devNote: 'V-7。md の表セル内 <br> との対応が未検証',
    verified: false,
    implemented: false,
  },
  {
    id: 'escape',
    category: 'inline',
    name: 'エスケープ',
    markdown: '\\ と記号',
    backlog: '\\ と記号',
    support: 'both',
    note: 'エスケープが必要な記号は記法ごとに違うため、変換時に付け直します。',
    devNote: '入力のバックスラッシュを機械的に維持せず、出力側で必要なエスケープを再計算する',
    verified: true,
    implemented: false,
  },
  {
    id: 'inline-html',
    category: 'inline',
    name: '文中の HTML',
    markdown: '<b> などのタグ',
    backlog: '（対応記法なし）',
    support: 'unsupported',
    note: 'Backlog に HTML はありません。原文のまま残します。',
    verified: true,
    implemented: true,
    warning: 'inlineHtml',
  },
  {
    id: 'svn-revision',
    category: 'inline',
    name: 'Subversion リビジョン',
    markdown: '（対応記法なし）',
    backlog: '#rev(番号)',
    support: 'unsupported',
    note: 'Markdown に対応する記法はありません。原文のまま残します。',
    verified: true,
    implemented: true,
    warning: 'backlogOnlyNotation',
    backlogPattern: /^#rev\([^)]*\)/,
  },
]

/** 実機で未検証の記法。空になったとき Phase 0 が完了する（SPEC 11.2） */
export function unverifiedMappings(): readonly NotationMapping[] {
  return MAPPINGS.filter((mapping) => !mapping.verified)
}

/**
 * 囲み記号で表せるインライン記法の一覧。
 * 記号の長い順に並べる。Backlog は ''=太字 / '''=斜体 と記号長が逆転しているため、
 * 短い方を先に試すと斜体を太字2つとして誤読する。
 */
export const INLINE_DELIMITERS: readonly InlineDelimiter[] = MAPPINGS.flatMap((mapping) =>
  mapping.delimiter !== undefined && mapping.implemented ? [mapping.delimiter] : [],
).toSorted((a, b) => b.backlog.length - a.backlog.length)
