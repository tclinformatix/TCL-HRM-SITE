/**
 * Loads the book spine and the guide content in Node, straight from
 * src/guidance -- the same objects the in-app panel shows, so the manual can
 * never disagree with the app.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export async function loadBook(frontendRoot) {
  const guidanceDir = path.join(frontendRoot, 'src', 'guidance')
  const imp = (file) => import(pathToFileURL(path.join(guidanceDir, file)).href)
  const { GUIDE_PATHS } = await imp('registry.js')
  const { validateGuide } = await imp('schema.js')
  const { BOOK } = await imp('book.js')
  const menu = readMenu(fs.readFileSync(path.join(frontendRoot, 'src', 'assets', 'data', 'menu-items.js'), 'utf8'))

  const guides = new Map()
  for (const [key, relPath] of Object.entries(GUIDE_PATHS)) {
    const guide = (await imp(relPath)).default
    const errors = validateGuide(guide)
    if (errors.length) throw new Error(`Guide "${key}" is invalid:\n  ${errors.join('\n  ')}`)
    guides.set(key, { ...guide, route: guide.route || menu.get(key.split('/')[0])?.url || null })
  }

  const inBook = new Set(BOOK.parts.flatMap((p) => p.chapters))
  const orphans = [...guides.keys()].filter((k) => !inBook.has(k))
  if (orphans.length) throw new Error(`Guides not placed in src/guidance/book.js: ${orphans.join(', ')}`)

  /** Display name for a chapter whether or not its guide exists yet. */
  const labelOf = (key) => guides.get(key)?.title || menu.get(key.split('/')[0])?.label || key
  return { book: BOOK, guides, labelOf }
}

// menu-items.js uses the `@/` alias, so it cannot be imported here. Its
// entries are regular (`key: '…', label: '…', url: '…'`), so they are read.
function readMenu(source) {
  const menu = new Map()
  for (const m of source.matchAll(/key:\s*'([^']+)'/g)) {
    const chunk = source.slice(m.index, m.index + 400).split(/\bkey:/)[1] || ''
    const label = chunk.match(/label:\s*'((?:[^'\\]|\\.)*)'/)?.[1]?.replace(/\\'/g, "'")
    const url = chunk.match(/url:\s*'([^']+)'/)?.[1]
    if (!menu.has(m[1])) menu.set(m[1], { label, url })
  }
  return menu
}

/**
 * Which chapters to print. The whole book by default; --key / --part narrow it
 * to a preview while keeping book order (and the parts' dividers).
 */
export function selectChapters({ book, guides }, { keys = [], parts = [] } = {}) {
  const unknownKeys = keys.filter((k) => !guides.has(k))
  if (unknownKeys.length) throw new Error(`No guide for: ${unknownKeys.join(', ')}. Written: ${[...guides.keys()].join(', ')}`)
  const unknownParts = parts.filter((id) => !book.parts.some((p) => p.id === id))
  if (unknownParts.length) throw new Error(`No part: ${unknownParts.join(', ')}. Parts: ${book.parts.map((p) => p.id).join(', ')}`)

  const wanted = (part, key) =>
    guides.has(key) && (!keys.length && !parts.length ? true : keys.includes(key) || parts.includes(part.id))
  return new Set(book.parts.flatMap((part) => part.chapters.filter((k) => wanted(part, k))))
}
