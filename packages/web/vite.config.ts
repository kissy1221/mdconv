import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { docsPage } from './plugins/docs-page'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), docsPage()],
  test: {
    // e2e/ は Playwright が実行する。既定の include は *.spec.ts を拾ってしまうため、
    // vitest の探索範囲を単体テストに限定する
    include: ['src/**/*.test.{ts,tsx}', 'plugins/**/*.test.ts'],
  },
})
