'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Form, Spinner } from 'react-bootstrap'

import { IconifyIcon, UniversalSearchableDropdown, readEventValue } from '@/core'
import { userPermissionApi } from '../utils/permissionApi'
import AccessStatTiles from './AccessStatTiles'
import AccessSummaryView from './AccessSummaryView'

const SOURCE_FILTER_OPTIONS = [
  { value: 'all', label: 'All sources' },
  { value: 'allowed', label: 'Allowed only' },
  { value: 'denied', label: 'Denied only' },
  { value: 'role', label: 'From roles' },
  { value: 'direct', label: 'Direct grants' },
]

const humanise = (slug) => {
  const text = String(slug || '').replace(/[-_]+/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const SOURCE_CONFIG = {
  role: { label: 'Role', variant: 'primary', icon: 'solar:users-group-rounded-bold' },
  direct_grant: { label: 'Direct grant', variant: 'success', icon: 'solar:add-circle-bold' },
  direct_deny: { label: 'Denied', variant: 'danger', icon: 'solar:forbidden-circle-bold' },
}

/**
 * "What can this person actually do, and why?"
 *
 * This is the question the previous module could not answer on any screen:
 * role grants and direct grants lived on separate pages that never
 * cross-referenced each other. Every row here names its source.
 */
const EffectiveAccessPanel = ({ userId, companyId, onJumpToHistory }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState('all')

  const load = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError('')
    try {
      setData(await userPermissionApi.getEffective(userId, companyId))
    } catch (err) {
      setError(err.message || 'Failed to load effective access.')
    } finally {
      setLoading(false)
    }
  }, [userId, companyId])

  useEffect(() => {
    load()
  }, [load])

  const grouped = useMemo(() => {
    const entries = data?.permissions ?? []
    const term = search.trim().toLowerCase()

    const filtered = entries.filter((entry) => {
      if (sourceFilter === 'allowed' && !entry.allowed) return false
      if (sourceFilter === 'denied' && entry.allowed) return false
      if (sourceFilter === 'direct' && entry.source !== 'direct_grant') return false
      if (sourceFilter === 'role' && entry.source !== 'role') return false
      if (!term) return true
      // A match on a parent feature counts too, as in the permission grid:
      // searching "dashboard" lists everything that sits under it.
      return (
        entry.feature.toLowerCase().includes(term) ||
        entry.feature_label?.toLowerCase().includes(term) ||
        entry.action.toLowerCase().includes(term) ||
        (entry.feature_path || []).some(
          (ancestor) =>
            ancestor.name?.toLowerCase().includes(term) || ancestor.label?.toLowerCase().includes(term),
        )
      )
    })

    // Module -> feature -> chips, the same shape the role summary uses. A
    // feature's module is its top ancestor; a root feature is its own module.
    const byModule = new Map()
    filtered.forEach((entry) => {
      const root = entry.feature_path?.[0]
      const moduleKey = root?.name || entry.feature
      if (!byModule.has(moduleKey)) {
        byModule.set(moduleKey, {
          key: moduleKey,
          label: root?.label || entry.feature_label || entry.feature,
          held: 0,
          features: new Map(),
        })
      }
      const moduleGroup = byModule.get(moduleKey)
      if (!moduleGroup.features.has(entry.feature)) {
        moduleGroup.features.set(entry.feature, { name: entry.feature, label: entry.feature_label || entry.feature, chips: [] })
      }
      if (entry.allowed) moduleGroup.held += 1

      const config = SOURCE_CONFIG[entry.source] || SOURCE_CONFIG.role
      moduleGroup.features.get(entry.feature).chips.push({
        key: entry.action,
        label: humanise(entry.action),
        variant: config.variant,
        struck: !entry.allowed,
        title: `${config.label} — ${entry.source_detail}`,
        onClick: onJumpToHistory ? () => onJumpToHistory(entry) : undefined,
      })
    })

    return Array.from(byModule.values())
      .map((moduleGroup) => ({ ...moduleGroup, features: Array.from(moduleGroup.features.values()) }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [data, search, sourceFilter, onJumpToHistory])

  const stats = useMemo(
    () => [
      { label: 'Allowed', value: data?.totals?.allowed ?? 0, icon: 'solar:check-circle-broken', variant: 'success' },
      { label: 'From roles', value: data?.totals?.from_roles ?? 0, icon: 'solar:users-group-rounded-broken', variant: 'primary' },
      { label: 'Direct grants', value: data?.totals?.direct ?? 0, icon: 'solar:add-circle-broken', variant: 'info' },
      { label: 'Denied', value: data?.totals?.denied ?? 0, icon: 'solar:forbidden-circle-broken', variant: 'danger' },
    ],
    [data],
  )

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" className="me-2" />
        <span className="text-muted fs-13">Loading effective access…</span>
      </div>
    )
  }

  if (error) return <div className="alert alert-danger fs-13">{error}</div>

  return (
    <>
      <AccessStatTiles stats={stats} />

      {data?.roles?.length > 0 && (
        <Card className="border-0 shadow-sm mb-3">
          <CardBody className="py-2 d-flex align-items-center gap-2 flex-wrap">
            <span className="text-muted fs-12 fw-semibold text-uppercase">Roles held:</span>
            {data.roles.map((role) => (
              <Badge key={role} bg="primary" className="bg-opacity-10 text-primary fw-normal fs-12">
                {role}
              </Badge>
            ))}
          </CardBody>
        </Card>
      )}

      <Card className="border-0 shadow-sm">
        <CardHeader className="py-2 bg-transparent border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:shield-user-broken" className="fs-18 text-primary" />
              Access Summary
            </span>
            <div className="d-flex align-items-center gap-2">
              <UniversalSearchableDropdown
                size="sm"
                name="effective-source-filter"
                style={{ width: 150 }}
                options={SOURCE_FILTER_OPTIONS}
                value={sourceFilter}
                onChange={(e) => setSourceFilter(readEventValue(e) || 'all')}
                searchable={false}
                isClearable={false}
                showIcon={false}
              />
              <Form.Control
                size="sm"
                style={{ width: 240 }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search feature or action…"
              />
            </div>
          </div>
        </CardHeader>

        <CardBody className="p-0">
          <div className="d-flex align-items-center flex-wrap gap-3 px-3 py-2 border-bottom bg-light-subtle fs-12 text-muted">
            <span className="fw-semibold text-uppercase fs-11">Where it comes from</span>
            {Object.entries(SOURCE_CONFIG).map(([key, config]) => (
              <span key={key} className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon={config.icon} className={`fs-14 text-${config.variant}`} />
                {config.label}
              </span>
            ))}
            <span className="ms-auto d-none d-md-inline">Hover a permission for its source; click it to see its history.</span>
          </div>

          <AccessSummaryView
            modules={grouped}
            forceOpen={Boolean(search.trim()) || sourceFilter !== 'all'}
            emptyState={
              <div className="text-muted text-center py-5 d-flex flex-column align-items-center">
                <IconifyIcon icon="solar:shield-cross-broken" className="fs-32 mb-2 text-muted-30" />
                <span className="fs-13">
                  {data?.permissions?.length
                    ? 'Nothing matches these filters.'
                    : 'This person has no access at all — assign a role or grant permissions directly.'}
                </span>
              </div>
            }
          />
        </CardBody>
      </Card>

      <style jsx global>{`
        .text-muted-30 {
          color: #cbd5e1 !important;
        }
      `}</style>
    </>
  )
}

export default EffectiveAccessPanel
