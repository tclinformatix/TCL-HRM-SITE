'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Col, Row, Badge, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import { raisedRequisitionApi } from '../utils/raisedRequisitionApi'
import CreateRfqModal from '@/app/(admin)/procurement-management/request-for-quotation/components/CreateRfqModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import SmartTableSection from '@/components/table/SmartTableSection'
import StatusBadge from '@/components/ui/StatusBadge'

const DetailCodeLink = ({ href, children, title, className = '' }) => {
  if (!href) {
    return <span className={`text-dark fw-semibold font-monospace ${className}`}>{children || '—'}</span>
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none ${className}`}
      title={title}
    >
      {children || '—'}
    </a>
  )
}

const RaisedRequisitionDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  // Permissions setup
  const { loading: rrPermLoading, can: rrCan } = useModulePermissions('raised-requisitions-for-purchase', ['view', 'create', 'update', 'delete', 'audit-view'])
  const { loading: rfqPermLoading, can: rfqCan } = useModulePermissions('request-for-quotation', ['create'])
  const { loading: poPermLoading, can: poCan } = useModulePermissions('purchase-order', ['create'])

  const permissionsLoading = rrPermLoading || rfqPermLoading || poPermLoading

  const can = useMemo(
    () => ({
      ...rrCan,
      createPo: poCan.create,
    }),
    [rrCan, poCan]
  )

  const canRaiseRfq = rfqCan.create

  // State Management
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)

  const hasSignatories = useMemo(() => {
    const details = record?.signatory_details || {}
    return Object.keys(details).length > 0 && !!details['1']
  }, [record])
  const [editMode, setEditMode] = useState(false)
  const [remarks, setRemarks] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const setModalError = (msg) => { if (msg) showToast(msg, 'danger') }

  // Modals state
  const raiseRfqModal = useModal()

  // Fetch details
  const fetchDetails = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const data = await raisedRequisitionApi.getDetails(id)
      setRecord(data)
      setRemarks(data?.remarks || '')
    } catch (err) {
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])

  const handleRaiseRfqSuccess = useCallback((newRfq) => {
    if (newRfq?.id) {
      router.push(`/procurement-management/request-for-quotation/${newRfq.id}?company_id=${companyId}&from=raised&source_id=${id}`)
    } else {
      fetchDetails()
    }
  }, [router, companyId, fetchDetails, id])

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  // Save changes handler
  const handleSaveRemarksInline = useCallback(
    async () => {
      setSubmitting(true)
      setModalError('')
      try {
        const updated = await raisedRequisitionApi.update(id, { remarks })
        setRecord(updated)
        setEditMode(false)
        showToast('Remarks updated successfully.', 'success')
      } catch (err) {
        setModalError(err.message || 'Failed to update remarks.')
      } finally {
        setSubmitting(false)
      }
    },
    [id, remarks]
  )



  // Helpers
  const formatCurrency = (value) => {
    if (value == null || isNaN(Number(value))) return '—'
    return Number(value).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }

  const getOrderStatusVariant = (statusValue) => {
    if (!statusValue) return '—'
    let variant = 'secondary'
    if (statusValue.includes('PARTIAL')) variant = 'info'
    else if (statusValue.includes('FULLY') || (statusValue.includes('ORDERED') && statusValue !== 'NOT_ORDERED')) variant = 'success'
    return variant
  }

  const getReceiveStatusVariant = (statusValue) => {
    if (!statusValue) return '—'
    let variant = 'secondary'
    if (statusValue.includes('PARTIAL')) variant = 'info'
    else if (statusValue.includes('FULLY') || (statusValue.includes('RECEIVED') && statusValue !== 'NOT_RECEIVED')) variant = 'success'
    return variant
  }

  // Derived editable permissions
  const isEditable = record?.status === 'PENDING'
  const canEdit = can.update && isEditable
  const canDelete = can.delete && isEditable
  const requisitionId = record?.requisition_info?.id
  const projectId =
    record?.requisition_info?.project_code ||
    record?.requisition_info?.project_id ||
    record?.project_code ||
    record?.project_id

  const items = useMemo(() => {
    if (!record) return []
    return record.line_items || []
  }, [record])

  const grandTotal = useMemo(() => {
    return items.reduce((acc, item) => {
      const qty = item.requisition_quantity ?? item.quantity ?? 0
      const rate = item.unit_price ?? item.estimated_rate ?? item.rate ?? 0
      const lineTotal = item.line_total ?? item.total_amount ?? item.amount ?? (qty * rate)
      return acc + Number(lineTotal || 0)
    }, 0)
  }, [items])

  const lineItemColumns = [
    {
      key: 'item_name',
      label: 'Item Name',
      whiteSpace: 'normal',
      render: (_, item) => {
        const itemName = item.item_name || item.requisition_item_name || item.item_info?.item_name || '—'
        return (
          <div className="fw-medium text-dark">
            <div>{itemName}</div>
            <div className="d-flex flex-wrap gap-1 align-items-center mt-1">
              {item.item_type_display && (
                <Badge
                  bg="light"
                  text="dark"
                  className="border fw-normal"
                  style={{
                    fontSize: '9px',
                    padding: '2px 4px',
                  }}
                >
                  {item.item_type_display}
                </Badge>
              )}
              {item.specification && (
                <span className="text-muted small fw-normal ms-1" style={{ fontSize: '10px' }} title="Specification">
                  • Spec: {item.specification}
                </span>
              )}
            </div>
          </div>
        )
      },
    },
    {
      key: 'item_sku',
      label: 'SKU / Code',
      copyable: true,
      render: (_, item) => (
        <span className="font-monospace text-muted">
          {item.item_sku || item.requisition_item_sku || item.item_info?.item_sku || item.item_code || '—'}
        </span>
      ),
    },
    {
      key: 'requisition_quantity',
      label: 'Req. Qty',
      align: 'end',
      width: 120,
      render: (_, item) => {
        const qty = item.requisition_quantity ?? item.quantity ?? 0
        const unitSymbol = item.unit_symbol || item.unit_name || ''
        return (
          <span className="fw-semibold text-dark">
            {qty} {unitSymbol && <span className="text-muted small fw-normal">({unitSymbol})</span>}
          </span>
        )
      },
    },
    {
      key: 'unit_price',
      label: 'Est. Rate',
      align: 'end',
      width: 130,
      render: (_, item) => <span className="text-muted">{formatCurrency(item.unit_price ?? item.estimated_rate ?? item.rate ?? 0)}</span>,
    },
    {
      key: 'line_total',
      label: 'Total Amount',
      align: 'end',
      width: 130,
      render: (_, item) => {
        const qty = item.requisition_quantity ?? item.quantity ?? 0
        const rate = item.unit_price ?? item.estimated_rate ?? item.rate ?? 0
        const lineTotal = item.line_total ?? item.total_amount ?? item.amount ?? (qty * rate)
        return <span className="fw-semibold text-dark">{formatCurrency(lineTotal)}</span>
      },
    },
    {
      key: 'order_status',
      label: 'Order Status',
      align: 'center',
      width: 150,
      render: (_, item) => (
        <>
          <span className="fw-semibold text-dark d-block mb-1">{item.ordered_quantity ?? 0}</span>
          <StatusBadge value={item.order_status} status_display={item.order_status_display} variant={getOrderStatusVariant(item.order_status)}/>
        </>
      ),
    },
    {
      key: 'receive_status',
      label: 'Receive Status',
      align: 'center',
      width: 150,
      render: (_, item) => (
        <>
          <span className="fw-semibold text-dark d-block mb-1">{item.received_quantity ?? 0}</span>
          <StatusBadge value={item.receive_status} status_display={item.receive_status_display} variant={getReceiveStatusVariant(item.receive_status)}/>
        </>
      ),
    },
    {
      key: 'remarks',
      label: 'Remarks',
      whiteSpace: 'normal',
      render: (_, item) => (
        <span className="text-muted text-wrap d-block" style={{ maxWidth: '200px' }}>
          {item.requisition_remarks || item.remarks || '—'}
        </span>
      ),
    },
  ]

  const lineItemFooterCells = items.length > 0 ? [
    {
      colSpan: 5,
      content: 'Grand Total',
      align: 'end',
      className: 'fw-semibold',
    },
    {
      content: formatCurrency(grandTotal),
      align: 'end',
      className: 'text-dark font-monospace fw-semibold',
    },
    {
      colSpan: 3,
      content: '',
    },
  ] : null

  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Raised Requisition Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="raised-requisitions-for-purchase" requiredAction="view">
      <>
        {/* Title area */}
        <PageTitle title="Raised Requisition Details" />

        <DetailsPageHeader
          record={record}
          can={can}
          api={raisedRequisitionApi}
          id={id}
          modelName="Raised Requisition"
          title={
            <div className="d-flex align-items-center gap-2">
              <span className="font-monospace">{record?.raise_no || 'Raised Requisition'}</span>
            </div>
          }
          subTitle={record?.requisition_info?.project_name ? `Project: ${record.requisition_info.project_name}` : ''}
          onBack={() => {
            const fromPage = searchParams.get('from')
            if (fromPage === 'approved-requisitions') {
              router.push(`/requisition-management/approved-requisitions?company=${companyId}`)
            } else {
              router.push(`/procurement-management/raised-requisitions-for-purchase?company_id=${companyId}`)
            }
          }}
          isEditing={editMode}
          setIsEditing={setEditMode}
          canUpdate={canEdit}
          submitting={submitting}
          onSubmitEdit={handleSaveRemarksInline}
          confirmSave={true}
          saveConfirmMessage="Are you sure you want to save the changes made to the Raised Requisition details?"
          onCancelEdit={() => {
            setEditMode(false)
            setRemarks(record?.remarks || '')
          }}
          canDelete={canDelete}
          deleteItemName={record?.requisition_no_display}
          deleteMessage="Are you sure you want to permanently delete this raised requisition record?"
          deleteTitle="Delete Raised Requisition"
          onDeleteSuccess={() => {
            router.push(`/procurement-management/raised-requisitions-for-purchase?company_id=${companyId}`)
          }}
          extraActions={
            <>
              {canRaiseRfq && record?.can_raise_for_rfq && record?.status === 'PENDING' && (
                <AppButton
                  variant="primary"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={raiseRfqModal.show}
                >
                  <IconifyIcon icon="solar:document-add-broken" className="fs-16" />
                  <span>Raise RFQ</span>
                </AppButton>
              )}
              {can.createPo && (
                <AppButton
                  variant="success"
                  size="sm"
                  icon="solar:document-add-broken"
                  onClick={() => {
                    const reqLabel = record?.requisition_no_display || record?.requisition_no || ''
                    router.push(
                      `/procurement-management/purchase-order?company_id=${companyId}&create=true&mode=from_raised_po&source_id=${id}&source_label=${encodeURIComponent(reqLabel)}`
                    )
                  }}
                >
                  <span>Create Purchase Order</span>
                </AppButton>
              )}
            </>
          }
        />

        {record && (
          <Row className="gy-3">
            {/* Overview Card */}
            <Col lg={12}>
              <DetailsCard
                title="Overview"
                isEditing={editMode}
                editContent={
                  <Row className="gy-3">
                    <DetailsFormField label="Requisition No" xl={3} lg={4} sm={6}>
                      <div className="pt-1.5">
                        <DetailCodeLink
                          href={requisitionId ? `/requisition-management/requisition-details/${requisitionId}?from=raised` : ''}
                          title="Click to view Requisition Details"
                          className="requisition-no-link"
                        >
                          {record.requisition_no_display || '—'}
                        </DetailCodeLink>
                      </div>
                    </DetailsFormField>

                    <DetailsFormField label="Project Code" xl={3} lg={4} sm={6}>
                      <div className="pt-1.5">
                        <DetailCodeLink
                          href={projectId ? `/project-management/project/${projectId}` : ''}
                          title="Click to view Project Details"
                        >
                          {record.requisition_info?.project_code || '—'}
                        </DetailCodeLink>
                      </div>
                    </DetailsFormField>

                    <DetailsFormField label="Project Name" xl={3} lg={4} sm={6}>
                      <div className="pt-1.5 text-dark fw-medium">{record.requisition_info?.project_name || '—'}</div>
                    </DetailsFormField>

                    <DetailsFormField label="Created By" xl={3} lg={4} sm={6}>
                      <div className="pt-1.5 text-dark fw-medium">
                        {record.created_by_name || '—'}
                        {record.created_by && <small className="text-muted ms-1 font-monospace">({record.created_by})</small>}
                      </div>
                    </DetailsFormField>

                    <DetailsFormField label="Created At" xl={3} lg={4} sm={6}>
                      <div className="pt-1.5 text-dark fw-medium font-monospace">
                        {record.created_at
                          ? new Date(record.created_at).toLocaleString('en-GB')
                          : '—'}
                      </div>
                    </DetailsFormField>

                    <DetailsFormField label="Remarks" xl={12} lg={12} sm={12}>
                      <Form.Control
                        as="textarea"
                        rows={4}
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Enter remarks here..."
                        disabled={submitting}
                      />
                    </DetailsFormField>
                  </Row>
                }
              >
                <DetailsField label="Requisition No">
                  <DetailCodeLink
                    href={requisitionId ? `/requisition-management/requisition-details/${requisitionId}?from=raised` : ''}
                    title="Click to view Requisition Details"
                    className="requisition-no-link"
                  >
                    {record.requisition_no_display || '—'}
                  </DetailCodeLink>
                </DetailsField>
                <DetailsField label="Project Name" value={record.requisition_info?.project_name} />
                <DetailsField label="Project Code">
                  <DetailCodeLink
                    href={projectId ? `/project-management/project/${projectId}` : ''}
                    title="Click to view Project Details"
                  >
                    {record.requisition_info?.project_code || '—'}
                  </DetailCodeLink>
                </DetailsField>
                <DetailsField label="Created By">
                  <span className="text-dark fw-medium">
                    {record.created_by_name || '—'}
                    {record.created_by && <small className="text-muted ms-1 font-monospace">({record.created_by})</small>}
                  </span>
                </DetailsField>
                <DetailsField label="Created At" value={record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : '—'} fontMonospace />
                <DetailsField label="Remarks" xl={12} lg={12} sm={12}>
                  <p className="text-dark fw-medium bg-light p-3 rounded mb-0 border text-break" style={{ whiteSpace: 'pre-wrap' }}>
                    {record.remarks || <span className="text-muted italic">No remarks provided.</span>}
                  </p>
                </DetailsField>
              </DetailsCard>
            </Col>



            {/* Line Items Card */}
            <Col xs={12}>
              <SmartTableSection
                data={items}
                columns={lineItemColumns}
                actions={[]}
                company={record.company || record.company_id || companyId || 'details'}
                label="Raised Line Items"
                titleIcon="solar:checklist-minimalistic-broken"
                showSerial
                bordered
                footerCells={lineItemFooterCells}
                emptyText="No line items raised for this purchase requisition."
              />
            </Col>

            {/* Signatories panel */}
            {hasSignatories && (
              <Col xs={12}>
                <SignatoryCard
                  signatory_details={record.signatory_details ?? {}}
                  signatory_history={record.signatory_history ?? {}}
                  objectId={record.id}
                  modelName="requisitionraisedforpo"
                  status={record.status}
                  uiPermissions={{
                    ...can,
                    canApprove: true,
                    canReject: true,
                    canSubmit: true,
                  }}
                  onActionSuccess={fetchDetails}
                />
              </Col>
            )}
          </Row>
        )}




        <CreateRfqModal
          show={raiseRfqModal.open}
          onHide={raiseRfqModal.hide}
          companyId={companyId}
          prefilledRequisitionId={record?.id}
          onSuccess={handleRaiseRfqSuccess}
        />
      </>
    </PageAccessGuard>
  )
}

export default RaisedRequisitionDetailsPage
