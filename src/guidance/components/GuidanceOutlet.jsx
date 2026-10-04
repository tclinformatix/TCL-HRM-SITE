'use client'

/**
 * Mounts the guidance UI (panel, tour, field hints) once it is first needed.
 *
 * `next/dynamic` only fetches a chunk when the component renders, and this
 * renders it only after the first open -- so a user who never asks for help
 * never downloads it. After that it stays mounted: closing the panel should
 * animate out, not unmount mid-transition.
 */
import dynamic from 'next/dynamic'
import { useGuidance } from '../GuidanceContext'

const GuideLayer = dynamic(() => import('./GuideLayer'), { ssr: false })

const GuidanceOutlet = () => {
  const guidance = useGuidance()
  return guidance?.activated ? <GuideLayer /> : null
}

export default GuidanceOutlet
