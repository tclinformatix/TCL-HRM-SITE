import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { NextResponse } from 'next/server'
import { GUIDE_PATHS } from '@/guidance/registry'
import { defineGuide } from '@/guidance/schema'

const GUIDANCE_DIR = path.resolve(process.cwd(), 'src', 'guidance')
const IS_PROD = process.env.NODE_ENV === 'production'
const prodCache = new Map()

function readGuideFromDisk(key, relPath) {
  if (IS_PROD && prodCache.has(key)) {
    return prodCache.get(key)
  }

  const resolvedPath = path.resolve(GUIDANCE_DIR, relPath)
  if (!resolvedPath.startsWith(GUIDANCE_DIR + path.sep)) {
    throw new Error(`Invalid guide path for key "${key}"`)
  }

  const rawSource = fs.readFileSync(resolvedPath, 'utf8')
  const transformed = rawSource
    .replace(/^\s*import\s+[^;]+from\s+['"][^'"]+['"]\s*;?\s*$/gm, '')
    .replace(/\bexport\s+default\s+/, 'module.exports = ')

  const mod = { exports: null }
  vm.runInNewContext(transformed, { module: mod, defineGuide }, { filename: resolvedPath })

  if (!mod.exports || typeof mod.exports !== 'object') {
    throw new Error(`Guide "${key}" did not export an object`)
  }

  if (IS_PROD) {
    prodCache.set(key, mod.exports)
  }
  return mod.exports
}

export async function GET(_request, context) {
  const segments = (await context?.params)?.key
  const key = Array.isArray(segments) ? segments.join('/') : ''

  if (!key || !Object.prototype.hasOwnProperty.call(GUIDE_PATHS, key)) {
    return NextResponse.json({ error: 'Guide not found' }, { status: 404 })
  }

  try {
    const guide = readGuideFromDisk(key, GUIDE_PATHS[key])
    return NextResponse.json(guide, {
      headers: {
        'Cache-Control': IS_PROD
          ? 'public, max-age=3600, stale-while-revalidate=86400'
          : 'no-store',
      },
    })
  } catch (err) {
    console.error(`[guidance] Failed to serve guide "${key}":`, err)
    return NextResponse.json({ error: 'Failed to load guide' }, { status: 500 })
  }
}
