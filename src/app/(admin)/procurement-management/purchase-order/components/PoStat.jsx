'use client'

/**
 * Minimal stat readout — a muted label over a value, separated by hairlines.
 *
 * Deliberately plainer than the KpiStat tile used on the planning dashboards: the
 * purchase-order page stacks several analytical sections, and tinted, bordered cards
 * at every level compete with the data itself.
 */
export const PoStat = ({ label, value, sub, tone }) => (
  <div className="px-3 py-2 flex-fill">
    <div
      className="text-muted text-uppercase"
      style={{ fontSize: '0.66rem', letterSpacing: '0.06em' }}
    >
      {label}
    </div>
    <div
      className={`fw-semibold mt-1 ${tone ? `text-${tone}` : 'text-dark'}`}
      style={{ fontSize: '1.05rem', lineHeight: 1.25 }}
    >
      {value ?? '—'}
    </div>
    {sub && (
      <div className="text-muted mt-1" style={{ fontSize: '0.7rem' }}>
        {sub}
      </div>
    )}
  </div>
)

export const PoStatStrip = ({ children, className = '' }) => (
  <div className={`d-flex flex-wrap border rounded po-stat-strip ${className}`}>
    {children}
    <style jsx global>{`
      .po-stat-strip > * + * {
        border-left: 1px solid var(--bs-border-color);
      }
      @media (max-width: 767.98px) {
        .po-stat-strip > * + * {
          border-left: none;
          border-top: 1px solid var(--bs-border-color);
        }
        .po-stat-strip > * {
          flex: 1 0 50%;
        }
      }
    `}</style>
  </div>
)

export default PoStat
