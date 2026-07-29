'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardBody, Col, Row } from 'react-bootstrap'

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
import UserRolesTab from '../components/UserRolesTab'
import usePermissionMatrix from '../../hooks/usePermissionMatrix'

const FEATURE_NAME = 'employee-permissions'

/**
 * One person's access, in one place.
 *
 * Effective Access is the default tab because it answers the question an
 * administrator actually arrives with; the editing surfaces sit behind it.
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
  ])

  const [employee, setEmployee] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [search, setSearch] = useState('')

  // useActiveTab returns a tuple and takes (paramName, defaultTab) — destructuring
  // it as an object left activeTab undefined, so no tab body rendered at all.
  const [activeTab, setActiveTab] = useActiveTab('tab', 'effective')

  const matrixController = usePermissionMatrix('user', userId, {
    search,
    enabled: activeTab === 'overrides',
  })

  const loadEmployee = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    try {
      const data = await directoryApi.getEmployees()
      const list = Array.isArray(data) ? data : (data?.results ?? data?.data ?? [])

      // The route param is the employee id (== HRM username), which is the one
      // key the employee directory and the permission tables share. Matched
      // permissively so a link built from any of the historical id fields still
      // resolves rather than 404-ing.
      const key = String(userId)
      const found = list.find((row) =>
        [row.employee_id, row.username, row.id, row.user_id, row.user]
          .some((candidate) => candidate != null && String(candidate) === key),
      )
      if (!found) {
        setApiError({ status: 404 })
        return
      }
      setEmployee(found)
    } catch (err) {
      showToast(err.message || 'Failed to load employee.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadEmployee()
  }, [loadEmployee])

  const displayName = useMemo(() => {
    if (!employee) return 'Employee'
    return (
      employee.employee_full_name ||
      `${employee.employee_first_name ?? ''} ${employee.employee_last_name ?? ''}`.trim() ||
      employee.employee_id ||
      String(userId)
    )
  }, [employee, userId])

  const workingCompanyId = employee?.employee_company ?? employee?.company
  const workingLocationId = employee?.employee_working_location ?? employee?.location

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

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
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
                  <div className="text-muted fs-12">
                    {employee?.employee_id ? `${employee.employee_id} · ` : ''}
                    {employee?.employee_department_name || employee?.department_name || '—'}
                    {employee?.employee_company_name ? ` · ${employee.employee_company_name}` : ''}
                  </div>
                </div>
              </div>

              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:refresh-broken"
                onClick={() => {
                  loadEmployee()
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
            {activeTab === 'effective' && (
              <EffectiveAccessPanel
                userId={userId}
                onJumpToHistory={() => setActiveTab('history')}
              />
            )}

            {activeTab === 'roles' && (
              <UserRolesTab userId={userId} userName={displayName} can={can} />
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
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default EmployeeAccessDetailPage
