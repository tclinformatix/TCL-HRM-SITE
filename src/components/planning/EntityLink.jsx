'use client'

import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { resolveEntityRoute } from './planningRoutes'

/**
 * EntityLink — the deep-link primitive (frontend doc `01 §5`, README §7).
 * Renders any record reference (project_code, version, risk_ref, task, milestone, contract, IPC…)
 * as a clickable chip routing to its home screen with filters/`?tab=`/`?focus=` preset.
 * Falls back to a plain non-clickable label when the reference can't be routed.
 *
 * @param {string} type       - entity type (see planningRoutes contract)
 * @param {string|number} id  - record id / code
 * @param {string} [projectCode] - required for workspace-scoped types
 * @param {string} [label]    - display text (defaults to id)
 * @param {string} [icon]     - optional leading iconify icon
 * @param {boolean}[mono]     - render label monospace (codes)
 * @param {boolean}[plain]    - render as plain text link (no chip styling)
 */
const EntityLink = ({ type, id, projectCode, label, icon, mono = false, plain = false, className = '' }) => {
  const text = label ?? id ?? '—'
  const href = resolveEntityRoute({
 type,
id,
projectCode 
})

  if (id === undefined || id === null || id === '') {
    return <span className="text-muted">—</span>
  }

  const content = (
    <>
      {icon && <IconifyIcon icon={icon} className="fs-14" />}
      <span className={mono ? 'font-monospace' : ''}>{text}</span>
    </>
  )

  if (!href) {
    // Not routable (e.g. missing projectCode) — show the data, just not clickable.
    return (
      <span
        className={`d-inline-flex align-items-center gap-1 text-dark ${className}`}
        title="Reference not navigable"
      >
        {content}
      </span>
    )
  }

  const styleClass = plain
    ? 'entity-link text-primary text-decoration-none d-inline-flex align-items-center gap-1'
    : 'entity-link badge bg-primary-subtle text-primary-emphasis border border-primary-subtle rounded-pill text-decoration-none d-inline-flex align-items-center gap-1'

  return (
    <Link href={href} className={`${styleClass} ${className}`} style={plain ? undefined : {
 fontWeight: 600,
padding: '0.25em 0.6em' 
}}>
      {content}
    </Link>
  )
}

export default EntityLink
