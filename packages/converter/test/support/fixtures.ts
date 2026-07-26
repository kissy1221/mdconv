import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface FixturePair {
  name: string
  markdown: string
  backlog: string
}

/** provisional / golden を同じ仕組みで読む。golden が空でもテストは成立する */
export function loadFixtures(set: 'provisional' | 'golden'): FixturePair[] {
  const dir = join(import.meta.dirname, '..', 'fixtures', set)
  return readdirSync(dir)
    .filter((file) => file.endsWith('.md') && file !== 'README.md')
    .sort()
    .map((file) => {
      const name = file.slice(0, -'.md'.length)
      return {
        name,
        markdown: readFileSync(join(dir, file), 'utf8'),
        backlog: readFileSync(join(dir, `${name}.backlog`), 'utf8'),
      }
    })
}
