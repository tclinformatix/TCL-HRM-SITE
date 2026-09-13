'use client'

import { Fragment, memo, useMemo, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Form, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

const STANDARD_PRESET = ['view', 'create', 'update', 'delete']

const CELL_CONFIG = {
  granted: { icon: 'solar:check-square-bold', className: 'text-primary', title: 'Granted' },
  inherited: {
    icon: 'solar:check-square-bold',
    className: 'text-secondary opacity-50',
    title: 'Inherited from a role — tick to grant directly as well',
  },
  denied: { icon: 'solar:close-square-bold', className: 'text-danger', title: 'Explicitly denied' },
  none: { icon: 'solar:stop-outline', className: 'text-muted-30', title: 'Not granted' },
}

const isGranted = (state) => state === 'granted' || state === 'inherited'

/**
 * One feature row. Memoised: it re-renders only when its own staged edits or
 * the column set change, so a click touches one row instead of ~9,000 cells.
 */
const MatrixRow = memo(function MatrixRow({
  feature,
  actions,
  rowPending,
  canEdit,
  showDenyControls,
  onToggleCell,
  onSetCell,
  onToggleRow,
}) {
  const match = feature.search_match

  return (
    <tr className={match === 'match' ? 'matrix-row-match' : ''}>
      <td className="matrix-feature-col">
        <div className="d-flex align-items-center gap-2" style={{ paddingLeft: `${feature.depth * 16}px` }}>
          {canEdit && (
            <button
              type="button"
              className="btn btn-link p-0 border-0 lh-1 text-muted-30"
              title="Grant every action on this feature, or clear it when all are granted"
              onClick={() => onToggleRow(feature.name)}>
              <IconifyIcon icon="solar:double-alt-arrow-right-broken" className="fs-14" />
            </button>
          )}
          <div className="overflow-hidden">
            <div className={`fw-semibold fs-13 text-truncate ${match === 'ancestor' ? 'text-muted' : 'text-dark'}`}>
              {feature.label}
            </div>
            <div className="text-muted fs-11 font-monospace text-truncate">
              {feature.name}
              {feature.source && feature.source !== 'hrm' && (
                <Badge bg="info" className="bg-opacity-10 text-info ms-2 fs-10">
                  {feature.source}
                </Badge>
              )}
              {match === 'ancestor' && (
                <Badge bg="secondary" className="bg-opacity-10 text-secondary ms-2 fs-10" title="Shown because something under it matched">
                  parent
                </Badge>
              )}
            </div>
          </div>
        </div>
      </td>

      {actions.map((column) => {
        const original = feature.cells?.[column.name] ?? 'unavailable'
        const state = rowPending?.[column.name] ?? original

        if (state === 'unavailable') {
          return (
            <td key={column.name} className="text-center align-middle matrix-cell">
              <span className="text-muted-30" title="No permission exists for this combination">
                —
              </span>
            </td>
          )
        }

        const config = CELL_CONFIG[state] || CELL_CONFIG.none
        return (
          <td
            key={column.name}
            className={`text-center align-middle matrix-cell ${state !== original ? 'matrix-cell-changed' : ''}`}>
            <button
              type="button"
              className="btn btn-link p-0 border-0 lh-1"
              disabled={!canEdit}
              title={config.title}
              onClick={() => onToggleCell(feature.name, column.name)}>
              <IconifyIcon icon={config.icon} className={`fs-18 ${config.className}`} />
            </button>
            {showDenyControls && canEdit && state !== 'denied' && (
              <button
                type="button"
                className="btn btn-link p-0 border-0 lh-1 ms-1 matrix-deny-btn"
                title="Explicitly deny (overrides any role grant)"
                onClick={() => onSetCell(feature.name, column.name, 'denied')}>
                <IconifyIcon icon="solar:forbidden-circle-broken" className="fs-14 text-danger opacity-50" />
              </button>
            )}
          </td>
        )
      })}
    </tr>
  )
})

/**
 * Feature x action grid.
 *
 * Rows are features (indented by hierarchy depth) grouped under collapsible
 * module headings; columns are the actions that exist somewhere in the listed
 * set. Every edit is staged into a diff and applied in one call, so add and
 * remove are symmetric and reviewable.
 *
 * Modules start collapsed so the first paint is a few dozen headings rather
 * than the whole catalogue; a search opens everything it returns.
 *
 * Cell states:
 *   granted     - explicitly granted at this scope
 *   inherited   - comes from a role (user scope only), shown muted
 *   denied      - explicit DENY, overrides everything
 *   none        - grantable, not granted
 *   unavailable - no Permission row exists for this pair
 */
const PermissionMatrix = ({
  scope,
  controller,
  search,
  onSearchChange,
  canEdit = true,
  showDenyControls = false,
  emptyText = 'No features match this search.',
}) => {
  const {
    matrix,
    loading,
    refreshing,
    error,
    submitting,
    pendingByFeature,
    hiddenPendingCount,
    debouncedSearch,
    diff,
    changeCount,
    toggleCell,
    setCell,
    toggleColumn,
    toggleRow,
    applyStandardPreset,
    reset,
    apply,
  } = controller

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [expanded, setExpanded] = useState({})

  const actions = matrix?.actions ?? []
  const features = matrix?.features ?? []
  const searching = Boolean(debouncedSearch)

  const presetActions = useMemo(() => STANDARD_PRESET.filter((name) => actions.some((a) => a.name === name)), [actions])

  // The backend returns rows already grouped by module, so a group is simply a
  // run of rows sharing `module`.
  const groups = useMemo(() => {
    const result = []
    features.forEach((feature) => {
      const last = result[result.length - 1]
      if (last && last.module === feature.module) last.rows.push(feature)
      else result.push({ module: feature.module, label: feature.module_label || feature.module, rows: [feature] })
    })
    return result
  }, [features])

  // One pass over every cell for column toggles and module badges.
  const { columnFullyGranted, moduleStats } = useMemo(() => {
    const applicable = {}
    const granted = {}
    const stats = {}
    groups.forEach((group) => {
      const entry = { granted: 0, changed: 0 }
      group.rows.forEach((feature) => {
        const rowPending = pendingByFeature[feature.name]
        Object.entries(feature.cells || {}).forEach(([actionName, original]) => {
          if (original === 'unavailable') return
          const state = rowPending?.[actionName] ?? original
          applicable[actionName] = (applicable[actionName] || 0) + 1
          if (isGranted(state)) {
            granted[actionName] = (granted[actionName] || 0) + 1
            entry.granted += 1
          }
        })
        if (rowPending) entry.changed += Object.keys(rowPending).length
      })
      stats[group.module] = entry
    })

    const full = {}
    actions.forEach((column) => {
      full[column.name] = (applicable[column.name] || 0) > 0 && granted[column.name] === applicable[column.name]
    })
    return { columnFullyGranted: full, moduleStats: stats }
  }, [groups, actions, pendingByFeature])

  const matchCount = useMemo(() => features.filter((f) => f.search_match === 'match').length, [features])

  const isOpen = (module) => searching || groups.length <= 1 || Boolean(expanded[module])
  const allOpen = groups.length > 0 && groups.every((group) => isOpen(group.module))

  const toggleModule = (module) => setExpanded((prev) => ({ ...prev, [module]: !prev[module] }))
  const setAllModules = (open) =>
    setExpanded(open ? Object.fromEntries(groups.map((group) => [group.module, true])) : {})

  const handleApply = async () => {
    const ok = await apply(scope === 'user' && reason ? { reason } : {})
    if (ok) {
      setConfirmOpen(false)
      setReason('')
    }
  }

  return (
    <>
      <Card className="mb-3 border-0 shadow-sm">
        <CardHeader className="py-2 bg-transparent border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:shield-check-broken" className="fs-18 text-primary" />
                Permissions
              </span>
              <Badge bg="primary" className="bg-opacity-10 text-primary fs-12 fw-normal">
                {matrix?.totals?.granted ?? 0} granted
              </Badge>
              {(matrix?.totals?.denied ?? 0) > 0 && (
                <Badge bg="danger" className="bg-opacity-10 text-danger fs-12 fw-normal">
                  {matrix.totals.denied} denied
                </Badge>
              )}
              {changeCount > 0 && (
                <Badge bg="warning" className="bg-opacity-10 text-warning fs-12 fw-semibold">
                  {changeCount} unsaved change{changeCount === 1 ? '' : 's'}
                  {hiddenPendingCount > 0 && ` (${hiddenPendingCount} hidden by search)`}
                </Badge>
              )}
              {searching && !loading && (
                <span className="text-muted fs-12">
                  {matchCount} match{matchCount === 1 ? '' : 'es'} · {features.length} row{features.length === 1 ? '' : 's'} with children
                </span>
              )}
              {refreshing && !loading && <Spinner animation="border" size="sm" className="text-muted" />}
            </div>

            <div className="d-flex align-items-center gap-2 flex-wrap">
              <div className="position-relative">
                <IconifyIcon
                  icon="solar:magnifer-broken"
                  className="position-absolute text-muted"
                  style={{ left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 15 }}
                />
                <Form.Control
                  size="sm"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search feature or action…"
                  style={{ paddingLeft: 32, width: 260 }}
                />
              </div>
              {!searching && groups.length > 1 && (
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  icon={allOpen ? 'solar:minimize-square-broken' : 'solar:maximize-square-broken'}
                  onClick={() => setAllModules(!allOpen)}>
                  {allOpen ? 'Collapse all' : 'Expand all'}
                </AppButton>
              )}
              {canEdit && presetActions.length > 0 && (
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  icon="solar:magic-stick-3-broken"
                  onClick={() => applyStandardPreset(presetActions)}
                  title={`Grant ${presetActions.join(', ')} across all listed features`}>
                  Standard set
                </AppButton>
              )}
              {changeCount > 0 && (
                <>
                  <AppButton variant="soft-secondary" size="sm" onClick={reset}>
                    Discard
                  </AppButton>
                  <AppButton variant="primary" size="sm" icon="solar:diskette-broken" onClick={() => setConfirmOpen(true)}>
                    Apply ({changeCount})
                  </AppButton>
                </>
              )}
            </div>
          </div>
        </CardHeader>

        <CardBody className="p-0">
          {error && <div className="alert alert-danger m-3 mb-0 fs-13">{error}</div>}

          {loading && !matrix ? (
            <div className="text-center py-5">
              <Spinner animation="border" size="sm" className="me-2" />
              <span className="text-muted fs-13">Loading permissions…</span>
            </div>
          ) : features.length === 0 ? (
            <div className="text-muted text-center py-5 d-flex flex-column align-items-center">
              <IconifyIcon icon="solar:inbox-line-broken" className="fs-32 mb-2 text-muted-30" />
              <span className="fs-13">{emptyText}</span>
            </div>
          ) : (
            <div className="table-responsive matrix-scroll">
              <table className="table table-sm mb-0 align-middle matrix-table">
                <thead>
                  <tr>
                    <th className="matrix-feature-col">Feature</th>
                    {actions.map((column) => (
                      <th key={column.name} className="text-center matrix-action-col">
                        <div className="d-flex flex-column align-items-center gap-1">
                          <span className="matrix-action-label" title={column.label}>
                            {column.label}
                          </span>
                          {canEdit && (
                            <button
                              type="button"
                              className="btn btn-link p-0 border-0 lh-1"
                              title={`${columnFullyGranted[column.name] ? 'Clear' : 'Grant'} "${column.label}" on all listed features`}
                              onClick={() => toggleColumn(column.name, !columnFullyGranted[column.name])}>
                              <IconifyIcon
                                icon={columnFullyGranted[column.name] ? 'solar:check-square-bold' : 'solar:stop-outline'}
                                className={`fs-14 ${columnFullyGranted[column.name] ? 'text-primary' : 'text-muted-30'}`}
                              />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {groups.map((group) => {
                    const open = isOpen(group.module)
                    const stats = moduleStats[group.module] || { granted: 0, changed: 0 }
                    return (
                      <Fragment key={group.module}>
                        <tr className="matrix-module-row" onClick={() => !searching && toggleModule(group.module)}>
                          <td colSpan={actions.length + 1} className="bg-light py-1">
                            <div className="d-flex align-items-center gap-2 matrix-module-label">
                              {!searching && groups.length > 1 && (
                                <IconifyIcon
                                  icon={open ? 'solar:alt-arrow-down-linear' : 'solar:alt-arrow-right-linear'}
                                  className="fs-14 text-muted"
                                />
                              )}
                              <span className="fw-bold fs-12 text-uppercase text-muted">{group.label}</span>
                              <span className="text-muted fs-11">
                                {group.rows.length} feature{group.rows.length === 1 ? '' : 's'} · {stats.granted} granted
                              </span>
                              {stats.changed > 0 && (
                                <Badge bg="warning" className="bg-opacity-10 text-warning fs-10 fw-semibold">
                                  {stats.changed} unsaved
                                </Badge>
                              )}
                            </div>
                          </td>
                        </tr>
                        {open &&
                          group.rows.map((feature) => (
                            <MatrixRow
                              key={feature.id}
                              feature={feature}
                              actions={actions}
                              rowPending={pendingByFeature[feature.name]}
                              canEdit={canEdit}
                              showDenyControls={showDenyControls}
                              onToggleCell={toggleCell}
                              onSetCell={setCell}
                              onToggleRow={toggleRow}
                            />
                          ))}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <ActionConfirmModal
        show={confirmOpen}
        onHide={() => setConfirmOpen(false)}
        onConfirm={handleApply}
        actionName="Apply"
        variant="primary"
        submitting={submitting}
        irreversible={false}
        message={`Apply ${changeCount} permission change${changeCount === 1 ? '' : 's'}?`}>
        <div className="mt-3">
          {hiddenPendingCount > 0 && (
            <div className="alert alert-info fs-12 py-2">
              Includes changes to {hiddenPendingCount} feature{hiddenPendingCount === 1 ? '' : 's'} not shown by the
              current search.
            </div>
          )}

          {diff.grants.length > 0 && (
            <div className="mb-2">
              <div className="fw-semibold fs-12 text-success text-uppercase mb-1">Access to grant ({diff.grants.length})</div>
              <div className="d-flex flex-wrap gap-1">
                {diff.grants.slice(0, 20).map((p) => (
                  <Badge key={`g-${p.feature}-${p.action}`} bg="success" className="bg-opacity-10 text-success fw-normal fs-11">
                    {p.feature}:{p.action}
                  </Badge>
                ))}
                {diff.grants.length > 20 && <span className="text-muted fs-11">+{diff.grants.length - 20} more</span>}
              </div>
            </div>
          )}

          {diff.denies.length > 0 && (
            <div className="mb-2">
              <div className="fw-semibold fs-12 text-danger text-uppercase mb-1">Access to deny ({diff.denies.length})</div>
              <div className="d-flex flex-wrap gap-1">
                {diff.denies.map((p) => (
                  <Badge key={`d-${p.feature}-${p.action}`} bg="danger" className="bg-opacity-10 text-danger fw-normal fs-11">
                    {p.feature}:{p.action}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {(diff.revokes.length > 0 || diff.undenies.length > 0) && (
            <div className="mb-2">
              <div className="fw-semibold fs-12 text-warning text-uppercase mb-1">
                Access to revoke ({diff.revokes.length + diff.undenies.length})
              </div>
              <div className="d-flex flex-wrap gap-1">
                {[...diff.revokes, ...diff.undenies].slice(0, 20).map((p) => (
                  <Badge key={`r-${p.feature}-${p.action}`} bg="warning" className="bg-opacity-10 text-warning fw-normal fs-11">
                    {p.feature}:{p.action}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {scope === 'user' && (
            <Form.Group className="mt-3">
              <Form.Label className="fw-semibold fs-12">Reason (recorded in the audit trail)</Form.Label>
              <Form.Control
                size="sm"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Temporary cover for month-end close"
              />
            </Form.Group>
          )}
        </div>
      </ActionConfirmModal>

      <style jsx global>{`
        .matrix-scroll {
          max-height: 62vh;
          overflow: auto;
        }
        .matrix-table thead th {
          position: sticky;
          top: 0;
          z-index: 3;
          background: var(--bs-card-bg, #fff);
          border-bottom: 1px solid var(--bs-border-color);
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #64748b;
          padding: 8px 6px;
          vertical-align: bottom;
        }
        .matrix-feature-col {
          position: sticky;
          left: 0;
          z-index: 2;
          background: var(--bs-card-bg, #fff);
          min-width: 260px;
          max-width: 340px;
          border-right: 1px solid var(--bs-border-color);
        }
        .matrix-table thead th.matrix-feature-col {
          z-index: 4;
        }
        .matrix-action-col {
          min-width: 74px;
        }
        .matrix-action-label {
          display: block;
          max-width: 74px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .matrix-cell {
          padding: 4px 6px;
        }
        .matrix-cell-changed {
          background-color: rgba(var(--bs-warning-rgb), 0.12);
          box-shadow: inset 0 0 0 1px rgba(var(--bs-warning-rgb), 0.35);
        }
        .matrix-deny-btn {
          opacity: 0;
          transition: opacity 0.15s ease;
        }
        .matrix-cell:hover .matrix-deny-btn {
          opacity: 1;
        }
        .matrix-module-row {
          cursor: pointer;
          user-select: none;
        }
        .matrix-module-label {
          position: sticky;
          left: 12px;
          width: max-content;
        }
        .matrix-row-match > .matrix-feature-col {
          box-shadow: inset 3px 0 0 var(--bs-primary);
          background-color: rgba(var(--bs-primary-rgb), 0.04);
        }
        .text-muted-30 {
          color: #cbd5e1 !important;
        }
      `}</style>
    </>
  )
}

export default PermissionMatrix
