'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Card, CardBody, CardHeader, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetWorkLogApi } from '../utils/assetWorkLogApi'
import { assetMeterReadingApi } from '@/app/(admin)/asset-management/asset-meter-reading/utils/assetMeterReadingApi'
import { assetFuelLogApi } from '@/app/(admin)/asset-management/asset-fuel-log/utils/assetFuelLogApi'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const AssetWorkLogDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const logId = params?.id
  const companyQueryId = searchParams.get('company') || ''

  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-work-log', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const can = useMemo(
    () => ({
      view: hasPermission('view'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const [log, setLog] = useState(null)
  const [meterDetails, setMeterDetails] = useState(null)
  const [fuelDetails, setFuelDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useTimedState('')

  // Dropdown options loaded dynamically from utils for edit mode
  const [projects, setProjects] = useState([])
  const [costCenters, setCostCenters] = useState([])
  const [operators, setOperators] = useState([])

  // Form State
  const [formData, setFormData] = useState({
    work_date: '',
    start_time: '',
    end_time: '',
    start_meter: '',
    end_meter: '',
    project: '',
    cost_center: '',
    operator: '',
    work_description: '',
    remarks: '',
  })
  const [validationError, setValidationError] = useTimedState('')

  // Delete State
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async () => {
    if (!logId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await assetWorkLogApi.getById(logId)
      setLog(details)
      setFormData({
        work_date: details?.work_date || '',
        start_time: details?.start_time || '',
        end_time: details?.end_time || '',
        start_meter: String(details?.start_meter || ''),
        end_meter: String(details?.end_meter || ''),
        project: details?.project ? String(details.project) : '',
        cost_center: details?.cost_center ? String(details.cost_center) : '',
        operator: details?.operator ? String(details.operator) : '',
        work_description: details?.work_description || '',
        remarks: details?.remarks || '',
      })

      // Fetch referenced records details
      if (details?.asset_meter_reading) {
        try {
          const mData = await assetMeterReadingApi.getById(details.asset_meter_reading)
          setMeterDetails(mData)
        } catch (err) {
          console.error('Failed to load referenced meter details', err)
        }
      } else {
        setMeterDetails(null)
      }

      if (details?.asset_fuel_reading) {
        try {
          const fData = await assetFuelLogApi.getById(details.asset_fuel_reading)
          setFuelDetails(fData)
        } catch (err) {
          console.error('Failed to load referenced fuel details', err)
        }
      } else {
        setFuelDetails(null)
      }

      // Fetch dynamic lookup drop-downs from utils
      if (companyQueryId) {
        const utils = await assetWorkLogApi.getUtils(companyQueryId)
        setProjects(utils.projects || [])
        setCostCenters(utils.cost_centers || [])
        setOperators(utils.operators || [])
      }
    } catch (err) {
      setError(err?.message || 'Failed to load details.')
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [logId, companyQueryId])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    const title = log?.asset_code ? `Work Log Details - ${log.asset_code} - NEXORA` : 'Work Log Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [log?.asset_code])

  const handleStartEdit = useCallback(() => {
    if (log) {
      setFormData({
        work_date: log.work_date || '',
        start_time: log.start_time || '',
        end_time: log.end_time || '',
        start_meter: String(log.start_meter || ''),
        end_meter: String(log.end_meter || ''),
        project: log.project ? String(log.project) : '',
        cost_center: log.cost_center ? String(log.cost_center) : '',
        operator: log.operator ? String(log.operator) : '',
        work_description: log.work_description || '',
        remarks: log.remarks || '',
      })
    }
    setEditMode(true)
  }, [log])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    if (log) {
      setFormData({
        work_date: log.work_date || '',
        start_time: log.start_time || '',
        end_time: log.end_time || '',
        start_meter: String(log.start_meter || ''),
        end_meter: String(log.end_meter || ''),
        project: log.project ? String(log.project) : '',
        cost_center: log.cost_center ? String(log.cost_center) : '',
        operator: log.operator ? String(log.operator) : '',
        work_description: log.work_description || '',
        remarks: log.remarks || '',
      })
    }
  }, [log])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = useCallback(async () => {
    if (!logId) return

    setValidationError('')

    if (!formData.work_date) {
      setValidationError('Work Date is required.')
      return
    }

    if (!formData.start_time) {
      setValidationError('Start Time is required.')
      return
    }

    if (!formData.end_time) {
      setValidationError('End Time is required.')
      return
    }

    const startNum = Number(formData.start_meter)
    if (isNaN(startNum) || formData.start_meter === '') {
      setValidationError('A valid numeric Start Meter is required.')
      return
    }

    const endNum = Number(formData.end_meter)
    if (isNaN(endNum) || formData.end_meter === '') {
      setValidationError('A valid numeric End Meter is required.')
      return
    }

    if (endNum < startNum) {
      setValidationError('End Meter cannot be less than Start Meter.')
      return
    }

    if (!formData.work_description.trim()) {
      setValidationError('Work Description is required.')
      return
    }

    setUpdating(true)
    try {
      const payload = {
        work_date: formData.work_date,
        start_time: formData.start_time,
        end_time: formData.end_time,
        start_meter: startNum,
        end_meter: endNum,
        project: formData.project ? String(formData.project) : null,
        cost_center: formData.cost_center ? String(formData.cost_center) : null,
        operator: formData.operator ? String(formData.operator) : null,
        work_description: formData.work_description.trim(),
        remarks: formData.remarks.trim(),
      }

      const result = await assetWorkLogApi.update(logId, payload)
      setLog(result)
      showToast('Work log updated successfully.', 'success')
      setEditMode(false)
    } catch (err) {
      showToast(err.message || 'Failed to update work log.', 'danger')
      setValidationError(err.message || 'Failed to update.')
    } finally {
      setUpdating(false)
    }
  }, [logId, formData])

  // Handle Delete
  const handleDeleteClick = () => {
    setDeleteError('')
    setShowDeleteModal(true)
  }

  const handleDeleteConfirm = useCallback(async () => {
    if (!logId) return

    setDeleting(true)
    setDeleteError('')
    try {
      await assetWorkLogApi.delete(logId)
      setShowDeleteModal(false)
      showToast('Work log deleted successfully.', 'success')
      router.push(`/asset-management/asset-work-log?company=${companyQueryId}`)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete work log.')
    } finally {
      setDeleting(false)
    }
  }, [logId, companyQueryId, router])

  const projectDropdownOptions = useMemo(
    () => projects.map((item) => ({ value: String(item.project_code), label: item.project_name })),
    [projects],
  )

  const costCenterDropdownOptions = useMemo(
    () => costCenters.map((item) => ({ value: String(item.id), label: item.cost_center_name })),
    [costCenters],
  )

  const operatorDropdownOptions = useMemo(
    () => operators.map((item) => ({ value: String(item.id), label: item.operator_name || `Operator ID: ${item.id}` })),
    [operators],
  )

  const identityRows = useMemo(
    () => [
      ['Asset Code', log?.asset_code, 'code'],
      ['Asset Name', log?.asset_name],
      ['Work Date', log?.work_date, 'date'],
      ['Start Time', log?.start_time],
      ['End Time', log?.end_time],
      ['Start Meter', log?.start_meter, 'value'],
      ['End Meter', log?.end_meter, 'value'],
    ],
    [log],
  )

  const assignmentRows = useMemo(
    () => [
      ['Run Hours', log?.run_hours, 'run_hours'],
      ['Project', log?.project_name],
      ['Cost Center', log?.cost_center_name],
      ['Operator', log?.operator_name],
      ['Work Description', log?.work_description],
      ['Remarks', log?.remarks],
      ['Meter Reading Ref ID', log?.asset_meter_reading],
      ['Fuel Reading Ref ID', log?.asset_fuel_reading],
    ],
    [log],
  )

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent subName="Asset Management" title="Work Log Details" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
    )
  }

  return (
    <PageAccessGuard featureName="asset-work-log" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Work Log Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => router.push(`/asset-management/asset-work-log?company=${companyQueryId}`)}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
                <h5 className="mb-0">
                  {log?.asset_name ? `${log.asset_name} (${log.asset_code})` : (log?.asset_code || 'Work Log')}
                </h5>
              </div>

              <div className="asset-details-actions d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {can.update && !editMode && (
                  <AppButton variant="warning" size="sm" className="action-btn d-inline-flex align-items-center text-nowrap" onClick={handleStartEdit}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Update Work Log
                  </AppButton>
                )}

                {can.delete && !editMode && (
                  <AppButton variant="danger" size="sm" className="action-btn d-inline-flex align-items-center text-nowrap" onClick={handleDeleteClick}>
                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                    Delete
                  </AppButton>
                )}

                {can.update && editMode && (
                  <>
                    <AppButton variant="light" size="sm" className="action-btn text-nowrap" onClick={handleCancelEdit} disabled={updating}>
                      Cancel
                    </AppButton>
                    <AppButton
                      variant="primary"
                      size="sm"
                      className="action-btn d-inline-flex align-items-center text-nowrap"
                      onClick={handleSave}
                      disabled={updating}>
                      {updating ? (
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
                    </AppButton>
                  </>
                )}

                {!editMode && can.auditView && (
                  <AppButton variant="secondary" size="sm" className="action-btn d-inline-flex align-items-center text-nowrap" onClick={recordHistory.show}>
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    View History
                  </AppButton>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {editMode ? (
          <Row className="mb-3">
            <Col xl={12}>
              <Card>
                <CardHeader className="py-2 d-flex align-items-center justify-content-between">
                  <h6 className="mb-0">Update Work Log Entry</h6>
                  <small className="text-muted">Asset is read-only.</small>
                </CardHeader>
                <CardBody>
                  {validationError && (
                    <Alert variant="danger" className="mb-3">
                      <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                      {validationError}
                    </Alert>
                  )}

                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Asset Code</Form.Label>
                        <Form.Control value={toText(log?.asset_code)} disabled />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Asset Name</Form.Label>
                        <Form.Control value={toText(log?.asset_name)} disabled />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          Work Date <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="date"
                          max={new Date().toISOString().split('T')[0]}
                          value={formData.work_date}
                          onChange={(e) => handleChange('work_date', e.target.value)}
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          Start Time <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="time"
                          step="1"
                          value={formData.start_time}
                          onChange={(e) => handleChange('start_time', e.target.value)}
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          End Time <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="time"
                          step="1"
                          value={formData.end_time}
                          onChange={(e) => handleChange('end_time', e.target.value)}
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          Start Meter <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          value={formData.start_meter}
                          onChange={(e) => handleChange('start_meter', e.target.value)}
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          End Meter <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          value={formData.end_meter}
                          onChange={(e) => handleChange('end_meter', e.target.value)}
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={4}>
                      <UniversalSearchableDropdown
                        label="Project"
                        options={projectDropdownOptions}
                        value={formData.project}
                        onChange={(e) => handleChange('project', e.target.value)}
                        placeholder="Select project..."
                        showIcon={false}
                        disabled={updating}
                      />
                    </Col>

                    <Col md={4}>
                      <UniversalSearchableDropdown
                        label="Cost Center"
                        options={costCenterDropdownOptions}
                        value={formData.cost_center}
                        onChange={(e) => handleChange('cost_center', e.target.value)}
                        placeholder="Select cost center..."
                        showIcon={false}
                        disabled={updating}
                      />
                    </Col>

                    <Col md={4}>
                      <UniversalSearchableDropdown
                        label="Operator"
                        options={operatorDropdownOptions}
                        value={formData.operator}
                        onChange={(e) => handleChange('operator', e.target.value)}
                        placeholder="Select operator..."
                        showIcon={false}
                        disabled={updating}
                      />
                    </Col>

                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>
                          Work Description <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          value={formData.work_description}
                          onChange={(e) => handleChange('work_description', e.target.value)}
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Remarks</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          value={formData.remarks}
                          onChange={(e) => handleChange('remarks', e.target.value)}
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>
          </Row>
        ) : (
          <>
            <Row className="mb-3 g-3">
            {/* Left Card - Identity & Meter */}
            <Col xl={6} className="d-grid gap-3 align-content-start">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Identity & Meters</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <tbody>
                      {identityRows.map(([label, value, type]) => (
                        <tr key={label}>
                          <th style={{ width: '38%' }}>{label}</th>
                          <td>
                            {type === 'code' ? (
                              <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
                                {toText(value)}
                              </Badge>
                            ) : type === 'date' ? (
                              value ? new Date(value).toLocaleDateString('en-GB') : '—'
                            ) : type === 'value' ? (
                              <span className="text-dark font-monospace">
                                {value ? Number(value).toFixed(3) : '—'}
                              </span>
                            ) : (
                              toText(value)
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>
            </Col>

            {/* Right Card - Assignments & Work */}
            <Col xl={6} className="d-grid gap-3 align-content-start">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Assignments & Notes</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <tbody>
                      {assignmentRows.map(([label, value, type]) => (
                        <tr key={label}>
                          <th style={{ width: '38%' }}>{label}</th>
                          <td>
                            {type === 'run_hours' ? (
                              <span className="text-primary fw-bold font-monospace fs-15">
                                {value ? Number(value).toFixed(3) : '—'}
                              </span>
                            ) : (
                              toText(value)
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>
            </Col>
          </Row>
        
          {(meterDetails || fuelDetails) && (
            <Row className="mb-3 g-3">
              {meterDetails && (
                <Col xl={6}>
                  <Card className="h-100">
                    <CardHeader className="py-2 d-flex align-items-center justify-content-between">
                      <h6 className="mb-0 text-primary d-flex align-items-center gap-1">
                        <IconifyIcon icon="solar:meter-broken" />
                        Linked Meter Reading
                      </h6>
                      <Badge bg="info" className="bg-opacity-10 text-info fw-normal font-monospace">
                        ID: {log?.asset_meter_reading}
                      </Badge>
                    </CardHeader>
                    <CardBody>
                      <Table size="sm" className="mb-0 table-borderless">
                        <tbody>
                          <tr>
                            <th style={{ width: '40%' }}>Meter Type</th>
                            <td>{toText(meterDetails.meter_type === 'HOUR_METER' ? 'Hour Meter' : meterDetails.meter_type === 'ODOMETER' ? 'Odometer' : meterDetails.meter_type)}</td>
                          </tr>
                          <tr>
                            <th>Reading Value</th>
                            <td className="font-monospace fw-bold text-success">{meterDetails.reading_value ? Number(meterDetails.reading_value).toFixed(3) : '—'}</td>
                          </tr>
                          {meterDetails.source_note && (
                            <tr>
                              <th>Source Note</th>
                              <td>{toText(meterDetails.source_note)}</td>
                            </tr>
                          )}
                        </tbody>
                      </Table>
                    </CardBody>
                  </Card>
                </Col>
              )}

              {fuelDetails && (
                <Col xl={6}>
                  <Card className="h-100">
                    <CardHeader className="py-2 d-flex align-items-center justify-content-between">
                      <h6 className="mb-0 text-warning d-flex align-items-center gap-1">
                        <IconifyIcon icon="solar:gas-station-broken" />
                        Linked Fuel Log
                      </h6>
                      <Badge bg="warning" className="bg-opacity-10 text-warning fw-normal font-monospace">
                        ID: {log?.asset_fuel_reading}
                      </Badge>
                    </CardHeader>
                    <CardBody>
                      <Table size="sm" className="mb-0 table-borderless">
                        <tbody>
                          <tr>
                            <th style={{ width: '40%' }}>Fuel Date</th>
                            <td>{fuelDetails.fuel_date ? new Date(fuelDetails.fuel_date).toLocaleDateString('en-GB') : '—'}</td>
                          </tr>
                          <tr>
                            <th>Fuel Type</th>
                            <td>{toText(fuelDetails.fuel_type)}</td>
                          </tr>
                          <tr>
                            <th>Quantity</th>
                            <td className="font-monospace fw-bold text-primary">{fuelDetails.quantity} {fuelDetails.unit}</td>
                          </tr>
                          {fuelDetails.rate_per_unit && (
                            <tr>
                              <th>Rate per Unit</th>
                              <td>{Number(fuelDetails.rate_per_unit).toFixed(2)}</td>
                            </tr>
                          )}
                          {(fuelDetails.supplier_name || fuelDetails.supplier) && (
                            <tr>
                              <th>Supplier</th>
                              <td>{toText(fuelDetails.supplier_name || fuelDetails.supplier)}</td>
                            </tr>
                          )}
                          {fuelDetails.slip_no && (
                            <tr>
                              <th>Slip No</th>
                              <td>{toText(fuelDetails.slip_no)}</td>
                            </tr>
                          )}
                          {fuelDetails.notes && (
                            <tr>
                              <th>Notes</th>
                              <td>{toText(fuelDetails.notes)}</td>
                            </tr>
                          )}
                        </tbody>
                      </Table>
                    </CardBody>
                  </Card>
                </Col>
              )}
            </Row>
          )}
          </>
        )}

        {/* Delete Confirmation Modal */}
        <DeleteConfirmModal
          show={showDeleteModal}
          onHide={() => {
            setShowDeleteModal(false)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Work Log"
          message="Are you sure you want to delete this asset work log entry?"
          itemName={log ? `Work entry for ${log.asset_code} on ${log.work_date}` : ''}
          submitting={deleting}
          error={deleteError}
        />

        {/* Single Record Audit History Modal */}
        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetWorkLogApi.getHistory(log?.id)}
          onHide={() => {
            recordHistory.hide()
          }}
          modelName="Asset Work Log"
        />

        <style jsx global>{`
          .asset-details-actions {
            white-space: nowrap;
          }

          .asset-details-actions .action-btn {
            flex: 0 0 auto;
          }

          @media (max-width: 575.98px) {
            .asset-details-actions {
              width: 100%;
              flex-direction: column;
              align-items: stretch;
              justify-content: flex-start;
              gap: 0.5rem;
              overflow-x: visible;
            }

            .asset-details-actions .action-btn {
              width: 100%;
              justify-content: center;
              flex: 0 0 auto;
            }
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default AssetWorkLogDetailsPage
