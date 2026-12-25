'use client'

import { useCallback, useState } from 'react'
import { useParams } from 'next/navigation'
import { Col, Row } from 'react-bootstrap'

import {
  AppBadge,
  AppButton,
  CardTabs,
  CrudDetailsPage,
} from '@/core'
import useActiveTab from '@/hooks/useActiveTab'

import { userPermissionApi } from '../../utils/permissionApi'
import {
  EMPLOYEE_PERMISSIONS_CONFIG,
  employeePermissionsCrudApi,
} from '../config/module.config'
import PermissionMatrix from '../../components/PermissionMatrix'
import EffectiveAccessPanel from '../../components/EffectiveAccessPanel'
import RecordHistoryPanel from '../../components/RecordHistoryPanel'
import ScopeEditor from '../../components/ScopeEditor'
import BulkAccessModal from '../../components/BulkAccessModal'
import UserRolesTab from '../components/UserRolesTab'
import usePermissionMatrix from '../../hooks/usePermissionMatrix'

/**
 * One person's access, in one place (Arch A — CrudDetailsPage).
 */
const EmployeeAccessDetailPage = () => {
  const params = useParams()
  const userId = params?.id

  const [search, setSearch] = useState('')
  const [bulkMode, setBulkMode] = useState(null)
  const [accessKey, setAccessKey] = useState(0)

  const [activeTab, setActiveTab] = useActiveTab('tab', 'effective')

  const matrixController = usePermissionMatrix('user', userId, {
    search,
    enabled: activeTab === 'overrides',
  })

  const historyFetcher = useCallback(() => userPermissionApi.getHistory(userId), [userId])
  const loadScope = useCallback(() => userPermissionApi.getScope(userId), [userId])
  const assignScope = useCallback((payload) => userPermissionApi.assignScope(payload), [])
  const removeScope = useCallback((payload) => userPermissionApi.removeScope(payload), [])

  return (
    <CrudDetailsPage
      config={EMPLOYEE_PERMISSIONS_CONFIG}
      api={employeePermissionsCrudApi}
      recordId={userId}
      actions={[]}
      title={(employee) => employee?.name || String(userId ?? 'Employee')}
      subtitle={(employee) =>
        [employee?.employee_id, employee?.designation, employee?.department, employee?.company]
          .filter(Boolean)
          .join(' · ') || 'Employee'
      }
      headerExtra={({ record: employee, can, reload }) => {
        const refreshAccess = () => {
          reload()
          matrixController.reload()
          setAccessKey((key) => key + 1)
        }
        return (
          <div className="d-flex align-items-center gap-2 flex-wrap">
            {employee?.is_superuser && (
              <AppBadge variant="warning" soft className="fs-11 fw-normal">
                Superuser
              </AppBadge>
            )}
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
        )
      }}
      extraModals={({ record: employee, can, reload }) => {
        const displayName = employee?.name || String(userId ?? 'Employee')
        return (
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
            onDone={() => {
              reload()
              matrixController.reload()
              setAccessKey((key) => key + 1)
            }}
          />
        )
      }}>
      {({ record: employee, can }) => {
        if (!employee) return null

        const displayName = employee?.name || String(userId ?? 'Employee')
        const workingCompanyId = employee?.company_id
        const workingLocationId = employee?.location_id

        const tabs = [
          { eventKey: 'effective', label: 'Summary', icon: 'solar:clipboard-list-broken' },
          { eventKey: 'roles', label: 'Roles', icon: 'solar:users-group-rounded-broken' },
          { eventKey: 'overrides', label: 'Direct Overrides', icon: 'solar:shield-plus-broken' },
          { eventKey: 'scope', label: 'Data Scope', icon: 'solar:map-point-broken' },
          { eventKey: 'history', label: 'History', icon: 'solar:history-broken', visible: Boolean(can?.auditView) },
        ]

        return (
          <>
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
          </>
        )
      }}
    </CrudDetailsPage>
  )
}

export default EmployeeAccessDetailPage
