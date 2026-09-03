'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useChartTheme, fmtInt } from './dashboardHelpers'

/**
 * RateBar — one whole, split into labelled segments, as a single horizontal bar
 * with a legend beneath it.
 *
 * A donut answers "what is the mix"; this answers "how much of the whole is each
 * part" in a strip that costs one row of vertical space, which is what a stat header
 * sitting above a data table can afford. Segments can deep-link, so the legend and
 * the page it opens cannot disagree.
 *
 * Domain-neutral: `segments` is `[{ key, label, value, color, href, onClick }]`
 * already resolved by the caller, because the vocabulary and palette are a domain
 * matter.
 *
 * @param {Array} segments
 * @param {string} [title]
 * @param {string} [icon]
 * @param {string} [totalLabel]
 * @param {function} [valueFormatter]
 * @param {string} [emptyText]
 * @param {number} [height]  bar thickness in px
 * @param {React.ReactNode} [footer]  supporting content below the legend
 */
const RateBar = ({
  segments = [],
  title,
  icon = 'solar:chart-square-broken',
  totalLabel = 'Total',
  valueFormatter = fmtInt,
  emptyText = 'Nothing to show for this selection.',
  height = 18,
  headerRight = null,
  footer = null,
}) => {
  const { cardBg, borderColor, labelColor } = useChartTheme()
  const [hovered, setHovered] = useState(null)

  const { rows, total } = useMemo(() => {
    const rows = (segments || []).filter((s) => Number(s.value) > 0)
    return { rows, total: rows.reduce((sum, s) => sum + Number(s.value), 0) }
  }, [segments])

  const share = (value) => (total > 0 ? (Number(value) / total) * 100 : 0)

  const Segment = ({ segment, isFirst, isLast }) => {
    const pct = share(segment.value)
    const dim = hovered && hovered !== segment.key
    const body = (
      <div
        title={`${segment.label}: ${valueFormatter(segment.value)} (${pct.toFixed(1)}%)`}
        onMouseEnter={() => setHovered(segment.key)}
        onMouseLeave={() => setHovered(null)}
        style={{
          width: `${pct}%`,
          height,
          background: segment.color,
          opacity: dim ? 0.35 : 1,
          cursor: segment.href || segment.onClick ? 'pointer' : 'default',
          transition: 'opacity 0.18s ease',
          borderTopLeftRadius: isFirst ? height : 0,
          borderBottomLeftRadius: isFirst ? height : 0,
          borderTopRightRadius: isLast ? height : 0,
          borderBottomRightRadius: isLast ? height : 0,
        }}
      />
    )
    if (segment.href) {
      return <Link href={segment.href} className="d-block" style={{ width: `${pct}%` }}>{body}</Link>
    }
    if (segment.onClick) {
      return (
        <div role="button" onClick={segment.onClick} style={{ width: `${pct}%` }}>{body}</div>
      )
    }
    return body
  }

  return (
    <Card className="border shadow-none rounded-4 h-100" style={{ background: cardBg, borderColor }}>
      <CardBody className="p-3 p-md-4">
        {(title || headerRight) && (
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h5
              className="card-title fw-bold text-dark mb-0 d-flex align-items-center gap-2"
              style={{ fontFamily: 'Outfit, sans-serif', letterSpacing: '0.3px' }}>
              {icon && <IconifyIcon icon={icon} className="text-primary fs-20" />}
              {title}
            </h5>
            {headerRight}
          </div>
        )}

        {rows.length === 0 ? (
          <div className="text-center py-4 text-muted">{emptyText}</div>
        ) : (
          <>
            <div className="d-flex align-items-baseline justify-content-between mb-2">
              <span className="text-uppercase fw-semibold" style={{ fontSize: '0.64rem', letterSpacing: '0.05em', color: labelColor }}>
                {totalLabel}
              </span>
              <span className="fw-bold text-dark" style={{ fontSize: '1.5rem', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                {valueFormatter(total)}
              </span>
            </div>

            <div
              className="d-flex w-100 overflow-hidden"
              style={{
                borderRadius: height,
                gap: 2,
                background: 'rgba(148, 163, 184, 0.14)',
                boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.06)',
              }}>
              {rows.map((segment, i) => (
                <Segment
                  key={segment.key}
                  segment={segment}
                  isFirst={i === 0}
                  isLast={i === rows.length - 1}
                />
              ))}
            </div>

            <div className="d-flex flex-column gap-1 mt-3">
              {rows.map((segment) => {
                const chip = (
                  <span
                    className="d-flex align-items-center gap-2 w-100 rounded-2 px-1 py-1"
                    onMouseEnter={() => setHovered(segment.key)}
                    onMouseLeave={() => setHovered(null)}
                    style={{
                      fontSize: '0.78rem',
                      cursor: segment.href || segment.onClick ? 'pointer' : 'default',
                      background: hovered === segment.key ? 'rgba(148, 163, 184, 0.1)' : 'transparent',
                      transition: 'background 0.15s ease',
                    }}>
                    <span
                      className="rounded-circle d-inline-block flex-shrink-0"
                      style={{ width: 9, height: 9, background: segment.color }}
                    />
                    <span className="flex-grow-1 text-truncate" style={{ color: labelColor }}>{segment.label}</span>
                    <span className="fw-bold text-dark flex-shrink-0">{valueFormatter(segment.value)}</span>
                    <span className="flex-shrink-0 text-end" style={{ color: labelColor, minWidth: '2.6rem' }}>
                      {share(segment.value).toFixed(0)}%
                    </span>
                  </span>
                )
                if (segment.href) {
                  return (
                    <Link key={segment.key} href={segment.href} className="text-decoration-none">
                      {chip}
                    </Link>
                  )
                }
                if (segment.onClick) {
                  return (
                    <span key={segment.key} role="button" className="d-block" onClick={segment.onClick}>
                      {chip}
                    </span>
                  )
                }
                return <span key={segment.key} className="d-block">{chip}</span>
              })}
            </div>

            {/* Optional supporting figures — a bar plus a legend leaves a lot of
                empty card next to a full-height chart in the same row. */}
            {footer}
          </>
        )}
      </CardBody>
    </Card>
  )
}

export default RateBar
