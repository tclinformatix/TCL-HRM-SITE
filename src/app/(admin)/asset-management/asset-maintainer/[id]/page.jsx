'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetMaintainerApi } from '../utils/assetMaintainerApi'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const normalizeItems = (items = [], idKey = 'id', labelKey = 'name') =>
  (Array.isArray(items) ? items : []).map((item) => {
    const idValue = typeof idKey === 'function' ? idKey(item) : item?.[idKey]
    const labelValue = typeof labelKey === 'function' ? labelKey(item) : item?.[labelKey]

    return {
      value: String(idValue ?? item?.pk ?? item?.id ?? ''),
      label: String(labelValue ?? item?.name ?? item?.company_name ?? ''),
    }
  })

const formatEmployeeLabel = (employee) => {
  if (!employee) return ''
  const name = String(employee.employee_full_name || '').trim()
  const employeeId = String(employee.employee_id || '').trim()
  return `${name} - (${employeeId})`
}

const AssetMaintainerDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const maintainerId = params?.id
  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-maintainer', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const can = useMemo(
    () => ({
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const [maintainer, setMaintainer] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [error, setError] = useTimedState('')

  const [editMode, setEditMode] = useState(false)
  const [updatingMaintainer, setUpdatingMaintainer] = useState(false)
  const [categoryOptions, setCategoryOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [editForm, setEditForm] = useState({
    category: '',
    sub_category: '',
    employee_id: '',
  })

  const loadMaintainer = useCallback(async () => {
    if (!maintainerId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await assetMaintainerApi.getDetail(maintainerId)
      setMaintainer(details)
      setEditForm({
        category: String(details?.category || ''),
        sub_category: String(details?.sub_category || ''),
        employee_id: String(details?.employee?.employee_id || ''),
      })
    } catch (err) {
      setError(err?.message || 'Failed to load maintainer details.')
      showToast(err.message || 'Failed to load maintainer details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [maintainerId, setError])

  const handleStartEdit = useCallback(async () => {
    if (!maintainer) return
    const companyId = searchParams.get('company') || searchParams.get('company_id') || maintainer?.company || maintainer?.company_id
    
    setEditMode(true)
    try {
      // First load all categories for the company
      const companyUtils = await assetMaintainerApi.getUtils(companyId)
      setCategoryOptions(normalizeItems(companyUtils?.categories, 'pk', 'name'))

      // Then load sub-categories and employees for the current category to enable auto-fill
      const currentCategory = editForm.category || maintainer.category
      if (currentCategory) {
        const categoryUtils = await assetMaintainerApi.getUtils(companyId, currentCategory)
        setSubCategoryOptions(normalizeItems(categoryUtils?.sub_categories, 'pk', 'name'))
        setEmployeeOptions(normalizeItems(categoryUtils?.employees, 'employee_id', formatEmployeeLabel))
      }
    } catch (err) {
      showToast('Failed to load edit options.', 'danger')
    }
  }, [maintainer, searchParams, editForm.category])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setEditForm({
      category: String(maintainer?.category || ''),
      sub_category: String(maintainer?.sub_category || ''),
      employee_id: String(maintainer?.employee?.employee_id || ''),
    })
  }, [maintainer])

  const handleCategoryChange = useCallback(
    async (categoryId) => {
      const companyId = searchParams.get('company') || searchParams.get('company_id') || maintainer?.company || maintainer?.company_id
      setEditForm((prev) => ({ ...prev, category: categoryId, sub_category: '', employee_id: '' }))
      setSubCategoryOptions([])
      setEmployeeOptions([])
      try {
        const utils = await assetMaintainerApi.getUtils(companyId, categoryId)
        setSubCategoryOptions(normalizeItems(utils?.sub_categories, 'pk', 'name'))
        setEmployeeOptions(normalizeItems(utils?.employees, 'employee_id', formatEmployeeLabel))
      } catch (err) {
        showToast('Failed to load sub-categories and employees.', 'danger')
      }
    },
    [maintainer?.company, maintainer?.company_id, searchParams],
  )

  const handleSubCategoryChange = useCallback(
    async (subCategoryId) => {
      const companyId = searchParams.get('company') || searchParams.get('company_id') || maintainer?.company || maintainer?.company_id
      setEditForm((prev) => ({ ...prev, sub_category: subCategoryId, employee_id: '' }))
      setEmployeeOptions([])
      try {
        const utils = await assetMaintainerApi.getUtils(companyId, editForm.category)
        // Note: Filter employees by sub-category if backend supports it, otherwise load all for category
        setEmployeeOptions(normalizeItems(utils?.employees, 'employee_id', formatEmployeeLabel))
      } catch (err) {
        showToast('Failed to load employees.', 'danger')
      }
    },
    [maintainer?.company, maintainer?.company_id, searchParams, editForm.category],
  )

  const handleMaintainerUpdate = useCallback(async () => {
    if (!maintainerId || !editForm.sub_category || !editForm.employee_id) return

    setUpdatingMaintainer(true)
    try {
      const result = await assetMaintainerApi.update(maintainerId, {
        sub_category: editForm.sub_category,
        employee_id: editForm.employee_id,
      })
      setMaintainer(result)
      setEditMode(false)
      showToast('Maintainer updated successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to update maintainer.', 'danger')
    } finally {
      setUpdatingMaintainer(false)
    }
  }, [maintainerId, editForm])

  useEffect(() => {
    loadMaintainer()
  }, [loadMaintainer])

  useEffect(() => {
    const title = maintainer?.employee?.employee_full_name
      ? `Maintainer Details - ${maintainer.employee.employee_full_name} - NEXORA`
      : 'Maintainer Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [maintainer])

  const infoRows = useMemo(
    () => [
      { label: 'ID', value: maintainer?.id },
      { label: 'Category', value: maintainer?.category_name },
      { label: 'Sub Category', value: maintainer?.sub_category_name },
    ],
    [maintainer],
  )

  const employeeRows = useMemo(
    () => [
      { label: 'Name', value: maintainer?.employee?.employee_full_name },
      { label: 'Employee ID', value: maintainer?.employee?.employee_id },
      { label: 'Company', value: maintainer?.employee?.company_name },
      { label: 'Department', value: maintainer?.employee?.employee_department_name },
      { label: 'Designation', value: maintainer?.employee?.employee_designation_title },
    ],
    [maintainer],
  )

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Maintainer Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  const backUrl = `/asset-management/asset-maintainer?company=${searchParams.get('company') || ''}&category_id=${searchParams.get('category_id') || ''}&sub_category_id=${searchParams.get('sub_category_id') || ''}`

  return (
    <PageAccessGuard featureName="asset-maintainer" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Maintainer Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <Button variant="outline-secondary" size="sm" onClick={() => router.push(backUrl)}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </Button>
                <h5 className="mb-0">
                  {maintainer?.employee?.employee_full_name
                    ? `${maintainer.employee.employee_full_name} (${maintainer.employee.employee_id})`
                    : 'Maintainer Details'}
                </h5>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {!editMode ? (
                  <>
                    {can.delete && (
                      <Button variant="warning" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={handleStartEdit}>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit
                      </Button>
                    )}
                    {can.auditView && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={recordHistory.show}>
                        <IconifyIcon icon="solar:history-broken" className="me-1" />
                        History
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <Button variant="light" size="sm" onClick={handleCancelEdit} disabled={updatingMaintainer}>
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={handleMaintainerUpdate}
                      disabled={
                        updatingMaintainer ||
                        !editForm.sub_category ||
                        !editForm.employee_id ||
                        (editForm.category === String(maintainer?.category || '') &&
                          editForm.sub_category === String(maintainer?.sub_category || '') &&
                          editForm.employee_id === String(maintainer?.employee?.employee_id || ''))
                      }>
                      {updatingMaintainer ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-1" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                          Save
                        </>
                      )}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {editMode ? (
          <Row className="mb-3">
            <Col xl={12}>
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Edit Maintainer</h6>
                </CardHeader>
                <CardBody>
                  <Row className="g-3">
                    <Col md={4}>
                      <UniversalSearchableDropdown
                        label="Category"
                        options={categoryOptions}
                        value={editForm.category}
                        onChange={(e) => handleCategoryChange(e.target.value)}
                        placeholder="Select category..."
                        isDisabled={updatingMaintainer}
                        showIcon={false}
                      />
                    </Col>
                    <Col md={4}>
                      <UniversalSearchableDropdown
                        label="Sub Category"                       
                        options={subCategoryOptions}
                        value={editForm.sub_category}
                        onChange={(e) => handleSubCategoryChange(e.target.value)}
                        placeholder="Select sub-category..."
                        isDisabled={updatingMaintainer || !editForm.category}
                        showIcon={false}
                      />
                    </Col>
                    <Col md={4}>
                      <UniversalSearchableDropdown
                        label="Assigned Employee"                       
                        options={employeeOptions}
                        value={editForm.employee_id}
                        onChange={(e) => setEditForm((prev) => ({ ...prev, employee_id: e.target.value }))}
                        placeholder="Search and select employee..."
                        isDisabled={updatingMaintainer || !editForm.sub_category}
                        showIcon={false}
                      />
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>
          </Row>
        ) : (
          <Row className="g-3">
            <Col xl={6}>
              <Card className="h-100">
                <CardHeader className="py-2">
                  <h6 className="mb-0">Assignment Information</h6>
                </CardHeader>
                <CardBody>
                  {error && !maintainer ? (
                    <div className="text-center py-4">
                      <p className="text-danger mb-3">{error}</p>
                      <Button variant="primary" onClick={loadMaintainer}>
                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <Table size="sm" responsive className="mb-0 align-middle">
                      <tbody>
                        {infoRows.map((row) => (
                          <tr key={row.label}>
                            <th style={{ width: '35%' }} className="text-muted fw-medium py-2">
                              {row.label}
                            </th>
                            <td className="py-2">{toText(row.value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </CardBody>
              </Card>
            </Col>

            <Col xl={6}>
              <Card className="h-100">
                <CardHeader className="py-2">
                  <h6 className="mb-0">Employee Details</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <tbody>
                      {employeeRows.map((row) => (
                        <tr key={row.label}>
                          <th style={{ width: '35%' }} className="text-muted fw-medium py-2">
                            {row.label}
                          </th>
                          <td className="py-2">{toText(row.value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetMaintainerApi.getHistory(maintainerId)}
          onHide={recordHistory.hide}
          modelName="Asset Maintainer"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetMaintainerDetailsPage
