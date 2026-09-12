'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Badge, Spinner } from 'react-bootstrap'

import AppButton from '@/components/ui/AppButton'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

import { directoryApi, userRoleApi } from '../../utils/permissionApi'

const membersOf = (employees, roleId) =>
  employees
    .filter((row) => (row.role_ids || []).some((id) => String(id) === String(roleId)))
    .map((row) => String(row.id))

/**
 * Who holds this role.
 *
 * Replaces the dual-list transfer modal in the old `employee-role-assign` page
 * with the shared searchable picker, and stages add/remove into one diff
 * applied by a single bulk call.
 *
 * Membership comes from the permission directory, which already carries each
 * person's role ids — it used to join the employee list to `user-role/fetch-all`
 * in the browser, ~15s of requests before the picker appeared.
 */
const RoleMembersTab = ({ roleId, roleName, onChanged }) => {
  // Membership is saved through user-role/bulk-assign, guarded by
  // employee-role-assign:create — the capability that unlocks editing here.
  const { can } = useModulePermissions('employee-role-assign', ['create'])
  const canAssign = Boolean(can?.create)

  const [employees, setEmployees] = useState(() => directoryApi.peekPermissionDirectory()?.employees ?? [])
  const [originalIds, setOriginalIds] = useState(() => membersOf(employees, roleId))
  const [loading, setLoading] = useState(() => !directoryApi.peekPermissionDirectory())
  const [selectedIds, setSelectedIds] = useState(originalIds)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    try {
      const directory = await directoryApi.getPermissionDirectory()
      const list = directory?.employees ?? []
      setEmployees(list)

      // Current members become the initial selection, so the picker itself is
      // the diff surface: tick to add, untick to remove.
      const current = membersOf(list, roleId)
      setOriginalIds(current)
      setSelectedIds(current)
    } catch (err) {
      showToast(err.message || 'Failed to load members.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [roleId])

  useEffect(() => {
    load()
  }, [load])

  const items = useMemo(
    () =>
      employees.map((employee) => ({
        // Employee id doubles as the HRM username, which is what every
        // permission endpoint resolves against.
        id: String(employee.id),
        name: employee.name,
        badgeText: employee.employee_id ? `ID: ${employee.employee_id}` : undefined,
        subtitle: employee.department || employee.designation || '',
      })),
    [employees],
  )

  const toAdd = useMemo(
    () => selectedIds.filter((id) => !originalIds.includes(id)),
    [selectedIds, originalIds],
  )
  const toRemove = useMemo(
    () => originalIds.filter((id) => !selectedIds.includes(id)),
    [selectedIds, originalIds],
  )
  const changeCount = toAdd.length + toRemove.length

  const toggle = (id) =>
    setSelectedIds((prev) =>
      prev.includes(String(id)) ? prev.filter((x) => x !== String(id)) : [...prev, String(id)],
    )

  const selectAll = (ids, select) =>
    setSelectedIds((prev) => {
      const set = new Set(prev)
      ids.forEach((id) => (select ? set.add(id) : set.delete(id)))
      return Array.from(set)
    })

  const apply = async () => {
    setSubmitting(true)
    try {
      if (toAdd.length) {
        await userRoleApi.bulkAssign({ user_ids: toAdd, add_role_ids: [roleId] })
      }
      if (toRemove.length) {
        await userRoleApi.bulkAssign({ user_ids: toRemove, remove_role_ids: [roleId] })
      }
      showToast('Role membership updated.', 'success')
      setConfirmOpen(false)
      await load()
      onChanged?.()
    } catch (err) {
      showToast(err.message || 'Failed to update membership.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const nameFor = (id) => items.find((item) => item.id === id)?.name || id

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" className="me-2" />
        <span className="text-muted fs-13">Loading members…</span>
      </div>
    )
  }

  return (
    <>
      <Card className="border-0 shadow-sm">
        <CardHeader className="py-2 bg-transparent border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-18 text-primary" />
              Members
              <Badge bg="primary" className="bg-opacity-10 text-primary fs-12 fw-normal">
                {originalIds.length}
              </Badge>
              {changeCount > 0 && (
                <Badge bg="warning" className="bg-opacity-10 text-warning fs-12 fw-semibold">
                  {changeCount} unsaved
                </Badge>
              )}
            </span>
            {changeCount > 0 && canAssign && (
              <div className="d-flex gap-2">
                <AppButton variant="soft-secondary" size="sm" onClick={() => setSelectedIds(originalIds)}>
                  Discard
                </AppButton>
                <AppButton
                  variant="primary"
                  size="sm"
                  icon="solar:diskette-broken"
                  onClick={() => setConfirmOpen(true)}>
                  Apply ({changeCount})
                </AppButton>
              </div>
            )}
          </div>
        </CardHeader>
        <CardBody>
          <SearchableCheckboxList
            items={items}
            selectedIds={selectedIds}
            onToggle={toggle}
            onSelectAll={selectAll}
            placeholder="Search employees by name, ID or department…"
            emptyText="No employees found."
            disabled={!canAssign}
            maxHeight="440px"
            labelText={`${selectedIds.length} selected`}
          />
        </CardBody>
      </Card>

      <ActionConfirmModal
        show={confirmOpen}
        onHide={() => setConfirmOpen(false)}
        onConfirm={apply}
        actionName="Apply"
        variant="primary"
        submitting={submitting}
        message={`Update membership of "${roleName}"?`}>
        <div className="mt-3">
          {toAdd.length > 0 && (
            <div className="mb-2">
              <div className="fw-semibold fs-12 text-success text-uppercase mb-1">
                To add ({toAdd.length})
              </div>
              <div className="d-flex flex-wrap gap-1">
                {toAdd.slice(0, 15).map((id) => (
                  <Badge key={id} bg="success" className="bg-opacity-10 text-success fw-normal fs-11">
                    {nameFor(id)}
                  </Badge>
                ))}
                {toAdd.length > 15 && <span className="text-muted fs-11">+{toAdd.length - 15} more</span>}
              </div>
            </div>
          )}
          {toRemove.length > 0 && (
            <div>
              <div className="fw-semibold fs-12 text-danger text-uppercase mb-1">
                To remove ({toRemove.length})
              </div>
              <div className="d-flex flex-wrap gap-1">
                {toRemove.slice(0, 15).map((id) => (
                  <Badge key={id} bg="danger" className="bg-opacity-10 text-danger fw-normal fs-11">
                    {nameFor(id)}
                  </Badge>
                ))}
                {toRemove.length > 15 && (
                  <span className="text-muted fs-11">+{toRemove.length - 15} more</span>
                )}
              </div>
            </div>
          )}
        </div>
      </ActionConfirmModal>
    </>
  )
}

export default RoleMembersTab
