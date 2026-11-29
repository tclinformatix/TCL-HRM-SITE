'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import StatusBadge from '@/components/ui/StatusBadge'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import PurchaseOrderLineItemsSection from '../components/PurchaseOrderLineItemsSection'
import PurchaseOrderEmployeeSettlementPanel from '../components/PurchaseOrderEmployeeSettlementPanel'
import PurchaseOrderStatusHistoryModal from '../components/PurchaseOrderStatusHistoryModal'
import PurchaseOrderTermsCard from '../components/PurchaseOrderTermsCard'
import PurchaseOrderTermsModal from '../components/PurchaseOrderTermsModal'
import { usePurchaseOrderOverviewForm } from '../hooks/usePurchaseOrderOverviewForm'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'
import useUtilsOptions from '@/hooks/useUtilsOptions'
import CreateRfqModal from '@/app/(admin)/procurement-management/request-for-quotation/components/CreateRfqModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import { formatNumber } from '@/utils/numberFormatter'
import Link from 'next/link'
import PurchaseOrderAnalyticsSection from '../components/PurchaseOrderAnalyticsSection'
import PurchaseOrderFinancialSummary from '../components/PurchaseOrderFinancialSummary'
import { formatPct, sameRate } from '../utils/poCalculations'
import PoAdjustmentsEditor, { adjustmentsPayload, validateAdjustments } from '../components/PoAdjustmentsEditor'
import { formatAmount } from '@/utils/numberFormatter'

/**
 * How the PO's default rate relates to the rates actually on its lines. The header rate
 * only pre-fills new lines, so a mismatch is legitimate — but it must be visible, or the
 * header reads as if it were the rate being charged.
 */
const DefaultRateField = ({ label, rate, items, field }) => {
  const differing = items.filter((i) => !sameRate(i[field], rate)).length
  return (
    <DetailsField label={label}>
      <div className="d-flex flex-column">
        <span className="text-body-emphasis fs-13 fw-semibold font-monospace">{Number(rate || 0).toFixed(3)}%</span>
        {items.length > 0 && (
          differing === 0 ? (
            <small className="text-success">{items.length === 1 ? 'Used by the line' : `Used by all ${items.length} lines`}</small>
          ) : (
            <small className="text-warning-emphasis">
              {differing} of {items.length} line{items.length === 1 ? ' uses' : 's use'} a different rate
            </small>
          )
        )}
      </div>
    </DetailsField>
  )
}

/** Read-only chips for the PO's charges and deductions. */
const AdjustmentChips = ({ adjustments = [] }) => {
  if (!adjustments.length) {
    return <span className="text-muted fs-13">None — grand total equals the lines total.</span>
  }
  return (
    <div className="d-flex flex-wrap gap-1">
      {adjustments.map((adj) => {
        const deduct = adj.direction === 'DEDUCT'
        return (
          <span
            key={adj.id}
            className={`badge fw-medium border ${deduct ? 'bg-danger-subtle text-danger border-danger-subtle' : 'bg-success-subtle text-success border-success-subtle'}`}
            style={{ fontSize: '0.75rem' }}
          >
            {deduct ? '−' : '+'} {adj.name}
            <span className="font-monospace ms-1">{formatAmount(adj.amount)}</span>
          </span>
        )
      })}
    </div>
  )
}

/** Edit-mode input for a default rate, with an opt-in to push it onto existing lines. */
const DefaultRateInput = ({ label, value, onChange, applyToLines, setApplyToLines, items, field, codeField, linesEditable }) => {
  const affected = items.filter((i) => !i[codeField] && !sameRate(i[field], value))
  const locked = items.filter((i) => i[codeField] && !sameRate(i[field], value)).length
  return (
    <DetailsFormField label={label}>
      <div className="input-group">
        <Form.Control type="number" step="0.001" min="0" value={value} onChange={onChange} placeholder="0.000" />
        <span className="input-group-text">%</span>
      </div>
      <Form.Text className="text-muted d-block" style={{ fontSize: '0.7rem' }}>
        Pre-fills new line items. Totals use each line&apos;s own rate.
      </Form.Text>
      {linesEditable && affected.length > 0 && (
        <Form.Check
          type="switch"
          id={`apply-${field}`}
          className="fs-12 mt-1"
          checked={applyToLines}
          onChange={(e) => setApplyToLines(e.target.checked)}
          label={`Also set ${affected.length} existing line${affected.length === 1 ? '' : 's'} to ${formatPct(value)}`}
        />
      )}
      {linesEditable && locked > 0 && (
        <Form.Text className="text-muted d-block" style={{ fontSize: '0.68rem' }}>
          {locked} line{locked === 1 ? '' : 's'} with a tax code keep the code&apos;s rate.
        </Form.Text>
      )}
    </DetailsFormField>
  )
}

const PurchaseOrderDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  // Permissions setup
  const { loading: poPermLoading, can } = useModulePermissions('purchase-order', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
    'submit',
    'resubmit',
    'cancel',
    'export',
    'excel_export',
  ])
  const { loading: rfqPermLoading, can: rfqCan } = useModulePermissions('request-for-quotation', ['create'])

  const permissionsLoading = poPermLoading || rfqPermLoading

  const lineItemCan = useMemo(() => ({
    view: can.view,
    create: can.update,
    update: can.update,
    delete: can.update,
    auditView: can.auditView,
    auditViewModel: can.auditViewModel,
  }), [can])

  const canRaiseRfq = rfqCan.create

  // State Management
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [analyticsOpen, setAnalyticsOpen] = useState(false)

  // Updatable states via custom hook
  const {
    editSupplierId,
    setEditSupplierId,
    editTermsId,
    setEditTermsId,
    editTermsText,
    setEditTermsText,
    editExpectedDeliveryDate,
    setEditExpectedDeliveryDate,
    editDeliveryAddress,
    setEditDeliveryAddress,
    editDeliveryContactPerson,
    setEditDeliveryContactPerson,
    editDeliveryContactNo,
    setEditDeliveryContactNo,
    editRemarks,
    setEditRemarks,
    editAdvanceRecoveryPercent,
    setEditAdvanceRecoveryPercent,
    editExchangeRate,
    setEditExchangeRate,
    editPurchaseCurrencyId,
    setEditPurchaseCurrencyId,
    editExchangeCurrencyId,
    setEditExchangeCurrencyId,
    editVatPercentage,
    setEditVatPercentage,
    editAitPercentage,
    setEditAitPercentage,
    editAdjustments,
    setEditAdjustments,
    resetForm: resetOverviewForm,
  } = usePurchaseOrderOverviewForm()

  // Options states for dropdowns

  const [submitting, setSubmitting] = useState(false)
  const [applyVatToLines, setApplyVatToLines] = useState(false)
  const [applyAitToLines, setApplyAitToLines] = useState(false)
  const setActionError = (msg) => {
    if (msg) {
      showToast(msg, 'danger')
    }
  }

  // Modals state
  const raiseRfqModal = useModal()
  const statusHistoryModal = useModal()
  const termsModal = useModal()

  // Fetch details
  const fetchDetails = useCallback(async (showPageLoader = true) => {
    if (!id) return
    if (showPageLoader) {
      setLoading(true)
    }
    try {
      const res = await purchaseOrderApi.getDetails(id)
      const data = res?.data || res
      setRecord(data)
    } catch (err) {
      showToast(err.message || 'Failed to load purchase order details.', 'danger')
    } finally {
      if (showPageLoader) {
        setLoading(false)
      }
    }
  }, [id])

  const handleRaiseRfqSuccess = useCallback((newRfq) => {
    if (newRfq?.id) {
      router.push(`/procurement-management/request-for-quotation/${newRfq.id}?company_id=${companyId}&from=po&source_id=${id}`)
    } else {
      fetchDetails()
    }
  }, [router, companyId, fetchDetails, id])

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  // Fetch dropdown utility options (suppliers, currencies, templates)
  const activeCompanyId = companyId || record?.company_id || record?.company || ''

  // Paginated, server-searchable pickers for the edit form (po/utils keys)
  const editUtilsEnabled = !!activeCompanyId && !!editMode
  const supplierField = useUtilsOptions(purchaseOrderApi.getUtils, 'suppliers', {
    params: { company_id: activeCompanyId },
    enabled: editUtilsEnabled,
    labelKey: 'supplier_name',
  })
  const currencyField = useUtilsOptions(purchaseOrderApi.getUtils, 'currencies', {
    params: { company_id: activeCompanyId },
    enabled: editUtilsEnabled,
    labelKey: (c) => (c.code ? `${c.name} (${c.code})` : c.name),
  })
  // Delivery contact person — keyed by employee_id, matching the create modal.
  const employeeField = useUtilsOptions(purchaseOrderApi.getUtils, 'employees', {
    params: { company_id: activeCompanyId },
    enabled: editUtilsEnabled,
    valueKey: 'employee_id',
    labelKey: (e) => `${e.employee_full_name} (${e.employee_id})`,
  })
  const termsField = useUtilsOptions(purchaseOrderApi.getUtils, 'terms_and_conditions', {
    params: { company_id: activeCompanyId },
    enabled: editUtilsEnabled,
    labelKey: (t) => t.title || t.name,
  })
  const reloadTerms = useCallback(async () => {
    termsField.reload()
    return []
  }, [termsField])

  // Toggle edit mode and load current values dynamically
  useEffect(() => {
    if (editMode && record) {
      resetOverviewForm(record)
      setApplyVatToLines(false)
      setApplyAitToLines(false)
      setActionError('')
    }
  }, [editMode, record])

  // Save changes handler
  const handleSaveAllChanges = useCallback(async () => {
    if (!editExpectedDeliveryDate) {
      setActionError('Expected Delivery Date is required.')
      return
    }
    const cleanedTerms = editTermsText.replace(/<[^>]*>/g, '').trim()
    if (!cleanedTerms) {
      setActionError('Terms & Conditions Text is required.')
      return
    }
    const taxableTotal = record?.subtotal != null ? Number(record.subtotal) - Number(record.discount_amount || 0) : null
    const adjustmentErrors = validateAdjustments(editAdjustments, record?.lines_total, taxableTotal)
    if (adjustmentErrors.length) {
      setActionError(adjustmentErrors[0])
      return
    }

    setSubmitting(true)
    setActionError('')
    try {
      const payload = {
        supplier_id: editSupplierId || null,
        terms_and_conditions_id: editTermsId ? Number(editTermsId) : null,
        terms_and_conditions_text: editTermsText,
        expected_delivery_date: editExpectedDeliveryDate,
        delivery_address: editDeliveryAddress || null,
        delivery_contact_person: editDeliveryContactPerson || null,
        delivery_contact_person_contact_no: editDeliveryContactNo || null,
        remarks: editRemarks || null,
        advance_recovery_percent: editAdvanceRecoveryPercent === '' || editAdvanceRecoveryPercent == null
          ? null
          : Number(editAdvanceRecoveryPercent).toFixed(3),
        exchange_rate: Number(editExchangeRate).toFixed(3),
        purchase_currency_id: Number(editPurchaseCurrencyId),
        exchange_currency_id: Number(editExchangeCurrencyId),
        adjustments: adjustmentsPayload(editAdjustments),
        default_value_added_tax_percentage: Number(editVatPercentage).toFixed(3),
        default_advance_income_tax_percentage: Number(editAitPercentage).toFixed(3),
      }
      await purchaseOrderApi.update(id, payload)

      // Optionally push the new default rates onto existing lines. Lines with a tax code are
      // skipped: the backend re-applies the code's rate on recalculation anyway.
      const lineUpdates = (record?.status === 'DRAFT' ? (record?.line_items || []) : [])
        .map((line) => {
          const patch = {}
          if (applyVatToLines && !line.vat_code && !sameRate(line.value_added_tax_percentage, editVatPercentage)) {
            patch.value_added_tax_percentage = Number(editVatPercentage).toFixed(3)
          }
          if (applyAitToLines && !line.ait_code && !sameRate(line.advance_income_tax_percentage, editAitPercentage)) {
            patch.advance_income_tax_percentage = Number(editAitPercentage).toFixed(3)
          }
          return Object.keys(patch).length ? { line, patch } : null
        })
        .filter(Boolean)

      let failedLines = []
      for (const { line, patch } of lineUpdates) {
        try {
          await purchaseOrderApi.updateLineItem(line.id, patch)
        } catch (lineErr) {
          failedLines.push(line.item_name || `line ${line.line_no}`)
        }
      }

      setEditMode(false)
      if (failedLines.length) {
        showToast(
          `Purchase Order saved, but the new rate could not be applied to: ${failedLines.join(', ')}.`,
          'warning'
        )
      } else {
        showToast(
          lineUpdates.length
            ? `Purchase Order updated and rates applied to ${lineUpdates.length} line item${lineUpdates.length === 1 ? '' : 's'}.`
            : 'Purchase Order updated successfully.',
          'success'
        )
      }
      await fetchDetails(false)
    } catch (err) {
      const msg = err.message || 'Failed to update Purchase Order.'
      setActionError(msg)
      showToast(msg, 'danger')
    } finally {
      setSubmitting(false)
    }
  }, [
    id,
    editSupplierId,
    editTermsId,
    editTermsText,
    editExpectedDeliveryDate,
    editDeliveryAddress,
    editDeliveryContactPerson,
    editDeliveryContactNo,
    editRemarks,
    editAdvanceRecoveryPercent,
    editExchangeRate,
    editPurchaseCurrencyId,
    editExchangeCurrencyId,
    editVatPercentage,
    editAitPercentage,
    editAdjustments,
    applyVatToLines,
    applyAitToLines,
    record,
    fetchDetails,
  ])



  // Helpers
  const formatCurrency = (value) => {
    if (value == null || isNaN(Number(value))) return '—'
    return formatNumber(value)
  }

  // Derived variables
  const isEditable = record?.status === 'DRAFT' || record?.status === 'REJECTED'
  const canEdit = can.update && isEditable
  const creationMode = record?.po_creation_mode || record?.po_creation_type || '—'
  // An employee-paid purchase has no supplier and no payable: it is settled with
  // the buyer through the employee purchase account instead.
  const isEmployeeSettled = record?.settlement_mode === 'EMPLOYEE'
  const shopBillCount = (record?.shop_bills || []).length

  const items = useMemo(() => {
    if (!record) return []
    return record.line_items || []
  }, [record])

  // Only render the actions that make sense for the current status. The header lays
  // buttons out in a single nowrap row, so keeping the list short is what stops it
  // from overflowing — and it is what gates exports to submitted POs.

  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Purchase Order Details"
        message={
          permissionsLoading
            ? 'Checking Permissions...'
            : 'Loading Details...'
        }
      />
    )
  }

  return (
    <PageAccessGuard featureName="purchase-order" requiredAction="view">
      <>
        {/* Title area */}
        <PageTitle title="Purchase Order Details" />

        <DetailsPageHeader
          record={record}
          can={can}
          api={purchaseOrderApi}
          modelName="Purchase Order"
          title={
            <div className="d-flex align-items-center gap-2">
              <span className="font-monospace">{record?.po_no || 'Purchase Order'}</span>
            </div>
          }
          subTitle={
            isEmployeeSettled
              ? [
                `Purchased by: ${record?.settlement_employee_name || '—'}`,
                shopBillCount ? `${shopBillCount} shop bill${shopBillCount === 1 ? '' : 's'}` : null,
              ].filter(Boolean).join(' · ')
              : (record?.supplier_name ? `Supplier: ${record.supplier_name}` : '')
          }
          exportPdfInNewTab
          onBack={() => {
            router.push(`/procurement-management/purchase-order?company_id=${companyId}`)
          }}
          isEditing={editMode}
          setIsEditing={setEditMode}
          canUpdate={canEdit}
          submitting={submitting}
          onSubmitEdit={handleSaveAllChanges}
          confirmSave={true}
          saveConfirmMessage="Are you sure you want to save the changes made to the Purchase Order details?"
          onCancelEdit={() => {
            setEditMode(false)
            setActionError('')
          }}
          onWorkflowSuccess={() => fetchDetails(false)}
          workflowType="submit-resubmit"
          extraActions={
            <>
              {canRaiseRfq && record?.can_raise_for_rfq && (
                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={raiseRfqModal.show}
                  icon="solar:document-add-broken"
                >
                  <span>Raise RFQ</span>
                </AppButton>
              )}
            </>
          }
          postActions={
            !editMode && can.auditView ? (
              <AppButton
                variant="soft-secondary"
                size="sm"
                onClick={statusHistoryModal.show}
                icon="solar:clock-circle-broken"
                title="View status transitions"
              >
                <span>Status Log</span>
              </AppButton>
            ) : null
          }
        />



        {record && (
          <Row className="gy-3">
            {/* Overview Card */}
            <Col xs={12}>
              <DetailsCard
                title="Overview"
                isEditing={editMode}
                editContent={
                  <Row className="gy-3">
                    {/* Fixed Metadata */}
                    <DetailsFormField
                      label="PO Number"
                      type="text"
                      value={record.po_no || ''}
                      disabled
                    />

                    <DetailsFormField
                      label="Source Requisition"
                      type="text"
                      value={record.requisition_no || '—'}
                      disabled
                    />

                    <DetailsFormField
                      label="Purchaser"
                      type="text"
                      value={record.purchaser_name || ''}
                      disabled
                    />

                    <DetailsFormField
                      label="Created By"
                      type="text"
                      value={`${record.created_by_name || ''} (${record.created_by || ''})`}
                      disabled
                    />

                    <DetailsFormField
                      label="Created At"
                      type="text"
                      value={record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : ''}
                      disabled
                    />

                    {/* Separator */}
                    <Col xs={12}>
                      <hr className="my-2" />
                      <h6 className="text-primary fw-semibold mb-0">Updatable Details</h6>
                    </Col>

                    {/* Updatable Fields */}
                    <DetailsFormField
                      label="Supplier"
                    >
                      <UniversalSearchableDropdown
                        {...supplierField.dropdownProps}
                        value={editSupplierId}
                        initialLabel={String(editSupplierId) === String(record?.supplier ?? '') ? record?.supplier_name : null}
                        onChange={(e) => setEditSupplierId(e.target.value)}
                        placeholder="Select Supplier..."
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField
                      label="Expected Delivery Date"
                      required
                      type="date"
                      value={editExpectedDeliveryDate}
                      onChange={(e) => setEditExpectedDeliveryDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                    />

                    <DetailsFormField
                      label="Purchase Currency"
                    >
                      <UniversalSearchableDropdown
                        {...currencyField.dropdownProps}
                        value={editPurchaseCurrencyId}
                        initialLabel={String(editPurchaseCurrencyId) === String(record?.purchase_currency ?? '') ? record?.purchase_currency_code : null}
                        onChange={(e) => setEditPurchaseCurrencyId(e.target.value)}
                        placeholder="Select Currency..."
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField
                      label="Exchange Currency"
                    >
                      <UniversalSearchableDropdown
                        {...currencyField.dropdownProps}
                        value={editExchangeCurrencyId}
                        initialLabel={String(editExchangeCurrencyId) === String(record?.exchange_currency ?? '') ? record?.exchange_currency_code : null}
                        onChange={(e) => setEditExchangeCurrencyId(e.target.value)}
                        placeholder="Select Currency..."
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField
                      label="Exchange Rate"
                      type="number"
                      step="0.001"
                      value={editExchangeRate}
                      onChange={(e) => setEditExchangeRate(e.target.value)}
                      placeholder="1.000"
                    />

                    <DefaultRateInput
                      label="Default VAT %"
                      value={editVatPercentage}
                      onChange={(e) => setEditVatPercentage(e.target.value)}
                      applyToLines={applyVatToLines}
                      setApplyToLines={setApplyVatToLines}
                      items={items}
                      field="value_added_tax_percentage"
                      codeField="vat_code"
                      linesEditable={record.status === 'DRAFT'}
                    />

                    <DefaultRateInput
                      label="Default AIT %"
                      value={editAitPercentage}
                      onChange={(e) => setEditAitPercentage(e.target.value)}
                      applyToLines={applyAitToLines}
                      setApplyToLines={setApplyAitToLines}
                      items={items}
                      field="advance_income_tax_percentage"
                      codeField="ait_code"
                      linesEditable={record.status === 'DRAFT'}
                    />

                    <DetailsFormField label="Delivery Contact Person">
                      <UniversalSearchableDropdown
                        {...employeeField.dropdownProps}
                        value={editDeliveryContactPerson}
                        initialLabel={record?.delivery_contact_person_name || null}
                        onChange={(e) => setEditDeliveryContactPerson(e.target.value)}
                        placeholder="Select contact person..."
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField
                      label="Delivery Contact No"
                      type="text"
                      value={editDeliveryContactNo}
                      onChange={(e) => setEditDeliveryContactNo(e.target.value)}
                      placeholder="e.g. 01711-234567"
                      maxLength={20}
                    />

                    <DetailsFormField
                      label="Delivery Address"
                      xl={6} lg={12} sm={12}
                    >
                      <Form.Control
                        as="textarea"
                        rows={2}
                        value={editDeliveryAddress}
                        onChange={(e) => setEditDeliveryAddress(e.target.value)}
                        placeholder="Enter delivery address..."
                      />
                    </DetailsFormField>

                    <DetailsFormField label="Advance Recovery %" xl={4} lg={6} sm={12}>
                      <div className="input-group">
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0"
                          max="100"
                          value={editAdvanceRecoveryPercent}
                          onChange={(e) => setEditAdvanceRecoveryPercent(e.target.value)}
                          placeholder="As much as available"
                        />
                        <span className="input-group-text">%</span>
                      </div>
                    </DetailsFormField>

                    <DetailsFormField
                      label="Remarks"
                      xl={12} lg={12} sm={12}
                    >
                      <Form.Control
                        as="textarea"
                        rows={3}
                        value={editRemarks}
                        onChange={(e) => setEditRemarks(e.target.value)}
                        placeholder="Enter remarks..."
                      />
                    </DetailsFormField>

                    <Col xs={12}>
                      <PoAdjustmentsEditor
                        rows={editAdjustments}
                        onChange={setEditAdjustments}
                        linesTotal={record.lines_total != null ? Number(record.lines_total) : null}
                        currency={record.purchase_currency_code || ''}
                        disabled={submitting}
                      />
                    </Col>
                  </Row>
                }
              >
                <DetailsField label="PO Number" value={record.po_no} fontMonospace />
                {isEmployeeSettled ? (
                  <>
                    <DetailsField label="Settlement" value="Employee paid cash at local shops" />
                    <DetailsField label="Purchased by" value={record.settlement_employee_name} />
                    <DetailsField label="Shops" value={record.supplier_name} />
                  </>
                ) : (
                  <DetailsField label="Supplier" value={record.supplier_name} />
                )}
                <DetailsField label="Source Requisition">
                  {record.requisition_id ? (
                    <Link
                      href={`/requisition-management/requisition-details/${record.requisition_detail?.requisition_id}`}
                      rel="noopener noreferrer"
                      target="_blank"
                      className="requisition-no-link text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none"
                      title="Click to view Requisition Details"
                    >
                      {record.requisition_detail?.requisition_no || '—'}
                    </Link>
                  ) : (
                    <span className="text-dark fw-semibold font-monospace">{record.requisition_no || '—'}</span>
                  )}
                </DetailsField>
                <DetailsField label="Purchaser" value={record.purchaser_name} />
                <IntercompanyLinkField summary={record.intercompany} xl={3} lg={4} />
                <DetailsField
                  label="Expected Delivery Date"
                  value={record.expected_delivery_date ? new Date(record.expected_delivery_date).toLocaleDateString('en-GB') : '—'}
                  fontMonospace
                />
                <DetailsField label="Delivery Contact Person">
                  <span className="text-dark fw-medium">
                    {record.delivery_contact_person_name || '—'}
                    {record.delivery_contact_person_contact_no && (
                      <small className="text-muted ms-1 font-monospace">({record.delivery_contact_person_contact_no})</small>
                    )}
                  </span>
                </DetailsField>
                <DetailsField label="Created By">
                  <span className="text-dark fw-medium">
                    {record.created_by_name || '—'}
                    {record.created_by && <small className="text-muted ms-1 font-monospace">({record.created_by})</small>}
                  </span>
                </DetailsField>
                <DetailsField
                  label="Created At"
                  value={record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : '—'}
                  fontMonospace
                />
                <DetailsField label="Exchange Rate" value={record.exchange_rate ? formatNumber(record.exchange_rate) : '1.000'} fontMonospace />
                <DetailsField label="Purchase Currency" value={record.purchase_currency_code} />
                <DetailsField label="Exchange Currency" value={record.exchange_currency_code} />
                <DefaultRateField
                  label="Default VAT %"
                  rate={record.default_value_added_tax_percentage}
                  items={items}
                  field="value_added_tax_percentage"
                />
                <DefaultRateField
                  label="Default AIT %"
                  rate={record.default_advance_income_tax_percentage}
                  items={items}
                  field="advance_income_tax_percentage"
                />
                <DetailsField label="PO-level Adjustments" xl={6} lg={8} sm={12}>
                  <AdjustmentChips adjustments={record.adjustments} />
                </DetailsField>
                <DetailsField
                  label="Delivery Address"
                  value={record.delivery_address || <span className="text-muted italic">No delivery address provided.</span>}
                  fontMonospace
                />
                <DetailsField
                  label="Advance Recovery"
                  value={record.advance_recovery_percent != null
                    ? `${Number(record.advance_recovery_percent)}% of each bill`
                    : 'As much as the open advances allow'}
                />
                <DetailsField
                  label="Remarks"
                  value={record.remarks || <span className="text-muted italic">No remarks provided.</span>}
                  fontMonospace
                />

                <Col xs={12}>
                  <div className="d-flex align-items-center gap-2 justify-content-between">
                    <AppButton
                      variant="link"
                      size="sm"
                      className="p-0 text-primary fw-semibold"
                      onClick={termsModal.show}
                      icon="solar:eye-broken"
                    >
                      <span>Terms &amp; Conditions</span>
                    </AppButton>

                    <AppButton
                      variant="link"
                      size="sm"
                      className="p-0 text-secondary fw-semibold"
                      onClick={() => setAnalyticsOpen((prev) => !prev)}
                      icon={analyticsOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
                    >
                      <span>{analyticsOpen ? 'Hide Analytics' : 'Show Analytics'}</span>
                    </AppButton>
                  </div>

                  <PurchaseOrderAnalyticsSection
                    open={analyticsOpen}
                    record={record}
                    items={items}
                    poId={id}
                    companyId={activeCompanyId}
                    showFulfillment={!isEditable}
                    showOperationalPanels={!editMode}
                  />
                </Col>

                <Col xs={12}>
                  <hr className="my-2" />
                  <div className="d-flex justify-content-end">
                    <SignatoryApprovalButton
                      signatory_details={record.signatory_details ?? {}}
                      signatory_history={record.signatory_history ?? {}}
                      objectId={record.id}
                      modelName="purchaseorder"
                      status={record.status}
                      uiPermissions={{
                        ...can,
                        canApprove: true,
                        canReject: true,
                        canSubmit: true,
                      }}
                      onActionSuccess={fetchDetails}
                    />
                  </div>
                </Col>
              </DetailsCard>
            </Col>

            {/* Terms & Conditions edit form — kept right under the Overview edit form */}
            {editMode && (
              <Col xs={12}>
                <PurchaseOrderTermsCard
                  record={record}
                  isEditing={editMode}
                  submitting={submitting}
                  companyId={activeCompanyId}
                  termsOptions={termsField.options}
                  termsDropdown={termsField.dropdownProps}
                  termsTemplatesList={termsField.options}
                  editTermsId={editTermsId}
                  setEditTermsId={setEditTermsId}
                  editTermsText={editTermsText}
                  setEditTermsText={setEditTermsText}
                  onTemplateCreated={reloadTerms}
                />
              </Col>
            )}

            {/* Line Items Card Component */}
            {lineItemCan.view && (
              <PurchaseOrderLineItemsSection
                id={id}
                companyId={activeCompanyId}
                record={record}
                items={items}
                creationMode={creationMode}
                lineItemCan={lineItemCan}
                fetchDetails={fetchDetails}
              />
            )}

            {isEmployeeSettled && (
              <Col xs={12}>
                <PurchaseOrderEmployeeSettlementPanel
                  poId={id}
                  companyId={activeCompanyId}
                  refreshToken={record?.last_updated_at}
                />
              </Col>
            )}

            <Col xs={12}>
              <PurchaseOrderFinancialSummary record={record} items={items} />
            </Col>
          </Row>
        )}

        {/* Modals */}
        <CreateRfqModal
          show={raiseRfqModal.open}
          onHide={raiseRfqModal.hide}
          companyId={companyId}
          prefilledPoId={record?.id}
          onSuccess={handleRaiseRfqSuccess}
        />

        <PurchaseOrderStatusHistoryModal
          show={statusHistoryModal.open}
          onHide={statusHistoryModal.hide}
          poId={id}
          poNo={record?.po_no}
        />

        <PurchaseOrderTermsModal
          show={termsModal.open}
          onHide={termsModal.hide}
          record={record}
        />
      </>
    </PageAccessGuard>
  )
}

export default PurchaseOrderDetailsPage
