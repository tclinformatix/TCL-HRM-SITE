'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { authenticatedFetch } from '@/utils/secureTokenManager'

/**
 * The analytics workspace's data layer.
 *
 * One hook, both backends. NEXORA runs two independent Django services on two
 * hosts and there is no gateway between them, so a dashboard that shows HRM
 * headcount next to ERP purchase orders has to talk to both. The manifest says
 * which service owns each widget; this hook turns that into a request.
 *
 * What it does that a bare `fetch` in a `useEffect` does not:
 *
 * - **De-duplicates.** Widgets share a key, and a key has at most one request in
 *   flight. The approval summary is read by the header badge and by the panel;
 *   that is one call, not two.
 * - **Serves stale while revalidating.** Changing a filter and changing it back
 *   repaints instantly from cache and refreshes underneath. The old dashboards
 *   blanked every card on every filter change.
 * - **Never resets your filters.** Nothing here navigates or reloads; refreshing
 *   is a background fetch that swaps the data in place.
 * - **Distinguishes "denied" from "broken".** A 403 is a state the workspace
 *   renders as an explanation, not as a red error box.
 *
 * ### The response envelope
 *
 * Two shapes exist across the two services and this hook is where they are
 * reconciled, once, instead of in every widget:
 *
 * - Analytics providers wrap: `{data, computed_at, is_stale, cache, meta}` --
 *   matching ERP's pre-existing planning-and-forecasting cockpit.
 * - The Approval Center is flat: `{service, generated_at, is_stale, cache,
 *   total, groups}` -- it is read by a panel that concatenates both services'
 *   groups, so a `data` wrapper would buy nothing.
 *
 * `data` is the payload in both cases, and `computedAt` is the freshness stamp
 * in both cases. Widgets see one contract.
 */

const SERVICE_BASES = {
  hrm: BaseURL,
  erp: ERP_BASE_URL,
}

/** key -> {envelope, error, status, at, promise} */
const store = new Map()
/** key -> Set<() => void>, so a write reaches every mounted reader of that key */
const subscribers = new Map()

const STALE_AFTER_MS = 30_000

// ---------------------------------------------------------------------------
// Traffic shaping
//
// A dashboard is 10-20 widgets, and they all mount in the same tick. Each one
// used to run its own `setInterval` and its own focus listener, so the whole
// page polled in lockstep, two readers of one key polled it twice, and coming
// back to the tab fired every widget at once. Across a whole office behind one
// NAT address that produced the request spikes the host's abuse filter read as
// a DoS. Three rules fix the shape without changing what any widget sees:
//
// - one poller per key, at the shortest interval its readers ask for (never
//   below MIN_POLL_SECONDS), with each tick jittered so keys drift apart;
// - one focus sweep for the whole page instead of one listener per widget;
// - at most MAX_CONCURRENT dashboard requests on the wire; the rest queue.

const MIN_POLL_SECONDS = 120
const MAX_CONCURRENT = 4

let active = 0
const waiting = []

/** Wait for a request slot. `urgent` (the refresh button) jumps the queue. */
const acquire = (urgent) => new Promise((resolve) => {
  if (active < MAX_CONCURRENT) {
    active += 1
    resolve()
  } else if (urgent) {
    waiting.unshift(resolve)
  } else {
    waiting.push(resolve)
  }
})

/** Hand the slot straight to the next waiter, or free it. */
const release = () => {
  const next = waiting.shift()
  if (next) next()
  else active -= 1
}

const isHidden = () => typeof document !== 'undefined' && document.hidden
const jitter = (ms) => Math.round(ms * (0.8 + Math.random() * 0.4))

/** key -> {url, readers: Map<id, {seconds, onFocus}>, period, timer} */
const pollers = new Map()
let nextReaderId = 0

const periodOf = (poller) => {
  let shortest = Infinity
  poller.readers.forEach(({ seconds }) => {
    if (seconds > 0) shortest = Math.min(shortest, seconds)
  })
  return shortest === Infinity ? 0 : Math.max(shortest, MIN_POLL_SECONDS) * 1000
}

const tick = (key) => {
  const poller = pollers.get(key)
  if (!poller) return
  poller.timer = null
  const entry = store.get(key)
  // An action on the page may have revalidated this key a moment ago.
  const recent = entry?.at && Date.now() - entry.at < poller.period / 2
  // Polling a hidden tab burns the user's battery and the server's capacity
  // to redraw something nobody is looking at.
  if (!isHidden() && !recent) request(key, poller.url, { refresh: false })
  arm(key, true)
}

/** (Re)schedule a key's next poll. Left alone when its period has not changed. */
function arm(key, force = false) {
  const poller = pollers.get(key)
  if (!poller) return
  const period = periodOf(poller)
  if (!force && period === poller.period && (poller.timer || !period)) return
  clearTimeout(poller.timer)
  poller.timer = null
  poller.period = period
  if (period) poller.timer = setTimeout(() => tick(key), jitter(period))
}

let lastFocusSweep = 0

/** Coming back to the tab: refetch stale keys, through the request queue. */
const focusSweep = () => {
  if (isHidden()) return
  const now = Date.now()
  // `focus` and `visibilitychange` usually fire together; sweep once.
  if (now - lastFocusSweep < 1000) return
  lastFocusSweep = now
  pollers.forEach((poller, key) => {
    let wantsFocus = false
    poller.readers.forEach(({ onFocus }) => {
      if (onFocus) wantsFocus = true
    })
    if (!wantsFocus) return
    const entry = store.get(key)
    if (entry?.promise) return
    const staleAfter = Math.max(STALE_AFTER_MS, poller.period / 2)
    if (!entry || now - entry.at > staleAfter) request(key, poller.url, { refresh: false })
  })
}

let focusBound = false
const bindFocusSweep = () => {
  if (focusBound || typeof window === 'undefined') return
  focusBound = true
  window.addEventListener('focus', focusSweep)
  document.addEventListener('visibilitychange', focusSweep)
}

/** A mounted reader's polling and focus needs. Returns its unregister. */
const registerReader = (key, url, seconds, onFocus) => {
  let poller = pollers.get(key)
  if (!poller) {
    poller = { url, readers: new Map(), period: 0, timer: null }
    pollers.set(key, poller)
  }
  poller.url = url
  const id = nextReaderId++
  poller.readers.set(id, { seconds: seconds || 0, onFocus: Boolean(onFocus) })
  arm(key)
  if (onFocus) bindFocusSweep()

  return () => {
    poller.readers.delete(id)
    if (poller.readers.size === 0) {
      clearTimeout(poller.timer)
      if (pollers.get(key) === poller) pollers.delete(key)
    } else {
      arm(key)
    }
  }
}

// ---------------------------------------------------------------------------
// Cache plumbing

const notify = (key) => {
  const listeners = subscribers.get(key)
  if (listeners) listeners.forEach((fn) => fn())
}

const subscribe = (key, fn) => {
  if (!subscribers.has(key)) subscribers.set(key, new Set())
  subscribers.get(key).add(fn)
  return () => {
    const listeners = subscribers.get(key)
    if (!listeners) return
    listeners.delete(fn)
    if (listeners.size === 0) subscribers.delete(key)
  }
}

/**
 * Drop cached entries and make every mounted reader refetch from nothing.
 *
 * The hard form. Every matching widget loses its data, so every one of them
 * falls back to its loading state -- a spinner where a panel was -- until the
 * refetch lands. That is correct when the cached answer is KNOWN WRONG in a way
 * that would mislead if shown for another second, and it is what a company or
 * permission change needs.
 *
 * It is the wrong tool after an action the user just took on this page. See
 * `revalidateDashboard`, which is what those call sites want and what they now
 * use: approving one row should not blank the queue it was in, the badge above
 * it and the three panels beside it.
 *
 * A bare `invalidateDashboard()` clears everything.
 */
export const invalidateDashboard = (prefix = '') => {
  const keys = [...store.keys()].filter((key) => key.includes(prefix))
  keys.forEach((key) => store.delete(key))
  keys.forEach(notify)
}

/**
 * Refetch matching entries in the background, KEEPING what is on screen.
 *
 * The difference from `invalidateDashboard` is the whole point of it. That one
 * deletes the entry, so `data` becomes null, `isLoading` becomes true, and every
 * widget reading the key throws away its content and draws a spinner. On a page
 * where six widgets share a prefix -- which is every page here -- approving a
 * single leave request took the entire section down and rebuilt it, for perhaps
 * two seconds, to change one row.
 *
 * This marks the entries stale and re-requests them. The envelope stays, so
 * readers keep rendering their current values, report `isRefreshing` rather than
 * `isLoading`, and swap in the new numbers when they arrive. Nothing flashes,
 * nothing scrolls, no chart re-animates.
 *
 * `entry.at = 0` is not cosmetic: it defeats the `STALE_AFTER_MS` freshness
 * check, so a widget that mounts a moment later -- a modal opening, a tab
 * switching -- fetches instead of serving the answer we already know is behind.
 *
 * An entry with no `url` cannot be re-requested and is dropped instead, which
 * cannot currently happen (every entry is written by `request`, which records
 * its url) but is the safe direction if it ever does.
 */
export const revalidateDashboard = (prefix = '') => {
  const stale = []
  store.forEach((entry, key) => {
    if (!key.includes(prefix)) return
    if (!entry?.url) {
      stale.push(key)
      return
    }
    entry.at = 0
    request(key, entry.url, { refresh: false })
    notify(key)
  })
  stale.forEach((key) => store.delete(key))
  stale.forEach(notify)
}

export const resolveBaseUrl = (service, override) => {
  if (override) return override.replace(/\/+$/, '')
  return (SERVICE_BASES[service] || BaseURL).replace(/\/+$/, '')
}

/**
 * Params in a stable order, with empty values dropped.
 *
 * Stable because the query string is half the cache key: `{company: 1, from: x}`
 * and `{from: x, company: 1}` are the same request and must not be fetched
 * twice. Empty values are dropped so that clearing a filter returns to exactly
 * the key the unfiltered view already cached.
 */
const buildQuery = (params) => {
  const search = new URLSearchParams()
  Object.keys(params || {})
    .sort()
    .forEach((name) => {
      const value = params[name]
      if (value === undefined || value === null || value === '') return
      if (Array.isArray(value)) {
        if (value.length) search.set(name, value.join(','))
        return
      }
      search.set(name, String(value))
    })
  const query = search.toString()
  return query ? `?${query}` : ''
}

/** What the widget should render, which is not always "an error occurred". */
const classify = (response) => {
  if (response.status === 403) return 'forbidden'
  if (response.status === 404) return 'missing'
  return 'error'
}

const readError = async (response) => {
  try {
    const body = await response.json()
    return {
      message: body?.error || body?.detail || body?.message || 'This widget could not be loaded.',
      code: body?.code || null,
      status: response.status,
    }
  } catch {
    return {
      message: response.status === 403
        ? 'You do not have permission to view this.'
        : 'This widget could not be loaded.',
      code: null,
      status: response.status,
    }
  }
}

/**
 * Normalise both envelopes to one shape.
 *
 * A body with a `data` key is a provider envelope; anything else is its own
 * payload. `meta` carries the provider key and the filters the backend actually
 * applied, which is what lets a widget say "location filter ignored" honestly
 * instead of charting a population the filter never reached.
 */
const normalise = (body) => ({
  data: body && typeof body === 'object' && 'data' in body ? body.data : body,
  computedAt: body?.computed_at || body?.generated_at || null,
  isStale: Boolean(body?.is_stale),
  cache: body?.cache || null,
  meta: body?.meta || null,
  service: body?.service || null,
})

const request = async (key, url, { refresh }) => {
  const existing = store.get(key)
  // One request per key. Two widgets mounting in the same tick share it; a
  // forced refresh gets its own, because the point of pressing refresh is not
  // to join the request that is already returning the number you distrust.
  if (existing?.promise && !refresh) return existing.promise

  const target = refresh
    ? `${url}${url.includes('?') ? '&' : '?'}refresh=true`
    : url

  const promise = (async () => {
    await acquire(refresh)
    try {
      const response = await authenticatedFetch(target, { method: 'GET' })
      if (!response.ok) {
        const error = await readError(response)
        store.set(key, { url, envelope: existing?.envelope || null, error, status: classify(response), at: Date.now() })
        return
      }
      const body = await response.json()
      store.set(key, { url, envelope: normalise(body), error: null, status: 'ready', at: Date.now() })
    } catch (error) {
      // A network failure or an expired session. Whatever was already on screen
      // stays there, marked stale, rather than the tab emptying itself.
      store.set(key, {
        url,
        envelope: existing?.envelope || null,
        error: { message: error?.message || 'The request failed.', code: null, status: 0 },
        status: 'error',
        at: Date.now(),
      })
    } finally {
      release()
      const entry = store.get(key)
      if (entry) delete entry.promise
      notify(key)
    }
  })()

  // `url` is recorded on the entry so `revalidateDashboard` can re-issue a
  // request for a key it was handed by prefix, without a mounted reader to ask
  // for the url. Without it, refreshing after an action could only be done by
  // deleting the entry -- which is exactly the blanking it exists to avoid.
  store.set(key, { ...(store.get(key) || {}), url, promise })
  return promise
}

// ---------------------------------------------------------------------------

/**
 * @param {object}   options
 * @param {string}   options.endpoint        path, e.g. '/api/dashboard/approvals/summary/'
 * @param {string}   [options.service='hrm'] 'hrm' | 'erp'
 * @param {string}   [options.baseUrl]       manifest-supplied origin, overrides `service`
 * @param {object}   [options.params]        query params; empty values dropped
 * @param {boolean}  [options.enabled=true]  false parks the hook without fetching
 * @param {number}   [options.refreshSeconds] background poll interval, 0 to disable
 * @param {boolean}  [options.refreshOnFocus] refetch when the tab regains focus
 *
 * @returns {{data, envelope, error, status, isLoading, isRefreshing, computedAt,
 *            cache, meta, refetch, refresh}}
 *   `status` is 'idle' | 'loading' | 'ready' | 'forbidden' | 'missing' | 'error'.
 *   `refetch()` revalidates quietly; `refresh()` asks the backend to bypass its
 *   own cache, which needs the `refresh` action and is the button, not the poll.
 */
export function useDashboardQuery({
  endpoint,
  service = 'hrm',
  baseUrl,
  params,
  enabled = true,
  refreshSeconds = 0,
  refreshOnFocus = false,
}) {
  const base = resolveBaseUrl(service, baseUrl)
  // Serialised so that a caller passing an object literal every render -- which
  // every caller does -- does not restart the effect on every render.
  // An endpoint may already carry a query string: the Approval Center's group
  // chips come back from the backend as ready-made `queue_url`s with the right
  // filter already on them, precisely so the frontend never has to know that
  // HRM filters by `workflow` and ERP by `content_type`.
  const query = buildQuery(params)
  const joined = endpoint
    ? `${endpoint}${query ? (endpoint.includes('?') ? `&${query.slice(1)}` : query) : ''}`
    : null
  const key = joined ? `${service}|${base}${joined}` : null
  const url = key ? `${base}${joined}` : null

  const [, forceRender] = useState(0)
  const rerender = useCallback(() => forceRender((n) => n + 1), [])
  const keyRef = useRef(key)
  keyRef.current = key

  useEffect(() => {
    if (!key || !enabled) return undefined
    const unsubscribe = subscribe(key, rerender)
    const entry = store.get(key)
    const fresh = entry?.at && Date.now() - entry.at < STALE_AFTER_MS
    if (!entry || (!entry.promise && !fresh)) {
      request(key, url, { refresh: false })
    }
    // Repaint immediately from whatever is cached, then let the request above
    // swap it: this is what stops a filter change from blanking the page.
    rerender()
    return unsubscribe
  }, [key, url, enabled, rerender])

  // Polling and focus refetch are shared per key (see "Traffic shaping").
  useEffect(() => {
    if (!key || !enabled || (!refreshSeconds && !refreshOnFocus)) return undefined
    return registerReader(key, url, refreshSeconds, refreshOnFocus)
  }, [key, url, enabled, refreshSeconds, refreshOnFocus])

  const entry = key ? store.get(key) : null
  const refetch = useCallback(
    () => (keyRef.current ? request(keyRef.current, url, { refresh: false }) : Promise.resolve()),
    [url],
  )
  const refresh = useCallback(
    () => (keyRef.current ? request(keyRef.current, url, { refresh: true }) : Promise.resolve()),
    [url],
  )

  return useMemo(() => {
    const envelope = entry?.envelope || null
    const hasData = envelope !== null
    let status = 'idle'
    if (!enabled || !key) status = 'idle'
    else if (entry?.status && (hasData || entry.status !== 'ready')) status = entry.status
    else status = 'loading'

    return {
      data: envelope?.data ?? null,
      envelope,
      error: entry?.error || null,
      status,
      // Only the first paint is a loading state. A revalidation behind existing
      // data is `isRefreshing`, so widgets keep their content and show a hint.
      isLoading: status === 'loading' && !hasData,
      isRefreshing: Boolean(entry?.promise) && hasData,
      computedAt: envelope?.computedAt || null,
      cache: envelope?.cache || null,
      meta: envelope?.meta || null,
      refetch,
      refresh,
    }
    // `entry` is a plain object replaced on every write, so identity is the
    // correct dependency; `forceRender` is what re-reads it.
  }, [entry, entry?.at, entry?.promise, enabled, key, refetch, refresh])
}

export default useDashboardQuery
