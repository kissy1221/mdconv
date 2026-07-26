import type { Format } from '@mdconv/converter'
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'

/**
 * URL フラグメントによる共有（SPEC 4.3）。
 *
 * 本文はフラグメント（#以降）に置く。フラグメントはサーバへ送られないため、
 * 「入力をサーバに送信しない」という約束（SPEC 1.4）を守ったまま共有できる。
 */

/** 形式の版。読み方を変えたら上げる */
const VERSION = '1'
const DRIVER_CODE: Record<Format, string> = { markdown: 'm', backlog: 'b' }

/**
 * 共有URL の上限。超えたら共有せず、その旨を伝える（SPEC 4.3 が定義を要求している）。
 *
 * フラグメントはサーバに送られないので HTTP のヘッダ長制限は効かないが、
 * ブラウザや貼り付け先（チャット・課題フォーム）が途中で切ることがある。
 * 途中で切れた URL は復元に失敗するため、切られる前に断る。
 */
export const MAX_URL_LENGTH = 8000

export interface SharedState {
  driver: Format
  source: string
}

/** 共有URL のフラグメント部分を作る（先頭の # は含まない） */
export function encodeShare({ driver, source }: SharedState): string {
  return `${VERSION}${DRIVER_CODE[driver]}${compressToEncodedURIComponent(source)}`
}

/** フラグメントから状態を戻す。読めなければ null */
export function decodeShare(fragment: string): SharedState | null {
  const body = fragment.startsWith('#') ? fragment.slice(1) : fragment
  if (body.length < 2 || body[0] !== VERSION) {
    return null
  }

  const driver = body[1] === 'b' ? 'backlog' : body[1] === 'm' ? 'markdown' : null
  if (driver === null) {
    return null
  }

  const source = decompressFromEncodedURIComponent(body.slice(2))
  if (source === null) {
    return null
  }

  return { driver, source }
}

export interface ShareResult {
  url: string
  /** 上限を超えていないか */
  withinLimit: boolean
}

/** 共有URL を組み立てる。長すぎる場合も URL は返し、判断材料として長さを伝える */
export function buildShareUrl(base: string, state: SharedState): ShareResult {
  const origin = base.split('#')[0] ?? base
  const url = `${origin}#${encodeShare(state)}`
  return { url, withinLimit: url.length <= MAX_URL_LENGTH }
}
