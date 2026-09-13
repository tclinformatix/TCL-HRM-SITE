'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardBody, Col, Placeholder, Row } from 'react-bootstrap'

import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import BackButton from '@/components/ui/BackButton'
import CardTabs from '@/components/ui/CardTabs'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { ModuleStateGuard } from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useActiveTab from '@/hooks/useActiveTab'
import { showToast } from '@/utils/toast'

import { directoryApi, userPermissionApi } from '../../utils/permissionApi'
import PermissionMatrix from '../../components/PermissionMatrix'
import EffectiveAccessPanel from '../../components/EffectiveAccessPanel'
import RecordHistoryPanel from '../../components/RecordHistoryPanel'
import ScopeEditor from '../../components/ScopeEditor'
import BulkAccessModal from '../../components/BulkAccessModal'
import UserRolesTab from '../components/UserRolesTab'
import usePermissionMatrix from '../../hooks/usePermissionMatrix'

const FEATURE_NAME = 'employee-permissions'

/**
 * One person's access, in one place.
 *
 * Effective Access is the default tab because it answers the question an
 * administrator actually arrives with; the editing surfaces sit behind it.
 *
 * The header reads a single directory entry. It used to download every
 * employee (~450KB, ~6s) to find this one, and held the whole page on a
 * spinner until it arrived.
 */
const EmployeeAccessDetailPage = () => {
  const params = useParams()
  const router = useRouter()
  const userId = params?.id

  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'location-permission',
    'audit-view',
    'grant-all',
    'revoke-all',
  ])

  const [employee, setEmployee] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [search, setSearch] = useState('')
  const [bulkMode, setBulkMode] = useState(null)
  const [accessKey, setAccessKey] = useState(0)

  // useActiveTab returns a tuple and takes (paramName, defaultTab) — destructuring
  // it as an object left activeTab undefined, so no tab body rendered at all.
  const [activeTab, setActiveTab] = useActiveTab('tab', 'effective')

  const matrixController = usePermissionMatrix('user', userId, {
    search,
    enabled: activeTab === 'overrides',
  })

  const loadEmployee = useCallback(async () => {
    if (!userId) return
    try {
      const data = await directoryApi.getPermissionDirectoryEntry(userId)
      setEmployee(data?.employee ?? null)
    } catch (err) {
      if (err.status === 404) setApiError({ status: 404 })
      else showToast(err.message || 'Failed to load employee.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadEmployee()
  }, [loadEmployee])

  const displayName = employee?.name || String(userId ?? 'Employee')

  const workingCompanyId = employee?.company_id
  const workingLocationId = employee?.location_id

  const tabs = useMemo(
    () => [
      { eventKey: 'effective', label: 'Effective Access', icon: 'solar:shield-user-broken' },
      { eventKey: 'roles', label: 'Roles', icon: 'solar:users-group-rounded-broken' },
      { eventKey: 'overrides', label: 'Direct Overrides', icon: 'solar:shield-plus-broken' },
      { eventKey: 'scope', label: 'Data Scope', icon: 'solar:map-point-broken' },
      { eventKey: 'history', label: 'History', icon: 'solar:history-broken', visible: Boolean(can?.auditView) },
    ],
    [can],
  )

  const historyFetcher = useCallback(() => userPermissionApi.getHistory(userId), [userId])
  const loadScope = useCallback(() => userPermissionApi.getScope(userId), [userId])
  const assignScope = useCallback((payload) => userPermissionApi.assignScope(payload), [])
  const removeScope = useCallback((payload) => userPermissionApi.removeScope(payload), [])

  const refreshAccess = () => {
    loadEmployee()
    matrixController.reload()
    setAccessKey((key) => key + 1)
  }

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading}
        subName="Access Control"
        title="Employee Access">
        <PageTitle title={displayName} subName="Access Control" />

        <Card className="mb-3 border-0 shadow-sm">
          <CardBody className="py-3">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div className="d-flex align-items-center gap-3">
                <BackButton onClick={() => router.push('/permissions/employee-permissions')} />
                <div>
                  <div className="fw-semibold fs-16 text-dark">{displayName}</div>
                  {loading && !employee ? (
                    <Placeholder as="div" animation="glow" className="fs-12">
                      <Placeholder xs={12} style={{ width: 220 }} />
                    </Placeholder>
                  ) : (
                    <div className="text-muted fs-12">
                      {employee?.employee_id ? `${employee.employee_id} · ` : ''}
                      {employee?.department || '—'}
                      {employee?.company ? ` · ${employee.company}` : ''}
                    </div>
                  )}
                </div>
              </div>

              <div className="d-flex align-items-center gap-2">
                {can?.grantAll && (
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:shield-check-broken"
                    onClick={() => setBulkMode('grant')}>
                    Grant all
                  </AppButton>
                )}
                {can?.revokeAll && (
                  <AppButton
                    variant="soft-danger"
                    size="sm"
                    icon="solar:shield-cross-broken"
                    onClick={() => setBulkMode('revoke')}>
                    Revoke all
                  </AppButton>
                )}
                <AppButton variant="soft-secondary" size="sm" icon="solar:refresh-broken" onClick={refreshAccess}>
                  Refresh
                </AppButton>
              </div>
            </div>
          </CardBody>
        </Card>

        <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />

        <Row className="mt-3">
          <Col xl={12}>
            {activeTab === 'effective' && (
              <EffectiveAccessPanel
                key={accessKey}
                userId={userId}
                onJumpToHistory={() => setActiveTab('history')}
              />
            )}

            {activeTab === 'roles' && (
              <UserRolesTab key={accessKey} userId={userId} userName={displayName} />
            )}

            {activeTab === 'overrides' && (
              <>
                <div className="alert alert-info fs-13 py-2">
                  Ticks shown in grey come from a role. Grant directly to add access on top, or use
                  the deny control on a cell to override a role grant.
                </div>
                <PermissionMatrix
                  scope="user"
                  controller={matrixController}
                  search={search}
                  onSearchChange={setSearch}
                  canEdit={Boolean(can?.update || can?.create)}
                  showDenyControls
                  emptyText="No features match this search."
                />
              </>
            )}

            {activeTab === 'scope' && (
              <ScopeEditor
                loadScope={loadScope}
                assignScope={assignScope}
                removeScope={removeScope}
                subjectKey={{ user_id: userId }}
                canEdit={Boolean(can?.locationPermission || can?.update)}
                protectedCompanyIds={workingCompanyId ? [workingCompanyId] : []}
                protectedLocationIds={workingLocationId ? [workingLocationId] : []}
              />
            )}

            {activeTab === 'history' && (
              <RecordHistoryPanel
                fetchData={historyFetcher}
                emptyText="No access changes recorded for this person yet."
              />
            )}
          </Col>
        </Row>

        <BulkAccessModal
          show={Boolean(bulkMode)}
          onHide={() => setBulkMode(null)}
          targetType="user"
          initialMode={bulkMode ?? 'grant'}
          selectedIds={userId ? [String(userId)] : []}
          selectedNames={[displayName]}
          allowAll={false}
          canGrant={Boolean(can?.grantAll)}
          canRevoke={Boolean(can?.revokeAll)}
          onDone={refreshAccess}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default EmployeeAccessDetailPage
