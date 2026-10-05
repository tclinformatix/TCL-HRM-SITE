'use client'

/**
 * Guidance state for the admin layout: which guide is open, whether the panel,
 * a tour or the field hints are showing, and the loaded guide itself.
 *
 * It sits in src/app/(admin)/layout.jsx beside NexoraAIProvider for the same
 * reason: the trigger lives in the page header and the panel is a sibling of
 * the page, so the state has to sit above both.
 *
 * Cost on a page that never opens help: this file, the registry map and the
 * button. The panel, tour and beacons (GuideLayer) and the guide content are
 * separate chunks, fetched on the first hover/focus of the help button and
 * mounted on the first open -- see `prefetch` and GuidanceOutlet.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { MENU_ITEMS } from '@/assets/data/menu-items'
import { hasGuide, loadGuide } from './registry'

const GuidanceContext = createContext(null)

const SEEN_PREFIX = 'nexora.guide.seen.'

// localStorage can throw (private mode, blocked storage); "seen" is a nicety.
const readSeen = (key) => {
  try {
    const v = window.localStorage.getItem(SEEN_PREFIX + key)
    return v ? Number(v) : 0
  } catch {
    return 0
  }
}
const isSeen = (key) => readSeen(key) > 0
const writeSeen = (key, version) => {
  try {
    window.localStorage.setItem(SEEN_PREFIX + key, String(version))
  } catch {
    /* ignore */
  }
}

// Exact URL match only. getMenuItemFromURL also matches by prefix, which would
// show the list page's guide on its detail pages; those pass guideKey instead.
const findKeyForPath = (items, path) => {
  for (const item of items || []) {
    if (item.url && (item.url.replace(/\/+$/, '') || '/') === path) return item.key
    const found = findKeyForPath(item.children, path)
    if (found) return found
  }
  return null
}

export const loadGuideLayer = () => import('./components/GuideLayer')

export function GuidanceProvider({ children }) {
  const pathname = usePathname()
  const routeKey = useMemo(() => findKeyForPath(MENU_ITEMS, (pathname || '').replace(/\/+$/, '') || '/'), [pathname])

  const [activeKey, setActiveKey] = useState(null)
  const [entry, setEntry] = useState({ key: null, status: 'idle', guide: null, seenVersion: 0 })
  const [panelOpen, setPanelOpen] = useState(false)
  const [tour, setTour] = useState(null) // { title, steps, index, returnToPanel }
  const [hints, setHints] = useState(false)
  const [activated, setActivated] = useState(false) // GuideLayer mounted at least once
  // The key the page's help button shows, which differs from routeKey on
  // sub-views that pass <PageTitle guideKey=… />. GuideButton registers it.
  const [pageKey, setPageKey] = useState(null)
  const requestRef = useRef(0)

  const prefetch = useCallback((key) => {
    if (!hasGuide(key)) return
    loadGuide(key).catch(() => {})
    loadGuideLayer().catch(() => {})
  }, [])

  const ensureLoaded = useCallback((key) => {
    const request = ++requestRef.current
    setEntry((prev) => (prev.key === key && prev.status === 'ready' ? prev : { key, status: 'loading', guide: null, seenVersion: readSeen(key) }))
    loadGuide(key)
      .then((guide) => {
        if (request !== requestRef.current) return
        setEntry({ key, status: 'ready', guide, seenVersion: readSeen(key) })
        writeSeen(key, guide.version)
      })
      .catch(() => {
        if (request === requestRef.current) setEntry({ key, status: 'error', guide: null, seenVersion: 0 })
      })
  }, [])

  const openPanel = useCallback(
    (key) => {
      if (!hasGuide(key)) return
      setActivated(true)
      setActiveKey(key)
      setTour(null)
      setHints(false) // the panel and the beacons would cover each other
      setPanelOpen(true)
      ensureLoaded(key)
    },
    [ensureLoaded]
  )

  const closePanel = useCallback(() => setPanelOpen(false), [])
  const retry = useCallback(() => activeKey && ensureLoaded(activeKey), [activeKey, ensureLoaded])

  /** Walk the user through steps; the panel steps aside while it runs. */
  const startTour = useCallback((title, steps, { returnToPanel = true } = {}) => {
    if (!steps?.length) return
    setPanelOpen(false)
    setHints(false)
    setTour({ title, steps, index: 0, returnToPanel })
  }, [])

  const startFlow = useCallback(
    (flowId) => {
      const flow = entry.guide?.flows?.find((f) => f.id === flowId)
      if (flow) startTour(flow.title, flow.steps)
    },
    [entry.guide, startTour]
  )

  /** A one-step tour: "show me where this is". */
  const showAnchor = useCallback(
    (item) => startTour(item.label, [{ anchor: item.anchor, title: item.label, text: item.meaning || item.does }]),
    [startTour]
  )

  const goToStep = useCallback((index) => setTour((t) => (t ? { ...t, index } : t)), [])

  const endTour = useCallback(() => {
    setTour((t) => {
      if (t?.returnToPanel) setPanelOpen(true)
      return null
    })
  }, [])

  const toggleHints = useCallback(() => {
    setHints((on) => {
      if (!on) setPanelOpen(false)
      return !on
    })
  }, [])

  // A new page closes everything: a tour pointing at elements of the previous
  // page would hang on "waiting for element" forever.
  useEffect(() => {
    setPanelOpen(false)
    setTour(null)
    setHints(false)
  }, [pathname])

  // Shift+? opens the current page's guide, as in GitHub and Gmail -- unless
  // the user is typing, where "?" is just a character.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target
      if (t?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t?.tagName)) return
      const key = pageKey || routeKey
      if (hasGuide(key)) {
        e.preventDefault()
        openPanel(key)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pageKey, routeKey, openPanel])

  const value = useMemo(
    () => ({
      routeKey,
      activeKey,
      guide: entry.key === activeKey ? entry.guide : null,
      status: entry.key === activeKey ? entry.status : 'idle',
      seenVersion: entry.seenVersion,
      panelOpen,
      tour,
      hints,
      activated,
      hasGuide,
      isSeen,
      prefetch,
      openPanel,
      closePanel,
      retry,
      startFlow,
      showAnchor,
      goToStep,
      endTour,
      toggleHints,
      setPageKey,
    }),
    [routeKey, activeKey, entry, panelOpen, tour, hints, activated, prefetch, openPanel, closePanel, retry, startFlow, showAnchor, goToStep, endTour, toggleHints]
  )

  return <GuidanceContext.Provider value={value}>{children}</GuidanceContext.Provider>
}

/** Guidance state, or null outside the admin layout (login pages, print views). */
export const useGuidance = () => useContext(GuidanceContext)
