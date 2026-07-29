'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'

import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import BackButton from '@/components/ui/BackButton'
import CardTabs from '@/components/ui/CardTabs'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { ModuleStateGuard } from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useActiveTab from '@/hooks/useActiveTab'
import { showToast } from '@/utils/toast'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import { roleApi } from '../../utils/permissionApi'
import PermissionMatrix from '../../components/PermissionMatrix'
import RecordHistoryPanel from '../../components/RecordHistoryPanel'
import RoleMembersTab from '../components/RoleMembersTab'
import RoleScopeTab from '../components/RoleScopeTab'
import usePermissionMatrix from '../../hooks/usePermissionMatrix'

const FEATURE_NAME = 'role-permissions'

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

  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [search, setSearch] = useState('')

  // useActiveTab returns a tuple and takes (paramName, defaultTab).
  const [activeTab, setActiveTab] = useActiveTab('tab', 'permissions')

  const matrixController = usePermissionMatrix('role', roleId, {
    search,
    enabled: activeTab === 'permissions',
  })

  const fetchRole = useCallback(async () => {
    if (!roleId) return
    setLoading(true)
    try {
      const roles = await roleApi.getAll()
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
      {
        eventKey: 'permissions',
        label: 'Permissions',
        icon: 'solar:shield-check-broken',
        badge: matrixController.matrix?.totals?.granted,
      },
      { eventKey: 'members', label: 'Members', icon: 'solar:users-group-rounded-broken', badge: role?.users_count },
      { eventKey: 'scope', label: 'Data Scope', icon: 'solar:map-point-broken' },
      { eventKey: 'history', label: 'History', icon: 'solar:history-broken', visible: Boolean(can?.auditView) },
    ],
    [matrixController.matrix, role, can],
  )

  const historyFetcher = useCallback(() => roleApi.getHistory(roleId), [roleId])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Access Control"
        title="Role Detail">
        <PageTitle title={role?.name || 'Role'} subName="Access Control" />

        <Card className="mb-3 border-0 shadow-sm">
          <CardBody className="py-3">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div className="d-flex align-items-center gap-3">
                <BackButton onClick={() => router.push('/permissions/role-management')} />
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="fw-semibold fs-16 text-dark">{role?.name}</span>
                    {role?.is_system_role && (
                      <Badge bg="warning" className="bg-opacity-10 text-warning fs-11 fw-normal">
                        System role
                      </Badge>
                    )}
                    <Badge
                      bg={role?.is_active ? 'success' : 'secondary'}
                      className={`bg-opacity-10 text-${role?.is_active ? 'success' : 'secondary'} fs-11 fw-normal`}>
                      {role?.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  {role?.description && (
                    <div className="text-muted fs-12 mt-1">{role.description}</div>
                  )}
                </div>
              </div>

              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:refresh-broken"
                onClick={() => {
                  fetchRole()
                  matrixController.reload()
                }}>
                Refresh
              </AppButton>
            </div>
          </CardBody>
        </Card>

        <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />

        <Row className="mt-3">
          <Col xl={12}>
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
              <RoleMembersTab roleId={roleId} roleName={role?.name} can={can} onChanged={fetchRole} />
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
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default RoleDetailPage
