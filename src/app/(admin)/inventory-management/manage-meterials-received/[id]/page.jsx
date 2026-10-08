'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import useModulePermissions from '@/hooks/useModulePermissions'
import { grnApi } from '../utils/grnApi'
import { showToast } from '@/utils/toast'
import { GrnLineItemsSection } from '../components/GrnLineItemsSection'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/ui/StatusBadge'
import MaterialIssueConsumptionPanel from '@/components/views/MaterialIssueConsumptionPanel'
import VoucherLink from '@/components/ui/VoucherLink'

const GrnDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const grnId = params?.id

  const { loading: permissionsLoading, can } = useModulePermissions('manage-meterials-received', [
    'view', 'update', 'delete', 'audit-view', 'submit', 'reverse', 'export'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)


  // Options arrays for edit dropdowns

  const [warehouses, setWarehouses] = useState([])
  const [currencies, setCurrencies] = useState([])

  // Edit form states
  const [formData, setFormData] = useState({
    challan_no: '',
    receive_date: '',
    warehouse_id: '',
    transport_cost_currency_id: '',
    transport_cost_exchange_rate: '',
    remarks: '',
  })
  const loadDropdownOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const utils = await grnApi.getUtils(companyId)
      setWarehouses(Array.isArray(utils?.warehouse) ? utils.warehouse : [])
      setCurrencies(Array.isArray(utils?.currency) ? utils.currency : [])
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    }
  }, [])

  const loadDetails = useCallback(async () => {
    if (!grnId) return
    setPageLoading(true)
    try {
      const response = await grnApi.getDetails(grnId)
      const data = response?.data || response
      setDetails(data)

      // Initialize form data
      setFormData({
        challan_no: data?.challan_no || '',
        receive_date: data?.receive_date || '',
        warehouse_id: data?.warehouse || '',
        transport_cost_currency_id: data?.transport_cost_currency_id || data?.transport_cost_currency || '',
        transport_cost_exchange_rate: data?.transport_cost_exchange_rate ? Number(data.transport_cost_exchange_rate).toFixed(3) : '1.000',
        remarks: data?.remarks || '',
      })

      const compId = searchParams.get('company')
      if (compId) {
        await loadDropdownOptions(compId)
      }
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load Materials Received details.', 'danger')
      }
    } finally {
      setPageLoading(false)
    }
  }, [grnId, searchParams, loadDropdownOptions])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = searchParams.get('company') || ''
    router.push(`/inventory-management/manage-meterials-received?company=${defaultCompany}`)
  }

  const handleDeleteSuccess = useCallback(() => {
    showToast('Materials Received (GRN) deleted successfully.', 'success')
    const defaultCompany = searchParams.get('company') || ''
    router.push(`/inventory-management/manage-meterials-received?company=${defaultCompany}`)
  }, [router, searchParams])

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        challan_no: details.challan_no || '',
        receive_date: details.receive_date || '',
        warehouse_id: details.warehouse || '',
        transport_cost_currency_id: details.transport_cost_currency_id || details.transport_cost_currency || '',
        transport_cost_exchange_rate: details.transport_cost_exchange_rate ? Number(details.transport_cost_exchange_rate).toFixed(3) : '1.000',
        remarks: details.remarks || '',
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    const isGeneralReceipt = details?.source_type === 'REQUISITION_GENERAL'
    const challanRequired = !isGeneralReceipt && !isEmployeeSettled
    if ((challanRequired && !formData.challan_no.trim()) || !formData.receive_date || !formData.warehouse_id) {
      showToast(
        challanRequired
          ? 'Challan No, Receive Date and Warehouse are required.'
          : 'Receive Date and Warehouse are required.',
        'warning'
      )
      return
    }

    setSubmitting(true)
    try {
      const patchData = {
        challan_no: formData.challan_no.trim() || null,
        receive_date: formData.receive_date,
        warehouse_id: formData.warehouse_id,
        transport_cost_currency_id: formData.transport_cost_currency_id ? Number(formData.transport_cost_currency_id) : null,
        transport_cost_exchange_rate: formData.transport_cost_exchange_rate ? String(Number(formData.transport_cost_exchange_rate).toFixed(3)) : '1.000',
        remarks: formData.remarks ? formData.remarks.trim() : null,
      }

      await grnApi.update(grnId, patchData)
      showToast('Materials Received record updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const warehouseOptions = useMemo(() => {
    return warehouses.map((w) => ({
      value: w.id,
      label: `${w.code || ''} - ${w.name || ''}`,
    }))
  }, [warehouses])

  const currencyOptions = useMemo(() => {
    return currencies.map((cur) => ({
      value: cur.id,
      label: `${cur.code} - ${cur.name}`,
    }))
  }, [currencies])

  const displayCurrency = useMemo(() => {
    if (!details?.transport_cost_currency) return '—'
    if (typeof details.transport_cost_currency === 'object') {
      return details.transport_cost_currency.code || details.transport_cost_currency.name || '—'
    }
    const found = currencies.find((c) => String(c.id) === String(details.transport_cost_currency))
    if (found) return found.code
    return details.transport_cost_currency
  }, [details?.transport_cost_currency, currencies])

  const isDraft = details?.status === 'DRAFT'
  // An employee-paid purchase has no header challan: one receipt covers all its
  // shops, and each line keeps its own shop's challan.
  const isEmployeeSettled = details?.settlement_mode === 'EMPLOYEE'
  const shopChallans = details?.challans || []

  return (
    <PageAccessGuard featureName="manage-meterials-received" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Materials Received Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title={isEditing ? 'Edit Materials Received' : 'Materials Received Details'} />

      <DetailsPageHeader
        record={details}
        title={details?.grn_no || 'Materials Received'}
        can={can}
        api={grnApi}
        modelName="Received Material"
        signatoryModelName="goodsreceiptnote"
        subTitle={
          isEmployeeSettled
            ? [
              details?.settlement_employee_name ? `Purchased by: ${details.settlement_employee_name}` : null,
              shopChallans.length
                ? `${shopChallans.length} shop bill${shopChallans.length === 1 ? '' : 's'}`
                : null,
            ].filter(Boolean).join(' · ')
            : (details?.challan_no ? `Challan: ${details.challan_no}` : '')
        }
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        canUpdate={isDraft && can.update}
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        canDelete={isDraft && can.delete}
        onDeleteSuccess={handleDeleteSuccess}
        onWorkflowSuccess={loadDetails}
        exportPdfInNewTab
      />

      <Row className="g-3">
        <Col xs={12}>
          <div className="d-flex flex-column gap-3">
            <DetailsCard
              title="Materials Received Overview"
              isEditing={isEditing}
              editContent={
                <Form onSubmit={handleSubmitEdit}>
                  <Row className="g-3">
                    {!isEmployeeSettled && (
                      <DetailsFormField
                        label="Challan Number"
                        required
                        type="text"
                        value={formData.challan_no}
                        onChange={(e) => handleFormChange('challan_no', e.target.value)}
                      />
                    )}

                    <DetailsFormField
                      label="Receive Date"
                      required
                      type="date"
                      value={formData.receive_date}
                      onChange={(e) => handleFormChange('receive_date', e.target.value)}
                      max={new Date().toLocaleDateString('en-CA')}
                    />

                    <DetailsFormField label="Warehouse" required xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        options={warehouseOptions}
                        value={formData.warehouse_id}
                        onChange={(e) => handleFormChange('warehouse_id', e.target.value)}
                        placeholder="Select Warehouse"
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField label="Currency" xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        options={currencyOptions}
                        value={formData.transport_cost_currency_id}
                        onChange={(e) => handleFormChange('transport_cost_currency_id', e.target.value)}
                        placeholder="Select Currency"
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField
                      label="Exchange Rate"
                      type="number"
                      step="0.001"
                      value={formData.transport_cost_exchange_rate}
                      onChange={(e) => {
                        const val = e.target.value
                        if (val === '' || /^\d*\.?\d{0,3}$/.test(val)) handleFormChange('transport_cost_exchange_rate', val)
                      }}
                      onBlur={() => {
                        const num = parseFloat(formData.transport_cost_exchange_rate)
                        handleFormChange('transport_cost_exchange_rate', isNaN(num) ? '1.000' : num.toFixed(3))
                      }}
                    />

                    <DetailsFormField
                      label="Remarks"
                      xl={12}
                      as="textarea"
                      rows={2}
                      value={formData.remarks}
                      onChange={(e) => handleFormChange('remarks', e.target.value)}
                    />
                  </Row>
                </Form>
              }
            >
              <DetailsField label="GRN Number" value={details?.grn_no} fontMonospace />
              <DetailsField label="Status">
                <StatusBadge value={details?.status} status_display={details?.status_display} />
              </DetailsField>
              <DetailsField label="Source" value={details?.source_type === 'REQUISITION_GENERAL' ? 'General Items from Requisition' : 'Purchase Order'} />
              {details?.source_type === 'REQUISITION_GENERAL' ? (
                <DetailsField label="Requisition">
                  <a
                    href={`/requisition-management/requisition-details/${details?.requisition}?company=${searchParams.get('company') || ''}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-monospace text-primary fw-semibold fs-13"
                    title="Click to view Requisition Details"
                  >
                    {details?.requisition_no || '—'}
                  </a>
                </DetailsField>
              ) : (
                <>
                  <DetailsField label="Purchase Order">
                    <a
                      href={`/procurement-management/purchase-order/${details?.po || details?.purchase_order || details?.po_id}?company=${searchParams.get('company') || ''}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-monospace text-primary fw-semibold fs-13"
                      title="Click to view Purchase Order Details"
                    >
                      {details?.po_no || '—'}
                    </a>
                  </DetailsField>
                  <DetailsField
                    label={isEmployeeSettled ? 'Shops' : 'Supplier'}
                    value={details?.supplier_name}
                  />
                  {isEmployeeSettled && (
                    <DetailsField label="Purchased by" value={details?.settlement_employee_name} />
                  )}
                  {details?.po_requisition_detail && (
                    <DetailsField label="Tagged Requisition">
                      <a
                        href={`/requisition-management/requisition-details/${details.po_requisition_detail.requisition_id}?company=${searchParams.get('company') || ''}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-monospace text-primary fw-semibold fs-13"
                        title="Click to view Requisition Details"
                      >
                        {details.po_requisition_detail.requisition_no || '—'}
                      </a>
                      {details.po_requisition_detail.requisition_date && (
                        <small className="d-block text-muted fs-12">
                          {new Date(details.po_requisition_detail.requisition_date).toLocaleDateString('en-GB')}
                        </small>
                      )}
                    </DetailsField>
                  )}
                </>
              )}
              <DetailsField label="Warehouse">
                <a
                  href={`/inventory-management/warehouse-management/${details?.warehouse_pk || details?.warehouse}?company=${searchParams.get('company') || ''}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark"
                  style={{ whiteSpace: 'normal' }}
                  title="Click to view Warehouse Details"
                >
                  {details?.warehouse_name || '—'}
                  {details?.warehouse_code && (
                    <small className="d-block font-monospace text-primary">
                      {details.warehouse_code}
                    </small>
                  )}
                </a>
              </DetailsField>
              {isEmployeeSettled ? (
                <DetailsField label="Shop bills">
                  {shopChallans.length === 0 ? (
                    <span className="text-muted">—</span>
                  ) : (
                    <span className="d-flex flex-column gap-1">
                      {shopChallans.map((row) => (
                        <span key={row.id} className="fs-13">
                          <span className="text-dark fw-medium">{row.shop}</span>
                          <span className="text-muted font-monospace ms-1">
                            {row.document_no || 'No challan'}
                          </span>
                        </span>
                      ))}
                    </span>
                  )}
                </DetailsField>
              ) : (
                <DetailsField label="Challan Number" value={details?.challan_no} />
              )}
              <DetailsField label="Receive Date" value={details?.receive_date ? new Date(details.receive_date).toLocaleDateString('en-GB') : '—'} fontMonospace />
              <DetailsField label="Transport Cost Currency" value={displayCurrency} />
              <DetailsField label="Exchange Rate" value={details?.transport_cost_exchange_rate} fontMonospace />
              <DetailsField label="Total Transport Cost" value={details?.total_transport_cost} fontMonospace />
              <DetailsField label="Total Transport Cost (Base)" fontMonospace>
                <span className="text-dark fw-semibold fs-13 font-monospace">
                  {details?.total_transport_cost_base ? Number(details.total_transport_cost_base).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : '—'}
                </span>
              </DetailsField>
              <DetailsField label="Total Load/Unload Cost" value={details?.total_load_unload_cost} fontMonospace />
              <DetailsField label="Total Load/Unload Cost (Base)" fontMonospace>
                <span className="text-dark fw-semibold fs-13 font-monospace">
                  {details?.total_load_unload_cost_base ? Number(details.total_load_unload_cost_base).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : '—'}
                </span>
              </DetailsField>
              {details?.po_adjustments?.length > 0 && (
                <DetailsField label="PO Charges & Deductions" xl={6} lg={8} sm={12}>
                  <div className="d-flex flex-column gap-1 fs-12">
                    {details.po_adjustments.map((adj) => (
                      <span key={adj.id}>
                        <span className={`font-monospace fw-semibold ${adj.direction === 'DEDUCT' ? 'text-danger' : 'text-success'}`}>
                          {adj.direction === 'DEDUCT' ? '−' : '+'} {Number(adj.amount).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                        </span>{' '}
                        {adj.name}{' '}
                        <span className="text-muted">
                          {adj.in_item_cost ? '· shared into line stock cost' : '· not in stock cost (booked on the bill)'}
                        </span>
                      </span>
                    ))}
                    <span className="text-muted" style={{ fontSize: '0.68rem' }}>
                      Already on the purchase order — enter only third-party costs as transport / load-unload here.
                    </span>
                  </div>
                </DetailsField>
              )}
              <DetailsField label="GRN Value (Base)" fontMonospace>
                <span className="text-primary fw-semibold fs-13 font-monospace">
                  {details?.grn_value_base ? Number(details.grn_value_base).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : '—'}
                </span>
              </DetailsField>
              <DetailsField label="Landed Cost Summary" fontMonospace>
                <span className="text-dark fw-semibold fs-13 font-monospace">
                  {details?.landed_cost_summary != null && !isNaN(Number(details.landed_cost_summary))
                  ? Number(details.landed_cost_summary).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
                  : details?.landed_cost_summary || '—'}
                </span>
              </DetailsField>
              {details?.source_type !== 'REQUISITION_GENERAL' && (
                <>
                  <DetailsField label="Payable Status" value={details?.payable_status} fontMonospace />
                  <DetailsField label="Payable Total" value={details?.payable_total} fontMonospace />
                </>
              )}
              <DetailsField label="Accounting Voucher" fontMonospace>
                <VoucherLink
                  entryId={details?.journal_entry}
                  docNo={details?.journal_doc_no}
                  status={details?.journal_entry_status}
                  company={searchParams.get('company')}
                />
              </DetailsField>
              <DetailsField label="Received By" value={details?.received_by_name} fontMonospace />
              <DetailsField label="Remarks" xl={12} lg={12} sm={12} value={details?.remarks} />
              {details?.is_reversed && (
                <Col xl={12} className="border-top pt-2 mt-2">
                  <span className="text-danger fs-12 mb-1 d-block fw-semibold">Reversal Information</span>
                  <div className="fs-13">
                    Reversed on: <span className="font-monospace text-dark fw-semibold">{details.reversal_of_grn_no || '—'}</span>
                  </div>
                </Col>
              )}

              <Col xs={12}>
                <hr className="my-2" />
                <div className="d-flex justify-content-end">
                  <SignatoryApprovalButton
                    signatory_details={details?.signatory_details ?? {}}
                    signatory_history={details?.signatory_history ?? {}}
                    objectId={details?.id}
                    modelName="goodsreceiptnote"
                    status={details?.status}
                    uiPermissions={{
                      ...can,
                      canApprove: true,
                      canReject: true,
                      canSubmit: true,
                    }}
                    onActionSuccess={loadDetails}
                  />
                </div>
              </Col>
            </DetailsCard>

            <GrnLineItemsSection
              grnId={grnId}
              lineItems={details?.line_items || []}
              isDraft={isDraft}
              can={can}
              loadDetails={loadDetails}
            />
          </div>
        </Col>

        {/* Consumption trail — what was issued out of the stock this GRN brought in */}
        <Col xs={12}>
          <MaterialIssueConsumptionPanel
            fetchFn={grnApi.getMaterialIssues}
            recordId={details?.id}
            companyId={searchParams.get('company') || ''}
            title="Material Issues (Consumption)"
            emptyText="No stock received on this GRN has been issued yet."
          />
        </Col>

      </Row>







      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default GrnDetailsPage
