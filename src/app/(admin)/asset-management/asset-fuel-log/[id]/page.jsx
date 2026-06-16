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
import { assetFuelLogApi } from '../utils/assetFuelLogApi'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const FUEL_TYPE_OPTIONS = [
  { value: 'GASOLINE_PETROL', label: 'Gasoline / Petrol' },
  { value: 'DIESEL', label: 'Diesel' },
  { value: 'KEROSINE', label: 'Kerosene' },
  { value: 'LPG', label: 'Liquid Petroleum Gas (LPG)' },
  { value: 'CNG', label: 'Compressed Natural Gas (CNG)' },
  { value: 'BIODIESEL', label: 'Bio-Diesel' },
  { value: 'HYDROGEN', label: 'Hydrogen Fuel' },
  { value: 'COAL', label: 'Coal' },
  { value: 'WOOD', label: 'Wood' },
  { value: 'ELECTRICITY', label: 'Electricity' },
]

const FUEL_UNIT_OPTIONS = [
  { value: 'LTR', label: 'Ltr' },
  { value: 'GAL', label: 'Gallons' },
  { value: 'BBL', label: 'Barrels (BBL)' },
  { value: 'CFT', label: 'CFT' },
  { value: 'KG', label: 'Kilograms (KG)' },
  { value: 'KWH', label: 'KWh' },
]

const AssetFuelLogDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const logId = params?.id
  const companyQueryId = searchParams.get('company') || ''

  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-fuel-log', [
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
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useTimedState('')

  // Form State
  const [formData, setFormData] = useState({
    fuel_date: '',
    fuel_type: 'GASOLINE_PETROL',
    quantity: '',
    unit: 'LTR',
    rate_per_unit: '',
    slip_no: '',
    notes: '',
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
      const details = await assetFuelLogApi.getById(logId)
      setLog(details)
      setFormData({
        fuel_date: details?.fuel_date || '',
        fuel_type: details?.fuel_type || 'GASOLINE_PETROL',
        quantity: String(details?.quantity || ''),
        unit: details?.unit || 'LTR',
        rate_per_unit: String(details?.rate_per_unit || ''),
        slip_no: details?.slip_no || '',
        notes: details?.notes || '',
      })
    } catch (err) {
      setError(err?.message || 'Failed to load details.')
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [logId])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    const title = log?.asset_code ? `Fuel Log Details - ${log.asset_code} - NEXORA` : 'Fuel Log Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [log?.asset_code])

  const handleStartEdit = useCallback(() => {
    if (log) {
      setFormData({
        fuel_date: log.fuel_date || '',
        fuel_type: log.fuel_type || 'GASOLINE_PETROL',
        quantity: String(log.quantity || ''),
        unit: log.unit || 'LTR',
        rate_per_unit: String(log.rate_per_unit || ''),
        slip_no: log.slip_no || '',
        notes: log.notes || '',
      })
    }
    setEditMode(true)
  }, [log])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    if (log) {
      setFormData({
        fuel_date: log.fuel_date || '',
        fuel_type: log.fuel_type || 'GASOLINE_PETROL',
        quantity: String(log.quantity || ''),
        unit: log.unit || 'LTR',
        rate_per_unit: String(log.rate_per_unit || ''),
        slip_no: log.slip_no || '',
        notes: log.notes || '',
      })
    }
  }, [log])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = useCallback(async () => {
    if (!logId) return

    setValidationError('')

    if (!formData.fuel_date) {
      setValidationError('Fuel Date is required.')
      return
    }

    if (!formData.fuel_type) {
      setValidationError('Fuel Type is required.')
      return
    }

    const qtyNum = Number(formData.quantity)
    if (isNaN(qtyNum) || formData.quantity === '') {
      setValidationError('A valid numeric Quantity is required.')
      return
    }
    if (qtyNum <= 0) {
      setValidationError('Quantity must be greater than zero.')
      return
    }

    if (!formData.unit) {
      setValidationError('Unit is required.')
      return
    }

    const rateNum = Number(formData.rate_per_unit)
    if (isNaN(rateNum) || formData.rate_per_unit === '') {
      setValidationError('A valid numeric Rate Per Unit is required.')
      return
    }
    if (rateNum <= 0) {
      setValidationError('Rate Per Unit must be greater than zero.')
      return
    }

    if (!formData.slip_no.trim()) {
      setValidationError('Slip No is required.')
      return
    }

    setUpdating(true)
    try {
      const payload = {
        fuel_date: formData.fuel_date,
        fuel_type: formData.fuel_type,
        quantity: qtyNum,
        unit: formData.unit,
        rate_per_unit: rateNum,
        slip_no: formData.slip_no.trim(),
        notes: formData.notes.trim(),
      }

      const result = await assetFuelLogApi.update(logId, payload)
      setLog(result)
      showToast('Fuel log updated successfully.', 'success')
      setEditMode(false)
    } catch (err) {
      showToast(err.message || 'Failed to update fuel log.', 'danger')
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
      await assetFuelLogApi.delete(logId)
      setShowDeleteModal(false)
      showToast('Fuel log deleted successfully.', 'success')
      router.push(`/asset-management/asset-fuel-log?company=${companyQueryId}`)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete fuel log.')
    } finally {
      setDeleting(false)
    }
  }, [logId, companyQueryId, router])

  const fuelTypeDisplay = useMemo(() => {
    if (!log?.fuel_type) return '—'
    const found = FUEL_TYPE_OPTIONS.find((opt) => opt.value === log.fuel_type)
    return found ? found.label : log.fuel_type
  }, [log?.fuel_type])

  const fuelUnitDisplay = useMemo(() => {
    if (!log?.unit) return '—'
    const found = FUEL_UNIT_OPTIONS.find((opt) => opt.value === log.unit)
    return found ? found.label : log.unit
  }, [log?.unit])

  const identityRows = useMemo(
    () => [
      ['Asset Code', log?.asset_code, 'code'],
      ['Asset Name', log?.asset_name],
      ['Slip No', log?.slip_no],
      ['Fuel Date', log?.fuel_date, 'date'],
    ],
    [log],
  )

  const detailRows = useMemo(
    () => [
      ['Fuel Type', log?.fuel_type, 'badge'],
      ['Quantity', log?.quantity, 'value'],
      ['Unit', fuelUnitDisplay],
      ['Rate Per Unit', log?.rate_per_unit, 'currency'],
      ['Total Cost', log?.total_cost, 'total_cost'],
      ['Supplier', log?.supplier],
      ['Notes', log?.notes],
    ],
    [log, fuelUnitDisplay],
  )

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent subName="Asset Management" title="Fuel Log Details" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
    )
  }

  return (
    <PageAccessGuard featureName="asset-fuel-log" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Fuel Log Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => router.push(`/asset-management/asset-fuel-log?company=${companyQueryId}`)}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
                <h5 className="mb-0">
                  {log?.asset_name ? `${log.asset_name} (${log.asset_code})` : (log?.asset_code || 'Fuel Log')}
                </h5>
              </div>

              <div className="asset-details-actions d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {can.update && !editMode && (
                  <AppButton variant="warning" size="sm" className="action-btn d-inline-flex align-items-center text-nowrap" onClick={handleStartEdit}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Update Fuel Log
                  </AppButton>
                )}

                {can.delete && !editMode && log?.can_delete === true && (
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
                  <h6 className="mb-0">Update Fuel Log Entry</h6>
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
                          Fuel Date <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="date"
                          max={new Date().toISOString().split('T')[0]}
                          value={formData.fuel_date}
                          onChange={(e) => handleChange('fuel_date', e.target.value)}
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Fuel Type"
                        required
                        options={FUEL_TYPE_OPTIONS}
                        value={formData.fuel_type}
                        onChange={(e) => handleChange('fuel_type', e.target.value)}
                        placeholder="Select fuel type..."
                        showIcon={false}
                        disabled={updating}
                      />
                    </Col>

                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Unit"
                        required
                        options={FUEL_UNIT_OPTIONS}
                        value={formData.unit}
                        onChange={(e) => handleChange('unit', e.target.value)}
                        placeholder="Select unit..."
                        showIcon={false}
                        disabled={updating}
                      />
                    </Col>

                    <Col md={4}>
                      <Form.Group>
                        <Form.Label>
                          Quantity <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0.001"
                          value={formData.quantity}
                          onChange={(e) => handleChange('quantity', e.target.value)}
                          placeholder="e.g. 12"
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={4}>
                      <Form.Group>
                        <Form.Label>
                          Rate Per Unit <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0.001"
                          value={formData.rate_per_unit}
                          onChange={(e) => handleChange('rate_per_unit', e.target.value)}
                          placeholder="e.g. 2.54"
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={4}>
                      <Form.Group>
                        <Form.Label>
                          Slip No <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="text"
                          value={formData.slip_no}
                          onChange={(e) => handleChange('slip_no', e.target.value)}
                          placeholder="e.g. 123"
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Notes</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={3}
                          value={formData.notes}
                          onChange={(e) => handleChange('notes', e.target.value)}
                          placeholder="Enter remarks..."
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
          <Row className="mb-3 g-3">
            {/* Left Card - Identity & Slip */}
            <Col xl={6} className="d-grid gap-3 align-content-start">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Identity & Slip</h6>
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

            {/* Right Card - Fuel details */}
            <Col xl={6} className="d-grid gap-3 align-content-start">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Fuel Details</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <tbody>
                      {detailRows.map(([label, value, type]) => (
                        <tr key={label}>
                          <th style={{ width: '38%' }}>{label}</th>
                          <td>
                            {type === 'badge' ? (
                              <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                                {fuelTypeDisplay}
                              </Badge>
                            ) : type === 'value' ? (
                              <span className="text-dark fw-semibold font-monospace">
                                {value ? Number(value).toFixed(3) : '—'}
                              </span>
                            ) : type === 'currency' ? (
                              <span className="text-dark font-monospace">
                                {value ? Number(value).toFixed(3) : '—'}
                              </span>
                            ) : type === 'total_cost' ? (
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
        )}

        {/* Delete Confirmation Modal */}
        <DeleteConfirmModal
          show={showDeleteModal}
          onHide={() => {
            setShowDeleteModal(false)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Fuel Log"
          message="Are you sure you want to delete this asset fuel log entry?"
          itemName={log ? `Slip ${log.slip_no} for ${log.asset_code}` : ''}
          submitting={deleting}
          error={deleteError}
        />

        {/* Single Record Audit History Modal */}
        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetFuelLogApi.getHistory(log?.id)}
          onHide={() => {
            recordHistory.hide()
          }}
          modelName="Asset Fuel Log"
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

export default AssetFuelLogDetailsPage
