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

import { directoryApi, userPermissionApi, userRoleApi } from '../utils/permissionApi'
import AccessStatTiles from '../components/AccessStatTiles'
import EmployeeAccessFilters from './components/EmployeeAccessFilters'
import BulkAssignModal from './modals/BulkAssignModal'

const FEATURE_NAME = 'employee-permissions'
const PAGE_SIZE = 25

/**
 * Employee access list.
 *
 * The old page fetched every employee, department, location, feature, action
 * and permission in one Promise.all and filtered in the browser. This paginates
 * and filters the employee list locally over a single directory fetch, and
 * defers all permission data to the detail page — so opening this screen no
 * longer pulls the entire permission graph.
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
  ])

  const [employees, setEmployees] = useState([])
  const [roleRows, setRoleRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [filters, setFilters] = useState({ company: '', location: '', department: '' })
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState([])
  const [bulkOpen, setBulkOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [employeeData, roleData] = await Promise.all([
        directoryApi.getEmployees(),
        userRoleApi.getAll(),
      ])
      setEmployees(
        Array.isArray(employeeData) ? employeeData : (employeeData?.results ?? employeeData?.data ?? []),
      )
      setRoleRows(Array.isArray(roleData) ? roleData : (roleData?.results ?? []))
    } catch (err) {
      showToast(err.message || 'Failed to load employees.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // `UserRole.user` is the HRMUser UUID, which the employee payload does not
  // carry — but `HRMUser.username` is the employee id, and the serializer
  // exposes it. That is the only key the two sides share.
  const rolesByUser = useMemo(() => {
    const map = {}
    roleRows.forEach((row) => {
      const key = row.username ?? row.user
      if (key) map[String(key)] = (row.roles_detail || []).map((role) => role.name)
    })
    return map
  }, [roleRows])

  const rows = useMemo(
    () =>
      employees.map((employee) => {
        // Every permission endpoint resolves username / employee id / pk, so the
        // employee id is a valid route param and API identifier throughout.
        const userId = String(employee.employee_id ?? employee.id)
        return {
          id: userId,
          employee_id: employee.employee_id,
          name:
            employee.employee_full_name ||
            `${employee.employee_first_name ?? ''} ${employee.employee_last_name ?? ''}`.trim() ||
            employee.employee_id,
          department: employee.employee_department_name || employee.department_name || '',
          location: employee.employee_working_location_name || employee.location_name || '',
          company: employee.employee_company_name || employee.company_name || '',
          company_id: employee.employee_company ?? employee.company,
          location_id: employee.employee_working_location ?? employee.location,
          department_id: employee.employee_department ?? employee.department,
          roles: rolesByUser[userId] || [],
        }
      }),
    [employees, rolesByUser],
  )

  const filtered = useMemo(() => {
    const term = searchText.trim().toLowerCase()
    return rows.filter((row) => {
      if (filters.company && String(row.company_id) !== String(filters.company)) return false
      if (filters.location && String(row.location_id) !== String(filters.location)) return false
      if (filters.department && String(row.department_id) !== String(filters.department)) return false
      if (!term) return true
      return (
        row.name.toLowerCase().includes(term) ||
        String(row.employee_id ?? '').toLowerCase().includes(term) ||
        row.department.toLowerCase().includes(term) ||
        row.roles.some((role) => role.toLowerCase().includes(term))
      )
    })
  }, [rows, filters, searchText])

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
        render: (value) =>
          value.length ? (
            <div className="d-flex flex-wrap gap-1">
              {value.slice(0, 3).map((role) => (
                <Badge key={role} bg="primary" className="bg-opacity-10 text-primary fw-normal fs-11">
                  {role}
                </Badge>
              ))}
              {value.length > 3 && (
                <span className="text-muted fs-11 align-self-center">+{value.length - 3}</span>
              )}
            </div>
          ) : (
            <span className="text-muted fs-12">No roles</span>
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

  const stats = useMemo(
    () => [
      { label: 'Employees', value: rows.length, icon: 'solar:users-group-rounded-broken', variant: 'primary' },
      {
        label: 'With a role',
        value: rows.filter((r) => r.roles.length > 0).length,
        icon: 'solar:user-check-broken',
        variant: 'success',
      },
      {
        label: 'No role assigned',
        value: rows.filter((r) => r.roles.length === 0).length,
        icon: 'solar:user-cross-broken',
        variant: 'warning',
        hint: 'These people can only do what a direct grant allows',
      },
      { label: 'Matching filters', value: filtered.length, icon: 'solar:filter-broken', variant: 'info' },
    ],
    [rows, filtered.length],
  )

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading}
        subName="Access Control"
        title="Employee Permissions">
        <PageTitle title="Employee Permissions" subName="Access Control" />

        <Row>
          <Col xl={12}>
            <AccessStatTiles stats={stats} />

            <EmployeeAccessFilters
              filters={filters}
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
                  <div className="d-flex align-items-center gap-2">
                    <Badge bg="primary" className="bg-opacity-10 text-primary fs-12">
                      {selectedIds.length} selected
                    </Badge>
                    {can?.create && (
                      <AppButton
                        variant="primary"
                        size="sm"
                        icon="solar:users-group-two-rounded-broken"
                        onClick={() => setBulkOpen(true)}>
                        Bulk assign
                      </AppButton>
                    )}
                    <AppButton variant="soft-secondary" size="sm" onClick={() => setSelectedIds([])}>
                      Clear
                    </AppButton>
                  </div>
                ) : null
              }
              headerActions={
                <ModelHistoryButton
                  show={Boolean(can?.auditViewModel)}
                  onClick={recordActions.modelHistoryModal.show}
                />
              }
            />
          </Col>
        </Row>

        <BulkAssignModal
          show={bulkOpen}
          onHide={() => setBulkOpen(false)}
          userIds={selectedIds}
          employeeNames={rows.filter((r) => selectedIds.includes(r.id)).map((r) => r.name)}
          onDone={() => {
            setSelectedIds([])
            load()
          }}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default EmployeePermissionsPage
