import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // e2e/ は Playwright が実行する。既定の include は *.spec.ts を拾ってしまうため、
    // vitest の探索範囲を src の単体テストに限定する
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
