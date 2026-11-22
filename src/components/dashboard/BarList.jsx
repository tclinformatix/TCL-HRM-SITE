'use client'

import Link from 'next/link'
import { fmtCompact } from './dashboardHelpers'

/**
 * BarList — labelled rows, each with a proportional bar beneath it.
 *
 * ## Why the kit needs this as well as `RankedBarChart`
 *
 * A cartesian bar chart puts every value on one axis, which is exactly right
 * until the values span orders of magnitude. A company whose bank accounts run
 * from −1,050,000,000 to +20,000,000 gets one full-width bar and eleven
 * invisible slivers with their labels stacked on top of each other — the axis
 * is doing its job, and the job is the wrong one.
 *
 * This trades the shared axis for readability. Every row gets the full width
 * for its own label and its own number, and the bar is a proportion *within the
 * list* rather than a position on a scale. A reader can still see which is
 * biggest and roughly by how much, and can always read the actual figures,
 * which is what the shared axis was costing them.
 *
 * The other reason to reach for this: it never overflows. There is no plot
 * area to squeeze, no axis labels to collide, and no fixed pixel height to get
 * wrong — so it behaves in a 320px column exactly as it does in a 900px one.
 * Charts are better when the shape of the data is the point; this is better
 * when the numbers are.
 *
 * ## One scale per list, deliberately
 *
 * `max` defaults to the largest absolute value in `rows`, so a list is
 * self-normalising. A caller with two populations that do not belong on one
 * scale — money in and money out, say — renders two lists rather than passing a
 * shared max, because the whole point is that they are different questions.
 *
 * Domain-neutral: `rows` are `[{ key, label, value, sub, href, color }]`
 * already resolved by the caller, and `valueFormatter` decides the units.
 *
 * @param {Array}  rows
 * @param {number} [max]             bar denominator; defaults to max(|value|)
 * @param {function} [valueFormatter]
 * @param {string} [emptyText]
 * @param {string} [color]           fill for positive values
 * @param {string} [negativeColor]   fill for values below zero
 * @param {number} [barHeight]
 */
const BarList = ({
  rows = [],
  max,
  valueFormatter = fmtCompact,
  emptyText = 'Nothing to show.',
  color = '#6366f1',
  negativeColor = '#ef4444',
  barHeight = 6,
  className = '',
}) => {
  const visible = (rows || []).filter((row) => Number.isFinite(Number(row.value)))

  if (!visible.length) {
    return (
      <div className={`text-muted text-center py-3 ${className}`} style={{ fontSize: '0.74rem' }}>
        {emptyText}
      </div>
    )
  }

  // `|| 1` rather than a guard: a list whose every value is zero still renders
  // its labels and its zeros, with empty tracks, instead of vanishing.
  const denominator = Math.max(
    Math.abs(Number(max) || 0),
    ...visible.map((row) => Math.abs(Number(row.value))),
  ) || 1

  return (
    <div className={className}>
      {visible.map((row, index) => {
        const value = Number(row.value)
        // The 1.5% floor keeps a tiny value visible; a zero gets no fill at all.
        const width = value ? Math.max(1.5, (Math.abs(value) / denominator) * 100) : 0
        const fill = value < 0 ? negativeColor : (row.color || color)

        const body = (
          <>
            <div className="d-flex align-items-baseline justify-content-between gap-2"
                 style={{ minWidth: 0 }}>
              {/* `title` carries the full name: the label is truncated because
                  a bank account here can be 110 characters, and wrapping it
                  would make every row a different height. */}
              <span className="text-truncate text-body" style={{ fontSize: '0.74rem' }}
                    title={row.label}>
                {row.label}
              </span>
              <span className="fw-semibold flex-shrink-0 font-monospace"
                    style={{ fontSize: '0.74rem' }}>
                {valueFormatter(value)}
              </span>
            </div>
            {/* The track is drawn even when the fill is a stub, so a small row
                still reads as "a small share of the track" rather than as a
                stray dash floating between two labels. */}
            <div
              className="rounded-pill"
              style={{
                height: barHeight,
                marginTop: 3,
                backgroundColor: 'var(--bs-secondary-bg)',
                overflow: 'hidden',
              }}>
              <div
                className="rounded-pill"
                style={{
                  width: `${width}%`,
                  height: '100%',
                  backgroundColor: fill,
                  transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              />
            </div>
            {row.sub && (
              <div className="text-muted text-truncate mt-1" style={{ fontSize: '0.66rem' }}>
                {row.sub}
              </div>
            )}
          </>
        )

        return (
          <div key={row.key ?? `${row.label}-${index}`} className={index ? 'mt-2' : ''}>
            {row.href
              ? <Link href={row.href} className="text-decoration-none d-block">{body}</Link>
              : body}
          </div>
        )
      })}
    </div>
  )
}

export default BarList
