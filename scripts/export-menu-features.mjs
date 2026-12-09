/**
 * Export the menu tree as JSON for HRM's `manage.py sync_menu_features`.
 *
 * The frontend used to POST this straight to `feature/bulk-create/` on every
 * boot — an unauthenticated write endpoint that could re-parent the entire
 * feature tree. That endpoint now requires an HMAC service signature, and menu
 * ingestion is a deliberate, reviewable step instead of a runtime side effect.
 *
 *   npm run export:menu
 *   # then, in TCL HRM API:
 *   python manage.py sync_menu_features --file=../TCL\ HRM\ SITE/menu-features.json
 *   python manage.py sync_menu_features --file=... --apply
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(here, '..')

const countKeys = (tree) => {
  let total = 0
  const walk = (nodes) => {
    nodes.forEach((node) => {
      total += 1
      if (node.children) walk(node.children)
    })
  }
  Object.entries(tree).forEach(([, value]) => {
    total += 1
    if (value.children) walk(value.children)
  })
  return total
}

const main = async () => {
  const publicModule = await import(
    pathToFileURL(resolve(projectRoot, 'src/assets/data/publicFeatures.js')).href
  )
  const isPublic = publicModule.isPublicFeature || (() => false)

  const builderModule = await import(
    pathToFileURL(resolve(projectRoot, 'src/assets/data/menuBuilder.js')).href
  )
  const menuModule = await import(
    pathToFileURL(resolve(projectRoot, 'src/assets/data/menu-items.js')).href
  )
  const menuItems = menuModule.MENU_ITEMS
  if (!Array.isArray(menuItems)) {
    throw new Error('MENU_ITEMS not found or not an array in src/assets/data/menu-items.js')
  }

  const tree = builderModule.extractMenuTree(menuItems, isPublic)
  const outPath = process.argv[2]
    ? resolve(process.cwd(), process.argv[2])
    : resolve(projectRoot, 'menu-features.json')

  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, `${JSON.stringify(tree, null, 2)}\n`, 'utf8')

  console.log(`Wrote ${countKeys(tree)} feature keys to ${outPath}`)
  console.log('Next: python manage.py sync_menu_features --file=<path>            # dry run')
  console.log('      python manage.py sync_menu_features --file=<path> --apply')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
