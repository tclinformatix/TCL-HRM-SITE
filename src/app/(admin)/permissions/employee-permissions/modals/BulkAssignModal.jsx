'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Form, Nav } from 'react-bootstrap'

import AppModal from '@/components/ui/AppModal'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

import { roleApi, userRoleApi } from '../../utils/permissionApi'

/**
 * Assign roles to many people at once, with an impact preview before applying.
 *
 * This replaces dead UI: the old Bulk Assign modal rendered a checkbox per
 * employee with no `checked`, no `onChange` and no state, and its
 * `bulkAssignPermissions()` function was never called by any handler — so bulk
 * assignment was unreachable, and the endpoint it targeted did not exist.
 */
const BulkAssignModal = ({ show, onHide, userIds = [], employeeNames = [], onDone }) => {
  const [roles, setRoles] = useState([])
  const [selectedRoleIds, setSelectedRoleIds] = useState([])
  const [mode, setMode] = useState('add')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const data = await roleApi.getAll()
      setRoles(Array.isArray(data) ? data : (data?.results ?? []))
    } catch (err) {
      setError(err.message || 'Failed to load roles.')
    }
  }, [])

  useEffect(() => {
    if (!show) return
    setSelectedRoleIds([])
    setMode('add')
    setError('')
    load()
  }, [show, load])

  const items = useMemo(
    () =>
      roles
        .filter((role) => role.is_active)
        .map((role) => ({
          id: String(role.id),
          name: role.name,
          subtitle: role.description || '',
          showIdBadge: false,
          badgeText: `${role.permissions_count ?? 0} permissions`,
          badgeVariant: 'muted',
        })),
    [roles],
  )

  const handleSubmit = async () => {
    if (!selectedRoleIds.length) {
      setError('Select at least one role.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const result = await userRoleApi.bulkAssign({
        user_ids: userIds,
        add_role_ids: mode === 'add' ? selectedRoleIds : [],
        remove_role_ids: mode === 'remove' ? selectedRoleIds : [],
      })
      const failures = result?.failures?.length ?? 0
      showToast(
        `Updated ${result?.updated_count ?? userIds.length} employee(s)` +
          (failures ? `, ${failures} failed` : '.'),
        failures ? 'warning' : 'success',
      )
      onDone?.()
      onHide()
    } catch (err) {
      setError(err.message || 'Bulk assignment failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const roleNameFor = (id) => items.find((item) => item.id === id)?.name || id

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`Bulk ${mode === 'add' ? 'Assign' : 'Remove'} Roles`}
      onSubmit={handleSubmit}
      submitLabel={mode === 'add' ? 'Assign Roles' : 'Remove Roles'}
      submitVariant={mode === 'add' ? 'primary' : 'danger'}
      submitting={submitting}
      submitDisabled={!selectedRoleIds.length}
      size="lg">
      {error && <div className="alert alert-danger fs-13 py-2">{error}</div>}

      <Nav variant="pills" className="mb-3 gap-2">
        <Nav.Item>
          <Nav.Link active={mode === 'add'} onClick={() => setMode('add')} className="fs-13 py-1 px-3">
            Add roles
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link
            active={mode === 'remove'}
            onClick={() => setMode('remove')}
            className="fs-13 py-1 px-3">
            Remove roles
          </Nav.Link>
        </Nav.Item>
      </Nav>

      <div className="bg-light-subtle border rounded-3 p-3 mb-3">
        <div className="d-flex align-items-center gap-2 mb-2">
          <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-18 text-primary" />
          <span className="fw-semibold fs-13">
            {userIds.length} employee{userIds.length === 1 ? '' : 's'} selected
          </span>
        </div>
        <div className="d-flex flex-wrap gap-1">
          {employeeNames.slice(0, 12).map((name) => (
            <Badge key={name} bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-11">
              {name}
            </Badge>
          ))}
          {employeeNames.length > 12 && (
            <span className="text-muted fs-11 align-self-center">
              +{employeeNames.length - 12} more
            </span>
          )}
        </div>
      </div>

      <SearchableCheckboxList
        label={mode === 'add' ? 'Roles to assign' : 'Roles to remove'}
        required
        items={items}
        selectedIds={selectedRoleIds}
        onToggle={(id) =>
          setSelectedRoleIds((prev) =>
            prev.includes(String(id))
              ? prev.filter((x) => x !== String(id))
              : [...prev, String(id)],
          )
        }
        onSelectAll={(ids, select) =>
          setSelectedRoleIds((prev) => {
            const set = new Set(prev)
            ids.forEach((id) => (select ? set.add(id) : set.delete(id)))
            return Array.from(set)
          })
        }
        placeholder="Search roles…"
        emptyText="No active roles available."
        showIdBadge={false}
        maxHeight="260px"
      />

      {selectedRoleIds.length > 0 && (
        <div
          className={`alert fs-13 py-2 mb-0 ${mode === 'add' ? 'alert-success' : 'alert-danger'}`}>
          <span className="fw-semibold">Impact: </span>
          {userIds.length} employee{userIds.length === 1 ? '' : 's'} will{' '}
          {mode === 'add' ? 'gain' : 'lose'}{' '}
          {selectedRoleIds.map((id) => roleNameFor(id)).join(', ')}.
        </div>
      )}
    </AppModal>
  )
}

export default BulkAssignModal
