'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { assetSubCategorySignatoryApi } from '../utils/assetSubCategorySignatoryApi'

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
const getDetailCompanyId = (detail) => detail?.company_id ?? detail?.company?.id ?? detail?.company ?? detail?.company_details?.id ?? ''
const getDetailCategoryId = (detail) => detail?.category_id ?? detail?.category?.id ?? detail?.category ?? detail?.category_details?.id ?? ''
const getDetailSubCategoryId = (detail) =>
  detail?.sub_category_id ?? detail?.sub_category?.id ?? detail?.sub_category ?? detail?.sub_category_details?.id ?? ''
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
  const [error, setError] = useState('')
  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  const [editMode, setEditMode] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')
  const [editForm, setEditForm] = useState({ level_number: '', name: '', signatory_employee_ids: [] })
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [loadingChoices, setLoadingChoices] = useState(false)

  const showAlert = useCallback((message, type) => {
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
  }, [])

  useEffect(() => {
    if (!alert.show) return undefined
    const timeoutId = setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
    return () => clearTimeout(timeoutId)
  }, [alert.show])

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
    setError('')
    try {
      const data = await assetSubCategorySignatoryApi.getDetail(recordId)
      setDetail(data)
      setEditForm(buildEditForm(data))

      const companyId = getDetailCompanyId(data)
      const categoryId = getDetailCategoryId(data)
      if (companyId && categoryId) {
        await loadEmployeeChoices(companyId, categoryId)
      } else {
        setEmployeeOptions([])
      }
    } catch (err) {
      setError(err.message || 'Failed to load signatory layer details.')
    } finally {
      setPageLoading(false)
    }
  }, [buildEditForm, loadEmployeeChoices, recordId])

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

  const employeeDropdownOptions = useMemo(
    () =>
      employeeOptions.map((employee) => ({
        value: String(employee.employee_id),
        label: `${employee.employee_full_name || 'Unnamed Employee'} (${employee.employee_id})${employee.employee_designation_title ? ` - ${employee.employee_designation_title}` : ''}`,
      })),
    [employeeOptions],
  )

  const handleStartEdit = useCallback(() => {
    setEditError('')
    setEditForm(buildEditForm(detail))
    setEditMode(true)
  }, [buildEditForm, detail])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setEditError('')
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

    const subCategoryId = getDetailSubCategoryId(detail) || searchParams.get('sub_category_id')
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
      } else {
        await loadDetail()
      }
      setEditMode(false)
      showAlert('Signatory layer updated successfully.', 'success')
    } catch (err) {
      setEditError(err.message || 'Failed to update signatory layer.')
    } finally {
      setSavingEdit(false)
    }
  }, [buildEditForm, detail, editForm, loadDetail, recordId, searchParams, showAlert])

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

        {alert.show && (
          <Row>
            <Col xl={12}>
              <Alert variant={alert.type} dismissible onClose={() => setAlert((prev) => ({ ...prev, show: false }))}>
                {alert.message}
              </Alert>
            </Col>
          </Row>
        )}

        {error && (
          <Row>
            <Col xl={12}>
              <Alert variant="danger" className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" />
                {error}
              </Alert>
            </Col>
          </Row>
        )}

        {!error && (
          <>
            <Row className="mb-3">
              <Col xl={12}>
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                  <div className="d-flex align-items-center gap-2">
                    <Button variant="outline-secondary" size="sm" onClick={handleBack}>
                      <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                      Back
                    </Button>
                    <h5 className="mb-0">{toText(detail?.name)}</h5>
                  </div>

                  <div className="d-flex align-items-center gap-2">
                    {can.update && !editMode && (
                      <Button variant="warning" size="sm" onClick={handleStartEdit}>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit Layer
                      </Button>
                    )}
                    {can.update && editMode && (
                      <>
                        <Button variant="light" size="sm" onClick={handleCancelEdit} disabled={savingEdit}>
                          Cancel
                        </Button>
                        <Button variant="primary" size="sm" onClick={handleSaveEdit} disabled={savingEdit}>
                          {savingEdit ? (
                            <Spinner animation="border" size="sm" className="me-1" />
                          ) : (
                            <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                          )}
                          Save
                        </Button>
                      </>
                    )}
                    {can.auditView && (
                      <Button variant="soft-secondary" size="sm" onClick={recordHistory.show}>
                        <IconifyIcon icon="solar:history-broken" className="me-1" />
                        History
                      </Button>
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
                          <Col md={4}>
                            <Form.Group>
                              <Form.Label>Company</Form.Label>
                              <Form.Control value={toText(detail?.company_name)} disabled />
                            </Form.Group>
                          </Col>
                          <Col md={4}>
                            <Form.Group>
                              <Form.Label>Category</Form.Label>
                              <Form.Control value={toText(detail?.category_name)} disabled />
                            </Form.Group>
                          </Col>
                          <Col md={4}>
                            <Form.Group>
                              <Form.Label>Sub Category</Form.Label>
                              <Form.Control value={toText(detail?.sub_category_name)} disabled />
                            </Form.Group>
                          </Col>
                          <Col md={12}>
                            <UniversalSearchableDropdown
                              label="Signatory Employees"
                              required
                              options={employeeDropdownOptions}
                              value={editForm.signatory_employee_ids}
                              onChange={(e) =>
                                setEditForm((prev) => ({
                                  ...prev,
                                  signatory_employee_ids: Array.isArray(e.target.value) ? e.target.value.map(String) : [],
                                }))
                              }
                              placeholder={loadingChoices ? 'Loading employees...' : 'Select employees...'}
                              showIcon={false}
                              isMulti
                              disabled={savingEdit || loadingChoices}
                              hideSelectedOption={false}
                            />
                            <Form.Text className="text-muted">
                              Selected: {editForm.signatory_employee_ids.length} employee{editForm.signatory_employee_ids.length !== 1 ? 's' : ''}
                            </Form.Text>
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
                      <Col md={12}>
                        <small className="text-muted d-block">Company</small>
                        <div className="fw-medium mt-1">{toText(detail?.company_name)}</div>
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
          </>
        )}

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
