'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardHeader, CardBody, Form, Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableSearch from '@/components/TableSearch'
import TableView from '@/components/TableView'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import LineEditorModal from './LineEditorModal'
import { materialIssueApi } from '../utils/materialIssueApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { useLineItemsTable } from '../hooks/useLineItemsTable'

const LineItemsTable = ({
  data = [],
  isDraft = false,
  canUpdate = false,
  companyId = '',
  projectCode = '',
  requisitionId = '',
  warehouseId = '',
  issueId = '',
}) => {
  const [searchText, setSearchText] = useState('')
  const [lines, setLines] = useState(data)
  const [items, setItems] = useState([])
  const [bins, setBins] = useState([])
  const [uoms, setUoms] = useState([])

  const [editingLineId, setEditingLineId] = useState(null)
  const [editingData, setEditingData] = useState(null)
  const [editingBatches, setEditingBatches] = useState([])

  const [submittingId, setSubmittingId] = useState(null)

  // Local add confirm state
  const [showLineModal, setShowLineModal] = useState(false)
  const [addingSubmitting, setAddingSubmitting] = useState(false)

  // Local delete confirm state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [lineToDelete, setLineToDelete] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  // Keep local lines state in sync with parent prop
  useEffect(() => {
    setLines(data)
  }, [data])

  // Helper to fetch details and update local lines state only
  const refreshLinesOnly = async () => {
    if (!issueId) return
    try {
      const response = await materialIssueApi.getDetails(issueId)
      const data = response?.data || response
      setLines(data?.line_items || [])
    } catch (err) {
      console.error('Failed to refresh line items:', err)
    }
  }

  // Fetch base utils: items and uoms
  useEffect(() => {
    if (!companyId || !editingLineId) return
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(companyId, projectCode || '', requisitionId || '')
        
        let fetchedItems = utils?.items || []
        if (requisitionId && utils?.requisition_lines?.length > 0) {
          fetchedItems = utils.requisition_lines.map((line) => ({
            id: line.item_id,
            item_name: line.item_name,
            item_sku: line.item_sku,
            available_to_promise: utils.items?.find((it) => it.id === line.item_id)?.available_to_promise 
                                  || line.remaining_quantity_on_requisition_date 
                                  || 0,
            base_uom_symbol: line.unit_symbol || line.unit_name,
            is_serial_tracked: line.is_serial_tracked || false,
            serial_required: line.serial_required || false
          }))
        }
        setItems(fetchedItems)
        setUoms(utils?.uom || utils?.uoms || [])
      } catch (err) {
        console.error('Failed to fetch items/uoms utils', err)
      }
    })()
  }, [companyId, projectCode, requisitionId, editingLineId])

  // Fetch bins when warehouse changes
  useEffect(() => {
    if (!companyId || !warehouseId || !editingLineId) {
      setBins([])
      return
    }
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(companyId, '', '', warehouseId)
        setBins(utils?.bin_locations || utils?.bins || [])
      } catch (err) {
        console.error('Failed to fetch bins utils', err)
      }
    })()
  }, [companyId, warehouseId, editingLineId])

  // Fetch batches for editing line
  useEffect(() => {
    if (!editingData?.item_id) {
      setEditingBatches([])
      return
    }
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(companyId, '', '', '', editingData.item_id)
        setEditingBatches(utils?.batch || utils?.batches || [])
      } catch (err) {
        console.error('Failed to load batches for editing line', err)
      }
    })()
  }, [editingData?.item_id, companyId])

  // ATP stock logic for edit row
  const selectedEditingItemData = useMemo(() => {
    if (!editingData?.item_id) return null
    return items.find((item) => String(item.id) === String(editingData.item_id))
  }, [items, editingData?.item_id])

  const editingHasAtpData = useMemo(() => {
    if (!selectedEditingItemData) return false
    return selectedEditingItemData.available_to_promise !== undefined
  }, [selectedEditingItemData])

  const editingAtpLimit = useMemo(() => {
    if (!selectedEditingItemData || !editingHasAtpData) return 999999
    return Number(selectedEditingItemData.available_to_promise || 0)
  }, [selectedEditingItemData, editingHasAtpData])

  // Options mapping
  const uomOptions = useOpt(uoms, 'id', (u) => u.symbol || u.name || '')
  const binOptions = useOpt(bins, 'id', (b) => b.code ? `${b.code} - ${b.name}` : b.name)
  const editingBatchOptions = useOpt(editingBatches, 'id', (b) => b.batch_number || '')

  // Edit action handlers
  const handleStartEdit = (line) => {
    setEditingLineId(line.id)
    setEditingData({
      item_id: line.item_id || line.item,
      entered_quantity: line.entered_quantity || line.quantity || '',
      entered_uom_id: line.entered_uom_id || line.entered_uom || '',
      bin_id: line.bin_id || line.bin || '',
      batch_id: line.batch_id || line.batch || '',
      serial_numbers: Array.isArray(line.serial_numbers) ? line.serial_numbers.join(', ') : '',
      remarks: line.remarks || '',
    })
  }

  const handleCancelEdit = () => {
    setEditingLineId(null)
    setEditingData(null)
  }

  const handleSaveEdit = async (lineId) => {
    const qty = Number(editingData.entered_quantity)
    if (isNaN(qty) || qty <= 0) {
      showToast('Please enter a valid quantity greater than 0.', 'warning')
      return
    }

    if (editingHasAtpData && qty > editingAtpLimit) {
      showToast(`Quantity cannot exceed ATP (${editingAtpLimit.toFixed(3)}).`, 'warning')
      return
    }

    // Check serial numbers if item is serial tracked
    const serials = editingData.serial_numbers
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const isSerialTracked = selectedEditingItemData?.is_serial_tracked || selectedEditingItemData?.serial_required
    if (isSerialTracked && serials.length !== qty) {
      showToast(
        `This item is serial-tracked. You must provide exactly ${qty} serial number(s) (found: ${serials.length}).`,
        'warning'
      )
      return
    }

    setSubmittingId(lineId)
    try {
      const payload = {
        item_id: editingData.item_id,
        quantity: qty,
        entered_quantity: qty,
        entered_uom_id: editingData.entered_uom_id ? (isNaN(Number(editingData.entered_uom_id)) ? editingData.entered_uom_id : Number(editingData.entered_uom_id)) : undefined,
        bin_id: editingData.bin_id || undefined,
        batch_id: editingData.batch_id || undefined,
        serial_numbers: serials,
        remarks: editingData.remarks?.trim() || undefined,
      }
      await materialIssueApi.updateLine(issueId, lineId, payload)
      showToast('Line item updated successfully.', 'success')
      setEditingLineId(null)
      setEditingData(null)
      await refreshLinesOnly()
    } catch (err) {
      showToast(err.message || 'Failed to update line item.', 'danger')
    } finally {
      setSubmittingId(null)
    }
  }

  // Local add handler
  const handleLineSubmit = async (payload) => {
    setAddingSubmitting(true)
    try {
      await materialIssueApi.addLine(issueId, payload)
      showToast('Line item added successfully.', 'success')
      setShowLineModal(false)
      await refreshLinesOnly()
    } catch (err) {
      showToast(err.message || 'Failed to add line item.', 'danger')
    } finally {
      setAddingSubmitting(false)
    }
  }

  // Local delete handlers
  const handleDeleteClick = (line) => {
    setLineToDelete(line)
    setShowDeleteConfirm(true)
  }

  const handleConfirmDelete = async () => {
    if (!lineToDelete) return
    setDeletingId(lineToDelete.id)
    try {
      await materialIssueApi.deleteLine(issueId, lineToDelete.id)
      showToast('Line item deleted successfully.', 'success')
      await refreshLinesOnly()
      setShowDeleteConfirm(false)
      setLineToDelete(null)
    } catch (err) {
      showToast(err.message || 'Failed to delete line item.', 'danger')
    } finally {
      setDeletingId(null)
    }
  }

  // Format helper functions
  const formatQty = (v) => {
    const num = Number(v)
    return isNaN(num) ? '—' : num.toFixed(3)
  }

  const formatCost = (v) => {
    const num = Number(v)
    return isNaN(num) ? '—' : num.toFixed(3)
  }

  // Filter line items client-side
  const filteredData = useMemo(() => {
    if (!searchText.trim()) return lines
    const query = searchText.toLowerCase()
    return lines.filter((item) => {
      const qtyStr = String(item.quantity || '')
      const enteredQtyStr = String(item.entered_quantity || '')
      const costStr = String(item.unit_cost || '')
      const totalStr = String(item.total_cost || '')
      const serialsStr = Array.isArray(item.serial_numbers) ? item.serial_numbers.join(', ').toLowerCase() : ''
      return (
        (item.item_name || '').toLowerCase().includes(query) ||
        (item.item_sku || '').toLowerCase().includes(query) ||
        (item.remarks || '').toLowerCase().includes(query) ||
        (item.bin_code || '').toLowerCase().includes(query) ||
        (item.batch_number || '').toLowerCase().includes(query) ||
        serialsStr.includes(query) ||
        qtyStr.includes(query) ||
        enteredQtyStr.includes(query) ||
        costStr.includes(query) ||
        totalStr.includes(query)
      )
    })
  }, [lines, searchText])

  // Calculate grand totals of the entire dataset
  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => {
        const totalCost = Number(line.total_cost) || 0
        return {
          total_cost: acc.total_cost + totalCost,
        }
      },
      { total_cost: 0 }
    )
  }, [lines])

  const showActions = isDraft && canUpdate

  const { columns, actions } = useLineItemsTable({
    canUpdate,
    isDraft,
    editingLineId,
    editingData,
    setEditingData,
    editingAtpLimit,
    editingHasAtpData,
    uomOptions,
    binOptions,
    editingBatchOptions,
    submittingId,
    deletingId,
    handleSaveEdit,
    handleCancelEdit,
    handleStartEdit,
    handleDeleteClick,
  })

  const footerCells = useMemo(() => {
    if (lines.length === 0) return null
    return [
      {
        colSpan: 9,
        content: 'Grand Total',
        align: 'end',
        className: 'text-muted small pe-3 fw-bold',
      },
      {
        colSpan: 1,
        content: formatCost(totals.total_cost),
        align: 'end',
        className: 'font-monospace text-success fw-bold pe-2',
      },
      {
        colSpan: 1,
        content: '',
      },
      ...(showActions ? [{ colSpan: 1, content: '' }] : []),
    ]
  }, [lines.length, totals.total_cost, showActions])

  return (
    <>
      <Card className="border mb-3">
        <CardHeader className="py-2 bg-light border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:box-minimalistic-broken" className="text-primary fs-18" />
              <h6 className="mb-0 fs-13 fw-bold text-dark">Line Items</h6>
              {lines.length > 0 && (
                <span className="badge bg-primary-subtle text-primary rounded-pill px-2 py-1 fs-10 fw-semibold align-middle">
                  {lines.length} {lines.length === 1 ? 'item' : 'items'}
                </span>
              )}
            </div>
            <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
              <TableSearch
                value={searchText}
                onChange={setSearchText}
                placeholder="Search items, SKU, bin, batch..."
                width={260}
              />
              {isDraft && canUpdate && (
                <AppButton
                  variant="primary"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1 shadow-sm border-0"
                  onClick={() => setShowLineModal(true)}
                >
                  <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                  <span>Add Item</span>
                </AppButton>
              )}
            </div>
          </div>
        </CardHeader>
        <CardBody className="p-0">
          <TableView
            data={filteredData}
            columns={columns}
            actions={actions}
            emptyText={
              lines.length === 0
                ? 'No line items added yet. Click "Add Item" to add a new line item.'
                : 'No line items match your search query.'
            }
            showSerial={true}
            footerCells={footerCells}
          />
        </CardBody>
      </Card>

      <LineEditorModal
        show={showLineModal}
        onHide={() => setShowLineModal(false)}
        onSubmit={handleLineSubmit}
        companyId={companyId}
        projectCode={projectCode}
        requisitionId={requisitionId}
        warehouseId={warehouseId}
        lineItem={null}
        submitting={addingSubmitting}
      />

      {/* Delete Line Confirmation Modal */}
      <ActionConfirmModal
        show={showDeleteConfirm}
        onHide={() => {
          setShowDeleteConfirm(false)
          setLineToDelete(null)
        }}
        onConfirm={handleConfirmDelete}
        actionName="Delete"
        variant="danger"
        message="Are you sure you want to delete this line item from the transfer list?"
        submitting={deletingId !== null}
      />
    </>
  )
}

export default LineItemsTable
