'use client'

import { useCallback, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'

import {
  AppBadge,
  AppButton,
  CrudListPage,
  UniversalSearchableDropdown,
  makeSelectionColumn,
  useCrudList,
  useFeaturePermissions,
  useRowSelection,
  useUrlFilter,
} from '@/core'

import {
  ROLE_MODULE_CONFIG,
  roleCrudApi,
} from './config/module.config'
import AccessStatTiles from '../components/AccessStatTiles'
import AccessAuditFeed from '../components/AccessAuditFeed'
import BulkAccessModal from '../components/BulkAccessModal'
import BulkOperationsLog from '../components/BulkOperationsLog'
import useRoleTableConfig from './hooks/useRoleTableConfig'
import RoleFormModal from './modals/RoleFormModal'
import RoleDeleteModal from './modals/RoleDeleteModal'

const ANY_ROLE = () => true

const STATUS_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
]
const TYPE_OPTIONS = [
  { label: 'Custom', value: 'custom' },
  { label: 'System', value: 'system' },
]

/**
 * Role list.
 *
 * Uses @/core CrudListPage + useCrudList for URL-synced pagination, search,
 * filters, RBAC guard, and history modals. Stat tiles summarize all roles
 * and double as quick filter shortcuts.
 */
const RoleManagementPage = () => {
  const router = useRouter()
  const patchUrl = useUrlFilter()

  const crud = useCrudList(ROLE_MODULE_CONFIG, roleCrudApi, {
    requireCompany: false,
    recordLabel: (record) => record?.name,
  })

  // Grant-all / revoke-all on roles are `role-permissions` capabilities.
  const { can: bulkCan } = useFeaturePermissions('role-permissions', ['grant-all', 'revoke-all'])

  const [formOpen, setFormOpen] = useState(false)
  const [editingRole, setEditingRole] = useState(null)
  const [deletingRole, setDeletingRole] = useState(null)
  const [bulkAccess, setBulkAccess] = useState(null)
  const [operationsKey, setOperationsKey] = useState(0)

  const roles = crud.records
  const summary = crud.rawData?.summary
  const statusFilter = crud.filterValues?.status || ''
  const typeFilter = crud.filterValues?.type || ''
  const hasFilters = Boolean(crud.searchText || statusFilter || typeFilter)

  const openEdit = useCallback((record) => {
    setEditingRole(record)
    setFormOpen(true)
  }, [])

  const openCreate = useCallback(() => {
    setEditingRole(null)
    setFormOpen(true)
  }, [])

  const goToDetail = useCallback(
    (record) => router.push(`/permissions/role-management/${record.id}`),
    [router],
  )

  const goToMembers = useCallback(
    (record) => router.push(`/permissions/role-management/${record.id}?tab=members`),
    [router],
  )

  const { columns, actions } = useRoleTableConfig({
    onView: goToDetail,
    onEdit: openEdit,
    onDelete: setDeletingRole,
    onHistory: crud.onRowHistory,
    onMembers: goToMembers,
    can: crud.can,
  })

  const setFilters = useCallback(
    (filters) => patchUrl({ ...filters, page: '1' }),
    [patchUrl],
  )

  const clearFilters = useCallback(() => {
    crud.handleResetFilters()
  }, [crud])

  const canBulkAccess = Boolean(bulkCan?.grantAll || bulkCan?.revokeAll)
  const selection = useRowSelection(roles, ANY_ROLE)
  const tableColumns = canBulkAccess ? [makeSelectionColumn(selection), ...columns] : columns
  const selectedNames = selection.validRows.map((role) => role.name)

  const stats = useMemo(
    () => [
      {
        label: 'All roles',
        value: summary?.total,
        icon: 'solar:users-group-rounded-broken',
        variant: 'primary',
        hint: 'Show every role',
        active: !statusFilter && !typeFilter,
        onClick: () => setFilters({ status: '', type: '' }),
      },
      {
        label: summary?.inactive ? `Active · ${summary.inactive} inactive` : 'Active',
        value: summary?.active,
        icon: 'solar:check-circle-broken',
        variant: 'success',
        hint: 'Show active roles only',
        active: statusFilter === 'active',
        onClick: () => setFilters({ status: statusFilter === 'active' ? '' : 'active' }),
      },
      {
        label: 'System',
        value: summary?.system,
        icon: 'solar:lock-keyhole-broken',
        variant: 'warning',
        hint: 'Show system roles only',
        active: typeFilter === 'system',
        onClick: () => setFilters({ type: typeFilter === 'system' ? '' : 'system' }),
      },
      {
        label: 'Members',
        value: summary?.members_assigned,
        icon: 'solar:user-check-broken',
        variant: 'info',
        hint: 'Members assigned across all active roles',
      },
    ],
    [summary, statusFilter, typeFilter, setFilters],
  )

  const afterBulkChange = () => {
    selection.clear()
    setOperationsKey((key) => key + 1)
    crud.refetch()
  }

  // A new role grants nothing, so go straight to its permissions tab after create.
  const afterSave = (saved, { created } = {}) => {
    if (created && saved?.id) {
      router.push(`/permissions/role-management/${saved.id}?tab=permissions`)
      return
    }
    crud.refetch()
  }

  const afterDelete = () => {
    selection.clear()
    crud.refetch()
  }

  return (
    <CrudListPage
      config={ROLE_MODULE_CONFIG}
      crud={crud}
      columns={tableColumns}
      actions={actions}
      tableTitle="Roles"
      titleIcon="solar:users-group-rounded-broken"
      createLabel="Create Role"
      onCreateClick={openCreate}
      onRowClick={goToDetail}
      onEdit={openEdit}
      onDelete={setDeletingRole}
      beforeTable={<AccessStatTiles stats={stats} />}
      preActions={
        <>
          {bulkCan?.grantAll && (
            <AppButton
              variant="soft-success"
              icon="solar:shield-check-broken"
              onClick={() => setBulkAccess({ mode: 'grant', targetAll: true })}>
              Grant all
            </AppButton>
          )}
          {bulkCan?.revokeAll && (
            <AppButton
              variant="soft-danger"
              icon="solar:shield-cross-broken"
              onClick={() => setBulkAccess({ mode: 'revoke', targetAll: true })}>
              Revoke all
            </AppButton>
          )}
        </>
      }
      tableProps={{
        company: 'all',
        searchPlaceholder: 'Search by name or description…',
        titleBadge: hasFilters ? (
          <AppButton
            variant="soft-secondary"
            size="sm"
            pill
            icon="solar:close-circle-broken"
            className="py-0 px-2 fs-11"
            onClick={clearFilters}>
            Clear filters
          </AppButton>
        ) : null,
        searchActions: (
          <div className="d-flex gap-2">
            <UniversalSearchableDropdown
              size="sm"
              name="role-status"
              placeholder="Any status"
              options={STATUS_OPTIONS}
              value={statusFilter || null}
              onChange={(e) => crud.handleFilterChange('status', e?.target?.value || '')}
              searchable={false}
              style={{ minWidth: 130, flex: '1 1 130px' }}
            />
            <UniversalSearchableDropdown
              size="sm"
              name="role-type"
              placeholder="Any type"
              options={TYPE_OPTIONS}
              value={typeFilter || null}
              onChange={(e) => crud.handleFilterChange('type', e?.target?.value || '')}
              searchable={false}
              style={{ minWidth: 120, flex: '1 1 120px' }}
            />
          </div>
        ),
        emptyText: hasFilters
          ? 'No roles match this search or filter.'
          : 'No roles yet. Create one to start granting access.',
        emptyAction: hasFilters
          ? { label: 'Clear filters', variant: 'soft-secondary', icon: 'solar:close-circle-broken', onClick: clearFilters }
          : crud.can?.create
            ? { label: 'Create Role', icon: 'solar:add-circle-broken', onClick: openCreate }
            : null,
        bulkActionsSection:
          canBulkAccess && selection.validIds.length > 0 ? (
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <AppBadge variant="primary" soft className="fs-12">
                {selection.validIds.length} selected
              </AppBadge>
              {bulkCan?.grantAll && (
                <AppButton
                  variant="soft-success"
                  size="sm"
                  icon="solar:shield-check-broken"
                  onClick={() => setBulkAccess({ mode: 'grant', targetAll: false })}>
                  Grant all
                </AppButton>
              )}
              {bulkCan?.revokeAll && (
                <AppButton
                  variant="soft-danger"
                  size="sm"
                  icon="solar:shield-cross-broken"
                  onClick={() => setBulkAccess({ mode: 'revoke', targetAll: false })}>
                  Revoke all
                </AppButton>
              )}
              <AppButton variant="soft-secondary" size="sm" onClick={selection.clear}>
                Clear
              </AppButton>
            </div>
          ) : null,
      }}>
      {canBulkAccess && (
        <BulkOperationsLog
          targetType="ROLE"
          title="Role bulk access operations"
          refreshKey={operationsKey}
          canUndo
          onUndone={crud.refetch}
        />
      )}

      {crud.can?.auditViewModel && <AccessAuditFeed />}

      <RoleFormModal
        show={formOpen}
        onHide={() => setFormOpen(false)}
        role={editingRole}
        onSaved={afterSave}
      />

      <RoleDeleteModal
        show={Boolean(deletingRole)}
        onHide={() => setDeletingRole(null)}
        role={deletingRole}
        onDeleted={afterDelete}
      />

      <BulkAccessModal
        show={Boolean(bulkAccess)}
        onHide={() => setBulkAccess(null)}
        targetType="role"
        initialMode={bulkAccess?.mode}
        initialTargetAll={bulkAccess?.targetAll}
        selectedIds={selection.validIds}
        selectedNames={selectedNames}
        canGrant={Boolean(bulkCan?.grantAll)}
        canRevoke={Boolean(bulkCan?.revokeAll)}
        onDone={afterBulkChange}
      />
    </CrudListPage>
  )
}

export default RoleManagementPage
