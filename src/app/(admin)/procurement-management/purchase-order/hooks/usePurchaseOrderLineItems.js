import { useState, useEffect, useCallback } from 'react'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'
import { ceilTo3Decimals } from '@/utils/numberFormatter'

export const usePurchaseOrderLineItems = (id, companyId, record, fetchDetails) => {
  const lineItemModal = useModal()
  const deleteLineItemModal = useModal()
  const lineItemHistoryModal = useModal()
  const lineItemModelHistoryModal = useModal()

  const [lineItemModalMode, setLineItemModalMode] = useState('add') // 'add' | 'edit'
  const [selectedLineItemId, setSelectedLineItemId] = useState(null)
  const [lineItemToDelete, setLineItemToDelete] = useState(null)
  const [historyLineItemId, setHistoryLineItemId] = useState(null)

  // Form states for line items
  const [lineItemIdVal, setLineItemIdVal] = useState('')
  const [lineUnitIdVal, setLineUnitIdVal] = useState('')
  const [lineQty, setLineQty] = useState('')
  const [lineUnitPrice, setLineUnitPrice] = useState('')
  const [lineDesc, setLineDesc] = useState('')
  const [lineVatPercent, setLineVatPercent] = useState('')
  const [lineAitPercent, setLineAitPercent] = useState('')
  const [lineDiscount, setLineDiscount] = useState('')
  // Shop bill the line was bought under — employee-settled purchases only.
  const [lineChallanId, setLineChallanId] = useState('')

  const [itemOptions, setItemOptions] = useState([])
  const [uomOptions, setUomOptions] = useState([])

  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState('')

  // Fetch items and UOMs for line item CRUD
  useEffect(() => {
    if (!companyId) return
    purchaseOrderApi
      .getUtils({ company_id: companyId, po_creation_type: 'direct' })
      .then((data) => {
        const rawItems = data?.items || []
        setItemOptions(
          rawItems.map((item) => ({
            value: String(item.id),
            label: item.sku ? `${item.name} (${item.sku})` : item.name,
          }))
        )
        const rawUoms = data?.uom || []
        setUomOptions(
          rawUoms.map((u) => ({
            value: String(u.id),
            label: u.symbol ? `${u.name} (${u.symbol})` : u.name,
          }))
        )
      })
      .catch((err) => {
        console.error('Failed to load item/uom utils:', err)
      })
  }, [companyId])

  const isEmployeeSettled = record?.settlement_mode === 'EMPLOYEE'
  const shopBills = record?.shop_bills || []

  // Line Item actions
  const handleStartAddLineItem = useCallback(() => {
    setLineItemModalMode('add')
    setSelectedLineItemId(null)
    setLineItemIdVal('')
    setLineUnitIdVal('')
    setLineQty('')
    setLineUnitPrice('')
    setLineDesc('')
    // New lines start at the PO's default rates — that is all the header percentages do.
    setLineVatPercent(record?.default_value_added_tax_percentage || '0.000')
    setLineAitPercent(record?.default_advance_income_tax_percentage || '0.000')
    setLineDiscount('0.000')
    // Items off one bill are usually typed together: default to the last line's bill,
    // or the only bill there is.
    const bills = record?.shop_bills || []
    const lastLine = (record?.line_items || []).at(-1)
    setLineChallanId(String(lastLine?.challan || (bills.length === 1 ? bills[0].id : '') || ''))
    setActionError('')
    lineItemModal.show()
  }, [record, lineItemModal])

  const handleStartEditLineItem = useCallback((item) => {
    setLineItemModalMode('edit')
    setSelectedLineItemId(item.id)
    setLineItemIdVal(item.item_id || (typeof item.item === 'object' ? item.item?.id : item.item) || '')
    setLineUnitIdVal(item.order_unit_id || (typeof item.order_unit === 'object' ? item.order_unit?.id : item.order_unit) || '')
    setLineQty(item.ordered_quantity || '')
    setLineUnitPrice(item.unit_price || '')
    setLineDesc(item.description || '')
    setLineVatPercent(item.value_added_tax_percentage || '0.000')
    setLineAitPercent(item.advance_income_tax_percentage || '0.000')
    setLineDiscount(item.discount_amount || '0.000')
    setLineChallanId(String(item.challan || ''))
    setActionError('')

    lineItemModal.show()
  }, [lineItemModal])

  const handleSaveLineItem = useCallback(async (e) => {
    if (e && e.preventDefault) e.preventDefault()

    // The row's Save action calls this directly rather than submitting the form, so the
    // browser's `required` checks never run — validate here instead.
    const validationError = (() => {
      if (isEmployeeSettled && !lineChallanId) return 'Choose the shop bill this item was bought on.'
      if (!lineItemIdVal) return 'Select an item.'
      if (!lineUnitIdVal) return 'Select a unit of measure.'
      if (!(Number(lineQty) > 0)) return 'Ordered quantity must be greater than zero.'
      if (lineUnitPrice === '' || Number(lineUnitPrice) < 0) return 'Enter a unit price of zero or more.'
      if (Number(lineVatPercent) < 0 || Number(lineAitPercent) < 0) return 'VAT and AIT percentages cannot be negative.'
      if (Number(lineDiscount) < 0) return 'Discount cannot be negative.'
      const gross = Number(lineQty) * Number(lineUnitPrice)
      if (Number(lineDiscount) > gross) {
        return `Discount (${Number(lineDiscount).toFixed(3)}) cannot exceed the line's gross amount (${gross.toFixed(3)}).`
      }
      return null
    })()
    if (validationError) {
      setActionError(validationError)
      showToast(validationError, 'danger')
      return
    }

    setSubmitting(true)
    setActionError('')
    try {
      const payload = {
        purchase_order_id: id,
        item_id: lineItemIdVal,
        order_unit_id: lineUnitIdVal,
        ordered_quantity: ceilTo3Decimals(lineQty),
        unit_price: ceilTo3Decimals(lineUnitPrice),
        description: lineDesc || null,
        value_added_tax_percentage: ceilTo3Decimals(lineVatPercent || 0),
        advance_income_tax_percentage: ceilTo3Decimals(lineAitPercent || 0),
        discount_amount: ceilTo3Decimals(lineDiscount || 0),
        discount: ceilTo3Decimals(lineDiscount || 0),
        ...(isEmployeeSettled ? { challan_id: lineChallanId } : {}),
      }

      if (lineItemModalMode === 'add') {
        await purchaseOrderApi.createLineItem(payload)
        showToast('Line item added successfully.', 'success')
      } else {
        await purchaseOrderApi.updateLineItem(selectedLineItemId, payload)
        showToast('Line item updated successfully.', 'success')
      }
      lineItemModal.hide()
      fetchDetails(false)
    } catch (err) {
      const msg = err.message || 'Failed to save line item.'
      setActionError(msg)
      showToast(msg, 'danger')
    } finally {
      setSubmitting(false)
    }
  }, [
    id,
    lineItemModalMode,
    selectedLineItemId,
    lineItemIdVal,
    lineUnitIdVal,
    lineQty,
    lineUnitPrice,
    lineDesc,
    lineVatPercent,
    lineAitPercent,
    lineDiscount,
    lineChallanId,
    isEmployeeSettled,
    lineItemModal,
    fetchDetails,
  ])

  const handleStartDeleteLineItem = useCallback((item) => {
    setLineItemToDelete(item)
    deleteLineItemModal.show()
  }, [deleteLineItemModal])

  const handleDeleteLineItemConfirm = useCallback(async () => {
    setActionLoading(true)
    setActionError('')
    try {
      await purchaseOrderApi.deleteLineItem(lineItemToDelete.id)
      showToast('Line item deleted successfully.', 'success')
      deleteLineItemModal.hide()
      fetchDetails(false)
    } catch (err) {
      const msg = err.message || 'Failed to delete line item.'
      setActionError(msg)
      showToast(msg, 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [lineItemToDelete, deleteLineItemModal, fetchDetails])

  const handleViewLineItemHistory = useCallback((lineItemId) => {
    setHistoryLineItemId(lineItemId)
    lineItemHistoryModal.show()
  }, [lineItemHistoryModal])

  const handleViewModelHistory = useCallback(() => {
    lineItemModelHistoryModal.show()
  }, [lineItemModelHistoryModal])

  const handleIncludeExcludedLines = useCallback(async (lines) => {
    setActionLoading(true)
    setActionError('')
    try {
      const payload = {
        purchase_order_id: id,
        line_items: lines.map((line) => ({
          item_id: line.item_id || line.item,
          order_unit_id: line.uom_id || line.order_unit_id || line.order_unit || line.unit,
          ordered_quantity: Number(line.ordered_quantity),
          unit_price: Number(line.unit_price),
          description: line.description || null,
          value_added_tax_percentage: Number(line.value_added_tax_percentage || 0),
          advance_income_tax_percentage: Number(line.advance_income_tax_percentage || 0),
          discount_amount: Number(line.discount_amount || 0),
          tagged_requisition_line_id: line.id,
        })),
      }
      await purchaseOrderApi.bulkCreateLineItems(payload)
      showToast('Selected line items included successfully.', 'success')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to include selected line items.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, fetchDetails])

  return {
    lineItemModal,
    deleteLineItemModal,
    lineItemHistoryModal,
    lineItemModelHistoryModal,
    lineItemModalMode,
    selectedLineItemId,
    lineItemToDelete,
    historyLineItemId,
    lineItemIdVal,
    setLineItemIdVal,
    lineUnitIdVal,
    setLineUnitIdVal,
    lineQty,
    setLineQty,
    lineUnitPrice,
    setLineUnitPrice,
    lineDesc,
    setLineDesc,
    lineVatPercent,
    setLineVatPercent,
    lineAitPercent,
    setLineAitPercent,
    lineDiscount,
    setLineDiscount,
    lineChallanId,
    setLineChallanId,
    shopBills,
    itemOptions,
    setItemOptions,
    uomOptions,
    setUomOptions,
    submitting,
    actionLoading,
    actionError,
    setActionError,
    handleStartAddLineItem,
    handleStartEditLineItem,
    handleSaveLineItem,
    handleStartDeleteLineItem,
    handleDeleteLineItemConfirm,
    handleViewLineItemHistory,
    handleViewModelHistory,
    handleIncludeExcludedLines,
    setLineItemModalMode,
    setSelectedLineItemId,
  }
}
