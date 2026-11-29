'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, CardHeader, CardBody, Form, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableSearch from '@/components/table/TableSearch'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import LineEditorModal from './LineEditorModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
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
  sourceGrnId = '',
  warehouseId = '',
  issueId = '',
  canAuditView = false,
  canAuditViewModel = false,
}) => {
  const [searchText, setSearchText] = useState('')
  const [lines, setLines] = useState(data)
  const [selectedLine, setSelectedLine] = useState(null)
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()

  const handleStartLineHistory = (line) => {
    setSelectedLine(line)
    lineHistoryModal.show()
  }
  const [items, setItems] = useState([])

  const [editingLineId, setEditingLineId] = useState(null)
  const [editingData, setEditingData] = useState(null)

  const [submittingId, setSubmittingId] = useState(null)

  // Local add confirm state
  const [showLineModal, setShowLineModal] = useState(false)
  const [addingSubmitting, setAddingSubmitting] = useState(false)

  // Local delete confirm state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [lineToDelete, setLineToDelete] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 })
  const [tableLoading, setTableLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const fetchLinesData = useCallback(async (pageNum, size, searchStr) => {
    if (!issueId) return
    setTableLoading(true)
    try {
      const data = await materialIssueApi.fetchLines(issueId, size, pageNum, searchStr)
      setLines(data.results || [])
      setPagination({
        currentPage: data.current_page ?? 1,
        totalPage: data.total_pages ?? 1,
        previousPage: data.previous ? pageNum - 1 : null,
        nextPage: data.next ? pageNum + 1 : null,
        totalRecords: data.count ?? 0,
      })
    } catch (err) {
      console.error('Failed to fetch line items:', err)
      showToast(err.message || 'Failed to fetch line items.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [issueId])

  // Sync Search/page changes with backend fetch
  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchLinesData(page, pageSize, searchText)
    }, 450)
    return () => clearTimeout(timeout)
  }, [page, pageSize, searchText, fetchLinesData])

  const refreshLinesOnly = () => {
    fetchLinesData(page, pageSize, searchText)
  }

  const isFreeForm = !sourceGrnId && !requisitionId

  // Fetch base utils: uoms always; item metadata for the ATP cap while editing a line.
  useEffect(() => {
    if (!companyId || !editingLineId) return
    ;(async () => {
      try {
        // Requisition lines are a document's own lines, so they come back whole (not paged).
        const utils = requisitionId
          ? await materialIssueApi.getUtils({
            company_id: companyId,
            project_code: projectCode || '',
            requisition_id: requisitionId,
            requisition_lines: 'true',
          })
          : {}

        let fetchedItems = []
        if (requisitionId && utils?.requisition_lines?.length > 0) {
          fetchedItems = utils.requisition_lines.map((line) => ({
            id: line.item_id,
            item_name: line.item_name,
            item_sku: line.item_sku,
            available_to_promise: line.pending_issue_quantity
                                  ?? line.remaining_quantity_on_requisition_date
                                  ?? 0,
            base_uom_symbol: line.unit_symbol || line.unit_name,
            is_serial_tracked: line.is_serial_tracked || false,
          }))
        } else if (isFreeForm && editingData?.item_id && warehouseId) {
          // Free-form: the edited item is locked, so fetch just that item's live availability
          // (net of reservations) in the warehouse to cap the quantity — scalable single-row query.
          const res = await materialIssueApi.lookups.items(
            { company_id: companyId, warehouse: warehouseId, id: editingData.item_id, stock: true },
          )
          fetchedItems = (res?.results || []).map((r) => ({
            id: r.id,
            item_name: r.name,
            item_sku: r.sku,
            available_to_promise: r.available_to_promise,
            base_uom_symbol: r.base_uom_symbol,
            is_serial_tracked: r.is_serial_tracked || false,
          }))
        } else if (editingData?.item_id) {
          // Only the edited item's metadata is needed: fetch that one row, not the item list.
          const res = await materialIssueApi.lookups.items({ company_id: companyId, id: editingData.item_id })
          fetchedItems = (res?.results || []).map((r) => ({
            id: r.id,
            item_name: r.name,
            item_sku: r.sku,
            available_to_promise: r.available_to_promise,
            base_uom_symbol: r.base_uom_symbol,
            is_serial_tracked: r.is_serial_tracked || false,
          }))
        }
        setItems(fetchedItems)
      } catch (err) {
        console.error('Failed to fetch items/uoms utils', err)
      }
    })()
  }, [companyId, projectCode, requisitionId, sourceGrnId, warehouseId, editingLineId, editingData?.item_id, isFreeForm])

  // UOMs, the warehouse's bins and the edited item's batches: paginated pickers.
  const uomField = useUtilsOptions(materialIssueApi.getUtils, 'uom', {
    params: { company_id: companyId },
    enabled: !!companyId && !!editingLineId,
    labelKey: (u) => u.symbol || u.name || '',
    searchParam: 'uom_search',
  })
  const binField = useUtilsOptions(materialIssueApi.getUtils, 'bin_locations', {
    params: { company_id: companyId, warehouse_id: warehouseId },
    enabled: !!companyId && !!warehouseId && !!editingLineId,
    labelKey: (b) => (b.code ? `${b.code} - ${b.name}` : b.name),
  })
  const batchField = useUtilsOptions(materialIssueApi.getUtils, 'batch', {
    params: { company_id: companyId, item_id: editingData?.item_id },
    enabled: !!companyId && !!editingData?.item_id,
    labelKey: (b) => b.batch_number || '',
  })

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
  const uomOptions = uomField.options
  const binOptions = binField.options
  const editingBatchOptions = batchField.options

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

  // Calculate grand totals of the entire dataset
  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => {
        const real = Number(line.total_cost) || 0
        const indicative = Number(line.indicative_total_cost) || 0
        // Use the real cost once costed at approval; otherwise the indicative moving-average
        // so the total stays consistent with the per-line values shown above.
        const effective = real > 0 ? real : indicative
        return {
          total_cost: acc.total_cost + effective,
          anyIndicative: acc.anyIndicative || (real <= 0 && indicative > 0),
        }
      },
      { total_cost: 0, anyIndicative: false }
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
    uomDropdown: uomField.dropdownProps,
    binOptions,
    binDropdown: binField.dropdownProps,
    editingBatchOptions,
    batchDropdown: batchField.dropdownProps,
    submittingId,
    deletingId,
    canAuditView,
    onLineHistory: handleStartLineHistory,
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
        content: (
          <span
            className={`pe-2${totals.anyIndicative ? ' fst-italic' : ''}`}
            title={totals.anyIndicative ? 'Includes indicative moving-average costs; finalised at approval.' : undefined}
          >
            {totals.anyIndicative ? '~' : ''}{formatCost(totals.total_cost)}
          </span>
        ),
        align: 'end',
        className: 'font-monospace text-success fw-bold',
      },
      {
        colSpan: 1,
        content: '',
      },
      ...(showActions ? [{ colSpan: 1, content: '' }] : []),
    ]
  }, [lines.length, totals.total_cost, totals.anyIndicative, showActions])

  return (
    <>
      <Card className="border mb-3">
        <CardHeader className="py-2 bg-light border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:box-minimalistic-broken" className="text-primary fs-18" />
              <h6 className="mb-0 fs-13 fw-bold text-dark">Line Items</h6>
              <span className="badge bg-primary-subtle text-primary rounded-pill px-2 py-1 fs-10 fw-semibold align-middle">
                {pagination.totalRecords ?? 0} {(pagination.totalRecords ?? 0) === 1 ? 'item' : 'items'}
              </span>
            </div>
            <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
              <TableSearch
                value={searchText}
                onChange={(val) => {
                  setSearchText(val)
                  setPage(1)
                }}
                placeholder="Search items, SKU, bin, batch..."
                width={260}
                bgClass="bg-white"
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
              <ModelHistoryButton
                show={canAuditViewModel}
                onClick={lineModelHistoryModal.show}
              />
            </div>
          </div>
        </CardHeader>
        <CardBody className="p-0">
          <TableView
            data={lines}
            columns={columns}
            actions={actions}
            loading={tableLoading}
            emptyText={
              lines.length === 0 && !tableLoading
                ? 'No line items added yet. Click "Add Item" to add a new line item.'
                : 'No line items match your search query.'
            }
            showSerial={true}
            srStartsFrom={(page - 1) * pageSize}
            footerCells={footerCells}
          />
          {lines.length > 0 && !tableLoading && (
            <div className="py-2 px-3 border-top">
              <PaginationBar
                info={pagination}
                onPage={setPage}
                pageSize={pageSize}
                onPageSizeChange={(sz) => {
                  setPageSize(sz)
                  setPage(1)
                }}
              />
            </div>
          )}
        </CardBody>
      </Card>

      <LineEditorModal
        show={showLineModal}
        onHide={() => setShowLineModal(false)}
        onSubmit={handleLineSubmit}
        companyId={companyId}
        projectCode={projectCode}
        requisitionId={requisitionId}
        sourceGrnId={sourceGrnId}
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

      <RecordHistoryModal
        show={lineHistoryModal.open}
        onHide={() => {
          lineHistoryModal.hide()
          setSelectedLine(null)
        }}
        fetchData={() => materialIssueApi.getLineHistory(selectedLine?.id)}
        modelName={selectedLine ? `Line Item: ${selectedLine.item_name || ''}` : ''}
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={materialIssueApi.getLineModelHistory}
        modelName="Material Issue Line Items"
      />
    </>
  )
}

export default LineItemsTable
