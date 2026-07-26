import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { renderDocsPage } from './render-docs'

const SOURCE = '../../docs/syntax-mapping.md'
const OUTPUT = 'docs/syntax-mapping.html'

/**
 * 対応表をビルド時に静的HTMLとして書き出す（SPEC 8章）。
 * ルーターもクライアント側のレンダリングも挟まないので、クローラは素の HTML を受け取る。
 */
export function docsPage(): Plugin {
  let sourcePath = ''
  let isBuild = false

  return {
    name: 'mdconv:docs-page',

    configResolved(config) {
      sourcePath = resolve(config.root, SOURCE)
      isBuild = config.command === 'build'
    },

    // 開発中も同じ経路で確認できるようにする
    configureServer(server) {
      server.middlewares.use(`/${OUTPUT}`, (_request, response) => {
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        response.end(renderDocsPage(readFileSync(sourcePath, 'utf8')))
      })
    },

    buildStart() {
      // dev では configureServer が同じ内容を返す。emitFile は build 専用
      if (!isBuild) {
        return
      }
      this.addWatchFile(sourcePath)
      this.emitFile({
        type: 'asset',
        fileName: OUTPUT,
        source: renderDocsPage(readFileSync(sourcePath, 'utf8')),
      })
    },
  }
}
