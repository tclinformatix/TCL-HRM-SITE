import { MENU_ITEMS, PUBLIC_FEATURES, isPublicFeature } from '@/config/navigationRegistry'
import { NextResponse } from 'next/server'

const isPublic = isPublicFeature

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
    publicItems: PUBLIC_FEATURES,
    topLevelCount: Object.keys(tree).length,
    features: tree,
  })
}
