'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Spinner } from 'react-bootstrap'

import AppButton from '@/components/ui/AppButton'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

import { roleApi, userRoleApi } from '../../utils/permissionApi'

/**
 * Roles held by one person. Replaces the separate `employee-role-assign` page.
 *
 * Saving goes through `user-role/bulk-assign`, which the backend guards with
 * `employee-role-assign:create`, so that — not the host page's `update` — is
 * what unlocks editing here.
 */
const UserRolesTab = ({ userId, userName }) => {
  const { can } = useModulePermissions('employee-role-assign', ['create'])
  const canAssign = Boolean(can?.create)
  const [roles, setRoles] = useState([])
  const [originalIds, setOriginalIds] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [roleData, assignment] = await Promise.all([
        roleApi.getAll(),
        userRoleApi.getByUser(userId).catch(() => []),
      ])

      setRoles(Array.isArray(roleData) ? roleData : (roleData?.results ?? []))

      const rows = Array.isArray(assignment) ? assignment : (assignment?.results ?? [])
      const current = rows.flatMap((row) => (row.roles_detail || []).map((r) => String(r.id)))
      setOriginalIds(current)
      setSelectedIds(current)
    } catch (err) {
      showToast(err.message || 'Failed to load roles.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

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

  const toAdd = useMemo(
    () => selectedIds.filter((id) => !originalIds.includes(id)),
    [selectedIds, originalIds],
  )
  const toRemove = useMemo(
    () => originalIds.filter((id) => !selectedIds.includes(id)),
    [selectedIds, originalIds],
  )
  const changeCount = toAdd.length + toRemove.length

  const apply = async () => {
    setSubmitting(true)
    try {
      await userRoleApi.bulkAssign({
        user_ids: [userId],
        add_role_ids: toAdd,
        remove_role_ids: toRemove,
      })
      showToast('Roles updated.', 'success')
      setConfirmOpen(false)
      await load()
    } catch (err) {
      showToast(err.message || 'Failed to update roles.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const nameFor = (id) => items.find((item) => item.id === id)?.name || id

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" className="me-2" />
        <span className="text-muted fs-13">Loading roles…</span>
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
              Roles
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
          <p className="text-muted fs-12 mb-3">
            Roles are the normal way to grant access. Use Direct Overrides only for exceptions that
            do not fit any role.
          </p>
          <SearchableCheckboxList
            items={items}
            selectedIds={selectedIds}
            onToggle={(id) =>
              setSelectedIds((prev) =>
                prev.includes(String(id))
                  ? prev.filter((x) => x !== String(id))
                  : [...prev, String(id)],
              )
            }
            onSelectAll={(ids, select) =>
              setSelectedIds((prev) => {
                const set = new Set(prev)
                ids.forEach((id) => (select ? set.add(id) : set.delete(id)))
                return Array.from(set)
              })
            }
            placeholder="Search roles…"
            emptyText="No active roles available."
            disabled={!canAssign}
            showIdBadge={false}
            maxHeight="380px"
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
        message={`Update roles for ${userName}?`}>
        <div className="mt-3">
          {toAdd.length > 0 && (
            <div className="mb-2">
              <div className="fw-semibold fs-12 text-success text-uppercase mb-1">
                Roles to add ({toAdd.length})
              </div>
              <div className="d-flex flex-wrap gap-1">
                {toAdd.map((id) => (
                  <Badge key={id} bg="success" className="bg-opacity-10 text-success fw-normal fs-11">
                    {nameFor(id)}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          {toRemove.length > 0 && (
            <div>
              <div className="fw-semibold fs-12 text-danger text-uppercase mb-1">
                Roles to remove ({toRemove.length})
              </div>
              <div className="d-flex flex-wrap gap-1">
                {toRemove.map((id) => (
                  <Badge key={id} bg="danger" className="bg-opacity-10 text-danger fw-normal fs-11">
                    {nameFor(id)}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </ActionConfirmModal>
    </>
  )
}

export default UserRolesTab
