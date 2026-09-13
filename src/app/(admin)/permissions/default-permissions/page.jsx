'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Row } from 'react-bootstrap'

import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import CardTabs from '@/components/ui/CardTabs'
import SmartTableSection from '@/components/table/SmartTableSection'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { ModuleStateGuard } from '@/components/guards/ModuleStateGuard'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import useActiveTab from '@/hooks/useActiveTab'
import { showToast } from '@/utils/toast'

import { defaultPermissionApi } from '../utils/permissionApi'
import AccessStatTiles from '../components/AccessStatTiles'
import BulkOperationsLog from '../components/BulkOperationsLog'
import PermissionMatrix from '../components/PermissionMatrix'
import usePermissionMatrix from '../hooks/usePermissionMatrix'

const FEATURE_NAME = 'default-permissions'
const PAGE_SIZE = 25

// The server pins this grid to the default employee role, so the id the hook
// passes along only keys its state.
const DEFAULT_MATRIX_API = {
  get: (_scope, _id, params) => defaultPermissionApi.getMatrix(params),
  set: (payload) => defaultPermissionApi.setMatrix(payload),
}

/**
 * What every employee can do from their first day.
 *
 * Defaults are one protected system role: new employees receive it when they
 * are created, revoke-all keeps it unless told otherwise, and this page edits
 * its permissions and closes any gap in who holds it.
 */
const DefaultPermissionsPage = () => {
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, ['view', 'update'])

  const [summary, setSummary] = useState(() => defaultPermissionApi.peekSummary() ?? null)
  const [loading, setLoading] = useState(() => !defaultPermissionApi.peekSummary())
  const [apiError, setApiError] = useState(null)
  const [search, setSearch] = useState('')
  const [missingSearch, setMissingSearch] = useState('')
  const [missingPage, setMissingPage] = useState(1)
  const [applyOpen, setApplyOpen] = useState(false)
  const [applyReason, setApplyReason] = useState('')
  const [applying, setApplying] = useState(false)
  const [operationsKey, setOperationsKey] = useState(0)

  const [activeTab, setActiveTab] = useActiveTab('tab', 'permissions')

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await defaultPermissionApi.getSummary())
    } catch (err) {
      if (err.status === 403) setApiError({ status: 403 })
      else showToast(err.message || 'Failed to load default permissions.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSummary()
  }, [loadSummary])

  const role = summary?.role
  const matrixController = usePermissionMatrix('role', role?.id, {
    search,
    api: DEFAULT_MATRIX_API,
    enabled: activeTab === 'permissions' && Boolean(role),
  })

  // Saving the grid changes the permission count shown in the tiles.
  const controller = {
    ...matrixController,
    apply: async (extra) => {
      const ok = await matrixController.apply(extra)
      if (ok) loadSummary()
      return ok
    },
  }

  const missingEmployees = summary?.missing_employees ?? []
  const filteredMissing = useMemo(() => {
    const term = missingSearch.trim().toLowerCase()
    if (!term) return missingEmployees
    return missingEmployees.filter(
      (row) =>
        row.name.toLowerCase().includes(term) ||
        row.employee_id.toLowerCase().includes(term) ||
        row.department.toLowerCase().includes(term),
    )
  }, [missingEmployees, missingSearch])

  const pagedMissing = useMemo(
    () => filteredMissing.slice((missingPage - 1) * PAGE_SIZE, missingPage * PAGE_SIZE),
    [filteredMissing, missingPage],
  )

  const missingPagination = useMemo(
    () => ({
      currentPage: missingPage,
      totalPage: Math.max(1, Math.ceil(filteredMissing.length / PAGE_SIZE)),
      totalRecords: filteredMissing.length,
      previousPage: missingPage > 1 ? missingPage - 1 : null,
      nextPage: missingPage * PAGE_SIZE < filteredMissing.length ? missingPage + 1 : null,
    }),
    [missingPage, filteredMissing.length],
  )

  const missingColumns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Employee',
        width: '40%',
        render: (value, record) => (
          <div className="overflow-hidden">
            <div className="fw-semibold text-dark fs-13 text-truncate">{value}</div>
            <div className="text-muted fs-11">{record.employee_id}</div>
          </div>
        ),
      },
      { key: 'department', label: 'Department', width: '30%' },
      { key: 'company', label: 'Company', width: '30%' },
    ],
    [],
  )

  const stats = useMemo(
    () => [
      {
        label: 'Default permissions',
        value: summary?.permissions_count ?? 0,
        icon: 'solar:shield-check-broken',
        variant: 'primary',
      },
      {
        label: 'Active employees',
        value: summary?.employees ?? 0,
        icon: 'solar:users-group-rounded-broken',
        variant: 'info',
      },
      {
        label: 'Covered',
        value: summary?.covered ?? 0,
        icon: 'solar:user-check-broken',
        variant: 'success',
      },
      {
        label: 'Missing defaults',
        value: summary?.missing ?? 0,
        icon: 'solar:user-cross-broken',
        variant: summary?.missing ? 'warning' : 'success',
        hint: 'Active employees who do not hold the default role',
        onClick: () => setActiveTab('coverage'),
      },
    ],
    [summary, setActiveTab],
  )

  const tabs = useMemo(
    () => [
      { eventKey: 'permissions', label: 'Permissions', icon: 'solar:shield-check-broken', badge: summary?.permissions_count },
      { eventKey: 'coverage', label: 'Coverage', icon: 'solar:users-group-rounded-broken', badge: summary?.missing || undefined },
      { eventKey: 'history', label: 'History', icon: 'solar:history-broken' },
    ],
    [summary],
  )

  const applyToMissing = async () => {
    setApplying(true)
    try {
      const result = await defaultPermissionApi.apply({ missing_only: true, reason: applyReason.trim() })
      showToast(
        `Default permissions given to ${result?.data?.summary?.subjects ?? 0} employee(s). Restore point #${result?.data?.id} saved.`,
        'success',
      )
      setApplyOpen(false)
      setApplyReason('')
      setOperationsKey((key) => key + 1)
      loadSummary()
    } catch (err) {
      showToast(err.message || 'Failed to apply default permissions.', 'danger')
    } finally {
      setApplying(false)
    }
  }

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading}
        subName="Access Control"
        title="Default Permissions">
        <PageTitle title="Default Permissions" subName="Access Control" />

        <AccessStatTiles stats={stats} />

        <Card className="mb-3 border-0 shadow-sm">
          <CardBody className="py-3">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
              <div className="d-flex align-items-start gap-3">
                <div
                  className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                  style={{ width: 40, height: 40, backgroundColor: 'rgba(var(--bs-primary-rgb), 0.12)' }}>
                  <IconifyIcon icon="solar:user-id-broken" className="fs-20 text-primary" />
                </div>
                <div>
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <span className="fw-semibold fs-15 text-dark">{role?.name || 'Default employee role'}</span>
                    {role?.is_system_role && (
                      <Badge bg="warning" className="bg-opacity-10 text-warning fs-11 fw-normal">
                        System role
                      </Badge>
                    )}
                  </div>
                  <div className="text-muted fs-12 mt-1">
                    Every employee receives these permissions when their account is created — their workspace,
                    attendance, leave, loans, advances and payslips. Revoking all access keeps them unless you
                    choose otherwise.
                  </div>
                </div>
              </div>

              {can?.update && (summary?.missing ?? 0) > 0 && (
                <AppButton variant="primary" icon="solar:user-plus-broken" onClick={() => setApplyOpen(true)}>
                  Apply to {summary.missing} missing
                </AppButton>
              )}
            </div>
          </CardBody>
        </Card>

        {!loading && !role && (
          <div className="alert alert-warning fs-13 d-flex align-items-center gap-2 py-2">
            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18" />
            The default employee role has not been set up yet. Run <code>manage.py seed_default_permissions --apply</code>.
          </div>
        )}

        <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />

        <Row className="mt-3">
          <Col xl={12}>
            {activeTab === 'permissions' && role && (
              <PermissionMatrix
                scope="role"
                controller={controller}
                search={search}
                onSearchChange={setSearch}
                canEdit={Boolean(can?.update)}
                emptyText="No features match this search."
              />
            )}

            {activeTab === 'coverage' && (
              <SmartTableSection
                title="Employees without default permissions"
                titleIcon="solar:user-cross-broken"
                data={pagedMissing}
                columns={missingColumns}
                company="all"
                showSerial={false}
                tableLoading={loading}
                pagination={missingPagination}
                pageSize={PAGE_SIZE}
                onPageChange={setMissingPage}
                searchText={missingSearch}
                onSearchChange={(value) => {
                  setMissingSearch(value)
                  setMissingPage(1)
                }}
                searchPlaceholder="Search name, employee ID or department…"
                emptyText="Every active employee holds the default permissions."
                headerActions={
                  can?.update && (summary?.missing ?? 0) > 0 ? (
                    <AppButton variant="primary" size="sm" icon="solar:user-plus-broken" onClick={() => setApplyOpen(true)}>
                      Apply to all {summary.missing}
                    </AppButton>
                  ) : null
                }
              />
            )}

            {activeTab === 'history' && (
              <BulkOperationsLog
                source="defaults"
                title="Default permission operations"
                refreshKey={operationsKey}
                canUndo={Boolean(can?.update)}
                onUndone={loadSummary}
                collapsible={false}
              />
            )}
          </Col>
        </Row>

        <ActionConfirmModal
          show={applyOpen}
          onHide={() => setApplyOpen(false)}
          onConfirm={applyToMissing}
          actionName="Apply defaults"
          actionTimeName="Applying"
          variant="primary"
          icon="solar:user-plus-broken"
          submitting={applying}
          irreversible={false}
          message={`Give the default permissions to ${summary?.missing ?? 0} active employee(s) who do not have them?`}>
          <Form.Group className="mt-3">
            <Form.Label className="fw-semibold fs-12">Reason (optional, recorded in the audit trail)</Form.Label>
            <Form.Control
              size="sm"
              value={applyReason}
              onChange={(e) => setApplyReason(e.target.value)}
              placeholder="e.g. Onboarding back-fill"
            />
          </Form.Group>
          <div className="text-muted fs-12 mt-2">A restore point is saved, so this can be undone from History.</div>
        </ActionConfirmModal>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default DefaultPermissionsPage
