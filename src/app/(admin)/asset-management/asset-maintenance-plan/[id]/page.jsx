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
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetMaintenancePlanApi } from '../utils/assetMaintenancePlanApi'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const AssetMaintenancePlanDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const planId = params?.id
  const companyQueryId = searchParams.get('company') || ''

  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-maintenance-plan', [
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

  const [plan, setPlan] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [, setError] = useTimedState('')

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    interval_days: '',
    interval_hours: '',
    last_service_date: '',
    last_service_hour_meter: '',
    active: true,
  })
  const [validationError, setValidationError] = useTimedState('')

  // Delete State
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)

  // 6. Live Service Date Warning calculation
  const serviceDateWarning = useMemo(() => {
    if (!formData.last_service_date) return ''
    try {
      const selectedDate = new Date(formData.last_service_date)
      const today = new Date()
      selectedDate.setHours(0, 0, 0, 0)
      today.setHours(0, 0, 0, 0)
    } catch {}
    return ''
  }, [formData.last_service_date])

  const loadData = useCallback(async () => {
    if (!planId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await assetMaintenancePlanApi.getById(planId)
      setPlan(details)
      setFormData({
        name: details?.name || '',
        interval_days: details?.interval_days !== null && details?.interval_days !== undefined ? String(details.interval_days) : '',
        interval_hours: details?.interval_hours !== null && details?.interval_hours !== undefined ? String(details.interval_hours) : '',
        last_service_date: details?.last_service_date || new Date().toISOString().split('T')[0],
        last_service_hour_meter:
          details?.last_service_hour_meter !== null && details?.last_service_hour_meter !== undefined ? String(details.last_service_hour_meter) : '',
        active: details?.active ?? true,
      })
    } catch (err) {
      setError(err?.message || 'Failed to load details.')
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [planId])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    const title = plan?.name ? `${plan.name} - Details - NEXORA` : 'Maintenance Plan Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [plan?.name])

  const handleStartEdit = useCallback(() => {
    if (plan) {
      setFormData({
        name: plan.name || '',
        interval_days: plan.interval_days !== null && plan.interval_days !== undefined ? String(plan.interval_days) : '',
        interval_hours: plan.interval_hours !== null && plan.interval_hours !== undefined ? String(plan.interval_hours) : '',
        last_service_date: plan.last_service_date || new Date().toISOString().split('T')[0],
        last_service_hour_meter:
          plan.last_service_hour_meter !== null && plan.last_service_hour_meter !== undefined ? String(plan.last_service_hour_meter) : '',
        active: plan.active ?? true,
      })
    }
    setEditMode(true)
  }, [plan])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    if (plan) {
      setFormData({
        name: plan.name || '',
        interval_days: plan.interval_days !== null && plan.interval_days !== undefined ? String(plan.interval_days) : '',
        interval_hours: plan.interval_hours !== null && plan.interval_hours !== undefined ? String(plan.interval_hours) : '',
        last_service_date: plan.last_service_date || new Date().toISOString().split('T')[0],
        last_service_hour_meter:
          plan.last_service_hour_meter !== null && plan.last_service_hour_meter !== undefined ? String(plan.last_service_hour_meter) : '',
        active: plan.active ?? true,
      })
    }
  }, [plan])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = useCallback(async () => {
    if (!planId) return

    setValidationError('')

    // 4. Name: Non-empty, max 150 chars
    if (!formData.name.trim() || formData.name.trim().length > 150) {
      setValidationError('Plan name is required and must be ≤ 150 characters.')
      return
    }

    // 1. Interval XOR: Either interval_days OR interval_hours, not both, not neither
    const hasDays = formData.interval_days !== '' && formData.interval_days !== null && formData.interval_days !== undefined
    const hasHours = formData.interval_hours !== '' && formData.interval_hours !== null && formData.interval_hours !== undefined
    if ((hasDays && hasHours) || (!hasDays && !hasHours)) {
      setValidationError('Provide either interval days or interval hours, but not both.')
      return
    }

    // 2. interval_days: Positive integer > 0 (if provided)
    if (hasDays) {
      const daysVal = Number(formData.interval_days)
      if (isNaN(daysVal) || daysVal <= 0 || !Number.isInteger(daysVal)) {
        setValidationError('Must be greater than 0.')
        return
      }
    }

    // 3. interval_hours: Decimal > 0 (if provided)
    if (hasHours) {
      const hoursVal = Number(formData.interval_hours)
      if (isNaN(hoursVal) || hoursVal <= 0) {
        setValidationError('Must be greater than 0.')
        return
      }
    }

    // 6. last_service_date validation
    if (formData.last_service_date) {
      const selectedDate = new Date(formData.last_service_date)
      if (isNaN(selectedDate.getTime())) {
        setValidationError('Invalid date format.')
        return
      }
    }

    // 7. last_service_hour_meter: Valid decimal >= 0 (if provided)
    if (formData.last_service_hour_meter !== '' && formData.last_service_hour_meter !== null && formData.last_service_hour_meter !== undefined) {
      const meterVal = Number(formData.last_service_hour_meter)
      if (isNaN(meterVal) || meterVal < 0) {
        setValidationError('Must be a valid number ≥ 0.')
        return
      }
    }

    setUpdating(true)
    try {
      const payload = {
        name: formData.name.trim(),
        interval_days: hasDays ? parseInt(formData.interval_days, 10) : null,
        interval_hours: hasHours ? parseFloat(formData.interval_hours) : null,
        last_service_date: formData.last_service_date || null,
        last_service_hour_meter: formData.last_service_hour_meter !== '' ? parseFloat(formData.last_service_hour_meter) : null,
        active: Boolean(formData.active),
      }

      const result = await assetMaintenancePlanApi.update(planId, payload)
      setPlan(result)
      showToast('Maintenance plan updated successfully.', 'success')
      setEditMode(false)
    } catch (err) {
      showToast(err.message || 'Failed to update maintenance plan.', 'danger')
      setValidationError(err.message || 'Failed to update.')
    } finally {
      setUpdating(false)
    }
  }, [planId, formData])

  // Handle Delete
  const handleDeleteClick = () => {
    setDeleteError('')
    setShowDeleteModal(true)
  }

  const handleDeleteConfirm = useCallback(async () => {
    if (!planId) return

    setDeleting(true)
    setDeleteError('')
    try {
      await assetMaintenancePlanApi.delete(planId)
      setShowDeleteModal(false)
      showToast('Maintenance plan deleted successfully.', 'success')
      router.push(`/asset-management/asset-maintenance-plan?company=${companyQueryId}`)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete maintenance plan.')
    } finally {
      setDeleting(false)
    }
  }, [planId, companyQueryId, router])

  const identityRows = useMemo(
    () => [
      ['Asset Code', plan?.asset_code, 'code'],
      ['Asset Name', plan?.asset_name],
      ['Plan Name', plan?.name],
      ['Status', plan?.active, 'active_badge'],
    ],
    [plan],
  )

  const detailRows = useMemo(
    () => [
      ['Interval (Days)', plan?.interval_days !== null && plan?.interval_days !== undefined ? `${plan.interval_days} days` : '—'],
      ['Interval (Hours)', plan?.interval_hours !== null && plan?.interval_hours !== undefined ? `${plan.interval_hours} hrs` : '—'],
      ['Last Service Date', plan?.last_service_date, 'date'],
      [
        'Last Service Hour Meter',
        plan?.last_service_hour_meter !== null && plan?.last_service_hour_meter !== undefined
          ? `${Number(plan.last_service_hour_meter).toFixed(3)} hrs`
          : '—',
      ],
      ['Next Due Date', plan?.next_due_date, 'date'],
      ['Next Due Hours', plan?.next_due_hours !== null && plan?.next_due_hours !== undefined ? `${Number(plan.next_due_hours).toFixed(3)} hrs` : '—'],
      ['Status', plan?.status],
    ],
    [plan],
  )

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Maintenance Plan Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-maintenance-plan" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Maintenance Plan Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => router.push(`/asset-management/asset-maintenance-plan?company=${companyQueryId}`)}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
                <h5 className="mb-0">
                  {plan?.asset_name ? `${plan.name} — ${plan.asset_name} (${plan.asset_code})` : plan?.name || 'Maintenance Plan'}
                </h5>
              </div>

              <div className="asset-details-actions d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {can.update && !editMode && (
                  <AppButton variant="warning" size="sm" className="action-btn d-inline-flex align-items-center text-nowrap" onClick={handleStartEdit}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Update Plan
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
                  <AppButton
                    variant="secondary"
                    size="sm"
                    className="action-btn d-inline-flex align-items-center text-nowrap"
                    onClick={recordHistory.show}>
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
                  <h6 className="mb-0">Update Maintenance Plan</h6>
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
                        <Form.Control value={toText(plan?.asset_code)} disabled />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Asset Name</Form.Label>
                        <Form.Control value={toText(plan?.asset_name)} disabled />
                      </Form.Group>
                    </Col>

                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>
                          Maintenance Plan Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="text"
                          value={formData.name}
                          onChange={(e) => handleChange('name', e.target.value)}
                          placeholder="e.g. Komatsu Excavator Service A"
                          required
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Interval (Days)</Form.Label>
                        <Form.Control
                          type="number"
                          step="1"
                          value={formData.interval_days}
                          onChange={(e) => handleChange('interval_days', e.target.value)}
                          placeholder="e.g. 30"
                          disabled={
                            updating || (formData.interval_hours !== '' && formData.interval_hours !== null && formData.interval_hours !== undefined)
                          }
                        />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Interval (Hours)</Form.Label>
                        <Form.Control
                          type="number"
                          step="0.01"
                          value={formData.interval_hours}
                          onChange={(e) => handleChange('interval_hours', e.target.value)}
                          placeholder="e.g. 250.00"
                          disabled={
                            updating || (formData.interval_days !== '' && formData.interval_days !== null && formData.interval_days !== undefined)
                          }
                        />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Last Service Date</Form.Label>
                        <Form.Control
                          type="date"
                          value={formData.last_service_date}
                          onChange={(e) => handleChange('last_service_date', e.target.value)}
                        />
                        {serviceDateWarning && (
                          <div className="text-warning fs-12 mt-1 fw-medium d-flex align-items-center">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                            {serviceDateWarning}
                          </div>
                        )}
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Last Service Hour Meter (hrs)</Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          value={formData.last_service_hour_meter}
                          onChange={(e) => handleChange('last_service_hour_meter', e.target.value)}
                          placeholder="e.g. 1500.00"
                          disabled={updating}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={12}>
                      <Form.Group>
                        <Form.Check
                          type="switch"
                          id="active-plan-switch-edit"
                          label="Active Plan"
                          checked={formData.active}
                          onChange={(e) => handleChange('active', e.target.checked)}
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
            {/* Left Card - Identity */}
            <Col xl={6} className="d-grid gap-3 align-content-start">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Identity & Status</h6>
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
                            ) : type === 'active_badge' ? (
                              <Badge bg={value ? 'success' : 'danger'} className={`bg-opacity-10 text-${value ? 'success' : 'danger'} fw-semibold`}>
                                {value ? 'Active' : 'Inactive'}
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

            {/* Right Card - Service Schedule Details */}
            <Col xl={6} className="d-grid gap-3 align-content-start">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Schedule details</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <tbody>
                      {detailRows.map(([label, value, type]) => (
                        <tr key={label}>
                          <th style={{ width: '38%' }}>{label}</th>
                          <td>{type === 'date' ? (value ? new Date(value).toLocaleDateString('en-GB') : '—') : toText(value)}</td>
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
          title="Delete Maintenance Plan"
          message="Are you sure you want to delete this maintenance plan?"
          itemName={plan ? plan.name : ''}
          submitting={deleting}
          error={deleteError}
        />

        {/* Single Record Audit History Modal */}
        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetMaintenancePlanApi.getHistory(plan?.id)}
          onHide={() => {
            recordHistory.hide()
          }}
          modelName="Asset Maintenance Plan"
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

export default AssetMaintenancePlanDetailsPage
