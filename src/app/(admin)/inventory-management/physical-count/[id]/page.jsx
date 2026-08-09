'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Badge, Modal, Form, Spinner } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import TableView from '@/components/table/TableView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { physicalCountApi } from '../../stock-adjustment/utils/physicalCountApi'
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
  const { loading: permissionsLoading, can } = useModulePermissions('physical-count', [
    'view', 'create', 'update', 'audit-view', 'audit-view-model'
  ])

  // Custom permission mapping since page has a specific view state condition
  const customCan = useMemo(() => ({
    ...can,
    canGenerate: can.create,
  }), [can])

  // Modals state
  const [showSnapshotConfirm, setShowSnapshotConfirm] = useState(false)
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [selectedLine, setSelectedLine] = useState(null)
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()

  const handleStartLineHistory = (line) => {
    setSelectedLine(line)
    lineHistoryModal.show()
  }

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
          const utils = await physicalCountApi.getUtils(details.company)
          setCostCenters(utils?.cost_center || [])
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

    const todayStr = new Date().toISOString().split('T')[0]
    if (adjustmentDate > todayStr) {
      showToast('Adjustment Date cannot be in the future.', 'warning')
      return
    }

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

  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'line_no',
      label: 'Line No',
      align: 'center',
      width: '80px',
      render: (val) => <span className="font-monospace text-muted">{val}</span>
    },
    {
      key: 'item_name',
      label: 'Item Details',
      render: (_, line) => (
        <>
          <div className="fw-semibold text-dark fs-12">{line.item_name || '—'}</div>
          <small className="text-muted font-monospace fs-10">{line.item_sku || '—'}</small>
        </>
      ),
    },
    {
      key: 'system_quantity',
      label: 'System Qty',
      align: 'end',
      width: '120px',
      render: (val) => (
        <span className="font-monospace text-dark">
          {val !== null && val !== undefined ? formatAmount(val) : '—'}
        </span>
      ),
    },
    {
      key: 'counted_quantity',
      label: 'Counted Qty',
      align: 'end',
      width: '120px',
      render: (val) => <span className="font-monospace text-dark">{formatAmount(val)}</span>,
    },
    {
      key: 'variance',
      label: 'Variance',
      align: 'end',
      width: '120px',
      render: (val) => {
        const varianceVal = Number(val || 0)
        let varianceClass = 'text-muted'
        let varianceSign = ''
        if (varianceVal < 0) {
          varianceClass = 'text-danger fw-semibold'
        } else if (varianceVal > 0) {
          varianceClass = 'text-success fw-semibold'
          varianceSign = '+'
        }
        return (
          <span className={`font-monospace ${varianceClass}`}>
            {val !== null && val !== undefined ? `${varianceSign}${formatAmount(val)}` : '—'}
          </span>
        )
      },
    },
    {
      key: 'remarks',
      label: 'Remarks',
      render: (val) => <span className="text-muted text-wrap fs-12" style={{ wordBreak: 'break-word', whiteSpace: 'normal', minWidth: '150px' }}>{val || '—'}</span>,
    },
  ], [formatAmount])

  const actions = useMemo(() => {
    const actList = []
    if (can.auditView) {
      actList.push({
        key: 'history',
        label: 'View Line History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: handleStartLineHistory,
      })
    }
    return actList
  }, [can.auditView])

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

  const isDraft = details?.status === 'DRAFT'
  const isCounted = details?.status === 'COUNTED'
  const isAdjusted = details?.status === 'ADJUSTED'

  return (
    <PageAccessGuard featureName="physical-count" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Physical Count Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details…'}
      >
        <PageTitle title="Physical Count Details" />

      <DetailsPageHeader
        record={details}
        can={can}
        api={physicalCountApi}
        modelName="Physical Count"
        subTitle={details?.warehouse_name ? `Warehouse: ${details.warehouse_name}` : ''}
        onBack={handleBack}
        isEditing={false}
        extraActions={
          <>
            {!isAdjusted && can.update && (
              <AppButton
                variant="outline-primary"
                size="sm"
                icon="solar:camera-broken"
                onClick={() => setShowSnapshotConfirm(true)}
                disabled={submitting}
              >
                Take Snapshot
              </AppButton>
            )}
            {isCounted && customCan.canGenerate && (
              <AppButton
                variant="success"
                size="sm"
                icon="solar:document-text-broken"
                onClick={() => setShowGenerateModal(true)}
                disabled={submitting}
              >
                Generate Adjustment
              </AppButton>
            )}
          </>
        }
      />

      <Row className="gy-3">
        <Col xs={12}>
          <div className="d-flex flex-column gap-3">
            {/* Spec Card */}
            <DetailsCard title="Overview Specification" isEditing={false}>
              <DetailsField label="Count Number" value={details?.count_no} fontMonospace />
              <DetailsField label="Status">
                {getStatusBadge(details?.status, details?.status_display)}
              </DetailsField>
              <DetailsField label="Warehouse">
                <a
                  href={`/inventory-management/warehouse-management/${details?.warehouse}?company=${details?.company || searchParams.get('company') || ''}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark"
                  style={{ whiteSpace: 'normal' }}
                  title="Click to view Warehouse Details"
                >
                  {details?.warehouse_name || '—'}
                  <span className="font-monospace text-primary">{details?.warehouse_code || '—'}</span>
                </a>
              </DetailsField>
              <DetailsField label="Count Date" value={details?.count_date ? new Date(details.count_date).toLocaleDateString('en-GB') : '—'} fontMonospace />
              <DetailsField label="Counted By">
                <span className="text-dark fs-13 fw-semibold">
                  {details?.counted_by?.counted_by_name || '—'}
                  {details?.counted_by?.counted_by_employee_id && (
                    <small className="text-muted ms-1 font-monospace">({details.counted_by.counted_by_employee_id})</small>
                  )}
                </span>
              </DetailsField>
              <DetailsField label="Created By">
                <span className="text-dark fs-13 fw-semibold">
                  {details?.created_by?.created_by_name || '—'}
                  {details?.created_by?.created_by_employee_id && (
                    <small className="text-muted ms-1 font-monospace">({details.created_by.created_by_employee_id})</small>
                  )}
                  <small className="d-block text-muted fw-normal font-monospace">
                    {details?.created_by?.created_at ? new Date(details.created_by.created_at).toLocaleString('en-GB') : '—'}
                  </small>
                </span>
              </DetailsField>
              <DetailsField label="Updated By">
                <span className="text-dark fs-13 fw-semibold">
                  {details?.updated_by?.updated_by_name || '—'}
                  {details?.updated_by?.updated_by_employee_id && (
                    <small className="text-muted ms-1 font-monospace">({details.updated_by.updated_by_employee_id})</small>
                  )}
                  <small className="d-block text-muted fw-normal font-monospace">
                    {details?.updated_by?.updated_at ? new Date(details.updated_by.updated_at).toLocaleString('en-GB') : '—'}
                  </small>
                </span>
              </DetailsField>
              <DetailsField label="Remarks" xl={6} lg={6} sm={12}>
                <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.remarks || '—'}</span>
              </DetailsField>
            </DetailsCard>

            {/* Line Items Card */}
            <Card className="border mb-3">
              <CardHeader className="py-2 bg-light border-bottom">
                <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:box-minimalistic-broken" className="text-primary fs-18" />
                    <h6 className="mb-0 fs-13 fw-bold text-dark">Count Line Items</h6>
                    <span className="badge bg-primary-subtle text-primary rounded-pill px-2 py-1 fs-10 fw-semibold align-middle">
                      {details?.line_items?.length || 0} {(details?.line_items?.length || 0) === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                  <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
                    <ModelHistoryButton
                      show={can.auditViewModel}
                      onClick={lineModelHistoryModal.show}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardBody className="p-0">
                <TableView
                  data={details?.line_items || []}
                  columns={columns}
                  actions={actions}
                  loading={false}
                  emptyText="No line items found."
                  showSerial={false}
                />
              </CardBody>
            </Card>
          </div>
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
                  <UniversalDatePicker
                    type="date"
                    value={adjustmentDate}
                    onChange={(e) => setAdjustmentDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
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


      <RecordHistoryModal
        show={lineHistoryModal.open}
        onHide={() => {
          lineHistoryModal.hide()
          setSelectedLine(null)
        }}
        fetchData={() => physicalCountApi.getLineHistory(selectedLine?.id)}
        modelName={selectedLine ? `Line Item: ${selectedLine.item_name || ''}` : ''}
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={physicalCountApi.getLineModelHistory}
        modelName="Physical Count Line Items"
      />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default PhysicalCountDetailPage
