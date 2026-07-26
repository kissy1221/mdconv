/**
 * 警告の reason 文字列。実装側で文字列リテラルを書かず、必ず本定数を使う。
 * CLI の dry-run レポート（SPEC 2.4）で警告種別を機械的に集計できるようにするため、
 * 値に可変部分（言語名など）を埋め込まない。可変部分は ConvertWarning.source に現れる。
 */
export const WARNING_REASONS = {
  orderedListStart: '番号付きリストの開始番号は Backlog 記法で指定できないため失われました',
  codeLanguage:
    'コードブロックの言語指定は Backlog 記法で表現できないため失われました（Backlog が明記する言語は java / cs のみ）',
  nestedBlockquote: '2段以上のネスト引用は Backlog 側の挙動が未確定のため、原文のまま出力しました',
  blockquoteBlockContent:
    '段落以外のブロックを含む引用は Backlog 側の挙動が未確定のため、原文のまま出力しました',
  thematicBreak:
    '水平線に対応する Backlog 記法がありません。Backlog では「---」が3階層目の箇条書きとして解釈されるため、意味は保存されません',
  contents: '#contents（目次）に対応する Markdown 記法がないため、原文のまま出力しました',
  unclosedBlock: '閉じタグがないため、文書末までを同一ブロックとして扱いました',
  unsupportedNode: 'この要素は第1段の変換対象外のため、原文のまま出力しました',
  listItemBlock:
    'リスト項目の2つ目以降のブロックは Backlog 記法で項目に従属させられないため、独立したブロックとして出力しました',
  listMarkerMixed:
    '同じ深さで箇条書きと番号付きリストのマーカーが混在していたため、先頭項目の種別に統一しました',
  linkTitle: 'リンクのタイトルは Backlog 記法で表現できないため失われました',
  attachmentReference: '添付ファイルや画像の参照は移行先で無効になるため、原文のまま出力しました',
  backlogOnlyNotation: 'Markdown に対応する記法がないため、原文のまま出力しました',
  imageUrl: 'Backlog は URL 指定の画像に対応していないため、原文のまま出力しました',
  inlineHtml: 'Backlog は HTML に対応していないため、原文のまま出力しました',
  inlineDelimiterNest:
    '太字と斜体を重ねた記法は Backlog 側の挙動が未確定のため、原文のまま出力しました',
  tableAlignment: '表の列そろえは Backlog 記法にないため失われました',
  tableHeader:
    'Backlog の表のヘッダー指定は Markdown で表現できない位置にあるため、先頭行をヘッダーとして出力しました',
  parseFailed: '変換処理が失敗したため、原文をそのまま出力しました',
} as const
