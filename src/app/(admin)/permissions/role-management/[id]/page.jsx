'use client'

import { useCallback, useState } from 'react'
import { useParams } from 'next/navigation'
import { Col, Row } from 'react-bootstrap'

import {
  AppBadge,
  AppButton,
  CardTabs,
  CrudDetailsPage,
  IconifyIcon,
  formatDate,
} from '@/core'
import ClampedText from '@/components/ui/ClampedText'
import useActiveTab from '@/hooks/useActiveTab'

import { roleApi } from '../../utils/permissionApi'
import { ROLE_DETAIL_CONFIG, roleCrudApi } from '../config/module.config'
import AccessStatTiles from '../../components/AccessStatTiles'
import PermissionMatrix from '../../components/PermissionMatrix'
import RoleAccessSummary from '../../components/RoleAccessSummary'
import RecordHistoryPanel from '../../components/RecordHistoryPanel'
import RoleMembersTab from '../components/RoleMembersTab'
import RoleScopeTab from '../components/RoleScopeTab'
import BulkAccessModal from '../../components/BulkAccessModal'
import usePermissionMatrix from '../../hooks/usePermissionMatrix'

/**
 * Role detail (Arch A — CrudDetailsPage).
 *
 * Combines role summary, permission matrix, members, data scope, and history
 * under a single CrudDetailsPage shell.
 */
const RoleDetailPage = () => {
  const params = useParams()
  const roleId = params?.id

  const [search, setSearch] = useState('')
  const [bulkMode, setBulkMode] = useState(null)
  const [summaryKey, setSummaryKey] = useState(0)

  const [activeTab, setActiveTab] = useActiveTab('tab', 'summary')

  const matrixController = usePermissionMatrix('role', roleId, {
    search,
    enabled: activeTab === 'permissions',
  })

  const historyFetcher = useCallback(() => roleApi.getHistory(roleId), [roleId])

  return (
    <CrudDetailsPage
      config={ROLE_DETAIL_CONFIG}
      api={roleCrudApi}
      recordId={roleId}
      actions={[]}
      title={(role) => role?.name || 'Role'}
      subtitle={(role) =>
        role?.description ? (
          <ClampedText key={role.id} text={role.description} lines={2} maxWidth={720} expandable />
        ) : (
          'Role'
        )
      }
      status={(role) => (role ? (role.is_active ? 'active' : 'inactive') : undefined)}
      headerExtra={({ record: role, can, reload }) => (
        <div className="d-flex align-items-center gap-2 flex-wrap">
          {role?.is_system_role && (
            <AppBadge variant="warning" soft className="fs-11 fw-normal">
              System role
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
          <AppButton
            variant="soft-secondary"
            size="sm"
            icon="solar:refresh-broken"
            onClick={() => {
              reload()
              matrixController.reload()
              setSummaryKey((key) => key + 1)
            }}>
            Refresh
          </AppButton>
        </div>
      )}
      extraModals={({ record: role, can, reload }) => (
        <BulkAccessModal
          show={Boolean(bulkMode)}
          onHide={() => setBulkMode(null)}
          targetType="role"
          initialMode={bulkMode ?? 'grant'}
          selectedIds={roleId ? [roleId] : []}
          selectedNames={role?.name ? [role.name] : []}
          allowAll={false}
          canGrant={Boolean(can?.grantAll)}
          canRevoke={Boolean(can?.revokeAll)}
          onDone={() => {
            reload()
            matrixController.reload()
            setSummaryKey((key) => key + 1)
          }}
        />
      )}>
      {({ record: role, can, reload }) => {
        if (!role) return null

        const stats = [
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
        ]

        const tabs = [
          { eventKey: 'summary', label: 'Summary', icon: 'solar:clipboard-list-broken' },
          {
            eventKey: 'permissions',
            label: 'Permissions',
            icon: 'solar:shield-check-broken',
            badge: matrixController.matrix?.totals?.granted ?? role?.permissions_count,
          },
          { eventKey: 'members', label: 'Members', icon: 'solar:users-group-rounded-broken', badge: role?.users_count },
          { eventKey: 'scope', label: 'Data Scope', icon: 'solar:map-point-broken' },
          { eventKey: 'history', label: 'History', icon: 'solar:history-broken', visible: Boolean(can?.auditView) },
        ]

        return (
          <>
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
                  <RoleMembersTab roleId={roleId} roleName={role?.name} onChanged={reload} />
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
          </>
        )
      }}
    </CrudDetailsPage>
  )
}

export default RoleDetailPage
