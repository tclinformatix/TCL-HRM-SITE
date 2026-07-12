'use client'

import { OverlayTrigger, Tooltip } from 'react-bootstrap'

/**
 * RagChip / HealthBadge — green / amber / red health pill for a `health` value.
 * Accepts the many shapes the backend uses (G/A/R, green/amber/red, on_track/at_risk/off_track,
 * good/warning/critical). Renders a compact pill with an optional tooltip describing the worst-of
 * breakdown.
 *
 * @param {string} level    - health value
 * @param {string} [label]  - optional override label
 * @param {string} [tooltip]- optional tooltip text (e.g. worst-of reason)
 * @param {boolean}[pill]   - render rounded-pill (default true)
 * @param {string} [size]   - 'sm' (default) | 'md'
 */

const MAP = {
  g: {
 variant: 'success',
label: 'On Track' 
},
  green: {
 variant: 'success',
label: 'On Track' 
},
  good: {
 variant: 'success',
label: 'On Track' 
},
  on_track: {
 variant: 'success',
label: 'On Track' 
},
  healthy: {
 variant: 'success',
label: 'On Track' 
},

  a: {
 variant: 'warning',
label: 'At Risk' 
},
  amber: {
 variant: 'warning',
label: 'At Risk' 
},
  yellow: {
 variant: 'warning',
label: 'At Risk' 
},
  warning: {
 variant: 'warning',
label: 'At Risk' 
},
  at_risk: {
 variant: 'warning',
label: 'At Risk' 
},

  r: {
 variant: 'danger',
label: 'Critical' 
},
  red: {
 variant: 'danger',
label: 'Critical' 
},
  critical: {
 variant: 'danger',
label: 'Critical' 
},
  off_track: {
 variant: 'danger',
label: 'Off Track' 
},

  grey: {
 variant: 'secondary',
label: 'Not Planned' 
},
  gray: {
 variant: 'secondary',
label: 'Not Planned' 
},
  not_planned: {
 variant: 'secondary',
label: 'Not Planned' 
},
  unknown: {
 variant: 'secondary',
label: 'Unknown' 
},
}

export const resolveRag = (level) => MAP[String(level ?? '').toLowerCase()] || MAP.unknown

const RagChip = ({ level, label, tooltip, pill = true, size = 'sm' }) => {
  const cfg = resolveRag(level)
  const text = label || cfg.label
  const fontSize = size === 'md' ? '0.78rem' : '0.7rem'

  const chip = (
    <span
      className={`badge bg-${cfg.variant}-subtle text-${cfg.variant}-emphasis border border-${cfg.variant}-subtle ${
        pill ? 'rounded-pill' : 'rounded'
      } d-inline-flex align-items-center gap-1`}
      style={{
 fontSize,
fontWeight: 600,
padding: '0.25em 0.6em' 
}}
    >
      <span
        className={`bg-${cfg.variant} rounded-circle d-inline-block`}
        style={{
 width: 7,
height: 7 
}}
      />
      {text}
    </span>
  )

  if (!tooltip) return chip
  return (
    <OverlayTrigger placement="top" overlay={<Tooltip>{tooltip}</Tooltip>}>
      {chip}
    </OverlayTrigger>
  )
}

export default RagChip
