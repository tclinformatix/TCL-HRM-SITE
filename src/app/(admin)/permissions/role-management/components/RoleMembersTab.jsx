'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Badge, Spinner } from 'react-bootstrap'

import AppButton from '@/components/ui/AppButton'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

import { directoryApi, userRoleApi } from '../../utils/permissionApi'

/**
 * Who holds this role.
 *
 * Replaces the dual-list transfer modal in the old `employee-role-assign` page
 * with the shared searchable picker, and stages add/remove into one diff
 * applied by a single bulk call.
 */
const RoleMembersTab = ({ roleId, roleName, can, onChanged }) => {
  const [employees, setEmployees] = useState([])
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState([])
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [employeeData, assignmentData] = await Promise.all([
        directoryApi.getEmployees(),
        userRoleApi.getAll(),
      ])
      const employeeList = Array.isArray(employeeData)
        ? employeeData
        : (employeeData?.results ?? employeeData?.data ?? [])
      const assignmentList = Array.isArray(assignmentData)
        ? assignmentData
        : (assignmentData?.results ?? [])

      setEmployees(employeeList)
      setAssignments(assignmentList)

      // Current members become the initial selection, so the picker itself is
      // the diff surface: tick to add, untick to remove.
      //
      // Keyed by username (== employee id): `UserRole.user` is the HRMUser UUID,
      // which the employee payload does not carry.
      const current = assignmentList
        .filter((row) =>
          (row.roles_detail || []).some((role) => String(role.id) === String(roleId)),
        )
        .map((row) => String(row.username ?? row.user))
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

  const originalIds = useMemo(
    () =>
      assignments
        .filter((row) =>
          (row.roles_detail || []).some((role) => String(role.id) === String(roleId)),
        )
        .map((row) => String(row.username ?? row.user)),
    [assignments, roleId],
  )

  const items = useMemo(
    () =>
      employees.map((employee) => ({
        // Employee id doubles as the HRM username, which is what every
        // permission endpoint resolves against.
        id: String(employee.employee_id ?? employee.id),
        name:
          employee.employee_full_name ||
          `${employee.employee_first_name ?? ''} ${employee.employee_last_name ?? ''}`.trim() ||
          employee.employee_id,
        badgeText: employee.employee_id ? `ID: ${employee.employee_id}` : undefined,
        subtitle:
          employee.employee_department_name ||
          employee.department_name ||
          employee.employee_designation_name ||
          '',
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
            {changeCount > 0 && can?.update && (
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
            disabled={!can?.update}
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
