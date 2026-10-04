'use client'

/**
 * Everything the guidance UI draws, in one lazily loaded chunk.
 * Loaded by GuidanceOutlet; nothing else should import this file statically,
 * or the chunk ends up in every page's first load.
 */
import { useGuidance } from '../GuidanceContext'
import GuidePanel from './GuidePanel'
import GuideTour from './GuideTour'
import GuideBeacons from './GuideBeacons'

const GuideLayer = () => {
  const guidance = useGuidance()
  if (!guidance) return null
  return (
    <>
      <GuidePanel />
      {guidance.tour && <GuideTour />}
      {guidance.hints && guidance.guide && <GuideBeacons />}
    </>
  )
}

export default GuideLayer
