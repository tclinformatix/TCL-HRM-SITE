'use client'

import { useEffect, useMemo, useState } from 'react'
import { Badge, ProgressBar } from 'react-bootstrap'

import SmoothCollapse from '@/components/ui/SmoothCollapse'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

// Below this many features everything is opened: a short summary should not
// make anyone click to read it.
const AUTO_OPEN_FEATURES = 14

/**
 * "What can they do?" as a readable list: module -> feature -> action chips.
 *
 * Presentational only. The role summary feeds it from the permission grid and
 * the employee panel from effective access, so both read the same way.
 *
 * @param {Array} modules - [{ key, label, held, available?, features: [{ name, label,
 *   chips: [{ key, label, variant, title?, struck?, onClick? }] }] }]
 *   `held` counts chips that grant access; `available` (optional) is how many
 *   the module offers, which turns the count into a coverage bar.
 * @param {string[]} [emptyModules] - labels of modules with no access at all
 * @param {boolean} [forceOpen] - open every module, e.g. while a search is active
 * @param {React.ReactNode} [emptyState] - shown when `modules` is empty
 */
const AccessSummaryView = ({ modules = [], emptyModules = [], forceOpen = false, emptyState = null }) => {
  const featureCount = useMemo(
    () => modules.reduce((sum, module) => sum + module.features.length, 0),
    [modules],
  )
  const moduleKeys = useMemo(() => modules.map((module) => module.key).join('|'), [modules])

  const [open, setOpen] = useState(() => new Set())
  const [showEmpty, setShowEmpty] = useState(false)

  // Re-seed when the set of modules changes (another subject, or a reload),
  // not on every render — otherwise a manual collapse would not stick.
  useEffect(() => {
    setOpen(featureCount <= AUTO_OPEN_FEATURES ? new Set(moduleKeys.split('|').filter(Boolean)) : new Set())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleKeys])

  if (!modules.length) return emptyState

  const allOpen = forceOpen || open.size === modules.length

  const toggle = (key) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  return (
    <div>
      {modules.length > 1 && !forceOpen && (
        <div className="d-flex justify-content-end px-3 pt-2">
          <button
            type="button"
            className="btn btn-link text-primary p-0 fs-12 fw-medium text-decoration-none"
            onClick={() => setOpen(allOpen ? new Set() : new Set(modules.map((module) => module.key)))}>
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      )}

      {modules.map((module) => {
        const isOpen = forceOpen || open.has(module.key)
        const hasCoverage = Number.isFinite(module.available) && module.available > 0
        const percent = hasCoverage ? Math.round((module.held / module.available) * 100) : null
        const full = hasCoverage && module.held >= module.available

        return (
          <div key={module.key} className="access-summary-module">
            <button
              type="button"
              className="btn w-100 text-start d-flex align-items-center gap-3 px-3 py-2 border-0 rounded-0"
              aria-expanded={isOpen}
              onClick={() => toggle(module.key)}>
              <span
                className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                style={{ width: 32, height: 32, backgroundColor: 'rgba(var(--bs-primary-rgb), 0.1)' }}>
                <IconifyIcon icon="solar:widget-5-broken" className="fs-16 text-primary" />
              </span>

              <span className="min-w-0 flex-grow-1">
                <span className="d-flex align-items-center flex-wrap gap-2">
                  <span className="fw-semibold fs-13 text-dark text-truncate">{module.label}</span>
                  {full && (
                    <Badge bg="success" className="bg-opacity-10 text-success fw-normal fs-11">
                      Full access
                    </Badge>
                  )}
                </span>
                <span className="d-block text-muted fs-11">
                  {module.features.length} feature{module.features.length === 1 ? '' : 's'} ·{' '}
                  {hasCoverage
                    ? `${module.held} of ${module.available} permissions`
                    : `${module.held} permission${module.held === 1 ? '' : 's'}`}
                </span>
              </span>

              {hasCoverage && (
                <span className="d-none d-sm-flex align-items-center gap-2 flex-shrink-0" style={{ width: 150 }}>
                  <ProgressBar
                    now={percent}
                    variant={full ? 'success' : 'primary'}
                    className="flex-grow-1"
                    style={{ height: 6 }}
                  />
                  <span className="text-muted fs-11 font-monospace" style={{ width: 34, textAlign: 'right' }}>
                    {percent}%
                  </span>
                </span>
              )}

              <IconifyIcon
                icon={isOpen ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear'}
                className="fs-16 text-muted flex-shrink-0"
              />
            </button>

            <SmoothCollapse in={isOpen}>
              <div className="access-summary-features px-3 pb-3">
                {module.features.map((feature) => (
                  <div key={feature.name} className="access-summary-feature">
                    <div className="fs-12 fw-medium text-dark text-break" title={feature.name}>
                      {feature.label}
                    </div>
                    <div className="d-flex flex-wrap gap-1 mt-1">
                      {feature.chips.map((chip) => {
                        const className = `access-summary-chip border-${chip.variant}-subtle bg-${chip.variant}-subtle text-${chip.variant} ${
                          chip.struck ? 'text-decoration-line-through' : ''
                        }`
                        return chip.onClick ? (
                          <button
                            key={chip.key}
                            type="button"
                            className={`${className} access-summary-chip-button`}
                            title={chip.title}
                            onClick={chip.onClick}>
                            {chip.label}
                          </button>
                        ) : (
                          <span key={chip.key} className={className} title={chip.title}>
                            {chip.label}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </SmoothCollapse>
          </div>
        )
      })}

      {emptyModules.length > 0 && (
        <div className="access-summary-module px-3 py-2">
          <button
            type="button"
            className="btn btn-link p-0 fs-12 text-muted text-decoration-none d-inline-flex align-items-center gap-1"
            aria-expanded={showEmpty}
            onClick={() => setShowEmpty((shown) => !shown)}>
            <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="fs-14" />
            No access in {emptyModules.length} other module{emptyModules.length === 1 ? '' : 's'}
            <IconifyIcon
              icon={showEmpty ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear'}
              className="fs-14"
            />
          </button>
          <SmoothCollapse in={showEmpty}>
            <div className="d-flex flex-wrap gap-1 pt-2">
              {emptyModules.map((label) => (
                <Badge key={label} bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-11">
                  {label}
                </Badge>
              ))}
            </div>
          </SmoothCollapse>
        </div>
      )}

      <style jsx global>{`
        .access-summary-module + .access-summary-module {
          border-top: 1px solid var(--bs-border-color);
        }
        .access-summary-features {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
          gap: 12px 20px;
          padding-top: 4px;
        }
        .access-summary-feature {
          min-width: 0;
          padding-left: 10px;
          border-left: 2px solid var(--bs-border-color);
        }
        .access-summary-chip {
          display: inline-flex;
          align-items: center;
          padding: 1px 8px;
          border-radius: 999px;
          border: 1px solid;
          font-size: 11px;
          line-height: 1.6;
        }
        .access-summary-chip-button {
          cursor: pointer;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .access-summary-chip-button:hover {
          transform: translateY(-1px);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
        }
      `}</style>
    </div>
  )
}

export default AccessSummaryView
