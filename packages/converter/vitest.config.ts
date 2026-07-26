import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // golden フィクスチャは Phase 0 の実機検証まで空。空の describe を失敗にしない
    passWithNoTests: true,
  },
})
