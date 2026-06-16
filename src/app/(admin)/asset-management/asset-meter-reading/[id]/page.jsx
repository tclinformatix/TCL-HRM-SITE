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
import { assetMeterReadingApi } from '../utils/assetMeterReadingApi'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const formatDateTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('en-GB')
}

const METER_TYPE_OPTIONS = [
  { value: 'HOUR_METER', label: 'Hour Meter' },
  { value: 'ODOMETER', label: 'Odometer' },
]

const AssetMeterReadingDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const readingId = params?.id
  const companyQueryId = searchParams.get('company') || ''

  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-meter-reading', [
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

  const [reading, setReading] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useTimedState('')
  
  // Form State
  const [formData, setFormData] = useState({
    meter_type: 'HOUR_METER',
    reading_value: '',
    source_note: '',
  })
  const [validationError, setValidationError] = useTimedState('')

  // Delete State
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async () => {
    if (!readingId) return

    setPageLoading(true)
    setError('')
    try {
      // Get Reading Details
      const details = await assetMeterReadingApi.getById(readingId)
      setReading(details)
      setFormData({
        meter_type: details?.meter_type || 'HOUR_METER',
        reading_value: String(details?.reading_value || ''),
        source_note: details?.source_note || '',
      })
    } catch (err) {
      setError(err?.message || 'Failed to load details.')
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [readingId])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    const title = reading?.asset_code ? `Reading Details - ${reading.asset_code} - NEXORA` : 'Reading Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [reading?.asset_code])

  const handleStartEdit = useCallback(() => {
    if (reading) {
      setFormData({
        meter_type: reading.meter_type || 'HOUR_METER',
        reading_value: String(reading.reading_value || ''),
        source_note: reading.source_note || '',
      })
    }
    setEditMode(true)
  }, [reading])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    if (reading) {
      setFormData({
        meter_type: reading.meter_type || 'HOUR_METER',
        reading_value: String(reading.reading_value || ''),
        source_note: reading.source_note || '',
      })
    }
  }, [reading])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = useCallback(async () => {
    if (!readingId) return

    setValidationError('')

    if (!formData.meter_type) {
      setValidationError('Meter Type is required.')
      return
    }

    const valueNum = Number(formData.reading_value)
    if (isNaN(valueNum) || formData.reading_value === '') {
      setValidationError('A valid numeric Reading Value is required.')
      return
    }

    if (valueNum < 0) {
      setValidationError('Reading Value cannot be negative.')
      return
    }

    setUpdating(true)
    try {
      const payload = {
        meter_type: formData.meter_type,
        reading_value: valueNum,
        source_note: formData.source_note.trim(),
      }

      const result = await assetMeterReadingApi.update(readingId, payload)
      setReading(result)
      showToast('Meter reading updated successfully.', 'success')
      setEditMode(false)
    } catch (err) {
      showToast(err.message || 'Failed to update meter reading.', 'danger')
      setValidationError(err.message || 'Failed to update.')
    } finally {
      setUpdating(false)
    }
  }, [readingId, formData])

  // Handle Delete
  const handleDeleteClick = () => {
    setDeleteError('')
    setShowDeleteModal(true)
  }

  const handleDeleteConfirm = useCallback(async () => {
    if (!readingId) return

    setDeleting(true)
    setDeleteError('')
    try {
      await assetMeterReadingApi.delete(readingId)
      setShowDeleteModal(false)
      showToast('Meter reading deleted successfully.', 'success')
      router.push(`/asset-management/asset-meter-reading?company=${companyQueryId}`)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete meter reading.')
    } finally {
      setDeleting(false)
    }
  }, [readingId, companyQueryId, router])

  const meterTypeDisplay = useMemo(() => {
    if (!reading?.meter_type) return '—'
    const found = METER_TYPE_OPTIONS.find((opt) => opt.value === reading.meter_type)
    return found ? found.label : reading.meter_type
  }, [reading?.meter_type])

  const identityRows = useMemo(
    () => [
      ['Asset Code', reading?.asset_code, 'code'],
      ['Asset Name', reading?.asset_name],
    ],
    [reading],
  )

  const meterLogRows = useMemo(
    () => [
      ['Meter Type', reading?.meter_type, 'badge'],
      ['Reading Value', reading?.reading_value, 'value'],
      ['Reading At', reading?.reading_at, 'date'],
      ['Source Note', reading?.source_note],
    ],
    [reading],
  )

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent subName="Asset Management" title="Meter Reading Details" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
    )
  }

  return (
    <PageAccessGuard featureName="asset-meter-reading" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Meter Reading Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => router.push(`/asset-management/asset-meter-reading?company=${companyQueryId}`)}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
                <h5 className="mb-0">
                  {reading?.asset_name ? `${reading.asset_name} (${reading.asset_code})` : (reading?.asset_code || 'Meter Reading')}
                </h5>
              </div>

              <div className="asset-details-actions d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {can.update && !editMode && (
                  <AppButton variant="warning" size="sm" className="action-btn d-inline-flex align-items-center text-nowrap" onClick={handleStartEdit}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Update Meter Reading
                  </AppButton>
                )}

                {can.delete && !editMode && reading?.can_delete === true && (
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
                    History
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
                  <h6 className="mb-0">Update Meter Reading</h6>
                  <small className="text-muted">Asset identification fields are read-only.</small>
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
                        <Form.Control value={toText(reading?.asset_code)} disabled />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Asset Name</Form.Label>
                        <Form.Control value={toText(reading?.asset_name)} disabled />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Meter Type"
                        required
                        options={METER_TYPE_OPTIONS}
                        value={formData.meter_type}
                        onChange={(e) => handleChange('meter_type', e.target.value)}
                        placeholder="Select meter type..."
                        showIcon={false}
                        disabled={updating}
                      />
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          Reading Value <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0"
                          value={formData.reading_value}
                          onChange={(e) => handleChange('reading_value', e.target.value)}
                          placeholder="e.g. 3.987"
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Source Note</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={3}
                          value={formData.source_note}
                          onChange={(e) => handleChange('source_note', e.target.value)}
                          placeholder="Enter source notes..."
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
            {/* Identity Card */}
            <Col xl={6} className="d-grid gap-3 align-content-start">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Identity</h6>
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

            {/* Specification Card */}
            <Col xl={6} className="d-grid gap-3 align-content-start">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Meter Log Details</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <tbody>
                      {meterLogRows.map(([label, value, type]) => (
                        <tr key={label}>
                          <th style={{ width: '38%' }}>{label}</th>
                          <td>
                            {type === 'badge' ? (
                              <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                                {meterTypeDisplay}
                              </Badge>
                            ) : type === 'value' ? (
                              <span className="text-dark fw-bold font-monospace">
                                {value ? Number(value).toFixed(3) : '—'}
                              </span>
                            ) : type === 'date' ? (
                              formatDateTime(value)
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
          title="Delete Meter Reading"
          message="Are you sure you want to delete this asset meter reading?"
          itemName={reading ? `Reading: ${reading.reading_value} for ${reading.asset_code}` : ''}
          submitting={deleting}
          error={deleteError}
        />

        {/* Single Record Audit History Modal */}
        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetMeterReadingApi.getHistory(reading?.id)}
          onHide={() => {
            recordHistory.hide()
          }}
          modelName="Asset Meter Reading"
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

export default AssetMeterReadingDetailsPage
