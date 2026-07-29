'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Col, Row } from 'react-bootstrap'

import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { ModuleStateGuard } from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import { showToast } from '@/utils/toast'

import { roleApi } from '../utils/permissionApi'
import AccessStatTiles from '../components/AccessStatTiles'
import AccessAuditFeed from '../components/AccessAuditFeed'
import useRoleTableConfig from './hooks/useRoleTableConfig'
import RoleFormModal from './modals/RoleFormModal'

const FEATURE_NAME = 'role-management'

/**
 * Role list.
 *
 * Replaces an 828-line single-file page that hand-rolled its own table, four
 * modals, alert banners and client-side search, using the shared house
 * components instead.
 */
const RoleManagementPage = () => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingRole, setEditingRole] = useState(null)

  const fetchRoles = useCallback(async () => {
    setLoading(true)
    try {
      const data = await roleApi.getAll()
      setRoles(Array.isArray(data) ? data : (data?.results ?? []))
    } catch (err) {
      showToast(err.message || 'Failed to load roles.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRoles()
  }, [fetchRoles])

  const recordActions = useRecordActions({
    modelName: 'Role',
    basePath: '/permissions/role-management',
    deleteApiFn: (id) => roleApi.delete(id),
    historyApiFn: (id) => roleApi.getHistory(id),
    modelHistoryApiFn: () => roleApi.getHistory(null),
    onDeleteSuccess: fetchRoles,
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

  const { columns, actions } = useRoleTableConfig({
    onView: goToDetail,
    onEdit: openEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    can,
  })

  // Client-side filtering is fine here: roles are a small, bounded set (tens,
  // not thousands), unlike the employee list which is server-paged.
  const filteredRoles = useMemo(() => {
    const term = searchText.trim().toLowerCase()
    if (!term) return roles
    return roles.filter(
      (role) =>
        role.name?.toLowerCase().includes(term) ||
        role.description?.toLowerCase().includes(term),
    )
  }, [roles, searchText])

  const stats = useMemo(() => {
    const active = roles.filter((r) => r.is_active)
    return [
      { label: 'Roles', value: roles.length, icon: 'solar:users-group-rounded-broken', variant: 'primary' },
      { label: 'Active', value: active.length, icon: 'solar:check-circle-broken', variant: 'success' },
      {
        label: 'System roles',
        value: roles.filter((r) => r.is_system_role).length,
        icon: 'solar:lock-keyhole-broken',
        variant: 'warning',
      },
      {
        label: 'Members assigned',
        value: roles.reduce((sum, r) => sum + (r.users_count ?? 0), 0),
        icon: 'solar:user-check-broken',
        variant: 'info',
      },
    ]
  }, [roles])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading}
        subName="Access Control"
        title="Role Management">
        <PageTitle title="Role Management" subName="Access Control" />

        <Row>
          <Col xl={12}>
            <AccessStatTiles stats={stats} />

            <SmartTableSection
              title="Roles"
              titleIcon="solar:users-group-rounded-broken"
              data={filteredRoles}
              columns={columns}
              actions={actions}
              can={can}
              company="all"
              tableLoading={loading}
              searchText={searchText}
              onSearchChange={setSearchText}
              searchPlaceholder="Search roles…"
              onRowClick={goToDetail}
              emptyText="No roles yet. Create one to start granting access."
              headerActions={
                <>
                  <ModelHistoryButton
                    show={Boolean(can?.auditViewModel)}
                    onClick={recordActions.modelHistoryModal.show}
                  />
                  {can?.create && (
                    <AppButton variant="primary" icon="solar:add-circle-broken" onClick={openCreate}>
                      Create Role
                    </AppButton>
                  )}
                </>
              }
            />

            {can?.auditViewModel && <AccessAuditFeed />}
          </Col>
        </Row>

        <RoleFormModal
          show={formOpen}
          onHide={() => setFormOpen(false)}
          role={editingRole}
          onSaved={fetchRoles}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default RoleManagementPage
