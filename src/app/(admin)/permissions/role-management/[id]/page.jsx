'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Badge, Col, Row } from 'react-bootstrap'

import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import BackButton from '@/components/ui/BackButton'
import CardTabs from '@/components/ui/CardTabs'
import ClampedText from '@/components/ui/ClampedText'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { ModuleStateGuard } from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useActiveTab from '@/hooks/useActiveTab'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import { roleApi } from '../../utils/permissionApi'
import AccessStatTiles from '../../components/AccessStatTiles'
import PermissionMatrix from '../../components/PermissionMatrix'
import RoleAccessSummary from '../../components/RoleAccessSummary'
import RecordHistoryPanel from '../../components/RecordHistoryPanel'
import RoleMembersTab from '../components/RoleMembersTab'
import RoleScopeTab from '../components/RoleScopeTab'
import BulkAccessModal from '../../components/BulkAccessModal'
import usePermissionMatrix from '../../hooks/usePermissionMatrix'

const FEATURE_NAME = 'role-permissions'
// An inactive role is still a record someone needs to open — to switch it back on.
const ROLE_LOOKUP = { include_inactive: true }

/**
 * Role detail. The old flow spread this across two separate pages
 * (`role-permissions` for the grid, `role-management` for the record); it is
 * one record with tabs now.
 */
const RoleDetailPage = () => {
  const params = useParams()
  const router = useRouter()
  const roleId = params?.id

  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'location-permission',
    'audit-view',
  ])

  const { can: bulkCan } = useModulePermissions(FEATURE_NAME, ['grant-all', 'revoke-all'])

  const [role, setRole] = useState(
    () => (roleApi.peekAll(ROLE_LOOKUP) ?? []).find((r) => String(r.id) === String(roleId)) ?? null,
  )
  const [loading, setLoading] = useState(() => !roleApi.peekAll(ROLE_LOOKUP))
  const [apiError, setApiError] = useState(null)
  const [search, setSearch] = useState('')
  const [bulkMode, setBulkMode] = useState(null)
  const [summaryKey, setSummaryKey] = useState(0)

  // useActiveTab returns a tuple and takes (paramName, defaultTab).
  const [activeTab, setActiveTab] = useActiveTab('tab', 'summary')

  const matrixController = usePermissionMatrix('role', roleId, {
    search,
    enabled: activeTab === 'permissions',
  })

  const fetchRole = useCallback(async () => {
    if (!roleId) return
    try {
      const roles = await roleApi.getAll(ROLE_LOOKUP)
      const list = Array.isArray(roles) ? roles : (roles?.results ?? [])
      const found = list.find((r) => String(r.id) === String(roleId))
      if (!found) {
        setApiError({ status: 404 })
        return
      }
      setRole(found)
    } catch (err) {
      showToast(err.message || 'Failed to load role.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [roleId])

  useEffect(() => {
    fetchRole()
  }, [fetchRole])

  const tabs = useMemo(
    () => [
      { eventKey: 'summary', label: 'Summary', icon: 'solar:clipboard-list-broken' },
      {
        eventKey: 'permissions',
        label: 'Permissions',
        icon: 'solar:shield-check-broken',
        // The grid only loads once its tab is opened; until then the role's
        // own count keeps the badge from being blank.
        badge: matrixController.matrix?.totals?.granted ?? role?.permissions_count,
      },
      { eventKey: 'members', label: 'Members', icon: 'solar:users-group-rounded-broken', badge: role?.users_count },
      { eventKey: 'scope', label: 'Data Scope', icon: 'solar:map-point-broken' },
      { eventKey: 'history', label: 'History', icon: 'solar:history-broken', visible: Boolean(can?.auditView) },
    ],
    [matrixController.matrix, role, can],
  )

  const historyFetcher = useCallback(() => roleApi.getHistory(roleId), [roleId])

  const stats = useMemo(
    () => [
      {
        label: 'Permissions',
        value: matrixController.matrix?.totals?.granted ?? role?.permissions_count,
        icon: 'solar:shield-check-broken',
        variant: 'primary',
        hint: 'Open the permission grid',
        active: activeTab === 'permissions',
        onClick: () => setActiveTab('permissions'),
      },
      {
        label: 'Members',
        value: role?.users_count,
        icon: 'solar:users-group-rounded-broken',
        variant: 'info',
        hint: 'See who holds this role',
        active: activeTab === 'members',
        onClick: () => setActiveTab('members'),
      },
      {
        label: 'Type',
        value: role?.is_system_role ? 'System' : 'Custom',
        icon: role?.is_system_role ? 'solar:lock-keyhole-broken' : 'solar:shield-user-broken',
        variant: role?.is_system_role ? 'warning' : 'secondary',
      },
      {
        label: 'Last updated',
        value: formatDate(role?.updated_at, '—'),
        icon: 'solar:calendar-broken',
        variant: 'secondary',
      },
    ],
    [matrixController.matrix, role, activeTab, setActiveTab],
  )

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || (loading && !role)}
        subName="Access Control"
        title="Role Detail">
        <PageTitle
          title={role?.name || 'Role'}
          leading={<BackButton onClick={() => router.push('/permissions/role-management')} />}
          titleExtra={
            role && (
              <>
                {role.is_system_role && (
                  <Badge bg="warning" className="bg-opacity-10 text-warning fs-11 fw-normal">
                    System role
                  </Badge>
                )}
                <Badge
                  bg={role.is_active ? 'success' : 'secondary'}
                  className={`bg-opacity-10 text-${role.is_active ? 'success' : 'secondary'} fs-11 fw-normal`}>
                  {role.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </>
            )
          }
          subtitle={
            role?.description ? (
              <ClampedText key={role.id} text={role.description} lines={2} maxWidth={720} expandable />
            ) : (
              'Role'
            )
          }
          actions={
            <>
              {bulkCan?.grantAll && (
                <AppButton
                  variant="soft-success"
                  icon="solar:shield-check-broken"
                  onClick={() => setBulkMode('grant')}>
                  Grant all
                </AppButton>
              )}
              {bulkCan?.revokeAll && (
                <AppButton
                  variant="soft-danger"
                  icon="solar:shield-cross-broken"
                  onClick={() => setBulkMode('revoke')}>
                  Revoke all
                </AppButton>
              )}
              <AppButton
                variant="soft-secondary"
                icon="solar:refresh-broken"
                onClick={() => {
                  fetchRole()
                  matrixController.reload()
                  setSummaryKey((key) => key + 1)
                }}>
                Refresh
              </AppButton>
            </>
          }
        />

        <AccessStatTiles stats={stats} />

        <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />

        <Row className="mt-3">
          <Col xl={12}>
            {activeTab === 'summary' && (
              <RoleAccessSummary
                roleId={roleId}
                refreshKey={summaryKey}
                onEdit={can?.update || can?.create ? () => setActiveTab('permissions') : undefined}
              />
            )}

            {activeTab === 'permissions' && (
              <>
                {role?.is_system_role && (
                  <div className="alert alert-warning fs-13 d-flex align-items-center gap-2 py-2">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18" />
                    This is a system role. Changing its permissions affects built-in behaviour.
                  </div>
                )}
                <PermissionMatrix
                  scope="role"
                  controller={matrixController}
                  search={search}
                  onSearchChange={setSearch}
                  canEdit={Boolean(can?.update || can?.create)}
                  emptyText="No features match this search."
                />
              </>
            )}

            {activeTab === 'members' && (
              <RoleMembersTab roleId={roleId} roleName={role?.name} onChanged={fetchRole} />
            )}

            {activeTab === 'scope' && <RoleScopeTab roleId={roleId} can={can} />}

            {activeTab === 'history' && (
              <RecordHistoryPanel
                fetchData={historyFetcher}
                emptyText="No permission changes recorded for this role yet."
              />
            )}
          </Col>
        </Row>

        <BulkAccessModal
          show={Boolean(bulkMode)}
          onHide={() => setBulkMode(null)}
          targetType="role"
          initialMode={bulkMode ?? 'grant'}
          selectedIds={roleId ? [roleId] : []}
          selectedNames={role?.name ? [role.name] : []}
          allowAll={false}
          canGrant={Boolean(bulkCan?.grantAll)}
          canRevoke={Boolean(bulkCan?.revokeAll)}
          onDone={() => {
            fetchRole()
            matrixController.reload()
            setSummaryKey((key) => key + 1)
          }}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default RoleDetailPage
