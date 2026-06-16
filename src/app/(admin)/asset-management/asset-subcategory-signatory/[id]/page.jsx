/* eslint-disable react-hooks/exhaustive-deps */
'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Card, CardBody, Col, Form, Row, Spinner, Table, InputGroup } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EmployeeCheckbox from '@/components/EmployeeCheckbox'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { toggleEmployeeId } from '@/utils/employeeToggle'
import { assetSubCategorySignatoryApi } from '../utils/assetSubCategorySignatoryApi'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTimedState from '@/hooks/useTimedState'
import { usePathname } from 'next/navigation'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const getSignatories = (detail) => {
  if (Array.isArray(detail?.signatories)) return detail.signatories
  if (Array.isArray(detail?.signatory_details)) return detail.signatory_details
  if (Array.isArray(detail?.employees)) return detail.employees
  return []
}

const getEmployeeId = (item) => item?.employee_id || item?.id || item?.pk || '—'
const getEmployeeName = (item) => item?.employee_full_name || item?.name || item?.employee_name || 'Unnamed Employee'
const getEmployeeDesignation = (item) => item?.employee_designation_title || item?.designation || item?.designation_name || ''
const getSignatoryEmployeeIds = (detail) =>
  getSignatories(detail)
    .map((item) => String(getEmployeeId(item)))
    .filter((value) => value && value !== '—')

const AssetSubCategorySignatoryDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const recordHistory = useModal()
  const recordId = params?.id
  const patchUrl = useUrlFilter()
  const pathname = usePathname()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-subcategory-signatory', ['view', 'update', 'audit-view'])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const [detail, setDetail] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useTimedState('')
  const [editForm, setEditForm] = useState({ level_number: '', name: '', signatory_employee_ids: [] })
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [loadingChoices, setLoadingChoices] = useState(false)
  const [excludedEmployeeIds, setExcludedEmployeeIds] = useState(new Set())
  const [employeeSearch, setEmployeeSearch] = useState('')

  const loadEmployeeChoices = useCallback(async (companyId, categoryId) => {
    if (!companyId || !categoryId) {
      setEmployeeOptions([])
      return []
    }

    setLoadingChoices(true)
    try {
      const utils = await assetSubCategorySignatoryApi.getUtils(companyId, categoryId)
      const employees = Array.isArray(utils?.employees) ? utils.employees : []

      setEmployeeOptions(employees)
      return employees
    } catch (err) {
      setEmployeeOptions([])
      throw err
    } finally {
      setLoadingChoices(false)
    }
  }, [])

  const gatherExcludedEmployeeIds = useCallback(async (companyId, categoryId, subCategoryId, currentRecordId) => {
    if (!companyId || !categoryId || !subCategoryId) {
      setExcludedEmployeeIds(new Set())
      return new Set()
    }

    try {
      const list = await assetSubCategorySignatoryApi.getList({
        companyId,
        categoryId,
        subCategoryId,
      })

      const allLayers = Array.isArray(list?.results) ? list.results : Array.isArray(list) ? list : []
      const excluded = new Set()

      allLayers.forEach((layer) => {
        if (layer.id !== currentRecordId) {
          const layerSignatories = getSignatories(layer)
          layerSignatories.forEach((signatory) => {
            const empId = String(getEmployeeId(signatory))
            if (empId && empId !== '—') {
              excluded.add(empId)
            }
          })
        }
      })

      setExcludedEmployeeIds(excluded)
      return excluded
    } catch (err) {
      setExcludedEmployeeIds(new Set())
      return new Set()
    }
  }, [])

  const buildEditForm = useCallback((nextDetail) => {
    return {
      level_number: nextDetail?.level_number ?? '',
      name: nextDetail?.name ?? '',
      signatory_employee_ids: getSignatoryEmployeeIds(nextDetail),
    }
  }, [])

  const loadDetail = useCallback(async () => {
    if (!recordId) return

    setPageLoading(true)
    try {
      const data = await assetSubCategorySignatoryApi.getDetail(recordId)
      setDetail(data)
      setEditForm(buildEditForm(data))

      const resolvedCompanyId = searchParams.get('company_id') || data?.company?.id || data?.company_id
      const resolvedCategoryId = searchParams.get('category_id') || data?.category?.id || data?.category_id
      const subCategoryId = data?.sub_category_id ?? data?.sub_category?.id ?? data?.sub_category ?? data?.sub_category_details?.id ?? ''

      if (resolvedCompanyId && resolvedCategoryId && (!searchParams.get('company_id') || !searchParams.get('category_id'))) {
        patchUrl({ company_id: resolvedCompanyId, category_id: resolvedCategoryId })
      }

      const companyId = resolvedCompanyId
      const categoryId = resolvedCategoryId

      if (companyId && categoryId) {
        await loadEmployeeChoices(companyId, categoryId)
        if (subCategoryId) {
          await gatherExcludedEmployeeIds(companyId, categoryId, subCategoryId, recordId)
        }
      } else {
        setEmployeeOptions([])
        setExcludedEmployeeIds(new Set())
      }
    } catch (err) {
      showToast(err.message || 'Failed to load signatory layer details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [buildEditForm, gatherExcludedEmployeeIds, loadEmployeeChoices, recordId, searchParams])
  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  useEffect(() => {
    const title = detail?.name ? `Asset Sub Category Signatory - ${detail.name} - NEXORA` : 'Asset Sub Category Signatory - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [detail?.name])

  const signatories = useMemo(() => getSignatories(detail), [detail])

  const filteredEmployees = useMemo(
    () =>
      employeeOptions.filter((employee) => {
        const empId = String(employee.employee_id)
        const isExcluded = excludedEmployeeIds.has(empId)
        const isCurrentlySelected = editForm.signatory_employee_ids.includes(empId)
        if (isExcluded && !isCurrentlySelected) return false

        if (employeeSearch) {
          const q = employeeSearch.toLowerCase()
          const name = String(getEmployeeName(employee) || '').toLowerCase()
          const id = String(getEmployeeId(employee) || '').toLowerCase()
          const designation = String(getEmployeeDesignation(employee) || '').toLowerCase()
          return name.includes(q) || id.includes(q) || designation.includes(q)
        }

        return true
      }),
    [employeeOptions, excludedEmployeeIds, editForm.signatory_employee_ids, employeeSearch],
  )

  const toggleEmployee = useCallback((employeeId) => {
    setEditForm((prev) => ({
      ...prev,
      signatory_employee_ids: toggleEmployeeId(employeeId, prev.signatory_employee_ids),
    }))
  }, [])

  const handleStartEdit = useCallback(() => {
    setEditError('')
    setEmployeeSearch('')
    setEditForm(buildEditForm(detail))
    setEditMode(true)
  }, [buildEditForm, detail])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setEditError('')
    setEmployeeSearch('')
    setEditForm(buildEditForm(detail))
  }, [buildEditForm, detail])

  const handleSaveEdit = useCallback(async () => {
    if (!recordId) return

    const name = String(editForm.name || '').trim()
    const levelNumber = Number(editForm.level_number)

    if (!name) {
      setEditError('Layer name is required.')
      return
    }

    if (!Number.isFinite(levelNumber) || levelNumber < 1) {
      setEditError('Level number is required.')
      return
    }

    if (!Array.isArray(editForm.signatory_employee_ids) || editForm.signatory_employee_ids.length === 0) {
      setEditError('Please select at least one signatory employee.')
      return
    }

    const payload = {
      name,
      level_number: levelNumber,
      signatory_employee_ids: editForm.signatory_employee_ids,
    }

    const subCategoryId = detail?.sub_category_id ?? detail?.sub_category?.id ?? detail?.sub_category ?? detail?.sub_category_details?.id ?? ''
    if (subCategoryId) {
      payload.sub_category = Number(subCategoryId)
    }

    setSavingEdit(true)
    setEditError('')
    try {
      const updated = await assetSubCategorySignatoryApi.update(recordId, payload)
      if (updated) {
        setDetail(updated)
        setEditForm(buildEditForm(updated))
        setEmployeeSearch('')
      } else {
        await loadDetail()
      }
      setEditMode(false)
      showToast('Signatory layer updated successfully.', 'success')
    } catch (err) {
      setEditError(err.message || 'Failed to update signatory layer.')
    } finally {
      setSavingEdit(false)
    }
  }, [buildEditForm, detail, editForm, loadDetail, recordId])

  const handleBack = useCallback(() => {
    const query = searchParams.toString()
    router.push(query ? `/asset-management/asset-subcategory-signatory?${query}` : '/asset-management/asset-subcategory-signatory')
  }, [router, searchParams])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Sub Category Signatory Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-subcategory-signatory" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Sub Category Signatory Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <div className="d-flex align-items-center gap-2">
                <AppButton variant="outline-secondary" size="sm" onClick={handleBack}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
                <h5 className="mb-0">{toText(detail?.name)}</h5>
              </div>

              <div className="d-flex align-items-center gap-2">
                {can.update && !editMode && (
                  <AppButton variant="warning" size="sm" onClick={handleStartEdit}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Edit Layer
                  </AppButton>
                )}
                {can.update && editMode && (
                  <>
                    <AppButton variant="light" size="sm" onClick={handleCancelEdit} disabled={savingEdit}>
                      Cancel
                    </AppButton>
                    <AppButton variant="primary" size="sm" onClick={handleSaveEdit} disabled={savingEdit}>
                      {savingEdit ? (
                        <Spinner animation="border" size="sm" className="me-1" />
                      ) : (
                        <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                      )}
                      Save
                    </AppButton>
                  </>
                )}
                {can.auditView && (
                  <AppButton variant="soft-secondary" size="sm" onClick={recordHistory.show}>
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    History
                  </AppButton>
                )}
              </div>
            </div>
          </Col>
        </Row>

        <Row>
          <Col xl={12}>
            <Card>
              <CardBody>
                {editMode && (
                  <>
                    {editError && (
                      <Alert variant="danger" dismissible onClose={() => setEditError('')} className="mb-3">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                        {editError}
                      </Alert>
                    )}

                    <Row className="g-3 mb-4">
                      <Col md={3}>
                        <Form.Group>
                          <Form.Label>Level Number</Form.Label>
                          <Form.Control
                            type="number"
                            min="1"
                            placeholder="Example: 1"
                            value={editForm.level_number}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, level_number: e.target.value }))}
                            disabled={savingEdit}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={9}>
                        <Form.Group>
                          <Form.Label>Layer Name</Form.Label>
                          <Form.Control
                            type="text"
                            placeholder="e.g. First Layer"
                            value={editForm.name}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                            disabled={savingEdit}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label>Category</Form.Label>
                          <Form.Control value={toText(detail?.category_name)} disabled />
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label>Sub Category</Form.Label>
                          <Form.Control value={toText(detail?.sub_category_name)} disabled />
                        </Form.Group>
                      </Col>
                      <Col md={12}>
                        <Form.Group>
                          <Form.Label>
                            Signatory Employees <span className="text-danger">*</span>
                          </Form.Label>
                          {loadingChoices ? (
                            <Alert variant="light" className="mb-0">
                              <Spinner animation="border" size="sm" className="me-2" />
                              Loading employees...
                            </Alert>
                          ) : (
                            <>
                              <InputGroup size="sm" className="mb-2">
                                <InputGroup.Text className="bg-light border-end-0">
                                  <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control
                                  className="border-start-0 bg-light"
                                  placeholder="Search employee by name, ID, or designation..."
                                  value={employeeSearch}
                                  onChange={(e) => setEmployeeSearch(e.target.value)}
                                />
                                {employeeSearch && (
                                  <AppButton variant="outline-secondary" onClick={() => setEmployeeSearch('')}>
                                    <IconifyIcon icon="solar:close-circle-broken" />
                                  </AppButton>
                                )}
                              </InputGroup>
                              <div className="border rounded p-3" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                {filteredEmployees.length > 0 ? (
                                  <>
                                    {editForm.signatory_employee_ids.length > 0 && (
                                      <>
                                        <div className="text-muted small px-1 mb-2 fw-semibold">
                                          <IconifyIcon icon="solar:check-circle-broken" className="me-1 text-success" />
                                          Selected ({editForm.signatory_employee_ids.length})
                                        </div>
                                        {filteredEmployees
                                          .filter((e) => editForm.signatory_employee_ids.includes(String(e.employee_id)))
                                          .map((emp) => (
                                            <EmployeeCheckbox
                                              key={emp.employee_id}
                                              emp={emp}
                                              checked={true}
                                              onToggle={toggleEmployee}
                                              disabled={savingEdit}
                                            />
                                          ))}
                                        <hr className="my-2" />
                                      </>
                                    )}
                                    <div className="text-muted small px-1 mb-2 fw-semibold">
                                      {editForm.signatory_employee_ids.length > 0 ? 'Others' : 'Available Employees'}
                                    </div>
                                    {filteredEmployees
                                      .filter((e) => !editForm.signatory_employee_ids.includes(String(e.employee_id)))
                                      .map((emp) => (
                                        <EmployeeCheckbox
                                          key={emp.employee_id}
                                          emp={emp}
                                          checked={false}
                                          onToggle={toggleEmployee}
                                          disabled={savingEdit}
                                        />
                                      ))}
                                  </>
                                ) : (
                                  <div className="text-muted text-center py-4">No employees available</div>
                                )}
                              </div>
                            </>
                          )}
                          <Form.Text className="text-muted">
                            Selected: {editForm.signatory_employee_ids.length} employee{editForm.signatory_employee_ids.length !== 1 ? 's' : ''}
                          </Form.Text>
                        </Form.Group>
                      </Col>
                    </Row>
                  </>
                )}

                <Row className="g-3">
                  <Col md={3}>
                    <small className="text-muted d-block">Level</small>
                    <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 mt-1">
                      {toText(detail?.level_number)}
                    </Badge>
                  </Col>
                  <Col md={3}>
                    <small className="text-muted d-block">Signatory Count</small>
                    <Badge bg="info" className="bg-opacity-10 text-info fw-normal fs-14 mt-1">
                      {toText(detail?.signatory_count ?? signatories.length)}
                    </Badge>
                  </Col>
                  <Col md={3}>
                    <small className="text-muted d-block">Category</small>
                    <div className="fw-medium mt-1">{toText(detail?.category_name)}</div>
                  </Col>
                  <Col md={3}>
                    <small className="text-muted d-block">Sub Category</small>
                    <div className="fw-medium mt-1">{toText(detail?.sub_category_name)}</div>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>
        </Row>

        <Row className="mt-1">
          <Col xl={12}>
            <Card>
              <CardBody>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <h6 className="mb-0">Signatories</h6>
                  <small className="text-muted">{signatories.length} total</small>
                </div>

                {signatories.length === 0 ? (
                  <Alert variant="light" className="mb-0">
                    <IconifyIcon icon="solar:inbox-broken" className="me-2" />
                    No signatories found for this layer.
                  </Alert>
                ) : (
                  <div className="table-responsive">
                    <Table hover className="mb-0 align-middle">
                      <thead className="bg-light-subtle">
                        <tr>
                          <th style={{ width: 40 }}>#</th>
                          <th>Employee ID</th>
                          <th>Name</th>
                          <th>Designation</th>
                        </tr>
                      </thead>
                      <tbody>
                        {signatories.map((item, index) => (
                          <tr key={`${getEmployeeId(item)}-${index}`}>
                            <td>{index + 1}</td>
                            <td>{toText(getEmployeeId(item))}</td>
                            <td>{toText(getEmployeeName(item))}</td>
                            <td>{toText(getEmployeeDesignation(item))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetSubCategorySignatoryApi.getHistory(recordId)}
          onHide={recordHistory.hide}
          modelName="Asset Sub Category Signatory"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetSubCategorySignatoryDetailsPage
