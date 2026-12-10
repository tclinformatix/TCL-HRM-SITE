'use client'

import { useCallback, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'

import {
  AppBadge,
  AppButton,
  CrudListPage,
  useCrudList,
  useFeaturePermissions,
} from '@/core'

import {
  EMPLOYEE_PERMISSIONS_CONFIG,
  employeePermissionsCrudApi,
} from './config/module.config'
import useEmployeePermissionsTableConfig from './hooks/useEmployeePermissionsTableConfig'
import AccessStatTiles from '../components/AccessStatTiles'
import BulkAccessModal from '../components/BulkAccessModal'
import BulkOperationsLog from '../components/BulkOperationsLog'
import EmployeeAccessFilters from './components/EmployeeAccessFilters'
import BulkAssignModal from './modals/BulkAssignModal'

const PAGE_SIZE = 25

/**
 * Employee access list (Arch A — CrudListPage + useCrudList).
 *
 * Reads the light permission directory once via useCrudList and filters/pages
 * client-side so switching company/location/department or role filter is instant.
 */
const EmployeePermissionsPage = () => {
  const router = useRouter()

  const crud = useCrudList(EMPLOYEE_PERMISSIONS_CONFIG, employeePermissionsCrudApi, {
    requireCompany: false,
    defaultPageSize: PAGE_SIZE,
    recordLabel: (record) => record?.name,
  })

  // "Bulk assign" posts to user-role/bulk-assign, guarded by employee-role-assign:create.
  const { can: roleAssignCan } = useFeaturePermissions('employee-role-assign', ['create'])

  const [searchText, setSearchText] = useState('')
  const [filters, setFilters] = useState({ company: '', location: '', department: '' })
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState([])
  // '' | 'with' | 'without' — set from the stat strip.
  const [roleFilter, setRoleFilter] = useState('')
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkAccess, setBulkAccess] = useState(null)
  const [operationsKey, setOperationsKey] = useState(0)

  const rows = crud.records
  const directoryFilters = crud.rawData?.filters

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

  const toggleAllPaged = useCallback(() => {
    setSelectedIds((prev) =>
      allPagedSelected
        ? prev.filter((id) => !paged.some((row) => row.id === id))
        : Array.from(new Set([...prev, ...paged.map((row) => row.id)])),
    )
  }, [allPagedSelected, paged])

  const { columns, actions } = useEmployeePermissionsTableConfig({
    paged,
    selectedIds,
    allPagedSelected,
    onToggleAll: toggleAllPaged,
    onToggleRow: toggleSelection,
    onView: goToDetail,
    onHistory: crud.onRowHistory,
  })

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

  const canBulkAccess = Boolean(crud.can?.grantAll || crud.can?.revokeAll)
  const selectedNames = useMemo(
    () => rows.filter((r) => selectedIds.includes(r.id)).map((r) => r.name),
    [rows, selectedIds],
  )

  const afterBulkChange = () => {
    setSelectedIds([])
    setOperationsKey((key) => key + 1)
    crud.refetch()
  }

  return (
    <CrudListPage
      config={EMPLOYEE_PERMISSIONS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      canCreate={false}
      tableTitle="Employees"
      titleIcon="solar:users-group-rounded-broken"
      onRowClick={goToDetail}
      preActions={
        <>
          {crud.can?.grantAll && (
            <AppButton
              variant="soft-success"
              icon="solar:shield-check-broken"
              onClick={() => setBulkAccess({ mode: 'grant', targetAll: true })}>
              Grant all
            </AppButton>
          )}
          {crud.can?.revokeAll && (
            <AppButton
              variant="soft-danger"
              icon="solar:shield-cross-broken"
              onClick={() => setBulkAccess({ mode: 'revoke', targetAll: true })}>
              Revoke all
            </AppButton>
          )}
        </>
      }
      beforeTable={
        <>
          <AccessStatTiles stats={stats} />
          <EmployeeAccessFilters
            filters={filters}
            options={directoryFilters}
            onChange={(next) => {
              setFilters(next)
              setPage(1)
            }}
          />
        </>
      }
      tableProps={{
        data: paged,
        company: 'all',
        showSerial: false,
        pagination,
        pageSize: PAGE_SIZE,
        onPageChange: setPage,
        searchText,
        onSearchChange: (value) => {
          setSearchText(value)
          setPage(1)
        },
        searchPlaceholder: 'Search name, employee ID, department or role…',
        emptyText: 'No employees match these filters.',
        bulkActionsSection:
          selectedIds.length > 0 ? (
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <AppBadge variant="primary" soft className="fs-12">
                {selectedIds.length} selected
              </AppBadge>
              {roleAssignCan?.create && (
                <AppButton
                  variant="primary"
                  size="sm"
                  icon="solar:users-group-two-rounded-broken"
                  onClick={() => setBulkOpen(true)}>
                  Bulk assign
                </AppButton>
              )}
              {crud.can?.grantAll && (
                <AppButton
                  variant="soft-success"
                  size="sm"
                  icon="solar:shield-check-broken"
                  onClick={() => setBulkAccess({ mode: 'grant', targetAll: false })}>
                  Grant all
                </AppButton>
              )}
              {crud.can?.revokeAll && (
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
          ) : null,
      }}>
      {canBulkAccess && (
        <BulkOperationsLog
          targetType="USER"
          title="Employee bulk access operations"
          refreshKey={operationsKey}
          canUndo
          onUndone={crud.refetch}
        />
      )}

      <BulkAssignModal
        show={bulkOpen}
        onHide={() => setBulkOpen(false)}
        userIds={selectedIds}
        employeeNames={selectedNames}
        onDone={() => {
          setSelectedIds([])
          crud.refetch()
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
        canGrant={Boolean(crud.can?.grantAll)}
        canRevoke={Boolean(crud.can?.revokeAll)}
        onDone={afterBulkChange}
      />
    </CrudListPage>
  )
}

export default EmployeePermissionsPage
