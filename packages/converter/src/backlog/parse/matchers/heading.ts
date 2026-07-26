import type { Heading } from 'mdast'
import type { BlockMatcher } from '../block.js'
import { parseInline } from '../inline.js'

const HEADING = /^(\*{1,6})[ \t]+(.*)$/

export const matchHeading: BlockMatcher = (lines, index, ctx, baseLine) => {
  const line = lines[index] ?? ''
  const matched = HEADING.exec(line)
  if (matched === null) {
    return null
  }
  const marker = matched[1] ?? ''
  const text = matched[2] ?? ''
  const heading: Heading = {
    type: 'heading',
    depth: marker.length as Heading['depth'],
    children: parseInline(text, ctx, baseLine + index),
  }
  return { nodes: [heading], next: index + 1 }
}
