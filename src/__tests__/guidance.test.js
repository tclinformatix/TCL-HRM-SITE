import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { MENU_ITEMS } from '@/assets/data/menu-items'
import { findMenuItem } from '@/helpers/Menu'
import { GUIDE_LOADERS, GUIDE_PATHS, hasGuide, loadGuide } from '@/guidance/registry'
import { GET as getGuidanceRoute } from '@/app/api/guidance/[...key]/route'
import { validateGuide, referencedAnchors } from '@/guidance/schema'
import { anchorSelector, guideAnchor, subAnchor } from '@/guidance/anchor'
import { BOOK, workflowPosition } from '@/guidance/book'

const SRC = path.resolve(__dirname, '..')
const CONTENT = path.join(SRC, 'guidance', 'content')

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]
  )

const keys = Object.keys(GUIDE_PATHS)

let anchorIndexCache = null
const getAnchorIndex = () => {
  if (anchorIndexCache) return anchorIndexCache
  const sourceFiles = walk(path.join(SRC, 'app'))
    .concat(walk(path.join(SRC, 'components')))
    .concat(walk(path.join(SRC, 'core')))
    .filter((f) => /\.(jsx?|tsx?)$/.test(f))
  const fileEntries = sourceFiles.map((f) => ({ file: f, content: fs.readFileSync(f, 'utf8') }))
  const source = fileEntries.map((e) => e.content).join('\n')
  const derived = new Set()
  const baseIds = new Set()
  const addWithStandardParts = (id) => {
    derived.add(id)
    baseIds.add(id)
    for (const part of ['create', 'reset', 'more', 'search', 'pagination', 'submit', 'cancel', 'actions']) {
      derived.add(`${id}.${part}`)
    }
  }
  // Shared components derive sub-anchors from a JSX guideId prop (or default param guideId = '...').
  for (const [, id] of source.matchAll(/guideId\s*=\s*["']([^"']+)["']/g)) {
    addWithStandardParts(id)
  }
  // Core declarative configs (defineReportConfig / defineModuleConfig / detail.config.js)
  // supply guideId at runtime to ReportHubPage, CrudListPage, and CrudDetailsPage.
  for (const { file, content } of fileEntries) {
    const cfgMatch = content.match(/guideId\s*:\s*["']([^"']+)["']/)
    if (!cfgMatch) continue
    const id = cfgMatch[1]
    if (content.includes('defineReportConfig')) {
      baseIds.add(id)
      derived.add(id)
    } else if (content.includes('defineModuleConfig') || file.endsWith('module.config.js')) {
      // CrudListPage derives <id>.list, <id>.filters, <id>.create, <id>.edit
      // CrudWorkspaceHub derives <id>.tabs, <id>.filters
      // CrudConfigPage derives <id>.company, <id>.form, <id>.setup, <id>.defaults
      addWithStandardParts(`${id}.list`)
      addWithStandardParts(`${id}.filters`)
      addWithStandardParts(`${id}.create`)
      addWithStandardParts(`${id}.edit`)
      derived.add(`${id}.tabs`)
      derived.add(`${id}.company`)
      derived.add(`${id}.form`)
      derived.add(`${id}.setup`)
      derived.add(`${id}.defaults`)
      // Parse declared filterKeys and optional guideFilterAliases from this exact module config
      const aliasMap = {}
      const aliasBlock = content.match(/guideFilterAliases\s*:\s*\{([^}]*)\}/)
      if (aliasBlock) {
        for (const [, k, v] of aliasBlock[1].matchAll(/([\w-]+)\s*:\s*["']([^"']+)["']/g)) {
          aliasMap[k] = v
        }
      }
      const companyTarget = aliasMap.company || 'company'
      derived.add(companyTarget.includes('.') ? companyTarget : `${id}.filters.${companyTarget}`)
      const keysBlock = content.match(/filterKeys\s*:\s*\[([^\]]*)\]/)
      if (keysBlock) {
        for (const [, fk] of keysBlock[1].matchAll(/["']([^"']+)["']/g)) {
          const mapped = aliasMap[fk] || fk
          derived.add(mapped.includes('.') ? mapped : `${id}.filters.${mapped}`)
        }
      }
    } else if (file.endsWith('detail.config.js')) {
      // CrudDetailsPage derives <id>.header (with .actions via DetailsHeader) and <id>.edit (or custom editGuideId)
      addWithStandardParts(`${id}.header`)
      const editMatch = content.match(/editGuideId\s*:\s*["']([^"']+)["']/)
      addWithStandardParts(editMatch ? editMatch[1] : `${id}.edit`)
    }
  }
  // CrudListPage with explicit JSX guideId="x" (not already ending in .list/.filters/.create/.edit)
  for (const [, id] of source.matchAll(/<CrudListPage[\s\S]*?guideId=["']([^"'.]+)["']/g)) {
    addWithStandardParts(`${id}.list`)
    addWithStandardParts(`${id}.filters`)
    addWithStandardParts(`${id}.create`)
    addWithStandardParts(`${id}.edit`)
    derived.add(`${id}.filters.company`)
  }
  // Modals shared between pages take a guideId and call subAnchor(guideId, 'field.x').
  // Expand from a snapshot of baseIds only so the set never explodes.
  const baseSnapshot = [...baseIds]
  for (const [, part] of source.matchAll(/subAnchor\(guideId,\s*'([^']+)'\)/g)) {
    for (const id of baseSnapshot) derived.add(`${id}.${part}`)
  }
  // A details page shared by two routes (e.g. SettlementDetails) is given a page-level guideId,
  // with no dot in it, and builds `${guideId}.part` anchors itself.
  const pageIds = baseSnapshot.filter((id) => !id.includes('.'))
  const parts = new Set(
    [...source.matchAll(/\$\{(?:g|resolvedG)uideId\}\.([\w-]+)`/g)].map(([, part]) => part)
  )
  for (const part of parts) {
    for (const id of pageIds) addWithStandardParts(`${id}.${part}`)
  }
  anchorIndexCache = { derived, source }
  return anchorIndexCache
}

// Reads every source file once; on a busy disk that alone can outlast a test's own limit.
beforeAll(() => {
  getAnchorIndex()
}, 60_000)

beforeAll(() => {
  vi.stubGlobal('fetch', async (url) => {
    const rawUrl = String(url)
    if (!rawUrl.startsWith('/api/guidance/')) {
      throw new Error(`Unexpected fetch in guidance test: ${rawUrl}`)
    }
    const keySegments = rawUrl
      .slice('/api/guidance/'.length)
      .split('/')
      .map((part) => decodeURIComponent(part))
    return getGuidanceRoute(new Request(`http://localhost${rawUrl}`), {
      params: { key: keySegments },
    })
  })
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('guidance registry', () => {
  it('has at least one guide', () => {
    expect(keys.length).toBeGreaterThan(0)
  })

  it.each(keys)('%s maps to a menu item', (key) => {
    const menuKey = key.split('/')[0]
    expect(findMenuItem(MENU_ITEMS, menuKey), `no MENU_ITEMS entry "${menuKey}"`).toBeTruthy()
  })

  it('registers every guide file under content/', () => {
    const files = walk(CONTENT).filter((f) => f.endsWith('.guide.js'))
    const registered = Object.values(GUIDE_PATHS)
    for (const file of files) {
      const rel = path.relative(path.join(SRC, 'guidance'), file).split(path.sep).join('/')
      expect(registered.includes(rel), `${rel} is not in registry.js`).toBe(true)
    }
  })

  it('reports unknown keys as absent and returns 404 from API route', async () => {
    expect(hasGuide('definitely-not-a-page')).toBe(false)
    expect(hasGuide(undefined)).toBe(false)
    expect(await loadGuide('definitely-not-a-page')).toBeNull()
    expect(typeof GUIDE_LOADERS[keys[0]]).toBe('function')
    const res = await getGuidanceRoute(new Request('http://localhost/api/guidance/missing'), {
      params: { key: ['missing'] },
    })
    expect(res.status).toBe(404)
  })
})

describe('user guide book (src/guidance/book.js)', () => {
  const chapters = BOOK.parts.flatMap((p) => p.chapters)

  it('lists every chapter once', () => {
    const dupes = chapters.filter((k, i) => chapters.indexOf(k) !== i)
    expect(dupes).toEqual([])
  })

  it('only uses menu keys', () => {
    const unknown = chapters.filter((k) => !findMenuItem(MENU_ITEMS, k.split('/')[0]))
    expect(unknown).toEqual([])
  })

  it('places every registered guide in the workflow', () => {
    const orphans = keys.filter((k) => !chapters.includes(k))
    expect(orphans, 'add these keys to a part in book.js').toEqual([])
  })

  it('gives parts an id, title, summary and colour', () => {
    for (const p of BOOK.parts) {
      expect(p.id && p.title && p.summary && /^#[0-9a-f]{6}$/i.test(p.color)).toBeTruthy()
    }
  })

  it('reports a chapter position with neighbours', () => {
    const pos = workflowPosition('company')
    expect(pos.part.id).toBe('organisation')
    expect(pos.step).toBe(4)
    expect(pos.previous).toBe('company-group/detail')
    expect(pos.next).toBe('company/detail')
    expect(workflowPosition('not-in-book')).toBeNull()
  })
})

describe.each(keys)('guide %s', (key) => {
  it('loads, matches its key and passes validation', async () => {
    const guide = await loadGuide(key)
    expect(guide.key).toBe(key)
    expect(validateGuide(guide)).toEqual([])
  })

  it('has every anchor it uses present in the source', async () => {
    const guide = await loadGuide(key)
    const { derived, source } = getAnchorIndex()
    const missing = [...new Set(referencedAnchors(guide))].filter(
      (a) => !derived.has(a) && !source.includes(`'${a}'`) && !source.includes(`"${a}"`)
    )
    expect(missing, 'anchors with no data-guide in the code').toEqual([])
  })
})

describe('validateGuide', () => {
  const base = { key: 'x', version: 1, title: 'X', module: 'M', summary: 's', updated: '2026-01-01' }

  it('accepts a minimal guide', () => {
    expect(validateGuide(base)).toEqual([])
  })

  it('rejects anchors from another guide, duplicates and undeclared flow anchors', () => {
    const errors = validateGuide({
      ...base,
      actions: [
        { anchor: 'y.create', label: 'a', does: 'b' },
        { anchor: 'x.a', label: 'a', does: 'b' },
        { anchor: 'x.a', label: 'a', does: 'b' },
      ],
      flows: [{ id: 'f', title: 'F', steps: [{ title: 't', text: 'x', anchor: 'x.nope' }] }],
    })
    expect(errors.join('\n')).toMatch(/must start with "x\."/)
    expect(errors.join('\n')).toMatch(/duplicate anchor "x\.a"/)
    expect(errors.join('\n')).toMatch(/not declared/)
  })

  it('validates entry for detail guides', () => {
    expect(validateGuide({ ...base, key: 'x/detail', entry: { row: 'x.list' } })).toEqual([])
    expect(validateGuide({ ...base, key: 'x/detail', entry: {} }).join()).toMatch(/entry\.row is required/)
    expect(validateGuide({ ...base, key: 'x/detail', entry: { row: 'y.list' } }).join()).toMatch(/must start with the menu key/)
  })

  it('requires an anchor for next: click', () => {
    const errors = validateGuide({ ...base, flows: [{ id: 'f', title: 'F', steps: [{ title: 't', text: 'x', next: 'click' }] }] })
    expect(errors.join('\n')).toMatch(/next needs an anchor/)
  })
})

describe('anchor helpers', () => {
  it('builds props and selectors', () => {
    expect(guideAnchor('a.b')).toEqual({ 'data-guide': 'a.b' })
    expect(guideAnchor()).toEqual({})
    expect(subAnchor('a', 'create')).toEqual({ 'data-guide': 'a.create' })
    expect(subAnchor(undefined, 'create')).toEqual({})
    expect(anchorSelector('a"b')).toBe('[data-guide="a\\"b"]')
  })
})
