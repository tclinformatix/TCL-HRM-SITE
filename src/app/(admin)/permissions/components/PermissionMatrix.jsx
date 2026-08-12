'use client'

import { Fragment, useMemo, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Form, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

const STANDARD_PRESET = ['view', 'create', 'update', 'delete']

/**
 * Feature x action grid.
 *
 * Rows are features (indented by hierarchy depth), columns are the actions that
 * actually exist somewhere in the visible set. Every edit is staged into a diff
 * and applied in one call, so add and remove are symmetric and reviewable.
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
    error,
    submitting,
    diff,
    changeCount,
    cellState,
    originalState,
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

  const actions = matrix?.actions ?? []
  const features = matrix?.features ?? []

  const presetActions = useMemo(() => STANDARD_PRESET.filter((name) => actions.some((a) => a.name === name)), [actions])

  const columnFullyGranted = useMemo(() => {
    const result = {}
    actions.forEach((column) => {
      const applicable = features.filter((f) => f.cells?.[column.name] && f.cells[column.name].state !== 'unavailable')
      result[column.name] =
        applicable.length > 0 &&
        applicable.every((f) => {
          const state = cellState(f.name, column.name)
          return state === 'granted' || state === 'inherited'
        })
    })
    return result
  }, [actions, features, cellState])

  const handleApply = async () => {
    const ok = await apply(scope === 'user' && reason ? { reason } : {})
    if (ok) {
      setConfirmOpen(false)
      setReason('')
    }
  }

  const renderCell = (feature, column) => {
    const state = cellState(feature.name, column.name)
    const original = originalState(feature.name, column.name)
    const changed = state !== original

    if (state === 'unavailable') {
      return (
        <td key={column.name} className="text-center align-middle matrix-cell">
          <span className="text-muted-30" title="No permission exists for this combination">
            —
          </span>
        </td>
      )
    }

    const config = {
      granted: { icon: 'solar:check-square-bold', className: 'text-primary' },
      inherited: { icon: 'solar:check-square-bold', className: 'text-secondary opacity-50' },
      denied: { icon: 'solar:close-square-bold', className: 'text-danger' },
      none: { icon: 'solar:stop-outline', className: 'text-muted-30' },
    }[state] || { icon: 'solar:stop-outline', className: 'text-muted-30' }

    const title =
      state === 'inherited'
        ? 'Inherited from a role — tick to grant directly as well'
        : state === 'denied'
          ? 'Explicitly denied'
          : state === 'granted'
            ? 'Granted'
            : 'Not granted'

    return (
      <td key={column.name} className={`text-center align-middle matrix-cell ${changed ? 'matrix-cell-changed' : ''}`}>
        <button
          type="button"
          className="btn btn-link p-0 border-0 lh-1"
          disabled={!canEdit}
          title={title}
          onClick={() => toggleCell(feature.name, column.name)}>
          <IconifyIcon icon={config.icon} className={`fs-18 ${config.className}`} />
        </button>
        {showDenyControls && canEdit && state !== 'denied' && (
          <button
            type="button"
            className="btn btn-link p-0 border-0 lh-1 ms-1 matrix-deny-btn"
            title="Explicitly deny (overrides any role grant)"
            onClick={() => setCell(feature.name, column.name, 'denied')}>
            <IconifyIcon icon="solar:forbidden-circle-broken" className="fs-14 text-danger opacity-50" />
          </button>
        )}
      </td>
    )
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
                </Badge>
              )}
            </div>

            <div className="d-flex align-items-center gap-2">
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
              {canEdit && presetActions.length > 0 && (
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  icon="solar:magic-stick-3-broken"
                  onClick={() => applyStandardPreset(presetActions)}
                  title={`Grant ${presetActions.join(', ')} across all visible features`}>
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

          {loading ? (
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
                              title={`${columnFullyGranted[column.name] ? 'Clear' : 'Grant'} "${column.label}" on all visible features`}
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
                  {features.map((feature, index) => {
                    // The backend returns rows already grouped by module and
                    // sorted alphabetically, so a heading is simply the point
                    // where the module changes.
                    const previous = index > 0 ? features[index - 1] : null
                    const startsModule = !previous || previous.module !== feature.module

                    return (
                      <Fragment key={feature.id}>
                        {startsModule && (
                          <tr className="matrix-module-row">
                            <td colSpan={actions.length + 1} className="bg-light py-1">
                              <span className="fw-bold fs-12 text-uppercase text-muted">{feature.module_label || feature.module}</span>
                            </td>
                          </tr>
                        )}
                        <tr>
                          <td className="matrix-feature-col">
                            <div className="d-flex align-items-center gap-2" style={{ paddingLeft: `${feature.depth * 16}px` }}>
                              {canEdit && (
                                <button
                                  type="button"
                                  className="btn btn-link p-0 border-0 lh-1 text-muted-30"
                                  title="Toggle every action on this feature"
                                  onClick={() => toggleRow(feature.name, true)}>
                                  <IconifyIcon icon="solar:double-alt-arrow-right-broken" className="fs-14" />
                                </button>
                              )}
                              <div className="overflow-hidden">
                                <div className="fw-semibold fs-13 text-dark text-truncate">{feature.label}</div>
                                <div className="text-muted fs-11 font-monospace text-truncate">
                                  {feature.name}
                                  {feature.source && feature.source !== 'hrm' && (
                                    <Badge bg="info" className="bg-opacity-10 text-info ms-2 fs-10">
                                      {feature.source}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          {actions.map((column) => renderCell(feature, column))}
                        </tr>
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
        message={`Apply ${changeCount} permission change${changeCount === 1 ? '' : 's'}?`}>
        <div className="mt-3">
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
        .text-muted-30 {
          color: #cbd5e1 !important;
        }
      `}</style>
    </>
  )
}

export default PermissionMatrix
