'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Form, Spinner } from 'react-bootstrap'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { userPermissionApi } from '../utils/permissionApi'
import AccessStatTiles from './AccessStatTiles'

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

    const byFeature = new Map()
    filtered.forEach((entry) => {
      if (!byFeature.has(entry.feature)) {
        byFeature.set(entry.feature, { feature: entry.feature, label: entry.feature_label, entries: [] })
      }
      byFeature.get(entry.feature).entries.push(entry)
    })
    return Array.from(byFeature.values())
  }, [data, search, sourceFilter])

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
              Effective Access
            </span>
            <div className="d-flex align-items-center gap-2">
              <Form.Select
                size="sm"
                style={{ width: 150 }}
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}>
                <option value="all">All sources</option>
                <option value="allowed">Allowed only</option>
                <option value="denied">Denied only</option>
                <option value="role">From roles</option>
                <option value="direct">Direct grants</option>
              </Form.Select>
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
          {grouped.length === 0 ? (
            <div className="text-muted text-center py-5 d-flex flex-column align-items-center">
              <IconifyIcon icon="solar:shield-cross-broken" className="fs-32 mb-2 text-muted-30" />
              <span className="fs-13">
                {data?.permissions?.length
                  ? 'Nothing matches these filters.'
                  : 'This person has no access at all — assign a role or grant permissions directly.'}
              </span>
            </div>
          ) : (
            <div className="effective-list">
              {grouped.map((group) => (
                <div key={group.feature} className="effective-group">
                  <div className="effective-group-header">
                    <span className="fw-semibold fs-13 text-dark">{group.label}</span>
                    <span className="text-muted fs-11 font-monospace ms-2">{group.feature}</span>
                  </div>
                  <div className="d-flex flex-wrap gap-2 px-3 pb-3">
                    {group.entries.map((entry) => {
                      const config = SOURCE_CONFIG[entry.source] || SOURCE_CONFIG.role
                      return (
                        <button
                          key={`${entry.feature}-${entry.action}`}
                          type="button"
                          className={`effective-chip border-${config.variant}-subtle bg-${config.variant}-subtle text-${config.variant}`}
                          title={entry.source_detail}
                          onClick={() => onJumpToHistory?.(entry)}>
                          <IconifyIcon icon={config.icon} className="fs-13" />
                          <span className="fw-semibold">{entry.action}</span>
                          <span className="effective-chip-source">{config.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <style jsx global>{`
        .effective-group + .effective-group {
          border-top: 1px solid var(--bs-border-color);
        }
        .effective-group-header {
          padding: 10px 16px 6px;
        }
        .effective-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 999px;
          border: 1px solid;
          font-size: 12px;
          transition: all 0.15s ease;
        }
        .effective-chip:hover {
          transform: translateY(-1px);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
        }
        .effective-chip-source {
          font-size: 10.5px;
          opacity: 0.75;
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }
        .text-muted-30 {
          color: #cbd5e1 !important;
        }
      `}</style>
    </>
  )
}

export default EffectiveAccessPanel
