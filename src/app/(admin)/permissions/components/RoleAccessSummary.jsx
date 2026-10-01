'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, ProgressBar, Spinner } from 'react-bootstrap'

import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import TableSearch from '@/components/table/TableSearch'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import { matrixApi } from '../utils/permissionApi'
import AccessSummaryView from './AccessSummaryView'

/**
 * What a role grants, at a glance.
 *
 * The permission grid answers "is this one cell ticked?" across ~280 features
 * and 28 actions, most of them empty for any given role. This reads the same
 * data the other way round: only what is granted, grouped by module, with how
 * much of each module that covers and which modules are untouched.
 *
 * @param {string|number} roleId
 * @param {Function} [fetchMatrix] - () => matrix payload; defaults to the role grid.
 *   The default-permissions page passes its own, since it reads through a
 *   different endpoint.
 * @param {Function} [onEdit] - shows an "Edit permissions" button
 * @param {*} [refreshKey] - change it to refetch
 */
const RoleAccessSummary = ({ roleId, fetchMatrix, onEdit, refreshKey = 0, subjectLabel = 'This role' }) => {
  const [matrix, setMatrix] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = fetchMatrix ? await fetchMatrix() : await matrixApi.get('role', roleId, { compact: 1 })
      setMatrix(data)
    } catch (err) {
      setError(err.message || 'Failed to load the access summary.')
    } finally {
      setLoading(false)
    }
  }, [roleId, fetchMatrix])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const { modules, emptyModules, held, available, moduleTotal } = useMemo(() => {
    const actionLabels = new Map((matrix?.actions ?? []).map((action) => [action.name, action.label]))
    const order = (matrix?.actions ?? []).map((action) => action.name)
    const byModule = new Map()

    ;(matrix?.features ?? []).forEach((feature) => {
      const key = feature.module || feature.name
      if (!byModule.has(key)) {
        byModule.set(key, { key, label: feature.module_label || key, held: 0, available: 0, features: [] })
      }
      const module = byModule.get(key)
      const cells = feature.cells || {}
      const names = order.filter((name) => cells[name] && cells[name] !== 'unavailable')
      module.available += names.length

      const granted = names.filter((name) => cells[name] === 'granted' || cells[name] === 'inherited')
      if (!granted.length) return
      module.held += granted.length
      module.features.push({
        name: feature.name,
        label: feature.label,
        chips: granted.map((name) => ({
          key: name,
          label: actionLabels.get(name) || name,
          variant: 'primary',
        })),
      })
    })

    const all = Array.from(byModule.values())
    return {
      modules: all.filter((module) => module.features.length > 0),
      emptyModules: all.filter((module) => module.features.length === 0).map((module) => module.label),
      held: all.reduce((sum, module) => sum + module.held, 0),
      available: all.reduce((sum, module) => sum + module.available, 0),
      moduleTotal: all.length,
    }
  }, [matrix])

  const term = search.trim().toLowerCase()
  const visibleModules = useMemo(() => {
    if (!term) return modules
    return modules
      .map((module) => {
        if (module.label.toLowerCase().includes(term)) return module
        const features = module.features.filter(
          (feature) =>
            feature.label?.toLowerCase().includes(term) ||
            feature.name.toLowerCase().includes(term) ||
            feature.chips.some((chip) => chip.label.toLowerCase().includes(term)),
        )
        return features.length ? { ...module, features } : null
      })
      .filter(Boolean)
  }, [modules, term])

  if (loading && !matrix) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" className="me-2" />
        <span className="text-muted fs-13">Loading access summary…</span>
      </div>
    )
  }

  if (error && !matrix) {
    return (
      <InfoAlert variant="danger" icon="solar:danger-triangle-broken">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <span>{error}</span>
          <AppButton variant="soft-danger" size="sm" icon="solar:refresh-broken" onClick={load}>
            Try again
          </AppButton>
        </div>
      </InfoAlert>
    )
  }

  const percent = available ? Math.round((held / available) * 100) : 0

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="py-2 bg-transparent border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18 text-primary" />
            Access Summary
          </span>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <TableSearch
              value={search}
              onChange={setSearch}
              placeholder="Search module, feature or action…"
              width={260}
            />
            {onEdit && (
              <AppButton variant="soft-primary" icon="solar:pen-new-square-broken" onClick={onEdit}>
                Edit permissions
              </AppButton>
            )}
          </div>
        </div>
      </CardHeader>

      <CardBody className="p-0">
        <div className="px-3 py-3 border-bottom bg-light-subtle">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
            <span className="fs-13">
              {held === 0 ? (
                <>{subjectLabel} grants no permissions yet.</>
              ) : (
                <>
                  {subjectLabel} grants <strong>{held}</strong> of {available} permissions, across{' '}
                  <strong>{modules.length}</strong> of {moduleTotal} modules.
                </>
              )}
            </span>
            <span className="text-muted fs-12 font-monospace">{percent}%</span>
          </div>
          <ProgressBar now={percent} variant="primary" style={{ height: 6 }} />
        </div>

        <AccessSummaryView
          modules={visibleModules}
          emptyModules={term ? [] : emptyModules}
          forceOpen={Boolean(term)}
          emptyState={
            <div className="text-muted text-center py-5 d-flex flex-column align-items-center">
              <IconifyIcon icon="solar:shield-cross-broken" className="fs-32 mb-2 opacity-50" />
              <span className="fs-13">
                {held === 0 ? 'Nothing has been granted yet.' : `Nothing granted matches “${search}”.`}
              </span>
              {held === 0 && onEdit && (
                <AppButton variant="primary" className="mt-3" icon="solar:pen-new-square-broken" onClick={onEdit}>
                  Grant permissions
                </AppButton>
              )}
            </div>
          }
        />
      </CardBody>
    </Card>
  )
}

export default RoleAccessSummary
