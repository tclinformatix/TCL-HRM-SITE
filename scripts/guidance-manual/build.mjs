#!/usr/bin/env node
/**
 * Builds the Nexora User Guide: ONE book, in workflow order, from the in-app
 * page guides (src/guidance) and the book spine (src/guidance/book.js).
 *
 *   npm run guide:pdf                        the whole book → NEXORA USER GUIDES/Nexora User Guide.pdf
 *   npm run guide:pdf -- --key company       preview chapters (repeatable) → .guide-build/preview/
 *   npm run guide:pdf -- --part organisation preview one part
 *   npm run guide:pdf -- --reuse-shots       text-only rebuild: reuse the last screenshots
 *   npm run guide:pdf -- --unconfigured-company <id>
 *                                            company with nothing set up, for flows marked
 *                                            company: 'unconfigured' (first-time setup)
 *
 * The book is rebuilt whole every time. Adding a guide fills its place in the
 * spine; chapter numbers, page numbers, contents and index all re-flow.
 *
 * Needs the app running (default http://localhost:3000, --base to change) and
 * a signed-in session: E2E_USERNAME / E2E_PASSWORD, or a saved --state file
 * (default .auth/user.json, shared with the Playwright e2e tests).
 *
 * Output folder defaults to "../NEXORA USER GUIDES" next to this repo, or
 * NEXORA_GUIDES_OUT. Screenshots and HTML go to .guide-build/ (gitignored).
 *
 * See Nexora Developer Documentations/NEXORA FRONTEND/ui-guidance/05-pdf-manual-pipeline.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadBook, selectChapters } from './lib/guides.mjs'
import { openBrowser, captureGuide } from './lib/capture.mjs'
import { planBook, renderBook, markerIds } from './lib/render.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..')
const WORK = path.join(ROOT, '.guide-build')
const SHOTS_MANIFEST = path.join(WORK, 'shots.json')

function parseArgs(argv) {
  const args = { keys: [], parts: [], reuseShots: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const next = () => argv[++i]
    if (a === '--key') args.keys.push(next())
    else if (a === '--part') args.parts.push(next())
    else if (a === '--base') args.base = next()
    else if (a === '--out') args.out = next()
    else if (a === '--state') args.state = next()
    else if (a === '--unconfigured-company') args.unconfiguredCompany = next()
    else if (a === '--edition') args.edition = next()
    else if (a === '--reuse-shots') args.reuseShots = true
    else if (a === '--all') continue // the default; kept for old habits
    else if (a === '--help' || a === '-h') args.help = true
    else throw new Error(`Unknown option ${a}`)
  }
  return args
}

/** Page each marker landed on, read back from a render (needs pdftotext). */
function findPageNumbers(pdfPath, ids) {
  let pages
  try {
    pages = execFileSync('pdftotext', [pdfPath, '-'], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }).split('\f')
  } catch {
    console.warn('  pdftotext not found: contents and index keep their links but get no page numbers (apt install poppler-utils).')
    return {}
  }
  const found = {}
  pages.forEach((text, i) => {
    for (const m of text.replace(/[ \t]+/g, '').matchAll(/@@([a-z0-9-]+)@@/g)) if (!found[m[1]]) found[m[1]] = i + 1
  })
  const missing = ids.filter((id) => !found[id])
  if (missing.length) console.warn(`  ${missing.length} index markers not found (e.g. ${missing.slice(0, 3).join(', ')})`)
  return found
}

async function printPdf(page, htmlPath, pdfPath, footerTitle) {
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle' }).catch(() => page.goto(pathToFileURL(htmlPath).href))
  await page.evaluate(() => document.fonts.ready)
  await page.emulateMedia({ media: 'print' })
  await page.pdf({
    path: pdfPath,
    preferCSSPageSize: true, // margins and the full-bleed cover/divider pages come from manual.css
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: `<div style="width:100%;font:7.5px Inter,system-ui,sans-serif;color:#9ca3af;padding:0 16mm;display:flex;justify-content:space-between">
      <span>${footerTitle}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
    outline: true, // PDF bookmarks from the headings
    tagged: true, // accessible, searchable structure
  })
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0])
    return
  }

  const preview = args.keys.length > 0 || args.parts.length > 0
  const outDir = preview
    ? path.join(WORK, 'preview')
    : path.resolve(args.out || process.env.NEXORA_GUIDES_OUT || path.join(ROOT, '..', 'NEXORA USER GUIDES'))
  const base = args.base || process.env.NEXORA_APP_URL || 'http://localhost:3000'
  const state = path.resolve(ROOT, args.state || '.auth/user.json')
  const edition = args.edition || new Date().toISOString().slice(0, 10)
  const css = fs.readFileSync(path.join(HERE, 'template', 'manual.css'), 'utf8')
  // Official marks, trimmed copies of src/assets/images/{logo-light,tcl_informatix_logo}.png,
  // inlined so the HTML is self-contained.
  const dataUri = (file) => `data:image/png;base64,${fs.readFileSync(path.join(HERE, 'template', 'assets', file)).toString('base64')}`
  const logos = { nexoraLight: dataUri('nexora-logo-light.png'), nexoraDark: dataUri('nexora-logo-dark.png'), tcl: dataUri('tcl-informatix-logo.png') }

  const data = await loadBook(ROOT)
  const selected = selectChapters(data, args)
  if (!selected.size) throw new Error('No written guides to print yet.')
  const plan = planBook(data, selected)
  console.log(`${preview ? 'Preview' : 'Book'}: ${selected.size} chapter(s), ${plan.writtenSteps}/${plan.totalSteps} workflow steps written → ${outDir}`)

  fs.mkdirSync(WORK, { recursive: true })
  const previous = fs.existsSync(SHOTS_MANIFEST) ? JSON.parse(fs.readFileSync(SHOTS_MANIFEST, 'utf8')) : {}
  const shots = {}

  const { browser, page } = await openBrowser({
    baseUrl: base,
    storageState: args.reuseShots ? null : state,
    username: args.reuseShots ? null : process.env.E2E_USERNAME,
    password: args.reuseShots ? null : process.env.E2E_PASSWORD,
    viewport: { width: 1440, height: 900 },
    scale: 2,
    skipSignIn: args.reuseShots,
  })

  try {
    for (const key of selected) {
      const guide = data.guides.get(key)
      if (args.reuseShots) {
        if (!previous[key]) throw new Error(`--reuse-shots: no screenshots for "${key}" yet. Run once without it.`)
        shots[key] = previous[key]
        continue
      }
      console.log(`• ${key} (${guide.route})`)
      shots[key] = await captureGuide(page, guide, WORK, console.log, {
        unconfiguredCompany: args.unconfiguredCompany || process.env.GUIDE_UNCONFIGURED_COMPANY || null,
      })
    }
    fs.writeFileSync(SHOTS_MANIFEST, JSON.stringify({ ...previous, ...shots }, null, 2))

    const pdfPage = await browser.newPage()
    const generatedAt = new Date().toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })
    const htmlPath = path.join(WORK, preview ? 'preview.html' : 'book.html')
    const pdfPath = path.join(outDir, preview ? 'Nexora User Guide (preview).pdf' : 'Nexora User Guide.pdf')
    fs.mkdirSync(outDir, { recursive: true })
    const render = (opts) => renderBook({ data, plan, shots, css, edition, generatedAt, logos, ...opts })
    const footer = `Nexora User Guide · Edition ${edition}${preview ? ' · PREVIEW' : ''}`

    // Pass 1: with markers, to learn where everything landed.
    fs.writeFileSync(htmlPath, render({ markers: true }))
    await printPdf(pdfPage, htmlPath, pdfPath, footer)
    const ids = markerIds(plan)
    if (process.env.GUIDE_DEBUG) fs.copyFileSync(pdfPath, path.join(WORK, 'pass1.pdf'))
    const pageNumbers = findPageNumbers(pdfPath, ids)

    // Pass 2: the real thing -- page numbers in, markers out.
    fs.writeFileSync(htmlPath, render({ markers: false, pageNumbers }))
    await printPdf(pdfPage, htmlPath, pdfPath, footer)

    console.log(`\nWrote ${path.relative(path.join(ROOT, '..'), pdfPath)}`)
  } finally {
    await browser.close()
  }
}

main().catch((err) => {
  console.error(`\n✖ ${err.message}`)
  process.exit(1)
})
