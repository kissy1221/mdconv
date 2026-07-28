import type { Plugin } from 'vite'
import { renderDocsPage } from './render-docs'

// 書き出しは .html だが、Workers の static assets は拡張子を落としたパスを正規とし、
// .html 付きのアクセスはそちらへ 307 で転送する。リンクと canonical は
// 転送先（/docs/syntax-mapping）を指すこと
const OUTPUT = 'docs/syntax-mapping.html'

/**
 * 対応表をビルド時に静的HTMLとして書き出す（SPEC 8章）。
 * ルーターもクライアント側のレンダリングも挟まないので、クローラは素の HTML を受け取る。
 */
export function docsPage(): Plugin {
  let isBuild = false

  return {
    name: 'mdconv:docs-page',

    configResolved(config) {
      isBuild = config.command === 'build'
    },

    // 開発中も同じ経路で確認できるようにする
    configureServer(server) {
      server.middlewares.use('/docs/syntax-mapping', (_request, response) => {
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        response.end(renderDocsPage())
      })
    },

    buildStart() {
      // dev では configureServer が同じ内容を返す。emitFile は build 専用
      if (!isBuild) {
        return
      }
      this.emitFile({ type: 'asset', fileName: OUTPUT, source: renderDocsPage() })
    },
  }
}
