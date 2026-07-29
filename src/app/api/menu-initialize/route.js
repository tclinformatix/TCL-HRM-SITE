// app/api/menu-initialize/route.js
import { MENU_ITEMS } from '@/assets/data/menu-items'
import { NextResponse } from 'next/server'

/**
 * Menu feature inspection.
 *
 * This route used to POST the whole menu tree to HRM's
 * `feature/bulk-create/` on every boot. That endpoint was `AllowAny` with no
 * signature check, so any unauthenticated caller could rewrite or re-parent the
 * feature tree — and doing it as a runtime side effect meant a menu edit
 * silently mutated authorization data with nobody reviewing it.
 *
 * `feature/bulk-create/` now requires an HMAC service signature, and feature
 * ingestion is an explicit step:
 *
 *   npm run export:menu
 *   python manage.py sync_menu_features --file=menu-features.json           # dry run
 *   python manage.py sync_menu_features --file=menu-features.json --apply
 *
 * The route is kept because `MenuAPIInitializer` (mounted in the root layout)
 * calls it and expects a success envelope. It no longer writes anything; GET
 * returns the tree the export script would produce, which is useful for
 * diffing what the frontend believes against what HRM has.
 */

// Menu keys everyone can reach without a grant; not permission features.
const PUBLIC_MENU_ITEMS = ['analytics', 'settings']

const isPublic = (key) => PUBLIC_MENU_ITEMS.includes(key)

const toNode = (item) => {
  const children = (item.children ?? [])
    .filter((child) => !child.isTitle && !isPublic(child.key))
    .map(toNode)

  return {
    key: item.key,
    label: item.label,
    ...(children.length ? { children } : {}),
  }
}

const extractMenuTree = (menuItems) => {
  const result = {}
  menuItems.forEach((item) => {
    if (item.isTitle || isPublic(item.key)) return

    const children = (item.children ?? [])
      .filter((child) => !child.isTitle && !isPublic(child.key))
      .map(toNode)

    result[item.key] = {
      label: item.label,
      ...(children.length ? { children } : {}),
    }
  })
  return result
}

export async function POST() {
  // Deliberately a no-op. Kept so the existing initializer resolves cleanly
  // rather than surfacing a failure the user cannot act on.
  return NextResponse.json({
    success: true,
    message:
      'Menu features are synced out-of-band via `npm run export:menu` + `manage.py sync_menu_features`.',
    synced: false,
  })
}

export async function GET() {
  const tree = extractMenuTree(MENU_ITEMS)
  return NextResponse.json({
    success: true,
    publicItems: PUBLIC_MENU_ITEMS,
    topLevelCount: Object.keys(tree).length,
    features: tree,
  })
}
