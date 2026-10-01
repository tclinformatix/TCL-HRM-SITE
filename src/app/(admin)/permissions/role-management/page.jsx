'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Badge, Col, Row } from 'react-bootstrap'

import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SmartTableSection from '@/components/table/SmartTableSection'
import { makeSelectionColumn } from '@/components/table/SelectionColumn'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { ModuleStateGuard } from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useRowSelection from '@/hooks/useRowSelection'
import useUrlFilter from '@/hooks/useUrlFilter'
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync'

import { roleApi } from '../utils/permissionApi'
import AccessStatTiles from '../components/AccessStatTiles'
import AccessAuditFeed from '../components/AccessAuditFeed'
import BulkAccessModal from '../components/BulkAccessModal'
import BulkOperationsLog from '../components/BulkOperationsLog'
import useRoleTableConfig from './hooks/useRoleTableConfig'
import RoleFormModal from './modals/RoleFormModal'
import RoleDeleteModal from './modals/RoleDeleteModal'

const FEATURE_NAME = 'role-management'
const ANY_ROLE = () => true
const DEFAULT_PAGE_SIZE = 20

const STATUS_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
]
const TYPE_OPTIONS = [
  { label: 'Custom', value: 'custom' },
  { label: 'System', value: 'system' },
]

const positiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

/**
 * Role list.
 *
 * The server pages, searches (name and description) and sorts A–Z; this page
 * keeps `page`, `page_size`, `search`, `status` and `type` in the URL so a
 * filtered view survives a refresh and can be shared. The stat tiles describe
 * every role regardless of the filter, and double as the filter's shortcuts.
 */
const RoleManagementPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])
  // Grant-all / revoke-all on roles are `role-permissions` capabilities.
  const { can: bulkCan } = useModulePermissions('role-permissions', ['grant-all', 'revoke-all'])

  const page = positiveInt(searchParams.get('page'), 1)
  const pageSize = positiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE)
  const search = searchParams.get('search') || ''
  const statusFilter = searchParams.get('status') || ''
  const typeFilter = searchParams.get('type') || ''

  const query = useMemo(
    () => ({ page, page_size: pageSize, search, status: statusFilter, type: typeFilter }),
    [page, pageSize, search, statusFilter, typeFilter],
  )

  const [listing, setListing] = useState(() => roleApi.peekList(query) ?? null)
  const [loading, setLoading] = useState(() => !roleApi.peekList(query))
  const [loadError, setLoadError] = useState('')
  const [apiError, setApiError] = useState(null)
  const [searchText, setSearchText] = useState(search)
  const [formOpen, setFormOpen] = useState(false)
  const [editingRole, setEditingRole] = useState(null)
  const [deletingRole, setDeletingRole] = useState(null)
  const [bulkAccess, setBulkAccess] = useState(null)
  const [operationsKey, setOperationsKey] = useState(0)

  useDebounceSearchSync(searchText, patchUrl)

  // Only the newest request may paint: a slow answer to an earlier keystroke
  // must not overwrite the result for the current one.
  const requestRef = useRef(0)

  const fetchRoles = useCallback(async () => {
    const requestId = ++requestRef.current
    const cached = roleApi.peekList(query)
    if (cached) setListing(cached)
    else setLoading(true)

    try {
      const data = await roleApi.list(query)
      if (requestId !== requestRef.current) return
      setListing(data)
      setLoadError('')
      // The server clamps a page past the end (the last row of the last page
      // was just deleted); follow it so the URL and the table agree.
      if (data?.page && data.page !== query.page) patchUrl({ page: String(data.page) })
    } catch (err) {
      if (requestId !== requestRef.current) return
      if (err.status === 500) setApiError(err)
      else setLoadError(err.message || 'Failed to load roles.')
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }, [query, patchUrl])

  useEffect(() => {
    fetchRoles()
  }, [fetchRoles])

  const roles = useMemo(() => listing?.results ?? [], [listing])
  const totalRoles = listing?.count ?? 0
  const summary = listing?.summary

  const recordActions = useRecordActions({
    modelName: 'Role',
    basePath: '/permissions/role-management',
    historyApiFn: (id) => roleApi.getHistory(id),
    modelHistoryApiFn: () => roleApi.getHistory(null),
    recordLabel: (record) => record?.name,
  })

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
    onHistory: recordActions.recordHistoryModal.show,
    onMembers: goToMembers,
    can,
  })

  const setFilters = useCallback(
    (filters) => patchUrl({ ...filters, page: '1' }),
    [patchUrl],
  )

  const clearFilters = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['search', 'status', 'type', 'page'])
  }, [patchUrl])

  const hasFilters = Boolean(search || statusFilter || typeFilter)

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

  const pagination = useMemo(() => {
    const totalPage = listing?.total_pages ?? 1
    const currentPage = listing?.page ?? page
    return {
      currentPage,
      totalPage,
      totalRecords: totalRoles,
      previousPage: currentPage > 1 ? currentPage - 1 : null,
      nextPage: currentPage < totalPage ? currentPage + 1 : null,
    }
  }, [listing, page, totalRoles])

  const afterBulkChange = () => {
    selection.clear()
    setOperationsKey((key) => key + 1)
    fetchRoles()
  }

  // A new role grants nothing, so the next thing anyone does is open it and
  // tick permissions. Go straight there instead of leaving them to find the
  // new row in the list. An edit stays on the list.
  const afterSave = (saved, { created } = {}) => {
    if (created && saved?.id) {
      router.push(`/permissions/role-management/${saved.id}?tab=permissions`)
      return
    }
    fetchRoles()
  }

  const afterDelete = () => {
    selection.clear()
    fetchRoles()
  }

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading}
        subName="Access Control"
        title="Role Management">
        <PageTitle
          title="Role Management"
          subtitle="A role bundles permissions. Give it to people instead of granting access one by one."
          actions={
            <>
              <ModelHistoryButton
                show={Boolean(can?.auditViewModel)}
                onClick={recordActions.modelHistoryModal.show}
              />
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
              {can?.create && (
                <AppButton variant="primary" icon="solar:add-circle-broken" onClick={openCreate}>
                  Create Role
                </AppButton>
              )}
            </>
          }
        />

        <Row>
          <Col xl={12}>
            <AccessStatTiles stats={stats} />

            {loadError && (
              <InfoAlert variant="danger" icon="solar:danger-triangle-broken">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                  <span>
                    {loadError}
                    {roles.length > 0 && ' Showing the last roles that loaded.'}
                  </span>
                  <AppButton variant="soft-danger" size="sm" icon="solar:refresh-broken" onClick={fetchRoles}>
                    Try again
                  </AppButton>
                </div>
              </InfoAlert>
            )}

            <SmartTableSection
              title="Roles"
              titleIcon="solar:users-group-rounded-broken"
              data={roles}
              columns={tableColumns}
              actions={actions}
              can={can}
              company="all"
              tableLoading={loading}
              recordCount={totalRoles}
              pagination={pagination}
              pageSize={pageSize}
              searchText={searchText}
              onSearchChange={setSearchText}
              searchPlaceholder="Search by name or description…"
              onRowClick={goToDetail}
              titleBadge={
                hasFilters ? (
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    pill
                    icon="solar:close-circle-broken"
                    className="py-0 px-2 fs-11"
                    onClick={clearFilters}>
                    Clear filters
                  </AppButton>
                ) : null
              }
              searchActions={
                <div className="d-flex gap-2">
                  <UniversalSearchableDropdown
                    size="sm"
                    name="role-status"
                    placeholder="Any status"
                    options={STATUS_OPTIONS}
                    value={statusFilter || null}
                    onChange={(e) => setFilters({ status: e?.target?.value || '' })}
                    searchable={false}
                    style={{ minWidth: 130, flex: '1 1 130px' }}
                  />
                  <UniversalSearchableDropdown
                    size="sm"
                    name="role-type"
                    placeholder="Any type"
                    options={TYPE_OPTIONS}
                    value={typeFilter || null}
                    onChange={(e) => setFilters({ type: e?.target?.value || '' })}
                    searchable={false}
                    style={{ minWidth: 120, flex: '1 1 120px' }}
                  />
                </div>
              }
              emptyText={
                hasFilters
                  ? 'No roles match this search or filter.'
                  : 'No roles yet. Create one to start granting access.'
              }
              emptyAction={
                hasFilters
                  ? { label: 'Clear filters', variant: 'soft-secondary', icon: 'solar:close-circle-broken', onClick: clearFilters }
                  : can?.create
                    ? { label: 'Create Role', icon: 'solar:add-circle-broken', onClick: openCreate }
                    : null
              }
              bulkActionsSection={
                canBulkAccess && selection.validIds.length > 0 ? (
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <Badge bg="primary" className="bg-opacity-10 text-primary fs-12">
                      {selection.validIds.length} selected
                    </Badge>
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
                ) : null
              }
            />

            {canBulkAccess && (
              <BulkOperationsLog
                targetType="ROLE"
                title="Role bulk access operations"
                refreshKey={operationsKey}
                canUndo
                onUndone={fetchRoles}
              />
            )}

            {can?.auditViewModel && <AccessAuditFeed />}
          </Col>
        </Row>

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

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default RoleManagementPage
