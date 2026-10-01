'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge, Col, Row } from 'react-bootstrap'

import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { ModuleStateGuard } from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

import { directoryApi, userPermissionApi } from '../utils/permissionApi'
import AccessStatTiles from '../components/AccessStatTiles'
import BulkAccessModal from '../components/BulkAccessModal'
import BulkOperationsLog from '../components/BulkOperationsLog'
import EmployeeAccessFilters from './components/EmployeeAccessFilters'
import BulkAssignModal from './modals/BulkAssignModal'

const FEATURE_NAME = 'employee-permissions'
const PAGE_SIZE = 25
const NO_ROWS = []

/**
 * Employee access list.
 *
 * Reads one light permission directory (names, placement, roles, direct grant
 * counts and filter options) instead of the employee and user-role endpoints,
 * which took ~15s together. A revisit paints the last directory immediately and
 * refreshes behind it.
 */
const EmployeePermissionsPage = () => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'location-permission',
    'audit-view',
    'audit-view-model',
    'grant-all',
    'revoke-all',
  ])
  // "Bulk assign" posts to user-role/bulk-assign, which is guarded by
  // employee-role-assign:create — not by this page's own feature.
  const { can: roleAssignCan } = useModulePermissions('employee-role-assign', ['create'])

  const [directory, setDirectory] = useState(() => directoryApi.peekPermissionDirectory() ?? null)
  const [loading, setLoading] = useState(() => !directoryApi.peekPermissionDirectory())
  const [apiError, setApiError] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [filters, setFilters] = useState({ company: '', location: '', department: '' })
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState([])
  // '' | 'with' | 'without' — set from the stat strip.
  const [roleFilter, setRoleFilter] = useState('')
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkAccess, setBulkAccess] = useState(null)
  const [operationsKey, setOperationsKey] = useState(0)

  const load = useCallback(async () => {
    try {
      setDirectory(await directoryApi.getPermissionDirectory())
    } catch (err) {
      showToast(err.message || 'Failed to load employees.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Every permission endpoint resolves username / employee id / pk, so the
  // row id (the HRM username, equal to the employee id) is a valid route param
  // and API identifier throughout.
  const rows = directory?.employees ?? NO_ROWS

  const filtered = useMemo(() => {
    const term = searchText.trim().toLowerCase()
    return rows.filter((row) => {
      if (filters.company && String(row.company_id) !== String(filters.company)) return false
      if (filters.location && String(row.location_id) !== String(filters.location)) return false
      if (filters.department && String(row.department_id) !== String(filters.department)) return false
      if (roleFilter === 'with' && row.roles.length === 0) return false
      if (roleFilter === 'without' && row.roles.length > 0) return false
      if (!term) return true
      return (
        row.name.toLowerCase().includes(term) ||
        String(row.employee_id ?? '').toLowerCase().includes(term) ||
        row.department.toLowerCase().includes(term) ||
        row.roles.some((role) => role.toLowerCase().includes(term))
      )
    })
  }, [rows, filters, searchText, roleFilter])

  const paged = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page],
  )

  const pagination = useMemo(
    () => ({
      currentPage: page,
      totalPage: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)),
      totalRecords: filtered.length,
      previousPage: page > 1 ? page - 1 : null,
      nextPage: page * PAGE_SIZE < filtered.length ? page + 1 : null,
    }),
    [page, filtered.length],
  )

  const recordActions = useRecordActions({
    modelName: 'Employee Access',
    basePath: '/permissions/employee-permissions',
    historyApiFn: (id) => userPermissionApi.getHistory(id),
    modelHistoryApiFn: () => userPermissionApi.getHistory(null),
    recordLabel: (record) => record?.name,
  })

  const goToDetail = useCallback(
    (record) => router.push(`/permissions/employee-permissions/${record.id}`),
    [router],
  )

  const toggleSelection = useCallback((id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }, [])

  const allPagedSelected = paged.length > 0 && paged.every((row) => selectedIds.includes(row.id))

  const columns = useMemo(
    () => [
      {
        key: 'checkbox',
        label: (
          <button
            type="button"
            className="btn btn-link p-0 border-0 lh-1"
            onClick={(e) => {
              e.stopPropagation()
              setSelectedIds((prev) =>
                allPagedSelected
                  ? prev.filter((id) => !paged.some((row) => row.id === id))
                  : Array.from(new Set([...prev, ...paged.map((row) => row.id)])),
              )
            }}>
            <IconifyIcon
              icon={allPagedSelected ? 'solar:check-square-bold' : 'solar:stop-outline'}
              className={`fs-16 ${allPagedSelected ? 'text-primary' : 'text-muted'}`}
            />
          </button>
        ),
        width: '40px',
        align: 'center',
        render: (_value, record) => (
          <button
            type="button"
            className="btn btn-link p-0 border-0 lh-1"
            onClick={(e) => {
              e.stopPropagation()
              toggleSelection(record.id)
            }}>
            <IconifyIcon
              icon={selectedIds.includes(record.id) ? 'solar:check-square-bold' : 'solar:stop-outline'}
              className={`fs-16 ${selectedIds.includes(record.id) ? 'text-primary' : 'text-muted'}`}
            />
          </button>
        ),
      },
      {
        key: 'name',
        label: 'Employee',
        width: '26%',
        underlineOnHover: true,
        render: (value, record) => (
          <div className="overflow-hidden">
            <div className="fw-semibold text-dark fs-13 text-truncate">{value}</div>
            <div className="text-muted fs-11 text-truncate">
              {record.employee_id ? `${record.employee_id} · ` : ''}
              {record.department || '—'}
            </div>
          </div>
        ),
      },
      { key: 'company', label: 'Company', width: '16%' },
      { key: 'location', label: 'Location', width: '16%' },
      {
        key: 'roles',
        label: 'Access summary',
        width: '26%',
        render: (value, record) => (
          <div className="d-flex flex-wrap gap-1 align-items-center">
            {value.length ? (
              <>
                {value.slice(0, 3).map((role) => (
                  <Badge key={role} bg="primary" className="bg-opacity-10 text-primary fw-normal fs-11">
                    {role}
                  </Badge>
                ))}
                {value.length > 3 && <span className="text-muted fs-11">+{value.length - 3}</span>}
              </>
            ) : (
              <span className="text-muted fs-12">No roles</span>
            )}
            {record.direct_grants > 0 && (
              <Badge bg="success" className="bg-opacity-10 text-success fw-normal fs-11" title="Direct grants">
                +{record.direct_grants} direct
              </Badge>
            )}
            {record.direct_denies > 0 && (
              <Badge bg="danger" className="bg-opacity-10 text-danger fw-normal fs-11" title="Explicit denies">
                {record.direct_denies} denied
              </Badge>
            )}
          </div>
        ),
      },
    ],
    [allPagedSelected, paged, selectedIds, toggleSelection],
  )

  const actions = useMemo(
    () => [
      { key: 'view', onClick: goToDetail, visible: true },
      { key: 'history', onClick: recordActions.recordHistoryModal.show, visible: true },
    ],
    [goToDetail, recordActions.recordHistoryModal.show],
  )

  const toggleRoleFilter = useCallback((value) => {
    setRoleFilter((current) => (current === value ? '' : value))
    setPage(1)
  }, [])

  const stats = useMemo(
    () => [
      {
        label: 'Employees',
        value: rows.length,
        icon: 'solar:users-group-rounded-broken',
        variant: 'primary',
        hint: 'Show everyone',
        active: !roleFilter,
        onClick: () => toggleRoleFilter(''),
      },
      {
        label: 'With a role',
        value: rows.filter((r) => r.roles.length > 0).length,
        icon: 'solar:user-check-broken',
        variant: 'success',
        hint: 'Show only people who hold a role',
        active: roleFilter === 'with',
        onClick: () => toggleRoleFilter('with'),
      },
      {
        label: 'No role assigned',
        value: rows.filter((r) => r.roles.length === 0).length,
        icon: 'solar:user-cross-broken',
        variant: 'warning',
        hint: 'These people can only do what a direct grant allows. Click to list them.',
        active: roleFilter === 'without',
        onClick: () => toggleRoleFilter('without'),
      },
      { label: 'Matching filters', value: filtered.length, icon: 'solar:filter-broken', variant: 'info' },
    ],
    [rows, filtered.length, roleFilter, toggleRoleFilter],
  )

  const canBulkAccess = Boolean(can?.grantAll || can?.revokeAll)
  const selectedNames = useMemo(
    () => rows.filter((r) => selectedIds.includes(r.id)).map((r) => r.name),
    [rows, selectedIds],
  )

  const afterBulkChange = () => {
    setSelectedIds([])
    setOperationsKey((key) => key + 1)
    load()
  }

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading}
        subName="Access Control"
        title="Employee Permissions">
        <PageTitle
          title="Employee Permissions"
          subtitle="Who can do what: the roles each person holds, plus any access granted or denied to them directly."
          actions={
            <>
              <ModelHistoryButton
                show={Boolean(can?.auditViewModel)}
                onClick={recordActions.modelHistoryModal.show}
              />
              {can?.grantAll && (
                <AppButton
                  variant="soft-success"
                  icon="solar:shield-check-broken"
                  onClick={() => setBulkAccess({ mode: 'grant', targetAll: true })}>
                  Grant all
                </AppButton>
              )}
              {can?.revokeAll && (
                <AppButton
                  variant="soft-danger"
                  icon="solar:shield-cross-broken"
                  onClick={() => setBulkAccess({ mode: 'revoke', targetAll: true })}>
                  Revoke all
                </AppButton>
              )}
            </>
          }
        />

        <Row>
          <Col xl={12}>
            <AccessStatTiles stats={stats} />

            <EmployeeAccessFilters
              filters={filters}
              options={directory?.filters}
              onChange={(next) => {
                setFilters(next)
                setPage(1)
              }}
            />

            <SmartTableSection
              title="Employees"
              titleIcon="solar:users-group-rounded-broken"
              data={paged}
              columns={columns}
              actions={actions}
              can={can}
              company="all"
              showSerial={false}
              tableLoading={loading}
              pagination={pagination}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              searchText={searchText}
              onSearchChange={(value) => {
                setSearchText(value)
                setPage(1)
              }}
              searchPlaceholder="Search name, employee ID, department or role…"
              onRowClick={goToDetail}
              emptyText="No employees match these filters."
              bulkActionsSection={
                selectedIds.length > 0 ? (
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <Badge bg="primary" className="bg-opacity-10 text-primary fs-12">
                      {selectedIds.length} selected
                    </Badge>
                    {roleAssignCan?.create && (
                      <AppButton
                        variant="primary"
                        size="sm"
                        icon="solar:users-group-two-rounded-broken"
                        onClick={() => setBulkOpen(true)}>
                        Bulk assign
                      </AppButton>
                    )}
                    {can?.grantAll && (
                      <AppButton
                        variant="soft-success"
                        size="sm"
                        icon="solar:shield-check-broken"
                        onClick={() => setBulkAccess({ mode: 'grant', targetAll: false })}>
                        Grant all
                      </AppButton>
                    )}
                    {can?.revokeAll && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:shield-cross-broken"
                        onClick={() => setBulkAccess({ mode: 'revoke', targetAll: false })}>
                        Revoke all
                      </AppButton>
                    )}
                    <AppButton variant="soft-secondary" size="sm" onClick={() => setSelectedIds([])}>
                      Clear
                    </AppButton>
                  </div>
                ) : null
              }
            />

            {canBulkAccess && (
              <BulkOperationsLog
                targetType="USER"
                title="Employee bulk access operations"
                refreshKey={operationsKey}
                canUndo
                onUndone={load}
              />
            )}
          </Col>
        </Row>

        <BulkAssignModal
          show={bulkOpen}
          onHide={() => setBulkOpen(false)}
          userIds={selectedIds}
          employeeNames={selectedNames}
          onDone={() => {
            setSelectedIds([])
            load()
          }}
        />

        <BulkAccessModal
          show={Boolean(bulkAccess)}
          onHide={() => setBulkAccess(null)}
          targetType="user"
          initialMode={bulkAccess?.mode}
          initialTargetAll={bulkAccess?.targetAll}
          selectedIds={selectedIds}
          selectedNames={selectedNames}
          canGrant={Boolean(can?.grantAll)}
          canRevoke={Boolean(can?.revokeAll)}
          onDone={afterBulkChange}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default EmployeePermissionsPage
