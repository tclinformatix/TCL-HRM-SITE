'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { useRouter } from 'next/navigation'
import { useResourceTableConfig } from '../hooks/useResourceTableConfig'
import { resourceApi } from '../utils/resourceApi'
import { ceilTo3Decimals } from '@/utils/numberFormatter'

const PAGE_SIZE = 10

const ResourcesTab = ({ companyId, can }) => {
  const router = useRouter()
  const { can: moduleCan } = useModulePermissions('resource-planning')
  const activeCan = useMemo(() => ({ ...moduleCan, ...can }), [moduleCan, can])

  // 1. Fetch Lookups (Utils) using useModuleUtils
  const {
    initLoading,
    resource_type = {},
    resource_reference_source = {},
    status: statusMap = {},
    locations = [],
    employees = [],
    department = [],
    uom = [],
    calendar = [],
  } = useModuleUtils(
    resourceApi.utils,
    {
      resource_type: { default: {}, deps: [companyId] },
      resource_reference_source: { default: {}, deps: [companyId] },
      status: { default: {}, deps: [companyId] },
      locations: { default: [], deps: [companyId] },
      employees: { default: [], deps: [companyId] },
      department: { default: [], deps: [companyId] },
      uom: { default: [], deps: [companyId] },
      calendar: { default: [], deps: [companyId] },
    },
    {
      companyId,
      setSelectedCompany: () => {},
      urlKey: 'company_id',
    }
  )

  const resourceTypeOptions = useOpt(resource_type)
  const statusOptions = useOpt(statusMap)
  const referenceSourceOptions = useOpt(resource_reference_source)
  const employeeOptions = useOpt(employees, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)
  const uomOptions = useOpt(uom, 'id', 'name')
  const calendarOptions = useOpt(calendar, 'id', 'name')
  const locationOptions = useOpt(locations, 'id', 'location_name')
  const departmentsLoading = initLoading
  const departmentOptions = useOpt(department, 'employee_department_id', 'employee_department_name')

  // 2. Fetch Paginated List using global hook
  const {
    dataList: resources,
    pagination,
    loading: tableLoading,
    fetchList: fetchResources,
  } = useFetchList(
    (compId, size, pageNum, activeFilters) => {
      return resourceApi.list(compId, {
        page: pageNum,
        page_size: size,
        resource_type: activeFilters.resource_type || undefined,
        status: activeFilters.status || undefined,
        department: activeFilters.department || undefined,
        search: activeFilters.search || undefined,
      })
    },
    {
      errorMessage: 'Failed to fetch resources.',
    }
  )

  // 3. Sync Filters and Pagination with URL
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: ['resource_type', 'status', 'department'],
    urlCompanyKey: 'company_id',
    defaultPageSize: PAGE_SIZE,
  })

  // 4. Fetch list when parameters change
  useEffect(() => {
    if (companyId && !initLoading) {
      fetchResources(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchResources, initLoading])

  const editModal = useModal()

  // 5. Row/Model Actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Resource',
    basePath: '/planning-forecasting/resources',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: resourceApi.remove,
    historyApiFn: resourceApi.history,
    modelHistoryApiFn: resourceApi.modelHistory,
    onDeleteSuccess: () => {
      fetchResources(companyId, pageNo, pageSize, activeFilters)
    },
  })

  // 6. Config for TableColumns and RowActions
  const { columns, actions, searchPlaceholder } = useResourceTableConfig({
    can: activeCan,
    onView: recordActions.handleView,
    onEdit: (row) => {
      recordActions.setSelectedRecord(row)
      editModal.show()
    },
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  if (!activeCan.view) return <AccessDeniedView />

  return (
    <>
      <FilterContainer activeFilterCount={activeFilterCount}>
        <Row className="g-2 align-items-stretch">
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={resourceTypeOptions}
              value={activeFilters.resource_type || ''}
              label="Type"
              onChange={(e) => handleFilterChange('resource_type', e.target.value)}
              placeholder={initLoading ? 'Loading Types...' : 'All Types'}
              showIcon={false}
              disabled={!companyId || initLoading}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={statusOptions}
              value={activeFilters.status || ''}
              label="Status"
              onChange={(e) => handleFilterChange('status', e.target.value)}
              placeholder={initLoading ? 'Loading Statuses...' : 'All Statuses'}
              showIcon={false}
              disabled={!companyId || initLoading}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={departmentOptions}
              value={activeFilters.department || ''}
              label="Department"
              onChange={(e) => handleFilterChange('department', e.target.value)}
              placeholder={departmentsLoading ? 'Loading Departments...' : 'All Departments'}
              showIcon={false}
              disabled={!companyId || departmentsLoading}
            />
          </Col>
        </Row>

        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {activeCan.create && (
              <AppButton
                variant="primary"
                size="sm"
                onClick={() => {
                  recordActions.setSelectedRecord(null)
                  editModal.show()
                }}
                className="d-inline-flex align-items-center gap-1"
                style={{ height: 38, whiteSpace: 'nowrap' }}
                disabled={!companyId || initLoading}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                New Resource
              </AppButton>
            )}

            <AppButton
              variant="outline-secondary"
              size="sm"
              onClick={handleClearFilters}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1"
              disabled={!companyId || initLoading}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </AppButton>

            {activeCan.auditViewModel && (
              <ModelHistoryButton
                show={activeCan.auditViewModel}
                onClick={recordActions.modelHistoryModal.show}
                disabled={initLoading}
              />
            )}
          </Col>
        </Row>
      </FilterContainer>

      <SmartTableSection
        title="Resource Pool List"
        data={resources}
        columns={columns}
        actions={actions}
        can={activeCan}
        searchPlaceholder={searchPlaceholder}
        pagination={pagination}
        tableLoading={tableLoading || initLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        pageSize={pageSize}
        onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={companyId}
        onRowClick={recordActions.handleView}
        emptyText="No Resources Found."
        selectCompanyText="Select A Company To Load Resources."
      />

      <ResourceModal
        show={editModal.open}
        onHide={() => {
          editModal.hide()
          recordActions.setSelectedRecord(null)
        }}
        companyId={companyId}
        record={recordActions.selectedRecord}
        resourceTypeOptions={resourceTypeOptions}
        statusOptions={statusOptions}
        referenceSourceOptions={referenceSourceOptions}
        employeeOptions={employeeOptions}
        uomOptions={uomOptions}
        calendarOptions={calendarOptions}
        locationOptions={locationOptions}
        departmentOptions={departmentOptions}
        onSuccess={() => fetchResources(companyId, pageNo, pageSize, activeFilters)}
        router={router}
      />

      {/* Standard Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  )
}

const ResourceModal = ({
  show,
  onHide,
  companyId,
  record,
  resourceTypeOptions,
  statusOptions,
  referenceSourceOptions,
  employeeOptions,
  uomOptions,
  calendarOptions,
  locationOptions,
  departmentOptions,
  onSuccess,
  router,
}) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    const defaultType = resourceTypeOptions[0]?.value || 'machine'
    const defaultStatus = statusOptions[0]?.value || 'active'
    const defaultRefSource = referenceSourceOptions[0]?.value || 'internal'
    
    setForm({
      resource_type: record?.resource_type || defaultType,
      name: record?.name || '',
      code: record?.code || '',
      status: record?.status || defaultStatus,
      capacity_per_day: record?.capacity_per_day !== null && record?.capacity_per_day !== undefined
        ? ceilTo3Decimals(record.capacity_per_day).toFixed(3)
        : '',
      is_consumable: record?.is_consumable ?? false,
      reference_source: record?.reference_source || defaultRefSource,
      reference_id: record?.reference_id || '',
      employee: record?.employee?.employee_id || record?.employee || '',
      unit_of_measure: record?.unit_of_measure?.id || record?.unit_of_measure || '',
      default_calendar: record?.default_calendar?.id || record?.default_calendar || '',
      home_location_ref: record?.home_location_ref?.id || record?.home_location_ref || '',
      department_ref: record?.department_ref?.employee_department_id || record?.department_ref?.id || record?.department_ref || '',
    })
  }, [show, record, resourceTypeOptions, statusOptions, referenceSourceOptions])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        resource_type: form.resource_type,
        name: form.name.trim(),
        code: form.code || undefined,
        status: form.status,
        capacity_per_day: form.capacity_per_day === '' ? null : ceilTo3Decimals(form.capacity_per_day),
        is_consumable: !!form.is_consumable,
        reference_source: form.reference_source || 'internal',
        reference_id: form.reference_id || null,
        employee: form.employee || null,
        unit_of_measure: form.unit_of_measure || null,
        default_calendar: form.default_calendar || null,
        home_location_ref: form.home_location_ref || null,
        department_ref: form.department_ref || null,
      }
      if (isEdit) {
        await resourceApi.update(record.id, body)
        showToast('Resource updated.', 'success')
        onSuccess()
      } else {
        const response = await resourceApi.create({ company: companyId, ...body })
        const createdObj = response?.data || response
        showToast('Resource created.', 'success')
        if (createdObj?.id) {
          router.push(`/planning-forecasting/resources/${createdObj.id}${companyId ? `?company_id=${companyId}` : ''}`)
        } else {
          onSuccess()
        }
      }
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save resource.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Resource' : 'Create Resource'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.name ?? ''} onChange={(e) => set('name', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <Form.Label>Code</Form.Label>
              <Form.Control value={form.code ?? ''} onChange={(e) => set('code', e.target.value)} placeholder="Optional" />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={resourceTypeOptions}
                value={form.resource_type ?? ''}
                label="Type"
                onChange={(e) => set('resource_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={statusOptions}
                value={form.status ?? ''}
                label="Status"
                onChange={(e) => set('status', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={referenceSourceOptions}
                value={form.reference_source ?? ''}
                label="Reference Source"
                onChange={(e) => set('reference_source', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Reference ID</Form.Label>
              <Form.Control
                value={form.reference_id ?? ''}
                onChange={(e) => set('reference_id', e.target.value)}
                placeholder="Optional"
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.employee ?? ''}
                label="Employee"
                onChange={(e) => set('employee', e.target.value)}
                showIcon={false}
                placeholder="Select Employee..."
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={uomOptions}
                value={form.unit_of_measure ?? ''}
                label="Unit of Measure"
                onChange={(e) => set('unit_of_measure', e.target.value)}
                showIcon={false}
                placeholder="Select Unit of Measure..."
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={calendarOptions}
                value={form.default_calendar ?? ''}
                label="Default Calendar"
                onChange={(e) => set('default_calendar', e.target.value)}
                showIcon={false}
                placeholder="Select Default Calendar..."
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={locationOptions}
                value={form.home_location_ref ?? ''}
                label="Home Location"
                onChange={(e) => set('home_location_ref', e.target.value)}
                showIcon={false}
                placeholder="Select Home Location..."
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                options={departmentOptions}
                value={form.department_ref ?? ''}
                label="Department"
                onChange={(e) => set('department_ref', e.target.value)}
                showIcon={false}
                placeholder="Select Department..."
              />
            </Col>
            <Col md={6}>
              <Form.Label>Capacity / day (hrs)</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.capacity_per_day ?? ''}
                onChange={(e) => set('capacity_per_day', e.target.value)}
              />
            </Col>

            <Col md={6} className="d-flex align-items-end">
              <Form.Check
                type="switch"
                id="res-consumable"
                label="Consumable"
                checked={!!form.is_consumable}
                onChange={(e) => set('is_consumable', e.target.checked)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-2" />
                Saving…
              </>
            ) : (
              isEdit ? 'Save' : 'Create'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ResourcesTab
