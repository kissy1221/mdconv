import { expect, type Page, test } from '@playwright/test'

/**
 * SPEC 5章3 が定めるスモーク2本。
 * 変換の正しさは converter の単体・性質テストが担保するので、ここでは
 * 「ブラウザ上で操作が成立するか」だけを見る。
 */

const MARKDOWN = '# 見出し'
const BACKLOG = '* 見出し'

/** 指定した記法のペイン */
function pane(page: Page, format: 'markdown' | 'backlog') {
  return page.locator(`[data-format="${format}"]`)
}

/** ペインの本文。CodeMirror は contenteditable を自前で持つ */
function content(page: Page, format: 'markdown' | 'backlog') {
  return pane(page, format).locator('.cm-content')
}

async function typeInto(page: Page, format: 'markdown' | 'backlog', text: string) {
  await content(page, format).click()
  await page.keyboard.type(text)
}

test('変換結果をコピーできる', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')

  await typeInto(page, 'markdown', MARKDOWN)
  await expect(content(page, 'backlog')).toHaveText(BACKLOG)

  await pane(page, 'backlog').getByRole('button', { name: 'コピー' }).click()

  await expect(pane(page, 'backlog').getByRole('button', { name: 'コピーしました' })).toBeVisible()
  const clipboard = await page.evaluate(() => navigator.clipboard.readText())
  expect(clipboard.trim()).toBe(BACKLOG)
})

test('反対ペインへ移ると変換結果が編集元にコミットされる', async ({ page }) => {
  await page.goto('/')

  await typeInto(page, 'markdown', MARKDOWN)
  await expect(pane(page, 'markdown')).toHaveAttribute('data-driver', 'true')
  await expect(content(page, 'backlog')).toHaveText(BACKLOG)

  await page.getByRole('button', { name: /変換方向を入れ替えて/ }).click()

  // 編集元が入れ替わり、直前の変換結果がそのまま原文になっている（SPEC 2.5）
  await expect(pane(page, 'backlog')).toHaveAttribute('data-driver', 'true')
  await expect(pane(page, 'markdown')).toHaveAttribute('data-driver', 'false')
  await expect(content(page, 'backlog')).toHaveText(BACKLOG)
  await expect(content(page, 'markdown')).toHaveText(MARKDOWN)

  // 編集できるのは編集元だけ
  await typeInto(page, 'backlog', '\n** 見出し2')
  await expect(content(page, 'backlog')).toContainText('** 見出し2')
})
