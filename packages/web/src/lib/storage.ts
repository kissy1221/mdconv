import type { Format } from '@mdconv/converter'

/**
 * 直近の状態の保存（SPEC 4.3）。localStorage はこのブラウザから出ないので、
 * 「入力をサーバに送信しない」という約束（SPEC 1.4）と両立する。
 */
const KEY = 'mdconv.last'

export interface StoredState {
  driver: Format
  source: string
}

export function loadState(): StoredState | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) {
      return null
    }
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) {
      return null
    }
    const { driver, source } = parsed as Partial<StoredState>
    if ((driver !== 'markdown' && driver !== 'backlog') || typeof source !== 'string') {
      return null
    }
    return { driver, source }
  } catch {
    // 保存領域が使えない環境（プライベートモード等）でも変換自体は動かす
    return null
  }
}

export function saveState(state: StoredState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // 容量超過などで保存できなくても、変換の妨げにはしない
  }
}
