/**
 * In-memory GET cache for the access-control pages.
 *
 * Moving between the employee list, a person's tabs and the role pages used to
 * refetch the same directory, role list and grids on every mount. Responses are
 * reused while fresh, concurrent identical requests share one flight, and the
 * last good response stays readable for an instant first paint on a revisit
 * while the page refreshes behind it.
 *
 * Any write through `permissionApi` clears everything, and the generation
 * counter stops a request that started before that write from caching its
 * now-stale answer after it.
 */

import { registerCacheClearer } from '@/utils/sessionCache'
import { subscribePermissionChanges } from '@/utils/permissionSession'

const FRESH_MS = 30 * 1000
const MAX_AGE_MS = 5 * 60 * 1000

const store = new Map()
const inflight = new Map()
let generation = 0

/** The cached value for `key` if it is recent enough to paint, else undefined. */
export const peekCache = (key) => {
  const entry = store.get(key)
  if (!entry || Date.now() - entry.at > MAX_AGE_MS) return undefined
  return entry.data
}

/**
 * Resolve `key` from cache while fresh, otherwise run `fetcher` once no matter
 * how many callers ask at the same time.
 */
export const cachedRequest = (key, fetcher, { freshMs = FRESH_MS } = {}) => {
  const entry = store.get(key)
  if (entry && Date.now() - entry.at < freshMs) return Promise.resolve(entry.data)
  if (inflight.has(key)) return inflight.get(key)

  const startedAt = generation
  const promise = fetcher()
    .then((data) => {
      if (startedAt === generation) store.set(key, { data, at: Date.now() })
      return data
    })
    .finally(() => inflight.delete(key))

  inflight.set(key, promise)
  return promise
}

/** Drop every cached response. Called after any write. */
export const invalidatePermissionCache = () => {
  generation += 1
  store.clear()
  inflight.clear()
}

// Signing in, logging out or a session ending drops the admin screens' cache too,
// and so does any permission change seen through HRM's version counter.
registerCacheClearer(invalidatePermissionCache)
subscribePermissionChanges(invalidatePermissionCache)

