'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, CardBody, Col, Row, Table, Badge, Modal, Form, Spinner } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DetailsPageHeader from '@/components/DetailsPageHeader'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { physicalCountApi } from '../../stock-adjustment/utils/physicalCountApi'
import { stockAdjustmentApi } from '../../stock-adjustment/utils/stockAdjustmentApi'
import { formatNumber } from '@/utils/numberFormatter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'

const PhysicalCountDetailPage = () => {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const countId = params?.id

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState(null)

  // Cost Centers list for the generation modal
  const [costCenters, setCostCenters] = useState([])
  const [costCentersLoaded, setCostCentersLoaded] = useState(false)

  // Permission settings
  const { loading: permissionsLoading, hasPermission, isSuperUser } = useBulkPagePermissions({
    'physical-count': ['view', 'create', 'update', 'delete', 'audit-view'],
    'stock-adjustment': ['create'], // Permission to generate/create stock adjustments
  })

  const can = useMemo(() => ({
    view: hasPermission('physical-count', 'view'),
    create: hasPermission('physical-count', 'create'),
    update: hasPermission('physical-count', 'update'),
    delete: hasPermission('physical-count', 'delete'),
    auditView: hasPermission('physical-count', 'audit-view'),
    canGenerate: hasPermission('stock-adjustment', 'create'),
  }), [hasPermission])

  // Modals state
  const [showSnapshotConfirm, setShowSnapshotConfirm] = useState(false)
  const [showGenerateModal, setShowGenerateModal] = useState(false)

  // Generate modal form inputs
  const [selectedCostCenter, setSelectedCostCenter] = useState('')
  const [adjustmentDate, setAdjustmentDate] = useState(() => new Date().toISOString().split('T')[0])

  const fetchDetails = useCallback(async () => {
    if (!countId) return
    setPageLoading(true)
    try {
      const res = await physicalCountApi.getDetails(countId)
      setDetails(res?.data || res)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to fetch details.', 'danger')
      }
    } finally {
      setPageLoading(false)
    }
  }, [countId])

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  // Load Cost Centers when the generate modal is shown and they aren't loaded yet
  useEffect(() => {
    if (showGenerateModal && details?.company && !costCentersLoaded) {
      ;(async () => {
        try {
          const utils = await stockAdjustmentApi.getUtils(details.company)
          setCostCenters(utils?.cost_centers || [])
          setCostCentersLoaded(true)
        } catch (err) {
          showToast(err.message || 'Failed to load Cost Centers.', 'danger')
        }
      })()
    }
  }, [showGenerateModal, details?.company, costCentersLoaded])

  const costCenterOptions = useOpt(costCenters, 'id', 'cost_center_name')

  const handleBack = useCallback(() => {
    const fallbackCompany = searchParams.get('company') || details?.company || ''
    router.push(`/inventory-management/stock-adjustment?tab=physical-count&company=${fallbackCompany}`)
  }, [router, details, searchParams])

  const handleSnapshotConfirm = async () => {
    setSubmitting(true)
    try {
      await physicalCountApi.takeSnapshot(countId)
      showToast('System quantities snapshotted successfully.', 'success')
      setShowSnapshotConfirm(false)
      fetchDetails()
    } catch (err) {
      showToast(err.message || 'Failed to take snapshot.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGenerateAdjustment = async (e) => {
    e.preventDefault()

    setSubmitting(true)
    try {
      const payload = {
        cost_center_id: selectedCostCenter || undefined,
        adjustment_date: adjustmentDate || undefined,
      }
      const res = await physicalCountApi.generateAdjustment(countId, payload)
      showToast(res.message || 'Stock Adjustment generated successfully.', 'success')
      setShowGenerateModal(false)

      const spawnedId = res?.data?.id || res?.id
      if (spawnedId) {
        router.push(`/inventory-management/stock-adjustment/${spawnedId}?company=${details.company}`)
      } else {
        fetchDetails()
      }
    } catch (err) {
      showToast(err.message || 'Failed to generate Stock Adjustment.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const formatAmount = (value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }

  const getStatusBadge = (statusValue, displayValue) => {
    let bgVariant = 'secondary'
    if (statusValue === 'DRAFT') {
      bgVariant = 'light text-dark border'
    } else if (statusValue === 'COUNTED') {
      bgVariant = 'primary'
    } else if (statusValue === 'ADJUSTED') {
      bgVariant = 'success'
    }
    return <Badge bg={bgVariant} className="fw-semibold">{displayValue || statusValue}</Badge>
  }

  if (apiError) {
    if (apiError.status === 404) {
      return <NotFound />
    }
    if (apiError.status === 500) {
      return (
        <ErrorPage
          error={apiError}
          reset={() => {
            setApiError(null)
            window.location.reload()
          }}
        />
      )
    }
  }

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Physical Count Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details…'}
      />
    )
  }

  const isDraft = details?.status === 'DRAFT'
  const isCounted = details?.status === 'COUNTED'
  const isAdjusted = details?.status === 'ADJUSTED'

  return (
    <PageAccessGuard featureName="physical-count" requiredAction="view">
      <PageTitle title="Physical Count Details" />

      <DetailsPageHeader
        title={details?.count_no || 'Physical Count Details'}
        subTitle={details?.warehouse_name ? `Warehouse: ${details.warehouse_name}` : ''}
        onBack={handleBack}
        isEditing={false}
        canUpdate={false}
        canDelete={false}
        canHistory={can.auditView}
        showHistory={true}
        historyFetchData={() => physicalCountApi.getHistory(countId)}
        historyModelName={`Physical Count: ${details?.count_no || ''}`}
        extraActions={
          <>
            {isDraft && can.update && (
              <AppButton
                variant="outline-primary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={() => setShowSnapshotConfirm(true)}
                disabled={submitting}
              >
                <IconifyIcon icon="solar:camera-broken" className="fs-16" />
                <span>Take Snapshot</span>
              </AppButton>
            )}
            {isCounted && can.canGenerate && (
              <AppButton
                variant="success"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={() => setShowGenerateModal(true)}
                disabled={submitting}
              >
                <IconifyIcon icon="solar:document-text-broken" className="fs-16" />
                <span>Generate Adjustment</span>
              </AppButton>
            )}
          </>
        }
      />

      <Row className="gy-3">
        {/* Info Column */}
        <Col xl={4} lg={5}>
          <Card className="h-100">
            <CardBody>
              <h5 className="card-title mb-3 fs-14 fw-semibold text-dark">Information</h5>
              <div className="table-responsive">
                <Table className="table-sm table-borderless align-middle mb-0 small">
                  <tbody>
                    <tr>
                      <td className="text-muted py-1.5" style={{ width: '40%' }}>Count Date</td>
                      <td className="text-dark fw-semibold py-1.5">
                        {details?.count_date ? new Date(details.count_date).toLocaleDateString('en-GB') : '—'}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-muted py-1.5">Status</td>
                      <td className="py-1.5">{getStatusBadge(details?.status, details?.status_display)}</td>
                    </tr>
                    <tr>
                      <td className="text-muted py-1.5">Counted By</td>
                      <td className="text-dark py-1.5">{details?.counted_by || '—'}</td>
                    </tr>
                    <tr>
                      <td className="text-muted py-1.5">Remarks</td>
                      <td className="text-dark py-1.5 text-wrap" style={{ wordBreak: 'break-word' }}>
                        {details?.remarks || '—'}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-muted py-1.5">Created At</td>
                      <td className="text-dark py-1.5 font-monospace">
                        {details?.created_at ? new Date(details.created_at).toLocaleString('en-GB') : '—'}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-muted py-1.5">Created By</td>
                      <td className="text-dark py-1.5">{details?.created_by || '—'}</td>
                    </tr>
                  </tbody>
                </Table>
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Lines Column */}
        <Col xl={8} lg={7}>
          <Card className="h-100">
            <CardBody className="p-0">
              <div className="p-3 border-bottom d-flex align-items-center justify-content-between">
                <h5 className="mb-0 fs-14 fw-semibold text-dark">Count Line Items</h5>
                <Badge bg="light" className="text-muted border">
                  {details?.line_items?.length || 0} items
                </Badge>
              </div>
              <div className="table-responsive" style={{ maxHeight: '450px' }}>
                <Table className="align-middle mb-0" hover size="sm">
                  <thead className="bg-light position-sticky top-0 text-muted fs-11 uppercase" style={{ zIndex: 1 }}>
                    <tr>
                      <th className="ps-3 text-center py-2" style={{ width: '80px' }}>Line No</th>
                      <th className="py-2">Item Details</th>
                      <th className="text-end py-2" style={{ width: '120px' }}>System Qty</th>
                      <th className="text-end py-2" style={{ width: '120px' }}>Counted Qty</th>
                      <th className="text-end py-2" style={{ width: '120px' }}>Variance</th>
                      <th className="ps-3 py-2">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details?.line_items && details.line_items.length > 0 ? (
                      details.line_items.map((line) => {
                        const varianceVal = Number(line.variance || 0)
                        let varianceClass = 'text-muted'
                        let varianceSign = ''
                        if (varianceVal < 0) {
                          varianceClass = 'text-danger fw-semibold'
                        } else if (varianceVal > 0) {
                          varianceClass = 'text-success fw-semibold'
                          varianceSign = '+'
                        }

                        return (
                          <tr key={line.id}>
                            <td className="text-center font-monospace text-muted ps-3 py-2">{line.line_no}</td>
                            <td className="py-2">
                              <div className="fw-semibold text-dark">{line.item_name || '—'}</div>
                              <small className="text-muted font-monospace">{line.item_sku || '—'}</small>
                            </td>
                            <td className="text-end font-monospace py-2">
                              {line.system_quantity !== null && line.system_quantity !== undefined
                                ? formatAmount(line.system_quantity)
                                : '—'}
                            </td>
                            <td className="text-end font-monospace py-2">{formatAmount(line.counted_quantity)}</td>
                            <td className={`text-end font-monospace py-2 ${varianceClass}`}>
                              {line.variance !== null && line.variance !== undefined
                                ? `${varianceSign}${formatAmount(line.variance)}`
                                : '—'}
                            </td>
                            <td className="ps-3 text-muted text-wrap py-2 small" style={{ wordBreak: 'break-word' }}>
                              {line.remarks || '—'}
                            </td>
                          </tr>
                        )
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="text-center py-4 text-muted fs-13">
                          No line items found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Snapshot Confirmation Modal */}
      <ActionConfirmModal
        show={showSnapshotConfirm}
        onHide={() => setShowSnapshotConfirm(false)}
        onConfirm={handleSnapshotConfirm}
        actionName="Take Snapshot"
        variant="primary"
        message="Are you sure you want to take a snapshot of system quantities? This will update the system quantity and recalculate variances for all items."
        submitting={submitting}
      />

      {/* Generate Adjustment Custom Modal */}
      <Modal show={showGenerateModal} onHide={() => !submitting && setShowGenerateModal(false)} centered size="md" backdrop="static">
        <Form onSubmit={handleGenerateAdjustment}>
          <Modal.Header closeButton={!submitting} className="border-bottom py-2.5">
            <Modal.Title className="fs-16 fw-semibold">Generate Stock Adjustment</Modal.Title>
          </Modal.Header>
          <Modal.Body className="p-3">
            <p className="text-muted fs-13 mb-3">
              This action will spawn a draft Stock Adjustment representing the variances computed in this Physical Count sheet.
            </p>
            <Row className="gy-3">
              <Col md={12}>
                <UniversalSearchableDropdown
                  options={costCenterOptions}
                  value={selectedCostCenter}
                  onChange={(e) => setSelectedCostCenter(e.target.value)}
                  label="Cost Center"
                  placeholder="Select Cost Center (Optional)"
                  showIcon={false}
                />
              </Col>
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="fs-12 text-muted mb-1">Adjustment Date <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    type="date"
                    value={adjustmentDate}
                    onChange={(e) => setAdjustmentDate(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="py-2.5">
            <AppButton variant="outline-secondary" size="sm" onClick={() => setShowGenerateModal(false)} disabled={submitting}>
              Cancel
            </AppButton>
            <AppButton variant="success" size="sm" type="submit" disabled={submitting}>
              {submitting ? 'Generating...' : 'Generate'}
            </AppButton>
          </Modal.Footer>
        </Form>
      </Modal>
    </PageAccessGuard>
  )
}

export default PhysicalCountDetailPage
